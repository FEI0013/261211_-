import type { DataRow } from '../../components';
export function imageUrl(row: DataRow) {
  const name = String(row.name).replace(/[<>&"']/g, '').slice(0, 12);
  const equipment = String(row.name).includes('显示') ? '<rect x="115" y="85" width="250" height="155" rx="12"/><path d="M240 240v55m-65 0h130"/>' : String(row.name).includes('鼠标') ? '<rect x="173" y="70" width="134" height="228" rx="67"/><path d="M240 72v80m-63 0h126"/>' : '<rect x="85" y="115" width="310" height="130" rx="16"/><path d="M110 145h260m-260 32h260m-240 32h220"/>';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="400" viewBox="0 0 480 400"><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#edf3ff"/><stop offset="1" stop-color="#f8fbff"/></linearGradient></defs><rect width="480" height="400" rx="24" fill="url(#bg)"/><g fill="#fff" stroke="#88a4d7" stroke-width="7" stroke-linecap="round">${equipment}</g><text x="240" y="352" text-anchor="middle" font-family="Microsoft YaHei,sans-serif" font-size="22" fill="#617b9f">${name}</text><text x="240" y="380" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#98a9c0">DEMO · ${row.id.replace(/[<>&"']/g, '')}</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
