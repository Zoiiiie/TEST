(() => {
'use strict';
const M=window.PlanModel,$=id=>document.getElementById(id),app=$('app'),dlg=$('dialog'),fields=$('fields');
let data,db,focused='',mode='board',q='',filter='',onlyFav=false, filters={}, editingBase='', error='';
const statuses={todo:'待处理',doing:'进行中',blocked:'等待或受阻',done:'已完成',cancel:'已取消',archived:'已归档'};
const planStates=['未开始','进行中','暂停','已完成','已归档'];
const priorities={'':'未设置',high:'高',medium:'中',low:'低'};
const taskPriorities={...priorities,...Object.fromEntries(['重要且紧急','重要不紧急','紧急不重要','不紧急不重要'].map(x=>[x,x]))};
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
function button(label,fn){const b=el('button',label);b.type='button';b.onclick=()=>safe(fn);return b;}
function safe(fn){try{return fn();}catch(e){error=e.message;$('status').textContent=error;}}
function write(){guard();M.write(data);error='';render();$('status').textContent='本机已保存';}
function row(...nodes){const n=el('div',undefined,'row');n.append(...nodes);return n;}
function opt(vals,selected=''){const n=el('select');for(const [v,label] of Object.entries(vals))n.add(new Option(label,v));n.value=selected;return n;}
function field(name,type='text',val='',opts={},parent=fields){const l=el('label',name);let n;if(type==='select')n=opt(opts,val);else if(type==='textarea'){n=el('textarea');n.value=val||'';}else{n=el('input');n.type=type;if(type==='checkbox')n.checked=!!val;else n.value=val??'';}l.append(n);parent.append(l);return n;}
function form(title,draw,submit='保存'){guard();fields.replaceChildren();$('form-title').textContent=title;$('submit').textContent=submit;editingBase=localStorage.getItem('daily-task-map-v1');const fn=draw();$('form').onsubmit=e=>{e.preventDefault();safe(()=>{if(localStorage.getItem('daily-task-map-v1')!==editingBase){throw Error('另一视图已更新数据。请复制当前输入，关闭弹窗后重新编辑。');}fn();M.write(data);dlg.close();render();});};dlg.showModal();}
$('close').onclick=()=>dlg.close();
let month=M.today().slice(0,7), base, lastDay=M.today();
function guard(){if(localStorage.getItem('daily-task-map-v1')!==base)throw Error('另一视图已更新数据，请刷新后再保存。');}
function saveAreas(year,areas,expected){
 const raw=localStorage.getItem('daily-task-map-v1'),latest=M.read(),store=M.store(latest);
 const doc=((store.years??={})[year]??={});
 if(JSON.stringify(doc.areas)!==expected){
   const conflict=new Error('该年度板块已在其他设备更改');conflict.areaConflict=true;conflict.current=JSON.stringify(doc.areas);throw conflict;
 }
 doc.areas=areas;M.write(latest);
 if(raw===base){(db.years[year]??={}).areas=areas;base=localStorage.getItem('daily-task-map-v1');}
}
function setMonth(value){if(/^\d{4}-(0[1-9]|1[0-2])$/.test(value)){month=value;render();}}
function shift(delta){const [y,m]=month.split('-').map(Number);const d=new Date(y,m-1+delta,15);setMonth(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'));}
function go(view){if(location.hash==='#'+view)render();else location.hash=view;}
function render(){safe(()=>{
 base=localStorage.getItem('daily-task-map-v1');data=M.read();db=M.store(data);
 for(const k of ['years','months','monthGoals','yearGoals','habits'])db[k]??={};
 const views={plans:window.PlanPeriod,board:window.PlanCalendar,sops:window.PlanHabits,templates:window.PlanLibrary};
 const raw=location.hash.slice(1)||'plans',history=raw.startsWith('history-'),view=(history?raw.slice(8):raw);
 app.replaceChildren();$('status').textContent=error;
 document.querySelectorAll('#views a').forEach(a=>{if(a.hash==='#'+view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
 const picker=el('input');picker.type='month';picker.value=month;picker.setAttribute('aria-label','选择年月');picker.onchange=()=>setMonth(picker.value);
 $('period-nav').replaceChildren(button('‹ 上月',()=>shift(-1)),picker,button('下月 ›',()=>shift(1)),button('本月',()=>setMonth(M.today().slice(0,7))));
 $('legacy').replaceChildren();
 if(history&&['plans','sops','templates'].includes(view)){app.append(button('返回当前计划中心',()=>go(view)));window.PlanHistory(view,data);return;}
 (views[view]||views.plans).render({app,data,db,month,year:month.slice(0,4),today:M.today(),M,el,button,row,field,form,write,saveAreas,render,setMonth,go});
 PlanLibrary.notice({app,row,el,button,M,render});
 const legacyKey={plans:'plans',sops:'sops',templates:'templates'}[view];
 if(legacyKey&&Object.keys(db[legacyKey]||{}).length)$('legacy').append(button('查看旧版'+{plans:'长期项目',sops:'流程',templates:'自定义模板'}[view],()=>go('history-'+view)));
});}
window.addEventListener('hashchange',render);
for(const event of ['storage','sync:updated','pageshow'])window.addEventListener(event,()=>{if(!dlg.open && !(document.activeElement?.closest('.area-editor') && localStorage.getItem('daily-task-map-v1')===base))render();});
dlg.addEventListener('close',render);
setInterval(()=>{const now=M.today();if(now!==lastDay&&!dlg.open){if(month===lastDay.slice(0,7))month=now.slice(0,7);lastDay=now;render();}},60000);
render();
})();
