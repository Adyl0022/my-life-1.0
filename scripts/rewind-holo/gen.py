# Makes the still layers of the Finance Rewind hologram from the approved mockup drawing. Run: python3 scripts/rewind-holo/gen.py
from playwright.sync_api import sync_playwright
from PIL import Image
import os
out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','assets','rewind'); os.makedirs(out,exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':948,'height':1272})
    pg.goto('file://'+os.path.join(os.path.dirname(os.path.abspath(__file__)),'gen.html')+'')
    for k in ('bottom','mid','top'):
        pg.evaluate("show('%s')"%k); pg.wait_for_timeout(200)
        f='/tmp/rewind_%s.png'%k
        pg.locator('#base').screenshot(path=f,omit_background=True)
        im=Image.open(f).convert('RGBA'); bb=im.getbbox(); print(k,im.size,bb)
        im.save(out+'/base_%s.png'%k)
    b.close()
for k in ('bottom','mid','top'): print(k, os.path.getsize(out+'/base_%s.png'%k)//1024,'KB')
