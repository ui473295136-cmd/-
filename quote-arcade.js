/* A small keyboard playground. Its score never changes quotation coins. */
(function(){
 'use strict';
 const header=document.querySelector('.mast');if(!header)return;
 const sprite=[...document.querySelectorAll('.powerupMascot rect')].map(r=>({x:+r.getAttribute('x'),y:+r.getAttribute('y'),color:r.getAttribute('fill')}));
 const accent=document.createElement('span');accent.className='marioLoop';accent.setAttribute('aria-hidden','true');
 accent.innerHTML='<span class="loopBlock">?</span><span class="loopMushroom">🍄</span>'+document.querySelector('.powerupMascot').outerHTML;
 document.querySelector('.mastSubtitle')?.append(accent);
 const section=document.createElement('section');section.className='quoteArcade wrap';section.setAttribute('aria-label','电脑专属蘑菇闯关');
 section.innerHTML='<div class="arcadeToolbar"><div><b>🍄 休息一小关</b><span id="arcadeHint">左右移动 · ↑ 跳跃顶砖 · ↓ 蹲下 · Esc 暂停</span></div><div><span id="arcadeScore" aria-live="polite">演示中</span><button type="button" id="arcadePlay">玩一局</button></div></div><canvas id="arcadeCanvas" width="1000" height="190" tabindex="0" aria-label="蘑菇闯关游戏，左右移动，上键跳跃，下键蹲下，Escape暂停。集齐三朵蘑菇后走到旗杆通关。"></canvas><p>顶出并收集 3 朵蘑菇，前往旗杆通关。游戏成绩单独计算，报价成功才会增加上方金币。</p>';
 header.append(section);
 const canvas=section.querySelector('canvas'),ctx=canvas.getContext('2d'),play=section.querySelector('button'),score=section.querySelector('#arcadeScore');
 if(!ctx)return;
 const desktop=matchMedia('(min-width: 901px) and (hover: hover) and (pointer: fine)'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let playing=false,paused=false,won=false,level=1,raf=0,last=0,time=0,visible=true,player,blocks,mushrooms,collected=0,keys=new Set(),demoTime=0;
 const floor=166;
 function reset(){player={x:35,y:134,vy:0,ground:true,facing:1};blocks=[230,470,710].map(x=>({x,y:72,hit:false,bump:0}));mushrooms=[];collected=0;won=false;keys.clear();updateScore();}
 function updateScore(){score.textContent=!playing?'演示中':won?'第 '+level+' 关通关！':paused?'已暂停':'第 '+level+' 关 · 蘑菇 '+collected+'/3';}
 function drawPerson(x,y,scale=2,crouch=false){ctx.save();ctx.translate(Math.round(x),Math.round(y)+(crouch?12:0));if(player.facing<0){ctx.translate(32,0);ctx.scale(-1,1);}sprite.forEach(p=>{ctx.fillStyle=p.color;ctx.fillRect(p.x*scale,p.y*scale*(crouch?.625:1),scale,scale*(crouch?.625:1));});ctx.restore();}
 function mushroom(x,y){ctx.fillStyle='#fff2ce';ctx.fillRect(x+6,y+11,15,13);ctx.fillStyle='#e73e36';ctx.fillRect(x,y+6,27,10);ctx.fillRect(x+5,y,17,7);ctx.fillStyle='#fff';ctx.fillRect(x+6,y+3,5,5);ctx.fillRect(x+18,y+8,5,5);ctx.fillStyle='#493d31';ctx.fillRect(x+10,y+17,2,4);ctx.fillRect(x+17,y+17,2,4);}
 function scene(){
  const dark=document.documentElement.dataset.theme==='dark';ctx.fillStyle=dark?'#142944':'#c9ecff';ctx.fillRect(0,0,1000,190);
  ctx.fillStyle=dark?'#3a5472':'#fff';[60,370,800].forEach((x,i)=>{const y=22+i%2*16;ctx.fillRect(x,y,70,12);ctx.fillRect(x+15,y-9,35,12);});
  ctx.fillStyle=dark?'#294a47':'#9ad78e';[100,550,860].forEach(x=>{ctx.fillRect(x,137,110,29);ctx.fillRect(x+25,116,60,30);});
  ctx.fillStyle='#49a85b';ctx.fillRect(0,floor,1000,7);ctx.fillStyle=dark?'#624d3c':'#b67b48';ctx.fillRect(0,floor+7,1000,17);ctx.fillStyle='#8e5b38';for(let x=0;x<1000;x+=32)ctx.fillRect(x,179,28,2);
  ctx.fillStyle='#eef7ee';ctx.fillRect(950,45,5,121);ctx.fillStyle='#e94a48';ctx.fillRect(955,45,32,24);ctx.fillStyle='#fff';ctx.font='bold 16px monospace';ctx.fillText('★',962,63);
  blocks.forEach(b=>{const y=b.y-Math.sin(b.bump*Math.PI)*7;ctx.fillStyle=b.hit?'#9b805d':'#a76027';ctx.fillRect(b.x,y,34,34);ctx.fillStyle=b.hit?'#ba9e76':'#ffd157';ctx.fillRect(b.x+3,y+3,28,28);ctx.fillStyle='#825122';ctx.font='bold 25px monospace';ctx.fillText(b.hit?'·':'?',b.x+10,y+25);});
  mushrooms.forEach(m=>{if(!m.taken)mushroom(m.x,m.y);});
  drawPerson(player.x,player.y,2,keys.has('ArrowDown'));
  if(playing&&(paused||won)){ctx.fillStyle='#122439cc';ctx.fillRect(0,0,1000,190);ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='bold 23px sans-serif';ctx.fillText(won?'通关成功！休息好了，继续认真报价。':'已暂停 · 点击继续游戏',500,92);ctx.textAlign='left';}
 }
 function step(dt){
  if(!playing){
   demoTime+=dt;const cycle=demoTime%9;const slot=Math.floor(cycle/3);const phase=cycle%3;
   player.facing=1;player.x=blocks[slot].x+1;player.y=floor-32-(phase<1.5?Math.sin(phase/1.5*Math.PI)*28:0);
   blocks.forEach((b,i)=>{b.hit=i<slot||(i===slot&&phase>.65);b.bump=i===slot&&phase>.6&&phase<.85?(phase-.6)/.25:0;});
   mushrooms=blocks.filter(b=>b.hit).map(b=>({x:b.x+3,y:b.y-26,taken:false}));return;
  }
  if(paused||won)return;
  const crouch=keys.has('ArrowDown'),direction=(keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0);
  player.x=Math.max(0,Math.min(968,player.x+direction*(crouch?80:230)*dt));if(direction)player.facing=direction;
  const oldY=player.y;player.vy+=900*dt;player.y+=player.vy*dt;
  blocks.forEach(b=>{
   b.bump=Math.max(0,b.bump-dt*4);
   if(player.x+28>b.x&&player.x+4<b.x+34){
    if(player.vy<0&&oldY>=b.y+34&&player.y<=b.y+34){player.y=b.y+34;player.vy=20;if(!b.hit){b.hit=true;b.bump=1;mushrooms.push({x:b.x+3,y:b.y-26,vy:-90,taken:false,age:0});}}
    else if(player.vy>=0&&oldY+32<=b.y&&player.y+32>=b.y){player.y=b.y-32;player.vy=0;player.ground=true;}
   }
  });
  if(player.y>=floor-32){player.y=floor-32;player.vy=0;player.ground=true;}
  mushrooms.forEach(m=>{if(m.taken)return;m.age+=dt;m.vy+=400*dt;m.y=Math.min(floor-24,m.y+m.vy*dt);if(m.age>.4&&Math.abs(player.x-m.x)<27&&Math.abs(player.y-m.y)<30){m.taken=true;collected++;updateScore();}});
  if(collected===3&&player.x>920){won=true;keys.clear();updateScore();play.textContent='下一关';}
 }
 function frame(ts){raf=0;const dt=Math.min((ts-(last||ts))/1000,.035);last=ts;time+=dt;step(dt);scene();if(visible&&desktop.matches&&!document.hidden&&((playing&&!paused&&!won)||(!playing&&!reduce.matches)))raf=requestAnimationFrame(frame);}
 function wake(){if(!raf&&desktop.matches&&visible&&!document.hidden){last=0;raf=requestAnimationFrame(frame);}}
 function pause(){keys.clear();if(playing&&!won){paused=true;play.textContent='继续游戏';updateScore();scene();}}
 play.addEventListener('click',()=>{if(!desktop.matches)return;if(!playing||won){if(won)level++;playing=true;paused=false;reset();}else paused=!paused;play.textContent=paused?'继续游戏':'暂停游戏';updateScore();if(!paused)canvas.focus({preventScroll:true});wake();scene();});
 canvas.addEventListener('keydown',e=>{
  if(!desktop.matches||!playing)return;
  if(e.key==='Escape'){e.preventDefault();pause();play.focus();return;}
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)||paused||won)return;
  e.preventDefault();keys.add(e.key);if(e.key==='ArrowUp'&&!e.repeat&&player.ground){player.vy=-360;player.ground=false;}wake();
 });
 canvas.addEventListener('keyup',e=>{if(keys.has(e.key)){e.preventDefault();keys.delete(e.key);}});
 canvas.addEventListener('blur',e=>{if(e.relatedTarget!==play)pause();});window.addEventListener('blur',pause);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else wake();});
 desktop.addEventListener('change',()=>{if(!desktop.matches)pause();wake();});reduce.addEventListener('change',wake);
 new MutationObserver(()=>{scene();wake();}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
 if('IntersectionObserver'in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(!visible)pause();else wake();}).observe(section);
 reset();scene();wake();
})();
