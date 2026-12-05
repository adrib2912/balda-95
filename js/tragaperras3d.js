// Tragaperras en 3D con los resultados ya decididos: a la tercera salen tres granadas.
import * as THREE from "three";
import { pintarFruta } from "./frutas.js";
import { RoundedBoxGeometry } from "./three/RoundedBoxGeometry.js";

const FRUTAS = ["manzana", "platano", "granada", "uvas", "limon", "cereza"];
const TIRADAS = [
  ["manzana", "platano", "uvas"],
  ["manzana", "manzana", "limon"], // casi, sin adelantar el premio
  ["granada", "granada", "granada"],
];

const TINTA = "#1b1d22";
export function textura(ancho, alto, pintar) {
  const lienzo = document.createElement("canvas");
  lienzo.width = ancho;
  lienzo.height = alto;
  pintar(lienzo.getContext("2d"));
  const t = new THREE.CanvasTexture(lienzo);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ---------- La máquina ---------- */

export function crearTragaperras({ grupo, malla, copias }, suelo) {
  const maquina = new THREE.Group();
  maquina.position.y = suelo;
  grupo.add(maquina);
  const mat = (color, roughness = 0.4, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const M = {
    cuerpo: mat("#1f3dff", 0.32),
    amarillo: mat("#ffd21f", 0.4),
    metal: mat("#d5d8de", 0.18, 1),
    oscuro: mat("#15171c", 0.6),
    bola: mat("#e3182d", 0.18),
  };
  const caja = (w, h, d, r, m, x, y, z, padre = maquina) => malla(new RoundedBoxGeometry(w, h, d, 4, r), m, padre, x, y, z);

  // Frente con la ventana recortada
  const FRENTE = 0.42;
  const VENTANA = { w: 1.5, h: 0.64, y: 1.12 };
  const redondeado = (Forma, w, h, r, cy) => {
    const f = new Forma();
    f.absarc(w / 2 - r, cy + h / 2 - r, r, 0, Math.PI / 2);
    f.absarc(-w / 2 + r, cy + h / 2 - r, r, Math.PI / 2, Math.PI);
    f.absarc(-w / 2 + r, cy - h / 2 + r, r, Math.PI, Math.PI * 1.5);
    f.absarc(w / 2 - r, cy - h / 2 + r, r, Math.PI * 1.5, Math.PI * 2);
    f.closePath();
    return f;
  };
  const frente = redondeado(THREE.Shape, 1.82, 1.72, 0.16, 0.9);
  frente.holes.push(redondeado(THREE.Path, VENTANA.w, VENTANA.h, 0.06, VENTANA.y));
  malla(new THREE.ExtrudeGeometry(frente, { depth: 0.76, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 4, curveSegments: 10 }), M.cuerpo, maquina, 0, 0, FRENTE - 0.8);
  caja(1.7, 1.6, 0.06, 0.02, M.oscuro, 0, 0.9, -0.4);
  const marco = redondeado(THREE.Shape, VENTANA.w + 0.1, VENTANA.h + 0.1, 0.09, VENTANA.y);
  marco.holes.push(redondeado(THREE.Path, VENTANA.w - 0.02, VENTANA.h - 0.02, 0.05, VENTANA.y));
  malla(new THREE.ExtrudeGeometry(marco, { depth: 0.03, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 3 }), M.metal, maquina, 0, 0, FRENTE + 0.04);
  caja(1.98, 0.12, 0.96, 0.04, M.metal, 0, 0.06, 0.02);
  // Bandeja
  caja(1.1, 0.3, 0.06, 0.03, M.oscuro, 0, 0.42, FRENTE + 0.03);
  caja(1.2, 0.08, 0.26, 0.035, M.metal, 0, 0.28, FRENTE + 0.13);
  for (const x of [-0.57, 0.57]) caja(0.06, 0.16, 0.24, 0.025, M.metal, x, 0.34, FRENTE + 0.12);

  // Cartel, sobre un marco rojo con su fila de bombillas
  const rojo = mat("#e3182d", 0.35);
  caja(1.72, 0.58, 0.44, 0.14, rojo, 0, 2.0, -0.04);
  caja(1.5, 0.4, 0.5, 0.1, M.amarillo, 0, 1.98, 0.02);
  // Barras cromadas en los cantos y un ribete rojo abajo
  for (const x of [-0.93, 0.93]) {
    malla(new THREE.CylinderGeometry(0.045, 0.045, 1.62, 18), M.metal, maquina, x, 0.92, FRENTE + 0.02);
    for (const y of [0.11, 1.73]) malla(new THREE.SphereGeometry(0.06, 16, 12), M.metal, maquina, x, y, FRENTE + 0.02);
  }
  caja(1.7, 0.06, 0.04, 0.02, rojo, 0, 0.6, FRENTE + 0.03);
  const cartel = textura(1024, 240, (c) => {
    Object.assign(c, { fillStyle: "#ffd21f", font: '800 190px "Cabinet Grotesk", system-ui, sans-serif', textAlign: "center", textBaseline: "middle" });
    c.fillRect(0, 0, 1024, 240);
    c.fillStyle = TINTA;
    c.fillText("SUERTE", 512, 128);
  });
  const rotulo = malla(new THREE.PlaneGeometry(1.24, 0.29), new THREE.MeshStandardMaterial({ map: cartel, roughness: 0.5 }), maquina, 0, 1.98, 0.273);
  rotulo.castShadow = false;

  // Bombillas alrededor de la ventana
  const bombillas = [];
  const foco = new THREE.SphereGeometry(0.034, 14, 10);
  const ponerFoco = (x, y) => {
    const b = malla(foco, mat("#fff3c4", 0.3, 0, { emissive: "#ffc22e", emissiveIntensity: 0.2 }), maquina, x, y, FRENTE + 0.045);
    b.castShadow = false;
    bombillas.push(b.material);
  };
  // Una vuelta entera de luces alrededor de la ventana y otra fila encima del cartel
  for (let i = 0; i < 9; i++) ponerFoco(-0.72 + i * 0.18, 1.6);
  for (let i = 0; i < 3; i++) ponerFoco(0.83, 1.42 - i * 0.2);
  for (let i = 8; i >= 0; i--) ponerFoco(-0.72 + i * 0.18, 0.67);
  for (let i = 0; i < 3; i++) ponerFoco(-0.83, 1.02 + i * 0.2);
  for (let i = 0; i < 9; i++) {
    const b = malla(foco, mat("#fff3c4", 0.3, 0, { emissive: "#ffc22e", emissiveIntensity: 0.2 }), maquina, -0.72 + i * 0.18, 2.24, 0.19);
    b.castShadow = false;
    bombillas.push(b.material);
  }

  // Rodillos
  const RADIO = 0.46;
  const N = FRUTAS.length;
  const tira = textura(300, 300 * N, (c) => {
    c.scale(1.5, 1.5);
    c.fillStyle = "#fffdf7";
    c.fillRect(0, 0, 200, 200 * N);
    FRUTAS.forEach((f, i) => {
      c.save();
      c.translate(0, i * 200);
      c.fillStyle = "#d9d5ca";
      c.fillRect(0, 0, 200, 2);
      c.translate(16, 16);
      c.scale(0.84, 0.84);
      pintarFruta(c, f);
      c.restore();
    });
  });
  const geoRodillo = new THREE.PlaneGeometry(1, 1, 1, 72);
  {
    const p = geoRodillo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = p.getY(i) * Math.PI * 2;
      p.setXYZ(i, p.getX(i) * 0.46, RADIO * Math.sin(a), RADIO * Math.cos(a));
    }
    geoRodillo.computeVertexNormals();
  }
  const anguloDe = (fruta) => (0.5 - (FRUTAS.indexOf(fruta) + 0.5) / N) * Math.PI * 2;
  const matRodillo = new THREE.MeshStandardMaterial({ map: tira, roughness: 0.45 });
  const rodillos = ["limon", "cereza", "platano"].map((fruta, i) => {
    const r = malla(geoRodillo, matRodillo, maquina, (i - 1) * 0.49, VENTANA.y, FRENTE - RADIO - 0.02);
    r.rotation.x = anguloDe(fruta);
    return { r, desde: r.rotation.x, hasta: r.rotation.x };
  });

  for (const x of [-0.245, 0.245]) caja(0.03, VENTANA.h, 0.3, 0.005, M.oscuro, x, VENTANA.y, FRENTE - 0.2);
  for (const y of [-1, 1]) caja(VENTANA.w, 0.02, 0.4, 0.005, M.oscuro, 0, VENTANA.y + y * (VENTANA.h / 2 - 0.01), FRENTE - 0.2);

  // Palanca
  malla(new THREE.CylinderGeometry(0.13, 0.13, 0.14, 32).rotateZ(Math.PI / 2), M.metal, maquina, 1.0, 0.95, 0.05);
  const palanca = new THREE.Group();
  palanca.position.set(1.12, 0.95, 0.05);
  maquina.add(palanca);
  malla(new THREE.SphereGeometry(0.08, 24, 16), M.metal, palanca);
  malla(new THREE.CylinderGeometry(0.03, 0.04, 0.72, 16), M.metal, palanca, 0, 0.36, 0);
  malla(new THREE.SphereGeometry(0.12, 32, 20), M.bola, palanca, 0, 0.78, 0);

  // Flechas que enseñan hacia dónde se tira
  const flechas = new THREE.Group();
  flechas.position.set(1.5, 1.0, 0.1);
  flechas.rotation.y = 0.2; // de frente a la cámara cuando se mira de cerca
  flechas.scale.setScalar(1.25);
  flechas.visible = false;
  maquina.add(flechas);
  const pico = new THREE.Shape([[-0.11, 0.05], [0, -0.04], [0.11, 0.05], [0.11, 0], [0, -0.09], [-0.11, 0]].map(([x, y]) => new THREE.Vector2(x, y)));
  const galones = [0, 1, 2].map((i) => {
    const m = malla(new THREE.ShapeGeometry(pico), new THREE.MeshBasicMaterial({ color: "#1f3dff", transparent: true, side: THREE.DoubleSide }), flechas, 0, 0.42 - i * 0.15, 0);
    m.castShadow = m.receiveShadow = false;
    return m;
  });

  /* ---------- Confeti de granos de granada ---------- */

  const CONFETI = 150;
  const granos = Array.from({ length: CONFETI }, (_, i) => {
    const a = Math.random() * Math.PI * 2;
    const v = 0.4 + Math.random() * 1.5;
    return { x: Math.cos(a) * v, z: Math.sin(a) * v * 0.7 + 0.5, y: 3.2 + Math.random() * 3.4, espera: (i % 3) * 0.28 + Math.random() * 0.15, giro: Math.random() * 12 - 6 };
  });
  const confeti = copias(new THREE.SphereGeometry(0.042, 10, 8).scale(1, 1.3, 1), new THREE.MeshPhysicalMaterial({ color: "#d3062f", roughness: 0.12, clearcoat: 1, emissive: "#7a0018", emissiveIntensity: 0.35 }), CONFETI, grupo, () => {});
  confeti.visible = false;
  const ficha = new THREE.Object3D();
  function pintarConfeti(t) {
    confeti.visible = t < 4;
    granos.forEach((g, i) => {
      const vuelo = Math.max(0, t - g.espera);
      const salida = 1.9;
      const aire = Math.min(vuelo, (g.y + Math.sqrt(g.y ** 2 + 2 * 9 * (salida - 0.05))) / 9);
      ficha.position.set(g.x * aire, suelo + salida + g.y * aire - 4.5 * aire * aire, 0.1 + g.z * aire);
      ficha.rotation.set(g.giro * aire, 0, g.giro * aire);
      ficha.scale.setScalar(vuelo === 0 ? 0.001 : Math.max(0.001, Math.min(1, (3.4 - t) * 3)));
      ficha.updateMatrix();
      confeti.setMatrixAt(i, ficha.matrix);
    });
    confeti.instanceMatrix.needsUpdate = true;
  }

  /* ---------- Juego ---------- */

  let tirada = -1;
  let t = 99;
  let reloj = 0;
  const DURA = (i) => 1.5 + i * 0.55;
  const frena = (x) => 1 - Math.pow(1 - x, 3);
  let alParar = null;
  let tPremio = -1;
  const pasos = [0, 0, 0];
  // La palanca: baja sola, la lleva el dedo, o vuelve como un muelle desde donde se suelte.
  const FONDO = 1.5;
  const TOPE = 0.42; // segundos que tarda en bajar del todo y hacer tope
  let tPalanca = 99;
  let desdePalanca = FONDO;
  let mano = null;
  const girando = () => t < DURA(2);

  return {
    maquina,
    girando,
    enseñar(si) { flechas.visible = si; },
    // La bola va pegada al dedo y al llegar abajo engancha sola.
    // altura(punto): a qué altura de la pantalla se ve, de 0 (arriba) a 1. alcance: a qué distancia de la bola vale el dedo.
    agarrar(rayo, altura, alTirar, alcance = 0.45) {
      const bola = palanca.localToWorld(new THREE.Vector3(0, 0.78, 0));
      if (girando() || tPalanca < 0.9 || rayo.distanceToPoint(bola) > alcance) return null;
      const enPantalla = (a) => altura(maquina.localToWorld(bola.set(1.12, 0.95 + 0.78 * Math.cos(a), 0.05 + 0.78 * Math.sin(a))));
      mano = 0;
      let muesca = 0;
      let hecho = false;
      return {
        mover(dy) {
          if (hecho) return;
          // El ángulo con el que la bola se ve justo donde está el dedo.
          const meta = enPantalla(0) + dy;
          let [a, b] = [0, FONDO];
          for (let i = 0; i < 14; i++) {
            const m = (a + b) / 2;
            if (enPantalla(m) < meta) a = m;
            else b = m;
          }
          mano = a;
          if (Math.floor(mano * 7) !== muesca) {
            ruido.carraca();
            navigator.vibrate?.(6);
          }
          muesca = Math.floor(mano * 7);
          if (mano < 1.25) return;
          // Ha llegado: se suelta de la mano, hace tope y vuelve sola.
          hecho = true;
          desdePalanca = mano;
          mano = null;
          tPalanca = 0;
          ruido.enganche();
          navigator.vibrate?.(45);
          alTirar();
        },
        soltar() {
          if (hecho) return;
          desdePalanca = mano;
          tPalanca = TOPE;
          mano = null;
        },
      };
    },
    // Tira de la palanca y avisa con (número de tirada, hay premio) cuando se paran los rodillos.
    tirar(avisar, conDedo) {
      tirada++;
      t = 0;
      if (!conDedo) {
        tPalanca = 0;
        desdePalanca = 0;
        ruido.palanca();
      }
      alParar = avisar;
      rodillos.forEach((o, i) => {
        const vuelta = Math.PI * 2;
        const meta = anguloDe(TIRADAS[tirada][i]);
        o.desde = o.r.rotation.x;
        o.hasta = meta + vuelta * (Math.ceil((o.desde - meta) / vuelta) + 4 + i * 2);
      });
    },
    alPintar(dt) {
      reloj += dt;
      t += dt;
      rodillos.forEach((o, i) => {
        const x = THREE.MathUtils.clamp((t - 0.25) / (DURA(i) - 0.25), 0, 1);
        o.r.rotation.x = o.desde + (o.hasta - o.desde) * frena(x);
        const casilla = Math.floor((o.r.rotation.x / (Math.PI * 2)) * N);
        if (casilla !== pasos[i] && x > 0 && x < 1) ruido.rodillo();
        pasos[i] = casilla;
        if (x === 1 && o.girando) ruido.parar(i);
        o.girando = x > 0 && x < 1;
      });
      tPalanca += dt;
      if (mano !== null) palanca.rotation.x = mano;
      else if (tPalanca < TOPE) {
        palanca.rotation.x = THREE.MathUtils.lerp(desdePalanca, FONDO, THREE.MathUtils.smoothstep(tPalanca, 0, TOPE * 0.75));
        if (tPalanca + dt >= TOPE) desdePalanca = FONDO;
      } else { // muelle que frena al llegar arriba
        const v = 6.5 * (tPalanca - TOPE);
        palanca.rotation.x = desdePalanca * Math.exp(-v) * (Math.cos(v) + Math.sin(v));
      }
      galones.forEach((g, i) => { g.material.opacity = 0.25 + 0.75 * Math.max(0, Math.sin(reloj * 5 - i * 0.9)); });
      const gira = girando();
      const premio = !gira && tirada === TIRADAS.length - 1;
      bombillas.forEach((b, i) => {
        const encendida = premio ? Math.floor(reloj * 7) % 2 === i % 2 : gira ? (i + Math.floor(reloj * 16)) % 4 === 0 : (i + Math.floor(reloj * 1.5)) % 3 === 0;
        b.emissiveIntensity = encendida ? 1.5 : 0.1;
      });
      if (!gira && alParar) {
        const avisar = alParar;
        alParar = null;
        if (premio) {
          tPremio = 0;
          ruido.premio();
        } else ruido.nada();
        avisar(tirada, premio);
      }
    },
    // Aparte, porque el confeti sigue cayendo cuando la máquina ya se ha ido.
    pintarPremio(dt) {
      if (tPremio < 0 || tPremio > 4) return;
      tPremio += dt;
      pintarConfeti(tPremio);
    },
  };
}
