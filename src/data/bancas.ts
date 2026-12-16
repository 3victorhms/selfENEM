import type { AreaId } from './matriz'

// Bancas (exames) do acervo de provas. Para incluir outra banca no futuro:
// 1. acrescente um item em BANCAS;
// 2. gere public/<pasta>/provas.json com as provas dela (cada prova com `banca: '<id>'`);
// 3. acrescente a pasta em ARQUIVOS_DE_PROVAS (src/lib/questoes.ts).

export interface Parte {
  id: 1 | 2
  nome: string
  resumo: string
  /** áreas que caem nesta parte; vazio = a prova inteira */
  areas: AreaId[]
}

export interface Banca {
  id: string
  nome: string
  descricao: string
  /** acervo oficial com os PDFs */
  acervo: string
  paginaDoAno: (ano: number) => string
  /** como dividir um simulado (ENEM: dois dias; FUVEST: 1ª fase inteira) */
  partes: (ano: number) => Parte[]
  duracaoMin: number
  /** nome curto de cada tipo de aplicação, para os chips de prova */
  tipos: Record<string, string>
}

const DIA1_NOVO: AreaId[] = ['linguagens', 'ciencias-humanas']
const DIA2_NOVO: AreaId[] = ['ciencias-natureza', 'matematica']

export const BANCAS: Banca[] = [
  {
    id: 'enem',
    nome: 'ENEM',
    descricao: 'Exame Nacional do Ensino Médio (INEP), desde 2009',
    acervo: 'https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos',
    paginaDoAno: (ano) => `https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos/${ano}`,
    // até 2016 o 1º dia era Humanas + Natureza e o 2º, Linguagens + Matemática
    partes: (ano) => ano <= 2016
      ? [
          { id: 1, nome: '1º dia', resumo: 'Ciências Humanas e da Natureza', areas: ['ciencias-humanas', 'ciencias-natureza'] },
          { id: 2, nome: '2º dia', resumo: 'Linguagens e Matemática', areas: ['linguagens', 'matematica'] },
        ]
      : [
          { id: 1, nome: '1º dia', resumo: 'Linguagens e Ciências Humanas', areas: DIA1_NOVO },
          { id: 2, nome: '2º dia', resumo: 'Ciências da Natureza e Matemática', areas: DIA2_NOVO },
        ],
    duracaoMin: 300,
    tipos: {
      regular: '',
      reaplicacao: 'reaplicação',
      'segunda-aplicacao': '2ª aplicação',
      'terceira-aplicacao': '3ª aplicação',
      digital: 'digital',
      regional: 'regional',
      autoral: 'simulado autoral',
    },
  },
  {
    id: 'fuvest',
    nome: 'FUVEST',
    descricao: 'Vestibular da USP: 1ª fase com 90 questões de múltipla escolha',
    acervo: 'https://www.fuvest.br/acervo-vestibular/',
    paginaDoAno: (ano) => `https://www.fuvest.br/acervo-vestibular-${ano}/`,
    partes: () => [{ id: 1, nome: '1ª fase', resumo: '90 questões de todas as matérias', areas: [] }],
    duracaoMin: 300,
    tipos: { '1-fase': '' },
  },
]

export function bancaPorId(id: string | undefined): Banca {
  return BANCAS.find((b) => b.id === (id ?? 'enem')) ?? BANCAS[0]
}
