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
function drawSeal(ctx,x,y){
 ctx.save();ctx.translate(x,y);
 ctx.fillStyle='#f6c945';ctx.fillRect(-66,-54,132,108);
 ctx.strokeStyle='#20364a';ctx.lineWidth=8;ctx.strokeRect(-66,-54,132,108);
 ctx.fillStyle='#fff2a8';ctx.fillRect(-54,-42,108,84);
 ctx.strokeStyle='#c78a24';ctx.lineWidth=4;ctx.strokeRect(-54,-42,108,84);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#20364a';
 ctx.font='bold 28px "Courier New",monospace';ctx.fillText('CLEAR!',0,1);ctx.restore();
}
let canvas,quoted,quotedText;
function drawPixelBlock(ctx,x,y,size){
 ctx.fillStyle='#f6c945';ctx.fillRect(x,y,size,size);ctx.fillStyle='#ffeb8a';ctx.fillRect(x+6,y+6,size-12,size-12);ctx.strokeStyle='#8b5b25';ctx.lineWidth=6;ctx.strokeRect(x+3,y+3,size-6,size-6);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#8b4b1d';ctx.font='bold '+Math.floor(size*.62)+'px "Courier New",monospace';ctx.fillText('?',x+size/2,y+size/2+1);
}
function drawPixelCoin(ctx,x,y,size){
 ctx.fillStyle='#d18a1c';ctx.fillRect(x+5,y,size-10,size);ctx.fillStyle='#ffd94d';ctx.fillRect(x,y+5,size,size-10);ctx.fillStyle='#fff1a6';ctx.fillRect(x+8,y+8,size-16,size-16);ctx.strokeStyle='#20364a';ctx.lineWidth=4;ctx.strokeRect(x+2,y+2,size-4,size-4);
}
function generateQuoteCanvas(q){
 const text=window.ChuankePricing.formatCustomerQuote(q);if(!text)throw Error('当前结果不能生成完整行程报价');
 canvas=$('quoteEdictCanvas');if(!canvas)return;canvas.width=1080;canvas.height=1100;
 const ctx=canvas.getContext('2d');if(!ctx)return;
 ctx.fillStyle='#e5f3ff';ctx.fillRect(0,0,1080,1100);ctx.fillStyle='#fff';ctx.fillRect(60,60,960,980);
 ctx.fillStyle='#df4c43';ctx.fillRect(60,60,960,14);ctx.strokeStyle='#243c51';ctx.lineWidth=4;ctx.strokeRect(60,60,960,980);
 ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillStyle='#243c51';ctx.font='bold 46px "Microsoft YaHei",sans-serif';
 ctx.fillText('【船客旅行 · 航次报价】',108,170);
 ctx.fillStyle='#e2eaf0';ctx.fillRect(108,208,864,3);
 let y=286;const lines=text.split('\n').slice(1).filter(Boolean);
 lines.forEach(line=>{
  const final=line.startsWith('最终报价：');
  if(final){y+=26;ctx.fillStyle='#fff0bd';ctx.fillRect(92,y-56,896,118);}
  ctx.fillStyle=final?'#b2352e':'#243c51';ctx.font=(final?'bold 44':'36')+'px "Microsoft YaHei",sans-serif';
  y=fillTextWrap(ctx,line,112,y,850,58)+34;
 });
}

function quoteDialogOpen(){
 const q=getQuote();
 if(!q){
   alert('请先确认人数、航次和舱型，确保左侧可计算报价后再生成关卡提示。');
   return;
 }
 quoted=q;quotedText=window.ChuankePricing.formatCustomerQuote(q);
 try{generateQuoteCanvas(q);}
 catch(e){$('quoteEdictStatus').textContent='生成图片失败，请先检查报价条件或更换浏览器。';return;}
 const dialog=$('quoteEdictDialog');
 try{if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');}
 catch(e){dialog.setAttribute('open','');}
 $('quoteEdictStatus').textContent='已根据当前报价条件生成图片，建议发给客户前确认舱位。';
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
 const t=quotedText||'';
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