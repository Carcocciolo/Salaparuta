import {PEDINE,NOMI_PEDINE,COLORI,COSTO_CASA,C,MAZZI,MAX_CASE,MAX_ALBERGHI,PERSI_IN_PIAZZA,PROFILI,INIZIALI,RESTO_MINIMO} from './data.js?v=10';
import {registro,fotografa} from './statistiche.js?v=10';
/* Regole del gioco. azione() e' l'unico punto che modifica la partita. */
const dado=()=>1+Math.floor(Math.random()*6);
export const vivi=s=>s.players.filter(p=>!p.out);
export const byId=(s,id)=>s.players.find(p=>p.id===id);
export const diTurno=s=>s.players.find(p=>p.id===s.order[s.turn]);
const ev=(s,o)=>{o.n=++s.seq;s.ev.push(o);if(s.ev.length>80)s.ev.shift();};
function incassa(s,p,q){p.money+=q;ev(s,{t:'soldi',who:p.id,q});}
export function edifici(s){let case_=0,alberghi=0;for(const pr of Object.values(s.props)) pr.houses===5?alberghi++:case_+=pr.houses;return {case:MAX_CASE-case_,alberghi:MAX_ALBERGHI-alberghi};}
const scrivi=(s,t)=>{s.log.unshift(t);s.log.length=Math.min(s.log.length,60);};
/* riga di cronaca che va anche mostrata a tutti mentre si gioca */
const nota=(s,p,t)=>{scrivi(s,t);ev(s,{t:'nota',who:p.id,testo:t});};
export const gruppo=g=>C.map((c,i)=>c.g===g?i:-1).filter(i=>i>=0);
export const haTutto=(s,id,g)=>gruppo(g).every(i=>s.props[i]&&s.props[i].owner===id);
export const inDebito=s=>vivi(s).find(p=>p.money<0);

export function nuovaPartita(code){
  return {code,phase:'lobby',players:[],order:[],turn:0,step:'roll',doubles:0,again:false,
    props:{},dice:[1,1],log:[],auction:null,trade:null,rolls:{},pending:[],decks:{},card:null,ev:[],seq:0,persi:0};
}
export function aggiungi(s,id,name,pawn,bot){
  if(s.players.length>=8) return 'Stanza piena (massimo 8).';
  if(s.players.some(p=>p.name.toLowerCase()===name.toLowerCase())) return 'Nome già preso.';
  if(!(pawn in NOMI_PEDINE)||s.players.some(p=>p.pawn===pawn)) pawn=PEDINE.find(x=>!s.players.some(p=>p.pawn===x));
  const color=COLORI.find(c=>!s.players.some(p=>p.color===c));
  s.players.push({id,name,pawn,color,money:1500,pos:0,jail:0,inJail:false,cards:0,out:false,online:true,cred:null,bot:!!bot,profilo:bot?PROFILI[s.players.filter(x=>x.bot).length%PROFILI.length]:null});
  scrivi(s,name+' è entrato in stanza.');
}
function paga(s,p,quanto,a){
  p.money-=quanto;
  ev(s,{t:'soldi',who:p.id,q:-quanto,a:a?a.id:undefined});
  if(a) ev(s,{t:'soldi',who:a.id,q:quanto});
  if(a) a.money+=quanto;
  if(p.money<0){p.cred=a?a.id:null;scrivi(s,p.name+' è in rosso: deve vendere, ipotecare o dichiarare fallimento.');}
}
function prigione(s,p){ev(s,{t:'arresto',who:p.id,da:p.pos});p.pos=10;p.inJail=true;p.jail=0;s.again=false;s.doubles=0;scrivi(s,p.name+' finisce in prigione.');}
export function affitto(s,i,tiro){
  const c=C[i],pr=s.props[i];
  if(!pr||pr.mort) return 0;
  const miei=t=>C.filter((x,j)=>x.t===t&&s.props[j]&&s.props[j].owner===pr.owner).length;
  if(c.t==='siepe') return 25*2**(miei('siepe')-1);
  if(c.t==='locale') return tiro*(miei('locale')===2?10:4);
  if(pr.houses) return c.r[pr.houses];
  return c.r[0]*(haTutto(s,pr.owner,c.g)?2:1);
}
function muovi(s,p,dest,bonus){
  ev(s,{t:'muovi',who:p.id,da:p.pos,a:dest,passo:1});
  if(bonus&&dest<p.pos){const g=registro(s).giri;g[p.id]=(g[p.id]||0)+1;incassa(s,p,200);scrivi(s,p.name+' passa dal VIA! e prende 200 €.');}
  p.pos=dest;
  arrivo(s,p);
}
function arrivo(s,p){
  const c=C[p.pos],i=p.pos;
  scrivi(s,p.name+' arriva a '+c.n+'.');
  if(c.p){
    const pr=s.props[i];
    if(!pr) s.step='buy';
    else if(pr.owner!==p.id){
      const a=byId(s,pr.owner),q=affitto(s,i,s.dice[0]+s.dice[1]);
      if(q){const st=registro(s);st.affitti[a.id]=(st.affitti[a.id]||0)+q;st.vie[i]=(st.vie[i]||0)+q;scrivi(s,p.name+' paga '+q+' € a '+a.name+'.');paga(s,p,q,a);}
    }
  } else if(c.t==='piazza'){
    if(s.persi){const q=s.persi;s.persi=0;ev(s,{t:'trovati',who:p.id,q});incassa(s,p,q);scrivi(s,p.name+' trova '+q+' € per terra in Piazza Mercato!');}
    else{s.persi=PERSI_IN_PIAZZA;ev(s,{t:'persi',who:p.id,q:s.persi});scrivi(s,p.name+' perde '+s.persi+' € di tasca camminando per la piazza.');paga(s,p,s.persi);}
  }
  else if(c.t==='tassa'){scrivi(s,p.name+' paga '+c.v+' € ('+c.n+').');paga(s,p,c.v);}
  else if(c.t==='arresto') prigione(s,p);
  else if(c.t==='imprevisto'||c.t==='paese') pesca(s,p,c.t);
}
function pesca(s,p,tipo){
  if(!s.decks[tipo]||!s.decks[tipo].length){
    const d=MAZZI[tipo].map((_,i)=>i);
    for(let i=d.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[d[i],d[j]]=[d[j],d[i]];}
    s.decks[tipo]=d;
  }
  const [testo,az,v]=MAZZI[tipo][s.decks[tipo].pop()];
  s.card={tipo,testo,chi:p.name};
  ev(s,{t:'carta',who:p.id,tipo,testo});
  scrivi(s,p.name+' pesca: '+testo);
  const altri=vivi(s).filter(x=>x.id!==p.id);
  if(az==='vai') muovi(s,p,v,true);
  else if(az==='indietro'){ev(s,{t:'muovi',who:p.id,da:p.pos,a:(p.pos+40-v)%40,passo:-1});p.pos=(p.pos+40-v)%40;arrivo(s,p);}
  else if(az==='prigione') prigione(s,p);
  else if(az==='soldi') v>0?incassa(s,p,v):paga(s,p,-v);
  else if(az==='aTutti') altri.forEach(a=>paga(s,p,v,a));
  else if(az==='daTutti') altri.forEach(a=>paga(s,a,v,p));
  else if(az==='libero') p.cards++;
  else if(az==='lavori'){
    let q=0;Object.values(s.props).forEach(pr=>{if(pr.owner===p.id&&pr.houses) q+=pr.houses===5?v[1]:pr.houses*v[0];});
    if(q) paga(s,p,q);
  }
}
function tira(s,p){
  const d=[dado(),dado()],tot=d[0]+d[1],doppio=d[0]===d[1];
  s.dice=d;s.card=null;s.step='end';s.again=false;
  ev(s,{t:'dadi',who:p.id,d});
  scrivi(s,p.name+' tira '+d[0]+' + '+d[1]+'.');
  if(p.inJail){
    if(!doppio){
      p.jail++;
      if(p.jail<3) return;
      paga(s,p,50);scrivi(s,p.name+' paga 50 € ed esce.');
    }
    p.inJail=false;p.jail=0;
  } else if(doppio){
    if(++s.doubles===3){prigione(s,p);return;}
    s.again=true;
  }
  const n=p.pos+tot;
  ev(s,{t:'muovi',who:p.id,da:p.pos,a:n%40,passo:1});
  if(n>=40){const g=registro(s).giri;g[p.id]=(g[p.id]||0)+1;incassa(s,p,200);scrivi(s,p.name+' passa dal VIA! e prende 200 €.');}
  p.pos=n%40;
  arrivo(s,p);
  if(s.step==='end'&&s.again&&!p.inJail) s.step='roll';
}
function dopoAcquisto(s){s.step=s.again?'roll':'end';}
function prossimo(s){
  const v=vivi(s);
  if(v.length<=1){s.phase='end';if(v[0])ev(s,{t:'vittoria',who:v[0].id});scrivi(s,(v[0]?v[0].name:'Nessuno')+' è il padrone di Salaparuta!');return;}
  do s.turn=(s.turn+1)%s.order.length; while(diTurno(s).out);
  fotografa(s);
  s.step='roll';s.doubles=0;s.again=false;s.card=null;
  scrivi(s,'Tocca a '+diTurno(s).name+'.');
}
function fallisci(s,p){
  const a=p.cred&&byId(s,p.cred);
  let incasso=0;
  Object.keys(s.props).forEach(i=>{
    const pr=s.props[i];if(pr.owner!==p.id) return;
    if(pr.houses){incasso+=pr.houses*COSTO_CASA[C[i].g]/2;pr.houses=0;}
    if(a&&!a.out) pr.owner=a.id; else delete s.props[i];
  });
  if(a&&!a.out){a.money=Math.max(0,a.money+incasso+Math.min(0,p.money));a.cards+=p.cards;}
  const eraTurno=diTurno(s)===p;
  ev(s,{t:'fallito',who:p.id});
  p.out=true;p.money=0;p.cards=0;s.trade=null;
  scrivi(s,p.name+' è fallito.');
  if(s.auction){s.auction.active=s.auction.active.filter(x=>x!==p.id);if(s.auction.lead===p.id){s.auction.lead=null;s.auction.bid=0;}chiudiAsta(s);}
  if(vivi(s).length<=1||eraTurno){s.auction=null;prossimo(s);}
}
function chiudiAsta(s){
  const a=s.auction;if(!a) return;
  if(a.active.filter(x=>x!==a.lead).length) return;
  if(a.lead){
    const w=byId(s,a.lead);w.money-=a.bid;s.props[a.i]={owner:w.id,houses:0,mort:false};
    ev(s,{t:'compra',who:w.id,i:a.i});
    scrivi(s,w.name+' vince l\'asta: '+C[a.i].n+' per '+a.bid+' €.');
  } else nota(s,diTurno(s),'Nessuna offerta per '+C[a.i].n+'.');
  s.auction=null;dopoAcquisto(s);
}
export function puoCostruire(s,id,i){
  const c=C[i],pr=s.props[i];
  if(!c||c.t!=='strada'||!pr||pr.owner!==id||pr.houses>=5||!haTutto(s,id,c.g)) return false;
  const g=gruppo(c.g),r=edifici(s);
  if(pr.houses===4?!r.alberghi:!r.case) return false;
  return !g.some(j=>s.props[j].mort)&&pr.houses===Math.min(...g.map(j=>s.props[j].houses))&&byId(s,id).money>=COSTO_CASA[c.g];
}
export function puoDemolire(s,id,i){
  const c=C[i],pr=s.props[i];
  return !!(c&&pr&&pr.owner===id&&pr.houses>0&&pr.houses===Math.max(...gruppo(c.g).map(j=>s.props[j].houses)));
}
export const senzaCase=(s,i)=>C[i].t!=='strada'||gruppo(C[i].g).every(j=>!s.props[j]||!s.props[j].houses);
export function scambioValido(s,t){
  const a=byId(s,t.from),b=byId(s,t.to);
  if(!a||!b||a===b||a.out||b.out) return false;
  const ok=(l,id)=>Array.isArray(l)&&new Set(l).size===l.length&&l.every(i=>s.props[i]&&s.props[i].owner===id&&senzaCase(s,i));
  const soldi=(v,p)=>Number.isInteger(v)&&v>=0&&v<=Math.max(0,p.money);
  return ok(t.give,a.id)&&ok(t.get,b.id)&&soldi(t.moneyGive,a)&&soldi(t.moneyGet,b);
}
/* Unico punto che modifica la partita. Gira solo sul dispositivo di chi ha creato la stanza. */
export function azione(s,id,m,isHost){
  const p=byId(s,id);if(!p) return;
  if(m.a==='inizia'){
    if(!isHost||s.phase!=='lobby'||s.players.length<2) return;
    s.phase='order';s.pending=s.players.map(x=>x.id);s.rolls={};
    scrivi(s,'Tirate i dadi per decidere chi inizia!');return;
  }
  if(m.a==='rimuovi'){
    const x=byId(s,m.id);
    if(!isHost||!x||x.id===id||x.online||x.out) return;
    if(s.phase==='lobby'){s.players=s.players.filter(y=>y!==x);return;}
    if(s.phase==='order'){
      s.players=s.players.filter(y=>y!==x);s.pending=s.pending.filter(y=>y!==x.id);delete s.rolls[x.id];
      chiudiOrdine(s);return;
    }
    x.cred=null;fallisci(s,x);return;
  }
  if(p.out) return;
  if(s.phase==='order'){
    if(m.a!=='tira'||!s.pending.includes(id)||s.rolls[id]) return;
    const d=[dado(),dado()];s.dice=d;ev(s,{t:'dadi',who:id,d});s.rolls[id]=d[0]+d[1];
    scrivi(s,p.name+' fa '+s.rolls[id]+'.');chiudiOrdine(s);return;
  }
  if(s.phase!=='play') return;
  const mio=diTurno(s)===p,i=m.i,pr=s.props[i];
  switch(m.a){
    case 'tira': if(mio&&s.step==='roll'&&!inDebito(s)&&!s.auction) tira(s,p); break;
    case 'compra':
      if(mio&&s.step==='buy'&&p.money>=C[p.pos].p){
        p.money-=C[p.pos].p;s.props[p.pos]={owner:id,houses:0,mort:false};ev(s,{t:'compra',who:id,i:p.pos});
        scrivi(s,p.name+' compra '+C[p.pos].n+'.');dopoAcquisto(s);
      } break;
    case 'asta':
      if(mio&&s.step==='buy'){s.auction={i:p.pos,bid:0,lead:null,active:vivi(s).map(x=>x.id)};s.step='auction';nota(s,p,'All\'asta: '+C[p.pos].n+'.');} break;
    case 'offri': {
      const a=s.auction;
      if(a&&a.active.includes(id)&&a.lead!==id&&[1,10,50].includes(m.v)&&a.bid+m.v<=p.money){a.bid+=m.v;a.lead=id;nota(s,p,p.name+' offre '+a.bid+' €.');chiudiAsta(s);}
    } break;
    case 'lascia':
      if(s.auction&&s.auction.lead!==id){s.auction.active=s.auction.active.filter(x=>x!==id);chiudiAsta(s);} break;
    case 'fine': if(mio&&s.step==='end'&&!inDebito(s)) prossimo(s); break;
    case 'cauzione':
      if(mio&&p.inJail&&s.step==='roll'&&p.money>=50){p.money-=50;p.inJail=false;p.jail=0;nota(s,p,p.name+' paga la cauzione.');} break;
    case 'carta':
      if(mio&&p.inJail&&s.step==='roll'&&p.cards>0){p.cards--;p.inJail=false;p.jail=0;nota(s,p,p.name+' usa la carta ed esce.');} break;
    case 'costruisci':
      if(!s.auction&&puoCostruire(s,id,i)){pr.houses++;p.money-=COSTO_CASA[C[i].g];ev(s,{t:'casa',who:id,i});scrivi(s,p.name+' costruisce in '+C[i].n+'.');} break;
    case 'demolisci':
      if(puoDemolire(s,id,i)){
        if(pr.houses===5&&edifici(s).case<4){
          /* mancano le case per scomporre l'albergo: si vende tutto il colore */
          for(const j of gruppo(C[i].g)){const x=s.props[j];if(x&&x.houses){p.money+=x.houses*COSTO_CASA[C[i].g]/2;x.houses=0;}}
          nota(s,p,p.name+' non ha case disponibili: vende tutti gli edifici del colore.');
        } else {pr.houses--;p.money+=COSTO_CASA[C[i].g]/2;nota(s,p,p.name+' vende un edificio in '+C[i].n+'.');}
        ev(s,{t:'casa',who:id,i});
      } break;
    case 'ipoteca':
      if(pr&&pr.owner===id&&!pr.mort&&senzaCase(s,i)){pr.mort=true;p.money+=C[i].p/2;nota(s,p,p.name+' ipoteca '+C[i].n+'.');} break;
    case 'riscatta': {
      if(pr&&pr.owner===id&&pr.mort){const q=Math.ceil(C[i].p*11/20);if(p.money>=q){p.money-=q;pr.mort=false;nota(s,p,p.name+' riscatta '+C[i].n+'.');}}
    } break;
    case 'fallisci': if(p.money<0) fallisci(s,p); break;
    case 'proponi': {
      const t={from:id,to:m.to,give:m.give,get:m.get,moneyGive:m.moneyGive,moneyGet:m.moneyGet};
      if(!s.trade&&!s.auction&&scambioValido(s,t)){s.trade=t;nota(s,p,p.name+' propone uno scambio a '+byId(s,m.to).name+'.');}
    } break;
    case 'rispondi': {
      const t=s.trade;if(!t) break;
      if(id===t.from){s.trade=null;scrivi(s,'Scambio ritirato.');break;}
      if(id!==t.to) break;
      if(m.ok&&scambioValido(s,t)){
        const a=byId(s,t.from);
        t.give.forEach(j=>s.props[j].owner=t.to);t.get.forEach(j=>s.props[j].owner=t.from);
        a.money+=t.moneyGet-t.moneyGive;p.money+=t.moneyGive-t.moneyGet;
        nota(s,p,'Affare fatto tra '+a.name+' e '+p.name+'.');
      } else nota(s,p,p.name+' rifiuta lo scambio.');
      s.trade=null;
    } break;
  }
}
/* Come nel gioco originale: qualche proprieta' a testa, pagata al prezzo di listino.
   Si estrae finche' nessuno ha un colore intero, a tutti restano dei contanti
   e le spese sono simili; se non riesce si tiene il tentativo piu' equilibrato. */
function distribuisci(s){
  const quanti=INIZIALI[s.order.length];if(!quanti) return;
  const tutte=C.map((c,i)=>c.p?i:-1).filter(i=>i>=0);
  let meglio=null;
  for(let prova=0;prova<600;prova++){
    const d=[...tutte];
    for(let i=d.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[d[i],d[j]]=[d[j],d[i]];}
    const mani=s.order.map((id,k)=>d.slice(k*quanti,(k+1)*quanti));
    const spese=mani.map(m=>m.reduce((t,i)=>t+C[i].p,0));
    const intero=mani.some(m=>m.some(i=>C[i].t==='strada'&&gruppo(C[i].g).every(j=>m.includes(j))));
    const troppo=Math.max(0,Math.max(...spese)-(1500-RESTO_MINIMO)),scarto=Math.max(...spese)-Math.min(...spese);
    const voto=troppo*10+scarto+(intero?5000:0);
    if(!meglio||voto<meglio.voto) meglio={voto,mani,spese};
    if(!troppo&&!intero&&scarto<=250) break;
  }
  const quote={};
  s.order.forEach((id,k)=>{
    quote[id]=meglio.mani[k].sort((a,b)=>a-b);
    for(const i of quote[id]) s.props[i]={owner:id,houses:0,mort:false};
    byId(s,id).money-=meglio.spese[k];
  });
  ev(s,{t:'distribuisci',quote});
  s.order.forEach((id,k)=>scrivi(s,byId(s,id).name+' riceve '+quanti+' proprietà e paga '+meglio.spese[k]+' €.'));
}
function chiudiOrdine(s){
  if(!s.pending.every(x=>s.rolls[x])) return;
  const max=Math.max(...s.pending.map(x=>s.rolls[x]));
  const primi=s.pending.filter(x=>s.rolls[x]===max);
  if(primi.length>1){
    s.pending=primi;s.rolls={};
    scrivi(s,'Pareggio a '+max+'! Ritirano: '+primi.map(x=>byId(s,x).name).join(', ')+'.');return;
  }
  const ids=s.players.map(x=>x.id),k=ids.indexOf(primi[0]);
  s.order=ids.slice(k).concat(ids.slice(0,k));distribuisci(s);fotografa(s);s.turn=0;s.phase='play';s.step='roll';
  scrivi(s,'Inizia '+byId(s,primi[0]).name+'!');
}
