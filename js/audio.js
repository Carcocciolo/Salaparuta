/* Suoni sintetizzati al volo con la Web Audio API: nessun file audio. */
let ctx=null,master=null,rumore=null,muto=false;
try{muto=localStorage.getItem('sp-muto')==='1';}catch(e){}

function pronto(){
  if(muto) return null;
  try{
    if(!ctx){
      ctx=new (window.AudioContext||window.webkitAudioContext)();
      master=ctx.createGain();master.gain.value=.5;master.connect(ctx.destination);
      rumore=ctx.createBuffer(1,ctx.sampleRate*.3,ctx.sampleRate);
      const d=rumore.getChannelData(0);for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
    }
    if(ctx.state==='suspended') ctx.resume();
  }catch(e){return null;}
  return ctx;
}
/* una nota con attacco rapido e coda */
function nota(f,quando=0,durata=.2,tipo='sine',vol=.3,fine){
  const c=pronto();if(!c) return;
  const t=c.currentTime+quando,o=c.createOscillator(),g=c.createGain();
  o.type=tipo;o.frequency.setValueAtTime(f,t);if(fine) o.frequency.exponentialRampToValueAtTime(fine,t+durata);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+durata);
  o.connect(g).connect(master);o.start(t);o.stop(t+durata+.02);
}
/* colpo secco: rumore filtrato, per legno e passi */
function colpo(quando,freq,vol=.4,durata=.06){
  const c=pronto();if(!c) return;
  const t=c.currentTime+quando,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
  s.buffer=rumore;f.type='bandpass';f.frequency.value=freq*(.85+Math.random()*.3);f.Q.value=4;
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+durata);
  s.connect(f).connect(g).connect(master);s.start(t);s.stop(t+durata+.02);
}
export const suoni={
  rimbalzo(forza=1){colpo(0,900,.9*forza,.07);colpo(.035,1500,.5*forza,.05);nota(150,0,.08,'sine',.25*forza);},
  passo(){colpo(0,1900,.35,.04);nota(420,0,.05,'triangle',.08);},
  monete(incasso){for(let k=0;k<4;k++){const f=(incasso?1800:1400)+k*(incasso?170:-110);nota(f,k*.055,.16,'square',.06);nota(f*1.5,k*.055,.1,'sine',.07);}},
  acquisto(){[523,659,784,1047].forEach((f,k)=>nota(f,k*.07,.7,'triangle',.22));},
  costruzione(){[0,.11,.22].forEach(t=>colpo(t,700,.8,.08));nota(880,.33,.35,'triangle',.2);},
  prigione(){nota(330,0,.25,'sawtooth',.18,260);nota(262,.24,.25,'sawtooth',.18,196);nota(196,.48,.6,'sawtooth',.2,98);},
  tassa(){nota(392,0,.14,'square',.12);nota(370,.16,.14,'square',.12);nota(349,.32,.45,'square',.12,300);},
  carta(){colpo(0,3200,.35,.12);nota(988,.06,.2,'sine',.15);},
  turno(){nota(880,0,.25,'sine',.25);nota(1319,.13,.4,'sine',.2);},
  vittoria(){[523,523,523,659,784,659,784,1047].forEach((f,k)=>nota(f,k*.13,.4,'triangle',.25));}
};
export const eMuto=()=>muto;
export function cambiaMuto(){muto=!muto;try{localStorage.setItem('sp-muto',muto?'1':'0');}catch(e){}if(!muto) suoni.turno();return muto;}
/* i browser permettono il suono solo dopo un tocco */
addEventListener('pointerdown',()=>pronto(),{once:true});
