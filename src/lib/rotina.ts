import { AREAS, MATERIAS, type AreaId, type CicloId, type Materia, type Topico } from '../data/matriz'
import { aulasDo, type Aula } from '../data/subtopicos'
import type { Perfil } from './storage'

export type TipoSessao = 'teoria' | 'exercicios' | 'revisao' | 'simulado' | 'redacao'

export interface Sessao {
  id: string
  data: string // AAAA-MM-DD
  tipo: TipoSessao
  minutos: number
  materia?: Materia
  topico?: Topico
  aula?: Aula
  titulo: string
}

export type Modo = 'leve' | 'equilibrado' | 'intenso'

export interface ConfigModo {
  nome: string
  resumo: string
  horasSemana: number
  dias: number[]
  /** Só os tópicos que mais caem (mais as áreas de foco). */
  essencial: boolean
  exerciciosPorTopico: number
  redacoesPorSemana: number
  /** Um simulado de 5 horas a cada N semanas (fora da reta final). */
  simuladoACada: number
}

export const MODOS: Record<Modo, ConfigModo> = {
  leve: {
    nome: 'Leve', resumo: 'Para quem trabalha ou estuda. Cerca de 1 hora por dia, focada no que mais cai.',
    horasSemana: 7, dias: [1, 2, 3, 4, 5, 6], essencial: true, exerciciosPorTopico: 1, redacoesPorSemana: 0.5, simuladoACada: 8,
  },
  equilibrado: {
    nome: 'Equilibrado', resumo: 'Cerca de 2 horas por dia. Todo o conteúdo, com redação toda semana e simulado todo mês.',
    horasSemana: 14, dias: [1, 2, 3, 4, 5, 6], essencial: false, exerciciosPorTopico: 1, redacoesPorSemana: 1, simuladoACada: 4,
  },
  intenso: {
    nome: 'Intenso', resumo: 'Para cursos de alta concorrência e quem tem tempo livre. 4 horas ou mais por dia, com mais questões e simulados.',
    horasSemana: 28, dias: [1, 2, 3, 4, 5, 6], essencial: false, exerciciosPorTopico: 2, redacoesPorSemana: 2, simuladoACada: 2,
  },
}

export const MIN = { teoria: 40, exercicios: 50, revisao: 50, redacao: 60, simulado: 300 } as const
/** Mantido para quem ainda usa o tamanho "padrão" de sessão. */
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
const somaDias = (s: string, n: number) => new Date(parseDia(s).getTime() + n * DIA_MS).toISOString().slice(0, 10)
const diasEntre = (a: string, b: string) => Math.round((parseDia(b).getTime() - parseDia(a).getTime()) / DIA_MS)

export const modoDo = (p: Perfil): Modo => p.modo ?? 'equilibrado'
export const inicioDo = (p: Perfil): string => p.dataInicio ?? '2026-12-14'
/** Último dia do plano: a data escolhida pelo aluno, nunca depois da prova. */
export const fimDo = (p: Perfil): string => (p.dataFim && p.dataFim < p.dataProva ? p.dataFim : somaDias(p.dataProva, -1))

export function semanasAteProva(perfil: Perfil, hoje: Date): number {
  return Math.max(0, Math.ceil(diasEntre(isoDia(hoje), perfil.dataProva) / 7))
}

/**
 * Prioridade de um tópico na revisão: peso na prova, mais um bônus se a matéria é fraca,
 * e mais ainda quando o aluno erra muito naquele tópico.
 */
export function prioridade(
  topico: Topico, materia: Materia, perfil: Perfil, dominio: Record<string, { dominio: number }>,
): number {
  const fraco = perfil.materiasFracas.includes(materia.id) ? 1.5 : 1
  const foco = perfil.focos?.includes(materia.area) ? 1.3 : 1
  const dom = dominio[topico.id]?.dominio ?? 0.3
  return topico.peso * fraco * foco * (1.3 - dom)
}

/** Tópicos que entram no plano, já na ordem de estudo de cada matéria. */
export function topicosDoPlano(perfil: Perfil): { m: Materia; tp: Topico }[] {
  const cfg = MODOS[modoDo(perfil)]
  return MATERIAS.flatMap((m) =>
    m.topicos
      .filter((tp) => !cfg.essencial || tp.peso === 3 || (tp.peso === 2 && (perfil.focos?.includes(m.area) || perfil.materiasFracas.includes(m.id))))
      .map((tp) => ({ m, tp })),
  )
}

type Item = Omit<Sessao, 'id' | 'data'>

/** Fila de conteúdo de cada área: aulas em ordem e, ao fim de cada tópico, os exercícios. */
function filasDeConteudo(perfil: Perfil): Record<AreaId, Item[]> {
  const cfg = MODOS[modoDo(perfil)]
  const filas = {} as Record<AreaId, Item[]>
  for (const a of AREAS) {
    // dentro da área, alterna as matérias para avançarem juntas, respeitando a ordem de cada uma
    const porMateria = MATERIAS.filter((m) => m.area === a.id).map((m) => {
      const itens: Item[] = []
      for (const { tp } of topicosDoPlano(perfil).filter((x) => x.m.id === m.id)) {
        for (const aula of aulasDo(tp.id, tp.nome)) {
          itens.push({ tipo: 'teoria', minutos: MIN.teoria, materia: m, topico: tp, aula, titulo: aula.nome })
        }
        for (let i = 0; i < cfg.exerciciosPorTopico; i++) {
          itens.push({ tipo: 'exercicios', minutos: MIN.exercicios, materia: m, topico: tp, titulo: `Exercícios: ${tp.nome}` })
        }
      }
      return itens
    })
    const total = porMateria.map((x) => x.length)
    const usados = porMateria.map(() => 0)
    const fila: Item[] = []
    while (usados.some((u, i) => u < total[i])) {
      let melhor = -1
      for (let i = 0; i < porMateria.length; i++) {
        if (usados[i] >= total[i]) continue
        if (melhor < 0 || usados[i] / total[i] < usados[melhor] / total[melhor]) melhor = i
      }
      // duas aulas seguidas da mesma matéria, para dar continuidade
      for (let k = 0; k < 2 && usados[melhor] < total[melhor]; k++) fila.push(porMateria[melhor][usados[melhor]++])
    }
    filas[a.id] = fila
  }
  return filas
}

export interface Plano {
  sessoes: Sessao[]
  inicio: string
  fim: string
  /** Dia em que acaba a última aula nova (ou null se não couber). */
  fimConteudo: string | null
  /** Início da reta final (revisão e simulados). */
  inicioRetaFinal: string
  aulasTotal: number
  aulasAgendadas: number
  minutosConteudo: number
  minutosAgendadosConteudo: number
  /** Horas por semana necessárias para caber todo o conteúdo antes da reta final. */
  horasNecessarias: number
}

const cache = new Map<string, Plano>()

/**
 * Monta o plano inteiro, do dia de início ao fim:
 * - o conteúdo segue a ordem de estudo (história em ordem cronológica, matemática do básico ao avançado);
 * - as áreas se alternam, e as áreas de foco andam mais rápido;
 * - redação e simulados entram com a frequência do modo;
 * - nas últimas semanas (reta final) não há aula nova: só revisão, questões e simulados.
 */
export function gerarPlano(perfil: Perfil, dominio: Record<string, { dominio: number }> = {}): Plano {
  const chave = JSON.stringify([perfil, dominio])
  const salvo = cache.get(chave)
  if (salvo) return salvo
  const cfg = MODOS[modoDo(perfil)]
  const inicio = inicioDo(perfil)
  const fim = fimDo(perfil)
  const totalDias = Math.max(0, diasEntre(inicio, fim) + 1)
  const semanas = Math.max(1, Math.ceil(totalDias / 7))
  const semanasFinais = semanas >= 10 ? Math.min(8, Math.max(2, Math.round(semanas * 0.12))) : semanas >= 4 ? 1 : 0
  const inicioRetaFinal = somaDias(inicio, (semanas - semanasFinais) * 7)
  const dias = perfil.dias.length ? perfil.dias : cfg.dias
  const porDia = (perfil.horasSemana * 60) / dias.length

  const filas = filasDeConteudo(perfil)
  const totalArea = Object.fromEntries(AREAS.map((a) => [a.id, filas[a.id].reduce((s, x) => s + x.minutos, 0)])) as Record<AreaId, number>
  const usadoArea = Object.fromEntries(AREAS.map((a) => [a.id, 0])) as Record<AreaId, number>
  const pos = Object.fromEntries(AREAS.map((a) => [a.id, 0])) as Record<AreaId, number>
  const peso = (a: AreaId) => (perfil.focos?.includes(a) ? 1.6 : 1)
  // duas aulas seguidas da mesma área, para dar continuidade
  let bloco: { area: AreaId; resto: number } | null = null
  function proximoConteudo(): Item | null {
    if (bloco && bloco.resto > 0 && pos[bloco.area] < filas[bloco.area].length) {
      bloco.resto--
      const item = filas[bloco.area][pos[bloco.area]++]
      usadoArea[bloco.area] += item.minutos
      return item
    }
    let melhor: AreaId | null = null
    for (const a of AREAS) {
      if (pos[a.id] >= filas[a.id].length) continue
      const f = usadoArea[a.id] / totalArea[a.id] / peso(a.id)
      if (!melhor || f < usadoArea[melhor] / totalArea[melhor] / peso(melhor)) melhor = a.id
    }
    if (!melhor) return null
    bloco = { area: melhor, resto: 1 }
    const item = filas[melhor][pos[melhor]++]
    usadoArea[melhor] += item.minutos
    return item
  }

  // revisão: tópicos já estudados, por prioridade, girando
  const revisaveis = topicosDoPlano(perfil)
    .map((x) => ({ ...x, p: prioridade(x.tp, x.m, perfil, dominio) }))
    .sort((a, b) => b.p - a.p || a.tp.id.localeCompare(b.tp.id))
  let rev = 0
  const proximaRevisao = (tipo: 'revisao' | 'exercicios'): Item => {
    const { m, tp } = revisaveis[rev++ % revisaveis.length]
    return { tipo, minutos: MIN[tipo], materia: m, topico: tp, titulo: `${tipo === 'revisao' ? 'Revisão' : 'Questões'}: ${tp.nome}` }
  }

  const sessoes: Sessao[] = []
  let fimConteudo: string | null = null
  let minutosAgendadosConteudo = 0
  let redacaoAcum = 0
  for (let s = 0; s < semanas; s++) {
    const diasSemana: string[] = []
    for (let d = 0; d < 7; d++) {
      const data = somaDias(inicio, s * 7 + d)
      if (data > fim) break
      if (dias.includes(parseDia(data).getUTCDay())) diasSemana.push(data)
    }
    if (!diasSemana.length) continue
    const final = diasSemana[0] >= inicioRetaFinal
    const fixos: { data: string; item: Item }[] = []
    // simulado no último dia de estudo da semana
    const simulado = final ? true : s > 0 && (s + 1) % cfg.simuladoACada === 0
    if (simulado) fixos.push({ data: diasSemana[diasSemana.length - 1], item: { tipo: 'simulado', minutos: MIN.simulado, titulo: 'Simulado ENEM com cronômetro de 5 horas' } })
    redacaoAcum += cfg.redacoesPorSemana
    const nRed = Math.floor(redacaoAcum)
    redacaoAcum -= nRed
    for (let r = 0; r < nRed; r++) {
      const d = diasSemana[Math.min(diasSemana.length - 1, Math.floor(((r + 1) * diasSemana.length) / (nRed + 1)))]
      fixos.push({ data: d, item: { tipo: 'redacao', minutos: MIN.redacao, titulo: 'Redação: escrever um texto e revisar pelas competências' } })
    }
    for (const data of diasSemana) {
      let livre = porDia
      const doDia: Item[] = []
      for (const f of fixos.filter((x) => x.data === data)) {
        doDia.push(f.item)
        livre -= f.item.minutos
      }
      while (livre >= 30) {
        let item: Item | null = null
        if (!final) item = proximoConteudo()
        if (item) {
          minutosAgendadosConteudo += item.minutos
          if (item.tipo === 'teoria') fimConteudo = data
        } else {
          item = proximaRevisao(final && rev % 2 === 1 ? 'exercicios' : 'revisao')
        }
        doDia.push(item)
        livre -= item.minutos
      }
      doDia.forEach((it, i) => sessoes.push({
        ...it, data, id: `${data}:${i}:${it.tipo}:${it.topico?.id ?? ''}:${it.aula?.id ?? ''}`,
      }))
    }
  }

  const minutosConteudo = AREAS.reduce((s, a) => s + totalArea[a.id], 0)
  const aulasTotal = AREAS.reduce((s, a) => s + filas[a.id].filter((x) => x.tipo === 'teoria').length, 0)
  const aulasAgendadas = sessoes.filter((x) => x.tipo === 'teoria').length
  const completo = aulasAgendadas >= aulasTotal
  const semanasConteudo = Math.max(1, semanas - semanasFinais)
  // horas por semana para caber o conteúdo + redação e simulados do modo
  const extrasSemana = cfg.redacoesPorSemana * MIN.redacao + MIN.simulado / cfg.simuladoACada
  const horasNecessarias = Math.ceil((minutosConteudo / semanasConteudo + extrasSemana) / 60)
  const plano: Plano = {
    sessoes, inicio, fim, fimConteudo: completo ? fimConteudo : null, inicioRetaFinal, aulasTotal, aulasAgendadas,
    minutosConteudo, minutosAgendadosConteudo, horasNecessarias,
  }
  if (cache.size > 20) cache.clear()
  cache.set(chave, plano)
  return plano
}

/** Sessões de uma semana (a partir de `inicio`, 7 dias). */
export function gerarSemana(perfil: Perfil, inicio: Date, dominio: Record<string, { dominio: number }> = {}): Sessao[] {
  const de = isoDia(inicio)
  const ate = somaDias(de, 6)
  return gerarPlano(perfil, dominio).sessoes.filter((s) => s.data >= de && s.data <= ate)
}

/**
 * Fase do plano: Nivelamento no começo (tópicos de base), Ataque na reta final
 * e Construção no meio.
 */
export function cicloAtual(perfil: Perfil, hoje: Date): CicloId {
  if (perfil.ciclo && perfil.ciclo !== 'auto') return perfil.ciclo
  const plano = gerarPlano(perfil)
  const dia = isoDia(hoje)
  if (dia >= plano.inicioRetaFinal) return 'ataque'
  const fimConteudo = plano.fimConteudo ?? plano.inicioRetaFinal
  const nivel = somaDias(plano.inicio, Math.round(diasEntre(plano.inicio, fimConteudo) * 0.2))
  return dia < nivel ? 'nivelamento' : 'construcao'
}

/** Quantas aulas o plano previa até hoje e quantas o aluno concluiu. */
export function andamento(perfil: Perfil, aulasConcluidas: string[], hoje = new Date()) {
  const dia = isoDia(hoje)
  const previstas = gerarPlano(perfil).sessoes.filter((s) => s.tipo === 'teoria' && s.data <= dia)
  const feitas = new Set(aulasConcluidas)
  const concluidas = gerarPlano(perfil).sessoes.filter((s) => s.tipo === 'teoria' && feitas.has(`${s.topico!.id}/${s.aula!.id}`)).length
  return { previstas: previstas.length, concluidas, diferenca: concluidas - previstas.length }
}

/** Início da semana (segunda-feira) que contém `d`. */
export function inicioDaSemana(d: Date): Date {
  const x = parseDia(isoDia(d))
  const dia = x.getUTCDay()
  const delta = dia === 0 ? -6 : 1 - dia
  return new Date(x.getTime() + delta * DIA_MS)
}

/** Índice da semana, contado a partir de uma data fixa. */
export function indiceSemana(d: Date): number {
  return Math.floor(inicioDaSemana(d).getTime() / (7 * DIA_MS))
}

export function formatarData(s: string, ano = false): string {
  return parseDia(s).toLocaleDateString('pt-BR', { timeZone: 'UTC', day: 'numeric', month: 'long', ...(ano ? { year: 'numeric' } : {}) })
}
