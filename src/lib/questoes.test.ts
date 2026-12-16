import { describe, expect, it } from 'vitest'
import { baixarDaApi, montarLista, topicosDaQuestao, type Questao } from './questoes'

const q = (over: Partial<Questao>): Questao => ({
  title: 'Questão 1 - ENEM 2023', index: 1, discipline: 'matematica', language: null, year: 2023,
  context: '', files: [], correctAlternative: 'A', alternativesIntroduction: null,
  alternatives: [{ letter: 'A', text: '1', file: null, isCorrect: true }], ...over,
})

describe('topicosDaQuestao', () => {
  it('liga questão de matemática a probabilidade', () => {
    expect(topicosDaQuestao(q({ context: 'Qual a probabilidade de, num sorteio, sair uma bola azul?' }))[0]).toBe('probabilidade')
  })
  it('ignora acentos e liga questão de história à ditadura', () => {
    expect(topicosDaQuestao(q({ discipline: 'ciencias-humanas', context: 'Durante a DITADURA militar, o AI-5...' }))).toContain('ditadura')
  })
  it('questões de língua estrangeira vão para interpretação', () => {
    expect(topicosDaQuestao(q({ discipline: 'linguagens', language: 'ingles' }))).toEqual(['le-interpretacao'])
  })
  it('não mistura áreas', () => {
    expect(topicosDaQuestao(q({ discipline: 'ciencias-humanas', context: 'a probabilidade de chuva' }))).not.toContain('probabilidade')
  })
})

describe('baixarDaApi', () => {
  it('pagina até hasMore = false', async () => {
    const urls: string[] = []
    const fake = async <T,>(url: string): Promise<T> => {
      urls.push(url)
      const offset = Number(new URL(url).searchParams.get('offset'))
      return { metadata: { hasMore: offset === 0, limit: 50 }, questions: [q({ index: offset + 1 })] } as T
    }
    const r = await baixarDaApi(2023, fake)
    expect(r.map((x) => x.index)).toEqual([1, 2])
    expect(urls[1]).toContain('offset=1')
  })
})

describe('montarLista', () => {
  it('filtra pela língua do aluno', async () => {
    globalThis.fetch = (async () => ({
      ok: true,
      json: async () => [q({ index: 1, language: 'ingles' }), q({ index: 1, language: 'espanhol' }), q({ index: 50 })],
    })) as unknown as typeof fetch
    const r = await montarLista({ anos: [2099], lingua: 'espanhol', quantidade: 10, aleatorio: () => 0 })
    expect(r.map((x) => x.language).sort()).toEqual(['espanhol', null].sort())
  })
})

describe('idDoYoutube', () => {
  it('entende os formatos comuns de link', async () => {
    const { idDoYoutube } = await import('./storage')
    for (const l of ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10', 'https://youtu.be/dQw4w9WgXcQ', 'https://www.youtube.com/shorts/dQw4w9WgXcQ', 'dQw4w9WgXcQ'])
      expect(idDoYoutube(l)).toBe('dQw4w9WgXcQ')
    expect(idDoYoutube('https://example.com')).toBeNull()
  })
})

describe('separarComando', () => {
  it('isola a última frase como comando', async () => {
    const { separarComando } = await import('../pages/Exercicios')
    const r = separarComando('Texto longo. Acesso em: 5 nov. 2021. Nesse texto, a estratégia usada foi')
    expect(r.comando).toBe('Nesse texto, a estratégia usada foi')
    expect(r.corpo).toBe('Texto longo. Acesso em: 5 nov. 2021.')
    expect(separarComando('Assinale a correta')).toEqual({ corpo: '', comando: 'Assinale a correta' })
  })
})

describe('bancas', () => {
  it('reconhece a banca pelo id da prova', async () => {
    const { bancaDoId, origemDaQuestao } = await import('./questoes')
    expect(bancaDoId('fuvest-2025')).toBe('fuvest')
    expect(bancaDoId('2015-reaplicacao')).toBe('enem')
    expect(bancaDoId('2023')).toBe('enem')
    expect(origemDaQuestao(q({ year: 2015, prova: '2015-reaplicacao' }))).toBe('ENEM 2015 reaplicação')
    expect(origemDaQuestao(q({ year: 2025, prova: 'fuvest-2025' }))).toBe('FUVEST 2025')
    expect(origemDaQuestao(q({ year: 2023 }))).toBe('ENEM 2023')
  })
  it('classifica por área questões que vêm como imagem', async () => {
    const { inferirArea } = await import('./questoes')
    expect(inferirArea(q({ discipline: null, texto: 'Calcule a probabilidade de sair uma bola azul na urna' }))).toBe('matematica')
    expect(inferirArea(q({ discipline: null, texto: 'Durante a ditadura militar, o AI-5 fechou o Congresso' }))).toBe('ciencias-humanas')
  })
})
