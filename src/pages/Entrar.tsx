import { useState } from 'react'
import { aposEntrar } from '../lib/conta'
import { criarConta, entrar, entrarComGoogle, entrarComCodigo, enviarCodigo, mensagemErro } from '../lib/nuvem'

type Modo = 'entrar' | 'criar' | 'codigo'

export default function Entrar() {
  const [modo, setModo] = useState<Modo>('entrar')
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [codigo, setCodigo] = useState('')
  const [codigoEnviado, setCodigoEnviado] = useState(false)
  const [erro, setErro] = useState(() => {
    // o login do Google volta com ?error=... quando algo dá errado
    const e = new URLSearchParams(window.location.search).get('error')
    if (!e) return ''
    window.history.replaceState(null, '', window.location.pathname + window.location.hash)
    return e === 'account_not_linked'
      ? 'Esse e-mail já tem uma conta criada com senha. Entre com a senha (ou com código por e-mail).'
      : 'Não foi possível entrar com o Google. Tente de novo.'
  })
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
    if (modo === 'entrar') return executar(async () => { await entrar(email, senha); await aposEntrar() })
    if (modo === 'criar') {
      if (senha.length < 8) return setErro('A senha precisa ter pelo menos 8 caracteres.')
      return executar(async () => { await criarConta(nome, email, senha); await aposEntrar() })
    }
    if (!codigoEnviado) return executar(async () => { await enviarCodigo(email); setCodigoEnviado(true) })
    return executar(async () => { await entrarComCodigo(email, codigo); await aposEntrar() })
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
        <p>Rotina montada pela matriz do ENEM, questões de provas anteriores do ENEM e da FUVEST e aulas organizadas por tópico. Seu progresso fica salvo na sua conta, no celular e no computador.</p>
      </div>
      <form className="cartao entrar-form" onSubmit={enviarFormulario}>
        {modo !== 'codigo' && (
          <>
            <button type="button" className="botao-google" disabled={enviando} onClick={() => executar(entrarComGoogle)}>
              <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z"/>
                <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/>
                <path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z"/>
                <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.1-13.4-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/>
              </svg>
              Continuar com Google
            </button>
            <p className="ou" aria-hidden="true"><span>ou com e-mail</span></p>
          </>
        )}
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
        <p className="dica legal">Ao entrar, você concorda com a <a href={`${import.meta.env.BASE_URL}privacidade.html`}>Política de Privacidade</a>.</p>
      </form>
    </section>
  )
}
