(function(){
 'use strict';
 // 库存数字按2026-12-02收到的最新舱位表逐项录入；余舱字段以原表“余舱”列为准。
 // Cabin tuple: [name, remaining, cabinId, total, sold, intent, roommate, actualGuests]
 // Business tuple: [name, remaining, total, sold, intent]
 const STOCK = {
  b0118:{total:39,totalSlots:71,sold:29.5,intent:2.5,actualGuests:60,
   cabins:[
    ['海景房 4层三人间',0,'4t',2,2,0,'',6],
    ['海景房 4层',7.5,'4o',25,16.5,1,'',33],
    ['海景房 5层',18.5,'5o',26,6,1.5,'',12],
    ['阳台房 6层',11,'6b',16,5,0,'',9],
    ['船东套房 7层',2,'7s',2,0,0,'',0]
   ],
   business:[['商务舱差价 · 北京往返',0,5,4,1],['商务舱差价 · 上海往返',4,7,3,0]],
   extensions:['A：4人','B：10人（占位0人）','C：0人'],notes:[]
  },
  b0130:{total:23.5,totalSlots:71,sold:37,intent:10.5,actualGuests:76,
   cabins:[
    ['海景房 4层三人间',0,'4t',2,2,0,'',6],
    ['海景房 4层',1,'4o',25,16,8,'',32],
    ['海景房 5层',17.5,'5o',26,6,2.5,'',12],
    ['阳台房 6层',5,'6b',16,11,0,'',22],
    ['船东套房 7层',0,'7s',2,2,0,'',4]
   ],
   business:[['商务舱差价 · 上海往返',0,7,7,0]],
   extensions:['A：0人','B：1人（占位0人）','C：4人'],notes:[]
  },
  c0708:{total:91,totalSlots:91,sold:0,intent:0,actualGuests:0,
   cabins:[
    ['海景房 3层（17㎡）',5,'3o',5,0,0,'',0],
    ['法式阳台房 5层（25㎡）',12,'5f',12,0,0,'',0],
    ['阳台房 5层（22+3㎡）',28,'5b',28,0,0,'',0],
    ['法式阳台房 6层（25㎡）',12,'6f',12,0,0,'',0],
    ['阳台房 6层（22+3㎡）',20,'6b',20,0,0,'',0],
    ['豪华阳台房 6层（25+3㎡）',2,'6db',2,0,0,'',0],
    ['豪华法式阳台房 6层（28㎡）',2,'6df',2,0,0,'',0],
    ['旅行家套房 5层（30+6㎡）',2,'5ts',2,0,0,'',0],
    ['旅行家套房 6层（30+6㎡）',2,'6ts',2,0,0,'',0],
    ['探索家套房 5层（35+6㎡）',2,'5es',2,0,0,'',0],
    ['航海家套房 5层（37+6㎡）',2,'5ns',2,0,0,'',0],
    ['航海家套房 6层（37+6㎡）',2,'6ns',2,0,0,'',0]
   ],
   business:[],extensions:['A：0人','B：0人','C：0人'],notes:[]
  },
  c0719:{total:58,totalSlots:71,sold:10,intent:3,actualGuests:20,
   cabins:[
    ['海景房 4层三人间',1,'4t',2,0,1,'',0],
    ['海景房 4层',22,'4o',25,3,0,'',6],
    ['海景房 5层',24,'5o',26,2,0,'',4],
    ['阳台房 6层',9,'6b',16,5,2,'',10],
    ['船东套房 7层',2,'7s',2,0,0,'',0]
   ],
   business:[],extensions:['A：0人','B：2人','C：0人'],
   notes:['3层舷窗双人间未出现在本次余舱表中，库存需产品部另行确认。']
  },
  d1110:{total:86,totalSlots:95,sold:7,intent:2,actualGuests:13,
   cabins:[
    ['海景房 3层可住3人（19.5㎡）',3.5,'3o',6,2.5,0,'',5],
    ['豪华阳台房 3层（18.5+4㎡）',16,'3lb',16,0,0,'',0],
    ['贵宾阳台房 4层（18.5+4㎡）',22,'4pb',24,2,0,'',3],
    ['贵宾阳台房 5层（18.5+4㎡）',22.5,'5pb',26,2.5,1,'',5],
    ['贵宾阳台房 6层（18.5+4㎡）',18,'6pb',19,0,1,'',0],
    ['豪华套房 6层可住3人（28+5㎡）',3,'6ls',3,0,0,'',0],
    ['贵宾阳台套房 5层可住4人（37+8㎡）','—','5ps',2,0,0,'2间阳台可合并1套房',0],
    ['贵宾阳台套房 6层可住4人（37+8㎡）','—','6ps',2,0,0,'2间阳台可合并1套房',0],
    ['主人套房 6层可住3人（54+10㎡）',1,'6os',1,0,0,'',0]
   ],
   business:[],extensions:['A：0人','B：0人','C：0人'],
   notes:['5层、6层贵宾阳台套房为2间阳台可合并1套房，余舱原表记为“—”，不计入总舱位95间。']
  },
  e0227:{total:1,totalSlots:10,sold:9,intent:0,actualGuests:17,
   cabins:[
    ['一层阳台房（21—25㎡）',1,'site1',6,5,0,'',10],
    ['二层阳台房（23㎡）',0,'site2',2,2,0,'',3],
    ['二层阳台套房（32㎡）',0,'site3',2,2,0,'',4]
   ],
   business:[],extensions:[],
   notes:['含领队李可莱和领队王璐璐','最后一间舱','签证：厄瓜多尔电子签']
  },
  am0827:{total:8,totalSlots:10,sold:2,intent:0,actualGuests:4,
   cabins:[
    ['一层阳台房（21—25㎡）',4.5,'site1',6,1.5,0,'一位单男',3],
    ['二层阳台房（23㎡）',1.5,'site2',2,0.5,0,'一位单男',1],
    ['二层阳台套房（32㎡）',2,'site3',2,0,0,'',0]
   ],
   business:[],extensions:[],
   notes:['不含领队2人','签证：厄瓜多尔电子签＋6个月以上有效期美签']
  },
  bear07:{total:9,totalSlots:15,sold:3,intent:3,actualGuests:3,
   cabins:[['生命的礼赞·熊捕鲑鱼（总席位）',9,'site1',15,3,3,'',3]],
   business:[],extensions:[],
   notes:['G舱已售空；产品起价99900元/人，具体价格按所选舱型核实。','签证：美签＋加拿大签证']
  },
  n0710:{total:2.5,totalSlots:9,sold:6.5,intent:0,actualGuests:11,
   cabins:[['尊爵阳台房 7层（20㎡+5㎡）PR7',2.5,'balcony7',9,6.5,0,'',11]],
   business:[],extensions:[],
   notes:['含领队1人','本次余舱表仅列PR7舱型；其他舱型库存需产品部确认。']
  },
  n0808:{total:1.5,totalSlots:9,sold:5.5,intent:2,actualGuests:10,
   cabins:[
    ['尊爵阳台房 6层（20㎡）PR6',0.5,'balcony6',6,4.5,1,'一位单女',8],
    ['尊爵阳台房 7层（20㎡）PR7',1,'balcony7',3,1,1,'',2]
   ],
   business:[],extensions:[],
   notes:['含领队1人','签证：申根签证']
  },
  af0727:{total:3,totalSlots:11,sold:8,intent:0,actualGuests:8,
   cabins:[['旷野史诗·纵贯非洲',3,'site1',11,8,0,'一位单男',8]],
   business:[],extensions:[],
   notes:['客人11人＋领队2人','签证：纳米比亚、津巴布韦、博茨瓦纳、南非ETA；赞比亚免签；肯尼亚电子旅行授权ETA＋坦桑尼亚电子签']
  }
 };
 window.GanluInventory=Object.freeze({
  getCabinRemaining:function(routeId,cabinId){
   const route=STOCK[routeId];
   if(!route||!Array.isArray(route.cabins))return null;
   const item=route.cabins.find(function(row){return row[2]===cabinId;});
   if(!item||String(item[1]).trim()==='—'||!Number.isFinite(Number(item[1])))return null;
   return Number(item[1]);
  }
 });
 const esc=function(v){return String(v??'').replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
 const status=function(n){
  if(n===null||n===undefined||String(n).trim()==='—'||!Number.isFinite(Number(n)))return {cls:'gray',label:'待确认'};
  if(Number(n)<=0)return {cls:'red',label:'已售罄'};
  if(Number(n)<=5)return {cls:'yellow',label:'余舱不足'};
  return {cls:'green',label:'余舱充足'};
 };
 const fmt=function(n){return String(n??'').trim()==='—'?'—':Number(n??0).toLocaleString('zh-CN',{maximumFractionDigits:1});};
 const money=function(n){return '¥'+Number(n).toLocaleString('zh-CN',{maximumFractionDigits:0});};
 function init(){
  const app=window.ChuankeApp;
  const routeSelect=document.getElementById('route');
  const routeOverview=document.getElementById('routeOverview');
  if(!app||!routeSelect||!routeOverview||document.getElementById('ganluInventory'))return;
  const panel=document.createElement('details');
  panel.id='ganluInventory';panel.className='ganluInventory';
  panel.innerHTML=
   '<summary><span class="giTitle">余舱速览</span><span id="giTotal" class="giTotal">读取中</span><span id="giStatus" class="giBadge yellow">查看状态</span><span class="giToggle">查看明细⌄</span></summary>'+
   '<div class="giBody"><div class="giLegend"><span><i class="giDot green"></i>余舱充足：超过5</span><span><i class="giDot yellow"></i>余舱不足：1–5</span><span><i class="giDot red"></i>已售罄：0</span></div>'+
   '<div class="giSectionTitle">航次舱位汇总</div><div id="giSummary" class="giSummary"></div>'+
   '<div class="giSectionTitle">各舱型余量与销售情况</div><div id="giCabins" class="giGrid"></div>'+
   '<div id="giBusinessWrap"><div class="giSectionTitle">商务舱差价余量</div><div id="giBusiness" class="giGrid"></div></div>'+
   '<div class="giSectionTitle">南美延长线人数记录（按原表，不代表余舱）</div><div id="giExtensions" class="giExtensions"></div>'+
   '<div id="giNotes" class="giNotes"></div>'+
   '<div class="giFoot">库存参考：根据2026年12月2日收到的最新舱位表录入；舱位变化以产品部最新确认为准。本模块仅供查看，不参与报价计算。意向舱单独展示，不计入已售；余舱数字按原表录入。若明细与合计有差异，以产品部核实为准。</div></div>';
  const style=document.createElement('style');
  style.textContent=
   '.ganluInventory{margin:0 0 12px;border:1px solid #d9e5d9;border-radius:12px;background:#fbfdf9;color:#33483d;font-size:12px;overflow:hidden}'+
   '.ganluInventory summary{display:flex;align-items:center;gap:8px;list-style:none;cursor:pointer;padding:10px 12px;min-height:38px;flex-wrap:wrap}'+
   '.ganluInventory summary::-webkit-details-marker{display:none}.giTitle{font-weight:700;color:#244d3c;font-size:13px}.giTotal{font-weight:700;color:#405b4c}.giBadge{border-radius:999px;padding:3px 8px;font-size:11px;font-weight:700}.giToggle{margin-left:auto;color:#7a8b80;font-size:11px}'+
   '.giBody{padding:0 12px 11px;border-top:1px solid #e4ece4}.giLegend{display:flex;gap:10px;flex-wrap:wrap;padding:9px 0 7px;color:#718076;font-size:10px}.giLegend span{display:inline-flex;align-items:center;gap:4px}.giDot{width:7px;height:7px;border-radius:50%;display:inline-block}'+
   '.giSectionTitle{font-size:11px;font-weight:700;color:#637468;margin:8px 0 6px}.giSummary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.giMetric{padding:7px 8px;border:1px solid #e4eae4;border-radius:8px;background:#fff;min-width:0}.giMetricLabel{display:block;color:#829087;font-size:10px}.giMetricValue{display:block;color:#344d3d;font-weight:700;font-size:14px;margin-top:2px;font-variant-numeric:tabular-nums}'+
   '.giGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.giItem{display:flex;align-items:flex-start;justify-content:space-between;gap:6px;padding:8px;border:1px solid #e4eae4;border-radius:8px;background:#fff;min-width:0}.giCabinInfo{display:flex;flex-direction:column;gap:4px;min-width:0}.giName{overflow-wrap:anywhere;color:#4f6255;font-weight:600}.giPrice{font-size:10px;color:#8a7a67;white-space:nowrap}.giMeta{font-size:10px;line-height:1.5;color:#879187}.giRoommate{font-size:10px;color:#a16d30}.giCount{font-weight:700;white-space:nowrap;border-radius:6px;padding:3px 6px;font-variant-numeric:tabular-nums}.giBusinessMeta{display:block;color:#879187;font-size:10px;margin-top:3px}'+
   '.giExtensions{display:flex;gap:6px;flex-wrap:wrap}.giExt{border:1px solid #e3e8e3;border-radius:7px;background:#fff;padding:5px 8px;color:#5d6d62}.giNotes{display:grid;gap:5px;margin-top:7px}.giNote{border-radius:7px;background:#fff5df;border:1px solid #f0dfb7;color:#8a6525;padding:7px 8px;line-height:1.45}.giFoot{margin-top:9px;padding-top:7px;border-top:1px dashed #dce6dc;color:#89968b;font-size:10px;line-height:1.5}'+
   '.giBadge.green,.giCount.green{background:#dff3e5;color:#187447}.giBadge.yellow,.giCount.yellow{background:#fff0c7;color:#966400}.giBadge.red,.giCount.red{background:#ffe0df;color:#b42318}.giBadge.gray,.giCount.gray{background:#ededed;color:#777}.giDot.green{background:#2b9b61}.giDot.yellow{background:#e5ad28}.giDot.red{background:#d94a43}.giDot.gray{background:#aaa}'+
   '@media(max-width:520px){.giGrid{grid-template-columns:1fr}.giSummary{grid-template-columns:repeat(2,minmax(0,1fr))}.ganluInventory summary{gap:6px}.giToggle{width:100%;margin-left:0}.giLegend{gap:7px}}';
  document.head.appendChild(style);
  routeOverview.insertAdjacentElement('afterend',panel);
  function render(){
   const id=routeSelect.value,data=STOCK[id];
   const total=document.getElementById('giTotal'),badge=document.getElementById('giStatus');
   const summary=document.getElementById('giSummary'),cabins=document.getElementById('giCabins');
   const business=document.getElementById('giBusiness'),businessWrap=document.getElementById('giBusinessWrap');
   const extensions=document.getElementById('giExtensions'),notes=document.getElementById('giNotes');
   const pricingRoutes=typeof app.getData==='function'?app.getData():[];
   const pricingRoute=Array.isArray(pricingRoutes)?pricingRoutes.find(function(route){return route.id===id;}):null;
   if(pricingRoute&&pricingRoute.departed){
    total.textContent='行程已出发';badge.className='giBadge gray';badge.textContent='报价失效';
    summary.innerHTML='<div class="giMetric"><span class="giMetricLabel">行程状态</span><span class="giMetricValue">已出发</span></div><div class="giMetric"><span class="giMetricLabel">报价状态</span><span class="giMetricValue">失效</span></div>';
    cabins.innerHTML='<div class="giItem"><span class="giName">该航次已出发，历史余舱不再作为销售依据。</span></div>';
    businessWrap.style.display='none';extensions.innerHTML='';notes.innerHTML='<div class="giNote">行程已出发 · 报价失效</div>';return;
   }
   if(!data){
    total.textContent='暂无库存记录';badge.className='giBadge yellow';badge.textContent='待补充';
    summary.innerHTML='';cabins.innerHTML='<div class="giItem"><span class="giName">当前航次暂未录入余舱表</span></div>';
    businessWrap.style.display='none';extensions.innerHTML='';notes.innerHTML='';return;
   }
   const st=status(data.total);
   total.textContent='总余舱 '+fmt(data.total);badge.className='giBadge '+st.cls;badge.textContent=st.label;
   summary.innerHTML=[
    ['总舱位',fmt(data.totalSlots)],['已售舱数',fmt(data.sold)],['意向舱数',fmt(data.intent)],['实际收客人数',fmt(data.actualGuests)]
   ].map(function(m){return '<div class="giMetric"><span class="giMetricLabel">'+m[0]+'</span><span class="giMetricValue">'+m[1]+'</span></div>';}).join('');
   cabins.innerHTML=data.cabins.map(function(item){
    const cs=status(item[1]),cabin=pricingRoute&&Array.isArray(pricingRoute.cabins)?pricingRoute.cabins.find(function(c){return c.id===item[2];}):null;
    const price=cabin&&Number.isFinite(Number(cabin.price))?money(cabin.price):null;
    const meta='总舱 '+fmt(item[3])+' · 已售 '+fmt(item[4])+' · 意向 '+fmt(item[5])+' · 实收 '+fmt(item[7]);
    return '<div class="giItem"><span class="giCabinInfo"><span class="giName">'+esc(item[0])+'</span><span class="giPrice">'+(price!==null?price+'/人':'价格待确认')+'</span><span class="giMeta">'+meta+'</span>'+(item[6]?'<span class="giRoommate">拼住：'+esc(item[6])+'</span>':'')+'</span><span class="giCount '+cs.cls+'">余 '+fmt(item[1])+'</span></div>';
   }).join('');
   businessWrap.style.display=data.business.length?'':'none';
   business.innerHTML=data.business.map(function(item){
    const bs=status(item[1]);
    return '<div class="giItem"><span class="giCabinInfo"><span class="giName">'+esc(item[0])+'</span><span class="giBusinessMeta">总舱 '+fmt(item[2])+' · 已售 '+fmt(item[3])+' · 意向 '+fmt(item[4])+'</span></span><span class="giCount '+bs.cls+'">余 '+fmt(item[1])+'</span></div>';
   }).join('');
   extensions.innerHTML=data.extensions.map(function(label){return '<span class="giExt">'+esc(label)+'</span>';}).join('');
   notes.innerHTML=data.notes.map(function(label){return '<div class="giNote">'+esc(label)+'</div>';}).join('');
  }
  routeSelect.addEventListener('change',render);render();if(typeof app.refreshCabinOptions==='function'){app.refreshCabinOptions();const cabinSelect=document.getElementById('cabin');if(cabinSelect)cabinSelect.dispatchEvent(new Event('change',{bubbles:true}));}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();