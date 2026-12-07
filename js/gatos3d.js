// Dos gatitos de peluche, uno naranja y blanco y otro blanco y negro (copiados de los de verdad), que charlan en una isla flotante y acaban mirando a cámara.
import * as THREE from "three";
import { crearAzar, muelle } from "./escena3d.js";
import { elipsoide, fundir, moldear, palo, ponerPelo } from "./peluche.js";
import { crearGranada } from "./fruta3d.js";
import { textura } from "./tragaperras3d.js";

const { clamp, damp, smoothstep, lerp } = THREE.MathUtils;
const PELAJES = {
  naranja: {
    base: "#eba660", raya: "#cd7c38", claro: "#fffaf3", oreja: "#f3b3ad", nariz: "#dd8088", iris: ["#b9c6a6", "#5f7a6a"], linea: "#8a5648", contento: "#4a2a1a", pestaña: "#6b3f26", raiz: 0.7, bigote: "#ffffff",
    // Hocico blanco y una lista blanca que sube entre los ojos.
    blanco(x, y, z) {
      const lista = 1 - smoothstep(Math.abs(x) - lerp(0.05, 0.008, smoothstep(y, -0.05, 0.17)), -0.006, 0.014);
      const hocico = 1 - smoothstep(Math.hypot(x / 0.165, (y + 0.125) / 0.1), 0.85, 1.12);
      return Math.max(lista * (1 - smoothstep(y, 0.12, 0.18)), hocico) * smoothstep(z, 0.06, 0.14);
    },
  },
  negro: {
    base: "#2d2a34", raya: "#2d2a34", claro: "#fffdfa", oreja: "#75606a", nariz: "#2a2329", iris: ["#e6edc6", "#9aad7c"], linea: "#a8767a", contento: "#e6edc6", pestaña: "#5d5866", raiz: 0.66, bigote: "#ffffff",
    // Antifaz negro hasta la nariz; el blanco sube más por un lado que por el otro.
    blanco(x, y, z) {
      const borde = -0.072 - 3.2 * x * x + 0.05 * Math.exp(-(((x + 0.058) / 0.032) ** 2)) - 0.022 * Math.exp(-(((x - 0.03) / 0.025) ** 2));
      return smoothstep(borde - y, -0.006, 0.012) * smoothstep(z, 0.04, 0.12);
    },
  },
};

// Párpado de arriba (uno, o izquierdo y derecho) y de abajo, de 0 a 1; ceño: enfadado si es positivo, triste si es negativo.
const CARAS = {
  normal: { arriba: 0.06, abajo: 0, ceño: 0, pupila: 1, ojos: 1 },
  ilusion: { arriba: 0, abajo: 0, ceño: -0.05, pupila: 1.2 },
  sorpresa: { arriba: -0.04, abajo: 0, ceño: -0.12, pupila: 0.6, ojos: 1.13 },
  duda: { arriba: [0.1, 0.36], abajo: 0.06, ceño: 0.08, pupila: 0.85 },
  sospecha: { arriba: 0.38, abajo: 0.2, ceño: 0.2, pupila: 0.72 },
  pillo: { arriba: 0.26, abajo: 0.26, ceño: 0.08, pupila: 1.05 },
  pena: { arriba: 0.22, abajo: 0, ceño: -0.36, pupila: 1.2 },
  dormido: { arriba: 1, abajo: 0.12, ceño: 0, pupila: 1 },
};

// Cuánto abre la boca según la letra que se está escribiendo.
export function apertura(dicho) {
  if (!dicho?.escribiendo) return 0;
  const de = (i) => {
    const l = (dicho.linea.texto[i] || " ").toLowerCase().normalize("NFD")[0];
    return { a: 1, o: 0.85, e: 0.75, i: 0.5, u: 0.45, m: 0, b: 0, p: 0 }[l] ?? (/[a-z]/.test(l) ? 0.28 : 0.04);
  };
  return Math.max(de(dicho.letras - 1), de(dicho.letras - 2) * 0.7);
}

/* ---------- Formas ---------- */

// Sentado, con las patas en y = 0 y mirando hacia +Z.
const cuerpoSDF = (p) => {
  const q = { x: Math.abs(p.x), y: p.y, z: p.z };
  return fundir(0.06,
    elipsoide(q, 0, 0.25, -0.05, 0.2, 0.27, 0.19),
    elipsoide(q, 0, 0.35, 0.04, 0.15, 0.16, 0.14),
    elipsoide(q, 0.15, 0.13, -0.03, 0.1, 0.13, 0.16),
    elipsoide(q, 0.19, 0.04, 0.12, 0.058, 0.045, 0.09),
    palo(q, [0.075, 0.3, 0.1], [0.07, 0.05, 0.15], 0.06, 0.047),
    elipsoide(q, 0.07, 0.042, 0.185, 0.06, 0.046, 0.072));
};
// El origen es el cuello; la cara está CARA más arriba.
const CARA = 0.2;
const CUELLO = 0.36;
const cabezaSDF = (p) => {
  const q = { x: Math.abs(p.x), y: p.y - CARA, z: p.z };
  const oreja = Math.max(
    palo(q, [0.175, 0.14, 0.03], [0.272, 0.37, 0.02], 0.116, 0.02, 1.8),
    -palo(q, [0.185, 0.15, 0.1], [0.267, 0.335, 0.065], 0.08, 0.01, 1.5));
  const craneo = fundir(0.08,
    elipsoide(q, 0, 0.01, 0.02, 0.31, 0.25, 0.25),
    elipsoide(q, 0.15, -0.07, 0.08, 0.15, 0.13, 0.15),
    elipsoide(q, 0.035, -0.085, 0.235, 0.06, 0.045, 0.05));
  return fundir(0.05, craneo, oreja);
};
// Dónde está la superficie de la cara si se mira de frente.
function frente(x, y) {
  const p = { x, y: y + CARA, z: 0.6 };
  for (let i = 0; i < 40; i++) p.z -= cabezaSDF(p) * 0.8;
  return p.z;
}
const OJO = { x: 0.138, y: -0.012, r: 0.09 };

function moldes(P, lejos) {
  const paso = lejos ? 0.034 : 0.019;
  const c = Object.fromEntries(["base", "raya", "claro", "oreja"].map((k) => [k, new THREE.Color(P[k])]));
  const color = new THREE.Color();
  const franja = (v) => smoothstep(Math.sin(v), 0.35, 0.75);
  const cuerpo = moldear(cuerpoSDF, [-0.34, -0.06, -0.34], [0.34, 0.6, 0.34], paso, (p, n) => {
    const x = Math.abs(p.x);
    color.copy(c.base).lerp(c.raya, franja(p.y * 42 + x * 9 + 1) * smoothstep(x * 1.2 - p.z, 0.08, 0.16));
    const pecho = smoothstep(p.z - Math.max(0, x - 0.09) * 1.5, 0.015, 0.05); // y las patas de delante
    const calcetin = (1 - smoothstep(p.y, 0.06, 0.09)) * smoothstep(p.z, 0.02, 0.06);
    color.lerp(c.claro, Math.max(pecho, calcetin));
    return { color, largo: lerp(0.018, 0.05, smoothstep(p.y, 0.05, 0.2)) };
  });
  const cabeza = moldear(cabezaSDF, [-0.42, -0.14, -0.32], [0.42, 0.66, 0.4], paso, (p, n) => {
    const x = Math.abs(p.x);
    const y = p.y - CARA;
    color.copy(c.base);
    color.lerp(c.raya, franja(x * 62 + 1.6) * smoothstep(y, 0.1, 0.15) * (1 - smoothstep(x, 0.12, 0.15))); // frente
    color.lerp(c.raya, franja(y * 55 + 0.8) * smoothstep(x, 0.23, 0.26) * (1 - smoothstep(y, 0.06, 0.1))); // mofletes
    color.lerp(c.claro, P.blanco(p.x, y, p.z));
    const enOreja = smoothstep(y, 0.2, 0.24);
    const dentro = enOreja * smoothstep(n.z, 0.2, 0.5) * (1 - smoothstep(Math.abs(x - 0.13 - y * 0.35), 0.045, 0.07));
    color.lerp(c.oreja, dentro);
    // Pelo corto en la cara y nada alrededor de los ojos, para que no los tape.
    let largo = lerp(0.045, 0.017, smoothstep(p.z, 0.02, 0.2));
    largo = lerp(largo, 0.014, enOreja);
    largo *= smoothstep(Math.hypot(x - OJO.x, y - OJO.y), OJO.r * 0.85, OJO.r * 1.6);
    return { color, largo: largo * (1 - dentro * 0.7) };
  });
  return { cuerpo, cabeza };
}

// lado: -1 si se sienta a la izquierda, 1 a la derecha (la cola cae hacia fuera).
// lejos: con menos detalle, para cuando se ve pequeño.
export function crearGato(nombre, lado, lejos = false) {
  const P = PELAJES[nombre];
  const { cuerpo, cabeza } = moldes(P, lejos);
  const pelo = { raiz: P.raiz, capas: lejos ? 7 : 11 };
  const raiz = new THREE.Group();
  const tronco = ponerPelo(cuerpo, pelo);
  tronco.position.y = -0.005;
  raiz.add(tronco);
  const cuello = new THREE.Group();
  cuello.position.set(0, CUELLO, 0.05);
  cuello.scale.setScalar(1.16); // cabezones, como los cachorros
  cuello.add(ponerPelo(cabeza, pelo));
  raiz.add(cuello);

  // Una patita que se levanta para decir adiós (en el prólogo). Escondida, salvo con "saluda".
  const pata = new THREE.Group();
  pata.position.set(-lado * 0.2, 0.22, 0.2);
  pata.visible = false;
  {
    const [base, claro] = [new THREE.Color(P.base), new THREE.Color(P.claro)];
    const c = new THREE.Color();
    pata.add(ponerPelo(moldear((p) => palo(p, [0, 0, 0], [0, 0.2, 0.03], 0.05, 0.048), [-0.08, -0.08, -0.08], [0.08, 0.29, 0.11], lejos ? 0.028 : 0.019,
      (p) => ({ color: c.copy(base).lerp(claro, smoothstep(p.y, 0.1, 0.15)), largo: 0.022 })), pelo));
  }
  raiz.add(pata);

  const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.4, ...extra });
  const poner = (g, m, x, y, z, padre = cuello) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    padre.add(o);
    return o;
  };

  /* Ojos */
  // La pupila se dilata y se encoge: se repinta solo cuando cambia.
  let cIris;
  const pintarIris = (pupila) => {
    const c = cIris;
    c.setTransform(0.75, 0, 0, 0.75, 0, 0);
    c.fillStyle = "#141013";
    c.fillRect(0, 0, 256, 256);
    const d = c.createRadialGradient(128, 150, 20, 128, 128, 108);
    d.addColorStop(0, P.iris[0]);
    d.addColorStop(1, P.iris[1]);
    c.fillStyle = d;
    c.beginPath();
    c.arc(128, 128, 108, 0, 7);
    c.fill();
    c.fillStyle = "#0b090c";
    c.beginPath();
    c.ellipse(128, 128, Math.min(102, 80 * pupila), Math.min(103, 90 * pupila ** 0.6), 0, 0, 7);
    c.fill();
  };
  const iris = textura(192, 192, (c) => { cIris = c; pintarIris(1); });
  const bolaOjo = new THREE.SphereGeometry(OJO.r, 32, 24);
  {
    const { position: q, uv } = bolaOjo.attributes;
    for (let i = 0; i < q.count; i++) uv.setXY(i, 0.5 + (q.getX(i) / OJO.r) * 0.48, 0.5 + (q.getY(i) / OJO.r) * 0.48);
  }
  const matOjo = new THREE.MeshStandardMaterial({ map: iris, roughness: 0.12, envMapIntensity: 0.5, emissive: "#ffffff", emissiveMap: iris, emissiveIntensity: 0.25 });
  const brillo = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  const contento = mat(P.contento, { roughness: 0.6 });
  const zOjo = frente(OJO.x, OJO.y);
  // Párpados: media cáscara por arriba y otra por abajo, que giran sobre el ojo
  const matParpado = new THREE.MeshLambertMaterial({ color: P.base, side: THREE.DoubleSide });
  const matPestaña = mat(P.pestaña, { roughness: 0.8 });
  const R = OJO.r * 1.09;
  const cascaras = [new THREE.SphereGeometry(R, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.SphereGeometry(R, 24, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)];
  const ribete = new THREE.TorusGeometry(R, 0.0042, 6, 36).rotateX(Math.PI / 2);
  const ojos = [-1, 1].map((l) => {
    const cuenca = new THREE.Group();
    cuenca.position.set(l * OJO.x, CARA + OJO.y, zOjo - 0.012);
    cuenca.rotation.y = l * 0.36;
    cuello.add(cuenca);
    const abierto = new THREE.Group();
    cuenca.add(abierto);
    poner(bolaOjo, matOjo, 0, 0, 0, abierto).scale.set(0.95, 1.06, 0.5);
    const forma = new THREE.Group();
    forma.scale.set(0.95, 1.06, 0.5);
    abierto.add(forma);
    const parpados = cascaras.map((g) => {
      const p = poner(g, matParpado, 0, 0, 0, forma);
      p.rotation.order = "ZXY";
      poner(ribete, matPestaña, 0, 0, 0, p);
      return p;
    });
    const brillos = [];
    brillos[0] = poner(new THREE.SphereGeometry(0.024, 16, 12), brillo, -0.026 - l * 0.004, 0.034, 0.036, abierto);
    brillos[1] = poner(new THREE.SphereGeometry(0.011, 12, 8), brillo, 0.028, -0.03, 0.038, abierto);
    for (const b of brillos) b.scale.z = 0.4;
    // Ojos cerrados de contento: ^ ^
    const cerrado = poner(new THREE.TorusGeometry(0.06, 0.0115, 10, 24, Math.PI), contento, 0, -0.02, 0.032, cuenca);
    cerrado.visible = false;
    return { abierto, cerrado, parpados, brillos, l };
  });

  /* Nariz, boca y bigotes */
  const zHocico = frente(0.02, -0.085);
  const nariz = poner(new THREE.SphereGeometry(0.026, 20, 14), mat(P.nariz, { roughness: 0.3 }), 0, CARA - 0.058, frente(0, -0.058) + 0.012);
  nariz.scale.set(1.15, 0.78, 0.7);
  const linea = mat(P.linea, { roughness: 0.7 });
  // Los morritos y la boca se mueven juntos: la boca cuelga de la línea de los morritos y se abre hacia abajo.
  const morro = new THREE.Group();
  morro.position.set(0, CARA - 0.094, zHocico + 0.016);
  cuello.add(morro);
  for (const l of [-1, 1]) poner(new THREE.TorusGeometry(0.023, 0.0055, 8, 18, Math.PI), linea, l * 0.023, 0, 0, morro).rotation.set(0, l * 0.2, Math.PI);
  const boca = new THREE.Group();
  boca.position.set(0, -0.013, -0.017);
  boca.rotation.x = 0.32;
  morro.add(boca);
  const hondo = poner(new THREE.SphereGeometry(0.031, 20, 14).scale(1, 1, 0.62).translate(0, -0.026, 0), mat("#7c1f2c", { roughness: 0.6 }), 0, 0, 0, boca);
  const lengua = poner(new THREE.SphereGeometry(0.02, 16, 10).scale(1, 0.62, 0.5), mat("#ff8f9c"), 0, -0.04, 0.012, hondo);
  const labio = poner(new THREE.TorusGeometry(0.029, 0.0045, 8, 18, Math.PI).rotateZ(Math.PI), linea, 0, 0, 0.004, boca);
  const matBigote = mat(P.bigote, { transparent: true, opacity: 0.85 });
  for (const l of [-1, 1]) for (let i = 0; i < 3; i++) {
    const b = poner(new THREE.CylinderGeometry(0.0012, 0.0032, 0.2, 5).translate(0, 0.1, 0), matBigote, l * 0.085, CARA - 0.085 - i * 0.016, zHocico - 0.035);
    b.rotation.set(0.12, 0, -l * (1.36 + i * 0.17));
  }

  /* Cola: un tubo que se recalcula en cada fotograma */
  const [LARGO, RONDA] = [18, 10];
  const gCola = new THREE.BufferGeometry();
  {
    const v = (LARGO + 1) * (RONDA + 1);
    const [pelos, colores, caras] = [[], [], []];
    const c = new THREE.Color();
    const raya = new THREE.Color(P.raya);
    for (let i = 0; i <= LARGO; i++) for (let j = 0; j <= RONDA; j++) {
      const a = (j / RONDA) * Math.PI * 2;
      pelos.push(Math.cos(a) * 0.05, (i / LARGO) * 0.62, Math.sin(a) * 0.05);
      c.set(P.base).lerp(raya, smoothstep(Math.sin(i * 1.9), 0.2, 0.7));
      colores.push(c.r, c.g, c.b);
      if (i < LARGO && j < RONDA) {
        const k = i * (RONDA + 1) + j;
        caras.push(k, k + 1, k + RONDA + 1, k + 1, k + RONDA + 2, k + RONDA + 1);
      }
    }
    gCola.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(v * 3), 3));
    gCola.setAttribute("normal", new THREE.Float32BufferAttribute(new Float32Array(v * 3), 3));
    gCola.setAttribute("pelo", new THREE.Float32BufferAttribute(pelos, 3));
    gCola.setAttribute("color", new THREE.Float32BufferAttribute(colores, 3));
    gCola.setAttribute("largo", new THREE.Float32BufferAttribute(new Float32Array(v).fill(0.04), 1));
    gCola.setIndex(caras);
  }
  raiz.add(ponerPelo(gCola, pelo));
  const hueso = Array.from({ length: 5 }, () => new THREE.Vector3());
  const curva = new THREE.CatmullRomCurve3(hueso);
  const [pt, tg, n1, n2, nn] = Array.from({ length: 5 }, () => new THREE.Vector3());
  const EJE = new THREE.Vector3(0, 0, 1);
  let vez = lado > 0 ? 1 : 0;
  function moverCola(t, brio, siempre) {
    if (vez++ % 2 && !siempre) return; // un fotograma cada gato: no se nota y cuesta la mitad
    const m = Math.sin(t * 1.7 * brio) * 0.5 + Math.sin(t * 0.9) * 0.3;
    hueso[0].set(lado * 0.05, 0.1, -0.17);
    hueso[1].set(lado * 0.22, 0.07, -0.25);
    hueso[2].set(lado * 0.36, 0.15, -0.2);
    hueso[3].set(lado * (0.4 + m * 0.05), 0.31, -0.17 + m * 0.02);
    hueso[4].set(lado * (0.33 + m * 0.16), 0.45 - Math.abs(m) * 0.03, -0.15 + m * 0.04);
    const { position: q, normal } = gCola.attributes;
    for (let i = 0; i <= LARGO; i++) {
      const u = i / LARGO;
      curva.getPoint(u, pt);
      curva.getTangent(u, tg);
      n1.crossVectors(tg, EJE).normalize();
      n2.crossVectors(tg, n1);
      const r = 0.042 * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.86) / 0.14) ** 2));
      for (let j = 0; j <= RONDA; j++) {
        const a = (j / RONDA) * Math.PI * 2;
        nn.copy(n1).multiplyScalar(Math.cos(a)).addScaledVector(n2, Math.sin(a));
        const k = i * (RONDA + 1) + j;
        q.setXYZ(k, pt.x + nn.x * r, pt.y + nn.y * r, pt.z + nn.z * r);
        if (u > 0.9) nn.addScaledVector(tg, (u - 0.9) * 14).normalize();
        normal.setXYZ(k, nn.x, nn.y, nn.z);
      }
    }
    q.needsUpdate = normal.needsUpdate = true;
  }

  const meta = new THREE.Vector3();
  const mira = { x: 0, y: 0 };
  let parpadeo = 1 + lado * 0.6;
  let pupilaPintada = 1;
  const gesto = { ...CARAS.normal, izq: 0.06, der: 0.06 };
  let bocaAbierta = 0;
  let ladeo = 0;
  return {
    raiz,
    // objetivo: punto del mundo al que mira. habla: cuánto abre la boca, de 0 a 1. cara: una de CARAS.
    // feliz: ojos cerrados de contento. inclina: ladea la cabeza.
    pintar(dt, t, { objetivo, habla, cara = "normal", feliz, inclina, rapidez, quieto, tumbado = 0, estira = 0, saluda = 0 }) {
      const reloj = quieto ? 0 : t;
      // saluda, de 0 a 1: sube la patita y la mueve de lado a lado
      pata.visible = saluda > 0.02;
      if (pata.visible) pata.rotation.set(lerp(2.6, 0.25, saluda), 0, lado * (0.75 + Math.sin(reloj * 10) * 0.3 * saluda), "XZY");
      const aire = Math.sin(reloj * 2.3 + lado);
      tronco.scale.set(0.96 + aire * 0.008, 0.88 + aire * 0.014, 0.96 + aire * 0.012);
      moverCola(reloj + lado * 2, 1, quieto || vez < 2);

      raiz.updateWorldMatrix(true, false);
      raiz.worldToLocal(meta.copy(objetivo)).sub(cuello.position);
      meta.y -= CARA;
      const giroY = Math.atan2(meta.x, meta.z);
      const giroX = -Math.atan2(meta.y, Math.hypot(meta.x, meta.z));
      mira.y = damp(mira.y, clamp(giroY, -1.2, 1.2), rapidez, dt);
      mira.x = damp(mira.x, clamp(giroX, -0.5, 0.5), rapidez, dt);
      ladeo = damp(ladeo, inclina, 5, dt);
      bocaAbierta = damp(bocaAbierta, feliz ? Math.max(0.6, habla) : habla, 26, dt);
      const cabeceo = quieto ? 0 : -bocaAbierta * 0.05;
      cuello.rotation.set(mira.x + cabeceo, mira.y, ladeo + Math.sin(reloj * 1.1 + lado) * 0.025, "YXZ");
      cuello.position.y = CUELLO + aire * 0.006;
      // Solo el guardián de la balda usa estas posturas; las otras escenas conservan las suyas.
      tronco.scale.y *= 1 - tumbado * 0.42 + estira * 0.12;
      tronco.scale.z *= 1 + tumbado * 0.2 + estira * 0.16;
      cuello.position.y -= tumbado * 0.22 + estira * 0.06;
      cuello.position.z = 0.05 + tumbado * 0.1 + estira * 0.1;
      cuello.rotation.z += tumbado * 0.22;
      cuello.rotation.x += estira * 0.18;
      // Las pupilas llegan antes que la cabeza.
      iris.offset.set(-clamp((giroY - mira.y) * 0.16, -0.14, 0.14), clamp((giroX - mira.x) * 0.16, -0.1, 0.1));

      parpadeo -= dt;
      if (parpadeo < -0.2) parpadeo = Math.random() < 0.22 ? 0.06 : 1.3 + Math.random() * 2.6; // a veces, doble
      const cierre = parpadeo < 0 && !quieto ? Math.sin((-parpadeo / 0.2) * Math.PI) : 0;
      const C = CARAS[cara] || CARAS.normal;
      const [izq, der] = [].concat(C.arriba, C.arriba);
      for (const [k, v] of [["izq", izq], ["der", der], ["abajo", C.abajo], ["ceño", C.ceño], ["pupila", C.pupila], ["ojos", C.ojos ?? 1]]) gesto[k] = damp(gesto[k], v, 9, dt);
      if (Math.abs(gesto.pupila - pupilaPintada) > 0.025) {
        pupilaPintada = gesto.pupila;
        pintarIris(pupilaPintada);
        iris.needsUpdate = true;
      }
      for (const { abierto, cerrado, parpados: [arriba, abajo], brillos, l } of ojos) {
        abierto.visible = !feliz;
        abierto.scale.set(gesto.ojos, gesto.ojos, 1);
        cerrado.visible = feliz;
        // 0: el borde del párpado queda arriba del todo; 1: abajo del todo.
        const tapa = lerp(l < 0 ? gesto.izq : gesto.der, 0.84, cierre);
        arriba.rotation.x = (tapa - 0.5) * 2.9;
        brillos[0].visible = tapa < 0.46; // con el párpado encima no brilla
        brillos[1].visible = tapa < 0.66;
        abajo.rotation.x = -(lerp(gesto.abajo, 0.2, cierre) - 0.5) * 2.9;
        arriba.rotation.z = l * gesto.ceño * (1 - cierre);
        abajo.rotation.z = -l * gesto.ceño * 0.4 * (1 - cierre);
      }
      boca.visible = bocaAbierta > 0.04;
      hondo.scale.set(0.8 + bocaAbierta * 0.2, Math.max(0.02, bocaAbierta), 1);
      labio.position.y = -0.026 * bocaAbierta * 1.1;
      labio.scale.set(0.82 + bocaAbierta * 0.2, Math.max(0.1, bocaAbierta), 1);
      morro.position.y = CARA - 0.094 + bocaAbierta * 0.005;
      morro.scale.x = 1 + bocaAbierta * 0.08;
      nariz.position.y = CARA - 0.058 + bocaAbierta * 0.004;
    },
  };
}

/* ---------- La escena ---------- */

export function crearGatos({ grupo, malla, copias, camara, encuadre }) {
  const azar = crearAzar(23);
  const SUELO = -0.82;
  const isla = new THREE.Group();
  isla.visible = false;
  grupo.add(isla);
  const mate = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...extra });

  // Hierba: un disco abombado con "pelo" verde
  const perfil = [[1.04, -0.2], [1.08, -0.14], [1.03, -0.075], [0.92, -0.035], [0.7, -0.012], [0.35, -0.002], [0.001, 0]];
  const cesped = new THREE.LatheGeometry(perfil.map(([x, y]) => new THREE.Vector2(x, y)), 72);
  {
    const p = cesped.attributes.position;
    const [a, b, c] = [new THREE.Color("#6fb544"), new THREE.Color("#a4d65a"), new THREE.Color()];
    const colores = [];
    for (let i = 0; i < p.count; i++) {
      c.lerpColors(a, b, 0.5 + 0.5 * Math.sin(p.getX(i) * 5 + 1) * Math.cos(p.getZ(i) * 6));
      colores.push(c.r, c.g, c.b);
    }
    cesped.setAttribute("color", new THREE.Float32BufferAttribute(colores, 3));
    cesped.setAttribute("largo", new THREE.Float32BufferAttribute(new Float32Array(p.count).fill(0.06), 1));
  }
  isla.add(ponerPelo(cesped, { capas: 10, densidad: 34, raiz: 0.6 }));
  malla(new THREE.SphereGeometry(1, 11, 7, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1.02, 0.62, 1.02), mate("#a8683f", { flatShading: true }), isla, 0, -0.15, 0).rotation.y = 0.3;

  // Margaritas amarillas
  const flores = [];
  for (let i = 0; flores.length < 17 && i < 400; i++) {
    const a = azar(0, Math.PI * 2);
    const r = azar(0.5, 0.98);
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
    const pisada = Math.abs(Math.abs(x) - 0.4) < 0.36 && Math.abs(z) < 0.34;
    if (!pisada && flores.every((f) => Math.hypot(f.x - x, f.z - z) > 0.2)) flores.push({ x, z, h: z > 0 ? azar(0.1, 0.17) : azar(0.18, 0.3), giro: azar(0, 6), talla: azar(0.8, 1.15) });
  }
  const sitio = (o, f, dy = 0) => o.position.set(f.x, f.h - 0.05 + dy, f.z);
  copias(new THREE.CylinderGeometry(0.007, 0.009, 1, 6).translate(0, -0.5, 0), mate("#4d8a3a"), flores.length, isla, (o, i) => { sitio(o, flores[i]); o.scale.y = flores[i].h; });
  copias(new THREE.SphereGeometry(0.02, 12, 8).scale(1, 0.6, 1), mate("#d98200"), flores.length, isla, (o, i) => { sitio(o, flores[i], 0.012); o.scale.setScalar(flores[i].talla); });
  copias(new THREE.SphereGeometry(0.5, 10, 6).scale(0.026, 0.01, 0.052).translate(0, 0, 0.038), mate("#ffd21f"), flores.length * 11, isla, (o, i) => {
    const f = flores[Math.floor(i / 11)];
    sitio(o, f, 0.006);
    o.rotation.set(-0.15, f.giro + ((i % 11) / 11) * Math.PI * 2, 0, "YXZ");
    o.scale.setScalar(f.talla);
  });

  // Nubes
  const nubes = [[-0.3, 1.86, -1.5, 0.8], [1.1, 1.05, -1.7, 1], [-1.35, 0.1, -1.3, 0.6]].map(([x, y, z, e]) => {
    const n = new THREE.Group();
    n.position.set(x, y, z);
    n.scale.setScalar(e);
    isla.add(n);
    for (const [a, b, r] of [[-0.24, 0, 0.14], [-0.06, 0.07, 0.2], [0.16, 0.03, 0.16], [0.3, -0.02, 0.1]]) {
      const m = malla(new THREE.SphereGeometry(r, 24, 16).scale(1, 0.8, 0.8), mate("#ffffff", { emissive: "#ffe3ea", emissiveIntensity: 0.35 }), n, a, b, 0);
      m.castShadow = m.receiveShadow = false;
    }
    return { n, x };
  });

  // Cartel de madera que brota del suelo
  const cartel = new THREE.Group();
  cartel.position.set(0, -0.04, -0.46);
  cartel.visible = false;
  isla.add(cartel);
  malla(new THREE.CylinderGeometry(0.03, 0.035, 1.2, 10), mate("#8b5a35"), cartel, 0, 0.6, 0);
  const tabla = new THREE.Shape([[-0.36, -0.12], [0.3, -0.12], [0.44, 0], [0.3, 0.12], [-0.36, 0.12]].map(([x, y]) => new THREE.Vector2(x, y)));
  malla(new THREE.ExtrudeGeometry(tabla, { depth: 0.04, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }), mate("#d79a5e"), cartel, 0, 1.2, 0.02);
  const letrero = malla(new THREE.PlaneGeometry(0.68, 0.17), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.8 }), cartel, -0.01, 1.2, 0.075);
  letrero.castShadow = false;

  // Bocadillo de pensar, con una granada dentro
  const idea = new THREE.Group();
  idea.position.set(-0.62, 1.24, 0);
  idea.visible = false;
  isla.add(idea);
  const blanco = mate("#ffffff", { emissive: "#ffffff", emissiveIntensity: 0.25 });
  for (const [x, y, r] of [[0, 0.12, 0.185], [0.1, -0.1, 0.04], [0.14, -0.18, 0.024]]) malla(new THREE.SphereGeometry(r, 32, 20).scale(1, 1, 0.4), blanco, idea, x, y, 0).castShadow = false;
  const frutas = [[false, -0.045, 0.13, 0.09, 0.078], [true, 0.06, 0.085, 0.13, 0.066]].map(([abierta, x, y, z, r]) => {
    const f = crearGranada(abierta);
    f.position.set(x, y, z);
    f.scale.setScalar(r);
    f.rotation.set(0.25, 0, abierta ? -0.25 : 0.15);
    idea.add(f);
    return f;
  });

  // Corazones del final
  // Primero estallan entre los dos gatos y luego siguen subiendo poco a poco, gorditos y brillantes.
  const corazon = new THREE.Shape();
  corazon.moveTo(0, -0.1)
    .bezierCurveTo(-0.05, -0.055, -0.125, -0.015, -0.125, 0.04)
    .bezierCurveTo(-0.125, 0.09, -0.08, 0.115, -0.05, 0.115)
    .bezierCurveTo(-0.025, 0.115, -0.006, 0.1, 0, 0.08)
    .bezierCurveTo(0.006, 0.1, 0.025, 0.115, 0.05, 0.115)
    .bezierCurveTo(0.08, 0.115, 0.125, 0.09, 0.125, 0.04)
    .bezierCurveTo(0.125, -0.015, 0.05, -0.055, 0, -0.1);
  const geoCorazon = new THREE.ExtrudeGeometry(corazon, { depth: 0.03, bevelSize: 0.022, bevelThickness: 0.024, bevelSegments: 5, curveSegments: 16 }).center();
  const rosas = ["#ff3d6e", "#ff8fb0", "#e3182d", "#ff5f9e"].map((c) => mate(c, { roughness: 0.22, emissive: c, emissiveIntensity: 0.25 }));
  const corazones = Array.from({ length: 26 }, (_, i) => {
    const m = malla(geoCorazon, rosas[i % rosas.length], isla);
    m.castShadow = false;
    m.visible = false;
    const rafaga = i < 14;
    return {
      m, rafaga, fase: azar(0, 6), tam: azar(0.75, 1.35),
      espera: rafaga ? azar(0, 0.18) : azar(0.5, 2.6),
      ang: (i / 14) * Math.PI * 2 + azar(-0.2, 0.2), vel: azar(0.45, 0.8), // la ráfaga
      x: azar(-0.8, 0.8), z: azar(0, 0.45), v: azar(0.45, 0.75), // los que suben después
    };
  });

  const gatos = { naranja: crearGato("naranja", -1), negro: crearGato("negro", 1) };
  for (const n in gatos) isla.add(gatos[n].raiz);

  let t = 0; // segundos desde que aparece la isla
  let tFin = -1; // desde que dice que sí
  let tCartel = -1;
  let tIdea = -1;
  let frase = null;
  let dicho = null;
  let aCamara = false;
  const caidos = { naranja: false, negro: false };
  const objetivo = new THREE.Vector3();
  const LLEGA = { naranja: 0.7, negro: 1.15 };
  const SALTO = 0.6;

  return {
    listos: () => t > 2.4,
    terminado: () => tFin > 2.3,
    entrar() {
      isla.visible = true;
      Object.assign(encuadre, { ancho: 1.14, alto: 1.12, centro: -0.16, inclinacion: 0.2 });
    },
    // linea: frase del "dialogo" de contenido.js. d: lo que devuelve decir() de app.js.
    hablar(linea, d) {
      frase = linea;
      dicho = d;
      tIdea = linea.gesto === "granada" ? 0 : -1;
      if (linea.gesto === "granada") ruido.idea();
      if (linea.gesto === "cartel") {
        letrero.material.map = textura(680, 170, (c) => {
          Object.assign(c, { fillStyle: "#4a2813", font: '800 112px "Cabinet Grotesk", system-ui, sans-serif', textAlign: "center", textBaseline: "middle" });
          c.fillText(linea.cartel, 340, 92, 640);
        });
        letrero.material.needsUpdate = true;
        tCartel = 0;
        ruido.brotar();
      }
      if (linea.gesto === "camara") {
        aCamara = true;
        ruido.pillada();
        Object.assign(encuadre, { ancho: 0.86, alto: 0.8, centro: -0.2, inclinacion: 0.12 });
      }
    },
    despedir() {
      tFin = 0;
      dicho = null;
      ruido.maullar("naranja");
      ruido.maullar("negro", 0.25);
      Object.assign(encuadre, { ancho: 1.14, alto: 1.12, centro: -0.1, inclinacion: 0.2 });
    },
    pintar(dt) {
      if (!isla.visible) return;
      const quieto = dt > 1; // "reducir movimiento"
      t += dt;
      if (tFin >= 0) tFin += dt;
      const sube = clamp(t / 0.7, 0, 1);
      const baja = clamp((tFin - 1.75) / 0.55, 0, 1);
      isla.position.y = SUELO - 3.4 * (1 - sube) ** 3 - 4 * baja * baja + (quieto ? 0 : Math.sin(t * 1.1) * 0.012);
      isla.visible = baja < 1;
      for (const { n, x } of nubes) n.position.x = x + (quieto ? 0 : Math.sin(t * 0.16 + x) * 0.16);
      isla.updateWorldMatrix(true, false);

      for (const nombre in gatos) {
        const g = gatos[nombre];
        const lado = nombre === "naranja" ? -1 : 1;
        const otro = gatos[nombre === "naranja" ? "negro" : "naranja"];
        // Llega de un salto desde fuera y se aplasta un poco al caer.
        const s = clamp((t - LLEGA[nombre]) / SALTO, 0, 1);
        const tras = t - LLEGA[nombre] - SALTO;
        if (s === 1 && !caidos[nombre]) {
          caidos[nombre] = true;
          ruido.patitas();
          ruido.maullar(nombre, 0.05);
        }
        let alto = Math.sin(s * Math.PI) * 0.75;
        let aplasta = tras > 0 ? Math.exp(-7 * tras) * Math.cos(tras * 20) * 0.22 : 0;
        if (tFin >= 0 && !quieto) { // botes de alegría
          const b = tFin * 4.6 + (lado > 0 ? 0.7 : 0);
          alto += Math.abs(Math.sin(b)) * 0.2;
          aplasta = 0.1 * Math.cos(2 * b);
        }
        g.raiz.visible = s > 0;
        g.raiz.position.set(lado * (0.42 + (1 - s) * 1.5), alto, 0);
        g.raiz.scale.set(0.94 * (1 + aplasta * 0.5), 0.94 * (1 - aplasta), 0.94 * (1 + aplasta * 0.5));
        g.raiz.rotation.y = damp(g.raiz.rotation.y, -lado * (aCamara ? 0.16 : 0.62), 5, dt);

        // Se miran entre ellos un poco hacia fuera, para que se les vea la cara.
        const suya = frase?.gato === nombre;
        const habla = suya ? apertura(dicho) : 0;
        if (aCamara) objetivo.copy(camara.position);
        else isla.localToWorld(objetivo.set(otro.raiz.position.x, 0.6, 0.95));
        const feliz = frase?.gesto === "feliz";
        g.pintar(dt, t, {
          objetivo, habla, quieto,
          cara: suya ? frase.cara : frase?.caraOtro,
          feliz: tFin >= 0 || (feliz && suya && !dicho?.escribiendo),
          inclina: feliz ? lado * 0.17 : aCamara ? -lado * 0.09 : !habla && frase ? lado * 0.1 : 0,
          rapidez: aCamara ? (frase.gato === nombre ? 11 : 7) : 5, // el que lo ve primero se gira antes
        });
      }

      if (tCartel >= 0) tCartel += dt;
      cartel.visible = tCartel > 0;
      cartel.scale.setScalar(muelle(tCartel));
      cartel.rotation.z = quieto ? 0 : Math.exp(-2.5 * tCartel) * Math.sin(tCartel * 14) * 0.16;
      if (tIdea >= 0) tIdea += dt;
      idea.visible = tIdea > 0;
      idea.scale.setScalar(muelle(tIdea) * 1.2);
      if (!quieto) frutas.forEach((f, i) => { f.rotation.y = i ? Math.sin(t * 1.6) * 0.4 : t * 0.8; });
      if (!quieto) idea.position.y = 1.24 + Math.sin(t * 2) * 0.015;
      for (const c of corazones) {
        const v = tFin - c.espera;
        const vida = c.rafaga ? 1.9 : 2.4;
        c.m.visible = tFin >= 0 && v > 0 && v < vida && !quieto;
        if (!c.m.visible) continue;
        if (c.rafaga) {
          const sale = 1 - Math.exp(-4.5 * v); // salen disparados y se frenan
          c.m.position.set(Math.cos(c.ang) * c.vel * sale, 0.9 + Math.sin(c.ang) * c.vel * 0.75 * sale + v * 0.22, 0.25 + Math.sin(c.ang * 2) * 0.1);
        } else c.m.position.set(c.x + Math.sin(v * 3 + c.fase) * 0.08, 0.7 + v * c.v, c.z);
        c.m.rotation.set(0, Math.sin(v * 2.5 + c.fase) * 0.6, Math.sin(v * 4 + c.fase) * 0.25);
        const late = 1 + Math.max(0, Math.sin(v * 9 + c.fase)) * 0.08;
        c.m.scale.setScalar(Math.max(0.001, muelle(v * 1.6) * c.tam * late * Math.min(1, (vida - v) * 3)));
      }
    },
  };
}
