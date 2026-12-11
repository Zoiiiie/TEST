(() => {
  let requestedTheme='',active=null;
  window.openGardenTopic=theme=>{
    requestedTheme=String(theme||'');
    if(location.hash!=='#support')location.hash='support';
    else if(active?.host.isConnected)window.renderGardenSupport(active.host,active.state,active.save);
  };
  window.renderGardenSupport=function(host,state,save){
    active={host,state,save};
    const {tag,button,actions,source,field,tools,openTool}=window.gardenPractice;
    const items=window.gardenFeatures,cards=window.gardenContent;
    const categories=[...new Set(cards.map(c=>c.category))];
    let category='',term='',chosenTheme='';
    function begin(key,back=home){openTool(host,state,save,key,back);}
    function home(){
      host.replaceChildren(tag('h2','心理支持'));
      const search=tag('input'),filter=tag('select'),sub=tag('select'),results=tag('div');
      search.type='search';search.placeholder='搜索主题、生活情境或关键词';search.setAttribute('aria-label','搜索心理支持');search.value=term;
      filter.setAttribute('aria-label','选择大类');filter.add(new Option('全部主题',''));categories.forEach(c=>filter.add(new Option(c,c)));filter.value=category;
      sub.setAttribute('aria-label','细分主题');
      function subOptions(){sub.replaceChildren(new Option('所有细分主题',''));if(category)[...new Set(cards.filter(c=>c.category===category).map(c=>c.theme))].forEach(t=>sub.add(new Option(t,t)));sub.value=chosenTheme;sub.hidden=!category;}
      function list(){
        term=search.value.trim();category=filter.value;chosenTheme=sub.value;
        const scope=c=>(!category||c.category===category)&&(!chosenTheme||c.theme===chosenTheme),match=(c,fields)=>scope(c)&&fields.some(v=>v.includes(term));
        const features=items.filter(c=>match(c,[c.title,c.theme,c.category,c.opening,c.example,c.concept]));
        results.replaceChildren(tag('h3','理解自己 · 深度专题'));
        if(!features.length)results.append(tag('p','当前筛选下暂无完整专题。可阅读相关短文，或清除筛选。'));
        const gallery=tag('div');gallery.className='garden-gallery';features.forEach(c=>{const p=tag('article');p.append(tag('small',c.theme),tag('h3',c.title),tag('p',c.opening),tag('small',c.example),button('阅读专题',()=>article(c)));gallery.append(p);});results.append(gallery);
        const shorts=cards.filter(c=>match(c,[c.title,c.body,c.theme,c.category]));const shortPane=tag('details');shortPane.append(tag('summary','此刻寄语 · '+shorts.length+' 篇'));let shown=0;
        const shortList=tag('div'),more=button('显示更多短文',appendMore);
        function appendMore(){shorts.slice(shown,shown+10).forEach(c=>{const d=tag('details');d.append(tag('summary',c.title),tag('p',c.body),tag('small',c.theme+' · 原创'));const pr=tag('details');pr.append(tag('summary','实践建议'),tag('p',c.practice));d.append(pr);shortList.append(d);});shown+=10;more.hidden=shown>=shorts.length;}
        appendMore();shortPane.append(shortList,more);results.append(shortPane);
      }
      search.oninput=list;filter.onchange=()=>{category=filter.value;chosenTheme='';subOptions();list();};sub.onchange=list;subOptions();
      const cats=actions();cats.className="garden-gallery";for(const v of ["",...categories])cats.append(button(v||"全部主题",()=>{filter.value=v;filter.onchange();}));const favorites=tag('details');favorites.append(tag('summary','收藏的专题'));for(const c of items.filter(x=>(state.supportFavorites||[]).includes(x.title)))favorites.append(button(c.title,()=>article(c)));host.append(cats,actions(search,sub),favorites,results);list();
      const box=tag('section');box.append(tag('h3','可以动手试试的工具'));
      const buttons=actions();Object.entries(tools).forEach(([key,[name]])=>buttons.append(button(name,()=>begin(key))));box.append(buttons);host.append(box);
      const help=tag('details');help.append(tag('summary','需要更多支持时'),tag('p','如果困扰持续影响生活，或你希望有人一起梳理，可以联系当地的心理咨询机构、精神心理科或家庭医生。遇到眼前的人身危险，请优先寻求当地紧急服务。'),source('values'));host.append(help);
    }
    function article(c){
      host.replaceChildren(button('返回心理支持',home),tag('small',c.category+' · '+c.theme+' · 原创'),tag('h2',c.title),tag('p',c.opening));
      const fav=state.supportFavorites??=[];host.append(button(fav.includes(c.title)?'取消收藏专题':'收藏专题',()=>{if(fav.includes(c.title))fav.splice(fav.indexOf(c.title),1);else fav.push(c.title);save();article(c);}));

      field(c.concept,c.mechanism,host);field('一个生活场景（虚构示例）',c.example,host);field('还可以怎样理解',c.angles,host);
      const action=tag('details');action.append(tag('summary','尝试改变'));field('可以试试',c.method,action);field('留给自己的问题',c.question,action);
      action.append(button('实践一下 · '+tools[c.tool][0],()=>begin(c.tool,()=>article(c))));host.append(action,tag('blockquote',c.memory));
      const related=tag('a','探索相关思维模式');related.href='#thinking';const focus=tag('a','前往行动空间');focus.href='#action';host.append(actions(related,focus),source(c.source));
    }
    if(requestedTheme){
      const theme=requestedTheme;requestedTheme='';const exact=items.find(i=>i.theme===theme||i.title===theme);
      if(exact){article(exact);return;}
      const short=cards.find(c=>c.theme===theme);const similar=short&&items.find(i=>i.category===short.category);
      if(similar){article(similar);return;}
    }
    home();
  };
})();
