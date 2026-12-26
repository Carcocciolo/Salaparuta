/* Mappa geografica interattiva di Salaparuta basata su OpenStreetMap. */
import {C} from './data.js';

const CENTRO=[37.7568,13.0096];
const POS={
 'Via Trieste':[37.75912,13.00940],
 'Via Torino':[37.76012,13.01270],
 'Via Lombardia':[37.7554,13.0091],
 'Via Sardegna':[37.7561,13.0067],
 'Via Calabria':[37.7538,13.0099],
 'Viale Ugo Foscolo':[37.7568,13.0108],
 'Viale Giovanni Verga':[37.7572,13.0113],
 'Viale Giosuè Carducci':[37.7563,13.0102],
 'Viale Regione Siciliana':[37.7580,13.0051],
 'Via Giovanni Pascoli':[37.7560,13.0115],
 'Via Dante Alighieri':[37.7549,13.0079],
 'Via Giacomo Leopardi':[37.7548,13.0101],
 'Via Giuseppe Mazzini':[37.7586,13.0078],
 'Via Giuseppe Garibaldi':[37.7585,13.0112],
 'Via Cavour':[37.7578,13.0126],
 'Via Antonio Gramsci':[37.7547,13.0118],
 'Via Piersanti Mattarella':[37.7540,13.0078],
 'Viale Aldo Moro':[37.7565,13.0128],
 'Largo Madonna del Piraino':[37.7595,13.0113],
 'Piazza Giovanni Paolo II':[37.7574,13.0064],
 'Piazza della Ricostruzione':[37.7556,13.0077],
 'Via Roma':[37.7591,13.0112]
};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

export function creaScena(contenitore,alClick){
  if(!window.L) throw new Error('Leaflet non è stato caricato');
  contenitore.innerHTML='<div id="mappa-geografica"></div><div class="mappa-intestazione"><b>Salaparuta</b><span>MAPPA GEOGRAFICA · OPENSTREETMAP</span></div><div class="mappa-legenda">● Proprietà <span>● Pedine</span></div><div id="dadi-mappa" aria-live="polite"></div>';
  const mapEl=contenitore.querySelector('#mappa-geografica');
  const map=L.map(mapEl,{zoomControl:false,preferCanvas:true,scrollWheelZoom:true}).setView(CENTRO,16);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{
    maxZoom:20,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'
  }).addTo(map);
  L.control.zoom({position:'bottomright'}).addTo(map);

  // Le vie hanno coordinate note; le caselle speciali sono collocate nelle immediate vicinanze
  // della casella stradale precedente, così l'intero percorso resta sul territorio del paese.
  let ultima=[...CENTRO];
  const posizioni=C.map((c,i)=>{
    if(c.t==='strada'&&POS[c.n]){ultima=[...POS[c.n]];return [...ultima];}
    const ang=i*2.399963229728653;
    return [ultima[0]+Math.sin(ang)*.00011,ultima[1]+Math.cos(ang)*.00013];
  });
  const bounds=L.latLngBounds(posizioni);
  map.fitBounds(bounds.pad(.18),{animate:false});

  const caselle=[],pedine=new Map(),colori=new Map();
  const iconaCasella=(c,i,owner)=>{
    const col=owner||'#ffffff';
    return L.divIcon({className:'casella-map-icon',html:`<div class="casella-pin ${c.t==='strada'?'strada':'speciale'}" style="--pin:${col}"><span>${i+1}</span></div>`,iconSize:[28,28],iconAnchor:[14,14]});
  };
  C.forEach((c,i)=>{
    const marker=L.marker(posizioni[i],{icon:iconaCasella(c,i),keyboard:true,zIndexOffset:100}).addTo(map);
    marker.bindTooltip(`${i+1}. ${c.n}`,{direction:'top',offset:[0,-10]});
    marker.on('click',()=>alClick(i));
    caselle.push(marker);
  });

  function pawnIcon(p){
    return L.divIcon({className:'pedina-map-icon',html:`<div class="pedina-map" style="--pawn:${p.color}"><span>${esc((p.name||'?').slice(0,1).toUpperCase())}</span></div>`,iconSize:[30,30],iconAnchor:[15,15]});
  }
  function aggiornaPedine(stato){
    const vivi=stato.players.filter(p=>!p.out&&stato.phase!=='order'&&stato.phase!=='lobby');
    for(const [id,m] of pedine) if(!vivi.some(p=>p.id===id)){map.removeLayer(m);pedine.delete(id);}
    vivi.forEach(p=>{
      let m=pedine.get(p.id);
      if(!m){m=L.marker(posizioni[p.pos],{icon:pawnIcon(p),zIndexOffset:1000,keyboard:false}).addTo(map);pedine.set(p.id,m);}
      m.setIcon(pawnIcon(p));
      m.setLatLng(posizioni[p.pos]);
      m.bindTooltip(p.name||'Giocatore',{direction:'top'});
    });
  }
  function evidenzia(props,players){
    Object.entries(props||{}).forEach(([key,pr])=>{
      const i=+key;if(!caselle[i])return;
      const col=players.find(p=>p.id===pr.owner)?.color||null;
      caselle[i].setIcon(iconaCasella(C[i],i,col));
      if(pr.owner){caselle[i].bindTooltip(`${C[i].n} · proprietà`,{direction:'top'});}
      else caselle[i].bindTooltip(`${i+1}. ${C[i].n}`,{direction:'top'});
    });
  }
  let velocita=1,turno=null,libera=false;
  const dadi=contenitore.querySelector('#dadi-mappa');
  function mostraDadi(d){
    if(!d||!d.length){dadi.classList.remove('visibili');dadi.innerHTML='';return;}
    dadi.innerHTML=d.map(n=>`<span>${esc(n)}</span>`).join('');
    dadi.classList.add('visibili');
  }
  function panoramica(){libera=false;map.fitBounds(bounds.pad(.18),{animate:true,duration:.6});}
  function suCasella(i){if(posizioni[i]){libera=false;map.flyTo(posizioni[i],17,{duration:.65});}}
  function sincronizza(stato){aggiornaPedine(stato);evidenzia(stato.props,stato.players);mostraDadi(stato.dice);}
  async function cammina(id,da,a,passo){
    const m=pedine.get(id);if(!m)return;
    const n=passo>0?(a-da+40)%40:(da-a+40)%40;
    for(let k=1;k<=n;k++){
      const i=(da+passo*k+40)%40;m.setLatLng(posizioni[i]);map.panTo(posizioni[i],{animate:true,duration:.18});
      await sleep(Math.max(65,190/velocita));
    }
    suCasella(a);
  }
  async function arresta(id){const m=pedine.get(id);if(m){m.setLatLng(posizioni[10]);map.flyTo(posizioni[10],17,{duration:.7});await sleep(700/velocita);}}
  function mostraSoldi(q){
    const el=contenitore.querySelector('.mappa-legenda');
    if(el) el.dataset.soldi=q?`In piazza: ${q} €`:'';
  }
  return {
    sincronizza,cammina,arresta,pausa:ms=>sleep(ms/velocita),panoramica,
    suDadi:()=>{dadi.classList.add('visibili');},
    suCasella,mostraSoldi,impostaModo:m=>{if(m==='auto')panoramica();else if(m==='alto'){map.fitBounds(bounds.pad(.18));}},
    lancia:async d=>{mostraDadi(d);await sleep(450);return d;},
    turno:id=>turno=id,velocita:v=>velocita=v,onLibera:f=>{map.on('dragstart',()=>{libera=true;f();});}
  };
}
