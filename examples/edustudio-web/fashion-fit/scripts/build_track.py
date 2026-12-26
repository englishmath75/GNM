"""Precompute landmarks on the fictional catalog runway clip, not customer photos."""
from pathlib import Path
import json, cv2, mediapipe as mp
from mediapipe.tasks.python import vision, BaseOptions
root=Path(__file__).resolve().parent.parent
opts=vision.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path=str(root/'face-model/face_landmarker.task')),running_mode=vision.RunningMode.IMAGE,num_faces=1,min_face_detection_confidence=.30,min_face_presence_confidence=.30)
cap=cv2.VideoCapture(str(root/'assets/runway-blazer.mp4'))
w,h,fps=int(cap.get(3)),int(cap.get(4)),cap.get(5)
frames=[]
with vision.FaceLandmarker.create_from_options(opts) as model:
 while True:
  ok,frame=cap.read()
  if not ok:break
  track=None
  for x0,y0,x1,y1 in [(int(w*.16),0,int(w*.84),int(h*.60)),(0,0,w,h)]:
   crop=frame[y0:y1,x0:x1]; scaled=cv2.resize(crop,(768,round(768*crop.shape[0]/crop.shape[1])))
   result=model.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=cv2.cvtColor(scaled,cv2.COLOR_BGR2RGB)))
   if not result.face_landmarks:continue
   pts=[((x0+p.x*(x1-x0))/w,(y0+p.y*(y1-y0))/h) for p in result.face_landmarks[0][:468]]
   if min(y for x,y in pts)<.008 or max(y for x,y in pts)>.98 or min(x for x,y in pts)<.01 or max(x for x,y in pts)>.99:continue
   if max(x for x,y in pts)-min(x for x,y in pts)<.025:continue
   track=[round(v*10000) for pt in pts for v in pt];break
  frames.append(track)
cap.release()
# Smooth detections slightly, never create a face in frames where none was detected.
for i in range(1,len(frames)-1):
 if all(frames[j] is not None for j in (i-1,i,i+1)):
  frames[i]=[round((a+4*b+c)/6) for a,b,c in zip(frames[i-1],frames[i],frames[i+1])]
# Remove isolated false detections (e.g. at end of clip with no face).
for i in range(1,len(frames)-1):
 if frames[i] is not None and frames[i-1] is None and frames[i+1] is None: frames[i]=None
out={'width':w,'height':h,'fps':fps,'frames':frames}
(root/'face-model/runway-track.json').write_text(json.dumps(out,separators=(',',':')))
print({k:v for k,v in out.items() if k!='frames'},'frames',len(frames),'detected',sum(x is not None for x in frames),'indices',[i for i,x in enumerate(frames) if x is not None])
