import { useSyncExternalStore } from 'react'
import { isoDia } from './rotina'

// Tudo fica salvo no próprio navegador (localStorage): custo zero e funciona offline.
// Uma sincronização na nuvem (ex.: Supabase) pode ser adicionada depois sem mudar as telas.

export interface Perfil {
  nome: string
  dataProva: string // AAAA-MM-DD
  horasSemana: number
  dias: number[] // 0 = domingo ... 6 = sábado
  materiasFracas: string[]
  lingua: 'ingles' | 'espanhol'
  ciclo?: 'auto' | 'nivelamento' | 'construcao' | 'ataque'
  modo?: 'leve' | 'equilibrado' | 'intenso'
  focos?: ('linguagens' | 'ciencias-humanas' | 'ciencias-natureza' | 'matematica')[] // até 2 áreas
  dataInicio?: string // AAAA-MM-DD, começo do plano
  dataFim?: string // AAAA-MM-DD, até quando quer terminar (padrão: véspera da prova)
  meta?: { curso: string; faculdade: string; nota?: number }
}

export interface Resposta {
  chave: string // ano-index
  topicos: string[]
  acertou: boolean
  em: string
}

export type Tema = 'sistema' | 'claro' | 'escuro'

export interface Redacao { texto: string; atualizado: string }

/** Simulado em andamento: sobrevive a recarregar a página. */
export interface SimuladoAtual {
  prova: string // id da prova
  titulo: string
  dia: 1 | 2
  inicio: number // ms
  duracaoMin: number
  respostas: Record<string, string> // chave da questão -> letra
}

export interface ResultadoSimulado {
  id: string
  prova: string
  titulo: string
  dia: 1 | 2
  data: string // ISO
  minutos: number
  acertos: number
  total: number
  porArea: Record<string, { acertos: number; total: number }>
}

export interface Estado {
  perfil: Perfil | null
  respostas: Resposta[]
  sessoesFeitas: string[] // ids de sessões da rotina marcadas como feitas
  minutosPorDia: Record<string, number> // AAAA-MM-DD -> minutos estudados
  anotacoes: Record<string, string> // tópico -> anotações do aluno
  videosEscolhidos: Record<string, string> // "tópico/aula" (ou tópico) -> id de vídeo do YouTube colado pelo aluno
  aulasConcluidas: string[] // "tópico/aula" das videoaulas marcadas como concluídas
  redacoes: Record<string, Redacao> // id do tema -> texto escrito
  simulados: ResultadoSimulado[]
  simuladoAtual: SimuladoAtual | null
  tema: Tema
  dono?: string // id da conta a que este progresso pertence
}

const CHAVE = 'selfenem:v1'
const vazio: Estado = { perfil: null, respostas: [], sessoesFeitas: [], minutosPorDia: {}, anotacoes: {}, videosEscolhidos: {}, aulasConcluidas: [], redacoes: {}, simulados: [], simuladoAtual: null, tema: 'sistema' }

function ler(): Estado {
  try {
    const bruto = localStorage.getItem(CHAVE)
    return bruto ? { ...vazio, ...JSON.parse(bruto) } : vazio
  } catch {
    return vazio
  }
}

let atual: Estado = typeof localStorage === 'undefined' ? vazio : ler()
const ouvintes = new Set<() => void>()

export function getEstado(): Estado {
  return atual
}

export function setEstado(muda: (e: Estado) => Estado) {
  atual = muda(atual)
  localStorage.setItem(CHAVE, JSON.stringify(atual))
  ouvintes.forEach((f) => f())
}

export function useEstado(): Estado {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f)
      return () => ouvintes.delete(f)
    },
    getEstado,
  )
}

export function assinar(f: () => void): () => void {
  ouvintes.add(f)
  return () => { ouvintes.delete(f) }
}

/** Troca todo o progresso (ex.: ao sair da conta, volta ao vazio mantendo o tema). */
export function substituirEstado(novo: Partial<Estado> | null) {
  setEstado((e) => ({ ...vazio, tema: e.tema, ...(novo ?? {}) }))
}

/**
 * Junta o progresso do aparelho com o da nuvem sem perder nada:
 * respostas e sessões são somadas, minutos ficam com o maior valor do dia,
 * perfil e anotações da nuvem têm preferência quando existem.
 * Se o aparelho tinha progresso de OUTRA conta, ele é descartado.
 */
export function juntar(local: Estado, remoto: Partial<Estado> | null, dono: string): Estado {
  const base: Estado = local.dono && local.dono !== dono ? { ...vazio, tema: local.tema } : local
  if (!remoto) return { ...base, dono }
  const chaveResp = (r: Resposta) => `${r.chave}|${r.em}`
  const respostas = [...(remoto.respostas ?? [])]
  const vistas = new Set(respostas.map(chaveResp))
  for (const r of base.respostas) if (!vistas.has(chaveResp(r))) respostas.push(r)
  respostas.sort((a, b) => a.em.localeCompare(b.em))
  const minutosPorDia = { ...base.minutosPorDia }
  for (const [d, m] of Object.entries(remoto.minutosPorDia ?? {})) minutosPorDia[d] = Math.max(m, minutosPorDia[d] ?? 0)
  return {
    perfil: remoto.perfil ?? base.perfil,
    respostas,
    sessoesFeitas: [...new Set([...(remoto.sessoesFeitas ?? []), ...base.sessoesFeitas])],
    minutosPorDia,
    anotacoes: { ...base.anotacoes, ...Object.fromEntries(Object.entries(remoto.anotacoes ?? {}).filter(([, v]) => v)) },
    videosEscolhidos: { ...base.videosEscolhidos, ...(remoto.videosEscolhidos ?? {}) },
    aulasConcluidas: [...new Set([...(remoto.aulasConcluidas ?? []), ...(base.aulasConcluidas ?? [])])],
    redacoes: juntarRedacoes(base.redacoes ?? {}, remoto.redacoes ?? {}),
    simulados: [...new Map([...(base.simulados ?? []), ...(remoto.simulados ?? [])].map((x) => [x.id, x])).values()].sort((a, b) => a.data.localeCompare(b.data)),
    simuladoAtual: [base.simuladoAtual, remoto.simuladoAtual].filter(Boolean).sort((a, b) => b!.inicio - a!.inicio)[0] ?? null,
    tema: base.tema,
    dono,
  }
}

function juntarRedacoes(a: Record<string, Redacao>, b: Record<string, Redacao>) {
  const r = { ...a }
  for (const [id, red] of Object.entries(b)) if (!r[id] || red.atualizado > r[id].atualizado) r[id] = red
  return r
}

/** Marca ou desmarca uma videoaula como concluída. */
export function alternarAula(chave: string) {
  setEstado((e) => ({
    ...e,
    aulasConcluidas: e.aulasConcluidas.includes(chave) ? e.aulasConcluidas.filter((x) => x !== chave) : [...e.aulasConcluidas, chave],
  }))
}

export function salvarRedacao(id: string, texto: string) {
  setEstado((e) => ({ ...e, redacoes: { ...e.redacoes, [id]: { texto, atualizado: new Date().toISOString() } } }))
}

export function mesclarEstado(remoto: Partial<Estado> | null, dono: string) {
  const novo = juntar(getEstado(), remoto, dono)
  if (JSON.stringify(novo) !== JSON.stringify(getEstado())) setEstado(() => novo)
}

/** Domínio de 0 a 1 por tópico, a partir das respostas (média com suavização). */
export function dominioPorTopico(respostas: Resposta[]): Record<string, { acertos: number; total: number; dominio: number }> {
  const r: Record<string, { acertos: number; total: number; dominio: number }> = {}
  for (const resp of respostas) {
    for (const tp of resp.topicos) {
      r[tp] ??= { acertos: 0, total: 0, dominio: 0 }
      r[tp].total++
      if (resp.acertou) r[tp].acertos++
    }
  }
  for (const k of Object.keys(r)) {
    // suavização: começa em 0,3 e converge para a taxa real de acertos
    r[k].dominio = (r[k].acertos + 0.3 * 3) / (r[k].total + 3)
  }
  return r
}

/** Marca ou desmarca uma sessão e soma/subtrai os minutos no dia em que foi feita. */
export function alternarSessao(id: string, minutos: number, hoje = isoDia(new Date())) {
  setEstado((e) => {
    const feita = e.sessoesFeitas.includes(id)
    const atual = e.minutosPorDia[hoje] ?? 0
    return {
      ...e,
      sessoesFeitas: feita ? e.sessoesFeitas.filter((x) => x !== id) : [...e.sessoesFeitas, id],
      minutosPorDia: { ...e.minutosPorDia, [hoje]: Math.max(0, atual + (feita ? -minutos : minutos)) },
    }
  })
}

/** Questões respondidas por dia (AAAA-MM-DD). */
export function questoesPorDia(respostas: Resposta[]): Record<string, number> {
  const r: Record<string, number> = {}
  for (const x of respostas) {
    const d = isoDia(new Date(x.em))
    r[d] = (r[d] ?? 0) + 1
  }
  return r
}

/** Extrai o id de um link do YouTube (watch, youtu.be, shorts, embed). */
export function idDoYoutube(link: string): string | null {
  const m = link.match(/(?:youtu\.be\/|v=|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/)
  return m ? m[1] : /^[\w-]{11}$/.test(link.trim()) ? link.trim() : null
}
