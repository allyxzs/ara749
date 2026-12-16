# ARA 749 — Paralelizador de Testes 🏁

![demo](assets/demo.gif)

<img src="assets/logo.svg" width="110" align="right" alt="logo ARA 749">

**Suas suítes na pista: todo mundo cruza a linha de chegada junto.**

Dividir testes "um pra cada worker, na ordem" (round-robin) deixa um worker
correndo sozinho por minutos enquanto os outros já estão no vestiário. O
ARA 749 usa a **duração histórica** de cada suíte e o algoritmo **LPT**
(*Longest Processing Time* — a suíte mais longa larga primeiro, sempre na
raia menos carregada) para equilibrar os shards e derrubar o **makespan**,
o tempo até o último worker terminar. Tudo local e privado: nada sai da
sua máquina.

![print da pista](assets/print.png)

## O que ele faz

- **Balanceamento LPT** por duração histórica — informe `duracaoSeg` ou um
  `historicoSeg` (ele usa a **mediana**, então um run azarado de 601s não
  distorce o plano de uma suíte que normalmente leva 430s).
- **Plano por raia (worker)**: ordem das suítes, início/fim de cada trecho,
  carga total, testes por raia e tempo de espera na linha de chegada.
- **Métricas honestas**: makespan, limite inferior teórico
  (`max(total/workers, suíte mais longa)`), speedup, eficiência e
  desequilíbrio entre raias.
- **Comparação de estratégias**: sequencial × round-robin × LPT, lado a lado.
- **Varredura de workers** (1 até 16) com recomendação do menor nº que fica
  a até 5% do melhor makespan — para não pagar runner à toa.
- **Avisos úteis**: worker sobrando sem suíte, suíte gigante que manda no
  makespan (nenhum nº de workers desce abaixo dela — quebre-a) e granularidade
  limitando o ganho.

## Exemplo conferido (demo)

12 suítes fictícias de um monorepo, 4 workers — saída real de `./bin/ara749 demo`:

```text
Suítes: 12 · workers: 4 · total sequencial: 41min37s (2497s)
Makespan (LPT): 10min33s (633s) · limite inferior: 624.25s
Speedup: 3.94x · eficiência: 99% · desequilíbrio entre raias: 3.8%

  Raia 1 — 10min28s (368 testes, 5s de espera na chegada)
         0s →    430s  e2e-checkout (430s)
       430s →    587s  migracoes-banco (157s)
       587s →    628s  unidade-formatacao (41s)
  Raia 2 — 10min27s (307 testes, 6s de espera na chegada)
         0s →    355s  integracao-pagamentos (355s)
       543s →    627s  acessibilidade (84s)
  Raia 3 — 10min09s (652 testes, 24s de espera na chegada)
         0s →    301s  api-relatorios (301s)
       513s →    609s  unidade-regras (96s)
  Raia 4 — 10min33s (424 testes, 0s de espera na chegada)
         0s →    264s  integracao-estoque (264s)
       504s →    633s  snapshot-ui (129s)

Estratégias comparadas (makespan):
  sequencial (1 worker): 41min37s (2497s)
  round-robin na ordem dada: 13min25s (805s)
  LPT por duração histórica: 10min33s (633s)

Workers recomendados: 6 (menor nº a até 5% do melhor makespan da varredura 1–12)
```

Ou seja: contra o round-robin ingênuo, são **172s a menos por execução**
(805s → 633s) sem contratar nenhum worker extra — e o makespan fica a
1,4% do limite inferior teórico.

![gráfico da pista](assets/grafico.svg)

## Como rodar

Requer Node.js 22.18+ (type stripping nativo). Zero dependências.

```bash
./bin/ara749 demo                                  # plano do exemplo
./bin/ara749 dividir exemplo/suites.json           # seu arquivo, workers do JSON
./bin/ara749 dividir suites.json --workers 8       # força 8 workers
./bin/ara749 grafico > pista.svg                   # SVG da pista da demo
./bin/ara749 serve                                 # http://127.0.0.1:7490
make test                                          # suíte de testes
make check                                         # testes + gráfico + demo
```

Formato do arquivo (lista pura também vale):

```json
{"workers": 4, "suites": [
  {"nome": "e2e-checkout", "historicoSeg": [412, 438, 425, 601, 430], "testes": 96},
  {"nome": "unidade-regras", "duracaoSeg": 96, "testes": 412}
]}
```

## Interface web

`./bin/ara749 serve` abre a **pista de atletismo** em
`http://127.0.0.1:7490`: tartan avermelhado, raias numeradas com linhas
brancas, blocos de largada, linha de chegada quadriculada e o cronômetro de
placar marcando o makespan. Cole seu JSON, escolha os workers e dispare a
largada — as raias se redesenham com o novo plano.

## API JSON (só localhost)

| Rota | Descrição |
|---|---|
| `GET /api/health` | `{"ok":true,"agente":"ara749","porta":7490}` |
| `GET /api/demo` | plano completo da demo |
| `POST /api/dividir` | `{"suites":[...],"workers":4}` → plano (raias, métricas, varredura, avisos) |

## Testes

```bash
node --test tests/*.test.ts
```

11 testes cobrindo mediana/LPT, os números conferidos da demo, contiguidade
dos trechos por raia, varredura monotônica, avisos, validações, determinismo
do gráfico e o servidor (health/demo/POST/página).

## Privacidade

Servidor apenas em `127.0.0.1:7490`, sem rede externa, sem CDN, sem
telemetria, sem dependências. Os nomes e durações das suas suítes nunca
saem da máquina.

## Licença

MIT — Copyright (c) 2026 allyxzs
