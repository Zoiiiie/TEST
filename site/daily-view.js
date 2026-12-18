(()=>{
  const entries=()=>PlanModel.entries(records);
  const active=t=>!t.done&&!t.sopInstance&&!['archived','cancel','done'].includes(t.boardStatus);
  const instance=(series,date)=>'run:'+series+':'+date;
  function show(date,id){
    selectDate(date);
    requestAnimationFrame(()=>{
      const node=document.querySelector('[data-execution="'+CSS.escape(id)+'"]');
      node?.focus({preventScroll:true});
      node?.scrollIntoView({block:'center',inline:'center'});
    });
  }
  function commit(next,date,id){
    const before=records;
    if(localStorage.getItem(key)!==storedTasks)return alert('本机已有更新，请重新载入最新任务后再接续。');
    records=next;
    if(!save(false)){
      records=before;
      byId('editor').close();
      const retryBase=JSON.stringify(before);
      byId('status').replaceChildren('保存失败，接续变更尚未应用。',button('重试保存','btn',()=>{if(JSON.stringify(records)!==retryBase)return alert('数据已变化，请从原任务重新接续。');commit(next,date,id);}));
      return;
    }
    byId('editor').close();
    show(date,id);
  }
  function resume(item,date){
    const next=structuredClone(records),all=PlanModel.entries(next);
    const position=entries().findIndex(e=>e.task===item);
    const source=position>=0?all[position]:all.find(e=>item?.id&&e.task.id===item.id);
    if(byId('editor').open&&draft.base!==localStorage.getItem(key))return alert('任务已有更新，请重新打开后再接续。');
    if(!source||!date||date<=source.date||!active(item))return alert('请选择原日期之后的日期及未完成的普通任务。');
    const parent=all.find(e=>e.task.children===source.list)?.task;
    const finished=[...(item.priorDone||[])];
    const target=new Map(all.filter(e=>e.date===date).map(e=>[e.task.gardenSeries||e.task.id,e]));
    function copy(t,parentTitle){
      if(t.done){finished.push(t.title);return null;}
      if(!active(t))return null;
      t.id||='legacy:'+source.date+':'+source.group+':'+all.findIndex(e=>e.task===t);
      t.gardenSeries||=t.id;
      const existing=target.get(t.gardenSeries);
      if(existing)return null;
      let id=instance(t.gardenSeries,date);
      let suffix=0;
      while(all.some(e=>e.task.id===id))id=instance(t.gardenSeries,date)+'-'+(++suffix);
      (t.continuedTo??={})[date]=id;
      const children=(t.children||[]).map(child=>copy(child,t.title)).filter(Boolean);
      const run={...t,id,children,boardStatus:'todo',time:'',endTime:'',sourceDate:source.date,sourceId:t.id,parentTitle:parentTitle||'',dateChanges:[]};
      delete run.continuedTo;
      if(run.endDate){run.deadline??=run.endDate;delete run.endDate;}
      return run;
    }
    const existing=target.get(item.gardenSeries||item.id);
    if(existing){byId('editor').close();return show(date,existing.task.id);}
    if(window.flowBackupFailed)return alert('本机空间不足，未完成升级前备份。请先导出个人数据。');
    if(!confirm('接续「'+item.title+'」至 '+date+'？原记录及截止日期保留，具体时段可重新安排。'))return;
    const run=copy(source.task,parent?.title);
    run.priorDone=finished;
    PlanModel.put(next,run,date,source.group);
    commit(next,date,run.id);
  }
  function undo(item){
    if(!confirm('撤销这次接续会移除该执行实例及其后续编辑和子任务。确认继续？'))return;
    const next=structuredClone(records),all=PlanModel.entries(next);
    const e=all.find(x=>x.task.id===item.id);
    function detach(t){
      if(Object.keys(t.continuedTo||{}).length)throw Error('请先撤销后续接续。');
      const origin=all.find(x=>x.task.id===t.sourceId)?.task;
      if(origin?.continuedTo)for(const [date,id] of Object.entries(origin.continuedTo))if(id===t.id)delete origin.continuedTo[date];
      t.children?.forEach(detach);
    }
    try{detach(e.task);}catch(err){return alert(err.message);}
    e.list.splice(e.list.indexOf(e.task),1);
    commit(next,item.sourceDate,item.sourceId);
  }
  function decorate(t,node,content,ops){
    if(t.id)node.dataset.execution=t.id;
    const jump=(label,date,id)=>content.append(button(label+' '+date.slice(5),'trace',()=>{
      const found=entries().find(e=>e.task.id===id);
      if(found)show(found.date,id);
      else alert('关联执行记录已移除。');
    }));
    if(t.parentTitle)content.append(element('small','',t.parentTitle));
    if(t.deadline)content.append(element('small','','截止 '+t.deadline));
    if(t.sourceDate){
      jump('接续自',t.sourceDate,t.sourceId);
      if(!Object.keys(t.continuedTo||{}).length&&entries().some(e=>e.task===t&&e.list===records[e.date]?.[e.group]))ops.append(button('撤销接续','btn',()=>undo(t)));
    }
    for(const [date,id] of Object.entries(t.continuedTo||{}))jump('已接续至',date,id);
    if(t.priorDone?.length){
      const d=element('details');d.append(element('summary','','此前已完成 · '+t.priorDone.length));
      for(const title of t.priorDone)d.append(element('small','','✓ '+title));
      content.append(d);
    }
    if(t.goalRef){
      const g=PlanModel.rootGoal(records,t.goalRef);
      if(g){const a=element('a','trace',g.title);a.href='plans.html?goal='+encodeURIComponent(g.id)+'&kind='+(g.month?'month':'year')+'#plans';content.append(a);}
    }
    if(active(t)){
      const date=element('input');date.type='date';date.value=today();date.setAttribute('aria-label','接续日期');
      ops.append(date,button('明天','btn',()=>date.value=new Date(Date.parse(today())+86400000).toISOString().slice(0,10)),button('继续到指定日期','btn',()=>resume(t,date.value)));
    }
  }
  const positions=new Map();
  function viewport(canvas,date,heading){
    const old=document.querySelector('.daily-day .canvas');
    if(old)positions.set(old.closest('.daily-day').dataset.date,[old.scrollLeft,old.scrollTop]);
    requestAnimationFrame(()=>canvas.scrollTo(...(positions.get(date)||[0,0])));
    const wide=button(dailyDesk.classList.contains('wide')?'退出宽屏':'宽屏','btn',()=>{
      wide.textContent=dailyDesk.classList.toggle('wide')?'退出宽屏':'宽屏';
    });
    heading.append(button('回到起点','btn',()=>canvas.scrollTo(0,0)),wide);
    let drag;
    canvas.onpointerdown=e=>{
      if(e.pointerType!=='mouse'||e.button!==0||!e.target.matches('.canvas,.map,.branches,.branch,.children,.subtree'))return;
      drag={x:e.clientX,y:e.clientY,left:canvas.scrollLeft,top:canvas.scrollTop};
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove=e=>{
      if(!drag)return;
      const dx=drag.x-e.clientX,dy=drag.y-e.clientY;
      if(Math.hypot(dx,dy)<4)return;
      canvas.classList.add('dragging');canvas.scrollTo(drag.left+dx,drag.top+dy);
    };
    canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>{drag=null;canvas.classList.remove('dragging');};
  }
  window.DailyView={resume,decorate,viewport,show};
})();
