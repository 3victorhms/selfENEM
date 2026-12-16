import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Markdown from 'react-markdown'
import { AREAS, areaDe } from '../data/matriz'
import { chaveQuestao, idProva, listarProvas, questoesDaProva, topicosDaQuestao, type Prova, type Questao } from '../lib/questoes'
import { getEstado, setEstado, useEstado, type ResultadoSimulado, type SimuladoAtual } from '../lib/storage'
import { isoDia } from '../lib/rotina'
import { avisar } from '../lib/aviso'
import Icone from '../components/Icone'
import { ComandoMarcado } from './Exercicios'
import { dadosAutoral, ehProvaAutoral, type PropostaRedacao } from '../lib/autorais'

const DURACAO_MIN = 300
const DIAS = {
  1: { nome: '1º dia', areas: ['linguagens', 'ciencias-humanas'], resumo: 'Linguagens e Ciências Humanas' },
  2: { nome: '2º dia', areas: ['ciencias-natureza', 'matematica'], resumo: 'Ciências da Natureza e Matemática' },
} as const
const nomeArea = (id: string) => areaDe(id as never).nome.split(',')[0].replace(' e suas Tecnologias', '')
const PAGINA_INEP = (ano: number) => `https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos/${ano}`

/** Questões de um dia da prova, na ordem da prova, só com a língua estrangeira escolhida. */
export function questoesDoDia(qs: Questao[], dia: 1 | 2, lingua: string): Questao[] {
  const areas = DIAS[dia].areas as readonly string[]
  return qs
    .filter((q) => q.discipline && areas.includes(q.discipline))
    .filter((q) => !q.language || q.language === lingua)
    .sort((a, b) => a.index - b.index)
}

export function corrigir(qs: Questao[], respostas: Record<string, string>) {
  const porArea: ResultadoSimulado['porArea'] = {}
  let acertos = 0
  for (const q of qs) {
    const a = (porArea[q.discipline!] ??= { acertos: 0, total: 0 })
    a.total++
    if (respostas[chaveQuestao(q)] === q.correctAlternative) { a.acertos++; acertos++ }
  }
  return { acertos, total: qs.length, porArea }
}

function relogio(ms: number) {
  const t = Math.max(0, Math.floor(ms / 1000))
  const p = (n: number) => String(n).padStart(2, '0')
  return `${Math.floor(t / 3600)}:${p(Math.floor((t % 3600) / 60))}:${p(t % 60)}`
}

export default function Simulados() {
  const { simuladoAtual, simulados, perfil } = useEstado()
  const [ultimo, setUltimo] = useState<string | null>(null)
  if (simuladoAtual) return <Prova atual={simuladoAtual} lingua={perfil?.lingua ?? 'ingles'} aoEntregar={setUltimo} />
  const resultado = simulados.find((s) => s.id === ultimo)
  return (
    <section>
      <h1>Simulados</h1>
      {resultado && <Resultado r={resultado} />}
      <Escolher />
      {simulados.length > 0 && (
        <div className="cartao">
          <h2>Seus simulados</h2>
          <ul className="historico">
            {[...simulados].reverse().map((s) => (
              <li key={s.id}>
                <span><b>{s.titulo}, {DIAS[s.dia].nome}</b><br /><small>{new Date(s.data).toLocaleDateString('pt-BR')}, {Math.floor(s.minutos / 60)}h{String(s.minutos % 60).padStart(2, '0')} de prova</small></span>
                <b className="nota">{s.acertos}<small>/{s.total}</small></b>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

function Escolher() {
  const [provas, setProvas] = useState<Prova[] | null>(null)
  const [erro, setErro] = useState('')
  const [prova, setProva] = useState('')
  const [dia, setDia] = useState<1 | 2>(1)
  const [carregando, setCarregando] = useState(false)
  useEffect(() => {
    listarProvas().then((ps) => { setProvas(ps); setProva(idProva(ps[0])) }).catch(() => setErro('Não foi possível carregar a lista de provas. Confira a internet.'))
  }, [])
  const escolhida = provas?.find((p) => idProva(p) === prova)

  async function comecar() {
    if (!escolhida) return
    setCarregando(true)
    try {
      const qs = questoesDoDia(await questoesDaProva(prova), dia, getEstado().perfil?.lingua ?? 'ingles')
      if (qs.length < 20) throw new Error('poucas questões')
      const atual: SimuladoAtual = { prova, titulo: escolhida.title, dia, inicio: Date.now(), duracaoMin: DURACAO_MIN, respostas: {} }
      setEstado((e) => ({ ...e, simuladoAtual: atual }))
      window.scrollTo(0, 0)
    } catch {
      setErro('Esta prova não tem questões suficientes para esse dia. Escolha outra.')
    } finally {
      setCarregando(false)
    }
  }

  return (
    <div className="cartao formulario">
      <h2>Novo simulado</h2>
      <p className="dica">Uma prova do ENEM, ou um simulado autoral do selfENEM, com cronômetro de 5 horas. Você só vê o gabarito quando entregar, como no dia da prova.</p>
      {erro && <p className="erro">{erro}</p>}
      <label>Prova
        <select value={prova} onChange={(e) => { setProva(e.target.value); setErro('') }} disabled={!provas}>
          {!provas && <option>Carregando provas…</option>}
          {provas?.map((p) => <option key={idProva(p)} value={idProva(p)}>{p.title}</option>)}
        </select>
      </label>
      <fieldset>
        <legend>Dia</legend>
        <div className="modos dois">
          {([1, 2] as const).map((d) => (
            <button key={d} type="button" role="radio" aria-checked={dia === d} className={`modo ${dia === d ? 'ativo' : ''}`} onClick={() => setDia(d)}>
              <b>{DIAS[d].nome}</b><span>{DIAS[d].resumo}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <div className="acoes">
        <button className="botao-primario" disabled={!escolhida || carregando} onClick={comecar}>
          <Icone nome="relogio" tamanho={18} /> {carregando ? 'Preparando…' : 'Começar simulado de 5 horas'}
        </button>
        {escolhida && escolhida.tipo !== 'autoral' && <a className="botao-secundario" href={PAGINA_INEP(escolhida.year)} target="_blank" rel="noreferrer"><Icone nome="pdf" tamanho={18} /> PDF original no site do INEP</a>}
      </div>
    </div>
  )
}

function Prova({ atual, lingua, aoEntregar }: { atual: SimuladoAtual; lingua: string; aoEntregar: (id: string) => void }) {
  const [qs, setQs] = useState<Questao[] | null>(null)
  const [agora, setAgora] = useState(Date.now())
  const [confirmar, setConfirmar] = useState(false)
  const fim = atual.inicio + atual.duracaoMin * 60_000
  const resta = fim - agora

  useEffect(() => {
    questoesDaProva(atual.prova).then((todas) => setQs(questoesDoDia(todas, atual.dia, lingua)))
  }, [atual.prova, atual.dia, lingua])
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  const entregar = useMemo(() => () => {
    if (!qs) return
    const r = corrigir(qs, atual.respostas)
    const id = `${atual.prova}-${atual.dia}-${atual.inicio}`
    const minutos = Math.min(atual.duracaoMin, Math.round((Date.now() - atual.inicio) / 60_000))
    const em = new Date().toISOString()
    setEstado((e) => ({
      ...e,
      simuladoAtual: null,
      simulados: [...e.simulados, { id, prova: atual.prova, titulo: atual.titulo, dia: atual.dia, data: em, minutos, ...r }],
      // respostas do simulado também contam para o domínio de cada tópico
      respostas: [...e.respostas, ...qs.filter((q) => atual.respostas[chaveQuestao(q)]).map((q) => ({
        chave: chaveQuestao(q), topicos: topicosDaQuestao(q), acertou: atual.respostas[chaveQuestao(q)] === q.correctAlternative, em,
      }))],
      minutosPorDia: { ...e.minutosPorDia, [isoDia(new Date())]: (e.minutosPorDia[isoDia(new Date())] ?? 0) + minutos },
    }))
    aoEntregar(id)
    avisar(`Simulado entregue: ${r.acertos} de ${r.total} acertos.`, true)
    window.scrollTo(0, 0)
  }, [qs, atual, aoEntregar])

  useEffect(() => { if (resta <= 0 && qs) entregar() }, [resta, qs, entregar])

  function marcar(q: Questao, letra: string) {
    const c = chaveQuestao(q)
    setEstado((e) => e.simuladoAtual ? ({
      ...e, simuladoAtual: { ...e.simuladoAtual, respostas: { ...e.simuladoAtual.respostas, [c]: e.simuladoAtual.respostas[c] === letra ? '' : letra } },
    }) : e)
  }
  function desistir() {
    setEstado((e) => ({ ...e, simuladoAtual: null }))
  }

  const respondidas = qs?.filter((q) => atual.respostas[chaveQuestao(q)]).length ?? 0
  return (
    <section className="simulado">
      <div className="simulado-barra">
        <div>
          <b>{atual.titulo}, {DIAS[atual.dia].nome}</b>
          <small>{respondidas} de {qs?.length ?? '…'} respondidas</small>
        </div>
        <span className={`cronometro ${resta < 30 * 60_000 ? 'acabando' : ''}`} role="timer" aria-label="Tempo restante">{relogio(resta)}</span>
        <button className="botao-primario" onClick={() => setConfirmar(true)}>Entregar</button>
      </div>
      {confirmar && (
        <div className="cartao confirmar-entrega" role="alertdialog" aria-label="Entregar simulado">
          <p><b>Entregar agora?</b> {qs && respondidas < qs.length ? `Ainda faltam ${qs.length - respondidas} questões.` : 'Todas as questões estão respondidas.'} Depois de entregar, você vê o gabarito.</p>
          <div className="acoes">
            <button className="botao-primario" onClick={entregar}>Entregar e ver resultado</button>
            <button className="botao-secundario" onClick={() => setConfirmar(false)}>Continuar a prova</button>
            <button className="botao-texto" onClick={desistir}>Descartar simulado</button>
          </div>
        </div>
      )}
      {!qs && <p className="vazio">Carregando a prova…</p>}
      {qs && (
        <nav className="cartao-resposta" aria-label="Cartão-resposta">
          {qs.map((q, i) => (
            <a key={chaveQuestao(q)} href={`#q-${i + 1}`} onClick={(e) => { e.preventDefault(); document.getElementById(`q-${i + 1}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}
              className={atual.respostas[chaveQuestao(q)] ? 'marcada' : ''} aria-label={`Questão ${q.index}${atual.respostas[chaveQuestao(q)] ? `, marcada ${atual.respostas[chaveQuestao(q)]}` : ''}`}>
              {q.index}{atual.respostas[chaveQuestao(q)] && <small>{atual.respostas[chaveQuestao(q)]}</small>}
            </a>
          ))}
        </nav>
      )}
      {qs?.map((q, i) => {
        const marcada = atual.respostas[chaveQuestao(q)]
        return (
          <article key={chaveQuestao(q)} id={`q-${i + 1}`} className="cartao questao" style={{ '--cor': areaDe(q.discipline!).cor } as React.CSSProperties}>
            <header className="questao-topo"><span>Questão {q.index}</span><span className="questao-origem">{nomeArea(q.discipline!)}</span></header>
            {q.context && <div className="contexto"><Markdown>{q.context}</Markdown></div>}
            {q.files.filter((f) => !q.context?.includes(f)).map((f) => <img key={f} src={f} alt="" loading="lazy" />)}
            {q.alternativesIntroduction && <ComandoMarcado texto={q.alternativesIntroduction} />}
            <ol className="alternativas">
              {q.alternatives.map((a) => (
                <li key={a.letter}>
                  <button className={`alt ${marcada === a.letter ? 'escolhida' : ''}`} aria-pressed={marcada === a.letter} onClick={() => marcar(q, a.letter)}>
                    <span className="letra">{a.letter}</span>
                    <span className="alt-texto">{a.text}{a.file && <img src={a.file} alt={`Alternativa ${a.letter}`} loading="lazy" />}</span>
                  </button>
                </li>
              ))}
            </ol>
          </article>
        )
      })}
      {atual.dia === 1 && ehProvaAutoral(atual.prova) && <RedacaoDoSimulado prova={atual.prova} />}
      {qs && <button className="botao-primario largo" onClick={() => setConfirmar(true)}>Entregar simulado</button>}
    </section>
  )
}

function Resultado({ r }: { r: ResultadoSimulado }) {
  return (
    <div className="cartao resultado">
      <h2>Resultado: {r.acertos} de {r.total} acertos</h2>
      <p className="dica">{r.titulo}, {DIAS[r.dia].nome}, feito em {Math.floor(r.minutos / 60)}h{String(r.minutos % 60).padStart(2, '0')}. As questões erradas já entram na sua revisão da rotina.</p>
      {AREAS.filter((a) => r.porArea[a.id]).map((a) => {
        const x = r.porArea[a.id]
        const pct = Math.round((100 * x.acertos) / x.total)
        return (
          <div key={a.id} className="area-linha" style={{ '--cor': a.cor } as React.CSSProperties}>
            <div className="area-nome"><span>{nomeArea(a.id)}</span><span className="area-num">{x.acertos}/{x.total}, {pct}%</span></div>
            <div className="barra fina"><span style={{ width: `${pct}%` }} /></div>
          </div>
        )
      })}
      <p><Link to={`/questoes?prova=${r.prova}`}>Refazer as questões desta prova com correção comentada</Link></p>
    </div>
  )
}

/** Proposta de redação dos simulados autorais (1º dia). */
function RedacaoDoSimulado({ prova }: { prova: string }) {
  const [r, setR] = useState<PropostaRedacao | null>(null)
  useEffect(() => { dadosAutoral(prova.slice('autoral-'.length)).then((p) => setR(p.redacao ?? null)).catch(() => {}) }, [prova])
  if (!r) return null
  return (
    <article className="cartao proposta-redacao">
      <header className="questao-topo"><span>Proposta de redação</span></header>
      {r.textos.map((t) => (
        <div key={t.titulo} className="texto-motivador">
          <b>{t.titulo}</b>
          <p>{t.texto}</p>
          <small>{t.fonte}</small>
        </div>
      ))}
      {r.instrucoes.map((i) => <p key={i}><b>{i}</b></p>)}
      <p className="dica">Escreva à mão, em até 30 linhas, dentro do tempo da prova. Depois, você pode passar o texto a limpo na aba Redação.</p>
    </article>
  )
}
