import { AREAS, MATERIAS, NIVELAMENTO, type CicloId, type Materia, type Topico } from '../data/matriz'
import type { Perfil } from './storage'

export type TipoSessao = 'teoria' | 'exercicios' | 'revisao' | 'simulado' | 'redacao'

export interface Sessao {
  id: string
  data: string // AAAA-MM-DD
  tipo: TipoSessao
  minutos: number
  materia?: Materia
  topico?: Topico
  titulo: string
}

export const MINUTOS_SESSAO = 50
const DIA_MS = 86_400_000

/** Data AAAA-MM-DD no fuso do aparelho (para "hoje" não virar amanhã às 21h no Brasil). */
export function isoDia(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function parseDia(s: string): Date {
  return new Date(s + 'T12:00:00Z')
}

export function semanasAteProva(perfil: Perfil, hoje: Date): number {
  return Math.max(0, Math.ceil((parseDia(perfil.dataProva).getTime() - parseDia(isoDia(hoje)).getTime()) / (7 * DIA_MS)))
}

/**
 * Ciclo da semana: o aluno pode escolher no perfil; no automático,
 * Nivelamento até ~34 semanas da prova, Ataque nas últimas 10 e Construção no meio.
 */
export function cicloAtual(perfil: Perfil, hoje: Date): CicloId {
  if (perfil.ciclo && perfil.ciclo !== 'auto') return perfil.ciclo
  const s = semanasAteProva(perfil, hoje)
  if (s <= 10) return 'ataque'
  if (s > 34) return 'nivelamento'
  return 'construcao'
}

/**
 * Prioridade de um tópico: peso na prova, mais um bônus se a matéria é fraca,
 * e mais ainda quando o aluno erra muito naquele tópico.
 */
export function prioridade(
  topico: Topico, materia: Materia, perfil: Perfil, dominio: Record<string, { dominio: number }>, ciclo: CicloId = 'construcao',
): number {
  const fraco = perfil.materiasFracas.includes(materia.id) ? 1.5 : 1
  const dom = dominio[topico.id]?.dominio ?? 0.3
  const base = ciclo === 'nivelamento' && NIVELAMENTO.has(topico.id) ? 2.5 : 1
  return topico.peso * fraco * base * (1.3 - dom)
}

/**
 * Monta as sessões de uma semana (a partir de `inicio`, 7 dias).
 * - Divide as horas da semana em sessões de 50 min nos dias disponíveis.
 * - Escolhe tópicos por prioridade, alternando áreas para não cansar.
 * - Cada tópico novo tem teoria (com videoaula) e depois exercícios.
 * - Uma sessão de redação por semana; nas 4 semanas finais, entram simulados e revisão.
 */
export function gerarSemana(
  perfil: Perfil,
  inicio: Date,
  dominio: Record<string, { dominio: number }> = {},
  semanaIndice = 0,
): Sessao[] {
  const diasUteis: string[] = []
  for (let i = 0; i < 7; i++) {
    const d = new Date(parseDia(isoDia(inicio)).getTime() + i * DIA_MS)
    if (perfil.dias.includes(d.getUTCDay()) && isoDia(d) < perfil.dataProva) diasUteis.push(isoDia(d))
  }
  if (diasUteis.length === 0) return []

  const total = Math.max(1, Math.round((perfil.horasSemana * 60) / MINUTOS_SESSAO))
  const reta = semanasAteProva(perfil, inicio) <= 4
  const ciclo = cicloAtual(perfil, inicio)

  // fila de tópicos por prioridade, girando pelas áreas
  const porArea = AREAS.map((a) =>
    MATERIAS.filter((m) => m.area === a.id)
      .flatMap((m) => m.topicos.map((tp) => ({ tp, m, p: prioridade(tp, m, perfil, dominio, ciclo) })))
      .sort((x, y) => y.p - x.p || x.tp.id.localeCompare(y.tp.id)),
  )
  // desloca a fila a cada semana para variar os tópicos
  porArea.forEach((fila) => {
    const n = fila.length ? (semanaIndice * 2) % fila.length : 0
    fila.push(...fila.splice(0, n))
  })

  const tarefas: Omit<Sessao, 'id' | 'data'>[] = []
  tarefas.push({ tipo: 'redacao', minutos: MINUTOS_SESSAO, titulo: 'Redação: escrever um texto e revisar pela competência' })
  if (reta || ciclo === 'ataque') {
    tarefas.push({ tipo: 'simulado', minutos: MINUTOS_SESSAO * 2, titulo: 'Simulado cronometrado (45 questões)' })
  }
  let a = semanaIndice % AREAS.length
  const usados = porArea.map(() => 0)
  while (tarefas.length < total) {
    const fila = porArea[a]
    const item = fila[usados[a] % fila.length]
    usados[a]++
    if (ciclo === 'ataque' && !reta && (dominio[item.tp.id]?.dominio ?? 0.3) >= 0.5) {
      // no Ataque, tópico que o aluno já domina vira só treino de questões
      tarefas.push({ tipo: 'exercicios', minutos: MINUTOS_SESSAO, materia: item.m, topico: item.tp, titulo: `Questões: ${item.tp.nome}` })
    } else if (reta) {
      tarefas.push({ tipo: 'revisao', minutos: MINUTOS_SESSAO, materia: item.m, topico: item.tp, titulo: `Revisão: ${item.tp.nome}` })
    } else {
      tarefas.push({ tipo: 'teoria', minutos: MINUTOS_SESSAO, materia: item.m, topico: item.tp, titulo: `Teoria + videoaula: ${item.tp.nome}` })
      if (tarefas.length < total) {
        tarefas.push({ tipo: 'exercicios', minutos: MINUTOS_SESSAO, materia: item.m, topico: item.tp, titulo: `Exercícios: ${item.tp.nome}` })
      }
    }
    a = (a + 1) % AREAS.length
  }

  // distribui pelos dias de forma equilibrada, mantendo teoria antes dos exercícios
  return tarefas.slice(0, total).map((s, i) => {
    const data = diasUteis[Math.floor((i * diasUteis.length) / total)]
    return { ...s, data, id: `${data}:${i}:${s.tipo}:${s.topico?.id ?? ''}` }
  })
}

/** Início da semana (segunda-feira) que contém `d`. */
export function inicioDaSemana(d: Date): Date {
  const x = parseDia(isoDia(d))
  const dia = x.getUTCDay()
  const delta = dia === 0 ? -6 : 1 - dia
  return new Date(x.getTime() + delta * DIA_MS)
}

/** Índice da semana, contado a partir de uma data fixa, para girar os tópicos. */
export function indiceSemana(d: Date): number {
  return Math.floor(inicioDaSemana(d).getTime() / (7 * DIA_MS))
}
