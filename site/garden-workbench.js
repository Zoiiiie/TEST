(()=>{
 const needs=['任务迟迟不开始','担心失败','反复自责','在意别人评价','反复想同一件事','面对选择很纠结','任务太多','想找回动力','单纯想专注','其他'];
 const titles=['行动契约','灾难化思维与现实检验','自我否定与证据重建','任务减负与取舍'];
 const fields={
  1:[['担心的结果'],['已经发生的事实','我预测会发生的事'],['其他可能的结果','我能使用的资源'],['我现在更完整的看法','低风险验证行动','自愿回顾日期']],
  2:[['具体事件','我当时对自己的评价'],['支持这个评价的事实','与这个评价不一致的事实'],['如果朋友经历同一件事，我会怎样看待'],['我认可的替代观点']]
 };
 function render(host,state,save){
 const records=state.workExercises??=[],methods=state.workMethods??=[];
 const el=(t,s)=>{const n=document.createElement(t);if(s!=null)n.textContent=s;return n;};
 const btn=(s,fn)=>{const b=el('button',s);b.type='button';b.onclick=fn;return b;};
 const link=(s,href)=>{const a=el('a',s);a.href=href;return a;};
 const set=(label,tag,value,change,parent,type)=>{const l=el('label',label),i=el(tag);if(type)i.type=type;i.value=value||'';i.oninput=()=>change(i.value);l.append(i);parent.append(l);return i;};
 let scene='',methodTerm='';
 const preset=new URLSearchParams(location.search).get('task');
 function chooseTask(parent,r,done=false,original=r){
  const data=PlanModel.readWithTaskIds(),entries=PlanModel.entries(data).filter(e=>e.date&&(done?e.task.done:!e.task.done&&!['cancel','archived'].includes(e.task.boardStatus)));
  const date=el('input'),sel=el('select');date.type='date';date.value=entries.find(e=>e.task.id===r.taskId)?.date||r.selectedDate||PlanModel.today();date.setAttribute('aria-label','任务日期');sel.setAttribute('aria-label',done?'选择一项已完成的任务':'选择关联任务');
  function options(){sel.replaceChildren(new Option(done?'选择已完成任务':'独立练习',''));for(const e of entries.filter(e=>e.date===date.value))sel.add(new Option(e.task.title,e.task.id||''));sel.value=r.taskId||'';}
  date.onchange=()=>{r.selectedDate=date.value;r.taskId='';options();save();};sel.onchange=()=>{r.taskId=sel.value;r.selectedDate=date.value;if(done&&sel.value)r.answers['与这个评价不一致的事实']=[r.answers['与这个评价不一致的事实'],sel.selectedOptions[0].text].filter(Boolean).join('\n');save();if(done)practice(original);};options();parent.append(date,sel);
 }
 function home(){
 host.replaceChildren(el('h2','成长工作台'),el('h3','今天想处理什么？'));
 const tags=el('div');tags.className='actions';needs.forEach(s=>{const b=btn(s,()=>{scene=scene===s?'':s;home();});b.setAttribute('aria-pressed',String(s===scene));tags.append(b);});host.append(tags);
 const continuing=records.filter(r=>!r.finished);const active=(state.lab?.experiments||[]).filter(r=>r.status==='进行中');
 if(continuing.length||active.length){host.append(el('h3','我的进行中'));continuing.forEach(r=>host.append(btn('继续 · '+titles[r.kind],()=>practice(r))));active.forEach(r=>host.append(link(r.name,'garden.html?experiment='+encodeURIComponent(r.id)+'#lab')));}
 host.append(el('h3','练习工具'));const grid=el('div');grid.className='garden-gallery work-tools';
 const order=[0,1,2,3],first=[0,1,2,2,1,1,3,0,0,1][needs.indexOf(scene)];if(first!==undefined)order.unshift(...order.splice(order.indexOf(first),1));
 for(const k of order){const card=el('article');card.append(el('h3',titles[k]),el('p',['选择一件事和一段时间，结束时再决定下一步。','把事实和预测分别写下，之后可回来对照。','用一次具体经历重新检查对自己的评价。','为真实待办选择保留、顺延、降低标准或暂放。'][k]),btn('打开工具',()=>{if(!k){if(preset){const e=PlanModel.entries(PlanModel.read()).find(e=>e.task.id===preset);if(e)sessionStorage.setItem('garden-task:'+GardenLinks.identity(),JSON.stringify({taskId:preset,date:e.date,title:e.task.title}));}location.hash='action';return;}const r={id:crypto.randomUUID(),kind:k,scene,date:PlanModel.today(),taskId:preset||'',answers:{},step:0};records.unshift(r);save();practice(r);}));grid.append(card);}host.append(grid);
 host.append(el('h3','我的方法'));const search=el('input'),list=el('div');search.type='search';search.placeholder='搜索方法或场景';search.value=methodTerm;
 function show(){list.replaceChildren();for(const m of methods.filter(m=>(!scene||m.scene===scene)&&[m.scene,m.text,m.conditions,m.before].join(' ').includes(methodTerm)).sort((a,b)=>Number(b.favorite)-Number(a.favorite)||Number(b.feedback==='有帮助')-Number(a.feedback==='有帮助'))){const c=el('article');c.append(el('small',m.scene||'日常'),el('p',m.text),btn(m.favorite?'★ 已收藏':'☆ 收藏',()=>{m.favorite=!m.favorite;save();show();}),btn('编辑',()=>methodForm(m)),btn('复用',()=>{const r={id:crypto.randomUUID(),kind:m.kind||1,scene:m.scene,date:PlanModel.today(),answers:{},step:0,method:m.text};records.unshift(r);save();practice(r);}));list.append(c);}if(!list.childElementCount)list.append(el('small','暂无匹配的方法。'));}
 search.oninput=()=>{methodTerm=search.value;show();};host.append(search,list);show();
 const hist=el('details');hist.append(el('summary','历史练习'));records.filter(r=>r.finished).forEach(r=>hist.append(btn(r.date+' · '+titles[r.kind]+(r.answers['低风险验证行动']&&!r.actual?' · 待回顾':''),()=>practice(r))));host.append(hist);
 const more=el('details');more.append(el('summary','进一步了解与原有工具'),link('心理支持专题与收藏','#support'),'　',link('思维模式百科及已保存的方法','#thinking'));host.append(more,link('个人使用说明书','#manual'));
 }
 function methodForm(m){host.replaceChildren(el('h2','方法卡'));for(const [k,t] of [['scene','适用场景'],['before','过去的做法'],['text','我认可的方法'],['conditions','适用条件']])set(t,'textarea',m[k],v=>{m[k]=v;m.updated=new Date().toISOString();save();},host);
 const others=methods.filter(x=>x!==m);if(others.length){const choices=el('select');choices.setAttribute('aria-label','合并另一条方法');for(const other of others)choices.add(new Option(other.text||other.scene||'未命名方法',other.id));host.append(choices,btn('合并所选方法',()=>{const other=others.find(x=>x.id===choices.value);if(!other||!confirm('合并两张方法卡，并保留来源练习？'))return;for(const k of ['text','scene','before','conditions'])m[k]=[...new Set([m[k],other[k]].filter(Boolean))].join('；');m.sources=[...new Set([m.source,other.source,...(m.sources||[]),...(other.sources||[])].filter(Boolean))];m.updated=new Date().toISOString();methods.splice(methods.indexOf(other),1);save();methodForm(m);}));}
 const feedback=el('select');for(const s of ['尚未尝试','有帮助','需调整','不适用'])feedback.add(new Option(s,s));feedback.value=m.feedback||'尚未尝试';feedback.onchange=()=>{m.feedback=feedback.value;save();};host.append(feedback,btn('加入说明书',()=>window.addGardenManual(state,save,{category:'有效支持',text:m.text,source:'practice',ref:'method:'+m.id})),btn('删除方法',()=>{if(confirm('删除此方法卡？原始练习会保留。')){methods.splice(methods.indexOf(m),1);save();home();}}),btn('返回工作台',home));}
 function practice(r){
 host.replaceChildren(btn('暂存并返回工作台',home),el('h2',titles[r.kind]));if(r.method)host.append(el('p','本次采用的方法 · '+r.method));
 host.append(btn('删除此次练习',()=>{if(confirm('删除此次练习记录？')){records.splice(records.indexOf(r),1);save();home();}}));
 if(r.kind===3&&r.finished){for(const [id,v] of Object.entries(r.choices||{})){const e=PlanModel.entries(PlanModel.read()).find(x=>x.task.id===id);host.append(el('p',(e?.task.title||'历史任务')+' · '+v+(r.answers[id]?' · '+r.answers[id]:'')));}return;}
 if(r.kind===3){loadTool(r);return;}
 if(r.finished){for(const [k,v] of Object.entries(r.answers))if(v)host.append(el('h4',k),el('p',v));set('实际发生的结果','textarea',r.actual,v=>{r.actual=v;save();},host);
 host.append(btn('保存为我的方法',()=>{let m=methods.find(m=>m.source===r.id);if(!m){m={id:crypto.randomUUID(),kind:r.kind,source:r.id,scene:r.scene,text:r.answers[fields[r.kind].at(-1)[0]]||'',created:new Date().toISOString()};methods.push(m);save();}methodForm(m);}));
 if(r.answers['低风险验证行动'])host.append(btn('将验证行动作为成长实验',()=>{const lab=state.lab??={experiments:[],values:[],energy:[],reviews:[]};if(!lab.experiments.some(e=>e.id===r.id)){lab.experiments.unshift({id:r.id,name:r.answers['低风险验证行动'],date:r.date,days:7,status:'进行中',taskId:r.taskId,sourceExercise:r.id});save();}location.href='garden.html?experiment='+encodeURIComponent(r.id)+'#lab';}));return;}
 host.append(el('small','第 '+(r.step+1)+' / 4 步'));if(r.step===0)chooseTask(host,r);
 if(r.kind===2&&r.step===1){const d=el('details');d.append(el('summary','自己选择一条已完成任务作为参考'));chooseTask(d,{...r,taskId:'',answers:r.answers},true,r);host.append(d);}
 for(const key of fields[r.kind][r.step])set(key,key.includes('日期')?'input':'textarea',r.answers[key],v=>{r.answers[key]=v;save();},host,key.includes('日期')?'date':undefined);
 const advance=()=>{if(r.step<3)r.step++;else r.finished=true;save();practice(r);};if(r.step)host.append(btn('返回上一步',()=>{r.step--;save();practice(r);}));host.append(btn('跳过',advance),btn(r.step===3?'保存并回顾':'下一步',advance));
 const info=el('details');info.append(el('summary','进一步了解'),link('浏览相关心理专题','#support'));host.append(info);
 }
 function loadTool(r){r.choices??={};const data=PlanModel.readWithTaskIds(),date=r.selectedDate||PlanModel.today(),rows=PlanModel.entries(data).filter(e=>e.date===date&&!e.task.done&&e.task.type!=='category');set('查看日期','input',date,v=>{if(v){r.selectedDate=v;save();practice(r);}},host,'date');for(const e of rows){const label=el('label',e.task.title),sel=el('select');for(const t of ['保留','顺延一天','降低本次标准','暂时搁置'])sel.add(new Option(t,t));const id=e.task.id;sel.value=r.choices[id]||'保留';sel.onchange=()=>{r.choices[id]=sel.value;save();practice(r);};label.append(sel);host.append(label);if(sel.value==='降低本次标准')set('这次做到哪里就够','input',r.answers[id],v=>{r.answers[id]=v;save();},host);}
 host.append(btn('确认简化安排',()=>{if(!confirm('按当前选择顺延任务；暂时搁置仅隐藏显示。继续？'))return;const latest=PlanModel.read(),hidden=[];for(const e of PlanModel.entries(latest).filter(e=>e.date===date&&!e.task.done)){const v=r.choices[e.task.id];if(v==='顺延一天'&&!e.task.sopInstance)DailyCarry.move(latest,e,new Date(Date.parse(date)+86400000).toISOString().slice(0,10));if(v==='暂时搁置')hidden.push(e.task.id);}PlanModel.write(latest);sessionStorage.setItem('garden-light:'+date,JSON.stringify(hidden));sessionStorage.setItem('garden-standard:'+date,JSON.stringify(r.answers));r.finished=true;save();location.href='index.html?simple='+date;}),btn('保存为我的安排偏好',()=>{let m=methods.find(x=>x.source===r.id);if(!m){m={id:crypto.randomUUID(),source:r.id,kind:3,scene:r.scene,text:Object.values(r.answers).join('；')||'先保留今天想做的事，其他安排允许调整。',created:new Date().toISOString()};methods.push(m);save();}methodForm(m);}));}
 home();
 }
 window.renderWorkbench=render;
})();
