// Radiocasete en 3D (Three.js). Solo dibuja: el estado lo lleva app.js y aquí se lee en cada fotograma.
// Los botones de verdad siguen siendo los del HTML, colocados transparentes encima del modelo.
// Si el móvil no tiene WebGL, se queda el radiocasete plano de estilo.css.
import * as THREE from "three";
import { RoundedBoxGeometry } from "./three/RoundedBoxGeometry.js";
import { RoomEnvironment } from "./three/RoomEnvironment.js";

const seccion = $("radio");
const ANCHO = 3.78; // unidades del modelo que ocupan el ancho de la sección
const FRENTE = 0.45; // z de la cara delantera
const REPOSO_GIRO = -0.3;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
} catch {
  renderer = null;
}
if (renderer) montar();

function montar() {
  renderer.debug.checkShaderErrors = false;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const lienzo = renderer.domElement;
  lienzo.className = "lienzo";
  lienzo.setAttribute("aria-hidden", "true");
  seccion.prepend(lienzo);
  seccion.classList.add("radio-3d");

  const escena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environmentIntensity = 0.62;
  const camara = new THREE.PerspectiveCamera(22, 1, 0.1, 60);

  const sol = new THREE.DirectionalLight("#fff6ea", 2.3);
  sol.position.set(-1.1, 5, 4.2);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  Object.assign(sol.shadow.camera, { left: -2.6, right: 2.6, top: 2.2, bottom: -2.2, near: 1, far: 12 });
  sol.shadow.radius = 9;
  sol.shadow.normalBias = 0.02;
  escena.add(sol);

  /* ---------- Materiales ---------- */

  const material = (color, roughness = 0.5, metalness = 0, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const M = {
    cuerpo: material("#eceae6", 0.38),
    oscuro: material("#1b1d22", 0.5),
    negro: material("#0c0d10", 0.85),
    goma: material("#26282e", 0.75),
    cono: material("#34373f", 0.6, 0.1, { side: THREE.DoubleSide }),
    metal: material("#c9ccd2", 0.2, 1),
    blanco: material("#ffffff", 0.4),
    c1: material("#1f3dff", 0.32),
    c2: material("#ff9fcf", 0.4),
    icono: material("#ffffff", 0.5),
    marco: material("#c9ccd2", 0.22, 1, { emissive: "#000000" }),
    cinta: material("#f4f6fb", 0.25, 0, { transparent: true, opacity: 0.82 }),
    rollo: material("#38241d", 0.5),
    cristal: new THREE.MeshPhysicalMaterial({ color: "#dfe8f5", roughness: 0.05, transparent: true, opacity: 0.16, clearcoat: 1, depthWrite: false }),
  };

  const radio = new THREE.Group();
  escena.add(radio);

  const poner = (geometria, mat, x = 0, y = 0, z = 0, padre = radio) => {
    const m = new THREE.Mesh(geometria, mat);
    m.position.set(x, y, z);
    m.castShadow = !mat.transparent;
    m.receiveShadow = true;
    padre.add(m);
    return m;
  };
  const caja = (w, h, d, r, mat, x, y, z, padre) => poner(new RoundedBoxGeometry(w, h, d, 4, r), mat, x, y, z, padre);
  // Cilindro que mira al frente
  const disco = (r, d, mat, x, y, z, padre, r2 = r) =>
    poner(new THREE.CylinderGeometry(r, r2, d, 48).rotateX(Math.PI / 2), mat, x, y, z, padre);

  function rectangulo(Forma, w, h, r, cx = 0, cy = 0) {
    const f = new Forma();
    const [x0, x1, y0, y1] = [cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2];
    f.moveTo(x0 + r, y0).lineTo(x1 - r, y0).quadraticCurveTo(x1, y0, x1, y0 + r)
      .lineTo(x1, y1 - r).quadraticCurveTo(x1, y1, x1 - r, y1)
      .lineTo(x0 + r, y1).quadraticCurveTo(x0, y1, x0, y1 - r)
      .lineTo(x0, y0 + r).quadraticCurveTo(x0, y0, x0 + r, y0);
    return f;
  }
  const extruir = (forma, depth, bisel) => new THREE.ExtrudeGeometry(forma, {
    depth, curveSegments: 32, bevelEnabled: bisel > 0, bevelSize: bisel, bevelThickness: bisel, bevelSegments: 5,
  });

  /* ---------- Cuerpo, con huecos de verdad ---------- */

  const HUECO = { w: 1.3, h: 0.84, y: 0.03 };
  const ALTAVOZ = { x: 1.2, y: -0.15, r: 0.47 };
  const forma = rectangulo(THREE.Shape, 3.44, 1.62, 0.2);
  forma.holes.push(rectangulo(THREE.Path, HUECO.w + 0.06, HUECO.h + 0.06, 0.07, 0, HUECO.y));
  for (const lado of [-1, 1]) {
    forma.holes.push(new THREE.Path().absarc(lado * ALTAVOZ.x, ALTAVOZ.y, ALTAVOZ.r + 0.03, 0, Math.PI * 2, true));
  }
  poner(extruir(forma, 0.78, 0.05), M.cuerpo, 0, 0, FRENTE - 0.83);
  caja(3.3, 1.5, 0.12, 0.05, M.oscuro, 0, 0, -0.36);           // espalda
  caja(HUECO.w + 0.14, HUECO.h + 0.14, 0.06, 0.02, M.negro, 0, HUECO.y, 0.1); // fondo del hueco

  // Asa con agarre de goma
  const curva = new THREE.CurvePath();
  const v = (x, y) => new THREE.Vector3(x, y, 0);
  curva.add(new THREE.LineCurve3(v(-1.32, 0.72), v(-1.32, 1.0)));
  curva.add(new THREE.QuadraticBezierCurve3(v(-1.32, 1.0), v(-1.32, 1.14), v(-1.18, 1.14)));
  curva.add(new THREE.LineCurve3(v(-1.18, 1.14), v(1.18, 1.14)));
  curva.add(new THREE.QuadraticBezierCurve3(v(1.18, 1.14), v(1.32, 1.14), v(1.32, 1.0)));
  curva.add(new THREE.LineCurve3(v(1.32, 1.0), v(1.32, 0.72)));
  poner(new THREE.TubeGeometry(curva, 120, 0.045, 14), M.metal);
  poner(new THREE.CapsuleGeometry(0.075, 1.5, 8, 20).rotateZ(Math.PI / 2), M.goma, 0, 1.14, 0);
  for (const x of [-1.32, 1.32]) poner(new THREE.CylinderGeometry(0.1, 0.12, 0.08, 32), M.oscuro, x, 0.88, 0);
  for (const x of [-1.3, 1.3]) caja(0.4, 0.07, 0.5, 0.03, M.goma, x, -0.88, 0); // patas
  // Antena plegada
  poner(new THREE.CylinderGeometry(0.016, 0.022, 1.7, 12).rotateZ(Math.PI / 2), M.metal, 0.1, 0.92, -0.28);
  poner(new THREE.SphereGeometry(0.035, 16, 12), M.metal, -0.76, 0.92, -0.28);

  /* ---------- Altavoces ---------- */

  const conos = [-1, 1].map((lado) => {
    const g = new THREE.Group();
    g.position.set(lado * ALTAVOZ.x, ALTAVOZ.y, 0);
    radio.add(g);
    disco(0.5, 0.04, M.negro, 0, 0, 0.06, g);
    poner(new THREE.TorusGeometry(0.505, 0.03, 16, 72), M.metal, 0, 0, FRENTE + 0.01, g);
    poner(new THREE.TorusGeometry(0.415, 0.055, 16, 72), M.goma, 0, 0, FRENTE - 0.07, g);
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      disco(0.014, 0.02, M.oscuro, Math.cos(a) * 0.505, Math.sin(a) * 0.505, FRENTE + 0.036, g);
    }
    const cono = new THREE.Group();
    g.add(cono);
    const perfil = [[0.13, 0.17], [0.2, 0.22], [0.3, 0.3], [0.385, 0.385]].map(([r, z]) => new THREE.Vector2(r, z));
    poner(new THREE.LatheGeometry(perfil, 64).rotateX(Math.PI / 2), M.cono, 0, 0, 0, cono);
    const tapon = poner(new THREE.SphereGeometry(0.155, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), M.c1, 0, 0, 0.18, cono);
    tapon.scale.z = 0.62;
    return cono;
  });

  /* ---------- Pantalla, vúmetro y ruedas ---------- */

  caja(1.34, 0.23, 0.05, 0.03, M.oscuro, 0, 0.65, FRENTE + 0.005);
  const lcd = document.createElement("canvas");
  lcd.width = 640;
  lcd.height = 88;
  const pincel = lcd.getContext("2d");
  const texturaLcd = new THREE.CanvasTexture(lcd);
  texturaLcd.colorSpace = THREE.SRGBColorSpace;
  texturaLcd.anisotropy = 4;
  const vidrioLcd = poner(new THREE.PlaneGeometry(1.25, 0.172), new THREE.MeshBasicMaterial({ map: texturaLcd, toneMapped: false }), 0, 0.65, FRENTE + 0.032);
  vidrioLcd.castShadow = false;

  let escrito = "";
  function escribir(texto, t) {
    pincel.font = '700 50px "Satoshi", system-ui, sans-serif';
    const ancho = pincel.measureText(texto).width;
    const corre = ancho > lcd.width - 40 && !sinMovimiento.matches;
    const clave = `${texto}${ancho}`;
    if (clave === escrito && !corre) return;
    escrito = clave;
    pincel.fillStyle = "#10160c";
    pincel.fillRect(0, 0, lcd.width, lcd.height);
    pincel.fillStyle = "#d2ff7a";
    pincel.textBaseline = "middle";
    if (corre) {
      const vuelta = ancho + 90;
      const x = 24 - ((t * 70) % vuelta);
      pincel.fillText(texto, x, 47);
      pincel.fillText(texto, x + vuelta, 47);
    } else {
      pincel.fillText(texto, Math.max(20, (lcd.width - ancho) / 2), 47);
    }
    texturaLcd.needsUpdate = true;
  }

  const leds = Array.from({ length: 9 }, (_, i) => {
    const color = i < 5 ? "#58e07a" : i < 7 ? "#ffc53d" : "#ff4b3e";
    const led = caja(0.062, 0.13, 0.04, 0.012, material("#3a3d45", 0.4, 0, { emissive: color, emissiveIntensity: 0 }), -1.52 + i * 0.08, 0.6, FRENTE + 0.012);
    led.castShadow = false;
    return led;
  });

  for (const [x, giro] of [[1.04, 0.7], [1.38, -0.5]]) {
    const rueda = new THREE.Group();
    rueda.position.set(x, 0.6, FRENTE);
    rueda.rotation.z = giro;
    radio.add(rueda);
    disco(0.135, 0.03, M.oscuro, 0, 0, 0.005, rueda);
    disco(0.1, 0.14, M.metal, 0, 0, 0.08, rueda, 0.112);
    caja(0.018, 0.075, 0.02, 0.006, M.oscuro, 0, 0.045, 0.15, rueda);
  }

  /* ---------- Teclas ---------- */

  const triangulo = (puntos) => new THREE.ShapeGeometry(new THREE.Shape(puntos.map(([x, y]) => new THREE.Vector2(x, y))));
  caja(1.36, 0.31, 0.04, 0.02, M.negro, 0, -0.61, FRENTE - 0.005);
  const tecla = (w, x, mat) => {
    const g = new THREE.Group();
    g.position.set(x, -0.61, FRENTE + 0.07);
    radio.add(g);
    caja(w, 0.25, 0.2, 0.035, mat, 0, 0, 0, g);
    return g;
  };
  const teclaPlay = tecla(0.76, -0.27, M.c1);
  const teclaExpulsar = tecla(0.5, 0.39, M.cuerpo);
  const simbolo = (geo, mat, x, y, padre) => {
    const s = poner(geo, mat, x, y, 0.102, padre);
    s.castShadow = false;
    return s;
  };
  const iconoPlay = simbolo(triangulo([[-0.05, -0.065], [0.07, 0], [-0.05, 0.065]]), M.icono, 0, 0, teclaPlay);
  const iconoPausa = new THREE.Group();
  teclaPlay.add(iconoPausa);
  for (const x of [-0.03, 0.03]) simbolo(new THREE.PlaneGeometry(0.032, 0.12), M.icono, x, 0, iconoPausa);
  simbolo(triangulo([[-0.065, -0.01], [0.065, -0.01], [0, 0.065]]), M.oscuro, 0, 0, teclaExpulsar);
  simbolo(new THREE.PlaneGeometry(0.13, 0.024), M.oscuro, 0, -0.045, teclaExpulsar);

  /* ---------- Cinta de dentro ---------- */

  const CINTA = { w: 1.2, h: 0.756 };
  const casete = new THREE.Group();
  radio.add(casete);
  caja(CINTA.w, CINTA.h, 0.09, 0.03, M.cinta, 0, 0, 0, casete);
  caja(1.04, 0.12, 0.02, 0.008, M.c1, 0, 0.275, 0.05, casete);
  caja(0.2, 0.12, 0.022, 0.008, M.c2, 0.42, 0.275, 0.051, casete);
  const trapecio = new THREE.Shape([[-0.34, -0.375], [0.34, -0.375], [0.3, -0.26], [-0.3, -0.26]].map(([x, y]) => new THREE.Vector2(x, y)));
  poner(extruir(trapecio, 0.02, 0.004), M.blanco, 0, 0, 0.045, casete);
  const rollos = [-1, 1].map((lado) => disco(1, 0.016, M.rollo, lado * 0.234, -0.015, 0.048, casete));
  const bobinas = [-1, 1].map((lado) => {
    const g = new THREE.Group();
    g.position.set(lado * 0.234, -0.015, 0.06);
    casete.add(g);
    poner(new THREE.TorusGeometry(0.072, 0.014, 12, 40), M.blanco, 0, 0, 0, g);
    disco(0.066, 0.01, M.negro, 0, 0, -0.002, g);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      caja(0.026, 0.014, 0.02, 0.004, M.blanco, Math.cos(a) * 0.054, Math.sin(a) * 0.054, 0.004, g).rotation.z = a;
    }
    return g;
  });

  /* ---------- Tapa con bisagra abajo ---------- */

  const tapa = new THREE.Group();
  tapa.position.set(0, HUECO.y - HUECO.h / 2 - 0.02, FRENTE + 0.02);
  radio.add(tapa);
  const marco = rectangulo(THREE.Shape, HUECO.w + 0.06, HUECO.h + 0.05, 0.07);
  marco.holes.push(rectangulo(THREE.Path, HUECO.w - 0.07, HUECO.h - 0.08, 0.04));
  poner(extruir(marco, 0.025, 0.01), M.marco, 0, HUECO.h / 2 + 0.02, 0, tapa);
  poner(new THREE.PlaneGeometry(HUECO.w - 0.04, HUECO.h - 0.05), M.cristal, 0, HUECO.h / 2 + 0.02, 0.015, tapa);

  // Suelo: solo recoge la sombra
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(9, 5).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.17 }));
  suelo.position.y = -0.915;
  suelo.receiveShadow = true;
  escena.add(suelo);

  /* ---------- Tamaño y botones encima ---------- */

  let ancho = 0;
  function medir() {
    const w = lienzo.clientWidth;
    const h = lienzo.clientHeight;
    if (!w || !h || !seccion.clientWidth) return;
    ancho = seccion.clientWidth;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camara.aspect = w / h;
    const visible = (ANCHO * w) / ancho;
    const d = visible / (2 * Math.tan(THREE.MathUtils.degToRad(camara.fov / 2)) * camara.aspect) + FRENTE;
    const elevacion = 0.17;
    camara.position.set(0, 0.13 + Math.sin(elevacion) * d, Math.cos(elevacion) * d);
    camara.lookAt(0, 0.13, 0);
    camara.updateProjectionMatrix();
    camara.updateMatrixWorld();
  }
  new ResizeObserver(medir).observe(seccion);

  const punto = new THREE.Vector3();
  function colocar(el, x, y, z, w, h, minimo = 0) {
    const esquinas = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => {
      punto.set(x + (i * w) / 2, y + (j * h) / 2, z).applyMatrix4(radio.matrixWorld).project(camara);
      return [((punto.x + 1) / 2) * lienzo.clientWidth + lienzo.offsetLeft, ((1 - punto.y) / 2) * lienzo.clientHeight + lienzo.offsetTop];
    });
    const xs = esquinas.map((e) => e[0]);
    const ys = esquinas.map((e) => e[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const alto = Math.max(y1 - y0, minimo);
    el.style.left = `${x0}px`;
    el.style.top = `${(y0 + y1 - alto) / 2}px`;
    el.style.width = `${x1 - x0}px`;
    el.style.height = `${alto}px`;
  }

  /* ---------- Girarlo con el dedo ---------- */

  const dedo = { id: null, x: 0, giro: 0, movido: false };
  seccion.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.target.closest("button")) return;
    Object.assign(dedo, { id: e.pointerId, x: e.clientX, movido: false });
  });
  addEventListener("pointermove", (e) => {
    if (e.pointerId !== dedo.id) return;
    const dx = e.clientX - dedo.x;
    if (Math.abs(dx) > 8) dedo.movido = true;
    if (dedo.movido) dedo.giro = THREE.MathUtils.clamp(dx * 0.008, -0.75, 1.25);
  });
  const soltarRadio = (e) => {
    if (e.pointerId !== dedo.id) return;
    dedo.id = null;
    dedo.giro = 0;
  };
  addEventListener("pointerup", soltarRadio);
  addEventListener("pointercancel", soltarRadio);
  // Si se estaba girando, que no cuente como un toque en la tapa.
  seccion.addEventListener("click", (e) => {
    if (dedo.movido && !e.target.closest("button")) e.stopPropagation();
    dedo.movido = false;
  }, true);

  /* ---------- Cada fotograma ---------- */

  const estado = { giro: REPOSO_GIRO, tapa: 0.6, dentro: 0, play: 0, expulsar: 0, nivel: 0, cerca: 0, inclina: 0, bote: 0, velBote: 0 };
  let estabaCargada = false;
  let colores = "";
  let antes = 0;

  function pintar(ms) {
    requestAnimationFrame(pintar);
    if (!cuerpo.contains("con-cinta") || seccion.hidden || $("sorpresa").open) return;
    if (ancho !== seccion.clientWidth) medir();
    if (!ancho) return;
    const t = ms / 1000;
    const dt = Math.min(t - antes, 0.05);
    antes = t;
    const quieto = sinMovimiento.matches;
    const hacia = (clave, destino, ritmo) => {
      estado[clave] = quieto ? destino : THREE.MathUtils.damp(estado[clave], destino, ritmo, dt);
      return estado[clave];
    };

    const estilo = $("ficha").style;
    const nuevos = ["--c1", "--c2", "--sobre"].map((c) => estilo.getPropertyValue(c));
    if (nuevos.join() !== colores && nuevos[0]) {
      colores = nuevos.join();
      M.c1.color.set(nuevos[0]);
      M.c2.color.set(nuevos[1]);
      M.icono.color.set(nuevos[2]);
      M.marco.emissive.set(nuevos[0]);
    }

    const cargada = seccion.classList.contains("cargada");
    const suena = cuerpo.contains("sonando");
    const cintaEnMano = !$("suelta").hidden;

    // Con la cinta en la mano se pone de frente para recibirla.
    radio.rotation.y = hacia("giro", cintaEnMano ? 0 : REPOSO_GIRO + dedo.giro, dedo.id === null ? 6 : 16);
    tapa.rotation.x = hacia("tapa", cargada ? 0 : 0.6, cargada ? 9 : 7);
    M.marco.emissiveIntensity = hacia("cerca", $("hueco").classList.contains("cerca") ? 1.2 : 0, 14);

    // Se asoma a por la cinta y da un botecito al tragársela.
    radio.rotation.x = hacia("inclina", $("hueco").classList.contains("cerca") ? 0.09 : 0, 9);
    if (cargada !== estabaCargada) estado.velBote = quieto ? 0 : -0.9;
    estabaCargada = cargada;
    estado.velBote += (-420 * estado.bote - 16 * estado.velBote) * Math.min(dt, 0.02);
    estado.bote += estado.velBote * Math.min(dt, 0.02);
    radio.position.y = estado.bote;

    casete.visible = cargada;
    if (!cargada) estado.dentro = 0;
    const entra = hacia("dentro", cargada ? 1 : 0, 8);
    casete.position.set(0, HUECO.y, THREE.MathUtils.lerp(FRENTE + 0.1, 0.3, entra));

    teclaPlay.position.z = FRENTE + 0.07 - hacia("play", suena || $("play").matches(":active") ? 0.065 : 0, 22);
    teclaExpulsar.position.z = FRENTE + 0.07 - hacia("expulsar", $("expulsar").matches(":active") ? 0.065 : 0, 22);
    iconoPlay.visible = !suena;
    iconoPausa.visible = suena;

    // Área de cinta en cada bobina: pasa de una a otra según avanza la canción.
    rollos[0].scale.set(0.21 - 0.1 * avance, 0.21 - 0.1 * avance, 1);
    rollos[1].scale.set(0.11 + 0.1 * avance, 0.11 + 0.1 * avance, 1);
    if (suena && !quieto) for (const b of bobinas) b.rotation.z += dt * 1.9;

    // Pulso inventado: YouTube no deja leer el sonido. Con audio propio se puede hacer real.
    const golpe = Math.pow(1 - ((t * 1.9) % 1), 3);
    const nivel = hacia("nivel", suena ? 0.35 + 0.4 * golpe + 0.2 * Math.abs(Math.sin(t * 5.3) * Math.sin(t * 2.1)) : 0, 18);
    for (const c of conos) c.position.z = quieto ? 0 : nivel * 0.045;
    leds.forEach((led, i) => { led.material.emissiveIntensity = nivel * leds.length > i + 0.3 ? 1.1 : 0.04; });

    escribir($("pantalla").textContent, t);
    radio.updateMatrixWorld();
    colocar($("hueco"), 0, HUECO.y, FRENTE, HUECO.w, HUECO.h);
    colocar($("play"), -0.27, -0.61, FRENTE + 0.17, 0.78, 0.27, 44);
    colocar($("expulsar"), 0.39, -0.61, FRENTE + 0.17, 0.52, 0.27, 44);
    $("dentro").style.width = `${($("hueco").offsetWidth * CINTA.w) / HUECO.w}px`;
    renderer.render(escena, camara);
  }
  // Un primer dibujo escondido, para que sacar la primera cinta vaya fino.
  casete.visible = true;
  medir();
  renderer.render(escena, camara);
  requestAnimationFrame(pintar);
}
