"""Deterministic pixel textures. No source portraits or room art changed."""
from PIL import Image, ImageDraw
from pathlib import Path
import random, math
root=Path(__file__).resolve().parents[1]/'public/assets/immersion'
regions=['arunika','embun','nirmala','savana','cakrawala']
palettes=[('#355a39','#527b42','#79a24a','#abc75e','#e8b85a'),('#24544b','#387b54','#64a56d','#a0d18a','#8edbd8'),('#416c56','#6b9a6b','#9cc780','#d2e7a8','#f4c3dc'),('#646b37','#8e9642','#c2b557','#e0cd79','#f5d582'),('#334e60','#4e7774','#79a08b','#b2c6a2','#bca9e5')]
def save(im,name): im.save(root/(name+'.png'),optimize=True)
for i,name in enumerate(regions):
 r=random.Random(804+i); im=Image.new('RGBA',(512,96)); d=ImageDraw.Draw(im); dark,base,mid,light,flower=palettes[i]
 # Rear trees with a quieter palette, overlapping canopies in foreground.
 for layer in range(2):
  for x in range(-25,550,34 if layer==0 else 48):
   x+=r.randint(-8,8); y=95 if layer else 91; h=r.randint(28,44) if layer==0 else r.randint(45,67); width=r.randint(13,20) if i!=3 else r.randint(19,25)
   d.polygon([(x-4,y),(x-2,y-h//2),(x-9,y-h//2-10),(x-6,y-h//2-12),(x,y-h//2-3),(x+10,y-h//2-14),(x+13,y-h//2-13),(x+4,y-h//2),(x+5,y)],fill='#654b40' if layer else '#71806b');d.line((x-1,y-3,x-1,y-h//2),fill='#b38a59' if layer else '#89947a',width=2)
   for k in range(13):
    cx=x+r.randint(-width,width);cy=y-h+r.randint(-8,14);rx=r.randint(6,13);ry=r.randint(5,10)
    pts=[(cx-rx,cy-ry//2),(cx-rx+3,cy-ry),(cx+rx-4,cy-ry),(cx+rx,cy-2),(cx+rx-2,cy+ry-3),(cx+3,cy+ry),(cx-rx+3,cy+ry-2)]
    d.polygon(pts,fill=dark if layer else '#7b9d8f');d.polygon([(cx+int((a-cx)*.79)-1,cy+int((b-cy)*.78)-1) for a,b in pts],fill=base if layer else '#97b7a1')
    if layer:
     for j in range(5):
      xx=cx+r.randint(-rx+3,rx-3);yy=cy+r.randint(-ry+2,ry-2);d.rectangle((xx,yy,xx+r.randint(1,3),yy+1),fill=light if j==0 else mid)
   if layer:
    for j in range(9):
     xx=x+r.randint(-width,width);yy=y-r.randint(2,8);d.rectangle((xx,yy,xx+3,yy+1),fill=base);d.point((xx+1,yy-1),fill=flower)
 # wrap edges by painting copies from the inner central strip onto a periodic canvas (no clear seams at ground)
 d.rectangle((0,94,511,95),fill=dark);save(im,'grove-'+name)
 # More pronounced rooflines and window clusters in existing distance layer.
 im=Image.open(root/('far-'+name+'.png')).convert('RGBA');d=ImageDraw.Draw(im)
 for x in range(8,500,27):
  h=r.randrange(15,39); w=r.randrange(12,23); y=160-h
  col=['#9cbcc5','#aabfc8','#a5b5cb'][r.randrange(3)];d.rectangle((x,y,x+w,159),fill=col);d.rectangle((x,y,x+w, y+1),fill='#d5dfe0');d.rectangle((x+w-3,y+2,x+w,159),fill='#829eaf');d.rectangle((x+2,y-3,x+w-4,y),fill=col)
  for yy in range(y+5,155,7):
   for xx in range(x+3,x+w-4,5):d.rectangle((xx,yy,xx+2,yy+3),fill=r.choice(['#e4ddc3','#c0d3d9','#bac9d4']))
 save(im,'far-'+name)
 # varied flowers and small grass blades, exact repeat size
 im=Image.open(root/('grass-'+name+'.png')).convert('RGB');d=ImageDraw.Draw(im)
 for _ in range(35):
  x=r.randrange(2,125);y=r.randrange(4,29);d.line((x,y,x-1,y-2),fill=dark);d.point((x+1,y-2),fill=light)
 for _ in range(6):
  x=r.randrange(3,124);y=r.randrange(5,29);d.line((x,y,x,y-3),fill=dark);d.point((x,y-3),fill=flower);d.point((x+1,y-3),fill='#fff2cd')
 save(im,'grass-'+name)
# Tileable paving: staggered joints, stone grain and subtle light/shade edges.
r=random.Random(607);im=Image.new('RGB',(128,24),'#a79787');d=ImageDraw.Draw(im)
for y in (0,12):
 for x in range(-16 if y else 0,128,16):
  col=r.choice(['#cbb8a0','#d7c4aa','#bfae9c','#c8b49b']);d.rectangle((x+1,y+1,x+15,y+11),fill=col);d.line((x+1,y+1,x+15,y+1),fill='#eadbc2');d.line((x+1,y+11,x+15,y+11),fill='#a38f7b')
  for k in range(5):d.point((x+r.randrange(2,15),y+r.randrange(3,10)),fill='#b6a18d')
save(im,'paving')
