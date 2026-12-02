/* 동선 수출 AI — 데모 앱 v2 (서버 없음 · localStorage 저장) */
"use strict";

/* ---------- 저장소 ---------- */
const KEY="dsx3";
let S=null;
function defaultState(){
 return {
  v:2, user:null,
  products: JSON.parse(JSON.stringify(SEED.products)),
  dict: JSON.parse(JSON.stringify(SEED.dict)),
  regsExtra: [],
  drafts: [
   { id:1, kind:"label", productId:4, ctr:"US", status:"check",
     fields: aiLabelDraft(SEED.products[3],"US"),
     history:[{st:"draft",at:Date.now()-3600e3*5},{st:"check",at:Date.now()-3600e3*2}] }
  ],
  log: [ {t:"AI 초안 완성 — 미국 라벨(쌀 튀김누룽지)", at:Date.now()-3600e3*5, kind:"ai", to:"draft/1", read:false} ],
  perf: { contracts: 815, goal: 950 },
  expertUsed: 5.5,
  seq: 2
 };
}
function load(){ try{ const raw=localStorage.getItem(KEY); S = raw? JSON.parse(raw): defaultState(); if(!S.v||S.v<2) S=defaultState(); }catch(e){ S=defaultState(); } }
function save(){ S.upAt=Date.now(); try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} schedPush(); }
function saveLocal(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }

/* ---------- 구글 시트 서버 동기화 (선택) ---------- */
const getSrv=()=>{ try{ return JSON.parse(localStorage.getItem("dsx_srv")||"null"); }catch(e){ return null; } };
function setSrv(o){ try{ if(o) localStorage.setItem("dsx_srv",JSON.stringify(o)); else localStorage.removeItem("dsx_srv"); }catch(e){} }
let pushTimer=null;
function schedPush(){ if(!getSrv()) return; clearTimeout(pushTimer); pushTimer=setTimeout(()=>srvPush(false), 1500); }
function syncBody(){ const c=Object.assign({},S); delete c.user; delete c.guideSeen; return c; }
async function srvPull(manual){
 const sv=getSrv(); if(!sv) return false;
 try{
  const r=await fetch(sv.url+"?token="+encodeURIComponent(sv.token),{redirect:"follow"});
  const j=await r.json();
  if(!j.ok) throw new Error(j.error||"server");
  if(j.empty){ if(manual) toast("서버가 아직 비어 있어요 — '지금 보내기'를 먼저 눌러요"); return true; }
  if((j.upAt||0)>(S.upAt||0)){
   const ns=JSON.parse(j.state);
   ns.user=S.user; ns.guideSeen=S.guideSeen;
   S=ns; saveLocal();
   if(manual) toast("서버에서 받아왔어요"); render();
  }
  else if(manual) toast("이미 최신이에요");
  return true;
 }catch(e){ if(manual) toast("받아오기 실패 — 주소·암호를 확인해 주세요", true); return false; }
}
async function srvPush(manual){
 const sv=getSrv(); if(!sv) return;
 try{
  const r=await fetch(sv.url,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},redirect:"follow",
   body:JSON.stringify({ token:sv.token, upAt:S.upAt||Date.now(), state:JSON.stringify(syncBody()) })});
  const j=await r.json();
  if(j.ok){ if(manual) toast("서버에 저장했어요"); }
  else if(j.error==="older"){ toast("다른 기기에서 더 새 내용을 저장했어요 — 설정에서 '지금 받아오기'를 눌러요", true); }
  else if(j.error==="token"){ toast("서버 암호가 달라요 — 설정에서 확인해 주세요", true); }
  else throw new Error(j.error);
 }catch(e){ if(manual) toast("서버 저장 실패 — 인터넷·주소를 확인해 주세요", true); }
}
load();

/* ---------- 유틸 ---------- */
const $=s=>document.querySelector(s);
function h(html){ const d=document.createElement("div"); d.innerHTML=html.trim(); return d.firstChild; }
function esc(s){ return String(s==null?"":s).replace(/[&<>"]/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])); }
function ago(ts){ const m=Math.round((Date.now()-ts)/60000); if(m<1)return "방금"; if(m<60)return m+"분 전"; const hh=Math.round(m/60); if(hh<24)return hh+"시간 전"; return Math.round(hh/24)+"일 전"; }
function toast(msg, err){ const t=$("#toast"); t.textContent=msg; t.className= err? "show err":"show"; setTimeout(()=>t.className="",2600); }
function modal(html){ const bg=$("#modal-bg"); bg.innerHTML=""; bg.appendChild(h('<div class="modal">'+html+'</div>')); bg.classList.add("show"); bg.onclick=e=>{ if(e.target===bg) closeModal(); }; }
function closeModal(){ $("#modal-bg").classList.remove("show"); $("#modal-bg").innerHTML=""; }
function notify(t,kind,to){ S.log.unshift({t,at:Date.now(),kind:kind||"info",to:to||"",read:false}); save(); }
function allRegs(){ return SEED.regs.concat(S.regsExtra); }
function regById(id){ return allRegs().find(r=>r.id===id); }
function product(id){ return S.products.find(p=>p.id===id); }
function draft(id){ return S.drafts.find(d=>d.id===Number(id)); }
function statusTo(d, st){ d.status=st; d.history.push({st,at:Date.now()}); save(); }
const ST_LABEL={draft:["초안","st-draft"],check:["근거확인 중","st-check"],review:["검수 대기","st-review"],ok:["승인","st-ok"],rej:["반려","st-rej"],sent:["발송됨","st-sent"]};
function pillOf(st){ const x=ST_LABEL[st]; return '<span class="pill '+x[1]+'">'+x[0]+'</span>'; }
function draftName(d){ const p=product(d.productId);
 if(d.kind==="label") return (d.ctr==="US"?"미국":"베트남")+" 라벨 — "+(p?p.name:"");
 if(d.kind==="detail") return "영문 상세페이지 — "+(p?p.name:"");
 if(d.kind==="intro") return "제품소개 1장 — "+(p?p.name:"");
 if(d.kind==="proposal") return "바이어 제안서("+(d.buyer||"유통")+") — "+(p?p.name:"");
 if(d.kind==="email") return "이메일("+(d.situ||"첫 인사")+") — "+(p?p.name:"");
 return "바이어 답장 — "+(d.from||"문의"); }
function draftThumb(d){ return d.kind==="label"?"assets/hero-snack.png": d.kind==="detail"?"assets/ic-doc.png": d.kind==="intro"?"assets/ic-book.png": d.kind==="proposal"?"assets/ic-box.png":"assets/ic-plane.png"; }

/* ---------- 진짜 AI 연결 (선택, 키는 이 브라우저에만 저장 · 백업에 안 들어감) ---------- */
const getKey=()=>{ try{ return localStorage.getItem("dsx_key")||""; }catch(e){ return ""; } };
function setKey(k){ try{ if(k) localStorage.setItem("dsx_key",k); else localStorage.removeItem("dsx_key"); }catch(e){} }
function scrub(t){ const blocked=[]; SEED.forbidden.forEach(w=>{ const re=new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"gi"); if(re.test(t)){ blocked.push(w); t=t.replace(re,""); } }); return { t:t.replace(/ {2,}/g," "), blocked }; }
async function genText(simText, usr){
 const key=getKey();
 if(key){
  try{
   const r=await fetch("https://api.anthropic.com/v1/messages",{ method:"POST",
    headers:{ "content-type":"application/json", "x-api-key":key, "anthropic-version":"2023-06-01", "anthropic-dangerous-direct-browser-access":"true" },
    body:JSON.stringify({ model:"claude-haiku-5-5", max_tokens:800, system:AI_SYSTEM, messages:[{role:"user",content:usr}] }) });
   const j=await r.json();
   if(j && j.content && j.content[0] && j.content[0].text){ const s=scrub(j.content[0].text.trim()); return { text:s.t, real:true, blocked:s.blocked }; }
  }catch(e){}
  toast("AI 연결이 안 돼 시뮬레이션으로 만들었어요", true);
 }
 return { text:simText, real:false, blocked:[] };
}
function aiPill(){ return getKey() ? '<span class="pill ai-tag">진짜 AI 연결됨</span>' : '<span class="pill ctr">시뮬레이션</span>'; }
function genModal(title,sub){ modal('<h3>'+(getKey()?"Claude가 쓰고 있어요":title)+'</h3><p class="m-body">'+(getKey()?"진짜 AI 생성 — 몇 초 걸려요":sub)+'</p><div class="progressbar"><i></i></div>'); }
function unreadCnt(){ return S.log.filter(l=>!l.read).length; }

/* ---------- 아이콘(선) ---------- */
const I={
 home:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M3.5 10.5 12 3.5l8.5 7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.5 10v10.5h13V10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 box:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M3.5 7.5 12 3.5l8.5 4-8.5 4-8.5-4z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M3.5 7.5V17l8.5 4 8.5-4V7.5" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 11.5V21" stroke="currentColor" stroke-width="1.8"/></svg>',
 book:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M4.5 19.5V5.5a2 2 0 0 1 2-2h13v15h-13a2 2 0 0 0-2 1.5z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8.5 7.5h7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
 doc:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><rect x="5.5" y="3.5" width="13" height="17" rx="2" stroke="currentColor" stroke-width="1.8"/><path d="M9 8.5h6M9 12.5h6M9 16.5h3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
 check:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="1.8"/><path d="m8.5 12.5 2.5 2.5 4.5-5.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 gear:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="1.8"/><path d="M12 3v2.6M12 18.4V21M3 12h2.6M18.4 12H21M5.6 5.6l1.9 1.9M16.5 16.5l1.9 1.9M18.4 5.6l-1.9 1.9M7.5 16.5l-1.9 1.9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
 bell:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 2.5H4.5L6 16z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 21a2 2 0 0 0 4 0" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
 users:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><circle cx="9" cy="8.5" r="3" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 19.5c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="16.5" cy="9.5" r="2.3" stroke="currentColor" stroke-width="1.8"/><path d="M16.5 14.5c2.2 0 3.7 1.2 4.2 3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
 flag:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M5.5 21V4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M5.5 4.5c2-1.2 4-1.2 6 0s4 1.2 6.5 0V13c-2.5 1.2-4.5 1.2-6.5 0s-4-1.2-6 0" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>'
};

/* ---------- 성과 계산 (상태 전환 시각 — S-17) ---------- */
function perfCalc(){
 let doneCnt=0, minutes=0, labelMins=[], rej=0, total=0;
 S.drafts.forEach(d=>{
  total++;
  if(d.history.some(x=>x.st==="rej")) rej++;
  const first=d.history[0], last=d.history[d.history.length-1];
  if(d.status==="ok"||d.status==="sent"){ doneCnt++; const m=Math.max(5, Math.round((last.at-first.at)/60000)); minutes+=m; if(d.kind==="label") labelMins.push(m); }
 });
 const labelAvg = labelMins.length? Math.round(labelMins.reduce((a,b)=>a+b,0)/labelMins.length) : 0;
 const rejRate = total? Math.round(rej/total*100) : 0;
 return { doneCnt, minutes, labelAvg, rejRate, inProg: S.drafts.filter(d=>d.status!=="sent").length };
}

/* ---------- 라우터 ---------- */
window.addEventListener("hashchange", render);
function go(r){ if(route()===r){ render(); } else location.hash=r; }
function route(){ return (location.hash||"").replace(/^#\/?/,"")||"home"; }

function render(){
 const app=$("#app");
 if(!S.user){ app.innerHTML=""; app.appendChild(viewLogin()); return; }
 const role=S.user.role;
 let r=route();
 if(role==="expert" && !["review","alerts"].includes(r.split("/")[0])) r="review";
 if(role==="mentor" && !["stats","alerts"].includes(r.split("/")[0])) r="stats";
 app.innerHTML="";
 const wrap=h('<div style="display:flex;width:100%"></div>');
 if(role==="ceo"||role==="staff") wrap.appendChild(sidebar(r));
 const main=h('<div class="main"></div>');
 wrap.appendChild(main);
 app.appendChild(wrap);
 main.appendChild(mobHead());
 if(role==="expert"||role==="mentor"){
  const bar=h('<div style="display:flex;justify-content:flex-end;margin-bottom:8px"><button class="btn ghost" id="x-lo">로그아웃</button></div>');
  bar.querySelector("#x-lo").onclick=()=>{ S.user=null; save(); render(); };
  main.appendChild(bar);
 }
 const seg=r.split("/");
 const views={ home:viewHome, products:viewProducts, kb:viewKB, create:viewCreate, review:viewReview, stats:viewStats, dict:viewDict, alerts:viewAlerts, docs:viewDocs, buyers:viewBuyers, steps:viewSteps, setup:viewSetup, draft:()=>viewDraft(seg[1]), send:()=>viewSend(seg[1]), preview:()=>viewPreview(seg[1]), rvw:()=>viewReviewDetail(seg[1]) };
 const v=(views[seg[0]]||viewHome)();
 v.classList.add("fade-in");
 main.appendChild(v);
 if(role==="ceo"||role==="staff") app.appendChild(tabbar(seg[0]));
 window.scrollTo(0,0);
 if((role==="ceo"||role==="staff") && !S.guideSeen){ showGuide(); }
}
function showGuide(){
 S.guideSeen=true; save();
 modal('<h3>처음이시죠? 3단계면 끝나요</h3><p class="m-body">이 도구는 수출 서류를 근거와 함께 만들어요</p>'+
  [["ic-box","1. 제품 규격서","성분·중량을 사전에서 골라 한 번만 입력"],["ic-doc","2. AI 초안","라벨·상세페이지·답장을 근거(규정 원문)와 함께"],["ic-check","3. 확인 → 발송","원문 대조와 전문가 검수를 거친 것만 나가요"]].map(g=>'<div class="list-row"><img class="thumb" style="width:44px;height:44px;border-radius:12px" src="assets/'+g[0]+'.png"><div class="t"><b>'+g[1]+'</b><span>'+g[2]+'</span></div></div>').join("")+
  '<div class="m-btns"><button class="btn vivid" onclick="closeModal()">시작하기</button></div>');
}

/* ---------- 공통 틀 ---------- */
function sidebar(r){
 const items=[["home","홈",I.home],["products","제품 정보",I.box],["kb","지식베이스",I.book],["create","자료 만들기",I.doc],["review","검수·성과",I.check]];
 const sb=h('<aside class="sidebar"><div class="sb-logo"><h1>동선 수출 AI</h1><p>㈜동선식품 · 수출 현지화</p></div><nav class="sb-menu"></nav><div class="sb-spacer"></div><nav class="sb-menu bottom"></nav><div class="sb-user"><div class="avatar">'+esc(S.user.name[0])+'</div><div><b>'+esc(S.user.name)+'</b><span>'+esc(S.user.label)+'</span></div></div></aside>');
 const nav=sb.querySelector(".sb-menu");
 items.forEach(it=>{
  const b=h('<button class="sb-item'+(r.indexOf(it[0])===0?" active":"")+'">'+it[2]+'<span>'+it[1]+'</span></button>');
  b.onclick=()=>go(it[0]); nav.appendChild(b);
 });
 const bottom=sb.querySelector(".bottom");
 const by=h('<button class="sb-item'+(r==="buyers"?" active":"")+'">'+I.users+'<span>바이어</span></button>');
 by.onclick=()=>go("buyers"); bottom.appendChild(by);
 const st=h('<button class="sb-item'+(r==="steps"?" active":"")+'">'+I.flag+'<span>수출 절차</span></button>');
 st.onclick=()=>go("steps"); bottom.appendChild(st);
 const g=h('<button class="sb-item'+(r==="dict"?" active":"")+'">'+I.gear+'<span>사전·설정</span></button>');
 g.onclick=()=>go("dict"); bottom.appendChild(g);
 const un=unreadCnt();
 const al=h('<button class="sb-item'+(r==="alerts"?" active":"")+'">'+I.bell+'<span>알림'+(un?' <i class="badge">'+un+'</i>':"")+'</span></button>');
 al.onclick=()=>go("alerts"); bottom.appendChild(al);
 const lo=h('<button class="sb-item"><span style="opacity:.8">로그아웃</span></button>');
 lo.onclick=()=>{ S.user=null; save(); go("home"); render(); };
 bottom.appendChild(lo);
 return sb;
}
function mobHead(){
 const role=S.user.role;
 const un=unreadCnt();
 const el=h('<div class="mob-head"><div><b>'+esc(S.user.name)+(role==="expert"?" 전문가":role==="mentor"?" 멘토":" 대표님")+' 👋</b><span>동선 수출 AI</span></div><div class="sp"></div><button class="bell" style="position:relative">'+I.bell+(un?'<i class="badge abs">'+un+'</i>':"")+'</button></div>');
 el.querySelector(".bell").onclick=()=>go("alerts");
 return el;
}
function tabbar(r){
 const tb=h('<nav class="tabbar"></nav>');
 [["home","홈",I.home],["docs","자료",I.doc],["alerts","알림",I.bell],["stats","성과",I.check]].forEach(it=>{
  const b=h('<button class="'+(r===it[0]?"on":"")+'">'+it[2]+'<span>'+it[1]+'</span></button>');
  b.onclick=()=>go(it[0]); tb.appendChild(b);
 });
 return tb;
}

/* ---------- 로그인 ---------- */
function viewLogin(){
 const v=h('<div class="login-wrap">\
  <div class="login-left"><div class="ov"></div><div class="inner"><div class="mark">동선</div><h2>수출 서류,<br>근거와 함께.</h2><p>라벨·상세페이지·바이어 답장의 초안을 AI가 규정 원문과 함께 만들어요. 확정은 언제나 사람이 합니다.</p><div class="chips"><span>미국·베트남 2개국</span><span>규정 16건 시드</span><span>월 28→14시간</span></div></div></div>\
  <div class="login-right"><div class="login-box">\
   <h2>로그인</h2><p>계정은 대표님이 만들어 드려요</p>\
   <div class="field"><label>아이디</label><input id="lg-id" placeholder="ceo / lee / expert / mentor"></div>\
   <div class="field" id="f-pw"><label>비밀번호</label><input id="lg-pw" type="password" placeholder="1234"><div class="err"></div></div>\
   <button class="btn vivid block" id="lg-btn">로그인</button>\
   <p class="hint" style="margin-top:10px">비밀번호를 잊으셨나요? 대표에게 문의해 주세요</p>\
   <div class="roles"><b>계정에 따라 처음 화면이 달라요</b>대표(ceo)·이사(lee) → 홈 · 전문가(expert) → 검수함 · 멘토(mentor) → 성과 보기 · 비밀번호는 모두 1234 (데모)</div>\
  </div></div></div>');
 let fails=0;
 const tryLogin=()=>{
  const id=v.querySelector("#lg-id").value.trim(), pw=v.querySelector("#lg-pw").value;
  const acc=SEED.accounts.find(a=>a.id===id && a.pw===pw);
  const f=v.querySelector("#f-pw");
  if(!acc){ fails++; f.classList.add("invalid");
   f.querySelector(".err").textContent= fails>=5 ? "잠시 잠겼어요 — 15분 뒤에 다시 시도할 수 있어요. 대표님께 알림을 보냈어요" : "비밀번호가 달라요. 다시 한번 확인해 주세요 ("+fails+"/5회)";
   return; }
  S.user=acc; save();
  go(acc.role==="expert"?"review": acc.role==="mentor"?"stats":"home");
  render();
 };
 v.querySelector("#lg-btn").onclick=tryLogin;
 v.querySelector("#lg-pw").addEventListener("keydown",e=>{ if(e.key==="Enter") tryLogin(); });
 return v;
}

/* ---------- 홈 ---------- */
function nextTask(){
 return S.drafts.find(x=>x.recheck) || S.drafts.find(x=>x.status==="check") || S.drafts.find(x=>x.status==="ok") || S.drafts.find(x=>x.status==="rej") || S.drafts.find(x=>x.status==="draft");
}
function openDraft(d){ go(d.status==="ok"? (d.kind==="label"?"preview/"+d.id:"send/"+d.id) : d.status==="sent"? "send/"+d.id : "draft/"+d.id); }
function viewHome(){
 const v=h('<div></div>');
 const today=new Date();
 v.appendChild(h('<div class="topbar"><div><h2 class="page">안녕하세요, '+esc(S.user.name)+' 님 👋</h2><p class="page-sub">'+(today.getMonth()+1)+'월 '+today.getDate()+'일 · 수출 자료 '+perfCalc().inProg+'건이 움직이고 있어요</p></div><div class="sp"></div></div>'));
 const d=nextTask();
 const todoCnt=S.drafts.filter(x=> x.recheck || ["check","ok","rej","draft"].includes(x.status)).length;
 if(d){
  const msg = d.recheck ? "규격서·규정이 바뀌어 다시 확인이 필요해요" : d.status==="check" ? "원문 대조를 기다리고 있어요" : d.status==="ok" ? "승인됐어요 — "+(d.kind==="label"?"미리보기 확인 후 발송만 남았어요":"발송만 남았어요") : d.status==="rej" ? "반려됐어요 — 사유를 보고 다시 만들어요" : "AI 초안을 확인해 주세요";
  const hero=h('<div class="hero"><div class="bg"></div><div class="ov"></div><div class="inner"><span class="chip">오늘 할 일 · '+todoCnt+'건</span><h3>'+esc(draftName(d))+'이<br>'+msg+'</h3><p class="meta">'+pillOf(d.status)+' · '+ago(d.history[d.history.length-1].at)+'</p><div class="btns"><button class="btn ghostw" onclick="toast(\'다음에 다시 보여 드릴게요\')">나중에 볼게요</button><button class="btn vivid" id="hero-go">지금 확인하기</button></div></div></div>');
  hero.querySelector("#hero-go").onclick=()=>openDraft(d);
  v.appendChild(hero);
 } else {
  const hero=h('<div class="hero empty"><div class="bg"></div><div class="ov"></div><div class="inner"><h3>'+(S.drafts.length===0?"반가워요! 첫 제품부터 시작해요":"진행 중인 자료가 없어요")+'</h3><p class="meta">제품을 고르면 AI가 라벨 초안부터 만들어 드려요 — 10분이면 충분해요</p><div class="btns"><button class="btn vivid" onclick="go(\'create\')">라벨 초안 만들기</button></div></div></div>');
  v.appendChild(hero);
  if(S.drafts.length===0){
   const steps=h('<div class="tiles" style="grid-template-columns:repeat(3,1fr)"></div>');
   [["ic-box","1. 제품 규격서 입력","품목명·성분·중량 — 사전에서 고르기만"],["ic-doc","2. AI 라벨 초안","규정 근거와 함께 10초 만에"],["ic-check","3. 확인 → 전문가 검수","원문 대조 후 승인되면 발송"]].forEach(g=>{
    steps.appendChild(h('<div class="tile" style="cursor:default;align-items:flex-start;text-align:left"><img class="chip3d" src="assets/'+g[0]+'.png"><b style="font-size:14px">'+g[1]+'</b><span class="hint" style="font-weight:400">'+g[2]+'</span></div>'));
   });
   v.appendChild(steps);
  }
 }
 const tiles=h('<div class="tiles"></div>');
 [["products","제품 정보","ic-box"],["kb","지식베이스","ic-book"],["create","자료 만들기","ic-doc"],["review","검수·성과","ic-check"]].forEach(t=>{
  const el=h('<div class="tile"><img class="chip3d" src="assets/'+t[2]+'.png"><span>'+t[1]+'</span></div>');
  el.onclick=()=>go(t[0]); tiles.appendChild(el);
 });
 v.appendChild(tiles);
 // 시작 준비 진행 카드 (다 채우면 사라져요)
 const su=setupStat();
 if(su.done<5){
  const sc=h('<div class="card" style="margin-bottom:18px;cursor:pointer;display:flex;align-items:center;gap:14px"><div style="flex-shrink:0;width:46px;height:46px;border-radius:14px;background:var(--bg);display:flex;align-items:center;justify-content:center;font-weight:700;color:var(--brand)">'+su.done+'/5</div><div class="grow"><b style="font-size:14px">실사용 시작 준비 — '+(5-su.done)+'가지 남았어요</b><p class="hint" style="margin:2px 0 0">'+esc(su.items.filter(i=>!i.ok).map(i=>i.t).slice(0,2).join(" · "))+(su.done<3?" 등":"")+'</p></div><span class="pill ai-tag" style="flex-shrink:0">이어서 하기</span></div>');
  sc.onclick=()=>go("setup");
  v.appendChild(sc);
 }
 // 서류 유효기한 경고 (60일 이내)
 const expg=certsExpiring();
 if(expg.length){
  const ec=h('<div class="notice warn" style="margin-bottom:18px;cursor:pointer">📄 <b>'+esc(expg[0].name)+'</b> 유효기한이 '+(certDday(expg[0].exp)<0?"지났어요":certDday(expg[0].exp)+"일 남았어요")+(expg.length>1?' 외 '+(expg.length-1)+'건':"")+' — 갱신을 준비해요 (수출 절차 → 서류 보관함)</div>');
  ec.onclick=()=>go("steps");
  v.appendChild(ec);
 }
 // 회신 대기 7일 넘은 발송
 const stale=S.drafts.filter(d=>d.status==="sent" && !d.replied && (Date.now()-d.history[d.history.length-1].at)>7*86400000);
 if(stale.length){
  const sn=h('<div class="notice info" style="margin-bottom:18px;cursor:pointer">✉️ <b>회신 대기 '+stale.length+'건</b> — 보낸 지 7일이 지났어요. 후속 이메일을 보내 볼까요? (자료 만들기 → 바이어 이메일 → 후속)</div>');
  sn.onclick=()=>go("send/"+stale[0].id);
  v.appendChild(sn);
 }
 const pf=perfCalc();
 v.appendChild(h('<div class="promo"><div class="inner"><b>이번 달 현지화 시간 <em>절반으로 ↓</em></b><p>도입 전 28시간 → 목표 14시간 · 아낀 시간은 바이어 발굴에 (수치 예시)</p></div></div>'));
 v.appendChild(h('<div class="stats"><div class="cell"><b>'+pf.minutes+'분</b><span>자동 실측 누적</span></div><div class="div"></div><div class="cell"><b>'+pf.inProg+'건</b><span>진행 자료</span></div><div class="div"></div><div class="cell"><b>'+S.perf.contracts+'만원</b><span>분기 계약(예시)</span></div><div class="div"></div><div class="cell"><b>2개국</b><span>미국·베트남</span></div></div>'));
 const list=h('<div class="card"><div class="sec-title" style="display:flex;align-items:center"><span class="grow">진행 중 자료</span><button class="btn-link" onclick="go(\'docs\')">전체 보기 →</button></div></div>');
 if(S.drafts.length===0) list.appendChild(h('<p class="hint">아직 없어요 — 자료 만들기에서 시작해요</p>'));
 S.drafts.slice().reverse().slice(0,4).forEach(d2=>{
  const r=h('<div class="list-row click"><img class="thumb" src="'+draftThumb(d2)+'"><div class="t"><b>'+esc(draftName(d2))+(d2.recheck?' <span class="pill warn-tag">다시 확인 필요</span>':"")+'</b><span>'+(d2.ctr==="US"?"미국":d2.ctr==="VN"?"베트남":"")+' · '+ago(d2.history[d2.history.length-1].at)+'</span></div>'+pillOf(d2.status)+'</div>');
  r.onclick=()=>openDraft(d2);
  list.appendChild(r);
 });
 v.appendChild(list);
 return v;
}

/* ---------- 상태 타임라인 ---------- */
function timeline(d){
 const flow = d.kind==="label" ? ["draft","check","review","ok","sent"] : ["draft","ok","sent"];
 const names={draft:"초안",check:"근거확인",review:"검수",ok:"승인",sent:"발송"};
 const idx=flow.indexOf(d.status==="rej"?"review":d.status);
 const el=h('<div class="tl"></div>');
 flow.forEach((st,i)=>{
  const onCls = i<idx? "done" : i===idx? (d.status==="rej"?"rej":"on") : "";
  el.appendChild(h('<div class="tl-s '+onCls+'"><i></i><span>'+names[st]+(st==="review"&&d.status==="rej"?" (반려)":"")+'</span></div>'));
  if(i<flow.length-1) el.appendChild(h('<div class="tl-l'+(i<idx?" done":"")+'"></div>'));
 });
 return el;
}

/* ---------- 자료 전체 목록 ---------- */
function viewDocs(){
 const v=h('<div></div>');
 v.appendChild(h('<div class="topbar"><div><h2 class="page">자료</h2><p class="page-sub">만든 자료 '+S.drafts.length+'건 — 눌러서 이어서 진행해요</p></div><div class="sp"></div><button class="btn primary" onclick="go(\'create\')">+ 새로 만들기</button></div>'));
 const tabs=h('<div class="tabs"></div>');
 const list=h('<div class="card"></div>');
 let cur="all";
 const paint=()=>{
  tabs.innerHTML=""; list.innerHTML="";
  const groups=[["all","전체 "+S.drafts.length],["prog","진행 중 "+S.drafts.filter(d=>d.status!=="sent").length],["sent","발송됨 "+S.drafts.filter(d=>d.status==="sent").length],["label","라벨"],["detail","상세페이지"],["intro","소개"],["proposal","제안서"],["email","이메일"],["reply","답장"]];
  groups.forEach(g=>{
   const b=h('<button class="tab'+(cur===g[0]?" on":"")+'">'+g[1]+'</button>');
   b.onclick=()=>{cur=g[0];paint();};
   tabs.appendChild(b);
  });
  const items=S.drafts.filter(d=> cur==="all" || (cur==="prog"&&d.status!=="sent") || (cur==="sent"&&d.status==="sent") || d.kind===cur).slice().reverse();
  if(items.length===0) list.appendChild(h('<div style="text-align:center;padding:26px 0"><img src="assets/ic-doc.png" style="width:64px;height:64px;border-radius:18px;margin:0 auto 10px"><b style="display:block">여기엔 아직 없어요</b><span class="hint">자료 만들기에서 시작해요</span></div>'));
  items.forEach(d2=>{
   const r=h('<div class="list-row click"><img class="thumb" src="'+draftThumb(d2)+'"><div class="t"><b>'+esc(draftName(d2))+(d2.recheck?' <span class="pill warn-tag">다시 확인 필요</span>':"")+'</b><span>'+ago(d2.history[d2.history.length-1].at)+'</span></div>'+pillOf(d2.status)+'</div>');
   r.onclick=()=>openDraft(d2);
   list.appendChild(r);
  });
 };
 paint();
 v.appendChild(tabs); v.appendChild(list);
 return v;
}

/* ---------- 제품 정보 ---------- */
function viewProducts(){
 const v=h('<div></div>');
 v.appendChild(h('<div class="topbar"><div><h2 class="page">제품 정보</h2><p class="page-sub">규격서 '+S.products.length+'건 · 초안의 유일한 재료 — AI는 여기 적힌 값만 써요</p></div><div class="sp"></div><button class="btn primary" id="p-new">+ 새 제품 추가</button></div>'));
 const srch=h('<div class="card" style="margin-bottom:14px;display:flex;align-items:center;gap:10px;padding:12px 16px"><span style="color:var(--text-dim)">🔍</span><input id="p-q" placeholder="제품명·SKU로 찾기" style="flex:1;border:0;background:transparent;font-size:13px;outline:none"></div>');
 v.appendChild(srch);
 const tabs=h('<div class="tabs"></div>');
 v.appendChild(tabs);
 const list=h('<div></div>');
 v.appendChild(list);
 let cur="전체", qs="";
 const types=["전체",...new Set(S.products.map(p=>p.type))];
 const paint=()=>{
  tabs.innerHTML=""; list.innerHTML="";
  types.forEach(t=>{
   const n= t==="전체"? S.products.length : S.products.filter(p=>p.type===t).length;
   const b=h('<button class="tab'+(cur===t?" on":"")+'">'+esc(t)+' '+n+'</button>');
   b.onclick=()=>{cur=t;paint();};
   tabs.appendChild(b);
  });
  const hits=S.products.filter(p=>(cur==="전체"||p.type===cur)&&(!qs||(p.name+" "+p.en+" "+(p.sku||"")).toLowerCase().includes(qs)));
  if(hits.length===0) list.appendChild(h('<div class="card"><p class="hint">맞는 제품이 없어요</p></div>'));
  hits.forEach(p=>{
   const dr=S.drafts.filter(d=>d.productId===p.id).length;
   const c=h('<div class="card" style="margin-bottom:12px;display:flex;gap:14px;align-items:center;cursor:pointer"><img class="thumb" style="width:56px;height:56px;border-radius:14px;object-fit:cover" src="assets/hero-snack.png"><div class="grow"><b style="font-size:15px">'+esc(p.name)+'</b><div class="hint">'+esc(p.sku||"")+' · HS '+esc(p.hs||"-")+' · '+esc(p.type)+' · '+p.weight+'g · FOB $'+(p.fob||"-")+' · 알레르겐 '+(p.allergens.length?esc(p.allergens.join("·")):"없음")+(dr?' · 자료 '+dr+'건':"")+'</div></div><span class="pill st-ok">영문 규격 완료</span></div>');
   c.onclick=()=>openProductForm(p);
   list.appendChild(c);
  });
 };
 srch.querySelector("#p-q").addEventListener("input",e=>{ qs=e.target.value.trim().toLowerCase(); paint(); });
 paint();
 v.querySelector("#p-new").onclick=()=>openProductForm(null);
 return v;
}
function openProductForm(p){
 const dictOpts=S.dict.map(d=>'<option value="'+esc(d.ko)+'">'+esc(d.ko)+' → '+esc(d.en)+'</option>').join("");
 modal('<h3>'+(p?'제품 규격서 — '+esc(p.name):'새 제품 규격서')+'</h3><p class="m-body">성분·알레르겐은 사전에서만 골라요(직접 입력 금지 — S-05 원칙)</p>'+
  '<div class="field"><label>품목명(한글)</label><input id="pf-ko" value="'+(p?esc(p.name):"")+'"></div>'+
  '<div class="field" id="pf-en-f"><label>품목명(영문)</label><input id="pf-en" value="'+(p?esc(p.en):"")+'"><div class="err"></div></div>'+
  '<div class="field" id="pf-ing-f"><label>성분(사전에서 선택, 배합비 합계 100)</label><div id="pf-ings"></div><div style="display:flex;gap:8px;margin-top:6px"><select id="pf-sel" style="flex:1;background:var(--bg);border:0;border-radius:10px;padding:10px">'+dictOpts+'</select><input id="pf-pct" type="number" placeholder="%" style="width:80px;background:var(--bg);border:0;border-radius:10px;padding:10px"><button class="btn sub" id="pf-add">추가</button></div><div class="err"></div></div>'+
  '<div class="hint" id="pf-alg" style="margin-bottom:12px"></div>'+
  '<div class="sec-title" style="font-size:13px;margin:4px 0 8px;color:var(--text-sub)">포장 · 물류 (수출 실무)</div>'+
  '<div style="display:grid;grid-template-columns:1fr 1fr;gap:0 10px">'+
  '<div class="field"><label>중량(g)</label><input id="pf-w" type="number" value="'+(p?p.weight:60)+'"></div>'+
  '<div class="field"><label>유통기한(개월)</label><input id="pf-life" type="number" value="'+(p?p.life:12)+'"></div>'+
  '<div class="field"><label>품목코드(SKU)</label><input id="pf-sku" value="'+(p?esc(p.sku||""):"DS-0"+(S.products.length+1>9?"":"0")+(S.products.length+1))+'"></div>'+
  '<div class="field"><label>HS코드 (관세사 확인 필요)</label><input id="pf-hs" value="'+(p?esc(p.hs||""):"1904.10")+'"></div>'+
  '<div class="field"><label>포장 형태</label><input id="pf-pack" value="'+(p?esc(p.pack||""):"봉지 60g")+'"></div>'+
  '<div class="field"><label>카톤 입수(개)</label><input id="pf-pc" type="number" value="'+(p?(p.perCarton||20):20)+'"></div>'+
  '<div class="field"><label>FOB 단가(USD)</label><input id="pf-fob" type="number" step="0.05" value="'+(p?(p.fob||""):"")+'"></div>'+
  '<div class="field"><label>보관</label><select id="pf-keep"><option value="Keep in a cool, dry place"'+(p&&p.keep&&p.keep.indexOf("frozen")>-1?"":" selected")+'>실온</option><option value="Keep refrigerated at 0-10°C">냉장</option><option value="Keep frozen at -18°C or below"'+(p&&p.keep&&p.keep.indexOf("frozen")>-1?" selected":"")+'>냉동</option></select></div>'+
  '</div>'+
  '<div class="sec-title" style="font-size:13px;margin:4px 0 8px;color:var(--text-sub)">영양성분 (라벨 Nutrition Facts에 그대로 들어가요)</div>'+
  '<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:0 8px">'+
  '<div class="field"><label>칼로리</label><input id="nf-cal" type="number" value="'+(p&&p.nf?p.nf.cal:280)+'"></div>'+
  '<div class="field"><label>지방 g</label><input id="nf-fat" type="number" value="'+(p&&p.nf?parseInt(p.nf.rows[0][0].replace(/\D+/g,""))||10:10)+'"></div>'+
  '<div class="field"><label>나트륨 mg</label><input id="nf-na" type="number" value="'+(p&&p.nf?parseInt(p.nf.rows[1][0].replace(/\D+/g,""))||180:180)+'"></div>'+
  '<div class="field"><label>탄수 g</label><input id="nf-cb" type="number" value="'+(p&&p.nf?parseInt(p.nf.rows[2][0].replace(/\D+/g,""))||40:40)+'"></div>'+
  '<div class="field"><label>단백 g</label><input id="nf-pr" type="number" value="'+(p&&p.nf?parseInt(p.nf.rows[3][0].replace(/\D+/g,""))||4:4)+'"></div>'+
  '</div>'+
  '<div class="m-btns"><button class="btn sub" onclick="closeModal()">취소</button><button class="btn primary" id="pf-save">저장</button></div>');
 let ings = p? JSON.parse(JSON.stringify(p.ing)) : [];
 const paint=()=>{
  const box=$("#pf-ings"); box.innerHTML="";
  let sum=0;
  ings.forEach((i,idx)=>{ sum+=Number(i.pct)||0;
   const chip=h('<span class="pill spec-tag" style="margin:0 6px 6px 0;cursor:pointer">'+esc(i.ko)+' '+i.pct+'% ×</span>');
   chip.onclick=()=>{ ings.splice(idx,1); paint(); };
   box.appendChild(chip);
  });
  const algs=[...new Set(ings.map(i=>{const d=S.dict.find(x=>x.ko===i.ko);return d&&d.allergen?i.ko:null;}).filter(Boolean))];
  $("#pf-alg").innerHTML = algs.length? '알레르겐 자동: '+algs.map(a=>'<span class="pill warn-tag">'+esc(a)+' (해제 불가)</span>').join(" ")+' <span class="danger-note">— 성분에 있어 뺄 수 없어요</span>' : "알레르겐 자동: 해당 없음";
 };
 paint();
 $("#pf-add").onclick=()=>{ const ko=$("#pf-sel").value, pct=Number($("#pf-pct").value); if(!pct)return; ings.push({ko,pct}); $("#pf-pct").value=""; paint(); };
 $("#pf-save").onclick=()=>{
  const enF=$("#pf-en-f"), ingF=$("#pf-ing-f");
  enF.classList.remove("invalid"); ingF.classList.remove("invalid");
  const en=$("#pf-en").value.trim(); const ko=$("#pf-ko").value.trim();
  const bad=SEED.forbidden.find(w=>en.toLowerCase().includes(w));
  if(bad){ enF.classList.add("invalid"); enF.querySelector(".err").textContent='"'+bad+'"는 미국 라벨에서 문제가 될 수 있어요 — 금지표현'; return; }
  const sum=ings.reduce((a,b)=>a+Number(b.pct),0);
  if(Math.abs(sum-100)>0.5){ ingF.classList.add("invalid"); ingF.querySelector(".err").textContent="배합비 합계가 100%가 아니에요 (지금 "+sum+"%)"; return; }
  const algs=[...new Set(ings.map(i=>{const d=S.dict.find(x=>x.ko===i.ko);return d&&d.allergen?i.ko:null;}).filter(Boolean))];
  const w=Number($("#pf-w").value)||60;
  const fat=Number($("#nf-fat").value)||0, na=Number($("#nf-na").value)||0, cb=Number($("#nf-cb").value)||0, pr=Number($("#nf-pr").value)||0;
  const nf={ cal:Number($("#nf-cal").value)||0, rows:[
   ["Total Fat "+fat+"g", Math.round(fat/78*100)+"%"],
   ["Sodium "+na+"mg", Math.round(na/2300*100)+"%"],
   ["Total Carbohydrate "+cb+"g", Math.round(cb/275*100)+"%"],
   ["Protein "+pr+"g",""] ]};
  const extra={ sku:$("#pf-sku").value.trim(), hs:$("#pf-hs").value.trim(), pack:$("#pf-pack").value.trim(), perCarton:Number($("#pf-pc").value)||20, fob:Number($("#pf-fob").value)||null, life:Number($("#pf-life").value)||12, keep:$("#pf-keep").value, nf };
  const doIt=()=>{
   if(p){ p.name=ko; p.en=en; p.ing=ings; p.weight=w; p.allergens=algs; Object.assign(p,extra); }
   else { S.products.push(Object.assign({id:Date.now(),name:ko,en,type:"과자",ing:ings,allergens:algs,weight:w},extra)); }
   save(); closeModal(); toast("저장됐어요"); render();
  };
  if(p){
   const affected=S.drafts.filter(d=>d.productId===p.id && d.status!=="sent").length;
   if(affected>0){
    modal('<h3>규격서를 수정할까요?</h3><p class="m-body">이 규격서로 만든 자료 '+affected+'건에 다시 확인 필요 표시가 붙어요. 발송된 자료는 바뀌지 않아요.</p><div class="m-btns"><button class="btn sub" onclick="closeModal()">취소</button><button class="btn primary" id="pf-go">계속 수정하기</button></div>');
    $("#pf-go").onclick=()=>{ S.drafts.forEach(d=>{ if(d.productId===p.id && d.status!=="sent"){ d.recheck=true; } }); doIt(); };
    return;
   }
  }
  doIt();
 };
}

/* ---------- 지식베이스 ---------- */
function viewKB(){
 const v=h('<div></div>');
 const regs=allRegs();
 v.appendChild(h('<div class="topbar"><div><h2 class="page">지식베이스</h2><p class="page-sub">규정 '+regs.length+'건(목표 40건) · 출처 필수 · 분기 개정 점검 12/15</p></div><div class="sp"></div><button class="btn primary" id="kb-new">+ 규정 문서 올리기</button></div>'));
 const tabs=h('<div class="tabs"></div>');
 const v2=h('<div class="row"></div>');
 const left=h('<div class="grow"></div>');
 const right=h('<div class="card" style="width:380px;flex-shrink:0"></div>');
 let cur="US", qstr="";
 const srch=h('<div class="card" style="margin-bottom:14px;display:flex;align-items:center;gap:10px;padding:12px 16px"><span style="color:var(--text-dim)">🔍</span><input id="kb-q" placeholder="예: 알레르겐, 101.9, 날짜" style="flex:1;border:0;background:transparent;font-size:13px;outline:none"></div>');
 srch.querySelector("#kb-q").addEventListener("input",e=>{ qstr=e.target.value.trim().toLowerCase(); paint(); });
 const showDoc=(r)=>{
  const cited=S.drafts.filter(d=>d.kind!=="reply" && (d.fields||[]).some(f=>(f.regs||[]).includes(r.id)) && d.status!=="sent");
  right.innerHTML='<div class="sec-title">'+esc(r.title)+'</div><div class="ev"><div class="bar"></div><div><p>“'+esc(r.body)+'”</p><div class="src">'+esc(r.src)+' · 개정 '+esc(r.rev)+'</div></div></div>'+
   '<p class="hint" style="margin:10px 0">이 규정을 인용한 진행 자료 '+cited.length+'건</p>'+
   '<button class="btn ghost block" id="kb-open">원문 열기(출처 링크 — 데모는 새 창 생략)</button>'+
   '<button class="btn sub block" style="margin-top:8px" id="kb-rev">개정판으로 교체하기</button>';
  right.querySelector("#kb-rev").onclick=()=>{
   modal('<h3>규정 문서를 교체할까요?</h3><p class="m-body">이 문서를 인용한 자료 '+cited.length+'건에 다시 확인 필요 표시가 붙어요. 이전 버전은 기록으로 남아요.</p><div class="m-btns"><button class="btn sub" onclick="closeModal()">취소</button><button class="btn primary" id="kb-go">교체하기</button></div>');
   $("#kb-go").onclick=()=>{
    cited.forEach(d=>{ d.recheck=true; });
    r.rev=(new Date()).getFullYear()+"-"+String((new Date()).getMonth()+1).padStart(2,"0")+" (교체)";
    notify("규정 교체 — "+r.title+" · 인용 자료 "+cited.length+"건 재확인 필요","warn","kb");
    save(); closeModal(); toast("교체했어요 — 인용 자료에 재확인 표시가 붙었어요"); render();
   };
  };
  right.querySelector("#kb-open").onclick=()=>toast("실서비스에선 출처 링크가 새 창으로 열려요");
 };
 const paint=()=>{
  tabs.innerHTML=""; left.innerHTML="";
  [["ALL","전체 "+regs.length],["US","미국 "+regs.filter(r=>r.ctr==="US").length],["VN","베트남 "+regs.filter(r=>r.ctr==="VN").length],["KR","공통 "+regs.filter(r=>r.ctr==="KR").length]].forEach(t=>{
   const b=h('<button class="tab'+(cur===t[0]?" on":"")+'">'+t[1]+'</button>');
   b.onclick=()=>{cur=t[0];paint();};
   tabs.appendChild(b);
  });
  const hits=regs.filter(r=>(cur==="ALL"||r.ctr===cur) && (!qstr || (r.title+" "+r.body+" "+r.use).toLowerCase().includes(qstr)));
  if(hits.length===0) left.appendChild(h('<div class="card"><p class="hint">"'+esc(qstr)+'"에 맞는 문서가 없어요 — 다른 말로 찾아보거나, 문서를 올려 주세요</p></div>'));
  hits.forEach(r=>{
   const row=h('<div class="list-row click"><img class="thumb" style="width:40px;height:40px;border-radius:10px" src="assets/ic-book.png"><div class="t"><b>'+esc(r.title)+'</b><span>'+esc(r.src)+' · 개정 '+esc(r.rev)+' · '+esc(r.use)+'</span></div></div>');
   row.onclick=()=>showDoc(r);
   left.appendChild(row);
  });
 };
 paint();
 right.innerHTML='<div class="sec-title">문서를 고르면 원문이 보여요</div><p class="hint">모든 문서에 출처·개정일이 붙어 있어요. 출처 없는 문서는 올릴 수 없어요.</p>';
 v.appendChild(srch);
 v.appendChild(tabs);
 v2.appendChild(left); v2.appendChild(right);
 v.appendChild(v2);
 v.appendChild(h('<div class="notice warn" style="margin-top:18px">🔔 분기 점검 — 12월 15일에 미국·베트남 규정 개정 여부를 확인할 차례예요 (20분이면 끝나요)</div>'));
 v.querySelector("#kb-new").onclick=()=>{
  modal('<h3>규정 문서 올리기</h3><p class="m-body">출처(기관·링크·개정일)가 없으면 저장할 수 없어요 — 근거 병기 원칙의 출발점</p>'+
   '<div class="field"><label>국가</label><select id="kn-ctr"><option value="US">미국</option><option value="VN">베트남</option><option value="KR">공통</option></select></div>'+
   '<div class="field" id="kn-t-f"><label>문서 제목</label><input id="kn-t" placeholder="예: 식품 첨가물 — 21 CFR 172"><div class="err"></div></div>'+
   '<div class="field" id="kn-s-f"><label>출처 기관 (필수)</label><input id="kn-s" placeholder="예: 미국 FDA"><div class="err"></div></div>'+
   '<div class="field" id="kn-r-f"><label>개정일 (필수)</label><input id="kn-r" placeholder="예: 2026-01"><div class="err"></div></div>'+
   '<div class="field"><label>원문 발췌</label><textarea id="kn-b" rows="3" placeholder="핵심 조항을 붙여 넣어요"></textarea></div>'+
   '<div class="m-btns"><button class="btn sub" onclick="closeModal()">취소</button><button class="btn primary" id="kn-go">저장</button></div>');
  $("#kn-go").onclick=()=>{
   let ok=true;
   [["kn-t","제목을 적어 주세요"],["kn-s","출처 기관을 채워야 저장할 수 있어요"],["kn-r","개정일을 채워야 저장할 수 있어요"]].forEach(x=>{
    const f=$("#"+x[0]+"-f"); f.classList.remove("invalid");
    if(!$("#"+x[0]).value.trim()){ f.classList.add("invalid"); f.querySelector(".err").textContent=x[1]; ok=false; }
   });
   if(!ok) return;
   const maxId=Math.max(...allRegs().map(r=>r.id))+1;
   S.regsExtra.push({ id:maxId, ctr:$("#kn-ctr").value, title:$("#kn-t").value.trim(), body:$("#kn-b").value.trim()||"(원문 발췌 없음)", src:$("#kn-s").value.trim(), rev:$("#kn-r").value.trim(), use:"직접 추가" });
   save(); closeModal(); toast("올렸어요 — 출처와 함께 저장됐어요"); render();
  };
 };
 return v;
}

/* ---------- 자료 만들기 ---------- */
function viewCreate(){
 const v=h('<div></div>');
 const inqAll=SEED.inquiries.concat(S.inqExtra||[]);
 v.appendChild(h('<div class="topbar"><div><h2 class="page">자료 만들기</h2><p class="page-sub">문안틀 6종 전부 — AI는 검색·초안까지, 근거 없는 문장은 쓰지 않아요</p></div><div class="sp"></div>'+aiPill()+'</div>'));
 const body=h('<div></div>'); v.appendChild(body);
 const opts=S.products.map(p=>'<option value="'+p.id+'">'+esc(p.name)+'</option>').join("");
 const factsOf=(p)=>{ const f=SEED.factory; const oz=(p.weight*0.03527).toFixed(1);
  return "Product: "+p.en+"; Net Wt "+oz+" oz ("+p.weight+" g); shelf life "+p.life+" months; packing "+(p.pack||"standard pouch")+"; carton "+(p.perCarton||20)+" ea; FOB USD "+(p.fob||"-")+"/unit; MOQ "+f.moq+"; lead time "+f.lead+"; incoterm "+f.incoterm+"; certifications: HACCP, snack manufacturing patent; export record: 8 countries incl. H Mart (USA)."; };
 const mkTextDraft=(kind,extra,g)=>{
  const d=Object.assign({ id:S.seq++, kind, reply:g.text, real:g.real, history:[{st:"draft",at:Date.now()},{st:"ok",at:Date.now()}], status:"ok" },extra);
  S.drafts.push(d); notify("초안 완성 — "+draftName(d),"ai","send/"+d.id); save(); closeModal(); go("send/"+d.id);
 };
 const backBtn=()=>{ const b=h('<div style="margin-bottom:14px"><button class="btn sub" style="padding:8px 14px">← 종류 고르기</button></div>'); b.querySelector("button").onclick=()=>paintHome(); return b; };
 const KINDS=[
  {k:"label", img:"hero-snack", n:"수출 라벨 표기", d:"미국·베트남 규정 근거 병기 · 검수 필수", tag:"문안틀 ⑤⑥"},
  {k:"detail", img:"ic-doc", n:"영문 상세페이지", d:"블록 6종 · 숫자는 규격서 값만", tag:"문안틀 ②"},
  {k:"intro", img:"ic-book", n:"제품소개 1장", d:"첨부하기 좋은 영문 한 장 소개", tag:"문안틀 ①"},
  {k:"proposal", img:"ic-box", n:"바이어 제안서", d:"리테일·유통·급식에 맞춰 써요", tag:"문안틀 ③"},
  {k:"email", img:"ic-plane", n:"바이어 이메일", d:"첫 인사 · 샘플 안내 · 후속", tag:"문안틀 ④"},
  {k:"reply", img:"ic-check", n:"Q&A 답장", d:"문의 붙여넣기 → 유형 분류 · 통관 질문은 차단", tag:"받은 문의 "+inqAll.length+"건"}
 ];
 const paintHome=()=>{
  body.innerHTML="";
  const g=h('<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px"></div>');
  KINDS.forEach(x=>{
   const c=h('<div class="card" style="cursor:pointer;margin:0"><img src="assets/'+x.img+'.png" style="width:52px;height:52px;border-radius:14px;object-fit:cover;margin-bottom:10px"><div class="sec-title" style="margin:0 0 4px">'+x.n+'</div><p class="hint" style="margin:0 0 10px">'+x.d+'</p><span class="pill ctr">'+x.tag+'</span></div>');
   c.onclick=()=>paint(x.k);
   g.appendChild(c);
  });
  body.appendChild(g);
  const ib=h('<div class="card" style="margin-top:14px;cursor:pointer;display:flex;align-items:center;gap:12px"><img src="assets/ic-check.png" style="width:36px;height:36px;border-radius:10px"><div class="grow"><b style="font-size:14px">받은 문의함 '+inqAll.length+'건</b><p class="hint" style="margin:0">유형은 자동 분류 — 눌러서 바로 답장을 만들어요</p></div><span class="pill ai-tag">보기</span></div>');
  ib.onclick=()=>paint("inbox");
  body.appendChild(ib);
  if(!getKey()) body.appendChild(h('<p class="hint" style="margin-top:12px">지금은 시뮬레이션 모드예요 — 설정에서 Anthropic API 키를 넣으면 작문류(소개·제안서·이메일·답장)가 진짜 AI로 생성돼요. 라벨 숫자는 원칙대로 규격서 값만 써요.</p>'));
 };
 const paintLabel=()=>{
  body.innerHTML="";
  const c=h('<div class="card" style="max-width:520px"><div class="sec-title">재료 고르기</div>\
   <div class="field"><label>제품</label><select id="c-p">'+opts+'</select></div>\
   <div class="field"><label>대상 국가</label><select id="c-ctr"><option value="US">미국</option><option value="VN">베트남</option></select></div>\
   <p class="hint" style="margin-bottom:12px">성분·중량은 제품 규격서에서 자동으로 와요. 여기서 고칠 수 없어요</p>\
   <button class="btn ai block" id="c-go">✦ AI 초안 만들기</button></div>');
  c.querySelector("#c-go").onclick=()=>{
   const p=product(Number(c.querySelector("#c-p").value)); const ctr=c.querySelector("#c-ctr").value;
   modal('<h3>초안을 만들고 있어요</h3><p class="m-body">보통 10초쯤 걸려요. 지식베이스에서 '+(ctr==="US"?"미국":"베트남")+' 규정을 찾는 중…</p><div class="progressbar"><i></i></div>');
   setTimeout(()=>{
    const d={ id:S.seq++, kind:"label", productId:p.id, ctr, fields:aiLabelDraft(p,ctr), history:[{st:"draft",at:Date.now()}], status:"draft" };
    S.drafts.push(d); notify("AI 초안 완성 — "+draftName(d),"ai","draft/"+d.id); save(); closeModal(); go("draft/"+d.id);
   },1400);
  };
  body.appendChild(c);
 };
 const paintDetail=()=>{
  body.innerHTML="";
  const c=h('<div class="card" style="max-width:520px"><div class="sec-title">영문 상세페이지 — 블록 6종(문안틀 ②)</div>\
   <div class="field"><label>제품</label><select id="dt-p">'+opts+'</select></div>\
   <p class="hint" style="margin-bottom:12px">AI가 글을 쓰는 건 소개·스토리 2블록뿐이에요. 스펙·패킹·조건은 저장된 값을 끼워 넣어요</p>\
   <button class="btn ai block" id="dt-go">✦ 블록으로 만들기</button></div>');
  c.querySelector("#dt-go").onclick=async()=>{
   const p=product(Number(c.querySelector("#dt-p").value));
   genModal("블록을 채우고 있어요","문안틀 ② 순서 그대로 — 숫자는 저장값에서");
   const fields=aiDetailPage(p).map(b=>({k:b.k,v:b.v,tag:b.tag,regs:[],from:b.from,note:b.note}));
   let real=false;
   if(getKey()){
    const g=await genText("", "Write two short paragraphs for an export product detail page. "+factsOf(p)+" Label them exactly 'OVERVIEW:' (max 40 words — what the product is) and 'STORY:' (max 40 words — brand story: upcycling rice by-products from Jinan, Korea into snacks). Plain text only.");
    if(g.real){
     const mo=g.text.match(/OVERVIEW:\s*([\s\S]*?)(?=STORY:|$)/i), ms=g.text.match(/STORY:\s*([\s\S]*)$/i);
     fields.forEach(b=>{ if(b.from==="ai"){ if(b.k==="Overview"&&mo&&mo[1].trim()) b.v=mo[1].trim(); if(b.k==="Our Story"&&ms&&ms[1].trim()) b.v=ms[1].trim(); b.tag="AI 작문(Claude)"; } });
     real=true;
    }
   }
   setTimeout(()=>{
    const d={ id:S.seq++, kind:"detail", productId:p.id, ctr:"US", real, fields, history:[{st:"draft",at:Date.now()}], status:"draft" };
    S.drafts.push(d); notify("상세페이지 블록 완성 — "+draftName(d),"ai","draft/"+d.id); save(); closeModal(); go("draft/"+d.id);
   }, real?200:1200);
  };
  body.appendChild(c);
 };
 const paintReply=()=>{
  body.innerHTML="";
  const c=h('<div class="row"><div class="card" style="width:380px;flex-shrink:0"><div class="sec-title">들어가는 것</div>\
   <div class="field"><label>바이어 문의 (받은 내용 붙여넣기)</label><textarea id="r-q" rows="4" placeholder="예: 최소 주문 수량과 납기를 알려 주세요">'+esc(S.pendInq||"")+'</textarea></div>\
   <p class="hint" style="margin-bottom:12px">바이어 연락처·회사 정보는 입력하지 않아요 (개인정보 원칙)</p>\
   <button class="btn ai block" id="r-go">✦ 답장 초안 만들기</button>\
   <div style="margin-top:14px"><div class="sec-title" style="font-size:13px">받은 문의 예시</div><div id="r-samples"></div></div></div>\
   <div class="card grow" id="r-out"><div class="sec-title">AI 초안</div><p class="hint">문의를 넣으면 유형을 분류하고(S-19) 문안틀로 초안을 만들어요. 금지표현은 자동으로 빠져요. 통관 질문은 AI가 답하지 않아요 — 직접 넣어 확인해 보세요.</p></div></div>');
  if(S.pendInq){ S.pendInq=""; save(); }
  SEED.inquiries.concat(S.inqExtra||[]).forEach(q=>{
   const s=h('<div class="list-row click"><div class="t"><b>'+esc(q.from)+'</b><span>'+esc(q.text)+'</span></div></div>');
   s.onclick=()=>{ c.querySelector("#r-q").value=q.text; };
   c.querySelector("#r-samples").appendChild(s);
  });
  c.querySelector("#r-go").onclick=async()=>{
   const q=c.querySelector("#r-q").value.trim(); if(!q){ toast("문의 내용을 넣어 주세요", true); return; }
   genModal("초안을 만들고 있어요","문의 유형을 나누고 문안틀을 고르는 중…");
   const r=aiReply(q);
   let reply=r.reply, blocked=r.blocked, real=false;
   if(!r.blockedAll && getKey()){
    const f=SEED.factory;
    const g=await genText(r.reply, "A buyer sent this inquiry: \""+q+"\". Write a reply email body (no subject line) from Dongsun Food. Trade terms you may quote: MOQ "+f.moq+", lead time "+f.lead+", "+f.incoterm+". Company facts: HACCP-certified Korean rice-snack maker in Jinan, 8-country export record incl. H Mart (USA). If the inquiry asks about customs clearance or import approval, say a specialist will follow up — never predict the outcome.");
    reply=g.text; blocked=r.blocked.concat(g.blocked); real=g.real;
   }
   setTimeout(()=>{
    closeModal();
    const out=c.querySelector("#r-out");
    let htm='<div class="sec-title">AI 초안 <span class="pill ai-tag">유형: '+esc(r.type)+'</span>'+(real?' <span class="pill ai-tag">Claude 생성</span>':"")+'</div>';
    if(r.blockedAll){ htm+='<div class="notice danger"><b>통관 질의 — AI 생성 차단</b><p>'+esc(r.reply)+'</p></div>'; }
    else{
     htm+='<p style="background:var(--bg);border-radius:10px;padding:14px;white-space:pre-wrap">'+esc(reply)+'</p>';
     if(blocked.length) htm+='<div class="notice danger" style="margin-top:10px"><b>금지표현 '+blocked.length+'건을 지웠어요</b><p>'+blocked.map(esc).join(", ")+' — 효능 표현(표시·광고법)</p></div>';
     htm+='<div class="ev"><div class="bar"></div><div><b>응답 근거 — Q&A 문안틀 + 거래 조건 저장값</b><p>MOQ·납기는 설정의 공장 저장값('+esc(SEED.factory.moq)+' · '+esc(SEED.factory.lead)+')에서 끼워 넣었어요 '+esc(SEED.factory.note)+'</p></div></div>';
     htm+='<button class="btn primary" style="margin-top:14px" id="r-send">발송 단계로 (답장은 통관 무관 — 검수 생략)</button>';
    }
    out.innerHTML=htm;
    const sb=out.querySelector("#r-send");
    if(sb) sb.onclick=()=>{
     const d={ id:S.seq++, kind:"reply", from:r.type, reply, real, history:[{st:"draft",at:Date.now()},{st:"ok",at:Date.now()}], status:"ok" };
     S.drafts.push(d); save(); go("send/"+d.id);
    };
   }, real?200:1200);
  };
  body.appendChild(c);
 };
 const paintInbox=()=>{
  body.innerHTML="";
  const c=h('<div class="card"><div class="sec-title" style="display:flex;align-items:center"><span class="grow">받은 문의함 — 유형은 자동 분류(S-19)</span><button class="btn sub" id="iq-new" style="padding:8px 14px">+ 문의 기록</button></div></div>');
  const list=SEED.inquiries.concat(S.inqExtra||[]);
  list.slice().reverse().forEach(q=>{
   const tp = q.type || aiReply(q.text).type;
   const r=h('<div class="list-row click"><div class="t"><b>'+esc(q.from)+'</b><span>'+esc(q.text)+'</span></div><span class="pill '+(tp==="통관·라벨"?"warn-tag":"ctr")+'">'+esc(tp)+'</span><button class="btn ai" style="padding:8px 12px">✦ 답장</button></div>');
   r.querySelector("button").onclick=(e)=>{ e.stopPropagation(); S.pendInq=q.text; save(); paint("reply"); };
   c.appendChild(r);
  });
  c.appendChild(h('<p class="hint" style="margin-top:8px">통관·라벨 유형은 AI가 답하지 않고 전문가에게 가요 · 바이어 연락처는 기록하지 않아요</p>'));
  c.querySelector("#iq-new").onclick=()=>{
   modal('<h3>받은 문의 기록</h3><p class="m-body">메일·메신저로 받은 문의를 붙여 넣어요 (연락처 제외)</p><div class="field"><label>어디서 (예: H마트 구매팀)</label><input id="iq-f"></div><div class="field"><label>문의 내용</label><textarea id="iq-t" rows="3"></textarea></div><div class="m-btns"><button class="btn sub" onclick="closeModal()">취소</button><button class="btn primary" id="iq-go">기록</button></div>');
   $("#iq-go").onclick=()=>{
    const f=$("#iq-f").value.trim()||"바이어", t=$("#iq-t").value.trim();
    if(!t){toast("문의 내용을 넣어 주세요",true);return;}
    if(!S.inqExtra) S.inqExtra=[];
    S.inqExtra.push({id:Date.now(),from:f,text:t,type:aiReply(t).type,date:new Date().toISOString().slice(0,10)});
    save(); closeModal(); toast("기록했어요 — 유형을 자동으로 나눴어요"); paintInbox();
   };
  };
  body.appendChild(c);
 };
 const paintIntro=()=>{
  body.innerHTML="";
  const c=h('<div class="card" style="max-width:520px"><div class="sec-title">제품소개 1장 — 문안틀 ①</div>\
   <div class="field"><label>제품</label><select id="in-p">'+opts+'</select></div>\
   <p class="hint" style="margin-bottom:12px">스펙·인증·수출 이력은 저장값에서 끼워 넣어요. 효능 표현은 자동으로 빠져요</p>\
   <button class="btn ai block" id="in-go">✦ 소개 초안 만들기</button></div>');
  c.querySelector("#in-go").onclick=async()=>{
   const p=product(Number(c.querySelector("#in-p").value));
   genModal("초안을 만들고 있어요","문안틀 ①에 저장값을 끼워 넣는 중…");
   const g=await genText(aiIntro(p), "Write a one-page PRODUCT INTRODUCTION for a buyer. Start with the title 'PRODUCT INTRODUCTION — "+p.en+"'. Include a short pitch paragraph and a bullet list of specs. "+factsOf(p));
   mkTextDraft("intro",{productId:p.id},g);
  };
  body.appendChild(c);
 };
 const paintProposal=()=>{
  body.innerHTML="";
  const c=h('<div class="card" style="max-width:520px"><div class="sec-title">바이어 제안서 — 문안틀 ③</div>\
   <div class="field"><label>제품</label><select id="pr-p">'+opts+'</select></div>\
   <div class="field"><label>어디에 내는 제안인가요</label><select id="pr-b"><option>유통</option><option>리테일</option><option>급식</option></select></div>\
   <p class="hint" style="margin-bottom:12px">MOQ·납기·FOB는 저장값만 써요 — 없는 조건을 지어내지 않아요</p>\
   <button class="btn ai block" id="pr-go">✦ 제안서 초안 만들기</button></div>');
  c.querySelector("#pr-go").onclick=async()=>{
   const p=product(Number(c.querySelector("#pr-p").value)); const buyer=c.querySelector("#pr-b").value;
   genModal("초안을 만들고 있어요","문안틀 ③ — 대상에 맞춰 쓰는 중…");
   const who=buyer==="리테일"?"retail chains":buyer==="급식"?"food service / institutional catering":"distributors";
   const g=await genText(aiProposal(p,buyer), "Write a one-page PARTNERSHIP PROPOSAL from Dongsun Food to "+who+". Structure: title, who it is for, the problem, our answer, proof, terms, closing. "+factsOf(p));
   mkTextDraft("proposal",{productId:p.id,buyer},g);
  };
  body.appendChild(c);
 };
 const paintEmail=()=>{
  body.innerHTML="";
  const c=h('<div class="card" style="max-width:520px"><div class="sec-title">바이어 이메일 — 문안틀 ④</div>\
   <div class="field"><label>상황</label><select id="em-s"><option>첫 인사</option><option>샘플 안내</option><option>후속(답 없을 때)</option></select></div>\
   <div class="field"><label>제품</label><select id="em-p">'+opts+'</select></div>\
   <p class="hint" style="margin-bottom:12px">바이어 연락처·회사 정보는 입력하지 않아요 (개인정보 원칙)</p>\
   <button class="btn ai block" id="em-go">✦ 이메일 초안 만들기</button></div>');
  c.querySelector("#em-go").onclick=async()=>{
   const p=product(Number(c.querySelector("#em-p").value)); const situRaw=c.querySelector("#em-s").value;
   const situ=situRaw.indexOf("후속")===0?"후속":situRaw;
   genModal("초안을 만들고 있어요","문안틀 ④ — 상황에 맞춰 쓰는 중…");
   const en=situ==="첫 인사"?"a first cold introduction":situ==="샘플 안내"?"a sample-dispatch notice":"a polite follow-up after no reply";
   const g=await genText(aiEmail(situ,p), "Write a short buyer email: "+en+". First line must be 'Subject: ...'. Then the body, signed 'Dongsun Food Export Team'. "+factsOf(p));
   mkTextDraft("email",{productId:p.id,situ},g);
  };
  body.appendChild(c);
 };
 const painters={label:paintLabel,detail:paintDetail,reply:paintReply,inbox:paintInbox,intro:paintIntro,proposal:paintProposal,email:paintEmail};
 const paint=(t)=>{ painters[t](); body.insertBefore(backBtn(), body.firstChild); };
 paintHome();
 return v;
}

/* ---------- 초안 상세 ---------- */
function viewDraft(id){
 const d=draft(id); if(!d) return viewHome();
 if(["reply","intro","proposal","email"].includes(d.kind)) return viewSend(id);
 if(d.kind==="detail") return viewDetail(d);
 const p=product(d.productId);
 const v=h('<div></div>');
 v.appendChild(h('<div class="topbar"><div><h2 class="page">'+esc(draftName(d))+'</h2><p class="page-sub">'+pillOf(d.status)+(d.recheck?' <span class="pill warn-tag">규격서·규정이 바뀌어 다시 확인 필요</span>':"")+'</p></div></div>'));
 v.appendChild(timeline(d));
 const row=h('<div class="row"></div>');
 const col1=h('<div class="card grow"><div class="sec-title">라벨 초안 <span class="pill ai-tag">AI · 근거 병기</span></div></div>');
 d.fields.forEach(f=>{
  const miss=!f.v;
  const fld=h('<div class="lbl-field'+(miss?" missing":"")+'"><div class="k"><b>'+esc(f.k)+'</b><span class="pill '+(f.tag==="근거"?"ai-tag":f.tag==="규격서 값"?"spec-tag":"warn-tag")+'">'+esc(f.tag)+'</span></div><div class="v">'+(miss? esc(f.missing||"비워 둠 — 근거를 못 찾았어요") : esc(f.v))+'</div></div>');
  col1.appendChild(fld);
 });
 col1.appendChild(h('<p class="hint">근거를 못 찾은 칸은 AI가 채우지 않아요. 비워 두고 사람에게 넘깁니다</p>'));
 const col2=h('<div class="card" style="width:400px;flex-shrink:0"><div class="sec-title">근거 확인</div></div>');
 const regIds=[...new Set(d.fields.flatMap(f=>f.regs||[]))];
 regIds.forEach(rid=>{
  const r=regById(rid);
  if(r) col2.appendChild(h('<div class="ev"><div class="bar"></div><div><b>'+esc(r.title)+'</b><p>“'+esc(r.body.slice(0,110))+'…”</p><div class="src">'+esc(r.src)+' · 지식베이스 #'+r.id+'</div></div></div>'));
 });
 if(d.recheck){
  const rc=h('<button class="btn ai block" style="margin-top:14px">✦ 바뀐 값으로 다시 생성</button>');
  rc.onclick=()=>{ d.fields=aiLabelDraft(p,d.ctr); d.recheck=false; statusTo(d,"check"); toast("다시 만들었어요 — 원문 대조부터"); render(); };
  col2.appendChild(rc);
 } else if(d.status==="draft"){
  const b=h('<button class="btn primary block" style="margin-top:14px">원문 대조 시작하기</button>');
  b.onclick=()=>{ statusTo(d,"check"); toast("원문 대조 단계로 넘어갔어요"); render(); };
  col2.appendChild(b);
 } else if(d.status==="check"){
  const ok=h('<button class="btn vivid block" style="margin-top:14px">원문과 일치함 — 전문가 검수로</button>');
  ok.onclick=()=>{ statusTo(d,"review"); notify("검수 요청 — "+draftName(d),"review","review"); save(); toast("검수함으로 보냈어요 — 전문가에게 알림이 가요"); render(); };
  col2.appendChild(ok);
  const re=h('<button class="btn danger-ghost block" style="margin-top:10px">불일치 — 다시 생성</button>');
  re.onclick=()=>{
   modal('<h3>다시 생성할까요?</h3><p class="m-body">지적한 칸만 다시 만들고, 확정된 칸은 그대로 둬요.</p><div class="progressbar"><i></i></div>');
   setTimeout(()=>{ d.fields=aiLabelDraft(p,d.ctr); statusTo(d,"draft"); closeModal(); toast("다시 만들었어요"); render(); },1000);
  };
  col2.appendChild(re);
 } else if(d.status==="review"){
  col2.appendChild(h('<div class="notice info" style="margin-top:14px"><b>전문가 검수 중</b><p>권OO 전문가의 검수함에 들어가 있어요. 승인되면 알림으로 알려드려요. (데모: expert / 1234로 로그인하면 검수할 수 있어요)</p></div>'));
 } else if(d.status==="rej"){
  col2.appendChild(h('<div class="notice danger" style="margin-top:14px"><b>반려 — '+esc(d.rejReason||"")+'</b><p>'+esc(d.rejMemo||"")+' · 사유는 지식베이스에 쌓였어요</p></div>'));
  const re=h('<button class="btn ai block" style="margin-top:10px">✦ 사유 반영해 다시 생성</button>');
  re.onclick=()=>{ d.fields=aiLabelDraft(p,d.ctr); statusTo(d,"check"); toast("다시 만들었어요 — 원문 대조부터"); render(); };
  col2.appendChild(re);
 } else if(d.status==="ok"||d.status==="sent"){
  const pv=h('<button class="btn vivid block" style="margin-top:14px">라벨 미리보기 (실물 모양)</button>');
  pv.onclick=()=>go("preview/"+d.id);
  col2.appendChild(pv);
 }
 row.appendChild(col1); row.appendChild(col2);
 v.appendChild(row);
 return v;
}

/* ---------- 상세페이지 블록 뷰 ---------- */
function viewDetail(d){
 const p=product(d.productId);
 const v=h('<div></div>');
 v.appendChild(h('<div class="topbar"><div><h2 class="page">'+esc(draftName(d))+'</h2><p class="page-sub">'+pillOf(d.status)+' · 블록 6종(문안틀 ②) — AI 작문은 파란 블록 2개뿐</p></div></div>'));
 const row=h('<div class="row"></div>');
 const left=h('<div class="card" style="width:330px;flex-shrink:0"><div class="sec-title">블록</div></div>');
 d.fields.forEach(b=>{
  const r=h('<div class="list-row" style="padding:10px 4px"><div class="t"><b style="font-size:13px">'+esc(b.k)+'</b></div><span class="pill '+(b.from==="ai"?"ai-tag":"spec-tag")+'">'+esc(b.tag)+'</span></div>');
  left.appendChild(r);
 });
 left.appendChild(h('<p class="hint">파란 블록만 AI가 써요. 숫자를 AI가 만지는 일이 없어요</p>'));
 const right=h('<div class="card grow"><div class="sec-title">미리보기</div></div>');
 const heroP=h('<div class="dt-hero"><div class="in"><b>'+esc(p.en)+'</b><p>'+esc(d.fields[0].v)+'</p></div></div>');
 right.appendChild(heroP);
 d.fields.slice(1).forEach(b=>{
  const box=h('<div class="lbl-field'+(b.from==="ai"?"":"")+'" style="'+(b.k==="MOQ & Lead time"?"background:var(--gold-light)":"")+'"><div class="k"><b>'+esc(b.k)+'</b><span class="pill '+(b.from==="ai"?"ai-tag":"spec-tag")+'">'+esc(b.tag)+'</span></div><div class="v">'+esc(b.v)+(b.note?' <span class="danger-note">'+esc(b.note)+'</span>':"")+'</div></div>');
  right.appendChild(box);
 });
 if(d.status==="draft"){
  const ok=h('<button class="btn vivid block" style="margin-top:8px">내용 확인했어요 — 발송 준비로</button>');
  ok.onclick=()=>{ statusTo(d,"ok"); notify("상세페이지 확정 — "+draftName(d),"ok","send/"+d.id); toast("확정했어요 — 상세페이지는 통관 무관이라 전문가 검수 없이 발송돼요"); go("send/"+d.id); };
  right.appendChild(ok);
  right.appendChild(h('<p class="hint" style="margin-top:8px">라벨과 달리 상세페이지는 통관 서류가 아니라 담당자 확인만으로 나가요(S-08)</p>'));
 } else {
  const sd=h('<button class="btn vivid block" style="margin-top:8px">발송 준비로 가기</button>');
  sd.onclick=()=>go("send/"+d.id);
  right.appendChild(sd);
 }
 row.appendChild(left); row.appendChild(right);
 v.appendChild(row);
 return v;
}

/* ---------- 라벨 실물 미리보기 ---------- */
function viewPreview(id){
 const d=draft(id); if(!d||d.kind!=="label") return viewHome();
 const p=product(d.productId);
 const fv=k=>{ const f=d.fields.find(x=>x.k===k); return f? f.v : ""; };
 const checks = d.ctr==="VN" ? [
  ["제품명 — 영문 원라벨", !!fv("Product Name")],
  ["내용량 g (미터법)", !!fv("Net Wt")],
  ["성분 표기", !!fv("Ingredients")],
  ["알레르겐 정보 제공 (수입자 번역용)", !!fv("Allergens")],
  ["날짜 일/월/년 순서 — 전문가 확인", !!fv("Best Before")],
  ["원산지", !!fv("Origin")],
  ["보조라벨(베트남어) — 수입자 부착 안내", !!fv("보조라벨(베트남어)")]
 ] : [
  ["제품명 (§101.3)", !!fv("Product Name")],
  ["내용량 oz+g (§101.105)", !!fv("Net Wt")],
  ["성분 내림차순 (§101.4)", !!fv("Ingredients")],
  ["알레르겐 Contains (FALCPA)", !!fv("Allergens")],
  ["영양성분 2016 서식 (§101.9)", true],
  ["원산지 (Product of Korea)", !!fv("Origin")],
  ["유통기한 표기", !!fv("Best Before")]
 ];
 const allOk=checks.every(c=>c[1]);
 const v=h('<div></div>');
 v.appendChild(h('<div class="topbar no-print"><div><h2 class="page">라벨 미리보기 — '+esc(p.name)+' · '+(d.ctr==="US"?"미국":"베트남")+'</h2><p class="page-sub">'+pillOf(d.status)+' · 표기 내용 확인용 — 포장 디자인은 인쇄소·디자이너 몫</p></div></div>'));
 const row=h('<div class="row"></div>');
 const label=h('<div class="label-real" id="print-label">'+
  '<div class="brand">DONGSUN</div>'+
  '<div class="pname">'+esc(fv("Product Name")||p.en)+'</div>'+
  '<div class="netwt">NET WT '+esc(fv("Net Wt")).toUpperCase()+'</div>'+
  '<div class="nf"><div class="nf-t">Nutrition Facts</div><div class="nf-sub">1 serving per container · Serving size '+esc(fv("Net Wt"))+'</div><div class="nf-bar"></div>'+
  '<div class="nf-cal"><span>Calories</span><b>'+(p.nf?p.nf.cal:280)+'</b></div><div class="nf-bar thin"></div>'+
  (p.nf?p.nf.rows:[]).map(r=>'<div class="nf-row"><span>'+esc(r[0])+'</span><span>'+esc(r[1])+'</span></div>').join("")+
  '</div>'+
  '<div class="ln"><b>INGREDIENTS:</b> '+esc(fv("Ingredients"))+'</div>'+
  '<div class="ln strong">'+esc(fv("Allergens")).toUpperCase()+'</div>'+
  (fv("Best Before")?'<div class="ln">BEST BEFORE: '+esc(fv("Best Before"))+(d.ctr==="VN"?' <span class="miss">(일/월/년 순 — 주의)</span>':"")+'</div>':'<div class="ln miss">BEST BEFORE: (확정 전'+(d.ctr==="VN"?" · 일/월/년 순":"")+')</div>')+
  '<div class="ln">'+esc(fv("Origin")).toUpperCase()+'</div>'+
  (d.ctr==="VN"?'<div class="ln dim">Nhãn phụ tiếng Việt: 수입자가 부착 (시행령 43/2017)</div>':"")+
  '<div class="ln dim">Manufactured by Dongsun Food Co., Ltd., Jinan-gun, Jeonbuk, Korea · Distributed by: (수입자 기입란)</div>'+
 '</div>');
 row.appendChild(label);
 const right=h('<div class="card grow no-print"><div class="sec-title">필수 항목 점검 — S-12와 1:1</div></div>');
 checks.forEach(c=>{
  right.appendChild(h('<div class="chk'+(c[1]?"":" warn")+'"><div class="dot">'+(c[1]?"✓":"!")+'</div><span>'+esc(c[0])+(c[1]?"":" — 확정 전")+'</span></div>'));
 });
 if(allOk) right.appendChild(h('<div class="notice ok" style="margin:10px 0"><b>'+checks.length+'개 모두 확인됐어요</b></div>'));
 else right.appendChild(h('<div class="notice danger" style="margin:10px 0"><b>빈 항목이 있어요</b><p>전부 ✓가 되기 전엔 인쇄용 내보내기가 잠겨 있어요</p></div>'));
 const pr=h('<button class="btn '+(allOk?"vivid":"sub")+' block" '+(allOk?"":"disabled")+'>인쇄용으로 내보내기 (PDF는 인쇄 창에서)</button>');
 if(allOk) pr.onclick=()=>window.print();
 right.appendChild(pr);
 if(d.status==="ok"){
  const sd=h('<button class="btn primary block" style="margin-top:10px">발송 준비로 가기</button>');
  sd.onclick=()=>go("send/"+d.id);
  right.appendChild(sd);
 }
 const bk=h('<button class="btn ghost block" style="margin-top:10px">← 초안으로 돌아가기</button>');
 bk.onclick=()=>go("draft/"+d.id);
 right.appendChild(bk);
 row.appendChild(right);
 v.appendChild(row);
 return v;
}

/* ---------- 검수·성과 ---------- */
function viewReview(){
 const role=S.user.role;
 const v=h('<div></div>');
 const left=(SEED.expertHours.total-S.expertUsed).toFixed(1);
 v.appendChild(h('<div class="topbar"><div><h2 class="page">검수 · 성과</h2><p class="page-sub">'+(role==="expert"?("권OO 전문가 · 남은 계약 "+left+" / "+SEED.expertHours.total+"시간"):"전문가 검수함과 사업 성과")+'</p></div></div>'));
 const inbox=h('<div class="card" style="margin-bottom:20px"><div class="sec-title">검수함 (라벨만 — 통관 직결)</div></div>');
 const q=S.drafts.filter(d=>["review","rej"].includes(d.status) && d.kind==="label");
 if(q.length===0) inbox.appendChild(h('<div style="text-align:center;padding:26px 0"><img src="assets/ic-check.png" style="width:64px;height:64px;border-radius:18px;margin:0 auto 10px"><b style="display:block">다 보셨어요 ☕</b><span class="hint">새 요청이 오면 알림으로 알려드려요</span></div>'));
 q.forEach(d=>{
  const r=h('<div class="list-row"><img class="thumb" src="'+draftThumb(d)+'"><div class="t"><b>'+esc(draftName(d))+'</b><span>'+ago(d.history[d.history.length-1].at)+'</span></div>'+pillOf(d.status)+'</div>');
  if(d.status==="review" && (role==="expert"||role==="ceo")){
   const ap=h('<button class="btn vivid" style="padding:8px 14px">검수하기</button>');
   ap.onclick=()=>go("rvw/"+d.id);
   r.appendChild(ap);
  }
  inbox.appendChild(r);
 });
 v.appendChild(inbox);
 if(role!=="expert") v.appendChild(statsBlock());
 return v;
}
/* ---------- 검수 전용 화면 (D-03) ---------- */
function viewReviewDetail(id){
 const d=draft(id); if(!d||d.kind!=="label") return viewReview();
 const p=product(d.productId);
 const v=h('<div></div>');
 v.appendChild(h('<div class="topbar"><div><h2 class="page">검수 — '+esc(draftName(d))+'</h2><p class="page-sub">'+pillOf(d.status)+' · 점검표는 규제 요건(S-12)에서 자동 생성 · 걸린 시간은 계약 시간에서 차감돼요</p></div></div>'));
 const row=h('<div class="row"></div>');
 const left=h('<div class="card grow"><div class="sec-title">라벨 초안 — 담당자 원문 대조 완료</div></div>');
 d.fields.forEach(f=>{
  left.appendChild(h('<div class="lbl-field'+(f.v?"":" missing")+'"><div class="k"><b>'+esc(f.k)+'</b><span class="pill '+(f.tag==="근거"?"ai-tag":f.tag==="규격서 값"?"spec-tag":"warn-tag")+'">'+esc(f.tag)+'</span></div><div class="v">'+(f.v?esc(f.v):esc(f.missing||"비워 둠"))+'</div></div>'));
 });
 const regIds=[...new Set(d.fields.flatMap(f=>f.regs||[]))];
 regIds.slice(0,3).forEach(rid=>{
  const r=regById(rid);
  if(r) left.appendChild(h('<div class="ev"><div class="bar"></div><div><b>'+esc(r.title)+'</b><p>“'+esc(r.body.slice(0,100))+'…”</p><div class="src">'+esc(r.src)+' · 지식베이스 #'+r.id+'</div></div></div>'));
 });
 const right=h('<div class="card" style="width:400px;flex-shrink:0"><div class="sec-title">검수 점검표</div></div>');
 const emptyField=d.fields.some(f=>!f.v);
 [[true,"필수 항목 "+d.fields.length+"개 구성 (S-12 기준)"],[true,"인용 조항이 최신 개정판"],[true,"알레르겐 — "+(p.allergens.length?"Contains 명시됨":"해당 없음(성분 기준)")],[true,"금지표현 없음"],[!emptyField, emptyField?"빈 칸 있음 — Best Before 확인 필요":"빈 칸 없음"]].forEach(c=>{
  right.appendChild(h('<div class="chk'+(c[0]?"":" warn")+'"><div class="dot">'+(c[0]?"✓":"!")+'</div><span>'+esc(c[1])+'</span></div>'));
 });
 right.appendChild(h('<div class="field" style="margin-top:12px"><label>반려하려면 사유를 골라 주세요 (반려 시 필수)</label><select id="rv-r"><option value="">— 사유 선택 —</option><option>근거 불일치</option><option>표기 형식</option><option>금지표현</option><option>기타</option></select></div>'));
 right.appendChild(h('<div class="field"><label>한 줄 설명</label><input id="rv-m" placeholder="지식베이스·금지목록에 그대로 쌓여요"></div>'));
 const btns=h('<div style="display:flex;gap:10px"></div>');
 const okB=h('<button class="btn vivid" style="flex:1">승인</button>');
 okB.onclick=()=>{ statusTo(d,"ok"); S.expertUsed+=0.5; notify("전문가 승인 — "+draftName(d)+" · 발송만 남았어요","ok","preview/"+d.id); toast("승인했어요 — 대표님께 알림이 가요"); go("review"); };
 const noB=h('<button class="btn danger-ghost" style="flex:1">반려</button>');
 noB.onclick=()=>{
  const r=v.querySelector("#rv-r").value;
  if(!r){ toast("사유 없이 반려할 수 없어요", true); return; }
  const memo=v.querySelector("#rv-m").value;
  modal('<h3>정말 반려할까요?</h3><p class="m-body">적어 주신 사유가 담당자에게 그대로 전달되고, 지식베이스에 쌓여요</p><div class="notice danger"><b>'+esc(r)+'</b><p>'+esc(memo)+'</p></div><div class="m-btns"><button class="btn sub" onclick="closeModal()">아니요, 돌아가기</button><button class="btn danger-ghost" id="rv-go">반려하기</button></div>');
  $("#rv-go").onclick=()=>{ d.rejReason=r; d.rejMemo=memo; statusTo(d,"rej"); S.expertUsed+=0.3; notify("반려 — "+draftName(d)+" · 사유: "+r,"rej","draft/"+d.id); closeModal(); toast("반려했어요 — 사유가 기록됐어요"); go("review"); };
 };
 btns.appendChild(okB); btns.appendChild(noB);
 right.appendChild(btns);
 const bk=h('<button class="btn ghost block" style="margin-top:10px">← 검수함으로</button>');
 bk.onclick=()=>go("review");
 right.appendChild(bk);
 row.appendChild(left); row.appendChild(right);
 v.appendChild(row);
 return v;
}
function openReview(d){
 const p=product(d.productId);
 const emptyField=d.fields.some(f=>!f.v);
 const checks=[
  [true,"필수 항목 "+d.fields.length+"개 구성 (S-12 기준)"],
  [true,"인용 조항이 최신 개정판"],
  [true,"알레르겐 — "+(p.allergens.length?"Contains 명시됨":"해당 없음(성분 기준)")],
  [true,"금지표현 없음"],
  [!emptyField, emptyField?"빈 칸 있음 — Best Before 확인 필요":"빈 칸 없음"]
 ];
 modal('<h3>검수 — '+esc(draftName(d))+'</h3><p class="m-body">점검표는 규제 요건(S-12)에서 자동 생성돼요</p>'+
  checks.map(c=>'<div class="chk'+(c[0]?"":" warn")+'"><div class="dot">'+(c[0]?"✓":"!")+'</div><span>'+esc(c[1])+'</span></div>').join("")+
  '<div class="field" style="margin-top:12px"><label>반려하려면 사유를 골라 주세요 (반려 시 필수)</label><select id="rv-r"><option value="">— 사유 선택 —</option><option>근거 불일치</option><option>표기 형식</option><option>금지표현</option><option>기타</option></select></div>'+
  '<div class="field"><label>한 줄 설명</label><input id="rv-m" placeholder="지식베이스·금지목록에 그대로 쌓여요"></div>'+
  '<div class="m-btns"><button class="btn vivid" id="rv-ok">승인</button><button class="btn danger-ghost" id="rv-no">반려</button></div>');
 $("#rv-ok").onclick=()=>{ statusTo(d,"ok"); S.expertUsed+=0.5; notify("전문가 승인 — "+draftName(d)+" · 발송만 남았어요","ok","preview/"+d.id); closeModal(); toast("승인했어요 — 대표님께 알림이 가요"); render(); };
 $("#rv-no").onclick=()=>{
  const r=$("#rv-r").value;
  if(!r){ toast("사유 없이 반려할 수 없어요", true); return; }
  const memo=$("#rv-m")?$("#rv-m").value:"";
  modal('<h3>정말 반려할까요?</h3><p class="m-body">적어 주신 사유가 담당자에게 그대로 전달되고, 지식베이스에 쌓여요</p><div class="notice danger"><b>'+esc(r)+'</b><p>'+esc(memo)+'</p></div><div class="m-btns"><button class="btn sub" id="rv-back">아니요, 돌아가기</button><button class="btn danger-ghost" id="rv-go">반려하기</button></div>');
  $("#rv-back").onclick=()=>openReview(d);
  $("#rv-go").onclick=()=>{ d.rejReason=r; d.rejMemo=memo; statusTo(d,"rej"); S.expertUsed+=0.3; notify("반려 — "+draftName(d)+" · 사유: "+r,"rej","draft/"+d.id); closeModal(); toast("반려했어요 — 사유가 기록됐어요"); render(); };
 };
}
function monthlyReport(){
 const pf=perfCalc(); const now=new Date();
 const monthStr=now.getFullYear()+"년 "+(now.getMonth()+1)+"월";
 const mStart=new Date(now.getFullYear(),now.getMonth(),1).getTime();
 const inMonth=S.drafts.filter(d=>d.history[0].at>=mStart);
 const sent=S.drafts.filter(d=>d.status==="sent");
 const sentM=sent.filter(d=>d.history[d.history.length-1].at>=mStart);
 const repl=sent.filter(d=>d.replied).length;
 const KINDN={label:"수출 라벨",detail:"상세페이지",intro:"제품소개",proposal:"바이어 제안서",email:"이메일",reply:"Q&A 답장"};
 const byKind={}; inMonth.forEach(d=>{ byKind[d.kind]=(byKind[d.kind]||0)+1; });
 if(!S.buyers) S.buyers=[];
 let t="동선 수출 AI — "+monthStr+" 활동 보고\n(혁신 소상공인 AI 활용지원 STEP2 · ㈜동선식품)\n\n";
 t+="1. 자료 생성 — 이번 달 "+inMonth.length+"건\n";
 Object.keys(byKind).forEach(k=>{ t+="   · "+(KINDN[k]||k)+" "+byKind[k]+"건\n"; });
 t+="2. 발송·회신 — 이번 달 발송 "+sentM.length+"건 (누적 "+sent.length+"건) · 회신 "+repl+"건\n";
 t+="3. 처리 시간 — 라벨 1건 평균 "+(pf.labelAvg||"—")+(pf.labelAvg?"분":"")+" (도입 전 360분) · 자동 실측 누적 "+pf.minutes+"분\n";
 t+="4. 품질 — 반려율 "+pf.rejRate+"% (목표 10% 미만)\n";
 t+="5. 바이어 — "+BUYER_STAGES.map(s=>s+" "+S.buyers.filter(b=>b.stage===s).length+"곳").join(" · ")+"\n";
 const ex=certsExpiring();
 if(ex.length) t+="6. 서류 — 유효기한 임박: "+ex.map(c=>c.name+"("+(certDday(c.exp)<0?"만료":"D-"+certDday(c.exp))+")").join(", ")+"\n";
 t+="\n※ 수치는 상태 전환 시각 자동 실측(S-17) 기준 · 분기 계약 "+S.perf.contracts+" / 목표 "+S.perf.goal+"만원";
 return t;
}
function statsBlock(){
 const pf=perfCalc();
 const el=h('<div></div>');
 el.appendChild(h('<div class="stats"><div class="cell"><b>'+pf.minutes+'분</b><span>처리 시간 자동 실측</span></div><div class="div"></div><div class="cell"><b>'+(pf.labelAvg||"—")+(pf.labelAvg?"분":"")+'</b><span>라벨 1건 평균 (도입 전 360분)</span></div><div class="div"></div><div class="cell"><b>'+pf.rejRate+'%</b><span>반려율 (목표 10% 미만)</span></div><div class="div"></div><div class="cell"><b>'+S.perf.contracts+'만원</b><span>분기 계약(예시)</span></div></div>'));
 const sentAll=S.drafts.filter(x=>x.status==="sent"), replied=sentAll.filter(x=>x.replied).length;
 const pct=Math.min(100,Math.round(S.perf.contracts/S.perf.goal*100));
 const gauge=h('<div class="card" style="margin-bottom:20px"><div class="sec-title">분기 목표</div>'+
  '<div style="display:flex;justify-content:space-between;font-size:12px;color:var(--text-sub);margin-bottom:6px"><span>계약액 '+S.perf.contracts+'만원</span><span>목표 950만원 · '+pct+'%</span></div>'+
  '<div class="gauge"><i style="width:'+pct+'%"></i></div>'+
  '<div style="display:flex;justify-content:space-between;font-size:12px;color:var(--text-sub);margin-top:14px;margin-bottom:6px"><span>발송 '+sentAll.length+'건 중 회신 '+replied+'건</span><span>회신 전환 '+(sentAll.length?Math.round(replied/sentAll.length*100):0)+'%</span></div>'+
  '<div class="gauge blue"><i style="width:'+(sentAll.length?Math.round(replied/sentAll.length*100):0)+'%"></i></div></div>');
 el.appendChild(gauge);
 const chart=h('<div class="card" style="margin-bottom:20px"><div class="sec-title">월별 현지화 시간 (9·10월은 예시 · 11월은 이 데모의 실측)</div><div class="bars"></div></div>');
 const barWrap=chart.querySelector(".bars");
 const nowH=Math.max(0.5, pf.minutes/60);
 [["9월",28,false],["10월",20,false],["11월",Math.round(nowH*10)/10,true]].forEach(b=>{
  const hpx=Math.max(8, Math.min(120, b[1]*4));
  barWrap.appendChild(h('<div class="bar-g"><span class="bl">'+b[1]+'h</span><i style="height:'+hpx+'px;'+(b[2]?"background:var(--vivid)":"")+'"></i><span class="bm">'+b[0]+'</span></div>'));
 });
 el.appendChild(chart);
 el.appendChild(h('<div class="card"><div class="sec-title">결과보고서</div><p class="hint" style="margin-bottom:12px">상태 전환 시각으로 자동 실측한 기록(타이머 없음 — S-17). 월간 보고는 멘토·지원사업 증빙에 바로 붙여요.</p><div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn primary" id="st-m">월간 보고 만들기</button><button class="btn ghost" id="st-x">적용결과표 내려받기 (CSV)</button></div></div>'));
 el.querySelector("#st-m").onclick=()=>{
  const t=monthlyReport();
  modal('<h3>월간 활동 보고</h3><p class="m-body">숫자는 전부 자동 집계예요 — 복사해서 멘토링 일지·증빙에 붙여요</p><pre style="background:var(--bg);border-radius:10px;padding:14px;white-space:pre-wrap;font-family:inherit;font-size:13px;max-height:320px;overflow:auto">'+esc(t)+'</pre><div class="m-btns"><button class="btn sub" onclick="closeModal()">닫기</button><button class="btn ghost" id="mr-dl">텍스트로 내려받기</button><button class="btn primary" id="mr-cp">복사하기</button></div>');
  $("#mr-cp").onclick=()=>{ navigator.clipboard&&navigator.clipboard.writeText(t); toast("보고 내용이 복사됐어요"); };
  $("#mr-dl").onclick=()=>{ const a=document.createElement("a"); a.href="data:text/plain;charset=utf-8,"+encodeURIComponent(t); a.download="월간보고.txt"; a.click(); };
 };
 el.querySelector("#st-x").onclick=()=>{
  let csv="자료,종류,상태,걸린 시간(분)\n";
  S.drafts.forEach(d=>{ const mins=Math.round((d.history[d.history.length-1].at-d.history[0].at)/60000); csv+=draftName(d)+","+d.kind+","+ST_LABEL[d.status][0]+","+mins+"\n"; });
  const a=document.createElement("a"); a.href="data:text/csv;charset=utf-8,"+encodeURIComponent("﻿"+csv); a.download="적용결과표.csv"; a.click();
  toast("내려받았어요");
 };
 return el;
}
function viewStats(){
 const v=h('<div></div>');
 v.appendChild(h('<div class="topbar"><div><h2 class="page">성과'+(S.user.role==="mentor"?" — 멘토 조회 전용":"")+'</h2><p class="page-sub">'+(S.user.role==="mentor"?"자료·제품 정보에는 접근할 수 없어요 (읽기 전용)":"자동 집계")+'</p></div></div>'));
 v.appendChild(statsBlock());
 if(S.user.role==="mentor") v.querySelector("#st-x").outerHTML='<p class="hint">결과보고서 내보내기는 대표 계정에서만 돼요</p>';
 return v;
}

/* ---------- 발송 ---------- */
function viewSend(id){
 const d=draft(id); if(!d) return viewHome();
 const v=h('<div></div>');
 v.appendChild(h('<div class="topbar"><div><h2 class="page">발송하기 — '+esc(draftName(d))+'</h2><p class="page-sub">'+pillOf(d.status)+(d.real?' <span class="pill ai-tag">Claude 생성</span>':"")+' · 메일은 대표님 메일함에서 보내요(시스템이 직접 발송하지 않음)</p></div></div>'));
 if(["label","detail"].includes(d.kind)) v.appendChild(timeline(d));
 const row=h('<div class="row"></div>');
 const body = d.reply!=null ? d.reply : d.fields.map(f=>f.k+": "+(f.v||"(비움)")).join("\n");
 const p0=product(d.productId);
 const subject = d.kind==="reply" ? "[Dongsun Food] RE: your inquiry"
  : d.kind==="email" ? (body.match(/^Subject:\s*(.+)$/m)? body.match(/^Subject:\s*(.+)$/m)[1] : "[Dongsun Food] "+(p0?p0.en:""))
  : "[Dongsun Food] "+(p0?p0.en:"")+(d.kind==="label"?" — label specification": d.kind==="intro"?" — product introduction": d.kind==="proposal"?" — partnership proposal":" — product detail sheet");
 const atts = d.kind==="reply" ? (d.from==="인증·서류"?["HACCP 인증서.pdf","제품 규격서_EN.pdf"]:[])
  : d.kind==="proposal" ? ["제품소개_EN.pdf","HACCP 인증서.pdf","제품 규격서_EN.pdf"]
  : ["intro","email"].includes(d.kind) ? ["제품 규격서_EN.pdf"]
  : ["상세페이지_EN.pdf","HACCP 인증서.pdf"];
 const left=h('<div class="card grow"><div style="display:flex;gap:10px;align-items:center;margin-bottom:12px"><img src="assets/ic-plane.png" style="width:40px;height:40px;border-radius:12px"><div class="sec-title" style="margin:0">보낼 내용</div></div>'+
  '<div class="lbl-field" style="margin-bottom:10px"><div class="k"><b>메일 제목 제안</b><button class="btn-link" id="s-subj">복사</button></div><div class="v">'+esc(subject)+'</div></div>'+
  '<pre style="background:var(--bg);border-radius:10px;padding:14px;white-space:pre-wrap;font-family:inherit">'+esc(body)+'</pre>'+
  (atts.length?'<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">'+atts.map(a=>'<span class="pill ctr">📄 '+esc(a)+'</span>').join("")+'<span class="hint" style="align-self:center">— 함께 보낼 파일(데모)</span></div>':"")+
  '<div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap"><button class="btn primary" id="s-copy">본문 복사하기</button><button class="btn ghost" id="s-dl">텍스트로 내려받기</button></div><p class="hint" style="margin-top:10px">대표님 메일에서 보낸 뒤, 오른쪽 "보냈어요"를 눌러 주세요</p></div>');
 left.querySelector("#s-subj").onclick=()=>{ navigator.clipboard&&navigator.clipboard.writeText(subject); toast("제목이 복사됐어요"); };
 left.querySelector("#s-copy").onclick=()=>{ navigator.clipboard&&navigator.clipboard.writeText(body); toast("본문이 복사됐어요"); };
 left.querySelector("#s-dl").onclick=()=>{ const a=document.createElement("a"); a.href="data:text/plain;charset=utf-8,"+encodeURIComponent(body); a.download="발송본문.txt"; a.click(); };
 const right=h('<div class="card" style="width:380px;flex-shrink:0"><div class="sec-title">발송 확정</div></div>');
 if(d.status==="sent"){
  right.appendChild(h('<div class="notice ok"><b>발송됨으로 기록됐어요</b><p>'+ago(d.history[d.history.length-1].at)+' · 회신이 오면 아래에 기록해 주세요</p></div>'));
  if(d.replied){ right.appendChild(h('<div class="notice info" style="margin-top:10px"><b>회신 옴</b><p>'+esc(d.replied)+'</p></div>')); }
  else{
   const rp=h('<button class="btn primary block" style="margin-top:10px">회신 왔어요로 기록</button>');
   rp.onclick=()=>{ d.replied="회신 기록 "+new Date().toLocaleDateString("ko-KR"); save(); toast("회신을 기록했어요 — 전환 추적에 잡혀요"); render(); };
   right.appendChild(rp);
   const nr=h('<button class="btn ghost block" style="margin-top:8px">14일 무응답이라면? (데모 시뮬레이션)</button>');
   nr.onclick=()=>{
    modal('<img class="mi" src="assets/ic-plane.png"><h3>14일째 답이 없어요</h3><p class="m-body">한 번 더 두드려 볼까요? 후속 문안 틀로 답장 초안을 만들어 드릴게요</p><div class="m-btns"><button class="btn sub" onclick="closeModal()">괜찮아요</button><button class="btn ai" id="fu-go">✦ 후속 초안 만들기</button></div>');
    $("#fu-go").onclick=()=>{
     const f={ id:S.seq++, kind:"reply", from:"후속(무응답)", reply:"Dear buyer, just following up on our previous message. We would be happy to answer any questions — samples and documents are ready whenever you are.", history:[{st:"draft",at:Date.now()},{st:"ok",at:Date.now()}], status:"ok" };
     S.drafts.push(f); notify("후속 답장 초안 — 무응답 14일","ai","send/"+f.id); save(); closeModal(); go("send/"+f.id);
    };
   };
   right.appendChild(nr);
  }
 }
 else{
  const b=h('<button class="btn vivid block">✓ 보냈어요로 기록하기</button>');
  b.onclick=()=>{
   if(!S.buyers) S.buyers=[];
   const bOpts='<option value="">기록 안 함</option>'+S.buyers.map(x=>'<option value="'+x.id+'">'+esc(x.name)+' ('+esc(x.stage)+')</option>').join("");
   modal('<img class="mi" src="assets/ic-plane.png"><h3>바이어에게 보냈나요?</h3><p class="m-body">네를 누르면 발송됨으로 기록되고 성과에 잡혀요. 아직이라면 나중에 눌러도 돼요.</p>'+
    '<div class="field"><label>어느 바이어에게 보냈나요 (선택)</label><select id="s-buyer">'+bOpts+'</select></div>'+
    '<p class="hint" style="margin-bottom:10px">바이어 목록에 없으면 바이어 화면에서 먼저 기록해요 — 연락처는 적지 않아요</p>'+
    '<div class="m-btns"><button class="btn sub" onclick="closeModal()">아직이에요</button><button class="btn vivid" id="s-yes">네, 보냈어요</button></div>');
   $("#s-yes").onclick=()=>{
    const bid=Number($("#s-buyer").value)||0;
    if(bid){ const by=S.buyers.find(x=>x.id===bid); if(by){ d.buyerId=bid; d.buyerName=by.name; by.at=Date.now(); } }
    statusTo(d,"sent"); notify("발송됨 — "+draftName(d)+(d.buyerName?" → "+d.buyerName:""),"sent","send/"+d.id); closeModal(); toast("발송됨으로 기록했어요"); render();
   };
  };
  right.appendChild(b);
  right.appendChild(h('<p class="hint" style="margin-top:10px">체크하지 않으면 발송됨으로 기록되지 않아요</p>'));
 }
 // 발송 기록 목록
 const sent=S.drafts.filter(x=>x.status==="sent");
 if(sent.length){
  right.appendChild(h('<div class="sec-title" style="margin-top:18px">발송 기록</div>'));
  sent.slice().reverse().forEach(x=>{
   const r=h('<div class="list-row click" style="padding:9px 4px"><span class="dot-s '+(x.replied?"ok":"wait")+'"></span><div class="t"><b style="font-size:13px">'+esc(draftName(x))+'</b><span>'+(x.buyerName?esc(x.buyerName)+" · ":"")+ago(x.history[x.history.length-1].at)+' · '+(x.replied?"회신 옴":"회신 대기")+'</span></div></div>');
   r.onclick=()=>go("send/"+x.id);
   right.appendChild(r);
  });
 }
 row.appendChild(left); row.appendChild(right);
 v.appendChild(row);
 return v;
}

/* ---------- 사전·설정 ---------- */
function viewDict(){
 const v=h('<div></div>');
 v.appendChild(h('<div class="topbar"><div><h2 class="page">사전 · 설정</h2><p class="page-sub">성분·알레르겐·금지표현의 기준점 — 자료 화면에선 여기 없는 말을 쓸 수 없어요</p></div><div class="sp"></div><button class="btn primary" id="d-new">+ 새 낱말 올리기</button></div>'));
 // 진짜 AI 연결 (선택)
 const aic=h('<div class="card" style="margin-bottom:18px"><div class="sec-title" style="display:flex;align-items:center;gap:8px"><span class="grow">진짜 AI 연결 (선택)</span>'+aiPill()+'</div>'+
  '<p class="hint" style="margin-bottom:10px">Anthropic API 키를 넣으면 작문류(답장·제품소개·제안서·이메일·상세페이지의 소개/스토리)가 진짜 Claude로 생성돼요. 라벨 숫자는 원칙대로 규격서 값만 쓰고, 금지표현·통관 차단은 그대로 작동해요. 키가 없거나 연결이 안 되면 자동으로 시뮬레이션으로 돌아가요.</p>'+
  (getKey()
   ? '<div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn ghost" id="ak-off">연결 해제</button></div>'
   : '<div class="field"><label>API 키 (sk-ant-… · console.anthropic.com에서 발급)</label><input id="ak-in" type="password" placeholder="sk-ant-api03-…"></div><button class="btn ai" id="ak-on">연결하기</button>')+
  '<p class="hint" style="margin-top:10px">키는 이 브라우저에만 저장되고 Anthropic으로만 전송돼요. 백업 파일에는 들어가지 않아요. 쓴 만큼 Anthropic에 요금이 붙어요(답장 1건 1원 미만 수준).</p></div>');
 if(getKey()){ aic.querySelector("#ak-off").onclick=()=>{ setKey(""); toast("연결을 해제했어요 — 시뮬레이션으로 돌아가요"); render(); }; }
 else{ aic.querySelector("#ak-on").onclick=()=>{ const k=aic.querySelector("#ak-in").value.trim(); if(k.indexOf("sk-ant")!==0){ toast("sk-ant로 시작하는 키를 넣어 주세요", true); return; } setKey(k); toast("연결했어요 — 이제 작문류는 진짜 AI가 써요"); render(); }; }
 v.appendChild(aic);
 // 여러 기기에서 같이 쓰기 (구글 시트 서버)
 const sv=getSrv();
 const svc=h('<div class="card" style="margin-bottom:18px"><div class="sec-title" style="display:flex;align-items:center;gap:8px"><span class="grow">여러 기기에서 같이 쓰기 (구글 시트 서버)</span>'+(sv?'<span class="pill ai-tag">연결됨</span>':'<span class="pill ctr">안 붙임</span>')+'</div>'+
  '<p class="hint" style="margin-bottom:10px">구글 시트 하나를 서버로 써요 — 대표님·이사님 PC, 휴대폰이 같은 데이터를 봐요. 저장하면 1~2초 뒤 서버에 올라가고, 열 때마다 서버에서 받아와요. 동시에 고치면 나중에 저장한 쪽이 남아요(마지막 저장 우선).</p>'+
  (sv
   ? '<p class="hint" style="margin-bottom:10px">연결 주소: '+esc(sv.url.slice(0,46))+'…</p><div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn primary" id="sv-pull">지금 받아오기</button><button class="btn ghost" id="sv-push">지금 보내기</button><button class="btn ghost" id="sv-off">연결 해제</button></div>'
   : '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px"><button class="btn primary" id="sv-how">설치 방법 보기 (5분)</button></div>'+
     '<div class="field"><label>웹 앱 URL (https://script.google.com/macros/s/…/exec)</label><input id="sv-url" placeholder="설치 5단계에서 복사한 주소"></div>'+
     '<div class="field"><label>암호 (서버 코드의 SECRET과 같게)</label><input id="sv-tk" type="password"></div>'+
     '<button class="btn ai" id="sv-on">연결 테스트 후 저장</button>')+
  '</div>');
 if(sv){
  svc.querySelector("#sv-pull").onclick=()=>srvPull(true);
  svc.querySelector("#sv-push").onclick=()=>srvPush(true);
  svc.querySelector("#sv-off").onclick=()=>{ setSrv(null); toast("연결을 해제했어요 — 이 브라우저에만 저장돼요"); render(); };
 } else {
  svc.querySelector("#sv-how").onclick=async()=>{
   let code="";
   try{ code=await (await fetch("tools/sheet-server.gs")).text(); }catch(e){}
   modal('<h3>구글 시트 서버 설치 (5분)</h3><p class="m-body">'+
    '① <a href="https://sheets.new" target="_blank" rel="noopener">sheets.new</a>로 새 구글 시트를 만들어요<br>'+
    '② 시트 메뉴 <b>확장 프로그램 → Apps Script</b>를 열어요<br>'+
    '③ 편집기 내용을 지우고 아래 <b>서버 코드 복사</b>를 눌러 붙여 넣어요<br>'+
    '④ 코드 맨 위 <b>SECRET 암호</b>를 우리만 아는 말로 바꿔요<br>'+
    '⑤ <b>배포 → 새 배포 → 웹 앱</b> (실행: 나 · 액세스: 모든 사용자) → 나온 URL을 복사해요<br>'+
    '⑥ 이 카드에 URL과 암호를 넣고 <b>연결 테스트</b> — 끝</p>'+
    '<div class="m-btns"><button class="btn sub" onclick="closeModal()">닫기</button><button class="btn primary" id="gs-copy">서버 코드 복사</button></div>');
   $("#gs-copy").onclick=()=>{ if(!code){ toast("코드를 못 읽었어요 — tools/sheet-server.gs 파일을 열어 복사해 주세요", true); return; } navigator.clipboard&&navigator.clipboard.writeText(code); toast("서버 코드가 복사됐어요 — Apps Script에 붙여 넣어요"); };
  };
  svc.querySelector("#sv-on").onclick=async()=>{
   const url=svc.querySelector("#sv-url").value.trim(), tk=svc.querySelector("#sv-tk").value.trim();
   if(url.indexOf("https://script.google.com/")!==0 || url.indexOf("/exec")<0){ toast("script.google.com으로 시작하고 /exec로 끝나는 주소를 넣어 주세요", true); return; }
   if(!tk){ toast("암호를 넣어 주세요", true); return; }
   modal('<h3>연결을 확인하고 있어요</h3><div class="progressbar"><i></i></div>');
   setSrv({url,token:tk});
   const ok=await srvPull(false);
   closeModal();
   if(ok){ toast("연결됐어요 — 이제 저장하면 서버에도 올라가요"); srvPush(false); render(); }
   else{ setSrv(null); toast("연결 실패 — URL·암호·배포(액세스: 모든 사용자)를 확인해 주세요", true); }
  };
 }
 v.appendChild(svc);
 // 진짜 사용을 위한 다음 단계
 v.appendChild(h('<div class="card" style="margin-bottom:18px"><div class="sec-title">진짜 사용을 위한 다음 단계</div>'+
  '<div class="list-row"><span class="pill ai-tag">지금 가능</span><div class="t"><b>진짜 AI 생성</b><span>위에 API 키만 넣으면 바로 — 설치 없음</span></div></div>'+
  '<div class="list-row"><span class="pill ai-tag">지금 가능</span><div class="t"><b>여러 사람·여러 기기에서 같이 쓰기</b><span>위 카드에서 구글 시트 서버 설치 5분이면 돼요</span></div></div>'+
  '<div class="list-row"><span class="pill ctr">계약 필요</span><div class="t"><b>메일 자동 발송·알림톡</b><span>발신 도메인·카카오 채널 등록이 필요해서 지금은 복사→직접 발송 방식이에요</span></div></div>'+
  '<button class="btn sub" id="guide-again" style="margin-top:10px">처음 안내 다시 보기</button></div>'));
 v.querySelector("#guide-again").onclick=()=>showGuide();
 const c=h('<div class="card" style="margin-bottom:18px"><div class="sec-title">성분 사전 — 표기를 누르면 수정돼요</div><table class="tbl"><tr><th>한글</th><th>영문 고정 표기</th><th>알레르겐</th></tr></table></div>');
 const tb=c.querySelector("table");
 S.dict.forEach((dd,idx)=>{
  const tr=h('<tr style="cursor:pointer"><td>'+esc(dd.ko)+'</td><td><u style="text-decoration-color:var(--border)">'+esc(dd.en)+'</u></td><td>'+(dd.allergen?'<span class="pill warn-tag">'+esc(dd.allergen)+'</span>':"—")+'</td></tr>');
  tr.onclick=()=>{
   const used=S.drafts.filter(d2=>d2.kind!=="reply" && d2.status!=="sent" && product(d2.productId) && product(d2.productId).ing.some(i=>i.ko===dd.ko)).length;
   modal('<h3>표기를 바꿀까요?</h3><p class="m-body">'+esc(dd.ko)+' — 이 낱말을 쓴 진행 자료 '+used+'건에 다시 확인 필요 표시가 붙어요. 조용히 바뀌는 일은 없어요.</p>'+
    '<div class="field"><label>영문 고정 표기</label><input id="de-en" value="'+esc(dd.en)+'"></div>'+
    '<div class="m-btns"><button class="btn sub" onclick="closeModal()">아니요</button><button class="btn primary" id="de-go">네, 바꿀게요</button></div>');
   $("#de-go").onclick=()=>{
    const en=$("#de-en").value.trim(); if(!en){toast("표기를 적어 주세요",true);return;}
    dd.en=en;
    S.drafts.forEach(d2=>{ if(d2.kind!=="reply" && d2.status!=="sent" && product(d2.productId) && product(d2.productId).ing.some(i=>i.ko===dd.ko)) d2.recheck=true; });
    notify("사전 표기 변경 — "+dd.ko+" → "+en+" · 자료 "+used+"건 재확인","warn","dict");
    save(); closeModal(); toast("바꿨어요 — 영향 자료에 재확인 표시가 붙었어요"); render();
   };
  };
  tb.appendChild(tr);
 });
 v.appendChild(c);
 v.appendChild(h('<div class="row"><div class="card grow"><div class="sec-title">금지표현 ('+SEED.forbidden.length+')</div><p class="hint">'+SEED.forbidden.map(esc).join(" · ")+'</p><p class="danger-note" style="margin-top:8px">효능·치료 표현 — 생성 단계에서 자동 차단돼요</p></div><div class="card grow"><div class="sec-title">공장 저장값 (패킹·거래 조건)</div><p>'+esc(SEED.factory.carton)+'<br>20ft: '+esc(SEED.factory.container20)+' · MOQ '+esc(SEED.factory.moq)+'<br>'+esc(SEED.factory.lead)+' · '+esc(SEED.factory.incoterm)+'</p><p class="danger-note" style="margin-top:8px">'+esc(SEED.factory.note)+'</p></div></div>'));
 // 문안틀 6종
 const tpl=h('<div class="card" style="margin-top:18px"><div class="sec-title">문안틀 6종 — 남는 자산 (v1)</div><div class="tiles" style="grid-template-columns:repeat(3,1fr);margin:0"></div></div>');
 const tplWrap=tpl.querySelector(".tiles");
 [["제품소개(1장)","한 줄 소개→스펙→인증→스토리 · 효능·최상급 금지"],["상세페이지(B2B)","블록 6종 고정 · 숫자는 규격서·공장 값만"],["바이어 제안서","문제→제품→실적→조건 · 실적 숫자 고정 문구"],["이메일","3문단 이내 · 끝은 다음 행동 제안 하나"],["Q&A","결론 먼저→근거 · 통관 유형은 생성 차단"],["라벨 표기","S-12 필수 항목 순서 · 전문가 검수 필수"]].forEach(t=>{
  tplWrap.appendChild(h('<div class="tile" style="align-items:flex-start;text-align:left;cursor:default"><b style="font-size:13px">'+t[0]+'</b><span class="hint" style="font-weight:400">'+t[1]+'</span></div>'));
 });
 v.appendChild(tpl);
 // 계정 관리 (대표만)
 if(S.user.role==="ceo"){
  const acc=h('<div class="card" style="margin-top:18px"><div class="sec-title">계정 관리 — 대표만 보여요</div><table class="tbl"><tr><th>아이디</th><th>이름·역할</th><th>들어가면 보는 화면</th></tr>'+SEED.accounts.map(a=>'<tr><td>'+a.id+'</td><td>'+esc(a.name)+' · '+esc(a.label)+'</td><td>'+(a.role==="expert"?"검수함만":a.role==="mentor"?"성과만(읽기 전용)":"전체")+'</td></tr>').join("")+'</table><p class="hint" style="margin-top:8px">실서비스에선 여기서 계정 발급·비밀번호 재설정·중지를 해요 (데모는 고정 계정)</p></div>');
  v.appendChild(acc);
 }
 // 데이터 백업·복원
 const bk=h('<div class="card" style="margin-top:18px"><div class="sec-title">데이터 백업 · 복원</div><p class="hint" style="margin-bottom:10px">데이터는 이 브라우저에만 저장돼요. 다른 PC로 옮기려면 백업 파일을 쓰세요</p><div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn primary" id="bk-out">백업 내려받기 (JSON)</button><button class="btn ghost" id="bk-in">백업 불러오기</button></div></div>');
 bk.querySelector("#bk-out").onclick=()=>{
  const a=document.createElement("a"); a.href="data:application/json;charset=utf-8,"+encodeURIComponent(JSON.stringify(S)); a.download="동선수출AI_백업_"+new Date().toISOString().slice(0,10)+".json"; a.click();
  toast("백업을 내려받았어요");
 };
 bk.querySelector("#bk-in").onclick=()=>{
  modal('<h3>백업 불러오기</h3><p class="m-body">백업 파일(JSON)을 메모장으로 열어 내용을 붙여 넣어 주세요. 지금 데이터는 덮어써져요.</p><div class="field"><textarea id="bk-t" rows="5" placeholder=\'{"v":2,...}\'></textarea></div><div class="m-btns"><button class="btn sub" onclick="closeModal()">취소</button><button class="btn primary" id="bk-go">불러오기</button></div>');
  $("#bk-go").onclick=()=>{
   try{
    const data=JSON.parse($("#bk-t").value);
    if(!data.v||!Array.isArray(data.drafts)) throw 0;
    const u=S.user; S=data; S.user=u; save(); closeModal(); toast("불러왔어요"); go("home");
   }catch(e){ toast("백업 내용이 올바르지 않아요", true); }
  };
 };
 v.appendChild(bk);
 const rs=h('<div class="card" style="margin-top:18px"><div class="sec-title">데모 초기화</div><p class="hint" style="margin-bottom:10px">이 브라우저에 저장된 데모 데이터를 처음 상태로 되돌려요</p><button class="btn danger-ghost" id="d-reset">처음부터 다시 하기</button></div>');
 rs.querySelector("#d-reset").onclick=()=>{
  modal('<h3>처음부터 다시 할까요?</h3><p class="m-body">이 브라우저의 데모 데이터(자료·사전·알림)가 모두 지워지고 처음 상태로 돌아가요. 되돌릴 수 없어요.</p><div class="m-btns"><button class="btn sub" onclick="closeModal()">취소</button><button class="btn danger-ghost" id="d-rgo">초기화</button></div>');
  $("#d-rgo").onclick=()=>{ const u=S.user; S=defaultState(); S.user=u; save(); closeModal(); toast("처음 상태로 돌아갔어요"); go("home"); };
 };
 v.appendChild(rs);
 v.querySelector("#d-new").onclick=()=>{
  modal('<h3>사전에 새 낱말 올리기</h3><div class="field"><label>한글</label><input id="dn-ko" placeholder="예: 흑미"></div><div class="field"><label>영문 고정 표기</label><input id="dn-en" placeholder="예: Black rice"></div><div class="field"><label>알레르겐인가요?</label><select id="dn-al"><option value="">아니요</option><option value="y">네 — 9대 알레르겐 해당</option></select></div><div class="m-btns"><button class="btn sub" onclick="closeModal()">취소</button><button class="btn primary" id="dn-go">올리기</button></div>');
  $("#dn-go").onclick=()=>{ const ko=$("#dn-ko").value.trim(), en=$("#dn-en").value.trim(); if(!ko||!en){toast("둘 다 채워 주세요",true);return;} S.dict.push({ko,en,allergen: $("#dn-al").value?en:null}); save(); closeModal(); toast("올렸어요"); render(); };
 };
 return v;
}

/* ---------- 알림 ---------- */
function viewAlerts(){
 const v=h('<div></div>');
 v.appendChild(h('<div class="topbar"><div><h2 class="page">알림</h2><p class="page-sub">밤 9시~아침 8시 알림은 아침에 모아 보내드려요 (실서비스는 알림톡)</p></div><div class="sp"></div><button class="btn ghost" id="al-read">모두 읽음</button></div>'));
 const c=h('<div class="card"></div>');
 if(S.log.length===0) c.appendChild(h('<p class="hint">알림이 없어요</p>'));
 S.log.slice(0,30).forEach(l=>{
  const r=h('<div class="list-row'+(l.to?" click":"")+'">'+(l.read?"":'<span class="dot-s wait"></span>')+'<div class="t"><b'+(l.read?' style="font-weight:400;color:var(--text-sub)"':"")+'>'+esc(l.t)+'</b><span>'+ago(l.at)+'</span></div>'+(l.to?'<span class="hint">열기 →</span>':"")+'</div>');
  if(l.to) r.onclick=()=>{ l.read=true; save(); go(l.to); };
  c.appendChild(r);
 });
 v.appendChild(c);
 v.querySelector("#al-read").onclick=()=>{ S.log.forEach(l=>l.read=true); save(); render(); };
 return v;
}

/* ---------- 시작 준비 (실사용 체크) ---------- */
function setupStat(){
 if(!S.setup) S.setup={};
 const items=[
  { k:"srv", auto:true, ok:!!getSrv(), t:"여러 기기에서 같이 쓰기", d:"구글 시트 서버 연결 — 대표님·이사님·휴대폰이 같은 데이터를 봐요", goTo:"dict", btn:"설정에서 연결" },
  { k:"ai", auto:true, ok:!!getKey(), t:"진짜 AI 연결", d:"API 키를 넣으면 작문류를 실제 Claude가 써요 (없어도 시뮬레이션으로 동작)", goTo:"dict", btn:"설정에서 키 넣기" },
  { k:"spec", auto:false, ok:!!S.setup.spec, t:"제품 규격서 실측값 입력", d:"패킹·FOB·영양의 가정값을 실제 규격서 값으로 바꿔요", goTo:"products", btn:"제품 정보 열기" },
  { k:"expert", auto:false, ok:!!S.setup.expert, t:"검수 전문가 확정", d:"식품 표시 전문가와 검수 일정·계약 시간을 확정해요", goTo:"dict", btn:"계정 관리 보기" },
  { k:"factory", auto:false, ok:!!S.setup.factory, t:"공장 저장값 실측 확인", d:"MOQ·납기·컨테이너 적재 가정값을 공장 실측으로 바꿔요", goTo:"dict", btn:"저장값 보기" }
 ];
 return { items, done: items.filter(i=>i.ok).length };
}
function viewSetup(){
 const v=h('<div></div>');
 const st=setupStat();
 v.appendChild(h('<div class="topbar"><div><h2 class="page">시작 준비</h2><p class="page-sub">실사용에 필요한 5가지 — 서버·AI 연결은 자동으로 확인돼요</p></div></div>'));
 v.appendChild(h('<div class="card" style="margin-bottom:18px"><div class="sec-title">준비 '+st.done+' / 5</div><div class="progressbar" style="height:10px"><i style="width:'+(st.done*20)+'%;animation:none"></i></div>'+
  (st.done===5?'<div class="notice ok" style="margin-top:12px"><b>실사용 준비가 끝났어요!</b><p>이제 매일 자료 만들기에서 시작하면 돼요</p></div>':'<p class="hint" style="margin-top:10px">순서는 상관없어요 — 하나씩 채우면 게이지가 차요. 가정값인 채로 써도 동작은 해요(숫자만 예시)</p>')+'</div>'));
 const c=h('<div class="card"></div>');
 st.items.forEach(it=>{
  const row=h('<div class="list-row" style="align-items:center"></div>');
  row.appendChild(h('<span class="pill" style="flex-shrink:0;'+(it.ok?"background:#E7F6EC;color:#1F5B3A":"background:#FDF1E7;color:#9A5B00")+'">'+(it.ok?"✓ 됐어요":(it.auto?"자동 확인":"할 일"))+'</span>'));
  row.appendChild(h('<div class="t"><b>'+it.t+'</b><span>'+it.d+'</span></div>'));
  const bb=h('<div style="display:flex;gap:8px;flex-shrink:0;flex-wrap:wrap"></div>');
  const g1=h('<button class="btn sub" style="padding:8px 12px">'+it.btn+'</button>'); g1.onclick=()=>go(it.goTo); bb.appendChild(g1);
  if(!it.auto){
   const tg=h('<button class="btn '+(it.ok?"ghost":"primary")+'" style="padding:8px 12px">'+(it.ok?"다시 할 일로":"됐어요 표시")+'</button>');
   tg.onclick=()=>{ S.setup[it.k]=!it.ok; save(); toast(it.ok?"다시 할 일로 돌렸어요":"됐어요로 표시했어요 — 수고하셨어요!"); render(); };
   bb.appendChild(tg);
  }
  row.appendChild(bb);
  c.appendChild(row);
 });
 v.appendChild(c);
 return v;
}

/* ---------- 바이어 관리 (개인정보 저장 안 함 — 회사 단위) ---------- */
const BUYER_STAGES=["접촉","샘플","협상","계약"];
function viewBuyers(){
 if(!S.buyers) S.buyers=[];
 const v=h('<div></div>');
 const tb=h('<div class="topbar"><div><h2 class="page">바이어</h2><p class="page-sub">회사 단위로만 기록해요 — 담당자 이름·연락처는 적지 않아요 (개인정보 원칙)</p></div><div class="sp"></div><button class="btn primary" id="b-new">+ 바이어 기록</button></div>');
 tb.querySelector("#b-new").onclick=()=>openBuyer(null);
 v.appendChild(tb);
 // 단계 요약
 const sum=h('<div class="tiles" style="grid-template-columns:repeat(4,1fr);margin-bottom:18px"></div>');
 BUYER_STAGES.forEach(s=>{
  const n=S.buyers.filter(b=>b.stage===s).length;
  sum.appendChild(h('<div class="card" style="margin:0;text-align:center;padding:14px"><b style="font-size:22px;color:var(--brand)">'+n+'</b><p class="hint" style="margin:2px 0 0">'+s+'</p></div>'));
 });
 v.appendChild(sum);
 const c=h('<div class="card"></div>');
 if(S.buyers.length===0){
  c.appendChild(h('<div style="text-align:center;padding:26px 0"><img src="assets/ic-box.png" style="width:64px;height:64px;border-radius:18px;margin:0 auto 10px"><b style="display:block">아직 기록한 바이어가 없어요</b><span class="hint">제안서·이메일을 보낸 회사를 기록하면 단계별로 관리돼요</span></div>'));
 }
 S.buyers.slice().reverse().forEach(b=>{
  const idx=BUYER_STAGES.indexOf(b.stage);
  const sentCnt=S.drafts.filter(d2=>d2.buyerId===b.id&&d2.status==="sent").length;
  const row=h('<div class="list-row" style="align-items:center"><div class="t" style="cursor:pointer"><b>'+esc(b.name)+' <span class="pill ctr" style="margin-left:4px">'+esc(b.ctr)+'</span> <span class="pill ctr">'+esc(b.type)+'</span></b><span>'+(sentCnt?'보낸 자료 '+sentCnt+'건 · ':"")+esc(b.note||"메모 없음")+' · '+ago(b.at)+'</span></div><span class="pill" style="flex-shrink:0;'+(b.stage==="계약"?"background:#E7F6EC;color:#1F5B3A":"background:var(--bg)")+'">'+esc(b.stage)+'</span><div class="bb" style="display:flex;gap:8px;flex-shrink:0"></div></div>');
  row.querySelector(".t").onclick=()=>openBuyer(b);
  const bb=row.querySelector(".bb");
  if(idx<BUYER_STAGES.length-1){
   const nx=h('<button class="btn sub" style="padding:8px 12px">'+BUYER_STAGES[idx+1]+' 단계로 →</button>');
   nx.onclick=()=>{
    modal('<h3>단계를 올릴까요?</h3><p class="m-body">'+esc(b.name)+' — '+esc(b.stage)+' → <b>'+BUYER_STAGES[idx+1]+'</b></p><div class="m-btns"><button class="btn sub" onclick="closeModal()">아니요</button><button class="btn primary" id="bs-go">네, 올릴게요</button></div>');
    $("#bs-go").onclick=()=>{ b.stage=BUYER_STAGES[idx+1]; b.at=Date.now(); notify("바이어 단계 — "+b.name+" → "+b.stage,"ok","buyers"); save(); closeModal(); toast("단계를 올렸어요"); render(); };
   };
   bb.appendChild(nx);
  }
  c.appendChild(row);
 });
 c.appendChild(h('<p class="hint" style="margin-top:10px">계약 단계가 되면 검수·성과의 분기 계약 금액에 직접 반영해요 · 발송 기록은 자료 화면에 남아요</p>'));
 v.appendChild(c);
 return v;
}
function openBuyer(b){
 const isNew=!b;
 modal('<h3>'+(isNew?"바이어 기록":"바이어 수정")+'</h3><p class="m-body">담당자 이름·이메일·전화는 적지 않아요 — 메일함에만 둬요 (개인정보 원칙)</p>'+
  '<div class="field"><label>회사 이름</label><input id="bu-n" value="'+(b?esc(b.name):"")+'" placeholder="예: H마트 구매팀 (회사 단위)"></div>'+
  '<div class="field"><label>나라</label><select id="bu-c"><option'+(b&&b.ctr==="미국"?" selected":"")+'>미국</option><option'+(b&&b.ctr==="베트남"?" selected":"")+'>베트남</option><option'+(b&&b.ctr==="기타"?" selected":"")+'>기타</option></select></div>'+
  '<div class="field"><label>유형</label><select id="bu-t"><option'+(b&&b.type==="유통"?" selected":"")+'>유통</option><option'+(b&&b.type==="리테일"?" selected":"")+'>리테일</option><option'+(b&&b.type==="급식"?" selected":"")+'>급식</option></select></div>'+
  '<div class="field"><label>단계</label><select id="bu-s">'+BUYER_STAGES.map(s=>'<option'+(b&&b.stage===s?" selected":"")+'>'+s+'</option>').join("")+'</select></div>'+
  '<div class="field"><label>메모 (선택)</label><textarea id="bu-m" rows="2" placeholder="예: 11월 샘플 발송, 12월 중 회신 예정">'+(b?esc(b.note||""):"")+'</textarea></div>'+
  (isNew?"":(function(){ const sd=S.drafts.filter(x=>x.buyerId===b.id);
   return sd.length? '<div class="sec-title" style="font-size:13px">이 회사에 보낸 자료 '+sd.length+'건</div>'+sd.map(x=>'<div class="list-row" style="padding:7px 0"><div class="t"><b style="font-size:13px">'+esc(draftName(x))+'</b><span>'+ago(x.history[x.history.length-1].at)+' · '+(x.replied?"회신 옴":"회신 대기")+'</span></div></div>').join("")
   : '<p class="hint" style="margin-bottom:8px">아직 이 회사로 기록된 발송이 없어요 — 발송할 때 "어느 바이어에게"를 고르면 여기 쌓여요</p>'; })())+
  '<div class="m-btns">'+(isNew?"":'<button class="btn danger-ghost" id="bu-del">지우기</button>')+'<button class="btn sub" onclick="closeModal()">취소</button><button class="btn primary" id="bu-go">'+(isNew?"기록":"저장")+'</button></div>');
 $("#bu-go").onclick=()=>{
  const name=$("#bu-n").value.trim(); if(!name){ toast("회사 이름을 적어 주세요", true); return; }
  if(/@|010-|\d{3}-\d{3,4}-\d{4}/.test(name+$("#bu-m").value)){ toast("이메일·전화번호는 적지 않아요 (개인정보 원칙)", true); return; }
  const data={ name, ctr:$("#bu-c").value, type:$("#bu-t").value, stage:$("#bu-s").value, note:$("#bu-m").value.trim(), at:Date.now() };
  if(isNew){ S.buyers.push(Object.assign({id:Date.now()},data)); } else Object.assign(b,data);
  save(); closeModal(); toast(isNew?"기록했어요":"저장했어요"); render();
 };
 const del=$("#bu-del");
 if(del) del.onclick=()=>{
  modal('<h3>지울까요?</h3><p class="m-body">'+esc(b.name)+' 기록이 지워져요. 되돌릴 수 없어요.</p><div class="m-btns"><button class="btn sub" onclick="closeModal()">아니요</button><button class="btn danger-ghost" id="bu-del2">네, 지울게요</button></div>');
  $("#bu-del2").onclick=()=>{ S.buyers=S.buyers.filter(x=>x.id!==b.id); save(); closeModal(); toast("지웠어요"); render(); };
 };
}

/* ---------- 수출 절차 체크리스트 ---------- */
function viewSteps(){
 if(!S.steps) S.steps={US:[],VN:[]};
 const v=h('<div></div>');
 v.appendChild(h('<div class="topbar"><div><h2 class="page">수출 절차</h2><p class="page-sub">나라별 일반 절차 — 한 번 끝낸 건 체크해 두면 다음 수출 때 빨라요</p></div></div>'));
 const tabs=h('<div class="tabs"><button class="tab on" data-c="US">미국</button><button class="tab" data-c="VN">베트남</button></div>');
 v.appendChild(tabs);
 const body=h('<div></div>'); v.appendChild(body);
 const paint=(ctr)=>{
  body.innerHTML="";
  const list=EXPORT_STEPS[ctr]; const done=S.steps[ctr]||[];
  const c=h('<div class="card"><div class="sec-title">'+(ctr==="US"?"미국":"베트남")+' — '+done.length+' / '+list.length+' 단계 완료</div><div class="progressbar" style="height:8px;margin-bottom:14px"><i style="width:'+Math.round(done.length/list.length*100)+'%;animation:none"></i></div></div>');
  list.forEach((s2,i)=>{
   const ok=done.includes(i);
   const row=h('<div class="list-row" style="align-items:center;cursor:pointer"><span class="chk" style="flex-shrink:0;width:26px;height:26px;border-radius:8px;border:2px solid '+(ok?"var(--brand)":"var(--border)")+';background:'+(ok?"var(--brand)":"transparent")+';color:#fff;display:flex;align-items:center;justify-content:center;font-size:14px">'+(ok?"✓":"")+'</span><div class="t"><b style="'+(ok?"opacity:.55":"")+'">'+(i+1)+'. '+esc(s2.t)+'</b><span>'+esc(s2.d)+'</span></div><span class="pill ctr" style="flex-shrink:0">'+esc(s2.who)+'</span></div>');
   row.onclick=()=>{ if(ok) S.steps[ctr]=done.filter(x=>x!==i); else S.steps[ctr]=done.concat([i]); save(); paint(ctr); };
   c.appendChild(row);
  });
  c.appendChild(h('<div class="notice info" style="margin-top:12px"><b>일반 절차 안내예요</b><p>통관 결과를 미리 보장하지 않아요(운영 원칙). 최종 확정은 관세사·전문가와 해요 — 라벨 단계는 자료 만들기에서 처리돼요</p></div>'));
  body.appendChild(c);
 };
 tabs.querySelectorAll(".tab").forEach(b2=>{ b2.onclick=()=>{ tabs.querySelectorAll(".tab").forEach(x=>x.classList.toggle("on",x===b2)); paint(b2.dataset.c); }; });
 paint("US");
 // 회사 서류 보관함 — 바이어가 달라는 서류·유효기한 관리
 v.appendChild(certsCard());
 return v;
}

/* ---------- 회사 서류 보관함 (유효기한 경고) ---------- */
function certsInit(){
 if(!S.certs) S.certs=[
  { id:1, name:"HACCP 인증서", where:"사무실 캐비닛 · 스캔본 구글 드라이브", exp:"2027-01-15", note:"유효기한은 가정값 — 실제 인증서로 바꿔요" },
  { id:2, name:"사업자등록증", where:"스캔본 구글 드라이브", exp:"", note:"" },
  { id:3, name:"스낵 제조 특허증", where:"사무실 캐비닛", exp:"", note:"" },
  { id:4, name:"시험성적서 (최근)", where:"시험기관 발급본 — 메일함", exp:"", note:"바이어마다 요구 항목이 달라요" }
 ];
}
function certDday(exp){
 if(!exp) return null;
 const d=Math.ceil((new Date(exp+"T00:00:00").getTime()-Date.now())/86400000);
 return isNaN(d)?null:d;
}
function certsExpiring(){ certsInit(); return S.certs.filter(c=>{ const d=certDday(c.exp); return d!==null && d<=60; }); }
function certsCard(){
 certsInit();
 const c=h('<div class="card" style="margin-top:18px"><div class="sec-title" style="display:flex;align-items:center"><span class="grow">회사 서류 보관함 — 바이어가 달라는 서류</span><button class="btn sub" id="ct-new" style="padding:8px 14px">+ 서류 기록</button></div><p class="hint" style="margin-bottom:8px">파일 자체는 저장하지 않아요 — 어디에 있는지와 유효기한만 기록해요. 기한이 다가오면 홈에 알려 드려요</p></div>');
 S.certs.forEach(ct=>{
  const dd=certDday(ct.exp);
  const pill = dd===null ? '<span class="pill ctr" style="flex-shrink:0">기한 없음</span>'
   : dd<0 ? '<span class="pill" style="flex-shrink:0;background:#FBEAE8;color:#A32C20">만료됨</span>'
   : dd<=30 ? '<span class="pill" style="flex-shrink:0;background:#FBEAE8;color:#A32C20">D-'+dd+'</span>'
   : dd<=60 ? '<span class="pill" style="flex-shrink:0;background:#FDF1E7;color:#9A5B00">D-'+dd+'</span>'
   : '<span class="pill" style="flex-shrink:0;background:#E7F6EC;color:#1F5B3A">D-'+dd+'</span>';
  const row=h('<div class="list-row click" style="align-items:center"><div class="t"><b>'+esc(ct.name)+'</b><span>'+esc(ct.where)+(ct.note?' · '+esc(ct.note):"")+'</span></div>'+pill+'</div>');
  row.onclick=()=>openCert(ct);
  c.appendChild(row);
 });
 c.querySelector("#ct-new").onclick=()=>openCert(null);
 return c;
}
function openCert(ct){
 const isNew=!ct;
 modal('<h3>'+(isNew?"서류 기록":"서류 수정")+'</h3>'+
  '<div class="field"><label>서류 이름</label><input id="ct-n" value="'+(ct?esc(ct.name):"")+'" placeholder="예: 할랄 인증서"></div>'+
  '<div class="field"><label>어디에 있나요</label><input id="ct-w" value="'+(ct?esc(ct.where):"")+'" placeholder="예: 사무실 캐비닛, 드라이브 폴더 이름"></div>'+
  '<div class="field"><label>유효기한 (없으면 비움)</label><input id="ct-e" type="date" value="'+(ct?esc(ct.exp||""):"")+'"></div>'+
  '<div class="field"><label>메모 (선택)</label><input id="ct-m" value="'+(ct?esc(ct.note||""):"")+'"></div>'+
  '<div class="m-btns">'+(isNew?"":'<button class="btn danger-ghost" id="ct-del">지우기</button>')+'<button class="btn sub" onclick="closeModal()">취소</button><button class="btn primary" id="ct-go">'+(isNew?"기록":"저장")+'</button></div>');
 $("#ct-go").onclick=()=>{
  const name=$("#ct-n").value.trim(); if(!name){ toast("서류 이름을 적어 주세요", true); return; }
  const data={ name, where:$("#ct-w").value.trim(), exp:$("#ct-e").value, note:$("#ct-m").value.trim() };
  if(isNew) S.certs.push(Object.assign({id:Date.now()},data)); else Object.assign(ct,data);
  save(); closeModal(); toast(isNew?"기록했어요":"저장했어요"); render();
 };
 const del=$("#ct-del");
 if(del) del.onclick=()=>{ S.certs=S.certs.filter(x=>x.id!==ct.id); save(); closeModal(); toast("지웠어요"); render(); };
}

/* ---------- 시작 ---------- */
window.go=go; window.toast=toast; window.closeModal=closeModal;
document.addEventListener("keydown",e=>{ if(e.key==="Escape") closeModal(); });
render();
if(getSrv()) srvPull(false); // 서버가 연결돼 있으면 열 때 한 번 받아와요 (더 새것일 때만 적용)
