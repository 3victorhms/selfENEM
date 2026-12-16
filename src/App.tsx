import { useEffect, useRef } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { setEstado, useEstado, type Tema } from './lib/storage'
import { useAviso } from './lib/aviso'
import { atualizarConta, useConta } from './lib/conta'
import Entrar from './pages/Entrar'
import Icone from './components/Icone'
import Inicio from './pages/Inicio'
import Rotina from './pages/Rotina'
import Estudar from './pages/Estudar'
import Topico from './pages/Topico'
import Aula from './pages/Aula'
import Redacao from './pages/Redacao'
import Simulados from './pages/Simulados'
import Escrever from './pages/Escrever'
import Exercicios from './pages/Exercicios'
import Perfil from './pages/Perfil'
import Admin from './pages/Admin'

const PROXIMO: Record<Tema, Tema> = { sistema: 'escuro', escuro: 'claro', claro: 'sistema' }
const TEMA: Record<Tema, { nome: string; icone: string }> = {
  sistema: { nome: 'Tema do aparelho', icone: 'auto' },
  escuro: { nome: 'Modo escuro', icone: 'lua' },
  claro: { nome: 'Modo claro', icone: 'sol' },
}
const ABAS = [
  { to: '/', nome: 'Início', icone: 'inicio' },
  { to: '/rotina', nome: 'Rotina', icone: 'rotina' },
  { to: '/estudar', nome: 'Estudar', icone: 'estudar' },
  { to: '/questoes', nome: 'Questões', icone: 'questoes' },
  { to: '/simulados', nome: 'Simulados', icone: 'relogio' },
  { to: '/redacao', nome: 'Redação', icone: 'redacao' },
  { to: '/perfil', nome: 'Perfil', icone: 'perfil' },
]

function Abas() {
  return (
    <>
      {ABAS.map((a) => (
        <NavLink key={a.to} to={a.to} end={a.to === '/'}>
          <Icone nome={a.icone} tamanho={20} />
          <span>{a.nome}</span>
        </NavLink>
      ))}
    </>
  )
}

export default function App() {
  const { perfil, tema } = useEstado()
  const { carregando, usuario } = useConta()
  useEffect(() => { atualizarConta() }, [])
  const aviso = useAviso()
  const local = useLocation()
  const foco = local.search.includes('foco=1')

  // Transição entre páginas: a nova página entra deslizando do lado para onde o aluno foi no menu
  // (mais à direita no menu entra pela direita; voltar entra pela esquerda; abrir um tópico "aprofunda").
  const materia = new URLSearchParams(local.search).get('materia') ?? ''
  const chave = `${local.pathname}|${materia}`
  const profundidade = local.pathname.split('/').filter(Boolean).length + (materia ? 0.5 : 0)
  const ordem = ABAS.findIndex((a) => a.to !== '/' && local.pathname.startsWith(a.to))
  const atual = { chave, ordem: ordem === -1 ? 0 : ordem, profundidade }
  const anterior = useRef(atual)
  const direcao = useRef('entrar')
  if (anterior.current.chave !== chave) {
    const a = anterior.current
    direcao.current =
      a.ordem === atual.ordem ? (atual.profundidade > a.profundidade ? 'aprofundar' : 'subir')
      : atual.ordem > a.ordem ? 'direita' : 'esquerda'
    anterior.current = atual
  }
  useEffect(() => {
    if (!local.hash) window.scrollTo({ top: 0 })
  }, [chave, local.hash])

  useEffect(() => {
    const raiz = document.documentElement
    if (tema === 'sistema') delete raiz.dataset.tema
    else raiz.dataset.tema = tema
  }, [tema])

  const exigePerfil = (el: React.ReactElement) => (perfil ? el : <Navigate to="/perfil" />)

  if (carregando) {
    return <div className="abrindo" role="status"><span className="marca-sinal" aria-hidden="true" /> Abrindo o selfENEM…</div>
  }
  if (!usuario) {
    return <main className="sem-conta"><Entrar /></main>
  }

  return (
    <div className={`app ${foco ? 'modo-foco' : ''}`}>
      <header className="topo">
        <div className="topo-dentro">
          <span className="marca"><span className="marca-sinal" aria-hidden="true" />selfENEM</span>
          <nav className="menu" aria-label="Principal"><Abas /></nav>
          <button className="botao-icone" onClick={() => setEstado((e) => ({ ...e, tema: PROXIMO[e.tema] }))}
            title={`${TEMA[tema].nome}. Clique para trocar.`} aria-label={`${TEMA[tema].nome}. Trocar tema`}>
            <Icone nome={TEMA[tema].icone} />
          </button>
        </div>
      </header>
      <main id="conteudo">
        <div key={chave} className={`pagina pagina-${direcao.current}`}>
        <Routes location={local}>
          <Route path="/" element={exigePerfil(<Inicio />)} />
          <Route path="/rotina" element={exigePerfil(<Rotina />)} />
          <Route path="/estudar" element={<Estudar />} />
          <Route path="/estudar/:topico" element={<Topico />} />
          <Route path="/estudar/:topico/:aula" element={<Aula />} />
          <Route path="/simulados" element={<Simulados />} />
          <Route path="/redacao" element={<Redacao />} />
          <Route path="/redacao/:tema" element={<Escrever />} />
          <Route path="/questoes" element={<Exercicios />} />
          <Route path="/exercicios" element={<Navigate to={`/questoes${local.search}`} />} />
          <Route path="/matriz" element={<Navigate to="/estudar" />} />
          <Route path="/perfil" element={<Perfil />} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
        </div>
      </main>
      <nav className="abas" aria-label="Principal"><Abas /></nav>
      {aviso && (
        <div key={aviso.id} className={`aviso ${aviso.destaque ? 'destaque' : ''}`} role="status">
          <Icone nome="check" tamanho={18} /> {aviso.texto}
        </div>
      )}
    </div>
  )
}
