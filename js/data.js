
export const PEDINE=['macchina','motore','gatto','cane','trattore','pinguino','capra','moka','ape','cannolo','coppola','ficodindia'];
export const NOMI_PEDINE={macchina:'Macchina',motore:'Motore',gatto:'Gatto',cane:'Cane',trattore:'Trattore',pinguino:'Pinguino',capra:'Capra',moka:'Moka',ape:'Lapa',cannolo:'Cannolo',coppola:'Coppola',ficodindia:'Ficodindia',dado:'Dado'};
/* easter egg: tocca queste pedine in quest'ordine nella schermata iniziale */
export const SEGRETO=['gatto','cane','pinguino','trattore'];
export const MAX_CASE=32, MAX_ALBERGHI=12, PERSI_IN_PIAZZA=20;
export const PROFILI=['aggressivo','prudente','negoziatore'];
export const NOMI_BOT=['Turi','Ciccio','Peppe','Nino','Rosalia','Saro','Totò','Mimmo','Pina','Vito'];
export const COLORI=['#ff1f3d','#0077ff','#00c244','#a020f0','#ff7a00','#00c9c8','#ffcc00','#ff2bb0'];
export const GRUPPI=['#b0522a','#00bfff','#ff1f8f','#ff8000','#ff1f1f','#ffd500','#00c24a','#2a3cff'];
export const COSTO_CASA=[50,50,100,100,150,150,200,200];
const S=(n,g,p,r)=>({t:'strada',n,g,p,r});
const St=n=>({t:'siepe',n,p:200});
const So=n=>({t:'locale',n,p:150});
const X=(t,n,v)=>({t,n,v});
export const C=[
 X('via','VIA! +200 €'),
 S('Via Trieste',0,60,[2,10,30,90,160,250]), X('paese','Cose di Paese'),
 S('Via Torino',0,60,[4,20,60,180,320,450]), X('tassa','RossoTono',200),
 St('Prima Siepe'),
 S('Via Lombardia',1,100,[6,30,90,270,400,550]), X('imprevisto','Imprevisti'),
 S('Via Sardegna',1,100,[6,30,90,270,400,550]), S('Via Calabria',1,120,[8,40,100,300,450,600]),
 X('visita','Prigione'),
 S('Via Dante Alighieri',2,140,[10,50,150,450,625,750]), So('Loft Central Bar'),
 S('Via Giovanni Pascoli',2,140,[10,50,150,450,625,750]), S('Via Giacomo Leopardi',2,160,[12,60,180,500,700,900]),
 St('Seconda Siepe'),
 S('Via Giuseppe Mazzini',3,180,[14,70,200,550,750,950]), X('paese','Cose di Paese'),
 S('Via Giuseppe Garibaldi',3,180,[14,70,200,550,750,950]), S('Via Cavour',3,200,[16,80,220,600,800,1000]),
 X('piazza','Piazza Mercato'),
 S('Viale Ugo Foscolo',4,220,[18,90,250,700,875,1050]), X('imprevisto','Imprevisti'),
 S('Viale Giovanni Verga',4,220,[18,90,250,700,875,1050]), S('Viale Giosuè Carducci',4,240,[20,100,300,750,925,1100]),
 St('Terza Siepe'),
 S('Via Antonio Gramsci',5,260,[22,110,330,800,975,1150]), S('Via Piersanti Mattarella',5,260,[22,110,330,800,975,1150]),
 So('Pizzeria Stamu in chiazza'), S('Viale Aldo Moro',5,280,[24,120,360,850,1025,1200]),
 X('arresto','Vai in prigione'),
 S('Largo Madonna del Piraino',6,300,[26,130,390,900,1100,1275]), S('Piazza Giovanni Paolo II',6,300,[26,130,390,900,1100,1275]),
 X('paese','Cose di Paese'), S('Piazza della Ricostruzione',6,320,[28,150,450,1000,1200,1400]),
 St('Ultima Siepe'), X('imprevisto','Imprevisti'),
 S('Viale Regione Siciliana',7,350,[35,175,500,1100,1300,1500]), X('tassa','Tassa di lusso',100),
 S('Via Roma',7,400,[50,200,600,1400,1700,2000])
];
/* carte: [testo, azione, valore] */
export const MAZZI={
 imprevisto:[
  ['Corri fino al VIA! e incassa 200 €.','vai',0],
  ['Ti aspettano in Via Roma. Vacci subito.','vai',39],
  ['Appuntamento in Viale Ugo Foscolo.','vai',21],
  ['Passeggiata fino alla Prima Siepe.','vai',5],
  ['Voglia di pizza: vai da Stamu in chiazza.','vai',28],
  ['Hai perso il mazzo di chiavi: torna indietro di 3 caselle.','indietro',3],
  ['Ti hanno beccato sul motorino senza casco: in prigione!','prigione'],
  ['Multa per divieto di sosta: paga 15 €.','soldi',-15],
  ['Hai vinto al gratta e vinci: incassa 150 €.','soldi',150],
  ['Offri un giro a tutti: paga 20 € a ogni giocatore.','aTutti',20],
  ['Lavori di facciata: paga 25 € per casa e 100 € per albergo.','lavori',[25,100]],
  ['Conosci il maresciallo: tieni la carta per uscire di prigione.','libero']
 ],
 paese:[
  ['Buona vendemmia: incassa 100 €.','soldi',100],
  ['La nonna ti dà la busta: incassa 50 €.','soldi',50],
  ['È il tuo compleanno: ogni giocatore ti dà 10 €.','daTutti',10],
  ['Festa di San Giuseppe: paga 50 € per le offerte.','soldi',-50],
  ['Raccolta delle olive finita: incassa 100 €.','soldi',100],
  ['Bolletta arretrata: paga 100 €.','soldi',-100],
  ['Hai aiutato un vicino col trasloco: incassa 25 €.','soldi',25],
  ['Ti si è rotta la marmitta: paga 50 €.','soldi',-50],
  ['Rimborso dal Comune: incassa 200 €.','soldi',200],
  ['Torni al VIA! e incassi 200 €.','vai',0],
  ['Schiamazzi notturni: vai in prigione.','prigione'],
  ['Il sindaco garantisce per te: tieni la carta per uscire di prigione.','libero']
 ]
};


/* proprieta' distribuite all'inizio, in base al numero di giocatori */
export const INIZIALI={2:7,3:6,4:5,5:4,6:3,7:2,8:2};
export const RESTO_MINIMO=300;
