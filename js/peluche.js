// Formas suaves de una pieza (se describen con distancias y se funden entre sí) y pelo de peluche por capas.
import * as THREE from "three";
import { seguirCalidad } from "./escena3d.js";

/* ---------- Formas: cada una devuelve la distancia a su superficie (negativa por dentro) ---------- */

export const elipsoide = (p, x, y, z, a, b, c) => {
  const [dx, dy, dz] = [p.x - x, p.y - y, p.z - z];
  const k0 = Math.hypot(dx / a, dy / b, dz / c);
  return k0 < 1e-6 ? -Math.min(a, b, c) : (k0 * (k0 - 1)) / Math.hypot(dx / (a * a), dy / (b * b), dz / (c * c));
};
// De un punto a otro, con un grosor en cada extremo.
export const palo = (p, a, b, ra, rb, aplastado = 1) => {
  const v = [b[0] - a[0], b[1] - a[1], (b[2] - a[2]) * aplastado];
  const w = [p.x - a[0], p.y - a[1], (p.z - a[2]) * aplastado];
  const t = THREE.MathUtils.clamp((v[0] * w[0] + v[1] * w[1] + v[2] * w[2]) / (v[0] ** 2 + v[1] ** 2 + v[2] ** 2), 0, 1);
  return (Math.hypot(w[0] - v[0] * t, w[1] - v[1] * t, w[2] - v[2] * t) - (ra + (rb - ra) * t)) / Math.sqrt(aplastado);
};
export const fundir = (k, ...d) => d.reduce((a, b) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - (h * h * k) / 4;
});

// Malla de la superficie donde distancia(p) = 0. pintar(p, n) devuelve { color, largo } (largo del pelo) en cada punto.
export function moldear(distancia, min, max, paso, pintar) {
  const n = [0, 1, 2].map((e) => Math.ceil((max[e] - min[e]) / paso) + 1);
  const salto = [1, n[0], n[0] * n[1]];
  const valor = new Float32Array(n[0] * n[1] * n[2]);
  const p = new THREE.Vector3();
  let q = 0;
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) {
    valor[q++] = distancia(p.set(min[0] + i * paso, min[1] + j * paso, min[2] + k * paso));
  }

  const puntos = [];
  const normales = [];
  const colores = [];
  const largos = [];
  const numero = new Int32Array(valor.length).fill(-1);
  const normal = new THREE.Vector3();
  const e = 0.004;
  const pendiente = (eje) => {
    p[eje] += e;
    const mas = distancia(p);
    p[eje] -= 2 * e;
    const menos = distancia(p);
    p[eje] += e;
    return mas - menos;
  };
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    const c = i + j * salto[1] + k * salto[2];
    const esquina = (a) => valor[c + (a & 1) + ((a >> 1) & 1) * salto[1] + (a >> 2) * salto[2]];
    const suma = [0, 0, 0];
    let cortes = 0;
    for (let a = 0; a < 8; a++) for (let eje = 0; eje < 3; eje++) {
      if (a & (1 << eje)) continue;
      const va = esquina(a);
      const vb = esquina(a | (1 << eje));
      if (va < 0 === vb < 0) continue;
      for (let x = 0; x < 3; x++) suma[x] += ((a >> x) & 1) + (x === eje ? va / (va - vb) : 0);
      cortes++;
    }
    if (!cortes) continue;
    p.set(min[0] + (i + suma[0] / cortes) * paso, min[1] + (j + suma[1] / cortes) * paso, min[2] + (k + suma[2] / cortes) * paso);
    normal.set(pendiente("x"), pendiente("y"), pendiente("z")).normalize();
    numero[c] = puntos.length / 3;
    puntos.push(p.x, p.y, p.z);
    normales.push(normal.x, normal.y, normal.z);
    const { color, largo } = pintar(p, normal);
    colores.push(color.r, color.g, color.b);
    largos.push(largo);
  }
  const caras = [];
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const c = i + j * salto[1] + k * salto[2];
    for (let eje = 0; eje < 3; eje++) {
      const dentro = valor[c] < 0;
      if (dentro === valor[c + salto[eje]] < 0) continue;
      const [u, v] = [salto[(eje + 1) % 3], salto[(eje + 2) % 3]];
      const [a, b, d, f] = [c - u - v, c - v, c, c - u].map((x) => numero[x]);
      caras.push(...(dentro ? [a, b, d, a, d, f] : [a, d, b, a, f, d]));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(puntos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(normales, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colores, 3));
  g.setAttribute("largo", new THREE.Float32BufferAttribute(largos, 1));
  g.setIndex(caras);
  return g;
}

/* ---------- Pelo: la misma piel repetida en capas cada vez más altas, recortadas en mechones ---------- */

// Corazoncito plano de 1 de ancho, centrado: para los ojitos de amor.
export function corazon() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.42);
  s.bezierCurveTo(-0.12, -0.28, -0.5, -0.08, -0.5, 0.15);
  s.bezierCurveTo(-0.5, 0.36, -0.3, 0.46, -0.16, 0.44);
  s.bezierCurveTo(-0.07, 0.43, -0.02, 0.37, 0, 0.3);
  s.bezierCurveTo(0.02, 0.37, 0.07, 0.43, 0.16, 0.44);
  s.bezierCurveTo(0.3, 0.46, 0.5, 0.36, 0.5, 0.15);
  s.bezierCurveTo(0.5, -0.08, 0.12, -0.28, 0, -0.42);
  return new THREE.ShapeGeometry(s, 10);
}

export const relleno = { value: 0.52 }; // luz que llega de todas partes
function materialPelo(densidad, raiz, cuantas) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { relleno, cuantas });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float orden; uniform float cuantas; attribute float largo; attribute vec3 pelo; varying float vCapa; varying vec3 vPelo;")
      .replace("#include <begin_vertex>", "float capa = orden / cuantas; vec3 transformed = position + largo * (capa * normal + capa * capa * vec3(0.0, -0.45, 0.0)); vCapa = capa; vPelo = pelo;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform float relleno; varying float vCapa; varying vec3 vPelo;
        vec3 azar3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        vec3 sitio = vPelo * ${densidad.toFixed(1)} + 200.0 + 0.45 * sin(vPelo.zxy * ${(densidad * 0.83).toFixed(1)});
        vec3 suerte = azar3(floor(sitio));
        float alto = 0.45 + 0.55 * suerte.x;
        if (vCapa > 0.0 && length(fract(sitio) - 0.5 - 0.3 * (suerte - 0.5)) > 0.72 * (1.0 - vCapa / alto)) discard;
        diffuseColor.rgb *= mix(${raiz.toFixed(2)}, 1.08, vCapa) * (0.93 + 0.14 * suerte.y);`)
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += diffuseColor.rgb * relleno * mix(vec3(0.94, 0.86, 0.88), vec3(0.96, 1.0, 1.06), normalize(vNormal).y * 0.5 + 0.5);");
  };
  m.customProgramCacheKey = () => `pelo${densidad}/${raiz}`;
  return m;
}
export function ponerPelo(g, { capas = 11, densidad = 80, raiz = 0.62 } = {}) {
  if (!g.attributes.pelo) g.setAttribute("pelo", g.attributes.position.clone());
  const capasG = new THREE.InstancedBufferGeometry();
  for (const a in g.attributes) capasG.setAttribute(a, g.attributes[a]);
  capasG.setIndex(g.index);
  capasG.setAttribute("orden", new THREE.InstancedBufferAttribute(Float32Array.from({ length: capas }, (_, i) => i), 1));
  const cuantas = { value: capas };
  seguirCalidad(({ pelo: k }) => { capasG.instanceCount = cuantas.value = Math.max(5, Math.round(capas * k)); });
  const pelo = new THREE.Mesh(capasG, materialPelo(densidad, raiz, cuantas));
  pelo.frustumCulled = false;
  pelo.receiveShadow = true;
  // La sombra la hace solo la piel: pintar todas las capas otra vez sería caro.
  const piel = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  piel.castShadow = true;
  piel.frustumCulled = false;
  const grupo = new THREE.Group();
  grupo.add(piel, pelo);
  return grupo;
}
