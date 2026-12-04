
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const root=$('policyRadar');if(!root)return;
 const details=$('policyRadarDetails'),toggle=$('policyRadarToggle'),list=$('policyRadarList');
 const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const dateDiff=(a,b)=>Math.round((Date.parse(a+'T00:00:00Z')-Date.parse(b+'T00:00:00Z'))/86400000);
 const formatDate=s=>{if(!s)return '未注明';const p=s.split('-');return p.length===3?p[0]+'.'+p[1]+'.'+p[2]:s;};
 const fmtTime=s=>{if(!s)return '本地基线';const d=new Date(s);if(!Number.isFinite(d.getTime()))return '时间待确认';return new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(d);};
 let catalogEvent=null;
 function getRoutes(){try{return window.ChuankeApp?.getData?.()||[];}catch(e){return [];}}
 function statusOf(r,now){
  if(r.departed||r.soldOut)return {key:'archive',label:r.departed?'已出发':'已售罄',rank:9};
  if(r.hasPolicy===false&&!r.policyOnly)return {key:'missing',label:'待补政策',rank:0};
  if(r.validFrom&&r.validFrom>now)return {key:'pending',label:'待生效',rank:4};
  if(r.deadline&&r.deadline<now)return {key:'expired',label:'已过截止',rank:1};
  if(r.deadline){const n=dateDiff(r.deadline,now);if(n>=0&&n<=7)return {key:'soon',label:'即将截止',rank:2};}
  if(!r.deadline)return {key:'missing',label:'期限待确认',rank:3};
  return {key:'valid',label:'有效中',rank:5};
 }
 function routeButton(r,s){
  const d=r.deadline?'截止 '+formatDate(r.deadline):r.validFrom?'开始 '+formatDate(r.validFrom):'有效期未注明';
  const src=r.policySource?' · '+r.policySource:'';
  return '<button type="button" class="policyRadarItem" data-route-id="'+String(r.id).replace(/[^a-zA-Z0-9_-]/g,'')+'"><span class="policyRadarItemMain"><strong>'+esc(r.name||'未命名航次')+'</strong><small>'+esc((r.date||'日期待确认')+' · '+d+src)+'</small></span><span class="policyRadarTag '+s.key+'">'+s.label+'</span></button>';
 }
 function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
 function render(){
  const routes=getRoutes(),now=today(),eligible=routes.filter(r=>!r.departed&&!r.soldOut);
  const items=eligible.map(r=>({route:r,status:statusOf(r,now)}));
  const expired=items.filter(x=>x.status.key==='expired').length;
  const soon=items.filter(x=>x.status.key==='soon').length;
  const review=items.filter(x=>x.status.key==='missing'||x.status.key==='pending').length;
  const valid=items.filter(x=>x.status.key==='valid').length;
  $('radarTotal').textContent=String(eligible.length);
  $('radarValid').textContent=String(valid);
  $('radarSoon').textContent=String(soon);
  $('radarExpired').textContent=String(expired);
  $('radarReview').textContent=String(review);
  const meta=window.GanluDataMeta?.policies||{};
  const version=catalogEvent?.revision?('ADMIN-'+catalogEvent.revision):(meta.version||'本地基线');
  $('radarVersion').textContent=version;
  $('radarUpdated').textContent='政策数据更新 '+fmtTime(catalogEvent?.updated_at||meta.updatedAt);
  const sync=window.GanluCatalogStatus;
  const dot=$('radarSyncDot'),state=$('radarSyncText');
  if(sync==='ready'){dot.dataset.state='ok';state.textContent='后台已同步';}
  else if(sync==='error'){dot.dataset.state='error';state.textContent='同步异常';}
  else{dot.dataset.state='wait';state.textContent='同步中';}
  const ranked=items.filter(x=>x.status.key!=='archive').sort((a,b)=>a.status.rank-b.status.rank||String(a.route.date||'').localeCompare(String(b.route.date||''))).slice(0,5);
  list.innerHTML=ranked.length?ranked.map(x=>routeButton(x.route,x.status)).join(''):'<div class="policyRadarEmpty">暂时没有可监测的未出发行程。</div>';
 }
 toggle?.addEventListener('click',()=>{
  const open=details.hidden;details.hidden=!open;toggle.setAttribute('aria-expanded',String(open));toggle.querySelector('span').textContent=open?'⌃':'⌄';toggle.firstChild.textContent=open?'收起明细 ':'查看明细 ';
 });
 list?.addEventListener('click',e=>{
  const b=e.target.closest('[data-route-id]');if(!b)return;
  const select=$('route');if(!select)return;
  select.value=b.dataset.routeId;select.dispatchEvent(new Event('change',{bubbles:true}));
  $('quoteWorkspace')?.scrollIntoView({behavior:'smooth',block:'start'});
 });
 window.addEventListener('ganlu:catalog',e=>{catalogEvent=e.detail||null;render();});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)render();});
 render();setInterval(render,60000);
})();
