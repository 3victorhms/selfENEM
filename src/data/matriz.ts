// Matriz de estudo do selfENEM.
// Baseada nas 4 áreas e nos "objetos de conhecimento" da Matriz de Referência do ENEM (INEP).
// O "peso" (1 a 3) é uma estimativa de incidência nas provas recentes e serve só para priorizar a rotina.
// As "palavras" são usadas para ligar questões de provas anteriores aos tópicos.

export type AreaId = 'linguagens' | 'ciencias-humanas' | 'ciencias-natureza' | 'matematica'

export interface Topico {
  id: string
  nome: string
  peso: 1 | 2 | 3
  palavras: string[]
}

export interface Materia {
  id: string
  nome: string
  area: AreaId
  topicos: Topico[]
}

export interface Area {
  id: AreaId
  nome: string
  cor: string
  competencias: string[]
}

export const AREAS: Area[] = [
  {
    id: 'linguagens',
    nome: 'Linguagens, Códigos e suas Tecnologias',
    cor: 'var(--a-linguagens)',
    competencias: [
      'Aplicar tecnologias da comunicação e da informação',
      'Conhecer e usar línguas estrangeiras modernas',
      'Compreender e usar a linguagem corporal',
      'Compreender a arte como saber cultural e estético',
      'Analisar, interpretar e aplicar recursos expressivos das linguagens',
      'Compreender e usar os sistemas simbólicos das diferentes linguagens',
      'Confrontar opiniões e pontos de vista nas diferentes linguagens',
      'Compreender e usar a língua portuguesa como língua materna',
      'Entender os princípios das tecnologias da comunicação e da informação',
    ],
  },
  {
    id: 'ciencias-humanas',
    nome: 'Ciências Humanas e suas Tecnologias',
    cor: 'var(--a-humanas)',
    competencias: [
      'Compreender elementos culturais que constituem as identidades',
      'Compreender transformações dos espaços geográficos',
      'Compreender a produção e o papel histórico das instituições sociais, políticas e econômicas',
      'Entender as transformações técnicas e tecnológicas e seu impacto',
      'Utilizar conhecimentos históricos para compreender a cidadania e a democracia',
      'Compreender a sociedade e a natureza, reconhecendo suas interações',
    ],
  },
  {
    id: 'ciencias-natureza',
    nome: 'Ciências da Natureza e suas Tecnologias',
    cor: 'var(--a-natureza)',
    competencias: [
      'Compreender as ciências naturais e as tecnologias a elas associadas',
      'Identificar a presença e aplicar as tecnologias associadas às ciências naturais',
      'Associar intervenções que resultam em degradação ou conservação ambiental',
      'Compreender interações entre organismos e ambiente',
      'Entender métodos e procedimentos próprios das ciências naturais',
      'Apropriar-se de conhecimentos da física',
      'Apropriar-se de conhecimentos da química',
      'Apropriar-se de conhecimentos da biologia',
    ],
  },
  {
    id: 'matematica',
    nome: 'Matemática e suas Tecnologias',
    cor: 'var(--a-matematica)',
    competencias: [
      'Construir significados para os números naturais, inteiros, racionais e reais',
      'Utilizar o conhecimento geométrico para ler e representar a realidade',
      'Construir noções de grandezas e medidas',
      'Construir noções de variação de grandezas',
      'Modelar e resolver problemas com representações algébricas',
      'Interpretar informações de natureza científica e social em gráficos e tabelas',
      'Compreender o caráter aleatório de fenômenos (estatística e probabilidade)',
    ],
  },
]

const t = (id: string, nome: string, peso: 1 | 2 | 3, palavras: string[]): Topico => ({ id, nome, peso, palavras })

// A ordem dos tópicos dentro de cada matéria é a ordem de estudo: do básico ao avançado e,
// em História e Filosofia, em ordem cronológica. A rotina segue essa ordem.
export const MATERIAS: Materia[] = [
  // ---------- Linguagens ----------
  {
    id: 'portugues', nome: 'Português e Interpretação', area: 'linguagens', topicos: [
      t('interpretacao', 'Interpretação de texto', 3, ['texto', 'autor', 'leitor', 'sentido', 'finalidade']),
      t('generos', 'Gêneros e tipos textuais', 3, ['gênero', 'crônica', 'reportagem', 'charge', 'tirinha', 'anúncio', 'propaganda']),
      t('funcoes-linguagem', 'Funções da linguagem', 2, ['função', 'metalinguística', 'conativa', 'fática', 'referencial', 'emotiva', 'poética']),
      t('variacao', 'Variação linguística', 3, ['variação', 'variedade', 'norma-padrão', 'regional', 'coloquial', 'dialeto']),
      t('gramatica', 'Gramática no texto', 2, ['coesão', 'conjunção', 'pronome', 'pontuação', 'concordância', 'verbo']),
      t('figuras', 'Figuras de linguagem', 2, ['metáfora', 'ironia', 'metonímia', 'hipérbole', 'antítese', 'figura']),
      t('argumentacao', 'Argumentação e textos persuasivos', 3, ['argumento', 'tese', 'persuadir', 'opinião', 'convencer']),
    ],
  },
  {
    id: 'literatura', nome: 'Literatura', area: 'linguagens', topicos: [
      t('poesia', 'Como analisar poemas e narrativas', 2, ['poema', 'verso', 'estrofe', 'eu lírico', 'poeta', 'narrador']),
      t('escolas', 'Das origens ao Arcadismo', 1, ['barroco', 'arcadismo', 'quinhentismo', 'jesuíta', 'gregório de matos']),
      t('romantismo', 'Romantismo', 2, ['romantismo', 'romântico', 'indianismo', 'alencar', 'gonçalves dias', 'castro alves']),
      t('realismo', 'Realismo, Naturalismo, Parnasianismo e Simbolismo', 2, ['realismo', 'machado de assis', 'naturalismo', 'parnasianismo', 'simbolismo']),
      t('modernismo', 'Pré-Modernismo e Modernismo', 3, ['modernismo', 'semana de 22', 'antropofagia', 'drummond', 'oswald', 'mário de andrade', 'graciliano']),
      t('lit-contemporanea', 'Literatura contemporânea e brasileira', 2, ['romance', 'conto', 'contemporâneo', 'clarice', 'guimarães rosa']),
    ],
  },
  {
    id: 'artes-ef', nome: 'Artes, Educação Física e Tecnologia', area: 'linguagens', topicos: [
      t('artes', 'História da arte', 2, ['arte', 'artista', 'obra', 'pintura', 'vanguarda', 'escultura']),
      t('arte-brasileira', 'Arte brasileira, música e arte contemporânea', 2, ['música', 'samba', 'arte popular', 'instalação', 'performance', 'grafite']),
      t('ed-fisica', 'Práticas corporais e esporte', 1, ['corpo', 'esporte', 'dança', 'atividade física', 'jogo']),
      t('tic', 'Tecnologias da informação e comunicação', 2, ['internet', 'digital', 'rede social', 'tecnologia', 'mídia']),
    ],
  },
  {
    id: 'lingua-estrangeira', nome: 'Inglês / Espanhol', area: 'linguagens', topicos: [
      t('le-interpretacao', 'Interpretação em língua estrangeira', 3, ['the', 'and', 'el', 'los', 'una']),
    ],
  },
  // ---------- Ciências Humanas ----------
  {
    id: 'historia', nome: 'História', area: 'ciencias-humanas', topicos: [
      t('hist-intro', 'Introdução à História e primeiras civilizações', 1, ['fonte histórica', 'pré-história', 'mesopotâmia', 'egito', 'neolítico']),
      t('antiguidade', 'Antiguidade clássica: Grécia e Roma', 2, ['grécia', 'roma', 'atenas', 'esparta', 'república romana', 'democracia ateniense']),
      t('medieval', 'Idade Média', 2, ['medieval', 'feudal', 'idade média', 'senhor feudal', 'cruzadas', 'igreja católica']),
      t('moderna', 'Idade Moderna', 2, ['renascimento', 'reforma protestante', 'absolutismo', 'mercantilismo', 'navegações']),
      t('brasil-colonia', 'Brasil Colônia', 3, ['colônia', 'colonial', 'escravidão', 'escravizados', 'engenho', 'jesuítas', 'quilombo', 'indígenas']),
      t('revolucoes', 'Era das revoluções', 2, ['iluminismo', 'revolução francesa', 'revolução industrial', 'independência', 'napoleão']),
      t('brasil-imperio', 'Brasil Império', 2, ['império', 'imperador', 'dom pedro', 'regência', 'abolição', 'café']),
      t('seculo-xix', 'Século XIX e imperialismo', 2, ['liberalismo', 'socialismo', 'nacionalismo', 'imperialismo', 'neocolonialismo', 'partilha da áfrica']),
      t('brasil-republica', 'Primeira República e Era Vargas', 3, ['república', 'vargas', 'estado novo', 'coronelismo', 'oligarquia', 'canudos', 'tenentismo']),
      t('contemporanea', 'Guerras mundiais e totalitarismos', 2, ['guerra mundial', 'nazismo', 'fascismo', 'totalitarismo', 'revolução russa', 'crise de 1929']),
      t('guerra-fria', 'Guerra Fria e mundo atual', 2, ['guerra fria', 'descolonização', 'socialismo', 'muro de berlim', 'globalização']),
      t('brasil-1946', 'República de 1946 a 1964', 2, ['populismo', 'juscelino', 'jango', 'jânio', 'desenvolvimentismo']),
      t('ditadura', 'Ditadura militar e redemocratização', 3, ['ditadura', 'militar', 'ai-5', 'golpe', 'redemocratização', 'constituição de 1988']),
      t('nova-republica', 'Nova República e Brasil atual', 2, ['nova república', 'plano real', 'impeachment', 'collor', 'constituição cidadã']),
    ],
  },
  {
    id: 'geografia', nome: 'Geografia', area: 'ciencias-humanas', topicos: [
      t('cartografia', 'Cartografia', 2, ['mapa', 'escala', 'projeção', 'coordenadas', 'fuso']),
      t('geo-fisica', 'Estrutura da Terra, relevo e solos', 2, ['relevo', 'erosão', 'solo', 'placas tectônicas', 'rocha']),
      t('clima', 'Clima e fenômenos atmosféricos', 2, ['clima', 'chuva', 'temperatura', 'massa de ar', 'el niño']),
      t('hidro-biomas', 'Hidrografia, vegetação e domínios', 2, ['rio', 'bacia', 'bioma', 'cerrado', 'amazônia', 'caatinga', 'vegetação']),
      t('meio-ambiente', 'Meio ambiente e questões ambientais', 3, ['ambiental', 'desmatamento', 'aquecimento', 'poluição', 'sustentável']),
      t('populacao', 'População e migração', 2, ['população', 'migração', 'demográfico', 'natalidade']),
      t('urbanizacao', 'Urbanização e cidades', 3, ['urbano', 'urbanização', 'cidade', 'metrópole', 'favela', 'segregação']),
      t('industria-energia', 'Indústria, energia e transportes', 2, ['indústria', 'industrialização', 'energia', 'petróleo', 'hidrelétrica', 'transporte']),
      t('agrario', 'Espaço agrário', 2, ['agrário', 'agronegócio', 'latifúndio', 'reforma agrária', 'campo', 'agrícola']),
      t('geopolitica', 'Globalização e geopolítica', 2, ['globalização', 'geopolítica', 'blocos econômicos', 'fronteira', 'território']),
    ],
  },
  {
    id: 'filo-socio', nome: 'Filosofia e Sociologia', area: 'ciencias-humanas', topicos: [
      t('filo-antiga', 'Filosofia antiga', 2, ['sócrates', 'platão', 'aristóteles', 'filósofo', 'pré-socráticos']),
      t('filo-medieval', 'Filosofia medieval', 1, ['agostinho', 'tomás de aquino', 'escolástica', 'fé e razão']),
      t('filo-moderna', 'Filosofia moderna', 3, ['descartes', 'kant', 'hobbes', 'locke', 'rousseau', 'maquiavel', 'empirismo']),
      t('filo-contemporanea', 'Filosofia contemporânea', 3, ['nietzsche', 'sartre', 'arendt', 'foucault', 'frankfurt', 'marx', 'ética']),
      t('sociologia', 'Sociologia clássica', 2, ['durkheim', 'weber', 'marx', 'sociedade', 'classe']),
      t('socio-brasil', 'Cultura, trabalho e sociedade brasileira', 2, ['cultura', 'indústria cultural', 'identidade', 'trabalho', 'gilberto freyre']),
      t('cidadania', 'Cidadania, movimentos sociais e direitos', 3, ['cidadania', 'direitos', 'movimento social', 'democracia', 'desigualdade']),
    ],
  },
  // ---------- Ciências da Natureza ----------
  {
    id: 'biologia', nome: 'Biologia', area: 'ciencias-natureza', topicos: [
      t('bioquimica', 'Bioquímica', 2, ['proteína', 'enzima', 'carboidrato', 'lipídio', 'vitamina', 'sais minerais']),
      t('citologia', 'Citologia', 2, ['célula', 'membrana', 'mitocôndria', 'organela', 'núcleo']),
      t('metabolismo', 'Metabolismo energético e divisão celular', 2, ['fotossíntese', 'respiração celular', 'fermentação', 'mitose', 'meiose']),
      t('genetica', 'Genética e biotecnologia', 3, ['gene', 'dna', 'genético', 'alelo', 'cromossomo', 'mutação', 'transgênico']),
      t('evolucao', 'Evolução', 2, ['evolução', 'seleção natural', 'darwin', 'adaptação']),
      t('microbiologia', 'Vírus, bactérias, protozoários e fungos', 3, ['vírus', 'bactéria', 'protozoário', 'fungo', 'parasita', 'vacina', 'doença']),
      t('botanica-zoo', 'Botânica e zoologia', 1, ['planta', 'animal', 'inseto', 'flor', 'vertebrado']),
      t('fisiologia', 'Fisiologia humana e saúde', 3, ['sangue', 'hormônio', 'órgão', 'sistema nervoso', 'digestão', 'imunológico']),
      t('ecologia', 'Ecologia', 3, ['ecossistema', 'cadeia alimentar', 'ecológico', 'espécie', 'bioma', 'ambiente']),
    ],
  },
  {
    id: 'quimica', nome: 'Química', area: 'ciencias-natureza', topicos: [
      t('quim-ambiental', 'Matéria, misturas e separação', 2, ['mistura', 'separação', 'destilação', 'filtração', 'estado físico']),
      t('atomistica', 'Atomística e tabela periódica', 2, ['átomo', 'modelo atômico', 'elétron', 'tabela periódica', 'isótopo']),
      t('ligacoes', 'Ligações químicas e forças intermoleculares', 2, ['ligação', 'iônica', 'covalente', 'polaridade', 'intermolecular']),
      t('inorganica', 'Funções inorgânicas e reações', 2, ['ácido', 'base', 'sal', 'óxido', 'neutralização']),
      t('estequiometria', 'Estequiometria e cálculos químicos', 3, ['mol', 'massa molar', 'estequiometria', 'rendimento']),
      t('solucoes', 'Soluções e propriedades coligativas', 2, ['solução', 'soluto', 'solvente', 'diluição', 'concentração']),
      t('termoquimica', 'Termoquímica e cinética', 2, ['entalpia', 'exotérmica', 'endotérmica', 'velocidade da reação', 'catalisador']),
      t('equilibrio', 'Equilíbrio químico e pH', 2, ['equilíbrio', 'ph', 'le chatelier', 'tampão', 'constante']),
      t('eletroquimica', 'Eletroquímica', 2, ['pilha', 'eletrólise', 'oxidação', 'redução', 'corrosão']),
      t('radioatividade', 'Radioatividade', 1, ['radioativo', 'meia-vida', 'fissão', 'nuclear', 'radiação']),
      t('organica', 'Química orgânica', 3, ['orgânica', 'carbono', 'hidrocarboneto', 'função orgânica', 'polímero', 'isomeria']),
      t('quim-meio', 'Química ambiental e cotidiano', 2, ['efeito estufa', 'chuva ácida', 'tratamento de água', 'reciclagem', 'biocombustível']),
    ],
  },
  {
    id: 'fisica', nome: 'Física', area: 'ciencias-natureza', topicos: [
      t('mecanica', 'Cinemática', 3, ['velocidade', 'aceleração', 'movimento', 'trajetória', 'queda livre']),
      t('dinamica', 'Dinâmica e leis de Newton', 3, ['força', 'newton', 'atrito', 'peso', 'tração']),
      t('energia', 'Energia, trabalho e potência', 3, ['energia', 'trabalho', 'potência', 'conservação']),
      t('impulso-gravitacao', 'Impulso, quantidade de movimento e gravitação', 1, ['impulso', 'quantidade de movimento', 'colisão', 'gravitação', 'kepler']),
      t('hidrostatica', 'Hidrostática', 1, ['pressão', 'empuxo', 'densidade', 'fluido']),
      t('termologia', 'Termologia', 2, ['calor', 'temperatura', 'térmica', 'dilatação']),
      t('optica', 'Óptica', 2, ['luz', 'lente', 'espelho', 'refração', 'reflexão']),
      t('ondulatoria', 'Ondas e som', 2, ['onda', 'frequência', 'som', 'comprimento de onda', 'eletromagnética']),
      t('eletricidade', 'Eletricidade e circuitos', 3, ['corrente', 'tensão', 'resistência', 'circuito', 'elétrica', 'watt']),
      t('magnetismo', 'Magnetismo e indução', 2, ['ímã', 'campo magnético', 'indução', 'gerador', 'motor elétrico']),
    ],
  },
  // ---------- Matemática ----------
  {
    id: 'matematica', nome: 'Matemática', area: 'matematica', topicos: [
      t('basica', 'Matemática básica', 3, ['fração', 'potência', 'raiz', 'mmc', 'decimal']),
      t('proporcao', 'Razão, proporção e porcentagem', 3, ['porcentagem', 'razão', 'proporção', 'regra de três', 'desconto', '%']),
      t('escalas-medidas', 'Escalas, grandezas e unidades', 2, ['escala', 'unidade', 'metro', 'litro', 'conversão']),
      t('financeira', 'Matemática financeira', 1, ['juros', 'taxa', 'investimento', 'parcela']),
      t('estatistica', 'Estatística e leitura de gráficos', 3, ['média', 'mediana', 'moda', 'gráfico', 'tabela', 'desvio']),
      t('geometria-plana', 'Geometria plana', 3, ['área', 'perímetro', 'triângulo', 'círculo', 'ângulo', 'quadrado']),
      t('trigonometria', 'Trigonometria', 1, ['seno', 'cosseno', 'tangente', 'trigonométrica']),
      t('geometria-espacial', 'Geometria espacial', 2, ['volume', 'cilindro', 'cubo', 'prisma', 'pirâmide', 'esfera', 'cone']),
      t('funcoes', 'Funções do 1º e 2º grau', 2, ['função', 'gráfico da função', 'parábola', 'reta', 'equação']),
      t('exp-log', 'Exponencial e logaritmo', 2, ['exponencial', 'logaritmo', 'crescimento']),
      t('sequencias', 'Sequências: PA e PG', 1, ['progressão', 'sequência', 'aritmética', 'geométrica']),
      t('probabilidade', 'Análise combinatória e probabilidade', 3, ['probabilidade', 'combinação', 'arranjo', 'permutação', 'sorteio']),
      t('geo-analitica', 'Geometria analítica', 1, ['plano cartesiano', 'distância entre pontos', 'equação da reta']),
    ],
  },
]

export const TODOS_TOPICOS = MATERIAS.flatMap((m) => m.topicos.map((tp) => ({ ...tp, materia: m })))

export function areaDe(id: AreaId): Area {
  return AREAS.find((a) => a.id === id)!
}

// ---------- Ciclos de estudo ----------
// Outra forma de navegar: em vez de "por matéria", por objetivo de aprendizado.
export type CicloId = 'nivelamento' | 'construcao' | 'ataque'

export interface Ciclo {
  id: CicloId
  nome: string
  objetivo: string
  cor: string
}

export const CICLOS: Ciclo[] = [
  { id: 'nivelamento', nome: 'Nivelamento', objetivo: 'Recuperar a base que todas as outras matérias usam: leitura, contas, gráficos e conceitos de partida.', cor: 'var(--c-nivelamento)' },
  { id: 'construcao', nome: 'Construção', objetivo: 'Aprender a teoria dos temas que mais caem, sempre com videoaula seguida de exercícios.', cor: 'var(--c-construcao)' },
  { id: 'ataque', nome: 'Ataque', objetivo: 'Treinar no formato da prova: muitas questões, simulados cronometrados e revisão dos erros.', cor: 'var(--c-ataque)' },
]

/** Tópicos de base, estudados primeiro no Nivelamento. */
export const NIVELAMENTO = new Set([
  'interpretacao', 'generos', 'gramatica', 'poesia', 'basica', 'proporcao', 'escalas-medidas', 'estatistica',
  'cartografia', 'hist-intro', 'antiguidade', 'filo-antiga', 'bioquimica', 'citologia', 'quim-ambiental', 'atomistica', 'mecanica',
])

export function cicloDoTopico(id: string, peso: number): CicloId {
  if (NIVELAMENTO.has(id)) return 'nivelamento'
  return peso === 3 ? 'ataque' : 'construcao'
}
