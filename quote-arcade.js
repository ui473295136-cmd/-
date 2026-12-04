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
   clone.querySelectorAll('[id]').forEach(node=>{
    const oldId=node.id,newId=oldId+'-loop';node.id=newId;
    clone.querySelectorAll('*').forEach(child=>{
     ['fill','stroke','filter'].forEach(attr=>{
      const value=child.getAttribute(attr);
      if(value&&value.indexOf('url(#'+oldId+')')>=0)child.setAttribute(attr,value.split('url(#'+oldId+')').join('url(#'+newId+')'));
     });
    });
   });
   loop.insertBefore(clone,loop.firstChild);
  }
 if(!nav||!tab||!panel||!canvas)return;
 const desktop=window.matchMedia('(min-width: 901px) and (hover: hover) and (pointer: fine)');
 if(!desktop.matches)return;
 const ctx=canvas.getContext('2d');
 if(!ctx)return;
 const spriteW=52,spriteH=70,W=1000,H=260,floor=220;
 const blocks=[{x:230,y:110,w:36,h:34,hit:false,bump:0},{x:470,y:110,w:36,h:34,hit:false,bump:0},{x:710,y:110,w:36,h:34,hit:false,bump:0}];
 let player=null,mushrooms=[],collected=0,gameOpen=false,playing=false,paused=false,won=false,raf=0,last=0,keys=new Set(),finale=null,finaleTimers=[],finaleRaf=0,growRaf=0,runId=0,particles=[];
 const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
 const damp=(a,b,rate,dt)=>a+(b-a)*(1-Math.exp(-rate*dt));
 const world=new window.QuoteArcadeWorld({panel,canvas,onChange:()=>{if(gameOpen)startGame();},onShop:()=>pauseGame()});
 function sizeFor(scale){return {w:spriteW*scale,h:spriteH*scale};}
 function resetGame(){
   runId++;if(growRaf)cancelAnimationFrame(growRaf);growRaf=0;
   if(raf)cancelAnimationFrame(raf);raf=0;
   clearFinale();particles=[];world.reset();
   const scale=.68,size=sizeFor(scale);
   player={x:36,y:floor-size.h,w:size.w,h:size.h,scale,scaleTarget:scale,vy:0,vx:0,ground:true,facing:1,time:0,phase:0,stride:0,air:0,crouch:0,squash:0,stretch:0,jumpPrep:0,pose:{ll:0,rl:0,la:0,ra:0},turn:1};
   mushrooms=[];collected=0;paused=false;won=false;keys.clear();
   blocks.forEach(b=>{b.hit=false;b.bump=0;});
   scoreText('蘑菇 0 / 3');pauseButton.textContent='暂停游戏';
   draw();
 }
 const score=$('arcadeScore'),pauseButton=$('arcadePause'),resetButton=$('arcadeReset');
 function scoreText(s){if(score)score.textContent=s;}
  function drawMario(p){
    const stride=p.stride||0,pose=p.pose,air=p.air||0;
    const bob=-Math.abs(Math.cos(p.phase||0))*1.8*stride;
    const squash=p.squash||0,stretch=p.stretch||0,crouch=p.crouch||0;
    const linear=(x1,y1,x2,y2,stops)=>{const g=ctx.createLinearGradient(x1,y1,x2,y2);stops.forEach(s=>g.addColorStop(s[0],s[1]));return g;};
    const radial=(x,y,r,stops)=>{const g=ctx.createRadialGradient(x-7,y-9,1,x,y,r);stops.forEach(s=>g.addColorStop(s[0],s[1]));return g;};
    const skin=radial(27,25,23,[[0,'#ffe5bd'],[.48,'#f4c995'],[.82,'#e7a46f'],[1,'#bd704c']]);
    const red=linear(8,24,46,51,[[0,'#ff8a72'],[.34,'#ed5145'],[.72,'#d33331'],[1,'#92202b']]);
    const blue=linear(13,36,42,60,[[0,'#78baf6'],[.3,'#4389dc'],[.68,'#2867b8'],[1,'#153d7e']]);
    const boot=linear(-5,3,9,17,[[0,'#a87556'],[.35,'#80513a'],[.75,'#5b382b'],[1,'#38231d']]);
    const glove=linear(-5,0,8,13,[[0,'#fff'],[.55,'#edf2f8'],[1,'#b6c3d2']]);
    const cap=linear(10,-4,42,20,[[0,'#ff9580'],[.3,'#f15b4d'],[.72,'#ce302f'],[1,'#8f202a']]);
    ctx.save();
    ctx.translate(p.x+p.w/2,p.y+p.h);
    ctx.scale(p.scale*(p.turn||1),p.scale);
    ctx.scale(1+squash*.13-stretch*.05,1-squash*.14+stretch*.08-crouch*.12);
    ctx.translate(-spriteW/2,-spriteH+bob);
    ctx.translate(26,55);ctx.rotate(clamp(p.vx/300,-1,1)*.055*(1-air));ctx.translate(-26,-55);
    ctx.lineJoin='round';ctx.lineCap='round';

    // Soft contact shadow and rounded, shaded boots.
    const floorShadow=ctx.createRadialGradient(26,66,2,26,66,20);
    floorShadow.addColorStop(0,'rgba(24,35,48,.24)');floorShadow.addColorStop(1,'rgba(24,35,48,0)');
    ctx.fillStyle=floorShadow;ctx.beginPath();ctx.ellipse(26,66,19,4,0,0,Math.PI*2);ctx.fill();
    function leg(x,angle){
      ctx.save();ctx.translate(x,49);ctx.rotate(angle);
      ctx.shadowColor='rgba(22,37,58,.2)';ctx.shadowBlur=3;ctx.shadowOffsetY=2;
      ctx.fillStyle=blue;ctx.beginPath();ctx.roundRect(-5,-3,11,13,4);ctx.fill();
      ctx.shadowColor='transparent';ctx.translate(0,5);ctx.rotate(Math.max(0,-angle)*.65);
      ctx.fillStyle=blue;ctx.beginPath();ctx.roundRect(-5,-2,11,10,4);ctx.fill();
      ctx.fillStyle=boot;ctx.beginPath();ctx.ellipse(2,9,9,5,-angle*.35,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='rgba(255,221,190,.55)';ctx.beginPath();ctx.ellipse(1,6.7,5.5,1.5,-.12,Math.PI,Math.PI*2);ctx.fill();
      ctx.restore();
    }
    leg(21,pose.ll);leg(34,pose.rl);

    // Rounded red shirt with a soft specular highlight.
    ctx.save();ctx.shadowColor='rgba(24,35,50,.2)';ctx.shadowBlur=4;ctx.shadowOffsetY=2;
    ctx.fillStyle=red;ctx.beginPath();ctx.moveTo(15,30);ctx.quadraticCurveTo(25,25,38,30);ctx.lineTo(45,49);ctx.quadraticCurveTo(41,54,36,51);ctx.lineTo(34,43);ctx.lineTo(34,57);ctx.quadraticCurveTo(26,62,18,57);ctx.lineTo(18,43);ctx.lineTo(13,51);ctx.quadraticCurveTo(8,53,7,48);ctx.closePath();ctx.fill();
    ctx.restore();
    ctx.strokeStyle='rgba(255,205,184,.6)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(18,33);ctx.quadraticCurveTo(25,29,32,32);ctx.stroke();

    // Blue dungarees: layered panels, raised straps and glossy buttons.
    ctx.fillStyle=blue;ctx.beginPath();ctx.moveTo(16,39);ctx.quadraticCurveTo(26,35,37,39);ctx.lineTo(40,56);ctx.quadraticCurveTo(27,63,14,56);ctx.closePath();ctx.fill();
    ctx.fillStyle=linear(15,37,24,55,[[0,'#8ac7fb'],[1,'#2d70c1']]);ctx.beginPath();ctx.roundRect(17,34,7,17,3);ctx.fill();
    ctx.fillStyle=linear(31,36,40,53,[[0,'#4d91df'],[1,'#174886']]);ctx.beginPath();ctx.roundRect(32,34,7,17,3);ctx.fill();
    ctx.fillStyle=linear(18,44,38,48,[[0,'#ffe49a'],[.5,'#f8c34e'],[1,'#9b6820']]);ctx.beginPath();ctx.arc(20.5,46,2.3,0,Math.PI*2);ctx.arc(35.5,46,2.3,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,.45)';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(18,54);ctx.quadraticCurveTo(27,58,37,54);ctx.stroke();

    // Arms swing opposite to the legs; gloves have rounded volume.
    function arm(x,angle,side){
      ctx.save();ctx.translate(x,35);ctx.rotate(angle);
      ctx.shadowColor='rgba(25,35,50,.16)';ctx.shadowBlur=2;ctx.shadowOffsetY=1;
      ctx.fillStyle=red;ctx.beginPath();ctx.roundRect(side<0?-9:-1,-2,10,16,5);ctx.fill();
      ctx.shadowColor='transparent';
      ctx.fillStyle=skin;ctx.beginPath();ctx.roundRect(side<0?-8:0,10,9,8,4);ctx.fill();
      ctx.fillStyle=glove;ctx.beginPath();ctx.ellipse(side<0?-4:5,21,6.5,6.5,0,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='rgba(154,171,190,.7)';ctx.lineWidth=.8;ctx.stroke();
      ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(side<0?-5:4,19,3,-2.2,-.5);ctx.stroke();
      ctx.restore();
    }
    arm(14,pose.la,-1);arm(39,pose.ra,1);

    // Head, face and moustache with warm radial lighting.
    ctx.save();ctx.shadowColor='rgba(28,35,43,.2)';ctx.shadowBlur=3;ctx.shadowOffsetY=1;
    ctx.fillStyle=linear(11,7,43,39,[[0,'#8a5a40'],[.55,'#5d382d'],[1,'#321e1b']]);ctx.beginPath();ctx.arc(26,22,17.5,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=skin;ctx.beginPath();ctx.ellipse(27,24,14.5,16.5,0,0,Math.PI*2);ctx.fill();
    ctx.restore();
    ctx.fillStyle=linear(12,20,17,31,[[0,'#f5c08e'],[1,'#b96d4b']]);ctx.beginPath();ctx.ellipse(13,25,4.2,6,0,0,Math.PI*2);ctx.ellipse(40,25,4.2,6,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.38)';ctx.beginPath();ctx.ellipse(21,13,5,2.4,-.45,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(22,21,2.9,4.5,0,0,Math.PI*2);ctx.ellipse(32,21,2.9,4.5,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#263344';ctx.beginPath();ctx.arc(23,22,1.65,0,Math.PI*2);ctx.arc(33,22,1.65,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(23.6,21.3,.65,0,Math.PI*2);ctx.arc(33.6,21.3,.65,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=linear(34,26,42,34,[[0,'#ffd1a0'],[1,'#d88960']]);ctx.beginPath();ctx.ellipse(38,29,5.2,4.2,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=linear(18,27,42,39,[[0,'#79503b'],[.55,'#4e2e27'],[1,'#291a18']]);ctx.beginPath();ctx.moveTo(18,29);ctx.quadraticCurveTo(22,25,27,29);ctx.quadraticCurveTo(31,25,35,29);ctx.quadraticCurveTo(40,27,42,31);ctx.quadraticCurveTo(38,39,30,36);ctx.quadraticCurveTo(21,39,18,29);ctx.fill();

    // Signature cap, rounded brim and raised badge.
    ctx.save();ctx.shadowColor='rgba(27,35,45,.22)';ctx.shadowBlur=3;ctx.shadowOffsetY=1;
    ctx.fillStyle=cap;ctx.beginPath();ctx.moveTo(10,15);ctx.quadraticCurveTo(10,-2,26,-3);ctx.quadraticCurveTo(43,-3,45,14);ctx.lineTo(41,18);ctx.lineTo(14,18);ctx.closePath();ctx.fill();
    ctx.fillStyle=linear(8,10,46,18,[[0,'#ff8b75'],[.5,'#e7483d'],[1,'#9d202a']]);ctx.beginPath();ctx.ellipse(27,14,19,5,0,Math.PI,Math.PI*2);ctx.fill();
    ctx.restore();
    ctx.strokeStyle='rgba(255,221,205,.72)';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(25,7,13,-2.7,-.5);ctx.stroke();
    ctx.fillStyle=linear(22,4,32,14,[[0,'#fffdf7'],[1,'#e6d9c9']]);ctx.beginPath();ctx.arc(27,9,5.4,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#d73531';ctx.font='bold 7px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('M',27,9.5);
    ctx.restore();
  }
  function drawMushroom(x,y,kind='red'){
   ctx.save();ctx.translate(x,y);
   const palette={red:['#ff9682','#ed5148','#9f202c'],blue:['#a4d9ff','#4a9be4','#1b4d8c'],gold:['#fff0a2','#f3c54b','#a56c1d'],purple:['#e0c1ff','#a77bda','#5b397f']}[kind]||['#ff9682','#ed5148','#9f202c'];
   const cap=ctx.createLinearGradient(0,0,28,17);cap.addColorStop(0,palette[0]);cap.addColorStop(.5,palette[1]);cap.addColorStop(1,palette[2]);
   const stem=ctx.createLinearGradient(8,12,22,27);stem.addColorStop(0,'#fff7e9');stem.addColorStop(.58,'#ead8bd');stem.addColorStop(1,'#b98e69');
   const shadow=ctx.createRadialGradient(15,25,1,15,25,17);shadow.addColorStop(0,'rgba(26,35,47,.22)');shadow.addColorStop(1,'rgba(26,35,47,0)');
   ctx.fillStyle=shadow;ctx.beginPath();ctx.ellipse(15,25,17,4,0,0,Math.PI*2);ctx.fill();
   ctx.shadowColor='rgba(25,35,48,.2)';ctx.shadowBlur=3;ctx.shadowOffsetY=2;
   ctx.fillStyle=stem;ctx.beginPath();ctx.roundRect(8,12,13,13,4);ctx.fill();
   ctx.shadowColor='transparent';
   ctx.fillStyle='rgba(255,255,255,.72)';ctx.beginPath();ctx.ellipse(11,16,2.4,5,-.2,0,Math.PI*2);ctx.fill();
   ctx.fillStyle=cap;ctx.beginPath();ctx.moveTo(1,13);ctx.bezierCurveTo(-1,3,6,-1,14,-1);ctx.bezierCurveTo(23,-1,30,4,28,13);ctx.quadraticCurveTo(14,18,1,13);ctx.fill();
   ctx.strokeStyle='rgba(255,255,255,.48)';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(4,10);ctx.quadraticCurveTo(8,1,16,2);ctx.stroke();
   ctx.fillStyle='rgba(255,255,255,.88)';ctx.beginPath();ctx.ellipse(8,7,3.6,4.4,-.25,0,Math.PI*2);ctx.ellipse(21,9,3.2,3.8,.25,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#5c3c31';ctx.beginPath();ctx.ellipse(11,21,1.2,2,0,0,Math.PI*2);ctx.ellipse(19,21,1.2,2,0,0,Math.PI*2);ctx.fill();
   ctx.restore();
  }
  function drawBlock(b){
   const y=b.y-(b.bump>0?Math.sin(b.bump*Math.PI)*7:0);
   const top=b.hit?'#c8b49a':'#ffe28a',mid=b.hit?'#a48a69':'#f2b943',deep=b.hit?'#6f5b47':'#9c5c27';
   const g=ctx.createLinearGradient(b.x,y,b.x+b.w,y+b.h);g.addColorStop(0,top);g.addColorStop(.5,mid);g.addColorStop(1,deep);
   ctx.save();ctx.shadowColor='rgba(28,37,47,.2)';ctx.shadowBlur=5;ctx.shadowOffsetY=3;
   ctx.fillStyle=g;ctx.beginPath();ctx.roundRect(b.x,y,b.w,b.h,6);ctx.fill();
   ctx.shadowColor='transparent';ctx.strokeStyle=b.hit?'#806b54':'#9a602a';ctx.lineWidth=2;ctx.stroke();
   ctx.strokeStyle='rgba(255,255,255,.72)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(b.x+6,y+4);ctx.lineTo(b.x+b.w-7,y+4);ctx.stroke();
   ctx.strokeStyle='rgba(92,54,24,.28)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(b.x+5,y+b.h-5);ctx.lineTo(b.x+b.w-6,y+b.h-5);ctx.stroke();
   ctx.fillStyle=b.hit?'#806a50':'#825122';ctx.font='bold 24px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(b.hit?'·':'?',b.x+b.w/2,y+b.h/2+1);ctx.textAlign='left';
   ctx.restore();
  }
 function draw(){
   const dark=document.documentElement.dataset.theme==='dark';
   ctx.clearRect(0,0,W,H);
   world.drawBackground(ctx,dark);
   mushrooms.forEach(m=>{
     if(m.taken)return;
     ctx.save();
     if(m.age<.26){ctx.beginPath();ctx.rect(m.x-10,0,50,m.blockY);ctx.clip();}
     ctx.translate(m.x+14,m.y+24);
     const bounce=m.squash||0;
     ctx.rotate(m.grounded?Math.sin(m.age*9)*.045:Math.sin(m.age*6)*.08);
     ctx.scale(1+bounce*.18,1-bounce*.15);
     drawMushroom(-14,-24,m.kind);ctx.restore();
   });
   blocks.forEach(drawBlock);
   particles.forEach(p=>{ctx.globalAlpha=clamp(p.life/p.max);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();});
   ctx.globalAlpha=1;
   if(player)world.drawActor(ctx,player,drawMario);
   world.drawOverlay(ctx);
   if(paused&&gameOpen){
     ctx.fillStyle='rgba(18,34,52,.72)';ctx.fillRect(0,0,W,H);
     ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='bold 25px sans-serif';ctx.fillText('已暂停 · 点击继续游戏',W/2,132);ctx.textAlign='left';
   }
 }
 function puff(x,y,color,count=7){
   if(reduceMotion.matches)return;
   for(let i=0;i<count;i++){const a=(i/count)*Math.PI*2;particles.push({x,y,vx:Math.cos(a)*55,vy:Math.sin(a)*45-30,life:.4,max:.4,r:1.5+i%2,color});}
 }
 function spawnMushroom(block){
   mushrooms.push({kind:world.nextKind(),x:block.x+4,y:block.y,w:28,h:24,blockY:block.y,vy:-180,vx:0,grounded:false,age:0,taken:false,bounces:0,squash:0});
   puff(block.x+block.w/2,block.y+block.h,'#ffe9a2');
 }
 function collect(m){
   if(m.taken||won)return;
   m.taken=true;collected++;player.stretch=.6;
   puff(m.x+14,m.y+12,'#ffd45b',12);
   player.scaleTarget=.68+collected*.14;world.applyMushroom(m,player);
   scoreText('蘑菇 '+collected+' / 3');
   if(collected>=3){
     won=true;playing=false;paused=false;keys.clear();
     if(raf)cancelAnimationFrame(raf);raf=0;
     scoreText('通关成功！');pauseButton.textContent='再玩一次';
     // Let the final power-up visibly grow Mario before the full-screen victory scene.
     const fromScale=player.scale,finalScale=Math.max(player.scaleTarget,1.28);
     const feet=player.y+player.h,started=performance.now(),duration=560,token=runId;
     let previousGrow=started;
     function finalGrow(now){
       growRaf=0;if(token!==runId||!gameOpen)return;
       const dt=Math.min((now-previousGrow)/1000,.05);previousGrow=now;
       player.time+=dt;player.vx=damp(player.vx,0,12,dt);player.stride=damp(player.stride,0,12,dt);
       player.stretch=damp(player.stretch,0,10,dt);
       Object.keys(player.pose).forEach(k=>player.pose[k]=damp(player.pose[k],0,12,dt));
       particles.forEach(p=>{p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;});particles=particles.filter(p=>p.life>0);
       const progress=Math.min(1,(now-started)/duration);
       const eased=1-Math.pow(1-progress,3);
       player.scale=fromScale+(finalScale-fromScale)*eased;
       const size=sizeFor(player.scale);player.w=size.w;player.h=size.h;player.y=feet-player.h;
       draw();
       if(progress<1)growRaf=requestAnimationFrame(finalGrow);
       else showFinale();
     }
     growRaf=requestAnimationFrame(finalGrow);
   }
 }
 function update(dt){
   if(!playing||paused||won)return;
   const p=player;if(world.update(dt,p,keys))return;
   const dir=(keys.has('right')?1:0)-(keys.has('left')?1:0);
   p.time+=dt;
   p.vx=damp(p.vx,dir*(keys.has('down')?150:300)*world.speed(),p.ground?world.friction(keys):7,dt);
   if(!dir&&Math.abs(p.vx)<.6)p.vx=0;
   p.x=clamp(p.x+p.vx*dt,0,W-p.w);
   if(dir)p.facing=dir;
   p.turn=damp(p.turn,p.facing,24,dt);
   const feet=p.y+p.h;
   p.scale=damp(p.scale,p.scaleTarget,9,dt);
   const size=sizeFor(p.scale);p.w=size.w;p.h=size.h;p.y=feet-p.h;
   if(p.jumpPrep>0){
     p.jumpPrep-=dt;p.squash=Math.sin(clamp(1-p.jumpPrep/.07)*Math.PI)*.8;
     if(p.jumpPrep<=0){p.jumpPrep=0;p.vy=-525;p.ground=false;p.stretch=1;p.squash=0;window.QuotePowerup?.playSound?.('jump');puff(p.x+p.w/2,floor,'#e5c8a1',5);}
   }
   const oldTop=p.y,oldFeet=p.y+p.h,wasGround=p.ground;
   p.vy+=1120*dt;p.y+=p.vy*dt;
   if(p.vy<0){
     for(const b of blocks){
       if(b.hit)continue;
       const horizontal=p.x+p.w>b.x+2&&p.x<b.x+b.w-2,bottom=b.y+b.h;
       if(horizontal&&oldTop>=bottom&&p.y<=bottom){
         p.y=bottom;p.vy=55;p.squash=.8;p.stretch=0;b.hit=true;b.bump=1;spawnMushroom(b);
         scoreText('砖块 '+blocks.filter(x=>x.hit).length+' / 3 · 蘑菇正在靠近');break;
       }
     }
   }
   blocks.forEach(b=>b.bump=Math.max(0,b.bump-dt*3.4));
   if(world.support(p,oldFeet)){}
   else if(p.y+p.h>=floor&&world.hasFloor(p)){
     if(!wasGround){p.squash=clamp(p.vy/600,.35,1);puff(p.x+p.w/2,floor,'#e5c8a1',5);}
     p.y=floor-p.h;p.vy=0;p.ground=true;
   }else p.ground=false;
   p.squash=damp(p.squash,0,14,dt);p.stretch=damp(p.stretch,0,10,dt);
   p.stride=damp(p.stride,p.ground?Math.min(1,Math.abs(p.vx)/300):0,14,dt);
   p.phase+=Math.abs(p.vx)*dt/(p.scale*80)*Math.PI*2;
   p.air=damp(p.air,p.ground?0:1,16,dt);p.crouch=damp(p.crouch,keys.has('down')&&p.ground?1:world.idleBlend,16,dt);
   const cycle=Math.sin(p.phase)*p.stride,up=smooth((-p.vy+80)/400),air=p.air;
   const targets={ll:cycle*.65*(1-air)+(-.45*up+.25*(1-up))*air,rl:-cycle*.65*(1-air)+(.5*up-.2*(1-up))*air,la:-cycle*.65*(1-air)-(.85*up-.2*(1-up))*air,ra:cycle*.65*(1-air)+(.85*up-.2*(1-up))*air};
   if(world.idle>6){targets.la=-.8*smooth((world.idle-6)/.5);targets.ra=.5*world.idleBlend;targets.ll=-.5*world.idleBlend;targets.rl=.5*world.idleBlend;}
   Object.keys(targets).forEach(k=>p.pose[k]=damp(p.pose[k],targets[k],22,dt));
   for(const m of mushrooms){
     if(m.taken)continue;
     m.age+=dt;m.squash=damp(m.squash,0,12,dt);
     if(m.age<.26){m.y=m.blockY-27*smooth(m.age/.26);continue;}
     if(!m.grounded){
       m.vy+=520*dt;m.y+=m.vy*dt;
       if(m.y+m.h>=floor){
         m.y=floor-m.h;m.squash=1;
         if(m.bounces===0){m.vy=-85;m.bounces++;}
         else{m.vy=0;m.grounded=true;}
       }
     }else{
       const delta=p.x+p.w/2-m.x-m.w/2;
       m.vx=damp(m.vx,clamp(delta*6,-145,145),9,dt);m.x=clamp(m.x+m.vx*dt,0,W-m.w);
     }
     if(p.x+p.w+7>m.x&&p.x-7<m.x+m.w&&p.y+p.h>m.y+2&&p.y<m.y+m.h-1)collect(m);
   }
   particles.forEach(p=>{p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=160*dt;});
   particles=particles.filter(p=>p.life>0);
 }
 function frame(ts){
   raf=0;let dt=Math.min((ts-(last||ts))/1000,.05);last=ts;
   while(dt>0){const step=Math.min(dt,1/120);update(step);dt-=step;}draw();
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
   runId++;if(growRaf)cancelAnimationFrame(growRaf);growRaf=0;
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
   if(finaleRaf)cancelAnimationFrame(finaleRaf);finaleRaf=0;
   finaleTimers.forEach(timer=>window.clearTimeout(timer));finaleTimers=[];
   if(finale){finale._dispose?.();finale.remove();finale=null;}
   document.documentElement.classList.remove('arcadeNoScroll');
 }
 function finaleLater(fn,delay){finaleTimers.push(window.setTimeout(fn,delay));}
 function showFinale(){
   if(finale)return;
   const ending=world.chooseEnding();
   document.documentElement.classList.add('arcadeNoScroll');
   finale=document.createElement('div');finale.className='arcadeFinale';finale.setAttribute('role','dialog');finale.setAttribute('aria-modal','true');finale.setAttribute('aria-label','马里奥通关彩蛋');finale.dataset.ending=ending;finale.tabIndex=-1;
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
   document.body.appendChild(finale);finale.focus({preventScroll:true});

   animateFinale();

 }
 // One continuous clock owns travel, the rig, gaze, speech and the finger contact.
 function animateFinale(){
   const scene=finale,variant=scene.dataset.ending,wrap=scene.querySelector('.arcadeFinaleMarioWrap'),stage=scene.querySelector('.arcadeFinaleStage');
   const svg=scene.querySelector('.arcadeCharacter'),head=scene.querySelector('.arcadeCharacterHead'),eyes=scene.querySelector('.arcadeCharacterEyes');
   const speech=scene.querySelector('.arcadeFinaleSpeech'),close=scene.querySelector('.arcadeSpeechClose');
   const left=scene.querySelector('.arcadeLeftArm'),right=scene.querySelector('.arcadeRightArm');
   const back=scene.querySelector('.arcadeLegBack'),front=scene.querySelector('.arcadeLegFront');
   const NS='http://www.w3.org/2000/svg';
   function part(parent,name,attrs){const el=document.createElementNS(NS,name);Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,v));parent.appendChild(el);return el;}
   function legRig(group,x,fill){
     group.replaceChildren();
     const leg=part(group,'path',{fill:'none',stroke:fill,'stroke-width':23,'stroke-linecap':'round','stroke-linejoin':'round'});
     const boot=part(group,'g',{});
     part(boot,'path',{d:'M-14 -4 Q0 -12 17 -3 Q27 7 18 13 L-18 13 Q-25 7 -14 -4Z',fill:'#71412e'});
     part(boot,'path',{d:'M-13 5 Q0 2 16 7',fill:'none',stroke:'#d99b68','stroke-width':3,'stroke-linecap':'round'});
     return {leg,boot,x};
   }
   function armRig(group){
     group.replaceChildren();
     const sleeve=part(group,'path',{fill:'none',stroke:'#e43e36','stroke-width':19,'stroke-linecap':'round','stroke-linejoin':'round'});
     const glove=part(group,'g',{});
     part(glove,'ellipse',{cx:0,cy:0,rx:12,ry:13,fill:'#fff',stroke:'#d6dce8','stroke-width':2});
     part(glove,'path',{d:'M-5 -5 Q0 -9 5 -4',fill:'none',stroke:'#d3d8e2','stroke-width':2,'stroke-linecap':'round'});
     return {sleeve,glove};
   }
   const legA=legRig(back,88,'#2458a7'),legB=legRig(front,132,'#3274c9');
   const armA=armRig(left),armB=armRig(right);
   function legPose(rig,phase,amount){
     const stride=Math.sin(phase)*23*amount,lift=Math.max(0,Math.cos(phase))*12*amount;
     const ankleX=rig.x+stride,ankleY=244-lift,kneeX=rig.x+stride*.35+6*amount,kneeY=218-lift*.3;
     rig.leg.setAttribute('d','M'+rig.x+' 194 Q'+kneeX+' '+kneeY+' '+ankleX+' '+ankleY);
     rig.boot.setAttribute('transform','translate('+ankleX+' '+ankleY+') rotate('+(-Math.max(0,Math.cos(phase))*12*amount)+')');
   }
   function armPose(rig,sx,sy,hx,hy,bend){
     // Two-bone IK keeps the glove on the actual close mark at every viewport size.
     const dx=hx-sx,dy=hy-sy,d=Math.max(.001,Math.hypot(dx,dy)),len=clamp(d,1,95.9);
     const angle=Math.atan2(dy,dx)+bend*Math.acos(clamp(len/96,-1,1));
     const ex=sx+Math.cos(angle)*48,ey=sy+Math.sin(angle)*48;
     rig.sleeve.setAttribute('d','M'+sx+' '+sy+' Q'+ex+' '+ey+' '+hx+' '+hy);
     rig.glove.setAttribute('transform','translate('+hx+' '+hy+') rotate('+(Math.atan2(hy-ey,hx-ex)*180/Math.PI-90)+')');
   }
   const crate=document.createElement('div');crate.className='arcadeFinaleCrate';crate.textContent='?';crate.setAttribute('aria-hidden','true');stage.appendChild(crate);
   const prize=document.createElement('div');prize.className='arcadeFinalePrize';prize.textContent='🍄';prize.setAttribute('aria-hidden','true');stage.appendChild(prize);
   const tinyWindow=document.createElement('div');tinyWindow.className='arcadeTinyWindow';tinyWindow.innerHTML='<span>摸鱼小窗口　▢ ×</span>';tinyWindow.setAttribute('aria-hidden','true');stage.appendChild(tinyWindow);
   const minus=document.createElement('span');minus.className='arcadeSpeechMinimize';minus.textContent='−';minus.setAttribute('aria-hidden','true');if(variant==='tiny')speech.appendChild(minus);
   const hat=world.wallet.hat;
   if(hat&&hat!=='classic'){
    const outfit=part(head,'g',{}),fill=hat==='captain'?'#fff8e8':hat==='gold'?'#ffd55c':'#c8b27d';
    part(outfit,'path',{d:'M77 79 Q79 45 111 40 Q146 41 155 78 L153 90 Q112 80 77 92Z',fill});
    part(outfit,'path',{d:'M75 82 Q115 69 157 82',fill:'none',stroke:hat==='captain'?'#263a50':'#9d773e','stroke-width':8,'stroke-linecap':'round'});
    const badge=part(outfit,'text',{x:116,y:77,fill:'#8a5b25','font-size':18,'text-anchor':'middle'});badge.textContent=hat==='captain'?'⚓':hat==='gold'?'★':'M';
   }
   let elapsed=0,previous=0,layout=null,lastX=0,gait=0;
   function measure(){
     const rect=stage.getBoundingClientRect(),scale=wrap.offsetWidth/220;
     // Put the close mark at a reachable height; the actor walks on a level baseline.
     speech.style.bottom=(7+(variant==='crate'?208:158)*scale)+'px';
     const previousTransform=speech.style.transform;
     speech.style.transform='none';
     const button=close.getBoundingClientRect();
     speech.style.transform=previousTransform;
     layout={scale,width:rect.width,height:rect.height,start:rect.width*.14,end:button.left+button.width/2-rect.left-182*scale,handY:(button.top+button.height/2-rect.top-(rect.height-8-270*scale))/scale};
   }
   measure();const resized=()=>{layout=null;};window.addEventListener('resize',resized);
   scene._dispose=()=>window.removeEventListener('resize',resized);
   function tick(now){
     finaleRaf=0;if(finale!==scene)return;
     const dt=previous?Math.min((now-previous)/1000,.05):0;previous=now;
     if(!document.hidden)elapsed+=dt;
     if(!layout)measure();
     const t=elapsed,s=layout.scale,quiet=reduceMotion.matches;
     const enter=smooth(t/.75),look=smooth((t-.65)/1.15),speak=smooth((t-1.65)/.55);
     const baseX=layout.start+(layout.end-layout.start)*smooth((t-3.9)/2.6);
     let x=baseX,lift=0,actorScale=1,tap=smooth((t-6.65)/.75),release=smooth((t-7.5)/.4),contact=7.35,fadeAt=7.85,total=8.4,closeX=0,carry=0,boxOpacity=0,boxX=layout.end+60*s,boxLift=0,prizeOpacity=0,prizeLift=0,handX=182,handY=layout.handY;
     let line='别摸鱼了，求求你上会班吧。';
     if(variant==='crate'){
      // Reach, glance at the audience, fetch a block, carry it back, climb and tap.
      const fetch=smooth((t-7.9)/1.1),back=smooth((t-9.4)/1.3),climb=smooth((t-11.05)/.65);
      const pickupX=layout.end-145*s;
      x=baseX-145*s*fetch+145*s*back;
      tap=t<8?(smooth((t-6.65)/.6)*(1-smooth((t-7.4)/.4))):smooth((t-11.8)/.75);
      release=smooth((t-12.65)/.4);contact=12.5;fadeAt=14.15;total=14.75;
      carry=smooth((t-9.05)/.3)*(1-smooth((t-10.75)/.3));
      boxOpacity=smooth((t-7.7)/.2);boxX=pickupX+95*s+(x+95*s-(pickupX+95*s))*smooth((t-9.05)/.3);
      if(t>=10.75)boxX=layout.end+83*s;
      boxLift=70*s*carry;lift=-50*s*climb-Math.sin(climb*Math.PI)*25*s;
      handY=layout.handY-lift/s;
      if(t<8)handY=Math.max(100,handY); // Failed reach remains short of the high button.
      prizeOpacity=smooth((t-12.85)/.2);prizeLift=48*s*smooth((t-12.85)/.45);
      actorScale=1+.85*smooth((t-13.25)/.65);
      line=t>13.1?'怎么又长大了？！':t>7.4&&t<11.5?'等一下，够不着……我去搬块砖。':'别摸鱼了，求求你上会班吧。';
     }else if(variant==='tiny'){
      handX=182-44/s;contact=7.35;fadeAt=10.15;total=10.7;
      actorScale=1-.69*smooth((t-7.55)/.75);
      const shrink=smooth((t-7.55)/.75);
      tinyWindow.style.opacity=String(shrink);
      tinyWindow.style.left=(layout.end+66*s)+'px';tinyWindow.style.bottom='0px';tinyWindow.style.width=(100*s)+'px';tinyWindow.style.height=(112*s)+'px';
      line=t>7.6?'完了，按错键，把自己关进去了。':'别摸鱼了，求求你上会班吧。';
      tap=tap*(1-smooth((t-8.3)/.3));
     }else if(variant==='chase'){
      closeX=48*s*smooth((t-6.65)/.4)-76*s*smooth((t-7.8)/.45)+28*s*smooth((t-9.15)/.45);
      x=baseX+48*s*smooth((t-7.05)/.6)-76*s*smooth((t-8.3)/.65)+28*s*smooth((t-9.7)/.5);
      tap=smooth((t-10.25)/.7);release=smooth((t-11.05)/.3);contact=10.9;fadeAt=11.5;total=12.05;
      line=t>6.6?'连关闭键都在摸鱼？站住！':'别摸鱼了，求求你上会班吧。';
     }
     if(quiet){x=layout.end;lift=variant==='crate'&&t>11?-50*s:0;actorScale=1;}
     const speed=dt>0?Math.abs(x-lastX)/dt:0;gait+=Math.abs(x-lastX)/(62*s)*Math.PI;lastX=x;
     const amount=quiet?0:clamp(speed/(200*s)),phase=gait;
     const bob=quiet?0:-Math.abs(Math.cos(phase))*3.2*amount+Math.sin(t*2.6)*.65*(1-amount);
     const glance=variant==='crate'?smooth((t-7.4)/.2)*(1-smooth((t-7.8)/.2)):0;
     const turn=quiet?1:look*(1-smooth((t-3.55)/.6)*.25)+glance*.25;
     const fade=smooth((t-fadeAt)/.5);
     wrap.style.opacity=String(quiet?1:enter);
     wrap.style.transform='translate3d('+x+'px,'+(lift+(quiet?0:(1-enter)*20))+'px,0) scale('+actorScale+')';
     svg.style.transform='translateY('+bob+'px)';
     head.style.transform='translate('+(3*(1-turn))+'px,0) rotate('+(-5*(1-turn)+Math.sin(t*2)*.45)+'deg) scaleX('+( .84+.16*turn)+')';
     const blink=quiet?1:1-.92*Math.max(0,1-Math.abs(t-2.9)/.09);
     eyes.style.transform='translateX('+(2-2*turn+tap*1.5)+'px) scaleY('+blink+')';
     legPose(legA,phase,amount);legPose(legB,phase+Math.PI,amount);
     const swing=Math.sin(phase)*amount;
     armPose(armA,76,143,54-swing*20+carry*35,218-Math.abs(swing)*6-carry*27,-1);
     const hx=199+swing*15-carry*65,hy=216-Math.abs(swing)*7-carry*25,reach=tap*(1-release*.1);
     armPose(armB,153,143,hx+(handX-hx)*reach,hy+(handY-bob/s-hy)*reach,1);
     speech.querySelector('p').textContent=line;
     speech.style.opacity=String(speak*(1-fade));
     speech.style.transform='translateY('+((1-speak)*14-fade*8)+'px) scale('+(1-(1-speak)*.12-fade*.04)+')';
     const press=smooth((t-contact)/.1)*(1-smooth((t-contact-.2)/.15));
     close.style.transform='translateX('+closeX+'px) scale('+(1-(variant==='tiny'?0:press*.2))+')';
     close.style.background=press>.2&&variant!=='tiny'?'#e8c4a4':'#f8e7d3';
     if(variant==='tiny')minus.style.transform='scale('+(1-press*.2)+')';
     crate.style.bottom=(8+13*s)+'px';crate.style.opacity=String(boxOpacity);crate.style.width=(50*s)+'px';crate.style.height=(50*s)+'px';crate.style.transform='translate('+boxX+'px,'+(-boxLift)+'px)';
     prize.style.opacity=String(prizeOpacity*(1-smooth((t-13.4)/.4)));prize.style.left=(boxX+6*s)+'px';prize.style.bottom=(50*s+prizeLift)+'px';
     scene.style.opacity=String(1-fade);
     if(t>=total){clearFinale();world.advance();if(gameOpen)startGame();return;}
     finaleRaf=requestAnimationFrame(tick);
   }
   finaleRaf=requestAnimationFrame(tick);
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
   if(finale&&e.key==='Escape'){e.preventDefault();clearFinale();world.advance();if(gameOpen){startGame();pauseGame();}return;}
   if(!gameOpen||!playing||paused||won||editable(e.target))return;
   if(e.key==='Escape'){e.preventDefault();pauseGame();return;}
   const action=actionFor(e.key);if(!action)return;
   e.preventDefault();if(world.boss)return;
   if(action==='jump'&&!keys.has('jump')&&player.ground){if(!player.jumpPrep)player.jumpPrep=.07;}
   keys.add(action);wake();
 });
 document.addEventListener('keyup',e=>{const action=actionFor(e.key);if(action)keys.delete(action);});
 window.addEventListener('blur',()=>{if(gameOpen)pauseGame();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseGame();else wake();});
 desktop.addEventListener?.('change',e=>{if(!e.matches&&gameOpen)closePanel();});
 resetGame();
})();
