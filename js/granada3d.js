import * as THREE from "three";
import { crearEscena } from "./escena3d.js?v=129fefa4ed";
import { crearAvalancha } from "./fruta3d.js?v=129fefa4ed";
import { crearGatos } from "./gatos3d.js?v=129fefa4ed";
import { crearMaqueta } from "./maqueta3d.js?v=129fefa4ed";
import { contraluz } from "./peluche.js?v=129fefa4ed";
import { crearTragaperras } from "./tragaperras3d.js?v=129fefa4ed";

const SUELO = -0.9;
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
  let fase = "maquina";
  let t = 0;
  const pasar = (f) => { fase = f; t = 0; };
  function plano(nombre) {
    const { giro, ...resto } = PLANOS[nombre];
    Object.assign(s.encuadre, resto);
    s.giroMeta = giro;
  }



  let charla = null;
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



  let cerca = false;
  let cita = null;
  const luego = (ms, hacer) => { cita = { hora: performance.now() + ms, hacer }; };
  function acercarse() {
    cerca = true;
    cita = null;
    plano("palanca");
    avisar("ambiente", "lluvia");
    tragaperras.enseñar(true);
    avisar("pista", true);
  }
  function tirar(conDedo) {
    cerca = false;
    tragaperras.enseñar(false);
    avisar("pista", false);
    luego(conDedo ? 380 : 500, () => plano("rodillos"));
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
    const mango = tragaperras.agarrar(rayo, altura, () => tirar(true), cerca ? Infinity : 0.45);
    if (mango && !cerca) acercarse();
    return mango;
  };



  let hotel = "";
  let hablado = false;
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
    suelo.visible = false;
    s.giroMeta = null;
    s.ponerGiro(0);
    gatos.entrar();
    pasar("charla");
  }
  const FASES = {
    maquina() {},
    premio(dt) {
      if (dt > 1) {
        avalancha.quitar();
        avisar("ambiente", "lluvia cielo");
        return irConLosGatos();
      }
      const { maquina } = tragaperras;
      const tiembla = Math.min(1, t * 2) * Math.max(0, 1 - t / 3.4);
      maquina.rotation.z = Math.sin(t * 47) * 0.012 * tiembla;
      maquina.position.x = Math.sin(t * 61) * 0.012 * tiembla;
      if (!avalancha.llena()) return;
      if (maquina.visible) avisar("ambiente", "lluvia cielo");
      maquina.visible = false;
      if (avalancha.segundos() < 3.9) return;
      avalancha.vaciar();
      irConLosGatos();
    },
    charla() {
      if (avalancha.segundos() >= 0 && avalancha.vacia()) {
        avalancha.quitar();
        avisar("ambiente", "lluvia cielo");
      }
      if (!charla && !despedida && gatos.listos()) conversar(vale.dialogo, gatos, () => { despedida = true; gatos.despedir(); });
      if (gatos.terminado()) telon();
    },
    telon() {
      if (t < 0.6) return;
      if (!maqueta) {
        avisar("ambiente", "telon maqueta");
        avalancha.quitar();
        s.giroMeta = null;
        s.ponerGiro(0);
        s.escena.remove(s.grupo);
        s.grupo.traverse((o) => o.geometry?.dispose());
        s.sinPintar = true;
        maqueta = crearMaqueta(s, vale.llave);
        s.filmar = maqueta.filmar;
        maqueta.pintar(0);
        preparadaEn = performance.now();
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
    noche(dt) {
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
        avisar("ambiente", "maqueta noche hotel");
        conversar(vale.habitacion, maqueta, () => {
          maqueta.callar();
          maqueta.brindar();
          avisar("paso", 7);
        });
      }
      if (hotel === "casa" && t > 0.65) {
        hotel = "dentro";
        avisar("salon");
        avisar("ambiente", "maqueta noche");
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
    activar: (si) => { if (!si) contraluz.value = 0; return s.activar(si); },
    calentar: s.calentar,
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
    responder() {
      if (charla && charla.i === charla.lineas.length - 1) callar();
    },
    tocar(conBoton) {
      if (charla) {
        if (musicaPedida) avisar("musica");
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
        avisar("musica");
        avisar("ambiente", "maqueta noche casa telon");
      }
      return false;
    },
  };
}
