/* Travel worlds and office Easter eggs. Coins are awarded exclusively by copied quotes. */
(function(){
 'use strict';
 const STORE='quote-arcade-passport-v1';
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
 const LEVELS=[
  {id:'antarctica',icon:'❄',name:'南极冰原',tip:'冰面刹车要提前 · 跳过巡逻的海狗',sky:'#d8f2ff',ground:'#c9e9ef'},
  {id:'salt',icon:'◇',name:'南美盐湖',tip:'跳过水隙，踩着盐湖石块前进',sky:'#cde3f4',ground:'#f4f4ed'},
  {id:'galapagos',icon:'♧',name:'加帕海岛',tip:'象龟有优先通行权 · 等一等，或跳过去',sky:'#d5f1eb',ground:'#b8996f'}
 ];
 const KINDS=['red','blue','gold','purple'];
 const COLORS={red:'#e84d43',blue:'#378ee0',gold:'#eebc33',purple:'#a274d2'};
 const EFFECTS={red:'红蘑菇 · 再长高一点',blue:'蓝蘑菇 · 企鹅滑行 7 秒',gold:'金蘑菇 · 加速冲刺 7 秒',purple:'紫蘑菇 · 圆滚滚漫步 7 秒'};
 const ENDINGS={direct:'认真劝你上班',crate:'搬砖才能下班',tiny:'把自己关进去了',chase:'关闭键也想摸鱼'};
 function loadProgress(){try{const p=JSON.parse(localStorage.getItem(STORE)||'{}');return {level:clamp(Number(p.level)||0,0,2),stamps:Array.isArray(p.stamps)?p.stamps.filter(x=>LEVELS.some(l=>l.id===x)):[],endings:Array.isArray(p.endings)?p.endings.filter(x=>ENDINGS[x]):[],lastEnding:p.lastEnding||''};}catch{return {level:0,stamps:[],endings:[],lastEnding:''};}}
 function saveProgress(p){try{localStorage.setItem(STORE,JSON.stringify(p));}catch{}}
 function box(ctx,x,y,w,h,color,r=5){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();}
 function oval(ctx,x,y,rx,ry,color,angle=0){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);ctx.fill();}
 function text(ctx,label,x,y,size=13,color='#244157'){ctx.fillStyle=color;ctx.font='700 '+size+'px sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(label,x,y);}
 class TravelWorld{
  constructor({panel,canvas,onChange,onShop}){
   this.panel=panel;this.canvas=canvas;this.onChange=onChange;this.onShop=onShop;this.progress=loadProgress();this.level=this.progress.level;this.wallet=window.QuotePowerup?.getWallet?.()||{coins:0,owned:[]};this.bag=[];this.reset();this.installUI();
   window.addEventListener('quote-powerup:wallet',()=>{this.wallet=window.QuotePowerup?.getWallet?.()||this.wallet;this.renderShop();});
   window.addEventListener('storage',e=>{if(e.key===STORE||e.key===null){const selected=this.level;this.progress=loadProgress();this.progress.level=selected;this.renderProgress();}});
  }
  reset(){this.time=0;this.idle=0;this.idleBlend=0;this.boss=0;this.bossPending=false;this.bossNext=18+Math.random()*14;this.effect='';this.effectTime=0;this.effectMix=0;this.message='';this.messageTime=0;this.cooldown=0;this.lastSafe=36;this.stepSound=0;this.blocked=false;}
  installUI(){
   const intro=this.panel.querySelector('.arcadeToolbarIntro span');if(intro)intro.textContent='三站旅行，四种蘑菇，每次通关都有新彩蛋';
   const controls=document.createElement('div');controls.className='arcadeTravelBar';controls.innerHTML='<div class="arcadeDestinations" role="group" aria-label="旅行关卡">'+LEVELS.map((l,i)=>'<button type="button" data-world="'+i+'" aria-pressed="false"><span>'+l.icon+'</span> '+l.name+'</button>').join('')+'</div><div class="arcadeExtras"><button type="button" class="arcadeButton" data-boss>👣 老板来了</button><button type="button" class="arcadeButton" data-shop aria-expanded="false">🧢 金币小铺</button></div>';
   this.panel.insertBefore(controls,this.canvas);this.controls=controls;
   controls.addEventListener('click',e=>{
    const world=e.target.closest('[data-world]');if(world){this.level=Number(world.dataset.world);this.progress.level=this.level;saveProgress(this.progress);this.renderProgress();this.onChange();return;}
    if(e.target.closest('[data-boss]')){this.bossPending=true;this.say('脚步声越来越近……先落地，再假装工作。',3);}
    if(e.target.closest('[data-shop]')){this.shop.hidden=!this.shop.hidden;controls.querySelector('[data-shop]').setAttribute('aria-expanded',String(!this.shop.hidden));if(!this.shop.hidden){this.onShop();this.renderShop();}}
   });
   this.status=document.createElement('p');this.status.className='arcadeWorldStatus';this.status.setAttribute('aria-live','polite');this.canvas.after(this.status);
   const legend=document.createElement('div');legend.className='arcadeMushroomLegend';legend.innerHTML='<span><i style="--mushroom:#e84d43"></i>成长</span><span><i style="--mushroom:#378ee0"></i>企鹅滑行</span><span><i style="--mushroom:#eebc33"></i>加速</span><span><i style="--mushroom:#a274d2"></i>圆滚滚</span><small>每颗都会长大 · 暂时效果持续 7 秒</small>';this.status.after(legend);
   this.shop=document.createElement('section');this.shop.className='arcadeShop';this.shop.hidden=true;this.shop.setAttribute('aria-label','金币小铺');this.shop.innerHTML='<div class="arcadeShopHead"><div><b>摸鱼也要有装备</b><p>有效报价复制成功 +1 金币；兑换后永久拥有，可随时换装。</p></div><strong data-wallet></strong></div><div class="arcadeShopItems"></div><p class="arcadeShopMessage" role="status"></p><small>金币、装扮与旅行印章保存在当前浏览器。开小铺时游戏暂停，收起后点“继续游戏”。</small>';legend.after(this.shop);
   this.shop.addEventListener('click',async e=>{
    const b=e.target.closest('[data-buy],[data-equip]');if(!b||b.disabled)return;b.disabled=true;
    try{const api=window.QuotePowerup;const result=b.dataset.buy?await api.purchaseItem(b.dataset.buy):await api.equipItem(b.dataset.equip);this.shop.querySelector('.arcadeShopMessage').textContent=result.message;this.renderShop();}
    catch{this.shop.querySelector('.arcadeShopMessage').textContent='兑换暂未完成，请稍后再试。';}finally{b.disabled=false;}
   });
   this.passport=document.createElement('div');this.passport.className='arcadePassport';this.shop.after(this.passport);
   const instructions=this.panel.querySelector('.arcadeInstructions');if(instructions)instructions.innerHTML='<b>操作：</b>← → / A D 移动；↑ / W / 空格跳跃；↓ / S 蹲下、冰面刹车；Esc 暂停。顶出并吃到 3 颗蘑菇通关。站着不动一会儿，看看他在干什么。';
   this.renderProgress();this.renderShop();
  }
  renderProgress(){
   this.controls?.querySelectorAll('[data-world]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.world)===this.level)));
   if(this.status)this.status.textContent=LEVELS[this.level].tip;
   if(this.passport)this.passport.innerHTML='<span>旅行护照</span>'+LEVELS.map(l=>'<b class="'+(this.progress.stamps.includes(l.id)?'earned':'')+'">'+l.icon+' '+l.name+(this.progress.stamps.includes(l.id)?' ✓':'')+'</b>').join('')+'<details><summary>结局收藏 '+this.progress.endings.length+' / 4</summary><div>'+Object.entries(ENDINGS).map(([id,name])=>'<span>'+ (this.progress.endings.includes(id)?'✓ '+name:'？ 待发现')+'</span>').join('')+'</div></details>';
  }
  renderShop(){
   if(!this.shop)return;const w=this.wallet=window.QuotePowerup?.getWallet?.()||this.wallet;
   this.shop.querySelector('[data-wallet]').textContent=w.coins+' 枚金币';
   const items=window.QuotePowerup?.items||{};
   this.shop.querySelector('.arcadeShopItems').innerHTML='<article><span>🍄</span><b>经典红帽</b><small>随时切回经典造型</small><button type="button" data-equip="classic" '+(w.hat==='classic'?'disabled':'')+'>'+(w.hat==='classic'?'佩戴中':'换上')+'</button></article>'+Object.entries(items).map(([id,item])=>{
    const owned=w.owned.includes(id),equipped=id==='coffee'?w.coffee:w.hat===id,icon={coffee:'☕',explorer:'🧭',captain:'⚓',gold:'★'}[id];
    return '<article><span>'+icon+'</span><b>'+item.name+'</b><small>'+({coffee:'随身咖啡杯与热气',explorer:'探险帽与护目镜',captain:'白色船长帽',gold:'金色帽子与星星'}[id])+'</small><button type="button" '+(owned?'data-equip':'data-buy')+'="'+id+'" '+(equipped&&id!=='coffee'?'disabled':'')+'>'+(owned?(equipped?(id==='coffee'?'收好咖啡':'佩戴中'):'装备'):item.cost+' 金币兑换')+'</button></article>';
   }).join('');
  }
  say(message,seconds=3){this.message=message;this.messageTime=seconds;if(this.status)this.status.textContent=message;}
  nextKind(){if(!this.bag.length)this.bag=KINDS.slice().sort(()=>Math.random()-.5);return this.bag.pop();}
  applyMushroom(m,p){this.effect=m.kind||'red';this.effectTime=7;this.effectMix=0;this.say(EFFECTS[this.effect],3);window.QuotePowerup?.playSound?.('collect');if(this.effect==='red')p.scaleTarget+=.04;}
  speed(){return this.effectTime>0?(this.effect==='gold'?1.48:this.effect==='purple'?.78:this.effect==='blue'?1.16:1):1;}
  friction(keys){return this.level===0&&!keys.has('down')?5.2:15;}
  stones(){return this.level===1?[{x:337,w:45,y:199},{x:597,w:44,y:190}]:[];}
  hasFloor(p){const center=p.x+p.w/2;return this.level!==1||!((center>306&&center<414)||(center>562&&center<668));}
  support(p,oldFeet){if(p.vy<0)return false;for(const s of this.stones()){if(p.x+p.w>s.x+3&&p.x<s.x+s.w-3&&oldFeet<=s.y+1&&p.y+p.h>=s.y){p.y=s.y-p.h;p.vy=0;p.ground=true;return true;}}return false;}
  animalX(){return this.level===0?355+Math.sin(this.time*.55)*42:540+Math.sin(this.time*.22)*95;}
  update(dt,p,keys){
   this.time+=dt;this.cooldown=Math.max(0,this.cooldown-dt);this.messageTime=Math.max(0,this.messageTime-dt);
   if(this.message&&this.messageTime===0){this.message='';if(this.status)this.status.textContent=LEVELS[this.level].tip;}
   const moving=keys.has('left')||keys.has('right')||keys.has('jump')||keys.has('down')||!p.ground;
   this.idle=moving?0:this.idle+dt;this.idleBlend+=(smooth((this.idle-8)/1.2)-this.idleBlend)*(1-Math.exp(-12*dt));
   if(this.idle>=9&&this.idle-dt<9)this.say('你不动，我可下班了。',4);
   this.bossNext-=dt;
   if(!this.boss&&p.ground&&(this.bossNext<=0||this.bossPending)){
    this.boss=.001;this.bossPending=false;this.stepSound=0;this.say('👣 老板来了！屏幕拿反了也要假装很忙。',5.8);keys.clear();
   }
   if(this.boss){
    this.boss+=dt;p.vx*=Math.exp(-18*dt);p.time+=dt;p.stride*=Math.exp(-15*dt);
    for(const k of Object.keys(p.pose))p.pose[k]*=Math.exp(-12*dt);
    const beat=Math.floor(this.boss/.65);if(beat!==this.stepSound){this.stepSound=beat;window.QuotePowerup?.playSound?.('step');}
    if(this.boss>6){this.boss=0;this.idle=0;keys.clear();this.bossNext=30+Math.random()*25;this.say('脚步走远了……继续？',2);}
    return true;
   }
   this.effectTime=Math.max(0,this.effectTime-dt);this.effectMix+=((this.effectTime>0?1:0)-this.effectMix)*(1-Math.exp(-8*dt));
   if(p.y>260){p.x=this.lastSafe;p.y=220-p.h;p.vy=0;p.ground=true;this.say('盐湖不是游泳池，再跳一次！',2.8);this.cooldown=1;}
   if(p.ground&&this.hasFloor(p))this.lastSafe=p.x;
   if(this.level!==1&&this.cooldown===0){
    const ax=this.animalX(),aw=this.level===0?45:58;
    if(p.x+p.w>ax&&p.x<ax+aw&&p.y+p.h>198&&p.ground){
     const left=p.x+p.w/2<ax+aw/2;p.x=left?ax-p.w-2:ax+aw+2;p.vx=0;
     if(this.level===0){this.cooldown=1.3;p.vy=-160;p.ground=false;this.say('海狗巡逻中，保持距离，跳过去！',2.3);}
     else if(!this.blocked){this.say('岛主先走，我等一下。',2.5);this.blocked=true;}
    }else this.blocked=false;
   }
   return false;
  }
  drawBackground(ctx,dark){
   const l=LEVELS[this.level],t=this.time;ctx.fillStyle=dark?'#172d46':l.sky;ctx.fillRect(0,0,1000,260);
   oval(ctx,866,40,21,21,dark?'#ebedcb':'#fff4c9');
   if(this.level===0){
    [[30,160,150],[320,140,125],[700,170,160]].forEach(([x,w,h])=>{ctx.fillStyle=dark?'#526f85':'#f6fdff';ctx.beginPath();ctx.moveTo(x,220);ctx.lineTo(x+w*.45,220-h);ctx.lineTo(x+w,220);ctx.closePath();ctx.fill();ctx.fillStyle=dark?'#405c73':'#b5d9eb';ctx.beginPath();ctx.moveTo(x+w*.45,220-h);ctx.lineTo(x+w*.62,220);ctx.lineTo(x+w,220);ctx.fill();});
    box(ctx,0,220,1000,40,dark?'#37576b':l.ground,0);ctx.strokeStyle=dark?'#7390a3':'#fff';ctx.lineWidth=2;
    for(let x=0;x<1000;x+=95){ctx.beginPath();ctx.moveTo(x,232);ctx.lineTo(x+55,225);ctx.lineTo(x+76,233);ctx.stroke();}
    const ax=this.animalX();oval(ctx,ax+22,209,28,11,'#657d8b');oval(ctx,ax+45,200,10,10,'#6c8290');oval(ctx,ax+48,198,2,2,'#1d2d38');oval(ctx,ax+12,217,13,3,'#4b6373',-.25);
    for(let i=0;i<16;i++)oval(ctx,(i*79+t*7)%1000,(i*37+t*10)%215,1.3,1.3,'#ffffff');
   }else if(this.level===1){
    ctx.fillStyle=dark?'#4d5265':'#97aab9';ctx.beginPath();ctx.moveTo(0,180);[[80,140],[160,164],[270,100],[390,156],[500,118],[640,165],[800,110],[1000,168]].forEach(p=>ctx.lineTo(...p));ctx.lineTo(1000,220);ctx.lineTo(0,220);ctx.fill();
    box(ctx,0,186,1000,74,dark?'#516579':'#b6d6e9',0);box(ctx,0,220,1000,40,dark?'#a0aeb3':l.ground,0);
    [[306,108],[562,106]].forEach(([x,w])=>{box(ctx,x,218,w,42,dark?'#416e84':'#8ec9df',0);ctx.strokeStyle='#d9f8ff';ctx.beginPath();ctx.moveTo(x+10,230+Math.sin(t*2)*2);ctx.lineTo(x+w-12,230);ctx.stroke();});
    this.stones().forEach(s=>{box(ctx,s.x,s.y,s.w,260-s.y,dark?'#9eabb4':'#f8f7ef',5);box(ctx,s.x+3,s.y+2,s.w-6,5,'#fff',3);});
    for(let x=20;x<1000;x+=83){if((x>290&&x<420)||(x>550&&x<680))continue;ctx.strokeStyle='#cbd4d7';ctx.beginPath();ctx.moveTo(x,244);ctx.lineTo(x+20,234);ctx.lineTo(x+39,245);ctx.stroke();}
   }else{
    box(ctx,0,161,1000,62,dark?'#236d78':'#65c5ce',0);ctx.strokeStyle='#d8f9ee';for(let i=0;i<10;i++){ctx.beginPath();ctx.moveTo(i*110+Math.sin(t)*8,185);ctx.lineTo(i*110+65,185);ctx.stroke();}
    box(ctx,0,220,1000,40,dark?'#6d6951':l.ground,0);
    [70,865].forEach(x=>{box(ctx,x,127,10,93,'#9b8260',3);for(let i=-2;i<=2;i++){ctx.strokeStyle='#4d9371';ctx.lineWidth=12;ctx.beginPath();ctx.moveTo(x+5,130);ctx.quadraticCurveTo(x+i*25,91,x+i*36,131);ctx.stroke();}});
    const ax=this.animalX();for(let i=0;i<3;i++)oval(ctx,ax+8+i*20,216,8,4,'#6e7150');oval(ctx,ax+28,203,29,16,'#6c7f53');ctx.strokeStyle='#a7b67a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(ax+15,191);ctx.lineTo(ax+27,209);ctx.lineTo(ax+40,192);ctx.stroke();oval(ctx,ax+61,210,11,7,'#8b9565');oval(ctx,ax+66,208,2,2,'#273929');
   }
   text(ctx,l.icon+' '+l.name,18,22,14,dark?'#dbeefa':'#365b70');
   if(this.effectTime>0)text(ctx,EFFECTS[this.effect].split(' · ')[1].replace(' 7 秒','')+' '+Math.ceil(this.effectTime)+'s',820,22,12,dark?'#fff1cd':'#795928');
  }
  drawActor(ctx,p,drawMario){
   const mix=this.effectMix,blue=this.effect==='blue'?mix:0,fat=this.effect==='purple'?mix:0;
   if(this.effect==='gold'&&mix>.01){ctx.save();ctx.globalAlpha=.25*mix;for(let i=1;i<4;i++)box(ctx,p.x-i*13*p.facing,p.y+p.h*.5+i*5,20,3,'#ffbf31',2);ctx.restore();}
   ctx.save();ctx.translate(p.x+p.w/2,p.y+p.h);ctx.rotate(Math.sin(p.time*7)*.06*fat);ctx.scale(1+.34*fat,1-.09*fat);ctx.translate(-p.x-p.w/2,-p.y-p.h);
   if(blue<.99){ctx.globalAlpha=1-blue;drawMario(p);}
   if(blue>.01){ctx.globalAlpha=blue;const x=p.x+p.w/2,y=p.y+p.h*.55;oval(ctx,x,y,p.w*.44,p.h*.47,'#243747',Math.sin(p.time*7)*.08);oval(ctx,x+2,y+5,p.w*.30,p.h*.32,'#fff7e4');oval(ctx,x-8,y-12,3,4,'#fff');oval(ctx,x+8,y-12,3,4,'#fff');oval(ctx,x-8,y-12,1.5,2,'#222');oval(ctx,x+8,y-12,1.5,2,'#222');oval(ctx,x,y-3,6,3,'#edab36');oval(ctx,x-12,p.y+p.h-2,9,3,'#edab36');oval(ctx,x+12,p.y+p.h-2,9,3,'#edab36');box(ctx,x-14,p.y+2,28,10,'#e74c40');}
   ctx.restore();this.drawAccessories(ctx,p);
   if(this.boss||this.idle>4)this.drawOfficeProps(ctx,p);
  }
  drawAccessories(ctx,p){
   const s=p.scale,x=p.x+p.w/2,y=p.y;ctx.save();ctx.translate(x,y);ctx.scale(s,s);
   if(this.wallet.hat==='explorer'){box(ctx,-19,1,38,8,'#bdab76');box(ctx,-13,-9,26,15,'#d5c18a');box(ctx,-12,5,24,5,'#527e8a',2);}
   if(this.wallet.hat==='captain'){box(ctx,-20,2,40,7,'#20374c');box(ctx,-17,-9,34,14,'#fffaf0');text(ctx,'⚓',-7,-1,13,'#cb9d40');}
   if(this.wallet.hat==='gold'){box(ctx,-19,1,38,8,'#efb82f');oval(ctx,0,0,16,11,'#ffd968');text(ctx,'★',-6,1,12,'#956a20');}
   if(this.wallet.coffee&&!this.boss){box(ctx,23,42,12,16,'#fff7e5',3);ctx.strokeStyle='#fff7e5';ctx.lineWidth=2;ctx.strokeRect(34,46,5,7);ctx.strokeStyle='#a6b2b7';ctx.beginPath();ctx.moveTo(28,39);ctx.quadraticCurveTo(23+Math.sin(p.time*3)*3,33,29,27);ctx.stroke();}
   ctx.restore();
  }
  drawOfficeProps(ctx,p){
   const x=p.x+p.w/2,y=p.y,s=p.scale;ctx.save();ctx.translate(x,y);ctx.scale(s,s);
   if(this.boss){
    const pop=smooth((this.boss-.4)/.4);ctx.globalAlpha=pop;ctx.strokeStyle='#263d50';ctx.lineWidth=2;ctx.strokeRect(-10,17,9,7);ctx.strokeRect(3,17,9,7);ctx.beginPath();ctx.moveTo(-1,20);ctx.lineTo(3,20);ctx.stroke();
    ctx.translate(2,51);ctx.rotate(Math.PI);box(ctx,-22,-14,44,28,'#314966',3);box(ctx,-18,-10,36,18,'#aed7e5',2);text(ctx,'报价中',-15,-1,9);box(ctx,-25,13,50,3,'#6b829a',1);
   }else if(this.idle>8){box(ctx,-23,63,45,5,'#8d654a',2);box(ctx,9,42,12,20,'#283e55',3);box(ctx,11,44,8,13,'#a8d7e4',1);}
   else if(this.idle>6){ctx.strokeStyle='#31475b';ctx.lineWidth=2;ctx.strokeRect(-17,47,7,7);oval(ctx,-13.5,50.5,2,2,'#fff');}
   ctx.restore();
   let label=this.boss?(this.boss<1.1?'谁来了？':this.boss<4.8?'我在报价，我很忙。':'走了？偷偷看一眼……'):this.idle>8?'你不动，我可下班了。':this.idle>6?'几点了，还没下班？':'你还在吗？';
   if(!label)return;const w=Math.min(245,label.length*13+22),bx=clamp(x-w/2,8,992-w);box(ctx,bx,p.y-45,w,29,'#fffaf0',8);text(ctx,label,bx+11,p.y-30,12,'#61462e');
  }
  drawOverlay(ctx){
   if(!this.boss)return;const t=this.boss,opacity=Math.sin(clamp(t/6)*Math.PI)*.13;ctx.fillStyle='rgba(28,41,56,'+opacity+')';ctx.fillRect(0,0,1000,260);
   const x=1100-t*210;oval(ctx,x,85,22,25,'rgba(34,46,63,.3)');box(ctx,x-28,105,57,116,'rgba(34,46,63,.3)',18);text(ctx,'哒… 哒…',clamp(x-75,10,900),52,16,'#53667a');
  }
  chooseEnding(){
   const latest=loadProgress();this.progress.stamps=Array.from(new Set([...latest.stamps,...this.progress.stamps,LEVELS[this.level].id]));this.progress.endings=Array.from(new Set([...latest.endings,...this.progress.endings]));
   const unseen=Object.keys(ENDINGS).filter(k=>!this.progress.endings.includes(k));const pool=unseen.length?unseen:Object.keys(ENDINGS).filter(k=>k!==this.progress.lastEnding);
   const id=pool[Math.floor(Math.random()*pool.length)];this.progress.lastEnding=id;this.progress.endings=Array.from(new Set([...this.progress.endings,id]));saveProgress(this.progress);this.renderProgress();return id;
  }
  advance(){this.level=(this.level+1)%LEVELS.length;this.progress.level=this.level;saveProgress(this.progress);this.renderProgress();}
 }
 window.QuoteArcadeWorld=TravelWorld;
 // Reward celebration is nonblocking and also works when the game panel is closed.
 let rewardToast=null,rewardTimer=0;
 window.addEventListener('quote-powerup:reward',e=>{
  if(rewardToast)rewardToast.remove();clearTimeout(rewardTimer);
  const node=document.createElement('div');node.className='arcadeRewardToast';node.setAttribute('role','status');
  const hat=e.detail.hat||'classic';node.innerHTML='<div class="arcadeRewardRunner" data-hat="'+hat+'"><span class="rewardCap"></span><span class="rewardFace">•‿•</span><span class="rewardBody"></span><i></i><i></i></div><span class="arcadeRewardCoin">★</span><div><b>报价已复制，金币接住了！</b><small>+1 金币 · 已有 '+Number(e.detail.coins)+' 枚</small></div>';
  document.body.appendChild(node);rewardToast=node;rewardTimer=setTimeout(()=>{node.remove();if(rewardToast===node)rewardToast=null;},3200);
 });
})();
