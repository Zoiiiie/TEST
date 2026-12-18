(()=>{
  const shift=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10);
  const open=t=>!Object.keys(t.continuedTo||{}).length&&!t.done&&!['cancel','archived','done'].includes(t.boardStatus);
  function eligible(t){return open(t)&&!t.sopInstance&&!t.due&&!t.deadline&&!t.fixedDate&&!t.endDate&&(t.children||[]).every(eligibleChild);}
  function eligibleChild(t){return !t.sopInstance&&!t.due&&!t.deadline&&!t.fixedDate&&!t.endDate&&(t.children||[]).every(eligibleChild);}
  function move(data,e,to,automatic=false){
    if(!e||!e.date||e.date===to||!/^\d{4}-\d\d-\d\d$/.test(to))return;
    const t=e.task;t.id||=('old:'+e.date+':'+e.group+':'+PlanModel.entries(data).filter(x=>x.date===e.date&&x.group===e.group).findIndex(x=>x.task===t));const all=PlanModel.entries(data);
    function parentIn(list){for(const item of list||[]){if(item.children===e.list)return item;const found=parentIn(item.children);if(found)return found;}}const parent=parentIn(data[e.date]?.[e.group]);if(parent&&!parent.id)parent.id=crypto.randomUUID();
    const event={id:[t.id,e.date,to,(t.dateChanges||[]).length].join('|'),from:e.date,to,parentId:parent?.id||null,index:e.list.indexOf(t),group:e.group,at:new Date().toISOString(),oldEnd:t.endDate||'',automatic};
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
    const previous=shift(current,-1),candidates=PlanModel.entries(data).filter(e=>e.date===previous&&e.task.allowCarry&&eligible(e.task));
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
    const trail=el('details');trail.append(el('summary','查看迁移历史'));
    for(const e of entries){const history=e.task.dateChanges||[];for(const h of history.filter(x=>x.from===date)){const line=el('p',e.task.title+' · 已迁移至 '+h.to+(h.at?' · '+new Date(h.at).toLocaleString('zh-CN'):''));if(history.at(-1)===h&&e.date===h.to)line.append(btn('撤销迁移',()=>{undo(data,e);save();}));trail.append(line);}}if(trail.children.length>1)root.append(trail);
    const list=entries.filter(e=>e.date&&e.date<date&&open(e.task)&&!e.task.sopInstance);
    const d=el('details'),s=el('summary','历史未完成任务 · '+list.length);d.append(s);root.append(d);
    if(!list.length){d.append(el('p','没有符合条件的历史任务。'));return root;}
    const selected=new Set(),filter=el('select'),dest=el('input'),items=el('div');dest.type='date';dest.value=date;dest.setAttribute('aria-label','迁移目标日期');filter.setAttribute('aria-label','原日期筛选');
    filter.add(new Option('全部原日期',''));const days=[...new Set(list.map(e=>e.date))].sort().reverse();days.forEach(v=>filter.add(new Option(v,v)));
    const commit=btn('迁移所选',()=>{const targets=[...selected].filter(e=>e.date!==dest.value);if(!targets.length||!dest.value||!confirm('将选中的 '+targets.length+' 项移至 '+dest.value+'？'))return;
      const children=new Set();const walk=t=>{for(const c of t.children||[]){children.add(c);walk(c);}};targets.forEach(e=>walk(e.task));for(const e of targets)if(!children.has(e.task))move(data,e,dest.value);save();});
    function update(){commit.disabled=!dest.value||![...selected].some(e=>e.date!==dest.value);commit.textContent='迁移所选（'+selected.size+'）';}
    function draw(){items.replaceChildren();for(const day of days.filter(x=>!filter.value||filter.value===x)){items.append(el('h4',day));for(const e of list.filter(x=>x.date===day)){const label=el('label',e.task.title),cb=el('input');cb.type='checkbox';cb.checked=selected.has(e);cb.onchange=()=>{if(cb.checked)selected.add(e);else selected.delete(e);update();};label.prepend(cb);items.append(label);}}update();}
    filter.onchange=()=>{selected.clear();draw();};dest.onchange=update;d.append(filter,btn('全选',()=>{list.filter(e=>!filter.value||e.date===filter.value).forEach(e=>selected.add(e));draw();}),btn('取消全选',()=>{selected.clear();draw();}),items);
    for(const [label,value] of [['当前查看日',date],['今天',current],['明天',shift(current,1)]])d.append(btn(label,()=>{dest.value=value;update();}));
    d.append(dest,commit);draw();
    const auto=el('label','自动顺延昨日未完成任务'),check=el('input');check.type='checkbox';check.checked=!!meta.autoCarry;check.onchange=()=>{meta.autoCarry=check.checked;save();};auto.prepend(check);d.append(auto);
    return root;
  }
  window.DailyCarry={move,undo,section,auto};
})();
