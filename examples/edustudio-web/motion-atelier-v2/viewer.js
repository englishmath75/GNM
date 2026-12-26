/* Motion Atelier: original renderer + animation and illustrative surface-color materials.
   Actual GNM geometry and pose solver: Google GNM Body (Apache-2.0). No camera, WebGL or paid API. */
(function(){
'use strict';
const $=id=>document.getElementById(id),canvas=$('stage'),ctx=canvas.getContext('2d',{alpha:true}),source='https://google.github.io/GNM/body/assets/model/gnm_body_data.js?v=4.0';
const deg=Math.PI/180,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
const colors={forest:{label:'포레스트',top:[71,139,105],bottom:[36,68,57]},sand:{label:'샌드',top:[191,157,117],bottom:[104,81,65]},rose:{label:'로즈',top:[165,92,115],bottom:[92,50,69]},blue:{label:'코발트',top:[76,126,187],bottom:[42,64,105]},onyx:{label:'오닉스',top:[74,82,87],bottom:[38,42,48]}};
let solver,vertices,normals,projected,shade,colorArray,material,rotA,rotB,rotWork,clips={},ready=false,W=0,H=0,img,pixels,depth,viewYaw=-.22,viewPitch=.013,zoom=1,color='forest',motion='flow',pos=.27,playing=false,autorotate=false,rate=1,raf=0,renderFrame=0,drag=null,lastTime=0,lastRender=0,tris,baseMin=0,baseMax=1.8,baseWidth=1.6,groundY=0;
const desc={flow:['스탠딩 플로우','양팔과 상체를 연결하는 움직임의 실루엣을 관찰합니다.','flow'],balance:['밸런스 플로우','한쪽 다리를 들어 올리는 균형 동작을 여러 방향에서 살펴봅니다.','flow'],lunge:['스텝 플로우','다리를 앞뒤로 옮기는 스텝 동작의 실루엣을 살펴봅니다.','align']};
const duration={flow:8,balance:8,lunge:8};
const time=t=>'0:'+String(Math.floor(t)).padStart(2,'0');
function postSize(){try{parent.postMessage({type:'edustudio-gnm-size',height:Math.ceil(document.getElementById('viewer').getBoundingClientRect().height)},'*')}catch{}}
function setupSize(){
 const r=canvas.getBoundingClientRect();if(r.width<1||r.height<1)return;
 const ratio=Math.min(1.7,window.devicePixelRatio||1,900/Math.max(r.width,r.height));
 const nw=Math.max(1,Math.round(r.width*ratio)),nh=Math.max(1,Math.round(r.height*ratio));
 if(nw!==W||nh!==H){W=canvas.width=nw;H=canvas.height=nh;img=ctx.createImageData(W,H);pixels=img.data;depth=new Float32Array(W*H);schedule()}
 postSize();
}
const sizeObserver=new ResizeObserver(setupSize);sizeObserver.observe(document.getElementById('viewer'));sizeObserver.observe(canvas);
function direct(target,name,a){const j=solver.jointMap[name];if(j==null)return;for(let k=0;k<3;k++)target[j*3+k]=a[k]*deg;}
function world(target,name,a){const j=solver.jointMap[name];if(j==null)return;const B=solver.boneOrientations,o=j*9,p=j*3;for(let k=0;k<3;k++)target[p+k]=(B[o+k]*a[0]+B[o+3+k]*a[1]+B[o+6+k]*a[2])*deg;}
function makePose(fn){const r=new Float32Array(solver.numControlJoints*3);fn((n,a)=>direct(r,n,a),(n,a)=>world(r,n,a));return r;}
function buildClips(){
 const arms=(d,a)=>{d('left_shoulder',[-5,0,0]);d('right_shoulder',[-5,0,0]);d('left_arm',[a,0,0]);d('right_arm',[a,0,0])};
 const sign=(name)=>{let j=solver.jointMap[name];return j==null?1:Math.sign(solver.templateJoints[j*3])||1};
 const neutral=makePose((d,w)=>arms(d,14));
 const open=makePose((d,w)=>arms(d,-40));
 const high=makePose((d,w)=>{arms(d,-99);w('spine_2',[0,0,-3]);w('neck',[0,0,3]);});
 const side=makePose((d,w)=>{arms(d,-53);w('spine_1',[0,0,8]);w('spine_2',[0,0,8]);w('neck',[0,0,-8]);d('left_arm',[-95,0,0]);d('right_arm',[-4,0,0]);});
 const lift=makePose((d,w)=>{arms(d,-39);w('left_leg',[-42,0,sign('left_leg')*11]);w('left_knee',[66,0,0]);w('right_leg',[-4,0,0]);w('right_knee',[8,0,0]);w('spine_1',[-5,0,0]);});
 const liftHigh=makePose((d,w)=>{arms(d,-70);w('left_leg',[-68,0,sign('left_leg')*13]);w('left_knee',[86,0,0]);w('right_leg',[-5,0,0]);w('right_knee',[9,0,0]);w('spine_1',[-5,0,0]);});
 const step=makePose((d,w)=>{arms(d,-18);w('left_leg',[-28,0,sign('left_leg')*4]);w('left_knee',[36,0,0]);w('right_leg',[20,0,-sign('right_leg')*3]);w('right_knee',[39,0,0]);w('spine_1',[-3,0,0]);});
 const deep=makePose((d,w)=>{arms(d,-27);w('left_leg',[-48,0,sign('left_leg')*5]);w('left_knee',[66,0,0]);w('right_leg',[30,0,-sign('right_leg')*4]);w('right_knee',[59,0,0]);w('spine_1',[-6,0,0]);w('spine_2',[-4,0,0]);});
 clips={flow:[neutral,open,high,side,neutral],balance:[neutral,open,lift,liftHigh,lift,neutral],lunge:[neutral,step,deep,step,neutral]};
}
function setPose(t){
 if(!ready)return;const arr=clips[motion],q=clamp(t,0,1)*(arr.length-1),idx=Math.min(arr.length-2,Math.floor(q)),s=smooth(q-idx);
 rotA=arr[idx];rotB=arr[idx+1];for(let k=0;k<rotWork.length;k++)rotWork[k]=mix(rotA[k],rotB[k],s);
 vertices=solver.evaluate(null,null,rotWork,null);normals=solver.computeNormals();schedule();
}
function applyTimeline(){const v=Math.round(pos*100);$('timeline').value=v;$('current').textContent=time(pos*duration[motion]);$('duration').textContent=time(duration[motion]);}
function selectMotion(key){if(!ready)return;motion=key;pos=key==='flow'?.27:key==='balance'?.53:.49;document.querySelectorAll('[data-motion]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.motion===key)));$('motion-desc').textContent=desc[key][1];$('stage-label').textContent=desc[key][0];applyTimeline();setPose(pos);lastTime=0}
function getMaterial(){
 const v=solver.templateVertices;let min=Infinity,max=-Infinity,mx=0;for(let j=0;j<v.length;j+=3){min=Math.min(min,v[j+1]);max=Math.max(max,v[j+1]);mx=Math.max(mx,Math.abs(v[j]));}baseMin=min;baseMax=max;baseWidth=mx*2;
 material=new Float32Array(solver.numVertices*4);
 const sh=solver.jointMap.left_shoulder,ank=solver.jointMap.left_ankle,el=solver.jointMap.left_elbow,wr=solver.jointMap.left_wrist;
 // Material boundaries use rest-pose height and width; colors follow the skinned mesh, not screen position.
 const yRange=max-min,shoulderY=sh!=null?(solver.templateJoints[sh*3+1]-min)/yRange:.82;
 const armEdge=el!=null?Math.abs(solver.templateJoints[el*3]):mx*.62;
 const wristEdge=wr!=null?Math.abs(solver.templateJoints[wr*3]):mx*.87;
 for(let i=0;i<solver.numVertices;i++){
   let p=i*3,x=Math.abs(v[p]),y=(v[p+1]-min)/yRange,z=v[p+2];
   const shoulder=Math.min(.86,Math.max(.80,shoulderY+.015));
   const collar=shoulder-.025+.045*clamp(x/.16,0,1);
   const arm=1-smooth(clamp((x-(wristEdge-.026))/.032,0,1));
   const torso=1-smooth(clamp((y-collar)/.014,0,1));
   const topLower=smooth(clamp((y-.495)/.025,0,1));
   const top=Math.max(0,torso*arm*topLower);
   const feet=1-smooth(clamp((y-.046)/.021,0,1));
   const pants=(1-smooth(clamp((y-.52)/.028,0,1)))*(1-feet);
   const seam=Math.max(1-smooth(clamp(Math.abs(y-.525)/.009,0,1)),1-smooth(clamp(Math.abs(y-collar+.005)/.004,0,1))*.38);
   const p4=i*4;material[p4]=top;material[p4+1]=pants;material[p4+2]=feet;material[p4+3]=seam;
 }
}
function applyColor(key){color=key;const message=$('selection-msg');if(message)message.hidden=true;const c=colors[key];$('color-name').textContent=c.label;document.querySelectorAll('[data-color]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.color===key)));
 if(!ready)return;
 for(let i=0;i<solver.numVertices;i++){
  const j=i*4,t=material[j],p=material[j+1],f=material[j+2],seam=material[j+3],k=i*3;
  for(let k0=0;k0<3;k0++){const skin=[215,201,178][k0],sneaker=[201,211,196][k0];let v=mix(skin,c.top[k0],t);v=mix(v,c.bottom[k0],p);v=mix(v,sneaker,f);colorArray[k+k0]=v*(1-.19*seam*Math.max(t,p));}
 }
 schedule();
}
function schedule(){if(!ready||renderFrame)return;renderFrame=requestAnimationFrame(()=>{renderFrame=0;render()})}
function render(){
 if(!ready||!W||!H)return;pixels.fill(0);depth.fill(-Infinity);if(!vertices)return;
 const ca=Math.cos(viewYaw),sa=Math.sin(viewYaw),cp=Math.cos(viewPitch),sp=Math.sin(viewPitch);
 let minY=Infinity;for(let i=1;i<vertices.length;i+=3)minY=Math.min(minY,vertices[i]);const height=baseMax-baseMin;
 const scale=Math.min(H*.70/(height*1.08),W*.83/(baseWidth*1.02))*zoom;groundY=H*.83;
 const centerY=(groundY-H*.47)/scale;
 for(let i=0;i<solver.numVertices;i++){
  const p=i*3,x=vertices[p],y=vertices[p+1]-minY-centerY,z=vertices[p+2],xx=x*ca+z*sa,zz=-x*sa+z*ca,yy=y*cp-zz*sp,z2=y*sp+zz*cp;
  projected[p]=W*.5+xx*scale;projected[p+1]=H*.47-yy*scale;projected[p+2]=z2;
  const nx=normals[p]*ca+normals[p+2]*sa,nz=-normals[p]*sa+normals[p+2]*ca,ny=normals[p+1]*cp-nz*sp,nzz=normals[p+1]*sp+nz*cp;
  const key=Math.max(0,nx*(-.54)+ny*.63+nzz*.56),fill=Math.max(0,nx*.85+ny*.12+nzz*.45),rim=Math.max(0,nx*.16+ny*.22-nzz*.96);
  const cloth=Math.min(1,material[i*4]+material[i*4+1]),spec=Math.pow(Math.max(0,nx*(-.25)+ny*.4+nzz*.87),24)*(1-.72*cloth);
  shade[i]=.39+.63*key+.25*fill+.24*rim+.18*spec;
 }
 for(let i=0;i<tris.length;i+=3){
 const ia=tris[i],ib=tris[i+1],ic=tris[i+2],a=ia*3,b=ib*3,c=ic*3;
 const ax=projected[a],ay=projected[a+1],az=projected[a+2],bx=projected[b],by=projected[b+1],bz=projected[b+2],cx=projected[c],cy=projected[c+1],cz=projected[c+2];
 const den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(den)<1e-5)continue;
 const loX=Math.max(0,Math.floor(Math.min(ax,bx,cx))),hiX=Math.min(W-1,Math.ceil(Math.max(ax,bx,cx))),loY=Math.max(0,Math.floor(Math.min(ay,by,cy))),hiY=Math.min(H-1,Math.ceil(Math.max(ay,by,cy)));
 for(let y=loY;y<=hiY;y++)for(let x=loX;x<=hiX;x++){
 const w1=((by-cy)*(x+.5-cx)+(cx-bx)*(y+.5-cy))/den,w2=((cy-ay)*(x+.5-cx)+(ax-cx)*(y+.5-cy))/den,w3=1-w1-w2;if(w1<0||w2<0||w3<0)continue;
 const z=w1*az+w2*bz+w3*cz,j=y*W+x;if(z<=depth[j])continue;depth[j]=z;
 const light=w1*shade[ia]+w2*shade[ib]+w3*shade[ic],p=j*4;
 pixels[p]=clamp((w1*colorArray[a]+w2*colorArray[b]+w3*colorArray[c])*light,0,255);
 pixels[p+1]=clamp((w1*colorArray[a+1]+w2*colorArray[b+1]+w3*colorArray[c+1])*light,0,255);
 pixels[p+2]=clamp((w1*colorArray[a+2]+w2*colorArray[b+2]+w3*colorArray[c+2])*light,0,255);pixels[p+3]=255;
 }}
 ctx.putImageData(img,0,0);
 // Soft contact shadow placed beneath the actual model, independent of the page background.
 ctx.save();ctx.globalCompositeOperation='destination-over';ctx.translate(W*.5,groundY+H*.009);ctx.scale(1,.19);let g=ctx.createRadialGradient(0,0,1,0,0,W*.30);g.addColorStop(0,'rgba(1,10,6,.67)');g.addColorStop(.47,'rgba(2,13,8,.29)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,W*.30,0,Math.PI*2);ctx.fill();ctx.restore();
}
function tick(now){
 if(!ready)return;if(document.hidden){lastTime=0;raf=requestAnimationFrame(tick);return}
 if(!lastTime)lastTime=now;const dt=Math.min(120,now-lastTime);lastTime=now;
 if(!lastRender)lastRender=now-65;if(now-lastRender>65){const elapsed=Math.min(120,now-lastRender);lastRender=now;if(playing){pos=(pos+elapsed*rate/(duration[motion]*1000))%1;applyTimeline();setPose(pos);}if(autorotate){viewYaw+=elapsed*.00048;schedule()}}
 if(playing||autorotate){raf=requestAnimationFrame(tick)}else{raf=0;lastTime=0}
}
function startLoop(){if(!raf){lastTime=0;lastRender=0;raf=requestAnimationFrame(tick)}}
function stopPlay(){playing=false;$('play').textContent='▶';$('play').setAttribute('aria-label','동작 재생');}
function togglePlay(){if(playing){stopPlay()}else{playing=true;$('play').textContent='Ⅱ';$('play').setAttribute('aria-label','재생 일시정지');startLoop()}}
function updateCamera(){document.querySelector('#front').setAttribute('aria-pressed',String(Math.abs(viewYaw)<.05));$('auto').setAttribute('aria-pressed',String(autorotate));schedule();}
function rotate(a){autorotate=false;viewYaw+=a;updateCamera();}
$('left').onclick=()=>rotate(-Math.PI/4);$('right').onclick=()=>rotate(Math.PI/4);$('front').onclick=()=>{autorotate=false;viewYaw=0;viewPitch=0;updateCamera()};$('auto').onclick=()=>{autorotate=!autorotate;updateCamera();if(autorotate)startLoop()};
$('play').onclick=togglePlay;$('speed').onclick=()=>{rate=rate===1?.5:1;$('speed').textContent=rate+'×';};
$('timeline').oninput=()=>{stopPlay();pos=+$('timeline').value/100;applyTimeline();setPose(pos)};
function setZoom(v){zoom=v;$('zoom').value=String(v);$('zoom-button').textContent=v>1.05?'−':'+';$('zoom-button').setAttribute('aria-label',v>1.05?'모델 축소':'모델 확대');$('zoom-button').setAttribute('aria-pressed',String(v>1.05));schedule()}
$('zoom').oninput=()=>setZoom(+$('zoom').value);$('zoom-button').onclick=()=>setZoom(zoom>1.05?1:1.2);
window.addEventListener('message',event=>{if(event.source===parent&&event.data&&event.data.type==='edustudio-gnm-clear'){$('selection-msg').hidden=true;postSize()}});
document.querySelectorAll('[data-motion]').forEach(b=>b.onclick=()=>selectMotion(b.dataset.motion));document.querySelectorAll('[data-color]').forEach(b=>b.onclick=()=>applyColor(b.dataset.color));
$('class-cta').onclick=()=>{parent.postMessage({type:'edustudio-gnm-class',classType:desc[motion][2]},'*')};
$('color-cta').onclick=()=>{parent.postMessage({type:'edustudio-gnm-color',color},'*');const msg=$('selection-msg');msg.hidden=false;msg.textContent=colors[color].label+' 컬러를 가상 상품에 담았습니다. 아래에서 확인하세요.';postSize()};
canvas.addEventListener('pointerdown',e=>{if(!ready)return;autorotate=false;drag={x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId);updateCamera()});
canvas.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;viewYaw+=(e.clientX-drag.x)*.012;viewPitch=clamp(viewPitch+(e.clientY-drag.y)*.004,-.33,.33);drag.x=e.clientX;drag.y=e.clientY;updateCamera()});for(const n of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(n,()=>drag=null);
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopPlay();autorotate=false;updateCamera()}});
function fail(msg){ready=false;$('live').dataset.ready='false';$('live').textContent='연결 실패';const loading=$('loading');loading.hidden=false;loading.replaceChildren();const h=document.createElement('strong');h.textContent='연결을 다시 시도해 주세요';const p=document.createElement('p');p.textContent=msg;const b=document.createElement('button');b.type='button';b.textContent='다시 연결';b.onclick=()=>location.reload();loading.append(h,p,b);$('status').textContent='GNM 연결 실패 · 네트워크 상태를 확인해 주세요.';$('status').dataset.error='true';postSize()}
function init(){try{if(!window.GNM_BODY_DATA||!window.GNMBodySolver)throw Error('공식 GNM 모델 파일을 확인할 수 없습니다.');solver=new window.GNMBodySolver(window.GNM_BODY_DATA);if(solver.numVertices<1000)throw Error('GNM 데이터가 올바르지 않습니다.');tris=solver.visibleTriangles;projected=new Float32Array(solver.numVertices*3);shade=new Float32Array(solver.numVertices);colorArray=new Float32Array(solver.numVertices*3);rotWork=new Float32Array(solver.numControlJoints*3);getMaterial();buildClips();ready=true;setupSize();applyColor(color);selectMotion('balance');$('loading').hidden=true;$('live').dataset.ready='true';$('live').textContent='LIVE 3D';$('status').textContent='실시간 3D · GNM '+solver.numVertices.toLocaleString('ko-KR')+'개 정점';$('status').dataset.error='false';document.querySelectorAll('button,input').forEach(b=>b.disabled=false);document.documentElement.dataset.gnm='ready';postSize();}catch(e){fail(e.message)}}
const script=document.createElement('script');let done=false;const timer=setTimeout(()=>{if(!done){done=true;script.remove();fail('Google 공식 데이터의 다운로드 시간이 초과되었습니다.')}},60000);script.src=source;script.referrerPolicy='no-referrer';script.onload=()=>{if(done)return;done=true;clearTimeout(timer);init()};script.onerror=()=>{if(done)return;done=true;clearTimeout(timer);fail('Google 공식 모델 데이터를 다운로드하지 못했습니다.')};document.head.appendChild(script);postSize();
})();
