// Aulas de cada tópico, na ordem em que devem ser estudadas. Depois delas vem a lista de exercícios.
// A aula é um vídeo do YouTube que o aluno escolhe (ou que vem do índice de vídeos).

const S: Record<string, string[]> = {
  // Português
  interpretacao: ['Como ler o comando da questão', 'Tema, tese e argumentos', 'Inferência e pressupostos', 'Coesão e coerência', 'Textos com gráficos e imagens'],
  generos: ['O que são gêneros textuais', 'Gêneros jornalísticos e opinativos', 'Gêneros digitais e publicidade', 'Charge, tirinha e cartum', 'Tipos textuais: narrar, descrever, argumentar'],
  'funcoes-linguagem': ['Elementos da comunicação', 'Funções referencial e emotiva', 'Funções conativa e fática', 'Funções metalinguística e poética'],
  variacao: ['Norma-padrão e variedades', 'Variação regional e social', 'Variação histórica e situacional', 'Preconceito linguístico'],
  gramatica: ['Classes de palavras no texto', 'Concordância e regência', 'Pontuação e sentido', 'Conectivos e relações lógicas', 'Crase e colocação pronominal'],
  figuras: ['Metáfora, comparação e metonímia', 'Ironia, hipérbole e eufemismo', 'Antítese, paradoxo e personificação', 'Figuras sonoras e de sintaxe'],
  // Literatura
  escolas: ['Quinhentismo, Barroco e Arcadismo', 'Romantismo', 'Realismo, Naturalismo e Parnasianismo', 'Simbolismo e Pré-Modernismo', 'Modernismo: as três fases'],
  poesia: ['Verso, estrofe, rima e métrica', 'Eu lírico e tema do poema', 'Como interpretar um poema no ENEM', 'Poesia concreta e contemporânea'],
  'lit-contemporanea': ['Prosa de 1945 em diante', 'Literatura afro-brasileira e indígena', 'Crônica e conto contemporâneos', 'Literatura e outras linguagens'],
  // Artes, EF e tecnologia
  artes: ['Arte na pré-história e na Antiguidade', 'Renascimento e Barroco', 'Vanguardas europeias', 'Semana de 22 e arte brasileira', 'Música, dança e arte contemporânea'],
  'ed-fisica': ['Corpo, saúde e qualidade de vida', 'Esporte, jogo e lazer', 'Danças, lutas e ginástica', 'Corpo, mídia e padrões de beleza'],
  tic: ['Internet e redes sociais', 'Fake news e leitura crítica', 'Linguagem digital e hipertexto', 'Tecnologia e sociedade'],
  // Língua estrangeira
  'le-interpretacao': ['Estratégias de leitura em outra língua', 'Cognatos e falsos cognatos', 'Tirinhas, letras de música e poemas', 'Textos informativos e notícias'],
  // História
  'brasil-colonia': ['Chegada dos portugueses e povos indígenas', 'Economia açucareira', 'Escravidão e resistência', 'Mineração e revoltas coloniais'],
  'brasil-imperio': ['Independência e Primeiro Reinado', 'Período Regencial e revoltas', 'Segundo Reinado e café', 'Abolição e fim do Império'],
  'brasil-republica': ['República da Espada e oligárquica', 'Revoltas da Primeira República', 'Revolução de 1930 e Era Vargas', 'Estado Novo', 'República de 1946 a 1964'],
  ditadura: ['Golpe de 1964', 'Atos institucionais e repressão', 'Milagre econômico e crise', 'Abertura, Diretas Já e Constituição de 1988'],
  antiguidade: ['Grécia antiga e democracia', 'Roma antiga', 'Feudalismo', 'Igreja e cultura medieval'],
  moderna: ['Renascimento e Reformas', 'Grandes navegações', 'Absolutismo e Iluminismo', 'Revolução Industrial', 'Revolução Francesa'],
  contemporanea: ['Imperialismo', 'Primeira Guerra Mundial', 'Crise de 1929 e totalitarismos', 'Segunda Guerra Mundial', 'Guerra Fria e descolonização'],
  // Geografia
  'meio-ambiente': ['Impactos ambientais', 'Mudanças climáticas e conferências', 'Recursos hídricos', 'Domínios morfoclimáticos do Brasil', 'Desenvolvimento sustentável'],
  urbanizacao: ['Urbanização no Brasil e no mundo', 'Problemas urbanos', 'Rede e hierarquia urbana', 'Segregação socioespacial'],
  agrario: ['Estrutura fundiária e reforma agrária', 'Modernização do campo e agronegócio', 'Conflitos no campo', 'Agricultura familiar'],
  geopolitica: ['Globalização', 'Blocos econômicos', 'Conflitos atuais', 'Fontes de energia e geopolítica'],
  cartografia: ['Escala', 'Coordenadas e fusos horários', 'Projeções cartográficas', 'Leitura de mapas e gráficos'],
  'geo-fisica': ['Estrutura da Terra e relevo', 'Clima e fenômenos climáticos', 'Hidrografia', 'Solos e vegetação'],
  populacao: ['Crescimento e transição demográfica', 'Pirâmides etárias', 'Migrações', 'Indicadores sociais'],
  // Filosofia e Sociologia
  'filo-antiga': ['Pré-socráticos', 'Sócrates e os sofistas', 'Platão', 'Aristóteles', 'Filosofia helenística'],
  'filo-moderna': ['Racionalismo e empirismo', 'Contratualistas: Hobbes, Locke e Rousseau', 'Kant e o Iluminismo', 'Nietzsche e existencialismo', 'Escola de Frankfurt e filosofia política'],
  sociologia: ['Durkheim e o fato social', 'Weber e a ação social', 'Marx e as classes sociais', 'Cultura, identidade e indústria cultural'],
  cidadania: ['Direitos humanos', 'Movimentos sociais', 'Democracia e participação', 'Desigualdade, racismo e gênero'],
  // Biologia
  ecologia: ['Cadeias e teias alimentares', 'Relações ecológicas', 'Ciclos biogeoquímicos', 'Biomas e sucessão ecológica', 'Impactos ambientais na biologia'],
  genetica: ['DNA, RNA e síntese de proteínas', 'Primeira lei de Mendel', 'Heredogramas e grupos sanguíneos', 'Biotecnologia e transgênicos'],
  fisiologia: ['Digestão e nutrição', 'Respiração e circulação', 'Sistema imunológico e vacinas', 'Sistema nervoso e hormônios', 'Doenças e saúde pública'],
  citologia: ['Células procariontes e eucariontes', 'Membrana e transporte', 'Organelas', 'Respiração celular e fotossíntese', 'Divisão celular'],
  evolucao: ['Lamarck e Darwin', 'Seleção natural na prática', 'Especiação', 'Evidências da evolução'],
  'botanica-zoo': ['Grupos de plantas', 'Fisiologia vegetal', 'Invertebrados', 'Vertebrados'],
  // Química
  estequiometria: ['Mol e massa molar', 'Balanceamento', 'Cálculo estequiométrico', 'Rendimento, pureza e excesso'],
  organica: ['Cadeias carbônicas', 'Funções orgânicas', 'Isomeria', 'Reações orgânicas e polímeros'],
  solucoes: ['Concentração de soluções', 'Diluição e mistura', 'Propriedades coligativas'],
  eletroquimica: ['Números de oxidação', 'Pilhas', 'Eletrólise', 'Corrosão'],
  termoquimica: ['Entalpia e calor de reação', 'Velocidade das reações', 'Equilíbrio químico', 'pH e pOH'],
  'quim-ambiental': ['Separação de misturas', 'Tratamento de água e esgoto', 'Poluição do ar e chuva ácida', 'Química verde e reciclagem'],
  // Física
  mecanica: ['Fundamentos da cinemática', 'Velocidade e aceleração média', 'Movimento uniforme e variado', 'Leis de Newton', 'Movimento circular e gravitação'],
  energia: ['Trabalho', 'Energia cinética e potencial', 'Conservação de energia', 'Potência e rendimento'],
  eletricidade: ['Carga e corrente elétrica', 'Resistores e Lei de Ohm', 'Associação de resistores', 'Potência elétrica e consumo', 'Magnetismo e indução'],
  ondulatoria: ['Características das ondas', 'Som e acústica', 'Espectro eletromagnético', 'Reflexão e espelhos', 'Refração e lentes'],
  termologia: ['Temperatura e escalas', 'Calor sensível e latente', 'Dilatação térmica', 'Transmissão de calor', 'Termodinâmica'],
  hidrostatica: ['Densidade e pressão', 'Teorema de Stevin', 'Princípio de Pascal', 'Empuxo'],
  // Matemática
  basica: ['Frações e operações', 'Razão e proporção', 'Regra de três', 'Porcentagem', 'Potências e notação científica'],
  estatistica: ['Leitura de gráficos e tabelas', 'Média, moda e mediana', 'Desvio padrão', 'Média ponderada'],
  probabilidade: ['Princípio fundamental da contagem', 'Arranjo, permutação e combinação', 'Probabilidade simples', 'Probabilidade condicional'],
  'geometria-plana': ['Ângulos e triângulos', 'Semelhança e Pitágoras', 'Áreas de figuras planas', 'Círculo e circunferência'],
  'geometria-espacial': ['Prismas e cubos', 'Cilindros', 'Pirâmides e cones', 'Esferas', 'Planificação e vistas'],
  funcoes: ['O que é uma função', 'Função do 1º grau', 'Função do 2º grau', 'Exponencial', 'Logaritmo'],
  'escalas-medidas': ['Unidades de medida e conversões', 'Escalas em mapas e plantas', 'Grandezas proporcionais', 'Área e volume no dia a dia'],
  financeira: ['Juros simples', 'Juros compostos', 'Descontos e acréscimos sucessivos'],
  trigonometria: ['Razões trigonométricas no triângulo', 'Ciclo trigonométrico', 'Funções seno e cosseno'],
}

export interface Aula { id: string; nome: string; ordem: number }

const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** Aulas de um tópico, em ordem. Tópicos sem lista recebem uma aula geral. */
export function aulasDo(topicoId: string, nomeTopico = ''): Aula[] {
  const nomes = S[topicoId] ?? [nomeTopico || 'Aula do tópico']
  return nomes.map((nome, i) => ({ id: slug(nome), nome, ordem: i + 1 }))
}

/** Chave usada para guardar o progresso de uma aula. */
export const chaveAula = (topicoId: string, aulaId: string) => `${topicoId}/${aulaId}`

export const TOPICOS_COM_AULAS = Object.keys(S)
