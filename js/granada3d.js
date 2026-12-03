// Primero una tragaperras; con las tres granadas cae una de verdad, que se abre a toques.
// Dentro hay una ciudad en pequeño.
import * as THREE from "three";
import { crearAzar, crearEscena, muelle } from "./escena3d.js";
import { crearTragaperras } from "./tragaperras3d.js";

const TOQUES = 5;
const ABERTURAS = [0, 0.035, 0.085, 0.15, 0.24, 1.42]; // ángulo de cada mitad tras cada toque
const R = 0.95;
const SUELO = -0.9;
const azar = crearAzar(11);

export function crear(lienzo) {
  const s = crearEscena(lienzo, { encuadre: { ancho: 1.5, alto: 1.5, centro: 0.2 }, giro: -0.32, alPintar });
  s.ritmo = 0;
  const { malla, copias } = s;
  const tragaperras = crearTragaperras(s, SUELO);
  const grupo = new THREE.Group(); // la fruta y lo que lleva dentro
  grupo.visible = false;
  s.grupo.add(grupo);
  const mate = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra });
  const M = {
    piel: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35, side: THREE.DoubleSide }),
    corona: mate("#c2402f", { side: THREE.DoubleSide }),
    pulpa: mate("#ffedc4", { side: THREE.DoubleSide }),
    grano: new THREE.MeshPhysicalMaterial({ color: "#c9062f", roughness: 0.12, clearcoat: 1, emissive: "#7a0018", emissiveIntensity: 0.35 }),
    muro: mate("#dd9262"),
    muro2: mate("#e8a878"),
    teja: mate("#a94a2c"),
    sombra: mate("#4a2418"),
    monte: mate("#6f9d55"),
    cipres: mate("#2c6140"),
    roca: mate("#8c9bb8", { flatShading: true }),
    nieve: mate("#ffffff", { flatShading: true }),
  };

  /* ---------- La fruta: dos mitades con bisagra abajo ---------- */

  // Superficie de la granada: esfera con gajos suaves y cuello arriba.
  function piel(polar, a, destino = new THREE.Vector3()) {
    const r = R * (1 + 0.022 * Math.cos(6 * a) * Math.sin(polar) ** 2);
    const rho = r * Math.sin(polar);
    return destino.set(rho * Math.cos(a), r * Math.cos(polar) * 0.94 + 0.13 * Math.exp(-((rho / 0.2) ** 2)) * (Math.cos(polar) > 0 ? 1 : 0), rho * Math.sin(a));
  }

  const mitades = [-1, 1].map((lado) => {
    const bisagra = new THREE.Group();
    bisagra.position.y = SUELO;
    grupo.add(bisagra);
    const m = new THREE.Group();
    m.position.y = -SUELO;
    bisagra.add(m);

    const g = new THREE.PlaneGeometry(1, 1, 64, 64);
    const p = g.attributes.position;
    const v = new THREE.Vector3();
    const colores = [];
    const rojo = new THREE.Color("#b80f2c");
    const coral = new THREE.Color("#ea6a45");
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const a = (lado > 0 ? -Math.PI / 2 : Math.PI / 2) + (p.getX(i) + 0.5) * Math.PI;
      const polar = (0.5 - p.getY(i)) * Math.PI;
      piel(polar, a, v);
      p.setXYZ(i, v.x, v.y, v.z);
      const mancha = 0.3 + 0.25 * Math.sin(v.y * 4 + a * 2) + 0.2 * Math.sin(a * 5 - v.y * 7) + azar(-0.06, 0.06);
      c.lerpColors(rojo, coral, THREE.MathUtils.clamp(mancha, 0, 1));
      colores.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(colores, 3));
    g.computeVertexNormals();
    malla(g, M.piel, m);

    // Corona: tres picos por mitad
    for (let i = 0; i < 3; i++) {
      const a = (lado > 0 ? 0 : Math.PI) + (i - 1) * (Math.PI / 3);
      const pico = malla(new THREE.ConeGeometry(0.085, 0.3, 5).scale(1, 1, 0.45), M.corona, m, Math.cos(a) * 0.14, 1.1, Math.sin(a) * 0.14);
      pico.rotation.order = "YXZ";
      pico.rotation.set(0.35, Math.PI / 2 - a, 0);
    }

    // Cara del corte: pulpa y granos, en seis gajos
    const borde = Array.from({ length: 97 }, (_, i) => {
      const t = (i / 96) * Math.PI * 2;
      piel(t <= Math.PI ? t : Math.PI * 2 - t, t <= Math.PI ? Math.PI / 2 : -Math.PI / 2, v);
      return new THREE.Vector2(v.z * 0.995, v.y * 0.995);
    });
    const cara = malla(new THREE.ShapeGeometry(new THREE.Shape(borde)), M.pulpa, m, 0, 0, 0);
    cara.rotation.y = -Math.PI / 2;
    cara.position.x = lado * 0.004;

    const sitios = [];
    const paso = 0.118;
    for (let f = -8; f <= 8; f++) {
      for (let k = -8; k <= 8; k++) {
        const z = (k + (f % 2 ? 0.5 : 0)) * paso + azar(-0.015, 0.015);
        const y = f * paso * 0.87 + azar(-0.015, 0.015);
        const r = Math.hypot(z, y / 0.94);
        const gajo = (((Math.atan2(y, z) / (Math.PI / 3)) % 1) + 1) % 1;
        const tabique = Math.min(gajo, 1 - gajo) * (Math.PI / 3) * r;
        if (r < 0.8 && r > 0.14 && tabique > 0.045) sitios.push([z, y]);
      }
    }
    copias(new THREE.SphereGeometry(0.068, 14, 10), M.grano, sitios.length, m, (o, i) => {
      o.position.set(lado * azar(-0.005, 0.02), sitios[i][1], sitios[i][0]);
      o.rotation.set(azar(0, 3), azar(0, 3), azar(0, 3));
      o.scale.set(azar(0.85, 1.05), azar(0.95, 1.2), azar(0.85, 1.05));
    });
    return { bisagra, lado };
  });

  /* ---------- Granos que saltan al abrirse ---------- */

  const saltan = Array.from({ length: 34 }, () => {
    const g = malla(new THREE.SphereGeometry(0.06, 14, 10).scale(1, 1.2, 1), M.grano);
    g.visible = false;
    const a = azar(0, Math.PI * 2);
    const v = azar(0.7, 1.6);
    return { g, v: new THREE.Vector3(Math.cos(a) * v, azar(2.2, 4.2), Math.sin(a) * v), giro: azar(-8, 8) };
  });

  /* ---------- La ciudad ---------- */

  const ciudad = new THREE.Group();
  ciudad.position.y = SUELO;
  ciudad.scale.setScalar(0.001);
  ciudad.visible = false;
  grupo.add(ciudad);
  const BASE = 0.3;
  malla(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.86, 0.36, 0.6), M.monte, ciudad);

  const arco = (w, h) => {
    const f = new THREE.Shape();
    f.moveTo(-w / 2, 0).lineTo(w / 2, 0).lineTo(w / 2, h - w / 2).absarc(0, h - w / 2, w / 2, 0, Math.PI, false).lineTo(-w / 2, 0);
    return new THREE.ShapeGeometry(f, 16);
  };
  const caja = (w, h, d, mat, x, y, z) => malla(new THREE.BoxGeometry(w, h, d), mat, ciudad, x, y + h / 2, z);

  // Torre o muralla con almenas
  function almenado(w, h, d, x, z, mat = M.muro, y = BASE - 0.16) {
    caja(w, h, d, mat, x, y, z);
    const lado = 0.034;
    const puntos = [];
    const nx = Math.max(2, Math.round(w / 0.072));
    const nz = Math.max(2, Math.round(d / 0.072));
    for (let i = 0; i < nx; i++) for (const q of [-1, 1]) puntos.push([-w / 2 + lado / 2 + (i * (w - lado)) / (nx - 1), (q * (d - lado)) / 2]);
    for (let i = 1; i < nz - 1; i++) for (const q of [-1, 1]) puntos.push([(q * (w - lado)) / 2, -d / 2 + lado / 2 + (i * (d - lado)) / (nz - 1)]);
    copias(new THREE.BoxGeometry(lado, 0.05, lado), mat, puntos.length, ciudad, (o, i) => o.position.set(x + puntos[i][0], y + h + 0.022, z + puntos[i][1]));
    return y + h;
  }
  const ventana = (w, h, x, y, z) => malla(arco(w, h), M.sombra, ciudad, x, y, z + 0.002);

  const alta = almenado(0.3, 0.8, 0.3, 0.06, 0.02, M.muro2);
  for (const x of [-0.07, 0.06, 0.19]) ventana(0.06, 0.13, x, alta - 0.32, 0.17);
  for (const x of [-0.07, 0.06, 0.19]) ventana(0.03, 0.06, x, alta - 0.13, 0.17);
  const vela = almenado(0.2, 0.68, 0.2, -0.5, 0.06);
  ventana(0.05, 0.1, -0.5, vela - 0.2, 0.16);
  almenado(0.15, 0.52, 0.15, -0.28, 0.16);
  almenado(0.34, 0.32, 0.07, -0.4, 0.24);
  almenado(0.5, 0.34, 0.07, 0.05, 0.26);
  almenado(0.15, 0.5, 0.15, 0.34, 0.2);
  ventana(0.1, 0.17, 0.05, BASE - 0.1, 0.295);
  // Palacio con tejado a cuatro aguas
  caja(0.36, 0.5, 0.28, M.muro2, 0.5, BASE - 0.16, -0.04);
  const tejado = malla(new THREE.ConeGeometry(0.5, 0.5, 4, 1).rotateY(Math.PI / 4).scale(0.58, 0.3, 0.46), M.teja, ciudad, 0.5, BASE + 0.415, -0.04);
  tejado.castShadow = true;
  for (const x of [0.4, 0.5, 0.6]) ventana(0.05, 0.11, x, BASE + 0.1, 0.1);

  for (const [x, z, h] of [[-0.66, 0.22, 0.3], [-0.14, 0.4, 0.24], [0.22, 0.4, 0.3], [0.3, 0.38, 0.22], [0.58, 0.24, 0.34], [0.68, 0.14, 0.26], [-0.55, 0.3, 0.22], [-0.04, 0.44, 0.18], [0.46, 0.3, 0.2]]) {
    malla(new THREE.SphereGeometry(0.048, 14, 12).scale(1, h / 0.07, 1), M.cipres, ciudad, x, 0.36 * Math.sqrt(Math.max(0, 1 - (x / 0.86) ** 2 - (z / 0.6) ** 2)) + h * 0.5, z);
  }

  // Sierra nevada detrás
  for (const [x, z, r, h] of [[-0.42, -0.42, 0.44, 1.0], [0.08, -0.5, 0.52, 1.3], [0.52, -0.42, 0.42, 0.95]]) {
    malla(new THREE.ConeGeometry(r, h, 7), M.roca, ciudad, x, h / 2, z).rotation.y = x * 5;
    const k = 0.42;
    malla(new THREE.ConeGeometry(r * k * 1.06, h * k, 7), M.nieve, ciudad, x, h - (h * k) / 2 + 0.012, z).rotation.y = x * 5;
  }

  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.16 }));
  suelo.position.y = SUELO - 0.01;
  suelo.receiveShadow = true;
  s.grupo.add(suelo);

  /* ---------- Movimiento ---------- */

  let toques = 0;
  let cambio = -1; // segundos desde que salen las tres granadas
  const avisarPaso = (n) => lienzo.dispatchEvent(new CustomEvent("paso", { detail: n }));
  let abierto = 0;
  let temblor = 0;
  let t = -1; // segundos desde que se abre del todo

  // La máquina se va hacia abajo y la granada cae botando.
  function cambiar(dt) {
    const antes = cambio;
    cambio += dt;
    const sale = THREE.MathUtils.clamp((cambio - 2.6) / 0.6, 0, 1);
    const { maquina } = tragaperras;
    maquina.position.y = SUELO - 5 * sale * sale;
    maquina.visible = sale < 1;
    const x = cambio - 3.1;
    if (antes < 3.6 && cambio >= 3.6) ruido.caer();
    if (x > 0) {
      grupo.visible = true;
      grupo.position.y = x < 0.5 ? 4 * (1 - (x / 0.5) ** 2) : Math.abs(Math.sin((x - 0.5) * 7)) * 0.45 * Math.exp(-3.2 * (x - 0.5));
      Object.assign(s.encuadre, { ancho: 1.45, alto: 1.35, centro: 0.05 });
    }
    if (antes < 4.3 && cambio >= 4.3) {
      grupo.position.y = 0;
      avisarPaso(4);
    }
  }

  const tirar = (conDedo) => tragaperras.tirar((n, premio) => {
    avisarPaso(n + 1);
    if (premio) cambio = 0;
  }, conDedo);
  s.agarrar = (rayo) => (cambio < 0 ? tragaperras.agarrar(rayo, () => tirar(true)) : null);

  function alPintar(dt) {
    tragaperras.pintarPremio(dt);
    if (tragaperras.maquina.visible) tragaperras.alPintar(dt);
    if (cambio >= 0 && cambio < 4.3) cambiar(dt);
    const destino = ABERTURAS[toques];
    abierto = THREE.MathUtils.damp(abierto, destino, toques === TOQUES ? 4.5 : 14, dt);
    temblor = Math.max(0, temblor - dt * 2.4);
    const bote = Math.sin(temblor * 34) * temblor * 0.07;
    for (const { bisagra, lado } of mitades) bisagra.rotation.z = -lado * abierto + bote;
    if (t < 0) return;
    t += dt;
    ciudad.visible = t > 0.35;
    ciudad.scale.setScalar(1.3 * muelle((t - 0.35) * 0.85));
    s.ritmo = t < 2.5 ? 0 : 0.22 * Math.cos((t - 2.5) * 0.45); // se mece, sin dar la espalda
    for (const k of saltan) {
      const aire = Math.min(t, (k.v.y + Math.sqrt(k.v.y ** 2 + 2 * 9 * 0.94)) / 9);
      k.g.visible = true;
      k.g.position.set(k.v.x * aire, k.v.y * aire - 4.5 * aire * aire, k.v.z * aire);
      k.g.position.y = Math.max(k.g.position.y, SUELO + 0.05);
      k.g.rotation.set(k.giro * aire, 0, k.giro * aire);
    }
  }

  return {
    activar: s.activar,
    // Un toque más. Devuelve true cuando se ha abierto del todo.
    tocar() {
      if (cambio < 0) {
        if (!tragaperras.girando()) tirar(false);
        return false;
      }
      if (cambio < 4.3) return false;
      if (toques < TOQUES) {
        toques++;
        temblor = 1;
        if (toques === TOQUES) ruido.abrir();
        else ruido.crujir();
        if (toques === TOQUES) {
          t = 0;
          Object.assign(s.encuadre, { ancho: 2.0, alto: 1.4, centro: 0 });
        }
      }
      return toques === TOQUES;
    },
  };
}
