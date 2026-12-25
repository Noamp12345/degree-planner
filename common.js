/* shared by both sites: lazy libraries, text recognition, PDF text, optional Claude help, Google Drive without Claude */
(()=>{
const libs={};
const load=src=>libs[src]||(libs[src]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{delete libs[src];no(new Error('load'))};document.head.append(s)}));
const CDN='https://cdn.jsdelivr.net/npm/';
async function pdfjs(){const m=await import(CDN+'pdfjs-dist@4.10.38/build/pdf.min.mjs');m.GlobalWorkerOptions.workerSrc=CDN+'pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';return m}
async function pdfPages(file,say){const lib=await pdfjs(),doc=await lib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise,out=[];
 for(let p=1;p<=doc.numPages;p++){if(say)say(`קורא עמוד ${p} מתוך ${doc.numPages}`);const tc=await (await doc.getPage(p)).getTextContent();out.push(tc.items.filter(i=>i.str.trim()).map(i=>[i.str,Math.round(i.transform[4]),Math.round(i.transform[5]),Math.round(i.width)]))}
 return out}
const pdfText=async(file,say)=>(await pdfPages(file,say)).map(items=>{const rows=[];[...items].sort((a,b)=>b[2]-a[2]).forEach(i=>{const l=rows[rows.length-1];if(l&&l.y-i[2]<=3)l.items.push(i);else rows.push({y:i[2],items:[i]})});return rows.map(r=>r.items.sort(/[א-ת]/.test(r.items.map(i=>i[0]).join(''))?(a,b)=>b[1]-a[1]:(a,b)=>a[1]-b[1]).map(i=>i[0]).join(' ')).join('\n')}).join('\n');
/* enlarge small screenshots and make them grey: recognition is much better that way */
async function prepare(file){const img=await createImageBitmap(file),k=Math.min(3,Math.max(1,2000/img.width)),c=document.createElement('canvas');c.width=img.width*k;c.height=img.height*k;const g=c.getContext('2d');g.drawImage(img,0,0,c.width,c.height);
 const d=g.getImageData(0,0,c.width,c.height),a=d.data;let sum=0;for(let i=0;i<a.length;i+=4){const v=a[i]*.3+a[i+1]*.59+a[i+2]*.11;a[i]=a[i+1]=a[i+2]=v;sum+=v}
 if(sum/(a.length/4)<110)for(let i=0;i<a.length;i+=4)a[i]=a[i+1]=a[i+2]=255-a[i];/* erase table borders: long straight dark runs confuse the recognition */
 const W=c.width,H=c.height,kill=[];const run=(n,m,at,min)=>{for(let j=0;j<m;j++){let s=0;for(let i=0;i<=n;i++){const dark=i<n&&a[at(i,j)]<215;if(!dark){if(i-s>=min)for(let k=s;k<i;k++)kill.push(at(k,j));s=i+1}}}};
 run(W,H,(x,y)=>(y*W+x)*4,90);run(H,W,(y,x)=>(y*W+x)*4,70);for(const i of kill)a[i]=a[i+1]=a[i+2]=255;g.putImageData(d,0,0);return c}
async function ocr(files,say){await load(CDN+'tesseract.js@5.1.1/dist/tesseract.min.js');say('מוריד את מנוע זיהוי הטקסט (בפעם הראשונה זה לוקח רגע)');
 const w=await window.Tesseract.createWorker(['heb','eng']);await w.setParameters({tessedit_pageseg_mode:'6',preserve_interword_spaces:'1'});let out='';
 try{for(let i=0;i<files.length;i++){say(`מזהה טקסט בתמונה ${i+1} מתוך ${files.length}`);out+=(await w.recognize(await prepare(files[i]))).data.text+'\n'}}finally{await w.terminate()}
 return out}
async function fileText(files,say){const pdf=files.filter(f=>f.type=='application/pdf'),img=files.filter(f=>f.type.startsWith('image/'));let t='';
 for(const f of pdf)t+=await pdfText(f,say)+'\n';if(img.length)t+=await ocr(img,say);return t}
const jsonFrom=text=>{const a=text.indexOf('{'),z=text.lastIndexOf('}');if(a<0||z<=a)return null;try{return JSON.parse(text.slice(a,z+1))}catch(e){return null}};
async function copy(text){try{await navigator.clipboard.writeText(text);return true}catch(e){const t=document.createElement('textarea');t.value=text;document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();return ok}}
window.BGU={load,pdfPages,pdfText,ocr,fileText,jsonFrom,copy};

/* ---- Google Drive with Google sign-in only; shaped like the calls the planner already makes ---- */
const ID=window.GOOGLE_CLIENT_ID;if(window.claude)return;
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
/* both sites live on one address, so signing out clears the data of both from this device */
const SITES={ee:['bgu-planner-generic-v1','bgu-generic-welcome'],plan:['degree-planner-full-v1','degree-full-welcome','degree-planner-v1']};
const site=location.pathname.includes('degree-planner')||document.title!='BGU EE'?'plan':'ee';
const wipe=which=>which.forEach(w=>{SITES[w].forEach(k=>{ls.del(k);ls.del(k+'-meta')});ls.del('drive-owner-'+w)});
/* another account signed in since this site was last used here: its data must not move over */
const claim=email=>{const old=ls.get('drive-owner-'+site);ls.set('drive-owner-'+site,email);if(old&&old!==email){wipe([site]);ls.set('drive-owner-'+site,email);return true}return false};
if(ls.get('drive-email'))claim(ls.get('drive-email'));
let box=null;
const paintAccount=()=>{if(!box)return;const email=ls.get('drive-email');box.textContent='';
 const b=document.createElement('button');b.type='button';b.style.cssText='font:inherit;font-size:13px;cursor:pointer;border-radius:20px;padding:6px 14px;border:1px solid var(--line,#8886);background:var(--card,#fff);color:var(--ink,#111);min-height:0';
 if(email){const m=document.createElement('span');m.dir='ltr';m.textContent=email;m.style.cssText='font-size:13px;color:var(--mut,#667);overflow-wrap:anywhere';b.textContent='התנתק';b.id='drive-out';b.onclick=signOut;box.append(m,b)}
 else{b.textContent='👤 התחברות עם Google';b.id='drive-in';b.onclick=()=>{if(!ID)return alert('ההתחברות עוד לא הוגדרה באתר: צריך להדביק מזהה לקוח של Google בקובץ config.js.');if(window.google&&google.accounts)connect();else alert('שירות ההתחברות של Google עוד לא נטען. נסו שוב בעוד רגע.')};box.append(b)}};
let signOut=()=>{},connect=()=>{};
document.addEventListener('DOMContentLoaded',()=>{box=document.createElement('div');box.id='account';box.dir='rtl';box.style.cssText='display:flex;justify-content:flex-end;align-items:center;gap:8px;padding:8px 12px 0;flex-wrap:wrap';document.body.prepend(box);paintAccount()});
if(!ID)return;
load('https://accounts.google.com/gsi/client').catch(()=>{});
let token=null,until=0,seen;
try{const s=JSON.parse(localStorage.getItem('drive-token'));if(s&&s.until>Date.now()){token=s.token;until=s.until}}catch(e){}
const fail=code=>Object.assign(new Error(code),{code});
const linked=()=>{try{return localStorage.getItem('drive-linked')=='1'}catch(e){return false}};
const signIn=()=>new Promise((ok,no)=>{if(!window.google||!google.accounts)return no(fail('server_unavailable'));
 google.accounts.oauth2.initTokenClient({client_id:ID,scope:'https://www.googleapis.com/auth/drive.appdata email',callback:async r=>{if(r.error)return no(fail('approval_required'));if(r.scope&&!r.scope.includes('drive.appdata')){alert('כדי לסנכרן צריך לאשר גם את הגישה ל-Google Drive. התחברו שוב וסמנו את התיבה.');return no(fail('approval_required'))}token=r.access_token;until=Date.now()+(r.expires_in-60)*1000;try{localStorage.setItem('drive-token',JSON.stringify({token,until}))}catch(e){}try{localStorage.setItem('drive-linked','1')}catch(e){}
 let email='';try{email=(await (await fetch('https://www.googleapis.com/oauth2/v3/userinfo',{headers:{Authorization:'Bearer '+token}})).json()).email||''}catch(e){}
 if(email){ls.set('drive-email',email);if(claim(email))return location.reload()}
 document.getElementById('drivebar')?.remove();paintAccount();ok()},error_callback:()=>no(fail('approval_required'))}).requestAccessToken(linked()?{prompt:''}:{prompt:'select_account'})});
const api=async(url,opt={})=>{const r=await fetch('https://www.googleapis.com/'+url,{...opt,headers:{Authorization:'Bearer '+token,...(opt.headers||{})}});if(r.status==401){token=null;try{localStorage.removeItem('drive-token')}catch(e){}throw fail('approval_required')}if(!r.ok)throw fail('tool_error');return r};
const content=id=>api(`drive/v3/files/${id}?alt=media`).then(r=>r.text());
async function callTool(_,tool,a){
 if(!token||Date.now()>until){if(!(navigator.userActivation&&navigator.userActivation.isActive))throw fail('approval_required');await signIn()}
 if(tool=='search_files'){const name=a.query.split("'")[1];const r=await (await api(`drive/v3/files?spaces=appDataFolder&orderBy=modifiedTime desc&fields=files(id)&q=${encodeURIComponent(`name='${name}'`)}`)).json();return{payload:{files:r.files}}}
 if(tool=='create_file'){const r=await (await api('drive/v3/files',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:a.title,parents:['appDataFolder']})})).json();seen='';return{payload:{id:r.id}}}
 if(tool=='get_file_metadata'){seen=await content(a.fileId);return{payload:{id:a.fileId,description:seen}}}
 /* do not overwrite what another device saved since we last looked */
 if(seen!==undefined&&await content(a.fileId)!==seen)throw fail('tool_error');
 await api(`upload/drive/v3/files/${a.fileId}?uploadType=media`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:a.description});seen=a.description;return{payload:{id:a.fileId}}}
/* the site asks by itself: once with a bar, and afterwards on the first tap of every visit
   (browsers only let a sign-in window open after a tap) */
connect=()=>signIn().then(()=>document.dispatchEvent(new Event('visibilitychange'))).catch(()=>{});
const valid=()=>token&&Date.now()<until;
signOut=async()=>{await new Promise(r=>setTimeout(r,1200));let dirty=false;for(const k of [...SITES.ee,...SITES.plan])try{if(JSON.parse(ls.get(k+'-meta')).dirty)dirty=true}catch(e){}
 if(!confirm(dirty?'יש שינויים שעוד לא נשמרו ב-Drive, והם יימחקו. להתנתק בכל זאת?':'להתנתק? הנתונים שמורים ב-Drive שלכם ויוסרו מהמכשיר הזה.'))return;
 wipe(['ee','plan']);['drive-token','drive-email','drive-linked'].forEach(ls.del);token=null;location.reload()};
let tried=0;
if(linked()){document.addEventListener('click',e=>{if(valid()||Date.now()-tried<300000||!window.google||!google.accounts||e.target.closest('input,label,select,a,#sync,#s_yb,#w_yb,#w_drive,#drivebar,#account'))return;
  tried=Date.now();connect()},true)}
else addEventListener('load',()=>{let no;try{no=sessionStorage.getItem('drive-later')}catch(e){}if(no||valid())return;
  const bar=document.createElement('div');bar.id='drivebar';bar.dir='rtl';
  bar.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(80px + env(safe-area-inset-bottom));max-width:520px;margin:auto;z-index:70;background:#1d2330;color:#fff;border-radius:14px;padding:12px 14px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;box-shadow:0 8px 30px #0006;font:15px system-ui,sans-serif';
  bar.innerHTML='<span style="flex:1 1 220px">לסנכרן אוטומטית בין המחשב לטלפון דרך Google Drive שלכם?</span><button data-yes style="font:inherit;font-weight:700;background:#4c82f7;color:#fff;border:0;border-radius:10px;padding:8px 14px;cursor:pointer">התחברות עם Google</button><button data-no style="font:inherit;background:none;color:#fff;border:1px solid #fff6;border-radius:10px;padding:8px 12px;cursor:pointer">לא עכשיו</button>';
  bar.onclick=e=>{const b=e.target.closest('button');if(!b)return;if('yes' in b.dataset){if(!window.google||!google.accounts)return;connect()}else try{sessionStorage.setItem('drive-later','1')}catch(x){}bar.remove()};
  document.body.append(bar)});
window.claude={use:async n=>n=='mcp'?{callTool}:null};
})();
