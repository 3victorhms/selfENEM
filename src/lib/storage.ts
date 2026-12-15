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
}

export interface Resposta {
  chave: string // ano-index
  topicos: string[]
  acertou: boolean
  em: string
}

export type Tema = 'sistema' | 'claro' | 'escuro'

export interface Estado {
  perfil: Perfil | null
  respostas: Resposta[]
  sessoesFeitas: string[] // ids de sessões da rotina marcadas como feitas
  minutosPorDia: Record<string, number> // AAAA-MM-DD -> minutos estudados
  anotacoes: Record<string, string> // tópico -> anotações do aluno
  videosEscolhidos: Record<string, string> // tópico -> id de vídeo do YouTube colado pelo aluno
  tema: Tema
}

const CHAVE = 'selfenem:v1'
const vazio: Estado = { perfil: null, respostas: [], sessoesFeitas: [], minutosPorDia: {}, anotacoes: {}, videosEscolhidos: {}, tema: 'sistema' }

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

export function exportarJSON(): string {
  return JSON.stringify(atual, null, 2)
}

export function importarJSON(texto: string) {
  const dados = JSON.parse(texto) as Estado
  if (!Array.isArray(dados.respostas)) throw new Error('Arquivo inválido')
  setEstado(() => ({ ...vazio, ...dados }))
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
