// Ramo de margaritas en 3D (Three.js): se monta solo y luego salen los gatitos a liarla. app.js lo carga cuando se abre el vale.
import * as THREE from "three";
import { crearAzar, crearEscena, muelle } from "./escena3d.js";
import { crearGato } from "./gatos3d.js";

const { clamp, damp, lerp } = THREE.MathUtils;

const FLORES = 38;
const TANDAS = 6; // golpes en los que se montan las flores
const AUREO = Math.PI * (3 - Math.sqrt(5));
const ATADO = new THREE.Vector3(0, -0.85, 0); // donde se juntan los tallos

const azar = crearAzar(7);

export function crear(lienzo, { vale }) {
  const s = crearEscena(lienzo, { encuadre: { ancho: 1.95, alto: 1.8, centro: -0.1 }, giro: -0.25, alPintar });
  const { grupo: ramo, malla, copias } = s;
  const mate = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.65, ...extra });
  const DOBLE = { side: THREE.DoubleSide };
  const M = {
    petalo: mate("#ffffff", { ...DOBLE, vertexColors: true, roughness: 0.55 }),
    centro: mate("#d98200", { roughness: 0.9 }),
    grano: mate("#f5a800", { roughness: 0.8 }),
    tallo: mate("#4d8a3a"),
    hoja: mate("#5c9a6b", DOBLE),
    blanca: mate("#ffffff"),
    papel: mate("#a9c3ff", { ...DOBLE, roughness: 0.8 }),
    lazo: mate("#ff5fa2", { ...DOBLE, roughness: 0.35 }),
  };
  /* Hoja o pétalo: una lámina que sale del origen hacia +Z, abombada y con la punta caída. */
  function lamina(largo, ancho, forma, caida, hueco) {
    const g = new THREE.PlaneGeometry(1, 1, 4, 8);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * 2;        // de lado a lado, -1 a 1
      const t = p.getY(i) + 0.5;      // de la base a la punta, 0 a 1
      p.setXYZ(i, (u * ancho * forma(t)) / 2, 0.1 * largo * Math.sin(t * 2.2) - caida * t * t - hueco * (1 - u * u) * forma(t), t * largo);
    }
    g.computeVertexNormals();
    return g;
  }

  const geoPetalo = lamina(0.4, 0.125, (t) => Math.pow(Math.sin(Math.PI * Math.min(0.97, 0.13 + t * 0.84)), 0.55), 0.06, 0.012);
  {
    const p = geoPetalo.attributes.position;
    const base = new THREE.Color("#ffab00");
    const punta = new THREE.Color("#ffd91f");
    const c = new THREE.Color();
    const colores = [];
    for (let i = 0; i < p.count; i++) {
      c.lerpColors(base, punta, Math.min(1, (p.getZ(i) / 0.4) * 1.9));
      colores.push(c.r, c.g, c.b);
    }
    geoPetalo.setAttribute("color", new THREE.Float32BufferAttribute(colores, 3));
  }
  const geoCentro = new THREE.SphereGeometry(0.125, 28, 14).scale(1, 0.5, 1);
  const geoGrano = new THREE.IcosahedronGeometry(0.0135, 0);
  const geoCaliz = new THREE.ConeGeometry(0.1, 0.14, 20, 1).rotateX(Math.PI);
  const geoHoja = lamina(0.62, 0.24, (t) => Math.sin(Math.PI * Math.pow(0.02 + t * 0.96, 0.8)), 0.16, 0.03);
  const geoBolita = new THREE.IcosahedronGeometry(0.03, 1);

  const tallo = (puntos, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos), 20, r, 8);
  const ARRIBA = new THREE.Vector3(0, 1, 0);

  // Dirección desde el atado, repartida en abanico.
  const direccion = (i, n, apertura) => {
    const polar = apertura * Math.sqrt((i + 0.35) / n);
    const a = i * AUREO;
    return new THREE.Vector3(Math.sin(polar) * Math.cos(a), Math.cos(polar), Math.sin(polar) * Math.sin(a));
  };

  // Cada pieza crece desde el atado cuando le toca.
  const piezas = [];
  const nuevaPieza = (tanda, retraso) => {
    const g = new THREE.Group();
    g.position.copy(ATADO);
    g.scale.setScalar(0.001);
    g.visible = false;
    ramo.add(g);
    piezas.push({ g, tanda, retraso, t: -1 });
    return g;
  };

  for (let i = 0; i < FLORES; i++) {
    const g = nuevaPieza(i % TANDAS, Math.floor(i / TANDAS) * 0.09);
    const d = direccion(i, FLORES, 1.02);
    const cabeza = d.clone().multiplyScalar(azar(1.68, 1.95) - 0.1 * (1 - d.y));
    malla(tallo([new THREE.Vector3(-d.x * 0.22, -0.8, -d.z * 0.22), new THREE.Vector3(), d.clone().multiplyScalar(0.9).add(new THREE.Vector3(0, 0.06, 0)), cabeza], 0.02), M.tallo, g);

    const flor = new THREE.Group();
    flor.position.copy(cabeza);
    flor.quaternion.setFromUnitVectors(ARRIBA, d.clone().add(new THREE.Vector3(azar(-0.15, 0.15), 0.1, azar(0, 0.3))).normalize());
    flor.scale.setScalar(azar(0.92, 1.28));
    g.add(flor);
    const petalos = (n, desfase, alza, escala) => copias(geoPetalo, M.petalo, n, flor, (o, k) => {
      o.rotation.order = "YXZ";
      o.rotation.set(-alza + azar(-0.07, 0.07), ((k + desfase) / n) * Math.PI * 2 + azar(-0.05, 0.05), azar(-0.12, 0.12));
      o.scale.setScalar(escala * azar(0.93, 1.06));
    });
    petalos(17, 0, 0.1, 1);
    petalos(14, 0.5, 0.32, 0.86);
    malla(geoCentro, M.centro, flor).position.y = 0.035;
    copias(geoGrano, M.grano, 90, flor, (o, k) => {
      const r = 0.118 * Math.sqrt((k + 0.5) / 90);
      o.position.set(r * Math.cos(k * AUREO), 0.035 + 0.0625 * Math.sqrt(Math.max(0, 1 - (r / 0.125) ** 2)), r * Math.sin(k * AUREO));
    }, false);
    malla(geoCaliz, M.tallo, flor).position.y = -0.06;
  }

  // Hojas: un colchón verde que rellena los huecos y asoma por el borde
  for (let i = 0; i < TANDAS; i++) {
    const g = nuevaPieza(i, 0.05);
    copias(geoHoja, M.hoja, 26, g, (o, k) => {
      const n = k * TANDAS + i;
      const d = direccion(n, 26 * TANDAS, 1.22);
      o.position.copy(d).multiplyScalar(azar(0.98, 1.2));
      o.lookAt(o.position.clone().add(d).add(new THREE.Vector3(azar(-0.5, 0.5), azar(-0.2, 0.3), azar(-0.5, 0.5))));
      o.rotateZ(azar(-0.6, 0.6));
      o.scale.setScalar(azar(0.85, 1.2));
    });
  }
  for (let i = 0; i < 24; i++) {
    const g = nuevaPieza(i % TANDAS, 0.3);
    const d = direccion(i + 0.5, 24.5, 1.05);
    const fin = d.clone().multiplyScalar(1.96);
    malla(tallo([new THREE.Vector3(), d.clone().multiplyScalar(0.9), fin], 0.008), M.tallo, g);
    copias(geoBolita, M.blanca, 12, g, (o) => {
      o.position.copy(fin).add(new THREE.Vector3(azar(-0.2, 0.2), azar(-0.08, 0.2), azar(-0.2, 0.2)));
      o.scale.setScalar(azar(0.6, 1.15));
    });
  }

  /* Papel: un cono con vuelo, más alto por detrás, y la falda de abajo */
  function papel(alto, radio, pliegues, vuelo) {
    const g = new THREE.PlaneGeometry(1, 1, 160, 24);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = (p.getX(i) + 0.5) * Math.PI * 2;
      const t = p.getY(i) + 0.5;
      const h = t * alto(a);
      const r = radio(t, h) + vuelo * t * (Math.sin(a * pliegues) + 0.5 * Math.sin(a * (pliegues + 4) + 1));
      p.setXYZ(i, r * Math.sin(a), ATADO.y + h, r * Math.cos(a));
    }
    g.computeVertexNormals();
    return g;
  }
  malla(papel((a) => 0.84 - 0.2 * Math.cos(a) + 0.04 * Math.sin(a * 5), (t, h) => 0.15 + h * 1.12, 9, 0.045), M.papel, ramo);
  malla(papel(() => -0.72, (t) => 0.15 + 0.34 * Math.pow(t, 0.8), 8, 0.04), M.papel, ramo);

  // Lazo: aparece al terminar
  const lazo = new THREE.Group();
  lazo.position.copy(ATADO);
  lazo.scale.setScalar(0.001);
  ramo.add(lazo);
  malla(new THREE.CylinderGeometry(0.185, 0.185, 0.11, 40, 1, true), M.lazo, lazo);
  const cintaLazo = (puntos) => {
    const curva = new THREE.CatmullRomCurve3(puntos.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const n = 40;
    const vertices = [];
    const indices = [];
    for (let i = 0; i <= n; i++) {
      const q = curva.getPoint(i / n);
      vertices.push(q.x, q.y + 0.05, q.z - 0.02, q.x, q.y - 0.05, q.z + 0.02);
      if (i < n) indices.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    malla(g, M.lazo, lazo);
  };
  for (const s of [-1, 1]) {
    cintaLazo([[0, 0, 0.2], [s * 0.2, 0.15, 0.3], [s * 0.42, 0.13, 0.26], [s * 0.4, -0.02, 0.22], [s * 0.18, -0.04, 0.24], [0, 0, 0.2]]);
    cintaLazo([[0, 0, 0.21], [s * 0.1, -0.2, 0.36], [s * 0.2, -0.42, 0.42], [s * 0.24, -0.62, 0.5]]);
  }
  const nudo = malla(new THREE.SphereGeometry(0.07, 20, 14), M.lazo, lazo);
  nudo.position.z = 0.22;

  /* ---------- Cartelito y gatos ---------- */

  const SUELO = -1.6;
  const escena = ramo.parent; // fuera del ramo, para que no giren con él
  ramo.rotation.order = "ZYX";
  const cartel = new THREE.Group();
  cartel.position.set(0, SUELO, 1.15);
  cartel.visible = false;
  escena.add(cartel);
  {
    const c = Object.assign(document.createElement("canvas"), { width: 900, height: 560 }).getContext("2d");
    c.fillStyle = "#fffaf0";
    c.fillRect(0, 0, 900, 560);
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = i % 2 ? "rgba(120, 80, 40, 0.06)" : "rgba(255, 255, 255, 0.5)";
      c.fillRect(Math.random() * 900, Math.random() * 560, 2, 2);
    }
    Object.assign(c, { strokeStyle: "#1b1d22", fillStyle: "#1b1d22", lineWidth: 12, textAlign: "center", textBaseline: "middle" });
    c.strokeRect(28, 28, 844, 504);
    const lineas = [""];
    c.font = '800 104px "Cabinet Grotesk", system-ui, sans-serif';
    for (const p of (vale.cartel || "").split(" ")) {
      const prueba = `${lineas.at(-1)} ${p}`.trim();
      if (c.measureText(prueba).width < 760) lineas[lineas.length - 1] = prueba;
      else lineas.push(p);
    }
    lineas.forEach((l, i) => c.fillText(l, 450, 284 + (i - (lineas.length - 1) / 2) * 116, 790));
    const mapa = new THREE.CanvasTexture(c.canvas);
    mapa.colorSpace = THREE.SRGBColorSpace;
    mapa.anisotropy = 8;
    const tabla = malla(new THREE.BoxGeometry(1.5, 0.93, 0.04), [0, 0, 0, 0, 1, 0].map((cara) => (cara ? mate("#ffffff", { map: mapa }) : mate("#e9dcc0"))), cartel, 0, 0.47, 0);
    tabla.rotation.x = -0.12;
  }
  const gatos = !vale.cartel ? [] : [["naranja", -1], ["negro", 1]].map(([nombre, lado]) => {
    const gato = crearGato(nombre, lado, true);
    gato.raiz.scale.setScalar(1.2);
    gato.raiz.visible = false;
    escena.add(gato.raiz);
    return { gato, nombre, lado, golpe: 9, haPegado: false, cayo: false };
  });
  const meta = new THREE.Vector3();
  // Guion, en segundos desde que el ramo está completo. Los zarpazos: cuándo y quién.
  const LLEGAN = 1.5;
  const ZARPAZOS = [[4.0, -1], [5.3, 1], [6.5, -1], [6.75, 1]];
  const SE_RINDEN = 8.2;
  let T = -1;
  let dados = 0;
  let acabado = false;
  const bamboleo = { z: 0, v: 0 }; // como un tentetieso

  function liarla(dt, quieto) {
    T += dt;
    while (!quieto && dados < ZARPAZOS.length && T > ZARPAZOS[dados][0]) {
      const g = gatos.find(({ lado }) => lado === ZARPAZOS[dados][1]);
      g.golpe = 0;
      g.haPegado = false;
      dados++;
    }
    // Cartel: cae de pie y se tambalea
    const tc = T - 0.5;
    if (tc > 0 && !cartel.visible) ruido.cartel();
    cartel.visible = tc > 0;
    const cae = clamp(tc / 0.32, 0, 1);
    cartel.position.y = SUELO + (quieto ? 0 : 3.4 * (1 - cae * cae));
    cartel.rotation.z = quieto ? 0 : Math.exp(-3.5 * Math.max(0, tc - 0.32)) * 0.2 * Math.cos(Math.max(0, tc - 0.32) * 13);

    if (!quieto) for (let i = 0; i < 2; i++) {
      bamboleo.v += (-70 * bamboleo.z - 2.6 * bamboleo.v) * (dt / 2);
      bamboleo.z += bamboleo.v * (dt / 2);
    }
    ramo.rotation.z = bamboleo.z;
    ramo.position.set(SUELO * Math.sin(bamboleo.z), SUELO - SUELO * Math.cos(bamboleo.z), 0); // se balancea sobre la base

    const rendidos = T > SE_RINDEN;
    for (const g of gatos) {
      const { gato, nombre, lado } = g;
      const llega = LLEGAN + (lado > 0 ? 0.45 : 0);
      const s = quieto ? 1 : clamp((T - llega) / 0.55, 0, 1);
      gato.raiz.visible = T > llega;
      if (!gato.raiz.visible) continue;
      const tras = T - llega - 0.55;
      if (s === 1 && !g.cayo) {
        g.cayo = true;
        ruido.patitas();
        ruido.maullar(nombre, 0.05);
      }
      // Zarpazo: se agacha, salta contra el ramo y rebota a su sitio
      g.golpe += dt;
      const u = g.golpe;
      const coge = u < 0.28 ? Math.sin((u / 0.28) * Math.PI * 0.5) : Math.max(0, 1 - (u - 0.28) / 0.08);
      const salto = clamp((u - 0.28) / 0.55, 0, 1);
      const va = Math.sin(salto * Math.PI);
      if (salto > 0.42 && !g.haPegado) {
        g.haPegado = true;
        bamboleo.v += lado * 2.6; // el de la izquierda lo empuja hacia la derecha
        ruido.zarpazo();
        navigator.vibrate?.(20);
      }
      const bote = tras > 0 ? Math.exp(-7 * tras) * Math.cos(tras * 20) * 0.2 : 0;
      const cansado = rendidos && !quieto ? Math.abs(Math.sin(T * 4.4 + lado)) * 0.1 : 0;
      gato.raiz.position.set(lado * (lerp(2.9, 1.18, s) - va * 0.42), SUELO + Math.sin(s * Math.PI) * 0.8 + va * 0.6 + cansado, 0.95);
      const aplasta = bote + coge * 0.22 - va * 0.1;
      gato.raiz.scale.set(1.2 * (1 + aplasta * 0.5), 1.2 * (1 - aplasta), 1.2 * (1 + aplasta * 0.5));
      gato.raiz.rotation.set(0, damp(gato.raiz.rotation.y, rendidos ? 0 : -lado * 0.5, 4, dt), lado * va * 0.3);
      // Miran las flores, se miran tramando algo y al final miran a cámara
      const traman = T > 2.9 && T < 3.8;
      if (rendidos) meta.set(0, 0.3, 9);
      else if (traman) meta.set(-lado * 1.2, SUELO + 0.75, 1.2);
      else meta.set(Math.sin(T * 1.6) * 0.4, 0.3, 0.6);
      const cara = u < 1 ? "ilusion" : traman ? "pillo" : T > 7.1 && !rendidos ? "sorpresa" : "ilusion";
      gato.pintar(dt, T, { objetivo: meta, habla: u < 0.8 ? va : 0, cara, feliz: rendidos, quieto, inclina: rendidos ? lado * -0.1 : 0, rapidez: 6 });
    }
    if (!acabado && T > SE_RINDEN + 0.5) {
      acabado = true;
      lienzo.dispatchEvent(new Event("fin"));
    }
  }

  /* ---------- Movimiento ---------- */

  let reloj = 0;
  let puestas = 0;
  let tLazo = -1;

  function alPintar(dt) {
    reloj += dt;
    while (puestas < TANDAS && reloj > 0.7 + puestas * 0.55) {
      ruido.flores(puestas);
      for (const p of piezas) if (p.tanda === puestas) p.t = 0;
      puestas++;
      if (puestas === TANDAS) tLazo = 0;
    }
    if (tLazo > 1 || T >= 0) {
      if (T < 0) {
        T = 0;
        if (gatos.length) Object.assign(s.encuadre, { ancho: 1.95, alto: 2.0, centro: -0.2, inclinacion: 0.26 });
      }
      liarla(dt, dt > 1);
    }
    for (const p of piezas) {
      if (p.t < 0 || p.t > 3) continue;
      p.t += dt;
      p.g.visible = p.t > p.retraso;
      p.g.scale.setScalar(muelle(p.t - p.retraso));
    }
    if (tLazo >= 0 && tLazo < 3) {
      tLazo += dt;
      lazo.scale.setScalar(muelle(tLazo - 0.5));
    }
  }

  return {
    activar: s.activar,
    // Al terminar, cada toque es otro intento de los gatos.
    tocar() {
      const g = gatos[dados % 2];
      if (acabado && g && gatos.every(({ golpe }) => golpe > 0.9)) {
        Object.assign(g, { golpe: 0, haPegado: false });
        dados++;
      }
      return false; // el vale sale con el aviso "fin"
    },
  };
}
