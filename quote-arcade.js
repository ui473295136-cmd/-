/* Desktop-only Mario mushroom mini game. The quote engine is never touched. */
(function(){
 'use strict';
 const header=document.querySelector('.mast');
 const spriteNode=document.querySelector('.powerupMascot');
 if(!header||!spriteNode)return;
 const sprite=[...spriteNode.querySelectorAll('rect')].map(r=>({x:Number(r.getAttribute('x'))||0,y:Number(r.getAttribute('y'))||0,color:r.getAttribute('fill')||'#333'}));
 if(!sprite.length)return;
 const spriteW=Math.max(16,...sprite.map(p=>p.x+1));
 const spriteH=Math.max(16,...sprite.map(p=>p.y+1));
 const desktop=window.matchMedia('(min-width: 768px) and (hover: hover)');
 const style=document.createElement('style');
 style.textContent='.arcadeLaunchWrap{display:flex;justify-content:flex-start;align-items:center;margin-top:14px;position:relative;z-index:4}.arcadeLaunchButton{display:inline-flex;align-items:center;gap:9px;border:1px solid rgba(255,239,213,.4);border-radius:999px;padding:9px 16px;background:rgba(255,248,232,.13);color:#fff7e9;font-size:12px;font-weight:800;letter-spacing:.03em;cursor:pointer;box-shadow:inset 0 1px rgba(255,255,255,.12);transition:transform .2s,background .2s}.arcadeLaunchButton:hover{transform:translateY(-2px);background:rgba(255,248,232,.22)}.arcadeLaunchButton[aria-expanded=true]{background:#f2dfbd;color:#5d4635;border-color:#f2dfbd}.quoteArcade{width:min(1080px,calc(100% - 36px));margin:18px auto;padding:16px 18px 14px;border:1px solid #dfc9a8;border-radius:20px;background:linear-gradient(180deg,#fffaf0,#f6ebd9);box-shadow:0 18px 45px rgba(65,43,25,.13);color:#594536}.quoteArcade[hidden]{display:none!important}.arcadeToolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}.arcadeToolbarTitle{font-size:14px;font-weight:900;color:#654b36}.arcadeToolbarHint{display:block;margin-top:3px;color:#947b62;font-size:11px}.arcadeToolbarRight{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.arcadeScore{font-size:12px;font-weight:800;color:#7a5a3e}.arcadeToolbar button{border:1px solid #d7c2a2;border-radius:10px;background:#fffaf0;color:#6f5139;padding:7px 12px;font-size:11px;font-weight:800;cursor:pointer}.arcadeToolbar button.primary{background:#76583f;color:#fff8ec;border-color:#76583f}#arcadeCanvas{display:block;width:100%;height:auto;aspect-ratio:1000/230;border-radius:14px;border:1px solid rgba(128,91,54,.16);background:#c9ecff;outline:none;image-rendering:pixelated;touch-action:none}#arcadeCanvas:focus-visible{outline:3px solid #b18b5e;outline-offset:3px}.arcadeInstructions{margin:10px 2px 0;color:#8a745c;font-size:11px;line-height:1.6}.arcadeInstructions b{color:#6c4d35}.arcadeFinale{position:fixed;inset:0;z-index:100000;display:grid;place-items:center;overflow:hidden;padding:24px;background:radial-gradient(circle at 50% 35%,#fff3d2 0,#f2d5a0 42%,#704d3d 100%);animation:arcadeFinaleIn .82s cubic-bezier(.16,.88,.25,1) both}.arcadeFinale:before{content:\"\";position:absolute;inset:-8%;opacity:.7;background:linear-gradient(31deg,transparent 49.4%,rgba(76,47,35,.32) 49.6%,transparent 50%),linear-gradient(117deg,transparent 49.5%,rgba(76,47,35,.25) 49.7%,transparent 50%),linear-gradient(174deg,transparent 49.6%,rgba(76,47,35,.25) 49.8%,transparent 50%),linear-gradient(72deg,transparent 49.6%,rgba(76,47,35,.22) 49.8%,transparent 50%);transform:scale(1.4);animation:arcadeCracks .9s .2s both}.arcadeFinaleMushroom{position:absolute;left:50%;top:45%;transform:translate(-50%,-50%) scale(.1);font-size:min(48vw,480px);line-height:1;opacity:.19;filter:drop-shadow(0 20px 25px rgba(90,40,25,.16));animation:arcadeMushroomBurst 1.2s .1s cubic-bezier(.1,.8,.2,1) both}.arcadeFinaleContent{position:relative;z-index:2;width:min(760px,94vw);display:flex;flex-direction:column;align-items:center;text-align:center}.arcadeFinaleEyebrow{font-size:11px;font-weight:900;letter-spacing:.28em;color:#76503b;margin-bottom:8px}.arcadeFinaleMario{width:190px;height:190px;image-rendering:pixelated;filter:drop-shadow(0 12px 10px rgba(65,38,25,.22));animation:arcadeMarioPop .7s .35s cubic-bezier(.2,1.6,.3,1) both}.arcadeFinaleLook{margin:-4px 0 16px;color:#624332;font-size:13px;font-weight:800}.arcadeFinaleBanner{max-width:100%;padding:15px 26px;border:3px solid #fff2cf;border-radius:8px;background:linear-gradient(135deg,#c83c32,#9f2827);box-shadow:0 12px 35px rgba(68,28,25,.28);color:#fff8e9;font-size:clamp(20px,4.3vw,36px);font-weight:1000;letter-spacing:.04em;line-height:1.4;transform:rotate(-1.2deg);animation:arcadeBannerSlam .65s .55s cubic-bezier(.2,1.4,.3,1) both}.arcadeFinaleClose{margin-top:22px;border:1px solid rgba(92,60,41,.24);border-radius:999px;padding:10px 20px;background:#fff8e8;color:#6c4a36;font-size:13px;font-weight:900;cursor:pointer;box-shadow:0 8px 22px rgba(61,36,24,.12)}.arcadeNoScroll{overflow:hidden!important}.arcadePageShake{animation:arcadePageShake .75s ease-in-out both}@keyframes arcadeFinaleIn{0%{opacity:0;transform:scale(.08)}65%{opacity:1;transform:scale(1.04)}100%{opacity:1;transform:scale(1)}}@keyframes arcadeCracks{0%{opacity:0;transform:scale(.15) rotate(-12deg)}100%{opacity:.72;transform:scale(1.4) rotate(0)}}@keyframes arcadeMushroomBurst{0%{transform:translate(-50%,-50%) scale(.05) rotate(-24deg)}70%{transform:translate(-50%,-50%) scale(1.3) rotate(8deg)}100%{transform:translate(-50%,-50%) scale(1) rotate(0)}}@keyframes arcadeMarioPop{0%{transform:scale(.1) rotate(-18deg)}100%{transform:scale(1) rotate(0)}}@keyframes arcadeBannerSlam{0%{opacity:0;transform:translateY(-60px) rotate(-8deg) scale(.2)}100%{opacity:1;transform:translateY(0) rotate(-1.2deg) scale(1)}}@keyframes arcadePageShake{0%,100%{transform:translate(0,0)}15%{transform:translate(-7px,4px)}30%{transform:translate(6px,-5px)}45%{transform:translate(-5px,-3px)}60%{transform:translate(4px,4px)}75%{transform:translate(-2px,1px)}}@media(max-width:767px){.arcadeLaunchWrap,.quoteArcade{display:none!important}}@media(prefers-reduced-motion:reduce){.arcadeFinale,.arcadeFinale:before,.arcadeFinaleMushroom,.arcadeFinaleMario,.arcadeFinaleBanner,.arcadePageShake{animation:none!important}}';
 document.head.appendChild(style);
 const launchWrap=document.createElement('div');
 launchWrap.className='arcadeLaunchWrap';
 const launch=document.createElement('button');
 launch.type='button';launch.id='arcadeLaunchButton';launch.className='arcadeLaunchButton';
 launch.textContent='🍄 展开蘑菇闯关';
 launch.setAttribute('aria-expanded','false');
 launchWrap.appendChild(launch);
 const mastContent=header.querySelector('.wrap')||header;
 mastContent.appendChild(launchWrap);
 const section=document.createElement('section');
 section.className='quoteArcade';
 section.hidden=true;
 section.setAttribute('aria-label','电脑专属蘑菇闯关游戏');
 section.innerHTML='<div class="arcadeToolbar"><div><div class="arcadeToolbarTitle">🍄 马里奥的摸鱼蘑菇屋</div><span class="arcadeToolbarHint" id="arcadeHint">顶砖块拿蘑菇，吃一颗长大一圈</span></div><div class="arcadeToolbarRight"><span id="arcadeScore" class="arcadeScore">等待开始</span><button type="button" id="arcadePause" class="primary">暂停游戏</button></div></div><canvas id="arcadeCanvas" width="1000" height="230" tabindex="0" aria-label="马里奥蘑菇闯关游戏，方向键或 WASD 控制移动和跳跃"></canvas><p class="arcadeInstructions"><b>操作：</b>← → 或 A / D 移动；↑ 或 W 跳跃；↓ 或 S 蹲下。每吃到一颗蘑菇，马里奥就会变大；吃到第 3 颗触发网页爆屏彩蛋。</p>';
 header.insertAdjacentElement('afterend',section);
 const canvas=section.querySelector('#arcadeCanvas');
 const ctx=canvas.getContext('2d');
 const score=section.querySelector('#arcadeScore');
 const pauseButton=section.querySelector('#arcadePause');
 if(!ctx)return;
 const floor=190,blocks=[{x:220,y:106,hit:false,bump:0},{x:475,y:86,hit:false,bump:0},{x:730,y:106,hit:false,bump:0}];
 let player, mushrooms=[],collected=0,playing=false,paused=false,won=false,gameOpen=false,raf=0,last=0,keys=new Set(),finaleOpen=false;
 function playerSize(scale){return {w:spriteW*scale,h:spriteH*scale};}
 function resetGame(){
   const size=playerSize(2);
   player={x:38,y:floor-size.h,vy:0,ground:true,facing:1,scale:2,w:size.w,h:size.h};
   mushrooms=[];collected=0;won=false;paused=false;keys.clear();
   blocks.forEach(b=>{b.hit=false;b.bump=0;});
   score.textContent='蘑菇 0 / 3';
   pauseButton.textContent='暂停游戏';
   drawScene();
 }
 function drawMario(x,y,scale,facing=1,crouch=false,lookAtCamera=false){
   ctx.save();
   ctx.translate(Math.round(x),Math.round(y));
   if(facing<0&&!lookAtCamera){ctx.translate(spriteW*scale,0);ctx.scale(-1,1);}
   if(crouch)ctx.scale(1,.72);
   sprite.forEach(p=>{ctx.fillStyle=p.color;ctx.fillRect(p.x*scale,p.y*scale,scale,scale);});
   if(lookAtCamera){
     ctx.fillStyle='#fff';ctx.fillRect(6*scale,5*scale,2*scale,2*scale);ctx.fillRect(10*scale,5*scale,2*scale,2*scale);
     ctx.fillStyle='#261c19';ctx.fillRect(7*scale,6*scale,scale,scale);ctx.fillRect(11*scale,6*scale,scale,scale);
   }
   ctx.restore();
 }
 function drawMushroom(x,y){
   ctx.fillStyle='#fff0d2';ctx.fillRect(x+7,y+12,14,12);
   ctx.fillStyle='#e84539';ctx.fillRect(x,y+7,28,10);ctx.fillRect(x+5,y+1,18,8);
   ctx.fillStyle='#fff';ctx.fillRect(x+6,y+4,5,5);ctx.fillRect(x+19,y+9,5,5);
   ctx.fillStyle='#4a382e';ctx.fillRect(x+10,y+18,2,4);ctx.fillRect(x+17,y+18,2,4);
 }
 function drawScene(){
   const dark=document.documentElement.dataset.theme==='dark';
   ctx.fillStyle=dark?'#142943':'#c9ecff';ctx.fillRect(0,0,1000,230);
   ctx.fillStyle=dark?'#3a5571':'#fff';
   [70,385,810].forEach((x,i)=>{const y=24+(i%2)*18;ctx.fillRect(x,y,74,12);ctx.fillRect(x+15,y-9,39,12);});
   ctx.fillStyle=dark?'#2e514b':'#9bd58f';
   [100,545,865].forEach(x=>{ctx.fillRect(x,167,112,31);ctx.fillRect(x+24,145,64,30);});
   ctx.fillStyle='#4ba65a';ctx.fillRect(0,floor,1000,7);
   ctx.fillStyle=dark?'#624d3c':'#b77b49';ctx.fillRect(0,floor+7,1000,32);
   ctx.fillStyle='#8e5b38';for(let x=0;x<1000;x+=32)ctx.fillRect(x,floor+19,27,2);
   blocks.forEach(b=>{
     const y=b.y-Math.sin(b.bump*Math.PI)*7;
     ctx.fillStyle=b.hit?'#9b805d':'#a76027';ctx.fillRect(b.x,y,36,36);
     ctx.fillStyle=b.hit?'#ba9e76':'#ffd157';ctx.fillRect(b.x+3,y+3,30,30);
     ctx.fillStyle='#825122';ctx.font='bold 25px monospace';ctx.fillText(b.hit?'·':'?',b.x+11,y+27);
   });
   mushrooms.forEach(m=>{if(!m.taken)drawMushroom(m.x,m.y);});
   if(player)drawMario(player.x,player.y,player.scale,player.facing,keys.has('down'),false);
   if(playing&&paused){
     ctx.fillStyle='#182b40b8';ctx.fillRect(0,0,1000,230);
     ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='bold 24px sans-serif';ctx.fillText('已暂停 · 点继续游戏',500,116);ctx.textAlign='left';
   }
 }
 function updateScore(){
   score.textContent=won?'闯关完成！':paused?'已暂停':'蘑菇 '+collected+' / 3';
   pauseButton.textContent=won?'再来一局':paused?'继续游戏':'暂停游戏';
 }
 function collectMushroom(m){
   if(m.taken)return;
   m.taken=true;collected++;
   const bottom=player.y+player.h;
   player.scale=2+collected*.58;
   const size=playerSize(player.scale);
   player.w=size.w;player.h=size.h;player.y=Math.max(0,bottom-player.h);
   updateScore();
   if(collected>=3){
     won=true;playing=false;paused=false;keys.clear();
     if(raf)cancelAnimationFrame(raf);raf=0;
     updateScore();drawScene();triggerFinale();
   }
 }
 function update(dt){
   if(!playing||paused||won)return;
   const direction=(keys.has('right')?1:0)-(keys.has('left')?1:0);
   if(direction){player.x=Math.max(0,Math.min(1000-player.w,player.x+direction*250*dt));player.facing=direction;}
   const oldY=player.y;
   player.vy+=980*dt;player.y+=player.vy*dt;
   blocks.forEach(b=>{
     b.bump=Math.max(0,b.bump-dt*4);
     if(player.x+player.w>b.x&&player.x<b.x+36&&player.vy<0&&oldY>=b.y+36&&player.y<=b.y+36){
       player.y=b.y+36;player.vy=20;
       if(!b.hit){b.hit=true;b.bump=1;mushrooms.push({x:b.x+4,y:b.y-26,vy:-105,age:0,taken:false});}
     }
   });
   if(player.y+player.h>=floor){player.y=floor-player.h;player.vy=0;player.ground=true;}
   else player.ground=false;
   mushrooms.forEach(m=>{
     if(m.taken)return;
     m.age+=dt;m.vy+=430*dt;m.y=Math.min(floor-24,m.y+m.vy*dt);
     if(player.x+player.w>m.x&&player.x<m.x+28&&player.y+player.h>m.y&&player.y<m.y+24)collectMushroom(m);
   });
 }
 function frame(ts){
   raf=0;
   const dt=Math.min((ts-(last||ts))/1000,.035);last=ts;
   update(dt);drawScene();
   if(gameOpen&&playing&&!paused&&!won&&!document.hidden)raf=requestAnimationFrame(frame);
 }
 function wake(){
   if(!raf&&gameOpen&&desktop.matches&&playing&&!paused&&!won&&!document.hidden){last=0;raf=requestAnimationFrame(frame);}
 }
 function pauseGame(){
   if(!playing||won)return;
   paused=true;keys.clear();if(raf)cancelAnimationFrame(raf);raf=0;updateScore();drawScene();
 }
 function startGame(){
   resetGame();playing=true;paused=false;won=false;updateScore();canvas.focus({preventScroll:true});wake();
 }
 function openGame(open){
   gameOpen=Boolean(open);section.hidden=!gameOpen;
   launch.setAttribute('aria-expanded',String(gameOpen));
   launch.textContent=gameOpen?'🍄 收起蘑菇闯关':'🍄 展开蘑菇闯关';
   if(gameOpen)startGame();
   else{pauseGame();playing=false;if(raf)cancelAnimationFrame(raf);raf=0;}
 }
 function drawFinalMario(){
   const finalCanvas=document.querySelector('#arcadeFinaleMario');
   if(!finalCanvas)return;
   const scale=12;
   finalCanvas.width=spriteW*scale;finalCanvas.height=spriteH*scale;
   const fctx=finalCanvas.getContext('2d');
   sprite.forEach(p=>{fctx.fillStyle=p.color;fctx.fillRect(p.x*scale,p.y*scale,scale,scale);});
   fctx.fillStyle='#fff';fctx.fillRect(6*scale,5*scale,2*scale,2*scale);fctx.fillRect(10*scale,5*scale,2*scale,2*scale);
   fctx.fillStyle='#211916';fctx.fillRect(7*scale,6*scale,scale,scale);fctx.fillRect(11*scale,6*scale,scale,scale);
 }
 function triggerFinale(){
   if(finaleOpen)return;
   finaleOpen=true;document.body.classList.add('arcadePageShake');document.documentElement.classList.add('arcadeNoScroll');
   const finale=document.createElement('div');
   finale.className='arcadeFinale';
   finale.innerHTML='<div class="arcadeFinaleMushroom" aria-hidden="true">🍄</div><div class="arcadeFinaleContent"><div class="arcadeFinaleEyebrow">MUSHROOM POWER · OVERLOAD</div><canvas id="arcadeFinaleMario" class="arcadeFinaleMario" aria-label="转头看向镜头的马里奥"></canvas><div class="arcadeFinaleLook">马里奥转头看向镜头：你还在摸鱼？</div><div class="arcadeFinaleBanner">求求你了，别摸鱼了，上会班吧！</div><button type="button" class="arcadeFinaleClose">我回去报价</button></div>';
   document.body.appendChild(finale);drawFinalMario();
   finale.querySelector('.arcadeFinaleClose').addEventListener('click',()=>{
     finale.remove();finaleOpen=false;document.documentElement.classList.remove('arcadeNoScroll');document.body.classList.remove('arcadePageShake');
     resetGame();playing=false;updateScore();
   });
   window.setTimeout(()=>document.body.classList.remove('arcadePageShake'),1000);
 }
 function isEditable(target){return target&&((target.closest&&target.closest('input,textarea,select,[contenteditable=true]'))||target.isContentEditable);}
 function keyAction(key){
   const k=String(key||'').toLowerCase();
   if(key==='ArrowLeft'||k==='a')return 'left';
   if(key==='ArrowRight'||k==='d')return 'right';
   if(key==='ArrowUp'||k==='w')return 'jump';
   if(key==='ArrowDown'||k==='s')return 'down';
   return '';
 }
 document.addEventListener('keydown',e=>{
   if(!gameOpen||!playing||paused||won||isEditable(e.target))return;
   if(e.key==='Escape'){e.preventDefault();pauseGame();return;}
   const action=keyAction(e.key);if(!action)return;
   e.preventDefault();
   if(action==='jump'&&!keys.has('jump')&&player.ground){player.vy=-430;player.ground=false;}
   keys.add(action);wake();
 });
 document.addEventListener('keyup',e=>{
   const action=keyAction(e.key);if(action)keys.delete(action);
 });
 pauseButton.addEventListener('click',()=>{
   if(won||!playing){if(gameOpen)startGame();return;}
   if(paused){paused=false;updateScore();wake();drawScene();}
   else pauseGame();
 });
 launch.addEventListener('click',()=>openGame(!gameOpen));
 window.addEventListener('blur',pauseGame);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseGame();else wake();});
 desktop.addEventListener?.('change',()=>{
   if(!desktop.matches){openGame(false);launchWrap.style.display='none';}
   else launchWrap.style.display='flex';
 });
 if(!desktop.matches){launchWrap.style.display='none';section.hidden=true;}
 resetGame();
})();