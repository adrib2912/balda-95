import * as THREE from "three";
import { crearEscena } from "./escena3d.js?v=d5428209e2";
import { apertura, crearGato } from "./gatos3d.js?v=d5428209e2";
import { relleno } from "./peluche.js?v=d5428209e2";
import { brilloPelo, crearPersona } from "./personas3d.js?v=d5428209e2";
import { crearPrologo } from "./prologo3d.js?v=d5428209e2";
import { CINTAS as LOMOS, ESTANTERIA, crearSalon, primeraCinta } from "./muebles3d.js?v=d5428209e2";
import { iluminar } from "./ventana3d.js?v=d5428209e2";

const { clamp, damp, smoothstep, lerp } = THREE.MathUtils;
const suaviza = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const E = ESTANTERIA;
const PLANOS = {
  tele: { a: [0, 1.62, 1.6], desde: [0.12, 0.14, -1], ancho: 1.2, alto: 1.25 },
  teleCerca: { a: [0, 1.66, 2], desde: [0, 0.12, -1], ancho: 1.06, alto: 1.1 },
  salon: { a: [-0.55, 1.5, 0], desde: [0.1, 0.14, 1], ancho: 1.95, alto: 1.75 },
  sofa: { a: [0, 1.02, 0.1], desde: [0.04, 0.12, 1], ancho: 0.92, alto: 1.0 },
  estanteria: { a: [E.x, 1.62, -0.4], desde: [-0.3, 0.12, 1], ancho: 0.9, alto: 1.75 },
  lomos: { a: [E.x, 1.98, E.z], desde: [-0.1, 0.03, 1], ancho: 0.66, alto: 1.12 },
  radio: { a: [E.x + 0.05, 1.02, E.z], desde: [-0.16, 0.12, 1], ancho: 0.62, alto: 0.62 },
  juntas: { a: [0, 1.03, 0.05], desde: [0.03, 0.1, 1], ancho: 0.82, alto: 1.12 },
  postal: { a: [-0.02, 0.9, 0.5], desde: [0.08, 0.1, 1], ancho: 1.14, alto: 1.2 },
};
const SOFA = { asiento: 0.6, x: 0.52, z: 0.02 };
const DE_PIE = 0.345;

export function crear(lienzo, { vale, decir }) {
  const s = crearEscena(lienzo, { encuadre: { ancho: 1, alto: 1, centro: 1 }, alPintar });
  s.giroMeta = 0;
  const { escena, grupo, malla, sol } = s;


  escena.background = new THREE.Color("#232a55");
  iluminar(s);
  Object.assign(sol.shadow.camera, { left: -3.4, right: 4.6, top: 3.8, bottom: -2.6 });
  sol.shadow.camera.updateProjectionMatrix();
  const luzArbol = new THREE.PointLight("#ffb35c", 5, 5, 1.6);
  luzArbol.position.set(-1.5, 1.7, 0.4);
  const luzTele = new THREE.PointLight("#ffc090", 3.5, 7, 1.4);
  luzTele.position.set(0, 1.2, 2.5);
  grupo.add(luzArbol, luzTele);

  const salon = crearSalon(s, vale.cintas || [], vale.flores);


  const morena = crearPersona("morena");
  const clara = crearPersona("clara");
  const naranja = crearGato("naranja", -1, true);
  const negro = crearGato("negro", 1, true);
  for (const g of [naranja, negro]) g.raiz.scale.setScalar(0.62);
  grupo.add(morena.raiz, clara.raiz, naranja.raiz, negro.raiz);
  morena.raiz.position.set(-SOFA.x, SOFA.asiento, SOFA.z);
  clara.raiz.position.set(SOFA.x, SOFA.asiento, SOFA.z);
  morena.raiz.rotation.y = 0.1;
  clara.raiz.rotation.y = -0.1;
  naranja.raiz.position.set(0, 1.2, -0.6);
  negro.raiz.position.set(0, SOFA.asiento, 0.08);

  function manta(ancho, bulto) {
    const punto = (u, v, out) => {
      const sobre = Math.min(v / 0.55, 1);
      const cuelga = Math.max(0, v - 0.55) / 0.45;
      const alto = (0.15 + 0.05 * sobre + bulto(u)) * (1 - smoothstep(Math.abs(u), 1 - 0.15 / ancho, 1));
      const largo = 0.26 * (1 + 0.1 * Math.sin(u * 5.3 + 1)) + Math.abs(u) ** 3 * 0.05;
      const pliegue = cuelga * (0.016 * Math.sin(u * ancho * 34) + 0.007 * Math.sin(u * ancho * 71 + 1.3)) + sobre * 0.004 * Math.sin(u * ancho * 50);
      return out.set(
        u * (ancho + 0.02 * v) + Math.sign(u) * Math.abs(u) ** 3 * cuelga * 0.03,
        lerp(0.025 + alto, 0.01, smoothstep(cuelga, 0, 0.25)) - cuelga * largo,
        0.13 + sobre * 0.31 + Math.sin(Math.min(1, cuelga * 3) * 1.57) * 0.06 + pliegue,
      );
    };
    const g = new THREE.PlaneGeometry(1, 1, 48, 40);
    const p = g.attributes.position;
    const q = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * 2;
      const v = p.getY(i) + 0.5;
      g.attributes.uv.setXY(i, 0.5 + u * ancho * 2.6, v * 1.9);
      p.setXYZ(i, ...punto(u, v, q).toArray());
    }
    g.computeVertexNormals();
    const m = malla(g, salon.cuadros);
    const n = Math.round(ancho * 70);
    const fleco = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0025, 0.0018, 0.03, 4).translate(0, -0.015, 0), new THREE.MeshStandardMaterial({ color: "#f3e6cc", roughness: 0.9 }), n);
    const o = new THREE.Object3D();
    for (let k = 0; k < n; k++) {
      punto(-1 + (2 * (k + 0.5)) / n, 1, o.position);
      o.rotation.z = Math.sin(k * 2.7) * 0.15;
      o.updateMatrix();
      fleco.setMatrixAt(k, o.matrix);
    }
    m.add(fleco);
    return m;
  }
  if (vale.final) {
    manta(0.84, (u) => 0.03 * Math.cos(Math.abs(u) * 7.5 - 3.7)).position.set(0, SOFA.asiento, SOFA.z + 0.02);
    morena.raiz.position.x = -0.4;
    clara.raiz.position.x = 0.4;
    naranja.raiz.position.set(-0.17, SOFA.asiento - 0.06, 0.12);
    negro.raiz.position.set(0.17, SOFA.asiento - 0.06, 0.12);
    for (const g of [naranja, negro]) g.raiz.scale.setScalar(0.52);
    clara.raiz.rotation.order = "YXZ";
  } else {
    const m = manta(0.33, (u) => 0.025 * Math.cos(u * 9.5 - Math.PI));
    m.position.copy(morena.raiz.position);
    m.rotation.y = 0.05;
  }
  const OBJETIVO = [s.camara.fov, s.camara.near];
  const prologo = !vale.final && vale.prologo ? crearPrologo(s, { textos: vale.prologo, decir, clara, morena, naranja, negro, luces: [luzArbol, luzTele] }) : null;

  const flota = (vale.final ? ["♪", "♥", "♫", "♪", "♥", "♫", "♥"] : []).map((signo, i) => {
    const c = Object.assign(document.createElement("canvas"), { width: 96, height: 96 }).getContext("2d");
    Object.assign(c, { fillStyle: signo === "♥" ? "#ff5f7f" : ["#ffd21f", "#fff6e8"][i % 2], font: "700 78px system-ui, sans-serif", textAlign: "center", textBaseline: "middle" });
    c.fillText(signo + "\uFE0E", 48, 50);
    const map = new THREE.CanvasTexture(c.canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const o = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false }));
    grupo.add(o);
    return { o, i, corazon: signo === "♥" };
  });
  function flotar(reloj) {
    for (const { o, i, corazon } of flota) {
      const u = (reloj * 0.16 + i / flota.length) % 1;
      const enRadio = fase === "radio";
      o.visible = !(enRadio && corazon);
      const x = enRadio ? E.x - 0.2 + Math.sin(i * 2.6) * 0.22 : corazon ? Math.sin(i * 2) * 0.12 : (i % 2 ? 1 : -1) * 0.72;
      o.position.set(x + Math.sin(u * 7 + i) * 0.05, (enRadio ? 1.02 : corazon ? 1.6 : 1.3) + u * 0.7, enRadio ? -0.5 : 0.2);
      o.material.opacity = Math.sin(u * Math.PI);
      o.scale.setScalar((corazon ? 0.11 : 0.15) * (fase === "postal" ? 1.5 : 1));
    }
  }


  const plano = (nombre) => { const { a, desde, ancho, alto } = PLANOS[nombre]; return [...a, ...desde, ancho, alto]; };
  let ahora = plano(vale.final ? "radio" : "tele");
  let meta = plano(vale.final ? "radio" : "teleCerca");
  let ritmo = 0.35;
  let baja = 0;
  let salida = null;
  function encajar() {
    const r = vale.encaje?.();
    const alto = lienzo.clientHeight;
    const ppu = r ? r.height / LOMOS.alto : alto / 1.56;
    const x = r ? primeraCinta(vale.cintas.length) + (lienzo.clientWidth / 2 - r.left) / ppu : E.x;
    const y = r ? LOMOS.base + (r.bottom - alto / 2) / ppu : 2.02;
    return [x, y, LOMOS.frente, 0, 0, 1, 0.01, alto / 2 / ppu];
  }
  const mirar = new THREE.Vector3();
  const dir = new THREE.Vector3();
  function filmarSalon(camara) {
    const [x, y, z, dx, dy, dz, ancho, alto] = ahora;
    const tan = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2));
    const d = Math.max(alto / tan, ancho / (tan * camara.aspect));
    if (salida) baja = salida.baja * (1 - salida.u);
    else baja = damp(baja, ["sofa", "charla", "pregunta"].includes(fase) ? 0.22 : fase === "juntas" || fase === "radio" ? (vale.audio ? 0.08 : 0.28) : fase === "postal" ? 0.12 : 0, 2, 0.016);
    mirar.set(x, y - baja * d * tan, z);
    dir.set(dx, dy, dz).normalize();
    camara.position.copy(mirar).addScaledVector(dir, d);
    camara.lookAt(mirar);
  }
  s.filmar = (camara) => (fase === "prologo" ? prologo.filmar(camara) : filmarSalon(camara));
  const ESCALA_SALON = 2.6;
  const camSalon = new THREE.PerspectiveCamera();
  const [relVentana, ndcVentana, finalP, finalQ, atras] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3()];
  function pintarPortal(entrar, dt, quieto) {
    prologo.filmar(s.camara);
    prologo.enVentana(relVentana, ndcVentana);
    prologo.verSalon(true);
    reloj += dt;
    fase = "tele";
    vivir(dt, quieto);
    fase = "prologo";
    camSalon.copy(s.camara);
    [camSalon.fov, camSalon.near] = OBJETIVO;
    filmarSalon(camSalon);
    finalP.copy(camSalon.position);
    finalQ.copy(camSalon.quaternion);
    camSalon.fov = s.camara.fov;
    camSalon.updateProjectionMatrix();
    camSalon.position.copy(finalP).add(atras.set(0, 0, 1).applyQuaternion(finalQ).multiplyScalar(relVentana.length() * ESCALA_SALON));
    const m = camSalon.projectionMatrix.elements;
    m[8] -= ndcVentana.x;
    m[9] -= ndcVentana.y;
    camSalon.projectionMatrixInverse.copy(camSalon.projectionMatrix).invert();
    prologo.retratar(camSalon);
    prologo.verSalon(false);
  }


  const avisar = (tipo, detail) => lienzo.dispatchEvent(new CustomEvent(tipo, { detail }));
  const lineas = vale.dialogo;
  let fase = vale.final ? "radio" : prologo ? "prologo" : "tele";
  let encendida = false;
  let t = 0;
  let reloj = 0;
  let tCamina = -1;
  let telon = false;
  let i = -1;
  let dicho = null;
  const pasar = (f) => { fase = f; t = 0; };
  const seguir = () => { dicho = decir(lineas[++i]); };

  const anda = { depie: 0, paso: null, manos: null, pesoManos: 0 };
  const APARTA = 0.28;
  const TECLA = new THREE.Vector3(E.x - 0.22, 0.83, -0.6);
  let parado = false;
  function caminar(u, dt) {
    const r = clara.raiz;
    const salto = suaviza(u / 0.65);
    const va = suaviza((u - 0.75) / 3.3);
    anda.depie = smoothstep(u, 0.08, 0.4);
    anda.paso = va > 0 && va < 1 ? (u - 0.75) * 8 : null;
    const bote = anda.paso === null ? 0 : Math.abs(Math.sin(anda.paso)) * 0.025;
    r.position.set(
      lerp(lerp(SOFA.x, SOFA.x + 0.1, salto), E.x + 0.1, va),
      lerp(SOFA.asiento, DE_PIE, salto) + Math.sin(clamp(u / 0.65, 0, 1) * Math.PI) * 0.3 + bote,
      lerp(lerp(SOFA.z, 0.95, salto), -0.22, smoothstep(va, 0.45, 1)));
    const aparta = suaviza((u - 5.0) / 0.9);
    if (aparta > 0) {
      r.position.x += aparta * APARTA;
      if (aparta < 1) anda.paso = (u - 5.0) * 8;
    }
    const rumbo = va <= 0 ? 0 : va < 1 ? lerp(1.6, 2.5, smoothstep(va, 0.4, 0.85)) : lerp(Math.PI * 0.94, Math.PI * 2 - 0.62, smoothstep(u, 5.1, 6.0));
    r.rotation.y = damp(r.rotation.y, rumbo, 8, dt);
    r.rotation.z = anda.paso === null ? 0 : Math.sin(anda.paso) * 0.05;
    anda.manos = [null, TECLA];
    anda.pesoManos = smoothstep(u, 4.05, 4.35) * (1 - smoothstep(u, 4.6, 4.9));
    if (u > 4.4 && !parado) {
      parado = true;
      ruido.tecla();
      ruido.villancico(false);
    }
  }
  function perseguir(u) {
    const r = naranja.raiz;
    const salto = suaviza((u - 0.9) / 0.6);
    const va = clamp((u - 1.6) / 3.1, 0, 1);
    const bote = va > 0 && va < 1 ? Math.abs(Math.sin(va * Math.PI * 6)) * 0.14 : 0;
    r.position.set(
      lerp(lerp(0, 0.9, salto), E.x - 0.72, suaviza(va)),
      lerp(1.2, 0, salto) + Math.sin(salto * Math.PI) * 0.25 + bote,
      lerp(lerp(-0.6, 1.15, salto), 0.1, smoothstep(va, 0.5, 1)));
    r.rotation.y = smoothstep(u, 1.4, 1.8) * lerp(1.5, 2.5, smoothstep(va, 0.8, 1));
    r.rotation.x = bote * -0.8;
  }

  const TELE = new THREE.Vector3(0, 1.45, 3.3);
  const CINTAS = new THREE.Vector3(E.x, 1.75, E.z);
  const caraDe = (p, v) => v.copy(p.raiz.position).setY(p.raiz.position.y + 0.72);
  const [cM, cC] = [new THREE.Vector3(), new THREE.Vector3()];

  const LLEVA = { desde: new THREE.Vector3(E.x + 0.55, DE_PIE, -0.12), hasta: new THREE.Vector3(-0.04, DE_PIE, 0.8) };
  const ENTREGA = { anda: [2.6, 5.9], da: [5.9, 6.6], coge: [6.5, 7.0], sienta: [7.1, 7.8] };
  const REGAZO = new THREE.Vector3(-0.4, 1.02, 0.44);
  const cajaCinta = new THREE.Group();
  if (vale.final) {
    const secreta = (vale.cintas || []).find((c) => c.vale?.tipo === "granada");
    const cinta = secreta ? { ...secreta, ...(secreta.descubierta || {}) } : null;
    const lienzoCaja = Object.assign(document.createElement("canvas"), { width: 400, height: 624 });
    const pinta = lienzoCaja.getContext("2d");
    pinta.fillStyle = cinta?.colores?.[0] || "#c4122f";
    pinta.fillRect(0, 0, 400, 624);
    const tapa = new THREE.CanvasTexture(lienzoCaja);
    tapa.colorSpace = THREE.SRGBColorSpace;
    if (cinta && typeof dibujarPortada === "function") {
      const svg = dibujarPortada(cinta.dibujo, cinta).replace(/var\(--c1\)/g, cinta.colores[0]).replace(/var\(--c2\)/g, cinta.colores[1])
        .replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="624" ');
      const img = new Image();
      img.onload = () => { pinta.drawImage(img, 0, 0, 400, 624); tapa.needsUpdate = true; };
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    }
    malla(new THREE.BoxGeometry(0.17, 0.264, 0.03), new THREE.MeshStandardMaterial({ color: "#f3f5fa", roughness: 0.25, transparent: true, opacity: 0.85 }), cajaCinta);
    const frente = new THREE.Mesh(new THREE.PlaneGeometry(0.162, 0.254), new THREE.MeshStandardMaterial({ map: tapa, roughness: 0.4 }));
    frente.position.z = 0.0155;
    cajaCinta.add(frente);
    grupo.add(cajaCinta);
  }
  const [manoC, manoM, metaM] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const [izqC, derC, izqM, derM, ladoM] = Array.from({ length: 5 }, () => new THREE.Vector3());
  const ANCHO_CAJA = 0.1;
  const entreManos = (p, v) => {
    p.manos[0].getWorldPosition(v);
    p.manos[1].getWorldPosition(manoM);
    return v.add(manoM).multiplyScalar(0.5).add(ladoM.set(Math.sin(p.raiz.rotation.y), 0, Math.cos(p.raiz.rotation.y)).multiplyScalar(0.025));
  };
  const tramo = ([a, b]) => smoothstep(reloj, a, b);

  const SITIOS = [
    [morena, new THREE.Vector3(-0.4, SOFA.asiento, SOFA.z), new THREE.Vector3(-0.36, DE_PIE, 0.74), -1],
    [clara, new THREE.Vector3(0.4, SOFA.asiento, SOFA.z), new THREE.Vector3(0.36, DE_PIE, 0.74), 1],
  ];
  const GATITOS = [
    [naranja, new THREE.Vector3(-0.17, SOFA.asiento - 0.06, 0.12), new THREE.Vector3(-0.8, 0, 0.86), -1],
    [negro, new THREE.Vector3(0.17, SOFA.asiento - 0.06, 0.12), new THREE.Vector3(0.78, 0, 0.86), 1],
  ];
  let fiesta = 0;
  let compas = 0;
  const foco = vale.final ? (() => {
    const c = Object.assign(document.createElement("canvas"), { width: 128, height: 128 }).getContext("2d");
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#ffe2a8");
    g.addColorStop(0.55, "#ffbf6a77");
    g.addColorStop(1, "#ffbf6a00");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    const map = new THREE.CanvasTexture(c.canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    m.position.set(0, 0.03, 0.9);
    m.renderOrder = 2;
    m.visible = false;
    grupo.add(m);
    return m;
  })() : null;
  const CONFETI = 54;
  const confeti = vale.final ? new THREE.InstancedMesh(new THREE.PlaneGeometry(0.024, 0.038), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, opacity: 0, depthWrite: false }), CONFETI) : null;
  const azar = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  if (confeti) {
    const COL = ["#ffd21f", "#ff5f7f", "#5ad1ff", "#7be08a", "#fff6e8", "#c79bff"];
    const col = new THREE.Color();
    for (let i = 0; i < CONFETI; i++) confeti.setColorAt(i, col.set(COL[i % COL.length]));
    confeti.frustumCulled = false;
    confeti.visible = false;
    grupo.add(confeti);
  }
  const papelito = new THREE.Object3D();
  function hacerFiesta(baila, reloj) {
    if (!foco) return;
    foco.visible = confeti.visible = baila > 0.01;
    if (!foco.visible) return;
    foco.material.opacity = baila * (0.5 + 0.12 * Math.abs(Math.sin(compas)));
    confeti.material.opacity = baila;
    for (let i = 0; i < CONFETI; i++) {
      const u = (reloj * (0.07 + azar(i, 1) * 0.05) + azar(i, 2)) % 1;
      papelito.position.set((azar(i, 3) * 2 - 1) * 1.2 + Math.sin(reloj * 1.3 + i) * 0.06, 2.4 - u * 2.4, 0.35 + azar(i, 4) * 1.0);
      papelito.rotation.set(reloj * (2 + azar(i, 5) * 3) + i, reloj * 1.7 + i * 0.7, i);
      papelito.updateMatrix();
      confeti.setMatrixAt(i, papelito.matrix);
    }
    confeti.instanceMatrix.needsUpdate = true;
  }
  const DEJADA = new THREE.Vector3(-0.42, SOFA.asiento + 0.06, 0.3);
  const [manoA, manoB, mirarA] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  let golpes = 0;
  let inicioBaile = null;
  function bailar(dt, quieto) {
    const prepara = quieto ? 1 : smoothstep(t, 1.2, 1.75);
    const sube = quieto ? 1 : smoothstep(t, 1.6, 3.0);
    const mirarse = prepara * (1 - sube);
    const impulso = quieto ? 0 : Math.sin(clamp((t - 1.45) / 1.0, 0, 1) * Math.PI);
    const salto = Math.sin(sube * Math.PI);
    const bpm = vale.pulso?.bpm || 91;
    const enMusica = quieto ? null : vale.musica?.();
    golpes += (dt * bpm) / 60;
    if (enMusica != null && vale.pulso) {
      const debe = ((enMusica - vale.pulso.golpe) * bpm) / 60;
      const falta = debe - golpes;
      golpes = Math.abs(falta) > 1.5 ? debe : golpes + falta * Math.min(1, dt * 3);
    }
    const b = quieto ? 0.8 : golpes * 2 * Math.PI;
    if (inicioBaile === null && t >= 3.0) inicioBaile = Math.ceil(golpes / 8) * 8;
    const enGolpes = inicioBaile === null ? 0 : Math.max(0, golpes - inicioBaile);
    const parte = quieto ? 2 : Math.floor(enGolpes / 8) % 4;
    const enParte = quieto ? 0 : (enGolpes % 8) / 8;
    const baila = quieto ? 1 : smoothstep(t, 2.6, 3.2);
    fiesta = baila;
    compas = b;
    hacerFiesta(baila, quieto ? 1.3 : reloj);
    flotar(quieto ? 1.7 : reloj);
    cajaCinta.position.lerp(DEJADA, Math.min(1, sube * 2));
    cajaCinta.rotation.set(-1.4, 0.3, 0);
    for (const [p, desde, hasta, lado] of SITIOS) {
      const r = p.raiz;
      r.position.lerpVectors(desde, hasta, sube);
      const vaiven = Math.cos(b / 2);
      r.position.x += baila * (parte === 2 ? vaiven * 0.03 : vaiven * 0.07);
      const deLaMano = quieto ? 1 : parte === 2 ? smoothstep(enParte, 0, 0.12) * (1 - smoothstep(enParte, 0.88, 1)) : 0;
      r.position.x += lado * 0.1 * deLaMano * baila;
      r.position.y += salto * 0.16 + baila * Math.abs(Math.sin(b)) * 0.025;
      const vuelta = parte === 3 ? smoothstep(enParte, 0.3, 0.7) * Math.PI * 2 * lado : 0;
      const hacia = parte === 2 ? lado * -0.36 : lado * -0.15;
      r.rotation.set(impulso * 0.16, lado * (-0.12 * (1 - baila) - 0.32 * mirarse) + hacia * baila + vuelta, lado * 0.07 * (1 - prepara) + vaiven * 0.12 * baila, "YXZ");
      r.updateWorldMatrix(true, false);
      const pon = (v, x, y, z) => r.localToWorld(v.set(x, y, z));
      let manos;
      if (parte === 0) {
        const abre = 0.06 + 0.14 * Math.abs(Math.sin(b / 2));
        manos = [pon(manoA, -abre, 0.5, 0.32), pon(manoB, abre, 0.5, 0.32)];
      } else if (parte === 1) {
        const arriba = Math.sin(b / 4) > 0 ? 1 : -1;
        manos = [-1, 1].map((m, i) => m === arriba ? pon(i ? manoB : manoA, m * 0.95, 0.68, 0.36) : pon(i ? manoB : manoA, m * 0.3, 0.12, 0.08));
      } else if (parte === 2) {
        const medio = manoA.set(0, 0.62 + Math.sin(b / 2) * 0.03, 0.86);
        const fuera = pon(manoB, lado * 0.36, 0.3 + Math.sin(b / 2) * 0.05, 0.12);
        manos = lado < 0 ? [fuera, medio] : [medio, fuera];
      } else {
        manos = [pon(manoA, -0.46, 0.5, 0.05), pon(manoB, 0.46, 0.5, 0.05)];
      }
      caraDe(p === morena ? clara : morena, mirarA);
      p.pintar(dt, reloj, {
        objetivo: parte === 2 || mirarse > 0.3 ? mirarA : mirarA.set(0, 0.9, 3),
        cara: "ilusion", feliz: mirarse > 0.5 || (parte === 2 ? enParte > 0.2 && enParte < 0.75 : parte === 3 && enParte > 0.3 && enParte < 0.7),
        inclina: vaiven * 0.08 * baila, quieto,
        depie: smoothstep(sube, 0.2, 0.7), paso: baila > 0 && !quieto ? b : null,
        manos, pesoManos: baila,
      });
    }
    for (const [g, desde, hasta, lado] of GATITOS) {
      const r = g.raiz;
      const u = quieto ? 1 : smoothstep(t, 1.9, 2.9);
      r.position.lerpVectors(desde, hasta, u);
      const s = Math.abs(Math.sin(b / 2 + (lado > 0 ? Math.PI / 2 : 0)));
      const aire = baila * Math.max(0, (s - 0.3) / 0.7);
      const aplasta = baila * Math.max(0, 1 - s / 0.3);
      r.position.y += Math.sin(u * Math.PI) * 0.3 + Math.sqrt(aire) * 0.16;
      const k = lerp(0.52, 0.6, u);
      r.scale.set(k * (1 + aplasta * 0.1), k * (1 - aplasta * 0.14 + aire * 0.07), k * (1 + aplasta * 0.1));
      r.rotation.set(0, lado * -0.35 + (parte === 3 ? smoothstep(enParte, 0.3, 0.7) * Math.PI * 2 * -lado : 0), Math.sin(b / 4) * 0.14 * baila);
      g.pintar(dt, reloj + (lado > 0 ? 3 : 0), {
        objetivo: baila > 0.5 && Math.sin(b * 0.25 + lado * 1.3) > 0.2 ? caraDe(lado < 0 ? morena : clara, mirarA) : mirarA.set(0, 0.6, 3),
        habla: 0, cara: "ilusion", feliz: Math.sin(b * 0.5 + lado) > 0, inclina: Math.sin(b) * 0.15, rapidez: 4, quieto,
        meneo: 1 + baila * 1.6,
      });
    }
  }

  function acurrucar(dt, quieto) {
    if (fase === "postal" && (quieto || t > 1.2)) return bailar(dt, quieto);
    const vaiven = quieto ? 0 : Math.sin(reloj * 1.5) * 0.018;
    const rato = quieto ? 0.9 : (reloj * 0.1) % 1;
    flotar(quieto ? 1.7 : reloj);
    caraDe(morena, cM);
    caraDe(clara, cC);
    const anda = quieto ? 1 : tramo(ENTREGA.anda);
    const da = quieto ? 1 : tramo(ENTREGA.da);
    const coge = quieto ? 1 : tramo(ENTREGA.coge);
    const sienta = quieto ? 1 : tramo(ENTREGA.sienta);
    const llegando = sienta < 1;
    morena.raiz.rotation.set(0, lerp(0.3, 0.12, sienta), (-0.07 + vaiven) * sienta);
    metaM.copy(coge > 0 ? REGAZO : cajaCinta.position);
    const yM = morena.raiz.rotation.y;
    ladoM.set(Math.cos(yM), 0, -Math.sin(yM)).multiplyScalar(ANCHO_CAJA);
    izqM.copy(metaM).sub(ladoM);
    derM.copy(metaM).add(ladoM);
    morena.pintar(dt, reloj, {
      objetivo: llegando ? (coge > 0 ? cajaCinta.position : cC) : rato > 0.45 && rato < 0.6 ? cajaCinta.position : TELE,
      inclina: -0.17 * sienta, feliz: !llegando && rato < 0.72 && !(rato > 0.45 && rato < 0.6),
      cara: coge > 0 && sienta < 0.5 ? "sorpresa" : "ilusion", quieto,
      manos: [izqM, derM], pesoManos: Math.max(da * 0.9, coge),
    });
    if (llegando) {
      const r = clara.raiz;
      const p = r.position;
      p.lerpVectors(LLEVA.desde, LLEVA.hasta, anda);
      const andando = anda > 0 && anda < 1 && !quieto;
      if (andando) p.y += Math.abs(Math.sin(reloj * 8)) * 0.025;
      const sentada = new THREE.Vector3(0.4, SOFA.asiento, SOFA.z);
      p.lerp(sentada, sienta);
      p.y += Math.sin(sienta * Math.PI) * 0.22;
      r.rotation.set(0, anda <= 0 ? -0.6 : anda < 1 ? -1.25 : lerp(lerp(-1.25, -0.75, da), -0.12, sienta), 0);
      const x0 = lerp(0, -0.05, da), y0 = lerp(0.2, 0.26, da), z0 = lerp(0.22, 0.32, da);
      clara.raiz.localToWorld(izqC.set(x0 - ANCHO_CAJA, y0, z0));
      clara.raiz.localToWorld(derC.set(x0 + ANCHO_CAJA, y0, z0));
      clara.pintar(dt, reloj, {
        objetivo: coge > 0.5 ? cM : da > 0 ? cM : cajaCinta.position, inclina: -0.06, cara: "ilusion", feliz: coge > 0.6, quieto,
        depie: 1 - smoothstep(sienta, 0.2, 0.8), paso: andando ? reloj * 8 : null,
        manos: [izqC, derC], pesoManos: 1 - coge,
      });
    } else {
      clara.raiz.position.set(0.4, SOFA.asiento, SOFA.z);
      clara.raiz.rotation.set(0, -0.12, 0.07 + vaiven);
      clara.pintar(dt, reloj, { objetivo: rato > 0.3 && rato < 0.5 ? cM : TELE, inclina: 0.17, feliz: rato < 0.26 || rato > 0.55, cara: "ilusion", quieto });
    }
    entreManos(clara, manoC);
    entreManos(morena, metaM);
    cajaCinta.position.copy(manoC).lerp(metaM, coge);
    cajaCinta.rotation.set(lerp(-0.2, -0.55, coge), lerp(clara.raiz.rotation.y, 0.35, coge), 0);
    naranja.pintar(dt, reloj, { objetivo: TELE, habla: 0, cara: "normal", feliz: rato < 0.8, inclina: -0.12 + vaiven * 2, rapidez: 4, quieto });
    negro.pintar(dt, reloj + 3, { objetivo: TELE, habla: 0, cara: "normal", feliz: rato > 0.4 && rato < 0.9, inclina: 0.1 - vaiven * 2, rapidez: 4, quieto });
  }

  const VILLANCICO_TRAS = 2.5;
  let esperaVillancico = 0;
  let primero = true;
  function alPintar(dt) {
    const quieto = dt > 1;
    if (primero) { primero = false; dt = Math.min(dt, 0.016); }
    if (fase === "prologo") {
      const listo = prologo.pintar(dt, quieto);
      const entrar = prologo.asoma();
      if (entrar !== null) pintarPortal(entrar, dt, quieto);
      if (!listo) return;
      prologo.quitar();
      pasar("tele");
      const resto = ruido.restoPrologo?.() ?? 0;
      esperaVillancico = resto > 0 ? Math.max(0.8, resto - 1.5) : VILLANCICO_TRAS;
    }
    if (esperaVillancico > 0) {
      esperaVillancico -= dt;
      if (esperaVillancico <= 0) ruido.villancico(encendida && !parado);
    }
    reloj += dt;
    t += dt;
    if (vale.final && !telon && reloj > 0.25) { telon = true; avisar("ambiente", "maqueta salon casa"); }
    if (fase === "radio" && t > 3.1) {
      pasar("lleva");
      meta = plano("salon");
      ritmo = 1.1;
    }
    if (fase === "lleva" && t > 3.9) {
      pasar("juntas");
      meta = plano("juntas");
      ritmo = 0.9;
    }
    if (fase === "juntas" && t > 5.5) {
      pasar("postal");
      meta = plano("postal");
      ritmo = 0.6;
      avisar("ambiente", "maqueta salon casa postal");
      avisar("paso", 1);
    }
    if (fase === "tele" && t > (prologo ? 4.5 : 3.3)) {
      pasar("sofa");
      ahora = plano("salon");
      meta = plano("sofa");
      ritmo = 1.1;
    } else if (fase === "sofa" && t > 2.8) {
      pasar("charla");
      seguir();
    } else if (fase === "camina") {
      if (t > 0.5) {
        meta = plano("estanteria");
        meta[0] = Math.min(meta[0], clara.raiz.position.x + 0.55);
        ritmo = 3;
      }
      if (t > 4.9) {
        pasar("pregunta");
        meta = plano("lomos");
        ritmo = 1.5;
        ruido.pillada();
        avisar("paso", 1);
      }
    } else if (fase === "entra") {
      salida.u = quieto ? 1 : suaviza(t / 1.9);
      const va = suaviza(t / 1.1);
      clara.raiz.position.x = E.x + 0.1 + APARTA + va * (0.95 - APARTA);
      anda.paso = va > 0 && va < 1 && !quieto ? t * 8 : null;
      if (t > 2) { pasar("fin"); avisar("fin"); }
    }
    vivir(dt, quieto);
  }

  function vivir(dt, quieto) {
    ahora = salida ? salida.de.map((v, k) => lerp(v, salida.a[k], salida.u)) : ahora.map((v, k) => damp(v, meta[k], ritmo, dt));
    salon.pintar(quieto ? 0 : reloj, { haciaTele: fase === "tele", aviso: fase === "pregunta", fiesta: fase === "postal" ? fiesta : 0, compas });
    brilloPelo.value = damp(brilloPelo.value, fase === "tele" ? 0.7 : 0, 3, quieto ? 1 : 1 / 60);
    luzTele.intensity = 3.2 + (quieto ? 0 : Math.sin(reloj * 9) * 0.5 + Math.sin(reloj * 23) * 0.4);

    if (vale.final) return acurrucar(dt, quieto);

    const va = tCamina >= 0;
    if (va && !salida) {
      tCamina += dt;
      caminar(tCamina, dt);
      perseguir(tCamina);
    }
    const charla = fase === "charla";
    const linea = charla ? lineas[i] : null;
    const boca = apertura(dicho);
    caraDe(morena, cM);
    caraDe(clara, cC);
    const suya = (nombre) => linea?.gato === nombre;
    const cara = (nombre) => (linea ? (suya(nombre) ? linea.cara : linea.caraOtro) : "normal");
    morena.raiz.rotation.y = damp(morena.raiz.rotation.y, va ? 0.3 : charla ? (suya("morena") ? 0.46 : 0.38) : 0.1, 3, dt);
    if (!va) clara.raiz.rotation.y = damp(clara.raiz.rotation.y, charla ? (suya("clara") ? -0.5 : -0.42) : -0.1, 3, dt);
    morena.pintar(dt, reloj, {
      objetivo: charla || va ? cC : TELE, habla: suya("morena") ? boca : 0, quieto,
      cara: va ? "pillo" : cara("morena"), inclina: suya("morena") ? 0.1 : 0, feliz: tCamina > 1,
    });
    clara.pintar(dt, reloj, {
      objetivo: tCamina > 3.9 && tCamina < 4.7 ? TECLA : tCamina > 0.7 ? CINTAS : charla ? cM : TELE, habla: suya("clara") ? boca : 0, quieto,
      cara: cara("clara"), inclina: suya("clara") ? -0.08 : 0, ...anda,
    });
    const interes = va ? cC : charla ? (suya("morena") ? cM : cC) : TELE;
    naranja.pintar(dt, reloj, { objetivo: tCamina > 4.4 ? CINTAS : interes, habla: 0, cara: va ? "ilusion" : "normal", feliz: false, inclina: 0, rapidez: 4, quieto });
    negro.pintar(dt, reloj + 3, { objetivo: interes, habla: 0, cara: "normal", feliz: tCamina > 2.2, inclina: 0.06, rapidez: 4, quieto });
  }

  return {
    activar(si) {
      if (si) relleno.value = 0.3;
      encendida = si;
      if (!vale.final) ruido.villancico(si && !parado && fase !== "prologo" && esperaVillancico <= 0);
      s.activar(si);
    },
    calentar: s.calentar,
    quitar() {
      if (fase === "prologo") prologo.quitar(false);
      ruido.villancico(false);
      s.activar(false);
      relleno.value = 0.52;
      s.renderer.dispose();
      s.renderer.forceContextLoss();
    },
    responder() {},
    foto(ancho = 1000, alto = 1180) {
      const r = s.renderer;
      const [antes, tam] = [r.getPixelRatio(), r.getSize(new THREE.Vector2())];
      const k = 1.5;
      const cam = new THREE.PerspectiveCamera(s.camara.fov, ancho / alto, s.camara.near, s.camara.far);
      s.filmar(cam);
      r.setPixelRatio(1);
      r.setSize(ancho * k, alto * k, false);
      r.shadowMap.needsUpdate = true;
      r.render(escena, cam);
      const foto = Object.assign(document.createElement("canvas"), { width: ancho, height: alto });
      const c = foto.getContext("2d");
      c.imageSmoothingQuality = "high";
      c.drawImage(r.domElement, 0, 0, ancho, alto);
      r.setPixelRatio(antes);
      r.setSize(tam.x, tam.y, false);
      s.filmar(s.camara);
      r.render(escena, s.camara);
      return foto;
    },
    tocar(conBoton) {
      if (vale.final) {
        if (fase === "postal" && conBoton) avisar("postal");
        return false;
      }
      if (fase === "prologo") prologo.tocar();
      else if (fase === "tele") t = 9;
      else if (fase === "charla" && dicho) {
        if (dicho.escribiendo) dicho.completar();
        else if (i < lineas.length - 1) seguir();
        else {
          decir(null);
          dicho = null;
          pasar("camina");
          tCamina = 0;
          ruido.patitas();
          avisar("paso", 0);
        }
      } else if (fase === "pregunta") {
        pasar("entra");
        const [x, y, z, dx, dy, dz, ancho, alto] = ahora;
        const d = Math.max(alto, ancho / s.camara.aspect);
        salida = { de: [x, y, z, dx, dy, dz, 0.01, d], a: encajar(), baja, u: 0 };
        ruido.idea();
        avisar("paso", 0);
      }
      return false;
    },
  };
}
