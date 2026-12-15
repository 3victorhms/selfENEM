import Markdown from 'react-markdown'
import type { Questao } from '../lib/questoes'

/** Versão da lista só para impressão / PDF. Fica escondida na tela. */
export default function ListaImpressa({ lista, comGabarito, filtro }: { lista: Questao[]; comGabarito: boolean; filtro: string }) {
  const hoje = new Date().toLocaleDateString('pt-BR')
  return (
    <div className="impressao" aria-hidden="true">
      <header className="imp-topo">
        <h1>Lista de exercícios</h1>
        <p>{lista.length} questões de provas anteriores do ENEM. {filtro}. Gerada em {hoje} no selfENEM.</p>
        <p className="imp-nome">Nome: ____________________________________ Data: ___/___/______</p>
      </header>
      {lista.map((q, i) => (
        <article key={`${q.year}-${q.index}-${q.language ?? ''}`} className="imp-questao">
          <h2>Questão {i + 1} <small>(ENEM {q.year}{q.prova?.endsWith('reaplicacao') ? ' (reaplicação)' : ''}, nº {q.index})</small></h2>
          {q.context && <div className="imp-contexto"><Markdown>{q.context}</Markdown></div>}
          {q.files.filter((f) => !q.context?.includes(f)).map((f) => <img key={f} src={f} alt="" />)}
          {q.alternativesIntroduction && <p className="imp-comando">{q.alternativesIntroduction}</p>}
          <ol className="imp-alternativas">
            {q.alternatives.map((a) => (
              <li key={a.letter}><b>{a.letter})</b> {a.text}{a.file && <img src={a.file} alt="" />}</li>
            ))}
          </ol>
        </article>
      ))}
      {comGabarito && (
        <section className="imp-gabarito">
          <h2>Gabarito</h2>
          <table>
            <thead><tr><th>Questão</th><th>Resposta</th><th>Origem</th></tr></thead>
            <tbody>
              {lista.map((q, i) => (
                <tr key={i}><td>{i + 1}</td><td><b>{q.correctAlternative}</b></td><td>ENEM {q.year}{q.prova?.endsWith('reaplicacao') ? ' (reaplicação)' : ''}, nº {q.index}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  )
}
