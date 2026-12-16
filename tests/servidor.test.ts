import { test } from "node:test";
import assert from "node:assert/strict";
import { criarServidor } from "../src/servidor.ts";

test("health, demo, dividir e página", async () => {
  const srv = criarServidor();
  await new Promise<void>((ok) => srv.listen(0, "127.0.0.1", ok));
  const porta = (srv.address() as { port: number }).port;
  try {
    const health = await (await fetch(`http://127.0.0.1:${porta}/api/health`)).json() as any;
    assert.equal(health.ok, true);
    assert.equal(health.agente, "ara749");
    assert.equal(health.porta, 7490);
    const demo = await (await fetch(`http://127.0.0.1:${porta}/api/demo`)).json() as any;
    assert.equal(demo.makespanSeg, 633);
    assert.equal(demo.raias.length, 4);
    const plano = await (await fetch(`http://127.0.0.1:${porta}/api/dividir`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        workers: 2,
        suites: [7, 6, 5, 4, 3].map((d, i) => ({ nome: `s${i}`, duracaoSeg: d })),
      }),
    })).json() as any;
    assert.equal(plano.makespanSeg, 14);
    const erro = await fetch(`http://127.0.0.1:${porta}/api/dividir`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ suites: [], workers: 2 }),
    });
    assert.equal(erro.status, 400);
    const pagina = await (await fetch(`http://127.0.0.1:${porta}/`)).text();
    assert.match(pagina, /Paralelizador de Testes/);
    assert.match(pagina, /cronometro/);
    assert.match(pagina, /e2e-checkout/);
  } finally {
    srv.close();
  }
});
