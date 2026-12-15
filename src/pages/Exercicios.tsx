import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Markdown from 'react-markdown'
import { AREAS, TODOS_TOPICOS, areaDe, type AreaId } from '../data/matriz'
import { buscaYoutube } from '../data/videos'
import { chaveQuestao, listarProvas, montarLista, topicosDaQuestao, type Questao } from '../lib/questoes'
import { setEstado, useEstado } from '../lib/storage'
import { avisar } from '../lib/aviso'
import Icone from '../components/Icone'
import ListaImpressa from './ListaImpressa'

// Palavras do comando da questão que mudam a resposta: destacadas como marca-texto.
const COMANDO = /\b(n[ãa]o|exceto|incorret[ao]s?|corret[ao]s?|falsa|verdadeir[ao]|principal|mais adequad[ao]|infere-se|conclui-se|evidencia|critica|aproximadamente|m[íi]nim[ao]|m[áa]xim[ao]|maior|menor)\b/gi

/** Separa o comando (última frase) do texto-base que às vezes vem junto, e só marca o comando. */
export function separarComando(texto: string): { corpo: string; comando: string } {
  const t = texto.trim()
  const i = t.lastIndexOf('. ', t.length - 2)
  return i >= 0 ? { corpo: t.slice(0, i + 1), comando: t.slice(i + 2) } : { corpo: '', comando: t }
}

function ComandoMarcado({ texto }: { texto: string }) {
  const { corpo, comando } = separarComando(texto)
  const partes = comando.split(COMANDO)
  return (
    <>
      {corpo && <p>{corpo}</p>}
      <p className="comando">{partes.map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : p))}</p>
    </>
  )
}

export default function Exercicios() {
  const [params] = useSearchParams()
  const { perfil, respostas } = useEstado()
  const [anos, setAnos] = useState<number[]>([])
  const [escolhidos, setEscolhidos] = useState<number[]>([])
  const [area, setArea] = useState<AreaId | ''>('')
  const [topico, setTopico] = useState(params.get('topico') ?? '')
  const [quantidade, setQuantidade] = useState(Number(params.get('quantidade')) || 10)
  const [lista, setLista] = useState<Questao[] | null>(null)
  const [marcadas, setMarcadas] = useState<Record<string, string>>({})
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')
  const [comGabarito, setComGabarito] = useState(true)

  async function gerarPdf() {
    // espera as imagens da versão de impressão carregarem antes de abrir "Salvar como PDF"
    const imgs = [...document.querySelectorAll<HTMLImageElement>('.impressao img')]
    await Promise.all(imgs.map((i) => (i.complete ? null : new Promise((ok) => { i.onload = i.onerror = ok }))))
    window.print()
  }

  useEffect(() => {
    listarProvas()
      .then((ps) => {
        const ys = ps.map((p) => p.year).sort((a, b) => b - a)
        setAnos(ys)
        setEscolhidos(ys.slice(0, 5))
      })
      .catch(() => setErro('Não foi possível carregar a lista de provas. Confira a conexão e recarregue a página.'))
  }, [])

  const topicosDaArea = TODOS_TOPICOS.filter((tp) => !area || tp.materia.area === area)
  const tpAtual = TODOS_TOPICOS.find((t) => t.id === topico)

  async function gerar() {
    setCarregando(true)
    setErro('')
    setMarcadas({})
    try {
      const qs = await montarLista({
        anos: escolhidos, area: area || undefined, topico: topico || undefined,
        lingua: perfil?.lingua, quantidade, jaFeitas: new Set(respostas.map((r) => r.chave)),
      })
      setLista(qs)
      if (qs.length === 0) setErro('Nenhuma questão com esses filtros. Marque mais provas ou escolha outro tópico.')
    } catch {
      setErro('As questões não carregaram. Espere alguns segundos e tente de novo.')
    } finally {
      setCarregando(false)
    }
  }

  function responder(q: Questao, letra: string) {
    const chave = chaveQuestao(q)
    if (marcadas[chave]) return
    const novas = { ...marcadas, [chave]: letra }
    setMarcadas(novas)
    setEstado((e) => ({
      ...e,
      respostas: [...e.respostas, { chave, topicos: topicosDaQuestao(q), acertou: letra === q.correctAlternative, em: new Date().toISOString() }],
    }))
    if (lista && lista.every((x) => novas[chaveQuestao(x)])) {
      const certas = lista.filter((x) => novas[chaveQuestao(x)] === x.correctAlternative).length
      avisar(`Lista concluída: ${certas} de ${lista.length} certas`, true)
    }
  }

  const descricaoFiltro = [
    tpAtual ? tpAtual.nome : area ? AREAS.find((a) => a.id === area)!.nome : 'Todas as áreas',
    `provas ${[...escolhidos].sort().join(', ')}`,
  ].join(', ')

  const respondidas = lista?.filter((q) => marcadas[chaveQuestao(q)]) ?? []
  const certas = respondidas.filter((q) => marcadas[chaveQuestao(q)] === q.correctAlternative).length

  return (
    <section>
      <h1>Questões</h1>
      <div className="cartao filtros">
        <label>Área
          <select value={area} onChange={(e) => { setArea(e.target.value as AreaId | ''); setTopico('') }}>
            <option value="">Todas</option>
            {AREAS.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
          </select>
        </label>
        <label>Tópico
          <select value={topico} onChange={(e) => setTopico(e.target.value)}>
            <option value="">Todos</option>
            {topicosDaArea.map((tp) => <option key={tp.id} value={tp.id}>{tp.materia.nome}: {tp.nome}</option>)}
          </select>
        </label>
        <label className="curto">Quantidade
          <input type="number" min={1} max={90} value={quantidade} onChange={(e) => setQuantidade(Number(e.target.value))} />
        </label>
        <fieldset>
          <legend>Provas</legend>
          <div className="chips">
            {anos.map((a) => (
              <label key={a} className="chip">
                <input type="checkbox" checked={escolhidos.includes(a)}
                  onChange={() => setEscolhidos(escolhidos.includes(a) ? escolhidos.filter((x) => x !== a) : [...escolhidos, a])} />
                {a}
              </label>
            ))}
          </div>
        </fieldset>
        <button className="botao-primario" disabled={carregando || escolhidos.length === 0} onClick={gerar}>
          {carregando ? 'Montando a lista…' : 'Montar lista'}
        </button>
      </div>
      {topico && <p className="dica">As questões são ligadas aos tópicos por palavras-chave, então às vezes aparece uma de tema vizinho.</p>}
      {erro && <p className="erro">{erro}</p>}
      {lista && lista.length > 0 && (
        <div className="cartao barra-pdf">
          <div>
            <b>Levar a lista para estudar fora do app</b>
            <p>Gera um PDF com as {lista.length} questões{comGabarito ? ' e o gabarito na última página' : ''}. Na janela que abrir, escolha “Salvar como PDF”.</p>
            <label className="chip"><input type="checkbox" checked={comGabarito} onChange={(e) => setComGabarito(e.target.checked)} /> Incluir gabarito</label>
          </div>
          <button className="botao-primario" onClick={gerarPdf}><Icone nome="pdf" tamanho={18} /> Gerar PDF</button>
        </div>
      )}
      {lista && lista.length > 0 && <ListaImpressa lista={lista} comGabarito={comGabarito} filtro={descricaoFiltro} />}
      {lista && lista.length > 0 && (
        <div className="placar" aria-live="polite">
          <span>{certas} certas de {respondidas.length} respondidas</span>
          <span>{lista.length - respondidas.length} faltando</span>
        </div>
      )}
      {lista?.map((q, i) => {
        const chave = chaveQuestao(q)
        const marcada = marcadas[chave]
        const acertou = marcada === q.correctAlternative
        const correta = q.alternatives.find((a) => a.letter === q.correctAlternative)
        const tps = topicosDaQuestao(q).map((id) => TODOS_TOPICOS.find((t) => t.id === id)!).filter(Boolean)
        const cor = q.discipline ? areaDe(q.discipline).cor : 'var(--acento)'
        return (
          <article key={chave} className="cartao questao" style={{ '--cor': cor } as React.CSSProperties}>
            <header className="questao-topo">
              <span>Questão {i + 1}</span>
              <span className="questao-origem">ENEM {q.year}, nº {q.index}</span>
            </header>
            {q.context && <div className="contexto"><Markdown>{q.context}</Markdown></div>}
            {q.files.filter((f) => !q.context?.includes(f)).map((f) => <img key={f} src={f} alt="" loading="lazy" />)}
            {q.alternativesIntroduction && <ComandoMarcado texto={q.alternativesIntroduction} />}
            <ol className="alternativas">
              {q.alternatives.map((a) => {
                const estado = !marcada ? '' : a.letter === q.correctAlternative ? 'certa' : a.letter === marcada ? 'errada' : 'apagada'
                return (
                  <li key={a.letter}>
                    <button className={estado} onClick={() => responder(q, a.letter)} disabled={!!marcada}>
                      <span className="letra">{a.letter}</span>
                      <span className="alt-texto">
                        {a.text}{a.file && <img src={a.file} alt={`Alternativa ${a.letter}`} loading="lazy" />}
                        {estado === 'certa' && <small className="alt-status">Correta</small>}
                        {estado === 'errada' && <small className="alt-status">Sua resposta, incorreta</small>}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>
            {marcada && (
              <div className={`retorno ${acertou ? 'ok' : 'nok'}`}>
                <h3>{acertou ? `Isso! A resposta é ${q.correctAlternative}.` : `Você marcou ${marcada}. A resposta é ${q.correctAlternative}.`}</h3>
                {!acertou && correta?.text && <p>Alternativa correta: <span className="realce-certo">{correta.text}</span></p>}
                {!acertou && (
                  <p>Para revisar: releia o comando marcado em amarelo, volte ao trecho do texto que ele cita e veja por que a alternativa {marcada} não responde exatamente ao que foi pedido.</p>
                )}
                <div className="acoes">
                  <a href={buscaYoutube(`ENEM ${q.year} questão ${q.index} resolução`, '')} target="_blank" rel="noreferrer">Ver resolução em vídeo</a>
                  {tps.map((t) => <Link key={t.id} to={`/estudar/${t.id}`}>Revisar {t.nome}</Link>)}
                </div>
              </div>
            )}
          </article>
        )
      })}
      {tpAtual && lista && lista.length > 0 && respondidas.length === lista.length && (
        <p className="vazio">Quer reforçar a teoria? <Link to={`/estudar/${tpAtual.id}`}>Abrir a aula de {tpAtual.nome}</Link>.</p>
      )}
    </section>
  )
}
