from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).parent
with sync_playwright() as w:
 b=w.chromium.launch(channel='chromium')
 for width,height in [(1440,900),(390,844),(320,568)]:
  p=b.new_page(viewport=dict(width=width,height=height),has_touch=width<400)
  p.set_default_timeout(12000)
  err=[]
  p.on('pageerror',lambda e:err.append(str(e)))
  p.on('response',lambda r:err.append(r.url) if r.status>=400 else None)
  url='http://127.0.0.1:8877'
  p.goto(url+'/builder?new')
  def click(sel):p.locator(sel).first.click()
  def choose(c):
   click('[data-color='+c+']')
   p.wait_for_selector('[data-color='+c+'][aria-pressed=true]')
  def shot(n):
   assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
   p.screenshot(path=base/f'screens/{n}{width}.png')
  p.wait_for_selector('#pay .buy:disabled')
  for c in ('rose','gingham','milk'):
   choose(c);click('#pay .buy')
  choose('denim')
  click('[data-key=roll]');choose('wine')
  click('[data-key=round]');choose('butter')
  shot('extras')
  click('#pay .buy')
  assert p.locator('.summaryLine').count()==6
  assert '28 100' in p.inner_text('#pay').replace(chr(160),' ')
  shot('summary')
  click('[data-key=duvet]');click('#lift')
  p.wait_for_selector('#lift:text("Опустить")')
  click('#tabs [data-key=review]')
  p.wait_for_selector('.summaryLine')
  click('#ideas');p.wait_for_selector('.ideas')
  assert p.locator('.ideas button').count()==10
  click('[data-set="6"]')
  p.wait_for_selector('[data-color=butter][aria-pressed=true]')
  shot('butter')
  click('#restart');p.wait_for_selector('#pay .buy:disabled')
  click('#undo');p.wait_for_selector('#pay .buy:enabled')
  p.goto(url+'/catalog')
  assert p.locator('.grid article').count()==145
  p.select_option('[name=type]','round')
  assert p.locator('.grid article').count()==24
  click('.grid article a');click('#purchase')
  p.wait_for_selector('.item')
  assert 'Круглая' in p.inner_text('.item')
  assert not err,err[:4]
  print('PASS studio',width)
  p.close()
 b.close()
