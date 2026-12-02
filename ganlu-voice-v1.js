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
 let recognition=null,listening=false,lastReply=null, speak=false,starting=false,stopRequested=false,pendingText='';
 const status=s=>{const el=$('voiceStatus');if(el)el.textContent=s;};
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
   const field=$('voiceText');field.value=content;field.focus();field.select();
   try{document.execCommand('copy');status('已复制客户报价');}catch(e){status('可在输入框中手动复制报价。');}
 }
 function reply(content,quote=null,choices=[]){
   lastReply=quote;
   if(!quote)status('请根据上方提示补充或选择报价条件');
   message('bot',content,quote?.shortText||null,choices);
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
 const FLOAT_STORE='ganlu-voice-dot-position-v1';
 const clamp=(x,min,max)=>Math.min(Math.max(x,min),Math.max(min,max));
 let touchState=null,ignoreFloatClickUntil=0;
 const viewport=()=>({width:Math.max(320,window.innerWidth||document.documentElement.clientWidth||320),height:Math.max(300,window.innerHeight||document.documentElement.clientHeight||300)});
 function floatBounds(button){
   const v=viewport(),width=button.offsetWidth||56,height=button.offsetHeight||56;
   return {v,width,height,minX:10,maxX:Math.max(10,v.width-width-10),minY:Math.min(72,Math.max(12,v.height-height-24)),maxY:Math.max(12,v.height-height-22)};
 }
 function placeFloat(button,x,y){
   const b=floatBounds(button);
   button.style.right='auto';button.style.bottom='auto';
   button.style.left=clamp(x,b.minX,b.maxX)+'px';
   button.style.top=clamp(y,b.minY,b.maxY)+'px';
 }
 function rememberFloat(button){
   const b=floatBounds(button),r=button.getBoundingClientRect();
   const side=r.left+r.width/2<b.v.width/2?'left':'right';
   const fraction=(clamp(r.top,b.minY,b.maxY)-b.minY)/Math.max(1,b.maxY-b.minY);
   try{localStorage.setItem(FLOAT_STORE,JSON.stringify({side,y:Number(fraction.toFixed(4))}));}catch(e){}
 }
 function restoreFloat(button){
   let saved=null;
   try{saved=JSON.parse(localStorage.getItem(FLOAT_STORE)||'null');}catch(e){}
   if(!saved||!['left','right'].includes(saved.side)||!Number.isFinite(saved.y))return false;
   const b=floatBounds(button),y=b.minY+clamp(saved.y,0,1)*(b.maxY-b.minY);
   placeFloat(button,saved.side==='left'?b.minX:b.maxX,y);
   return true;
 }
 function snapFloat(button){
   const b=floatBounds(button),r=button.getBoundingClientRect(),toLeft=(r.left+r.width/2)<b.v.width/2;
   placeFloat(button,toLeft?b.minX:b.maxX,r.top);
   rememberFloat(button);
 }
 function positionVoicePanel(){
   const panel=$('voicePanel'),button=$('voiceOpen');
   if(panel.hidden)return;
   const v=viewport(),r=button.getBoundingClientRect();
   const pw=panel.offsetWidth||Math.min(410,v.width-28),ph=panel.offsetHeight||Math.min(560,v.height-95);
   panel.style.right='auto';panel.style.bottom='auto';
   if(v.width<=580){
     panel.style.left=Math.max(8,(v.width-pw)/2)+'px';
   }else{
     const side=r.left+r.width/2<v.width/2?'left':'right';
     const candidate=side==='left'?r.right+13:r.left-pw-13;
     panel.style.left=clamp(candidate,12,Math.max(12,v.width-pw-12))+'px';
   }
   const above=r.top-12,below=v.height-r.bottom-12;
   let top;
   if(above>=ph+10)top=r.top-ph-10;
   else if(below>=ph+10)top=r.bottom+10;
   else top=r.top+r.height/2-ph/2;
   panel.style.top=clamp(top,12,Math.max(12,v.height-ph-12))+'px';
 }
 function bindHold(button,floating){
   let held=false,timer=null,ignoreUntil=0;
   button.addEventListener('contextmenu',e=>e.preventDefault());
   button.addEventListener('pointerdown',e=>{
     if(e.button!==0||!e.isPrimary)return;
     held=false;try{button.setPointerCapture(e.pointerId);}catch{}
     timer=setTimeout(()=>{held=true;ignoreUntil=Date.now()+1200;setOpen(true,false);startVoice(false);},280);
   });
   function release(e){
     clearTimeout(timer);
     if(held){ignoreUntil=Date.now()+900;stopVoice(e.type==='pointercancel');held=false;}
   }
   button.addEventListener('pointerup',release);button.addEventListener('pointercancel',release);
   button.addEventListener('lostpointercapture',release);
   button.addEventListener('click',e=>{if(Date.now()<ignoreUntil){e.preventDefault();return;}if(floating)setOpen($('voicePanel').hidden);else startVoice(true);});
   window.addEventListener('blur',()=>{clearTimeout(timer);if(held){held=false;stopVoice(true);}});
 }
 function stopVoice(cancel=false){
   stopRequested=true;
   if(recognition&&listening){if(cancel)recognition.abort();else recognition.stop();}
 }
 function initFloatingDot(button){
   restoreFloat(button);bindHold(button,true);
   window.addEventListener('resize',()=>{restoreFloat(button);if(!$('voicePanel').hidden)positionVoicePanel();});
 }
 function setOpen(visible,focus=true){
   const panel=$('voicePanel'),button=$('voiceOpen');
   panel.hidden=!visible;
   button.setAttribute('aria-expanded',String(visible));
   button.classList.toggle('voiceActive',visible);
   if(visible){
     positionVoicePanel();
     if(focus&&window.innerWidth>640)$('voiceText').focus();
     status('长按麦克风说话，松开转文字；也可直接输入关键词');
   }else {stopVoice(true);}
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
 function startVoice(toggle=true){
   const Engine=window.SpeechRecognition||window.webkitSpeechRecognition;
   if(!Engine){status('当前浏览器不支持语音识别，请使用 Chrome / Edge，或直接输入文字。');return;}
   if(listening||starting){if(toggle)stopVoice();return;}
   stopRequested=false;starting=true;
   try{
     recognition=new Engine();recognition.lang='zh-CN';recognition.continuous=false;recognition.interimResults=true;recognition.maxAlternatives=5;
     const hasContextHints=applyRecognitionHints(recognition);
     let finalTranscript='';
     $('voiceText').value='';
     showRecognitionOptions([]);
     recognition.onstart=()=>{starting=false;listening=true;if(stopRequested){recognition.stop();return;}$('voiceMic').classList.add('recording');$('voiceOpen').classList.add('recording');status('正在听… 松开转成文字，核对后计算报价');};
     recognition.onresult=e=>{
       const segments=[];
       let finalIndex=-1;
       for(let i=0;i<e.results.length;i++){
         const result=e.results[i],options=[];
         for(let j=0;j<result.length;j++){
           const alt=result[j];
           options.push({text:String(alt.transcript||'').trim(),confidence:alt.confidence||0});
         }
         options.sort((a,b)=>recognitionScore(b.text,b.confidence)-recognitionScore(a.text,a.confidence));
         segments.push({options,isFinal:result.isFinal});
         if(result.isFinal)finalIndex=i;
       }
       const selected=segments.map(x=>x.options[0]?.text||'');
       const words=selected.join('');
       $('voiceText').value=words;
       if(finalIndex>=0){
         finalTranscript=words;
         const segment=segments[finalIndex],prefix=selected.slice(0,finalIndex).join(''),suffix=selected.slice(finalIndex+1).join('');
         const candidates=(segment?.options||[]).map(x=>prefix+x.text+suffix).filter(Boolean);
         showRecognitionOptions(candidates);
       }
     };
     recognition.onerror=e=>{
       status(e.error==='not-allowed'?'麦克风权限被拒绝，可在浏览器地址栏允许后重试。':e.error==='no-speech'?'没有听到清晰语音，请靠近麦克风再说一次。':'识别失败（'+e.error+'），也可以直接输入文字。');
     };
     recognition.onend=()=>{
       starting=false;listening=false;$('voiceMic').classList.remove('recording');$('voiceOpen').classList.remove('recording');
       const text=finalTranscript.trim()||$('voiceText').value.trim();
       if(text){
         $('voiceText').value=text;
         status('识别完成。请核对航次、人数和房型，必要时选择候选文字或直接修改，再点击“计算报价”。');
       }else if(!$('voiceStatus').textContent.includes('失败')&&!$('voiceStatus').textContent.includes('拒绝')&&!$('voiceStatus').textContent.includes('没有听到'))status('没有识别到文字，请再试一次或直接输入。');
     };
     recognition.start();
   }catch(e){starting=false;listening=false;status('无法启动语音识别，请检查麦克风权限或改用文字输入。');}
 }
 function init(){
   const btn=$('voiceOpen'),panel=$('voicePanel');
   if(!btn||!panel)return;
   initFloatingDot(btn);
   $('voiceClose').addEventListener('click',()=>setOpen(false));
   bindHold($('voiceMic'),false);
   document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){setOpen(false);btn.focus();}});
   $('voiceSend').addEventListener('click',()=>{showRecognitionOptions([]);submit($('voiceText').value);});
   $('voiceText').addEventListener('input',()=>{showRecognitionOptions([]);});
   $('voiceText').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();submit(e.currentTarget.value);}});
   $('voiceSpeak').addEventListener('change',e=>{speak=Boolean(e.target.checked);if(!speak)window.speechSynthesis?.cancel();});
   $('voiceCopy').addEventListener('click',()=>{if(lastReply?.shortText)copyText(lastReply.shortText);else status('请先查询一次报价');});
 }
 window.GanluVoice={parseRoute:routeFromText,parseParty:partyFromText,parseCabin:cabinFromText,ask:submit};
 init();
})();