// Small flag icons for the ten teams, drawn here (simplified, 3:2, viewBox 30 x 20).
const BODY = {
  SWE: '<rect width="30" height="20" fill="#006AA7"/><rect x="9.4" width="3.8" height="20" fill="#FECC00"/><rect y="8" width="30" height="4" fill="#FECC00"/>',
  FIN: '<rect width="30" height="20" fill="#fff"/><rect x="8.3" width="5" height="20" fill="#002F6C"/><rect y="7.3" width="30" height="5.4" fill="#002F6C"/>',
  NOR: '<rect width="30" height="20" fill="#BA0C2F"/><rect x="8.2" width="5.5" height="20" fill="#fff"/><rect y="7.5" width="30" height="5" fill="#fff"/>'
    + '<rect x="9.5" width="2.8" height="20" fill="#00205B"/><rect y="8.75" width="30" height="2.5" fill="#00205B"/>',
  GER: '<rect width="30" height="6.7" fill="#000"/><rect y="6.6" width="30" height="6.8" fill="#DD0000"/><rect y="13.3" width="30" height="6.7" fill="#FFCE00"/>',
  LAT: '<rect width="30" height="20" fill="#9E3039"/><rect y="8" width="30" height="4" fill="#fff"/>',
  CZE: '<rect width="30" height="10" fill="#fff"/><rect y="10" width="30" height="10" fill="#D7141A"/><path d="M0 0 15 10 0 20z" fill="#11457E"/>',
  SUI: '<rect width="30" height="20" fill="#DA291C"/><rect x="13" y="4" width="4" height="12" fill="#fff"/><rect x="9" y="8" width="12" height="4" fill="#fff"/>',
  CAN: '<rect width="30" height="20" fill="#D80621"/><rect x="7.5" width="15" height="20" fill="#fff"/>'
    + '<path fill="#D80621" d="M15 3.2 13.7 5.6c-.15.26-.41.24-.67.1l-.94-.49.7 3.73c.15.68-.33.68-.56.38l-1.64-1.83-.27.93c-.03.12-.16.25-.36.22l-2.07-.44.54 1.98c.12.44.21.62-.12.74l-.74.35 3.58 2.91c.14.11.21.31.16.49l-.31 1.03c1.23-.14 2.34-.36 3.58-.49.11-.01.29.17.29.3l-.16 3.78h.6l-.1-3.77c0-.13.17-.32.28-.31 1.24.13 2.35.35 3.58.49l-.31-1.03a.48.48 0 0 1 .16-.49l3.58-2.91-.74-.35c-.33-.12-.24-.3-.12-.74l.54-1.98-2.07.44c-.2.03-.33-.1-.36-.22l-.27-.93-1.64 1.83c-.23.3-.71.3-.56-.38l.7-3.73-.94.49c-.26.14-.52.16-.67-.1z"/>',
  USA: (() => {
    let s = '<rect width="30" height="20" fill="#fff"/>';
    for (let i = 0; i < 13; i += 2) s += `<rect y="${(i * 20 / 13).toFixed(2)}" width="30" height="${(20 / 13).toFixed(2)}" fill="#B22234"/>`;
    s += '<rect width="12" height="10.77" fill="#3C3B6E"/>';
    for (let r = 0; r < 4; r++) for (let c = 0; c < 5 - (r % 2); c++) s += `<circle cx="${1.4 + c * 2.3 + (r % 2) * 1.15}" cy="${1.5 + r * 2.6}" r=".55" fill="#fff"/>`;
    return s;
  })(),
  SVK: '<rect width="30" height="6.7" fill="#fff"/><rect y="6.6" width="30" height="6.8" fill="#0B4EA2"/><rect y="13.3" width="30" height="6.7" fill="#EE1C25"/>'
    + '<path d="M5.6 4.4h8v5.8c0 3-2 4.6-4 5.6-2-1-4-2.6-4-5.6z" fill="#EE1C25" stroke="#fff" stroke-width=".7"/>'
    + '<rect x="9.15" y="5.6" width=".9" height="7" fill="#fff"/><rect x="7.7" y="6.8" width="3.8" height=".8" fill="#fff"/><rect x="7.1" y="8.6" width="5" height=".9" fill="#fff"/>'
    + '<path d="M6.5 12.9q1.1-1.1 2.1-.2.9-1.3 1.9 0 1-.9 2.1.2c-.8 1.2-1.8 1.9-3 2.5-1.2-.6-2.3-1.3-3.1-2.5z" fill="#0B4EA2"/>',
};

export function flag(code) {
  const b = BODY[code];
  return b ? `<svg class="flag" viewBox="0 0 30 20" aria-hidden="true" focusable="false">${b}</svg>` : '';
}
