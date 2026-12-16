// Núcleo do ARA 749 — Paralelizador de Testes.
// Divide suítes entre workers pelo algoritmo LPT (Longest Processing Time):
// ordena da mais longa para a mais curta e entrega cada suíte ao worker
// menos carregado. É a heurística clássica de balanceamento (makespan no
// máximo 4/3 − 1/(3m) do ótimo) e usa a duração histórica de cada suíte.

export interface SuiteEntrada {
  nome: string;
  /** Duração histórica em segundos (ex.: mediana das últimas execuções). */
  duracaoSeg?: number;
  /** Alternativa: histórico de durações; usa-se a mediana. */
  historicoSeg?: number[];
  testes?: number;
}

export interface SuiteNormalizada {
  nome: string;
  duracaoSeg: number;
  testes: number;
  origem: "informada" | "mediana do histórico";
}

export interface Trecho {
  nome: string;
  inicioSeg: number;
  fimSeg: number;
  duracaoSeg: number;
  testes: number;
}

export interface Raia {
  worker: number;
  trechos: Trecho[];
  cargaSeg: number;
  ociosoSeg: number;
  testes: number;
}

export interface Estrategia {
  nome: string;
  makespanSeg: number;
}

export interface VarreduraItem {
  workers: number;
  makespanSeg: number;
  speedup: number;
  eficiencia: number;
}

export interface Plano {
  workers: number;
  suites: SuiteNormalizada[];
  raias: Raia[];
  totalSeg: number;
  makespanSeg: number;
  limiteInferiorSeg: number;
  speedup: number;
  eficiencia: number;
  desequilibrioPct: number;
  estrategias: Estrategia[];
  varredura: VarreduraItem[];
  workersRecomendados: number;
  avisos: string[];
}

const arred = (n: number, casas = 2): number => {
  const f = 10 ** casas;
  return Math.round(n * f) / f;
};

export function mediana(valores: number[]): number {
  if (valores.length === 0) throw new Error("histórico vazio");
  const ord = [...valores].sort((a, b) => a - b);
  const meio = Math.floor(ord.length / 2);
  return ord.length % 2 === 1 ? ord[meio] : (ord[meio - 1] + ord[meio]) / 2;
}

export function normalizar(entradas: SuiteEntrada[]): SuiteNormalizada[] {
  if (!Array.isArray(entradas) || entradas.length === 0)
    throw new Error("informe ao menos uma suíte");
  const vistos = new Set<string>();
  return entradas.map((e, i) => {
    const nome = String(e?.nome ?? "").trim();
    if (!nome) throw new Error(`suíte ${i + 1} sem nome`);
    if (vistos.has(nome)) throw new Error(`suíte duplicada: ${nome}`);
    vistos.add(nome);
    let duracao: number;
    let origem: SuiteNormalizada["origem"];
    if (Array.isArray(e.historicoSeg) && e.historicoSeg.length > 0) {
      for (const v of e.historicoSeg)
        if (!Number.isFinite(v) || v <= 0)
          throw new Error(`histórico inválido em ${nome}: ${v}`);
      duracao = mediana(e.historicoSeg);
      origem = "mediana do histórico";
    } else if (Number.isFinite(e.duracaoSeg) && (e.duracaoSeg as number) > 0) {
      duracao = e.duracaoSeg as number;
      origem = "informada";
    } else {
      throw new Error(`suíte ${nome} sem duracaoSeg positiva nem historicoSeg`);
    }
    const testes = Number.isFinite(e.testes) && (e.testes as number) >= 0
      ? Math.floor(e.testes as number) : 0;
    return { nome, duracaoSeg: arred(duracao), testes, origem };
  });
}

/** LPT puro: devolve as cargas (segundos) por worker. */
export function cargasLPT(duracoes: number[], workers: number): number[] {
  const cargas = new Array<number>(workers).fill(0);
  for (const d of [...duracoes].sort((a, b) => b - a)) {
    let menor = 0;
    for (let w = 1; w < workers; w++) if (cargas[w] < cargas[menor]) menor = w;
    cargas[menor] = arred(cargas[menor] + d);
  }
  return cargas;
}

function makespanRoundRobin(duracoes: number[], workers: number): number {
  const cargas = new Array<number>(workers).fill(0);
  duracoes.forEach((d, i) => { cargas[i % workers] = arred(cargas[i % workers] + d); });
  return Math.max(...cargas);
}

export function planejar(entradas: SuiteEntrada[], workers: number): Plano {
  if (!Number.isInteger(workers) || workers < 1 || workers > 64)
    throw new Error("workers deve ser um inteiro entre 1 e 64");
  const suites = normalizar(entradas);
  const total = arred(suites.reduce((s, x) => s + x.duracaoSeg, 0));
  const maior = Math.max(...suites.map((s) => s.duracaoSeg));

  // LPT com desempate determinístico: duração desc, depois nome asc.
  const ordenadas = [...suites].sort(
    (a, b) => b.duracaoSeg - a.duracaoSeg || a.nome.localeCompare(b.nome));
  const raias: Raia[] = Array.from({ length: workers }, (_, w) => ({
    worker: w + 1, trechos: [], cargaSeg: 0, ociosoSeg: 0, testes: 0,
  }));
  for (const s of ordenadas) {
    let alvo = raias[0];
    for (const r of raias) if (r.cargaSeg < alvo.cargaSeg) alvo = r;
    alvo.trechos.push({
      nome: s.nome,
      inicioSeg: arred(alvo.cargaSeg),
      fimSeg: arred(alvo.cargaSeg + s.duracaoSeg),
      duracaoSeg: s.duracaoSeg,
      testes: s.testes,
    });
    alvo.cargaSeg = arred(alvo.cargaSeg + s.duracaoSeg);
    alvo.testes += s.testes;
  }
  const makespan = Math.max(...raias.map((r) => r.cargaSeg));
  for (const r of raias) r.ociosoSeg = arred(makespan - r.cargaSeg);
  const limiteInferior = arred(Math.max(total / workers, maior));
  const menorCarga = Math.min(...raias.map((r) => r.cargaSeg));

  const duracoes = suites.map((s) => s.duracaoSeg);
  const estrategias: Estrategia[] = [
    { nome: "sequencial (1 worker)", makespanSeg: total },
    { nome: "round-robin na ordem dada", makespanSeg: arred(makespanRoundRobin(duracoes, workers)) },
    { nome: "LPT por duração histórica", makespanSeg: makespan },
  ];

  const teto = Math.min(16, suites.length);
  const varredura: VarreduraItem[] = [];
  for (let w = 1; w <= teto; w++) {
    const mk = Math.max(...cargasLPT(duracoes, w));
    varredura.push({
      workers: w, makespanSeg: mk,
      speedup: arred(total / mk), eficiencia: arred(total / mk / w, 3),
    });
  }
  // Recomendação: menor nº de workers a até 5% do melhor makespan da varredura.
  const melhor = Math.min(...varredura.map((v) => v.makespanSeg));
  const recomendado = varredura.find((v) => v.makespanSeg <= melhor * 1.05)?.workers ?? teto;

  const avisos: string[] = [];
  if (workers > suites.length)
    avisos.push(`${workers - suites.length} worker(s) ficam sem suíte: há só ${suites.length} suíte(s).`);
  if (maior > total / workers)
    avisos.push(`A suíte mais longa (${maior}s) manda no makespan: nenhum nº de workers desce abaixo dela — considere quebrá-la.`);
  if (makespan > limiteInferior * 1.15)
    avisos.push("Makespan mais de 15% acima do limite inferior: o gargalo é a granularidade das suítes, não o algoritmo.");

  return {
    workers, suites, raias,
    totalSeg: total, makespanSeg: makespan, limiteInferiorSeg: limiteInferior,
    speedup: arred(total / makespan),
    eficiencia: arred(total / makespan / workers, 3),
    desequilibrioPct: makespan === 0 ? 0 : arred(((makespan - menorCarga) / makespan) * 100, 1),
    estrategias, varredura, workersRecomendados: recomendado, avisos,
  };
}

export function formatarDuracao(seg: number): string {
  const m = Math.floor(seg / 60);
  const s = seg - m * 60;
  const ss = Number.isInteger(s) ? String(s).padStart(2, "0")
    : s.toFixed(1).padStart(4, "0");
  return m > 0 ? `${m}min${ss}s` : `${ss}s`;
}
