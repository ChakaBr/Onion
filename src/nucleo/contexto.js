// Junta tudo que a decisão precisa: build, o que o jogador usa, preços e limite.
module.exports = ({ jogo, build, eu, precos, limite }) => ({ build: build || { habilidades: [], equipamento: {}, filtro: {} }, eu: eu || {}, limite: limite || 1, uso: jogo.uso || {}, base: jogo.base || (() => ''), pt: jogo.pt || (e => e), preco: it => (precos ? precos.de(it) : null) });
