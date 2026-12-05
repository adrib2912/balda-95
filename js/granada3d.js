// Escapada a Granada: tragaperras, avalancha de granadas, charla de los gatitos y la ciudad en papel.
import * as THREE from "three";
import { crearEscena } from "./escena3d.js";
import { crearAvalancha } from "./fruta3d.js";
import { crearGatos } from "./gatos3d.js";
import { crearMaqueta } from "./maqueta3d.js";
import { crearTragaperras } from "./tragaperras3d.js";

const SUELO = -0.9;
// Encuadres de la máquina: entera, la palanca de cerca, los rodillos girando y el premio (casi de frente).
const PLANOS = {
  entera: { giro: -0.32, ancho: 1.5, alto: 1.5, centro: 0.2, lado: 0, inclinacion: 0.42 },
  palanca: { giro: -0.2, ancho: 0.7, alto: 0.84, centro: 0.34, lado: 1.0, inclinacion: 0.24 },
  rodillos: { giro: -0.06, ancho: 1.06, alto: 0.78, centro: 0.28, lado: 0, inclinacion: 0.2 },
  premio: { giro: 0, ancho: 1.45, alto: 1.5, centro: 0.3, lado: 0, inclinacion: 0.12 },
};

export function crear(lienzo, { vale, decir }) {
  const { giro: giroInicial, ...encuadre } = PLANOS.entera;
  const s = crearEscena(lienzo, { encuadre, giro: giroInicial, alPintar });
  s.ritmo = 0;
  const tragaperras = crearTragaperras(s, SUELO);
  const avalancha = crearAvalancha(s);
  const gatos = vale.dialogo?.length ? crearGatos(s) : null;
  let maqueta = null;
  let preparada = false;
  let preparadaEn = 0;

  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.16 }));
  suelo.position.y = SUELO - 0.01;
  suelo.receiveShadow = true;
  s.grupo.add(suelo);

  const avisar = (tipo, detail) => lienzo.dispatchEvent(new CustomEvent(tipo, { detail }));
  let fase = "maquina"; // maquina, premio, charla, telon, ciudad, tarde, noche, fin
  let t = 0; // segundos en esta fase
  const pasar = (f) => { fase = f; t = 0; };
  function plano(nombre) {
    const { giro, ...resto } = PLANOS[nombre];
    Object.assign(s.encuadre, resto);
    s.giroMeta = giro;
  }

  /* ---------- Conversaciones: una lista de frases, y qué pasa al acabar ---------- */

  let charla = null; // { lineas, i, dicho, quien, alAcabar }
  let musicaPedida = false;
  function conversar(lineas, quien, alAcabar) {
    if (!lineas?.length) return alAcabar();
    charla = { lineas, i: -1, dicho: null, quien, alAcabar };
    seguir();
  }
  function seguir() {
    const linea = charla.lineas[++charla.i];
    if (linea.gesto === "musica" && !musicaPedida) {
      musicaPedida = true;
      avisar("musica");
    }
    charla.dicho = decir(linea);
    charla.quien.hablar(linea, charla.dicho);
  }
  function callar() {
    const { alAcabar } = charla;
    charla = null;
    decir(null);
    alAcabar();
  }

  /* ---------- Palanca ---------- */

  let cerca = false;
  // La cámara va sola: un momento la máquina entera y a la palanca; tras cada tirada, lo que ha salido y otra vez a la palanca.
  let cita = null; // { hora, hacer }
  const luego = (ms, hacer) => { cita = { hora: performance.now() + ms, hacer }; };
  function acercarse() {
    cerca = true;
    cita = null;
    plano("palanca");
    avisar("ambiente", "lluvia"); // el lienzo llega hasta abajo del todo
    tragaperras.enseñar(true);
    avisar("pista", true);
  }
  function tirar(conDedo) {
    cerca = false;
    tragaperras.enseñar(false);
    avisar("pista", false);
    luego(conDedo ? 380 : 500, () => plano("rodillos")); // que se vea el tope de la palanca
    tragaperras.tirar((n, premio) => {
      avisar("paso", n + 1);
      if (!premio) return luego(1500, acercarse);
      plano("premio");
      avalancha.empezar(new THREE.Vector3(0, SUELO + 0.4, 0.75));
      navigator.vibrate?.([60, 50, 60, 50, 220]);
      pasar("premio");
    }, conDedo);
  }
  const altura = (punto) => (0.5 - punto.project(s.camara).y / 2) * (s.camara.userData.deMas ?? 1);
  s.agarrar = (rayo) => {
    if (fase !== "maquina") return null;
    const mango = tragaperras.agarrar(rayo, altura, () => tirar(true), cerca ? Infinity : 0.45); // de cerca vale arrastrar por cualquier sitio
    if (mango && !cerca) acercarse();
    return mango;
  };

  /* ---------- Fases ---------- */

  let hotel = ""; // "", llave (colgando), yendo, dentro, casa (se vuelve al salón)
  let hablado = false; // lo que se dicen mientras anochece
  let oscuro = false;
  let empezado = false;
  let despedida = false;
  function prepararCiudad() {
    if (preparada) return;
    preparada = true;
    s.precalentar();
    maqueta.hornear();
    s.sinPintar = false;
    preparadaEn = performance.now();
  }
  const telon = () => { pasar("telon"); avisar("ambiente", "telon"); };
  function irConLosGatos() {
    tragaperras.maquina.visible = false;
    if (!gatos) return telon();
    suelo.visible = false; // la isla flota: no hay suelo que recoja su sombra
    s.giroMeta = null;
    s.ponerGiro(0);
    gatos.entrar();
    pasar("charla");
  }
  const FASES = {
    maquina() {},
    premio(dt) { // la máquina tiembla, escupe granadas y la pantalla se llena hasta taparla
      if (dt > 1) { // "reducir movimiento"
        avalancha.quitar();
        avisar("ambiente", "cielo");
        return irConLosGatos();
      }
      const { maquina } = tragaperras;
      const tiembla = Math.min(1, t * 2) * Math.max(0, 1 - t / 4.5);
      maquina.rotation.z = Math.sin(t * 47) * 0.012 * tiembla;
      maquina.position.x = Math.sin(t * 61) * 0.012 * tiembla;
      if (!avalancha.llena()) return;
      if (maquina.visible) avisar("ambiente", "lluvia cielo");
      maquina.visible = false;
      if (avalancha.segundos() < 5.4) return;
      avalancha.vaciar();
      irConLosGatos();
    },
    charla() {
      if (avalancha.segundos() >= 0 && avalancha.vacia()) {
        avalancha.quitar();
        avisar("ambiente", "cielo");
      }
      if (!charla && !despedida && gatos.listos()) conversar(vale.dialogo, gatos, () => { despedida = true; gatos.despedir(); });
      if (gatos.terminado()) telon();
    },
    telon() { // la ciudad se fabrica con el telón de papel echado
      if (t < 0.6) return;
      if (!maqueta) {
        avisar("ambiente", "telon maqueta");
        avalancha.quitar();
        s.giroMeta = null;
        s.ponerGiro(0);
        // La máquina y los gatos de antes ya no hacen falta: fuera de la escena y de la memoria.
        s.escena.remove(s.grupo);
        s.grupo.traverse((o) => o.geometry?.dispose());
        s.sinPintar = true;
        maqueta = crearMaqueta(s, vale.llave);
        s.filmar = maqueta.filmar;
        maqueta.pintar(0);
        preparadaEn = performance.now();
        // Todo se carga detrás del telón, antes del vuelo.
        s.renderer.compileAsync(s.escena, s.camara).catch(() => {}).then(prepararCiudad);
      }
      const espera = performance.now() - preparadaEn;
      if (!preparada && espera > 1500) prepararCiudad();
      if (!preparada || espera < 250) return;
      avisar("ambiente", "maqueta");
      pasar("ciudad");
    },
    ciudad(dt) {
      maqueta.pintar(dt);
      if (!maqueta.lista()) return;
      pasar("tarde");
      maqueta.dejarSitio(lienzo.clientHeight < 600 ? 0.85 : 0.62);
      conversar(vale.ciudad, maqueta, () => {
        maqueta.callar();
        maqueta.dejarSitio(0.25);
        avisar("paso", 4);
      });
    },
    tarde(dt) { maqueta.pintar(dt); },
    noche(dt) { // el sol se pone y se va haciendo de noche mientras hablan
      maqueta.pintar(dt);
      if (!hablado && t > 2.4) {
        hablado = true;
        maqueta.dejarSitio(lienzo.clientHeight < 600 ? 0.85 : 0.62);
        conversar(vale.noche, maqueta, () => {
          maqueta.callar();
          maqueta.deprisa();
        });
      }
      if (!oscuro && maqueta.horaNocturna() > 2) {
        oscuro = true;
        avisar("ambiente", "maqueta noche");
      }
      if (!hablado || charla || maqueta.horaNocturna() < 5) return;
      pasar("fin");
      avisar("fin");
    },
    fin(dt) {
      maqueta.pintar(dt);
      if (hotel === "yendo" && maqueta.enElHotel()) {
        hotel = "dentro";
        avisar("viaje", false);
        conversar(vale.habitacion, maqueta, () => {
          maqueta.callar();
          maqueta.brindar();
          avisar("paso", 7);
        });
      }
      if (hotel === "casa" && t > 0.65) {
        hotel = "dentro";
        avisar("salon");
        avisar("ambiente", "maqueta noche"); // por si se vuelve a abrir el vale
      }
    },
  };

  function alPintar(dt) {
    t += dt;
    if (!empezado) {
      empezado = true;
      luego(1100, acercarse);
    }
    if (cita && performance.now() > cita.hora) {
      const { hacer } = cita;
      cita = null;
      hacer();
    }
    if (!maqueta) {
      tragaperras.pintarPremio(dt);
      if (tragaperras.maquina.visible) tragaperras.alPintar(dt);
      avalancha.pintar(dt);
      gatos?.pintar(dt);
    }
    FASES[fase](dt);
  }

  return {
    activar: s.activar,
    calentar: s.calentar,
    // Se ha bajado la nota: la primera vez cae la llave del hotel.
    bajarNota() {
      if (!vale.llave || fase !== "fin") return false;
      if (!hotel) {
        hotel = "llave";
        maqueta.dejarSitio(0.25);
        maqueta.soltarLlave();
        avisar("paso", 6);
      }
      return true;
    },
    // Ha elegido una respuesta en la última frase.
    responder() {
      if (charla && charla.i === charla.lineas.length - 1) callar();
    },
    // conBoton: ha sido el botón y no un toque en la escena. De cerca, la palanca se arrastra; el botón la baja solo.
    tocar(conBoton) {
      if (charla) {
        if (musicaPedida) avisar("musica"); // si el móvil no la dejó arrancar sola, con este toque sí
        const { dicho, i, lineas } = charla;
        if (dicho.escribiendo) dicho.completar();
        else {
          if (i < lineas.length - 1) seguir();
          else if (!lineas[i].opciones) callar();
        }
      } else if (fase === "maquina" && !tragaperras.girando()) {
        if (!cerca) acercarse();
        else if (conBoton) tirar(false);
      } else if (fase === "tarde") {
        // «Otra noche en Granada» empieza con el anochecer, dentro de este toque para que el móvil la deje sonar.
        if (!musicaPedida) { musicaPedida = true; avisar("musica"); }
        pasar("noche");
        maqueta.anochecer();
        avisar("paso", 5);
      } else if (hotel === "llave") {
        hotel = "yendo";
        s.ponerGiro(0);
        maqueta.irAlHotel();
        avisar("viaje", true);
      } else if (hotel === "dentro" && conBoton) {
        hotel = "casa";
        t = 0;
        avisar("musica"); // dentro del toque, o el móvil no la deja sonar
        avisar("ambiente", "maqueta noche casa telon");
      }
      return false; // lo del final sale con el aviso "fin"
    },
  };
}
