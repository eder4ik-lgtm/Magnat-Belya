from playwright.sync_api import sync_playwright
from PIL import Image,ImageChops
from pathlib import Path
import json
root=Path(__file__).parent
assets=root/'site/linen'
manifest=json.loads((root/'site/manifest.json').read_text())
assert len(manifest)==588
for W in [160,180]:
 for model in ['relaxed','loose','straight']:
  for size in [200,220]:
   key=f'{W}-{model}{size}'
   for width in [800,1200,2000]:
    a,b=[Image.open(assets/f'{key}-{name}-{width}.webp').getchannel('A') for name in ['portrait','milk']]
    assert not ImageChops.difference(a,b).getbbox()
    left,top,right,bottom=a.getbbox()
    assert 0<left<right<width and 0<top<bottom<width*1.2
print('PASS 36 alpha comparisons')
url='http://127.0.0.1:8877'
with sync_playwright() as w:
 b=w.chromium.launch(channel='chromium')
 p=b.new_page()
 p.set_default_timeout(13000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
 p.goto(url+'/catalog?color=portrait')
 assert p.locator('.grid article').count()==1
 p.click('.grid article a')
 p.click('.detail a')
 p.wait_for_selector('[data-color=portrait][aria-pressed=true]')
 for width,height in [(1440,900),(390,844),(320,568)]:
  p.set_viewport_size(dict(width=width,height=height))
  for W in [160,180]:
   p.click('#tabs [data-key=sheet]' if width>760 else '#tabs [data-key=sheet]')
   assert not p.locator('[data-color=portrait]').count()
   p.click(f'[data-size="{W}x200"]')
   p.wait_for_selector(f'#preview img[src*="{W}-sheet-"]')
   p.click('#tabs [data-key=duvet]' if width>760 else '#tabs [data-key=duvet]')
   for model in ['relaxed','loose','straight']:
    p.select_option('#fold',model)
    p.wait_for_selector(f'#preview img[src*="{W}-{model}"]')
    for D in [200,220]:
     p.click(f'[data-size="{D}x{D+20}"]')
     p.wait_for_selector(f'#preview img[src*="{W}-{model}{D}-portrait"]')
     assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
     if W==180 and D==220 and model=='straight':
      p.screenshot(path=root/f'screens/straight{width}.png')
  print('PASS portrait',width)
 p.click('#zoom');p.click('.zoomed');p.wait_for_selector('.magnify')
 p.keyboard.press('Escape')
 p.click('#tabs [data-key=review]');p.click('#pay .buy');p.wait_for_selector('.item')
 assert 'Сон 228' in p.inner_text('.item')
 p.click('.item a');p.click('#tabs [data-key=duvet]');p.wait_for_selector('[aria-pressed=true][data-color=portrait]')
 assert p.input_value('#fold')=='straight'
 assert not errors,errors[:5]
 print('PASS zoom and cart')
 b.close()
