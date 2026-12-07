// Tiempos de la escena de las flores, en segundos. Solo movimiento: los textos siguen en contenido.js.
// Una tarde cualquiera: María ve la tele, Adri llega de puntillas con el ramo a la espalda,
// Chispa la delata de un zarpazo, se lo da, juntan las frentes y los gatos van a por las flores.
// La canción empieza en cuanto Adri asoma con el ramo escondido (lo pidió Adri); la nota sale luego, con las frentes juntas.
export const MUSICA_RAMO = 0.6;
export const NOTA_RAMO = 8.5;
export const CARTEL_RAMO = 12.2;
export const FIN_RAMO = 13.4;
// Cuándo empieza cada zarpazo (el golpe llega medio segundo después).
export const ZARPAZOS = [[4.75, "naranja"], [10.8, "naranja"], [11.3, "negro"], [11.75, "naranja"], [11.95, "negro"]];

const paso = (t, a, b) => {
  const u = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

export function estadoRamo(t) {
  return {
    momento: t < 3.2 ? "llega" : t < 5.3 ? "acecho" : t < 5.9 ? "pillada" : t < 7.8 ? "regalo" : t < 9.6 ? "juntas" : "gatos",
    andar: paso(t, 0.5, 3.2), // Adri, de puntillas
    salta: paso(t, 4.0, 4.6), // Chispa baja del sofá
    mira: paso(t, 5.3, 5.8), // María se gira al oír el zarpazo
    ensenar: paso(t, 5.9, 6.8), // el ramo pasa de la espalda a las manos
    timida: paso(t, 6.6, 7.2) * (1 - paso(t, 8.8, 9.5)),
    levantar: paso(t, 7.0, 7.8),
    aceptar: paso(t, 7.8, 8.4),
    juntas: paso(t, 8.7, 9.5), // frente con frente
    despierta: paso(t, 8.8, 9.8), // Pompa
    bajaPompa: paso(t, 9.8, 10.4),
    acercaChispa: paso(t, 9.7, 10.5),
    posan: paso(t, CARTEL_RAMO + 0.4, CARTEL_RAMO + 1.1), // los gatos miran a cámara
  };
}
