// Private, single-browser workspace storage. Server connections use the API instead.
const localWorkspace = (() => {
 const fieldsByKind={
  companies:['name','website','industry','location','employees','revenue','source','notes'],
  contacts:['name','email','phone','title','department','seniority','location','company_id','score','status','suppressed','source','notes'],
  deals:['name','company_id','contact_id','stage','amount','notes'],
  tasks:['name','contact_id','due','status','notes'],lists:['name','contact_ids','notes'],
  sequences:['name','steps','status','notes'],meetings:['name','contact_id','starts','status','notes'],
  messages:['name','contact_id','body','status','notes'],automations:['name','steps','status','notes'],
  searches:['name','query','notes']
 };
 const dbPromise=new Promise((resolve,reject)=>{
  const scope=location.hostname.endsWith('.github.io')?location.pathname.split('/')[1]:'lead360';
  const req=indexedDB.open('lead360-workspace-'+scope,1);
  req.onupgradeneeded=()=>req.result.createObjectStore('state');
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(Error('Browser storage is unavailable.'));
 });
 const emailOK=s=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)&&s.length<=254;
 function parseCsv(text){
  const rows=[];let row=[],cell='',quoted=false;
  text=text.replace(/^\uFEFF/,'');
  for(let i=0;i<text.length;i++){
   const c=text[i];
   if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++}else quoted=!quoted}
   else if(!quoted&&c===','){row.push(cell);cell=''}
   else if(!quoted&&(c==='\n'||c==='\r')){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);rows.push(row);row=[];cell=''}
   else cell+=c;
  }
  if(quoted)throw Error('Unclosed quoted CSV field.');
  if(cell||row.length){row.push(cell);rows.push(row)}
  if(!rows.length)return [];
  const headers=rows.shift().map(s=>s.trim().toLowerCase());
  return rows.filter(r=>r.some(Boolean)).map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i]||''])));
 }
 async function request(path,method='GET',body={}){
  const db=await dbPromise;
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('state','readwrite'),store=tx.objectStore('state'),read=store.get('workspace');
   let result, failure;
   read.onsuccess=()=>{
    const state=read.result||{records:{},audit:[]};
    const log=(action,target)=>state.audit.unshift({action,target,at:Math.floor(Date.now()/1000)});
    const save=(kind,input,id)=>{
     const rows=state.records[kind]||[];
     if(id&&!rows.some(r=>r.id===id))throw Error('Record not found.');
     const r=Object.fromEntries(fieldsByKind[kind].filter(k=>k in input).map(k=>[k,input[k]]));
     if(typeof r.name!=='string'||!r.name.trim())throw Error('Name is required.');
     for(const v of Object.values(r))if(typeof v==='string'&&v.length>20000)throw Error('Field too long.');
     if(kind==='contacts'){
      r.email=String(r.email||'').trim().toLowerCase();
      if(r.email&&!emailOK(r.email))throw Error('Enter a valid email address.');
      if(r.email&&rows.some(x=>x.id!==id&&x.email===r.email))throw Error('Contact email already exists.');
      r.score=Number(r.score||0);if(!Number.isInteger(r.score)||r.score<0||r.score>100)throw Error('Score must be 0–100.');
      r.suppressed=r.suppressed===true||r.suppressed==='true';
     }
     if(kind==='deals'){r.amount=Number(r.amount||0);if(!Number.isFinite(r.amount)||r.amount<0)throw Error('Enter a valid amount.')}
     for(const [key,target] of [['company_id','companies'],['contact_id','contacts']])
      if(r[key]&&!(state.records[target]||[]).some(x=>x.id===r[key]))throw Error('Related record not found.');
     if(r.contact_ids&&(!Array.isArray(r.contact_ids)||r.contact_ids.some(id=>!(state.records.contacts||[]).some(x=>x.id===id))))throw Error('Invalid contact selection.');
     const now=Math.floor(Date.now()/1000),old=rows.find(x=>x.id===id);
     const item={...r,id:id||crypto.randomUUID(),created:old?.created||now,updated:now};
     state.records[kind]=[item,...rows.filter(x=>x.id!==item.id)];log('save '+kind,item.id);return item;
    };
    try{
     if(path==='me'&&method==='GET')result={name:'Local user',email:'',workspace_name:'Local workspace',local:true};
     else if(path==='audit'&&method==='GET')result=state.audit.slice(0,200);
     else if(path==='import'&&method==='POST'){
      const rows=parseCsv(String(body.csv||''));if(rows.length>5000)throw Error('Import up to 5000 contacts at a time.');
      let added=0,skipped=0;
      for(const row of rows){
       const email=String(row.email||'').trim().toLowerCase();
       if(!row.name||!emailOK(email)||(state.records.contacts||[]).some(x=>x.email===email)){skipped++;continue}
       save('contacts',{...row,email});added++;
      }
      log('import',added+' contacts; '+skipped+' skipped');result={added,skipped};
     }else{
      const [kind,id,...extra]=path.split('/');
      if(!fieldsByKind[kind]||extra.length)throw Error('Unsupported local action.');
      const rows=state.records[kind]||[];
      if(method==='GET'&&!id)result=rows;
      else if(method==='POST'&&!id)result=save(kind,body);
      else if(method==='PUT'&&id)result=save(kind,body,id);
      else if(method==='DELETE'&&id){
       if(!rows.some(r=>r.id===id))throw Error('Record not found.');
       state.records[kind]=rows.filter(r=>r.id!==id);log('delete '+kind,id);result={ok:true};
      }else throw Error('Unsupported local action.');
     }
     store.put(state,'workspace');
    }catch(e){failure=e;tx.abort()}
   };
   tx.oncomplete=()=>resolve(result);
   tx.onabort=()=>reject(failure||Error('Could not save browser data.'));
   tx.onerror=()=>{};
  });
 }
 return {request};
})();
