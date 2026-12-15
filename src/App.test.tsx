// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HashRouter } from 'react-router-dom'
import App from './App'

describe('App', () => {
  it('primeiro acesso pede o perfil e depois mostra a rotina de hoje', () => {
    render(<HashRouter><App /></HashRouter>)
    expect(screen.getByText('Vamos montar sua rotina')).toBeTruthy()
    fireEvent.change(screen.getByPlaceholderText('Como quer ser chamado'), { target: { value: 'Ana' } })
    for (const d of ['Dom', 'Sáb']) {
      const box = screen.getByText(d).querySelector('input')!
      if (!box.checked) fireEvent.click(box)
    }
    fireEvent.click(screen.getByText('Criar minha rotina'))
    expect(screen.getByText('Olá, Ana!')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Hoje' })).toBeTruthy()
    expect(document.querySelectorAll('.sessao').length).toBeGreaterThan(0)
  })
})
