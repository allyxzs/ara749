import { readFileSync } from "node:fs";
import { planejar, type SuiteEntrada } from "./paralelizador.ts";
import { planoDemo, resumoTexto } from "./demo.ts";
import { graficoSVG } from "./grafico.ts";
import { servir, PORTA } from "./servidor.ts";

export const VERSAO = "1.0.0";

const USO = `ARA 749 — Paralelizador de Testes (pista de atletismo)
Suítes divididas em paralelo inteligente pelo LPT. Nada sai da máquina.

Uso:
  ara749 demo                          plano determinístico do exemplo (12 suítes, 4 workers)
  ara749 dividir <suites.json> [--workers N]
                                       arquivo: lista de suítes ou {"suites":[...],"workers":N}
                                       cada suíte: {"nome":"e2e","duracaoSeg":120}
                                       ou {"nome":"e2e","historicoSeg":[110,125,118]}
  ara749 grafico                       SVG da pista da demo (stdout)
  ara749 serve                         interface web em http://127.0.0.1:${PORTA}
  ara749 --version | --help
`;

const [comando, ...resto] = process.argv.slice(2);
try {
  switch (comando) {
    case undefined:
    case "--help":
    case "-h":
      process.stdout.write(USO);
      break;
    case "--version":
    case "-v":
      console.log("ara749", VERSAO);
      break;
    case "demo":
      process.stdout.write(resumoTexto(planoDemo()));
      break;
    case "grafico":
      process.stdout.write(graficoSVG());
      break;
    case "serve":
      servir();
      break;
    case "dividir": {
      const arquivo = resto.find((a) => !a.startsWith("--"));
      if (!arquivo) { console.error("informe o arquivo JSON de suítes"); process.exit(1); }
      const dados = JSON.parse(readFileSync(arquivo, "utf8")) as
        SuiteEntrada[] | { suites: SuiteEntrada[]; workers?: number };
      const suites = Array.isArray(dados) ? dados : dados.suites;
      const idx = resto.indexOf("--workers");
      const workers = idx >= 0 ? Number(resto[idx + 1])
        : (!Array.isArray(dados) && dados.workers) || 4;
      process.stdout.write(resumoTexto(planejar(suites, workers)));
      break;
    }
    default:
      console.error("comando desconhecido:", comando);
      process.stdout.write(USO);
      process.exit(1);
  }
} catch (e) {
  console.error("erro:", e instanceof Error ? e.message : e);
  process.exit(1);
}
