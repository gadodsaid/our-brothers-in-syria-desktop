const KEY='obs-data-v1';
const SB_URL='https://ucswynbqdrugqgumtgrr.supabase.co';
const SB_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVjc3d5bmJxZHJ1Z3FndW10Z3JyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg0NjE1NzIsImV4cCI6MjExNDAzNzU3Mn0.ERFtZsNO4AD-8KttgETq3PsefvR33DeHHguaPqN3mAI';
function sbHeaders(extra){return Object.assign({'apikey':SB_KEY,'Authorization':'Bearer '+SB_KEY,'Content-Type':'application/json'},extra||{})}
async function pullRemote(){try{const r=await fetch(SB_URL+'/rest/v1/app_state?id=eq.main&select=data',{headers:sbHeaders()});if(!r.ok)return null;const rows=await r.json();return rows.length?rows[0].data:null}catch(e){return null}}
let pushTimer=null;
function pushRemote(){clearTimeout(pushTimer);pushTimer=setTimeout(async()=>{try{const data=Object.assign({},db);delete data.session;await fetch(SB_URL+'/rest/v1/app_state',{method:'POST',headers:sbHeaders({'Prefer':'resolution=merge-duplicates'}),body:JSON.stringify({id:'main',data:data,updated_at:new Date().toISOString()})})}catch(e){}},400)}
const GOVS=['دمشق','ريف دمشق','حلب','حمص','حماة','اللاذقية','طرطوس','إدلب','درعا','السويداء','القنيطرة','دير الزور','الرقة','الحسكة'];
let db=load();
let stack=[{screen:'home'}];
function load(){try{return JSON.parse(localStorage.getItem(KEY))||null}catch(e){return null}}
function save(){localStorage.setItem(KEY,JSON.stringify(db));pushRemote()}
function uid(){return Math.random().toString(36).slice(2,10)}
function code(){return Array.from({length:6},()=>'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random()*31)]).join('')}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function me(){return db&&db.supervisors.find(s=>s.code===db.session)}
function canEdit(){return !!me()}
function seed(){db={supervisors:[],session:null,servants:[],countries:[{id:uid(),name:'سوريا',regions:GOVS.map(n=>({id:uid(),name:n,persons:[]}))}]};save()}
if(!db)seed();
function country(id){return db.countries.find(c=>c.id===id)}
function region(cid,rid){const c=country(cid);return c&&c.regions.find(r=>r.id===rid)}
function person(cid,rid,pid){const r=region(cid,rid);return r&&r.persons.find(p=>p.id===pid)}
function servant(id){return db.servants.find(s=>s.id===id)}
function countCountry(c){return c.regions.reduce((a,r)=>a+r.persons.length,0)}
function totalPersons(){return db.countries.reduce((a,c)=>a+countCountry(c),0)}
function servantCount(sid){let n=0;db.countries.forEach(c=>c.regions.forEach(r=>r.persons.forEach(p=>{if(p.servantId===sid)n++})));return n}
function nav(screen,params={}){stack.push({screen,...params});render()}
function back(){if(stack.length>1)stack.pop();render()}
function goHome(){stack=[{screen:'home'}];render()}
function tab(screen){stack=[{screen}];render()}
const app=document.getElementById('app'),topbarEl=document.getElementById('topbar'),bottom=document.getElementById('bottomnav');
function header(title,showBack){
  topbarEl.innerHTML=(showBack?'<button class="back" onclick="back()">رجوع</button>':'')+'<h1>'+esc(title)+'</h1>'+(me()?'<span>'+esc(me().name)+'</span>':'<span>اطلاع فقط</span>');
  const cur=stack[stack.length-1].screen;
  bottom.innerHTML=[['home','البلدان'],['servants','الخدام'],['search','بحث'],['supervisor','المشرف']].map(([s,t])=>'<button class="'+(cur===s?'active':'')+'" onclick="tab(\''+s+'\')">'+t+'</button>').join('');
}
function addBtn(label,onclick){return canEdit()?'<button onclick="'+onclick+'">+ '+label+'</button>':''}
function render(){
  const v=stack[stack.length-1];
  if(!db.supervisors.length)return screenSetup();
  ({home:screenHome,country:screenCountry,region:screenRegion,person:screenPerson,servants:screenServants,servant:screenServant,supervisor:screenSupervisor,search:screenSearch,form:screenForm,login:screenLogin,showcode:screenShowCode}[v.screen]||screenHome)(v);
  window.scrollTo(0,0);
}
function screenSetup(){
  header('Our Brothers in Syria',false);bottom.innerHTML='';
  app.innerHTML='<img class="logo" src="logo.png" alt="Our Brothers in Syria SRS">'
  +'<div class="card formcard"><h2>أول خطوة: اكتب اسمك هون</h2><p>أنت المشرف الرئيسي على التطبيق. اكتب اسمك واضغط الزر، وبيطلعلك رمزك الخاص، احفظه عندك.</p>'
  +'<label>اسم المشرف الرئيسي</label><input id="f-name" placeholder="اكتب اسمك">'
  +'<button style="width:100%" onclick="setupMain()">إنشاء حساب المشرف الرئيسي</button></div>';
}
function setupMain(){
  const name=document.getElementById('f-name').value.trim();if(!name)return alert('اكتب اسمك أولًا');
  const c=code();db.supervisors.push({id:uid(),name,code:c,main:true});db.session=c;save();
  stack=[{screen:'showcode',name,code:c,main:true}];render();
}
function screenShowCode(v){
  header('رمزك الخاص',false);
  app.innerHTML='<div class="card formcard"><h2>'+esc(v.name)+'</h2><p>هذا رمزك الخاص للدخول كمشرف. احفظه عندك ولا تشاركه إلا مع صاحبه.</p><div class="code">'+esc(v.code)+'</div>'
  +'<p><button style="width:100%" onclick="goHome()">دخول التطبيق</button></p></div>';
}
function screenHome(){
  header('Our Brothers in Syria',false);
  let h='<img class="logo" src="logo.png" alt="Our Brothers in Syria SRS">';
  h+='<div class="stats"><div class="card"><div class="muted">مجموع الأشخاص المسجلين</div><div class="big">'+totalPersons()+'</div></div>'
    +'<div class="card"><div class="muted">بلد</div><div class="big">'+db.countries.length+'</div></div>'
    +'<div class="card"><div class="muted">محافظة / منطقة</div><div class="big">'+db.countries.reduce((a,c)=>a+c.regions.length,0)+'</div></div>'
    +'<div class="card"><div class="muted">خدام</div><div class="big">'+db.servants.length+'</div></div></div>';
  h+='<div class="row"><h2 class="grow">البلدان</h2>'+addBtn('إضافة بلد',"nav('form',{kind:'country'})")+'</div>';
  if(!db.countries.length)h+='<div class="card">لسا ما في بلدان مسجلة.</div>';
  h+='<div class="grid">';
  db.countries.forEach(c=>{
    h+='<div class="card row"><div class="grow"><b>'+esc(c.name)+'</b><div class="muted">'+c.regions.length+' محافظة / منطقة</div></div><span class="count">'+countCountry(c)+' شخص</span>'
      +'<button class="secondary" onclick="nav(\'country\',{cid:\''+c.id+'\'})">فتح</button></div>';
  });
  h+='</div>';
  if(!canEdit())h+='<div class="card"><p>أنت تتصفح للاطلاع فقط.</p><button onclick="nav(\'login\')">دخول المشرف</button></div>';
  app.innerHTML=h;
}
function screenCountry(v){
  const c=country(v.cid);if(!c)return goHome();
  header(c.name,true);
  let h='<div class="card row"><div class="grow"><div class="muted">عدد الأشخاص في '+esc(c.name)+' كلها</div><div class="big">'+countCountry(c)+'</div></div></div>';
  h+='<div class="row"><h2 class="grow">المحافظات / المناطق</h2>'+addBtn('إضافة محافظة / منطقة',"nav('form',{kind:'region',cid:'"+c.id+"'})")+'</div>';
  h+='<div class="grid">';
  c.regions.forEach(r=>{
    h+='<div class="card row"><div class="grow"><b>'+esc(r.name)+'</b></div><span class="count">'+r.persons.length+' شخص</span>'
      +'<button class="secondary" onclick="nav(\'region\',{cid:\''+c.id+'\',rid:\''+r.id+'\'})">فتح</button></div>';
  });
  h+='</div>';
  if(canEdit())h+='<div class="card row"><button class="ghost grow" onclick="nav(\'form\',{kind:\'country\',cid:\''+c.id+'\'})">تعديل اسم البلد</button><button class="danger grow" onclick="delCountry(\''+c.id+'\')">حذف البلد</button></div>';
  app.innerHTML=h;
}
function screenRegion(v){
  const c=country(v.cid),r=region(v.cid,v.rid);if(!r)return goHome();
  header(r.name,true);
  let h='<div class="card row"><div class="grow"><div class="muted">'+esc(c.name)+'، عدد الأشخاص في '+esc(r.name)+'</div><div class="big">'+r.persons.length+'</div></div></div>';
  h+='<div class="row"><h2 class="grow">الأشخاص</h2>'+addBtn('إضافة شخص',"nav('form',{kind:'person',cid:'"+c.id+"',rid:'"+r.id+"'})")+'</div>';
  if(!r.persons.length)h+='<div class="card">لسا ما في أشخاص مسجلين هون.</div>';
  h+='<div class="grid">';
  r.persons.forEach(p=>{
    const s=servant(p.servantId);
    h+='<div class="card row"><div class="grow"><b>'+esc(p.name)+'</b><div class="muted">'+esc(p.spiritual||'')+(s?'، المتابع: '+esc(s.name):'')+'</div></div>'
      +'<button class="secondary" onclick="nav(\'person\',{cid:\''+c.id+'\',rid:\''+r.id+'\',pid:\''+p.id+'\'})">فتح</button></div>';
  });
  h+='</div>';
  if(canEdit())h+='<div class="card row"><button class="ghost grow" onclick="nav(\'form\',{kind:\'region\',cid:\''+c.id+'\',rid:\''+r.id+'\'})">تعديل الاسم</button><button class="danger grow" onclick="delRegion(\''+c.id+'\',\''+r.id+'\')">حذف المحافظة / المنطقة</button></div>';
  app.innerHTML=h;
}
function kv(label,val){return val?'<div class="kv"><b>'+label+':</b> '+esc(val)+'</div>':''}
function screenPerson(v){
  const c=country(v.cid),r=region(v.cid,v.rid),p=person(v.cid,v.rid,v.pid);if(!p)return goHome();
  header(p.name,true);
  const s=servant(p.servantId);
  let h='<div class="card"><h2>'+esc(p.name)+'</h2><div class="muted">'+esc(c.name)+'، '+esc(r.name)+'</div>'
    +kv('العمر',p.age)+kv('مكان السكن بالضبط',p.residence)+kv('العمل',p.work)+kv('حالة مميزة / صحية',p.health)
    +kv('الحالة الروحية',p.spiritual)+kv('الخادم الذي يتابعه',s?s.name:'')+kv('مستوى المتابعة',p.level)+kv('معلومات إضافية',p.extra)+'</div>';
  h+='<div class="row"><h2 class="grow">مستجدات الحالة الروحية</h2>'+addBtn('إضافة مستجد',"nav('form',{kind:'update',cid:'"+c.id+"',rid:'"+r.id+"',pid:'"+p.id+"'})")+'</div>';
  if(!p.updates.length)h+='<div class="card">لسا ما في مستجدات.</div>';
  h+='<div class="grid">';
  [...p.updates].reverse().forEach(u=>{
    h+='<div class="card"><b>'+esc(u.date)+'</b><div>'+esc(u.text)+'</div>'
      +(canEdit()?'<div class="row"><button class="ghost" onclick="nav(\'form\',{kind:\'update\',cid:\''+c.id+'\',rid:\''+r.id+'\',pid:\''+p.id+'\',uid2:\''+u.id+'\'})">تعديل</button><button class="danger" onclick="delUpdate(\''+c.id+'\',\''+r.id+'\',\''+p.id+'\',\''+u.id+'\')">حذف</button></div>':'')+'</div>';
  });
  h+='</div>';
  if(canEdit())h+='<div class="card row"><button class="ghost grow" onclick="nav(\'form\',{kind:\'person\',cid:\''+c.id+'\',rid:\''+r.id+'\',pid:\''+p.id+'\'})">تعديل البيانات</button><button class="danger grow" onclick="delPerson(\''+c.id+'\',\''+r.id+'\',\''+p.id+'\')">حذف الشخص</button></div>';
  app.innerHTML=h;
}
function screenServants(){
  header('الخدام',false);
  let h='<div class="row"><h2 class="grow">الخدام ('+db.servants.length+')</h2>'+addBtn('إضافة خادم',"nav('form',{kind:'servant'})")+'</div>';
  if(!db.servants.length)h+='<div class="card">لسا ما في خدام مسجلين.</div>';
  h+='<div class="grid">';
  db.servants.forEach(s=>{
    h+='<div class="card row"><div class="grow"><b>'+esc(s.name)+'</b></div><span class="count">يتابع '+servantCount(s.id)+' شخص</span>'
      +'<button class="secondary" onclick="nav(\'servant\',{sid:\''+s.id+'\'})">فتح</button></div>';
  });
  h+='</div>';
  app.innerHTML=h;
}
function screenServant(v){
  const s=servant(v.sid);if(!s)return tab('servants');
  header(s.name,true);
  let h='<div class="card row"><div class="grow"><div class="muted">عدد الأشخاص الذين يتابعهم '+esc(s.name)+'</div><div class="big">'+servantCount(s.id)+'</div></div></div><h2>الأشخاص</h2>';
  let found=false;h+='<div class="grid">';
  db.countries.forEach(c=>c.regions.forEach(r=>r.persons.forEach(p=>{
    if(p.servantId===s.id){found=true;h+='<div class="card row"><div class="grow"><b>'+esc(p.name)+'</b><div class="muted">'+esc(c.name)+'، '+esc(r.name)+'</div></div><button class="secondary" onclick="nav(\'person\',{cid:\''+c.id+'\',rid:\''+r.id+'\',pid:\''+p.id+'\'})">فتح</button></div>'}
  })));
  h+='</div>';
  if(!found)h+='<div class="card">ما عم يتابع حدا لسا.</div>';
  if(canEdit())h+='<div class="card row"><button class="ghost grow" onclick="nav(\'form\',{kind:\'servant\',sid:\''+s.id+'\'})">تعديل الاسم</button><button class="danger grow" onclick="delServant(\''+s.id+'\')">حذف الخادم</button></div>';
  app.innerHTML=h;
}
function screenSearch(){
  header('بحث',false);
  app.innerHTML='<div class="card"><label>ابحث عن شخص بالاسم</label><input id="q" placeholder="اكتب الاسم" oninput="doSearch()"><div id="results"></div></div>';
}
function doSearch(){
  const q=document.getElementById('q').value.trim();const box=document.getElementById('results');
  if(!q){box.innerHTML='';return}
  let h='';
  db.countries.forEach(c=>c.regions.forEach(r=>r.persons.forEach(p=>{
    if(p.name.includes(q))h+='<div class="card row"><div class="grow"><b>'+esc(p.name)+'</b><div class="muted">'+esc(c.name)+'، '+esc(r.name)+'</div></div><button class="secondary" onclick="nav(\'person\',{cid:\''+c.id+'\',rid:\''+r.id+'\',pid:\''+p.id+'\'})">فتح</button></div>';
  })));
  box.innerHTML=h?'<div class="grid">'+h+'</div>':'<p class="muted">ما في نتائج.</p>';
}
function screenLogin(){
  header('دخول المشرف',true);
  app.innerHTML='<div class="card formcard"><h2>دخول المشرف</h2><p>اكتب رمزك الخاص الذي أعطاك إياه المشرف الرئيسي.</p><label>الرمز الخاص</label><input id="f-code" style="direction:ltr;text-align:center" placeholder="ABC123"><button style="width:100%" onclick="doLogin()">دخول</button></div>';
}
function doLogin(){
  const c=document.getElementById('f-code').value.trim().toUpperCase();
  const s=db.supervisors.find(x=>x.code===c);
  if(!s)return alert('الرمز غير صحيح');
  db.session=c;save();goHome();
}
function screenSupervisor(){
  header('المشرف',false);
  if(!canEdit()){
    app.innerHTML='<div class="card"><h2>المشرف</h2><p>أنت تتصفح للاطلاع فقط، ولا تقدر تعدل شيئًا. إذا عندك رمز مشرف، ادخل به.</p><button onclick="nav(\'login\')">دخول المشرف</button></div>';
    return;
  }
  let h='<div class="card"><h2>'+esc(me().name)+'</h2><p>أنت مشرف بصلاحيات كاملة. تقدر تدعو مشرفين آخرين، وهم بنفس صلاحياتك تمامًا ويقدرون يدعون مشرفين آخرين ويتحكمون ببيانات التطبيق.</p>'
    +'<label>اسم المشرف الجديد</label><input id="inv-name" placeholder="اكتب اسمه"><button style="width:100%" onclick="invite()">إنشاء رمزه الخاص</button></div>';
  h+='<h2>المشرفون ('+db.supervisors.length+')</h2><div class="grid">';
  db.supervisors.forEach(s=>{
    h+='<div class="card row"><div class="grow"><b>'+esc(s.name)+'</b>'+(s.main?' <span class="count">المشرف الرئيسي</span>':'')+'<div class="muted" style="direction:ltr;text-align:right">'+esc(s.code)+'</div></div>'
      +(!s.main&&s.code!==db.session?'<button class="danger" onclick="revoke(\''+s.id+'\')">إلغاء الدعوة</button>':'')+'</div>';
  });
  h+='</div><div class="card"><button class="ghost" style="width:100%" onclick="logout()">تسجيل الخروج</button></div>';
  app.innerHTML=h;
}
function invite(){
  const name=document.getElementById('inv-name').value.trim();if(!name)return alert('اكتب اسم المشرف الجديد');
  const c=code();db.supervisors.push({id:uid(),name,code:c,main:false});save();
  stack.push({screen:'showcode',name,code:c});render();
}
function revoke(id){if(!confirm('إلغاء دعوة هذا المشرف؟'))return;db.supervisors=db.supervisors.filter(s=>s.id!==id);save();render()}
function logout(){db.session=null;save();goHome()}
function field(id,label,val,type){return '<label>'+label+'</label><input id="'+id+'" type="'+(type||'text')+'" value="'+esc(val||'')+'">'}
function screenForm(v){
  const titles={country:'بلد',region:'محافظة / منطقة',person:'شخص',servant:'خادم',update:'مستجد روحي'};
  header((v.cid&&v.kind==='country'||v.rid&&v.kind==='region'||v.pid&&v.kind==='person'||v.sid||v.uid2?'تعديل ':'إضافة ')+titles[v.kind],true);
  let h='<div class="card formcard">';
  if(v.kind==='country'){const c=v.cid?country(v.cid):null;h+=field('f-name','اسم البلد',c?c.name:'')}
  if(v.kind==='region'){const r=v.rid?region(v.cid,v.rid):null;h+=field('f-name','اسم المحافظة / المنطقة',r?r.name:'')}
  if(v.kind==='servant'){const s=v.sid?servant(v.sid):null;h+=field('f-name','اسم الخادم',s?s.name:'')}
  if(v.kind==='person'){
    const p=v.pid?person(v.cid,v.rid,v.pid):{};
    h+=field('f-name','الاسم الثلاثي',p.name)+field('f-age','العمر',p.age,'number')+field('f-residence','مكان السكن بالضبط',p.residence)
      +field('f-work','العمل',p.work)+field('f-health','حالة مميزة / صحية',p.health)+field('f-spiritual','الحالة الروحية',p.spiritual)
      +'<label>الخادم الذي يتابعه</label><select id="f-servant"><option value="">بدون خادم بعد</option>'
      +db.servants.map(s=>'<option value="'+s.id+'"'+(p.servantId===s.id?' selected':'')+'>'+esc(s.name)+'</option>').join('')+'</select>'
      +'<label>أو أضف خادمًا جديدًا بالاسم</label><input id="f-newservant" placeholder="اسم خادم جديد (اختياري)">'
      +field('f-level','مستوى المتابعة، لوين وصل',p.level)
      +'<label>معلومات إضافية لاحقة</label><textarea id="f-extra" rows="3">'+esc(p.extra||'')+'</textarea>';
  }
  if(v.kind==='update'){
    const p=person(v.cid,v.rid,v.pid);const u=v.uid2?p.updates.find(x=>x.id===v.uid2):null;
    h+=field('f-date','التاريخ',u?u.date:new Date().toISOString().slice(0,10),'date')
      +'<label>المستجد حول حالته الروحية</label><textarea id="f-text" rows="4">'+esc(u?u.text:'')+'</textarea>';
  }
  h+='<button style="width:100%" onclick="saveForm()">حفظ</button></div>';
  app.innerHTML=h;
}
function val(id){const e=document.getElementById(id);return e?e.value.trim():''}
function saveForm(){
  const v=stack[stack.length-1];
  if(v.kind==='country'){
    if(!val('f-name'))return alert('اكتب اسم البلد');
    if(v.cid)country(v.cid).name=val('f-name');else db.countries.push({id:uid(),name:val('f-name'),regions:[]});
  }
  if(v.kind==='region'){
    if(!val('f-name'))return alert('اكتب اسم المحافظة / المنطقة');
    if(v.rid)region(v.cid,v.rid).name=val('f-name');else country(v.cid).regions.push({id:uid(),name:val('f-name'),persons:[]});
  }
  if(v.kind==='servant'){
    if(!val('f-name'))return alert('اكتب اسم الخادم');
    if(v.sid)servant(v.sid).name=val('f-name');else db.servants.push({id:uid(),name:val('f-name')});
  }
  if(v.kind==='person'){
    if(!val('f-name'))return alert('اكتب الاسم الثلاثي');
    let sid=val('f-servant');
    if(val('f-newservant')){const s={id:uid(),name:val('f-newservant')};db.servants.push(s);sid=s.id}
    const data={name:val('f-name'),age:val('f-age'),residence:val('f-residence'),work:val('f-work'),health:val('f-health'),spiritual:val('f-spiritual'),servantId:sid,level:val('f-level'),extra:val('f-extra')};
    if(v.pid)Object.assign(person(v.cid,v.rid,v.pid),data);
    else region(v.cid,v.rid).persons.push({id:uid(),updates:[],...data});
  }
  if(v.kind==='update'){
    if(!val('f-text'))return alert('اكتب المستجد');
    const p=person(v.cid,v.rid,v.pid);
    if(v.uid2){const u=p.updates.find(x=>x.id===v.uid2);u.date=val('f-date');u.text=val('f-text')}
    else p.updates.push({id:uid(),date:val('f-date'),text:val('f-text')});
  }
  save();back();
}
function delCountry(id){if(!confirm('حذف هذا البلد وكل محافظاته وأشخاصه؟'))return;db.countries=db.countries.filter(c=>c.id!==id);save();goHome()}
function delRegion(cid,rid){if(!confirm('حذف هذه المحافظة / المنطقة وكل أشخاصها؟'))return;const c=country(cid);c.regions=c.regions.filter(r=>r.id!==rid);save();back()}
function delPerson(cid,rid,pid){if(!confirm('حذف هذا الشخص؟'))return;const r=region(cid,rid);r.persons=r.persons.filter(p=>p.id!==pid);save();back()}
function delServant(id){if(!confirm('حذف هذا الخادم؟'))return;db.servants=db.servants.filter(s=>s.id!==id);db.countries.forEach(c=>c.regions.forEach(r=>r.persons.forEach(p=>{if(p.servantId===id)p.servantId=''})));save();tab('servants')}
function delUpdate(cid,rid,pid,uid2){if(!confirm('حذف هذا المستجد؟'))return;const p=person(cid,rid,pid);p.updates=p.updates.filter(u=>u.id!==uid2);save();render()}
(async function init(){
  render();
  const remote=await pullRemote();
  if(remote&&remote.supervisors){
    const sess=db.session;
    db=remote;db.session=sess;
    localStorage.setItem(KEY,JSON.stringify(db));
    render();
  }else if(db.supervisors.length){
    pushRemote();
  }
  setInterval(async()=>{
    const cur=stack[stack.length-1].screen;
    if(cur==='form')return;
    const r=await pullRemote();
    if(r&&r.supervisors&&JSON.stringify(r)!==JSON.stringify(Object.assign({},db,{session:undefined}))){
      const sess=db.session;db=r;db.session=sess;
      localStorage.setItem(KEY,JSON.stringify(db));
      render();
    }
  },15000);
})();
