/* Nieuw spel bij het opstarten van de tv (bingo, medley of songtekst).
   Regel: is het lopende spel meer dan een uur geleden gestart, dan begint de tv altijd opnieuw in de lobby,
   ook als de pagina al die tijd open stond, en ongeacht ?key=... of andere parameters in de URL.
   Eén uitzondering: werd er de laatste 10 minuten nog gespeeld, dan was het een per ongeluk herladen
   pagina midden in een potje, en blijft de stand staan.
   Moet vóór het hoofdscript laden: het ruimt de opgeslagen spelstand op voordat die wordt ingelezen. */
(function(){
 const HOUR=3600e3,BUSY=10*60e3,now=Date.now();
 const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
 const seen=+get('tv_seen',0),started=+get('tv_started',0),act=+get('tv_act',0),forced=!!get('tv_fresh',0);
 const old=started>0&&now-started>HOUR&&now-act>BUSY;          // spel loopt al > 1 uur en er gebeurt niets meer
 const away=seen>0&&now-seen>HOUR;                               // tv een uur niet open geweest
 const stale=forced||old||away;
 if(stale){
  try{['tv_state','tv_fresh','tv_started','tv_act'].forEach(k=>localStorage.removeItem(k))}catch{}
  const l=get('tv_live',null);if(l)set('tv_live',{players:{},order:[],phase:'lobby',auto:l.auto,cats:l.cats,won:[],nextIdx:0});   // instellingen houden, spelers en stand weg
  const m=get('md_live',null);if(m)set('md_live',{cfg:m.cfg,phase:'lobby',players:{},order:[]});
  const t=get('tk_live',null);if(t)set('tk_live',{cfg:t.cfg,phase:'lobby',players:{},order:[]});
 }else if(!started){
  // spel van vóór deze regel: vanaf nu meten
  const l=get('tv_live',null),m=get('md_live',null),t=get('tk_live',null);
  if((l&&l.phase&&l.phase!=='lobby')||(m&&m.phase&&m.phase!=='lobby')||(t&&t.phase&&t.phase!=='lobby'))set('tv_started',now);
 }
 const beat=()=>{if(!document.hidden)set('tv_seen',Date.now())};beat();
 setInterval(beat,30000);
 let lastAct=Date.now(),wrote=0;
 const touch=()=>{lastAct=Date.now();if(lastAct-wrote>20000){wrote=lastAct;set('tv_act',lastAct)}};
 // pagina blijft open staan: zodra het spel ouder is dan een uur en er 10 minuten niets gebeurt, opnieuw beginnen
 const check=()=>{const st=+get('tv_started',0);if(st&&Date.now()-st>HOUR&&Date.now()-lastAct>BUSY){set('tv_fresh',1);location.reload();return true}return false};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)return;if(Date.now()-get('tv_seen',Date.now())>HOUR){set('tv_fresh',1);location.reload()}else{beat();check()}});
 window.FRESH={
  stale,                                    // true: na verbinden de oude spelers uit de kamer halen
  touch,                                    // iets gebeurd in het spel
  started(){set('tv_started',Date.now());touch()},   // nieuw spel gestart
  // scherm staat aan: een uur niets en niemand verbonden, of spel > 1 uur oud en 10 minuten stil: nieuw spel
  watch(busy){setInterval(()=>{if(check())return;if(Date.now()-lastAct>HOUR&&!busy()){set('tv_fresh',1);location.reload()}},60000)}
 };
 ['keydown','pointerdown'].forEach(e=>addEventListener(e,touch,{passive:true,capture:true}));
})();
