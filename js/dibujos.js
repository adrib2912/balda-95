
const repetir = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const textoSVG = (t = "") => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const PORTADAS = {
  liso: () => "",
  sol: () => `<circle cx="50" cy="104" r="36"/>`
    + repetir(5, (i) => `<rect x="0" y="${106 + i * 8}" width="100" height="${1.5 + i * 1.1}" fill="var(--c1)"/>`),
  franjas: () => repetir(9, (i) => `<path d="M${-70 + i * 22} 156L${30 + i * 22} 40h11L${-59 + i * 22} 156z"/>`),
  arcos: () => `<g fill="none" stroke="var(--c2)" stroke-width="8">${repetir(5, (i) => `<circle cx="0" cy="156" r="${18 + i * 18}"/>`)}</g>`,
  ondas: () => `<g fill="none" stroke="var(--c2)" stroke-width="7">${repetir(7, (i) =>
    `<path d="M-10 ${58 + i * 16}q15 -18 30 0t30 0t30 0t30 0"/>`)}</g>`,
  damero: () => repetir(24, (i) => {
    const fila = Math.floor(i / 2);
    return fila < 6 ? `<rect x="${(i % 2) * 40 + (fila % 2) * 20}" y="${56 + fila * 20}" width="20" height="20"/>` : "";
  }) + repetir(3, (i) => `<rect x="80" y="${56 + i * 40}" width="20" height="20"/>`),
  puntos: () => repetir(42, (i) =>
    `<circle cx="${10 + (i % 6) * 16}" cy="${54 + Math.floor(i / 6) * 16}" r="${1.5 + Math.floor(i / 6)}"/>`),
  bloques: () => `<path d="M0 156V106a50 50 0 0 1 50 50zM50 106h50a50 50 0 0 1 -50 50zM50 56a50 50 0 0 1 50 50H50z"/>`,
  collage: ({ portada = {}, titulo = "" } = {}) => `
    <g fill="#f4eedf" font-family="Satoshi, system-ui, sans-serif">
      ${(portada.autores || []).slice(0, 2).map((t, i) => `<text x="8" y="${11 + i * 5}" font-size="3.4" font-weight="700" letter-spacing=".45">${textoSVG(t)}</text>`).join("")}
      <g transform="rotate(8 28 56)" fill="var(--c2)">
        ${repetir(42, (i) => `<rect x="${-5 + (i % 7) * 9}" y="${32 + Math.floor(i / 7) * 9}" width="9" height="9" opacity="${(i % 7 + Math.floor(i / 7)) % 2 ? 0 : 1}"/>`)}
      </g>
      <g transform="rotate(-8 76 57)">
        <path d="M52 27L99 26L101 87L51 91L50 49z" fill="#132d20" opacity=".15" transform="translate(1 1)"/>
        <path d="M52 27L99 26L101 87L51 91L50 49z"/>
        <g fill="var(--c2)">${repetir(10, (i) => `<ellipse cx="76" cy="43" rx="4.2" ry="13.2" transform="rotate(${i * 36} 76 56)"/>`)}</g>
        <circle cx="76" cy="56" r="6.8" fill="#b2833f"/><circle cx="76" cy="56" r="4.5" fill="#80582b"/>
        <path d="${repetir(30, (i) => `M${53 + (i * 17) % 44} ${29 + (i * 13) % 58}h.35`)}" stroke="#5d5037" stroke-width=".35" opacity=".15"/>
      </g>
      ${(portada.lineas || [titulo]).slice(0, 3).map((t, i) => `<text x="8" y="${109 + i * 16}" font-family="${i === 1 ? "Georgia, serif" : "Cabinet Grotesk, system-ui, sans-serif"}" font-size="${i === 1 ? 18 : 20}" font-style="${i === 1 ? "italic" : "normal"}" font-weight="${i === 1 ? 400 : 800}" letter-spacing="-.6">${textoSVG(t)}</text>`).join("")}
      <text x="8" y="151" font-size="2.7" font-weight="700" letter-spacing=".25">CARA A</text>
      <text x="93" y="151" font-size="2.5" font-weight="700" text-anchor="end" letter-spacing=".12">${textoSVG(portada.pie)}</text>
    </g>
    <path d="${repetir(100, (i) => `M${(i * 37) % 100} ${(i * 53) % 156}h.4`)}" stroke="#f4eedf" stroke-width=".25" opacity=".11"/>`,
  agua: ({ portada = {}, titulo = "" } = {}) => `
    <g font-family="Satoshi, system-ui, sans-serif">
      ${(portada.autores || []).slice(0, 2).map((t, i) => `<text x="8" y="${11 + i * 5}" font-size="3.4" font-weight="700" letter-spacing=".45">${textoSVG(t)}</text>`).join("")}
      <path d="M50 18c6 9 9.5 14 9.5 19a9.5 9.5 0 0 1 -19 0c0 -5 3.5 -10 9.5 -19z" fill="#f4fbff"/>
      <path d="M46 31a5 5 0 0 0 1.5 7" fill="none" stroke="var(--c1)" stroke-width="1.6" stroke-linecap="round"/>
      <g fill="none" stroke="var(--c2)">${repetir(6, (i) => `<ellipse cx="50" cy="80" rx="${8 + i * 9}" ry="${2.6 + i * 2.9}" stroke-width="${2.4 - i * 0.3}" opacity="${1 - i * 0.13}"/>`)}</g>
      <ellipse cx="50" cy="80" rx="5" ry="1.6" fill="#f4fbff"/>
      <path d="M50 77c-1 -6 0 -10 0 -12M50 77c-4 -4 -7 -6 -9 -6M50 77c4 -4 7 -6 9 -6" fill="none" stroke="#f4fbff" stroke-width="1.4" stroke-linecap="round"/>
      ${[[37, 61, 2.2], [63, 60, 2], [31, 67, 1.4], [70, 66, 1.5], [44, 55, 1.3], [57, 54, 1.4], [25, 74, 1], [76, 73, 1.1]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f4fbff"/>`).join("")}
      ${(portada.lineas || [titulo]).slice(0, 3).map((t, i) => `<text x="8" y="${113 + i * 14}" font-family="${i === 1 ? "Georgia, serif" : "Cabinet Grotesk, system-ui, sans-serif"}" font-size="${i === 1 ? 15 : 20}" font-style="${i === 1 ? "italic" : "normal"}" font-weight="${i === 1 ? 400 : 800}" letter-spacing="-.6">${textoSVG(t)}</text>`).join("")}
      <text x="8" y="151" font-size="2.7" font-weight="700" letter-spacing=".25">CARA A</text>
      <text x="93" y="151" font-size="2.5" font-weight="700" text-anchor="end" letter-spacing=".12">${textoSVG(portada.pie)}</text>
    </g>
    <path d="${repetir(90, (i) => `M${(i * 37) % 100} ${(i * 53) % 156}h.4`)}" stroke="#0b2d6b" stroke-width=".25" opacity=".14"/>`,
  tres: ({ portada = {}, titulo = "" } = {}) => `
    <defs>${["#ff4f7b", "#ffd21f", "#4fc3ff", "#6be08a", "#b9a5ff"].map((c, i) => `<linearGradient id="gris${i}"><stop offset=".25" stop-color="${c}"/><stop offset=".85" stop-color="#3b3b3f"/></linearGradient>`).join("")}</defs>
    <text x="96" y="104" font-family="Cabinet Grotesk, system-ui, sans-serif" font-size="118" font-weight="800" text-anchor="end" letter-spacing="-4" opacity=".95" transform="rotate(-7 70 70)">3</text>
    ${repetir(5, (i) => `<rect x="${8 + (i % 2) * 6}" y="${28 + i * 10}" width="${72 - (i % 3) * 8}" height="6" rx="3" fill="url(#gris${i})"/>`)}
    <g fill="#f4eedf" font-family="Satoshi, system-ui, sans-serif">
      ${(portada.autores || []).slice(0, 2).map((t, i) => `<text x="8" y="${11 + i * 5}" font-size="3.4" font-weight="700" letter-spacing=".45">${textoSVG(t)}</text>`).join("")}
      ${(portada.lineas || [titulo]).slice(0, 3).map((t, i) => `<text x="8" y="${110 + i * 15}" font-family="${i === 1 ? "Georgia, serif" : "Cabinet Grotesk, system-ui, sans-serif"}" font-size="${i === 1 ? 15 : 20}" font-style="${i === 1 ? "italic" : "normal"}" font-weight="${i === 1 ? 400 : 800}" letter-spacing="-.6">${textoSVG(t).replace(/3/g, '<tspan fill="var(--c2)">3</tspan>')}</text>`).join("")}
      <text x="8" y="151" font-size="2.7" font-weight="700" letter-spacing=".25">CARA A</text>
      <text x="93" y="151" font-size="2.5" font-weight="700" text-anchor="end" letter-spacing=".12">${textoSVG(portada.pie)}</text>
    </g>
    <path d="${repetir(100, (i) => `M${(i * 37) % 100} ${(i * 53) % 156}h.4`)}" stroke="#f4eedf" stroke-width=".25" opacity=".1"/>`,
  secreto: ({ portada = {} } = {}) => `
    <g font-family="Cabinet Grotesk, system-ui, sans-serif">
      <text x="8" y="12" font-family="ui-monospace, monospace" font-size="3.6" fill="#f4eedf" letter-spacing=".6">EXPEDIENTE Nº 0007 · CLASIFICADO</text>
      <g transform="rotate(-24 50 40)">
        <rect x="-30" y="34" width="160" height="12" fill="var(--c2)"/>
        <path d="${repetir(20, (i) => `M${-30 + i * 9} 34l6 0l-6 12h-6z`)}" fill="#141414"/>
      </g>
      <g transform="translate(50 74)">
        <rect x="-14" y="-4" width="28" height="22" rx="4" fill="var(--c2)"/>
        <path d="M-9 -4v-7a9 9 0 0 1 18 0v7" fill="none" stroke="var(--c2)" stroke-width="4"/>
        <circle cy="5" r="3.2" fill="#141414"/><rect x="-1.2" y="5" width="2.4" height="7" fill="#141414"/>
      </g>
      <g transform="rotate(-9 50 114)" fill="none" stroke="#e3182d" stroke-width="2">
        <rect x="14" y="101" width="72" height="27" rx="3"/>
        <text x="50" y="112" fill="#e3182d" stroke="none" font-size="9.5" font-weight="800" text-anchor="middle" letter-spacing=".5">${textoSVG((portada.lineas || [])[0] || "")}</text>
        <text x="50" y="123.5" fill="#e3182d" stroke="none" font-size="9.5" font-weight="800" text-anchor="middle" letter-spacing=".5">${textoSVG((portada.lineas || [])[1] || "")}</text>
      </g>
      <text x="50" y="146" font-family="ui-monospace, monospace" font-size="3.4" fill="#f4eedf" text-anchor="middle" letter-spacing=".5">${textoSVG(portada.pie)}</text>
    </g>
    <path d="${repetir(100, (i) => `M${(i * 37) % 100} ${(i * 53) % 156}h.4`)}" stroke="#f4eedf" stroke-width=".25" opacity=".1"/>`,
  granada: ({ portada = {}, titulo = "" } = {}) => {
    const lineas = portada.lineas || [titulo];
    const amano = lineas.slice(0, -1).join(" ");
    const grande = (lineas.at(-1) || "").toUpperCase();
    const tinta = "#2b2350";
    const torres = [[19, 8, 13], [30, 5, 8], [41, 6, 10], [52, 10, 17], [66, 6, 9], [76, 7, 11]];
    const almena = (x, ancho, y) => repetir(Math.floor(ancho / 2), (i) => `<rect x="${x + i * 2}" y="${y - 1.2}" width="1.1" height="1.2"/>`);
    const casas = [[8, 92, 9, 7], [16, 95, 8, 6], [23, 90, 10, 9], [32, 94, 9, 7], [40, 91, 8, 8], [47, 96, 10, 6], [56, 92, 9, 8], [64, 95, 8, 6], [71, 90, 10, 9], [80, 93, 9, 7], [88, 96, 7, 6]];
    return `
    <defs>
      <linearGradient id="anochece" x2="0" y2="1"><stop offset="0" stop-color="#1c2463"/><stop offset=".45" stop-color="#5b3f8f"/><stop offset=".72" stop-color="#e97f86"/><stop offset="1" stop-color="#ffc48a"/></linearGradient>
      <clipPath id="marco"><rect x="7" y="17" width="86" height="86" rx="1.2"/></clipPath>
    </defs>
    <rect width="100" height="156" fill="#f5ead3"/>
    <rect x="3" y="3" width="94" height="150" fill="none" stroke="var(--c1)" stroke-width=".7" stroke-dasharray="2.2 1.2" opacity=".55"/>
    <g clip-path="url(#marco)">
      <rect x="7" y="17" width="86" height="86" fill="url(#anochece)"/>
      <g fill="#fff6dc">${[[14, 46], [30, 36], [33, 22], [44, 28], [58, 21], [64, 33], [88, 41], [12, 40], [50, 36], [38, 41]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 0.35 : 0.55}"/>`).join("")}</g>
      <circle cx="20" cy="30" r="5.5" fill="#fff1c4"/><circle cx="22.6" cy="28.4" r="4.8" fill="#1f2565"/>
      <path d="M7 66L16 57L22 60L31 49L37 54L45 46L53 53L60 48L68 55L76 47L84 54L93 50V80H7z" fill="#a993d1"/>
      <path d="M28.5 51.8L31 49L33.6 51.3L32 52L30.6 51zM42.6 48.4L45 46L47.6 48.3L45.6 49L44.4 48.2zM57.6 50L60 48L62.6 50.2L60.8 50.8zM73.6 49.4L76 47L78.6 49.4L76.8 50.2L75.4 49.5zM89.6 51.8L93 50V52.6L91.2 52.4z" fill="#fbf8ff"/>
      <path d="M7 84Q20 72 34 73Q52 68 68 72Q82 70 93 76V103H7z" fill="#2f4a37"/>
      <g fill="#d98a4e">
        <rect x="15" y="65" width="70" height="6"/>
        ${torres.map(([x, w, h]) => `<rect x="${x}" y="${71 - h}" width="${w}" height="${h}"/>`).join("")}
        ${almena(15, 70, 65)}${torres.map(([x, w, h]) => almena(x, w, 71 - h)).join("")}
      </g>
      <g fill="#b9643a">${torres.map(([x, w, h]) => `<rect x="${x + w - 1.6}" y="${71 - h}" width="1.6" height="${h}"/>`).join("")}</g>
      <g fill="#ffe08a">${torres.map(([x, w, h]) => `<rect x="${x + w / 2 - 0.7}" y="${74 - h}" width="1.2" height="1.8" rx=".5"/>`).join("")}${repetir(9, (i) => `<rect x="${17 + i * 7.6}" y="67.5" width=".9" height="1.3"/>`)}</g>
      <g fill="#1c3527">${[[12, 78, 9], [26, 74, 8], [36, 75, 10], [48, 73, 7], [63, 74, 9], [72, 75, 8], [86, 76, 10]].map(([x, y, h]) => `<ellipse cx="${x}" cy="${y}" rx="1.6" ry="${h / 2}"/>`).join("")}</g>
      ${casas.map(([x, y, w, h]) => `<rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h + 10}" fill="#fbf4e6"/><path d="M${x - w / 2 - 0.8} ${y - h}L${x} ${y - h - 3}L${x + w / 2 + 0.8} ${y - h}z" fill="#c4552e"/><rect x="${x - 1.6}" y="${y - h + 2}" width="1.4" height="1.8" fill="#ffd27a"/><rect x="${x + 1}" y="${y - h + 2}" width="1.4" height="1.8" fill="#e8dcc6"/>`).join("")}
      <rect x="7" y="97" width="86" height="6" fill="#efe3cb"/>
    </g>
    <rect x="7" y="17" width="86" height="86" rx="1.2" fill="none" stroke="#fffaf0" stroke-width="1.3"/>
    <g transform="rotate(6 84 14)">
      <rect x="76" y="5" width="16" height="19" fill="#fffaf0"/>
      <path d="${repetir(8, (i) => `M${76 + i * 2 + 1} 5m-.8 0a.8 .8 0 1 0 1.6 0a.8 .8 0 1 0 -1.6 0M${76 + i * 2 + 1} 24m-.8 0a.8 .8 0 1 0 1.6 0a.8 .8 0 1 0 -1.6 0`)}${repetir(9, (i) => `M76 ${5 + i * 2 + 1}m-.8 0a.8 .8 0 1 0 1.6 0a.8 .8 0 1 0 -1.6 0M92 ${5 + i * 2 + 1}m-.8 0a.8 .8 0 1 0 1.6 0a.8 .8 0 1 0 -1.6 0`)}" fill="#f5ead3"/>
      <rect x="78" y="7" width="12" height="15" fill="#ffd7b0"/>
      <path d="M82.3 11l-.7-1.8 1.3.9.5-1.6.5 1.6 1.3-.9-.7 1.8z" fill="#7d0f2a"/>
      <circle cx="84" cy="15.6" r="4.4" fill="#c4122f"/>
      <path d="M79.6 15.6a4.4 4.4 0 0 0 8.8 0z" fill="#fff0cd"/>
      ${repetir(5, (i) => `<circle cx="${81.3 + i * 1.35}" cy="${17 + (i % 2) * 1.2}" r=".55" fill="#d00a34"/>`)}
    </g>
    <g fill="none" stroke="${tinta}" stroke-width=".5" opacity=".55">
      <circle cx="74" cy="20" r="6.5"/><circle cx="74" cy="20" r="4.8"/>
      <path d="M52 16.5q3 -1.2 6 0t6 0M52 19.5q3 -1.2 6 0t6 0M52 22.5q3 -1.2 6 0t6 0"/>
    </g>
    <text x="74" y="21.2" fill="${tinta}" opacity=".55" font-family="Satoshi, system-ui, sans-serif" font-size="2.6" font-weight="700" text-anchor="middle">GRANADA</text>
    <g font-family="Satoshi, system-ui, sans-serif" fill="${tinta}">
      ${(portada.autores || []).slice(0, 2).map((t, i) => `<text x="7" y="${11 + i * 5}" font-size="3.4" font-weight="700" letter-spacing=".45">${textoSVG(t)}</text>`).join("")}
      <text x="50" y="117" font-family="Georgia, serif" font-size="11" font-style="italic" text-anchor="middle" fill="var(--c1)">${textoSVG(amano)}</text>
      <text x="50.8" y="138.8" font-family="Cabinet Grotesk, system-ui, sans-serif" font-size="20" font-weight="800" text-anchor="middle" textLength="82" lengthAdjust="spacingAndGlyphs" fill="${tinta}">${textoSVG(grande)}</text>
      <text x="50" y="138" font-family="Cabinet Grotesk, system-ui, sans-serif" font-size="20" font-weight="800" text-anchor="middle" textLength="82" lengthAdjust="spacingAndGlyphs" fill="var(--c1)">${textoSVG(grande)}</text>
      <text x="7" y="150" font-size="2.7" font-weight="700" letter-spacing=".25">CARA A</text>
      <text x="93" y="150" font-size="2.5" font-weight="700" text-anchor="end" letter-spacing=".12">${textoSVG(portada.pie)}</text>
    </g>
    <path d="${repetir(100, (i) => `M${(i * 37) % 100} ${(i * 53) % 156}h.4`)}" stroke="#8a6a3a" stroke-width=".25" opacity=".18"/>`;
  },
};

const dibujarPortada = (nombre, cinta) =>
  `<svg viewBox="0 0 100 156" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="100" height="156" fill="var(--c1)"/><g fill="var(--c2)">${(PORTADAS[nombre] || PORTADAS.liso)(cinta)}</g>
  </svg>`;

function dibujarCasete(vertical, titulo = "") {
  const etiqueta = titulo.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const bobina = (x) => `
    <g transform="translate(${x} 130)">
      <circle r="27" fill="#fff"/>
      <g class="bobina">
        <circle r="21" fill="var(--pared)"/>
        <g fill="#fff">${repetir(6, (i) => `<rect x="-3.5" y="-22" width="7" height="10" transform="rotate(${i * 60})"/>`)}</g>
      </g>
    </g>`;
  const tornillo = (x, y) => `<circle cx="${x}" cy="${y}" r="5" fill="#9aa1b1"/>`;
  return `<svg viewBox="0 0 ${vertical ? "252 400" : "400 252"}" aria-hidden="true"><g${vertical ? ' transform="translate(252 0) rotate(90)"' : ""}>
    <rect x="1" y="1" width="398" height="250" rx="14" fill="#f8faff" fill-opacity=".8" stroke="#aeb5c4" stroke-width="2"/>
    <g fill="#33231f"><circle class="rollo-a" cx="122" cy="130" r="70"/><circle class="rollo-b" cx="278" cy="130" r="36"/></g>
    <path d="M60 168L34 232H366L340 168" fill="none" stroke="#33231f" stroke-width="2"/>
    ${bobina(122)}${bobina(278)}
    <rect x="26" y="16" width="348" height="36" rx="4" fill="var(--c1)"/>
    <rect x="310" y="16" width="64" height="36" rx="4" fill="var(--c2)"/>
    <text x="38" y="42" fill="var(--sobre)" font-family="Satoshi, system-ui, sans-serif" font-size="${Math.min(23, 445 / Math.max(1, titulo.length))}" font-weight="700">${etiqueta}</text>
    <text x="342" y="42" fill="#111216" font-family="system-ui, sans-serif" font-size="21" font-weight="700" text-anchor="middle">A</text>
    <path d="M86 251L98 212H302L314 251z" fill="#fff" fill-opacity=".75" stroke="#aeb5c4" stroke-width="2"/>
    ${tornillo(15, 15)}${tornillo(385, 15)}${tornillo(15, 237)}${tornillo(385, 237)}
  </g></svg>`;
}
