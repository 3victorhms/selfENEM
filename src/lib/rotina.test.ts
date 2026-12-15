import { describe, expect, it } from 'vitest'
import { gerarSemana, inicioDaSemana, MINUTOS_SESSAO } from './rotina'
import type { Perfil } from './storage'

const perfil: Perfil = {
  nome: 'Ana',
  dataProva: '2027-11-07',
  horasSemana: 10,
  dias: [1, 2, 3, 4, 5],
  materiasFracas: ['matematica'],
  lingua: 'ingles',
}
const segunda = new Date('2027-02-01T12:00:00Z')

describe('gerarSemana', () => {
  it('usa só os dias escolhidos e respeita as horas da semana', () => {
    const s = gerarSemana(perfil, segunda)
    expect(s.length).toBe(Math.round((10 * 60) / MINUTOS_SESSAO))
    for (const x of s) expect([1, 2, 3, 4, 5]).toContain(new Date(x.data + 'T12:00:00Z').getUTCDay())
  })

  it('inclui redação e cobre as quatro áreas', () => {
    const s = gerarSemana(perfil, segunda)
    expect(s.some((x) => x.tipo === 'redacao')).toBe(true)
    expect(new Set(s.filter((x) => x.materia).map((x) => x.materia!.area)).size).toBe(4)
  })

  it('coloca teoria antes dos exercícios do mesmo tópico', () => {
    const s = gerarSemana(perfil, segunda)
    for (const ex of s.filter((x) => x.tipo === 'exercicios')) {
      const teoria = s.find((x) => x.tipo === 'teoria' && x.topico?.id === ex.topico?.id)!
      expect(teoria.data <= ex.data).toBe(true)
    }
  })

  it('prioriza tópicos com pouco domínio', () => {
    const fraco = gerarSemana(perfil, segunda, { basica: { dominio: 0 } })
    const forte = gerarSemana(perfil, segunda, { basica: { dominio: 1 }, estatistica: { dominio: 0 } })
    expect(fraco.some((x) => x.topico?.id === 'basica')).toBe(true)
    expect(forte.findIndex((x) => x.topico?.id === 'estatistica')).toBeLessThan(
      forte.findIndex((x) => x.topico?.id === 'basica') === -1 ? Infinity : forte.findIndex((x) => x.topico?.id === 'basica'),
    )
  })

  it('nas 4 semanas finais troca por revisão e simulado', () => {
    const s = gerarSemana(perfil, new Date('2027-10-18T12:00:00Z'))
    expect(s.some((x) => x.tipo === 'simulado')).toBe(true)
    expect(s.some((x) => x.tipo === 'teoria')).toBe(false)
  })

  it('não agenda nada depois da prova', () => {
    expect(gerarSemana(perfil, new Date('2027-11-15T12:00:00Z'))).toEqual([])
  })

  it('inicioDaSemana devolve a segunda-feira', () => {
    expect(inicioDaSemana(new Date('2027-02-07T12:00:00Z')).toISOString().slice(0, 10)).toBe('2027-02-01')
  })
})

describe('ciclos', () => {
  it('no Nivelamento puxa os tópicos de base', () => {
    const s = gerarSemana({ ...perfil, ciclo: 'nivelamento' }, segunda)
    const base = s.filter((x) => x.topico && ['interpretacao', 'basica', 'cartografia', 'citologia', 'estequiometria', 'mecanica', 'brasil-colonia', 'geometria-plana', 'estatistica', 'generos', 'gramatica', 'escalas-medidas', 'filo-antiga'].includes(x.topico.id))
    expect(base.length).toBeGreaterThan(s.filter((x) => x.topico).length / 2)
  })
  it('no Ataque tem simulado toda semana', () => {
    expect(gerarSemana({ ...perfil, ciclo: 'ataque' }, segunda).some((x) => x.tipo === 'simulado')).toBe(true)
  })
  it('automático: Nivelamento longe da prova, Ataque perto', async () => {
    const { cicloAtual } = await import('./rotina')
    expect(cicloAtual(perfil, new Date('2026-12-15T12:00:00Z'))).toBe('nivelamento')
    expect(cicloAtual(perfil, new Date('2027-06-01T12:00:00Z'))).toBe('construcao')
    expect(cicloAtual(perfil, new Date('2027-09-15T12:00:00Z'))).toBe('ataque')
  })
})
