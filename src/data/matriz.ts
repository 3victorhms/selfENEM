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

export const MATERIAS: Materia[] = [
  // ---------- Linguagens ----------
  {
    id: 'portugues', nome: 'Português e Interpretação', area: 'linguagens', topicos: [
      t('interpretacao', 'Interpretação de texto', 3, ['texto', 'autor', 'leitor', 'sentido', 'finalidade']),
      t('generos', 'Gêneros textuais', 3, ['gênero', 'crônica', 'reportagem', 'charge', 'tirinha', 'anúncio', 'propaganda']),
      t('funcoes-linguagem', 'Funções da linguagem', 2, ['função', 'metalinguística', 'conativa', 'fática', 'referencial', 'emotiva', 'poética']),
      t('variacao', 'Variação linguística', 3, ['variação', 'variedade', 'norma-padrão', 'regional', 'coloquial', 'dialeto']),
      t('gramatica', 'Gramática no texto', 2, ['coesão', 'conjunção', 'pronome', 'pontuação', 'concordância', 'verbo']),
      t('figuras', 'Figuras de linguagem', 2, ['metáfora', 'ironia', 'metonímia', 'hipérbole', 'antítese', 'figura']),
    ],
  },
  {
    id: 'literatura', nome: 'Literatura', area: 'linguagens', topicos: [
      t('escolas', 'Escolas literárias', 2, ['romantismo', 'realismo', 'modernismo', 'barroco', 'arcadismo', 'parnasianismo', 'simbolismo']),
      t('poesia', 'Poesia e análise de poemas', 2, ['poema', 'verso', 'estrofe', 'eu lírico', 'poeta']),
      t('lit-contemporanea', 'Literatura contemporânea e brasileira', 2, ['romance', 'conto', 'narrador', 'personagem']),
    ],
  },
  {
    id: 'artes-ef', nome: 'Artes, Educação Física e Tecnologia', area: 'linguagens', topicos: [
      t('artes', 'Artes visuais, música e vanguardas', 2, ['arte', 'artista', 'obra', 'pintura', 'música', 'vanguarda', 'escultura']),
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
      t('brasil-colonia', 'Brasil Colônia e escravidão', 3, ['colônia', 'colonial', 'escravidão', 'escravizados', 'engenho', 'jesuítas', 'quilombo']),
      t('brasil-imperio', 'Brasil Império', 2, ['império', 'imperador', 'dom pedro', 'regência', 'abolição']),
      t('brasil-republica', 'Brasil República e Era Vargas', 3, ['república', 'vargas', 'estado novo', 'coronelismo', 'oligarquia']),
      t('ditadura', 'Ditadura militar e redemocratização', 3, ['ditadura', 'militar', 'ai-5', 'golpe', 'redemocratização', 'constituição de 1988']),
      t('antiguidade', 'Antiguidade e Idade Média', 2, ['grécia', 'roma', 'medieval', 'feudal', 'idade média', 'atenas']),
      t('moderna', 'Idade Moderna e revoluções', 2, ['iluminismo', 'revolução francesa', 'revolução industrial', 'absolutismo', 'renascimento']),
      t('contemporanea', 'História contemporânea e guerras', 2, ['guerra mundial', 'guerra fria', 'nazismo', 'totalitarismo', 'imperialismo']),
    ],
  },
  {
    id: 'geografia', nome: 'Geografia', area: 'ciencias-humanas', topicos: [
      t('meio-ambiente', 'Meio ambiente e questões ambientais', 3, ['ambiental', 'desmatamento', 'aquecimento', 'poluição', 'sustentável', 'bioma']),
      t('urbanizacao', 'Urbanização e cidades', 3, ['urbano', 'urbanização', 'cidade', 'metrópole', 'favela', 'segregação']),
      t('agrario', 'Espaço agrário', 2, ['agrário', 'agronegócio', 'latifúndio', 'reforma agrária', 'campo', 'agrícola']),
      t('geopolitica', 'Globalização e geopolítica', 2, ['globalização', 'geopolítica', 'blocos econômicos', 'fronteira', 'território']),
      t('cartografia', 'Cartografia', 2, ['mapa', 'escala', 'projeção', 'coordenadas', 'fuso']),
      t('geo-fisica', 'Clima, relevo e hidrografia', 2, ['clima', 'relevo', 'rio', 'bacia', 'erosão', 'solo', 'chuva']),
      t('populacao', 'População e migração', 2, ['população', 'migração', 'demográfico', 'natalidade']),
    ],
  },
  {
    id: 'filo-socio', nome: 'Filosofia e Sociologia', area: 'ciencias-humanas', topicos: [
      t('filo-antiga', 'Filosofia antiga', 2, ['sócrates', 'platão', 'aristóteles', 'filósofo']),
      t('filo-moderna', 'Filosofia moderna e contemporânea', 3, ['descartes', 'kant', 'hobbes', 'locke', 'rousseau', 'nietzsche', 'maquiavel', 'ética']),
      t('sociologia', 'Sociologia clássica', 2, ['durkheim', 'weber', 'marx', 'sociedade', 'classe']),
      t('cidadania', 'Cidadania, movimentos sociais e direitos', 3, ['cidadania', 'direitos', 'movimento social', 'democracia', 'desigualdade', 'cultura']),
    ],
  },
  // ---------- Ciências da Natureza ----------
  {
    id: 'biologia', nome: 'Biologia', area: 'ciencias-natureza', topicos: [
      t('ecologia', 'Ecologia', 3, ['ecossistema', 'cadeia alimentar', 'população', 'ecológico', 'espécie', 'bioma', 'ambiente']),
      t('genetica', 'Genética e biotecnologia', 3, ['gene', 'dna', 'genético', 'alelo', 'cromossomo', 'mutação', 'transgênico']),
      t('fisiologia', 'Fisiologia humana e saúde', 3, ['sangue', 'hormônio', 'célula', 'órgão', 'doença', 'vírus', 'bactéria', 'vacina']),
      t('citologia', 'Citologia e bioquímica', 2, ['célula', 'membrana', 'mitocôndria', 'proteína', 'enzima']),
      t('evolucao', 'Evolução', 2, ['evolução', 'seleção natural', 'darwin', 'adaptação']),
      t('botanica-zoo', 'Botânica e zoologia', 1, ['planta', 'fotossíntese', 'animal', 'inseto', 'flor']),
    ],
  },
  {
    id: 'quimica', nome: 'Química', area: 'ciencias-natureza', topicos: [
      t('estequiometria', 'Estequiometria e cálculos químicos', 3, ['mol', 'massa molar', 'estequiometria', 'rendimento', 'concentração']),
      t('organica', 'Química orgânica', 3, ['orgânica', 'carbono', 'hidrocarboneto', 'função orgânica', 'polímero', 'isomeria']),
      t('solucoes', 'Soluções e propriedades coligativas', 2, ['solução', 'soluto', 'solvente', 'diluição']),
      t('eletroquimica', 'Eletroquímica', 2, ['pilha', 'eletrólise', 'oxidação', 'redução', 'corrosão']),
      t('termoquimica', 'Termoquímica, cinética e equilíbrio', 2, ['entalpia', 'equilíbrio', 'velocidade da reação', 'catalisador', 'ph']),
      t('quim-ambiental', 'Química ambiental e separação de misturas', 2, ['efeito estufa', 'chuva ácida', 'mistura', 'separação', 'destilação']),
    ],
  },
  {
    id: 'fisica', nome: 'Física', area: 'ciencias-natureza', topicos: [
      t('mecanica', 'Mecânica e cinemática', 3, ['velocidade', 'aceleração', 'força', 'movimento', 'newton', 'atrito']),
      t('energia', 'Energia, trabalho e potência', 3, ['energia', 'trabalho', 'potência', 'conservação']),
      t('eletricidade', 'Eletricidade e circuitos', 3, ['corrente', 'tensão', 'resistência', 'circuito', 'elétrica', 'watt']),
      t('ondulatoria', 'Ondas, som e óptica', 2, ['onda', 'frequência', 'som', 'luz', 'lente', 'espelho', 'refração']),
      t('termologia', 'Termologia', 2, ['calor', 'temperatura', 'térmica', 'dilatação']),
      t('hidrostatica', 'Hidrostática', 1, ['pressão', 'empuxo', 'densidade', 'fluido']),
    ],
  },
  // ---------- Matemática ----------
  {
    id: 'matematica', nome: 'Matemática', area: 'matematica', topicos: [
      t('basica', 'Matemática básica (razão, proporção, porcentagem)', 3, ['porcentagem', 'razão', 'proporção', 'regra de três', 'desconto', '%']),
      t('estatistica', 'Estatística e leitura de gráficos', 3, ['média', 'mediana', 'moda', 'gráfico', 'tabela', 'desvio']),
      t('probabilidade', 'Probabilidade e análise combinatória', 3, ['probabilidade', 'combinação', 'arranjo', 'permutação', 'sorteio']),
      t('geometria-plana', 'Geometria plana', 3, ['área', 'perímetro', 'triângulo', 'círculo', 'ângulo', 'quadrado']),
      t('geometria-espacial', 'Geometria espacial', 2, ['volume', 'cilindro', 'cubo', 'prisma', 'pirâmide', 'esfera', 'cone']),
      t('funcoes', 'Funções (1º e 2º grau, exponencial, log)', 2, ['função', 'gráfico da função', 'exponencial', 'logaritmo', 'parábola']),
      t('escalas-medidas', 'Escalas, grandezas e unidades', 2, ['escala', 'unidade', 'metro', 'litro', 'conversão']),
      t('financeira', 'Matemática financeira', 1, ['juros', 'taxa', 'investimento', 'parcela']),
      t('trigonometria', 'Trigonometria', 1, ['seno', 'cosseno', 'tangente', 'trigonométrica']),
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
  'interpretacao', 'generos', 'gramatica', 'basica', 'escalas-medidas', 'geometria-plana', 'estatistica',
  'cartografia', 'citologia', 'estequiometria', 'mecanica', 'brasil-colonia', 'filo-antiga',
])

export function cicloDoTopico(id: string, peso: number): CicloId {
  if (NIVELAMENTO.has(id)) return 'nivelamento'
  return peso === 3 ? 'ataque' : 'construcao'
}
