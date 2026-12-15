// Indexa videoaulas do YouTube por tópico da matriz e grava public/data/videos.json.
// Precisa de uma chave gratuita da YouTube Data API v3 em YOUTUBE_API_KEY.
// Cada busca custa 100 unidades da cota diária gratuita (10.000), então buscamos
// uma vez por tópico, dentro do primeiro canal curado da matéria (cerca de 55 buscas).
// Uso: YOUTUBE_API_KEY=xxx node scripts/indexar-videos.mjs
import { readFile, writeFile, mkdir } from 'node:fs/promises'

const KEY = process.env.YOUTUBE_API_KEY
if (!KEY) {
  console.error('Defina YOUTUBE_API_KEY')
  process.exit(1)
}
const YT = 'https://www.googleapis.com/youtube/v3'

// lê a matriz e os canais direto do código TypeScript (Node 22.18+ entende .ts)
const { MATERIAS } = await import('../src/data/matriz.ts')
const { CANAIS } = await import('../src/data/videos.ts')

async function yt(caminho, params) {
  const url = `${YT}/${caminho}?${new URLSearchParams({ ...params, key: KEY })}`
  const r = await fetch(url)
  if (!r.ok) throw new Error(`${caminho}: ${r.status} ${await r.text()}`)
  return r.json()
}

const idsCanal = {}
async function idDoCanal(handle) {
  if (!(handle in idsCanal)) {
    const r = await yt('channels', { part: 'id', forHandle: handle })
    idsCanal[handle] = r.items?.[0]?.id ?? null
    if (!idsCanal[handle]) console.warn(`Canal não encontrado: ${handle} (corrija em src/data/videos.ts)`)
  }
  return idsCanal[handle]
}

let anterior = {}
try {
  anterior = JSON.parse(await readFile(new URL('../public/data/videos.json', import.meta.url), 'utf8'))
} catch {}

const saida = {}
for (const m of MATERIAS) {
  const canal = CANAIS[m.id]?.[0]
  const channelId = canal ? await idDoCanal(canal.handle) : null
  for (const tp of m.topicos) {
    try {
      const params = { part: 'snippet', type: 'video', maxResults: '3', relevanceLanguage: 'pt', regionCode: 'BR', q: `${tp.nome} ${m.nome} aula` }
      if (channelId) params.channelId = channelId
      const r = await yt('search', params)
      saida[tp.id] = r.items.map((i) => ({ id: i.id.videoId, titulo: i.snippet.title, canal: i.snippet.channelTitle }))
      console.log(`${tp.id}: ${saida[tp.id].length} vídeos`)
    } catch (e) {
      console.warn(`${tp.id}: ${e.message}`)
      if (anterior[tp.id]) saida[tp.id] = anterior[tp.id] // mantém o índice anterior se a cota acabar
    }
  }
}
await mkdir(new URL('../public/data/', import.meta.url), { recursive: true })
await writeFile(new URL('../public/data/videos.json', import.meta.url), JSON.stringify(saida, null, 1))
