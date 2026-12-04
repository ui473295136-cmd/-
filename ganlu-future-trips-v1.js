/* 船客未来旅行计划：仅收录五大产品分类，不抓取单船票分类。 */
(function(){
 'use strict';
 const panel=document.getElementById('futureTripsPanel');
 const tab=document.getElementById('futureTripsTab');
 const filters=document.getElementById('futureTripsFilters');
 const list=document.getElementById('futureTripsList');
 const count=document.getElementById('futureTripsCount');
 const resultCount=document.getElementById('futureTripsResultCount');
 if(!panel||!tab||!filters||!list)return;

 const categories=[
  {id:'all',label:'全部行程'},
  {id:'antarctic',label:'南极'},
  {id:'arctic',label:'北极'},
  {id:'galapagos',label:'加拉帕戈斯'},
  {id:'cultural',label:'人文奢游'},
  {id:'light',label:'轻探险'}
 ];
 const trips=[
  {id:'ant-20261204-main',category:'antarctic',date:'2026-12-04',days:18,name:'飞船游南极 · 天涯双城记',price:'¥129,900 起',url:'https://www.newayer.com/trips/2026-12-4-12-21-%E9%A3%9E%E8%88%B9%E6%B8%B8%E5%8D%97%E6%9E%81-%E5%A4%A9%E6%B6%AF%E5%8F%8C%E5%9F%8E%E8%AE%B018%E5%A4%A9/'},
  {id:'ant-20261204-ext',category:'antarctic',date:'2026-12-04',days:36,name:'飞船游南极 · 天涯双城记（C线：南美七国延长线）',price:'¥238,700 起',url:'https://www.newayer.com/trips/ext-2026-12-04-twin-cities-south-america-c-36d/'},

  {id:'ant-20270112-king-a',category:'antarctic',date:'2027-01-12',days:28,name:'飞船游南极 · 奇遇王企鹅（A线：南美四国延长线）',price:'¥191,700 起',url:'https://www.newayer.com/trips/ext-2027-01-12-king-penguin-south-america-a-28d/'},
  {id:'ant-20270112-twin-a',category:'antarctic',date:'2027-01-12',days:35,name:'飞船游南极 · 天涯双城记（A线：南美四国延长线）',price:'¥237,700 起',url:'https://www.newayer.com/trips/ext-2027-01-12-twin-cities-south-america-a-35d/'},
  {id:'ant-20270112-twin-b',category:'antarctic',date:'2027-01-12',days:40,name:'飞船游南极 · 天涯双城记（B线：南美七国延长线）',price:'¥266,800 起',url:'https://www.newayer.com/trips/ext-sku-2027-01-12-40d-long/'},
  {id:'ant-20270112-king-b',category:'antarctic',date:'2027-01-12',days:42,name:'飞船游南极 · 奇遇王企鹅（B线：南美七国延长线）',price:'¥279,800 起',url:'https://www.newayer.com/trips/ext-sku-2027-20-27-42d-long/'},

  {id:'ant-20270118-main',category:'antarctic',date:'2027-01-18',days:22,name:'飞船游南极 · 奇遇王企鹅',price:'¥156,900 起',url:'https://www.newayer.com/trips/2027-1-18-2-08-%E9%A3%9E%E8%88%B9%E6%B8%B8%E5%8D%97%E6%9E%81-%E5%A5%87%E9%81%87%E7%8E%8B%E4%BC%81%E9%B9%8522%E5%A4%A9/'},
  {id:'ant-20270118-ext',category:'antarctic',date:'2027-01-18',days:36,name:'飞船游南极 · 奇遇王企鹅（C线：南美四国延长线）',price:'¥250,700 起',url:'https://www.newayer.com/trips/ext-2027-01-18-king-penguin-south-america-c-36d/'},

  {id:'ant-20270126-drake-a',category:'antarctic',date:'2027-01-26',days:22,name:'飞越德雷克 · 南极过大年（A线：南美四国延长线）',price:'¥218,700 起',url:'https://www.newayer.com/trips/ext-2027-01-26-fly-drake-cny-south-america-a-22d/'},
  {id:'ant-20270126-drake-b',category:'antarctic',date:'2027-01-26',days:36,name:'飞越德雷克 · 南极过大年（B线：南美七国延长线）',price:'¥309,800 起',url:'https://www.newayer.com/trips/ext-sku-2027-20-02-36d-long/'},

  {id:'ant-20270130-main',category:'antarctic',date:'2027-01-30',days:17,name:'飞船游南极 · 天涯双城记',price:'¥129,900 起',url:'https://www.newayer.com/trips/2027-1-30-2-15-2027%E6%98%A5%E8%8A%82-%E9%A3%9E%E8%88%B9%E6%B8%B8%E5%8D%97%E6%9E%81-%E5%A4%A9%E6%B6%AF%E5%8F%8C%E5%9F%8E%E8%AE%B017%E5%A4%A9/'},
  {id:'ant-20270130-ext',category:'antarctic',date:'2027-01-30',days:22,name:'飞船游南极 · 天涯双城记（C线：南美三国延长线）',price:'¥164,700 起',url:'https://www.newayer.com/trips/ext-2027-01-30-twin-cities-south-america-c-22d/'},

  {id:'ant-20270202-main',category:'antarctic',date:'2027-02-02',days:15,name:'飞越德雷克 · 南极过大年',price:'¥179,900 起',url:'https://www.newayer.com/trips/2027-2-2-2-16%E9%A3%9E%E8%B7%83%E5%BE%B7%E9%9B%B7%E5%85%8B-%E5%8D%97%E6%9E%81%E8%BF%87%E5%A4%A7%E5%B9%B4-11%E6%99%9A15%E5%A4%A9-%E9%93%B6%E6%B5%B7%E5%A5%8B%E8%BF%9B%E5%8F%B7/'},
  {id:'ant-20270202-ext',category:'antarctic',date:'2027-02-02',days:29,name:'飞越德雷克 · 南极过大年（C线：南美四国延长线）',price:'¥276,700 起',url:'https://www.newayer.com/trips/ext-2027-02-02-fly-drake-cny-south-america-c-29d/'},

  {id:'ant-20271110-main',category:'antarctic',date:'2027-11-10',days:22,name:'南极半岛 & 南乔治亚岛 · 奇遇王企鹅',price:'¥159,900 起',url:'https://www.newayer.com/trips/2027-11-10-12-01-%E5%8D%97%E6%9E%81%E5%8D%8A%E5%B2%9B-%E5%8D%97%E4%B9%94%E6%B2%BB%E4%BA%9A%E5%B2%9B-%E5%A5%87%E9%81%87%E7%8E%8B%E4%BC%81%E9%B9%85%E4%B9%8B%E6%97%85/'},

  {id:'arc-20270703-ext',category:'arctic',date:'2027-07-03',days:22,name:'奔赴地球穹顶 · 巡游北极三岛（北欧延长线）',price:'¥158,900/人起',url:'https://www.newayer.com/trips/arctic-three-islands-nordic-extension-2027-07-03/'},
  {id:'arc-20270708-main',category:'arctic',date:'2027-07-08',days:15,name:'奔赴地球穹顶 · 巡游北极三岛',price:'¥109,900/人起',url:'https://www.newayer.com/trips/arctic-three-islands-2027-07-08/'},
  {id:'arc-20270709-grand',category:'arctic',date:'2027-07-09',days:20,name:'北极点 + 北极三岛 · 北极大满贯',price:'¥425,000 起',url:'https://www.newayer.com/trips/sku-2027-07-09-20d/'},
  {id:'arc-20270715-ext',category:'arctic',date:'2027-07-15',days:22,name:'奔赴地球穹顶 · 巡游北极三岛（北欧四国与冰岛延长线）',price:'¥148,900 起',url:'https://www.newayer.com/trips/2027-07-15-arctic-three-islands-seaventure-extension-22d/'},
  {id:'arc-20270719-main',category:'arctic',date:'2027-07-19',days:16,name:'奔赴地球穹顶 · 巡游北极三岛',price:'¥99,900 起',url:'https://www.newayer.com/trips/2027-07-19-arctic-three-islands-seaventure-16d/'},
  {id:'arc-20270808-northpole',category:'arctic',date:'2027-08-08',days:13,name:'北极点 · 远征地球之巅',price:'€36,220 起',url:'https://www.newayer.com/trips/2027-8-08-8-20-%E5%8C%97%E6%9E%81%E7%82%B9-%E8%BF%9C%E5%BE%81%E5%9C%B0%E7%90%83%E4%B9%8B%E5%B7%85-12%E6%99%9A13%E5%A4%A9/'},
  {id:'arc-20280626-grand',category:'arctic',date:'2028-06-26',days:17,name:'北极点 + 北极三岛 · 北极大满贯',price:'€46,990/人起',url:'https://www.newayer.com/trips/north-pole-arctic-grand-slam-2028-06-26/'},

  {id:'gal-20270220-origin',category:'galapagos',date:'2027-02-20',days:20,name:'厄瓜多尔 · 物种的起源探索之旅',price:'¥159,800 起',url:'https://www.newayer.com/trips/2027-ecuador-origin-species-20d/'},
  {id:'gal-20270801-equator',category:'galapagos',date:'2027-08-01',days:21,name:'穿行赤道线 · 中南美洲三国之旅',price:'¥159,800 起',url:'https://www.newayer.com/trips/2027-equator-central-south-america-21d/'},
  {id:'gal-20271026-main',category:'galapagos',date:'2027-10-26',days:15,name:'加拉帕戈斯 · 火山群岛与生命奇遇',price:'¥159,900/人起',url:'https://www.newayer.com/trips/galapagos-islander-ii-2027-10-29/'},
  {id:'gal-20271022-amazon',category:'galapagos',date:'2027-10-22',days:19,name:'加拉帕戈斯 · 火山群岛与生命奇遇（亚马逊雨林延长线）',price:'¥179,900/人起',url:'https://www.newayer.com/trips/ext-galapagos-islander-ii-amazon-2027-10-22/'},

  {id:'cul-20270414-rhine',category:'cultural',date:'2027-04-14',days:10,name:'瑰丽莱茵河 · 邂逅郁金香',price:'价格咨询',url:'https://www.newayer.com/trips/2027-rhine-tulip-riverside-debussy-10d/'},
  {id:'cul-20270901-danube',category:'cultural',date:'2027-09-01',days:12,name:'探秘多瑙河 · 巴尔干',price:'价格咨询',url:'https://www.newayer.com/trips/2027-danube-balkan-mozart-12d/'},
  {id:'cul-20270906-italy',category:'cultural',date:'2027-09-06',days:14,name:'开云匠造·意式海岸奢华巡礼',price:'¥119,900/人起',url:'https://www.newayer.com/trips/ponant-made-in-italy-2027-09-08/'},
  {id:'cul-20270926-adriatic',category:'cultural',date:'2027-09-26',days:11,name:'穿越亚得里亚海・漫游中世纪史诗名城',price:'价格待询',url:'https://www.newayer.com/trips/2027-adriatic-medieval-explora-ii-11d/'},

  {id:'light-20261204-vanilla',category:'light',date:'2026-12-04',days:17,name:'香草四岛 + 东非海岸',price:'¥119,800 起',url:'https://www.newayer.com/trips/26%E5%B9%B412%E6%9C%88%E9%A6%99%E8%8D%89%E5%9B%9B%E5%B2%9B-%E4%B8%9C%E9%9D%9E%E6%B5%B7%E5%B2%B816%E6%99%9A17%E5%A4%A9/'},
  {id:'light-20270220-southamerica',category:'light',date:'2027-02-20',days:29,name:'纵贯安第斯 · 南美七国全境揽胜',price:'¥168,800 起',url:'https://www.newayer.com/trips/south-america-seven-countries-2027-02-20/'},
  {id:'light-20270301-southamerica',category:'light',date:'2027-03-01',days:29,name:'纵贯安第斯 · 南美七国全境揽胜之旅',price:'¥168,800 起',url:'https://www.newayer.com/trips/20270220-0320%E7%A9%BF%E8%B6%8A%E5%8D%97%E7%BE%8E%E4%B8%83%E5%9B%BD29%E5%A4%A925%E6%99%9A/'},
  {id:'light-20270524-northatlantic',category:'light',date:'2027-05-24',days:21,name:'大不列颠隐秘岛屿 + 法罗群岛 + 冰岛 · 极北荒野连线',price:'¥98,900 起',url:'https://www.newayer.com/trips/2027-britain-faroe-iceland-north-atlantic-wilderness-21d/'},
  {id:'light-20270524-britain',category:'light',date:'2027-05-24',days:14,name:'野性不列颠 · 探索北大西洋深处的隐秘岛屿',price:'¥66,900 起',url:'https://www.newayer.com/trips/2027-wild-britain-hidden-atlantic-islands-14d/'},
  {id:'light-20270706-alaska',category:'light',date:'2027-07-06',days:12,name:'生命赞歌 · 熊捕鲑鱼',price:'¥99,900 起',url:'https://www.newayer.com/trips/2027-bear-salmon-alaska-12d/'},
  {id:'light-20270715-southernafrica',category:'light',date:'2027-07-15',days:14,name:'荒野奢华 · 南部非洲 14天',price:'¥139,900/人',url:'https://www.newayer.com/trips/southern-africa-2027-07-15/'},
  {id:'light-20270715-eastafrica23',category:'light',date:'2027-07-15',days:23,name:'旷野史诗 · 纵贯非洲 23天',price:'¥251,700/人',url:'https://www.newayer.com/trips/southern-east-africa-2027-07-15/'},
  {id:'light-20270728-eastafrica',category:'light',date:'2027-07-28',days:10,name:'生命的礼赞 · 狂野东非 10天',price:'¥106,800/人',url:'https://www.newayer.com/trips/east-africa-migration-2027-07-28/'},
  {id:'light-20270816-kimberley',category:'light',date:'2027-08-16',days:13,name:'最后的荒野 · 奇绝金伯利',price:'¥139,900/人起',url:'https://www.newayer.com/trips/2027-kimberley-wilderness-broome-darwin-13d/'},
  {id:'light-20271011-southpacific',category:'light',date:'2027-10-11',days:16,name:'穿越南太平洋寻访遗世海岛：斐济、汤加、库克群岛至大溪地',price:'价格待询',url:'https://www.newayer.com/trips/south-pacific-silver-cloud-2027-10-11/'},
  {id:'light-20271011-tahiti',category:'light',date:'2027-10-11',days:17,name:'法属波利尼西亚蓝色秘境 · 马克萨斯、波拉波拉与土阿莫土环礁',price:'¥96,700 起',url:'https://www.newayer.com/trips/tahiti-silver-whisper-2027-10-11/'},
  {id:'light-20271022-melanesia',category:'light',date:'2027-10-22',days:19,name:'美拉尼西亚秘境 · 原始海岛远征之旅',price:'¥125,990 起',url:'https://www.newayer.com/trips/melanesia-heritage-adventurer-2027-10-22/'},
  {id:'light-20280115-vanilla',category:'light',date:'2028-01-15',days:17,name:'香草四岛·一岛一世界｜2028印度洋迎春之旅',price:'¥99,900/人起',url:'https://www.newayer.com/trips/vanilla-islands-2028-01-15/'},
  {id:'light-20280127-vanilla',category:'light',date:'2028-01-27',days:17,name:'香草四岛·一岛一世界｜2028印度洋春序之旅',price:'¥99,900/人起',url:'https://www.newayer.com/trips/vanilla-islands-2028-01-27/'},
  {id:'light-20280720-azores',category:'light',date:'2028-07-20',days:13,name:'大西洋遗珠・亚速尔环岛巡游之旅',price:'¥79,800 起',url:'https://www.newayer.com/trips/atlantic-azores-2028-07-20/'}
 ];

 const sortedTrips=trips.slice().sort((a,b)=>a.date.localeCompare(b.date)||a.name.localeCompare(b.name,'zh-CN'));
 const escapeHtml=value=>String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 const dateLabel=value=>value.replace(/-/g,'.');
 let activeCategory='all';

 function renderFilters(){
  filters.innerHTML=categories.map(category=>{
   const total=category.id==='all'?sortedTrips.length:sortedTrips.filter(item=>item.category===category.id).length;
   return '<button type="button" class="futureTripsFilter'+(activeCategory===category.id?' is-active':'')+'" data-category="'+category.id+'" aria-pressed="'+(activeCategory===category.id)+'"><span>'+category.label+'</span><small>'+total+'</small></button>';
  }).join('');
 }
 function renderList(){
  const items=activeCategory==='all'?sortedTrips:sortedTrips.filter(item=>item.category===activeCategory);
  resultCount.textContent='当前 '+items.length+' 条行程 · 按出发日期从早到晚排列';
  if(!items.length){list.innerHTML='<div class="futureTripsEmpty">这个分类暂时没有可展示的未来行程。</div>';return;}
  list.innerHTML=items.map(item=>{
   const category=categories.find(c=>c.id===item.category);
   return '<article class="futureTripCard" data-trip-id="'+escapeHtml(item.id)+'">'+
    '<div class="futureTripDate"><strong>'+dateLabel(item.date)+'</strong><span>出发日期</span></div>'+
    '<div class="futureTripMain"><div class="futureTripMeta"><span class="futureTripCategory">'+category.label+'</span><span>'+item.days+'天</span></div><h3>'+escapeHtml(item.name)+'</h3></div>'+
    '<div class="futureTripAside"><strong class="futureTripPrice">'+escapeHtml(item.price)+'</strong>'+(item.url?'<a class="futureTripDetail" href="'+escapeHtml(item.url)+'" target="_blank" rel="noopener noreferrer">查看详情 ↗</a>':'<details><summary>查看行程说明</summary><p>'+escapeHtml((item.notes||[]).join('；')||'行程明细请咨询产品部')+'</p></details>')+'</div>'+
   '</article>';
  }).join('');
 }
 function setCategory(category){
  if(!categories.some(item=>item.id===category))return;
  activeCategory=category;renderFilters();renderList();
 }
 filters.addEventListener('click',event=>{
  const button=event.target.closest('button[data-category]');
  if(button)setCategory(button.dataset.category);
 });
 function closePanel(){
  panel.hidden=true;tab.setAttribute('aria-expanded','false');tab.classList.remove('active');
 }
 function openPanel(){
  panel.hidden=false;tab.setAttribute('aria-expanded','true');tab.classList.add('active');
  renderFilters();renderList();
  requestAnimationFrame(()=>panel.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'}));
 }
 tab.addEventListener('click',event=>{
  event.preventDefault();
  if(panel.hidden)openPanel();else closePanel();
 });
 document.querySelectorAll('.workspaceNav a:not(#futureTripsTab)').forEach(link=>link.addEventListener('click',closePanel));
 count.textContent=String(sortedTrips.length);
 renderFilters();renderList();
 window.GanluFutureTrips={count:sortedTrips.length,items:sortedTrips.slice(),filter:setCategory,open:openPanel,close:closePanel};
 const baseIds=new Set(JSON.parse(document.getElementById('data').textContent).map(r=>r.id));
 const categoryMap={'南极':'antarctic','北极':'arctic','加拉帕戈斯':'galapagos','人文奢游':'cultural','其它轻探险':'light'};
 window.addEventListener('ganlu:catalog',event=>{
  const newTrips=event.detail.routes.filter(r=>!baseIds.has(r.id)).map(r=>{const prices=r.cabins.filter(c=>Number.isFinite(c.price)&&!c.soldOut&&!c.waitlist).map(c=>c.price);return {id:r.id,category:categoryMap[r.destinationGroup]||'light',date:r.date,days:Math.round((Date.parse(r.end)-Date.parse(r.date))/86400000)+1,name:r.name,price:r.soldOut?'已售罄':prices.length?'¥'+Math.min(...prices).toLocaleString('zh-CN')+' 起':'价格待确认',url:r.detailUrl||'',notes:r.notes};});
  sortedTrips.splice(0,sortedTrips.length,...trips,...newTrips);sortedTrips.sort((a,b)=>a.date.localeCompare(b.date)||a.name.localeCompare(b.name,'zh-CN'));
  count.textContent=String(sortedTrips.length);renderFilters();renderList();window.GanluFutureTrips.count=sortedTrips.length;window.GanluFutureTrips.items=sortedTrips.slice();
 });

})();
