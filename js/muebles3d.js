import * as THREE from "three";
import { crearAzar, juntar } from "./escena3d.js?v=0a03a970f7";
import { RoundedBoxGeometry } from "./three/RoundedBoxGeometry.js?v=0a03a970f7";

import { crearVentanas, hueco, VENTANA } from "./ventana3d.js?v=0a03a970f7";

export const ESTANTERIA = { x: 3.1, z: -0.72 };
const E = ESTANTERIA;
export const CINTAS = { ancho: 0.11, alto: 0.704, base: 1.385, frente: -0.69 };
export const HUECO = 0.0023;
export const primeraCinta = (n) => E.x - ((n - 1) * (CINTAS.ancho + HUECO) + CINTAS.alto * 0.087 + CINTAS.ancho) / 2;
export const VENTANAS = [{ x: 0, y: 1.72, ancho: 1.5, alto: 1.4 }, { x: E.x, y: 2.27, ...VENTANA }];
const PARED = -0.95;
const ROJO = "#d42a3c";
const CREMA = "#fff6e8";
const VERDE = "#1f7a4d";
const AMARILLO = "#ffd21f";
const COLORES = [AMARILLO, "#ff5a4d", "#4fc3ff", "#6be08a", "#ff8fd0"];

export function crearSalon({ grupo, malla }, cintas, flores) {
  const azar = crearAzar(12);
  const mate = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
  const caja = (w, h, d, r, m, x, y, z, padre = grupo) => malla(new RoundedBoxGeometry(w, h, d, 3, r), m, padre, x, y, z);
  const lienzoDe = (w, h, pintar, repetir) => {
    const c = Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d");
    pintar(c);
    const t = new THREE.CanvasTexture(c.canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    if (repetir) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(...repetir);
    }
    return t;
  };
  const lamina = (w, h, m, z, padre) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    p.position.z = z;
    padre.add(p);
    return p;
  };


  const madera = lienzoDe(512, 512, (c) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = ["#b9784a", "#ad6d42", "#c08153", "#b27347"][i % 4];
      c.fillRect(0, i * 64, 512, 64);
      for (let k = 0; k < 9; k++) {
        c.strokeStyle = "rgba(80, 38, 18, 0.14)";
        c.lineWidth = azar(1, 3);
        const y = i * 64 + azar(6, 58);
        c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(170, y + azar(-5, 5), 340, y + azar(-5, 5), 512, y); c.stroke();
      }
      c.fillStyle = "rgba(60, 25, 12, 0.5)";
      c.fillRect(0, i * 64, 512, 2);
      c.fillRect((i % 2) * 250 + 60, i * 64, 2, 64);
    }
  }, [4, 4]);
  malla(new THREE.PlaneGeometry(12, 10).rotateX(-Math.PI / 2), mate("#ffffff", { map: madera, roughness: 0.6 }), grupo, 1, 0, 1).castShadow = false;
  const matPared = mate("#ffffff", { map: lienzoDe(256, 256, (c) => {
    c.fillStyle = "#34407a";
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#3b4886";
    for (let x = 0; x < 256; x += 64) c.fillRect(x, 0, 32, 256);
  }, [9, 1]) });
  const fondo = new THREE.Group();
  const delante = new THREE.Group();
  grupo.add(fondo, delante);
  const conHuecos = new THREE.Shape([[-5, 0], [7, 0], [7, 5.4], [-5, 5.4]].map(([x, y]) => new THREE.Vector2(x, y)));
  conHuecos.holes = VENTANAS.map(hueco);
  const gPared = new THREE.ShapeGeometry(conHuecos);
  {
    const { position: p, uv } = gPared.attributes;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - E.x) / 12 + 1 / 72, p.getY(i) / 5.4);
  }
  malla(gPared, matPared, fondo, 0, 0, PARED).castShadow = false;
  const ventanas = crearVentanas(VENTANAS, fondo, malla, { z: PARED });
  caja(12, 0.16, 0.05, 0.015, mate("#f4ead8"), 1, 0.08, -0.92, fondo);
  malla(new THREE.PlaneGeometry(12, 5.4).rotateY(Math.PI), matPared, delante, 1, 2.7, 3.7).castShadow = false;
  malla(new THREE.CylinderGeometry(1.45, 1.45, 0.025, 64), mate("#f6ead6"), grupo, 0, 0.013, 1.35);
  malla(new THREE.TorusGeometry(1.28, 0.03, 8, 80).rotateX(Math.PI / 2).scale(1, 0.3, 1), mate(ROJO), grupo, 0, 0.028, 1.35).castShadow = false;


  const tela = mate("#e3a13a");
  const tela2 = mate("#edb04c");
  const pata = mate("#6b3f26");
  caja(2.5, 0.34, 1.0, 0.1, tela, 0, 0.28, -0.05);
  for (const x of [-0.53, 0.53]) {
    caja(1.05, 0.2, 0.92, 0.085, tela2, x, 0.5, 0.02);
    caja(1.05, 0.66, 0.26, 0.11, tela2, x, 0.93, -0.42).rotation.x = -0.12;
  }
  caja(2.4, 0.95, 0.24, 0.11, tela, 0, 0.75, -0.62);
  for (const x of [-1.2, 1.2]) caja(0.27, 0.62, 1.02, 0.12, tela, x, 0.48, -0.04);
  for (const x of [-1.1, 1.1]) for (const z of [-0.4, 0.35]) malla(new THREE.CylinderGeometry(0.035, 0.025, 0.12, 12), pata, grupo, x, 0.06, z);
  const cojinDe = (w, h, d, tela, x, y, z) => {
    const g = new THREE.BoxGeometry(w, h, d, 18, 18, 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const nx = (2 * p.getX(i)) / w;
      const ny = (2 * p.getY(i)) / h;
      const hincha = Math.sqrt(Math.max(0, (1 - nx ** 4) * (1 - ny ** 4)));
      p.setXYZ(i, p.getX(i) * (1 - 0.07 * (1 - ny * ny)), p.getY(i) * (1 - 0.07 * (1 - nx * nx)), p.getZ(i) * (0.1 + 0.9 * hincha));
    }
    g.computeVertexNormals();
    return malla(g, mate("#ffffff", { map: tela, roughness: 0.95 }), grupo, x, y, z);
  };
  const dePunto = (c, fondo, claro, oscuro) => {
    c.fillStyle = fondo;
    c.fillRect(0, 0, 256, 256);
    c.lineWidth = 2;
    for (let y = 0; y < 256; y += 8) for (let x = 0; x < 256; x += 8) {
      c.strokeStyle = (x + y) % 16 ? claro : oscuro;
      c.beginPath(); c.moveTo(x + 1, y + 1); c.lineTo(x + 4, y + 7); c.lineTo(x + 7, y + 1); c.stroke();
    }
  };
  const copoDe = (c, x, y, r, ancho) => {
    c.save();
    Object.assign(c, { strokeStyle: CREMA, lineWidth: ancho, lineCap: "round" });
    c.translate(x, y);
    for (let i = 0; i < 6; i++) {
      c.rotate(Math.PI / 3);
      c.beginPath();
      c.moveTo(0, 0); c.lineTo(0, r);
      c.moveTo(0, r * 0.6); c.lineTo(r * 0.28, r * 0.87);
      c.moveTo(0, r * 0.6); c.lineTo(-r * 0.28, r * 0.87);
      c.stroke();
    }
    c.restore();
  };
  const telaRoja = lienzoDe(256, 256, (c) => {
    dePunto(c, ROJO, "rgba(255,255,255,.08)", "rgba(80,0,10,.18)");
    copoDe(c, 128, 128, 62, 9);
    c.fillStyle = CREMA;
    for (const y of [22, 234]) for (let x = 12; x < 256; x += 24) { c.beginPath(); c.moveTo(x, y - 7); c.lineTo(x + 7, y); c.lineTo(x, y + 7); c.lineTo(x - 7, y); c.fill(); }
    for (const y of [8, 36, 220, 248]) c.fillRect(0, y - 1.5, 256, 3);
  });
  const telaVerde = lienzoDe(256, 256, (c) => {
    dePunto(c, VERDE, "rgba(255,255,255,.08)", "rgba(0,40,20,.2)");
    for (const x of [56, 128, 200]) {
      c.fillStyle = "rgba(0,30,15,.35)";
      c.fillRect(x - 24, 0, 4, 256);
      c.fillRect(x + 20, 0, 4, 256);
      for (let y = -16; y < 272; y += 32) {
        c.strokeStyle = "rgba(160,230,190,.45)";
        c.lineWidth = 9;
        c.beginPath(); c.moveTo(x - 12, y); c.bezierCurveTo(x - 12, y + 14, x + 12, y + 18, x + 12, y + 32); c.stroke();
        c.strokeStyle = "rgba(0,30,15,.4)";
        c.lineWidth = 3;
        c.beginPath(); c.moveTo(x + 12, y); c.bezierCurveTo(x + 12, y + 10, x + 4, y + 14, x + 1, y + 16); c.stroke();
      }
    }
  });
  const telaAmarilla = lienzoDe(256, 256, (c) => {
    dePunto(c, "#f2b81c", "rgba(255,255,255,.12)", "rgba(120,70,0,.18)");
    copoDe(c, 128, 128, 44, 7);
    c.strokeStyle = CREMA;
    c.lineWidth = 5;
    c.strokeRect(26, 26, 204, 204);
  });
  const cojin = cojinDe(0.38, 0.38, 0.16, telaRoja, -0.98, 0.78, -0.18);
  cojin.rotation.set(-0.25, 0.35, 0.2);


  const bombillas = COLORES.map((c) => new THREE.MeshBasicMaterial({ color: c }));
  const gBombilla = new THREE.SphereGeometry(0.028, 12, 10).scale(1, 1.35, 1);
  const cable = mate("#1d4a36");
  let cuenta = 0;
  function guirnalda(puntos, cada, padre) {
    const curva = new THREE.CatmullRomCurve3(puntos.map((p) => new THREE.Vector3(...p)));
    const largo = curva.getLength();
    padre.add(new THREE.Mesh(new THREE.TubeGeometry(curva, Math.round(largo * 18), 0.007, 5), cable));
    for (let d = cada / 2; d < largo; d += cada) {
      const b = new THREE.Mesh(gBombilla, bombillas[cuenta++ % 5]);
      curva.getPointAt(d / largo, b.position);
      b.position.y -= 0.035;
      padre.add(b);
    }
  }
  guirnalda([[-2.4, 3.75, -0.8], [-1.7, 3.4, -0.78], [-0.85, 3.6, -0.78], [0, 3.36, -0.76], [0.85, 3.6, -0.78], [1.8, 3.4, -0.8], [2.7, 3.62, -0.78], [3.6, 3.42, -0.78], [4.6, 3.7, -0.88]], 0.19, fondo);

  {
    const ZP = PARED + 0.02;
    const raya = (c, g) => { c.lineWidth = g; c.lineJoin = c.lineCap = "round"; c.strokeStyle = "#151515"; };
    const bicho = (c, color, tinta, dibuja) => { c.fillStyle = color; c.beginPath(); dibuja(); c.fill(); if (tinta) { raya(c, tinta); c.stroke(); } };
    const estrella = (c, x, y, r) => { c.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, q = k % 2 ? r * 0.28 : r; c.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } c.fill(); };
    const ojo = (c, x, y, r, mira = 0) => { bicho(c, "#ffffff", r * 0.3, () => c.arc(x, y, r, 0, 7)); c.fillStyle = "#151515"; c.beginPath(); c.arc(x + mira * r * 0.35, y + r * 0.15, r * 0.45, 0, 7); c.fill(); };
    const curva = (c, pts) => {
      const n = pts.length;
      c.moveTo(...pts[0]);
      for (let i = 0; i < n; i++) {
        const [a, b, d, e] = [pts[(i - 1 + n) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]];
        c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]);
      }
      c.closePath();
    };
    const noche = (c, W, H) => {
      const P = (u, v) => [u * W, v * H];
      const forma = (color, pts, linea = null, g = 0) => { c.fillStyle = color; c.beginPath(); curva(c, pts.map(([u, v]) => P(u, v))); c.fill(); if (linea) { c.strokeStyle = linea; c.lineWidth = g * W; c.stroke(); } };
      const trazo = (color, g, ...pts) => { c.strokeStyle = color; c.lineWidth = g * W; c.lineCap = c.lineJoin = "round"; c.beginPath(); pts.forEach(([u, v], i) => (i ? c.lineTo : c.moveTo).call(c, ...P(u, v))); c.stroke(); };
      const brillo = (u, v, r) => { c.fillStyle = "#ffd84a"; c.beginPath(); const [x, y] = P(u, v), R = r * W; c.moveTo(x, y - R); c.quadraticCurveTo(x, y, x + R, y); c.quadraticCurveTo(x, y, x, y + R); c.quadraticCurveTo(x, y, x - R, y); c.quadraticCurveTo(x, y, x, y - R); c.fill(); };
      const punto = (u, v, r = 0.009) => { c.fillStyle = "#ffd84a"; c.beginPath(); c.arc(...P(u, v), r * W, 0, 7); c.fill(); };
      c.fillStyle = "#3f78d4"; c.fillRect(0, 0, W, H);
      c.fillStyle = "#33476e"; c.beginPath(); c.moveTo(...P(0.02, 0)); c.lineTo(...P(1, 0)); c.lineTo(...P(1, 0.84)); c.fill();
      const mata = (color, bolas) => { c.fillStyle = color; c.beginPath(); for (const [u, v, r] of bolas) { c.moveTo(...P(u + r, v)); c.arc(...P(u, v), r * W, 0, 7); } c.fill(); };
      mata("#5cb85c", [[0.72, 0.12, 0.07], [0.8, 0.06, 0.08], [0.9, 0.09, 0.08], [0.96, 0.2, 0.08], [0.88, 0.3, 0.09], [0.76, 0.3, 0.06], [0.82, 0.18, 0.11], [0.7, 0.22, 0.05]]);
      trazo("#2f7d3d", 0.012, [0.72, 0.15], [0.84, 0.19], [0.92, 0.15]); trazo("#2f7d3d", 0.012, [0.84, 0.19], [0.86, 0.13]);
      mata("#5cb85c", [[0.03, 0.4, 0.08], [0.11, 0.43, 0.07], [0.12, 0.51, 0.06], [0.05, 0.53, 0.08], [0.0, 0.47, 0.08]]);
      trazo("#2f7d3d", 0.012, [0.05, 0.4], [0.08, 0.46], [0.1, 0.4]); trazo("#2f7d3d", 0.012, [0.07, 0.48], [0.1, 0.53], [0.12, 0.48]);
      for (const [a, b] of [[[0, 0.76], [0.13, 0.81]], [[0, 0.88], [0.15, 0.86]], [[0.02, 0.95], [0.08, 0.84]]]) forma("#2f8a4c", [a, [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 0.03], b, [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + 0.01]]);
      brillo(0.23, 0.17, 0.09);
      for (let k = 0; k < 14; k++) { const a = k * Math.PI * 2 / 14, r1 = 0.12, r2 = 0.155; trazo("#ffd84a", 0.012, [0.23 + Math.cos(a) * r1, 0.17 + Math.sin(a) * r1 * W / H], [0.23 + Math.cos(a) * r2, 0.17 + Math.sin(a) * r2 * W / H]); }
      brillo(0.48, 0.13, 0.05); brillo(0.24, 0.32, 0.045); brillo(0.33, 0.39, 0.035);
      for (const [u, v] of [[0.52, 0.06], [0.36, 0.17], [0.2, 0.39], [0.53, 0.22], [0.58, 0.27], [0.73, 0.52], [0.12, 0.08]]) punto(u, v);
      forma("#cfe4f2", [[0.19, 0.6], [0.25, 0.58], [0.29, 0.62], [0.33, 0.64], [0.36, 0.7], [0.34, 0.76], [0.3, 0.77], [0.29, 0.71], [0.25, 0.68], [0.2, 0.67]]);
      const rayo = [[0.69, 0.63], [0.8, 0.53], [0.93, 0.56], [0.86, 0.645], [0.96, 0.68], [0.85, 0.81], [0.79, 0.79], [0.84, 0.715], [0.75, 0.7]];
      c.fillStyle = "#ffd21f"; c.strokeStyle = "#fff3c4"; c.lineWidth = 0.012 * W; c.lineJoin = "round"; c.beginPath(); rayo.forEach(([u, v], i) => (i ? c.lineTo : c.moveTo).call(c, ...P(u, v))); c.closePath(); c.stroke(); c.fill();
      for (const oreja of [[[0.37, 0.47], [0.385, 0.36], [0.43, 0.235], [0.47, 0.33], [0.475, 0.42]], [[0.55, 0.43], [0.61, 0.34], [0.725, 0.28], [0.7, 0.37], [0.645, 0.47]]]) {
        c.save(); forma("#ffd21f", oreja, "#fff3c4", 0.01); c.clip(); c.fillStyle = "#3a2a22"; c.beginPath(); c.arc(...P(...oreja[2]), 0.075 * W, 0, 7); c.fill(); c.restore();
      }
      const cabeza = [[0.315, 0.5], [0.34, 0.43], [0.42, 0.395], [0.52, 0.39], [0.61, 0.41], [0.665, 0.47], [0.645, 0.545], [0.56, 0.585], [0.44, 0.59], [0.35, 0.57]];
      const cuerpo = [[0.36, 0.88], [0.35, 0.7], [0.38, 0.57], [0.6, 0.55], [0.7, 0.64], [0.77, 0.78], [0.775, 0.88]];
      forma("#ffd21f", cuerpo, "#fff3c4", 0.016); forma("#ffd21f", cabeza, "#fff3c4", 0.016);
      forma("#ffd21f", cuerpo); forma("#ffd21f", cabeza);
      forma("#e9832e", [[0.655, 0.635], [0.705, 0.62], [0.715, 0.65], [0.665, 0.66]]);
      forma("#e9832e", [[0.7, 0.715], [0.745, 0.7], [0.755, 0.73], [0.71, 0.74]]);
      forma("#e9832e", [[0.715, 0.825], [0.775, 0.805], [0.785, 0.865], [0.72, 0.87]]);
      const tinta = "#4a2c1c";
      for (const ox of [0.42, 0.545]) { trazo(tinta, 0.009, [ox - 0.03, 0.468], [ox, 0.479], [ox + 0.03, 0.468]); trazo(tinta, 0.007, [ox - 0.03, 0.468], [ox - 0.04, 0.46]); trazo(tinta, 0.007, [ox + 0.03, 0.468], [ox + 0.04, 0.46]); }
      c.fillStyle = tinta; c.beginPath(); c.arc(...P(0.483, 0.49), 0.005 * W, 0, 7); c.fill();
      forma("#7a2e2e", [[0.458, 0.506], [0.508, 0.503], [0.497, 0.532], [0.47, 0.536]]);
      forma("#f48ca0", [[0.466, 0.522], [0.498, 0.52], [0.492, 0.532], [0.472, 0.535]]);
      c.fillStyle = "#f2553c"; for (const [u, v, r] of [[0.358, 0.522, 0.04], [0.605, 0.505, 0.042]]) { c.beginPath(); c.arc(...P(u, v), r * W, 0, 7); c.fill(); }
      forma("#ffd21f", [[0.478, 0.568], [0.502, 0.556], [0.528, 0.566], [0.524, 0.588], [0.482, 0.588]], tinta, 0.006);
      trazo(tinta, 0.007, [0.502, 0.558], [0.502, 0.585]);
      trazo(tinta, 0.007, [0.482, 0.59], [0.44, 0.665]); trazo(tinta, 0.007, [0.524, 0.59], [0.57, 0.665]);
      c.fillStyle = "#f4efe4"; c.fillRect(0, 0.87 * H, W, 0.06 * H);
      c.fillStyle = "#d8894f"; c.fillRect(0, 0.93 * H, W, 0.07 * H);
      c.fillStyle = "#e9e6e2"; c.beginPath(); c.roundRect(...P(0.31, 0.8), 0.12 * W, 0.085 * H, 0.02 * W); c.fill();
      c.strokeStyle = "#e9e6e2"; c.lineWidth = 0.014 * W; c.beginPath(); c.arc(...P(0.43, 0.835), 0.025 * W, -1.3, 1.3); c.stroke();
      c.fillStyle = "#d99a3a"; c.beginPath(); c.ellipse(...P(0.37, 0.805), 0.052 * W, 0.012 * H, 0, 0, 7); c.fill();
    };
    const monstruos = (c, W, H) => {
      c.fillStyle = "#fbfaf4"; c.fillRect(0, 0, W, H);
      const m = W * 0.06, a = W - 2 * m, b = H * 0.86;
      const P = (u, v) => [m + a * u, m + b * v];
      const T = W / 110;
      const NEGRO = "#151515";
      const forma = (color, pts, g = T) => { c.fillStyle = color; c.beginPath(); curva(c, pts.map(([u, v]) => P(u, v))); c.fill(); c.strokeStyle = NEGRO; c.lineWidth = g; c.lineJoin = "round"; c.stroke(); };
      const linea = (g, ...pts) => { c.strokeStyle = NEGRO; c.lineWidth = g; c.lineCap = c.lineJoin = "round"; c.beginPath(); pts.forEach(([u, v], i) => (i ? c.lineTo : c.moveTo).call(c, ...P(u, v))); c.stroke(); };
      const circulo = (color, u, v, r, g = T) => { c.fillStyle = color; c.beginPath(); c.arc(...P(u, v), r * a, 0, 7); c.fill(); if (g) { c.strokeStyle = NEGRO; c.lineWidth = g; c.stroke(); } };
      const ojo = (u, v, r, { mira = [0, 0.2], parpado = null } = {}) => {
        circulo("#ffffff", u, v, r);
        circulo(NEGRO, u + mira[0] * r, v + mira[1] * r * a / b, r * 0.42, 0);
        if (parpado) { c.save(); c.beginPath(); c.arc(...P(u, v), r * a, 0, 7); c.clip(); c.fillStyle = parpado; c.fillRect(...P(u - r * 1.2, v - r * 1.2 * a / b), r * 2.4 * a, r * 1.05 * a); c.restore(); linea(T * 0.8, [u - r, v - r * 0.1 * a / b], [u + r, v - r * 0.1 * a / b]); c.strokeStyle = NEGRO; c.lineWidth = T; c.beginPath(); c.arc(...P(u, v), r * a, 0, 7); c.stroke(); }
      };
      const dormido = (u, v, r) => { c.strokeStyle = NEGRO; c.lineWidth = T * 0.8; c.beginPath(); c.arc(...P(u, v), r * a, 0.25, Math.PI - 0.25); c.stroke(); };
      const dientes = (pts) => { for (const [u, v] of pts) { c.fillStyle = "#fff"; c.beginPath(); c.moveTo(...P(u - 0.012, v)); c.lineTo(...P(u + 0.012, v)); c.lineTo(...P(u, v + 0.02)); c.closePath(); c.fill(); c.strokeStyle = NEGRO; c.lineWidth = T * 0.6; c.stroke(); } };
      const festón = (color, cu, cv, ru, rv, n, desde = 0, hasta = Math.PI * 2) => {
        const en = (t, r = 1) => P(cu + Math.cos(t) * ru * r, cv + Math.sin(t) * rv * r);
        const entero = hasta - desde >= Math.PI * 2 - 0.01;
        c.fillStyle = color; c.beginPath(); c.moveTo(...en(desde));
        for (let k = 0; k < n; k++) { const t0 = desde + (hasta - desde) * k / n, t1 = desde + (hasta - desde) * (k + 1) / n; c.quadraticCurveTo(...en((t0 + t1) / 2, 1.28), ...en(t1)); }
        if (entero) c.closePath();
        c.fill(); c.strokeStyle = NEGRO; c.lineWidth = T; c.lineJoin = "round"; c.stroke();
      };
      c.save(); c.beginPath(); c.rect(m, m, a, b); c.clip();
      c.fillStyle = "#f8f2c6"; c.fillRect(m, m, a, b);
      c.strokeStyle = "#f0b9bd"; c.lineWidth = T * 0.9;
      for (const tr of [[[0.05, 0.04], [0.3, 0.06]], [[0.36, 0.05], [0.58, 0.03]], [[0.62, 0.22], [0.66, 0.36]], [[0.88, 0.22], [0.9, 0.42]], [[0.92, 0.45], [0.95, 0.6]], [[0.3, 0.36], [0.33, 0.5]]]) { c.beginPath(); c.moveTo(...P(...tr[0])); c.lineTo(...P(...tr[1])); c.stroke(); }
      forma("#7b4bc0", [[0.66, 0.08], [0.69, 0.1], [0.67, 0.2], [0.645, 0.2], [0.655, 0.12]]);
      forma("#7b4bc0", [[0.88, 0.09], [0.91, 0.1], [0.9, 0.19], [0.875, 0.2], [0.87, 0.12]]);
      forma("#f6b229", [[0.6, -0.02], [0.98, -0.02], [0.96, 0.06], [0.88, 0.1], [0.78, 0.115], [0.68, 0.1], [0.62, 0.06]]);
      forma(NEGRO, [[0.72, 0.015], [0.86, 0.015], [0.85, 0.045], [0.73, 0.045]]);
      ojo(0.71, 0.08, 0.025, { mira: [0, -0.2] }); ojo(0.86, 0.08, 0.025, { mira: [0, -0.2] });
      for (const [u0, u1, col] of [[0.05, 0.03, "#8fd8e0"], [0.11, 0.11, "#7fd3c0"], [0.18, 0.2, "#8fd8e0"], [0.24, 0.29, "#e8566b"]]) { linea(T, [u0, 0.15], [u1, 0.085]); circulo(col, u1, 0.075, 0.022); }
      forma("#6fd1b5", [[0.0, 0.46], [-0.01, 0.28], [0.02, 0.17], [0.12, 0.12], [0.22, 0.14], [0.28, 0.22], [0.29, 0.34], [0.26, 0.46]]);
      ojo(0.14, 0.22, 0.075, { mira: [0.1, 0.3], parpado: "#6fd1b5" });
      linea(T * 0.8, [0.04, 0.31], [0.13, 0.33], [0.24, 0.3]);
      c.strokeStyle = "#3e9f6a"; c.lineWidth = T * 0.9; for (const [u, v] of [[0.04, 0.36], [0.05, 0.39], [0.06, 0.42]]) { c.beginPath(); c.moveTo(...P(u, v)); c.lineTo(...P(u + 0.08, v + 0.005)); c.stroke(); }
      festón("#ffffff", 0.47, 0.16, 0.15, 0.105, 12);
      dormido(0.41, 0.14, 0.025); dormido(0.53, 0.14, 0.025);
      for (const [u, v] of [[0.385, 0.18], [0.555, 0.18]]) circulo("#f7b9c4", u, v, 0.018, T * 0.6);
      forma("#c83a4a", [[0.45, 0.12], [0.5, 0.12], [0.49, 0.14], [0.46, 0.14]], T * 0.7);
      forma("#f39cc0", [[0.37, 0.24], [0.42, 0.19], [0.49, 0.2], [0.52, 0.25], [0.48, 0.3], [0.41, 0.3]]);
      c.fillStyle = "#8a4fc8"; c.beginPath(); { const [x, y] = P(0.445, 0.255), r = 0.03 * a; c.moveTo(x, y + r * 0.9); c.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.3, x, y - r * 0.4); c.bezierCurveTo(x + r * 0.6, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r * 0.9); } c.fill();
      forma("#f58a1f", [[0.71, 0.37], [0.74, 0.22], [0.77, 0.19], [0.8, 0.21], [0.77, 0.37]]);
      forma("#f58a1f", [[0.52, 0.38], [0.42, 0.31], [0.4, 0.29], [0.42, 0.28], [0.53, 0.34]]);
      forma("#f58a1f", [[0.5, 0.64], [0.48, 0.46], [0.52, 0.34], [0.6, 0.3], [0.7, 0.33], [0.78, 0.45], [0.82, 0.62]]);
      forma("#a8683f", [[0.56, 0.31], [0.57, 0.26], [0.6, 0.285], [0.63, 0.26], [0.64, 0.31]], T * 0.7);
      ojo(0.61, 0.38, 0.05, { mira: [-0.2, 0.2], parpado: "#f58a1f" });
      linea(T * 0.9, [0.55, 0.45], [0.62, 0.44], [0.7, 0.41]); dientes([[0.57, 0.448], [0.62, 0.442], [0.67, 0.425]]);
      forma("#ffd21f", [[0.19, 0.33], [0.17, 0.26], [0.23, 0.31]]); forma("#ffd21f", [[0.36, 0.31], [0.41, 0.24], [0.41, 0.31]]);
      forma("#2f63d6", [[0.13, 0.66], [0.13, 0.42], [0.18, 0.33], [0.3, 0.3], [0.41, 0.31], [0.46, 0.38], [0.45, 0.47], [0.41, 0.6]]);
      dormido(0.25, 0.355, 0.025); dormido(0.34, 0.35, 0.025);
      linea(T * 0.8, [0.26, 0.41], [0.38, 0.4]); dientes([[0.29, 0.41], [0.34, 0.405]]);
      forma("#ffe14a", [[0.31, 0.44], [0.4, 0.43], [0.43, 0.5], [0.41, 0.6], [0.33, 0.6], [0.3, 0.52]]);
      c.strokeStyle = NEGRO; c.lineWidth = T * 0.7; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(...P(0.32, 0.46 + k * 0.035)); c.lineTo(...P(0.41, 0.455 + k * 0.035)); c.stroke(); }
      forma("#2f63d6", [[0.39, 0.5], [0.47, 0.48], [0.48, 0.52], [0.4, 0.54]]);
      linea(T, [0.05, 0.43], [0.03, 0.37]); linea(T, [0.13, 0.43], [0.17, 0.37]);
      forma("#3aa650", [[0.0, 0.6], [-0.01, 0.47], [0.05, 0.42], [0.14, 0.43], [0.2, 0.49], [0.19, 0.6]]);
      ojo(0.1, 0.49, 0.045, { mira: [0.2, 0.2], parpado: "#3aa650" });
      linea(T * 0.8, [0.05, 0.55], [0.16, 0.545]); dientes([[0.08, 0.55], [0.13, 0.547]]);
      forma("#ffd21f", [[0.0, 0.82], [-0.01, 0.62], [0.07, 0.59], [0.18, 0.61], [0.22, 0.7], [0.21, 0.82]]);
      linea(T, [0.03, 0.635], [0.08, 0.65]); linea(T, [0.12, 0.65], [0.17, 0.635]);
      circulo(NEGRO, 0.06, 0.665, 0.012, 0); circulo(NEGRO, 0.14, 0.665, 0.012, 0);
      linea(T * 0.8, [0.06, 0.7], [0.15, 0.7]); dientes([[0.09, 0.7], [0.12, 0.7]]);
      for (const [u, v] of [[0.59, 0.62], [0.59, 0.54], [0.63, 0.47], [0.69, 0.43], [0.76, 0.42]]) forma("#e3182d", [[u - 0.025, v + 0.03], [u - 0.02, v - 0.05], [u + 0.035, v + 0.01]], T * 0.8);
      forma("#3fa84a", [[0.62, 0.95], [0.6, 0.62], [0.62, 0.5], [0.7, 0.45], [0.8, 0.46], [0.86, 0.52], [0.84, 0.6], [0.95, 0.66], [0.94, 0.72], [0.84, 0.72], [0.83, 0.95]]);
      ojo(0.73, 0.51, 0.032, { mira: [0.2, 0.1] }); ojo(0.8, 0.505, 0.032, { mira: [0.2, 0.1] });
      forma("#e3405a", [[0.76, 0.57], [0.8, 0.57], [0.79, 0.61], [0.77, 0.61]], T * 0.7);
      c.fillStyle = "#1f6b2c"; for (let k = 0; k < 14; k++) { const [x, y] = P(0.65 + (k % 3) * 0.06 + (k % 2) * 0.01, 0.64 + (k / 3 | 0) * 0.06); c.beginPath(); c.ellipse(x, y, a * 0.01, a * 0.016, 0.3, 0, 7); c.fill(); }
      festón("#1fb3b0", 0.42, 0.82, 0.2, 0.2, 7, Math.PI, Math.PI * 2);
      forma("#1fb3b0", [[0.21, 0.82], [0.63, 0.82], [0.63, 1.02], [0.21, 1.02]]);
      forma("#2f7d3d", [[0.3, 0.66], [0.4, 0.62], [0.52, 0.64], [0.56, 0.68], [0.46, 0.69], [0.36, 0.7]]);
      for (const [u0, u1] of [[0.41, 0.37], [0.5, 0.53]]) { linea(T, [u0, 0.72], [u1, 0.665]); forma("#f6a7c0", [[u1 - 0.025, 0.665], [u1, 0.645], [u1 + 0.025, 0.665], [u1, 0.68]], T * 0.8); }
      forma("#9b6fe0", [[0.33, 1.02], [0.32, 0.8], [0.36, 0.72], [0.45, 0.7], [0.54, 0.72], [0.58, 0.8], [0.58, 1.02]]);
      ojo(0.41, 0.765, 0.035, { mira: [0.1, 0.3] }); ojo(0.5, 0.765, 0.035, { mira: [-0.1, 0.3] });
      linea(T, [0.37, 0.73], [0.43, 0.745]); linea(T, [0.48, 0.745], [0.54, 0.73]);
      linea(T, [0.38, 0.84], [0.42, 0.825], [0.46, 0.84], [0.5, 0.825], [0.53, 0.84]); dientes([[0.405, 0.83], [0.505, 0.83]]);
      c.fillStyle = "#5b3fb0"; for (let k = 0; k < 12; k++) c.fillRect(...P(0.37 + (k % 4) * 0.05, 0.88 + (k / 4 | 0) * 0.04), a * 0.014, a * 0.014);
      forma("#f48fb1", [[0.0, 0.96], [-0.01, 0.8], [0.06, 0.78], [0.13, 0.83], [0.14, 0.93]]);
      forma("#c4122f", [[0.0, 0.85], [0.1, 0.84], [0.06, 0.91], [0.01, 0.92]], T * 0.8);
      dormido(0.07, 0.81, 0.02);
      for (const [u0, u1] of [[0.2, 0.18], [0.25, 0.27]]) { linea(T * 0.8, [u0, 0.92], [u1, 0.86]); ojo(u1, 0.855, 0.015, { mira: [0, 0] }); }
      for (let k = 0; k < 5; k++) forma("#ffd21f", [[0.02 + k * 0.05, 0.93], [0.045 + k * 0.05, 0.9], [0.07 + k * 0.05, 0.93]], T * 0.7);
      forma("#8fd3ff", [[0.0, 1.02], [0.01, 0.93], [0.15, 0.91], [0.3, 0.93], [0.31, 1.02]]);
      ojo(0.08, 0.96, 0.018, { mira: [0, 0] });
      forma("#e8807f", [[0.7, 1.02], [0.72, 0.92], [0.86, 0.89], [1.02, 0.9], [1.02, 1.02]]);
      forma("#fff", [[0.8, 0.96], [0.87, 0.945], [0.92, 0.96], [0.86, 0.975]], T * 0.6);
      forma("#e3182d", [[0.82, 0.96], [0.87, 0.952], [0.9, 0.96], [0.86, 0.968]], T * 0.4);
      c.restore();
      c.strokeStyle = NEGRO; c.lineWidth = T * 1.6; c.strokeRect(m, m, a, b);
      c.fillStyle = NEGRO; c.font = `bold ${Math.round(H * 0.045)}px sans-serif`; c.textAlign = "center"; c.fillText("-MLYON-", m + a * 0.72, H * 0.975);
    };
    const laminas = [
      [0.4, 0.53, 1.2, 2.0, noche],
      [0.38, 0.53, 1.7, 2.0, monstruos],
    ];
    for (const [w, h, x, y, pintar] of laminas) {
      const t = lienzoDe(Math.round(w * 1000), Math.round(h * 1000), (c) => pintar(c, c.canvas.width, c.canvas.height));
      caja(w + 0.06, h + 0.06, 0.03, 0.008, mate("#d9b98f"), x, y, ZP + 0.015, fondo);
      lamina(w, h, mate("#ffffff", { map: t }), ZP + 0.032, fondo).position.set(x, y, ZP + 0.032);
    }
    const balda = { x: -1.25, y: 2.42 };
    caja(0.8, 0.04, 0.18, 0.01, mate("#a8693f"), balda.x, balda.y, ZP + 0.09, fondo);
    const sobre = balda.y + 0.02;
    for (const [dx, h] of [[0.22, 0.12], [0.3, 0.08]]) {
      malla(new THREE.CylinderGeometry(0.026, 0.026, h, 14), mate(CREMA), fondo, balda.x + dx, sobre + h / 2, ZP + 0.09);
      malla(new THREE.SphereGeometry(0.012, 8, 6).scale(1, 1.8, 1), mate("#ffd27a", { emissive: "#ffb347", emissiveIntensity: 1.6 }), fondo, balda.x + dx, sobre + h + 0.02, ZP + 0.09);
    }
    malla(new THREE.CylinderGeometry(0.045, 0.04, 0.14, 14), mate("#cfe3e8", { roughness: 0.2, transparent: true, opacity: 0.7 }), fondo, balda.x, sobre + 0.07, ZP + 0.09);
    for (let k = 0; k < 7; k++) malla(new THREE.CylinderGeometry(0.004, 0.004, 0.26, 4), mate("#d9b06a"), fondo, balda.x + (k - 3) * 0.012, sobre + 0.2, ZP + 0.09).rotation.z = (k - 3) * 0.08;
    const hoja = mate("#2f8a4c", { roughness: 0.7 });
    const gHoja = new THREE.SphereGeometry(0.03, 8, 6).scale(1.3, 0.55, 1);
    malla(new THREE.CylinderGeometry(0.06, 0.045, 0.1, 16), mate("#c8673f"), fondo, balda.x - 0.26, sobre + 0.05, ZP + 0.09);
    for (const l of [-1, 1]) for (let k = 0; k < 9; k++) {
      const u = k / 8;
      malla(gHoja, hoja, fondo, balda.x - 0.26 + l * (0.05 + u * 0.04), sobre + 0.08 - u * 0.5, ZP + 0.12).rotation.set(0.3, k, 1.2 * l);
    }
    const mesa = { x: 1.62, z: -0.42 };
    malla(new THREE.CylinderGeometry(0.24, 0.24, 0.035, 32), mate("#a8693f"), grupo, mesa.x, 0.56, mesa.z);
    malla(new THREE.CylinderGeometry(0.025, 0.04, 0.54, 12), mate("#2a2522"), grupo, mesa.x, 0.28, mesa.z);
    malla(new THREE.CylinderGeometry(0.15, 0.17, 0.02, 24), mate("#2a2522"), grupo, mesa.x, 0.01, mesa.z);
    malla(new THREE.SphereGeometry(0.07, 16, 12), mate("#e8dccb", { roughness: 0.4 }), grupo, mesa.x + 0.06, 0.64, mesa.z - 0.05);
    malla(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 6), mate("#c9a24a", { metalness: 0.7 }), grupo, mesa.x + 0.06, 0.75, mesa.z - 0.05);
    malla(new THREE.CylinderGeometry(0.08, 0.13, 0.15, 24, 1, true), mate("#ffe2a8", { emissive: "#ffb85c", emissiveIntensity: 0.9, side: THREE.DoubleSide }), grupo, mesa.x + 0.06, 0.88, mesa.z - 0.05);
    malla(new THREE.CylinderGeometry(0.035, 0.03, 0.07, 16), mate(ROJO), grupo, mesa.x - 0.1, 0.612, mesa.z + 0.08);
    malla(new THREE.TorusGeometry(0.02, 0.006, 6, 12), mate(ROJO), grupo, mesa.x - 0.14, 0.615, mesa.z + 0.08).rotation.y = Math.PI / 2;
    const planta = { x: 2.25, z: -0.62 };
    malla(new THREE.CylinderGeometry(0.17, 0.13, 0.34, 24), mate("#efe6d6"), grupo, planta.x, 0.17, planta.z);
    const gHojaG = new THREE.CircleGeometry(0.16, 16);
    gHojaG.scale(0.75, 1, 1);
    const hojaG = mate("#2a7a48", { side: THREE.DoubleSide, roughness: 0.6 });
    for (let k = 0; k < 11; k++) {
      const a = k * 2.4;
      const alto = 0.55 + (k % 4) * 0.2;
      const r = 0.12 + (k % 3) * 0.08;
      malla(new THREE.CylinderGeometry(0.006, 0.008, alto, 5), mate("#3d6b3f"), grupo, planta.x + Math.cos(a) * r * 0.5, 0.3 + alto / 2, planta.z + Math.sin(a) * r * 0.5).rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25);
      const h = malla(gHojaG, hojaG, grupo, planta.x + Math.cos(a) * r, 0.3 + alto, planta.z + Math.sin(a) * r);
      h.rotation.set(-0.9, a, 0, "YXZ");
    }
    const cojin2 = cojinDe(0.36, 0.36, 0.15, telaVerde, 1.0, 0.77, -0.2);
    cojin2.rotation.set(-0.22, -0.4, -0.15);
    const cojin3 = cojinDe(0.3, 0.3, 0.13, telaAmarilla, 0.78, 0.74, -0.28);
    cojin3.rotation.set(-0.2, -0.2, 0.1);
    const borla = mate(CREMA, { roughness: 1 });
    for (const x of [-1, 1]) for (const y of [-1, 1]) malla(new THREE.IcosahedronGeometry(0.022, 1), borla, cojin3, x * 0.15, y * 0.15, 0);
    malla(new THREE.CylinderGeometry(0.2, 0.16, 0.26, 20), mate("#c49a64", { roughness: 0.95 }), grupo, -1.65, 0.13, 0.55);
    for (const [dx, k] of [[-0.05, "#e9475a"], [0.06, CREMA]]) malla(new THREE.CapsuleGeometry(0.07, 0.2, 4, 10).rotateZ(1.2), mate(k), grupo, -1.65 + dx, 0.3, 0.55 + dx);
    const calcetin = new THREE.Shape([[0, 0], [0.07, 0], [0.07, -0.16], [0.13, -0.2], [0.12, -0.25], [0.02, -0.25], [0, -0.2]].map(([x, y]) => new THREE.Vector2(x, y)));
    const gCalcetin = new THREE.ExtrudeGeometry(calcetin, { depth: 0.03, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 });
    for (const [x, k] of [[-0.42, ROJO], [-0.14, VERDE], [0.14, ROJO], [0.42, VERDE]]) {
      malla(gCalcetin, mate(k), fondo, x - 0.035, 0.98, ZP + 0.06);
      caja(0.1, 0.04, 0.05, 0.015, mate(CREMA), x, 0.985, ZP + 0.075, fondo);
    }
  }


  const arbol = new THREE.Group();
  arbol.position.set(-1.75, 0, -0.1);
  grupo.add(arbol);
  malla(new THREE.CylinderGeometry(0.21, 0.16, 0.3, 24), mate(ROJO), arbol, 0, 0.15, 0);
  malla(new THREE.CylinderGeometry(0.06, 0.07, 0.4, 12), pata, arbol, 0, 0.4, 0);
  const bolaG = new THREE.SphereGeometry(0.055, 18, 14);
  const bolasM = [ROJO, AMARILLO, "#f6ead6"].map((c) => mate(c, { roughness: 0.18, metalness: 0.35 }));
  [[0.72, 0.8, 0.82, "#1f6b45"], [0.6, 0.72, 1.2, "#25774d"], [0.46, 0.64, 1.56, "#2c8456"], [0.31, 0.52, 1.88, "#34915f"]].forEach(([r, h, y, verde], i) => {
    const g = new THREE.ConeGeometry(r, h, 44, 1);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const radio = Math.hypot(p.getX(k), p.getZ(k));
      if (p.getY(k) > 0 || radio < 0.01) continue;
      const onda = Math.cos(Math.atan2(p.getZ(k), p.getX(k)) * 11);
      p.setXYZ(k, p.getX(k) * (1 + 0.08 * onda), p.getY(k) - 0.05 * onda, p.getZ(k) * (1 + 0.08 * onda));
    }
    g.computeVertexNormals();
    malla(g, mate(verde), arbol, 0, y, 0);
    for (let k = 0; k < 9 - i; k++) {
      const a = (k / (9 - i)) * Math.PI * 2 + i * 0.5;
      malla(bolaG, bolasM[(k + i) % 3], arbol, Math.cos(a) * r * 0.93, y - h / 2 + 0.03, Math.sin(a) * r * 0.93);
    }
    for (let k = 0; k < 13 - i * 2; k++) {
      const a = (k / (13 - i * 2)) * Math.PI * 2 + i;
      const b = new THREE.Mesh(gBombilla, bombillas[(k + i) % 5]);
      b.position.set(Math.cos(a) * r * 0.66, y - h * 0.14, Math.sin(a) * r * 0.66);
      arbol.add(b);
    }
  });
  const estrella = new THREE.Shape(Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    return new THREE.Vector2(Math.cos(a), Math.sin(a)).multiplyScalar(i % 2 ? 0.065 : 0.15);
  }));
  malla(new THREE.ExtrudeGeometry(estrella, { depth: 0.03, bevelSize: 0.01, bevelThickness: 0.01 }), mate(AMARILLO, { emissive: "#ffb000", emissiveIntensity: 0.8 }), arbol, 0, 2.24, -0.015);
  for (const [x, z, t, papel, lazo, giro] of [[0.55, 0.62, 0.34, "#4fc3ff", CREMA, 0.3], [0.1, 0.85, 0.26, CREMA, ROJO, -0.2], [-0.5, 0.7, 0.38, ROJO, AMARILLO, 0.1]]) {
    const r = new THREE.Group();
    r.position.set(x, t * 0.4, z);
    r.rotation.y = giro;
    arbol.add(r);
    const cinta = mate(lazo, { roughness: 0.4 });
    caja(t, t * 0.8, t, 0.015, mate(papel), 0, 0, 0, r);
    caja(t * 1.02, t * 0.82, t * 0.16, 0.008, cinta, 0, 0, 0, r);
    caja(t * 0.16, t * 0.82, t * 1.02, 0.008, cinta, 0, 0, 0, r);
    for (const q of [-1, 1]) malla(new THREE.TorusGeometry(t * 0.13, t * 0.035, 8, 20), cinta, r, q * t * 0.12, t * 0.5, 0).rotation.y = q * 0.5;
  }


  const cTele = Object.assign(document.createElement("canvas"), { width: 256, height: 144 }).getContext("2d");
  const pantalla = new THREE.CanvasTexture(cTele.canvas);
  pantalla.colorSpace = THREE.SRGBColorSpace;
  function pintarTele(t) {
    const c = cTele;
    c.fillStyle = "#2a1020";
    c.fillRect(0, 0, 256, 144);
    c.fillStyle = "#7a3f34";
    for (let y = 0; y < 144; y += 12) for (let x = -26; x < 256; x += 26) c.fillRect(x + ((y / 12) % 2) * 13, y, 24, 10);
    c.fillStyle = "#150709";
    c.beginPath(); c.roundRect(58, 34, 140, 124, [40, 40, 0, 0]); c.fill();
    c.fillStyle = CREMA;
    c.fillRect(40, 20, 176, 9);
    [ROJO, VERDE, ROJO, VERDE].forEach((k, i) => {
      c.fillStyle = k;
      c.fillRect(62 + i * 36, 29, 13, 22);
      c.fillRect(62 + i * 36, 43, 20, 9);
      c.fillStyle = "#fff";
      c.fillRect(60 + i * 36, 27, 17, 6);
    });
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 22; i++) {
      const v = (t * (0.7 + (i % 5) * 0.12) + i * 0.37) % 1;
      const x = 128 + Math.sin(i * 2.4) * 40 * (1 - v * 0.6) + Math.sin(t * 5 + i) * 4;
      const y = 128 - v * 70;
      const r = 20 * (1 - v) + 3;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, v < 0.35 ? "#ffd27a" : "#ff8a2e");
      g.addColorStop(1, "#ff5a0000");
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    c.globalCompositeOperation = "source-over";
    c.fillStyle = "#5a2d18";
    c.beginPath(); c.roundRect(84, 124, 88, 12, 6); c.fill();
    const rojo = "#e50914";
    c.fillStyle = rojo;
    c.fillRect(10, 8, 4, 20);
    c.fillRect(20, 8, 4, 20);
    c.beginPath(); c.moveTo(10, 8); c.lineTo(14, 8); c.lineTo(24, 28); c.lineTo(20, 28); c.fill();
    const fondoBarra = c.createLinearGradient(0, 108, 0, 144);
    fondoBarra.addColorStop(0, "#0000");
    fondoBarra.addColorStop(1, "#000a");
    c.fillStyle = fondoBarra;
    c.fillRect(0, 108, 256, 36);
    c.fillStyle = "#fff";
    c.font = "700 9px system-ui, sans-serif";
    c.fillText("Chimenea de Navidad", 12, 128);
    const visto = 0.62 + (t % 600) / 6000;
    c.fillStyle = "#8a8a8a";
    c.fillRect(12, 134, 232, 2.5);
    c.fillStyle = rojo;
    c.fillRect(12, 134, 232 * visto, 2.5);
    c.beginPath(); c.arc(12 + 232 * visto, 135.2, 3.6, 0, 7); c.fill();
    pantalla.needsUpdate = true;
  }
  pintarTele(0);
  const negro = mate("#15171c", { roughness: 0.4 });
  caja(2.2, 0.42, 0.42, 0.04, mate("#8a5535"), 0, 0.26, 3.3, delante);
  caja(1.92, 1.12, 0.07, 0.03, negro, 0, 1.78, 3.3, delante);
  const cristal = lamina(1.8, 1.01, new THREE.MeshBasicMaterial({ map: pantalla }), 3.26, delante);
  cristal.position.y = 1.78;
  cristal.rotation.y = Math.PI;
  guirnalda([[-2, 2.95, 3.62], [-1, 2.6, 3.6], [0, 2.8, 3.62], [1, 2.6, 3.6], [2, 2.95, 3.62]], 0.2, delante);

  {
    const ZB = 3.6;
    const YB = 2.47;
    caja(1.76, 0.045, 0.2, 0.012, mate("#a8693f"), 0, YB, ZB, delante);
    for (const x of [-0.72, 0.72]) caja(0.025, 0.08, 0.14, 0.005, mate("#2a2522"), x, YB - 0.06, ZB + 0.02, delante);
    const arriba = YB + 0.0225;
    let x = 0.84;
    for (const [color, w, h] of [[ROJO, 0.05, 0.2], [AMARILLO, 0.04, 0.17], ["#4fc3ff", 0.055, 0.21], [CREMA, 0.035, 0.16], [VERDE, 0.05, 0.19], ["#ff8fd0", 0.04, 0.18]]) {
      caja(w, h, 0.14, 0.006, mate(color), x - w / 2, arriba + h / 2, ZB, delante);
      x -= w + 0.006;
    }
    const tumbado = caja(0.15, 0.035, 0.12, 0.006, mate("#8a5535"), x - 0.1, arriba + 0.0175, ZB, delante);
    tumbado.rotation.y = 0.2;
    const lamTex = lienzoDe(160, 200, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 200);
      g.addColorStop(0, "#1c2a5e");
      g.addColorStop(1, "#4b5aa0");
      c.fillStyle = g;
      c.fillRect(0, 0, 160, 200);
      c.fillStyle = "#fff4d6";
      c.beginPath(); c.arc(110, 52, 18, 0, 7); c.fill();
      c.fillStyle = "#e9edff";
      c.beginPath(); c.moveTo(0, 200); c.lineTo(0, 140); c.lineTo(50, 100); c.lineTo(95, 150); c.lineTo(130, 120); c.lineTo(160, 145); c.lineTo(160, 200); c.fill();
      c.fillStyle = "#1f7a4d";
      for (const [px, py] of [[30, 170], [60, 180], [120, 175]]) { c.beginPath(); c.moveTo(px, py - 34); c.lineTo(px - 12, py); c.lineTo(px + 12, py); c.fill(); }
    });
    const cuadro = new THREE.Group();
    cuadro.position.set(0.18, arriba, ZB + 0.03);
    cuadro.rotation.set(-0.12, Math.PI, 0);
    delante.add(cuadro);
    caja(0.26, 0.32, 0.02, 0.006, mate(CREMA), 0, 0.16, 0, cuadro);
    lamina(0.2, 0.26, mate("#ffffff", { map: lamTex }), 0.011, cuadro).position.y = 0.16;
    const llama = mate("#ffd27a", { emissive: "#ffb347", emissiveIntensity: 1.6 });
    for (const [vx, vh] of [[-0.12, 0.12], [-0.2, 0.08], [-0.27, 0.1]]) {
      malla(new THREE.CylinderGeometry(0.026, 0.026, vh, 16), mate(CREMA), delante, vx, arriba + vh / 2, ZB - 0.02);
      malla(new THREE.SphereGeometry(0.012, 10, 8).scale(1, 1.8, 1), llama, delante, vx, arriba + vh + 0.02, ZB - 0.02);
    }
    const hoja = mate("#2f8a4c", { roughness: 0.7 });
    const gHoja = new THREE.SphereGeometry(0.03, 8, 6).scale(1.3, 0.55, 1);
    malla(new THREE.CylinderGeometry(0.06, 0.045, 0.1, 18), mate("#c8673f"), delante, -0.6, arriba + 0.05, ZB);
    for (let k = 0; k < 9; k++) malla(gHoja, hoja, delante, -0.6 + azar(-0.06, 0.06), arriba + 0.12 + azar(0, 0.05), ZB + azar(-0.05, 0.03)).rotation.set(azar(-1, 1), azar(0, 3), azar(-0.6, 0.6));
    for (let k = 0; k < 10; k++) {
      const u = k / 9;
      malla(gHoja, hoja, delante, -0.68 - u * 0.2, arriba + 0.06 - u * 0.36, ZB - 0.06).rotation.set(0.4, azar(0, 3), 1.1 + azar(-0.4, 0.4));
    }
    const papel = mate("#fff0cf", { emissive: "#ffc061", emissiveIntensity: 0.9, roughness: 0.6 });
    const hilo = mate("#2a2522");
    for (const [sx, sy, t] of [[0.98, 3.2, 1.0], [-0.3, 3.42, 0.8], [-1.0, 3.1, 0.9]]) {
      const e = malla(new THREE.ExtrudeGeometry(estrella, { depth: 0.05, bevelSize: 0.015, bevelThickness: 0.02, bevelSegments: 2 }), papel, delante, sx, sy, 3.5);
      e.scale.setScalar(1.25 * t);
      malla(new THREE.CylinderGeometry(0.003, 0.003, 5.4 - sy, 4), hilo, delante, sx, (5.4 + sy) / 2 + 0.18, 3.52);
    }
  }


  const laton = mate("#ffd36b", { metalness: 0.8, roughness: 0.3 });
  const oscuro = mate("#1b1d22");
  caja(1.5, 0.72, 0.42, 0.04, mate("#8a5535", { roughness: 0.6 }), E.x, 0.42, -0.7, fondo);
  for (const l of [-1, 1]) {
    caja(0.66, 0.56, 0.02, 0.02, mate("#a0663f", { roughness: 0.6 }), E.x + l * 0.36, 0.43, -0.485, fondo);
    malla(new THREE.SphereGeometry(0.022, 12, 10), laton, fondo, E.x + l * 0.07, 0.46, -0.465);
    for (const z of [-0.85, -0.55]) malla(new THREE.CylinderGeometry(0.025, 0.02, 0.08, 10), pata, fondo, E.x + l * 0.66, 0.04, z);
    malla(new THREE.CylinderGeometry(0.083, 0.083, 0.012, 28).rotateX(Math.PI / 2), oscuro, fondo, E.x - 0.2 + l * 0.2, 0.9, -0.622);
  }
  caja(0.62, 0.26, 0.15, 0.045, mate("#f3efe6", { roughness: 0.5 }), E.x - 0.2, 0.91, -0.7, fondo);
  caja(0.17, 0.09, 0.012, 0.005, oscuro, E.x - 0.2, 0.92, -0.622, fondo);
  const frontalRadio = lienzoDe(1024, 420, (c) => {
    c.fillStyle = "#eeeae1";
    c.fillRect(0, 0, 1024, 420);
    for (const x of [190, 834]) {
      c.fillStyle = "#bbbcb6";
      c.beginPath(); c.arc(x, 220, 166, 0, 7); c.fill();
      c.fillStyle = "#272a30";
      c.beginPath(); c.arc(x, 220, 151, 0, 7); c.fill();
      c.save();
      c.beginPath(); c.arc(x, 220, 143, 0, 7); c.clip();
      c.fillStyle = "#777b80";
      for (let a = -140; a <= 140; a += 13) for (let b = -140; b <= 140; b += 13) {
        c.beginPath(); c.arc(x + a, 220 + b, 2.7, 0, 7); c.fill();
      }
      c.restore();
      c.fillStyle = "#191d23";
      c.beginPath(); c.arc(x, 220, 44, 0, 7); c.fill();
    }
    c.fillStyle = "#1b2028";
    c.fillRect(380, 40, 264, 52);
    c.strokeStyle = "#d2d7c6";
    c.lineWidth = 2;
    for (let x = 390; x < 640; x += 13) { c.beginPath(); c.moveTo(x, 54); c.lineTo(x, x % 2 ? 68 : 79); c.stroke(); }
    c.fillStyle = "#e94d42"; c.fillRect(526, 45, 4, 43);
    c.strokeStyle = "#a5a9aa"; c.lineWidth = 9; c.strokeRect(382, 116, 260, 184);
    c.fillStyle = "#252b33"; c.fillRect(387, 121, 250, 174);
    c.fillStyle = "#c9c4b8"; c.fillRect(412, 150, 200, 104);
    for (const x of [460, 564]) {
      c.fillStyle = "#3b302b"; c.beginPath(); c.arc(x, 210, 31, 0, 7); c.fill();
      c.fillStyle = "#eeeae1"; c.beginPath(); c.arc(x, 210, 14, 0, 7); c.fill();
    }
    c.fillStyle = "#327a59"; c.fillRect(412, 156, 200, 16);
    for (let i = 0; i < 4; i++) {
      c.fillStyle = i === 0 ? "#23794e" : "#d6d7d1";
      c.fillRect(380 + i * 68, 332, 58, 45);
    }
    c.fillStyle = "#fff"; c.beginPath(); c.moveTo(400, 341); c.lineTo(400, 367); c.lineTo(420, 354); c.fill();
    c.fillStyle = "#353a40"; c.fillRect(470, 343, 7, 23); c.fillRect(483, 343, 7, 23);
  });
  const frontal = lamina(0.57, 0.224, mate("#fff", { map: frontalRadio, roughness: 0.5 }), -0.607, fondo);
  frontal.position.set(E.x - 0.2, 0.91, -0.607);
  malla(new THREE.TorusGeometry(0.2, 0.013, 8, 30, Math.PI).scale(1, 0.4, 1), oscuro, fondo, E.x - 0.2, 1.03, -0.7);
  if (flores) {
    const ramo = new THREE.TextureLoader().load("css/jarron.webp");
    ramo.colorSpace = THREE.SRGBColorSpace;
    const jarron = lamina(0.36, 0.414, new THREE.MeshBasicMaterial({ map: ramo, transparent: true, color: "#e8d6cc" }), -0.62, fondo);
    jarron.position.x = E.x + 0.45;
    jarron.position.y = 0.98;
  }
  if (!flores) malla(new THREE.CylinderGeometry(0.085, 0.065, 0.13, 20), mate(AMARILLO), fondo, E.x + 0.47, 0.845, -0.7);
  const gHoja = new THREE.SphereGeometry(0.075, 10, 8).scale(0.42, 0.12, 1).translate(0, 0, 0.065);
  const hojas = [mate(VERDE), mate(ROJO)];
  for (let i = 0; i < (flores ? 0 : 18); i++) {
    const piso = i < 7 ? 0 : i < 13 ? 1 : 2;
    malla(gHoja, hojas[Math.min(piso, 1)], fondo, E.x + 0.47, 0.96 + [0, 0.03, 0.05][piso], -0.7).rotation.set(piso === 2 ? -0.7 : -0.15, i * 2.4, 0, "YXZ");
  }
  const roble = mate("#d9b98f", { roughness: 0.6 });
  const n = cintas.length;
  const cabe = primeraCinta(n);
  const anchoCaja = (E.x - cabe) * 2 + 0.034;
  caja(Math.max(1.4, anchoCaja + 0.2), 0.04, 0.3, 0.012, roble, E.x, CINTAS.base - 0.02, -0.8, fondo);
  for (const l of [-1, 1]) caja(0.024, CINTAS.alto + 0.03, 0.24, 0.005, roble, E.x + l * (anchoCaja / 2 + 0.012), CINTAS.base + CINTAS.alto / 2 + 0.015, -0.82, fondo);
  caja(anchoCaja + 0.048, 0.024, 0.24, 0.005, roble, E.x, CINTAS.base + CINTAS.alto + 0.035, -0.82, fondo);
  const etiquetas = lienzoDe(Math.max(1, cintas.length) * 128, 819, (c) => {
    cintas.forEach((cinta, i) => {
      const [a, b] = cinta.colores;
      const x = i * 128;
      c.fillStyle = a; c.fillRect(x, 0, 128, 819);
      c.fillStyle = b; c.fillRect(x, 696, 128, 123);
      c.fillStyle = "#ffffff50"; c.fillRect(x + 2, 0, 5, 819);
      c.save();
      c.translate(x + 63, 38); c.rotate(Math.PI / 2);
      const [r, g, az] = [1, 3, 5].map((k) => parseInt(a.slice(k, k + 2), 16));
      c.fillStyle = r * 0.299 + g * 0.587 + az * 0.114 > 140 ? "#111216" : "#fff";
      c.font = '700 55px "Cabinet Grotesk", system-ui, sans-serif';
      c.textBaseline = "middle";
      c.fillText(cinta.lomoVacio ? "" : cinta.titulo, 0, 0, 640);
      c.restore();
    });
  });
  const carasLomo = mate("#fff", { map: etiquetas, roughness: 0.45 });
  cintas.forEach(({ colores: [a, b] }, i) => {
    const ultima = i === n - 1;
    const { ancho: w, alto: h, base, frente: z } = CINTAS;
    const g = new THREE.Group();
    g.position.set(cabe + i * (w + HUECO) + (ultima ? h * 0.087 : 0), base, z);
    g.rotation.z = ultima ? 0.0873 : 0;
    fondo.add(g);
    caja(w, h * 0.85, 0.2, 0.004, mate(a, { roughness: 0.4 }), w / 2, h * 0.575, -0.102, g);
    caja(w, h * 0.15, 0.2, 0.004, mate(b, { roughness: 0.4 }), w / 2, h * 0.075, -0.102, g);
    const frente = new THREE.PlaneGeometry(w, h);
    const uv = frente.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setX(k, (i + uv.getX(k)) / cintas.length);
    malla(frente, carasLomo, g, w / 2, h / 2, 0).castShadow = false;
  });
  guirnalda([[E.x - 0.72, 1.33, -0.63], [E.x - 0.36, 1.24, -0.62], [E.x, 1.32, -0.63], [E.x + 0.36, 1.24, -0.62], [E.x + 0.72, 1.33, -0.63]], 0.13, fondo);
  const aviso = new THREE.Group();
  fondo.add(aviso);
  const amarillo = new THREE.MeshBasicMaterial({ color: AMARILLO });
  aviso.add(new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.026, 0.17, 20), amarillo));
  const punto = new THREE.Mesh(new THREE.SphereGeometry(0.03, 18, 14), amarillo);
  punto.position.y = -0.14;
  aviso.add(punto);

  const cuadros = mate("#ffffff", { side: THREE.DoubleSide, map: lienzoDe(256, 256, (c) => {
    c.fillStyle = "#f6ead6";
    c.fillRect(0, 0, 256, 256);
    c.globalAlpha = 0.6;
    for (const [k, w, color] of [[20, 64, ROJO], [150, 64, "#1f3d7a"], [112, 12, AMARILLO]]) {
      c.fillStyle = color;
      c.fillRect(k, 0, w, 256);
      c.fillRect(0, k, 256, w);
    }
    c.globalAlpha = 0.35;
    for (const [k, color] of [[48, "#fff6e6"], [182, "#fff6e6"], [96, "#1f3d7a"], [232, ROJO]]) {
      c.fillStyle = color;
      c.fillRect(k, 0, 3, 256);
      c.fillRect(0, k, 256, 3);
    }
    c.globalAlpha = 0.07;
    for (let y = 0; y < 256; y += 2) { c.fillStyle = y % 4 ? "#000" : "#fff"; c.fillRect(0, y, 256, 1); }
    for (let x = 0; x < 256; x += 2) { c.fillStyle = x % 4 ? "#fff" : "#000"; c.fillRect(x, 0, 1, 256); }
  }, [2, 2]) });


  const halo = lienzoDe(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 10, 128, 128, 128);
    g.addColorStop(0, "rgba(255,170,60,.95)");
    g.addColorStop(0.35, "rgba(255,130,30,.42)");
    g.addColorStop(1, "rgba(255,110,20,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });
  const matDonut = mate("#ffb21f", { emissive: "#ff8a12", emissiveIntensity: 1.25, roughness: 0.35 });
  const matHueco = mate("#2a2522", { metalness: 0.6, roughness: 0.35 });
  const matHalo = new THREE.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  function lampara(padre, x, y, z, giro) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = giro;
    padre.add(g);
    malla(new THREE.TorusGeometry(0.12, 0.088, 20, 44).scale(1, 1, 0.62), matDonut, g, 0, 0, 0.075).castShadow = false;
    malla(new THREE.CylinderGeometry(0.04, 0.04, 0.07, 20).rotateX(Math.PI / 2), matHueco, g, 0, 0, 0.05);
    lamina(1.15, 1.15, matHalo, 0.012, g);
  }
  const LAMPARA = { x: -1.2, y: 1.7 };
  lampara(fondo, LAMPARA.x, LAMPARA.y, PARED, 0);
  lampara(delante, -1.28, 1.85, 3.7, Math.PI);
  {
    const g = new THREE.Group();
    g.position.set(1.13, 0, 3.5);
    delante.add(g);
    const roble = mate("#b07a4a", { roughness: 0.6 });
    const NUDO = 1.27;
    const arriba = new THREE.Vector3(0, 1, 0);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 0.4;
      const pie = new THREE.Vector3(Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2);
      const hacia = new THREE.Vector3(0, NUDO, 0).sub(pie);
      const largo = hacia.length();
      const pata = malla(new THREE.CylinderGeometry(0.011, 0.016, largo, 8).translate(0, largo / 2, 0), roble, g, pie.x, 0, pie.z);
      pata.quaternion.setFromUnitVectors(arriba, hacia.normalize());
    }
    malla(new THREE.CylinderGeometry(0.022, 0.026, 0.06, 12), mate("#c9a35a", { metalness: 0.8, roughness: 0.3 }), g, 0, NUDO, 0);
    malla(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 8), mate("#c9a35a", { metalness: 0.8, roughness: 0.3 }), g, 0, 1.5, 0);
    const pantallaLamp = new THREE.CylinderGeometry(0.12, 0.17, 0.26, 28, 1, true);
    malla(pantallaLamp, mate("#fff1d6", { emissive: "#ffc46b", emissiveIntensity: 0.85, side: THREE.DoubleSide, roughness: 0.9 }), g, 0, 1.86, 0).castShadow = false;
    malla(new THREE.CircleGeometry(0.16, 24).rotateX(Math.PI / 2), mate("#fff6e0", { emissive: "#ffd27a", emissiveIntensity: 1.4 }), g, 0, 1.74, 0);
    for (const y of [1.73, 1.99]) malla(new THREE.TorusGeometry(y < 1.8 ? 0.17 : 0.12, 0.005, 6, 28).rotateX(Math.PI / 2), mate("#c9a35a", { metalness: 0.8, roughness: 0.3 }), g, 0, y, 0);
    const resplandor = lamina(1.3, 1.3, matHalo, 0, g);
    resplandor.position.set(0, 1.86, 0.27);
    resplandor.rotation.y = Math.PI;
  }
  {
    const g = new THREE.Group();
    g.position.set(-1.18, 0, 3.5);
    delante.add(g);
    malla(new THREE.CylinderGeometry(0.15, 0.12, 0.34, 20), mate("#e9e2d6", { roughness: 0.6 }), g, 0, 0.17, 0);
    const hoja = mate("#2f7a4a", { roughness: 0.7, side: THREE.DoubleSide });
    for (let k = 0; k < 8; k++) {
      const a = k * 2.4;
      const alto = 0.7 + (k % 3) * 0.22;
      const tallo = malla(new THREE.CylinderGeometry(0.006, 0.009, alto, 6).translate(0, alto / 2, 0), mate("#3c6b3a"), g, 0, 0.3, 0);
      tallo.rotation.set(Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3);
      const h = malla(new THREE.SphereGeometry(0.1, 12, 8).scale(0.55, 1.5, 0.08), hoja, tallo, 0, alto + 0.1, 0);
      h.rotation.set(0.2, a, 0.25);
    }
  }
  const tenue = new THREE.PointLight("#ffa850", 2.4, 3.6, 1.5);
  tenue.position.set(LAMPARA.x + 0.1, LAMPARA.y - 0.1, PARED + 0.45);
  grupo.add(tenue);

  const portadaLibro = lienzoDe(256, 336, (c) => {
    c.fillStyle = "#111216";
    c.fillRect(0, 0, 256, 336);
    c.save();
    c.translate(128, 132);
    c.strokeStyle = "#f4eedf";
    c.lineWidth = 3;
    c.beginPath();
    for (let i = 0; i < 16; i++) {
      const r = i % 2 ? 26 : 64;
      const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
      c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.closePath();
    c.stroke();
    c.restore();
    c.fillStyle = "#f4eedf";
    c.textAlign = "center";
    c.font = '800 40px "Cabinet Grotesk", system-ui, sans-serif';
    c.fillText("RIP DREAMS", 128, 252, 220);
    c.font = '700 15px Satoshi, system-ui, sans-serif';
    c.fillText("DELLAFUENTE", 128, 40);
    c.fillStyle = "#b8b2a6";
    c.font = '700 11px Satoshi, system-ui, sans-serif';
    c.fillText("METROPOLITANO", 128, 300);
  });
  const libro = new THREE.Group();
  libro.position.set(-0.96, 0.6, 0.0);
  libro.rotation.set(-0.32, 0.38, 0, "YXZ");
  grupo.add(libro);
  caja(0.2, 0.262, 0.03, 0.006, mate("#111216", { roughness: 0.7 }), 0, 0.131, 0, libro);
  caja(0.19, 0.252, 0.026, 0.004, mate("#f2ede2"), 0.006, 0.131, 0, libro);
  lamina(0.2, 0.262, mate("#ffffff", { map: portadaLibro, roughness: 0.6 }), 0.0155, libro).position.y = 0.131;

  for (const g of [fondo, delante, arbol]) juntar(g, { hondo: true, salvo: [aviso] });
  juntar(grupo);
  let cuadro = 0;
  return {
    cuadros,
    pintar(t, { haciaTele, aviso: hay, fiesta = 0, compas = 0 }) {
      fondo.visible = arbol.visible = !haciaTele;
      delante.visible = haciaTele;
      bombillas.forEach((m, k) => m.color.set(COLORES[k]).multiplyScalar(THREE.MathUtils.lerp(0.55 + 0.75 * Math.max(0, Math.sin(t * 2.2 + k * 1.26)), 0.35 + 1.25 * Math.max(0, Math.cos(compas / 2 - k * 1.2566)) ** 3, fiesta)));
      ventanas.pintar(t);
      if (haciaTele && cuadro++ % 4 === 0) pintarTele(t);
      aviso.visible = hay;
      aviso.position.set(cabe - 0.075, 1.86 + Math.abs(Math.sin(t * 3.4)) * 0.08, -0.62);
    },
  };
}
