import {C,COSTO_CASA} from './data.js?v=13';
import {vivi,byId,diTurno,gruppo,senzaCase,puoCostruire,puoDemolire,scambioValido,inDebito} from './engine.js?v=13';

/* riserva: contanti da tenere; asta: quanto si spinge; margine: soldi in piu' prima di costruire;
   attesa: eventi fra due proposte; premio: quanto offre negli scambi; soglia: guadagno minimo per accettare */
const STILI={
  aggressivo:{riserva:60,asta:1.2,margine:20,attesa:110,premio:2.4,soglia:1.12},
  prudente:{riserva:320,asta:.72,margine:260,attesa:240,premio:2.1,soglia:1.35},
  negoziatore:{riserva:160,asta:.95,margine:90,attesa:55,premio:2.3,soglia:1.06}
};
const stile=p=>STILI[p.profilo]||STILI.negoziatore;
const mie=(s,id)=>Object.keys(s.props).map(Number).filter(i=>s.props[i].owner===id);
/* quanto vale per un bot la casella i */
function valore(s,id,i){
  const c=C[i];
  if(c.t!=='strada'){const n=mie(s,id).filter(j=>j!==i&&C[j].t===c.t).length;return c.p*(1+n*0.35);}
  const altre=gruppo(c.g).filter(j=>j!==i);
  const n=altre.filter(j=>s.props[j]&&s.props[j].owner===id).length;
  if(n===altre.length) return c.p*2.2;
  return c.p*(1+n*0.3);
}
function offertaScambio(s,p){
  if(s.trade||(p.ultimoScambio&&s.seq-p.ultimoScambio<stile(p).attesa)) return null;
  for(let g=0;g<8;g++){
    const gr=gruppo(g),manca=gr.filter(i=>!s.props[i]||s.props[i].owner!==p.id);
    if(manca.length!==1) continue;
    const i=manca[0],pr=s.props[i];if(!pr||!senzaCase(s,i)) continue;
    const prezzo=Math.round(C[i].p*(stile(p).premio+Math.random()*0.6));
    if(p.money-prezzo<stile(p).riserva) continue;
    p.ultimoScambio=s.seq;
    return {a:'proponi',to:pr.owner,give:[],get:[i],moneyGive:prezzo,moneyGet:0};
  }
  return null;
}
function accetta(s,t){
  const io=t.to;
  const entra=t.give.reduce((a,i)=>a+valore(s,io,i),t.moneyGive);
  const esce=t.get.reduce((a,i)=>{
    const c=C[i];let v=valore(s,io,i);
    /* non regalare l'ultima via di un colore */
    if(c.t==='strada'&&gruppo(c.g).filter(j=>j!==i).every(j=>s.props[j]&&s.props[j].owner===t.from)) v+=c.p*0.8;
    return a+v;
  },t.moneyGet);
  return entra>=esce*stile(byId(s,io)).soglia;
}
/* restituisce la prossima mossa di un bot: {id,m} oppure null */
export function mossaBot(s){
  if(s.phase==='order'){
    const id=s.pending.find(x=>byId(s,x).bot&&!s.rolls[x]);
    return id?{id,m:{a:'tira'}}:null;
  }
  if(s.phase!=='play') return null;
  if(s.trade){
    const b=byId(s,s.trade.to);
    return b.bot?{id:b.id,m:{a:'rispondi',ok:scambioValido(s,s.trade)&&accetta(s,s.trade)}}:null;
  }
  const d=inDebito(s);
  if(d){
    if(!d.bot) return null;
    const l=mie(s,d.id);
    const casa=l.find(i=>puoDemolire(s,d.id,i));
    if(casa!==undefined) return {id:d.id,m:{a:'demolisci',i:casa}};
    const ip=l.filter(i=>!s.props[i].mort&&senzaCase(s,i)).sort((a,b)=>valore(s,d.id,a)-valore(s,d.id,b))[0];
    if(ip!==undefined) return {id:d.id,m:{a:'ipoteca',i:ip}};
    return {id:d.id,m:{a:'fallisci'}};
  }
  if(s.auction){
    const a=s.auction;
    const id=a.active.find(x=>byId(s,x).bot&&x!==a.lead);
    if(!id) return null;
    const p=byId(s,id),tetto=Math.min(p.money-60,Math.round(valore(s,id,a.i)*stile(p).asta));
    const v=[50,10,1].find(v=>a.bid+v<=tetto);
    return {id,m:v?{a:'offri',v:a.bid+60<tetto?v:Math.min(v,10)}:{a:'lascia'}};
  }
  const p=diTurno(s);
  if(!p.bot) return null;
  const m=x=>({id:p.id,m:x});
  if(s.step==='buy'){
    const c=C[p.pos],serve=valore(s,p.id,p.pos)>c.p*1.5?20:stile(p).riserva;
    return m({a:p.money-c.p>=serve?'compra':'asta'});
  }
  const casa=mie(s,p.id).filter(i=>puoCostruire(s,p.id,i)&&p.money-COSTO_CASA[C[i].g]>=stile(p).riserva+stile(p).margine)
    .sort((a,b)=>C[b].g-C[a].g)[0];
  if(casa!==undefined) return m({a:'costruisci',i:casa});
  const ip=mie(s,p.id).find(i=>s.props[i].mort&&p.money>C[i].p+350);
  if(ip!==undefined) return m({a:'riscatta',i:ip});
  const t=offertaScambio(s,p);
  if(t) return m(t);
  if(s.step==='roll'){
    if(p.inJail&&p.cards) return m({a:'carta'});
    if(p.inJail&&p.money>350&&Object.keys(s.props).length<20) return m({a:'cauzione'});
    return m({a:'tira'});
  }
  return m({a:'fine'});
}
