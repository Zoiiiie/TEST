const timeline=document.getElementById('timeline');
const storageKey='daily-task-map-reflections-v1';
const read=()=>JSON.parse(localStorage.getItem(storageKey))||{};
const shanghaiDay=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const syncKeyName='daily-map-sync-key-v1',profileKeyName='daily-map-profile-id-v1';
function profileIdentity(){
  const shared=localStorage.getItem(syncKeyName);
  if(shared)return shared;
  let local=localStorage.getItem(profileKeyName);
  if(!local){
    const bytes=crypto.getRandomValues(new Uint8Array(16));
    local=[...bytes].map(byte=>byte.toString(16).padStart(2,'0')).join('');
    try{localStorage.setItem(profileKeyName,local);}catch{}
  }
  return local;
}
function dailyIndex(date,section,length){
  const value=profileIdentity()+'|'+section+'|'+date;
  let hash=2166136261;
  for(let i=0;i<value.length;i++)hash=Math.imul(hash^value.charCodeAt(i),16777619);
  return (hash>>>0)%length;
}
const lines=[
  {text:'也许，人们在世间所追求的唯一目标，就在追求的过程里，也就是在生活本身，而非最终要得到的东西。',work:'地下室手记',author:'陀思妥耶夫斯基',source:'https://americanart.si.edu/artwork/perhaps-only-goal-earth-toward-which-mankind-striving-19769',detail:'据英文译文译写'},
  {text:'与其反复讨论一个好人应该是什么样，不如从当下做出一个具体的善意选择。',work:'沉思录·卷十第十六节',author:'马可·奥勒留',source:'https://www.gutenberg.org/files/55317/55317-h/55317-h.htm',detail:'据 George Long 英译本意译'},
  {text:'先分清哪些事由自己决定，再把力气放到眼前能做的一步。',work:'手册·第一章',author:'爱比克泰德',source:'https://www.gutenberg.org/files/45109/45109-h/45109-h.htm',detail:'据 George Long 英译本意译'},
  {text:'真正改变选择的，不是把担忧想得更久，而是看清担忧在要求你保护什么。',original:true},
  {text:'有些进步很安静：你没有立刻相信那个最苛刻的判断。',original:true},
  {text:'当结果暂时无法确定，先把注意力放回你愿意怎样行动。',original:true},
  {text:'计划不是对未来的保证，而是让下一步更容易找到。',original:true},
  {text:'一个人可以承认自己很累，同时也保留重新开始的能力。',original:true},
  {text:'比起问“我是不是够好”，试着问“这件事接下来需要什么”。',original:true},
  {text:'把事实写清楚，有时就已经让情绪少承担了一部分解释工作。',original:true},
  {text:'不必等到完全有信心才开始；可承受的一步，也是一种准备。',original:true},
  {text:'边界不是惩罚别人，而是说明自己愿意参与到什么程度。',original:true},
  {text:'今天做不到全部，不等于什么都没有发生；留下的线索可以成为明天的入口。',original:true},
  {text:'允许自己调整目标，不会抹掉已经付出的认真。',original:true},
  {text:'当比较让人失去方向，回到自己此刻的资源、限制和选择。',original:true},
  {text:'真正适合你的节奏，应该能被生活反复使用，而不是只撑过一次冲刺。',original:true},
  {text:'情绪提供信息，但不必独自替你做决定。',original:true},
  {text:'不确定仍在时，写下目前最可靠的依据，再决定先验证什么。',original:true},
  {text:'给自己留余地，并不等于放弃标准；它让标准可以持续。',original:true},
  {text:'短暂的停顿可以是恢复，也可以是重新选择方向的时刻。',original:true}
];
function refreshLine(){
  const date=shanghaiDay(),all=read(),day=all[date]??={};
  const entry=day.lineSnapshot||DailyPool(date,'line',localStorage.getItem('daily-map-account-user-v1')||profileIdentity());
  if(!day.lineSnapshot){day.lineSnapshot=entry;try{localStorage.setItem(storageKey,JSON.stringify(all));window.dispatchEvent(new Event('app:datachange'));}catch{document.getElementById('daily-line').title='本机空间不足，照见未保存';}}
  document.getElementById('daily-line').textContent=entry.text;
  const credit=document.getElementById('daily-credit');
  if(entry.source){
    const a=document.createElement('a');a.href=entry.source;a.target='_blank';a.rel='noopener noreferrer';
    a.textContent='——《'+entry.work+'》'+entry.author;a.title=entry.detail||'查看出处';
    credit.replaceChildren(a);
    if(entry.detail){const note=document.createElement('small');note.textContent=entry.detail;credit.prepend(note);}
  }else credit.textContent=entry.original?'—— 今日自省（原创）':'';
}
let editing=null;
function render(){
  let data;
  try{data=read();}catch{timeline.textContent='当前无法读取手记。';return;}
  const rows=[];
  for(const [date,record] of Object.entries(data)){
    if(record.journal?.trim())rows.push({date,id:null,text:record.journal});
    for(const note of record.journalNotes||[])if(note.text?.trim())rows.push({date,...note});
  }
  if(editing&&!rows.some(r=>r.date===editing.date&&r.id===editing.id))rows.push(editing);
  rows.sort((a,b)=>b.date.localeCompare(a.date)||(b.created||0)-(a.created||0));
  timeline.replaceChildren();let month='';
  for(const row of rows){
    if(month!==row.date.slice(0,7)){
      month=row.date.slice(0,7);const heading=document.createElement('h2');
      heading.textContent=month.replace('-',' 年 ')+' 月';timeline.append(heading);
    }
    const article=document.createElement('article'),time=document.createElement('time');
    time.dateTime=row.date;time.textContent=row.date;article.append(time);timeline.append(article);
    if(editing&&row.date===editing.date&&row.id===editing.id){
      const area=document.createElement('textarea'),status=document.createElement('output'),done=document.createElement('button');
      done.textContent='✓';done.title='完成';done.setAttribute('aria-label','完成手记');
      area.setAttribute('aria-label',row.date+' 心得');area.value=editing.text;
      let saved=true;
      area.oninput=()=>{
        editing.text=area.value;
        try{
          const all=read(),record=all[row.date]??={};
          if(row.id===null)record.journal=area.value;
          else{
            const notes=record.journalNotes??=[];
            const index=notes.findIndex(n=>n.id===row.id);
            const note={id:row.id,text:area.value,created:row.created};
            if(index>=0)notes[index]=note;else notes.push(note);
          }
          localStorage.setItem(storageKey,JSON.stringify(all));saved=true;status.textContent='';
        }catch{saved=false;status.textContent='未能保存，请保留当前文字。';}
      };
      done.onclick=()=>{if(saved){editing=null;render();}};
      area.onkeydown=e=>{if(!e.isComposing&&(e.key==='Escape'||(e.key==='Enter'&&(e.ctrlKey||e.metaKey))))done.click();};
      article.prepend(done);article.append(area,status);area.focus();
    }else{
      const body=document.createElement('p');body.className='entry-body';body.tabIndex=0;body.title='双击修改';body.textContent=row.text;
      body.ondblclick=()=>{editing={...row};render();};
      body.onkeydown=e=>{if(e.key==='Enter')body.ondblclick();};article.append(body);
    }
  }
  if(!rows.length){const p=document.createElement('p');p.className='empty';p.textContent='点右上角的 ＋，写下第一篇心得。';timeline.append(p);}
}
document.getElementById('new-note').onclick=()=>{
  const date=shanghaiDay(),primary=read()[date]?.journal?.trim();
  editing={date,id:primary?crypto.randomUUID():null,text:'',created:Date.now()};render();
};
window.addEventListener('storage',e=>{if(e.key===storageKey&&!editing)render();});window.addEventListener('sync:updated',()=>{refreshLine();if(!editing)render();});
window.addEventListener('sync:identity-changed',refreshLine);
window.addEventListener('pageshow',()=>{refreshLine();if(!editing)render();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshLine();});
setInterval(refreshLine,15000);
refreshLine();render();
