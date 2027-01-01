import {getAuth} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {getFirestore,collection,doc,getDoc,getDocs,setDoc,onSnapshot} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
const auth=getAuth(),db=getFirestore(),$=i=>document.getElementById(i);
const isAdmin=()=>auth.currentUser?.email?.toLowerCase()==='osmangani.in@gmail.com';
let list=[],open=false;
onSnapshot(collection(db,'tournaments'),s=>{list=s.docs.map(d=>({id:d.id,...d.data()}));scan()});
$('theme').style.display='none';
const make=(tag,text,cls)=>{const e=document.createElement(tag);e.textContent=text||'';e.className=cls||'';return e};

function scan(){
 document.querySelectorAll('#m .card').forEach(card);
 settings();reports();
}
async function card(c){
 if(c.dataset.x)return;
 const h=c.querySelector('h3'),s=c.querySelector('small');
 if(!h||!s)return;
 const x=list.find(t=>t.title===h.textContent&&s.textContent.includes(String(t.when).replace('T',' ')));
 if(!x)return;
 c.dataset.x=x.id;
 const tm=make('div','','cd');tm.dataset.w=x.when;c.append(tm);tick();
 const ref=doc(db,'tournaments',x.id,'room','info');
 if(isAdmin()){
  const b=make('button','Room ID set','g');
  b.onclick=async e=>{e.stopPropagation();
   const id=prompt('Room ID');if(!id)return;
   const pw=prompt('Room password');if(!pw)return;
   try{await setDoc(ref,{id,pw});alert('Saved')}catch(err){alert(err.code)}};
  c.append(b);
 }
 try{const r=await getDoc(ref);
  if(r.exists())c.append(make('p','Room ID: '+r.data().id+'\nPassword: '+r.data().pw));
 }catch(e){}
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
