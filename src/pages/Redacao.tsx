import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { EIXOS, TEMAS } from '../data/temasRedacao'
import { useEstado } from '../lib/storage'
import Icone from '../components/Icone'

export function contarPalavras(t: string) {
  return t.trim() ? t.trim().split(/\s+/).length : 0
}

export default function Redacao() {
  const { redacoes } = useEstado()
  const navegar = useNavigate()
  const [eixo, setEixo] = useState('')
  const [busca, setBusca] = useState('')

  const minhas = TEMAS.filter((t) => redacoes[t.id]?.texto.trim())
    .sort((a, b) => redacoes[b.id].atualizado.localeCompare(redacoes[a.id].atualizado))
  const lista = useMemo(() => {
    const q = busca.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    return TEMAS.filter((t) => (!eixo || t.eixo === eixo) &&
      (!q || t.titulo.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().includes(q)))
  }, [eixo, busca])

  function sortear() {
    const livres = TEMAS.filter((t) => !redacoes[t.id] && !t.jaCaiu)
    const pool = livres.length ? livres : TEMAS
    navegar(`/redacao/${pool[Math.floor(Math.random() * pool.length)].id}`)
  }

  return (
    <section className="redacao">
      <header className="pagina-topo">
        <div>
          <h1>Redação</h1>
          <p className="estudo-meta">{TEMAS.length} temas no formato do ENEM para treinar. Escolha um e escreva na folha de 30 linhas.</p>
        </div>
        <button className="botao-primario" onClick={sortear}><Icone nome="ciclo" tamanho={18} /> Sortear um tema</button>
      </header>

      {minhas.length > 0 && (
        <div className="cartao minhas-redacoes">
          <h2>Suas redações</h2>
          <ul>
            {minhas.map((t) => (
              <li key={t.id}>
                <Link to={`/redacao/${t.id}`}>{t.titulo}</Link>
                <small>{contarPalavras(redacoes[t.id].texto)} palavras, editada em {new Date(redacoes[t.id].atualizado).toLocaleDateString('pt-BR')}</small>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="redacao-filtros">
        <input type="search" placeholder="Buscar tema" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar tema" />
        <div className="chips" role="group" aria-label="Eixo temático">
          <button className={!eixo ? 'ativo' : ''} onClick={() => setEixo('')} aria-pressed={!eixo}>Todos</button>
          {EIXOS.map((e) => <button key={e} className={eixo === e ? 'ativo' : ''} onClick={() => setEixo(e)} aria-pressed={eixo === e}>{e}</button>)}
        </div>
      </div>

      <ul className="temas">
        {lista.map((t) => (
          <li key={t.id}>
            <Link to={`/redacao/${t.id}`} className="cartao tema">
              <span className="etiquetas">
                <span className="etiqueta">{t.eixo}</span>
                {t.jaCaiu && <span className="etiqueta destaque">Caiu no ENEM {t.jaCaiu}</span>}
                {redacoes[t.id]?.texto.trim() && <span className="etiqueta feito">Escrita</span>}
              </span>
              <b>{t.titulo}</b>
              <small>{t.contexto}</small>
            </Link>
          </li>
        ))}
        {lista.length === 0 && <li className="vazio">Nenhum tema com essa busca.</li>}
      </ul>
    </section>
  )
}
