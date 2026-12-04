(function(){
 'use strict';
 const $=id=>document.getElementById(id),reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const COIN_STORE='quote-powerup-device-coins-v3';
 let coins=0,audio=null,soundOn=false;
 const ITEMS=Object.freeze({coffee:{name:'上班续命咖啡',cost:3,slot:'accessory'},explorer:{name:'极地探险帽',cost:8,slot:'hat'},captain:{name:'邮轮船长帽',cost:12,slot:'hat'},gold:{name:'金牌报价帽',cost:20,slot:'hat'}});
 let memoryWallet=null;
 function normalizeWallet(w){const owned=Array.isArray(w?.owned)?Array.from(new Set(w.owned.filter(k=>Object.hasOwn(ITEMS,k)))):[];return {...w,owned,hat:['explorer','captain','gold'].includes(w?.hat)&&owned.includes(w.hat)?w.hat:'classic',coffee:Boolean(w?.coffee&&owned.includes('coffee'))};}
 function currentWallet(){return normalizeWallet(readWallet()||memoryWallet||{coins});}
 function notifyWallet(){window.dispatchEvent(new CustomEvent('quote-powerup:wallet',{detail:currentWallet()}));}
 function lockWallet(fn){return navigator.locks?navigator.locks.request(COIN_STORE,fn):Promise.resolve(fn());}
 function saveWallet(w){localStorage.setItem(COIN_STORE,JSON.stringify(w));memoryWallet=w;coins=w.coins;renderCoins();notifyWallet();}
 async function purchaseItem(id){
  const item=ITEMS[id];if(!item)return {ok:false,message:'这件装扮暂未上架。'};
  return lockWallet(()=>{
   const w=currentWallet();
   if(w.owned.includes(id))return {ok:true,owned:true,message:'已经拥有，可以直接佩戴。'};
   if(w.coins<item.cost)return {ok:false,message:'还差 '+(item.cost-w.coins)+' 枚金币；有效报价复制成功后 +1。'};
   const next={...w,coins:w.coins-item.cost,owned:[...w.owned,id],updatedAt:Date.now()};
   if(item.slot==='hat')next.hat=id;else next.coffee=true;
   try{saveWallet(next);return {ok:true,message:'已兑换 '+item.name+'，并自动装备。'};}catch{return {ok:false,message:'当前浏览器无法保存，未扣除金币。'};}
  });
 }
 async function equipItem(id){return lockWallet(()=>{
  const w=currentWallet();if(id!=='classic'&&!w.owned.includes(id))return {ok:false,message:'请先兑换这件装扮。'};
  const next={...w,updatedAt:Date.now()};if(id==='coffee')next.coffee=!w.coffee;else next.hat=id;
  try{saveWallet(next);return {ok:true,message:id==='coffee'?(next.coffee?'咖啡已带上。':'咖啡已收好。'):'帽子换好啦。'};}catch{return {ok:false,message:'保存失败，请稍后重试。'};}
 });}
 function playSound(kind){
  if(!soundOn)return;
  try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;if(!audio)audio=new C();if(audio.state==='suspended')audio.resume();
   const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.type=kind==='step'?'triangle':'sine';
   o.frequency.setValueAtTime(kind==='step'?95:kind==='jump'?320:720,t);o.frequency.exponentialRampToValueAtTime(kind==='step'?42:kind==='jump'?620:1080,t+.09);
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.035,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+.12);
   o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.13);
  }catch{}
 }

 function readWallet(){try{const w=JSON.parse(localStorage.getItem(COIN_STORE)||'null');return w&&Number.isSafeInteger(w.coins)&&w.coins>=0?w:null;}catch{return null;}}
 const wallet=readWallet();
 if(wallet)coins=wallet.coins;
 function renderCoins(){const el=$('powerupCoinCount');if(el)el.textContent=String(coins).padStart(3,'0')}
 function coinBurst(target,label){
  if(!target||reduced)return;
  const node=document.createElement('span');node.className='powerupCoinBurst';node.textContent=label||'+1 COIN';
  const rect=target.getBoundingClientRect();node.style.left=(rect.width*.56)+'px';node.style.top='8px';
  if(getComputedStyle(target).position==='static')target.style.position='relative';
  target.appendChild(node);setTimeout(()=>node.remove(),950);
 }
 function beep(){
  if(!soundOn)return;
  try{
   const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
   if(!audio)audio=new C();if(audio.state==='suspended')audio.resume();
   const now=audio.currentTime;
   [0,.09,.18].forEach((delay,index)=>{
    const osc=audio.createOscillator(),gain=audio.createGain(),t=now+delay;osc.type='square';
    osc.frequency.setValueAtTime([660,880,1100][index],t);
    gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.035,t+.012);gain.gain.exponentialRampToValueAtTime(.0001,t+.075);
    osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+.08);
   });
  }catch(e){}
 }
 async function rewardCopiedQuote(targetButton){
  const signature=quoteSignature();
  if(!signature)return false;
  const award=()=>{
   const current=currentWallet();coins=Math.min(Number.MAX_SAFE_INTEGER,current.coins+1);renderCoins();
   const next={...current,coins,updatedAt:Date.now()};memoryWallet=next;
   try{localStorage.setItem(COIN_STORE,JSON.stringify(next));}catch{}
   notifyWallet();
   window.dispatchEvent(new CustomEvent('quote-powerup:reward',{detail:{coins,hat:next.hat,coffee:next.coffee}}));
   const target=targetButton||$('palaceStatus')||$('resultPanel');
   coinBurst(target,'+1 COIN');
   target?.classList.add('powerupFlash');setTimeout(()=>target?.classList.remove('powerupFlash'),520);beep();
   return true;
  };
  if(navigator.locks)return await navigator.locks.request(COIN_STORE,award);
  return award();
 }
 function quoteSignature(){
  try{const q=window.ChuankeApp?.getResult?.();if(!q||q.status!=='ready'||!Number.isFinite(q.offer)||q.offer<=0)return '';
   return JSON.stringify([q.route?.id,q.cabin?.id,q.adults,q.children,q.customer,q.stay,q.offer,q.policyName,q.standard,q.shipOnly,q.upgradeTarget,q.southAmericaBreakdown?.plan,q.steps]);
  }catch(e){return '';}
 }

 function initTheme(){
  const badge=$('themeToggle'),label=$('themeLabel'),icon=$('themeIcon');
  if(!badge||!window.QuoteThemeClock)return;
  const STORE='ganlu-theme-manual-v1';
  let timer=0,pullTimer=0,memoryManual=null;
  function readManual(now){
   try{
    const raw=localStorage.getItem(STORE),v=raw?JSON.parse(raw):null;
    if(v&&['light','dark'].includes(v.theme)&&Number.isFinite(v.until)&&v.until>now){memoryManual=v;return v;}
    if(v)localStorage.removeItem(STORE);
   }catch(e){}
   if(memoryManual&&memoryManual.until>now)return memoryManual;
   memoryManual=null;return null;
  }
  function apply(theme,manual){
   const dark=theme==='dark',name=dark?'夜间模式':'白天模式';
   document.documentElement.dataset.theme=theme;
   badge.setAttribute('aria-label',(manual?'手动':'自动')+' · '+name+'。点击马里奥旁边的开关可手动切换；到下一个北京时间主题时段自动恢复。');
   badge.setAttribute('aria-pressed',String(!!manual));
   badge.title=manual?'当前为手动 '+name+'；到下一个北京时间主题时段自动恢复。点击再次切换。':'按北京时间 06:00–19:00 白天、19:00–次日 06:00 夜间自动切换；点击可手动覆盖到下一个切换时段。';
   label.textContent=(manual?'手动 · ':'自动 · ')+name;
   icon.textContent=dark?'☾':'☀';
   document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark?'#111f38':'#e2f1ff');
   badge.classList.toggle('is-manual',!!manual);
  }
  function sync(){
   clearTimeout(timer);
   const now=Date.now(),state=window.QuoteThemeClock(now),manual=readManual(now);
   if(manual){
    apply(manual.theme,true);
    timer=setTimeout(sync,Math.max(50,Math.min(60000,manual.until-now+30)));
   }else{
    apply(state.theme,false);
    timer=setTimeout(sync,Math.max(50,Math.min(60000,state.next-now+30)));
   }
  }
  badge.addEventListener('click',()=>{
   const now=Date.now(),state=window.QuoteThemeClock(now),manual=readManual(now);
   const current=document.documentElement.dataset.theme||state.theme;
   const next=current==='dark'?'light':'dark',until=manual?manual.until:state.next;
   memoryManual={theme:next,until};try{localStorage.setItem(STORE,JSON.stringify(memoryManual));}catch(e){}
   apply(next,true);
   badge.classList.remove('is-pulling','pulling-to-dark','pulling-to-light');void badge.offsetWidth;
   badge.classList.add('is-pulling',next==='dark'?'pulling-to-dark':'pulling-to-light');
   clearTimeout(pullTimer);pullTimer=setTimeout(()=>badge.classList.remove('is-pulling','pulling-to-dark','pulling-to-light'),850);
   clearTimeout(timer);timer=setTimeout(sync,Math.max(50,Math.min(60000,until-now+30)));
  });
  sync();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync();});
  window.addEventListener('focus',sync);
  window.addEventListener('pageshow',sync);
  window.addEventListener('storage',e=>{if(e.key===STORE||e.key===null){if(e.newValue===null)memoryManual=null;sync();}});
 }
 function init(){
  initTheme();
  renderCoins();
  // 只在报价状态有效且客户报价确实复制成功后发放金币。
  try{localStorage.removeItem('quote-powerup-device-coins-v2');sessionStorage.removeItem('quote-powerup-coins-v1');}catch{}
  if(!readWallet())try{localStorage.setItem(COIN_STORE,JSON.stringify({coins:0}));}catch{}
  window.addEventListener('storage',e=>{if(e.key===COIN_STORE||e.key===null){const w=readWallet();coins=w?.coins||0;memoryWallet=w;renderCoins();notifyWallet();}});
  const coinHud=$('powerupCoinCount')?.closest('.coinHud');if(coinHud)coinHud.title='每次有效报价复制成功 +1 金币 · 当前设备浏览器累计';
  const sound=$('powerupSoundToggle');
  if(sound)sound.addEventListener('click',()=>{
   soundOn=!soundOn;sound.setAttribute('aria-pressed',String(soundOn));sound.textContent=soundOn?'🔊 音效开启':'🔇 音效关闭';
   if(soundOn)beep();else if(audio&&audio.state==='running')audio.suspend();
  });
  const tipButton=$('powerupTipButton'),tip=$('powerupTipPanel');
  if(tipButton&&tip){
   tipButton.addEventListener('click',()=>{
    const open=tip.hidden;tip.hidden=!open;tipButton.setAttribute('aria-expanded',String(open));
    if(open)tipButton.classList.add('powerupJump');else tipButton.classList.remove('powerupJump');
   });
   document.addEventListener('click',e=>{
    if(!tip.hidden&&!tip.contains(e.target)&&!tipButton.contains(e.target)){tip.hidden=true;tipButton.setAttribute('aria-expanded','false')}
   });
  }
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&tip&&!tip.hidden){tip.hidden=true;tipButton.setAttribute('aria-expanded','false');tipButton.focus()}});
  document.addEventListener('click',e=>{
   const button=e.target.closest('button');if(!button||button.disabled)return;
   if(['copyCustomer','openQuoteEdict','drawSign','jumpPrice','futureTripsTab'].includes(button.id)){
    button.classList.remove('powerupJump');void button.offsetWidth;button.classList.add('powerupJump');
    setTimeout(()=>button.classList.remove('powerupJump'),420);
   }
  });
  const route=$('route'),cabin=$('cabin');
  [route,cabin].forEach(el=>el?.addEventListener('change',()=>{
   const panel=el.closest('.panel');if(!panel||reduced)return;
   panel.classList.remove('powerupFlash');void panel.offsetWidth;panel.classList.add('powerupFlash');
   setTimeout(()=>panel.classList.remove('powerupFlash'),520);
  }));
  $('drawSign')?.addEventListener('click',()=>coinBurst($('drawSign'),'POWER UP!'));
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
 window.QuotePowerup={getCoins:()=>coins,getWallet:currentWallet,items:ITEMS,purchaseItem,equipItem,renderCoins,beep,playSound,rewardCopiedQuote};
})();
