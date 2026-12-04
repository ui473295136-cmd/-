(function(root){
 'use strict';
 const categories=['南极','北极','加拉帕戈斯','人文奢游','其它轻探险'];
 const dateOK=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
 function validate(r){
  const errors=[];
  if(!r||typeof r!=='object'||Array.isArray(r))return ['航线数据格式不正确'];
  if(!/^[a-zA-Z0-9_-]{1,60}$/.test(r.id||''))errors.push('航线编号不正确');
  if(typeof r.name!=='string'||!r.name.trim()||r.name.length>160)errors.push('请填写航线名称（最多160字）');
  if(!dateOK(r.date)||!dateOK(r.end)||r.end<r.date)errors.push('请核对出发和返程日期');
  if(!categories.includes(r.destinationGroup))errors.push('请选择目的地分类');
  if(r.deadline&&!dateOK(r.deadline))errors.push('政策截止日期不正确');
  if(r.validFrom&&!dateOK(r.validFrom))errors.push('政策开始日期不正确');
  if(r.validFrom&&r.deadline&&r.validFrom>r.deadline)errors.push('政策开始日不能晚于截止日');
  if(!Array.isArray(r.notes)||r.notes.length>150||r.notes.some(x=>typeof x!=='string'||x.length>10000))errors.push('政策说明格式不正确');
  if(!Array.isArray(r.cabins)||r.cabins.length<1||r.cabins.length>80)errors.push('至少填写一个舱型，最多80个');
  else {const ids=new Set();r.cabins.forEach(c=>{
   if(!c||!/^[a-zA-Z0-9_-]{1,60}$/.test(c.id||'')||ids.has(c.id))errors.push('舱型编号缺失或重复');ids.add(c?.id);
   if(!c||typeof c.name!=='string'||!c.name.trim()||c.name.length>160)errors.push('请填写舱型名称');
   if(c?.price!==null&&(!Number.isFinite(c?.price)||c.price<=0||c.price>=10000000))errors.push('舱价须大于0、小于1000万；未确认可留空');
   if(!Number.isInteger(c?.capacity)||c.capacity<1||c.capacity>6)errors.push('舱型入住人数须为1至6');
   if(!Number.isInteger(c?.deck)||c.deck<0||c.deck>30)errors.push('甲板楼层须为0至30');
  });}
  if(r.managedPolicy){const p=r.managedPolicy;
   if(r.currency&&r.currency!=='CNY')errors.push('本次新政策计算仅支持人民币；外币航线请保留原计算规则');
   if(!['standard','manual'].includes(p.mode))errors.push('请选择计算方式');
   if(p.mode==='standard'){
    ['newRate','oldRate','childRate','group4Rate','group8Rate'].forEach(k=>{if(!Number.isFinite(p[k])||p[k]<=0||p[k]>1)errors.push(k+'须大于0且不超过100%');});
    ['loyal','singleRate','singleFixed'].forEach(k=>{if(p[k]!==null&&(!Number.isFinite(p[k])||p[k]<0||p[k]>(k==='singleRate'?3:1000000)))errors.push('请核对减免和单房差金额');});
    if(typeof p.childSame!=='boolean')errors.push('请确认儿童是否同价');
   }
  }
  // Existing renderers accept textual metadata; disallow executable markup/URLs at this boundary.
  const walk=v=>{if(typeof v==='string'&&(/[<>\u0000]/.test(v)||/^\s*(javascript|data|vbscript):/i.test(v)))errors.push('内容不能包含HTML代码或脚本地址');else if(v&&typeof v==='object')for(const [k,x]of Object.entries(v)){if(['__proto__','prototype','constructor'].includes(k))errors.push('不允许的字段');walk(x);}};walk(r);
  if(JSON.stringify(r).length>180000)errors.push('单条航线内容过长');
  return [...new Set(errors)];
 }
 function calculate(q){
  const r=q.route,c=q.cabin,p=r.managedPolicy,n=q.people,price=c.price;
  const fail=s=>{q.status='manual';q.statusReason=s;q.errors.push(s);return q;};
  q.steps=[];q.standardSteps=[];q.errors=[];q.warnings=[];q.assumptions=[];q.copyOffer=false;q.offerValid=false;
  q.policy={code:'managed',valid:true,label:'管理员已发布政策'};
  if(p.mode==='manual')return fail('该政策包含需人工核对的条件，请联系产品部核价。');
  if(validate(r).length)return fail('航线政策不完整，请联系管理员。');
  if(!Number.isInteger(n)||n<1||n>100||!Number.isInteger(q.adults)||q.adults<1||!Number.isInteger(q.children)||q.children<0||q.adults+q.children!==n)return fail('请核对成人和儿童人数。');
  if(!['new','old'].includes(q.customer)||!['double','single'].includes(q.stay))return fail('此政策支持双人拼住或单人住；三人同舱需人工确认。');
  if(r.departed||r.soldOut||c.soldOut||c.waitlist||r.date<q.today)return fail('该航线已出发、售罄或需候补，不能生成报价。');
  if(!Number.isFinite(price)||price<=0)return fail('舱型原价待确认。');
  const active=r.hasPolicy!==false&&(!r.validFrom||q.today>=r.validFrom);
  const rate=active?(q.customer==='old'?p.oldRate:p.newRate):1;
  const child=active?(p.childSame?rate:p.childRate):1;
  const group=active?(n>=8?p.group8Rate:n>=4?p.group4Rate:1):1;
  const loyal=active&&q.customer==='old'?p.loyal*n:0;
  if(q.stay==='single'&&p.singleRate===null&&p.singleFixed===null)return fail('单房差尚未明确，请补充政策后报价。');
  const single=q.stay==='single'?((p.singleRate||0)*price+(p.singleFixed||0))*n:0;
  const base=price*(q.adults*rate+q.children*child)*group;
  q.standard=Math.round(price*n+single);q.offer=Math.round(base-loyal+single);
  if(q.offer<=0)return fail('优惠后金额不正确，请检查政策。');
  q.price=price;q.baseRate=rate;q.groupRate=1-group;q.loyalDeduction=loyal;q.postAdd=single;q.singleSupplement=single;q.discounted=Math.round(base);q.rawOffer=q.offer;
  q.status='ready';q.statusReason='已按管理员发布政策计算';q.copyOffer=true;q.offerValid=true;q.policyName=r.policy||'管理员发布政策';
  q.standardSteps.push('舱型原价 '+price+' 元/人 × '+n+' 人'+(single?' + 单房差 '+single+' 元':'')+' = '+q.standard+' 元');
  q.steps.push('成人：'+price+' × '+q.adults+' × '+(rate*100).toFixed(2)+'%');
  if(q.children)q.steps.push('儿童：'+price+' × '+q.children+' × '+(child*100).toFixed(2)+'%');
  if(group!==1)q.steps.push('成人与儿童折后合计再乘 '+(group*100).toFixed(2)+'%（人数优惠）');
  if(loyal)q.steps.push('老客户减免：−'+loyal+' 元');
  if(single)q.steps.push('单房差不打折：+'+single+' 元');
  q.steps.push('本次总价：'+q.offer+' 元');
  if(r.deadline&&q.today>r.deadline){q.policy={code:'expired',valid:false,label:'政策已过期 · 仍按原优惠试算'};q.warnings.push('当前优惠文件已过截止日，成交前请确认。');}
  if(!active&&r.hasPolicy)q.warnings.push('政策尚未生效，本次按原价计算。');
  q.assumptions.push('优惠按已确认字段计算；舱位和最终合同以产品部确认为准。');
  return q;
 }
 function suggest(text){
  const out={};const line=(label)=>text.match(new RegExp('(?:^|\\n)\\s*'+label+'\\s*[：:]\\s*([^\\n]+)'))?.[1]?.trim();
  const name=line('(?:航线名称|航次名称|行程名称)');if(name)out.name=name;
  for(const [label,key]of [['出发日期','date'],['返程日期','end'],['政策截止日期','deadline']]){const v=line(label)?.replace(/[./年]/g,'-').replace('月','-').replace('日','');if(v&&dateOK(v))out[key]=v;}
  for(const [label,key]of [['新客折扣','newRate'],['老客折扣','oldRate'],['儿童折扣','childRate'],['4人及以上折扣','group4Rate'],['8人及以上折扣','group8Rate']]){const v=line(label);if(v&&/^\d+(\.\d+)?%$/.test(v)&&parseFloat(v)>0&&parseFloat(v)<=100)out[key]=parseFloat(v)/100;}
  const money=line('老客立减');if(money&&/^\d+(\.\d+)?(?:元)?$/.test(money))out.loyal=parseFloat(money);
  return out;
 }
 const api={validate,calculate,suggest,categories,dateOK};root.GanluPolicy=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);
