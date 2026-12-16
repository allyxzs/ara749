import { planejar, formatarDuracao, type Plano, type SuiteEntrada } from "./paralelizador.ts";

// Demo determinística (dados fictícios fixos): 12 suítes de um monorepo,
// durações históricas em segundos, 4 workers. Idêntico a exemplo/suites.json
// (conferido em teste).
export const SUITES_DEMO: SuiteEntrada[] = [
  { nome: "e2e-checkout", historicoSeg: [412, 438, 425, 601, 430], testes: 96 },
  { nome: "e2e-login", duracaoSeg: 188, testes: 54 },
  { nome: "integracao-pagamentos", historicoSeg: [355, 342, 368], testes: 141 },
  { nome: "integracao-estoque", duracaoSeg: 264, testes: 88 },
  { nome: "unidade-regras", duracaoSeg: 96, testes: 412 },
  { nome: "unidade-formatacao", duracaoSeg: 41, testes: 233 },
  { nome: "api-contratos", historicoSeg: [210, 226, 198, 214], testes: 167 },
  { nome: "api-relatorios", duracaoSeg: 301, testes: 73 },
  { nome: "migracoes-banco", duracaoSeg: 157, testes: 39 },
  { nome: "snapshot-ui", duracaoSeg: 129, testes: 318 },
  { nome: "acessibilidade", duracaoSeg: 84, testes: 112 },
  { nome: "carga-fumaca", duracaoSeg: 240, testes: 18 },
];
export const WORKERS_DEMO = 4;

export function planoDemo(): Plano {
  return planejar(SUITES_DEMO, WORKERS_DEMO);
}

export function resumoTexto(p: Plano): string {
  const linhas = [
    `Suítes: ${p.suites.length} · workers: ${p.workers} · total sequencial: ${formatarDuracao(p.totalSeg)} (${p.totalSeg}s)`,
    `Makespan (LPT): ${formatarDuracao(p.makespanSeg)} (${p.makespanSeg}s) · limite inferior: ${p.limiteInferiorSeg}s`,
    `Speedup: ${p.speedup}x · eficiência: ${Math.round(p.eficiencia * 100)}% · desequilíbrio entre raias: ${p.desequilibrioPct}%`,
    "",
  ];
  for (const r of p.raias) {
    linhas.push(`  Raia ${r.worker} — ${formatarDuracao(r.cargaSeg)} (${r.testes} testes, ${r.ociosoSeg}s de espera na chegada)`);
    for (const t of r.trechos)
      linhas.push(`    ${String(t.inicioSeg).padStart(6)}s → ${String(t.fimSeg).padStart(6)}s  ${t.nome} (${t.duracaoSeg}s)`);
  }
  linhas.push("", "Estratégias comparadas (makespan):");
  for (const e of p.estrategias)
    linhas.push(`  ${e.nome}: ${formatarDuracao(e.makespanSeg)} (${e.makespanSeg}s)`);
  linhas.push("", `Workers recomendados: ${p.workersRecomendados} (menor nº a até 5% do melhor makespan da varredura 1–${p.varredura.length})`);
  for (const a of p.avisos) linhas.push(`  ⚠ ${a}`);
  return linhas.join("\n") + "\n";
}
