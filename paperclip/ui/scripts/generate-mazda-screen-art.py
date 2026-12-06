"""Small original screen graphics embedded into the cabin GLB."""
from pathlib import Path
import math, os
from PIL import Image, ImageDraw, ImageFont
out=Path(os.environ['TEMP'])/'mazda3-skp-import'
out.mkdir(parents=True,exist_ok=True)
font_path=Path(os.environ['WINDIR'])/'Fonts'/'segoeui.ttf'
def font(size): return ImageFont.truetype(str(font_path),size)
im=Image.new('RGB',(1024,400),'#10181f');d=ImageDraw.Draw(im)
d.rectangle((0,0,1024,67),fill='#202b34');d.text((32,12),'MAZDA CONNECT',font=font(29),fill='#f0f3f5');d.text((856,13),'12:45',font=font(27),fill='white')
for pts in [[(380,70),(450,170),(600,220),(630,400)],[(80,130),(320,220),(800,140),(1024,235)],[(100,400),(350,250),(730,270),(1024,100)],[(190,67),(260,190),(180,350)],[(0,320),(420,340),(800,380)]]:d.line(pts,fill='#35434d',width=14,joint='curve')
d.line([(510,400),(510,280),(600,220),(630,100)],fill='#c3524f',width=13,joint='curve');d.polygon([(510,245),(489,293),(510,283),(531,293)],fill='#f3f6f8')
d.rounded_rectangle((25,84,277,199),radius=12,fill='#202c36');d.text((46,98),'NAVIGATION',font=font(23),fill='#ce6964');d.text((46,137),'250 m   Turn right',font=font(23),fill='white')
d.rectangle((0,350,1024,400),fill='#141c24');d.text((38,358),'HOME       MUSIC       NAVIGATION       SETTINGS',font=font(23),fill='#ced6dd');im.save(out/'infotainment.png')
im=Image.new('RGB',(1000,355),'#090e15');d=ImageDraw.Draw(im)
for cx,cy,r in [(205,175,135),(500,175,146),(795,175,135)]:
 d.arc((cx-r,cy-r,cx+r,cy+r),145,395,fill='#c34d4d',width=9)
 for i in range(41):
  angle=math.radians(145+i*250/40);r1=r-8;r2=r1-(20 if i%5==0 else 10)
  d.line((cx+math.cos(angle)*r1,cy+math.sin(angle)*r1,cx+math.cos(angle)*r2,cy+math.sin(angle)*r2),fill='#dbe2e7',width=3)
 d.line((cx,cy,cx-r*.62,cy+r*.42),fill='#f07469',width=5)
d.text((474,94),'0',font=font(90),fill='white');d.text((462,202),'km/h',font=font(24),fill='#b3c0cb');d.text((169,153),'RPM',font=font(25),fill='white');d.text((758,152),'FUEL',font=font(25),fill='white');d.text((374,296),'P      24 C      012480 km',font=font(21),fill='#b9c9d5');im.save(out/'instruments.png')
im=Image.new('RGB',(600,160),'#0a1118');d=ImageDraw.Draw(im);d.text((28,17),'22.0',font=font(63),fill='#e0f4ff');d.text((390,17),'22.0',font=font(63),fill='#e0f4ff');d.text((221,24),'AUTO',font=font(27),fill='#c3d1db');d.text((225,65),'A/C',font=font(25),fill='#c3d1db');d.text((190,118),'DUAL    FAN  III',font=font(21),fill='#bac9d1');im.save(out/'climate.png')
print('Generated 3 embedded dashboard screens')
# Console legends are authored at high resolution so close-up views stay crisp.
im=Image.new('RGB',(200,1000),'#080b0e');d=ImageDraw.Draw(im)
for i,label in enumerate(['P','R','N','D','M']):
 y=30+i*180
 if i==0:d.rounded_rectangle((40,y,160,y+132),radius=16,fill='#d8e9e6');color='#172a29'
 else:color='#d4dde2'
 d.text((64,y+8),label,font=font(90),fill=color)
d.text((58,920),'+ / -',font=font(38),fill='#a4b6c0');im.save(out/'shift_label.png')
for name,label in [('sport_label','SPORT'),('home_label','HOME'),('music_label','MUSIC'),('nav_label','NAV'),('back_label','BACK'),('star_label','FAV'),('power_label','VOL'),('parking_label','(P)')]:
 im=Image.new('RGB',(300,180),'#080b0e');d=ImageDraw.Draw(im);f=font(64 if len(label)<5 else 54);box=d.textbbox((0,0),label,font=f);d.text(((300-box[2])/2,(180-(box[3]-box[1]))/2-box[1]),label,font=f,fill='#d6e3e9');im.save(out/(name+'.png'))
