// Videoaulas gratuitas por tópico.
// 1) Canais curados por matéria (edite à vontade).
// 2) Se existir public/data/videos.json (gerado por scripts/indexar-videos.mjs com a
//    YouTube Data API), o app mostra os vídeos indexados de cada tópico.
// 3) Sem o índice, o app mostra uma busca pronta no YouTube para o tópico.

export interface Canal {
  nome: string
  handle: string // @handle do YouTube
}

export const CANAIS: Record<string, Canal[]> = {
  portugues: [{ nome: 'Professor Noslen', handle: '@ProfessorNoslen' }],
  literatura: [{ nome: 'Professor Noslen', handle: '@ProfessorNoslen' }],
  historia: [{ nome: 'Débora Aladim', handle: '@deboraaladim' }],
  geografia: [{ nome: 'Geobrasil', handle: '@geobrasil' }],
  'filo-socio': [{ nome: 'Brasil Escola', handle: '@BrasilEscolaOficial' }],
  biologia: [{ nome: 'Biologia Total', handle: '@BiologiaTotal' }],
  quimica: [{ nome: 'Química com Prof. Paulo Valim', handle: '@QuimicaComPauloValim' }],
  fisica: [{ nome: 'Física Total', handle: '@FisicaTotal' }],
  matematica: [{ nome: 'Professor Ferretto', handle: '@professorferretto' }],
  'artes-ef': [{ nome: 'Brasil Escola', handle: '@BrasilEscolaOficial' }],
  'lingua-estrangeira': [{ nome: 'Brasil Escola', handle: '@BrasilEscolaOficial' }],
}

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
