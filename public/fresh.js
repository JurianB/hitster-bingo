/* Een uur niet open geweest (bingo of medley)? Dan altijd een nieuw spel met de lobby als startscherm.
   Moet vóór het hoofdscript laden: het ruimt de opgeslagen spelstand op voordat die wordt ingelezen. */
(function(){
 const HOUR=3600e3,get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
 const seen=+get('tv_seen',0),forced=!!get('tv_fresh',0),stale=forced||(seen>0&&Date.now()-seen>HOUR);
 if(stale){
  try{localStorage.removeItem('tv_state');localStorage.removeItem('tv_fresh')}catch{}
  const l=get('tv_live',null);if(l)set('tv_live',{players:{},order:[],phase:'lobby',auto:l.auto,cats:l.cats,won:[],nextIdx:0});   // instellingen houden, spelers en stand weg
  const m=get('md_live',null);if(m)set('md_live',{cfg:m.cfg,phase:'lobby',players:{},order:[]});
 }
 const beat=()=>{if(!document.hidden)set('tv_seen',Date.now())};beat();
 setInterval(beat,30000);
 // tabblad een uur op de achtergrond geweest: opnieuw laden geeft een nieuw spel
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-get('tv_seen',Date.now())>HOUR)location.reload();else beat()});
 let act=Date.now();
 window.FRESH={
  stale,                                   // true: na verbinden de oude spelers uit de kamer halen
  touch(){act=Date.now()},                 // iets gebeurd in het spel
  // scherm staat aan maar er gebeurt een uur niets en niemand is verbonden: nieuw spel
  watch(busy){setInterval(()=>{if(Date.now()-act>HOUR&&!busy()){set('tv_fresh',1);location.reload()}},60000)}
 };
 ['keydown','pointerdown'].forEach(e=>addEventListener(e,()=>{act=Date.now()},{passive:true,capture:true}));
})();
