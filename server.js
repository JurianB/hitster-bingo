/* Hitster Live – lokale server (geen dependencies nodig). Start met: node server.js */
const http=require('http'),fs=require('fs'),path=require('path'),os=require('os'),crypto=require('crypto');
const PORT=+process.env.PORT||3000,PUB=path.join(__dirname,'public'),MAXP=+process.env.MAX_PLAYERS||25,TV_KEY=process.env.TV_KEY||'';
const ABC='ABCDEFGHJKLMNPQRSTUVWXYZ',rnd=()=>Array.from({length:4},()=>ABC[crypto.randomInt(24)]).join('');
const FIRST=(process.env.ROOM_CODE||'').toUpperCase();
const fails=new Map();   // ip -> {n,t}
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon','.webmanifest':'application/manifest+json'};

/* ---------- netwerkadres voor de QR-code ---------- */
function lanIPs(){
 const out=[];
 for(const [name,list] of Object.entries(os.networkInterfaces()))for(const i of list||[]){
  if(i.family!=='IPv4'||i.internal)continue;
  const a=i.address.split('.').map(Number);
  const priv=a[0]===10||(a[0]===192&&a[1]===168)||(a[0]===172&&a[1]>=16&&a[1]<=31);
  const virt=/vethernet|virtualbox|vmware|wsl|docker|vbox|hyper-v|loopback|tailscale|zerotier/i.test(name);
  out.push({ip:i.address,name,score:(priv?2:0)+(virt?-3:0)+(a[0]===192&&a[1]===168?1:0)});
 }
 return out.sort((x,y)=>y.score-x.score);
}

/* ---------- http ---------- */
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://x');let p=decodeURIComponent(u.pathname);
 if(p==='/api/info'){
  const ips=lanIPs();res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});
  return res.end(JSON.stringify({port:PORT,ips,rooms:rooms.size,players:[...rooms.values()].reduce((n,r)=>n+r.players.size,0)}));
 }
 const local=['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
 const keyOk=!TV_KEY||u.searchParams.get('key')===TV_KEY;
 if(p==='/')p=(local&&!process.env.RENDER&&!process.env.HOSTED)?'/tv.html':'/play.html';
 else if(p==='/tv'||p==='/tv.html'){if(!keyOk){res.writeHead(403,{'content-type':'text/plain; charset=utf-8'});return res.end('Tv-sleutel ontbreekt: open /tv?key=JOUW_SLEUTEL')}p='/tv.html'}
 else if(p==='/medley'||p==='/medley.html'){if(!keyOk){res.writeHead(403,{'content-type':'text/plain; charset=utf-8'});return res.end('Tv-sleutel ontbreekt: open /medley?key=JOUW_SLEUTEL')}p='/medley.html'}
 else if(p==='/tekst'||p==='/tekst.html'){if(!keyOk){res.writeHead(403,{'content-type':'text/plain; charset=utf-8'});return res.end('Tv-sleutel ontbreekt: open /tekst?key=JOUW_SLEUTEL')}p='/tekst.html'}
 else if(p==='/play'||p==='/join')p='/play.html';
 const f=path.normalize(path.join(PUB,p));
 if(!f.startsWith(PUB)){res.writeHead(403);return res.end('Forbidden')}
 fs.readFile(f,(err,buf)=>{
  if(err){res.writeHead(404,{'content-type':'text/plain'});return res.end('Niet gevonden')}
  res.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream','cache-control':'no-cache'});res.end(buf);
 });
});

/* ---------- websocket (RFC 6455, minimaal) ---------- */
const GUID='258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
function frame(op,payload){
 const b=Buffer.isBuffer(payload)?payload:Buffer.from(payload);const n=b.length;let h;
 if(n<126)h=Buffer.from([0x80|op,n]);
 else if(n<65536){h=Buffer.alloc(4);h[0]=0x80|op;h[1]=126;h.writeUInt16BE(n,2)}
 else{h=Buffer.alloc(10);h[0]=0x80|op;h[1]=127;h.writeBigUInt64BE(BigInt(n),2)}
 return Buffer.concat([h,b]);
}
class WS{
 constructor(sock){this.sock=sock;this.buf=Buffer.alloc(0);this.frag=[];this.alive=true;this.onmessage=null;this.onclose=null;this.closed=false;
  sock.on('data',d=>this.data(d));sock.on('close',()=>this.end());sock.on('error',()=>this.end());sock.setNoDelay(true)}
 send(obj){if(this.closed)return;try{this.sock.write(frame(1,typeof obj==='string'?obj:JSON.stringify(obj)))}catch(e){}}
 ping(){if(!this.closed)try{this.sock.write(frame(9,''))}catch(e){}}
 close(){if(this.closed)return;try{this.sock.write(frame(8,Buffer.alloc(0)))}catch(e){}this.sock.end();this.end()}
 end(){if(this.closed)return;this.closed=true;try{this.sock.destroy()}catch(e){}this.onclose&&this.onclose()}
 data(d){
  this.buf=Buffer.concat([this.buf,d]);
  for(;;){
   const b=this.buf;if(b.length<2)return;
   const fin=!!(b[0]&0x80),op=b[0]&15,masked=!!(b[1]&0x80);let len=b[1]&127,off=2;
   if(len===126){if(b.length<4)return;len=b.readUInt16BE(2);off=4}
   else if(len===127){if(b.length<10)return;len=Number(b.readBigUInt64BE(2));off=10}
   if(len>65536){return this.close()}
   const need=off+(masked?4:0)+len;if(b.length<need)return;
   let payload=b.subarray(off+(masked?4:0),need);
   if(masked){const m=b.subarray(off,off+4);payload=Buffer.from(payload);for(let i=0;i<payload.length;i++)payload[i]^=m[i&3]}
   this.buf=b.subarray(need);
   if(op===8){return this.close()}
   if(op===9){this.sock.write(frame(10,payload));continue}
   if(op===10){this.alive=true;continue}
   if(op===0||op===1){
    this.frag.push(payload);
    if(fin){const msg=Buffer.concat(this.frag).toString('utf8');this.frag=[];this.alive=true;try{this.onmessage&&this.onmessage(msg)}catch(e){console.error(e)}}
   }
  }
 }
}
server.on('upgrade',(req,sock)=>{
 const u=new URL(req.url,'http://x');
 if(u.pathname!=='/ws'||!req.headers['sec-websocket-key']){sock.destroy();return}
 const role=u.searchParams.get('role');
 if(role==='tv'&&TV_KEY&&u.searchParams.get('key')!==TV_KEY){sock.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');sock.destroy();return}
 const acc=crypto.createHash('sha1').update(req.headers['sec-websocket-key']+GUID).digest('base64');
 sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+acc+'\r\n\r\n');
 attach(new WS(sock),role,req.socket.remoteAddress,(u.searchParams.get('room')||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4));
});

/* ---------- kamers: server is alleen post (de tv beslist). Elke tv heeft een eigen kamer + roomcode ---------- */
const rooms=new Map();             // code -> {code,tv,players:Map(id->{ws,name,connected,remote}),idle}
const live=p=>p.connected&&!p.away;   // 'away': socket staat nog open, maar de telefoon is weg (scherm uit, andere app)
const roster=(r,av)=>[...r.players].map(([id,p])=>({id,name:p.name,connected:live(p),remote:!!p.remote,...(av&&p.av?{av:p.av}:{})}));
const cleanAv=v=>typeof v==='string'&&(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v)?v.length<=24000:v.length>0&&v.length<=8&&!/[<>&"']/.test(v))?v:'';
const toTV=(r,o)=>r.tv&&r.tv.send(o);
function newCode(){let c;do{c=(!rooms.size&&FIRST.length===4)?FIRST:rnd()}while(rooms.has(c));return c}
function getRoom(code){
 let r=code&&rooms.get(code);
 if(!r){const c=(code&&code.length===4)?code:newCode();r={code:c,tv:null,players:new Map(),idle:Date.now()};rooms.set(c,r)}
 return r;
}
function attach(ws,role,ip,want){
 if(role==='tv'){
  const r=getRoom(want);
  if(r.tv&&r.tv!==ws){r.tv.send({t:'replaced'});r.tv.close()}
  r.tv=ws;ws.send({t:'room',code:r.code});ws.send({t:'roster',players:roster(r,true)});
  for(const p of r.players.values())p.connected&&p.ws.send({t:'tv',on:true});
  ws.onclose=()=>{if(r.tv===ws){r.tv=null;r.idle=Date.now();for(const p of r.players.values())p.connected&&p.ws.send({t:'tv',on:false})}};
  ws.onmessage=m=>{
   let o;try{o=JSON.parse(m)}catch{return}
   if(o.t==='to'){const p=r.players.get(o.id);p&&p.connected&&p.ws.send({t:'msg',data:o.data})}
   else if(o.t==='all'){for(const p of r.players.values())p.connected&&p.ws.send({t:'msg',data:o.data})}
   else if(o.t==='kick'){const p=r.players.get(o.id);if(p){p.connected&&(p.ws.send({t:'kicked'}),p.ws.close());r.players.delete(o.id);toTV(r,{t:'roster',players:roster(r)})}}
   else if(o.t==='reset'){for(const [id,p] of r.players){p.connected&&(p.ws.send({t:'kicked',why:'newgame'}),p.ws.close())}r.players.clear();toTV(r,{t:'roster',players:[]})}
  };
  return;
 }
 /* speler */
 let id=null,r=null;
 ws.onmessage=m=>{
  let o;try{o=JSON.parse(m)}catch{return}
  if(o.t==='hello'){
   const f=fails.get(ip)||{n:0,t:Date.now()};if(Date.now()-f.t>600000){f.n=0;f.t=Date.now()}
   if(f.n>=8){ws.send({t:'badcode',locked:true});return ws.close()}
   const rm=rooms.get(String(o.code||'').trim().toUpperCase());
   if(!rm){f.n++;fails.set(ip,f);ws.send({t:'badcode'});return ws.close()}
   r=rm;
   id=String(o.id||'').slice(0,40)||crypto.randomUUID();
   const name=String(o.name||'Speler').slice(0,16)||'Speler';
   const old=r.players.get(id);
   if(!old&&r.players.size>=MAXP){ws.send({t:'full'});return ws.close()}
   if(old&&old.connected&&old.ws!==ws){old.ws.onclose=null;old.ws.send({t:'kicked',why:'elders'});old.ws.close()}
   const av=cleanAv(o.av)||(old&&old.av)||'';
   r.players.set(id,{ws,name,connected:true,away:false,hb:!!o.hb,seen:Date.now(),remote:!!o.remote,av});
   ws.send({t:'welcome',id,tv:!!r.tv});
   toTV(r,{t:old?'rejoin':'join',id,name,av,players:roster(r)});
  }else if(id){
   const me=r.players.get(id);
   if(me&&me.ws===ws){
    me.seen=Date.now();
    if(o.t==='away'){if(!me.away){me.away=true;toTV(r,{t:'leave',id,players:roster(r)})}return}
    if(me.away){me.away=false;toTV(r,{t:'rejoin',id,name:me.name,av:me.av,players:roster(r)})}   // weer terug: meteen melden
    if(o.t==='back')return;
   }
   if(o.t==='ping'){ws.send({t:'pong',c:o.c});return}
   if(o.t==='rename'){const p=r.players.get(id);if(p){p.name=String(o.name||'').slice(0,16)||p.name;toTV(r,{t:'roster',players:roster(r)})}}
   else if(o.t==='profile'){       // naam, avatar en woonkamer/op afstand wijzigen zonder opnieuw te verbinden
    const p=r.players.get(id);if(!p)return;
    if(typeof o.name==='string'){const n=o.name.trim().slice(0,16);if(n)p.name=n}
    if(o.av!==undefined){const a=o.av===''?'':cleanAv(o.av);if(a||o.av==='')p.av=a}
    if(typeof o.remote==='boolean')p.remote=o.remote;
    toTV(r,{t:'profile',id,name:p.name,av:p.av,remote:!!p.remote});
   }
   else if(o.t==='quit'){          // speler verlaat het spel zelf
    r.players.delete(id);ws.send({t:'bye'});toTV(r,{t:'quit',id,players:roster(r)});id=null;ws.close();
   }
   else toTV(r,{t:'msg',id,data:o});
  }
 };
 ws.onclose=()=>{const p=id&&r&&r.players.get(id);if(p&&p.ws===ws){const was=live(p);p.connected=false;p.away=false;r.idle=Date.now();if(was)toTV(r,{t:'leave',id,players:roster(r)})}};
}
/* offline vrijwel direct zien: telefoons sturen elke 2 s een hartslag; 5 s stil = weg */
const AWAY_MS=5000;
setInterval(()=>{
 const now=Date.now();
 for(const r of rooms.values())for(const [id,p] of r.players){
  if(p.connected&&p.hb&&!p.away&&now-p.seen>AWAY_MS){p.away=true;toTV(r,{t:'leave',id,players:roster(r)})}
 }
},1000);
setInterval(()=>{
 const all=[];for(const r of rooms.values()){r.tv&&all.push(r.tv);for(const p of r.players.values())p.connected&&all.push(p.ws)}
 for(const [c,r] of rooms)if(!r.tv&&![...r.players.values()].some(p=>p.connected)&&Date.now()-r.idle>6*3600e3)rooms.delete(c);
 for(const ws of all){if(!ws.alive){ws.end();continue}ws.alive=false;ws.ping()}
},5000);

server.listen(PORT,'0.0.0.0',()=>{
 const ips=lanIPs();
 console.log('\n  🎵  HITSTER LIVE draait\n');
 console.log('  Roomcode:              verschijnt op elke tv (elke tv = eigen kamer)');
 console.log('  Tv (open op deze pc):  http://localhost:'+PORT+'/');
 console.log('  Telefoons joinen via:  '+(ips[0]?'http://'+ips[0].ip+':'+PORT+'/play':'(geen netwerk gevonden)'));
 if(ips.length>1)console.log('  Andere adressen:       '+ips.slice(1).map(i=>i.ip+' ('+i.name+')').join(', '));
 console.log('\n  Stoppen: Ctrl+C\n');
 if(process.env.OPEN_BROWSER||process.argv.includes('--open')){
  const url='http://localhost:'+PORT+'/',cp=require('child_process');
  try{
   if(process.platform==='win32')cp.exec('start "" "'+url+'"');
   else if(process.platform==='darwin')cp.exec('open "'+url+'"');
   else cp.exec('xdg-open "'+url+'"');
  }catch(e){}
 }
});
