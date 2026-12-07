let C; // el contenido: llega al final, en empezar()
const $ = (id) => document.getElementById(id);
const MOSTRAR_CURIOSIDAD = false; // «¿Sabías que…?» en el dorso: Adri prefirió dejar solo su dedicatoria
const crear = (etiqueta, texto, clase) => {
  const el = document.createElement(etiqueta);
  if (texto) el.textContent = texto;
  if (clase) el.className = clase;
  return el;
};
const cuerpo = document.body.classList;
const caja = $("caja");
const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)");

/* El progreso es de esta visita: el jarrón recordado no abre la última cinta. */
const descubiertas = new Set();
const valesEscuchados = new Set();
const papelitosEnCurso = new Set();
let ramoAbierto = false;
let ultimaLibre = false;
let viajeDescubierto = false;
let guardian = null;
const esUltima = (i) => i !== null && C.cintas[i]?.vale?.tipo === "granada";
const cumpleGuardian = () => ramoAbierto && (!C.guardian?.exigirTodas || C.cintas.every((_, i) => esUltima(i) || descubiertas.has(i)));
// Las cintas van en orden: la siguiente que toca es la primera que aún no se ha abierto (se pueden curiosear otras).
// Esa asoma de la balda. Si es la del gatito y aún no la deja, no cuenta.
function siguiente() {
  const i = C.cintas.findIndex((_, k) => !descubiertas.has(k));
  return i < 0 || (esUltima(i) && !ultimaLibre && !cumpleGuardian()) ? null : i;
}
function marcarSiguiente() {
  const s = C.cintas.findIndex((_, k) => !descubiertas.has(k));
  Array.from($("lomos").children || []).forEach((l, k) => l.classList?.toggle("siguiente", k === s && k !== abierta));
  pintarSiguiente();
}
// Al acabar la canción, en vez de «Guardar», «Siguiente cinta»
let acabada = null; // la cinta cuya canción ha terminado
function pintarSiguiente() {
  const s = siguiente();
  const hay = abierta !== null && acabada === abierta && s !== null && s !== abierta;
  $("siguiente").hidden = !hay;
  $("guardar").hidden = hay;
  if (hay) $("siguiente").setAttribute?.("aria-label", `Siguiente cinta: ${C.cintas[s].lomoVacio ? "sin título" : C.cintas[s].titulo}`);
}
function actualizarGuardian() {
  marcarSiguiente();
  guardian?.actualizar(cumpleGuardian(), !cuerpo.contains("con-cinta"), !$("entrada").open && !$("sorpresa").open && !$("estanteria").classList.contains("entrando"));
}

/* ---------- Aspecto de cada cinta ---------- */

// Letra negra o blanca según lo claro que sea el color (en formato #rrggbb).
function letraSobre(color) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 > 140 ? "#111216" : "#ffffff";
}

function colorear(el, { colores: [c1, c2] }) {
  el.style.setProperty("--c1", c1);
  el.style.setProperty("--c2", c2);
  el.style.setProperty("--sobre", letraSobre(c1));
  el.style.setProperty("--sobre2", letraSobre(c2));
}

function caraLomo(cinta) {
  const cara = crear("div", "", "cara-lomo");
  cara.dataset.dibujo = cinta.dibujo || "";
  cara.append(crear("span", cinta.lomoVacio ? "" : cinta.titulo));
  return cara;
}

function foto(archivo, alt) {
  const img = crear("img");
  abrirArchivo(archivo, archivo.endsWith(".svg") ? "image/svg+xml" : "").then((src) => { img.src = src; });
  img.alt = alt || "";
  return img;
}

const artistas = (cinta) => (cinta.detalle || "").replace(/ : /g, "\u00a0:\u00a0"); // «Pepe : Vizio» no se parte

// Por detrás, la cara B: la canción y su disco, una curiosidad pegada con cinta adhesiva y, a mano, por qué está aquí.
function rellenarDorso(cinta) {
  const tapa = crear("header");
  tapa.append(crear("h3", cinta.titulo), crear("p", artistas(cinta)));
  const partes = [tapa];
  if (cinta.album) {
    const disco = crear("p", "", "del-disco");
    disco.append("Del disco ", crear("b", cinta.album), cinta.anio ? ` (${cinta.anio})` : "");
    partes.push(disco);
  }
  // «¿Sabías que…?» y sus frases ya no se enseñan: detrás solo va la dedicatoria de Adri (los datos se quedan en contenido.js)
  if (MOSTRAR_CURIOSIDAD && (cinta.curiosidad || cinta.dijo)) {
    const papel = crear("section", "", "curiosidad");
    papel.append(crear("h4", cinta.curiosidad ? "¿Sabías que…?" : "Lo dijo él"));
    if (cinta.curiosidad) papel.append(crear("p", cinta.curiosidad));
    // Una frase suya, tal cual, con dónde la dijo
    if (cinta.dijo) {
      const cita = crear("blockquote", `«${cinta.dijo.texto}»`, "dijo");
      cita.append(crear("cite", `Dellafuente, ${cinta.dijo.cuando}`));
      papel.append(cita);
    }
    partes.push(papel);
  }
  // La dedicatoria, a mano. Puede ser un texto o una lista de párrafos.
  if (cinta.nota) {
    const nota = crear("div", "", "a-mano");
    for (const parrafo of [].concat(cinta.nota)) nota.append(crear("p", parrafo));
    partes.push(nota);
  }
  const sigue = crear("div", "", "sigue");
  sigue.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  partes.push(sigue, crear("div", "", "cenefa"));
  $("dorso").replaceChildren(...partes);
  $("dorso").scrollTop = 0;
  encajarDorso(cinta);
}

// Si lo de detrás lleva mucho (una nota larga, una frase suya), la letra encoge un poco para que quepa entero.
// Se calcula por lo que hay escrito: medirlo a mitad del giro no es fiable.
function encajarDorso(cinta) {
  const peso = (MOSTRAR_CURIOSIDAD ? (cinta.curiosidad?.length || 0) + (cinta.dijo ? cinta.dijo.texto.length + 40 : 0) : 0) + [].concat(cinta.nota || []).join("").length * 1.6;
  // Una dedicatoria larga no se encoge más allá de 0.9 (así caben enteras); si algún día no cabe, el dorso se desliza.
  const larga = [].concat(cinta.nota || []).join("").length > 250;
  $("dorso").style.setProperty("--letra", larga ? 0.9 : peso > 420 ? 0.72 : peso > 330 ? 0.8 : peso > 260 ? 0.88 : peso > 200 ? 0.94 : 1);
  requestAnimationFrame(avisarSiSigue);
}
// La flechita de abajo, mientras quede texto por leer
function avisarSiSigue() {
  const d = $("dorso");
  d.classList.toggle("con-mas", d.scrollHeight - d.clientHeight - d.scrollTop > 6);
}

function rellenarFicha(cinta) {
  colorear($("ficha"), cinta);
  $("ficha").classList.toggle("con-musica", tieneCasete(cinta));
  $("cinta").inert = !tieneMusica(cinta);
  $("cinta").classList.toggle("en-espera", !tieneMusica(cinta));
  $("canto").replaceChildren(caraLomo(cinta));
  if (cinta.foto) $("frente").replaceChildren(foto(cinta.foto));
  else $("frente").innerHTML = dibujarPortada(cinta.dibujo, cinta);
  $("cinta").innerHTML = $("suelta").innerHTML = dibujarCasete(true, cinta.titulo);
  $("dentro").innerHTML = dibujarCasete(false, cinta.titulo);
  window.cinta3d?.pintar(cinta); // la cinta en 3D (js/cinta3d.js), si el móvil puede

  rellenarDorso(cinta);
  // Por detrás de la caja van las notas: sin nota (la de las flores, cuya nota es el vale) no hay «Por detrás»
  $("voltear").hidden = !cinta.nota;
  // Solo si ya se ha abierto. El de las flores no: se vuelve a ver desde el jarrón.
  $("ver-vale").hidden = !creadas.get(cinta.vale)?.abierta || cinta.vale.tipo === "ramo";

  $("nombre").textContent = cinta.titulo;
  $("detalle").textContent = artistas(cinta);
  $("nota").replaceChildren(
    ...(cinta.parrafos || []).map((t) => crear("p", t)),
    ...(cinta.firma ? [crear("p", cinta.firma, "firma")] : []));
  $("fotos").replaceChildren(...(cinta.fotos || []).map(({ archivo, pie }) => {
    const figura = crear("figure");
    figura.append(foto(archivo, pie), ...(pie ? [crear("figcaption", pie)] : []));
    return figura;
  }));
  $("radio").hidden = !tieneMusica(cinta);
  $("marco").hidden = Boolean(cinta.audio) || !cinta.youtube;
  pintarRadio();
}

/* ---------- Sacar y guardar ---------- */

let abierta = null;   // número de la cinta que está fuera
let moviendo = false;
let pedida = null;    // lo último que se tocó mientras algo se movía

const esperar = (ms) => new Promise((r) => setTimeout(r, sinMovimiento.matches ? 0 : ms));
const postura = (x, y, giro, escala) =>
  `translate(${x}px, ${y}px) perspective(1200px) rotateY(${giro}deg) scale3d(${escala}, ${escala}, ${escala})`;
const en3d = () => caja.classList.contains("cinta-3d"); // la cinta de la caja es la de 3D (js/cinta3d.js)
const reposo = () => postura(0, 0, 16, 1);

// Lo que asoma la estantería bajada, en píxeles (sale del relleno inferior de la ficha).
const asoma = () => parseFloat(getComputedStyle($("ficha")).paddingBottom) - 26;

// Postura de la caja para coincidir con su hueco, con la estantería arriba o bajada.
function posturaHueco(lomo, bajada, subir = 0) {
  const est = $("estanteria");
  const ahora = new DOMMatrix(getComputedStyle(est).transform).m42;
  const alto = lomo.offsetHeight;
  const final = bajada ? est.offsetHeight - 14 - asoma() : 0;
  const hueco = lomo.getBoundingClientRect();
  const sitio = caja.parentElement.getBoundingClientRect();
  const x = hueco.left + hueco.width / 2 - (sitio.left + caja.offsetLeft + caja.offsetWidth / 2);
  const y = hueco.top - ahora + final + alto / 2 - (sitio.top + caja.offsetHeight / 2);
  const escala = alto / caja.offsetHeight;
  return postura(x, y - subir, 90, escala * (1 - (caja.offsetWidth * escala) / 2400));
}

function volar(pasos, duracion) {
  return caja.animate(pasos, { duration: sinMovimiento.matches ? 1 : duracion, fill: "both" });
}

async function sacar(i) {
  $("fondo").hidden = true;
  // Segunda comprobación, también al atender peticiones encoladas.
  if (esUltima(i) && !ultimaLibre) { pedida = null; guardian?.reaccionar(); return; }
  const lomo = $("lomos").children[i];
  scrollTo(0, 0);
  ruido.sacar();
  rellenarFicha(C.cintas[i]);
  const bajada = cuerpo.contains("con-cinta");
  const vuelo = volar([
    { transform: posturaHueco(lomo, bajada), easing: "cubic-bezier(.3,0,.3,1)" },
    { transform: posturaHueco(lomo, bajada, 90), offset: 0.3, easing: "cubic-bezier(.3,.1,.2,1)" },
    { transform: reposo() },
  ], 1000);
  cuerpo.add("con-cinta", "volando");
  $("ficha").inert = false;
  $("portada").inert = true;
  caja.classList.add("visible");
  lomo.classList.add("fuera");
  abierta = i;
  await vuelo.finished;
  vuelo.cancel();
  cuerpo.remove("volando");
  if (tieneCasete(C.cintas[i])) caja.classList.add("abierta");
  cuerpo.add("leyendo");
  descubiertas.add(i);
  actualizarGuardian();
  $("guardar").focus({ preventScroll: true });
  ofrecerVale();
}

async function guardar(quedaBajada) {
  const lomo = $("lomos").children[abierta];
  $("papelito").hidden = true;
  if (cuerpo.contains("volteada")) await voltear();
  if (metida) await sacarDelRadio();
  cuerpo.remove("leyendo");
  caja.classList.remove("abierta");
  await esperar(260);
  scrollTo(0, 0);
  cuerpo.add("volando");
  const vuelo = volar([
    { transform: reposo(), easing: "cubic-bezier(.4,0,.4,1)" },
    { transform: posturaHueco(lomo, quedaBajada, 50), offset: 0.75, easing: "ease-in" },
    { transform: posturaHueco(lomo, quedaBajada) },
  ], 620);
  if (!quedaBajada) cuerpo.remove("con-cinta");
  await vuelo.finished;
  ruido.guardar();
  lomo.classList.remove("fuera");
  caja.classList.remove("visible");
  vuelo.cancel();
  cuerpo.remove("volando");
  abierta = null;
  if (!quedaBajada) {
    $("ficha").inert = true;
    $("portada").inert = false;
    lomo.focus({ preventScroll: true });
  }
  actualizarGuardian();
}

// Hace una cosa detrás de otra: mientras algo se mueve, no empieza nada más.
async function enTurno(accion) {
  if (moviendo) return;
  moviendo = true;
  try {
    if (accion) await accion();
    while (pedida !== abierta) {
      const destino = pedida;
      if (abierta !== null) await guardar(destino !== null);
      else await sacar(destino);
    }
  } finally {
    moviendo = false;
  }
}

// Tras el viaje, la cinta secreta enseña lo que era (su "descubierta" en contenido.js): título, colores y portada.
function descubrirSecreta() {
  const i = C.cintas.findIndex((c) => c.descubierta);
  if (i < 0) return;
  const cinta = Object.assign(C.cintas[i], C.cintas[i].descubierta);
  delete cinta.descubierta;
  const lomo = $("lomos").children[i];
  colorear(lomo, cinta);
  lomo.setAttribute("aria-label", [cinta.titulo, cinta.detalle].filter(Boolean).join(", "));
  lomo.querySelector(".cara-lomo").replaceWith(caraLomo(cinta));
  if (abierta === i) rellenarFicha(cinta);
}

// Volver a las cintas sin parar la música: deslizando la cinta abierta hacia abajo o la estantería que asoma hacia arriba.
// La canción sigue sonando (arriba sale un reproductor pequeño para pausarla) hasta que se elige otra cinta.
function volverConMusica() {
  if (moviendo || abierta === null) return;
  if (metida) {
    metida = false;
    $("radio").classList.remove("cargada");
    caja.classList.remove("sin-cinta");
    suelta.hidden = true;
    ruido.soplo(false);
  }
  pedida = null;
  enTurno().then(pintarFondo);
}
function pintarFondo() {
  const b = $("fondo");
  const hay = abierta === null && puesto && !deFondo && !esperandoNota && disco.src !== SILENCIO;
  b.hidden = !hay;
  if (!hay) return;
  b.querySelector("span").textContent = puesto.titulo;
  b.classList.toggle("pausada", disco.paused);
  b.setAttribute("aria-label", disco.paused ? `Seguir con «${puesto.titulo}»` : `Pausar «${puesto.titulo}»`);
}
function prepararTirones() {
  let tiron = null;
  const empezarTiron = (x, y, objetivo, haciaArriba) => {
    if (abierta === null || moviendo) return;
    if (!haciaArriba && objetivo.closest("button, .cinta, .suelta, .radio, .papelito, .dorso, .lomo")) return;
    const texto = objetivo.closest(".texto");
    if (texto && texto.scrollTop > 0) return; // está leyendo algo largo: primero que suba
    tiron = { x, y, haciaArriba };
  };
  const moverTiron = (x, y) => {
    if (!tiron) return;
    const dy = (y - tiron.y) * (tiron.haciaArriba ? -1 : 1);
    const dx = Math.abs(x - tiron.x);
    if (dy > 70 && dy > dx * 1.4) { tiron = null; volverConMusica(); }
    else if (dx > 60 || dy < -30) tiron = null;
  };
  for (const [sitio, haciaArriba] of [[$("ficha"), false], [$("estanteria"), true]]) {
    sitio.addEventListener("touchstart", (e) => {
      if (haciaArriba && !cuerpo.contains("con-cinta")) return;
      empezarTiron(e.touches[0].clientX, e.touches[0].clientY, e.target, haciaArriba);
    }, { passive: true });
    sitio.addEventListener("mousedown", (e) => {
      if (haciaArriba && !cuerpo.contains("con-cinta")) return;
      empezarTiron(e.clientX, e.clientY, e.target, haciaArriba);
    });
  }
  addEventListener("touchmove", (e) => moverTiron(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  addEventListener("mousemove", (e) => moverTiron(e.clientX, e.clientY));
  for (const fin of ["touchend", "touchcancel", "mouseup"]) addEventListener(fin, () => { tiron = null; });
}

// i = número de cinta, o null para dejar todo en la estantería.
function elegir(i) {
  if (esUltima(i) && !ultimaLibre) { actualizarGuardian(); guardian?.reaccionar(); return; }
  pedida = i;
  if (i !== abierta) sonar(null);
  enTurno();
}

// Da la vuelta a la caja: por detrás se amplía para poder leerla.
async function voltear() {
  scrollTo(0, 0);
  const girar = !cuerpo.contains("volteada");
  if (girar) {
    const sitio = $("escenario").getBoundingClientRect();
    // Centrada entre el título y los botones
    const centro = ($("detalle").getBoundingClientRect().bottom + $("voltear").getBoundingClientRect().top) / 2;
    caja.style.setProperty("--baja", `${centro - sitio.top - sitio.height / 2}px`);
  }
  cuerpo.add("volteando");
  ruido.girar();
  if (tieneCasete(C.cintas[abierta])) caja.classList.toggle("abierta", !girar);
  cuerpo.toggle("volteada", girar);
  $("voltear").lastElementChild.textContent = girar ? "Portada" : "Por detrás";
  await esperar(820);
  if (!girar) cuerpo.remove("volteando");
}

/* ---------- Meter la cinta en el radiocasete ---------- */

let metida = false;
const suelta = $("suelta");

const centroDe = (el) => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};
const posturaSuelta = ({ x, y }, giro = 0, escala = 1) =>
  `translate(${x - suelta.offsetWidth / 2}px, ${y - suelta.offsetHeight / 2}px) rotate(${giro}deg) scale(${escala})`;

const centroCinta = () => centroDe($("cinta"));
// La cinta está de pie en la caja y gira un cuarto para entrar tumbada en el radiocasete.
const giroHueco = () => -90;
const escalaHueco = () => $("dentro").offsetWidth / suelta.offsetHeight;

// Cambia la cinta de la caja por una copia que se puede mover por toda la pantalla.
function soltar() {
  // En 3D, la copia es una foto de la cinta tal cual está
  if (en3d()) suelta.replaceChildren(Object.assign(document.createElement("img"), { src: window.cinta3d.foto(), alt: "" }));
  suelta.style.width = `${$("cinta").offsetWidth}px`;
  suelta.style.height = `${$("cinta").offsetHeight}px`;
  suelta.hidden = false;
  caja.classList.add("sin-cinta");
}

const deslizar = async (pasos, duracion) => {
  const a = suelta.animate(pasos, { duration: sinMovimiento.matches ? 1 : duracion, easing: "cubic-bezier(.3,.1,.2,1)", fill: "both" });
  await a.finished;
  suelta.style.transform = pasos.at(-1).transform;
  a.cancel();
};

const enHueco = (subir = 0) => {
  const c = centroDe($("hueco"));
  return posturaSuelta({ x: c.x, y: c.y - subir }, giroHueco(), escalaHueco());
};

async function meter() {
  if (!tieneMusica(C.cintas[abierta])) return;
  // La música se pide ya, dentro del gesto: si no, el móvil puede bloquearla.
  sonar(C.cintas[abierta]);
  await deslizar([{ transform: suelta.style.transform }, { transform: enHueco(34), offset: 0.65 }, { transform: enHueco() }], 520);
  ruido.meter();
  metida = true;
  suelta.hidden = true;
  $("radio").classList.add("cargada");
  pintarRadio();
  await esperar(350);
  ofrecerVale();
}

async function volverACaja() {
  await deslizar([{ transform: suelta.style.transform }, { transform: posturaSuelta(centroCinta()) }], 380);
  suelta.hidden = true;
  caja.classList.remove("sin-cinta");
}

async function sacarDelRadio() {
  ruido.expulsar();
  sonar(null);
  scrollTo(0, 0);
  metida = false;
  $("radio").classList.remove("cargada");
  pintarRadio();
  suelta.hidden = false;
  suelta.style.transform = enHueco();
  await volverACaja();
}

// Sin arrastrar: tocando la cinta, la tapa o la tecla de play.
const meterSola = () => enTurno(async () => {
  if (metida || !tieneMusica(C.cintas[abierta])) return;
  if (cuerpo.contains("volteada")) return;
  const desde = centroCinta();
  soltar();
  suelta.style.transform = posturaSuelta(desde);
  await meter();
});

const puedeArrastrar = () => !moviendo && !metida && caja.classList.contains("abierta") && tieneMusica(C.cintas[abierta]);
$("cinta").addEventListener("pointerdown", (e) => {
  if (!e.isPrimary || !puedeArrastrar()) return;
  e.preventDefault();
  arrastrar(e);
});
// Llevar la cinta con el dedo (yaMovida: si el gesto empezó en otro sitio y el dedo ya se ha movido).
function arrastrar(e, yaMovida = false) {
  enTurno(() => new Promise((terminar) => {
    const inicio = { x: e.clientX, y: e.clientY };
    const origen = centroCinta();
    const meta = centroDe($("hueco"));
    const total = Math.hypot(meta.x - origen.x, meta.y - origen.y);
    let cerca = false;
    let movida = yaMovida;
    // La cinta va detrás del dedo, se balancea y, cerca del hueco, el radiocasete tira de ella.
    const IMAN = 105;
    const giro = giroHueco();
    let dedo = origen;
    let sitio = { ...origen };
    let balanceo = 0;
    let velBalanceo = 0;
    let antes = performance.now();
    let cuadro = 0;
    let atrapada = false;
    const seguir = (ms) => {
      const dt = Math.min(Math.max(ms - antes, 0) / 1000, 0.032);
      antes = ms;
      const lejos = Math.hypot(meta.x - dedo.x, meta.y - dedo.y);
      const tiron = lejos < IMAN ? 0.8 * Math.sqrt(1 - lejos / IMAN) : 0;
      if (tiron > 0.35 && !atrapada) ruido.iman();
      atrapada = tiron > 0.35;
      const sigue = sinMovimiento.matches ? 1 : 1 - Math.exp(-20 * dt);
      const dx = (dedo.x + (meta.x - dedo.x) * tiron - sitio.x) * sigue;
      sitio = { x: sitio.x + dx, y: sitio.y + (dedo.y + (meta.y - dedo.y) * tiron - sitio.y) * sigue };
      if (dt && !sinMovimiento.matches) {
        velBalanceo += (-190 * balanceo - 11 * velBalanceo + (dx / dt) * 3.2 * (1 - tiron)) * dt;
        balanceo = Math.max(-28, Math.min(28, balanceo + velBalanceo * dt));
      }
      // Se va tumbando y encogiendo según se acerca.
      const falta = Math.min(1, Math.hypot(meta.x - sitio.x, meta.y - sitio.y) / total);
      suelta.style.transform = posturaSuelta(sitio, giro * (1 - falta) + balanceo, final + (1 - final) * falta);
      cuadro = requestAnimationFrame(seguir);
    };
    soltar();
    const final = escalaHueco();
    suelta.style.transform = posturaSuelta(origen);
    cuadro = requestAnimationFrame(seguir);

    const mover = (ev) => {
      if (ev.pointerId !== e.pointerId) return;
      const p = { x: origen.x + ev.clientX - inicio.x, y: origen.y + ev.clientY - inicio.y };
      movida ||= Math.hypot(ev.clientX - inicio.x, ev.clientY - inicio.y) > 8;
      dedo = p;
      const r = $("radio").getBoundingClientRect();
      cerca = [p, { x: ev.clientX, y: ev.clientY }].some((q) => q.x > r.left && q.x < r.right && q.y > r.top && q.y < r.bottom);
      $("hueco").classList.toggle("cerca", cerca);
    };
    const soltarDedo = async (ev) => {
      if (ev.pointerId !== e.pointerId) return;
      cancelAnimationFrame(cuadro);
      removeEventListener("pointermove", mover);
      removeEventListener("pointerup", soltarDedo);
      removeEventListener("pointercancel", soltarDedo);
      $("hueco").classList.remove("cerca");
      if (ev.type === "pointerup" && (cerca || !movida)) await meter();
      else await volverACaja();
      terminar();
    };
    addEventListener("pointermove", mover);
    addEventListener("pointerup", soltarDedo);
    addEventListener("pointercancel", soltarDedo);
  }));
}

function pintarRadio() {
  const suena = cuerpo.contains("sonando");
  const cinta = C.cintas[abierta];
  const esperaNota = metida && esperandoNota === cinta?.vale;
  $("pantalla").textContent = !metida ? "Mete la cinta" : acabada === abierta && !suena ? "Fin de la cara A" : esperaNota ? "Mira la nota" : suena ? cinta.titulo : empezada || cinta.audio ? "Dale al play" : "Mira el vídeo ↓";
  $("play").setAttribute("aria-label", !metida ? "Meter la cinta y reproducir" : esperaNota ? "Ver el vale" : suena ? "Pausar" : "Reproducir");
  $("icono").setAttribute("d", suena ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M7 4v16l13-8z");
  $("expulsar").disabled = !metida;
  ruido.soplo(metida && (suena || !empezada));
}

/* ---------- Vales que se caen de una caja ---------- */

// El ramo exige insertar su cinta; musicaEnNota reserva el comienzo para la entrega.
function ofrecerVale() {
  const cinta = C?.cintas[abierta];
  const vale = cinta?.vale;
  if (!vale || !cuerpo.contains("leyendo")) return;
  if (vale.tipo === "ramo" && !valesEscuchados.has(vale)) {
    if (!metida || (!vale.musicaEnNota && !cuerpo.contains("sonando")) || puesto !== cinta || deFondo) return;
    valesEscuchados.add(vale);
  }
  if (!creadas.get(vale)?.abierta && $("papelito").hidden && !papelitosEnCurso.has(vale)) caerPapelito(vale);
}

// Sale de la caja y cae planeando, con el papel ondeando (js/vales.js).
async function caerPapelito(vale) {
  if (vale.tipo === "ramo" && !valesEscuchados.has(vale)) return;
  if (papelitosEnCurso.has(vale)) return;
  papelitosEnCurso.add(vale);
  try {
    const nota = $("papelito");
    const i = abierta;
    const { montarVale } = await import("./vales.js");
    await Promise.race([document.fonts.ready, esperar(800)]); // el texto va dibujado: hacen falta las letras
    if (vale.tipo === "ramo") await esperar(vale.musicaEnNota ? 350 : 1400);
    if (abierta !== i || !cuerpo.contains("leyendo")) return; // la han guardado entre medias
    const caer = montarVale(nota, vale);
    nota.hidden = false;
    ruido.papel();
    const [desde, hasta] = [centroDe(caja), centroDe(nota)];
    caer({ x: desde.x - hasta.x, y: desde.y - hasta.y }, sinMovimiento.matches);
    // Ya posado, se va montando el regalo mientras lo lee.
    esperar(2800).then(() => { if (!nota.hidden && abierta === i) prepararEscena(escenaDe(vale)).catch(() => {}); });
  } finally { papelitosEnCurso.delete(vale); }
}

// Cada tipo de vale es un módulo de js/ con crear(lienzo, { vale, decir }), que devuelve { tocar(), activar(si) }.
const SORPRESAS = { ramo: "./ramo3d.js", granada: "./granada3d.js", salon: "./salon3d.js" };
const creadas = new Map(); // de cada vale, su escena
let sorpresa = null; // la que está a la vista: { vale, completa, modelo }

// Al cerrarla, el papelito ya no vuelve a salir: queda el botón "Ver el vale".
async function abrirSorpresa(vale) {
  if (vale.tipo === "ramo" && !valesEscuchados.has(vale)) return;
  if (vale.tipo === "granada" && !ultimaLibre) return;
  if (vale.musicaEnNota && !creadas.get(vale)?.notaVisible && puesto?.vale !== vale) {
    sonar(C.cintas.find((cinta) => cinta.vale === vale));
  }
  // La canción de los gatitos arranca sola más tarde: el reproductor se desbloquea ahora, dentro del toque.
  if (vale.tipo === "granada" && !puesto) {
    disco.muted = false;
    disco.src = SILENCIO;
    disco.play().catch(() => {});
  }
  $("papelito").hidden = true;
  $("ver-vale").hidden = vale.tipo === "ramo";
  if (vale.tipo === "ramo") { ramoAbierto = true; ponerJarron(true); }
  return abrirEscena(vale);
}

const escenaDe = (vale) => {
  if (!creadas.has(vale)) creadas.set(vale, { vale, paso: 0, completa: false, modelo: null, ambiente: vale.ambiente, lienzo: crear("canvas") });
  return creadas.get(vale);
};

// Monta la escena sin enseñarla. Se llama antes de que haga falta, cuando no se mueve nada, para que abrirla no dé un tirón.
function prepararEscena(esta) {
  return esta.preparando ||= (async () => {
    const { vale } = esta;
    const { crear: crearModelo } = await import(SORPRESAS[vale.tipo]);
    if (esta.cerrada) return;
    esta.modelo = crearModelo(esta.lienzo, { vale, decir: (linea) => decir(esta, linea) });
    esta.lienzo.addEventListener("toque", tocarSorpresa);
    esta.lienzo.addEventListener("paso", (e) => {
      esta.paso = e.detail;
      esta.cielo = false;
      if (sorpresa !== esta) return;
      pintarPaso();
      pintarFrase();
    });
    // Palabras que cambian el aspecto de la pantalla: telon, maqueta, noche.
    esta.lienzo.addEventListener("ambiente", (e) => {
      esta.ambiente = e.detail;
      if (sorpresa === esta) $("sorpresa").dataset.ambiente = esta.ambiente;
    });
    // Mientras la cámara viaja no hay título ni botón.
    esta.lienzo.addEventListener("viaje", (e) => { if (sorpresa === esta) $("sorpresa").classList.toggle("de-viaje", esta.viaje = e.detail); else esta.viaje = e.detail; });
    // Mientras espera un gesto (tirar de la palanca), el botón enseña la pista.
    esta.lienzo.addEventListener("pista", (e) => {
      esta.pista = e.detail;
      if (sorpresa === esta) pintarPaso();
    });
    // Del hotel se vuelve al salón: la música arranca con el toque y la escena cambia con el telón echado.
    esta.lienzo.addEventListener("musica", encenderTele);
    // La canción del ramo: suena desde que Adri entra con el ramo escondido
    esta.lienzo.addEventListener("cancion", () => {
      if (sorpresa === esta && $("sorpresa").open) empezarMusicaRamo(vale);
    });
    esta.lienzo.addEventListener("nota", () => {
      esta.notaVisible = true;
      if (sorpresa !== esta || !$("sorpresa").open) return;
      pintarFinal();
      empezarMusicaRamo(vale);
    });
    esta.lienzo.addEventListener("cartel", () => {
      esta.cartelVisible = true;
      if (sorpresa === esta) pintarFinal();
    });
    esta.lienzo.addEventListener("salon", () => {
      if (sorpresa !== esta) return;
      viajeDescubierto = true;
      descubrirSecreta();
      if (!C.final) return $("sorpresa").close();
      esta.modelo.activar(false);
      abrirEscena(Object.assign(C.final, { final: true, cintas: C.cintas, flores: !$("jarron").hidden }));
    });
    esta.lienzo.addEventListener("fin", () => { if (sorpresa === esta) terminarSorpresa(); });
    await esta.modelo.calentar?.();
  })();
}

// La intro es una escena más, que se cierra sola al terminar o con "Saltar".
async function abrirEscena(vale) {
  $("sorpresa-cerrar").textContent = vale.cerrar || "Cerrar";
  const esta = sorpresa = escenaDe(vale);
  esta.abierta = true;
  pintarPaso();
  pintarFrase();
  $("sorpresa").dataset.ambiente = esta.ambiente || "";
  pintarFinal();
  $("sorpresa-escena").replaceChildren(esta.lienzo);
  if (!$("sorpresa").open) $("sorpresa").showModal();
  actualizarGuardian();
  if (vale === C.intro) $("sorpresa").focus(); // sin cerco en "Saltar" nada más entrar
  try {
    await prepararEscena(esta);
    if (sorpresa !== esta) return; // se ha saltado mientras cargaba
    if ($("sorpresa").open && sorpresa === esta) esta.modelo.activar(true);
  } catch {
    if (sorpresa === esta) terminarSorpresa(); // sin 3D, el vale se lee igual
  }
}

// El ramo se queda en la repisa solo durante esta visita, después de abrirlo.
function ponerJarron(nuevo) {
  if (!$("jarron").hidden) return;
  $("jarron").hidden = false;
  $("jarron").classList.toggle("nuevo", nuevo);
}

function pintarPaso() {
  const { titulo, boton, pista } = sorpresa.vale.pasos[sorpresa.paso];
  // En la tragaperras, cada resultado sale también grande en medio de la pantalla
  if (sorpresa.vale.tipo === "granada" && sorpresa.paso >= 1 && sorpresa.paso <= 3 && sorpresa.letrero !== sorpresa.paso) {
    sorpresa.letrero = sorpresa.paso;
    const l = $("letrero");
    l.textContent = titulo;
    l.classList.remove("ver");
    void l.offsetWidth;
    l.classList.add("ver");
  }
  $("sorpresa-titulo").textContent = titulo;
  // La pista parece texto, pero también se puede pulsar.
  const texto = (sorpresa.pista && pista) || boton;
  $("sorpresa-tocar").textContent = texto;
  $("sorpresa-tocar").classList.toggle("es-pista", Boolean(texto && texto !== boton));
  $("sorpresa-tocar").style.visibility = texto ? "" : "hidden";
}

// Frase de un personaje, letra a letra como en un videojuego. Con null se quita el cuadro.
function decir(esta, linea) {
  const dicho = linea && {
    linea,
    letras: 0,
    escribiendo: true,
    completar() {
      dicho.letras = linea.texto.length;
      dicho.escribiendo = false;
      if (sorpresa === esta) pintarFrase();
    },
  };
  esta.dicho = dicho;
  esta.cielo = true; // sigue hasta el paso siguiente, mientras los personajes se despiden
  if (sorpresa === esta) pintarFrase();
  if (!dicho) return null;
  const escribir = () => {
    if (!dicho.escribiendo) return;
    if (!$("sorpresa").open || sorpresa !== esta) return setTimeout(escribir, 300); // cerrada a medias: espera a que vuelva
    const letra = linea.texto[dicho.letras++];
    if (dicho.letras % 3 === 1 && /\p{L}/u.test(letra)) ruido.voz(linea.gato);
    if (dicho.letras >= linea.texto.length) return dicho.completar();
    pintarFrase();
    setTimeout(escribir, letra === "…" ? 200 : /[,.?!]/.test(letra) ? 100 : 25);
  };
  if (sinMovimiento.matches) dicho.completar();
  else setTimeout(escribir, linea.pausa || 120);
  return dicho;
}

function pintarFrase() {
  const { dicho, modelo, cielo } = sorpresa;
  $("sorpresa").classList.toggle("con-cielo", Boolean(cielo));
  $("dialogo").hidden = !cielo;
  $("dialogo").style.visibility = dicho ? "" : "hidden"; // guarda el sitio
  if (!dicho) return;
  const { gato, nombre, texto, opciones = [] } = dicho.linea;
  $("dialogo").dataset.gato = gato;
  $("dialogo-nombre").textContent = nombre || "";
  if ($("dialogo-leer").textContent !== texto) $("dialogo-leer").textContent = texto;
  // Lo que falta por escribir ya ocupa su sitio, para que las palabras no salten de línea.
  const [visto, falta] = $("dialogo-texto").children;
  visto.textContent = texto.slice(0, dicho.letras);
  falta.textContent = texto.slice(dicho.letras);
  const elegir = !dicho.escribiendo && opciones.length > 0;
  $("dialogo-seguir").hidden = elegir;
  $("dialogo").classList.toggle("esperando", !dicho.escribiendo);
  $("dialogo-opciones").replaceChildren(...(elegir ? opciones : []).map((o) => {
    const b = crear("button");
    b.type = "button";
    b.textContent = o;
    b.onclick = (e) => {
      e.stopPropagation();
      ruido.tecla();
      modelo.responder();
    };
    return b;
  }));
}

// Lo que se lee al terminar: el vale o, si hay "carta", una nota de papel escrita a mano.
function cartaLeida(lectura) {
  return lectura.indice === lectura.lineas.length - 1 && lectura.letras >= lectura.lineas[lectura.indice].texto.length;
}

function pintarCarta(esta) {
  const l = esta.lectura;
  l.lineas.forEach(({ texto, el, visto, falta }, i) => {
    el.hidden = i > l.indice;
    const n = i < l.indice ? texto.length : i === l.indice ? l.letras : 0;
    visto.textContent = texto.slice(0, n);
    falta.textContent = texto.slice(n);
  });
  const terminada = cartaLeida(l);
  l.pista.textContent = terminada ? esta.vale.carta.pista : "Toca la nota para seguir leyendo";
  $("misiva").setAttribute("aria-label", terminada ? "Bajar o subir la nota del viaje" : "Seguir leyendo la nota del viaje");
  if (l.anunciada !== l.indice) {
    l.anuncio.textContent = l.lineas[l.indice].texto;
    l.anunciada = l.indice;
    $("misiva").scrollTop = $("misiva").scrollHeight;
  }
}

function escribirCarta(esta) {
  const l = esta.lectura;
  clearTimeout(l.reloj);
  const siguiente = () => {
    if (sorpresa !== esta || !$("sorpresa").open) { l.reloj = setTimeout(siguiente, 300); return; }
    const texto = l.lineas[l.indice].texto;
    if (l.letras >= texto.length) return;
    l.letras++;
    pintarCarta(esta);
    l.reloj = setTimeout(siguiente, /[,.…]/.test(texto[l.letras - 1]) ? 110 : 24);
  };
  l.reloj = setTimeout(siguiente, 180);
}

function prepararCarta(esta) {
  if (!esta.lectura) {
    const { carta } = esta.vale;
    const lineas = [...carta.parrafos, carta.firma || ""].filter(Boolean).map((texto, i, todas) => {
      const el = crear("span", "", i === todas.length - 1 && carta.firma ? "misiva-firma" : "");
      const visto = crear("span");
      const falta = crear("span", "", "por-escribir");
      falta.setAttribute("aria-hidden", "true");
      el.append(visto, falta);
      return { texto, el, visto, falta };
    });
    const pista = crear("span", "", "misiva-pista");
    const anuncio = crear("span", "", "oculto");
    anuncio.id = "misiva-leer";
    anuncio.setAttribute("role", "status");
    $("misiva").setAttribute("aria-describedby", anuncio.id);
    $("misiva-texto").replaceChildren(...lineas.map((p) => p.el), pista, anuncio);
    esta.lectura = { lineas, pista, anuncio, indice: 0, letras: 0, reloj: null, anunciada: -1 };
  }
  if (sinMovimiento.matches) {
    esta.lectura.indice = esta.lectura.lineas.length - 1;
    esta.lectura.letras = esta.lectura.lineas.at(-1).texto.length;
  }
  pintarCarta(esta);
  if (!cartaLeida(esta.lectura)) escribirCarta(esta);
}

function seguirCarta(esta) {
  const l = esta.lectura;
  if (!l || cartaLeida(l)) return false;
  clearTimeout(l.reloj);
  const texto = l.lineas[l.indice].texto;
  if (l.letras < texto.length) l.letras = texto.length;
  else { l.indice++; l.letras = 0; }
  pintarCarta(esta);
  if (!cartaLeida(l)) escribirCarta(esta);
  return true;
}

function pintarFinal() {
  const { completa, vale } = sorpresa;
  const notaRamo = vale.tipo === "ramo" && sorpresa.notaVisible;
  $("ramo-nota").hidden = !notaRamo || Boolean(sorpresa.cartelVisible);
  $("ramo-nota").textContent = notaRamo ? vale.nota : "";
  $("ramo-nota").onclick = () => empezarMusicaRamo(vale);
  $("ramo-cartel").hidden = vale.tipo !== "ramo" || !sorpresa.cartelVisible || !vale.cartel;
  $("ramo-cartel").textContent = vale.tipo === "ramo" ? vale.cartel : "";
  $("sorpresa-volver").hidden = !(completa && vale.tipo === "ramo"); // que se vea claro cómo seguir
  $("sorpresa").classList.toggle("completo", completa);
  $("sorpresa-vale").textContent = completa && !vale.carta ? vale.texto : "";
  $("sorpresa-vale").hidden = Boolean(vale.carta) || !vale.texto;
  $("misiva").hidden = !completa || !vale.carta;
  $("sorpresa").classList.remove("con-llave");
  $("sorpresa").classList.toggle("de-viaje", Boolean(sorpresa.viaje));
  if ($("misiva").hidden) return;
  $("misiva").classList.remove("doblada");
  $("misiva").setAttribute("aria-expanded", "true");
  prepararCarta(sorpresa);
  import("./vales.js").then(({ texturaPapel }) => {
    if (!$("misiva").style.backgroundImage) $("misiva").style.backgroundImage = `url(${texturaPapel()})`;
  });
}

// La cámara se ha parado delante de las cintas: el salón se funde con la estantería, que está en el mismo sitio.
let yaEnLaBalda = false;
async function llegarALaBalda() {
  const d = $("sorpresa");
  yaEnLaBalda = Boolean(sorpresa.modelo); // sin 3D no se ha llegado andando: caen las cintas
  if (yaEnLaBalda && !sinMovimiento.matches) {
    d.classList.add("fundido");
    const fundido = d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 650, easing: "ease-in-out", fill: "forwards" });
    await fundido.finished;
    if (d.open) d.close();
    fundido.cancel();
    d.classList.remove("fundido");
  } else d.close();
}

function terminarSorpresa() {
  if (sorpresa.vale === C.intro) return llegarALaBalda();
  if (sorpresa.completa) return;
  // Sin WebGL se conserva la nota y su música, también accesible al tocarla.
  if (sorpresa.vale.musicaEnNota && !sorpresa.notaVisible) {
    sorpresa.notaVisible = true;
    empezarMusicaRamo(sorpresa.vale);
  }
  if (sorpresa.vale.tipo === "granada") prepararTele();
  sorpresa.completa = true;
  sorpresa.cielo = false;
  pintarFrase();
  pintarFinal();
}

function tocarSorpresa(e) {
  if (sorpresa.vale.tipo === "ramo" && sorpresa.notaVisible) empezarMusicaRamo(sorpresa.vale);
  if (sorpresa.modelo?.tocar(e.currentTarget === $("sorpresa-tocar"))) terminarSorpresa();
}

/* ---------- Música ---------- */

const tieneCasete = (cinta) => Boolean(cinta?.audio || cinta?.youtube);
const tieneMusica = (cinta) => tieneCasete(cinta) && (cinta.vale?.tipo !== "granada" || viajeDescubierto);

// Las canciones con archivo propio. Siempre el mismo reproductor: una vez arrancado con un toque, el móvil ya deja cambiarle la canción.
const disco = new Audio();
const bajadas = new Map(); // ruta: dirección lista para sonar
const SILENCIO = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";
let puesto = null; // { audio, youtube } de lo que hay en el disco
let deFondo = false; // es la del final, no la de una cinta
let esperandoNota = null;
const bajar = (ruta) => abrirArchivo(ruta, ruta.endsWith(".mp3") ? "audio/mpeg" : "audio/mp4").then((src) => { bajadas.set(ruta, src); return src; });

function ponerDisco(tema, fondo = false) {
  puesto = tema;
  deFondo = fondo;
  disco.loop = fondo;
  // Se activa el mismo elemento dentro del toque, pero no se oye antes de la nota.
  disco.muted = esperandoNota === tema.vale;
  const tocar = (src) => {
    disco.src = src;
    disco.play().catch(() => {}); // si el móvil no deja, queda el play
  };
  const lista = bajadas.get(tema.audio);
  tocar(lista || SILENCIO); // si aún se está bajando, se arranca ya dentro del toque
  if (!lista) bajar(tema.audio).then((src) => { if (puesto === tema) tocar(src); }, falloDisco);
}
function quitarDisco() {
  esperandoNota = null;
  disco.muted = false;
  puesto = null;
  disco.pause();
}
function falloDisco() {
  if (!puesto || deFondo) return;
  marcarSonando(false);
  if (puesto.youtube) avisar("No se ha podido cargar la canción.", codigoYoutube(puesto.youtube));
}
const suenaCinta = () => puesto && !deFondo && !esperandoNota && disco.src !== SILENCIO;
disco.addEventListener("playing", () => {
  pintarFondo();
  if (disco.src === SILENCIO) return;
  if (suenaCinta() && acabada !== null) { acabada = null; pintarSiguiente(); } // la ha vuelto a poner
  document.body.dataset.audio = esperandoNota ? "preparada" : deFondo ? "final" : "cinta";
  if (suenaCinta()) marcarSonando(true);
});
disco.addEventListener("ended", () => {
  if (!suenaCinta()) return;
  acabada = C.cintas.indexOf(puesto);
  pintarSiguiente();
  pintarRadio();
});
for (const e of ["pause", "ended"]) disco.addEventListener(e, () => {
  pintarFondo();
  document.body.dataset.audio = "pausa";
  if (suenaCinta()) marcarSonando(false);
});
disco.addEventListener("error", () => { if (disco.src !== SILENCIO) falloDisco(); });

const codigoYoutube = (enlace) =>
  (enlace.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([\w-]{11})/) || [, enlace.trim()])[1];

let player = null;
let listo = false;
let cancion = null; // código de la que debe sonar
let empezada = false; // false mientras hay anuncio o el móvil ha bloqueado el inicio

function sonar(cinta) {
  if (cinta && !tieneMusica(cinta)) return;
  acabada = null;
  esperandoNota = cinta?.vale?.musicaEnNota && !creadas.get(cinta.vale)?.notaVisible ? cinta.vale : null;
  cancion = cinta && !cinta.audio ? codigoYoutube(cinta.youtube) : null;
  $("aviso").hidden = true;
  empezada = false;
  avance = 0;
  marcarSonando(false);
  if (cinta?.audio) ponerDisco(cinta);
  else quitarDisco();
  if (!listo) return;
  if (cancion) player.loadVideoById(cancion);
  else player.stopVideo();
}

function empezarMusicaRamo(vale) {
  if (vale.tipo !== "ramo" || puesto?.vale !== vale || deFondo) return;
  if (esperandoNota === vale) {
    esperandoNota = null;
    disco.currentTime = 0;
  }
  disco.muted = false;
  const tema = puesto;
  disco.play().then(() => {
    if (puesto !== tema || esperandoNota || disco.paused) return;
    document.body.dataset.audio = "cinta";
    marcarSonando(true);
  }).catch(() => {}); // el toque sobre la nota o la escena permite reintentar en Safari
}

function marcarSonando(si) {
  if (si) empezada = true;
  cuerpo.toggle("sonando", si);
  pintarRadio();
  if (si) ofrecerVale();
}

function avisar(texto, codigo = cancion) {
  if (!codigo) return;
  const enlace = crear("a", "Abrirla en YouTube");
  enlace.href = `https://www.youtube.com/watch?v=${codigo}`;
  enlace.target = "_blank";
  enlace.rel = "noopener";
  $("aviso").replaceChildren(`${texto} `, enlace);
  $("aviso").hidden = false;
}

window.onYouTubeIframeAPIReady = () => {
  const primera = C.cintas.find((c) => c.youtube && !c.audio);
  if (!primera) return;
  player = new YT.Player("video", {
    width: "100%",
    height: "100%",
    videoId: codigoYoutube(primera.youtube),
    playerVars: { playsinline: 1, rel: 0 },
    events: {
      onReady() {
        listo = true;
        if (cancion) player.loadVideoById(cancion);
      },
      onStateChange({ data }) {
        if (data === YT.PlayerState.PLAYING) {
          if (cancion) marcarSonando(true);
          else player.stopVideo();
        }
        if (data === YT.PlayerState.PAUSED || data === YT.PlayerState.ENDED) marcarSonando(false);
      },
      onError() {
        marcarSonando(false);
        avisar("Esta canción no se puede reproducir aquí.");
      },
    },
  });
};

// La canción del final. Si no tiene archivo, va en su propio vídeo, dentro de la pantalla de las sorpresas.
let tele = null;
let teleLista = false;
let teleEncendida = false;
function prepararTele() {
  if (tele || C.final?.audio || !C.final?.youtube || !window.YT?.Player) return;
  const videoId = codigoYoutube(C.final.youtube);
  tele = new YT.Player("tele-video", {
    width: "100%",
    height: "100%",
    videoId,
    playerVars: { playsinline: 1, rel: 0, loop: 1, playlist: videoId },
    events: {
      onReady() {
        teleLista = true;
        $("tele").classList.add("lista");
        if (teleEncendida) tele.playVideo();
      },
    },
  });
}
function encenderTele() {
  if (teleEncendida) { // la canción que empezó con los gatos continúa, sin reiniciarse
    if (deFondo && disco.paused) disco.play().catch(() => {});
    return;
  }
  teleEncendida = true;
  if (listo && cancion) player.pauseVideo(); // la cinta que estuviera puesta
  if (C.final?.audio) return ponerDisco(C.final, true);
  prepararTele();
  if (teleLista) tele.playVideo();
}
function apagarTele() {
  teleEncendida = false;
  if (deFondo) quitarDisco();
  if (teleLista) tele.pauseVideo();
}

let avance = 0; // de 0 a 1, lo que va de canción
// La cinta pasa de una bobina a la otra según avanza la canción.
setInterval(() => {
  if (!cuerpo.contains("sonando")) return;
  avance = puesto ? disco.currentTime / (disco.duration || 1) : player.getCurrentTime() / (player.getDuration() || 1);
  $("dentro").querySelector(".rollo-a")?.setAttribute("r", 70 - 34 * avance);
  $("dentro").querySelector(".rollo-b")?.setAttribute("r", 36 + 34 * avance);
}, 1000);

/* ---------- Montaje ---------- */

// Al entrar, las cintas caen en la balda una a una.
async function caerCintas() {
  if (sinMovimiento.matches) { actualizarGuardian(); return; }
  moviendo = true; // lo que se toque mientras caen se atiende al final
  $("estanteria").classList.add("entrando");
  const caidas = [...$("lomos").children].map((lomo, i) => {
    const fin = getComputedStyle(lomo).transform === "none" ? 0 : -5;
    const torcida = i === 2 ? 7 : 0; // esta cae mal y se endereza sola
    const giro = (i % 2 ? 1 : -1) * (5 + ((i * 7) % 9));
    const paso = (y, g, offset, easing = "ease-in") => ({ transform: `translateY(${y}px) rotate(${g}deg)`, offset, easing });
    return lomo.animate([
      paso(-innerHeight, giro, 0, "cubic-bezier(.5,0,.9,.6)"),
      paso(0, torcida || fin, 0.48, "ease-out"),
      paso(-20, torcida + fin - giro * 0.2, 0.6),
      paso(0, torcida || fin, 0.72, "ease-out"),
      paso(-5, torcida || fin, 0.79),
      paso(0, torcida || fin, 0.86, "ease-in-out"),
      paso(0, fin, 1),
    ], { duration: 950, delay: 150 + Math.min(i, 10) * 95, fill: "backwards" }).finished;
  });
  await Promise.all(caidas);
  $("estanteria").classList.remove("entrando");
  actualizarGuardian();
  moviendo = false;
  enTurno();
}

// Navidad en la portada: nieve en la ventana y una tira de luces en ondas.
function adornar() {
  const copos = Array.from({ length: 24 }, () => `<circle cx="${3 + Math.random() * 174}" cy="${3 + Math.random() * 194}" r="${0.8 + Math.random() * 1.5}"/>`).join("");
  const nieve = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="180" height="200" fill="#fff">${copos}</svg>`)}")`;
  for (const capa of document.querySelectorAll(".vista i")) capa.style.backgroundImage = nieve;
  const COLORES = ["#ffc400", "#ff4d3d", "#2f9dff", "#25b565", "#ff6fc1"];
  const ancho = Math.max(400, innerWidth); // en pantallas grandes, más ondas en vez de bombillas enormes
  const y = (x) => 14 + 26 * Math.abs(Math.sin(((x + 40) / 160) * Math.PI));
  let hilo = `M-10 ${y(-10)}`;
  for (let x = -5; x <= ancho + 10; x += 5) hilo += `L${x} ${y(x).toFixed(1)}`;
  let bombillas = "";
  for (let x = 6, i = 0; x < ancho; x += 24.3, i++) {
    bombillas += `<g class="luz luz-${i % 3}" fill="${COLORES[i % 5]}"><circle cx="${x}" cy="${y(x) + 9}" r="11" opacity=".22"/><ellipse cx="${x}" cy="${y(x) + 9}" rx="4.6" ry="6.6"/></g><rect x="${x - 2.5}" y="${y(x) - 1}" width="5" height="5" rx="1" fill="#174a35"/>`;
  }
  $("luces").setAttribute("viewBox", `0 0 ${ancho} 70`);
  $("luces").innerHTML = `<path d="${hilo}" fill="none" stroke="#174a35" stroke-width="2"/>${bombillas}`;
  // Un espumillón de abeto colgado del borde de la estantería, con lacitos rojos y lucecitas cálidas
  const tramo = Math.max(120, ancho / Math.round(ancho / 150));
  const cae = (x) => 6 + 14 * Math.sin(((x % tramo) / tramo) * Math.PI);
  let ramas = "";
  for (let x = -4; x < ancho + 4; x += 2.2) {
    const y0 = cae(x);
    for (const g of [-1, 1]) ramas += `M${x.toFixed(1)} ${y0.toFixed(1)}l${(g * 3 + Math.sin(x) * 1.5).toFixed(1)} ${(g * 5).toFixed(1)}`;
  }
  let extras = "";
  for (let x = 0; x <= ancho; x += tramo) extras += `<path d="M${x - 7} ${cae(x) - 1}l7 4 7-4-1 9-6-4-6 4z" fill="#d42a3c"/><circle cx="${x}" cy="${cae(x) + 3}" r="2.6" fill="#a81f2e"/>`;
  for (let x = tramo / 4, i = 0; x < ancho; x += tramo / 4, i++) if (Math.round(x / tramo * 4) % 4) extras += `<circle class="luz luz-${i % 3}" cx="${x.toFixed(1)}" cy="${(cae(x) + 4).toFixed(1)}" r="2.4" fill="#ffd77a"/>`;
  $("espumillon").setAttribute("viewBox", `0 0 ${ancho} 32`);
  $("espumillon").innerHTML = `<path d="${ramas}" stroke="#2c6b47" stroke-width="1.6" stroke-linecap="round"/>${extras}`;
}

async function empezar() {
  adornar();
  // El doble toque no amplía la página ni interfiere con los toques de los objetos.
  document.addEventListener("dblclick", (e) => e.preventDefault(), { passive: false });
  document.addEventListener("gesturestart", (e) => e.preventDefault(), { passive: false });
  try {
    C = await cargarContenido();
  } catch {
    $("titulo").textContent = "Falta\nla clave";
    $("pista").textContent = "Abre el enlace completo o vuelve a acercar el móvil a la tarjeta.";
    return;
  }

  if (C.titulo) document.title = C.titulo.replace(/\s+/g, " ");
  C.cintas = C.cintas.filter((cinta) => cinta.activa !== false);
  document.documentElement.style.setProperty("--n", C.cintas.length);
  $("titulo").textContent = C.titulo;
  $("pista").textContent = C.pista;

  C.cintas.forEach((cinta, i) => {
    const lomo = crear("button", "", "lomo");
    lomo.type = "button";
    lomo.setAttribute("aria-label", cinta.lomoVacio ? "Cinta sin título" : [cinta.titulo, cinta.detalle].filter(Boolean).join(", "));
    colorear(lomo, cinta);
    lomo.append(caraLomo(cinta));
    lomo.onclick = () => elegir(i);
    $("lomos").append(lomo);
  });

  const ultima = C.cintas.findIndex((_, i) => esUltima(i));
  if (ultima >= 0) {
    const lomo = $("lomos").children[ultima];
    lomo.setAttribute("aria-label", "Un gatito duerme sobre esta cinta");
    lomo.setAttribute("aria-disabled", "true");
    import("./guardian.js").then(({ crearGuardian }) => {
      guardian = crearGuardian(lomo, C.guardian, () => {
        ultimaLibre = true;
        lomo.setAttribute("aria-label", C.cintas[ultima].titulo);
        lomo.removeAttribute("aria-disabled");
      });
      actualizarGuardian();
    });
  }

  $("guardar").onclick = () => elegir(null);
  $("siguiente").onclick = () => { const s = siguiente(); if (s !== null) elegir(s); };
  prepararTirones();
  $("fondo").onclick = () => { if (disco.paused) disco.play().catch(() => {}); else disco.pause(); };
  $("voltear").onclick = $("frente").onclick = $("dorso").onclick = () => {
    if (!$("voltear").hidden) enTurno(voltear);
  };
  $("hueco").onclick = meterSola;
  $("dorso").addEventListener("scroll", avisarSiSigue, { passive: true });
  addEventListener("resize", avisarSiSigue);
  $("papelito").onclick = $("ver-vale").onclick = () => abrirSorpresa(C.cintas[abierta].vale);
  const ramo = C.cintas.find((c) => c.vale?.tipo === "ramo");
  $("jarron").onclick = () => abrirSorpresa(ramo.vale);
  $("sorpresa-tocar").onclick = tocarSorpresa;
  $("dialogo").onclick = tocarSorpresa;
  // La nota se baja para ver la ciudad y se vuelve a subir.
  $("misiva").onclick = () => {
    if (seguirCarta(sorpresa)) return;
    ruido.papel();
    const doblada = $("misiva").classList.toggle("doblada");
    $("misiva").setAttribute("aria-expanded", String(!doblada));
    // Al bajarla puede caer la llave del hotel, y vuelve a haber botón.
    $("sorpresa").classList.toggle("con-llave", Boolean(doblada && sorpresa.modelo?.bajarNota?.()));
  };
  $("sorpresa-cerrar").onclick = $("sorpresa-volver").onclick = () => $("sorpresa").close();
  $("sorpresa").addEventListener("close", () => {
    const { vale, modelo } = sorpresa;
    apagarTele();
    actualizarGuardian();
    if (vale.tipo !== "salon") return modelo?.activar(false);
    modelo?.quitar();
    sorpresa.cerrada = true;
    creadas.delete(vale);
    sorpresa = null;
    if (vale === C.intro) {
      if (yaEnLaBalda) actualizarGuardian();
      // Con las cintas ya quietas, se adelanta el ramo: es lo primero que va a abrir.
      Promise.resolve(yaEnLaBalda || caerCintas()).then(() => esperar(900)).then(() => {
        const ramo = C.cintas.find((c) => c.vale?.tipo === "ramo");
        if (ramo && abierta === null && !moviendo) return prepararEscena(escenaDe(ramo.vale));
      }).catch(() => {});
    }
    else elegir(null); // de vuelta a la estantería
  });
  $("expulsar").onclick = () => enTurno(() => metida && sacarDelRadio());
  addEventListener("keydown", (e) => { if (e.key === "Escape" && abierta !== null && !$("sorpresa").open) elegir(null); });
  $("play").onclick = () => {
    if (!metida) meterSola();
    else if (esperandoNota) abrirSorpresa(esperandoNota);
    else if (puesto) disco.paused ? disco.play().catch(falloDisco) : disco.pause();
    else if (!listo) return;
    else if (cuerpo.contains("sonando")) player.pauseVideo();
    else player.playVideo();
  };

  for (const tecla of [$("play"), $("expulsar")]) tecla.addEventListener("pointerdown", ruido.tecla);
  // La animación espera al primer play: también despierta el audio dentro del gesto.
  $("entrada").addEventListener("cancel", (e) => e.preventDefault());
  $("probar-sonido").onclick = () => { ruido.preparar(); ruido.idea(); };
  $("empezar").onclick = () => {
    if ($("empezar").disabled) return;
    $("empezar").disabled = true;
    ruido.preparar();
    $("entrada").close();
    if (C.intro) abrirEscena(C.intro);
    else caerCintas();
  };
  $("entrada").showModal();
  if (C.intro) {
    Object.assign(C.intro, { cintas: C.cintas, encaje: () => $("lomos").firstElementChild?.getBoundingClientRect() });
    // El salón se monta mientras se lee la entrada. Antes, las letras: los títulos de las cintas van dibujados.
    Promise.race([document.fonts.load('700 55px "Cabinet Grotesk"').catch(() => {}), esperar(1500)]).then(() => prepararEscena(escenaDe(C.intro))).catch(() => {});
  }

  // Las canciones se van bajando mientras tanto.
  for (const { audio } of [...C.cintas, C.final || {}]) if (audio) bajar(audio).catch(() => {});

  // Se carga al entrar para que la primera cinta suene nada más meterla. Sin cintas de YouTube, ni se pide.
  if (![...C.cintas, C.final || {}].some((c) => c.youtube)) return;
  const api = crear("script");
  api.src = "https://www.youtube.com/iframe_api";
  api.onerror = () => { $("marco").style.display = "none"; };
  document.head.append(api);
}

empezar();
