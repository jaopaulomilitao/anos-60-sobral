// centralizes every editable text, color and photo path of the exhibition
const PHOTO_DIR = 'assets/';

// maps each figure to its local file in assets/ (with automatic Unsplash fallback while missing)
const ARCHIVE_MEDIA = {
  radio: [
    { file: 'radialistas-01.jpg', placeholder: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=800&q=80', caption: 'Locutor em pleno ritmo de transmissão, símbolo da era de ouro do rádio que informava e embalava Sobral nos anos 1960.', credit: 'Acervo histórico · anos 1960' },
    { file: 'radialistas-02.jpg', placeholder: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=800&q=80', caption: 'Microfone clássico e receptor de rádio, ícones da sintonia que conectava os lares sobralenses no cotidiano da década.', credit: 'Acervo histórico · anos 1960' },
    { file: 'radialistas-03.jpg', placeholder: 'https://images.unsplash.com/photo-1713281318623-eb73e86e23c2?auto=format&fit=crop&w=800&q=80', caption: 'Ivo Aragão operando a mesa analógica da Rádio Assunção (1989), registro da tradição técnica e afetiva do rádio cearense.', credit: 'Acervo histórico · 1989' }
  ],
  clubs: [
    { file: 'clubes-01.jpg', placeholder: 'https://images.unsplash.com/photo-1539375665275-f9de415ef9ac?auto=format&fit=crop&w=800&q=80', caption: 'Traço histórico do Palace Club de Sobral, palco dos grandes encontros, bailes e debates da sociedade sobralense nos anos 1960.', credit: 'Acervo histórico · anos 1960' },
    { file: 'clubes-02.jpg', placeholder: 'https://images.unsplash.com/photo-1511192336575-5a79af67a629?auto=format&fit=crop&w=800&q=80', caption: 'A banda Big Brasa no palco, embalando a efervescência musical e os bailes da juventude nos clubes sociais de Sobral e Fortaleza.', credit: 'Acervo histórico · anos 1960' }
  ],
  students: [
    { file: 'estudantil-01.jpg', placeholder: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=800&q=80', caption: 'Passeata de 1968 contra a censura, unindo estudantes e grandes atrizes brasileiras na linha de frente pela liberdade de expressão.', credit: 'Acervo histórico · 1968' },
    { file: 'estudantil-02.jpg', placeholder: 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=800&q=80', caption: 'Passeata estudantil contra o regime militar nos anos 1960, marcada pelo clamor nas ruas por liberdade e democracia.', credit: 'Acervo histórico · anos 1960' }
  ],
  renato: [
    { file: 'renato-01.jpg', placeholder: 'https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?auto=format&fit=crop&w=800&q=80', caption: 'Retrato de Renato Aragão, criador do eterno Didi e um dos maiores nomes da cultura popular nascidos em Sobral.', credit: 'Acervo histórico · anos 1960' },
    { file: 'renato-02.jpg', placeholder: 'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=800&q=80', caption: 'O sobralense Renato Aragão nos estúdios dos anos 1960, década em que levou seu humor do Ceará para a televisão nacional.', credit: 'Acervo histórico · anos 1960' }
  ],
  barreto: [
    { file: 'barreto-01.jpg', placeholder: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=800&q=80', caption: 'O sobralense Luiz Carlos Barreto com visor de direção nos bastidores dos anos 1960, nome central na fotografia do Cinema Novo.', credit: 'Acervo histórico · anos 1960' },
    { file: 'barreto-02.jpg', placeholder: 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=800&q=80', caption: 'Retrato de Luiz Carlos Barreto, cineasta e produtor nascido em Sobral que ajudou a transformar o cinema brasileiro.', credit: 'Acervo histórico · anos 1960' }
  ],
  emilia: [
    { file: 'emilia-01.jpg', placeholder: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80', caption: 'A sobralense Emília Corrêa Lima com a faixa de Miss Brasil, ícone de prestígio e orgulho cultural da cidade rumo aos anos 1960.', credit: 'Acervo histórico · 1955' },
    { file: 'emilia-02.jpg', placeholder: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80', caption: 'Retrato de Emília Corrêa Lima, primeira cearense coroada Miss Brasil e referência histórica da memória sobralense.', credit: 'Acervo histórico · anos 1960' }
  ],
  belchior: [
    { file: 'belchior-01.jpg', placeholder: 'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=800&q=80', caption: 'O cantor e compositor sobralense Belchior, cuja formação intelectual nos anos 1960 moldou um dos maiores poetas da MPB.', credit: 'Acervo histórico · anos 1960' },
    { file: 'belchior-02.jpg', placeholder: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&q=80', caption: 'Belchior ao violão no início da carreira, traduzindo em música a inquietação de uma geração saída de Sobral para o Brasil.', credit: 'Acervo histórico · anos 1960' }
  ]
};

const HERO_TEXT = 'Dez anos entre a tradição do interior cearense e uma cultura jovem que chegava pelo rádio, pelos clubes e pelos debates de rua. Esta exposição reúne vozes, nomes e pistas de Sobral nos anos 60.';

// order of years and display faces shown by the opening sequence
const PRELOADER_STEPS = [
  ['1960', 'f-a'], ['1962', 'f-c'], ['1964', 'f-b'], ['1966', 'f-g'], ['1968', 'f-e'], ['1969', 'f-d'], ['1960', 'f-a']
];

// stations of the interactive dial; positions are decorative, no real frequencies are claimed
// [confirmar dado local] nomes de radialistas (José Maria Soares, Atibone Ximenes, Chicó Bezerra, Fernando Solon) não confirmados em fonte, mantidos fora do texto
const STATIONS = [
  { id: 'educadora', pos: 18, name: 'Rádio Educadora do Nordeste', lines: ['Emissora sobralense criada no fim dos anos 1950, segundo o levantamento do projeto.', 'Faz parte do dial local que a cidade ouvia na virada para a década de 60.'] }, // [confirmar dado local] data de criação
  { id: 'iracema', pos: 50, name: 'Rádio Iracema de Sobral', lines: ['Integrava uma rede de emissoras Iracema, com estações em Fortaleza, Juazeiro do Norte e Sobral, já ativa em 1962.', 'Formato comum ao rádio AM da época: auditório, calouros, recados e paradas de sucesso.'] },
  { id: 'tupinamba', pos: 82, name: 'Rádio Tupinambá de Sobral', lines: ['Concessão outorgada por decreto federal em 22 de fevereiro de 1962, para serviço em onda média.', 'Segundo o projeto, nasceu como Difusora Princesa do Norte. [confirmar dado local]'] }
];

const CHAPTERS = [
  { id: 'vozes', key: 'radio', font: 'f-a', bg: '#B9A4A4', ink: '#1D1C1A', sil: 'radio', title: 'As Vozes da Cidade', kicker: 'Capítulo 01 · Radialistas e comunicadores', feature: true,
    text: ['No rádio AM, o locutor era a presença mais constante da cidade. Auditório, calouros, recados, radionovelas e paradas de sucesso entravam em casa por onda média e faziam de quem estava ao microfone uma celebridade do cotidiano.', 'Em 22 de fevereiro de 1962, um decreto federal outorgou concessão à Rádio Tupinambá de Sobral Ltda. A Iracema mantinha estação na cidade e a Educadora do Nordeste completava o dial.'],
    facts: [['Meio', 'Onda média (AM)'], ['Concessão', 'Tupinambá, 22/02/1962'], ['Formatos', 'Auditório, calouros, recados, radionovela']] },
  { id: 'clubes', key: 'clubs', font: 'f-b', bg: '#D5C3A1', ink: '#1D1C1A', sil: 'vinyl', title: 'Clubes Sociais', kicker: 'Capítulo 02 · Bailes e orquestras',
    text: ['O Clube Artístico Sobralense e o Palace Club, na Praça da Meruoca, concentravam a vida social. Bailes, orquestras, moda jovem e namoros marcavam o ritmo dos fins de semana.', 'Era no salão que a cidade tradicional e os novos costumes da década dançavam juntos.'],
    facts: [['Espaços', 'Clube Artístico Sobralense, Palace Club'], ['Local', 'Praça da Meruoca'], ['Ocasiões', 'Bailes e festas']] },
  { id: 'estudantil', key: 'students', font: 'f-c', bg: '#A88F5C', ink: '#1D1C1A', sil: 'arch', title: 'Voz Estudantil', kicker: 'Capítulo 03 · Juventude em debate',
    text: ['A segunda metade dos anos 60 trouxe forte atuação estudantil, com debates políticos e culturais em meio às transformações urbanas e ao regime militar, instalado em 1964.', 'Entre reuniões, impressos e apresentações artísticas, a juventude sobralense disputava o sentido do próprio tempo.'],
    facts: [['Período', '1965 a 1969'], ['Contexto', 'Regime militar (1964 a 1985)'], ['Palco', 'Escolas, ruas e praças']] },
  { id: 'renato', key: 'renato', font: 'f-d', bg: '#C29783', ink: '#1D1C1A', sil: 'tv', title: 'Didi Mocó', kicker: 'Capítulo 04 · Renato Aragão',
    text: ['Nascido em Sobral em 1935, Renato Aragão começou na televisão cearense no início dos anos 1960 e logo chegou ao eixo Rio-São Paulo.', 'Com o personagem Didi Mocó, tornou-se ainda na década um dos grandes nomes do humor brasileiro.'],
    facts: [['Nascimento', 'Sobral, 1935'], ['Estreia', 'TV cearense, início dos anos 60'], ['Personagem', 'Didi Mocó']] },
  { id: 'barreto', key: 'barreto', font: 'f-e', bg: '#23211F', ink: '#EFECE4', dark: true, film: true, sil: 'reel', title: 'Luz de Película', kicker: 'Capítulo 05 · Luiz Carlos Barreto',
    text: ['Nascido em Sobral em 1928, Luiz Carlos Barreto saiu do fotojornalismo de O Cruzeiro para a direção de fotografia e a produção do Cinema Novo.', 'Seu nome está em Vidas Secas (1963) e Terra em Transe (1967).'],
    facts: [['Nascimento', 'Sobral, 1928'], ['Origem', 'Fotojornalismo, O Cruzeiro'], ['Filmes', 'Vidas Secas, Terra em Transe']] },
  { id: 'emilia', key: 'emilia', font: 'f-f', bg: '#A9B2A1', ink: '#1D1C1A', sil: 'crown', title: 'Elegância', kicker: 'Capítulo 06 · Emília Barreto',
    text: ['Eleita Miss Brasil em 1955, Emília Barreto atravessou os anos 60 como ícone de elegância e referência sobralense.', 'Revistas ilustradas e crônicas sociais mantiveram seu nome presente na memória afetiva da cidade.'],
    facts: [['Título', 'Miss Brasil, 1955'], ['Presença', 'Revistas e crônicas sociais']] },
  { id: 'belchior', key: 'belchior', font: 'f-g', bg: '#D3C3BE', ink: '#1D1C1A', sil: 'guitar', title: 'Primeiros Acordes', kicker: 'Capítulo 07 · Belchior',
    text: ['Nascido em Sobral em 1946, Belchior viveu a adolescência e a juventude entre Sobral, Guaramiranga e Fortaleza.', 'Rádio, filosofia e poesia formaram o compositor que se apresentou em festivais universitários, antes de estourar no país nos anos 1970.'],
    facts: [['Nascimento', 'Sobral, 1946'], ['Cidades', 'Sobral, Guaramiranga, Fortaleza'], ['Palco', 'Festivais universitários']] }
];

// authorial cut-paper silhouettes, one per chapter
const SILHOUETTES = {
  river: '<svg viewBox="0 0 200 200"><path d="M-10 40C40 20 60 80 100 70S150 110 120 140 60 170 90 215" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round"/></svg>',
  radio: '<svg viewBox="0 0 200 200"><path fill="currentColor" fill-rule="evenodd" d="M34 56h132a14 14 0 0 1 14 14v88a14 14 0 0 1-14 14H34a14 14 0 0 1-14-14V70a14 14 0 0 1 14-14zM36 76h66v68H36zM124 80h38v14h-38zM143 128a13 13 0 1 0 .1 0zM143 100a8 8 0 1 0 .1 0z"/><path d="M60 56L110 14" stroke="currentColor" stroke-width="4"/></svg>',
  vinyl: '<svg viewBox="0 0 200 200"><path fill="currentColor" fill-rule="evenodd" d="M100 10a90 90 0 1 0 .1 0zM100 80a20 20 0 1 1-.1 0z"/></svg>',
  arch: '<svg viewBox="0 0 200 200"><path fill="currentColor" fill-rule="evenodd" d="M16 192V96a84 84 0 0 1 168 0v96h-34V100a50 50 0 0 0-100 0v92z"/></svg>',
  tv: '<svg viewBox="0 0 200 200"><path fill="currentColor" fill-rule="evenodd" d="M24 60h152v110H24zM38 74v82h100V74zM152 84a8 8 0 1 0 .1 0zM152 112a8 8 0 1 0 .1 0z"/><path d="M70 60L40 20M130 60l30-40" stroke="currentColor" stroke-width="5"/></svg>',
  reel: '<svg viewBox="0 0 200 200"><path fill="currentColor" fill-rule="evenodd" d="M100 10a90 90 0 1 0 .1 0zM100 88a12 12 0 1 1-.1 0zM100 30a14 14 0 1 1-.1 0zM100 150a14 14 0 1 1-.1 0zM40 90a14 14 0 1 1-.1 0zM160 90a14 14 0 1 1-.1 0z"/></svg>',
  crown: '<svg viewBox="0 0 200 200"><path fill="currentColor" d="M24 160V62l38 38 38-58 38 58 38-38v98z"/></svg>',
  guitar: '<svg viewBox="0 0 200 200"><path fill="currentColor" fill-rule="evenodd" d="M70 110a34 34 0 1 0 30 52 40 40 0 1 0 8-52zM92 130a9 9 0 1 0 .1 0z"/><path d="M110 118L178 28" stroke="currentColor" stroke-width="10"/></svg>'
};
