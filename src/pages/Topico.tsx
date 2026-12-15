import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { CICLOS, TODOS_TOPICOS, areaDe, cicloDoTopico } from '../data/matriz'
import { CANAIS, buscaYoutube, videosIndexados, type VideoIndexado } from '../data/videos'
import { idDoYoutube, setEstado, useEstado, dominioPorTopico } from '../lib/storage'
import { avisar } from '../lib/aviso'
import Icone from '../components/Icone'

export default function Topico() {
  const { topico: id } = useParams()
  const [params, setParams] = useSearchParams()
  const foco = params.get('foco') === '1'
  const tp = TODOS_TOPICOS.find((t) => t.id === id)
  const { anotacoes, videosEscolhidos, respostas } = useEstado()
  const [indexados, setIndexados] = useState<VideoIndexado[]>([])
  const [link, setLink] = useState('')
  const [erroLink, setErroLink] = useState('')

  useEffect(() => {
    if (id) videosIndexados().then((v) => setIndexados(v[id] ?? []))
  }, [id])

  if (!tp || !id) return <p className="vazio">Tópico não encontrado. Volte para <Link to="/estudar">Estudar</Link>.</p>

  const area = areaDe(tp.materia.area)
  const ciclo = CICLOS.find((c) => c.id === cicloDoTopico(tp.id, tp.peso))!
  const escolhido = videosEscolhidos[id]
  const videoAtual = params.get('v') ?? escolhido ?? indexados[0]?.id
  const setVideoAtual = (v: string) => setParams({ ...Object.fromEntries(params), v })
  const dom = dominioPorTopico(respostas)[id]

  function usarLink() {
    const vid = idDoYoutube(link)
    if (!vid) return setErroLink('Esse link não parece ser de um vídeo do YouTube. Copie o endereço do vídeo e cole aqui.')
    setErroLink('')
    setLink('')
    setEstado((e) => ({ ...e, videosEscolhidos: { ...e.videosEscolhidos, [id!]: vid } }))
    setParams({})
    avisar('Aula salva neste tópico')
  }

  function alternarFoco() {
    const p = Object.fromEntries(params)
    if (foco) delete p.foco
    else p.foco = '1'
    setParams(p)
  }

  return (
    <section className={`estudo ${foco ? 'foco' : ''}`} style={{ '--cor': area.cor } as React.CSSProperties}>
      <header className="estudo-topo">
        <div>
          <nav className="trilha"><Link to="/estudar">Estudar</Link> <Icone nome="seta" tamanho={14} /> <Link to={`/estudar?materia=${tp.materia.id}`}>{tp.materia.nome}</Link></nav>
          <h1>{tp.nome}</h1>
          <p className="estudo-meta">{tp.materia.nome}. Ciclo {ciclo.nome}.{dom ? ` Seu acerto: ${Math.round((100 * dom.acertos) / dom.total)}% em ${dom.total} questões.` : ''}</p>
        </div>
        {videoAtual && (
          <button className="botao-secundario" onClick={alternarFoco} aria-pressed={foco}>
            <Icone nome="foco" tamanho={18} /> {foco ? 'Mostrar materiais' : 'Modo foco'}
          </button>
        )}
      </header>

      <div className="estudo-grade">
        <div className="player">
          {videoAtual ? (
            <div className="video-moldura">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${videoAtual}?rel=0&modestbranding=1`}
                title={`Videoaula: ${tp.nome}`}
                allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="video-vazio">
              <Icone nome="play" tamanho={34} />
              <p>Escolha uma aula para assistir aqui, sem sair do app.</p>
              <ol>
                <li><a href={buscaYoutube(tp.nome, tp.materia.nome)} target="_blank" rel="noreferrer">Procure a aula no YouTube</a></li>
                <li>Copie o link do vídeo e cole abaixo.</li>
              </ol>
            </div>
          )}
          {!foco && (
            <div className="colar-link">
              <label htmlFor="link-aula">{videoAtual ? 'Trocar a aula deste tópico' : 'Link da aula'}</label>
              <div className="colar-linha">
                <input id="link-aula" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." />
                <button onClick={usarLink} disabled={!link}>Usar esta aula</button>
              </div>
              {erroLink && <p className="erro">{erroLink}</p>}
            </div>
          )}
        </div>

        {!foco && (
          <aside className="materiais cartao">
            <Link to={`/questoes?topico=${tp.id}`} className="botao-primario"><Icone nome="questoes" tamanho={18} /> Resolver questões deste tópico</Link>

            {indexados.length > 0 && (
              <div>
                <h2>Aulas sugeridas</h2>
                {indexados.map((v) => (
                  <button key={v.id} className={`video-item ${v.id === videoAtual ? 'ativo' : ''}`} onClick={() => setVideoAtual(v.id)}>
                    <img src={`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`} alt="" loading="lazy" />
                    <span>{v.titulo}<small>{v.canal}</small></span>
                  </button>
                ))}
              </div>
            )}

            <div>
              <h2>Suas anotações</h2>
              <textarea
                value={anotacoes[id] ?? ''}
                onChange={(e) => setEstado((s) => ({ ...s, anotacoes: { ...s.anotacoes, [id]: e.target.value } }))}
                placeholder="Fórmulas, macetes e dúvidas para revisar depois. Salva sozinho."
                rows={7}
              />
            </div>

            <div>
              <h2>Outras fontes gratuitas</h2>
              <ul className="fontes">
                {(CANAIS[tp.materia.id] ?? []).map((c) => (
                  <li key={c.handle}><a href={buscaYoutube(`${c.nome} ${tp.nome}`, '')} target="_blank" rel="noreferrer">Aulas de {c.nome}</a></li>
                ))}
                <li><a href={`https://www.google.com/search?q=${encodeURIComponent(`${tp.nome} resumo ENEM filetype:pdf`)}`} target="_blank" rel="noreferrer">Resumos em PDF</a></li>
                <li><a href={buscaYoutube(`${tp.nome} questões resolvidas`, 'ENEM')} target="_blank" rel="noreferrer">Questões resolvidas em vídeo</a></li>
              </ul>
            </div>
          </aside>
        )}
      </div>
    </section>
  )
}
