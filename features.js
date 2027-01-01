import {getAuth,sendPasswordResetEmail} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {getFirestore,collection,doc,getDoc,getDocs,setDoc,updateDoc,deleteDoc,onSnapshot} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
const auth=getAuth(),db=getFirestore(),$=i=>document.getElementById(i);
const isAdmin=()=>auth.currentUser?.email?.toLowerCase()==='osmangani.in@gmail.com';
let list=[],open=false;
onSnapshot(collection(db,'tournaments'),s=>{list=s.docs.map(d=>({id:d.id,...d.data()}));scan()});
$('theme').style.display='none';
const make=(tag,text,cls)=>{const e=document.createElement(tag);e.textContent=text||'';e.className=cls||'';return e};

document.addEventListener('click',e=>{
 if(e.target.closest&&e.target.closest('#out')){
  if(!confirm('Are you sure you want to log out?')){e.stopImmediatePropagation();e.preventDefault()}
 }
},true);

function scan(){
 document.querySelectorAll('#m .card').forEach(card);
 settings();reports();forgot();
}
function forgot(){
 if(!$('a_go')||$('a_n')||$('fp'))return;
 const b=make('button','Forgot password?','link');b.id='fp';
 b.onclick=async()=>{
  let m=$('a_e').value.trim();
  if(!m)m=(prompt('Enter your email')||'').trim();
  if(!m)return;
  try{await sendPasswordResetEmail(auth,m);alert('Reset link sent to '+m+'. Check your inbox and spam folder.')}
  catch(e){alert(e.code==='auth/invalid-email'?'Enter a valid email':'Error: '+(e.code||e.message))}
 };
 $('a_go').after(b);
}
async function card(c){
 if(c.dataset.x)return;
 const h=c.querySelector('h3'),s=c.querySelector('small');
 if(!h||!s)return;
 const x=list.find(t=>t.title===h.textContent&&s.textContent.includes(String(t.when).replace('T',' ')));
 if(!x)return;
 c.dataset.x=x.id;
 const tm=make('div','','cd');tm.dataset.w=x.when;c.append(tm);tick();
 if(isAdmin()){
  const b=make('button','Edit','g');
  b.onclick=e=>{e.stopPropagation();edit(x)};
  c.append(b);
 }
 try{const r=await getDoc(doc(db,'tournaments',x.id,'room','info'));
  if(r.exists())c.append(make('p','Room ID: '+r.data().id+'\nPassword: '+r.data().pw));
 }catch(e){}
}

async function edit(x){
 const tref=doc(db,'tournaments',x.id),rref=doc(db,'tournaments',x.id,'room','info');
 let rd={};
 try{const r=await getDoc(rref);if(r.exists())rd=r.data()}catch(e){}
 const o=make('div','','sheet');
 o.innerHTML='<div><h3>Edit tournament</h3>'
  +'<input id="e_t" placeholder="Tournament name">'
  +'<input id="e_w" type="datetime-local">'
  +'<textarea id="e_i" rows="4" placeholder="Description and rules"></textarea>'
  +'<input id="e_s" type="number" min="2" placeholder="Total slots">'
  +'<h3>Room details</h3>'
  +'<input id="e_r" placeholder="Room ID">'
  +'<input id="e_p" placeholder="Room password">'
  +'<div class="row"><button id="e_save">Save changes</button><button class="g" id="e_rm">Remove room details</button><button class="g" id="e_x">Close</button></div></div>';
 document.body.append(o);
 $('e_t').value=x.title||'';$('e_w').value=x.when||'';$('e_i').value=x.info||'';
 $('e_s').value=x.slots||48;$('e_r').value=rd.id||'';$('e_p').value=rd.pw||'';
 $('e_x').onclick=()=>o.remove();
 $('e_save').onclick=async()=>{
  const t=$('e_t').value.trim(),w=$('e_w').value,s=+$('e_s').value;
  if(!t||!w||!(s>1))return alert('Name, date and slots are needed');
  try{
   await updateDoc(tref,{title:t,when:w,info:$('e_i').value.trim(),slots:s});
   const id=$('e_r').value.trim(),pw=$('e_p').value.trim();
   if(id&&pw)await setDoc(rref,{id,pw});
   alert('Saved');o.remove();
  }catch(e){alert(e.code||e.message)}
 };
 $('e_rm').onclick=async()=>{
  if(!confirm('Remove room details?'))return;
  try{await deleteDoc(rref);$('e_r').value='';$('e_p').value='';alert('Room details removed')}
  catch(e){alert(e.code||e.message)}
 };
}

function tick(){
 document.querySelectorAll('.cd').forEach(e=>{
  let s=Math.floor((new Date(e.dataset.w)-Date.now())/1000);
  e.textContent=s>0?'⏳ '+Math.floor(s/86400)+'d '+Math.floor(s%86400/3600)+'h '+Math.floor(s%3600/60)+'m '+s%60+'s':'Match started';
 });
}
setInterval(tick,1000);

function settings(){
 const p=$('p_n');if(!p||$('setbtn'))return;
 const box=make('div');box.style.display=open?'block':'none';
 ['lg','bg','lp'].forEach(i=>{const c=$(i)?.closest('.card');if(c)box.append(c)});
 const b=make('button','⚙️ Settings','g');b.id='setbtn';b.style.width='100%';
 b.onclick=()=>{open=!open;box.style.display=open?'block':'none'};
 $('out').before(b,box);
}
async function reports(){
 if(!$('a_t')||$('reps')||!isAdmin())return;
 const box=make('div','','card');box.id='reps';box.append(make('h2','User reports'));
 $('m').append(box);
 try{const s=await getDocs(collection(db,'reports'));
  s.forEach(d=>{const r=d.data();box.append(make('p',(r.email||r.uid)+'\n'+r.text))});
  if(s.empty)box.append(make('p','No reports'));
 }catch(e){box.append(make('p',e.code))}
}
new MutationObserver(scan).observe($('m'),{childList:true,subtree:true});
