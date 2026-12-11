(()=>{
 let cards=false;
 function dates(month){const n=new Date(Number(month.slice(0,4)),Number(month.slice(5)),0).getDate();return Array.from({length:n},(_,i)=>month+'-'+String(i+1).padStart(2,'0'));}
 function rule(h,d){return (h.history||[]).filter(x=>x.from<=d).sort((a,b)=>b.from.localeCompare(a.from))[0];}
 function due(h,d){const r=rule(h,d);return d>=h.start&&r?.status==='active'&&r.days.includes(new Date(d+'T12:00:00').getDay());}
 function create(db,o){const id=crypto.randomUUID();return db.habits[id]={...o,id,checks:{},history:[{from:o.start,status:'active',days:o.days||[0,1,2,3,4,5,6]}]};}
 function stats({db,month,today}){let total=0,checked=0,count=0;for(const h of Object.values(db.habits)){for(const d of dates(month))if(due(h,d)){if(h.checks[d])total++;if(d===today){count++;if(h.checks[d])checked++;}}}return {total,checked,due:count};}
 function render(c){const {app,db,month,today,el,row,button,form,field,write}=c,ds=dates(month);
 function revise(h,status,days){const from=today<h.start?h.start:today;h.history=h.history.filter(r=>r.from!==from);h.history.push({from,status,days});}
 function edit(h,initial=''){form(h?'编辑习惯':'新习惯',()=>{const title=field('习惯名称','text',h?.title||initial);title.required=true;const start=field('开始日期','date',h?.start||today);start.required=true;start.disabled=!!h;
 const r=h&&(rule(h,today)||h.history[0]),days='日一二三四五六'.split('').map((d,i)=>field('星期'+d,'checkbox',r?r.days.includes(i):true)),category=field('分类','text',h?.category),notes=field('备注','textarea',h?.notes);
 return ()=>{const chosen=days.flatMap((v,i)=>v.checked?[i]:[]);if(!chosen.length||!title.value.trim())throw Error('请填写名称并选择打卡日');const o={title:title.value.trim(),category:category.value,notes:notes.value};if(h){Object.assign(h,o);revise(h,r.status,chosen);}else create(db,{...o,start:start.value,days:chosen});};});}
 app.append(row(el('h2','习惯打卡'),button('+ 新习惯',()=>edit()),button(cards?'表格视图':'卡片视图',()=>{cards=!cards;c.render();})));
 const box=el('div',undefined,cards?'grid':'scroll-table'),table=el('table');if(!cards){box.append(table);const header=table.insertRow();header.append(el('th',month+' · 习惯'));for(const d of ds){const th=el('th',d.slice(8));th.append(el('small','日一二三四五六'[new Date(d+'T12:00:00').getDay()]));if(d===today)th.className='current-day';header.append(th);}}
 for(const h of Object.values(db.habits)){const planned=ds.filter(d=>due(h,d)),count=planned.filter(d=>h.checks[d]).length,r=rule(h,today)||h.history[0];const node=cards?el('article'):table.insertRow(),info=cards?node:node.insertCell();
 info.append(el('strong',h.title),el('small','　'+(planned.length?count+'/'+planned.length:'暂无计划')));const actions=row(button('编辑',()=>edit(h)),button(r.status==='active'?'暂停':'恢复',()=>{revise(h,r.status==='active'?'paused':'active',r.days);write();}),button('归档',()=>{revise(h,'archived',r.days);write();}),button('删除',()=>{if(confirm('删除习惯及全部历史打卡？')){delete db.habits[h.id];write();}}));const more=el('details');more.append(el('summary','管理'),actions);const bar=el('progress');bar.max=planned.length||1;bar.value=count;info.append(bar,el('small',{paused:'已暂停',archived:'已归档',active:''}[r.status]),more);
 const cells=cards?row():node;if(cards){node.append(cells);box.append(node);}
 for(const d of ds){const enabled=due(h,d),b=button((cards?d.slice(8)+' ':'')+(h.checks[d]?'✓':enabled?'□':'–'),()=>{if(h.checks[d])delete h.checks[d];else h.checks[d]=true;write();});b.disabled=!enabled||d>today;b.setAttribute('aria-label',h.title+' '+d);b.setAttribute('aria-pressed',String(!!h.checks[d]));(cards?cells:node.insertCell()).append(b);}
 }app.append(box);if(!Object.keys(db.habits).length)app.append(el('p','还没有习惯，可以从一项开始。'));for(const s of Object.values(db.sops||{}))app.append(button('从旧流程新建习惯 · '+s.title,()=>edit(null,s.title)));
 }
 window.PlanHabits={render,create,stats,dates};
})();
