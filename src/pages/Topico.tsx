import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { videosIndexados, type VideoIndexado } from '../data/videos'
import { CICLOS, TODOS_TOPICOS, areaDe, cicloDoTopico } from '../data/matriz'
import { aulasDo, chaveAula } from '../data/subtopicos'
import { alternarAula, dominioPorTopico, useEstado } from '../lib/storage'
import { avisar } from '../lib/aviso'
import Icone, { Selo } from '../components/Icone'
import { Peso } from './Estudar'

// Página de um tópico: as videoaulas em ordem e, no fim, a lista de exercícios.
export default function Topico() {
  const { topico: id } = useParams()
  const tp = TODOS_TOPICOS.find((t) => t.id === id)
  const { aulasConcluidas, videosEscolhidos, respostas, anotacoes } = useEstado()
  const [indice, setIndice] = useState<Record<string, VideoIndexado[]>>({})
  useEffect(() => { videosIndexados().then(setIndice) }, [])
  if (!tp || !id) return <p className="vazio">Tópico não encontrado. Volte para <Link to="/estudar">Estudar</Link>.</p>

  const area = areaDe(tp.materia.area)
  const ciclo = CICLOS.find((c) => c.id === cicloDoTopico(tp.id, tp.peso))!
  const aulas = aulasDo(tp.id, tp.nome)
  const feitas = aulas.filter((a) => aulasConcluidas.includes(chaveAula(id, a.id))).length
  const proxima = aulas.find((a) => !aulasConcluidas.includes(chaveAula(id, a.id)))
  const dom = dominioPorTopico(respostas)[id]

  return (
    <section className="topico" style={{ '--cor': area.cor } as React.CSSProperties}>
      <nav className="trilha"><Link to="/estudar">Estudar</Link> <Icone nome="seta" tamanho={14} /> <Link to={`/estudar?materia=${tp.materia.id}`}>{tp.materia.nome}</Link></nav>
      <header className="topico-topo">
        <div>
          <h1>{tp.nome}</h1>
          <p className="estudo-meta">{aulas.length} {aulas.length === 1 ? 'aula' : 'aulas'} e uma lista de exercícios. Ciclo {ciclo.nome}.</p>
        </div>
        <div className="topico-progresso">
          <span><b>{feitas}</b> de {aulas.length} aulas concluídas</span>
          <div className="barra"><span style={{ width: `${(100 * feitas) / aulas.length}%` }} /></div>
          {proxima
            ? <Link className="botao-primario" to={`/estudar/${id}/${proxima.id}`}><Icone nome="play" tamanho={16} /> {feitas ? 'Continuar' : 'Começar'}: {proxima.nome}</Link>
            : <Link className="botao-primario" to={`/questoes?topico=${id}`}><Icone nome="questoes" tamanho={16} /> Fazer os exercícios</Link>}
        </div>
      </header>

      <ol className="trilha-aulas">
        {aulas.map((a) => {
          const chave = chaveAula(id, a.id)
          const feita = aulasConcluidas.includes(chave)
          const video = videosEscolhidos[chave] ?? (a.ordem === 1 ? videosEscolhidos[id] : undefined) ?? indice[chave]?.[0]?.id
          return (
            <li key={a.id} className={`aula-cartao ${feita ? 'feita' : ''}`}>
              <Link to={`/estudar/${id}/${a.id}`} className="aula-capa" aria-label={`Abrir aula ${a.ordem}: ${a.nome}`}>
                {video
                  ? <img src={`https://i.ytimg.com/vi/${video}/mqdefault.jpg`} alt="" loading="lazy" />
                  : <span className="aula-capa-arte"><Selo nome={tp.materia.id} cor={area.cor} tamanho="m" /><span className="aula-num">{String(a.ordem).padStart(2, '0')}</span></span>}
                <span className="aula-play"><Icone nome="play" tamanho={18} /></span>
              </Link>
              <div className="aula-info">
                <Link to={`/estudar/${id}/${a.id}`} className="aula-titulo">{a.nome}</Link>
                <span className="etiquetas"><span className="etiqueta">Aula {a.ordem}</span>{!video && <span className="etiqueta suave">escolher vídeo</span>}</span>
                <Peso n={tp.peso} />
                <label className="concluido">
                  <input type="checkbox" checked={feita} onChange={() => { alternarAula(chave); if (!feita) avisar('Aula concluída') }} />
                  Concluído
                </label>
              </div>
            </li>
          )
        })}
        <li className="aula-cartao exercicios">
          <Link to={`/questoes?topico=${id}`} className="aula-capa" aria-label="Abrir exercícios do tópico">
            <span className="aula-capa-arte"><Icone nome="questoes" tamanho={34} /></span>
          </Link>
          <div className="aula-info">
            <Link to={`/questoes?topico=${id}`} className="aula-titulo">Exercícios de {tp.nome}</Link>
            <span className="etiquetas"><span className="etiqueta">Questões do ENEM</span></span>
            <small className="dica">{dom ? `Você acertou ${Math.round((100 * dom.acertos) / dom.total)}% de ${dom.total} questões.` : 'Questões de provas anteriores, com resolução.'}</small>
          </div>
        </li>
      </ol>

      {anotacoes[id] && (
        <details className="cartao anotacoes-resumo">
          <summary>Suas anotações deste tópico</summary>
          <p>{anotacoes[id]}</p>
        </details>
      )}
    </section>
  )
}
