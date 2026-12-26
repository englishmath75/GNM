"""Build a per-product, silent 24fps asset with face landmarks and texture atlases.
Only full valid tracks may be published. Human inspection for garment/motion/headroom is required separately.
"""
import argparse, cv2, json, subprocess, pathlib, numpy as np, mediapipe as mp
from mediapipe.tasks.python import vision, BaseOptions
p=argparse.ArgumentParser()
p.add_argument('--input',required=True);p.add_argument('--product',choices=['blazer','knit','overshirt'],required=True)
p.add_argument('--root',required=True);p.add_argument('--model',required=True)
p.add_argument('--walk-end',type=float,required=True);p.add_argument('--sit-start',type=float,required=True)
p.add_argument('--start',type=float,default=0);p.add_argument('--end',type=float)
a=p.parse_args(); root=pathlib.Path(a.root); assets=root/'assets'; model=root/'face-model'; out=assets/f'runway-{a.product}-v60.mp4'; tmp=out.with_suffix('.tmp.mp4')
assets.mkdir(parents=True,exist_ok=True); model.mkdir(parents=True,exist_ok=True)
cmd=['ffmpeg','-loglevel','error','-y','-ss',str(a.start),'-i',a.input]
if a.end:cmd+=['-t',str(a.end-a.start)]
cmd+=['-an','-vf',"fps=24,scale='if(gt(iw,ih),min(768,iw),-2)':'if(gt(iw,ih),-2,min(768,ih))'",'-c:v','libx264','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',str(tmp)]
subprocess.run(cmd,check=True)
cap=cv2.VideoCapture(str(tmp)); w,h,fps=int(cap.get(3)),int(cap.get(4)),cap.get(5); ims=[]; frames=[]
opts=vision.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path=a.model),running_mode=vision.RunningMode.IMAGE,num_faces=1,min_face_presence_confidence=.30,min_face_detection_confidence=.30)
with vision.FaceLandmarker.create_from_options(opts) as detector:
 while True:
  ok,frame=cap.read()
  if not ok:break
  ims.append(frame);track=None
  # Retry at full and upper-body/sitting crop scales. Use last valid face as first crop when possible.
  crops=[]
  if frames and frames[-1]:
   pp=np.array(frames[-1]).reshape(-1,2)/10000
   cx,cy=pp.mean(0); ww=max(.25,(pp[:,0].max()-pp[:,0].min())*4); hh=max(.25,(pp[:,1].max()-pp[:,1].min())*4)
   crops.append((max(0,int((cx-ww/2)*w)),max(0,int((cy-hh/2)*h)),min(w,int((cx+ww/2)*w)),min(h,int((cy+hh/2)*h))))
  crops += [(0,0,w,int(h*.75)),(0,0,w,h)]
  for x0,y0,x1,y1 in crops:
   if x1<=x0 or y1<=y0:continue
   crop=frame[y0:y1,x0:x1];sc=cv2.resize(crop,(768,round(768*crop.shape[0]/crop.shape[1])))
   r=detector.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=cv2.cvtColor(sc,cv2.COLOR_BGR2RGB)))
   if not r.face_landmarks:continue
   pts=[((x0+q.x*(x1-x0))/w,(y0+q.y*(y1-y0))/h) for q in r.face_landmarks[0][:468]]
   xs,ys=zip(*pts)
   if min(xs)<.015 or max(xs)>.985 or min(ys)<.022 or max(ys)>.98 or max(xs)-min(xs)<.025:continue
   track=[round(v*10000) for q in pts for v in q];break
  frames.append(track)
cap.release()
n=len(frames); detected=sum(bool(f) for f in frames)
print(json.dumps({'product':a.product,'width':w,'height':h,'fps':fps,'frames':n,'detected':detected,'missing_indices':[i for i,f in enumerate(frames) if f is None]}))
if not n or detected!=n:tmp.unlink(missing_ok=True);raise SystemExit('REJECTED: face detection not complete, do not publish')
# Mild symmetric smoothing, never invent missing landmarks.
raw=frames.copy()
for i in range(1,n-1):frames[i]=[round((u+4*v+t)/6) for u,v,t in zip(raw[i-1],raw[i],raw[i+1])]
tmp.replace(out)
track=model/f'runway-{a.product}-v60-track.json';track.write_text(json.dumps({'width':w,'height':h,'fps':fps,'frames':frames},separators=(',',':')))
folder=model/'frame-sheets-v60'/a.product;folder.mkdir(parents=True,exist_ok=True)
cols,rows=3,4; batch=cols*rows; tones=[]
cheeks=[50,101,118,205,280,330,347,425,151,9]
for i,frame in enumerate(ims):
 if i%batch==0:sheet=np.zeros((rows*h,cols*w,3),np.uint8)
 pos=i%batch;row,col=divmod(pos,cols);sheet[row*h:(row+1)*h,col*w:(col+1)*w]=frame
 s=[];f=frames[i]
 for j in cheeks:
  x=round(f[2*j]*w/10000);y=round(f[2*j+1]*h/10000)
  if 0<x<w-1 and 0<y<h-1:s.extend(frame[y-1:y+2,x-1:x+2,::-1].reshape(-1,3).tolist())
 tones.append(np.mean(s,axis=0).round(1).tolist() if s else None)
 if pos==batch-1 or i==n-1:cv2.imwrite(str(folder/f'{i//batch}.webp'),sheet,[cv2.IMWRITE_WEBP_QUALITY,90])
(folder/'manifest.json').write_text(json.dumps({'count':n,'width':w,'height':h,'fps':fps,'rows':rows,'cols':cols,'tones':tones},separators=(',',':')))
poster=assets/f'runway-{a.product}-v60-poster.webp';cv2.imwrite(str(poster),ims[0],[cv2.IMWRITE_WEBP_QUALITY,93])
walk_end=min(n,round(a.walk_end*fps));sit_start=max(0,min(n-1,round(a.sit_start*fps)))
entry={'asset':f'assets/{out.name}','poster':f'assets/{poster.name}','track':track.name,'sheets':f'frame-sheets-v60/{a.product}','fps':fps,'frames':n,'segments':{'walksit':[0,n],'walk':[0,walk_end],'sit':[sit_start,n]},'allFaceFrames':True}
(root/f'catalog-{a.product}-v60.json').write_text(json.dumps(entry,indent=2))
print('ACCEPTED for manual visual review',out,entry)
