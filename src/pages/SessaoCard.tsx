import { Link } from 'react-router-dom'
import type { Sessao } from '../lib/rotina'
import { alternarAula, alternarSessao, getEstado, useEstado } from '../lib/storage'
import { chaveAula } from '../data/subtopicos'
import { areaDe } from '../data/matriz'
import { buscaYoutube } from '../data/videos'
import { avisar } from '../lib/aviso'
import Icone, { Selo } from '../components/Icone'

export const ROTULO = { teoria: 'Aula', exercicios: 'Questões', revisao: 'Revisão', simulado: 'Simulado', redacao: 'Redação' }

/** Uma tarefa da rotina. `doDia` = todas as tarefas do mesmo dia, para avisar quando o dia fecha. */
export default function SessaoCard({ s, doDia = [] }: { s: Sessao; doDia?: Sessao[] }) {
  const { sessoesFeitas, aulasConcluidas } = useEstado()
  const chave = s.aula && s.topico ? chaveAula(s.topico.id, s.aula.id) : null
  const feita = sessoesFeitas.includes(s.id) || (chave !== null && aulasConcluidas.includes(chave))
  const cor = s.materia ? areaDe(s.materia.area).cor : 'var(--acao)'
  const icone = s.materia?.id ?? (s.tipo === 'simulado' ? 'relogio' : 'redacao')

  function alternar() {
    if (feita) {
      if (getEstado().sessoesFeitas.includes(s.id)) alternarSessao(s.id, s.minutos)
      if (chave && getEstado().aulasConcluidas.includes(chave)) alternarAula(chave)
      return
    }
    alternarSessao(s.id, s.minutos)
    if (chave && !getEstado().aulasConcluidas.includes(chave)) alternarAula(chave)
    const feitas = getEstado().sessoesFeitas
    if (doDia.length > 1 && doDia.every((x) => feitas.includes(x.id) || (x.aula && x.topico && getEstado().aulasConcluidas.includes(chaveAula(x.topico.id, x.aula.id))))) avisar('Metas de hoje concluídas. Bom descanso!', true)
    else avisar(`Concluído: ${s.aula?.nome ?? s.topico?.nome ?? s.titulo}`)
  }

  const link =
    s.topico && s.aula ? { to: `/estudar/${s.topico.id}/${s.aula.id}`, nome: 'Abrir aula' }
    : s.topico && s.tipo === 'revisao' ? { to: `/estudar/${s.topico.id}`, nome: 'Rever tópico' }
    : s.topico && s.tipo === 'exercicios' ? { to: `/questoes?topico=${s.topico.id}`, nome: 'Resolver questões' }
    : s.tipo === 'simulado' ? { to: '/simulados', nome: 'Começar simulado' }
    : null

  return (
    <div className={`tarefa ${feita ? 'feita' : ''}`} style={{ '--cor': cor } as React.CSSProperties}>
      <Selo nome={icone} cor={cor} />
      <div className="tarefa-corpo">
        <span className="tarefa-tipo">{s.materia?.nome ?? ROTULO[s.tipo]}</span>
        <span className="tarefa-titulo">{s.aula ? s.aula.nome : s.topico?.nome ?? s.titulo}</span>
        {s.aula && <span className="tarefa-sub">{s.topico!.nome}, aula {s.aula.ordem}</span>}
        <span className="tarefa-meta">
          {ROTULO[s.tipo]}, {s.minutos >= 120 ? `${s.minutos / 60} horas` : `${s.minutos} min`}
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
