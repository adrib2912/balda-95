// Dibujos planos de las frutas, en casillas de 200 x 200. Los usan la tragaperras y los vales de papel.
const TINTA = "#1b1d22";

// Un grano: gota de rubí con su brillo y su pepita al trasluz.
export function pintarGrano(c, x, y, r, giro = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(giro);
  const g = c.createRadialGradient(-r * 0.25, -r * 0.35, r * 0.1, 0, 0, r * 1.25);
  g.addColorStop(0, "#ff6f7d");
  g.addColorStop(0.35, "#e0143a");
  g.addColorStop(1, "#7d0420");
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(0, -r * 1.2);
  c.bezierCurveTo(r * 0.85, -r * 0.85, r * 1.05, r * 0.2, r * 0.62, r * 0.8);
  c.quadraticCurveTo(0, r * 1.2, -r * 0.62, r * 0.8);
  c.bezierCurveTo(-r * 1.05, r * 0.2, -r * 0.85, -r * 0.85, 0, -r * 1.2);
  c.fill();
  c.fillStyle = "#ffffffd9";
  c.beginPath();
  c.ellipse(-r * 0.32, -r * 0.4, r * 0.15, r * 0.3, 0.4, 0, 7);
  c.fill();
  c.restore();
}

export function pintarFruta(c, fruta) {
  const forma = (color, trazo) => {
    c.beginPath();
    trazo();
    c.fillStyle = color;
    c.fill();
  };
  const bola = (color, x, y, r) => forma(color, () => c.arc(x, y, r, 0, 7));
  const raya = (color, ancho, trazo) => {
    c.beginPath();
    trazo();
    Object.assign(c, { strokeStyle: color, lineWidth: ancho, lineCap: "round" });
    c.stroke();
  };
  const hoja = (x, y, giro) => forma("#3f9b4f", () => c.ellipse(x, y, 24, 11, giro, 0, 7));
  const brillo = (x, y, rx, ry, giro = 0.6) => forma("#ffffff8c", () => c.ellipse(x, y, rx, ry, giro, 0, 7));
  const dibujos = {
    manzana() {
      raya("#6b4226", 9, () => { c.moveTo(100, 66); c.quadraticCurveTo(98, 44, 110, 30); });
      hoja(132, 44, -0.5);
      forma("#e3202f", () => {
        c.moveTo(100, 66);
        c.bezierCurveTo(130, 42, 172, 60, 166, 108);
        c.bezierCurveTo(162, 150, 128, 182, 100, 168);
        c.bezierCurveTo(72, 182, 38, 150, 34, 108);
        c.bezierCurveTo(28, 60, 70, 42, 100, 66);
      });
      brillo(62, 92, 9, 20);
    },
    platano() {
      forma("#ffd21f", () => {
        c.moveTo(46, 40);
        c.bezierCurveTo(52, 110, 100, 146, 168, 136);
        c.bezierCurveTo(160, 176, 92, 184, 52, 142);
        c.bezierCurveTo(26, 112, 24, 70, 32, 42);
      });
      raya("#e0a800", 6, () => { c.moveTo(42, 66); c.bezierCurveTo(52, 122, 98, 160, 152, 150); });
      raya(TINTA, 14, () => { c.moveTo(38, 42); c.lineTo(38, 32); });
      bola(TINTA, 166, 138, 7);
    },
    uvas() {
      raya("#6b4226", 8, () => { c.moveTo(100, 60); c.lineTo(104, 26); });
      hoja(130, 42, -0.3);
      for (const [x, y] of [[58, 74], [100, 72], [142, 74], [78, 108], [122, 108], [100, 142], [60, 106], [140, 106], [82, 140], [118, 140], [100, 170]]) {
        bola("#5b2a9c", x, y, 24);
        bola("#8a4fd6", x - 1, y - 2, 20);
        brillo(x - 7, y - 9, 4, 6);
      }
    },
    limon() {
      c.save();
      c.translate(100, 106);
      c.rotate(-0.5);
      forma("#ffe03a", () => { c.ellipse(0, 0, 68, 50, 0, 0, 7); });
      forma("#ffe03a", () => { c.ellipse(70, 0, 16, 13, 0, 0, 7); c.ellipse(-68, 0, 14, 12, 0, 0, 7); });
      brillo(-22, -24, 24, 8, -0.2);
      c.restore();
      hoja(46, 152, 0.9);
    },
    cereza() {
      raya("#3f9b4f", 8, () => { c.moveTo(66, 128); c.quadraticCurveTo(76, 70, 124, 34); c.quadraticCurveTo(132, 80, 138, 120); });
      hoja(142, 40, 0.3);
      bola("#c30f34", 64, 140, 33);
      bola("#c30f34", 138, 134, 33);
      brillo(52, 128, 7, 11);
      brillo(126, 122, 7, 11);
    },
    granada() {
      // Una entera con su corona y, delante, media abierta con los granos: así no se confunde con una manzana o un tomate.
      const piel = (cx, cy, r) => {
        const g = c.createRadialGradient(cx - r * 0.4, cy - r * 0.45, r * 0.1, cx, cy, r * 1.05);
        g.addColorStop(0, "#ff8a73");
        g.addColorStop(0.3, "#e3263f");
        g.addColorStop(0.78, "#b40f30");
        g.addColorStop(1, "#7a0624");
        return g;
      };
      // Corona: cuello corto y seis sépalos en punta que se abren hacia fuera
      const corona = (cx, y, s) => {
        c.save();
        c.translate(cx, y);
        c.scale(s, s);
        const g = c.createLinearGradient(0, -34, 0, 10);
        g.addColorStop(0, "#d8503c");
        g.addColorStop(1, "#8e1228");
        c.fillStyle = g;
        c.strokeStyle = "#6d0c20";
        c.lineWidth = 2.2;
        c.beginPath();
        c.moveTo(-15, 10);
        c.lineTo(-13, -8);
        for (const [x, y2] of [[-26, -30], [-9, -14], [-11, -38], [0, -17], [11, -38], [9, -14], [26, -30]]) c.lineTo(x, y2);
        c.lineTo(13, -8);
        c.lineTo(15, 10);
        c.closePath();
        c.fill();
        c.stroke();
        c.fillStyle = "#4a0716"; // la boca de la corona
        c.beginPath();
        c.ellipse(0, -11, 7, 3, 0, 0, 7);
        c.fill();
        c.restore();
      };
      // La entera, algo achatada y con hombros
      corona(86, 52, 1);
      c.beginPath();
      c.moveTo(72, 58);
      c.bezierCurveTo(36, 62, 22, 92, 24, 116);
      c.bezierCurveTo(26, 152, 54, 172, 86, 172);
      c.bezierCurveTo(118, 172, 148, 152, 150, 116);
      c.bezierCurveTo(152, 92, 136, 62, 100, 58);
      c.quadraticCurveTo(86, 64, 72, 58);
      c.fillStyle = piel(86, 114, 64);
      c.fill();
      c.save();
      c.clip();
      for (const [x, y, r, k] of [[120, 96, 26, "#f6b35a33"], [52, 150, 20, "#ffd07033"], [102, 150, 16, "#6a031c40"]]) forma(k, () => c.arc(x, y, r, 0, 7));
      for (let i = 0; i < 26; i++) forma("#ffd9b066", () => c.arc(34 + ((i * 37) % 110), 70 + ((i * 53) % 96), 1.3, 0, 7)); // pecas
      c.restore();
      brillo(48, 98, 7, 22, 0.3);
      // Media granada abierta, delante a la derecha: corteza, carne clara, tabiques y granos
      c.save();
      c.translate(140, 146);
      c.rotate(-0.18);
      forma("#9c0c2c", () => c.ellipse(0, 3, 46, 40, 0, 0, 7));
      forma("#fff0cd", () => c.ellipse(0, 0, 42, 36, 0, 0, 7));
      c.save();
      c.beginPath();
      c.ellipse(0, 0, 38, 32, 0, 0, 7);
      c.clip();
      for (let gajo = 0; gajo < 6; gajo++) {
        const a0 = (gajo / 6) * Math.PI * 2 + 0.3;
        for (let k = 0; k < 4; k++) {
          const r = 12 + (k % 2) * 13 + (k > 1 ? 6 : 0);
          const a1 = a0 + (k > 1 ? 0.5 : 0.22);
          pintarGrano(c, Math.cos(a1) * r * 1.1, Math.sin(a1) * r * 0.95, 7, a1 + Math.PI / 2);
        }
      }
      c.restore();
      Object.assign(c, { strokeStyle: "#f7d9a8", lineWidth: 2.2 });
      for (let gajo = 0; gajo < 6; gajo++) {
        const a0 = (gajo / 6) * Math.PI * 2 + 0.3;
        c.beginPath();
        c.moveTo(Math.cos(a0) * 5, Math.sin(a0) * 5);
        c.lineTo(Math.cos(a0) * 38, Math.sin(a0) * 32);
        c.stroke();
      }
      c.restore();
    },
  };
  dibujos[fruta]();
}
