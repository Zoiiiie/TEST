(()=>{
const presets=[
['不完美也可以行动','选一份低风险草稿，先写到能给自己看。','粗稿让预期与实际结果有机会对照。','哪些细节可以留到下一版？'],
['责任的边界','在答应一件小事前，写出双方各自能承担的部分。','明确分工有助于发现额外承担的责任。','哪些事可以交还给对方？'],
['减少自我批评','遇到小失误时，用一句可观察的行为描述它。','具体描述给改变留下空间。','描述里有哪些可以调整的条件？'],
['寻找内在动力','挑选一项日常安排，写下自己愿意做它的原因。','自主选择与外部要求可以同时存在。','如果可以调整，你想保留什么？'],
['给生活留白','在日程里留一小段自由时间。','自行支配时间能让当下的需要被看见。','这段时间你自然想做什么？'],
['减少过度比较','留意一次比较，把注意转回今天可支配的资源。','比较常常省略双方所处的条件。','你真正想获得的是什么？'],
['表达真实需求','在安全的关系里提出一个具体、可拒绝的请求。','清楚的请求给双方提供协商的机会。','你想保留或改变哪句话？'],
['优势的新用法','挑一项自己认可的长处，在一个新场景试用。','熟悉的做法换个情境可能产生不同体验。','哪些条件让这项长处派上用场？'],
['与不确定性相处','选可撤回的小决定，试着少做一次重复确认。','低风险尝试让预期获得现实反馈。','这次留下的不确定性可以承受吗？'],
['重新认识失败','回看一件小挫折，写下一条新信息和一个可调整的条件。','具体情境有助于区分结果与自我评价。','下一次你愿意改变什么？'],
['寻找精力规律','选一个普通活动，结束后记下此刻的精力感受。','主观体验可能随环境与休息状况改变。','有哪些背景条件值得一起记住？'],
['价值观与生活','为一个重视的价值留出一件力所能及的小事。','把抽象方向放进具体选择，更容易观察是否合意。','这个选择哪里贴近你的想法？']];
window.gardenLabPresets=presets;
window.renderGardenLab=(host,state,save)=>{
const lab=state.lab??={experiments:[],values:[],energy:[],reviews:[]};
const n=(tag,t)=>{const x=document.createElement(tag);if(t)x.textContent=t;return x};
const b=(t,fn)=>{const x=n('button',t);x.type='button';x.onclick=fn;return x};
const field=(p,t,x)=>{const l=n('label',t);l.append(x);p.append(l);return x};
const select=(p,t,options)=>{const x=n('select');for(const s of options)x.add(new Option(s,s));return field(p,t,x)};
const area=(p,t,v='')=>{const x=field(p,t,n('textarea'));x.value=v;return x};
const date=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Shanghai'});
const requested=new URLSearchParams(location.search).get('experiment');let active=requested?(lab.experiments.find(e=>e.id===requested&&['已结束','已归档'].includes(e.status))?'历史实验':'进行中的实验'):'实验库';let selected=null,includeAll=false;
function draw(){host.replaceChildren(n('h2','成长实验室'));const nav=n('div');nav.className='actions';host.append(nav);for(const t of ['实验库','进行中的实验','历史实验','个人价值观','能量记录','周期复盘','历史归档'])nav.append(b(t,()=>{active=t;draw()}));
const box=n('section');host.append(box,n('p'));const commit=()=>{save();draw()};
const remove=(arr,row)=>b('删除',()=>{if(confirm('删除这条记录？')){arr.splice(arr.indexOf(row),1);commit()}});
if(['实验库','进行中的实验','历史实验'].includes(active)){
let plans=[];try{plans=GardenLinks.goals();}catch{box.append(n('p','计划加载失败'),b('重试',draw));return;}
function picker(parent,current=''){const link=field(parent,'关联长期目标',n('select'));link.add(new Option('不关联',''));const groups=new Map();
for(const g of plans.filter(g=>includeAll||!g.inactive||g.id===current)){const label=({year:'年度目标',month:'月度目标',legacy:'旧版计划'}[g.kind])+' · '+g.period;if(!groups.has(label)){const group=n('optgroup');group.label=label;groups.set(label,group);link.append(group);}groups.get(label).append(new Option(g.title,g.id));}if(current&&!plans.some(g=>g.id===current))link.add(new Option('原目标已移除',current));link.value=current;
const search=field(parent,'筛选目标名称或年月',n('input'));search.type='search';
search.oninput=()=>{const term=search.value.trim().toLowerCase();for(const group of link.querySelectorAll('optgroup')){for(const option of group.children)option.hidden=!(group.label+' '+option.textContent).toLowerCase().includes(term);group.hidden=[...group.children].every(o=>o.hidden);}};return link;}
if(!plans.length){const a=n('a','前往计划中心');a.href='plans.html';box.append(n('p','尚未创建长期目标'),a);}
box.append(b(includeAll?'只看推进中的目标':'显示其他目标',()=>{includeAll=!includeAll;draw();}));
if(active==='实验库'){const grid=n('div');grid.className='garden-gallery';box.append(grid);for(const p of presets){const card=n('article');card.append(n('h3',p[0]),n('p',p[1]),n('small','建议观察 7 天'),b('查看实验',()=>{selected=p;draw();host.querySelector('.experiment-detail')?.scrollIntoView();}));grid.append(card);}
if(selected){const d=n('article');d.className='experiment-detail';box.append(d);d.append(n('h3',selected[0]),n('p',selected.slice(1).join(' ')));const link=picker(d),days=select(d,'观察天数',['3','7','14']),start=field(d,'开始日期',n('input'));days.value='7';start.type='date';start.value=date();
d.append(b('开始实验',()=>{if(!start.value)return;lab.experiments.unshift({id:crypto.randomUUID(),name:selected[0],planId:link.value,planTitle:plans.find(g=>g.id===link.value)?.title||'',days:Number(days.value),date:start.value,status:'进行中',note:'',result:''});active='进行中的实验';commit();}));}return;}
const rows=lab.experiments.filter(e=>(active==='历史实验')===['已结束','已归档'].includes(e.status));if(!rows.length)box.append(n('p','暂无实验记录'));
for(const row of rows){const d=n('details');d.open=row.id===requested;d.append(n('summary',row.name+' · '+row.status));box.append(d);const g=plans.find(p=>p.id===row.planId);if(g){const a=n('a',g.title);a.href=GardenLinks.url(g);d.append(a);}else if(row.planId)d.append(n('p','原目标 · '+(row.planTitle||row.planId)));const link=picker(d,row.planId);
d.append(n('p',row.date+' 开始 · '+row.days+' 天 · '+(presets.find(p=>p[0]===row.name)?.[3]||'')));const note=area(d,'观察或复盘',row.note);const status=select(d,'实验状态',['进行中','暂停','已结束','已归档']);status.value=row.status;const outcome=select(d,'本次感受',['尚未选择','有帮助','无明显变化','不适合','继续探索']);outcome.value=row.result||'尚未选择';d.append(b('保存调整',()=>{row.planId=link.value;row.planTitle=plans.find(p=>p.id===link.value)?.title||row.planTitle;row.note=note.value;row.status=status.value;row.result=outcome.value;commit()}),remove(lab.experiments,row));if(window.addGardenManual){const m=b('把这条经验加入说明书',()=>{if(!note.value.trim()){note.focus();return}row.note=note.value.trim();save();window.addGardenManual(state,save,{category:'有效支持',text:row.note,source:'practice',ref:'experiment:'+row.id});m.textContent='已加入说明书'});d.append(m)}}}
else if(active==='个人价值观'){const hints='自由 独立 成长 创造 健康 稳定 亲密关系 真诚 知识 探索 尊严 贡献 平静 责任'.split(' ');const name=field(box,'价值词（可自定义）',n('input'));const tags=n('div');tags.className='actions';box.append(tags);hints.forEach(v=>tags.append(b(v,()=>{name.value=v})));const vision=field(box,'关联年度愿景（可选）',n('input'));vision.type='number';vision.placeholder='年份';vision.min=1000;vision.max=9999;const meaning=area(box,'这个价值对我意味着什么');box.append(b('保存价值',()=>{const v=name.value.trim();if(!v){name.focus();return}const old=lab.values.find(x=>x.name===v);if(old)Object.assign(old,{meaning:meaning.value,visionYear:vision.value});else lab.values.push({id:crypto.randomUUID(),name:v,meaning:meaning.value,visionYear:vision.value});commit()}));for(const v of lab.values)box.append(n('p',v.name+' · '+v.meaning),b('编辑 '+v.name,()=>{name.value=v.name;vision.value=v.visionYear||'';meaning.value=v.meaning;meaning.focus()}),remove(lab.values,v));}
else if(active==='历史归档'){box.append(n('p','可导出以前保留的成长证据、行动尝试和收藏。'),b('导出历史记录',()=>{const a=n('a');const url=URL.createObjectURL(new Blob([JSON.stringify({evidence:state.evidence||[],sessions:state.sessions||[],favorites:state.favorites||[]},null,2)],{type:'application/json'}));a.href=url;a.download='历史成长记录-'+date()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}));}
else {const energy=active==='能量记录',rows=energy?lab.energy:lab.reviews;const title=field(box,energy?'活动类别':'月份或计划阶段',n('input'));if(!energy)title.value=date().slice(0,7);const rating=energy?select(box,'活动后的精力',['获得能量','没有明显变化','消耗能量']):null;const note=area(box,energy?'想记住的情境（可选）':'哪些事情重要？哪些方法有效？哪些负担或目标需要调整？');let editing=null;box.append(b('保存记录',()=>{if(!title.value.trim()){title.focus();return}if(!energy&&!note.value.trim()){note.focus();return}const row=editing||{id:crypto.randomUUID(),date:date()};Object.assign(row,{title:title.value.trim(),rating:rating?.value||'',note:note.value});if(!editing)rows.unshift(row);commit()}));for(const r of rows)box.append(n('p',[r.date,r.title,r.rating,r.note].filter(Boolean).join(' · ')),b('编辑记录',()=>{editing=r;title.value=r.title;note.value=r.note;if(rating)rating.value=r.rating;note.focus()}),remove(rows,r));}}
draw();};})();
