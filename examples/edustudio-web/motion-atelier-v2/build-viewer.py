from pathlib import Path
import hashlib, base64
p=Path(__file__).resolve().parent
def read(n): return (p/n).read_text()
def h(s): return "'sha256-"+base64.b64encode(hashlib.sha256(s.encode()).digest()).decode()+"'"
solver=read('gnm-body-solver.js'); viewer=read('viewer.js');style=read('viewer.css')
text=read('viewer.template.html').replace('__SCRIPT_HASHES__',h(solver)+' '+h(viewer)).replace('__STYLE_HASH__',h(style)).replace('__CSS__',style).replace('__SOLVER__',solver).replace('__VIEWER__',viewer)
(p/'viewer.html').write_text(text)
