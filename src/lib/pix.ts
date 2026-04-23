export interface PixData {
  key: string;
  name: string;
  city: string;
  amount?: string;
  txid?: string;
}

function pad(value: string | number): string {
  const str = String(value);
  return str.length.toString().padStart(2, '0');
}

export function generatePixPayload(data: PixData): string {
  const { key, name, city, amount, txid = '***' } = data;

  const format = (id: string, val: string) => `${id}${pad(val)}${val}`;

  const gui = format('00', 'br.gov.bcb.pix');
  const keyField = format('01', key);
  const merchantAccount = format('26', gui + keyField);
  
  const amountField = amount ? format('54', amount) : '';
  const txidField = format('05', txid);
  const additionalData = format('62', txidField);

  const payload = [
    format('00', '01'), // Payload Format Indicator
    merchantAccount,
    format('52', '0000'), // Merchant Category Code
    format('53', '986'), // Transaction Currency
    amountField,
    format('58', 'BR'), // Country Code
    format('59', name), // Merchant Name
    format('60', city), // Merchant City
    additionalData,
    '6304' // CRC16 prefix
  ].join('');

  return payload + crc16(payload);
}

function crc16(payload: string): string {
  let crc = 0xFFFF;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = (crc << 1) ^ 0x1021;
      } else {
        crc = crc << 1;
      }
    }
  }
  return (crc & 0xFFFF).toString(16).toUpperCase().padStart(4, '0');
}
