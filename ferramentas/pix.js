// Gera o "Pix copia e cola" e o QR Code da doação, só com a chave aleatória.
const fs = require('fs'), path = require('path'), QR = require('qrcode');
const CHAVE = '6a529652-9c22-4cea-9279-e62e3a643392', NOME = 'SamurayChaka', CIDADE = 'BRASIL';
const c = (id, v) => id + String(v.length).padStart(2, '0') + v;
function crc16(s) {
  let r = 0xffff;
  for (const ch of Buffer.from(s, 'utf8')) { r ^= ch << 8; for (let i = 0; i < 8; i++) r = (r & 0x8000 ? (r << 1) ^ 0x1021 : r << 1) & 0xffff; }
  return r.toString(16).toUpperCase().padStart(4, '0');
}
function copiaECola() {
  const s = c('00', '01') + c('26', c('00', 'br.gov.bcb.pix') + c('01', CHAVE)) + c('52', '0000') + c('53', '986') +
    c('58', 'BR') + c('59', NOME) + c('60', CIDADE) + c('62', c('05', '***')) + '6304';
  return s + crc16(s);
}
module.exports = { copiaECola, crc16, CHAVE, NOME };
if (require.main === module) {
  const r = path.join(__dirname, '..', 'recursos'), t = copiaECola();
  fs.writeFileSync(path.join(r, 'doacao.json'), JSON.stringify({ nome: NOME, chave: CHAVE, copiaECola: t }, null, 1));
  QR.toFile(path.join(r, 'doacao-qr.png'), t, { width: 720, margin: 3, errorCorrectionLevel: 'M', color: { dark: '#1c0f06', light: '#ffffff' } }).then(() => console.log(t));
}
