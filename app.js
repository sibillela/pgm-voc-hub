// Rendering, routing, charts and interactions. Depends on js/data.js loading first.
// ================= core =================
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const D=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const md=s=>s?D(s).toLocaleDateString('en-US',{month:'short',day:'numeric'}):'—';
const mdy=s=>s?D(s).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'—';
const days=(a,b)=>Math.round((D(b)-D(a))/864e5);
const ST={ok:['On Track','s-ok','#1b7a33'],warn:['At Risk','s-warn','#d98a00'],bad:['Blocked','s-bad','#c0262d'],done:['Complete','s-done','#2a64c2']};
const pill=s=>`<span class="st ${ST[s][1]}">${ST[s][0]}</span>`;
const RANK={bad:0,warn:1,ok:2,done:3};const byRank=f=>(a,b)=>RANK[f(a)]-RANK[f(b)];
const badge=(s,t)=>`<span class="st ${ST[s][1]}">${t}</span>`;
const pctRag=(v,g,a)=>v>=g?'ok':v>=a?'warn':'bad';
const byId=id=>INI.find(x=>x.id===id);
const thOf=p=>(THEMES.find(t=>t.pil.includes(p))||{}).n||0;
// global work-item filter: pillar, theme, owning team (remembered per browser)
const GF=Object.assign({pillar:'',theme:'',team:''},(()=>{try{return JSON.parse(localStorage.getItem('siq-gf')||'{}')}catch(e){return {}}})());
function gfOk(pillar,teams){if(GF.pillar&&pillar!==GF.pillar)return false;if(GF.theme&&String(thOf(pillar))!==String(GF.theme))return false;
 if(GF.team){const t=(Array.isArray(teams)?teams:[teams]).filter(Boolean);if(!t.includes(GF.team))return false}return true}
const gfAny=()=>!!(GF.pillar||GF.theme||GF.team);
const iniOk=x=>gfOk(x.pillar,x.teams||[]);
const raidOk=r=>{const x=byId(r.ini);return gfOk(x?x.pillar:'',r.team)};
const depOk=d=>{const x=byId(d.from);return gfOk(x?x.pillar:'',d.team)};
const decOk=d=>gfOk(d.pillar||'',d.team||'');
const secOk=i=>gfOk(i.pillar,i.team);
function gfBar(shown,total,noun){return `<div class="gfb" role="group" aria-label="Filter work items"><span class="gfl">Filter work</span>
 <select id="gf-pillar" aria-label="Product area"><option value="">All product areas</option>${PORD.map(p=>`<option value="${p}" ${GF.pillar===p?'selected':''}>${PILLARS[p]}</option>`).join('')}</select>
 <select id="gf-theme" aria-label="Strategic bet"><option value="">All strategic bets</option>${THEMES.map(t=>`<option value="${t.n}" ${String(GF.theme)===String(t.n)?'selected':''}>${t.n}. ${esc(t.t)}</option>`).join('')}</select>
 <select id="gf-team" aria-label="Owning team"><option value="">All owning teams</option>${TEAMS.map(t=>`<option ${GF.team===t?'selected':''}>${esc(t)}</option>`).join('')}</select>
 ${gfAny()?'<button class="fbtn" id="gf-clear">Clear filters</button>':''}<span class="small muted gfc">${shown} of ${total} ${noun}</span></div>`}
function wireGF(){['pillar','theme','team'].forEach(k=>{const el=$('#gf-'+k);if(el)el.onchange=()=>{GF[k]=el.value;store.set('gf',GF);route(true)}});const c=$('#gf-clear');if(c)c.onclick=()=>{GF.pillar=GF.theme=GF.team='';store.set('gf',GF);route(true)}}
const teamChips=t=>(Array.isArray(t)?t:[t]).filter(Boolean).map(x=>`<span class="chip">${esc(x)}</span>`).join(' ');
let PORD=[];function computePORD(){PORD=Object.keys(PILLARS).map((p,i)=>[p,Math.min(...INI.filter(x=>x.pillar===p).map(x=>RANK[x.status])),RANK[MET[p].health],i]).sort((a,b)=>a[1]-b[1]||a[2]-b[2]||a[3]-b[3]).map(r=>r[0])}
const RISKST={Escalated:'bad',Open:'warn',Mitigating:'ok',Closed:'done'};
const DECST={Escalated:'bad','Under Review':'warn',Decided:'done'};
const DEPST={bad:'Not committed',warn:'Date gap',ok:'Committed',done:'Delivered'};
const SIGST={'BLOCKER':'bad','RISK SIGNAL':'warn','SCOPE ALERT':'warn','DECISION NEEDED':'warn','TIP':'ok','FALSE POSITIVE':'ok'};
const gateSt=w=>w.gate.some(g=>g===0)?'bad':w.gate.some(g=>g===2)?'warn':'ok';
const KST={r:'bad',a:'warn',g:'ok','':'none'},KR={bad:0,warn:1,ok:2,none:3};
const kpiSort=arr=>arr.slice().sort((a,b)=>KR[KST[a[3]]]-KR[KST[b[3]]]);
const kdot=c=>KST[c]!=='none'?`<span class="dot" style="background:${ST[KST[c]][2]};margin-right:6px"></span>`:'';
const store={get(k,d){try{const v=localStorage.getItem('siq-'+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem('siq-'+k,JSON.stringify(v))}catch(e){}}};
const ICON={chat:'M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z',lock:'M6 11h12v10H6zM8 11V7a4 4 0 018 0v4',home:'M3 11l9-8 9 8M5 10v10h14V10',compass:'M12 21a9 9 0 100-18 9 9 0 000 18zM15.5 8.5l-2 5-5 2 2-5z',map:'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14',alert:'M12 3l10 18H2zM12 10v5M12 18v.5',check:'M9 11l3 3 8-8M20 12v7a2 2 0 01-2 2H6a2 2 0 01-2-2V5a2 2 0 012-2h11',chart:'M4 20V10M10 20V4M16 20v-7M22 20H2',spark:'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6',shield:'M12 3l8 3v6c0 5-3.5 8.5-8 9.5C7.5 20.5 4 17 4 12V6z',star:'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',chev:'M9 6l6 6-6 6',back:'M15 6l-6 6 6 6'};
const ic=(n,s=18,cls='')=>`<svg class="${cls}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;
const NAV=[{g:'',it:[['overview','Product Health Check','home']]},{g:'Plan',it:[['planning','Product Strategy & Planning','compass']]},
 {g:'Deliver',it:[['roadmap','Launch Roadmap','map'],['readiness','Launch Readiness','check'],['risk','Pgm Risks & Dependencies','alert'],['decisions','Decision Log','check']]},
 {g:'Voice of Customer',it:[['voc','Voice of Customer','chat',[['voc','Summary'],['voc-asks','Top asks & themes'],['voc-nps','NPS & CSAT'],['voc-escalations','Customer escalations'],['voc-shipped','You asked, we shipped']]]]},
 {g:'Measure',it:[['experiments','Experimentation Hub','spark'],['metrics','Adoption & Outcomes','chart','PILLARS']]}];
const TITLES={overview:'Product Health Check',planning:'Product Strategy & Planning',roadmap:'Launch Roadmap',readiness:'Launch Readiness',risk:'Pgm Risks & Dependencies',decisions:'Decision Log',voc:'Voice of Customer','voc-asks':'Top asks & themes','voc-nps':'NPS & CSAT','voc-escalations':'Customer escalations','voc-shipped':'You asked, we shipped',experiments:'Experimentation Hub',metrics:'Adoption & Outcomes'};
Object.keys(PILLARS).forEach(k=>TITLES['metrics-'+k]=PILLARS[k]+' metrics');
let OBS=[];const observe=(el,fn)=>{const ro=new ResizeObserver(()=>fn());ro.observe(el);OBS.push(ro)};

function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('on'),2200)}
// tooltip (delegated; data-tip holds pre-escaped html)
const tipEl=$('#tip');
function showTip(x,y,h){tipEl.innerHTML=h;tipEl.style.opacity=1;const w=tipEl.offsetWidth,hh=tipEl.offsetHeight;tipEl.style.left=Math.min(innerWidth-w-8,x+14)+'px';tipEl.style.top=Math.max(8,y-hh-12)+'px'}
const hideTip=()=>tipEl.style.opacity=0;
document.addEventListener('mousemove',e=>{const t=e.target.closest&&e.target.closest('[data-tip]');if(t)showTip(e.clientX,e.clientY,t.dataset.tip);else if(!e.target.closest('.hov'))hideTip()});

// ================= session =================
let last=Date.now();['click','keydown','mousemove','touchstart'].forEach(ev=>addEventListener(ev,()=>last=Date.now(),{passive:true}));
setInterval(()=>{if(SESSION.mode==='sheet'&&Date.now()-last>(CFG.idleMinutes||30)*60e3)signout()},30e3);
const who=k=>PEOPLE[k]||k||'—';
function afterData(){computePORD();buildIdx();$('#lock').hidden=true;$('#app').hidden=false;
 const u=SESSION.user,src=SESSION.mode==='sheet'?`<a href="https://docs.google.com/spreadsheets/d/${encodeURIComponent(CFG.sheetId)}/edit" target="_blank" rel="noopener">Google Sheet</a>`:'Bundled sample data';
 $('#who').innerHTML=`<span class="src"><b>${SESSION.mode==='sheet'?'Google Sheet':'Sample data'}</b> as of ${mdy(META.as_of)}</span>
 ${CFG.feedbackUrl?`<a class="tl fb" href="${esc(CFG.feedbackUrl)}" target="_blank" rel="noopener"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg><span class="lt">Feedback</span></a>`:''}
 ${SESSION.mode==='sheet'?'<button class="tl" id="refresh">Refresh</button>':''}<button class="tl" id="signout">${SESSION.mode==='sheet'?'Sign out':'Exit'}</button>`;
 const rf=$('#refresh');if(rf)rf.onclick=()=>loadData(true);$('#signout').onclick=signout;route(true)}

// ================= nav, search, bookmarks =================
let marks=store.get('marks',['overview','roadmap']);
function buildNav(){
 const cur=(location.hash||'#overview').slice(1);let h='';
 const bmk=marks.filter(m=>m!=='overview'),bm=bmk.length?`<div class="grp mk">Bookmarks</div>`+bmk.map(m=>`<button class="nav" data-go="${m}">${ic('star',16)}<span>${esc(TITLES[m]||m)}</span></button>`).join(''):'';
 NAV.forEach((g,gi)=>{if(gi===1)h+=bm;if(g.g)h+=`<div class="grp">${g.g}</div>`;g.it.forEach(([id,t,i,kids])=>{if(kids==='PILLARS')kids=PORD.map(k=>['metrics-'+k,PILLARS[k]]);
  const open=!!kids;
  const self=kids&&kids[0]&&kids[0][0]===id;
  if(!self)h+=`<button class="nav ${cur===id?'on':''} ${open?'open':''}" data-go="${id}" ${kids?'data-kids':''}>${ic(i)}<span>${t}</span></button>`;
  if(kids)h+=`<div class="sub ${open?'open':''} ${self?'flat':''}">${kids.map(([k,kt])=>`<button class="nav ${cur===k?'on':''}" data-go="${k}">${k.startsWith('metrics-')&&MET[k.slice(8)]?`<span class="dot" style="background:${ST[MET[k.slice(8)].health][2]}"></span>`:''}${kt}</button>`).join('')}</div>`})});
 $('#navlist').innerHTML=h;
 $$('#navlist [data-go]').forEach(b=>b.onclick=()=>{go(b.dataset.go);$('#rail').classList.remove('on')});
}
function go(v){if(location.hash==='#'+v)route();else location.hash=v}
$('#mnav').onclick=()=>$('#rail').classList.toggle('on');
let IDX=[];function buildIdx(){IDX=[...INI.map(x=>({k:x.id+' '+x.name+' '+x.lead+' '+PILLARS[x.pillar],t:x.name,s:x.id+' · '+PILLARS[x.pillar]+' · '+ST[x.status][0],f:()=>{go('overview');setTimeout(()=>openIni(x.id),150)}})),
 ...RAID.map(r=>({k:r.id+' '+r.t+' '+r.owner,t:r.t,s:r.id+' · '+r.type+' · '+r.owner,f:()=>{go('risk');setTimeout(()=>openRisk(r.id),150)}})),
 ...DEPS.map(d=>({k:d.id+' '+d.what+' '+ORGS[d.to],t:d.what,s:d.id+' · dependency on '+ORGS[d.to],f:()=>{RK.tab='deps';go('risk')}})),
 ...VOC_THEMES.map(t=>({k:t.id+' '+t.title+' '+t.team,t:t.title,s:t.id+' · customer ask · '+t.team,f:()=>{go('voc-asks');setTimeout(()=>openTheme(t.id),150)}})),
 ...CUST_ESC.map(e=>({k:e.id+' '+e.cust+' '+e.title+' '+e.team,t:e.cust+': '+e.title,s:e.id+' · escalation · '+e.team,f:()=>{go('voc-escalations');setTimeout(()=>openCE(e.id),150)}})),
 ...EXPS.map(x=>({k:x.id+' '+x.name+' '+x.team,t:x.name,s:x.id+' · experiment · '+x.team,f:()=>{go('experiments');setTimeout(()=>openExp(x.id),150)}})),
 ...DECISIONS.map(d=>({k:d.id+' '+d.title,t:d.title,s:d.id+' · '+d.status,f:()=>go('decisions')})),
 ...Object.keys(TITLES).map(k=>({k:TITLES[k],t:TITLES[k],s:'Page',f:()=>go(k)}))]}
$('#q').addEventListener('input',e=>{const q=e.target.value.trim().toLowerCase(),box=$('#sres');if(!q){box.style.display='none';return}
 const hits=IDX.filter(x=>x.k.toLowerCase().includes(q)).slice(0,9);box.style.display='block';
 box.innerHTML=hits.length?hits.map((x,i)=>`<button data-i="${IDX.indexOf(x)}">${esc(x.t)}<span>${esc(x.s)}</span></button>`).join(''):'<button disabled>No matches<span>Try an ID like PD-07 or T-03</span></button>';
 $$('#sres [data-i]').forEach(b=>b.onclick=()=>{IDX[b.dataset.i].f();box.style.display='none';$('#q').value='';$('#rail').classList.remove('on')})});
addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('#q').focus()}if(e.key==='Escape'){closeDrawer();$('#sres').style.display='none'}});
document.addEventListener('click',e=>{if(!e.target.closest('.srch'))$('#sres').style.display='none'});

// ================= shared builders =================
function trail(id){const t=[];NAV.forEach(g=>g.it.forEach(([pid,pt,i,kids])=>{if(kids==='PILLARS')kids=PORD.map(k=>['metrics-'+k,PILLARS[k]]);
  if(pid===id&&!(kids&&kids[0]&&kids[0][0]===id))t.push(...(g.g?[[null,g.g]]:[]),[pid,pt]);
  else if(kids)kids.forEach(([kid,kt])=>{if(kid===id)t.push(...(g.g?[[null,g.g]]:[]),[pid,pt],[kid,kt])})}));
 if(!t.length)t.push([id,TITLES[id]]);return t.filter((x,n)=>!n||x[1]!==t[n-1][1])}
function head(id,title,meta,crumb=true){const on=marks.includes(id),tr=trail(id);
 return `<nav class="crumbs" aria-label="Breadcrumb"><a href="#overview">ProductIQ</a>${tr.map(([k,t],n)=>`<span class="sep" aria-hidden="true">›</span>${n===tr.length-1?`<span aria-current="page">${esc(t)}</span>`:k&&k!==id?`<a href="#${k}">${esc(t)}</a>`:`<span>${esc(t)}</span>`}`).join('')}</nav><div class="ph"><div><h1>${title}</h1><div class="meta">${meta}</div></div><button class="bm ${on?'on':''}" id="bmk">${ic('star',16)}${on?'Bookmarked':'Bookmark'}</button></div>`}
function wireHead(id){const b=$('#bmk');if(b)b.onclick=()=>{marks=marks.includes(id)?marks.filter(m=>m!==id):[...marks,id];store.set('marks',marks);route(true)};$$('[data-go2]').forEach(x=>x.onclick=()=>go(x.dataset.go2))}
const SAMPLE='<p class="sample">Sample data for a hypothetical company (Northwind Cloud), built to demonstrate the program structure. Figures as of Dec 1, 2026.</p>';
const orgChip=(o,l)=>`<span class="org lv-${l}" data-tip="${esc(ORGS[o])}: <b>${l}</b> — ${esc(ENGDEF[l][0])}">${esc(ORGS[o])} · ${l}</span>`;
function spark(v,c='#0b6bcb',w=120,h=32){const mn=Math.min(...v),mx=Math.max(...v),r=mx-mn||1;
 return `<svg width="100%" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="${c}" stroke-width="2" vector-effect="non-scaling-stroke" points="${v.map((y,i)=>(i/(v.length-1)*w).toFixed(1)+','+(h-3-(y-mn)/r*(h-6)).toFixed(1)).join(' ')}"/></svg>`}
const WEEKS=n=>{const e=D('2026-11-29');return Array.from({length:n},(_,i)=>{const d=new Date(e);d.setDate(d.getDate()-7*(n-1-i));return d.toLocaleDateString('en-US',{month:'short',day:'numeric'})})};
function lineChart(el,{v,tgt,u='',color='#0b6bcb',dark=false,name='Value',labels}){
 const lab=labels&&labels.length===v.length?labels:WEEKS(v.length),grid=dark?'#2c2c2c':'var(--line)',tx=dark?'#9b9b9b':'var(--muted)';
 const draw=()=>{const W=el.clientWidth,H=el.clientHeight;if(!W)return;if(v.length<2){el.innerHTML='<p class="small muted" style="padding:20px 0">Not enough trend data yet. Add weekly rows in the Trends tab.</p>';return}const sm=W<520,pl=sm?30:40,pr=sm?10:56,pt=14,pb=28;
  let mn=Math.min(...v,tgt??Infinity),mx=Math.max(...v,tgt??-Infinity);const raw=(mx-mn)/4||1,p10=Math.pow(10,Math.floor(Math.log10(raw))),f=raw/p10,stp=(f<1.5?1:f<3?2:f<7?5:10)*p10;mn=Math.max(0,Math.floor((mn-stp*.3)/stp)*stp);mx=Math.ceil((mx+stp*.3)/stp)*stp;const nt=Math.round((mx-mn)/stp);
  const x=i=>pl+i/(v.length-1)*(W-pl-pr),y=val=>pt+(1-(val-mn)/(mx-mn))*(H-pt-pb);
  let s='';for(let k=0;k<=nt;k++){const val=mn+stp*k,yy=y(val);s+=`<line x1="${pl}" x2="${W-pr}" y1="${yy}" y2="${yy}" stroke="${grid}"/><text x="${pl-6}" y="${yy+4}" text-anchor="end" font-size="11" fill="${tx}">${+val.toFixed(stp<1?Math.min(2,Math.ceil(-Math.log10(stp))):0)}${u}</text>`}
  const step=sm?8:4;lab.forEach((l,i)=>{if((i%step===0&&v.length-1-i>=step/2)||i===v.length-1)s+=`<text x="${x(i)}" y="${H-8}" text-anchor="middle" font-size="11" fill="${tx}">${l}</text>`});
  if(tgt!=null)s+=`<line x1="${pl}" x2="${W-pr}" y1="${y(tgt)}" y2="${y(tgt)}" stroke="#d98a00" stroke-dasharray="5 4" stroke-width="1.5"/><text x="${W-pr+6}" y="${y(tgt)+4}" font-size="11" fill="#8f5400">${sm?'':'Target '}${tgt}${u}</text>`;
  s+=`<polyline fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" points="${v.map((val,i)=>x(i)+','+y(val)).join(' ')}"/>`;
  const L=v.length-1;s+=`<circle cx="${x(L)}" cy="${y(v[L])}" r="5" fill="${color}" stroke="${dark?'#1c1c1c':'var(--card)'}" stroke-width="2"/>${sm?'':`<text x="${x(L)+9}" y="${y(v[L])-8}" font-size="12" font-weight="600" fill="${dark?'#ececec':'var(--ink)'}">${v[L]}${u}</text>`}`;
  s+=`<line class="xh" x1="0" x2="0" y1="${pt}" y2="${H-pb}" stroke="${tx}" stroke-dasharray="3 3" opacity="0"/><circle class="xd" r="5" fill="${color}" opacity="0"/><rect class="hov" x="${pl}" y="0" width="${W-pl-pr}" height="${H}" fill="transparent"/>`;
  el.innerHTML=`<svg role="img" aria-label="${esc(name)} over 26 weeks, latest ${v[L]}${u}">${s}</svg>`;
  const r=el.querySelector('.hov'),xh=el.querySelector('.xh'),xd=el.querySelector('.xd');
  r.addEventListener('mousemove',e=>{const bx=el.getBoundingClientRect();const i=Math.max(0,Math.min(L,Math.round((e.clientX-bx.left-pl)/(W-pl-pr)*L)));
   xh.setAttribute('x1',x(i));xh.setAttribute('x2',x(i));xh.setAttribute('opacity',1);xd.setAttribute('cx',x(i));xd.setAttribute('cy',y(v[i]));xd.setAttribute('opacity',1);
   showTip(e.clientX,e.clientY,`<b>Week ending ${lab[i]}</b>${esc(name)}: ${v[i]}${u}${tgt!=null?`<br>Target: ${tgt}${u}`:''}`)});
  r.addEventListener('mouseleave',()=>{xh.setAttribute('opacity',0);xd.setAttribute('opacity',0);hideTip()})};
 observe(el,draw);draw()}

// ================= drawer =================
function openDrawer(h){$('#dbody').innerHTML=h;$('#drawer').classList.add('on');$('#dx').focus();$$('#dbody [data-ini]').forEach(b=>b.onclick=()=>openIni(b.dataset.ini));$$('#dbody [data-risk]').forEach(b=>b.onclick=()=>openRisk(b.dataset.risk))}
function closeDrawer(){$('#drawer').classList.remove('on')}
$('#dx').onclick=closeDrawer;
const lnk=(id,attr)=>`<button class="chip" data-${attr}="${id}">${id}</button>`;
function openIni(id){const x=byId(id),done=x.ms.filter(m=>m[2]).length;
 openDrawer(`<div class="mono muted">${x.id} · ${esc(PILLARS[x.pillar])}</div><h2 style="margin:6px 40px 10px 0;font-size:21px">${esc(x.name)}</h2>${pill(x.status)} <span class="muted small">&nbsp;${x.pct}% complete</span>
 <div class="lbl">Ownership</div><table><tbody><tr><td class="muted">Exec sponsor</td><td>${esc(who(x.sponsor))}</td></tr><tr><td class="muted">Eng lead</td><td>${esc(x.lead)}</td></tr><tr><td class="muted">TPM</td><td>${esc(who(x.tpm))}</td></tr><tr><td class="muted">Dates</td><td>${mdy(x.start)} → ${mdy(x.end)}${x.baseEnd?` <span class="tag t-warn">was ${md(x.baseEnd)}</span>`:''}</td></tr></tbody></table>
 ${x.teams&&x.teams.length?`<div class="lbl">Owning teams</div><div class="chips">${teamChips(x.teams)}</div>`:''}<div class="lbl">Partner engagement</div><div class="chips">${Object.entries(x.orgs).map(([o,l])=>orgChip(o,l)).join('')}</div>
 <div class="lbl">Status</div><p>${esc(x.summary)}</p><div class="lbl">Key takeaway</div><p>${esc(x.take)}</p>
 ${x.flag?`<div class="flag" style="margin-top:14px"><h3>Flag for leadership</h3><p style="margin-top:6px">${esc(x.flag)}</p></div>`:''}
 <div class="lbl">Value</div><p><b>${esc(x.value)}</b></p>
 <div class="lbl" style="display:flex;justify-content:space-between">Milestones <span>${done} of ${x.ms.length} complete</span></div><ul class="ms">${x.ms.map(m=>`<li><span class="dot" style="background:${m[2]?'#1b7a33':'#b8c0cc'};margin-top:7px"></span>${esc(m[0])}<span class="d">${md(m[1])}</span></li>`).join('')}</ul>
 <div class="lbl">Dependencies</div>${x.deps.length?x.deps.map(d=>DEPS.find(z=>z.id===d)).filter(Boolean).sort(byRank(q=>q.st)).map(q=>{return `<p class="small" style="margin:6px 0">${badge(q.st,DEPST[q.st])} <b>${q.id}</b> ${esc(ORGS[q.to])}: ${esc(q.what)} — need ${md(q.need)}, committed ${q.commit?md(q.commit):'<b class="dn">none</b>'}</p>`}).join(''):'<p class="muted small">None external.</p>'}
 <div class="lbl">Linked risks</div><div class="chips">${x.risks.length?x.risks.map(r=>lnk(r,'risk')).join(''):'<span class="muted small">None open.</span>'}</div>`)}
function openRisk(id){const r=RAID.find(z=>z.id===id);const sc=r.L*r.I;
 openDrawer(`<div class="mono muted">${r.id} · ${r.type}</div><h2 style="margin:6px 40px 10px 0;font-size:20px">${esc(r.t)}</h2><span class="st ${sc>=15?'s-bad':sc>=8?'s-warn':'s-ok'}">Score ${sc} (L${r.L} × I${r.I})</span> ${badge(RISKST[r.st],esc(r.st))} <span class="chip">Escalation ${r.esc}</span>
 <div class="lbl">Mitigation</div><p>${esc(r.mit)}</p><div class="lbl">Owner · due</div><p>${esc(r.owner)} · ${mdy(r.due)}</p><div class="lbl">Partner org</div><p>${esc(ORGS[r.org])}</p>
 <div class="lbl">Initiative</div>${r.ini!=='—'?lnk(r.ini,'ini')+' '+esc(byId(r.ini).name):'<p class="muted">Program-level</p>'}
 <div class="lbl">Trend</div><p>${r.trend==='up'?'<b class="dn">↑ Worsening</b>':r.trend==='down'?'<b class="up">↓ Improving</b>':'→ Stable'} over the last 2 weeks</p>`)}

// ================= OVERVIEW =================
const OV={st:null,open:new Set(INI.filter(x=>x.status==='bad'||x.status==='warn').map(x=>x.id))};
function iniCard(x){const s=ST[x.status],done=x.ms.filter(m=>m[2]).length,open=OV.open.has(x.id);
 return `<div class="ini ${open?'open':''}" style="--c:${s[2]}"><button aria-expanded="${open}" data-tg="${x.id}">${ic('chev',16,'chev')}${pill(x.status)}
 <div><div class="nm">${esc(x.name)}</div><div class="who">${esc(PILLARS[x.pillar])} · ${esc(x.lead)} · ${Object.keys(x.orgs).map(o=>esc(ORGS[o])).join(', ')}</div><div class="who mono">${x.id}</div></div>
 <div class="pct">${x.pct}%<div class="bar" style="width:96px;margin-top:4px"><i style="width:${x.pct}%;background:${s[2]}"></i></div></div></button>
 <div class="body"><div class="lbl" style="margin-top:0">Status</div><p>${esc(x.summary)}</p><div class="lbl">Key takeaways</div><p>${esc(x.take)}</p>
 ${x.flag?`<div class="flag" style="margin-top:14px"><h3>Flag for leadership</h3><p style="margin-top:6px">${esc(x.flag)}</p></div>`:''}
 <div class="lbl">Partner orgs</div><div class="chips">${Object.entries(x.orgs).map(([o,l])=>orgChip(o,l)).join('')}</div>${x.teams&&x.teams.length?`<div class="lbl">Owning teams</div><div class="chips">${teamChips(x.teams)}</div>`:''}
 <div class="lbl" style="display:flex;justify-content:space-between;border-bottom:1px solid var(--line);padding-bottom:6px">Milestones <span>${done} of ${x.ms.length} complete</span></div>
 <ul class="ms">${x.ms.map(m=>`<li><span class="dot" style="background:${m[2]?'#1b7a33':'#b8c0cc'};margin-top:7px"></span>${esc(m[0])}<span class="d">${md(m[1])}</span></li>`).join('')}</ul>
 <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center;margin-top:12px"><span class="small"><b>Value:</b> ${esc(x.value)}</span><button class="btn ghost" data-ini="${x.id}">Open full detail</button></div></div></div>`}
function vOverview(){
 const c=k=>INI.filter(x=>x.status===k).length;
 const orgs=Object.keys(ORGS).map(o=>{const l=INI.filter(x=>x.orgs[o]==='Lead').length,iv=INI.filter(x=>x.orgs[o]==='Involve').length,cs=INI.filter(x=>x.orgs[o]&&/Consult|Inform/.test(x.orgs[o])).length,dp=DEPS.filter(d=>d.to===o),rk=dp.filter(d=>d.st==='warn'||d.st==='bad').length,st=dp.some(d=>d.st==='bad')?'bad':rk?'warn':'ok';return[o,l,iv,cs,dp.length,rk,st]}).sort(byRank(r=>r[6]));
 let list=INI.filter(x=>iniOk(x)&&(!OV.st||x.status===OV.st));
 const ord={bad:0,warn:1,ok:2,done:3};list.sort((a,b)=>ord[a.status]-ord[b.status]);
 const base=INI.filter(iniOk);
 return `${head('overview','Product Health Check · '+fyLabel(),`Updated ${mdy(META.as_of)} · ${esc(META.fiscal_week)} · Program lead: ${esc(META.program_lead)} · Exec sponsor: ${esc(META.exec_sponsor)}`,false)}
 <div class="grid g2 sec" style="margin-top:20px;align-items:start">
  <div class="card soft"><h2 style="margin-bottom:8px">Bottom line</h2><div style="margin:2px 0 8px">${badge(META.headline_status,ST[META.headline_status][0])}</div><p style="font-size:17px;line-height:1.5"><b>${esc(META.headline)}</b> ${esc(META.summary)}</p>
  ${META.biggest_risk?`<p class="small muted" style="margin-top:10px">Biggest delivery risk: ${esc(META.biggest_risk)}</p>`:''}</div>
  <div class="flag"><h3>Decisions needed from leadership (${ASKS.length})</h3>${ASKS.length?`<ul>${ASKS.map(a=>`<li><b>${esc(a[1])}</b><br><span class="small">${esc(a[0])} · Decider: ${esc(a[2])}${a[3]?' · by '+md(a[3]):''}</span></li>`).join('')}</ul>`:'<p class="small" style="margin-top:6px">No open asks this week.</p>'}</div>
 </div>
 <div class="card sec"><div class="ch"><h2>Launch status</h2><span class="r">Select a status to see those launches</span></div><div class="sw">
  <div class="tot"><b>${INI.length}</b><span>Launches in FY27 plan</span><em>${new Set(INI.map(x=>x.pillar)).size} product areas, ${Object.keys(ORGS).length} orgs</em></div>
  <div><div class="swbar" role="img" aria-label="${['bad','warn','ok','done'].map(k=>c(k)+' '+ST[k][0]).join(', ')}">${['bad','warn','ok','done'].filter(k=>c(k)).map(k=>`<i style="flex:${c(k)};background:${ST[k][2]}"></i>`).join('')}</div>
  <div class="swk">${['bad','warn','ok','done'].map(k=>`<button class="${OV.st===k?'on':''}" data-fs="${k}" data-jump aria-pressed="${OV.st===k}"><b>${c(k)}</b>${badge(k,ST[k][0])}<span class="cta">${OV.st===k?'Showing below':'Show launches'}</span></button>`).join('')}</div></div></div></div>
 <div class="sec"><div class="ch"><h2>Customer value delivered this fiscal year</h2><span class="r">Baseline at FY27 plan lock → today</span></div>
 <div class="grid g3">${VALUES.map(v=>`<button class="card" style="text-align:left" ${byId(v[3])?`data-ini="${esc(v[3])}"`:''}><div class="small muted">${esc(v[0])}</div><div style="display:flex;align-items:baseline;gap:10px;margin-top:4px">${v[1]?`<span class="muted" style="text-decoration:line-through">${esc(v[1])}</span>`:''}<span style="font-size:26px;font-weight:700">→ ${esc(v[2])}</span></div><div class="mono muted" style="margin-top:2px">${esc(v[3])}</div></button>`).join('')}</div></div>
 <div class="sec"><div class="ch"><h2>Product area health</h2><span class="r">Select an area for its adoption and outcome metrics</span></div>
 <div class="grid g3">${PORD.map(p=>{const m=MET[p],k=m.kpis[0];return `<button class="card" style="text-align:left" data-go3="metrics-${p}"><div style="margin-bottom:6px">${pill(m.health)}</div><b>${PILLARS[p]}</b><div style="display:flex;align-items:end;gap:12px;margin-top:8px"><div><div style="font-size:26px;font-weight:700">${k[1]}</div><div class="small muted">${k[0]}</div></div><div style="flex:1">${spark(m.trend.v,ST[m.health][2])}</div></div></button>`}).join('')}</div></div>
 <div class="sec" id="lt"><div class="ch"><h2>Launch tracker</h2><span class="r">${list.length} initiatives</span></div>
 ${gfBar(base.length,INI.length,'launches')}
 <p class="small" style="margin-top:12px;display:flex;gap:16px;flex-wrap:wrap">${['bad','warn','ok','done'].map(k=>`<span><span class="dot" style="background:${ST[k][2]}"></span> <b>${base.filter(x=>x.status===k).length}</b> ${ST[k][0]}</span>`).join('')}<span class="muted">${base.length} total</span></p>
 <div class="trk"><div class="side"><h4>Status</h4>${['bad','warn','ok','done'].map(k=>`<button class="${OV.st===k?'on':''}" data-fs="${k}"><span class="dot" style="background:${ST[k][2]}"></span>${ST[k][0]}<span class="n">${INI.filter(x=>x.status===k).length}</span></button>`).join('')}
  ${OV.st?'<button data-clr style="color:var(--blue)">Clear filters</button>':''}</div>
  <div>${list.map(iniCard).join('')||'<p class="muted">No initiatives match these filters.</p>'}</div></div></div>
 <div class="sec"><div class="ch"><h2>Who carries the portfolio</h2><span class="r">Engagement level by org · dependencies owed to launches</span></div>
 <div class="tw"><table class="stack"><thead><tr><th>Status</th><th>Org</th><th class="n">Leads</th><th class="n">Involved in</th><th class="n">Consulted / informed</th><th class="n">Dependencies owed</th><th class="n">At risk</th></tr></thead><tbody>${orgs.map(r=>`<tr><td>${badge(r[6],{bad:'Blocking',warn:'Date gap',ok:'Healthy'}[r[6]])}</td><td><b>${ORGS[r[0]]}</b></td><td class="n">${r[1]}</td><td class="n">${r[2]}</td><td class="n">${r[3]}</td><td class="n">${r[4]}</td><td class="n">${r[5]}</td></tr>`).join('')}</tbody></table></div></div>${SAMPLE}`}
function wOverview(){
 $$('[data-tg]').forEach(b=>b.onclick=()=>{const id=b.dataset.tg;OV.open.has(id)?OV.open.delete(id):OV.open.add(id);const card=b.parentElement;card.classList.toggle('open');b.setAttribute('aria-expanded',card.classList.contains('open'))});
  $$('[data-fs]').forEach(b=>b.onclick=()=>{OV.st=OV.st===b.dataset.fs?null:b.dataset.fs;const j=b.hasAttribute('data-jump');route(true);if(j&&OV.st)$('#lt').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})});
  $$('[data-clr]').forEach(b=>b.onclick=()=>{OV.st=null;route(true)});
}

// ================= PLANNING =================
const PL={tab:'strategy'};
let ADDED=store.get('added',[]);
function stepper(arr){return `<div class="step">${arr.map((s,i)=>`<div class="${s[3]===1?'done':s[3]===2?'now':''}"><div class="c">${s[3]===1?'✓':i+1}</div><div class="dt">${esc(s[0])}</div><div class="t">${esc(s[1])}</div>${s[2]?`<div class="x">${esc(s[2])}</div>`:''}${s[3]===2?'<div class="x"><span class="st s-ok" style="margin-top:4px">Next</span></div>':''}</div>`).join('')}</div>`}
function vPlanning(){
 const tabs=[['strategy','Annual strategy'],['trace','Priorities → roadmap'],['okr','Success metrics'],['engage','Partner engagement'],['report','Leadership reporting'],['work','Planning workspace']];
 let b='';
 if(PL.tab==='strategy')b=`<div class="card"><h2>Program overview</h2><p style="margin-top:10px"><b>Mission:</b> ${esc(META.mission)}</p><p style="margin-top:8px"><b>North Star:</b> ${esc(META.north_star)}</p></div>
 <div class="card sec"><div class="ch"><h2>FY27 planning cycle</h2><span class="r">Co-owned with Product, Engineering, Design and CX leaders</span></div>${stepper(PLANCYCLE)}</div>
 <div class="card soft sec"><div class="ch"><h2>Strategic bets (FY27)</h2><span class="r">${THEMES.length} bets · ${INI.length} funded launches</span></div><div class="grid g2">${THEMES.map(t=>`<div class="card" style="display:grid;grid-template-columns:auto 1fr;gap:14px;align-items:start;${t.n%2?'border-color:var(--teal)':''}"><div style="width:42px;height:42px;border-radius:8px;display:grid;place-items:center;font-weight:700;color:#fff;background:${['#11706f','#3d4a5c','#16202e','#6b7585','#0b6bcb'][t.n-1]}">${t.n}</div><div><b>${t.t}</b><p class="small muted" style="margin-top:2px">${t.d}</p><div class="chips" style="margin-top:8px">${t.pil.map(p=>`<span class="chip">${PILLARS[p]}</span>`).join('')}<span class="chip">${INI.filter(x=>thOf(x.pillar)===t.n).length} launches</span></div></div></div>`).join('')}</div></div>
 <div class="sec"><div class="ch"><h2>Planning inputs</h2><span class="r">What the bets were built from</span></div><div class="grid g4">${[['Customer research','62 merchant interviews and 4.8k NPS verbatims coded into themes.'],['Top customer asks','Top 20 asks ranked by accounts, ARR and trend with CX and Sales (see Voice of Customer).'],['Usage and funnel data','Activation, search, ads and churn funnels by segment set the baselines for each bet.'],['Market and win/loss','Win/loss notes from 140 deals: import and pricing flexibility were the top two gaps.']].map(c=>`<div class="card soft"><b>${c[0]}</b><p class="small muted" style="margin-top:4px">${c[1]}</p></div>`).join('')}</div></div>`;
 if(PL.tab==='trace'){const rows=[...INI.filter(iniOk).map(x=>({th:thOf(x.pillar),ini:x.name,id:x.id,st:x.status,deps:x.deps.map(d=>{const q=DEPS.find(z=>z.id===d);return ORGS[q.to]}),end:x.end,metric:x.value,own:x.lead})),...(gfAny()?[]:ADDED).map(a=>({th:+a.th,ini:a.name,id:'NEW',st:null,deps:a.deps?[a.deps]:[],end:null,q:a.q,metric:a.metric,own:a.owner}))].sort((a,b)=>(a.st?RANK[a.st]:4)-(b.st?RANK[b.st]:4)||a.th-b.th);
  b=`<p class="muted" style="max-width:72ch">Every funded launch traces up to a bet and objective, and down to its partner dependencies and the metric that proves it worked. Items added below are marked <b>Proposed</b> until they clear the next QBR.</p>
  <div class="sec">${gfBar(INI.filter(iniOk).length,INI.length,'launches')}</div><div class="tw" style="margin-top:10px"><table class="stack"><thead><tr><th>Bet · objective</th><th>Initiative</th><th>Status</th><th>Partner dependencies</th><th>Target</th><th>Success metric</th></tr></thead><tbody>${rows.map(r=>{const t=THEMES[r.th-1];return `<tr><td><b>${t.n}. ${esc(t.t)}</b><br><span class="small muted">${esc(t.o)}</span></td><td>${r.id!=='NEW'?`<button class="chip" data-ini="${r.id}">${r.id}</button> `:''}${esc(r.ini)}<br><span class="small muted">${esc(r.own)}</span></td><td>${r.st?pill(r.st):'<span class="st s-mut">Proposed</span>'}</td><td>${r.deps.length?r.deps.map(d=>`<span class="chip">${esc(d)}</span>`).join(' '):'<span class="muted">—</span>'}</td><td style="white-space:nowrap">${r.end?md(r.end)+' ’'+r.end.slice(2,4):esc(r.q)}</td><td class="small">${esc(r.metric)}</td></tr>`}).join('')}</tbody></table></div>
  <div class="card soft sec"><h2>Add a roadmap item</h2><p class="small muted" style="margin:4px 0 14px">Translate a priority into an executable item. Saved in this browser only.</p>
  <form class="form" id="addf"><div class="row"><div><label for="a1">Initiative name <span class="req">*</span></label><input id="a1" required placeholder="e.g. SBOM for every release"></div><div><label for="a2">Theme</label><select id="a2">${THEMES.map(t=>`<option value="${t.n}">${t.n}. ${t.t}</option>`).join('')}</select></div></div>
  <div class="row"><div><label for="a3">Accountable owner</label><input id="a3" placeholder="Name"></div><div><label for="a4">Depends on (org)</label><select id="a4"><option value="">None</option>${Object.values(ORGS).map(o=>`<option>${o}</option>`).join('')}</select></div><div><label for="a5">Target quarter</label><select id="a5">${['FY27 Q3','FY27 Q4','FY28 Q1','FY28 Q2'].map(q=>`<option>${q}</option>`).join('')}</select></div></div>
  <div><label for="a6">Success metric</label><input id="a6" placeholder="Baseline → target, and how it is measured"></div><div style="display:flex;gap:8px"><button class="btn" type="submit">Add to roadmap</button>${ADDED.length?'<button class="btn ghost" type="button" id="aclr">Clear proposed items</button>':''}</div></form></div>`}
 if(PL.tab==='okr')b=`<p class="muted" style="max-width:72ch">One objective per bet, two key results each, ordered lowest confidence first. Confidence is the TPM's call after the latest status cycle, reviewed at Steering.</p>${THEMES.slice().sort((a,b)=>({Low:0,Medium:1,High:2}[a.conf]-{Low:0,Medium:1,High:2}[b.conf])).map(t=>`<div class="card sec"><div class="ch"><div><span class="muted small">Bet ${t.n} · ${t.t}</span><h2 style="margin-top:2px">${t.o}</h2></div><span class="st ${t.conf==='High'?'s-ok':t.conf==='Medium'?'s-warn':'s-bad'}">${t.conf} confidence</span></div>
 <div class="tw"><table class="stack"><thead><tr><th>Key result</th><th class="n">Baseline</th><th class="n">Current</th><th class="n">Target</th><th style="width:32%">Progress</th></tr></thead><tbody>${t.krs.map(k=>{const n=s=>parseFloat(String(s).replace(/[^0-9.]/g,'')),p=Math.round(Math.max(0,Math.min(1,(n(k[3])-n(k[1]))/(n(k[2])-n(k[1])||1)))*100);return `<tr><td>${k[0]}</td><td class="n">${k[1]}</td><td class="n"><b>${k[3]}</b></td><td class="n">${k[2]}</td><td><div style="display:flex;gap:8px;align-items:center"><div class="bar" style="flex:1"><i style="width:${p}%"></i></div><span class="small">${p}%</span></div></td></tr>`}).join('')}</tbody></table></div></div>`).join('')}`;
 if(PL.tab==='engage')b=`<div class="card"><div class="ch"><div><h2>Partner engagement by quarter</h2><p class="small muted">Product Management leads every quarter; Design leads discovery, Engineering leads launch waves, and Customer Support & Success leads the adoption phase.</p></div><div class="chips">${['Inform','Consult','Involve','Lead'].map(l=>`<span class="org lv-${l}">${l}</span>`).join('')}</div></div>
 <div class="scroll"><div class="mx" style="grid-template-columns:minmax(150px,1.3fr) repeat(4,minmax(110px,1fr));min-width:620px"><div></div>${ENGAGE.cols.map((c,i)=>`<div class="h">${c}<br><span style="font-weight:400">${ENGAGE.focus[i]}</span></div>`).join('')}${ENGAGE.rows.map(r=>`<div class="rl">${r[0]}</div>${r[1].map(l=>`<div class="cv lv-${l}">${l}</div>`).join('')}`).join('')}</div></div></div>
 <div class="grid g4 sec">${Object.entries(ENGDEF).map(([k,v])=>`<div class="card" style="padding:0;overflow:hidden"><div class="lv-${k}" style="padding:12px 16px;font-size:20px;font-weight:700">${k}</div><div style="padding:14px 16px"><b>${v[0]}</b><div class="lbl">HOW</div><p class="small">${v[1]}</p><div class="lbl">Cadence</div><p class="small">${v[2]}</p></div></div>`).join('')}</div>`;
 if(PL.tab==='report')b=`<div class="ch"><h2>Leadership reporting cadence</h2><span class="r">Every forum has an owner, an audience and a fixed agenda</span></div>
 <div class="tw"><table class="stack"><thead><tr><th>Forum</th><th>Cadence</th><th>Audience</th><th>What they get</th><th>Owner</th></tr></thead><tbody>${CADENCE.map(c=>`<tr><td><b>${c[0]}</b></td><td>${c[1]}</td><td>${c[2]}</td><td>${c[3]}</td><td>${c[4]}</td></tr>`).join('')}</tbody></table></div>
 <div class="grid g2 sec"><div class="card"><h2>Status definitions</h2><p class="small muted" style="margin:4px 0 12px">One definition everywhere — no "green-ish".</p>${RAG.map(r=>`<div style="display:grid;grid-template-columns:96px 1fr;gap:12px;padding:8px 0;border-top:1px solid var(--line)">${pill(r[0])}<span class="small">${r[2]}</span></div>`).join('')}</div>
 <div class="card soft"><div class="ch"><h2>Exec digest · week of ${md(META.update_date)}</h2><span class="tag t-ok">AI draft · TPM reviewed</span></div><div>${badge(META.headline_status,ST[META.headline_status][0])}</div><p class="small" style="margin-top:6px"><b>${esc(META.headline)}</b> ${esc(META.summary)}</p>${digestRows()}${META.digest_next?`<p class="small" style="margin-top:8px"><b>Next 2 weeks:</b> ${esc(META.digest_next)}</p>`:''}</div></div>`;
 if(PL.tab==='work'){const n=store.get('notes',{a:'• Data Eng delivers the batch import connector by early March.\n• Pricing decision lands by Dec 12; otherwise flexible plans moves to Q4.\n• No new platform (e.g. a desktop app) enters FY27 scope.',q:'• Do we GA Smart campaigns for larger stores only, or wait for 4x ROAS everywhere?\n• Should bulk edit (T-07, $1.4M ARR) displace a Q3 launch?\n• Is multi-currency a FY27 Q4 bet or FY28?',c:'• Product Eng capacity: 64 eng-quarters; 58 committed, 6 held for escalations and experiments.\n• Trade-off at plan lock: deferred dark mode (T-14) to fund offline mode.\n• Data Eng is the most-depended-on team (4 dependencies, 1 at risk).'});
  b=`<p class="muted" style="max-width:72ch">A working space for the annual plan. Edits save in this browser only; the agreed version is published to the Steering pre-read.</p><div class="grid g3 sec">${[['a','Planning assumptions'],['q','Open questions for leadership'],['c','Capacity & trade-off notes']].map(([k,t])=>`<div class="card form"><label for="n-${k}" style="font-size:15px;font-weight:600">${t}</label><textarea id="n-${k}" data-note="${k}" style="min-height:220px;font-size:14.5px">${esc(n[k])}</textarea></div>`).join('')}</div><div style="margin-top:12px"><button class="btn" id="nsave">Save notes</button></div>`}
 return `${head('planning','Product Strategy & Planning','Annual strategy, roadmap translation, success metrics and leadership reporting · FY27 (Aug 2026 – Jul 2027)')}
 <div class="tabs" role="tablist">${tabs.map(t=>`<button class="${PL.tab===t[0]?'on':''}" data-pt="${t[0]}">${t[1]}</button>`).join('')}</div>${b}${SAMPLE}`}
function wPlanning(){$$('[data-pt]').forEach(b=>b.onclick=()=>{PL.tab=b.dataset.pt;route(true)});
 const f=$('#addf');if(f)f.onsubmit=e=>{e.preventDefault();ADDED.push({name:$('#a1').value.trim(),th:$('#a2').value,owner:$('#a3').value.trim()||'TBD',deps:$('#a4').value,q:$('#a5').value,metric:$('#a6').value.trim()||'To be defined'});store.set('added',ADDED);toast('Added as a proposed roadmap item');route(true)};
 const ac=$('#aclr');if(ac)ac.onclick=()=>{ADDED=[];store.set('added',ADDED);route(true)};
 const ns=$('#nsave');if(ns)ns.onclick=()=>{const o={};$$('[data-note]').forEach(t=>o[t.dataset.note]=t.value);store.set('notes',o);toast('Notes saved in this browser')}}

// ================= ROADMAP (Gantt) =================
function digestRows(){return [['bad','update_blocked'],['warn','update_at_risk'],['ok','update_on_track'],['done','update_complete']].filter(([,k])=>META[k]).map(([st,k])=>`<p class="small" style="margin-top:8px">${badge(st,ST[st][0])} ${esc(META[k])}</p>`).join('')}
const RM={deps:true};
let R0,R1,FY0;function setRange(){FY0=D(META.fiscal_year_start||'2026-08-01');R0=new Date(FY0);R0.setMonth(R0.getMonth()-2);R1=new Date(FY0);R1.setMonth(R1.getMonth()+12)}
const addM=(d,n)=>{const x=new Date(d);x.setMonth(x.getMonth()+n);return x};const isoOf=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const fyLabel=()=>{const s=D(META.fiscal_year_start||'2026-08-01');return 'FY'+String(s.getMonth()===0?s.getFullYear():s.getFullYear()+1).slice(2)};
const pos=s=>Math.max(0,Math.min(100,(D(s)-R0)/(R1-R0)*100));
function vRoadmap(){setRange();
 const months=[];for(let d=new Date(R0);d<R1;d.setMonth(d.getMonth()+1))months.push(new Date(d));
 const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-01';
 const qs=[0,1,2,3].map(i=>[isoOf(addM(FY0,3*i)),fyLabel()+' Q'+(i+1)]);
 const gl=months.map(m=>`<div class="grid-l" style="left:${pos(iso(m))}%"></div>`).join('');
 const td=`<div class="today" style="left:${pos(TODAY)}%"></div>`;
 let rows='';PORD.forEach(p=>{const its=INI.filter(x=>x.pillar===p&&iniOk(x)).sort(byRank(x=>x.status));if(!its.length)return;rows+=`<div class="gg"><span class="dot" style="background:${ST[its[0].status][2]};margin-right:6px"></span>${PILLARS[p]}</div>`;
  its.forEach(x=>{const s=ST[x.status],l=pos(x.start),e1=pos(x.baseEnd||x.end);
   rows+=`<div class="gr"><button class="gl" data-ini="${x.id}"><b>${esc(x.name)}</b><span>${x.id} · ${esc(x.lead)}</span></button><div class="gt">${gl}${td}
   <button class="gb" data-bar="${x.id}" data-ini="${x.id}" style="left:${l}%;width:${e1-l}%;background:${s[2]}" data-tip="<b>${esc(x.name)}</b><span class='dot' style='background:${s[2]}'></span> ${s[0]} · ${x.pct}% complete<br>${mdy(x.start)} → ${mdy(x.end)}${x.baseEnd?'<br>Baseline end '+mdy(x.baseEnd)+' (slipped)':''}">${x.pct}%</button>
   ${x.baseEnd?`<button class="gb ext" data-ini="${x.id}" style="left:${e1}%;width:${pos(x.end)-e1}%" data-tip="<b>Proposed extension</b>${md(x.baseEnd)} → ${md(x.end)} · pending approval">+${Math.round(days(x.baseEnd,x.end)/7)}w</button>`:''}
   ${x.ms.map(m=>`<span class="gm ${m[2]?'dn':''}" style="left:${pos(m[1])}%" data-tip="<b>${esc(m[0])}</b>${mdy(m[1])} · ${m[2]?'Done':'Planned'}"></span>`).join('')}</div></div>`})});
 const gates=GATES_RM;
 return `${head('roadmap','Launch Roadmap · '+fyLabel(),INI.length+' launches across '+Object.keys(PILLARS).length+' product areas · bars colored by status · ◆ milestones (filled = done) · red line = today')}
 <div class="card sec" style="margin-top:20px"><div class="ch"><h2>Program milestones & governance gates</h2><span class="r">Go / no-go at each gate</span></div>${stepper(gates)}</div>
 <div class="sec" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between">${gfBar(INI.filter(iniOk).length,INI.length,'launches')}
 <label class="small" style="display:flex;gap:8px;align-items:center;min-height:44px"><input type="checkbox" id="dep" ${RM.deps?'checked':''} style="width:18px;height:18px"> Show cross-launch dependencies</label></div>
 <p class="small muted" style="display:flex;flex-wrap:wrap;gap:14px;margin:8px 0">${['bad','warn','ok','done'].map(k=>`<span><span class="dot" style="background:${ST[k][2]}"></span> ${ST[k][0]}</span>`).join('')}<span><span class="dot" style="background:repeating-linear-gradient(135deg,#f1e1b0 0 3px,#c69200 3px 5px)"></span> Proposed slip</span><span>↳ Dependency (finish → enables)</span></p>
 <div class="scroll"><div class="gantt" id="gantt" style="min-width:820px"><svg id="deps"></svg>
 <div class="gh"><div>Initiative</div><div class="months">${qs.map(q=>`<span class="q" style="left:${pos(q[0])}%;top:0;height:18px;border:0">${q[1]}</span>`).join('')}${months.map(m=>`<span style="left:${pos(iso(m))}%;top:18px">${m.toLocaleDateString('en-US',{month:'short'})}${m.getMonth()===0?" ’"+String(m.getFullYear()).slice(2):''}</span>`).join('')}<div class="today" style="left:${pos(TODAY)}%"><b>Today</b></div></div></div>
 ${rows||'<p class="muted" style="padding:16px">No initiatives match these filters.</p>'}</div></div>
 <div class="grid g3 sec">
 <div class="card"><h2>Gate criteria</h2><p class="small muted" style="margin:4px 0 10px">An initiative passes a gate only when all are true.</p><ul class="ms">${GATE_CRITERIA.map(g=>`<li><span class="up">✓</span>${g}</li>`).join('')}</ul></div>
 <div class="card soft"><div class="ch"><h2>Latest executive update</h2><span class="r">${md(META.update_date)}</span></div>${digestRows()}${META.update_replan?`<p class="small" style="margin-top:8px"><b>Re-plan impact:</b> ${esc(META.update_replan)}</p>`:''}</div>
 <div class="card"><h2>Escalation path</h2><p class="small muted" style="margin:4px 0 10px">Triggers are objective, so nobody has to ask permission to escalate.</p>${LADDER.map(l=>`<div style="display:grid;grid-template-columns:34px 1fr;gap:10px;padding:7px 0;border-top:1px solid var(--line)"><b>${l[0]}</b><span class="small"><b>${l[1]}</b> · ${l[4]}<br><span class="muted">${l[3]}</span></span></div>`).join('')}<button class="btn ghost" style="margin-top:10px" data-go3="risk">Open escalations</button></div></div>${SAMPLE}`}
function drawDeps(){const g=$('#gantt'),svg=$('#deps');if(!g||!svg)return;const gr=g.getBoundingClientRect();svg.setAttribute('viewBox',`0 0 ${gr.width} ${gr.height}`);
 if(!RM.deps){svg.innerHTML='';return}
 let s=`<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="currentColor"/></marker></defs>`;
 LINKS.forEach(([a,b])=>{const A=g.querySelector(`[data-bar="${a}"]`),B=g.querySelector(`[data-bar="${b}"]`);if(!A||!B)return;const ra=A.getBoundingClientRect(),rb=B.getBoundingClientRect();
  const ax=ra.right-gr.left,ay=ra.top+ra.height/2-gr.top,by=rb.top+rb.height/2-gr.top+(rb.top>ra.top?-7:7),bx=Math.max(ax+14,rb.left-gr.left+10);
  s+=`<path d="M${ax} ${ay}H${ax+8}V${by}H${bx}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="4 3" marker-end="url(#ah)"/><circle cx="${ax}" cy="${ay}" r="3" fill="currentColor"/>`});
 svg.style.color='var(--muted)';svg.innerHTML=s}
function wRoadmap(){$('#dep').onchange=e=>{RM.deps=e.target.checked;drawDeps()};observe($('#gantt'),drawDeps);requestAnimationFrame(drawDeps)}

// ================= DEPENDENCIES & RISK =================
const RK={tab:'raid',type:'All',org:'',sel:null};
const HC=s=>s>=15?'#e5534b':s>=10?'#f0a33a':s>=5?'#f6d36b':'#9fd3a8';
function vRisk(){const escOk=e=>{const x=byId(e.ini);return gfOk(x?x.pillar:"",x?x.teams:[])};const RAIDF=RAID.filter(raidOk),DEPSF=DEPS.filter(depOk),ESCF=ESC.filter(escOk);
 const open=RAIDF.filter(r=>r.st!=='Closed'),high=open.filter(r=>r.L*r.I>=15).length,dr=DEPSF.filter(d=>d.st==='warn'||d.st==='bad').length;
 let b='';
 const heat=`<div class="heat" role="img" aria-label="Risk heat map: likelihood by impact">${[5,4,3,2,1].map(i=>`<div class="ax">${i}</div>${[1,2,3,4,5].map(l=>{const rs=open.filter(r=>r.L===l&&r.I===i);return `<div class="cell" style="background:${HC(l*i)}">${rs.map(r=>`<button class="rk ${RK.sel===r.id?'on':''}" data-risk="${r.id}" data-tip="<b>${r.id} · ${esc(r.t)}</b>Owner ${esc(r.owner)} · score ${l*i}">${r.id}</button>`).join('')}</div>`}).join('')}`).join('')}<div></div>${[1,2,3,4,5].map(l=>`<div class="ax">${l}</div>`).join('')}</div><div class="small muted" style="display:flex;justify-content:space-between;margin-top:6px"><span>↑ Impact</span><span>Likelihood →</span></div>`;
 if(RK.tab==='raid'){const rows=RAIDF.filter(r=>(RK.type==='All'||r.type===RK.type)&&(!RK.org||r.org===RK.org)).sort((a,b)=>b.L*b.I-a.L*a.I||RANK[RISKST[a.st]]-RANK[RISKST[b.st]]);
  b=`<div class="grid g2" style="align-items:start"><div class="card"><div class="ch"><h2>Risk heat map</h2><span class="r">${open.length} open · select a chip</span></div>${heat}</div>
  <div class="card"><div class="ch"><h2>Top exposure</h2><span class="r">Score = likelihood × impact</span></div>${open.slice().sort((a,b)=>b.L*b.I-a.L*a.I).slice(0,5).map(r=>`<button data-risk="${r.id}" style="display:grid;grid-template-columns:44px 1fr auto;gap:10px;width:100%;text-align:left;border:0;border-top:1px solid var(--line);background:none;padding:10px 0;align-items:center"><span style="background:${HC(r.L*r.I)};color:#1b1b1b;border-radius:8px;font-weight:700;text-align:center;padding:6px 0">${r.L*r.I}</span><span><b class="small">${esc(r.t)}</b><br><span class="small muted">${r.id} · ${esc(r.owner)} · due ${md(r.due)}</span></span><span class="small ${r.trend==='up'?'dn':r.trend==='down'?'up':''}">${r.trend==='up'?'↑':r.trend==='down'?'↓':'→'}</span></button>`).join('')}</div></div>
  <div class="sec" style="display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center"><div class="seg">${['All','Risk','Issue','Assumption'].map(t=>`<button class="${RK.type===t?'on':''}" data-rt="${t}">${t==='All'?'All RAID':t+'s'}</button>`).join('')}</div>
  <div class="form" style="display:block"><label for="ro" class="small" style="display:inline;margin-right:8px">Partner org</label><select id="ro" style="width:auto;display:inline-block"><option value="">All orgs</option>${Object.keys(ORGS).map(o=>`<option value="${o}" ${RK.org===o?'selected':''}>${ORGS[o]}</option>`).join('')}</select></div></div>
  <div class="tw" style="margin-top:12px"><table class="stack"><thead><tr><th>ID</th><th>Status</th><th>Item</th><th>Type</th><th>Org</th><th class="n">Score</th><th>Owner</th><th>Mitigation</th><th>Due</th><th>Trend</th></tr></thead><tbody>${rows.map(r=>`<tr><td><button class="chip" data-risk="${r.id}">${r.id}</button></td><td>${badge(RISKST[r.st],r.st)}</td><td style="min-width:190px">${esc(r.t)}${r.ini!=='—'?`<br><span class="small muted">${r.ini}</span>`:''}</td><td>${r.type}</td><td>${ORGS[r.org]}</td><td class="n">${badge(r.L*r.I>=15?'bad':r.L*r.I>=8?'warn':'ok',r.L*r.I)}</td><td>${esc(r.owner)}</td><td class="small" style="min-width:180px">${esc(r.mit)}</td><td style="white-space:nowrap">${md(r.due)}</td><td class="${r.trend==='up'?'dn':r.trend==='down'?'up':''}">${r.trend==='up'?'↑ Worse':r.trend==='down'?'↓ Better':'→ Flat'}</td></tr>`).join('')||'<tr><td colspan="10" class="muted">No items match.</td></tr>'}</tbody></table></div>`}
 if(RK.tab==='deps'){const prov=['PLT','PE','GRO','LGL','TS','IT','SEC'],from=[...new Set(DEPSF.map(d=>d.from))].sort((a,b)=>Math.min(...DEPSF.filter(d=>d.from===a).map(d=>RANK[d.st]))-Math.min(...DEPSF.filter(d=>d.from===b).map(d=>RANK[d.st])));
  const sc={ok:'var(--okbg)',warn:'var(--warnbg)',bad:'var(--badbg)',done:'var(--donebg)'},tc={ok:'var(--ok)',warn:'var(--warn)',bad:'var(--bad)',done:'var(--done)'};
  b=`<div class="card"><div class="ch"><div><h2>Dependency map</h2><p class="small muted">What each launch needs from each partner org.</p></div><div class="chips">${['bad','warn','ok','done'].map(k=>badge(k,DEPST[k])).join(' ')}</div></div>
  <div class="scroll"><div class="mx" style="grid-template-columns:minmax(200px,1.6fr) repeat(${prov.length},minmax(84px,1fr));min-width:820px"><div></div>${prov.map(p=>`<div class="h">${ORGS[p]}</div>`).join('')}
  ${from.map(f=>`<button class="rl" data-ini="${f}" style="border:0;background:none;text-align:left;color:var(--ink)"><span><span class="mono muted">${f}</span><br>${esc(byId(f).name)}</span></button>${prov.map(p=>{const ds=DEPSF.filter(d=>d.from===f&&d.to===p);return `<div class="cv" style="background:${ds.length?sc[ds[0].st]:'transparent'};border:1px solid ${ds.length?'transparent':'var(--line)'}">${ds.map(d=>`<span data-tip="<b>${d.id} · ${esc(d.what)}</b>Need ${md(d.need)} · committed ${d.commit?md(d.commit):'—'}" style="color:${tc[d.st]};font-weight:700">${d.id}</span>`).join(' ')}</div>`}).join('')}`).join('')}</div></div></div>
  <div class="tw sec"><table class="stack"><thead><tr><th>ID</th><th>Status</th><th>Needed by initiative</th><th>From org</th><th>Deliverable</th><th>Need by</th><th>Committed</th><th class="n">Gap</th><th>Provider owner</th></tr></thead><tbody>${DEPSF.slice().sort((a,b)=>({bad:0,warn:1,ok:2,done:3}[a.st]-{bad:0,warn:1,ok:2,done:3}[b.st])).map(d=>{const g=d.commit?days(d.need,d.commit):null;return `<tr><td class="mono" style="white-space:nowrap">${d.id}</td><td>${badge(d.st,DEPST[d.st])}</td><td><button class="chip" data-ini="${d.from}">${d.from}</button></td><td>${ORGS[d.to]}</td><td style="min-width:220px">${esc(d.what)}</td><td>${md(d.need)}</td><td>${d.commit?md(d.commit):'<b class="dn">None</b>'}</td><td class="n ${g>0?'dn':''}">${g==null?'—':g>0?'+'+g+'d':g+'d'}</td><td>${esc(d.owner)}</td></tr>`}).join('')}</tbody></table></div>`}
 if(RK.tab==='esc')b=`<div class="grid g2" style="align-items:start"><div class="card"><h2>Escalation ladder</h2><p class="small muted" style="margin:4px 0 14px">Each level has a forum, decision-makers, an objective trigger and a response time.</p>${LADDER.map((l,i)=>`<div style="margin-left:${i*18}px;border:1px solid var(--line);border-left:4px solid ${['#9fd3a8','#f6d36b','#f0a33a','#e5534b'][i]};border-radius:10px;padding:12px 14px;margin-bottom:8px;background:var(--card)"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>${l[0]} · ${l[1]}</b><span class="chip">${l[4]}</span></div><p class="small" style="margin-top:4px">${l[2]}</p><p class="small muted" style="margin-top:2px">Trigger: ${l[3]}</p></div>`).join('')}</div>
 <div><h2 style="margin-bottom:10px">Active escalations</h2>${ESCF.map(e=>`<div class="card" style="margin-bottom:10px;border-left:4px solid ${e.level==='L3'?'#e5534b':'#f0a33a'}"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><span>${badge(e.level==='L3'?'bad':'warn',e.level)} <span class="mono muted">${e.id}</span></span><span class="small">Opened ${md(e.opened)} · decision due <b>${md(e.due)}</b></span></div><h3 style="margin-top:6px;font-size:16px">${esc(e.t)}</h3><p class="small" style="margin-top:6px"><b>Ask:</b> ${esc(e.ask)}</p><p class="small muted" style="margin-top:6px">Owner: ${esc(who(e.owner))} · <button class="chip" data-ini="${e.ini}">${e.ini}</button> · ${days(e.opened,TODAY)} days open</p></div>`).join('')}
 <div class="card soft"><h3>Escalation health (FY27)</h3><div class="grid g3" style="margin-top:10px"><div><b style="font-size:24px">9</b><div class="small muted">raised</div></div><div><b style="font-size:24px">7</b><div class="small muted">resolved</div></div><div><b style="font-size:24px">4.5d</b><div class="small muted">median to resolve</div></div></div></div></div></div>`;
 if(RK.tab==='sig')b=`<div class="card"><div class="ch"><h2>✦ Program signals</h2><span class="r">AI-correlated from support tickets, NPS verbatims, sales notes, Jira and Slack · every signal dispositioned by a human</span></div>
 <div class="ins">${SIGNALS.slice().sort(byRank(s=>SIGST[s.tag])).map(s=>`<article><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="tag ${({bad:'t-bad',warn:'t-warn',ok:'t-ok'})[SIGST[s.tag]]}">${s.tag}</span><span class="small muted">${esc(s.area)}</span></div><p class="small">${esc(s.txt)}</p><div class="ft"><span>${esc(s.src)} · ${s.d}</span><span>conf ${Math.round(s.conf*100)}%</span></div><div class="small"><b>Disposition:</b> ${esc(s.disp)}</div></article>`).join('')}</div><p class="small muted" style="margin-top:6px">${SIGNALS.length} signals this week · scroll to see all</p></div>
 <div class="card sec"><div class="ch"><h2>Communications this week</h2><span class="r">Who heard what, through which channel</span></div><div class="tw"><table class="stack"><thead><tr><th>When</th><th>Channel</th><th>Audience</th><th>Message</th></tr></thead><tbody>${COMMS.map(r=>[r[0]?md(r[0]):'',...r.slice(1)]).map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')||'<tr><td colspan="4" class="muted">No communications logged.</td></tr>'}</tbody></table></div></div>`;
 return `${head('risk','Program Risks & Dependencies','RAID, cross-org dependencies, escalations and program signals across Product, Engineering, Design, Data, CX and Go-to-market')}
 <div class="grid g4 sec" style="margin-top:20px"><div class="stat hero"><b>${open.length}</b><span>Open RAID items</span><em class="muted">${high} scored ≥ 15</em></div><div class="stat"><b style="color:var(--bad)">${ESCF.length}</b>${badge('bad','Active escalations')}<em class="muted">1 at L3</em></div><div class="stat"><b style="color:var(--warn)">${dr}</b>${badge('warn','Dependencies at risk')}<em class="muted">of ${DEPSF.length} tracked</em></div><div class="stat"><b style="color:var(--warn)">${DECISIONS.filter(d=>d.status!=='Decided').length}</b>${badge('warn','Decisions pending')}<em class="muted">all due by Dec 12</em></div></div>
 <div class="sec">${gfBar(RAIDF.length+DEPSF.length,RAID.length+DEPS.length,"RAID items and dependencies")}</div>
 <div class="tabs">${[['raid','RAID log'],['deps','Dependencies'],['esc','Escalations'],['sig','Signals & comms']].map(t=>`<button class="${RK.tab===t[0]?'on':''}" data-rkt="${t[0]}">${t[1]}</button>`).join('')}</div>${b}${SAMPLE}`}
function wRisk(){$$('[data-rkt]').forEach(b=>b.onclick=()=>{RK.tab=b.dataset.rkt;route(true)});$$('[data-rt]').forEach(b=>b.onclick=()=>{RK.type=b.dataset.rt;route(true)});const o=$('#ro');if(o)o.onchange=()=>{RK.org=o.value;route(true)}}

// ================= DECISION LOG =================
let DEC_ADD=store.get('decs',[]);const DL={f:'All',form:false};
function vDecisions(){const allU=[...DEC_ADD,...DECISIONS],all=allU.filter(decOk),list=all.filter(d=>DL.f==='All'||d.status===DL.f).sort(byRank(d=>DECST[d.status]||'warn'));
 return `${head('decisions','Decision Log','DACE roles on every decision · Driver, Approver, Consulted, Executed by · linked to Jira')}
 <div class="grid g4 sec" style="margin-top:20px"><div class="stat hero"><b>${all.length}</b><span>Decisions logged</span></div>${['Escalated','Under Review','Decided'].map(k=>`<div class="stat"><b style="color:${ST[DECST[k]][2]}">${all.filter(d=>d.status===k).length}</b>${badge(DECST[k],k)}</div>`).join('')}<div class="stat"><b>6 days</b><span>Median cycle time</span><em class="muted">request → decided</em></div></div>
 <div class="sec">${gfBar(all.length,allU.length,'decisions')}</div><div class="sec" style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px"><div class="seg">${['All','Escalated','Under Review','Decided'].map(t=>`<button class="${DL.f===t?'on':''}" data-df="${t}">${t==='All'?'':`<span class="dot" style="background:${ST[DECST[t]][2]};margin-right:6px"></span>`}${t}</button>`).join('')}</div><button class="btn" id="dnew">${DL.form?'Close form':'+ Add a decision'}</button></div>
 ${DL.form?`<div class="card soft sec"><h2>Add a decision</h2><form class="form" id="decf" style="margin-top:14px"><div class="lbl" style="margin:0">Decision details</div><div><label for="d1">Decision title <span class="req">*</span></label><input id="d1" required placeholder="Brief title describing the decision"></div><div><label for="d2">Overview / context <span class="req">*</span></label><textarea id="d2" required placeholder="Background context and what triggered this decision"></textarea></div>
 <div class="row"><div><label for="d3">Category</label><select id="d3">${['Strategy','Trade-off','Policy','Architecture','Resourcing','Risk acceptance','Execution'].map(o=>`<option>${o}</option>`).join('')}</select></div><div><label for="d4">Impact level</label><select id="d4"><option>High</option><option selected>Medium</option><option>Low</option></select></div><div><label for="d5">Status</label><select id="d5"><option>Under Review</option><option>Escalated</option><option>Decided</option></select></div></div>
 <div class="row"><div><label for="d14">Pillar</label><select id="d14"><option value="">None</option>${PORD.map(p=>`<option value="${p}">${PILLARS[p]}</option>`).join('')}</select></div><div><label for="d15">Owning team</label><select id="d15"><option value="">None</option>${TEAMS.map(t=>`<option>${esc(t)}</option>`).join('')}</select></div></div>
 <div class="lbl" style="margin:0">DACE roles</div><div class="row"><div><label for="d6">Driver(s)</label><input id="d6" placeholder="Comma-separated names"></div><div><label for="d7">Approver</label><input id="d7" placeholder="Name"></div></div><div class="row"><div><label for="d8">Requester</label><input id="d8" placeholder="Name"></div><div><label for="d9">Consulted</label><input id="d9" placeholder="Comma-separated names"></div></div>
 <div class="lbl" style="margin:0">Outcome</div><div><label for="d10">Final decision</label><textarea id="d10" placeholder="What was decided? Leave blank if still in progress."></textarea></div><div class="row"><div><label for="d11">Decision made by</label><input id="d11" placeholder="Name"></div><div><label for="d12">Decided on</label><input id="d12" type="date"></div><div><label for="d13">Jira ticket</label><input id="d13" placeholder="e.g. SECPRG-230"></div></div>
 <div style="display:flex;gap:8px"><button class="btn" type="submit">Save decision</button><button class="btn ghost" type="button" id="dcan">Cancel</button></div></form></div>`:''}
 <div class="sec">${list.map(d=>`<div class="card" style="margin-bottom:10px"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><span class="mono muted">${esc(d.id)} · ${esc(d.cat)} · ${esc(d.impact)} impact${d.jira?' · '+esc(d.jira):''}${d.pillar?' · '+esc(PILLARS[d.pillar]||d.pillar):''}${d.team?' · '+esc(d.team):''}</span>${badge(DECST[d.status]||'warn',esc(d.status))}</div><h3 style="font-size:17px;margin-top:6px">${esc(d.title)}</h3><p class="small muted" style="margin-top:4px">${esc(d.ctx)}</p>
 <div class="grid g4" style="margin-top:12px;gap:10px">${[['Driver',d.driver],['Approver',d.approver],['Requester',d.requester],['Consulted',d.consulted]].map(r=>`<div><div class="lbl" style="margin:0 0 2px">${r[0]}</div><div class="small">${esc(r[1]||'—')}</div></div>`).join('')}</div>
 ${d.final?`<div class="card soft" style="margin-top:12px;padding:12px 14px"><b class="small">Decision:</b> <span class="small">${esc(d.final)}</span><div class="small muted" style="margin-top:4px">${esc(d.by)} · ${d.date?mdy(d.date):''}</div></div>`:`<p class="small" style="margin-top:12px;color:var(--warn)"><b>Open</b> — awaiting ${esc(d.approver||'approver')}</p>`}</div>`).join('')||'<p class="muted">No decisions with this status.</p>'}</div>${SAMPLE}`}
function wDecisions(){$$('[data-df]').forEach(b=>b.onclick=()=>{DL.f=b.dataset.df;route(true)});$('#dnew').onclick=()=>{DL.form=!DL.form;route(true)};const c=$('#dcan');if(c)c.onclick=()=>{DL.form=false;route(true)};
 const f=$('#decf');if(f)f.onsubmit=e=>{e.preventDefault();const v=i=>$('#d'+i).value.trim();DEC_ADD.unshift({id:'DEC-'+String(DECISIONS.length+DEC_ADD.length+1).padStart(2,'0'),title:v(1),ctx:v(2),cat:v(3),impact:v(4),status:v(5),driver:v(6),approver:v(7),requester:v(8),consulted:v(9),final:v(10),by:v(11),date:v(12),jira:v(13),pillar:$('#d14').value,team:$('#d15').value});store.set('decs',DEC_ADD);DL.form=false;toast('Decision saved in this browser');route(true)}}

// ================= METRICS (widget dashboard) =================
const PAL={gf:['#1b7a33','#11706f','#0b6bcb','#b07a12','#c0602a','#c0262d'],bf:['#6b7585','#c0602a','#b07a12','#0b6bcb','#11706f','#1b7a33'],cat:['#c0262d','#c0602a','#0b6bcb','#11706f','#6b7585'],neu:['#0b6bcb','#11706f','#b07a12','#6d5bd0','#6b7585','#2f8fc0']};
const PM={onb:'bf',srch:'gf',ads:'bf',mob:'neu',bill:'neu',ins:'neu'};
function hbars(rows,pal){if(!rows.length)return '<p class="small muted">No distribution rows yet.</p>';const tot=rows.reduce((a,r)=>a+r[1],0),mx=Math.max(...rows.map(r=>r[1]));return rows.map((r,i)=>`<div class="hb"><span>${esc(r[0])}</span><div class="tr"><i style="width:${Math.max(.6,r[1]/mx*78)}%;background:${pal[i%pal.length]}"></i><span>${r[1].toLocaleString()} · ${(r[1]/tot*100).toFixed(1)}%</span></div></div>`).join('')}
function pcard(x){const s=ST[x.status],n=x.ms.length,d=x.ms.filter(m=>m[2]).length,nx=x.ms.find(m=>!m[2]);return `<button class="pcard" data-ini="${x.id}" style="text-align:left;color:inherit"><h3>${esc(x.name)}</h3><span class="badge" style="color:${s[2]};border-color:${s[2]}">${s[0]} · ${d} of ${n}</span><div class="segs" style="grid-template-columns:repeat(${n},1fr)">${x.ms.map(m=>`<i style="${m[2]?'background:'+s[2]:''}"></i>`).join('')}</div><div class="m">${x.id} · ${esc(x.lead)} · ${nx?'Next: '+esc(nx[0])+' · '+md(nx[1]):'Closed out'}</div></button>`}
function vMetrics(k){
 const pills=`<div class="pills" style="margin:18px 0 6px"><button class="${!k?'on':''}" data-go3="metrics">Scorecard</button>${PORD.map(p=>`<button class="${k===p?'on':''}" data-go3="metrics-${p}">${PILLARS[p]}</button>`).join('')}</div>`;
 if(!k)return `${head('metrics','Adoption & Outcomes','Program health and whether each launch is changing customer behavior · data complete through Nov 30, 2026')}${pills}
 <div class="dk" style="margin-top:14px"><h2>Program health</h2><p class="sub2">How well the program itself is run — independent of any one product area.</p><div class="dkg" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));margin-top:14px">${kpiSort(PROGHEALTH).map(k=>`<div class="kp"><div class="k">${kdot(k[3])}${k[0]}</div><div class="v ${k[3]}">${k[1]}</div><div class="s">${k[2]}</div></div>`).join('')}</div></div>
 <div class="dk sec"><h2>Product area scorecard</h2><p class="sub2">Each product area answers one leadership question with one headline metric. Select an area for trend, distribution, accountability and metric definitions.</p>
 <div class="sc" style="margin-top:14px">${PORD.map(p=>{const m=MET[p],h=m.kpis[0];return `<button data-go3="metrics-${p}"><div style="display:flex;justify-content:space-between;gap:6px"><span class="nm">${PILLARS[p]}</span>${pill(m.health)}</div><div class="vv">${h[1]}</div><div class="nm" style="font-size:12px">${h[0]}</div>${spark(m.trend.v,ST[m.health][2])}<div class="nm" style="font-size:12px;margin-top:6px">${esc(m.q)}</div></button>`}).join('')}</div></div>
 <div class="dk sec"><h2>Status definitions</h2><p class="sub2">Applied the same way in every product area, every report.</p><div class="dkg" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));margin-top:12px">${RAG.map(r=>`<div class="kp">${pill(r[0])}<p class="s" style="margin-top:8px">${r[2]}</p></div>`).join('')}</div></div>${SAMPLE}`;
 const m=MET[k],t=m.trend;
 return `${head('metrics-'+k,PILLARS[k],`<b>Leadership question:</b> ${esc(m.q)}<br>Accountable: ${esc(m.owner)}`)}${pills}
 <div style="display:flex;gap:10px;align-items:center;margin:10px 0 14px">${pill(m.health)}<span class="small muted">Data complete through Nov 30, 2026 · refreshed daily</span></div>
 <div class="dkg" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr))">${kpiSort(m.kpis).map(x=>`<div class="kp"><div class="k">${kdot(x[3])}${esc(x[0])}</div><div class="v ${x[3]}">${esc(x[1])}</div><div class="s">${esc(x[2])}</div></div>`).join('')}</div>
 <div class="dkg sec" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,440px),1fr))"><div class="dk"><h2>${esc(t.t)}</h2><p class="sub2">Weekly, last 26 weeks · dashed line is the FY27 target · ${t.better==='down'?'lower':'higher'} is better</p><div class="fig" id="lc" style="margin-top:10px"></div></div>
 <div class="dk"><h2>${esc(m.dist.t)}</h2><p class="sub2">${esc(m.dist.s)}</p><div style="margin-top:14px">${hbars(m.dist.r,PAL[PM[k]])}</div></div></div>
 <div class="dk sec"><h2>${esc(m.tbl.t)}</h2><p class="sub2">Every metric has an accountable owning team. Status is scored on the ${esc(m.tbl.c[m.tbl.s[0]])} column against the green / amber thresholds in the definitions below; rows are ordered most critical first. The last column is the week-over-week change in that org's headline figure.</p><div class="tw" style="margin-top:12px"><table class="stack"><thead><tr><th>Status</th>${m.tbl.c.map((c,i)=>`<th class="${i>1?'n':''}">${c}</th>`).join('')}</tr></thead><tbody>${m.tbl.r.map(r=>[pctRag(parseFloat(r[m.tbl.s[0]]),m.tbl.s[1],m.tbl.s[2]),r]).sort(byRank(z=>z[0])).map(([st,r])=>`<tr><td>${badge(st,{bad:'Red',warn:'Amber',ok:'Green'}[st])}</td>${r.map((c,i)=>i===r.length-1?`<td class="n"><span class="delta ${c===0?'':(t.better==='down'?c<0:c>0)?'good':'bad'}">${c>0?'▲ +'+c:c<0?'▼ '+c:'—'}</span></td>`:`<td class="${i>1?'n':''}">${i===0?'<b>'+esc(c)+'</b>':typeof c==='number'?c.toLocaleString():esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="small muted" style="margin-top:8px">WoW color follows the headline metric's direction.</p></div>
 <div class="dk sec"><h2>Active work</h2><p class="sub2">Launches moving this product area, with progress through their milestones.</p><div class="dkg" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));margin-top:14px">${m.ini.map(byId).sort(byRank(x=>x.status)).map(pcard).join('')}</div></div>
 <div class="dk sec"><h2>Metric definitions</h2><p class="sub2">How each number is measured, where it comes from, and what green / amber / red means.</p><div class="tw" style="margin-top:12px"><table class="stack"><thead><tr><th>Metric</th><th>Definition</th><th>Source</th><th>Cadence</th><th>G · a · r</th><th>Accountable</th></tr></thead><tbody>${m.defs.map(r=>`<tr>${r.map((c,i)=>`<td${i===0?' style="font-weight:600"':i===4?' style="white-space:nowrap"':''}>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>${SAMPLE}`}
function wMetrics(k){if(k){const m=MET[k];lineChart($('#lc'),{v:m.trend.v,labels:m.trend.labels,tgt:m.trend.tgt,u:m.trend.u,name:m.trend.t,color:'#0b6bcb'})}}

// ================= shared list helpers =================
const SEVR={Critical:0,High:1,Medium:2,Low:3},PRIR={P0:0,P1:1,P2:2,P3:3};
const sevChip=s=>`<span class="sev sev-${s}">${s}</span>`;
const pbar=(p,st)=>`<div style="display:flex;gap:8px;align-items:center;min-width:110px"><div class="bar" style="flex:1"><i style="width:${p}%;background:${ST[st][2]}"></i></div><span class="small">${p}%</span></div>`;
function stackRow(label,items,stf,click){const by={bad:0,warn:0,ok:0,done:0};items.forEach(i=>by[stf(i)]++);const tot=items.length||1;
 return `<div class="sbr"><span class="sbl">${click?`<button class="linkb" data-team="${esc(label)}">${esc(label)}</button>`:esc(label)}</span><div class="sbt" role="img" aria-label="${esc(label)}: ${['bad','warn','ok','done'].map(k=>by[k]+' '+ST[k][0]).join(', ')}">${['bad','warn','ok','done'].filter(k=>by[k]).map(k=>`<i style="flex:${by[k]};background:${ST[k][2]}" data-tip="<b>${esc(label)}</b>${by[k]} ${ST[k][0]}"></i>`).join('')}</div><span class="sbn">${items.length}</span></div>`}
const stackLegend=()=>`<div class="chips" style="margin:6px 0 10px">${['bad','warn','ok','done'].map(k=>badge(k,ST[k][0])).join(' ')}</div>`;

// ================= VOICE OF CUSTOMER =================
const SRC=[['support','Support'],['sales','Sales'],['nps','NPS'],['reviews','Reviews'],['cab','Advisory board']];
const SRCC=['#11706f','#0b6bcb','#b07a12','#6b7585','#a9b4c2'];
const money=k=>k>=1000?'$'+(k/1000).toFixed(1).replace(/\.0$/,'')+'M':'$'+k+'k';
const iniStat=id=>{const x=byId(id);return x?x.status:null};
function themeSt(t){if(t.state==='Shipped'||t.state==="Won't do")return 'done';if(t.state==='Not planned')return t.arr>=1000?'bad':'warn';if(t.state==='Under review')return t.since>30?'bad':'warn';const s=iniStat(t.ini);return !s?'warn':s==='bad'?'bad':s==='warn'?'warn':'ok'}
function themeLabel(t){const s=iniStat(t.ini);if((t.state==='Planned'||t.state==='In progress')&&s==='bad')return t.state+' · launch blocked';if((t.state==='Planned'||t.state==='In progress')&&s==='warn')return t.state+' · launch at risk';if(t.state==='Under review')return `Under review ${t.since}d`;return t.state}
const themeSort=(a,b)=>RANK[themeSt(a)]-RANK[themeSt(b)]||b.arr-a.arr;
function ceSt(e){if(e.status==='Resolved')return 'done';const d=days(TODAY,e.due);if(d<0)return 'bad';if(d<=1)return 'warn';return 'ok'}
const ceLabel=e=>ceSt(e)==='bad'?`Past SLA ${-days(TODAY,e.due)}d`:e.status;
const SEVN={'Sev-1':0,'Sev-2':1,'Sev-3':2};
const ceSort=(a,b)=>RANK[ceSt(a)]-RANK[ceSt(b)]||SEVN[a.sev]-SEVN[b.sev]||b.arr-a.arr;
const FOLST={'Churn risk':'bad',Open:'warn',Contacted:'ok',Recovered:'done'};
const trendTxt=t=>t>0?`<span class="dn">▲ ${t}%</span>`:t<0?`<span class="up">▼ ${-t}%</span>`:'<span class="muted">—</span>';
function srcBar(t){const tot=SRC.reduce((a,[k])=>a+(t.src[k]||0),0)||1;return `<div class="sbt" style="height:10px;min-width:90px" role="img" aria-label="${SRC.map(([k,l])=>l+' '+(t.src[k]||0)).join(', ')}">${SRC.map(([k,l],i)=>t.src[k]?`<i style="flex:${t.src[k]};background:${SRCC[i]}" data-tip="<b>${l}</b>${t.src[k]} mentions · ${Math.round(t.src[k]/tot*100)}%"></i>`:'').join('')}</div>`}
const srcLegend=()=>`<div class="chips" style="margin:8px 0">${SRC.map(([k,l],i)=>`<span class="chip"><span class="dot" style="background:${SRCC[i]}"></span>${l}</span>`).join('')}</div>`;
function vocPills(sub){return `<div class="seg" style="margin:16px 0 4px">${[['','Summary'],['asks','Top asks & themes'],['nps','NPS & CSAT'],['escalations','Customer escalations'],['shipped','You asked, we shipped']].map(([k,t])=>`<button class="${sub===k?'on':''}" data-go3="${k?'voc-'+k:'voc'}">${t}</button>`).join('')}</div>`}
function vVoc(sub){
 const TH_=VOC_THEMES.filter(secOk).sort(themeSort),CE=CUST_ESC.filter(e=>gfOk(e.area,e.team)).sort(ceSort),ceOpen=CE.filter(e=>ceSt(e)!=='done');
 const tot=VOC_THEMES.length+CUST_ESC.length,shown=TH_.length+CE.length;
 const ids={'':'voc',asks:'voc-asks',nps:'voc-nps',escalations:'voc-escalations',shipped:'voc-shipped'};
 const H=(t,m)=>head(ids[sub],t,m)+vocPills(sub)+(sub==='nps'?'':`<div class="sec" style="margin-top:12px">${gfBar(shown,tot,'customer asks and escalations')}</div>`);
 if(!sub){
  const decided=TH_.filter(t=>!['Not planned','Under review'].includes(t.state)),una=TH_.filter(t=>['Not planned','Under review'].includes(t.state)),shipped=TH_.filter(t=>t.state==='Shipped');
  const told=shipped.reduce((a,t)=>a+t.notified,0),req=shipped.reduce((a,t)=>a+t.accounts,0);
  const byArea=PORD.map(p=>[PILLARS[p],ceOpen.filter(e=>e.area===p)]).filter(r=>r[1].length);
  return `${H('Voice of Customer','What customers are telling us, how it reaches the roadmap, and whether we closed the loop')}
  <div class="grid g6 sec">
   <div class="stat hero"><b>${NPS.nps[NPS.nps.length-1]}</b><span>NPS</span><em class="muted">+${NPS.nps[NPS.nps.length-1]-NPS.nps[0]} this year · target ${NPS.target}</em></div>
   <div class="stat"><b>${NPS.csat[NPS.csat.length-1].toFixed(1)}</b><span>CSAT</span><em class="muted">out of 5</em></div>
   <div class="stat"><b style="color:${ceOpen.some(e=>ceSt(e)==='bad')?'var(--bad)':'var(--ink)'}">${ceOpen.length}</b><span>Open escalations</span><em class="muted">${ceOpen.filter(e=>ceSt(e)==='bad').length} past SLA · ${money(ceOpen.reduce((a,e)=>a+e.arr,0))} ARR</em></div>
   <div class="stat"><b>${decided.length} of ${TH_.length}</b><span>Asks with a decision</span><em class="muted">planned, building, shipped or declined</em></div>
   <div class="stat"><b style="color:${una.some(t=>themeSt(t)==='bad')?'var(--bad)':'var(--ink)'}">${money(una.reduce((a,t)=>a+t.arr,0))}</b><span>ARR behind undecided asks</span><em class="muted">${una.length} asks need a decision</em></div>
   <div class="stat"><b>${req?Math.round(told/req*100):0}%</b><span>Requesters told</span><em class="muted">after a shipped ask</em></div></div>
  <div class="card sec"><div class="ch"><h2>Top customer asks right now</h2><button class="btn ghost" data-go3="voc-asks">All asks</button></div>
  ${TH_.filter(t=>themeSt(t)!=='done').slice(0,6).map(t=>`<button class="arow" data-kind="theme" data-sec="${t.id}">${badge(themeSt(t),esc(themeLabel(t)))}<span class="tag t-info" style="min-width:70px;text-align:center">${money(t.arr)} ARR</span><span><b>${esc(t.title)}</b><br><span class="small muted">${t.id} · ${esc(PILLARS[t.area])} · ${t.accounts.toLocaleString()} accounts · ${t.vol.toLocaleString()} mentions (90d) ${t.trend>0?'▲ '+t.trend+'%':t.trend<0?'▼ '+(-t.trend)+'%':''}</span></span></button>`).join('')||'<p class="muted">No open asks match these filters.</p>'}</div>
  <div class="grid g2 sec">
   <div class="card"><div class="ch"><h2>NPS, last 12 months</h2><span class="r">All customers · target ${NPS.target}</span></div><div class="fig" id="vc-nps" style="height:230px"></div></div>
   <div class="card"><div class="ch"><h2>Why detractors score us low</h2><span class="r">${NPS.reasons.reduce((a,r)=>a+r[1],0)} coded comments this quarter</span></div>${hbarsL(NPS.reasons)}</div></div>
  <div class="grid g2 sec">
   <div class="card"><div class="ch"><h2>Where feedback comes from</h2><span class="r">Mentions in the last 90 days</span></div>${hbarsL(SRC.map(([k,l])=>[l,TH_.reduce((a,t)=>a+(t.src[k]||0),0)]),SRCC)}</div>
   <div class="card"><div class="ch"><h2>Open escalations by product area</h2><span class="r">${ceOpen.length} open</span></div>${byArea.map(([l,a])=>stackRow(l,a,ceSt)).join('')||'<p class="muted">None open.</p>'}${stackLegend()}</div></div>
  <div class="card sec"><div class="ch"><h2>✦ Customer and delivery signals</h2><span class="r">AI-synthesized from tickets, NPS verbatims, reviews and sales notes · every signal reviewed by a person</span></div>
  <div class="ins">${SIGNALS.slice().sort(byRank(s=>SIGST[s.tag])).map(s=>`<article><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="tag ${({bad:'t-bad',warn:'t-warn',ok:'t-ok'})[SIGST[s.tag]]}">${s.tag}</span><span class="small muted">${esc(s.area)}</span></div><p class="small">${esc(s.txt)}</p><div class="ft"><span>${esc(s.src)} · ${s.d}</span><span>conf ${Math.round(s.conf*100)}%</span></div><div class="small"><b>Disposition:</b> ${esc(s.disp)}</div></article>`).join('')}</div></div>${SAMPLE}`}
 if(sub==='asks')return `${H('Top asks & themes','Customer feedback grouped into themes, ranked Red → Amber → Green, then by ARR')}
  <p class="small muted sec">Themes are clustered by AI from support tickets, sales notes, NPS verbatims, app reviews and advisory-board notes. A PM confirms each theme, its owner and its decision.</p>
  <div class="chips" style="margin-top:10px">${['bad','warn','ok','done'].map(k=>badge(k,`${TH_.filter(t=>themeSt(t)===k).length} ${ {bad:'Unaddressed or launch blocked',warn:'Needs decision or launch at risk',ok:'Planned or building',done:'Shipped or declined'}[k]}`)).join(' ')}</div>
  ${srcLegend()}
  <div class="tw" style="margin-top:6px"><table class="stack"><thead><tr><th class="n">#</th><th>ID</th><th>Status</th><th>Customer ask</th><th>Product area</th><th>Owning team</th><th class="n">Mentions (90d)</th><th class="n">Accounts</th><th class="n">ARR</th><th>Sources</th><th>Roadmap</th></tr></thead><tbody>
  ${TH_.map((t,i)=>`<tr class="clk" data-kind="theme" data-sec="${t.id}"><td class="n muted">${i+1}</td><td class="mono" style="white-space:nowrap">${t.id}</td><td>${badge(themeSt(t),esc(themeLabel(t)))}</td><td style="min-width:220px"><b>${esc(t.title)}</b><br><span class="small muted">${esc(t.note)}</span></td><td class="small">${esc(PILLARS[t.area])}</td><td>${esc(t.team)}</td><td class="n">${t.vol.toLocaleString()} ${trendTxt(t.trend)}</td><td class="n">${t.accounts.toLocaleString()}</td><td class="n"><b>${money(t.arr)}</b></td><td>${srcBar(t)}</td><td>${t.ini&&byId(t.ini)?`<span class="chip">${t.ini}</span> ${pill(byId(t.ini).status)}`:'<span class="muted">—</span>'}</td></tr>`).join('')||'<tr><td colspan="11" class="muted">No asks match these filters.</td></tr>'}</tbody></table></div>${SAMPLE}`;
 if(sub==='nps'){
  const segSt=v=>pctRag(v,40,30),csSt=v=>pctRag(v,4.2,3.8),L=NPS.loop;
  const seg=NPS.seg.map(r=>[segSt(r[1]),r]).sort(byRank(z=>z[0])),area=NPS.area.filter(r=>!GF.pillar||r[0]===GF.pillar).map(r=>[csSt(r[1]),r]).sort(byRank(z=>z[0]));
  const fol=NPS.follow.filter(f=>!GF.team||f.team===GF.team).sort((a,b)=>RANK[FOLST[a.state]]-RANK[FOLST[b.state]]||b.arr-a.arr);
  return `${H('NPS & CSAT','Sentiment by segment and product area, why detractors are unhappy, and closed-loop follow-up')}
  <div class="sec" style="margin-top:12px">${gfBar(area.length+fol.length,NPS.area.length+NPS.follow.length,'areas and follow-ups')}</div>
  <div class="grid g6 sec">
   <div class="stat hero"><b>${NPS.nps[NPS.nps.length-1]}</b><span>NPS</span><em class="muted">${NPS.responses.toLocaleString()} responses this quarter</em></div>
   <div class="stat"><b style="color:var(--ok)">${NPS.mix[0]}%</b><span>Promoters (9–10)</span></div>
   <div class="stat"><b>${NPS.mix[1]}%</b><span>Passives (7–8)</span></div>
   <div class="stat"><b style="color:var(--bad)">${NPS.mix[2]}%</b><span>Detractors (0–6)</span></div>
   <div class="stat"><b style="color:${Math.round(L.contacted/L.detractors*100)<L.target?'var(--warn)':'var(--ok)'}">${Math.round(L.contacted/L.detractors*100)}%</b>${badge(Math.round(L.contacted/L.detractors*100)<L.target?'warn':'ok','Detractors contacted ≤ 7d')}<em class="muted">target ${L.target}% · ${L.contacted} of ${L.detractors}</em></div>
   <div class="stat"><b>${Math.round(L.recovered/L.detractors*100)}%</b><span>Detractors recovered</span><em class="muted">re-surveyed at 7 or higher</em></div></div>
  <div class="grid g2 sec">
   <div class="card"><div class="ch"><h2>NPS by month</h2><span class="r">Target ${NPS.target}</span></div><div class="fig" id="vc-nps" style="height:230px"></div></div>
   <div class="card"><div class="ch"><h2>CSAT by month</h2><span class="r">Out of 5 · target 4.3</span></div><div class="fig" id="vc-csat" style="height:230px"></div></div></div>
  <div class="grid g2 sec">
   <div class="card"><div class="ch"><h2>NPS by segment</h2><span class="r">Green ≥ 40 · amber 30–39 · red &lt; 30</span></div><div class="tw"><table><thead><tr><th>Status</th><th>Segment</th><th class="n">NPS</th><th class="n">Δ QoQ</th><th class="n">Responses</th></tr></thead><tbody>${seg.map(([st,r])=>`<tr><td>${badge(st,{bad:'Red',warn:'Amber',ok:'Green'}[st])}</td><td><b>${esc(r[0])}</b></td><td class="n">${r[1]}</td><td class="n"><span class="delta ${r[2]>0?'good':r[2]<0?'bad':''}">${r[2]>0?'▲ +'+r[2]:r[2]<0?'▼ '+r[2]:'—'}</span></td><td class="n">${r[3].toLocaleString()}</td></tr>`).join('')}</tbody></table></div></div>
   <div class="card"><div class="ch"><h2>CSAT by product area</h2><span class="r">Green ≥ 4.2 · amber 3.8–4.1 · red &lt; 3.8</span></div><div class="tw"><table><thead><tr><th>Status</th><th>Product area</th><th class="n">CSAT</th><th class="n">Δ QoQ</th></tr></thead><tbody>${area.map(([st,r])=>`<tr><td>${badge(st,{bad:'Red',warn:'Amber',ok:'Green'}[st])}</td><td><button class="linkb" data-go3="metrics-${r[0]}">${esc(PILLARS[r[0]])}</button></td><td class="n">${r[1].toFixed(1)}</td><td class="n"><span class="delta ${r[2]>0?'good':r[2]<0?'bad':''}">${r[2]>0?'▲ +'+r[2].toFixed(1):r[2]<0?'▼ '+r[2].toFixed(1):'—'}</span></td></tr>`).join('')||'<tr><td colspan="4" class="muted">No area matches the filter.</td></tr>'}</tbody></table></div></div></div>
  <div class="grid g2 sec">
   <div class="card"><div class="ch"><h2>Why detractors score us low</h2><span class="r">Coded from verbatims</span></div>${hbarsL(NPS.reasons)}</div>
   <div class="card"><div class="ch"><h2>Closed-loop follow-up</h2><span class="r">Highest-ARR detractors this month</span></div>
   <div class="tw"><table class="stack"><thead><tr><th>Status</th><th>Account</th><th class="n">Score</th><th>Reason</th><th>Owner</th><th class="n">ARR</th></tr></thead><tbody>${fol.map(f=>`<tr><td>${badge(FOLST[f.state],f.state==='Open'?'Not contacted':f.state)}</td><td><b>${esc(f.acct)}</b><br><span class="small muted">${esc(f.seg)}</span></td><td class="n">${f.score}</td><td class="small">${esc(f.reason)}</td><td class="small">${esc(f.owner)}${f.contacted?'<br><span class="muted">contacted '+md(f.contacted)+'</span>':''}</td><td class="n">${money(f.arr)}</td></tr>`).join('')||'<tr><td colspan="6" class="muted">No follow-ups for this team.</td></tr>'}</tbody></table></div></div></div>${SAMPLE}`}
 if(sub==='escalations'){
  const res=CE.filter(e=>e.resolved).map(e=>days(e.opened,e.resolved)).sort((a,b)=>a-b),med=res.length?res[Math.floor((res.length-1)/2)]:null;
  return `${H('Customer escalations','Escalated customer issues with severity, SLA, owner and the ask they connect to · SLA: Sev-1 24h, Sev-2 3 days, Sev-3 7 days')}
  <div class="grid g6 sec">
   <div class="stat hero"><b>${ceOpen.length}</b><span>Open escalations</span><em class="muted">${money(ceOpen.reduce((a,e)=>a+e.arr,0))} ARR affected</em></div>
   <div class="stat"><b style="color:var(--bad)">${ceOpen.filter(e=>ceSt(e)==='bad').length}</b>${badge('bad','Past SLA')}</div>
   <div class="stat"><b style="color:var(--warn)">${ceOpen.filter(e=>ceSt(e)==='warn').length}</b>${badge('warn','Due within a day')}</div>
   <div class="stat"><b>${ceOpen.filter(e=>e.sev==='Sev-1').length}</b><span>Sev-1 open</span></div>
   <div class="stat"><b>${med==null?'—':med+'d'}</b><span>Median time to resolve</span><em class="muted">resolved in last 30 days</em></div>
   <div class="stat"><b>${ceOpen.filter(e=>e.repeat).length}</b><span>Repeat customers</span><em class="muted">2nd escalation in 90 days</em></div></div>
  <div class="grid g2 sec">
   <div class="card"><div class="ch"><h2>Open escalations · 12 weeks</h2><span class="r">All teams</span></div><div class="fig" id="vc-esc" style="height:210px"></div></div>
   <div class="card"><div class="ch"><h2>By owning team</h2><span class="r">Select a team to filter</span></div>${TEAMS.map(t=>[t,ceOpen.filter(e=>e.team===t)]).filter(r=>r[1].length).sort((a,b)=>Math.min(...a[1].map(e=>RANK[ceSt(e)]))-Math.min(...b[1].map(e=>RANK[ceSt(e)]))||b[1].length-a[1].length).map(([t,a])=>stackRow(t,a,ceSt,true)).join('')||'<p class="muted">None open.</p>'}${stackLegend()}</div></div>
  <div class="tw sec"><table class="stack"><thead><tr><th class="n">#</th><th>ID</th><th>Status</th><th>Sev</th><th>Customer</th><th>Issue</th><th>Product area</th><th>Owning team</th><th>SLA due</th><th>Owner</th><th>Linked ask</th></tr></thead><tbody>
  ${CE.map((e,i)=>`<tr class="clk" data-kind="ce" data-sec="${e.id}"><td class="n muted">${i+1}</td><td class="mono" style="white-space:nowrap">${e.id}</td><td>${badge(ceSt(e),esc(ceLabel(e)))}</td><td>${sevChip(e.sev)}</td><td><b>${esc(e.cust)}</b><br><span class="small muted">${esc(e.seg)} · ${money(e.arr)} ARR${e.repeat?' · repeat':''}</span></td><td style="min-width:200px">${esc(e.title)}<br><span class="small muted mono">${esc(e.bug)}</span></td><td class="small">${esc(PILLARS[e.area])}</td><td>${esc(e.team)}</td><td style="white-space:nowrap">${md(e.due)}</td><td class="small">${esc(e.owner)}<br><span class="muted">CSM: ${esc(e.csm)}</span></td><td>${e.theme?`<span class="chip">${e.theme}</span>`:'<span class="muted">—</span>'}</td></tr>`).join('')||'<tr><td colspan="11" class="muted">No escalations match these filters.</td></tr>'}</tbody></table></div>${SAMPLE}`}
 // you asked, we shipped
 const withDec=TH_.filter(t=>!['Not planned','Under review'].includes(t.state)),onRm=TH_.filter(t=>t.ini),sh=TH_.filter(t=>t.state==='Shipped'),closed=TH_.filter(t=>t.notified>0&&t.notified>=t.accounts*0.8);
 const loopSt=t=>t.state==='Shipped'?(t.notified>=t.accounts*0.8?'done':'warn'):t.state==="Won't do"?(t.notified?'done':'warn'):themeSt(t);
 const loopLbl=t=>t.state==='Shipped'?(t.notified>=t.accounts*0.8?'Loop closed':'Tell requesters'):t.state==="Won't do"?(t.notified?'Told: not planned':'Tell requesters'):'Not shipped yet';
 const rows=TH_.filter(t=>t.ini||t.state==="Won't do").sort((a,b)=>RANK[loopSt(a)]-RANK[loopSt(b)]||b.arr-a.arr);
 const stage=(l,n,max)=>`<div class="sbr"><span class="sbl">${l}</span><div class="sbt" style="background:transparent"><i style="flex:none;width:${Math.max(2,n/max*100)}%;background:var(--teal)"></i></div><span class="sbn">${n}</span></div>`;
 return `${H('You asked, we shipped','Traceability from each customer ask to the launch that answers it, and whether requesters were told')}
  <div class="grid g2 sec"><div class="card"><div class="ch"><h2>From ask to closed loop</h2><span class="r">${TH_.length} asks in view</span></div>
   ${stage('Customer asks',TH_.length,TH_.length)}${stage('Decision made',withDec.length,TH_.length)}${stage('On the roadmap',onRm.length,TH_.length)}${stage('Shipped',sh.length,TH_.length)}${stage('Requesters told',closed.length,TH_.length)}
   <p class="small muted" style="margin-top:8px">"Decision made" includes asks we declined and told customers about.</p></div>
   <div class="card soft"><h2>Recently shipped for customers</h2>${sh.length?sh.map(t=>`<div style="padding:10px 0;border-top:1px solid var(--line)">${badge('done','Shipped '+md(t.shipped))} <b>${esc(t.title)}</b><p class="small" style="margin-top:4px">${esc(t.note)}</p><p class="small muted">${t.notified.toLocaleString()} of ${t.accounts.toLocaleString()} requesters told · ${t.adopt}% of requesters now use it</p></div>`).join(''):'<p class="muted">Nothing shipped in view.</p>'}</div></div>
  <div class="tw sec"><table class="stack"><thead><tr><th>Loop status</th><th>Customer ask</th><th class="n">Accounts</th><th>Answered by</th><th>Launch status</th><th>Ships</th><th class="n">Requesters told</th><th class="n">Requester adoption</th></tr></thead><tbody>
  ${rows.map(t=>{const x=byId(t.ini);return `<tr class="clk" data-kind="theme" data-sec="${t.id}"><td>${badge(loopSt(t),loopLbl(t))}</td><td style="min-width:200px"><b>${esc(t.title)}</b><br><span class="small muted">${t.id} · ${money(t.arr)} ARR</span></td><td class="n">${t.accounts.toLocaleString()}</td><td>${x?`<span class="chip">${x.id}</span> ${esc(x.name)}`:'<span class="muted">Declined: '+esc(t.note)+'</span>'}</td><td>${x?pill(x.status):'—'}</td><td style="white-space:nowrap">${t.shipped?md(t.shipped):x?'GA '+md(x.end):'—'}</td><td class="n">${t.notified?t.notified.toLocaleString():'—'}</td><td class="n">${t.adopt!=null?t.adopt+'%':'—'}</td></tr>`}).join('')||'<tr><td colspan="8" class="muted">Nothing matches these filters.</td></tr>'}</tbody></table></div>${SAMPLE}`}
function hbarsL(rows,pal){if(!rows.length)return '<p class="small muted">No data.</p>';const tot=rows.reduce((a,r)=>a+r[1],0)||1,mx=Math.max(...rows.map(r=>r[1]))||1;
 return rows.map((r,i)=>`<div class="sbr" style="grid-template-columns:minmax(110px,190px) minmax(0,1fr) 72px"><span class="sbl">${esc(r[0])}</span><div class="sbt" style="background:transparent"><i style="flex:none;width:${Math.max(1,r[1]/mx*100)}%;background:${pal?pal[i%pal.length]:'var(--teal)'}" data-tip="<b>${esc(r[0])}</b>${r[1].toLocaleString()} · ${Math.round(r[1]/tot*100)}%"></i></div><span class="sbn small" style="font-weight:500">${r[1].toLocaleString()} · ${Math.round(r[1]/tot*100)}%</span></div>`).join('')}
function wVoc(sub){const n=$('#vc-nps');if(n)lineChart(n,{v:NPS.nps,labels:NPS.months,tgt:NPS.target,name:'NPS',color:'#11706f'});
 const c=$('#vc-csat');if(c)lineChart(c,{v:NPS.csat,labels:NPS.months,tgt:4.3,name:'CSAT',color:'#0b6bcb'});
 const e=$('#vc-esc');if(e)lineChart(e,{v:ESC_TREND,labels:ESCLAB,name:'Open escalations',color:'#c0262d'});wList()}
function wList(){$$('#view tr.clk').forEach(t=>{t.tabIndex=0;t.onkeydown=e=>{if(e.key==='Enter')openItem(t.dataset.kind,t.dataset.sec)}})}

// ================= LAUNCH READINESS =================
const RCELL={1:['✓','var(--okbg)','var(--ok)','Pass'],2:['◐','var(--warnbg)','var(--warn)','At risk'],0:['✕','var(--badbg)','var(--bad)','Not met'],3:['–','var(--soft)','var(--muted)','Not applicable']};
function readySt(r){if(r.launched)return 'done';const d=days(TODAY,r.date),x=byId(r.ini);if(d<=30)return r.c.includes(0)?'bad':r.c.includes(2)?'warn':'ok';return x.status==='bad'?'bad':x.status==='warn'?'warn':'ok'}
function readyLbl(r){if(r.launched)return 'Launched';const d=days(TODAY,r.date),x=byId(r.ini);if(d<=30)return r.c.includes(0)?'No-go risk':r.c.includes(2)?'Conditional go':'Go';return x.status==='bad'?'Blocked':x.status==='warn'?'At risk':'Preparing'}
function vReady(){const all=READY.filter(r=>iniOk(byId(r.ini))).sort((a,b)=>RANK[readySt(a)]-RANK[readySt(b)]||(a.date<b.date?-1:1)),soon=all.filter(r=>!r.launched&&days(TODAY,r.date)<=30);
 return `${head('readiness','Launch Readiness','Go / no-go readiness for every upcoming alpha, beta and GA gate · checked against nine launch criteria')}
 <div class="sec">${gfBar(all.length,READY.length,'launch gates')}</div>
 <div class="grid g6 sec"><div class="stat hero"><b>${soon.length}</b><span>Gates in the next 30 days</span></div>
  ${[['bad','No-go risk'],['warn','Conditional go'],['ok','Go']].map(([k,l])=>`<div class="stat"><b style="color:${ST[k][2]}">${soon.filter(r=>readySt(r)===k).length}</b>${badge(k,l)}<em class="muted">next 30 days</em></div>`).join('')}
  <div class="stat"><b>${all.filter(r=>!r.launched&&days(TODAY,r.date)>30).length}</b><span>Later gates</span><em class="muted">tracked against launch status</em></div>
  <div class="stat"><b style="color:var(--done)">${all.filter(r=>r.launched).length}</b>${badge('done','Launched')}</div></div>
 <div class="chips sec">${[1,2,0,3].map(k=>`<span class="chip"><span class="gx" style="width:20px;height:20px;background:${RCELL[k][1]};color:${RCELL[k][2]}">${RCELL[k][0]}</span>${RCELL[k][3]}</span>`).join('')}</div>
 <div class="tw" style="margin-top:10px"><table><thead><tr><th>Recommendation</th><th>Launch</th><th>Next gate</th>${READY_CRIT.map(c=>`<th style="white-space:normal;min-width:76px;text-align:center">${c}</th>`).join('')}</tr></thead><tbody>
 ${all.map(r=>{const x=byId(r.ini);return `<tr><td>${badge(readySt(r),readyLbl(r))}</td><td style="min-width:200px"><button class="linkb" data-ini="${x.id}"><b>${esc(x.name)}</b></button><br><span class="small muted">${x.id} · ${esc(PILLARS[x.pillar])}</span></td><td style="white-space:nowrap"><b>${r.gate}</b><br><span class="small muted">${md(r.date)}${r.launched?'':' · '+(days(TODAY,r.date)>=0?'in '+days(TODAY,r.date)+'d':'')}</span></td>${r.c.map((v,i)=>`<td style="text-align:center"><span class="gx" style="background:${RCELL[v][1]};color:${RCELL[v][2]}" title="${READY_CRIT[i]}: ${RCELL[v][3]}" data-tip="<b>${READY_CRIT[i]}</b>${RCELL[v][3]}">${RCELL[v][0]}<span class="sr">${RCELL[v][3]}</span></span></td>`).join('')}</tr>`}).join('')||'<tr><td colspan="12" class="muted">No launches match these filters.</td></tr>'}</tbody></table></div>
 <div class="grid g2 sec"><div class="card"><h2>Go / no-go rules</h2><ul class="ms" style="margin-top:8px">${[['bad','No-go risk','A criterion is not met within 30 days of the gate'],['warn','Conditional go','A criterion is at risk within 30 days; go needs a named owner and date for the gap'],['ok','Go','Every criterion passes or does not apply'],['ok','Preparing','Gate is more than 30 days out; status follows the launch itself']].map(r=>`<li>${badge(r[0],r[1])}<span class="small">${r[2]}</span></li>`).join('')}</ul></div>
 <div class="card soft"><h2>Who signs off</h2><p class="small" style="margin-top:8px">PM owns the recommendation; Eng lead signs the bug bar and rollback; CX signs support readiness; Product Marketing signs launch comms; Legal signs privacy. The TPM runs the go/no-go and logs the decision in the Decision Log.</p></div></div>${SAMPLE}`}

// ================= EXPERIMENTATION HUB =================
function expSt(x){if(x.status==='Concluded')return 'done';if(x.status==='Blocked')return 'bad';if(x.status==='Running'&&x.end<TODAY)return 'warn';if(x.status==='Running'&&days(TODAY,x.end)<=3&&x.sample<80)return 'warn';return 'ok'}
const expLbl=x=>x.status==='Running'&&x.end<TODAY?'Running · past planned end':x.status;
const RES={Win:['var(--okbg)','var(--ok)'],Loss:['var(--badbg)','var(--bad)'],Neutral:['var(--soft)','var(--muted)'],Inconclusive:['var(--soft)','var(--muted)']};
const resChip=r=>r?`<span class="sev" style="background:${RES[r][0]};color:${RES[r][1]};border-color:transparent">${r}</span>`:'<span class="muted">—</span>';
const EXP_STAGES=['Planning','In Dev','Running','Blocked','Concluded'];
function vExps(){const L=EXPS.filter(x=>gfOk(x.area,x.team)).sort((a,b)=>RANK[expSt(a)]-RANK[expSt(b)]||EXP_STAGES.indexOf(b.status)-EXP_STAGES.indexOf(a.status)||(a.end<b.end?-1:1));
 const con=L.filter(x=>x.status==='Concluded'),dec=con.filter(x=>x.result!=='Inconclusive'),wins=con.filter(x=>x.result==='Win');
 const byArea=PORD.map(p=>[PILLARS[p],con.filter(x=>x.area===p)]).filter(r=>r[1].length);
 return `${head('experiments','Experimentation Hub','Every A/B test with its hypothesis, primary and guardrail metric, result and impact · guardrail: no ship with a revenue-per-visitor drop over 1% (DEC-07)')}
 <div class="sec">${gfBar(L.length,EXPS.length,'experiments')}</div>
 <div class="grid g6 sec"><div class="stat hero"><b>${L.filter(x=>x.status==='Running').length}</b><span>Running</span><em class="muted">${L.filter(x=>expSt(x)==='warn').length} need attention</em></div>
  <div class="stat"><b>${L.filter(x=>x.status==='Planning'||x.status==='In Dev').length}</b><span>In the pipeline</span><em class="muted">planning or in dev</em></div>
  <div class="stat"><b style="color:${L.some(x=>x.status==='Blocked')?'var(--bad)':'var(--ink)'}">${L.filter(x=>x.status==='Blocked').length}</b><span>Blocked</span></div>
  <div class="stat"><b>${con.length}</b><span>Concluded this FY</span><em class="muted">${con.length-dec.length} inconclusive</em></div>
  <div class="stat"><b>${dec.length?Math.round(wins.length/dec.length*100):0}%</b><span>Win rate</span><em class="muted">${wins.length} wins of ${dec.length} decided</em></div>
  <div class="stat"><b>${con.length?Math.round(dec.length/con.length*100):0}%</b><span>Ended in a decision</span><em class="muted">ship, kill or iterate</em></div></div>
 <div class="grid g2 sec"><div class="card"><div class="ch"><h2>Pipeline by stage</h2><span class="r">${L.length} experiments</span></div>${EXP_STAGES.map(s=>stackRow(s,L.filter(x=>x.status===s),expSt)).join('')}${stackLegend()}</div>
  <div class="card"><div class="ch"><h2>Results by product area</h2><span class="r">Concluded this FY</span></div>${byArea.map(([l,a])=>{const n=k=>a.filter(x=>x.result===k).length;return `<div class="sbr"><span class="sbl">${esc(l)}</span><div class="sbt">${['Win','Loss','Neutral','Inconclusive'].filter(k=>n(k)).map(k=>`<i style="flex:${n(k)};background:${{Win:'#1b7a33',Loss:'#c0262d',Neutral:'#6b7585',Inconclusive:'#c9c2b6'}[k]}" data-tip="<b>${esc(l)}</b>${n(k)} ${k}"></i>`).join('')}</div><span class="sbn">${a.length}</span></div>`}).join('')||'<p class="muted">None concluded in view.</p>'}
  <div class="chips" style="margin-top:8px">${[['Win','#1b7a33'],['Loss','#c0262d'],['Neutral','#6b7585'],['Inconclusive','#c9c2b6']].map(([k,c])=>`<span class="chip"><span class="dot" style="background:${c}"></span>${k}</span>`).join('')}</div></div></div>
 <div class="tw sec"><table class="stack"><thead><tr><th>ID</th><th>Status</th><th>Result</th><th>Experiment</th><th>Product area</th><th>Team</th><th>Driver · analyst</th><th>Ends</th><th>Primary · guardrail metric</th><th>Progress</th><th>Impact</th></tr></thead><tbody>
 ${L.map(x=>`<tr class="clk" data-kind="exp" data-sec="${x.id}"><td class="mono">${x.id}</td><td>${badge(expSt(x),esc(expLbl(x)))}</td><td>${resChip(x.result)}</td><td style="min-width:220px"><b>${esc(x.name)}</b><br><span class="small muted">${esc(x.hyp)}</span></td><td class="small">${esc(PILLARS[x.area])}</td><td>${esc(x.team)}</td><td class="small">${esc(x.driver)}<br><span class="muted">${esc(x.analyst)}</span></td><td style="white-space:nowrap">${x.end?md(x.end):'—'}</td><td class="small">${esc(x.metric)}<br><span class="muted">${esc(x.guard)}</span></td><td>${x.status==='Running'?pbar(x.sample,expSt(x)):x.status==='Concluded'?'<span class="small muted">complete</span>':'<span class="muted">—</span>'}</td><td class="small" style="min-width:160px">${esc(x.impact)||'<span class="muted">—</span>'}</td></tr>`).join('')||'<tr><td colspan="11" class="muted">No experiments match these filters.</td></tr>'}</tbody></table></div>${SAMPLE}`}

// ================= detail drawers =================
function openItem(kind,id){({theme:openTheme,ce:openCE,exp:openExp})[kind]?.(id)}
function openTheme(id){const t=VOC_THEMES.find(x=>x.id===id);if(!t)return;const x=byId(t.ini),tot=SRC.reduce((a,[k])=>a+(t.src[k]||0),0)||1;
 openDrawer(`<div class="mono muted">${t.id} · customer ask</div><h2 style="margin:6px 40px 10px 0;font-size:20px">${esc(t.title)}</h2>${badge(themeSt(t),esc(themeLabel(t)))}
 <div class="lbl">Size of the ask</div><table><tbody>${[['Mentions (90 days)',t.vol.toLocaleString()+' · '+(t.trend>0?'up ':'down ')+Math.abs(t.trend)+'% vs prior 90 days'],['Accounts asking',t.accounts.toLocaleString()],['ARR of those accounts',money(t.arr)],['Product area',PILLARS[t.area]],['Owning team',t.team],['PM owner',t.owner]].map(r=>`<tr><td class="muted">${r[0]}</td><td>${esc(r[1])}</td></tr>`).join('')}</tbody></table>
 <div class="lbl">Where it comes from</div>${srcBar(t)}<div class="small" style="margin-top:6px">${SRC.map(([k,l])=>`${l} ${Math.round((t.src[k]||0)/tot*100)}%`).join(' · ')}</div>
 <div class="lbl">Latest</div><p>${esc(t.note)}</p>
 <div class="lbl">Answered by</div>${x?`<button class="chip" data-ini="${x.id}">${x.id}</button> ${esc(x.name)} ${pill(x.status)}<p class="small muted" style="margin-top:4px">${t.shipped?'Shipped '+mdy(t.shipped):'GA target '+mdy(x.end)}</p>`:`<p class="muted">${t.state==="Won't do"?'Declined; requesters told.':'No launch yet. Decision needed.'}</p>`}
 ${t.state==='Shipped'?`<div class="lbl">Closed loop</div><p>${t.notified.toLocaleString()} of ${t.accounts.toLocaleString()} requesters told · ${t.adopt}% now use it.</p>`:''}`)}
function openCE(id){const e=CUST_ESC.find(x=>x.id===id);if(!e)return;const t=VOC_THEMES.find(x=>x.id===e.theme);
 openDrawer(`<div class="mono muted">${e.id} · ${e.sev} · ${esc(e.bug)}</div><h2 style="margin:6px 40px 10px 0;font-size:20px">${esc(e.title)}</h2>${badge(ceSt(e),esc(ceLabel(e)))} ${sevChip(e.sev)}
 <div class="lbl">Customer</div><table><tbody>${[['Account',e.cust],['Segment',e.seg],['ARR',money(e.arr)],['Repeat escalation',e.repeat?'Yes · 2nd in 90 days':'No'],['CSM',e.csm]].map(r=>`<tr><td class="muted">${r[0]}</td><td>${esc(r[1])}</td></tr>`).join('')}</tbody></table>
 <div class="lbl">Ownership</div><table><tbody>${[['Product area',PILLARS[e.area]],['Owning team',e.team],['Engineering owner',e.owner],['Opened',mdy(e.opened)],['SLA due',mdy(e.due)],['Status',e.status+(e.resolved?' · '+mdy(e.resolved):'')]].map(r=>`<tr><td class="muted">${r[0]}</td><td>${esc(r[1])}</td></tr>`).join('')}</tbody></table>
 ${t?`<div class="lbl">Connected ask</div><button class="linkb" onclick="openTheme('${t.id}')">${t.id} · ${esc(t.title)}</button>`:''}`)}
function openExp(id){const x=EXPS.find(e=>e.id===id);if(!x)return;const i=byId(x.ini);
 openDrawer(`<div class="mono muted">${x.id} · ${esc(PILLARS[x.area])}</div><h2 style="margin:6px 40px 10px 0;font-size:20px">${esc(x.name)}</h2>${badge(expSt(x),esc(expLbl(x)))} ${resChip(x.result)}
 <div class="lbl">Hypothesis</div><p>${esc(x.hyp)}</p>
 <div class="lbl">Design</div><table><tbody>${[['Primary metric',x.metric],['Guardrail metric',x.guard],['Team',x.team],['Driver',x.driver],['Analyst',x.analyst],['Start',x.start?mdy(x.start):'Not started'],['Planned end',x.end?mdy(x.end):'—']].map(r=>`<tr><td class="muted">${r[0]}</td><td>${esc(r[1])}</td></tr>`).join('')}</tbody></table>
 ${x.status==='Running'?`<div class="lbl">Sample collected</div>${pbar(x.sample,expSt(x))}`:''}
 <div class="lbl">Impact</div><p>${esc(x.impact)||'—'}</p>${i?`<div class="lbl">Launch</div><button class="chip" data-ini="${i.id}">${i.id}</button> ${esc(i.name)}`:''}`)}


// ================= data health =================
function dataBanner(){let h='';const sd=staleDays(),lim=CFG.staleAfterDays||7;
 if(SESSION.mode==='sample')h+=`<div class="dbn info">${badge('done','Sample data')} You're viewing sample data for a fictional company (Northwind Cloud).</div>`;
 if(SESSION.mode!=='sample'&&sd>lim)h+=`<div class="dbn">${badge('warn','Stale data')} Figures are ${sd} days old (as of ${mdy(META.as_of)}). Update the Sheet and its Meta → as_of date, then refresh.</div>`;
 if(SESSION.issues.length)h+=`<div class="dbn">${badge('warn','Data health')} ${SESSION.issues.length} row issue${SESSION.issues.length===1?'':'s'} in the Sheet; affected rows are skipped. <button class="fbtn" id="dissues">View details</button></div>`;
 return h}
function openIssues(){const by={};SESSION.issues.forEach(i=>(by[i.tab]=by[i.tab]||[]).push(i));
 openDrawer(`<h2 style="margin:0 40px 6px 0">Data health</h2><p class="small muted">Rows the hub skipped or flagged when it last read the Sheet. Fix them in the Sheet, then click Refresh data.</p>${Object.entries(by).map(([t,a])=>`<div class="lbl">${esc(t)} · ${a.length}</div><ul class="ms">${a.map(i=>`<li><span class="mono muted" style="min-width:48px">row ${esc(i.row)}</span>${esc(i.msg)}</li>`).join('')}</ul>`).join('')}`)}

// ================= router =================
function route(keepScroll){OBS.forEach(o=>o.disconnect());OBS=[];hideTip();
 let v=(location.hash||'#overview').slice(1);if(!TITLES[v])v='overview';
 const el=$('#view'),y=scrollY,mk=v.startsWith('metrics')?(v.split('-')[1]||''):null;
 el.innerHTML=dataBanner()+(v==='overview'?vOverview():v==='planning'?vPlanning():v==='roadmap'?vRoadmap():v==='risk'?vRisk():v==='decisions'?vDecisions():mk!==null?vMetrics(mk):v.startsWith('voc')?vVoc(v.split('-')[1]||''):v==='experiments'?vExps():vReady());
 wireHead(v);wireGF();if(v.startsWith('voc'))wVoc(v.split('-')[1]||'');if(v==='experiments'||v==='readiness')wList();const di=$('#dissues');if(di)di.onclick=openIssues;
 ({overview:wOverview,planning:wPlanning,roadmap:wRoadmap,risk:wRisk,decisions:wDecisions}[v]||(()=>{}))();if(mk)wMetrics(mk);
 $$('#view [data-ini]').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();openIni(b.dataset.ini)}));
 $$('#view [data-sec]').forEach(b=>b.addEventListener('click',()=>openItem(b.dataset.kind,b.dataset.sec)));
 $$('#view [data-team]').forEach(b=>b.addEventListener('click',()=>{GF.team=b.dataset.team;store.set('gf',GF);route(true)}));
 $$('#view [data-risk]').forEach(b=>b.addEventListener('click',()=>{RK.sel=b.dataset.risk;openRisk(b.dataset.risk)}));
 $$('#view [data-go3]').forEach(b=>b.onclick=()=>go(b.dataset.go3));
 document.title=TITLES[v]+' · ProductIQ';buildNav();
 if(keepScroll)scrollTo(0,y);else scrollTo(0,0)}
addEventListener('hashchange',()=>{closeDrawer();if(!$('#app').hidden)route()});
showGate();
