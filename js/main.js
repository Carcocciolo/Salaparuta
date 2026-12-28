/* Menu, interfaccia di gioco e collegamento fra regole, scena 3D, rete e bot. */
import {PEDINE,NOMI_PEDINE,SEGRETO,NOMI_BOT,C,GRUPPI,COSTO_CASA,PERSI_IN_PIAZZA} from './data.js?v=13';
import {nuovaPartita,aggiungi,azione,vivi,byId,diTurno,inDebito,puoCostruire,puoDemolire,senzaCase,edifici} from './engine.js?v=13';
import {mossaBot} from './bot.js?v=13';
import {creaScena} from './scene.js?v=13';
import {miniature} from './pawns.js?v=13';
import {ospita,entra,codiceNuovo} from './net.js?v=13';
import {suoni,eMuto,cambiaMuto} from './audio.js?v=13';
import {patrimonio,riepilogo} from './statistiche.js?v=13';

const $=q=>document.querySelector(q);
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const leggi=(st,k)=>{try{return JSON.parse(window[st].getItem(k))}catch(e){return null}};
const salva=(st,k,v)=>{try{window[st].setItem(k,JSON.stringify(v))}catch(e){}};
const togli=(st,k)=>{try{window[st].removeItem(k)}catch(e){}};

let mioId=leggi('sessionStorage','sp2-id');
if(!mioId){mioId=Math.random().toString(36).slice(2,11);salva('sessionStorage','sp2-id',mioId);}
let stato=null,modo=null,server=null,client=null,scena=null;
let visto=null,occupato=false,inAttesa=false,timerBot=null,inPausa=false;
/* ritmo di gioco: anim = velocita' delle animazioni, lettura = tempo per leggere, bot = pausa prima di ogni mossa */
const RITMI=[{nome:'calmo',anim:.8,lettura:1.5,bot:1700},{nome:'normale',anim:1.2,lettura:1,bot:900},{nome:'svelto',anim:2.6,lettura:.7,bot:350}];
let ritmo=leggi('localStorage','sp2-ritmo')??0;if(!RITMI[ritmo]) ritmo=0;
let cronaca={who:null,righe:[]};
let prontoDa=0,leggeri=leggi('localStorage','sp2-leggeri'),aperturaFatta=false;
let mostrati={}; // soldi visibili durante le animazioni
let ultimoTurno=null,filtro='tutto',latenza=null,statViste=false;

function avviso(t){$('#avviso').hidden=!t;$('#avviso').textContent=t||'';}

/* i font servono anche alle scritte disegnate sul tavolo */
await Promise.race([Promise.all(['600 40px Fredoka','40px "Lilita One"'].map(f=>document.fonts.load(f))),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});

/* ---------- menu ---------- */
const COLORE_MENU='#b9532f';
const foto=miniature([...PEDINE,'dado'],COLORE_MENU),grigie=miniature([...PEDINE,'dado'],COLORE_MENU,true);
let scelta=PEDINE[0],sequenza=[],sbloccato=!!leggi('localStorage','sp2-dado');
const figura=t=>foto[t]?`<img src="${foto[t]}" alt="">`:'';
function disegnaPedine(nuova){
  $('#pedine').innerHTML=[...PEDINE,...(sbloccato?['dado']:[])].map(t=>
    `<button type="button" data-pedina="${t}" class="${t===scelta?'sel':''} ${t===nuova?'nuova':''}"><img src="${grigie[t]||''}" alt="">${NOMI_PEDINE[t]}</button>`).join('');
}
$('#pedine').onclick=e=>{
  const b=e.target.closest('[data-pedina]');if(!b) return;
  scelta=b.dataset.pedina;
  sequenza=[...sequenza,scelta].slice(-SEGRETO.length);
  let nuova='';
  if(!sbloccato&&sequenza.join()===SEGRETO.join()){
    sbloccato=true;scelta=nuova='dado';salva('localStorage','sp2-dado',true);
    avviso('È comparsa la pedina segreta!');setTimeout(()=>avviso(''),2500);
  }
  disegnaPedine(nuova);
};
disegnaPedine();
document.querySelectorAll('[data-scheda]').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('[data-scheda]').forEach(x=>x.classList.toggle('attiva',x===b));
  document.querySelectorAll('[data-pannello]').forEach(x=>x.hidden=x.dataset.pannello!==b.dataset.scheda);
});
$('#bot').oninput=e=>$('#nbot').textContent=e.target.value;
function nome(){
  const n=$('#nome').value.trim();
  if(!n){avviso('Scrivi prima il tuo nome.');$('#nome').focus();}
  return n;
}
function aggiungiBot(){
  const liberi=NOMI_BOT.filter(n=>!stato.players.some(p=>p.name.toLowerCase()===n.toLowerCase()));
  const pedine=PEDINE.filter(t=>!stato.players.some(p=>p.pawn===t));
  aggiungi(stato,'bot-'+Math.random().toString(36).slice(2,7),liberi[Math.floor(Math.random()*liberi.length)],
    pedine[Math.floor(Math.random()*pedine.length)]||PEDINE[0],true);
}

$('#gioca').onclick=()=>{
  const n=nome();if(!n) return;
  modo='solo';stato=nuovaPartita('SOLO');
  aggiungi(stato,mioId,n,scelta);
  for(let k=0;k<+$('#bot').value;k++) aggiungiBot();
  azione(stato,mioId,{a:'inizia'},true);
  avviso('');cambiato();
};
function avviaStanza(){
  modo='host';
  server=ospita(stato,{cambiato,avviso,ping:()=>aggiornaLatenza()});
  disegna();
}
$('#crea').onclick=()=>{
  const n=nome();if(!n||modo) return;
  if(!window.Peer) return avviso('Libreria di rete non caricata.');
  stato=nuovaPartita(codiceNuovo());aggiungi(stato,mioId,n,scelta);avviaStanza();
};
function collegati(code,io){
  modo='ospite';client?.chiudi();
  client=entra(code,io,{
    benvenuto:id=>{mioId=id;salva('sessionStorage','sp2-id',id);salva('sessionStorage','sp2-sessione',{code,io:{...io,id}});salva('localStorage','sp2-ospite',{code,io:{...io,id},quando:Date.now()});},
    ping:ms=>{latenza=ms;aggiornaLatenza();},
    stato:s=>{stato=s;disegna();},
    avviso
  });
}
$('#entra').onclick=()=>{
  const n=nome(),code=$('#codice').value.trim().toUpperCase();if(!n) return;
  if(code.length!==5) return avviso('Il codice ha 5 caratteri.');
  if(!window.Peer) return avviso('Libreria di rete non caricata.');
  collegati(code,{id:mioId,name:n,pawn:scelta});
};
$('#piubot').onclick=()=>{if(stato.players.length<8){aggiungiBot();cambiato();}};
$('#inizia').onclick=()=>invia({a:'inizia'});
$('#copia').onclick=()=>{
  const link=location.origin+location.pathname+'?stanza='+stato.code;
  (navigator.clipboard?navigator.clipboard.writeText(link):Promise.reject()).then(()=>$('#copia').textContent='Link copiato!').catch(()=>prompt('Copia il link:',link));
};
$('#menu').onclick=()=>{
  const testo=modo==='host'?'Uscire? Potrai riprendere la stanza dalla schermata iniziale.':modo==='solo'?'Uscire? La partita resta salvata.':'Uscire dalla partita?';
  if(!confirm(testo)) return;
  togli('sessionStorage','sp2-sessione');location.href=location.pathname;
};
function aggiornaLatenza(){
  if(!stato) return;
  if(stato.phase==='lobby') $('#lgiocatori').innerHTML=stato.players.map(riga).join('');
  const e=$('#segnale');
  if(modo==='ospite'&&latenza!=null){e.hidden=false;e.textContent=latenza+' ms';e.className=latenza<150?'buono':latenza<400?'medio':'lento';}
}
addEventListener('pagehide',()=>{if(stato&&(modo==='solo'||modo==='host')&&stato.phase!=='end') salva('localStorage','sp2-'+modo,{stato,mioId,quando:Date.now()});});

/* ---------- mosse ---------- */
function invia(m){
  if(modo==='ospite') client.invia(m);
  else {azione(stato,mioId,m,true);cambiato();}
}
function cambiato(){
  if(stato.phase!=='end') salva('localStorage','sp2-'+modo,{stato,mioId,quando:Date.now()});
  else togli('localStorage','sp2-'+modo);
  server?.diffondi();
  disegna();
}
/* i bot giocano solo sul dispositivo che tiene la partita, dopo le animazioni */
function programmaBot(){
  clearTimeout(timerBot);
  if(modo==='ospite'||!stato||occupato||inPausa) return;
  const x=mossaBot(stato);if(!x) return;
  /* prima di passare il turno si lascia il tempo di leggere cos'e' successo */
  const attesa=RITMI[ritmo].bot*(stato.auction?.6:x.m.a==='fine'?1.6:1);
  timerBot=setTimeout(()=>{
    if(occupato||inPausa) return;
    const y=mossaBot(stato);if(!y) return;
    azione(stato,y.id,y.m,false);cambiato();
  },attesa);
}

/* ---------- disegno ---------- */
function disegna(){
  if(!stato) return;
  const inLobby=stato.phase==='lobby';
  $('#home').hidden=true;$('#lobby').hidden=!inLobby;$('#gioco').hidden=inLobby;
  if(inLobby){
    $('#lcodice').textContent=stato.code;
    $('#lgiocatori').innerHTML=stato.players.map(riga).join('');
    $('#inizia').hidden=$('#piubot').hidden=modo!=='host';
    $('#inizia').disabled=stato.players.length<2;$('#piubot').disabled=stato.players.length>=8;
    $('#attesa').hidden=modo==='host';
    return;
  }
  $('#pausa').hidden=modo==='ospite'||!stato.players.some(p=>p.bot);
  if(!scena){
    try{
      scena=creaScena($('#scena'),{alTocco:tocco,alTieni:i=>{$('#sugg').hidden=true;scheda(i);},alHover:fumettoCasella,alPasso:()=>suoni.passo(),alRimbalzo:f=>suoni.rimbalzo(f),
        alLento:()=>{if(leggeri===null){leggeri=true;scriviEffetti();}}});
      scriviEffetti();
      scena.velocita(RITMI[ritmo].anim);
    }catch(e){console.error(e);avviso('Il tuo browser non riesce ad avviare la grafica 3D (WebGL).');return;}
  }
  anima();
}
async function anima(){
  if(occupato){inAttesa=true;return;}
  occupato=true;clearTimeout(timerBot);
  try{
    do{
      inAttesa=false;
      const s=stato;
      if(visto===null){ // prima volta o rientro: niente animazioni arretrate
        visto=s.ev.some(e=>e.t==='muovi'||e.t==='dadi')?s.seq:0;
        mostrati=Object.fromEntries(s.players.map(p=>[p.id,p.money]));
        if(visto===0) scena.sincronizza({...s,dice:[3,4]});
        else scena.sincronizza(s);
        scena.panoramica();
        /* solo a partita appena cominciata */
        if(visto===0&&!aperturaFatta){aperturaFatta=true;striscione('Salaparuta','la festa comincia','#f2c14e',2600);await scena.apertura();}
      }
      const nuovi=s.ev.filter(e=>e.n>visto);visto=s.seq;
      if(nuovi.length){
        $('#barra').innerHTML='';
        pannelloGiocatori();$('#gioco').classList.add('anima');
        for(const e of nuovi) await evento(e,s);
        for(const x of s.players) movimento(x.id,s,s.seq);
        scena.panoramica(); // finite le animazioni si torna a vedere il tavolo
        $('#fumetto').hidden=true;$('#gioco').classList.remove('anima');
      }
    }while(inAttesa);
    mostrati=Object.fromEntries(stato.players.map(p=>[p.id,p.money]));
    scena.sincronizza(stato);
    if(stato.phase==='play'){
      const chi=diTurno(stato);
      if(chi.id!==ultimoTurno) striscione(chi.id===mioId?'Tocca a te':chi.name,chi.id===mioId?'':'è il suo turno',chi.color,1200);
      const t=diTurno(stato);scena.turno(t.id);scena.evidenzia(t.pos);
      if(t.id===mioId&&ultimoTurno!==mioId) suoni.turno();
      ultimoTurno=t.id;
      if(stato.step==='buy'||stato.step==='auction') scena.suCasella(t.pos,6);
    }
  } finally{occupato=false;}
  if(stato.phase!=='play') scena.evidenzia(null);
  prontoDa=performance.now();
  pannelloGiocatori();barra();proprieta();finestre();programmaBot();
  if(stato.phase==='end'&&!statViste){statViste=true;mostraStatistiche();}
}
/* grande scritta che attraversa lo schermo */
let timerStriscia=null;
function striscione(titolo,sotto,colore,ms=1500){
  const e=$('#striscione');e.hidden=true;void e.offsetWidth;
  e.style.setProperty('--colore',colore);e.style.setProperty('--durata',ms+'ms');
  e.innerHTML=`<i></i><b>${esc(titolo)}</b>${sotto?`<span>${esc(sotto)}</span>`:''}`;e.hidden=false;
  clearTimeout(timerStriscia);timerStriscia=setTimeout(()=>e.hidden=true,ms);
}

/* ---------- si gioca toccando lo schermo ---------- */
function rapida(){
  const s=stato,me=s&&byId(s,mioId);
  if(!me||me.out||occupato) return null;
  if(s.phase==='order') return s.pending.includes(mioId)&&!s.rolls[mioId]?{a:'tira',t:'Tocca per tirare i dadi'}:null;
  if(s.phase!=='play'||diTurno(s).id!==mioId||inDebito(s)||s.auction) return null;
  if(s.step==='roll') return {a:'tira',t:me.inJail?'Tocca per tentare il doppio':'Tocca per tirare i dadi'};
  return s.step==='end'?{a:'fine',t:'Tocca per passare il turno'}:null;
}
function chiudiPannelli(){
  const aperti=$('#lato').classList.contains('aperto')||!$('#opzioni').hidden;
  $('#lato').classList.remove('aperto');$('#opzioni').hidden=true;
  return aperti;
}
function agisci(){
  const r=rapida();
  /* un attimo di margine: un tocco di troppo non deve passare il turno */
  if(!r||performance.now()-prontoDa<600) return !!r;
  prontoDa=performance.now();$('#barra').innerHTML='';invia({a:r.a});return true;
}
function tocco(i){
  $('#sugg').hidden=true;
  if(chiudiPannelli()) return;
  if(!agisci()&&i!==undefined) scheda(i);
}
addEventListener('keydown',e=>{
  if((e.key===' '||e.key==='Enter')&&!finestra.open&&!$('#gioco').hidden&&!e.target.closest('button,input,select')){e.preventDefault();agisci();}
});
function fumettoCasella(i,x,y){
  const e=$('#sugg');
  if(i===undefined||!stato){e.hidden=true;return;}
  const c=C[i],pr=stato.props[i],o=pr&&byId(stato,pr.owner);
  e.innerHTML=`<b style="${c.t==='strada'?'border-bottom:4px solid '+GRUPPI[c.g]:''}">${esc(c.n)}</b>`+
    (c.p?`<div>${o?`di <span style="color:${o.color}">●</span> ${esc(o.name)}${pr.mort?' (ipotecata)':''}`:'libera · '+c.p+' €'}</div>`:c.t==='tassa'?`<div>paga ${c.v} €</div>`:'');
  e.hidden=false;e.style.left=Math.min(innerWidth-190,x+14)+'px';e.style.top=Math.min(innerHeight-80,y+14)+'px';
}
function fumetto(titolo,testo,ms){
  const f=$('#fumetto');f.hidden=true;void f.offsetWidth;
  f.innerHTML=`<small>${esc(titolo)}</small>${esc(testo)}`;f.hidden=false;
  return attendi(ms).then(()=>f.hidden=true);
}
/* tempo per leggere: segue il ritmo scelto, non la velocita' delle animazioni */
const attendi=ms=>scena.pausa(ms*RITMI[ritmo].lettura*RITMI[ritmo].anim);
/* riquadro "cosa sta succedendo": resta finche' non tira il giocatore dopo */
function disegnaCronaca(){
  const e=$('#cronaca'),p=stato&&byId(stato,cronaca.who);
  e.hidden=!p||!cronaca.righe.length;if(e.hidden) return;
  e.style.setProperty('--colore',p.color);
  e.innerHTML=`<header>${figura(p.pawn)}<div><small>${p.id===mioId?'Il tuo turno':'Turno di'}</small><b>${esc(p.name)}</b></div></header><ol>${cronaca.righe.slice(-6).map(r=>`<li class="${r.c}">${esc(r.t)}</li>`).join('')}</ol>`;
}
function racconta(t,c=''){cronaca.righe.push({t,c});disegnaCronaca();}
async function evento(e,s){
  const p=byId(s,e.who)||{name:''};
  const chi=e.who===cronaca.who?'':p.name+': ';
  switch(e.t){
    case 'turno': break;
    case 'distribuisci':{
      const lista=s.order.flatMap(id=>(e.quote[id]||[]).map(i=>({i,colore:byId(s,id).color})));
      /* in ordine di casella, cosi' le carte fanno il giro del tavolo */
      lista.sort((a,b)=>a.i-b.i);
      striscione('Si distribuisce','ognuno paga le sue proprietà','#f2c14e',2400);suoni.carta();
      await scena.distribuzione(lista);
      cronaca={who:s.order[0],righe:[]};
      for(const id of s.order) racconta(`${byId(s,id).name}: ${e.quote[id].length} proprietà`);
      for(const x of s.players) movimento(x.id,s,e.n);
      await attendi(900);break;}
    case 'dadi':
      scena.turno(e.who);
      if(cronaca.who!==e.who||s.phase==='order') cronaca={who:e.who,righe:[]};
      racconta('Tira i dadi…');
      await scena.lancia(e.d);
      if(e.d[0]===e.d[1]){scena.doppio();striscione('Doppio!',`${e.d[0]} e ${e.d[1]}`,'#ffc400',1500);suoni.vittoria();}
      await scena.somma(e.d);
      cronaca.righe.pop();
      racconta(`Fa ${e.d[0]} + ${e.d[1]} = ${e.d[0]+e.d[1]}${e.d[0]===e.d[1]?' · doppio!':''}`,'forte');
      await attendi(300);break;
    case 'muovi':
      await scena.cammina(e.who,e.da,e.a,e.passo);
      racconta(chi+'Arriva in '+C[e.a].n,'forte');if(C[e.a].t==='tassa') suoni.tassa();await attendi(650);break;
    case 'arresto':
      racconta(chi+'Va in prigione','meno');suoni.prigione();striscione('In prigione!',p.name,'#3b6bff',1800);await scena.arresta(e.who);await attendi(600);break;
    case 'carta':
      suoni.carta();
      await scena.carta(e.tipo,e.testo,(1900+e.testo.length*35)*RITMI[ritmo].lettura*RITMI[ritmo].anim);
      racconta((e.tipo==='paese'?'Cose di Paese: ':'Imprevisti: ')+e.testo);break;
    case 'soldi':
      if(e.a&&byId(s,e.a)){suoni.monete(true);await scena.pagamento(e.who,e.a);}
      soldiVolanti(e.who,e.q);scena.soldi(e.who,e.q);suoni.monete(e.q>0);
      racconta(`${p.name} ${e.q>0?'incassa':'paga'} ${Math.abs(e.q)} €`,e.q>0?'piu':'meno');await attendi(800);break;
    case 'compra':
      scena.sincronizza(s);suoni.acquisto();
      striscione('Venduto!',p.name+' · '+C[e.i].n,p.color||'#f2c14e',1900);
      await scena.acquisto(e.i,p.color);
      movimento(e.who,s,e.n);
      racconta(chi+'Compra '+C[e.i].n+' per '+C[e.i].p+' €','forte');
      if(C[e.i].t==='strada'){scena.suMappa(e.i);await attendi(1100);}
      break;
    case 'casa': movimento(e.who,s,e.n);scena.suCasella(e.i,4.6);await scena.pausa(250);scena.sincronizza(s);suoni.costruzione();
      racconta(chi+'Lavori in '+C[e.i].n);await scena.costruzione(e.i);await attendi(400);break;
    case 'nota': for(const x of s.players) movimento(x.id,s,e.n);racconta(e.testo);await attendi(550);break;
    case 'persi':
      scena.suCasella(20,4.8);scena.mostraSoldi(e.q);racconta(`${p.name} perde ${e.q} € in piazza`,'meno');
      await fumetto('Piazza Mercato',`${p.name} si è perso ${e.q} € camminando per la piazza!`,1900);break;
    case 'trovati':
      scena.suCasella(20,4.8);racconta(`${p.name} trova ${e.q} € per terra`,'piu');
      await fumetto('Che fortuna!',`${p.name} trova ${e.q} € per terra e se li intasca.`,1900);scena.mostraSoldi(0);break;
    case 'fallito': racconta(p.name+' fallisce','meno');await fumetto('Fallimento',p.name+' lascia il paese in bancarotta.',1800);break;
    case 'vittoria': suoni.vittoria();striscione(p.name,'è il padrone di Salaparuta',p.color||'#f2c14e',6000);await scena.trionfo();break;
  }
}
/* soldi spesi o presi senza un evento proprio (acquisti, case, ipoteche, scambi) */
function movimento(id,s,n){
  const p=byId(s,id);if(!p||p.out||mostrati[id]===undefined) return;
  const dopo=s.ev.filter(x=>x.t==='soldi'&&x.who===id&&x.n>n).reduce((t,x)=>t+x.q,0),q=p.money-dopo-mostrati[id];
  if(q){soldiVolanti(id,q);scena.soldi(id,q);suoni.monete(q>0);}
}
function soldiVolanti(id,q){
  mostrati[id]=(mostrati[id]??0)+q;
  const r=document.querySelector(`#giocatori [data-g="${CSS.escape(id)}"] .soldi`);if(!r) return;
  r.textContent=mostrati[id]+' €';
  const b=r.getBoundingClientRect(),v=document.createElement('div');
  v.className='volo';v.textContent=(q>0?'+':'')+q+' €';v.style.color=q>0?'#a8e6a1':'#ffb09a';
  v.style.left=b.right+8+'px';v.style.top=b.top+'px';document.body.append(v);setTimeout(()=>v.remove(),1400);
  volaMonete(r,scena?.schermo(id),q);
}
/* incasso: le monete volano dalla pedina al saldo; spesa: scappano dal saldo verso la pedina */
function volaMonete(casella,pedina,q){
  if(!pedina||document.hidden||!casella.animate) return;
  const b=casella.getBoundingClientRect(),saldo={x:b.left+b.width/2,y:b.top+b.height/2};
  const da=q>0?pedina:saldo,a=q>0?saldo:pedina,n=Math.min(14,5+Math.floor(Math.abs(q)/40));
  for(let k=0;k<n;k++){
    const m=document.createElement('i');m.className='moneta';m.textContent='€';document.body.append(m);
    const mx=da.x+(Math.random()-.5)*160,my=da.y-30-Math.random()*90;
    const passo=(p,s)=>`translate(${p.x}px,${p.y}px) scale(${s}) rotateY(${s*540}deg)`;
    m.animate([{transform:passo(da,.3),opacity:0},{transform:passo({x:mx,y:my},1.25),opacity:1,offset:.35},{transform:passo(a,.8),opacity:1}],
      {duration:850,delay:250+k*55,easing:'cubic-bezier(.45,.05,.35,1)',fill:'both'}).onfinish=()=>{
        m.remove();
        if(q>0&&casella.isConnected) casella.animate([{transform:'scale(1)'},{transform:'scale(1.35)'},{transform:'scale(1)'}],{duration:180});
      };
    setTimeout(()=>m.remove(),3000);
  }
}
function riga(p){
  const turno=stato.phase==='play'&&diTurno(stato)?.id===p.id;
  return `<div class="giocatore ${turno?'turno':''} ${p.out?'out':''}" data-g="${esc(p.id)}" style="border-left-color:${p.color}">
    ${figura(p.pawn)}<b>${esc(p.name)}${p.bot?` <i>${p.profilo||'bot'}</i>`:''}${p.online?'':' <i>assente</i>'}${modo!=='solo'&&!p.bot&&p.lat!=null&&stato.phase==='lobby'?` <i>${p.lat} ms</i>`:''}</b>
    ${stato.phase==='lobby'?'':`<span class="soldi">${p.out?'fallito':(mostrati[p.id]??p.money)+' €'}</span>`}
    ${modo==='host'&&!p.online&&!p.out?`<button data-rimuovi="${esc(p.id)}">Togli</button>`:''}${barraPatrimonio(p)}</div>`;
}
/* parte piena: contanti; parte chiara: valore di proprieta' ed edifici */
function barraPatrimonio(p){
  if(stato.phase==='lobby'||p.out) return '';
  const max=Math.max(1,...stato.players.map(x=>patrimonio(stato,x.id))),tot=patrimonio(stato,p.id),soldi=Math.max(0,p.money);
  return `<span class="patr" title="Patrimonio ${Math.round(tot)} €"><span style="width:${soldi/max*100}%;background:${p.color}"></span><span style="width:${Math.max(0,tot-soldi)/max*100}%;background:${p.color};opacity:.45"></span></span>`;
}
function pannelloGiocatori(){$('#giocatori').innerHTML=stato.players.map(riga).join('');}
const btn=(a,t,extra='',primo=true)=>`<button class="${primo?'primo':''}" data-a="${a}" ${extra}>${t}</button>`;
function barra(){
  const s=stato,me=byId(s,mioId);if(!me) return;
  let testo='',az='';
  if(s.phase==='order'){
    testo='<b>Chi fa il numero più alto inizia.</b><br>'+s.pending.map(id=>esc(byId(s,id).name)+': '+(s.rolls[id]||'…')).join(' · ');
  } else if(s.phase==='end'){
    testo='<b>'+esc(vivi(s)[0]?.name||'')+'</b> è il padrone di Salaparuta!';az=btn('esci','Nuova partita')+'<button data-stat>Statistiche</button>';
  } else {
    const t=diTurno(s),mio=t.id===mioId,debito=inDebito(s);
    testo=mio?'<b>Tocca a te</b>':'Tocca a <b>'+esc(t.name)+'</b>';
    if(me.out) testo+=' · sei fuori, ora guardi.';
    else if(me.money<0){testo+=`<br><b>Sei in rosso di ${-me.money} €.</b> Apri Proprietà e vendi o ipoteca.`;az=btn('fallisci','Dichiara fallimento');}
    else if(debito) testo+='<br>Aspettiamo che '+esc(debito.name)+' saldi il debito.';
    if(s.auction){
      const a=s.auction,dentro=a.active.includes(mioId)&&a.lead!==mioId;
      testo+=`<br>Asta per <b>${esc(C[a.i].n)}</b>: ${a.bid} €${a.lead?' ('+esc(byId(s,a.lead).name)+')':''}`;
      if(dentro) az+=[1,10,50].map(v=>btn('offri','+'+v+' €',`data-v="${v}" ${a.bid+v>me.money?'disabled':''}`)).join('')+btn('lascia','Lascio','',false);
    } else if(mio&&!debito){
      if(s.step==='roll'){
        if(me.inJail) az+=btn('cauzione','Paga 50 €',me.money<50?'disabled':'',false)+(me.cards?btn('carta','Usa la carta','',false):'');
      } else if(s.step==='buy'){
        const c=C[me.pos];testo+=`<br><b>${esc(c.n)}</b> è libera.`;
        az=btn('compra','Compra per '+c.p+' €',me.money<c.p?'disabled':'')+btn('asta',"Manda all'asta",'',false)+`<button data-casella="${me.pos}">Scheda</button>`;
      }
    }
  }
  const r=rapida();
  const scambio=!r||s.phase!=='play'||s.trade||vivi(s).length<2?'':'<button class="scambio" data-scambio><svg viewBox="0 0 24 24"><path d="M4 8h14m-4-4 4 4-4 4M20 16H6m4-4-4 4 4 4"/></svg>Proponi scambio</button>';
  /* se basta un tocco, resta solo un suggerimento che non ruba spazio */
  const semplice=r&&!az&&s.phase!=='end';
  $('#barra').className=semplice||(!az&&s.phase==='play'&&!s.auction&&me.money>=0)?'sottile':'';
  $('#barra').innerHTML=r?`<div class="tocca">${r.t}</div>${az||scambio?`<div class="azioni">${az}${scambio}</div>`:''}`:`<div>${testo}</div>${az?`<div class="azioni">${az}</div>`:''}`;
}
const genere=t=>/pesca:/.test(t)?'carte':/compra|asta|costruisce|scambio|Affare|ipoteca|riscatta|vende/i.test(t)?'affari':/€|rosso|fallito/.test(t)?'soldi':'altro';
function proprieta(){
  const me=byId(stato,mioId);if(!me) return;
  const mie=Object.keys(stato.props).map(Number).filter(i=>stato.props[i].owner===mioId).sort((a,b)=>a-b);
  $('#mie').innerHTML=mie.map(i=>{const c=C[i],pr=stato.props[i];
    return `<div class="prop" data-casella="${i}" style="border-color:${c.t==='strada'?GRUPPI[c.g]:'#777'}"><span>${esc(c.n)}</span><span>${pr.mort?'ipotecata':pr.houses===5?'albergo':pr.houses?pr.houses+(pr.houses>1?' case':' casa'):''}</span></div>`;}).join('')||'<small>Ancora niente.</small>';
  $('#scambia').disabled=!!stato.trade||!!stato.auction||me.out||stato.phase!=='play';
  const r=edifici(stato);
  $('#scorte').textContent=`Disponibili in paese: ${r.case} case · ${r.alberghi} alberghi`;
  if(me.money<0) $('#lato').classList.add('aperto');
  $('#filtri').innerHTML=[['tutto','Tutto'],['soldi','Soldi'],['affari','Affari'],['carte','Carte']].map(([k,n])=>`<button data-filtro="${k}" class="${filtro===k?'attiva':''}">${n}</button>`).join('');
  $('#diario').innerHTML=stato.log.map(x=>[x,genere(x)]).filter(([,g])=>filtro==='tutto'||g===filtro).map(([x,g])=>`<div class="g-${g}">${esc(x)}</div>`).join('')||'<small>Niente da mostrare.</small>';
}

/* ---------- finestre ---------- */
let aperta=null;
function mostraStatistiche(){apri(riepilogo(stato,esc)+'<p style="text-align:right"><button data-chiudi>Chiudi</button></p>','stat');}
const finestra=$('#finestra');
function apri(h,tipo,i){finestra.innerHTML=h;aperta={tipo,i};if(!finestra.open) finestra.showModal();}
function chiudi(){aperta=null;if(finestra.open) finestra.close();}
finestra.addEventListener('close',()=>{if(!finestra.open) aperta=null;});
function scheda(i){
  if(!stato) return;
  const c=C[i],pr=stato.props[i];
  let h=`<h2>${esc(c.n)}</h2>`;
  if(c.t==='strada') h+=`<div style="height:12px;background:${GRUPPI[c.g]}"></div><table>`+['Affitto (doppio con tutto il colore)','1 casa','2 case','3 case','4 case','Albergo'].map((t,k)=>`<tr><td>${t}</td><td>${c.r[k]} €</td></tr>`).join('')+`<tr><td>Ogni casa o albergo costa</td><td>${COSTO_CASA[c.g]} €</td></tr></table>`;
  else if(c.t==='siepe') h+='<p>Affitto con 1, 2, 3, 4 siepi: 25, 50, 100, 200 €.</p>';
  else if(c.t==='locale') h+='<p>Affitto: 4 volte i dadi; 10 volte se uno ha sia il Loft sia Stamu.</p>';
  else if(c.t==='tassa') h+=`<p>Paghi ${c.v} €.</p>`;
  else if(c.t==='piazza') h+=`<p>Chi arriva perde ${PERSI_IN_PIAZZA} € sul tabellone. Il prossimo che arriva li trova e li intasca. ${stato.persi?'<b>Ora per terra ci sono '+stato.persi+' €.</b>':'Ora non c\'è niente per terra.'}</p>`;
  if(c.p){
    h+=`<p>Prezzo ${c.p} € · ipoteca ${c.p/2} € · ${pr?'di <b>'+esc(byId(stato,pr.owner).name)+'</b>'+(pr.mort?' (ipotecata)':''):'libera'}</p>`;
    if(pr&&pr.owner===mioId&&stato.phase==='play'){
      h+='<div class="azioni">';
      if(c.t==='strada') h+=btn('costruisci','Costruisci',`data-i="${i}" ${puoCostruire(stato,mioId,i)&&!stato.auction?'':'disabled'}`)+btn('demolisci','Vendi edificio',`data-i="${i}" ${puoDemolire(stato,mioId,i)?'':'disabled'}`,false);
      h+=pr.mort?btn('riscatta','Riscatta ('+Math.ceil(c.p*11/20)+' €)',`data-i="${i}"`,false):btn('ipoteca','Ipoteca',`data-i="${i}" ${senzaCase(stato,i)?'':'disabled'}`,false);
      h+='</div>';
    }
  }
  apri(h+'<p style="text-align:right"><button data-chiudi>Chiudi</button></p>','casella',i);
}
/* le proprieta' divise per colore, con quante ne possiede chi le da' */
const gruppoDi=i=>C[i].t==='strada'?'g'+C[i].g:C[i].t;
const tutte=k=>C.map((c,i)=>i).filter(i=>C[i].p&&gruppoDi(i)===k);
function mini(i,n,riceve){
  const c=C[i];
  const completa=c.t==='strada'&&riceve&&tutte(gruppoDi(i)).every(j=>j===i||stato.props[j]?.owner===riceve);
  return `<label class="mini" style="border-top-color:${c.t==='strada'?GRUPPI[c.g]:'#667'}">${n?`<input type="checkbox" name="${n}" value="${i}">`:''}<span>${esc(c.n)}</span><small>${c.p} €${stato.props[i]?.mort?' · ipotecata':''}</small>${completa?'<em>completa il colore</em>':''}</label>`;
}
function opzioni(id,n,riceve){
  const gruppi={};
  for(const i of Object.keys(stato.props).map(Number).sort((a,b)=>a-b))
    if(stato.props[i].owner===id&&senzaCase(stato,i)) (gruppi[gruppoDi(i)]||=[]).push(i);
  return Object.entries(gruppi).map(([k,l])=>{
    const t=tutte(k),miei=t.filter(j=>stato.props[j]?.owner===id).length;
    return `<div class="colore"><small>${miei} di ${t.length}</small><div>${l.map(i=>mini(i,n,riceve)).join('')}</div></div>`;
  }).join('')||'<small>Nessuna proprietà scambiabile</small>';
}
function formScambio(to){
  const altri=vivi(stato).filter(p=>p.id!==mioId);if(!altri.length) return;
  to=to||altri[0].id;
  apri(`<h2>Proponi uno scambio</h2>
  <select id="sa">${altri.map(p=>`<option value="${esc(p.id)}" ${p.id===to?'selected':''}>${esc(p.name)}</option>`).join('')}</select>
  <h3>Tu dai</h3><div class="elenco">${opzioni(mioId,'do',to)}</div>€ <input id="sdo" type="number" min="0" value="0">
  <h3>Tu ricevi</h3><div class="elenco">${opzioni(to,'ricevo',mioId)}</div>€ <input id="sric" type="number" min="0" value="0">
  <p><button class="primo" id="sinvia">Invia proposta</button> <button data-chiudi>Annulla</button></p>`,'form');
  $('#sa').onchange=e=>formScambio(e.target.value);
  $('#sinvia').onclick=()=>{
    const sel=n=>[...finestra.querySelectorAll(`input[name=${n}]:checked`)].map(x=>+x.value);
    const m={a:'proponi',to:$('#sa').value,give:sel('do'),get:sel('ricevo'),moneyGive:Math.floor(+$('#sdo').value||0),moneyGet:Math.floor(+$('#sric').value||0)};
    chiudi();invia(m);
  };
}
function finestre(){
  const t=stato.trade;
  if(t&&(t.to===mioId||t.from===mioId)){
    const lista=(l,e,riceve)=>`<div class="colore"><div>${l.map(i=>mini(i,'',riceve)).join('')}${e?`<b class="contante">${e} €</b>`:''}${!l.length&&!e?'niente':''}</div></div>`;
    const sonoIo=t.from===mioId,altro=byId(stato,sonoIo?t.to:t.from);
    apri(`<h2>${sonoIo?'In attesa di '+esc(altro.name):esc(altro.name)+' propone'}</h2>
    <h3>${sonoIo?'Dai':'Ricevi'}</h3>${lista(t.give,t.moneyGive,t.to)}<h3>${sonoIo?'Ricevi':'Dai'}</h3>${lista(t.get,t.moneyGet,t.from)}
    <div class="azioni">${sonoIo?btn('rispondi','Ritira'):btn('rispondi','Accetto','data-ok="1"')+btn('rispondi','Rifiuto','',false)}</div>`,'scambio');
  } else if(aperta?.tipo==='scambio') chiudi();
  else if(aperta?.tipo==='casella') scheda(aperta.i);
}

/* ---------- comandi ---------- */
document.addEventListener('click',e=>{
  if(e.target.closest('[data-scambio]')){chiudiPannelli();formScambio();return;}
  const b=e.target.closest('[data-a]');
  if(b){
    if(b.dataset.a==='esci'){togli('sessionStorage','sp2-sessione');location.href=location.pathname;return;}
    const m={a:b.dataset.a};
    if(b.dataset.i!==undefined) m.i=+b.dataset.i;
    if(b.dataset.v) m.v=+b.dataset.v;
    if(m.a==='rispondi') m.ok=!!b.dataset.ok;
    if(m.a==='fallisci'&&!confirm('Sicuro di voler dichiarare fallimento?')) return;
    if(m.a==='costruisci'||m.a==='demolisci') chiudi();
    invia(m);return;
  }
  const r=e.target.closest('[data-rimuovi]');
  if(r){if(confirm('Togliere questo giocatore dalla partita?')) invia({a:'rimuovi',id:r.dataset.rimuovi});return;}
  if(e.target.closest('[data-chiudi]')){chiudi();return;}
  if(e.target.closest('[data-stat]')){mostraStatistiche();return;}
  const fl=e.target.closest('[data-filtro]');
  if(fl){filtro=fl.dataset.filtro;proprieta();return;}
  const c=e.target.closest('[data-casella]');
  if(c) scheda(+c.dataset.casella);
});
$('#ingranaggio').onclick=()=>{$('#lato').classList.remove('aperto');$('#opzioni').hidden=!$('#opzioni').hidden;};
$('#raddrizza').onclick=()=>{scena?.raddrizza();$('#opzioni').hidden=true;};
function scriviEffetti(){$('#effetti').textContent='Effetti: '+(leggeri?'leggeri':'pieni');scena?.qualita(!!leggeri);}
$('#effetti').onclick=()=>{leggeri=!leggeri;salva('localStorage','sp2-leggeri',leggeri);scriviEffetti();};
const scriviRitmo=()=>$('#veloce').textContent='Ritmo: '+RITMI[ritmo].nome;
scriviRitmo();$('#veloce').onclick=()=>{ritmo=(ritmo+1)%RITMI.length;salva('localStorage','sp2-ritmo',ritmo);scena?.velocita(RITMI[ritmo].anim);scriviRitmo();programmaBot();};
$('#pausa').onclick=()=>{inPausa=!inPausa;$('#pausa').textContent=inPausa?'Riprendi':'Pausa';$('#pausa').classList.toggle('attiva',inPausa);inPausa?clearTimeout(timerBot):programmaBot();};
const scriviMuto=()=>$('#muto').textContent=eMuto()?'Audio no':'Audio sì';
scriviMuto();$('#muto').onclick=()=>{cambiaMuto();scriviMuto();};
$('#apri-lato').onclick=()=>{$('#opzioni').hidden=true;$('#lato').classList.toggle('aperto');};
$('#chiudi-lato').onclick=()=>$('#lato').classList.remove('aperto');
$('#scambia').onclick=()=>formScambio();

/* ---------- ripresa ---------- */
$('#codice').value=(new URLSearchParams(location.search).get('stanza')||'').toUpperCase().slice(0,5);
if($('#codice').value) $('[data-scheda=amici]').click();
const sess=leggi('sessionStorage','sp2-sessione');
if(sess&&window.Peer){$('#nome').value=sess.io.name;collegati(sess.code,sess.io);}
const ospite=leggi('localStorage','sp2-ospite');
if(!sess&&ospite&&Date.now()-ospite.quando<12*36e5){
  const b=$('#rientra');b.hidden=false;b.textContent='Rientra nella stanza '+ospite.code;
  b.onclick=()=>{if(modo||!window.Peer) return;$('#nome').value=ospite.io.name;mioId=ospite.io.id;collegati(ospite.code,ospite.io);};
}
const salvate=['solo','host'].map(m=>({m,d:leggi('localStorage','sp2-'+m)})).filter(x=>x.d&&Date.now()-x.d.quando<7*864e5).sort((a,b)=>b.d.quando-a.d.quando);
if(salvate.length){
  const {m,d}=salvate[0],b=$('#riprendi');
  b.hidden=false;b.textContent=m==='solo'?'Riprendi la partita con i bot':'Riprendi la tua stanza '+d.stato.code;
  b.onclick=()=>{
    if(modo) return;
    stato=d.stato;mioId=d.mioId;salva('sessionStorage','sp2-id',mioId);
    if(m==='solo'){modo='solo';disegna();}
    else {stato.players.forEach(p=>p.online=p.bot||p.id===mioId);avviaStanza();}
  };
}
