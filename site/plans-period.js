(() => {
  'use strict';
  const lifeDomains = [
    ['健康 Health', '身体健康 Physical', '心理状态 Mental', '心智成长 Mind'],
    ['关系 Relationship', '亲密关系 Romance', '家庭 Family', '朋友 Friend'],
    ['工作 Work', '职业发展 Mission', '财务 Money', '学习成长 Growth'],
    ['生活 Life', '兴趣与快乐 Joy', '时间安排 Time', '居住环境 Environment']
  ];
  let selected = 'month';
  const tableViews={year:false,month:false};
  const expanded = new Map();
  const uid = () => crypto.randomUUID();
  const complete = g => g.type === 'count' ? Number(g.actual || 0) >= Number(g.target || 1) : Boolean(g.done);
  const fraction = g => g.type === 'count' ? Math.round(100 * Number(g.actual || 0) / Number(g.target || 1)) : complete(g) ? 100 : 0;
  function render(ctx) {
    const {app, db, data, M, month, year, today, el, row, button, field, form, write, go} = ctx;
    db.years ??= {}; db.months ??= {}; db.yearGoals ??= {}; db.monthGoals ??= {};
    const y = db.years[year] || {}, m = db.months[month] || {};
    const persistYear = () => db.years[year] ??= y;
    const persistMonth = () => db.months[month] ??= m;
    const annualGoals = Object.values(db.yearGoals).filter(g => String(g.year) === year);
    const goals = Object.values(db.monthGoals).filter(g => g.month === month);
    const activeGoals = goals.filter(g => !g.archived);
    const monthlyTasks = M.entries(data).filter(e => {
      const start = e.date;
      if (!start) return false;
      const end = e.task.endDate || start;
      return start.slice(0,7) <= month && end.slice(0,7) >= month;
    });
    function section(title, key, open, content) {
      const details = el('details',undefined,'period-section');
      details.open = expanded.get(key) ?? open;
      details.ontoggle = () => { if (details.isConnected) expanded.set(key,details.open); };
      details.append(el('summary',title),content);
      return details;
    }
    function panel(title) {
      const card = el('article'); card.append(el('h3',title)); return card;
    }
    function editor(label, value, save, single=false) {
      const wrap = el('label',label);
      const input = el(single?'input':'textarea');
      input.value = value ?? '';
      input.addEventListener('change',() => { save(input.value);write(); });
      wrap.append(input);return wrap;
    }
    function removeQuestion(text, fn) {
      if (confirm(text)) {fn();write();}
    }
    function goalBar(value) {
      const p = el('progress');p.max=100;p.value=Math.min(100,Math.max(0,value));p.setAttribute('aria-label','完成进度');return p;
    }
    function grouped(parent,list,annualMode){
      const view=annualMode?'year':'month',doc=annualMode?persistYear:persistMonth;
      const current=annualMode?y:m, defaultNames=annualMode?['职业事业','学习成长','身心健康','人际关系','生活兴趣','财务']:[], names=new Set([...(current.categories||defaultNames),...list.map(g=>g.category||'未分类')]);
      const groupMap=new Map(),edit=annualMode?yearlyForm:goalForm;
      const toolbar=row(button(tableViews[view]?'卡片看板':'目标汇总表',()=>{tableViews[view]=!tableViews[view];ctx.render();}),button('新增分类',()=>manage('')));
      parent.append(toolbar);
      function manage(old){form(old?'管理分类':'新增分类',()=>{const n=field('分类名称','text',old);if(!old)n.required=true;
        return ()=>{const name=n.value.trim();if(old===name)return;const groups=new Set(doc().categories||defaultNames);groups.delete(old);if(name)groups.add(name);doc().categories=[...groups];for(const g of list)if((g.category||'未分类')===old)g.category=name;};});}
      for(const name of names){const block=el('details',undefined,'goal-group');block.open=expanded.get(view+name)??list.some(g=>(g.category||'未分类')===name);block.ontoggle=()=>{if(block.isConnected)expanded.set(view+name,block.open);};
        const members=list.filter(g=>(g.category||'未分类')===name),title=el('summary',name+' · '+members.length+' 项');block.append(title,row(button('＋ 目标',()=>edit(null,null,name)),button('管理分类',()=>manage(name))));
        const grid=el('div',undefined,'goal-board'),wrap=el('div',undefined,'goal-table'),table=el('table');wrap.append(table);const header=table.insertRow();for(const t of ['目标名称','分类','完成状态','当前 / 目标','进度','截止日期','操作'])header.append(el('th',t));
        block.append(tableViews[view]?wrap:grid);parent.append(block);groupMap.set(name,{grid,table});}
      return (g,card,pct,amount)=>{const group=groupMap.get(g.category||'未分类');if(!tableViews[view]){group.grid.append(card);return;}const tr=group.table.insertRow();tr.insertCell().append(button(g.title,()=>edit(g)));for(const t of [g.category||'未分类',g.archived?'已归档':pct>=100?'已完成':'进行中',amount||'—'])tr.insertCell().textContent=t;const cell=tr.insertCell();if(pct!=null)cell.append(el('span',pct+'% '),goalBar(pct));else cell.textContent='暂无进度';tr.insertCell().textContent=g.date||'—';tr.insertCell().append(button('编辑',()=>edit(g)));};
    }
    function goalForm(goal, wish,categoryName='') {
      form(goal?'编辑月度目标':'新建月度目标',() => {
        const title=field('目标名称','text',goal?.title || wish?.title || ''); title.required=true;
        const date=field('目标月份','month',goal?.month || month);date.required=true;
        const category=field('分类（可选）','text',goal?.category || categoryName);
        const type=field('类型','select',goal?.type || 'check',{check:'完成型',count:'数量型'});
        const target=field('目标数量','number',goal?.target ?? 1);
        const actual=field('实际完成数','number',goal?.actual ?? 0);
        const unit=field('单位（可选）','text',goal?.unit || '');
        target.min='0.000001'; target.step=actual.step='any';actual.min=0;
        const done=field('已完成','checkbox',goal?.done);
        function adjust(){for(const f of [target,actual,unit]){f.parentElement.hidden=type.value!=='count';f.disabled=type.value!=='count';}done.parentElement.hidden=type.value==='count';target.required=actual.required=type.value==='count';}
        type.onchange=adjust;adjust();
        const annual=field('关联年度目标（可选）','select','','');
        function annualOptions(){
          const previous=annual.value||goal?.annualId||'';
          annual.replaceChildren(new Option('不关联',''));
          for(const a of Object.values(db.yearGoals).filter(a=>String(a.year)===date.value.slice(0,4))) annual.add(new Option(a.title,a.id));
          if([...annual.options].some(o=>o.value===previous))annual.value=previous;
        }
        date.onchange=annualOptions;annualOptions();
        const deadline=field('截止日期','date',goal?.date||'');const notes=field('备注（可选）','textarea',goal?.notes || (wish?[wish.reason,wish.how].filter(Boolean).join('\n'):''));
        return () => {
          const name=title.value.trim(); if(!name)throw Error('请填写目标名称。');
          if(type.value==='count'&&(!(Number(target.value)>0)||Number(actual.value)<0))throw Error('目标数量应大于零，实际完成数不能为负。');
          if(goal && goal.month!==date.value && !confirm('将目标移至 '+date.value+'？原月份的重点引用将解除。'))return;
          if(goal && goal.month!==date.value)dropTopReferences(goal.id);
          const id=goal?.id || uid();
          db.monthGoals[id]={...goal,id,title:name,date:deadline.value,month:date.value,type:type.value,target:Number(target.value)||1,actual:Number(actual.value)||0,unit:unit.value.trim(),done:done.checked,category:category.value.trim(),annualId:annual.value,notes:notes.value.trim(),archived:goal?.archived||false};
          if(wish){persistYear();wish.converted={type:'month',id};}
        };
      });
    }
    function dropTopReferences(id){
      for(const monthDoc of Object.values(db.months))if(monthDoc.top) monthDoc.top=monthDoc.top.filter(t=>t.type!=='goal'||t.ref!==id);
    }
    function yearlyForm(goal,wish,categoryName=''){
      form(goal?'编辑年度目标':'新建年度目标',()=>{
        const title=field('目标名称','text',goal?.title||wish?.title||'');title.required=true;
        const date=field('目标日期（可选）','date',goal?.date||'');
        const category=field('分类','text',goal?.category||categoryName);const standard=field('完成标准','textarea',goal?.standard||wish?.how||'');
        const mode=field('进度来源','select',goal?.mode||'manual',{manual:'手动填写百分比',linked:'按关联月目标的完成数统计'});
        const progress=field('手动进度（0–100%）','number',goal?.progress??0);progress.min=0;progress.max=100;
        const syncMode=()=>{progress.parentElement.hidden=mode.value!=='manual';progress.disabled=mode.value!=='manual';};mode.onchange=syncMode;syncMode();
        const available=Object.values(db.monthGoals).filter(g=>g.month?.startsWith(year+'-')&&!g.archived&&(!g.annualId||g.annualId===goal?.id));
        const refs=available.map(g=>[g,field('关联 '+g.month+' · '+g.title,'checkbox',Boolean(goal&&g.annualId===goal.id))]);
        return ()=>{
          if(!title.value.trim())throw Error('请填写年度目标。');
          persistYear();const id=goal?.id||uid();
          db.yearGoals[id]={...goal,id,year,category:category.value.trim(),title:title.value.trim(),date:date.value,standard:standard.value.trim(),mode:mode.value,progress:Number(progress.value)||0};
          refs.forEach(([g,c])=>{if(c.checked)g.annualId=id;else if(g.annualId===id)g.annualId='';});
          if(wish)wish.converted={type:'year',id};
        };
      });
    }
    function annual() {
      const picker=el('input');picker.type='number';picker.min=1000;picker.max=9999;picker.value=year;picker.setAttribute('aria-label','选择年份');
      const switchYear=n=>{if(/^\d{4}$/.test(String(n)))ctx.setMonth(n+month.slice(4));};
      picker.onchange=()=>switchYear(picker.value);
      document.querySelector('#period-nav').replaceChildren(button('‹ 上一年',()=>switchYear(Number(year)-1)),picker,button('下一年 ›',()=>switchYear(Number(year)+1)),button('今年',()=>switchYear(today.slice(0,4))));
      const vision=el('div');
      for(const [key,label,single] of [['theme','年度主题',true],['life','想过怎样的生活',false]])vision.append(editor(label,y[key],v=>{persistYear()[key]=v;},single));
      const rating=el('label','年度满意度（可选）'),sel=el('select');sel.add(new Option('留空',''));for(let i=1;i<=5;i++)sel.add(new Option('★'.repeat(i)+' · '+i+' 星',String(i)));sel.value=y.rating||'';sel.onchange=()=>{persistYear().rating=sel.value?Number(sel.value):null;write();};rating.append(sel);const reflection=el('div');reflection.append(editor('上一年度的回顾',y.review,v=>{persistYear().review=v;}),editor('本年度复盘',y.yearReview,v=>{persistYear().yearReview=v;}),rating);
      app.append(section('年度愿景','vision',true,vision));
      const areas=y.areas ?? lifeDomains.flatMap(([domain,...subs])=>subs.map(sub=>({id:uid(),domain,sub,review:'',direction:''})));
      function saveAreas(){persistYear().areas=areas;}
      const areaWrap=el('div');const table=el('table'),head=el('tr'),body=el('tbody');table.className='period-areas';for(const text of ['一级板块','二级板块','上年度回顾 / 现状','本年度方向与调整','顺序'])head.append(el('th',text));const thead=el('thead');thead.append(head);table.append(thead,body);
      areas.forEach((item,i)=>{
        const tr=el('tr');
        for(const [key,label] of [['domain','一级板块'],['sub','二级板块'],['review','上年度回顾'],['direction','本年度调整']]){
          const td=el('td'),input=el(key==='domain'||key==='sub'?'input':'textarea');input.value=item[key]||'';input.setAttribute('aria-label',(item.sub||'新板块')+'・'+label);
          input.onchange=()=>{item[key]=input.value;saveAreas();write();};td.append(input);tr.append(td);
        }
        function move(delta){const j=i+delta;if(j<0||j>=areas.length)return;[areas[j],areas[i]]=[areas[i],areas[j]];saveAreas();write();}
        const td=el('td');td.append(row(button('上移',()=>move(-1)),button('下移',()=>move(1)),button('删除',()=>removeQuestion('删除此板块及其文字记录？',()=>{areas.splice(i,1);saveAreas();}))));tr.append(td);body.append(tr);
      });
      const scroll=el('div',undefined,'table-scroll');scroll.style.overflowX='auto';scroll.append(table);areaWrap.append(scroll,button('添加人生板块',()=>{areas.push({id:uid(),domain:'',sub:'',review:'',direction:''});saveAreas();write();}));

      const ag=el('div'),annualBoard=el('div');ag.append(button('添加年度目标',()=>yearlyForm()));
      ag.append(annualBoard);const appendGoal=grouped(annualBoard,annualGoals,true);let achieved=0,sum=0;for(const g of annualGoals){
        const linked=Object.values(db.monthGoals).filter(v=>v.annualId===g.id&&!v.archived),done=linked.filter(complete).length;
        const pct=g.mode==='linked'?(linked.length?100*done/linked.length:null):g.progress||0;
        const c=panel(g.title);c.append(el('p',g.mode==='linked'?(linked.length?'按关联月目标统计 · '+done+'/'+linked.length+' 项完成（'+Number(pct.toFixed(1))+'%）':'尚未关联有效月目标'):'手动进度 · '+pct+' / 100% '));if(pct!==null)c.append(goalBar(pct));if(g.date)c.append(el('p','目标日期 · '+g.date));const detail=el('div');detail.append(el('p',g.standard||'尚未填写完成标准'));for(const v of linked)detail.append(el('p',v.month+' · '+v.title));c.append(section('展开详情','details-'+g.id,false,detail));c.append(row(button('编辑',()=>yearlyForm(g)),button('删除',()=>removeQuestion('删除此年度目标？已关联的月目标会保留。',()=>{delete db.yearGoals[g.id];Object.values(db.monthGoals).forEach(v=>{if(v.annualId===g.id)v.annualId='';});}))));if(!g.archived){if(pct>=100)achieved++;sum+=Number(pct||0);}appendGoal(g,c,pct,g.mode==='linked'?done+'/'+linked.length:'');
      }
      const total=annualGoals.filter(g=>!g.archived).length;
      const summary=row(el('h2','年度目标汇总'),el('span',total?'有效目标 '+total+' 项　·　已达成 '+achieved+' 项':'暂无年度目标'));
      if(total){const average=Math.round(sum/total);summary.append(el('small','平均目标进度 '+average+'%'),goalBar(average));}
      app.append(summary,section('年度目标看板','annualGoals',true,ag));
      const months=el('div',undefined,'month-progress-grid');
      for(let i=1;i<=12;i++){
        const key=year+'-'+String(i).padStart(2,'0'),all=Object.values(db.monthGoals).filter(g=>g.month===key),goals=all.filter(g=>!g.archived);
        const done=goals.filter(complete).length,rate=goals.length?Math.round(100*done/goals.length):null;
        const exists=Boolean(db.months[key]||all.length);
        const card=button('',()=>{if(!exists){db.months[key]={};write();}selected='month';ctx.setMonth(key);});
        card.append(el('strong',i+' 月'),el('span',goals.length?'已达成 '+done+' / '+goals.length+' 项 · '+rate+'%':'暂无月度目标'));
        if(rate!==null)card.append(goalBar(rate));card.append(el('small',exists?'进入月度计划 ›':'＋ 创建月度计划'));
        if(key===today.slice(0,7))card.setAttribute('aria-current','date');months.append(card);
      }
      app.append(el('h2','月度计划进度'),months);
      const nodes=el('div'),dated=annualGoals.filter(g=>g.date).sort((a,b)=>a.date.localeCompare(b.date));
      for(const g of dated)nodes.append(row(button(g.date+'　'+g.title,()=>yearlyForm(g))));if(!dated.length)nodes.append(el('small','暂无设定截止日期的年度目标'));
      app.append(section('年度重要节点','dates',false,nodes),section('人生板块规划','areas',false,areaWrap),section('年度复盘','yearReview',false,reflection));
      const wishes=el('div');function wishForm(w){form(w?'编辑愿望':'添加想做的事',()=>{const title=field('想做的事','text',w?.title);title.required=true;const reason=field('为什么想做','textarea',w?.reason),how=field('大致怎么做','textarea',w?.how);return ()=>{if(!title.value.trim())throw Error('请填写愿望名称。');const doc=persistYear(),o=w||{id:uid()};Object.assign(o,{title:title.value.trim(),reason:reason.value,how:how.value});if(!w)(doc.wishes??=[]).push(o);};});}
      wishes.append(button('添加想做的事',()=>wishForm()));for(const w of y.wishes||[]){const c=panel(w.title);if(w.reason)c.append(el('p',w.reason));if(w.how)c.append(el('p',w.how));const actions=row(button('编辑',()=>wishForm(w)),button('删除',()=>removeQuestion('删除这项愿望？',()=>{persistYear().wishes=y.wishes.filter(x=>x!==w);})));const converted=w.converted&&(w.converted.type==='month'?db.monthGoals:db.yearGoals)[w.converted.id];if(converted)c.append(el('small','已转为目标 · '+converted.title));else actions.append(button('转为年度目标',()=>yearlyForm(null,w)),button('转为月度目标',()=>goalForm(null,w)));c.append(actions);wishes.append(c);}app.append(section('想做的事','wishes',false,wishes));
      const principles=el('div');principles.append(editor('不做清单',y.avoid,v=>{persistYear().avoid=v;}),editor('想练习的原则',y.principles,v=>{persistYear().principles=v;}));app.append(section('不做清单与想练习的原则','principles',false,principles));
    }
    app.append(row(button('月度计划',()=>{selected='month';ctx.render();}),button('年度计划',()=>{selected='year';ctx.render();})));
    if(selected==='year')annual();const doc=selected==='year'?y:m;for(const [label,value] of Object.entries(doc.templateSections||{}))app.append(editor(label,value,v=>{doc.templateSections[label]=v;}));
    if(selected==='year')return;
    const stats=window.PlanHabits.stats(ctx), finished=activeGoals.filter(complete).length;
    const summary=panel('月度汇总');
    summary.append(el('p',activeGoals.length?'目标完成 '+finished+'/'+activeGoals.length+' · '+Math.round(100*finished/activeGoals.length)+'%':'本月暂无目标'),el('p','本月累计打卡 '+stats.total+' 次'));
    if(today.startsWith(month))summary.append(el('small',stats.due?'今日打卡 '+stats.checked+'/'+stats.due:'今日暂无打卡计划'));
    const top=panel('本月 Top 3'),items=m.top||[];
    function toggle(g){if(g.type==='count')g.actual=complete(g)?0:g.target;else g.done=!g.done;}
    for(const t of items){
      const goal=t.type==='goal'&&db.monthGoals[t.ref], task=t.type==='task'&&M.entries(data).find(e=>e.task.id===t.ref)?.task;
      const cb=el('input');cb.type='checkbox';cb.checked=goal?complete(goal):task?task.done:t.done;
      cb.disabled=!goal&&!task&&t.type!=='text';
      cb.onchange=()=>{if(goal)toggle(goal);else if(task)M.change(task,cb.checked?'done':'todo');else t.done=cb.checked;write();};
      top.append(row(cb,el('span',goal?.title||task?.title||t.title||'原项目已移除'),button('移除',()=>{persistMonth().top=items.filter(x=>x!==t);write();})));
    }
    if(items.length<3)top.append(button('添加重点',()=>form('本月重点',()=>{const choices={'':'独立重点'};for(const g of activeGoals)choices['goal:'+g.id]=g.title;for(const e of monthlyTasks)if(e.task.id)choices['task:'+e.task.id]=e.task.title;
      const ref=field('关联项目','select','',choices),title=field('独立重点名称');return ()=>{const idx=ref.value.indexOf(':'),type=idx<0?'text':ref.value.slice(0,idx),id=ref.value.slice(idx+1);if(type==='text'&&!title.value.trim())throw Error('请输入重点名称');if(id&&items.some(t=>t.type===type&&t.ref===id))throw Error('已经添加此重点');persistMonth().top=[...items,{id:uid(),type,ref:id,title:title.value.trim()}];};})));
    const overview=el('div',undefined,'grid');const mini=panel(month),cal=el('div',undefined,'mini-calendar');for(const day of '一二三四五六日')cal.append(el('small',day));for(let i=0;i<(new Date(month+'-01T12:00:00').getDay()+6)%7;i++)cal.append(el('span'));for(const d of PlanHabits.dates(month))cal.append(el('span',String(Number(d.slice(8))),d===today?'today':''));mini.append(cal);overview.append(mini,top,summary);app.append(overview,row(el('h2','本月目标'),button('+ 新目标',()=>goalForm())));
    const monthBoard=el('div');app.append(monthBoard);const appendGoal=grouped(monthBoard,goals,false);for(const g of goals){const c=panel(g.title);c.prepend(el('small',g.category||'月度目标'));c.append(el('strong',fraction(g)+'%'));const update=n=>{g.actual=Math.max(0,Number(g.actual||0)+n);write();};
      c.append(row(el('span',g.archived?'已归档':complete(g)?'已完成':'进行中'),goalBar(fraction(g)),el('span',g.type==='count'?g.actual+'/'+g.target+' '+(g.unit||''):'')));
      if(!g.archived)c.append(g.type==='count'?row(button('−1',()=>update(-1)),button('+1',()=>update(1))):button(complete(g)?'取消完成':'完成',()=>{toggle(g);write();}));
      c.append(row(button('编辑',()=>goalForm(g)),button(g.archived?'恢复':'归档',()=>{g.archived=!g.archived;write();}),button('删除',()=>removeQuestion('删除月度目标及其重点引用？',()=>{dropTopReferences(g.id);delete db.monthGoals[g.id];}))));if(g.date)c.append(el('small','截止 '+g.date));appendGoal(g,c,fraction(g),g.type==='count'?g.actual+'/'+g.target:(g.done?'1/1':'0/1'));}
    const preview=panel('本月日程');monthlyTasks.sort((a,b)=>a.date.localeCompare(b.date)).slice(0,5).forEach(e=>preview.append(el('p',e.date+'　'+e.task.title)));preview.append(button('查看完整日历',()=>go('board')));app.append(preview,button('查看习惯打卡',()=>go('sops')));
    const review=el('div');for(const [key,label] of [['gain','本月收获'],['adjust','需要调整的地方'],['next','下月想关注的事']])review.append(editor(label,m[key],v=>{persistMonth()[key]=v;}));app.append(section('月末复盘','review',false,review));
  }
  window.PlanPeriod={render,select(view){selected=view;}};
})();
