import { describe, expect, it } from 'vitest'
import { andamento, cicloAtual, gerarPlano, gerarSemana, inicioDaSemana, MODOS } from './rotina'
import type { Perfil } from './storage'

const perfil: Perfil = {
  nome: 'Ana',
  dataProva: '2027-11-07',
  horasSemana: 14,
  dias: [1, 2, 3, 4, 5, 6],
  materiasFracas: [],
  lingua: 'ingles',
  modo: 'equilibrado',
  dataInicio: '2026-12-14',
}
const segunda = new Date('2027-02-01T12:00:00Z')
const ordem = (p: Perfil, topico: string) => gerarPlano(p).sessoes.findIndex((s) => s.topico?.id === topico && s.tipo === 'teoria')

describe('plano de estudos', () => {
  it('usa só os dias escolhidos e não passa das horas da semana', () => {
    const s = gerarSemana(perfil, segunda)
    for (const x of s) expect([1, 2, 3, 4, 5, 6]).toContain(new Date(x.data + 'T12:00:00Z').getUTCDay())
    const minutos = s.reduce((t, x) => t + x.minutos, 0)
    expect(minutos).toBeLessThanOrEqual(14 * 60 + 6 * 40)
    expect(minutos).toBeGreaterThan(14 * 60 * 0.8)
  })

  it('história em ordem cronológica e matemática do básico ao avançado', () => {
    expect(ordem(perfil, 'antiguidade')).toBeLessThan(ordem(perfil, 'medieval'))
    expect(ordem(perfil, 'medieval')).toBeLessThan(ordem(perfil, 'brasil-colonia'))
    expect(ordem(perfil, 'brasil-colonia')).toBeLessThan(ordem(perfil, 'brasil-imperio'))
    expect(ordem(perfil, 'ditadura')).toBeLessThan(ordem(perfil, 'nova-republica'))
    expect(ordem(perfil, 'basica')).toBeLessThan(ordem(perfil, 'proporcao'))
    expect(ordem(perfil, 'funcoes')).toBeLessThan(ordem(perfil, 'exp-log'))
  })

  it('exercícios do tópico vêm depois das aulas dele', () => {
    const s = gerarPlano(perfil).sessoes
    const ex = s.findIndex((x) => x.tipo === 'exercicios' && x.topico?.id === 'interpretacao')
    const ultimaAula = s.map((x) => x.tipo === 'teoria' && x.topico?.id === 'interpretacao').lastIndexOf(true)
    expect(ex).toBeGreaterThan(ultimaAula)
  })

  it('no modo equilibrado cabe todo o conteúdo antes da reta final', () => {
    const p = gerarPlano(perfil)
    expect(p.fimConteudo).not.toBeNull()
    expect(p.fimConteudo! < p.inicioRetaFinal).toBe(true)
    expect(p.aulasAgendadas).toBe(p.aulasTotal)
  })

  it('avisa quando não dá tempo e diz quantas horas seriam precisas', () => {
    const p = gerarPlano({ ...perfil, horasSemana: 4, dataInicio: '2027-06-01' })
    expect(p.fimConteudo).toBeNull()
    expect(p.horasNecessarias).toBeGreaterThan(4)
  })

  it('o modo leve tem menos aulas e o intenso tem mais questões e simulados', () => {
    const leve = gerarPlano({ ...perfil, modo: 'leve', horasSemana: MODOS.leve.horasSemana })
    const intenso = gerarPlano({ ...perfil, modo: 'intenso', horasSemana: MODOS.intenso.horasSemana })
    const normal = gerarPlano(perfil)
    expect(leve.aulasTotal).toBeLessThan(normal.aulasTotal)
    const conta = (p: typeof normal, t: string) => p.sessoes.filter((x) => x.tipo === t).length
    expect(conta(intenso, 'simulado')).toBeGreaterThan(conta(normal, 'simulado'))
    expect(conta(intenso, 'exercicios')).toBeGreaterThan(conta(normal, 'exercicios'))
  })

  it('áreas de foco andam mais rápido', () => {
    const comFoco = { ...perfil, focos: ['matematica' as const] }
    const ate = (p: Perfil) => gerarPlano(p).sessoes.filter((s) => s.data < '2027-03-01' && s.materia?.area === 'matematica').length
    expect(ate(comFoco)).toBeGreaterThan(ate(perfil))
  })

  it('na reta final só tem revisão, questões, redação e simulado', () => {
    const p = gerarPlano(perfil)
    const final = p.sessoes.filter((s) => s.data >= p.inicioRetaFinal)
    expect(final.some((x) => x.tipo === 'simulado')).toBe(true)
    expect(final.some((x) => x.tipo === 'teoria')).toBe(false)
  })

  it('não agenda nada antes do início nem depois do fim', () => {
    const p = gerarPlano({ ...perfil, dataFim: '2027-08-31' })
    expect(p.sessoes[0].data >= '2026-12-14').toBe(true)
    expect(p.sessoes[p.sessoes.length - 1].data <= '2027-08-31').toBe(true)
  })

  it('compara aulas previstas com as concluídas', () => {
    const a = andamento(perfil, ['interpretacao/como-ler-o-comando-da-questao'], new Date('2026-12-16T12:00:00'))
    expect(a.previstas).toBeGreaterThan(1)
    expect(a.concluidas).toBe(1)
    expect(a.diferenca).toBeLessThan(0)
  })

  it('inicioDaSemana devolve a segunda-feira', () => {
    expect(inicioDaSemana(new Date('2027-02-07T12:00:00Z')).toISOString().slice(0, 10)).toBe('2027-02-01')
  })

  it('fases: Nivelamento no começo, Ataque na reta final', () => {
    expect(cicloAtual(perfil, new Date('2026-12-20T12:00:00'))).toBe('nivelamento')
    expect(cicloAtual(perfil, new Date('2027-05-01T12:00:00'))).toBe('construcao')
    expect(cicloAtual(perfil, new Date('2027-10-15T12:00:00'))).toBe('ataque')
  })
})
