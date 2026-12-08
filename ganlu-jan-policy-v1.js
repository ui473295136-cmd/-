/* 2026-12-08: 0118/0130 最新营销政策计算与房号专项。 */
(function(){
'use strict';
const P=window.ChuankePricing,app=window.ChuankeApp;
if(!P||!app)return;
const $=id=>document.getElementById(id);
const basePlan=P.plan.bind(P);
const money=n=>'¥'+Number(n).toLocaleString('zh-CN',{maximumFractionDigits:2});
const roomRates={
 '407_408':{deck:4,label:'407/408',single:.92,double:.90},
 '405_406':{deck:4,label:'405/406',single:.91,double:.89},
 '404_403':{deck:4,label:'404/403',single:.90,double:.88},
 '509_510':{deck:5,label:'509/510',single:.90,double:.88},
 '507_508':{deck:5,label:'507/508',single:.89,double:.87},
 '505_506':{deck:5,label:'505/506',single:.88,double:.86},
 '503_504':{deck:5,label:'503/504',single:.87,double:.85}
};
let lastRouteCabin='';
function addBowSelector(){
 const anchor=$('polarAnniversaryWrap'),form=document.querySelector('.form');
 if(!anchor||!form||$('janBowRoomWrap'))return;
 const field=document.createElement('div');
 field.className='field hide';
 field.id='janBowRoomWrap';
 field.innerHTML='<label for="janBowRoom">0118 船头特惠房号（仅按实际房号选择）</label><select id="janBowRoom"></select><small id="janBowRoomHint">普通非船头房默认不选；船头特惠仅按文件列出的具体房号折扣计算，名额和实际房价需产品部确认。</small>';
 anchor.insertAdjacentElement('afterend',field);
 $('janBowRoom').addEventListener('change',()=>app.rerender());
}
function syncBowSelector(reset){
 const routeId=$('route')?.value,cabinId=$('cabin')?.value,field=$('janBowRoomWrap'),select=$('janBowRoom'),hint=$('janBowRoomHint');
 if(!field||!select)return;
 const enabled=routeId==='b0118'&&(cabinId==='4o'||cabinId==='5o');
 field.classList.toggle('hide',!enabled);
 const key=routeId+'|'+cabinId;
 const changed=key!==lastRouteCabin;
 if(reset||changed)lastRouteCabin=key;
 const keep=reset||changed?'none':select.value;
 const options=[{value:'none',label:cabinId==='4o'?'普通4层非船头海景':'普通5层非船头海景'}];
 if(enabled){
  const entries=Object.entries(roomRates).filter(([,v])=>v.deck===(cabinId==='4o'?4:5));
  for(const [value,v] of entries)options.push({value,label:'船头特惠 '+v.label+' · 单人'+Math.round(v.single*100)+'折 / 双人'+Math.round(v.double*100)+'折'});
 }
 select.replaceChildren();
 for(const item of options){const opt=document.createElement('option');opt.value=item.value;opt.textContent=item.label;select.appendChild(opt);}
 select.value=options.some(x=>x.value===keep)?keep:'none';
 if(hint)hint.textContent='船头房优惠仅适用于文件列出的房号；单人/双人按对应折扣档试算。超过2人、老客户或房价/库存不一致时请产品部核价。';
}
function fail(q,message){
 q.errors=[message];q.warnings=[];q.assumptions=[];
 q.steps=[message];q.standardSteps=q.standardSteps||[];
 q.offer=null;q.rawOffer=null;q.copyOffer=false;q.offerValid=false;
 q.status='manual';q.statusReason=message;
 return q;
}
function applyLatest(q,args){
 const [r,c,n,customer='new',stay='double',priceOverride=null,today,atlasPromo,gaokaoCount,atlasOptions,ponantLandSingle,polarBowUpgrade=false,ponantExtras,anniversaryOption='none',shipOnlyOptions={},partyOptions={}] = args;
 if(!r||!c||!['b0118','b0130'].includes(r.id)||r.managedPolicy)return q;
 if(window.GanluCatalogStatus&&window.GanluCatalogStatus!=='ready')return q;
 if(r.departed||r.soldOut||c.soldOut||c.waitlist)return q;
 const price=priceOverride===null||priceOverride===undefined?Number(c.price):Number(priceOverride);
 const adults=partyOptions?.adults??q.adults??n;
 const children=partyOptions?.children??q.children??0;
 const routeId=r.id,deck=Number(c.deck||0);
 if(!Number.isInteger(n)||n<1||n>100||!Number.isInteger(adults)||adults<1||!Number.isInteger(children)||children<0||adults+children!==n)return fail(q,'请核对成人和儿童人数。');
 if(!Number.isFinite(price)||price<=0)return fail(q,'当前舱型原价缺失，请联系产品部确认。');
 if(!['new','old'].includes(customer))return fail(q,'请选择新客户或老客户。');
 if(!['double','single','triple'].includes(stay))return fail(q,'入住方式不正确。');
 if(shipOnlyOptions?.enabled===true)return fail(q,'本次上传的0118／0130政策未说明单船票服务减免与最新专项的叠加关系，请先取消单船票减免或联系产品部核价。');
 if(anniversaryOption==='upgrade2500'){
  if(c.id!=='4o')return fail(q,'加2500元升5层仅适用于已报名4层海景房客户。');
  Object.assign(q,{price,standard:price*n,offer:2500*n,rawOffer:2500*n,baseRate:1,groupRate:0,groupSaving:0,loyalDeduction:0,postAdd:2500*n,bonusDeduction:0,singleSupplement:null,singleTotal:null,rooms:Math.ceil(n/2),upgradeTarget:'5层海景房（优先选舱）',anniversaryUpgradeOnly:true,policyName:'已报名4层海景房客户 · 加2500元/人升5层海景房'});
  q.errors=[];q.warnings=['仅计算升舱补差，不包含原合同团款；须核实原订单是否符合活动成交时间条件及当前名额。'];
  q.assumptions=['仅适用于已经报名4层海景房的客户；升舱优先选舱权益以产品部确认为准。','A新客特惠与B升舱补差二选一。'];
  q.steps=['本方案仅计算升舱补差价，不重算已报名合同的原行程费用。','升舱补差价：¥2,500/人 × '+n+'人 = '+money(q.offer)];
  q.standardSteps=['4层房型挂牌原价参考：'+money(price)+'/人 × '+n+'人 = '+money(q.standard),'原合同金额不在本次升舱报价中重复计算。'];
  q.status='ready';q.statusReason='已按已报名4层海景房升舱补差政策计算';q.copyOffer=true;q.offerValid=true;
  q.policy={code:'anniversary',valid:false,label:'已报名客户升舱专项 · 名额待确认'};
  return q;
 }
 if(anniversaryOption==='new92'&&c.id!=='5o')return fail(q,'新客户5层非船头92折仅适用于5层海景房。');
 if(anniversaryOption==='new92'&&customer!=='new')return fail(q,'5层非船头92折仅限新客户。');
 const isFixedTriple=c.id==='4t';
 if(isFixedTriple&&n%3!==0)return fail(q,'4层三人海景房仅向三人同时报名或一家三口销售，请按每3人一间计算。');
 if(stay==='triple'&&!isFixedTriple)return fail(q,'本航次仅4层三人海景房可按三人同舱；其他舱型请选择双人拼住或单人住。');
 if(isFixedTriple&&stay!=='triple')stay='triple';
 const bowChoice=routeId==='b0118'?($('janBowRoom')?.value||'none'):'none';
 const bow=roomRates[bowChoice]||null;
 if(bow&&bow.deck!==deck)return fail(q,'所选船头特惠房号与当前甲板不匹配，请重新选择。');
 if(bow){
  if(customer==='old')return fail(q,'文件中的船头特惠房号折扣列为新直客折扣；老客户是否可用该房号折扣并叠加5000元尚未明确，请产品部核价。');
  if(stay==='single'&&n!==1)return fail(q,'船头特惠单人折扣仅按1位旅客试算；多人分别独住涉及多个房号，请产品部核价。');
  if(stay==='double'&&n!==2)return fail(q,'船头特惠双人折扣仅按2位旅客试算；请按实际房间数拆分或联系产品部核价。');
  if(stay==='triple')return fail(q,'船头特惠房号未提供三人同舱折扣，请联系产品部核价。');
 }
 const isPorthole=c.id==='3p';
 if(isPorthole&&stay==='triple')return fail(q,'三层舷窗未提供第三人同舱价格，请选择双人拼住或单人住。');
 const single=stay==='single';
 const singleRate=deck>=5?.25:.70;
 const singleSupplement=single?price*singleRate*n:0;
 const loyal=customer==='old'?5000*n:0;
 let adultRate=1,childRate=1,groupRate=0,groupEligible=true,discountLabel='按最新优惠速览执行',baseSubtotal=0,bonus=0,upgradeTarget=null;
 const warnings=['最新文件未注明统一优惠截止日期；优惠名额、房号和实时余舱须在成交前由产品部确认。'];
 const assumptions=[
  '老客户额外减5000元/人，仅适用于船客老客户本人及其直系亲属（父母、配偶、子女）；请逐人核实资格。',
  '呼朋唤友现金减免与已报名4层升5层免费升级二选一，属于已报名客户邀约权益，不自动并入本次新客报价。',
  '南美延长线按95折单独计算，须与南极段分开报价。'
 ];
 if(isPorthole){
  adultRate=1;childRate=1;groupEligible=false;
  bonus=routeId==='b0118'?2000*n:0;
  baseSubtotal=(price*n)-bonus;
  discountLabel=routeId==='b0118'?'0118三层舷窗原价减2000元/人':'0130三层舷窗原价报名';
  if(polarBowUpgrade===true)upgradeTarget='5层船头海景房';
  if(routeId==='b0118')assumptions.push('0118三层舷窗按原价减2000元/人；可申请升至5层船头海景，限4间，升舱名额须确认。');
  else assumptions.push('0130三层舷窗按原价报名，可申请免费升级至5层船头海景房；具体房号和名额须确认。');
 }else if(bow){
  adultRate=single?bow.single:bow.double;
  childRate=deck>=5?.80:adultRate;
  groupEligible=false;
  discountLabel='0118 '+deck+'层船头特惠 '+bow.label+' · '+Math.round(adultRate*100)+'折';
  assumptions.push('船头特惠房号按上传文件公布的单人/双人折扣档计算；房号原价、实际余舱和是否可售以产品部确认为准。');
 }else if(routeId==='b0118'){
  if(c.id==='4o'||c.id==='4t'){
   adultRate=customer==='old'?.94:(stay==='single'?.94:stay==='triple'?.92:.93);
   discountLabel=customer==='old'?'老客户基础94折':'4层海景按入住方式：单人94折／双人93折／三人92折';
  }else if(c.id==='5o'){
   adultRate=customer==='new'?.92:.94;
   groupEligible=customer!=='new';
   discountLabel=customer==='new'?'A方案 · 新客户5层非船头92折':'老客户基础94折';
   if(customer==='new')assumptions.push('A方案仅限新客户5层非船头海景；名额有限，按独立专项执行，不自动叠加多人优惠。');
  }else if(c.id==='6b'||c.id==='7s'){
   adultRate=.94;discountLabel='6层阳台／船东套房94折';
  }else{
   adultRate=1;discountLabel='三层舷窗专属政策';
  }
 }else{
  if(c.id==='4o'){
   adultRate=.94;discountLabel='4层海景94折';
  }else if(c.id==='5o'){
   adultRate=customer==='new'?.92:.94;
   groupEligible=customer!=='new';
   discountLabel=customer==='new'?'A方案 · 新客户5层非船头92折':'老客户基础94折';
   if(customer==='new')assumptions.push('A方案仅限新客户5层非船头海景；名额有限，按独立专项执行，不自动叠加多人优惠。');
  }else if(c.id==='6b'||c.id==='7s'){
   adultRate=.94;discountLabel='6层阳台／船东套房94折';
  }else{
   adultRate=1;discountLabel='三层舷窗原价';
  }
 }
 if(deck>=5&&children>0){
  childRate=.80;groupEligible=false;
  baseSubtotal=price*(adults*adultRate+children*childRate);
  assumptions.push('5层及以上未成年人按原价80%计；儿童8折不与4—7人2%或8人及以上3%多人优惠同享。');
 }else{
  childRate=adultRate;
  baseSubtotal=price*n*adultRate;
 }
 if(isPorthole)baseSubtotal=price*n-bonus;
 if(!isPorthole&&groupEligible&&children===0&&n>=4){
  if(n<=7)groupRate=.02;
  else{
   const rooms=single?n:isFixedTriple?Math.ceil(n/3):Math.ceil(n/2);
   if(rooms>=4)groupRate=.03;
   else warnings.push('8人及以上需至少4间房才可享额外3%现金优惠；当前房间数不足，本次未计入。');
  }
 }
 const groupSaving=baseSubtotal*groupRate;
 const discounted=baseSubtotal-groupSaving;
 const total=Math.round(discounted+singleSupplement-loyal);
 if(!Number.isFinite(total)||total<=0)return fail(q,'优惠后金额异常，请联系产品部核价。');
 const rooms=single?n:isFixedTriple?Math.ceil(n/3):Math.ceil(n/2);
 Object.assign(q,{
  price,standard:price*n,offer:total,rawOffer:total,baseRate:adultRate,groupRate,groupSaving:Math.round(groupSaving),
  loyalDeduction:loyal,postAdd:singleSupplement,bonusDeduction:bonus,
  singleSupplement:single?singleSupplement:null,singleTotal:single?total:null,
  rooms,regularPeople:n,thirdPeople:0,upgradeTarget,
  anniversaryUpgradeOnly:false,discounted:Math.round(discounted),policyName:discountLabel
 });
 q.errors=[];q.warnings=warnings;q.assumptions=assumptions;q.steps=[];
 q.standardSteps=['舱型原价：'+money(price)+'/人 × '+n+'人 = '+money(q.standard)];
 q.steps.push('舱型原价：'+money(price)+'/人 × '+n+'人 = '+money(q.standard));
 if(bonus)q.steps.push('三层舷窗专项减免：−¥2,000/人 × '+n+'人 = −'+money(bonus));
 if(adults>0&&children>0&&deck>=5){
  q.steps.push('成人：'+money(price)+'/人 × '+adults+'人 × '+Math.round(adultRate*100)+'% = '+money(price*adults*adultRate));
  q.steps.push('未成年人：'+money(price)+'/人 × '+children+'人 × 80% = '+money(price*children*.8));
 }else if(adultRate<1)q.steps.push(discountLabel+'：'+money(baseSubtotal));
 if(groupRate>0)q.steps.push('多人优惠：折后金额 × '+(groupRate*100)+'% = −'+money(groupSaving));
 if(loyal>0)q.steps.push('老客户优惠：¥5,000/人 × '+n+'人 = −'+money(loyal));
 if(singleSupplement>0)q.steps.push('全程单房差（邮轮＋陆地）：'+money(price)+'/人 × '+Math.round(singleRate*100)+'% × '+n+'人 = +'+money(singleSupplement));
 if(upgradeTarget)q.steps.push('升舱权益：可申请升级至'+upgradeTarget+'（不改变本次舱位原价计价基数）');
 q.steps.push('本次报价合计：'+money(total));
 if(single)assumptions.push('单人入住按舱位原价加收全程单房差：3—4层70%，5层及以上25%，覆盖邮轮与陆地全程。');
 if(c.id==='4t')assumptions.push('4层三人海景房仅限三人同时报名或一家三口；不接受单人或双人报名，同舱第三人同价。');
 else if(n===3&&stay==='double')assumptions.push('三人报名4/5/6层双人间，可按3人使用2间房的政策安排；具体房间组合需产品部确认。');
 if(routeId==='b0118'&&c.id==='4o')assumptions.push('0118四层非船头海景折扣按单人94折、双人93折、三人92折；四人档90折。');
 if(routeId==='b0118'&&c.id==='5o'&&customer==='new')assumptions.push('0118优惠速览另列5层非船头单/双/三/四人93/92/90/88折；本报价默认按新增A方案新客户92折试算，若按人数档位结算请产品部复核。');
 if(routeId==='b0130'&&c.id==='4o')assumptions.push('0130四层海景按94折计算；原文件中的2500元升舱权益仅限已报名四层海景客户，成交时间条件需确认。');
 if(deck>=5&&children>0)warnings.push('儿童8折及多人优惠不能叠加；如客户希望使用多人优惠，需重新按不含儿童专项的方案核算。');
 if(customer==='old')warnings.push('老客户5000元减免已按全体人数试算；须确认同行每人均符合本人或直系亲属资格。');
 if(routeId==='b0118'&&c.id==='3p')warnings.push('0118三层舷窗减2000元与升5层船头权益按文件同时保留；限4间，需核实房号。');
 if(routeId==='b0130'&&c.id==='3p')warnings.push('0130三层舷窗原价升5层船头为免费升舱权益；请核实可用房号。');
 q.status='ready';q.statusReason='已按2027年0118／0130最新上传营销政策试算；名额和最终舱位须产品部确认。';
 q.copyOffer=true;q.offerValid=true;q.policy={code:upgradeTarget||c.id==='5o'&&customer==='new'?'anniversary':isPorthole&&routeId==='b0118'?'jan18porthole':'latest_unconfirmed',valid:false,label:'最新优惠政策 · 名额及截止日期待确认'};
 q.deadline=null;
 return q;
}
P.plan=function(...args){
 const q=basePlan(...args);
 return applyLatest(q,args);
};
window.ChuankeJanPolicy={apply:applyLatest,roomRates};
addBowSelector();
syncBowSelector(true);
$('route')?.addEventListener('change',()=>{syncBowSelector(true);app.rerender();});
$('cabin')?.addEventListener('change',()=>{syncBowSelector(true);app.rerender();});
})();