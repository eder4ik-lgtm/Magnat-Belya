from playwright.sync_api import sync_playwright
from pathlib import Path
from io import BytesIO
from PIL import Image,ImageChops
base=Path(__file__).parent
out=base/'screens';out.mkdir(exist_ok=True)
url='http://127.0.0.1:8877'
with sync_playwright() as w:
 b=w.chromium.launch(channel='chromium')
 p=b.new_page();p.set_default_timeout(13000)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('response',lambda r: errors.append(r.url) if r.status>=400 else None)
 def goto(path):p.goto(url+path,wait_until='domcontentloaded')
 def wait(sel):p.wait_for_selector(sel)
 def click(sel):p.locator(sel).first.click()
 def check():
  assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"),p.url
 def shot(name):
  p.wait_for_timeout(240)
  check()
  p.screenshot(path=out/(name+'.png'))
  i=Image.open(out/(name+'.png'));i.thumbnail((680,450));i.save(base/(name+'.png'))
 for width,height in [(1440,900),(1280,720),(768,1024),(390,844),(320,568),(844,390)]:
  p.set_viewport_size(dict(width=width,height=height))
  for path,sel in [('/','.hero'),('/catalog','.grid article'),('/builder','#pay .buy')]:
   goto(path);wait(sel);shot((path[1:] or 'home')+str(width))
  assert p.locator('#pay .buy').bounding_box()['y']<height
  print('PASS',width)
 p.set_viewport_size(dict(width=1440,height=900));goto('/builder');wait('#pay .buy')
 def snap():return Image.open(BytesIO(p.locator('#preview').screenshot()))
 a=snap()
 for id in ['ice','olive','clay','check','milk']:click('[data-color='+id+']')
 wait('[data-color=milk][aria-pressed=true]')
 diff=ImageChops.difference(a,snap())
 print('changed',diff.getbbox())
 assert diff.getbbox()[1]>a.height*.28
 def pos(x,y,key):
  p.locator('#preview').click(position=dict(x=x*a.width/2000,y=y*a.height/2400))
  assert p.locator('#tabs [aria-pressed=true]').first.get_attribute('data-key')==key
 pos(560,490,'pair');pos(5,5,'pair');pos(270,730,'sheet');pos(1100,1030,'duvet')
 click('#tabs [data-key=sheet]');click('[data-size="180x200"]');wait('#pay :text("13 300")')
 click('#tabs [data-key=extras]');click('[data-color=ink]');wait('#pay :text("22 200")')
 for i in ['13 300','12 900','13 300','22 200']:
  click('#undo' if i=='12 900' or i=='13 300' and '22' in p.inner_text('#pay') else '#redo')
  wait('#pay :text("'+i+'")')
 click('#tabs [data-key=review]');click('#pay .buy');wait('.item');click('.item a');wait('#pay .buy');click('#tabs [data-key=duvet]');click('[data-color=ice]');wait('[data-color=ice][aria-pressed=true]');click('#tabs [data-key=review]');click('#pay .buy');wait('.item');assert p.locator('.item').count()==1
 click('.buy');wait('form');click('form button');wait('.error')
 p.locator('input').first.fill('Тест');p.fill('input[type=email]','test@example.org');p.press('input[type=email]','Enter');wait('h1');p.wait_for_url('**/thanks')
 goto('/catalog?type=duvet');click('.grid article a');p.select_option('.detail select','220x240');click('.detail a');wait('#pay .buy');assert p.get_attribute('[data-size][aria-pressed=true]','data-size')=='220x240'
 q=b.new_page();q.goto(p.url);q.wait_for_selector('#pay .buy');assert q.get_attribute('[data-size][aria-pressed=true]','data-size')=='220x240'
 assert not errors,errors[:4]
 print('PASS cart, edit, test checkout, sizes, links, hit tests')
 b.close()
