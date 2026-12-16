import { planoDemo, SUITES_DEMO } from "./demo.ts";
import type { Plano } from "./paralelizador.ts";

const CORES = ["#f2c14e", "#4ea8f2", "#7dd87d", "#f27d9d", "#c39df2", "#f2994e",
  "#4ef2d8", "#f2e14e", "#9db8f2", "#a8f24e", "#f24e4e", "#4e7df2"];
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function raiasHTML(p: Plano): string {
  return p.raias.map((r, i) => {
    const trechos = r.trechos.map((t, j) => {
      const esq = (t.inicioSeg / p.makespanSeg) * 100;
      const larg = (t.duracaoSeg / p.makespanSeg) * 100;
      return `<span class="corredor" title="${esc(t.nome)} · ${t.inicioSeg}s→${t.fimSeg}s"
        style="left:${esq.toFixed(2)}%;width:calc(${larg.toFixed(2)}% - 3px);background:${CORES[(i * 3 + j) % CORES.length]}">${esc(t.nome)} <b>${t.duracaoSeg}s</b></span>`;
    }).join("");
    return `<div class="raia"><span class="numero">${r.worker}</span>
      <div class="pista">${trechos}<span class="chegada"></span></div>
      <span class="tempo-raia">${r.cargaSeg}s</span></div>`;
  }).join("");
}

// Pista de atletismo: tartan avermelhado, raias numeradas com linhas
// brancas, blocos de largada, linha de chegada quadriculada e cronômetro
// de placar. Cada worker é uma raia; cada suíte, um corredor em seu trecho.
export function paginaHTML(): string {
  const p = planoDemo();
  const mm = Math.floor(p.makespanSeg / 60);
  const ss = String(p.makespanSeg % 60).padStart(2, "0");
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>ARA 749 — Paralelizador de Testes</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#5e2a1c;color:#fff7ec;font-family:Verdana,Geneva,sans-serif}
.estadio{max-width:1080px;margin:0 auto;padding:24px 16px 44px}
.topo{display:flex;justify-content:space-between;align-items:flex-start;gap:18px;flex-wrap:wrap}
h1{margin:0;font-size:30px;letter-spacing:.5px}.sub{color:#f3cdbb;max-width:640px;line-height:1.5}
.cronometro{background:#1c1c22;border:4px solid #3a3a44;border-radius:10px;padding:8px 22px;text-align:center}
.cronometro .digitos{font-family:'Courier New',monospace;font-size:52px;font-weight:bold;color:#ffb000;letter-spacing:4px}
.cronometro .rotulo{font-size:11px;letter-spacing:3px;color:#9a9aa8;text-transform:uppercase}
.pista-geral{background:#8f3b26;border:3px solid #fff7ec;border-radius:6px;padding:14px 14px 8px;margin:20px 0;
 background-image:repeating-linear-gradient(0deg,transparent 0 63px,#00000014 63px 64px)}
.raia{display:flex;align-items:center;gap:10px;border-top:3px solid #fff7ec;padding:7px 0}
.raia:last-child{border-bottom:3px solid #fff7ec}
.numero{font-family:'Courier New',monospace;font-size:30px;font-weight:bold;width:38px;text-align:center}
.pista{position:relative;flex:1;height:46px}
.pista::before{content:"";position:absolute;left:-6px;top:8px;border:7px solid transparent;border-left:12px solid #d8d8e0}
.corredor{position:absolute;top:4px;height:38px;border-radius:19px;color:#26221c;font-size:12px;
 display:flex;align-items:center;gap:5px;padding:0 12px;white-space:nowrap;overflow:hidden;box-shadow:0 2px 0 #00000033}
.chegada{position:absolute;right:0;top:-7px;bottom:-7px;width:16px;
 background:repeating-conic-gradient(#1c1c22 0 25%,#fff7ec 0 50%) 0 0/16px 16px}
.tempo-raia{font-family:'Courier New',monospace;font-size:17px;width:64px;text-align:right}
.placar{display:flex;gap:12px;flex-wrap:wrap;margin:16px 0}
.cartao{background:#fff7ec;color:#4a2417;border-radius:6px;padding:10px 16px;min-width:150px}
.cartao b{display:block;font-size:24px;font-family:'Courier New',monospace}
.cartao span{font-size:12px;text-transform:uppercase;letter-spacing:1px}
.painel{background:#6e3320;border:1px solid #a85a40;border-radius:8px;padding:18px 22px;margin:18px 0}
textarea{width:100%;min-height:170px;background:#2b140d;color:#ffe9d6;border:1px solid #a85a40;
 font-family:'Courier New',monospace;font-size:13px;padding:10px;border-radius:4px}
input[type=number]{width:70px;padding:9px;font-size:16px;border-radius:4px;border:1px solid #a85a40}
button{background:#ffb000;color:#3a2400;border:0;padding:11px 22px;font-size:16px;font-weight:bold;
 border-radius:4px;cursor:pointer;letter-spacing:.5px}
pre{background:#2b140d;padding:14px;overflow-x:auto;border-radius:6px;font-size:13px;color:#ffe9d6}
footer{text-align:center;color:#f3cdbb;font-size:13px}
</style></head><body><div class="estadio">
<div class="topo"><div><h1>ARA 749 · Paralelizador de Testes</h1>
<p class="sub">Suas suítes na pista: cada worker é uma raia, cada suíte corre seu trecho
pela duração histórica, e o LPT equilibra as raias para todo mundo cruzar a chegada junto.</p></div>
<div class="cronometro"><div class="digitos" id="crono">${mm}:${ss}</div>
<div class="rotulo">makespan da demo</div></div></div>
<div class="pista-geral" id="pista">${raiasHTML(p)}</div>
<div class="placar" id="placar">
<div class="cartao"><b>${p.makespanSeg}s</b><span>makespan</span></div>
<div class="cartao"><b>${p.totalSeg}s</b><span>sequencial</span></div>
<div class="cartao"><b>${p.speedup}x</b><span>speedup</span></div>
<div class="cartao"><b>${Math.round(p.eficiencia * 100)}%</b><span>eficiência</span></div>
<div class="cartao"><b>${p.workersRecomendados}</b><span>workers recomendados</span></div>
</div>
<section class="painel"><h2>Monte sua largada</h2>
<p>JSON com as suítes (<code>nome</code> + <code>duracaoSeg</code> ou <code>historicoSeg</code>) e o nº de workers:</p>
<textarea id="suites">${esc(JSON.stringify(SUITES_DEMO, null, 1))}</textarea>
<p><label>Workers <input type="number" id="workers" value="4" min="1" max="64"></label>
<button id="btn">🏁 Disparar largada</button> <span id="erro"></span></p>
<pre id="saida">O plano por raia aparece aqui.</pre></section>
<footer>ARA 749 · porta 7490 · só 127.0.0.1 · nada sai da máquina</footer></div>
<script>
const CORES=${JSON.stringify(CORES)};
document.getElementById('btn').onclick=async()=>{
 const erro=document.getElementById('erro'); erro.textContent='';
 let suites; try{ suites=JSON.parse(document.getElementById('suites').value); }
 catch(e){ erro.textContent='JSON inválido: '+e.message; return; }
 const r=await fetch('/api/dividir',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({suites,workers:Number(document.getElementById('workers').value)})});
 const p=await r.json();
 if(!r.ok){ erro.textContent=p.erro||'erro'; return; }
 const mm=Math.floor(p.makespanSeg/60), ss=String(p.makespanSeg%60).padStart(2,'0');
 document.getElementById('crono').textContent=mm+':'+ss;
 document.getElementById('pista').innerHTML=p.raias.map((raia,i)=>
  '<div class="raia"><span class="numero">'+raia.worker+'</span><div class="pista">'+
  raia.trechos.map((t,j)=>'<span class="corredor" style="left:'+(t.inicioSeg/p.makespanSeg*100)+
   '%;width:calc('+(t.duracaoSeg/p.makespanSeg*100)+'% - 3px);background:'+CORES[(i*3+j)%CORES.length]+'">'+
   t.nome+' <b>'+t.duracaoSeg+'s</b></span>').join('')+
  '<span class="chegada"></span></div><span class="tempo-raia">'+raia.cargaSeg+'s</span></div>').join('');
 document.getElementById('saida').textContent=p.raias.map(raia=>
  'Raia '+raia.worker+' ('+raia.cargaSeg+'s): '+raia.trechos.map(t=>t.nome).join(' → ')).join('\\n')+
  '\\nMakespan '+p.makespanSeg+'s · speedup '+p.speedup+'x · eficiência '+Math.round(p.eficiencia*100)+
  '% · workers recomendados: '+p.workersRecomendados+
  (p.avisos.length?'\\n⚠ '+p.avisos.join('\\n⚠ '):'');
};
</script></body></html>`;
}
