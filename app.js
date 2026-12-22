{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),copy=o=>JSON.parse(JSON.stringify(o));
const canon=o=>JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:1)):v);
const CFG=window.CFG,SH=CFG.shifts,CL=!!window.claude,PAL=['#c2185b','#1c5fd6','#087a6c','#b24f00','#7b3fd1','#a3321f','#3a6b12','#8a2a86'];
const DEF={v:1,setup:false,wm:'none',job:{days:[0,1,2,3,4],s:540,e:1020},peak:'m',load:300,loadW:null,week:0,ws:540,we:1320,work:0,patrol:0,offd:[],attDef:true,classes:[],days:{},log:[],skip:[],pins:{},courses:[],...CFG.def};
const DN=['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'],ST=['עוד לא למדתי','למדתי, צריך תרגול','תרגלתי, שאלות מבחן','סגור'];
const KIND={calc:'חישובי',code:'תכנות',memo:'עיוני, במילים'},HARD=['קל','סביר','בינוני','קשה','קשה מאוד'];
/* what to do when the topic has no text of its own */
const GEN={
 calc:{learn:'להבין את הרעיון ולעקוב אחרי דוגמה פתורה אחת, צעד אחרי צעד.',prac:'שלושה תרגילים, מהקל לקשה.',exam:'שתי שאלות ממבחנים קודמים, רק עם מה שמותר במבחן.',light:'לכתוב מהזיכרון את הנוסחאות ואת שלבי הפתרון, ואז לבדוק.',sim:'חצי מבחן ישן על שעון, רק עם מה שמותר במבחן. בסוף בודקים מול הפתרון.'},
 code:{learn:'לקרוא את ההסבר, להריץ כל דוגמה, ולשנות בה דבר אחד כדי לראות מה קורה.',prac:'שלושה תרגילים, כתובים ומורצים. קודם לבד, ורק אחר כך מסתכלים בפתרון.',exam:'שאלה אחת ממבחן קודם, בלי עזרה ובלי השלמה אוטומטית.',light:'לקרוא פתרון ישן ולכתוב מה הוא מדפיס לפני שמריצים.',sim:'חצי מבחן ישן על שעון, באותם תנאים כמו במבחן. בסוף מריצים ובודקים.'},
 memo:{learn:'לקרוא את החומר, ולכתוב במילים שלך את הרעיונות המרכזיים בכמה משפטים.',prac:'לענות בכתב על שלוש שאלות בלי להסתכל, ואז להשלים מה שחסר.',exam:'שאלה אחת ממבחן קודם, בתשובה מלאה ועל שעון.',light:'להסביר את הנושא בקול, כאילו לחבר, ולבדוק מה שכחת.',sim:'חצי מבחן ישן על שעון, בתשובות מלאות. בסוף משווים לחומר.'}};
let S=copy(DEF),off=0,open=null,ref=null,ready=false,timer=0,busy=false,again=false,view='today',sel='',step=0,ed=null,stale=false,R=null,err='',seq=0;
const uid=p=>p+Date.now().toString(36)+(seq++).toString(36);
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const pd=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)},add=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return iso(d)};
const diff=(a,b)=>Math.round((pd(b)-pd(a))/864e5),hm=m=>{m=(m+1440)%1440;return String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0')},mt=v=>{const m=/^(\d\d):(\d\d)/.exec(v||'');return m?+m[1]*60+ +m[2]:null};
const hr=m=>(Math.round(m/6)/10)+' ש׳',dm=d=>`<bdi>${pd(d).getDate()}.${pd(d).getMonth()+1}</bdi>`,wd=d=>pd(d).getDay(),sun=s=>add(s,-wd(s)),nowMin=()=>{const n=new Date();return n.getHours()*60+n.getMinutes()},today=()=>iso(new Date());
const url=u=>/^https?:\/\//.test(u||'')?u:'';
const course=i=>S.courses.find(c=>c.id===i),cn=i=>(course(i)||{}).n||'קורס שנמחק',col=c=>(CFG.colors||{})[c&&c.id]||PAL[(c&&c.col||0)%PAL.length],cs=i=>`style="--c:${col(course(i))}"`;
/* one day: shift or fixed job, day off, classes */
const day=d=>S.days[d]||{};
const shf=d=>{const D=day(d);if(S.wm==='shift')return D.shift||null;return S.wm==='fixed'&&S.job.days.includes(wd(d))&&!D.nw?{n:'עבודה',s:S.job.s,e:S.job.e}:null};
const isOff=d=>day(d).off??S.offd.includes(wd(d)),cls=d=>S.classes.filter(c=>c.w===wd(d)),att=d=>day(d).att??S.attDef;
const span=x=>x?[x.s,x.e<=x.s?x.e+1440:x.e]:null,isPat=x=>CFG.patrol&&(/סייר/.test(x.n)||span(x)[1]-x.s>=690);
const examsOn=d=>S.courses.filter(c=>c.exam===d),examOn=d=>examsOn(d)[0];

/* free time -> study slots */
function gen(d,promo){
  const pv=span(shf(add(d,-1))),pe=pv?pv[1]-1440:-1,after=pe>=120,nx=shf(add(d,1)),sh=shf(d),sp=span(sh),seg=[];
  const ws=after?Math.max(pe+480,840):S.ws,we=nx&&nx.s<=420?Math.min(1230,S.we):S.we;let free=[];
  if(!isOff(d)){ if(sp){free.push([ws,sp[0]-(sp[0]>=1080?180:90),0]);if(sp[1]<we)free.push([sp[1]+(sp[1]-sp[0]>=690?120:90),we,1])}else free.push([ws,we,0]);
    const cut=(a,b)=>{free=free.flatMap(([x,y,t])=>b<=x||a>=y?[[x,y,t]]:[[x,a,t],[b,y,t]])};cut(780,840);
    if(att(d))cls(d).forEach(c=>cut(c.s-45,c.e+60));
    free.forEach(f=>seg.push([...f,0]))}
  const wr=sp?(isPat(sh)?S.patrol:S.work):0;if(wr)seg.push([sp[0]+15,sp[1]-15,0,1]);
  const pk={m:[9,13],n:[12,17],e:[17,21.5],x:[20,24]}[S.peak]||[9,13],late=S.peak==='x'?24:S.peak==='e'?22:20,out=[];
  for(const[a,b,tired,wk]of seg){let t=a,sum=0;while(b-t>=45){const h=t/60;
    let ty='prac';
    if(wk){ // most of a shift is study time: new material early in it, light after 01:00 or after 7 hours
      if(h>=25||sum>=420||(after&&h<16))ty='light';else if(!after&&(sp[0]>=720?t-sp[0]<180&&h<21.5:h>=pk[0]&&h<pk[1]))ty='new'}
    else if(promo&&b-t>=60&&!after){ty='new';promo=false} // a work day with no sharp hours free: the first free slot takes the new material
    else if(h>=late||(after&&h<16))ty='light';else if(h>=pk[0]&&h<pk[1]&&!after&&!tired&&b-t>=60)ty='new';
    const l=ty==='light'?45:ty==='new'?Math.min(100,b-t):Math.min(75,Math.floor((b-t)/15)*15); // room for a full recorded lecture, 2 x 50 min
    out.push({d,s:t,l,ty,wk:!!wk,key:d+'|'+t});sum+=l;t+=l+(wk&&wr<1?90:15)}}
  return{out:out.sort((x,y)=>x.s-y.s),dry:!!sp&&!wr&&!after}}
function slots(d){
  let{out,dry}=gen(d);if(dry&&!out.some(x=>x.ty==='new'))out=gen(d,true).out;
  const ex=examOn(d);if(ex){const e=(ex.et||540)+300;return out.filter(x=>x.s>=e).map(x=>({...x,ty:x.ty==='new'?'prac':x.ty,l:Math.min(75,x.l)}))} // exam day: nothing before it, rest after it
  return out}
function pick(d,done){
  const T=today();if(d<T)return[];const all=slots(d),work=all.some(x=>x.wk);
  // on a shift day the shift is the study time; at home at most one new-material block
  const home=all.find(x=>!x.wk&&x.ty==='new');let a=all.filter(x=>!work||x.wk||x===home).filter(x=>!S.skip.includes(x.key)&&!done.some(e=>e.s<x.s+x.l&&x.s<e.s+e.l));
  if(d===T)a=a.filter(x=>x.s+x.l>nowMin()+10);
  let n=0;a.forEach(x=>{if(x.ty==='new'){n++;x.p=n===1?0:2;if(n>(S.load<=180?1:2)){x.l=Math.min(75,x.l);x.ty='prac';x.p=3.5}}else x.p=x.ty==='light'?4:x.wk?1:x.s<840?3.5:3;if(S.pins[x.key])x.p=-1});
  let cap=(examOn(d)?120:work?100:shf(d)?S.loadW??S.load:S.load)-done.reduce((q,e)=>q+e.l,0);
  return[...a].sort((x,y)=>x.p-y.p||x.s-y.s).filter(x=>{const q=x.p===2?75:x.l;if(x.wk)return true;if(q<=cap){cap-=q;return true}if(cap>=45&&x.p>=0){x.l=Math.floor(cap/5)*5;cap=0;return true}return false}).sort((x,y)=>x.s-y.s)}
const weight=(c,ts,d)=>{if(!ts.length||c.exam&&c.exam<d)return 0;const left=ts.reduce((a,t)=>a+3-t.st,0)/(ts.length*3),x=c.exam?diff(d,c.exam):99;return(c.cr||1)*(.6+.2*c.d)*(.7+.6*left)*(x<=7?2:x<=14?1.5:1)};
const warn=(d,c)=>{const a=c.et||540,t=span(shf(d)),y=span(shf(add(d,-1)));
  if(t&&t[0]<a+240&&t[1]>a-60)return' העבודה מתנגשת עם המבחן, צריך להחליף או לקחת חופש.';if(y&&y[1]>1320)return' יש משמרת לילה לפני המבחן, כדאי להחליף אותה.';return''};
const simT=c=>{const x=(CFG.sim||{})[c.id];return{id:'sim',n:'סימולציה, חצי מבחן על שעון',st:3,u:x&&x.u||c.simu||''}};

/* simulate from this week up to week `upto`; ex[c] = how the course stands on its exam day if the plan is kept */
function plan(upto){
  const T=today(),w0=sun(T),end={},sims={},sim={},rec={},ex={},hrs={};S.courses.forEach(c=>{sim[c.id]=c.tp.map(t=>({...t}));rec[c.id]=c.rec&&+c.rec.n||0;hrs[c.id]=0});let res;
  for(let w=Math.min(0,upto);w<=upto;w++){const st=add(w0,w*7),days=[],W={},got={};
    S.courses.forEach(c=>{W[c.id]=weight(c,sim[c.id],st<T?T:st);got[c.id]=0});const sw=Object.values(W).reduce((a,b)=>a+b,0)||1;
    for(let i=0;i<7;i++){const d=add(st,i),done=S.log.filter(e=>e.d===d);done.forEach(e=>got[e.c]=(got[e.c]||0)+e.l);days.push({d,done,sl:pick(d,done)})}
    const doneBy={...got},sumD=Object.values(got).reduce((a,b)=>a+b,0),load=x=>x.sl.reduce((q,s)=>q+s.l,0);
    if(S.week){let tot=sumD+days.reduce((a,x)=>a+load(x),0); // weekly goal: drop the least important slots, from the fullest days first
      while(tot>S.week){let b=null;for(const x of days)for(const s of x.sl)if(s.p>=0&&(!b||s.p>b.s.p||s.p===b.s.p&&load(x)>load(b.x)))b={x,s};if(!b)break;
        const over=tot-S.week;if(b.s.l-over>=45){b.s.l-=over;break}b.x.sl.splice(b.x.sl.indexOf(b.s),1);tot-=b.s.l}}
    const tot=sumD+days.reduce((a,x)=>a+load(x),0);
    for(const x of days){const cnt={},used=new Set;let last='';
      S.courses.forEach(c=>{if(c.exam===x.d)ex[c.id]={un:sim[c.id].filter(t=>!t.st).length,op:sim[c.id].filter(t=>t.st<3).length,h:hrs[c.id]}});
      x.done.forEach(e=>{cnt[e.c]=(cnt[e.c]||0)+1;used.add(e.c+e.t)});const cl=cls(x.d).flatMap(c=>c.cs||[]);
      for(const s of x.sl){let best=null;const pin=S.pins[s.key],pc=pin&&course(pin.c),pt=pc&&(pin.t==='sim'?simT(pc):sim[pc.id].find(t=>t.id===pin.t));
        if(pt)best={c:pc,t:pt,ty:pt.id==='sim'?'prac':!pt.st?'new':s.ty==='light'?'light':'prac'};
        else for(const ty of s.ty==='new'?['new','prac','light']:s.ty==='prac'?['prac','light']:['light','prac']){
          for(const c of S.courses){if(!W[c.id]||(c.exam&&c.exam<=x.d))continue;const ts=sim[c.id],ex=c.exam?diff(x.d,c.exam):99;let t=null,due=0;
            const near=c.exam&&!S.courses.some(o=>o.exam&&o.exam>x.d&&o.exam<c.exam),foc=near&&ex<=5?2:near&&ex<=10?.5:0; // the next exam takes over in its last days
            if(ty!=='light'&&ex<=10&&s.l>=75&&!S.courses.some(o=>o!==c&&o.exam&&diff(x.d,o.exam)>0&&diff(x.d,o.exam)<=2)&&!used.has(c.id+'sim')&&!(sims[c.id]&&diff(sims[c.id],x.d)<(ex<=5?2:3)))t=simT(c);
            else if(ty==='new'){if(ex<=10||used.has(c.id+'new')||(c.rec&&rec[c.id]&&s.l<90))continue;t=ts.find(q=>!q.st)}
            else{const el=ts.filter(q=>(q.st||q.part)&&(ty==='light'||q.st<3||ex<=10)&&q.ld!==x.d&&!used.has(c.id+q.id));
              const f=q=>q.ld&&diff(q.ld,x.d)<=3&&q.st<2?0:1;el.sort((a,b)=>f(a)-f(b)||(a.last||'').localeCompare(b.last||''));t=el[0];
              if(t&&t.ld&&t.st<2&&diff(t.ld,x.d)<=3)due=.35;
              if(!t&&ty==='prac'&&ts.every(q=>q.st===3)&&!used.has(c.id+'sim'))t=simT(c)}
            if(!t)continue;const want=W[c.id]/sw*tot||1;
            const sc=(want-got[c.id])/want+(ty==='new'&&cl.includes(c.id)?.25:0)+due+foc-(foc===2?.12:.6)*(cnt[c.id]||0)-(last===c.id&&foc<2?.3:0);
            if(!best||sc>best.sc)best={sc,c,t,ty:t.id==='sim'?'prac':ty}}
          if(best)break}
        if(!best)continue;const{c,t,ty}=best;Object.assign(s,{pin:!!pt,vid:ty==='new'&&!!c.rec&&!(+c.rec.of&&rec[c.id]>+c.rec.of),rn:ty==='new'?rec[c.id]:0,c:c.id,t:t.id,tn:t.n,ty,stg:t.st,h:t.h||1});
        if(!s.vid&&t.id!=='sim')s.l=Math.min(s.l,75);got[c.id]+=s.l;hrs[c.id]+=s.l;cnt[c.id]=(cnt[c.id]||0)+1;used.add(c.id+t.id);last=c.id;if(t.id==='sim'){sims[c.id]=x.d;continue}
        if(ty==='new'){used.add(c.id+'new');t.ld=x.d;if(rec[c.id])rec[c.id]++;if((t.h||1)>1){t.h--;t.part=1}else t.st=1;if(sim[c.id].every(q=>q.st))end[c.id]=x.d}
        else if(ty==='prac'&&t.st&&t.st<3)t.st++;t.last=x.d}
      x.sl=x.sl.filter(s=>s.c)}
    res={end,ex,days,got,doneBy,W,sw,tot,st}}
  return res}

/* the words of a block: what to do, and answers that match exactly that */
const tt=b=>b.vid?(b.rn?`הקלטה ${b.rn}: `:'הקלטה: ')+b.tn:b.tn,stage=b=>b.t==='sim'?'sim':b.ty==='new'?'learn':b.ty==='light'?'light':b.stg>=2?'exam':'prac';
const LAB={learn:'חומר חדש',prac:'תרגול',exam:'שאלות מבחן',light:'חזרה קלה',sim:'סימולציה'};
function info(b){const c=course(b.c)||{tp:[]},t=c.tp.find(t=>t.id===b.t)||{},k=((CFG.tasks||{})[b.c]||{})[b.t],g=GEN[c.k]||GEN.calc,s=stage(b);
  if(s==='sim'){const x=(CFG.sim||{})[b.c];return{txt:x?x.txt:g.sim,links:[[x&&x.u||c.simu,'פתח סימולציה']]}}
  const own=k&&k[s]||g[s],txt=(b.vid?'צופים בהרצאה, ועוצרים לפני כל דוגמה כדי לנסות לבד. ':'')+(b.vid&&k?'מה לקחת ממנה: ':'')+own;
  const q=[t.u,k?'פתח שאלות':'פתח את החומר'],m=[k&&k.sum,'פתח סיכום'];return{txt,note:t.note,links:s==='learn'||s==='light'?[m,q]:[q,m]}}
function answers(b){const s=stage(b);
  if(s==='learn'){const more=b.h>1;return b.vid?[[1,'סיימתי את ההקלטה'],[0,'עצרתי באמצע']]:[[1,more?'סיימתי את החלק הזה':'הבנתי, אפשר לתרגל'],[0,'עוד לא הבנתי']]}
  if(s==='prac')return b.stg?[[1,'הולך לי, לעבור לשאלות מבחן'],[0,'צריך עוד תרגול']]:[[0,'תרגלתי']];
  if(s==='exam')return b.stg>=3?[[0,'פתרתי']]:[[1,'פתרתי לבד, לסגור נושא'],[0,'עוד לא לבד']];
  return s==='sim'?[[0,'עשיתי את הסימולציה']]:[[0,'חזרתי על זה']]}
function acts(b,w){const i=info(b),id=w+b.key.replace('|','-');
  return`<p class="do">${esc(i.txt)}</p>${i.note?`<p class="do"><b>הערה שלי:</b> ${esc(i.note)}</p>`:''}${i.links.some(l=>url(l[0]))?`<div class="lks">${i.links.filter(l=>url(l[0])).map(l=>`<a href="${esc(l[0])}" target="_blank" rel="noopener">${l[1]}</a>`).join('')}</div>`:''}
  <div data-box><div class="row acts">${answers(b).map(([a,n],j)=>`<button class="${j?'':'main'}" data-a="${a?'ok':'more'}" data-k="${b.key}">${n}</button>`).join('')}</div>
  <details class="more" id="mo${id}"><summary>זמן אחר, נושא אחר או דילוג</summary><div class="row"><label class="inl">למדתי <input type="number" id="mn${id}" min="5" max="600" step="5" value="${b.l}" data-keep> דקות</label>
  <label class="inl">להחליף ל <select id="sw${id}" data-pin="${b.key}"><option value="">${b.pin?'בחירת התכנית':'נושא אחר'}</option>${S.courses.map(c=>`<optgroup label="${esc(c.n)}">${[...c.tp,{id:'sim',n:'סימולציה'}].map(t=>`<option value="${esc(c.id+'|'+t.id)}" ${b.pin&&b.c===c.id&&b.t===t.id?'selected':''}>${esc(t.n)}</option>`).join('')}</optgroup>`).join('')}</select></label><button data-a="skip" data-k="${b.key}">לא עכשיו</button></div></details></div>`}
const blk=b=>`<div class="it"><time>${b.x?'':`<bdi>${hm(b.s)}</bdi>`}<small>${hr(b.l)}${b.wk?', בעבודה':''}</small></time>`+(b.dn?`<div class="b done"><div><b>${esc(cn(b.c))}</b><br>${esc(b.tn)}</div><button data-undo="${esc(b.id)}">בטל</button></div>`:
  `<button class="b ${b.ty}" ${cs(b.c)} id="bl${b.key}" data-open="${b.key}" aria-expanded="${open===b.key}"><b>${esc(cn(b.c))}</b><span>${esc(tt(b))}</span><span>${LAB[stage(b)]}${b.pin?', בחירה שלך':''}</span></button>${open===b.key?`<div class="det">${acts(b,'w')}</div>`:''}`)+'</div>';
/* the week as a timetable: a column per day, blocks placed by the clock */
function grid(N,sel){const T=today();let lo=1440,hi=0;const see=(a,b)=>{lo=Math.min(lo,a);hi=Math.max(hi,b)};
  const D=N.days.map(x=>{const sh=span(shf(x.d)),ev=[...x.done.map(e=>({...e,dn:1})),...x.sl],ex=examsOn(x.d),cl=att(x.d)?cls(x.d):[];ev.forEach(e=>see(e.s,e.s+e.l));if(sh)see(sh[0],Math.min(1440,sh[1]));cl.forEach(c=>see(c.s,c.e));ex.forEach(c=>see(c.et||540,(c.et||540)+180));return{x,sh,ev,ex,cl}});
  if(lo>=hi){lo=540;hi=1320}lo=Math.floor(lo/60)*60;hi=Math.ceil(hi/60)*60;const at=(a,b)=>`top:calc(var(--h)*${(a-lo)/60});height:calc(var(--h)*${(Math.min(b,hi)-a)/60})`,n=(hi-lo)/60,nm=nowMin();
  return`<div class="tt" style="--n:${n}"><span></span>${D.map(({x})=>`<button class="hd ${x.d===T?'now':''} ${x.d===sel?'on':''}" id="${sel?'hw':'ht'}${x.d}" data-day="${x.d}" aria-label="יום ${DN[wd(x.d)]} ${pd(x.d).getDate()}.${pd(x.d).getMonth()+1}"><b class="l">${DN[wd(x.d)]}</b><b class="sm">${'אבגדהוש'[wd(x.d)]}׳</b><span>${pd(x.d).getDate()}.${pd(x.d).getMonth()+1}</span></button>`).join('')}
  <div class="hrs" aria-hidden="true">${Array.from({length:Math.ceil(n/3)},(_,i)=>i?`<span style="top:calc(var(--h)*${i*3})">${(lo/60+i*3)%24}</span>`:'').join('')}</div>
  ${D.map(({x,sh,ev,ex,cl})=>`<div class="dc ${x.d<T?'past':''}">${sh&&sh[0]<hi?`<div class="sh" style="${at(sh[0],sh[1])}"></div>`:''}${cl.map(c=>`<div class="sh" style="${at(c.s,c.e)}" title="${esc(c.n)}"></div>`).join('')}${isOff(x.d)&&!ev.length?'<div class="off">חופש</div>':''}
   ${ex.map(c=>`<button class="ev exm" data-day="${x.d}" style="${at(c.et||540,(c.et||540)+180)}"><b>מבחן</b><span>${esc(c.n)}</span></button>`).join('')}
   ${ev.sort((a,b)=>a.s-b.s).map(e=>`<button class="ev ${e.dn?'done':e.ty} ${e.l<60?'tiny':''}" data-day="${x.d}" ${e.dn?'':`data-ev="${e.key}"`} style="--c:${col(course(e.c))};${at(e.s,e.s+e.l)}" aria-label="${esc(`${DN[wd(x.d)]} ${hm(e.s)}, ${cn(e.c)}, ${e.dn?e.tn:tt(e)}`)}"><b>${esc(cn(e.c))}</b><span>${esc(e.dn?e.tn:tt(e))}</span></button>`).join('')}
   ${x.d===T&&nm>lo&&nm<hi?`<div class="nl" style="top:calc(var(--h)*${(nm-lo)/60})"></div>`:''}</div>`).join('')}</div>`}
const KEY='<div class="row key"><span><i class="new"></i>חומר חדש</span><span><i class="prac"></i>תרגול</span><span><i class="light"></i>חזרה קלה</span><span><i class="done"></i>נעשה</span><span><i style="background:repeating-linear-gradient(135deg,var(--mute) 0 2px,transparent 2px 5px)"></i>עבודה ושיעורים</span></div>';
const seg=c=>`<div class="seg" aria-hidden="true">${[...c.tp].sort((a,b)=>b.st-a.st).map(t=>`<i class="s${t.st}"></i>`).join('')}</div>`;

/* screens */
const IC={today:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',week:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',exams:'<path d="M5 21V4h13l-3 4 3 4H5"/>',topics:'<path d="M4 5h11M4 12h11M4 19h11M19 5l0 0M19 12l0 0M19 19l0 0"/>',setup:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'};
const VIEWS=[['today','היום'],['week','שבוע'],['exams','מבחנים'],['topics','חומר'],['setup','הגדרות']];
function go(v){view=VIEWS.some(x=>x[0]===v)?v:'today';open=null;ed=null;draw();scrollTo(0,0);}
function hold(){const a=document.activeElement,id=a&&a!==document.body&&a.id,kv=[...document.querySelectorAll('[data-keep]')].filter(e=>e.id&&e.value!==e.defaultValue).map(e=>[e.id,e.value]);
  const op=[...document.querySelectorAll('details[id]')].map(e=>[e.id,e.open]);
  if(id&&/^(INPUT|TEXTAREA)$/.test(a.tagName)&&!/checkbox|radio/.test(a.type))kv.push([id,a.value]);
  return()=>{op.forEach(([i,o])=>{const e=$(i);if(e)e.open=o});kv.forEach(([i,v])=>{const e=$(i);if(e)e.value=v});const e=id&&$(id);if(e&&document.activeElement!==e)e.focus({preventScroll:true})}}
function draw(){
  stale=false;const back=hold(),wiz=CFG.onboard&&!S.setup;
  document.body.classList.toggle('home',!wiz&&view==='today');$('ttl').textContent=S.title||CFG.title;$('nav').hidden=wiz;
  for(const v of['wizard','today','week','exams','topics','setup'])$('v-'+v).hidden=wiz?v!=='wizard':v!==view;
  $('nav').innerHTML=VIEWS.map(([v,n])=>`<button id="nv-${v}" data-go="${v}" ${v===view?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${IC[v]}</svg>${n}</button>`).join('');
  if(wiz)wizard();else{R=plan(off);({today:dToday,week:dWeek,exams:dExams,topics:dTopics,setup:dSetup})[view]()}
  back()}
const left=c=>{const n=diff(today(),c.exam);return n>1?`<b class="d">${n}</b> ימים`:n===1?'<b class="d">מחר</b>':n===0?'<b class="d">היום</b>':'עבר'};
const byDate=()=>S.courses.filter(c=>c.exam&&c.exam>=today()).sort((a,b)=>a.exam<b.exam?-1:1);
function dToday(){const T=today(),N=off?plan(0):R;let nx=null;for(const x of N.days)for(const s of x.sl)if(!nx)nx=s;
  document.body.style.setProperty('--c',nx?col(course(nx.c)):'#141a26');
  $('nowBox').innerHTML=nx?`<p class="when">${nx.d===T?(nx.s<=nowMin()?'עכשיו':'הבא היום'):'הבא, ביום '+DN[wd(nx.d)]} <bdi>${hm(nx.s)}–${hm(nx.s+nx.l)}</bdi>${nx.wk?' בעבודה':''}, ${LAB[stage(nx)]}</p><p class="big">${esc(cn(nx.c))}</p><p class="sub">${esc(tt(nx))}</p>${acts(nx,'n')}`:`<p class="big">${S.courses.some(c=>c.tp.length)?'סיימת את מה שתוכנן השבוע':'עוד אין נושאים לשבץ'}</p><p class="sub">${S.courses.some(c=>c.tp.length)?'את השבוע הבא רואים במסך "שבוע".':'מוסיפים נושאים במסך "חומר".'}</p>`;
  const ex=byDate(),dn=Object.values(N.doneBy).reduce((a,b)=>a+b,0);
  $('todayBox').innerHTML=`<section class="w"><div class="row" style="margin-bottom:14px"><h2>השבוע שלי</h2><span class="m">נעשו ${hr(dn)} מתוך ${hr(N.tot)}</span></div>${grid(N)}${KEY}</section>${ex.length?`<div class="band" style="--k:${ex.length}">${ex.map(c=>`<button data-go="exams" ${cs(c.id)}><b>${diff(T,c.exam)}</b><span>${diff(T,c.exam)===1?'יום':'ימים'}</span><span class="n">${esc(c.n)}</span></button>`).join('')}</div>`:''}`;
  const lc=$('lc').value;$('lc').innerHTML=S.courses.map(c=>`<option value="${esc(c.id)}">${esc(c.n)}</option>`).join('');if(course(lc))$('lc').value=lc;fillT()}
const exam=(d,c)=>`<div class="ex" ${cs(c.id)}><b>מבחן: ${esc(c.n)}</b> <bdi>${hm(c.et||540)}</bdi>${warn(d,c)}</div>`;
function dWeek(){const T=today();
  $('wkT').textContent=off===0?'השבוע':off===1?'השבוע הבא':`שבוע ${pd(R.st).getDate()}.${pd(R.st).getMonth()+1}`;
  $('wkS').textContent=`${hr(R.tot)} למידה, מתוכן ${hr(Object.values(R.doneBy).reduce((a,b)=>a+b,0))} כבר נעשו.`+(S.wm==='shift'&&!R.days.some(x=>shf(x.d))?' לא הוזנו משמרות לשבוע הזה.':'')+(R.days.some(x=>isOff(x.d))?'':' עוד לא סומן יום חופש.');
  const L=shLine();if(L)$('wkS').insertAdjacentHTML('beforeend','<br>'+esc(L));
  if(!R.days.some(x=>x.d===sel))sel=off===0?T:R.st;
  const x=R.days.find(x=>x.d===sel),D=day(sel),w=wd(sel),c=cls(sel),s=D.shift,known=s&&Object.keys(SH).find(n=>SH[n][0]===s.s&&SH[n][1]===s.e),of=isOff(sel),all=[...x.done.map(e=>({...e,dn:1})),...x.sl].sort((a,b)=>a.s-b.s);
  $('week').innerHTML=asks()+grid(R,sel)+KEY+`<div class="dayp"><h3>יום ${DN[w]} ${dm(sel)}</h3><div class="row" style="margin-top:12px">
    ${S.wm==='shift'?`<select id="sh${sel}" data-sh="${sel}" aria-label="משמרת"><option value="">בלי משמרת</option>${Object.keys(SH).map(n=>`<option value="${n}" ${n===known?'selected':''}>${n} ${hm(SH[n][0])}–${hm(SH[n][1])}</option>`).join('')}<option value="cust" ${s&&!known?'selected':''}>שעות אחרות</option></select>${s&&!known?`<input type="time" id="ss${sel}" data-ss="${sel}" value="${hm(s.s)}" aria-label="התחלה"><input type="time" id="se${sel}" data-se="${sel}" value="${hm(s.e)}" aria-label="סיום">`:''}`:''}
    <button id="of${sel}" data-off="${sel}" aria-pressed="${of}">יום חופש</button>${S.wm==='fixed'&&S.job.days.includes(w)?`<button id="nw${sel}" data-nw="${sel}" aria-pressed="${!D.nw}">עובד</button>`:''}${c.length?`<button id="at${sel}" data-att="${sel}" aria-pressed="${!!att(sel)}">הולך לשיעורים</button><span class="m">${c.map(c=>`${esc(c.n)} <bdi>${hm(c.s)}–${hm(c.e)}</bdi>`).join(', ')}</span>`:''}</div>
    <div class="ag">${examsOn(sel).map(c=>exam(sel,c)).join('')}${all.map(blk).join('')||`<p class="m">${of?'חופש. בלי למידה.':sel<T?'לא סומנה למידה ביום הזה.':'אין זמן פנוי מתאים. מנוחה.'}</p>`}</div></div>`}
/* a shift that was changed by hand here and then changed in the schedule too: the user decides */
const asks=()=>Object.keys(conf).sort().map(d=>`<div class="ask"><div><b>יום ${DN[wd(d)]} ${dm(d)}: המשמרת השתנתה בסידור</b><br>בסידור: <bdi>${esc(shTxt(conf[d]))}</bdi><br>אצלך: <bdi>${esc(shTxt(day(d).shift))}</bdi></div><div class="row"><button class="main" data-take="${d}">לפי הסידור</button><button data-mine="${d}">להשאיר את שלי</button></div></div>`).join('');
/* readiness: a topic counts 35% once learned, 70% once practised, 100% when closed */
const READY=[0,.35,.7,1];
function forecast(c,E){const T=today(),un=c.tp.filter(t=>!t.st).length;if(!c.tp.length)return'עוד אין נושאים בקורס הזה.';if(!c.exam)return'בלי תאריך מבחן אין תחזית.';if(c.exam<T)return'המבחן עבר. לקראת מועד ב מעדכנים כאן את התאריך.';
  const x=E.ex[c.id];if(!x)return'';const f=x.un===1?'נושא אחד לא ייכנס':`${x.un} נושאים לא ייכנסו`;
  if(x.un)return`<b>לא בקצב.</b> ${f} לפני המבחן. אפשר להוסיף שעות, להעלות את הקושי, או להוריד נושא פחות חשוב.`;
  const e=E.end[c.id],g=e?diff(e,c.exam):99,h=`עד המבחן מתוכננות עוד ${hr(x.h)}.`;
  if(un&&e)return`<b>${g<14?'צפוף':'בקצב'}.</b> החומר החדש נגמר ב-${dm(e)}, ונשארים ${g} ימים לתרגול. ${h}`;
  return`כל החומר נלמד. ${x.op?`${x.op===1?'נושא אחד עוד לא יהיה סגור':x.op+' נושאים עוד לא יהיו סגורים'} ביום המבחן.`:'לפי התכנית כל הנושאים ייסגרו לפני המבחן.'} ${h}`}
const diffSel=c=>`<label>קושי<select id="d${c.id}" data-c="${esc(c.id)}" data-f="d" data-n>${HARD.map((n,i)=>`<option value="${i+1}" ${c.d==i+1?'selected':''}>${n}</option>`).join('')}</select></label>`;
const dateIn=c=>`<label>תאריך מבחן<input type="date" id="x${c.id}" data-c="${esc(c.id)}" data-f="exam" value="${esc(c.exam)}"></label><label>שעה<input type="time" id="xt${c.id}" data-c="${esc(c.id)}" data-f="et" value="${hm(c.et||540)}"></label>`;
function dExams(){const T=today(),last=S.courses.reduce((m,c)=>c.exam>m?c.exam:m,T),E=plan(Math.min(40,Math.ceil((diff(sun(T),last)+1)/7))),N=off?plan(0):R,ord=[...S.courses].sort((a,b)=>(a.exam&&a.exam>=T?a.exam:'9'+a.exam)<(b.exam&&b.exam>=T?b.exam:'9'+b.exam)?-1:1);
  $('exams').innerHTML=ord.map(c=>{const n=c.tp.length||1,q=i=>c.tp.filter(t=>t.st===i).length,r=Math.round(c.tp.reduce((a,t)=>a+READY[t.st],0)/n*100);
    return`<div class="exam" ${cs(c.id)}><div class="cnt">${c.exam?left(c).replace('class="d"',''):'בלי תאריך'}</div><div><h3>${esc(c.n)}, מוכנות ${r}%</h3><p class="m">${c.exam?`יום ${DN[wd(c.exam)]} ${dm(c.exam)} בשעה <bdi>${hm(c.et||540)}</bdi>`:''}${c.exam&&c.exam>=T?warn(c.exam,c):''}</p>
    ${seg(c)}<p class="m">${q(3)} סגורים, ${q(2)} בשאלות מבחן, ${q(1)} בתרגול, ${q(0)} עוד לא נלמדו${c.rec&&+c.rec.n&&+c.rec.of>=+c.rec.n?`. נשארו ${c.rec.of-c.rec.n+1} הקלטות`:''}</p><p class="st">${forecast(c,E)}</p>
    <p class="m st">השבוע: ${hr(N.got[c.id]||0)}, ${Math.round((N.W[c.id]||0)/N.sw*100)}% מהזמן. נעשו ${hr(N.doneBy[c.id]||0)}.</p><details id="xe${c.id}" class="more"><summary>שינוי תאריך או קושי</summary><div class="set">${dateIn(c)}${diffSel(c)}</div></details></div></div>`}).join('')||'<p>עוד אין קורסים. מוסיפים במסך "חומר".</p>'}
function dTopics(){
  $('topics').innerHTML=S.courses.map(c=>{const e=ed===c.id,T=(CFG.tasks||{})[c.id]||{};return`<details id="dt${c.id}" ${cs(c.id)} ${e?'open':''}><summary><span class="hdr"><bdi>${esc(c.n)}</bdi><small><bdi>${c.tp.filter(t=>t.st).length} מתוך ${c.tp.length} נלמדו</bdi></small></span>${seg(c)}</summary>
  <div class="row" style="margin-block:12px 8px"><button id="ed${c.id}" data-ed="${esc(c.id)}" class="${e?'main':''}">${e?'סיום עריכה':'עריכת הקורס והנושאים'}</button>${c.rec?`<label class="inl">ההקלטה הבאה <input type="number" min="1" max="999" id="rn${c.id}" data-r="n" data-c="${esc(c.id)}" value="${+c.rec.n||''}"></label><label class="inl">מתוך <input type="number" min="1" max="999" id="ro${c.id}" data-r="of" data-c="${esc(c.id)}" value="${+c.rec.of||''}"></label>`:''}</div>
  ${e?`<div class="set">${cFields(c)}</div>${c.tp.map((t,i)=>{const k=esc(c.id+'|'+t.id),g=c.id+t.id;return`<div class="te"><label>שם הנושא<input id="tn${g}" data-t="${k}" data-f="n" value="${esc(t.n)}"></label><label>קישור לחומר<input id="tu${g}" data-t="${k}" data-f="u" value="${esc(t.u)}" placeholder="https://" dir="ltr"></label><label>שיעורים שנשארו<input type="number" min="1" max="20" id="th${g}" data-t="${k}" data-f="h" data-n value="${t.h||1}"></label><label class="full">הערה שלי, תופיע בכל קטע של הנושא<input id="to${g}" data-t="${k}" data-f="note" value="${esc(t.note)}"></label><div class="row full"><button data-up="${k}" ${i?'':'disabled'}>העלה</button><button data-del="${k}">מחק נושא</button></div></div>`}).join('')}
  <div class="te"><label class="full">להוסיף נושאים, אחד בכל שורה<textarea id="ad${c.id}" rows="3" data-keep></textarea></label><div class="row full"><button data-add="${esc(c.id)}" class="main">הוסף נושאים</button>${c.rec?`<button data-rec="${esc(c.id)}">אני לא לומד מהקלטות</button>`:`<button data-rec="${esc(c.id)}">אני לומד מהרצאות מוקלטות</button>`}<button data-delc="${esc(c.id)}">מחק קורס</button></div></div>`
  :c.tp.map((t,i)=>`<div class="t"><span>${url(t.u)?`<a href="${esc(t.u)}" target="_blank" rel="noopener">${esc(t.n)}</a>`:esc(t.n)}${T[t.id]&&T[t.id].sum?` <a class="m" href="${esc(T[t.id].sum)}" target="_blank" rel="noopener">סיכום</a>`:''}${t.note?`<br><span class="m">${esc(t.note)}</span>`:''}</span>${stSel(c,t)}<button data-up="${esc(c.id+'|'+t.id)}" ${i?'':'disabled'}>הקדם</button></div>`).join('')||'<p class="m">עוד אין נושאים. לוחצים על "עריכת הקורס והנושאים".</p>'}</details>`}).join('')+'<div class="row gap"><button data-newc>הוסף קורס</button></div>'}
const stSel=(c,t)=>`<select id="ts${c.id}${t.id}" data-t="${esc(c.id+'|'+t.id)}" data-f="st" data-n aria-label="מצב: ${esc(t.n)}">${ST.map((n,j)=>`<option value="${j}" ${t.st===j?'selected':''}>${n}</option>`).join('')}</select>`;
const cFields=c=>`<label>שם הקורס<input id="cn${c.id}" data-c="${esc(c.id)}" data-f="n" value="${esc(c.n)}"></label><label>נקודות זכות<input type="number" min="0.5" max="20" step="0.5" id="cr${c.id}" data-c="${esc(c.id)}" data-f="cr" data-n value="${c.cr}"></label>${diffSel(c)}${CFG.tasks&&CFG.tasks[c.id]?'':`<label>סוג הקורס<select id="ck${c.id}" data-c="${esc(c.id)}" data-f="k">${Object.entries(KIND).map(([k,n])=>`<option value="${k}" ${(c.k||'calc')===k?'selected':''}>${n}</option>`).join('')}</select></label>`}${dateIn(c)}`;
const opt=(v,o)=>{const l=o.slice();if(!l.some(x=>x[0]===v))l.push([v,hr(v||0)]);return l.map(([a,n])=>`<option value="${a??''}" ${a===v?'selected':''}>${n}</option>`).join('')};
const HL=[[60,'שעה'],[90,'שעה וחצי'],[120,'שעתיים'],[180,'3 שעות'],[240,'4 שעות'],[300,'5 שעות'],[400,'6.5 שעות'],[480,'8 שעות']],FR=[[1,'רוב הזמן'],[.5,'בערך חצי'],[0,'לא']];
const dayBtns=(k,a)=>`<div class="row">${DN.map((n,i)=>`<button id="${k}${i}" data-dy="${k}|${i}" aria-pressed="${a.includes(i)}">${n}</button>`).join('')}</div>`;
const timeIn=(p,v,n)=>`<label>${n}<input type="time" id="s-${p}" data-s="${p}" data-tm value="${v>=1440?'23:59':hm(v)}"></label>`;
const fWork=()=>`<h3>עבודה</h3><div class="set"><label>איך אני עובד<select id="s-wm" data-s="wm"><option value="none" ${S.wm==='none'?'selected':''}>לא עובד</option><option value="fixed" ${S.wm==='fixed'?'selected':''}>שעות קבועות</option><option value="shift" ${S.wm==='shift'?'selected':''}>משמרות שמשתנות</option></select></label>
  ${S.wm==='fixed'?timeIn('job.s',S.job.s,'מתחיל ב')+timeIn('job.e',S.job.e,'מסיים ב'):''}${S.wm!=='none'?`<label>אפשר ללמוד בזמן העבודה<select id="s-work" data-s="work" data-n>${opt(S.work,FR)}</select></label>`:''}${S.wm!=='none'&&CFG.patrol?`<label>למידה בסייר (12 שעות)<select id="s-patrol" data-s="patrol" data-n>${opt(S.patrol,FR)}</select></label>`:''}</div>
  ${S.wm==='fixed'?`<p class="m gap">ימי עבודה</p>${dayBtns('job',S.job.days)}<br>`:S.wm==='shift'?`<p class="m gap">את המשמרות בוחרים ליד כל יום במסך "שבוע"${CFG.shiftApp?', והן גם נכנסות לבד מאפליקציית המשמרות':''}.</p>`:''}`;
const fTime=()=>`<h3>כמה ומתי ללמוד</h3><div class="set"><label>ביום פנוי, עד<select id="s-load" data-s="load" data-n>${opt(S.load,HL)}</select></label>${S.wm!=='none'?`<label>ביום עבודה, בבית, עד<select id="s-loadW" data-s="loadW" data-n>${opt(S.loadW??null,[[null,'כמו ביום פנוי'],[0,'לא לומד'],...HL])}</select></label>`:''}
  <label>בשבוע, עד<select id="s-week" data-s="week" data-n>${opt(S.week,[[0,'בלי הגבלה'],...[5,8,10,12,15,20,25,30,35,40].map(h=>[h*60,h+' שעות'])])}</select></label>
  <label>מתי אני הכי חד<select id="s-peak" data-s="peak">${Object.entries({m:'בוקר (09–13)',n:'צהריים (12–17)',e:'ערב (17–21:30)',x:'לילה (20–24)'}).map(([k,n])=>`<option value="${k}" ${S.peak===k?'selected':''}>${n}</option>`).join('')}</select></label>${timeIn('ws',S.ws,'לא ללמוד לפני')}${timeIn('we',S.we,'לא ללמוד אחרי')}</div><p class="m gap">ימי חופש קבועים. חופש חד-פעמי מסמנים במסך "שבוע".</p>${dayBtns('off',S.offd)}<br>`;
const fClass=()=>`<h3>שיעורים</h3><div class="set"><label>ברירת המחדל שלי<select id="s-attDef" data-s="attDef" data-b><option value="1" ${S.attDef?'selected':''}>הולך לשיעורים</option><option value="" ${S.attDef?'':'selected'}>לומד לבד, לא הולך</option></select></label></div>
  ${S.classes.map((c,i)=>`<div class="cw"><div class="set"><label>שם<input id="kn${i}" data-k2="${i}" data-f="n" value="${esc(c.n)}"></label><label>יום<select id="kw${i}" data-k2="${i}" data-f="w" data-n>${DN.map((n,j)=>`<option value="${j}" ${c.w===j?'selected':''}>${n}</option>`).join('')}</select></label><label>התחלה<input type="time" id="ks${i}" data-k2="${i}" data-f="s" data-tm value="${hm(c.s)}"></label><label>סיום<input type="time" id="ke${i}" data-k2="${i}" data-f="e" data-tm value="${hm(c.e)}"></label></div><button data-delk="${i}">מחק שיעור</button></div>`).join('')}<div class="row gap"><button data-newk>הוסף שיעור</button></div>`;
function dSetup(){$('setup').innerHTML=`<div class="cw">${fWork()}</div><div class="cw">${fTime()}</div><div class="cw">${fClass()}</div>
  ${CL?'':`<div class="cw"><h3>גיבוי</h3><p class="m gap">הכול נשמר בדפדפן הזה בלבד. כדי לעבור למכשיר אחר, שומרים גיבוי וטוענים אותו שם.</p><div class="row"><button data-exp>שמור גיבוי</button><label class="btn">טען גיבוי<input type="file" id="imp" accept=".json,application/json" hidden></label>${CFG.onboard?'<button data-reset>להתחיל מחדש</button>':''}</div></div>`}`}

/* first visit: four short steps */
function wizard(){const n=['הקורסים שלי','איפה אני בחומר','עבודה ושיעורים','כמה ומתי ללמוד'];
  if(!S.courses.length)newCourse();
  const body=[()=>S.courses.map(c=>`<div class="cw" ${cs(c.id)}><div class="set">${cFields(c)}</div>${S.courses.length>1?`<button data-delc="${esc(c.id)}">מחק קורס</button>`:''}</div>`).join('')+'<div class="row gap"><button data-newc>הוסף עוד קורס</button></div>',
   ()=>S.courses.map(c=>{const n=c.tp.length,k=c.tp.findLastIndex(t=>t.st);return`<div class="cw" ${cs(c.id)}><h3>${esc(c.n||'קורס בלי שם')}</h3>${n?`<div class="set"><label>עד איפה הגעתי, כולל<select id="wu${c.id}" data-upto="${esc(c.id)}"><option value="-1">עוד לא התחלתי</option>${c.tp.map((t,i)=>`<option value="${i}" ${i===k?'selected':''}>${esc(t.n)}</option>`).join('')}</select></label></div><details id="wd${c.id}"><summary>לדייק לפי נושא (${c.tp.filter(t=>t.st).length} מתוך ${n} נלמדו)</summary>${c.tp.map(t=>`<div class="t"><span>${esc(t.n)}</span>${stSel(c,t)}</div>`).join('')}</details>`:''}<label class="m">${n?'חסר נושא? מוסיפים כאן, אחד בכל שורה':'הנושאים של הקורס לפי הסדר, אחד בכל שורה'}<textarea id="ad${c.id}" rows="${n?2:5}" data-keep></textarea></label><div class="row gap"><button data-add="${esc(c.id)}">הוסף נושאים</button></div></div>`}).join(''),
   ()=>`<div class="cw">${fWork()}</div><div class="cw">${fClass()}</div>`,()=>`<div class="cw">${fTime()}</div>`][step];
  $('v-wizard').innerHTML=`<section class="w wz"><div class="prog" role="img" aria-label="שלב ${step+1} מתוך 4">${n.map((_,i)=>`<i class="${i<=step?'on':''}"></i>`).join('')}</div><h2>${n[step]}</h2><p class="m gap">${[DEF.courses.length?'הקורסים, הנושאים ותאריכי מועד א כבר בפנים. כדאי לוודא את התאריכים מול המכללה, לבחור כמה כל קורס קשה לך, ולמחוק קורס שאתה לא לוקח.':'קושי ונקודות זכות קובעים כמה זמן כל קורס מקבל. תאריך מבחן אפשר להשלים אחר כך.','בוחרים בכל קורס את הנושא האחרון שלמדת. למדת בסדר אחר? פותחים את הרשימה ומסמנים לפי נושא.','כדי שהתכנית לא תשבץ למידה כשאתה לא פנוי.','התכנית לא תעבור את המספרים האלה.'][step]}</p>${body()}${err?`<p class="err" role="alert">${esc(err)}</p>`:''}<div class="row gap">${step?'<button data-w="-1">חזרה</button>':''}<button class="main" data-w="1">${step<3?'המשך':'בנה לי תכנית'}</button>${step?'':'<label class="btn">יש לי גיבוי<input type="file" id="imp" accept=".json,application/json" hidden></label>'}</div></section>`}
function newCourse(){const used=S.courses.map(c=>c.col),i=PAL.findIndex((_,i)=>!used.includes(i)),c={id:uid('c'),n:'',cr:4,d:3,k:'calc',exam:'',et:540,col:i<0?S.courses.length%PAL.length:i,tp:[]};S.courses.push(c);return c}
const addT=(c,txt,st)=>{let n=0;for(const l of txt.split('\n').map(x=>x.trim()).filter(Boolean)){c.tp.push({id:uid('u'),n:l.slice(0,120),st,u:'',h:1});n++}return n};
function wStep(k){err='';if(step===1)S.courses.forEach(c=>{const x=$('ad'+c.id);if(x&&x.value.trim()){addT(c,x.value,0);x.value=''}});if(k>0){if(step===0&&S.courses.some(c=>!c.n.trim()))err='לכל קורס צריך שם. קורס מיותר אפשר למחוק.';if(step===1&&!S.courses.some(c=>c.tp.length))err='צריך לפחות נושא אחד בקורס אחד, אחרת אין מה לשבץ.'}
  if(!err){if(step+k>3){S.setup=true;step=0;view='today'}else step+=k;scrollTo(0,0)}save()}

function fillT(){const v=$('lt').value,c=course($('lc').value);$('lt').innerHTML=c?c.tp.map(t=>`<option value="${esc(t.id)}">${esc(t.n)}</option>`).join(''):'';if(c&&c.tp.some(t=>t.id===v))$('lt').value=v}
let undoS=null;
function toast(t,snap){undoS=snap||null;$('toast').innerHTML=`<span>${esc(t)}</span>${snap?'<button data-undoall>בטל</button>':''}`;$('toast').hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>{$('toast').hidden=true;undoS=null},9000)}

/* saving: the Claude account when the page runs there, otherwise this browser */
const adopt=o=>{S={...copy(DEF),...copy(o)};if(CFG.onboard&&!S.setup&&!S.courses.some(c=>c.n||c.tp.length))S.courses=copy(DEF.courses);if(CFG.migrate)CFG.migrate(S);const T=today();for(const k in S.pins)if(k.slice(0,10)<T)delete S.pins[k]};
function save(quiet){if(undoS){undoS=null;$('toast').hidden=true} /* undo restores a whole snapshot, so it ends with the next change */
  if(quiet)stale=true;else draw();if(!ready){$('save').textContent='עוד לא נטען, השינוי לא נשמר';return}clearTimeout(timer);$('save').textContent='שומר…';timer=setTimeout(flush,400)}
async function flush(){timer=0;if(!ref){try{localStorage.setItem(CFG.key,JSON.stringify(S));$('save').textContent='נשמר בדפדפן הזה'}catch(e){$('save').textContent='הדפדפן חוסם שמירה'}return}
  if(busy){again=true;return}busy=true;try{await ref.set(copy(S));$('save').textContent='נשמר'}catch(e){$('save').textContent='השמירה נכשלה'}busy=false;if(again){again=false;flush()}}
const setDay=(d,o)=>{const n={...day(d),...o};for(const k in n)if(n[k]==null||n[k]==='')delete n[k];if(Object.keys(n).length)S.days[d]=n;else delete S.days[d];save()};
const find=k=>[R,...(off?[plan(0)]:[])].flatMap(r=>r.days).flatMap(x=>x.sl).find(s=>s.key===k);
function finish(b,adv,x){const c=course(b.c),t=c.tp.find(t=>t.id===b.t),e={id:uid(''),d:b.d,s:b.s,l:b.l,c:b.c,t:b.t,tn:b.vid?tt(b):b.tn,ty:b.ty};if(x)e.x=1;
  if(t){e.pst=t.st;e.ph=t.h||1;e.pp=t.part||0;e.pld=t.ld||'';e.pla=t.last||'';if(b.ty==='new'){t.ld=b.d;t.part=1;if(adv){if(b.vid&&+c.rec.n){e.prn=c.rec.n;c.rec.n=+c.rec.n+1}if((t.h||1)>1)t.h--;else t.st=1}}
    else if(adv&&b.ty==='prac'&&t.st&&t.st<3)t.st++;t.last=b.d}S.log.push(e);delete S.pins[b.key];open=null;save();toast(`נרשמו ${b.l} דקות ב${c.n}.`)}
const tOf=q=>{const[a,i]=q.split('|'),c=course(a);return[c,c&&c.tp.find(t=>t.id===i)]};

document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const q=b.dataset,snap=()=>JSON.stringify(S);
  if(q.go){if(q.go==='week')sel='';go(q.go)}
  else if(q.day){const home=view!=='week';if(home){off=0;view='week'}sel=q.day;open=q.ev||null;draw();const d=document.querySelector('.dayp');if(d)d.scrollIntoView({block:home||innerWidth<=640?'start':'nearest'})}
  else if('open'in q){open=open===q.open?null:q.open;draw()}
  else if(q.a==='skip'){S.skip.push(q.k);S.skip=S.skip.slice(-80);delete S.pins[q.k];open=null;save()}
  else if(q.a){const s=find(q.k),i=b.closest('[data-box]').querySelector('input'),l=Math.round(+i.value);if(!s)return draw();if(!(l>=5&&l<=600)){i.focus();return toast('כמה דקות למדת? מספר בין 5 ל-600.')}i.value=i.defaultValue;finish({...s,l},q.a==='ok')}
  else if(q.undo){const i=S.log.findIndex(l=>l.id===q.undo),l=S.log[i];if(!l)return;S.log.splice(i,1);const c=course(l.c),t=c&&c.tp.find(t=>t.id===l.t);if(t&&l.pst!=null){t.st=l.pst;if(l.ph)t.h=l.ph;t.part=l.pp||0;if(l.prn&&c.rec)c.rec.n=l.prn;t.ld=l.pld;t.last=l.pla}save()}
  else if(q.off){const v=!isOff(q.off);setDay(q.off,{off:v===S.offd.includes(wd(q.off))?null:v})}else if(q.att){const v=!att(q.att);setDay(q.att,{att:v===S.attDef?null:v})}
  else if(q.take)settle(q.take,true);else if(q.mine)settle(q.mine,false);
  else if(q.nw)setDay(q.nw,{nw:day(q.nw).nw?null:1});
  else if(q.up){const[c,t]=tOf(q.up),i=c.tp.indexOf(t);if(i>0){c.tp.splice(i-1,0,c.tp.splice(i,1)[0]);save()}}
  else if(q.ed){ed=ed===q.ed?null:q.ed;draw()}
  else if(q.del){const o=snap(),[c,t]=tOf(q.del);c.tp.splice(c.tp.indexOf(t),1);save();toast(`"${t.n}" נמחק.`,o)}
  else if(q.add){const c=course(q.add),x=$('ad'+c.id),n=addT(c,x.value,0);x.value='';if(n)save();else x.focus()}
  else if(q.rec){const c=course(q.rec);if(c.rec)delete c.rec;else c.rec={n:1,of:0};save()}
  else if(q.delc){const o=snap(),c=course(q.delc);S.courses.splice(S.courses.indexOf(c),1);save();toast(`"${c.n||'הקורס'}" נמחק.`,o)}
  else if('newc'in q){const c=newCourse();if(S.setup){c.n='קורס חדש';ed=c.id}save();const f=$('cn'+c.id);if(f){f.focus();f.select()}}
  else if('newk'in q){S.classes.push({w:0,n:'שיעור',s:600,e:720,cs:[]});save()}else if(q.delk){const o=snap();S.classes.splice(+q.delk,1);save();toast('השיעור נמחק.',o)}
  else if(q.dy){const[k,i]=q.dy.split('|'),a=k==='job'?S.job.days:S.offd,j=a.indexOf(+i);if(j<0)a.push(+i);else a.splice(j,1);save()}
  else if(q.w)wStep(+q.w);
  else if('undoall'in q){if(undoS){S=JSON.parse(undoS);undoS=null;$('toast').hidden=true;save()}}
  else if('exp'in q){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download=`study-plan-backup-${today()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
  else if('reset'in q){const o=snap();S=copy(DEF);step=0;save();toast('הכול אופס.',o)}
  else if(b.id==='prev'){off--;draw()}else if(b.id==='next'){off++;draw()}});
/* typed fields save without redrawing, so moving to the next field or button is never interrupted; the screen catches up right after */
document.addEventListener('change',e=>{const t=e.target,q=t.dataset,quiet=t.tagName!=='SELECT',val=()=>'n'in q?(t.value===''?null:+t.value):'tm'in q||t.type==='time'?mt(t.value):t.value;
  if(t.id==='imp'){const f=t.files[0];if(f)f.text().then(x=>{const o=JSON.parse(x);if(!o||!Array.isArray(o.courses)||!o.courses.every(c=>c&&c.id&&Array.isArray(c.tp)))throw 0;const s=JSON.stringify(S);adopt(o);save();toast('הגיבוי נטען.',s)}).catch(()=>toast('זה לא קובץ גיבוי של התכנית.'));return}
  if(q.pin){const k=q.pin;if(t.value){const[c,i]=t.value.split('|');S.pins[k]={c,t:i}}else delete S.pins[k];save()}
  else if(q.r){const c=course(q.c);c.rec[q.r]=+t.value||0;save(true)}
  else if(q.upto){const c=course(q.upto),n=+t.value;c.tp.forEach((x,i)=>{x.st=i<=n?x.st||1:0});save()}
  else if(q.sh){const v=t.value;setDay(q.sh,{shift:!v?null:v==='cust'?{n:'משמרת',s:540,e:1020}:{n:v,s:SH[v][0],e:SH[v][1]}})}
  else if(q.ss||q.se){const d=q.ss||q.se,v=mt(t.value),x=day(d).shift;if(v!=null&&x){S.days[d]={...day(d),shift:{...x,n:'משמרת',[q.ss?'s':'e']:v}};save(true)}}
  else if(q.t){const[,x]=tOf(q.t),v=val();if(!x)return;if(q.f==='n'&&!String(v).trim()){t.value=x.n;return}if(q.f==='u'&&v&&!url(v)){t.value=x.u||'';return toast('קישור צריך להתחיל ב-https://')}if(q.f==='st'&&!x.st&&v)x.ld=today();x[q.f]=q.f==='h'?Math.max(1,v||1):v;save(quiet)}
  else if(q.c&&q.f){const c=course(q.c),v=val();if(!c)return;if(v==null||q.f==='cr'&&!(v>0)){t.value=q.f==='et'?hm(c.et||540):c[q.f];return}c[q.f]=v;save(quiet)}
  else if(q.k2){const v=val();if(v!=null)S.classes[+q.k2][q.f]=v;save(quiet)}
  else if(q.s){let v='b'in q?!!t.value:val();if(v==null&&q.s!=='loadW')return;const p=q.s.split('.');if(q.s==='we'&&v>=1439)v=1440;p.length>1?S[p[0]][p[1]]=v:S[p[0]]=v;save(quiet)}
  else if(t.id==='lc')fillT()});
document.addEventListener('focusout',()=>{if(stale)setTimeout(()=>{if(stale)draw()},400)});
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(VIEWS.some(v=>v[0]===h))go(h)});
$('log').onsubmit=e=>{e.preventDefault();const c=course($('lc').value),t=c&&c.tp.find(t=>t.id===$('lt').value),l=Math.round(+$('lm').value);if(!t)return toast('קודם צריך להוסיף נושאים במסך "חומר".');finish({d:today(),s:Math.max(0,nowMin()-l),l,c:c.id,t:t.id,tn:t.n,ty:t.st?'prac':'new'},!t.st,1)};

/* shifts arrive by themselves from the shift app, which runs unseen behind this page. D.app = the last value the app gave.
   A shift changed here by hand is kept, and when the schedule changes the same day the page asks which one counts (conf) */
let inbox=null,conf={},shBad=false;
const shTxt=b=>b?`${b.n} ${hm(b.s)}–${hm(b.e)}`:'בלי משמרת',shVal=b=>b?b.s+'-'+b.e:'';
const soft=()=>{const a=document.activeElement;if(a&&/^(date|time|text|number)$/.test(a.type))stale=true;else draw()};
function sync(){if(!inbox||!ready)return;const by={},tm=x=>/^\d\d:\d\d$/.test(x||'')?mt(x):null,was=JSON.stringify(conf);
  for(const x of inbox.shifts){const s=tm(x.start),e=tm(x.end);if(!/^\d{4}-\d\d-\d\d$/.test(x.date||'')||s==null||e==null)continue;
    const len=(e-s+1440)%1440;if(by[x.date]&&by[x.date].len>=len)continue;by[x.date]={s,e,len,n:Object.keys(SH).find(k=>SH[k][0]===s&&SH[k][1]===e)||String(x.label||'משמרת').slice(0,30)}}
  let n=0;conf={};for(const d of new Set([...Object.keys(by),...Object.keys(S.days).filter(d=>day(d).app)])){if(d<inbox.from)continue;
    const b=by[d],v=shVal(b),D=day(d),mine=shVal(D.shift);if(v===(D.app||''))continue;
    if(mine!==v&&mine!==(D.app||'')&&d>=today()){conf[d]=b||null;continue}
    takeShift(d,b);n++}
  inbox.last=Object.keys(by).sort().pop()||'';if(n)save();else if(JSON.stringify(conf)!==was||view==='week')soft()}
function takeShift(d,b){const o={...day(d)};if(b){o.shift={n:b.n,s:b.s,e:b.e};o.app=shVal(b)}else{delete o.shift;delete o.app}if(Object.keys(o).length)S.days[d]=o;else delete S.days[d]}
function settle(d,app){if(!(d in conf))return;const b=conf[d];delete conf[d];if(app)takeShift(d,b);else{const o={...day(d)};if(b)o.app=shVal(b);else delete o.app;if(Object.keys(o).length)S.days[d]=o;else delete S.days[d]}save()}
const shLine=()=>!CFG.shiftApp||!CL?'':shBad?'לא הצלחתי לבדוק אם יש משמרות חדשות.':!inbox?'בודק אם יש משמרות חדשות…':inbox.last>=today()?`המשמרות מעודכנות עד ${pd(inbox.last).getDate()}.${pd(inbox.last).getMonth()+1}`:'אין משמרות קרובות בסידור.';
async function shifts(){const bad=()=>{if(!inbox){shBad=true;if(view==='week')soft()}},box=document.createElement('div');box.id='shApp';box.inert=true;box.setAttribute('aria-hidden','true');document.body.append(box);
  try{const em=await claude.use('embed');if(!em||!em.render)return bad();
    const h=await em.render(box,{server:'Artifacts',tool:'render_artifact',input:{slug:CFG.shiftApp,input:{want:'shifts'}}});
    h.onMessage(m=>{const x=m&&m.type==='shifts'?m:m&&m.data;if(x&&x.type==='shifts'&&Array.isArray(x.shifts)&&/^\d{4}-/.test(x.from||'')){inbox=x;shBad=false;sync()}});
    h.onStatus(q=>{if(q&&(q.status==='blocked'||q.status==='fallback'))bad()})}catch(e){bad()}}

/* start */
const h0=location.hash.slice(1);if(VIEWS.some(v=>v[0]===h0))view=h0;
if(CL){adopt({});draw();if(CFG.shiftApp)shifts();
  (async()=>{try{const[db,u]=await Promise.all([claude.use('db'),claude.use('user')]);const id=u&&await u.id();if(!db||!id)throw 0;ref=db.doc('data/users/'+id+'/state');
    ref.onSnapshot(s=>{if(busy||timer)return;const was=canon(S);if(s.exists){adopt(s.data());ready=true;$('save').textContent='נשמר בחשבון שלך'}else if(!s.metadata||!s.metadata.fromCache){ready=true;$('save').textContent='מוכן'}
      if(canon(S)!==was){const a=document.activeElement;if(a&&/^(date|time|text|number)$/.test(a.type))stale=true;else draw()}sync()},()=>{$('save').textContent='השמירה לא זמינה כרגע'})}catch(e){$('save').textContent='תצוגה בלבד, בלי שמירה'}})()}
else{let o=null;try{o=JSON.parse(localStorage.getItem(CFG.key))}catch(e){}adopt(o||{});ready=true;$('save').textContent=o?'נשמר בדפדפן הזה':'';draw();
  addEventListener('storage',e=>{if(e.key===CFG.key&&e.newValue){try{adopt(JSON.parse(e.newValue));draw()}catch(x){}}})}
setInterval(()=>{const a=document.activeElement;if(!a||!/SELECT|INPUT|TEXTAREA/.test(a.tagName))draw()},300000);
}
