// Indexa uma videoaula do YouTube para cada aula de cada tópico e grava public/data/videos.json.
// Precisa de uma chave gratuita da YouTube Data API v3 em YOUTUBE_API_KEY.
//
// Ordem de preferência (pedido do Victor):
//   1. canais indicados para a matéria (src/data/videos.ts);
//   2. canal geral (Pedro Assaad);
//   3. busca no YouTube inteiro.
// Os canais são lidos inteiros pela lista de envios (custa ~1 unidade a cada 50 vídeos) e o título
// de cada vídeo é comparado com o nome da aula. A busca geral custa 100 unidades, então fica
// limitada a ~90 por dia (cota grátis de 10.000) e o índice vai se completando a cada execução.
// Uso: YOUTUBE_API_KEY=xxx SITE_URL=https://usuario.github.io/repo/ node scripts/indexar-videos.mjs
import { writeFile, mkdir } from 'node:fs/promises'

const KEY = process.env.YOUTUBE_API_KEY
const YT = 'https://www.googleapis.com/youtube/v3'
const LIMITE = Number(process.env.LIMITE_BUSCAS ?? 90)

const { MATERIAS } = await import('../src/data/matriz.ts')
const { aulasDo, chaveAula } = await import('../src/data/subtopicos.ts')
const { canaisDaMateria } = await import('../src/data/videos.ts')

let indice = {}
if (process.env.SITE_URL) {
  try {
    const r = await fetch(new URL('data/videos.json', process.env.SITE_URL))
    if (r.ok) indice = await r.json()
  } catch {}
}
console.log(`Índice anterior: ${Object.keys(indice).length} entradas`)

async function gravar() {
  await mkdir(new URL('../public/data/', import.meta.url), { recursive: true })
  await writeFile(new URL('../public/data/videos.json', import.meta.url), JSON.stringify(indice))
}
if (!KEY) {
  console.log('Sem YOUTUBE_API_KEY: mantendo o índice publicado.')
  await gravar()
  process.exit(0)
}

async function yt(caminho, params) {
  const r = await fetch(`${YT}/${caminho}?${new URLSearchParams({ ...params, key: KEY })}`)
  if (!r.ok) {
    const corpo = await r.text()
    const erro = new Error(`${caminho}: ${r.status} ${corpo.slice(0, 200)}`)
    erro.cota = r.status === 403 && corpo.includes('quota')
    throw erro
  }
  return r.json()
}

// ---------- texto ----------
const PARADAS = new Set('a o as os de da do das dos e em no na nos nas um uma para por com sem que como ao aos the of enem aula aulas resumo parte questoes questao exercicios'.split(' '))
const normal = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const palavras = (s) => normal(s).split(/[^a-z0-9º]+/).filter((w) => w.length > 1 && !PARADAS.has(w))
const raiz = (w) => (w.length > 5 ? w.slice(0, w.length - 2) : w) // "funcoes" ~ "funcao", "celulas" ~ "celula"

/** Nota de 0 a 1: quanto do nome da aula aparece no título do vídeo. */
function nota(aula, topico, titulo) {
  const t = new Set(palavras(titulo).map(raiz))
  const pa = palavras(aula).map(raiz)
  if (!pa.length) return 0
  const daAula = pa.filter((w) => t.has(w)).length / pa.length
  const doTopico = palavras(topico).map(raiz).some((w) => t.has(w)) ? 0.1 : 0
  return daAula + doTopico
}

// ---------- canais ----------
const cacheCanal = new Map()
async function videosDoCanal(handle) {
  if (cacheCanal.has(handle)) return cacheCanal.get(handle)
  const p = (async () => {
    const params = handle.startsWith('UC') ? { id: handle } : { forHandle: handle }
    const c = await yt('channels', { part: 'contentDetails,snippet', ...params })
    const ch = c.items?.[0]
    if (!ch) { console.warn(`Canal não encontrado: ${handle}`); return [] }
    const uploads = ch.contentDetails.relatedPlaylists.uploads
    const lista = []
    let pageToken = ''
    do {
      const r = await yt('playlistItems', { part: 'snippet', playlistId: uploads, maxResults: '50', ...(pageToken ? { pageToken } : {}) })
      for (const i of r.items) lista.push({ id: i.snippet.resourceId.videoId, titulo: i.snippet.title, canal: ch.snippet.title })
      pageToken = r.nextPageToken ?? ''
    } while (pageToken && lista.length < 5000)
    console.log(`${ch.snippet.title}: ${lista.length} vídeos`)
    return lista
  })()
  cacheCanal.set(handle, p)
  return p
}

// duração dos candidatos (evita Shorts e trechos curtos): 1 unidade a cada 50 vídeos
const duracoes = new Map()
async function carregarDuracoes(ids) {
  const faltam = [...new Set(ids)].filter((id) => !duracoes.has(id))
  for (let i = 0; i < faltam.length; i += 50) {
    const r = await yt('videos', { part: 'contentDetails', id: faltam.slice(i, i + 50).join(',') })
    for (const v of r.items) {
      const m = v.contentDetails.duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/) ?? []
      duracoes.set(v.id, (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0))
    }
  }
}

// ---------- 1 e 2: canais preferidos ----------
const aulas = []
for (const m of MATERIAS) for (const tp of m.topicos) for (const a of aulasDo(tp.id, tp.nome)) {
  aulas.push({ chave: chaveAula(tp.id, a.id), aula: a.nome, topico: tp.nome, canais: canaisDaMateria(m.id) })
}

let doCanal = 0
for (const a of aulas) {
  const atual = indice[a.chave]
  if (atual?.[0]?.origem === 'canal') continue // já tem vídeo de canal preferido
  for (const c of a.canais) {
    const vids = await videosDoCanal(c.handle).catch((e) => { console.warn(`${c.handle}: ${e.message}`); return [] })
    const bons = vids.map((v) => ({ ...v, n: nota(a.aula, a.topico, v.titulo) }))
      .filter((v) => v.n >= 0.75 && !/#shorts?/i.test(v.titulo))
      .sort((x, y) => y.n - x.n)
      .slice(0, 6)
    if (!bons.length) continue
    await carregarDuracoes(bons.map((v) => v.id))
    const ok = bons.filter((v) => (duracoes.get(v.id) ?? 0) >= 240).slice(0, 4)
    if (ok.length) {
      indice[a.chave] = ok.map(({ id, titulo, canal }) => ({ id, titulo, canal, origem: 'canal' }))
      doCanal++
      break
    }
  }
}
console.log(`Aulas com vídeo de canal indicado nesta execução: ${doCanal}`)

// ---------- 3: busca geral para o que faltar ----------
const pendentes = aulas.filter((a) => !indice[a.chave]?.length)
console.log(`Aulas ainda sem vídeo: ${pendentes.length}. Buscando até ${LIMITE} no YouTube.`)
let feitas = 0
for (const p of pendentes.slice(0, LIMITE)) {
  try {
    const r = await yt('search', {
      part: 'snippet', type: 'video', maxResults: '4', q: `${p.aula} ${p.topico} aula ENEM`,
      relevanceLanguage: 'pt', regionCode: 'BR', safeSearch: 'strict', videoEmbeddable: 'true', videoDuration: 'medium',
    })
    indice[p.chave] = r.items.map((i) => ({ id: i.id.videoId, titulo: i.snippet.title, canal: i.snippet.channelTitle, origem: 'busca' }))
    feitas++
  } catch (e) {
    console.warn(`${p.chave}: ${e.message}`)
    if (e.cota) break
  }
}
const comCanal = aulas.filter((a) => indice[a.chave]?.[0]?.origem === 'canal').length
console.log(`Buscas feitas: ${feitas}. Total: ${comCanal} aulas com canal indicado, ${aulas.filter((a) => indice[a.chave]?.length).length} de ${aulas.length} com vídeo.`)
await gravar()
