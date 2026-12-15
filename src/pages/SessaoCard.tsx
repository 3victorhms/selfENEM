import { Link } from 'react-router-dom'
import type { Sessao } from '../lib/rotina'
import { setEstado, useEstado } from '../lib/storage'
import { areaDe } from '../data/matriz'
import { buscaYoutube } from '../data/videos'

const ROTULO = { teoria: 'Teoria', exercicios: 'Exercícios', revisao: 'Revisão', simulado: 'Simulado', redacao: 'Redação' }

export default function SessaoCard({ s }: { s: Sessao }) {
  const { sessoesFeitas } = useEstado()
  const feita = sessoesFeitas.includes(s.id)
  const cor = s.materia ? areaDe(s.materia.area).cor : '#475569'
  const alternar = () =>
    setEstado((e) => ({
      ...e,
      sessoesFeitas: feita ? e.sessoesFeitas.filter((x) => x !== s.id) : [...e.sessoesFeitas, s.id],
    }))
  return (
    <div className={`card sessao ${feita ? 'feita' : ''}`} style={{ borderLeftColor: cor }}>
      <label className="linha">
        <input type="checkbox" checked={feita} onChange={alternar} />
        <span>
          <small style={{ color: cor }}>{ROTULO[s.tipo]} · {s.minutos} min{s.materia ? ` · ${s.materia.nome}` : ''}</small>
          <br />
          {s.titulo}
        </span>
      </label>
      <div className="acoes">
        {s.topico && s.materia && (s.tipo === 'teoria' || s.tipo === 'revisao') && (
          <Link to={`/matriz?topico=${s.topico.id}`}>Ver videoaulas</Link>
        )}
        {s.topico && (s.tipo === 'exercicios' || s.tipo === 'revisao') && (
          <Link to={`/exercicios?topico=${s.topico.id}`}>Fazer exercícios</Link>
        )}
        {s.tipo === 'simulado' && <Link to="/exercicios?quantidade=45">Começar simulado</Link>}
        {s.tipo === 'redacao' && (
          <a href={buscaYoutube('redação nota 1000 competências', '')} target="_blank" rel="noreferrer">Aulas de redação</a>
        )}
      </div>
    </div>
  )
}
