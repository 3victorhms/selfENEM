import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Markdown from 'react-markdown'
import { AREAS, TODOS_TOPICOS, type AreaId } from '../data/matriz'
import { chaveQuestao, listarProvas, montarLista, topicosDaQuestao, type Questao } from '../lib/questoes'
import { setEstado, useEstado } from '../lib/storage'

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

  useEffect(() => {
    listarProvas()
      .then((ps) => {
        const ys = ps.map((p) => p.year).sort((a, b) => b - a)
        setAnos(ys)
        setEscolhidos(ys.slice(0, 5))
      })
      .catch(() => setErro('Não consegui carregar a lista de provas. Verifique a internet.'))
  }, [])

  const topicosDaArea = TODOS_TOPICOS.filter((tp) => !area || tp.materia.area === area)

  async function gerar() {
    setCarregando(true)
    setErro('')
    setMarcadas({})
    try {
      const qs = await montarLista({
        anos: escolhidos,
        area: area || undefined,
        topico: topico || undefined,
        lingua: perfil?.lingua,
        quantidade,
        jaFeitas: new Set(respostas.map((r) => r.chave)),
      })
      setLista(qs)
      if (qs.length === 0) setErro('Nenhuma questão encontrada com esses filtros. Tente incluir mais anos.')
    } catch {
      setErro('Falha ao baixar as questões. Tente de novo em alguns segundos.')
    } finally {
      setCarregando(false)
    }
  }

  function responder(q: Questao, letra: string) {
    const chave = chaveQuestao(q)
    if (marcadas[chave]) return
    setMarcadas({ ...marcadas, [chave]: letra })
    setEstado((e) => ({
      ...e,
      respostas: [
        ...e.respostas,
        { chave, topicos: topicosDaQuestao(q), acertou: letra === q.correctAlternative, em: new Date().toISOString() },
      ],
    }))
  }

  const respondidas = lista?.filter((q) => marcadas[chaveQuestao(q)]) ?? []
  const certas = respondidas.filter((q) => marcadas[chaveQuestao(q)] === q.correctAlternative).length

  return (
    <section>
      <h1>Exercícios</h1>
      <div className="card form">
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
        <label>Quantidade
          <input type="number" min={1} max={90} value={quantidade} onChange={(e) => setQuantidade(Number(e.target.value))} />
        </label>
        <fieldset>
          <legend>Provas</legend>
          <div className="anos">
            {anos.map((a) => (
              <label key={a} className="chip">
                <input type="checkbox" checked={escolhidos.includes(a)}
                  onChange={() => setEscolhidos(escolhidos.includes(a) ? escolhidos.filter((x) => x !== a) : [...escolhidos, a])} />
                {a}
              </label>
            ))}
          </div>
        </fieldset>
        <button className="primario" disabled={carregando || escolhidos.length === 0} onClick={gerar}>
          {carregando ? 'Montando lista…' : 'Montar lista'}
        </button>
        {topico && <p className="dica">As questões são ligadas aos tópicos por palavras-chave, então às vezes aparece uma questão de tema vizinho.</p>}
      </div>
      {erro && <p className="card erro">{erro}</p>}
      {lista && lista.length > 0 && (
        <p className="placar">{certas} de {respondidas.length} certas · {lista.length} questões</p>
      )}
      {lista?.map((q, i) => {
        const chave = chaveQuestao(q)
        const marcada = marcadas[chave]
        return (
          <article key={chave} className="card questao">
            <small>Questão {i + 1} · {q.title}</small>
            {q.context && <div className="contexto"><Markdown>{q.context}</Markdown></div>}
            {q.files.filter((f) => !q.context?.includes(f)).map((f) => <img key={f} src={f} alt="" loading="lazy" />)}
            {q.alternativesIntroduction && <p><b>{q.alternativesIntroduction}</b></p>}
            <ol className="alternativas">
              {q.alternatives.map((a) => {
                const estado = !marcada ? '' : a.letter === q.correctAlternative ? 'certa' : a.letter === marcada ? 'errada' : ''
                return (
                  <li key={a.letter}>
                    <button className={estado} onClick={() => responder(q, a.letter)} disabled={!!marcada}>
                      <b>{a.letter}</b> {a.text}
                      {a.file && <img src={a.file} alt={`Alternativa ${a.letter}`} loading="lazy" />}
                    </button>
                  </li>
                )
              })}
            </ol>
            {marcada && <p className={marcada === q.correctAlternative ? 'ok' : 'nok'}>
              {marcada === q.correctAlternative ? 'Acertou!' : `Resposta certa: ${q.correctAlternative}`}
            </p>}
          </article>
        )
      })}
    </section>
  )
}
