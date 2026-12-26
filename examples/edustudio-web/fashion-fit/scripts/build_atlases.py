"""Offline video frame sheets, derived solely from the existing fictional film."""
from pathlib import Path
import cv2,numpy as np,json
root=Path(__file__).resolve().parent.parent
p=root/'face-model/frame-sheets';p.mkdir(exist_ok=True)
track=json.loads((root/'face-model/runway-track.json').read_text())
w,h=track['width'],track['height'];cols,rows=3,4;batch=cols*rows
cap=cv2.VideoCapture(str(root/'assets/runway-blazer.mp4'));i=0;sheet=None;tones=[]
cheeks=[50,101,118,205,280,330,347,425,151,9]
while True:
 ok,im=cap.read()
 if not ok:break
 pos=i%batch
 if pos==0:sheet=np.zeros((rows*h,cols*w,3),np.uint8)
 row,col=divmod(pos,cols);sheet[row*h:(row+1)*h,col*w:(col+1)*w]=im
 f=track['frames'][i];samples=[]
 if f:
  for j in cheeks:
   x=round(f[2*j]*w/10000);y=round(f[2*j+1]*h/10000)
   if 0<x<w-1 and 0<y<h-1:samples.extend(im[y-1:y+2,x-1:x+2,::-1].reshape(-1,3).tolist())
 tones.append(np.mean(samples,axis=0).round(1).tolist() if samples else None)
 i+=1
 if i%batch==0:cv2.imwrite(str(p/f'{i//batch-1}.webp'),sheet,[cv2.IMWRITE_WEBP_QUALITY,92])
if i%batch:cv2.imwrite(str(p/f'{i//batch}.webp'),sheet,[cv2.IMWRITE_WEBP_QUALITY,92])
cap.release()
(p/'manifest.json').write_text(json.dumps({'count':i,'width':w,'height':h,'fps':track['fps'],'rows':rows,'cols':cols,'tones':tones},separators=(',',':')))
print('frames:',i,'sheets:',(i+batch-1)//batch)
