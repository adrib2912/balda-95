export const MUSICA_RAMO = 0.6;
export const NOTA_RAMO = 8.5;
export const CARTEL_RAMO = 12.2;
export const FIN_RAMO = 13.4;
export const ZARPAZOS = [[4.75, "naranja"], [10.8, "naranja"], [11.3, "negro"], [11.75, "naranja"], [11.95, "negro"]];

const paso = (t, a, b) => {
  const u = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

export function estadoRamo(t) {
  return {
    momento: t < 3.2 ? "llega" : t < 5.3 ? "acecho" : t < 5.9 ? "pillada" : t < 7.8 ? "regalo" : t < 9.6 ? "juntas" : "gatos",
    andar: paso(t, 0.5, 3.2),
    salta: paso(t, 4.0, 4.6),
    mira: paso(t, 5.3, 5.8),
    ensenar: paso(t, 5.9, 6.8),
    timida: paso(t, 6.6, 7.2) * (1 - paso(t, 8.8, 9.5)),
    levantar: paso(t, 7.0, 7.8),
    aceptar: paso(t, 7.8, 8.4),
    juntas: paso(t, 8.7, 9.5),
    despierta: paso(t, 8.8, 9.8),
    bajaPompa: paso(t, 9.8, 10.4),
    acercaChispa: paso(t, 9.7, 10.5),
    posan: paso(t, CARTEL_RAMO + 0.4, CARTEL_RAMO + 1.1),
  };
}
