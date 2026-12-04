// El salón navideño de la intro: paredes, sofá, ventana con nieve, árbol, tele y la estantería de las cintas.
import * as THREE from "three";
import { crearAzar } from "./escena3d.js";
import { RoundedBoxGeometry } from "./three/RoundedBoxGeometry.js";

export const ESTANTERIA = { x: 3.1, z: -0.72 };
const E = ESTANTERIA;
const ROJO = "#d42a3c";
const CREMA = "#fff6e8";
const VERDE = "#1f7a4d";
const AMARILLO = "#ffd21f";
const COLORES = [AMARILLO, "#ff5a4d", "#4fc3ff", "#6be08a", "#ff8fd0"];

// flores: en vez de la flor de Pascua, el jarrón con el ramo.
export function crearSalon({ grupo, malla }, cintas, flores) {
  const azar = crearAzar(12);
  const mate = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
  const caja = (w, h, d, r, m, x, y, z, padre = grupo) => malla(new RoundedBoxGeometry(w, h, d, 3, r), m, padre, x, y, z);
  const lienzoDe = (w, h, pintar, repetir) => {
    const c = Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d");
    pintar(c);
    const t = new THREE.CanvasTexture(c.canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    if (repetir) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(...repetir);
    }
    return t;
  };
  const lamina = (w, h, m, z, padre) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    p.position.z = z;
    padre.add(p);
    return p;
  };

  /* ---------- Habitación ---------- */

  const madera = lienzoDe(512, 512, (c) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = ["#b9784a", "#ad6d42", "#c08153", "#b27347"][i % 4];
      c.fillRect(0, i * 64, 512, 64);
      for (let k = 0; k < 9; k++) {
        c.strokeStyle = "rgba(80, 38, 18, 0.14)";
        c.lineWidth = azar(1, 3);
        const y = i * 64 + azar(6, 58);
        c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(170, y + azar(-5, 5), 340, y + azar(-5, 5), 512, y); c.stroke();
      }
      c.fillStyle = "rgba(60, 25, 12, 0.5)";
      c.fillRect(0, i * 64, 512, 2);
      c.fillRect((i % 2) * 250 + 60, i * 64, 2, 64);
    }
  }, [4, 4]);
  malla(new THREE.PlaneGeometry(12, 10).rotateX(-Math.PI / 2), mate("#ffffff", { map: madera, roughness: 0.6 }), grupo, 1, 0, 1).castShadow = false;
  const matPared = mate("#ffffff", { map: lienzoDe(256, 256, (c) => {
    c.fillStyle = "#34407a";
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#3b4886";
    for (let x = 0; x < 256; x += 64) c.fillRect(x, 0, 32, 256);
  }, [9, 1]) });
  const fondo = new THREE.Group(); // la pared del sofá, que estorba cuando se mira hacia la tele
  const delante = new THREE.Group(); // la pared de la tele
  grupo.add(fondo, delante);
  malla(new THREE.PlaneGeometry(12, 5.4), matPared, fondo, 1, 2.7, -0.95).castShadow = false;
  caja(12, 0.16, 0.05, 0.015, mate("#f4ead8"), 1, 0.08, -0.92, fondo);
  malla(new THREE.PlaneGeometry(12, 5.4).rotateY(Math.PI), matPared, delante, 1, 2.7, 3.7).castShadow = false;
  malla(new THREE.CylinderGeometry(1.45, 1.45, 0.025, 64), mate("#f6ead6"), grupo, 0, 0.013, 1.35);
  malla(new THREE.TorusGeometry(1.28, 0.03, 8, 80).rotateX(Math.PI / 2).scale(1, 0.3, 1), mate(ROJO), grupo, 0, 0.028, 1.35).castShadow = false;

  /* ---------- Sofá ---------- */

  const tela = mate("#e3a13a");
  const tela2 = mate("#edb04c");
  const pata = mate("#6b3f26");
  caja(2.5, 0.34, 1.0, 0.1, tela, 0, 0.28, -0.05);
  for (const x of [-0.53, 0.53]) {
    caja(1.05, 0.2, 0.92, 0.085, tela2, x, 0.5, 0.02);
    caja(1.05, 0.66, 0.26, 0.11, tela2, x, 0.93, -0.42).rotation.x = -0.12;
  }
  caja(2.4, 0.95, 0.24, 0.11, tela, 0, 0.75, -0.62);
  for (const x of [-1.2, 1.2]) caja(0.27, 0.62, 1.02, 0.12, tela, x, 0.48, -0.04);
  for (const x of [-1.1, 1.1]) for (const z of [-0.4, 0.35]) malla(new THREE.CylinderGeometry(0.035, 0.025, 0.12, 12), pata, grupo, x, 0.06, z);
  const cojin = caja(0.36, 0.36, 0.15, 0.07, mate(ROJO), -0.98, 0.78, -0.18);
  cojin.rotation.set(-0.25, 0.35, 0.2);
  const copo = lienzoDe(128, 128, (c) => {
    Object.assign(c, { strokeStyle: CREMA, lineWidth: 7, lineCap: "round" });
    c.translate(64, 64);
    for (let i = 0; i < 6; i++) {
      c.rotate(Math.PI / 3);
      c.beginPath();
      c.moveTo(0, 0); c.lineTo(0, 46);
      c.moveTo(0, 28); c.lineTo(13, 40);
      c.moveTo(0, 28); c.lineTo(-13, 40);
      c.stroke();
    }
  });
  lamina(0.26, 0.26, mate("#ffffff", { map: copo, transparent: true }), 0.077, cojin);

  /* ---------- Ventana con nieve ---------- */

  const nieve = [1, 0.6].map((k, i) => lienzoDe(256, 256, (c) => {
    c.fillStyle = "#fff";
    for (let n = 0; n < 34; n++) {
      c.globalAlpha = azar(0.5, 1) * k;
      c.beginPath(); c.arc(azar(5, 251), azar(5, 251), azar(1.5, 4) * (i ? 0.7 : 1.2), 0, 7); c.fill();
    }
  }, [1, 1]));
  const ventana = new THREE.Group();
  ventana.position.set(0, 2.5, -0.93);
  fondo.add(ventana);
  const noche = lienzoDe(256, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#0f1640");
    g.addColorStop(1, "#4a5aa0");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#fff3cf";
    c.beginPath(); c.arc(190, 58, 20, 0, 7); c.fill();
    for (const [x, w, h] of [[-10, 70, 70], [56, 60, 104], [112, 76, 60], [184, 80, 88]]) {
      c.fillStyle = "#26305f";
      c.fillRect(x, 256 - h, w, h);
      c.fillStyle = "#f5f8ff";
      c.fillRect(x - 3, 250 - h, w + 6, 9);
      c.fillStyle = "#ffc765";
      for (let a = x + 10; a < x + w - 12; a += 20) for (let b = 270 - h; b < 246; b += 24) if (azar() < 0.6) c.fillRect(a, b, 9, 12);
    }
  });
  lamina(1.3, 1.2, new THREE.MeshBasicMaterial({ map: noche }), 0.002, ventana);
  nieve.forEach((map, i) => lamina(1.3, 1.2, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }), 0.006 + i * 0.003, ventana));
  const marco = mate(CREMA, { roughness: 0.6 });
  for (const x of [-0.66, 0, 0.66]) caja(x ? 0.09 : 0.045, 1.3, 0.07, 0.015, marco, x, 0, 0.03, ventana);
  for (const y of [-0.61, 0.05, 0.61]) caja(1.4, y === 0.05 ? 0.045 : 0.09, 0.07, 0.015, marco, 0, y, 0.03, ventana);
  caja(1.56, 0.06, 0.2, 0.02, marco, 0, -0.67, 0.08, ventana);

  /* ---------- Luces de colores ---------- */

  const bombillas = COLORES.map((c) => new THREE.MeshBasicMaterial({ color: c }));
  const gBombilla = new THREE.SphereGeometry(0.028, 12, 10).scale(1, 1.35, 1);
  const cable = mate("#1d4a36");
  let cuenta = 0;
  function guirnalda(puntos, cada, padre) {
    const curva = new THREE.CatmullRomCurve3(puntos.map((p) => new THREE.Vector3(...p)));
    const largo = curva.getLength();
    padre.add(new THREE.Mesh(new THREE.TubeGeometry(curva, Math.round(largo * 18), 0.007, 5), cable));
    for (let d = cada / 2; d < largo; d += cada) {
      const b = new THREE.Mesh(gBombilla, bombillas[cuenta++ % 5]);
      curva.getPointAt(d / largo, b.position);
      b.position.y -= 0.035;
      padre.add(b);
    }
  }
  guirnalda([[-2.4, 3.6, -0.88], [-1.7, 3.25, -0.86], [-0.85, 3.42, -0.88], [0, 3.22, -0.82], [0.85, 3.42, -0.88], [1.8, 3.15, -0.86], [2.7, 3.4, -0.88], [3.6, 3.1, -0.86], [4.6, 3.4, -0.88]], 0.19, fondo);

  /* ---------- Árbol ---------- */

  const arbol = new THREE.Group();
  arbol.position.set(-1.75, 0, -0.1);
  grupo.add(arbol);
  malla(new THREE.CylinderGeometry(0.21, 0.16, 0.3, 24), mate(ROJO), arbol, 0, 0.15, 0);
  malla(new THREE.CylinderGeometry(0.06, 0.07, 0.4, 12), pata, arbol, 0, 0.4, 0);
  const bolaG = new THREE.SphereGeometry(0.055, 18, 14);
  const bolasM = [ROJO, AMARILLO, "#f6ead6"].map((c) => mate(c, { roughness: 0.18, metalness: 0.35 }));
  [[0.72, 0.8, 0.82, "#1f6b45"], [0.6, 0.72, 1.2, "#25774d"], [0.46, 0.64, 1.56, "#2c8456"], [0.31, 0.52, 1.88, "#34915f"]].forEach(([r, h, y, verde], i) => {
    const g = new THREE.ConeGeometry(r, h, 44, 1);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { // el borde, ondulado
      const radio = Math.hypot(p.getX(k), p.getZ(k));
      if (p.getY(k) > 0 || radio < 0.01) continue;
      const onda = Math.cos(Math.atan2(p.getZ(k), p.getX(k)) * 11);
      p.setXYZ(k, p.getX(k) * (1 + 0.08 * onda), p.getY(k) - 0.05 * onda, p.getZ(k) * (1 + 0.08 * onda));
    }
    g.computeVertexNormals();
    malla(g, mate(verde), arbol, 0, y, 0);
    for (let k = 0; k < 9 - i; k++) {
      const a = (k / (9 - i)) * Math.PI * 2 + i * 0.5;
      malla(bolaG, bolasM[(k + i) % 3], arbol, Math.cos(a) * r * 0.93, y - h / 2 + 0.03, Math.sin(a) * r * 0.93);
    }
    for (let k = 0; k < 13 - i * 2; k++) {
      const a = (k / (13 - i * 2)) * Math.PI * 2 + i;
      const b = new THREE.Mesh(gBombilla, bombillas[(k + i) % 5]);
      b.position.set(Math.cos(a) * r * 0.66, y - h * 0.14, Math.sin(a) * r * 0.66);
      arbol.add(b);
    }
  });
  const estrella = new THREE.Shape(Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    return new THREE.Vector2(Math.cos(a), Math.sin(a)).multiplyScalar(i % 2 ? 0.065 : 0.15);
  }));
  malla(new THREE.ExtrudeGeometry(estrella, { depth: 0.03, bevelSize: 0.01, bevelThickness: 0.01 }), mate(AMARILLO, { emissive: "#ffb000", emissiveIntensity: 0.8 }), arbol, 0, 2.24, -0.015);
  for (const [x, z, t, papel, lazo, giro] of [[0.55, 0.62, 0.34, "#4fc3ff", CREMA, 0.3], [0.1, 0.85, 0.26, CREMA, ROJO, -0.2], [-0.5, 0.7, 0.38, ROJO, AMARILLO, 0.1]]) {
    const r = new THREE.Group();
    r.position.set(x, t * 0.4, z);
    r.rotation.y = giro;
    arbol.add(r);
    const cinta = mate(lazo, { roughness: 0.4 });
    caja(t, t * 0.8, t, 0.015, mate(papel), 0, 0, 0, r);
    caja(t * 1.02, t * 0.82, t * 0.16, 0.008, cinta, 0, 0, 0, r);
    caja(t * 0.16, t * 0.82, t * 1.02, 0.008, cinta, 0, 0, 0, r);
    for (const q of [-1, 1]) malla(new THREE.TorusGeometry(t * 0.13, t * 0.035, 8, 20), cinta, r, q * t * 0.12, t * 0.5, 0).rotation.y = q * 0.5;
  }

  /* ---------- Tele: una chimenea con villancicos ---------- */

  const cTele = Object.assign(document.createElement("canvas"), { width: 256, height: 144 }).getContext("2d");
  const pantalla = new THREE.CanvasTexture(cTele.canvas);
  pantalla.colorSpace = THREE.SRGBColorSpace;
  function pintarTele(t) {
    const c = cTele;
    c.fillStyle = "#2a1020";
    c.fillRect(0, 0, 256, 144);
    c.fillStyle = "#7a3f34";
    for (let y = 0; y < 144; y += 12) for (let x = -26; x < 256; x += 26) c.fillRect(x + ((y / 12) % 2) * 13, y, 24, 10);
    c.fillStyle = "#150709";
    c.beginPath(); c.roundRect(58, 34, 140, 124, [40, 40, 0, 0]); c.fill();
    c.fillStyle = CREMA;
    c.fillRect(40, 20, 176, 9);
    [ROJO, VERDE, ROJO, VERDE].forEach((k, i) => { // calcetines
      c.fillStyle = k;
      c.fillRect(62 + i * 36, 29, 13, 22);
      c.fillRect(62 + i * 36, 43, 20, 9);
      c.fillStyle = "#fff";
      c.fillRect(60 + i * 36, 27, 17, 6);
    });
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 22; i++) {
      const v = (t * (0.7 + (i % 5) * 0.12) + i * 0.37) % 1;
      const x = 128 + Math.sin(i * 2.4) * 40 * (1 - v * 0.6) + Math.sin(t * 5 + i) * 4;
      const y = 128 - v * 70;
      const r = 20 * (1 - v) + 3;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, v < 0.35 ? "#ffd27a" : "#ff8a2e");
      g.addColorStop(1, "#ff5a0000");
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    c.globalCompositeOperation = "source-over";
    c.fillStyle = "#5a2d18";
    c.beginPath(); c.roundRect(84, 124, 88, 12, 6); c.fill();
    c.fillStyle = "#fff";
    c.font = "700 22px system-ui";
    for (let i = 0; i < 4; i++) {
      const v = (t * 0.22 + i / 4) % 1;
      c.globalAlpha = Math.sin(v * Math.PI);
      c.fillText(i % 2 ? "♪" : "♫", 18 + (i % 2) * 202 + Math.sin(t * 2 + i) * 5, 130 - v * 100);
    }
    c.globalAlpha = 1;
    pantalla.needsUpdate = true;
  }
  pintarTele(0);
  const negro = mate("#15171c", { roughness: 0.4 });
  caja(2.2, 0.42, 0.42, 0.04, mate("#8a5535"), 0, 0.26, 3.3, delante);
  caja(1.92, 1.12, 0.07, 0.03, negro, 0, 1.78, 3.3, delante);
  const cristal = lamina(1.8, 1.01, new THREE.MeshBasicMaterial({ map: pantalla }), 3.26, delante);
  cristal.position.y = 1.78;
  cristal.rotation.y = Math.PI;
  guirnalda([[-2, 2.95, 3.62], [-1, 2.6, 3.6], [0, 2.8, 3.62], [1, 2.6, 3.6], [2, 2.95, 3.62]], 0.2, delante);

  /* ---------- Estantería con las cintas ---------- */

  const laton = mate("#ffd36b", { metalness: 0.8, roughness: 0.3 });
  const oscuro = mate("#1b1d22");
  caja(1.5, 0.72, 0.42, 0.04, mate("#8a5535", { roughness: 0.6 }), E.x, 0.42, -0.7, fondo);
  for (const l of [-1, 1]) {
    caja(0.66, 0.56, 0.02, 0.02, mate("#a0663f", { roughness: 0.6 }), E.x + l * 0.36, 0.43, -0.485, fondo);
    malla(new THREE.SphereGeometry(0.022, 12, 10), laton, fondo, E.x + l * 0.07, 0.46, -0.465);
    for (const z of [-0.85, -0.55]) malla(new THREE.CylinderGeometry(0.025, 0.02, 0.08, 10), pata, fondo, E.x + l * 0.66, 0.04, z);
    malla(new THREE.CylinderGeometry(0.083, 0.083, 0.012, 28).rotateX(Math.PI / 2), oscuro, fondo, E.x - 0.2 + l * 0.2, 0.9, -0.622);
  }
  // Radiocasete
  caja(0.62, 0.26, 0.15, 0.045, mate("#f3efe6", { roughness: 0.5 }), E.x - 0.2, 0.91, -0.7, fondo);
  caja(0.17, 0.09, 0.012, 0.005, oscuro, E.x - 0.2, 0.92, -0.622, fondo);
  // El frontal comparte una sola textura: rejillas, sintonizador, cinta y teclas.
  // Se dibuja una vez; el acercamiento no añade trabajo en cada fotograma.
  const frontalRadio = lienzoDe(1024, 420, (c) => {
    c.fillStyle = "#eeeae1";
    c.fillRect(0, 0, 1024, 420);
    for (const x of [190, 834]) {
      c.fillStyle = "#bbbcb6";
      c.beginPath(); c.arc(x, 220, 166, 0, 7); c.fill();
      c.fillStyle = "#272a30";
      c.beginPath(); c.arc(x, 220, 151, 0, 7); c.fill();
      c.save();
      c.beginPath(); c.arc(x, 220, 143, 0, 7); c.clip();
      c.fillStyle = "#777b80";
      for (let a = -140; a <= 140; a += 13) for (let b = -140; b <= 140; b += 13) {
        c.beginPath(); c.arc(x + a, 220 + b, 2.7, 0, 7); c.fill();
      }
      c.restore();
      c.fillStyle = "#191d23";
      c.beginPath(); c.arc(x, 220, 44, 0, 7); c.fill();
    }
    c.fillStyle = "#1b2028";
    c.fillRect(380, 40, 264, 52);
    c.strokeStyle = "#d2d7c6";
    c.lineWidth = 2;
    for (let x = 390; x < 640; x += 13) { c.beginPath(); c.moveTo(x, 54); c.lineTo(x, x % 2 ? 68 : 79); c.stroke(); }
    c.fillStyle = "#e94d42"; c.fillRect(526, 45, 4, 43);
    c.strokeStyle = "#a5a9aa"; c.lineWidth = 9; c.strokeRect(382, 116, 260, 184);
    c.fillStyle = "#252b33"; c.fillRect(387, 121, 250, 174);
    c.fillStyle = "#c9c4b8"; c.fillRect(412, 150, 200, 104);
    for (const x of [460, 564]) {
      c.fillStyle = "#3b302b"; c.beginPath(); c.arc(x, 210, 31, 0, 7); c.fill();
      c.fillStyle = "#eeeae1"; c.beginPath(); c.arc(x, 210, 14, 0, 7); c.fill();
    }
    c.fillStyle = "#327a59"; c.fillRect(412, 156, 200, 16);
    for (let i = 0; i < 4; i++) {
      c.fillStyle = i === 0 ? "#23794e" : "#d6d7d1";
      c.fillRect(380 + i * 68, 332, 58, 45);
    }
    c.fillStyle = "#fff"; c.beginPath(); c.moveTo(400, 341); c.lineTo(400, 367); c.lineTo(420, 354); c.fill();
    c.fillStyle = "#353a40"; c.fillRect(470, 343, 7, 23); c.fillRect(483, 343, 7, 23);
  });
  const frontal = lamina(0.57, 0.224, mate("#fff", { map: frontalRadio, roughness: 0.5 }), -0.607, fondo);
  frontal.position.set(E.x - 0.2, 0.91, -0.607);
  malla(new THREE.TorusGeometry(0.2, 0.013, 8, 30, Math.PI).scale(1, 0.4, 1), oscuro, fondo, E.x - 0.2, 1.03, -0.7);
  if (flores) {
    const ramo = new THREE.TextureLoader().load("css/jarron.webp");
    ramo.colorSpace = THREE.SRGBColorSpace;
    const jarron = lamina(0.36, 0.414, new THREE.MeshBasicMaterial({ map: ramo, transparent: true, color: "#e8d6cc" }), -0.62, fondo);
    jarron.position.x = E.x + 0.45;
    jarron.position.y = 0.98;
  }
  // Flor de Pascua
  if (!flores) malla(new THREE.CylinderGeometry(0.085, 0.065, 0.13, 20), mate(AMARILLO), fondo, E.x + 0.47, 0.845, -0.7);
  const gHoja = new THREE.SphereGeometry(0.075, 10, 8).scale(0.42, 0.12, 1).translate(0, 0, 0.065);
  const hojas = [mate(VERDE), mate(ROJO)];
  for (let i = 0; i < (flores ? 0 : 18); i++) {
    const piso = i < 7 ? 0 : i < 13 ? 1 : 2;
    malla(gHoja, hojas[Math.min(piso, 1)], fondo, E.x + 0.47, 0.96 + [0, 0.03, 0.05][piso], -0.7).rotation.set(piso === 2 ? -0.7 : -0.15, i * 2.4, 0, "YXZ");
  }
  // La balda, con las mismas cintas que luego caen en la de verdad
  caja(1.4, 0.045, 0.26, 0.015, marco, E.x, 1.36, -0.81, fondo);
  // Un atlas para todos los lomos, con los títulos reales del contenido cifrado.
  const etiquetas = lienzoDe(Math.max(1, cintas.length) * 128, 768, (c) => {
    cintas.forEach((cinta, i) => {
      const [a, b] = cinta.colores;
      const x = i * 128;
      c.fillStyle = a; c.fillRect(x, 0, 128, 768);
      c.fillStyle = b; c.fillRect(x, 652, 128, 116);
      c.fillStyle = "#ffffff50"; c.fillRect(x + 2, 0, 5, 768);
      c.save();
      c.translate(x + 62, 28); c.rotate(Math.PI / 2);
      const [r, g, az] = [1, 3, 5].map((k) => parseInt(a.slice(k, k + 2), 16));
      c.fillStyle = r * 0.299 + g * 0.587 + az * 0.114 > 140 ? "#111216" : "#fff";
      c.font = '800 48px "Cabinet Grotesk", system-ui, sans-serif';
      c.textBaseline = "middle";
      c.fillText(cinta.lomoVacio ? "" : cinta.titulo, 0, 0, 602);
      c.restore();
    });
  });
  const carasLomo = mate("#fff", { map: etiquetas, roughness: 0.45 });
  cintas.forEach(({ colores: [a, b] }, i) => {
    const ultima = i === cintas.length - 1;
    const g = new THREE.Group();
    g.position.set(E.x + (i - (cintas.length - 1) / 2) * 0.069 + (ultima ? 0.03 : 0), 1.385, -0.76);
    g.rotation.z = ultima ? 0.08 : 0;
    fondo.add(g);
    caja(0.066, 0.33, 0.12, 0.004, mate(a, { roughness: 0.4 }), 0, 0.225, 0, g);
    caja(0.066, 0.06, 0.12, 0.004, mate(b, { roughness: 0.4 }), 0, 0.031, 0, g);
    const frente = new THREE.PlaneGeometry(0.066, 0.39);
    const uv = frente.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setX(k, (i + uv.getX(k)) / cintas.length);
    malla(frente, carasLomo, g, 0, 0.195, 0.063).castShadow = false;
  });
  guirnalda([[E.x - 0.72, 1.35, -0.67], [E.x - 0.36, 1.26, -0.66], [E.x, 1.34, -0.67], [E.x + 0.36, 1.26, -0.66], [E.x + 0.72, 1.35, -0.67]], 0.13, fondo);
  // Exclamación de "aquí hay algo", como en los videojuegos
  const aviso = new THREE.Group();
  fondo.add(aviso);
  const amarillo = new THREE.MeshBasicMaterial({ color: AMARILLO });
  aviso.add(new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.026, 0.17, 20), amarillo));
  const punto = new THREE.Mesh(new THREE.SphereGeometry(0.03, 18, 14), amarillo);
  punto.position.y = -0.14;
  aviso.add(punto);

  const cuadros = mate("#ffffff", { side: THREE.DoubleSide, map: lienzoDe(256, 256, (c) => {
    c.fillStyle = "#f6ead6";
    c.fillRect(0, 0, 256, 256);
    c.globalAlpha = 0.6;
    for (const [k, w, color] of [[20, 64, ROJO], [150, 64, "#1f3d7a"], [112, 12, AMARILLO]]) {
      c.fillStyle = color;
      c.fillRect(k, 0, w, 256);
      c.fillRect(0, k, 256, w);
    }
  }, [2, 2]) });

  let cuadro = 0;
  return {
    cuadros, // tela de la mantita
    pintar(t, { haciaTele, aviso: hay }) {
      fondo.visible = arbol.visible = !haciaTele;
      delante.visible = haciaTele;
      bombillas.forEach((m, k) => m.color.set(COLORES[k]).multiplyScalar(0.55 + 0.75 * Math.max(0, Math.sin(t * 2.2 + k * 1.26))));
      nieve.forEach((m, k) => m.offset.set(Math.sin(t * 0.4 + k) * 0.04, t * (0.075 - k * 0.03)));
      if (haciaTele && cuadro++ % 4 === 0) pintarTele(t);
      aviso.visible = hay;
      aviso.position.set(E.x, 2.06 + Math.abs(Math.sin(t * 3.4)) * 0.08, -0.7);
    },
  };
}
