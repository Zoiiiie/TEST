(()=>{
let mode='日历',selected='',filter='全部';
function render(c){const {app,data,db,M,month,today,el,row,button,form,field,write}=c,entries=M.entries(data),dates=PlanHabits.dates(month);
function edit(e,date=''){form(e?'编辑任务':'新建任务',()=>{const t=e?.task||M.task(''),name=field('任务名称','text',t.title);name.required=true;
const start=field('开始日期（可留空）','date',e?.date||date),end=field('结束日期','date',t.endDate),from=field('开始时间','time',t.time),to=field('结束时间','time',t.endTime),group=field('待办分组','select',e?.group||'work',{work:'工作',life:'生活'}),cat=field('分类','text',t.calendarCategory||''),notes=field('备注','textarea',t.notes),done=field('已完成','checkbox',t.done),goal=field('月度目标','select',t.monthlyGoalId||'',{'':'无',...Object.fromEntries(Object.values(db.monthGoals).map(g=>[g.id,g.month+' '+g.title]))});cat.setAttribute('list','category-list');
return ()=>{if(!name.value.trim()||(end.value&&(!start.value||end.value<start.value)))throw Error('请检查名称与日期范围。');if(!e||e.date!==start.value||e.group!==group.value){if(e)e.list.splice(e.list.indexOf(t),1);M.put(data,t,start.value,group.value);}Object.assign(t,{id:t.id||M.uuid(),title:name.value.trim(),endDate:end.value,time:from.value,endTime:to.value,calendarCategory:cat.value.trim(),notes:notes.value,monthlyGoalId:goal.value});M.change(t,done.checked?'done':t.done?'todo':M.status(t));};});}
function tasks(d){return entries.filter(e=>e.date&&e.date<=d&&d<=(e.task.endDate||e.date)).sort((a,b)=>(a.task.time||'99').localeCompare(b.task.time||'99'));}
function card(e,compact=false){const t=e.task,cb=el('input');cb.type='checkbox';cb.checked=!!t.done;cb.setAttribute('aria-label','完成 '+t.title);cb.onchange=()=>{M.change(t,cb.checked?'done':'todo');write();};const line=row(cb,button((t.time?t.time+'　':'')+(t.title||'未命名任务'),()=>edit(e)));line.classList.add('calendar-task');const colors=['#e6eadf','#e4eaf1','#eee2d9','#ede3ed','#dfebe8'];line.style.background=colors[Array.from(t.calendarCategory||e.group).reduce((n,s)=>n+s.codePointAt(0),0)%5];if(!compact)line.append(el('small',[e.date||'待安排',t.endDate,t.calendarCategory].filter(Boolean).join(' · ')),button('删除',()=>{if(confirm('从日历及每日待办删除此任务和子任务？')){M.cancelInstance(t,data);e.list.splice(e.list.indexOf(t),1);write();}}));return line;}
const choices=el('datalist');choices.id='category-list';for(const v of new Set(['工作','学习','生活','健康','其他',...entries.map(e=>e.task.calendarCategory).filter(Boolean)]))choices.append(new Option(v,v));app.append(choices,row(...['日历','待完成清单','全部任务'].map(v=>button(v,()=>{mode=v;c.render();})),button('+ 新任务',()=>edit(null,mode==='日历'?(selected.startsWith(month)?selected:today.startsWith(month)?today:dates[0]):''))));
if(mode!=='日历'){if(mode==='全部任务'){const sel=el('select');['全部','已完成','未完成'].forEach(v=>sel.add(new Option(v,v)));sel.value=filter;sel.onchange=()=>{filter=sel.value;c.render();};app.append(sel);}const list=entries.filter(e=>mode==='待完成清单'?!e.task.done:filter==='全部'||!!e.task.done===(filter==='已完成'));if(!list.length)app.append(el('p','暂无任务'));list.forEach(e=>app.append(card(e)));return;}
if(!selected.startsWith(month))selected=today.startsWith(month)?today:dates[0];
function openDay(d){
 selected=d;const dialog=el('dialog');dialog.className='day-sheet';dialog.setAttribute('aria-label',d+' 的任务');
 const list=tasks(d);dialog.append(el('small',list.length+' 项任务'));dialog.append(row(el('h2',d+' · 星期'+'日一二三四五六'[new Date(d+'T12:00:00').getDay()]),button('关闭',()=>dialog.close())));
 if(!list.length)dialog.append(el('p','当天暂无安排'));
 for(const e of list){const t=e.task;const check=el('input');check.type='checkbox';check.checked=t.done;check.setAttribute('aria-label','完成 '+t.title);check.onchange=()=>{dialog.close();M.change(t,check.checked?'done':'todo');write();};dialog.append(row(check,button((t.time?t.time+'　':'')+t.title,()=>{dialog.close();edit(e);})));if(t.notes)dialog.append(el('p',t.notes));}
 dialog.append(button('+ 新任务',()=>{dialog.close();edit(null,d);}));dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();
}
const wrap=el('div',undefined,'calendar-wrap'),grid=el('div',undefined,'calendar-grid');wrap.append(grid);app.append(wrap);
for(const name of '一二三四五六日')grid.append(el('strong',name));const off=(new Date(dates[0]+'T12:00:00').getDay()+6)%7;for(let i=0;i<off;i++)grid.append(el('div'));
for(const d of dates){const cell=el('div',undefined,'calendar-cell');if(d===today)cell.classList.add('today');cell.append(row(button(d.slice(8),()=>openDay(d)),button('+',()=>edit(null,d))));cell.onclick=ev=>{if(ev.target===cell)edit(null,d);};const list=tasks(d);list.slice(0,3).forEach(e=>cell.append(card(e,true)));if(list.length>3)cell.append(button('+'+(list.length-3)+' 项',()=>openDay(d)));grid.append(cell);}
app.append(el('h3',selected));const day=tasks(selected);if(!day.length)app.append(el('p','当天暂无安排'));day.forEach(e=>app.append(card(e)));
}
window.PlanCalendar={render};
})();
