/* Scritte in stile "gioco da festa": numeri cicciotti col bordo, stelle e raggi, monete. */
export const CICCIO='"Lilita One", "Arial Rounded MT Bold", sans-serif';

/* testo con ombra, bordo scuro, bordo bianco e riempimento sfumato */
export function scritta(x,testo,cx,cy,px,alto,basso,max){
  x.save();x.font=`${px}px ${CICCIO}`;x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';
  const l=x.measureText(testo).width;
  if(max&&l>max){x.translate(cx,cy);x.scale(max/l,max/l);x.translate(-cx,-cy);}
  x.fillStyle='rgba(10,30,80,.35)';x.strokeStyle='rgba(10,30,80,.35)';x.lineWidth=px*.3;x.strokeText(testo,cx,cy+px*.1);
  x.strokeStyle='#12306b';x.lineWidth=px*.28;x.strokeText(testo,cx,cy);
  x.strokeStyle='#fff';x.lineWidth=px*.14;x.strokeText(testo,cx,cy);
  const g=x.createLinearGradient(0,cy-px*.4,0,cy+px*.4);g.addColorStop(0,alto);g.addColorStop(1,basso);
  x.fillStyle=g;x.fillText(testo,cx,cy);
  x.restore();
}
export function stella(x,cx,cy,r,punte,interno,colore){
  x.beginPath();
  for(let k=0;k<punte*2;k++){
    const a=k*Math.PI/punte-Math.PI/2,q=k%2?r*interno:r;
    x[k?'lineTo':'moveTo'](cx+Math.cos(a)*q,cy+Math.sin(a)*q);
  }
  x.closePath();x.fillStyle=colore;x.fill();
}
export function moneta(x,cx,cy,r){
  const g=x.createRadialGradient(cx-r*.3,cy-r*.3,r*.1,cx,cy,r);g.addColorStop(0,'#fff3a0');g.addColorStop(1,'#ffb300');
  x.beginPath();x.arc(cx,cy,r,0,7);x.fillStyle=g;x.fill();x.lineWidth=r*.16;x.strokeStyle='#a85d00';x.stroke();
  x.beginPath();x.arc(cx,cy,r*.68,0,7);x.lineWidth=r*.09;x.strokeStyle='#d98a00';x.stroke();
  x.fillStyle='#a85d00';x.font=`${r*1.15}px ${CICCIO}`;x.textAlign='center';x.textBaseline='middle';x.fillText('€',cx,cy+r*.06);
}
