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
 const hints={
  'f0-0':['看你会不会选出同一个指标，把两个选择放在一起比。心里对照也算，不需要做表格。','挑耳机时，你先看两款各能用几小时，再比较各自的重量。只看其中一款的介绍，属于另一种情况。'],
  'f0-1':['当两个人说法不同时，想想你有没有回到事情发生时留下的材料，自己看看当时发生了什么。','有人说交货晚是因为下单晚，有人说是运输慢。你打开订单，看下单和发货分别是哪天。'],
  'f1-0':['留意问题已经解决之后，你有没有因为还想了解一点，继续看同一知识在别处怎么用。','查到表格里怎么算总价后，已经能交差了，你又看了同一个公式怎么算每月开销。'],
  'f1-1':['回想你有没有把刚看到的步骤换成自己的说法。默念、写下来、讲给别人听都算。','看完修图视频，你关掉视频，自己念了一遍“先把太亮的地方压暗，再把人脸调亮”。'],
  'f2-0':['想想为了让空间更好用，你有没有让手边的物品承担一种新用途。临时用一次也算。','桌上充电线总滑下去，你把夹文件的长尾夹夹在桌边，让线穿过夹柄。'],
  'f2-1':['讲一件难懂的事时，你有没有借另一类熟悉的事情，说明两者相似的地方。','解释电脑内存时，你把它比作书桌的桌面，桌面越大，同时摊开的书就能越多。'],
  'f3-0':['从接到任务到最后交付之间，你有没有写下哪天先完成哪一部分。只记最后期限可以分开看。','周五交报告，你在日历里写下周二收数据、周四给同事看初稿。'],
  'f3-1':['看出门之前是否已经想好几个地点的先后顺序。在脑中排好也算。','要取快递、买菜、寄信，你在家就决定先去邮局，最后买冷冻食品。'],
  'f4-0':['第一次用某个工具时，你会不会先找个可以随便改的地方，试一试操作会有什么结果。','打开新的演示软件，你新建一页，拖进一张照片，点几个按钮看看版面怎么变。'],
  'f4-1':['准备改变做法时，你有没有先用少量材料试出效果，再决定剩下的怎么处理。','想给凉拌菜加一种新酱料，你先拌一小碟尝尝，再决定整盘放多少。'],
  'f5-0':['留意一天开始时，你是否会借昨天留下的线索，找到今天从哪里接着做。','早上打开电脑，你先翻昨天的聊天记录，看看哪两项还在等回复。'],
  'f5-1':['安排有变时，你有没有和要接手的人重新约定时间。只在自己日历里改时间可以分开看。','原定下午把资料交给同伴，临时要开会，你问对方“明早九点给你，来得及吗？”'],
  'f6-0':['朋友讲起争执时，你有没有问过，在那件事里哪一部分对他最重要。','朋友说聚餐被取消了，你问“你更遗憾没见到大家，还是介意临出门才收到通知？”'],
  'f6-1':['你有没有把听到的意思换个说法，再给家人一个确认或纠正的机会。','家人说最近不想出门，你问“你是想这周在家歇一歇，旅行以后再安排，对吗？”'],
  'f7-0':['讨论快结束时，你有没有主动说一遍自己理解的结论，让大家知道你打算怎么做。','小组聊完活动安排，你说“那我周三前订场地，人数等你们今晚发给我。”'],
  'f7-1':['隔着屏幕说不清时，你有没有发出一个看得见的样本，让对方知道你指的是什么。','同事问“简洁一点”具体要怎么改，你发了一张只保留标题和两行数字的示例图。'],
  'f8-0':['收到临时邀请后，留意你是在答应或婉拒之前，还是之后才核对自己的安排。','朋友突然约晚饭，你先回想今晚有没有其他事，再决定几点能到。心里过一遍也算。'],
  'f8-1':['遇到不想细说的话题时，你有没有用话告诉对方，哪些可以聊、哪些想留给自己。','亲戚问起新工作，你说“工作内容可以聊，具体收入我想先保密。”'],
  'f9-0':['计划被打乱时，你有没有保留原本要做的几件事，只调整先做哪件、后做哪件。','到店发现还没开门，你先去附近取快递，回来再买东西。'],
  'f9-1':['可用时间变少时，想想你有没有改选一项能在这段时间里做完的小练习。','本来想做一套听力题，只剩十分钟，你改成听一小段对话并跟读。'],
  'f10-0':['看你有没有实际参加过一种陌生、试过之后可以自由决定要不要继续的活动。参加一次就算。','平时只跑步，这个月去上了一次体验舞蹈课，课后再决定是否报名。'],
  'f10-1':['在自己还不熟悉的话题里，你有没有带着尚未理清的疑问开口，让大家一起讨论。','听到一个新项目，你还没弄懂全部流程，就问“如果客户中途改要求，前面哪一步得重做？”'],
  'f11-0':['回想停过一阵之后的第一次重启。看那一次有没有给自己安排比原来更短的时间。','原来每天读半小时，停了两周后，重新拿起书的第一晚只安排了五分钟。'],
  'f11-1':['原来的办法不再管用时，你有没有回想自己过去遇到类似情况时，哪种办法曾经有用。','在家看书总分心，你想起以前在图书馆比较容易读进去，于是查了附近的开放时间。'],
  p0:['两种做法最后都能学到全貌。想想刚开始摸索的前十分钟，你最想先弄明白什么。','第一次学摄影，A 先看光圈、快门和感光度之间的关系。B 先找一张喜欢的夜景照片，看它是怎么拍出来的。'],
  p1:['看你更常通过动手获得感觉，还是先弄懂关键步骤为什么这样做。','第一次做蛋挞，A 跟着视频边看边做。B 先弄清水浴或烤箱温度如何影响口感，再开始操作。'],
  p2:['信息很多时，你通常靠文章的结构找到入口，还是靠某个特别想知道的细节进入。','读一篇租房指南，A 先扫一遍各节标题。B 看到“退押金”就直接跳过去读。'],
  p3:['假设没有必须赴的约，区别在于你通常什么时候决定这半天怎么过。','周六下午有空，A 吃完午饭看精神和天气再选。B 周五就想好先逛书店，再去喝咖啡。'],
  p4:['需求还可以讨论时，想想你会先用问题把要求问清楚，还是先拿一个粗略版本去获得反馈。','同事请你做一张海报，A 先问给谁看、放在哪里。B 先排一版标题和图片，请对方看看方向。'],
  p5:['两件事都来得及完成时，回想你更常怎样分配连续的一段时间。','今晚要交两份材料，A 两份都先写个开头，再轮流补充。B 写完并检查第一份，再打开第二份。'],
  p6:['看你在哪个过程中更容易把想法理顺。两种情况都可以充分参与讨论。','商量团建地点，A 先说一个大概，听完大家的回应再补充。B 先在手机上写下几条理由，再一次说出来。'],
  p7:['两种回应都关心朋友，区别在于你通常先了解他的打算，还是先给他讲述的时间。','朋友说想搬家又拿不定主意，A 先问“你现在想过哪些选择？” B 先说“最近住得怎么样，慢慢讲。”'],
  p8:['假设见面和发消息都方便，想想你习惯用哪种方式开启交接。','把活动交给另一组，A 先约十分钟当面把疑问说开。B 先发一份进度和联系人清单，让对方按需查阅。'],
  p9:['初到一个地方时，你通常先找回熟悉感，还是先试试当地的生活方式。','刚搬到新小区，A 仍按原来的时间晨跑、自己做早饭。B 去附近早市走走，尝尝邻居常去的早餐店。'],
  p10:['想想出发前你会把行程安排到什么程度。重点是空闲时间留多少。','在一座城市待一天，A 只定上午的博物馆，下午随兴走。B 把下午想去的街区和店也提前选好。'],
  p11:['休息后要重新进入工作时，你更常借原有思路接上进度，还是先用一件小事进入状态。','午休回来，A 打开昨天写到一半的文档继续写。B 先用几分钟确认一张订单，再开始写文档。'],
  v0:['如果只能多得到一项支持，眼下你更想决定练什么，还是尽快知道自己练得怎样。','学英语时，A 可以自由选择练旅行对话或工作汇报。B 练习题目已定，但每次说完都能马上得到具体反馈。'],
  v1:['考虑一项合作为什么吸引你。你更想看见受益的人，还是拥有自己试办法的空间。','参与社区项目，A 能直接知道哪些居民会用到成果。B 可以自己挑一种新方法做小规模试验。'],
  v2:['想想最近的家庭生活，什么安排会让你更愿意参与。','A 每周日和家人一起吃顿饭，大家提前留好时间。B 每周看各自的状态，临时商量见面或视频。'],
  v3:['接额外工作时，哪种条件更能让你愿意接下来。一个涉及责任范围，一个涉及尝试新做法的余地。','帮忙筹备活动，A 一开始就知道自己负责场地、别人负责宣传。B 可以试一种团队以前没用过的活动形式。'],
  v4:['项目结束后，哪一刻更容易让你感觉这段投入值得。','和朋友做完旅行攻略，A 看到大家真的按它出行。B 坐下来聊彼此怎么解决了路上遇到的问题。'],
  v5:['假设课程价格和难度相近，哪种收获更符合你现在想学东西的理由。','选一门周末课，A 想学能用来布置家里的色彩搭配。B 想弄懂一直好奇的星星为什么有不同颜色。'],
  v6:['一段需要反复练习的日子里，哪种支持对现在的你更重要。','练跑步时，A 可以每天按体力自己决定跑多久。B 有个伙伴约好一起出门，路上相互陪伴。'],
  v7:['回想一天结束时，哪种经历更容易让你觉得今天过得充实。两种经历可以同时存在。','同样有一小时空闲，A 推进了自己一直很在意的个人计划。B 和好久没联系的朋友聊得很深入。']
 };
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
 if(screen==='question'){const list=qs.filter(q=>q.m===module),q=list[index],a=book.draft.answers;host.append(node('small',modules[module]+' · '+(index+1)+' / '+list.length),node('h3',q.text),node('p',q.example||'A　'+q.a+'　　 B　'+q.b));const hint=node('details');
 const [meaning,example]=hints[q.id];
 hint.append(node('summary','这道题是什么意思？'),node('p',meaning),node('p','举个例子，'+example));
 if(q.opts)hint.append(node('small','只算过去四周里有机会这样做的场合。例如遇到 4 次、做过 2 次，可选“约一半”。没遇到可选“没有机会／不确定”。'));
 if(!q.opts)hint.append(node('p',q.id.startsWith('v')?'如果两样都想要，想象这周只能先得到一种。缺少哪一种会让你更想放弃这件事？更舍不得放下的那项，可以选为当前偏好。':'两种做法都用过时，回想最近三次没人规定做法的场合。哪一种通常先发生？比如两次先做 A、一次先做 B，可以选“稍微偏向 A”。'));
 hint.append(node('small',q.opts?'只想到一次经历时，按那次回答也可以。记不清发生过几次，可以先跳过。':'两边吸引力相近，选“两者差不多”。想不出类似经历，选“不确定／不适用”。'));
 host.append(hint);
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
