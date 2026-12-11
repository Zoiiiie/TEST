(()=>{
  const shift=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10);
  const open=t=>!t.done&&!['cancel','archived','done'].includes(t.boardStatus);
  function eligible(t){return open(t)&&!t.sopInstance&&!t.due&&!t.deadline&&!t.fixedDate&&!t.endDate&&(t.children||[]).every(eligibleChild);}
  function eligibleChild(t){return !t.sopInstance&&!t.due&&!t.deadline&&!t.fixedDate&&!t.endDate&&(t.children||[]).every(eligibleChild);}
  function move(data,e,to,automatic=false){
    if(!e||!e.date||e.date===to||!/^\d{4}-\d\d-\d\d$/.test(to))return;
    const t=e.task;t.id||=('old:'+e.date+':'+e.group+':'+PlanModel.entries(data).filter(x=>x.date===e.date&&x.group===e.group).findIndex(x=>x.task===t));const all=PlanModel.entries(data);
    function parentIn(list){for(const item of list||[]){if(item.children===e.list)return item;const found=parentIn(item.children);if(found)return found;}}const parent=parentIn(data[e.date]?.[e.group]);if(parent&&!parent.id)parent.id=crypto.randomUUID();
    const event={id:[t.id,e.date,to,(t.dateChanges||[]).length].join('|'),from:e.date,to,parentId:parent?.id||null,index:e.list.indexOf(t),group:e.group,oldEnd:t.endDate||'',automatic};
    if(t.endDate)t.endDate=shift(to,(Date.parse(t.endDate)-Date.parse(e.date))/86400000);
    PlanModel.schedule(data,e,to);(t.dateChanges??=[]).push(event);
  }
  function undo(data,e){
    const t=e.task,h=t.dateChanges.at(-1);if(e.date!==h.to)return;
    function find(list){for(const x of list||[]){if(h.parentId&&x.id===h.parentId)return x;const ch=find(x.children);if(ch)return ch;}}const target=find(data[h.from]?.[h.group||e.group]);
    e.list.splice(e.list.indexOf(t),1);
    const day=data[h.from]??={work:[],life:[]},list=target?.children||(day[h.group||e.group]??=[]);
    list.splice(Math.min(h.index??list.length,list.length),0,t);if(h.oldEnd!==undefined)t.endDate=h.oldEnd;t.dateChanges.pop();
  }
  function auto(data,current){
    const meta=data['@plans-v2'];if(!meta?.autoCarry||meta.lastCarry===current)return false;
    const previous=shift(current,-1),candidates=PlanModel.entries(data).filter(e=>e.date===previous&&eligible(e.task));
    for(const e of candidates){
      const live=PlanModel.entries(data).find(x=>x.task===e.task);
      if(live?.date===previous)move(data,live,current,true);
    }
    meta.lastCarry=current;return true;
  }
  function section(data,date,current,save){
    const previous=shift(current,-1),meta=PlanModel.store(data),root=document.createElement('div'),entries=PlanModel.entries(data);
    const el=(tag,s)=>{const x=document.createElement(tag);x.textContent=s||'';return x;};
    const btn=(s,fn)=>{const b=el('button',s);b.className='btn';b.type='button';b.onclick=fn;return b;};
    for(const e of entries){const history=e.task.dateChanges||[];for(const h of history.filter(x=>x.from===date)){const line=el('p',e.task.title+' · 已迁移至 '+h.to);if(history.at(-1)===h&&e.date===h.to)line.append(btn('撤销迁移',()=>{undo(data,e);save();}));root.append(line);}}
    if(date!==current)return root;
    const list=entries.filter(e=>e.date===previous&&open(e.task)&&!e.task.sopInstance),d=el('details'),s=el('summary','前一天未完成任务 · '+list.length);d.append(s);
    const chosen=new Set(),dest=el('input');dest.type='date';dest.value=current;dest.setAttribute('aria-label','迁移目标日期');
    function batch(items,to){if(!to||to===previous)return;const active=new Set(items.map(e=>e.task));const nested=new Set();function mark(t){for(const ch of t.children||[]){nested.add(ch);mark(ch);}}active.forEach(mark);for(const e of items)if(!nested.has(e.task))move(data,e,to);save();}
    for(const e of list){const label=el('label',e.task.title),cb=el('input');cb.type='checkbox';cb.onchange=()=>cb.checked?chosen.add(e):chosen.delete(e);label.prepend(cb);d.append(label,btn('移至今天',()=>batch([e],current)));}
    d.append(dest,btn('迁移所选',()=>batch([...chosen],dest.value)),btn('所选顺延至明天',()=>batch([...chosen],shift(current,1))),btn('全部移至今天',()=>batch(list,current)));
    const auto=el('label','自动顺延昨日未完成任务'),check=el('input');check.type='checkbox';check.checked=!!meta.autoCarry;check.onchange=()=>{meta.autoCarry=check.checked;save();};auto.prepend(check);d.append(auto);root.prepend(d);
    return root;
  }
  window.DailyCarry={move,undo,section,auto};
})();
