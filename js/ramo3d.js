// Ramo de margaritas en 3D (Three.js). app.js lo carga solo cuando se abre el vale.
import * as THREE from "three";
import { RoomEnvironment } from "./three/RoomEnvironment.js";

const FLORES = 18;
const TANDAS = 6; // toques para completar el ramo
const AUREO = Math.PI * (3 - Math.sqrt(5));
const ATADO = new THREE.Vector3(0, -0.85, 0); // donde se juntan los tallos

// Azar fijo: el ramo sale siempre igual.
let semilla = 7;
const azar = (a = 0, b = 1) => {
  semilla = (semilla * 16807) % 2147483647;
  return a + (b - a) * (semilla / 2147483647);
};

export function crearRamo(lienzo) {
  const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const escena = new THREE.Scene();
  escena.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environmentIntensity = 0.6;
  const camara = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
  const sol = new THREE.DirectionalLight("#fff3dd", 2.4);
  sol.position.set(-2, 5, 4);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -2.2, right: 2.2, top: 2.4, bottom: -2.4, near: 1, far: 12 });
  sol.shadow.radius = 4;
  sol.shadow.normalBias = 0.02;
  escena.add(sol);

  const ramo = new THREE.Group();
  escena.add(ramo);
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
  const malla = (geo, mat, padre) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = m.receiveShadow = true;
    padre.add(m);
    return m;
  };
  const copias = (geo, mat, n, padre, colocar) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      o.position.set(0, 0, 0);
      o.rotation.set(0, 0, 0);
      o.scale.set(1, 1, 1);
      colocar(o, i);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    padre.add(m);
    return m;
  };

  /* Hoja o pétalo: una lámina que sale del origen hacia +Z, abombada y con la punta caída. */
  function lamina(largo, ancho, forma, caida, hueco) {
    const g = new THREE.PlaneGeometry(1, 1, 6, 12);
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
  const geoGrano = new THREE.IcosahedronGeometry(0.0125, 1);
  const geoCaliz = new THREE.ConeGeometry(0.1, 0.14, 20, 1).rotateX(Math.PI);
  const geoHoja = lamina(0.62, 0.24, (t) => Math.sin(Math.PI * Math.pow(0.02 + t * 0.96, 0.8)), 0.16, 0.03);
  const geoBolita = new THREE.IcosahedronGeometry(0.03, 2);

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
    const g = nuevaPieza(i % TANDAS, Math.floor(i / TANDAS) * 0.13);
    const d = direccion(i, FLORES, 0.76);
    const cabeza = d.clone().multiplyScalar(azar(1.66, 1.84));
    malla(tallo([new THREE.Vector3(-d.x * 0.22, -0.8, -d.z * 0.22), new THREE.Vector3(), d.clone().multiplyScalar(0.9).add(new THREE.Vector3(0, 0.06, 0)), cabeza], 0.02), M.tallo, g);

    const flor = new THREE.Group();
    flor.position.copy(cabeza);
    flor.quaternion.setFromUnitVectors(ARRIBA, d.clone().add(new THREE.Vector3(azar(-0.15, 0.15), 0.1, azar(0, 0.3))).normalize());
    flor.scale.setScalar(azar(1.08, 1.3));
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
    });
    malla(geoCaliz, M.tallo, flor).position.y = -0.06;
  }

  // Hojas por el borde y ramitas blancas entre medias
  for (let i = 0; i < 12; i++) {
    const g = nuevaPieza(i % TANDAS, 0.1);
    const a = (i / 12) * Math.PI * 2 + 0.2;
    const d = new THREE.Vector3(Math.sin(0.8) * Math.cos(a), Math.cos(0.8), Math.sin(0.8) * Math.sin(a));
    const hoja = malla(geoHoja, M.hoja, g);
    hoja.position.copy(d).multiplyScalar(1.22);
    hoja.lookAt(hoja.getWorldPosition(new THREE.Vector3()).add(d));
    hoja.position.copy(d).multiplyScalar(1.22);
    hoja.scale.setScalar(azar(0.95, 1.3));
  }
  for (let i = 0; i < 12; i++) {
    const g = nuevaPieza(i % TANDAS, 0.3);
    const d = direccion(i + 0.5, 12.5, 0.8);
    const fin = d.clone().multiplyScalar(1.86);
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
  malla(papel((a) => 0.98 - 0.22 * Math.cos(a) + 0.04 * Math.sin(a * 5), (t, h) => 0.15 + h * 0.98, 9, 0.045), M.papel, ramo);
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

  /* ---------- Movimiento ---------- */

  const sinMov = matchMedia("(prefers-reduced-motion: reduce)");
  let puestas = 0;
  let tLazo = -1;
  let activo = false;
  let antes = 0;
  let giro = -0.25;
  let inercia = 0;
  const dedo = { id: null, x: 0, recorrido: 0 };

  // Crece, se pasa un poco y vuelve.
  const muelle = (t) => (t <= 0 ? 0.001 : t >= 1.4 ? 1 : 1 - Math.exp(-5.5 * t) * Math.cos(8.5 * t));

  function medir() {
    const { clientWidth: w, clientHeight: h } = lienzo;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camara.aspect = w / h;
    const tan = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2));
    const d = Math.max(1.72 / tan, 1.72 / (tan * camara.aspect)) + 0.9;
    camara.position.set(0, -0.15 + Math.sin(0.42) * d, Math.cos(0.42) * d);
    camara.lookAt(0, -0.15, 0);
    camara.updateProjectionMatrix();
  }
  new ResizeObserver(medir).observe(lienzo);

  lienzo.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary) return;
    lienzo.setPointerCapture(e.pointerId);
    Object.assign(dedo, { id: e.pointerId, x: e.clientX, recorrido: 0 });
  });
  lienzo.addEventListener("pointermove", (e) => {
    if (e.pointerId !== dedo.id) return;
    const dx = e.clientX - dedo.x;
    dedo.x = e.clientX;
    dedo.recorrido += Math.abs(dx);
    giro += dx * 0.01;
    inercia = dx * 0.35;
  });
  const soltar = (e) => {
    if (e.pointerId !== dedo.id) return;
    dedo.id = null;
    if (e.type === "pointerup" && dedo.recorrido < 8) lienzo.dispatchEvent(new Event("toque"));
  };
  lienzo.addEventListener("pointerup", soltar);
  lienzo.addEventListener("pointercancel", soltar);

  function pintar(ms) {
    if (!activo) return;
    requestAnimationFrame(pintar);
    const dt = Math.min(ms / 1000 - antes, 0.05);
    antes = ms / 1000;
    const salto = sinMov.matches ? 9 : dt;
    for (const p of piezas) {
      if (p.t < 0 || p.t > 3) continue;
      p.t += salto;
      p.g.visible = p.t > p.retraso;
      p.g.scale.setScalar(muelle(p.t - p.retraso));
    }
    if (tLazo >= 0 && tLazo < 3) {
      tLazo += salto;
      lazo.scale.setScalar(muelle(tLazo - 0.5));
    }
    if (dedo.id === null) {
      inercia = THREE.MathUtils.damp(inercia, sinMov.matches ? 0 : 0.22, 2.5, dt);
      giro += inercia * dt;
    }
    ramo.rotation.y = giro;
    renderer.render(escena, camara);
  }

  return {
    // Pone otra tanda de flores. Devuelve true cuando el ramo está completo.
    poner() {
      for (const p of piezas) if (p.tanda === puestas && p.t < 0) p.t = 0;
      puestas = Math.min(puestas + 1, TANDAS);
      if (puestas === TANDAS && tLazo < 0) tLazo = 0;
      return puestas === TANDAS;
    },
    activar(si) {
      if (si && !activo) {
        activo = true;
        antes = performance.now() / 1000;
        medir();
        requestAnimationFrame(pintar);
      }
      activo = si;
    },
  };
}
