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
 const spriteW=64,spriteH=78,W=1000,H=260,floor=220;
 const blocks=[{x:230,y:124,w:36,h:34,hit:false,bump:0},{x:470,y:124,w:36,h:34,hit:false,bump:0},{x:710,y:124,w:36,h:34,hit:false,bump:0}];
 let player=null,mushrooms=[],collected=0,gameOpen=false,playing=false,paused=false,won=false,raf=0,last=0,keys=new Set(),finale=null,finaleTimers=[];
 function sizeFor(scale){return {w:spriteW*scale,h:spriteH*scale};}
 function resetGame(){
   const scale=.58,size=sizeFor(scale);
   player={x:36,y:floor-size.h,w:size.w,h:size.h,scale,vy:0,ground:true,facing:1};
   mushrooms=[];collected=0;paused=false;won=false;keys.clear();
   blocks.forEach(b=>{b.hit=false;b.bump=0;});
   scoreText('蘑菇 0 / 3');pauseButton.textContent='暂停游戏';
   draw();
 }
 const score=$('arcadeScore'),pauseButton=$('arcadePause'),resetButton=$('arcadeReset');
 function scoreText(s){if(score)score.textContent=s;}
 function drawMario(x,y,scale,facing=1,crouch=false){
   const moving=keys.has('left')||keys.has('right');
   const phase=moving?Math.sin(performance.now()/78)*.22:0;
   ctx.save();
   ctx.translate(Math.round(x),Math.round(y));
   if(facing<0){ctx.translate(spriteW*scale,0);ctx.scale(-1,1);}
   ctx.scale(scale,scale);
   if(crouch){ctx.translate(0,13);ctx.scale(1,.84);}
   ctx.lineJoin='round';ctx.lineCap='round';

   // Shoes and legs: a small, smooth cartoon character rather than pixel tiles.
   ctx.save();ctx.translate(25,58);ctx.rotate(phase);
   ctx.fillStyle='#2457a7';ctx.beginPath();ctx.roundRect(-7,-4,15,15,5);ctx.fill();
   ctx.fillStyle='#663a2b';ctx.beginPath();ctx.ellipse(-1,12,12,6,0,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#f4c48d';ctx.beginPath();ctx.ellipse(1,10,8,2,0,0,Math.PI*2);ctx.fill();
   ctx.restore();
   ctx.save();ctx.translate(42,58);ctx.rotate(-phase);
   ctx.fillStyle='#2457a7';ctx.beginPath();ctx.roundRect(-7,-4,15,15,5);ctx.fill();
   ctx.fillStyle='#663a2b';ctx.beginPath();ctx.ellipse(1,12,12,6,0,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#f4c48d';ctx.beginPath();ctx.ellipse(3,10,8,2,0,0,Math.PI*2);ctx.fill();
   ctx.restore();

   // Red shirt and blue overalls.
   ctx.fillStyle='#e33b32';ctx.beginPath();ctx.moveTo(18,32);ctx.quadraticCurveTo(31,25,46,33);ctx.lineTo(53,52);ctx.quadraticCurveTo(48,59,43,55);ctx.lineTo(40,46);ctx.lineTo(40,66);ctx.quadraticCurveTo(32,72,22,66);ctx.lineTo(23,46);ctx.lineTo(17,55);ctx.quadraticCurveTo(10,58,8,52);ctx.closePath();ctx.fill();
   ctx.fillStyle='#245db5';ctx.beginPath();ctx.moveTo(19,43);ctx.quadraticCurveTo(31,38,45,43);ctx.lineTo(47,65);ctx.quadraticCurveTo(33,73,19,65);ctx.closePath();ctx.fill();
   ctx.fillStyle='#3779d1';ctx.beginPath();ctx.roundRect(20,36,8,20,4);ctx.roundRect(37,36,8,20,4);ctx.fill();
   ctx.fillStyle='#f6d36c';ctx.beginPath();ctx.arc(24,48,2.5,0,Math.PI*2);ctx.arc(41,48,2.5,0,Math.PI*2);ctx.fill();
   ctx.strokeStyle='#183e7c';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(21,60);ctx.lineTo(45,60);ctx.stroke();

   // Arms and white cartoon gloves.
   ctx.save();ctx.translate(15,40);ctx.rotate(-phase*.55-.12);
   ctx.fillStyle='#e33b32';ctx.beginPath();ctx.roundRect(-7,-5,12,19,5);ctx.fill();
   ctx.fillStyle='#f4c48d';ctx.beginPath();ctx.roundRect(-5,10,9,11,4);ctx.fill();
   ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(-1,23,7,0,Math.PI*2);ctx.fill();
   ctx.strokeStyle='#d8dce4';ctx.lineWidth=1;ctx.stroke();
   ctx.restore();
   ctx.save();ctx.translate(48,40);ctx.rotate(phase*.55+.12);
   ctx.fillStyle='#e33b32';ctx.beginPath();ctx.roundRect(-1,-5,12,19,5);ctx.fill();
   ctx.fillStyle='#f4c48d';ctx.beginPath();ctx.roundRect(2,10,9,11,4);ctx.fill();
   ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(7,23,7,0,Math.PI*2);ctx.fill();
   ctx.strokeStyle='#d8dce4';ctx.lineWidth=1;ctx.stroke();
   ctx.restore();

   // Head, hair, face and expressive features.
   ctx.fillStyle='#633b2e';ctx.beginPath();ctx.arc(32,23,18,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#f5c895';ctx.beginPath();ctx.ellipse(33,24,15,17,0,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#633b2e';ctx.beginPath();ctx.arc(18,24,6,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(27,21,3.2,5,0,0,Math.PI*2);ctx.ellipse(38,21,3.2,5,0,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#24252a';ctx.beginPath();ctx.arc(28,22,1.8,0,Math.PI*2);ctx.arc(39,22,1.8,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#e9a96e';ctx.beginPath();ctx.ellipse(43,29,5,4,0,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#f1ad83';ctx.beginPath();ctx.arc(44,30,5,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#513127';ctx.beginPath();ctx.moveTo(21,29);ctx.quadraticCurveTo(24,26,29,29);ctx.quadraticCurveTo(33,26,37,29);ctx.quadraticCurveTo(41,27,44,30);ctx.quadraticCurveTo(41,38,33,36);ctx.quadraticCurveTo(24,38,21,29);ctx.fill();
   ctx.strokeStyle='#9d4d3d';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(35,35,4,0.15,1.8);ctx.stroke();

   // Red cap with a small white emblem.
   ctx.fillStyle='#a92728';ctx.beginPath();ctx.moveTo(14,13);ctx.quadraticCurveTo(14,-2,31,-3);ctx.quadraticCurveTo(48,-3,51,12);ctx.lineTo(48,16);ctx.lineTo(18,17);ctx.closePath();ctx.fill();
   ctx.fillStyle='#e8443b';ctx.beginPath();ctx.ellipse(33,12,21,5,0,Math.PI,Math.PI*2);ctx.fill();
   ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(33,8,5.2,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#d73832';ctx.font='bold 7px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('M',33,8.5);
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
   player.scale=.58+collected*.13;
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
   if(finale)clearFinale();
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
 function clearFinale(){
   finaleTimers.forEach(timer=>window.clearTimeout(timer));finaleTimers=[];
   if(finale){finale.remove();finale=null;}
   document.documentElement.classList.remove('arcadeNoScroll');
 }
 function finaleLater(fn,delay){finaleTimers.push(window.setTimeout(fn,delay));}
 function showFinale(){
   if(finale)return;
   document.documentElement.classList.add('arcadeNoScroll');
   finale=document.createElement('div');finale.className='arcadeFinale';finale.setAttribute('role','dialog');finale.setAttribute('aria-modal','true');finale.setAttribute('aria-label','马里奥通关彩蛋');
   finale.innerHTML=String.raw`<div class="arcadeFinaleMushroom" aria-hidden="true">🍄</div>
    <div class="arcadeFinaleStage">
     <div class="arcadeFinaleSpeech" aria-live="polite">
      <span class="arcadeFinaleSpeechTail" aria-hidden="true"></span>
      <span class="arcadeSpeechClose" aria-hidden="true">×</span>
      <p>别摸鱼了，求求你上会班吧。</p>
     </div>
     <div class="arcadeFinaleMarioWrap" aria-hidden="true">
      <svg class="arcadeCharacter" viewBox="0 0 220 270" xmlns="http://www.w3.org/2000/svg">
       <defs>
        <linearGradient id="marioCapGradient" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ff6558"/><stop offset="1" stop-color="#b9272b"/></linearGradient>
        <linearGradient id="marioOverallGradient" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#4389e4"/><stop offset="1" stop-color="#194b9a"/></linearGradient>
        <linearGradient id="marioSkinGradient" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffdfb2"/><stop offset="1" stop-color="#e9a66e"/></linearGradient>
       </defs>
       <ellipse cx="111" cy="258" rx="66" ry="9" fill="#392a24" opacity=".16"/>
       <g class="arcadeLegBack">
        <path d="M76 194 Q69 217 76 239 L98 242 Q107 220 106 199Z" fill="#2458a7"/>
        <path d="M72 235 Q87 229 103 240 Q111 247 103 256 L67 256 Q59 251 72 235Z" fill="#6b3d2d"/>
        <path d="M70 248 Q83 245 98 250" fill="none" stroke="#f0c58f" stroke-width="3" stroke-linecap="round"/>
       </g>
       <g class="arcadeLegFront">
        <path d="M111 195 Q108 220 119 240 L145 239 Q153 219 145 195Z" fill="url(#marioOverallGradient)"/>
        <path d="M116 235 Q134 230 151 240 Q160 249 150 257 L112 257 Q104 251 116 235Z" fill="#71412e"/>
        <path d="M119 248 Q134 245 148 250" fill="none" stroke="#f0c58f" stroke-width="3" stroke-linecap="round"/>
       </g>
       <path d="M70 131 Q85 111 112 115 Q146 113 163 137 L158 201 Q116 218 72 200Z" fill="#e43e36"/>
       <path d="M77 148 Q108 132 153 147 L158 202 Q113 219 72 200Z" fill="url(#marioOverallGradient)"/>
       <path d="M83 139 Q91 131 101 137 L111 176 L94 181Z" fill="#3274c9"/>
       <path d="M144 137 Q154 132 161 142 L147 181 L131 176Z" fill="#3274c9"/>
       <circle cx="98" cy="159" r="5" fill="#ffd46b" stroke="#a66a30" stroke-width="1.5"/>
       <circle cx="143" cy="159" r="5" fill="#ffd46b" stroke="#a66a30" stroke-width="1.5"/>
       <path d="M92 190 Q116 197 142 190" fill="none" stroke="#173f83" stroke-width="3" stroke-linecap="round"/>
       <g class="arcadeLeftArm">
        <path d="M76 139 Q60 144 55 166 L48 190 Q46 202 57 205 Q68 207 73 195 L91 160Z" fill="#e43e36"/>
        <path d="M52 190 Q43 203 51 214 Q61 222 70 211 L76 198Z" fill="url(#marioSkinGradient)"/>
        <path d="M48 207 Q36 211 40 225 Q44 237 58 231 Q69 225 65 215 Q61 205 48 207Z" fill="#fff" stroke="#d6dce8" stroke-width="2"/>
       </g>
       <g class="arcadeRightArm">
        <path d="M151 137 Q173 137 183 158 L194 183 Q198 196 186 201 Q174 205 168 191 L146 160Z" fill="#e43e36"/>
        <path d="M184 183 Q198 186 203 198 Q207 211 195 216 L180 205Z" fill="url(#marioSkinGradient)"/>
        <path d="M189 202 Q201 197 210 208 Q217 218 207 228 Q197 238 186 227 Q178 215 189 202Z" fill="#fff" stroke="#d6dce8" stroke-width="2"/>
        <path d="M192 211 Q198 206 203 212" fill="none" stroke="#d3d8e2" stroke-width="2" stroke-linecap="round"/>
       </g>
       <g class="arcadeCharacterHead">
        <path d="M72 83 Q72 48 108 43 Q147 43 157 79 L151 121 Q136 145 105 141 Q77 136 69 111Z" fill="#613a2d"/>
        <ellipse cx="79" cy="102" rx="11" ry="15" fill="#d99564"/>
        <ellipse cx="150" cy="102" rx="11" ry="15" fill="#d99564"/>
        <path d="M77 81 Q78 55 107 52 Q141 51 153 82 L151 111 Q142 137 111 138 Q82 135 75 111Z" fill="url(#marioSkinGradient)"/>
        <path d="M81 91 Q91 82 102 89" fill="none" stroke="#754333" stroke-width="5" stroke-linecap="round"/>
        <path d="M117 89 Q130 81 143 91" fill="none" stroke="#754333" stroke-width="5" stroke-linecap="round"/>
        <g class="arcadeCharacterEyes">
         <ellipse cx="99" cy="101" rx="7" ry="10" fill="#fff"/>
         <ellipse cx="130" cy="101" rx="7" ry="10" fill="#fff"/>
         <ellipse cx="101" cy="103" rx="3.1" ry="5.2" fill="#26344a"/>
         <ellipse cx="132" cy="103" rx="3.1" ry="5.2" fill="#26344a"/>
         <circle cx="102" cy="101" r="1.3" fill="#fff"/>
         <circle cx="133" cy="101" r="1.3" fill="#fff"/>
        </g>
        <path d="M111 105 Q125 103 127 115 Q128 125 115 126 Q104 124 105 116 Q106 109 111 105Z" fill="#efb27f"/>
        <path d="M84 119 Q91 108 104 116 Q113 109 122 116 Q137 106 146 119 Q143 139 117 137 Q91 139 84 119Z" fill="#553128"/>
        <path d="M105 137 Q116 143 128 136" fill="none" stroke="#a44e46" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M75 80 Q79 43 111 39 Q146 39 156 78 L148 85 Q115 67 82 88Z" fill="url(#marioCapGradient)"/>
        <path d="M76 78 Q112 64 157 78 Q165 86 153 91 Q112 81 78 93 Q68 88 76 78Z" fill="#d93331"/>
        <ellipse cx="116" cy="78" rx="15" ry="12" fill="#fff4e7"/>
        <text x="116" y="83" fill="#c93231" font-size="15" font-weight="900" text-anchor="middle" font-family="Arial,sans-serif">M</text>
       </g>
      </svg>
     </div>
    </div>`;
   document.body.appendChild(finale);

   finaleLater(()=>finale?.classList.add('is-looking'),450);
   finaleLater(()=>finale?.classList.add('is-speaking'),1120);
   finaleLater(()=>finale?.classList.add('is-walking'),2900);
   finaleLater(()=>finale?.classList.add('is-tapping'),4150);
   finaleLater(()=>{
     if(!finale)return;
     finale.classList.add('is-closing');
     finaleLater(()=>{
       clearFinale();
       if(gameOpen)startGame();
     },520);
   },4750);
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