import { Link } from 'react-router-dom'
import { AREAS, CICLOS, TODOS_TOPICOS } from '../data/matriz'
import { useEstado, dominioPorTopico, questoesPorDia } from '../lib/storage'
import { cicloAtual, gerarSemana, indiceSemana, inicioDaSemana, isoDia, semanasAteProva } from '../lib/rotina'
import SessaoCard from './SessaoCard'
import Constancia from './Constancia'

export default function Inicio() {
  const { perfil, respostas, sessoesFeitas, minutosPorDia } = useEstado()
  if (!perfil) return null
  const hoje = new Date()
  const dom = dominioPorTopico(respostas)
  const semana = gerarSemana(perfil, inicioDaSemana(hoje), dom, indiceSemana(hoje))
  const deHoje = semana.filter((s) => s.data === isoDia(hoje))
  const feitasHoje = deHoje.filter((s) => sessoesFeitas.includes(s.id)).length
  const ciclo = CICLOS.find((c) => c.id === cicloAtual(perfil, hoje))!
  const semanas = semanasAteProva(perfil, hoje)

  return (
    <section className="painel">
      <header className="painel-topo">
        <h1>{perfil.nome ? `${perfil.nome}, faltam ${semanas} semanas` : `Faltam ${semanas} semanas`}</h1>
        <Link to="/estudar?ver=ciclos" className="ciclo-chip" style={{ '--cor': ciclo.cor } as React.CSSProperties}>
          Ciclo atual: {ciclo.nome}
        </Link>
      </header>

      <div className="painel-grade">
        <div className="metas">
          <div className="metas-topo">
            <h2>Metas de hoje</h2>
            {deHoje.length > 0 && <span className="contagem">{feitasHoje} de {deHoje.length}</span>}
          </div>
          {deHoje.length > 0 && (
            <div className="barra" aria-hidden="true"><span style={{ width: `${(100 * feitasHoje) / deHoje.length}%` }} /></div>
          )}
          {deHoje.length === 0 ? (
            <p className="vazio">Hoje não tem sessão na sua rotina. Se quiser adiantar, abra a <Link to="/rotina">rotina da semana</Link> ou <Link to="/questoes">resolva algumas questões</Link>.</p>
          ) : (
            deHoje.map((s) => <SessaoCard key={s.id} s={s} doDia={deHoje} />)
          )}
        </div>

        <Constancia minutos={minutosPorDia} questoes={questoesPorDia(respostas)} />

        <div className="areas">
          <h2>Desempenho por área</h2>
          {AREAS.map((a) => {
            const tps = TODOS_TOPICOS.filter((t) => t.materia.area === a.id)
            const comDados = tps.filter((t) => dom[t.id])
            const acertos = comDados.reduce((s, t) => s + dom[t.id].acertos, 0)
            const total = comDados.reduce((s, t) => s + dom[t.id].total, 0)
            const pct = total ? Math.round((100 * acertos) / total) : 0
            return (
              <div key={a.id} className="area-linha" style={{ '--cor': a.cor } as React.CSSProperties}>
                <div className="area-nome">
                  <span>{a.nome.split(',')[0].replace(' e suas Tecnologias', '')}</span>
                  <span className="area-num">{total ? `${pct}% de acerto em ${total}` : 'sem questões ainda'}</span>
                </div>
                <div className="barra"><span style={{ width: `${pct}%` }} /></div>
                <small>{comDados.length} de {tps.length} tópicos praticados</small>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
