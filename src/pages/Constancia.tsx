import { isoDia, inicioDaSemana } from '../lib/rotina'
import Icone from '../components/Icone'

const COLUNAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']
const SEMANAS = 12

/**
 * Cartão de constância: desenhado como o cartão-resposta do ENEM.
 * Cada linha é uma semana, cada bolinha um dia; quanto mais estudo, mais preenchida.
 */
export default function Constancia({ minutos, questoes }: { minutos: Record<string, number>; questoes: Record<string, number> }) {
  const hoje = new Date()
  const hojeIso = isoDia(hoje)
  const inicio = inicioDaSemana(hoje)
  const linhas = Array.from({ length: SEMANAS }, (_, i) => {
    const seg = new Date(inicio.getTime() - (SEMANAS - 1 - i) * 7 * 86_400_000)
    return Array.from({ length: 7 }, (_, d) => isoDia(new Date(seg.getTime() + d * 86_400_000)))
  })
  // 1 questão conta como ~3 minutos de estudo
  const carga = (d: string) => (minutos[d] ?? 0) + 3 * (questoes[d] ?? 0)
  const nivel = (d: string) => {
    const c = carga(d)
    return c === 0 ? 0 : c < 50 ? 1 : c < 100 ? 2 : 3
  }
  const ultimos28 = linhas.slice(-4).flat().filter((d) => d <= hojeIso)
  const diasAtivos = ultimos28.filter((d) => carga(d) > 0).length
  const totalMin = ultimos28.reduce((s, d) => s + carga(d), 0)

  return (
    <figure className="cartao constancia">
      <figcaption>
        <h2><Icone nome="calendario" /> Constância</h2>
        <p><b>{diasAtivos}</b> de {ultimos28.length} dias com estudo nas últimas 4 semanas{diasAtivos ? `, média de ${Math.round(totalMin / diasAtivos)} min por dia estudado` : ''}.</p>
      </figcaption>
      <div className="gabarito" role="img" aria-label={`Estudo por dia nas últimas ${SEMANAS} semanas`}>
        <span />
        {COLUNAS.map((c, i) => <span key={i} className="gab-col">{c}</span>)}
        {linhas.map((semana, i) => (
          <div className="gab-linha" key={semana[0]}>
            <span className="gab-num">{String(i + 1).padStart(2, '0')}</span>
            {semana.map((d) => (
              <span
                key={d}
                className={`bolha n${nivel(d)} ${d === hojeIso ? 'hoje' : ''} ${d > hojeIso ? 'futuro' : ''}`}
                title={`${d.split('-').reverse().join('/')}: ${minutos[d] ?? 0} min, ${questoes[d] ?? 0} questões`}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="legenda">
        <span><i className="bolha n0" /> nada</span>
        <span><i className="bolha n1" /> até 50 min</span>
        <span><i className="bolha n2" /> até 100 min</span>
        <span><i className="bolha n3" /> mais</span>
      </div>
    </figure>
  )
}
