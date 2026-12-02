(function(){
'use strict';
const $=id=>document.getElementById(id);
const money=n=>'¥'+Number(n||0).toLocaleString('zh-CN',{maximumFractionDigits:2});
const fmtCN=ymd=>String(ymd||'').replace(/^(\d{4})-(\d{2})-(\d{2})$/,'$1年$2月$3日');
const messages=[
 '早安，冒险家！今天愿订单顺利、报价准确、沟通从容。',
 '闯关辛苦啦！先完成最重要的一件事，再给自己一点休息时间。',
 '今日提示：多说一句“辛苦了”，团队协作值就会增加。',
 '天凉记得添衣，忙碌也要按时吃饭。今日宜互相搭把手。',
 '今日不求事事尽善，愿所有认真做事的玩家都能顺顺利利。',
 '有难题先商量，有好消息记得分享。今日宜结伴前行。',
 '今日关卡提示：工作有轻重缓急，健康和好心情一样重要。',
 '愿今日阳光进窗，消息传来皆是好消息。',
 '今日宜送福、宜点赞、宜夸夸认真努力的同事。',
 '今日能量：客户的问题都能得到清楚的回答，同事的问题都有人相帮。',
 '一切从容，自有章法。愿今日每一份努力都有回响。',
 '愿大家工作顺手，生活有趣，午饭有肉，奶茶少冰。',
 '昨日的事已经翻篇，今天从一杯热茶和一个好心情开始。',
 '留言板里收集灵感，销售报价看政策；工作归工作，快乐也要有。',
 '每一关都有终点，愿今日的小确幸准时抵达。',
 '又是崭新的一天，愿每位玩家都能顺利通关。'
];
function bjToday(){
 const data=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
 const parts={};data.forEach(v=>parts[v.type]=v.value);
 return parts.year+'-'+parts.month+'-'+parts.day;
}
let renderedDay='';
function drawDaily(){
 const day=bjToday();
 if(renderedDay===day)return;
 renderedDay=day;
 const seed=day.split('-').join('').split('').reduce((a,c)=>a*13+Number(c),7);
 const message=messages[seed%messages.length];
 $('edictDailyDate').textContent=fmtCN(day)+' · 北京时间';
 $('edictDailyContent').textContent='🎮 今日关卡提示：'+message;
}
function fillTextWrap(ctx,content,x,y,maxWidth,lineHeight,maxLines=99){
 let line='',count=0;
 for(const char of Array.from(String(content||''))){
   if(ctx.measureText(line+char).width>maxWidth&&line){
     ctx.fillText(line,x,y);y+=lineHeight;count++;line=char;
     if(count>=maxLines-1)break;
   }else line+=char;
 }
 if(line){ctx.fillText(line,x,y);y+=lineHeight;}
 return y;
}
function getQuote(){
 const app=window.ChuankeApp;
 if(!app||typeof app.getResult!=='function')return null;
 const quote=app.getResult();
 if(quote?.southAmericaBreakdown&&Number.isFinite(quote.southAmericaBreakdown.combinedOffer)&&Math.abs(Number(quote.offer)-Number(quote.southAmericaBreakdown.combinedOffer))>0.01)return null;
 return quote?.status==='ready'&&Number.isFinite(quote.offer)?quote:null;
}
function drawQuoteBreakdown(ctx,q,y){
 const d=q.southAmericaBreakdown;
 if(d){
   const line=t=>{y=fillTextWrap(ctx,t,127,y,840,51,4)+5;};
   line('组合未优惠原价合计：'+money(q.standard));
   line('南极适用政策：'+(d.antarcticPolicyName||'待确认'));
   (Array.isArray(d.antarcticPolicySteps)?d.antarcticPolicySteps:[]).forEach(detail=>line('南极优惠明细：'+detail));
   line('南极原价：'+(Number.isFinite(d.antarcticOriginalTotal)?money(d.antarcticOriginalTotal):'待确认'));
   if(Number.isFinite(d.antarcticDiscount)&&d.antarcticDiscount>0)line('南极优惠：减免'+money(d.antarcticDiscount));
   else if(Number.isFinite(d.antarcticDiscount)&&d.antarcticDiscount<0)line('南极额外费用/调整：增加'+money(-d.antarcticDiscount));
   else line('南极优惠：无额外减免');
   line('南极优惠价：'+money(d.antarcticOffer));
   line('南美延长线原价：'+money(d.extensionOriginalTotal));
   line('南美优惠（95折）：减免'+money(d.extensionDiscount));
   line('南美延长线折后价：'+money(d.extensionOffer));
   line('组合计算：南极优惠价 + 南美延长线折后价');
   line(money(d.antarcticOffer)+' + '+money(d.extensionOffer)+' = '+money(d.combinedOffer));
   return y+5;
 }
 const details=Array.isArray(q.steps)?q.steps.filter(item=>!/^本次报价合计：|^智能最优方案总价：/.test(String(item))):[];
 if(details.length){
   y=fillTextWrap(ctx,'报价计算明细：',127,y,840,51,2)+6;
   details.forEach(detail=>{y=fillTextWrap(ctx,String(detail),127,y,840,51,6)+4;});
   return y+5;
 }
 return fillTextWrap(ctx,'未打折舱位原价合计：'+money(q.standard),127,y,840,51,2)+10;
}
function drawSeal(ctx,x,y){
 ctx.save();ctx.translate(x,y);
 ctx.fillStyle='#f6c945';ctx.fillRect(-66,-54,132,108);
 ctx.strokeStyle='#20364a';ctx.lineWidth=8;ctx.strokeRect(-66,-54,132,108);
 ctx.fillStyle='#fff2a8';ctx.fillRect(-54,-42,108,84);
 ctx.strokeStyle='#c78a24';ctx.lineWidth=4;ctx.strokeRect(-54,-42,108,84);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#20364a';
 ctx.font='bold 28px "Courier New",monospace';ctx.fillText('CLEAR!',0,1);ctx.restore();
}
let canvas,quoted;
function drawPixelBlock(ctx,x,y,size){
 ctx.fillStyle='#f6c945';ctx.fillRect(x,y,size,size);ctx.fillStyle='#ffeb8a';ctx.fillRect(x+6,y+6,size-12,size-12);ctx.strokeStyle='#8b5b25';ctx.lineWidth=6;ctx.strokeRect(x+3,y+3,size-6,size-6);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#8b4b1d';ctx.font='bold '+Math.floor(size*.62)+'px "Courier New",monospace';ctx.fillText('?',x+size/2,y+size/2+1);
}
function drawPixelCoin(ctx,x,y,size){
 ctx.fillStyle='#d18a1c';ctx.fillRect(x+5,y,size-10,size);ctx.fillStyle='#ffd94d';ctx.fillRect(x,y+5,size,size-10);ctx.fillStyle='#fff1a6';ctx.fillRect(x+8,y+8,size-16,size-16);ctx.strokeStyle='#20364a';ctx.lineWidth=4;ctx.strokeRect(x+2,y+2,size-4,size-4);
}
function generateQuoteCanvas(q, forcedHeight){
 canvas=$('quoteEdictCanvas');if(!canvas)return;canvas.width=1080;canvas.height=forcedHeight||1280;
 const ctx=canvas.getContext('2d');if(!ctx)return;ctx.imageSmoothingEnabled=false;
 ctx.fillStyle='#79d5f6';ctx.fillRect(0,0,1080,canvas.height);ctx.fillStyle='#fff';
 [[90,80,150,28],[120,52,92,28],[720,96,142,28],[752,68,88,28]].forEach(a=>ctx.fillRect(a[0],a[1],a[2],a[3]));
 ctx.fillStyle='#a6e8ff';ctx.fillRect(0,150,1080,36);
 ctx.fillStyle='#8dd86b';[[0,canvas.height-115,220,115],[220,canvas.height-86,260,86],[480,canvas.height-120,260,120],[740,canvas.height-84,340,84]].forEach(a=>ctx.fillRect(a[0],a[1],a[2],a[3]));
 ctx.fillStyle='#36a953';ctx.fillRect(0,canvas.height-32,1080,32);
 ctx.strokeStyle='#20364a';ctx.lineWidth=14;ctx.strokeRect(28,28,1024,canvas.height-56);ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.strokeRect(46,46,988,canvas.height-92);
 ctx.fillStyle='#e9443b';ctx.fillRect(48,48,984,18);drawPixelBlock(ctx,82,88,58);drawPixelBlock(ctx,940,88,58);drawPixelCoin(ctx,520,92,48);
 ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.fillStyle='#20364a';ctx.font='bold 28px "Courier New",monospace';ctx.fillText('WORLD 1-1  ·  CHUANKE QUOTATION',540,194);
 ctx.font='bold 76px "Microsoft YaHei",sans-serif';ctx.fillStyle='#e9443b';ctx.fillText('报价全能王',540,282);
 ctx.font='bold 28px "Courier New",monospace';ctx.fillStyle='#20364a';ctx.fillText('CUSTOMER QUOTE CLEAR CARD',540,332);ctx.fillStyle='#20364a';ctx.fillRect(120,358,840,8);
 let y=430;ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillStyle='#20364a';ctx.font='bold 30px "Microsoft YaHei",sans-serif';
 y=fillTextWrap(ctx,'出发日期：'+fmtCN(q.route.date),127,y,830,52,2)+16;ctx.font='bold 36px "Microsoft YaHei",sans-serif';
 y=fillTextWrap(ctx,'航次：'+q.route.name,127,y,830,56,3)+16;ctx.font='29px "Microsoft YaHei",sans-serif';
 y=fillTextWrap(ctx,'舱型：'+window.ChuankePricing.nameCabin(q.cabin),127,y,830,51,3);y=fillTextWrap(ctx,'人数：'+q.people+'人',127,y,830,51,2)+2;
 const roomLabel=q.smartRoomLabel||window.ChuankePricing.stayName(q.stay);y=fillTextWrap(ctx,'入住安排：'+roomLabel,127,y,830,51,3)+4;
 if(q.smartComparedCount)y=fillTextWrap(ctx,'智能方案：已比较'+q.smartComparedCount+'种符合条件的方案',127,y,830,51,2)+3;
 y=fillTextWrap(ctx,'报价政策：'+q.policyName,127,y,830,51,3)+12;
 ctx.fillStyle='#ffd95a';ctx.fillRect(104,y,872,206);ctx.strokeStyle='#20364a';ctx.lineWidth=8;ctx.strokeRect(104,y,872,206);
 ctx.fillStyle='#20364a';ctx.font='bold 29px "Microsoft YaHei",sans-serif';ctx.fillText(q.southAmericaBreakdown?'南极＋南美组合最终价':q.smartMode?'智能最优成交价':'按优惠条款试算合计',142,y+48);
 ctx.fillStyle='#1d3448';ctx.font='bold 68px "Microsoft YaHei",sans-serif';ctx.fillText(money(q.offer),142,y+132);
 ctx.textAlign='right';ctx.fillStyle='#1d3448';ctx.font='bold 25px "Microsoft YaHei",sans-serif';ctx.fillText('约 '+money(q.offer/q.people)+' / 人',940,y+132);
 y+=260;ctx.textAlign='left';ctx.fillStyle='#20364a';ctx.font='28px "Microsoft YaHei",sans-serif';y=drawQuoteBreakdown(ctx,q,y);
 const neededHeight=Math.max(1280,Math.ceil(y+205));if(neededHeight>canvas.height){generateQuoteCanvas(q,neededHeight);return;}
 drawSeal(ctx,866,canvas.height-157);ctx.fillStyle='#20364a';ctx.font='bold 22px "Microsoft YaHei",sans-serif';
 ctx.fillText('本单为计算工具生成的试算凭证，不构成船司保留舱位或锁价承诺。',122,canvas.height-112);ctx.fillText('生成日期：'+fmtCN(bjToday())+'  ·  报价全能王',122,canvas.height-68);
}
function quoteDialogOpen(){
 const q=getQuote();
 if(!q){
   alert('请先确认人数、航次和舱型，确保左侧可计算报价后再生成关卡提示。');
   return;
 }
 quoted=q;
 try{generateQuoteCanvas(q);}
 catch(e){$('quoteEdictStatus').textContent='生成图片失败，请先检查报价条件或更换浏览器。';return;}
 const dialog=$('quoteEdictDialog');
 try{if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');}
 catch(e){dialog.setAttribute('open','');}
 $('quoteEdictStatus').textContent=q.policy.code==='expired'?'原优惠政策已过期，发给客户前请先确认价格能否适用。':'已根据当前报价条件生成图片，建议发给客户前确认舱位。';
}
function closeQuote(){
 const dialog=$('quoteEdictDialog');
 if(dialog.open&&typeof dialog.close==='function')dialog.close();
 else dialog.removeAttribute('open');
}
async function blobOfCanvas(){
 return new Promise((resolve,reject)=>{
   canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('生成图片失败')),'image/png');
 });
}
function imageName(){return '报价全能王_报价通关卡_'+bjToday()+'.png'}
async function downloadImage(){
 if(!quoted)return;
 const blob=await blobOfCanvas();
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=imageName();
 document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 $('quoteEdictStatus').textContent='报价通关卡图片已生成。如果在微信内打开，请长按图片或使用浏览器保存。';
}
async function copyImage(){
 const blob=await blobOfCanvas();
 if(navigator.clipboard&&window.ClipboardItem&&window.isSecureContext){
   await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);
   $('quoteEdictStatus').textContent='图片已复制，可以尝试粘贴到支持图片粘贴的聊天窗口。';
 }else{
   $('quoteEdictStatus').textContent='当前浏览器不支持直接复制图片，请点击「保存图片」后发送。';
 }
}
async function shareImage(){
 const blob=await blobOfCanvas(),file=new File([blob],imageName(),{type:'image/png'});
 if(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]})){
   await navigator.share({files:[file],title:'报价全能王 · 报价通关卡'});
   $('quoteEdictStatus').textContent='已调起系统分享菜单。';
 }else await downloadImage();
}
async function copyText(){
 const t=window.ChuankeApp?.copyText?.()||'';
 if(!t){$('quoteEdictStatus').textContent='报价尚不可复制，请检查计算条件。';return;}
 if(navigator.clipboard&&window.isSecureContext){
   await navigator.clipboard.writeText(t);
   $('quoteEdictStatus').textContent='客户版报价文字已复制。';
 }else{
   const temp=document.createElement('textarea');temp.value=t;temp.readOnly=true;temp.style.cssText='position:fixed;left:-9999px;top:0;';document.body.appendChild(temp);
   temp.select();let ok=false;
   try{ok=document.execCommand('copy')}catch(e){}temp.remove();
   $('quoteEdictStatus').textContent=ok?'报价文字已复制。':'请点击原网页的「复制客户版报价」按钮。';
 }
}
function run(task){return async ()=>{
 try{await task()}catch(e){$('quoteEdictStatus').textContent=e?.name==='AbortError'?'已取消分享。':('操作失败：'+String(e?.message||e));}
}}
$('openQuoteEdict')?.addEventListener('click',quoteDialogOpen);
$('closeQuoteEdict')?.addEventListener('click',closeQuote);
$('downloadQuoteEdict')?.addEventListener('click',run(downloadImage));
$('copyImageQuoteEdict')?.addEventListener('click',run(copyImage));
$('shareQuoteEdict')?.addEventListener('click',run(shareImage));
$('copyTextQuoteEdict')?.addEventListener('click',run(copyText));
$('quoteEdictDialog')?.addEventListener('click',e=>{if(e.target===$('quoteEdictDialog'))closeQuote();});
drawDaily();
setInterval(drawDaily,35000);
window.GanluEdicts={bjToday,drawDaily,generateQuoteCanvas,quoteDialogOpen};
})();