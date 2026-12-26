/* Owner-only, opt-in paid AI trial. Disabled by default. No portrait or generated media stored in DB. */
import {isOwner, PLATFORM} from './studio.mjs';
const headers={'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
const fail=(message,status=400)=>json({message},status);
const goods={blazer:'navy tailored blazer with a light shirt and charcoal trousers',knit:'ivory crew-neck knit with dark trousers',overshirt:'sand casual overshirt over a light shirt and charcoal trousers'};
const motions={walksit:'Begin at a comfortable distance, walk two natural steps toward a bench, turn slightly, sit down gently, and settle. Keep the head and shoes inside the frame throughout.',walk:'Walk slowly and naturally forward for a few steps on the studio runway, arms relaxed.',sit:'Start standing near a simple bench, turn slightly, sit down naturally and settle, keeping the garment recognizable.',turn:'Turn slowly to show the garment from front and side, then face forward.'};
const MAX_BODY=6000000;
const provider=e=>e.FIT_GEN_PROVIDER==='higgsfield'?'higgsfield':'google';
const ready=e=>e.FIT_GEN_ENABLED==='true'&&!!e.DB&&!!e.ASSETS&&(provider(e)==='higgsfield'?!!e.FIT_HF_KEY_ID&&!!e.FIT_HF_KEY_SECRET:/^[a-z][a-z0-9-]{4,30}$/.test(e.FIT_GOOGLE_PROJECT||'')&&!!e.FIT_GOOGLE_SERVICE_ACCOUNT_JSON);
function b64(a){let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s)}
const url64=a=>b64(a).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
const enc=s=>new TextEncoder().encode(s);
async function readBody(req){if(!req.headers.get('content-type')?.includes('application/json'))throw Error('invalid');const reader=req.body?.getReader();if(!reader)throw Error('invalid');let n=0,chunks=[];try{while(true){const {value,done}=await reader.read();if(done)break;n+=value.length;if(n>MAX_BODY){await reader.cancel();throw Error('too large')}chunks.push(value)}}finally{reader.releaseLock()}let all=new Uint8Array(n),i=0;for(const c of chunks){all.set(c,i);i+=c.length}return JSON.parse(new TextDecoder().decode(all))}
function imageInput(value){if(typeof value!=='string'||value.length>5500000)throw Error('invalid image');let match=/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);if(!match||match[2].length%4!==0)throw Error('invalid image');return {mimeType:'image/'+match[1],data:match[2]}}
function validId(s){return typeof s==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)}
async function token(e){let sa=JSON.parse(e.FIT_GOOGLE_SERVICE_ACCOUNT_JSON);if(typeof sa.client_email!=='string'||!sa.client_email.endsWith('.iam.gserviceaccount.com')||typeof sa.private_key!=='string')throw Error('invalid credential');let pk=Uint8Array.from(atob(sa.private_key.replace(/-----[^-]+-----/g,'').replace(/\s/g,'')),c=>c.charCodeAt(0));const key=await crypto.subtle.importKey('pkcs8',pk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);let now=Math.floor(Date.now()/1000),jwt=url64(enc(JSON.stringify({alg:'RS256',typ:'JWT'})))+'.'+url64(enc(JSON.stringify({iss:sa.client_email,scope:'https://www.googleapis.com/auth/cloud-platform',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+300})));jwt+='.'+url64(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,enc(jwt))));const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:jwt})});if(!r.ok)throw Error('token');let j=await r.json();if(!j.access_token)throw Error('token');return j.access_token}
async function call(e,url,body){const t=await token(e),r=await fetch(url,{method:'POST',headers:{authorization:'Bearer '+t,'content-type':'application/json'},body:JSON.stringify(body)});if(!r.ok)throw Error('provider rejected');return r.json()}
function imageURL(e){return 'https://aiplatform.googleapis.com/v1/projects/'+e.FIT_GOOGLE_PROJECT+'/locations/global/publishers/google/models/gemini-3.1-flash-image:generateContent'}
function videoURL(e){return 'https://us-central1-aiplatform.googleapis.com/v1/projects/'+e.FIT_GOOGLE_PROJECT+'/locations/us-central1/publishers/google/models/veo-3.1-fast-generate-001:'}
async function reserve(e,kind,id){await e.DB.prepare('CREATE TABLE IF NOT EXISTS fit_trial_jobs (kind TEXT PRIMARY KEY, request_id TEXT UNIQUE NOT NULL, status TEXT NOT NULL, operation TEXT, created_at INTEGER NOT NULL)').run();let r=await e.DB.prepare('INSERT OR IGNORE INTO fit_trial_jobs (kind,request_id,status,created_at) VALUES (?, ?, ?, ?)').bind(kind,id,'started',Date.now()).run();return r.meta.changes===1}
async function setStatus(e,kind,status,operation=null){await e.DB.prepare('UPDATE fit_trial_jobs SET status = ?, operation = ? WHERE kind = ?').bind(status,operation,kind).run()}
async function fashionImage(req,e,body){if(body.consent!==true||!Object.hasOwn(goods,body.product)||!validId(body.requestId))return fail('상품 선택 및 사진 사용 동의를 확인하세요.');let photo;try{photo=imageInput(body.photo)}catch{return fail('사진 형식이 올바르지 않습니다.')}
 if(!await reserve(e,'image',body.requestId))return fail('테스트 이미지 한도를 이미 사용했습니다. 운영자에게 문의하세요.',409);
 try{let r=await e.ASSETS.fetch(new Request(new URL('/fashion-fit/assets/'+body.product+'.jpg',req.url)));if(!r.ok)throw Error('asset');const garment={mimeType:'image/jpeg',data:b64(new Uint8Array(await r.arrayBuffer()))};
 const result=await call(e,imageURL(e),{contents:[{role:'user',parts:[{text:'Create a single photorealistic full-body editorial fashion fitting preview of the consenting adult depicted in the first image wearing the exact garment reference in the second image ('+goods[body.product]+'). Preserve recognizable face and hair; infer only a generic adult body, not measured body shape. Keep garment colors, material and design faithful to product reference. Neutral warm architectural studio, natural lighting, standing relaxed, head and shoes visible, no text, no logos. This is an approximate visualization, not body measurement.'},{inlineData:photo},{inlineData:garment}]}],generationConfig:{responseModalities:['TEXT','IMAGE'],imageConfig:{aspectRatio:'9:16',imageSize:'1K'}}});
 let im=result.candidates?.flatMap(x=>x.content?.parts||[]).find(x=>x.inlineData)?.inlineData;
 if(!im||typeof im.data!=='string'||!['image/jpeg','image/png','image/webp'].includes(im.mimeType)||im.data.length>5500000)throw Error('image output');await setStatus(e,'image','done');return json({image:'data:'+im.mimeType+';base64,'+im.data})
 }catch{await setStatus(e,'image','failed');return fail('이미지 제공사 연결을 확인하세요. 중복 생성은 차단되었습니다.',502)}
}
async function startVideo(e,body){if(body.consent!==true||!Object.hasOwn(goods,body.product)||!Object.hasOwn(motions,body.motion)||!validId(body.requestId))return fail('상품, 동작과 영상 생성 동의를 확인하세요.');let im;try{im=imageInput(body.image)}catch{return fail('생성된 착용 이미지가 필요합니다.')}
 let prev=await e.DB.prepare('SELECT status FROM fit_trial_jobs WHERE kind = ?').bind('image').first();if(prev?.status!=='done')return fail('먼저 가상 착용 이미지를 생성하세요.',409);
 if(!await reserve(e,'video',body.requestId))return fail('테스트 영상 한도를 이미 사용했습니다.',409);try{let j=await call(e,videoURL(e)+'predictLongRunning',{instances:[{prompt:motions[body.motion]+' Maintain the same adult identity, clothing, fabric details and photographic studio; continuous full-body shot, stable camera, physically plausible natural movement, no garment replacement, no text, no sound.',image:{bytesBase64Encoded:im.data,mimeType:im.mimeType}}],parameters:{sampleCount:1,durationSeconds:8,resolution:'720p',aspectRatio:'9:16',generateAudio:false,resizeMode:'pad',personGeneration:'allow_adult'}});if(typeof j.name!=='string'||!j.name.startsWith('projects/'+e.FIT_GOOGLE_PROJECT+'/locations/us-central1/')||!j.name.includes('/operations/'))throw Error('invalid operation');await setStatus(e,'video','working',j.name);return json({jobId:body.requestId,status:'working'})}catch{await setStatus(e,'video','failed');return fail('영상 제공사 연결을 확인하세요. 중복 생성은 차단되었습니다.',502)}
}
async function status(e,body){if(!validId(body.jobId))return fail('잘못된 작업 번호입니다.');const row=await e.DB.prepare('SELECT request_id,status,operation FROM fit_trial_jobs WHERE kind = ?').bind('video').first();if(!row||row.request_id!==body.jobId||!row.operation)return fail('영상 작업이 없습니다.',404);try{let j=await call(e,videoURL(e)+'fetchPredictOperation',{operationName:row.operation});if(!j.done)return json({status:'working'});const v=j.response?.videos?.[0],bytes=v?.bytesBase64Encoded||v?.videoBytes;if(j.error||typeof bytes!=='string'||bytes.length>45000000){await setStatus(e,'video','failed',row.operation);return fail('영상 결과를 받지 못했습니다.',502)}await setStatus(e,'video','done',row.operation);return json({status:'done',video:bytes,mime:'video/mp4'})}catch{return fail('영상 상태를 확인할 수 없습니다. 중복 생성하지 마세요.',502)}}
// Higgsfield official server API. References are temporary provider uploads, never stored by this site.
// Source: https://docs.higgsfield.ai/docs/concepts/file-uploads and /docs/models/muse-video-2-0/reference-to-video.
const HF='https://api.higgsfield.ai';
function httpsURL(value){if(typeof value!=='string'||value.length>4096)throw Error('invalid media url');const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password)throw Error('invalid media url');return u.href}
function rawImage(photo){let data=atob(photo.data);let a=Uint8Array.from(data,c=>c.charCodeAt(0));let ok=photo.mimeType==='image/jpeg'?a[0]===255&&a[1]===216&&a[2]===255:photo.mimeType==='image/png'?a[0]===137&&a[1]===80&&a[2]===78&&a[3]===71:photo.mimeType==='image/webp'?String.fromCharCode(...a.subarray(0,4))==='RIFF'&&String.fromCharCode(...a.subarray(8,12))==='WEBP':false;if(!ok||a.byteLength>4000000||a.byteLength<64)throw Error('invalid image');return a}
async function hf(e,path,method='GET',body=null,idempotency=null){if(!path.startsWith('/'))throw Error('invalid path');const h={authorization:'Key '+e.FIT_HF_KEY_ID+':'+e.FIT_HF_KEY_SECRET,accept:'application/json'};if(body){h['content-type']='application/json'}if(idempotency){h['idempotency-key']=idempotency}const r=await fetch(HF+path,{method,headers:h,body:body?JSON.stringify(body):undefined,redirect:'error'});if(!r.ok)throw Error('provider '+r.status);return r.json()}
async function hfUpload(e,photo){const bytes=rawImage(photo);const s=await hf(e,'/files/generate-upload-url','POST',{content_type:photo.mimeType});const upload=httpsURL(s.upload_url),pub=httpsURL(s.public_url);if(!s.upload_headers||typeof s.upload_headers!=='object'||Array.isArray(s.upload_headers))throw Error('invalid upload headers');const h=new Headers();for(const [k,v] of Object.entries(s.upload_headers)){if(typeof v!=='string'||!['content-type','x-amz-tagging','x-amz-acl','x-amz-checksum-sha256','x-amz-content-sha256','content-md5'].includes(k.toLowerCase()))throw Error('unexpected upload headers');h.set(k,v)}if(h.get('content-type')!==photo.mimeType)throw Error('unexpected type');const r=await fetch(upload,{method:'PUT',headers:h,body:bytes,redirect:'error'});if(!r.ok)throw Error('upload rejected');return pub}
async function hfStart(req,e,body){
 if(body.consent!==true||!Object.hasOwn(goods,body.product)||!Object.hasOwn(motions,body.motion)||!validId(body.requestId))return fail('상품, 동작 및 외부 AI 사진 사용 동의를 확인하세요.');
 let photo;try{photo=imageInput(body.photo);rawImage(photo)}catch{return fail('지원하는 실제 사진 파일을 선택해 주세요.')}
 if(!await reserve(e,'hf-video',body.requestId))return fail('실사 영상 1편 시험 한도를 이미 사용했습니다. 중복 결제를 막기 위해 새 요청을 차단했습니다.',409);
 try{
 const garmentRes=await e.ASSETS.fetch(new Request(new URL('/fashion-fit/assets/'+body.product+'.jpg',req.url)));if(!garmentRes.ok)throw Error('missing garment');
 const garment={mimeType:'image/jpeg',data:b64(new Uint8Array(await garmentRes.arrayBuffer()))};
 const portraitURL=await hfUpload(e,photo),garmentURL=await hfUpload(e,garment);
 const prompt='Create a realistic, premium silent fashion fitting film of the consenting adult in @Image1 wearing the garment from @Image2 ('+goods[body.product]+'). Preserve recognizable facial features, hair, age, skin tone and garment shape, color and material. Infer a generic adult body only, not measured body size. '+motions[body.motion]+' Warm daylight, elegant neutral architectural studio, continuous full-body fixed camera shot. Keep face and shoes visible from start to finish. Natural hands and body mechanics. No cuts, text, logos, captions, dialogue, music, or sound. Do not change the garment. This is a virtual fashion visualization.';
 const j=await hf(e,'/meta/muse-video-2.0/reference-to-video','POST',{prompt,image_urls:[portraitURL,garmentURL],duration:10,resolution:'720p',aspect_ratio:'9:16'},body.requestId);
 if(!validId(j.request_id))throw Error('invalid request');
 await setStatus(e,'hf-video','working',j.request_id);
 return json({jobId:body.requestId,status:'working'});
 }catch{await setStatus(e,'hf-video','uncertain');return fail('실사 생성 요청 결과를 확인할 수 없습니다. 중복 과금을 막기 위해 운영자 확인 전 재생성을 차단합니다.',502)}
}
async function hfStatus(e,body){
 if(!validId(body.jobId))return fail('잘못된 작업 번호입니다.');
 const row=await e.DB.prepare('SELECT request_id,status,operation FROM fit_trial_jobs WHERE kind = ?').bind('hf-video').first();
 if(!row||row.request_id!==body.jobId||!validId(row.operation))return fail('영상 작업을 찾을 수 없습니다.',404);
 try{const j=await hf(e,'/requests/'+row.operation+'/status');
 if(j.status==='completed'){const url=httpsURL(j.video?.url);await setStatus(e,'hf-video','done',row.operation);return json({status:'done',videoUrl:url,mime:'video/mp4'})}
 if(['failed','nsfw','canceled'].includes(j.status)){await setStatus(e,'hf-video','failed',row.operation);return json({message:'AI 제공사에서 영상 생성을 완료하지 못했습니다. 운영자에게 확인해 주세요.',terminal:true},502)}
 if(['queued','in_progress','processing','running','pending'].includes(j.status))return json({status:'working'});
 return fail('제공사 상태를 확인할 수 없습니다. 다시 확인을 이용해 주세요.',502)
 }catch{return fail('영상 상태를 확인하지 못했습니다. 새로 생성하지 말고 다시 확인해 주세요.',502)}
}
export async function fashionFitApi(req,e,url){
 let route=url.pathname.replace('/api/fashion-fit/',''),enabled=ready(e),p=provider(e),authorized=url.origin===PLATFORM&&isOwner(req,e);
 if(route==='config'&&req.method==='GET')return json({enabled,authorized,provider:p,reason:enabled?'owner-only':'provider-not-configured',signin:enabled&&!authorized?PLATFORM+'/signin-with-chatgpt?return_to=%2Ffashion-fit%2F%23fitting':null});
 if(req.method!=='POST')return fail('지원하지 않는 요청입니다.',405);
 if(!authorized||req.headers.get('origin')!==url.origin)return fail('운영자 전용 기능입니다.',403);
 if(!enabled)return fail('실사 AI API가 설정되지 않았습니다.',503);
 let body;try{body=await readBody(req);if(!body||Array.isArray(body)||typeof body!=='object')throw Error()}catch{return fail('요청 형식이 올바르지 않습니다.')};
 if(p==='higgsfield'){if(route==='hf/start')return hfStart(req,e,body);if(route==='hf/status')return hfStatus(e,body)}
 if(p==='google'){if(route==='image')return fashionImage(req,e,body);if(route==='video/start')return startVideo(e,body);if(route==='video/status')return status(e,body)}
 return fail('없는 기능입니다.',404)
}
