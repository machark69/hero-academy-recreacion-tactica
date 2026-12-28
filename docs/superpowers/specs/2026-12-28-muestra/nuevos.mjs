// Fase 1 (muestra desechable): dos personajes en «Arena de piedra». viewBox 0 0 100 120, suelo en y=108.
const L = '#161c26'; // línea fina, azul muy oscuro (no negro morado)
let W = 1.6;
const oo = () => `stroke="${L}" stroke-width="${W}" stroke-linejoin="round" stroke-linecap="round"`;
const base = (team) => {
  const c = team ? ['#e5483f', '#96211c'] : ['#2f8fe6', '#155a9c'];
  const top = team
    ? `<path d="M22 106 L34 100 H66 L78 106 L66 112 H34 Z" fill="${c[0]}" ${oo()}/>`
    : `<ellipse cx="50" cy="106" rx="28" ry="6.5" fill="${c[0]}" ${oo()}/>`;
  return `<ellipse cx="50" cy="111" rx="33" ry="8" fill="#5a6677" ${oo()}/><ellipse cx="50" cy="109" rx="33" ry="8" fill="#98a3b3" ${oo()}/>${top}` +
    `<ellipse cx="50" cy="105.5" rx="17" ry="3.2" fill="${c[1]}" opacity=".55"/>`;
};
export const guardian = (team = 0, lod = 1) => (W = lod ? 1.6 : 2.3, `<svg viewBox="${lod ? '0 0 100 120' : '8 -4 86 122'}" xmlns="http://www.w3.org/2000/svg">${base(team)}
${lod ? '' : '<g transform="translate(50 108) scale(1.08 .84) translate(-50 -108)">'}<path d="M24 16 L24 104" stroke="#5b4630" stroke-width="3.4" stroke-linecap="round"/><path d="M24 16 L24 104" stroke="${L}" stroke-width="5" stroke-linecap="round" opacity=".0"/>
<path d="M24 4 L29 17 L24 22 L19 17 Z" fill="#dfe5ec" ${oo()}/><path d="M24 6 L24 21" stroke="#9aa5b4" stroke-width="1.2"/>
<path d="M34 50 Q26 74 30 100 L46 100 L44 56 Z" fill="#8f2748" ${oo()}/><path d="M34 50 Q30 74 33 100 L38 100 Q35 76 39 54 Z" fill="#6b1a35"/>
<path d="M39 80 L37 103 L48 103 L49 80 Z" fill="#b9c2cd" ${oo()}/><path d="M51 80 L52 103 L63 103 L61 80 Z" fill="#b9c2cd" ${oo()}/>
<path d="M44 82 L43 102 L47 102 L48 82 Z M57 82 L58 102 L62 102 L60 82 Z" fill="#8a94a3"/>
<path d="M35 99 H49 V105 H34 Z M51 99 H65 L66 105 H51 Z" fill="#3a4350" ${oo()}/>
<path d="M32 50 Q50 43 68 50 L63 80 Q50 85 37 80 Z" fill="#e0a336" ${oo()}/>
<path d="M56 46.5 Q62 47.5 68 50 L63 80 Q58 82.5 53 83 Z" fill="#b47a1c"/>
<path d="M38 53 Q43 50 47 50 L46 74 Q41 73 40 72 Z" fill="#f6d27a" opacity=".85"/>
<path d="M37 76 Q50 81 63 76 L63 81 Q50 86 37 81 Z" fill="#4a3518" ${oo()}/>
<circle cx="31" cy="52" r="8.5" fill="#c9d1db" ${oo()}/><path d="M31 43.5 A8.5 8.5 0 0 1 31 60.5 A11 11 0 0 0 31 43.5" fill="#8f9aaa"/><path d="M26 49 Q28 46 31 45.5" stroke="#fff" stroke-width="1.3" fill="none" stroke-linecap="round"/>
<path d="M27 58 L25 76 L32 78 L35 60 Z" fill="#b9c2cd" ${oo()}/>
<path d="M56 50 Q72 44 88 50 L86 76 Q80 92 72 98 Q62 92 57 76 Z" fill="#eef1f4" ${oo()}/>
<path d="M74 46.8 Q81 47.5 88 50 L86 76 Q80 92 72 98 Z" fill="#c3cbd6"/>
<path d="M56 50 Q72 44 88 50 L86 76 Q80 92 72 98 Q62 92 57 76 Z" fill="none" stroke="#e0a336" stroke-width="3.4" stroke-linejoin="round"/>
<path d="M56 50 Q72 44 88 50 L86 76 Q80 92 72 98 Q62 92 57 76 Z" fill="none" ${oo()}/>
<circle cx="72" cy="68" r="6.5" fill="#e0a336" ${oo()}/><path d="M72 56 V59 M72 77 V80 M60.5 68 H63.5 M80.5 68 H83.5 M64 60 L66 62 M80 60 L78 62 M64 76 L66 74 M80 76 L78 74" stroke="#b47a1c" stroke-width="1.8" stroke-linecap="round"/>
<circle cx="69" cy="52" r="8.5" fill="#c9d1db" ${oo()}/><path d="M69 43.5 A8.5 8.5 0 0 1 69 60.5 A11 11 0 0 0 69 43.5" fill="#8f9aaa"/>
${lod ? '' : '</g>'}${lod ? '' : '<g transform="translate(50 55) scale(1.36) translate(-50 -45)">'}<path d="M50 5 Q60 2 62 14 L56 18 Q54 10 50 12 Z" fill="#8f2748" ${oo()}/>
<path d="M38 30 Q38 13 50 13 Q62 13 62 30 L61 42 Q50 47 39 42 Z" fill="#c9d1db" ${oo()}/>
<path d="M54 14 Q62 16 62 30 L61 42 Q57 44.5 53 45.3 Z" fill="#8f9aaa"/>
<path d="M42 19 Q45 15.5 49 15" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round"/>
<path d="M40 28 H60 L59 34 Q50 37 41 34 Z" fill="#1b2230" ${oo()}/>
<path d="M45 30.5 L49 31.6 M51.5 31.6 L56 30.5" stroke="#ffd36b" stroke-width="1.7" stroke-linecap="round"/>
<path d="M50 34 V45" stroke="${L}" stroke-width="1.4"/>
<path d="M48 12 H52 V30 H48 Z" fill="#e0a336" ${oo()}/>
${lod ? '' : '</g>'}</svg>`);
const thorn = (x, y, r) => `<path d="M-3.2 0 L0 -9 L3.2 0 Z" transform="translate(${x} ${y}) rotate(${r})" fill="#d9c9a3" ${oo()}/>`;
export const bestia = (team = 1, lod = 1) => (W = lod ? 1.6 : 2.3, `<svg viewBox="${lod ? '0 0 100 120' : '2 22 96 94'}" xmlns="http://www.w3.org/2000/svg">${base(team)}
${thorn(60, 34, 8)}${thorn(72, 40, 32)}${thorn(81, 52, 58)}${thorn(47, 33, -14)}${thorn(85, 68, 84)}
<path d="M22 70 Q20 44 44 36 Q66 30 80 46 Q90 60 84 84 Q80 102 58 103 L36 103 Q24 96 22 70 Z" fill="#3f6e38" ${oo()}/>
<path d="M62 35 Q76 38 82 50 Q89 62 84 84 Q80 102 58 103 L50 103 Q72 92 72 66 Q72 46 62 35 Z" fill="#274a2b"/>
<path d="M30 52 Q36 41 50 39 Q42 46 40 56 Z" fill="#6fa552" opacity=".9"/>
<path d="M27 74 Q46 60 70 70 Q80 75 84 84" fill="none" stroke="#5e4226" stroke-width="4.2" stroke-linecap="round"/>
<path d="M27 74 Q46 60 70 70 Q80 75 84 84" fill="none" stroke="#8a6a3f" stroke-width="1.4" stroke-linecap="round"/>
<path d="M34 96 Q52 84 78 92" fill="none" stroke="#5e4226" stroke-width="3.6" stroke-linecap="round"/>
${thorn(46, 65, -8)}${thorn(64, 68, 14)}${thorn(56, 88, 4)}
<path d="M26 66 Q10 70 10 92 L8 103 H26 L24 92 Q25 82 34 78 Z" fill="#6b4c2c" ${oo()}/><path d="M18 76 Q14 86 14 103 H8 L10 92 Q10 78 18 72 Z" fill="#8a6a3f"/>
<path d="M8 103 L5 108 M14 103 L13 109 M21 103 L22 108" stroke="#d9c9a3" stroke-width="2.6" stroke-linecap="round"/>
<path d="M62 88 Q70 92 70 103 H52 Q52 94 62 88 Z" fill="#6b4c2c" ${oo()}/>
<path d="M30 40 L24 28 L34 36 Z M50 40 L57 27 L47 36 Z" fill="#d9c9a3" ${oo()}/>
<path d="M24 46 Q40 34 56 46 L53 64 Q40 76 27 64 Z" fill="#6b4c2c" ${oo()}/>
<path d="M44 40.5 Q51 42.5 56 46 L53 64 Q47 70 42 71.5 Z" fill="#4d3519"/>
<path d="M30 46 Q36 42 40 41.5" stroke="#a98554" stroke-width="1.6" fill="none" stroke-linecap="round"/>
<path d="M28 52 L38 56 L29 58.5 Z M52 52 L42 56 L51 58.5 Z" fill="#ffc94a" stroke="#b0700a" stroke-width=".9" stroke-linejoin="round"/>
<path d="M33 64.5 L36 62 L39 64.5 L42 62 L45 64.5 L48 62.5" fill="none" stroke="${L}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="70" cy="40" r="5" fill="#9a63e0" ${oo()}/><circle cx="70" cy="40" r="1.8" fill="#f2d46b"/>
</svg>`);
