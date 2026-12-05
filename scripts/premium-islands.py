"""Deterministic miniature terrain; only island PNGs are replaced. Requires Pillow."""
from PIL import Image, ImageDraw, ImageFilter
import math,random
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]/'public/assets/immersion'
NAMES=['arunika','embun','nirmala','savana','cakrawala']
PALS=[('#9ba449','#5f773d','#d3cb69','#eec16b','#bca477'),('#6da66b','#397353','#a4d58a','#73cbd1','#b4c7a0'),('#91b580','#4c846c','#cce3ac','#f4cadb','#ddd4c1'),('#bfa15b','#7a7941','#e6c779','#edc35c','#d6b17d'),('#829bb2','#4b657f','#b1c5cc','#c6b6df','#b9b3bb')]
def rgb(a):return tuple(int(a[i:i+2],16) for i in (1,3,5)) if isinstance(a,str) else a
def mix(a,b,t):return tuple(round(x+(y-x)*t) for x,y in zip(rgb(a),rgb(b)))
def island(i):
 r=random.Random(671+i); grass,shade,lit,flower,rock=PALS[i];W,H=288,240;im=Image.new('RGBA',(W,H));d=ImageDraw.Draw(im);cx,cy=144,112
 # Unique shores, with terraced depth and a shallow-water shelf.
 def outline(scale=1,dy=0):
  pts=[]
  for j in range(100):
   a=j*math.tau/100;rad=1+.08*math.sin(a*(3+i%3)+i*2)+.05*math.cos(a*7+i)+.025*math.sin(a*13+i)
   if i==1:rad-=.17*max(0,math.cos(a+1))**5
   if i==3:rad+=.12*math.cos(2*a)
   pts.append((round(cx+116*rad*math.cos(a)*scale),round(cy+72*rad*math.sin(a)*scale+dy)))
  return pts
 for scale,dy,col in [(1.075,17,'#3b9eb4'),(1.04,14,'#70cdd1'),(1.01,13,'#c4e6d6'),(1,11,'#5c6d72'),(1,6,mix(rock,'#665d60',.5)),(1,0,'#f1d5a4'),(.955,-1,rock),(.91,-4,grass)]:d.polygon(outline(scale,dy),fill=col)
 mask=Image.new('1',im.size);ImageDraw.Draw(mask).polygon(outline(.91,-4),fill=1)
 # Terrain contour and subtle pixel texture, not random dots beyond coast.
 for _ in range(2900):
  x,y=r.randrange(16,272),r.randrange(30,190)
  if mask.getpixel((x,y)):
   col=r.choice([mix(grass,lit,.3),mix(grass,shade,.25),mix(grass,lit,.12)])
   d.rectangle((x,y,min(287,x+r.choice([0,1,2,3])),y+r.choice([0,1])),fill=col)
 # Rivers/lakes, clipped to the coastline via a terrain-only overlay.
 terrain=Image.new('RGBA',im.size);t=ImageDraw.Draw(terrain)
 if i in (1,2):
  coords=[(60,73),(78,61),(113,69),(128,86),(114,103),(83,108),(61,93)] if i==1 else [(62,86),(76,69),(103,70),(118,87),(107,104),(80,106)]
  t.polygon(coords,fill='#507f9d');t.polygon([(x+2,y-3) for x,y in coords],fill='#79d3db');t.line([(94,90),(118,108),(141,110),(168,122),(196,140),(212,156),(232,172)],fill='#4d8ba5',width=12);t.line([(94,88),(118,106),(141,108),(168,120),(196,138),(212,154),(232,170)],fill='#a6e5dc',width=6)
  for _ in range(40):
   x,y=r.randrange(65,118),r.randrange(74,104)
   if terrain.getpixel((x,y))[3]:t.line((x,y,x+3,y),fill='#d3f3df')
 if i in (0,4):
  # Individual angular mountain faces and snow/highlights, not generic triangles.
  for x,y,h,w in [(70,96,43,46),(106,91,57,58),(149,95,45,50),(193,99,35,45)]:
   if i==4:h+=12
   ridge=[(x-w//2,y),(x-w//3,y-14),(x-8,y-h+12),(x,y-h),(x+9,y-h+8),(x+w//3,y-18),(x+w//2,y)]
   t.polygon(ridge,fill=mix(shade,rock,.30));t.polygon([(x,y-h),(x+9,y-h+8),(x+w//3,y-18),(x+w//2,y),(x+6,y),(x-5,y-15)],fill=mix(shade,'#283b53',.35));t.polygon([(x-w//2,y),(x-8,y-h+12),(x,y-h),(x-4,y-18)],fill=mix(lit,rock,.35));t.polygon([(x-14,y-h+20),(x-8,y-h+12),(x,y-h),(x+9,y-h+8),(x+16,y-h+24),(x+4,y-h+16),(x-2,y-h+21)],fill='#f0ead7' if i==4 else '#d8c398')
   for k in range(6):t.line((x-w//3+k*3,y-4-k*4,x-w//3+k*3+5,y-8-k*4),fill=mix(shade,rock,.25))
 if i==3:
  for k in range(9):
   x=38+k*22;y=74+(k*17)%26;t.polygon([(x,y),(x+10,y-4),(x+19,y),(x+9,y+22),(x-2,y+20)],fill=mix(grass,'#a07439',.3));
   for z in range(4):t.line((x+z*4,y+3,x+z*4-4,y+18),fill='#e9ca79',width=2)
 # Blend terrain features only inside island.
 terrain.putalpha(Image.composite(terrain.getchannel('A'),Image.new('L',im.size),mask.convert('L')));im.alpha_composite(terrain);d=ImageDraw.Draw(im)
 def tree(x,y,sz):
  d.ellipse((x-sz,y-3,x+sz,y+2),fill=mix(shade,grass,.3));d.rectangle((x-1,y-7,x+1,y),fill='#785942');
  for dx,dy,rr in [(-3,-9,5),(3,-10,5),(0,-15,6)]:
   rr=max(2,round(rr*sz/6));xx=x+round(dx*sz/6);yy=y+round(dy*sz/6);d.polygon([(xx-rr,yy-2),(xx-rr+2,yy-rr),(xx+rr-2,yy-rr),(xx+rr,yy-2),(xx+rr,yy+rr-2),(xx-rr+2,yy+rr)],fill=shade);d.rectangle((xx-rr+2,yy-rr+2,xx+rr-2,yy+1),fill=grass);d.rectangle((xx-rr+3,yy-rr+2,xx-1,yy-rr+4),fill=lit)
  if i==2:d.point((x-3,y-12),fill=flower);d.point((x+3,y-9),fill=flower)
 for x,y in [(43,112),(52,128),(66,120),(77,111),(210,104),(224,116),(236,131),(57,151),(76,157),(217,151),(198,163),(101,105),(190,109)]:
  if mask.getpixel((x,y)):tree(x,y,r.randint(5,8))
 # Clear central plaza for actual buildings (same coordinates used by runtime).
 plaza=[(97,116),(185,116),(208,139),(190,160),(98,160),(80,139)]
 d.polygon([(x,y+4) for x,y in plaza],fill=mix(rock,shade,.45));d.polygon(plaza,fill='#e0c49c' if i!=2 else '#e4d9c8')
 for y in range(119,159,6):
  left=97 if y<130 else 91;right=185 if y<130 else 193
  for x in range(left,right,9):d.line((x,y,x+5,y),fill=mix(rock,'#e9dbb9',.45))
 d.line((89,139,198,139),fill='#f5dfb7',width=2);d.line((144,117,144,159),fill='#b59b80',width=2)
 for x,y in [(90,128),(195,128),(103,153),(184,153)]:
  d.rectangle((x-3,y-2,x+3,y+2),fill=shade);d.rectangle((x-2,y-4,x+2,y),fill=lit);d.point((x,y-3),fill=flower)
 return im
for i,n in enumerate(NAMES):island(i).save(ROOT/f'island-{n}.png',optimize=True)
print('5 terrain sprites regenerated; original rooms, logos and avatars unchanged')
