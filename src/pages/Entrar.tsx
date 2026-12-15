import { useState } from 'react'
import { atualizarConta } from '../lib/conta'
import { criarConta, entrar, entrarComCodigo, enviarCodigo, mensagemErro } from '../lib/nuvem'

type Modo = 'entrar' | 'criar' | 'codigo'

export default function Entrar() {
  const [modo, setModo] = useState<Modo>('entrar')
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [codigo, setCodigo] = useState('')
  const [codigoEnviado, setCodigoEnviado] = useState(false)
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function executar(acao: () => Promise<void>) {
    setErro('')
    setEnviando(true)
    try {
      await acao()
    } catch (e) {
      setErro(mensagemErro(e))
    } finally {
      setEnviando(false)
    }
  }

  async function enviarFormulario(ev: React.FormEvent) {
    ev.preventDefault()
    if (modo === 'entrar') return executar(async () => { await entrar(email, senha); await atualizarConta() })
    if (modo === 'criar') {
      if (senha.length < 8) return setErro('A senha precisa ter pelo menos 8 caracteres.')
      return executar(async () => { await criarConta(nome, email, senha); await atualizarConta() })
    }
    if (!codigoEnviado) return executar(async () => { await enviarCodigo(email); setCodigoEnviado(true) })
    return executar(async () => { await entrarComCodigo(email, codigo); await atualizarConta() })
  }

  function trocar(m: Modo) { setModo(m); setErro(''); setCodigoEnviado(false); setCodigo('') }

  const titulo = { entrar: 'Entrar na sua conta', criar: 'Criar conta grátis', codigo: 'Entrar com código por e-mail' }[modo]
  const botao = enviando ? 'Aguarde…'
    : modo === 'entrar' ? 'Entrar'
    : modo === 'criar' ? 'Criar conta'
    : codigoEnviado ? 'Entrar com o código' : 'Enviar código'

  return (
    <section className="entrar">
      <div className="entrar-lado">
        <span className="marca"><span className="marca-sinal" aria-hidden="true" />selfENEM</span>
        <h1>Estude para o ENEM de graça, no seu ritmo.</h1>
        <p>Rotina montada pela matriz do ENEM, questões de 15 provas anteriores e aulas organizadas por tópico. Seu progresso fica salvo na sua conta, no celular e no computador.</p>
      </div>
      <form className="cartao entrar-form" onSubmit={enviarFormulario}>
        {modo !== 'codigo' && (
          <div className="alternador" role="tablist">
            <button type="button" role="tab" aria-selected={modo === 'entrar'} onClick={() => trocar('entrar')}>Entrar</button>
            <button type="button" role="tab" aria-selected={modo === 'criar'} onClick={() => trocar('criar')}>Criar conta</button>
          </div>
        )}
        <h2>{titulo}</h2>
        {modo === 'criar' && (
          <label>Seu nome<input value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" required /></label>
        )}
        <label>E-mail<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required disabled={codigoEnviado} /></label>
        {modo !== 'codigo' && (
          <label>Senha
            <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} required minLength={modo === 'criar' ? 8 : undefined}
              autoComplete={modo === 'criar' ? 'new-password' : 'current-password'} />
            {modo === 'criar' && <small className="dica">Pelo menos 8 caracteres.</small>}
          </label>
        )}
        {modo === 'codigo' && codigoEnviado && (
          <label>Código de 6 dígitos
            <input inputMode="numeric" autoComplete="one-time-code" value={codigo} onChange={(e) => setCodigo(e.target.value)} required />
            <small className="dica">Enviamos para {email}. Confira também a caixa de spam.</small>
          </label>
        )}
        {erro && <p className="erro" role="alert">{erro}</p>}
        <button className="botao-primario" type="submit" disabled={enviando}>{botao}</button>
        {modo === 'entrar' && <button type="button" className="link" onClick={() => trocar('codigo')}>Esqueci a senha: entrar com código por e-mail</button>}
        {modo === 'codigo' && <button type="button" className="link" onClick={() => trocar('entrar')}>Voltar para entrar com senha</button>}
      </form>
    </section>
  )
}
