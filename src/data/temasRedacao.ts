// Temas para treinar a redação do ENEM 2027. São propostas no formato do ENEM
// (um problema social brasileiro para discutir e propor intervenção), escritas para o selfENEM.

export interface TemaRedacao {
  id: string
  titulo: string
  eixo: string
  contexto: string // pequeno texto de apoio, no lugar da coletânea
  jaCaiu?: number // ano em que foi tema oficial do ENEM
}

const T = (eixo: string, titulo: string, contexto: string, jaCaiu?: number): TemaRedacao => ({
  id: titulo.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60),
  titulo, eixo, contexto, jaCaiu,
})

export const TEMAS: TemaRedacao[] = [
  // Tecnologia
  T('Tecnologia', 'Desafios para o uso ético da inteligência artificial no Brasil', 'Ferramentas de IA já escrevem textos, criam imagens e tomam decisões em bancos e empresas. Ao mesmo tempo, crescem casos de vídeos falsos, vieses contra grupos sociais e dúvidas sobre direitos autorais e empregos.'),
  T('Tecnologia', 'Os impactos do uso excessivo de telas na saúde de crianças e adolescentes', 'Pesquisas associam o tempo prolongado em celulares e redes sociais a ansiedade, sono ruim e queda no rendimento escolar. Em 2025, o Brasil passou a restringir o uso de celulares nas escolas.'),
  T('Tecnologia', 'Caminhos para combater a desinformação nas redes sociais', 'Notícias falsas se espalham mais rápido que as verdadeiras e já influenciaram eleições, campanhas de vacinação e a reação a desastres. A checagem de fatos e a educação midiática ainda alcançam pouca gente.'),
  T('Tecnologia', 'Exclusão digital e acesso à educação no Brasil', 'Milhões de brasileiros não têm internet de qualidade em casa ou dependem de um único celular para toda a família. A falta de acesso pesa no estudo, na busca por emprego e no uso de serviços públicos.'),
  T('Tecnologia', 'Os desafios da proteção de dados pessoais na era digital', 'Aplicativos coletam localização, hábitos e dados bancários. Vazamentos expõem milhões de pessoas, e muita gente aceita termos de uso sem saber o que está liberando.'),
  T('Tecnologia', 'Apostas online e o endividamento das famílias brasileiras', 'As plataformas de apostas esportivas cresceram rapidamente com publicidade intensa. Pesquisas mostram famílias gastando parte da renda e jovens desenvolvendo dependência.'),
  T('Tecnologia', 'Manipulação do comportamento do usuário pelo controle de dados na internet', 'Algoritmos escolhem o que cada pessoa vê, a partir dos dados que ela gera ao navegar.', 2018),
  T('Tecnologia', 'Os efeitos da cultura do cancelamento nas redes sociais', 'Linchamentos virtuais atingem famosos e anônimos, muitas vezes sem direito de defesa, e podem causar danos à saúde mental e à carreira.'),
  // Saúde
  T('Saúde', 'Caminhos para a valorização da saúde mental dos jovens brasileiros', 'Casos de ansiedade e depressão entre jovens cresceram na última década. Falta atendimento psicológico gratuito e ainda há preconceito em buscar ajuda.'),
  T('Saúde', 'O estigma associado às doenças mentais na sociedade brasileira', 'O preconceito afasta as pessoas do tratamento e da convivência social.', 2020),
  T('Saúde', 'Desafios para ampliar a cobertura vacinal no Brasil', 'O país, referência mundial em vacinação, viu as taxas caírem e doenças como o sarampo voltarem. Desinformação e dificuldade de acesso estão entre as causas.'),
  T('Saúde', 'Obesidade infantil e alimentação ultraprocessada no Brasil', 'O consumo de ultraprocessados cresce entre as crianças, junto com casos de obesidade e diabetes. Propaganda e preço influenciam as escolhas das famílias.'),
  T('Saúde', 'Os desafios do acesso à saúde nas regiões mais pobres do país', 'Filas, falta de médicos e longas distâncias dificultam o atendimento no interior e nas periferias, mesmo com o SUS garantindo saúde como direito universal.'),
  T('Saúde', 'Uso de anabolizantes e a busca por padrões de corpo entre jovens', 'Redes sociais divulgam corpos irreais e o uso de substâncias sem acompanhamento médico, com riscos ao coração, ao fígado e à saúde mental.'),
  T('Saúde', 'A dengue e os desafios do saneamento básico no Brasil', 'Epidemias de dengue batem recordes. Quase metade da população não tem coleta de esgoto, e o acúmulo de água parada favorece o mosquito.'),
  // Educação
  T('Educação', 'Caminhos para combater a evasão escolar no ensino médio', 'Muitos jovens deixam a escola para trabalhar ou por desânimo com o ensino. A evasão é maior entre os mais pobres e afeta o futuro profissional.'),
  T('Educação', 'Desafios para a valorização dos professores no Brasil', 'Baixos salários, salas cheias e violência afastam jovens da carreira docente, e faltam professores em várias disciplinas.'),
  T('Educação', 'Desafios para a formação educacional de surdos no Brasil', 'A falta de escolas bilíngues e de intérpretes de Libras limita o acesso dos surdos à educação.', 2017),
  T('Educação', 'O combate ao analfabetismo funcional no Brasil', 'Muitos brasileiros sabem ler palavras, mas não conseguem entender textos simples, como uma bula ou um contrato, o que limita a cidadania e o emprego.'),
  T('Educação', 'A importância da educação financeira nas escolas', 'O endividamento atinge a maioria das famílias, e poucos jovens aprendem a planejar gastos, poupar e entender juros.'),
  T('Educação', 'Desafios para a inclusão de estudantes com deficiência nas escolas', 'A matrícula de alunos com deficiência cresceu, mas faltam acessibilidade, materiais adaptados e profissionais de apoio.'),
  T('Educação', 'Violência nas escolas e caminhos para uma cultura de paz', 'Ataques e casos de bullying preocupam famílias e professores. Especialistas defendem mais acolhimento, escuta e presença de psicólogos.'),
  // Sociedade e cidadania
  T('Cidadania', 'Invisibilidade e registro civil: garantia de acesso à cidadania no Brasil', 'Sem certidão de nascimento, a pessoa não acessa direitos básicos.', 2021),
  T('Cidadania', 'Desafios para o enfrentamento da invisibilidade do trabalho de cuidado realizado pela mulher no Brasil', 'Cuidar da casa, dos filhos e dos idosos é trabalho, mas raramente é reconhecido.', 2023),
  T('Cidadania', 'Desafios para a valorização da herança africana no Brasil', 'A contribuição africana está na língua, na culinária e na cultura, mas ainda é pouco reconhecida.', 2024),
  T('Cidadania', 'Desafios para a valorização de comunidades e povos tradicionais no Brasil', 'Quilombolas, ribeirinhos e outros povos enfrentam ameaças ao território e ao modo de vida.', 2022),
  T('Cidadania', 'Os desafios do envelhecimento da população brasileira', 'O Brasil envelhece rapidamente. Previdência, cuidado com idosos, acessibilidade e combate ao etarismo viram questões urgentes.'),
  T('Cidadania', 'Caminhos para combater o racismo estrutural no Brasil', 'Negros são maioria entre os mais pobres, os desempregados e as vítimas de violência, mesmo sendo a maior parte da população.'),
  T('Cidadania', 'A persistência da violência contra a mulher no Brasil', 'Mesmo com a Lei Maria da Penha, os casos de feminicídio e violência doméstica seguem altos. Muitas vítimas não denunciam por medo ou dependência financeira.'),
  T('Cidadania', 'Desafios para a garantia dos direitos da população em situação de rua', 'O número de pessoas vivendo nas ruas cresceu muito nos últimos anos. Faltam moradia, emprego e atendimento em saúde.'),
  T('Cidadania', 'Os desafios da acessibilidade para pessoas com deficiência nas cidades', 'Calçadas quebradas, transporte sem adaptação e falta de informação em Libras e braile impedem a circulação de milhões de brasileiros.'),
  T('Cidadania', 'O combate à intolerância religiosa no Brasil', 'Ataques a terreiros e templos e ofensas a fiéis, principalmente de religiões de matriz africana, crescem no país, que é laico pela Constituição.'),
  T('Cidadania', 'A situação dos refugiados e imigrantes no Brasil', 'O país recebe venezuelanos, haitianos, afegãos e outros povos. Muitos enfrentam xenofobia, dificuldade com a língua e trabalho informal.'),
  T('Cidadania', 'Os desafios do sistema prisional brasileiro', 'O Brasil tem uma das maiores populações carcerárias do mundo, com presídios superlotados e altas taxas de reincidência.'),
  T('Cidadania', 'Trabalho infantil no Brasil e seus impactos', 'Milhares de crianças trabalham em lavouras, no comércio e em casa, prejudicando os estudos e a saúde.'),
  // Trabalho e economia
  T('Trabalho', 'A precarização do trabalho por aplicativos no Brasil', 'Entregadores e motoristas de aplicativo trabalham longas jornadas sem direitos trabalhistas, e o debate sobre regulamentação segue aberto.'),
  T('Trabalho', 'Desafios para a inserção dos jovens no mercado de trabalho', 'O desemprego entre jovens é o dobro da média. Falta experiência, qualificação e oportunidades no primeiro emprego.'),
  T('Trabalho', 'A insegurança alimentar no Brasil', 'Milhões de pessoas não têm acesso regular a comida suficiente, enquanto toneladas de alimentos são desperdiçadas todos os dias.'),
  T('Trabalho', 'O superendividamento das famílias brasileiras', 'Cartão de crédito, empréstimos e compras parceladas comprometem a renda de muitas famílias, que passam a viver para pagar dívidas.'),
  T('Trabalho', 'Trabalho análogo à escravidão no Brasil contemporâneo', 'Resgates de trabalhadores em condições degradantes ainda acontecem em fazendas, confecções e na construção civil.'),
  // Meio ambiente
  T('Meio ambiente', 'Os desafios das mudanças climáticas no Brasil', 'Enchentes no Sul, secas na Amazônia e ondas de calor mostram que os eventos extremos já fazem parte da vida dos brasileiros.'),
  T('Meio ambiente', 'Caminhos para combater o desmatamento na Amazônia', 'A floresta perde área para o garimpo, a pecuária e a grilagem, com efeitos sobre o clima, as chuvas e os povos indígenas.'),
  T('Meio ambiente', 'O desafio do lixo e da reciclagem nas cidades brasileiras', 'O Brasil recicla uma parte pequena do lixo que produz, e muitos lixões ainda funcionam. Catadores fazem grande parte do trabalho sem reconhecimento.'),
  T('Meio ambiente', 'A crise hídrica e o uso consciente da água no Brasil', 'Mesmo com grandes rios, o país sofre com falta de água em várias regiões, por desperdício, poluição e mudanças no clima.'),
  T('Meio ambiente', 'Os desafios para a proteção dos animais no Brasil', 'Abandono, maus-tratos e tráfico de animais silvestres seguem comuns, apesar das leis de proteção.'),
  T('Meio ambiente', 'Racismo ambiental e as populações mais vulneráveis', 'Enchentes, deslizamentos e falta de saneamento atingem mais as periferias e as populações negras e indígenas.'),
  // Cultura e mídia
  T('Cultura', 'Democratização do acesso ao cinema no Brasil', 'A maioria dos municípios não tem sala de cinema, e o ingresso pesa no bolso.', 2019),
  T('Cultura', 'Caminhos para incentivar a leitura no Brasil', 'O brasileiro lê poucos livros por ano, e o número de leitores caiu. Bibliotecas fecham e livros ainda são caros.'),
  T('Cultura', 'A valorização da cultura popular e das festas tradicionais', 'Festas juninas, maracatu, congada e outras manifestações mantêm a identidade de comunidades, mas dependem de apoio para sobreviver.'),
  T('Cultura', 'A influência dos padrões de beleza das redes sociais na autoestima', 'Filtros e corpos editados criam padrões impossíveis, e cresce o número de jovens insatisfeitos com a própria aparência.'),
  T('Cultura', 'O papel do esporte na inclusão social de crianças e jovens', 'Projetos esportivos em comunidades afastam jovens da violência e geram oportunidades, mas faltam espaços e investimento.'),
  T('Cultura', 'A preservação das línguas indígenas no Brasil', 'Das centenas de línguas faladas no país, muitas correm risco de desaparecer junto com os mais velhos de cada povo.'),
  // Cidades e mobilidade
  T('Cidades', 'Os desafios da mobilidade urbana nas grandes cidades', 'Trânsito, ônibus lotados e longas viagens tomam horas do dia de quem mora longe do trabalho.'),
  T('Cidades', 'O déficit habitacional e o direito à moradia no Brasil', 'Milhões de famílias vivem em moradias precárias ou pagam aluguéis que comprometem a renda, enquanto há muitos imóveis vazios.'),
  T('Cidades', 'Violência no trânsito e a segurança viária no Brasil', 'Dezenas de milhares de pessoas morrem por ano no trânsito, principalmente motociclistas e pedestres.'),
  T('Cidades', 'Os desafios da segurança pública nas periferias brasileiras', 'Moradores de periferias convivem com o crime organizado e com operações policiais violentas, e os jovens negros são as maiores vítimas.'),
  // Política e participação
  T('Participação', 'A participação dos jovens na política brasileira', 'Muitos jovens não tiram o título de eleitor aos 16 anos e se sentem distantes da política, embora sejam afetados pelas decisões públicas.'),
  T('Participação', 'O voluntariado e a construção de uma sociedade solidária', 'Ações voluntárias ajudaram em tragédias como as enchentes no Sul, mas o hábito de doar tempo ainda é pouco comum no país.'),
  T('Participação', 'Os desafios do combate à corrupção no Brasil', 'Desvios de dinheiro público tiram recursos da saúde e da educação e aumentam a desconfiança nas instituições.'),
]

export const EIXOS = [...new Set(TEMAS.map((t) => t.eixo))]

export const COMPETENCIAS = [
  'Domínio da norma-padrão da língua escrita.',
  'Compreender a proposta e desenvolver o tema dentro do texto dissertativo-argumentativo.',
  'Selecionar e organizar informações e argumentos em defesa de um ponto de vista.',
  'Usar bem os mecanismos de coesão (conectivos, retomadas).',
  'Elaborar uma proposta de intervenção detalhada (agente, ação, meio, finalidade e detalhamento), respeitando os direitos humanos.',
]
