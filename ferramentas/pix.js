// Gera o "Pix copia e cola" e o QR Code da doação, só com a chave aleatória.
const fs = require('fs'), path = require('path'), QR = require('qrcode');
const CHAVE = '6a529652-9c22-4cea-9279-e62e3a643392', NOME = 'SamurayChaka', CIDADE = 'BRASIL';
const c = (id, v) => id + String(v.length).padStart(2, '0') + v;
function crc16(s) {
  let r = 0xffff;
  for (const ch of Buffer.from(s, 'utf8')) { r ^= ch << 8; for (let i = 0; i < 8; i++) r = (r & 0x8000 ? (r << 1) ^ 0x1021 : r << 1) & 0xffff; }
  return r.toString(16).toUpperCase().padStart(4, '0');
}
function copiaECola(valor) { // sem valor, quem paga digita
  const s = c('00', '01') + c('26', c('00', 'br.gov.bcb.pix') + c('01', CHAVE)) + c('52', '0000') + c('53', '986') + (valor ? c('54', valor.toFixed(2)) : '') +
    c('58', 'BR') + c('59', NOME) + c('60', CIDADE) + c('62', c('05', '***')) + '6304';
  return s + crc16(s);
}
const VALORES = [[5, 'Um café'], [10, 'Um café com pão de queijo'], [25, 'Uma noite de trabalho no Onion'], [50, 'Um empurrão em função nova'], [100, 'Apoio de verdade']];
const PEDIDO = 'https://github.com/ChakaBr/Onion/issues/new?' + new URLSearchParams({ title: '[Pedido de apoiador] ', body: 'O que eu quero no Onion:\n\n\nJogo, classe e build:\n\n\nQuando isso me ajudaria:\n\n\n---\nJá apoiei por Pix: sim / ainda não\n(Não poste comprovante, CPF nem telefone. Esta página é pública.)\n' });
module.exports = { copiaECola, crc16, CHAVE, NOME, VALORES };
if (require.main === module) {
  const r = path.join(__dirname, '..', 'recursos'), p = path.join(__dirname, '..', 'src', 'tela', 'pix'), op = { width: 600, margin: 3, errorCorrectionLevel: 'M', color: { dark: '#1c0f06', light: '#ffffff' } }; fs.mkdirSync(p, { recursive: true });
  fs.writeFileSync(path.join(r, 'doacao.json'), JSON.stringify({ nome: NOME, chave: CHAVE, copiaECola: copiaECola(), pedido: PEDIDO, pedidos: 'https://github.com/ChakaBr/Onion/issues', valores: VALORES.map(([valor, texto]) => ({ valor, texto, copiaECola: copiaECola(valor) })) }, null, 1));
  Promise.all([QR.toFile(path.join(r, 'doacao-qr.png'), copiaECola(), { ...op, width: 720 }), QR.toFile(path.join(p, 'livre.png'), copiaECola(), op), ...VALORES.map(([v]) => QR.toFile(path.join(p, v + '.png'), copiaECola(v), op))]).then(() => console.log('pronto'));
}
