(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const STORE='ganlu-quote-history-v1';
 const MAX_RECORDS=100;
 const money=(value,currency)=>{
  if(value===null||value===undefined||value==='')return '待确认';
  const amount=Number(value);if(!Number.isFinite(amount))return '待确认';
  const symbol=currency==='USD'?'US$':currency==='EUR'?'€':'¥';
  return (amount<0?'-':'')+symbol+Math.abs(amount).toLocaleString('zh-CN',{maximumFractionDigits:2});
 };
 const timeLabel=value=>{
  if(!value)return '未登记';
  const d=new Date(value);
  if(!Number.isFinite(d.getTime()))return '时间未知';
  return d.toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
 };
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const read=()=>{
  try{const value=JSON.parse(localStorage.getItem(STORE)||'[]');return Array.isArray(value)?value:[];}
  catch(_){return [];}
 };
 const write=records=>{
  try{localStorage.setItem(STORE,JSON.stringify(records.slice(0,MAX_RECORDS)));return true;}
  catch(_){setStatus('本机存储空间不足或浏览器禁止保存，请先导出旧记录。',true);return false;}
 };
 const setStatus=(message,error=false)=>{
  ['quoteHistoryStatus','quoteHistoryPanelStatus'].forEach(id=>{
   const el=$(id);if(!el)return;
   el.textContent=message;el.classList.toggle('isError',error);
  });
 };
 const meta=()=>window.GanluDataMeta||{};
 function customerSnapshot(record){
  if(record.customerTemplateVersion===2)return record.quoteText||'';
  const n=Number(record.people);if(!Number.isInteger(n)||n<1||!Number.isFinite(Number(record.offer)))return '';
  if(/仅升舱补差价/.test(record.quoteText||''))return '';
  const extName=String(record.routeName||'').match(/＋南美延长线[^（]*（([^）]+)）/);
  const oldOriginal=String(record.quoteText||'').match(/^原价：(\d+(?:\.\d+)?)元\/人/m);
  const original=extName?Number(record.standard)/n:oldOriginal?Number(oldOriginal[1]):Number(record.standard)/n;
  if(!Number.isFinite(original))return '';
  const route={name:record.routeName,date:record.routeDate};
  const q={status:'ready',route,cabin:{name:record.cabinName},people:n,price:original,standard:original*n,offer:Number(record.offer)};
  if(extName){q.route.name=q.route.name.split('＋南美延长线')[0]+'＋南美'+extName[1].split('、').length+'国';}
  return window.ChuankePricing.formatCustomerQuote(q);
 }
 function render(){
  const list=$('quoteHistoryList'),summary=$('quoteHistorySummary');
  if(!list||!summary)return;
  const records=read();
  summary.textContent='当前浏览器保存 '+records.length+' 条 · 最多保留 '+MAX_RECORDS+' 条';
  if(!records.length){
   list.innerHTML='<div class="quoteHistoryEmpty"><span>🧾</span><strong>还没有报价记录</strong><p>完成一次报价后，点击「保存本次报价」，记录就会出现在这里。</p></div>';
   return;
  }
  list.innerHTML=records.slice(0,30).map(record=>{
   const people=(Number(record.adults)||0)+'成人 · '+(Number(record.children)||0)+'儿童';
   const date=record.routeDate?esc(record.routeDate)+' · ':'';
   const diff=record.delta!==null&&record.delta!==undefined&&Number.isFinite(Number(record.delta))?money(record.delta,record.currency):'—';
   const versions='政策 '+esc(record.policyVersion||'未登记')+' · 价格 '+esc(record.priceVersion||'未登记')+' · 库存 '+esc(record.inventoryVersion||'未登记');
   return '<article class="quoteHistoryCard" data-record-id="'+esc(record.id)+'">'+
    '<div class="quoteHistoryCardHead"><div class="quoteHistoryRoute"><strong>'+date+esc(record.routeName||'未命名航次')+'</strong><small>保存于 '+esc(timeLabel(record.savedAt))+'</small></div><div class="quoteHistoryPrice"><small>当时报价</small><strong>'+esc(money(record.offer,record.currency))+'</strong></div></div>'+
    '<div class="quoteHistoryFacts">'+
     '<span><small>舱型</small><b>'+esc(record.cabinName||'未记录')+'</b></span>'+
     '<span><small>人数</small><b>'+esc(people)+'（共'+esc(record.people??'—')+'人）</b></span>'+
     '<span><small>入住方式</small><b>'+esc(record.stayName||record.stay||'未记录')+'</b></span>'+
     '<span><small>原价 / 优惠差额</small><b>'+esc(money(record.standard,record.currency))+' / '+esc(diff)+'</b></span>'+
     '<span class="quoteHistoryPolicy"><small>优惠政策</small><b>'+esc(record.policyName||'未记录')+'</b></span>'+
     '<span class="quoteHistoryPolicy"><small>政策版本</small><b>'+esc(record.policyVersion||'未登记')+'</b></span>'+
    '</div>'+
    '<div class="quoteHistoryCardActions"><button type="button" data-action="load" data-id="'+esc(record.id)+'">按原条件重算</button><button type="button" data-action="copy" data-id="'+esc(record.id)+'">复制当时报价</button><button type="button" class="quoteHistoryDelete" data-action="delete" data-id="'+esc(record.id)+'">删除</button></div>'+
    '<details class="quoteHistoryDetails"><summary>查看报价文本与完整数据版本</summary><pre>'+esc(customerSnapshot(record)||'此历史记录不能生成完整行程报价，请重新核算')+'</pre><p>'+versions+'</p><small>政策更新时间：'+esc(timeLabel(record.policyUpdatedAt))+' · 价格更新时间：'+esc(timeLabel(record.priceUpdatedAt))+' · 库存更新时间：'+esc(timeLabel(record.inventoryUpdatedAt))+'</small></details>'+
   '</article>';
  }).join('');
  if(records.length>30){
   const note=document.createElement('p');note.className='quoteHistoryMore';note.textContent='当前显示最近30条；导出CSV可保存全部 '+records.length+' 条。';list.appendChild(note);
  }
 }
 function saveCurrent(trigger='manual',silent=false){
  const app=window.ChuankeApp;
  const q=app?.getResult?.();
  if(!q||q.status!=='ready'||!Number.isFinite(q.offer)){
   setStatus('当前报价条件尚未通过核价，不能保存。',true);
   return;
  }
  const versions=meta(),route=q.route||{},cabin=q.cabin||{};
  const quoteText=app.copyText?.()||'';
  if(!quoteText){setStatus('客户报价文本暂不可用，请重新计算后再保存。',true);return;}
  const standard=Number.isFinite(q.standard)?q.standard:null;
  const offer=Number(q.offer);
  const formState=app.captureState?.()||null;
  const record={
   id:(Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8)),
   savedAt:new Date().toISOString(),
   routeId:route.id||'',
   routeDate:route.date||'',
   routeName:route.name||'',
   cabinId:cabin.id||'',
   cabinName:cabin.name||'',
   adults:Number(q.adults)||0,
   children:Number(q.children)||0,
   people:Number(q.people)||0,
   customerType:q.customer||'new',
   stay:q.stay||'double',
   stayName:q.stay==='single'?'单人住':q.stay==='triple'?'三人同舱':'双人拼住',
   currency:route.currency||'CNY',
   standard,
   offer,
   delta:standard===null?null:standard-offer,
   policyName:q.policyName||q.policy?.label||'按当前航次已录入政策计算',
   policyCode:q.policy?.code||'',
   policyValid:q.policy?.valid??null,
   policyVersion:versions.policies?.version||'未登记',
   priceVersion:versions.prices?.version||'未登记',
   inventoryVersion:versions.inventory?.version||'未登记',
   policyUpdatedAt:versions.policies?.updatedAt||null,
   priceUpdatedAt:versions.prices?.updatedAt||null,
   inventoryUpdatedAt:versions.inventory?.updatedAt||null,
   quoteText,
   customerTemplateVersion:2,
   formState
  };
  const signature=[record.routeId,record.cabinId,record.adults,record.children,record.customerType,record.stay,record.offer,record.policyVersion,record.priceVersion,record.inventoryVersion].join('|');
  record.signature=signature;record.saveTrigger=trigger;
  const records=read();
  const previous=records[0];
  if(previous?.signature===signature&&Date.now()-(Date.parse(previous.savedAt)||0)<60000){
   if(!silent)setStatus('相同条件的报价刚刚已保存，无需重复记录。');
   return;
  }
  records.unshift(record);
  if(!write(records))return;
  render();
  if(!silent)setStatus('已保存本次报价。记录仅保存在当前浏览器。');
 }
 async function copyText(value){
  if(!value)return false;
  try{
   if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(value);return true;}
  }catch(_){}
  const area=document.createElement('textarea');
  area.value=value;area.readOnly=true;area.style.cssText='position:fixed;left:-9999px;top:0';
  document.body.appendChild(area);area.select();
  let ok=false;try{ok=Boolean(document.execCommand&&document.execCommand('copy'));}catch(_){}
  area.remove();return ok;
 }
 function csvCell(value){
  const s=String(value??'');
  return '"'+s.replace(/"/g,'""')+'"';
 }
 function exportCSV(){
  const records=read();
  if(!records.length){setStatus('暂无可导出的报价记录。',true);return;}
  const headers=['保存时间（北京时间）','航次日期','航次名称','舱型','成人','儿童','总人数','客户类型','入住方式','币种','原价','当时报价','价格差额','优惠政策','政策版本','价格版本','库存版本'];
  const rows=records.map(r=>[
   timeLabel(r.savedAt),r.routeDate,r.routeName,r.cabinName,r.adults,r.children,r.people,
   r.customerType==='old'?'老客户':'新客户',r.stayName,r.currency,r.standard,r.offer,r.delta,
   r.policyName,r.policyVersion,r.priceVersion,r.inventoryVersion
  ]);
  const csv='\uFEFF'+[headers,...rows].map(row=>row.map(csvCell).join(',')).join('\r\n');
  const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});
  const url=URL.createObjectURL(blob),link=document.createElement('a');
  const day=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Shanghai'});
  link.href=url;link.download='报价历史_'+day+'.csv';document.body.appendChild(link);link.click();link.remove();URL.revokeObjectURL(url);
  setStatus('已导出 '+records.length+' 条报价记录。');
 }
 function init(){
  const save=$('saveQuoteRecord'),list=$('quoteHistoryList');
  if(save)save.addEventListener('click',()=>saveCurrent('manual',false));
  $('copyCustomer')?.addEventListener('click',()=>saveCurrent('copy-customer-quote',true));
  $('openQuoteEdict')?.addEventListener('click',()=>saveCurrent('quote-card',true));
  $('quoteHistoryExport')?.addEventListener('click',exportCSV);
  $('quoteHistoryClear')?.addEventListener('click',()=>{
   const records=read();if(!records.length){setStatus('当前没有报价记录。');return;}
   if(!window.confirm('确定清空当前浏览器保存的全部报价历史吗？此操作不可撤销。'))return;
   try{localStorage.removeItem(STORE);render();setStatus('报价历史已清空。');}
   catch(_){setStatus('清空失败，请检查浏览器存储权限。',true);}
  });
  list?.addEventListener('click',async event=>{
   const button=event.target.closest('button[data-action]');if(!button)return;
   const records=read(),record=records.find(item=>item.id===button.dataset.id);
   if(!record)return;
   const action=button.dataset.action;
   if(action==='delete'){
    write(records.filter(item=>item.id!==record.id));render();setStatus('已删除这条报价记录。');return;
   }
   if(action==='copy'){
    const ok=await copyText(customerSnapshot(record));
    setStatus(ok?'已复制当时报价文本。':'复制失败，请展开记录手动复制。',!ok);return;
   }
   if(action==='load'){
    const loaded=window.ChuankeApp?.loadQuote?.(record);
    if(!loaded){setStatus('无法载入：原航次可能已从当前数据中移除。',true);return;}
    setStatus('已载入原报价条件，并按当前价格、库存及政策重新计算。');
    $('quoteWorkspace')?.scrollIntoView({behavior:'smooth',block:'start'});
   }
  });
  render();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
 window.GanluQuoteHistory={render,saveCurrent,exportCSV};
})();