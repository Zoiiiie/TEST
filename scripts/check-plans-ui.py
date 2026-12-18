"""Exercise the published static sources with isolated, local-only example records."""
from datetime import date, timedelta
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait

server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory='site'))
Thread(target=server.serve_forever, daemon=True).start()
options = webdriver.ChromeOptions()
options.add_argument('--headless=new')
options.add_argument('--no-sandbox')
driver = webdriver.Chrome(options=options)
url = f'http://127.0.0.1:{server.server_port}/plans.html'
out = Path('screenshots')
out.mkdir(exist_ok=True)

def click(text):
    button = WebDriverWait(driver, 6).until(lambda d: next((b for b in d.find_elements(By.TAG_NAME,'button') if b.is_displayed() and b.text.strip()==text), False))
    driver.execute_script('arguments[0].click()',button)

def view(hash_name, selector):
    driver.get(url+'#'+hash_name)
    WebDriverWait(driver, 6).until(lambda d: d.find_elements(By.CSS_SELECTOR,selector))

try:
    driver.get(url)
    today = driver.execute_script('return PlanModel.today()')
    driver.execute_script("""
      const today=arguments[0],month=today.slice(0,7),data={},db=PlanModel.store(data);
      db.monthGoals={example:{id:'example',month,title:'完成三次阅读笔记',category:'学习与成长',type:'count',actual:1,target:3}};
      db.habits={};PlanHabits.create(db,{title:'阅读',start:'2020-01-01'});
      for(let i=0;i<7;i++)PlanModel.put(data,PlanModel.task('日历验收任务 '+(i+1)),today);
      PlanModel.write(data);
    """,today)
    driver.refresh()
    for width,height,device in [(1440,960,'desktop'),(390,844,'mobile')]:
        driver.execute_cdp_cmd('Emulation.setDeviceMetricsOverride',dict(width=width,height=height,deviceScaleFactor=1,mobile=False))
        for key,selector in [('plans','.goal-group'),('board','.calendar-grid'),('sops','.scroll-table'),('templates','.library-gallery')]:
            view(key,selector)
            assert driver.execute_script('return document.documentElement.scrollWidth<=innerWidth'),(key,width)
            driver.save_screenshot(str(out/f'{device}-{key}.png'))
        view('board','.calendar-grid')
        click('+4 项')
        assert len(driver.find_elements(By.CSS_SELECTOR,'.day-sheet input[type=checkbox]'))==7
        click('关闭')
    view('plans','.goal-group')
    click('+1')
    click('目标汇总表')
    assert '2/3' in driver.find_element(By.CSS_SELECTOR,'.goal-table').text
    click('年度计划')
    assert '年度目标看板' in driver.find_element(By.ID,'app').text
    def areas_open():
        driver.execute_script("const s=[...document.querySelectorAll('summary')].find(x=>x.textContent==='人生板块规划');s.parentElement.open=true")
    areas_open()
    click('新增板块')
    direction=driver.find_element(By.CSS_SELECTOR,'[data-edit=direction]')
    direction.send_keys('年度方向验收'*15)
    driver.execute_script("window.originalWrite=PlanModel.write;PlanModel.write=()=>{throw Error('模拟写入失败')}")
    direction.send_keys('重试')
    assert '保存失败' in driver.find_element(By.CSS_SELECTOR,'.areas-bar').text
    driver.execute_script("PlanModel.write=window.originalWrite")
    click('保存板块')
    assert '已保存到本机' in driver.find_element(By.CSS_SELECTOR,'.areas-bar').text
    click('完成编辑')
    click('规划表格')
    assert '年度方向验收'*15+'重试' in driver.find_element(By.CSS_SELECTOR,'.area-tables').text
    driver.refresh()
    click('年度计划')
    areas_open()
    assert '年度方向验收' in driver.find_element(By.CSS_SELECTOR,'.area-groups').text
    click('‹ 上一年')
    areas_open()
    assert '年度方向验收' not in driver.find_element(By.CSS_SELECTOR,'.area-groups').text
    click('今年')
    areas_open()
    assert '年度方向验收' in driver.find_element(By.CSS_SELECTOR,'.area-groups').text
    cards=driver.find_elements(By.CSS_SELECTOR,'.month-progress-grid button')
    assert len(cards)==12 and '0 / 1' in cards[int(today[5:7])-1].text
    click('‹ 上一年')
    assert driver.find_element(By.CSS_SELECTOR,'#period-nav input').get_attribute('value')==str(int(today[:4])-1)
    first=driver.find_element(By.CSS_SELECTOR,'.month-progress-grid button')
    assert '创建月度计划' in first.text
    first.click()
    assert driver.find_element(By.CSS_SELECTOR,'#period-nav input').get_attribute('value')==str(int(today[:4])-1)+'-01'
    click('本月')
    view('sops','.scroll-table')
    click('周打卡')
    cell=driver.find_element(By.CSS_SELECTOR,f'button[aria-label="阅读 {today}"]')
    driver.execute_script('arguments[0].click()',cell)
    click('月打卡')
    click('卡片视图')
    assert driver.find_element(By.CSS_SELECTOR,f'button[aria-label="阅读 {today}"]').get_attribute('aria-pressed')=='true'
    driver.refresh()
    assert driver.find_element(By.CSS_SELECTOR,f'button[aria-label="阅读 {today}"]').get_attribute('aria-pressed')=='true'
    root=url.rsplit('/',1)[0]
    driver.get(root+'/index.html')
    driver.execute_script("""
      const data=PlanModel.read(),key=arguments[0],t=PlanModel.task('昨日迁移验收');t.priority='重要不紧急';t.notes='保留备注';t.id='carry-sample';PlanModel.put(data,PlanModel.task('保留在原日期'),key);PlanModel.put(data,t,key);PlanModel.write(data);
    """,(date.fromisoformat(today)-timedelta(days=3)).isoformat())
    driver.refresh()
    driver.execute_script("const s=[...document.querySelectorAll('summary')].find(x=>x.textContent.startsWith('历史未完成任务'));s.parentElement.open=true")
    driver.execute_script("[...document.querySelectorAll('label')].find(x=>x.textContent==='昨日迁移验收').querySelector('input').click()")
    driver.execute_script("window.realSet=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='daily-task-map-v1')throw Error('quota');return realSet.call(this,k,v)}")
    click('迁移所选（1）')
    driver.switch_to.alert.accept()
    assert '保存失败' in driver.find_element(By.ID,'status').text
    driver.execute_script("Storage.prototype.setItem=window.realSet")
    click('重试保存')
    driver.refresh()
    assert driver.execute_script("return PlanModel.entries(PlanModel.read()).find(x=>x.task.title==='保留在原日期').date") != today
    assert driver.execute_script("return PlanModel.entries(PlanModel.read()).filter(x=>x.task.id==='carry-sample').map(x=>x.date)") == [today]
    driver.execute_script("document.querySelectorAll('#date-list button').forEach(b=>{if(b.textContent===arguments[0])b.click()})",(date.fromisoformat(today)-timedelta(days=3)).isoformat())
    driver.execute_script("[...document.querySelectorAll('summary')].find(x=>x.textContent==='查看迁移历史').click()")
    click('撤销迁移')
    assert driver.execute_script("return PlanModel.entries(PlanModel.read()).filter(x=>x.task.id==='carry-sample').map(x=>x.task.notes)")==['保留备注']
    driver.get(root+'/garden.html#lab')
    click('查看实验')
    selector=driver.find_element(By.CSS_SELECTOR,'.experiment-detail select')
    from selenium.webdriver.support.ui import Select
    Select(selector).select_by_value('example')
    click('开始实验')
    driver.execute_script("document.querySelector('#panel details').open=true")
    driver.find_element(By.CSS_SELECTOR,'a[href*="goal=example"]').click()
    WebDriverWait(driver,6).until(lambda d:d.find_element(By.ID,'dialog').get_attribute('open') is not None)
    driver.find_element(By.CSS_SELECTOR,'#fields a[href*="experiment="]').click()
    WebDriverWait(driver,6).until(lambda d:d.find_elements(By.CSS_SELECTOR,'#panel details[open]'))
    driver.get(root+'/garden.html#profile')
    click('进入试读／继续探索')
    click('思维与认知　0/9')
    for width in [390,1440]:
        driver.execute_cdp_cmd('Emulation.setDeviceMetricsOverride',dict(width=width,height=844,deviceScaleFactor=1,mobile=False))
        assert driver.execute_script("""
          const help=document.querySelector('#panel details');
          help.querySelector('summary').click();
          const visible=help.open&&help.innerText.includes('耳机')&&document.documentElement.scrollWidth<=innerWidth;
          help.querySelector('summary').click();
          return visible;
        """)
    click('偶尔')
    driver.refresh()
    click('进入试读／继续探索')
    click('思维与认知　1/9')
    click('暂存并返回模块')
    click('结束本次并查看报告')
    assert '暂时缺少足够信息' in driver.find_element(By.ID,'panel').text
    driver.get(root+'/garden.html#workbench')
    def tool(name):
        driver.execute_script("const c=[...document.querySelectorAll('#panel article')].find(x=>x.querySelector('h3')?.textContent===arguments[0]);c.querySelector('button').click()",name)
    tool('行动契约')
    picker=driver.find_element(By.CSS_SELECTOR,'select[aria-label="关联具体待办"]')
    day_input=driver.find_element(By.CSS_SELECTOR,'input[aria-label="待办日期"]')
    driver.execute_script("arguments[0].value=arguments[1];arguments[0].dispatchEvent(new Event('change'))",day_input,(date.fromisoformat(today)-timedelta(days=3)).isoformat())
    Select(picker).select_by_value('carry-sample')
    click('开始计时')
    click('暂停')
    click('继续计时')
    click('延长 5 分钟')
    click('结束本次尝试')
    click('保存这次尝试')
    assert not driver.execute_script("return PlanModel.entries(PlanModel.read()).find(x=>x.task.id==='carry-sample').task.done")
    driver.get(root+'/garden.html#workbench')
    tool('灾难化思维与现实检验')
    driver.find_element(By.CSS_SELECTOR,'#panel textarea').send_keys('浏览器验收记录')
    click('下一步')
    driver.refresh()
    click('继续 · 灾难化思维与现实检验')
    click('返回上一步')
    assert driver.find_element(By.CSS_SELECTOR,'#panel textarea').get_attribute('value')=='浏览器验收记录'
    for _ in range(3): click('下一步')
    click('保存并回顾')
    click('保存为我的方法')
    driver.get(root+'/garden.html#workbench')
    driver.refresh()
    tool('自我否定与证据重建')
    click('下一步')
    click('暂存并返回工作台')
    tool('任务减负与取舍')
    click('确认简化安排')
    driver.switch_to.alert.accept()
    WebDriverWait(driver,6).until(lambda d:'simple=' in d.current_url)
    click('恢复完整视图')
    for width,height,device in [(1440,960,'desktop'),(390,844,'mobile')]:
        driver.execute_cdp_cmd('Emulation.setDeviceMetricsOverride',dict(width=width,height=height,deviceScaleFactor=1,mobile=False))
        driver.get(root+'/index.html')
        driver.save_screenshot(str(out/f'{device}-daily.png'))
        for page in ['home','workbench','support','thinking','action','lab']:
            driver.get(root+'/garden.html#'+page)
            WebDriverWait(driver,6).until(lambda d:d.find_element(By.ID,'letter').text.strip())
            assert driver.execute_script('return document.documentElement.scrollWidth<=innerWidth'),(page,width)
            driver.save_screenshot(str(out/f'{device}-garden-{page}.png'))

    driver.get(root+'/index.html')
    driver.execute_script("""
      localStorage.setItem('daily-task-map-reflections-v1',JSON.stringify({day:{journal:'A'}}));
      window.backupBlob=null;
      URL.createObjectURL=b=>{window.backupBlob=b;return 'about:blank'};
      HTMLAnchorElement.prototype.click=()=>{};
      document.getElementById('sync-open').click();
      document.querySelector('.sync-dialog details + details').open=true;
      [...document.querySelectorAll('button')].find(b=>b.textContent==='导出全部个人数据').click();
    """)
    WebDriverWait(driver,5).until(lambda d:d.execute_script('return !!window.backupBlob'))
    driver.execute_script("""
      localStorage.setItem('daily-task-map-reflections-v1',JSON.stringify({day:{journal:'B'},other:{journal:'C'}}));
      const f=document.querySelector('.sync-dialog input[accept=".json"]'),dt=new DataTransfer();
      dt.items.add(new File([backupBlob],'FlowList-登录前本机备份-test.json'));
      f.files=dt.files;f.dispatchEvent(new Event('change'));
    """)
    WebDriverWait(driver,5).until(lambda d:d.execute_script("return !!document.querySelector('.sync-dialog details section input[type=checkbox]')"))
    driver.execute_script("""
      window.confirm=()=>true;
      document.querySelector('.sync-dialog details section input[type=checkbox]').checked=true;
      [...document.querySelectorAll('button')].find(b=>b.textContent==='恢复勾选内容').click();
    """)
    WebDriverWait(driver,6).until(lambda d:d.execute_script("return JSON.parse(localStorage.getItem('daily-task-map-reflections-v1')).day.journal==='A'"))
    driver.refresh()
    assert driver.execute_script("return JSON.parse(localStorage.getItem('daily-task-map-reflections-v1')).other.journal")=='C'
    for uid,expected in [('one','A'),('two',None),('one','A')]:
        driver.execute_script("localStorage.setItem('daily-map-account-user-v1',arguments[0])",uid)
        driver.refresh()
        assert driver.execute_script("return JSON.parse(localStorage.getItem('daily-task-map-reflections-v1')||'{}').day?.journal") == expected

    driver.get(root+'/index.html')
    driver.execute_script("""
      const data=PlanModel.read(),t=PlanModel.task('接续验收');
      t.id='root26';t.time='09:30';
      t.children=[{...PlanModel.task('完成部分'),done:true},PlanModel.task('继续部分')];
      PlanModel.put(data,t,'2025-12-16','life');PlanModel.write(data);
      localStorage.setItem('daily-map-selected-date-v1','2025-12-16')
    """)
    driver.refresh()
    driver.execute_script("document.querySelector('[data-execution=root26] .edit-node').click();window.confirm=()=>true;document.querySelector('#restart-task').click()")
    assert driver.execute_script("""
      const d=PlanModel.read(),run=d[PlanModel.today()].life.find(x=>x.sourceId==='root26');
      return run.children.length===1&&run.children[0].title==='继续部分'&&!run.time&&d['2025-12-16'].life[0].children.length===2&&!d['2025-12-17'];
    """)
    driver.refresh()
    assert driver.execute_script("return !!document.querySelector('[data-execution^=\"run:root26\"]')")
    driver.execute_cdp_cmd('Emulation.setDeviceMetricsOverride',dict(width=1440,height=960,deviceScaleFactor=1,mobile=False))
    driver.execute_script("""
      const d=PlanModel.read();
      let t=d[PlanModel.today()].life.find(x=>x.sourceId==='root26');
      for(let i=0;i<6;i++){const child=PlanModel.task('下级任务 '+i);t.children.push(child);t=child;}
      for(let i=0;i<10;i++)PlanModel.put(d,PlanModel.task('画布验收 '+i),PlanModel.today());
      PlanModel.write(d);
    """)
    driver.refresh()
    from selenium.webdriver.common.action_chains import ActionChains
    canvas=driver.find_element(By.CSS_SELECTOR,'.daily-day .canvas')
    driver.execute_script("arguments[0].scrollIntoView({block:'center'})",canvas)
    w,h=canvas.size['width'],canvas.size['height']
    ActionChains(driver).move_to_element_with_offset(canvas,w//2-30,h//2-23).click_and_hold().move_by_offset(-95,-90).release().perform()
    assert driver.execute_script('return arguments[0].scrollLeft>0&&arguments[0].scrollTop>0',canvas)
    click('回到起点')
    click('宽屏')
    assert driver.execute_script('return arguments[0].clientWidth>arguments[1]',canvas,w)
    click('退出宽屏')
    driver.execute_script("""
      const d=PlanModel.read(),source=d['2025-12-16'].life[0];
      DailyView.resume(source,PlanModel.today());
    """)
    assert driver.execute_script("return PlanModel.read()[PlanModel.today()].life.filter(t=>t.sourceId==='root26').length") == 1
    driver.execute_script("""
      window.confirm=()=>true;
      const source=PlanModel.read()['2025-12-16'].life[0];
      DailyView.resume(source.children[1],'2027-01-02');
    """)
    assert driver.execute_script("return PlanModel.read()['2027-01-02'].life[0].parentTitle==='接续验收'")
    driver.execute_script("document.querySelector('.task-menu button:last-child');window.confirm=()=>true;[...document.querySelectorAll('.task-menu button')].find(b=>b.textContent==='撤销接续').click()")
    assert driver.execute_script("return PlanModel.read()['2027-01-02'].life.length") == 0
    driver.execute_script("""
      const data=PlanModel.read(),db=PlanModel.store(data);
      const month=PlanModel.today().slice(0,7);
      db.yearGoals={yr:{id:'yr',year:month.slice(0,4),title:'年度验收',mode:'average'}};
      db.monthGoals.mo={id:'mo',month,title:'月度验收',annualId:'yr',mode:'average'};
      db.subGoals={};
      for(let i=1;i<=2;i++){
        const parentId='s'+i;
        db.subGoals[parentId]={id:parentId,title:parentId,parentId:'mo',kind:'stage',mode:'average'};
        for(let j=1;j<=3;j++){
          const id=parentId+j;
          db.subGoals[id]={id,parentId,title:id,kind:'micro',type:'check',done:j<=i};
        }
      }
      PlanModel.write(data);
    """)
    driver.get(root+'/plans.html#plans')
    assert driver.execute_script("const d=PlanModel.read();return PlanModel.goalTree(d).percent(PlanModel.store(d).yearGoals.yr)") == 50
    for width,height,device in [(390,844,'mobile'),(1440,960,'desktop')]:
        driver.execute_cdp_cmd('Emulation.setDeviceMetricsOverride',dict(width=width,height=height,deviceScaleFactor=1,mobile=False))
        driver.execute_script("""
          const card=[...document.querySelectorAll('.goal-board article')].find(x=>x.textContent.includes('月度验收'));
          card.querySelector('details:has(.goal-tree)').open=true;
          card.scrollIntoView({block:'center'});
        """)
        assert driver.execute_script('return document.documentElement.scrollWidth<=innerWidth')
        driver.save_screenshot(str(out/f'{device}-hierarchy.png'))
    driver.execute_script("""
      const card=[...document.querySelectorAll('.goal-board article')].find(x=>x.textContent.includes('月度验收'));
      const line=[...card.querySelectorAll('.goal-line')].find(x=>x.querySelector('strong')?.textContent==='s12');
      [...line.querySelectorAll('button')].find(x=>x.textContent==='加入待办').click()
    """)
    WebDriverWait(driver,6).until(lambda d:d.find_elements(By.CSS_SELECTOR,'[data-execution^="run:goal-s12"]'))
    driver.execute_script("document.querySelector('[data-execution^=\"run:goal-s12\"] input[type=checkbox]').click()")
    driver.refresh()
    assert driver.execute_script("const d=PlanModel.read();return Math.round(PlanModel.goalTree(d).percent(PlanModel.store(d).yearGoals.yr))")==67

    view('templates','.library-gallery')
    driver.execute_script("const search=document.querySelector('#app input[type=search]');search.value='每周规划';search.oninput()")
    click('预览并使用')
    click('确认导入')
    click('撤销本批导入')
    for template,store in [('早间启动流程','habits'),('月度行动计划','subGoals'),('年度人生规划','yearGoals')]:
        view('templates','.library-gallery')
        driver.execute_script("const search=document.querySelector('#app input[type=search]');search.value=arguments[0];search.oninput()",template)
        click('预览并使用')
        click('确认导入')
        assert driver.execute_script("return Object.values(PlanModel.store(PlanModel.read())[arguments[0]]).some(r=>r.templateBatch)",store)
        click('撤销本批导入')
    driver.get(url.replace('plans.html','index.html'))
    driver.execute_script("document.querySelector('.branch.work .group .add-branch').click()")
    from selenium.webdriver.common.keys import Keys
    def enter_title(text,key):
        inp=WebDriverWait(driver,5).until(lambda d:d.execute_script("const a=document.activeElement;return a.matches('.inline-title')&&!a.readOnly?a:null"))
        inp.send_keys(text,key)
    enter_title('v27-parent',Keys.TAB)
    enter_title('v27-child',Keys.ENTER)
    enter_title('',Keys.ESCAPE)
    driver.refresh()
    assert driver.execute_script("return PlanModel.entries(PlanModel.read()).find(e=>e.task.title==='v27-parent').task.children.map(t=>t.title)")==['v27-child']
    driver.execute_script("document.querySelector('.branch.work .group .add-branch').click()")
    assert driver.execute_script("const a=document.activeElement;a.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',isComposing:true}));return a===document.activeElement")
    enter_title('v27-second',Keys.ESCAPE)
    driver.refresh()
    driver.execute_cdp_cmd('Emulation.setDeviceMetricsOverride',dict(width=1500,height=960,deviceScaleFactor=1,mobile=False))
    driver.execute_script("""
      const find=name=>[...document.querySelectorAll('.inline-title')].find(t=>t.value===name).closest('.node');
      const handle=find('v27-parent').querySelector('.grip'),target=find('v27-second');
      target.scrollIntoView({block:'center',inline:'center'});
      const r=target.getBoundingClientRect();
      handle.setPointerCapture=()=>{};
      for(const type of ['pointerdown','pointermove','pointerup'])handle.dispatchEvent(new PointerEvent(type,{pointerType:'mouse',clientX:type==='pointerdown'?0:r.right-12,clientY:r.top+15}));
    """)
    assert driver.execute_script("return PlanModel.entries(PlanModel.read()).find(e=>e.task.title==='v27-second').task.children[0]?.children[0]?.title")=='v27-child'
    click('撤销移动')
    driver.get(url.replace('plans.html','journal.html'))
    assert '原创' in driver.find_element(By.ID,'daily-credit').text
    driver.get(url)

    # Keep the network boundary isolated. Exercise the real crypto, queue and revision flow.
    driver.execute_script("""
      const hex='aa'.repeat(32);
      localStorage.setItem('daily-map-sync-key-v1',hex);
      localStorage.setItem('daily-map-supabase-session-v1',JSON.stringify({user:{id:'one'},access_token:'fixture',expires_at:4e9}));
      window.mockRow={revision:0,encrypted_bundle:null};
      window.fetch=async(_,o)=>{
        const {path,body}=JSON.parse(o.body);
        const hash=await crypto.subtle.digest('SHA-256',new Uint8Array(32).fill(170));
        mockRow.sync_id=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
        if(window.failNetwork)throw Error('offline');
        if(path.startsWith('/rest/v1/daily_map_sync?'))return Response.json([mockRow]);
        if(path.endsWith('/save_daily_map_bundle')){
          if(body.p_expected_revision!==mockRow.revision)return Response.json([]);
          mockRow.encrypted_bundle=body.p_bundle;mockRow.revision++;
          if(window.editInFlight){
            window.editInFlight=false;
            localStorage.setItem('daily-task-map-reflections-v1',JSON.stringify({...JSON.parse(localStorage.getItem('daily-task-map-reflections-v1')),day:{journal:'latest'}}));
          }
          return Response.json([{revision:mockRow.revision}]);
        }
        throw Error('unexpected path');
      };
      document.querySelector('.account-sync-now').click();
    """)
    def synced():
        WebDriverWait(driver,8).until(lambda d:d.execute_script("return mockRow.revision>0&&Number(localStorage.getItem('daily-map-sync-revision-v1'))===mockRow.revision"))
    synced()
    driver.execute_script("""
      window.failNetwork=true;
      localStorage.setItem('daily-task-map-reflections-v1',JSON.stringify({...JSON.parse(localStorage.getItem('daily-task-map-reflections-v1')),day:{journal:'edit'}}));
      document.querySelector('.account-sync-now').click();
    """)
    WebDriverWait(driver,5).until(lambda d:d.execute_script("return document.querySelector('.sync-message').textContent.includes('offline')"))
    assert driver.execute_script("return JSON.parse(localStorage.getItem('daily-task-map-reflections-v1')).day.journal")=='edit'
    driver.execute_script("window.failNetwork=false;window.editInFlight=true;document.querySelector('.account-sync-now').click()")
    try:
        WebDriverWait(driver,8).until(lambda d:d.execute_script("return mockRow.revision>=3"))
    except Exception:
        print(driver.execute_script("return [mockRow.revision,document.querySelector('.sync-message').textContent,document.querySelector('#status').textContent,[...document.querySelectorAll('.sync-dialog summary')].map(x=>x.textContent)]"))
        raise
    synced()
    assert driver.execute_script("return JSON.parse(localStorage.getItem('daily-task-map-reflections-v1')).day.journal")=='latest'
    driver.execute_script("document.querySelector('.account-logout').click()")
    WebDriverWait(driver,5).until(lambda d:d.execute_script("return !localStorage.getItem('daily-map-account-user-v1')"))
    driver.refresh()
    assert not driver.execute_script("return JSON.parse(localStorage.getItem('daily-task-map-reflections-v1')||'{}').day")
    driver.execute_script("localStorage.setItem('daily-map-account-user-v1','one')")
    driver.refresh()
    assert driver.execute_script("return JSON.parse(localStorage.getItem('daily-task-map-reflections-v1')).day.journal")=='latest'
    assert driver.execute_script("return !!localStorage.getItem('daily-map-sync-base-v1')")

finally:
    driver.quit()
    server.shutdown()
