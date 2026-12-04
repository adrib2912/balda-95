// Escapada a Granada: tragaperras, charla de los gatitos (si el vale trae "dialogo") y la ciudad en papel.
import * as THREE from "three";
import { crearEscena } from "./escena3d.js";
import { crearGatos } from "./gatos3d.js";
import { crearMaqueta } from "./maqueta3d.js";
import { crearTragaperras } from "./tragaperras3d.js";

const SUELO = -0.9;

export function crear(lienzo, { vale, decir }) {
  const s = crearEscena(lienzo, { encuadre: { ancho: 1.5, alto: 1.5, centro: 0.2 }, giro: -0.32, alPintar });
  s.ritmo = 0;
  const tragaperras = crearTragaperras(s, SUELO);
  const dialogo = vale.dialogo || [];
  const gatos = dialogo.length ? crearGatos(s) : null;
  let maqueta = null;

  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.16 }));
  suelo.position.y = SUELO - 0.01;
  suelo.receiveShadow = true;
  s.grupo.add(suelo);

  const avisar = (tipo, detail) => lienzo.dispatchEvent(new CustomEvent(tipo, { detail }));
  let fase = "maquina"; // maquina, premio, charla, telon, ciudad, noche, fin
  let t = 0; // segundos en esta fase
  const pasar = (f) => { fase = f; t = 0; };

  let linea = -1;
  let dicho = null;
  function siguienteFrase() {
    linea++;
    dicho = decir(dialogo[linea]);
    gatos.hablar(dialogo[linea], dicho);
  }
  const tirar = (conDedo) => tragaperras.tirar((n, premio) => {
    avisar("paso", n + 1);
    if (premio) pasar("premio");
  }, conDedo);
  s.agarrar = (rayo) => (fase === "maquina" ? tragaperras.agarrar(rayo, () => tirar(true)) : null);

  const telon = () => { pasar("telon"); avisar("ambiente", "telon"); };
  const FASES = {
    maquina() {},
    premio() { // cae el confeti y la máquina se va hacia abajo
      const sale = THREE.MathUtils.clamp((t - 2.6) / 0.6, 0, 1);
      tragaperras.maquina.position.y = SUELO - 5 * sale * sale;
      if (sale < 1) return;
      tragaperras.maquina.visible = false;
      if (!gatos) return telon();
      suelo.visible = false; // la isla flota: no hay suelo que recoja su sombra
      s.ponerGiro(0);
      gatos.entrar();
      pasar("charla");
    },
    charla() {
      if (linea < 0 && gatos.listos()) siguienteFrase();
      if (gatos.terminado()) telon();
    },
    telon() { // la ciudad se fabrica con el telón de papel echado
      if (t < 0.6) return;
      if (!maqueta) {
        avisar("ambiente", "telon maqueta");
        s.ponerGiro(0);
        s.grupo.visible = false;
        maqueta = crearMaqueta(s);
        s.filmar = maqueta.filmar;
      }
      maqueta.pintar(0);
      if (t < 1) return;
      avisar("ambiente", "maqueta");
      pasar("ciudad");
    },
    ciudad(dt) {
      const antes = maqueta.lista();
      maqueta.pintar(dt);
      if (!antes && maqueta.lista()) avisar("paso", 4);
    },
    noche(dt) {
      maqueta.pintar(dt);
      if (maqueta.horaNocturna() < 5.2) return;
      avisar("fin");
      pasar("fin");
    },
    fin(dt) { maqueta.pintar(dt); },
  };

  function alPintar(dt) {
    t += dt;
    if (!maqueta) {
      tragaperras.pintarPremio(dt);
      if (tragaperras.maquina.visible) tragaperras.alPintar(dt);
      gatos?.pintar(dt);
    }
    FASES[fase](dt);
  }

  return {
    activar: s.activar,
    // Ha elegido una respuesta en la última frase.
    responder() {
      if (!dicho || linea < dialogo.length - 1) return;
      dicho = decir(null);
      gatos.despedir();
    },
    tocar() {
      if (fase === "maquina" && !tragaperras.girando()) tirar(false);
      else if (fase === "charla") {
        if (dicho?.escribiendo) dicho.completar();
        else if (dicho && linea < dialogo.length - 1) siguienteFrase();
      } else if (fase === "ciudad" && maqueta.lista()) {
        pasar("noche");
        maqueta.anochecer();
        avisar("ambiente", "maqueta noche");
        avisar("paso", 5);
      }
      return false; // el vale sale con el aviso "fin"
    },
  };
}
