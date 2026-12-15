import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AREAS, MATERIAS } from '../data/matriz'
import { CANAIS, buscaYoutube, videosIndexados, type VideoIndexado } from '../data/videos'
import { useEstado, dominioPorTopico } from '../lib/storage'

export default function Matriz() {
  const [params] = useSearchParams()
  const aberto = params.get('topico')
  const { respostas } = useEstado()
  const dom = dominioPorTopico(respostas)
  const [videos, setVideos] = useState<Record<string, VideoIndexado[]>>({})
  useEffect(() => {
    videosIndexados().then(setVideos)
  }, [])
  useEffect(() => {
    if (aberto) document.getElementById(aberto)?.scrollIntoView({ block: 'center' })
  }, [aberto])

  return (
    <section>
      <h1>Matérias e tópicos</h1>
      <p className="dica">Organizado pela Matriz de Referência do ENEM. Peso = quanto o tema costuma cair.</p>
      {AREAS.map((a) => (
        <div key={a.id}>
          <h2 style={{ color: a.cor }}>{a.nome}</h2>
          {MATERIAS.filter((m) => m.area === a.id).map((m) => (
            <div key={m.id} className="card">
              <h3>{m.nome}</h3>
              {m.topicos.map((tp) => {
                const d = dom[tp.id]
                const vs = videos[tp.id] ?? []
                return (
                  <details key={tp.id} id={tp.id} open={aberto === tp.id} className="topico">
                    <summary>
                      <span>{tp.nome}</span>
                      <span className="peso">{'●'.repeat(tp.peso)}{'○'.repeat(3 - tp.peso)}</span>
                      {d && <span className="dom">{Math.round((100 * d.acertos) / d.total)}% em {d.total}</span>}
                    </summary>
                    <div className="videos">
                      {vs.slice(0, 3).map((v) => (
                        <a key={v.id} className="video" href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noreferrer">
                          <img src={`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`} alt="" loading="lazy" />
                          <span>{v.titulo}<small>{v.canal}</small></span>
                        </a>
                      ))}
                      <a href={buscaYoutube(tp.nome, m.nome)} target="_blank" rel="noreferrer">Buscar videoaulas no YouTube</a>
                      {(CANAIS[m.id] ?? []).map((c) => (
                        <a key={c.handle} href={buscaYoutube(`${c.nome} ${tp.nome}`, '')} target="_blank" rel="noreferrer">
                          Aulas de {c.nome}
                        </a>
                      ))}
                      <Link to={`/exercicios?topico=${tp.id}`}>Exercícios deste tópico</Link>
                    </div>
                  </details>
                )
              })}
            </div>
          ))}
        </div>
      ))}
    </section>
  )
}
