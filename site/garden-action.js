(() => {
  let clock;
  const dateAt = time => new Intl.DateTimeFormat('sv-SE', {
    timeZone:'Asia/Shanghai', year:'numeric',month:'2-digit',day:'2-digit'
  }).format(time);
  function node(tag, text) {
    const result = document.createElement(tag);
    if (text !== undefined) result.textContent = text;
    return result;
  }
  function button(text, handler) {
    const result = node('button', text);
    result.type = 'button';
    result.onclick = handler;
    return result;
  }
  function read(key) {
    try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; }
  }
  function scoreSelect(label, value, onChange) {
    const field = node('label',label+' ');
    const input = node('select');
    input.add(new Option('跳过',''));
    for (let n=0; n<=10; n++) input.add(new Option(String(n)+(n===0?' · 几乎没有困难':n===10?' · 非常困难':''),String(n)));
    input.value = value==null ? '' : String(value);
    input.onchange = () => onChange(input.value==='' ? null : Number(input.value));
    field.append(input);
    return field;
  }
  window.renderGardenAction = function(host,state,save) {
    clearInterval(clock);
    const owner = localStorage.getItem('daily-map-account-user-v1') || localStorage.getItem('daily-map-sync-key-v1') || 'local';
    const key = 'garden-clock:'+owner, handoffKey = 'garden-task:'+owner;
    let timer = read(key), incoming = read(handoffKey);
    const notice = node('p');
    notice.setAttribute('role','status');
    function persist() {
      try {
        if (timer) sessionStorage.setItem(key, JSON.stringify(timer));
        else sessionStorage.removeItem(key);
      } catch { notice.textContent = '当前浏览器无法保存计时进度，关闭页面会结束这次计时。'; }
    }
    function consume() {
      try { sessionStorage.removeItem(handoffKey); } catch {}
      incoming = null;
    }
    const contracts=['只投入时间，不要求完成','取得一些进展','完成一个可修改版本','按原计划完成'];
    const strategies=['时间较短','没有完成压力','隐藏其他任务','明确目标','可以随时休息','没有明显帮助','其他'];
    function fresh(title='',taskId=null) {
      const pref=state.actionPreference||{};
      return {id:crypto.randomUUID(),title,taskId,before:null,after:null,stage:'setup',minutes:pref.minutes||'5',custom:pref.custom||'',mode:pref.mode||'启动',contract:pref.contract||contracts[0],accumulated:0};
    }
    function preferences(){
      state.actionPreference={mode:timer.mode||'启动',contract:timer.contract||contracts[0],minutes:timer.minutes,custom:timer.custom||''};
      save();notice.textContent='已保存，下次进入行动空间会沿用这些设置。';
    }
    function choose(label,options,value,change){
      const wrap=node('label',label+' '),select=node('select');
      for(const option of options)select.add(new Option(option,option));
      select.value=value||options[0];select.onchange=()=>change(select.value);wrap.append(select);return wrap;
    }
    function optional(title,...children){
      const detail=node('details');detail.append(node('summary',title),...children);return detail;
    }
    function agreement(){
      const accept=node('label','我能接受的结果（选填） '),input=node('input');input.maxLength=160;input.value=timer.accept||'';
      input.oninput=()=>{timer.accept=input.value;persist();};accept.append(input);
      return optional('调整本次任务契约',choose('这次的目的',contracts,timer.contract,v=>{timer.contract=v;persist();}),accept,button('将当前设置存为默认',preferences));
    }
    if (!timer || timer.stage==='setup' && incoming) {
      timer = fresh(incoming?.title,incoming?.taskId);
      consume();persist();
    }
    function displayTime(ms) {
      const seconds = Math.ceil(Math.max(0,ms)/1000);
      return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
    }
    function accrue(now) {
      if (timer.stage==='running') timer.accumulated+=Math.max(0,Math.min(now,timer.deadline)-timer.started);
    }
    function tick() {
      if (!host.isConnected || !notice.isConnected) { clearInterval(clock);return; }
      if (timer.stage!=='running') return;
      const now = Date.now();
      if (now>=timer.deadline) {
        accrue(now);timer.stage='elapsed';timer.remaining=0;persist();draw();
      } else {
        const output=host.querySelector('[role=timer]');
        if(output) output.textContent=displayTime(timer.deadline-now);
      }
    }
    function start(ms) {
      const now=Date.now();
      timer.started=now;timer.deadline=now+ms;timer.stage='running';persist();draw();
    }
    function finish() {
      accrue(Date.now());timer.stage='review';persist();draw();
    }
    function draw() {
      clearInterval(clock);
      host.replaceChildren();
      const field = node('div');
      field.className='garden-action-fields';
      const controls = node('div');controls.className='garden-action-controls';
      const back=node('a','返回待办');back.href='index.html';
      host.append(field,controls,notice);
      if(incoming){
        field.append(node('p','这次行动还在这里。要继续「'+timer.title+'」，还是开始新选的任务？'));
        controls.append(button('继续上次行动',()=>{consume();draw();}),button('放下上次，开始新任务',()=>{
          timer=fresh(incoming.title,incoming.taskId);consume();persist();draw();
        }));
        return;
      }
      if (timer.stage==='setup') {
        field.append(node('h2','行动空间'));
        const modes=node('div');modes.className='garden-gallery';
        for(const v of ['启动','沉浸','减负','恢复']){const pick=button(v,()=>{timer.mode=v;persist();draw();});pick.setAttribute('aria-pressed',timer.mode===v);modes.append(pick);}field.append(modes);
        if(timer.mode==='减负'){
          field.append(node('p','打开轻量视图，只保留你选中的今日重点。'));
          const light=node('a','进入每日待办的轻量模式');light.href='index.html?view=light';controls.append(light);return;
        }
        field.append(node('p',timer.mode==='沉浸'?'计时期间只展示手上的任务和计时操作。':timer.mode==='恢复'?'从上次停下的地方继续，也可以自己写下这次想接着做的事。':'给眼前这件事留一小段时间，做到哪里都可以。'));
        const history=node('details');history.append(node('summary','回看我的行动记录'));
        const previous=(state.sessions||[]).slice().reverse();
        if(!previous.length)history.append(node('p','还没有保存过行动尝试。'));
        for(const record of previous){
          const row=node('article');row.append(node('h3',record.title),node('p',record.date+' · 会话 '+displayTime(record.seconds*1000)));
          if(record.note)row.append(node('p',record.note));if(record.strategy)row.append(node('p',record.strategy));
          row.append(button('接着做这件事',()=>{timer.title=record.title;timer.taskId=record.taskId||null;timer.mode='恢复';timer.resumeFrom=record.id;persist();draw();}));history.append(row);
        }
        history.open=timer.mode==='恢复'&&!timer.resumeFrom;field.append(history);
        const label=node('label','这次想做什么 ');
        const title=node('input');title.maxLength=160;title.placeholder='写下任务名称';title.value=timer.title;
        title.oninput=()=>{timer.title=title.value;persist();};label.append(title);
        const taskDate=node('input');taskDate.type='date';taskDate.setAttribute('aria-label','待办日期');
        const choices=node('select');choices.setAttribute('aria-label','关联具体待办');
        const entries=PlanModel.entries(PlanModel.readWithTaskIds()).filter(e=>e.date&&!e.task.done&&e.task.type!=='category'&&!['cancel','archived'].includes(e.task.boardStatus));
        taskDate.value=timer.taskDate||entries.find(e=>e.task.id===timer.taskId)?.date||PlanModel.today();
        function listTasks(){choices.replaceChildren(new Option('独立行动',''));for(const e of entries.filter(e=>e.date===taskDate.value))choices.add(new Option(e.task.title,e.task.id));choices.value=timer.taskId||'';}
        taskDate.onchange=()=>{timer.taskDate=taskDate.value;timer.taskId=null;listTasks();persist();};choices.onchange=()=>{timer.taskId=choices.value||null;if(timer.taskId)timer.title=title.value=choices.selectedOptions[0].text;persist();};listTasks();field.append(taskDate,choices);
        const duration=node('label','给自己 ');
        const select=node('select');
        for (const n of ['2','5','10','15','25','45','custom']) select.add(new Option(n==='custom'?'自定义':n+' 分钟',n));
        select.value=timer.minutes;
        const customLabel=node('label','自定义分钟数 ');
        const custom=node('input');custom.type='number';custom.min='1';custom.max='1440';custom.step='1';custom.value=timer.custom;
        customLabel.append(custom);customLabel.hidden=select.value!=='custom';
        select.onchange=()=>{timer.minutes=select.value;customLabel.hidden=select.value!=='custom';persist();};
        custom.oninput=()=>{timer.custom=custom.value;persist();};
        duration.append(select);
        field.append(label,duration,customLabel,agreement(),optional('记录开始前的感受（选填）',scoreSelect('想到这件事，开始有多难？',timer.before,v=>{timer.before=v;persist();})));
        controls.append(button('开始计时',()=>{
          const minutes=Number(timer.minutes==='custom'?timer.custom:timer.minutes);
          if (!timer.title.trim()) {title.focus();notice.textContent='请先写下这次想做的事。';return;}
          if (!Number.isInteger(minutes)||minutes<1||minutes>1440) {custom.focus();notice.textContent='请输入 1 至 1440 的整分钟数。';return;}
          timer.title=timer.title.trim();timer.date=dateAt(Date.now());notice.textContent='';start(minutes*60000);
        }),back);
        return;
      }
      field.append(node('h3',timer.title));
      if (timer.stage==='review') {
        field.append(node('p','本次计时会话 '+displayTime(timer.accumulated)+'。你可以记下真实体验，也可以直接离开。'));
        if(timer.taskId){
          const current=()=>{const data=PlanModel.read();return [data,PlanModel.entries(data).find(e=>e.task.id===timer.taskId)];};
          const [data,entry]=current();if(entry&&!entry.task.done){
            const dest=node('input');dest.type='date';dest.value=entry.date;dest.setAttribute('aria-label','重新安排至');
            field.append(button('完成原任务',()=>{if(!confirm('标记这项待办为已完成？'))return;const [d,e]=current();if(e){PlanModel.change(e.task,'done');PlanModel.write(d);draw();}}),dest,button('重新安排',()=>{const [d,e]=current();if(e&&dest.value&&e.date!==dest.value&&confirm('移至 '+dest.value+'？')){DailyCarry.move(d,e,dest.value);PlanModel.write(d);draw();}}));
          }}
        const response=node('p');
        function compare(){
          const {before,after}=timer;
          response.textContent=before==null||after==null?'':('开始前 '+before+' 分，尝试后 '+after+' 分。'+
            (after<before?'这次比预想容易，可以把这段经历留给下次参考。':after===before?'这次和预想差不多。哪些条件影响了你的感受？':'这次比预想费力。下次可以换个时间、找些帮助，也可以先休息。'));
        }
        field.append(optional('记录尝试后的感受（选填）',scoreSelect('实际尝试后，感觉有多难？',timer.after,v=>{timer.after=v;persist();compare();}),response));compare();
        const reflection=node('label','这次尝试有什么值得记下的？（选填）');
        const note=node('textarea');note.rows=2;note.maxLength=1000;note.value=timer.note||'';
        note.oninput=()=>{timer.note=note.value;persist();};reflection.append(note);
        const helpful=node('label','这次对你有帮助的方法（选填）');
        const strategy=node('input');strategy.maxLength=160;strategy.value=timer.strategy||'';
        strategy.placeholder='例如：把通知静音，先读了一页';
        strategy.oninput=()=>{timer.strategy=strategy.value;persist();};helpful.append(strategy);
        field.append(choose('刚才什么对你最有帮助？',['暂不选择',...strategies],timer.help,v=>{timer.help=v;persist();}),optional('补充自己的记录',reflection,helpful),button('把此次行动设置存为默认',preferences));
        if(typeof window.addGardenManual==='function'){
          controls.append(button('加入我的使用说明书',()=>{
            const method=(timer.strategy||'').trim()||(!['没有明显帮助','其他','暂不选择'].includes(timer.help)&&timer.help);
            if(!method){notice.textContent='先选一个有帮助的方法，或补充自己的记录。';return;}
            window.addGardenManual(state,save,{category:'行动设置',text:method,source:'practice',ref:'action:'+timer.id});notice.textContent='这条方法已加入个人使用说明书。';
          }));
        }
        controls.append(button('保存这次尝试',()=>{
          const record={id:timer.id,date:timer.date,title:timer.title,before:timer.before,after:timer.after,seconds:Math.round(timer.accumulated/1000),note:(timer.note||'').trim(),strategy:(timer.strategy||'').trim()||(timer.help==='暂不选择'?'':timer.help)||'',taskId:timer.taskId||null,mode:timer.mode||'启动',contract:timer.contract||contracts[0],accept:timer.accept||'',resumeFrom:timer.resumeFrom||null};
          state.sessions ??= [];
          if (!state.sessions.some(r=>r.id===record.id))state.sessions.push(record);
          save();reset('已保存。你可以在行动空间回看这次尝试。');
        }),button('跳过记录',()=>reset('已结束这次行动。')),back);
        return;
      }
      if(timer.mode==='沉浸'){
        field.dataset.actionImmersive='true';
        const style=node('style','body:has([data-action-immersive]) main > :not(#panel),body:has([data-action-immersive]) > header{display:none}');field.append(style);
        controls.append(button('退出沉浸视图',()=>{timer.mode='启动';persist();draw();}));
      }
      field.append(node('p',timer.contract||contracts[0]));
      if(timer.accept)field.append(node('p','可以接受的结果 · '+timer.accept));
      field.append(agreement());
      const counter=node('output',displayTime(timer.stage==='running'?timer.deadline-Date.now():timer.remaining));
      counter.setAttribute('role','timer');counter.setAttribute('aria-label','剩余时间');counter.style.cssText='display:block;font-size:2.5rem;font-variant-numeric:tabular-nums';
      field.append(counter);
      if (timer.stage==='running') {
        controls.append(button('延长 5 分钟',()=>{timer.deadline+=300000;persist();draw();}),button('暂停',()=>{
          const now=Date.now();accrue(now);timer.remaining=Math.max(0,timer.deadline-now);timer.stage=timer.remaining?'paused':'elapsed';persist();draw();
        }));
        clock=setInterval(tick,250);if(Date.now()>=timer.deadline){tick();return;}
      } else if (timer.stage==='paused') {
        field.append(node('p','计时已暂停。'));controls.append(button('继续计时',()=>start(timer.remaining)));
      } else {
        field.append(node('p','这段时间到了。你可以收笔、休息，或再留两分钟。'));
        controls.append(button('再给自己 2 分钟',()=>start(120000)),button('先休息',finish));
      }
      controls.append(button('结束本次尝试',finish),back);
    }
    function reset(message) {
      timer=fresh();persist();draw();notice.textContent=message;
    }
    draw();
  };
})();
