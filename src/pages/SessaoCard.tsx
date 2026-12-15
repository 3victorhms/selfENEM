import { Link } from 'react-router-dom'
import type { Sessao } from '../lib/rotina'
import { alternarSessao, getEstado, useEstado } from '../lib/storage'
import { areaDe } from '../data/matriz'
import { buscaYoutube } from '../data/videos'
import { avisar } from '../lib/aviso'
import Icone, { Selo } from '../components/Icone'

export const ROTULO = { teoria: 'Aula', exercicios: 'Questões', revisao: 'Revisão', simulado: 'Simulado', redacao: 'Redação' }

/** Uma tarefa da rotina. `doDia` = todas as tarefas do mesmo dia, para avisar quando o dia fecha. */
export default function SessaoCard({ s, doDia = [] }: { s: Sessao; doDia?: Sessao[] }) {
  const { sessoesFeitas } = useEstado()
  const feita = sessoesFeitas.includes(s.id)
  const cor = s.materia ? areaDe(s.materia.area).cor : 'var(--acao)'
  const icone = s.materia?.id ?? (s.tipo === 'simulado' ? 'relogio' : 'redacao')

  function alternar() {
    alternarSessao(s.id, s.minutos)
    if (feita) return
    const feitas = getEstado().sessoesFeitas
    if (doDia.length > 1 && doDia.every((x) => feitas.includes(x.id))) avisar('Metas de hoje concluídas. Bom descanso!', true)
    else avisar(`Concluído: ${s.topico?.nome ?? s.titulo}`)
  }

  const link =
    s.topico && (s.tipo === 'teoria' || s.tipo === 'revisao') ? { to: `/estudar/${s.topico.id}`, nome: 'Abrir aula' }
    : s.topico && s.tipo === 'exercicios' ? { to: `/questoes?topico=${s.topico.id}`, nome: 'Resolver questões' }
    : s.tipo === 'simulado' ? { to: '/questoes?quantidade=45', nome: 'Começar simulado' }
    : null

  return (
    <div className={`tarefa ${feita ? 'feita' : ''}`} style={{ '--cor': cor } as React.CSSProperties}>
      <Selo nome={icone} cor={cor} />
      <div className="tarefa-corpo">
        <span className="tarefa-tipo">{s.materia?.nome ?? ROTULO[s.tipo]}</span>
        <span className="tarefa-titulo">{s.topico?.nome ?? s.titulo}</span>
        <span className="tarefa-meta">
          {ROTULO[s.tipo]}, {s.minutos} min
          {link && <> · <Link to={link.to}>{link.nome}</Link></>}
          {s.tipo === 'redacao' && <> · <a href={buscaYoutube('redação ENEM competências nota 1000', '')} target="_blank" rel="noreferrer">Ver aulas</a></>}
        </span>
      </div>
      <button className="marcar" onClick={alternar} aria-pressed={feita} aria-label={feita ? 'Desmarcar tarefa' : 'Marcar tarefa como feita'}>
        <Icone nome="check" tamanho={18} />
      </button>
    </div>
  )
}
