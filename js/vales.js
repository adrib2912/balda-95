// Los vales de papel que se caen de una cinta: dibujo del billete y caída con el papel ondeando.
import { pintarFruta } from "./frutas.js";

const [ANCHO, ALTO] = [960, 480];
const COLORES = {
  ramo: { papel: "#fffdf7", tinta: "#2f6a48", banda: "#dce8df", suave: "#edf1e9" },
  granada: { papel: "#fff6e0", tinta: "#1f3dff", banda: "#1f3dff", suave: "#cdd6ff" },
};

// Grano, fibras y manchas de papel de verdad.
function pintarPapel(c, w, h, color) {
  c.fillStyle = color;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 14; i++) {
    const [x, y, r] = [Math.random() * w, Math.random() * h, 60 + Math.random() * 190];
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, i % 2 ? "rgba(255, 255, 255, 0.32)" : "rgba(170, 120, 60, 0.07)");
    g.addColorStop(1, "rgba(255, 255, 255, 0)");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < (w * h) / 70; i++) {
    c.fillStyle = Math.random() < 0.5 ? "rgba(120, 80, 40, 0.07)" : "rgba(255, 255, 255, 0.3)";
    c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 1.6, 1 + Math.random() * 1.6);
  }
  c.lineWidth = 1;
  for (let i = 0; i < 70; i++) {
    const [x, y] = [Math.random() * w, Math.random() * h];
    c.strokeStyle = `rgba(130, 90, 50, ${0.05 + Math.random() * 0.1})`;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + Math.random() * 24 - 12, y + Math.random() * 24 - 12, x + Math.random() * 50 - 25, y + Math.random() * 30 - 15);
    c.stroke();
  }
}

function margarita(c, x, y, r, giro) {
  c.save();
  c.translate(x, y);
  c.rotate(giro);
  for (const [n, largo, color] of [[13, 1, "#f5b800"], [13, 0.92, "#ffd731"]]) {
    for (let i = 0; i < n; i++) {
      c.rotate((Math.PI * 2) / n);
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(0, -r * 0.62 * largo, r * 0.15, r * 0.4 * largo, 0, 0, 7);
      c.fill();
    }
    c.rotate(Math.PI / n);
  }
  c.fillStyle = "#c97800";
  c.beginPath();
  c.arc(0, 0, r * 0.27, 0, 7);
  c.fill();
  c.fillStyle = "#efa51d";
  for (let i = 0; i < 26; i++) {
    const [a, d] = [i * 2.4, r * 0.24 * Math.sqrt(i / 26)];
    c.beginPath();
    c.arc(Math.cos(a) * d, Math.sin(a) * d, r * 0.03, 0, 7);
    c.fill();
  }
  c.restore();
}

const MOTIVOS = {
  ramo(c) {
    c.lineCap = "round";
    c.strokeStyle = "#4f8d4a";
    c.lineWidth = 7;
    for (const [x, y] of [[70, 100], [150, 70], [215, 120], [110, 165], [185, 185]]) {
      c.beginPath();
      c.moveTo(142, 330);
      c.quadraticCurveTo(142, 240, x, y);
      c.stroke();
    }
    c.fillStyle = "#6aa65c";
    for (const [x, y, g] of [[96, 250, 0.7], [190, 250, -0.7]]) {
      c.beginPath();
      c.ellipse(x, y, 13, 38, -g, 0, 7);
      c.fill();
    }
    margarita(c, 70, 96, 52, 0.2);
    margarita(c, 212, 116, 54, 0.6);
    margarita(c, 146, 66, 56, 0);
    margarita(c, 104, 172, 52, 0.4);
    margarita(c, 186, 190, 50, 0.9);
    c.fillStyle = "#ff7fae";
    c.beginPath();
    c.moveTo(142, 292);
    c.bezierCurveTo(90, 262, 84, 322, 142, 300);
    c.bezierCurveTo(200, 322, 194, 262, 142, 292);
    c.fill();
  },
  granada(c) {
    // Una tragaperras con tres frutas distintas (la que toca es sorpresa)
    const caja = (color, x, y, w, h, r) => {
      c.fillStyle = color;
      c.beginPath();
      c.roundRect(x, y, w, h, r);
      c.fill();
    };
    caja("#d5d8de", 236, 150, 26, 22, 4);
    c.strokeStyle = "#aeb3bf";
    c.lineWidth = 10;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(262, 160);
    c.lineTo(262, 66);
    c.stroke();
    c.fillStyle = "#e3182d";
    c.beginPath();
    c.arc(262, 56, 19, 0, 7);
    c.fill();
    caja("#ffd21f", 44, 18, 156, 56, 16);
    caja("#1f3dff", 8, 58, 232, 250, 26);
    caja("#aeb3bf", -2, 298, 252, 22, 8);
    c.fillStyle = "#fff3c4";
    for (let i = 0; i < 8; i++) for (const y of [82, 214]) { c.beginPath(); c.arc(32 + i * 26.3, y, 6, 0, 7); c.fill(); }
    caja("#d5d8de", 18, 100, 212, 96, 12);
    ["cereza", "limon", "uvas"].forEach((f, i) => {
      caja("#fffdf7", 26 + i * 67, 108, 62, 80, 6);
      c.save();
      c.translate(27 + i * 67, 118);
      c.scale(0.3, 0.3);
      pintarFruta(c, f);
      c.restore();
    });
    caja("#15171c", 56, 240, 136, 34, 8);
    caja("#d5d8de", 48, 270, 152, 14, 6);
  },
};

// Parte el texto en líneas y lo achica hasta que quepa.
function escribir(c, texto, x, y, ancho, alto, letra, maximo, interlinea = 1.08) {
  for (let t = maximo; ; t -= 2) {
    c.font = letra.replace("$", t);
    const lineas = [""];
    for (const p of texto.split(" ")) {
      const prueba = `${lineas.at(-1)} ${p}`.trim();
      if (c.measureText(prueba).width <= ancho) lineas[lineas.length - 1] = prueba;
      else lineas.push(p);
    }
    const total = lineas.length * t * interlinea;
    if ((total > alto || lineas.some((l) => c.measureText(l).width > ancho)) && t > 16) continue;
    lineas.forEach((l, i) => c.fillText(l, x, y + t * 0.82 + i * t * interlinea));
    return y + total;
  }
}

// Devuelve dos lienzos: la cara escrita y el dorso.
export function dibujarVale({ tipo, nota, letra = "" }) {
  const K = COLORES[tipo] || COLORES.ramo;
  const nuevo = () => Object.assign(document.createElement("canvas"), { width: ANCHO, height: ALTO }).getContext("2d");
  const cara = nuevo();
  const dorso = nuevo();
  for (const c of [cara, dorso]) {
    // Silueta de billete: festón arriba y abajo, y un mordisco donde se corta la matriz
    c.beginPath();
    const paso = 24;
    c.moveTo(14, 14);
    for (let x = 14 + paso / 2; x < ANCHO - 14; x += paso) c.arc(x, 14, 8, Math.PI, 0, true);
    c.lineTo(ANCHO - 14, 14);
    c.lineTo(ANCHO - 14, ALTO - 14);
    for (let x = ANCHO - 14 - paso / 2; x > 14; x -= paso) c.arc(x, ALTO - 14, 8, 0, Math.PI, true);
    c.lineTo(14, ALTO - 14);
    c.closePath();
    c.clip();
    pintarPapel(c, ANCHO, ALTO, c === cara ? K.papel : K.suave);
    c.save();
    c.globalCompositeOperation = "destination-out";
    const corte = c === cara ? 336 : ANCHO - 336;
    for (const y of [14, ALTO - 14]) { c.beginPath(); c.arc(corte, y, 24, 0, 7); c.fill(); }
    for (let y = 52; y < ALTO - 44; y += 22) { c.beginPath(); c.arc(corte, y, 4.2, 0, 7); c.fill(); }
    c.restore();
  }

  const c = cara;
  c.fillStyle = K.banda;
  c.globalAlpha = 0.2;
  c.fillRect(14, 0, 322, ALTO);
  c.globalAlpha = 1;
  c.strokeStyle = K.tinta;
  c.lineWidth = 3;
  c.strokeRect(364, 46, ANCHO - 410, ALTO - 92);
  c.lineWidth = 1.5;
  c.strokeRect(373, 55, ANCHO - 428, ALTO - 110);
  c.save();
  c.translate(34, 66);
  MOTIVOS[tipo]?.(c);
  c.restore();
  c.fillStyle = K.tinta;
  c.textBaseline = "alphabetic";
  const x = 404;
  const ancho = ANCHO - x - 84;
  c.font = '800 34px "Cabinet Grotesk", system-ui, sans-serif';
  c.fillText("VALE POR", x, 112);
  c.fillRect(x + 172, 98, ancho - 172, 3);
  const y = escribir(c, nota.replace(/^vale por /i, ""), x, 136, ancho, letra ? 176 : 222, '800 $px "Cabinet Grotesk", system-ui, sans-serif', 78, 1.0);
  c.globalAlpha = 0.85;
  escribir(c, letra, x, Math.max(y + 18, 316), ancho - 40, 84, '500 $px "Satoshi", system-ui, sans-serif', 29, 1.25);
  c.globalAlpha = 1;

  // Sello de tinta, un poco torcido y gastado
  c.save();
  c.translate(ANCHO - 104, ALTO - 102);
  c.rotate(-0.24);
  c.globalAlpha = 0.72;
  c.strokeStyle = c.fillStyle = "#e0567e";
  c.lineWidth = 5;
  c.beginPath();
  c.arc(0, 0, 52, 0, 7);
  c.stroke();
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, 0, 43, 0, 7);
  c.stroke();
  c.beginPath();
  c.moveTo(0, 25);
  c.bezierCurveTo(-44, -6, -22, -36, 0, -13);
  c.bezierCurveTo(22, -36, 44, -6, 0, 25);
  c.fill();
  c.restore();
  return { cara: cara.canvas, dorso: dorso.canvas };
}

export const texturaPapel = (color = "#fffaf0") => {
  const c = Object.assign(document.createElement("canvas"), { width: 640, height: 640 }).getContext("2d");
  pintarPapel(c, 640, 640, color);
  return c.canvas.toDataURL("image/jpeg", 0.85);
};

/* ---------- Caída: el papel va en tiras unidas, y cada una se dobla un poco respecto a la anterior ---------- */

const TIRAS = 9;
export function montarVale(boton, vale) {
  const { cara, dorso } = dibujarVale(vale);
  const fondo = { cara: `url(${cara.toDataURL()})`, dorso: `url(${dorso.toDataURL()})` };
  const hoja = document.createElement("span");
  hoja.className = "hoja";
  const tiras = [];
  let padre = hoja;
  for (let i = 0; i < TIRAS; i++) {
    const tira = document.createElement("span");
    tira.className = "tira";
    tira.style.setProperty("--i", i);
    for (const lado of ["cara", "dorso"]) {
      const s = document.createElement("span");
      s.className = lado;
      s.style.backgroundImage = fondo[lado];
      s.append(document.createElement("i")); // la sombra del pliegue
      tira.append(s);
    }
    padre.append(tira);
    tiras.push(tira);
    padre = tira;
  }
  boton.replaceChildren(hoja);
  boton.setAttribute("aria-label", `${vale.nota}. ${vale.letra || ""}`);

  const doblar = (angulo) => {
    let suma = 0;
    tiras.forEach((tira, i) => {
      const g = angulo(i);
      suma += g;
      tira.style.transform = `translateY(${i ? 100 : 0}%) rotateX(${g}deg)`;
      const luz = Math.sin((suma * Math.PI) / 180);
      for (const s of [tira.children[0], tira.children[1]]) {
        s.firstChild.style.background = luz > 0 ? "#2b1606" : "#fff";
        s.firstChild.style.opacity = Math.min(0.42, Math.abs(luz) * (luz > 0 ? 0.4 : 0.55));
      }
    });
  };
  const reposo = (i) => (i === 0 ? 0 : i > TIRAS - 3 ? -5 : 1.1); // queda con la punta levantada

  // desde: dónde está la caja respecto al sitio final, en píxeles.
  return function caer(desde, quieto) {
    boton.classList.remove("posado");
    if (quieto) {
      hoja.style.transform = "rotate(-5deg)";
      doblar(reposo);
      boton.classList.add("posado");
      return;
    }
    const DURA = 3.1;
    const t0 = performance.now();
    const pintar = (ms) => {
      if (boton.hidden || !hoja.isConnected) return;
      const t = Math.min(1, Math.max(0, (ms - t0) / 1000 / DURA));
      // Planea: baja deprisa al cruzar el centro y casi se para en las puntas del vaivén.
      const fase = t * Math.PI * 4.5;
      const calma = (1 - t) ** 1.2;
      const x = desde.x * (1 - t) ** 3 + Math.sin(fase) * 92 * calma;
      const baja = t - (Math.sin(fase * 2) * 0.026) * calma;
      const y = desde.y * (1 - Math.min(1, baja) ** 1.15) - Math.sin(Math.min(1, t * 7) * Math.PI) * 26;
      const talla = 0.42 + 0.58 * Math.min(1, t * 3.2);
      const posar = Math.max(0, (t - 0.86) / 0.14);
      const aire = 1 - posar * posar * (3 - 2 * posar);
      hoja.style.opacity = Math.min(1, t * 14);
      hoja.style.transform = `translate3d(${x}px, ${y}px, 0) rotateZ(${-5 + Math.cos(fase) * 20 * calma}deg) rotateY(${Math.cos(fase + 0.5) * 38 * calma}deg) rotateX(${(26 + Math.sin(fase * 1.3) * 34) * calma * aire}deg) scale(${talla})`;
      doblar((i) => (i === 0 ? 0 : Math.sin(fase * 1.7 - i * 0.55) * 13 * aire * (0.25 + calma) + reposo(i) * (1 - aire)));
      if (t < 1) return requestAnimationFrame(pintar);
      boton.classList.add("posado");
    };
    requestAnimationFrame(pintar);
  };
}
