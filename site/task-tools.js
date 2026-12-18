(()=>{
  let undo;
  const targets=new WeakMap();
  const contains=(t,v)=>t===v||(t.children||[]).some(child=>contains(child,v));
  function manual(list,on){
    const order=on?chronological(list):list;
    order.forEach((item,i)=>{if(on)item.manualRank=i;else delete item.manualRank;});
  }
  function move(item,list,dest,where){
    if(!dest||!list.includes(item)||contains(item,dest.item)||dest.date!==selectedDate)return;
    const target=where==='child'?dest.item.children:dest.list;
    const before=structuredClone(records);
    list.splice(list.indexOf(item),1);
    item.type=where==='child'||(where!=='group'&&dest.item.type==='subtask')?'subtask':'task';
    if(where==='before'||where==='after'){
      const ordered=chronological(target);
      ordered.splice(ordered.indexOf(dest.item)+(where==='after'?1:0),0,item);
      target.splice(0,target.length,...ordered);
      target.forEach((v,i)=>v.manualRank=i);
    }else{
      delete item.manualRank;
      if(target.some(v=>v.manualRank!=null))item.manualRank=target.length;
      target.push(item);
    }
    undo={before,after:JSON.stringify(records),date:selectedDate};
    save();
  }
  function tools(heading,date){
    if(undo?.date===date)heading.append(button('撤销移动','btn',()=>{
      if(JSON.stringify(records)!==undo.after)return alert('移动后内容已有变化，已保留后续修改。');
      records=undo.before;undo=null;save();
    }));
  }
  function group(node,list){targets.set(node,{date:selectedDate,list});}
  function attach(item,list,node,menu){
    targets.set(node,{date:selectedDate,list,item});
    const handle=button('⠿','grip',()=>choose(),'移动 '+item.title);
    handle.title='拖动调整层级，或点击选择位置';node.prepend(handle);
    function choose(){
      const dialog=element('dialog','move-picker'),select=element('select'),choices=[];
      function option(text,dest,where){select.add(new Option(text,choices.length));choices.push({dest,where});}
      for(const [group,title] of Object.entries(groups)){
        const roots=records[selectedDate][group];
        option(title+' · 一级任务',{date:selectedDate,list:roots},'group');
        function walk(nodes,prefix){
          for(const t of chronological(nodes)){
            if(contains(item,t))continue;
            const dest={date:selectedDate,list:nodes,item:t};
            option(prefix+t.title+' · 作为子任务',dest,'child');
            option(prefix+t.title+' · 插在前面',dest,'before');
            option(prefix+t.title+' · 插在后面',dest,'after');
            walk(t.children||[],prefix+'　');
          }
        }
        walk(roots,title+' / ');
      }
      select.setAttribute('aria-label','移动位置');
      dialog.append(element('h3','','移动到…'),select,button('取消','btn',()=>dialog.close()),button('确认移动','btn primary',()=>{
        const {dest,where}=choices[select.value];dialog.close();move(item,list,dest,where);
      }));
      dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();
    }
    let drag,over,where,suppress=false;
    function clear(){if(over)delete over.dataset.drop;over=null;}
    handle.onpointerdown=e=>{
      if(e.button||e.pointerType==='touch')return;
      suppress=false;drag={x:e.clientX,y:e.clientY};handle.setPointerCapture(e.pointerId);
    };
    handle.onpointermove=e=>{
      if(!drag||Math.hypot(drag.x-e.clientX,drag.y-e.clientY)<5)return;
      suppress=true;clear();
      const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest('.node');
      const dest=targets.get(hit);
      if(!dest||contains(item,dest.item))return;
      const r=hit.getBoundingClientRect();
      where=!dest.item?'group':e.clientX>r.left+r.width*.7?'child':e.clientY<r.top+r.height/2?'before':'after';
      over=hit;hit.dataset.drop=where;
    };
    handle.onpointerup=()=>{
      const dest=targets.get(over);clear();drag=null;
      if(dest)move(item,list,dest,where);
    };
    handle.onlostpointercapture=handle.onpointercancel=()=>{clear();drag=null;};
    handle.onclick=e=>{if(!suppress||!e.detail)choose();suppress=false;};
    const summary=menu.querySelector('summary'),panel=element('div','task-actions');
    summary.title='更多操作';summary.setAttribute('aria-label','更多操作');
    const remove=[...menu.querySelectorAll('button')].find(b=>b.textContent==='删除');
    for(const n of [...menu.children])if(n!==summary)panel.append(n);
    panel.append(button('移动到…','btn',choose));
    if(list.some(v=>v.manualRank!=null))panel.append(button('手动排序 · 恢复时间顺序','btn',()=>{manual(list,false);save();}));
    if(!item.done&&!item.sopInstance&&selectedDate<today())panel.append(button('从今天继续','btn',()=>DailyView.resume(item,today())));
    remove.classList.add('danger');panel.append(remove);menu.append(panel);node.append(menu);
    if('showPopover' in panel){
      panel.popover='auto';
      panel.ontoggle=()=>{if(!panel.matches(':popover-open'))menu.open=false;};
      menu.ontoggle=()=>{
        if(!menu.isConnected)return;
        if(!menu.open){panel.hidePopover();return;}
        panel.showPopover();
        const r=summary.getBoundingClientRect();
        panel.style.left=Math.max(8,Math.min(innerWidth-panel.offsetWidth-8,r.right-panel.offsetWidth))+'px';
        panel.style.top=Math.max(8,Math.min(innerHeight-panel.offsetHeight-8,r.bottom+4))+'px';
      };
    }
    panel.addEventListener('click',e=>{if(e.target.closest('button'))menu.open=false;});
  }
  window.TaskTools={attach,group,tools};
})();
