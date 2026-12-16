import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import Icone from './Icone'
import { setEstado, useEstado, type Tema } from '../lib/storage'
import { sairDaConta, useConta } from '../lib/conta'
import { SECOES, secaoDe } from '../lib/secoes'

export function MenuPrincipal() {
  const { pathname } = useLocation()
  const atual = secaoDe(pathname)
  return (
    <>
      {SECOES.map((s) => (
        <Link key={s.id} to={s.to} className={atual?.id === s.id ? 'active' : undefined} aria-current={atual?.id === s.id ? 'page' : undefined}>
          <Icone nome={s.icone} tamanho={20} />
          <span>{s.nome}</span>
        </Link>
      ))}
    </>
  )
}

/** Abas internas da seção. Só aparecem nas páginas de entrada, não dentro de um tópico ou aula. */
export function SubNav() {
  const { pathname } = useLocation()
  const secao = secaoDe(pathname)
  if (!secao || secao.paginas.length < 2) return null
  if (!secao.paginas.some((p) => p.to === pathname)) return null
  return (
    <nav className="subnav" aria-label={secao.nome}>
      {secao.paginas.map((p) => (
        <NavLink key={p.to} to={p.to} end>{p.nome}</NavLink>
      ))}
    </nav>
  )
}

const TEMAS: { id: Tema; nome: string; icone: string }[] = [
  { id: 'claro', nome: 'Claro', icone: 'sol' },
  { id: 'escuro', nome: 'Escuro', icone: 'lua' },
  { id: 'sistema', nome: 'Aparelho', icone: 'auto' },
]

/** Botão redondo com a inicial do aluno. Abre perfil, tema e sair. */
export function MenuConta() {
  const { usuario } = useConta()
  const { perfil, tema } = useEstado()
  const [aberto, setAberto] = useState(false)
  const caixa = useRef<HTMLDivElement>(null)
  const { pathname } = useLocation()
  useEffect(() => {
    if (!aberto) return
    const fora = (e: PointerEvent) => { if (!caixa.current?.contains(e.target as Node)) setAberto(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setAberto(false) }
    document.addEventListener('pointerdown', fora)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', fora); document.removeEventListener('keydown', esc) }
  }, [aberto])
  const nome = perfil?.nome || usuario?.name || ''
  const inicial = (nome || usuario?.email || '?')[0].toUpperCase()
  return (
    <div className="conta-menu" ref={caixa}>
      <button className={`conta-botao ${pathname === '/perfil' ? 'ativo' : ''}`} aria-haspopup="true" aria-expanded={aberto}
        aria-label="Sua conta" onClick={() => setAberto(!aberto)}>
        {inicial}
      </button>
      {aberto && (
        <div className="conta-painel" role="menu">
          <div className="conta-quem">
            <b>{nome || 'Sua conta'}</b>
            {usuario?.email && <small>{usuario.email}</small>}
          </div>
          <Link to="/perfil" role="menuitem" className="conta-item" onClick={() => setAberto(false)}><Icone nome="perfil" tamanho={18} /> Perfil e rotina</Link>
          <div className="conta-tema" role="group" aria-label="Tema">
            {TEMAS.map((t) => (
              <button key={t.id} aria-pressed={tema === t.id} onClick={() => setEstado((e) => ({ ...e, tema: t.id }))}>
                <Icone nome={t.icone} tamanho={16} /> {t.nome}
              </button>
            ))}
          </div>
          <button role="menuitem" className="conta-item" onClick={() => sairDaConta()}><Icone nome="sair" tamanho={18} /> Sair da conta</button>
        </div>
      )}
    </div>
  )
}
