import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Markdown from 'react-markdown'
import { AREAS, TODOS_TOPICOS, areaDe, type AreaId } from '../data/matriz'
import { buscaYoutube } from '../data/videos'
import { bancaDe, bancaDoId, chaveQuestao, idProva, listarProvas, montarLista, origemDaQuestao, rotuloProva, topicosDaQuestao, type Prova, type Questao } from '../lib/questoes'
import { bancaPorId } from '../data/bancas'
import SeletorBanca from '../components/SeletorBanca'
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

export function ComandoMarcado({ texto }: { texto: string }) {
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
  const [todasProvas, setTodasProvas] = useState<Prova[]>([])
  const [banca, setBanca] = useState(() => bancaDoId(params.get('prova') ?? ''))
  const [escolhidos, setEscolhidos] = useState<string[]>([])
  const anos = todasProvas.filter((p) => bancaDe(p) === banca)
  // ao trocar de banca, começa com as 5 provas regulares mais recentes dela
  const recentes = (ps: Prova[], b: string) => ps.filter((p) => bancaDe(p) === b && (!p.tipo || p.tipo === 'regular' || p.tipo === '1-fase')).slice(0, 5).map(idProva)
  function trocarBanca(b: string) {
    setBanca(b)
    setEscolhidos(recentes(todasProvas, b))
  }
  const [area, setArea] = useState<AreaId | ''>('')
  const [topico, setTopico] = useState(params.get('topico') ?? '')
  const [quantidade, setQuantidade] = useState(Number(params.get('quantidade')) || 10)
  const [lista, setLista] = useState<Questao[] | null>(null)
  const [marcadas, setMarcadas] = useState<Record<string, string>>({})
  // antes de confirmar: alternativa escolhida e alternativas cortadas (riscadas) por questão
  const [selecionadas, setSelecionadas] = useState<Record<string, string>>({})
  const [cortadas, setCortadas] = useState<Record<string, string[]>>({})

  function selecionar(chave: string, letra: string) {
    if (marcadas[chave] || cortadas[chave]?.includes(letra)) return
    setSelecionadas((s) => ({ ...s, [chave]: s[chave] === letra ? '' : letra }))
  }

  function cortar(chave: string, letra: string) {
    if (marcadas[chave]) return
    setCortadas((c) => {
      const atual = c[chave] ?? []
      return { ...c, [chave]: atual.includes(letra) ? atual.filter((l) => l !== letra) : [...atual, letra] }
    })
    // cortar a alternativa escolhida desfaz a escolha
    setSelecionadas((s) => (s[chave] === letra ? { ...s, [chave]: '' } : s))
  }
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
        setTodasProvas(ps)
        const pedida = params.get('prova')
        setEscolhidos(pedida && ps.some((p) => idProva(p) === pedida) ? [pedida] : recentes(ps, banca))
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
        provas: escolhidos, area: area || undefined, topico: topico || undefined,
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
    `${bancaPorId(banca).nome} ${anos.filter((p) => escolhidos.includes(idProva(p))).map(rotuloProva).reverse().join(', ')}`,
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
        <SeletorBanca valor={banca} aoMudar={trocarBanca} />
        <fieldset>
          <legend>Provas</legend>
          <div className="chips">
            {anos.map((p) => {
              const a = idProva(p)
              return (
                <label key={a} className="chip">
                  <input type="checkbox" checked={escolhidos.includes(a)}
                    onChange={() => setEscolhidos(escolhidos.includes(a) ? escolhidos.filter((x) => x !== a) : [...escolhidos, a])} />
                  {rotuloProva(p)}
                </label>
              )
            })}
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
              <span className="questao-origem">{origemDaQuestao(q)}, nº {q.index}</span>
            </header>
            {q.context && <div className="contexto"><Markdown>{q.context}</Markdown></div>}
            {q.files.filter((f) => !q.context?.includes(f)).map((f) => <img key={f} src={f} alt="" loading="lazy" />)}
            {q.alternativesIntroduction && <ComandoMarcado texto={q.alternativesIntroduction} />}
            {q.alternatives.every((a) => !a.text && !a.file) && <p className="dica">As alternativas estão na imagem da questão. Escolha a letra:</p>}
            <ol className="alternativas">
              {q.alternatives.map((a) => {
                const cortada = (cortadas[chave] ?? []).includes(a.letter)
                const escolhida = !marcada && selecionadas[chave] === a.letter
                const estado = !marcada
                  ? (escolhida ? 'escolhida' : '')
                  : a.letter === q.correctAlternative ? 'certa' : a.letter === marcada ? 'errada' : 'apagada'
                return (
                  <li key={a.letter} className={cortada && !marcada ? 'cortada' : ''}>
                    <button className={`alt ${estado}`} onClick={() => selecionar(chave, a.letter)} disabled={!!marcada || cortada}
                      aria-pressed={!marcada ? escolhida : undefined}>
                      <span className="letra">{a.letter}</span>
                      <span className="alt-texto">
                        {a.text}{a.file && <img src={a.file} alt={`Alternativa ${a.letter}`} loading="lazy" />}
                        {estado === 'certa' && <small className="alt-status">Correta</small>}
                        {estado === 'errada' && <small className="alt-status">Sua resposta, incorreta</small>}
                      </span>
                    </button>
                    {!marcada && (
                      <button className="cortar" onClick={() => cortar(chave, a.letter)} aria-pressed={cortada}
                        aria-label={cortada ? `Desfazer corte da alternativa ${a.letter}` : `Cortar alternativa ${a.letter}`}
                        title={cortada ? 'Desfazer corte' : 'Cortar alternativa'}>
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          {cortada
                            ? <><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></>
                            : <><circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="M20 4 8.1 15.9" /><path d="M14.5 14.5 20 20" /><path d="M8.1 8.1 12 12" /></>}
                        </svg>
                      </button>
                    )}
                  </li>
                )
              })}
            </ol>
            {!marcada && (
              <div className="confirmar">
                <button className="botao-primario" disabled={!selecionadas[chave]} onClick={() => responder(q, selecionadas[chave])}>
                  {selecionadas[chave] ? `Confirmar resposta ${selecionadas[chave]}` : 'Escolha uma alternativa'}
                </button>
                <small>Toque na tesoura para riscar as alternativas que você já descartou.</small>
              </div>
            )}
            {marcada && (
              <div className={`retorno ${acertou ? 'ok' : 'nok'}`}>
                <h3>{acertou ? `Isso! A resposta é ${q.correctAlternative}.` : `Você marcou ${marcada}. A resposta é ${q.correctAlternative}.`}</h3>
                {!acertou && correta?.text && <p>Alternativa correta: <span className="realce-certo">{correta.text}</span></p>}
                {q.resolucao && <p className="resolucao-comentada"><b>Correção comentada:</b> {q.resolucao}</p>}
                {!acertou && !q.resolucao && (
                  <p>Para revisar: releia o comando marcado em amarelo, volte ao trecho do texto que ele cita e veja por que a alternativa {marcada} não responde exatamente ao que foi pedido.</p>
                )}
                <div className="acoes">
                  {!q.resolucao && <a href={buscaYoutube(`ENEM ${q.year} questão ${q.index} resolução`, '')} target="_blank" rel="noreferrer">Ver resolução em vídeo</a>}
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
