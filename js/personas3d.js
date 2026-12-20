import * as THREE from "three";
import { elipsoide, fundir, moldear, palo, ponerPelo } from "./peluche.js?v=d6b4c95a25";

const { clamp, damp, smoothstep, lerp } = THREE.MathUtils;
const CALLE = {
  clara: { cuerpo: { color: "#1d2846", costura: "#121a30", abrigo: true }, mangas: { color: "#1d2846", costura: "#121a30", acolchada: true }, pantalon: "#4b6690" },
  morena: { cuerpo: { color: "#17171a", costura: "#08080a", abrigo: false, logo: true }, mangas: { color: "#8f8d94", costura: "#6f6d74", acolchada: false }, pantalon: "#222228", gorro: "#cbbfab" },
  vecina: { cuerpo: { color: "#b8323a", costura: "#7e1f26", abrigo: true }, mangas: { color: "#b8323a", costura: "#7e1f26", acolchada: true }, pantalon: "#3a3340", gorro: "#f2efe6" },
  chico: { cuerpo: { color: "#3b6e8f", costura: "#244a62", abrigo: true }, mangas: { color: "#3b6e8f", costura: "#244a62", acolchada: true }, pantalon: "#2c3145", gorro: "#e8c547" },
};
const ASPECTO = {
  morena: { piel: "#d9986c", rubor: "#d9694f", pelo: "#18161c", reflejo: "#4a4450", iris: ["#8a5a35", "#3b2115"], ceja: "#2a1a15", labio: "#b8564f", pijama: "#d42a3c", aro: true, raya: 0.03 },
  clara: { piel: "#f5c8ac", rubor: "#f08a80", pelo: "#18161c", reflejo: "#4a4450", iris: ["#a9b777", "#57683f"], ceja: "#241c1e", labio: "#cf6a6c", pijama: "#1f7a4d", aro: false, raya: -0.01 },
  vecina: { piel: "#f2c9a8", rubor: "#ee8f7c", pelo: "#7a4a2c", reflejo: "#b07a50", iris: ["#6f8fb0", "#34506b"], ceja: "#5a3520", labio: "#c95c5e", pijama: "#b8323a", aro: false, raya: 0.02 },
  chico: { piel: "#c98f68", rubor: "#c26a50", pelo: "#231a17", reflejo: "#4d3d36", iris: ["#6a4a30", "#2e1c10"], ceja: "#1e1512", labio: "#a85a4e", pijama: "#3b6e8f", aro: false, raya: 0.06, corto: true },
};
const CARAS = {
  normal: { arriba: 0.14, abajo: 0, ceja: 0, pena: 0.02, ojos: 1 },
  sorpresa: { arriba: -0.04, abajo: 0, ceja: 0.055, pena: -0.06, ojos: 1.15 },
  ilusion: { arriba: 0.04, abajo: 0, ceja: 0.022, pena: 0.06 },
  cansada: { arriba: 0.3, abajo: 0.03, ceja: 0.012, pena: 0.3 },
  pillo: { arriba: 0.24, abajo: 0.2, ceja: 0.01, pena: -0.1 },
  timida: { arriba: 0.2, abajo: 0.08, ceja: 0.018, pena: 0.16 },
};

const CARA = 0.33;
const CUELLO = 0.4;
const craneo = (p) => {
  const q = { x: Math.abs(p.x), y: p.y - CARA, z: p.z };
  return fundir(0.08,
    elipsoide(q, 0, 0.03, 0, 0.325, 0.3, 0.285),
    elipsoide(q, 0.13, -0.11, 0.09, 0.15, 0.12, 0.15),
    elipsoide(q, 0, -0.2, 0.1, 0.1, 0.07, 0.1));
};
function frente(x, y) {
  const p = { x, y: y + CARA, z: 0.7 };
  for (let i = 0; i < 40; i++) p.z -= craneo(p) * 0.8;
  return p.z;
}
const OJO = { x: 0.142, y: -0.03, r: 0.088 };

export const brilloPelo = { value: 0 };
export function crearPersona(nombre, { articulada = false, ligera = false } = {}) {
  const P = ASPECTO[nombre];
  const color = new THREE.Color();
  const C = Object.fromEntries(["piel", "rubor", "pelo", "reflejo", "pijama"].map((k) => [k, new THREE.Color(P[k])]));
  const crema = new THREE.Color("#fff6e8");
  const mat = (c, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...extra });
  const poner = (g, m, padre, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = true;
    padre.add(o);
    return o;
  };
  const raiz = new THREE.Group();
  const matPiel = mat(P.piel, { roughness: 0.62 });


  const lunares = (p) => {
    const u = Math.atan2(p.x, p.z) * 1.9;
    const v = p.y * 11;
    const f = Math.floor(v);
    const du = u + (f & 1) * 0.5 - Math.floor(u + (f & 1) * 0.5) - 0.5;
    return 1 - smoothstep(Math.hypot(du * 1.5, v - f - 0.5), 0.17, 0.27);
  };
  const tela = (borde) => (p) => ({ color: color.copy(C.pijama).lerp(crema, Math.max(lunares(p), borde(p))), largo: 0.02 + 0.012 * borde(p) });
  const pelito = { capas: ligera ? 5 : 7, densidad: 105, raiz: 0.72 };
  const torso = (p) => fundir(0.07, elipsoide(p, 0, 0.22, 0, 0.165, 0.22, 0.14), elipsoide(p, 0, 0.07, 0, 0.2, 0.13, 0.17));
  const tronco = ponerPelo(moldear(torso,
    [-0.26, -0.1, -0.22], [0.26, 0.48, 0.22], ligera ? 0.034 : 0.026, tela((p) => smoothstep(p.y, 0.36, 0.385))), pelito);
  raiz.add(tronco);
  const pijama = [tronco];
  const piezas = [];
  for (const [y, z] of [[0.1, 0.19], [0.2, 0.17], [0.3, 0.146]]) pijama.push(poner(new THREE.SphereGeometry(0.017, 14, 10), mat("#ffd36b", { roughness: 0.3 }), raiz, 0, y, z));

  const miembro = (largo, r0, r1) => moldear((p) => palo(p, [0, 0, 0], [0, -largo, 0], r0, r1), [-0.13, -largo - 0.13, -0.13], [0.13, 0.13, 0.13], ligera ? 0.032 : 0.024, tela((p) => smoothstep(-p.y, largo - 0.035, largo - 0.01)));
  const gBrazo = miembro(0.2, 0.066, 0.06);
  const gPierna = articulada ? null : miembro(0.21, 0.088, 0.075);
  const gMuslo = articulada ? miembro(0.12, 0.088, 0.078) : null;
  const gPantorrilla = articulada ? miembro(0.09, 0.078, 0.075) : null;
  const matCalcetin = mat("#fff6e8", { roughness: 0.9 });
  const matRaya = mat(nombre === "morena" ? "#1f7a4d" : "#d42a3c", { roughness: 0.9 });
  const brazos = [];
  const piernas = [];
  const rodillas = [];
  const manos = [];
  for (const l of [-1, 1]) {
    const b = new THREE.Group();
    b.position.set(l * 0.155, 0.32, 0);
    const pb = ponerPelo(gBrazo, pelito);
    b.add(pb);
    pijama.push(pb);
    piezas.push({ grupo: b, largo: 0.2, r0: 0.066, r1: 0.06, brazo: true });
    poner(new THREE.SphereGeometry(0.056, 20, 14).scale(1, 1.1, 0.9), matPiel, b, 0, -0.275, 0);
    poner(new THREE.SphereGeometry(0.022, 12, 10).scale(1, 1.5, 1), matPiel, b, -l * 0.045, -0.262, 0.026);
    raiz.add(b);
    brazos.push(b);
    const mano = new THREE.Object3D();
    mano.position.set(0, -0.275, 0.015);
    b.add(mano);
    manos.push(mano);
    const p = new THREE.Group();
    p.position.set(l * 0.1, 0.03, 0.01);
    let bajo = p;
    if (articulada) {
      const pm = ponerPelo(gMuslo, pelito);
      p.add(pm);
      bajo = new THREE.Group();
      bajo.position.y = -0.12;
      const pp = ponerPelo(gPantorrilla, pelito);
      bajo.add(pp);
      pijama.push(pm, pp);
      piezas.push({ grupo: p, largo: 0.12, r0: 0.088, r1: 0.078 }, { grupo: bajo, largo: 0.09, r0: 0.078, r1: 0.075, pie: -0.17 });
      p.add(bajo);
      rodillas.push(bajo);
    } else {
      const pp = ponerPelo(gPierna, pelito);
      p.add(pp);
      pijama.push(pp);
      piezas.push({ grupo: p, largo: 0.21, r0: 0.088, r1: 0.075, pie: -0.29 });
    }
    pijama.push(poner(new THREE.SphereGeometry(0.078, 22, 16).scale(0.95, 0.85, 1.45), matCalcetin, bajo, 0, articulada ? -0.17 : -0.29, 0.04));
    pijama.push(poner(new THREE.TorusGeometry(0.066, 0.014, 8, 24).rotateX(Math.PI / 2), matRaya, bajo, 0, articulada ? -0.125 : -0.245, 0));
    raiz.add(p);
    piernas.push(p);
  }


  const cuello = new THREE.Group();
  cuello.position.y = CUELLO;
  raiz.add(cuello);
  const gCara = moldear(craneo, [-0.38, -0.02, -0.34], [0.38, 0.72, 0.36], ligera ? 0.032 : 0.026, (p) => {
    const rubor = Math.exp(-(((Math.abs(p.x) - 0.2) / 0.07) ** 2) - (((p.y - CARA + 0.12) / 0.05) ** 2)) * smoothstep(p.z, 0, 0.12);
    return { color: color.copy(C.piel).lerp(C.rubor, rubor * 0.6), largo: 0 };
  });
  poner(gCara, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), cuello).receiveShadow = true;
  poner(new THREE.CylinderGeometry(0.07, 0.085, 0.12, 20), matPiel, cuello, 0, 0.03, 0);
  const ruborExtra = articulada ? mat(P.rubor, { transparent: true, opacity: 0, depthWrite: false }) : null;
  if (ruborExtra) for (const l of [-1, 1]) {
    poner(new THREE.SphereGeometry(0.058, 16, 10).scale(1, 0.6, 0.13), ruborExtra, cuello, l * 0.2, CARA - 0.12, frente(0.2, -0.12) + 0.007).rotation.y = l * 0.4;
  }

  const melena = (p) => {
    const q = { x: p.x, y: p.y - CARA, z: p.z };
    const a = { x: Math.abs(p.x), y: q.y, z: p.z };
    const casco = elipsoide(q, 0, 0.045, -0.02, 0.352, 0.332, 0.325);
    const arco = Math.max(elipsoide(q, 0.075 + P.raya, -0.13, 0.34, 0.335, 0.385, 0.31), elipsoide(q, -0.075 + P.raya, -0.13, 0.34, 0.335, 0.385, 0.31));
    const atras = palo({ x: q.x * 0.36, y: q.y, z: q.z }, [0, -0.05, -0.2], [0, -0.66, -0.255], 0.1, 0.058);
    const mechon = palo(a, [0.3, 0.02, 0.05], [0.165, -0.5, 0.16], 0.056, 0.026, 1.2);
    const lado = palo(a, [0.28, 0, -0.08], [0.2, -0.46, -0.15], 0.076, 0.04);
    if (P.corto) return fundir(0.05, -fundir(0.035, -casco, arco), palo(q, [0, -0.02, -0.18], [0, -0.2, -0.2], 0.13, 0.11));
    return fundir(0.05, -fundir(0.035, -casco, arco), atras, mechon, lado);
  };
  const gPelo = moldear(melena, [-0.44, -0.56, -0.42], [0.44, 0.76, 0.4], ligera ? 0.032 : 0.025, (p) => {
    const a = Math.atan2(p.x, p.z + 0.02);
    const hebra = 0.5 + 0.5 * Math.sin(a * 27 + Math.sin(a * 11) * 2);
    const brillo = Math.exp(-(((p.y - CARA - 0.2 + 0.02 * Math.sin(a * 23)) / 0.045) ** 2));
    return { color: color.copy(C.pelo).lerp(C.reflejo, clamp(hebra * hebra * 0.5 + brillo * 0.7, 0, 1)), largo: 0 };
  });
  const matPelo = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, envMapIntensity: 0.9 });
  matPelo.onBeforeCompile = (sh) => {
    sh.uniforms.brilloPelo = brilloPelo;
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float brilloPelo;")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nif (brilloPelo > 0.0) { float b = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0); totalEmissiveRadiance += brilloPelo * (vec3(1.0, 0.62, 0.3) * pow(b, 5.0) * 1.2 + diffuseColor.rgb * 0.9); }");
  };
  matPelo.customProgramCacheKey = () => "peloPersona";
  poner(gPelo, matPelo, cuello).receiveShadow = true;

  const c = Object.assign(document.createElement("canvas"), { width: 256, height: 256 }).getContext("2d");
  c.fillStyle = "#fffdf9";
  c.fillRect(0, 0, 256, 256);
  const d = c.createRadialGradient(128, 168, 10, 128, 128, 92);
  d.addColorStop(0, P.iris[0]);
  d.addColorStop(1, P.iris[1]);
  c.fillStyle = d;
  c.beginPath(); c.ellipse(128, 130, 84, 92, 0, 0, 7); c.fill();
  c.strokeStyle = "#1a1210";
  c.lineWidth = 9;
  c.stroke();
  c.fillStyle = "#120c0c";
  c.beginPath(); c.ellipse(128, 126, 45, 53, 0, 0, 7); c.fill();
  const iris = new THREE.CanvasTexture(c.canvas);
  iris.colorSpace = THREE.SRGBColorSpace;
  const bola = new THREE.SphereGeometry(OJO.r, 30, 22);
  {
    const { position: q, uv } = bola.attributes;
    for (let i = 0; i < q.count; i++) uv.setXY(i, 0.5 + (q.getX(i) / OJO.r) * 0.48, 0.5 + (q.getY(i) / OJO.r) * 0.48);
  }
  const matOjo = mat("#ffffff", { map: iris, roughness: 0.12, envMapIntensity: 0.4, emissive: "#ffffff", emissiveMap: iris, emissiveIntensity: 0.22 });
  const matBrillo = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  const matParpado = mat(P.piel, { roughness: 0.62, side: THREE.DoubleSide });
  const matPestana = mat("#17100f", { roughness: 0.6 });
  const R = OJO.r * 1.07;
  const cascaras = [new THREE.SphereGeometry(R, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.SphereGeometry(R, 24, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)];
  const yCeja = 0.098;
  const sinSombra = (o) => { o.castShadow = false; return o; };
  const ojos = [-1, 1].map((l) => {
    const cuenca = new THREE.Group();
    cuenca.position.set(l * OJO.x, CARA + OJO.y, frente(OJO.x, OJO.y) - 0.018);
    cuenca.rotation.y = l * 0.34;
    cuello.add(cuenca);
    const abierto = new THREE.Group();
    abierto.scale.set(0.86, 1.04, 0.42);
    cuenca.add(abierto);
    sinSombra(poner(bola, matOjo, abierto));
    const parpados = cascaras.map((g, i) => {
      const p = sinSombra(poner(g, matParpado, abierto));
      if (i) return p;
      sinSombra(poner(new THREE.TorusGeometry(R, 0.0095, 6, 36).rotateX(Math.PI / 2), matPestana, p));
      sinSombra(poner(new THREE.ConeGeometry(0.011, 0.05, 8).rotateZ(-l * 1.1), matPestana, p, l * (R + 0.008), 0.012, 0.03));
      return p;
    });
    const brillos = [[-0.024, 0.036, 0.021], [0.026, -0.034, 0.01]].map(([x, y, r]) => sinSombra(poner(new THREE.SphereGeometry(r, 14, 10).scale(1, 1, 0.15), matBrillo, cuenca, x, y, 0.034)));
    const cerrado = sinSombra(poner(new THREE.TorusGeometry(0.056, 0.0105, 10, 24, Math.PI), matPestana, cuenca, 0, -0.02, 0.03));
    cerrado.visible = false;
    const arco = new THREE.CatmullRomCurve3([[-0.066, -0.012], [-0.02, 0.012], [0.03, 0.013], [0.072, -0.014]].map(([x, y]) => new THREE.Vector3(x * l, y, -Math.abs(x) * 0.28)));
    const gCeja = new THREE.TubeGeometry(arco, 20, 0.0135, 8);
    const q = gCeja.attributes.position;
    const eje = new THREE.Vector3();
    for (let i = 0; i < q.count; i++) {
      const u = Math.floor(i / 9) / 20;
      arco.getPointAt(u, eje);
      const k = lerp(1, 0.35, u * u);
      q.setXYZ(i, eje.x + (q.getX(i) - eje.x) * k, eje.y + (q.getY(i) - eje.y) * k, eje.z + (q.getZ(i) - eje.z) * k * 0.6);
    }
    const ceja = sinSombra(poner(gCeja, mat(P.ceja, { roughness: 0.8 }), cuello, l * OJO.x, CARA + yCeja, frente(OJO.x, yCeja) + 0.004));
    ceja.rotation.set(0, l * 0.3, 0, "YXZ");
    return { abierto, cerrado, parpados, brillos, ceja, l };
  });

  const zNariz = frente(0, -0.095);
  poner(new THREE.SphereGeometry(0.03, 20, 14).scale(1, 0.8, 0.8), matPiel, cuello, 0, CARA - 0.095, zNariz + 0.008);
  if (P.aro) poner(new THREE.TorusGeometry(0.0125, 0.0032, 8, 20), mat("#f2f4f8", { metalness: 1, roughness: 0.15, emissive: "#8a8f9a", emissiveIntensity: 0.4 }), cuello, 0.029, CARA - 0.105, zNariz + 0.02).rotation.y = 0.9;
  const zBoca = frente(0, -0.165);
  const sonrisa = poner(new THREE.TorusGeometry(0.042, 0.0068, 8, 24, Math.PI * 0.8).rotateZ(Math.PI * 1.1), mat(P.labio), cuello, 0, CARA - 0.132, zBoca + 0.006);
  const boca = new THREE.Group();
  boca.position.set(0, CARA - 0.15, zBoca - 0.004);
  cuello.add(boca);
  const hondo = poner(new THREE.SphereGeometry(0.044, 22, 16).scale(1, 1, 0.4).translate(0, -0.024, 0), mat("#7c1f2c"), boca);
  poner(new THREE.SphereGeometry(0.026, 16, 10).scale(1, 0.6, 0.4), mat("#ff8f9c"), hondo, 0, -0.05, 0.01);
  poner(new THREE.SphereGeometry(0.032, 16, 10).scale(1, 0.3, 0.35), mat("#fffdf8"), hondo, 0, 0.009, 0.009);

  const meta = new THREE.Vector3();
  const mira = { x: 0, y: 0 };
  const gesto = { ...CARAS.normal };
  let parpadeo = nombre === "clara" ? 1.4 : 2.3;
  let abre = 0;
  const haciaMano = new THREE.Vector3();
  const abajoBrazo = new THREE.Vector3(0, -1, 0);
  const giroBrazo = new THREE.Quaternion();

  let calle = null;
  function hacerCalle() {
    const R = CALLE[nombre];
    const ropa = [];
    const malla = (g, m, padre) => { const o = poner(g, m, padre); o.receiveShadow = true; ropa.push(o); return o; };
    const lisa = (rugosa) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rugosa });
    const base = new THREE.Color();
    const oscuro = new THREE.Color();
    const banda = (y, alto) => Math.abs(Math.sin((Math.PI * y) / alto));
    const tinte = (claro, costura, k) => color.copy(base.set(claro)).lerp(oscuro.set(costura), k);

    const C0 = R.cuerpo;
    const alto = C0.abrigo ? 0.075 : 0.085;
    const cuerpo = (p) => {
      let d = torso(p) - (C0.abrigo ? 0.034 : 0.03) - 0.012 * Math.sqrt(banda(p.y + 0.02, alto));
      d = fundir(0.05, d, palo(p, [0, 0.36, 0], [0, 0.455, 0], 0.105, 0.098));
      if (C0.abrigo) d = fundir(0.06, d, palo(p, [0, 0.02, 0], [0, -0.08, 0], 0.225, 0.235));
      return Math.max(d, (C0.abrigo ? -0.1 : -0.05) - p.y);
    };
    malla(moldear(cuerpo, [-0.33, -0.14, -0.3], [0.33, 0.5, 0.3], 0.018, (p) => {
      const costura = 1 - smoothstep(banda(p.y + 0.02, alto), 0, 0.35);
      const cremallera = p.z > 0 && Math.abs(p.x) < 0.008 ? 0.7 : 0;
      return { color: tinte(C0.color, C0.costura, Math.max(costura * 0.8, cremallera)), largo: 0 };
    }), lisa(0.38), raiz);
    if (C0.logo) {
      const c = Object.assign(document.createElement("canvas"), { width: 128, height: 64 }).getContext("2d");
      c.fillStyle = "#f4f4f4";
      c.fillRect(6, 6, 44, 44);
      c.strokeStyle = C0.color;
      c.lineWidth = 5;
      for (const r of [14, 26, 38]) { c.beginPath(); c.arc(6, 50, r, -Math.PI / 2, 0); c.stroke(); }
      c.fillStyle = "#f4f4f4";
      for (const [y, w] of [[10, 64], [25, 52], [40, 60]]) c.fillRect(58, y, w, 8);
      const tex = new THREE.CanvasTexture(c.canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      const q = { x: 0.085, y: 0.32, z: 0.4 };
      for (let i = 0; i < 40; i++) q.z -= cuerpo(q) * 0.8;
      const logo = malla(new THREE.PlaneGeometry(0.07, 0.035), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.6 }), raiz);
      logo.position.set(q.x, q.y, q.z + 0.004);
      logo.rotation.y = 0.4;
      logo.castShadow = false;
    }

    const M = R.mangas;
    for (const { grupo, largo, r0, r1, brazo, pie } of piezas) {
      if (brazo) {
        const hueco = M.acolchada ? 0.03 : 0.016;
        const fin = largo + 0.025;
        malla(moldear((p) => palo(p, [0, 0.02, 0], [0, -fin, 0], r0 + hueco, r1 + hueco * 0.8) - (M.acolchada ? 0.01 * Math.sqrt(banda(p.y, 0.07)) : 0),
          [-0.15, -fin - 0.15, -0.15], [0.15, 0.15, 0.15], 0.016, (p) => {
            const k = M.acolchada
              ? 1 - smoothstep(banda(p.y, 0.07), 0, 0.35)
              : smoothstep(-p.y, fin - 0.035, fin - 0.025) * (0.5 + 0.5 * Math.sin(Math.atan2(p.x, p.z) * 14));
            return { color: tinte(M.color, M.costura, k * 0.8), largo: 0 };
          }), lisa(M.acolchada ? 0.38 : 0.92), grupo);
        continue;
      }
      const fin = pie === undefined ? largo + 0.01 : largo + 0.03;
      malla(moldear((p) => palo(p, [0, 0.01, 0], [0, -fin, 0], r0 + 0.012, r1 + 0.016),
        [-0.15, -fin - 0.15, -0.15], [0.15, 0.15, 0.15], 0.018, () => ({ color: color.set(R.pantalon), largo: 0 })), lisa(0.85), grupo);
      if (pie !== undefined) {
        const zapa = malla(new THREE.SphereGeometry(0.08, 22, 16).scale(0.95, 0.8, 1.45), new THREE.MeshStandardMaterial({ color: "#f3f1ec", roughness: 0.55 }), grupo);
        zapa.position.set(0, pie + 0.005, 0.04);
        const suela = malla(new THREE.CylinderGeometry(0.075, 0.075, 0.022, 24).scale(1, 1, 1.5), new THREE.MeshStandardMaterial({ color: "#c9c3b8", roughness: 0.8 }), grupo);
        suela.position.set(0, pie - 0.045, 0.045);
      }
    }

    if (R.gorro) {
      const corte = (p) => CARA + 0.15 + 0.22 * p.z;
      const gorro = (p) => {
        const q = { x: p.x, y: p.y - CARA, z: p.z };
        const copa = Math.max(fundir(0.08, elipsoide(q, 0, 0.05, -0.025, 0.372, 0.36, 0.347), elipsoide(q, 0, 0.3, -0.05, 0.2, 0.13, 0.2)), corte(p) - p.y);
        const vuelta = Math.max(elipsoide(q, 0, 0.045, -0.02, 0.392, 0.38, 0.367), corte(p) - p.y - 0.012, p.y - corte(p) - 0.085);
        return Math.min(copa, vuelta);
      };
      malla(moldear(gorro, [-0.45, CARA - 0.3, -0.45], [0.45, CARA + 0.5, 0.45], 0.016, (p) => {
        const canale = 0.5 + 0.5 * Math.sin(Math.atan2(p.x, p.z) * (p.y - corte(p) < 0.08 ? 30 : 22));
        return { color: tinte(R.gorro, "#7d7262", canale * 0.35), largo: 0 };
      }), lisa(0.95), cuello);
    }
    return ropa;
  }
  function vestir(modo) {
    const deCalle = modo === "calle";
    if (deCalle && !calle) calle = hacerCalle();
    for (const o of pijama) o.visible = !deCalle;
    for (const o of calle || []) o.visible = deCalle;
  }

  return {
    raiz,
    manos,
    vestir,
    pintar(dt, t, { objetivo, habla = 0, cara = "normal", feliz = false, inclina = 0, depie = 0, paso = null, quieto, arrodilla = 0, manos: metasManos, pesoManos = 1, timida = 0, guino = 0, ojoGuino = 1 }) {
      const aire = Math.sin((quieto ? 0 : t) * 1.9 + (P.aro ? 0 : 2));
      tronco.scale.set(1 + aire * 0.008, 1 + aire * 0.01, 1 + aire * 0.014);
      raiz.updateWorldMatrix(true, false);
      raiz.worldToLocal(meta.copy(objetivo)).sub(cuello.position);
      meta.y -= CARA;
      const giroY = Math.atan2(meta.x, meta.z);
      const giroX = -Math.atan2(meta.y, Math.hypot(meta.x, meta.z));
      mira.y = damp(mira.y, clamp(giroY, -0.5, 0.5), 5, dt);
      mira.x = damp(mira.x, clamp(giroX, -0.3, 0.3), 5, dt);
      abre = damp(abre, habla, 24, dt);
      cuello.rotation.set(mira.x - abre * 0.04, mira.y, damp(cuello.rotation.z, inclina, 4, dt), "YXZ");
      cuello.position.y = CUELLO + aire * 0.004;
      iris.offset.set(-clamp((giroY - mira.y) * 0.14, -0.12, 0.12), clamp((giroX - mira.x) * 0.12, -0.08, 0.08));

      parpadeo -= dt;
      if (parpadeo < -0.18) parpadeo = Math.random() < 0.2 ? 0.07 : 1.6 + Math.random() * 2.8;
      const cierre = parpadeo < 0 && !quieto && !guino ? Math.sin((-parpadeo / 0.18) * Math.PI) : 0;
      const K = CARAS[cara] || CARAS.normal;
      for (const k in gesto) gesto[k] = damp(gesto[k], K[k] ?? CARAS.normal[k], 8, dt);
      for (const { abierto, cerrado, parpados: [arriba, abajo], brillos, ceja, l } of ojos) {
        abierto.scale.set(0.86 * gesto.ojos, 1.04 * gesto.ojos, 0.42);
        const cierra = feliz;
        abierto.visible = !cierra;
        cerrado.visible = cierra;
        const guina = l === ojoGuino ? guino : 0;
        const tapa = lerp(lerp(gesto.arriba, 0.86, cierre), 0.9, guina);
        arriba.rotation.x = (tapa - 0.5) * 2.9;
        abajo.rotation.x = -(lerp(lerp(gesto.abajo, 0.16, cierre), 0.18, guina) - 0.5) * 2.9;
        brillos[0].visible = !cierra && tapa < 0.42;
        brillos[1].visible = !cierra && tapa < 0.64;
        ceja.position.y = CARA + yCeja + gesto.ceja + abre * 0.008 - cierre * 0.006 + (l === ojoGuino ? -0.012 : 0.006) * guino;
        ceja.rotation.z = -l * gesto.pena;
      }
      boca.visible = abre > 0.05;
      sonrisa.visible = !boca.visible;
      hondo.scale.set(0.72 + abre * 0.2, Math.max(0.05, abre * 0.95), 1);
      if (ruborExtra) ruborExtra.opacity = timida * 0.3;

      const z = paso === null ? 0 : Math.sin(paso);
      piernas.forEach((p, i) => {
        const l = i ? 1 : -1;
        p.rotation.set(lerp(-1.42, 0, depie) + z * l * 0.6 * depie, lerp(l * 0.16, 0, depie), 0);
        if (articulada) {
          p.rotation.x = lerp(p.rotation.x, i ? -1.25 : -0.8, arrodilla);
          rodillas[i].rotation.x = (i ? 1.8 : 2.35) * arrodilla;
        }
      });
      brazos.forEach((b, i) => {
        const l = i ? 1 : -1;
        b.rotation.set(lerp(-0.75, -0.05, depie) - z * l * 0.7 * depie + aire * 0.015, 0, l * (lerp(0.2, 0.42, depie) + abre * 0.05), "ZXY");
        b.rotation.x -= timida * 0.35;
        b.rotation.z *= 1 - timida * 0.6;
        if (metasManos?.[i]) {
          raiz.worldToLocal(haciaMano.copy(metasManos[i])).sub(b.position).normalize();
          giroBrazo.setFromUnitVectors(abajoBrazo, haciaMano);
          b.quaternion.slerp(giroBrazo, pesoManos);
        }
      });
    },
  };
}
