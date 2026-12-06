(() => {
  const categories=['优势与特质','价值','有效支持','提醒负担','思考方式','行动设置','精力活动'];
  const sources={assessment:'测评推测 · 待确认',confirmed:'我明确确认的内容',practice:'我在实践中确认的经验'};
  const node=(tag,text)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;return el;};
  const btn=(text,click)=>{const el=node('button',text);el.type='button';el.onclick=click;return el;};
  window.addGardenManual=(state,save,{category,text,source='confirmed',ref=''})=>{
    text=String(text||'').trim();
    if(!text||!categories.includes(category)||!Object.hasOwn(sources,source))return;
    const entries=state.manualEntries??=[];
    const existing=ref&&entries.find(x=>x.ref===ref);
    if(existing)return existing;
    const entry={id:crypto.randomUUID(),category,text,source,ref,date:new Date().toISOString()};
    entries.push(entry);save();return entry;
  };
  window.renderGardenManual=(host,state,save)=>{
    const entries=()=>state.manualEntries||[];
    host.replaceChildren(node('h2','个人使用说明书'),node('p','留下你愿意记住的经验。测评里的猜想可以慢慢核对，自己试过的办法可以留下具体情境。'));
    const search=node('input');search.type='search';search.placeholder='搜索内容、来源或类别';search.setAttribute('aria-label','搜索说明书');
    const editor=node('section'),list=node('div'),status=node('output');status.setAttribute('aria-live','polite');
    function form(entry){
      editor.replaceChildren();const f=node('form'),kind=node('select'),source=node('select'),body=node('textarea');
      for(const c of categories)kind.add(new Option(c,c));kind.value=entry?.category||categories[0];
      for(const [k,v] of Object.entries(sources))source.add(new Option(v,k));source.value=entry?.source||'confirmed';
      body.required=true;body.rows=3;body.value=entry?.text||'';
      for(const [name,field] of [['类别',kind],['来源',source],['我想记住的事',body]]){
        const label=node('label',name+' ');label.append(field);f.append(label);
      }
      const submit=node('button','保存这条内容');submit.type='submit';
      f.append(submit,btn('取消',()=>editor.replaceChildren()));
      f.onsubmit=e=>{e.preventDefault();if(!body.value.trim()){body.focus();return;}
        if(entry){Object.assign(entry,{category:kind.value,source:source.value,text:body.value.trim()});save();}
        else window.addGardenManual(state,save,{category:kind.value,source:source.value,text:body.value});
        editor.replaceChildren();show();status.textContent='已保存。';
      };editor.append(f);body.focus();
    }
    function show(){
      list.replaceChildren();const term=search.value.trim().toLocaleLowerCase();
      const filtered=entries().filter(e=>[e.text,e.category,sources[e.source]].join(' ').toLocaleLowerCase().includes(term));
      if(!filtered.length){list.append(node('p',term?'没有找到匹配内容。':'这里还没有条目。你可以写下一种对自己有用的做法。'));return;}
      for(const category of categories){
        const subset=filtered.filter(e=>e.category===category);if(!subset.length)continue;
        list.append(node('h3',category));
        for(const e of subset){
          const item=node('article');item.append(node('small',sources[e.source]),node('p',e.text));
          if(e.source==='assessment')item.append(btn('符合我',()=>{e.source='confirmed';save();show();}));
          item.append(btn('编辑',()=>form(e)),btn('删除',()=>{if(!confirm('删除这条说明书内容？'))return;state.manualEntries=entries().filter(x=>x.id!==e.id);editor.replaceChildren();save();show();}));
          list.append(item);
        }
      }
    }
    const exp=btn('导出说明书',()=>{
      const text=['我的个人使用说明书',...entries().map(e=>e.category+'｜'+sources[e.source]+'\n'+e.text)].join('\n\n');
      const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));const a=node('a');a.href=url;a.download='个人使用说明书.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    });
    search.oninput=show;host.append(search,btn('补充一条',()=>form()),exp,status,editor,list);show();
  };
})();
