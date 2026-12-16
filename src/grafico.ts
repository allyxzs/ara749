import { planoDemo } from "./demo.ts";

const CORES = ["#f2c14e", "#4ea8f2", "#7dd87d", "#f27d9d", "#c39df2", "#f2994e",
  "#4ef2d8", "#f2e14e", "#9db8f2", "#a8f24e", "#f24e4e", "#4e7df2"];
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

// Gráfico determinístico: a pista de atletismo da demo — uma raia por
// worker, cada trecho é uma suíte posicionada no tempo, linha de chegada
// no makespan.
export function graficoSVG(): string {
  const p = planoDemo();
  const L = 110, R = 880, largura = R - L;
  const alturaRaia = 52, topo = 96;
  const H = topo + p.raias.length * alturaRaia + 56;
  const x = (seg: number) => Math.round(L + (seg / p.makespanSeg) * largura);
  const partes = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="920" height="${H}" viewBox="0 0 920 ${H}">`,
    `<rect width="920" height="${H}" fill="#8f3b26"/>`,
    `<text x="24" y="36" font-family="monospace" font-size="20" fill="#fff7ec">ARA 749 — pista de shards (demo, ${p.workers} workers)</text>`,
    `<text x="24" y="60" font-family="monospace" font-size="13" fill="#f3cdbb">makespan ${p.makespanSeg}s · sequencial ${p.totalSeg}s · speedup ${p.speedup}x · LPT por duração histórica</text>`,
  ];
  // cronômetro
  partes.push(`<rect x="748" y="16" width="148" height="44" rx="6" fill="#1c1c22"/>`);
  partes.push(`<text x="822" y="46" text-anchor="middle" font-family="monospace" font-size="24" fill="#ffb000">${Math.floor(p.makespanSeg / 60)}:${String(p.makespanSeg % 60).padStart(2, "0")}</text>`);
  p.raias.forEach((r, i) => {
    const y = topo + i * alturaRaia;
    partes.push(`<rect x="0" y="${y}" width="920" height="${alturaRaia}" fill="${i % 2 ? "#96422c" : "#8f3b26"}"/>`);
    partes.push(`<line x1="0" y1="${y}" x2="920" y2="${y}" stroke="#fff7ec" stroke-width="3"/>`);
    partes.push(`<text x="52" y="${y + 34}" text-anchor="middle" font-family="monospace" font-size="26" fill="#fff7ec">${r.worker}</text>`);
    r.trechos.forEach((t, j) => {
      const cor = CORES[(i * 3 + j) % CORES.length];
      partes.push(`<rect x="${x(t.inicioSeg)}" y="${y + 9}" width="${Math.max(x(t.fimSeg) - x(t.inicioSeg) - 3, 4)}" height="34" rx="17" fill="${cor}"/>`);
      if (x(t.fimSeg) - x(t.inicioSeg) > 92)
        partes.push(`<text x="${x(t.inicioSeg) + 10}" y="${y + 30}" font-family="monospace" font-size="12" fill="#26221c">${esc(t.nome)} ${t.duracaoSeg}s</text>`);
    });
    partes.push(`<text x="${x(r.cargaSeg) + 8}" y="${y + 30}" font-family="monospace" font-size="13" fill="#fff7ec">${r.cargaSeg}s</text>`);
  });
  const yFim = topo + p.raias.length * alturaRaia;
  partes.push(`<line x1="0" y1="${yFim}" x2="920" y2="${yFim}" stroke="#fff7ec" stroke-width="3"/>`);
  // linha de chegada quadriculada no makespan
  for (let k = 0; k < 16; k++)
    for (let c = 0; c < 2; c++)
      partes.push(`<rect x="${R - 4 + c * 8}" y="${topo + k * ((yFim - topo) / 16)}" width="8" height="${(yFim - topo) / 16}" fill="${(k + c) % 2 ? "#1c1c22" : "#fff7ec"}"/>`);
  partes.push(`<text x="${L}" y="${yFim + 32}" font-family="monospace" font-size="13" fill="#f3cdbb">largada 0s</text>`);
  partes.push(`<text x="${R}" y="${yFim + 32}" text-anchor="end" font-family="monospace" font-size="13" fill="#fff7ec">chegada ${p.makespanSeg}s</text>`);
  partes.push("</svg>", "");
  return partes.join("\n");
}
