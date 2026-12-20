
const A6 = { ancho: 105, alto: 148 };
const PX = { ancho: 1240, alto: 1748 };

function acebo(c, x, y, tam, giro) {
  c.save();
  c.translate(x, y);
  c.rotate(giro);
  c.scale(tam, tam);
  for (const lado of [-1, 1]) {
    c.save();
    c.rotate(lado * 0.55);
    c.beginPath();
    c.moveTo(0, 0);
    for (let i = 1; i <= 4; i++) c.quadraticCurveTo(lado * (i % 2 ? 34 : 26), -i * 22 + 11, lado * (i % 2 ? 22 : 30), -i * 22);
    c.lineTo(0, -98);
    for (let i = 4; i >= 1; i--) c.quadraticCurveTo(lado * (i % 2 ? -6 : 2), -i * 22 + 11, 0, -(i - 1) * 22);
    c.closePath();
    c.fillStyle = lado < 0 ? "#2f7a4a" : "#24603a";
    c.fill();
    c.strokeStyle = "#1c4a2e";
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(0, -4);
    c.lineTo(lado * 6, -90);
    c.stroke();
    c.restore();
  }
  for (const [bx, by] of [[-10, 2], [11, 4], [0, 16]]) {
    c.beginPath();
    c.arc(bx, by, 11, 0, Math.PI * 2);
    c.fillStyle = "#c8202e";
    c.fill();
    c.beginPath();
    c.arc(bx - 3.5, by - 4, 3.5, 0, Math.PI * 2);
    c.fillStyle = "#ffffffaa";
    c.fill();
  }
  c.restore();
}

function copo(c, x, y, r, color) {
  c.save();
  c.translate(x, y);
  c.strokeStyle = color;
  c.lineWidth = Math.max(2, r / 7);
  c.lineCap = "round";
  for (let k = 0; k < 6; k++) {
    c.rotate(Math.PI / 3);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, -r);
    c.moveTo(0, -r * 0.55);
    c.lineTo(r * 0.22, -r * 0.75);
    c.moveTo(0, -r * 0.55);
    c.lineTo(-r * 0.22, -r * 0.75);
    c.stroke();
  }
  c.restore();
}

export async function componerPostal(foto, { titulo = "Feliz Navidad", pie = "" } = {}) {
  await Promise.all([document.fonts?.load('700 150px "Mountains of Christmas"'), document.fonts?.load('700 40px "Cabinet Grotesk"')].map((p) => p?.catch(() => {})));
  const lienzo = Object.assign(document.createElement("canvas"), { width: PX.ancho, height: PX.alto });
  const c = lienzo.getContext("2d");
  c.fillStyle = "#f7f1e3";
  c.fillRect(0, 0, PX.ancho, PX.alto);
  let semilla = 7;
  const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 2600; k++) {
    c.fillStyle = azar() < 0.5 ? "#ffffff40" : "#b9a27c22";
    c.fillRect(azar() * PX.ancho, azar() * PX.alto, 2 + azar() * 4, 2 + azar() * 4);
  }
  c.strokeStyle = "#b8323a";
  c.lineWidth = 18;
  c.strokeRect(40, 40, PX.ancho - 80, PX.alto - 80);
  c.strokeStyle = "#d9b45a";
  c.lineWidth = 4;
  c.strokeRect(62, 62, PX.ancho - 124, PX.alto - 124);
  const F = { x: 120, y: 120, ancho: PX.ancho - 240, alto: 1180 };
  c.save();
  c.shadowColor = "#0000003a";
  c.shadowBlur = 24;
  c.shadowOffsetY = 8;
  c.fillStyle = "#fff";
  c.fillRect(F.x - 22, F.y - 22, F.ancho + 44, F.alto + 44);
  c.restore();
  const util = foto.height * 0.86;
  const escala = Math.max(F.ancho / foto.width, F.alto / util);
  const [w, h] = [F.ancho / escala, F.alto / escala];
  c.drawImage(foto, (foto.width - w) / 2, (util - h) * 0.4, w, h, F.x, F.y, F.ancho, F.alto);
  acebo(c, F.x + 6, F.y + 10, 1.35, -0.75);
  acebo(c, F.x + F.ancho - 6, F.y + F.alto - 6, 1.35, 2.4);
  const yTitulo = F.y + F.alto + 210;
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.font = '700 150px "Mountains of Christmas", "Caveat", cursive';
  c.fillStyle = "#b8323a";
  c.fillText(titulo, PX.ancho / 2, yTitulo, PX.ancho - 220);
  if (pie) {
    c.font = '700 44px "Cabinet Grotesk", system-ui, sans-serif';
    c.fillStyle = "#2f6b57";
    c.fillText(pie.toUpperCase(), PX.ancho / 2, yTitulo + 92, PX.ancho - 300);
  }
  for (const [x, y, r] of [[150, yTitulo - 70, 26], [PX.ancho - 150, yTitulo - 90, 30], [230, yTitulo + 70, 18], [PX.ancho - 240, yTitulo + 60, 20]]) copo(c, x, y, r, "#9fb4d8");
  return lienzo;
}

export function pdfDePostal(lienzo) {
  const jpeg = Uint8Array.from(atob(lienzo.toDataURL("image/jpeg", 0.92).split(",")[1]), (ch) => ch.charCodeAt(0));
  const pt = (mm) => ((mm * 72) / 25.4).toFixed(2);
  const [W, H] = [pt(A6.ancho), pt(A6.alto)];
  const dibujo = `q ${W} 0 0 ${H} 0 0 cm /Foto Do Q`;
  const trozos = [];
  const marcas = [];
  let largo = 0;
  const poner = (x) => {
    const b = typeof x === "string" ? new TextEncoder().encode(x) : x;
    trozos.push(b);
    largo += b.length;
  };
  const objeto = (n, cuerpo) => { marcas[n] = largo; poner(`${n} 0 obj\n${cuerpo}\nendobj\n`); };
  poner("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  objeto(1, "<< /Type /Catalog /Pages 2 0 R >>");
  objeto(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  objeto(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Foto 4 0 R >> >> /Contents 5 0 R >>`);
  marcas[4] = largo;
  poner(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${lienzo.width} /Height ${lienzo.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);
  poner(jpeg);
  poner("\nendstream\nendobj\n");
  objeto(5, `<< /Length ${dibujo.length} >>\nstream\n${dibujo}\nendstream`);
  const xref = largo;
  poner(`xref\n0 6\n0000000000 65535 f \n${marcas.slice(1).map((m) => String(m).padStart(10, "0") + " 00000 n \n").join("")}`);
  poner(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(trozos, { type: "application/pdf" });
}
