import { useState } from 'react'
import { useEstado, dominioPorTopico } from '../lib/storage'
import { gerarSemana, indiceSemana, inicioDaSemana, isoDia } from '../lib/rotina'
import SessaoCard from './SessaoCard'

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

export default function Rotina() {
  const { perfil, respostas } = useEstado()
  const [desloc, setDesloc] = useState(0)
  if (!perfil) return null
  const ref = new Date(Date.now() + desloc * 7 * 86_400_000)
  const inicio = inicioDaSemana(ref)
  const semana = gerarSemana(perfil, inicio, dominioPorTopico(respostas), indiceSemana(ref))
  const dias = [...new Set(semana.map((s) => s.data))]
  return (
    <section>
      <h1>Rotina da semana</h1>
      <div className="linha entre">
        <button onClick={() => setDesloc(desloc - 1)}>← Anterior</button>
        <span>Semana de {inicio.toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</span>
        <button onClick={() => setDesloc(desloc + 1)}>Próxima →</button>
      </div>
      <p className="dica">A rotina se ajusta sozinha: tópicos em que você erra mais voltam com mais frequência.</p>
      {dias.length === 0 && <p className="card">Nenhuma sessão nesta semana.</p>}
      {dias.map((d) => (
        <div key={d}>
          <h3>{DIAS[new Date(d + 'T12:00:00Z').getUTCDay()]} {d.split('-').reverse().slice(0, 2).join('/')}{d === isoDia(new Date()) ? ' (hoje)' : ''}</h3>
          {semana.filter((s) => s.data === d).map((s) => <SessaoCard key={s.id} s={s} />)}
        </div>
      ))}
    </section>
  )
}
