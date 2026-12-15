// Baixa as questões de todas as provas da API enem.dev para public/data/,
// para o app funcionar rápido, offline e sem depender do limite da API.
// Uso: node scripts/baixar-questoes.mjs            (todas as provas)
//      node scripts/baixar-questoes.mjs 2022 2023  (só esses anos)
import { mkdir, writeFile } from 'node:fs/promises'

const API = 'https://api.enem.dev/v1'
const OUT = new URL('../public/data/', import.meta.url)
const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms))

async function getJSON(url) {
  for (let i = 0; i < 6; i++) {
    const r = await fetch(url)
    if (r.ok) return r.json()
    if (r.status === 429) {
      await dormir(Number(r.headers.get('Retry-After')) || 2000)
      continue
    }
    throw new Error(`${url}: ${r.status}`)
  }
  throw new Error(`${url}: muitas tentativas`)
}

const provas = await getJSON(`${API}/exams`)
await mkdir(new URL('questoes/', OUT), { recursive: true })
await writeFile(new URL('provas.json', OUT), JSON.stringify(provas.map(({ title, year }) => ({ title, year }))))

const pedidos = process.argv.slice(2).map(Number)
for (const { year } of provas) {
  if (pedidos.length && !pedidos.includes(year)) continue
  const questoes = []
  let offset = 0
  for (;;) {
    await dormir(1100) // limite: 1 requisição por segundo
    const r = await getJSON(`${API}/exams/${year}/questions?limit=50&offset=${offset}`)
    questoes.push(...r.questions)
    if (!r.metadata.hasMore || r.questions.length === 0) break
    offset += r.questions.length
  }
  await writeFile(new URL(`questoes/${year}.json`, OUT), JSON.stringify(questoes))
  console.log(`${year}: ${questoes.length} questões`)
}
