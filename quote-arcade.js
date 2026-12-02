/* Mario arcade for desktop: tab-integrated, three guaranteed collectible mushrooms. */
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const nav=document.querySelector('.workspaceNav');
 const tab=$('marioGameTab');
 const panel=$('marioGamePanel');
 const canvas=$('arcadeCanvas');
 const brandSprite=document.querySelector('.brandBlock .powerupMascot')||document.querySelector('.powerupMascot');
 const loop=$('marioLoop');
 if(loop&&brandSprite&&!loop.querySelector('.powerupMascot')){
   const clone=brandSprite.cloneNode(true);
   clone.removeAttribute('id');clone.setAttribute('aria-hidden','true');
   loop.insertBefore(clone,loop.firstChild);
 }
 if(!nav||!tab||!panel||!canvas)return;
 const desktop=window.matchMedia('(min-width: 901px) and (hover: hover) and (pointer: fine)');
 if(!desktop.matches)return;
 const ctx=canvas.getContext('2d');
 if(!ctx)return;
 const sprite=[...(brandSprite?.querySelectorAll('rect')||[])].map(r=>({
   x:Number(r.getAttribute('x'))||0,
   y:Number(r.getAttribute('y'))||0,
   color:r.getAttribute('fill')||'#333'
 }));
 if(!sprite.length)return;
 const spriteW=16,spriteH=16,W=1000,H=260,floor=220;
 const blocks=[{x:230,y:124,w:36,h:34,hit:false,bump:0},{x:470,y:124,w:36,h:34,hit:false,bump:0},{x:710,y:124,w:36,h:34,hit:false,bump:0}];
 let player=null,mushrooms=[],collected=0,gameOpen=false,playing=false,paused=false,won=false,raf=0,last=0,keys=new Set(),finale=null;
 function sizeFor(scale){return {w:spriteW*scale,h:spriteH*scale};}
 function resetGame(){
   const scale=2.15,size=sizeFor(scale);
   player={x:36,y:floor-size.h,w:size.w,h:size.h,scale,vy:0,ground:true,facing:1};
   mushrooms=[];collected=0;paused=false;won=false;keys.clear();
   blocks.forEach(b=>{b.hit=false;b.bump=0;});
   scoreText('蘑菇 0 / 3');pauseButton.textContent='暂停游戏';
   draw();
 }
 const score=$('arcadeScore'),pauseButton=$('arcadePause'),resetButton=$('arcadeReset');
 function scoreText(s){if(score)score.textContent=s;}
 function drawMario(x,y,scale,facing=1,crouch=false,look=false){
   ctx.save();
   ctx.translate(Math.round(x),Math.round(y));
   if(facing<0){ctx.translate(spriteW*scale,0);ctx.scale(-1,1);}
   if(crouch)ctx.scale(1,.72);
   for(const p of sprite){ctx.fillStyle=p.color;ctx.fillRect(p.x*scale,p.y*scale,scale,scale);}
   if(look){
     ctx.fillStyle='#fff';ctx.fillRect(6*scale,5*scale,2*scale,2*scale);ctx.fillRect(10*scale,5*scale,2*scale,2*scale);
     ctx.fillStyle='#211916';ctx.fillRect(7*scale,6*scale,scale,scale);ctx.fillRect(11*scale,6*scale,scale,scale);
   }
   ctx.restore();
 }
 function drawMushroom(x,y){
   ctx.save();ctx.translate(Math.round(x),Math.round(y));
   ctx.fillStyle='#fff0d2';ctx.fillRect(7,12,14,12);
   ctx.fillStyle='#e84539';ctx.fillRect(0,7,28,10);ctx.fillRect(5,1,18,8);
   ctx.fillStyle='#fff';ctx.fillRect(6,4,5,5);ctx.fillRect(19,9,5,5);
   ctx.fillStyle='#4a382e';ctx.fillRect(10,18,2,4);ctx.fillRect(17,18,2,4);
   ctx.restore();
 }
 function drawBlock(b){
   const y=b.y-(b.bump>0?Math.sin(b.bump*Math.PI)*7:0);
   ctx.fillStyle=b.hit?'#9b805d':'#a76027';ctx.fillRect(b.x,y,b.w,b.h);
   ctx.fillStyle=b.hit?'#ba9e76':'#ffd157';ctx.fillRect(b.x+3,y+3,b.w-6,b.h-6);
   ctx.strokeStyle='#8d5a27';ctx.lineWidth=2;ctx.strokeRect(b.x+4,y+4,b.w-8,b.h-8);
   ctx.fillStyle=b.hit?'#806a50':'#825122';ctx.font='bold 25px monospace';ctx.textAlign='center';ctx.fillText(b.hit?'·':'?',b.x+b.w/2,y+27);ctx.textAlign='left';
 }
 function draw(){
   const dark=document.documentElement.dataset.theme==='dark';
   ctx.clearRect(0,0,W,H);
   ctx.fillStyle=dark?'#142943':'#c9ecff';ctx.fillRect(0,0,W,H);
   ctx.fillStyle=dark?'#304b65':'#fff';
   [[75,32],[395,24],[820,37]].forEach(([x,y])=>{ctx.fillRect(x,y,78,12);ctx.fillRect(x+14,y-10,46,12);});
   ctx.fillStyle=dark?'#31544d':'#9bd58f';
   [95,520,865].forEach(x=>{ctx.fillRect(x,190,115,30);ctx.fillRect(x+25,166,65,28);});
   ctx.fillStyle='#4ba65a';ctx.fillRect(0,floor,W,7);
   ctx.fillStyle=dark?'#624d3c':'#b77b49';ctx.fillRect(0,floor+7,W,H-floor-7);
   ctx.fillStyle='#8e5b38';for(let x=0;x<W;x+=32)ctx.fillRect(x,floor+20,27,2);
   blocks.forEach(drawBlock);
   mushrooms.forEach(m=>{if(!m.taken)drawMushroom(m.x,m.y);});
   if(player)drawMario(player.x,player.y,player.scale,player.facing,keys.has('down'),false);
   if(paused&&gameOpen){
     ctx.fillStyle='rgba(18,34,52,.72)';ctx.fillRect(0,0,W,H);
     ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='bold 25px sans-serif';ctx.fillText('已暂停 · 点击继续游戏',W/2,132);ctx.textAlign='left';
   }
 }
 function spawnMushroom(block){
   mushrooms.push({x:block.x+4,y:block.y-26,w:28,h:24,vy:-150,grounded:false,age:0,taken:false});
 }
 function collect(m){
   if(m.taken||won)return;
   m.taken=true;collected++;
   const feet=player.y+player.h;
   player.scale=2.15+collected*.72;
   const size=sizeFor(player.scale);player.w=size.w;player.h=size.h;
   player.y=Math.min(floor-player.h,feet-player.h);
   scoreText('蘑菇 '+collected+' / 3');
   if(collected>=3){
     won=true;playing=false;paused=false;keys.clear();
     if(raf)cancelAnimationFrame(raf);raf=0;
     scoreText('通关成功！');pauseButton.textContent='再玩一次';draw();showFinale();
   }
 }
 function update(dt){
   if(!playing||paused||won)return;
   const dir=(keys.has('right')?1:0)-(keys.has('left')?1:0);
   if(dir){player.x=Math.max(0,Math.min(W-player.w,player.x+dir*300*dt));player.facing=dir;}
   const oldTop=player.y;
   player.vy+=1120*dt;
   player.y+=player.vy*dt;
   if(player.vy<0){
     for(const b of blocks){
       if(b.hit)continue;
       const horizontal=player.x+player.w>b.x+2&&player.x<b.x+b.w-2;
       const bottom=b.y+b.h;
       if(horizontal&&oldTop>=bottom&&player.y<=bottom){
         player.y=bottom;player.vy=75;b.hit=true;b.bump=1;spawnMushroom(b);
         scoreText('砖块 '+blocks.filter(x=>x.hit).length+' / 3 · 蘑菇正在靠近');
         break;
       }
     }
   }
   blocks.forEach(b=>b.bump=Math.max(0,b.bump-dt*3.8));
   if(player.y+player.h>=floor){player.y=floor-player.h;player.vy=0;player.ground=true;}
   else player.ground=false;
   for(const m of mushrooms){
     if(m.taken)continue;
     m.age+=dt;
     if(!m.grounded){
       m.vy+=520*dt;m.y+=m.vy*dt;
       if(m.y+m.h>=floor){m.y=floor-m.h;m.vy=0;m.grounded=true;}
     }else{
       const playerCenter=player.x+player.w/2,mushroomCenter=m.x+m.w/2;
       const direction=Math.sign(playerCenter-mushroomCenter);
       m.x+=direction*145*dt;
       m.x=Math.max(0,Math.min(W-m.w,m.x));
     }
     const overlapX=player.x+player.w+7>m.x&&player.x-7<m.x+m.w;
     const overlapY=player.y+player.h>m.y+2&&player.y<m.y+m.h-1;
     if(overlapX&&overlapY)collect(m);
   }
 }
 function frame(ts){
   raf=0;const dt=Math.min((ts-(last||ts))/1000,.032);last=ts;
   update(dt);draw();
   if(gameOpen&&playing&&!paused&&!won&&!document.hidden)raf=requestAnimationFrame(frame);
 }
 function wake(){
   if(!raf&&gameOpen&&playing&&!paused&&!won&&!document.hidden){last=0;raf=requestAnimationFrame(frame);}
 }
 function startGame(){
   resetGame();playing=true;paused=false;won=false;pauseButton.textContent='暂停游戏';canvas.focus({preventScroll:true});wake();
 }
 function pauseGame(){
   if(!playing||won)return;
   paused=true;keys.clear();if(raf)cancelAnimationFrame(raf);raf=0;
   pauseButton.textContent='继续游戏';draw();
 }
 function closePanel(){
   gameOpen=false;panel.hidden=true;tab.classList.remove('active');tab.setAttribute('aria-expanded','false');
   playing=false;paused=false;keys.clear();if(raf)cancelAnimationFrame(raf);raf=0;
 }
 function openPanel(){
   gameOpen=true;panel.hidden=false;tab.classList.add('active');tab.setAttribute('aria-expanded','true');
   startGame();
   requestAnimationFrame(()=>panel.scrollIntoView({behavior:'smooth',block:'start'}));
 }
 function togglePanel(){
   if(gameOpen)closePanel();else openPanel();
 }
 tab.addEventListener('click',e=>{e.preventDefault();togglePanel();});
 nav.querySelectorAll('a:not(#marioGameTab)').forEach(a=>a.addEventListener('click',()=>{if(gameOpen)closePanel();}));
 pauseButton.addEventListener('click',()=>{
   if(won){startGame();return;}
   if(!playing){if(gameOpen)startGame();return;}
   if(paused){paused=false;pauseButton.textContent='暂停游戏';draw();wake();}
   else pauseGame();
 });
 resetButton.addEventListener('click',()=>{if(gameOpen)startGame();});
 function finaleMario(){
   const target=$('arcadeFinaleMario');if(!target)return;
   const scale=12;target.width=spriteW*scale;target.height=spriteH*scale;
   const fctx=target.getContext('2d');
   sprite.forEach(p=>{fctx.fillStyle=p.color;fctx.fillRect(p.x*scale,p.y*scale,scale,scale);});
   fctx.fillStyle='#fff';fctx.fillRect(6*scale,5*scale,2*scale,2*scale);fctx.fillRect(10*scale,5*scale,2*scale,2*scale);
   fctx.fillStyle='#211916';fctx.fillRect(7*scale,6*scale,scale,scale);fctx.fillRect(11*scale,6*scale,scale,scale);
 }
 function showFinale(){
   if(finale)return;
   document.body.classList.add('arcadePageShake');document.documentElement.classList.add('arcadeNoScroll');
   finale=document.createElement('div');finale.className='arcadeFinale';
   finale.innerHTML='<div class="arcadeFinaleMushroom" aria-hidden="true">🍄</div><div class="arcadeFinaleContent"><div class="arcadeFinaleEyebrow">MUSHROOM POWER · OVERLOAD</div><canvas id="arcadeFinaleMario" class="arcadeFinaleMario" aria-label="转头看向镜头的马里奥"></canvas><div class="arcadeFinaleLook">马里奥转头看向镜头：你还在摸鱼？</div><div class="arcadeFinaleBanner">求求你了，别摸鱼了，上会班吧！</div><button type="button" class="arcadeFinaleClose">我回去报价</button></div>';
   document.body.appendChild(finale);finaleMario();
   finale.querySelector('.arcadeFinaleClose').addEventListener('click',()=>{
     finale.remove();finale=null;document.documentElement.classList.remove('arcadeNoScroll');document.body.classList.remove('arcadePageShake');
     if(gameOpen)startGame();
   });
   window.setTimeout(()=>document.body.classList.remove('arcadePageShake'),1000);
 }
 function actionFor(key){
   const k=String(key).toLowerCase();
   if(key==='ArrowLeft'||k==='a')return 'left';
   if(key==='ArrowRight'||k==='d')return 'right';
   if(key==='ArrowUp'||k==='w'||key===' ')return 'jump';
   if(key==='ArrowDown'||k==='s')return 'down';
   return '';
 }
 function editable(target){return target?.closest?.('input,textarea,select,[contenteditable=true]')||target?.isContentEditable;}
 document.addEventListener('keydown',e=>{
   if(!gameOpen||!playing||paused||won||editable(e.target))return;
   if(e.key==='Escape'){e.preventDefault();pauseGame();return;}
   const action=actionFor(e.key);if(!action)return;
   e.preventDefault();
   if(action==='jump'&&!keys.has('jump')&&player.ground){player.vy=-525;player.ground=false;}
   keys.add(action);wake();
 });
 document.addEventListener('keyup',e=>{const action=actionFor(e.key);if(action)keys.delete(action);});
 window.addEventListener('blur',()=>{if(gameOpen)pauseGame();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseGame();else wake();});
 desktop.addEventListener?.('change',e=>{if(!e.matches&&gameOpen)closePanel();});
 resetGame();
})();