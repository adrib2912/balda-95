// Prólogo de la intro, en 3D: Madrid de juguete, de noche y nevando, antes de entrar al salón.
// A la derecha el barrio de María (María: su bloque de ladrillo, la terminal, la torre de control, los aviones);
// a la izquierda el barrio de Adri (Adri: pinos piñoneros, el metro, el tranvía, las Cuatro Torres al fondo).
// Chispa y Pompa le dicen adiós desde la ventana, Adri se va en su coche, para en un semáforo y llega;
// sube en el ascensor escribiendo su mensaje y, arriba, María le contesta. Luego la carretera del medio se pliega, las dos casas se hunden y sale una sola. La cámara
// entra por su ventana y empieza el salón.
// Se monta en la misma escena que el salón (mismo dibujador, mismas luces) y usa las mismas figuras y gatitos:
// nada se carga dos veces y no cambian los programas de la tarjeta gráfica al pasar al salón.
import * as THREE from "three";
import { RoundedBoxGeometry } from "./three/RoundedBoxGeometry.js";
import { crearAzar, juntar, muelle } from "./escena3d.js";

const { clamp, damp, smoothstep, lerp } = THREE.MathUtils;
const suave = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

// x: de el barrio de Adri (izquierda) a el barrio de María (derecha). Las fachadas miran a +z, hacia la cámara. El suelo, en y = 0.
const MEDIO = 3; // lo que hay entre -3 y 3 es la distancia: es lo que se pliega
const CALLE = { z: 0.9, ancho: 0.74, carril: 0.7 };
const PISO = { bajo: 0.9, alto: 0.7 }; // el barrio de María: planta baja y cada piso
const MARIA = { x: 5.1, z: -0.45, ancho: 2.6, alto: PISO.bajo + PISO.alto * 2, fondo: 1.3, ventana: 4.75 };
const VM = { ancho: 0.62, alto: 0.48, y: 0.3 + 0.24 }; // María vive abajo, que está algo elevado: su terraza, tras la verja roja
const PA = { bajo: 0.7, alto: 0.55 }; // el barrio de Adri: el bloque naranja de Adri, siete plantas
const ADRI = { x: -5.3, z: -0.5, ancho: 1.5, alto: PA.bajo + PA.alto * 7, fondo: 1.3, ventana: -5.3 };
const VA = { ancho: 0.5, alto: 0.4, y: PA.bajo + PA.alto * 5.5 }; // Adri vive en un piso alto
const SEMAFORO = -0.6;
const CASA = { x: 0, z: -0.45, ancho: 2.1, alto: 1.45, fondo: 1.5 };

// Segundos desde que empieza. Las frases (intro.prologo) salen en estos momentos.
// Al llegar, Adri baja del coche, sube en el ascensor escribiendo «ya he llegado» (asc → envia → ding)
// y, ya en su balcón, le llega la respuesta de María.
const T = {
  // Cada frase entra con su momento; en los huecos el cuadro se vacía (calla) y la escena va sola:
  // el viaje en coche, y el balcón con la respuesta de María.
  frases: [3.0, 9.4, 14.9, 27.0, 37.2, 42.9, 45.8],
  calla: [7.4, 19.8, 31.8],
  deMaria: 5, sale: 10, para: 14.7, verde: 17.2, arranca: 17.6, llega: 23.6, baja: 24.3,
  asc: 24.9, subeAsc: [25.3, 29.6], primerPlano: [25.3, 27.6], pantalla: [25.75, 26.95], escribe: [25.5, 26.6], envia: 26.75, ding: 29.8,
  casa: 30.6, respuesta: 32.0,
  lejos: 36.0, pliega: [39, 42.2], hunde: [41.4, 42.7], sube: 42.9,
  // Desde asoma, tras el ventanal ya está el salón de verdad; en entra la cámara va hacia él, se abren las hojas y,
  // en fin, el ventanal llena la pantalla y empieza el salón.
  asoma: 47.3, entra: 47.4, fin: 49.8,
};

export function crearPrologo(s, { textos, decir, clara, morena, naranja, negro, luces }) {
  const { escena, camara, renderer } = s;
  const azar = crearAzar(19);
  const mundo = new THREE.Group();
  escena.add(mundo);
  const izq = new THREE.Group(); // el barrio de Adri
  const medio = new THREE.Group(); // la distancia
  const der = new THREE.Group(); // el barrio de María
  mundo.add(izq, medio, der);

  /* ---------- Materiales ---------- */

  const mates = new Map();
  const mate = (color, extra = {}) => {
    const clave = color + JSON.stringify(extra);
    if (!mates.has(clave)) mates.set(clave, new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra }));
    return mates.get(clave);
  };
  const brilla = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const NIEVE = mate("#eef2ff", { roughness: 0.95, emissive: "#7d8cc4", emissiveIntensity: 0.3 });
  const ASFALTO = mate("#3d4159");
  const ACERA = mate("#9ea3b8");
  const OSCURO = mate("#22283f", { roughness: 0.6 });
  const CALIDO = brilla("#ffd98a");
  const pieza = (g, m, padre, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    padre.add(o);
    return o;
  };
  const lienzo = (w, h, pintar) => {
    const c = Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d");
    pintar(c);
    const t = new THREE.CanvasTexture(c.canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  const redondo = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const LETRA = '"Cabinet Grotesk", system-ui, sans-serif';

  // Los mensajes del móvil (contenido.js, cifrado)
  const MENSAJE = textos.mensaje || "";
  const RESPUESTA = textos.respuesta || "";

  /* ---------- El tablero: suelo nevado y calles ---------- */

  const tablero = (padre, x0, x1) => {
    const w = x1 - x0;
    pieza(new THREE.BoxGeometry(w, 0.3, 11), mate("#efe3cf"), padre, (x0 + x1) / 2, -0.152, 1.4); // el canto de cartón
    pieza(new THREE.BoxGeometry(w, 0.02, 11), NIEVE, padre, (x0 + x1) / 2, -0.01, 1.4);
    pieza(new THREE.BoxGeometry(w, 0.012, CALLE.ancho), ASFALTO, padre, (x0 + x1) / 2, 0.006, CALLE.z);
    for (const z of [CALLE.z - CALLE.ancho / 2 - 0.12, CALLE.z + CALLE.ancho / 2 + 0.12]) pieza(new THREE.BoxGeometry(w, 0.03, 0.24), ACERA, padre, (x0 + x1) / 2, 0.015, z);
    // Raya discontinua
    const rayas = Math.floor(w / 0.42);
    for (let i = 0; i < rayas; i++) pieza(new THREE.BoxGeometry(0.22, 0.004, 0.035), mate("#f3e2a0", { emissive: "#6b5a20", emissiveIntensity: 0.3 }), padre, x0 + 0.21 + i * 0.42, 0.014, CALLE.z);
  };
  // El suelo del medio va aparte: al plegarse la distancia se queda en un solar de 3 de ancho, donde brota la casa
  const solar = new THREE.Group();
  mundo.add(solar);
  const HUECO = 1.5;
  tablero(izq, -9.6, -MEDIO);
  tablero(solar, -MEDIO, MEDIO);
  tablero(der, MEDIO, 9.6);

  // El cielo: de azul noche arriba al resplandor naranja de la ciudad en el horizonte, con la luna
  {
    const cielo = lienzo(8, 512, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 512);
      g.addColorStop(0, "#0d1438");
      g.addColorStop(0.45, "#25296a");
      g.addColorStop(0.7, "#4b3a7c");
      g.addColorStop(0.8, "#a1658c");
      g.addColorStop(0.86, "#e6987a");
      g.addColorStop(1, "#3a2f62");
      c.fillStyle = g;
      c.fillRect(0, 0, 8, 512);
    });
    pieza(new THREE.PlaneGeometry(46, 24), new THREE.MeshBasicMaterial({ map: cielo, toneMapped: false, depthWrite: false }), mundo, -1, 6.2, -12).renderOrder = -2;
    const luna = lienzo(256, 256, (c) => {
      const g = c.createRadialGradient(128, 128, 30, 128, 128, 128);
      g.addColorStop(0, "rgba(255,246,220,.5)");
      g.addColorStop(1, "rgba(255,246,220,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, 256, 256);
      c.fillStyle = "#f4efe2";
      c.beginPath();
      c.arc(128, 128, 44, 0, 7);
      c.fill();
      c.fillStyle = "rgba(170,170,190,.35)";
      for (const [x, y, r] of [[112, 116, 10], [142, 140, 8], [134, 106, 5], [114, 148, 6]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    });
    pieza(new THREE.PlaneGeometry(2.2, 2.2), new THREE.MeshBasicMaterial({ map: luna, transparent: true, depthWrite: false, toneMapped: false }), mundo, 4.2, 7.2, -11.8).renderOrder = -1;
  }

  /* ---------- Fachadas pintadas ---------- */

  // Dos lienzos iguales: lo que se ve y lo que se enciende de noche. pintar(c, l, px, a): a pasa de metros a puntos.
  // huecos: [x, y, w, h] que se recortan (se ve lo de detrás)
  function fachada(ancho, alto, pintar, huecos = []) {
    const px = 180;
    const [W, H] = [Math.round(ancho * px), Math.round(alto * px)];
    let luz;
    const l = lienzo(W, H, (k) => { k.fillStyle = "#000"; k.fillRect(0, 0, W, H); luz = k; });
    const a = (x, y) => [(x + ancho / 2) * px, (alto - y) * px];
    const map = lienzo(W, H, (c) => {
      pintar(c, luz, px, a);
      for (const [x, y, w, h] of huecos) c.clearRect(...a(x - w / 2, y + h / 2), w * px, h * px);
    });
    l.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map, emissive: "#ffffff", emissiveMap: l, roughness: 0.85, alphaTest: huecos.length ? 0.5 : 0 });
  }
  // Ventana pintada: marco, cristal (o luz) y, a veces, la persiana a medio bajar.
  function ventanita(c, l, a, px, x, y, w, h, { encendida, persiana = 0, marco = "#f4efe6", balcon = false }) {
    const [x0, y0] = a(x - w / 2, y + h / 2);
    const [W, H] = [w * px, h * px];
    c.fillStyle = marco;
    c.fillRect(x0 - 5, y0 - 5, W + 10, H + 10);
    c.fillStyle = encendida ? "#ffcf7a" : "#273052";
    c.fillRect(x0, y0, W, H);
    if (encendida) {
      l.fillStyle = "#ffbf66";
      l.fillRect(x0, y0 + H * persiana, W, H * (1 - persiana));
    }
    if (persiana) {
      c.fillStyle = "#e7dcc8";
      c.fillRect(x0, y0, W, H * persiana);
      c.strokeStyle = "#b8ab95";
      c.lineWidth = 2;
      for (let k = 6; k < H * persiana; k += 7) { c.beginPath(); c.moveTo(x0, y0 + k); c.lineTo(x0 + W, y0 + k); c.stroke(); }
    }
    c.fillStyle = marco;
    c.fillRect(x0 + W / 2 - 2, y0, 4, H);
    if (balcon) {
      c.strokeStyle = "#1d1f2a";
      c.lineWidth = 3;
      const [bx, by] = [x0 - 12, y0 + H * 0.55];
      c.strokeRect(bx, by, W + 24, H * 0.45 + 6);
      for (let k = bx + 8; k < bx + W + 24; k += 9) { c.beginPath(); c.moveTo(k, by); c.lineTo(k, by + H * 0.45 + 6); c.stroke(); }
    }
  }

  // María: bloque de ladrillo de el barrio de María. Ella vive abajo (su balcón es de verdad, va en 3D).
  const ladrillo = (c) => {
    c.fillStyle = "#9a4a32";
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    for (let y = 0; y < c.canvas.height; y += 9) for (let x = (y / 9) % 2 ? -12 : 0; x < c.canvas.width; x += 24) {
      c.fillStyle = `hsl(${12 + azar(-4, 4)}, ${45 + azar(-8, 8)}%, ${36 + azar(-5, 5)}%)`;
      c.fillRect(x + 1, y + 1, 22, 7);
    }
  };
  // María: su bloque de el barrio de María: ladrillo color arena, terrazas largas con pilares blancos y toldos,
  // el bajo elevado detrás de una verja roja con pilares rojos, tejado de teja y el seto de la azotea.
  const ladrilloArena = (c) => {
    c.fillStyle = "#b8865a";
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    for (let y = 0; y < c.canvas.height; y += 7) for (let x = (y / 7) % 2 ? -11 : 0; x < c.canvas.width; x += 22) {
      c.fillStyle = `hsl(${29 + azar(-3, 3)}, ${48 + azar(-6, 6)}%, ${62 + azar(-4, 4)}%)`;
      c.fillRect(x + 1, y + 1, 20, 5);
    }
  };
  const matMaria = fachada(MARIA.ancho, MARIA.alto, (c, l, px, a) => {
    ladrilloArena(c);
    // El bajo, en sombra detrás de la verja, con ventanas con reja
    const [, yb] = a(0, PISO.bajo);
    c.fillStyle = "rgba(60,35,30,.35)";
    c.fillRect(0, yb, c.canvas.width, c.canvas.height - yb);
    for (const x of [-1.05, 0.05]) {
      ventanita(c, l, a, px, x, VM.y, 0.4, 0.42, { encendida: x > 0, persiana: x < 0 ? 0.5 : 0, marco: "#6b4a3a" });
      const [rx, ry] = a(x - 0.21, VM.y + 0.22);
      c.strokeStyle = "#7c2620";
      c.lineWidth = 4;
      for (let k = 0; k <= 7; k++) { c.beginPath(); c.moveTo(rx + k * 0.42 * px / 7, ry); c.lineTo(rx + k * 0.42 * px / 7, ry + 0.44 * px); c.stroke(); }
    }
    // El portal
    const [px0, py0] = a(0.62, 0.8);
    c.fillStyle = "#4a2a22";
    c.fillRect(px0, py0, 0.4 * px, 0.5 * px);
    c.fillStyle = "#ffd998";
    c.fillRect(px0 + 8, py0 + 8, 0.4 * px - 16, 0.5 * px - 16);
    l.fillStyle = "#d9a050";
    l.fillRect(px0 + 8, py0 + 8, 0.4 * px - 16, 0.5 * px - 16);
    // Dos plantas de terrazas corridas: el hueco en sombra y las ventanas al fondo
    for (let p = 0; p < 2; p++) {
      const y0 = PISO.bajo + PISO.alto * p;
      const [, ty] = a(0, y0 + PISO.alto - 0.06);
      c.fillStyle = "#8c6446";
      c.fillRect(0, ty, c.canvas.width, (PISO.alto - 0.28) * px);
      for (const x of [-0.95, -0.35, 0.35, 0.95]) {
        ventanita(c, l, a, px, x, y0 + 0.44, 0.34, 0.3, { encendida: azar() < 0.4, persiana: azar() < 0.5 ? azar(0.2, 0.6) : 0, marco: "#5a3a2c" });
        if (azar() < 0.45) {
          const [ax, ay] = a(x + 0.2, y0 + 0.36);
          c.fillStyle = "#eceae4";
          c.fillRect(ax, ay, 0.13 * px, 0.08 * px);
        }
      }
    }
  }, [[MARIA.ventana - MARIA.x, VM.y, VM.ancho, VM.alto]]);
  // Adri: su bloque de el barrio de Adri: ladrillo rojizo, cuerpos salientes, terrazas con toldo,
  // aparatos de aire, soportales con verja roja abajo y el borde blanco del tejado. Ella vive en su piso (ventana en 3D).
  const ladrilloNaranja = (c) => {
    c.fillStyle = "#9c4a33";
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    for (let y = 0; y < c.canvas.height; y += 8) for (let x = (y / 8) % 2 ? -11 : 0; x < c.canvas.width; x += 22) {
      c.fillStyle = `hsl(${15 + azar(-3, 3)}, ${52 + azar(-6, 6)}%, ${44 + azar(-4, 4)}%)`;
      c.fillRect(x + 1, y + 1, 20, 6);
    }
  };
  const aire = (c, a, px, x, y) => { // el aparato del aire acondicionado
    const [ax, ay] = a(x - 0.07, y + 0.045);
    c.fillStyle = "#eceae4";
    c.fillRect(ax, ay, 0.14 * px, 0.09 * px);
    c.strokeStyle = "#a9a7a0";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(ax + 0.09 * px, ay + 0.045 * px, 0.03 * px, 0, 7);
    c.stroke();
  };
  const soportales = (c, l, a, px, ancho) => { // planta baja abierta: pilares y la verja roja
    const [, yb] = a(0, PA.bajo);
    c.fillStyle = "#2c2229";
    c.fillRect(0, yb, c.canvas.width, c.canvas.height - yb);
    l.fillStyle = "#3a2a1c";
    l.fillRect(0, yb + 10, c.canvas.width, c.canvas.height - yb - 10);
    for (let x = -ancho / 2 + 0.12; x < ancho / 2; x += 0.42) {
      const [cx] = a(x, 0);
      c.fillStyle = "#a9533a";
      c.fillRect(cx - 0.05 * px, yb, 0.1 * px, c.canvas.height - yb);
    }
    const [, vy] = a(0, 0.26);
    c.strokeStyle = "#c0262c";
    c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, vy); c.lineTo(c.canvas.width, vy); c.stroke();
    for (let x = 0; x < c.canvas.width; x += 7) { c.beginPath(); c.moveTo(x, vy); c.lineTo(x, c.canvas.height); c.stroke(); }
  };
  const matAdri = fachada(ADRI.ancho, ADRI.alto, (c, l, px, a) => {
    ladrilloNaranja(c);
    soportales(c, l, a, px, ADRI.ancho);
    for (let p = 0; p < 7; p++) {
      const y = PA.bajo + PA.alto * (p + 0.5);
      for (const x of [-0.42, 0, 0.42]) {
        if (p === 5 && x === 0) continue;
        ventanita(c, l, a, px, x, y - 0.02, x ? 0.3 : 0.42, 0.34, { encendida: azar() < 0.4, persiana: azar() < 0.5 ? azar(0.2, 0.7) : 0, marco: "#e9e1d4", balcon: !x });
        if (x && azar() < 0.4) aire(c, a, px, x + 0.2, y - 0.12);
      }
    }
  }, [[ADRI.ventana - ADRI.x, VA.y, VA.ancho, VA.alto]]);
  // Los cuerpos que sobresalen a los lados, con una ventana por planta
  const matCuerpo = fachada(0.6, ADRI.alto, (c, l, px, a) => {
    ladrilloNaranja(c);
    soportales(c, l, a, px, 0.6);
    for (let p = 0; p < 7; p++) {
      const y = PA.bajo + PA.alto * (p + 0.5);
      ventanita(c, l, a, px, 0, y - 0.02, 0.36, 0.3, { encendida: azar() < 0.4, persiana: azar() < 0.4 ? azar(0.3, 0.7) : 0, marco: "#e9e1d4" });
      if (azar() < 0.5) aire(c, a, px, azar() < 0.5 ? -0.2 : 0.2, y - 0.13);
    }
  });
  const matLadrillo = fachada(CASA.ancho, CASA.alto, (c) => ladrillo(c));
  // Bloques de relleno: una lámina de ventanas que vale para todos.
  const matBloque = fachada(1, 1.5, (c, l, px, a) => {
    c.fillStyle = "#c8beb0";
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    for (let p = 0; p < 5; p++) for (const x of [-0.3, 0, 0.3]) {
      const y = 0.18 + p * 0.27;
      ventanita(c, l, a, px, x, y, 0.16, 0.15, { encendida: azar() < 0.35, persiana: azar() < 0.4 ? 0.5 : 0, marco: "#ece5d8" });
    }
  });

  // Edificio: caja con su fachada delante y nieve en la azotea. Devuelve un grupo apoyado en el suelo.
  function edificio(padre, { x, z, ancho, alto, fondo }, frente, lado) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    padre.add(g);
    const m = pieza(new THREE.BoxGeometry(ancho, alto, fondo), [lado, lado, NIEVE, lado, frente, lado], g, 0, alto / 2, 0);
    pieza(new THREE.BoxGeometry(ancho + 0.06, 0.06, fondo + 0.06), mate("#d9d2c6"), g, 0, alto + 0.03, 0);
    pieza(new THREE.BoxGeometry(ancho - 0.04, 0.05, fondo - 0.04), NIEVE, g, 0, alto + 0.075, 0);
    return { g, m };
  }
  // La ventana de verdad (con gente): marco, un balcón de hierro para asomarse, un cuarto cálido detrás y una cortina.
  const BALCON = { fondo: 0.26, alto: 0.17 };
  function ventanaDeVerdad(padre, x, frente, V, { color = "#1f232d", fondo = BALCON.fondo } = {}) {
    const v = new THREE.Group();
    v.position.set(x, V.y, frente);
    padre.add(v);
    const marco = mate("#f6efe3");
    const { ancho: w, alto: h } = V;
    pieza(new THREE.BoxGeometry(w + 0.08, 0.05, 0.04), marco, v, 0, h / 2 + 0.02, 0.02);
    pieza(new THREE.BoxGeometry(0.05, h + 0.06, 0.04), marco, v, -w / 2 - 0.015, 0, 0.02);
    pieza(new THREE.BoxGeometry(0.05, h + 0.06, 0.04), marco, v, w / 2 + 0.015, 0, 0.02);
    // El balcón: losa, pasamanos y barrotes (los barrotes, de una vez)
    const { alto: ba } = BALCON;
    const bf = fondo;
    const bw = w + 0.24;
    const hierro = mate(color, { metalness: 0.4, roughness: 0.5 });
    pieza(new THREE.BoxGeometry(bw + 0.04, 0.035, bf + 0.03), mate("#ece5d9"), v, 0, -h / 2 - 0.018, bf / 2);
    const arriba = -h / 2 + ba;
    pieza(new THREE.BoxGeometry(bw, 0.018, 0.026), hierro, v, 0, arriba, bf);
    pieza(new THREE.BoxGeometry(bw, 0.01, 0.01), hierro, v, 0, -h / 2 + 0.035, bf);
    for (const l of [-1, 1]) {
      pieza(new THREE.BoxGeometry(0.018, 0.018, bf), hierro, v, l * bw / 2, arriba, bf / 2);
      pieza(new THREE.BoxGeometry(0.01, 0.01, bf), hierro, v, l * bw / 2, -h / 2 + 0.035, bf / 2);
    }
    const nf = Math.round(bw / 0.045);
    const nl = 4;
    s.copias(new THREE.BoxGeometry(0.008, ba, 0.008), hierro, nf + 2 * nl, v, (o, i) => {
      if (i <= nf) o.position.set(-bw / 2 + (i * bw) / nf, -h / 2 + ba / 2, bf);
      else { const k = i - nf - 1; o.position.set((k % 2 ? 1 : -1) * bw / 2, -h / 2 + ba / 2, ((Math.floor(k / 2) + 0.5) * bf) / (nl / 2 + 0.5)); }
    }, false);
    // La habitación: una caja vista por dentro, detrás del hueco de la fachada
    const cuarto = new THREE.MeshStandardMaterial({ color: "#4a4466", emissive: "#000000", side: THREE.BackSide, roughness: 0.9 });
    pieza(new THREE.BoxGeometry(w + 0.36, h + 0.6, 0.5), cuarto, v, 0, -0.12, -0.25);
    const tela = new THREE.MeshStandardMaterial({ color: "#5a4a66", emissive: "#000000", side: THREE.DoubleSide, roughness: 0.9 });
    pieza(new THREE.PlaneGeometry(w * 0.24, h + 0.02), tela, v, -w * 0.38, 0, -0.03);
    const [calido, rosa] = [new THREE.Color("#c27a3a"), new THREE.Color("#c2604a")];
    return {
      v, V,
      suelo: -h / 2, // donde se pisa
      ancho: bw, fondo: bf,
      pasamanos: (dx, punto) => v.localToWorld(punto.set(dx, arriba + 0.012, bf - 0.01)), // donde se apoyan las manos
      encender(k) { cuarto.emissive.setRGB(0, 0, 0).lerp(calido, k); tela.emissive.setRGB(0, 0, 0).lerp(rosa, k); },
    };
  }

  const casaMaria = edificio(der, MARIA, matMaria, mate("#a97a52"));
  const ROJO = "#8e2a22";
  const ventanaMaria = ventanaDeVerdad(casaMaria.g, MARIA.ventana - MARIA.x, MARIA.fondo / 2, VM, { color: ROJO, fondo: 0.3 });
  ventanaMaria.encender(1);
  {
    const g = casaMaria.g;
    const { ancho: W, fondo: D, alto: H } = MARIA;
    const frente = D / 2;
    const ladrilloM = mate("#c99566");
    const rojo = mate(ROJO, { metalness: 0.3, roughness: 0.5 });
    const blanco = mate("#efe9df");
    // El bajo elevado: un murete de ladrillo con la terraza encima, la verja roja y sus pilares
    pieza(new THREE.BoxGeometry(W, 0.3, 0.3), ladrilloM, g, 0, 0.15, frente + 0.15);
    const hueco = [MARIA.ventana - MARIA.x - ventanaMaria.ancho / 2, MARIA.ventana - MARIA.x + ventanaMaria.ancho / 2];
    const zv = frente + 0.29;
    const tramos = [[-W / 2, hueco[0]], [hueco[1], 0.42], [0.82, W / 2]]; // sin verja: el balcón de María y la escalera del portal
    for (const [x0, x1] of tramos) pieza(new THREE.BoxGeometry(x1 - x0, 0.018, 0.026), rojo, g, (x0 + x1) / 2, 0.3 + BALCON.alto, zv);
    const barrotes = [];
    for (const [x0, x1] of tramos) for (let x = x0 + 0.02; x < x1; x += 0.045) barrotes.push(x);
    s.copias(new THREE.BoxGeometry(0.009, BALCON.alto, 0.009), rojo, barrotes.length, g, (o, i) => o.position.set(barrotes[i], 0.3 + BALCON.alto / 2, zv), false);
    for (const x of [-1.25, -0.6, 0.42, 0.82, 1.25]) pieza(new THREE.BoxGeometry(0.06, PISO.bajo - 0.3, 0.06), rojo, g, x, 0.3 + (PISO.bajo - 0.3) / 2, zv);
    // La escalera del portal
    for (let k = 0; k < 3; k++) pieza(new THREE.BoxGeometry(0.4, 0.1, 0.3 - k * 0.09), mate("#d8cfc2"), g, 0.62, 0.05 + k * 0.1, frente + 0.3 - (0.3 - k * 0.09) / 2 + 0.15);
    // Las terrazas de arriba: antepecho de ladrillo, pilares blancos y toldos de rayas
    const toldo = lienzo(64, 64, (c) => { for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? "#efe3cf" : "#8a5a3c"; c.fillRect(k * 8, 0, 8, 64); } });
    const matToldo = new THREE.MeshStandardMaterial({ map: toldo, roughness: 0.9, side: THREE.DoubleSide });
    for (let p = 0; p < 2; p++) {
      const y0 = PISO.bajo + PISO.alto * p;
      pieza(new THREE.BoxGeometry(W + 0.02, 0.24, 0.08), ladrilloM, g, 0, y0 + 0.12, frente + 0.04);
      pieza(new THREE.BoxGeometry(W + 0.04, 0.035, 0.1), blanco, g, 0, y0 + 0.255, frente + 0.04);
      for (const x of [-1.27, -0.65, 0, 0.65, 1.27]) pieza(new THREE.BoxGeometry(0.06, PISO.alto - 0.27, 0.06), blanco, g, x, y0 + 0.27 + (PISO.alto - 0.27) / 2, frente + 0.03);
      for (const x of [-0.95, -0.35, 0.35, 0.95]) if (azar() < 0.65) {
        const t = pieza(new THREE.PlaneGeometry(0.42, 0.16), matToldo, g, x, y0 + PISO.alto - 0.1, frente + 0.07);
        t.rotation.x = -0.85;
      }
    }
    // Arriba: el seto de la azotea y el tejado de teja con nieve
    pieza(new THREE.BoxGeometry(W * 0.62, 0.13, 0.1), mate("#3f6b3a", { flatShading: true }), g, -W * 0.15, H + 0.12, frente - 0.06);
    pieza(new THREE.BoxGeometry(0.22, 0.22, 0.18), ladrilloM, g, W * 0.3, H + 0.16, frente - 0.2);
    const teja = lienzo(128, 128, (c) => {
      c.fillStyle = "#c0643c";
      c.fillRect(0, 0, 128, 128);
      for (let y = 0; y < 128; y += 16) { c.fillStyle = "#9c4a2c"; c.fillRect(0, y + 12, 128, 4); }
      c.fillStyle = "#f2f4ff";
      for (let k = 0; k < 40; k++) c.fillRect(azar(0, 128), azar(0, 128), azar(6, 22), azar(3, 8));
    });
    teja.wrapS = teja.wrapT = THREE.RepeatWrapping;
    teja.repeat.set(4, 2);
    const forma = new THREE.Shape([new THREE.Vector2(-D / 2 + 0.15, 0), new THREE.Vector2(D / 2 - 0.25, 0), new THREE.Vector2(-0.05, 0.42)]);
    const tejado = new THREE.ExtrudeGeometry(forma, { depth: W - 0.1, bevelEnabled: false });
    tejado.rotateY(Math.PI / 2);
    tejado.translate(-(W - 0.1) / 2, H + 0.06, 0);
    pieza(tejado, new THREE.MeshStandardMaterial({ map: teja, roughness: 0.85 }), g);
  }
  const casaAdri = edificio(izq, ADRI, matAdri, mate("#a8513a"));
  const ventanaAdri = ventanaDeVerdad(casaAdri.g, ADRI.ventana - ADRI.x, ADRI.fondo / 2, VA);
  {
    const ladoAdri = mate("#a8513a");
    const tejado = mate("#7b3a36", { roughness: 0.9 });
    const borde = mate("#f1eee8");
    // Cuerpos salientes a cada lado; uno sube una planta más
    for (const [l, extra] of [[-1, 0], [1, PA.alto]]) {
      const h = ADRI.alto + extra;
      const cx = l * (ADRI.ancho / 2 + 0.28);
      pieza(new THREE.BoxGeometry(0.6, h, ADRI.fondo + 0.24), [ladoAdri, ladoAdri, tejado, ladoAdri, matCuerpo, ladoAdri], casaAdri.g, cx, h / 2, 0.12);
      pieza(new THREE.BoxGeometry(0.64, 0.05, ADRI.fondo + 0.28), borde, casaAdri.g, cx, h + 0.025, 0.12);
      pieza(new THREE.BoxGeometry(0.56, 0.03, ADRI.fondo + 0.2), NIEVE, casaAdri.g, cx, h + 0.06, 0.12);
    }
    // Losas de las terrazas del centro y sus toldos de rayas
    const toldo = lienzo(64, 64, (c) => { for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? "#f3efe4" : "#c9b994"; c.fillRect(k * 8, 0, 8, 64); } });
    const matToldo = new THREE.MeshStandardMaterial({ map: toldo, roughness: 0.9, side: THREE.DoubleSide });
    for (let p = 0; p < 7; p++) {
      const y = PA.bajo + PA.alto * p;
      if (p !== 5) pieza(new THREE.BoxGeometry(0.62, 0.03, 0.16), mate("#e7ded0"), casaAdri.g, 0, y + 0.01, ADRI.fondo / 2 + 0.08);
      if (p !== 5 && azar() < 0.6) {
        const t = pieza(new THREE.PlaneGeometry(0.5, 0.22), matToldo, casaAdri.g, 0, y + PA.alto - 0.1, ADRI.fondo / 2 + 0.09);
        t.rotation.x = -0.9;
      }
    }
    // Su toldo, medio recogido
    const suyo = pieza(new THREE.PlaneGeometry(0.62, 0.16), matToldo, ventanaAdri.v, 0, VA.alto / 2 + 0.08, 0.08);
    suyo.rotation.x = -1.0;
    pieza(new THREE.BoxGeometry(ADRI.ancho + 0.04, 0.05, ADRI.fondo + 0.04), borde, casaAdri.g, 0, ADRI.alto + 0.025, 0);
  }

  // Bloques de relleno en cada barrio
  const lados = mate("#b3a898");
  for (const [padre, x, z, w, h] of [
    [der, 7.6, -0.9, 1.5, 2.4], [der, 3.75, -1.6, 1.1, 1.9], [der, 6.5, -2.4, 1.2, 2.1],
    [izq, -7.9, -1.0, 1.4, 4.4], [izq, -3.9, -1.9, 1.0, 2.2], [izq, -7.0, -3.0, 1.3, 3.2],
  ]) edificio(padre, { x, z, ancho: w, alto: h, fondo: 0.9 }, matBloque, lados);

  /* ---------- el barrio de María: la terminal, la torre de control y los aviones ---------- */

  {
    const terminal = new THREE.Group();
    terminal.position.set(7.3, 0, -3.25);
    der.add(terminal);
    // El techo ondulado, sobre árboles de acero de colores (de azul a rojo, como allí)
    const techo = new THREE.PlaneGeometry(4.4, 1.5, 44, 1);
    techo.rotateX(-Math.PI / 2);
    const q = techo.attributes.position;
    for (let i = 0; i < q.count; i++) q.setY(i, 1.05 + Math.sin(q.getX(i) * 2.1) * 0.1);
    techo.computeVertexNormals();
    pieza(techo, mate("#d2d6de", { side: THREE.DoubleSide, roughness: 0.5, metalness: 0.3 }), terminal);
    for (let i = 0; i < 9; i++) {
      const x = -2 + i * 0.5;
      const color = new THREE.Color().setHSL(0.6 - i * 0.075, 0.75, 0.55);
      const m = mate("#" + color.getHexString());
      for (const z of [-0.45, 0.45]) {
        pieza(new THREE.CylinderGeometry(0.03, 0.04, 0.62, 6), m, terminal, x, 0.31, z);
        for (const l of [-1, 1]) pieza(new THREE.CylinderGeometry(0.018, 0.024, 0.48, 5), m, terminal, x + l * 0.12, 0.82, z).rotation.z = -l * 0.5;
      }
    }
    const cristal = new THREE.MeshStandardMaterial({ color: "#8fb3d9", emissive: "#ffd58f", emissiveIntensity: 0.55, roughness: 0.3 });
    pieza(new THREE.BoxGeometry(4.2, 0.62, 1.1), cristal, terminal, 0, 0.31, 0);
    // La torre de control
    const torre = new THREE.Group();
    torre.position.set(4.35, 0, -3.6);
    der.add(torre);
    pieza(new THREE.CylinderGeometry(0.1, 0.16, 3.6, 10), mate("#e8e6e1"), torre, 0, 1.8, 0);
    pieza(new THREE.CylinderGeometry(0.34, 0.22, 0.34, 14), mate("#e8e6e1"), torre, 0, 3.7, 0);
    pieza(new THREE.CylinderGeometry(0.33, 0.33, 0.16, 14), new THREE.MeshStandardMaterial({ color: "#2a4a6a", emissive: "#69e0ff", emissiveIntensity: 0.35 }), torre, 0, 3.94, 0);
    pieza(new THREE.ConeGeometry(0.3, 0.22, 14), mate("#e8e6e1"), torre, 0, 4.13, 0);
  }
  /* ---------- Madrid al fondo, en 3D: las Cuatro Torres, las KIO, Torrespaña y un mar de luces ---------- */

  const horizonte = new THREE.Group();
  mundo.add(horizonte);
  const balizasFijas = []; // lo alto de las torres: luces rojas (se encienden más abajo, con el halo del metro)
  const balizasTorres = [];
  {
    // Una lámina de ventanas para todos: lo que se ve y lo que se enciende
    const W = 128;
    let luces;
    const lucesTex = lienzo(W, W, (c) => { c.fillStyle = "#000"; c.fillRect(0, 0, W, W); luces = c; });
    const ventanas = lienzo(W, W, (c) => {
      c.fillStyle = "#363b6b";
      c.fillRect(0, 0, W, W);
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
        const on = azar() < 0.3;
        c.fillStyle = on ? "#ffd58a" : "#2b2f5a";
        c.fillRect(x * 16 + 5, y * 16 + 5, 6, 6);
        if (on) { luces.fillStyle = azar() < 0.8 ? "#d9a050" : "#9fb6e0"; luces.fillRect(x * 16 + 5, y * 16 + 5, 6, 6); }
      }
    });
    lucesTex.needsUpdate = true;
    for (const t of [ventanas, lucesTex]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    const piel = new THREE.MeshStandardMaterial({ map: ventanas, emissive: "#ffffff", emissiveMap: lucesTex, emissiveIntensity: 0.9, roughness: 0.6 });
    const cristal = new THREE.MeshStandardMaterial({ map: ventanas, color: "#9fb4ff", emissive: "#ffffff", emissiveMap: lucesTex, emissiveIntensity: 0.7, roughness: 0.25, metalness: 0.3 });
    // Las ventanas, del mismo tamaño en todos: se estiran las coordenadas de la textura con el tamaño
    const conVentanas = (g, u, v) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v); return g; };
    const caja = (w, h, d) => conVentanas(new THREE.BoxGeometry(w, h, d), w * 1.1, h * 1.1);
    const remate = (x, y, z) => balizasFijas.push([x, y, z]);
    const pon = (g, m, x, y, z) => pieza(g, m, horizonte, x, y, z);
    // Un mar de bloques bajos, con sus luces
    const azotea = mate("#5a5f92");
    for (let k = 0; k < 70; k++) {
      const z = azar(-6, -11);
      const lejos = (-6 - z) / 5; // cuanto más lejos, más alto puede ser
      // Más edificios que cubos: unos estrechos y altos, otros largos; con su azotea, retranqueos, depósitos y antenas
      const alto = azar() < 0.35;
      const [w, h, d] = alto ? [azar(0.35, 0.6), azar(0.9, 1.4 + lejos * 1.2), azar(0.35, 0.6)] : [azar(0.6, 1.4), azar(0.25, 0.6 + lejos * 0.7), azar(0.45, 0.8)];
      const x = azar(-16, 14);
      pon(caja(w, h, d), piel, x, h / 2, z);
      pon(new THREE.BoxGeometry(w + 0.03, 0.03, d + 0.03), azotea, x, h + 0.015, z);
      if (azar() < 0.4) { const h2 = h * azar(0.15, 0.3); pon(caja(w * 0.6, h2, d * 0.6), piel, x, h + h2 / 2, z); }
      else if (azar() < 0.5) pon(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 8), azotea, x + w * 0.25, h + 0.08, z);
      if (alto && azar() < 0.6) pon(new THREE.CylinderGeometry(0.006, 0.01, 0.35, 4), mate("#c8cbd6"), x, h + 0.2, z);
    }
    // Bruma cálida en el horizonte: funde la ciudad con el cielo
    const bruma = lienzo(8, 128, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, "rgba(230,150,130,0)");
      g.addColorStop(0.7, "rgba(200,120,140,.5)");
      g.addColorStop(1, "rgba(120,90,160,.75)");
      c.fillStyle = g;
      c.fillRect(0, 0, 8, 128);
    });
    for (const [z, h] of [[-7.2, 1.0], [-9.6, 1.8]]) pieza(new THREE.PlaneGeometry(46, h), new THREE.MeshBasicMaterial({ map: bruma, transparent: true, depthWrite: false, toneMapped: false }), horizonte, -1, h / 2 - 0.05, z);
    // Las Cuatro Torres, cerca de el barrio de Adri: Cepsa (con su arco), PwC, Cristal y Espacio
    const TORRES_X = -9.6;
    const ZT = -8.6;
    {
      const H = 5.4;
      for (const l of [-1, 1]) pon(caja(0.22, H, 0.5), cristal, TORRES_X + l * 0.33, H / 2, ZT);
      pon(caja(0.88, 0.4, 0.5), piel, TORRES_X, H - 0.2, ZT);
      pon(caja(0.44, H * 0.72, 0.4), cristal, TORRES_X, H * 0.36, ZT);
      remate(TORRES_X - 0.33, H + 0.05, ZT);
      remate(TORRES_X + 0.33, H + 0.05, ZT);
    }
    {
      const H = 5.0;
      pon(conVentanas(new THREE.CylinderGeometry(0.4, 0.43, H, 9), 3, H * 1.1), piel, TORRES_X + 1.25, H / 2, ZT + 0.3);
      pon(new THREE.CylinderGeometry(0.42, 0.42, 0.42, 9), new THREE.MeshBasicMaterial({ color: "#7ef0c0", toneMapped: false, transparent: true, opacity: 0.85 }), TORRES_X + 1.25, H + 0.21, ZT + 0.3);
      remate(TORRES_X + 1.25, H + 0.48, ZT + 0.3);
    }
    {
      const H = 5.6;
      const g = conVentanas(new THREE.CylinderGeometry(0.5, 0.5, H, 8), 3.5, H * 1.1);
      g.rotateY(Math.PI / 8);
      pon(g, cristal, TORRES_X + 2.5, H / 2, ZT - 0.1);
      pon(new THREE.CylinderGeometry(0.47, 0.5, 0.45, 8).rotateY(Math.PI / 8), brilla("#d4ecff"), TORRES_X + 2.5, H + 0.22, ZT - 0.1);
      remate(TORRES_X + 2.5, H + 0.5, ZT - 0.1);
    }
    {
      const H = 4.9;
      pon(conVentanas(new RoundedBoxGeometry(0.85, H, 0.65, 2, 0.22), 1, H * 1.1), piel, TORRES_X + 3.75, H / 2, ZT + 0.2);
      pon(new THREE.BoxGeometry(0.6, 0.35, 0.04), brilla("#ffffff"), TORRES_X + 3.75, H - 0.3, ZT + 0.53);
      remate(TORRES_X + 3.75, H + 0.05, ZT + 0.2);
    }
    // Las torres KIO, inclinadas la una hacia la otra
    for (const l of [-1, 1]) {
      const g = caja(0.6, 2.7, 0.6);
      g.translate(0, 1.35, 0);
      const o = pon(g, cristal, -3.9 + l * 0.72, 0, -8.2);
      o.rotation.z = -l * 0.26;
    }
    remate(-3.9 - 0.72 + 0.7, 2.6, -8.2);
    // Torrespaña, el Pirulí
    {
      const x = 1.2;
      const z = -9.4;
      pon(new THREE.CylinderGeometry(0.06, 0.12, 3.0, 10), mate("#c8cbd6"), x, 1.5, z);
      pon(new THREE.CylinderGeometry(0.28, 0.2, 0.34, 14), mate("#c8cbd6"), x, 2.75, z);
      pon(new THREE.CylinderGeometry(0.285, 0.285, 0.08, 14), brilla("#ffe2a8"), x, 2.78, z);
      pon(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 12), mate("#c8cbd6"), x, 3.1, z);
      pon(new THREE.CylinderGeometry(0.012, 0.025, 1.3, 6), mate("#e8e4e4"), x, 3.82, z);
      remate(x, 4.5, z);
    }
    // El suelo de la ciudad lejana, oscuro y lleno de puntitos de luz
    pon(new THREE.PlaneGeometry(46, 8).rotateX(-Math.PI / 2), mate("#4b4d8a"), -1, -0.02, -8.1);
    const n = 260;
    const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) p.set([azar(-16, 14), 0.04, azar(-4.3, -11)], i * 3);
    horizonte.add(new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(p, 3)),
      new THREE.PointsMaterial({ size: 0.06, color: "#ffcf85", transparent: true, depthWrite: false, toneMapped: false })));
  }

  // Aviones de noche: unos bajan hacia la terminal con los faros de aterrizaje encendidos y otros despegan.
  // Luces rojas y verdes en las alas y destellos blancos, como se ven desde el barrio de María.
  const balizas = []; // luces que parpadean: { o, ritmo, fase }
  const matFaro = new THREE.PointsMaterial({ size: 1.1, color: "#fff6dc", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  function crearAvion(cola) {
    const avion = new THREE.Group();
    const blanco = mate("#f2f3f6", { roughness: 0.45 });
    const fus = pieza(new THREE.CapsuleGeometry(0.11, 1.0, 6, 12), blanco, avion);
    fus.rotation.z = Math.PI / 2;
    const ala = pieza(new THREE.BoxGeometry(0.34, 0.02, 1.5), blanco, avion, 0.05, -0.03, 0);
    ala.rotation.y = 0.18;
    pieza(new THREE.BoxGeometry(0.18, 0.015, 0.5), blanco, avion, 0.62, 0.03, 0);
    pieza(new THREE.BoxGeometry(0.2, 0.28, 0.02), mate(cola), avion, 0.62, 0.15, 0).rotation.z = -0.35;
    for (const z of [-0.32, 0.32]) pieza(new THREE.CylinderGeometry(0.05, 0.05, 0.18, 10), mate("#c9ccd4"), avion, 0.02, -0.1, z).rotation.z = Math.PI / 2;
    for (let i = 0; i < 9; i++) for (const z of [-0.108, 0.108]) pieza(new THREE.BoxGeometry(0.03, 0.025, 0.005), CALIDO, avion, -0.42 + i * 0.09, 0.03, z);
    for (const [x, y, z, color, ritmo] of [[0.08, -0.03, -0.76, "#ff3b3b", 0], [0.08, -0.03, 0.76, "#46ff8a", 0], [0.72, 0.3, 0, "#ffffff", 0.9], [0.1, -0.12, 0, "#ff4a3a", 1.3]]) {
      const o = pieza(new THREE.SphereGeometry(0.04, 8, 6), brilla(color), avion, x, y, z);
      if (ritmo) balizas.push({ o, ritmo, fase: azar() });
    }
    const faro = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-0.62, -0.04, 0], 3)), matFaro);
    avion.add(faro);
    avion.scale.setScalar(0.85);
    mundo.add(avion);
    return { avion, faro };
  }
  const aviones = [
    { ...crearAvion("#2f5fa6"), desde: [-12, 4.4, -3.8], hasta: [9.8, 1.35, -3.3], dura: 16, fase: 0.42, baja: true },
    { ...crearAvion("#c8202e"), desde: [10.5, 1.5, -4.8], hasta: [-12, 6.2, -5.6], dura: 19, fase: 0.1, baja: false },
    { ...crearAvion("#e8a020"), desde: [-12, 5.6, -6.5], hasta: [9.8, 2.2, -4.5], dura: 22, fase: 0.85, baja: true },
  ];
  // Muy al fondo, la fila de aviones esperando para aterrizar: luces que bajan despacio, una detrás de otra
  const fila = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(5 * 3), 3)),
    new THREE.PointsMaterial({ size: 0.4, color: "#fff2d0", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  fila.frustumCulled = false;
  mundo.add(fila);

  /* ---------- Árboles y farolas (todo con copias: pocas llamadas a la tarjeta gráfica) ---------- */

  // Pino piñonero: tronco que se tuerce, tres ramas y una copa de nubes aplastadas con nieve encima.
  // sitios: [x, z, altura, tamaño]
  function pinos(padre, sitios) {
    const tronco = new THREE.CylinderGeometry(0.028, 0.05, 1, 7);
    tronco.translate(0, 0.5, 0);
    const rama = new THREE.CylinderGeometry(0.012, 0.022, 1, 5);
    rama.translate(0, 0.5, 0);
    const nube = new THREE.IcosahedronGeometry(0.3, 1);
    nube.scale(1, 0.36, 1);
    const capa = new THREE.IcosahedronGeometry(0.27, 1);
    capa.scale(1, 0.16, 1);
    const verde = mate("#2d5a3c", { flatShading: true });
    const madera = mate("#6b4a35", { flatShading: true });
    const nieves = mate("#eef2ff", { flatShading: true, roughness: 0.95, emissive: "#7d8cc4", emissiveIntensity: 0.3 });
    const nubes = [];
    const ramas = [];
    for (const [x, z, h, t] of sitios) {
      const giro = azar(0, 6.3);
      for (let k = 0; k < 4; k++) {
        const ang = giro + k * 1.7;
        const r = k ? 0.2 * t : 0;
        const p = [x + Math.cos(ang) * r, h + (k ? -0.04 : 0.05) * t, z + Math.sin(ang) * r * 0.8];
        nubes.push([...p, t * (k ? azar(0.75, 0.95) : 1.05)]);
        if (k) ramas.push([x, h * 0.72, z, p[0], p[1] - 0.03, p[2]]);
      }
    }
    s.copias(tronco, madera, sitios.length, padre, (o, i) => { const [x, z, h] = sitios[i]; o.position.set(x, 0, z); o.scale.set(1, h * 0.74, 1); o.rotation.z = azar(-0.08, 0.08); }, false);
    const arriba = new THREE.Vector3(0, 1, 0);
    const v = new THREE.Vector3();
    s.copias(rama, madera, ramas.length, padre, (o, i) => {
      const [x0, y0, z0, x1, y1, z1] = ramas[i];
      v.set(x1 - x0, y1 - y0, z1 - z0);
      o.position.set(x0, y0, z0);
      o.quaternion.setFromUnitVectors(arriba, v.clone().normalize());
      o.scale.set(1, v.length(), 1);
    }, false);
    s.copias(nube, verde, nubes.length, padre, (o, i) => { const [x, y, z, t] = nubes[i]; o.position.set(x, y, z); o.scale.setScalar(t); o.rotation.y = i; }, false);
    s.copias(capa, nieves, nubes.length, padre, (o, i) => { const [x, y, z, t] = nubes[i]; o.position.set(x, y + 0.06 * t, z); o.scale.setScalar(t * 0.92); o.rotation.y = i; }, false);
  }
  // Abeto nevado: tres pisos de ramas, cada uno con su nieve
  function abetos(padre, sitios) {
    const pisos = [[0.24, 0.34, 0.3], [0.18, 0.3, 0.5], [0.11, 0.26, 0.68]];
    s.copias(new THREE.CylinderGeometry(0.025, 0.035, 0.2, 6).translate(0, 0.1, 0), mate("#5a3e2c"), sitios.length, padre, (o, i) => { o.position.set(sitios[i][0], 0, sitios[i][1]); o.scale.setScalar(sitios[i][2]); }, false);
    for (const [r, h, y] of pisos) {
      const cono = new THREE.ConeGeometry(r, h, 9);
      cono.translate(0, y, 0);
      const nieveCono = new THREE.ConeGeometry(r * 0.62, h * 0.42, 9);
      nieveCono.translate(0, y + h * 0.3, 0);
      s.copias(cono, mate("#24503a", { flatShading: true }), sitios.length, padre, (o, i) => { o.position.set(sitios[i][0], 0, sitios[i][1]); o.scale.setScalar(sitios[i][2]); o.rotation.y = i; }, false);
      s.copias(nieveCono, NIEVE, sitios.length, padre, (o, i) => { o.position.set(sitios[i][0], 0, sitios[i][1]); o.scale.setScalar(sitios[i][2]); o.rotation.y = i; }, false);
    }
  }
  // Farola fernandina, la de las calles de Madrid: basa ochavada, fuste estriado con anillos, capitel,
  // y el farol «Villa de Madrid»: cuatro cristales que se abren hacia arriba, sombrerete y corona con remate.
  // brazos: la de dos brazos, con dos faroles colgando de volutas.
  const halos = [];
  const matGuirnalda = new THREE.PointsMaterial({ size: 0.16, vertexColors: true, transparent: true, alphaTest: 0.25, toneMapped: false });
  const FAROL = 0.98;
  const hierroMadrid = mate("#161c1a", { metalness: 0.55, roughness: 0.4 });
  const doradoMadrid = mate("#b8923e", { metalness: 0.8, roughness: 0.35 });
  const cristalMadrid = brilla("#ffe2a6");
  const cuatro = (rArriba, rAbajo, alto) => new THREE.CylinderGeometry(rArriba, rAbajo, alto, 4).rotateY(Math.PI / 4);
  // Las piezas de un farol con el centro del cristal en (dx, y)
  function farol(dx, y) {
    const p = [
      [new THREE.SphereGeometry(0.016, 10, 8), y - 0.115, hierroMadrid], // la cebolla de abajo
      [cuatro(0.05, 0.02, 0.05), y - 0.1, hierroMadrid],
      [cuatro(0.078, 0.052, 0.16), y, cristalMadrid],
      [cuatro(0.084, 0.084, 0.014), y + 0.085, hierroMadrid],
      [cuatro(0.03, 0.1, 0.065), y + 0.125, hierroMadrid],
      [new THREE.SphereGeometry(0.02, 10, 8), y + 0.17, doradoMadrid],
      [new THREE.ConeGeometry(0.009, 0.06, 6), y + 0.21, hierroMadrid],
      [new THREE.CylinderGeometry(0.01, 0.01, 0.12, 6), y, mate("#fff6d8", { emissive: "#ffd27a", emissiveIntensity: 1 })], // la luz de dentro
    ];
    // Las aristas del cristal, abiertas hacia arriba
    for (const [ax, az] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const g = new THREE.BoxGeometry(0.008, 0.165, 0.008);
      g.rotateX(-az * 0.16).rotateZ(ax * 0.16);
      g.translate(ax * 0.046, 0, az * 0.046);
      p.push([g, y, hierroMadrid]);
    }
    // La corona: cuatro volutas sobre el sombrerete
    for (let k = 0; k < 4; k++) {
      const g = new THREE.TorusGeometry(0.022, 0.0045, 4, 10, Math.PI * 1.3);
      g.rotateZ(-0.3).translate(0.03, 0, 0).rotateY(k * Math.PI / 2 + Math.PI / 4);
      p.push([g, y + 0.155, hierroMadrid]);
    }
    return p.map(([g, gy, m]) => [g.translate(dx, gy, 0), m]);
  }
  function farolas(padre, xs, { brazos = false } = {}) {
    const alto = brazos ? FAROL + 0.1 : FAROL;
    const piezas = [
      [new THREE.CylinderGeometry(0.05, 0.062, 0.08, 8).translate(0, 0.04, 0), hierroMadrid],
      [new THREE.CylinderGeometry(0.03, 0.05, 0.08, 12).translate(0, 0.12, 0), hierroMadrid],
      [new THREE.TorusGeometry(0.03, 0.008, 6, 14).rotateX(Math.PI / 2).translate(0, 0.165, 0), doradoMadrid],
      [new THREE.CylinderGeometry(0.016, 0.026, 0.62, 12).translate(0, 0.47, 0), hierroMadrid],
      [new THREE.TorusGeometry(0.021, 0.006, 6, 14).rotateX(Math.PI / 2).translate(0, 0.5, 0), hierroMadrid],
      [new THREE.CylinderGeometry(0.042, 0.017, 0.07, 12).translate(0, 0.815, 0), hierroMadrid],
      [new THREE.CylinderGeometry(0.044, 0.044, 0.012, 12).translate(0, 0.855, 0), doradoMadrid],
    ];
    const luces = [];
    if (brazos) {
      // Una cruceta con volutas y dos faroles colgados a los lados; arriba, un remate
      piezas.push([new THREE.CylinderGeometry(0.012, 0.016, 0.16, 8).translate(0, 0.94, 0), hierroMadrid]);
      piezas.push([new THREE.BoxGeometry(0.34, 0.014, 0.014).translate(0, 1.0, 0), hierroMadrid]);
      piezas.push([new THREE.SphereGeometry(0.022, 10, 8).translate(0, 1.04, 0), doradoMadrid]);
      piezas.push([new THREE.ConeGeometry(0.01, 0.07, 6).translate(0, 1.09, 0), hierroMadrid]);
      for (const l of [-1, 1]) {
        piezas.push([new THREE.TorusGeometry(0.05, 0.006, 4, 12, Math.PI).rotateZ(Math.PI).translate(l * 0.09, 1.0, 0), hierroMadrid]);
        piezas.push(...farol(l * 0.17, alto));
        luces.push(l * 0.17);
      }
    } else {
      piezas.push(...farol(0, FAROL));
      luces.push(0);
    }
    for (const [g, m] of piezas) s.copias(g, m, xs.length, padre, (o, i) => o.position.set(xs[i][0], 0, xs[i][1]), false);
    halos.push([padre, xs.flatMap(([x, z]) => luces.map((dx) => [x + dx, alto, z]))]);
  }

  /* ---------- el barrio de Adri: pinos piñoneros, metro y tranvía ---------- */

  {
    const sitios = [];
    for (let k = 0; k < 500 && sitios.length < 15; k++) {
      const x = azar(-9.2, -3.3);
      const z = azar(-3.8, 0.15);
      const enCasa = Math.abs(x - ADRI.x) < ADRI.ancho / 2 + 1.0 && Math.abs(z - ADRI.z) < 1.1;
      const enVia = Math.abs(z + 1.95) < 0.35;
      const enBloque = [[-7.9, -1.0, 1], [-3.9, -1.9, 0.75], [-7.0, -3.0, 0.9]].some(([bx, bz, r]) => Math.hypot(x - bx, z - bz) < r);
      if (enCasa || enVia || enBloque || sitios.some(([a, b]) => Math.hypot(a - x, b - z) < 0.7)) continue;
      sitios.push([x, z, azar(1.2, 2.0), azar(0.8, 1.15)]);
    }
    pinos(izq, sitios);
    // Vía del tranvía
    for (const dz of [-0.07, 0.07]) pieza(new THREE.BoxGeometry(6.4, 0.02, 0.02), mate("#7c8296", { metalness: 0.6, roughness: 0.4 }), izq, -6.3, 0.02, -1.95 + dz);
  }
  const tranvia = new THREE.Group();
  {
    pieza(new RoundedBoxGeometry(1.7, 0.36, 0.3, 3, 0.07), mate("#f1f2f4", { roughness: 0.5 }), tranvia, 0, 0.24, 0);
    pieza(new THREE.BoxGeometry(1.66, 0.11, 0.31), CALIDO, tranvia, 0, 0.29, 0);
    pieza(new THREE.BoxGeometry(1.71, 0.035, 0.305), mate("#2c6fb8"), tranvia, 0, 0.17, 0);
    pieza(new THREE.BoxGeometry(0.03, 0.2, 0.03), OSCURO, tranvia, 0, 0.5, 0);
    tranvia.position.set(-6, 0, -1.95);
    izq.add(tranvia);
  }

  // Boca de metro: escalera que baja entre murete y barandilla, el poste con el rombo encendido y el nombre de la estación.
  const bocas = [];
  // El logo de Metro de Madrid: rombo de borde rojo y fondo blanco, cruzado por la franja azul con «METRO»
  const rombo = lienzo(512, 512, (c) => {
    c.fillStyle = "#e1251b";
    c.fillRect(0, 0, 512, 512);
    c.beginPath();
    c.moveTo(256, 66); c.lineTo(446, 256); c.lineTo(256, 446); c.lineTo(66, 256); c.closePath();
    c.fillStyle = "#fbfbf7";
    c.fill();
    c.fillStyle = "#1d3f95";
    c.fillRect(30, 200, 452, 112);
    c.fillStyle = "#fff";
    c.font = `900 96px ${LETRA}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("METRO", 256, 260);
  });
  const matRombo = new THREE.MeshBasicMaterial({ map: rombo, toneMapped: false });
  // Una caja de luz con grosor: el rombo por delante y por detrás, el canto rojo
  const gRombo = (() => {
    const L = 0.2;
    const f = new THREE.Shape([new THREE.Vector2(0, L), new THREE.Vector2(L, 0), new THREE.Vector2(0, -L), new THREE.Vector2(-L, 0)]);
    const g = new THREE.ExtrudeGeometry(f, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1 });
    g.translate(0, 0, -0.02);
    const { position: p, uv } = g.attributes;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * L) + 0.5, p.getY(i) / (2 * L) + 0.5);
    return g;
  })();
  const matCanto = new THREE.MeshBasicMaterial({ color: "#c41f17", toneMapped: false });
  const matHaloMetro = new THREE.PointsMaterial({ size: 0.7, map: null, color: "#ff5a4a", transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  function metro(padre, x, z, nombre, lineas) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    padre.add(g);
    const granito = mate("#b9b7b2");
    const hierro = mate("#2b3a33", { metalness: 0.5, roughness: 0.4 });
    // El hueco, con los escalones bajando hacia el fondo
    pieza(new THREE.BoxGeometry(0.34, 0.012, 0.5), brilla("#0b0d16"), g, 0, 0.006, 0);
    for (let i = 0; i < 6; i++) pieza(new THREE.BoxGeometry(0.3, 0.004, 0.025), brilla(i < 3 ? "#6a6f80" : "#3a3e4f"), g, 0, 0.013, 0.2 - i * 0.075);
    pieza(new THREE.BoxGeometry(0.28, 0.004, 0.08), brilla("#ffdca0"), g, 0, 0.014, -0.21); // la luz de abajo
    // Murete de granito a los lados y detrás, con barandilla
    for (const l of [-1, 1]) {
      pieza(new THREE.BoxGeometry(0.035, 0.1, 0.54), granito, g, l * 0.19, 0.05, 0);
      pieza(new THREE.BoxGeometry(0.012, 0.012, 0.54), hierro, g, l * 0.19, 0.2, 0);
      for (const dz of [-0.24, 0, 0.24]) pieza(new THREE.BoxGeometry(0.01, 0.1, 0.01), hierro, g, l * 0.19, 0.15, dz);
    }
    pieza(new THREE.BoxGeometry(0.415, 0.1, 0.035), granito, g, 0, 0.05, -0.27);
    // El nombre, sobre el murete del fondo
    const nombreTex = lienzo(512, 150, (c) => {
      c.fillStyle = "#1d3f95";
      redondo(c, 0, 0, 512, 150, 18);
      c.fill();
      c.fillStyle = "#fff";
      c.textBaseline = "middle";
      const partes = nombre.split("|");
      c.font = `800 ${partes.length > 1 ? 44 : 64}px ${LETRA}`;
      partes.forEach((p, i) => c.fillText(p, 26, 75 + (i - (partes.length - 1) / 2) * 48));
      lineas.forEach(([n, color], i) => {
        const cx = 512 - 44 - (lineas.length - 1 - i) * 74;
        c.fillStyle = "#fff";
        c.beginPath();
        c.arc(cx, 75, 34, 0, 7);
        c.fill();
        c.fillStyle = color;
        c.beginPath();
        c.arc(cx, 75, 29, 0, 7);
        c.fill();
        c.fillStyle = "#fff";
        c.font = `900 ${n.length > 1 ? 26 : 40}px ${LETRA}`;
        c.textAlign = "center";
        c.fillText(n, cx, 77);
        c.textAlign = "left";
      });
    });
    pieza(new THREE.PlaneGeometry(0.44, 0.13), new THREE.MeshBasicMaterial({ map: nombreTex, toneMapped: false }), g, 0, 0.19, -0.25);
    for (const l of [-1, 1]) pieza(new THREE.BoxGeometry(0.012, 0.1, 0.012), hierro, g, l * 0.2, 0.12, -0.26);
    // El poste con el rombo, encendido por los dos lados
    const poste = new THREE.Group();
    poste.position.set(0.3, 0, 0.18);
    g.add(poste);
    pieza(new THREE.CylinderGeometry(0.016, 0.022, 0.95, 8), hierro, poste, 0, 0.475, 0);
    pieza(gRombo, [matRombo, matCanto], poste, 0, 1.08, 0);
    pieza(new THREE.BoxGeometry(0.03, 0.03, 0.01), hierro, poste, 0, 0.93, 0);
    const halo = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([0, 1.08, 0.07], 3)), matHaloMetro);
    poste.add(halo);
    bocas.push(g);
    return g;
  }
  // Los nombres de las estaciones, sus líneas y los carteles van en contenido.js (cifrado): aquí no se escribe dónde viven
  const carteles = textos.carteles || {};
  metro(der, 3.35, 0.0, carteles.metroDerecha?.[0] || "", carteles.metroDerecha?.[1] || []);
  metro(izq, -3.65, 0.0, carteles.metroIzquierda?.[0] || "", carteles.metroIzquierda?.[1] || []);
  // Las luces rojas de lo alto de las torres, que parpadean
  for (const [x, y, z] of balizasFijas) {
    const o = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([x, y, z], 3)), matHaloMetro);
    horizonte.add(o);
    balizasTorres.push(o);
  }

  /* ---------- La distancia: cartel azul, farolas, semáforo y la M-40 al fondo ---------- */

  {
    const tex = lienzo(1024, 300, (c) => {
      c.fillStyle = "#1f4e9c";
      redondo(c, 0, 0, 1024, 300, 26);
      c.fill();
      c.strokeStyle = "#fff";
      c.lineWidth = 10;
      redondo(c, 14, 14, 996, 272, 18);
      c.stroke();
      c.fillStyle = "#fff";
      c.textBaseline = "middle";
      c.font = `700 70px ${LETRA}`;
      c.fillText(carteles.autovia?.[0] || "", 50, 92);
      c.textAlign = "right";
      c.fillText(carteles.autovia?.[1] || "", 974, 208);
      c.textAlign = "left";
      c.fillStyle = "#fff";
      redondo(c, 50, 168, 150, 80, 12);
      c.fill();
      c.fillStyle = "#1f4e9c";
      c.font = `800 56px ${LETRA}`;
      c.fillText(carteles.autovia?.[2] || "", 64, 210);
    });
    const cartel = new THREE.Group();
    cartel.position.set(1.7, 0, 0.3);
    medio.add(cartel);
    for (const x of [-0.62, 0.62]) pieza(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 6), mate("#8b90a3", { metalness: 0.5 }), cartel, x, 0.5, 0);
    pieza(new THREE.PlaneGeometry(1.5, 0.44), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: "#dfe6ff" }), cartel, 0, 1.12, 0.03);
  }
  // Farolas: unas en cada trozo para que se plieguen con él
  const acera = CALLE.z - CALLE.ancho / 2 - 0.12;
  const enfrente = CALLE.z + CALLE.ancho / 2 + 0.12;
  farolas(medio, [[-2.3, acera], [-0.1, acera], [2.6, acera]]);
  farolas(der, [[3.3, acera], [6.4, acera], [8.6, acera]]);
  farolas(izq, [[-3.35, acera], [-6.6, acera], [-8.6, acera]]);
  // En la acera de delante, las de dos brazos
  farolas(medio, [[-1.2, enfrente], [1.2, enfrente]], { brazos: true });
  farolas(der, [[4.6, enfrente], [7.4, enfrente]], { brazos: true });
  farolas(izq, [[-4.4, enfrente], [-7.6, enfrente]], { brazos: true });
  // Abetos nevados en la mediana del fondo, unos pinos piñoneros sueltos y la M-40
  abetos(medio, Array.from({ length: 9 }, (_, i) => [-2.6 + i * 0.65 + azar(-0.15, 0.15), azar(-1.2, -0.6), azar(0.9, 1.4)]));
  pinos(medio, [[-1.6, -1.7, 1.3, 0.8], [0.6, -1.8, 1.5, 0.9], [2.4, -1.6, 1.2, 0.75]]);
  abetos(der, [[3.7, -0.5, 1.2], [6.6, -1.2, 1.4], [8.3, -0.1, 1.1], [3.9, 0.25, 0.9]]);
  pieza(new THREE.BoxGeometry(2 * MEDIO, 0.012, 0.5), ASFALTO, medio, 0, 0.006, -2.4);
  // Paso de cebra junto al semáforo
  for (let k = 0; k < 7; k++) pieza(new THREE.BoxGeometry(0.34, 0.004, 0.055), mate("#eef0f6", { emissive: "#6d7190", emissiveIntensity: 0.25 }), medio, SEMAFORO - 0.32, 0.015, CALLE.z - CALLE.ancho / 2 + 0.07 + k * 0.1);
  // Guirnaldas de bombillas colgadas de farola a farola, como en las calles de Madrid en Navidad
  function guirnaldas(padre, xs) {
    const pts = [];
    const cols = [];
    const hilo = [];
    const paleta = [[1, 0.78, 0.2], [1, 0.25, 0.22], [0.25, 0.7, 1], [1, 0.5, 0.85], [0.3, 0.95, 0.45]];
    for (let i = 0; i + 1 < xs.length; i++) {
      const [x0, x1] = [xs[i], xs[i + 1]];
      const n = Math.round(Math.abs(x1 - x0) / 0.09);
      for (let k = 1; k < n; k++) {
        const u = k / n;
        pts.push(lerp(x0, x1, u), FAROL - 0.06 - Math.sin(u * Math.PI) * Math.min(0.22, Math.abs(x1 - x0) * 0.08), acera);
        cols.push(...paleta[k % 5]);
      }
      for (let k = 0; k <= n; k++) { const u = k / n; hilo.push(new THREE.Vector3(lerp(x0, x1, u), FAROL - 0.035 - Math.sin(u * Math.PI) * Math.min(0.22, Math.abs(x1 - x0) * 0.08), acera)); }
    }
    for (let i = 0; i + 1 < hilo.length; i++) if (Math.abs(hilo[i + 1].x - hilo[i].x) < 0.2) segmentos.push(hilo[i], hilo[i + 1]);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    padre.add(new THREE.Points(g, matGuirnalda));
    padre.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(segmentos.splice(0)), new THREE.LineBasicMaterial({ color: "#1d2a24" })));
  }
  const segmentos = [];
  guirnaldas(medio, [-3, -2.3, -0.1, 2.6, 3]);
  guirnaldas(der, [3, 3.3, 6.4, 8.6]);
  guirnaldas(izq, [-3, -3.35, -6.6, -8.6]);
  // Plátanos de sombra en sus alcorques, como en las aceras de Madrid: pelados en invierno, podados en copa
  // y con las lucecitas de Navidad enrolladas en las ramas.
  const matLucesArbol = new THREE.PointsMaterial({ size: 0.11, color: "#fff0b8", transparent: true, alphaTest: 0.2, toneMapped: false });
  function platanos(padre, sitios) {
    const madera = mate("#8a7a6a", { roughness: 0.9 });
    const ramas = [];
    // Cinco ramas gordas que se abren en vaso, cada una con dos ramitas
    for (let j = 0; j < 5; j++) {
      const a = (j / 5) * Math.PI * 2;
      const sale = new THREE.Vector3(Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5).normalize();
      const base = new THREE.Vector3(0, 0.46, 0);
      const punta = base.clone().addScaledVector(sale, 0.3);
      ramas.push([base, punta, 0.016, 0.01]);
      for (const giro of [-0.6, 0.7]) {
        const d = new THREE.Vector3(Math.cos(a + giro) * 0.8, 1, Math.sin(a + giro) * 0.8).normalize();
        const desde = base.clone().lerp(punta, 0.65);
        ramas.push([desde, desde.clone().addScaledVector(d, 0.2), 0.009, 0.005]);
      }
    }
    const arriba = new THREE.Vector3(0, 1, 0);
    const piezas = [
      [new THREE.BoxGeometry(0.2, 0.012, 0.2).translate(0, 0.031, 0), mate("#8f8a84")], // el bordillo del alcorque
      [new THREE.BoxGeometry(0.16, 0.014, 0.16).translate(0, 0.033, 0), NIEVE],
      [new THREE.CylinderGeometry(0.02, 0.03, 0.48, 7).translate(0, 0.24, 0), madera],
    ];
    for (const [a, b, r0, r1] of ramas) {
      const v = b.clone().sub(a);
      const g = new THREE.CylinderGeometry(r1, r0, v.length(), 5).translate(0, v.length() / 2, 0);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(arriba, v.clone().normalize())).translate(a.x, a.y, a.z);
      piezas.push([g, madera]);
    }
    // Un poco de nieve en la cruz, donde se abren las ramas
    piezas.push([new THREE.SphereGeometry(0.04, 8, 6).scale(1, 0.4, 1).translate(0, 0.48, 0), NIEVE]);
    const giros = sitios.map(() => azar(0, 6.3));
    for (const [g, m] of piezas) s.copias(g, m, sitios.length, padre, (o, i) => { o.position.set(sitios[i][0], 0, sitios[i][1]); o.rotation.y = giros[i]; }, false);
    // Las lucecitas, por las ramas
    const pts = [];
    const q = new THREE.Quaternion();
    const p = new THREE.Vector3();
    sitios.forEach(([x, z], i) => {
      q.setFromAxisAngle(arriba, giros[i]);
      for (const [a, b] of ramas) for (let k = 1; k <= 3; k++) {
        p.copy(a).lerp(b, k / 3.4).applyQuaternion(q);
        pts.push(x + p.x, p.y, z + p.z);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    padre.add(new THREE.Points(g, matLucesArbol));
  }
  platanos(medio, [[-1.7, acera], [0.55, acera], [-2.4, enfrente], [0, enfrente], [2.4, enfrente]]);
  platanos(izq, [[-7.3, acera], [-9.1, acera], [-3.6, enfrente], [-6.5, enfrente], [-8.6, enfrente]]);
  platanos(der, [[7.7, acera], [9.3, acera], [3.4, enfrente], [8.6, enfrente]]);
  // Parada de autobús en el barrio de María, con su banco y el anuncio iluminado
  {
    const g = new THREE.Group();
    g.position.set(6.95, 0, enfrente + 0.08);
    der.add(g);
    const metal = mate("#3a4256", { metalness: 0.5 });
    pieza(new THREE.BoxGeometry(0.7, 0.025, 0.24), mate("#c9d3e6", { roughness: 0.3 }), g, 0, 0.62, 0);
    for (const x of [-0.33, 0.33]) pieza(new THREE.BoxGeometry(0.02, 0.62, 0.02), metal, g, x, 0.31, 0.1);
    pieza(new THREE.BoxGeometry(0.66, 0.5, 0.01), new THREE.MeshStandardMaterial({ color: "#9fc3e6", transparent: true, opacity: 0.35, roughness: 0.1 }), g, 0, 0.33, 0.11);
    const anuncio = lienzo(128, 200, (c) => { const k = c.createLinearGradient(0, 0, 0, 200); k.addColorStop(0, "#ff8a5b"); k.addColorStop(1, "#7b4bd6"); c.fillStyle = k; c.fillRect(0, 0, 128, 200); c.fillStyle = "#fff4d6"; c.beginPath(); c.arc(64, 80, 34, 0, 7); c.fill(); });
    pieza(new THREE.PlaneGeometry(0.2, 0.32), new THREE.MeshBasicMaterial({ map: anuncio, toneMapped: false, side: THREE.DoubleSide }), g, 0.25, 0.32, 0.105);
    pieza(new THREE.BoxGeometry(0.36, 0.025, 0.08), mate("#b07a4a"), g, -0.08, 0.17, 0.05);
    const panel = pieza(new THREE.BoxGeometry(0.16, 0.05, 0.02), mate("#1d4fa8"), g, -0.25, 0.66, -0.11);
    panel.material.emissive = new THREE.Color("#1d4fa8"); panel.material.emissiveIntensity = 0.4;
  }
  // Un muñeco de nieve en el barrio de Adri, junto a los pinos
  {
    const g = new THREE.Group();
    g.position.set(-7.25, 0, 0.12);
    g.rotation.y = 0.3;
    izq.add(g);
    pieza(new THREE.SphereGeometry(0.13, 16, 12), NIEVE, g, 0, 0.11, 0);
    pieza(new THREE.SphereGeometry(0.095, 16, 12), NIEVE, g, 0, 0.29, 0);
    pieza(new THREE.SphereGeometry(0.068, 16, 12), NIEVE, g, 0, 0.42, 0);
    pieza(new THREE.ConeGeometry(0.014, 0.08, 8).rotateX(Math.PI / 2), mate("#ff8a2e"), g, 0, 0.42, 0.1);
    for (const x of [-0.025, 0.025]) pieza(new THREE.SphereGeometry(0.009, 6, 4), OSCURO, g, x, 0.44, 0.06);
    pieza(new THREE.TorusGeometry(0.06, 0.018, 6, 16).rotateX(Math.PI / 2), mate("#d42a3c"), g, 0, 0.36, 0);
    pieza(new THREE.CylinderGeometry(0.05, 0.05, 0.07, 12), OSCURO, g, 0, 0.5, 0);
    pieza(new THREE.CylinderGeometry(0.075, 0.075, 0.01, 12), OSCURO, g, 0, 0.47, 0);
    for (const l of [-1, 1]) pieza(new THREE.CylinderGeometry(0.006, 0.006, 0.18, 4), mate("#6b4a35"), g, l * 0.13, 0.32, 0).rotation.z = l * 1.0;
  }
  // Semáforo de Madrid: poste gris oscuro, cuerpo negro con viseras y placa de contraste con borde blanco,
  // mirando a los coches; debajo, el de peatones (el muñequito rojo o verde, andando) y el pulsador amarillo.
  const focos = {};
  const peaton = {};
  {
    const g = new THREE.Group();
    g.position.set(SEMAFORO, 0, acera);
    medio.add(g);
    const gris = mate("#3d434b", { metalness: 0.5, roughness: 0.5 });
    const negro = mate("#121417", { roughness: 0.45 });
    pieza(new THREE.CylinderGeometry(0.045, 0.05, 0.05, 10), gris, g, 0, 0.025, 0);
    pieza(new THREE.CylinderGeometry(0.017, 0.019, 1.12, 10), gris, g, 0, 0.56, 0);
    pieza(new THREE.SphereGeometry(0.02, 8, 6), gris, g, 0, 1.12, 0);
    // Los de los coches, de cara a +x (por donde vienen)
    pieza(new RoundedBoxGeometry(0.08, 0.32, 0.1, 2, 0.015), negro, g, 0.045, 0.92, 0);
    pieza(new THREE.BoxGeometry(0.012, 0.4, 0.17), mate("#f2f2f2", { emissive: "#777777", emissiveIntensity: 0.3 }), g, 0.03, 0.92, 0);
    pieza(new THREE.BoxGeometry(0.014, 0.38, 0.15), negro, g, 0.034, 0.92, 0);
    [["rojo", "#ff3b30", 1.02], ["ambar", "#ffb020", 0.92], ["verde", "#33ff99", 0.82]].forEach(([k, color, y]) => {
      const m = brilla("#2a2f3c");
      pieza(new THREE.CircleGeometry(0.03, 18).rotateY(Math.PI / 2), m, g, 0.087, y, 0);
      // Visera: media caña encima de cada luz
      pieza(new THREE.CylinderGeometry(0.036, 0.036, 0.05, 12, 1, true, 0, Math.PI).rotateZ(Math.PI / 2), mate("#121417", { roughness: 0.45, side: THREE.DoubleSide }), g, 0.11, y + 0.004, 0);
      focos[k] = { m, color: new THREE.Color(color), y };
    });
    // El de peatones, de cara a la calle (hacia nosotros), con el muñequito
    const muneco = (andando, color) => lienzo(64, 96, (c) => {
      c.fillStyle = "#0b0c0e";
      c.fillRect(0, 0, 64, 96);
      c.fillStyle = c.strokeStyle = color;
      c.lineCap = "round";
      c.lineWidth = 9;
      c.beginPath(); c.arc(32, 16, 8, 0, 7); c.fill();
      c.beginPath();
      if (andando) {
        c.moveTo(31, 30); c.lineTo(28, 56); // cuerpo
        c.moveTo(28, 56); c.lineTo(18, 84); c.moveTo(28, 56); c.lineTo(42, 82); // piernas
        c.moveTo(31, 34); c.lineTo(18, 50); c.moveTo(31, 34); c.lineTo(44, 46); // brazos
      } else {
        c.moveTo(32, 30); c.lineTo(32, 58);
        c.moveTo(27, 58); c.lineTo(27, 86); c.moveTo(37, 58); c.lineTo(37, 86);
        c.moveTo(24, 34); c.lineTo(22, 58); c.moveTo(40, 34); c.lineTo(42, 58);
      }
      c.stroke();
    });
    peaton.rojo = muneco(false, "#ff3b30");
    peaton.verde = muneco(true, "#33ff99");
    pieza(new RoundedBoxGeometry(0.1, 0.15, 0.06, 2, 0.012), negro, g, 0, 0.64, 0.04);
    peaton.m = new THREE.MeshBasicMaterial({ map: peaton.rojo, toneMapped: false });
    pieza(new THREE.PlaneGeometry(0.06, 0.09), peaton.m, g, 0, 0.64, 0.071);
    pieza(new THREE.BoxGeometry(0.1, 0.012, 0.04), negro, g, 0, 0.72, 0.085);
    // El pulsador: caja amarilla con su botón
    pieza(new RoundedBoxGeometry(0.06, 0.09, 0.04, 2, 0.008), mate("#f2c200", { roughness: 0.5 }), g, 0, 0.4, 0.035);
    pieza(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 12).rotateX(Math.PI / 2), negro, g, 0, 0.41, 0.06);
  }
  // Coches lejanos en la M-40: faros blancos de ida y pilotos rojos de vuelta
  const lejanos = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: 0.09, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false }));
  {
    const n = 14;
    lejanos.geometry.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    lejanos.geometry.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: n }, (_, i) => (i % 2 ? [1, 0.25, 0.2] : [1, 0.95, 0.8])).flat(), 3));
    lejanos.userData.n = n;
    lejanos.frustumCulled = false;
    medio.add(lejanos);
  }

  /* ---------- El su coche de Adri: azul, con el techo blanco ---------- */

  const coche = new THREE.Group();
  const cuerpoCoche = new THREE.Group(); // lo que se mueve con los baches
  coche.add(cuerpoCoche);
  const haz = new THREE.Group();
  {
    // Contorno con esquinas redondeadas: [x, y, radio]
    const forma = (pts) => {
      const f = new THREE.Shape();
      const P = pts.map(([x, y]) => new THREE.Vector2(x, y));
      const n = P.length;
      for (let i = 0; i < n; i++) {
        const [a, b, c] = [P[(i + n - 1) % n], P[i], P[(i + 1) % n]];
        const r = pts[i][2] ?? 0;
        const p1 = b.clone().add(a.clone().sub(b).setLength(Math.min(r, a.distanceTo(b) / 2)));
        const p2 = b.clone().add(c.clone().sub(b).setLength(Math.min(r, c.distanceTo(b) / 2)));
        if (i === 0) f.moveTo(p1.x, p1.y);
        else f.lineTo(p1.x, p1.y);
        f.quadraticCurveTo(b.x, b.y, p2.x, p2.y);
      }
      f.closePath();
      return f;
    };
    const perfil = (pts, ancho, bisel, huecos = []) => {
      const f = forma(pts);
      for (const h of huecos) f.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
      const g = new THREE.ExtrudeGeometry(f, { depth: ancho, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel, bevelSegments: 4, curveSegments: 8 });
      g.translate(0, 0, -ancho / 2);
      return g;
    };
    const azul = mate("#2468c8", { roughness: 0.22, metalness: 0.35 });
    const azulClaro = mate("#4f92e8", { roughness: 0.25, metalness: 0.3 });
    const blanco = mate("#f4f5f7", { roughness: 0.25 });
    const negro = mate("#14161d", { roughness: 0.45 });
    const lunas = mate("#1b2130", { roughness: 0.12, metalness: 0.4 });
    const plata = mate("#d3d7de", { metalness: 0.85, roughness: 0.22 });
    const cromo = mate("#e2e6ee", { metalness: 0.9, roughness: 0.15 });
    // La carrocería: morro alto y redondeado, capó que sube hasta la luna, cintura que sube hacia atrás
    pieza(perfil([[-0.6, 0.1, 0.03], [0.6, 0.1, 0.03], [0.655, 0.15, 0.05], [0.66, 0.235, 0.07], [0.6, 0.29, 0.1], [0.24, 0.335, 0.05], [-0.48, 0.355, 0.05], [-0.615, 0.33, 0.05], [-0.635, 0.16, 0.03]], 0.5, 0.035), azul, cuerpoCoche);
    // Las lunas: luna delantera muy tumbada, techo que cae un poco y portón casi recto; pilares negros
    const ventanillas = [
      [[0.17, 0.36], [0.015, 0.462], [-0.18, 0.468], [-0.18, 0.36]],
      [[-0.215, 0.36], [-0.215, 0.468], [-0.415, 0.462], [-0.415, 0.36]],
      [[-0.445, 0.36], [-0.445, 0.455], [-0.525, 0.37]],
    ];
    pieza(perfil([[0.25, 0.335, 0.02], [-0.01, 0.49, 0.07], [-0.47, 0.49, 0.07], [-0.575, 0.355, 0.03]], 0.42, 0.03, ventanillas), lunas, cuerpoCoche);
    const cristal = new THREE.MeshStandardMaterial({ color: "#5d7fb0", roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide });
    for (const z of [-0.215, 0.215]) for (const h of ventanillas) pieza(new THREE.ShapeGeometry(new THREE.Shape(h.map(([x, y]) => new THREE.Vector2(x, y)))), cristal, cuerpoCoche, 0, 0, z);
    // El techo blanco, con su curva
    const techo = pieza(new RoundedBoxGeometry(0.5, 0.032, 0.46, 3, 0.015), blanco, cuerpoCoche, -0.245, 0.513, 0);
    techo.rotation.z = -0.012;
    // Laterales: la línea de hombros, las puertas, las manetas, el faldón negro y los pasos de rueda
    for (const l of [-1, 1]) {
      const z = l * 0.287;
      pieza(new THREE.BoxGeometry(1.02, 0.008, 0.004), azulClaro, cuerpoCoche, 0.0, 0.29, z);
      pieza(new THREE.BoxGeometry(0.9, 0.035, 0.006), negro, cuerpoCoche, 0, 0.115, z);
      for (const x of [0.2, -0.2, -0.47]) pieza(new THREE.BoxGeometry(0.004, 0.2, 0.004), negro, cuerpoCoche, x, 0.235, z);
      for (const x of [-0.06, -0.36]) pieza(new THREE.BoxGeometry(0.055, 0.012, 0.008), cromo, cuerpoCoche, x, 0.3, z + l * 0.002);
      for (const x of [0.38, -0.38]) {
        const arco = pieza(new THREE.RingGeometry(0.108, 0.132, 24, 1, 0, Math.PI), negro, cuerpoCoche, x, 0.105, z + l * 0.003);
        if (l < 0) arco.rotation.y = Math.PI;
        arco.material.side = THREE.DoubleSide;
      }
      // Retrovisor azul con su pie
      pieza(new RoundedBoxGeometry(0.07, 0.042, 0.065, 2, 0.016), azul, cuerpoCoche, 0.19, 0.37, l * 0.315);
      pieza(new THREE.BoxGeometry(0.03, 0.012, 0.04), negro, cuerpoCoche, 0.2, 0.348, l * 0.29);
    }
    // El morro, pintado: parrilla con marco cromado y lamas, el logo, faros afilados, toma de aire y antinieblas
    let luzF;
    const lucesF = lienzo(256, 128, (k) => { k.fillStyle = "#000"; k.fillRect(0, 0, 256, 128); luzF = k; });
    const frente = lienzo(256, 128, (c) => {
      // parrilla: trapecio más ancho arriba
      const parrilla = (k) => { k.beginPath(); k.moveTo(78, 40); k.lineTo(178, 40); k.lineTo(166, 72); k.lineTo(90, 72); k.closePath(); };
      c.fillStyle = "#e9edf3"; parrilla(c); c.fill();
      c.save(); c.translate(128, 56); c.scale(0.92, 0.82); c.translate(-128, -56); c.fillStyle = "#111318"; parrilla(c); c.fill(); c.restore();
      c.strokeStyle = "#3a3e48"; c.lineWidth = 2;
      for (let x = 88; x < 170; x += 6) { c.beginPath(); c.moveTo(x, 46); c.lineTo(x + (x - 128) * -0.06, 68); c.stroke(); }
      c.fillStyle = "#e9edf3"; c.beginPath(); c.arc(128, 31, 6, 0, 7); c.fill();
      c.fillStyle = "#2a7a3a"; c.beginPath(); c.arc(128, 31, 3.5, 0, 7); c.fill();
      // faros: afilados, en dark, con la luz por dentro
      for (const l of [-1, 1]) {
        const faro = (k) => { k.beginPath(); k.moveTo(128 + l * 62, 40); k.lineTo(128 + l * 122, 30); k.lineTo(128 + l * 120, 50); k.lineTo(128 + l * 66, 58); k.closePath(); };
        c.fillStyle = "#2a2e38"; faro(c); c.fill();
        c.strokeStyle = "#cfd5df"; c.lineWidth = 2; faro(c); c.stroke();
        c.fillStyle = "#fff5d8"; c.beginPath(); c.arc(128 + l * 100, 42, 7, 0, 7); c.fill();
        luzF.fillStyle = "#fff0c8"; luzF.beginPath(); luzF.arc(128 + l * 100, 42, 7, 0, 7); luzF.fill();
        luzF.fillRect(128 + l * (l > 0 ? 66 : 118), 50, 52, 3);
        // antiniebla
        c.fillStyle = "#1a1c22"; c.fillRect(128 + l * 96 - 14, 92, 28, 14);
        c.fillStyle = "#d9dde6"; c.beginPath(); c.arc(128 + l * 96, 99, 5, 0, 7); c.fill();
      }
      // toma de aire de abajo, con rejilla
      c.fillStyle = "#121318";
      c.beginPath(); c.moveTo(70, 86); c.lineTo(186, 86); c.lineTo(178, 110); c.lineTo(78, 110); c.closePath(); c.fill();
      c.strokeStyle = "#2c2f37"; c.lineWidth = 1.5;
      for (let y = 90; y < 108; y += 5) { c.beginPath(); c.moveTo(78, y); c.lineTo(178, y); c.stroke(); }
      // matrícula
      c.fillStyle = "#f6f6f2"; c.fillRect(100, 74, 56, 11);
      c.fillStyle = "#2b4fa8"; c.fillRect(100, 74, 6, 11);
    });
    lucesF.needsUpdate = true;
    const morro = pieza(new THREE.PlaneGeometry(0.5, 0.25), new THREE.MeshStandardMaterial({ map: frente, emissive: "#ffffff", emissiveMap: lucesF, transparent: true, alphaTest: 0.3, roughness: 0.4 }), cuerpoCoche, 0.697, 0.205, 0);
    morro.rotation.y = Math.PI / 2;
    // Detrás: pilotos rojos en las esquinas y la matrícula
    for (const l of [-1, 1]) {
      const p = pieza(new THREE.BoxGeometry(0.02, 0.06, 0.08), brilla("#ff2d2d"), cuerpoCoche, -0.665, 0.285, l * 0.215);
      p.rotation.y = l * 0.3;
    }
    pieza(new THREE.BoxGeometry(0.01, 0.045, 0.15), mate("#f4f4f4"), cuerpoCoche, -0.672, 0.2, 0);
    pieza(new THREE.BoxGeometry(0.012, 0.045, 0.42), negro, cuerpoCoche, -0.665, 0.13, 0);
    // Ruedas: neumático y llanta plateada de radios finos
    const gRadio = new THREE.BoxGeometry(0.056, 0.006, 0.011);
    gRadio.translate(0.036, 0.046, 0);
    for (const [x, z] of [[0.38, -0.26], [0.38, 0.26], [-0.38, -0.26], [-0.38, 0.26]]) {
      const r = pieza(new THREE.CylinderGeometry(0.105, 0.105, 0.09, 20), mate("#15161c"), coche, x, 0.105, z);
      r.rotation.x = Math.PI / 2;
      const cara = z > 0 ? 1 : -1;
      pieza(new THREE.CylinderGeometry(0.072, 0.072, 0.092, 20), mate("#3b3f48", { metalness: 0.5 }), r);
      pieza(new THREE.TorusGeometry(0.07, 0.006, 6, 24).rotateX(Math.PI / 2), plata, r, 0, cara * 0.046, 0);
      for (let k = 0; k < 10; k++) {
        const radio = pieza(gRadio, plata, r, 0, 0, 0);
        radio.rotation.y = (k / 10) * Math.PI * 2;
        if (cara < 0) radio.scale.y = -1;
      }
      pieza(new THREE.CylinderGeometry(0.016, 0.016, 0.096, 10), cromo, r);
    }
    // Los faros alumbran la calle
    const cono = new THREE.ConeGeometry(0.42, 1.5, 16, 1, true);
    cono.rotateZ(Math.PI / 2);
    cono.translate(1.4, 0.2, 0);
    pieza(cono, new THREE.MeshBasicMaterial({ color: "#fff1c2", transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide }), haz);
    cuerpoCoche.add(haz);
    coche.rotation.y = Math.PI; // va hacia el barrio de Adri, a la izquierda
    coche.position.set(MARIA.ventana + 0.95, 0, CALLE.z - 0.18);
    mundo.add(coche);
  }
  // El asiento del conductor (a la izquierda: hacia la cámara)
  const ASIENTO = new THREE.Vector3(-0.03, 0.15, -0.08);

  /* ---------- La casa de las dos ---------- */

  const casa = new THREE.Group();
  casa.position.set(CASA.x, 0, CASA.z);
  casa.scale.setScalar(0.001);
  casa.visible = false;
  mundo.add(casa);
  const VENTANAL = { x: -0.6, y: 0.54, ancho: 0.42, alto: 0.6 }; // el del salón, por donde entra la cámara
  const ventanaCasa = new THREE.Vector3(VENTANAL.x, VENTANAL.y, CASA.fondo / 2);
  const bombillasCasa = { malla: null, colores: [], encendidas: -1 };
  const hojas = []; // las dos hojas del ventanal, que se abren al llegar
  let guirnalda = null;
  // El cristal del ventanal: primero, un cuarto pintado; al acercarse, el salón de verdad (portal.rt, pintado por salon3d.js),
  // tomado de la pantalla en el mismo sitio. Así, cuando el ventanal llena la pantalla, ya es el salón y el cambio no se nota.
  const portal = { rt: null, tam: new THREE.Vector2(1, 1) };
  const matPortal = new THREE.ShaderMaterial({
    uniforms: { salon: { value: null }, pintado: { value: null }, tam: { value: portal.tam }, mezcla: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform sampler2D salon; uniform sampler2D pintado; uniform vec2 tam; uniform float mezcla; varying vec2 vUv;
      void main() {
        gl_FragColor = vec4(texture2D(salon, gl_FragCoord.xy / tam).rgb, 1.0);
        #include <tonemapping_fragment>
        gl_FragColor.rgb = mix(texture2D(pintado, vUv).rgb, gl_FragColor.rgb, mezcla);
        #include <colorspace_fragment>
      }`,
  });
  {
    const { ancho: w, alto: h, fondo: d } = CASA;
    const f = d / 2; // la fachada
    // Fachada: enfoscado crema, zócalo de piedra y esquinas de piedra blanca
    const matFachada = fachada(w, h, (c, l, px, a) => {
      c.fillStyle = "#f0dfc0";
      c.fillRect(0, 0, c.canvas.width, c.canvas.height);
      for (let k = 0; k < 700; k++) { c.fillStyle = `rgba(${azar() < 0.5 ? "255,250,235" : "160,120,80"},.07)`; c.fillRect(azar(0, c.canvas.width), azar(0, c.canvas.height), azar(2, 7), azar(2, 7)); }
      const [, zy] = a(0, 0.2);
      c.fillStyle = "#9c948a";
      c.fillRect(0, zy, c.canvas.width, c.canvas.height - zy);
      c.strokeStyle = "#7d766d";
      c.lineWidth = 3;
      for (let y = zy; y < c.canvas.height; y += 16) for (let x = ((y - zy) / 16) % 2 ? -18 : 0; x < c.canvas.width; x += 36) c.strokeRect(x, y, 36, 16);
      for (const lado of [0, c.canvas.width - 30]) for (let y = 0; y < zy; y += 26) { c.fillStyle = "#faf5ea"; c.fillRect(lado + ((y / 26) % 2 ? 6 : 0), y + 2, 24, 22); }
    });
    const lado = mate("#e8d6b6");
    pieza(new THREE.BoxGeometry(w, h, d), [lado, lado, lado, lado, matFachada, lado], casa, 0, h / 2, 0);
    // Tejado de teja roja, con nieve encima y los bordes blancos
    const teja = lienzo(128, 128, (c) => {
      c.fillStyle = "#b5453a";
      c.fillRect(0, 0, 128, 128);
      for (let y = 0; y < 128; y += 16) for (let x = (y / 16) % 2 ? -8 : 0; x < 128; x += 16) {
        c.fillStyle = `hsl(${6 + azar(-3, 3)}, 55%, ${40 + azar(-5, 5)}%)`;
        c.beginPath(); c.arc(x + 8, y + 10, 8, 0, Math.PI); c.fill();
      }
    });
    teja.wrapS = teja.wrapT = THREE.RepeatWrapping;
    teja.repeat.set(3, 3);
    // El hastial (el triángulo de pared bajo el tejado), del color de la fachada y al ras de ella
    const CUMBRE = 0.78;
    const hastial = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, CUMBRE)]), { depth: d, bevelEnabled: false });
    hastial.translate(0, h, -d / 2);
    pieza(hastial, mate("#f0dfc0"), casa);
    // Dos faldones de teja que vuelan sobre la fachada, con su capa de nieve y la cumbrera
    const inclina = Math.atan2(CUMBRE, w / 2);
    const falda = Math.hypot(w / 2, CUMBRE);
    const VUELO = 0.2;
    teja.repeat.set(4, 3);
    const matTeja = new THREE.MeshStandardMaterial({ map: teja, roughness: 0.8 });
    for (const l of [-1, 1]) {
      const g = new THREE.Group();
      g.position.set(0, h + CUMBRE, 0);
      g.rotation.z = -l * inclina;
      casa.add(g);
      // En el grupo, x va de la cumbrera (0) hacia el alero (l * falda); y sale del tejado
      pieza(new THREE.BoxGeometry(falda + VUELO, 0.06, d + 0.3), matTeja, g, l * (falda + VUELO) / 2, 0.03, 0);
      pieza(new THREE.BoxGeometry(falda + VUELO - 0.12, 0.045, d + 0.26), NIEVE, g, l * (falda + VUELO - 0.12) / 2, 0.08, 0);
      // Canto blanco del alero: asoma un pelín por la punta para no compartir cara con la teja (si no, parpadea)
      pieza(new THREE.BoxGeometry(falda + VUELO + 0.012, 0.03, 0.03), mate("#faf5ea"), g, l * (falda + VUELO + 0.012) / 2, 0.0, d / 2 + 0.15);
    }
    pieza(new THREE.CylinderGeometry(0.05, 0.05, d + 0.34, 10).rotateX(Math.PI / 2), NIEVE, casa, 0, h + CUMBRE + 0.07, 0); // más larga que la teja: sus tapas no caen sobre el canto del faldón
    // Ventanuco redondo en el hastial, encendido
    pieza(new THREE.TorusGeometry(0.12, 0.025, 8, 24), mate("#faf5ea"), casa, 0, h + 0.3, f + 0.02);
    pieza(new THREE.CircleGeometry(0.11, 24), brilla("#ffc677"), casa, 0, h + 0.3, f + 0.006);
    for (const r of [0, Math.PI / 2]) pieza(new THREE.BoxGeometry(0.22, 0.015, 0.01), mate("#faf5ea"), casa, 0, h + 0.3, f + 0.012).rotation.z = r;
    // Chimenea de ladrillo
    pieza(new THREE.BoxGeometry(0.2, 0.55, 0.2), matLadrillo, casa, 0.55, h + 0.55, -0.2);
    pieza(new THREE.BoxGeometry(0.25, 0.05, 0.25), mate("#7c6a60"), casa, 0.55, h + 0.84, -0.2);
    pieza(new THREE.BoxGeometry(0.22, 0.04, 0.22), NIEVE, casa, 0.55, h + 0.88, -0.2);

    // Ventanas: marco blanco con cruz, cortinas, contraventanas verdes y jardinera con flores de Pascua
    const interior = lienzo(128, 96, (c) => {
      const g = c.createRadialGradient(64, 60, 4, 64, 60, 80);
      g.addColorStop(0, "#ffe2a8");
      g.addColorStop(1, "#f2a85a");
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 96);
      c.fillStyle = "#c8574a";
      for (const x of [0, 104]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 24, 0); c.quadraticCurveTo(x + (x ? 0 : 24) + (x ? 6 : -6), 50, x + (x ? 24 : 0), 96); c.lineTo(x + (x ? 0 : 0), 96); c.fill(); }
      c.fillStyle = "#3d6b3f";
      c.beginPath(); c.moveTo(64, 30); c.lineTo(48, 84); c.lineTo(80, 84); c.fill();
      for (const [x, y, k] of [[58, 60, "#ff5a4d"], [70, 70, "#ffd21f"], [62, 76, "#4fc3ff"], [66, 50, "#ff8fd0"]]) { c.fillStyle = k; c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill(); }
    });
    const matInterior = new THREE.MeshBasicMaterial({ map: interior, toneMapped: false });
    matPortal.uniforms.pintado.value = interior;
    const blancoM = mate("#faf5ea");
    const verde = mate("#2f6b57");
    const lamas = mate("#255647");
    const flor = brilla("#e0303a");
    const colores = ["#ff5a4d", "#ffd21f", "#4fc3ff", "#6be08a", "#ff8fd0"].map((k) => new THREE.Color(k));
    // Ventana pintada por dentro: marco blanco con cruz, nieve en el dintel, contraventanas verdes y, si toca, jardinera
    function ventanita(x, y, an, al, jardinera) {
      pieza(new THREE.PlaneGeometry(an, al), matInterior, casa, x, y, f + 0.005);
      pieza(new THREE.BoxGeometry(an + 0.08, 0.05, 0.05), blancoM, casa, x, y + al / 2 + 0.02, f + 0.02);
      pieza(new THREE.BoxGeometry(an + 0.06, 0.015, 0.06), NIEVE, casa, x, y + al / 2 + 0.05, f + 0.025);
      pieza(new THREE.BoxGeometry(an + 0.12, 0.04, 0.09), blancoM, casa, x, y - al / 2 - 0.02, f + 0.035);
      for (const l of [-1, 1]) pieza(new THREE.BoxGeometry(0.04, al + 0.06, 0.05), blancoM, casa, x + l * (an / 2 + 0.02), y, f + 0.02);
      pieza(new THREE.BoxGeometry(0.02, al, 0.03), blancoM, casa, x, y, f + 0.02);
      pieza(new THREE.BoxGeometry(an, 0.02, 0.03), blancoM, casa, x, y + 0.02, f + 0.02);
      // Contraventanas abiertas, con lamas
      const ca = an * 0.37;
      for (const l of [-1, 1]) {
        const cv = pieza(new THREE.BoxGeometry(ca, al + 0.08, 0.025), verde, casa, x + l * (an / 2 + 0.04 + ca / 2), y, f + 0.015);
        const n = Math.round(al / 0.06) + 1;
        for (let k = 0; k < n; k++) pieza(new THREE.BoxGeometry(ca - 0.02, 0.012, 0.012), lamas, cv, 0, -(al / 2) + k * ((al) / (n - 1)), 0.016);
      }
      if (jardinera) {
        pieza(new THREE.BoxGeometry(an + 0.04, 0.08, 0.1), mate("#7a4a32"), casa, x, y - al / 2 - 0.08, f + 0.07);
        const flores = Math.round(an / 0.08);
        for (let k = 0; k < flores; k++) pieza(new THREE.SphereGeometry(0.035, 8, 6), k % 2 ? flor : mate("#2f7a4a"), casa, x - an / 2 + 0.03 + k * ((an - 0.06) / (flores - 1)), y - al / 2 - 0.02, f + 0.08);
        pieza(new THREE.BoxGeometry(an + 0.04, 0.015, 0.1), NIEVE, casa, x, y - al / 2 + 0.015, f + 0.07);
      } else pieza(new THREE.BoxGeometry(an + 0.1, 0.015, 0.08), NIEVE, casa, x, y - al / 2 + 0.008, f + 0.04);
    }
    ventanita(0.66, 0.56, 0.34, 0.34, true); // la cocina
    ventanita(-0.55, 1.13, 0.3, 0.26, false); // arriba, los dormitorios
    ventanita(0.55, 1.13, 0.3, 0.26, false);

    // El ventanal del salón, de dos hojas. Detrás no hay un dibujo: al acercarse se ve el salón de verdad,
    // que salon3d.js pinta aparte (portal) y aquí se pega en el cristal según dónde cae en la pantalla.
    const VT = VENTANAL;
    pieza(new THREE.PlaneGeometry(VT.ancho, VT.alto), matPortal, casa, VT.x, VT.y, f + 0.004);
    pieza(new THREE.BoxGeometry(VT.ancho + 0.1, 0.06, 0.06), blancoM, casa, VT.x, VT.y + VT.alto / 2 + 0.03, f + 0.02);
    pieza(new THREE.BoxGeometry(VT.ancho + 0.08, 0.018, 0.07), NIEVE, casa, VT.x, VT.y + VT.alto / 2 + 0.068, f + 0.025);
    pieza(new THREE.BoxGeometry(VT.ancho + 0.14, 0.04, 0.1), blancoM, casa, VT.x, VT.y - VT.alto / 2 - 0.02, f + 0.04);
    pieza(new THREE.BoxGeometry(VT.ancho + 0.12, 0.016, 0.1), NIEVE, casa, VT.x, VT.y - VT.alto / 2 + 0.008, f + 0.04);
    for (const l of [-1, 1]) pieza(new THREE.BoxGeometry(0.045, VT.alto + 0.06, 0.05), blancoM, casa, VT.x + l * (VT.ancho / 2 + 0.022), VT.y, f + 0.02);
    const cristalM = new THREE.MeshStandardMaterial({ color: "#dbe8ff", transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.2, depthWrite: false });
    for (const l of [-1, 1]) {
      // La bisagra, en el lado; la hoja va hacia el centro
      const g = new THREE.Group();
      g.position.set(VT.x + l * VT.ancho / 2, VT.y, f + 0.022);
      casa.add(g);
      const a = VT.ancho / 2;
      const cx = -l * a / 2;
      for (const y of [-VT.alto / 2 + 0.012, VT.alto / 2 - 0.012]) pieza(new THREE.BoxGeometry(a, 0.024, 0.02), blancoM, g, cx, y, 0);
      for (const x of [cx - a / 2 + 0.012, cx + a / 2 - 0.012]) pieza(new THREE.BoxGeometry(0.024, VT.alto, 0.02), blancoM, g, x, 0, 0);
      for (const y of [-VT.alto / 6, VT.alto / 6]) pieza(new THREE.BoxGeometry(a, 0.014, 0.014), blancoM, g, cx, y, 0);
      pieza(new THREE.PlaneGeometry(a, VT.alto), cristalM, g, cx, 0, -0.004);
      g.userData.lado = l;
      hojas.push(g);
    }
    // Una guirnalda de bombillas colgando sobre el ventanal
    {
      const n = 9;
      const b = s.copias(new THREE.SphereGeometry(0.016, 8, 6).scale(1, 1.3, 1), new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true }), n, casa, (o, i) => {
        const u = i / (n - 1);
        o.position.set(VT.x + (u - 0.5) * (VT.ancho + 0.06), VT.y + VT.alto / 2 + 0.02 - Math.sin(u * Math.PI) * 0.05, f + 0.065);
      }, false);
      for (let i = 0; i < n; i++) b.setColorAt(i, colores[i % 5]);
      guirnalda = b; // al entrar se desvanece: de cerca pasaría por delante como globos
    }

    // La puerta: madera con cuarterones, un cristalito encendido, pomo dorado y la corona
    const madera = mate("#7a4a32");
    pieza(new THREE.BoxGeometry(0.4, 0.68, 0.06), blancoM, casa, 0.01, 0.34 + 0.05, f + 0.01);
    pieza(new THREE.BoxGeometry(0.32, 0.6, 0.04), madera, casa, 0.01, 0.33 + 0.05, f + 0.03);
    for (const [px, py] of [[-0.07, 0.22], [0.09, 0.22], [-0.07, 0.4], [0.09, 0.4]]) pieza(new THREE.BoxGeometry(0.11, 0.13, 0.01), mate("#8c5a3e"), casa, px, py, f + 0.055);
    pieza(new THREE.PlaneGeometry(0.2, 0.07), brilla("#ffd08a"), casa, 0.01, 0.58, f + 0.055);
    pieza(new THREE.SphereGeometry(0.018, 8, 6), mate("#e2b850", { metalness: 0.8, roughness: 0.3 }), casa, 0.13, 0.33, f + 0.06);
    const corona = pieza(new THREE.TorusGeometry(0.075, 0.025, 8, 20), mate("#2f7a4a", { flatShading: true }), casa, 0.01, 0.46, f + 0.07);
    pieza(new THREE.BoxGeometry(0.05, 0.035, 0.02), flor, corona, 0, -0.075, 0.01);
    // Escalones y un porche: dos postes blancos y un tejadillo a dos aguas, con nieve en cada lado
    for (let k = 0; k < 2; k++) pieza(new THREE.BoxGeometry(0.56 - k * 0.06, 0.05, 0.3 - k * 0.1), mate("#b9b2a6"), casa, 0.01, 0.025 + k * 0.05, f + 0.15 - k * 0.05);
    const PORCHE = { ancho: 0.36, alto: 0.18, fondo: 0.3, y: 0.8 };
    const tejadillo = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-PORCHE.ancho, 0), new THREE.Vector2(PORCHE.ancho, 0), new THREE.Vector2(0, PORCHE.alto)]), { depth: PORCHE.fondo, bevelEnabled: false });
    tejadillo.translate(0.01, PORCHE.y, f);
    pieza(tejadillo, new THREE.MeshStandardMaterial({ map: teja, roughness: 0.8 }), casa);
    const caida = Math.atan2(PORCHE.alto, PORCHE.ancho);
    for (const l of [-1, 1]) {
      pieza(new THREE.BoxGeometry(Math.hypot(PORCHE.ancho, PORCHE.alto) + 0.03, 0.03, PORCHE.fondo + 0.02), NIEVE, casa, 0.01 + l * PORCHE.ancho / 2, PORCHE.y + PORCHE.alto / 2 + 0.02, f + PORCHE.fondo / 2).rotation.z = -l * caida;
      pieza(new THREE.BoxGeometry(0.04, PORCHE.y, 0.04), blancoM, casa, 0.01 + l * 0.3, PORCHE.y / 2, f + PORCHE.fondo - 0.04);
      pieza(new THREE.BoxGeometry(0.06, 0.03, 0.06), blancoM, casa, 0.01 + l * 0.3, 0.015, f + PORCHE.fondo - 0.04);
    }
    pieza(new THREE.BoxGeometry(PORCHE.ancho * 2, 0.03, 0.03), blancoM, casa, 0.01, PORCHE.y - 0.005, f + PORCHE.fondo - 0.04);
    // Un farolillo colgando del porche
    pieza(new THREE.CylinderGeometry(0.004, 0.004, 0.06, 4), mate("#2a2522"), casa, 0.01, PORCHE.y - 0.04, f + PORCHE.fondo - 0.08);
    pieza(new THREE.BoxGeometry(0.06, 0.08, 0.06), mate("#2a2522", { metalness: 0.5 }), casa, 0.01, PORCHE.y - 0.11, f + PORCHE.fondo - 0.08);
    pieza(new THREE.BoxGeometry(0.045, 0.055, 0.045), brilla("#ffd48a"), casa, 0.01, PORCHE.y - 0.11, f + PORCHE.fondo - 0.08);
    // Abetos en maceta a los lados de los escalones
    for (const l of [-1, 1]) {
      const x = 0.01 + l * 0.39;
      pieza(new THREE.CylinderGeometry(0.06, 0.05, 0.09, 12), mate("#b85b3a"), casa, x, 0.045, f + 0.3);
      pieza(new THREE.ConeGeometry(0.075, 0.22, 9), mate("#24503a", { flatShading: true }), casa, x, 0.2, f + 0.3);
      pieza(new THREE.ConeGeometry(0.035, 0.07, 9), NIEVE, casa, x, 0.29, f + 0.3);
    }
    // Un muñeco de nieve en el jardín, con bufanda roja, gorro y nariz de zanahoria
    {
      const m = new THREE.Group();
      m.position.set(0.84, 0, f + 0.3);
      m.rotation.y = -0.35;
      casa.add(m);
      const blanco = mate("#f6f8ff", { roughness: 0.9, emissive: "#7d8cc4", emissiveIntensity: 0.25 });
      pieza(new THREE.SphereGeometry(0.1, 16, 12), blanco, m, 0, 0.085, 0);
      pieza(new THREE.SphereGeometry(0.072, 16, 12), blanco, m, 0, 0.225, 0);
      pieza(new THREE.SphereGeometry(0.052, 16, 12), blanco, m, 0, 0.33, 0);
      pieza(new THREE.TorusGeometry(0.05, 0.016, 8, 18).rotateX(Math.PI / 2), mate("#d0303a"), m, 0, 0.285, 0);
      pieza(new THREE.BoxGeometry(0.03, 0.07, 0.012), mate("#d0303a"), m, 0.03, 0.25, 0.045).rotation.z = 0.25;
      pieza(new THREE.ConeGeometry(0.012, 0.06, 8).rotateX(Math.PI / 2), mate("#f08a2a"), m, 0, 0.33, 0.075);
      for (const l of [-1, 1]) pieza(new THREE.SphereGeometry(0.007, 6, 4), mate("#1d1b22"), m, l * 0.018, 0.345, 0.047);
      for (const y of [0.2, 0.235]) pieza(new THREE.SphereGeometry(0.007, 6, 4), mate("#1d1b22"), m, 0, y, 0.071);
      pieza(new THREE.CylinderGeometry(0.05, 0.05, 0.008, 16), mate("#1d1b22"), m, 0, 0.372, 0);
      pieza(new THREE.CylinderGeometry(0.032, 0.034, 0.05, 16), mate("#1d1b22"), m, 0, 0.4, 0);
      for (const l of [-1, 1]) pieza(new THREE.CylinderGeometry(0.004, 0.003, 0.12, 4), madera, m, l * 0.1, 0.25, 0).rotation.z = l * 1.0;
    }
    // Un abeto grande junto a la valla, con bombillas
    {
      const x = -1.3;
      const z = f + 0.2;
      pieza(new THREE.CylinderGeometry(0.03, 0.035, 0.14, 8), madera, casa, x, 0.07, z);
      const hoja = mate("#24503a", { flatShading: true });
      [[0.3, 0.38, 0.32], [0.24, 0.32, 0.56], [0.16, 0.26, 0.77]].forEach(([r, al, y]) => {
        pieza(new THREE.ConeGeometry(r, al, 9), hoja, casa, x, y, z);
        pieza(new THREE.ConeGeometry(r * 0.55, al * 0.4, 9), NIEVE, casa, x, y + al * 0.3, z);
      });
      const n = 14;
      const b = s.copias(new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), n, casa, (o, i) => {
        const u = i / n;
        const y = 0.18 + u * 0.68;
        const r = 0.3 * (1 - u * 0.75) - 0.02;
        const a = i * 2.4;
        o.position.set(x + Math.sin(a) * r, y, z + Math.abs(Math.cos(a)) * r);
      }, false);
      for (let i = 0; i < n; i++) b.setColorAt(i, colores[(i * 2) % 5]);
      pieza(new THREE.OctahedronGeometry(0.04), brilla("#ffd21f"), casa, x, 0.93, z);
    }
    // Valla blanca con nieve, abierta en el camino de la puerta, y el buzón
    const tablas = [];
    for (let x = -w / 2 - 0.1; x < w / 2 + 0.1; x += 0.08) if (Math.abs(x - 0.01) > 0.3) tablas.push(x);
    s.copias(new THREE.BoxGeometry(0.035, 0.18, 0.015), blancoM, tablas.length, casa, (o, i) => o.position.set(tablas[i], 0.09, f + 0.45), false);
    for (const [x0, x1] of [[-w / 2 - 0.12, -0.29], [0.31, w / 2 + 0.12]]) {
      pieza(new THREE.BoxGeometry(x1 - x0, 0.025, 0.012), blancoM, casa, (x0 + x1) / 2, 0.12, f + 0.44);
      pieza(new THREE.BoxGeometry(x1 - x0, 0.015, 0.03), NIEVE, casa, (x0 + x1) / 2, 0.19, f + 0.45);
    }
    pieza(new THREE.BoxGeometry(0.4, 0.008, 0.44), mate("#c9c1b4"), casa, 0.01, 0.004, f + 0.22); // el camino
    pieza(new THREE.CylinderGeometry(0.012, 0.012, 0.26, 6), madera, casa, 0.5, 0.13, f + 0.5);
    pieza(new RoundedBoxGeometry(0.1, 0.07, 0.13, 2, 0.02), mate("#c8202e"), casa, 0.5, 0.29, f + 0.5);
    pieza(new THREE.BoxGeometry(w + 0.4, 0.04, 0.6), ACERA, casa, 0, 0.02, f + 0.3);
    // Luces de colores en el alero
    const bombillas = [];
    for (const l of [-1, 1]) for (let k = 0; k <= 9; k++) {
      const s = (1 - k / 9) * (falda + VUELO - 0.03);
      bombillas.push([l * s * Math.cos(inclina), h + CUMBRE - s * Math.sin(inclina) - 0.035, f + 0.16]);
    }
    bombillas.sort((a, b) => a[1] - b[1]); // de abajo arriba: se encienden en ese orden
    const luces = new THREE.Group();
    casa.add(luces);
    const b = s.copias(new THREE.SphereGeometry(0.022, 8, 6).scale(1, 1.3, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), bombillas.length, luces, (o, i) => o.position.set(...bombillas[i]), false);
    bombillas.forEach((_, i) => b.setColorAt(i, colores[i % 5]));
    bombillasCasa.malla = b;
    bombillasCasa.colores = bombillas.map((_, i) => colores[i % 5]);
  }

  /* ---------- Luces: halos, nieve, humo y el mensaje ---------- */

  const punto = lienzo(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.25, "rgba(255,255,255,.55)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  for (const m of [matFaro, matHaloMetro, fila.material, matGuirnalda, matLucesArbol]) m.map = punto;
  const matHalo = new THREE.PointsMaterial({ size: 0.55, map: punto, color: "#ffcf80", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  for (const [padre, lista] of halos) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(lista.flat(), 3));
    padre.add(new THREE.Points(g, matHalo));
  }
  // El halo del semáforo cambia de color y de sitio
  // Halo del semáforo
  const haloSemaforo = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([SEMAFORO + 0.1, 1, acera], 3)),
    new THREE.PointsMaterial({ size: 0.45, map: punto, color: "#ff4040", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  medio.add(haloSemaforo);

  const COPOS = 260;
  const nieve = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: 0.05, map: punto, color: "#ffffff", transparent: true, depthWrite: false, toneMapped: false }));
  {
    const p = new Float32Array(COPOS * 3);
    for (let i = 0; i < COPOS; i++) p.set([azar(-9.5, 9.5), azar(0, 5.5), azar(-4, 2.5)], i * 3);
    nieve.geometry.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    nieve.frustumCulled = false;
    mundo.add(nieve);
  }
  const humo = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: 0.32, map: punto, color: "#c9d0e8", transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }));
  humo.geometry.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(5 * 3), 3));
  humo.frustumCulled = false;
  casa.add(humo);
  // Lo que se hunde al final: las dos casas y las bocas de metro (cada una sabe su altura y su sitio)
  const hunden = [casaAdri.g, casaMaria.g, ...bocas];
  for (const g of hunden) {
    const caja = new THREE.Box3().setFromObject(g);
    g.userData.alto = caja.max.y - Math.min(0, caja.min.y);
    g.userData.x = g.position.x;
  }
  // La nube de nieve que levantan (cuando: 0 al hundirse, 1 al brotar la casa)
  const POLVO = 120;
  const polvo = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: 0.22, map: punto, color: "#f4f6ff", transparent: true, depthWrite: false, toneMapped: false }));
  polvo.geometry.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(POLVO * 3), 3));
  polvo.frustumCulled = false;
  polvo.visible = false;
  polvo.userData.granos = Array.from({ length: POLVO }, (_, i) => {
    const cuando = i < 80 ? 0 : 1;
    const base = cuando ? [CASA.x, CASA.z + 0.3, CASA.ancho] : i % 2 ? [ADRI.x, ADRI.z + 0.4, ADRI.ancho] : [MARIA.x, MARIA.z + 0.4, MARIA.ancho];
    return { x: base[0] + azar(-0.5, 0.5) * base[2], z: base[1] + azar(-0.2, 0.3), ang: azar(0, 6.28), vel: azar(0.2, 0.7), sube: azar(0.15, 0.5), cuando };
  });
  mundo.add(polvo);
  const apagada = new THREE.Color("#3a3440");

  // Su mensaje con un corazón y ✓✓: un mensaje del móvil (verde, como los que se envían), con el borde de los diálogos
  const corazonEn = (c, x, y, t, color) => {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x, y + t * 0.35);
    c.bezierCurveTo(x - t * 0.05, y - t * 0.05, x - t * 0.6, y - t * 0.05, x - t * 0.5, y + t * 0.4);
    c.bezierCurveTo(x - t * 0.42, y + t * 0.68, x - t * 0.1, y + t * 0.82, x, y + t);
    c.bezierCurveTo(x + t * 0.1, y + t * 0.82, x + t * 0.42, y + t * 0.68, x + t * 0.5, y + t * 0.4);
    c.bezierCurveTo(x + t * 0.6, y - t * 0.05, x + t * 0.05, y - t * 0.05, x, y + t * 0.35);
    c.fill();
  };
  const mensaje = new THREE.Sprite(new THREE.SpriteMaterial({ map: lienzo(760, 210, (c) => {
    c.fillStyle = "#dcf8c6";
    c.strokeStyle = "#111216";
    c.lineWidth = 8;
    redondo(c, 8, 8, 744, 150, 44);
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(96, 154);
    c.lineTo(66, 202);
    c.lineTo(150, 154);
    c.fill();
    c.stroke();
    c.fillRect(92, 146, 62, 8);
    c.fillStyle = "#111216";
    c.font = `700 64px ${LETRA}`;
    c.textBaseline = "middle";
    c.fillText(MENSAJE, 42, 84);
    const ancho = c.measureText(MENSAJE).width;
    corazonEn(c, 42 + ancho + 46, 58, 52, "#ff4f6d");
    c.fillStyle = "#34b7f1";
    c.font = `800 40px system-ui, sans-serif`;
    c.fillText("✓✓", 646, 112);
  }), transparent: true, depthTest: false, toneMapped: false }));
  // Y la respuesta de María, cuando Adri ya está arriba: blanca, como las que llegan, con la cola hacia el barrio de María
  const respuesta = new THREE.Sprite(new THREE.SpriteMaterial({ map: lienzo(1000, 210, (c) => {
    c.fillStyle = "#ffffff";
    c.strokeStyle = "#111216";
    c.lineWidth = 8;
    redondo(c, 8, 8, 984, 150, 44);
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(1000 - 96, 154);
    c.lineTo(1000 - 66, 202);
    c.lineTo(1000 - 150, 154);
    c.fill();
    c.stroke();
    c.fillRect(1000 - 154, 146, 62, 8);
    c.fillStyle = "#111216";
    c.textBaseline = "middle";
    let t = 64;
    do c.font = `700 ${t--}px ${LETRA}`; while (c.measureText(RESPUESTA).width > 910 && t > 30);
    c.fillText(RESPUESTA, 44, 84);
  }), transparent: true, depthTest: false, toneMapped: false }));
  respuesta.renderOrder = 5;
  respuesta.visible = false;
  mundo.add(respuesta);
  // Un corazoncito que sale del mensaje y sube
  const latido = new THREE.Sprite(new THREE.SpriteMaterial({ map: lienzo(128, 128, (c) => corazonEn(c, 64, 14, 100, "#ff5f7f")), transparent: true, depthTest: false, toneMapped: false }));
  latido.renderOrder = 6;
  latido.visible = false;
  mundo.add(latido);
  mensaje.renderOrder = 5;
  mensaje.scale.set(0.001, 0.001, 1);
  mensaje.position.set(ADRI.ventana + 0.25, VA.y + 0.55, 0.35);
  mundo.add(mensaje);


  /* ---------- El ascensor de Adri: de la calle a su piso, escribiendo «ya he llegado» ---------- */

  // Una maqueta aparte, lejos de la ciudad (detrás de la cámara): el hueco del ascensor cortado por delante,
  // con sus plantas, y la cabina que sube. Adri dentro, con el móvil.
  const ASC = { x: 0, z: 30, ancho: 0.38, alto: 0.42, fondo: 0.28 };
  const ascensor = new THREE.Group();
  ascensor.position.set(ASC.x, 0, ASC.z);
  ascensor.visible = false;
  mundo.add(ascensor);
  const HUECO_ALTO = 5.4;
  const cabina = new THREE.Group();
  ascensor.add(cabina);
  const pantallaPlanta = { c: null, tex: null, planta: -1 };
  {
    const carton = mate("#efe3cf");
    // El fondo del hueco: hormigón, la raya amarilla y negra de cada planta y su número pintado
    const pared = lienzo(256, 768, (c) => {
      c.fillStyle = "#6f7480";
      c.fillRect(0, 0, 256, 768);
      for (let k = 0; k < 900; k++) { c.fillStyle = `rgba(${azar() < 0.5 ? "255,255,255" : "0,0,0"},.06)`; c.fillRect(azar(0, 256), azar(0, 768), azar(1, 4), azar(1, 4)); }
      for (let p = 0; p <= 6; p++) {
        const y = 768 - (p * PA.alto + 0.36) / HUECO_ALTO * 768;
        // Suaves: al subir pasan deprisa y, muy contrastadas, la pantalla parecía temblar
        c.fillStyle = "#b79a52";
        c.fillRect(0, y - 6, 256, 10);
        c.fillStyle = "#5b5650";
        for (let x = 0; x < 256; x += 20) c.fillRect(x, y - 6, 10, 10);
        c.fillStyle = "rgba(238,240,244,.45)";
        c.font = `900 40px ${LETRA}`;
        c.fillText(String(p), 222, y - 30);
        c.fillText(String(p), 8, y - 30);
      }
    });
    const fondoHueco = new THREE.MeshStandardMaterial({ map: pared, roughness: 0.9, emissive: "#ffffff", emissiveMap: pared, emissiveIntensity: 0.18 });
    pieza(new THREE.PlaneGeometry(0.62, HUECO_ALTO), fondoHueco, ascensor, 0, HUECO_ALTO / 2 - 0.36, -ASC.fondo / 2 - 0.06);
    // A los lados del hueco, los rellanos: pared cálida con su aplique encendido y la puerta de cada piso, y el forjado cortado
    const rellano = mate("#d9c3a0", { emissive: "#6b4a2a", emissiveIntensity: 0.35 });
    const puerta = mate("#7a4a32");
    for (const l of [-1, 1]) {
      pieza(new THREE.PlaneGeometry(1.2, HUECO_ALTO), rellano, ascensor, l * (0.31 + 0.6), HUECO_ALTO / 2 - 0.36, -ASC.fondo / 2 - 0.1);
      pieza(new THREE.BoxGeometry(0.04, HUECO_ALTO, ASC.fondo + 0.22), carton, ascensor, l * 0.31, HUECO_ALTO / 2 - 0.36, 0.0);
    }
    for (let p = 0; p <= 6; p++) {
      const y = p * PA.alto;
      for (const l of [-1, 1]) {
        pieza(new THREE.BoxGeometry(1.2, 0.06, ASC.fondo + 0.22), carton, ascensor, l * (0.31 + 0.6), y - 0.03, 0);
        pieza(new THREE.BoxGeometry(0.2, 0.36, 0.02), puerta, ascensor, l * 0.47, y + 0.18, -ASC.fondo / 2 - 0.09);
        pieza(new THREE.SphereGeometry(0.012, 8, 6), mate("#e2b850", { metalness: 0.8, roughness: 0.3 }), ascensor, l * 0.47 - l * 0.07, y + 0.17, -ASC.fondo / 2 - 0.075);
        pieza(new THREE.SphereGeometry(0.025, 10, 8).scale(1, 0.6, 0.5), brilla("#ffd48a"), ascensor, l * 0.36, y + 0.42, -ASC.fondo / 2 - 0.09);
      }
    }
    // Los cables, de la cabina hacia arriba
    for (const dx of [-0.03, 0.03]) pieza(new THREE.CylinderGeometry(0.004, 0.004, HUECO_ALTO, 5), mate("#2a2d33", { metalness: 0.7 }), cabina, dx, ASC.alto + HUECO_ALTO / 2, -0.01);

    // La cabina: suelo de granito, paredes de acero cepillado, espejo al fondo, pasamanos, techo con luz y la botonera
    const acero = lienzo(64, 128, (c) => {
      c.fillStyle = "#b9bec7";
      c.fillRect(0, 0, 64, 128);
      for (let x = 0; x < 64; x += 2) { c.fillStyle = `rgba(255,255,255,${azar(0, 0.18)})`; c.fillRect(x, 0, 1, 128); }
    });
    const matAcero = new THREE.MeshStandardMaterial({ map: acero, metalness: 0.55, roughness: 0.35 });
    const { ancho: w, alto: h, fondo: d } = ASC;
    pieza(new THREE.BoxGeometry(w, 0.025, d), mate("#4a4d57", { roughness: 0.3 }), cabina, 0, -0.0125, 0);
    pieza(new THREE.BoxGeometry(w, h, 0.012), matAcero, cabina, 0, h / 2, -d / 2);
    for (const l of [-1, 1]) pieza(new THREE.BoxGeometry(0.012, h, d), matAcero, cabina, l * w / 2, h / 2, 0);
    pieza(new THREE.BoxGeometry(w + 0.02, 0.025, d + 0.02), mate("#2c2f36"), cabina, 0, h + 0.012, 0);
    pieza(new THREE.PlaneGeometry(w * 0.6, d * 0.6).rotateX(Math.PI / 2), brilla("#fff2d6"), cabina, 0, h - 0.002, 0);
    // El espejo
    pieza(new THREE.PlaneGeometry(w * 0.72, h * 0.5), new THREE.MeshStandardMaterial({ color: "#c9d6e6", metalness: 0.9, roughness: 0.08, emissive: "#3d4a5c", emissiveIntensity: 0.4 }), cabina, 0, h * 0.55, -d / 2 + 0.008);
    // El pasamanos
    pieza(new THREE.CylinderGeometry(0.006, 0.006, w * 0.8, 8).rotateZ(Math.PI / 2), mate("#d8dde4", { metalness: 0.9, roughness: 0.2 }), cabina, 0, h * 0.34, -d / 2 + 0.025);
    // El indicador de planta, encima del espejo: número rojo y la flecha de subir
    pantallaPlanta.tex = lienzo(128, 64, (c) => { pantallaPlanta.c = c; });
    pieza(new THREE.PlaneGeometry(0.09, 0.045), new THREE.MeshBasicMaterial({ map: pantallaPlanta.tex, toneMapped: false }), cabina, 0, h * 0.88, -d / 2 + 0.008);
    // La botonera, en la pared de la derecha, con el 6 encendido
    const botonera = new THREE.Group();
    botonera.position.set(w / 2 - 0.008, h * 0.5, d * 0.18);
    botonera.rotation.y = -Math.PI / 2;
    cabina.add(botonera);
    pieza(new THREE.BoxGeometry(0.05, 0.15, 0.006), mate("#2c2f36", { metalness: 0.6 }), botonera, 0, 0, 0);
    for (let p = 0; p <= 6; p++) pieza(new THREE.CylinderGeometry(0.006, 0.006, 0.006, 10).rotateX(Math.PI / 2), p === 6 ? brilla("#ffb84d") : mate("#c9ced6", { metalness: 0.7 }), botonera, 0, -0.06 + p * 0.019, 0.005);
    // El corte de la maqueta, en cartón, por el borde de delante
    for (const l of [-1, 1]) pieza(new THREE.BoxGeometry(0.016, h + 0.04, 0.016), carton, cabina, l * (w / 2 + 0.004), h / 2, d / 2);
    pieza(new THREE.BoxGeometry(w + 0.03, 0.016, 0.016), carton, cabina, 0, h + 0.02, d / 2);
    pieza(new THREE.BoxGeometry(w + 0.03, 0.016, 0.016), carton, cabina, 0, -0.02, d / 2);
  }
  function pintarPlanta(p) {
    if (p === pantallaPlanta.planta) return;
    pantallaPlanta.planta = p;
    const c = pantallaPlanta.c;
    c.fillStyle = "#0b0c0e";
    c.fillRect(0, 0, 128, 64);
    c.fillStyle = "#ff4b3a";
    c.font = `800 46px ${LETRA}`;
    c.textBaseline = "middle";
    c.fillText(String(p), 70, 34);
    c.beginPath(); c.moveTo(30, 14); c.lineTo(46, 34); c.lineTo(36, 34); c.lineTo(36, 50); c.lineTo(24, 50); c.lineTo(24, 34); c.lineTo(14, 34); c.fill();
    pantallaPlanta.tex.needsUpdate = true;
  }
  pintarPlanta(0);

  // La pantalla del móvil: el chat con María. Se escribe letra a letra, se envía y luego llega la respuesta.
  const pantallaMovil = { c: null, tex: null, estado: "" };
  function pintarMovil(letras, enviado, contestado) {
    const estado = [letras, enviado, contestado].join();
    if (estado === pantallaMovil.estado) return;
    pantallaMovil.estado = estado;
    const c = pantallaMovil.c;
    c.fillStyle = "#efe7dc";
    c.fillRect(0, 0, 128, 224);
    c.fillStyle = "#1f8f6f";
    c.fillRect(0, 0, 128, 30);
    c.fillStyle = "#fff";
    c.font = `700 15px ${LETRA}`;
    c.textBaseline = "middle";
    c.fillText(textos.chat || "", 12, 16);
    c.font = `600 11px ${LETRA}`;
    if (enviado) {
      c.fillStyle = "#dcf8c6";
      redondo(c, 22, contestado ? 96 : 130, 100, 22, 7); c.fill();
      c.fillStyle = "#111216";
      c.fillText(MENSAJE + " ♥", 28, (contestado ? 96 : 130) + 11);
    }
    if (contestado) {
      c.fillStyle = "#ffffff";
      redondo(c, 6, 126, 116, 22, 7); c.fill();
      c.fillStyle = "#111216";
      c.font = `600 9.5px ${LETRA}`;
      c.fillText(RESPUESTA, 10, 137);
    }
    // La barra de escribir y, mientras escribe, el teclado
    c.fillStyle = "#ffffff";
    redondo(c, 6, letras > 0 && !enviado ? 136 : 192, 116, 22, 11); c.fill();
    if (letras > 0 && !enviado) {
      c.fillStyle = "#111216";
      c.font = `600 11px ${LETRA}`;
      c.fillText(MENSAJE.slice(0, letras) + "|", 12, 147);
      c.fillStyle = "#d7d9de";
      c.fillRect(0, 164, 128, 60);
      c.fillStyle = "#ffffff";
      for (let f = 0; f < 3; f++) for (let k = 0; k < 9; k++) c.fillRect(4 + k * 13.6, 168 + f * 18, 11, 14);
    }
    pantallaMovil.tex.needsUpdate = true;
  }
  // El móvil de Adri: lo coge con las dos manos, con la pantalla encendida (el chat)
  const movil = new THREE.Group();
  {
    pieza(new RoundedBoxGeometry(0.11, 0.19, 0.016, 2, 0.012), mate("#1b1d22", { roughness: 0.4 }), movil, 0, 0, 0);
    pantallaMovil.tex = lienzo(128, 224, (c) => { pantallaMovil.c = c; });
    pieza(new THREE.PlaneGeometry(0.096, 0.172), new THREE.MeshBasicMaterial({ map: pantallaMovil.tex, toneMapped: false }), movil, 0, 0, 0.0085);
    // Por detrás, las cámaras (es lo que se ve desde delante de ella)
    const camaras = pieza(new RoundedBoxGeometry(0.044, 0.044, 0.006, 2, 0.008), mate("#2a2d33", { roughness: 0.35 }), movil, -0.02, 0.064, -0.0105);
    for (const [x, y] of [[-0.009, 0.009], [0.009, -0.009]]) pieza(new THREE.CylinderGeometry(0.0075, 0.0075, 0.004, 14).rotateX(Math.PI / 2), mate("#0c0d10", { metalness: 0.6, roughness: 0.2 }), camaras, x, y, -0.004);
    movil.position.set(0, 0.19, 0.22);
    // La pantalla mira a su cara (hacia ella y un poco hacia arriba): desde delante se ve la parte de atrás
    movil.rotation.set(0.64, Math.PI, 0);
    movil.visible = false;
  }

  // Lo que no se mueve se dibuja de una vez, por trozos (cada trozo se pliega entero)
  juntar(izq, { salvo: [casaAdri.g, tranvia, ...bocas] });
  juntar(medio);
  juntar(solar);
  juntar(horizonte);
  juntar(der, { salvo: [casaMaria.g, ...bocas] });

  /* ---------- Las figuras de siempre, prestadas ---------- */

  // Se guardan para devolverlas al salón tal cual.
  const PERSONA = 0.26;
  const CADERA = 0.345 * PERSONA; // las figuras cuelgan de la cadera: así pisan el suelo
  const GATO = PERSONA * 0.62 * 1.2; // como en el salón (0.62), un poco más grandes para que se vean
  const prestadas = [clara, morena, naranja, negro].map((p) => ({ p, padre: p.raiz.parent, pos: p.raiz.position.clone(), rot: p.raiz.rotation.clone(), escala: p.raiz.scale.clone() }));
  const salon = [];
  function esconderSalon() {
    const raices = prestadas.map(({ p }) => p.raiz);
    for (const o of s.grupo.children) if (!o.isLight && !raices.includes(o)) { salon.push([o, o.visible]); o.visible = false; }
  }
  function prestar() {
    // María, asomada a su balcón, con Chispa y Pompa a los lados
    const vm = ventanaMaria.v;
    vm.add(morena.raiz);
    morena.raiz.position.set(0.02, ventanaMaria.suelo + CADERA, 0.12);
    morena.raiz.rotation.set(0, 0.15, 0);
    morena.raiz.scale.setScalar(PERSONA);
    for (const [g, x] of [[naranja, -0.28], [negro, 0.3]]) {
      vm.add(g.raiz);
      g.raiz.position.set(x, ventanaMaria.suelo, 0.12);
      g.raiz.rotation.set(0, 0, 0);
      g.raiz.scale.setScalar(GATO);
    }
    cuerpoCoche.add(clara.raiz);
    clara.raiz.position.copy(ASIENTO);
    clara.raiz.rotation.set(0, Math.PI / 2, 0);
    clara.raiz.scale.setScalar(0.24);
  }
  // Lo que se esconde de Adri en el plano de la pantalla, con cómo estaba
  const escondida = [];
  const enseñarAdri = () => { for (const [o, v] of escondida.splice(0)) o.visible = v; };
  // Las figuras vuelven a su sitio del salón. Hasta que se acaba el prólogo solo se ven en el salón de detrás del ventanal.
  let vueltas = false;
  function devolverFiguras() {
    enseñarAdri();
    for (const { p, padre, pos, rot, escala } of prestadas) {
      padre.add(p.raiz);
      p.raiz.position.copy(pos);
      p.raiz.rotation.copy(rot);
      p.raiz.scale.copy(escala);
      p.raiz.visible = false;
    }
    movil.removeFromParent();
    vueltas = true;
  }
  function devolver() {
    if (!vueltas) devolverFiguras();
    for (const { p } of prestadas) p.raiz.visible = true;
    for (const [o, v] of salon) o.visible = v;
  }
  // Para pintar el salón de detrás del ventanal: se esconde el Madrid de juguete y se pone el salón con su luz; luego, al revés.
  let lucesPrologo = null;
  function verSalon(si) {
    mundo.visible = !si;
    for (const [o, v] of salon) o.visible = si && v;
    for (const { p } of prestadas) p.raiz.visible = si;
    if (si) {
      lucesPrologo = [luzA, luzB].map((l) => [l.position.clone(), l.intensity, l.distance]);
      lucesPrologo.push([s.sol.color.clone(), s.sol.intensity, escena.environmentIntensity, cielo && [cielo.color.clone(), cielo.groundColor.clone(), cielo.intensity]]);
      lucesDeDia();
    } else {
      [luzA, luzB].forEach((l, i) => { const [p, n, d] = lucesPrologo[i]; l.position.copy(p); l.intensity = n; l.distance = d; });
      const [color, sol, ambiente, c] = lucesPrologo[2];
      s.sol.color.copy(color);
      s.sol.intensity = sol;
      escena.environmentIntensity = ambiente;
      if (cielo) { cielo.color.copy(c[0]); cielo.groundColor.copy(c[1]); cielo.intensity = c[2]; }
    }
  }
  // Pinta el salón (ya puesto con verSalon) en portal.rt, del tamaño de la pantalla
  function retratar(cam) {
    renderer.getDrawingBufferSize(portal.tam);
    if (!portal.rt) {
      portal.rt = new THREE.WebGLRenderTarget(portal.tam.x, portal.tam.y, { type: THREE.HalfFloatType, samples: 4 });
      matPortal.uniforms.salon.value = portal.rt.texture;
    } else if (portal.rt.width !== portal.tam.x || portal.rt.height !== portal.tam.y) portal.rt.setSize(portal.tam.x, portal.tam.y);
    renderer.shadowMap.needsUpdate = true;
    renderer.setRenderTarget(portal.rt);
    renderer.render(escena, cam);
    renderer.setRenderTarget(null);
  }

  // Luces: las dos del salón (árbol y tele) se usan aquí y luego vuelven. Mismo número de luces: nada que recompilar.
  const [luzA, luzB] = luces;
  const antes = {
    a: [luzA.position.clone(), luzA.intensity, luzA.distance], b: [luzB.position.clone(), luzB.intensity, luzB.distance],
    sol: [s.sol.color.clone(), s.sol.intensity], ambiente: escena.environmentIntensity, sombras: s.sombras, fov: camara.fov, near: camara.near,
  };
  const cielo = escena.children.find((o) => o.isHemisphereLight);
  const antesCielo = cielo && [cielo.color.clone(), cielo.groundColor.clone(), cielo.intensity];
  function noche() {
    s.sol.color.set("#9fb0ff");
    s.sol.intensity = 0.85;
    escena.environmentIntensity = 0.22;
    if (cielo) { cielo.color.set("#8a9ad6"); cielo.groundColor.set("#3c3a66"); cielo.intensity = 1.0; }
    s.sombras = 0;
    camara.fov = 34;
    camara.updateProjectionMatrix();
    luzA.distance = 3.2;
    luzB.distance = 3.5;
  }
  function lucesDeDia() {
    luzA.position.copy(antes.a[0]); luzA.intensity = antes.a[1]; luzA.distance = antes.a[2];
    luzB.position.copy(antes.b[0]); luzB.intensity = antes.b[1]; luzB.distance = antes.b[2];
    s.sol.color.copy(antes.sol[0]);
    s.sol.intensity = antes.sol[1];
    escena.environmentIntensity = antes.ambiente;
    if (cielo) { cielo.color.copy(antesCielo[0]); cielo.groundColor.copy(antesCielo[1]); cielo.intensity = antesCielo[2]; }
  }
  function deDia() {
    lucesDeDia();
    s.sombras = antes.sombras;
    renderer.shadowMap.needsUpdate = true;
    camara.fov = antes.fov;
    camara.near = antes.near;
    camara.updateProjectionMatrix();
  }

  /* ---------- Cámara ---------- */

  // En el ascensor, la cámara sigue a la cabina
  const enCabina = new THREE.Vector3();
  const planoAscensor = () => {
    cabina.getWorldPosition(enCabina);
    return [enCabina.x, enCabina.y + 0.26, enCabina.z, 0, 0.12, 1, 0.4, 0.5];
  };
  // La pantalla del móvil mientras escribe, como la ve ella: la cámara se pone entre su cara y el móvil,
  // con un objetivo más abierto y el plano cercano muy cerca (los dos últimos números del plano)
  const nPantalla = new THREE.Vector3();
  const planoPantalla = () => {
    movil.updateWorldMatrix(true, false);
    movil.getWorldPosition(enCabina);
    movil.localToWorld(nPantalla.set(0, 0, 1)).sub(enCabina).normalize();
    return [enCabina.x, enCabina.y, enCabina.z, nPantalla.x, nPantalla.y, nPantalla.z, 0.03, 0.042, 64, 0.004];
  };
  const planoCara = () => {
    clara.raiz.updateWorldMatrix(true, false);
    clara.raiz.localToWorld(enCabina.set(0, 0.52, 0.1));
    return [enCabina.x, enCabina.y, enCabina.z, 0.35, 0.12, 1, 0.115, 0.15];
  };
  // Un fundido a oscuro para cambiar de sitio (de la calle al ascensor, del ascensor al balcón)
  const cortes = [];
  function fundido() {
    const dialogo = renderer.domElement.closest("dialog");
    if (!dialogo) return;
    const d = document.createElement("div");
    d.className = "corte";
    dialogo.append(d);
    cortes.push(d);
    setTimeout(() => d.remove(), 800);
  }

  // Cada plano: a qué mira, desde dónde y cuánto tiene que caber (medio ancho y medio alto), como en el salón.
  const PLANOS = {
    alto: [1.5, 0.3, -0.3, 0.3, 1.0, 1, 6.2, 3.4],
    general: [2.6, 1.25, -0.6, 0.45, 0.36, 1, 3.6, 2.4],
    maria: [MARIA.ventana + 0.2, VM.y + 0.12, 0.4, 0.3, 0.18, 1, 0.8, 0.72],
    adri: [ADRI.ventana + 0.1, VA.y - 0.05, 0.4, -0.25, 0.12, 1, 0.9, 0.95],
    lejos: [0, 1.8, -0.8, 0, 0.35, 1, 5.0, 3.0],
    portal: [ADRI.x + 0.2, 0.45, 0.3, 0.15, 0.22, 1, 1.0, 0.8],
    casa: [0, 1.15, 0, 0, 0.3, 1, 1.5, 1.35],
  };
  let ahora = [...PLANOS.alto];
  let meta = PLANOS.general;
  let ritmo = 0.35;
  let baja = 0;
  const mirar = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const vCoche = new THREE.Vector3();
  let entrar = 0; // 0..1: la cámara se mete por la ventana de la casa nueva

  /* ---------- Guion ---------- */

  const frases = [...textos.antes, textos.pero, ...textos.despues].map((texto) => ({ gato: "narra", nombre: "", texto: texto.replace(/\*/g, "") }));
  let reloj = 0;
  let dicha = 0;
  let dicho = null;
  let velo = null;
  let terminado = false;
  const hecho = new Set();
  const una = (nombre, f, cuando = T[nombre]) => { if (!hecho.has(nombre) && reloj >= cuando) { hecho.add(nombre); f(); } };
  const arpegio = (fs, bajo, paso = 0.32, dura = 1.6) => ruido.cajita?.([[0, bajo, 2.8, 0.06], ...fs.map((f, i) => [i * paso, f, dura, 0.045])]);
  const MUSICA = [
    [0.8, [220, 262, 330, 440], 110], [5.2, [175, 220, 262, 349], 87], [10, [262, 330, 392, 523], 131], [14.8, [196, 247, 294, 392], 98],
    [19.8, [220, 262, 330, 440], 110], [T.asc, [175, 220, 262, 349], 87], [T.casa, [196, 247, 294, 392], 98], [T.respuesta + 1.2, [175, 220, 262, 349], 87],
    [37.2, [220, 262, 330, 440], 87, 0.42, 2.8], [T.sube, [262, 330, 392, 523, 659], 131, 0.1, 2.6], [46, [262, 330, 392, 523], 131, 0.3, 2.6],
  ];

  // Dónde va el coche: sale de casa de María, para en el semáforo y llega a casa de Adri.
  const X0 = MARIA.ventana + 0.95;
  const X1 = ADRI.ventana;
  function posicionCoche() {
    if (reloj < T.sale) return X0;
    if (reloj < T.para) return lerp(X0, SEMAFORO + 0.95, suave((reloj - T.sale) / (T.para - T.sale)));
    if (reloj < T.arranca) return SEMAFORO + 0.95;
    return lerp(SEMAFORO + 0.95, X1, suave((reloj - T.arranca) / (T.llega - T.arranca)));
  }

  function semaforo(estado) {
    for (const [k, f] of Object.entries(focos)) f.m.color.set(k === estado ? f.color : "#30364d");
    haloSemaforo.material.color.copy(focos[estado].color);
    haloSemaforo.geometry.attributes.position.setY(0, focos[estado].y);
    haloSemaforo.geometry.attributes.position.needsUpdate = true;
    peaton.m.map = estado === "rojo" ? peaton.verde : peaton.rojo; // con los coches en rojo, cruzan los peatones
  }
  semaforo("verde");

  prestar();
  noche();
  luzA.position.set(MARIA.ventana, VM.y + 0.05, MARIA.z + MARIA.fondo / 2 + 0.45);
  luzA.intensity = 3;
  luzB.intensity = 0;

  const cM = new THREE.Vector3();
  const mano = new THREE.Vector3();
  const manoB = new THREE.Vector3();
  const caraAdri = new THREE.Vector3();
  const hacia = new THREE.Vector3();
  const manoM = new THREE.Vector3();
  const manoM2 = new THREE.Vector3();

  function pintar(dt, quieto) {
    if (terminado) return true;
    if (quieto) dt = 1 / 60; // con "reducir movimiento" va igual de despacio, con la cámara sin vaivenes
    if (!salon.length) esconderSalon(); // una sola vez: si se repitiera, guardaría "escondido" y el salón no volvería
    reloj += dt;

    // El velo: entra desde la noche y, al final, se llena de luz cálida
    if (!velo) {
      const dialogo = renderer.domElement.closest("dialog");
      if (dialogo) {
        velo = document.createElement("div");
        velo.className = "velo";
        dialogo.append(velo);
        requestAnimationFrame(() => velo?.classList.add("abierto"));
      }
    }

    // Frases
    while (dicha < frases.length && reloj >= T.frases[dicha]) dicho = decir(frases[dicha++]);
    for (const t of T.calla) una(`calla${t}`, () => { if (dicho) { decir(null); dicho = null; } }, t);
    una("entra", () => { decir(null); dicho = null; });
    for (const [t, fs, bajo, paso, dura] of MUSICA) una("musica" + t, () => arpegio(fs, bajo, paso, dura), t);

    // Cámara
    una("deMaria", () => { meta = PLANOS.maria; ritmo = 0.9; });
    if (reloj > T.sale + 0.4 && reloj < T.llega - 0.8) {
      const x = coche.position.x;
      meta = [x - 0.25, 0.62, CALLE.z - 0.45, 0.32, 0.3, 1, 1.45, 1.05];
      ritmo = 1.2;
    }
    // Aparca delante de su portal; baja del coche y, tras un fundido, el ascensor
    una("llega", () => { meta = PLANOS.portal; ritmo = 1.1; });
    una("corte1", () => fundido(), T.asc - 0.35);
    una("asc", () => { ascensor.visible = true; meta = planoAscensor(); ahora = [...meta]; });
    // Mientras escribe, un primer plano: su cara y el móvil
    const deCerca = reloj >= T.primerPlano[0] && reloj < T.primerPlano[1];
    const pantalla = reloj >= T.pantalla[0] && reloj < T.pantalla[1];
    // En el ascensor la cámara va pegada a la cabina. El plano se calcula en filmar, ya con la cabina subida en este
    // fotograma: calculado aquí iba un fotograma por detrás y, como cada fotograma dura distinto, la pantalla temblaba.
    enCabinaPlano = reloj >= T.asc && reloj < T.casa ? (pantalla ? planoPantalla : deCerca ? planoCara : planoAscensor) : null;
    if (enCabinaPlano) { meta = enCabinaPlano(); ahora = [...meta]; }
    // En el plano de la pantalla la cámara está entre su cara y el móvil: su cuerpo y sus manos taparían el chat
    if (pantalla && !escondida.length) for (const o of clara.raiz.children) if (o !== movil) { escondida.push([o, o.visible]); o.visible = false; }
    if (!pantalla) enseñarAdri();
    una("cerca", () => { ahora = [...planoCara()]; }, T.primerPlano[0]);
    una("lejosAsc", () => { ahora = [...planoAscensor()]; }, T.primerPlano[1]);
    pintarMovil(reloj < T.escribe[0] ? 0 : Math.min(MENSAJE.length, 1 + Math.floor(((reloj - T.escribe[0]) / (T.escribe[1] - T.escribe[0])) * MENSAJE.length)), reloj >= T.envia, reloj >= T.respuesta);
    una("corte2", () => fundido(), T.casa - 0.35);
    una("arriba", () => { ascensor.visible = false; meta = PLANOS.adri; ahora = [...meta]; ritmo = 1.1; }, T.casa);
    una("lejos", () => { meta = PLANOS.lejos; ritmo = 0.55; });
    una("sube", () => { meta = PLANOS.casa; ritmo = 0.8; });
    entrar = clamp((reloj - T.entra) / (T.fin - T.entra), 0, 1);
    for (const g of hojas) g.rotation.y = g.userData.lado * 1.9 * suave((entrar - 0.08) / 0.45);
    if (guirnalda) { guirnalda.material.opacity = 1 - suave((entrar - 0.35) / 0.3); guirnalda.visible = entrar < 0.65; }
    matPortal.uniforms.mezcla.value = suave((reloj - T.entra) / 0.7);
    // Ya no hacen falta aquí: vuelven al salón, que se ve por el ventanal
    una("vuelven", devolverFiguras, T.asoma);
    ahora = quieto ? [...meta] : ahora.map((v, k) => damp(v, meta[k], ritmo, dt));

    // El coche: espera, saluda, se va, para en rojo y llega
    const x = posicionCoche();
    const va = Math.abs(x - coche.position.x) / Math.max(dt, 1e-3);
    coche.position.x = x;
    cuerpoCoche.position.y = va > 0.05 && !quieto ? Math.sin(reloj * 23) * 0.004 : 0;
    cuerpoCoche.rotation.z = va > 0.05 ? -0.015 : 0;
    if (reloj > T.para - 3 && reloj < T.para - 2) semaforo("ambar");
    else if (reloj >= T.para - 2 && reloj < T.verde) semaforo("rojo");
    else semaforo("verde");
    luzB.position.set(coche.position.x - 0.9, 0.35, coche.position.z);
    luzB.intensity = reloj > 4 && reloj < T.llega + 0.3 ? 2.2 : 0;
    haz.visible = reloj < T.llega + 0.3;
    una("aparca", () => izq.attach(coche), T.llega);

    // Aviones: van y vienen todo el rato
    for (const a of aviones) {
      const u = (reloj / a.dura + a.fase) % 1;
      a.avion.position.set(lerp(a.desde[0], a.hasta[0], u), lerp(a.desde[1], a.hasta[1], u), lerp(a.desde[2], a.hasta[2], u));
      a.avion.rotation.set(0, a.baja ? Math.PI : 0, a.baja ? 0.06 : -0.2);
      a.faro.visible = a.baja;
    }
    for (const b of balizas) b.o.visible = (reloj * b.ritmo + b.fase) % 1 < 0.14;
    for (const [k, o] of balizasTorres.entries()) o.visible = (reloj * 0.7 + k * 0.13) % 1 < 0.55;
    {
      const p = fila.geometry.attributes.position;
      for (let k = 0; k < 5; k++) {
        const u = (reloj * 0.018 + k * 0.2) % 1;
        p.setXYZ(k, lerp(-22, 4, u), lerp(10, 4.2, u), lerp(-8.6, -7.4, u));
      }
      p.needsUpdate = true;
    }
    // El tranvía va y viene
    tranvia.position.x = -6.2 + Math.sin(reloj * 0.22) * 2.3;
    // M-40
    {
      const p = lejanos.geometry.attributes.position;
      for (let i = 0; i < lejanos.userData.n; i++) {
        const ida = i % 2 === 0;
        const u = (reloj * (ida ? 0.11 : 0.09) + i * 0.137) % 1;
        p.setXYZ(i, (ida ? -1 : 1) * lerp(MEDIO, -MEDIO, u), 0.06, -2.4 + (ida ? -0.09 : 0.09));
      }
      p.needsUpdate = true;
    }
    // Nieve
    {
      const p = nieve.geometry.attributes.position;
      for (let i = 0; i < COPOS; i++) {
        let y = p.getY(i) - dt * (0.32 + (i % 7) * 0.03);
        if (y < 0) y += 5.5;
        p.setY(i, y);
        p.setX(i, p.getX(i) + Math.sin(reloj * 0.8 + i) * dt * 0.05);
      }
      p.needsUpdate = true;
    }

    // Las figuras, mientras están aquí (desde asoma vuelven al salón de detrás del ventanal)
    if (!vueltas) {
      // Los gatitos miran el coche, le dicen adiós con la patita y maúllan
      vCoche.copy(coche.position).setY(0.4);
      coche.parent.localToWorld(vCoche.copy(coche.position).setY(0.4));
      const despedida = reloj > 6 && reloj < 12.5;
      const patita = (a, b) => smoothstep(reloj, a, a + 0.4) * (1 - smoothstep(reloj, b, b + 0.5));
      una("miau", () => ruido.maullar("naranja"), 7.0);
      una("miau2", () => ruido.maullar("negro", 0.05), 8.1);
      naranja.pintar(dt, reloj, { objetivo: vCoche, habla: 0, cara: despedida ? "ilusion" : "normal", feliz: reloj > 7 && reloj < 7.6, inclina: 0.12, rapidez: 3, quieto, saluda: patita(6.6, 11.6) });
      negro.pintar(dt, reloj + 3, { objetivo: vCoche, habla: 0, cara: reloj > 12 ? "pena" : "normal", feliz: reloj > 8.1 && reloj < 8.7, inclina: -0.1, rapidez: 3, quieto, saluda: patita(7.6, 11.2) });

      // María: apoyada en la barandilla, sigue el coche con la mirada y le dice adiós con la mano
      {
        const adios = smoothstep(reloj, 5.6, 6.0) * (1 - smoothstep(reloj, 11.6, 12.1));
        ventanaMaria.pasamanos(-0.08, manoM);
        if (adios > 0.02) ventanaMaria.v.localToWorld(manoM2.set(0.2 + Math.sin(reloj * 8) * 0.06, 0.25, 0.3));
        else ventanaMaria.pasamanos(0.1, manoM2);
        morena.pintar(dt, reloj, { objetivo: vCoche, cara: reloj > 12 ? "pena" : "ilusion", feliz: reloj > 7.4 && reloj < 8.2, inclina: 0.08, quieto, depie: 1, manos: [manoM, manoM2], pesoManos: 1 });
      }
      // Adri: en el coche mira a la ventana y saluda; aparca, se baja, sube en el ascensor escribiendo
      // y, en su balcón, lee la respuesta con el móvil en las manos
      ventanaMaria.v.localToWorld(cM.set(0, 0.05, 0));
      if (reloj < T.asc) {
        const saluda = smoothstep(reloj, 6.0, 6.4) * (1 - smoothstep(reloj, 9.4, 9.8));
        coche.localToWorld(mano.set(0.05 + Math.sin(reloj * 9) * 0.06, 0.52, -0.38));
        clara.pintar(dt, reloj, { objetivo: reloj < 10 ? cM : coche.localToWorld(caraAdri.set(2, 0.3, 0)), cara: "ilusion", feliz: reloj > 8 && reloj < 9.4, quieto, manos: [mano, null], pesoManos: saluda });
        una("baja", () => { clara.raiz.visible = false; ruido.enganche?.(); });
      } else {
        // Las manos, a los lados del móvil (y los pulgares, tecleando)
        const tecleando = reloj > T.escribe[0] && reloj < T.escribe[1] && !quieto;
        clara.raiz.updateWorldMatrix(true, false);
        clara.raiz.localToWorld(mano.set(-0.05, 0.16 + (tecleando ? Math.max(0, Math.sin(reloj * 31)) * 0.012 : 0), 0.23));
        clara.raiz.localToWorld(manoB.set(0.05, 0.16 + (tecleando ? Math.max(0, Math.sin(reloj * 27 + 1)) * 0.012 : 0), 0.23));
        movil.getWorldPosition(hacia);
        if (reloj < T.casa) {
          una("subeAdri", () => {
            cabina.add(clara.raiz);
            clara.raiz.position.set(-0.03, CADERA, 0.02);
            clara.raiz.rotation.set(0, 0.25, 0);
            clara.raiz.scale.setScalar(PERSONA);
            clara.raiz.visible = true;
            clara.raiz.add(movil);
            movil.visible = true;
            luzA.intensity = 2.2;
          }, T.asc);
          // La cabina sube del 0 al 6; el indicador cuenta las plantas
          const y = 6 * PA.alto * suave((reloj - T.subeAsc[0]) / (T.subeAsc[1] - T.subeAsc[0]));
          cabina.position.y = y;
          pintarPlanta(Math.min(6, Math.floor(y / PA.alto + 0.35)));
          cabina.localToWorld(luzA.position.set(0, ASC.alto - 0.05, 0.24));
          luzA.intensity = 2.2;
          luzA.distance = 1.6;
          // Una luz suave por delante, para que se le vea la cara
          cabina.localToWorld(luzB.position.set(0, 0.5, 0.6));
          luzB.intensity = 2.4;
          luzB.distance = 1.6;
          if (tecleando && Math.floor(reloj * 6) !== Math.floor((reloj - dt) * 6)) ruido.tecla?.();
          una("ding", () => ruido.cajita?.([[0, 1319, 1.4, 0.07], [0.3, 1047, 1.8, 0.07]]));
          // Mira el móvil; al enviar, sonríe; cuando suena el ding, levanta la vista
          clara.pintar(dt, reloj, { objetivo: reloj > T.ding - 0.2 ? camara.position : hacia, cara: "ilusion", feliz: reloj > T.envia + 0.2 && reloj < T.envia + 1.4, inclina: reloj < T.envia ? 0.08 : 0, quieto, depie: 1, manos: [mano, manoB], pesoManos: 1 });
        } else {
          una("casa", () => {
            ventanaAdri.v.add(clara.raiz);
            clara.raiz.position.set(0.02, ventanaAdri.suelo + CADERA, 0.1);
            clara.raiz.rotation.set(0, 0.3, 0);
            clara.raiz.scale.setScalar(PERSONA);
            luzA.distance = 3.2;
            luzA.position.set(ADRI.ventana, VA.y + 0.05, ADRI.z + ADRI.fondo / 2 + 0.4);
            ruido.tecla?.();
          });
          const luz = smoothstep(reloj, T.casa, T.casa + 0.5);
          ventanaAdri.encender(luz * (reloj < T.casa + 0.3 ? (Math.sin(reloj * 60) > 0 ? 1 : 0.4) : 1));
          luzA.intensity = 3 * luz;
          // Mira hacia el barrio de María, luego el móvil cuando llega la respuesta, y al final a nosotros
          const objetivo = reloj < T.respuesta - 0.2 ? hacia.set(12, 1.2, 0) : reloj < T.lejos ? hacia : camara.position;
          clara.pintar(dt, reloj, { objetivo, cara: "ilusion", feliz: reloj > T.respuesta + 0.4 && reloj < T.respuesta + 1.8, quieto, depie: 1, manos: [mano, manoB], pesoManos: 1 });
        }
      }
    }
    una("envia", () => ruido.idea?.());
    una("respuesta", () => ruido.cajita?.([[0, 1568, 0.6, 0.05], [0.12, 2093, 0.9, 0.05]]));
    {
      // El mensaje: en el ascensor, pequeño, encima de la cabina; arriba, junto a su balcón con la respuesta debajo
      const fuera = reloj > T.lejos + 1 ? Math.max(0, 1 - (reloj - T.lejos - 1) * 2) : 1;
      const u = reloj - T.envia;
      const k = u < 0 ? 0 : Math.min(muelle(u * 1.2), fuera);
      const enAscensor = reloj < T.casa;
      const tam = enAscensor ? 0.3 : 1.2;
      mensaje.scale.set(tam * k + 0.001, (tam / 3.62) * k + 0.001, 1);
      mensaje.visible = k > 0.01;
      if (enAscensor) cabina.localToWorld(mensaje.position.set(0.05, ASC.alto + 0.14, 0.15));
      else mensaje.position.set(ADRI.ventana + 0.3 + izq.position.x, VA.y + 0.95, 0.35);
      const r = reloj - T.respuesta;
      const kr = r < 0 ? 0 : Math.min(muelle(r * 1.2), fuera);
      respuesta.scale.set(1.57 * kr + 0.001, 0.33 * kr + 0.001, 1);
      respuesta.visible = kr > 0.01;
      respuesta.position.set(ADRI.ventana + 0.02 + izq.position.x, VA.y + 0.55, 0.35);
      const h = reloj - T.envia - 0.7;
      latido.visible = h > 0 && h < 2.2 && mensaje.visible;
      if (latido.visible) {
        const e = tam / 1.45;
        latido.position.set(mensaje.position.x + 0.45 * e + Math.sin(h * 4) * 0.03 * e, mensaje.position.y + (0.15 + h * 0.22) * e, mensaje.position.z);
        latido.scale.setScalar(0.16 * e * Math.min(1, h * 4));
        latido.material.opacity = 1 - smoothstep(h, 1.4, 2.2);
      }
    }

    // Pero algún día… la distancia se pliega, las dos casas se hunden en la nieve y, en el hueco, brota una sola
    {
      const f = suave((reloj - T.pliega[0]) / (T.pliega[1] - T.pliega[0]));
      medio.scale.x = Math.max(0.001, 1 - f);
      medio.visible = f < 0.995;
      solar.scale.x = 1 - f * (1 - HUECO / MEDIO);
      izq.position.x = (MEDIO - HUECO) * f;
      der.position.x = -(MEDIO - HUECO) * f;
      // Se hunden temblando, como en arenas movedizas, y levantan una nube de nieve
      const h = (reloj - T.hunde[0]) / (T.hunde[1] - T.hunde[0]);
      const baja = clamp(h, 0, 1) ** 2;
      const tiembla = h > 0 && h < 1 && !quieto ? Math.sin(reloj * 47) * 0.02 * (1 - baja) : 0;
      for (const g of hunden) {
        g.position.y = -g.userData.alto * 1.05 * baja;
        g.position.x = g.userData.x + tiembla;
        g.visible = baja < 0.995;
      }
      if (reloj > T.hunde[0]) luzA.intensity *= 1 - clamp(h, 0, 1);
      // La nube de nieve: al hundirse las dos y al brotar la nueva
      {
        const p = polvo.geometry.attributes.position;
        let algo = false;
        for (let i = 0; i < POLVO; i++) {
          const { x, z, ang, vel, sube, cuando } = polvo.userData.granos[i];
          const u = (reloj - (cuando === 0 ? T.hunde[0] + 0.2 : T.sube)) / 1.8;
          if (u < 0 || u > 1 || quieto) { p.setXYZ(i, 0, -50, 0); continue; }
          algo = true;
          const r = vel * (1 - (1 - u) ** 3);
          const ox = cuando === 0 ? (x < 0 ? izq : der).position.x : 0;
          p.setXYZ(i, x + ox + Math.cos(ang) * r, sube * Math.sin(u * Math.PI) + u * 0.1, z + Math.sin(ang) * r * 0.6);
        }
        p.needsUpdate = true;
        polvo.visible = algo;
        polvo.material.opacity = 0.85;
      }
      una("brota", () => { casa.visible = true; casa.scale.setScalar(1); ruido.brotar?.(); luzA.position.set(0, 0.9, CASA.z + CASA.fondo / 2 + 0.6); }, T.sube);
      if (casa.visible) {
        // Sale de la nieve con un rebote; luego se encienden las bombillas del alero, de abajo arriba
        const k = quieto ? 1 : muelle((reloj - T.sube) * 0.9);
        casa.position.y = -(CASA.alto + 1.1) * (1 - k);
        const n = quieto ? 99 : Math.floor((reloj - T.sube - 1.1) / 0.07);
        if (n !== bombillasCasa.encendidas && bombillasCasa.malla) {
          bombillasCasa.encendidas = n;
          bombillasCasa.colores.forEach((c, i) => bombillasCasa.malla.setColorAt(i, i < n ? c : apagada));
          bombillasCasa.malla.instanceColor.needsUpdate = true;
        }
        luzA.intensity = 2 * clamp(k, 0, 1) * (1 - 0.6 * entrar); // al acercarse, menos: si no, quema la fachada
        // Humo de la chimenea
        const p = humo.geometry.attributes.position;
        for (let i = 0; i < 5; i++) {
          const u = (reloj * 0.35 + i / 5) % 1;
          p.setXYZ(i, 0.55 + Math.sin(u * 5 + i) * 0.06 + u * 0.15, CASA.alto + 0.85 + u * 0.9, -0.2);
        }
        p.needsUpdate = true;
        humo.material.opacity = 0.45;
      }
    }

    if (reloj >= T.fin) {
      terminado = true;
      return true;
    }
    return false;
  }

  let enCabinaPlano = null; // el plano del ascensor que toca, si estamos en él
  let objetivo = null; // el objetivo normal de la cámara, para volver a él tras el plano de la pantalla
  function filmar(camara) {
    if (enCabinaPlano) ahora = enCabinaPlano();
    const [x, y, z, dx, dy, dz, ancho, alto, fov, cerca] = ahora;
    objetivo ??= [camara.fov, camara.near];
    const [f, n] = fov ? [fov, cerca] : objetivo;
    if (camara.fov !== f || camara.near !== n) { camara.fov = f; camara.near = n; camara.updateProjectionMatrix(); }
    const tan = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2));
    const d = Math.max(alto / tan, ancho / (tan * camara.aspect));
    // Abajo hay nieve vacía y el cuadro de texto: se mira un poco más alto para que la ciudad baje y llene el hueco.
    baja = damp(baja, -0.05, 2, 0.016);
    mirar.set(x, y - baja * d * tan, z);
    dir.set(dx, dy, dz).normalize();
    camara.position.copy(mirar).addScaledVector(dir, d);
    camara.lookAt(mirar);
    // Al final se mete por la ventana de la casa nueva
    if (entrar > 0) {
      const e = entrar * entrar * (3 - 2 * entrar);
      casa.localToWorld(mirar.copy(ventanaCasa));
      dir.copy(mirar).add(new THREE.Vector3(0, 0, 0.16)); // lo bastante lejos para no cortar el cristal (el plano cercano está a 0,1)
      camara.position.lerp(dir, e);
      camara.lookAt(mirar.x, mirar.y, mirar.z - 1);
    }
  }

  return {
    pintar,
    filmar,
    tocar() { if (dicho?.escribiendo) dicho.completar(); },
    // El salón de detrás del ventanal: asoma() dice si hay que pintarlo (y cuánto se ha entrado, de 0 a 1);
    // salon3d.js lo pone en marcha entre verSalon(true) y verSalon(false) y lo pinta con retratar(cámara).
    asoma: () => (reloj >= T.asoma && !terminado ? entrar : null),
    verSalon,
    retratar,
    // Todo vuelve a su sitio para el salón. velo: si se sale bien (con la luz cálida) o de golpe (Saltar).
    quitar(conCalma = true) {
      devolver();
      deDia();
      mundo.removeFromParent();
      portal.rt?.dispose();
      for (const d of cortes) d.remove();
      mundo.traverse((o) => {
        o.geometry?.dispose();
        for (const m of [].concat(o.material || [])) { m.map?.dispose(); m.emissiveMap?.dispose(); m.dispose(); }
      });
      const v = velo;
      velo = null;
      if (!v) return;
      if (!conCalma) return v.remove();
      v.classList.remove("abierto");
      v.classList.add("fuera");
      setTimeout(() => v.remove(), 1400);
    },
  };
}
