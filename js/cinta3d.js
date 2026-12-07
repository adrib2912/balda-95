// La cinta en 3D, como un amuleto: carcasa con contorno de tinta, etiqueta escrita a mano, bobinas y cordón con borla.
// Es la cinta que va dentro de la caja de la ficha: la caja (portada, lomo y, por detrás, las notas) sigue siendo la de
// siempre y esta cinta sustituye a la dibujada. El estado y los gestos los lleva app.js; aquí solo se dibuja.
// Si el móvil no tiene WebGL, se queda la cinta dibujada.
import * as THREE from "three";
import { RoundedBoxGeometry } from "./three/RoundedBoxGeometry.js";

const escenario = $("escenario");
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
} catch {
  renderer = null;
}
if (renderer) montar();

function montar() {
  renderer.debug.checkShaderErrors = false;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const lienzo = renderer.domElement;
  lienzo.className = "lienzo-cinta";
  lienzo.setAttribute("aria-hidden", "true");
  escenario.prepend(lienzo); // detrás de la caja: la parte de la cinta que sigue dentro queda tapada
  caja.classList.add("cinta-3d");

  const TINTA = "#1d1b24";
  const PAPEL = "#fbf5e8";
  const escena = new THREE.Scene();
  const camara = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 4000);
  camara.position.set(0, 0, 2000);
  escena.add(new THREE.HemisphereLight("#ffffff", "#b9b0c8", 1.2));
  const sol = new THREE.DirectionalLight("#ffffff", 2.2);
  sol.position.set(2, 3, 4);
  escena.add(sol);

  // Sombreado de dibujo: tres tonos, sin degradado
  const tonos = new THREE.DataTexture(new Uint8Array([90, 175, 255]), 3, 1, THREE.RedFormat);
  tonos.minFilter = tonos.magFilter = THREE.NearestFilter;
  tonos.needsUpdate = true;
  const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: tonos, ...extra });
  // El contorno de tinta: la misma pieza, hinchada por sus normales y vista por dentro
  const matTinta = new THREE.ShaderMaterial({
    uniforms: { grosor: { value: 0.011 }, color: { value: new THREE.Color(TINTA) } },
    vertexShader: "uniform float grosor; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); vec3 n = normalize(normalMatrix * normal); p.xyz += n * grosor; gl_Position = projectionMatrix * p; }",
    fragmentShader: "uniform vec3 color; void main(){ gl_FragColor = vec4(color, 1.); }",
    side: THREE.BackSide,
  });
  function pieza(geo, mat, padre, x = 0, y = 0, z = 0, conTinta = true) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    padre.add(m);
    if (conTinta) m.add(new THREE.Mesh(geo, matTinta));
    return m;
  }

  /* ---------- La cinta ---------- */
  const W = 1.6, H = 1.02, D = 0.17;
  const colgante = new THREE.Group(); // cuelga del cordón y se mece
  escena.add(colgante);
  const cinta = new THREE.Group(); // lo que se gira con el dedo
  colgante.add(cinta);
  const matCuerpo = toon("#25232b");
  const matCuerpoOscuro = toon("#1b1a20");
  const matAcento = toon("#ff4f7b");
  const matBlanco = toon("#fbf7ee");
  const matCinta = toon("#5a3a2a");
  const matHumo = new THREE.MeshToonMaterial({ color: "#2b2733", gradientMap: tonos, transparent: true, opacity: 0.55 });
  pieza(new RoundedBoxGeometry(W, H, D / 2, 4, 0.035), matCuerpo, cinta, 0, 0, D / 4);
  pieza(new RoundedBoxGeometry(W, H, D / 2, 4, 0.035), matCuerpoOscuro, cinta, 0, 0, -D / 4);
  // La etiqueta de delante (con su hueco para la ventana) y la de detrás
  const etiqueta = pieza(new THREE.PlaneGeometry(1.42, 0.7), new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.5 }), cinta, 0, 0.1, D / 2 + 0.032, false);
  // El canto de la etiqueta, un pelo por detrás de ella: si coinciden, parpadea
  for (const [w, h, x, y] of [[1.38, 0.02, 0, 0.435], [1.38, 0.02, 0, -0.235], [0.02, 0.66, -0.695, 0.1], [0.02, 0.66, 0.695, 0.1]]) pieza(new THREE.BoxGeometry(w, h, 0.026), toon(PAPEL), cinta, x, y, D / 2 + 0.013, false);
  const dorso = pieza(new THREE.PlaneGeometry(1.42, 0.86), new THREE.MeshBasicMaterial({ transparent: true }), cinta, 0, 0.02, -D / 2 - 0.003, false);
  dorso.rotation.y = Math.PI;
  // La ventanita con las dos bobinas
  const ventana = new THREE.Group();
  cinta.add(ventana);
  ventana.position.set(0, -0.02, D / 2 + 0.012);
  pieza(new THREE.PlaneGeometry(0.84, 0.21), matHumo, ventana, 0, 0, 0.016, false);
  const bobinas = [];
  for (const [x, r] of [[-0.3, 0.16], [0.3, 0.1]]) {
    const b = new THREE.Group();
    b.position.set(x, 0, 0);
    ventana.add(b);
    pieza(new THREE.CylinderGeometry(r, r, 0.016, 40).rotateX(Math.PI / 2), matCinta, b);
    pieza(new THREE.TorusGeometry(0.05, 0.012, 10, 28), matBlanco, b, 0, 0, 0.01);
    for (let k = 0; k < 6; k++) {
      const d = pieza(new THREE.BoxGeometry(0.018, 0.03, 0.02), matBlanco, b, 0, 0, 0.01, false);
      d.position.set(Math.cos((k / 6) * Math.PI * 2) * 0.032, Math.sin((k / 6) * Math.PI * 2) * 0.032, 0.01);
      d.rotation.z = (k / 6) * Math.PI * 2;
    }
    bobinas.push(b);
  }
  // La pieza de abajo, con sus agujeros
  {
    const s = new THREE.Shape();
    s.moveTo(-0.6, -0.5); s.lineTo(0.6, -0.5); s.lineTo(0.5, -0.27); s.lineTo(-0.5, -0.27); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 });
    const placa = pieza(g, matAcento, cinta, 0, 0, D / 2 - 0.01);
    for (const x of [-0.36, -0.12, 0.12, 0.36]) pieza(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 20).rotateX(Math.PI / 2), matCuerpoOscuro, placa, x, -0.39, 0.035, false);
  }
  // Tornillos en las esquinas
  for (const [x, y] of [[-0.72, 0.43], [0.72, 0.43], [-0.72, -0.43], [0.72, -0.43], [0, -0.43]]) {
    const t = pieza(new THREE.CylinderGeometry(0.025, 0.025, 0.012, 16).rotateX(Math.PI / 2), matBlanco, cinta, x, y, D / 2 + 0.004, false);
    pieza(new THREE.BoxGeometry(0.035, 0.006, 0.004), matCuerpoOscuro, t, 0, 0, 0.007, false).rotation.z = 0.7;
  }
  // El ojal, el cordón con su lazada (más corta que en la maqueta: aquí hay menos sitio), el nudo y la borla
  const matCordon = toon("#ff4f7b");
  pieza(new THREE.TorusGeometry(0.05, 0.016, 10, 24), matBlanco, cinta, -0.62, 0.43, D / 2 + 0.01);
  {
    const asa = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.62, 0.43, 0.1), new THREE.Vector3(-0.66, 0.56, 0.06), new THREE.Vector3(-0.56, 0.8, 0),
      new THREE.Vector3(-0.28, 0.94, 0), new THREE.Vector3(-0.02, 0.86, 0.02), new THREE.Vector3(-0.16, 0.66, 0.05), new THREE.Vector3(-0.6, 0.6, 0.08),
    ]);
    pieza(new THREE.TubeGeometry(asa, 120, 0.028, 12), matCordon, cinta);
    const nudo = new THREE.Group();
    nudo.position.set(-0.64, 0.62, 0.1);
    cinta.add(nudo);
    pieza(new THREE.TorusKnotGeometry(0.05, 0.022, 64, 10, 2, 3), matCordon, nudo);
    for (const l of [-1, 1]) pieza(new THREE.TorusGeometry(0.07, 0.022, 10, 28), matCordon, nudo, l * 0.1, 0.02, 0).rotation.y = 0.5 * l;
    const borla = new THREE.Group();
    borla.position.set(-0.7, 0.58, 0.12);
    cinta.add(borla);
    pieza(new THREE.CylinderGeometry(0.03, 0.04, 0.06, 16), matCordon, borla, 0, -0.02, 0);
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2;
      pieza(new THREE.CylinderGeometry(0.006, 0.004, 0.2, 5), matCordon, borla, Math.cos(a) * 0.022, -0.15, Math.sin(a) * 0.022, false);
    }
  }

  /* ---------- Pintar una cinta ---------- */
  const LETRA = getComputedStyle(document.documentElement).getPropertyValue("--titulos").trim() || "system-ui, sans-serif";
  function pintarEtiqueta(c, k) {
    const [w, h] = [c.canvas.width, c.canvas.height];
    c.clearRect(0, 0, w, h);
    c.fillStyle = PAPEL;
    c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 26); c.fill();
    c.lineWidth = 6; c.strokeStyle = TINTA; c.stroke();
    // Franja de color con la letra de la cara
    c.fillStyle = k.acento;
    c.fillRect(6, 70, w - 12, 34);
    c.fillStyle = TINTA;
    c.font = `700 28px ${LETRA}`;
    c.fillText("A", 30, 54);
    c.textAlign = "right";
    c.fillText(k.anio ? String(k.anio) : "", w - 30, 54);
    c.textAlign = "left";
    // Renglones y el título a mano
    c.strokeStyle = "#7d8db055"; c.lineWidth = 2;
    for (let y = 150; y < h - 20; y += 40) { c.beginPath(); c.moveTo(30, y); c.lineTo(w - 30, y); c.stroke(); }
    c.fillStyle = "#26346e";
    let t = 80;
    do c.font = `700 ${t--}px Caveat`; while (c.measureText(k.titulo).width > w - 80 && t > 30);
    c.fillText(k.titulo, 40, 156);
    // El hueco de la ventana: se ve lo de dentro
    c.globalCompositeOperation = "destination-out";
    c.beginPath(); c.roundRect(w / 2 - 300, h - 236, 600, 140, 70); c.fill();
    c.globalCompositeOperation = "source-over";
    c.lineWidth = 5; c.strokeStyle = TINTA;
    c.beginPath(); c.roundRect(w / 2 - 300, h - 236, 600, 140, 70); c.stroke();
  }
  // Detrás, la dedicatoria a mano (la de leer en grande sigue siendo la de «Por detrás»)
  function pintarDorso(c, k) {
    const [w, h] = [c.canvas.width, c.canvas.height];
    c.clearRect(0, 0, w, h);
    c.fillStyle = PAPEL;
    c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 26); c.fill();
    c.lineWidth = 6; c.strokeStyle = TINTA; c.stroke();
    c.fillStyle = k.acento; c.fillRect(6, 6, w - 12, 18);
    c.strokeStyle = "#7d8db044"; c.lineWidth = 2;
    for (let y = 70; y < h - 20; y += 44) { c.beginPath(); c.moveTo(30, y); c.lineTo(w - 30, y); c.stroke(); }
    c.fillStyle = "#26346e";
    if (!k.nota.length) {
      c.font = "700 46px Caveat";
      c.fillText("Cara B", 40, 110);
      return;
    }
    // Encajada por palabras, con la letra más grande que quepa
    let t = 44, lineas;
    for (; t > 18; t -= 1) {
      c.font = `700 ${t}px Caveat`;
      lineas = [];
      for (const p of k.nota) {
        let linea = "";
        for (const palabra of p.split(" ")) {
          const prueba = linea ? `${linea} ${palabra}` : palabra;
          if (c.measureText(prueba).width > w - 70 && linea) { lineas.push(linea); linea = palabra; } else linea = prueba;
        }
        lineas.push(linea, "");
      }
      lineas.pop();
      if (lineas.length * t * 1.05 < h - 70) break;
    }
    lineas.forEach((l, i) => c.fillText(l, 34, 60 + i * t * 1.05));
  }
  const cEtiqueta = Object.assign(document.createElement("canvas"), { width: 1024, height: 504 }).getContext("2d");
  const cDorso = Object.assign(document.createElement("canvas"), { width: 1024, height: 620 }).getContext("2d");
  const texEtiqueta = new THREE.CanvasTexture(cEtiqueta.canvas), texDorso = new THREE.CanvasTexture(cDorso.canvas);
  for (const t of [texEtiqueta, texDorso]) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; }
  etiqueta.material.map = texEtiqueta;
  dorso.material.map = texDorso;
  // Los colores son los de la cinta (contenido.js). Si los dos son casi blancos (la carta), papel y rojo.
  const claro = (k) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(k.slice(i, i + 2), 16)); return r * 0.299 + g * 0.587 + b * 0.114 > 235; };
  let actual = null;
  function aplicar() {
    const [c1 = "#25232b", c2 = "#ff4f7b"] = actual.colores || [];
    const blanca = claro(c1) && claro(c2);
    const k = {
      titulo: actual.titulo || "",
      anio: actual.anio,
      nota: [], // las notas van por detrás de la caja: la cinta, por detrás, solo dice «Cara B»
      cuerpo: blanca ? "#f4efe4" : c1,
      acento: blanca ? "#d42a3c" : claro(c2) ? c1 : c2,
    };
    matCuerpo.color.set(k.cuerpo);
    matCuerpoOscuro.color.set(k.cuerpo).multiplyScalar(0.8);
    matAcento.color.set(k.acento);
    matCordon.color.set(k.acento);
    pintarEtiqueta(cEtiqueta, k);
    pintarDorso(cDorso, k);
    texEtiqueta.needsUpdate = texDorso.needsUpdate = true;
  }
  const letras = Promise.all([document.fonts.load("700 40px Caveat"), document.fonts.load(`700 20px ${LETRA}`)]).catch(() => {});

  /* ---------- Encaje con la caja ---------- */
  // La cinta 3D se dibuja justo donde está #cinta (la de la caja, que se queda transparente: sigue siendo la que se toca
  // y se arrastra, y la que sale y entra de la caja con su transición). Va de pie, como dentro de la caja, ladeada como ella.
  // Cámara ortográfica en píxeles: una unidad, un píxel del lienzo.
  let ancho = 0, alto = 0;
  function encuadrar() {
    const r = lienzo.getBoundingClientRect();
    const w = Math.round(r.width), h = Math.round(r.height);
    if (!w || !h || (w === ancho && h === alto)) return;
    ancho = w; alto = h;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    Object.assign(camara, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 });
    camara.updateProjectionMatrix();
  }
  new ResizeObserver(encuadrar).observe(escenario);
  encuadrar();
  colgante.rotation.y = 0.28; // como la caja (rotateY 16°)
  cinta.rotation.z = -Math.PI / 2; // de pie: al meterla en el radiocasete gira un cuarto y queda tumbada
  function colocar() {
    const r = lienzo.getBoundingClientRect();
    const c = $("cinta").getBoundingClientRect();
    if (!c.height) return false;
    const escala = c.height / (W * 0.97);
    colgante.scale.setScalar(escala);
    colgante.position.set(c.left + c.width / 2 - (r.left + r.width / 2), r.top + r.height / 2 - (c.top + c.height / 2), 0);
    matTinta.uniforms.grosor.value = 0.011 * escala;
    return true;
  }
  // Foto de la cinta, para la copia que va del dedo al radiocasete
  function foto() {
    colocar();
    const meces = colgante.rotation.z;
    colgante.rotation.z = 0;
    renderer.render(escena, camara);
    colgante.rotation.z = meces;
    const r = lienzo.getBoundingClientRect(), q = $("cinta").getBoundingClientRect();
    const k = lienzo.width / r.width;
    const c = Object.assign(document.createElement("canvas"), { width: Math.round(q.width * k), height: Math.round(q.height * k) });
    c.getContext("2d").drawImage(lienzo, (q.left - r.left) * k, (q.top - r.top) * k, c.width, c.height, 0, 0, c.width, c.height);
    return c.toDataURL();
  }

  window.cinta3d = {
    pintar(k) {
      actual = k;
      aplicar();
      letras.then(() => { if (actual === k) aplicar(); });
    },
    foto,
  };

  /* ---------- Bucle ---------- */
  const reloj = new THREE.Clock();
  function bucle() {
    requestAnimationFrame(bucle);
    const dt = Math.min(0.05, reloj.getDelta()), t = reloj.elapsedTime;
    if (!caja.classList.contains("visible")) return;
    encuadrar();
    // Se ve mientras está fuera de la caja (o saliendo y entrando); no mientras vuela ni con la caja del revés
    colgante.visible = colocar() && !cuerpo.contains("volando") && !cuerpo.contains("volteada") && !caja.classList.contains("sin-cinta");
    colgante.rotation.z = sinMovimiento.matches ? 0 : Math.sin(t * 0.9) * 0.015;
    if (!sinMovimiento.matches) for (const b of bobinas) b.rotation.z -= dt * 1.4;
    renderer.render(escena, camara);
  }
  bucle();
}
