(()=>{
const presets=[
 ['年度人生规划','年度',['年度愿景','人生板块']],['年度回顾','年度',['上一年度的回顾','下一年调整方向']],
 ['通用月度计划','月度',['本月重点','月末复盘']],['学习与成长计划','目标',['阅读 3 本书','完成一份学习总结']],
 ['工作与生活平衡','目标',['完成工作复盘','安排一次休息']],['月度日程安排','日程',['月初规划','月末回顾']],
 ['日常生活习惯','习惯',['阅读','散步','整理桌面']],['学习习惯','习惯',['阅读','英语练习','学习记录']]];
function render(c){const {app,el,row,button,form,field,M,data,db,month}=c;const groups={};
for(const [name,type,items] of presets){const label={年度:'年度计划',月度:'月度计划',目标:'月度计划',日程:'日历日程',习惯:'习惯打卡'}[type];if(!groups[label]){groups[label]=el('div',undefined,'grid library-gallery');app.append(el('h2',label),groups[label]);}const grid=groups[label],a=el('article'),thumb=el('div',undefined,'template-thumb thumb-'+type);thumb.setAttribute('aria-hidden','true');for(let i=0;i<(type==='习惯'||type==='日程'?21:6);i++)thumb.append(el('i'));a.append(thumb);a.append(el('small',type),el('h3',name),el('p',items.join(' · ')),button('预览与使用',()=>form(name,()=>{const target=field('应用到月份','month',month);target.required=true;const chosen=items.map(v=>field(v,'checkbox',true)),dup=field('同名项目','select','skip',{skip:'跳过',new:'另建'});const steps=type==='目标'?field('可选微小计划（每行一项，应用于所选目标）','textarea',''):null;
return ()=>{const mo=target.value,y=mo.slice(0,4);
items.forEach((title,i)=>{if(!chosen[i].checked)return;
if(type==='年度'||type==='月度'){const doc=type==='年度'?(db.years[y]??={}):(db.months[mo]??={});(doc.templateSections??={})[title]??='';return;}
if(type==='目标'){if(dup.value==='skip'&&Object.values(db.monthGoals).some(g=>g.title===title&&g.month===mo))return;const id=M.uuid();db.monthGoals[id]={id,month:mo,title,type:title==='阅读 3 本书'?'count':'check',target:title==='阅读 3 本书'?3:1,actual:0,done:false};
const lines=steps.value.split('\n').map(v=>v.trim()).filter(Boolean);
if(lines.length){
 db.monthGoals[id].mode='average';
 lines.forEach((text,order)=>{const child=M.uuid();(db.subGoals??={})[child]={id:child,parentId:id,parentType:'month',period:mo,kind:'micro',type:'check',title:text,order};});
}}
if(type==='日程'){const dates=PlanHabits.dates(mo),date=i?dates.at(-1):dates[0];if(dup.value==='skip'&&M.entries(data).some(e=>e.date===date&&e.task.title===title))return;M.put(data,M.task(title),date);}
if(type==='习惯'){if(dup.value==='skip'&&Object.values(db.habits).some(h=>h.title===title))return;PlanHabits.create(db,{title,start:c.today.startsWith(mo)?c.today:mo+'-01'});}
});queueMicrotask(()=>{if(type==='年度'||type==='月度'||type==='目标')PlanPeriod.select(type==='年度'?'year':'month');c.setMonth(mo);c.go(type==='习惯'?'sops':type==='日程'?'board':'plans');});};},'使用所选内容')));grid.append(a);}
}window.PlanLibrary={render};})();
