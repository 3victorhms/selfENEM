import { Link, useSearchParams } from 'react-router-dom'
import { AREAS, CICLOS, MATERIAS, TODOS_TOPICOS, areaDe, cicloDoTopico, type Topico, type Materia } from '../data/matriz'
import { useEstado, dominioPorTopico } from '../lib/storage'
import { cicloAtual } from '../lib/rotina'

function Peso({ n }: { n: number }) {
  const nome = ['', 'cai pouco', 'cai com frequência', 'cai muito'][n]
  return (
    <span className={`peso p${n}`} title={nome} aria-label={nome}>
      {[1, 2, 3].map((i) => <i key={i} className={i <= n ? 'cheia' : ''} />)}
    </span>
  )
}

function LinhaTopico({ tp, m, dom }: { tp: Topico; m: Materia; dom?: { acertos: number; total: number } }) {
  return (
    <Link to={`/estudar/${tp.id}`} className="linha-topico" style={{ '--cor': areaDe(m.area).cor } as React.CSSProperties}>
      <span className="lt-nome">{tp.nome}<small>{m.nome}</small></span>
      <Peso n={tp.peso} />
      <span className="lt-dom">{dom ? `${Math.round((100 * dom.acertos) / dom.total)}%` : ''}</span>
    </Link>
  )
}

export default function Estudar() {
  const [params, setParams] = useSearchParams()
  const ver = params.get('ver') === 'ciclos' ? 'ciclos' : 'disciplinas'
  const { respostas, perfil } = useEstado()
  const dom = dominioPorTopico(respostas)
  const atual = perfil ? cicloAtual(perfil, new Date()) : null

  return (
    <section>
      <h1>Estudar</h1>
      <div className="alternador" role="tablist">
        <button role="tab" aria-selected={ver === 'disciplinas'} onClick={() => setParams({})}>Por disciplina</button>
        <button role="tab" aria-selected={ver === 'ciclos'} onClick={() => setParams({ ver: 'ciclos' })}>Por ciclo</button>
      </div>
      <p className="dica">Os pontos mostram quanto o tema costuma cair na prova. O número à direita é seu acerto nas questões do tópico.</p>

      {ver === 'disciplinas' && AREAS.map((a) => (
        <div key={a.id} className="bloco-area" style={{ '--cor': a.cor } as React.CSSProperties}>
          <h2>{a.nome}</h2>
          {MATERIAS.filter((m) => m.area === a.id).map((m) => (
            <div key={m.id} className="bloco-materia">
              <h3>{m.nome}</h3>
              {m.topicos.map((tp) => <LinhaTopico key={tp.id} tp={tp} m={m} dom={dom[tp.id]} />)}
            </div>
          ))}
        </div>
      ))}

      {ver === 'ciclos' && CICLOS.map((c) => {
        const tps = TODOS_TOPICOS.filter((t) => cicloDoTopico(t.id, t.peso) === c.id)
        return (
          <div key={c.id} className={`bloco-ciclo ${atual === c.id ? 'atual' : ''}`} style={{ '--cor': c.cor } as React.CSSProperties}>
            <h2>{c.nome}{atual === c.id && <span className="selo">você está aqui</span>}</h2>
            <p>{c.objetivo}</p>
            {tps.map((tp) => <LinhaTopico key={tp.id} tp={tp} m={tp.materia} dom={dom[tp.id]} />)}
          </div>
        )
      })}
    </section>
  )
}
