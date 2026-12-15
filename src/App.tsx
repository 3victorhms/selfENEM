import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { useEstado } from './lib/storage'
import Inicio from './pages/Inicio'
import Rotina from './pages/Rotina'
import Matriz from './pages/Matriz'
import Exercicios from './pages/Exercicios'
import Perfil from './pages/Perfil'

export default function App() {
  const { perfil } = useEstado()
  return (
    <div className="app">
      <header className="topo">
        <span className="marca">self<b>ENEM</b></span>
      </header>
      <main>
        <Routes>
          <Route path="/" element={perfil ? <Inicio /> : <Navigate to="/perfil" />} />
          <Route path="/rotina" element={perfil ? <Rotina /> : <Navigate to="/perfil" />} />
          <Route path="/matriz" element={<Matriz />} />
          <Route path="/exercicios" element={<Exercicios />} />
          <Route path="/perfil" element={<Perfil />} />
        </Routes>
      </main>
      <nav className="abas">
        <NavLink to="/" end>Hoje</NavLink>
        <NavLink to="/rotina">Rotina</NavLink>
        <NavLink to="/matriz">Matérias</NavLink>
        <NavLink to="/exercicios">Exercícios</NavLink>
        <NavLink to="/perfil">Perfil</NavLink>
      </nav>
    </div>
  )
}
