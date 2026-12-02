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
 const spriteW=52,spriteH=70,W=1000,H=260,floor=220;
 const blocks=[{x:230,y:124,w:36,h:34,hit:false,bump:0},{x:470,y:124,w:36,h:34,hit:false,bump:0},{x:710,y:124,w:36,h:34,hit:false,bump:0}];
 let player=null,mushrooms=[],collected=0,gameOpen=false,playing=false,paused=false,won=false,raf=0,last=0,keys=new Set(),finale=null,finaleTimers=[];
 function sizeFor(scale){return {w:spriteW*scale,h:spriteH*scale};}
 function resetGame(){
   const scale=.68,size=sizeFor(scale);
   player={x:36,y:floor-size.h,w:size.w,h:size.h,scale,scaleTarget:scale,vy:0,ground:true,facing:1};
   mushrooms=[];collected=0;paused=false;won=false;keys.clear();
   blocks.forEach(b=>{b.hit=false;b.bump=0;});
   scoreText('蘑菇 0 / 3');pauseButton.textContent='暂停游戏';
   draw();
 }
 const score=$('arcadeScore'),pauseButton=$('arcadePause'),resetButton=$('arcadeReset');
 function scoreText(s){if(score)score.textContent=s;}
 function drawMario(p){
   const t=performance.now()/1000;
   const running=(keys.has('left')||keys.has('right'))&&p.ground;
   const jumping=!p.ground&&p.vy<0;
   const falling=!p.ground&&p.vy>=0;
   const cycle=running?Math.sin(t*14):0;
   const bob=running?Math.abs(Math.sin(t*14))*2.1:(jumping?-1.8:falling?1.2:Math.sin(t*3)*.55);
   const crouch=keys.has('down')&&p.ground;
   ctx.save();
   ctx.translate(Math.round(p.x),Math.round(p.y+bob));
   if(p.facing<0){ctx.translate(spriteW*p.scale,0);ctx.scale(-1,1);}
   ctx.scale(p.scale,p.scale);
   if(crouch){ctx.translate(0,9);ctx.scale(1,.86);}
   ctx.lineJoin='round';ctx.lineCap='round';

   // Classic Mario boots and articulated legs.
   const leftLeg=running?cycle*.66:(jumping?-.48:falling?.3:0);
   const rightLeg=running?-cycle*.66:(jumping?.48:falling?-.25:0);
   function leg(x,angle){
     ctx.save();ctx.translate(x,49);ctx.rotate(angle);
     ctx.fillStyle='#2459a9';ctx.beginPath();ctx.roundRect(-5,-3,11,13,3);ctx.fill();
     ctx.fillStyle='#633a2c';ctx.beginPath();ctx.ellipse(0,10,9,5,0,0,Math.PI*2);ctx.fill();
     ctx.fillStyle='#8b5740';ctx.beginPath();ctx.ellipse(1,8,6,2,0,0,Math.PI*2);ctx.fill();
     ctx.restore();
   }
   leg(21,leftLeg);leg(34,rightLeg);

   // Red shirt and blue dungarees.
   ctx.fillStyle='#e43c32';ctx.beginPath();ctx.moveTo(15,30);ctx.quadraticCurveTo(25,25,38,30);ctx.lineTo(45,49);ctx.quadraticCurveTo(41,54,36,51);ctx.lineTo(34,43);ctx.lineTo(34,57);ctx.quadraticCurveTo(26,62,18,57);ctx.lineTo(18,43);ctx.lineTo(13,51);ctx.quadraticCurveTo(8,53,7,48);ctx.closePath();ctx.fill();
   ctx.fillStyle='#2360b9';ctx.beginPath();ctx.moveTo(16,39);ctx.quadraticCurveTo(26,35,37,39);ctx.lineTo(40,56);ctx.quadraticCurveTo(27,63,14,56);ctx.closePath();ctx.fill();
   ctx.fillStyle='#4387dc';ctx.beginPath();ctx.roundRect(17,34,7,17,3);ctx.roundRect(32,34,7,17,3);ctx.fill();
   ctx.fillStyle='#ffd66d';ctx.beginPath();ctx.arc(20.5,46,2,0,Math.PI*2);ctx.arc(35.5,46,2,0,Math.PI*2);ctx.fill();

   // Arms swing opposite to the legs while running; both lift on a jump.
   const leftArm=running?-cycle*.7:(jumping?-.92:falling?.28:Math.sin(t*2)*.035);
   const rightArm=running?cycle*.7:(jumping?.92:falling?-.28:-Math.sin(t*2)*.035);
   function arm(x,angle,side){
     ctx.save();ctx.translate(x,35);ctx.rotate(angle);
     ctx.fillStyle='#e43c32';ctx.beginPath();ctx.roundRect(side<0?-9:-1,-2,10,16,4);ctx.fill();
     ctx.fillStyle='#f4c28b';ctx.beginPath();ctx.roundRect(side<0?-8:0,10,9,8,3);ctx.fill();
     ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(side<0?-4:5,21,6,6,0,0,Math.PI*2);ctx.fill();
     ctx.strokeStyle='#d8dce4';ctx.lineWidth=.8;ctx.stroke();
     ctx.restore();
   }
   arm(14,leftArm,-1);arm(39,rightArm,1);

   // Face, ears, nose and signature thick moustache.
   ctx.fillStyle='#663d2f';ctx.beginPath();ctx.arc(26,22,17,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#f5c995';ctx.beginPath();ctx.ellipse(27,24,14,16,0,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#d99a68';ctx.beginPath();ctx.ellipse(13,25,4,6,0,0,Math.PI*2);ctx.ellipse(40,25,4,6,0,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(22,21,2.8,4.4,0,0,Math.PI*2);ctx.ellipse(32,21,2.8,4.4,0,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#263344';ctx.beginPath();ctx.arc(23,22,1.55,0,Math.PI*2);ctx.arc(33,22,1.55,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#f0b07e';ctx.beginPath();ctx.ellipse(38,29,5,4,0,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#563329';ctx.beginPath();ctx.moveTo(18,29);ctx.quadraticCurveTo(22,25,27,29);ctx.quadraticCurveTo(31,25,35,29);ctx.quadraticCurveTo(40,27,42,31);ctx.quadraticCurveTo(38,39,30,36);ctx.quadraticCurveTo(21,39,18,29);ctx.fill();

   // Iconic red cap with the M badge.
   ctx.fillStyle='#a82c2b';ctx.beginPath();ctx.moveTo(10,15);ctx.quadraticCurveTo(10,-2,26,-3);ctx.quadraticCurveTo(43,-3,45,14);ctx.lineTo(41,18);ctx.lineTo(14,18);ctx.closePath();ctx.fill();
   ctx.fillStyle='#ed493e';ctx.beginPath();ctx.ellipse(27,14,19,5,0,Math.PI,Math.PI*2);ctx.fill();
   ctx.fillStyle='#fff5e8';ctx.beginPath();ctx.arc(27,9,5.2,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#d73531';ctx.font='bold 7px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('M',27,9.5);
   ctx.restore();
 }
 function drawMushroom(x,y){
   ctx.save();ctx.translate(x,y);
   ctx.fillStyle='#f7e5c8';ctx.beginPath();ctx.roundRect(8,12,13,13,4);ctx.fill();
   ctx.fillStyle='#d9b996';ctx.beginPath();ctx.roundRect(11,19,7,5,2);ctx.fill();
   ctx.fillStyle='#d93d35';ctx.beginPath();ctx.moveTo(1,13);ctx.bezierCurveTo(-1,3,6,-1,14,-1);ctx.bezierCurveTo(23,-1,30,4,28,13);ctx.quadraticCurveTo(14,18,1,13);ctx.fill();
   ctx.fillStyle='#fff8ec';ctx.beginPath();ctx.ellipse(8,7,3.4,4.2,-.25,0,Math.PI*2);ctx.ellipse(21,9,3,3.6,.25,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#5c3c31';ctx.beginPath();ctx.ellipse(11,21,1.2,2,0,0,Math.PI*2);ctx.ellipse(19,21,1.2,2,0,0,Math.PI*2);ctx.fill();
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
   if(player)drawMario(player);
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
   player.scaleTarget=.68+collected*.14;
   scoreText('蘑菇 '+collected+' / 3');
   if(collected>=3){
     won=true;playing=false;paused=false;keys.clear();
     if(raf)cancelAnimationFrame(raf);raf=0;
     scoreText('通关成功！');pauseButton.textContent='再玩一次';
     // Let the final power-up visibly grow Mario before the full-screen victory scene.
     const fromScale=player.scale,finalScale=Math.max(player.scaleTarget,1.28);
     const feet=player.y+player.h,started=performance.now(),duration=560;
     function finalGrow(now){
       const progress=Math.min(1,(now-started)/duration);
       const eased=1-Math.pow(1-progress,3);
       player.scale=fromScale+(finalScale-fromScale)*eased;
       const size=sizeFor(player.scale);player.w=size.w;player.h=size.h;player.y=feet-player.h;
       draw();
       if(progress<1)requestAnimationFrame(finalGrow);
       else showFinale();
     }
     requestAnimationFrame(finalGrow);
   }
 }
 function update(dt){
   if(!playing||paused||won)return;
   const dir=(keys.has('right')?1:0)-(keys.has('left')?1:0);
   if(dir){player.x=Math.max(0,Math.min(W-player.w,player.x+dir*300*dt));player.facing=dir;}
   const feetBeforeGrowth=player.y+player.h;
   player.scale+=(player.scaleTarget-player.scale)*Math.min(1,dt*9);
   const grownSize=sizeFor(player.scale);player.w=grownSize.w;player.h=grownSize.h;
   player.y=Math.min(floor-player.h,feetBeforeGrowth-player.h);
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

   finaleLater(()=>finale?.classList.add('is-looking'),520);
   finaleLater(()=>finale?.classList.add('is-speaking'),1600);
   finaleLater(()=>finale?.classList.add('is-walking'),3950);
   finaleLater(()=>finale?.classList.add('is-tapping'),5550);
   finaleLater(()=>{
     if(!finale)return;
     finale.classList.add('is-closing');
     finaleLater(()=>{
       clearFinale();
       if(gameOpen)startGame();
     },560);
   },6450);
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