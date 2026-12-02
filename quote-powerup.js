(function(){
 'use strict';
 const $=id=>document.getElementById(id),reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const COIN_STORE='quote-powerup-device-coins-v2';
 let coins=0,audio=null,soundOn=false,lastSignature='',rewardTimer;
 function readWallet(){try{const w=JSON.parse(localStorage.getItem(COIN_STORE)||'null');return w&&Number.isSafeInteger(w.coins)&&w.coins>=0?w:null;}catch{return null;}}
 const wallet=readWallet();
 if(wallet){coins=wallet.coins;lastSignature=wallet.signature||'';}
 else try{coins=Math.max(0,Math.floor(Number(sessionStorage.getItem('quote-powerup-coins-v1'))||0));localStorage.setItem(COIN_STORE,JSON.stringify({coins,signature:''}));sessionStorage.removeItem('quote-powerup-coins-v1');}catch{}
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
 async function reward(signature){
  if(!signature)return;
  const award=()=>{
   const current=readWallet();if(current){coins=current.coins;renderCoins();}
   if(signature===(current?.signature||lastSignature))return;
   lastSignature=signature;coins++;renderCoins();
   try{localStorage.setItem(COIN_STORE,JSON.stringify({coins,signature}));}catch{}
   const target=$('palaceStatus')||$('resultPanel');coinBurst(target,'+1 COIN');
   target?.classList.add('powerupFlash');setTimeout(()=>target?.classList.remove('powerupFlash'),520);beep();
  };
  if(navigator.locks)await navigator.locks.request(COIN_STORE,award);else award();
 }
 function quoteSignature(){
  try{const q=window.ChuankeApp?.getResult?.();if(!q||q.status!=='ready'||!Number.isFinite(q.offer)||q.offer<=0)return '';
   return JSON.stringify([q.route?.id,q.cabin?.id,q.adults,q.children,q.customer,q.stay,q.offer,q.policyName,q.standard,q.shipOnly,q.upgradeTarget,q.southAmericaBreakdown?.plan,q.steps]);
  }catch(e){return '';}
 }
 function queueSuccess(){clearTimeout(rewardTimer);rewardTimer=setTimeout(()=>{const signature=quoteSignature();if(signature&&signature!==lastSignature)reward(signature);},450);}
 function initTheme(){
  const toggle=$('themeToggle'),label=$('themeLabel'),icon=$('themeIcon');
  if(!toggle)return;
  const system=window.matchMedia('(prefers-color-scheme: dark)');
  function apply(theme){
   const dark=theme==='dark';document.documentElement.dataset.theme=theme;
   toggle.setAttribute('aria-pressed',String(dark));toggle.setAttribute('aria-label',dark?'切换到白天模式':'切换到夜间模式');
   label.textContent=dark?'夜间模式':'白天模式';icon.textContent=dark?'☾':'☀';
   document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark?'#111f38':'#e2f1ff');
  }
  apply(document.documentElement.dataset.theme==='dark'?'dark':'light');
  toggle.addEventListener('click',()=>{const theme=document.documentElement.dataset.theme==='dark'?'light':'dark';apply(theme);try{localStorage.setItem('quote-powerup-theme-v1',theme)}catch(e){}});
  system.addEventListener?.('change',e=>{try{if(!localStorage.getItem('quote-powerup-theme-v1'))apply(e.matches?'dark':'light')}catch(error){}});
  window.addEventListener('storage',e=>{if(e.key==='quote-powerup-theme-v1')apply(e.newValue==='dark'?'dark':e.newValue==='light'?'light':system.matches?'dark':'light')});
 }
 function init(){
  initTheme();
  renderCoins();
  // Only deliberate quote edits can earn coins; initial/background rendering never does.
  lastSignature=quoteSignature()||lastSignature;
  const form=document.querySelector('.leftPanel .form');
  form?.addEventListener('input',queueSuccess);form?.addEventListener('change',queueSuccess);
  form?.addEventListener('click',e=>{if(e.target.closest('#destinationTabs button,#destinationYears button,button[data-people],#minus,#plus,#childMinus,#childPlus,#customerType button,#stayType button'))queueSuccess();});
  window.addEventListener('ganlu:voice-quote-success',e=>{const q=e.detail;if(q?.ok&&Number.isFinite(q.offer)&&q.offer>0)reward(JSON.stringify(['voice',q.routeId,q.cabin,q.adults,q.children,q.customer,q.stay,q.offer,q.policy]));});
  window.addEventListener('storage',e=>{if(e.key===COIN_STORE||e.key===null){const w=readWallet();coins=w?.coins||0;lastSignature=w?.signature||'';renderCoins();}});
  const coinHud=$('powerupCoinCount')?.closest('.coinHud');if(coinHud)coinHud.title='报价成功 +1 · 当前设备浏览器累计 · 重复同一报价不叠加';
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
   if(['copyCustomer','openQuoteEdict','drawSign','voiceOpen','jumpPrice'].includes(button.id)){
    button.classList.remove('powerupJump');void button.offsetWidth;button.classList.add('powerupJump');
    setTimeout(()=>button.classList.remove('powerupJump'),420);
   }
   if(button.id==='copyCustomer'&&window.ChuankeApp?.getResult?.()?.status==='ready')coinBurst(button,'SHARE!');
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
 window.QuotePowerup={getCoins:()=>coins,renderCoins,beep};
})();