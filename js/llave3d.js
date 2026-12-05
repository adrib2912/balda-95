// La llave del hotel (cuelga delante de la cámara), y el hotel de papel con la ventana que se enciende.
import * as THREE from "three";
import { Recortable } from "./papel.js";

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

/* ---------- La llave ---------- */

const ACOSTADA = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)); // la caña, de colgar a apuntar hacia dentro
export function crearLlave({ hotel, detalle }) {
  const raiz = new THREE.Group(); // el origen es la argolla de la que cuelga todo
  raiz.visible = false;
  const laton = new THREE.MeshStandardMaterial({ color: "#e8b04a", metalness: 1, roughness: 0.24, envMapIntensity: 1.5, emissive: "#6b3d08", emissiveIntensity: 0.35 });
  const poner = (g, m, padre, x = 0, y = 0, z = 0) => {
    const p = new THREE.Mesh(g, m);
    p.position.set(x, y, z);
    padre.add(p);
    return p;
  };

  // Llave antigua: cabeza de trébol, caña con anillos y paletón con dientes
  const llave = new THREE.Group();
  raiz.add(llave);
  const cuerpo = new THREE.Group();
  cuerpo.position.y = -0.066;
  llave.add(cuerpo);
  const argolla = poner(new THREE.TorusGeometry(0.0267, 0.0042, 10, 36), laton, cuerpo, 0, 0.066, -0.033); // va con la llave: gira con ella
  for (const [x, y] of [[0, 0], [-0.037, -0.05], [0.037, -0.05]]) poner(new THREE.TorusGeometry(0.031, 0.0085, 12, 36), laton, cuerpo, x, y);
  poner(new THREE.SphereGeometry(0.014, 20, 14), laton, cuerpo, 0, -0.034);
  poner(new THREE.CylinderGeometry(0.0115, 0.0105, 0.23, 20), laton, cuerpo, 0, -0.19);
  for (const y of [-0.085, -0.1, -0.268]) poner(new THREE.TorusGeometry(0.0125, 0.005, 10, 24).rotateX(Math.PI / 2), laton, cuerpo, 0, y);
  poner(new THREE.SphereGeometry(0.013, 16, 12), laton, cuerpo, 0, -0.307);
  const diente = new THREE.Shape([[0, 0], [0.064, 0], [0.064, -0.018], [0.046, -0.018], [0.046, -0.028], [0.064, -0.028], [0.064, -0.058], [0.036, -0.058], [0.036, -0.044], [0.024, -0.044], [0.024, -0.058], [0, -0.058]].map(([x, y]) => new THREE.Vector2(x, y)));
  poner(new THREE.ExtrudeGeometry(diente, { depth: 0.01, bevelSize: 0.0015, bevelThickness: 0.0015, bevelSegments: 2 }), laton, cuerpo, 0.006, -0.236, -0.005);

  // Etiqueta de cartón granate, con el nombre del hotel
  const etiqueta = new THREE.Group();
  raiz.add(etiqueta);
  const [W, H] = [0.35, 0.45];
  const forma = new THREE.Shape();
  forma.moveTo(-W / 2 + 0.02, -H).lineTo(W / 2 - 0.02, -H).quadraticCurveTo(W / 2, -H, W / 2, -H + 0.02)
    .lineTo(W / 2, -0.1).lineTo(0.075, 0).lineTo(-0.075, 0).lineTo(-W / 2, -0.1).lineTo(-W / 2, -H + 0.02).quadraticCurveTo(-W / 2, -H, -W / 2 + 0.02, -H);
  forma.holes.push(new THREE.Path().absarc(0, -0.045, 0.016, 0, Math.PI * 2));
  const g = new THREE.ExtrudeGeometry(forma, { depth: 0.006, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2 });
  const { uv, position } = g.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i) / W + 0.5, position.getY(i) / H + 1);
  const mapa = textura(700, 900, (c) => {
    c.fillStyle = "#8f1230";
    c.fillRect(0, 0, 700, 900);
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = i % 2 ? "rgba(255, 190, 170, 0.05)" : "rgba(40, 0, 10, 0.09)";
      c.fillRect(Math.random() * 700, Math.random() * 900, 2 + Math.random() * 3, 2);
    }
    c.strokeStyle = c.fillStyle = "#f6cf86";
    for (const [m, l] of [[34, 6], [50, 2]]) {
      c.lineWidth = l;
      c.beginPath();
      for (const [x, y] of [[m, 900 - m], [700 - m, 900 - m], [700 - m, 210 + m * 0.4], [500 - m * 0.2, 30 + m], [200 + m * 0.2, 30 + m], [m, 210 + m * 0.4]]) c.lineTo(x, y);
      c.closePath();
      c.stroke();
    }
    c.beginPath();
    c.arc(350, 90, 46, 0, 7);
    c.stroke();
    corazon(c, 350, 235, 34);
    c.textAlign = "center";
    c.font = '800 78px "Cabinet Grotesk", system-ui, sans-serif';
    const nombre = lineas(c, hotel, 560);
    nombre.forEach((l, i) => c.fillText(l, 350, 375 + i * 84, 570));
    const y = 375 + nombre.length * 84;
    c.fillRect(250, y - 34, 200, 4);
    c.fillStyle = "#fff0d8";
    c.font = '600 47px "Satoshi", system-ui, sans-serif';
    lineas(c, detalle, 520).forEach((l, i) => c.fillText(l, 350, y + 36 + i * 58));
  });
  const carton = new THREE.MeshStandardMaterial({ map: mapa, roughness: 0.75, emissive: "#ffffff", emissiveMap: mapa, emissiveIntensity: 0.5 });
  poner(g, carton, etiqueta, 0, -0.07, 0.012);
  etiqueta.position.x = 0.015;
  // Cordón y borla
  const hilo = new THREE.MeshStandardMaterial({ color: "#ffd21f", roughness: 0.9, emissive: "#8a5a00", emissiveIntensity: 0.5 });
  const cordon = (puntos, r, padre) => poner(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos.map((p) => new THREE.Vector3(...p))), 30, r, 8), hilo, padre);
  cordon([[0, -0.03, 0], [-0.012, -0.07, 0.02], [0, -0.115, 0.03], [0.012, -0.07, 0.02], [0, -0.03, 0]], 0.004, etiqueta);
  const cuerda = cordon([[0, 0.03, 0], [0.01, 0.3, 0], [-0.01, 0.7, 0], [0, 1.3, 0]], 0.0055, raiz);
  llave.position.z = 0.04; // por delante de la etiqueta

  return {
    raiz,
    // t: segundos desde que cae. fuga: de 0 a 1, cuánto se ha ido ya hacia la puerta. mete: de 0 a 1, cuánto ha entrado.
    // vuelta: giro en la cerradura. cerradura y recto: dónde está y hacia dónde mira la puerta, vistas desde la cámara.
    pintar(t, quieto, { fuga = 0, mete = 0, vuelta = 0, fin, cerradura, recto } = {}) {
      raiz.visible = t > 0 && !fin;
      if (!raiz.visible) return;
      const cae = quieto ? 1 : rebote(t * 1.15, 5);
      const mece = quieto ? 0 : Math.exp(-t * 0.6) * 0.4 + 0.035;
      raiz.position.set(0, lerp(1.2, 0.2, cae), -1.5);
      raiz.rotation.set(0, Math.sin(t * 1.25) * mece * 1.1, Math.sin(t * 2.7) * mece * 0.45);
      raiz.scale.setScalar(1);
      llave.scale.setScalar(1.2);
      llave.rotation.z = -0.38 + Math.sin(t * 3.3 + 1) * mece * 0.5;
      etiqueta.rotation.z = 0.3 + Math.sin(t * 2.9 + 2) * mece * 0.3;
      etiqueta.visible = fuga < 0.35;
      cuerda.visible = !fuga;
      etiqueta.scale.setScalar(0.82 * (1 - smoothstep(fuga, 0, 0.35)) + 0.001);
      argolla.position.z = -0.033 * (1 - fuga);
      if (!fuga) return;
      const u = fuga * fuga * (3 - 2 * fuga);
      // De punta contra la puerta, con los dientes hacia abajo. Entra hasta pasar los dientes y gira sobre la caña.
      const escala = lerp(1, 0.15, u);
      const tumbada = recto.clone().multiply(ACOSTADA);
      raiz.quaternion.slerp(tumbada, smoothstep(fuga, 0.1, 0.9));
      raiz.scale.setScalar(escala);
      const punta = new THREE.Vector3(0, -0.463 - 0.22 * (1 - mete) + 0.135 * mete, 0.04).multiplyScalar(escala).applyQuaternion(tumbada);
      raiz.position.lerp(punta.negate().add(cerradura), u);
      llave.rotation.z = lerp(-0.38, 0, u);
      cuerpo.rotation.y = -Math.PI * (u / 2 + vuelta);
    },
  };
}

/* ---------- El hotel ---------- */

export const HOTEL = { x: -0.78, y: 0.015, z: -1.45, w: 0.68, h: 0.56, d: 0.24, suite: 0.405 };
export function crearHotel({ hotel }, { casas, halo }) {
  const { w, h, d, suite } = HOTEL;
  const raiz = new THREE.Group();
  raiz.position.set(HOTEL.x, HOTEL.y, HOTEL.z);
  const K = 1500; // píxeles por unidad
  const [PW, PH] = [w * K, h * K];
  const px = (x) => (x + w / 2) * K;
  const py = (y) => (h - y) * K;
  const VENTANA = { w: 0.22, h: 0.165 };
  const luces = [];
  const OJO = { x: 0.013, y: 0.04 }; // de la cerradura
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
    for (const x of [-0.029, 0.029]) { caja("#3f5a6a", px(x) - 22, py(0.092), 44, 0.092 * K, 3); luces.push([px(x) - 22, py(0.092), 44, 0.092 * K, 1]); }
    c.lineWidth = 4;
    c.beginPath(); c.moveTo(px(0), py(0.092)); c.lineTo(px(0), PH); c.stroke();
    // Tirador y cerradura, con su ojo
    c.fillStyle = "#f2c14e";
    c.beginPath(); c.arc(px(-0.009), py(OJO.y), 6, 0, 7); c.fill(); c.stroke();
    c.beginPath(); c.roundRect(px(OJO.x) - 12, py(OJO.y) - 20, 24, 42, 8); c.fill(); c.stroke();
    c.fillStyle = "#2b1712";
    c.beginPath(); c.arc(px(OJO.x), py(OJO.y), 5, 0, 7); c.fill();
    c.fillRect(px(OJO.x) - 2.5, py(OJO.y), 5, 14);
    // El cartelito azul de la H junto a la puerta
    caja("#1f5aa8", px(0.072), py(0.075), 26, 30, 2);
    c.fillStyle = "#fff";
    c.font = '800 20px system-ui, sans-serif';
    c.textAlign = "center";
    c.fillText("H", px(0.072) + 13, py(0.075) + 23);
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
    const mapas = [false, true].map((abre) => persona(ASPECTO[i], l, abre));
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
  const cerradura = new THREE.Vector3(OJO.x, OJO.y, F + 0.002);
  return {
    raiz,
    cerradura: (v) => raiz.localToWorld(v.copy(cerradura)),
    // noche: de 0 a 1. t: segundos desde que se abre la puerta (negativo si no se ha abierto).
    // quien y habla: la que habla y cuánto abre la boca. brindis: segundos desde que chocan las copas.
    // nombre: de 0 a 1, cuánto se ha levantado el rótulo. Hasta que no cae la llave es una casa más.
    pintar(noche, t, reloj, nombre, { quien, habla, brindis, quieto }) {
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
