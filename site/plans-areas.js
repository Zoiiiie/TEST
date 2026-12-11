(()=>{
  const drafts=new Map(), saved=new Set();
  let mode='人生看板';
  const fields={domain:'一级板块',sub:'二级板块',review:'上年度回顾 / 现状',direction:'本年度方向与调整'};
  window.addEventListener('beforeunload',e=>{
    if(drafts.size){e.preventDefault();e.returnValue='';}
  });
  function view(ctx,stored,defaults,goals,complete){
    const {year,el,row,button,saveAreas}=ctx;
    const account=()=>localStorage.getItem('daily-map-account-user-v1')||'';
    const owner=account(),key=JSON.stringify([owner,year]);
    const draft=drafts.get(key)||{expected:JSON.stringify(stored),rows:structuredClone(stored??defaults.flatMap(([domain,...subs])=>subs.map(sub=>({domain,sub,review:'',direction:''}))))};
    const rows=draft.rows;
    rows.forEach(item=>{item.id??=crypto.randomUUID();});
    const root=el('div',undefined,'areas-workspace'),content=el('div'),status=el('small');
    status.setAttribute('role','status');
    status.textContent=drafts.has(key)?'保存失败 · 草稿已保留':saved.has(key)?'已保存到本机':'';
    let editing='',focusField='sub';
    function save(manual=false){
      status.textContent='保存中';
      drafts.set(key,draft);
      try{
        if(account()!==owner)throw Error('账号已切换');
        saveAreas(year,structuredClone(rows),draft.expected);
        draft.expected=JSON.stringify(rows);drafts.delete(key);saved.add(key);status.textContent='已保存到本机';
        return true;
      }catch(err){
        if(manual===true && err.areaConflict && confirm('另一设备修改了本年度的人生板块。确认用当前打开的整份板块规划替换该版本？取消可保留当前草稿。')){draft.expected=err.current;return save();}
        status.textContent='保存失败 · '+err.message;return false;}
    }
    function start(item,field){editing=item.id;focusField=field;draw();content.querySelector('[data-edit="'+field+'"]')?.focus();}
    function menu(item){
      const menu=el('details',undefined,'area-menu'),summary=el('summary','⋯');summary.setAttribute('aria-label','板块操作');menu.append(summary);
      const group=rows.filter(x=>x.domain===item.domain);
      for(const [label,step] of [['上移',-1],['下移',1]]){
        const other=group[group.indexOf(item)+step],b=button(label,()=>{const a=rows.indexOf(item),b=rows.indexOf(other);[rows[a],rows[b]]=[rows[b],rows[a]];save();draw();});b.disabled=!other;menu.append(b);
      }
      menu.append(button('删除',()=>{if(confirm('删除这个人生板块及其规划内容？')){rows.splice(rows.indexOf(item),1);save();draw();}}));return menu;
    }
    function editor(item){
      const box=el('div',undefined,'area-editor');
      for(const [k,label] of Object.entries(fields)){
        const wrap=el('label',label),input=el(k==='sub'||k==='domain'?'input':'textarea');input.dataset.edit=k;input.value=item[k]||'';
        input.oninput=()=>{item[k]=input.value;save();};wrap.append(input);box.append(wrap);
      }
      if(goals.length){const choices=el('details');choices.append(el('summary','关联年度目标'));for(const goal of goals){const wrap=el('label',goal.title),cb=el('input');cb.type='checkbox';cb.checked=(item.goalIds||[]).includes(goal.id);cb.onchange=()=>{const ids=new Set(item.goalIds||[]);if(cb.checked)ids.add(goal.id);else ids.delete(goal.id);item.goalIds=[...ids];save();};wrap.prepend(cb);choices.append(wrap);}box.append(choices);}
      box.append(button('完成编辑',()=>{if(save()){editing='';draw();}}));return box;
    }
    function draw(){
      content.replaceChildren();
      if(editing){const item=rows.find(x=>x.id===editing);if(item){content.append(editor(item));return;}}
      const board=mode==='人生看板',grid=el('div',undefined,board?'area-groups':'area-tables');
      for(const domain of new Set(rows.map(x=>x.domain))){
        const group=el('section',undefined,'area-group');group.append(el('h3',domain||'未分类'));grid.append(group);
        const table=el('table');if(!board){const tr=table.insertRow();['二级板块','上年度回顾 / 现状','本年度方向与调整','操作'].forEach(t=>tr.append(el('th',t)));group.append(table);}
        for(const item of rows.filter(x=>x.domain===domain)){
          if(!board){const tr=table.insertRow();for(const k of ['sub','review','direction'])tr.insertCell().append(button(item[k]||'点击填写',()=>start(item,k)));tr.insertCell().append(menu(item));continue;}
          const card=el('article'),detail=el('details'),heading=el('summary',item.sub||'未命名板块');
          detail.append(heading,el('p','上年度回顾 / 现状'),el('div',item.review||'尚未填写'),el('p','本年度方向与调整'),el('div',item.direction||'尚未填写'));
          card.append(detail,el('p',item.direction||'尚未填写本年度方向','area-excerpt'));
          const links=goals.filter(g=>(item.goalIds||[]).includes(g.id));
          if(links.length){card.append(el('small','关联年度目标 · '+links.length+' 项'));for(const g of links){const refs=Object.values(ctx.db.monthGoals).filter(v=>v.annualId===g.id&&!v.archived);const pct=g.mode==='linked'?(refs.length?Math.round(100*refs.filter(complete).length/refs.length)+'%':'暂无进度'):(g.progress||0)+'%';card.append(el('small',g.title+' · '+pct));}}
          card.append(row(button('编辑',()=>start(item,'sub')),menu(item)));group.append(card);
        }
      }
      content.append(grid);
    }
    const bar=row(...['人生看板','规划表格'].map(v=>button(v,()=>{mode=v;editing='';draw();})),button('新增板块',()=>{const item={id:crypto.randomUUID(),domain:'',sub:'',review:'',direction:''};rows.push(item);save();start(item,'domain');}),status,button('保存板块',()=>save(true)));
    bar.classList.add('areas-bar');root.append(bar,content);draw();return root;
  }
  window.PlanAreas={view};
})();
