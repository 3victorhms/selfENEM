import { describe, expect, it } from 'vitest'
import { corrigir, questoesDoDia } from './Simulados'
import type { Questao } from '../lib/questoes'

const q = (index: number, discipline: Questao['discipline'], language: string | null = null): Questao => ({
  title: '', index, discipline, language, year: 2023, context: null, files: [], correctAlternative: 'A', alternativesIntroduction: null,
  alternatives: ['A', 'B', 'C', 'D', 'E'].map((l) => ({ letter: l, text: l, file: null, isCorrect: l === 'A' })),
})

describe('simulado', () => {
  const prova = [q(3, 'linguagens', 'espanhol'), q(1, 'linguagens', 'ingles'), q(50, 'ciencias-humanas'), q(100, 'ciencias-natureza'), q(150, 'matematica')]
  it('separa o dia certo, na ordem, com a língua escolhida', () => {
    expect(questoesDoDia(prova, 1, 'ingles').map((x) => x.index)).toEqual([1, 50])
    expect(questoesDoDia(prova, 2, 'ingles').map((x) => x.index)).toEqual([100, 150])
  })
  it('corrige por área', () => {
    const dia2 = questoesDoDia(prova, 2, 'ingles')
    const r = corrigir(dia2, { '2023-100': 'A', '2023-150': 'B' })
    expect(r.acertos).toBe(1)
    expect(r.porArea['matematica']).toEqual({ acertos: 0, total: 1 })
  })
})

describe('simulado por banca e ano', () => {
  it('até 2016 o 1º dia do ENEM era Humanas e Natureza', () => {
    const antiga = [q(1, 'ciencias-humanas'), q(50, 'ciencias-natureza'), q(91, 'linguagens', 'ingles'), q(150, 'matematica')].map((x) => ({ ...x, year: 2015 }))
    expect(questoesDoDia(antiga, 1, 'ingles').map((x) => x.index)).toEqual([1, 50])
    expect(questoesDoDia(antiga, 2, 'ingles').map((x) => x.index)).toEqual([91, 150])
  })
  it('a 1ª fase da FUVEST é a prova inteira', () => {
    const fuvest = [q(2, 'matematica'), q(1, 'linguagens'), q(3, 'ciencias-humanas')].map((x) => ({ ...x, year: 2025, prova: 'fuvest-2025' }))
    expect(questoesDoDia(fuvest, 1, 'espanhol').map((x) => x.index)).toEqual([1, 2, 3])
  })
})
