// Granadas (la fruta): enteras y abiertas por la mitad, y la avalancha que llena la pantalla.
import * as THREE from "three";
import { crearAzar } from "./escena3d.js";
import { pintarGrano } from "./frutas.js";

const { clamp, lerp } = THREE.MathUtils;

/* ---------- Piel y corte, en una sola lámina de 1024 x 1024: arriba la piel, abajo el corte ---------- */

// Sitios de los granos dentro de un círculo de radio 1, en seis gajos.
function sitiosGranos(paso, azar) {
  const sitios = [];
  for (let f = -9; f <= 9; f++) for (let k = -9; k <= 9; k++) {
    const x = (k + (f % 2 ? 0.5 : 0)) * paso + azar(-0.1, 0.1) * paso;
    const y = f * paso * 0.87 + azar(-0.1, 0.1) * paso;
    const r = Math.hypot(x, y);
    const gajo = (((Math.atan2(y, x) / (Math.PI / 3)) % 1) + 1) % 1;
    const tabique = Math.min(gajo, 1 - gajo) * (Math.PI / 3) * r;
    if (r < 0.83 && r > 0.16 && tabique > paso * 0.42) sitios.push([x, y]);
  }
  return sitios;
}

let comun = null;
function piezas() {
  if (comun) return comun;
  const azar = crearAzar(11);
  const lienzo = Object.assign(document.createElement("canvas"), { width: 1024, height: 1024 });
  const c = lienzo.getContext("2d");
  const fondo = c.createLinearGradient(0, 0, 0, 512);
  fondo.addColorStop(0, "#c8402f");
  fondo.addColorStop(0.2, "#c01b34");
  fondo.addColorStop(0.75, "#b3122f");
  fondo.addColorStop(1, "#cf5a3c");
  c.fillStyle = fondo;
  c.fillRect(0, 0, 1024, 512);
  // Rubor amarillento, vetas de arriba abajo y pecas
  for (let i = 0; i < 26; i++) {
    const [x, y, r] = [azar(0, 1024), azar(60, 480), azar(50, 130)];
    for (const dx of [-1024, 0, 1024]) {
      const g = c.createRadialGradient(x + dx, y, 0, x + dx, y, r);
      const color = ["240, 150, 84", "236, 96, 78", "130, 8, 34"][i % 3];
      g.addColorStop(0, `rgba(${color}, 0.42)`);
      g.addColorStop(1, `rgba(${color}, 0)`);
      c.fillStyle = g;
      c.fillRect(x + dx - r, y - r, r * 2, r * 2);
    }
  }
  // Sin vetas de arriba abajo (con ellas parecía una cebolla): piel lisa, con pecas y la parte de arriba más oscura
  const cuello = c.createLinearGradient(0, 0, 0, 120);
  cuello.addColorStop(0, "rgba(110, 8, 28, 0.55)");
  cuello.addColorStop(1, "rgba(110, 8, 28, 0)");
  c.fillStyle = cuello;
  c.fillRect(0, 0, 1024, 120);
  for (let i = 0; i < 900; i++) {
    c.fillStyle = i % 4 ? "rgba(255, 205, 150, 0.4)" : "rgba(80, 10, 20, 0.35)";
    c.beginPath();
    c.arc(azar(0, 1024), azar(0, 512), azar(0.8, 2.6), 0, 7);
    c.fill();
  }
  // Corte: corteza, carne clara, tabiques y granos
  c.save();
  c.translate(256, 768);
  c.fillStyle = "#b3122f";
  c.fillRect(-256, -256, 512, 512);
  const carne = c.createRadialGradient(0, 0, 60, 0, 0, 250);
  carne.addColorStop(0, "#fff3d3");
  carne.addColorStop(0.82, "#fbe0b0");
  carne.addColorStop(0.95, "#f2b98c");
  carne.addColorStop(1, "#c9412f");
  c.fillStyle = carne;
  c.beginPath();
  c.arc(0, 0, 250, 0, 7);
  c.fill();
  const sitios = sitiosGranos(0.15, azar);
  for (const [x, y] of sitios) pintarGrano(c, x * 246, -y * 246, 19, Math.atan2(x, y) + azar(-0.3, 0.3));
  c.restore();
  const mapa = new THREE.CanvasTexture(lienzo);
  mapa.colorSpace = THREE.SRGBColorSpace;
  mapa.anisotropy = 4;

  /* ---------- Formas ---------- */

  const punto = (polar, a) => { // esfera con seis costados suaves, hombros y cuello
    const r = 1 + 0.045 * Math.cos(6 * a) * Math.sin(polar) ** 2; // seis costados, como las de verdad
    const rho = r * Math.sin(polar);
    const arriba = polar < Math.PI / 2;
    const y = r * Math.cos(polar) * 0.93 + (arriba ? 0.06 * Math.exp(-((rho / 0.2) ** 2)) : -0.03 * Math.exp(-((rho / 0.15) ** 2)));
    return [rho * Math.cos(a), y, rho * Math.sin(a)];
  };
  function fruta(desde, vuelta, gajos, corte) {
    const [pos, uv, color, caras] = [[], [], [], []];
    const poner = (p, u, v, k = [1, 1, 1]) => { pos.push(...p); uv.push(u, v); color.push(...k); return pos.length / 3 - 1; };
    const FILAS = 12;
    for (let j = 0; j <= FILAS; j++) for (let i = 0; i <= gajos; i++) {
      const a = desde + (i / gajos) * vuelta;
      poner(punto((j / FILAS) * Math.PI, a), a / (Math.PI * 2), 1 - (j / FILAS) * 0.5);
      if (i < gajos && j < FILAS) {
        const n = j * (gajos + 1) + i;
        caras.push(n, n + 1, n + gajos + 1, n + 1, n + gajos + 2, n + gajos + 1);
      }
    }
    // Corona: sépalos que suben y se abren hacia fuera
    const sepalos = Math.round((6 * vuelta) / (Math.PI * 2));
    for (let s = 0; s < sepalos; s++) {
      const a = desde + ((s + 0.5) / sepalos) * vuelta;
      let antes = null;
      for (const [r, y, w, luz] of [[0.17, 0.9, 0.15, 0.6], [0.21, 1.06, 0.15, 0.75], [0.33, 1.22, 0.1, 0.95], [0.52, 1.3, 0.004, 1.2]]) {
        const centro = [Math.cos(a) * r, y, Math.sin(a) * r];
        const [dx, dz] = [-Math.sin(a) * w, Math.cos(a) * w];
        const k = [luz, luz * 0.92, luz * 0.75];
        const fila = [
          poner([centro[0] - dx, y, centro[2] - dz], 0.1 + s * 0.11, 0.97, k),
          poner([centro[0] + Math.cos(a) * 0.02, y + 0.01, centro[2] + Math.sin(a) * 0.02], 0.12 + s * 0.11, 0.96, k),
          poner([centro[0] + dx, y, centro[2] + dz], 0.14 + s * 0.11, 0.97, k),
        ];
        if (antes) for (let q = 0; q < 2; q++) caras.push(antes[q], fila[q], antes[q + 1], antes[q + 1], fila[q], fila[q + 1]);
        antes = fila;
      }
    }
    if (corte) { // cara plana en z = 0
      const uvCorte = ([x, y]) => [0.25 + (x / 1.02) * 0.24, 0.25 + (y / 1.0) * 0.24];
      const centro = poner([0, 0, 0], 0.25, 0.25);
      let antes = null;
      for (let i = 0; i <= 40; i++) {
        const v = (i / 40) * Math.PI * 2;
        const p = punto(v <= Math.PI ? v : Math.PI * 2 - v, v <= Math.PI ? 0 : Math.PI);
        const n = poner([p[0], p[1], 0.001], ...uvCorte(p));
        if (antes !== null) caras.push(centro, antes, n);
        antes = n;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(color, 3));
    g.setIndex(caras);
    g.computeVertexNormals();
    return g;
  }
  mapa.wrapS = THREE.RepeatWrapping;

  // Granos de la mitad abierta, en relieve
  const grano = new THREE.IcosahedronGeometry(0.078, 1);
  const [gp, gn] = [[], []];
  const [m, v, n] = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Vector3()];
  const base = grano.attributes.position;
  for (const [x, y] of sitios) {
    m.makeRotationZ(-Math.atan2(x, y) + azar(-0.3, 0.3)).scale(v.set(0.88, 1.12, 0.8)).setPosition(x * 0.98, y * 0.93, 0.01);
    for (let i = 0; i < base.count; i++) {
      v.fromBufferAttribute(base, i);
      n.copy(v).transformDirection(m);
      v.applyMatrix4(m);
      gp.push(v.x, v.y, v.z);
      gn.push(n.x, n.y, n.z);
    }
  }
  const granos = new THREE.BufferGeometry();
  granos.setAttribute("position", new THREE.Float32BufferAttribute(gp, 3));
  granos.setAttribute("normal", new THREE.Float32BufferAttribute(gn, 3));

  comun = {
    entera: fruta(0, Math.PI * 2, 24, false),
    media: fruta(Math.PI, Math.PI, 12, true), // el corte mira hacia +Z
    granos,
    matFruta: new THREE.MeshStandardMaterial({ map: mapa, vertexColors: true, roughness: 0.45, side: THREE.DoubleSide }),
    matGrano: new THREE.MeshStandardMaterial({ color: "#d00a34", roughness: 0.1, emissive: "#8a0020", emissiveIntensity: 0.45 }),
  };
  return comun;
}

// Una granada suelta, entera o abierta, de radio 1.
export function crearGranada(abierta = false) {
  const P = piezas();
  const g = new THREE.Group();
  g.add(new THREE.Mesh(abierta ? P.media : P.entera, P.matFruta));
  if (abierta) g.add(new THREE.Mesh(P.granos, P.matGrano));
  return g;
}

/* ---------- Avalancha: salen de la máquina, llueven, llenan la pantalla y se van por abajo ---------- */

const CUANTAS = 150;
const MEDIAS = 42; // muchas abiertas, para que se vean los granos y se entienda que son granadas
const CHORRO = 34; // las que escupe la bandeja antes de que empiece a llover
const SEMILLAS = 320; // los granos que saltan cuando una se revienta al caer
export function crearAvalancha({ grupo, camara }) {
  const P = piezas();
  const malla = (g, m, n) => {
    const i = new THREE.InstancedMesh(g, m, n);
    i.instanceMatrix.array.fill(0); // las que aún no han salido, sin tamaño
    i.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    i.castShadow = i.receiveShadow = true;
    i.frustumCulled = false;
    i.visible = false;
    grupo.parent.add(i); // fuera del grupo, para que no gire con el dedo
    return i;
  };
  const enteras = malla(P.entera, P.matFruta, CUANTAS - MEDIAS);
  const medias = malla(P.media, P.matFruta, MEDIAS);
  const granos = malla(P.granos, P.matGrano, MEDIAS);
  // Al chocar, algunas se abren y les saltan los granos: así se ve que son granadas.
  const geoSemilla = new THREE.IcosahedronGeometry(1, 1).scale(0.75, 1, 0.75);
  const sueltas = malla(geoSemilla, P.matGrano, SEMILLAS);
  sueltas.castShadow = false;
  const semillas = [];
  let abiertas = 0;
  let siguiente = 0;
  function reventar(b) {
    b.abierta = true;
    abiertas++;
    ruido.granada();
    for (let k = 0; k < 14; k++) {
      const s = semillas[siguiente] || (semillas[siguiente] = { p: new THREE.Vector3(), v: new THREE.Vector3(), vida: 0, r: 0, giro: 0 });
      siguiente = (siguiente + 1) % SEMILLAS;
      const a = Math.random() * Math.PI * 2;
      const fuerza = 1.2 + Math.random() * 2.2;
      s.p.copy(b.p);
      s.v.set(Math.cos(a) * fuerza * 0.8, 2 + Math.random() * 3, 0.6 + Math.random() * 1.6);
      s.vida = 1.1 + Math.random() * 0.5;
      s.r = b.r * (0.09 + Math.random() * 0.05);
      s.giro = Math.random() * 6;
    }
  }
  function moverSemillas(dt) {
    let n = 0;
    for (const s of semillas) {
      if (!s || s.vida <= 0) continue;
      s.vida -= dt;
      s.v.y -= 11 * dt;
      s.p.addScaledVector(s.v, dt);
      ficha.position.copy(s.p);
      ficha.rotation.set(s.giro + s.vida * 4, s.giro, 0);
      ficha.scale.setScalar(s.r * Math.min(1, s.vida * 4));
      ficha.updateMatrix();
      sueltas.setMatrixAt(n++, ficha.matrix);
    }
    sueltas.count = n;
    sueltas.instanceMatrix.needsUpdate = true;
  }
  const bolas = [];
  let t = -1;
  let abierto = false; // sin suelo
  let caja = null;
  let boca = null;
  let golpeAntes = 0;
  const [eje, q, ficha] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Object3D()];

  // Lo que se ve a la altura de las granadas, para que la lluvia llene justo la pantalla.
  function medir() {
    const z = 1.05;
    const d = camara.position.z - z;
    const alto = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2)) * d;
    const centro = camara.position.y * (1 - d / camara.position.z) + (camara.userData.centro ?? 0) * (d / camara.position.z);
    const ancho = alto * camara.aspect;
    const deMas = camara.userData.deMas ?? 1;
    const r = Math.sqrt((1.75 * 2 * ancho * (2 * alto * deMas)) / (CUANTAS * 0.9 * Math.PI));
    return { ancho, alto, abajo: centro + alto - 2 * alto * deMas, arriba: centro + alto, r, z0: z - r * 1.5, z1: z + r * 1.5 };
  }
  function soltar(i) {
    const r = caja.r * lerp(0.86, 1.14, Math.random());
    const b = { r, p: new THREE.Vector3(), a: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion().random(), toco: false };
    if (i < CHORRO) {
      b.p.copy(boca);
      b.p.x += (Math.random() - 0.5) * 0.5;
      b.v.set((Math.random() - 0.5) * 4, 2.6 + Math.random() * 3, 2.4 + Math.random() * 1.6);
      b.nace = 0;
    } else {
      b.p.set((Math.random() * 2 - 1) * (caja.ancho - r), caja.arriba + r + Math.random() * 0.8, lerp(caja.z0 + r, caja.z1 - r, Math.random()));
      b.v.set((Math.random() - 0.5) * 0.8, -2.2, 0);
      b.nace = 1;
    }
    bolas.push(b);
  }

  function mover(dt) {
    const paso = dt / 2;
    for (let s = 0; s < 2; s++) {
      for (const b of bolas) {
        b.a.copy(b.p);
        b.v.y -= 11 * paso;
        b.p.addScaledVector(b.v, paso);
      }
      for (let it = 0; it < 2; it++) {
        for (let i = 0; i < bolas.length; i++) {
          const A = bolas[i];
          for (let j = i + 1; j < bolas.length; j++) {
            const B = bolas[j];
            const dy = B.p.y - A.p.y;
            const R = (A.r + B.r) * 0.97;
            if (dy > R || dy < -R) continue;
            const dx = B.p.x - A.p.x;
            const dz = B.p.z - A.p.z;
            const d2 = dx * dx + dy * dy + dz * dz;
            if (d2 >= R * R || d2 < 1e-9) continue;
            const d = Math.sqrt(d2);
            const k = ((R - d) / d) * 0.5;
            A.p.x -= dx * k; A.p.y -= dy * k; A.p.z -= dz * k;
            B.p.x += dx * k; B.p.y += dy * k; B.p.z += dz * k;
          }
        }
        for (const b of bolas) {
          b.p.x = clamp(b.p.x, -caja.ancho + b.r, caja.ancho - b.r);
          if (b.p.z > caja.z0 + b.r || b.nace === 1) b.p.z = clamp(b.p.z, caja.z0 + b.r, caja.z1 - b.r);
          if (!abierto && b.p.y < caja.abajo + b.r) {
            b.p.y = caja.abajo + b.r;
            if (!b.toco) {
              b.toco = true;
              b.v.y = Math.abs(b.v.y) * 0.45; // un bote
              // Una de cada tres se revienta al caer (las del chorro, casi todas)
              if (abiertas < MEDIAS && (b.nace === 0 ? Math.random() < 0.6 : Math.random() < 0.33)) reventar(b);
              const ahora = performance.now();
              if (ahora - golpeAntes > 55) { golpeAntes = ahora; ruido.granada(); }
            }
          }
        }
      }
      for (const b of bolas) {
        b.v.copy(b.p).sub(b.a).divideScalar(paso).clampLength(0, 9);
        if (b.toco) b.v.multiplyScalar(0.985);
        // Rueda según avanza
        eje.set(b.v.z, 0, -b.v.x);
        const giro = eje.length();
        if (giro > 0.15) b.q.premultiply(q.setFromAxisAngle(eje.divideScalar(giro), (giro / b.r) * paso));
      }
    }
  }

  return {
    empezar(salida) {
      t = 0;
      boca = salida;
    },
    segundos: () => t,
    llena: () => t > 4.9,
    vaciar() { abierto = true; },
    vacia: () => abierto && bolas.every((b) => b.p.y < caja.abajo - b.r * 2),
    quitar() { enteras.visible = medias.visible = granos.visible = sueltas.visible = false; t = -1; bolas.length = 0; semillas.length = 0; abiertas = 0; },
    pintar(dt) {
      if (t < 0) return;
      t += dt;
      if (t < 0.55) return;
      caja = medir();
      enteras.visible = medias.visible = granos.visible = sueltas.visible = true;
      const tocan = t < 1.5 ? ((t - 0.55) / 0.95) * CHORRO : CHORRO + ((t - 1.5) / 2.3) * (CUANTAS - CHORRO);
      while (bolas.length < Math.min(CUANTAS, tocan)) soltar(bolas.length);
      mover(dt);
      moverSemillas(dt);
      let [e, m] = [0, 0];
      bolas.forEach((b, i) => {
        ficha.position.copy(b.p);
        ficha.quaternion.copy(b.q);
        ficha.scale.setScalar(b.r * 0.93);
        const abierta = b.abierta && m < MEDIAS;
        if (abierta) { // la cara abierta, siempre hacia quien mira
          ficha.rotation.set(Math.sin(i) * 0.5, Math.cos(i * 2) * 0.5, i + b.p.x * 2);
          ficha.translateZ(-b.r * 0.35);
        }
        ficha.updateMatrix();
        if (abierta) { medias.setMatrixAt(m, ficha.matrix); granos.setMatrixAt(m++, ficha.matrix); } else if (e < enteras.instanceMatrix.count) enteras.setMatrixAt(e++, ficha.matrix);
      });
      enteras.count = e;
      medias.count = granos.count = m;
      for (const k of [enteras, medias, granos]) k.instanceMatrix.needsUpdate = true;
    },
  };
}
