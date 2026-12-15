import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { COMPETENCIAS, TEMAS } from '../data/temasRedacao'
import { salvarRedacao, useEstado } from '../lib/storage'
import Icone from '../components/Icone'
import { contarPalavras } from './Redacao'

const LINHAS = 30
const MINIMO = 7

export default function Escrever() {
  const { tema: id } = useParams()
  const tema = TEMAS.find((t) => t.id === id)
  const { redacoes } = useEstado()
  const [texto, setTexto] = useState(() => (id && redacoes[id]?.texto) || '')
  const [linhas, setLinhas] = useState(0)
  const area = useRef<HTMLTextAreaElement>(null)
  const salvo = id ? (redacoes[id]?.texto ?? '') === texto : true

  // salva sozinho 1 s depois de parar de digitar
  useEffect(() => {
    if (!id || salvo) return
    const t = setTimeout(() => salvarRedacao(id, texto), 1000)
    return () => clearTimeout(t)
  }, [id, texto, salvo])

  // a folha cresce com o texto e conta as linhas ocupadas
  useLayoutEffect(() => {
    const el = area.current
    if (!el) return
    const alturaLinha = parseFloat(getComputedStyle(el).lineHeight) || 32
    el.style.height = 'auto'
    const minimo = alturaLinha * LINHAS
    el.style.height = `${Math.max(el.scrollHeight, minimo)}px`
    const pad = parseFloat(getComputedStyle(el).paddingTop) + parseFloat(getComputedStyle(el).paddingBottom) || 0
    setLinhas(texto.trim() ? Math.round((el.scrollHeight - pad) / alturaLinha) : 0)
  }, [texto])

  if (!tema || !id) return <p className="vazio">Tema não encontrado. Volte para <Link to="/redacao">Redação</Link>.</p>

  const status = linhas > LINHAS ? 'passou' : linhas && linhas < MINIMO ? 'curta' : ''

  return (
    <section className="escrever">
      <nav className="trilha"><Link to="/redacao">Redação</Link> <Icone nome="seta" tamanho={14} /> <span>{tema.eixo}</span></nav>
      <div className="escrever-grade">
        <div>
          <div className="cartao proposta">
            <span className="etiquetas"><span className="etiqueta">Proposta</span>{tema.jaCaiu && <span className="etiqueta destaque">Caiu no ENEM {tema.jaCaiu}</span>}</span>
            <p>A partir da leitura do texto de apoio e com base nos seus conhecimentos, escreva um texto dissertativo-argumentativo em modalidade escrita formal da língua portuguesa sobre o tema</p>
            <h1>“{tema.titulo}”</h1>
            <p className="apoio">{tema.contexto}</p>
            <p className="dica">Apresente uma proposta de intervenção que respeite os direitos humanos. Organize seus argumentos de forma coerente e coesa.</p>
          </div>

          <div className="folha-topo">
            <b>Folha de redação</b>
            <span className={`linhas ${status}`}>
              {linhas} de {LINHAS} linhas · {contarPalavras(texto)} palavras
              {status === 'passou' && '. Passou de 30 linhas: o que passar não é lido.'}
              {status === 'curta' && `. Com menos de ${MINIMO} linhas a redação recebe nota zero.`}
            </span>
          </div>
          <div className="folha">
            <textarea ref={area} value={texto} onChange={(e) => setTexto(e.target.value)} spellCheck
              aria-label={`Redação sobre ${tema.titulo}`} placeholder="Comece pelo título (opcional) ou direto pela introdução…" />
          </div>
          <p className="salvo" role="status">{salvo ? (texto ? 'Salvo na sua conta.' : '') : 'Salvando…'}</p>
        </div>

        <aside className="cartao competencias">
          <h2>O que o ENEM avalia</h2>
          <ol>{COMPETENCIAS.map((c) => <li key={c}>{c}</li>)}</ol>
          <p className="dica">Cada competência vale até 200 pontos, num total de 1000. A correção automática chega numa próxima versão.</p>
        </aside>
      </div>
    </section>
  )
}
