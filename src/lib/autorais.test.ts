import { describe, expect, it } from 'vitest'
import { resumirPacote, validarPacote } from './autorais'

const q = (index: number, discipline: string, correta = 'A', language: string | null = null) => ({
  title: `Questão ${index}`, index, discipline, language, year: 2027, context: 'Texto', files: [],
  correctAlternative: correta, alternativesIntroduction: 'Comando',
  alternatives: ['A', 'B', 'C', 'D', 'E'].map((letter) => ({ letter, text: letter, file: null, isCorrect: letter === correta })),
  prova: 'autoral-teste', resolucao: 'Porque sim.',
})
const pacote = (questoes: unknown[]) => ({ formato: 'selfenem-simulado/1', id: 'teste-01', titulo: 'Teste', banca: 'enem', tipo: 'autoral', ano: 2027, questoes })

describe('validarPacote', () => {
  it('aceita um pacote bem formado e resume áreas e gabarito', () => {
    const r = validarPacote(pacote([q(1, 'linguagens', 'B', 'ingles'), q(1, 'linguagens', 'C', 'espanhol'), q(46, 'ciencias-humanas')]))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    const res = resumirPacote(r.pacote)
    expect(res.porArea).toEqual({ 'lingua-ingles': 1, 'lingua-espanhol': 1, 'ciencias-humanas': 1 })
    expect(res.letras).toMatchObject({ A: 1, B: 1, C: 1 })
    expect(res.comResolucao).toBe(3)
  })

  it('aponta gabarito inexistente, questão repetida e id inválido', () => {
    const ruim = { ...pacote([q(10, 'matematica', 'F'), q(11, 'matematica'), q(11, 'matematica')]), id: 'Com Espaço' }
    const r = validarPacote(ruim)
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.erros.join(' ')).toMatch(/Identificador/)
    expect(r.erros.join(' ')).toMatch(/Questão 10: gabarito/)
    expect(r.erros.join(' ')).toMatch(/Questão 11 aparece duas vezes/)
  })

  it('recusa arquivo que não é de simulado', () => {
    expect(validarPacote(null).ok).toBe(false)
    expect(validarPacote({ formato: 'outro', questoes: [] }).ok).toBe(false)
  })
})
