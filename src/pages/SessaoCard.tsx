import { Link } from 'react-router-dom'
import type { Sessao } from '../lib/rotina'
import { alternarSessao, getEstado, useEstado } from '../lib/storage'
import { areaDe } from '../data/matriz'
import { buscaYoutube } from '../data/videos'
import { avisar } from '../lib/aviso'

export const ROTULO = { teoria: 'Aula', exercicios: 'Questões', revisao: 'Revisão', simulado: 'Simulado', redacao: 'Redação' }

/** Cartão de uma sessão. `doDia` = todas as sessões do mesmo dia, para avisar quando o dia fecha. */
export default function SessaoCard({ s, doDia = [] }: { s: Sessao; doDia?: Sessao[] }) {
  const { sessoesFeitas } = useEstado()
  const feita = sessoesFeitas.includes(s.id)
  const cor = s.materia ? areaDe(s.materia.area).cor : 'var(--acento)'

  function alternar() {
    alternarSessao(s.id, s.minutos)
    if (feita) return
    const feitas = getEstado().sessoesFeitas
    const fechouDia = doDia.length > 1 && doDia.every((x) => feitas.includes(x.id))
    if (fechouDia) avisar('Metas de hoje concluídas. Bom descanso!', true)
    else avisar(`Concluído: ${s.titulo}`)
  }

  return (
    <div className={`sessao ${feita ? 'feita' : ''}`} style={{ '--cor': cor } as React.CSSProperties}>
      <button className="marcar" onClick={alternar} aria-pressed={feita} aria-label={feita ? 'Desmarcar sessão' : 'Marcar sessão como feita'}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
      </button>
      <div className="sessao-corpo">
        <span className="sessao-tipo">{ROTULO[s.tipo]}, {s.minutos} min{s.materia ? `, ${s.materia.nome}` : ''}</span>
        <span className="sessao-titulo">{s.topico?.nome ?? s.titulo}</span>
        <div className="acoes">
          {s.topico && (s.tipo === 'teoria' || s.tipo === 'revisao') && <Link to={`/estudar/${s.topico.id}`}>Abrir aula</Link>}
          {s.topico && (s.tipo === 'exercicios' || s.tipo === 'revisao') && <Link to={`/questoes?topico=${s.topico.id}`}>Resolver questões</Link>}
          {s.tipo === 'simulado' && <Link to="/questoes?quantidade=45">Começar simulado</Link>}
          {s.tipo === 'redacao' && <a href={buscaYoutube('redação ENEM competências nota 1000', '')} target="_blank" rel="noreferrer">Ver aulas de redação</a>}
        </div>
      </div>
    </div>
  )
}
