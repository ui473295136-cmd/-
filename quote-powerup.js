(function(){
 'use strict';
 const $=id=>document.getElementById(id),reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 let coins=0,audio=null,soundOn=false,lastSignature='';
 try{coins=Math.max(0,Number(sessionStorage.getItem('quote-powerup-coins-v1'))||0)}catch(e){}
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
 function reward(){
  coins++;renderCoins();try{sessionStorage.setItem('quote-powerup-coins-v1',String(coins))}catch(e){}
  const target=$('palaceStatus')||$('resultPanel');coinBurst(target,'+1 COIN');
  target?.classList.add('powerupFlash');setTimeout(()=>target?.classList.remove('powerupFlash'),520);beep();
 }
 function quoteSignature(){
  try{const q=window.ChuankeApp?.getResult?.();if(!q||q.status!=='ready'||!Number.isFinite(q.offer))return '';
   return [q.route?.id,q.cabin?.id,q.people,q.offer,q.stay].join('|');
  }catch(e){return ''}
 }
 function checkSuccess(){
  const status=$('palaceStatus');if(!status||!status.classList.contains('success'))return;
  const sig=quoteSignature();if(sig&&sig!==lastSignature){lastSignature=sig;reward()}
 }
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
  const status=$('palaceStatus');
  if(status){lastSignature=quoteSignature();new MutationObserver(checkSuccess).observe(status,{attributes:true,childList:true,subtree:true,attributeFilter:['class']})}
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