import * as THREE from "three";
import { Recortable } from "./papel.js?v=f09a4645bd";
import { brilloPelo, crearPersona } from "./personas3d.js?v=f09a4645bd";
import { contraluz, relleno } from "./peluche.js?v=f09a4645bd";

const { clamp, lerp, smoothstep, damp } = THREE.MathUtils;
const suaviza = (u) => u * u * (3 - 2 * u);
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
function lineas(c, texto, ancho) {
  const salen = [""];
  for (const p of texto.split(" ")) {
    const prueba = `${salen.at(-1)} ${p}`.trim();
    if (!salen.at(-1) || c.measureText(prueba).width <= ancho) salen[salen.length - 1] = prueba;
    else salen.push(p);
  }
  return salen;
}


export function crearLlave({ hotel, detalle }) {
  const raiz = new THREE.Group();
  raiz.visible = false;
  const poner = (g, m, padre, x = 0, y = 0, z = 0) => {
    const p = new THREE.Mesh(g, m);
    p.position.set(x, y, z);
    padre.add(p);
    return p;
  };
  const [W, H, R] = [0.34, 0.215, 0.022];
  const CENTRO = -0.04 - H / 2;
  const forma = new THREE.Shape();
  forma.moveTo(-W / 2 + R, -H / 2).lineTo(W / 2 - R, -H / 2).quadraticCurveTo(W / 2, -H / 2, W / 2, -H / 2 + R)
    .lineTo(W / 2, H / 2 - R).quadraticCurveTo(W / 2, H / 2, W / 2 - R, H / 2).lineTo(-W / 2 + R, H / 2)
    .quadraticCurveTo(-W / 2, H / 2, -W / 2, H / 2 - R).lineTo(-W / 2, -H / 2 + R).quadraticCurveTo(-W / 2, -H / 2, -W / 2 + R, -H / 2);
  forma.holes.push(new THREE.Path().absellipse(0, H / 2 - 0.026, 0.026, 0.008, 0, Math.PI * 2));
  const g = new THREE.ExtrudeGeometry(forma, { depth: 0.004, bevelSize: 0.0015, bevelThickness: 0.0015, bevelSegments: 2, curveSegments: 8 });
  const { uv, position } = g.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i) / W + 0.5, position.getY(i) / H + 0.5);
  const mapa = textura(1020, 645, (c) => {
    const fondo = c.createLinearGradient(0, 0, 1020, 645);
    fondo.addColorStop(0, "#8a1d28");
    fondo.addColorStop(1, "#5a0f1c");
    c.fillStyle = fondo;
    c.fillRect(0, 0, 1020, 645);
    c.strokeStyle = "#f6cf8633";
    c.lineWidth = 3;
    for (let k = 0; k < 9; k++) { c.beginPath(); for (let x = 0; x <= 1020; x += 20) c.lineTo(x, 470 + k * 22 + Math.sin(x / 70 + k) * 9); c.stroke(); }
    c.strokeStyle = "#f6cf86";
    c.lineWidth = 5;
    c.strokeRect(26, 26, 968, 593);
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
  const hilo = new THREE.MeshStandardMaterial({ color: "#8a1d28", roughness: 0.8, emissive: "#3a0810", emissiveIntensity: 0.5 });
  const metal = new THREE.MeshStandardMaterial({ color: "#e8b04a", metalness: 1, roughness: 0.25, envMapIntensity: 1.5, emissive: "#6b3d08", emissiveIntensity: 0.35 });
  poner(new THREE.TorusGeometry(0.016, 0.004, 10, 24), metal, tarjeta, 0, CENTRO + H / 2 - 0.026, 0);
  const cuerda = poner(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.01, 0], [0.01, 0.3, 0], [-0.01, 0.7, 0], [0, 1.3, 0]].map((p) => new THREE.Vector3(...p))), 30, 0.009, 8), hilo, raiz);
  const ARRANCA = new THREE.Vector3(0, CENTRO, 0);

  return {
    raiz,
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
      const escala = lerp(1, 0.11, u);
      raiz.quaternion.slerp(recto, smoothstep(fuga, 0.1, 0.9));
      raiz.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2 * smoothstep(fuga, 0.3, 0.9))));
      raiz.scale.setScalar(escala);
      tarjeta.rotation.z = lerp(tarjeta.rotation.z, 0, u);
      const centro = ARRANCA.clone().multiplyScalar(escala).applyQuaternion(raiz.quaternion);
      const sobre = new THREE.Vector3(0, lerp(0.025, -0.012, mete), 0.004).applyQuaternion(recto);
      raiz.position.lerp(centro.negate().add(cerradura).add(sobre), u);
      raiz.position.y -= Math.sin(u * Math.PI) * 0.22 * (1 - mete);
    },
  };
}


function crearRetrato(renderer, nombre, lado) {
  const escena = new THREE.Scene();
  escena.add(new THREE.HemisphereLight("#fff4e6", "#a08070", 2.3));
  const sol = new THREE.DirectionalLight("#ffe2bf", 2.2);
  sol.position.set(-1.5 * lado, 2.5, 4);
  escena.add(sol);
  const camara = new THREE.OrthographicCamera(-0.5, 0.5, 0.61, -0.61, 0.1, 10);
  camara.position.set(0, 0.85, 4);
  camara.lookAt(0, 0.81, 0);
  const p = crearPersona(nombre, { ligera: true, articulada: true });
  p.raiz.rotation.y = -lado * 0.35;
  escena.add(p.raiz);
  const copa = new THREE.Group();
  const vidrio = new THREE.MeshStandardMaterial({ color: "#eef6ff", roughness: 0.1, transparent: true, opacity: 0.55 });
  const cava = new THREE.MeshStandardMaterial({ color: "#ffd95e", roughness: 0.3, emissive: "#a07010", emissiveIntensity: 0.3 });
  copa.add(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.028, 0.17, 20).translate(0, 0.17, 0), vidrio));
  copa.add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.026, 0.12, 20).translate(0, 0.145, 0), cava));
  copa.add(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 8).translate(0, 0.045, 0), vidrio));
  escena.add(copa);
  const dentro = lado < 0 ? 1 : 0;
  const fuera = 1 - dentro;
  const meta = new THREE.Vector3();
  const gesto = new THREE.Vector3();
  const reposo = new THREE.Vector3();
  const manos = [null, null];
  manos[dentro] = meta;
  let charla = 0;
  const aLaOtra = new THREE.Vector3(-lado * 1.2, 0.95, 3);
  const aNosotros = new THREE.Vector3(-lado * 0.3, 0.95, 4);
  const mirar = aLaOtra.clone();
  const mano = new THREE.Vector3();
  const rt = new THREE.WebGLRenderTarget(400, 488, { samples: 4 });
  let ultimo = -1;
  let tGuino = 0;
  function pintar(dt, reloj, { habla = 0, cara = "ilusion", feliz = false, hablaOtra = false, brinda = 0, quieto = false, libre = false, guino = false }) {
    mirar.copy(hablaOtra || Math.sin(reloj * 0.7 + lado) < 0.3 ? aLaOtra : aNosotros);
    tGuino = guino && !quieto ? tGuino + dt : 0;
    const guina = smoothstep(tGuino, 0.3, 0.38) * (1 - smoothstep(tGuino, 0.8, 0.88));
    if (tGuino > 0) mirar.copy(aNosotros);
    let timida = 0;
    let acerca = 0;
    if (libre && !quieto && !feliz) {
      const u = (reloj + (lado > 0 ? 3.7 : 0)) % 8;
      if (u < 2.6) mirar.copy(aLaOtra);
      else if (u < 3.7) { mirar.copy(aLaOtra); feliz = true; acerca = Math.sin(((u - 2.6) / 1.1) * Math.PI); }
      else if (u < 6) mirar.copy(aNosotros);
      else { mirar.copy(aLaOtra); timida = Math.sin(((u - 6) / 2) * Math.PI); }
    }
    const junta = quieto ? 0 : brinda + acerca * 0.6;
    const mece = quieto ? 0 : Math.sin(reloj * 0.8 + lado * 1.7);
    p.raiz.rotation.set(0, -lado * 0.35 + mece * 0.07 + (hablaOtra ? -lado * 0.06 : 0), lado * 0.07 * junta + Math.sin(reloj * 0.6 + lado) * 0.02 * (quieto ? 0 : 1));
    p.raiz.position.x = -lado * 0.035 * junta;
    meta.set(-lado * (0.42 + 0.07 * brinda), 0.47 + 0.07 * brinda + (quieto ? 0 : Math.sin(reloj * 1.1 + lado) * 0.012), 0.4);
    charla = quieto ? 0 : damp(charla, habla > 0.05 ? 1 : 0, habla > 0.05 ? 5 : 1.6, dt);
    if (charla > 0.01) {
      gesto.set(lado * 0.24 + Math.sin(reloj * 2.3) * 0.03, 0.43 + Math.sin(reloj * 3.1 + 1) * 0.04, 0.42);
      manos[fuera] = gesto.lerpVectors(reposo, gesto, suaviza(charla));
    } else manos[fuera] = null;
    p.pintar(dt, reloj, { objetivo: mirar, habla, cara, feliz, timida, inclina: Math.sin(reloj * 0.9 + lado) * 0.04 + junta * lado * -0.06 + guina * lado * 0.12, depie: 1, quieto, manos, pesoManos: 1, guino: guina, ojoGuino: -lado });
    p.raiz.updateMatrixWorld(true);
    p.manos[dentro].getWorldPosition(mano);
    copa.position.copy(mano).add(new THREE.Vector3(0, -0.03, 0.03));
    copa.rotation.z = brinda * lado * 0.25;
    const antes = { color: renderer.getClearColor(new THREE.Color()), alfa: renderer.getClearAlpha(), relleno: relleno.value, contraluz: contraluz.value, brillo: brilloPelo.value, rt: renderer.getRenderTarget() };
    relleno.value = 0.45;
    contraluz.value = 0;
    brilloPelo.value = 0;
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(rt);
    renderer.clear();
    renderer.render(escena, camara);
    renderer.setRenderTarget(antes.rt);
    renderer.setClearColor(antes.color, antes.alfa);
    relleno.value = antes.relleno;
    contraluz.value = antes.contraluz;
    brilloPelo.value = antes.brillo;
  }
  pintar(1, 0, { quieto: true });
  p.manos[fuera].getWorldPosition(reposo);
  return {
    textura: rt.texture,
    pintar(reloj, opciones) {
      const dt = reloj - ultimo;
      if (dt >= 0 && dt < 1 / 24) return;
      ultimo = reloj;
      pintar(clamp(dt, 0, 0.1), reloj, opciones);
    },
  };
}


export const HOTEL = { x: -0.78, y: 0.015, z: -1.45, w: 0.68, h: 0.56, d: 0.24, suite: 0.405, entran: 2.4 };
export function crearHotel({ hotel, cartelRio }, { casas, halo, renderer }) {
  const { w, h, d, suite } = HOTEL;
  const raiz = new THREE.Group();
  raiz.position.set(HOTEL.x, HOTEL.y, HOTEL.z);
  const K = 1500;
  const [PW, PH] = [w * K, h * K];
  const px = (x) => (x + w / 2) * K;
  const py = (y) => (h - y) * K;
  const VENTANA = { w: 0.22, h: 0.165 };
  const luces = [];
  const OJO = { x: 0.078, y: 0.06 };
  const fachada = textura(PW * 2, PH * 2, (c) => {
    c.scale(2, 2);
    c.fillStyle = "#cf7140";
    c.fillRect(0, 0, PW, PH);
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
    const filas = [0.13, 0.2, 0.27, 0.34, 0.41, 0.48];
    const cols = [-0.31, -0.262, -0.214];
    filas.forEach((y, j) => cols.forEach((x, i) => ventana(x, y, 0.024, 0.028, (i * 3 + j) % 5 === 1 ? 0.8 : (i + j) % 4 === 0 ? 0.5 : 0)));
    c.strokeStyle = "#f6f3ec";
    c.lineWidth = 6;
    for (const x of [-0.335, -0.286, -0.238, -0.19]) { c.beginPath(); c.moveTo(px(x), py(0.53)); c.lineTo(px(x), py(0.1)); c.stroke(); }
    for (const y of [...filas.map((y) => y - 0.012), 0.53]) { c.beginPath(); c.moveTo(px(-0.335), py(y)); c.lineTo(px(-0.19), py(y)); c.stroke(); }
    c.strokeStyle = TINTA;
    for (const [x, y] of [[0.16, 0.42], [0.16, 0.3], [0.3, 0.42], [0.3, 0.3], [0.23, 0.48]]) ventana(x, y, 0.022, 0.05, x === 0.3 && y === 0.42 ? 0.9 : x === 0.16 && y === 0.3 ? 0.6 : 0);
    c.fillStyle = "#3a1d14";
    c.textAlign = "left";
    c.font = '800 15px "Cabinet Grotesk", system-ui, sans-serif';
    ["BAÑOS ÁRABES", "SALUD Y BELLEZA", "PISCINA", "", "CONGRESOS", "CONVENCIONES"].forEach((l, i) => c.fillText(l, px(0.185), py(0.255) + i * 17));
    caja("#33505f", 0, py(0.1), PW, 0.1 * K, 4);
    const brillo = c.createLinearGradient(0, py(0.1), PW, PH);
    brillo.addColorStop(0, "#9fd0e033");
    brillo.addColorStop(0.5, "#ffffff00");
    brillo.addColorStop(1, "#9fd0e044");
    c.fillStyle = brillo;
    c.fillRect(0, py(0.1), PW, 0.1 * K);
    for (const x of [-0.3, -0.2, -0.1, 0.1, 0.2, 0.3]) caja("#6e2a22", px(x) - 11, py(0.1), 22, 0.1 * K, 3);
    caja("#5c2a20", 0, py(0.112), PW, 0.012 * K, 3);
    caja("#d8c7ae", px(-0.06), py(0.1), 0.12 * K, 0.1 * K, 4);
    const vestibulo = c.createLinearGradient(0, py(0.092), 0, PH);
    vestibulo.addColorStop(0, "#ffe2a8");
    vestibulo.addColorStop(1, "#e89a52");
    caja(vestibulo, px(-0.05), py(0.092), 0.1 * K, 0.092 * K, 3);
    caja("#8a4a2c", px(-0.03), py(0.032), 0.06 * K, 0.026 * K, 3);
    c.fillStyle = "#4f7d3c";
    c.beginPath(); c.arc(px(0.038), py(0.03), 14, 0, 7); c.fill();
    c.fillStyle = "#fff6e0";
    c.beginPath(); c.arc(px(-0.022), py(0.075), 7, 0, 7); c.fill();
    luces.push([px(-0.05), py(0.092), 0.1 * K, 0.092 * K, 1]);
    caja("#1f5aa8", px(-0.085), py(0.075), 26, 30, 2);
    c.fillStyle = "#fff";
    c.font = '800 20px system-ui, sans-serif';
    c.textAlign = "center";
    c.fillText("H", px(-0.085) + 13, py(0.075) + 23);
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
  cajas.geometry.setAttribute("turno", new THREE.Float32BufferAttribute(new Float32Array(cajas.geometry.attributes.position.count), 1));
  cajas.castShadow = cajas.receiveShadow = true;
  const F = d / 2;
  poner(new THREE.PlaneGeometry(w, h), matFachada, 0, h / 2, F + 0.002).receiveShadow = true;

  const cristal = new THREE.MeshStandardMaterial({ color: "#a8d6e6", roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.45 });
  const marco = new THREE.MeshLambertMaterial({ color: "#3b2a22" });
  const puertas = [-1, 1].map((l) => {
    const hoja = new THREE.Group();
    raiz.add(hoja);
    poner(new THREE.BoxGeometry(0.049, 0.088, 0.003), cristal, 0, 0.046, 0, hoja);
    for (const [x, y, bw, bh] of [[0, 0.002, 0.05, 0.004], [0, 0.09, 0.05, 0.004], [l * -0.0235, 0.046, 0.004, 0.088], [l * 0.0235, 0.046, 0.004, 0.088]]) poner(new THREE.BoxGeometry(bw, bh, 0.005), marco, x, y, 0, hoja);
    poner(new THREE.BoxGeometry(0.003, 0.03, 0.006), new THREE.MeshStandardMaterial({ color: "#d9d4cc", metalness: 0.9, roughness: 0.25 }), l * -0.017, 0.046, 0.004, hoja);
    return { hoja, l };
  });
  const lector = new THREE.Group();
  lector.position.set(OJO.x, OJO.y, F + 0.004);
  raiz.add(lector);
  poner(new THREE.BoxGeometry(0.022, 0.05, 0.01), new THREE.MeshStandardMaterial({ color: "#2a2d33", roughness: 0.4, metalness: 0.4 }), 0, -0.006, 0.005, lector);
  poner(new THREE.BoxGeometry(0.016, 0.003, 0.004), new THREE.MeshBasicMaterial({ color: "#050506" }), 0, 0.018, 0.0105, lector);
  const led = new THREE.MeshBasicMaterial({ color: "#ff2b2b" });
  poner(new THREE.SphereGeometry(0.0035, 12, 8), led, 0, -0.02, 0.011, lector);
  const [rojo, verde] = [new THREE.Color("#ff2b2b"), new THREE.Color("#2bff6a")];

  const lambert = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
  poner(new THREE.BoxGeometry(0.16, 0.008, 0.045), lambert("#5c2a20"), 0, 0.116, F + 0.022);
  const tira = lambert("#ffe2a8", { emissive: "#ffb24c", emissiveIntensity: 0 });
  poner(new THREE.BoxGeometry(0.15, 0.002, 0.004), tira, 0, 0.1115, F + 0.042);
  poner(new THREE.BoxGeometry(0.075, 0.002, 0.13), lambert("#9c1f2e"), 0, 0.0092, F + 0.067);
  for (const x of [-0.034, 0.034]) poner(new THREE.BoxGeometry(0.004, 0.0024, 0.13), lambert("#d9b25a"), x, 0.0094, F + 0.067);
  for (const x of [-0.135, 0.135]) {
    poner(new THREE.CylinderGeometry(0.014, 0.011, 0.024, 16), lambert("#b8582e"), x, 0.02, F + 0.03);
    poner(new THREE.CylinderGeometry(0.0145, 0.0145, 0.003, 16), lambert("#9a4524"), x, 0.0325, F + 0.03);
    poner(new THREE.CylinderGeometry(0.0018, 0.0025, 0.032, 6), lambert("#6b4a35"), x, 0.048, F + 0.03);
    for (const [dx, dy, r] of [[0, 0.062, 0.02], [-0.011, 0.055, 0.013], [0.011, 0.057, 0.014]]) poner(new THREE.IcosahedronGeometry(r, 1).scale(1, 0.8, 1), lambert("#5e7a4a", { flatShading: true }), x + dx, dy + 0.008, F + 0.03);
  }
  const farolillo = lambert("#fff0c8", { emissive: "#ffb24c", emissiveIntensity: 0 });
  const hierro = lambert("#23201e");
  const matBrillo = new THREE.MeshBasicMaterial({ map: halo, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, color: "#ffb866" });
  for (const x of [-0.1, 0.1]) {
    poner(new THREE.BoxGeometry(0.004, 0.004, 0.012), hierro, x, 0.084, F + 0.006);
    poner(new THREE.BoxGeometry(0.011, 0.016, 0.011), farolillo, x, 0.075, F + 0.013);
    poner(new THREE.ConeGeometry(0.01, 0.008, 4).rotateY(Math.PI / 4), hierro, x, 0.087, F + 0.013);
    poner(new THREE.PlaneGeometry(0.08, 0.08), matBrillo, x, 0.075, F + 0.004);
  }
  const charco = poner(new THREE.PlaneGeometry(0.26, 0.16).rotateX(-Math.PI / 2), matBrillo.clone(), 0, 0.0098, F + 0.07);

  if (cartelRio) {
    const cartel = new THREE.Group();
    cartel.position.set(-0.04, 0.02, 0.45);
    cartel.rotation.y = 0.15;
    raiz.add(cartel);
    const madera = lambert("#8a5a34");
    for (const x of [-0.045, 0.045]) poner(new THREE.BoxGeometry(0.006, 0.05, 0.006), madera, x, 0.025, 0, cartel);
    const pintarTabla = (c) => {
      c.clearRect(0, 0, 640, 200);
      c.fillStyle = "#b9844f";
      c.beginPath();
      c.roundRect(6, 6, 628, 188, 22);
      c.fill();
      c.strokeStyle = "#6b4226";
      c.lineWidth = 10;
      c.stroke();
      c.globalAlpha = 0.18;
      for (let y = 40; y < 190; y += 34) { c.beginPath(); c.moveTo(20, y); c.bezierCurveTo(200, y - 8, 420, y + 8, 620, y - 2); c.stroke(); }
      c.globalAlpha = 1;
      c.fillStyle = "#fff6e2";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = '700 96px "Caveat", "Comic Sans MS", cursive';
      c.fillText(cartelRio, 320, 104, 590);
    };
    const tabla = textura(640, 200, pintarTabla);
    document.fonts?.load('700 96px "Caveat"').then(() => { pintarTabla(tabla.image.getContext("2d")); tabla.needsUpdate = true; }).catch(() => {});
    poner(new THREE.BoxGeometry(0.12, 0.0375, 0.005), [madera, madera, madera, madera, lambert("#ffffff", { map: tabla }), madera], 0, 0.052, 0.004, cartel);
  }

  const enano = (() => {
    const g = new THREE.Group();
    g.position.set(0.085, 0.008, 0.243);
    g.rotation.y = -0.2;
    g.scale.setScalar(1.6);
    raiz.add(g);
    const luz = (c, k = 0.35) => lambert(c, { emissive: c, emissiveIntensity: k });
    const piel = luz("#f2bf9b");
    const rojo = luz("#d8312b");
    const azul = luz("#3e64b8", 0.25);
    const marron = luz("#5a3820", 0.2);
    const blanco = luz("#f7f4ee", 0.3);
    const negro = lambert("#1d1a18");
    const bola = (r, m, x, y, z, padre, [sx, sy, sz] = [1, 1, 1]) => { const p = poner(new THREE.SphereGeometry(r, 14, 10).scale(sx, sy, sz), m, x, y, z, padre); return p; };
    const palo = (r1, r2, largo, m, padre) => poner(new THREE.CylinderGeometry(r1, r2, largo, 8).translate(0, -largo / 2, 0), m, 0, 0, 0, padre);
    for (const l of [-1, 1]) {
      const pierna = new THREE.Group();
      pierna.position.set(l * 0.0045, 0.002, 0.002);
      pierna.rotation.x = -1.25;
      g.add(pierna);
      palo(0.0028, 0.0026, 0.008, azul, pierna);
      const rodilla = new THREE.Group();
      rodilla.position.y = -0.008;
      rodilla.rotation.x = 1.5;
      pierna.add(rodilla);
      palo(0.0025, 0.0023, 0.008, azul, rodilla);
      bola(0.0034, marron, 0, -0.009, 0.0015, rodilla, [1, 0.8, 1.5]);
    }
    const cuerpo = new THREE.Group();
    g.add(cuerpo);
    bola(0.0085, azul, 0, 0.008, -0.002, cuerpo, [1, 1.1, 0.95]);
    poner(new THREE.CylinderGeometry(0.0084, 0.0084, 0.0022, 16), marron, 0, 0.0055, -0.002, cuerpo);
    poner(new THREE.BoxGeometry(0.003, 0.0026, 0.001), lambert("#e8c25a"), 0, 0.0055, 0.0063, cuerpo);
    const cabeza = new THREE.Group();
    cabeza.position.set(0, 0.0175, -0.001);
    cuerpo.add(cabeza);
    bola(0.0068, piel, 0, 0.002, 0, cabeza);
    bola(0.0021, luz("#f0907e"), 0, 0.0006, 0.0068, cabeza);
    const barba = bola(0.0058, blanco, 0, -0.0052, 0.0032, cabeza, [1, 1.3, 0.75]);
    barba.rotation.x = 0.3;
    for (const l of [-1, 1]) {
      bola(0.0014, blanco, l * 0.0027, 0.0028, 0.0058, cabeza, [1.2, 0.85, 0.6]);
      bola(0.0011, negro, l * 0.0027, 0.0025, 0.0066, cabeza, [1.1, 0.7, 0.5]);
      bola(0.0016, piel, l * 0.0027, 0.0038, 0.006, cabeza, [1.25, 0.7, 0.75]);
      bola(0.0013, luz("#f29a8a"), l * 0.0048, 0.0004, 0.0052, cabeza, [1, 0.7, 0.5]);
      poner(new THREE.BoxGeometry(0.0035, 0.0009, 0.001), blanco, l * 0.003, 0.0048, 0.0058, cabeza).rotation.z = l * -0.25;
      bola(0.0016, blanco, l * 0.0062, 0.0018, 0.001, cabeza);
    }
    const boca = bola(0.0012, lambert("#6b2a22"), 0, -0.0018, 0.0068, cabeza, [1.2, 0.3, 0.5]);
    const gorro = new THREE.Group();
    gorro.position.y = 0.0055;
    gorro.rotation.set(-0.18, 0, 0.12);
    cabeza.add(gorro);
    poner(new THREE.TorusGeometry(0.0062, 0.0014, 8, 18).rotateX(Math.PI / 2), rojo, 0, 0, 0, gorro);
    poner(new THREE.ConeGeometry(0.0068, 0.012, 14).translate(0, 0.006, 0), rojo, 0, 0, 0, gorro);
    const punta = new THREE.Group();
    punta.position.y = 0.0115;
    punta.rotation.z = -0.55;
    gorro.add(punta);
    poner(new THREE.ConeGeometry(0.0032, 0.008, 10).translate(0, 0.004, 0), rojo, 0, 0, 0, punta);
    const brazo = (l) => {
      const b = new THREE.Group();
      b.position.set(l * 0.008, 0.012, -0.001);
      cuerpo.add(b);
      palo(0.0021, 0.0019, 0.008, azul, b);
      const codo = new THREE.Group();
      codo.position.y = -0.008;
      b.add(codo);
      palo(0.0019, 0.0017, 0.0075, azul, codo);
      bola(0.0022, piel, 0, -0.008, 0, codo);
      return [b, codo];
    };
    const [hombroD, codoD] = brazo(1);
    hombroD.rotation.set(-0.5, 0, 0.15);
    codoD.rotation.set(-2.1, 0, 0.35);
    const [hombroI, codoI] = brazo(-1);
    hombroI.rotation.set(-0.9, 0, -0.2);
    codoI.rotation.set(-0.9, 0, 0);
    const cana = new THREE.Group();
    cana.position.set(-0.008, 0.004, 0.008);
    cuerpo.add(cana);
    poner(new THREE.CylinderGeometry(0.0005, 0.0009, 0.05, 6).translate(0, 0.025, 0), lambert("#a8743e"), 0, 0, 0, cana);
    const puntaCana = new THREE.Object3D();
    puntaCana.position.y = 0.05;
    cana.add(puntaCana);
    const corcho = new THREE.Group();
    raiz.add(corcho);
    bola(0.0022, rojo, 0, 0.0012, 0, corcho);
    bola(0.0022, blanco, 0, -0.0002, 0, corcho, [1, 0.6, 1]);
    const corchoEn = new THREE.Vector3(0.055, 0.0005, 0.33);
    const onda = poner(new THREE.RingGeometry(0.004, 0.0052, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#dff0ff", transparent: true, opacity: 0.4, depthWrite: false }), corchoEn.x, 0.001, corchoEn.z);
    const sedal = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: "#e8e8e8", transparent: true, opacity: 0.7 }));
    raiz.add(sedal);
    const pez = new THREE.Group();
    raiz.add(pez);
    const naranja = lambert("#ff8a3c");
    bola(0.004, naranja, 0, 0, 0, pez, [1.6, 0.9, 0.7]);
    poner(new THREE.ConeGeometry(0.003, 0.004, 4).rotateZ(Math.PI / 2), naranja, -0.0075, 0, 0, pez);
    const salpica = poner(new THREE.RingGeometry(0.003, 0.0045, 20).rotateX(-Math.PI / 2), onda.material.clone(), 0, 0.001, 0);
    const v = new THREE.Vector3();
    return (reloj, quieto) => {
      const t = quieto ? 0 : reloj;
      const ciclo = t % 7;
      const suspiro = Math.sin(clamp((ciclo - 0.5) / 1.6, 0, 1) * Math.PI);
      const sueno = smoothstep(ciclo, 3, 5.6) * (ciclo < 5.75 ? 1 : 0);
      cuerpo.position.y = suspiro * 0.0012;
      cuerpo.rotation.x = 0.12 + suspiro * -0.06 + sueno * 0.1;
      cabeza.rotation.set(0.15 + sueno * 0.45 - suspiro * 0.15, Math.sin(t * 0.3) * 0.1, 0.25 - sueno * 0.1);
      boca.scale.y = 1 + suspiro * 2.2;
      gorro.rotation.z = 0.12 + Math.sin(t * 0.8) * 0.04;
      corcho.position.set(corchoEn.x + Math.sin(t * 0.5) * 0.002, corchoEn.y + Math.sin(t * 2.1) * 0.0006, corchoEn.z);
      onda.scale.setScalar(1 + ((t * 0.6) % 1) * 1.5);
      onda.material.opacity = 0.4 * (1 - ((t * 0.6) % 1));
      cana.rotation.set(1.05 + suspiro * 0.08, 0, -0.15 + Math.sin(t * 0.7) * 0.03);
      g.updateMatrixWorld(true);
      raiz.worldToLocal(puntaCana.getWorldPosition(v));
      const p = sedal.geometry.attributes.position;
      p.setXYZ(0, v.x, v.y, v.z);
      p.setXYZ(1, corcho.position.x, corcho.position.y + 0.002, corcho.position.z);
      p.needsUpdate = true;
      const s = ((t + 4) % 9) / 0.9;
      pez.visible = !quieto && s < 1;
      const [px, pz] = [0.13, 0.34];
      if (pez.visible) {
        pez.position.set(px + (s - 0.5) * 0.03, Math.sin(s * Math.PI) * 0.022 - 0.002, pz);
        pez.rotation.set(0, 0, Math.cos(s * Math.PI) * 1.1);
      }
      const ola = ((t + 4) % 9) - 0.85;
      salpica.visible = !quieto && ola > 0 && ola < 0.8;
      if (salpica.visible) {
        salpica.position.set(px + 0.015, 0.001, pz);
        salpica.scale.setScalar(1 + ola * 3);
        salpica.material.opacity = 0.5 * (1 - ola / 0.8);
      }
    };
  })();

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
  const persona = ({ piel, rubor, pelo, reflejo, pijama, iris, aro }, lado, abre) => textura(360, 440, (c) => {
    if (lado > 0) { c.translate(360, 0); c.scale(-1, 1); }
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
    forma(pelo, () => { c.moveTo(30, 420); c.bezierCurveTo(14, 300, 18, 220, 26, 150); c.bezierCurveTo(30, -30, 280, -30, 284, 150); c.bezierCurveTo(292, 220, 296, 300, 280, 420); c.closePath(); });
    forma(pijama, () => { c.moveTo(66, 440); c.bezierCurveTo(62, 340, 92, 296, 155, 296); c.bezierCurveTo(218, 296, 248, 340, 244, 440); c.closePath(); });
    c.fillStyle = "#fff6e8";
    for (const [x, y] of [[96, 366], [138, 350], [184, 368], [118, 408], [164, 402], [212, 410], [230, 360]]) { c.beginPath(); c.ellipse(x, y, 7, 9, 0.3, 0, 7); c.fill(); }
    for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(104 + i * 13, 300 + Math.sin(i * 1.7) * 3, 11, 0, 7); c.fill(); }
    c.fillStyle = "#ffd36b";
    for (const y of [342, 378, 414]) { c.beginPath(); c.arc(155, y, 5.5, 0, 7); c.fill(); }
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
    forma(piel, () => { c.moveTo(46, 168); c.bezierCurveTo(46, 52, 264, 52, 264, 168); c.bezierCurveTo(264, 262, 210, 292, 155, 292); c.bezierCurveTo(100, 292, 46, 262, 46, 168); }, 4);
    c.fillStyle = rubor;
    for (const x of [78, 232]) { c.beginPath(); c.ellipse(x, 222, 24, 14, 0, 0, 7); c.fill(); }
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
      c.lineWidth = 8;
      c.beginPath(); c.moveTo(x - l * 22, y - 40); c.quadraticCurveTo(x, y - 52, x + l * 26, y - 42); c.stroke();
    }
    forma(piel, () => c.ellipse(155, 230, 9, 7, 0, 0, 7), 0);
    c.strokeStyle = "#00000022";
    c.lineWidth = 3;
    c.beginPath(); c.arc(155, 231, 8, 0.2, Math.PI - 0.2); c.stroke();
    if (aro) { c.strokeStyle = "#f2f4f8"; c.lineWidth = 4; c.beginPath(); c.arc(163, 236, 5, -0.6, 3.4); c.stroke(); }
    if (abre) forma("#8c2233", () => { c.moveTo(136, 250); c.quadraticCurveTo(155, 255, 174, 250); c.bezierCurveTo(174, 282, 136, 282, 136, 250); }, 4);
    else { c.strokeStyle = "#b8564f"; c.lineWidth = 6; c.lineCap = "round"; c.beginPath(); c.arc(155, 240, 17, 0.55, Math.PI - 0.55); c.stroke(); }
    for (const l of [-1, 1]) {
      forma(pelo, () => { c.moveTo(155 + l * 4, 30); c.bezierCurveTo(155 + l * 30, 70, 155 + l * 90, 86, 155 + l * 104, 170); c.bezierCurveTo(155 + l * 108, 250, 155 + l * 92, 340, 155 + l * 100, 392); c.bezierCurveTo(155 + l * 140, 340, 155 + l * 138, 220, 155 + l * 134, 150); c.bezierCurveTo(155 + l * 128, 56, 155 + l * 60, 18, 155 + l * 4, 30); }, 4);
      c.strokeStyle = reflejo;
      c.lineWidth = 7;
      c.beginPath(); c.arc(155, 160, 112, Math.PI * (l < 0 ? 1.2 : 1.66), Math.PI * (l < 0 ? 1.34 : 1.8)); c.stroke();
    }
  });
  const matCuarto = new THREE.MeshBasicMaterial({ map: cuarto, color: "#34304c" });
  poner(new THREE.PlaneGeometry(VENTANA.w, VENTANA.h), matCuarto, 0, suite, F + 0.004);
  const gris = new THREE.MeshLambertMaterial({ color: "#9a9da3" });
  const [an, al, g] = [VENTANA.w + 0.036, VENTANA.h + 0.036, 0.018];
  for (const [x, y, bw, bh] of [[0, al / 2 - g / 2, an, g], [-an / 2 + g / 2, 0, g, al], [an / 2 - g / 2, 0, g, al]]) {
    poner(new THREE.BoxGeometry(bw, bh, 0.045), gris, x, suite + y, F + 0.02).castShadow = true;
  }
  const ASPECTO = [
    { nombre: "morena", piel: "#d9986c", rubor: "#d9694f80", pelo: "#18161c", reflejo: "#4a4450", pijama: "#d42a3c", iris: ["#8a5a35", "#3b2115"], aro: true },
    { nombre: "clara", piel: "#f5c8ac", rubor: "#f08a8080", pelo: "#18161c", reflejo: "#4a4450", pijama: "#1f7a4d", iris: ["#a9b777", "#57683f"] },
  ];
  const ellas = [-1, 1].map((l, i) => {
    let retrato = null;
    try { if (renderer) retrato = crearRetrato(renderer, ASPECTO[i].nombre, l); } catch { retrato = null; }
    const mapas = retrato ? [retrato.textura, retrato.textura] : [false, true].map((abre) => persona(ASPECTO[i], l, abre));
    const m = poner(new THREE.PlaneGeometry(0.108, 0.132).translate(0, 0.066, 0), new THREE.MeshBasicMaterial({ map: mapas[0], alphaTest: 0.4 }), 0, 0, F + 0.006 + i * 0.0006);
    m.visible = false;
    return { m, l, mapas, retrato, nombre: ASPECTO[i].nombre };
  });
  const cava = new THREE.Group();
  cava.position.set(0, suite - 0.095, F + 0.0092);
  raiz.add(cava);
  {
    const plano = new THREE.Group();
    plano.scale.z = 0.3;
    cava.add(plano);
    const vidrio = new THREE.MeshStandardMaterial({ color: "#1f4a2e", roughness: 0.15, metalness: 0.2, emissive: "#0d2416", emissiveIntensity: 0.6 });
    const perfil = [[0, 0.02], [0.0094, 0.02], [0.0096, 0.022], [0.0096, 0.045], [0.0085, 0.049], [0.0048, 0.0525], [0.0036, 0.056], [0.0036, 0.0644], [0, 0.0644]].map(([x, y]) => new THREE.Vector2(x, y));
    plano.add(new THREE.Mesh(new THREE.LatheGeometry(perfil, 28), vidrio));
    const oro = new THREE.MeshStandardMaterial({ color: "#f2c14e", metalness: 0.7, roughness: 0.3, emissive: "#6b4b10", emissiveIntensity: 0.5 });
    plano.add(new THREE.Mesh(new THREE.CylinderGeometry(0.0041, 0.0049, 0.011, 20).translate(0, 0.0595, 0), oro));
    const etiqueta = textura(256, 64, (c) => {
      c.fillStyle = "#fff6e0";
      c.fillRect(0, 0, 256, 64);
      c.fillStyle = "#8f1230";
      c.font = '800 30px "Cabinet Grotesk", system-ui, sans-serif';
      c.textAlign = "center";
      c.fillText("CAVA", 128, 44);
      c.fillStyle = "#c9a13b";
      c.fillRect(0, 0, 256, 6);
      c.fillRect(0, 58, 256, 6);
    });
    etiqueta.wrapS = THREE.RepeatWrapping;
    etiqueta.repeat.x = 2;
    plano.add(new THREE.Mesh(new THREE.CylinderGeometry(0.0099, 0.0099, 0.009, 28, 1, true).translate(0, 0.034, 0), new THREE.MeshStandardMaterial({ map: etiqueta, roughness: 0.6, emissive: "#ffffff", emissiveMap: etiqueta, emissiveIntensity: 0.25 })));
    const metal = new THREE.MeshStandardMaterial({ color: "#dfe6ee", metalness: 0.85, roughness: 0.22, emissive: "#5a6470", emissiveIntensity: 0.4 });
    plano.add(new THREE.Mesh(new THREE.CylinderGeometry(0.0152, 0.0112, 0.0236, 28).translate(0, 0.0118, 0), metal));
    plano.add(new THREE.Mesh(new THREE.TorusGeometry(0.0152, 0.0012, 6, 28).rotateX(Math.PI / 2).translate(0, 0.0236, 0), metal));
    const hielo = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.1, transparent: true, opacity: 0.85, emissive: "#9fb8cc", emissiveIntensity: 0.5 });
    for (const [x, z, g] of [[-0.011, 0.004, 0.4], [0.011, -0.002, 1.1], [-0.006, -0.008, 2], [0.009, 0.007, 2.7]]) {
      const cubo = new THREE.Mesh(new THREE.BoxGeometry(0.0055, 0.0055, 0.0055), hielo);
      cubo.position.set(x, 0.0245, z);
      cubo.rotation.set(g, g * 1.3, 0);
      plano.add(cubo);
    }
  }
  const antepecho = textura(440, 200, (c) => {
    c.fillStyle = "#8f9298";
    c.fillRect(0, 0, 440, 200);
    c.fillStyle = "#b9d4e2aa";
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


  const PEQUE = 0.048;
  const llegan = [];
  if (renderer) {
    try {
      for (const [nombre, l] of [["morena", -1], ["clara", 1]]) {
        const q = crearPersona(nombre, { ligera: true });
        q.vestir("calle");
        q.raiz.scale.setScalar(PEQUE);
        q.raiz.visible = false;
        raiz.add(q.raiz);
        llegan.push({ q, l, paso: 0 });
      }
    } catch { llegan.length = 0; }
  }
  const CAMINO = [new THREE.Vector3(-0.2, 0, 0.27), new THREE.Vector3(0, 0, 0.2), new THREE.Vector3(0, 0, 0.07)];
  const [enCamino, rumbo, deLado, cogidas, mira] = Array.from({ length: 5 }, () => new THREE.Vector3());
  let antes = 0;
  function andarDentro(t, reloj, quieto) {
    const dt = clamp(reloj - antes, 0, 0.1);
    antes = reloj;
    const u = clamp((t + 0.4) / 1.7, 0, 1);
    const w = clamp((t - 1.3) / 0.9, 0, 1);
    const [a, b] = w > 0 ? [CAMINO[1], CAMINO[2]] : [CAMINO[0], CAMINO[1]];
    enCamino.lerpVectors(a, b, w > 0 ? w : u);
    rumbo.subVectors(b, a).normalize();
    deLado.set(rumbo.z, 0, -rumbo.x);
    const andan = !quieto && ((u > 0 && u < 1) || (w > 0 && w < 1));
    cogidas.copy(enCamino).setY(0.0175 + 0.012);
    for (const ella of llegan) {
      const { q, l } = ella;
      q.raiz.visible = t > -0.4 && w < 1;
      if (!q.raiz.visible) continue;
      if (andan) ella.paso += dt * 9;
      q.raiz.position.copy(enCamino).addScaledVector(deLado, l * 0.02);
      q.raiz.position.y = 0.0175 + (andan ? Math.abs(Math.sin(ella.paso)) * 0.0012 : 0);
      q.raiz.rotation.set(0, Math.atan2(rumbo.x, rumbo.z), 0);
      q.raiz.updateMatrixWorld(true);
      mira.copy(q.raiz.position).addScaledVector(rumbo, 0.2).setY(0.04);
      raiz.localToWorld(mira);
      const mano = raiz.localToWorld(cogidas.clone());
      q.pintar(dt, reloj, { objetivo: mira, cara: "ilusion", depie: 1, paso: andan ? ella.paso + (l > 0 ? Math.PI : 0) : null, quieto, manos: l < 0 ? [null, mano] : [mano, null], pesoManos: 0.8 });
    }
  }

  const [apagado, encendido] = [new THREE.Color("#34304c"), new THREE.Color("#ffffff")];
  const cerradura = new THREE.Vector3(OJO.x, OJO.y + 0.012, F + 0.016);
  return {
    raiz,
    cerradura: (v) => raiz.localToWorld(v.copy(cerradura)),
    pintar(noche, t, reloj, nombre, { quien, habla, cara, caraOtra, brindis, quieto, lejos = 0, guino = false }) {
      led.color.copy(t > -0.75 ? verde : rojo);
      const abre = quieto ? (t > 0 ? 1 : 0) : smoothstep(t, -0.1, 0.9);
      for (const { hoja, l } of puertas) hoja.position.set(l * (0.025 + abre * 0.044), 0, F + 0.006);
      letrero.visible = nombre > 0;
      const k = 1 + 0.6 * lejos;
      letrero.scale.set(k, Math.max(0.001, nombre) * k, k);
      if (llegan.length) andarDentro(t, reloj, quieto);
      enano(reloj, quieto);
      t -= llegan.length ? HOTEL.entran : 0;
      matFachada.emissiveIntensity = noche * 1.1;
      farolillo.emissiveIntensity = tira.emissiveIntensity = 0.3 + noche * 1.2;
      matBrillo.opacity = noche * 0.55;
      charco.material.opacity = noche * (0.5 + abre * 0.4);
      matRotulo.emissiveIntensity = noche * 0.75;
      const luz = t < 0.35 ? 0 : t < 0.43 ? 0.7 : t < 0.55 ? 0.1 : smoothstep(t, 0.55, 1);
      matCuarto.color.lerpColors(apagado, encendido, luz);
      matHalo.opacity = luz * 0.42;
      const b = quieto ? 9 : brindis;
      for (const { m, l, mapas, retrato, nombre: suyo } of ellas) {
        const llega = clamp((t - 1.3 - (l > 0 ? 0.3 : 0)) / 0.75, 0, 1);
        const sube = 1 - (1 - llega) ** 3;
        const suya = quien === suyo;
        const choca = brindis < 0 ? 0 : smoothstep(b, 0.75, 1.15) * (1 - 0.6 * smoothstep(b, 1.5, 2.2));
        m.visible = sube > 0;
        m.material.map = mapas[suya && habla > 0.25 ? 1 : 0];
        if (retrato && m.visible && luz > 0) {
          const brinda = choca;
          retrato.pintar(reloj, { habla: suya ? habla : 0, cara: (suya ? cara : caraOtra) || "ilusion", feliz: brinda > 0.5, hablaOtra: !!quien && !suya, brinda, quieto, libre: !quien, guino: suya && guino });
        }
        m.position.x = l * (0.056 - choca * 0.004);
        m.position.y = suite - VENTANA.h / 2 - 0.107 + sube * 0.1;
        m.rotation.z = retrato ? 0 : l * (0.02 + choca * 0.09 + Math.sin(reloj * 1.3) * 0.015);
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
