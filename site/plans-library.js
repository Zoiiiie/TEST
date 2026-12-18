(()=>{
const categories=['长期计划','日历任务','SOP 打卡','学习与知识','求职与项目','生活管理'];
const types={Y:'年度目标',R:'年度文档',M:'月度目标',D:'日历任务',S:'习惯打卡'};
const presets=`0Y 年度人生规划 职业发展 学习成长 身心健康 人际关系 生活兴趣 财务安排
0R 年度回顾 年度成果 关键转折 待调整方向
0M 季度路线图 阶段目标 关键结果 中期检查 季末复盘
0M 月度行动计划 本月重点 第一次实践 微小调整 月末复盘
0M 30天探索计划 提出假设 小规模实验 观察反馈 确定下一步
1D 每周规划 本周重点 中期检查 周末回顾
1D 每日时间安排 开始准备 专注时段 缓冲时间 收尾整理
1D 截止日期倒排 准备材料 检查内容 最终交付
1D 个人事项清单 工作跟进 生活采购 预约服务
1D 每周行政事务 文件归档 消息跟进 检查账单
2S 早间启动流程 查看今日重点 准备资源 开始第一步
2S 晚间收尾流程 简短回顾 留下次日入口 关闭工作提醒
2S 每周复盘清单 核对进度 记录受阻原因 调整下周安排
2S 英语练习 听读材料 复述内容 记录新表达
2S 规律生活习惯 阅读 散步 整理桌面
3M 专题学习路线 提出问题 筛选资料 实践验证 输出总结
3M 阅读计划 选定书目 分章阅读 整理读后感
3D 课程学习跟踪 学习章节 完成练习 复习难点
3D 主动回忆复习 脱稿回忆 对照核实 重新整理
3D 知识整理清单 记录来源 明确问题 写出摘要 尝试应用
4M 职业探索路线 研究领域 从业者访谈 试做项目 阶段回顾
4D 求职投递清单 确认公司与岗位 准备材料 投递简历 跟进进度
4D 面试准备 理解岗位 梳理项目故事 复习专业知识 模拟面试 面试复盘
4M 项目执行计划 确定范围 验证里程碑 提交成果 验收复盘
4D 会议与行动项 准备议题 收集问题 会后跟进 截止检查
5M 工作生活平衡 工作复盘 家庭时间 户外休息
5S 家务或空间整理 选定区域 分类收纳 清洁归位
5D 旅行准备计划 确认行程 完成预订 核对出发清单
5D 个人事务与预算复盘 核对必要事务 整理支出 月末回顾
5M 兴趣与愿望清单 挑选兴趣项目 安排初次体验 记录体验感受
1D 月度日程安排 月初规划 月末回顾
3S 学习习惯 阅读 英语练习 学习记录`.split('\n').map(line=>{
 const [code,title,...items]=line.split(' ');
 return {id:'v27-'+title,title,items,cat:categories[+code[0]],type:code[1]};
});
for(const t of PlanTemplates){
 const same=presets.find(p=>p.title===t.title);
 if(same){Object.assign(same,{id:t.id,items:t.steps||same.items});continue;}
 presets.push({id:t.id,title:t.title,items:t.steps||[...t.stages,...t.tasks],type:t.steps?'S':t.type==='看板'?'D':'M',cat:t.steps?categories[2]:t.category==='学习'?categories[3]:categories[4]});
}
const key='daily-task-map-v1';
let undo;
const plus=(day,n)=>new Date(Date.parse(day)+86400000*n).toISOString().slice(0,10);
function preview(c,p){
 const {form,field,M,el,db,data,today}=c,t=p.type;
 form(p.title,()=>{
 const name=field('名称','text',p.title),date=field(p.title.includes('倒排')?'交付日期':'目标日期 / 开始日','date',p.title.includes('倒排')?plus(today,7):t==='Y'?today.slice(0,4)+'-12-31':today);
 name.required=date.required=true;
 const category=t==='M'||t==='Y'?field('分类','text',t==='Y'?'':p.cat):null;
 if(t==='Y')category.placeholder='留空按各项目名称分组';
 const annual=t==='M'?field('关联年度目标','select','',{'':'不关联',...Object.fromEntries(Object.values(db.yearGoals).map(g=>[g.id,g.year+' · '+g.title]))}):null;
 const freq=t==='S'?field('打卡频率','select',/每周|家务/.test(p.title)?'week':'day',{day:'每天',week:'每周同一天',work:'工作日'}):null;
 const vision=t==='Y'?field('年度愿景（仅填入空白愿景）','textarea',''):null;
 const heading=el('p');document.getElementById('fields').append(heading);
 const rows=p.items.map((title,i)=>{
 const box=el('div',undefined,'preset-entry');document.getElementById('fields').append(box);
 const f=(...a)=>field(...a,{},box);
 const on=f('导入','checkbox',true),text=f(t==='M'?'↳ 子目标':'项目','text',title);
 const day=t==='D'?f('日期','date',date.value):null;
 const group=day?field('分类','select',p.cat===categories[5]||/生活|预约/.test(title)?'life':'work',{work:'工作',life:'生活'},box):null;
 const count=t==='M'?f('目标量','number',1):null;if(count)count.min=1;
 return {on,text,day,group,count,i};
 });
 function dates(){
 if(!date.value)return;
 const d=date.value,weekday=(new Date(d).getUTCDay()+6)%7;
 for(const {day,i} of rows)if(day){
 const offset={'每周规划':[0,3,6].map(n=>n-weekday),'截止日期倒排':[-7,-2,0],'求职投递清单':[0,1,2,5],'课程学习跟踪':[0,1,7],'主动回忆复习':[0,1,3],'每周行政事务':[0,2,4]}[p.title]?.[i]||0;
 day.value=p.title==='月度日程安排'?PlanHabits.dates(d.slice(0,7)).at(i?-1:0):plus(d,offset);
 if(p.title.includes('倒排')){day.min=today;if(day.value<today)day.value=today;}
 }}
 const again=field('同一期已使用时另建一批','checkbox',false);
 const chosen=()=>rows.filter(r=>r.on.checked);
 function summary(){heading.textContent=types[t]+' · '+(t==='M'?'1 个主目标及 ':'')+chosen().length+' 项';}
 rows.forEach(r=>r.on.onchange=summary);date.onchange=dates;dates();summary();
 return ()=>{
 const selected=chosen(),d=date.value,mo=d.slice(0,7),year=d.slice(0,4);
 const fail=msg=>{heading.textContent=msg;heading.scrollIntoView({block:'center'});throw Error(msg);};
 if(!name.value.trim()||!selected.length||selected.some(r=>!r.text.value.trim()||r.day&&!r.day.value))fail('请填写名称、日期并至少选择一项');
 if(annual?.value&&String(db.yearGoals[annual.value].year)!==year)fail('请关联同年的年度目标');
 const period=['Y','R'].includes(t)?year:t==='M'?mo:p.title==='每周规划'?plus(d,-((new Date(d).getUTCDay()+6)%7)):d;
 const batch=p.id+'@'+period+(again.checked?M.uuid():'');
 if(db.templateBatches?.[batch])fail('本期已导入。确认需要另一份时请勾选另建。');
 const next=structuredClone(data),s=M.store(next),root=M.uuid();
 let total=0;
 const meta=i=>({templateBatch:batch,templateItem:p.id+'-'+i});
 if(t==='M'){s.monthGoals[root]={id:root,title:name.value.trim(),date:d,month:mo,annualId:annual.value,category:category.value,mode:'average',type:'check',actual:0,target:1,...meta('root')};total++;}
 for(const {text,day,group,count,i} of selected){
 const title=text.value.trim(),id=M.uuid(),goal={id,title,date:d,category:category?.value,type:+count?.value>1?'count':'check',actual:0,target:+count?.value||1,done:false,...meta(i)};
 if(t==='Y'){s.yearGoals[id]={...goal,year,mode:'manual',progress:0,standard:'',category:category.value.trim()||title};}
 if(t==='M'){(s.subGoals??={})[id]={...goal,parentType:'month',parentId:root,kind:'micro',period:mo,order:i};}
 if(t==='R'){const sections=((s.years[year]??={}).templateSections??={});if(Object.hasOwn(sections,title))continue;sections[title]='';}
 if(t==='D')M.put(next,Object.assign(M.task(name.value+' · '+title),meta(i)),day.value,group.value);
 if(t==='S')PlanHabits.create(s,{title:name.value+' · '+title,start:d,days:freq.value==='day'?[0,1,2,3,4,5,6]:freq.value==='work'?[1,2,3,4,5]:[new Date(d).getUTCDay()],...meta(i)});
 total++;
 }
 if(!total)fail('所选项目已经存在');
 if(vision?.value.trim()){const y=s.years[year]??={};if(!y.life)y.life=vision.value.trim();else fail('已有年度愿景，请清空预览中的愿景后导入，原文将保留。');}
 (s.templateBatches??={})[batch]={id:batch,title:name.value,total};
 const before=M.read();Object.assign(data,next);
 queueMicrotask(()=>{
 if(!M.store(M.read()).templateBatches?.[batch]){for(const k of Object.keys(data))delete data[k];Object.assign(data,before);return;}
 undo={before,after:localStorage.getItem(key),total};
 if(category||t==='R')PlanPeriod.select(t==='M'?'month':'year');
 c.setMonth(selected[0].day?.value.slice(0,7)||mo);c.go(t==='S'?'sops':t==='D'?'board':'plans');
 window.scrollTo(0,0);
 });
 };
 },'确认导入');
}
function notice({app,row,el,button,M,render}){
 if(!undo||undo.after!==localStorage.getItem(key)){undo=null;return;}
 app.prepend(row(el('strong','已新增 '+undo.total+' 项'),button('撤销本批导入',()=>{
 if(!undo||undo.after!==localStorage.getItem(key))throw Error('数据已变化，未撤销');
 M.write(undo.before);undo=null;window.dispatchEvent(new Event('app:datachange'));render();
 })));
}
function render(c){
 const {app,button,el,row}=c,search=el('input'),grid=el('div',undefined,'library-gallery'),nav=row();
 search.type='search';search.placeholder='搜索模板名称或步骤';let current='全部';
 function show(){
 grid.replaceChildren();
 for(const b of nav.children)b.setAttribute('aria-pressed',b.textContent===current);
 for(const p of presets){
 if(current!=='全部'&&p.cat!==current||![p.title,...p.items].join(' ').includes(search.value.trim()))continue;
 const card=el('article'),thumb=el('div',undefined,'preset-thumb');
 for(const item of p.items.slice(0,3))thumb.append(el('div',(p.type==='S'?'□ ':p.type==='M'?'↳ ':'· ')+item));
 card.append(thumb,el('small',p.cat+' / '+types[p.type]),el('h3',p.title),el('p',p.items.length+' 项 · '+p.items.slice(0,2).join('、')+'…'),button('预览并使用',()=>preview(c,p)));grid.append(card);
 }
 if(!grid.children.length)grid.append(el('p','未找到匹配模板'));
 }
 for(const cat of ['全部',...categories])nav.append(button(cat,()=>{current=cat;show();}));
 search.oninput=show;app.append(row(search),nav,grid);show();
}
window.PlanLibrary={render,notice};
})();
