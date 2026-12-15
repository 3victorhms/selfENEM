// Videoaulas gratuitas por tópico.
// 1) Canais curados por matéria (edite à vontade).
// 2) Se existir public/data/videos.json (gerado por scripts/indexar-videos.mjs com a
//    YouTube Data API), o app mostra os vídeos indexados de cada tópico.
// 3) Sem o índice, o app mostra uma busca pronta no YouTube para o tópico.

export interface Canal {
  nome: string
  handle: string // @handle do YouTube
}

// Canais indicados pelo Victor: o robô procura primeiro no(s) canal(is) da matéria,
// depois no canal geral (Pedro Assaad) e só então no YouTube inteiro.
export const CANAL_GERAL: Canal = { nome: 'Pedro Assaad', handle: '@PedroAssaad' }

export const CANAIS: Record<string, Canal[]> = {
  portugues: [{ nome: 'Professor Noslen', handle: '@ProfessorNoslen' }],
  literatura: [{ nome: 'Professor Noslen', handle: '@ProfessorNoslen' }],
  historia: [{ nome: 'Débora Aladim', handle: '@deboraaladim' }],
  geografia: [{ nome: 'Ricardo Marcílio', handle: '@profricardomarcilio' }],
  'filo-socio': [{ nome: 'Parabólica', handle: '@Parabólica' }],
  biologia: [{ nome: 'Samuel Cunha', handle: '@professorsamuelcunha' }, { nome: 'Discutindo Biologia', handle: '@DiscutindoBiologia' }],
  quimica: [{ nome: 'Café com Química (Prof. Michel)', handle: 'UCs9MDpWjJ3HH34ivmbXvz_Q' }],
  fisica: [{ nome: 'Professor Boaro', handle: '@professorboaro' }],
  matematica: [{ nome: 'Professor Ferretto', handle: '@professorferretto' }],
  'artes-ef': [],
  'lingua-estrangeira': [],
}

/** Canais preferidos de uma matéria, na ordem de busca. */
export const canaisDaMateria = (materia: string): Canal[] => [...(CANAIS[materia] ?? []), CANAL_GERAL]

export interface VideoIndexado {
  id: string
  titulo: string
  canal: string
}

export function buscaYoutube(topico: string, materia: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${topico} ${materia} aula ENEM`)}`
}

let indice: Promise<Record<string, VideoIndexado[]>> | null = null
export function videosIndexados(): Promise<Record<string, VideoIndexado[]>> {
  indice ??= fetch(`${import.meta.env.BASE_URL}data/videos.json`)
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({}))
  return indice
}
