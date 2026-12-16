/**
 * Estrutura do site: quatro seções principais. Cada seção pode ter páginas internas,
 * mostradas como abas logo abaixo do topo (subnav). Para incluir uma página nova
 * (por exemplo, Provas dentro de Praticar), basta acrescentar um item em `paginas`.
 */
export interface Secao {
  id: string
  nome: string
  icone: string
  to: string
  paginas: { to: string; nome: string }[]
}

export const SECOES: Secao[] = [
  {
    id: 'inicio', nome: 'Início', icone: 'inicio', to: '/',
    paginas: [{ to: '/', nome: 'Hoje' }, { to: '/rotina', nome: 'Rotina da semana' }],
  },
  { id: 'estudar', nome: 'Estudar', icone: 'estudar', to: '/estudar', paginas: [{ to: '/estudar', nome: 'Matérias' }] },
  {
    id: 'praticar', nome: 'Praticar', icone: 'questoes', to: '/questoes',
    paginas: [
      { to: '/questoes', nome: 'Questões' },
      { to: '/simulados', nome: 'Simulados' },
      // { to: '/provas', nome: 'Provas' }, // acervo por banca (ENEM, FUVEST...)
    ],
  },
  { id: 'redacao', nome: 'Redação', icone: 'redacao', to: '/redacao', paginas: [{ to: '/redacao', nome: 'Temas' }] },
]

/** Seção a que um caminho pertence (o Perfil e páginas avulsas não têm seção). */
export function secaoDe(caminho: string): Secao | undefined {
  return SECOES.find((s) => s.paginas.some((p) => (p.to === '/' ? caminho === '/' : caminho === p.to || caminho.startsWith(p.to + '/'))))
}
