// La llave del hotel (cuelga delante de la cámara), y el hotel de papel con la ventana que se enciende.
import * as THREE from "three";
import { Recortable } from "./papel.js";
import { crearPersona } from "./personas3d.js";
import { relleno } from "./peluche.js";

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const TINTA = "#4b3527";
const rebote = (t, f = 6.5) => (t <= 0 ? 0 : 1 - Math.exp(-3.6 * t) * Math.cos(f * t));

function textura(w, h, pintar) {
  const c = Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d");
  c.lineJoin = c.lineCap = "round";
  pintar(c);
  const t = new THREE.CanvasTexture(c.canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const corazon = (c, x, y, r) => {
  c.beginPath();
  c.moveTo(x, y + r);
  c.bezierCurveTo(x - r * 1.9, y - r * 0.3, x - r * 0.9, y - r * 1.5, x, y - r * 0.5);
  c.bezierCurveTo(x + r * 0.9, y - r * 1.5, x + r * 1.9, y - r * 0.3, x, y + r);
  c.fill();
};
// Parte el texto en líneas que quepan.
function lineas(c, texto, ancho) {
  const salen = [""];
  for (const p of texto.split(" ")) {
    const prueba = `${salen.at(-1)} ${p}`.trim();
    if (!salen.at(-1) || c.measureText(prueba).width <= ancho) salen[salen.length - 1] = prueba;
    else salen.push(p);
  }
  return salen;
}

/* ---------- La tarjeta de la habitación ---------- */

// Cuelga de un cordón delante de la cámara; al cogerla vuela al lector de la puerta y se pasa por la ranura.
// Se sigue llamando crearLlave para no tocar el resto: la "cerradura" es ahora el lector.
export function crearLlave({ hotel, detalle }) {
  const raiz = new THREE.Group(); // el origen es el agujerito del que cuelga
  raiz.visible = false;
  const poner = (g, m, padre, x = 0, y = 0, z = 0) => {
    const p = new THREE.Mesh(g, m);
    p.position.set(x, y, z);
    padre.add(p);
    return p;
  };
  const [W, H, R] = [0.34, 0.215, 0.022];
  const CENTRO = -0.04 - H / 2; // el centro de la tarjeta, bajo el agujerito
  const forma = new THREE.Shape();
  forma.moveTo(-W / 2 + R, -H / 2).lineTo(W / 2 - R, -H / 2).quadraticCurveTo(W / 2, -H / 2, W / 2, -H / 2 + R)
    .lineTo(W / 2, H / 2 - R).quadraticCurveTo(W / 2, H / 2, W / 2 - R, H / 2).lineTo(-W / 2 + R, H / 2)
    .quadraticCurveTo(-W / 2, H / 2, -W / 2, H / 2 - R).lineTo(-W / 2, -H / 2 + R).quadraticCurveTo(-W / 2, -H / 2, -W / 2 + R, -H / 2);
  forma.holes.push(new THREE.Path().absellipse(0, H / 2 - 0.026, 0.026, 0.008, 0, Math.PI * 2));
  const g = new THREE.ExtrudeGeometry(forma, { depth: 0.004, bevelSize: 0.0015, bevelThickness: 0.0015, bevelSegments: 2, curveSegments: 8 });
  const { uv, position } = g.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i) / W + 0.5, position.getY(i) / H + 0.5);
  // Cara: granate como la franja del hotel, su nombre en cursiva, la H y lo que incluye
  const mapa = textura(1020, 645, (c) => {
    const fondo = c.createLinearGradient(0, 0, 1020, 645);
    fondo.addColorStop(0, "#8a1d28");
    fondo.addColorStop(1, "#5a0f1c");
    c.fillStyle = fondo;
    c.fillRect(0, 0, 1020, 645);
    // Ondas doradas, como el agua de los jardines
    c.strokeStyle = "#f6cf8633";
    c.lineWidth = 3;
    for (let k = 0; k < 9; k++) { c.beginPath(); for (let x = 0; x <= 1020; x += 20) c.lineTo(x, 470 + k * 22 + Math.sin(x / 70 + k) * 9); c.stroke(); }
    c.strokeStyle = "#f6cf86";
    c.lineWidth = 5;
    c.strokeRect(26, 26, 968, 593);
    // La H en su cubo blanco
    c.fillStyle = "#f7f5f0";
    c.fillRect(70, 150, 120, 120);
    c.fillStyle = "#1f5aa8";
    c.font = '800 92px system-ui, sans-serif';
    c.textAlign = "center";
    c.fillText("H", 130, 245);
    c.fillStyle = "#fff6e6";
    c.textAlign = "left";
    c.font = 'italic 400 84px Georgia, "Times New Roman", serif';
    lineas(c, hotel.replace(/^Hotel Maci[aà]\s+/i, "Hotel "), 720).forEach((l, i) => c.fillText(l, 225, 200 + i * 88, 740));
    c.fillStyle = "#f6cf86";
    c.font = '600 40px "Satoshi", system-ui, sans-serif';
    lineas(c, detalle, 860).forEach((l, i) => c.fillText(l, 70, 380 + i * 50));
    // El chip y el corazón de la habitación
    c.fillStyle = "#e9c46a";
    c.beginPath(); c.roundRect(840, 120, 110, 84, 14); c.fill();
    c.strokeStyle = "#a07a2a";
    c.lineWidth = 4;
    for (const y of [148, 176]) { c.beginPath(); c.moveTo(840, y); c.lineTo(950, y); c.stroke(); }
    c.beginPath(); c.moveTo(895, 120); c.lineTo(895, 204); c.stroke();
    c.fillStyle = "#ff8fb0";
    corazon(c, 895, 268, 22);
  });
  const plastico = new THREE.MeshStandardMaterial({ map: mapa, roughness: 0.35, metalness: 0.05, emissive: "#ffffff", emissiveMap: mapa, emissiveIntensity: 0.45 });
  const tarjeta = new THREE.Group();
  raiz.add(tarjeta);
  poner(g, plastico, tarjeta, 0, CENTRO, -0.002);
  // Cinta del cuello con su mosquetón
  const hilo = new THREE.MeshStandardMaterial({ color: "#8a1d28", roughness: 0.8, emissive: "#3a0810", emissiveIntensity: 0.5 });
  const metal = new THREE.MeshStandardMaterial({ color: "#e8b04a", metalness: 1, roughness: 0.25, envMapIntensity: 1.5, emissive: "#6b3d08", emissiveIntensity: 0.35 });
  poner(new THREE.TorusGeometry(0.016, 0.004, 10, 24), metal, tarjeta, 0, CENTRO + H / 2 - 0.026, 0);
  const cuerda = poner(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.01, 0], [0.01, 0.3, 0], [-0.01, 0.7, 0], [0, 1.3, 0]].map((p) => new THREE.Vector3(...p))), 30, 0.009, 8), hilo, raiz);
  const ARRANCA = new THREE.Vector3(0, CENTRO, 0); // del agujerito al centro de la tarjeta

  return {
    raiz,
    // t: segundos desde que cae. fuga: de 0 a 1, cuánto se ha ido ya hacia la puerta. mete: de 0 a 1, cuánto ha pasado por la ranura.
    // vuelta: la espera mientras el lector lo comprueba. cerradura y recto: dónde está el lector y hacia dónde mira la fachada.
    pintar(t, quieto, { fuga = 0, mete = 0, fin, cerradura, recto } = {}) {
      raiz.visible = t > 0 && !fin;
      if (!raiz.visible) return;
      const cae = quieto ? 1 : rebote(t * 1.15, 5);
      const mece = quieto ? 0 : Math.exp(-t * 0.6) * 0.4 + 0.035;
      raiz.position.set(0, lerp(1.2, 0.36, cae), -1.5);
      raiz.rotation.set(0, Math.sin(t * 1.25) * mece * 1.1, Math.sin(t * 2.7) * mece * 0.45);
      raiz.scale.setScalar(1);
      tarjeta.rotation.z = Math.sin(t * 3.3 + 1) * mece * 0.4;
      cuerda.visible = !fuga;
      if (!fuga) return;
      const u = fuga * fuga * (3 - 2 * fuga);
      // Plana contra la fachada, en vertical, y se pasa de arriba abajo por la ranura del lector
      const escala = lerp(1, 0.11, u);
      raiz.quaternion.slerp(recto, smoothstep(fuga, 0.1, 0.9));
      raiz.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2 * smoothstep(fuga, 0.3, 0.9))));
      raiz.scale.setScalar(escala);
      tarjeta.rotation.z = lerp(tarjeta.rotation.z, 0, u);
      // El centro de la tarjeta va a la ranura y baja por ella
      const centro = ARRANCA.clone().multiplyScalar(escala).applyQuaternion(raiz.quaternion);
      const sobre = new THREE.Vector3(0, lerp(0.025, -0.012, mete), 0.004).applyQuaternion(recto);
      raiz.position.lerp(centro.negate().add(cerradura).add(sobre), u);
    },
  };
}

/* ---------- Ellas dos en la ventana: fotos de las muñequitas 3D ---------- */

// Se fotografían una vez (detrás del telón) las mismas figuras de personas3d.js, de cintura para arriba y
// con la copa en alto; esas fotos van en la ventana. Dos por cada una: con la boca cerrada y hablando.
function retratar(renderer, nombre, lado) {
  const escena = new THREE.Scene();
  escena.add(new THREE.HemisphereLight("#fff4e6", "#a08070", 2.3));
  const sol = new THREE.DirectionalLight("#ffe2bf", 2.2);
  sol.position.set(-1.5 * lado, 2.5, 4);
  escena.add(sol);
  const camara = new THREE.OrthographicCamera(-0.5, 0.5, 0.61, -0.61, 0.1, 10);
  camara.position.set(0, 0.85, 4);
  camara.lookAt(0, 0.81, 0);
  const p = crearPersona(nombre, { ligera: true });
  p.raiz.rotation.y = -lado * 0.35; // de tres cuartos, mirando hacia la otra
  escena.add(p.raiz);
  // La copa de cava en la mano de dentro, levantada para brindar
  const copa = new THREE.Group();
  const vidrio = new THREE.MeshStandardMaterial({ color: "#eef6ff", roughness: 0.1, transparent: true, opacity: 0.55 });
  const cava = new THREE.MeshStandardMaterial({ color: "#ffd95e", roughness: 0.3, emissive: "#a07010", emissiveIntensity: 0.3 });
  copa.add(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.028, 0.17, 20).translate(0, 0.17, 0), vidrio));
  copa.add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.026, 0.12, 20).translate(0, 0.145, 0), cava));
  copa.add(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 8).translate(0, 0.045, 0), vidrio));
  escena.add(copa);
  const dentro = lado < 0 ? 1 : 0; // la mano que da hacia el centro
  const meta = new THREE.Vector3(-lado * 0.28, 0.72, 0.4);
  const manos = [null, null];
  manos[dentro] = meta;
  const mirar = new THREE.Vector3(-lado * 1.2, 0.95, 3);
  const mano = new THREE.Vector3();
  const antes = { color: renderer.getClearColor(new THREE.Color()), alfa: renderer.getClearAlpha(), relleno: relleno.value };
  relleno.value = 0.45;
  renderer.setClearColor(0x000000, 0);
  const fotos = [0, 0.75].map((habla) => {
    p.pintar(1, 0, { objetivo: mirar, habla, cara: "ilusion", depie: 1, quieto: true, manos, pesoManos: 1 });
    p.raiz.updateMatrixWorld(true);
    p.manos[dentro].getWorldPosition(mano);
    copa.position.copy(mano).add(new THREE.Vector3(0, -0.03, 0.03));
    const rt = new THREE.WebGLRenderTarget(480, 586, { samples: 4 });
    renderer.setRenderTarget(rt);
    renderer.clear();
    renderer.render(escena, camara);
    return rt.texture;
  });
  renderer.setRenderTarget(null);
  renderer.setClearColor(antes.color, antes.alfa);
  relleno.value = antes.relleno;
  escena.traverse((o) => { o.geometry?.dispose(); });
  return fotos;
}

/* ---------- El hotel ---------- */

export const HOTEL = { x: -0.78, y: 0.015, z: -1.45, w: 0.68, h: 0.56, d: 0.24, suite: 0.405 };
export function crearHotel({ hotel }, { casas, halo, renderer }) {
  const { w, h, d, suite } = HOTEL;
  const raiz = new THREE.Group();
  raiz.position.set(HOTEL.x, HOTEL.y, HOTEL.z);
  const K = 1500; // píxeles por unidad
  const [PW, PH] = [w * K, h * K];
  const px = (x) => (x + w / 2) * K;
  const py = (y) => (h - y) * K;
  const VENTANA = { w: 0.22, h: 0.165 };
  const luces = [];
  const OJO = { x: 0.078, y: 0.06 }; // la ranura del lector de tarjetas, a la derecha de la puerta
  // Como el de verdad: placas de color terracota, el ala izquierda con ventanitas detrás de una retícula blanca,
  // la torre de la derecha con sus letreros, columnas granates y entrada de cristal abajo.
  const fachada = textura(PW * 2, PH * 2, (c) => {
    c.scale(2, 2); // la puerta se ve de cerca
    c.fillStyle = "#cf7140";
    c.fillRect(0, 0, PW, PH);
    // Placas grandes, con sus juntas
    c.strokeStyle = "#b45c30";
    c.lineWidth = 2;
    for (let x = 0; x <= PW; x += 0.06 * K) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, PH); c.stroke(); }
    for (let y = 0; y <= PH; y += 0.05 * K) { c.beginPath(); c.moveTo(0, y); c.lineTo(PW, y); c.stroke(); }
    for (let i = 0; i < 40; i++) {
      c.fillStyle = `rgba(${i % 2 ? "255, 190, 140" : "150, 70, 30"}, 0.08)`;
      c.fillRect(Math.floor(Math.random() * 11) * 0.06 * K, Math.floor(Math.random() * 11) * 0.05 * K, 0.06 * K, 0.05 * K);
    }
    c.strokeStyle = TINTA;
    const caja = (color, x, y, an, al, l = 5) => {
      c.fillStyle = color;
      c.fillRect(x, y, an, al);
      c.lineWidth = l;
      c.strokeRect(x, y, an, al);
    };
    const ventana = (x, y, an, al, brilla) => {
      caja("#2f4560", px(x - an / 2), py(y + al), an * K, al * K, 3);
      c.fillStyle = "#8fb3cf55";
      c.fillRect(px(x - an / 2) + 3, py(y + al) + 3, an * K * 0.35, al * K - 6);
      if (brilla) luces.push([px(x - an / 2), py(y + al), an * K, al * K, brilla]);
    };
    // Ala izquierda: ventanas cuadradas y, delante, la retícula de tubos blancos
    const filas = [0.13, 0.2, 0.27, 0.34, 0.41, 0.48];
    const cols = [-0.31, -0.262, -0.214, -0.166];
    filas.forEach((y, j) => cols.forEach((x, i) => ventana(x, y, 0.024, 0.028, (i * 3 + j) % 5 === 1 ? 0.8 : (i + j) % 4 === 0 ? 0.5 : 0)));
    c.strokeStyle = "#f6f3ec";
    c.lineWidth = 6;
    for (const x of [-0.335, -0.286, -0.238, -0.19, -0.142]) { c.beginPath(); c.moveTo(px(x), py(0.53)); c.lineTo(px(x), py(0.1)); c.stroke(); }
    for (const y of [...filas.map((y) => y - 0.012), 0.53]) { c.beginPath(); c.moveTo(px(-0.335), py(y)); c.lineTo(px(-0.142), py(y)); c.stroke(); }
    c.strokeStyle = TINTA;
    // Torre derecha: ventanas altas y estrechas, y sus letreros
    for (const [x, y] of [[0.16, 0.42], [0.16, 0.3], [0.3, 0.42], [0.3, 0.3], [0.23, 0.48]]) ventana(x, y, 0.022, 0.05, x === 0.3 && y === 0.42 ? 0.9 : x === 0.16 && y === 0.3 ? 0.6 : 0);
    c.fillStyle = "#3a1d14";
    c.textAlign = "left";
    c.font = '800 15px "Cabinet Grotesk", system-ui, sans-serif';
    ["BAÑOS ÁRABES", "SALUD Y BELLEZA", "PISCINA"].forEach((l, i) => c.fillText(l, px(0.135), py(0.235) + i * 19));
    ["CONGRESOS", "CONVENCIONES"].forEach((l, i) => c.fillText(l, px(0.245), py(0.235) + i * 19));
    // Planta baja: cristal oscuro con reflejos, columnas granates y la puerta con su cerradura
    caja("#33505f", 0, py(0.1), PW, 0.1 * K, 4);
    const brillo = c.createLinearGradient(0, py(0.1), PW, PH);
    brillo.addColorStop(0, "#9fd0e033");
    brillo.addColorStop(0.5, "#ffffff00");
    brillo.addColorStop(1, "#9fd0e044");
    c.fillStyle = brillo;
    c.fillRect(0, py(0.1), PW, 0.1 * K);
    for (const x of [-0.3, -0.2, -0.1, 0.1, 0.2, 0.3]) caja("#6e2a22", px(x) - 11, py(0.1), 22, 0.1 * K, 3);
    caja("#5c2a20", 0, py(0.112), PW, 0.012 * K, 3); // la marquesina
    caja("#d8c7ae", px(-0.06), py(0.1), 0.12 * K, 0.1 * K, 4); // el marco de piedra clara
    // Detrás de las puertas de cristal, el vestíbulo con su luz cálida, el mostrador y una planta
    const vestibulo = c.createLinearGradient(0, py(0.092), 0, PH);
    vestibulo.addColorStop(0, "#ffe2a8");
    vestibulo.addColorStop(1, "#e89a52");
    caja(vestibulo, px(-0.05), py(0.092), 0.1 * K, 0.092 * K, 3);
    caja("#8a4a2c", px(-0.03), py(0.032), 0.06 * K, 0.026 * K, 3);
    c.fillStyle = "#4f7d3c";
    c.beginPath(); c.arc(px(0.038), py(0.03), 14, 0, 7); c.fill();
    c.fillStyle = "#fff6e0";
    c.beginPath(); c.arc(px(-0.022), py(0.075), 7, 0, 7); c.fill(); // la lámpara
    luces.push([px(-0.05), py(0.092), 0.1 * K, 0.092 * K, 1]);
    // El cartelito azul de la H, al otro lado
    caja("#1f5aa8", px(-0.085), py(0.075), 26, 30, 2);
    c.fillStyle = "#fff";
    c.font = '800 20px system-ui, sans-serif';
    c.textAlign = "center";
    c.fillText("H", px(-0.085) + 13, py(0.075) + 23);
    // Marco de la ventana grande: una de las cajas grises que sobresalen
    caja("#8f9298", px(-VENTANA.w / 2) - 18, py(suite + VENTANA.h / 2) - 18, VENTANA.w * K + 36, VENTANA.h * K + 36);
    c.strokeStyle = "#fbf1dc";
    c.lineWidth = 22;
    c.strokeRect(0, 0, PW, PH);
    c.strokeStyle = TINTA;
    c.lineWidth = 4;
    c.strokeRect(13, 13, PW - 26, PH - 26);
  });
  const encendidas = textura(PW / 2, PH / 2, (c) => {
    c.fillStyle = "#000";
    c.fillRect(0, 0, PW, PH);
    c.scale(0.5, 0.5);
    for (const [x, y, an, al, b] of luces) { c.fillStyle = `rgba(255, 178, 76, ${b})`; c.fillRect(x, y, an, al); }
  });
  const matFachada = new THREE.MeshLambertMaterial({ map: fachada, emissiveMap: encendidas, emissive: "#ffffff", emissiveIntensity: 0 });
  const poner = (g, m, x, y, z, padre = raiz) => {
    const p = new THREE.Mesh(g, m);
    p.position.set(x, y, z);
    padre.add(p);
    return p;
  };
  const cajas = poner(new Recortable().caja(w, h, d, { frente: "tapial" }).caja(w + 0.04, 0.025, d + 0.04, { frente: "tapial", y: h, dv: 0.1 }).caja(w + 0.1, 0.016, 0.14, { frente: "piedra", techo: "empedrado", y: -0.008, z: d / 2 + 0.06, dv: 0.1 }).hacer(), casas, 0, 0, 0);
  // El material de las casas espera el turno de encendido de cada copia.
  cajas.geometry.setAttribute("turno", new THREE.Float32BufferAttribute(new Float32Array(cajas.geometry.attributes.position.count), 1));
  cajas.castShadow = cajas.receiveShadow = true;
  const F = d / 2;
  poner(new THREE.PlaneGeometry(w, h), matFachada, 0, h / 2, F + 0.002).receiveShadow = true;

  // Puertas de cristal correderas y el lector de tarjetas con su luz
  const cristal = new THREE.MeshStandardMaterial({ color: "#a8d6e6", roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.45 });
  const marco = new THREE.MeshLambertMaterial({ color: "#3b2a22" });
  const puertas = [-1, 1].map((l) => {
    const hoja = new THREE.Group();
    raiz.add(hoja);
    poner(new THREE.BoxGeometry(0.049, 0.088, 0.003), cristal, 0, 0.046, 0, hoja);
    for (const [x, y, bw, bh] of [[0, 0.002, 0.05, 0.004], [0, 0.09, 0.05, 0.004], [l * -0.0235, 0.046, 0.004, 0.088], [l * 0.0235, 0.046, 0.004, 0.088]]) poner(new THREE.BoxGeometry(bw, bh, 0.005), marco, x, y, 0, hoja);
    poner(new THREE.BoxGeometry(0.003, 0.03, 0.006), new THREE.MeshStandardMaterial({ color: "#d9d4cc", metalness: 0.9, roughness: 0.25 }), l * -0.017, 0.046, 0.004, hoja); // el tirador
    return { hoja, l };
  });
  const lector = new THREE.Group();
  lector.position.set(OJO.x, OJO.y, F + 0.004);
  raiz.add(lector);
  poner(new THREE.BoxGeometry(0.022, 0.05, 0.01), new THREE.MeshStandardMaterial({ color: "#2a2d33", roughness: 0.4, metalness: 0.4 }), 0, -0.006, 0.005, lector);
  poner(new THREE.BoxGeometry(0.016, 0.003, 0.004), new THREE.MeshBasicMaterial({ color: "#050506" }), 0, 0.018, 0.0105, lector); // la ranura
  const led = new THREE.MeshBasicMaterial({ color: "#ff2b2b" });
  poner(new THREE.SphereGeometry(0.0035, 12, 8), led, 0, -0.02, 0.011, lector);
  const [rojo, verde] = [new THREE.Color("#ff2b2b"), new THREE.Color("#2bff6a")];

  // Rótulo en la azotea
  const rotulo = textura(1200, 300, (c) => {
    c.fillStyle = "#6e1f22";
    c.strokeStyle = "#fbf1dc";
    c.lineWidth = 14;
    c.beginPath();
    c.roundRect(10, 40, 1180, 220, 18);
    c.fill();
    c.stroke();
    c.fillStyle = "#fff6e6";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = 'italic 400 118px Georgia, "Times New Roman", serif';
    c.fillText(hotel.replace(/^Hotel Maci[aà]\s+/i, "Hotel "), 600, 154, 1120);
  });
  const matRotulo = new THREE.MeshLambertMaterial({ map: rotulo, alphaTest: 0.5, emissive: "#ffffff", emissiveMap: rotulo, emissiveIntensity: 0, side: THREE.DoubleSide });
  const letrero = poner(new THREE.PlaneGeometry(0.46, 0.115).translate(0, 0.0575, 0), matRotulo, 0, h + 0.035, F - 0.04);
  const cubo = textura(128, 128, (c) => {
    c.fillStyle = "#f7f5f0";
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = "#1f5aa8";
    c.font = '800 70px system-ui, sans-serif';
    c.textAlign = "center";
    c.fillText("H", 64, 88);
    c.strokeStyle = TINTA;
    c.lineWidth = 6;
    c.strokeRect(3, 3, 122, 122);
  });
  poner(new THREE.BoxGeometry(0.06, 0.06, 0.06), new THREE.MeshLambertMaterial({ map: cubo }), w / 2 - 0.07, h + 0.055, 0);

  // La habitación: luz cálida, cortinas, ellas dos y una botella de cava
  const cuarto = textura(660, 495, (c) => {
    const b = c.createRadialGradient(330, 190, 20, 330, 240, 420);
    b.addColorStop(0, "#fff0b8");
    b.addColorStop(0.5, "#ffc766");
    b.addColorStop(1, "#f0913c");
    c.fillStyle = b;
    c.fillRect(0, 0, 660, 495);
    for (const l of [0, 1]) {
      c.save();
      if (l) { c.translate(660, 0); c.scale(-1, 1); }
      c.fillStyle = "#c4485a";
      c.beginPath();
      c.moveTo(0, 0); c.lineTo(190, 0); c.quadraticCurveTo(170, 250, 60, 330); c.quadraticCurveTo(90, 420, 84, 495); c.lineTo(0, 495);
      c.fill();
      c.strokeStyle = "#8c2338";
      c.lineWidth = 5;
      for (const x of [40, 85, 130]) { c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x * 0.9, 240, 30 + x * 0.2, 328); c.stroke(); }
      c.restore();
    }
  });
  // Ellas dos, de papel, como las muñequitas en 3D (personas3d.js): cabezona, melena lisa con la raya en medio,
  // ojazos de color con sus brillos, colorete y pijama de borreguito con lunares. "abre" dibuja la boca abierta.
  const persona = ({ piel, rubor, pelo, reflejo, pijama, iris, aro }, lado, abre) => textura(360, 440, (c) => {
    if (lado > 0) { c.translate(360, 0); c.scale(-1, 1); } // la copa, siempre hacia el centro
    const forma = (color, pintar, l = 6) => {
      c.beginPath();
      pintar();
      c.fillStyle = color;
      c.fill();
      if (l) {
        c.strokeStyle = "#2b1712";
        c.lineWidth = l;
        c.stroke();
      }
    };
    // Melena de atrás, larga y lisa
    forma(pelo, () => { c.moveTo(30, 420); c.bezierCurveTo(14, 300, 18, 220, 26, 150); c.bezierCurveTo(30, -30, 280, -30, 284, 150); c.bezierCurveTo(292, 220, 296, 300, 280, 420); c.closePath(); });
    // Pijama con lunares crema, botones y el cuello de borreguito
    forma(pijama, () => { c.moveTo(66, 440); c.bezierCurveTo(62, 340, 92, 296, 155, 296); c.bezierCurveTo(218, 296, 248, 340, 244, 440); c.closePath(); });
    c.fillStyle = "#fff6e8";
    for (const [x, y] of [[96, 366], [138, 350], [184, 368], [118, 408], [164, 402], [212, 410], [230, 360]]) { c.beginPath(); c.ellipse(x, y, 7, 9, 0.3, 0, 7); c.fill(); }
    for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(104 + i * 13, 300 + Math.sin(i * 1.7) * 3, 11, 0, 7); c.fill(); }
    c.fillStyle = "#ffd36b";
    for (const y of [342, 378, 414]) { c.beginPath(); c.arc(155, y, 5.5, 0, 7); c.fill(); }
    // Copa y brazo levantado, con el puño de borreguito
    c.lineCap = "round";
    for (const [color, l] of [["#2b1712", 52], [pijama, 41]]) { c.strokeStyle = color; c.lineWidth = l; c.beginPath(); c.moveTo(222, 392); c.lineTo(290, 262); c.stroke(); }
    c.strokeStyle = "#fff6e8";
    c.lineWidth = 16;
    c.beginPath(); c.moveTo(280, 280); c.lineTo(298, 248); c.stroke();
    c.save();
    c.translate(0, -96);
    c.strokeStyle = "#fffbe8";
    c.lineWidth = 6;
    c.beginPath(); c.moveTo(316, 296); c.lineTo(310, 344); c.moveTo(292, 346); c.lineTo(328, 348); c.stroke();
    forma("#ffd95e", () => { c.moveTo(304, 212); c.lineTo(344, 216); c.bezierCurveTo(344, 270, 334, 298, 316, 298); c.bezierCurveTo(300, 296, 298, 262, 304, 212); }, 4);
    c.fillStyle = "#fffbe8";
    for (const [x, y] of [[316, 236], [330, 252], [314, 266], [324, 280]]) { c.beginPath(); c.arc(x, y, 3.5, 0, 7); c.fill(); }
    forma(piel, () => c.ellipse(304, 320, 21, 19, 0, 0, 7), 5);
    c.restore();
    // Cara grande y redonda, con la barbilla suave
    forma(piel, () => { c.moveTo(46, 168); c.bezierCurveTo(46, 52, 264, 52, 264, 168); c.bezierCurveTo(264, 262, 210, 292, 155, 292); c.bezierCurveTo(100, 292, 46, 262, 46, 168); }, 4);
    c.fillStyle = rubor;
    for (const x of [78, 232]) { c.beginPath(); c.ellipse(x, 222, 24, 14, 0, 0, 7); c.fill(); }
    // Ojazos: blanco, iris de su color, pupila, dos brillos y las pestañas de arriba con su rabillo
    for (const l of [-1, 1]) {
      const x = 155 + l * 50;
      const y = 186;
      forma("#fffdf9", () => c.ellipse(x, y, 27, 31, 0, 0, 7), 0);
      const g = c.createRadialGradient(x, y + 10, 3, x, y, 24);
      g.addColorStop(0, iris[0]);
      g.addColorStop(1, iris[1]);
      forma(g, () => c.ellipse(x, y + 2, 21, 25, 0, 0, 7), 0);
      c.strokeStyle = "#1a1210";
      c.lineWidth = 3;
      c.beginPath(); c.ellipse(x, y + 2, 21, 25, 0, 0, 7); c.stroke();
      forma("#120c0c", () => c.ellipse(x, y + 1, 10.5, 13, 0, 0, 7), 0);
      forma("#ffffff", () => c.ellipse(x - 8, y - 9, 7, 8, 0, 0, 7), 0);
      forma("#ffffff", () => c.arc(x + 8, y + 12, 3.5, 0, 7), 0);
      c.strokeStyle = "#17100f";
      c.lineWidth = 7;
      c.lineCap = "round";
      c.beginPath(); c.ellipse(x, y + 2, 28, 31, 0, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
      c.beginPath(); c.moveTo(x + l * 26, y - 10); c.quadraticCurveTo(x + l * 36, y - 16, x + l * 40, y - 24); c.stroke();
      // Ceja gruesa que se afina hacia fuera
      c.lineWidth = 8;
      c.beginPath(); c.moveTo(x - l * 22, y - 40); c.quadraticCurveTo(x, y - 52, x + l * 26, y - 42); c.stroke();
    }
    // Nariz de botón, el arito y la boca
    forma(piel, () => c.ellipse(155, 230, 9, 7, 0, 0, 7), 0);
    c.strokeStyle = "#00000022";
    c.lineWidth = 3;
    c.beginPath(); c.arc(155, 231, 8, 0.2, Math.PI - 0.2); c.stroke();
    if (aro) { c.strokeStyle = "#f2f4f8"; c.lineWidth = 4; c.beginPath(); c.arc(163, 236, 5, -0.6, 3.4); c.stroke(); }
    if (abre) forma("#8c2233", () => { c.moveTo(136, 250); c.quadraticCurveTo(155, 255, 174, 250); c.bezierCurveTo(174, 282, 136, 282, 136, 250); }, 4);
    else { c.strokeStyle = "#b8564f"; c.lineWidth = 6; c.lineCap = "round"; c.beginPath(); c.arc(155, 240, 17, 0.55, Math.PI - 0.55); c.stroke(); }
    // Flequillo con la raya en medio: dos cortinas que enmarcan la cara y bajan por delante
    for (const l of [-1, 1]) {
      forma(pelo, () => { c.moveTo(155 + l * 4, 30); c.bezierCurveTo(155 + l * 30, 70, 155 + l * 90, 86, 155 + l * 104, 170); c.bezierCurveTo(155 + l * 108, 250, 155 + l * 92, 340, 155 + l * 100, 392); c.bezierCurveTo(155 + l * 140, 340, 155 + l * 138, 220, 155 + l * 134, 150); c.bezierCurveTo(155 + l * 128, 56, 155 + l * 60, 18, 155 + l * 4, 30); }, 4);
      c.strokeStyle = reflejo;
      c.lineWidth = 7;
      c.beginPath(); c.arc(155, 160, 112, Math.PI * (l < 0 ? 1.2 : 1.66), Math.PI * (l < 0 ? 1.34 : 1.8)); c.stroke();
    }
  });
  const matCuarto = new THREE.MeshBasicMaterial({ map: cuarto, color: "#34304c" });
  poner(new THREE.PlaneGeometry(VENTANA.w, VENTANA.h), matCuarto, 0, suite, F + 0.004);
  // La caja gris que sobresale alrededor de la ventana, como las del hotel de verdad
  const gris = new THREE.MeshLambertMaterial({ color: "#9a9da3" });
  const [an, al, g] = [VENTANA.w + 0.036, VENTANA.h + 0.036, 0.018];
  for (const [x, y, bw, bh] of [[0, al / 2 - g / 2, an, g], [-an / 2 + g / 2, 0, g, al], [an / 2 - g / 2, 0, g, al]]) {
    poner(new THREE.BoxGeometry(bw, bh, 0.045), gris, x, suite + y, F + 0.02).castShadow = true;
  }
  const ASPECTO = [
    // Los mismos colores que en personas3d.js
    { nombre: "morena", piel: "#d9986c", rubor: "#d9694f80", pelo: "#18161c", reflejo: "#4a4450", pijama: "#d42a3c", iris: ["#8a5a35", "#3b2115"], aro: true },
    { nombre: "clara", piel: "#f5c8ac", rubor: "#f08a8080", pelo: "#18161c", reflejo: "#4a4450", pijama: "#1f7a4d", iris: ["#a9b777", "#57683f"] },
  ];
  const ellas = [-1, 1].map((l, i) => {
    // Las fotos de las figuras 3D; si no se pudiera, el dibujo de papel de antes
    let mapas = null;
    try { if (renderer) mapas = retratar(renderer, ASPECTO[i].nombre, l); } catch { mapas = null; }
    mapas ||= [false, true].map((abre) => persona(ASPECTO[i], l, abre));
    const m = poner(new THREE.PlaneGeometry(0.108, 0.132).translate(0, 0.066, 0), new THREE.MeshBasicMaterial({ map: mapas[0], alphaTest: 0.4 }), 0, 0, F + 0.006 + i * 0.0006);
    m.visible = false;
    return { m, l, mapas, nombre: ASPECTO[i].nombre };
  });
  const cava = poner(new THREE.PlaneGeometry(0.036, 0.066), new THREE.MeshBasicMaterial({ alphaTest: 0.4, map: textura(180, 330, (c) => {
    c.strokeStyle = "#1c2a1e";
    c.lineWidth = 6;
    c.fillStyle = "#2c5a3a";
    c.beginPath(); c.moveTo(74, 20); c.lineTo(106, 20); c.lineTo(108, 92); c.bezierCurveTo(136, 130, 138, 150, 138, 230); c.lineTo(42, 230); c.bezierCurveTo(42, 150, 44, 130, 72, 92); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "#f2c14e";
    c.beginPath(); c.roundRect(68, 8, 44, 78, 8); c.fill(); c.stroke();
    c.fillStyle = "#fff6e0";
    c.fillRect(46, 150, 88, 44);
    c.fillStyle = "#8f1230";
    c.font = '800 32px "Cabinet Grotesk", system-ui, sans-serif';
    c.textAlign = "center";
    c.fillText("CAVA", 90, 183);
    c.fillStyle = "#dfe6ee";
    c.beginPath(); c.moveTo(14, 206); c.lineTo(166, 206); c.lineTo(146, 324); c.lineTo(34, 324); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "#ffffff";
    for (const x of [34, 62, 90, 120, 146]) { c.beginPath(); c.roundRect(x - 14, 192, 26, 22, 6); c.fill(); }
    c.fillStyle = "#b7c3d1";
    c.fillRect(34, 236, 110, 8);
  }) }), 0, suite - 0.062, F + 0.009);
  // Lo que asoma por debajo de la ventana queda detrás de este antepecho.
  const antepecho = textura(440, 200, (c) => {
    c.fillStyle = "#8f9298"; // la caja gris
    c.fillRect(0, 0, 440, 200);
    c.fillStyle = "#b9d4e2aa"; // barandilla de cristal
    c.fillRect(10, 8, 420, 120);
    c.strokeStyle = "#eef2f6";
    c.lineWidth = 8;
    c.strokeRect(10, 8, 420, 120);
    c.strokeStyle = TINTA;
    c.lineWidth = 5;
    c.strokeRect(4, 4, 432, 192);
  });
  poner(new THREE.PlaneGeometry(VENTANA.w + 0.03, 0.1), new THREE.MeshLambertMaterial({ map: antepecho }), 0, suite - VENTANA.h / 2 - 0.045, F + 0.014);
  const matHalo = new THREE.MeshBasicMaterial({ map: halo, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 });
  poner(new THREE.PlaneGeometry(0.72, 0.62), matHalo, 0, suite, F + 0.005);
  const matCorazon = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: textura(96, 96, (c) => { c.fillStyle = "#ff4f74"; corazon(c, 48, 52, 24); }) });
  const corazones = Array.from({ length: 7 }, (_, i) => poner(new THREE.PlaneGeometry(0.04, 0.04), matCorazon, 0, 0, F + 0.03 + i * 0.001));

  const [apagado, encendido] = [new THREE.Color("#34304c"), new THREE.Color("#ffffff")];
  const cerradura = new THREE.Vector3(OJO.x, OJO.y + 0.012, F + 0.016); // la ranura del lector
  return {
    raiz,
    cerradura: (v) => raiz.localToWorld(v.copy(cerradura)),
    // noche: de 0 a 1. t: segundos desde que se abre la puerta (negativo si no se ha abierto).
    // quien y habla: la que habla y cuánto abre la boca. brindis: segundos desde que chocan las copas.
    // nombre: de 0 a 1, cuánto se ha levantado el rótulo. Hasta que no cae la llave es una casa más.
    pintar(noche, t, reloj, nombre, { quien, habla, brindis, quieto }) {
      // La luz del lector se pone verde al pasar la tarjeta y las puertas se abren hacia los lados
      led.color.copy(t > -0.75 ? verde : rojo);
      const abre = quieto ? (t > 0 ? 1 : 0) : smoothstep(t, -0.1, 0.9);
      for (const { hoja, l } of puertas) hoja.position.set(l * (0.025 + abre * 0.044), 0, F + 0.006);
      letrero.visible = nombre > 0;
      letrero.scale.y = Math.max(0.001, nombre);
      matFachada.emissiveIntensity = noche * 1.1;
      matRotulo.emissiveIntensity = noche * 0.75;
      // Un par de parpadeos y se queda encendida
      const luz = t < 0.35 ? 0 : t < 0.43 ? 0.7 : t < 0.55 ? 0.1 : smoothstep(t, 0.55, 1);
      matCuarto.color.lerpColors(apagado, encendido, luz);
      matHalo.opacity = luz * 0.42;
      const b = quieto ? 9 : brindis;
      for (const { m, l, mapas, nombre: suyo } of ellas) {
        const sube = clamp(rebote((t - 1.3 - (l > 0 ? 0.3 : 0)) * 1.2), 0, 1.2);
        const suya = quien === suyo;
        const choca = brindis < 0 ? 0 : smoothstep(b, 0.75, 1.15) * (1 - 0.6 * smoothstep(b, 1.5, 2.2));
        m.visible = sube > 0;
        m.material.map = mapas[suya && habla > 0.25 ? 1 : 0];
        m.position.x = l * (0.056 - choca * 0.004);
        m.position.y = suite - VENTANA.h / 2 - 0.107 + sube * 0.1 + Math.sin(reloj * 2 + l) * 0.001 + (suya ? habla * 0.003 : 0);
        m.rotation.z = l * (0.02 + choca * 0.09 + Math.sin(reloj * 1.3) * 0.015);
      }
      cava.visible = t > 1.2;
      cava.scale.setScalar(Math.max(0.001, rebote((t - 1.8) * 1.3)));
      corazones.forEach((m, i) => {
        const u = ((b - 1.4) * 0.34 + 1 - i / 7) % 1;
        m.visible = brindis >= 0 && b > 1.4 + i * 0.4;
        m.position.x = Math.sin(i * 2.4) * 0.07 + Math.sin(u * 5 + i) * 0.014;
        m.position.y = suite + 0.04 + u * 0.22;
        m.scale.setScalar(Math.sin(Math.min(1, u * 1.06) * Math.PI) * (0.7 + (i % 3) * 0.25) + 0.001);
      });
    },
  };
}
