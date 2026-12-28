// Pacote do Path of Exile 2. Cada jogo do Onion é uma pasta com este formato:
//   info (nome, janela, regra de leitura), lerTela(foto) e avaliar(item, contexto).
const { lerTela, encaixes, mercado, refina, ITENS, ATRIB, idx } = require('./ler'), { ativa, cheio, estouro, avaliar, comparar, faltam, precisa, corte, origem, nota } = require('./avaliar'), { linhas } = require('../../nucleo/quadros'), { sincroniza } = require('./icones'), { chave } = require('../../nucleo/texto'), JO = require('./joias'), GR = require('./gravar'), NOS = require('./dados/arvore.json').nos;
const porEn = new Map(ITENS.map(i => [i[1], i])), PT = new Map(ATRIB.map(a => [a[1], a[0]]).reverse());
const USO = {
  'Exalted Orb': 'Põe um atributo novo em item amarelo. É a moeda do dia a dia.', 'Divine Orb': 'Sorteia de novo os números dos atributos. É a moeda mais valiosa do comércio: não gaste.', 'Chaos Orb': 'Troca um atributo de um item amarelo.',
  'Vaal Orb': 'Corrompe o item e não tem volta. Nunca use no que você está usando.', 'Regal Orb': 'Transforma item azul em amarelo.', 'Orb of Alchemy': 'Transforma item branco em amarelo.', 'Orb of Transmutation': 'Transforma item branco em azul.', 'Orb of Augmentation': 'Põe o segundo atributo em item azul.',
  'Orb of Annulment': 'Tira um atributo ao acaso.', "Lesser Jeweller's Orb": 'Abre o terceiro buraco de reforço de uma habilidade.', "Greater Jeweller's Orb": 'Abre o quarto buraco de reforço.', "Perfect Jeweller's Orb": 'Abre o quinto buraco de reforço.', "Artificer's Orb": 'Abre encaixe de runa em arma ou armadura.',
  'Scroll of Wisdom': 'Identifica itens.', "Blacksmith's Whetstone": 'Melhora a qualidade da arma.', "Armourer's Scrap": 'Melhora a qualidade da armadura.', "Gemcutter's Prism": 'Melhora a qualidade da gema.', 'Mirror of Kalandra': 'O item mais raro do jogo. Guarde.',
};
// com qualquer menu aberto, o jogo escreve no rodapé o que cada botão faz. Durante a luta não escreve nada.
const LEGENDA = /pegar|equipar|selecionar|fechar|voltar|navegar|expandir|menu ?de ?cria|verifica.{1,4} ?de ?pre|gerenciar|encaixes|bate.?papo|limpar ?busca|editar ?(pesquisa|filtro)|aplicar ?mudan|recentralizar|largar|desempilhar|mover (em lote|r.pido)|sele.{1,4} ?de ?gemas|inspecionar|desvincular|atribui/;
const temMenu = brutas => LEGENDA.test(chave(brutas.map(l => l.map(w => w[0]).join(' ')).join(' ')));
const temInspecao = brutas => /expandir/.test(chave(brutas.map(l => l.map(w => w[0]).join(' ')).join(' '))); // legenda do Modo de Inspeção
module.exports = {
  info: {
    id: 'poe2', nome: 'Path of Exile 2', processo: 'PathOfExileSteam|PathOfExile|PathOfExile_x64|PathOfExile_x64Steam', titulo: 'Path of Exile 2',
    leitura: { idioma: 'pt-BR', continua: false, sozinho: true, porque: 'As regras da GGG só permitem ler a tela uma vez por aperto seu. Ler o tempo todo pode dar banimento.' },
    aviso: "This product isn't affiliated with or endorsed by Grinding Gear Games in any way.", telas: ['itens', 'habilidades', 'passivas', 'filtro'], moeda: 'Orbe Exaltado',
    registro: ['steamapps/common/Path of Exile 2/logs/Client.txt', 'Grinding Gear Games/Path of Exile 2/logs/Client.txt'],
  },
  lerTela, encaixes, mercado, sincroniza, refina, temMenu, temInspecao, joiaPara: (b, no, minhas) => ((NOS[no] || [])[2] === 'jewel' ? JO.conselho(b, minhas) : null), estouro, escolheGema: (r, c, bruta) => GR.conselho(r, c, { faltam, ativa, cheio }, bruta), ativa, avaliar, comparar, faltam, precisa, corte, origem, nota, uso: USO, base: en => (porEn.get(en) || [])[0], porEn, linhas, pt: en => PT.get(en) || en,
};
