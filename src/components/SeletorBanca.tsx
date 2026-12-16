import { BANCAS } from '../data/bancas'

/** Escolha da banca (ENEM, FUVEST...). Novas bancas aparecem aqui sozinhas ao entrar em BANCAS. */
export default function SeletorBanca({ valor, aoMudar }: { valor: string; aoMudar: (id: string) => void }) {
  return (
    <fieldset>
      <legend>Banca</legend>
      <div className={`modos ${BANCAS.length === 2 ? 'dois' : ''}`} role="radiogroup" aria-label="Banca">
        {BANCAS.map((b) => (
          <button key={b.id} type="button" role="radio" aria-checked={valor === b.id}
            className={`modo ${valor === b.id ? 'ativo' : ''}`} onClick={() => aoMudar(b.id)}>
            <b>{b.nome}</b><span>{b.descricao}</span>
          </button>
        ))}
      </div>
    </fieldset>
  )
}
