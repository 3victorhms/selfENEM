// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup } from '@testing-library/react'
import { fireEvent, render, screen } from '@testing-library/react'
import { HashRouter } from 'react-router-dom'
import App from './App'

// Testes rodam como se o aluno já tivesse entrado na conta (sem rede).
vi.mock('./lib/nuvem', () => ({
  usuarioAtual: async () => ({ id: 'u1', email: 'ana@exemplo.com', name: 'Ana' }),
  iniciarSync: async () => {},
  sair: async () => {},
  statusSync: () => 'salvo',
  aoMudarStatus: () => () => {},
  mensagemErro: () => 'erro',
  entrar: async () => {}, criarConta: async () => {}, enviarCodigo: async () => {}, entrarComCodigo: async () => {},
}))

describe('App', () => {
  afterEach(cleanup)

  it('primeiro acesso pede o perfil e depois mostra a rotina de hoje', async () => {
    render(<HashRouter><App /></HashRouter>)
    expect(await screen.findByText('Vamos montar sua rotina')).toBeTruthy()
    fireEvent.change(screen.getByPlaceholderText('Como quer ser chamado'), { target: { value: 'Ana' } })
    for (const d of ['Dom', 'Sáb']) {
      const box = screen.getByText(d).querySelector('input')!
      if (!box.checked) fireEvent.click(box)
    }
    fireEvent.click(screen.getByText('Criar minha rotina'))
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Olá, Ana')
    expect(screen.getByRole('heading', { name: 'Metas de hoje' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Constância' })).toBeTruthy()
    const sessoes = document.querySelectorAll('.tarefa')
    expect(sessoes.length).toBeGreaterThan(0)
    // marcar uma sessão risca a meta e mostra o aviso
    fireEvent.click(sessoes[0].querySelector('button.marcar')!)
    expect(sessoes[0].classList.contains('feita')).toBe(true)
    expect(screen.getByRole('status').textContent).toMatch(/Concluído|Metas de hoje concluídas/)
  })

  it('Estudar alterna entre disciplinas e ciclos', async () => {
    window.location.hash = '#/estudar'
    render(<HashRouter><App /></HashRouter>)
    expect(await screen.findByRole('heading', { name: 'Linguagens, Códigos e suas Tecnologias' })).toBeTruthy()
    fireEvent.click(screen.getByRole('tab', { name: 'Por ciclo' }))
    expect(screen.getByRole('heading', { name: /Nivelamento/ })).toBeTruthy()
    expect(screen.getByRole('heading', { name: /Ataque/ })).toBeTruthy()
  })

  it('tela de estudo aceita um link do YouTube e mostra o player', async () => {
    window.location.hash = '#/estudar/probabilidade'
    render(<HashRouter><App /></HashRouter>)
    expect(await screen.findByRole('heading', { level: 1, name: 'Probabilidade e análise combinatória' })).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Link da aula'), { target: { value: 'https://youtu.be/dQw4w9WgXcQ' } })
    fireEvent.click(screen.getByText('Usar esta aula'))
    expect(document.querySelector('iframe')!.getAttribute('src')).toContain('/embed/dQw4w9WgXcQ')
    fireEvent.click(screen.getByText('Modo foco'))
    expect(document.querySelector('.materiais')).toBeNull()
  })
})

describe('PDF da lista', () => {
  afterEach(cleanup)
  it('lista impressa traz as questões e o gabarito', async () => {
    const { default: ListaImpressa } = await import('./pages/ListaImpressa')
    const q = (index: number, c: string) => ({
      title: '', index, discipline: 'matematica' as const, language: null, year: 2022, context: 'Texto', files: [],
      correctAlternative: c, alternativesIntroduction: 'Qual o valor?',
      alternatives: ['A', 'B', 'C', 'D', 'E'].map((l) => ({ letter: l, text: `opção ${l}`, file: null, isCorrect: l === c })),
    })
    const { container, rerender } = render(<ListaImpressa lista={[q(10, 'B'), q(20, 'E')]} comGabarito filtro="Matemática" />)
    expect(container.querySelectorAll('.imp-questao').length).toBe(2)
    expect(container.querySelector('.imp-gabarito')!.textContent).toContain('ENEM 2022, nº 20')
    expect([...container.querySelectorAll('.imp-gabarito td b')].map((b) => b.textContent)).toEqual(['B', 'E'])
    rerender(<ListaImpressa lista={[q(10, 'B')]} comGabarito={false} filtro="Matemática" />)
    expect(container.querySelector('.imp-gabarito')).toBeNull()
  })
})
