// El ramo de margaritas, ya preparado: flores, hojas, paniculata, papel y lazo.
// El origen está 0,85 por encima del nudo; así lo llevan las manos (ver ramo3d.js).
import * as THREE from "three";
import { crearAzar, juntar } from "./escena3d.js";

const FLORES = 18;
const TANDAS = 6; // grupos de hojas, repartidos alrededor del ramo
const AUREO = Math.PI * (3 - Math.sqrt(5));
const ATADO = new THREE.Vector3(0, -0.85, 0); // donde se juntan los tallos

export function crearRamo({ malla, copias }) {
  const azar = crearAzar(7);
  const ramo = new THREE.Group();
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
    const g = new THREE.PlaneGeometry(1, 1, 3, 5);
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
  const geoCentro = new THREE.SphereGeometry(0.125, 16, 8).scale(1, 0.5, 1);
  const geoGrano = new THREE.IcosahedronGeometry(0.0135, 0);
  const geoCaliz = new THREE.ConeGeometry(0.1, 0.14, 20, 1).rotateX(Math.PI);
  const geoHoja = lamina(0.62, 0.24, (t) => Math.sin(Math.PI * Math.pow(0.02 + t * 0.96, 0.8)), 0.16, 0.03);
  const geoBolita = new THREE.IcosahedronGeometry(0.03, 1);

  const tallo = (puntos, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos), 12, r, 5);
  const ARRIBA = new THREE.Vector3(0, 1, 0);

  // Dirección desde el atado, repartida en abanico.
  const direccion = (i, n, apertura) => {
    const polar = apertura * Math.sqrt((i + 0.35) / n);
    const a = i * AUREO;
    return new THREE.Vector3(Math.sin(polar) * Math.cos(a), Math.cos(polar), Math.sin(polar) * Math.sin(a));
  };

  const nuevaPieza = () => {
    const g = new THREE.Group();
    g.position.copy(ATADO);
    ramo.add(g);
    return g;
  };

  for (let i = 0; i < FLORES; i++) {
    const g = nuevaPieza();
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
    petalos(11, 0, 0.1, 1);
    petalos(9, 0.5, 0.32, 0.86);
    malla(geoCentro, M.centro, flor).position.y = 0.035;
    copias(geoGrano, M.grano, 24, flor, (o, k) => {
      const r = 0.118 * Math.sqrt((k + 0.5) / 24);
      o.position.set(r * Math.cos(k * AUREO), 0.035 + 0.0625 * Math.sqrt(Math.max(0, 1 - (r / 0.125) ** 2)), r * Math.sin(k * AUREO));
    }, false);
    malla(geoCaliz, M.tallo, flor).position.y = -0.06;
  }

  // Hojas: un colchón verde que rellena los huecos y asoma por el borde
  for (let i = 0; i < TANDAS; i++) {
    const g = nuevaPieza();
    copias(geoHoja, M.hoja, 20, g, (o, k) => {
      const n = k * TANDAS + i;
      const d = direccion(n, 20 * TANDAS, 1.22);
      o.position.copy(d).multiplyScalar(azar(0.98, 1.2));
      o.lookAt(o.position.clone().add(d).add(new THREE.Vector3(azar(-0.5, 0.5), azar(-0.2, 0.3), azar(-0.5, 0.5))));
      o.rotateZ(azar(-0.6, 0.6));
      o.scale.setScalar(azar(0.85, 1.2));
    });
  }
  for (let i = 0; i < 16; i++) {
    const g = nuevaPieza();
    const d = direccion(i + 0.5, 16.5, 1.05);
    const fin = d.clone().multiplyScalar(1.96);
    malla(tallo([new THREE.Vector3(), d.clone().multiplyScalar(0.9), fin], 0.008), M.tallo, g);
    copias(geoBolita, M.blanca, 12, g, (o) => {
      o.position.copy(fin).add(new THREE.Vector3(azar(-0.2, 0.2), azar(-0.08, 0.2), azar(-0.2, 0.2)));
      o.scale.setScalar(azar(0.6, 1.15));
    });
  }

  /* Papel: un cono con vuelo, más alto por detrás, y la falda de abajo */
  function papel(alto, radio, pliegues, vuelo) {
    const g = new THREE.PlaneGeometry(1, 1, 48, 10);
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

  // Lazo del ramo ya preparado
  const lazo = new THREE.Group();
  lazo.position.copy(ATADO);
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
  juntar(ramo, { hondo: true }); // el ramo no se mueve por dentro: unos pocos dibujos en vez de cientos
  // Un pétalo suelto, para los que caen con el zarpazo.
  return { ramo, petalo: { geometria: geoPetalo, material: M.petalo } };
}

