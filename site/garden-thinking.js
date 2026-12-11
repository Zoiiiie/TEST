(() => {
  function tag(name,text){const node=document.createElement(name);if(text!=null)node.textContent=text;return node;}
  function button(text,fn){const node=tag('button',text);node.type='button';node.onclick=fn;return node;}
  function actions(...items){const row=tag('div');row.className='actions';row.append(...items);return row;}
  function field(title,text,host){host.append(tag('h4',title),tag('p',text));}
  function source(key){const [name,url]=window.gardenSources[key];const a=tag('a',name);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
  const tools={
    facts:['事实与想法','把事情的经过、当时的理解和其他可能分开来看。','thought','发生了什么|当时的想法|另一种理解','朋友两天没回消息|我担心她在生气|我还不知道她这两天的安排'],
    control:['可控范围','把一件事按能决定、能影响及暂时无法控制来整理。','values','我正在面对的事|我能决定|我可以影响|暂时无法控制','等待面试反馈|什么时候查看邮箱|发一次礼貌跟进|对方的排期'],
    responsibility:['责任划分','围绕具体事件，理清各方决定权与适当的补救。','styles','发生了什么|我的责任|共同责任|他人或环境因素|我愿承担的补救','交付延迟|我未及时报告变更|双方排期未复核|材料晚到|今天更新交期'],
    standards:['完美主义调节','在交付之前分清必要底线、个人理想与额外要求。','perfection','这次任务|安全与质量底线|理想标准|可以放下的要求|停止条件','提交内部简报|数字、单位和来源准确|图表清晰|每页布局完全对称|同事能看懂，数据已核对'],
    care:['自我关怀','承认困难和影响，同时给当时的条件与补救留出位置。','compassion','实际发生的事|我如何评价自己|当时有哪些处境|我愿怎样和自己说话|下一次的具体改进','错过提醒|觉得自己靠不住|当天正在交接|可以承认失误并补救|增加日历提醒'],
    decision:['决策辅助','把两个选项放回真实生活，比较收益、代价、风险与可逆性。','values','选项及收益|代价和风险|能否撤回|还需核实|我的下一步','近家岗位与跨城岗位|后者通勤更久|搬家需要成本|询问工作时间|试走通勤路线'],
    risk:['风险评估','区分担心的画面、已有证据、现实后果和可用资源。','worry','我担心什么|支持这种可能的事实|仍然未知的事|实际后果|应对资源','担心赶不上火车|当天可能下雨|实际交通|需要改签|查看备用车次'],
    boundary:['边界表达','先说自己的条件，再决定是否提出可接受的替代。','assert','发生的情境|我能承担的范围|我想说的一句话|可以协商的安排','朋友临时约我搬家|周六上午需要休息|上午我抽不出时间|下午能联系车辆'],
    rumination:['反刍思维调节','检查回想是否带来新信息，选择处理、暂缓或求助。','worry','反复想什么|还有可处理的问题吗|可采取的动作|何时暂缓或找谁支持','重播昨天的争论|不知道朋友介意哪句|问她是否愿意谈|今晚先去休息'],
    values:['价值澄清','分开整理自己在乎的、外界的期待以及现实约束。','values','要做的选择|我在乎的生活|外界期待|现实约束|愿意尝试的事','是否换城市|能陪家人吃饭|头衔更响亮|通勤与租金|先向同事了解普通工作日']
  };
  const full=['发生了什么','当时的想法','当时的感受','支持这个想法的事实','还遗漏了什么','更完整的理解','下一步或所需支持'];
  const scenes={
    '自由记录':['可写一句你愿意谈的日常小事。','有哪些念头出现？','还有什么有待了解？'],
    '工作失误':['汇报里漏了一项数据。','我担心同事觉得我不可靠。','漏项需要更正。其他数据已核对，反馈还未知。'],
    '任务拖延':['连续两晚没有打开报名表。','我觉得自己肯定做不到。','其中一项材料还没拿到，我能先核对其余条件。'],
    '人际冲突':['室友昨晚没有提前告知就带朋友回来。','我怀疑她完全不在乎我。','噪音影响了我。我想和她约定访客到来前先沟通。'],
    '自我否定':['第一篇文章收到一条批评。','我想自己可能不适合写东西。','这条评论指出一个例子不清楚，我能先修订那一段。'],
    '选择困难':['两份工作分别有通勤和学习机会的优势。','我怕选哪个都会后悔。','我可以先核实带教安排，再衡量通勤的实际影响。']
  };
  function openTool(host,state,save,key='facts',done,record){
    const [title,intro,cite,labels,examples]=tools[key];
    let mode=record?.mode||'快速版',scene=record?.scene||'自由记录',answers={...(record?.answers||{})},step=0;
    const finish=done||(()=>window.renderGardenThinking(host,state,save));
    function names(){return key==='facts'&&mode==='完整版'?full:labels.split('|');}
    function contextExample(label){
      if(key!=='facts')return examples.split('|')[names().indexOf(label)];
      const [fact,thought,alternative]=scenes[scene]||scenes['自由记录'];
      return ({'发生了什么':fact,'当时的想法':thought,'另一种理解':alternative,'更完整的理解':alternative})[label]||'可用自己的话记录，也可以跳过。';
    }
    function page(){
      host.replaceChildren(tag('h2',title),tag('p',intro));
      if(!step&&key==='facts'){
        const modeSelect=select(['快速版','完整版'],mode,'练习长度',v=>{mode=v;page();});
        const sceneSelect=select(Object.keys(scenes),scene,'情境示例',v=>{scene=v;page();});
        host.append(actions(modeSelect,sceneSelect));
      }
      const prompts=names(),label=prompts[step],wrap=tag('label'),value=tag('textarea');
      host.append(tag('small','第 '+(step+1)+' / '+prompts.length+' 步 · 可跳过'),tag('p','示例 · '+contextExample(label)));
      value.value=answers[label]||'';value.placeholder='写下自己的内容，或跳过';value.oninput=()=>{answers[label]=value.value;};
      wrap.append(tag('strong',label),value);host.append(wrap);
      const nav=actions();if(step>0)nav.append(button('上一步',()=>{step--;page();}));
      nav.append(button(step===prompts.length-1?'查看思考卡':'下一步',next),button('跳过这一步',next),button('退出本次练习',finish));host.append(nav,source(cite));
      if(step)value.focus();
    }
    function next(){if(step+1<names().length){step++;page();}else summary();}
    function select(options,value,label,change){const wrap=tag('label',label+' '),s=tag('select');options.forEach(x=>s.add(new Option(x,x)));s.value=value;s.onchange=()=>change(s.value);wrap.append(s);return wrap;}
    function summary(){
      const entries=names().filter(n=>answers[n]?.trim()).map(n=>[n,answers[n].trim()]);
      const text=[title,...entries.map(([k,v])=>k+'：'+v)].join('\n');
      host.replaceChildren(tag('h2','我的思考卡'),tag('h3',title));
      if(!entries.length)host.append(tag('p','这次没有填写内容。你可以返回记录，也可以结束。'));
      entries.forEach(([k,v])=>field(k,v,host));
      const msg=tag('p');msg.setAttribute('role','status');const ops=actions(button('返回修改',()=>{step=0;page();}),button('结束',finish));
      if(entries.length){
        ops.append(button('复制',async()=>{try{await navigator.clipboard.writeText(text);msg.textContent='已复制。';}catch{const area=tag('textarea');area.value=text;msg.replaceChildren('请复制以下文字',area);area.select();}}),
          button('导出文字',()=>{const a=tag('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));a.download=title+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}),
          button('保存到我的有效方法',()=>{state.thinkingMethods??=[];const entry={id:record?.id||crypto.randomUUID(),tool:key,mode,scene,answers:Object.fromEntries(entries),date:new Date().toISOString()};state.thinkingMethods=state.thinkingMethods.filter(v=>v.id!==entry.id);state.thinkingMethods.unshift(entry);save();record=entry;msg.textContent='已保存在本机。';}));
      }
      host.append(ops,msg);
    }
    page();
  }
  function renderThinking(host,state,save){
    function reset(){renderThinking(host,state,save);}
    host.replaceChildren(tag('h2','思维探索'),tag('p','从一件具体的小事开始，看看当时的想法、实际发生的事，以及还有哪些解释。'),actions(button('开始认知探索',()=>openTool(host,state,save,'facts',reset))));
    for(const group of ['常见的思考偏差','其他心理与行为倾向']){
      const section=tag('section');section.append(tag('h3',group));
      const grid=tag('div');grid.className='garden-gallery';section.append(grid);for(const p of window.gardenPatterns.filter(x=>x.group===group)){
        const d=tag('details');d.append(tag('summary',p.name),tag('small',p.english),tag('p',p.meaning));
        [['生活情境（虚构示例）',p.scenes],['为什么会这样想',p.reason],['应当认真对待的现实',p.limit],['可以怎样尝试',p.steps],['问问自己',p.questions],['一种可能的理解（示例）',p.alternative]].forEach(([k,v])=>field(k,v,d));
        d.append(actions(button('试试「'+tools[p.tool][0]+'」',()=>openTool(host,state,save,p.tool,reset))),source(p.source));const card=tag('article');card.append(tag('p',p.meaning),d,button('保存有效方法至说明书',()=>window.addGardenManual(state,save,{category:'思考方式',text:p.steps,ref:'pattern:'+p.name})));grid.append(card);
      }
      host.append(section);
    }
    const saved=tag('section'),search=tag('input'),results=tag('div');search.type='search';search.placeholder='搜索已保存的方法';search.setAttribute('aria-label','搜索我的有效方法');
    function showSaved(){results.replaceChildren();const term=search.value.trim(),rows=(state.thinkingMethods||[]).filter(r=>tools[r.tool]&&[tools[r.tool][0],r.scene,...Object.values(r.answers||{})].some(v=>String(v).includes(term)));
      if(!rows.length)results.append(tag('p',term?'没有匹配的方法。':'主动保存的思考卡会出现在这里。'));
      rows.forEach(r=>{const d=tag('details'),name=tools[r.tool][0];d.append(tag('summary',name+' · '+new Date(r.date).toLocaleDateString('zh-CN')));Object.entries(r.answers||{}).forEach(([k,v])=>field(k,v,d));
        d.append(actions(button('编辑',()=>openTool(host,state,save,r.tool,reset,r)),button('删除',()=>{if(!confirm('删除这张思考卡？'))return;state.thinkingMethods=state.thinkingMethods.filter(x=>x.id!==r.id);save();showSaved();})));results.append(d);});
    }
    search.oninput=showSaved;saved.append(tag('h3','我的有效方法'),search,results);host.append(saved);showSaved();
  }
  window.gardenPractice={tools,openTool,tag,button,field,source,actions};
  window.renderGardenThinking=renderThinking;
})();
