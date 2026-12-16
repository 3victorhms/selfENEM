import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  apagarAutoral, definirPublicado, ehAdmin, enviarAutoral, listarAutorais, resumirPacote, validarPacote,
  type PacoteSimulado, type ResumoAutoral,
} from '../lib/autorais'
import { recarregarProvas } from '../lib/questoes'
import { avisar } from '../lib/aviso'

const NOMES: Record<string, string> = {
  'lingua-ingles': 'Inglês', 'lingua-espanhol': 'Espanhol', linguagens: 'Linguagens',
  'ciencias-humanas': 'Ciências Humanas', 'ciencias-natureza': 'Ciências da Natureza', matematica: 'Matemática',
}

/** Painel do administrador: envio e publicação de simulados autorais. */
export default function Admin() {
  const [pode, setPode] = useState<boolean | null>(null)
  useEffect(() => { ehAdmin().then(setPode).catch(() => setPode(false)) }, [])

  if (pode === null) return <section><h1>Painel do administrador</h1><p className="vazio">Conferindo permissões…</p></section>
  if (!pode) {
    return (
      <section>
        <h1>Painel do administrador</h1>
        <p className="vazio">Esta área é só para a administração do selfENEM. <Link to="/">Voltar ao início</Link>.</p>
      </section>
    )
  }
  return <Painel />
}

function Painel() {
  const [lista, setLista] = useState<ResumoAutoral[] | null>(null)
  const [erro, setErro] = useState('')
  const recarregar = () => listarAutorais().then(setLista).catch(() => setErro('Não foi possível carregar os simulados. Confira a internet.'))
  useEffect(() => { recarregar() }, [])

  return (
    <section className="admin">
      <h1>Painel do administrador</h1>
      <p className="dica">Envie simulados autorais e escolha quando ficam visíveis para os alunos. Todo envio entra como rascunho.</p>
      <Enviar aoEnviar={recarregar} />
      <div className="cartao">
        <h2>Simulados enviados</h2>
        {erro && <p className="erro">{erro}</p>}
        {!lista && !erro && <p className="vazio">Carregando…</p>}
        {lista?.length === 0 && <p className="vazio">Nenhum simulado enviado ainda.</p>}
        <ul className="admin-lista">
          {lista?.map((s) => <Linha key={s.id} s={s} aoMudar={recarregar} />)}
        </ul>
      </div>
    </section>
  )
}

function Enviar({ aoEnviar }: { aoEnviar: () => void }) {
  const [pacote, setPacote] = useState<PacoteSimulado | null>(null)
  const [erros, setErros] = useState<string[]>([])
  const [enviando, setEnviando] = useState(false)

  async function ler(arquivo: File | undefined) {
    setPacote(null); setErros([])
    if (!arquivo) return
    try {
      const r = validarPacote(JSON.parse(await arquivo.text()))
      if (r.ok) setPacote(r.pacote)
      else setErros(r.erros)
    } catch {
      setErros(['Não consegui ler o arquivo. Ele precisa ser o .json gerado junto com o PDF do simulado.'])
    }
  }

  async function enviar() {
    if (!pacote) return
    setEnviando(true)
    try {
      await enviarAutoral(pacote)
      avisar('Simulado enviado como rascunho. Ele ainda não aparece para os alunos.')
      setPacote(null)
      aoEnviar()
    } catch {
      setErros(['O envio falhou. Confira a internet e se você está na conta de administrador.'])
    } finally {
      setEnviando(false)
    }
  }

  const r = pacote && resumirPacote(pacote)
  return (
    <div className="cartao formulario">
      <h2>Enviar simulado</h2>
      <label>Arquivo do simulado (.json)
        <input type="file" accept="application/json,.json" onChange={(e) => ler(e.target.files?.[0])} />
      </label>
      {erros.length > 0 && <ul className="erro">{erros.map((e) => <li key={e}>{e}</li>)}</ul>}
      {pacote && r && (
        <div className="admin-previa">
          <p><b>{pacote.titulo}</b><br /><small>{pacote.id} · banca {pacote.banca} · {r.total} questões, {r.comResolucao} com correção comentada</small></p>
          <ul className="admin-numeros">
            {Object.entries(r.porArea).map(([k, n]) => <li key={k}><b>{n}</b>{NOMES[k] ?? k}</li>)}
          </ul>
          <p className="dica">Gabarito: {Object.entries(r.letras).map(([l, n]) => `${l} ${n}`).join(' · ')}</p>
          {pacote.redacao && <p className="dica">Redação: {pacote.redacao.tema} ({pacote.redacao.textos.length} textos motivadores)</p>}
          <button className="botao-primario" disabled={enviando} onClick={enviar}>{enviando ? 'Enviando…' : 'Enviar como rascunho'}</button>
        </div>
      )}
    </div>
  )
}

function Linha({ s, aoMudar }: { s: ResumoAutoral; aoMudar: () => void }) {
  const [ocupado, setOcupado] = useState(false)
  const [confirmarApagar, setConfirmarApagar] = useState(false)

  async function acao(f: () => Promise<void>, msg: string) {
    setOcupado(true)
    try {
      await f()
      recarregarProvas()
      avisar(msg)
      aoMudar()
    } catch {
      avisar('Não foi possível concluir. Tente de novo.')
    } finally {
      setOcupado(false)
      setConfirmarApagar(false)
    }
  }

  return (
    <li>
      <span>
        <b>{s.titulo}</b> <span className={`admin-status ${s.publicado ? 'publicado' : ''}`}>{s.publicado ? 'Publicado' : 'Rascunho'}</span>
        <br /><small>{s.id} · atualizado em {new Date(s.atualizado_em).toLocaleString('pt-BR')}</small>
      </span>
      <span className="acoes">
        {s.publicado
          ? <button className="botao-secundario" disabled={ocupado} onClick={() => acao(() => definirPublicado(s.id, false), 'Simulado tirado do ar.')}>Despublicar</button>
          : <button className="botao-primario" disabled={ocupado} onClick={() => acao(() => definirPublicado(s.id, true), 'Simulado publicado para os alunos.')}>Publicar</button>}
        {confirmarApagar
          ? <>
              <button className="botao-texto perigo" disabled={ocupado} onClick={() => acao(() => apagarAutoral(s.id), 'Simulado apagado.')}>Confirmar exclusão</button>
              <button className="botao-texto" onClick={() => setConfirmarApagar(false)}>Cancelar</button>
            </>
          : <button className="botao-texto" disabled={ocupado} onClick={() => setConfirmarApagar(true)}>Apagar</button>}
      </span>
    </li>
  )
}
