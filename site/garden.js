(() => {
  const $ = id => document.getElementById(id);
  const library = window.gardenContent;
  const id = card => [card.category,card.theme,card.title].join('|');
  const lookup = new Map(library.map(card=>[id(card),card]));
  const day = () => new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Shanghai'});
  const account = () => localStorage.getItem('daily-map-account-user-v1') || localStorage.getItem('daily-map-sync-key-v1') || 'local';
  const identity = account();
  const key = 'inner-garden-v1:'+identity;
  const defaults = () => ({favorites:[],feedback:{},history:[],sessions:[],personal:true,directions:[],traits:[]});
  const state = defaults();
  try { Object.assign(state,GardenLinks.state()); }
  catch { $('notice').textContent='成长记录读取失败，暂时停止写入。';return; }
  function save() {
    if(account()!==identity){location.reload();return;}
    try { GardenLinks.save(state); }
    catch { $('notice').textContent='浏览器无法保存本次更改。你可以在隐私设置中导出记录。'; }
  }
  window.addEventListener('storage',e=>{if(account()!==identity||e.key===key)location.reload();});
  const el = (tag,txt,cls) => {const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n;};
  function button(label,fn){const b=el('button',label);b.type='button';b.onclick=fn;return b;}
  const categories=[...new Set(library.map(c=>c.category))];
  const traitCategories=['人生与成长','人生与成长','积极状态与优势','行动与执行','行动与执行','行动与执行','关系与边界','关系与边界','关系与边界','人生与成长','积极状态与优势','情绪与恢复'];
  const traitNames='分析洞察 学习求知 创造想象 目标规划 实践行动 责任坚持 共情理解 沟通表达 自我边界 灵活调整 勇气尝试 恢复与希望'.split(' ');
  function selectDaily(change=false){
    const date=day();
    if(!change&&state.daily?.date===date&&lookup.has(state.daily.id))return lookup.get(state.daily.id);
    const threshold=Date.parse(date)-30*86400000;
    state.history=state.history.filter(x=>Date.parse(x.date)>=threshold);
    const seen=new Set(state.history.map(x=>x.id));
    let pool=library.filter(x=>!seen.has(id(x)));
    if(!pool.length)pool=library.filter(x=>id(x)!==state.daily?.id);
    const favored=new Set([...state.favorites,...Object.keys(state.feedback).filter(k=>state.feedback[k]==='有共鸣')].map(k=>lookup.get(k)?.theme));
    const traits=new Set((state.profile?.version===2?state.traits||[]:[]).map(t=>traitCategories[traitNames.indexOf(t)]));
    const weights=pool.map(c=>state.personal?(state.feedback[id(c)]==='不太适合'?0.2:1)+(favored.has(c.theme)?0.8:0)+(state.directions.includes(c.category)?1:0)+(traits.has(c.category)?0.7:0)+(state.contextual!==false&&state.sessions.at(-1)?.date===date&&c.category==='行动与执行'?0.5:0):1);
    let point=Math.random()*weights.reduce((a,b)=>a+b,0);
    const card=pool[weights.findIndex(w=>(point-=w)<0)]||pool[0];
    state.daily={date,id:id(card)};state.history.push(state.daily);save();return card;
  }
  function paint(host,card,next,heading){
    host.replaceChildren();const title=el('h2',card.title);if(heading)title.id='letter-title';
    const detail=el('details');detail.append(el('summary','实践建议'),el('p',card.practice));
    const actions=el('div',undefined,'actions'),cardId=id(card);
    const fav=button('',()=>{if(state.favorites.includes(cardId))state.favorites=state.favorites.filter(k=>k!==cardId);else state.favorites.push(cardId);save();paint(host,card,next,heading);});
    const on=state.favorites.includes(cardId);fav.textContent=on?'已收藏':'收藏';fav.setAttribute('aria-pressed',on);
    actions.append(fav,button('换一篇',next));if(heading)actions.append(button('阅读完整专题',()=>{window.openGardenTopic(card.theme);}));
    const feedback=el('details'),options=el('div',undefined,'actions');feedback.append(el('summary','这篇读起来怎么样？'),options);
    for(const name of ['有共鸣','一般','不太适合']){
      const b=button(name,()=>{state.feedback[cardId]=name;save();for(const item of options.children)item.setAttribute('aria-pressed',item===b);});
      b.setAttribute('aria-pressed',state.feedback[cardId]===name);options.append(b);
    }
    host.append(title,el('p',card.body,'reading'),el('p',[card.theme,card.type,'原创'].join(' · '),'source'),detail,actions,feedback);
  }
  function daily(change){$('day').textContent=day();paint($('letter'),selectDaily(change),()=>daily(true),true);}
  function favorites(host){
    host.append(el('h2','收藏的寄语'));
    const search=el('input');search.type='search';search.placeholder='搜索标题或主题';search.setAttribute('aria-label',search.placeholder);
    const list=el('div');host.append(search,list);
    function draw(){list.replaceChildren();for(const key of state.favorites){const c=lookup.get(key);if(!c||![c.title,c.body,c.theme].join(' ').includes(search.value.trim()))continue;
      const item=el('article');item.append(el('h3',c.title),el('p',c.body),button('取消收藏',()=>{state.favorites=state.favorites.filter(x=>x!==key);save();draw();daily();}));list.append(item);}
      if(!list.children.length)list.append(el('p','没有符合条件的收藏。'));}
    search.oninput=draw;draw();
  }
  function preferences(){
    const host=$('preferences');host.replaceChildren(el('p','花园记录默认保存在本机。开启账号同步后，测评、说明书、实验与观察笔记也会随账号加密同步。工作台的练习草稿和方法卡仅保存在此设备；主动加入说明书或实验室的内容遵循对应栏目的同步设置。'));
    const row=el('div',undefined,'actions');
    function check(label,on,fn){const wrap=el('label'),input=el('input');input.type='checkbox';input.checked=on;input.onchange=()=>fn(input.checked);wrap.append(input,document.createTextNode(label));return wrap;}
    host.append(check('此设备同步花园记录',GardenLinks.enabled(),v=>{try{GardenLinks.toggle(v,state);}catch(e){alert(e.message);preferences();}}),check('个性化推荐',state.personal,v=>{state.personal=v;save();}),check('结合最近的行动记录推荐',state.contextual!==false,v=>{state.contextual=v;save();}),el('p','我愿意多读的主题'));
    for(const cat of categories)row.append(check(cat,state.directions.includes(cat),v=>{state.directions=state.directions.filter(x=>x!==cat);if(v)state.directions.push(cat);save();}));
    const ops=el('div',undefined,'actions');
    ops.append(button('查看收藏',()=>{location.hash='favorites';route();}),button('清除推荐历史',()=>{if(confirm('清除寄语推荐历史？收藏将保留。')){state.history=[];delete state.daily;save();daily();}}),button('导出成长记录',()=>{
      const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));const a=el('a');a.href=url;a.download='内在花园-'+day()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    }),button('删除本机成长记录',()=>{if(confirm('永久删除当前身份在本机保存的探索、行动、收藏及成长记录？')){localStorage.removeItem(key);sessionStorage.removeItem('garden-clock:'+identity);sessionStorage.removeItem('garden-task:'+identity);location.replace('garden.html');}}));
    host.append(row,ops);
  }
  function route(){const hash=location.hash.slice(1),name=hash==='growth'?'lab':hash,host=$('panel');const render={profile:window.renderGardenProfile,manual:window.renderGardenManual,support:window.renderGardenSupport,thinking:window.renderGardenThinking,action:window.renderGardenAction,lab:window.renderGardenLab,workbench:window.renderWorkbench,favorites}[name];host.replaceChildren();host.hidden=!render;const live=$('ongoing');live.replaceChildren();live.hidden=!!render;if(!render){live.append(el('h2','进行中的实验'));const rows=(state.lab?.experiments||[]).filter(e=>e.status==='进行中');if(!rows.length)live.append(el('p','目前没有进行中的实验。'));for(const e of rows){const a=el('a',e.name);a.href='garden.html?experiment='+encodeURIComponent(e.id)+'#lab';live.append(a);}}
    document.querySelectorAll('.paths a').forEach(a=>{if(a.hash===location.hash||(a.hash==='#workbench'&&['support','action','thinking'].includes(name)))a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
    if(render){render(host,state,save);if(['support','thinking','action'].includes(name)){const a=el('a','‹ 成长工作台');a.href='#workbench';host.prepend(a);}if(name==='profile'){const a=el('a','打开个人使用说明书');a.href='#manual';host.prepend(a);}host.focus({preventScroll:true});host.scrollIntoView({block:'start'});}
  }
  window.addEventListener('sync:identity-changed',()=>location.reload());
  window.addEventListener('sync:updated',()=>{if(account()!==identity){location.reload();return;}if(GardenLinks.enabled()){const remote=GardenLinks.shared();if(remote&&JSON.stringify(remote)!==JSON.stringify(state)){localStorage.setItem(key,JSON.stringify(remote));location.reload();}}});
  daily();preferences();route();window.addEventListener('hashchange',route);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(account()!==identity)location.reload();else if(state.daily?.date!==day())daily();}});
})();
