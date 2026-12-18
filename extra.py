from playwright.sync_api import sync_playwright
from PIL import Image,ImageChops,ImageFilter
from pathlib import Path
from io import BytesIO
root=Path(__file__).parent
with sync_playwright() as w:
 b=w.chromium.launch(channel='chromium')
 p=b.new_page(reduced_motion='reduce')
 p.set_default_timeout(6500)
 url='http://127.0.0.1:8877'
 p.goto(url);p.click('.hero a');p.wait_for_selector('#pay .buy')
 def img():return Image.open(BytesIO(p.locator('#preview').screenshot()))
 a=img()
 p.route('**/160-loose200-olive-1200.webp',lambda r:r.abort())
 p.click('[data-color=olive]');p.wait_for_selector('dialog[open]')
 p.keyboard.press('Escape')
 assert p.get_attribute('[data-color][aria-pressed=true]','data-color')=='collage'
 assert not ImageChops.difference(a,img()).getbbox()
 print('PASS failed asset rollback')
 p.unroute('**/160-loose200-olive-1200.webp')
 p.click('[data-color=ice]');p.wait_for_selector('[data-color=ice][aria-pressed=true]')
 diff=ImageChops.difference(a,img()).convert('L')
 mask=Image.open(root/'maps/160-loose200.png').resize(diff.size).filter(ImageFilter.MaxFilter(7))
 assert ImageChops.multiply(diff,ImageChops.invert(mask)).getbbox() is None
 print('PASS pixel isolation')
 for d in ['olive','flax','ink','clay','pinstripe','milk','collage','stripe','check','current','fragments']:
  p.click('[data-color='+d+']');p.wait_for_selector('[data-color='+d+'][aria-pressed=true]')
 print('PASS 12 designs')
 session=p.context.new_cdp_session(p)
 session.send('Network.enable')
 def slow(n):session.send('Network.emulateNetworkConditions',dict(offline=False,latency=n,downloadThroughput=-1,uploadThroughput=-1))
 slow(300)
 p.evaluate("['ice','olive','ink','stripe','check'].forEach(id=>document.querySelector('[data-color='+id+']').click())")
 p.wait_for_selector('[data-color=check][aria-pressed=true]');p.wait_for_timeout(550)
 assert p.get_attribute('[data-color][aria-pressed=true]','data-color')=='check'
 slow(0);print('PASS rapid')
 p.click('#zoom');p.keyboard.press('Escape');assert p.evaluate("document.activeElement.id==='zoom'")
 p.goto(url+'/catalog?type=pair');p.locator('.grid article a').first.click();p.wait_for_selector('.detail');p.go_back();p.wait_for_selector('.grid')
 assert p.input_value('[name=type]')=='pair'
 print('PASS back')
 p.goto(url+'/builder');p.focus('[data-color=milk]');p.keyboard.press('ArrowRight')
 p.wait_for_selector('[data-color=ice][aria-pressed=true]')
 p.focus('#tabs [data-key=review]');p.keyboard.press('Enter');p.focus('#pay .buy');p.keyboard.press('Enter');p.wait_for_selector('.item')
 p.focus('.buy');p.keyboard.press('Enter');p.wait_for_selector('form')
 p.focus('input');p.keyboard.type('Demo');p.keyboard.press('Tab');p.keyboard.type('demo@example.com');p.keyboard.press('Enter');p.wait_for_url('**/thanks')
 print('PASS keyboard')
 b.close()
