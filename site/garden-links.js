(()=>{
 const identity=()=>localStorage.getItem('daily-map-account-user-v1')||localStorage.getItem('daily-map-sync-key-v1')||'local';
 const localKey=()=> 'inner-garden-v1:'+identity(), reflection='daily-task-map-reflections-v1';
 function shared(){return JSON.parse(localStorage.getItem(reflection)||'{}')['@garden:'+identity()];}
 const enabled=()=>!!localStorage.getItem('daily-map-account-user-v1')&&localStorage.getItem('garden-sync:'+identity())==='on';
 function state(){return (enabled()?shared():null)||JSON.parse(localStorage.getItem(localKey())||'null')||{};}
 function save(value){localStorage.setItem(localKey(),JSON.stringify(value));if(enabled()){const r=JSON.parse(localStorage.getItem(reflection)||'{}');r['@garden:'+identity()]=value;localStorage.setItem(reflection,JSON.stringify(r));}}
 function toggle(value,local){if(value&&!localStorage.getItem('daily-map-account-user-v1'))throw Error('请先在每日待办登录账号');const cloud=value&&shared();
 if(cloud&&JSON.stringify(cloud)!==JSON.stringify(local)&&!confirm('此设备将载入账号已有的花园记录。本机内容可先在隐私设置中导出。继续？'))return;
 localStorage.setItem('garden-sync:'+identity(),value?'on':'off');if(value)save(cloud||local);location.reload();}
 function goals(){const meta=JSON.parse(localStorage.getItem('daily-task-map-v1')||'{}')['@plans-v2']||{};return [['year',meta.yearGoals],['month',meta.monthGoals],['legacy',meta.plans]].flatMap(([kind,map])=>Object.values(map||{}).map(g=>({...g,kind,period:g.month||g.year||'',inactive:g.archived||g.done||g.progress>=100||(g.type==='count'&&g.actual>=g.target)})));}
 function url(g){return 'plans.html?goal='+encodeURIComponent(g.id)+'&period='+encodeURIComponent(g.period)+'&kind='+g.kind+'#'+(g.kind==='legacy'?'history-plans':'plans');}
 window.GardenLinks={identity,state,save,enabled,toggle,goals,url,shared,localKey};
})();
