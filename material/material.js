(()=>{
const $=s=>document.querySelector(s),T=[...document.querySelectorAll('.tab')],N=[...document.querySelectorAll('#nav a')];
function show(first){
 let id='';try{id=decodeURIComponent(location.hash.slice(1))}catch{}
 const el=id&&document.getElementById(id),t=el&&el.closest('.tab')||T[0],i=T.indexOf(t);
 T.forEach(x=>x.hidden=x!==t);
 N.forEach((a,j)=>{if(j===i){a.setAttribute('aria-current','page');if(a.offsetParent)a.parentNode.scrollTop=a.offsetTop-160}else a.removeAttribute('aria-current')});
 for(const [s,j,p] of [['#prev',i-1,'הקודם: '],['#next',i+1,'הבא: ']]){const a=$(s),x=T[j];if(x){a.href='#'+x.id;a.textContent=p+x.dataset.n}else{a.removeAttribute('href');a.textContent=''}}
 menu(false);
 if(el&&el!==t)el.scrollIntoView();else if(!first||id)scrollTo(0,0);
}
function menu(o){document.body.classList.toggle('nav',o);$('#menu').setAttribute('aria-expanded',o);if(o){const a=$('#nav [aria-current]');if(a)a.parentNode.scrollTop=a.offsetTop-160}}
$('#menu').onclick=()=>menu(!document.body.classList.contains('nav'));
N.forEach(a=>a.addEventListener('click',()=>menu(false)));
addEventListener('hashchange',()=>show());
// search: every heading, paragraph and table row, no server
let I;const norm=s=>s.replace(/[\u0591-\u05c7]/g,'').replace(/[־–—-]/g,' ').replace(/["'׳״]/g,'').replace(/\s+/g,' ').toLowerCase();
function index(){I=[];for(const t of T){let h=t.dataset.n;for(const e of t.querySelectorAll('h1,h2,h3,h4,p,li,tr,summary,figcaption')){
 if(e.matches('li')&&e.querySelector('p,li'))continue;if(e.matches('p')&&e.closest('tr'))continue;
 const c=e.cloneNode(true);c.querySelectorAll('.mx').forEach(x=>x.remove());const s=(e.matches('tr')?[...c.children].map(x=>x.textContent).join(' · '):c.textContent).trim();
 const H=/^H/.test(e.tagName);if(H)h=s;if(s)I.push({t,e,s,n:norm(s),h,w:H?2:e.querySelector('strong')?1:0})}}}
const esc=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
function find(){if(!I)index();const q=norm($('#q').value).trim(),r=$('#res');r.textContent='';if(q.length<2)return;
 const hit=I.filter(x=>x.n.includes(q)).sort((a,b)=>b.w-a.w||a.n.length-b.n.length).slice(0,40);
 if(!hit.length){r.innerHTML='<p>לא נמצא. נסה מילה קצרה יותר.</p>';return}
 for(const x of hit){const b=document.createElement('button'),i=x.s.toLowerCase().indexOf(q),a=Math.max(0,i-50),s=i<0?esc(x.s.slice(0,120)):(a?'…':'')+esc(x.s.slice(a,i))+'<mark>'+esc(x.s.slice(i,i+q.length))+'</mark>'+esc(x.s.slice(i+q.length,i+90));
  b.innerHTML=s+'<small>'+esc(x.t.dataset.n)+(x.h!==x.t.dataset.n&&x.h!==x.s?' · '+esc(x.h):'')+'</small>';
  b.onclick=()=>{$('#dlg').close();history.pushState(null,'','#'+x.t.id);show();for(let d=x.e.closest('details');d;d=d.parentElement.closest('details'))d.open=true;x.e.scrollIntoView({block:'center'})};r.append(b)}}
$('#find').onclick=()=>{$('#dlg').showModal();$('#q').select()};$('#x').onclick=()=>$('#dlg').close();$('#q').oninput=find;
$('#dlg').onclick=e=>{if(e.target===$('#dlg'))$('#dlg').close()};
addEventListener('popstate',()=>show());show(true);
})();
