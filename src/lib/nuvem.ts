import { createClient } from '@neon/neon-js'
import { getEstado, mesclarEstado, substituirEstado, assinar, type Estado } from './storage'

// Contas e progresso na nuvem (Neon, plano gratuito).
// Os endereços abaixo são públicos: quem protege os dados é o login + a regra de segurança
// do banco (cada aluno só lê e grava a própria linha da tabela "progresso").
const AUTH_URL = import.meta.env.VITE_NEON_AUTH_URL ?? 'https://ep-damp-lake-b6uv6mt8.neonauth.c-2.sa-east-1.aws.neon.tech/neondb/auth'
const DATA_URL = import.meta.env.VITE_NEON_DATA_API_URL ?? 'https://ep-damp-lake-b6uv6mt8.apirest.c-2.sa-east-1.aws.neon.tech/neondb/rest/v1'

export const nuvem = createClient({ auth: { url: AUTH_URL }, dataApi: { url: DATA_URL } })

export interface Usuario { id: string; email: string; name: string }

export type StatusSync = 'desligado' | 'salvando' | 'salvo' | 'erro'
let status: StatusSync = 'desligado'
const ouvintesStatus = new Set<(s: StatusSync) => void>()
function mudarStatus(s: StatusSync) { status = s; ouvintesStatus.forEach((f) => f(s)) }
export function statusSync() { return status }
export function aoMudarStatus(f: (s: StatusSync) => void) { ouvintesStatus.add(f); return () => { ouvintesStatus.delete(f) } }

/** Traduz os erros de login para mensagens claras. */
export function mensagemErro(e: unknown): string {
  const err = e as { code?: string; message?: string; status?: number }
  const codigo = (err?.code ?? '').toLowerCase()
  const msg = (err?.message ?? '').toLowerCase()
  if (codigo.includes('invalid_credentials') || codigo.includes('invalid_email_or_password') || msg.includes('invalid email or password')) return 'E-mail ou senha incorretos.'
  if (codigo.includes('user_already_exists') || msg.includes('already exists')) return 'Já existe uma conta com esse e-mail. Entre com a sua senha.'
  if (codigo.includes('password_too_short') || (msg.includes('password') && (msg.includes('short') || msg.includes('least')))) return 'A senha precisa ter pelo menos 8 caracteres.'
  if (msg.includes('otp') || codigo.includes('otp')) return 'Código inválido ou vencido. Peça um novo.'
  if (codigo.includes('invalid_email') || (msg.includes('email') && msg.includes('invalid'))) return 'Esse e-mail não parece válido.'
  if (msg.includes('fetch') || msg.includes('network')) return 'Sem conexão com a internet. Tente de novo.'
  return 'Algo deu errado. Tente de novo em alguns segundos.'
}

export async function usuarioAtual(): Promise<Usuario | null> {
  try {
    const { data } = await nuvem.auth.getSession()
    return data?.user ? { id: data.user.id, email: data.user.email, name: data.user.name } : null
  } catch {
    return null
  }
}

// O cliente de login devolve { data, error } em vez de lançar: transformamos em exceção.
async function ok<T extends { error?: unknown }>(p: Promise<T>): Promise<T> {
  const r = await p
  if (r && r.error) throw r.error
  return r
}

export async function entrar(email: string, senha: string) {
  await ok(nuvem.auth.signIn.email({ email, password: senha }))
}

/** Abre o login do Google e volta para o app já com a sessão. */
export async function entrarComGoogle() {
  const volta = window.location.origin + import.meta.env.BASE_URL + '#/'
  await ok(nuvem.auth.signIn.social({ provider: 'google', callbackURL: volta }))
}

export async function criarConta(nome: string, email: string, senha: string) {
  await ok(nuvem.auth.signUp.email({ name: nome || email.split('@')[0], email, password: senha }))
}

// O cliente gerenciado inclui o plugin de código por e-mail, mas os tipos do SDK combinado não o expõem.
type ComCodigo = {
  emailOtp: { sendVerificationOtp(a: { email: string; type: 'sign-in' }): Promise<unknown> }
  signIn: { emailOtp(a: { email: string; otp: string }): Promise<unknown> }
}
const authCodigo = () => nuvem.auth as unknown as ComCodigo

export async function enviarCodigo(email: string) {
  await ok(authCodigo().emailOtp.sendVerificationOtp({ email, type: 'sign-in' }) as Promise<{ error?: unknown }>)
}

export async function entrarComCodigo(email: string, codigo: string) {
  await ok(authCodigo().signIn.emailOtp({ email, otp: codigo.trim() }) as Promise<{ error?: unknown }>)
}

export async function sair() {
  pararSync()
  try { await nuvem.auth.signOut() } catch { /* sessão já encerrada */ }
  substituirEstado(null)
}

// ---------- Sincronização ----------
async function baixar(): Promise<Partial<Estado> | null> {
  const { data, error } = await nuvem.from('progresso').select('dados').maybeSingle()
  if (error) throw error
  return (data?.dados as Partial<Estado>) ?? null
}

async function enviar(e: Estado) {
  mudarStatus('salvando')
  const { tema: _tema, ...dados } = e
  const { error } = await nuvem
    .from('progresso')
    .upsert({ dados, atualizado_em: new Date().toISOString() }, { onConflict: 'user_id' })
  if (error) { mudarStatus('erro'); throw error }
  mudarStatus('salvo')
}

let cancelar: (() => void) | null = null
let timer: ReturnType<typeof setTimeout> | undefined

function pararSync() {
  cancelar?.()
  cancelar = null
  clearTimeout(timer)
  mudarStatus('desligado')
}

/**
 * Depois do login: junta o que está no aparelho com o que está na nuvem,
 * salva o resultado e passa a enviar cada mudança (com 1,5 s de folga).
 */
export async function iniciarSync(usuario: Usuario) {
  pararSync()
  mudarStatus('salvando')
  const remoto = await baixar()
  mesclarEstado(remoto, usuario.id)
  await enviar(getEstado()).catch(() => {})
  cancelar = assinar(() => {
    clearTimeout(timer)
    mudarStatus('salvando')
    timer = setTimeout(() => { enviar(getEstado()).catch(() => {}) }, 1500)
  })
  // ao voltar para a aba, puxa o que foi feito em outro aparelho
  const aoVoltar = async () => {
    if (document.visibilityState !== 'visible') return
    try { mesclarEstado(await baixar(), usuario.id) } catch { /* offline */ }
  }
  document.addEventListener('visibilitychange', aoVoltar)
  const c = cancelar
  cancelar = () => { c(); document.removeEventListener('visibilitychange', aoVoltar) }
}

