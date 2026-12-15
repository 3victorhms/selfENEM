import { Link, useSearchParams } from 'react-router-dom'
import { AREAS, CICLOS, MATERIAS, TODOS_TOPICOS, areaDe, cicloDoTopico, type Topico, type Materia } from '../data/matriz'
import { useEstado, dominioPorTopico } from '../lib/storage'
import { cicloAtual } from '../lib/rotina'
import Icone, { Selo } from '../components/Icone'

type Dom = Record<string, { acertos: number; total: number }>

export function Peso({ n }: { n: number }) {
  const nome = ['', 'Cai pouco', 'Cai com frequência', 'Cai muito'][n]
  return (
    <span className={`peso p${n}`} title={nome}>
      <span className="peso-pontos" aria-hidden="true">{[1, 2, 3].map((i) => <i key={i} className={i <= n ? 'cheia' : ''} />)}</span>
      <span className="peso-nome">{nome}</span>
    </span>
  )
}

function Modulo({ tp, m, dom, mostrarMateria }: { tp: Topico; m: Materia; dom: Dom; mostrarMateria?: boolean }) {
  const d = dom[tp.id]
  const pct = d ? Math.round((100 * d.acertos) / d.total) : null
  return (
    <Link to={`/estudar/${tp.id}`} className="modulo" style={{ '--cor': areaDe(m.area).cor } as React.CSSProperties}>
      <Selo nome={m.id} cor={areaDe(m.area).cor} />
      <span className="modulo-nome">
        <b>{tp.nome}</b>
        <small>{mostrarMateria ? `${m.nome}. ` : ''}<Peso n={tp.peso} /></small>
      </span>
      <span className="modulo-pct">{pct === null ? 'Não praticado' : `${pct}% de acerto`}</span>
      <Icone nome="seta" tamanho={18} />
    </Link>
  )
}

export default function Estudar() {
  const [params, setParams] = useSearchParams()
  const ver = params.get('ver') === 'ciclos' ? 'ciclos' : 'disciplinas'
  const materia = MATERIAS.find((m) => m.id === params.get('materia'))
  const { respostas, perfil } = useEstado()
  const dom = dominioPorTopico(respostas)
  const atual = perfil ? cicloAtual(perfil, new Date()) : null

  if (materia) {
    const area = areaDe(materia.area)
    const praticados = materia.topicos.filter((t) => dom[t.id]).length
    return (
      <section>
        <nav className="trilha"><Link to="/estudar">Estudar</Link> <Icone nome="seta" tamanho={14} /> <span>{materia.nome}</span></nav>
        <div className="materia-grade">
          <div className="cartao materia-capa" style={{ '--cor': area.cor } as React.CSSProperties}>
            <Selo nome={materia.id} cor={area.cor} tamanho="g" />
            <h1>{materia.nome}</h1>
            <p>{area.nome}</p>
            <div className="barra"><span style={{ width: `${(100 * praticados) / materia.topicos.length}%` }} /></div>
            <small>{praticados} de {materia.topicos.length} tópicos praticados</small>
          </div>
          <div className="lista-modulos">
            {materia.topicos.map((tp) => <Modulo key={tp.id} tp={tp} m={materia} dom={dom} />)}
          </div>
        </div>
      </section>
    )
  }

  return (
    <section>
      <div className="cabecalho">
        <h1>Estudar</h1>
        <div className="alternador" role="tablist">
          <button role="tab" aria-selected={ver === 'disciplinas'} onClick={() => setParams({})}>Por disciplina</button>
          <button role="tab" aria-selected={ver === 'ciclos'} onClick={() => setParams({ ver: 'ciclos' })}>Por ciclo</button>
        </div>
      </div>

      {ver === 'disciplinas' && AREAS.map((a) => (
        <div key={a.id} className="bloco-area">
          <h2 style={{ color: a.cor }}>{a.nome}</h2>
          <div className="grade-materias">
            {MATERIAS.filter((m) => m.area === a.id).map((m) => {
              const praticados = m.topicos.filter((t) => dom[t.id]).length
              return (
                <Link key={m.id} to={`/estudar?materia=${m.id}`} className="cartao materia" style={{ '--cor': a.cor } as React.CSSProperties}>
                  <Selo nome={m.id} cor={a.cor} tamanho="g" />
                  <b>{m.nome}</b>
                  <small>{m.topicos.length} {m.topicos.length === 1 ? 'tópico' : 'tópicos'}, {praticados} {praticados === 1 ? 'praticado' : 'praticados'}</small>
                  <div className="barra fina"><span style={{ width: `${(100 * praticados) / m.topicos.length}%` }} /></div>
                </Link>
              )
            })}
          </div>
        </div>
      ))}

      {ver === 'ciclos' && CICLOS.map((c) => {
        const tps = TODOS_TOPICOS.filter((t) => cicloDoTopico(t.id, t.peso) === c.id)
        return (
          <div key={c.id} className={`cartao bloco-ciclo ${atual === c.id ? 'atual' : ''}`} style={{ '--cor': c.cor } as React.CSSProperties}>
            <div className="ciclo-topo">
              <Selo nome="ciclo" cor={c.cor} />
              <div>
                <h2>{c.nome}{atual === c.id && <span className="etiqueta">Você está aqui</span>}</h2>
                <p>{c.objetivo}</p>
              </div>
            </div>
            <div className="lista-modulos">
              {tps.map((tp) => <Modulo key={tp.id} tp={tp} m={tp.materia} dom={dom} mostrarMateria />)}
            </div>
          </div>
        )
      })}
    </section>
  )
}
