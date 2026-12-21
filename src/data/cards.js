/**
 * Catálogo das 23 cartas ilustradas do baralho "Aprendendo com o Pai Benedito".
 * Os textos são educativos e respeitosos; sinta-se à vontade para personalizá-los.
 */
export const DIFFICULTIES = {
  facil: {
    id: "facil",
    label: "Fácil",
    pairs: 6,
    totalCards: 12,
    parTimeSec: 6 * 12,
  },
  medio: {
    id: "medio",
    label: "Médio",
    pairs: 12,
    totalCards: 24,
    parTimeSec: 12 * 12,
  },
  dificil: {
    id: "dificil",
    label: "Difícil",
    pairs: 23,
    totalCards: 46,
    parTimeSec: 23 * 12,
  },
};

export const CARDS = [
  {
    id: "oxala",
    name: "Oxalá",
    line: "Orixá",
    greeting: "Êpa Babá!",
    description:
      "Orixá da paz, da fé e da criação, associado à luz branca e à serenidade. Na Umbanda, simboliza a harmonia suprema e o equilíbrio espiritual que acolhe todos os filhos.",
    image: "/assets/cards/oxala.webp",
  },
  {
    id: "iemanja",
    name: "Iemanjá",
    line: "Orixá",
    greeting: "Odoyá!",
    description:
      "Rainha das águas salgadas e mãe geradora da vida. Representa o acolhimento maternal, a serenidade emocional e a proteção das famílias e da criatividade.",
    image: "/assets/cards/iemanja.webp",
  },
  {
    id: "ogum",
    name: "Ogum",
    line: "Orixá",
    greeting: "Ogunhê! Patacori Ogum!",
    description:
      "Orixá da lei, da coragem e da abertura de caminhos. Com sua espada e firmeza, inspira determinação para vencer obstáculos e agir com retidão.",
    image: "/assets/cards/ogum.webp",
  },
  {
    id: "xango",
    name: "Xangô",
    line: "Orixá",
    greeting: "Kaô Kabecilê!",
    description:
      "Orixá da justiça, do equilíbrio e da sabedoria ancestral. Ligado às pedreiras e ao trovão, atua trazendo discernimento, verdade e senso justo nas decisões.",
    image: "/assets/cards/xango.webp",
  },
  {
    id: "iansa_oya",
    name: "Iansã (Oyá)",
    line: "Orixá",
    greeting: "Eparrey Oyá!",
    description:
      "Senhora dos ventos, das tempestades e das transformações. Sua energia renovadora afasta o que está estagnado e traz força para recomeçar com coragem.",
    image: "/assets/cards/iansa_oya.webp",
  },
  {
    id: "pai_benedito_das_almas",
    name: "Pai Benedito das Almas",
    line: "Preto-Velho",
    greeting: "Adorei as Almas!",
    description:
      "Entidade de sabedoria, paciência e caridade que inspira este jogo. Com seu cachimbo, suas ervas e suas orações, acolhe com conselhos serenos e ensina a humildade.",
    image: "/assets/cards/pai_benedito_das_almas.webp",
  },
  {
    id: "vovo_cambinda",
    name: "Vovó Cambinda",
    line: "Preta-Velha",
    greeting: "Adorei as Almas!",
    description:
      "Preta-Velha de ternura e fé firme, conhecida pela escuta acolhedora e pelas rezas de cura. Ensina a força da simplicidade, da gratidão e do cuidado com o próximo.",
    image: "/assets/cards/vovo_cambinda.webp",
  },
  {
    id: "caboclo_tupinamba",
    name: "Caboclo Tupinambá",
    line: "Caboclos",
    greeting: "Okê Caboclo!",
    description:
      "Guardião da força das matas e da sabedoria ancestral da terra. Trabalha pela cura, pela coragem e pelo respeito profundo à natureza e aos ciclos da vida.",
    image: "/assets/cards/caboclo_tupinamba.webp",
  },
  {
    id: "cabocla_janaina",
    name: "Cabocla Janaína",
    line: "Caboclos",
    greeting: "Okê Cabocla! Odoyá!",
    description:
      "Força feminina das matas e das águas, ligada à intuição, à serenidade e ao conhecimento das ervas. Ajuda a acalmar o coração e fortalecer a espiritualidade.",
    image: "/assets/cards/cabocla_janaina.webp",
  },
  {
    id: "boiadeiro_ze_mineiro",
    name: "Boiadeiro Zé Mineiro",
    line: "Boiadeiros",
    greeting: "Xetruá! Jetruá!",
    description:
      "Entidade ligada à simplicidade do sertão, ao trabalho honesto e à firmeza de caráter. Com seu laço e berrante, ajuda a manter a disciplina e afastar dispersões.",
    image: "/assets/cards/boiadeiro_ze_mineiro.webp",
  },
  {
    id: "rosa_baiana",
    name: "Rosa Baiana",
    line: "Baianos",
    greeting: "É da Bahia, meu Pai!",
    description:
      "Traz a alegria contagiante, a fé firme e a proteção dos caminhos do dia a dia. Na Umbanda, os Baianos acolhem com leveza, sabedoria prática e otimismo.",
    image: "/assets/cards/rosa_baiana.webp",
  },
  {
    id: "ere_pedrinho",
    name: "Erê Pedrinho",
    line: "Erês",
    greeting: "Oni Ibejada!",
    description:
      "Representa a pureza, a espontaneidade e o olhar leve da infância. Na energia dos Erês, lembra a importância da alegria sincera, da renovação e da esperança.",
    image: "/assets/cards/ere_pedrinho.webp",
  },
  {
    id: "ere_mariazinha",
    name: "Erê Mariazinha",
    line: "Erês",
    greeting: "Oni Ibejada!",
    description:
      "Cheia de doçura e curiosidade, a linha dos Erês desperta a criatividade e o coração aberto. Ensina que a simplicidade e o carinho têm grande força de cura.",
    image: "/assets/cards/ere_mariazinha.webp",
  },
  {
    id: "cigano_pablo",
    name: "Cigano Pablo",
    line: "Povo Cigano",
    greeting: "Optchá!",
    description:
      "Entidade ligada à liberdade, à prosperidade e ao respeito às tradições nômades. Inspira gratidão pela jornada, coragem para avançar e partilha fraterna.",
    image: "/assets/cards/cigano_pablo.webp",
  },
  {
    id: "cigana_sara",
    name: "Cigana Sara",
    line: "Povo Cigano",
    greeting: "Optchá!",
    description:
      "Traz intuição, encantamento e sabedoria para ler os sinais da vida. Na Umbanda, o Povo Cigano ajuda a abrir horizontes e cultivar a alegria e a abundância.",
    image: "/assets/cards/cigana_sara.webp",
  },
  {
    id: "malandro_ze_da_lapa",
    name: "Malandro Zé da Lapa",
    line: "Malandros",
    greeting: "Salve a Malandragem!",
    description:
      "Símbolo da ginga, do bom humor e da inteligência prática diante dos desafios urbanos. Atua protegendo quem caminha com honestidade e promovendo equilíbrio.",
    image: "/assets/cards/malandro_ze_da_lapa.webp",
  },
  {
    id: "malandra_maria_navalha",
    name: "Malandra Maria Navalha",
    line: "Malandros",
    greeting: "Salve a Malandragem!",
    description:
      "Representa a força feminina, a astúcia e o olhar atento que corta injustiças e enganos. Inspira autoconfiança, respeito próprio e proteção nos caminhos.",
    image: "/assets/cards/malandra_maria_navalha.webp",
  },
  {
    id: "exu_tiriri",
    name: "Exu Tiriri",
    line: "Exus",
    greeting: "Laroyê Exu!",
    description:
      "Guardião da proteção e do movimento, atua organizando energias e abrindo caminhos com justiça. Na Umbanda, Exu é mensageiro e protetor leal da ordem.",
    image: "/assets/cards/exu_tiriri.webp",
  },
  {
    id: "exu_tranca_rua_das_almas",
    name: "Exu Tranca Rua das Almas",
    line: "Exus",
    greeting: "Laroyê Exu!",
    description:
      "Conhecido pela firmeza na proteção espiritual e pela sabedoria no trato com as encruzilhadas da vida. Ajuda a fechar passagens nocivas e sustentar a retidão.",
    image: "/assets/cards/exu_tranca_rua_das_almas.webp",
  },
  {
    id: "pombagira_menina",
    name: "Pombagira Menina",
    line: "Pombagiras",
    greeting: "Laroyê Pombagira!",
    description:
      "Traz alegria, autoestima e espontaneidade para a linha das guardiãs. Auxilia na cura emocional, no respeito aos próprios limites e na renovação da esperança.",
    image: "/assets/cards/pombagira_menina.webp",
  },
  {
    id: "tata_mulambo",
    name: "Tata Mulambo",
    line: "Pombagiras",
    greeting: "Laroyê Pombagira!",
    description:
      "Guardiã respeitada pela força, pela franqueza e pelo acolhimento de quem se sente desamparado. Ajuda a transformar dores em dignidade e firmeza interior.",
    image: "/assets/cards/tata_mulambo.webp",
  },
  {
    id: "exu_mirim_brasinha",
    name: "Exu Mirim Brasinha",
    line: "Exu Mirim",
    greeting: "Laroyê Exu Mirim!",
    description:
      "Representa a esperteza, a agilidade e a energia jovial na proteção espiritual. Com leveza e firmeza, ajuda a desfazer nós emocionais e pequenas travas do cotidiano.",
    image: "/assets/cards/exu_mirim_brasinha.webp",
  },
  {
    id: "exu_mirim_rosinha",
    name: "Exu Mirim Rosinha",
    line: "Exu Mirim",
    greeting: "Laroyê Exu Mirim!",
    description:
      "Une doçura e perspicácia na atuação dos guardiões mirins. Auxilia a enxergar soluções simples com sinceridade, trazendo proteção leve e cuidado constante.",
    image: "/assets/cards/exu_mirim_rosinha.webp",
  },
];
