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
