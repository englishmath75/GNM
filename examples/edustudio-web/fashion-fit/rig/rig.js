/* EduStudio Fashion Fit: local GNM animation and approximate portrait projection.
   No photos leave the device. The garments are illustrative vertex colors, not cloth physics. */
(()=>{'use strict';
const $=id=>document.getElementById(id),canvas=$('stage'),ctx=canvas.getContext('2d',{alpha:true}),W=canvas.width,H=canvas.height,
deg=Math.PI/180,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
const colors={blazer:{top:[37,47,63],bottom:[53,54,58]},knit:{top:[217,209,188],bottom:[44,46,49]},overshirt:{top:[167,147,122],bottom:[42,43,46]}};
let solver,vertices,normals,projected,shade,colorArray,material,rotWork,tris,baseMin,baseMax,baseWidth,ready=false,photoPixels=null,photoVersion=0,
product='blazer',motion='walk',playing=false,clock=0,previous=0,raf=0,lastFrame=0,viewYaw=-.22,viewPitch=.015,zoom=1,groundY=0,recording=null,recordTimer=0,videoURL=null;
const img=ctx.createImageData(W,H),pixels=img.data,depth=new Float32Array(W*H);
function direct(name,a){let j=solver.jointMap[name];if(j==null)return;for(let k=0;k<3;k++)rotWork[j*3+k]=a[k]*deg;}
function world(name,a,add=false){let j=solver.jointMap[name];if(j==null)return;const B=solver.boneOrientations,o=j*9,p=j*3;for(let k=0;k<3;k++)rotWork[p+k]=(add?rotWork[p+k]:0)+(B[o+k]*a[0]+B[o+3+k]*a[1]+B[o+6+k]*a[2])*deg;}
function pose(t){
 rotWork.fill(0);direct('left_shoulder',[-4,0,0]);direct('right_shoulder',[-4,0,0]);direct('left_arm',[37,0,0]);direct('right_arm',[37,0,0]);
 if(motion==='walk'){let s=Math.sin(t*2*Math.PI/1.6),c=Math.cos(t*2*Math.PI/1.6);world('left_leg',[-24*s,0,0]);world('right_leg',[24*s,0,0]);world('left_knee',[8+40*Math.max(0,-c),0,0]);world('right_knee',[8+40*Math.max(0,c),0,0]);world('left_arm',[19*s,0,0],true);world('right_arm',[-19*s,0,0],true);world('left_elbow',[8,0,0]);world('right_elbow',[8,0,0]);world('spine_1',[1,5*s,1.4*s]);}
 else if(motion==='sit'){let p=t%8,q=p<2?smooth(p/2):p<5.7?1:p<7.7?1-smooth((p-5.7)/2):0;world('left_leg',[-76*q,0,0]);world('right_leg',[-76*q,0,0]);world('left_knee',[94*q,0,0]);world('right_knee',[94*q,0,0]);world('spine_1',[9*q,0,0]);world('spine_2',[5*q,0,0]);world('left_arm',[-27*q,0,0],true);world('right_arm',[-27*q,0,0],true);}
 else {world('spine_1',[0,3*Math.sin(t),0]);}
 vertices=solver.evaluate(null,null,rotWork,null);normals=solver.computeNormals();render();
}
function getMaterial(){
 const v=solver.templateVertices;let min=Infinity,max=-Infinity,mx=0;for(let i=0;i<v.length;i+=3){min=Math.min(min,v[i+1]);max=Math.max(max,v[i+1]);mx=Math.max(mx,Math.abs(v[i]));}baseMin=min;baseMax=max;baseWidth=mx*2;
 material=new Float32Array(solver.numVertices*4);const yRange=max-min,sh=solver.jointMap.left_shoulder,wr=solver.jointMap.left_wrist;
 const shoulder=clamp(sh!=null?(solver.templateJoints[sh*3+1]-min)/yRange+.015:.82,.80,.86),wrist=wr!=null?Math.abs(solver.templateJoints[wr*3]):mx*.87;
 for(let i=0;i<solver.numVertices;i++){let p=i*3,x=Math.abs(v[p]),y=(v[p+1]-min)/yRange,collar=shoulder-.025+.045*clamp(x/.16,0,1);let top=(1-smooth(clamp((x-(wrist-.026))/.032,0,1)))*(1-smooth(clamp((y-collar)/.014,0,1)))*smooth(clamp((y-.495)/.025,0,1));let feet=1-smooth(clamp((y-.046)/.021,0,1));let pants=(1-smooth(clamp((y-.52)/.028,0,1)))*(1-feet);material.set([top,pants,feet,0],i*4);}
}
function recolor(){
 const v=solver.templateVertices,range=baseMax-baseMin,hcut=baseMin+range*.858;
 let maxX=0,minZ=Infinity,maxZ=-Infinity;
 for(let i=0;i<v.length;i+=3)if(v[i+1]>hcut){maxX=Math.max(maxX,Math.abs(v[i]));minZ=Math.min(minZ,v[i+2]);maxZ=Math.max(maxZ,v[i+2]);}
 const c=colors[product];
 for(let i=0;i<solver.numVertices;i++){let j=i*4,p=i*3,t=material[j],pan=material[j+1],feet=material[j+2],y=(v[p+1]-baseMin)/range,x=Math.abs(v[p]),z=v[p+2];
 let shirt=product==='blazer'?t*smooth(clamp((.072-x)/.018,0,1))*smooth(clamp((y-.57)/.045,0,1))*smooth(clamp((z-.025)/.04,0,1)):0;
 let u=.5+v[p]/(2*Math.max(maxX,.001)),vv=1-(v[p+1]-hcut)/(baseMax-hcut),ellipse=((u-.5)/.49)**2+((vv-.52)/.53)**2;
 let blend=photoPixels&&v[p+1]>=hcut?smooth(clamp((z-(minZ+maxZ)*.5)/Math.max(.001,(maxZ-minZ)*.27),0,1))*smooth(clamp((1.1-ellipse)/.25,0,1)):0;
 const px=clamp(Math.round(u*127),0,127),py=clamp(Math.round(vv*159),0,159),pidx=(py*128+px)*4;
 for(let k=0;k<3;k++){let val=mix([209,182,157][k],c.top[k],t);val=mix(val,[230,222,207][k],shirt);val=mix(val,c.bottom[k],pan);val=mix(val,[42,42,43][k],feet);if(blend>0)val=mix(val,photoPixels[pidx+k],blend);colorArray[p+k]=Number.isFinite(val)?val:150}
 }
}
function loadPhoto(data){const epoch=++photoVersion;photoPixels=null;const im=new Image();im.onload=()=>{if(epoch!==photoVersion)return;let c=document.createElement('canvas');c.width=128;c.height=160;let q=c.getContext('2d'),w=im.width,h=im.height,sw=Math.min(w,h*.8),sh=sw/.8;q.drawImage(im,(w-sw)/2,(h-sh)/2,sw,sh,0,0,128,160);photoPixels=q.getImageData(0,0,128,160).data;recolor();pose(clock);$('status').textContent='얼굴 투영 완료 · GNM '+solver.numVertices.toLocaleString('ko-KR')+'개 정점';play(true);};im.onerror=()=>{$('status').textContent='사진을 읽을 수 없습니다.'};im.src=data}
function render(){
 if(!ready||!W||!H)return;pixels.fill(0);depth.fill(-Infinity);if(!vertices)return;
 const yaw=viewYaw+(motion==='turn'?clock*.68:0),ca=Math.cos(yaw),sa=Math.sin(yaw),cp=Math.cos(viewPitch),sp=Math.sin(viewPitch);
 let minY=Infinity;for(let i=1;i<vertices.length;i+=3)minY=Math.min(minY,vertices[i]);const height=baseMax-baseMin;
 const scale=Math.min(H*.76/(height*1.08),W*.92/(baseWidth*1.02))*zoom;groundY=H*.83;
 const centerY=(groundY-H*.47)/scale;
 for(let i=0;i<solver.numVertices;i++){
  const p=i*3,x=vertices[p],y=vertices[p+1]-minY-centerY,z=vertices[p+2],xx=x*ca+z*sa,zz=-x*sa+z*ca,yy=y*cp-zz*sp,z2=y*sp+zz*cp;
  projected[p]=W*.5+xx*scale;projected[p+1]=H*.47-yy*scale;projected[p+2]=z2;
  const nx=normals[p]*ca+normals[p+2]*sa,nz=-normals[p]*sa+normals[p+2]*ca,ny=normals[p+1]*cp-nz*sp,nzz=normals[p+1]*sp+nz*cp;
  const key=Math.max(0,nx*(-.54)+ny*.63+nzz*.56),fill=Math.max(0,nx*.85+ny*.12+nzz*.45),rim=Math.max(0,nx*.16+ny*.22-nzz*.96);
  const cloth=Math.min(1,material[i*4]+material[i*4+1]),spec=Math.pow(Math.max(0,nx*(-.25)+ny*.4+nzz*.87),24)*(1-.72*cloth);
  shade[i]=.39+.63*key+.25*fill+.24*rim+.18*spec;if(!Number.isFinite(shade[i]))shade[i]=.85;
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
 ctx.save();ctx.globalCompositeOperation='destination-over';
 ctx.fillStyle='rgba(40,42,40,.17)';ctx.beginPath();ctx.ellipse(W*.5,groundY+4,W*.24,H*.025,0,0,Math.PI*2);ctx.fill();
 if(motion==='sit'){const yy=groundY-H*.245;ctx.fillStyle='#817970';ctx.fillRect(W*.30,yy,W*.40,H*.035);ctx.fillRect(W*.33,yy+H*.03,8,H*.215);ctx.fillRect(W*.65,yy+H*.03,8,H*.215);}
 const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#e7e4dc');g.addColorStop(.72,'#d5d0c4');g.addColorStop(1,'#b9b4a7');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.restore();
}
function tick(now){if(!playing||!ready){raf=0;previous=0;return}if(!previous)previous=now;clock+=Math.min((now-previous)/1000,.15);previous=now;if(now-lastFrame>65){lastFrame=now;pose(clock)}raf=requestAnimationFrame(tick)}
function play(on){playing=on;$('play').textContent=on?'일시정지':'재생';if(on&&!raf){previous=0;raf=requestAnimationFrame(tick)}}
function stopVideo(){clearTimeout(recordTimer);if(recording&&recording.state==='recording')recording.stop();recording=null;if(videoURL){URL.revokeObjectURL(videoURL);videoURL=null}$('video').removeAttribute('src');$('video').hidden=true;canvas.hidden=false;$('back').hidden=true;$('record').disabled=false}
function clear(){photoVersion++;photoPixels=null;play(false);stopVideo();clock=0;recolor();pose(0);$('status').textContent='사진이 삭제되었습니다.'}
$('play').onclick=()=>play(!playing);$('angle').onclick=()=>{viewYaw+=Math.PI/4;pose(clock)};$('front').onclick=()=>{viewYaw=0;pose(clock)};
$('back').onclick=()=>{$('video').pause();$('video').hidden=true;canvas.hidden=false;$('back').hidden=true};
$('record').onclick=()=>{if(!photoPixels||!ready||recording)return;if(!window.MediaRecorder||!canvas.captureStream){$('status').textContent='이 브라우저는 3D 영상 녹화를 지원하지 않습니다.';return}
 try{stopVideo();const st=canvas.captureStream(15),mime=['video/webm;codecs=vp8','video/webm','video/mp4'].find(s=>MediaRecorder.isTypeSupported(s));const rec=new MediaRecorder(st,mime?{mimeType:mime,videoBitsPerSecond:1100000}:undefined);let chunks=[];recording=rec;rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};rec.onstop=()=>{st.getTracks().forEach(t=>t.stop());if(recording!==rec)return;recording=null;play(false);videoURL=URL.createObjectURL(new Blob(chunks,{type:rec.mimeType}));$('video').src=videoURL;$('video').hidden=false;canvas.hidden=true;$('back').hidden=false;$('record').disabled=false;$('status').textContent='8초 3D 녹화 영상 · 실사 영상 아님';};clock=0;pose(0);play(true);rec.start();$('record').disabled=true;$('status').textContent='8초 3D 모션을 영상으로 녹화 중입니다.';recordTimer=setTimeout(()=>{if(rec.state==='recording')rec.stop()},8000)}catch{$('status').textContent='영상 녹화를 시작할 수 없습니다.'}};
window.addEventListener('message',e=>{if(e.source!==parent||!ready||!e.data||typeof e.data!=='object')return;const m=e.data;if(m.type==='start'&&colors[m.product]&&['walk','sit','turn'].includes(m.motion)&&typeof m.photo==='string'&&m.photo.length<3000000&&/^data:image\/jpeg;base64,/.test(m.photo)){stopVideo();product=m.product;motion=m.motion;clock=0;loadPhoto(m.photo)}else if(m.type==='product'&&colors[m.product]){stopVideo();product=m.product;recolor();pose(clock);play(true)}else if(m.type==='motion'&&['walk','sit','turn'].includes(m.motion)){stopVideo();motion=m.motion;clock=0;pose(clock);play(true)}else if(m.type==='clear')clear();else if(m.type==='pause'){play(false);if(recording)stopVideo()}});
function fail(msg){$('status').textContent=msg;parent.postMessage({type:'error',message:msg},'*')}
function init(){try{solver=new window.GNMBodySolver(window.GNM_BODY_DATA);if(solver.numVertices<1000)throw Error('공식 GNM 메쉬를 읽을 수 없습니다.');tris=solver.visibleTriangles;projected=new Float32Array(solver.numVertices*3);shade=new Float32Array(solver.numVertices);colorArray=new Float32Array(solver.numVertices*3);rotWork=new Float32Array(solver.numControlJoints*3);getMaterial();recolor();ready=true;pose(0);$('status').textContent='실시간 3D · GNM '+solver.numVertices.toLocaleString('ko-KR')+'개 정점';document.querySelectorAll('button').forEach(b=>b.disabled=false);document.documentElement.dataset.gnm='ready';parent.postMessage({type:'ready'},'*')}catch(e){fail(e.message)}}
const s=document.createElement('script');s.src='https://google.github.io/GNM/body/assets/model/gnm_body_data.js?v=4.0';s.referrerPolicy='no-referrer';let timer=setTimeout(()=>fail('GNM 서버 응답 시간 초과'),60000);s.onload=()=>{clearTimeout(timer);init()};s.onerror=()=>{clearTimeout(timer);fail('GNM 데이터 다운로드 실패')};document.head.appendChild(s);
})();
