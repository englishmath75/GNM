"""Compute face landmarks for catalog assets only, using official MediaPipe model."""
from pathlib import Path
import cv2,json,mediapipe as mp
from mediapipe.tasks.python import vision,BaseOptions
root=Path(__file__).resolve().parent.parent;output={}
opts=vision.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path=str(root/'face-model/face_landmarker.task')),running_mode=vision.RunningMode.IMAGE,num_faces=1,min_face_detection_confidence=.25,min_face_presence_confidence=.25)
with vision.FaceLandmarker.create_from_options(opts) as model:
 for path in (root/'assets').glob('look-*.webp'):
  src=cv2.imread(str(path));h,w=src.shape[:2]
  for l,t,r,b in [(int(.25*w),0,int(.75*w),int(.4*h)),(int(.12*w),0,int(.88*w),int(.6*h)),(0,0,w,h)]:
   crop=src[t:b,l:r];sc=cv2.resize(crop,(640,round(640*crop.shape[0]/crop.shape[1])))
   detection=model.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=cv2.cvtColor(sc,cv2.COLOR_BGR2RGB)))
   if detection.face_landmarks:
    pts=[[(l+p.x*(r-l))/w,(t+p.y*(b-t))/h] for p in detection.face_landmarks[0][:468]]
    if all(0<x<1 and 0<y<1 for x,y in pts):
     output['assets/'+path.name]=[[round(x,5),round(y,5)] for x,y in pts];print(path.name,'found');break
  else:print(path.name,'no face')
(root/'face-model/look-tracks.json').write_text(json.dumps(output,separators=(',',':')))
