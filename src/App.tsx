import { useEffect } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { setEstado, useEstado, type Tema } from './lib/storage'
import { useAviso } from './lib/aviso'
import Inicio from './pages/Inicio'
import Rotina from './pages/Rotina'
import Estudar from './pages/Estudar'
import Topico from './pages/Topico'
import Exercicios from './pages/Exercicios'
import Perfil from './pages/Perfil'

const PROXIMO: Record<Tema, Tema> = { sistema: 'escuro', escuro: 'claro', claro: 'sistema' }
const NOME_TEMA: Record<Tema, string> = { sistema: 'Tema do aparelho', escuro: 'Modo escuro', claro: 'Modo claro' }

function Abas() {
  return (
    <>
      <NavLink to="/" end>Hoje</NavLink>
      <NavLink to="/rotina">Rotina</NavLink>
      <NavLink to="/estudar">Estudar</NavLink>
      <NavLink to="/questoes">Questões</NavLink>
      <NavLink to="/perfil">Perfil</NavLink>
    </>
  )
}

export default function App() {
  const { perfil, tema } = useEstado()
  const aviso = useAviso()
  const local = useLocation()
  const foco = local.search.includes('foco=1')

  useEffect(() => {
    const raiz = document.documentElement
    if (tema === 'sistema') delete raiz.dataset.tema
    else raiz.dataset.tema = tema
  }, [tema])

  const exigePerfil = (el: React.ReactElement) => (perfil ? el : <Navigate to="/perfil" />)

  return (
    <div className={`app ${foco ? 'modo-foco' : ''}`}>
      <aside className="lateral">
        <span className="marca">self<b>ENEM</b></span>
        <nav className="menu"><Abas /></nav>
        <button className="tema" onClick={() => setEstado((e) => ({ ...e, tema: PROXIMO[e.tema] }))}>
          {NOME_TEMA[tema]}
        </button>
      </aside>
      <main id="conteudo">
        <Routes>
          <Route path="/" element={exigePerfil(<Inicio />)} />
          <Route path="/rotina" element={exigePerfil(<Rotina />)} />
          <Route path="/estudar" element={<Estudar />} />
          <Route path="/estudar/:topico" element={<Topico />} />
          <Route path="/questoes" element={<Exercicios />} />
          <Route path="/exercicios" element={<Navigate to={`/questoes${local.search}`} />} />
          <Route path="/matriz" element={<Navigate to="/estudar" />} />
          <Route path="/perfil" element={<Perfil />} />
        </Routes>
      </main>
      <nav className="abas"><Abas /></nav>
      {aviso && (
        <div key={aviso.id} className={`aviso ${aviso.destaque ? 'destaque' : ''}`} role="status">{aviso.texto}</div>
      )}
    </div>
  )
}
