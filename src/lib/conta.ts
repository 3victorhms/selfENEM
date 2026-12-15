import { useSyncExternalStore } from 'react'
import { aoMudarStatus, iniciarSync, sair as sairNuvem, statusSync, usuarioAtual, type StatusSync, type Usuario } from './nuvem'

// Estado da conta para as telas: carregando, usuário logado ou não.
interface Conta { carregando: boolean; usuario: Usuario | null }
let conta: Conta = { carregando: true, usuario: null }
const ouvintes = new Set<() => void>()
function mudar(c: Conta) { conta = c; ouvintes.forEach((f) => f()) }

export function useConta(): Conta {
  return useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f) }, () => conta)
}

export function useStatusSync(): StatusSync {
  return useSyncExternalStore(aoMudarStatus, statusSync)
}

/** Confere a sessão salva (ao abrir o app ou depois de entrar) e liga a sincronização. */
export async function atualizarConta() {
  const usuario = await usuarioAtual()
  // baixa o progresso da conta ANTES de abrir o app, senão quem já tem perfil
  // cairia na tela de Perfil por um instante
  if (usuario) await iniciarSync(usuario).catch(() => {})
  mudar({ carregando: false, usuario })
}

/** Depois de entrar: busca a conta e abre a tela inicial. */
export async function aposEntrar() {
  window.location.hash = '#/'
  await atualizarConta()
}

export async function sairDaConta() {
  await sairNuvem()
  mudar({ carregando: false, usuario: null })
}
