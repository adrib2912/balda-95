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
      // Dos hojas detrás
      for (const [x, y, g] of [[52, 46, -0.65], [152, 48, 0.6]]) {
        forma("#2f7d45", () => c.ellipse(x, y, 32, 12, g, 0, 7));
        raya("#8cc77a", 2.5, () => { c.moveTo(x - Math.cos(g) * 24, y - Math.sin(g) * 24); c.lineTo(x + Math.cos(g) * 24, y + Math.sin(g) * 24); });
      }
      // Corona: sépalos que se abren
      const corona = c.createLinearGradient(0, 8, 0, 64);
      corona.addColorStop(0, "#ff9a5c");
      corona.addColorStop(1, "#b51d33");
      for (const [x, giro] of [[76, -0.55], [124, 0.55], [88, -0.22], [112, 0.22], [100, 0]]) {
        c.save();
        c.translate(x, 56);
        c.rotate(giro);
        c.beginPath();
        c.moveTo(-12, 8);
        c.bezierCurveTo(-12, -14, -9, -26, giro * 16, -42);
        c.bezierCurveTo(9, -26, 12, -14, 12, 8);
        c.fillStyle = corona;
        c.fill();
        c.strokeStyle = "#8e1228";
        c.lineWidth = 2;
        c.stroke();
        c.restore();
      }
      // Cuerpo, con hombros y costados suaves
      const piel = c.createRadialGradient(70, 88, 8, 100, 120, 84);
      piel.addColorStop(0, "#ff8468");
      piel.addColorStop(0.35, "#dd2440");
      piel.addColorStop(0.8, "#b10d31");
      piel.addColorStop(1, "#7c0626");
      c.beginPath();
      c.moveTo(80, 58);
      c.bezierCurveTo(48, 60, 26, 88, 28, 122);
      c.bezierCurveTo(30, 160, 62, 188, 100, 188);
      c.bezierCurveTo(138, 188, 170, 160, 172, 122);
      c.bezierCurveTo(174, 88, 152, 60, 120, 58);
      c.quadraticCurveTo(100, 66, 80, 58);
      c.fillStyle = piel;
      c.fill();
      c.save();
      c.clip();
      for (const x of [52, 78]) raya("#ffffff1c", 5, () => { c.moveTo(92, 58); c.quadraticCurveTo(x - 22, 112, x + 6, 188); });
      c.restore();
      // Abertura con la carne y los granos apretados
      const raja = () => {
        c.beginPath();
        c.moveTo(106, 74);
        c.bezierCurveTo(140, 74, 164, 98, 160, 130);
        c.bezierCurveTo(157, 158, 134, 176, 110, 174);
        c.bezierCurveTo(88, 164, 78, 142, 82, 118);
        c.bezierCurveTo(84, 98, 92, 80, 106, 74);
      };
      raja();
      c.fillStyle = "#fff0cd";
      c.fill();
      c.strokeStyle = "#f3a77c";
      c.lineWidth = 4;
      c.stroke();
      c.save();
      raja();
      c.clip();
      for (const [x, y, g] of [[108, 90, 0.1], [127, 90, 0.5], [99, 108, -0.4], [118, 108, 0.1], [138, 106, 0.7], [96, 128, -0.6], [116, 127, 0], [135, 126, 0.5], [151, 124, 0.9], [102, 147, -0.4], [121, 146, 0.1], [140, 144, 0.5], [112, 163, -0.2], [130, 161, 0.3]]) pintarGrano(c, x, y, 9.6, g);
      c.restore();
      c.save();
      c.globalAlpha = 0.6;
      brillo(50, 104, 6, 20, 0.28);
      c.restore();
    },
  };
  dibujos[fruta]();
}
