import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { CICLOS, TODOS_TOPICOS, areaDe, cicloDoTopico } from '../data/matriz'
import { canaisDaMateria, buscaYoutube, videosIndexados, type VideoIndexado } from '../data/videos'
import { alternarAula, idDoYoutube, setEstado, useEstado } from '../lib/storage'
import { aulasDo, chaveAula } from '../data/subtopicos'
import { avisar } from '../lib/aviso'
import Icone from '../components/Icone'

export default function Aula() {
  const { topico: id, aula: aulaId } = useParams()
  const [params, setParams] = useSearchParams()
  const foco = params.get('foco') === '1'
  const tp = TODOS_TOPICOS.find((t) => t.id === id)
  const { anotacoes, videosEscolhidos, aulasConcluidas } = useEstado()
  const [indexados, setIndexados] = useState<VideoIndexado[]>([])
  const [link, setLink] = useState('')
  const [erroLink, setErroLink] = useState('')

  useEffect(() => {
    // vídeos achados pelo robô para esta aula (ou, na falta, para o tópico)
    if (id && aulaId) videosIndexados().then((v) => setIndexados(v[`${id}/${aulaId}`] ?? v[id] ?? []))
  }, [id, aulaId])

  const aulas = tp ? aulasDo(tp.id, tp.nome) : []
  const pos = aulas.findIndex((a) => a.id === aulaId)
  const aula = aulas[pos]
  if (!tp || !id || !aula) return <p className="vazio">Aula não encontrada. Volte para <Link to="/estudar">Estudar</Link>.</p>

  const area = areaDe(tp.materia.area)
  const ciclo = CICLOS.find((c) => c.id === cicloDoTopico(tp.id, tp.peso))!
  const chave = chaveAula(id, aula.id)
  // vídeo da aula: o que o aluno colou, ou (só na 1ª aula) o que ele tinha colado para o tópico inteiro
  const escolhido = videosEscolhidos[chave] ?? (pos === 0 ? videosEscolhidos[id] : undefined)
  const videoAtual = params.get('v') ?? escolhido ?? indexados[0]?.id
  const setVideoAtual = (v: string) => setParams({ ...Object.fromEntries(params), v })
  const concluida = aulasConcluidas.includes(chave)
  const anterior = aulas[pos - 1]
  const proxima = aulas[pos + 1]
  const busca = buscaYoutube(`${aula.nome} ${tp.nome}`, 'ENEM')

  function usarLink() {
    const vid = idDoYoutube(link)
    if (!vid) return setErroLink('Esse link não parece ser de um vídeo do YouTube. Copie o endereço do vídeo e cole aqui.')
    setErroLink('')
    setLink('')
    setEstado((e) => ({ ...e, videosEscolhidos: { ...e.videosEscolhidos, [chave]: vid } }))
    setParams({})
    avisar('Vídeo salvo nesta aula')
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
          <nav className="trilha"><Link to={`/estudar?materia=${tp.materia.id}`}>{tp.materia.nome}</Link> <Icone nome="seta" tamanho={14} /> <Link to={`/estudar/${tp.id}`}>{tp.nome}</Link></nav>
          <h1>{aula.nome}</h1>
          <p className="estudo-meta">Aula {aula.ordem} de {aulas.length}. Ciclo {ciclo.nome}.</p>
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
                title={`Videoaula: ${aula.nome}`}
                allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="video-vazio">
              <Icone nome="play" tamanho={34} />
              <p>Escolha uma aula para assistir aqui, sem sair do app.</p>
              <ol>
                <li><a href={busca} target="_blank" rel="noreferrer">Procure "{aula.nome}" no YouTube</a></li>
                <li>Copie o link do vídeo e cole abaixo.</li>
              </ol>
            </div>
          )}
          {!foco && (
            <div className="colar-link">
              <label htmlFor="link-aula">{videoAtual ? 'Trocar o vídeo desta aula' : 'Link do vídeo'}</label>
              <div className="colar-linha">
                <input id="link-aula" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." />
                <button onClick={usarLink} disabled={!link}>Usar esta aula</button>
              </div>
              {erroLink && <p className="erro">{erroLink}</p>}
            </div>
          )}
          <div className="aula-nav">
            {anterior
              ? <Link className="botao-secundario" to={`/estudar/${id}/${anterior.id}`}><Icone nome="voltar" tamanho={16} /> Anterior</Link>
              : <span />}
            <button className={concluida ? 'botao-secundario feito' : 'botao-primario'} onClick={() => { alternarAula(chave); if (!concluida) avisar('Aula concluída') }} aria-pressed={concluida}>
              <Icone nome="check" tamanho={18} /> {concluida ? 'Concluída' : 'Marcar como concluída'}
            </button>
            {proxima
              ? <Link className="botao-secundario" to={`/estudar/${id}/${proxima.id}`}>Próxima <Icone nome="seta" tamanho={16} /></Link>
              : <Link className="botao-secundario" to={`/questoes?topico=${tp.id}`}>Exercícios <Icone nome="seta" tamanho={16} /></Link>}
          </div>
        </div>

        {!foco && (
          <aside className="materiais cartao">
            <Link to={`/estudar/${tp.id}`} className="botao-secundario"><Icone nome="voltar" tamanho={18} /> Todas as aulas de {tp.nome}</Link>

            {indexados.length > 1 && (
              <div>
                <h2>Outros vídeos desta aula</h2>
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
                {canaisDaMateria(tp.materia.id).map((c) => (
                  <li key={c.handle}><a href={buscaYoutube(`${c.nome} ${aula.nome}`, '')} target="_blank" rel="noreferrer">Aulas de {c.nome}</a></li>
                ))}
                <li><a href={`https://www.google.com/search?q=${encodeURIComponent(`${tp.nome} resumo ENEM filetype:pdf`)}`} target="_blank" rel="noreferrer">Resumos em PDF</a></li>
                <li><a href={buscaYoutube(`${aula.nome} questões resolvidas`, 'ENEM')} target="_blank" rel="noreferrer">Questões resolvidas em vídeo</a></li>
              </ul>
            </div>
          </aside>
        )}
      </div>
    </section>
  )
}
