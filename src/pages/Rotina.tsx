import { useState } from 'react'
import { CICLOS } from '../data/matriz'
import { useEstado, dominioPorTopico } from '../lib/storage'
import { cicloAtual, gerarSemana, indiceSemana, inicioDaSemana, isoDia } from '../lib/rotina'
import SessaoCard from './SessaoCard'
import Icone from '../components/Icone'

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

export default function Rotina() {
  const { perfil, respostas } = useEstado()
  const [desloc, setDesloc] = useState(0)
  if (!perfil) return null
  const ref = new Date(Date.now() + desloc * 7 * 86_400_000)
  const inicio = inicioDaSemana(ref)
  const semana = gerarSemana(perfil, inicio, dominioPorTopico(respostas), indiceSemana(ref))
  const dias = [...new Set(semana.map((s) => s.data))]
  const ciclo = CICLOS.find((c) => c.id === cicloAtual(perfil, inicio))!
  return (
    <section>
      <h1>Rotina da semana</h1>
      <div className="semana-nav">
        <button className="botao-icone" onClick={() => setDesloc(desloc - 1)} aria-label="Semana anterior"><Icone nome="voltar" /></button>
        <span>Semana de {inicio.toLocaleDateString('pt-BR', { timeZone: 'UTC', day: 'numeric', month: 'long' })}</span>
        <button className="botao-icone" onClick={() => setDesloc(desloc + 1)} aria-label="Próxima semana"><Icone nome="seta" /></button>
      </div>
      <p className="dica">Ciclo {ciclo.nome}: {ciclo.objetivo} Tópicos em que você erra mais voltam com mais frequência.</p>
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
