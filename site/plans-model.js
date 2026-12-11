(() => {
  'use strict';
  const key='daily-task-map-v1', meta='@plans-v2', uuid=()=>crypto.randomUUID();
  const dateKey=s=>/^\d{4}-\d\d-\d\d$/.test(s);
  const today=(zone='Asia/Shanghai')=>new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  function read(){const data=JSON.parse(localStorage.getItem(key)||'{}');if(!data||Array.isArray(data)||typeof data!=='object')throw Error('待办数据格式无法读取');return data;}
  function write(data){localStorage.setItem(key,JSON.stringify(data));}
  function store(d){return d[meta]??={plans:{},sops:{},templates:{},favorites:{},backlog:[],canceled:{}};}
  function walk(list,visit,date,group){for(const task of list||[]){if(task.type!=='category')visit({task,list,date,group});walk(task.children,visit,date,group);}}
  function entries(data){const all=[];for(const [d,day] of Object.entries(data)){if(dateKey(d))for(const g of ['work','life'])walk(day[g],x=>all.push(x),d,g);}
    walk(data[meta]?.backlog,x=>all.push(x),'','work');return all;}
  function readWithTaskIds(){
    const data=read(), missing=entries(data).filter(e=>!e.task.id);
    if(missing.length){
      const backup=key+':before-task-ids:'+(localStorage.getItem('daily-map-account-user-v1')||'local');
      if(localStorage.getItem(backup)===null)localStorage.setItem(backup,JSON.stringify(data));
      for(const e of missing)e.task.id=uuid();
      write(data);
    }
    return data;
  }
  function status(t){return t.done?'done':t.boardStatus==='done'?'todo':t.boardStatus||'todo';}
  function change(t,s){t.done=s==='done';t.boardStatus=s;}
  function put(data,t,date,group='work'){const list=date?((data[date]??={work:[],life:[]})[group]??=[]):store(data).backlog;list.push(t);}
  function schedule(data,entry,date){if(entry.date===date)return;entry.list.splice(entry.list.indexOf(entry.task),1);put(data,entry.task,date,entry.group);}
  function task(title,planId='',milestoneId=''){return {id:uuid(),type:'task',title,done:false,boardStatus:'todo',priority:'',children:[],planId,milestoneId};}
  function applies(s,date){if(!s.enabled||s.archived||s.rule==='manual'||(s.start&&date<s.start)||(s.end&&date>s.end))return false;
    const d=new Date(date+'T12:00:00Z'), dow=d.getUTCDay(),n=d.getUTCDate();
    if(s.rule==='daily')return true;if(s.rule==='weekdays')return dow>0&&dow<6;
    if(s.rule==='weekly')return s.weekdays.includes(dow);
    if(s.rule==='monthly'){const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();return n===(s.monthEnd?Math.min(last,s.monthDay):s.monthDay);}return false;}
  function makeInstance(data,s,date,extra=false){
    const state=store(data), id=extra?uuid():['sop',s.id,date].join(':');
    if(!extra&&state.canceled[id]||entries(data).some(({task})=>task.id===id))return false;
    const item=task(s.title,s.planId);Object.assign(item,{id,time:s.time||'',notes:s.description||'',sopInstance:{id,templateId:s.id,version:s.version,date,automatic:!extra,steps:s.steps.map(x=>({...x,status:x.skip?'skip':'todo'}))}});
    put(data,item,date,s.group||'life');return true;}
  function ensureDate(date,data=read(),persist=write){
    const s=data[meta];if(!s)return data;let changed=false;
    for(const t of Object.values(s.sops)){const d=date||today(t.zone);if(applies(t,d)&&makeInstance(data,t,d))changed=true;}
    if(changed)persist(data);return data;}
  function cancelInstance(t,data){if(t.sopInstance?.automatic)store(data).canceled[t.id]=true;for(const ch of t.children||[])cancelInstance(ch,data);}
  function byPlan(d,id){return entries(d).filter(x=>x.task.planId===id);}
  function labelFor(t,d){return d[meta]?.plans?.[t.planId]?.title||'';}
  function progress(d,p){if(p.progressMode==='manual')return '手动 '+(p.progress||0)+'%';const list=byPlan(d,p.id).filter(x=>!['archived','cancel'].includes(status(x.task))&&(!x.task.sopInstance||x.task.countProgress));
    return list.length?'任务 '+list.filter(x=>x.task.done).length+'/'+list.length+' · '+Math.round(100*list.filter(x=>x.task.done).length/list.length)+'%':'尚未拆分任务';}
  window.PlanModel={read,readWithTaskIds,write,store,task,entries,status,change,put,schedule,applies,ensureDate,makeInstance,cancelInstance,byPlan,labelFor,progress,uuid,today};
})();
