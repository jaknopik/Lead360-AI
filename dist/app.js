const root=document.getElementById('root'), dialog=document.getElementById('dialog');
const blueHubLogo='<a class="bluehub-link" href="https://blueaihub.tech" target="_blank" rel="noopener noreferrer" aria-label="Visit BlueAIHub"><img src="blueaihub-logo.png" alt="BlueAIHub" width="200" height="100"></a>';
const fields={
 companies:['name','website','industry','location','employees','revenue','source','notes'],
 contacts:['name','email','phone','title','department','seniority','location','company_id','score','status','suppressed','source','notes'],
 deals:['name','company_id','contact_id','stage','amount','notes'],
 tasks:['name','contact_id','due','status','notes'],
 lists:['name','contact_ids','notes'],
 sequences:['name','steps','status','notes'],
 meetings:['name','contact_id','starts','status','notes'],
 messages:['name','contact_id','body','status','notes'],
 automations:['name','steps','status','notes'],
 searches:['name','query','notes']
};
const groups=[['Workspace',[['Dashboard','dashboard'],['AI Assistant','assistant'],['Tasks','tasks'],['Unified Inbox','messages']]],
 ['Prospecting',[['People Search','contacts'],['Company Search','companies'],['Lead Lists','lists'],['Saved Searches','searches']]],
 ['Sales Engagement',[['Sequences','sequences'],['Meetings','meetings']]],
 ['Sales Management',[['CRM','contacts'],['Sales Pipeline','pipeline'],['Automations','automations'],['Reports & Analytics','reports']]],
 ['Administration',[['Settings','settings'],['Audit Log','audit']]]];
let user=null,view='dashboard',cache={},filter='',stageFilter='',base=localStorage.getItem('lead360_api')||'';
let browserMode=localStorage.getItem('lead360_mode')==='browser'||(!base&&(location.protocol==='file:'||location.hostname.endsWith('.github.io')));
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const label=k=>({company_id:'Company',contact_id:'Contact',contact_ids:'Contacts',suppressed:'Do not contact'}[k]||k.replace(/_/g,' ').replace(/^./,c=>c.toUpperCase()));
const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(n||0);
let timer;
function toast(s){const t=document.getElementById('toast');t.textContent=s;t.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>t.classList.remove('show'),3500)}
async function api(path,method='GET',data){
 if(browserMode)return localWorkspace.request(path,method,data);
 const res=await fetch(base+'/api/'+path,{method,credentials:'include',headers:data===undefined?{}:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});
 let out;try{out=await res.json()}catch{throw Error('The workspace server is unavailable. Check your server address in connection settings.')}
 if(!res.ok)throw Error(out.error||'Request failed');return out;
}
async function load(kind){cache[kind]=await api(kind);return cache[kind]}
function openDialog(html){dialog.innerHTML=html;if(!dialog.open)dialog.showModal()}
function closeDialog(){dialog.close()}
function connection(){openDialog('<h2>Workspace connection</h2><p>Browser storage stays on this device. Connect a server to share records and use accounts.</p><form id="connectionForm" class="formgrid"><label>Storage<select name="mode"><option value="browser" '+(browserMode?'selected':'')+'>This browser</option><option value="server" '+(!browserMode?'selected':'')+'>Lead360 server</option></select></label><label>Server address<input name="url" type="url" placeholder="https://lead360.example.com" value="'+esc(base)+'"></label><div class="actions"><button class="primary">Save connection</button><button type="button" data-close>Cancel</button></div></form>');
 document.getElementById('connectionForm').onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target),value=fd.get('url').trim().replace(/\/$/,'');if(fd.get('mode')==='server'&&value&&!/^https:\/\//i.test(value)&&!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(value)){toast('Use HTTPS or a local address.');return}base=value;browserMode=fd.get('mode')==='browser';localStorage.setItem('lead360_api',base);localStorage.setItem('lead360_mode',browserMode?'browser':'server');closeDialog();user=null;cache={};await start()}}
function auth(register=false,err=''){
 root.innerHTML='<main class="auth"><div class="brand">Lead360 <span>AI</span></div><section class="panel"><h1>'+(register?'Create workspace':'Sign in')+'</h1><p class="muted">Access your sales workspace.</p>'+(err?'<div class="notice error">'+esc(err)+'</div>':'')+'<form id="authForm" class="formgrid">'+(register?'<label>Your name<input name="name" required maxlength="120"></label><label>Workspace name<input name="workspace" required maxlength="120"></label>':'')+'<label>Email<input name="email" type="email" required autocomplete="email"></label><label>Password<input name="password" type="password" required minlength="12" maxlength="256" autocomplete="'+(register?'new-password':'current-password')+'"></label><button class="primary">'+(register?'Create account':'Sign in')+'</button></form><p><button class="link" id="switchAuth">'+(register?'Already have an account? Sign in':'Create an account')+'</button></p></section><button class="link" id="connect">Server connection settings</button></main>';
 document.getElementById('switchAuth').onclick=()=>auth(!register);
 document.getElementById('connect').onclick=connection;
 document.getElementById('authForm').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;try{await api('auth/'+(register?'register':'login'),'POST',Object.fromEntries(new FormData(e.target)));user=await api('me');view='dashboard';await render()}catch(ex){toast(ex.message);b.disabled=false}};
}
function shell(){
 root.innerHTML='<div class="shell"><aside class="sidebar" id="side"><div class="brand">Lead360 <span>AI</span></div><div class="org"><b>'+esc(user.workspace_name)+'</b><br><small>'+esc(user.name)+'</small></div><nav>'+groups.map(([g,items])=>'<label>'+esc(g.toUpperCase())+'</label>'+items.map(([n,k])=>'<button data-nav="'+k+'" class="'+(view===k?'active':'')+'">'+esc(n)+'</button>').join('')).join('')+'</nav></aside><main class="main"><header class="top"><div><button class="menu" data-menu>Menu</button> Workspace / <b>'+esc(view==='dashboard'?'Dashboard':label(view))+'</b></div><button data-logout>Sign out</button></header><section class="content" id="content"></section></main></div>';
 root.querySelector('.sidebar .brand').insertAdjacentHTML('afterend',blueHubLogo);
 if(browserMode){
  root.querySelector('[data-logout]').textContent='Storage settings';
  root.querySelector('.org').insertAdjacentHTML('beforeend','<br><small>Saved on this device</small>');
 }
}
function heading(name,desc,actions=''){return '<div class="heading"><div><h1>'+esc(name)+'</h1><div class="muted">'+esc(desc)+'</div></div><div class="actions">'+actions+'</div></div>'}
function button(text,attr,primary=false){return '<button '+attr+' class="'+(primary?'primary':'')+'">'+esc(text)+'</button>'}
function cards(items){return '<div class="cards">'+items.map(([n,v])=>'<div class="card"><small>'+esc(n)+'</small><strong>'+esc(v)+'</strong></div>').join('')+'</div>'}
function table(kind,rows,cols){
 if(!rows.length)return '<div class="empty">No records yet. Create one to get started.</div>';
 return '<div class="tablewrap"><table><thead><tr>'+cols.map(k=>'<th>'+esc(label(k))+'</th>').join('')+'<th>Actions</th></tr></thead><tbody>'+rows.map(r=>'<tr>'+cols.map(k=>'<td>'+esc(display(k,r[k]))+'</td>').join('')+'<td><button data-edit="'+esc(r.id)+'" data-kind="'+kind+'">Edit</button> <button data-delete="'+esc(r.id)+'" data-kind="'+kind+'">Delete</button></td></tr>').join('')+'</tbody></table></div>';
}
function display(k,v){if(k==='company_id')return (cache.companies||[]).find(x=>x.id===v)?.name||'';if(k==='contact_id')return (cache.contacts||[]).find(x=>x.id===v)?.name||'';if(k==='amount')return money(v);if(Array.isArray(v))return v.join(', ');return v??''}
async function related(){await Promise.all([load('companies'),load('contacts')])}
async function render(){
 shell();const c=document.getElementById('content');c.innerHTML='<p class="muted">Loading workspace…</p>';
 const active=view;
 try{
 if(view==='dashboard'||view==='reports'){
  await Promise.all(['contacts','companies','deals','tasks','meetings'].map(load));
  const d=cache.deals, total=d.filter(x=>!['Closed lost','Closed won'].includes(x.stage)).reduce((s,x)=>s+Number(x.amount||0),0);
  if(active!==view)return;
  c.innerHTML=heading(view==='dashboard'?'Revenue dashboard':'Reports & Analytics','Live totals from your workspace.',button('Add contact','data-new="contacts"',true))+cards([['Contacts',cache.contacts.length],['Companies',cache.companies.length],['Open pipeline',money(total)],['Open tasks',cache.tasks.filter(t=>t.status!=='Done').length],['Meetings',cache.meetings.length],['Won deals',d.filter(x=>x.stage==='Closed won').length]])+
  '<section class="panel"><h2>Pipeline by stage</h2>'+['New leads','Contacted','Qualified','Proposal sent','Negotiation','Closed won','Closed lost'].map(s=>{let n=d.filter(x=>x.stage===s).length;return '<p>'+esc(s)+' · '+n+'</p><div class="bar"><i style="width:'+Math.round(n/Math.max(1,d.length)*100)+'%"></i></div>'}).join('')+'</section><section class="panel"><h2>Recent contacts</h2>'+table('contacts',cache.contacts.slice(0,8),['name','title','company_id','score','status'])+'</section>';
 }else if(view==='pipeline'){
  await Promise.all([load('deals'),related()]);if(active!==view)return;
  const stages=['New leads','Contacted','Qualified','Proposal sent','Negotiation','Closed won','Closed lost'];
  c.innerHTML=heading('Sales Pipeline','Drag a deal to change its stage, or use Edit.',button('Add deal','data-new="deals"',true))+'<div class="pipeline">'+stages.map(s=>'<div class="stage" data-stage="'+s+'"><b>'+s+'</b>'+cache.deals.filter(d=>(d.stage||'New leads')===s).map(d=>'<div class="deal" draggable="true" data-deal="'+d.id+'"><b>'+esc(d.name)+'</b><p>'+money(d.amount)+'</p><button data-edit="'+d.id+'" data-kind="deals">Edit</button></div>').join('')+'</div>').join('')+'</div>';
 }else if(fields[view]){
  await Promise.all([load(view),related()]);if(active!==view)return;
  const kind=view, cols=fields[kind].filter(k=>!['notes','steps','body','contact_ids','source'].includes(k)).slice(0,6);
  c.innerHTML=heading(label(kind),'Manage records in your workspace.',button('Export CSV','data-export="'+kind+'"')+(kind==='contacts'?button('Import CSV','data-import'):'')+button('Add '+({contacts:'contact',companies:'company',deals:'deal'}[kind]||kind.replace(/s$/,'')),'data-new="'+kind+'"',true))+
  '<section class="panel"><div class="toolbar"><input id="filter" placeholder="Search records" value="'+esc(filter)+'">'+(kind==='contacts'?'<select id="statusFilter"><option value="">All statuses</option>'+['New lead','Contacted','Qualified','In sequence','Suppressed'].map(s=>'<option '+(s===stageFilter?'selected':'')+'>'+s+'</option>').join('')+'</select>':'')+'</div><div id="rows"></div></section>';
  drawRows(kind,cols);
  document.getElementById('filter').oninput=e=>{filter=e.target.value;drawRows(kind,cols)};
  if(kind==='contacts')document.getElementById('statusFilter').onchange=e=>{stageFilter=e.target.value;drawRows(kind,cols)};
 }else if(view==='assistant'){
  await Promise.all([load('contacts'),load('companies')]);if(active!==view)return;
  c.innerHTML=heading('Prospect search','Search your saved contacts and companies. Keyword search runs locally.')+'<section class="panel"><form id="searchForm" class="formgrid"><label>Search terms<input name="query" placeholder="Manufacturing Minnesota" required></label><button class="primary">Find prospects</button></form><div id="results"></div></section>';
  document.getElementById('searchForm').onsubmit=e=>{e.preventDefault();const words=new FormData(e.target).get('query').toLowerCase().trim().split(/\s+/);const matches=cache.contacts.filter(r=>words.every(w=>(JSON.stringify(r)+' '+display('company_id',r.company_id)+' '+JSON.stringify((cache.companies||[]).find(c=>c.id===r.company_id)||{})).toLowerCase().includes(w)));document.getElementById('results').innerHTML=table('contacts',matches,['name','title','company_id','score'])};
 }else if(view==='audit'){
  const rows=await api('audit');c.innerHTML=heading('Audit Log','Recent workspace changes.')+'<section class="panel">'+rows.map(r=>'<p>'+esc(new Date(r.at*1000).toLocaleString())+' · '+esc(r.action)+' · '+esc(r.target)+'</p>').join('')+(!rows.length?'No activity yet.':'')+'</section>';
 }else if(view==='settings'){
  c.innerHTML=heading('Settings','Workspace information.')+'<section class="panel"><h2>'+esc(user.workspace_name)+'</h2><p>'+esc(user.name)+' · '+esc(user.email)+'</p>'+button('Server connection','data-connect')+'</section>';
 }
 }catch(e){c.innerHTML='<div class="notice error">'+esc(e.message)+'</div>'+button('Retry','data-retry')+button('Connection settings','data-connect')}
}
function drawRows(kind,cols){
 const rows=(cache[kind]||[]).filter(r=>JSON.stringify(r).toLowerCase().includes(filter.toLowerCase())&&(!stageFilter||kind!=='contacts'||r.status===stageFilter));
 document.getElementById('rows').innerHTML=table(kind,rows,cols)+'<p class="muted">'+rows.length+' records</p>';
}
async function edit(kind,id){
 await related();if(!cache[kind])await load(kind);
 const r=(cache[kind]||[]).find(x=>x.id===id)||{};
 const inputs=fields[kind].map(k=>{
  const v=r[k]??(k==='stage'?'New leads':k==='status'&&kind==='contacts'?'New lead':'');
  if(k==='company_id'||k==='contact_id'){const arr=cache[k==='company_id'?'companies':'contacts'];return '<label>'+label(k)+'<select name="'+k+'"><option value="">None</option>'+arr.map(a=>'<option value="'+a.id+'" '+(a.id===v?'selected':'')+'>'+esc(a.name)+'</option>').join('')+'</select></label>'}
  if(k==='contact_ids')return '<label>Contacts<select name="contact_ids" multiple>'+cache.contacts.map(a=>'<option value="'+a.id+'" '+((v||[]).includes(a.id)?'selected':'')+'>'+esc(a.name)+'</option>').join('')+'</select></label>';
  if(k==='suppressed')return '<label>Do not contact<select name="suppressed"><option value="false">No</option><option value="true" '+(v===true?'selected':'')+'>Yes</option></select></label>';
  if(k==='stage')return '<label>Stage<select name="stage">'+['New leads','Contacted','Qualified','Proposal sent','Negotiation','Closed won','Closed lost'].map(s=>'<option '+(s===v?'selected':'')+'>'+s+'</option>').join('')+'</select></label>';
  if(['notes','body','steps','query'].includes(k))return '<label>'+label(k)+'<textarea name="'+k+'">'+esc(v)+'</textarea></label>';
  const type=k==='email'?'email':['score','amount','employees'].includes(k)?'number':k==='due'?'date':k==='starts'?'datetime-local':'text';
  return '<label>'+label(k)+'<input name="'+k+'" type="'+type+'" '+(k==='name'?'required':'')+(k==='score'?' min="0" max="100"':'')+' value="'+esc(v)+'"></label>';
 }).join('');
 openDialog('<h2>'+(id?'Edit':'Create')+' '+esc(kind.replace(/s$/,''))+'</h2><form id="editForm" class="formgrid">'+inputs+'<div class="actions"><button class="primary">Save</button><button type="button" data-close>Cancel</button></div></form>');
 document.getElementById('editForm').onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target),data=Object.fromEntries(fd);if(kind==='lists')data.contact_ids=fd.getAll('contact_ids');data.suppressed=data.suppressed==='true';if(kind!=='contacts')delete data.suppressed;try{await api(kind+(id?'/'+id:''),id?'PUT':'POST',data);closeDialog();toast('Record saved');await render()}catch(ex){toast(ex.message)}};
}
function exportCsv(kind){
 const cols=fields[kind], quote=v=>{let s=Array.isArray(v)?v.join('|'):String(v??'');if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
 const csv=[cols.join(','),...(cache[kind]||[]).map(r=>cols.map(k=>quote(r[k])).join(','))].join('\r\n');
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=kind+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function importCsv(){
 openDialog('<h2>Import contacts</h2><p>Choose a CSV with name and email columns. Optional columns include title, phone, location, source and score. Duplicate emails are skipped.</p><form id="importForm" class="formgrid"><input type="file" name="file" accept=".csv,text/csv" required><div class="actions"><button class="primary">Import</button><button type="button" data-close>Cancel</button></div></form>');
 document.getElementById('importForm').onsubmit=async e=>{e.preventDefault();try{const file=new FormData(e.target).get('file');if(file.size>4900000)throw Error('File is too large');const out=await api('import','POST',{csv:await file.text()});closeDialog();toast(out.added+' imported, '+out.skipped+' skipped');await render()}catch(ex){toast(ex.message)}};
}
document.addEventListener('dragstart',e=>{
 const deal=e.target.closest('[data-deal]');if(deal)e.dataTransfer.setData('text/plain',deal.dataset.deal);
});
document.addEventListener('dragover',e=>{if(e.target.closest('[data-stage]'))e.preventDefault()});
document.addEventListener('drop',async e=>{
 const stage=e.target.closest('[data-stage]');if(!stage)return;e.preventDefault();
 const deal=(cache.deals||[]).find(d=>d.id===e.dataTransfer.getData('text/plain'));if(!deal)return;
 try{await api('deals/'+deal.id,'PUT',{...deal,stage:stage.dataset.stage});await render();toast('Deal moved')}catch(err){toast(err.message)}
});
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 try{
 if(b.hasAttribute('data-close'))return closeDialog();
 if(b.hasAttribute('data-menu'))return document.getElementById('side').classList.toggle('open');
 if(b.dataset.nav){view=b.dataset.nav;filter='';stageFilter='';return await render()}
 if(b.hasAttribute('data-logout')){if(browserMode)return connection();await api('auth/logout','POST',{});user=null;cache={};return auth()}
 if(b.hasAttribute('data-connect'))return connection();
 if(b.hasAttribute('data-retry'))return await render();
 if(b.dataset.new)return await edit(b.dataset.new);
 if(b.dataset.edit)return await edit(b.dataset.kind,b.dataset.edit);
 if(b.dataset.export)return exportCsv(b.dataset.export);
 if(b.hasAttribute('data-import'))return importCsv();
 if(b.dataset.delete){openDialog('<h2>Delete record?</h2><p>This removes the record from your workspace.</p><div class="actions"><button id="confirmDelete">Delete</button><button data-close>Cancel</button></div>');document.getElementById('confirmDelete').onclick=async()=>{try{await api(b.dataset.kind+'/'+b.dataset.delete,'DELETE');closeDialog();toast('Record deleted');await render()}catch(ex){toast(ex.message)}}}
 }catch(ex){toast(ex.message)}
});
async function start(){
 if(browserMode){try{user=await api('me');await render()}catch(e){auth(false,e.message)}return}
 auth();try{user=await api('me');await render()}catch{}
}
start();
