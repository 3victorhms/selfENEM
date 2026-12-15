import { Link } from 'react-router-dom'
import { useEstado, dominioPorTopico } from '../lib/storage'
import { gerarSemana, indiceSemana, inicioDaSemana, isoDia, semanasAteProva } from '../lib/rotina'
import SessaoCard from './SessaoCard'

export default function Inicio() {
  const { perfil, respostas, sessoesFeitas } = useEstado()
  if (!perfil) return null
  const hoje = new Date()
  const semana = gerarSemana(perfil, inicioDaSemana(hoje), dominioPorTopico(respostas), indiceSemana(hoje))
  const deHoje = semana.filter((s) => s.data === isoDia(hoje))
  const feitasSemana = semana.filter((s) => sessoesFeitas.includes(s.id)).length
  const acertos = respostas.filter((r) => r.acertou).length
  return (
    <section>
      <h1>Olá{perfil.nome ? `, ${perfil.nome}` : ''}!</h1>
      <div className="numeros">
        <div className="card"><b>{semanasAteProva(perfil, hoje)}</b><small>semanas até a prova</small></div>
        <div className="card"><b>{feitasSemana}/{semana.length}</b><small>sessões nesta semana</small></div>
        <div className="card"><b>{respostas.length ? Math.round((100 * acertos) / respostas.length) : 0}%</b><small>acertos ({respostas.length} questões)</small></div>
      </div>
      <h2>Hoje</h2>
      {deHoje.length === 0 ? (
        <p className="card">Hoje é dia de descanso. Quer adiantar? Veja a <Link to="/rotina">rotina da semana</Link>.</p>
      ) : (
        deHoje.map((s) => <SessaoCard key={s.id} s={s} />)
      )}
    </section>
  )
}
