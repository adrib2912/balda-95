const C = window.CONTENIDO;
const $ = (id) => document.getElementById(id);
const crear = (etiqueta, texto, clase) => {
  const el = document.createElement(etiqueta);
  if (texto) el.textContent = texto;
  if (clase) el.className = clase;
  return el;
};
const cuerpo = document.body.classList;
const caja = $("caja");
const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)");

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
}

function caraLomo(cinta) {
  const cara = crear("div", "", "cara-lomo");
  cara.append(crear("span", cinta.lomoVacio ? "" : cinta.titulo));
  return cara;
}

function foto(archivo, alt) {
  const img = crear("img");
  img.src = archivo;
  img.alt = alt || "";
  return img;
}

function rellenarFicha(cinta) {
  colorear(caja, cinta);
  $("canto").replaceChildren(caraLomo(cinta));
  if (cinta.foto) $("frente").replaceChildren(foto(cinta.foto));
  else $("frente").innerHTML = dibujarPortada(cinta.dibujo);
  $("cinta").innerHTML = dibujarCasete();

  $("nombre").textContent = cinta.titulo;
  $("detalle").textContent = cinta.detalle || "";
  $("nota").replaceChildren(
    ...[cinta.nota, ...(cinta.parrafos || [])].filter(Boolean).map((t) => crear("p", t)),
    ...(cinta.firma ? [crear("p", cinta.firma, "firma")] : []));
  $("fotos").replaceChildren(...(cinta.fotos || []).map(({ archivo, pie }) => {
    const figura = crear("figure");
    figura.append(foto(archivo, pie), ...(pie ? [crear("figcaption", pie)] : []));
    return figura;
  }));
  $("play").hidden = $("marco").hidden = !cinta.youtube;
}

/* ---------- Sacar y guardar ---------- */

let abierta = null;   // número de la cinta que está fuera
let moviendo = false;
let pedida;           // lo último que se tocó mientras algo se movía

const esperar = (ms) => new Promise((r) => setTimeout(r, sinMovimiento.matches ? 0 : ms));
const postura = (x, y, giro, escala) =>
  `translate(${x}px, ${y}px) perspective(1200px) rotateY(${giro}deg) scale3d(${escala}, ${escala}, ${escala})`;
const REPOSO = postura(0, 0, 16, 1);

// Postura de la caja para coincidir con su hueco, con la estantería arriba o bajada.
function posturaHueco(lomo, bajada, subir = 0) {
  const est = $("estanteria");
  const ahora = new DOMMatrix(getComputedStyle(est).transform).m42;
  const alto = lomo.offsetHeight;
  const asoma = parseFloat(getComputedStyle(est).getPropertyValue("--asoma"));
  const final = bajada ? est.offsetHeight - 14 - asoma : 0;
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
  const lomo = $("lomos").children[i];
  scrollTo(0, 0);
  rellenarFicha(C.cintas[i]);
  const bajada = cuerpo.contains("con-cinta");
  const vuelo = volar([
    { transform: posturaHueco(lomo, bajada), easing: "cubic-bezier(.3,0,.3,1)" },
    { transform: posturaHueco(lomo, bajada, 90), offset: 0.3, easing: "cubic-bezier(.3,.1,.2,1)" },
    { transform: REPOSO },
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
  caja.classList.add("abierta");
  cuerpo.add("leyendo");
  $("guardar").focus({ preventScroll: true });
}

async function guardar(quedaBajada) {
  const lomo = $("lomos").children[abierta];
  cuerpo.remove("leyendo");
  caja.classList.remove("abierta");
  await esperar(260);
  scrollTo(0, 0);
  cuerpo.add("volando");
  const vuelo = volar([
    { transform: REPOSO, easing: "cubic-bezier(.4,0,.4,1)" },
    { transform: posturaHueco(lomo, quedaBajada, 50), offset: 0.75, easing: "ease-in" },
    { transform: posturaHueco(lomo, quedaBajada) },
  ], 620);
  if (!quedaBajada) cuerpo.remove("con-cinta");
  await vuelo.finished;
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
}

// i = número de cinta, o null para dejar todo en la estantería.
async function elegir(i) {
  // La música se pide ya, dentro del toque: si no, el móvil puede bloquearla.
  sonar(i === null ? null : C.cintas[i].youtube);
  pedida = i;
  if (moviendo) return;
  moviendo = true;
  while (pedida !== abierta) {
    const destino = pedida;
    if (abierta !== null) await guardar(destino !== null);
    else await sacar(destino);
  }
  moviendo = false;
}

/* ---------- Música (YouTube) ---------- */

const codigoYoutube = (enlace) =>
  (enlace.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([\w-]{11})/) || [, enlace.trim()])[1];

let player = null;
let listo = false;
let cancion = null; // código de la que debe sonar

function sonar(enlace) {
  cancion = enlace ? codigoYoutube(enlace) : null;
  $("aviso").hidden = true;
  marcarSonando(false);
  if (!listo) return;
  if (cancion) player.loadVideoById(cancion);
  else player.stopVideo();
}

function marcarSonando(si) {
  cuerpo.toggle("sonando", si);
  $("play").setAttribute("aria-label", si ? "Pausar" : "Reproducir");
  $("icono").setAttribute("d", si ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M7 4v16l13-8z");
}

function avisar(texto) {
  if (!cancion) return;
  const enlace = crear("a", "Abrirla en YouTube");
  enlace.href = `https://www.youtube.com/watch?v=${cancion}`;
  enlace.target = "_blank";
  enlace.rel = "noopener";
  $("aviso").replaceChildren(`${texto} `, enlace);
  $("aviso").hidden = false;
}

window.onYouTubeIframeAPIReady = () => {
  const primera = C.cintas.find((c) => c.youtube);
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

// La cinta pasa de una bobina a la otra según avanza la canción.
setInterval(() => {
  if (!listo || !cuerpo.contains("sonando")) return;
  const avance = player.getCurrentTime() / (player.getDuration() || 1);
  caja.querySelector(".rollo-a")?.setAttribute("r", 70 - 34 * avance);
  caja.querySelector(".rollo-b")?.setAttribute("r", 36 + 34 * avance);
}, 1000);

/* ---------- Montaje ---------- */

document.title = C.titulo.replace(/\s+/g, " ");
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

$("guardar").onclick = $("frente").onclick = () => elegir(null);
addEventListener("keydown", (e) => { if (e.key === "Escape" && abierta !== null) elegir(null); });
$("play").onclick = () => {
  if (!listo) return;
  if (cuerpo.contains("sonando")) player.pauseVideo();
  else player.playVideo();
};

// Se carga al entrar para que la primera cinta suene nada más tocarla.
const api = crear("script");
api.src = "https://www.youtube.com/iframe_api";
api.onerror = () => { $("marco").remove(); };
document.head.append(api);
