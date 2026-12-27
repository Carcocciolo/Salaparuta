/* Stanze online con PeerJS. Chi crea la stanza tiene lo stato; gli altri mandano mosse. */
import {byId,azione,aggiungi} from './engine.js?v=10';
import {PEDINE} from './data.js?v=10';

const PREFISSO='salaparuta-gioco-v2-';
export const codiceNuovo=()=>Array.from({length:5},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random()*32)]).join('');

export function ospita(stato,{cambiato,avviso,ping=()=>{}}){
  const conns=new Map();let peer;
  function apri(){
    avviso('Apro la stanza…');
    peer=new window.Peer(PREFISSO+stato.code);
    peer.on('open',()=>{avviso('');cambiato();navigator.wakeLock?.request('screen').catch(()=>{});});
    peer.on('connection',c=>{
      let pid=null;
      c.on('data',d=>{
        if(d.k==='ciao'){
          const nome=String(d.name||'').trim().slice(0,14);
          let p=byId(stato,d.id)||stato.players.find(x=>!x.online&&!x.bot&&x.name.toLowerCase()===nome.toLowerCase());
          if(!p){
            const pedina=PEDINE.includes(d.pawn)||d.pawn==='dado'?d.pawn:PEDINE[0];
            const err=!nome?'Scrivi un nome.':stato.phase!=='lobby'?'Partita già iniziata. Per rientrare usa lo stesso nome di prima.':aggiungi(stato,d.id,nome,pedina);
            if(err){c.send({k:'no',err});return;}
            p=byId(stato,d.id);
          }
          pid=p.id;p.online=true;c.visto=Date.now();
          const vecchia=conns.get(pid);conns.set(pid,c);if(vecchia&&vecchia!==c) vecchia.close();
          c.send({k:'sei',id:pid});cambiato();
        } else if(pid&&conns.get(pid)===c){
          c.visto=Date.now();
          const p=byId(stato,pid);
          if(p&&!p.online){p.online=true;cambiato();}
          if(d.k==='azione'){azione(stato,pid,d.m,false);cambiato();}
          if(d.k==='ping'){c.send({k:'pong',t:d.t});if(p&&d.lat!=null){p.lat=d.lat;ping();}}
        }
      });
      c.on('close',()=>{const p=pid&&byId(stato,pid);if(p&&conns.get(pid)===c){p.online=false;cambiato();}});
    });
    peer.on('disconnected',()=>setTimeout(()=>{if(!peer.destroyed) peer.reconnect();},2000));
    peer.on('error',e=>{
      if(e.type==='unavailable-id'){avviso('Stanza ancora occupata, riprovo…');peer.destroy();setTimeout(apri,4000);}
      else avviso('Problema di rete: '+e.type);
    });
  }
  apri();
  setInterval(()=>{
    let muto=false;
    conns.forEach((c,id)=>{const p=byId(stato,id);if(p&&p.online&&Date.now()-c.visto>20000){p.online=false;muto=true;}});
    if(muto) cambiato();
  },4000);
  return {diffondi:()=>conns.forEach(c=>{if(c.open) c.send({k:'stato',stato});})};
}

export function entra(code,{id,name,pawn},{stato,benvenuto,avviso,ping=()=>{}}){
  let peer,conn,ultimo=0,dentro=false,mioId=id,lat=null;
  const batti=()=>{if(conn?.open) conn.send({k:'ping',t:performance.now(),lat});};
  function collega(){
    peer?.destroy();
    peer=new window.Peer();ultimo=Date.now();
    peer.on('open',()=>{
      conn=peer.connect(PREFISSO+code,{reliable:true});
      conn.on('open',()=>conn.send({k:'ciao',id:mioId,name,pawn}));
      conn.on('data',d=>{
        ultimo=Date.now();
        if(d.k==='pong'&&d.t){lat=Math.round(performance.now()-d.t);ping(lat);}
        if(d.k==='sei'){mioId=d.id;dentro=true;avviso('');benvenuto(mioId);batti();}
        if(d.k==='stato'){avviso('');stato(d.stato);}
        if(d.k==='no'){dentro=false;conn=null;avviso(d.err);}
      });
    });
    peer.on('error',e=>{if(!dentro) avviso(e.type==='peer-unavailable'?'Nessuna stanza con questo codice.':'Problema di rete: '+e.type);});
  }
  avviso('Mi collego…');collega();
  setInterval(()=>{
    if(!dentro) return;
    batti();
    if(Date.now()-ultimo>15000){avviso('Collegamento perso con chi ospita, riprovo…');collega();}
  },4000);
  return {invia:m=>{if(conn?.open) conn.send({k:'azione',m});},chiudi:()=>{dentro=false;peer?.destroy();}};
}

