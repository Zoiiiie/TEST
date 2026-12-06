// Original self-reflection prompts. Each trait is scored independently.
(() => {
  const traits = [
    ['分析洞察','思考与探索',['同事给出一个结论时，我会问问它是从哪些具体情况得来的。','碰到反复出现的小问题，我会把几次经过放在一起找原因。','看见两种说法互相矛盾，我会查看它们各自依据的材料。'],'你可能擅长辨认事实之间的关系。','做决定时，把已知事实和仍想求证的猜想分开写。','线索很多时，继续查资料可能会推迟决定。','选一条会影响决定的疑问，先验证这一条。'],
    ['学习求知','思考与探索',['聊天时听到一个感兴趣的词，过后我会自己查一查。','摸索新工具时，我会试着了解一个眼下用不到的功能。','读完一段有意思的内容，我会沿着里面的线索找下一份材料。'],'好奇心可能让你愿意持续接近陌生事物。','遇到新任务时，先列一个自己真想弄懂的问题。','资料越攒越多时，原本的问题容易被搁置。','试着用自己的话写下今天弄懂的一点。'],
    ['创造想象','思考与探索',['安排周末活动时，我会把原本不相关的点子拼在一起。','给朋友解释一件事时，我会想到一个日常生活里的比喻。','整理房间或做手工时，我会试试物品说明以外的用法。'],'你可能容易看见事物之间意外的联系。','遇到老办法走不通时，把两个小点子拼成一个试验。','新点子接连出现时，选择和收尾可能需要额外精力。','把其他灵感暂存，挑一个用手边材料试出来。'],
    ['目标规划','行动与执行',['要在周五前交东西时，我会先定下中途检查的时间。','第一次去陌生地方办事，我会提前理清要带什么。','手上几件事撞在一起，我会排出先后顺序再开始。'],'你可能善于把模糊的要求变成可安排的事项。','给复杂任务留一个中途看进度的节点。','变化较多时，维护详细计划也会耗费力气。','只确定最近一段，给后面的安排留点空白。'],
    ['实践行动','行动与执行',['拿到新软件时，我会先用一份样例摸索操作。','有个做饭的新想法，我会挑少量食材先试一次。','讨论一直停在设想上时，我会做个简单样子帮助大家判断。'],'亲手试一遍可能是你收集信息的方式。','在成本低、容易改回的地方做一次小试。','启动很快时，容易漏掉需要先协调的条件。','动手前确认一个边界，比如预算或可用时间。'],
    ['责任坚持','行动与执行',['答应帮朋友带东西时，我会特意找个办法提醒自己。','几周才能做完的事，我会找机会回头看上次做到哪里。','答应的事碰上临时变化，我会和对方重新约好安排。'],'你可能很看重交代清楚、让约定有着落。','把已经答应的事项放到能看见的地方。','为履行旧约定，可能会忽略自己的精力变化。','给重要约定也留一个可以重新协商的时间。'],
    ['共情理解','关系与自我',['朋友说起一件烦心事，我会先听听哪一部分最让对方难受。','别人对同一件事反应和我不一样时，我会想想对方经历了什么。','发现同事比平时安静，我会留意对方是否想有人听一听。'],'你可能会留意别人如何体验同一件事。','交流时，用一句复述核对自己是否听对了。','替别人设想得多，自己的感受有时会被搁在一边。','听完对方，也给自己留一句话的位置。'],
    ['沟通表达','关系与自我',['分工有些含糊时，我会说出我理解的那一部分。','需要别人配合时，我会说明我具体想请对方做什么。','想法一时说不清时，我会换成文字或例子告诉对方。'],'你可能愿意寻找一种方式，让别人知道你在想什么。','需要协作时，把请求说到对方能回应的程度。','急着解释清楚，有时会挤掉彼此消化信息的时间。','说完最重要的一点，留一会儿听对方回应。'],
    ['自我边界','关系与自我',['有人临时找我帮忙，我会先看自己今天还有多少余力。','不方便参加聚会时，我会告诉对方这次去不了。','别人问到我不想谈的私事时，我会把话题停在自己舒服的位置。'],'你可能能留意到自己的时间、隐私和精力限度。','遇到邀请，给自己留一点决定的时间。','如果只表达限制，对方有时不清楚你愿意怎样配合。','在确实愿意时，可以补充一个你能接受的选项。'],
    ['灵活调整','适应与成长',['原定的出行方案用不了，我会重新看看手头还有哪些选择。','做事做到一半发现条件变了，我会相应调整步骤。','遇到预想之外的反馈，我会考虑修改原来的安排。'],'你可能较容易随实际条件调整做法。','遇到变化时，先确认想保留的目标，再换路径。','调整得很频繁时，前一次尝试可能还来不及看出结果。','改动前留一条简短记录，方便回看哪次调整有效。'],
    ['勇气尝试','适应与成长',['在不熟悉的讨论里，有个想问的问题时，我会试着提出来。','看到感兴趣但没做过的活动，我会尝试报名体验。','对一个点子还没十足把握时，我会找信任的人先聊一聊。'],'你可能愿意带着一些不确定迈出第一步。','把陌生的事改成一次有退出余地的体验。','同时尝试很多新事物，可能会占用恢复精力的时间。','选一件确实想试的事，其余的等下一次。'],
    ['恢复与希望','适应与成长',['一件想做的事搁置过后，我会在合适的时候接着做一点。','遇到失望的结果，我会留意还有哪一部分能由自己决定。','某个办法没奏效时，我会想起以前帮我走出困境的经验。'],'你可能愿意为挫折后的生活寻找新的落脚点。','回顾一次重新开始，记下当时给过你支持的人或条件。','急于找到积极意义，有时会压缩难过或休息的空间。','允许感受先停留，等有余力时再安排下一步。']
  ];
  // Each line is a revised stem, a neutral clarification, and a concrete example.
  const reviewed = [
    [
      ['听到一个新说法，我会想知道它是怎么得出来的。','留意你是否自然地追问依据。','有人说换条路更快，你会问他比较的是哪个时间段。'],
      ['碰到同一个麻烦好几次，我会回想这几次有什么相似的地方。','关注你会不会比较几个具体经过。','几次忘带东西后，回想那几天是不是都出门很急。'],
      ['两个人说的情况对不上时，我会先弄清他们各自看到了什么。','关注你怎样处理不同的信息。','两位朋友对一家店印象不同，你会问他们分别点了什么。']
    ],[
      ['听见一个感兴趣的新词，我会找机会弄懂它。','关注好奇心有没有带你继续了解。','听播客时记住一个词，晚上自己查了它的意思。'],
      ['遇上自己好奇的事，就算眼下用不上，我也会去了解。','看兴趣是否会让你投入一点时间。','散步时想知道一种树叫什么，回家翻了图鉴。'],
      ['学完一点新东西，我会接着找跟它有关的内容。','关注了解一件事之后是否会顺着线索学下去。','学会一道菜后，又找了不同地区的做法来看。']
    ],[
      ['需要想办法时，我会试着把两个原本分开的点子放在一起。','关注你怎样产生新想法。','想见朋友又想去公园，于是提议各带一样吃的去野餐。'],
      ['解释一件不好说清的事时，我会想个身边的例子来打比方。','关注你是否习惯借熟悉的事说明陌生的事。','讲解文件夹时，想到用抽屉作比喻。'],
      ['看到一件闲置的东西，我会想到它还能派什么用场。','关注你是否容易联想到别的用途。','用空饼干盒装针线，或者拿它当桌面收纳盘。']
    ],[
      ['知道哪天要交东西后，我会提前想好什么时候先做一部分。','关注你会不会为过程留出节点。','周五交材料，周三先把现有内容理一遍。'],
      ['要去不熟悉的地方办事，我会先理一理要准备什么。','关注你是否习惯提前梳理需要的条件。','第一次进新场馆，先看要不要带证件。'],
      ['几件事同时等着做时，我会先定个先后顺序。','关注你通常怎样安排事情的顺序。','洗衣、买菜和回消息撞在一起，先想想哪件有时间限制。']
    ],[
      ['摸索一个新工具时，我会先动手试试它最基本的用法。','关注你会不会从实际操作里找感觉。','学表格软件时先建个空白表输入两行字。'],
      ['不确定一个办法管不管用，我会先小范围试一次。','关注你是否喜欢用低成本的小试得到反馈。','想换收纳方法，先整理一个抽屉看看。'],
      ['一个想法来回讨论还说不清时，我会做个简单样子看看。','关注你是否愿意借助具体的东西继续思考。','商量家具摆放时，先用纸片在桌面上摆一摆。']
    ],[
      ['答应要办的事，我会找个办法让自己记得。','关注你怎样让已有的约定有着落。','答应还书后把书放在出门能看见的地方。'],
      ['一件事需要做好几周，我会找时间接着做上回没做完的部分。','关注你是否会回到自己想持续投入的事。','整理老照片时，这周接着上周标好的日期往后分。'],
      ['发现约好的事来不及做时，我会找对方重新商量时间。','关注约定改变后你通常怎样跟进。','原本周末帮忙取物，行程变化后先跟对方商量。']
    ],[
      ['朋友讲起烦心事时，我会留意哪一部分让对方最不好受。','关注你是否留意对方在意的地方。','朋友提起会议，你发现他介意的是发言被打断。'],
      ['同一件事别人和我感受不同时，我会想想对方的处境。','关注你是否尝试从另一个人的角度理解事情。','聚会结束有人意犹未尽，有人想安静，你想起对方今天很忙。'],
      ['别人讲完自己的感受，我会确认一下自己有没有听明白。','关注你是否核对理解，不要求你提出建议。','说一句“你是觉得时间太赶了，对吗？”让对方补充。']
    ],[
      ['几个人一起做事、分工还不清楚时，我会说说自己打算负责什么。','关注你怎样让别人知道你的理解。','一起旅行前说清自己可以查车次。'],
      ['想请别人帮忙时，我会把希望对方做的事讲具体。','关注你会不会把需要落到一件具体的事上。','请朋友看材料时说明“帮我看看日期有没有写错”。'],
      ['一时说不清自己的想法时，我会换个方式表达。','表达也可以用文字、画图或举例。','当面说不清路线时，发一张简单的草图。']
    ],[
      ['别人临时请我帮忙时，我会先看看自己能不能安排得过来。','关注你回应前是否考虑手上的条件。','收到帮忙搬东西的消息，先看看自己什么时候下班。'],
      ['遇到让我为难的请求，我会告诉对方自己哪里不方便。','关注你能否说出实际处境，回答会受关系和场合影响。','有人希望今晚聊很久，你说明早要早起。'],
      ['被问到不想细说的私事时，我会决定自己愿意说到哪儿。','关注你是否会选择披露多少，可以通过转移话题表达。','亲戚问起收入，你只说最近工作还算稳定。']
    ],[
      ['原本的办法用不了时，我会看看还能换哪种办法。','关注遇到阻碍时你是否倾向于换路径。','常坐的公交临时改道，你看看附近还有没有别的车。'],
      ['事情做到一半、条件变了，我会跟着调整原先的安排。','关注你会不会随着条件变化修改做法。','户外活动遇上下雨，把最后一段改到室内。'],
      ['试过以后发现效果和预想不同，我会考虑换个做法。','关注你会不会根据反馈考虑调整。','早上背单词总被打断，试试把这段时间挪到午休。']
    ],[
      ['在不太熟悉的场合，有个真想问的问题，我会找机会问出来。','可以私下问或写下来，关注的是跨出陌生的一步。','第一次听讲座，散场后单独问一个没懂的地方。'],
      ['看到感兴趣又没接触过的活动，我会试着参加一次。','关注你会不会把兴趣变成一次可退出的体验。','喜欢陶艺，先报一节体验课看看。'],
      ['一个想法还没完全想好时，我愿意先跟信任的人聊聊。','关注你能否在有些不确定时向外迈出一步。','还没确定选题时，先把两个初步方向讲给朋友听。']
    ],[
      ['一件事放下过一阵子，等条件合适，我会把它再捡起来。','关注中断后的重新开始，不限定需要休息多久。','回家探亲停了散步，回来后挑一天重新出门走走。'],
      ['结果让我失望时，缓过来以后我会看看自己还有哪些选择。','关注你如何慢慢找回一点选择的余地。','一次申请没通过，过些天再看是否换方向或继续准备。'],
      ['碰到挫折后，我会想起以前有哪些办法帮过自己。','关注你会不会回看已用过的支持，不要求马上采取行动。','最近事情多，你想起上次请人一起梳理待办时觉得有帮助。']
    ]
  ];
  const dimensionIds=['analysis','learning','creativity','planning','practice','commitment','empathy','expression','boundaries','flexibility','courage','recovery'];
  const options=['几乎从不','偶尔','有时','经常','几乎总是','不确定／不适用'];
  const questions=Array.from({length:36},(_,i)=>{
    const round=Math.floor(i/12),trait=(i%12*5+round*4)%12;
    const [question,explanation,example]=reviewed[trait][round];
    return {id:dimensionIds[trait]+'-'+(round+1),dimension_id:dimensionIds[trait],question,explanation,examples:[example],version:2};
  });
  const node=(tag,text)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;return el;};
  const button=(label,action)=>{const b=node('button',label);b.type='button';b.onclick=action;return b;};
  function scores(profile){
    const means=traits.map((_,i)=>{
      const values=[0,1,2].map(j=>profile.version===1?profile.answers?.[i+j*12]:profile.answers?.[dimensionIds[i]+'-'+(j+1)]).filter(n=>Number.isInteger(n)&&n>=1&&n<=5);
      return values.length<2?null:values.reduce((a,b)=>a+b,0)/values.length;
    });
    return means.map(value=>{
      if(value===null)return {value,rank:null,top:false,tied:false};
      const rank=1+means.filter(v=>v!==null&&v>value).length;
      return {value,rank,top:rank<=5,tied:means.filter(v=>v===value).length>1};
    });
  }
  const development=[
    ['哪些线索真的会影响决定？','思维探索','thinking'],['找到的新资料有没有回答我的原问题？','认识眼前的选择','support'],['哪些点子值得先试一小步？','行动空间','action'],['计划给我留了多少调整的余地？','行动空间','action'],['这次试验的成本在我能接受的范围内吗？','行动空间','action'],['这件事里我愿意负责的是哪部分？','心理支持','support'],['听别人说话时，我自己的感受是什么？','心理支持','support'],['对方听到的和我想表达的一样吗？','思维探索','thinking'],['这个选择允许我保留多少余力？','心理支持','support'],['这次调整想解决什么具体问题？','思维探索','thinking'],['在安全的范围内，我愿意试到哪一步？','行动空间','action'],['有哪些条件让我愿意再回来试试？','心理支持','support']
  ];
  window.gardenProfileData={questions,dimensionIds,scores};
  window.renderGardenProfile=(host,state,save)=>{
    let draft=state.profileDraft?.version===2?state.profileDraft:null;
    let editing=!!draft && !draft.paused;
    function start(){
      if(state.profileDraft && state.profileDraft.version!==2){(state.profileDraftArchive??=[]).push(state.profileDraft);}
      draft=state.profileDraft=draft||{version:2,page:0,answers:{}};draft.paused=false;editing=true;save();render();
    }
    function finish(){
      if(state.profile)(state.profileArchive??=[]).push(state.profile);
      state.profile={version:2,date:new Date().toISOString(),answers:{...draft.answers},confirmations:{}};
      delete state.profileDraft;state.traits=[];draft=null;editing=false;save();render();
    }
    function detailRows(i){
      const t=traits[i];
      return [['可能体现',t[3]],['生活中的例子',reviewed[i][0][2]],['可以怎样运用',t[4]],['用得较多时',t[5]],['可以观察',development[i][0]],['发展方法',t[6]]];
    }
    function narrative(profile){
      const result=scores(profile);
      const featured=result.map((r,i)=>({...r,i})).filter(r=>r.top).sort((a,b)=>a.rank-b.rank);
      if(!featured.length)return ['有效回答还不够。想继续了解时，可以再做一次探索。'];
      const out=['相对常用的特质 · '+featured.map(r=>traits[r.i][0]).join('、')];
      if(featured.length>5)out.push('第 5 项所在分数有并列，因此这里完整展示了 '+featured.length+' 项。');
      if(featured.length>1){
        const a=traits[featured[0].i],b=traits[featured[1].i];
        out.push('如果这符合你的经历，可以回想一次既用到了「'+a[0]+'」、也用到了「'+b[0]+'」的事：当时分别在什么环节帮上了忙？');
      }
      const pick=featured[0].i;
      return [...out,'可能值得珍视的能力 · '+traits[pick][3],'值得观察 · '+development[pick][0],'可以试的行动 · '+traits[pick][6],'阅读与练习 · 可以从「'+development[pick][1]+'」开始。你可以在每张卡片里决定哪些描述适合自己。'];
    }
    function exportReport(profile){
      const values=scores(profile),lines=['个人优势与行动偏好探索 · V'+profile.version,profile.date,...narrative(profile)];
      traits.forEach((t,i)=>{const r=values[i];lines.push(t[1]+'｜'+t[0]+'　'+(r.rank?(r.tied?'并列':'')+'第 '+r.rank+' 位 · '+r.value.toFixed(1)+' / 5':'信息不足'));
        if(r.rank){for(const [k,v] of detailRows(i))lines.push(k+' · '+v);if(profile.confirmations?.[dimensionIds[i]])lines.push('我的判断 · '+profile.confirmations[dimensionIds[i]]);}
      });
      const url=URL.createObjectURL(new Blob([lines.join('\n\n')],{type:'text/plain;charset=utf-8'}));const a=node('a');a.href=url;a.download='我的自我探索报告-V'+profile.version+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    }
    function report(parent,profile,active){
      const result=scores(profile);
      parent.append(node('h3','我的特质矩阵'),node('p','每个领域独立观察。排序只比较你自己的回答，小幅差距可以一起理解。'));
      for(const p of narrative(profile))parent.append(node('p',p));
      const matrix=node('div');matrix.className='trait-matrix';
      for(let g=0;g<4;g++){
        const col=node('section');col.className='trait-domain domain-'+g;col.append(node('h4',traits[g*3][1]));
        for(let j=0;j<3;j++){
          const i=g*3+j,t=traits[i],r=result[i];const card=node('details');card.className='trait-card'+(r.top?' is-top':'');
          const hdr=node('summary');hdr.append(node('strong',t[0]),node('span',r.rank?(r.tied?'并列':'')+'第 '+r.rank+' 位 · '+r.value.toFixed(1)+'/5':'信息不足'));if(r.top)hdr.append(node('small','相对突出'));
          card.append(hdr);
          if(r.rank){
            for(const [k,v] of detailRows(i))card.append(node('p',k+' · '+v));
            const link=node('a',development[i][1]);link.href='#'+development[i][2];card.append(link);
            if(active){const choices=node('div');choices.className='actions';
              const sync=()=>{for(const b of choices.children)b.setAttribute('aria-pressed',String(b.textContent===profile.confirmations?.[dimensionIds[i]]));};
              for(const label of ['符合我','不太符合','暂不确定'])choices.append(button(label,()=>{
                (profile.confirmations??={})[dimensionIds[i]]=label;
                state.traits=traits.filter((_,idx)=>profile.confirmations[dimensionIds[idx]]==='符合我').map(x=>x[0]);save();sync();
              }));sync();card.append(choices);
              const add=button('加入说明书',()=>{
                const agreed=profile.confirmations?.[dimensionIds[i]]==='符合我';
                window.addGardenManual(state,save,{category:'优势与特质',text:t[0]+' · '+t[3],ref:'profile:'+profile.date+':'+dimensionIds[i],source:agreed?'confirmed':'assessment'});
                add.textContent='已加入说明书';
              });card.append(add);
            }
          }else card.append(node('p','此维度至少需要两道有效回答。'));
          col.append(card);
        }
        matrix.append(col);
      }
      parent.append(matrix,button('导出文字报告',()=>exportReport(profile)));
    }
    function render(){
      host.replaceChildren(node('h2','认识自己'),node('h3','个人优势与行动偏好探索'));
      if(editing){
        host.append(node('p','回想过去半年大部分时间的真实做法。如果近期生活有明显变化，请按平常的情境回答。'));
        host.append(node('p','第 '+(draft.page+1)+' / 6 组'));
        questions.slice(draft.page*6,draft.page*6+6).forEach((q,index)=>{
          const group=node('fieldset');group.append(node('legend',(draft.page*6+index+1)+'. '+q.question));
          const help=node('details');help.append(node('summary','这道题是什么意思？'),node('p',q.explanation),node('p','例如，'+q.examples[0]));
          const feedback=node('details');feedback.append(node('summary','仍然不理解'));
          const note=node('textarea');note.setAttribute('aria-label','选填：哪里不容易理解');note.placeholder='选填：哪里不容易理解？';note.value=state.questionFeedback?.[q.id]?.note||'';
          const fb=button('保存题目反馈',()=>{const v={feedback:'仍然不理解'};if(note.value.trim())v.note=note.value.trim();(state.questionFeedback??={})[q.id]=v;save();fb.textContent='反馈已保存在本机';});
          feedback.append(note,fb);help.append(feedback);group.append(help);
          const inputs=[];
          options.forEach((label,j)=>{
            const wrap=node('label'),input=node('input');input.type='radio';input.name='garden-q-'+q.id;input.checked=draft.answers[q.id]===j+1;
            input.onchange=()=>{draft.answers[q.id]=j+1;save();};inputs.push(input);wrap.append(input,document.createTextNode(label+' '));group.append(wrap);
          });
          group.append(button('留空',()=>{delete draft.answers[q.id];for(const input of inputs)input.checked=false;save();}));host.append(group);
        });
        if(draft.page)host.append(button('上一组',()=>{draft.page--;save();render();}));
        host.append(draft.page===5?button('查看我的画像',finish):button('下一组',()=>{draft.page++;save();render();}),button('暂停并保存',()=>{editing=false;draft.paused=true;save();render();}));return;
      }
      host.append(node('p','围绕四个领域，看看自己通常怎样思考、行动、与人相处和面对变化。共 36 题，可以跳过。原创试用题库，尚待母语用户及专业内容审核，结果仅供自我探索。'));
      if(state.profile?.version===2)report(host,state.profile,true);
      const archives=[...(state.profileArchive||[]),...(state.profile&&state.profile.version!==2?[state.profile]:[])];
      if(archives.length){const archive=node('details');archive.append(node('summary','查看既往版本与结果'));
        archives.forEach(p=>{const box=node('details');box.append(node('summary','V'+p.version+' · '+String(p.date||'').slice(0,10)));
          if(p.version===2)report(box,p,false);else if(p.version===1){scores(p).forEach((r,i)=>box.append(node('p',traits[i][0]+' · '+(r.value===null?'信息不足':r.value.toFixed(1)+' / 5'))));box.append(node('p','以上按旧题原始答案计算，不能与新版直接比较。'));}
          archive.append(box);});host.append(archive);}
      host.append(button(draft?'继续上次探索':state.profile?'重新探索':'开始探索',start));
      if(state.profile||state.profileDraft||archives.length||state.questionFeedback)host.append(button('删除探索数据',()=>{
        if(!confirm('删除所有版本的探索结果、草稿和题目反馈？你主动保存到说明书的内容可在说明书中单独管理。'))return;
        for(const k of ['profile','profileDraft','profileArchive','profileDraftArchive','questionFeedback'])delete state[k];
        state.traits=[];draft=null;save();render();
      }));
    }
    render();
  };
})();
