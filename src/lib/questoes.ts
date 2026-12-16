import { MATERIAS, type AreaId } from '../data/matriz'
import { BANCAS, bancaPorId, type Parte } from '../data/bancas'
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
  texto?: string // texto extraído de questões que vêm como imagem (FUVEST), para classificar e para leitores de tela
  resolucao?: string // correção comentada (simulados autorais)
}

export interface Prova {
  title: string
  year: number
  id?: string // "2024", "2015-reaplicacao", "fuvest-2025"; sem id, é a prova regular do ENEM no ano (API enem.dev)
  banca?: string // id em src/data/bancas.ts; sem banca, é 'enem'
  tipo?: string // regular, reaplicacao, segunda-aplicacao, digital, 1-fase... (nomes em Banca.tipos)
  arquivo?: string // caminho do JSON das questões, para provas importadas dos PDFs oficiais
  fonte?: string // página oficial com os PDFs
}

export const idProva = (p: Prova) => p.id ?? String(p.year)
export const bancaDe = (p: Prova) => p.banca ?? 'enem'

/** Banca de uma prova pelo id: provas de outras bancas têm o id começando pela banca ("fuvest-2025"). */
export function bancaDoId(id: string): string {
  return BANCAS.find((b) => b.id !== 'enem' && id.startsWith(`${b.id}-`))?.id ?? 'enem'
}

/** Origem de uma questão para mostrar ao aluno: "ENEM 2015 reaplicação", "FUVEST 2025". */
export function origemDaQuestao(q: Questao): string {
  const id = q.prova ?? String(q.year)
  if (ehProvaAutoral(id)) return 'Simulado autoral selfENEM'
  const banca = bancaPorId(bancaDoId(id))
  const tipo = id.replace(/^.*?\d{4}-?/, '')
  const rotulo = tipo ? banca.tipos[tipo] ?? '' : ''
  return `${banca.nome} ${q.year}${rotulo ? ' ' + rotulo : ''}`
}

/** Partes do simulado (dias, fase) de uma prova, conforme a banca e o ano. */
export function partesDaProva(id: string, ano: number): Parte[] {
  return bancaPorId(bancaDoId(id)).partes(ano)
}

/** Nome curto para chips e listas: "2015", "2015 reaplicação". */
export function rotuloProva(p: Prova): string {
  const tipo = p.tipo ? bancaPorId(p.banca).tipos[p.tipo] ?? p.tipo : ''
  return `${p.year}${tipo ? ' ' + tipo : ''}`
}

/** Listas de provas importadas dos PDFs oficiais, uma por pasta (veja src/data/bancas.ts). */
const ARQUIVOS_DE_PROVAS = ['inep/provas.json', 'fuvest/provas.json']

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

/** Provas regulares do ENEM (enem.dev) mais as importadas dos PDFs oficiais (INEP, FUVEST...), de todas as bancas. */
export function listarProvas(): Promise<Prova[]> {
  provas ??= (async () => {
    const regulares = await getJSON<Prova[]>(`${base}data/provas.json`).catch(() => getJSON<Prova[]>(`${API}/exams`))
    const importadas = (await Promise.all(
      ARQUIVOS_DE_PROVAS.map((a) => getJSON<Prova[]>(`${base}${a}`, 0).catch(() => [] as Prova[])),
    )).flat()
    const ids = new Set(regulares.map(idProva))
    const todas: Prova[] = [...regulares.map(({ title, year }): Prova => ({ title, year, banca: 'enem', tipo: 'regular' })), ...importadas.filter((p) => !ids.has(idProva(p)))]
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
      if (prova?.arquivo) return (await getJSON<Questao[]>(`${base}${prova.arquivo}`)).map(comArea)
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

/** Área por palavras-chave, para provas (como a FUVEST) que misturam as matérias sem ordem fixa. */
export function inferirArea(q: Questao): AreaId {
  const texto = normalizar([q.texto, q.context, q.alternativesIntroduction, ...q.alternatives.map((a) => a.text)].filter(Boolean).join(' '))
  const pontos = new Map<AreaId, number>()
  for (const m of MATERIAS) {
    if (m.id === 'lingua-estrangeira') continue
    for (const tp of m.topicos) {
      for (const p of tp.palavras) {
        const pn = normalizar(p)
        if (pn.length < 4) continue
        const n = texto.split(pn).length - 1
        if (n) pontos.set(m.area, (pontos.get(m.area) ?? 0) + n)
      }
    }
  }
  // sem pistas, o mais comum é ser questão de interpretação de texto
  return [...pontos].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'linguagens'
}

const comArea = (q: Questao): Questao => (q.discipline ? q : { ...q, discipline: inferirArea(q) })

function normalizar(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
}

/** Liga uma questão aos tópicos da matriz por palavras-chave, dentro da área da questão. */
export function topicosDaQuestao(q: Questao): string[] {
  const texto = normalizar(
    [q.texto, q.context, q.alternativesIntroduction, ...q.alternatives.map((a) => a.text)].filter(Boolean).join(' '),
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
