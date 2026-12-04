(function(){
 'use strict';
 const API='https://wpfqcztbxxarsrruuuce.supabase.co/functions/v1/ganlu-admin';
 const app=window.ChuankeApp;if(!app)return;
 let revision=-1,inflight=null;const baselineMeta=window.GanluDataMeta;
 const notice=document.createElement('div');notice.id='catalogSyncStatus';notice.style.cssText='font-size:12px;margin:0 0 12px;padding:0 2px;color:inherit;display:flex;flex-wrap:wrap;gap:8px;align-items:center;min-width:0';
 const text=document.createElement('span'),retry=document.createElement('button');retry.type='button';retry.textContent='重试同步';retry.style.cssText='font:inherit;padding:4px 8px';retry.hidden=true;notice.append(text,retry);document.getElementById('quoteWorkspace')?.before(notice);
 async function sync(){if(inflight)return inflight;inflight=(async()=>{try{
  const res=await fetch(API,{cache:'no-store',signal:AbortSignal.timeout(12000)});if(!res.ok)throw Error();const c=await res.json();if(!Array.isArray(c.routes)||!Number.isInteger(c.revision)||c.routes.some(r=>GanluPolicy.validate(r).length))throw Error();
  const wasReady=window.GanluCatalogStatus==='ready';window.GanluCatalogStatus='ready';
  if(c.revision!==revision){if(c.revision>0&&baselineMeta){const updated={updatedAt:c.updated_at,version:'ADMIN-'+c.revision,source:'管理员后台发布 · 版本 '+c.revision};window.GanluDataMeta=Object.freeze({...baselineMeta,prices:Object.freeze({...baselineMeta.prices,...updated}),policies:Object.freeze({...baselineMeta.policies,...updated})});}app.applyAdminRoutes(c.routes);revision=c.revision;window.dispatchEvent(new CustomEvent('ganlu:catalog',{detail:c}));}else if(!wasReady)app.rerender();
  text.textContent='报价政策已同步'+(c.revision?' · 版本 '+c.revision:'');retry.hidden=true;
 }catch{window.GanluCatalogStatus='error';text.textContent='最新政策同步失败，暂不能复制报价';retry.hidden=false;app.rerender();}finally{inflight=null;}})();return inflight;}
 retry.onclick=sync;sync();setInterval(()=>{if(!document.hidden)sync();},60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync();});window.addEventListener('focus',sync);
 const mushroom=document.getElementById('adminMushroom');if(!mushroom)return;let count=0,last=0;
 const dialog=document.createElement('dialog');dialog.id='adminLoginDialog';dialog.style.cssText='border:0;border-radius:18px;padding:28px;width:min(380px,90vw);color:#263b50;background:#fff';
 dialog.innerHTML='<form id="hiddenAdminForm"><h2 style="margin:0 0 10px">管理员验证</h2><p style="font-size:13px;color:#6b7b8d">输入密码进入航线与政策管理。</p><input id="hiddenAdminPassword" aria-label="管理员密码" type="password" autocomplete="current-password" maxlength="128" required style="width:100%;padding:12px;border:1px solid #ccd7e4;border-radius:9px;font-size:16px"><p id="hiddenAdminError" role="alert" style="color:#b32b26;font-size:13px"></p><div style="display:flex;gap:10px;justify-content:flex-end;margin-top:18px"><button type="button" id="hiddenAdminCancel">取消</button><button type="submit" id="hiddenAdminSubmit">进入后台</button></div></form>';
 document.body.append(dialog);const input=document.getElementById('hiddenAdminPassword'),error=document.getElementById('hiddenAdminError'),submit=document.getElementById('hiddenAdminSubmit');
 function tap(){const now=Date.now();count=now-last>1500?1:count+1;last=now;if(count>=5){count=0;error.textContent='';input.value='';dialog.showModal();input.focus();}}
 mushroom.addEventListener('click',tap);mushroom.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat)tap();}});
 document.getElementById('hiddenAdminCancel').onclick=()=>dialog.close();document.getElementById('hiddenAdminForm').onsubmit=async e=>{e.preventDefault();submit.disabled=true;error.textContent='';try{
  const res=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'login',password:input.value}),signal:AbortSignal.timeout(20000)});const b=await res.json();if(!res.ok||!b.token)throw Error(b.error||'暂时无法登录，请稍后重试');sessionStorage.setItem('ganlu-admin-token',b.token);input.value='';location.href='ganlu-admin.html';
 }catch(e){error.textContent=e.message;}finally{submit.disabled=false;}};
})();
