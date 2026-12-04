/* FlowList growth support. Content is user-authored, non-clinical guidance. */
const growthStrategies=[
  {id:'pressure',title:'降低结果压力',methods:[
    ['心理小知识','先有一个粗糙版本，才有东西可以调整。','把“做好”暂时换成“做出一个可修改的版本”。'],
    ['自我探索','你担心的是结果本身，还是别人会怎样看这个结果？','写下最在意的一个评价，再看看它是否决定了事情的全部价值。'],
    ['哲学洞见','结果还没发生时，它只是许多可能中的一种。','分别写下最担心的结果、最可能的结果和应对办法。'],
    ['微练习','把任务拆成“试做一版”和“之后再修改”两轮。','先做一个允许不完美的版本，时间到就停下来看看。'],
    ['成长回顾','过去的进步通常来自尝试和修正，而不是一次做对。','回想一次后来变好的事情，找出你当时做过的一个调整。'],
    ['温和提醒','你不需要先证明自己很有把握，才配开始。','先做能带来信息的一小段，完成后再决定下一步。']
  ]},
  {id:'experience',title:'改变行动体验',methods:[
    ['微练习','开始可以是一段短暂尝试，不必承诺把整件事做完。','选一个已有待办，试着专注十分钟，随时可以提前结束。'],
    ['自我探索','什么会让这件事稍微舒服一点：安静、陪伴、音乐，还是换个地点？','只调整一个环境条件，再观察它有没有帮助。'],
    ['心理小知识','把行动时间设短一些，可以降低“开始就停不下来”的担忧。','给自己设一个可自主结束的短时段，到点后由你决定继续与否。'],
    ['温和提醒','你可以先体验一下，不需要马上决定自己能不能坚持。','打开材料或坐到工作位置，只观察这一刻的感受。'],
    ['成长回顾','有时困难来自开始方式，不一定来自你不够努力。','记下上次比较容易开始时，周围有什么不同。'],
    ['哲学洞见','行动是一种试探，试过之后你会多知道一点。','把今天的目标改成“收集一个真实信息”，而不是立刻完成。']
  ]},
  {id:'load',title:'调整任务负担',methods:[
    ['微练习','今天可以先决定做多少，而不是要求自己做完所有。','从未完成待办中选一项作为当前重点，其他任务仍保留。'],
    ['自我探索','你现在的负担来自任务太多、步骤太模糊，还是精力不足？','选最主要的一种，把它写成一句话。'],
    ['温和提醒','减轻计划不等于放弃目标，是让计划重新适合此刻的你。','把今天的计划分成“必须、可以、可延期”三类。'],
    ['心理小知识','一项明确的优先事项，通常比同时盯着很多事项更容易推进。','用“今日轻量模式”突出一项待办，其他内容不会被删除。'],
    ['成长回顾','你过去是怎样在忙乱中重新排出先后顺序的？','复用一次对你有用的排序方法，不必重新发明。'],
    ['哲学洞见','有限的时间需要选择，选择本身就是认真对待目标。','为今天选一项最值得照顾的事，并允许其他事稍后再做。']
  ]},
  {id:'meaning',title:'重建目标联系',methods:[
    ['自我探索','这件事和你真正重视的哪一部分有关？','写一个自己的理由，不需要写成宏大的目标。'],
    ['温和提醒','目标可以调整，价值也可以在很小的日常行动里出现。','选一个仍然重要的部分，先照顾它五分钟。'],
    ['哲学洞见','有意义的方向不必每一天都带来热情。','问问自己：如果只推进一点点，哪一点最值得？'],
    ['心理小知识','把行动和个人理由连起来，有助于在动力变化时重新选择。','将待办改写成“我想为____做这件事”。'],
    ['微练习','从长期目标里挑一个今天看得见的痕迹。','记下今天可以留下一行记录、一个草稿或一个决定。'],
    ['成长回顾','想想曾经让你愿意坚持一段时间的事情，当时什么对你重要？','记下一条可以带回当前任务的经验。']
  ]},
  {id:'environment',title:'减少环境干扰',methods:[
    ['微练习','先改变一个环境条件，不必要求自己靠意志力抵抗所有干扰。','关掉一个无关页面，或把需要的材料放到手边。'],
    ['自我探索','什么最容易打断你：消息、噪声、找不到材料，还是担心遗漏？','只挑一个最常见的干扰，给它安排一个简单边界。'],
    ['温和提醒','注意力会被环境影响，这不代表你缺乏自律。','让下一步所需的东西更容易拿到，让一个干扰更难出现。'],
    ['心理小知识','为容易分心的情境预先安排一个“如果—那么”计划，可以减少临场决策。','补全一句：如果我被____打断，那么我先____再回来。'],
    ['成长回顾','哪种环境曾经让你比较容易专注？','把其中一个小条件复制到今天。'],
    ['微练习','先给想法找个停靠点，再回到手头事项。','把突然想到的事写进待办，暂时不切换任务。']
  ]},
  {id:'progress',title:'看见真实进展',methods:[
    ['成长回顾','未完成的部分很醒目，已经做过的部分也值得被记录。','写下今天已经完成、确认或尝试过的一件事。'],
    ['自我探索','什么样的进展最容易被你忽略：准备、求助、拒绝不合理安排，还是完成？','给一个被忽略的进展起个名字。'],
    ['心理小知识','记录过程中的具体证据，比笼统评价“我行不行”更容易帮助复盘。','记下一个事实：我做了什么、出现了什么变化。'],
    ['温和提醒','停下来不等于归零；你已经积累的经验还在。','列出一个已完成的部分和下次接续的位置。'],
    ['哲学洞见','进步有时是更清楚地知道什么不适合自己。','记下一次调整计划的理由，把它当作经验保存。'],
    ['微练习','给今天留一个可见的结束标记。','勾选完成项，或为下一次回来留一句提示。']
  ]}
];
const growthDomains={
  explore:{title:'好奇与洞察',strengths:['好奇心','分析判断','学习吸收'],support:['meaning','pressure']},
  action:{title:'行动与推进',strengths:['务实启动','专注推进','坚韧收尾'],support:['experience','progress']},
  connect:{title:'关系与协作',strengths:['倾听共情','表达沟通','协同互助'],support:['meaning','experience']},
  regulate:{title:'调节与复原',strengths:['审慎安排','灵活调整','自我恢复'],support:['load','environment']}
};
const growthQuestions=[
  {q:'接到一个不熟悉的任务，你通常更自然地先做什么？',a:[['先找出关键问题和已有信息','explore'],['试着做一个小部分看看','action'],['和相关的人聊聊各自的理解','connect']]},
  {q:'计划临时变化时，你通常会？',a:[['先弄清为什么变化、影响是什么','explore'],['尽快排出一个新的可执行顺序','regulate'],['先和受影响的人确认彼此需要','connect']]},
  {q:'学习一个新工具时，你往往？',a:[['先探索它有哪些功能和规律','explore'],['边做手头的事边试用','action'],['找人交流用法和经验','connect']]},
  {q:'一项任务看起来很长时，你比较常用的方式是？',a:[['分析结构，找出最关键的部分','explore'],['拆成步骤并逐项推进','action'],['重新估算时间和精力，调整计划','regulate']]},
  {q:'团队里有人和你意见不同，你更容易？',a:[['追问各自依据，澄清问题','explore'],['提出一个小试验来比较方案','action'],['先确认对方在意的是什么','connect']]},
  {q:'连续忙了一段时间后，你通常怎样恢复？',a:[['找安静时间整理思路','explore'],['完成一个小收尾，让事情有段落','action'],['和信任的人聊一聊','connect']]},
  {q:'面对一个重要决定时，你通常更依赖？',a:[['比较信息、证据和可能性','explore'],['先做一个可撤回的小尝试','action'],['考虑决定对自己和他人的影响','connect']]},
  {q:'遇到反复拖延的事情时，你比较愿意先？',a:[['弄清楚自己在回避什么','explore'],['安排一个短时段先碰一下','action'],['找人一起讨论或约定反馈','connect']]},
  {q:'当手头事情突然变多时，你通常？',a:[['辨认哪些真正重要、哪些只是紧急','explore'],['先完成一项，再处理下一项','action'],['重新分配时间并设定边界','regulate']]},
  {q:'别人向你求助时，你最自然的第一反应是？',a:[['帮对方把问题想清楚','explore'],['一起找一个能马上尝试的办法','action'],['先听对方说完，确认感受和需要','connect']]},
  {q:'一次没有达到预期之后，你通常会？',a:[['复盘哪些判断需要更新','explore'],['保留有效部分，继续往前推进','action'],['调整节奏，给自己恢复空间','regulate']]},
  {q:'完成一件重要的事后，你最可能留下什么？',a:[['新的理解或可复用的方法','explore'],['一项结果和下一步清单','action'],['感谢、反馈或与他人的经验交流','connect']]}
];
const growthFormatLabels=['温和寄语','心理小知识','哲学洞见','自我探索','微练习','成长回顾'];
function growthState(){
  const state=reflections._growth??={};
  state.weights??={};state.sessions??=[];state.quiz??={answers:{}};state.quiz.answers??={};state.woop??={wish:'',outcome:'',obstacle:'',plan:''};return state;
}
function growthShiftDate(date,days){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);}
function growthRecentCategories(date){
  return Object.keys(reflections).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&d<date&&reflections[d]?.growthSupport?.strategyId).sort().reverse().slice(0,2).map(d=>reflections[d].growthSupport.strategyId);
}
function growthPreferredDomain(){
  const answers=growthState().quiz.answers,scores=Object.fromEntries(Object.keys(growthDomains).map(k=>[k,0]));
  Object.values(answers).forEach(domain=>{if(domain in scores)scores[domain]++;});
  return Object.keys(scores).sort((a,b)=>scores[b]-scores[a])[0];
}
function growthRecommendation(date,exclude=[]){
  const state=growthState(),recent=growthRecentCategories(date),answers=state.quiz.answers;
  const mapped=Object.keys(answers).length?growthDomains[growthPreferredDomain()]?.support||[]:[];
  let pool=growthStrategies.filter(s=>!exclude.includes(s.id)&&!recent.includes(s.id));
  if(!pool.length)pool=growthStrategies.filter(s=>!exclude.includes(s.id));
  const taskCount=(records[date]?.work||[]).length+(records[date]?.life||[]).length;
  const ranked=pool.map(s=>({s,score:1+Number(state.weights[s.id]||0)+(mapped.includes(s.id)?.8:0)+(taskCount===0&&s.id==='pressure'?.7:0)})).filter(x=>x.score>0.1);
  if(!ranked.length)return growthStrategies.find(s=>!exclude.includes(s.id))||growthStrategies[0];
  const best=Math.max(...ranked.map(x=>x.score));const shortlist=ranked.filter(x=>x.score>=best-.8);
  return shortlist[dailyIndex(date,'growth-recommendation',shortlist.length)]?.s||ranked[0].s;
}
function growthDailyItem(date,strategyId,savedIndex=null){
  const strategy=growthStrategies.find(s=>s.id===strategyId)||growthStrategies[0];
  let index=Number.isInteger(savedIndex)?((savedIndex%strategy.methods.length)+strategy.methods.length)%strategy.methods.length:dailyIndex(date,'growth-topic-'+strategy.id,strategy.methods.length);
  return {strategy,index,method:strategy.methods[index]};
}
function growthTasks(date){
  const day=records[date]||{work:[],life:[]},tasks=[];
  function walk(items,group,names=[],indices=[]){items.forEach((item,index)=>{const title=item.title||'未命名待办';const path=group+':'+[...indices,index].join('/');const label=(group==='work'?'工作任务':'生活任务')+' · '+[...names,title].join(' › ');if(['task','subtask'].includes(item.type)&&!item.done)tasks.push({item,path,label,fullLabel:label});if(item.children?.length)walk(item.children,group,[...names,title],[...indices,index]);});}
  walk(day.work||[],'work');walk(day.life||[],'life');return tasks;
}
function growthTaskSelect(tasks,label,selected=''){
  const select=element('select');select.setAttribute('aria-label',label);select.add(new Option(tasks.length?'选择一项未完成待办':'暂无未完成待办',''));
  tasks.forEach(task=>select.add(new Option(task.fullLabel,task.path)));
  if(selected&&tasks.some(t=>t.path===selected))select.value=selected;
  select.disabled=!tasks.length;return select;
}
function growthRecommendationCard(date){
  const entry=reflections[date]??={},state=growthState();
  const existing=entry.growthSupport;
  if(!existing?.strategyId){const strategy=growthRecommendation(date);entry.growthSupport={strategyId:strategy.id,index:dailyIndex(date,'growth-topic-'+strategy.id,strategy.methods.length),manual:false};saveReflections();}
  const support=entry.growthSupport;
  const card=element('section','growth-recommendation');
  const heading=element('div','growth-recommendation-head');heading.append(element('div','growth-eyebrow','',''),element('h3','','今天给自己的支持'),element('p','','自动推荐会结合近期选择和你的优势偏好；你可以反馈，也可以随时换一种。'));
  heading.children[0].textContent=support.manual?'你选择的支持方式':'为今天挑选的支持方式';
  const content=element('div','growth-recommendation-body');
  const controls=element('div','growth-recommendation-actions');
  const feedback=element('div','growth-feedback');feedback.setAttribute('role','group');feedback.setAttribute('aria-label','反馈这条支持是否适合');
  const manual=element('details','growth-methods');const methodSummary=element('summary','','浏览六类支持方法');manual.append(methodSummary);
  const picker=element('div','growth-method-picker');
  const itemArea=element('div','growth-method-list');
  growthStrategies.forEach(strategy=>{
    const choose=button(strategy.title,'btn growth-method-button',()=>{support.strategyId=strategy.id;support.index=dailyIndex(date,'growth-manual-'+strategy.id,growthStrategies.find(s=>s.id===strategy.id).methods.length);support.manual=true;support.hidden=false;saveReflections();render();},strategy.title);
    picker.append(choose);
  });
  manual.append(picker,itemArea);
  function update(){
    const paused=date===today()&&state.autoMutedUntil&&today()<state.autoMutedUntil;
    const hidden=support.hidden||paused;
    content.replaceChildren();controls.replaceChildren();feedback.replaceChildren();
    if(hidden){
      content.append(element('p','growth-paused',paused?'最近几天你选择了暂不需要，自动推荐会先暂停；需要时仍可手动查看。':'今天先不主动显示建议。你仍可以按需浏览支持方法。'));
      const open=button('展开今日支持','btn',()=>{support.hidden=false;state.autoMutedUntil='';saveReflections();update();});controls.append(open);
    }else{
      const info=growthDailyItem(date,support.strategyId,support.index);support.index=info.index;
      content.append(element('span','growth-method-tag',info.strategy.title+' · '+growthFormatLabels[info.index]),element('strong','',info.method[1]),element('p','',info.method[2]));
      if(support.manual)controls.append(button('回到自动推荐','btn',()=>{delete support.manual;support.strategyId=growthRecommendation(date,[support.strategyId]).id;support.index=dailyIndex(date,'growth-topic-'+support.strategyId,growthStrategies.find(s=>s.id===support.strategyId).methods.length);saveReflections();render();}));
      controls.append(button('再看一个方法','btn',()=>{support.index=(support.index+1)%growthStrategies.find(s=>s.id===support.strategyId).methods.length;saveReflections();update();}));
      const helpful=button('有帮助','btn',()=>{state.weights[support.strategyId]=Math.min(3,Number(state.weights[support.strategyId]||0)+.6);entry.growthFeedback='helpful';saveReflections();feedback.textContent='谢谢，这类支持会更适合地出现在之后的推荐中。';});
      const later=button('暂不需要','btn',()=>{entry.growthFeedback='later';support.hidden=true;const recent=Object.keys(reflections).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&d<=date).sort().reverse().slice(0,3);if(date===today()&&recent.length===3&&recent.every(d=>reflections[d]?.growthFeedback==='later'))state.autoMutedUntil=growthShiftDate(today(),3);saveReflections();update();});
      const mismatch=button('不太适合我','btn',()=>{state.weights[support.strategyId]=Math.max(-1,Number(state.weights[support.strategyId]||0)-.8);entry.growthFeedback='mismatch';const next=growthRecommendation(date,[support.strategyId]);entry.growthSupport={strategyId:next.id,index:dailyIndex(date,'growth-topic-'+next.id,next.methods.length),manual:false};saveReflections();render();});
      feedback.append(helpful,later,mismatch);
    }
    card.replaceChildren(heading,content,controls,feedback,manual);
  }
  update();return card;
}
function growthStrengthExplorer(){
  const details=element('details','growth-tool');const summary=element('summary','','认识自己的优势线索（可选，约 2 分钟）');details.append(summary);
  details.append(element('p','growth-note','这是原创的自我观察练习，借鉴优势研究的思路，不是正式测评，也不会给你贴固定标签。问题关注最近半年你比较自然的做事方式。'));
  const state=growthState(),answers=state.quiz.answers,form=element('div','growth-quiz');
  growthQuestions.forEach((question,index)=>{
    const label=element('label','growth-question',(index+1)+' / '+growthQuestions.length+' · '+question.q);
    const select=element('select');select.setAttribute('aria-label',question.q);select.add(new Option('选一个更像你的方式',''));
    question.a.forEach(([text,domain])=>select.add(new Option(text,domain)));
    select.value=answers[index]||'';select.onchange=()=>{if(select.value)answers[index]=select.value;else delete answers[index];saveReflections();renderResult();};label.append(select);form.append(label);
  });
  const result=element('div','growth-quiz-result','');details.append(form,result);
  function renderResult(){
    const answered=Object.keys(answers).length;result.replaceChildren();
    if(!answered){result.textContent='完成后会显示优势线索、可能更费力的情境，以及适合你的行动方式。';return;}
    const scores=Object.fromEntries(Object.keys(growthDomains).map(k=>[k,0]));Object.values(answers).forEach(key=>{if(key in scores)scores[key]++;});
    const ranked=Object.keys(scores).sort((a,b)=>scores[b]-scores[a]);const first=growthDomains[ranked[0]],second=growthDomains[ranked[1]];
    result.append(element('strong','','已完成 '+answered+' / '+growthQuestions.length+' 题'));
    if(answered===growthQuestions.length){
      result.append(element('p','growth-result-title','你目前较常调用的优势线索：'+first.title+'、'+second.title));
      result.append(element('p','','可能的优势：'+[...first.strengths,...second.strengths.slice(0,2)].join('、')+'。可以把这些方式当作资源，不必要求自己时时都做到。'));
      const lowest=growthDomains[ranked[ranked.length-1]];result.append(element('p','','可能更需要支持的情境：'+lowest.title+'不一定总是容易调用。遇到相关任务时，可以先调低负担、借助环境或请人协作。'));
      result.append(element('p','growth-note','这只是自我观察，不代表能力高低或心理诊断。自动支持会从明天起参考这些选择。'));
    }else result.append(element('p','','继续回答后会生成你的优势线索；已有回答会自动保存。'));
  }
  renderResult();return details;
}
function growthFocusTool(date,tasks){
  const details=element('details','growth-tool');details.append(element('summary','','今天帮我减负：轻量模式'));
  details.append(element('p','growth-note','选择一项作为今天的主要关注点，其他待办仍保留；这里只调整视觉重点，不会删除或重排任务。'));
  const row=element('div','growth-inline-controls'),select=growthTaskSelect(tasks,'今日轻量模式的主要待办',reflections[date]?.lightFocusPath||'');
  const set=button('聚焦这一项','btn primary',()=>{if(!select.value){select.focus();return;}(reflections[date]??={}).lightFocusPath=select.value;saveReflections();render();});
  const clear=button('退出轻量模式','btn',()=>{delete reflections[date]?.lightFocusPath;saveReflections();render();});
  set.disabled=!tasks.length;clear.hidden=!reflections[date]?.lightFocusPath;row.append(select,set,clear);details.append(row);return details;
}
function growthSessionTool(date,tasks){
  const details=element('details','growth-tool');details.append(element('summary','','陪我开始：短时尝试与行动记录'));
  details.append(element('p','growth-note','选一条已有待办，试着开始十分钟；可以提前结束，不需要完成整项任务。这里记录行动体验，不会另造一条通用微行动。'));
  const state=growthState(),recent=state.sessions.at(-1),active=state.activeSession;
  const taskSelect=growthTaskSelect(tasks,'选择要尝试开始的待办',active?.taskPath||recent?.taskPath||'');
  const before=element('textarea');before.rows=2;before.maxLength=300;before.placeholder='开始前（可选）：我预计会遇到什么困难？';before.value=active?.before||'';before.disabled=!!active;
  const beforeLabel=element('label','growth-question','开始前的预想');beforeLabel.append(before);
  const after=element('textarea');after.rows=2;after.maxLength=300;after.placeholder='结束后（可选）：实际发生了什么？我完成或发现了什么？';after.value=active?.after||'';
  const afterLabel=element('label','growth-question','结束后的记录');afterLabel.append(after);
  const row=element('div','growth-inline-controls');const timer=element('strong','growth-timer','');
  const action=button(active?'结束并记录':recent?'重新开始 10 分钟':'陪我开始 10 分钟','btn primary',()=>{
    if(!state.activeSession){
      const task=tasks.find(t=>t.path===taskSelect.value);if(!task){taskSelect.focus();return;}
      state.activeSession={taskPath:task.path,taskTitle:task.item.title,startedAt:Date.now(),date,before:before.value,after:''};saveReflections();taskSelect.disabled=true;before.disabled=true;action.textContent='结束并记录';after.disabled=false;updateTimer();timerInterval();return;
    }
    const session=state.activeSession;session.finishedAt=Date.now();session.elapsedSeconds=Math.max(0,Math.round((session.finishedAt-session.startedAt)/1000));session.after=after.value;state.sessions.push({...session});delete state.activeSession;if(window.__flowGrowthTimer){clearInterval(window.__flowGrowthTimer);window.__flowGrowthTimer=null;}saveReflections();render();
  });
  action.disabled=!tasks.length&&!active;
  const status=element('span','growth-note','');row.append(action,timer,status);
  function updateTimer(){const s=state.activeSession;if(!s){timer.textContent='';return;}const sec=Math.floor((Date.now()-s.startedAt)/1000);timer.textContent='已尝试 '+String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0')+' · '+s.taskTitle;}
  function timerInterval(){if(window.__flowGrowthTimer)clearInterval(window.__flowGrowthTimer);updateTimer();window.__flowGrowthTimer=setInterval(updateTimer,1000);}
  if(active){taskSelect.disabled=true;action.textContent='结束并记录';timerInterval();}else{after.disabled=true;if(recent)status.textContent='上次尝试：'+recent.taskTitle+'。你可以沿用它，也可以换一项重新开始。';}
  details.append(taskSelect,beforeLabel,afterLabel,row);
  const history=element('details','growth-session-history');history.append(element('summary','','行动经验记录（'+state.sessions.length+'）'));
  if(!state.sessions.length)history.append(element('p','growth-note','完成一次短时尝试后，前后感受会保存在这里，方便你看见哪些开始方式适合自己。'));
  [...state.sessions].reverse().slice(0,8).forEach(session=>{const card=element('article','growth-session-entry');card.append(element('strong','',session.date+' · '+(session.taskTitle||'待办')),element('p','',Math.floor((session.elapsedSeconds||0)/60)+' 分钟尝试'));if(session.before)card.append(element('p','','开始前：'+session.before));if(session.after)card.append(element('p','','结束后：'+session.after));history.append(card);});
  details.append(history);return details;
}
function growthWoopTool(){
  const details=element('details','growth-tool');details.append(element('summary','','长期目标：WOOP 计划'));
  details.append(element('p','growth-note','适合需要持续一段时间的目标：愿望、结果、可能的内在障碍，以及遇到障碍时的计划。'));
  const state=growthState(),fields=[['wish','我希望实现什么？'],['outcome','实现后会带来什么？'],['obstacle','我自己可能遇到的阻碍是什么？'],['plan','如果这个阻碍出现，我就……']];const inputs={};
  const grid=element('div','growth-woop-grid');fields.forEach(([key,labelText])=>{const label=element('label','growth-question',labelText),area=element('textarea');area.rows=2;area.maxLength=500;area.value=state.woop[key]||'';area.placeholder='写几句话即可';inputs[key]=area;label.append(area);grid.append(label);});
  const save=button('保存长期计划','btn',()=>{for(const [key] of fields)state.woop[key]=inputs[key].value.trim();saveReflections();message.textContent='已保存到你的个人成长记录。';});
  const message=element('span','growth-note','');details.append(grid,save,message);return details;
}
function renderGrowth(date){
  const card=element('section','support-card growth-card');
  const head=element('div','support-head');head.append(element('h2','','成长支持'),element('p','','从了解自己的优势，到尝试行动、观察体验，再积累适合自己的方法。原有步骤拆解练习仍在上方保留。'));
  const tasks=growthTasks(date);const tools=element('div','growth-tools');
  tools.append(growthRecommendationCard(date),growthFocusTool(date,tasks),growthSessionTool(date,tasks),growthStrengthExplorer(),growthWoopTool());
  card.append(head,tools);return card;
}
