(()=>{
 const legacy=window.renderGardenProfile;
 const modules=['思维与认知','行动与执行','人际与表达','内在动力与价值观','环境与适应方式'];
 const freq=[
 ['分析洞察',0,'判断两款产品的差别时，把参数放在一起对照','听到同事对同一现象的不同解释时，翻看原始记录'],
 ['学习求知',0,'处理完眼前的问题后，又翻了资料里的另一个例子','看完教程后，试着用自己的话复述其中一步'],
 ['创造想象',0,'布置空间时，把原本用于别处的东西换了个用法','解释一个概念时，借用了另一个领域的例子'],
 ['目标规划',1,'接到有交付日期的工作时，写下中间节点','出门办几件事前，先排好路线'],
 ['实践行动',1,'遇到陌生软件时，先在空白文件里点几下','改做一道菜时，先取一小份材料试做'],
 ['责任坚持',1,'开始当天工作前，重新打开前一天留下的记录','与人约定的安排发生变化时，重新商量交接时间'],
 ['共情理解',2,'朋友说起分歧时，问对方当时最在意哪一点','家人讲完一件事后，用自己的话核对他的意思'],
 ['沟通表达',2,'讨论结束时，把自己的理解说给同伴听','线上协作出现歧义时，发了一个具体例子'],
 ['自我边界',2,'收到临时邀请时，先看自己的日程再回复','聊天涉及私事时，明确说出自己愿意谈到哪里'],
 ['灵活调整',4,'行程临时变化时，把原来的事项换了顺序','学习时间缩短时，把原来的练习换成较短的一项'],
 ['勇气尝试',4,'在熟悉的活动之外，参加了可以随时退出的新体验','讨论陌生话题时，把还没想清楚的问题说了出来'],
 ['恢复与希望',4,'中断一项活动后，用较短的时段重新开始','某个做法失效后，回看以前可用的一种替代办法']];
 const pairs=[
 [0,'接触新领域','先搭框架','先看案例'],[0,'学一道陌生菜','跟做一遍','先弄清原理'],[0,'读一篇长文','先浏览目录','从感兴趣的一段读起'],
 [1,'安排周末半天','当天再决定','提前定顺序'],[1,'任务要求尚有弹性','先列出要确认的问题','先做一个小样'],[1,'两件事同日截止','交替推进','集中做完一件'],
 [2,'小组征求意见','边讨论边整理','先写下来再发言'],[2,'朋友有件为难的事','先问他想怎么处理','先听他把经过说完'],[2,'跨组交接工作','约一次当面沟通','发一份可回看的文字'],
 [4,'换到新环境','先按熟悉的节奏过一天','先体验这里的新安排'],[4,'安排一次旅行','留一段空白','提前选好站点'],[4,'午休后重新投入','从昨天的工作接起','先处理一件短任务']];
 const needs=[
 ['学习一项技能时','自己选题','获得及时反馈'],['选择一项合作时','知道能帮到谁','有机会独立试验'],['安排家庭时间时','有稳定的共同活动','能临时调整'],['接下一项额外工作时','分工清晰','有探索空间'],['完成一个小项目时','看到可用的成果','和伙伴回顾过程'],['选择一门课时','联系具体生活','拓宽好奇的领域'],['开始一段练习时','可以自主定节奏','有人一起坚持'],['回看充实的一天时','做了重视的事','与人建立了联系']];
 const qs=[];freq.forEach(([trait,m,...stems])=>stems.forEach((stem,i)=>qs.push({id:'f'+freq.findIndex(t=>t[0]===trait)+'-'+i,m,trait,text:'过去四周，遇到相似机会时，你有多常这样做？',example:stem,opts:['几乎没有','偶尔','约一半','经常','几乎每次','没有机会／不确定']})));
 pairs.forEach(([m,text,a,b],i)=>qs.push({id:'p'+i,m,text:text+'时，你更常从哪里开始？',a,b}));needs.forEach(([text,a,b],i)=>qs.push({id:'v'+i,m:3,text:text+'，此刻哪一点对你更重要？',a,b}));
 const node=(t,s)=>{const n=document.createElement(t);n.textContent=s??'';return n;},btn=(s,fn)=>{const n=node('button',s);n.type='button';n.onclick=fn;return n;};
 window.renderGardenProfile=(host,state,save)=>{
 let screen='start',module=0,index=0,report;
 const book=state.explore23??={history:[],external:[]};
 function keep(){save();draw();}
 function advice(parent,text){const card=node('article');card.append(node('p',text));const feedback=report.feedback??={};for(const v of ['符合我','部分符合','不符合我']){const b=btn(v,()=>{feedback[text]=v;keep();});b.setAttribute('aria-pressed',feedback[text]===v);card.append(b);}const input=node('textarea');input.value=report.edits?.[text]||text;card.append(input,btn('保存到个人使用说明书',()=>{if(!input.value.trim())return;(report.edits??={})[text]=input.value;save();const ref=report.id+text;const entry=state.manualEntries?.find(e=>e.ref===ref);if(entry){entry.text=input.value;save();}else window.addGardenManual(state,save,{category:'优势与特质',text:input.value,source:'confirmed',ref});}));parent.append(card);}
 function draw(){host.replaceChildren(node('h2','认识自己'));
 if(screen==='legacy'){legacy(host,state,save);host.prepend(btn('返回新版探索',()=>{screen='start';draw();}));return;}
 if(screen==='start'){host.append(node('p','V2.3 中文试读版 · 44 道原创题。行为频率、相对偏好和当下需要分别记录，可按模块作答。'),btn('进入试读／继续探索',()=>{book.draft??={version:'2.3',id:crypto.randomUUID(),answers:{}};screen='modules';keep();}),btn('旧版测评与原报告',()=>{screen='legacy';draw();}));
 const refs=node('details');refs.append(node('summary','设计依据与试读说明'),node('p','优势命名参考 CliftonStrengths 和 VIA 的探索方式；情境题用于比较偏好；大五与 IPIP 提供行为描述的设计参考；动力和价值问题分别参考自我决定理论与 ACT。这里使用原创题目，结果只描述本次回答。中文理解试读与独立内容审核尚待完成。'));
 for(const [label,url] of [['CliftonStrengths','https://www.gallup.com/cliftonstrengths/en/252137/home.aspx'],['VIA','https://www.viacharacter.org/character-strengths'],['MBTI 偏好','https://www.myersbriggs.org/my-mbti-personality-type/mbti-basics/'],['大五与 IPIP','https://ipip.ori.org/'],['自我决定理论','https://selfdeterminationtheory.org/theory/'],['ACT','https://contextualscience.org/act']]){const a=node('a',label+'　');a.href=url;refs.append(a);}host.append(refs);
 for(const r of book.history)host.append(btn('查看报告 · '+r.date,()=>{report=r;screen='result';draw();}));
 const d=node('details');d.append(node('summary','录入已有测评结果'));const source=node('input'),value=node('textarea');source.placeholder='测评来源，例如 CliftonStrengths';value.placeholder='填写你已有的结果';d.append(source,value,btn('保存自述结果',()=>{if(!source.value.trim()||!value.value.trim())return;book.external.push({id:crypto.randomUUID(),source:source.value,text:value.value});keep();}));for(const x of book.external)d.append(node('p','用户自行提供 · '+x.source+'　'+x.text));host.append(d);return;}
 if(screen==='modules'){const a=book.draft.answers;modules.forEach((m,i)=>{const list=qs.filter(q=>q.m===i);host.append(btn(m+'　'+list.filter(q=>a[q.id]!=null).length+'/'+list.length,()=>{module=i;index=Math.max(0,list.findIndex(q=>a[q.id]==null));screen='question';draw();}));});host.append(btn('结束本次并查看报告',()=>{report={...book.draft,date:new Date().toLocaleDateString('sv-SE')};book.history.unshift(report);delete book.draft;screen='result';keep();}));return;}
 if(screen==='question'){const list=qs.filter(q=>q.m===module),q=list[index],a=book.draft.answers;host.append(node('small',modules[module]+' · '+(index+1)+' / '+list.length),node('h3',q.text),node('p',q.example||'A　'+q.a+'　　 B　'+q.b));const hint=node('details');hint.append(node('summary','这道题是什么意思？'),node('p',q.example?'回忆一次具体经历：'+q.example+'。按有机会时的实际次数回答；没遇到可以跳过。':'以最近一次「'+q.text.split('，')[0]+'」的经历为例。两种都有可能；如果当时取决于条件，可选两者差不多。'));host.append(hint);
 function next(){if(index+1<list.length)index++;else screen='modules';keep();}
 (q.opts||['明显偏向 A','稍微偏向 A','两者差不多','稍微偏向 B','明显偏向 B','不确定／不适用']).forEach((s,i)=>{const b=btn(s,()=>{a[q.id]=i;next();});b.setAttribute('aria-pressed',a[q.id]===i);host.append(b);});host.append(btn('跳过',next),btn('上一题',()=>{index=Math.max(0,index-1);draw();}),btn('暂存并返回模块',()=>{screen='modules';keep();}));return;}
 const a=report.answers;host.append(node('p','V2.3 · '+report.date+' · 个人自述行为频率'));
 const values=freq.map(([trait])=>{const v=qs.filter(q=>q.trait===trait&&a[q.id]!=null&&a[q.id]<5).map(q=>a[q.id]);return {trait,value:v.length===2?(v[0]+v[1])/2:null};});
 const ranked=values.filter(v=>v.value!==null).sort((a,b)=>b.value-a.value);
 host.append(node('h3','自然优势线索 · Top 5'),node('p',ranked.length>=5?ranked.slice(0,5).map(v=>v.trait).join(' · '):'暂时缺少足够信息'));const grid=node('div');grid.className='garden-gallery';for(const v of values){const c=node('article');c.append(node('strong',v.trait),node('p',v.value===null?'暂时缺少足够信息':v.value+' / 4 · 自述频率'));grid.append(c);}host.append(grid);
 for(const [prefix,label] of [['p','行为偏好分布'],['v','内在动力与价值']]){host.append(node('h3',label));const valid=qs.filter(q=>q.id.startsWith(prefix)&&a[q.id]!=null&&a[q.id]<5);if(!valid.length)host.append(node('p','暂时缺少足够信息'));for(const q of valid){const line=node('p',q.a+'　'),bar=node('meter');bar.min=0;bar.max=4;bar.value=a[q.id];line.append(bar,document.createTextNode('　'+q.b));host.append(line);
 if(prefix==='p'&&[0,3,6,9].includes(Number(q.id.slice(1)))&&a[q.id]!==2)advice(host,'在'+q.text.split('时')[0]+'时，你可能倾向于「'+(a[q.id]<2?q.a:q.b)+'」。可以选一次真实情境试用并回看效果。');}}
 const practiceIdeas=[
 ['p0','学习方式','先用三句话写出框架，再选一例验证','先完成一个案例，再从过程里归纳规律'],
 ['p4','行动启动','先写下唯一需要澄清的问题，再约一次核对','先做一个可撤回的小样，再决定下一步'],
 ['p6','沟通表达','先约十分钟交流，再整理成文字','先发一份简短提纲，给彼此留出准备时间'],
 ['v3','工作环境','可以优先体验分工清楚、可定期核对交付的团队','可以优先体验允许自行确定办法的小项目']
 ];for(const [id,label,left,right] of practiceIdeas){if(a[id]==null||a[id]===5||a[id]===2)continue;host.append(node('h3',label));advice(host,a[id]<2?left:right);}
 if(ranked.length){
 const options=['选一条关键证据就暂时作决定','试着把一条新知识讲给同伴听','把一个想法画成可试做的小样','计划中留一个可调整的空档','开始试做前约定时间上限','重新协商一次已不合适的约定','听完对方后也说出自己的需要','说完最重要的一句后留出回应时间','说明限制时提供一个自己接受的选项','换方法前记下上次的结果','为尝试安排可以退出的节点','给休息留出一段完整的时间'];
 const top=ranked[0],idx=freq.findIndex(x=>x[0]===top.trait);host.append(node('h3','过度使用与发展方向'));advice(host,'当「'+top.trait+'」占用过多精力，可以尝试：'+options[idx]+'。');
 const chosen=ranked.find(x=>x.value<top.value);if(chosen){host.append(node('h3','潜在优势 · 待验证'));advice(host,'你较少报告「'+chosen.trait+'」相关行为。可以在一次低成本的小事中试用，看看是机会较少，还是另有偏好。');}}
 if(ranked.length){advice(host,'可以试试「优势的新用法」实验，把'+ranked[0].trait+'放进一个不同的情境，观察什么时候有帮助、什么时候花费过多时间。');const link=node('a','打开成长实验室');link.href='#lab';host.append(link);}host.append(btn('返回／重新测评',()=>{screen='start';draw();}));
 }draw();};
})();
