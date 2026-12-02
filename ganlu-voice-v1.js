/* 报价全能王：语音/文字自然语言报价入口。报价只来自页面现有计价引擎。 */
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const host=()=>window.ChuankeApp;
 const cnDigits={'零':0,'〇':0,'一':1,'二':2,'两':2,'俩':2,'三':3,'仨':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9};
 const cnNum=str=>{
   if(!str)return null;
   if(/^\d+$/.test(str))return Number(str);
   if(str==='十')return 10;
   if(str.includes('十')){
     const [a,b]=str.split('十');
     return (a?cnDigits[a]:1)*10+(b?cnDigits[b]:0);
   }
   return Object.hasOwn(cnDigits,str)?cnDigits[str]:null;
 };
 const numPat='(\\d{1,3}|[零〇一二两俩三仨四五六七八九十]+)';
 const findCount=(t,words)=>{
   const pattern=new RegExp(numPat+'\\s*(?:位|个|名)?\\s*(?:'+words+')');
   const m=t.match(pattern);return m?cnNum(m[1]):null;
 };
 const numberOrNull=n=>Number.isInteger(n)&&n>=0?n:null;
 const routes=()=>host()?.getData?.()||[];
 const caption=c=>window.ChuankePricing?.nameCabin?.(c)||c.name;
 const cash=n=>'¥'+Number(n).toLocaleString('zh-CN',{maximumFractionDigits:2});
 const state={routeId:null,adults:null,children:0,soloAdults:0,cabinId:'',customer:'new',stay:'double',extensionId:''};
 let recognition=null,listening=false,lastReply=null,speak=false,starting=false,stopRequested=false,pendingText='';
 let liveTranscript='',shouldAutoSend=false,recognitionEnded=false,overlayTimer=null;
 const status=s=>{const el=$('voiceStatus');if(el)el.textContent=s;};
 function ensureOverlay(){
   let overlay=$('voiceOverlay');
   if(overlay)return overlay;
   overlay=document.createElement('div');
   overlay.id='voiceOverlay';
   overlay.className='voiceOverlay';
   overlay.hidden=true;
   overlay.innerHTML='<div class="voiceGlass" role="status" aria-live="polite"><div class="voiceOverlayTop"><span class="voiceListeningDot"></span><span id="voiceOverlayStatus">准备开始</span><button type="button" id="voiceOverlayClose" aria-label="关闭语音助手">×</button></div><div id="voiceOverlayTranscript" class="voiceOverlayTranscript">按住麦克风开始说话</div><div id="voiceOverlayActions" class="voiceOverlayActions"></div><div class="voiceOverlayHint">松开麦克风，自动转文字并发送</div></div>';
   document.body.appendChild(overlay);
   $('voiceOverlayClose').addEventListener('click',hideOverlay);
   return overlay;
 }
 function hideOverlay(){
   clearTimeout(overlayTimer);
   const overlay=$('voiceOverlay');
   if(overlay)overlay.hidden=true;
   document.documentElement.classList.remove('voiceOverlayOpen');
 }
 function showOverlay(label,text,choices=[],copyValue=null){
   clearTimeout(overlayTimer);
   const overlay=ensureOverlay();
   overlay.hidden=false;
   document.documentElement.classList.add('voiceOverlayOpen');
   $('voiceOverlayStatus').textContent=label||'语音助手';
   $('voiceOverlayTranscript').textContent=text||'正在识别你的语音…';
   const actions=$('voiceOverlayActions');
   actions.replaceChildren();
   if(copyValue){
     const copy=document.createElement('button');
     copy.type='button';copy.className='voiceOverlayCopy';copy.textContent='复制客户版报价';
     copy.addEventListener('click',()=>copyText(copyValue));
     actions.appendChild(copy);
   }
   (choices||[]).forEach(item=>{
     const button=document.createElement('button');
     button.type='button';button.className='voiceOverlayChoice';button.textContent=item.label;
     button.addEventListener('click',()=>submit(item.query,item.selection||{}));
     actions.appendChild(button);
   });
   return overlay;
 }
 function scheduleOverlayHide(delay){
   clearTimeout(overlayTimer);
   overlayTimer=setTimeout(()=>hideOverlay(),delay);
 }
 function keywordMatches(t,pool){
   const groups=[['南极','南级','南及'],['北极','北级'],['南美','南美洲'],['七国','7国'],['加拉帕戈斯','加帕','加拉帕'],['南乔治亚','南乔'],['海神','seaventure'],['银海','silversea'],['庞洛','ponant'],['阿特拉斯','atlas','环球领航'],['冰岛'],['法罗'],['大溪地'],['春节'],['亚马逊'],['英国','大不列颠']];
   const compact=t.toLowerCase().replace(/\s/g,'');
   const terms=groups.filter(g=>g.some(k=>compact.includes(k)));
   let matches=pool.filter(r=>{const name=JSON.stringify([r.name,r.ship,r.title]).toLowerCase();return terms.every(g=>g.some(k=>name.includes(k)));});
   if(!terms.length){
     matches=pool.filter(r=>{const name=String(r.name).replace(/\s/g,'');return name.length>2&&compact.includes(name.toLowerCase());});
     if(!matches.length){
       const tokens=compact.replace(/(?:多少钱|报价|报名|新客|老客|成人|儿童|海景|阳台|套房|舷窗|[零一二两三四五六七八九十\d]+[人位层楼])/g,' ').split(/[\s，。,.？?]+/).filter(x=>x.length>=3);
       matches=pool.filter(r=>tokens.some(k=>String(r.name).toLowerCase().includes(k)));
     }
   }
   return {specified:terms.length>0||matches.length>0,matches};
 }
 function routeFromText(raw){
   const t=raw.normalize('NFKC').replace(/\s+/g,' ').replace(/海景放|海景坊/g,'海景房').replace(/老克/g,'老客');
   let date=null,year=null;
   let m=t.match(/(20\d{2})[年.\-/](\d{1,2})[月.\-/](\d{1,2})/);
   if(m){year=Number(m[1]);date=String(m[2]).padStart(2,'0')+String(m[3]).padStart(2,'0');}
   if(!date){
     m=t.match(/(\d{1,2})月(\d{1,2})[日号]?/);
     if(m)date=String(m[1]).padStart(2,'0')+String(m[2]).padStart(2,'0');
   }
   if(!date){
     m=t.match(/([一二三四五六七八九十]+)月([一二三四五六七八九十]+)[日号]?/);
     if(m){const mo=cnNum(m[1]),day=cnNum(m[2]);if(mo>=1&&mo<=12&&day>=1&&day<=31)date=String(mo).padStart(2,'0')+String(day).padStart(2,'0');}
   }
   if(!date){
     const spokenDigits={'零':'0','〇':'0','一':'1','二':'2','两':'2','三':'3','四':'4','五':'5','六':'6','七':'7','八':'8','九':'9'};
     m=t.match(/([零〇一二两三四五六七八九]{4})/);
     if(m){
       const digits=[...m[1]].map(x=>spokenDigits[x]).join('');
       const month=Number(digits.slice(0,2)),day=Number(digits.slice(2));
       if(month>=1&&month<=12&&day>=1&&day<=31)date=digits;
     }
   }
   if(!date){
     m=t.match(/(?:^|[^\d])(0[1-9]|1[0-2])([0-3]\d)(?!\d)/);
     if(m)date=m[1]+m[2];
   }
   if(date){
     const matches=routes().filter(r=>r.date.slice(5).replace('-','')===date&&(!year||Number(r.date.slice(0,4))===year));
     if(matches.length===1)return {route:matches[0],specified:true};
     if(matches.length>1){
       const keyword=keywordMatches(t,matches);
       const narrowed=keyword.specified?keyword.matches:matches;
       if(narrowed.length===1)return {route:narrowed[0],specified:true};
       return {ambiguous:narrowed.length?narrowed:matches,specified:true};
     }
     return {missing:date,specified:true};
   }
   if(/加南美|[+＋]南美|南美延长|延长线|只要南极/.test(t)&&state.routeId&&window.ChuankeSouthAmerica?.options?.[state.routeId])return {route:routes().find(r=>r.id===state.routeId),specified:false};
   const found=keywordMatches(t,routes());
   if(found.matches.length===1)return {route:found.matches[0],specified:true};
   if(found.matches.length>1)return {ambiguous:found.matches,specified:true};
   if(found.specified)return {missing:'这些关键词',specified:true};
   return {route:routes().find(r=>r.id===state.routeId)||null,specified:false};
 }
 function partyFromText(text){
   let t=text.replace(/\s+/g,'').replace(/(?:二|两|三|四|2|3|4)人(?:海景|间|舱|房)/g,'房型');
   const matchedRoute=routeFromText(text);
   if(matchedRoute.route&&matchedRoute.specified){
     const date=String(matchedRoute.route.date||''),mmdd=date.slice(5).replace('-','');
     const digitMap={'0':'零','1':'一','2':'二','3':'三','4':'四','5':'五','6':'六','7':'七','8':'八','9':'九'};
     const spoken=[...mmdd].map(x=>digitMap[x]||x).join('');
     const cnNumber=n=>{
       const d=['零','一','二','三','四','五','六','七','八','九'];
       if(n<=9)return d[n];
       if(n===10)return '十';
       if(n<20)return '十'+d[n%10];
       if(n%10===0)return d[Math.floor(n/10)]+'十';
       return d[Math.floor(n/10)]+'十'+d[n%10];
     };
     const month=Number(date.slice(5,7)),day=Number(date.slice(8,10));
     [mmdd,spoken,date.slice(0,4),date,month+'月'+day,cnNumber(month)+'月'+cnNumber(day)].filter(Boolean).forEach(token=>{t=t.split(token).join('');});
   }
   let adults=null,children=null,total=null,solo=null;
   const pair=t.match(new RegExp(numPat+'\\s*(?:位|个)?\\s*(?:大|成人|大人)\\s*'+numPat+'\\s*(?:位|个)?\\s*(?:小|儿童|小孩|孩子)'));
   if(pair){adults=cnNum(pair[1]);children=cnNum(pair[2]);}
   if(adults===null)adults=findCount(t,'(?:成人|大人|成年人|大客人)');
   if(children===null)children=findCount(t,'(?:儿童|未成年(?:人)?|小孩|孩子|小朋友|宝宝)');
   const shortAdults=t.match(new RegExp(numPat+'\\s*大(?:\\s|$|'+numPat+')'));
   if(adults===null&&shortAdults)adults=cnNum(shortAdults[1]);
   const shortChildren=t.match(new RegExp(numPat+'\\s*小(?:\\s|$|，|。)'));
   if(children===null&&shortChildren)children=cnNum(shortChildren[1]);
   total=findCount(t,'(?:位(?:旅客|客人)?|人(?:同行|出行|报名)?|客人|游客|旅客)');
   if(total===null){
     const m=t.match(new RegExp(numPat+'\\s*(?:位|个|名)?\\s*人(?:去|报名|参加|一起)?'));
     if(m)total=cnNum(m[1]);
   }
   if(adults===null&&/一对夫妻/.test(t)){
     adults=2;
     const afterCouple=t.split('一对夫妻')[1]||'';
     const extra=afterCouple.match(new RegExp(numPat+'\\s*(?:位|个|名)?\\s*(?:男生|女生|男人|女人|朋友|同事|客人|成人)(?:同行|单住|独住)?'));
     if(extra&&children===null)adults+=cnNum(extra[1])||0;
   }
   if(total===null&&adults===null){
     const man=findCount(t,'(?:男(?:性|生|的|人|士)?)');
     const woman=findCount(t,'(?:女(?:性|生|的|人|士)?)');
     if(man!==null||woman!==null)adults=(man||0)+(woman||0);
   }
   if(total!==null){
     if(children!==null&&adults===null)adults=total-children;
     else if(adults===null)adults=total;
     else if(children===null&&total>=adults)children=total-adults;
   }
   if(adults!==null&&children===null)children=0;
   if(/(?:一个|1个|一人|1人)(?:朋友|客人|成人|男生|女生)?(?:要|想)?(?:独住|单住|住单间|一个人一间)/.test(t)||/一位(?:朋友|客人|成人)?(?:单独住|独住)/.test(t))solo=1;
   if(/(?:一对夫妻|两个人一间).*(?:另一|还有|另外).*(?:独住|单住|单间)/.test(t))solo=1;
   const soloMatch=t.match(new RegExp(numPat+'\\s*(?:位|个|名)?\\s*(?:成人|人|客人)?\\s*(?:独住|单住|住单间)'));
   if(soloMatch)solo=cnNum(soloMatch[1]);
   if(/(?:全部|所有|每人)(?:都)?(?:单住|独住|住单间)/.test(t)&&adults!==null)solo=adults;
   return {adults:numberOrNull(adults),children:numberOrNull(children),soloAdults:numberOrNull(solo),specified:adults!==null||children!==null||total!==null};
 }
 function floorFromText(t){
   const m=t.match(/(?:第)?([345678]|[三四五六七八])\s*(?:层|楼)/);
   return m?cnNum(m[1]):null;
 }
 function cabinFromText(r,t){
   const choose=[...r.cabins||[]];
   if(/不选房型|自动推荐|最便宜|最低价|随便什么房型/.test(t))return {selected:'',specified:true};
   const floor=floorFromText(t),kind=/三人|三床|三人间/.test(t)?'triple':/舷窗/.test(t)?'porthole':/法式阳台/.test(t)?'french':/豪华阳台/.test(t)?'deluxeBalcony':/阳台/.test(t)?'balcony':/海景/.test(t)?'ocean':/套房/.test(t)?'suite':null;
   if(floor===null&&kind===null)return {specified:false};
   let found=choose.filter(c=>{
     if(floor!==null&&!(c.deck===floor||caption(c).includes(floor+'层')||c.name?.includes(floor+'层')))return false;
     if(kind==='triple')return /三人|家庭/.test(c.name)||c.id==='4t';
     if(kind==='porthole')return /舷窗/.test(c.name);
     if(kind==='french')return /法式阳台/.test(c.name);
     if(kind==='deluxeBalcony')return /豪华阳台/.test(c.name);
     if(kind==='balcony')return /阳台/.test(c.name);
     if(kind==='ocean')return /海景/.test(c.name)&&!/三人|家庭/.test(c.name);
     if(kind==='suite')return /套房/.test(c.name);
     return true;
   });
   if(!found.length)return {notFound:true,floor,kind,specified:true};
   const available=found.filter(c=>{const stock=window.GanluInventory?.getCabinRemaining?.(r.id,c.id);return !c.soldOut&&!c.waitlist&&Number.isFinite(c.price)&&(stock==null||stock>0);});
   if(available.length===1)return {selected:available[0].id,specified:true};
   if(available.length>1)return {ambiguous:available.slice(0,6),floor,kind,specified:true};
   return {unavailable:found,specified:true};
 }
 function message(type,content,copyValue=null,suggestions=[]){
   const node=document.createElement('div');node.className='voiceBubble '+(type==='user'?'fromUser':'fromBot');
   const textNode=document.createElement('div');textNode.className='voiceBubbleText';textNode.textContent=content;node.appendChild(textNode);
   if(copyValue){
     const actions=document.createElement('div');actions.className='voiceBubbleActions';
     const copy=document.createElement('button');copy.type='button';copy.textContent='复制客户版报价';copy.addEventListener('click',()=>copyText(copyValue));
     actions.appendChild(copy);node.appendChild(actions);
   }
   if(suggestions.length){
     const actions=document.createElement('div');actions.className='voiceBubbleChoices';
     suggestions.forEach(item=>{
       const b=document.createElement('button');b.type='button';b.textContent=item.label;
       b.addEventListener('click',()=>submit(item.query,item.selection||{}));actions.appendChild(b);
     });
     node.appendChild(actions);
   }
   $('voiceMessages').appendChild(node);$('voiceMessages').scrollTop=$('voiceMessages').scrollHeight;
   return node;
 }
 async function copyText(content){
   try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(content);status('已复制客户报价');return;}}
   catch(e){}
   const field=document.createElement('textarea');
   field.value=content;field.setAttribute('readonly','');
   field.style.cssText='position:fixed;left:-9999px;top:0;opacity:0;';
   document.body.appendChild(field);field.select();
   try{document.execCommand('copy');status('已复制客户报价');}catch(e){status('复制失败，请使用浏览器复制功能。');}
   field.remove();
 }
 function reply(content,quote=null,choices=[]){
   lastReply=quote;
   if(!quote)status('请根据上方提示补充或选择报价条件');
   message('bot',content,quote?.shortText||null,choices);
   showOverlay(quote?'报价已核算':'语音助手',content,choices,quote?.shortText||null);
   if(choices.length===0)scheduleOverlayHide(quote?6500:4800);
   if(speak&&window.speechSynthesis){
     const text=content.slice(0,210).replace(/[【】·¥]/g,' ');
     window.speechSynthesis.cancel();
     const u=new SpeechSynthesisUtterance(text);u.lang='zh-CN';u.rate=1;window.speechSynthesis.speak(u);
   }
 }
 function submit(raw,selection={}){
   let text=String(raw||'').trim();if(!text)return;
   if(pendingText&&!selection.routeId)text=pendingText+' '+text;
   pendingText='';
   $('voiceText').value='';
   message('user',text);
   showOverlay('已识别 · 正在核算', '你说：'+text);
   status('正在匹配航次、人数和房型…');
   if(/帮助|怎么用|怎么问|示例/.test(text)){reply('你可以说：“三个成人报名1204，四层海景房多少钱？有什么优惠？”\n也可以继续说“换成五层海景房”或“两大一小”。');return;}
   const routeCheck=selection.routeId?{route:routes().find(r=>r.id===selection.routeId),specified:true}:routeFromText(text);
   if(routeCheck.missing){reply('没有找到 '+routeCheck.missing+' 的航次，请核对出发日期。');return;}
   if(routeCheck.ambiguous){
     pendingText=text;
     reply('找到多个相关航次，请选一个（人数和房型会保留）：',null,routeCheck.ambiguous.map(r=>({label:r.date+' · '+r.name+(r.soldOut?' · 已售罄':''),query:text,selection:{routeId:r.id}})));
     return;
   }
   const r=routeCheck.route;
   if(!r){reply('请先告诉我航次，例如“1204南极”或“2027年1月18日”。');return;}
   if(state.routeId!==r.id){state.cabinId='';state.soloAdults=0;state.stay='double';state.extensionId='';}
   if(r.soldOut||r.departed){reply('该航次已售罄或已出发，请选择其他航次。');return;}
   state.routeId=r.id;
   const customer=/老客|老客户|复购|老会员/.test(text)?'old':/新客|新客户|首次报名/.test(text)?'new':state.customer;
   state.customer=customer;
   const party=partyFromText(text);
   if(party.specified){
     if(party.adults!==null)state.adults=party.adults;
     if(party.children!==null)state.children=party.children;
     if(party.soloAdults!==null)state.soloAdults=party.soloAdults;
     else if(/拼住|双人入住|两人一间/.test(text))state.soloAdults=0;
   }else if(party.soloAdults!==null)state.soloAdults=party.soloAdults;
   if(state.adults===null){reply('收到航次：'+r.date+' '+r.name+'。\n请问几位成人、几位儿童？');return;}
   const cabin=selection.cabinId?{selected:selection.cabinId,specified:true}:cabinFromText(r,text);
   if(cabin.notFound){reply('这条航次没有找到对应楼层或房型，请重新描述房型，或者说“自动推荐”。');return;}
   if(cabin.unavailable){reply('所说的房型当前是售罄、候补或价格待确认状态。请换一个房型。');return;}
   if(cabin.ambiguous){
     reply('你说的“'+(cabin.floor??'当前')+'层”有多个房型，价格不同，请选择具体房型：',null,cabin.ambiguous.map(c=>({label:caption(c)+' '+cash(c.price)+'/人',query:text,selection:{routeId:r.id,cabinId:c.id}})));
     return;
   }
   if(cabin.specified)state.cabinId=cabin.selected;
   if(/单人入住|单住|独住|单间/.test(text))state.stay='single';
   if(/拼住|双人入住|两人一间/.test(text))state.stay='double';
   if(/三人入住|三人一间/.test(text))state.stay='triple';
   if(state.soloAdults>0&&state.soloAdults<state.adults){reply('这组客人包含部分单住，请在报价工作台分房计算，避免漏算单房差。');return;}
   const extensions=window.ChuankeSouthAmerica?.options?.[r.id]||[];
   const wantsExtension=/加南美|[+＋]南美|南美延长|南美[一二两三四五六七八九十\d]+国|延长线/.test(text);
   if(/不加南美|不要南美|取消南美|只要南极/.test(text))state.extensionId='';
   else if(selection.extensionId)state.extensionId=selection.extensionId;
   else if(wantsExtension){
     const number=text.match(/南美([一二两三四五六七八九十\d]+)国/),plan=text.match(/(?:南美|延长线).*?方案\s*([ABCabc])/);
     const count=number?cnNum(number[1]):null;
     const found=extensions.filter(x=>(!plan||x.id===plan[1].toUpperCase())&&(!count||x.countries.split('、').length===count));
     if(found.length===1)state.extensionId=found[0].id;
     else if(found.length>1){reply('请选择南美延长线，人数和舱型已保留：',null,found.map(x=>({label:'方案'+x.id+' · '+x.countries,query:text,selection:{routeId:r.id,extensionId:x.id,cabinId:state.cabinId}})));return;}
     else {reply('没有匹配的南美延长线，请在报价工作台选择可用方案。');return;}
   }
   const q=host()?.voiceQuote?.({routeId:r.id,adults:state.adults,children:state.children,soloAdults:state.soloAdults,cabinId:state.cabinId,customer:state.customer,stay:state.stay,extensionId:state.extensionId});
   if(!q){reply('报价组件尚未加载完成，请刷新网页后再试。');return;}
   if(!q.ok){reply(q.reason+'\n你可以修改人数、改选房型，或说“自动推荐”。');return;}
   reply(q.overview,q);
   window.dispatchEvent(new CustomEvent('ganlu:voice-quote-success',{detail:{...q,customer:state.customer,cabinId:state.cabinId}}));
   status('报价已按现有航次价格及政策核算');
 }
 function stopVoice(cancel=false){
   if(cancel){
     shouldAutoSend=false;stopRequested=true;
     try{recognition?.abort();}catch(e){}
     hideOverlay();
     return;
   }
   shouldAutoSend=true;stopRequested=true;
   if(recognition&&!recognitionEnded){
     try{recognition.stop();}catch(e){finalizeVoice();}
   }else if(recognition&&recognitionEnded)finalizeVoice();
 }
 function finalizeVoice(){
   const text=(liveTranscript||$('voiceText')?.value||'').trim();
   shouldAutoSend=false;recognitionEnded=true;starting=false;listening=false;
   $('voiceOpen')?.classList.remove('recording');
   if(text){
     $('voiceText').value=text;
     status('语音已转文字，正在自动发送…');
     showOverlay('识别完成 · 正在发送',text);
     submit(text);
   }else{
     status('没有识别到清晰语音，请再按住麦克风说一次。');
     showOverlay('没有听清','没有识别到清晰语音，请再按住麦克风说一次。');
     scheduleOverlayHide(3600);
   }
 }
 function recognitionHints(){
   const hints=new Map();
   const add=(phrase,boost=3)=>{
     const value=String(phrase||'').trim();
     if(value.length>1&&value.length<45)hints.set(value,Math.max(hints.get(value)||0,boost));
   };
   ['南极','南美','北极','加拉帕戈斯','加帕','海神号','庞洛','舷窗','海景房','阳台房','三人海景房','套房','单房差','免单间差','单人入住','免费升舱','飞船游南极','奇遇王企鹅','天涯双城记','南乔治亚','德雷克','成人','儿童','新客户','老客户','新客','老客','两人一间','夫妻同住','一人独住'].forEach(x=>add(x,3.6));
   routes().forEach(r=>{
     add(r.name,4.2);
     const date=String(r.date||'');
     if(date.length>=10){
       const month=Number(date.slice(5,7)),day=Number(date.slice(8,10));
       const mm=String(month).padStart(2,'0'),dd=String(day).padStart(2,'0');
       add(mm+dd,4.5);add(month+'月'+day+'日',4.5);add(month+'月'+day+'号',4.2);
       add(mm+'月'+dd+'日',3.8);
     }
     (r.cabins||[]).forEach(c=>{add(c.name,4.2);add(c.id,2.4);});
   });
   return [...hints].map(([phrase,boost])=>({phrase,boost})).slice(0,180);
 }
 function applyRecognitionHints(engine){
   const Phrase=window.SpeechRecognitionPhrase;
   if(!Phrase||!('phrases' in engine))return false;
   try{
     engine.phrases=recognitionHints().map(x=>new Phrase(x.phrase,Math.min(6,x.boost)));
     return true;
   }catch(e){return false;}
 }
 function recognitionScore(text,confidence){
   const t=String(text||'').replace(/\s+/g,'').toLowerCase();
   let score=(Number(confidence)||0)*2;
   const vocabulary=['南极','南美','北极','加拉帕戈斯','加帕','海神号','庞洛','舷窗','海景','阳台','套房','单房差','单人入住','免费升舱','儿童','成人','新客户','老客户','新客','老客','飞船游南极','奇遇王企鹅','天涯双城记','南乔治亚','德雷克'];
   vocabulary.forEach(word=>{if(t.includes(word.toLowerCase()))score+=0.32;});
   routes().forEach(r=>{
     const compactDate=String(r.date||'').slice(5).replace('-','');
     const chineseDate=String(Number(String(r.date||'').slice(5,7)))+'月'+String(Number(String(r.date||'').slice(8,10)))+'日';
     if(compactDate&&t.includes(compactDate))score+=1.7;
     if(t.includes(chineseDate))score+=1.7;
     const name=String(r.name||'').replace(/\s+/g,'').toLowerCase();
     if(name.length>2&&t.includes(name))score+=2;
     (r.cabins||[]).forEach(c=>{
       const name2=String(c.name||'').replace(/\s+/g,'').toLowerCase();
       if(name2.length>2&&t.includes(name2))score+=1.3;
     });
   });
   if(/(0?[1-9]|1[0-2])月([0-3]?\d)日?/.test(t)||/\b(0[1-9]|1[0-2])([0-3]\d)\b/.test(t))score+=0.35;
   if(/成人|大人|儿童|小孩|人|位/.test(t))score+=0.25;
   return score;
 }
 function showRecognitionOptions(options){
   const wrap=$('voiceAlternatives');
   if(!wrap)return;
   wrap.innerHTML='';
   const unique=[...new Set((options||[]).map(x=>String(x||'').trim()).filter(Boolean))].slice(0,5);
   if(unique.length<2){wrap.hidden=true;return;}
   wrap.hidden=false;
   const label=document.createElement('div');label.className='voiceAltLabel';label.textContent='识别候选 · 点选可替换文字';wrap.appendChild(label);
   unique.forEach((text,i)=>{
     const b=document.createElement('button');b.type='button';b.className='voiceAltChoice';
     b.textContent=(i===0?'推荐：':'候选：')+text;
     b.addEventListener('click',()=>{
       $('voiceText').value=text;
       [...wrap.querySelectorAll('button')].forEach(x=>x.classList.remove('selected'));
       b.classList.add('selected');
       status('已替换为所选识别文字，请核对后点击发送');
     });
     wrap.appendChild(b);
   });
 }
 function startVoice(){
   const Engine=window.SpeechRecognition||window.webkitSpeechRecognition;
   if(!Engine){
     recognition=null;liveTranscript='';recognitionEnded=true;shouldAutoSend=false;
     status('当前浏览器不支持语音识别，请使用支持语音识别的浏览器。');
     showOverlay('暂不支持语音识别','当前浏览器不支持语音识别，请使用最新版 Chrome 或 Edge。');
     scheduleOverlayHide(5000);
     return;
   }
   if(listening||starting)return;
   stopRequested=false;shouldAutoSend=false;recognitionEnded=false;liveTranscript='';
   starting=true;
   $('voiceText').value='';
   showOverlay('正在聆听 · 松开自动发送','正在识别你的语音…');
   try{
     recognition=new Engine();
     recognition.lang='zh-CN';recognition.continuous=false;recognition.interimResults=true;recognition.maxAlternatives=5;
     applyRecognitionHints(recognition);
     recognition.onstart=()=>{
       starting=false;listening=true;
       $('voiceOpen')?.classList.add('recording');
       if(stopRequested){try{recognition.stop();}catch(e){}}
       else showOverlay('正在聆听 · 松开自动发送',liveTranscript||'正在识别你的语音…');
     };
     recognition.onresult=e=>{
       const segments=[];
       for(let i=0;i<e.results.length;i++){
         const result=e.results[i],options=[];
         for(let j=0;j<result.length;j++){
           const alt=result[j];
           options.push({text:String(alt.transcript||'').trim(),confidence:alt.confidence||0});
         }
         options.sort((a,b)=>recognitionScore(b.text,b.confidence)-recognitionScore(a.text,a.confidence));
         segments.push(options[0]?.text||'');
       }
       liveTranscript=segments.join('').trim();
       $('voiceText').value=liveTranscript;
       showOverlay('正在聆听 · 松开自动发送',liveTranscript||'正在识别你的语音…');
     };
     recognition.onerror=e=>{
       const msg=e.error==='not-allowed'?'麦克风权限被拒绝，请在浏览器设置中允许使用麦克风。':e.error==='no-speech'?'没有听到清晰语音，请靠近麦克风再说一次。':'语音识别失败（'+e.error+'），请稍后重试。';
       shouldAutoSend=false;recognitionEnded=true;starting=false;listening=false;
       $('voiceOpen')?.classList.remove('recording');
       status(msg);showOverlay('语音识别未完成',msg);scheduleOverlayHide(4200);
     };
     recognition.onend=()=>{
       starting=false;listening=false;recognitionEnded=true;
       $('voiceOpen')?.classList.remove('recording');
       if(shouldAutoSend)finalizeVoice();
       else if(liveTranscript)showOverlay('已识别 · 松开麦克风发送',liveTranscript);
     };
     recognition.start();
   }catch(e){
     starting=false;listening=false;recognitionEnded=true;shouldAutoSend=false;
     $('voiceOpen')?.classList.remove('recording');
     const msg='无法启动语音识别，请检查麦克风权限。';
     status(msg);showOverlay('麦克风启动失败',msg);scheduleOverlayHide(4200);
   }
 }
 function init(){
   const btn=$('voiceOpen'),panel=$('voicePanel');
   if(!btn||!panel)return;
   const style=document.createElement('style');
   style.id='ganlu-mobile-voice-style';
   style.textContent='#voicePanel{display:none!important}#voiceOpen{display:none!important;position:fixed!important;right:18px!important;left:auto!important;top:auto!important;bottom:calc(92px + env(safe-area-inset-bottom))!important;width:60px!important;height:60px!important;z-index:10002!important;touch-action:none!important;user-select:none!important;-webkit-user-select:none!important;box-shadow:0 10px 28px rgba(45,31,22,.25)!important}#voiceOpen.recording{transform:scale(1.1);box-shadow:0 0 0 10px rgba(185,73,54,.18),0 10px 28px rgba(45,31,22,.25)!important;animation:ganluVoicePulse 1s ease-in-out infinite alternate}.voiceOverlay{position:fixed;inset:0;z-index:10001;display:grid;place-items:center;padding:24px 18px;background:rgba(28,31,39,.18);backdrop-filter:blur(12px) saturate(1.2);-webkit-backdrop-filter:blur(12px) saturate(1.2);pointer-events:none}.voiceOverlay[hidden]{display:none!important}.voiceGlass{position:relative;width:min(460px,92vw);max-height:min(76vh,680px);overflow:auto;padding:22px 20px 18px;border:1px solid rgba(255,255,255,.58);border-radius:25px;background:rgba(255,252,246,.92);box-shadow:0 24px 80px rgba(22,27,35,.2);color:#4a3a30;pointer-events:auto;text-align:center}.voiceOverlayTop{display:flex;align-items:center;justify-content:center;gap:9px;color:#806b57;font-size:13px;font-weight:700}.voiceListeningDot{width:9px;height:9px;border-radius:50%;background:#b85d4b;box-shadow:0 0 0 5px rgba(184,93,75,.12)}.voiceOverlayTop button{position:absolute;right:14px;top:14px;margin-left:0;width:30px;height:30px;border:0;border-radius:50%;background:#eee5d9;color:#765f4b;font-size:22px;line-height:1}.voiceOverlayTranscript{margin:24px 0 18px;white-space:pre-wrap;overflow-wrap:anywhere;font-size:clamp(18px,5vw,24px);font-weight:700;line-height:1.65;color:#46382f}.voiceOverlayActions{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}.voiceOverlayActions button{max-width:100%;border:1px solid #d8c5aa;border-radius:12px;background:#fffaf1;color:#72563f;padding:9px 13px;font-size:13px;font-weight:700}.voiceOverlayActions .voiceOverlayCopy{background:#765943;color:#fff8ee;border-color:#765943}.voiceOverlayHint{margin-top:18px;color:#9a8875;font-size:11px}.voiceOverlayOpen{overflow:hidden!important}@keyframes ganluVoicePulse{from{box-shadow:0 0 0 5px rgba(185,73,54,.12),0 10px 28px rgba(45,31,22,.25)}to{box-shadow:0 0 0 13px rgba(185,73,54,.03),0 10px 28px rgba(45,31,22,.25)}}@media(max-width:767px){#voiceOpen{display:grid!important}}@media(min-width:768px){#voiceOpen{display:none!important}.voiceOverlay{display:none!important}}';
   document.head.appendChild(style);
   panel.hidden=true;panel.setAttribute('aria-hidden','true');
   const mobile=window.matchMedia('(max-width: 767px)');
   function applyDeviceMode(){
     if(mobile.matches){btn.style.display='grid';btn.title='按住说话 · 松开自动发送';btn.setAttribute('aria-label','按住说话，松开自动发送');}
     else{btn.style.display='none';stopVoice(true);panel.hidden=true;hideOverlay();}
   }
   let pressed=false,ignoreClickUntil=0;
   function release(cancel){
     if(!pressed)return;
     pressed=false;
     btn.classList.remove('recording');
     stopVoice(Boolean(cancel));
   }
   btn.addEventListener('contextmenu',e=>e.preventDefault());
   btn.addEventListener('dragstart',e=>e.preventDefault());
   btn.addEventListener('pointerdown',e=>{
     if(!mobile.matches||!e.isPrimary||e.button!==0)return;
     e.preventDefault();
     pressed=true;ignoreClickUntil=Date.now()+1100;
     try{btn.setPointerCapture(e.pointerId);}catch(e){}
     startVoice();
   });
   btn.addEventListener('pointerup',e=>{e.preventDefault();release(false);});
   btn.addEventListener('pointercancel',()=>release(true));
   btn.addEventListener('lostpointercapture',()=>release(true));
   btn.addEventListener('click',e=>{
     if(Date.now()<ignoreClickUntil){e.preventDefault();e.stopImmediatePropagation();}
   });
   window.addEventListener('blur',()=>release(true));
   document.addEventListener('visibilitychange',()=>{if(document.hidden)release(true);});
   mobile.addEventListener?.('change',applyDeviceMode);
   applyDeviceMode();
 }

 window.GanluVoice={parseRoute:routeFromText,parseParty:partyFromText,parseCabin:cabinFromText,ask:submit};
 init();
})();