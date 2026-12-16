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

  it('tópico mostra as aulas em ordem e depois os exercícios', async () => {
    window.location.hash = '#/estudar/probabilidade'
    render(<HashRouter><App /></HashRouter>)
    expect(await screen.findByRole('heading', { level: 1, name: 'Análise combinatória e probabilidade' })).toBeTruthy()
    const titulos = [...document.querySelectorAll('.aula-titulo')].map((a) => a.textContent)
    expect(titulos[0]).toBe('Princípio fundamental da contagem')
    expect(titulos.at(-1)).toBe('Exercícios de Análise combinatória e probabilidade')
    fireEvent.click(screen.getAllByLabelText('Concluído')[0])
    expect(screen.getByText(/1/, { selector: '.topico-progresso b' })).toBeTruthy()
  })

  it('tela da aula aceita um link do YouTube e mostra o player', async () => {
    window.location.hash = '#/estudar/probabilidade/principio-fundamental-da-contagem'
    render(<HashRouter><App /></HashRouter>)
    expect(await screen.findByRole('heading', { level: 1, name: 'Princípio fundamental da contagem' })).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Link do vídeo'), { target: { value: 'https://youtu.be/dQw4w9WgXcQ' } })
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

describe('Questões: cortar e confirmar', () => {
  afterEach(() => { cleanup(); vi.unstubAllGlobals() })

  it('marca só depois de confirmar e não deixa escolher alternativa cortada', async () => {
    const q = {
      title: 'Q1', index: 1, discipline: 'matematica', language: null, year: 2023, context: 'Texto base.', files: [],
      correctAlternative: 'C', alternativesIntroduction: 'Qual é a resposta?',
      alternatives: ['A', 'B', 'C', 'D', 'E'].map((l) => ({ letter: l, text: `Opção ${l}`, file: null, isCorrect: l === 'C' })),
    }
    vi.stubGlobal('fetch', async (url: string) => ({
      ok: true, status: 200,
      json: async () => (String(url).includes('provas') ? [{ title: 'ENEM 2023', year: 2023 }] : [q]),
    }))
    window.location.hash = '#/questoes'
    render(<HashRouter><App /></HashRouter>)
    fireEvent.click(await screen.findByText('Montar lista'))
    await screen.findAllByText('Qual é a resposta?')
    // cortar A: fica riscada e não pode ser escolhida
    fireEvent.click(screen.getByLabelText('Cortar alternativa A'))
    const alt = (l: string) => document.querySelector(`article.questao li:nth-child(${'ABCDE'.indexOf(l) + 1}) button.alt`) as HTMLButtonElement
    expect(alt('A').disabled).toBe(true)
    // escolher B ainda não responde
    fireEvent.click(alt('B'))
    expect(screen.queryByText(/Sua resposta, incorreta/)).toBeNull()
    fireEvent.click(screen.getByText('Confirmar resposta B'))
    expect(screen.getByText('Sua resposta, incorreta')).toBeTruthy()
    expect(screen.getByText('Correta')).toBeTruthy()
  })
})

describe('Redação', () => {
  afterEach(cleanup)

  it('lista os temas e salva o texto escrito', async () => {
    window.location.hash = '#/redacao'
    render(<HashRouter><App /></HashRouter>)
    expect(await screen.findByRole('heading', { level: 1, name: 'Redação' })).toBeTruthy()
    expect(document.querySelectorAll('.tema').length).toBeGreaterThan(40)
    fireEvent.click(screen.getByText('Os desafios das mudanças climáticas no Brasil'))
    const folha = await screen.findByLabelText(/Redação sobre/)
    vi.useFakeTimers()
    fireEvent.change(folha, { target: { value: 'O Brasil vive enchentes e secas cada vez mais fortes.' } })
    vi.advanceTimersByTime(1100)
    vi.useRealTimers()
    expect(JSON.parse(localStorage.getItem('selfenem:v1')!).redacoes['os-desafios-das-mudancas-climaticas-no-brasil'].texto).toContain('enchentes')
  })
})

describe('Navegação', () => {
  afterEach(cleanup)

  it('mostra quatro seções, agrupa Questões e Simulados em Praticar e abre o menu da conta', async () => {
    localStorage.setItem('selfenem:v1', JSON.stringify({ perfil: { nome: 'Ana', dataProva: '2027-11-07', horasSemana: 14, dias: [1, 2, 3, 4, 5], materiasFracas: [], lingua: 'ingles' } }))
    window.location.hash = '#/simulados'
    render(<HashRouter><App /></HashRouter>)
    const menu = (await screen.findAllByRole('navigation', { name: 'Principal' }))[0]
    expect([...menu.querySelectorAll('a')].map((a) => a.textContent)).toEqual(['Início', 'Estudar', 'Praticar', 'Redação'])
    expect(menu.querySelector('[aria-current="page"]')?.textContent).toBe('Praticar')
    const sub = screen.getByRole('navigation', { name: 'Praticar' })
    expect([...sub.querySelectorAll('a')].map((a) => a.textContent)).toEqual(['Questões', 'Simulados'])
    fireEvent.click(screen.getByRole('button', { name: 'Sua conta' }))
    expect(screen.getByRole('menuitem', { name: /Perfil e rotina/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Escuro/ }))
    expect(document.documentElement.dataset.tema).toBe('escuro')
    localStorage.clear(); window.location.hash = ''
  })
})
