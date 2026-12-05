// Dibujos de las portadas y de la cinta (SVG). Cada portada usa los dos colores de su cinta.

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
  // Una gota cae y el agua baila: ondas, gotitas que saltan y el título debajo.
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
  // Colores que se van quedando en gris y un «3» enorme, como el de su título.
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
  // La cinta ultra secreta: carpeta negra precintada con cinta de peligro, candado y sello rojo.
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
  // Ya descubierta: una granada abierta sobre el atardecer, con la Alhambra al fondo.
  granada: ({ portada = {}, titulo = "" } = {}) => `
    <defs><linearGradient id="tarde" x2="0" y2="1"><stop offset="0" stop-color="#ffb36b"/><stop offset="1" stop-color="var(--c1)"/></linearGradient></defs>
    <rect width="100" height="92" fill="url(#tarde)"/>
    <circle cx="74" cy="30" r="11" fill="#ffe3a8" opacity=".9"/>
    <path d="M0 74l10-6 8 3 6-9 9 5 10-4 6-8 4 4h6v-6h4v6l8 3 10-5 9 6V92H0z" fill="#7d0f2a" opacity=".55"/>
    <path d="M24 70h18v-7h3v-5h3v5h8v-9h3v9h12v14H24z" fill="#5e0b20" opacity=".8"/>
    <g transform="translate(50 62)">
      <path d="M-6-27l-3-8 5 4 2-7 2 7 5-4-3 8z" fill="#8e1228"/>
      <circle r="24" fill="#c4122f"/><circle r="24" fill="url(#tarde)" opacity=".18"/>
      <path d="M-24 0a24 24 0 0 0 48 0z" fill="#fff0cd"/>
      ${repetir(14, (i) => `<ellipse cx="${-17 + (i % 7) * 5.7}" cy="${5 + Math.floor(i / 7) * 6 + (i % 2) * 2}" rx="2.4" ry="3" fill="#d00a34"/>`)}
      <path d="M-24 0a24 24 0 0 0 48 0" fill="none" stroke="#9c0c2c" stroke-width="2.2"/>
    </g>
    <g fill="#f4eedf" font-family="Satoshi, system-ui, sans-serif">
      ${(portada.autores || []).slice(0, 2).map((t, i) => `<text x="8" y="${11 + i * 5}" font-size="3.4" font-weight="700" letter-spacing=".45" fill="#5e0b20">${textoSVG(t)}</text>`).join("")}
      ${(portada.lineas || [titulo]).slice(0, 3).map((t, i) => `<text x="8" y="${112 + i * 14}" font-family="${i === 1 ? "Georgia, serif" : "Cabinet Grotesk, system-ui, sans-serif"}" font-size="${i === 1 ? 14 : 17}" font-style="${i === 1 ? "italic" : "normal"}" font-weight="${i === 1 ? 400 : 800}" letter-spacing="-.6">${textoSVG(t)}</text>`).join("")}
      <text x="8" y="151" font-size="2.7" font-weight="700" letter-spacing=".25">CARA A</text>
      <text x="93" y="151" font-size="2.5" font-weight="700" text-anchor="end" letter-spacing=".12">${textoSVG(portada.pie)}</text>
    </g>`,
};

const dibujarPortada = (nombre, cinta) =>
  `<svg viewBox="0 0 100 156" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="100" height="156" fill="var(--c1)"/><g fill="var(--c2)">${(PORTADAS[nombre] || PORTADAS.liso)(cinta)}</g>
  </svg>`;

// Casete transparente. Se dibuja tumbado (400 x 252), como entra en el radiocasete;
// en vertical, como va en la caja, es el mismo dibujo girado.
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
