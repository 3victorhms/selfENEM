import { MATERIAS, type AreaId } from '../data/matriz'
import { dadosAutoral, ehProvaAutoral, idProvaAutoral, listarAutorais } from './autorais'

// Questões de provas anteriores do ENEM vindas da API aberta enem.dev (dados públicos, GPL-2.0).
// O app primeiro procura uma cópia local em /data/questoes/<ano>.json (gerada por
// scripts/baixar-questoes.mjs) e só usa a API diretamente se a cópia não existir.

export const API = 'https://api.enem.dev/v1'

export interface Alternativa {
  letter: string
  text: string | null
  file: string | null
  isCorrect: boolean
}

export interface Questao {
  title: string
  index: number
  discipline: AreaId | null
  language: string | null
  year: number
  context: string | null
  files: string[]
  correctAlternative: string
  alternativesIntroduction: string | null
  alternatives: Alternativa[]
  prova?: string // id da prova, quando não é a regular do ano
  resolucao?: string // correção comentada (simulados autorais)
}

export interface Prova {
  title: string
  year: number
  id?: string // "2024" ou "2024-reaplicacao"; sem id, é a prova regular do ano (API enem.dev)
  tipo?: 'regular' | 'reaplicacao' | 'autoral'
  banca?: string // ausente = 'enem'
  arquivo?: string // caminho do JSON das questões, para provas importadas do INEP
}

export const idProva = (p: Prova) => p.id ?? String(p.year)

const base = import.meta.env.BASE_URL
const cache = new Map<string, Promise<Questao[]>>()

async function getJSON<T>(url: string, tentativas = 4): Promise<T> {
  for (let i = 0; ; i++) {
    const r = await fetch(url)
    if (r.ok) return r.json() as Promise<T>
    if (r.status === 429 && i < tentativas) {
      const espera = Number(r.headers.get('Retry-After')) || 1500
      await new Promise((ok) => setTimeout(ok, espera))
      continue
    }
    throw new Error(`Falha ao buscar ${url}: ${r.status}`)
  }
}

let provas: Promise<Prova[]> | null = null

/** Provas regulares (enem.dev) mais as importadas dos PDFs do INEP (anos novos e reaplicações). */
export function listarProvas(): Promise<Prova[]> {
  provas ??= (async () => {
    const regulares = await getJSON<Prova[]>(`${base}data/provas.json`).catch(() => getJSON<Prova[]>(`${API}/exams`))
    const inep = await getJSON<Prova[]>(`${base}inep/provas.json`, 0).catch(() => [] as Prova[])
    const ids = new Set(regulares.map(idProva))
    const todas: Prova[] = [...regulares.map(({ title, year }) => ({ title, year })), ...inep.filter((p) => !ids.has(idProva(p)))]
      .sort((a, b) => b.year - a.year || idProva(a).localeCompare(idProva(b)))
    // Simulados autorais publicados (banco Neon) entram no topo da lista.
    const autorais = await listarAutorais().catch(() => [])
    return [
      ...autorais.filter((s) => s.publicado).map((s): Prova => ({ title: s.titulo, year: s.ano ?? new Date().getFullYear(), id: idProvaAutoral(s.id), tipo: 'autoral', banca: s.banca })),
      ...todas,
    ]
  })()
  provas.catch(() => { provas = null })
  return provas
}

/** Esquece a lista de provas (ex.: depois de publicar um simulado no painel). */
export function recarregarProvas() { provas = null }

export function questoesDaProva(id: string): Promise<Questao[]> {
  if (!cache.has(id)) {
    const p = (async () => {
      if (ehProvaAutoral(id)) return (await dadosAutoral(id.slice('autoral-'.length))).questoes
      const prova = (await listarProvas().catch(() => [] as Prova[])).find((x) => idProva(x) === id)
      if (prova?.arquivo) return getJSON<Questao[]>(`${base}${prova.arquivo}`)
      try {
        return await getJSON<Questao[]>(`${base}data/questoes/${id}.json`)
      } catch {
        return baixarDaApi(Number(id))
      }
    })()
    p.catch(() => cache.delete(id))
    cache.set(id, p)
  }
  return cache.get(id)!
}

/** Compatibilidade: questões da prova regular de um ano. */
export const questoesDoAno = (ano: number) => questoesDaProva(String(ano))

export async function baixarDaApi(ano: number, fetchJSON = getJSON): Promise<Questao[]> {
  const todas: Questao[] = []
  let offset = 0
  for (;;) {
    const r = await fetchJSON<{ metadata: { hasMore: boolean; limit: number }; questions: Questao[] }>(
      `${API}/exams/${ano}/questions?limit=50&offset=${offset}`,
    )
    todas.push(...r.questions)
    if (!r.metadata.hasMore || r.questions.length === 0) break
    offset += r.questions.length
    await new Promise((ok) => setTimeout(ok, 1100)) // limite da API: 1 requisição por segundo
  }
  return todas
}

function normalizar(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
}

/** Liga uma questão aos tópicos da matriz por palavras-chave, dentro da área da questão. */
export function topicosDaQuestao(q: Questao): string[] {
  const texto = normalizar(
    [q.context, q.alternativesIntroduction, ...q.alternatives.map((a) => a.text)].filter(Boolean).join(' '),
  )
  const materias = MATERIAS.filter((m) => m.area === q.discipline)
  if (q.language) return ['le-interpretacao']
  const pontos: { id: string; n: number }[] = []
  for (const m of materias) {
    if (m.id === 'lingua-estrangeira') continue
    for (const tp of m.topicos) {
      let n = 0
      for (const p of tp.palavras) {
        const pn = normalizar(p)
        const re = new RegExp(`(^|[^a-z0-9])${pn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'g')
        n += (texto.match(re) ?? []).length
      }
      if (n > 0) pontos.push({ id: tp.id, n })
    }
  }
  pontos.sort((a, b) => b.n - a.n)
  return pontos.slice(0, 2).map((p) => p.id)
}

export function chaveQuestao(q: Questao): string {
  return `${q.prova ?? q.year}-${q.index}${q.language ? '-' + q.language : ''}`
}

/** Monta uma lista de exercícios a partir de vários anos, filtrando por área ou tópico. */
export async function montarLista(opts: {
  provas?: string[]
  anos?: number[]
  area?: AreaId
  topico?: string
  lingua?: string
  quantidade: number
  jaFeitas?: Set<string>
  aleatorio?: () => number
}): Promise<Questao[]> {
  const rnd = opts.aleatorio ?? Math.random
  const ids = opts.provas ?? (opts.anos ?? []).map(String)
  const listas = await Promise.all(ids.map((id) => questoesDaProva(id).catch(() => [] as Questao[])))
  let qs = listas.flat()
  qs = qs.filter((q) => !q.language || q.language === (opts.lingua ?? 'ingles'))
  if (opts.area) qs = qs.filter((q) => q.discipline === opts.area)
  if (opts.topico) qs = qs.filter((q) => topicosDaQuestao(q).includes(opts.topico!))
  const novas = qs.filter((q) => !opts.jaFeitas?.has(chaveQuestao(q)))
  const pool = novas.length >= opts.quantidade ? novas : qs
  const embaralhadas = [...pool]
  for (let i = embaralhadas.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[embaralhadas[i], embaralhadas[j]] = [embaralhadas[j], embaralhadas[i]]
  }
  return embaralhadas.slice(0, opts.quantidade)
}
