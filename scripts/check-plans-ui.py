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
finally:
    driver.quit()
    server.shutdown()
