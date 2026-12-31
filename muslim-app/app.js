{
const $=s=>document.querySelector(s),main=$('#main'),A=adhan;
const PRAY=['fajr','dhuhr','asr','maghrib','isha'],ALL=['fajr','sunrise',...PRAY.slice(1)],LANGS=['en','it','ar'];
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');

// ---------- saved state (this browser only) ----------
const lang0=LANGS.find(l=>(navigator.language||'').startsWith(l))||'en';
const S={lang:lang0,size:0,h24:true,city:null,guess:false,method:'auto',madhab:'shafi',adj:{},hij:0,log:{},marks:[],last:null,tr:true,bead:{p:0,t:33,n:0},beads:{},adh:{},...read()};
function read(){try{return JSON.parse(localStorage.getItem('muslim-app'))||{}}catch{return {}}}
function save(){try{localStorage.setItem('muslim-app',JSON.stringify(S))}catch{}}
if(!LANGS.includes(S.lang))S.lang='en';

// ---------- words, numbers, dates ----------
const loc=()=>S.lang==='ar'?'ar-EG':S.lang==='it'?'it-IT':'en-GB';
const num=n=>new Intl.NumberFormat(loc(),{useGrouping:false}).format(n);
const t=(k,v={})=>WORDS[k][LANGS.indexOf(S.lang)].replace(/\{(\w)\}/g,(_,x)=>v[x]);
const pad=n=>String(n).padStart(2,'0'),key=d=>`${d.y}-${pad(d.m)}-${pad(d.d)}`;
const tz=()=>S.city[4];
// calendar day in the chosen city, as {y,m,d}
function dayIn(at=new Date()){const p={};for(const x of new Intl.DateTimeFormat('en-US-u-ca-gregory',{timeZone:tz(),year:'numeric',month:'numeric',day:'numeric'}).formatToParts(at))p[x.type]=+x.value;return{y:p.year,m:p.month,d:p.day}}
const utc=d=>new Date(Date.UTC(d.y,d.m-1,d.d,12));
const plus=(d,n)=>{const x=new Date(Date.UTC(d.y,d.m-1,d.d+n,12));return{y:x.getUTCFullYear(),m:x.getUTCMonth()+1,d:x.getUTCDate()}};
const fmtDay=(d,o)=>new Intl.DateTimeFormat(loc()+'-u-ca-gregory',{timeZone:'UTC',...o}).format(utc(d));
const time=(d,bare)=>{if(!d||isNaN(d))return'–';const f=new Intl.DateTimeFormat(loc(),{timeZone:tz(),hour:S.h24?'2-digit':'numeric',minute:'2-digit',hourCycle:S.h24?'h23':'h12'});return bare?f.formatToParts(d).filter(p=>p.type!=='dayPeriod').map(p=>p.value).join('').trim():f.format(d)};
const hijF=new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura',{timeZone:'UTC',year:'numeric',month:'numeric',day:'numeric'});
const hij=d=>{const p={};for(const x of hijF.formatToParts(utc(plus(d,S.hij))))p[x.type]=parseInt(x.value);return p};
const hname=m=>HMONTHS[m-1][LANGS.indexOf(S.lang)],hyear=y=>num(y)+(S.lang==='ar'?' هـ':S.lang==='it'?' H':' AH');
const hijText=d=>{const h=hij(d);return`${num(h.day)} ${hname(h.month)} ${hyear(h.year)}`};
// the Islamic day starts at Maghrib, so after sunset it is already the next one
const islDay=()=>{const d=dayIn();return new Date()>=times(d).maghrib?plus(d,1):d};

// ---------- prayer times ----------
const method=()=>S.method!=='auto'&&METHODS[S.method]?S.method:BY_COUNTRY[S.city[1]]||'MuslimWorldLeague';
const coords=()=>new A.Coordinates(S.city[2],S.city[3]);
function times(d){
 const p=A.CalculationMethod[method()](),c=coords();
 p.madhab=S.madhab==='hanafi'?A.Madhab.Hanafi:A.Madhab.Shafi;
 p.highLatitudeRule=A.HighLatitudeRule.recommended(c);
 p.polarCircleResolution=A.PolarCircleResolution.AqrabYaum;
 for(const k of ALL)p.adjustments[k]=S.adj[k]||0;
 if(method()==='UmmAlQura'&&hij(d).month===9)p.adjustments.isha+=30; // Umm al-Qura adds half an hour in Ramadan
 return new A.PrayerTimes(c,new Date(d.y,d.m-1,d.d),p)}
function around(now=new Date()){
 const d=dayIn(now),list=[];
 for(const o of[-1,0,1]){const x=times(plus(d,o));for(const k of ALL)list.push({k,at:x[k],d:plus(d,o)})}
 list.sort((a,b)=>a.at-b.at);
 const i=list.findIndex(x=>x.at>now),nx=list.slice(i).find(x=>x.k!=='sunrise');
 return{d,cur:list[i-1],stop:list[i],next:nx,t:times(d)}}
const pname=(k,d)=>k==='dhuhr'&&utc(d).getUTCDay()===5?t('jumua'):t(k);
function left(ms){const m=Math.max(0,Math.ceil(ms/6e4)),h=Math.floor(m/60),f=(v,unit)=>new Intl.NumberFormat(loc(),{style:'unit',unit,unitDisplay:h&&unit==='minute'||unit==='hour'?'short':'long'}).format(v);return[h&&f(h,'hour'),(m%60||!h)&&f(m%60,'minute')].filter(Boolean).join(' ')}

// ---------- data files ----------
const got={},data=n=>got[n]??=fetch(`data/${n}.json`).then(r=>{if(!r.ok)throw Error(n);return r.json()}).catch(e=>{delete got[n];throw e});
const ic=(p,c='')=>`<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
const I={today:'M4 21V12a8 8 0 0 1 16 0v9M2 21h20M12 4V2M9 21v-5a3 3 0 0 1 6 0v5',quran:'M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14',dhikr:'M12 3a7 7 0 1 0 .1 0M12 17v5M9 22h6',qibla:'M12 2a10 10 0 1 0 .1 0M15.500 8.500l-2 5-5 2 2-5z',options:'M4 7h9M19 7h1M4 17h1M11 17h9M16 4v6M8 14v6',tick:'M5 12l5 5 9-10',mark:'M6 3h12v18l-6-5-6 5z',back:'M15 5l-7 7 7 7',fwd:'M9 5l7 7-7 7'};
function toast(m){const e=$('#toast');e.textContent=m;e.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>e.classList.remove('on'),3500)}

// ---------- the sky over the town ----------
const SKY={night:['#0c1747','#2f52ac','#2a4798','#1a3076','#0b1846','#fff'],dawn:['#1f3f96','#f2a7a0','#8583c4','#4450a0','#1b2a6b','#fff'],day:['#5fcbdc','#dcf6f1','#97d8d6','#3c9fb0','#125e80','#0b1f55'],asr:['#74c5d6','#ffdca8','#a3cfc4','#4792a6','#1a4f7c','#0b1f55'],dusk:['#40349a','#ff8d68','#a4589b','#5a3a8d','#251f61','#fff']};
function scene(a,now){
 const T=a.t,mood=now<T.fajr?'night':now<T.sunrise?'dawn':now<T.asr?'day':now<T.maghrib?'asr':now<T.isha?'dusk':'night',c=SKY[mood];
 const up=now>=T.sunrise&&now<T.maghrib,f=up?(now-T.sunrise)/(T.maghrib-T.sunrise):mood==='night'?.72:.8;
 const x=S.lang==='ar'?480-f*200:up?520+f*200:690,y=up?400-Math.sin(f*Math.PI)*190:150,stars=!up&&[[80,60],[210,130],[330,40],[455,95],[560,30],[640,150],[770,60],[880,110],[950,40],[520,190],[150,220],[700,230]].map(([p,q],i)=>`<circle cx="${p}" cy="${q}" r="${i%3?2:3.4}"/>`).join('');
 const lit=mood==='day'||mood==='asr'?c[2]:'#ffd98a',dome=(X,Y,r,F)=>`<path d="M${X-r} ${Y}c${-r*.35} ${-r*1.05} ${r*.55} ${-r*1.25} ${r} ${-r*1.75}c${r*.45} ${r*.5} ${r*1.35} ${r*.7} ${r} ${r*1.75}z" fill="${F}"/><path d="M${X} ${Y-r*1.7}v${-r*.5}" stroke="${F}" stroke-width="4"/>`;
 const tower=(X,Y,F)=>`<path d="M${X-13} 640V${Y+60}h26v580zM${X-20} ${Y+52}h40v12h-40zM${X-9} ${Y+52}V${Y+18}h18v34zM${X-13} ${Y+18}q0-22 13-40 13 18 13 40z" fill="${F}"/>`;
 const win=(X,Y)=>`<path d="M${X-9} ${Y}v-22q0-11 9-18 9 7 9 18v22z" fill="${lit}"/>`;
 document.documentElement.style.setProperty('--s1',c[0]);
 return[c[5],`<svg viewBox="0 0 1000 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="${c[0]}"/><stop offset=".85" stop-color="${c[1]}"/></linearGradient></defs><path d="M0 0h1000v600H0z" fill="url(#g)"/>
 ${stars?`<g fill="#fff" opacity=".8">${stars}</g>`:''}
 ${up?`<circle cx="${x}" cy="${y}" r="74" fill="#fff" opacity=".28"/><circle cx="${x}" cy="${y}" r="46" fill="${mood==='asr'?'#ffb64a':'#fff3bd'}"/>`:mood==='dusk'?`<circle cx="${x}" cy="452" r="64" fill="#ffd0a0"/>`:`<path d="M${x} ${y}a48 48 0 1 0 46 66 38 38 0 1 1-46-66z" fill="#fff6dc"/>`}
 <path d="M0 470q140-70 300-20t330-20 370 10v160H0z" fill="${c[2]}"/>
 <g fill="${c[3]}"><path d="M0 510h70v-34h60v22h50v-46h64v58h90v-26h70v26h330v-40h60v24h56v-50h70v32h80v124H0z"/></g>${dome(212,456,26,c[3])}${dome(885,446,28,c[3])}${tower(110,410,c[3])}
 ${tower(420,310,c[4])}${tower(745,335,c[4])}${dome(582,480,74,c[4])}${dome(486,512,36,c[4])}${dome(680,512,36,c[4])}
 <path d="M0 560h120v-22h80v14h110v-26h136V508h274v28h110v-20h70v26h100v58H0zM446 466h272v90H446z" fill="${c[4]}"/><path d="M718 506v50h-272v-50z" fill="${c[4]}"/>
 ${[480,520,644,684].map(X=>win(X,548)).join('')}<path d="M560 600v-60q0-26 22-44 22 18 22 44v60z" fill="${lit}"/>${[52,160,262,372,800,862,950].map((X,i)=>`<path d="M${X} ${566+i%2*8}h11v14h-11z" fill="${lit}"/>`).join('')}</svg>`]}

// ---------- today ----------
let sel=null,mon=null;
const EV=[['ramadan',9,1],['fitr',10,1],['arafah',12,9],['adha',12,10],['newyear',1,1],['ashura',1,10]];
function hero(){const now=new Date(),a=around(now),[ink,svg]=scene(a,now);
 $('#sky').style.setProperty('--si',ink);
 $('#sky').innerHTML=svg+`<div class="wrap"><div class="head"><button data-act="place">${esc(cityName())}</button><button class="date" data-act="cal">${hijText(islDay())}</button></div><h1>${pname(a.next.k,a.next.d)}</h1><p class="count">${t('nextIn',{t:time(a.next.at),c:left(a.next.at-now)})}</p></div>`;
 return a}
function cityName(){return S.city[0]||t('here')}
function which(a=around()){const n=new Date(),T=a.t;return n<T.fajr||n>=T.isha?'sleep':n<T.asr?'morning':'evening'}
function events(d){const out=[];for(let i=0;i<356&&out.length<4;i++){const x=plus(d,i),h=hij(x),e=EV.find(e=>e[1]===h.month&&e[2]===h.day);if(e)out.push([e[0],x,i])}return out}
async function today(){
 main.innerHTML='<div id="sky"></div><div id="below"></div>';const a=hero();
 if(!sel||key(sel)>key(a.d)||key(sel)<key(plus(a.d,-6)))sel=a.d;
 let done=0,n=0,w=which(a);try{const L=(await data('adhkar'))[w];n=L.length;done=L.filter((x,i)=>adhDone(w,i,x)).length}catch{}
 if(route()!=='today')return;
 $('#below').innerHTML=`<section class="wrap cols"><div><div class="top"><h2>${t('yourDay')}</h2>${S.guess?`<button class="btn" data-act="place">${t('guess')}</button>`:''}</div><div id="week"></div><ul id="times"></ul><p class="note" style="margin-top:12px">${t('tickHint')}</p></div>
 <div>${n?`<a class="go" href="#dhikr" data-set="${w}">${ic(I.dhikr)}<span><b>${t({morning:'nowM',evening:'nowE',sleep:'nowS'}[w])}</b><small>${t('openNow',{d:num(done),n:num(n)})}</small></span></a>`:''}
 <h2>${t('coming')}</h2><ul class="ev">${events(a.d).map(([k,x,i])=>`<li><span><b>${t(k)}</b><small>${fmtDay(x,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</small></span><span>${i===0?t('today'):i===1?t('tomorrow'):t('inDays',{n:num(i)})}</span></li>`).join('')}</ul><p class="note" style="margin-top:12px">${t('eventNote')}</p></div></section>
 <section class="wrap" id="cal"></section><section class="wrap" id="month"></section>`;
 days(a);cal=first(islDay());calendar();mon={y:a.d.y,m:a.d.m};month(a.d)}
// ---------- hijri calendar: cal is the common date of the 1st of the shown month ----------
let cal=null;
const first=d=>plus(d,1-hij(d).day);
const hop=n=>{cal=n>0?first(plus(cal,31)):first(plus(cal,-1))};
function calendar(){const h=hij(cal),now=islDay(),end=first(plus(cal,31)),L=[];for(let d=cal;key(d)<key(end);d=plus(d,1))L.push(d);
 const ws=S.lang==='ar'?6:1,gap=(utc(cal).getUTCDay()-ws+7)%7,wd=Array.from({length:7},(_,i)=>plus({y:2024,m:9,d:1},(i+ws)%7)),ev=d=>{const x=hij(d);return EV.find(e=>e[1]===x.month&&e[2]===x.day)};
 const o={day:'numeric',month:'long',year:'numeric'},E=L.filter(ev);
 $('#cal').innerHTML=`<div class="top"><div><h2>${t('cal')}</h2><p class="big">${hname(h.month)} ${hyear(h.year)}</p><p>${fmtDay(cal,o)} – ${fmtDay(L.at(-1),o)}</p></div><div class="row"><select id="hm" aria-label="${t('calMonth')}">${HMONTHS.map((_,i)=>`<option value="${i+1}">${num(i+1)}. ${hname(i+1)}</option>`).join('')}</select><button class="btn" data-hop="-1">${t('prev')}</button><button class="btn" data-hop="0">${t('backToday')}</button><button class="btn" data-hop="1">${t('next')}</button></div></div>
 <div class="grid">${wd.map(d=>`<span class="wd">${fmtDay(d,{weekday:'short'}).replace(/^ال/,'')}</span>`).join('')}${'<span></span>'.repeat(gap)}${L.map((d,i)=>`<div class="${key(d)===key(now)?'now':''}${ev(d)?' ev1':''}${utc(d).getUTCDay()===5?' fri':''}"${key(d)===key(now)?' aria-current="date"':''}><b>${num(i+1)}</b><small>${fmtDay(d,i===0||d.d===1?{day:'numeric',month:'short'}:{day:'numeric'})}</small></div>`).join('')}</div>
 ${E.length?`<ul class="ev">${E.map(d=>`<li><span><b>${t(ev(d)[0])}</b><small>${hijText(d)}</small></span><span>${fmtDay(d,{day:'numeric',month:'long'})}</span></li>`).join('')}</ul>`:''}<p class="note" style="margin-top:14px">${t('dusk')}</p>`;
 $('#hm').value=h.month;$('#hm').onchange=e=>{const m=+e.target.value;while(hij(cal).month!==m)hop(m-hij(cal).month);calendar();$('#hm').focus({preventScroll:true})}}
function days(a=around()){
 $('#week').innerHTML=[-6,-5,-4,-3,-2,-1,0].map(o=>{const x=plus(a.d,o),L=S.log[key(x)]||[];return`<button data-day="${key(x)}" aria-pressed="${key(x)===key(sel)}" aria-label="${fmtDay(x,{weekday:'long',day:'numeric',month:'long'})}, ${num(L.length)}/${num(5)}"><span>${fmtDay(x,{weekday:'short'}).replace(/^ال/,'')}</span><b>${num(x.d)}</b><span class="pips">${PRAY.map(p=>`<i class="${L.includes(p)?'on':''}"></i>`).join('')}</span></button>`}).join('');
 const T=times(sel),L=S.log[key(sel)]||[];
 $('#times').innerHTML=ALL.map(k=>`<li class="${k===a.next.k&&key(sel)===key(a.next.d)?'next':''}">${k==='sunrise'?'<span></span>':`<button class="tick" data-tick="${k}" aria-pressed="${L.includes(k)}" aria-label="${esc(t('prayed',{p:pname(k,sel)}))}"><span>${ic(I.tick)}</span></button>`}<span>${pname(k,sel)}</span><span class="t">${time(T[k])}</span></li>`).join('')}
function hspan(a,b){const x=hij(a),y=hij(b);let s=hname(x.month)+(x.year!==y.year?' '+num(x.year):'');for(let d=plus(first(a),31);key(d)<=key(b);d=plus(first(d),31)){const h=hij(d);if(h.month!==y.month)s+=', '+hname(h.month)}return s+(x.month!==y.month?' – '+hname(y.month):'')+' '+hyear(y.year)}
function month(td=dayIn()){const n=new Date(Date.UTC(mon.y,mon.m,0)).getUTCDate();
 $('#month').innerHTML=`<div class="top"><div><h2>${t('month')}</h2><p>${fmtDay({...mon,d:1},{month:'long',year:'numeric'})} (${hspan({...mon,d:1},{...mon,d:n})})</p></div><div class="row"><button class="btn" data-mon="-1">${t('prev')}</button><button class="btn" data-mon="1">${t('next')}</button></div></div><div class="scroll"><table><thead><tr><th scope="col">${t('day')}</th>${ALL.map(k=>`<th scope="col">${t(k)}</th>`).join('')}</tr></thead><tbody>${Array.from({length:n},(_,i)=>{const d={...mon,d:i+1},T=times(d);return`<tr class="${key(d)===key(td)?'now':''}"><td>${num(i+1)}</td>${ALL.map(k=>`<td>${time(T[k],true)}</td>`).join('')}</tr>`}).join('')}</tbody></table></div>`}

// ---------- quran ----------
let sur=null,ayah=null,query='';
const strip=s=>s.normalize('NFD').replace(/[\u0300-\u036f\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g,'').replace(/[ٱأإآ]/g,'ا').replace(/ى/g,'ي').toLowerCase();
const plain=s=>strip(s).replace(/[^a-z0-9\u0621-\u064a]/g,'');
const latin=s=>s.replace(/[٠-٩]/g,c=>c.charCodeAt()-1632);
const trFile=()=>S.lang==='it'?'quran-it':'quran-en';
const go=(s,a)=>`href="#surah-${s}${a?'-'+a:''}"`;
async function quran(){
 const L=await data('surahs');if(route()!=='quran')return;
 const nm=s=>S.lang==='ar'?L[s-1][0]:L[s-1][1];
 main.innerHTML=`<section class="wrap"><div class="top"><h1>${t('quran')}</h1>${S.last?`<a class="btn main" ${go(...S.last)}>${ic(I.quran)}${t('resume')}: ${esc(nm(S.last[0]))} ${num(S.last[1])}</a>`:''}</div>
 <input type="search" id="find" value="${esc(query)}" placeholder="${t('findQ')}" aria-label="${t('findQ')}" autocomplete="off"><div id="list" style="margin-top:18px"></div></section>`;
 const draw=async()=>{
  const raw=latin(query.trim()),p=plain(raw),ref=raw.match(/^(\d{1,3})\s*[:.]\s*(\d{1,3})$/);let h='';
  if(!p&&S.marks.length)h+=`<h2>${t('saved')}</h2><div class="row" style="margin:12px 0 26px">${S.marks.map(([s,a])=>`<a class="btn" ${go(s,a)}>${esc(nm(s))} ${num(s)}:${num(a)}</a>`).join('')}</div>`;
  if(ref&&L[ref[1]-1]&&+ref[2]>0&&+ref[2]<=L[ref[1]-1][3])h+=`<a class="btn main" ${go(+ref[1],+ref[2])}>${esc(nm(+ref[1]))} ${num(+ref[1])}:${num(+ref[2])}</a>`;
  const f=L.map((x,i)=>[x,i+1]).filter(([x,i])=>!p||String(i)===p||plain(x[0]).includes(p)||plain(x[1]).includes(p)||(S.lang==='en'&&plain(x[2]).includes(p)));
  if(!ref)h+=`<div id="surahs">${f.map(([x,i])=>`<a ${go(i)}><span class="star">${num(i)}</span><span><b>${esc(S.lang==='ar'?x[0]:x[1])}</b><small>${S.lang==='en'?esc(x[2])+', ':''}${t('verses',{n:num(x[3])})}</small></span>${S.lang==='ar'?`<small>${t(x[4]==='m'&&MED.has(i)?'med':'mec')}</small>`:`<span class="q n" lang="ar">${esc(x[0])}</span>`}</a>`).join('')}</div>`;
  $('#list').innerHTML=h;
  if(p.length<3||ref)return;const q0=query,ar=/[\u0621-\u064a]/.test(p),B=await data(ar?'quran-ar':trFile()).catch(()=>null);
  if(!B||query!==q0||!$('#list'))return;
  const out=[],want=strip(raw).trim();B.forEach((v,s)=>v.forEach((x,a)=>{if(strip(x).includes(want))out.push([s+1,a+1,x])}));
  if(!out.length){if(!f.length)$('#list').innerHTML=`<p>${t('none')}</p>`;return}
  $('#list').insertAdjacentHTML('beforeend',`<h2 style="margin-top:28px">${out.length>60?t('hitsMax',{m:num(60),n:num(out.length)}):t('hits',{n:num(out.length)})}</h2><ul class="hits">${out.slice(0,60).map(([s,a,x])=>`<li><a ${go(s,a)}><b>${esc(nm(s))} ${num(s)}:${num(a)}</b><p class="${ar?'q':''}">${esc(x)}</p></a></li>`).join('')}</ul>`)};
 let h;$('#find').oninput=e=>{query=e.target.value;clearTimeout(h);h=setTimeout(draw,180)};draw()}
const MED=new Set([2,3,4,5,8,9,13,22,24,33,47,48,49,55,57,58,59,60,61,62,63,64,65,66,76,98,99,110]);
let spy=null;
async function surah(){
 main.innerHTML=`<p class="wrap wait" role="status">${t('loading')}</p>`;const s=sur,[L,Q,T]=await Promise.all([data('surahs'),data('quran-ar'),data(trFile())]);if(route()!=='surah'||s!==sur)return;
 const x=L[s-1],tr=S.lang!=='ar'&&S.tr;
 main.innerHTML=`<div id="read"><div class="wrap"><div class="row"><a href="#quran">${ic(I.back,'flip')}${t('all')}</a>${S.lang!=='ar'?`<button data-act="tr" aria-pressed="${S.tr}">${ic(S.tr?I.tick:'M6 12h12')}${t('showTr')}</button>`:''}</div>
 <h1 class="q" lang="ar">${esc(x[0])}</h1><p>${num(s)}. ${S.lang==='ar'?'':esc(x[1])+(S.lang==='en'?', '+esc(x[2]):'')} ${t('verses',{n:num(x[3])})}, ${t(MED.has(s)?'med':'mec')}</p>${s!==1&&s!==9?`<p class="q" lang="ar" style="font-size:1.8rem">${esc(Q[0][0])}</p>`:''}</div></div>
 <section class="wrap ayat"><ol>${Q[s-1].map((v,i)=>`<li id="v${i+1}" data-a="${i+1}"><div class="bar"><span class="star">${num(i+1)}</span><button class="mark" data-mark="${i+1}" aria-pressed="${S.marks.some(m=>m[0]===s&&m[1]===i+1)}" aria-label="${t('save',{n:num(i+1)})}">${ic(I.mark)}</button></div><p class="q" lang="ar">${esc(v)}</p>${tr?`<p class="tr" lang="${S.lang}">${esc(T[s-1][i])}</p>`:''}</li>`).join('')}</ol>
 <div class="row" style="justify-content:space-between;margin-top:24px">${s>1?`<a class="btn" ${go(s-1)}>${ic(I.back,'flip')}${esc(S.lang==='ar'?L[s-2][0]:L[s-2][1])}</a>`:'<span></span>'}${s<114?`<a class="btn main" ${go(s+1)}>${esc(S.lang==='ar'?L[s][0]:L[s][1])}${ic(I.fwd,'flip')}</a>`:''}</div></section>`;
 if(ayah){const e=$('#v'+ayah);if(e){e.classList.add('hit');e.scrollIntoView({block:'start'});requestAnimationFrame(()=>e.scrollIntoView({block:'start'}))}}else scrollTo(0,0);
 S.last=[s,ayah||1];save();
 spy=new IntersectionObserver(es=>{const f=es.filter(e=>e.isIntersecting).map(e=>+e.target.dataset.a);if(f.length){S.last=[s,Math.min(...f)];save()}},{rootMargin:'-15% 0px -70%'});
 document.querySelectorAll('.ayat li').forEach(e=>spy.observe(e))}

// ---------- dhikr ----------
let set='tasbih';
const PH=[['سُبْحَانَ اللَّهِ','Subhan Allah'],['الْحَمْدُ لِلَّهِ','Al-hamdu lillah'],['اللَّهُ أَكْبَرُ','Allahu akbar'],['لَا إِلَٰهَ إِلَّا اللَّهُ','La ilaha illa Allah'],['أَسْتَغْفِرُ اللَّهَ','Astaghfiru Allah'],['سُبْحَانَ اللَّهِ وَبِحَمْدِهِ','Subhan Allahi wa bihamdih'],['اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ','Allahumma salli wa sallim ‘ala nabiyyina Muhammad']];
const dk=()=>key(dayIn()),cnt=(w,i)=>(S.adh.day===dk()&&S.adh[w]?.[i])||0,adhDone=(w,i,x)=>cnt(w,i)>=x.n;
async function dhikr(){
 const D=await data('adhkar');if(route()!=='dhikr')return;
 main.innerHTML=`<section class="wrap"><div class="top"><h1>${t('dhikr')}</h1></div><div class="tabs">${['tasbih',...Object.keys(D)].map(k=>`<button data-set="${k}" aria-pressed="${k===set}">${t(k)}</button>`).join('')}</div><div id="box"></div></section>`;
 $('.tabs [aria-pressed=true]').scrollIntoView({block:'nearest',inline:'center'});
 if(set==='tasbih')return beads();
 const L=D[set];
 $('#box').innerHTML=(set==='daily'?'':`<p id="prog"></p><div class="meter"><i></i></div>`)+`<ol class="adh">${L.map((x,i)=>{const [k,a,b,c]=x.src,r=k==='q'?`${t('quran')} ${num(a)}:${num(b)}${c>b?'–'+num(c):''}`:t('hisn',{n:num(a)});
  return`<li data-i="${i}">${x.when?`<h2>${t(x.when)}</h2>`:''}<p class="q" lang="ar">${esc(x.ar)}</p>${S.lang==='ar'?'':`<p class="tr">${esc(x[S.lang])}</p>`}<div class="foot"><small>${r}</small>${set==='daily'?'':`<button class="cnt" data-cnt="${i}"></button>`}</div></li>`}).join('')}</ol>${set==='daily'?'':`<button class="btn" data-act="again" style="margin-top:20px">${t('again')}</button>`}`;
 if(set!=='daily')L.forEach((x,i)=>paint(L,i))}
function paint(L,i){const n=cnt(set,i),x=L[i],e=$(`[data-i="${i}"]`),d=n>=x.n;e.classList.toggle('done',d);const b=e.querySelector('.cnt');b.innerHTML=(d?ic(I.tick):'')+`${num(Math.min(n,x.n))} / ${num(x.n)}`;
 const k=L.filter((y,j)=>adhDone(set,j,y)).length;$('#prog').textContent=k===L.length?t('full'):t('openNow',{d:num(k),n:num(L.length)});$('.meter i').style.width=k/L.length*100+'%'}
function buzz(ms){try{navigator.vibrate?.(ms)}catch{}}
function beads(){const b=S.bead,N=33;
 $('#box').innerHTML=`<div id="beads"><button id="tap"><svg viewBox="0 0 400 400" aria-hidden="true"><circle cx="200" cy="200" r="172" fill="none" stroke="var(--line)" stroke-width="3"/>${Array.from({length:N},(_,i)=>{const a=(i+.9)/(N+.8)*2*Math.PI-Math.PI/2;return`<circle class="bd" cx="${200+172*Math.cos(a)}" cy="${200+172*Math.sin(a)}" r="13.500"/>`}).join('')}<path d="M200 6v44" stroke="var(--cobalt)" stroke-width="15" stroke-linecap="round"/><path d="M200 2l-11-30M200 2v-34M200 2l11-30" stroke="var(--coral)" stroke-width="5" stroke-linecap="round"/></svg><div><output></output><span id="of"></span><small id="hint"></small></div></button>
 <div class="side"><p class="q" lang="ar" id="ph" style="font-size:2.100rem"></p><label>${t('phrase')}<select id="phrase">${PH.map((p,i)=>`<option value="${i}">${S.lang==='ar'?p[0]:p[1]}</option>`).join('')}</select></label>
 <div><p class="lab" style="margin-bottom:6px">${t('target')}</p><div class="seg">${[33,34,99,100,0].map(n=>`<button data-target="${n}">${n?num(n):t('free')}</button>`).join('')}</div></div>
 <div class="row"><button class="btn" data-act="undo">${t('undo')}</button><button class="btn" data-act="reset">${t('reset')}</button></div><p id="tot"></p></div></div>`;
 $('#phrase').value=b.p;$('#phrase').onchange=e=>{b.p=+e.target.value;b.n=0;save();bead()};$('#tap').onclick=()=>{b.n++;const d=dk();S.beads={[d]:(S.beads[d]||0)+1};save();bead();buzz(b.t&&b.n%b.t===0?[40,60,80]:12)};bead()}
function bead(){const b=S.bead,on=b.t?(b.n?(b.n-1)%b.t+1:0):b.n,r=on?(on-1)%33+1:0;
 document.querySelectorAll('.bd').forEach((e,i)=>e.setAttribute('class','bd'+(i<r?' on':'')+(i===r-1?' last':'')));
 $('#tap output').textContent=num(on);$('#of').textContent=b.t?'/ '+num(b.t):'';$('#hint').textContent=b.t&&b.n>b.t?t('rounds',{n:num(Math.ceil(b.n/b.t))}):b.t&&on===b.t?t('full'):b.n?'':t('tapHere');
 $('#ph').textContent=PH[b.p][0];$('#tot').textContent=t('total',{n:num(S.beads[dk()]||0)});document.querySelectorAll('[data-target]').forEach(e=>e.setAttribute('aria-pressed',+e.dataset.target===b.t))}

// ---------- qibla ----------
const R=Math.PI/180;let stopC=null;
function sun(at,lat,lng){const n=at/864e5-10957.5,g=(357.528+.9856003*n)*R,l=(280.46+.9856474*n+1.915*Math.sin(g)+.02*Math.sin(2*g))*R,e=23.439*R,ra=Math.atan2(Math.cos(e)*Math.sin(l),Math.cos(l)),de=Math.asin(Math.sin(e)*Math.sin(l)),H=(280.46062+360.98564737*n+lng)*R-ra,p=lat*R;
 return{alt:Math.asin(Math.sin(p)*Math.sin(de)+Math.cos(p)*Math.cos(de)*Math.cos(H))/R,az:(Math.atan2(-Math.sin(H),Math.tan(de)*Math.cos(p)-Math.sin(p)*Math.cos(H))/R+360)%360}}
function km(a,b){const c=21.4225,d=39.8262,h=Math.sin((c-a)*R/2)**2+Math.cos(a*R)*Math.cos(c*R)*Math.sin((d-b)*R/2)**2;return 12742*Math.asin(Math.sqrt(h))}
function qibla(){const b=A.Qibla(coords()),[,,la,ln]=S.city;
 main.innerHTML=`<section class="wrap"><div class="top"><h1>${t('qibla')}</h1></div><div id="qibla"><svg id="dial" viewBox="0 0 400 400" role="img" aria-label="${t('qibla')} ${num(Math.round(b))}°"><circle cx="200" cy="200" r="196" fill="var(--cobalt)"/><circle cx="200" cy="200" r="166" fill="var(--bg)"/><path d="M200 -2l11 20h-22z" fill="var(--bg)"/>
 <g id="rose"><g stroke="#fff" stroke-width="3">${Array.from({length:36},(_,i)=>`<path d="M200 ${i%9?14:10}v${i%9?8:16}" transform="rotate(${i*10} 200 200)"/>`).join('')}</g>
 <g fill="var(--tint)">${[0,45].map(a=>`<rect x="118" y="118" width="164" height="164" rx="4" transform="rotate(${a} 200 200)"/>`).join('')}</g>
 ${[['north',200,62],['east',343,206],['south',200,350],['west',57,206]].map(([k,x,y])=>`<text x="${x}" y="${y}">${t(k)}</text>`).join('')}
 <g transform="rotate(${b} 200 200)"><path d="M200 74l26 52h-15v104h-22V126h-15z" fill="var(--coral)"/><g transform="translate(200 30)"><rect x="-19" y="-19" width="38" height="38" rx="3" fill="#111833" stroke="#fff" stroke-width="2.500"/><path d="M-19 -7h38" stroke="#f3c65a" stroke-width="5"/><path d="M4 19V4h9v15" fill="#f3c65a"/></g></g></g><circle cx="200" cy="200" r="9" fill="var(--ink)"/></svg>
 <div class="side"><div><div id="deg">${num(Math.round(b))}°</div><p>${t('fromN')}</p></div><p>${esc(t('dist',{n:new Intl.NumberFormat(loc()).format(Math.round(km(la,ln))),c:cityName()}))}</p><button class="btn main" data-act="compass">${ic(I.qibla)}${t('compass')}</button><p id="cmp" role="status"></p><p id="sunp"></p></div></div></section>`;
 sunLine()}
function sunLine(){const e=$('#sunp');if(!e)return;const s=sun(Date.now(),S.city[2],S.city[3]),b=A.Qibla(coords()),d=Math.round((b-s.az+540)%360-180);e.textContent=s.alt>3?t(d>=0?'sunR':'sunL',{n:num(Math.abs(d))})+' '+t('sunEye'):t('sunNo')}
async function compass(){
 const fail=()=>{const e=$('#cmp');if(e)e.textContent=t('noCompass')};stopC?.();
 try{if(self.DeviceOrientationEvent?.requestPermission&&await DeviceOrientationEvent.requestPermission()!=='granted')return fail()}catch{return fail()}
 if(route()!=='qibla')return;const b=A.Qibla(coords());let seen=false,ok=false;
 const f=e=>{let h=e.webkitCompassHeading;if(h==null){if(!e.absolute||e.alpha==null)return;h=360-e.alpha}h=(h+(screen.orientation?.angle||0))%360;
  seen=true;const g=$('#rose');if(!g)return;g.setAttribute('transform',`rotate(${-h} 200 200)`);const near=Math.abs((b-h+540)%360-180)<5;$('#cmp').textContent=t(near?'facing':'turn');if(near&&!ok)buzz(60);ok=near};
 const evs=['deviceorientationabsolute','deviceorientation'];evs.forEach(n=>addEventListener(n,f));stopC=()=>{evs.forEach(n=>removeEventListener(n,f));stopC=null};
 setTimeout(()=>{if(!seen){stopC?.();fail()}},1500)}

// ---------- options ----------
const seg=(name,list,cur)=>`<div class="seg">${list.map(([v,l])=>`<button data-opt="${name}" data-v="${v}" aria-pressed="${String(v)===String(cur)}">${l}</button>`).join('')}</div>`;
const stepper=(id,l,v)=>`<div class="step"><span>${l}</span><button data-step="${id}" data-by="-1" aria-label="${esc(l)} −1">−</button><span>${v>0?'+':''}${num(v)}</span><button data-step="${id}" data-by="1" aria-label="${esc(l)} +1">+</button></div>`;
function country(c){try{return new Intl.DisplayNames([S.lang],{type:'region'}).of(c)}catch{return c}}
function options(){
 main.innerHTML=`<section class="wrap"><div class="top"><h1>${t('options')}</h1></div><div class="opts">
 <div><h2>${t('place')}</h2><p>${esc(cityName())}${S.city[1]?', '+esc(country(S.city[1])):''}</p>${S.guess?`<p class="note">${t('guess')}</p>`:''}<input type="search" id="city" placeholder="${t('findC')}" aria-label="${t('findC')}" autocomplete="off"><ul id="found"></ul><button class="btn main" data-act="locate">${t('locate')}</button></div>
 <div><h2>${t('language')}</h2>${seg('lang',[['en','English'],['it','Italiano'],['ar','العربية']],S.lang)}<p class="lab">${t('size')}</p>${seg('size',[0,1,2].map(i=>[i,t('s'+i)]),S.size)}<p class="lab">${t('clock')}</p>${seg('h24',[[true,num(24)+' h'],[false,num(12)+' h']],S.h24)}</div>
 <div><label for="method">${t('method')}</label><select id="method"><option value="auto">${t('auto')}: ${METHODS[BY_COUNTRY[S.city[1]]||'MuslimWorldLeague']}</option>${Object.entries(METHODS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><p class="note">${t('methodNote')}</p><p class="lab">${t('madhab')}</p>${seg('madhab',[['shafi',t('shafi')],['hanafi',t('hanafi')]],S.madhab)}</div>
 <div><h2>${t('adjust')}</h2>${ALL.map(k=>stepper(k,t(k),S.adj[k]||0)).join('')}${stepper('hij',t('hijri'),S.hij)}<p class="note">${hijText(islDay())}</p></div>
 <div><h2>${t('app')}</h2><p><a href="#surah-38-18">${t('about')}</a></p><h2>${t('sources')}</h2><p class="note">${t('src')}</p><p class="note">${t('kept')}</p></div></div></section>`;
 $('#method').value=S.method;$('#method').onchange=e=>{S.method=e.target.value;save()};
 $('#city').oninput=async e=>{const q=plain(e.target.value);if(!q){$('#found').innerHTML='';return}let C;try{C=await data('cities')}catch{return toast(t('loadFail'))}
  const box=$('#found');if(!box||plain($('#city').value)!==q)return;
  const m=C.filter(c=>plain(c[0]).startsWith(q)||(ALIAS[c[0]]||'').split(' ').some(w=>w&&plain(w).startsWith(q))||plain(ALIAS[c[0]]||'').startsWith(q)).slice(0,7);
  box.innerHTML=m.map((c,i)=>`<li><button data-i="${i}">${esc(c[0])}, ${esc(country(c[1]))}</button></li>`).join('')||`<li>${t('none')}</li>`;
  box.querySelectorAll('button').forEach(b=>b.onclick=()=>pick(m[b.dataset.i]))}}
function pick(c){S.city=c.slice(0,5);S.guess=false;sel=null;save();location.hash==='#today'?render():location.hash='today'}
function locate(){const no=()=>toast(t('noLoc'));if(!navigator.geolocation)return no();
 navigator.geolocation.getCurrentPosition(async p=>{const{latitude:a,longitude:b}=p.coords;let near=['','',0,0,''],best=1e9;try{for(const c of await data('cities')){const d=(c[2]-a)**2+((c[3]-b)*Math.cos(a*R))**2;if(d<best)best=d,near=c}}catch{}
  pick([best<.2?near[0]:'',near[1],+a.toFixed(3),+b.toFixed(3),Intl.DateTimeFormat().resolvedOptions().timeZone])},no,{timeout:12000,maximumAge:6e5})}

// ---------- routes and clicks ----------
const VIEWS={today,quran,surah,dhikr,qibla,options};
const route=()=>{const h=location.hash.slice(1);return/^surah-\d/.test(h)?'surah':VIEWS[h]?h:'today'};
function chrome(){const r=document.documentElement;r.lang=S.lang;r.dir=S.lang==='ar'?'rtl':'ltr';r.dataset.size=S.size;
 const cur=route()==='surah'?'quran':route();document.title=t('app');$('#nav').innerHTML=`<b>${t('app')}</b>`+['today','quran','dhikr','qibla','options'].map(k=>`<a href="#${k}" ${k===cur?'aria-current="page"':''}>${ic(I[k])}${t(k)}</a>`).join('')}
async function render(){spy?.disconnect();stopC?.();chrome();const r=route();if(r==='surah'){const[,s,a]=location.hash.match(/surah-(\d+)-?(\d*)/);sur=Math.min(114,Math.max(1,+s));ayah=+a||null}
 try{await VIEWS[r]()}catch(e){console.error(e);if(route()===r)main.innerHTML=`<section class="wrap wait"><p>${t('loadFail')}</p><button class="btn main" data-act="retry" style="margin-top:16px">${t('retry')}</button></section>`}}
addEventListener('hashchange',()=>{scrollTo(0,0);render()});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act],[data-day],[data-tick],[data-mon],[data-hop],[data-mark],[data-set],[data-cnt],[data-target],[data-opt],[data-step]');if(!b)return;const d=b.dataset;
 if(d.set){set=d.set;if(b.tagName==='BUTTON')dhikr()}
 else if(d.day){const[y,m,x]=d.day.split('-').map(Number);sel={y,m,d:x};days();$(`[data-day="${d.day}"]`).focus()}
 else if(d.tick){const k=key(sel),L=S.log[k]||[];S.log[k]=L.includes(d.tick)?L.filter(x=>x!==d.tick):[...L,d.tick];save();days();$(`[data-tick="${d.tick}"]`).focus()}
 else if(d.mon){const x=new Date(Date.UTC(mon.y,mon.m-1+ +d.mon,1));mon={y:x.getUTCFullYear(),m:x.getUTCMonth()+1};month();$(`[data-mon="${d.mon}"]`).focus({preventScroll:true})}
 else if(d.hop){+d.hop?hop(+d.hop):cal=first(islDay());calendar();$(`[data-hop="${d.hop}"]`).focus({preventScroll:true})}
 else if(d.mark){const a=+d.mark,i=S.marks.findIndex(m=>m[0]===sur&&m[1]===a);i<0?S.marks.push([sur,a]):S.marks.splice(i,1);save();b.setAttribute('aria-pressed',i<0)}
 else if(d.cnt){const L=(await data('adhkar'))[set],i=+d.cnt,day=dk();if(S.adh.day!==day)S.adh={day};const o=S.adh[set]??={};if((o[i]||0)<L[i].n){o[i]=(o[i]||0)+1;save();paint(L,i);buzz(o[i]===L[i].n?50:12)}}
 else if(d.target){S.bead.t=+d.target;S.bead.n=0;save();bead()}
 else if(d.opt){S[d.opt]=d.v==='true'?true:d.v==='false'?false:d.opt==='size'?+d.v:d.v;save();const y=scrollY;chrome();options();scrollTo(0,y);$(`[data-opt="${d.opt}"][data-v="${d.v}"]`).focus({preventScroll:true})}
 else if(d.step){const n=+d.by,c=(v,m)=>Math.max(-m,Math.min(m,v));if(d.step==='hij')S.hij=c(S.hij+n,2);else S.adj[d.step]=c((S.adj[d.step]||0)+n,30);save();const y=scrollY;options();scrollTo(0,y);$(`[data-step="${d.step}"][data-by="${d.by}"]`).focus({preventScroll:true})}
 else({place(){location.hash='options'},cal(){$('#cal')?.scrollIntoView({block:'start'})},tr(){S.tr=!S.tr;save();const p=S.last;ayah=p?.[0]===sur&&p[1]>1?p[1]:null;surah()},undo(){if(S.bead.n){S.bead.n--;const k=dk();S.beads[k]=Math.max(0,(S.beads[k]||0)-1);save();bead()}},reset(){S.bead.n=0;save();bead()},again(){if(S.adh.day===dk())delete S.adh[set];save();dhikr();scrollTo(0,0)},compass,locate,retry:render})[d.act]?.()});

// Refresh the countdown; redraw the lists when a prayer time or the day passes
let mark='';
function beat(){if(!S.city)return;const a=around(),m=key(a.d)+a.next.k;if(route()==='today'&&$('#sky')){if(mark&&m!==mark){if(sel&&key(sel)===mark.slice(0,10))sel=a.d;if($('#week')){days(a);calendar()}}if(!$('#sky').contains(document.activeElement))hero()}sunLine();mark=m}
setInterval(beat,2e4);document.addEventListener('visibilitychange',()=>document.hidden||beat());

(async()=>{chrome();
 if(!S.city){const z=Intl.DateTimeFormat().resolvedOptions().timeZone;let c;try{c=(await data('cities')).find(c=>c[4]===z)}catch{}
  S.city=(c||['Makkah','SA',21.43,39.82,'Asia/Riyadh']).slice(0,5);S.guess=true}
 await render();beat();
 if(window.top===window&&'serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{})})()
}
