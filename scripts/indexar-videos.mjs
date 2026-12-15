// Indexa uma videoaula do YouTube para cada aula de cada tópico e grava public/data/videos.json.
// Precisa de uma chave gratuita da YouTube Data API v3 em YOUTUBE_API_KEY.
//
// Cota grátis: 10.000 unidades por dia e cada busca custa 100, ou seja, cerca de 95 buscas por execução.
// Por isso o índice é cumulativo: começa do índice já publicado no site e só busca as aulas que faltam.
// Com ~250 aulas, o índice fica completo em uns 3 dias (o workflow roda todo dia).
// Uso: YOUTUBE_API_KEY=xxx SITE_URL=https://usuario.github.io/repo/ node scripts/indexar-videos.mjs
import { writeFile, mkdir } from 'node:fs/promises'

const KEY = process.env.YOUTUBE_API_KEY
const YT = 'https://www.googleapis.com/youtube/v3'
const LIMITE = Number(process.env.LIMITE_BUSCAS ?? 95)

const { MATERIAS } = await import('../src/data/matriz.ts')
const { aulasDo, chaveAula } = await import('../src/data/subtopicos.ts')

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

// índice já publicado (as execuções anteriores)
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

const pendentes = []
for (const m of MATERIAS) {
  for (const tp of m.topicos) {
    for (const a of aulasDo(tp.id, tp.nome)) {
      const chave = chaveAula(tp.id, a.id)
      if (!indice[chave]?.length) pendentes.push({ chave, q: `${a.nome} ${tp.nome} aula ENEM` })
    }
  }
}
console.log(`Aulas sem vídeo: ${pendentes.length}. Buscando até ${LIMITE} hoje.`)

let feitas = 0
for (const p of pendentes.slice(0, LIMITE)) {
  try {
    const r = await yt('search', {
      part: 'snippet', type: 'video', maxResults: '4', q: p.q,
      relevanceLanguage: 'pt', regionCode: 'BR', safeSearch: 'strict', videoEmbeddable: 'true', videoDuration: 'medium',
    })
    indice[p.chave] = r.items.map((i) => ({ id: i.id.videoId, titulo: i.snippet.title, canal: i.snippet.channelTitle }))
    feitas++
  } catch (e) {
    console.warn(`${p.chave}: ${e.message}`)
    if (e.cota) break // cota do dia acabou: continua amanhã
  }
}
console.log(`Buscas feitas: ${feitas}. Faltam ${pendentes.length - feitas}.`)

await gravar()
