// Aulas de cada tópico, na ordem em que devem ser estudadas. Depois delas vem a lista de exercícios.
// A aula é um vídeo do YouTube que o aluno escolhe (ou que vem do índice de vídeos).

const S: Record<string, string[]> = {
  // Português
  interpretacao: ['Como ler o comando da questão', 'Tema, assunto e ideia central', 'Tese e argumentos', 'Inferência e pressupostos', 'Coesão e coerência', 'Intertextualidade', 'Textos com gráficos e imagens'],
  generos: ['O que são gêneros textuais', 'Tipos textuais: narrar, descrever, expor, argumentar', 'Gêneros jornalísticos e opinativos', 'Gêneros digitais e publicidade', 'Charge, tirinha e cartum', 'Gêneros literários'],
  'funcoes-linguagem': ['Elementos da comunicação', 'Funções referencial e emotiva', 'Funções conativa e fática', 'Funções metalinguística e poética'],
  variacao: ['Norma-padrão e variedades', 'Variação regional e social', 'Variação histórica e situacional', 'Oralidade e escrita', 'Preconceito linguístico'],
  gramatica: ['Classes de palavras no texto', 'Período simples e composto', 'Conectivos e relações lógicas', 'Concordância e regência', 'Pontuação e sentido', 'Crase e colocação pronominal', 'Formação de palavras'],
  figuras: ['Denotação e conotação', 'Metáfora, comparação e metonímia', 'Ironia, hipérbole e eufemismo', 'Antítese, paradoxo e personificação', 'Figuras sonoras e de sintaxe'],
  argumentacao: ['Estratégias argumentativas', 'Tipos de argumento', 'Modalização e marcas de opinião', 'Falácias e manipulação', 'Textos publicitários e persuasão'],
  // Literatura
  poesia: ['Verso, estrofe, rima e métrica', 'Eu lírico e tema do poema', 'Elementos da narrativa', 'Foco narrativo e personagem', 'Como interpretar um texto literário no ENEM'],
  escolas: ['Literatura de informação e jesuítica', 'Barroco', 'Arcadismo'],
  romantismo: ['Contexto do Romantismo', 'Primeira geração e indianismo', 'Segunda geração: ultrarromantismo', 'Terceira geração: condoreirismo', 'Prosa romântica'],
  realismo: ['Realismo e Machado de Assis', 'Naturalismo', 'Parnasianismo', 'Simbolismo'],
  modernismo: ['Pré-Modernismo', 'Vanguardas e Semana de 22', 'Primeira fase modernista', 'Segunda fase: romance de 30', 'Segunda fase: poesia', 'Terceira fase: Clarice e Guimarães Rosa'],
  'lit-contemporanea': ['Poesia marginal e concreta', 'Prosa contemporânea', 'Literatura afro-brasileira', 'Literatura indígena', 'Crônica e conto contemporâneos', 'Literatura e outras linguagens'],
  // Artes, EF e tecnologia
  artes: ['Arte na pré-história e na Antiguidade', 'Arte medieval', 'Renascimento e Barroco', 'Neoclassicismo, Romantismo e Realismo', 'Impressionismo', 'Vanguardas europeias'],
  'arte-brasileira': ['Arte colonial e barroco mineiro', 'Semana de 22 e modernismo nas artes', 'Música popular brasileira', 'Arte contemporânea, instalação e performance', 'Arte urbana e cultura popular'],
  'ed-fisica': ['Corpo, saúde e qualidade de vida', 'Esporte, jogo e lazer', 'Danças, lutas e ginástica', 'Corpo, mídia e padrões de beleza'],
  tic: ['Internet e redes sociais', 'Fake news e leitura crítica', 'Linguagem digital e hipertexto', 'Tecnologia, trabalho e sociedade'],
  // Língua estrangeira
  'le-interpretacao': ['Estratégias de leitura em outra língua', 'Cognatos e falsos cognatos', 'Tempos verbais na leitura', 'Conectivos e referência', 'Tirinhas, letras de música e poemas', 'Textos informativos e notícias', 'Resolução de provas anteriores'],
  // História
  'hist-intro': ['O que é História e fontes históricas', 'Tempo histórico e periodização', 'Pré-história', 'Mesopotâmia', 'Egito antigo', 'Hebreus, fenícios e persas'],
  antiguidade: ['Grécia: formação e períodos', 'Atenas, Esparta e a democracia', 'Período clássico e helenístico', 'Roma: Monarquia e República', 'Império Romano', 'Crise de Roma e cristianismo'],
  medieval: ['Reinos germânicos e Império Carolíngio', 'Feudalismo', 'Igreja e cultura medieval', 'Império Bizantino e Islã', 'Cruzadas e renascimento comercial', 'Crise do século XIV'],
  moderna: ['Formação das monarquias nacionais', 'Grandes navegações', 'América pré-colombiana', 'Conquista da América', 'Renascimento', 'Reformas religiosas', 'Absolutismo e mercantilismo'],
  'brasil-colonia': ['Povos indígenas', 'Período pré-colonial', 'Capitanias e governo-geral', 'Economia açucareira', 'Escravidão africana e resistência', 'União Ibérica e invasões holandesas', 'Bandeiras e expansão territorial', 'Mineração', 'Revoltas coloniais'],
  revolucoes: ['Revoluções inglesas', 'Iluminismo', 'Independência dos Estados Unidos', 'Revolução Industrial', 'Revolução Francesa', 'Era Napoleônica', 'Independências na América Latina'],
  'brasil-imperio': ['Vinda da família real', 'Independência do Brasil', 'Primeiro Reinado', 'Período Regencial e revoltas', 'Segundo Reinado e café', 'Guerra do Paraguai', 'Abolição e imigração', 'Crise do Império'],
  'seculo-xix': ['Liberalismo, socialismo e anarquismo', 'Nacionalismo e unificações', 'Segunda Revolução Industrial', 'Imperialismo na África e na Ásia', 'Estados Unidos no século XIX'],
  'brasil-republica': ['Proclamação e República da Espada', 'República Oligárquica e coronelismo', 'Canudos, Contestado e revoltas urbanas', 'Tenentismo e Semana de 22', 'Revolução de 1930', 'Governo Provisório e Constitucional', 'Estado Novo'],
  contemporanea: ['Primeira Guerra Mundial', 'Revolução Russa', 'Crise de 1929', 'Fascismo e nazismo', 'Segunda Guerra Mundial', 'Holocausto e genocídios'],
  'guerra-fria': ['Origens da Guerra Fria', 'Revolução Chinesa e Cubana', 'Descolonização da África e da Ásia', 'Ditaduras na América Latina', 'Fim da União Soviética', 'Mundo atual e novos conflitos'],
  'brasil-1946': ['Governo Dutra', 'Segundo governo Vargas', 'Juscelino e o desenvolvimentismo', 'Jânio, Jango e as reformas de base'],
  ditadura: ['Golpe de 1964', 'Atos institucionais e repressão', 'Cultura e resistência', 'Milagre econômico e crise', 'Abertura, Diretas Já e Constituição de 1988'],
  'nova-republica': ['Governo Sarney e a Constituinte', 'Collor e o impeachment', 'Plano Real e anos 1990', 'Brasil no século XXI'],
  // Geografia
  cartografia: ['Orientação e coordenadas', 'Fusos horários', 'Escala', 'Projeções cartográficas', 'Leitura de mapas e gráficos', 'Sensoriamento remoto e GPS'],
  'geo-fisica': ['Estrutura da Terra e placas tectônicas', 'Rochas e minerais', 'Formas de relevo', 'Relevo brasileiro', 'Solos e erosão'],
  clima: ['Tempo e clima', 'Fatores e elementos do clima', 'Massas de ar e frentes', 'Climas do Brasil', 'Fenômenos climáticos'],
  'hidro-biomas': ['Ciclo da água e bacias hidrográficas', 'Hidrografia brasileira', 'Biomas do mundo', 'Domínios morfoclimáticos do Brasil'],
  'meio-ambiente': ['Impactos ambientais', 'Mudanças climáticas e conferências', 'Recursos hídricos e crise da água', 'Desmatamento e queimadas', 'Desenvolvimento sustentável'],
  populacao: ['Conceitos demográficos', 'Crescimento e transição demográfica', 'Pirâmides etárias', 'Migrações', 'Indicadores sociais e IDH', 'Formação do povo brasileiro'],
  urbanizacao: ['Urbanização no mundo', 'Urbanização no Brasil', 'Rede e hierarquia urbana', 'Problemas urbanos', 'Segregação socioespacial'],
  'industria-energia': ['Revoluções industriais e tipos de indústria', 'Industrialização brasileira', 'Fontes de energia', 'Matriz energética brasileira', 'Transportes e logística'],
  agrario: ['Estrutura fundiária e reforma agrária', 'Modernização do campo e agronegócio', 'Conflitos no campo', 'Agricultura familiar', 'Agropecuária no mundo'],
  geopolitica: ['Globalização', 'Ordem mundial e Guerra Fria', 'Blocos econômicos', 'Organismos internacionais', 'Conflitos atuais', 'Brasil no mundo'],
  // Filosofia e Sociologia
  'filo-antiga': ['Mito e filosofia', 'Pré-socráticos', 'Sócrates e os sofistas', 'Platão', 'Aristóteles', 'Filosofia helenística'],
  'filo-medieval': ['Patrística e Santo Agostinho', 'Escolástica e São Tomás de Aquino', 'Fé e razão'],
  'filo-moderna': ['Renascimento e Maquiavel', 'Racionalismo: Descartes', 'Empirismo: Locke e Hume', 'Contratualistas: Hobbes, Locke e Rousseau', 'Iluminismo e Kant'],
  'filo-contemporanea': ['Hegel e Marx', 'Nietzsche', 'Existencialismo', 'Escola de Frankfurt', 'Hannah Arendt e Foucault', 'Ética e bioética'],
  sociologia: ['Surgimento da Sociologia', 'Durkheim e o fato social', 'Weber e a ação social', 'Marx e as classes sociais', 'Estratificação e mobilidade social'],
  'socio-brasil': ['Cultura e identidade', 'Indústria cultural e meios de comunicação', 'Trabalho e suas transformações', 'Pensadores do Brasil', 'Religião e sociedade'],
  cidadania: ['Direitos humanos', 'Cidadania no Brasil', 'Democracia e participação', 'Movimentos sociais', 'Desigualdade, racismo e gênero', 'Violência e segurança'],
  // Biologia
  bioquimica: ['Água e sais minerais', 'Carboidratos e lipídios', 'Proteínas e enzimas', 'Vitaminas', 'Ácidos nucleicos'],
  citologia: ['Células procariontes e eucariontes', 'Membrana e transporte', 'Citoplasma e organelas', 'Núcleo celular'],
  metabolismo: ['Respiração celular', 'Fermentação', 'Fotossíntese', 'Mitose', 'Meiose'],
  genetica: ['DNA, RNA e síntese de proteínas', 'Primeira lei de Mendel', 'Heredogramas', 'Grupos sanguíneos', 'Segunda lei de Mendel', 'Herança ligada ao sexo', 'Biotecnologia e transgênicos'],
  evolucao: ['Origem da vida', 'Lamarck e Darwin', 'Teoria sintética da evolução', 'Especiação', 'Evidências da evolução'],
  microbiologia: ['Classificação dos seres vivos', 'Vírus e viroses', 'Bactérias e bacterioses', 'Protozoários e protozooses', 'Fungos', 'Vacinas, soros e antibióticos'],
  'botanica-zoo': ['Grupos de plantas', 'Fisiologia vegetal', 'Invertebrados', 'Verminoses', 'Vertebrados'],
  fisiologia: ['Digestão e nutrição', 'Respiração', 'Circulação', 'Excreção', 'Sistema imunológico', 'Sistema nervoso', 'Sistema hormonal', 'Reprodução humana'],
  ecologia: ['Conceitos de ecologia', 'Cadeias e teias alimentares', 'Relações ecológicas', 'Ciclos biogeoquímicos', 'Dinâmica de populações', 'Sucessão ecológica', 'Impactos ambientais'],
  // Química
  'quim-ambiental': ['Matéria e energia', 'Estados físicos e mudanças de estado', 'Substâncias e misturas', 'Separação de misturas'],
  atomistica: ['Modelos atômicos', 'Número atômico, massa e isótopos', 'Distribuição eletrônica', 'Tabela periódica', 'Propriedades periódicas'],
  ligacoes: ['Ligação iônica', 'Ligação covalente', 'Ligação metálica', 'Geometria e polaridade', 'Forças intermoleculares'],
  inorganica: ['Ácidos e bases', 'Sais e óxidos', 'Reações químicas', 'Balanceamento'],
  estequiometria: ['Massa atômica e mol', 'Leis ponderais', 'Cálculo estequiométrico', 'Rendimento, pureza e excesso'],
  solucoes: ['Coeficiente de solubilidade', 'Concentração de soluções', 'Diluição e mistura', 'Titulação', 'Propriedades coligativas'],
  termoquimica: ['Entalpia e calor de reação', 'Lei de Hess', 'Velocidade das reações', 'Fatores que afetam a velocidade'],
  equilibrio: ['Equilíbrio químico', 'Princípio de Le Chatelier', 'pH e pOH', 'Hidrólise e solução tampão'],
  eletroquimica: ['Números de oxidação', 'Oxirredução', 'Pilhas', 'Eletrólise', 'Corrosão'],
  radioatividade: ['Emissões radioativas', 'Meia-vida', 'Fissão e fusão nuclear'],
  organica: ['Cadeias carbônicas', 'Hidrocarbonetos', 'Funções oxigenadas', 'Funções nitrogenadas', 'Isomeria', 'Reações orgânicas', 'Polímeros'],
  'quim-meio': ['Tratamento de água e esgoto', 'Poluição do ar e chuva ácida', 'Efeito estufa e combustíveis', 'Química verde e reciclagem'],
  // Física
  mecanica: ['Fundamentos da cinemática', 'Velocidade média', 'Movimento uniforme', 'Movimento uniformemente variado', 'Queda livre e lançamentos', 'Movimento circular', 'Gráficos do movimento'],
  dinamica: ['Leis de Newton', 'Peso, normal e tração', 'Atrito', 'Plano inclinado', 'Força centrípeta'],
  energia: ['Trabalho', 'Energia cinética', 'Energia potencial', 'Conservação de energia', 'Potência e rendimento'],
  'impulso-gravitacao': ['Impulso e quantidade de movimento', 'Colisões', 'Leis de Kepler', 'Gravitação universal'],
  hidrostatica: ['Densidade e pressão', 'Teorema de Stevin', 'Princípio de Pascal', 'Empuxo'],
  termologia: ['Temperatura e escalas', 'Dilatação térmica', 'Calor sensível e latente', 'Transmissão de calor', 'Gases', 'Termodinâmica e máquinas térmicas'],
  optica: ['Princípios da óptica', 'Reflexão e espelhos planos', 'Espelhos esféricos', 'Refração', 'Lentes', 'Olho humano e defeitos da visão'],
  ondulatoria: ['Características das ondas', 'Fenômenos ondulatórios', 'Som e acústica', 'Espectro eletromagnético'],
  eletricidade: ['Carga elétrica e eletrização', 'Campo e potencial elétrico', 'Corrente elétrica', 'Resistores e Lei de Ohm', 'Associação de resistores', 'Potência elétrica e consumo', 'Circuitos e instrumentos de medida'],
  magnetismo: ['Ímãs e campo magnético', 'Força magnética', 'Indução eletromagnética', 'Geradores, motores e transformadores'],
  // Matemática
  basica: ['Operações com números', 'Frações', 'Números decimais', 'Potências', 'Raízes', 'MMC e MDC', 'Notação científica', 'Expressões e equações simples'],
  proporcao: ['Razão', 'Proporção', 'Grandezas proporcionais', 'Regra de três simples', 'Regra de três composta', 'Porcentagem', 'Aumentos e descontos'],
  'escalas-medidas': ['Unidades de medida e conversões', 'Escalas em mapas e plantas', 'Área e volume no dia a dia', 'Velocidade, densidade e outras grandezas'],
  financeira: ['Juros simples', 'Juros compostos', 'Descontos e acréscimos sucessivos'],
  estatistica: ['Leitura de gráficos e tabelas', 'Média aritmética', 'Média ponderada', 'Moda e mediana', 'Desvio padrão'],
  'geometria-plana': ['Ângulos e retas', 'Triângulos', 'Teorema de Pitágoras', 'Semelhança de triângulos', 'Quadriláteros e polígonos', 'Áreas de figuras planas', 'Círculo e circunferência'],
  trigonometria: ['Razões trigonométricas no triângulo', 'Lei dos senos e cossenos', 'Ciclo trigonométrico', 'Funções seno e cosseno'],
  'geometria-espacial': ['Planificação e vistas', 'Prismas e cubos', 'Cilindros', 'Pirâmides', 'Cones', 'Esferas'],
  funcoes: ['Plano cartesiano', 'O que é uma função', 'Função do 1º grau', 'Equação do 2º grau', 'Função do 2º grau', 'Leitura de gráficos de funções'],
  'exp-log': ['Função exponencial', 'Equações exponenciais', 'Logaritmo e propriedades', 'Função logarítmica'],
  sequencias: ['Sequências e padrões', 'Progressão aritmética', 'Progressão geométrica'],
  probabilidade: ['Princípio fundamental da contagem', 'Permutação', 'Arranjo e combinação', 'Probabilidade simples', 'Probabilidade da união e condicional'],
  'geo-analitica': ['Ponto e distância', 'Equação da reta', 'Circunferência no plano'],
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
