import { describe, expect, it } from 'vitest'
import { juntar, type Estado } from './storage'

const base: Estado = {
  perfil: null, respostas: [], sessoesFeitas: [], minutosPorDia: {}, anotacoes: {}, videosEscolhidos: {}, aulasConcluidas: [], redacoes: {}, simulados: [], simuladoAtual: null, tema: 'sistema',
}
const resp = (chave: string, em: string) => ({ chave, em, acertou: true, topicos: ['t'] }) as unknown as Estado['respostas'][number]

describe('juntar progresso do aparelho com a conta', () => {
  it('soma respostas e sessões sem duplicar e fica com o maior tempo do dia', () => {
    const local: Estado = { ...base, respostas: [resp('a', '1'), resp('b', '2')], sessoesFeitas: ['s1'], minutosPorDia: { d: 50 } }
    const remoto = { respostas: [resp('a', '1'), resp('c', '3')], sessoesFeitas: ['s1', 's2'], minutosPorDia: { d: 30, e: 20 } }
    const r = juntar(local, remoto, 'u1')
    expect(r.respostas.map((x) => x.chave)).toEqual(['a', 'b', 'c'])
    expect(r.sessoesFeitas.sort()).toEqual(['s1', 's2'])
    expect(r.minutosPorDia).toEqual({ d: 50, e: 20 })
    expect(r.dono).toBe('u1')
  })

  it('descarta o progresso local de outra conta', () => {
    const local: Estado = { ...base, dono: 'outro', sessoesFeitas: ['x'], tema: 'escuro' }
    const r = juntar(local, { sessoesFeitas: ['y'] }, 'u1')
    expect(r.sessoesFeitas).toEqual(['y'])
    expect(r.tema).toBe('escuro')
  })

  it('primeiro login sem nada na nuvem mantém o que já estava no aparelho', () => {
    const local: Estado = { ...base, sessoesFeitas: ['s1'] }
    expect(juntar(local, null, 'u1').sessoesFeitas).toEqual(['s1'])
  })
})

import { TEMAS } from '../data/temasRedacao'
describe('temas de redação', () => {
  it('têm ids únicos', () => {
    expect(new Set(TEMAS.map((t) => t.id)).size).toBe(TEMAS.length)
  })
})
