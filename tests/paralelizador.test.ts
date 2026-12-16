import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { planejar, mediana, cargasLPT, formatarDuracao } from "../src/paralelizador.ts";
import { planoDemo, resumoTexto, SUITES_DEMO } from "../src/demo.ts";
import { graficoSVG } from "../src/grafico.ts";

test("mediana ímpar, par e vazia", () => {
  assert.equal(mediana([412, 438, 425, 601, 430]), 430);
  assert.equal(mediana([210, 226, 198, 214]), 212);
  assert.throws(() => mediana([]), /histórico vazio/);
});

test("LPT: 7,6,5,4,3 em 2 workers dá 14/11 (heurística, ótimo seria 13)", () => {
  assert.deepEqual(cargasLPT([7, 6, 5, 4, 3], 2).sort((a, b) => b - a), [14, 11]);
  // round-robin na mesma ordem daria 15/10 — o LPT ainda ganha
  const p = planejar([7, 6, 5, 4, 3].map((d, i) => ({ nome: `s${i}`, duracaoSeg: d })), 2);
  assert.equal(p.makespanSeg, 14);
  assert.equal(p.estrategias[1].makespanSeg, 15);
});

test("demo: números conferidos", () => {
  const p = planoDemo();
  assert.equal(p.suites.length, 12);
  assert.equal(p.totalSeg, 2497);
  assert.equal(p.makespanSeg, 633);
  assert.equal(p.limiteInferiorSeg, 624.25);
  assert.equal(p.speedup, 3.94);
  assert.equal(p.eficiencia, 0.986);
  assert.equal(p.desequilibrioPct, 3.8);
  assert.equal(p.estrategias[1].makespanSeg, 805); // round-robin
  assert.equal(p.workersRecomendados, 6);
  assert.deepEqual(p.raias.map((r) => r.cargaSeg), [628, 627, 609, 633]);
  assert.deepEqual(p.raias[3].trechos.map((t) => t.nome),
    ["integracao-estoque", "carga-fumaca", "snapshot-ui"]);
  // mediana do histórico aplicada (outlier 601 ignorado)
  assert.equal(p.suites[0].duracaoSeg, 430);
  assert.equal(p.suites[0].origem, "mediana do histórico");
});

test("todas as suítes alocadas uma vez, trechos contíguos por raia", () => {
  const p = planoDemo();
  const nomes = p.raias.flatMap((r) => r.trechos.map((t) => t.nome)).sort();
  assert.deepEqual(nomes, SUITES_DEMO.map((s) => s.nome).sort());
  for (const r of p.raias) {
    let cursor = 0;
    for (const t of r.trechos) {
      assert.equal(t.inicioSeg, cursor);
      cursor = t.fimSeg;
    }
    assert.equal(cursor, r.cargaSeg);
    assert.equal(r.ociosoSeg, p.makespanSeg - r.cargaSeg);
  }
});

test("exemplo/suites.json é idêntico à demo", () => {
  const dados = JSON.parse(readFileSync(new URL("../exemplo/suites.json", import.meta.url), "utf8"));
  assert.equal(dados.workers, 4);
  assert.deepEqual(dados.suites, JSON.parse(JSON.stringify(SUITES_DEMO)));
  assert.equal(planejar(dados.suites, dados.workers).makespanSeg, 633);
});

test("varredura: makespan não cresce com mais workers", () => {
  const p = planoDemo();
  assert.equal(p.varredura.length, 12);
  for (let i = 1; i < p.varredura.length; i++)
    assert.ok(p.varredura[i].makespanSeg <= p.varredura[i - 1].makespanSeg);
  assert.equal(p.varredura[0].makespanSeg, 2497);
  assert.equal(p.varredura[11].makespanSeg, 430); // teto = suíte mais longa
});

test("avisos: worker sobrando e suíte dominante", () => {
  const p = planejar([{ nome: "gigante", duracaoSeg: 900 }, { nome: "miuda", duracaoSeg: 10 }], 4);
  assert.equal(p.makespanSeg, 900);
  assert.ok(p.avisos.some((a) => a.includes("sem suíte")));
  assert.ok(p.avisos.some((a) => a.includes("manda no makespan")));
});

test("validações", () => {
  assert.throws(() => planejar([], 2), /ao menos uma suíte/);
  assert.throws(() => planejar([{ nome: "a", duracaoSeg: 1 }], 0), /workers/);
  assert.throws(() => planejar([{ nome: "a", duracaoSeg: 1 }], 65), /workers/);
  assert.throws(() => planejar([{ nome: "a" }], 1), /sem duracaoSeg/);
  assert.throws(() => planejar([{ nome: "a", duracaoSeg: -5 }], 1), /sem duracaoSeg/);
  assert.throws(() => planejar(
    [{ nome: "a", duracaoSeg: 1 }, { nome: "a", duracaoSeg: 2 }], 1), /duplicada/);
  assert.throws(() => planejar([{ nome: "a", historicoSeg: [10, 0] }], 1), /histórico inválido/);
});

test("formatarDuracao", () => {
  assert.equal(formatarDuracao(633), "10min33s");
  assert.equal(formatarDuracao(45), "45s");
  assert.equal(formatarDuracao(60), "1min00s");
});

test("demo e gráfico determinísticos", () => {
  assert.equal(resumoTexto(planoDemo()), resumoTexto(planoDemo()));
  assert.equal(graficoSVG(), graficoSVG());
  assert.match(graficoSVG(), /makespan 633s/);
  assert.match(resumoTexto(planoDemo()), /Speedup: 3\.94x/);
});
