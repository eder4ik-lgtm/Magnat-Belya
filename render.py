from pathlib import Path
import json,sys
import numpy as np
from PIL import Image,ImageFilter
base=Path(__file__).parent
root=base/'site'
data=json.loads((root/'collection.json').read_text('utf8'))
out=root/'linen';out.mkdir(exist_ok=True)
masters=base/'maps';masters.mkdir(exist_ok=True)
rgb={d['id']:list(bytes.fromhex(d['hex'][1:])) for d in data['designs'] if 'hex' in d}
sin=np.sin
def printmap(id,x,y,w,h):
 u=x/w;v=y/h
 if id in rgb:return np.array(rgb[id],dtype='f')
 a,b='ink','milk'
 if id=='gingham':
  mix=((x%110<55).astype('f')+(y%110<55).astype('f'))[...,None]*.44
  return np.array(rgb['wine'],'f')*mix+np.array(rgb['milk'],'f')*(1-mix)
 elif id=='candy':a='clay';b='rose';mask=(x%102<25)|(x%102>93)
 elif id=='daisy':
  dx=(x+(y//150)*75)%150-75;dy=y%150-75
  r=np.hypot(dx,dy)
  return np.where((r<9)[...,None],np.array(rgb['clay'],'f'),np.where((r<23+7*sin(7*np.arctan2(dy,dx)))[...,None],np.array(rgb['milk'],'f'),np.array(rgb['butter'],'f')))
 elif id=='wave':a='ink';b='lagoon';mask=(y+45*sin(x/100))%150<34
 elif id=='pinstripe':mask=(x%12<2.4)
 elif id=='check':mask=(x%45<3)|(y%45<3)
 elif id=='stripe':a='ice';mask=x%120<60
 else:
  if id=='collage':
   mask=((u-.31)/.44)**2+((v-.71-.125*sin(6*u-1.6))/.235)**2<1+.12*sin(14*u+4*v)
   more=((u-.84)/.15)**2+((v-.58+.35*(u-.84))/.094)**2<1+.08*sin(v*38)
   ink=[60,83,132];c='clay'
  elif id=='current':
   mask=abs(v-.35-.12*sin(7*u))<.085
   more=abs(v-.68-.11*sin(7*u+1))<.105
   ink=rgb['olive'];c='ice'
  else:
   mask=(abs(u-.3+.29*(v-.4))<.22+.07*sin(10*v))&(abs(v-.38)<.27+.08*sin(11*u))
   more=(abs(u-.78-.2*(v-.7))<.19+.04*sin(14*v))&(abs(v-.72)<.23+.09*sin(12*u))
   ink=rgb['clay'];c='flax'
  return np.where(mask[...,None],np.array(ink,'f'),np.where(more[...,None],np.array(rgb[c],'f'),np.array(rgb[b],'f')))
 return np.where(mask[...,None],np.array(rgb[a],'f'),np.array(rgb[b],'f'))
def save(a):return Image.fromarray(np.clip(a,0,255).astype('uint8'))
def noise(shape,r):
 h,w=shape
 return np.asarray(Image.fromarray(rng.standard_normal((int(h/r)+2,int(w/r)+2),dtype='f')).resize((w,h),Image.Resampling.BICUBIC))
rng=np.random.default_rng(239)
for d in data['designs'] if len(sys.argv)==1 or sys.argv[1]=='160-' else []:
 if d['id']=='portrait':
  Image.open(base/'portrait.png').convert('RGB').resize((168,168)).save(out/'portrait.webp',quality=92)
  continue
 id=d['id'];y,x=np.indices((400,400),dtype='f')
 a=printmap(id,x,y,400,400)
 save(a*(1+noise(x.shape,1)[...,None]*.052)).resize((168,168)).save(out/(id+'.webp'),quality=89)
def render(key,w,h,cx,cy,kind,seed):
 global rng
 if len(sys.argv)>1 and sys.argv[1] not in key:return
 rng=np.random.default_rng(seed)
 pad=60
 w=int(w);h=int(h)
 y,x=np.indices((h+pad*2,w+pad*2),dtype='f');x-=pad;y-=pad
 shape=x.shape
 pillow=kind=='pair';sheet=kind=='sheet';duvet=kind=='duvet'
 A=1.8 if sheet else 4 if pillow else 7
 X=x+A*noise(shape,130)+A*.23*noise(shape,31)
 Y=y+A*noise(shape,143)+A*.23*noise(shape,32)
 if pillow:
  X+=.045*(y-h/2)*(-1 if cx<1000 else 1)+-6*sin(y/h*np.pi)*np.sign(w/2-x)
  Y+=.022*(x-w/2)+-4*sin(x/w*np.pi)*np.sign(h/2-y)
 top=0
 if duvet:top=(115*sin(x/w*3.5)+62-100*x/w if 'loose' in key else 23+16*sin(x/240))
 if 'relaxed' in key:top=35+240*(x/w)**2-52*sin(x/215)+21*sin(x/65)
 edge=np.minimum.reduce([X,w-X,Y-top,h-Y])
 rad=43 if pillow else 66
 edge=np.minimum(edge,rad-np.hypot(np.maximum(rad-np.minimum(X,w-X),0),np.maximum(rad-np.minimum(Y-top,h-Y),0)))
 if kind=='round':edge=w/2-np.hypot(X-w/2,Y-h/2)
 if kind=='roll':edge=h/2-np.hypot(np.maximum(abs(X-w/2)-(w-h)/2,0),Y-h/2)
 alpha=save((edge+1)*190)
 dist=np.maximum(edge,0)
 def bell(a):return np.exp(-a*a)
 field=noise(shape,100)*9+noise(shape,46)*3+noise(shape,17)*.9+noise(shape,6)*.26
 z=field*(.18 if sheet else .42 if pillow else .78)
 for i in range(70 if duvet else 36):
  l=rng.integers(48,260);s=rng.uniform(4,18)
  side=i%4
  ox=rng.uniform(0,w) if side<2 else (0 if side==2 else w)
  oy=rng.uniform(0,h) if side>1 else (0 if side==0 else h)
  angle=(1.57 if side<2 else 0)+rng.uniform(-.85,.85)
  left=max(0,int(ox+pad-l*1.6));up=max(0,int(oy+pad-l*1.6))
  sl=np.s_[up:int(oy+pad+l*1.6),left:int(ox+pad+l*1.6)]
  xx=x[sl]-ox;yy=y[sl]-oy
  u=xx*np.cos(angle)+yy*sin(angle);v=yy*np.cos(angle)-xx*sin(angle)+field[sl]*.65
  z[sl]+=rng.uniform(-1,.6)*s*(.86 if pillow else 1.22)*bell(v/s)*bell(u/l)*(.3 if sheet else 1)
 z+=(28 if sheet else 50)*(1-np.exp(-dist/(34 if sheet else 47)))
 if pillow:
  z+=108*np.sqrt(np.maximum(0,sin(np.clip(X/w,0,1)*np.pi)*sin(np.clip(Y/h,0,1)*np.pi)))
  z-=11*bell((dist-15)/7)
 if duvet:
  z+=noise(shape,185)*20
  z+=20*bell((dist-65)/54)
  for i in range(11):
   a=rng.uniform(.3,2.9)
   dx=x-rng.uniform(0,w);dy=y-rng.uniform(0,h)
   u=dx*np.cos(a)+dy*sin(a);v=dy*np.cos(a)-dx*sin(a)+.00055*u*u+field
   z+=rng.uniform(12,32)*(bell(v/44)-.52*bell((v-50)/18))*bell(u/325)
 if kind=='round':
  r=np.hypot(x-w/2,y-h/2)
  z+=87*bell(r/163)-43*bell(r/23)+6*sin(23*np.arctan2(y-h/2,x-w/2))*bell((r-207)/41)
 if kind=='roll':z+=58*bell((Y-h/2)/97)-9*bell((abs(X-w/2)-w/2+104)/5)
 if kind=='quilt':z+=noise(shape,155)*10
 seam=9 if pillow else 13
 z-=2*bell((dist-seam)/2.5)
 if kind=='quilt':z-=2.7*(bell(((X+Y)%150-75)/4)+bell(((X-Y)%150-75)/4))
 if duvet:
  fold=Y-(top+175+(1-X/w)*305 if 'loose' in key else top+199)-field*.65
  if 'relaxed' in key:
   fold=Y-top-245-105*sin(X/w*3.14)-field
   z+=36*sin(X/67+Y/182)*bell((Y-top-135)/155)+19*sin(X/26+Y/58)*bell((Y-top-148)/170)
  z+=40*bell((fold+33)/46)-12*bell((fold-5)/16)

 # Broad softbox. Remove stochastic fine relief from lighting, keep it in UV.
 smooth=z-field*(.16 if sheet else .36 if pillow else .70)
 # Sample the slope over 12 mm to avoid quantization contours.
 def slope_axis(axis):
  return (np.roll(smooth,-6,axis)-np.roll(smooth,6,axis))/12
 gy,gx=slope_axis(0),slope_axis(1)
 slope=.83*gx+.65*gy
 light=.99+.163*np.tanh(slope)-.019*np.abs(np.tanh(slope))
 light-=.095*np.exp(-dist/25)+.06*np.exp(-dist/7)
 light-=.035*bell((dist-seam)/2.5)
 if pillow:light+=.035*bell((x-w*.42)/(w*.29))*bell((y-h*.34)/(h*.45))
 if kind=='quilt':light-=.046*(bell(((X+Y)%150-75)/5)+bell(((X-Y)%150-75)/5))
 if duvet:light-=.105*bell((fold-2)/11)+.052*bell((fold-9)/33)
 light+=.018*noise(shape,1)+.009*(sin(x*3)+sin(y*3))
 U=x+(z-60)*(.14 if pillow else .27)+field*.19;V=y+(z-60)*.28
 if duvet:
  U+=np.where(fold<0,fold*(.26 if 'loose' in key else .02),0)
  V-=np.minimum(fold,0)*2
 pos=(int(cx-w/2)-pad,int(cy-h/2)-pad)
 def full(im,mode):
  r=Image.new(mode,(2000,2400));r.paste(im,pos);return r
 mask=full(alpha,'L')
 mask.save(masters/(key+'.png'))
 full(save(light*180),'L').save(masters/(key+'-light.webp'),quality=91)
 full(save(np.stack([U-x+128,V-y+128,dist],2)),'RGB').save(masters/(key+'-uv.webp'))
 def export(im,name):
  for size in (800,1200,2000):
   img=im if size==2000 else im.resize((size,int(size*1.2)),Image.Resampling.BILINEAR)
   img.save(out/f'{name}-{size}.webp',quality=85,method=1)
 shadow=Image.new('RGBA',mask.size)
 shifted=Image.new('L',mask.size);shifted.paste(mask,(7,13))
 shadow.putalpha(Image.blend(shifted.filter(ImageFilter.GaussianBlur(10)),shifted.filter(ImageFilter.GaussianBlur(28)),.55).point(lambda a:a*(.40 if pillow else .34)))
 export(shadow,key+'-shadow')
 for d in data['designs']:
  id=d['id']
  if '--extend' in sys.argv and (out/(key+'-'+id+'-2000.webp')).exists():continue
  if id=='portrait':
   if not duvet:continue
   # Print a full, square portrait below the turned-back edge. Extend the neutral selvedges.
   photo=np.asarray(Image.open(base/'portrait.png').convert('RGB'))
   length=1000 if 'loose' in key else 1140
   px=np.clip(((U-w/2)/length+.5)*photo.shape[1],0,photo.shape[1]-1).astype(int)
   py=np.clip((V-h+length+24)/length*photo.shape[0],0,photo.shape[0]-1).astype(int)
   pigment=photo[py,px].astype('f')
   border=np.clip((abs(U-w/2)-length*.43)/82,0,1)
   fade=np.maximum(border,np.clip((V-h+18)/34,0,1))
   fade=np.maximum(fade,np.clip((h-length-24-V)/32,0,1))
   fade=np.where(fold<0,1,fade)[...,None]
   pigment=pigment*(1-fade)+fade*215
   tex=save((pigment*.93+12)*light[...,None])
  else:tex=save(light[...,None]*printmap(id,U,V,w,h))
  tex.putalpha(alpha)
  export(full(tex,'RGBA'),key+'-'+id)
 print(key,flush=True)
if __name__=='__main__':
 for W in (1600,1800):
  prefix=str(W//10)+'-'
  render(prefix+'round',450,450,630,1450,'round',14)
  render(prefix+'roll',1000,250,1000,751,'roll',15)
  render(prefix+'sheet',W,2000,1000,1200,'sheet',1)
  for side in (-1,1):render(prefix+('left' if side==-1 else 'right'),700,500,1000+side*(W/4-16),516,'pair',3+side)
  for model in ['relaxed','loose','straight']:
   for size in [200,220]:
    render(prefix+model+str(size),W+(70 if size==200 else 108),1440,1000,1500,'duvet',size+1)
  render(prefix+'quilt',W+104,714,1000,1882,'quilt',7)
