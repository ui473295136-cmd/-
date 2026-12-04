const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const files=['quote-powerup.js','quote-arcade-world.js','quote-arcade.js'];
function setup(seed={}){
 let clock=0,nextId=0,frames=new Map(),timeouts=new Map(),docListeners={},winListeners={},saved=new Map(Object.entries(seed));
 const noop=()=>{};
 const ctx=new Proxy({}, {get:(o,k)=>k in o?o[k]:(...args)=>{for(const x of args)if(typeof x==='number')assert(Number.isFinite(x),'nonfinite drawing '+String(k));},set:(o,k,v)=>(o[k]=v,true)});
 class El{
  constructor(name=''){this.name=name;this.style={};this.dataset={};this.attrs={};this.children=[];this.listeners={};this.hidden=true;this.offsetWidth=220;this.classList={add:noop,remove:noop,contains:()=>false};}
  querySelector(s){this.parts??={};return this.parts[s]??=(new El(s));}querySelectorAll(){return [];}addEventListener(k,f){this.listeners[k]=f;}
  setAttribute(k,v){this.attrs[k]=v;}removeAttribute(k){delete this.attrs[k];}replaceChildren(){this.children=[];}appendChild(e){this.children.push(e);return e;}insertBefore(e){this.children.push(e);}after(){}remove(){}focus(){}scrollIntoView(){}contains(){return false;}closest(){return null;}
  getContext(){return ctx;}getBoundingClientRect(){return this.name==='.arcadeFinaleStage'?{left:0,top:0,width:940,height:540}:this.name==='.arcadeSpeechClose'?{left:830,top:350,width:36,height:36}:{left:0,top:0,width:220,height:270};}
 }
 const els={},nav=new El('nav');for(const n of ['marioGameTab','marioGamePanel','arcadeCanvas','arcadeScore','arcadePause','arcadeReset','powerupCoinCount'])els[n]=new El(n);
 const document={readyState:'complete',hidden:false,documentElement:{dataset:{},classList:{add:noop,remove:noop}},body:new El(),getElementById:n=>els[n]||null,querySelector:s=>s==='.workspaceNav'?nav:null,addEventListener:(k,f)=>(docListeners[k]??=[]).push(f),createElement:n=>new El(n),createElementNS:(ns,n)=>new El(n)};
 const window={matchMedia:q=>({matches:!q.includes('reduced'),addEventListener:noop}),addEventListener:(k,f)=>(winListeners[k]??=[]).push(f),removeEventListener:noop,dispatchEvent:e=>{for(const f of winListeners[e.type]||[])f(e);}};
 const store={getItem:k=>saved.get(k)||null,setItem:(k,v)=>{saved.set(k,v);},removeItem:k=>saved.delete(k)};
 let lock=Promise.resolve();const navigator={locks:{request:(key,fn)=>{const p=lock.then(fn);lock=p.catch(()=>{});return p;}}};
 const timeout=(f,ms)=>{timeouts.set(++nextId,{f,at:clock+ms});return nextId;};
 window.setTimeout=timeout;window.clearTimeout=id=>timeouts.delete(id);
 const context=vm.createContext({console,document,window,navigator,localStorage:store,sessionStorage:store,performance:{now:()=>clock},requestAnimationFrame:f=>{frames.set(++nextId,f);return nextId;},cancelAnimationFrame:id=>frames.delete(id),setTimeout:timeout,clearTimeout:window.clearTimeout,getComputedStyle:()=>({position:'relative'}),CustomEvent:class{constructor(type,{detail}={}){this.type=type;this.detail=detail;}}});
 for(const file of files){let source=fs.readFileSync(file,'utf8');if(file==='quote-arcade.js')source=source.replace(/ resetGame\(\);\n\}\)\(\);\s*$/, ' window.__qa={world,openPanel,startGame,pauseGame,closePanel,update,draw,showFinale,clearFinale,collect,keys,blocks,get player(){return player},get mushrooms(){return mushrooms},get won(){return won},get finale(){return finale},get collected(){return collected}};resetGame();\n})();');vm.runInContext(source,context,{filename:file});}
 return {api:window.__qa,window,els,saved,store,document,frames,press(key){for(const f of docListeners.keydown||[])f({key,target:{},preventDefault:noop});},release(key){for(const f of docListeners.keyup||[])f({key});},step(ms){clock+=ms;const queue=[...frames.values()];frames.clear();for(const f of queue)f(clock);for(const [id,t]of timeouts)if(clock>=t.at){timeouts.delete(id);t.f();}},run(seconds,hz=60){for(let i=0;i<Math.ceil(seconds*hz);i++)this.step(1000/hz);}};
}
async function main(){
 let cases=0;
 for(const hz of [30,60,120])for(const level of [0,1,2])for(const kind of ['red','blue','gold','purple']){
  const h=setup(),g=h.api;g.world.level=level;g.openPanel();g.world.nextKind=()=>kind;
  for(let n=0;n<3;n++){g.player.x=g.blocks[n].x;g.player.vx=0;h.press('w');h.run(2,hz);h.release('w');assert.equal(g.collected,n+1,`${hz}/${level}/${kind}/${n}`);}
  h.run(16,hz);assert.equal(g.finale,null);assert.equal(g.world.level,(level+1)%3);assert.equal(g.collected,0);assert.equal(h.frames.size,1);assert.equal(h.window.QuotePowerup.getCoins(),0);cases++;
 }
 console.log('PASS',cases,'complete runs across 3 maps, 4 mushroom types and 30/60/120 FPS');
 {
  const h=setup(),g=h.api;g.openPanel();g.world.level=1;g.player.x=320;h.run(1);assert(g.player.x<306,JSON.stringify({x:g.player.x,y:g.player.y,lastSafe:g.world.lastSafe,ground:g.player.ground}));assert(g.player.y+g.player.h<=220.1);g.player.x=330;g.player.y=120;g.player.vy=200;g.player.ground=false;h.run(.3);assert(g.player.ground);assert(Math.abs(g.player.y+g.player.h-199)<.1);console.log('PASS salt-water recovery and landing on actual stepping stones');
 }
 {
  const h=setup(),g=h.api;g.openPanel();h.run(10);assert(g.world.idleBlend>.99);g.keys.add('right');h.run(.3);assert(g.world.idleBlend<.04);g.keys.clear();g.player.y=220-g.player.h;g.player.ground=true;g.world.bossPending=true;h.run(.1);assert(g.world.boss>0);const x=g.player.x;h.press('d');h.run(2);assert.equal(g.player.x,x);g.pauseGame();const t=g.world.boss;h.run(2);assert.equal(g.world.boss,t);g.startGame();assert.equal(g.world.boss,0);console.log('PASS idle sequence, movement interruption, boss movement lock, pause and reset');
 }
 for(const ending of ['direct','crate','tiny','chase']){
  const h=setup(),g=h.api;g.openPanel();g.world.chooseEnding=()=>ending;g.showFinale();h.run(16);assert.equal(g.finale,null);assert.equal(h.frames.size,1);
  g.showFinale();h.run(2);h.press('Escape');assert.equal(g.finale,null);assert.equal(h.frames.size,0);
 }console.log('PASS all four ending timelines, auto cleanup and keyboard exit');
 {
  const h=setup(),g=h.api;g.openPanel();for(let n=0;n<3;n++)g.collect({kind:'red',x:0,y:0});g.closePanel();h.run(10);assert.equal(g.finale,null);assert.equal(h.frames.size,0);console.log('PASS closing during last growth cannot reopen the finale');
 }
 {
  const key='quote-powerup-device-coins-v3',h=setup({[key]:JSON.stringify({coins:20})}),w=h.window.QuotePowerup;
  assert.equal(await w.rewardCopiedQuote(),false);assert.equal(w.getCoins(),20);
  h.window.ChuankeApp={getResult:()=>({status:'ready',offer:100,route:{id:'test'}})};
  const [purchase,copy]=await Promise.all([w.purchaseItem('explorer'),w.rewardCopiedQuote()]);assert(purchase.ok&&copy);assert.equal(w.getCoins(),13);assert.equal(w.getWallet().hat,'explorer');
  await Promise.all([w.purchaseItem('coffee'),w.purchaseItem('coffee')]);assert.equal(w.getCoins(),10);assert.equal(w.getWallet().owned.length,2);
  assert.equal((await w.purchaseItem('gold')).ok,false);assert.equal(w.getCoins(),10);assert.equal((await w.equipItem('captain')).ok,false);
  const reload=setup(Object.fromEntries(h.saved));assert.equal(reload.window.QuotePowerup.getWallet().hat,'explorer');assert(reload.window.QuotePowerup.getWallet().coffee);assert.equal(reload.window.QuotePowerup.getCoins(),10);
  h.store.setItem=()=>{throw Error('quota')};assert.equal((await w.purchaseItem('captain')).ok,false);assert.equal(w.getCoins(),10);
  console.log('PASS existing wallet migration, valid-copy gate, concurrent buy/reward, duplicate purchase, insufficient balance, ownership and reload persistence');
 }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
