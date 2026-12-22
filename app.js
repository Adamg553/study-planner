{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),copy=o=>JSON.parse(JSON.stringify(o));
const canon=o=>JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:1)):v);
const CFG=window.CFG,SH=CFG.shifts,CL=!!window.claude,PAL=['#c2185b','#1c5fd6','#087a6c','#b24f00','#7b3fd1','#a3321f','#3a6b12','#8a2a86'];
const DEF={v:1,setup:false,wm:'none',job:{days:[0,1,2,3,4],s:540,e:1020},peak:'m',load:300,loadW:null,week:0,real:0,ws:540,we:1320,weH:null,work:0,patrol:0,offd:[],attDef:true,classes:[],days:{},log:[],skip:[],pins:{},courses:[],...CFG.def};
const DN=['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'],ST=['עוד לא למדתי','למדתי, צריך תרגול','תרגלתי, שאלות מבחן','סגור'];
const KIND={calc:'חישובי',code:'תכנות',memo:'עיוני, במילים'},HARD=['קל','סביר','בינוני','קשה','קשה מאוד'];
/* what to do when the topic has no text of its own */
const GEN={
 calc:{learn:'להבין את הרעיון ולעקוב אחרי דוגמה פתורה אחת, צעד אחרי צעד.',prac:'שלושה תרגילים, מהקל לקשה.',exam:'שתי שאלות ממבחנים קודמים, רק עם מה שמותר במבחן.',light:'לכתוב מהזיכרון את הנוסחאות ואת שלבי הפתרון, ואז לבדוק.',sim:'חצי מבחן ישן על שעון, רק עם מה שמותר במבחן. בסוף בודקים מול הפתרון.'},
 code:{learn:'לקרוא את ההסבר, להריץ כל דוגמה, ולשנות בה דבר אחד כדי לראות מה קורה.',prac:'שלושה תרגילים, כתובים ומורצים. קודם לבד, ורק אחר כך מסתכלים בפתרון.',exam:'שאלה אחת ממבחן קודם, בלי עזרה ובלי השלמה אוטומטית.',light:'לקרוא פתרון ישן ולכתוב מה הוא מדפיס לפני שמריצים.',sim:'חצי מבחן ישן על שעון, באותם תנאים כמו במבחן. בסוף מריצים ובודקים.'},
 memo:{learn:'לקרוא את החומר, ולכתוב במילים שלך את הרעיונות המרכזיים בכמה משפטים.',prac:'לענות בכתב על שלוש שאלות בלי להסתכל, ואז להשלים מה שחסר.',exam:'שאלה אחת ממבחן קודם, בתשובה מלאה ועל שעון.',light:'להסביר את הנושא בקול, כאילו לחבר, ולבדוק מה שכחת.',sim:'חצי מבחן ישן על שעון, בתשובות מלאות. בסוף משווים לחומר.'}};
let S=copy(DEF),off=0,open=null,ref=null,ready=false,timer=0,busy=false,again=false,view='today',sel='',step=0,ed=null,stale=false,R=null,R2=null,w3='',nowO=false,err='',seq=0;
const uid=p=>p+Date.now().toString(36)+(seq++).toString(36);
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const pd=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)},add=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return iso(d)};
const diff=(a,b)=>Math.round((pd(b)-pd(a))/864e5),hm=m=>{m=(m+1440)%1440;return String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0')},mt=v=>{const m=/^(\d\d):(\d\d)/.exec(v||'');return m?+m[1]*60+ +m[2]:null};
const hr=m=>(Math.round(m/6)/10)+' ש׳',dm=d=>`<bdi>${pd(d).getDate()}.${pd(d).getMonth()+1}</bdi>`,wd=d=>pd(d).getDay(),sun=s=>add(s,-wd(s)),clock=()=>{const n=new Date();return n.getHours()*60+n.getMinutes()};
/* an end hour that is earlier than the start hour is after midnight. In a night shift the plan of that night goes on until then, so the date does not change at midnight */
const late0=()=>S.we<S.ws,night=()=>{const m=clock(),y=add(iso(new Date()),-1),p=late0()&&m<S.we&&span(shf(y));return p&&p[1]>1440+m?y:''},today=()=>night()||iso(new Date()),nowMin=()=>clock()+(night()?1440:0);
const url=u=>/^https?:\/\//.test(u||'')?u:'';
const course=i=>S.courses.find(c=>c.id===i),cn=i=>(course(i)||{}).n||'קורס שנמחק',col=c=>(CFG.colors||{})[c&&c.id]||PAL[(c&&c.col||0)%PAL.length],cs=i=>`style="--c:${col(course(i))}"`;
/* one day: shift or fixed job, day off, classes */
const day=d=>S.days[d]||{};
const shf=d=>{const D=day(d);if(S.wm==='shift')return D.shift||null;return S.wm==='fixed'&&S.job.days.includes(wd(d))&&!D.nw?{n:'עבודה',s:S.job.s,e:S.job.e}:null};
const isOff=d=>day(d).off??S.offd.includes(wd(d)),cls=d=>S.classes.filter(c=>c.w===wd(d)),
  /* the classes attended on a day: day.att is true, false or a list of class ids; without it the default counts */
  goes=d=>{const v=day(d).att??S.attDef;return Array.isArray(v)?cls(d).filter(c=>v.includes(c.id)):v?cls(d):[]};
const span=x=>x?[x.s,x.e<=x.s?x.e+1440:x.e]:null,isPat=x=>CFG.patrol&&(/סייר/.test(x.n)||span(x)[1]-x.s>=690);
const examsOn=d=>S.courses.filter(c=>c.exam===d),examOn=d=>examsOn(d)[0];

/* with shifts the hour at home has its own limit: the general one is about nights at work */
const homeEnd=()=>S.weH??(late0()?S.peak==='x'?S.we+1440:1440:S.we);
/* a day with at least four hours of classes leaves room for two blocks */
const clsMin=d=>goes(d).reduce((a,c)=>a+c.e-c.s,0),HEAVY=240;
/* free time -> study slots */
function gen(d,promo){
  const pv=span(shf(add(d,-1))),pe=pv?pv[1]-1440:-1,after=pe>=120,nx=shf(add(d,1)),sh=shf(d),sp=span(sh),seg=[];
  const end=late0()?S.we+1440:S.we,he=S.wm==='shift'?homeEnd():end,ws=after?Math.max(pe+480,840):S.ws,we=nx&&nx.s<=420?Math.min(1230,he):he;let free=[];
  if(!isOff(d)){ if(sp){free.push([ws,sp[0]-(sp[0]>=1080?180:90),0]);if(sp[1]<we)free.push([sp[1]+(sp[1]-sp[0]>=690?120:90),we,1])}else free.push([ws,we,0]);
    const cut=(a,b)=>{free=free.flatMap(([x,y,t])=>b<=x||a>=y?[[x,y,t]]:[[x,a,t],[b,y,t]])};cut(780,840);
    goes(d).forEach(c=>cut(c.s-45,c.e+30));
    free.forEach(f=>seg.push([...f,0]))}
  const wr=sp?(isPat(sh)?S.patrol:S.work):0;if(wr)seg.push([sp[0]+15,sp[1]>1440&&late0()?Math.min(sp[1]-15,end):sp[1]-15,0,1]);
  const pk={m:[9,13],n:[12,17],e:[17,21.5],x:[20,24]}[S.peak]||[9,13],late=S.peak==='x'?24:S.peak==='e'?22:20,out=[];
  for(const[a,b,tired,wk]of seg){let t=a,sum=0;while(b-t>=45){const h=t/60;
    let ty='prac';
    if(wk){ // most of a shift is study time: new material early in it, light after 03:00
      if(h>=27||(after&&h<16))ty='light';else if(!after&&(sp[0]>=720?t-sp[0]<180&&(h<21.5||sp[1]>1440):h>=pk[0]&&h<pk[1]))ty='new'}
    else if(promo&&b-t>=60&&!after){ty='new';promo=false} // a work day with no sharp hours free: the first free slot takes the new material
    else if(h>=late||(after&&h<16))ty='light';else if(h>=pk[0]&&h<pk[1]&&!after&&!tired&&b-t>=60)ty='new';
    const l=ty==='light'?45:ty==='new'?Math.min(100,b-t):Math.min(75,Math.floor((b-t)/15)*15); // room for a full recorded lecture, 2 x 50 min
    out.push({d,s:t,l,ty,wk:!!wk,key:d+'|'+t});sum+=l;t+=l+(wk&&wr<1?90:15)}
    // spare blocks: plan() closes the gaps of a shift and uses what is left at its end
    if(wk&&wr===1){out.forEach(x=>{if(x.wk){x.lim=b;x.room=(sp[1]-sp[0])*7/8}});for(const k of[0,1])out.push({d,s:b+k,l:75,ty:'prac',wk:true,key:d+'|'+(b+k),lim:b,room:(sp[1]-sp[0])*7/8})}}
  return{out:out.sort((x,y)=>x.s-y.s),dry:!!sp&&!wr&&!after}}
function slots(d){
  let{out,dry}=gen(d);if(dry&&!out.some(x=>x.ty==='new'))out=gen(d,true).out;
  const ex=examOn(d);if(ex){const e=(ex.et||540)+300;return out.filter(x=>x.s>=e).map(x=>({...x,ty:x.ty==='new'?'prac':x.ty,l:Math.min(75,x.l)}))} // exam day: nothing before it, rest after it
  return out}
/* the blocks of a day. Today, a block that ended stays on screen until it is marked or the next one starts */
function pick(d,done){
  if(d!==today())return pick0(d,done);
  const n=nowMin(),end=x=>Math.min(x.s+x.l,x.lim??1/0),on=x=>end(x)>n,last=pick0(d,done).filter(x=>x.s<=n&&!(x.s>=x.lim)).pop();
  if(!last||on(last)||done.some(e=>e.s>last.s))return pick0(d,done,on);
  const a=pick0(d,done,x=>on(x)||x.key===last.key);return a.some(x=>x.s>last.s&&x.s<=n&&!(x.s>=x.lim))?pick0(d,done,on):a}
function pick0(d,done,keep){
  const T=today();if(d<T)return[];const all=slots(d),work=all.some(x=>x.wk);
  // on a shift day the shift is the study time; at home at most one new-material block
  const home=all.find(x=>!x.wk&&x.ty==='new');let a=all.filter(x=>!work||x.wk||x===home).filter(x=>!S.skip.includes(x.key)&&!done.some(e=>e.s<x.s+x.l&&x.s<e.s+e.l));
  if(keep)a=a.filter(keep);
  let n=0;a.forEach(x=>{if(x.ty==='new'){n++;x.p=n===1?0:2;if(n>(S.load<=180?1:2)){x.l=Math.min(75,x.l);x.ty='prac';x.p=3.5}}else x.p=x.ty==='light'?4:x.wk?1:x.s<840?3.5:3;if(S.pins[x.key])x.p=-1});
  let cap=(examOn(d)?120:work?100:clsMin(d)>=HEAVY?150:(shf(d)?S.loadW??S.load:S.load)-clsMin(d))-done.reduce((q,e)=>q+e.l,0);
  return[...a].sort((x,y)=>x.p-y.p||x.s-y.s).filter(x=>{const q=x.p===2?75:x.l;if(x.wk)return true;if(q<=cap){cap-=q;return true}if(cap>=45&&x.p>=0){x.l=Math.floor(cap/5)*5;cap=0;return true}return false}).sort((x,y)=>x.s-y.s)}
/* on a full day the last practice block becomes a short refresh of something already learned */
const fresh=a=>{if(a.length>2&&!a.some(x=>x.ty==='light'||x.wk)){const x=a.filter(x=>x.ty==='prac'&&x.p>=0).pop();if(x){x.ty='light';x.l=30}}return a};
/* steps left in a topic: its lessons, then practice; a practised topic is almost closed and only needs a refresh */
const todo=t=>t.st>=3?0:t.st===2?.5:(t.st?0:t.h||1)+2;
const weight=(c,ts,d)=>{if(!ts.length||c.exam&&c.exam<d)return 0;const left=ts.reduce((a,t)=>a+todo(t),0)/ts.reduce((a,t)=>a+Math.max(t.H||0,t.h||1)+2,0),x=c.exam?diff(d,c.exam):99;return(c.cr||1)*(.6+.2*c.d)*(.3+left)*(1+(35-Math.min(35,Math.max(x,1)))/35)};
const warn=(d,c)=>{const a=c.et||540,t=span(shf(d)),y=span(shf(add(d,-1)));
  if(t&&t[0]<a+240&&t[1]>a-60)return' העבודה מתנגשת עם המבחן, צריך להחליף או לקחת חופש.';if(y&&y[1]>1320)return' יש משמרת לילה לפני המבחן, כדאי להחליף אותה.';return''};
/* sim[c].max = how many simulations the material has. The last four are kept for the ten days before the exam */
const simOk=(c,n,ex)=>{const m=((CFG.sim||{})[c.id]||{}).max;return!m||n<(ex<=10?m:m-4)};
const simT=c=>{const x=(CFG.sim||{})[c.id];return{id:'sim',n:'סימולציה, חצי מבחן על שעון',st:3,u:x&&x.u||c.simu||''}};

/* the earliest minute of study in the shift of a day */
const s0=d=>span(shf(d))[0]+15;
/* simulate from this week up to week `upto`; ex[c] = how the course stands on its exam day if the plan is kept */
function plan(upto){
  const T=today(),w0=sun(T),end={},sims={},sn={},sim={},rec={},ex={},hrs={};S.courses.forEach(c=>{sn[c.id]=S.log.filter(e=>e.c===c.id&&e.t==='sim').length;sim[c.id]=c.tp.map(t=>({...t}));rec[c.id]=c.rec&&+c.rec.n||0;hrs[c.id]=0});let res;
  for(let w=Math.min(0,upto);w<=upto;w++){const st=add(w0,w*7),days=[],W={},got={};
    S.courses.forEach(c=>{W[c.id]=weight(c,sim[c.id],st<T?T:st);got[c.id]=0});const sw=Object.values(W).reduce((a,b)=>a+b,0)||1;
    for(let i=0;i<7;i++){const d=add(st,i),done=S.log.filter(e=>e.d===d);done.forEach(e=>got[e.c]=(got[e.c]||0)+e.l);days.push({d,done,sl:fresh(pick(d,done))})}
    const doneBy={...got},sumD=Object.values(got).reduce((a,b)=>a+b,0),load=x=>x.sl.reduce((q,s)=>q+s.l,0);
    /* a coming week with no shift entered yet is not a free week: it gets the hours of an ordinary one */
    const goal=Math.min(S.week||1/0,w>0&&S.wm==='shift'&&S.real&&!days.some(x=>day(x.d).shift)?S.real:1/0);
    if(goal<1/0){let tot=sumD+days.reduce((a,x)=>a+load(x),0); // weekly goal: drop the least important slots, from the fullest days first
      while(tot>goal){let b=null;for(const x of days)for(const s of x.sl)if(s.p>=0&&(!b||s.p>b.s.p||s.p===b.s.p&&load(x)>load(b.x)))b={x,s};if(!b)break;
        const over=tot-goal;if(b.s.l-over>=45){b.s.l-=over;break}b.x.sl.splice(b.x.sl.indexOf(b.s),1);tot-=b.s.l}}
    const tot=sumD+days.reduce((a,x)=>a+load(x),0);
    for(const x of days){const cnt={},used=new Set;let last='';
      S.courses.forEach(c=>{if(c.exam===x.d)ex[c.id]={un:sim[c.id].filter(t=>!t.st).length,op:sim[c.id].filter(t=>t.st<2).length,h:hrs[c.id]}});
      x.done.forEach(e=>{cnt[e.c]=(cnt[e.c]||0)+1;used.add(e.c+e.t)});const cl=cls(x.d).flatMap(c=>c.cs||[]);
      let pe=x.d===T?Math.max(Math.ceil(nowMin()/15)*15,...x.done.map(e=>e.s+e.l)):0,wm=x.done.reduce((m,e)=>m+e.l,0),seen=false;
      for(const s of x.sl){let best=null;
        if(s.lim){if((seen||s.s>=s.lim)&&s.s>pe)s.s=Math.max(pe,s0(x.d));const room=Math.min(s.lim-s.s,s.room-wm);if(room<30)continue;if(room<45){s.ty='light';s.l=30}else if(s.s>=1620){s.ty='light';s.l=45}else s.l=Math.min(s.l,Math.floor(room/5)*5);if(s.l<60&&s.ty==='new')s.ty='prac'}const pin=S.pins[s.key],pc=pin&&course(pin.c),pt=pc&&(pin.t==='sim'?simT(pc):sim[pc.id].find(t=>t.id===pin.t));
        if(pt)best={c:pc,t:pt,ty:pt.id==='sim'?'prac':!pt.st?'new':s.ty==='light'?'light':'prac'};
        else for(const ty of s.ty==='new'?['new','prac','light']:s.ty==='prac'?['prac','light']:['light','prac']){
          for(const c of S.courses){if(!W[c.id]||(c.exam&&c.exam<=x.d))continue;const ts=sim[c.id],ex=c.exam?diff(x.d,c.exam):99;let t=null,due=0;
            const near=c.exam&&!S.courses.some(o=>o.exam&&o.exam>x.d&&o.exam<c.exam),foc=near&&ex<=5?2:near&&ex<=10?.5:0; // the next exam takes over in its last days
            if(ty!=='light'&&ex<=10&&s.l>=75&&!S.courses.some(o=>o!==c&&o.exam&&diff(x.d,o.exam)>0&&diff(x.d,o.exam)<=2)&&simOk(c,sn[c.id],ex)&&!used.has(c.id+'sim')&&!(sims[c.id]&&diff(sims[c.id],x.d)<(ex<=5?2:3)))t=simT(c);
            else if(ty==='new'){if(ex<=10||used.has(c.id+'new')||(c.rec&&s.l<90))continue;t=ts.find(q=>!q.st)}
            else{const el=ts.filter(q=>(q.st||q.part)&&(ty==='light'||q.st<3||ex<=10)&&q.ld!==x.d&&!used.has(c.id+q.id));
              const f=q=>q.ld&&diff(q.ld,x.d)<=3&&q.st<2?0:1;el.sort((a,b)=>(s.l>30?f(a)-f(b):0)||(a.last||'').localeCompare(b.last||''));t=el[0];
              if(s.l>30&&t&&t.ld&&t.st<2&&diff(t.ld,x.d)<=3)due=.35;
              if(!t&&ty==='prac'&&ts.every(q=>q.st===3)){if(!simOk(c,sn[c.id],ex))t=ts.filter(q=>!used.has(c.id+q.id)&&!(q.last&&diff(q.last,x.d)<3)).sort((a,b)=>(a.last||'').localeCompare(b.last||''))[0];else if(!used.has(c.id+'sim')&&!(sims[c.id]&&diff(sims[c.id],x.d)<4))t=simT(c)}}
            if(!t)continue;const lim=c.max&&ex>10?c.max:0;if(lim&&got[c.id]+30>lim)continue;const want=Math.min(lim||1/0,W[c.id]/sw*tot)||1;
            /* the share leads (x4), variety within a day only breaks near ties */
            const sc=4*(want-got[c.id])/want+(ty==='new'&&cl.includes(c.id)?.25:0)+due+foc-(foc===2?.12:.3)*(cnt[c.id]||0)-(last===c.id&&foc<2?.3:0);
            if(!best||sc>best.sc)best={sc,c,t,ty:t.id==='sim'?'prac':ty}}
          if(best)break}
        if(!best)continue;const{c,t,ty}=best;Object.assign(s,{pin:!!pt,vid:ty==='new'&&!!c.rec&&!(+c.rec.of&&rec[c.id]>+c.rec.of),rn:ty==='new'?rec[c.id]:0,c:c.id,t:t.id,tn:t.n,ty,stg:t.st,h:t.h||1});
        if(!s.vid&&t.id!=='sim')s.l=Math.min(s.l,75);if(s.wk){pe=Math.max(s.s+s.l+15,x.d===T?Math.ceil(nowMin()/15)*15:0);wm+=s.l;seen=true}got[c.id]+=s.l;hrs[c.id]+=s.l;cnt[c.id]=(cnt[c.id]||0)+1;used.add(c.id+t.id);last=c.id;if(t.id==='sim'){sims[c.id]=x.d;sn[c.id]++;continue}
        if(ty==='new'){used.add(c.id+'new');t.ld=x.d;if(rec[c.id])rec[c.id]++;if((t.h||1)>1){t.H=t.H||t.h;t.h--;t.part=1}else t.st=1;if(sim[c.id].every(q=>q.st))end[c.id]=x.d}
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
/* the week is a strip of seven dates, and only the chosen day is listed under it */
const sd=d=>`${pd(d).getDate()}.${pd(d).getMonth()+1}`;
const strip=(N,sel,id)=>`<div class="bs">${N.days.map(({d})=>`<button id="${id}${d}" data-day="${d}" class="${d<today()?'past':''}" aria-pressed="${d===sel}" aria-label="יום ${DN[wd(d)]} ${sd(d)}"><span>${d===today()?'היום':'אבגדהוש'[wd(d)]+'׳'}</span><b>${pd(d).getDate()}</b></button>`).join('')}</div>`;
function dayHead(x){const d=x.d,l=[...x.done,...x.sl].reduce((a,e)=>a+e.l,0),m=chips(d);if(l)m.push(hr(l)+' למידה');
  return`<div class="bh"><h3>${d===today()?'היום, ':''}יום ${DN[wd(d)]} ${dm(d)}</h3><span class="m">${m.join(', ')}</span></div>`}
/* a row on the first screen; a tap opens it in the week screen */
const blk=b=>{const inn=`<time>${b.x?'':`<bdi>${hm(b.s)}</bdi>`}<small>${b.l} דק׳</small></time><i></i><span><b>${esc(cn(b.c))}</b><br>${esc(b.dn?b.tn:tt(b))}${b.pin?'<small>בחירה שלך</small>':''}</span><em>${b.dn?'נעשה':LAB[stage(b)]}</em>`;
  const k=b.dn?'u:'+b.id:b.key;return`<button class="it ${b.dn?'dn':''}" ${cs(b.c)} id="tb${esc(k)}" data-day="${b.d}" data-ev="${esc(k)}">${inn}</button>`};
const list=x=>`<div class="bl">${examsOn(x.d).map(c=>exam(x.d,c)).join('')}${[...x.done.map(e=>({...e,dn:1})),...x.sl].sort((a,b)=>a.s-b.s).map(blk).join('')||`<p class="m">${isOff(x.d)?'חופש. בלי למידה.':x.d<today()?'לא סומנה למידה ביום הזה.':'אין זמן פנוי מתאים. מנוחה.'}</p>`}</div>`;
const seg=c=>`<div class="seg" aria-hidden="true">${[...c.tp].sort((a,b)=>b.st-a.st).map(t=>`<i class="s${t.st}"></i>`).join('')}</div>`;

/* screens */
const IC={today:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',week:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',exams:'<path d="M5 21V4h13l-3 4 3 4H5"/>',topics:'<path d="M4 5h11M4 12h11M4 19h11M19 5l0 0M19 12l0 0M19 19l0 0"/>',setup:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'};
const VIEWS=[['today','היום'],['week','שבוע'],['exams','מבחנים'],['topics','חומר'],['setup','הגדרות']];
function go(v){wkT=null;view=VIEWS.some(x=>x[0]===v)?v:'today';open=null;ed=null;draw();scrollTo(0,0);}
function hold(){const a=document.activeElement,id=a&&a!==document.body&&a.id,kv=[...document.querySelectorAll('[data-keep]')].filter(e=>e.id&&e.value!==e.defaultValue).map(e=>[e.id,e.value]);
  const op=[...document.querySelectorAll('details[id]')].map(e=>[e.id,e.open]);
  if(id&&/^(INPUT|TEXTAREA)$/.test(a.tagName)&&!/checkbox|radio/.test(a.type))kv.push([id,a.value]);
  return()=>{op.forEach(([i,o])=>{const e=$(i);if(e)e.open=o});kv.forEach(([i,v])=>{const e=$(i);if(e)e.value=v});const e=id&&$(id);if(e&&document.activeElement!==e)e.focus({preventScroll:true})}}
function draw(){
  stale=false;const back=hold(),wiz=CFG.onboard&&!S.setup;
  $('ttl').textContent=S.title||CFG.title;$('nav').hidden=wiz;
  for(const v of['wizard','today','week','exams','topics','setup'])$('v-'+v).hidden=wiz?v!=='wizard':v!==view;
  $('nav').innerHTML=VIEWS.map(([v,n])=>`<button id="nv-${v}" data-go="${v}" ${v===view?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${IC[v]}</svg>${n}</button>`).join('');
  if(wiz)wizard();else{if(view==='week')week0();R=plan(off);R2=null;({today:dToday,week:dWeek,exams:dExams,topics:dTopics,setup:dSetup})[view]()}
  back()}
const left=c=>{const n=diff(today(),c.exam);return n>1?`<b class="d">${n}</b> ימים`:n===1?'<b class="d">מחר</b>':n===0?'<b class="d">היום</b>':'עבר'};
const byDate=()=>S.courses.filter(c=>c.exam&&c.exam>=today()).sort((a,b)=>a.exam<b.exam?-1:1);
function dToday(){const T=today(),N=off?plan(0):R;let nx=null;for(const x of N.days)for(const s of x.sl)if(!nx)nx=s;
  const none=S.courses.some(c=>c.tp.length);
  $('nowBox').innerHTML=nx?`<div class="nb" ${cs(nx.c)}><button id="nowB" data-now aria-expanded="${nowO}"><span><b>${esc(cn(nx.c))}</b> ${esc(tt(nx))}</span><small>${nx.d===T?(nx.s+nx.l<=nowMin()?'הסתיים ועוד לא סומן,':nx.s<=nowMin()?'עכשיו':'הבא היום'):'הבא, יום '+DN[wd(nx.d)]} <bdi>${hm(nx.s)}–${hm(nx.s+nx.l)}</bdi>${nx.wk?' בעבודה':''}, ${LAB[stage(nx)]}</small><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>${nowO?`<div class="nd">${acts(nx,'n')}</div>`:''}</div>`:`<p><b>${none?'סיימת את מה שתוכנן השבוע.':'עוד אין נושאים לשבץ.'}</b> ${none?'את השבוע הבא רואים במסך "שבוע".':'מוסיפים נושאים במסך "חומר".'}</p>`;
  const x=N.days.find(x=>x.d===sel)||N.days.find(x=>x.d===T),ex=byDate(),dn=Object.values(N.doneBy).reduce((a,b)=>a+b,0);
  $('log').previousElementSibling.textContent=x.d<T?`למדתי ביום ${DN[wd(x.d)]} ${sd(x.d)} ולא סימנתי`:'למדתי משהו שלא היה בתכנית';
  const nx1=ex[0],n=nx1?diff(T,nx1.exam):0;
  $('todayBox').innerHTML=`<section class="w">${nx1?`<button class="nxt" data-go="exams">המבחן הבא: <b>${esc(nx1.n)}</b>, ${n>2?`בעוד ${n} ימים`:['היום','מחר','בעוד יומיים'][n]}</button>`:''}<div class="row" style="margin-bottom:14px"><h2>השבוע שלי</h2><span class="m">נעשו ${hr(dn)} מתוך ${hr(N.tot)}</span></div>${strip(N,x.d,'ht')}${dayHead(x)}${list(x)}</section>`;
  const lc=$('lc').value;$('lc').innerHTML=S.courses.map(c=>`<option value="${esc(c.id)}">${esc(c.n)}</option>`).join('');if(course(lc))$('lc').value=lc;fillT()}
const exam=(d,c)=>`<div class="ex" ${cs(c.id)}><b>מבחן: ${esc(c.n)}</b> <bdi>${hm(c.et||540)}</bdi>${warn(d,c)}</div>`;
/* the week as a calendar: a column per day, only the hours in use, past days without study kept narrow. A phone shows three days at a time from w3 */
const NAR=matchMedia('(max-width:640px)'),MN=['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'];
NAR.addEventListener('change',()=>{open=null;draw()});
const week0=()=>{if(NAR.matches)off=Math.floor(diff(sun(today()),w3||today())/7)};
/* on a wide screen the timetable fills the window and scrolls inside, under a fixed row of days. wkT = where the user left it */
let wkT=null;const fit=()=>{const c=document.querySelector('.sc');if(c)c.style.maxHeight=NAR.matches?'':Math.max(300,innerHeight-c.getBoundingClientRect().top-scrollY-88)+'px'};
addEventListener('resize',()=>{if(view==='week')fit()});
function turn(n){open=null;if(!n){off=0;w3='';wkT=null}else if(NAR.matches)w3=add(w3||today(),3*n);else{off+=n;w3=off?add(sun(today()),off*7):''}draw()}
const chips=(d,slim)=>{const s=shf(d),c=goes(d),a=[];if(isOff(d))a.push('חופש');if(s)a.push(slim?esc(s.n):`${esc(s.n)} <bdi>${hm(s.s)}–${hm(s.e)}</bdi>`);
  if(c.length&&!slim)a.push(`שיעורים <bdi>${hm(Math.min(...c.map(k=>k.s)))}–${hm(Math.max(...c.map(k=>k.e)))}</bdi>`);return a};
/* blocks that overlap share the width of the column */
function lanes(ev){let g=[],end=-1;const close=()=>{const n=Math.max(1,...g.map(e=>e.ln+1));g.forEach(e=>e.of=n);g=[]};
  for(const e of ev){if(e.s>=end)close();const used=g.filter(o=>o.s+o.l>e.s).map(o=>o.ln);e.ln=0;while(used.includes(e.ln))e.ln++;g.push(e);end=Math.max(end,e.s+e.l)}close();return ev}
const anchor=k=>k==='c'?'cb':k.startsWith('d:')?'hd-'+k.slice(2):'ev-'+k;
function dWeek(){const T=today(),ph=NAR.matches,st=w3||T;R2=ph&&add(st,2)>R.days[6].d?plan(off+1):null;
  const src=ph?[...R.days,...(R2?R2.days:[])].filter(x=>x.d>=st).slice(0,3):R.days,chev=p=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
  const D=src.map(x=>({x,d:x.d,ex:examsOn(x.d),ev:lanes([...x.done.map(e=>({...e,dn:1})),...x.sl].sort((a,b)=>a.s-b.s))})),a=pd(D[0].d),z=pd(D[D.length-1].d);
  let lo=1440,hi=0;D.forEach(o=>{o.ev.forEach(e=>{lo=Math.min(lo,e.s);hi=Math.max(hi,e.s+e.l)});o.ex.forEach(c=>{const t=c.et||540;lo=Math.min(lo,t);hi=Math.max(hi,t+180)})});
  if(lo>=hi){lo=540;hi=1200}lo=Math.floor(lo/60)*60;hi=Math.ceil(hi/60)*60;if(CFG.dayEnd)hi=Math.max(hi,CFG.dayEnd);const H=38,y=m=>(m-lo)/60*H,slim=o=>!ph&&o.d<T&&!o.ev.length&&!o.ex.length,nm=nowMin();
  const ev=(o,e)=>{const h=y(e.s+e.l)-y(e.s)-2,n=e.dn?e.tn:tt(e),k=e.dn?'u:'+e.id:e.key;return`<button class="e ${e.dn?'dn':''} ${h<34?'xs':''}" id="ev-${esc(k)}" data-open="${esc(k)}" aria-expanded="${open===k}" aria-label="${esc(`יום ${DN[wd(o.d)]} ${hm(e.s)}, ${cn(e.c)}, ${n}${e.dn?', נעשה':''}`)}" style="--c:${col(course(e.c))};top:${y(e.s)+1}px;height:${Math.max(h,20)}px;width:calc((100% - 6px)/${e.of});inset-inline-start:calc(3px + (100% - 6px)/${e.of}*${e.ln})"><b>${e.dn?'✓ ':''}${esc(cn(e.c))}</b><span>${esc(n)}</span>${h>=54?`<small><bdi>${hm(e.s)}–${hm(e.s+e.l)}</bdi></small>`:''}</button>`};
  const free=CFG.askOff&&!S.offd.length&&off>=0&&off<2&&R.days.some(x=>day(x.d).shift)&&!R.days.some(x=>isOff(x.d))?R.days.map(x=>x.d).filter(d=>d>=T&&!day(d).shift&&!examOn(d)):[];
  const L=shLine()||(S.wm==='shift'&&!D.some(o=>shf(o.d))?'לחיצה על יום מוסיפה משמרת':'');
  $('week').innerHTML=asks()+`<div class="tb"><div class="tn"><button id="now0">היום</button><button id="prev" class="ic" aria-label="הקודם">${chev('M9 5l7 7-7 7')}</button><button id="next" class="ic" aria-label="הבא">${chev('M15 5l-7 7 7 7')}</button></div>
  <h2>${a.getMonth()===z.getMonth()?`${a.getDate()}–${z.getDate()} ב${MN[z.getMonth()]}${ph?'':' '+z.getFullYear()}`:`${a.getDate()} ב${MN[a.getMonth()]} – ${z.getDate()} ב${MN[z.getMonth()]}`}</h2>
  ${S.classes.length?`<button id="cb" data-open="c" aria-expanded="${open==='c'}">שיעורים: ${R.days.reduce((a,x)=>a+goes(x.d).length,0)}</button>`:''}<span class="m">${hr(Object.values(R.doneBy).reduce((a,b)=>a+b,0))} מתוך ${hr(R.tot)}${L?'<br>'+esc(L):''}${CFG.shiftApp&&CL?` <button class="lk sh" data-sh ${shRun?'disabled':''}>עדכן סידור</button>`:''}</span></div>
 ${free.length?`<div class="row fr"><span class="m">עוד לא בחרת יום חופש לשבוע הזה:</span>${free.map(d=>`<button data-off="${d}" aria-label="יום חופש ביום ${DN[wd(d)]}">${DN[wd(d)]}</button>`).join('')}</div>`:''}<div class="calw"><div class="sc" tabindex="-1"><div class="cal" style="--h:${H}px;grid-template-columns:${ph?38:46}px ${D.map(o=>slim(o)?'54px':'minmax(0,1fr)').join(' ')}"><div></div>
  ${D.map(o=>`<button class="hd ${o.d===T?'td':''} ${o.d<T?'ps':''}" id="hd-${o.d}" data-open="d:${o.d}" aria-expanded="${open==='d:'+o.d}" title="משמרת ויום חופש"><span>${slim(o)?'אבגדהוש'[wd(o.d)]+'׳':DN[wd(o.d)]}</span><b>${pd(o.d).getDate()}</b>${chips(o.d,slim(o)).map(c=>`<em>${c}</em>`).join('')}</button>`).join('')}
  <div class="ax" style="height:${y(hi)}px" aria-hidden="true">${Array.from({length:(hi-lo)/60-1},(_,i)=>`<span style="top:${(i+1)*H}px">${hm(lo+(i+1)*60)}</span>`).join('')}</div>
  ${D.map(o=>`<div class="dy ${o.d<T?'ps':''}">${o.ex.map(c=>`<button class="e exm" id="ex-${esc(c.id)}" data-open="d:${o.d}" style="top:${y(c.et||540)+1}px;height:${3*H-2}px;width:calc(100% - 6px);inset-inline-start:3px"><b>מבחן: ${esc(c.n)}</b><small><bdi>${hm(c.et||540)}</bdi></small></button>`).join('')}${o.ev.map(e=>ev(o,e)).join('')}${o.d===T&&nm>=lo&&nm<=hi?`<i class="nw" style="top:${y(nm)}px"></i>`:''}</div>`).join('')}</div></div>${popup(D)}</div>`;
  const p=$('pop'),w=document.querySelector('.calw'),sc=w.firstChild;fit();
  if(!ph){sc.scrollTop=wkT??(D.some(o=>o.d===T&&(!CFG.dayEnd||o.ev.some(e=>e.s+e.l>nm)))?y(nm)-2*H:0);const k=wkT==null&&open&&$(anchor(open));
    if(k&&k.classList.contains('e')){const t=k.offsetTop,v=sc.clientHeight-150;if(t<sc.scrollTop||t>sc.scrollTop+v)sc.scrollTop=t-2*H}
    const at=sc.scrollTop;sc.onscroll=()=>{if(view==='week'&&sc.isConnected&&(wkT!=null||Math.abs(sc.scrollTop-at)>2))wkT=sc.scrollTop}}
  if(!p)return;
  if(!ph){const an=$(anchor(open)).getBoundingClientRect(),b=w.getBoundingClientRect(),W=p.offsetWidth;let l=open==='c'?an.right-b.left-W:an.left-b.left-W-8;if(l<0)l=an.right-b.left+8;
    p.style.left=Math.max(0,Math.min(l,b.width-W))+'px';p.style.top=Math.max(0,Math.min(an.top-b.top,b.height-p.offsetHeight))+'px'}}
/* the small window of one block or one day */
const classList=(ds,wk)=>`<div class="ck">${ds.flatMap(d=>cls(d).sort((a,b)=>a.s-b.s).map(c=>{const g=goes(d).includes(c);return`<button id="cl${d}${esc(c.id)}" data-cl="${d}|${esc(c.id)}" role="checkbox" aria-checked="${g}"><i>${g?'✓':''}</i><span>${esc(c.n)}</span><small>${wk?DN[wd(d)]+' ':''}<bdi>${hm(c.s)}–${hm(c.e)}</bdi></small></button>`})).join('')}</div>`;
function popup(D){if(!open)return'';const x='<button class="x" data-shut aria-label="סגירה">✕</button>',box=(t,h)=>`<div class="shade"></div><div id="pop" role="dialog" aria-label="${esc(t)}" tabindex="-1">${x}${h}</div>`;
  const when=(d,s,l)=>`יום ${DN[wd(d)]} ${dm(d)}, <bdi>${hm(s)}–${hm(s+l)}</bdi>`;
  if(open==='c')return box('שיעורים השבוע',`<h3>לאן אני הולך השבוע?<span class="m">${sd(R.days[0].d)}–${sd(R.days[6].d)}</span></h3>${classList(R.days.map(x=>x.d),1)}`);
  if(open.startsWith('d:')){const d=open.slice(2),o=D.find(o=>o.d===d);if(!o){open=null;return''}
    const V=day(d),w=wd(d),c=cls(d),s=V.shift,known=s&&Object.keys(SH).find(n=>SH[n][0]===s.s&&SH[n][1]===s.e),l=o.ev.reduce((a,e)=>a+e.l,0);
    return box('יום '+DN[w],`<h3>יום ${DN[w]} ${dm(d)}</h3><p class="m">${l?hr(l)+' למידה':isOff(d)?'חופש. בלי למידה.':'אין למידה ביום הזה.'}</p>${o.ex.map(c=>exam(d,c)).join('')}<div class="row acts">
    ${S.wm==='shift'?`<select id="sh${d}" data-sh="${d}" aria-label="משמרת"><option value="">בלי משמרת</option>${Object.keys(SH).map(n=>`<option value="${n}" ${n===known?'selected':''}>${n} ${hm(SH[n][0])}–${hm(SH[n][1])}</option>`).join('')}<option value="cust" ${s&&!known?'selected':''}>שעות אחרות</option></select>${s&&!known?`<input type="time" id="ss${d}" data-ss="${d}" value="${hm(s.s)}" aria-label="התחלה"><input type="time" id="se${d}" data-se="${d}" value="${hm(s.e)}" aria-label="סיום">`:''}`:''}
    <button id="of${d}" data-off="${d}" aria-pressed="${isOff(d)}">יום חופש</button>${S.wm==='fixed'&&S.job.days.includes(w)?`<button id="nw${d}" data-nw="${d}" aria-pressed="${!V.nw}">עובד</button>`:''}</div>${c.length?`<p class="m st">שיעורים שאני הולך אליהם</p>${classList([d])}`:''}${d<today()?`<p class="m st">למדתי ביום הזה ולא סימנתי</p><div class="row pl"><select id="pt${d}" data-keep aria-label="נושא">${S.courses.map(c=>`<optgroup label="${esc(c.n)}">${c.tp.map(t=>`<option value="${esc(c.id+'|'+t.id)}">${esc(t.n)}</option>`).join('')}</optgroup>`).join('')}</select><label class="inl"><input type="number" id="pm${d}" min="5" max="600" step="5" value="60" data-keep> דקות</label><button data-pl="${d}">הוסף</button></div>`:''}`)}
  for(const o of D)for(const e of o.ev)if((e.dn?'u:'+e.id:e.key)===open){const n=e.dn?e.tn:tt(e);
    return box(cn(e.c),`<div class="pt" ${cs(e.c)}><i></i><h3>${esc(cn(e.c))}<span>${esc(n)}</span></h3></div><p class="m">${e.x?`יום ${DN[wd(o.d)]} ${dm(o.d)}, ${e.l} דקות`:when(o.d,e.s,e.l)}<br>${e.dn?'נעשה':LAB[stage(e)]}${e.pin?', בחירה שלך':''}</p>${e.dn?`<div class="row acts"><button data-undo="${esc(e.id)}">בטל את הסימון</button></div>`:acts(e,'w')}`)}
  open=null;return''}
const shut=()=>{const k=open;open=null;draw();const a=k&&$(anchor(k));if(a)a.focus({preventScroll:true})};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&open&&view==='week')shut()});
/* a shift that was changed by hand here and then changed in the schedule too: the user decides */
const asks=()=>Object.keys(conf).sort().map(d=>`<div class="ask"><div><b>יום ${DN[wd(d)]} ${dm(d)}: המשמרת השתנתה בסידור</b><br>בסידור: <bdi>${esc(shTxt(conf[d]))}</bdi><br>אצלך: <bdi>${esc(shTxt(day(d).shift))}</bdi></div><div class="row"><button class="main" data-take="${d}">לפי הסידור</button><button data-mine="${d}">להשאיר את שלי</button></div></div>`).join('');
/* readiness: a topic counts 35% once learned, 85% once practised (almost closed), 100% when closed */
const READY=[0,.35,.85,1];
function forecast(c,E){const T=today(),un=c.tp.filter(t=>!t.st).length;if(!c.tp.length)return'עוד אין נושאים בקורס הזה.';if(!c.exam)return'בלי תאריך מבחן אין תחזית.';if(c.exam<T)return'המבחן עבר. לקראת מועד ב מעדכנים כאן את התאריך.';
  const x=E.ex[c.id];if(!x)return'';const f=x.un===1?'נושא אחד לא ייכנס':`${x.un} נושאים לא ייכנסו`;
  if(x.un)return`<b>לא בקצב.</b> ${f} לפני המבחן. אפשר להוסיף שעות, להעלות את הקושי, או להוריד נושא פחות חשוב.`;
  const e=E.end[c.id],g=e?diff(e,c.exam):99,h=`עד המבחן מתוכננות עוד ${hr(x.h)}.`;
  if(un&&e)return`<b>${g<14?'צפוף':'בקצב'}.</b> החומר החדש נגמר ב-${dm(e)}, ונשארים ${g} ימים לתרגול. ${h}`;
  return`כל החומר נלמד. ${x.op?`${x.op===1?'נושא אחד עוד לא יתורגל':x.op+' נושאים עוד לא יתורגלו'} עד המבחן.`:'לפי התכנית כל הנושאים יהיו סגורים או כמעט סגורים לפני המבחן.'} ${h}`}
const diffSel=c=>`<label>קושי<select id="d${c.id}" data-c="${esc(c.id)}" data-f="d" data-n>${HARD.map((n,i)=>`<option value="${i+1}" ${c.d==i+1?'selected':''}>${n}</option>`).join('')}</select></label>`;
const dateIn=c=>`<label>תאריך מבחן<input type="date" id="x${c.id}" data-c="${esc(c.id)}" data-f="exam" value="${esc(c.exam)}"></label><label>שעה<input type="time" id="xt${c.id}" data-c="${esc(c.id)}" data-f="et" value="${hm(c.et||540)}"></label>`;
function dExams(){const T=today(),last=S.courses.reduce((m,c)=>c.exam>m?c.exam:m,T),E=plan(Math.min(40,Math.ceil((diff(sun(T),last)+1)/7))),N=off?plan(0):R,ord=[...S.courses].sort((a,b)=>(a.exam&&a.exam>=T?a.exam:'9'+a.exam)<(b.exam&&b.exam>=T?b.exam:'9'+b.exam)?-1:1);
  $('exams').innerHTML=(S.wm==='shift'&&S.real?`<p class="m gap">שבוע שעוד אין לו סידור מחושב לפי ${hr(S.real)} למידה. משנים בהגדרות.</p>`:'')+(ord.map(c=>{const n=c.tp.length||1,q=i=>c.tp.filter(t=>t.st===i).length,r=Math.round(c.tp.reduce((a,t)=>a+READY[t.st],0)/n*100);
    return`<div class="exam" ${cs(c.id)}><div class="cnt">${c.exam?left(c).replace('class="d"',''):'בלי תאריך'}</div><div><h3>${esc(c.n)}, מוכנות ${r}%</h3><p class="m">${c.exam?`יום ${DN[wd(c.exam)]} ${dm(c.exam)} בשעה <bdi>${hm(c.et||540)}</bdi>`:''}${c.exam&&c.exam>=T?warn(c.exam,c):''}</p>
    ${seg(c)}<p class="m">${q(3)} סגורים, ${q(2)} בשאלות מבחן, ${q(1)} בתרגול, ${q(0)} עוד לא נלמדו${c.rec&&+c.rec.n&&+c.rec.of>=+c.rec.n?`. נשארו ${c.rec.of-c.rec.n+1} הקלטות`:''}</p><p class="st">${forecast(c,E)}</p>
    <p class="m st">השבוע: ${hr(N.got[c.id]||0)}, ${Math.round((N.got[c.id]||0)/(N.tot||1)*100)}% מהזמן. נעשו ${hr(N.doneBy[c.id]||0)}.</p><details id="xe${c.id}" class="more"><summary>שינוי תאריך, קושי או שעות</summary><div class="set">${dateIn(c)}${diffSel(c)}${maxSel(c)}</div></details></div></div>`}).join('')||'<p>עוד אין קורסים. מוסיפים במסך "חומר".</p>')}
function dTopics(){
  $('topics').innerHTML=S.courses.map(c=>{const e=ed===c.id,T=(CFG.tasks||{})[c.id]||{};return`<details id="dt${c.id}" ${cs(c.id)} ${e?'open':''}><summary><span class="hdr"><bdi>${esc(c.n)}</bdi><small><bdi>${c.tp.filter(t=>t.st).length} מתוך ${c.tp.length} נלמדו</bdi></small></span>${seg(c)}</summary>
  <div class="row" style="margin-block:12px 8px"><button id="ed${c.id}" data-ed="${esc(c.id)}" class="${e?'main':''}">${e?'סיום עריכה':'עריכת הקורס והנושאים'}</button>${c.rec?`<label class="inl">ההקלטה הבאה <input type="number" min="1" max="999" id="rn${c.id}" data-r="n" data-c="${esc(c.id)}" value="${+c.rec.n||''}"></label><label class="inl">מתוך <input type="number" min="1" max="999" id="ro${c.id}" data-r="of" data-c="${esc(c.id)}" value="${+c.rec.of||''}"></label>`:''}</div>
  ${e?`<div class="set">${cFields(c)}</div>${c.tp.map((t,i)=>{const k=esc(c.id+'|'+t.id),g=c.id+t.id;return`<div class="te"><label>שם הנושא<input id="tn${g}" data-t="${k}" data-f="n" value="${esc(t.n)}"></label><label>קישור לחומר<input id="tu${g}" data-t="${k}" data-f="u" value="${esc(t.u)}" placeholder="https://" dir="ltr"></label><label>שיעורים שנשארו<input type="number" min="1" max="20" id="th${g}" data-t="${k}" data-f="h" data-n value="${t.h||1}"></label><label class="full">הערה שלי, תופיע בכל קטע של הנושא<input id="to${g}" data-t="${k}" data-f="note" value="${esc(t.note)}"></label><div class="row full"><button data-up="${k}" ${i?'':'disabled'}>העלה</button><button data-del="${k}">מחק נושא</button></div></div>`}).join('')}
  <div class="te"><label class="full">להוסיף נושאים, אחד בכל שורה<textarea id="ad${c.id}" rows="3" data-keep></textarea></label><div class="row full"><button data-add="${esc(c.id)}" class="main">הוסף נושאים</button>${c.rec?`<button data-rec="${esc(c.id)}">אני לא לומד מהקלטות</button>`:`<button data-rec="${esc(c.id)}">אני לומד מהרצאות מוקלטות</button>`}<button data-delc="${esc(c.id)}">מחק קורס</button></div></div>`
  :c.tp.map((t,i)=>`<div class="t"><span>${url(t.u)?`<a href="${esc(t.u)}" target="_blank" rel="noopener">${esc(t.n)}</a>`:esc(t.n)}${T[t.id]&&T[t.id].sum?` <a class="m" href="${esc(T[t.id].sum)}" target="_blank" rel="noopener">סיכום</a>`:''}${t.note?`<br><span class="m">${esc(t.note)}</span>`:''}</span>${stSel(c,t)}<button data-up="${esc(c.id+'|'+t.id)}" ${i?'':'disabled'}>הקדם</button></div>`).join('')||'<p class="m">עוד אין נושאים. לוחצים על "עריכת הקורס והנושאים".</p>'}</details>`}).join('')+'<div class="row gap"><button data-newc>הוסף קורס</button></div>'}
const stSel=(c,t)=>`<select id="ts${c.id}${t.id}" data-t="${esc(c.id+'|'+t.id)}" data-f="st" data-n aria-label="מצב: ${esc(t.n)}">${ST.map((n,j)=>`<option value="${j}" ${t.st===j?'selected':''}>${n}</option>`).join('')}</select>`;
const maxSel=c=>`<label>בשבוע, עד<select id="mx${c.id}" data-c="${esc(c.id)}" data-f="max" data-n>${opt(c.max||0,[[0,'בלי הגבלה'],...[2,3,4,5,6,8,10].map(h=>[h*60,h+' שעות'])])}</select></label>`;
const cFields=c=>`<label>שם הקורס<input id="cn${c.id}" data-c="${esc(c.id)}" data-f="n" value="${esc(c.n)}"></label><label>נקודות זכות<input type="number" min="0.5" max="20" step="0.5" id="cr${c.id}" data-c="${esc(c.id)}" data-f="cr" data-n value="${c.cr}"></label>${diffSel(c)}${maxSel(c)}${CFG.tasks&&CFG.tasks[c.id]?'':`<label>סוג הקורס<select id="ck${c.id}" data-c="${esc(c.id)}" data-f="k">${Object.entries(KIND).map(([k,n])=>`<option value="${k}" ${(c.k||'calc')===k?'selected':''}>${n}</option>`).join('')}</select></label>`}${dateIn(c)}`;
const opt=(v,o)=>{const l=o.slice();if(!l.some(x=>x[0]===v))l.push([v,hr(v||0)]);return l.map(([a,n])=>`<option value="${a??''}" ${a===v?'selected':''}>${n}</option>`).join('')};
const HL=[[60,'שעה'],[90,'שעה וחצי'],[120,'שעתיים'],[180,'3 שעות'],[240,'4 שעות'],[300,'5 שעות'],[400,'6.5 שעות'],[480,'8 שעות']],FR=[[1,'רוב הזמן'],[.5,'בערך חצי'],[0,'לא']];
const dayBtns=(k,a)=>`<div class="row">${DN.map((n,i)=>`<button id="${k}${i}" data-dy="${k}|${i}" aria-pressed="${a.includes(i)}">${n}</button>`).join('')}</div>`;
const timeIn=(p,v,n)=>`<label>${n}<input type="time" id="s-${p}" data-s="${p}" data-tm value="${v>=1440?'23:59':hm(v)}"></label>`;
const fWork=()=>`<h3>עבודה</h3><div class="set"><label>איך אני עובד<select id="s-wm" data-s="wm"><option value="none" ${S.wm==='none'?'selected':''}>לא עובד</option><option value="fixed" ${S.wm==='fixed'?'selected':''}>שעות קבועות</option><option value="shift" ${S.wm==='shift'?'selected':''}>משמרות שמשתנות</option></select></label>
  ${S.wm==='fixed'?timeIn('job.s',S.job.s,'מתחיל ב')+timeIn('job.e',S.job.e,'מסיים ב'):''}${S.wm!=='none'?`<label>אפשר ללמוד בזמן העבודה<select id="s-work" data-s="work" data-n>${opt(S.work,FR)}</select></label>`:''}${S.wm!=='none'&&CFG.patrol?`<label>למידה בסייר (12 שעות)<select id="s-patrol" data-s="patrol" data-n>${opt(S.patrol,FR)}</select></label>`:''}</div>
  ${S.wm==='fixed'?`<p class="m gap">ימי עבודה</p>${dayBtns('job',S.job.days)}<br>`:S.wm==='shift'?`<p class="m gap">את המשמרות בוחרים בלחיצה על היום במסך "שבוע"${CFG.shiftApp?', והן גם נכנסות לבד מאפליקציית המשמרות':''}.</p>`:''}`;
const fTime=()=>`<h3>כמה ומתי ללמוד</h3><div class="set"><label>ביום פנוי, עד<select id="s-load" data-s="load" data-n>${opt(S.load,HL)}</select></label>${S.wm!=='none'?`<label>ביום עבודה, בבית, עד<select id="s-loadW" data-s="loadW" data-n>${opt(S.loadW??null,[[null,'כמו ביום פנוי'],[0,'לא לומד'],...HL])}</select></label>`:''}
  <label>בשבוע, עד<select id="s-week" data-s="week" data-n>${opt(S.week,[[0,'בלי הגבלה'],...[5,8,10,12,15,20,25,30,35,40].map(h=>[h*60,h+' שעות'])])}</select></label>${S.wm==='shift'?`<label>בשבוע שעוד אין לו סידור<select id="s-real" data-s="real" data-n>${opt(S.real||0,[[0,'כאילו הוא פנוי'],...[10,15,20,25,30,35,40].map(h=>[h*60,h+' שעות'])])}</select></label>`:''}
  <label>מתי אני הכי חד<select id="s-peak" data-s="peak">${Object.entries({m:'בוקר (09–13)',n:'צהריים (12–17)',e:'ערב (17–21:30)',x:'לילה (20–24)'}).map(([k,n])=>`<option value="${k}" ${S.peak===k?'selected':''}>${n}</option>`).join('')}</select></label>${timeIn('ws',S.ws,'לא ללמוד לפני')}${S.wm==='shift'?timeIn('weH',homeEnd(),'בבית, לא ללמוד אחרי')+timeIn('we',S.we,'במשמרת לילה, לא ללמוד אחרי'):timeIn('we',S.we,'לא ללמוד אחרי')}</div><p class="m gap">ימי חופש קבועים. חופש חד-פעמי מסמנים במסך "שבוע".</p>${dayBtns('off',S.offd)}<br>`;
const fClass=()=>`<h3>שיעורים</h3><div class="set"><label>ברירת המחדל שלי<select id="s-attDef" data-s="attDef" data-b><option value="1" ${S.attDef?'selected':''}>הולך לשיעורים</option><option value="" ${S.attDef?'':'selected'}>לומד לבד, לא הולך</option></select></label></div><p class="m gap">לשבוע מסוים בוחרים במסך "שבוע", בכפתור "שיעורים".</p>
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
const adopt=o=>{S={...copy(DEF),...copy(o)};if(CFG.onboard&&!S.setup&&!S.courses.some(c=>c.n||c.tp.length))S.courses=copy(DEF.courses);if(CFG.migrate)CFG.migrate(S);S.classes.forEach((c,i)=>{if(!c.id){let n=i;while(S.classes.some(k=>k.id==='k'+n))n++;c.id='k'+n}});const T=today();for(const k in S.pins)if(k.slice(0,10)<T)delete S.pins[k]};
function save(quiet){if(undoS){undoS=null;$('toast').hidden=true} /* undo restores a whole snapshot, so it ends with the next change */
  if(quiet)stale=true;else draw();if(!ready){$('save').textContent='עוד לא נטען, השינוי לא נשמר';return}clearTimeout(timer);$('save').textContent='שומר…';timer=setTimeout(flush,400)}
/* a save that failed is tried again by itself, and a bar on top says so until it works */
let unsaved=false,tries=0;
function warnSave(on){unsaved=on;let b=$('sv');if(!on){tries=0;if(b)b.remove();return}
  if(!b){b=document.createElement('div');b.id='sv';b.setAttribute('role','alert');b.innerHTML='<span><b>השינוי האחרון עוד לא נשמר.</b> מנסה שוב לבד. לא לסגור את הדף.</span><button data-svnow>נסה עכשיו</button>';document.body.prepend(b)}}
async function flush(){timer=0;if(!ref){try{localStorage.setItem(CFG.key,JSON.stringify(S));$('save').textContent='נשמר בדפדפן הזה'}catch(e){$('save').textContent='הדפדפן חוסם שמירה'}return}
  if(busy){again=true;return}busy=true;let ok=true;try{await ref.set(copy(S));$('save').textContent='נשמר'}catch(e){ok=false;$('save').textContent='השמירה נכשלה'}busy=false;warnSave(!ok);
  if(again){again=false;flush()}else if(!ok&&!timer)timer=setTimeout(flush,[3e3,1e4,3e4][Math.min(tries++,2)])}
addEventListener('online',()=>{if(unsaved){clearTimeout(timer);flush()}});addEventListener('beforeunload',e=>{if(unsaved)e.preventDefault()});
const setDay=(d,o)=>{const n={...day(d),...o};for(const k in n)if(n[k]==null||n[k]==='')delete n[k];if(Object.keys(n).length)S.days[d]=n;else delete S.days[d];save()};
const find=k=>[R,...(R2?[R2]:[]),...(off?[plan(0)]:[])].flatMap(r=>r.days).flatMap(x=>x.sl).find(s=>s.key===k);
/* something learned and not marked in time: on a past day it goes after what is already there */
function addLog(d,c,t,l){const T=today(),p=d<T,sp=span(shf(d)),s=p?Math.max(sp?sp[0]+15:S.ws,...S.log.filter(e=>e.d===d).map(e=>e.s+e.l)):Math.max(0,nowMin()-l);finish({d,s,l,c:c.id,t:t.id,tn:t.n,ty:t.st?'prac':'new'},!t.st,1)}
const mins=i=>{const l=Math.round(+i.value);if(l>=5&&l<=600)return l;i.focus();toast('כמה דקות למדת? מספר בין 5 ל-600.');return 0},later=(a,b)=>a&&a>b?a:b;
function finish(b,adv,x){const was=JSON.stringify(S),c=course(b.c),t=c.tp.find(t=>t.id===b.t),e={id:uid(''),d:b.d,s:b.s,l:b.l,c:b.c,t:b.t,tn:b.vid?tt(b):b.tn,ty:b.ty};if(x)e.x=1;
  if(t){e.pst=t.st;e.ph=t.h||1;e.pp=t.part||0;e.pld=t.ld||'';e.pla=t.last||'';if(b.ty==='new'){t.ld=later(t.ld,b.d);t.part=1;if(adv){if(b.vid&&+c.rec.n){e.prn=c.rec.n;c.rec.n=+c.rec.n+1}if((t.h||1)>1){t.H=t.H||t.h;t.h--}else t.st=1}}
    else if(adv&&b.ty==='prac'&&t.st&&t.st<3)t.st++;t.last=later(t.last,b.d)}S.log.push(e);delete S.pins[b.key];open=null;nowO=false;save();toast(`נרשמו ${b.l} דקות ב${c.n}.`,was)}
const tOf=q=>{const[a,i]=q.split('|'),c=course(a);return[c,c&&c.tp.find(t=>t.id===i)]};

const seen=()=>{const p=$('pop');if(p){p.focus({preventScroll:true});if(!NAR.matches)p.scrollIntoView({block:'nearest'})}};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b){if(open&&view==='week'&&e.target.isConnected&&!e.target.closest('#pop'))shut();return}const q=b.dataset,snap=()=>JSON.stringify(S);
  if(q.go){sel='';w3='';off=0;nowO=false;go(q.go)}
  else if(q.ev){off=0;view='week';wkT=null;w3=q.day;open=q.ev;draw();scrollTo(0,0);seen()}
  else if(q.day){sel=q.day;open=null;draw()}
  else if('now'in q){nowO=!nowO;draw()}
  else if('sh'in q)shifts(true);
  else if(q.pl){const[c,t]=tOf($('pt'+q.pl).value||'|'),l=t&&mins($('pm'+q.pl));if(l)addLog(q.pl,c,t,l)}
  else if('svnow'in q){clearTimeout(timer);flush()}
  else if('shut'in q)shut();
  else if('open'in q){if(open===q.open)return shut();open=q.open;draw();seen()}
  else if(q.a==='skip'){const o=snap();S.skip.push(q.k);S.skip=S.skip.slice(-80);delete S.pins[q.k];open=null;save();toast('הקטע ירד מהתכנית.',o)}
  else if(q.a){const s=find(q.k),i=b.closest('[data-box]').querySelector('input'),l=Math.round(+i.value);if(!s)return draw();if(!(l>=5&&l<=600)){i.focus();return toast('כמה דקות למדת? מספר בין 5 ל-600.')}i.value=i.defaultValue;finish({...s,l},q.a==='ok')}
  else if(q.undo){const i=S.log.findIndex(l=>l.id===q.undo),l=S.log[i];if(!l)return;S.log.splice(i,1);const c=course(l.c),t=c&&c.tp.find(t=>t.id===l.t);if(t&&l.pst!=null){t.st=l.pst;if(l.ph)t.h=l.ph;t.part=l.pp||0;if(l.prn&&c.rec)c.rec.n=l.prn;t.ld=l.pld;t.last=l.pla}save()}
  else if(q.off){const v=!isOff(q.off);setDay(q.off,{off:v===S.offd.includes(wd(q.off))?null:v})}else if(q.cl){const[d,k]=q.cl.split('|'),all=cls(d).map(c=>c.id),on=goes(d).map(c=>c.id),v=on.includes(k)?on.filter(x=>x!==k):[...on,k],a=v.length===all.length?true:v.length?v:false;setDay(d,{att:a===!!S.attDef?null:a})}
  else if(q.take)settle(q.take,true);else if(q.mine)settle(q.mine,false);
  else if(q.nw)setDay(q.nw,{nw:day(q.nw).nw?null:1});
  else if(q.up){const[c,t]=tOf(q.up),i=c.tp.indexOf(t);if(i>0){c.tp.splice(i-1,0,c.tp.splice(i,1)[0]);save()}}
  else if(q.ed){ed=ed===q.ed?null:q.ed;draw()}
  else if(q.del){const o=snap(),[c,t]=tOf(q.del);c.tp.splice(c.tp.indexOf(t),1);save();toast(`"${t.n}" נמחק.`,o)}
  else if(q.add){const c=course(q.add),x=$('ad'+c.id),n=addT(c,x.value,0);x.value='';if(n)save();else x.focus()}
  else if(q.rec){const c=course(q.rec);if(c.rec)delete c.rec;else c.rec={n:1,of:0};save()}
  else if(q.delc){const o=snap(),c=course(q.delc);S.courses.splice(S.courses.indexOf(c),1);save();toast(`"${c.n||'הקורס'}" נמחק.`,o)}
  else if('newc'in q){const c=newCourse();if(S.setup){c.n='קורס חדש';ed=c.id}save();const f=$('cn'+c.id);if(f){f.focus();f.select()}}
  else if('newk'in q){S.classes.push({id:uid('k'),w:0,n:'שיעור',s:600,e:720,cs:[]});save()}else if(q.delk){const o=snap();S.classes.splice(+q.delk,1);save();toast('השיעור נמחק.',o)}
  else if(q.dy){const[k,i]=q.dy.split('|'),a=k==='job'?S.job.days:S.offd,j=a.indexOf(+i);if(j<0)a.push(+i);else a.splice(j,1);save()}
  else if(q.w)wStep(+q.w);
  else if('undoall'in q){if(undoS){S=JSON.parse(undoS);undoS=null;$('toast').hidden=true;save()}}
  else if('exp'in q){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download=`study-plan-backup-${today()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
  else if('reset'in q){const o=snap();S=copy(DEF);step=0;save();toast('הכול אופס.',o)}
  else if(b.id==='prev')turn(-1);else if(b.id==='next')turn(1);else if(b.id==='now0')turn(0)});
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
  else if(q.s){let v='b'in q?!!t.value:val();if(v==null&&q.s!=='loadW')return;const p=q.s.split('.');if((q.s==='we'||q.s==='weH')&&v>=1439)v=1440;p.length>1?S[p[0]][p[1]]=v:S[p[0]]=v;save(quiet)}
  else if(t.id==='lc')fillT()});
document.addEventListener('focusout',()=>{if(stale)setTimeout(()=>{if(stale)draw()},400)});
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(VIEWS.some(v=>v[0]===h))go(h)});
$('log').onsubmit=e=>{e.preventDefault();const c=course($('lc').value),t=c&&c.tp.find(t=>t.id===$('lt').value);if(!t)return toast('קודם צריך להוסיף נושאים במסך "חומר".');const l=mins($('lm'));if(l)addLog(sel&&sel<today()?sel:today(),c,t,l)};

/* shifts come from the shift app, which runs unseen behind this page. It is opened only when the week's schedule is still missing here
   (from CFG.shiftDay on: next week's), or on the button. D.app = the last value the app gave.
   A shift changed here by hand is kept, and when the schedule changes the same day the page asks which one counts (conf) */
let inbox=null,conf={},shBad=false,shRun=0,shAsked=false;
const shNeed=()=>{const T=iso(new Date()),w=wd(T)>=(CFG.shiftDay??4)?add(sun(T),7):sun(T);return!!S.shQ||![0,1,2,3,4,5,6].some(i=>day(add(w,i)).app)};
/* a question that waits for an answer is remembered, so the next visit asks it again */
const shKeep=()=>{const q=Object.keys(conf).length>0;if(q===!!S.shQ)return false;if(q)S.shQ=1;else delete S.shQ;return true};
const shTxt=b=>b?`${b.n} ${hm(b.s)}–${hm(b.e)}`:'בלי משמרת',shVal=b=>b?b.s+'-'+b.e:'';
const soft=()=>{const a=document.activeElement;if(a&&/^(date|time|text|number)$/.test(a.type))stale=true;else draw()};
function sync(){if(!inbox||!ready)return;const by={},tm=x=>/^\d\d:\d\d$/.test(x||'')?mt(x):null,was=JSON.stringify(conf);
  for(const x of inbox.shifts){const s=tm(x.start),e=tm(x.end);if(!/^\d{4}-\d\d-\d\d$/.test(x.date||'')||s==null||e==null)continue;
    const len=(e-s+1440)%1440;if(by[x.date]&&by[x.date].len>=len)continue;by[x.date]={s,e,len,n:Object.keys(SH).find(k=>SH[k][0]===s&&SH[k][1]===e)||String(x.label||'משמרת').slice(0,30)}}
  let n=0;conf={};for(const d of new Set([...Object.keys(by),...Object.keys(S.days).filter(d=>day(d).app)])){if(d<inbox.from)continue;
    const b=by[d],v=shVal(b),D=day(d),mine=shVal(D.shift);if(v===(D.app||''))continue;
    if(mine!==v&&mine!==(D.app||'')&&d>=today()){conf[d]=b||null;continue}
    takeShift(d,b);n++}
  if(shKeep())n++;if(n)save();else if(JSON.stringify(conf)!==was||view==='week')soft()}
function takeShift(d,b){const o={...day(d)};if(b){o.shift={n:b.n,s:b.s,e:b.e};o.app=shVal(b)}else{delete o.shift;delete o.app}if(Object.keys(o).length)S.days[d]=o;else delete S.days[d]}
function settle(d,app){if(!(d in conf))return;const b=conf[d];delete conf[d];if(app)takeShift(d,b);else{const o={...day(d)};if(b)o.app=shVal(b);else delete o.app;if(Object.keys(o).length)S.days[d]=o;else delete S.days[d]}shKeep();save()}
const shLine=()=>{if(!CFG.shiftApp||!CL)return'';if(shRun)return'מושך את הסידור…';if(shBad)return'לא הצלחתי למשוך את הסידור.';
  const l=Object.keys(S.days).filter(d=>day(d).app).sort().pop()||'';return l>=today()?`המשמרות מעודכנות עד ${pd(l).getDate()}.${pd(l).getMonth()+1}`:'אין משמרות קרובות בסידור.'};
async function shifts(hand){const id=++seq,end=ok=>{if(shRun!==id)return;clearTimeout(tm);shRun=0;shBad=!ok;if(ok&&hand)toast('הסידור מעודכן.');if(view==='week')soft()},tm=setTimeout(()=>end(false),20000);
  shRun=id;shBad=false;if(view==='week')soft();const old=$('shApp');if(old)old.remove();
  const box=document.createElement('div');box.id='shApp';box.inert=true;box.setAttribute('aria-hidden','true');document.body.append(box);
  try{const em=await claude.use('embed');if(!em||!em.render)return end(false);
    const h=await em.render(box,{server:'Artifacts',tool:'render_artifact',input:{slug:CFG.shiftApp,input:{want:'shifts'}}});
    h.onMessage(m=>{const x=m&&m.type==='shifts'?m:m&&m.data;if(box.isConnected&&x&&x.type==='shifts'&&Array.isArray(x.shifts)&&/^\d{4}-/.test(x.from||'')){inbox=x;sync();if(shRun===id)end(true);else shBad=false}});
    h.onStatus(q=>{if(q&&(q.status==='blocked'||q.status==='fallback'))end(false)})}catch(e){end(false)}}

/* start */
const h0=location.hash.slice(1);if(VIEWS.some(v=>v[0]===h0))view=h0;
if(CL){adopt({});draw();
  (async()=>{try{const[db,u]=await Promise.all([claude.use('db'),claude.use('user')]);const id=u&&await u.id();if(!db||!id)throw 0;ref=db.doc('data/users/'+id+'/state');
    ref.onSnapshot(s=>{if(busy||timer||unsaved)return;const was=canon(S);if(s.exists){adopt(s.data());ready=true;$('save').textContent='נשמר בחשבון שלך'}else if(!s.metadata||!s.metadata.fromCache){ready=true;$('save').textContent='מוכן'}
      if(canon(S)!==was){const a=document.activeElement;if(a&&/^(date|time|text|number)$/.test(a.type))stale=true;else draw()}sync();if(ready&&!shAsked&&CFG.shiftApp){shAsked=true;if(shNeed())shifts()}},()=>{$('save').textContent='השמירה לא זמינה כרגע'})}catch(e){$('save').textContent='תצוגה בלבד, בלי שמירה'}})()}
else{let o=null;try{o=JSON.parse(localStorage.getItem(CFG.key))}catch(e){}adopt(o||{});ready=true;$('save').textContent=o?'נשמר בדפדפן הזה':'';draw();
  addEventListener('storage',e=>{if(e.key===CFG.key&&e.newValue){try{adopt(JSON.parse(e.newValue));draw()}catch(x){}}})}
setInterval(()=>{const a=document.activeElement;if(!a||!/SELECT|INPUT|TEXTAREA/.test(a.tagName))draw()},300000);
}
