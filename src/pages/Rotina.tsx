import { useState } from 'react'
import { CICLOS } from '../data/matriz'
import { useEstado, dominioPorTopico } from '../lib/storage'
import { Link } from 'react-router-dom'
import { andamento, cicloAtual, formatarData, gerarPlano, gerarSemana, inicioDaSemana, isoDia, MODOS, modoDo } from '../lib/rotina'
import SessaoCard from './SessaoCard'
import Icone from '../components/Icone'

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

export default function Rotina() {
  const { perfil, respostas } = useEstado()
  const [desloc, setDesloc] = useState(0)
  if (!perfil) return null
  const ref = new Date(Date.now() + desloc * 7 * 86_400_000)
  const inicio = inicioDaSemana(ref)
  const semana = gerarSemana(perfil, inicio, dominioPorTopico(respostas))
  const dias = [...new Set(semana.map((s) => s.data))]
  const ciclo = CICLOS.find((c) => c.id === cicloAtual(perfil, inicio))!
  return (
    <section>
      <h1>Rotina da semana</h1>
      <PlanoResumo />
      <div className="semana-nav">
        <button className="botao-icone" onClick={() => setDesloc(desloc - 1)} aria-label="Semana anterior"><Icone nome="voltar" /></button>
        <span>Semana de {inicio.toLocaleDateString('pt-BR', { timeZone: 'UTC', day: 'numeric', month: 'long' })}</span>
        <button className="botao-icone" onClick={() => setDesloc(desloc + 1)} aria-label="Próxima semana"><Icone nome="seta" /></button>
      </div>
      <p className="dica">Fase {ciclo.nome}: {ciclo.objetivo}</p>
      {dias.length === 0 && <p className="vazio">Nenhuma sessão nesta semana. Confira os dias de estudo no seu perfil.</p>}
      <div className="semana">
        {dias.map((d) => {
          const doDia = semana.filter((s) => s.data === d)
          return (
            <div key={d} className="cartao dia">
              <h3>{DIAS[new Date(d + 'T12:00:00Z').getUTCDay()]} {d.split('-').reverse().slice(0, 2).join('/')}{d === isoDia(new Date()) ? ', hoje' : ''}</h3>
              {doDia.map((s) => <SessaoCard key={s.id} s={s} doDia={doDia} />)}
            </div>
          )
        })}
      </div>
    </section>
  )
}

function PlanoResumo() {
  const { perfil, respostas, aulasConcluidas } = useEstado()
  if (!perfil) return null
  const plano = gerarPlano(perfil, dominioPorTopico(respostas))
  const a = andamento(perfil, aulasConcluidas)
  const situacao = a.previstas === 0 ? 'O plano ainda não começou.'
    : a.diferenca >= 0 ? `Em dia: ${a.concluidas} de ${a.previstas} aulas previstas até hoje${a.diferenca > 0 ? `, ${a.diferenca} adiantadas` : ''}.`
    : `${-a.diferenca} ${a.diferenca === -1 ? 'aula atrasada' : 'aulas atrasadas'}: você concluiu ${a.concluidas} de ${a.previstas} previstas até hoje.`
  return (
    <div className="cartao plano-resumo">
      <div>
        <span className="tarefa-tipo">Modo {MODOS[modoDo(perfil)].nome}, {perfil.horasSemana}h por semana</span>
        <p><b>{situacao}</b></p>
        <p className="dica">
          {plano.fimConteudo
            ? `Todo o conteúdo (${plano.aulasTotal} aulas) termina em ${formatarData(plano.fimConteudo, true)}. A reta final começa em ${formatarData(plano.inicioRetaFinal)}.`
            : `Com o ritmo atual, ${plano.aulasTotal - plano.aulasAgendadas} de ${plano.aulasTotal} aulas não cabem até ${formatarData(plano.inicioRetaFinal)}. Seriam precisas cerca de ${plano.horasNecessarias}h por semana.`}
        </p>
      </div>
      <Link to="/perfil" className="botao-secundario">Ajustar rotina</Link>
    </div>
  )
}
