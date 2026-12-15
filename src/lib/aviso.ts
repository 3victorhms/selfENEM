import { useSyncExternalStore } from 'react'

// Aviso visual curto (toast) para confirmar o que o aluno acabou de fazer.
export interface Aviso { id: number; texto: string; destaque?: boolean }
let atual: Aviso | null = null
let n = 0
const ouvintes = new Set<() => void>()

export function avisar(texto: string, destaque = false) {
  atual = { id: ++n, texto, destaque }
  ouvintes.forEach((f) => f())
  const id = atual.id
  setTimeout(() => {
    if (atual?.id === id) {
      atual = null
      ouvintes.forEach((f) => f())
    }
  }, destaque ? 4200 : 2600)
}

export function useAviso() {
  return useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f) }, () => atual)
}
