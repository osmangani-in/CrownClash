import {TXT} from './lang.js';
import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {getAuth,GoogleAuthProvider,signInWithPopup,signInWithRedirect,getRedirectResult,signInWithEmailAndPassword,createUserWithEmailAndPassword,updateProfile,signOut,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {getFirestore,collection,doc,addDoc,getDoc,getDocs,setDoc,deleteDoc,writeBatch,onSnapshot,query,orderBy,limit,serverTimestamp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';

const app=initializeApp({apiKey:'AIzaSyA8p9_YKyMcwyaCJGp5p8WdWzb8D-XLUXQ',authDomain:'ff-turnament-12caa.firebaseapp.com',projectId:'ff-turnament-12caa',appId:'1:294850433089:web:0188d37197df5efa64f6c0'});
const auth=getAuth(app),db=getFirestore(app),ADMIN='osmangani.in@gmail.com';
const $=i=>document.getElementById(i);
const val=i=>$(i).value.trim();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fmt=w=>w?String(w).replace('T',' '):'';
const fail=e=>toast(e.code==='auth/invalid-credential'?'Wrong email or password':'Error: '+(e.code||e.message));
function toast(m){const x=$('toast');x.textContent=m;x.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>x.classList.remove('show'),2600)}

let lang=localStorage.getItem('lang')||'en';
const t=k=>(TXT[lang]&&TXT[lang][k])||TXT.en[k]||k;

let user=null,view='home',mode='Solo',list=[],subs=[],me={},notices=[];
const isAdmin=()=>!!user&&(user.email||'').toLowerCase()===ADMIN;
const off=()=>{subs.forEach(f=>f());subs=[]};
const closeModal=()=>{$('layer').innerHTML=''};
const modal=h=>{$('layer').innerHTML='<div class="sheet"><div>'+h+'</div></div>';$('layer').firstChild.onclick=e=>{if(e.target===e.currentTarget)closeModal()}};
document.body.classList.toggle('light',localStorage.getItem('light')==='1');
$('theme').onclick=()=>{localStorage.setItem('light',document.body.classList.toggle('light')?'1':'0')};

function drawNav(){
 const tabs=[['home','🏠','home'],['tournaments','🏆','tournaments'],['matches','🎮','matches'],['profile','👤','profile']];
 if(isAdmin())tabs.splice(3,0,['admin','🛠','Admin']);
 $('nav').innerHTML=tabs.map(x=>`<button class="${x[0]===view?'on':''}" data-v="${x[0]}"><span>${x[1]}</span>${TXT.en[x[2]]?t(x[2]):x[2]}</button>`).join('');
}
$('nav').onclick=e=>{const b=e.target.closest('button');if(b){view=b.dataset.v;render()}};

onSnapshot(query(collection(db,'notices'),orderBy('at','desc'),limit(20)),s=>{notices=s.docs.map(d=>({id:d.id,...d.data()}));bellDot()},()=>{});
function bellDot(){
 const seen=+localStorage.getItem('seen')||0;
 const n=notices.filter(x=>x.at&&x.at.toMillis()>seen).length;
 const o=$('bell').querySelector('.dot');if(o)o.remove();
 if(n&&localStorage.getItem('alerts')!=='0')$('bell').insertAdjacentHTML('beforeend','<span class="dot">'+n+'</span>');
}
$('bell').onclick=()=>{
 const old=document.querySelector('.pop');if(old){old.remove();return}
 const h=notices.length?notices.map(x=>`<div class="card"><b>${esc(x.title)}</b><p>${esc(x.body)}</p></div>`).join(''):`<p class="mut">${t('nonotice')}</p>`;
 document.body.insertAdjacentHTML('beforeend','<div class="pop"><h3>'+t('notices')+'</h3>'+h+'</div>');
 localStorage.setItem('seen',Date.now());bellDot();
};

let authMode='signup';
function authView(){
 const up=authMode==='signup';
 $('m').innerHTML=`<div class="card"><h2>${up?t('signup'):t('login')}</h2>
 ${up?`<input id="a_n" placeholder="${t('name')}" autocomplete="name">`:''}
 <input id="a_e" type="email" placeholder="${t('email')}" autocomplete="email">
 <input id="a_p" type="password" placeholder="${t('pass')}" autocomplete="${up?'new-password':'current-password'}">
 <button id="a_go" style="width:100%">${up?t('signup'):t('login')}</button>
 <div class="or">or</div>
 <button class="g" id="a_g" style="width:100%">${t('google')}</button>
 <p style="text-align:center"><button class="link" id="a_sw">${up?t('have'):t('noacc')}</button></p></div>`;
 $('a_sw').onclick=()=>{authMode=up?'login':'signup';authView()};
 $('a_go').onclick=async()=>{
  const e=val('a_e'),p=$('a_p').value;
  if(!e||p.length<6)return toast(t('pass'));
  try{
   if(up){
    if(!val('a_n'))return toast(t('name'));
    const r=await createUserWithEmailAndPassword(auth,e,p);
    await updateProfile(r.user,{displayName:val('a_n')});
    await setDoc(doc(db,'users',r.user.uid),{name:val('a_n'),email:e,refBy:new URLSearchParams(location.search).get('ref')||''},{merge:true});
   }else await signInWithEmailAndPassword(auth,e,p);
  }catch(x){fail(x)}
 };
 $('a_g').onclick=async()=>{
  const p=new GoogleAuthProvider();
  try{await signInWithPopup(auth,p)}
  catch(x){
   if(['auth/popup-blocked','auth/cancelled-popup-request','auth/operation-not-supported-in-this-environment'].includes(x.code)){try{await signInWithRedirect(auth,p)}catch(y){fail(y)}}
   else if(x.code!=='auth/popup-closed-by-user')fail(x);
  }
 };
}
getRedirectResult(auth).catch(()=>{});

onAuthStateChanged(auth,async u=>{
 user=u;me={};
 if(u){try{const s=await getDoc(doc(db,'users',u.uid));me=s.exists()?s.data():{};if(!s.exists())await setDoc(doc(db,'users',u.uid),{name:u.displayName||'',email:u.email||''},{merge:true})}catch(e){}}
 if(view==='admin'&&!isAdmin())view='home';
 render();
});
onSnapshot(collection(db,'tournaments'),s=>{list=s.docs.map(d=>({id:d.id,...d.data()}));if(user&&(view==='home'||view==='tournaments')&&!$('layer').firstChild)render()},e=>fail(e));
function render(){
 off();closeModal();
 const p=document.querySelector('.pop');if(p)p.remove();
 drawNav();
 if(!user){authView();return}
 if(view==='home')homeView();
 else if(view==='tournaments')tournamentsView();
 else if(view==='matches')matchesView();
 else if(view==='admin'&&isAdmin())adminView();
 else profileView();
}

function cardFor(x){
 const c=document.createElement('div');c.className='card';
 c.innerHTML=`<h3>${esc(x.title)}</h3><small>${esc(x.mode||'Solo')} • ${esc(fmt(x.when))}</small><p>${esc(x.info)}</p><div class="n mut"></div><div class="bar"><i style="width:0"></i></div><div class="row"><button class="b">${t('book')}</button></div>`;
 subs.push(onSnapshot(collection(db,'tournaments',x.id,'slots'),s=>{
  c.querySelector('.n').textContent=`${s.size} / ${x.slots} ${t('reg')}`;
  c.querySelector('.bar i').style.width=Math.min(100,s.size/(x.slots||1)*100)+'%';
  c.querySelector('.b').disabled=s.size>=x.slots;
 },()=>{}));
 c.querySelector('.b').onclick=()=>book(x);
 if(isAdmin()){
  const p=document.createElement('button');p.className='g';p.textContent='Players';p.onclick=()=>players(x);
  const d=document.createElement('button');d.className='g';d.textContent='Delete';d.onclick=()=>{if(confirm('Delete?'))deleteDoc(doc(db,'tournaments',x.id)).catch(fail)};
  c.querySelector('.row').append(p,d);
 }
 return c;
}
function homeView(){
 const up=list.slice().sort((a,b)=>String(a.when).localeCompare(String(b.when)));
 $('m').innerHTML=`<div class="card"><h2>${esc(me.name||user.displayName||'')}</h2><small>${list.length} ${t('tournaments')}</small></div><div id="cards"></div>`;
 if(!up.length)$('cards').innerHTML=`<p class="mut">${t('none')}</p>`;
 up.slice(0,5).forEach(x=>$('cards').append(cardFor(x)));
}
function tournamentsView(){
 $('m').innerHTML='<div class="tabs">'+['Solo','Duo','Squad'].map(x=>`<button class="${x===mode?'on':'g'}" data-m="${x}">${x}</button>`).join('')+'</div><div id="cards"></div>';
 $('m').querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{mode=b.dataset.m;render()});
 const a=list.filter(x=>(x.mode||'Solo')===mode).sort((p,q)=>String(p.when).localeCompare(String(q.when)));
 if(!a.length)$('cards').innerHTML=`<p class="mut">${t('none')}</p>`;
 a.forEach(x=>$('cards').append(cardFor(x)));
}
async function book(x){
 off();
 const ref=doc(db,'tournaments',x.id,'players',user.uid);
 try{
  const old=await getDoc(ref);
  if(old.exists()){toast(t('booked')+' '+old.data().slot);render();return}
 }catch(e){return fail(e)}
 const md=x.mode||'Solo';
 let slot=0,team='';
 if(md==='Duo'&&me.duo)team=[me.duo.name,me.duo.uid,me.duo.wa].join(' ');
 if(md==='Squad'&&me.squad)team=me.squad.map(p=>p.name+' '+p.uid).join(', ');
 $('m').innerHTML=`<button class="g" id="back">←</button><h2>${esc(x.title)}</h2><h3>${t('pick')}</h3><div class="grid" id="grid"></div>
 <input id="f_name" placeholder="${t('name')}" value="${esc(me.name||user.displayName)}">
 <input id="f_phone" type="tel" placeholder="WhatsApp" value="${esc(me.phone)}">
 <input id="f_ign" placeholder="Game name" value="${esc(me.ign)}">
 <input id="f_uid" placeholder="Game UID" value="${esc(me.uid)}">
 ${md!=='Solo'?`<textarea id="f_team" rows="3" placeholder="Teammates: game name + UID">${esc(team)}</textarea>`:''}
 <button id="go" style="width:100%">${t('book')}</button>`;
 $('back').onclick=render;
 subs.push(onSnapshot(collection(db,'tournaments',x.id,'slots'),s=>{
  const taken=new Set(s.docs.map(d=>+d.id));
  if(taken.has(slot))slot=0;
  $('grid').innerHTML='';
  for(let i=1;i<=x.slots;i++){
   const b=document.createElement('button');b.textContent=i;b.className=i===slot?'on':'g';b.disabled=taken.has(i);
   b.onclick=()=>{slot=i;[...$('grid').children].forEach((e,k)=>e.className=(k+1===i)?'on':'g')};
   $('grid').append(b);
  }
 },fail));
 $('go').onclick=async()=>{
  if(!slot||!val('f_name')||!val('f_phone')||!val('f_ign')||!val('f_uid'))return toast(t('pick'));
  const w=writeBatch(db);
  w.set(doc(db,'tournaments',x.id,'slots',String(slot)),{uid:user.uid});
  w.set(ref,{slot,name:val('f_name'),phone:val('f_phone'),ign:val('f_ign'),ffid:val('f_uid'),team:$('f_team')?val('f_team'):'',at:serverTimestamp()});
  try{await w.commit();toast(t('booked')+' '+slot);view='matches';render()}
  catch(e){toast(t('taken'))}
 };
}
async function matchesView(){
 $('m').innerHTML='<h2>'+t('matches')+'</h2><div id="ml"></div>';
 const r=await Promise.all(list.map(async x=>{try{const s=await getDoc(doc(db,'tournaments',x.id,'players',user.uid));return s.exists()?{x,p:s.data()}:null}catch(e){return null}}));
 const a=r.filter(Boolean);
 if(!$('ml'))return;
 $('ml').innerHTML=a.length?a.map(o=>`<div class="card"><h3>${esc(o.x.title)}</h3><small>${esc(o.x.mode||'Solo')} • ${esc(fmt(o.x.when))}</small><p>Slot ${o.p.slot}</p></div>`).join(''):`<p class="mut">${t('mymatch')}</p>`;
}

async function players(x){
 try{
  const s=await getDocs(collection(db,'tournaments',x.id,'players'));
  const a=s.docs.map(d=>d.data()).sort((p,q)=>(p.slot||0)-(q.slot||0));
  modal(`<h3>${esc(x.title)}: ${a.length}</h3>`+a.map(p=>{const n=String(p.phone||'').replace(/\D/g,'');return `<div class="card">#${p.slot} ${esc(p.name)}<br>${esc(p.ign)} • ${esc(p.ffid)}<br>${esc(p.phone)} <a href="https://wa.me/${n.length==10?'91'+n:n}" target="_blank">WhatsApp</a>${p.team?'<br>'+esc(p.team):''}</div>`}).join('')+'<div class="row"><button id="csv">CSV</button><button class="g" id="cl">Close</button></div>');
  $('cl').onclick=closeModal;
  $('csv').onclick=()=>{
   const c=['slot,name,phone,ign,uid,team'].concat(a.map(p=>[p.slot,p.name,p.phone,p.ign,p.ffid,p.team].map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')));
   const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([c.join('\n')],{type:'text/csv'}));l.download='players.csv';l.click();
  };
 }catch(e){fail(e)}
}
function adminView(){
 let md='Solo';
 $('m').innerHTML=`<div class="card"><h2>Create tournament</h2>
 <div class="tabs" id="md">${['Solo','Duo','Squad'].map((x,i)=>`<button class="${i?'g':'on'}">${x}</button>`).join('')}</div>
 <input id="a_t" placeholder="Tournament name">
 <input id="a_w" type="datetime-local">
 <textarea id="a_i" rows="5" placeholder="Description and rules"></textarea>
 <input id="a_s" type="number" min="2" value="48" placeholder="Total slots">
 <button id="add" style="width:100%">Publish</button></div>
 <div class="card"><h2>Send notification</h2><input id="n_t" placeholder="Title"><textarea id="n_b" rows="3" placeholder="Message"></textarea><button id="n_go">${t('send')}</button></div>
 <div id="cards"></div>`;
 const bs=[...$('md').querySelectorAll('button')];
 bs.forEach(b=>b.onclick=()=>{md=b.textContent;bs.forEach(o=>o.className=o===b?'on':'g')});
 $('add').onclick=()=>{
  if(!val('a_t')||!val('a_w')||!(+val('a_s')>1))return toast('Name, date, slots');
  addDoc(collection(db,'tournaments'),{mode:md,title:val('a_t'),when:val('a_w'),info:$('a_i').value.trim(),slots:+val('a_s'),created:serverTimestamp()})
   .then(()=>{mode=md;view='tournaments';toast('Published');render()}).catch(fail);
 };
 $('n_go').onclick=()=>{
  if(!val('n_t'))return toast('Title?');
  addDoc(collection(db,'notices'),{title:val('n_t'),body:$('n_b').value.trim(),at:serverTimestamp()}).then(()=>{toast('Sent');$('n_t').value='';$('n_b').value=''}).catch(fail);
 };
 list.forEach(x=>$('cards').append(cardFor(x)));
}

const BANNERS=['linear-gradient(135deg,#0b3d91,#2b8cff)','linear-gradient(135deg,#120c6e,#7a5cff)','linear-gradient(135deg,#003b46,#07b5c9)','linear-gradient(135deg,#1a1a2e,#2b8cff)'];
const FRAMES=['#2b8cff','#2ecc8f','#ffb020','#ff5d6c','#b388ff'];
async function saveMe(o,quiet){
 try{await setDoc(doc(db,'users',user.uid),o,{merge:true});Object.assign(me,o);if(!quiet)toast('✔')}catch(e){fail(e)}
}
function profileView(){
 const nm=me.name||user.displayName||'Player';
 const bn=me.banner||0,fr=me.frame||0;
 const joined=user.metadata&&user.metadata.creationTime?new Date(user.metadata.creationTime).toLocaleDateString():'';
 const code=user.uid.slice(0,6);
 const link=location.origin+location.pathname+'?ref='+code;
 const on=localStorage.getItem('music')==='1';
 $('m').innerHTML=`
 <div class="card" style="padding:0;overflow:hidden"><div style="height:90px;background:${BANNERS[bn]}"></div>
 <div style="padding:0 15px 15px;margin-top:-40px">
  <div style="width:80px;height:80px;border-radius:50%;border:4px solid ${FRAMES[fr]};background:var(--card2);overflow:hidden;display:flex;align-items:center;justify-content:center;font-size:32px">${me.photo?`<img src="${me.photo}" style="width:100%;height:100%;object-fit:cover">`:esc(nm[0].toUpperCase())}</div>
  <h2>${esc(nm)}</h2><small>${esc(user.email)}</small>
  ${me.discord?`<div>Discord: ${esc(me.discord)}</div>`:''}
  <div class="row"><span>🏆 ${me.wins||0}</span><span>👥 ${me.invited||0}</span><span class="mut">${esc(joined)}</span></div>
  <label class="link">Change photo<input id="ph" type="file" accept="image/*" hidden></label>
  <div class="row"><small>Banner</small>${BANNERS.map((g,i)=>`<button class="ic ${i===bn?'on':'g'}" data-bn="${i}" style="background:${g};width:34px;height:34px"></button>`).join('')}</div>
  <div class="row"><small>Frame</small>${FRAMES.map((g,i)=>`<button class="ic ${i===fr?'on':'g'}" data-fr="${i}" style="background:${g};width:34px;height:34px"></button>`).join('')}</div>
 </div></div>
 <div class="card"><h3>${t('profile')}</h3>
  <input id="p_n" placeholder="${t('name')}" value="${esc(nm)}">
  <input id="p_u" placeholder="Username" value="${esc(me.username)}">
  <input id="p_p" type="tel" placeholder="WhatsApp" value="${esc(me.phone)}">
  <input id="p_g" placeholder="Game name" value="${esc(me.ign)}">
  <input id="p_i" placeholder="Game UID" value="${esc(me.uid)}">
  <input id="p_d" placeholder="Discord" value="${esc(me.discord)}">
  <button id="p_s" style="width:100%">${t('save')}</button></div>
 <div class="card"><h3>Team</h3><div class="row"><button class="g" id="duo">Duo teammate</button><button class="g" id="sq">Squad team</button></div></div>
 <div class="card"><h3>Referral</h3><p>${esc(code)}</p><button class="g" id="cp">Copy invite link</button></div>
 <div class="card"><h3>${t('settings')}</h3>
  <select id="lg"><option value="en">English</option><option value="hg">Hinglish</option><option value="hi">हिंदी</option><option value="bn">বাংলা</option></select>
  <div class="sw"><span>${t('music')}</span><input type="checkbox" id="ms" ${on?'checked':''}></div>
  <div class="sw"><span>${t('volume')}</span><input type="range" id="vl" min="0" max="100" value="${volume()}" style="width:50%"></div>
  <div class="sw"><span>${t('theme')}</span><input type="checkbox" id="tc" ${document.body.classList.contains('light')?'checked':''}></div>
  <div class="sw"><span>${t('notif')}</span><input type="checkbox" id="al" ${localStorage.getItem('alerts')!=='0'?'checked':''}></div></div>
 <div class="card"><h3>${t('support')}</h3><div class="row"><a href="mailto:${ADMIN}"><button class="g">Email</button></a><button class="g" id="bg">${t('bug')}</button></div></div>
 <div class="card"><div class="row"><button class="g" id="lp">${t('privacy')}</button><button class="g" id="lt">${t('terms')}</button><button class="g" id="la">${t('about')}</button></div></div>
 <button class="g" id="out" style="width:100%">${t('logout')}</button>`;
 $('lg').value=lang;
 $('m').querySelectorAll('[data-bn]').forEach(b=>b.onclick=async()=>{await saveMe({banner:+b.dataset.bn},1);profileView()});
 $('m').querySelectorAll('[data-fr]').forEach(b=>b.onclick=async()=>{await saveMe({frame:+b.dataset.fr},1);profileView()});
 $('ph').onchange=e=>{
  const f=e.target.files[0];if(!f)return;
  const im=new Image();
  im.onload=async()=>{
   const c=document.createElement('canvas');c.width=c.height=128;
   const s=Math.min(im.width,im.height);
   c.getContext('2d').drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,0,0,128,128);
   URL.revokeObjectURL(im.src);
   await saveMe({photo:c.toDataURL('image/jpeg',.7)},1);profileView();
  };
  im.src=URL.createObjectURL(f);
 };
 $('p_s').onclick=async()=>{
  if(!val('p_n'))return toast(t('name'));
  await saveMe({name:val('p_n'),username:val('p_u'),phone:val('p_p'),ign:val('p_g'),uid:val('p_i'),discord:val('p_d')});
  try{await updateProfile(user,{displayName:val('p_n')})}catch(e){}
  profileView();
 };
 $('duo').onclick=()=>{
  const d=me.duo||{};
  modal(`<h3>Duo teammate</h3><input id="d_n" placeholder="Game name" value="${esc(d.name)}"><input id="d_u" placeholder="Game UID" value="${esc(d.uid)}"><input id="d_w" type="tel" placeholder="WhatsApp" value="${esc(d.wa)}"><div class="row"><button id="d_s">${t('save')}</button><button class="g" id="d_c">Close</button></div>`);
  $('d_c').onclick=closeModal;
  $('d_s').onclick=async()=>{await saveMe({duo:{name:val('d_n'),uid:val('d_u'),wa:val('d_w')}});closeModal()};
 };
 $('sq').onclick=()=>{
  const q=me.squad||[];
  let h='<h3>Squad team</h3>';
  for(let i=0;i<3;i++)h+=`<small>Player ${i+2}</small><input id="q_n${i}" placeholder="Game name" value="${esc((q[i]||{}).name)}"><input id="q_u${i}" placeholder="Game UID" value="${esc((q[i]||{}).uid)}">`;
  modal(h+`<div class="row"><button id="q_s">${t('save')}</button><button class="g" id="q_c">Close</button></div>`);
  $('q_c').onclick=closeModal;
  $('q_s').onclick=async()=>{await saveMe({squad:[0,1,2].map(i=>({name:val('q_n'+i),uid:val('q_u'+i)}))});closeModal()};
 };
 $('cp').onclick=()=>{(navigator.clipboard?navigator.clipboard.writeText(link):Promise.reject()).then(()=>toast('Copied'),()=>prompt('Copy',link))};
 $('lg').onchange=()=>{lang=$('lg').value;localStorage.setItem('lang',lang);render()};
 $('ms').onchange=()=>{localStorage.setItem('music',$('ms').checked?'1':'0');music($('ms').checked)};
 $('vl').oninput=()=>{localStorage.setItem('vol',$('vl').value);setVol()};
 $('tc').onchange=()=>{localStorage.setItem('light',$('tc').checked?'1':'0');document.body.classList.toggle('light',$('tc').checked)};
 $('al').onchange=()=>{localStorage.setItem('alerts',$('al').checked?'1':'0');bellDot()};
 $('bg').onclick=()=>{
  modal(`<h3>${t('bug')}</h3><textarea id="b_t" rows="5" placeholder="What went wrong?"></textarea><div class="row"><button id="b_s">${t('send')}</button><button class="g" id="b_c">Close</button></div>`);
  $('b_c').onclick=closeModal;
  $('b_s').onclick=()=>{
   if(!val('b_t'))return;
   addDoc(collection(db,'reports'),{text:val('b_t'),uid:user.uid,email:user.email,at:serverTimestamp()}).then(()=>{toast('✔');closeModal()}).catch(fail);
  };
 };
 $('lp').onclick=()=>legal(t('privacy'),'We store your name, email, phone, game name and game UID only to run tournaments. The admin can see your registration details. We do not sell your data. To delete your data, message support.');
 $('lt').onclick=()=>legal(t('terms'),'Play solo or in your assigned team only. Teaming up with others, hacks or cheats lead to removal. Room details are shared only with registered players. The admin decision is final.');
 $('la').onclick=()=>legal(t('about'),'Crown Clash is a community Free Fire tournament site. Pick a mode, book a slot, and get the room details from the admin.');
 $('out').onclick=()=>signOut(auth);
}
function legal(h,b){
 modal(`<h3>${esc(h)}</h3><p>${esc(b)}</p><button class="g" id="l_c">Close</button>`);
 $('l_c').onclick=closeModal;
}

let actx=null,mg=null;
function volume(){const v=parseInt(localStorage.getItem('vol'),10);return isNaN(v)?30:v}
function setVol(){if(mg)mg.gain.value=volume()/300}
function music(on){
 if(on){
  if(!actx){
   const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
   actx=new AC();mg=actx.createGain();mg.connect(actx.destination);
   [110,165,220,277.18].forEach(f=>{const o=actx.createOscillator(),g=actx.createGain();o.type='sine';o.frequency.value=f;g.gain.value=.25;o.connect(g);g.connect(mg);o.start()});
  }
  setVol();actx.resume();
 }else if(actx)actx.suspend();
}
document.addEventListener('click',()=>{if(localStorage.getItem('music')==='1'&&!actx)music(true)},{once:true});
