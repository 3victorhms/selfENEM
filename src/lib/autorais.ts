import { nuvem } from './nuvem'
import type { Questao } from './questoes'

// Simulados autorais (escritos pela equipe do selfENEM), guardados no banco Neon.
// Quem lê: qualquer aluno logado, mas só os publicados. Quem envia, publica ou apaga:
// só as contas da tabela "admins". As duas regras são garantidas pelo próprio banco (RLS),
// então esconder o painel na interface é só conforto, não é a proteção.

export interface TextoMotivador { titulo: string; texto: string; fonte: string }
export interface PropostaRedacao { tema: string; instrucoes: string[]; regras: string[]; textos: TextoMotivador[] }

/** Arquivo .json que o painel recebe (gerado junto com o PDF do simulado). */
export interface PacoteSimulado {
  formato: 'selfenem-simulado/1'
  id: string
  titulo: string
  banca: string
  tipo: 'autoral'
  ano: number
  descricao?: string
  questoes: Questao[]
  redacao?: PropostaRedacao
}

export interface ResumoAutoral {
  id: string
  titulo: string
  banca: string
  ano: number | null
  descricao: string | null
  publicado: boolean
  atualizado_em: string
}

export const idProvaAutoral = (id: string) => `autoral-${id}`
export const ehProvaAutoral = (prova: string) => prova.startsWith('autoral-')

const AREAS = ['linguagens', 'ciencias-humanas', 'ciencias-natureza', 'matematica'] as const

/** Confere o arquivo antes do envio. Devolve a lista de problemas (vazia = pode enviar). */
export function validarPacote(x: unknown): { ok: true; pacote: PacoteSimulado } | { ok: false; erros: string[] } {
  const erros: string[] = []
  const p = x as Partial<PacoteSimulado> | null
  if (!p || typeof p !== 'object') return { ok: false, erros: ['O arquivo não é um JSON de simulado.'] }
  if (p.formato !== 'selfenem-simulado/1') erros.push('Formato desconhecido (esperado "selfenem-simulado/1").')
  if (!p.id || !/^[a-z0-9][a-z0-9-]{2,59}$/.test(p.id)) erros.push('Identificador inválido: use só letras minúsculas, números e hífens.')
  if (!p.titulo || p.titulo.length < 3) erros.push('Falta o título.')
  if (!Array.isArray(p.questoes) || p.questoes.length === 0) {
    erros.push('Nenhuma questão encontrada.')
    return { ok: false, erros }
  }
  const vistas = new Set<string>()
  for (const q of p.questoes) {
    const nome = `Questão ${q?.index}${q?.language ? ` (${q.language})` : ''}`
    if (!q || typeof q.index !== 'number') { erros.push('Há uma questão sem número.'); continue }
    const chave = `${q.index}-${q.language ?? ''}`
    if (vistas.has(chave)) erros.push(`${nome} aparece duas vezes.`)
    vistas.add(chave)
    if (!AREAS.includes(q.discipline as (typeof AREAS)[number])) erros.push(`${nome}: área desconhecida.`)
    if (!Array.isArray(q.alternatives) || q.alternatives.length !== 5) erros.push(`${nome}: precisa de 5 alternativas.`)
    else if (!q.alternatives.some((a) => a.letter === q.correctAlternative)) erros.push(`${nome}: gabarito não corresponde a nenhuma alternativa.`)
    if (!q.alternativesIntroduction && !q.context) erros.push(`${nome}: sem enunciado.`)
  }
  if (erros.length) return { ok: false, erros: erros.slice(0, 20).concat(erros.length > 20 ? [`… e mais ${erros.length - 20} problemas.`] : []) }
  return { ok: true, pacote: p as PacoteSimulado }
}

/** Resumo para conferência no painel: questões por área e distribuição do gabarito. */
export function resumirPacote(p: PacoteSimulado) {
  const porArea: Record<string, number> = {}
  const letras: Record<string, number> = { A: 0, B: 0, C: 0, D: 0, E: 0 }
  for (const q of p.questoes) {
    const k = q.language ? `lingua-${q.language}` : q.discipline!
    porArea[k] = (porArea[k] ?? 0) + 1
    letras[q.correctAlternative] = (letras[q.correctAlternative] ?? 0) + 1
  }
  return { porArea, letras, total: p.questoes.length, comResolucao: p.questoes.filter((q) => q.resolucao).length }
}

let admin: Promise<boolean> | null = null
/** A conta logada é administradora? (só a própria linha da tabela admins é visível) */
export function ehAdmin(): Promise<boolean> {
  admin ??= (async () => {
    const { data, error } = await nuvem.from('admins').select('user_id').maybeSingle()
    if (error) throw error
    return !!data
  })()
  admin.catch(() => { admin = null })
  return admin
}
export function esquecerAdmin() { admin = null }

export async function listarAutorais(): Promise<ResumoAutoral[]> {
  const { data, error } = await nuvem
    .from('simulados_autorais')
    .select('id, titulo, banca, ano, descricao, publicado, atualizado_em')
    .order('atualizado_em', { ascending: false })
  if (error) throw error
  return (data ?? []) as ResumoAutoral[]
}

const cacheDados = new Map<string, Promise<PacoteSimulado>>()
export function dadosAutoral(id: string): Promise<PacoteSimulado> {
  if (!cacheDados.has(id)) {
    const p = (async () => {
      const { data, error } = await nuvem.from('simulados_autorais').select('dados').eq('id', id).maybeSingle()
      if (error) throw error
      if (!data) throw new Error('Simulado não encontrado.')
      return data.dados as PacoteSimulado
    })()
    p.catch(() => cacheDados.delete(id))
    cacheDados.set(id, p)
  }
  return cacheDados.get(id)!
}

/** Envia (ou substitui) um simulado. Sempre entra como rascunho, invisível para os alunos. */
export async function enviarAutoral(p: PacoteSimulado) {
  const { error } = await nuvem.from('simulados_autorais').upsert({
    id: p.id, titulo: p.titulo, banca: p.banca || 'enem', ano: p.ano ?? null, descricao: p.descricao ?? null,
    dados: p, publicado: false, atualizado_em: new Date().toISOString(),
  }, { onConflict: 'id' })
  if (error) throw error
  cacheDados.delete(p.id)
}

export async function definirPublicado(id: string, publicado: boolean) {
  const { error } = await nuvem.from('simulados_autorais').update({ publicado, atualizado_em: new Date().toISOString() }).eq('id', id)
  if (error) throw error
}

export async function apagarAutoral(id: string) {
  const { error } = await nuvem.from('simulados_autorais').delete().eq('id', id)
  if (error) throw error
  cacheDados.delete(id)
}
