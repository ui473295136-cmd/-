(function(){
 'use strict';
 const API='https://wpfqcztbxxarsrruuuce.supabase.co/functions/v1/ganlu-admin';
 const $=id=>document.getElementById(id),clone=x=>JSON.parse(JSON.stringify(x)),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let token=sessionStorage.getItem('ganlu-admin-token')||'',baseline=[],state=null,current=null,isNew=false,dirty=false,reviewed=null,uploading=false,statusTimer;
 const fieldKeys=['name','sub','date','end','destinationGroup','policy','deadline','validFrom','detailUrl'];
 const rates=['newRate','oldRate','childRate','group4Rate','group8Rate','singleRate'];
 function status(s){$('status').textContent=s;clearTimeout(statusTimer);statusTimer=setTimeout(()=>$('status').textContent='',6500);}
 function setDirty(){dirty=true;$('dirtyLabel').textContent='有未发布修改';}
 async function api(action,data={}){
  const res=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json','X-Admin-Token':token},body:JSON.stringify({action,...data}),signal:AbortSignal.timeout(45000)});
  const b=await res.json();if(!res.ok||b.error){if(res.status===401&&action!=='login'){token='';sessionStorage.removeItem('ganlu-admin-token');showLogin();}throw Error(b.error||'请求失败，请稍后再试');}return b;
 }
 function showLogin(){$('loginPanel').hidden=false;$('workspace').hidden=true;$('logout').hidden=true;$('password').focus();}
 async function load(){
  const [b,res]=await Promise.all([api('boot'),fetch('ganlu-finance.html?v=admin-baseline',{cache:'no-store'})]);
  if(!res.ok)throw Error('无法读取现有航线');const dom=new DOMParser().parseFromString(await res.text(),'text/html');baseline=JSON.parse(dom.getElementById('data').textContent);
  state=b;$('version').textContent='已发布版本 '+b.catalog.revision;$('workspace').hidden=false;$('loginPanel').hidden=true;$('logout').hidden=false;
  renderList();renderDrafts();choose(allRoutes().find(r=>r.id===current?.id)||allRoutes()[0],false);dirty=false;
 }
 function allRoutes(){const map=new Map(baseline.map(r=>[r.id,r]));for(const r of state.catalog.routes)map.set(r.id,r);return [...map.values()].sort((a,b)=>a.date.localeCompare(b.date));}
 function renderList(){const search=$('search').value.toLowerCase();$('routeList').innerHTML=allRoutes().filter(r=>(r.name+' '+r.date).toLowerCase().includes(search)).map(r=>'<button class="routeItem'+(r.id===current?.id?' active':'')+'" data-id="'+esc(r.id)+'">'+esc(r.name)+'<span>'+esc(r.date)+' · '+esc(r.destinationGroup)+'</span></button>').join('');}
 function renderDrafts(){$('draftList').innerHTML=state.drafts.length?state.drafts.map(d=>'<button class="routeItem" data-draft="'+esc(d.id)+'">'+esc(d.payload.name)+'<span>'+new Date(d.updated_at).toLocaleString('zh-CN')+'</span></button>').join(''):'<p class="muted">还没有保存的草稿</p>';}
 function mayLeave(){if(uploading){status('请等待文件处理完成');return false;}return !dirty||confirm('当前修改尚未保存。确定离开这条航线？');}
 function choose(route,newFlag){
  current=clone(route);isNew=newFlag;reviewed=null;dirty=false;
  $('editorTitle').textContent=newFlag?'新增航线':route.name;$('editMode').textContent=newFlag?'新增 · 人民币航线':'编辑 · '+route.id;
  fieldKeys.forEach(k=>$('f-'+k).value=route[k]||'');$('f-notes').value=(route.notes||[]).join('\n');['soldOut','departed'].forEach(k=>$('f-'+k).checked=!!route[k]);
  $('policyMode').value=route.managedPolicy?.mode||(newFlag?'standard':'preserve');$('policyMode').querySelector('[value=preserve]').disabled=newFlag;
  const p={newRate:route.rate||1,oldRate:route.rate||1,loyal:route.loyal||0,childSame:true,childRate:1,group4Rate:1,group8Rate:1,singleRate:null,singleFixed:null,...route.managedPolicy};
  [...rates,'loyal','singleFixed'].forEach(k=>$('p-'+k).value=p[k]==null?'':rates.includes(k)?Math.round(p[k]*10000)/100:p[k]);$('p-childSame').checked=p.childSame;
  $('sourceText').value='';$('sourceDetails').open=false;$('suggestions').hidden=true;$('documentFile').value='';
  $('documentInfo').textContent=route.adminDocumentId?'已关联政策文档：'+(route.policySource||'已上传文件'):'上传政策文件后，原文会显示在这里供核对。';
  if(route.adminDocumentId){const btn=document.createElement('button');btn.type='button';btn.textContent='查看已关联原文';btn.onclick=()=>loadDocument(route.adminDocumentId);$('documentInfo').append(' ',btn);}
  $('currencyHint').textContent=(route.currency==='USD'?'美元':route.currency==='EUR'?'欧元':'人民币')+'原价 / 人。留空表示价格待确认。';
  renderCabins();policyUI();renderList();$('dirtyLabel').textContent='修改后请先核对再发布';
 }
 function renderCabins(){
  $('cabins').innerHTML=current.cabins.map((c,i)=>'<tr data-index="'+i+'"><td><input data-key="name" aria-label="舱型名称" value="'+esc(c.name)+'"></td><td><input data-key="price" aria-label="舱型价格" type="number" min="0.01" step="0.01" value="'+(c.price??'')+'"></td><td><input data-key="deck" aria-label="甲板" type="number" min="0" max="30" value="'+(c.deck||0)+'"></td><td><input data-key="capacity" aria-label="入住人数" type="number" min="1" max="6" value="'+(c.capacity||2)+'"></td><td><input data-key="soldOut" aria-label="舱型售罄" type="checkbox" '+(c.soldOut?'checked':'')+'></td><td><button data-remove="'+i+'" aria-label="删除此舱型">×</button></td></tr>').join('');
 }
 function readCabins(){return [...$('cabins').querySelectorAll('tr')].map(tr=>{const c=clone(current.cabins[+tr.dataset.index]);for(const input of tr.querySelectorAll('[data-key]')){const k=input.dataset.key;c[k]=k==='soldOut'?input.checked:k==='name'?input.value.trim():input.value===''&&k==='price'?null:Number(input.value);}return c;});}
 function read(){
  const r=clone(current);fieldKeys.forEach(k=>r[k]=$('f-'+k).value.trim());r.notes=$('f-notes').value.split('\n').map(s=>s.trim()).filter(Boolean);r.cabins=readCabins();['soldOut','departed'].forEach(k=>r[k]=$('f-'+k).checked);
  if(r.detailUrl&&!/^https:\/\//i.test(r.detailUrl))throw Error('行程详情请填写 https 链接');
  const mode=$('policyMode').value;
  if(mode!=='preserve'){
   const p={mode,childSame:$('p-childSame').checked};[...rates,'loyal','singleFixed'].forEach(k=>{const v=$('p-'+k).value;p[k]=v===''?null:Number(v)/(rates.includes(k)?100:1);});r.managedPolicy=p;r.hasPolicy=true;r.policyOnly=false;r.currency=r.currency||'CNY';
  }
  const errs=GanluPolicy.validate(r);if(errs.length)throw Error(errs.join('；'));return r;
 }
 function policyUI(){const mode=$('policyMode').value;$('standardFields').hidden=mode!=='standard';$('childRateLabel').hidden=$('p-childSame').checked;$('policyModeHint').textContent=mode==='preserve'?'当前保留原来的报价计算规则。修改说明文字不会改变公式；需要更新折扣时请选择“使用下方新政策计算”。':mode==='manual'?'发布后显示完整航线信息，报价结果提示人工核价。':'发布后以这里的数字作为新政策，替换原特殊优惠。';}
 $('loginForm').addEventListener('submit',async e=>{e.preventDefault();$('loginButton').disabled=true;$('loginError').textContent='';try{const b=await api('login',{password:$('password').value});token=b.token;sessionStorage.setItem('ganlu-admin-token',token);$('password').value='';await load();}catch(e){$('loginError').textContent=e.message;}finally{$('loginButton').disabled=false;}});
 $('logout').onclick=async()=>{if(!mayLeave())return;try{await api('logout');}catch(e){status(e.message);return;}token='';sessionStorage.removeItem('ganlu-admin-token');dirty=false;showLogin();};
 $('reload').onclick=async()=>{if(!mayLeave())return;try{await load();status('已加载最新版本');}catch(e){status(e.message);}};
 $('search').oninput=renderList;
 $('routeList').onclick=e=>{const b=e.target.closest('[data-id]');if(b&&mayLeave())choose(allRoutes().find(r=>r.id===b.dataset.id),false);};
 $('draftList').onclick=e=>{const b=e.target.closest('[data-draft]');if(b&&mayLeave()){const r=state.drafts.find(d=>d.id===b.dataset.draft).payload;choose(r,!allRoutes().some(x=>x.id===r.id));status('已载入草稿；尚未发布');}};
 $('newRoute').onclick=()=>{if(!mayLeave())return;choose({id:'route_'+crypto.randomUUID().replace(/-/g,'').slice(0,16),name:'',sub:'',date:'',end:'',destinationGroup:'南极',category:'南极',policy:'',deadline:'',notes:[],cabins:[{id:'room1',name:'',price:null,deck:0,capacity:2,note:''}],hasPolicy:true,currency:'CNY',managedPolicy:{mode:'standard',newRate:1,oldRate:1,loyal:0,childSame:true,childRate:1,group4Rate:1,group8Rate:1,singleRate:null,singleFixed:null}},true);$('f-name').focus();};
 $('addCabin').onclick=()=>{current.cabins=readCabins();current.cabins.push({id:'room_'+crypto.randomUUID().slice(0,8),name:'',price:null,deck:0,capacity:2,note:''});renderCabins();setDirty();};
 $('cabins').onclick=e=>{const b=e.target.closest('[data-remove]');if(!b)return;if(current.cabins.length===1)return status('至少保留一个舱型');current.cabins=readCabins();current.cabins.splice(+b.dataset.remove,1);renderCabins();setDirty();};
 $('workspace').addEventListener('input',e=>{if(e.target.id!=='search')setDirty();});$('policyMode').onchange=()=>{policyUI();setDirty();};$('p-childSame').onchange=policyUI;
 $('saveDraft').onclick=async()=>{if(uploading)return status('请等待文件处理完成');$('saveDraft').disabled=true;try{const r=read();await api('draft',{route:r});state.drafts=[{id:r.id,payload:r,updated_at:new Date().toISOString()},...state.drafts.filter(d=>d.id!==r.id)];renderDrafts();dirty=false;$('dirtyLabel').textContent='草稿已保存，尚未发布';status('草稿已保存，不影响当前报价');}catch(e){status(e.message);}finally{$('saveDraft').disabled=false;}};
 function brief(r){return '航线：'+r.name+'\n日期：'+r.date+' → '+r.end+'\n分类：'+r.destinationGroup+'\n政策：'+r.policy+'\n有效期：'+(r.validFrom||'未限定开始')+' → '+(r.deadline||'未注明截止')+'\n计算：'+(r.managedPolicy?.mode==='standard'?'新政策公式':r.managedPolicy?.mode==='manual'?'人工核价':'保留原算法')+'\n\n舱型：\n'+r.cabins.map(c=>c.name+' · '+(c.price??'待确认')+' '+(r.currency||'CNY')+'/人'+(c.soldOut?'（售罄）':'')).join('\n')+(r.managedPolicy?.mode==='standard'?'\n\n新客 '+r.managedPolicy.newRate*100+'%；老客 '+r.managedPolicy.oldRate*100+'%；老客再减 '+r.managedPolicy.loyal+' 元/人\n儿童 '+(r.managedPolicy.childSame?'同成人':r.managedPolicy.childRate*100+'%')+'；4–7人再乘 '+r.managedPolicy.group4Rate*100+'%；8人起再乘 '+r.managedPolicy.group8Rate*100+'%\n单房差：'+(r.managedPolicy.singleRate===null&&r.managedPolicy.singleFixed===null?'待确认':(r.managedPolicy.singleRate||0)*100+'%原价 + '+(r.managedPolicy.singleFixed||0)+' 元/人'):'')+'\n\n政策说明：\n'+r.notes.join('\n')+'\n\n来源：'+(r.policySource||'手动录入');}
 $('review').onclick=()=>{if(uploading)return status('请等待文件处理完成');try{reviewed=read();$('reviewText').textContent=brief(reviewed);$('testQuote').replaceChildren();if(reviewed.managedPolicy?.mode==='standard'){const cabin=reviewed.cabins.find(c=>c.price&&!c.soldOut&&!c.waitlist);if(cabin)for(const customer of ['new','old']){const q=GanluPolicy.calculate({route:reviewed,cabin,people:2,adults:2,children:0,customer,stay:'double',today:new Date(Date.now()+28800000).toISOString().slice(0,10),errors:[]});const el=document.createElement('div');el.textContent=(customer==='new'?'新客':'老客')+' · 2成人拼住 · '+cabin.name;const v=document.createElement('strong');v.textContent=q.status==='ready'?'¥'+q.offer.toLocaleString()+' / 总价':q.statusReason;el.append(v);$('testQuote').append(el);}}$('confirmed').checked=false;$('publish').disabled=true;$('publishError').textContent='';$('reviewDialog').showModal();}catch(e){status(e.message);}};
 $('confirmed').onchange=()=>$('publish').disabled=!$('confirmed').checked;$('cancelReview').onclick=()=>$('reviewDialog').close();
 $('publish').onclick=async()=>{if(!reviewed||!$('confirmed').checked)return;$('publish').disabled=true;$('cancelReview').disabled=true;try{const b=await api('publish',{route:reviewed,revision:state.catalog.revision});state.catalog={...state.catalog,...b};dirty=false;$('reviewDialog').close();current=reviewed;await load();status('已发布，全站报价已更新');}catch(e){$('publishError').textContent=e.message;}finally{$('publish').disabled=!$('confirmed').checked;$('cancelReview').disabled=false;}};
 $('historyButton').onclick=()=>{$('historyList').innerHTML=state.history.map(h=>'<div class="historyRow"><div><p>版本 '+h.revision+' · '+esc(h.summary)+'</p><small>'+new Date(h.created_at).toLocaleString('zh-CN')+'</small></div><button data-restore="'+h.revision+'" '+(h.revision===state.catalog.revision?'disabled':'')+'>'+(h.revision===state.catalog.revision?'当前版本':'恢复')+'</button></div>').join('');$('historyDialog').showModal();};
 $('closeHistory').onclick=()=>$('historyDialog').close();$('historyList').onclick=async e=>{const btn=e.target.closest('[data-restore]');if(!btn||!mayLeave()||!confirm('确定将全部航线政策恢复到版本 '+btn.dataset.restore+'？当前版本仍会保留在历史记录。'))return;btn.disabled=true;try{await api('rollback',{target:Number(btn.dataset.restore),revision:state.catalog.revision});dirty=false;$('historyDialog').close();await load();status('已恢复所选版本');}catch(e){status(e.message);btn.disabled=false;}};
 function download(name,body,type){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([body],{type}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 $('template').onclick=()=>download('航线政策录入模板.txt','航线名称：示例航线\n出发日期：2027-01-18\n返程日期：2027-02-08\n政策截止日期：2026-12-31\n新客折扣：95%\n老客折扣：92%\n儿童折扣：80%\n4人及以上折扣：98%\n8人及以上折扣：97%\n老客立减：3000元\n\n舱型及原价（请在舱型表逐项确认）：\n海景房：159900元/人\n\n适用条件、单房差、免费升舱和退改等条款：\n请按原政策完整填写。\n','text/plain;charset=utf-8');
 function suggest(){const s=GanluPolicy.suggest($('sourceText').value);$('suggestions').hidden=false;$('suggestions').textContent=Object.keys(s).length?'已找到明确字段，点击“提取明确字段到表单”可填入，发布前请核对。\n'+JSON.stringify(s,null,2):'未找到模板式明确字段。请对照原文填写航线、舱价和政策；不会猜测金额或覆盖现有算法。';return s;}
 $('applySuggestions').onclick=()=>{const s=suggest();for(const[k,v]of Object.entries(s)){if($('f-'+k))$('f-'+k).value=v;else if($('p-'+k))$('p-'+k).value=rates.includes(k)?v*100:v;}if(Object.keys(s).length){setDirty();status('已填入明确字段，请核对；计算方式保持你的选择');}};
 $('useNotes').onclick=()=>{if($('f-notes').value&&!confirm('将用提取原文替换当前政策说明，继续吗？'))return;$('f-notes').value=$('sourceText').value;setDirty();};
 async function script(url,global){if(window[global])return;await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=url;s.onload=resolve;s.onerror=()=>{s.remove();reject(Error('文档解析组件加载失败，请检查网络后重试'));};document.head.append(s);});}
 async function extract(file,buffer){const ext=file.name.split('.').pop().toLowerCase();
  if(['txt','csv','json'].includes(ext))return new TextDecoder('utf-8').decode(buffer);
  if(ext==='docx'){await script('https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js','mammoth');return (await mammoth.extractRawText({arrayBuffer:buffer})).value;}
  if(ext==='xlsx'){await script('https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js','XLSX');const book=XLSX.read(buffer,{type:'array',cellFormula:false,bookVBA:false});return book.SheetNames.map(n=>n+'\n'+XLSX.utils.sheet_to_csv(book.Sheets[n])).join('\n\n');}
  if(ext==='pdf'){const pdfjs=await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs');pdfjs.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';const pdf=await pdfjs.getDocument({data:new Uint8Array(buffer.slice(0)),isEvalSupported:false}).promise;try{if(pdf.numPages>150)throw Error('PDF超过150页，请拆分后上传');const parts=[];for(let i=1;i<=pdf.numPages;i++){const page=await pdf.getPage(i);const content=await page.getTextContent();parts.push('第'+i+'页\n'+content.items.map(x=>x.str+(x.hasEOL?'\n':' ')).join(''));}return parts.join('\n\n');}finally{await pdf.destroy();}}
  throw Error('请上传PDF、DOCX、XLSX、TXT、CSV或JSON文件');
 }
 async function loadDocument(id){try{const d=await api('document',{id});$('sourceText').value=d.extracted_text;$('sourceDetails').open=true;suggest();const btn=document.createElement('button');btn.textContent='下载原文件';btn.onclick=()=>download(d.name,Uint8Array.from(atob(d.body),c=>c.charCodeAt(0)),d.mime);$('documentInfo').replaceChildren(document.createTextNode('已关联：'+d.name+' '),btn);}catch(e){status(e.message);}}
 $('documentFile').onchange=async()=>{const file=$('documentFile').files[0];if(!file)return;if(file.size>8*1024*1024||!file.size)return status('文件不能为空，单个文件最多8MB');uploading=true;$('documentFile').disabled=true;$('documentInfo').textContent='正在提取原文并保存文件…';try{const buffer=await file.arrayBuffer();let text=await extract(file,buffer);if(text.length>500000)throw Error('文档文字过长，请拆分文件');let binary='';const bytes=new Uint8Array(buffer);for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));const d=await api('upload',{name:file.name,mime:file.type,body:btoa(binary),text});current.adminDocumentId=d.id;current.policySource=d.name;$('sourceText').value=text;$('sourceDetails').open=true;$('documentInfo').textContent='已保存：'+d.name+' · 请对照原文核对表单';suggest();setDirty();status('文件已保存，请核对并填写报价字段后发布');}catch(e){$('documentInfo').textContent='文件处理失败：'+e.message;status(e.message);}finally{uploading=false;$('documentFile').disabled=false;}};
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
 if(token)load().catch(e=>{showLogin();$('loginError').textContent=e.message;});else showLogin();
})();
