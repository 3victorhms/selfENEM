import { useSyncExternalStore } from 'react'

// Tudo fica salvo no próprio navegador (localStorage): custo zero e funciona offline.
// Uma sincronização na nuvem (ex.: Supabase) pode ser adicionada depois sem mudar as telas.

export interface Perfil {
  nome: string
  dataProva: string // AAAA-MM-DD
  horasSemana: number
  dias: number[] // 0 = domingo ... 6 = sábado
  materiasFracas: string[]
  lingua: 'ingles' | 'espanhol'
}

export interface Resposta {
  chave: string // ano-index
  topicos: string[]
  acertou: boolean
  em: string
}

export interface Estado {
  perfil: Perfil | null
  respostas: Resposta[]
  sessoesFeitas: string[] // ids de sessões da rotina marcadas como feitas
}

const CHAVE = 'selfenem:v1'
const vazio: Estado = { perfil: null, respostas: [], sessoesFeitas: [] }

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
