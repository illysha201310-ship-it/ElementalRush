// node sim.js <папка игры> <режим> [n] — безголовая симуляция забегов
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=process.argv[2],mode=process.argv[3]||'runs',N=+(process.argv[4]||8),META_LV=JSON.parse(process.argv[5]||'{}');
let seed=+(process.env.SEED||1);const rand=()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const grad={addColorStop(){}};const ctxP=function(){};const ctx=new Proxy({canvas:{}},{get:(t,k)=>k in t?t[k]:/Gradient/.test(k)?()=>grad:k==='measureText'?()=>({width:10}):()=>{},set:(t,k,v)=>{t[k]=v;return true}});
const el=()=>({getContext:()=>ctx,style:{},addEventListener(){},width:0,height:0});
const timers=[];const g={console:{log(){},error:console.error},performance:{now:()=>Date.now()},navigator:{language:'ru',userAgent:'x',maxTouchPoints:0},location:{search:'',protocol:'file:'},localStorage:{d:{},getItem(k){return k in this.d?this.d[k]:null},setItem(k,v){this.d[k]=v}},
 document:{getElementById:()=>el(),createElement:()=>el(),addEventListener(){},hidden:false,documentElement:{}},CanvasRenderingContext2D:function(){},requestAnimationFrame(){},getComputedStyle:()=>({}),screen:{},innerWidth:1280,innerHeight:720,devicePixelRatio:1,Path2D:function(){},addEventListener(){},matchMedia:()=>({matches:false}),URLSearchParams,setTimeout:(f,ms)=>{timers.push([g.__t+ms/1000,f])},clearTimeout(){},__t:0,Promise};
g.window=g;g.CanvasRenderingContext2D.prototype={arc(){},ellipse(){}};const C=vm.createContext(g);vm.runInContext('Math.random=__r',Object.assign(C,{__r:rand}));
const files=[...fs.readFileSync(path.join(dir,'index.html'),'utf8').matchAll(/src="(js\/[^"?]+)/g)].map(m=>m[1]);for(const f of files)vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),C,{filename:f});
g.__timers=timers;g.__ENV=process.env;g.__log=(...a)=>console.log(...a);g.__META=META_LV;
vm.runInContext(`
makeGround=()=>({});if('${process.env.DD||''}'){const [a,b,h,q,z]='${process.env.DD||''}'.split(',').map(Number);DIFF.dmg=(f)=>a+f*b;DIFF.bossDmg=(f)=>1.1+f*z;DIFF.hp=(f,w)=>Math.pow(1+f*h,q)*(1+w*.03)}burst=()=>{};
var STAT={dmg:{},taken:{}};
CFG.device='pc';CFG.sound=0;Ads.interstitial=()=>({then(f){f()}});
for(const [k,fn] of [['abilityTick',abilityTick]]){}
var CUR=null;const _ab=abilityTick;abilityTick=function(a,dt){const o=CUR;CUR=a.id;_ab(a,dt);CUR=o};
const _ba=basicAttack;basicAttack=function(dt){const o=CUR;CUR='basic';_ba(dt);CUR=o};
const _push=Array.prototype.push;function tag(arr){arr.push=function(...x){for(const q of x)if(q&&typeof q==='object'&&!q.src)q.src=CUR;return _push.apply(this,x)}}
const _he=hitEnemy;hitEnemy=function(e,d,o){const h=e.hp;const r=_he(e,d,o);const s=o&&o.rx?'РЕАКЦИИ':o&&o.basic?'basic':(o&&o.src&&o.src.id)||CUR||(o&&o.el?'волны':'other');STAT.dmg[s]=(STAT.dmg[s]||0)+Math.min(h,Math.max(0,h-e.hp));return r};
const _hp=hurtPlayer;hurtPlayer=function(d,...z){const h=GS.player.hp;_hp(d,...z);const l=h-GS.player.hp;if(l>0){STAT.taken[GS.floor.fi]=(STAT.taken[GS.floor.fi]||0)+l;STAT.hits=(STAT.hits||0)+1}};
function step(dt){__t+=dt;for(let i=__timers.length-1;i>=0;i--)if(__timers[i][0]<=__t){const f=__timers[i][1];__timers.splice(i,1);f()}update(dt)}
function threat(x,y){const p=GS.player;let c=0;
 for(const e of GS.enemies){const d=Math.hypot(e.x-x,e.y-y)-e.r-p.r;const soft=e.boss?150:85;if(d<soft)c+=(soft-d)/soft*(d<18?6:2)}
 for(const q of GS.projs)if(!q.friendly){for(const t of [.1,.25,.4]){const d=Math.hypot(q.x+q.vx*t-x,q.y+q.vy*t-(y-20));if(d<q.r+p.r+14)c+=2.5}}
 for(const s of GS.strikes)if(s.enemy&&!s.done){const d=Math.hypot(s.x-x,s.y-y);if(d<s.r+p.r+8)c+=3}
 for(const h of GS.haz||[]){const dx=x-h.x,dy=y-h.y;if(h.type==='rot')for(let i=0;i<h.n;i++){const a=h.a+h.w*.25+i/h.n*6.283,u=dx*Math.cos(a)+dy*Math.sin(a),v=Math.abs(-dx*Math.sin(a)+dy*Math.cos(a));if(u>0&&u<h.len&&v<50)c+=3}else if(h.type==='sweep'){const q=h.ax==='x'?x:y,o=h.ax==='x'?y:x,k=(q-h.pos)*h.dir;if(k>-20&&k<190)c+=Math.max(0,Math.abs(o-h.gap)-h.gs/2+20)/90}else{const k=Math.hypot(dx,dy)-h.r;if(Math.abs(k-40)<40)c+=1.5}}
 for(const z of GS.zones)if(z.enemy){const d=Math.hypot(z.x-x,z.y-y);if(d<z.r+p.r)c+=3}
 const m=GS.cur;if(m){for(const o of m.obst||[])if(o.type==='spikes'&&x>o.x-10&&x<o.x+o.w+10&&y>o.y-10&&y<o.y+o.h+10)c+=5;const ex=Math.min(x-m.x,m.x+m.w-x,y-m.y,m.y+m.h-y);if(ex<130)c+=(130-ex)/130*1.2}
 return c}
var gD=null,gT=0,gK=null;function goal(){const F=GS.floor,p=GS.player;if(gD&&GS.time<gT&&gK&&gK.F===F&&Math.hypot(gK.x-p.x,gK.y-p.y)>50)return gD;gT=GS.time+4;
 const c=[];for(const m of F.rooms){if(m===F.boss||flowAt(F,F.start,m.cx,m.cy)<0)continue;if(m.chest&&!m.chest.open)c.push([m.cx,m.cy,.2]);if(m.kind==='treasure'&&!m.pedestals[0].taken)c.push([m.pedestals[0].x,m.pedestals[0].y,.6]);if(m.kind==='well'&&!m.used&&p.hp<p.maxhp*.5)c.push([m.cx,m.cy+50,.3]);if(m.kind==='altar'&&!m.used&&p.hp>p.maxhp*.7)c.push([m.cx,m.cy+60,.8]);if(m.state!=='clear'&&!F.portal)c.push([m.cx,m.cy,m.lair?1:1.1])}
 if(F.boss.pedestals&&!F.boss.pedestals[0].taken)c.push([F.boss.pedestals[0].x,F.boss.pedestals[0].y,.1]);if(!c.length||F.portal){const t=nextTarget();if(t&&!(F.portal&&c.some(q=>q[2]<.7)))c.push([t.x,t.y,1])}
 const D=flood(F,p.x,p.y,1e9);const b=c.map(q=>[flowAt(F,D,q[0],q[1]),q]).filter(q=>q[0]>=0).sort((a,b)=>a[0]*a[1][2]-b[0]*b[1][2])[0];if(!b)return null;gK={F,x:b[1][0],y:b[1][1]};return gD=flood(F,gK.x,gK.y,1e9)}
var rT=0,mv=[0,0];
function bot(dt,skill){const p=GS.player;rT-=dt;if(rT<=0){rT=${+(process.env.REACT||.16)};
  const near=nearestEnemy(p.x,p.y,GS.boss?1500:560),melee=p.cls==='warrior'||p.cls==='duelist',want=${process.env.KITE?'260':'melee?(near&&near.boss?95:70):230'};let best=1e9,bm=[0,0];
  for(let i=0;i<13;i++){const a=i/12*6.283,m=i===12?[0,0]:[Math.cos(a),Math.sin(a)];const L=p.speed*.3,x=p.x+m[0]*L,y=p.y+m[1]*L;if(!walkable(x,y,p.r))continue;let c=threat(x,y)*(skill)+rnd(0,.5);
   if(!near){const d=goal();if(d){const u=flowDir(GS.floor,d,p.x,p.y);if(u)c-=(m[0]*u[0]+m[1]*u[1])*1.6}}
   if(near){const d=Math.hypot(near.x-x,near.y-y)-near.r;c+=Math.abs(d-want)/220}
   for(const g of GS.gems){const d=Math.hypot(g.x-x,g.y-y);if(d<200){c-=.0006*(200-d)}}
   if(c<best){best=c;bm=m}}mv=bm;
  if(threat(p.x,p.y)>5&&p.charges>0&&Math.random()<.35*skill)IN.dash=true;
  if(near){IN.mx=(near.x-GS.cam.x)+rnd(-25,25);IN.my=(near.y-near.r*.5-GS.cam.y)+rnd(-25,25)}}
 IN.keys.KeyA=mv[0]<-.35;IN.keys.KeyD=mv[0]>.35;IN.keys.KeyW=mv[1]<-.35;IN.keys.KeyS=mv[1]>.35}
function cards(){const v=GS.cards.map((c,i)=>[(c.type==='unlock'?5:c.type==='elem'?(c.rar===2?4:c.rar===1?3.4:2.4):c.type==='perk'?2.3:2.1)+Math.random()*1.6,i]).sort((a,b)=>b[0]-a[0]);chooseCard(v[0][1])}
function run(cls,skill,maxT=+(__ENV.MAXT||3000)){for(const k in localStorage.d)delete localStorage.d[k];SAVE.set('storySeen',true);SAVE.set('runs',5);if(Object.keys(__META).length)for(const k in __META)SAVE.set(k,__META[k]);STAT={dmg:{},taken:{}};newGame(cls);const fl=[];let f0=0,lastF=0,lastHp=0,idle=0;
 for(const k of ['projs','zones','strikes','summons'])tag(GS[k]);
 while(GS.time<maxT){if(GS.mode==='cards'){GS.cardT=1;cards();continue}if(GS.mode==='descent'){finishDescent();continue}if(GS.mode!=='play')break;
  const F=GS.floor,p=GS.player;if(F.fi!==lastF){fl.push(Math.round(GS.time-f0));f0=GS.time;lastF=F.fi;for(const k of ['projs','zones','strikes','summons'])tag(GS[k])}
  GS.near&&!(GS.near.wep&&Math.random()<.97)&&(!/алтар/i.test(GS.near.label)||p.hp>p.maxhp*.7)&&interact();if(GS.mode!=='play')continue;if((p.ult||0)>=100&&GS.enemies.filter(e=>!e.hid&&Math.hypot(e.x-p.x,e.y-p.y)<420).length>(GS.boss?0:5))doUlt();
  if(GS.time-f0>(+__ENV.STUCK||420)){const n=nearestEnemy(p.x,p.y,560);__log('ЗАСТРЯЛ эт',F.fi+1,F.bid,'место',(roomAt(p.x,p.y)||{}).kind,[p.x|0,p.y|0],'цель',gK&&[gK.x|0,gK.y|0],'печати',F.seals+'/'+F.need,'босс',!!GS.boss,'враг',n&&[n.kind,n.x|0,n.y|0,n.hp|0,n.sleep],'логова',F.rooms.filter(m=>m.lair).map(m=>m.state+':'+(m.camp?m.camp.left:'-')+':'+(m.camp&&m.camp.awake)).join(' '),'вход',walkable(p.x,p.y,p.r));break}
  bot(1/30,skill);step(1/30);}
 fl.push(Math.round(GS.time-f0));return{cls,mode:GS.mode,floor:GS.floor.fi+1,boss:!!GS.boss,lvl:GS.player.lvl,T:Math.round(GS.time),fl,dm:+GS.player.dmgMult.toFixed(1),taken:STAT.taken,kills:GS.kills,rx:GS.rxCount,ars:ARSENAL.all().length,wep:GS.player.weps.map(w=>w.k?w.k+w.star:'своё').join('+'),heat:Math.floor(GS.heat),sparks:GS.runSparks||0,dmg:STAT.dmg}}
`,C);
if(mode==='runs'){const cl=process.env.CLS?[process.env.CLS]:['warrior','archer','mage','duelist'],all=[];const sk=+(process.env.SKILL||1);for(let i=0;i<N;i++){const r=vm.runInContext(`run('${cl[i%cl.length]}',${sk})`,C);all.push(r);const top=Object.entries(r.dmg).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([k,v])=>k+':'+Math.round(v/1000)+'k').join(' ');console.log(r.cls.padEnd(8),r.mode,'эт',r.floor,r.boss?'босс':'','ур',r.lvl,'t',r.T,'fl',r.fl.join('/'),'x'+r.dm,'искры',r.sparks,'убито',r.kills,'реакций',r.rx,r.wep,'угроза',r.heat,'урон',Object.entries(r.taken).map(([k,v])=>Math.round(v)).join('/'),'|',top)}
 const M=a=>a.reduce((x,y)=>x+y,0)/a.length;console.log('СРЕДНЕЕ этаж',M(all.map(r=>r.floor)).toFixed(1),'побед',all.filter(r=>r.mode==='win').length+'/'+N,'по классам',cl.map(c=>c+' '+M(all.filter(r=>r.cls===c).map(r=>r.floor)).toFixed(1)).join(', '))}
if(mode==='dps'){ // урон/с каждой способности: ур.1 и ур.5 по толпе и по боссу
 const rows=vm.runInContext(`(()=>{const out=[];CFG.device='pc';for(const r of DATA.recipes){const row=[r.id,recElems(r).length];for(const boss of [0,1]){newGame('mage');chooseCard(0);GS.mode='play';GS.cardQueue=[];const p=GS.player;p.counts={};GS.branches=[];const a=makeAbility(recElems(r));GS.abilities=[a];p.dmgMult=1;p.crit=0;p.stunChance=0;p.lifesteal=0;p.cdr=1;p.charges=0;refreshAbility(a);basicAttack=()=>{};let D=0;GS.spawnFx=[];GS.enemies=[];const mk=()=>{const n=boss?1:10;while(GS.enemies.length<n){const an=rnd(0,6.28),d=boss?110:rnd(80,230);const e=spawnEnemy(boss?'brute':'ghoul',p.x+Math.cos(an)*d,p.y+Math.sin(an)*d*.7);if(boss){e.boss=true;e.r=70}e.maxhp=e.hp=1e7;e.speed=20;e.dmg=0;e.atk=1e9;e.isT=1}};mk();for(let t=0;t<30;t+=1/30){p.hp=50;p.inv=9;GS.combo=0;IN.mx=GS.enemies[0].x-GS.cam.x;IN.my=GS.enemies[0].y-GS.cam.y;GS.hitstop=0;p.dmgMult=1;p.x=GS.floor.rooms[0].cx;p.y=GS.floor.rooms[0].cy;p.xp=0;for(const e of GS.enemies){if(!boss&&Math.hypot(e.x-p.x,e.y-p.y)>260){e.x=p.x+rnd(-180,180);e.y=p.y+rnd(-120,120)}}step(1/30)}for(const e of GS.enemies)D+=1e7-e.hp;row.push(Math.round(D/30))}out.push(row)}return out})()`,C);
 for(const n of [1,2,3,4]){const x=rows.filter(r=>r[1]===n).sort((a,b)=>b[2]-a[2]);if(x.length){console.log('--- длина',n,'(толпа/босс)');console.log(x.map(r=>`${r[0]} ${r[2]}/${r[3]}`).join('  '))}}}
