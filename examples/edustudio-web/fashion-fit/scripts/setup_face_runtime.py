"""Download released public model/runtime libraries, verify file integrity, no credentials."""
from pathlib import Path
import hashlib, urllib.request, tarfile, io
root=Path(__file__).resolve().parent.parent/'face-model'
packages=[
('@tensorflow/tfjs','4.22.0','package/dist/tf.min.js','tfjs/tf.min.js','300dfae273d20b4046f46a06d735688f03675a807561e9bcb5f664eb2f3d2831'),
('@tensorflow-models/face-detection','1.0.3','package/dist/face-detection.min.js','tfjs/face-detection.min.js','fd4d7802308ce764cfb9c5702885fff681537fe6b3f478de7babf12834d6d49f'),
('@tensorflow-models/face-landmarks-detection','1.0.6','package/dist/face-landmarks-detection.min.js','tfjs/face-landmarks-detection.min.js','4b203ef4ff3a71db3486134184211ced51d944c3e4059358eff54c79fbf6e5e9')]
models=[
('https://tfhub.dev/mediapipe/tfjs-model/face_detection/short/1/model.json?tfjs-format=file','tfjs/det/model.json','c131145fade749f714d39811f282e973760a69cb9e1a9c22f91e132bd8dcd396'),
('https://tfhub.dev/mediapipe/tfjs-model/face_detection/short/1/group1-shard1of1.bin?tfjs-format=file','tfjs/det/group1-shard1of1.bin','e9b69ee1c1f8cd33c58120bcd75bf8c56bfba20c880f447e9d293ec102059d4b'),
('https://tfhub.dev/mediapipe/tfjs-model/face_landmarks_detection/face_mesh/1/model.json?tfjs-format=file','tfjs/mesh/model.json','074a5d7143977d5e08a049c46a743e5b924aad79e7e69c7079bc2e083def62e6'),
('https://tfhub.dev/mediapipe/tfjs-model/face_landmarks_detection/face_mesh/1/group1-shard1of1.bin?tfjs-format=file','tfjs/mesh/group1-shard1of1.bin','3826da640b0a3021161605369ee6af293f75d518040355b960ec71a3390c1c0b'),
('https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task','face_landmarker.task','64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff')]
def fetch(url):
 with urllib.request.urlopen(url,timeout=120) as r:return r.read()
def save(data,dest,digest):
 if hashlib.sha256(data).hexdigest()!=digest:raise ValueError('Integrity check failed: '+dest)
 p=root/dest;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(data);print(dest)
def present(dest,digest):
 p=root/dest;return p.is_file() and hashlib.sha256(p.read_bytes()).hexdigest()==digest
for package,version,member,dest,digest in packages:
 if present(dest,digest):continue
 url=f'https://registry.npmjs.org/{package}/-/{package.split("/")[-1]}-{version}.tgz'
 with tarfile.open(fileobj=io.BytesIO(fetch(url)),mode='r:gz') as t:save(t.extractfile(member).read(),dest,digest)
for url,dest,digest in models:
 if not present(dest,digest):save(fetch(url),dest,digest)
