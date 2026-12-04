// Los recortables de la maqueta: una lámina con todas las fachadas, tejados y árboles dibujados a tinta,
// y otra igual con solo lo que se enciende de noche.
import * as THREE from "three";
import { crearAzar } from "./escena3d.js";

const LADO = 2048;
const CELDA = 256;
const TINTA = "#4b3527";
const CANTO = "#fbf1dc"; // el borde claro del papel cortado

// Nombre de cada dibujo y su casilla en la lámina.
const CASILLAS = {
  casa0: 0, casa1: 1, casa2: 2, casa3: 3, casa4: 4, casa5: 5, lado0: 6, lado1: 7,
  teja: 8, cal: 9, adoquin: 10, piedra: 11, tapial: 12, torre: 13, comares: 14, carlos: 15,
  partal: 16, campanario: 17, alcazaba: 18, palacio: 19, arbol0: 20, arbol1: 21, arbol2: 22, cipres: 23,
  rio: 24, farol: 25, madera: 26, nube: 28, luna: 29, sol: 30, estrella: 31,
  clara: 32, tajo: 33, empedrado: 34, letrero: 35, fajalauza: 36, sanpedro: 37, geranio: 38,
};
// Esquinas de un dibujo en la textura: [u0, v0, u1, v1], de abajo a la izquierda a arriba a la derecha.
export function casilla(nombre) {
  const n = CASILLAS[nombre];
  const m = 2.5;
  const x = (n % 8) * CELDA;
  const y = Math.floor(n / 8) * CELDA;
  return [(x + m) / LADO, 1 - (y + CELDA - m) / LADO, (x + CELDA - m) / LADO, 1 - (y + m) / LADO];
}

export function dibujarLamina() {
  const azar = crearAzar(5);
  const lienzo = () => Object.assign(document.createElement("canvas"), { width: LADO, height: LADO }).getContext("2d");
  const c = lienzo();
  const luz = lienzo();
  luz.fillStyle = "#000";
  luz.fillRect(0, 0, LADO, LADO);

  const dibujo = (nombre, hacer) => {
    const n = CASILLAS[nombre];
    for (const k of [c, luz]) {
      k.save();
      k.translate((n % 8) * CELDA, Math.floor(n / 8) * CELDA);
      k.beginPath();
      k.rect(0, 0, CELDA, CELDA);
      k.clip();
      k.lineJoin = k.lineCap = "round";
    }
    hacer();
    c.restore();
    luz.restore();
  };
  const fondo = (color) => { c.fillStyle = color; c.fillRect(0, 0, CELDA, CELDA); };
  const caja = (color, x, y, w, h, tinta = 2.5) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
    if (tinta) { c.strokeStyle = TINTA; c.lineWidth = tinta; c.strokeRect(x, y, w, h); }
  };
  const raya = (x0, y0, x1, y1, ancho = 2, color = TINTA) => {
    c.strokeStyle = color;
    c.lineWidth = ancho;
    c.beginPath();
    c.moveTo(x0, y0);
    c.quadraticCurveTo((x0 + x1) / 2 + azar(-1.5, 1.5), (y0 + y1) / 2 + azar(-1.5, 1.5), x1, y1);
    c.stroke();
  };
  const borde = () => {
    c.strokeStyle = CANTO;
    c.lineWidth = 12;
    c.strokeRect(0, 0, CELDA, CELDA);
    c.strokeStyle = TINTA;
    c.lineWidth = 2;
    c.strokeRect(7, 7, CELDA - 14, CELDA - 14);
  };
  const manchas = (n, colores, t = 16) => {
    for (let i = 0; i < n; i++) {
      c.globalAlpha = azar(0.08, 0.24);
      c.fillStyle = colores[i % colores.length];
      c.beginPath();
      c.ellipse(azar(0, CELDA), azar(0, CELDA), azar(t * 0.4, t * 1.7), azar(t * 0.3, t), azar(0, 3), 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
  };
  const hueco = (k, x, y, w, h, arco) => {
    k.beginPath();
    if (arco) {
      k.moveTo(x, y + h);
      k.lineTo(x, y + w / 2);
      k.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
      k.lineTo(x + w, y + h);
      k.closePath();
    } else k.rect(x, y, w, h);
  };
  // Ventana o puerta. brilla: cuánto se enciende de noche, de 0 a 1.
  const ventana = (x, y, w, h, { arco = false, brilla = 1, marco = "#f7ead0", cristal = "#4a4655", cruz = true, postigo = null } = {}) => {
    if (postigo) for (const px of [x - w * 0.52, x + w * 1.02]) {
      caja(postigo, px, y, w * 0.5, h, 2);
      for (let k = y + 6; k < y + h - 3; k += 6) raya(px + 2, k, px + w * 0.5 - 2, k, 1);
    }
    hueco(c, x - 4, y - 4, w + 8, h + 8, arco);
    c.fillStyle = marco;
    c.fill();
    c.strokeStyle = TINTA;
    c.lineWidth = 2;
    c.stroke();
    hueco(c, x, y, w, h, arco);
    c.fillStyle = cristal;
    c.fill();
    c.stroke();
    if (brilla > 0) {
      hueco(luz, x, y, w, h, arco);
      const g = luz.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, `rgba(255, 196, 92, ${brilla})`);
      g.addColorStop(1, `rgba(255, 150, 48, ${brilla})`);
      luz.fillStyle = g;
      luz.fill();
    }
    if (cruz) for (const [k, color] of [[c, marco], [luz, "#000"]]) {
      k.strokeStyle = color;
      k.lineWidth = 3;
      k.beginPath();
      k.moveTo(x + w / 2, y);
      k.lineTo(x + w / 2, y + h);
      k.moveTo(x, y + h * 0.5);
      k.lineTo(x + w, y + h * 0.5);
      k.stroke();
    }
  };
  const balcon = (x, y, w) => {
    caja("#3d3030", x, y, w, 4, 0);
    for (let k = x; k <= x + w; k += 7) raya(k, y, k, y + 24, 2, "#3d3030");
    raya(x, y + 24, x + w, y + 24, 4, "#3d3030");
    for (let k = x + 5; k < x + w; k += 11) maceta(k, y + 4);
  };
  const maceta = (x, y) => {
    c.fillStyle = "#4f7d3c";
    c.beginPath();
    c.arc(x, y - 4, 7, 0, 7);
    c.fill();
    for (let i = 0; i < 4; i++) {
      c.fillStyle = ["#e2395a", "#f06a86", "#ffd21f"][Math.floor(azar(0, 2.99))];
      c.beginPath();
      c.arc(x + azar(-6, 6), y - 5 + azar(-5, 4), 2.6, 0, 7);
      c.fill();
    }
  };
  const puerta = (x, w, h, color) => {
    ventana(x, 244 - h, w, h, { arco: true, brilla: 0, marco: "#d9b98c", cristal: color, cruz: false });
    raya(x + w / 2, 246 - h, x + w / 2, 244, 2);
  };
  const tejadillo = (y) => {
    for (let x = 0; x < CELDA; x += 16) {
      c.fillStyle = x % 32 ? "#b5725a" : "#a5614a";
      c.beginPath();
      c.arc(x + 8, y, 8, 0, Math.PI);
      c.fill();
      c.strokeStyle = TINTA;
      c.lineWidth = 1.5;
      c.stroke();
    }
  };

  /* ---------- Casas blancas ---------- */

  const verde = "#54785a";
  const azul = "#4f7191";
  const marron = "#8a5a36";
  const casa = (nombre, cal, zocalo, hacer) => dibujo(nombre, () => {
    fondo(cal);
    manchas(16, ["#d9c3a0", "#cfae8a", "#ffffff"]);
    if (zocalo) caja(zocalo, 0, 216, CELDA, 40, 2);
    hacer();
    tejadillo(12);
    borde();
  });
  casa("casa0", "#fff6e6", "#d8a878", () => {
    ventana(38, 48, 34, 48, { postigo: verde });
    ventana(172, 48, 34, 48, { postigo: verde });
    balcon(22, 98, 66);
    balcon(156, 98, 66);
    ventana(40, 154, 32, 40, { brilla: 0.75 });
    puerta(150, 50, 92, marron);
  });
  casa("casa1", "#fffaf0", "#7fa0b8", () => {
    for (const x of [30, 108, 186]) ventana(x, 48, 34, 50, { brilla: x === 108 ? 0 : 1 });
    balcon(92, 100, 68);
    puerta(98, 56, 98, azul);
    ventana(28, 152, 32, 38);
    ventana(192, 152, 32, 38, { brilla: 0.5 });
  });
  casa("casa2", "#fbe9cd", null, () => {
    for (const x of [34, 98, 162]) ventana(x, 40, 46, 56, { arco: true, cruz: false, brilla: 0.9 });
    raya(10, 108, 246, 108, 4, marron);
    puerta(40, 52, 96, verde);
    ventana(144, 148, 46, 48, { postigo: marron });
  });
  casa("casa3", "#fff3e2", "#c98a5e", () => {
    ventana(106, 42, 40, 54, { postigo: azul });
    ventana(30, 50, 26, 34, { brilla: 0.6 });
    ventana(200, 50, 26, 34, { brilla: 0 });
    for (let i = 0; i < 3; i++) { maceta(44 + i * 20, 140); maceta(172 + i * 20, 152); }
    puerta(98, 56, 100, "#7a3f2c");
    ventana(30, 162, 34, 36);
  });
  casa("casa4", "#f9ddba", "#b97a53", () => {
    for (const x of [38, 168]) ventana(x, 44, 42, 58, { postigo: marron, brilla: x === 38 ? 1 : 0.7 });
    balcon(14, 104, 92);
    for (const x of [28, 104, 180]) ventana(x, 152, 44, 92, { arco: true, cruz: false, brilla: 0.85 });
  });
  casa("casa5", "#ffffff", "#e3cfae", () => {
    for (const x of [28, 80, 132, 184]) ventana(x, 46, 32, 40, { brilla: x % 3 ? 0.9 : 0 });
    ventana(34, 136, 46, 56, { postigo: verde, brilla: 1 });
    puerta(156, 56, 100, verde);
    for (let i = 0; i < 26; i++) maceta(128 + azar(-12, 14), 110 + i * 5.2);
  });
  casa("lado0", "#fdf0dc", null, () => ventana(104, 70, 34, 44, { postigo: marron }));
  casa("lado1", "#fff8ec", "#d8a878", () => { ventana(50, 60, 30, 40); ventana(164, 136, 30, 40, { brilla: 0.7 }); });

  dibujo("teja", () => {
    fondo("#a9664a");
    for (let y = -4; y < CELDA; y += 22) for (let x = 0; x < CELDA; x += 16) {
      c.fillStyle = ["#b5725a", "#a5614a", "#c08468", "#96563f"][Math.floor(azar(0, 3.99))];
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x, y + 18);
      c.arc(x + 8, y + 18, 8, Math.PI, 0, true);
      c.lineTo(x + 16, y);
      c.fill();
      c.strokeStyle = "#6d2f1f";
      c.lineWidth = 1.6;
      c.stroke();
    }
    borde();
  });
  dibujo("cal", () => { fondo("#fff4e0"); manchas(14, ["#d9c3a0", "#ffffff"]); borde(); });

  /* ---------- Suelos y muros ---------- */

  dibujo("adoquin", () => {
    fondo("#b9a78c");
    for (let y = 0; y < CELDA; y += 16) for (let x = -12; x < CELDA; x += 24) caja(["#d6c5a6", "#cab795", "#dfd0b3", "#c2ad8b"][Math.floor(azar(0, 3.99))], x + ((y / 16) % 2) * 12, y, 23, 15, 1.2);
  });
  dibujo("piedra", () => {
    fondo("#b99a74");
    for (let y = 0; y < CELDA; y += 32) for (let x = -24; x < CELDA; x += 52) caja(["#d9be96", "#cfb188", "#e2caa4", "#c6a67c"][Math.floor(azar(0, 3.99))], x + ((y / 32) % 2) * 26, y, 50, 31, 2);
  });
  const ladrillo = (color, tonos) => {
    fondo(color);
    manchas(44, tonos, 26);
    for (let y = 22; y < CELDA; y += 22) raya(0, y, CELDA, y + azar(-1, 1), 1, "#8a4d31");
  };
  const ROJIZO = ["#b07f62", "#e3bd9c", "#bd8d6f", "#ecd0b2"];
  dibujo("tapial", () => { ladrillo("#cd9d7c", ROJIZO); borde(); });
  dibujo("torre", () => {
    ladrillo("#d0a282", ROJIZO);
    for (const [x, y] of [[112, 60], [112, 136]]) ventana(x, y, 30, 46, { arco: true, cruz: false, marco: "#e9b487" });
    borde();
  });
  dibujo("alcazaba", () => {
    ladrillo("#c99a7a", ROJIZO);
    for (const [x, y] of [[70, 62], [160, 62], [115, 140]]) ventana(x, y, 22, 36, { arco: true, cruz: false, marco: "#e2a677", brilla: 0.8 });
    borde();
  });
  dibujo("comares", () => {
    ladrillo("#d6a988", ROJIZO);
    for (const x of [44, 108, 172]) {
      ventana(x - 2, 112, 18, 52, { arco: true, cruz: false, marco: "#f0c69c" });
      ventana(x + 22, 112, 18, 52, { arco: true, cruz: false, marco: "#f0c69c" });
      c.strokeStyle = TINTA;
      c.strokeRect(x - 10, 98, 58, 72);
    }
    for (let x = 34; x < 220; x += 40) ventana(x, 44, 16, 26, { arco: true, cruz: false, marco: "#f0c69c", brilla: 0.8 });
    borde();
  });
  dibujo("palacio", () => {
    ladrillo("#dcb593", ["#f3cfa9", "#cc8a5c", "#dba176"]);
    for (let x = 22; x < 230; x += 44) ventana(x, 58, 24, 46, { arco: true, cruz: false, marco: "#f7dfbd" });
    for (let x = 44; x < 210; x += 66) ventana(x, 150, 26, 40, { brilla: 0.7, marco: "#f7dfbd" });
    tejadillo(12);
    borde();
  });
  dibujo("partal", () => {
    ladrillo("#e9bb90", ["#f3cfa9", "#cc8a5c"]);
    for (let i = 0; i < 5; i++) ventana(17 + i * 46, i === 2 ? 64 : 84, 36, 172, { arco: true, cruz: false, marco: "#f9e4c6", cristal: "#6a4536", brilla: 0.9 });
    borde();
  });
  dibujo("carlos", () => {
    fondo("#dcbd92");
    for (let y = 132; y < CELDA; y += 20) for (let x = -10; x < CELDA; x += 30) caja(["#d8b688", "#cfab7b", "#e3c69c"][Math.floor(azar(0, 2.99))], x + ((y / 20) % 2 > 1 ? 15 : 0), y, 28, 18, 1.5);
    caja("#efdcb9", 0, 118, CELDA, 12, 2);
    caja("#efdcb9", 0, 14, CELDA, 14, 2);
    for (let i = 0; i < 6; i++) {
      const x = 16 + i * 41;
      ventana(x, 56, 20, 46, { brilla: i % 2 ? 0.9 : 0.5 });
      ventana(x, 160, 20, 36, { brilla: i % 3 ? 0 : 0.7 });
      if (i) caja("#f2e2c4", x - 16, 30, 7, 88, 1.5);
    }
    borde();
  });
  dibujo("campanario", () => {
    ladrillo("#e2c39c", ["#f2dcbc", "#c9a57e"]);
    for (const y of [24, 92]) for (const x of [46, 144]) ventana(x, y, 64, 54, { arco: true, cruz: false, marco: "#f2d3ab" });
    for (const y of [12, 84, 158]) caja("#efcfa5", 0, y, CELDA, 7, 1.5);
    ventana(112, 186, 30, 40, { brilla: 0 });
    borde();
  });
  dibujo("rio", () => {
    fondo("#7fb0b5");
    for (let i = 0; i < 50; i++) {
      const [x, y] = [azar(-20, 250), azar(4, 252)];
      raya(x, y, x + azar(24, 70), y + azar(-3, 3), azar(1.5, 5), ["#a7d0cf", "#5f96a1", "#d7ece4"][i % 3]);
    }
  });
  dibujo("farol", () => {
    fondo("#ffe2a0");
    luz.fillStyle = "#ffc765";
    luz.fillRect(0, 0, CELDA, CELDA);
  });
  dibujo("madera", () => { fondo("#3f342f"); manchas(10, ["#6a5648", "#1f1a18"]); });

  /* ---------- Recortados: árboles, nubes y lo que cuelga del cielo ---------- */

  // Silueta con su borde de papel claro y su línea de tinta.
  const recorte = (color, trazo) => {
    c.beginPath();
    trazo(c);
    c.closePath();
    c.strokeStyle = CANTO;
    c.lineWidth = 13;
    c.stroke();
    c.fillStyle = color;
    c.fill();
    c.strokeStyle = TINTA;
    c.lineWidth = 2;
    c.stroke();
  };
  const ondas = (cx, cy, rx, ry, n, hondo = 0.1) => {
    for (let i = 0; i <= 90; i++) {
      const a = (i / 90) * Math.PI * 2;
      const r = 1 - hondo * (1 - Math.abs(Math.sin((a * n) / 2)));
      c.lineTo(cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r);
    }
  };
  const hojas = (n, colores, dentro) => {
    for (let i = 0; i < n; i++) {
      const a = azar(0, Math.PI * 2);
      const r = Math.sqrt(azar(0, 0.82));
      const [x, y] = dentro(Math.cos(a) * r, Math.sin(a) * r);
      c.fillStyle = colores[i % colores.length];
      c.beginPath();
      c.ellipse(x, y, azar(8, 13), azar(4, 6), azar(0, 3), 0, 7);
      c.fill();
      c.strokeStyle = "#0000002e";
      c.lineWidth = 1.2;
      c.stroke();
    }
  };
  const arbol = (nombre, color, tonos) => dibujo(nombre, () => {
    recorte("#7a5238", () => { c.moveTo(114, 254); c.lineTo(122, 150); c.lineTo(136, 150); c.lineTo(144, 254); });
    recorte(color, () => ondas(128, 104, 108, 94, 11));
    hojas(95, tonos, (x, y) => [128 + x * 104, 104 + y * 90]);
    for (const [x, y] of [[84, 76], [172, 82], [128, 44]]) raya(128, 190, x, y, 4, "#7a5238");
  });
  arbol("arbol0", "#5d7a49", ["#759159", "#4b673e", "#86a066", "#405a38"]);
  arbol("arbol1", "#728a4d", ["#8ba25e", "#5c7642", "#9eb06c", "#50693c"]);
  arbol("arbol2", "#b98548", ["#cfa055", "#a56d3f", "#d8b56a", "#94803f"]);
  dibujo("cipres", () => {
    recorte("#7a5238", () => { c.moveTo(118, 254); c.lineTo(120, 220); c.lineTo(136, 220); c.lineTo(138, 254); });
    recorte("#3f6444", () => { c.moveTo(128, 8); c.bezierCurveTo(172, 80, 178, 190, 154, 236); c.lineTo(102, 236); c.bezierCurveTo(78, 190, 84, 80, 128, 8); });
    for (let i = 0; i < 48; i++) {
      const y = azar(40, 226);
      const x = 128 + azar(-1, 1) * 34 * Math.min(1, y / 130);
      raya(x, y, x + azar(-3, 3), y - 20, 4, ["#567d53", "#2f5038", "#6b8f5c"][i % 3]);
    }
  });
  // Las torres más claras: la Vela y el Homenaje
  dibujo("clara", () => {
    ladrillo("#e6cba9", ["#f5e2c6", "#cfa983", "#d9b892"]);
    for (const [x, y, w] of [[70, 70, 24], [162, 70, 24], [116, 150, 24]]) ventana(x, y, w, 40, { arco: true, cruz: false, marco: "#f5e0c2", brilla: 0.8 });
    borde();
  });
  // El corte de tierra que baja de la Alcazaba al Darro
  dibujo("tajo", () => {
    recorte("#cf9b6d", () => { for (const [x, y] of [[92, 16], [128, 8], [164, 20], [178, 70], [206, 120], [214, 180], [244, 250], [12, 250], [34, 196], [58, 150], [64, 90], [84, 56]]) c.lineTo(x, y); });
    for (let i = 0; i < 34; i++) {
      const u = azar(-1, 1);
      const y = azar(30, 190);
      raya(128 + u * (26 + y * 0.22), y, 128 + u * (40 + y * 0.36) + azar(-4, 4), y + azar(24, 56), azar(1.5, 5), ["#b07a50", "#e2b88c", "#a06c46", "#ecc9a2"][i % 4]);
    }
    for (const [x, y, r] of [[72, 226, 17], [186, 214, 15], [130, 238, 19], [108, 120, 9]]) { c.fillStyle = "#6f8a4e"; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.lineWidth = 1.5; c.strokeStyle = TINTA; c.stroke(); }
  });
  // Campanario mudéjar del barrio
  dibujo("sanpedro", () => {
    ladrillo("#c98b66", ["#b37552", "#dfae88"]);
    for (const y of [26, 112]) ventana(86, y, 84, 66, { arco: true, cruz: false, marco: "#f0d5b0", brilla: 0.8 });
    for (const y of [12, 100, 190]) caja("#f0dcbb", 0, y, CELDA, 8, 1.5);
    borde();
  });
  // Empedrado granadino: cantos blancos y negros que dibujan una flor de granado
  dibujo("empedrado", () => {
    fondo("#8d8577");
    const negro = (x, y) => {
      const [px, py] = [x - 128, y - 128];
      const r = Math.hypot(px, py);
      const a = Math.atan2(py, px);
      const petalo = 62 + 26 * Math.cos(a * 4);
      const esquina = Math.hypot(Math.abs(px) - 128, Math.abs(py) - 128);
      return Math.abs(r - petalo) < 7 || r < 17 || Math.abs(Math.abs(px) + Math.abs(py) - 124) < 7 || Math.abs(esquina - 34) < 6;
    };
    for (let y = 4; y < CELDA; y += 8) for (let x = (y % 16 < 8 ? 4 : 0); x < CELDA + 4; x += 8.2) {
      c.fillStyle = negro(x, y) ? ["#3f3d42", "#4d4a4e", "#35343a"][Math.floor(azar(0, 2.99))] : ["#f0e7d5", "#e2d7c1", "#f8f1e3", "#d8ccb5"][Math.floor(azar(0, 3.99))];
      c.beginPath();
      c.ellipse(x + azar(-0.8, 0.8), y + azar(-0.8, 0.8), 3.9, 3.2, azar(0, 3), 0, 7);
      c.fill();
    }
  });
  // Cerámica de Fajalauza: azul y verde sobre blanco, con su granada
  const granadita = (x, y, r, color) => {
    c.strokeStyle = color;
    c.fillStyle = color;
    c.lineWidth = r * 0.16;
    c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(x - r * 0.4, y - r * 1.5); c.lineTo(x - r * 0.2, y - r * 0.9); c.lineTo(x + r * 0.2, y - r * 0.9); c.lineTo(x + r * 0.4, y - r * 1.5); c.lineTo(x, y - r * 1.15); c.closePath(); c.fill();
    for (const [dx, dy] of [[-0.35, -0.2], [0.35, -0.2], [0, 0.1], [-0.3, 0.45], [0.3, 0.45]]) { c.beginPath(); c.arc(x + dx * r, y + dy * r, r * 0.15, 0, 7); c.fill(); }
  };
  const AZUL = "#2f5da8";
  const VERDOSO = "#3f8a5f";
  dibujo("fajalauza", () => {
    fondo("#fbf7ea");
    for (const y of [16, 232]) raya(0, y, CELDA, y, 12, AZUL);
    for (const [x, y] of [[64, 140], [192, 140]]) granadita(x, y, 36, AZUL);
    for (const x of [0, 128, 256]) for (const l of [-1, 1]) for (const y of [70, 120, 170]) { c.fillStyle = VERDOSO; c.beginPath(); c.ellipse(x + l * 15, y, 15, 6, l * 0.7, 0, 7); c.fill(); }
    for (const x of [0, 128, 256]) raya(x, 50, x, 200, 4, VERDOSO);
  });
  // Placa de azulejos del mirador. Se estira al doble de ancho.
  dibujo("letrero", () => {
    fondo("#fbf7ea");
    c.strokeStyle = AZUL;
    c.lineWidth = 9;
    c.strokeRect(12, 14, 232, 228);
    c.lineWidth = 3;
    c.strokeRect(23, 28, 210, 200);
    c.save();
    c.scale(0.5, 1);
    granadita(256, 70, 20, VERDOSO);
    c.fillStyle = AZUL;
    c.textAlign = "center";
    c.font = '800 48px "Cabinet Grotesk", Georgia, serif';
    c.fillText("MIRADOR DE", 256, 146);
    c.fillText("SAN NICOLÁS", 256, 202);
    c.restore();
    for (const x of [64, 128, 192]) raya(x, 0, x, CELDA, 1, "#c9c2b0");
    raya(0, 128, CELDA, 128, 1, "#c9c2b0");
    c.strokeStyle = TINTA;
    c.lineWidth = 3;
    c.strokeRect(1.5, 1.5, 253, 253);
  });
  dibujo("geranio", () => {
    recorte("#5c8446", () => ondas(128, 150, 112, 92, 9, 0.16));
    hojas(40, ["#78a05a", "#4b6f39"], (x, y) => [128 + x * 96, 156 + y * 76]);
    for (let i = 0; i < 17; i++) {
      const [x, y] = [azar(36, 220), azar(62, 190)];
      for (let k = 0; k < 6; k++) { c.fillStyle = ["#e2304f", "#f0506c", "#c81e40"][k % 3]; c.beginPath(); c.arc(x + Math.cos(k * 1.05) * 10, y + Math.sin(k * 1.05) * 9, 8, 0, 7); c.fill(); }
    }
  });
  dibujo("nube", () => recorte("#fffaf0", () => {
    c.moveTo(30, 170);
    c.arc(58, 142, 32, Math.PI * 0.6, Math.PI * 1.6);
    c.arc(112, 108, 44, Math.PI * 1.05, Math.PI * 1.85);
    c.arc(184, 132, 38, Math.PI * 1.3, Math.PI * 0.45);
  }));
  // Estos brillan de noche enteros.
  const colgado = (nombre, color, trazo) => dibujo(nombre, () => {
    recorte(color, trazo);
    luz.fillStyle = color;
    luz.beginPath();
    trazo(luz);
    luz.fill();
  });
  colgado("luna", "#fff3cf", (k) => { k.arc(128, 128, 104, -1.9, 2.2, false); k.arc(70, 118, 88, 1.45, -1.1, true); });
  colgado("estrella", "#ffe08a", (k) => {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 ? 48 : 110;
      k.lineTo(128 + Math.cos(a) * r, 132 + Math.sin(a) * r);
    }
  });
  dibujo("sol", () => {
    recorte("#ffb43a", () => ondas(128, 128, 116, 116, 14, 0.2));
    recorte("#ffd566", () => c.arc(128, 128, 70, 0, 7));
  });

  // Grano del papel, solo donde hay algo pintado.
  const grano = Object.assign(document.createElement("canvas"), { width: 256, height: 256 });
  const g = grano.getContext("2d");
  const datos = g.createImageData(256, 256);
  for (let i = 0; i < datos.data.length; i += 4) {
    const v = 255 - Math.random() ** 2 * 46;
    datos.data.set([v, v * 0.985, v * 0.95, 255], i);
  }
  g.putImageData(datos, 0, 0);
  const pintado = Object.assign(document.createElement("canvas"), { width: LADO, height: LADO }).getContext("2d");
  pintado.drawImage(c.canvas, 0, 0);
  pintado.globalCompositeOperation = "source-in";
  pintado.fillStyle = pintado.createPattern(grano, "repeat");
  pintado.fillRect(0, 0, LADO, LADO);
  c.globalCompositeOperation = "multiply";
  c.drawImage(pintado.canvas, 0, 0);

  const textura = (k) => {
    const t = new THREE.CanvasTexture(k.canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  const tGrano = new THREE.CanvasTexture(grano);
  tGrano.colorSpace = THREE.SRGBColorSpace;
  tGrano.wrapS = tGrano.wrapT = THREE.RepeatWrapping;
  return { mapa: textura(c), luces: textura(luz), grano: tGrano };
}

// Junta caras de papel en una sola geometría.
export class Recortable {
  constructor() { this.p = []; this.uv = []; }
  // Cuatro esquinas, en sentido contrario al reloj desde abajo a la izquierda.
  cara(nombre, a, b, c, d, [du, dv] = [1, 1]) {
    const [u0, v0, u1, v1] = casilla(nombre);
    const u = u0 + (u1 - u0) * du;
    const v = v1 - (v1 - v0) * dv;
    this.p.push(...a, ...b, ...c, ...a, ...c, ...d);
    this.uv.push(u0, v, u, v, u, v1, u0, v, u, v1, u0, v1);
    return this;
  }
  // Caja apoyada en y, con la fachada hacia +Z.
  caja(w, h, d, { frente, lado = frente, techo = lado, x = 0, y = 0, z = 0, dv = 1 }) {
    const [a, b, e, f, g, k] = [x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2];
    const r = [1, dv];
    this.cara(frente, [a, e, k], [b, e, k], [b, f, k], [a, f, k], r);
    this.cara(lado, [b, e, k], [b, e, g], [b, f, g], [b, f, k], r);
    this.cara(lado, [a, e, g], [a, e, k], [a, f, k], [a, f, g], r);
    this.cara(frente, [b, e, g], [a, e, g], [a, f, g], [b, f, g], r);
    if (techo) this.cara(techo, [a, f, k], [b, f, k], [b, f, g], [a, f, g]);
    return this;
  }
  // Tejado a dos aguas (cima de lado a lado) o a cuatro.
  tejado(w, h, d, { x = 0, y = 0, z = 0, vuelo = 0.05, aguas = 2, pared = "cal", tela = "teja" }) {
    const [a, b, g, k] = [x - w / 2 - vuelo, x + w / 2 + vuelo, z - d / 2 - vuelo, z + d / 2 + vuelo];
    const r = aguas === 2 ? 0 : Math.min(w, d) / 2 + vuelo * 0.9;
    const [l, m] = [[a + r, y + h, z], [b - r, y + h, z]];
    this.cara(tela, [a, y, k], [b, y, k], m, l);
    this.cara(tela, [b, y, g], [a, y, g], l, m);
    if (aguas === 2) {
      const q = vuelo;
      this.cara(pared, [b - q, y, k - q], [b - q, y, g + q], [b - q, y + h * 0.95, z], [b - q, y + h * 0.95, z]);
      this.cara(pared, [a + q, y, g + q], [a + q, y, k - q], [a + q, y + h * 0.95, z], [a + q, y + h * 0.95, z]);
    } else {
      this.cara(tela, [b, y, k], [b, y, g], m, m);
      this.cara(tela, [a, y, g], [a, y, k], l, l);
    }
    return this;
  }
  almenas(w, d, y, { x = 0, z = 0, t = 0.045, tela = "tapial" } = {}) {
    const nx = Math.max(2, Math.round(w / (t * 2)));
    const nz = Math.max(2, Math.round(d / (t * 2)));
    const poner = (px, pz) => this.caja(t, t * 1.2, t * 0.7, { frente: tela, x: x + px, y, z: z + pz, dv: 0.15 });
    for (let i = 0; i < nx; i++) for (const q of [-1, 1]) poner(-w / 2 + t / 2 + (i * (w - t)) / (nx - 1), (q * (d - t * 0.7)) / 2);
    for (let i = 1; i < nz - 1; i++) for (const q of [-1, 1]) poner((q * (w - t)) / 2, -d / 2 + t / 2 + (i * (d - t)) / (nz - 1));
    return this;
  }
  hacer() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeVertexNormals();
    return g;
  }
}
