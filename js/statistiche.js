/* Patrimonio, riepilogo di fine partita e grafico. */
import {C,COSTO_CASA} from './data.js?v=11';

export function patrimonio(s,id){
  const p=s.players.find(x=>x.id===id);if(!p||p.out) return 0;
  return Object.entries(s.props).reduce((a,[i,pr])=>pr.owner!==id?a:
    a+(pr.mort?C[i].p/2:C[i].p)+pr.houses*(COSTO_CASA[C[i].g]||0),p.money);
}
export function registro(s){
  return s.stat||(s.stat={giri:{},affitti:{},vie:{},storia:[],turni:0});
}
export function fotografa(s){
  const st=registro(s);
  st.storia.push(Object.fromEntries(s.players.map(p=>[p.id,Math.round(patrimonio(s,p.id))])));
  if(st.storia.length>160) st.storia=st.storia.filter((_,k)=>k%2===0||k===st.storia.length-1);
}
export function riepilogo(s,esc){
  const st=registro(s),dati=[...st.storia,Object.fromEntries(s.players.map(p=>[p.id,patrimonio(s,p.id)]))];
  const max=Math.max(1,...dati.flatMap(d=>Object.values(d))),W=380,H=170;
  const linee=s.players.map(p=>`<polyline fill="none" stroke="${p.color}" stroke-width="2.5" stroke-linejoin="round" points="${
    dati.map((d,k)=>`${(k/Math.max(1,dati.length-1)*W).toFixed(1)},${(H-(d[p.id]||0)/max*(H-12)).toFixed(1)}`).join(' ')}"/>`).join('');
  const righe=s.players.map(p=>`<tr><td><span class="pallino" style="background:${p.color}"></span>${esc(p.name)}</td><td>${st.giri[p.id]||0}</td><td>${st.affitti[p.id]||0} €</td><td>${Math.round(patrimonio(s,p.id))} €</td></tr>`).join('');
  const top=Object.entries(st.vie).sort((a,b)=>b[1]-a[1])[0];
  return `<h2>La partita in numeri</h2>
  <p class="nota">Patrimonio nel tempo (massimo ${Math.round(max)} €)</p>
  <svg class="grafico" viewBox="0 -4 ${W} ${H+8}" role="img" aria-label="Andamento del patrimonio">
    <line x1="0" y1="${H}" x2="${W}" y2="${H}" stroke="#8884"/><line x1="0" y1="${H/2+6}" x2="${W}" y2="${H/2+6}" stroke="#8883" stroke-dasharray="4"/>${linee}</svg>
  <table class="stat"><tr><th>Giocatore</th><th>Giri</th><th>Affitti</th><th>Patrimonio</th></tr>${righe}</table>
  <p>${top?`Proprietà più redditizia: <b>${esc(C[top[0]].n)}</b> (${top[1]} €)`:'Nessun affitto incassato.'}</p>`;
}
