// Pacote do Path of Exile 2. Cada jogo do Onion é uma pasta com este formato:
//   info (nome, janela, regra de leitura), lerTela(foto) e avaliar(item, contexto).
const { lerTela, ITENS, idx } = require('./ler'), { avaliar, faltam, nota } = require('./avaliar'), { linhas } = require('../../nucleo/quadros');
const porEn = new Map(ITENS.map(i => [i[1], i]));
const USO = {
  'Exalted Orb': 'Põe um atributo novo em item amarelo. É a moeda do dia a dia.', 'Divine Orb': 'Sorteia de novo os números dos atributos. É a moeda mais valiosa do comércio: não gaste.', 'Chaos Orb': 'Troca um atributo de um item amarelo.',
  'Vaal Orb': 'Corrompe o item e não tem volta. Nunca use no que você está usando.', 'Regal Orb': 'Transforma item azul em amarelo.', 'Orb of Alchemy': 'Transforma item branco em amarelo.', 'Orb of Transmutation': 'Transforma item branco em azul.', 'Orb of Augmentation': 'Põe o segundo atributo em item azul.',
  'Orb of Annulment': 'Tira um atributo ao acaso.', "Lesser Jeweller's Orb": 'Abre o terceiro buraco de reforço de uma habilidade.', "Greater Jeweller's Orb": 'Abre o quarto buraco de reforço.', "Perfect Jeweller's Orb": 'Abre o quinto buraco de reforço.', "Artificer's Orb": 'Abre encaixe de runa em arma ou armadura.',
  'Scroll of Wisdom': 'Identifica itens.', "Blacksmith's Whetstone": 'Melhora a qualidade da arma.', "Armourer's Scrap": 'Melhora a qualidade da armadura.', "Gemcutter's Prism": 'Melhora a qualidade da gema.', 'Mirror of Kalandra': 'O item mais raro do jogo. Guarde.',
};
module.exports = {
  info: {
    id: 'poe2', nome: 'Path of Exile 2', processo: 'PathOfExileSteam|PathOfExile|PathOfExile_x64|PathOfExile_x64Steam', titulo: 'Path of Exile 2',
    leitura: { idioma: 'pt-BR', continua: false, direcional: true, porque: 'As regras da GGG só permitem ler a tela uma vez por aperto seu. Ler o tempo todo pode dar banimento.' },
    aviso: "This product isn't affiliated with or endorsed by Grinding Gear Games in any way.", telas: ['itens', 'habilidades', 'passivas', 'filtro'], moeda: 'Orbe Exaltado',
    registro: ['steamapps/common/Path of Exile 2/logs/Client.txt', 'Grinding Gear Games/Path of Exile 2/logs/Client.txt'],
  },
  lerTela, avaliar, faltam, nota, uso: USO, base: en => (porEn.get(en) || [])[0], porEn, linhas,
};
