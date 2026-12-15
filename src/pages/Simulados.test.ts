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
