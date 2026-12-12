/* PsycheLab app — renders curriculum, labs, quiz, glossary */
(function(){
"use strict";
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const esc = s => s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");

/* ---------- marquee ---------- */
const words = ["◎ Gestalt laws","⬤ Proximity · Similarity · Closure","🧠 Brain & body","🔦 Attention spotlight","🐢 System 1 vs 2","🪤 Cognitive biases","🎭 Five Factor Model","🔍 150 deep concepts","👥 Social psychology","🌱 Development","🏆 Mental health","🔬 Experiments"];
$("#marquee").innerHTML = (words.concat(words)).map(w=>`<span>${w}</span><span>✦</span>`).join("");

/* ---------- neural canvas ---------- */
(function(){
  const cv = $("#neural"); if(!cv) return;
  const ctx = cv.getContext("2d"); let W,H,nodes=[];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mouse = {x:-9999,y:-9999};
  const heroEl = cv.closest(".hero");
  if(heroEl){
    heroEl.addEventListener("pointermove",e=>{
      const r=cv.getBoundingClientRect(); mouse.x=e.clientX-r.left; mouse.y=e.clientY-r.top;
    });
    heroEl.addEventListener("pointerleave",()=>{mouse.x=-9999;mouse.y=-9999;});
  }
  function size(){
    W = cv.width = cv.offsetWidth; H = cv.height = cv.offsetHeight;
    const n = Math.min(80, Math.floor(W*H/24000));
    nodes = Array.from({length:n},()=>({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.4,vy:(Math.random()-.5)*.4,r:Math.random()*2.2+1,hue:Math.random()}));
  }
  function draw(){
    ctx.clearRect(0,0,W,H);
    for(const a of nodes){
      a.x+=a.vx; a.y+=a.vy;
      /* proximity to cursor: nearby dots drift together, like thoughts grouping */
      const md = Math.hypot(a.x-mouse.x,a.y-mouse.y);
      if(md<170 && md>1){ a.x += (mouse.x-a.x)*0.0035; a.y += (mouse.y-a.y)*0.0035; }
      if(a.x<0||a.x>W)a.vx*=-1; if(a.y<0||a.y>H)a.vy*=-1;
      ctx.beginPath(); ctx.arc(a.x,a.y,a.r,0,7);
      ctx.fillStyle = md<170 ? "rgba(242,183,5,.95)" : (a.hue<.14 ? "rgba(233,79,55,.8)" : "rgba(255,255,255,.55)");
      ctx.fill();
    }
    for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
      const a=nodes[i],b=nodes[j],d=Math.hypot(a.x-b.x,a.y-b.y);
      if(d<135){
        const nearMouse = Math.hypot(a.x-mouse.x,a.y-mouse.y)<180;
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
        ctx.strokeStyle = nearMouse ? `rgba(242,183,5,${(1-d/135)*.7})` : `rgba(167,159,208,${(1-d/135)*.32})`;
        ctx.lineWidth = nearMouse ? 1.6 : 1; ctx.stroke();
      }
    }
    if(!reduced) requestAnimationFrame(draw);
  }
  size(); draw(); addEventListener("resize",size);
})();

/* ---------- mastery progress + spaced repetition ---------- */
const KEY_V1="psychlab-progress-v1", KEY_V2="psychlab-mastery-v2";
const SRS_INTERVALS=[12*3600e3, 86400e3, 3*86400e3, 7*86400e3, 16*86400e3, 35*86400e3, 90*86400e3];
const SRS_LABELS=["12 hours","1 day","3 days","7 days","16 days","35 days","90 days"];
function loadMastery(){
  try{
    const raw=JSON.parse(localStorage.getItem(KEY_V2)||"null");
    if(raw) return {passedLessons:raw.passedLessons||[],readLessons:raw.readLessons||[],passedConcepts:raw.passedConcepts||[],srs:raw.srs||{},attempts:raw.attempts||{}};
  }catch(e){}
  let read=[];
  try{ read=JSON.parse(localStorage.getItem(KEY_V1)||"[]"); }catch(e){}
  return {passedLessons:[],readLessons:read,passedConcepts:[],srs:{},attempts:{}};
}
const MASTERY=loadMastery();
let passedL=new Set(MASTERY.passedLessons), readL=new Set(MASTERY.readLessons), passedC=new Set(MASTERY.passedConcepts);
let srsStore=MASTERY.srs, attemptsStore=MASTERY.attempts;
const ALL_LESSONS = MODULES.flatMap(m=>m.lessons.map(l=>({...l,module:m})));
function saveMastery(){
  localStorage.setItem(KEY_V2, JSON.stringify({passedLessons:[...passedL],readLessons:[...readL],passedConcepts:[...passedC],srs:srsStore,attempts:attemptsStore}));
}
function srsKey(kind,id){ return kind+":"+id; }
function recordSRS(kind,id,passedAll){
  const k=srsKey(kind,id);
  attemptsStore[k]=(attemptsStore[k]||0)+1;
  const now=Date.now();
  if(passedAll){
    const e=srsStore[k]||{stage:-1,reps:0,lapses:0};
    e.stage=Math.min(SRS_INTERVALS.length-1,e.stage+1);
    e.due=now+SRS_INTERVALS[e.stage]; e.last=now; e.reps=(e.reps||0)+1;
    srsStore[k]=e;
  }else{
    const e=srsStore[k];
    if(e){ e.stage=0; e.due=now+SRS_INTERVALS[0]; e.last=now; e.lapses=(e.lapses||0)+1; }
  }
  saveMastery();
}
function srsInfo(kind,id){ return srsStore[srsKey(kind,id)]||null; }
function isDue(kind,id){ const e=srsInfo(kind,id); return !!e && e.due<=Date.now(); }
function humanUntil(ts){
  const d=ts-Date.now();
  if(d<=0) return "due now";
  const m=Math.round(d/60000);
  if(m<60) return "in "+m+" min";
  const h=Math.round(d/3600000);
  if(h<48) return "in "+h+" h";
  return "in "+Math.round(h/24)+" d";
}
function humanOverdue(ts){
  const d=Date.now()-ts;
  if(d<3600000) return Math.max(1,Math.round(d/60000))+" min overdue";
  if(d<48*3600000) return Math.round(d/3600000)+" h overdue";
  return Math.round(d/86400000)+" d overdue";
}
function lessonFrontierIdx(){ const i=ALL_LESSONS.findIndex(l=>!passedL.has(l.id)); return i<0?ALL_LESSONS.length:i; }
function isLessonUnlocked(idx){
  const l=ALL_LESSONS[idx]; if(!l) return false;
  return passedL.has(l.id)||readL.has(l.id)||idx===lessonFrontierIdx();
}
function conceptFrontierIdx(){ if(typeof CONCEPTS==="undefined") return 0; const i=CONCEPTS.findIndex((c,j)=>!passedC.has(j)); return i<0?CONCEPTS.length:i; }
function isConceptUnlocked(i){ return passedC.has(i)||i===conceptFrontierIdx(); }
function showLockMsg(text){
  const el=$("#lockMsg"); if(!el) return;
  el.hidden=false; el.textContent=text;
  el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake");
  el.scrollIntoView({behavior:"smooth",block:"center"});
}
function refreshProgress(){
  const pct = Math.round(passedL.size/ALL_LESSONS.length*100);
  $("#chipPct").textContent = pct+"%";
  $("#chipBar").style.width = pct+"%";
  const cTxt = (typeof CONCEPTS!=="undefined") ? ` · ${passedC.size}/${CONCEPTS.length} concepts mastered` : "";
  $("#pathProgress").textContent = `${passedL.size} of ${ALL_LESSONS.length} lessons mastered at 100% (${pct}%) · ${readL.size} read before testing existed${cTxt}` + (passedL.size===ALL_LESSONS.length ? " — 🏆 Course complete, hero!" : "");
  if(typeof renderReviews==="function") renderReviews();
}

/* ---------- generic mastery quiz widget ---------- */
function seededShuffle(arr, seedStr){
  let h=2166136261;
  for(let i=0;i<seedStr.length;i++){ h^=seedStr.charCodeAt(i); h=Math.imul(h,16777619); }
  let s=h>>>0;
  const rnd=()=>{ s=(s*1664525+1013904223)>>>0; return s/4294967296; };
  const a=arr.slice();
  for(let i=a.length-1;i>0;i--){ const j=Math.floor(rnd()*(i+1)); const t=a[i]; a[i]=a[j]; a[j]=t; }
  return a;
}
function normalizeQ(q, seedStr){
  const opts=q[1].map((t,i)=>({t:t,correct:i===q[2]}));
  const sh=seededShuffle(opts, seedStr+"|"+q[0]);
  return {q:q[0], opts:sh.map(o=>o.t), a:sh.findIndex(o=>o.correct), why:q[3]};
}
function mountQuiz(container, questions, onDone){
  if(!container) return;
  let answered=0, correctCount=0, finished=false;
  container.innerHTML=questions.map((qq,qi)=>`
    <div class="mq" data-mq="${qi}">
      <p class="mq-q"><b>Q${qi+1}.</b> ${esc(qq.q)}</p>
      <div class="mq-opts">${qq.opts.map((o,oi)=>`<button type="button" class="mq-opt" data-oi="${oi}">${"ABCD"[oi]} · ${esc(o)}</button>`).join("")}</div>
      <p class="mq-why" hidden></p>
    </div>`).join("");
  container.querySelectorAll(".mq").forEach((box,qi)=>{
    const qq=questions[qi];
    box.querySelectorAll(".mq-opt").forEach(btn=>btn.addEventListener("click",()=>{
      if(box.dataset.locked||finished) return;
      box.dataset.locked="1";
      const pick=+btn.dataset.oi, isRight=pick===qq.a;
      box.querySelectorAll(".mq-opt").forEach((b,bi)=>{
        b.disabled=true;
        if(bi===qq.a) b.classList.add("correct");
        else if(bi===pick) b.classList.add("wrong");
      });
      const why=box.querySelector(".mq-why");
      why.hidden=false;
      why.className="mq-why "+(isRight?"ok":"bad");
      why.innerHTML=`<strong>${isRight?"✓ Correct.":"✗ Not quite."}</strong> ${esc(qq.why)}`;
      answered++; if(isRight) correctCount++;
      if(answered===questions.length){
        finished=true;
        const wrapEl=container.closest("[data-quizwrap]");
        const resultEl=wrapEl ? (wrapEl.querySelector("[data-quiz-result]")||wrapEl.querySelector("[data-cquiz-result]")) : null;
        if(onDone) onDone(correctCount===questions.length, resultEl, correctCount, questions.length);
      }
    }));
  });
}
function srsStatusText(kind,id){
  const e=srsInfo(kind,id);
  if(!e) return "";
  if(e.due<=Date.now()) return `🔁 Review due now (${humanOverdue(e.due)}) — pass to push it out to ${SRS_LABELS[Math.min(6,e.stage+1)]}.`;
  return `✓ Mastered · next review ${humanUntil(e.due)} (stage ${e.stage+1}/7). Retaking now still counts as a rep.`;
}

/* ---------- modules + search ---------- */
let activeLessonId = null;
function renderModules(filter=""){
  const f = filter.trim().toLowerCase();
  const frontier = lessonFrontierIdx();
  $("#modules").innerHTML = MODULES.map(m=>{
    const lessons = m.lessons.filter(l=>!f || (l.title+" "+l.intro+" "+m.title).toLowerCase().includes(f));
    if(f && !lessons.length) return "";
    const mDone = m.lessons.filter(l=>passedL.has(l.id)).length;
    const pct = Math.round(mDone/m.lessons.length*100);
    const cards = lessons.map(l=>{
      const gi=ALL_LESSONS.findIndex(x=>x.id===l.id);
      const locked=!isLessonUnlocked(gi);
      const status = passedL.has(l.id) ? "✓ Mastered 100%" : readL.has(l.id) ? "✓ Read — pass quiz" : locked ? "🔒 Locked" : "○ Open";
      return `
      <button type="button" class="lesson-card ${l.id===activeLessonId?"active":""} ${locked?"locked":""}" data-lesson="${l.id}" ${locked?`aria-disabled="true" title="Pass the current lesson quiz at 100% to unlock"`:""}>
        <span class="l-top"><span>Lesson ${l.id} · ${l.mins} min</span><span class="${passedL.has(l.id)?"l-done":""}">${status}</span></span>
        <span class="l-title">${esc(l.title)}</span>
        <span class="l-intro">${esc(l.intro)}</span>
      </button>`;}).join("");
    return `<section class="module">
      <div class="module-head" style="border-left-color:${m.color}">
        <span class="module-num">${m.num}</span>
        <span class="module-icon">${m.icon}</span>
        <div><h3>${esc(m.title)}</h3><p>${esc(m.subtitle)}</p></div>
        <span class="module-prog">${mDone}/${m.lessons.length} mastered<br><span class="module-tag" style="background:${m.color};margin-left:0">${esc(m.tag)}</span></span>
      </div>
      <div class="module-bar"><i style="width:${pct}%;background:${m.color}"></i></div>
      <div class="lessons">${cards}</div>
    </section>`;
  }).join("") || `<p class="no-results">No lessons match “${esc(filter)}”. Try “memory”, “bias” or “brain”.</p>`;
  $$("[data-lesson]").forEach(b=>b.addEventListener("click",()=>{
    const id=b.dataset.lesson; const gi=ALL_LESSONS.findIndex(x=>x.id===id);
    if(!isLessonUnlocked(gi)){
      const fr=ALL_LESSONS[lessonFrontierIdx()];
      showLockMsg(`🔒 Lesson ${id} is locked. Pass the Knowledge Check for Lesson ${fr?fr.id:"—"} (${esc(fr?fr.title:"")}) at 100% to unlock the next lesson.`);
      b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake");
      return;
    }
    openLesson(id,true);
  }));
}
$("#lessonSearch").addEventListener("input",e=>renderModules(e.target.value));

/* ---------- lesson reader ---------- */
function openLesson(id, scroll){
  const idx = ALL_LESSONS.findIndex(l=>l.id===id); if(idx<0) return;
  if(!isLessonUnlocked(idx)){
    const fr=ALL_LESSONS[lessonFrontierIdx()];
    showLockMsg(`🔒 Lesson ${id} is locked. Pass the Knowledge Check for Lesson ${fr?fr.id:"—"} at 100% first — that's the rule that unlocks the next lesson.`);
    return;
  }
  const l = ALL_LESSONS[idx]; activeLessonId = id;
  const isPassed = passedL.has(id);
  const lqs = (typeof LESSON_QUIZ!=="undefined" && LESSON_QUIZ[id]) ? LESSON_QUIZ[id].map(q=>normalizeQ(q,"L"+id)) : [];
  $("#reader").innerHTML = `
    <div class="reader-head">
      <div>
        <p class="reader-kicker" style="color:${l.module.color}">Module ${l.module.num} · ${esc(l.module.title)} · Lesson ${l.id} · ${l.mins} min</p>
        <h3>${esc(l.title)}</h3>
        <p class="intro">${esc(l.intro)}</p>
      </div>
      <span class="mastery-pill ${isPassed?"passed":""}" id="masteryPill">${isPassed?"✓ Mastered at 100%":"🔒 Next lesson locked until 100%"}</span>
    </div>
    ${l.body.map(p=>`<p class="body">${p}</p>`).join("")}
    <div class="reader-grid">
      <div class="mini-card example"><h4>🌍 Real-life example</h4><p>${l.example}</p></div>
      <div class="mini-card try"><h4>✋ Try it (2 minutes)</h4><p>${l.tryIt}</p></div>
    </div>
    <div class="mini-card myth"><h4>🕵️ Myth vs fact</h4><p><strong>Myth:</strong> ${esc(l.myth)}<br><strong>Fact:</strong> ${esc(l.fact)}</p></div>
    <h4 style="margin:22px 0 0;font-family:'Space Grotesk'">🔑 Key terms</h4>
    <div class="terms">${l.terms.map(t=>`<span class="term-chip"><b>${esc(t[0])}</b> — ${esc(t[1])}</span>`).join("")}</div>

    <div class="mastery-box" id="lessonQuizBox" data-quizwrap>
      <h4>✍️ Knowledge Check — score 100% to unlock the next lesson</h4>
      <p class="tiny" style="margin:0 0 4px">First click on each question counts · all ${lqs.length} must be correct. ${isPassed?("<strong>Review mode:</strong> "+esc(srsStatusText("L",id))):"Miss one and you'll review the lesson and retry — the next lesson stays locked until it's perfect."}</p>
      <div data-quiz="lesson"></div>
      <div class="mastery-result" data-quiz-result></div>
    </div>

    <div class="reader-actions">
      <button type="button" class="btn btn-nav btn-small" id="prevBtn" ${idx===0?"disabled":""}>← Previous</button>
      <span class="spacer"></span>
      <button type="button" class="btn btn-nav btn-small" id="nextBtn" ${idx===ALL_LESSONS.length-1||!isPassed?"disabled":""} title="${isPassed?"":"Score 100% on the Knowledge Check to unlock"}">${idx===ALL_LESSONS.length-1?"🏆 Final lesson":"Next lesson →"}</button>
    </div>`;
  const mountLessonQuiz=()=>{
    mountQuiz($("#reader").querySelector('[data-quiz="lesson"]'), lqs, (allRight, resultEl)=>{
      recordSRS("L", id, allRight);
      if(allRight){
        passedL.add(id);
        saveMastery(); refreshProgress(); renderModules($("#lessonSearch").value);
        const pill=$("#masteryPill"); if(pill){ pill.textContent="✓ Mastered at 100%"; pill.classList.add("passed"); }
        const next=$("#nextBtn"); if(next && idx<ALL_LESSONS.length-1){ next.disabled=false; next.title=""; }
        if(resultEl) resultEl.innerHTML=`<div class="pass-banner"><b>🏆 100% — lesson mastered!</b> Next lesson unlocked. First spaced review scheduled ${humanUntil((srsInfo("L",id)||{}).due||Date.now())} — the forgetting curve, beaten on schedule.${idx<ALL_LESSONS.length-1?` <button type="button" class="btn btn-small btn-primary" id="passNextBtn" style="margin-left:10px">Next lesson →</button>`:""}</div>`;
        const nb=$("#passNextBtn"); if(nb) nb.addEventListener("click",()=>openLesson(ALL_LESSONS[idx+1].id,true));
      }else{
        if(!isPassed){ const next=$("#nextBtn"); if(next) next.disabled=true; }
        if(resultEl) resultEl.innerHTML=`<div class="fail-banner"><b>Not yet — ${""}the next lesson stays locked.</b> Re-read the lesson above (especially the highlighted example/myth), then retry until it's perfect. <button type="button" class="btn btn-small" id="retryLessonBtn" style="margin-left:10px">📖 Review lesson & retry</button></div>`;
        const rb=$("#retryLessonBtn"); if(rb) rb.addEventListener("click",()=>{ openLesson(id,false); const r=$("#reader"); if(r) r.scrollIntoView({behavior:"smooth",block:"start"}); });
      }
      renderReviews();
    });
  };
  mountLessonQuiz();
  const prev=$("#prevBtn"), next=$("#nextBtn");
  if(prev) prev.addEventListener("click",()=>openLesson(ALL_LESSONS[idx-1].id,true));
  if(next) next.addEventListener("click",()=>{ if(passedL.has(id)) openLesson(ALL_LESSONS[idx+1].id,true); });
  renderModules($("#lessonSearch").value);
  if(scroll) $("#lesson").scrollIntoView({behavior:"smooth",block:"start"});
}

/* ---------- brain explorer ---------- */
const REGION_PATHS = {
  frontal:"M62 92 C70 40 140 22 188 52 C206 64 210 92 196 116 C176 148 120 150 92 132 C68 118 56 116 62 92 Z",
  parietal:"M206 56 C244 36 292 52 306 92 C314 118 300 142 272 150 C240 158 210 140 200 112 C196 90 196 66 206 56 Z",
  temporal:"M118 170 C160 156 224 164 252 192 C264 216 246 242 210 248 L140 240 C112 226 102 190 118 170 Z",
  occipital:"M314 96 C352 108 372 146 360 184 C350 214 318 228 292 214 C268 202 262 172 274 146 C284 118 296 92 314 96 Z",
  cerebellum:"M268 238 C300 228 338 240 346 268 C352 292 330 310 298 308 C272 306 254 262 268 238 Z",
  amygdala:"M196 196 m-16 0 a16 16 0 1 0 32 0 a16 16 0 1 0 -32 0",
  hippo:"M170 224 C186 210 214 212 226 228 C232 242 218 254 198 252 C178 250 160 238 170 224 Z"
};
let activeRegion = "frontal";
function renderBrain(){
  const svg = $("#brainSvg");
  const outline = "M120 44 C80 60 52 100 60 142 C36 172 40 214 68 238 C76 278 116 300 158 292 C196 318 252 314 282 288 C326 296 366 268 372 228 C398 200 398 152 372 126 C372 78 328 46 282 56 C252 28 196 22 158 44 C144 36 132 38 120 44 Z";
  svg.innerHTML = `
    <path d="${outline}" fill="#241f45" stroke="rgba(255,255,255,.25)" stroke-width="2"/>
    ${BRAIN_REGIONS.map(r=>`
      <path class="brain-region ${r.id===activeRegion?"":"dim"}" data-region="${r.id}" d="${REGION_PATHS[r.id]}"
        fill="${r.color}" fill-opacity="${r.id===activeRegion?0.95:0.55}" stroke="#fff" stroke-width="2.5">
        <title>${esc(r.name)}</title></path>
      <text x="${{frontal:128,parietal:252,temporal:182,occipital:316,cerebellum:304,amygdala:196,hippo:198}[r.id]}"
        y="${{frontal:96,parietal:100,temporal:208,occipital:162,cerebellum:274,amygdala:201,hippo:236}[r.id]}"
        text-anchor="middle" fill="#12101f" font-size="12" font-weight="700" pointer-events="none"
        font-family="Space Grotesk">${esc(r.name.split(" ")[0])}</text>`).join("")}
    <text x="230" y="338" text-anchor="middle" fill="#8f89b8" font-size="12">Stylised side view — tap a region</text>`;
  svg.querySelectorAll("[data-region]").forEach(p=>p.addEventListener("click",()=>{activeRegion=p.dataset.region;renderBrain();}));
  $("#regionList").innerHTML = BRAIN_REGIONS.map(r=>`<button type="button" class="region-btn ${r.id===activeRegion?"active":""}" data-rbtn="${r.id}" style="${r.id===activeRegion?`background:${r.color}`:""}">${esc(r.name)}</button>`).join("");
  $$("[data-rbtn]").forEach(b=>b.addEventListener("click",()=>{activeRegion=b.dataset.rbtn;renderBrain();}));
  const r = BRAIN_REGIONS.find(x=>x.id===activeRegion);
  $("#regionCard").innerHTML = `<p class="reader-kicker" style="color:${r.color}">● Brain region</p><h3>${esc(r.name)}</h3><p class="job">${esc(r.job)}</p><p class="try">✋ Feel it: ${esc(r.try)}</p><div class="fact">💡 ${esc(r.fact)}</div>`;
}

/* ---------- OCEAN lab ---------- */
const oceanState = {O:65,C:60,E:55,A:70,N:45};
function radarPoint(i,val){
  const cx=160,cy=160,R=112,ang=(-90+i*72)*Math.PI/180;
  return [cx+R*val/100*Math.cos(ang), cy+R*val/100*Math.sin(ang)];
}
function renderRadar(){
  const grid=[25,50,75,100].map(lv=>`<polygon points="${OCEAN.map((_,i)=>radarPoint(i,lv).join(",")).join(" ")}" fill="none" stroke="rgba(255,255,255,.18)"/>`).join("");
  const axes=OCEAN.map((t,i)=>{const [x,y]=radarPoint(i,100);return `<line x1="160" y1="160" x2="${x}" y2="${y}" stroke="rgba(255,255,255,.18)"/><text x="${160+128*Math.cos((-90+i*72)*Math.PI/180)}" y="${160+128*Math.sin((-90+i*72)*Math.PI/180)+5}" text-anchor="middle" fill="#fff" font-weight="700" font-size="15" font-family="Space Grotesk">${t.key}</text>`;}).join("");
  const poly=OCEAN.map((t,i)=>radarPoint(i,oceanState[t.key]).join(",")).join(" ");
  const dots=OCEAN.map((t,i)=>{const [x,y]=radarPoint(i,oceanState[t.key]);return `<circle cx="${x}" cy="${y}" r="6" fill="${t.color}" stroke="#fff" stroke-width="2"/>`;}).join("");
  $("#radar").innerHTML = `${grid}${axes}<polygon points="${poly}" fill="rgba(139,124,246,.45)" stroke="#ffd166" stroke-width="2.5"/>${dots}`;
  const sorted=[...OCEAN].sort((a,b)=>oceanState[b.key]-oceanState[a.key]);
  const top=sorted[0], low=sorted[sorted.length-1];
  $("#oceanSummary").innerHTML = `Strongest signal: <b>${top.icon} ${top.name} (${oceanState[top.key]})</b> · Softest: <b>${low.name} (${oceanState[low.key]})</b>.<br>Read the five cards below — your pattern is the combination, not any single score.`;
  updateOceanSpecs();
}
function updateOceanSpecs(){
  $$("[data-specmark]").forEach(m=>{ m.style.left = oceanState[m.dataset.specmark]+"%"; const v=document.querySelector(`[data-specval="${m.dataset.specmark}"]`); if(v) v.textContent=oceanState[m.dataset.specmark]; });
}
function renderSliders(){
  $("#sliders").innerHTML = OCEAN.map(t=>`
    <div class="slider-row">
      <div class="slider-label"><span>${t.icon} ${t.name}</span><span class="val" id="val-${t.key}">${oceanState[t.key]}</span></div>
      <input type="range" min="0" max="100" value="${oceanState[t.key]}" data-ocean="${t.key}" aria-label="${esc(t.name)} slider">
    </div>`).join("");
  $$("[data-ocean]").forEach(s=>s.addEventListener("input",()=>{
    oceanState[s.dataset.ocean]=+s.value;
    $("#val-"+s.dataset.ocean).textContent=s.value; renderRadar();
  }));
}
function renderOceanTraits(){
  $("#oceanTraits").innerHTML = OCEAN.map(t=>`
    <article class="ocean-trait" style="border-top-color:${t.color}">
      <div class="letter" style="color:${t.color}">${t.key}</div>
      <h4>${t.icon} ${esc(t.name)}</h4>
      <p class="tag">${esc(t.tagline)}</p>
      <div class="trait-spec"><span>LOW</span><div class="spec-track" style="background:linear-gradient(90deg,#e8e4f5,${t.color})"><i data-specmark="${t.key}" style="left:${oceanState[t.key]}%"></i></div><span>HIGH · <span data-specval="${t.key}">${oceanState[t.key]}</span></span></div>
      <h5 style="color:${t.color}">When high</h5><ul>${t.high.map(x=>`<li>${x}</li>`).join("")}</ul>
      <h5 style="color:${t.color}">When low</h5><ul>${t.low.map(x=>`<li>${x}</li>`).join("")}</ul>
      <h5>Facets (NEO-PI-R)</h5><div class="facet-chips">${t.facets.split("·").map(f=>`<span class="facet-chip">${esc(f.trim())}</span>`).join("")}</div>
      <h5>What it predicts</h5><p class="predicts">${esc(t.predicts)}</p>
    </article>`).join("");
}
$("#oceanPreset").addEventListener("click",()=>{
  OCEAN.forEach(t=>oceanState[t.key]=Math.round(15+Math.random()*70));
  renderSliders(); renderRadar();
});
$("#oceanReset").addEventListener("click",()=>{
  Object.keys(oceanState).forEach(k=>oceanState[k]=50);
  renderSliders(); renderRadar();
});
$("#oceanCopy").addEventListener("click",async()=>{
  const txt = "My Five Factor (OCEAN) sketch — PsycheLab:\n" + OCEAN.map(t=>`${t.icon} ${t.name}: ${oceanState[t.key]}/100`).join("\n");
  try{ await navigator.clipboard.writeText(txt); $("#copyMsg").textContent="✓ Copied! Paste it anywhere to compare profiles."; }
  catch(e){ $("#copyMsg").textContent = txt; }
});

/* ---------- biases ---------- */
const cats=["All",...new Set(BIASES.map(b=>b.cat))];
let biasCat="All";
$("#biasChips").innerHTML = cats.map(c=>`<button type="button" class="chip ${c==="All"?"active":""}" data-cat="${c}">${c}</button>`).join("");
$$("#biasChips .chip").forEach(ch=>ch.addEventListener("click",()=>{
  biasCat=ch.dataset.cat;
  $$("#biasChips .chip").forEach(c=>c.classList.toggle("active",c.dataset.cat===biasCat));
  renderBiases();
}));
function renderBiases(){
  const list=BIASES.filter(b=>biasCat==="All"||b.cat===biasCat);
  $("#biasGrid").innerHTML=list.map(b=>{
    const i=BIASES.indexOf(b);
    return `<button type="button" class="bias-card" data-bias="${i}">
      ${b.hot?'<span class="hot-badge">★ ESSENTIAL</span>':""}
      <span class="bias-icon">${b.icon}</span><h3>${esc(b.name)}</h3><p>${esc(b.def)}</p>
      <span class="bias-cat">${esc(b.cat)}</span></button>`;
  }).join("");
  $$("[data-bias]").forEach(c=>c.addEventListener("click",()=>openBias(+c.dataset.bias)));
}
function openBias(i){
  const b=BIASES[i];
  $("#biasModalBody").innerHTML=`
    <span class="bias-icon" style="font-size:2.2rem">${b.icon}</span>
    <h3>${esc(b.name)}</h3><p class="bias-cat">${esc(b.cat)}</p>
    <p style="margin-top:14px">${esc(b.def)}</p>
    <div class="mini-card example" style="margin-top:14px"><h4>🌍 Example</h4><p>${esc(b.ex)}</p></div>
    <div class="fix"><b>🛠️ Antidote:</b> ${esc(b.fix)}</div>`;
  $("#biasModal").hidden=false;
}
$("#biasClose").addEventListener("click",()=>$("#biasModal").hidden=true);
$("#biasModal").addEventListener("click",e=>{if(e.target.id==="biasModal")$("#biasModal").hidden=true;});
addEventListener("keydown",e=>{if(e.key==="Escape")$("#biasModal").hidden=true;});

/* ---------- experiments ---------- */
$("#timeline").innerHTML = EXPERIMENTS.map(e=>`
  <article class="exp-card">
    <span class="exp-year">${esc(e.year)}</span>
    <h3>${esc(e.name)}</h3><p class="exp-who">${esc(e.who)}</p>
    <p>${esc(e.what)}</p><p class="so">→ ${esc(e.so)}</p>
    <div class="exp-ethic">⚖️ <b>Ethics lens:</b> ${esc(e.ethic)}</div>
  </article>`).join("");

/* ---------- quiz ---------- */
let qi=0, qScore=0, qAnswered=false;
function renderQuiz(){
  const box=$("#quizCard");
  if(qi>=BIAS_QUIZ.length){
    const verdict = qScore>=7?"🏆 Bias detective — outstanding. The traps are nervous around you.":qScore>=5?"👏 Strong. Review the theory cards, then try for 7+.":qScore>=3?"🌱 Good start — the bias cards above will sharpen your radar.":"🔍 Every detective starts somewhere. Revisit Module 06, then retry!";
    box.innerHTML=`<div class="quiz-result"><div class="score">${qScore}/${BIAS_QUIZ.length}</div><p style="font-size:1.1rem">${verdict}</p>
      <div class="quiz-actions" style="justify-content:center"><button type="button" class="btn btn-primary" id="quizRestart">↺ Play again</button><a class="btn btn-ghost dark-ghost" href="#biases">Review the 24 biases</a></div></div>`;
    $("#quizRestart").addEventListener("click",()=>{qi=0;qScore=0;qAnswered=false;renderQuiz();});
    return;
  }
  const q=BIAS_QUIZ[qi];
  box.innerHTML=`
    <div class="quiz-meta"><span>Question ${qi+1} of ${BIAS_QUIZ.length}</span><span>Score: ${qScore}</span></div>
    <p class="quiz-q">${esc(q.q)}</p>
    <div class="quiz-opts">${q.opts.map((o,i)=>`<button type="button" class="quiz-opt" data-opt="${i}">${"ABCD"[i]} · ${esc(o)}</button>`).join("")}</div>
    <div id="quizWhy"></div>
    <div class="quiz-actions"><button type="button" class="btn btn-primary" id="quizNext" hidden>${qi===BIAS_QUIZ.length-1?"See my result →":"Next question →"}</button></div>`;
  $$(".quiz-opt").forEach(btn=>btn.addEventListener("click",()=>{
    if(qAnswered) return; qAnswered=true;
    const pick=+btn.dataset.opt, correct=pick===q.a;
    if(correct) qScore++;
    $$(".quiz-opt").forEach((b,i)=>{
      b.disabled=true;
      if(i===q.a)b.classList.add("correct"); else if(i===pick)b.classList.add("wrong");
    });
    $("#quizWhy").innerHTML=`<div class="quiz-why"><p><strong>${correct?"✓ Correct!":"✗ Not quite."}</strong> ${esc(q.why)}</p></div>`;
    const nx=$("#quizNext"); nx.hidden=false;
    nx.addEventListener("click",()=>{qi++;qAnswered=false;renderQuiz();});
  }));
}

/* ---------- glossary ---------- */
function renderGlossary(f=""){
  const q=f.trim().toLowerCase();
  const list=GLOSSARY.filter(g=>!q||(g[0]+" "+g[1]).toLowerCase().includes(q));
  $("#glossaryGrid").innerHTML=list.map(g=>`<div class="gloss-card"><b>${esc(g[0])}</b><p>${esc(g[1])}</p></div>`).join("")||`<p>No terms match. Try “memory”.</p>`;
}
$("#glossarySearch").addEventListener("input",e=>renderGlossary(e.target.value));

/* ---------- gestalt playground ---------- */
const G_CIRC=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const G_SQ=(x,y,s,f)=>`<rect x="${x-s/2}" y="${y-s/2}" width="${s}" height="${s}" rx="3" fill="${f}"/>`;
const G_INK="#252038", G_RED="#e94f37", G_BLUE="#2b50aa", G_MUST="#f2b705", G_TEAL="#0e9a7b";

const G_RENDER = {
  proximity(on){
    let dots="";
    if(on){ [62,160,258].forEach(cx=>{ [-20,0,20].forEach(dx=>{ [42,85,128].forEach(y=>{ dots+=G_CIRC(cx+dx,y,8,G_INK); }); }); }); }
    else { for(let i=0;i<8;i++) for(let j=0;j<4;j++) dots+=G_CIRC(32+i*37,30+j*38,8,G_INK); }
    return `<svg viewBox="0 0 320 165" role="img" aria-label="Proximity demo: dots grouped in clusters or spaced evenly">${dots}</svg>`;
  },
  similarity(on){
    let s="";
    for(let i=0;i<5;i++) for(let j=0;j<4;j++){
      const x=42+i*60, y=30+j*44, isCirc=(i+j)%2===0;
      const fill = on ? (isCirc?G_RED:"#9a94b5") : G_INK;
      s += isCirc ? G_CIRC(x,y,13,fill) : G_SQ(x,y,24,fill);
    }
    return `<svg viewBox="0 0 320 190" role="img" aria-label="Similarity demo: circles and squares grouped by shape">${s}</svg>`;
  },
  closure(on){
    const pac = `<path d="M160 45 L182 76 A38 38 0 1 0 138 76 Z" fill="${G_INK}"/>
      <path d="M95 135 L132 142 A38 38 0 1 1 114 102 Z" fill="${G_INK}"/>
      <path d="M225 135 L188 142 A38 38 0 1 0 206 102 Z" fill="${G_INK}"/>`;
    const guide = on ? "" : `<polygon points="160,45 95,135 225,135" fill="rgba(233,79,55,.10)" stroke="${G_RED}" stroke-width="3" stroke-dasharray="8 7"/>
      <text x="160" y="200" text-anchor="middle" font-size="13" font-weight="700" fill="${G_RED}" font-family="Space Grotesk">← the triangle that isn't drawn</text>`;
    return `<svg viewBox="0 0 320 212" role="img" aria-label="Closure demo: illusory triangle formed by three pac-man shapes">${pac}${guide}</svg>`;
  },
  continuity(on){
    const col=(active)=> on ? (active?G_RED:"rgba(37,32,56,.22)") : G_INK;
    const w=(active)=> (on&&active)?9:5;
    return `<svg viewBox="0 0 320 190" fill="none" role="img" aria-label="Continuity demo: crossing curves, the eye follows one path">
      <path d="M10 38 C110 140 210 18 310 118" stroke="${col(false)}" stroke-width="${w(false)}" stroke-linecap="round"/>
      <path d="M10 95 C110 28 210 162 310 58" stroke="${col(true)}" stroke-width="${w(true)}" stroke-linecap="round"/>
      <path d="M10 152 C110 88 210 182 310 128" stroke="${col(false)}" stroke-width="${w(false)}" stroke-linecap="round"/></svg>`;
  },
  figureground(on){
    const vaseD="M84 14 L156 14 C150 38 142 52 134 66 L130 82 L146 98 L140 112 C147 121 149 126 148 132 C146 148 142 160 138 170 L102 170 C98 160 94 148 92 132 C91 126 93 121 100 112 L94 98 L110 82 L106 66 C98 52 90 38 84 14 Z";
    if(on){
      return `<svg viewBox="0 0 240 198" role="img" aria-label="Figure ground demo: a vase that becomes two faces">
        <rect x="4" y="4" width="232" height="190" rx="10" fill="#191423"/>
        <circle cx="52" cy="64" r="4" fill="#faf4e9"/><circle cx="188" cy="64" r="4" fill="#faf4e9"/>
        <path d="${vaseD}" fill="#faf4e9" stroke="${G_RED}" stroke-width="3"/>
        <text x="120" y="118" text-anchor="middle" font-size="16" font-weight="800" fill="${G_INK}" font-family="Space Grotesk">VASE</text>
        <text x="120" y="190" text-anchor="middle" font-size="11" font-weight="700" fill="${G_MUST}" font-family="Space Grotesk">figure = vase · ground = profiles</text></svg>`;
    }
    return `<svg viewBox="0 0 240 198" role="img" aria-label="Figure ground demo: two faces that become a vase">
      <rect x="4" y="4" width="232" height="190" rx="10" fill="#191423"/>
      <path d="${vaseD}" fill="#3d3560"/>
      <path d="M84 14 C90 38 98 52 106 66 L110 82 L94 98 L100 112 C93 121 91 126 92 132 C94 148 98 160 102 170" fill="none" stroke="${G_RED}" stroke-width="3"/>
      <path d="M156 14 C150 38 142 52 134 66 L130 82 L146 98 L140 112 C147 121 149 126 148 132 C146 148 142 160 138 170" fill="none" stroke="${G_RED}" stroke-width="3"/>
      <circle cx="52" cy="64" r="5" fill="${G_MUST}"/><circle cx="188" cy="64" r="5" fill="${G_MUST}"/>
      <text x="44" y="112" text-anchor="middle" font-size="13" font-weight="800" fill="${G_RED}" font-family="Space Grotesk">FACE</text>
      <text x="196" y="112" text-anchor="middle" font-size="13" font-weight="800" fill="${G_RED}" font-family="Space Grotesk">FACE</text>
      <text x="120" y="190" text-anchor="middle" font-size="11" font-weight="700" fill="${G_MUST}" font-family="Space Grotesk">figure = faces · ground = vase</text></svg>`;
  },
  symmetry(on){
    const left=[[42,42],[92,30],[70,86],[122,70],[52,132],[106,150],[150,104],[162,44]];
    let s=left.map(([x,y])=>G_CIRC(x,y,8,G_INK)).join("");
    if(on){ s+=left.map(([x,y])=>G_CIRC(320-x,y,8,G_INK)).join(""); }
    else { const free=[[288,72],[238,112],[272,24],[208,152],[296,136],[224,58],[184,96]]; s+=free.map(([x,y])=>G_CIRC(x,y,8,G_INK)).join(""); }
    return `<svg viewBox="0 0 320 180" role="img" aria-label="Symmetry demo: mirrored dots form a pattern, scrambled dots do not">${s}<line x1="160" y1="8" x2="160" y2="172" stroke="${G_RED}" stroke-width="2" stroke-dasharray="5 6" opacity="${on?.55:0}"/></svg>`;
  },
  commonfate(on){
    const L=[4,17,29,43,57,69,81,11,25,39,53,65,77,88,21,61], T=[10,28,52,18,62,14,42,74,84,36,78,58,24,68,16,48];
    const dots=L.map((x,i)=>`<span class="fate-dot ${i%2?"b":""}" style="left:${x}%;top:${T[i]}%;background:${i%2?"var(--blue)":"var(--red)"}"></span>`).join("");
    return `<div class="fate-stage ${on?"":"all-together"}" role="img" aria-label="Common fate demo: dots moving together are perceived as one group">${dots}</div>`;
  },
  connectedness(on){
    const pts=[[50,45],[98,32],[70,92],[158,48],[208,38],[186,96],[258,44],[300,82],[118,142],[182,152],[150,118],[276,138]];
    const lines=[[0,1],[1,2],[2,0],[3,4],[4,5],[5,3],[6,7],[8,9],[9,10]];
    const ln=on?lines.map(([a,b])=>`<line x1="${pts[a][0]}" y1="${pts[a][1]}" x2="${pts[b][0]}" y2="${pts[b][1]}" stroke="${G_INK}" stroke-width="3"/>`).join(""):"";
    const dt=pts.map(([x,y])=>G_CIRC(x,y,8,G_RED)).join("");
    return `<svg viewBox="0 0 320 180" role="img" aria-label="Connectedness demo: lines turn scattered dots into objects">${ln}${dt}</svg>`;
  }
};

const G_DEMOS=[
 {id:"proximity",n:"01",law:"Proximity",title:"Near things belong together",accent:"#e94f37",def:true,
  lawline:"Dots close in space are perceived as one group — no box required.",
  desc:"Gap size alone creates clusters. Your visual system estimates belonging from distance before identity, colour or meaning. Spacing is punctuation for the eye: paragraphs, table rows and city blocks all read by proximity first.",
  example:"Gap text into chunks and people skim it faster — proximity does the organising before a single word is read. Cram the same words evenly and the page feels like gravel.",btnOn:"See it evenly spaced",btnOff:"Regroup into clusters ⬤⬤⬤",stateOn:"3 clusters emerge",stateOff:"one even field"},
 {id:"similarity",n:"02",law:"Similarity",title:"Alike things flock",accent:"#2b50aa",def:true,
  lawline:"Same shape, colour or size → same group, instantly.",
  desc:"Circles find circles and squares find squares even when they are interleaved. Similarity is why uniforms, icons and team colours work at a glance — the system matches features before position.",
  example:"A dashboard groups all shoulder buttons together, weather icons together, avatars together. Users “see” the categories before they read a single label.",btnOn:"Make them all one colour",btnOff:"Colour the circles red",stateOn:"circles vs squares pop",stateOff:"shape groups quieter"},
 {id:"closure",n:"03",law:"Closure",title:"Your brain invents the missing lines",accent:"#b97d05",def:true,dark:false,
  lawline:"Incomplete shapes are completed automatically — the Kanizsa triangle.",
  desc:"Three pac-man discs imply a bright triangle that is objectively not there, even casting a phantom brightness difference. Closure is perception betting that wholes matter more than missing edges — usually true in a world of occluded objects.",example:"You recognise a friend behind a fence, a word in bad handwriting, a melody with notes missing. The mind fills gaps as a feature, not a bug.",btnOn:"Reveal the guide triangle",btnOff:"Hide the guide — see it again",stateOn:"illusory contour",stateOff:"guide shown (not drawn)"},
 {id:"continuity",n:"04",law:"Continuity",title:"The eye rides the smooth path",accent:"#0e9a7b",def:true,
  lawline:"At crossings, we follow the smoothest curve — not the turn.",
  desc:"Where lines intersect, perception continues each line along its gentlest direction. Continuity is how you track one river, road or voice through a tangle, and why smooth interfaces feel like one journey instead of jumps.",example:"Thought-stream in the hero: three dotted currents cross, yet you can ride any single one. Same machinery tracks a speaker through a noisy room.",btnOn:"Fade the other paths",btnOff:"Restore all paths",stateOn:"one path highlighted",stateOff:"all paths equal"},
 {id:"figureground",n:"05",law:"Figure–ground",title:"Vase or faces? Flip the world",accent:"#e94f37",def:true,dark:true,
  lawline:"Every scene splits into figure (the thing) against ground (the backdrop).",
  desc:"Rubin's vase is the famous reversible figure: attend to the white centre and a vase stands on black ground; attend to the black and two faces emerge. Perception cannot hold both as figure at once — attention chooses what is thing and what is setting. Gestalt therapy turned this into a clinical tool.",example:"In conversation, the “figure” is the sentence that stings; everything else is ground. Therapy often works by deliberately swapping them.",btnOn:"Flip — see the faces",btnOff:"Flip — see the vase",stateOn:"figure: vase",stateOff:"figure: faces"},
 {id:"symmetry",n:"06",law:"Symmetry & Prägnanz",title:"Mirrored dots snap into pattern",accent:"#2b50aa",def:true,
  lawline:"Symmetric arrangements are perceived as single, stable objects.",
  desc:"Eight dots and their mirror images become one design the instant they align — scramble the right half and pattern collapses into noise. This is Prägnanz, Gestalt's master law: the system prefers the simplest stable organisation and finds it eagerly.",example:"Faces, logos, buildings and snowflakes all exploit symmetry detection. You know a face is “off” before you can say which dot moved.",btnOn:"Break the symmetry",btnOff:"Mirror the pattern again",stateOn:"one symmetric design",stateOff:"pattern collapses"},
 {id:"commonfate",n:"07",law:"Common fate",title:"Moving together means belonging",accent:"#b97d05",def:true,
  lawline:"Elements moving in the same direction are grouped as one unit.",
  desc:"Interleave two flocks moving opposite ways and you see two groups instantly (once moving as one, just a crowd). Motion is the strongest grouping cue of all — which is why a flock of birds reads as one organism and one player drifting from formation breaks the play.",example:"A queue shuffles forward together and reads as “a queue”; one person walking backwards is suddenly an individual. Same bodies, different fate.",btnOn:"Move as one flock",btnOff:"Split the flocks again",stateOn:"two flocks by motion",stateOff:"one flock"},
 {id:"connectedness",n:"08",law:"Connectedness",title:"Lines turn dots into things",accent:"#0e9a7b",def:true,
  lawline:"Elements linked by a visible line are perceived as one unit.",
  desc:"Link some dots and triangles, chains and singletons emerge from the same scatter. Connectedness overrides proximity: a far-flung constellation still reads as one object because the lines declare it. It is the principle behind diagrams, networks and molecule models.",example:"A subway map connects distant stations into one “line” in your mind — the line, not the geography, is the object you navigate by.",btnOn:"Remove the connections",btnOff:"Connect the dots",stateOn:"objects emerge",stateOff:"mere scatter"}
];
const gState={}; G_DEMOS.forEach(d=>gState[d.id]=d.def);
function renderGestalt(){
  const grid=$("#gestaltGrid"); if(!grid) return;
  grid.innerHTML=G_DEMOS.map(d=>`
    <article class="g-card" style="--accent:${d.accent}">
      <p class="g-kicker">Law ${d.n} · ${d.law}</p><h3>${d.title}</h3><p class="g-law">${d.lawline}</p>
      <div class="g-stage ${d.dark?"dark":""}"><span class="g-state" data-gstate="${d.id}">${gState[d.id]?d.stateOn:d.stateOff}</span><div data-gstage="${d.id}" style="width:100%;display:grid;place-items:center">${G_RENDER[d.id](gState[d.id])}</div></div>
      <div class="g-controls"><button type="button" class="btn btn-small" data-gtoggle="${d.id}">${gState[d.id]?d.btnOn:d.btnOff}</button><span class="tiny">Flip it — notice the click in perception.</span></div>
      <p class="g-desc">${d.desc}</p><p class="g-example"><b>In life:</b> ${d.example}</p>
    </article>`).join("");
  grid.querySelectorAll("[data-gtoggle]").forEach(btn=>btn.addEventListener("click",()=>{
    const id=btn.dataset.gtoggle, d=G_DEMOS.find(x=>x.id===id);
    gState[id]=!gState[id];
    const stage=grid.querySelector(`[data-gstage="${id}"]`);
    stage.innerHTML=G_RENDER[id](gState[id]);
    grid.querySelector(`[data-gstate="${id}"]`).textContent=gState[id]?d.stateOn:d.stateOff;
    btn.textContent=gState[id]?d.btnOn:d.btnOff;
  }));
}

/* ---------- thinking visuals ---------- */
(function initSpotlight(){
  const stage=$("#spotlightStage"), beam=$("#spotlightBeam"); if(!stage||!beam) return;
  const objs=Array.from(stage.querySelectorAll(".spot-obj"));
  function update(x,y){
    beam.style.left=x+"px"; beam.style.top=y+"px";
    objs.forEach(o=>{
      const cx=o.offsetLeft+o.offsetWidth/2, cy=o.offsetTop+o.offsetHeight/2;
      o.classList.toggle("lit", Math.hypot(cx-x,cy-y)<108);
    });
  }
  function fromEvent(e){ const r=stage.getBoundingClientRect(); update(e.clientX-r.left, e.clientY-r.top); }
  stage.addEventListener("pointermove",fromEvent);
  stage.addEventListener("pointerdown",fromEvent);
  stage.addEventListener("pointerleave",()=>objs.forEach(o=>o.classList.remove("lit")));
  requestAnimationFrame(()=>update(stage.offsetWidth/2, stage.offsetHeight/2));
})();

const MEM_STEPS=[
 {t:"1 · Senses — everything, briefly",b:"<b>Sensory memory</b> registers the full scene for milliseconds-to-seconds. Iconic (vision) and echoic (hearing) traces decay fast — far more arrives than can ever matter. Nothing is understood yet; it is only lit up."},
 {t:"2 · Attention — the editor-in-chief",b:"<b>Attention</b> selects a sliver of that flood for processing. What the beam misses is functionally absent (the gorilla!). Selection is influenced by goals, salience and emotion — the amygdala can seize the beam in ~100ms."},
 {t:"3 · Working memory — the tiny desk",b:"<b>Working memory</b> holds and manipulates about 4±1 chunks (Baddeley's loop, sketchpad, executive). Chunking — grouping WKLM… no, grouping items into patterns — is how that limit is beaten: phone numbers, chess positions, faces."},
 {t:"4 · Long-term memory — the vast library",b:"<b>Long-term memory</b> stores patterns as networks linked by meaning. Encoding depth decides what gets shelved: elaboration, spacing and retrieval practice write in ink; rereading writes in pencil. Sleep consolidates the day's acquisitions."},
 {t:"5 · Recall — rebuild, don't replay",b:"Retrieval <b>reconstructs</b> the past from fragments plus present knowledge — which is why memories drift, blend and occasionally invent (Loftus). Confidence tracks vividness, not accuracy. Retrieval practice strengthens the rebuilt path every time."}
];
function renderMem(i){
  const box=$("#memDetail"); if(!box) return;
  box.innerHTML=`<p><b>${MEM_STEPS[i].t}</b></p><p style="margin-top:6px">${MEM_STEPS[i].b}</p>`;
  $$(".mem-btn").forEach((b,j)=>b.classList.toggle("active", j===i));
}
$$(".mem-btn").forEach(b=>b.addEventListener("click",()=>renderMem(+b.dataset.mem)));

(function initDual(){
  const btn=$("#dualToggle"); if(!btn) return;
  let slow=false;
  btn.addEventListener("click",()=>{
    slow=!slow;
    document.querySelector('[data-dual="fast"]').hidden=slow;
    document.querySelector('[data-dual="slow"]').hidden=!slow;
    btn.textContent=slow?"⚡ Back to the gut instinct":"🐢 Engage System 2 — check it";
  });
})();

/* ---------- reviews (spaced repetition queue) ---------- */
function renderReviews(){
  const summary=$("#reviewSummary"), list=$("#reviewList"), nextEl=$("#reviewNext"); if(!summary||!list) return;
  const now=Date.now(); const items=[];
  passedL.forEach(id=>{ const e=srsInfo("L",id); if(e){ const l=ALL_LESSONS.find(x=>x.id===id); items.push({kind:"L",id:id,label:l?("Lesson "+id+" · "+l.title):id,icon:"📖",due:e.due,stage:e.stage}); }});
  passedC.forEach(gi=>{ const e=srsInfo("C",gi); if(e&&typeof CONCEPTS!=="undefined"&&CONCEPTS[gi]) items.push({kind:"C",id:gi,label:"Concept · "+CONCEPTS[gi].name,icon:CONCEPTS[gi].icon,due:e.due,stage:e.stage}); });
  const due=items.filter(i=>i.due<=now).sort((a,b)=>a.due-b.due);
  const upcoming=items.filter(i=>i.due>now).sort((a,b)=>a.due-b.due);
  if(!items.length){ summary.innerHTML="No reviews scheduled yet — pass any lesson or concept check at 100% and its first review lands in <strong>12 hours</strong>."; }
  else if(due.length){ summary.innerHTML=`<span class="due-num">${due.length}</span> review${due.length>1?"s":""} due now — pass each at 100% to push it further down the forgetting curve.`; }
  else{ summary.innerHTML=`🎉 Nothing due right now. Next review ${humanUntil(upcoming[0].due)}.`; }
  list.innerHTML=due.map(it=>`<div class="review-item"><span class="r-icon">${it.icon}</span><div class="r-main"><b>${esc(it.label)}</b><span>${humanOverdue(it.due)} · stage ${it.stage+1}/7 · pass to reach ${SRS_LABELS[Math.min(6,it.stage+1)]}</span></div><button type="button" class="btn btn-small btn-primary" data-review="${it.kind}:${it.id}">Start review →</button></div>`).join("");
  if(nextEl) nextEl.textContent = upcoming.length ? "Coming up: "+upcoming.slice(0,3).map(u=>u.label+" ("+humanUntil(u.due)+")").join(" · ") : (items.length ? "All caught up — keep passing checks to extend intervals toward 90 days." : "Intervals after each pass: 12h → 1d → 3d → 7d → 16d → 35d → 90d. Miss a review and it resets to 12h.");
  list.querySelectorAll("[data-review]").forEach(b=>b.addEventListener("click",()=>{
    const parts=b.dataset.review.split(":");
    if(parts[0]==="L"){ openLesson(parts[1],true); setTimeout(()=>{ const q=$("#lessonQuizBox"); if(q) q.scrollIntoView({behavior:"smooth",block:"center"}); },120); }
    else{ const gi=+parts[1]; conceptCat="All"; conceptQuery=""; const si=$("#conceptSearch"); if(si) si.value=""; renderConcepts(); openConceptCard(gi); }
  }));
}
function openConceptCard(gi){
  let card=document.querySelector(`.concept-card[data-cindex="${gi}"]`);
  if(!card){ conceptCat="All"; conceptQuery=""; const si=$("#conceptSearch"); if(si) si.value=""; renderConcepts(); card=document.querySelector(`.concept-card[data-cindex="${gi}"]`); }
  if(!card) return;
  card.classList.add("open");
  const b=card.querySelector("[data-cdeep]"); if(b) b.textContent="Close ↑";
  card.scrollIntoView({behavior:"smooth",block:"center"});
}
function conceptQuestions(gi){
  const c=CONCEPTS[gi]; const qs=[];
  if(typeof CONCEPT_QUIZ!=="undefined" && CONCEPT_QUIZ[gi]) qs.push(normalizeQ(CONCEPT_QUIZ[gi],"C"+gi+"H"));
  const pool=CONCEPTS.map((x,j)=>j).filter(j=>j!==gi&&CONCEPTS[j].domain===c.domain);
  const start=(gi*3)%Math.max(1,pool.length); const picks=[];
  for(let k=1;k<=3&&pool.length;k++) picks.push(CONCEPTS[pool[(start+k)%pool.length]].name);
  const gen=[`Which concept is described as: “${c.tag}”?`,[c.name,...picks],0,`${c.name} — ${c.tag}.`];
  qs.push(normalizeQ(gen,"C"+gi+"G"));
  return qs;
}

/* ---------- concept atlas ---------- */
const CONCEPT_COLORS={"Foundations":"#5b4bc4","Gestalt & Perception":"#e94f37","Brain & Body":"#2b50aa","Learning":"#0e9a7b","Memory & Thinking":"#3e9bd6","Personality":"#8a5fc0","Social":"#d97b16","Development":"#d84f8a","Motivation & Emotion":"#b97d05","Therapy & Wellbeing":"#0b6e54"};
let conceptCat="All", conceptQuery="";
function renderConcepts(){
  const grid=$("#conceptGrid"); if(!grid||typeof CONCEPTS==="undefined") return;
  const domains=["All",...new Set(CONCEPTS.map(c=>c.domain))];
  $("#conceptChips").innerHTML=domains.map(d=>{const n=d==="All"?CONCEPTS.length:CONCEPTS.filter(c=>c.domain===d).length;return `<button type="button" class="chip ${d===conceptCat?"active":""}" data-cdomain="${esc(d)}">${esc(d)} · ${n}</button>`;}).join("");
  $$("#conceptChips .chip").forEach(ch=>ch.addEventListener("click",()=>{conceptCat=ch.dataset.cdomain;renderConcepts();}));
  const q=conceptQuery.trim().toLowerCase();
  const list=CONCEPTS.filter(c=>(conceptCat==="All"||c.domain===conceptCat)&&(!q||(c.name+" "+c.tag+" "+c.domain).toLowerCase().includes(q)));
  $("#conceptCount").textContent=`Showing ${list.length} of ${CONCEPTS.length} concepts · ${passedC.size}/${CONCEPTS.length} mastered`+(conceptCat!=="All"?` · ${conceptCat}`:"");
  grid.innerHTML=list.map(c=>{
    const gi=CONCEPTS.indexOf(c);
    const locked=!isConceptUnlocked(gi), passed=passedC.has(gi);
    const prevName=gi>0?CONCEPTS[gi-1].name:"";
    const deepLabel=passed?"Review deep dive ↓":"Read & test ↓";
    return `
    <article class="concept-card ${locked?"locked":""}" data-cindex="${gi}" style="--domain:${CONCEPT_COLORS[c.domain]||"#5b4bc4"}">
      <div class="concept-top"><span class="concept-icon">${c.icon}</span><span class="badges">${passed?`<span class="mastered-badge">✓ Mastered</span>`:locked?`<span class="lock-badge">🔒 Locked</span>`:""}<span class="concept-domain">${esc(c.domain)}</span></span></div>
      <h3>${esc(c.name)}</h3><p class="concept-tag">${esc(c.tag)}</p>
      ${locked?`<p class="locked-note">🔒 Locked — pass the Concept Check for “${esc(prevName)}” at 100% to unlock this concept.</p>`
      :`<div class="concept-body">
          <p>${esc(c.deep)}</p>
          <p class="c-example"><b>Example:</b> ${esc(c.example)}</p>
          <p class="c-why"><b>Why it matters:</b> ${esc(c.why)}</p>
          <div class="concept-quiz" data-quizwrap>
            <h5>✍️ Concept check — 100% completes this concept</h5>
            <p class="tiny" style="margin:0">${passed?esc(srsStatusText("C",gi)):"2 questions · first click counts · miss one and you review & retry — the next concept stays locked."}</p>
            <div data-cquiz="${gi}"></div>
            <div class="mastery-result" data-cquiz-result="${gi}">${passed?`<div class="pass-banner"><b>✓ Mastered at 100%.</b>${gi<CONCEPTS.length-1?` <button type="button" class="btn btn-small btn-primary" data-nextc="${gi}" style="margin-left:10px">Next concept →</button>`:" 🏆 Final concept mastered!"}</div>`:""}</div>
          </div>
        </div>`}
      <div class="concept-actions">
        <button type="button" class="btn btn-small" data-cdeep="${gi}" data-label="${deepLabel}" ${locked?"disabled":""}>${locked?"🔒 Locked":deepLabel}</button>
        ${!locked&&c.lesson?`<button type="button" class="btn btn-small btn-nav" data-clesson="${c.lesson}">Lesson ${c.lesson} →</button>`:""}
      </div>
    </article>`;}).join("")||`<p class="no-results" style="padding:0">No concepts match. Try “memory”, “Bandura” or “stress”.</p>`;
  grid.querySelectorAll("[data-cdeep]").forEach(btn=>btn.addEventListener("click",()=>{
    const card=btn.closest(".concept-card"); const open=card.classList.toggle("open");
    btn.textContent=open?"Close ↑":btn.dataset.label;
  }));
  grid.querySelectorAll("[data-clesson]").forEach(btn=>btn.addEventListener("click",()=>openLesson(btn.dataset.clesson,true)));
  grid.querySelectorAll("[data-cquiz]").forEach(box=>{
    const gi=+box.dataset.cquiz;
    mountQuiz(box, conceptQuestions(gi), (allRight, resultEl)=>{
      recordSRS("C", gi, allRight);
      if(allRight){
        passedC.add(gi); saveMastery();
        renderConcepts();
        const card=document.querySelector(`.concept-card[data-cindex="${gi}"]`);
        if(card){ card.classList.add("open"); const b=card.querySelector("[data-cdeep]"); if(b) b.textContent="Close ↑"; card.scrollIntoView({behavior:"smooth",block:"center"}); }
        refreshProgress();
      }else{
        if(resultEl) resultEl.innerHTML=`<div class="fail-banner"><b>Not yet — concept stays incomplete and the next stays locked.</b> Re-read the deep dive above, then retry. <button type="button" class="btn btn-small" id="cretry-${gi}" style="margin-left:10px">↺ Retry check</button></div>`;
        const rb=resultEl?resultEl.querySelector("button"):null;
        if(rb) rb.addEventListener("click",()=>{ renderConcepts(); openConceptCard(gi); });
      }
      renderReviews();
    });
  });
  grid.querySelectorAll("[data-nextc]").forEach(b=>b.addEventListener("click",()=>openConceptCard(+b.dataset.nextc+1)));
  renderDomainOrbits();
}
const cs=$("#conceptSearch"); if(cs) cs.addEventListener("input",e=>{conceptQuery=e.target.value;renderConcepts();});

/* ---------- hero thought rotation + reveal ---------- */
(function rotateThought(){
  const b=document.querySelector(".bubble.b1"); if(!b) return;
  if(matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const qs=["💭 “Why do I do that?”","🪞 “Am I biased right now?”","✨ “That triangle isn't drawn…”","🎭 “Which trait is driving?”","🌊 “What was I just feeling?”","🐢 “System 2, are you awake?”"];
  let i=0;
  setInterval(()=>{ b.classList.add("fading"); setTimeout(()=>{ i=(i+1)%qs.length; b.textContent=qs[i]; b.classList.remove("fading"); },420); },4000);
})();

function initReveal(){
  const els=$$(".reveal");
  if(!("IntersectionObserver" in window)){ els.forEach(e=>e.classList.add("in")); return; }
  const io=new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add("in"); io.unobserve(e.target);} }),{threshold:.06});
  els.forEach(e=>io.observe(e));
}

/* ---------- seven lenses explorer ---------- */
const PERSP=[
 {id:"bio",icon:"🧬",name:"Biological",color:"#e94f37",soft:"#fdecea",
  view:"Your dopamine reward circuits fire on every notification badge — checking is neurochemistry built by experience, amplified by sleep, stress and genes.",
  see:"Why craving feels physical, why tired brains check more, and why medication or sleep can change behaviour before insight does.",
  blind:"Meaning, culture and choice. A circuit diagram can't tell you what the message says — or why you care who sent it.",
  keys:["genes","brain circuits","hormones","evolution"]},
 {id:"cog",icon:"🧮",name:"Cognitive",color:"#2b50aa",soft:"#e3ecff",
  view:"Attention is captured by novel badges, working memory holds the unread count like an open loop, and variable rewards keep the mental slot machine spinning.",
  see:"The information-processing machinery: attention, memory, expectations — and how to redesign cues so the system works for you.",
  blind:"The body underneath and the society around. Models of processing can forget that processors get tired, hungry and lonely.",
  keys:["attention","memory","schemas","problem-solving"]},
 {id:"beh",icon:"🎓",name:"Behavioural",color:"#b97d05",soft:"#fff3d6",
  view:"Checking is operant behaviour on a variable-ratio schedule: likes arrive unpredictably, so checking never extinguishes. The badge is a reinforcer dispenser.",
  see:"Exactly which consequences maintain the habit — and how to change the schedule, the cues and the payoff.",
  blind:"Everything unobservable: intentions, meanings, feelings. It explains the loop brilliantly and the longing not at all.",
  keys:["reinforcement","schedules","conditioning","habits"]},
 {id:"hum",icon:"🌱",name:"Humanistic",color:"#0e9a7b",soft:"#dcf5ec",
  view:"You check because you need connection, competence and autonomy — core nutrients. The phone is a (poor) delivery system for real growth needs.",
  see:"The person as agent seeking fulfilment, not a rat in a box: choice, authenticity and self-actualisation as motives.",
  blind:"Mechanisms and evidence. Growth language inspires, but rarely specifies circuits, schedules or testable predictions.",
  keys:["free will","growth","self-concept","actualisation"]},
 {id:"psy",icon:"🛋️",name:"Psychoanalytic",color:"#8a5fc0",soft:"#f0e9ff",
  view:"Checking soothes an unconscious anxiety — fear of exclusion, of missing the judgement that matters. The badge promises relief from a conflict you didn't choose.",
  see:"That motives can be hidden from their owner, and that symptoms may be compromises between competing wishes.",
  blind:"Testability. Its specific claims (dream codes, psychosexual stages) failed empirical trials — history, not current evidence.",
  keys:["unconscious","conflict","defence","early experience"]},
 {id:"evo",icon:"🦒",name:"Evolutionary",color:"#d97b16",soft:"#ffefdd",
  view:"For ancestors, monitoring allies and rivals was survival. Your social brain treats every badge as reputation data — ancient vigilance in a modern slot.",
  see:"Why social information feels urgent across all humans, and why mismatch (ancient circuitry, engineered feeds) produces modern compulsion.",
  blind:"Just-so risk: any behaviour can be story-fitted after the fact. Adaptation claims need comparative and experimental evidence.",
  keys:["adaptation","mismatch","status","survival"]},
 {id:"soc",icon:"👥",name:"Sociocultural",color:"#d84f8a",soft:"#ffe9f2",
  view:"Everyone is on their phone at the table — norms, identity and belonging do the checking for you. Refusing the feed means refusing the group.",
  see:"Culture and context as causes: platform design, peer norms and economic attention markets shaping individual behaviour.",
  blind:"Individual variation. Two people in the same feedscape check at wildly different rates — biography and disposition still matter.",
  keys:["norms","culture","identity","media"]}
];
let perspActive="cog";
function renderPersp(){
  const btns=$("#perspBtns"), panel=$("#perspPanel"); if(!btns||!panel) return;
  btns.innerHTML=PERSP.map(p=>`<button type="button" class="persp-btn ${p.id===perspActive?"active":""}" style="--pc:${p.color}" data-persp="${p.id}">${p.icon} ${p.name}</button>`).join("");
  const p=PERSP.find(x=>x.id===perspActive);
  panel.style.setProperty("--pc",p.color);
  panel.innerHTML=`
    <div class="persp-icon" style="background:${p.soft}">${p.icon}</div>
    <div>
      <p class="g-kicker" style="--accent:${p.color};color:${p.color};margin:0">Perspective · ${p.name}</p>
      <h3>40 checks a day, through ${p.name.toLowerCase()} eyes</h3>
      <p class="p-ask">${p.view}</p>
      <div class="persp-cols">
        <div class="see"><b>👁️ What it reveals</b><p>${p.see}</p></div>
        <div class="blind"><b>🙈 What it can miss</b><p>${p.blind}</p></div>
      </div>
      <div class="facet-chips" style="margin-top:14px">${p.keys.map(k=>`<span class="facet-chip">${k}</span>`).join("")}</div>
    </div>`;
  btns.querySelectorAll("[data-persp]").forEach(b=>b.addEventListener("click",()=>{perspActive=b.dataset.persp;renderPersp();}));
}

/* ---------- emotion wheel ---------- */
const EMOTIONS=[
 {name:"Joy",mild:"Serenity",icon:"😄",color:"#f2b705",job:"Signal: things are going well — connect, share, keep doing this.",body:"Relaxed posture, smiling face, energy to approach and celebrate. Broadens attention and builds resources (Fredrickson's broaden-and-build).",move:"Broaden it: share the moment, note what worked. Savouring slows hedonic adaptation."},
 {name:"Trust",mild:"Acceptance",icon:"🤝",color:"#2fbf9a",job:"Signal: this person/situation is safe — cooperate, bond, rely.",body:"Open body language, lowered vigilance, willingness to depend. Oxytocin and familiar faces amplify it.",move:"Name the evidence of safety. Trust grows from kept small promises — bank them deliberately."},
 {name:"Fear",mild:"Apprehension",icon:"😨",color:"#5b4bc4",job:"Signal: threat possible — protect, escape, prepare.",body:"Amygdala alarm: racing heart, scanning, freezing or fleeing. Fast, narrow, and sometimes smarter than slow thought.",move:"Check the actual threat rate. If imagined, graded exposure updates the alarm better than avoidance ever will."},
 {name:"Surprise",mild:"Distraction",icon:"😲",color:"#3e9bd6",job:"Signal: prediction violated — stop and re-orient. The orienting reflex buys a second of learning.",body:"Brief freeze, widened eyes, attention snapping to the unexpected. Gateway emotion that hands off to joy, fear or sadness.",move:"Ask: surprise at what — and what does it teach? Curiosity converts startle into information."},
 {name:"Sadness",mild:"Pensiveness",icon:"😢",color:"#8a84a3",job:"Signal: loss — withdraw, reflect, recruit support, re-plan.",body:"Low energy, tears (a social signal for help), inward attention. Slows you down to process and re-attach.",move:"Act small and scheduled (behavioural activation). Connection and daylight beat waiting to feel better first."},
 {name:"Disgust",mild:"Boredom",icon:"🤢",color:"#7a9e43",job:"Signal: contamination or moral violation — reject, expel, keep distance.",body:"Nausea, nose-wrinkling, withdrawal. Originally a poison-avoidance system, writ large in taste aversion learning.",move:"Separate literal contamination (respect it) from metaphorical disgust (examine it). Reappraisal shrinks the second kind."},
 {name:"Anger",mild:"Annoyance",icon:"😠",color:"#e94f37",job:"Signal: a boundary or fairness norm was violated — protest, negotiate, restore.",body:"Heat, clenched jaw, approach energy. Anger mobilises assertion; unregulated, it narrows cognition to blame.",move:"Label it, breathe out the physiology, then translate: what need or rule, stated plainly? Assertive beats aggressive."},
 {name:"Anticipation",mild:"Interest",icon:"🤔",color:"#f08a24",job:"Signal: something is coming — prepare, plan, attend.",body:"Forwardleaning attention, scanning and simulating futures. Dopamine-linked wanting energy at its most useful.",move:"Convert anticipation into a plan with a first step. Curiosity scheduled becomes progress; unscheduled, it becomes doomscrolling."}
];
let emoActive=0;
function polar(cx,cy,r,deg){const a=deg*Math.PI/180;return [cx+r*Math.cos(a),cy+r*Math.sin(a)];}
function wedgePath(cx,cy,r1,r2,a1,a2){
  const [x1,y1]=polar(cx,cy,r2,a1),[x2,y2]=polar(cx,cy,r2,a2),[x3,y3]=polar(cx,cy,r1,a2),[x4,y4]=polar(cx,cy,r1,a1);
  return `M${x1.toFixed(1)} ${y1.toFixed(1)} A${r2} ${r2} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} L${x3.toFixed(1)} ${y3.toFixed(1)} A${r1} ${r1} 0 0 0 ${x4.toFixed(1)} ${y4.toFixed(1)} Z`;
}
function renderEmotionWheel(){
  const wrap=$("#emotionWheel"), detail=$("#emoDetail"); if(!wrap||!detail) return;
  const C=180;
  let svg=`<svg viewBox="0 0 360 360" role="img" aria-label="Plutchik emotion wheel: eight primary emotions in outer and inner intensity rings">`;
  EMOTIONS.forEach((e,i)=>{
    const a1=-90+i*45, a2=a1+45, mid=a1+22.5;
    svg+=`<path class="wedge ${i===emoActive?"active":""}" data-emo="${i}" d="${wedgePath(C,C,118,170,a1,a2)}" fill="${e.color}" stroke="#191423" stroke-width="1.5"><title>${e.name}</title></path>`;
    svg+=`<path class="wedge ${i===emoActive?"active":""}" data-emo="${i}" d="${wedgePath(C,C,64,112,a1,a2)}" fill="${e.color}" opacity=".55" stroke="#191423" stroke-width="1.5"><title>${e.mild} (mild ${e.name})</title></path>`;
    const [ox,oy]=polar(C,C,144,mid),[ix,iy]=polar(C,C,88,mid);
    let trot=mid+90; if(trot>90&&trot<270) trot-=180; if(trot>180) trot-=360;
    svg+=`<text class="wheel-lab" x="${ox.toFixed(0)}" y="${oy.toFixed(0)}" transform="rotate(${trot} ${ox.toFixed(0)} ${oy.toFixed(0)})" text-anchor="middle" dominant-baseline="middle" font-size="11.5" fill="#191423">${e.name.toUpperCase()}</text>`;
    svg+=`<text class="wheel-lab" x="${ix.toFixed(0)}" y="${iy.toFixed(0)}" transform="rotate(${trot} ${ix.toFixed(0)} ${iy.toFixed(0)})" text-anchor="middle" dominant-baseline="middle" font-size="10.5" fill="#191423">${e.mild}</text>`;
  });
  svg+=`<circle cx="${C}" cy="${C}" r="58" fill="#fffdf7" stroke="#191423" stroke-width="2.5"/><text x="${C}" y="${C-6}" text-anchor="middle" font-family="Fraunces" font-weight="800" font-size="17" fill="#191423">FEELINGS</text><text x="${C}" y="${C+16}" text-anchor="middle" font-size="11" font-weight="700" fill="#6f6a86">with jobs</text></svg>`;
  wrap.innerHTML=svg;
  const e=EMOTIONS[emoActive], prev=EMOTIONS[(emoActive+7)%8], next=EMOTIONS[(emoActive+1)%8];
  detail.innerHTML=`
    <h4>${e.icon} ${e.name} <span style="color:var(--muted);font-size:1rem">· mild: ${e.mild}</span></h4>
    <p class="emo-job">${e.job}</p>
    <p><b>Body signal:</b> ${e.body}</p>
    <p><b>Regulation move:</b> ${e.move}</p>
    <p style="margin-bottom:2px"><b>Blends with neighbours:</b></p>
    <span class="emo-blend">${prev.name} + ${e.name}</span><span class="emo-blend">${e.name} + ${next.name}</span>
    <p class="tiny" style="margin-top:12px">Opposite across the wheel: <b>${EMOTIONS[(emoActive+4)%8].name}</b> — joy↔sadness, trust↔disgust, fear↔anger, surprise↔anticipation (Plutchik's opposites).</p>`;
  wrap.querySelectorAll("[data-emo]").forEach(w=>w.addEventListener("click",()=>{emoActive=+w.dataset.emo;renderEmotionWheel();}));
}

/* ---------- OCEAN maturity chart ---------- */
function renderMaturity(){
  const el=$("#maturityChart"); if(!el) return;
  const W=680,H=252,pL=46,pR=18,pT=16,pB=30;
  const X=a=>pL+(a-10)/70*(W-pL-pR), Y=v=>H-pB-(v/100)*(H-pT-pB);
  const series=[
    {name:"Conscientiousness",color:"#0e9a7b",pts:[[10,34],[20,47],[30,60],[40,68],[50,72],[65,74],[80,70]]},
    {name:"Agreeableness",color:"#e94f37",pts:[[10,40],[20,48],[30,55],[40,60],[50,64],[65,68],[80,66]]},
    {name:"Neuroticism",color:"#3e9bd6",pts:[[10,68],[20,60],[30,52],[40,46],[50,42],[65,40],[80,38]]},
    {name:"Extraversion",color:"#f2b705",pts:[[10,62],[20,66],[30,60],[40,58],[50,57],[65,56],[80,54]]}
  ];
  let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Schematic chart of trait averages across the lifespan">`;
  [0,25,50,75,100].forEach(v=>{ s+=`<line x1="${pL}" y1="${Y(v)}" x2="${W-pR}" y2="${Y(v)}" stroke="rgba(255,255,255,.16)" stroke-width="1"/><text x="${pL-8}" y="${Y(v)+4}" text-anchor="end" fill="#bdb4e2" font-size="11" font-weight="700">${v}</text>`; });
  [10,20,30,40,50,60,70,80].forEach(a=>{ s+=`<text x="${X(a)}" y="${H-8}" text-anchor="middle" fill="#bdb4e2" font-size="11" font-weight="700">${a}</text>`; });
  series.forEach(sr=>{
    const d=sr.pts.map((p,i)=>`${i?"L":"M"}${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join(" ");
    s+=`<path d="${d}" fill="none" stroke="${sr.color}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    const last=sr.pts[sr.pts.length-1];
    s+=`<circle cx="${X(last[0])}" cy="${Y(last[1])}" r="4.5" fill="${sr.color}" stroke="#191423" stroke-width="1.5"/>`;
  });
  s+=`</svg><div class="mlegend">${series.map(sr=>`<span><i style="background:${sr.color}"></i>${sr.name}</span>`).join("")}<span>age →</span></div>`;
  el.innerHTML=s;
}

/* ---------- random concept ---------- */
const cr=$("#conceptRandom");
if(cr) cr.addEventListener("click",()=>{
  if(typeof CONCEPTS==="undefined") return;
  const pool=CONCEPTS.map((c,i)=>i).filter(i=>isConceptUnlocked(i));
  if(!pool.length) return;
  const idx=pool[Math.floor(Math.random()*pool.length)];
  conceptCat="All"; conceptQuery=""; const si=$("#conceptSearch"); if(si) si.value="";
  renderConcepts();
  openConceptCard(idx);
});

/* ---------- domain orbits (atlas visual) ---------- */
const ORBIT_SHORT={"Foundations":"Foundations","Gestalt & Perception":"Gestalt","Brain & Body":"Brain & Body","Learning":"Learning","Memory & Thinking":"Memory","Personality":"Personality","Social":"Social","Development":"Development","Motivation & Emotion":"Motivation","Therapy & Wellbeing":"Therapy"};
function renderDomainOrbits(){
  const el=$("#domainOrbits"); if(!el||typeof CONCEPTS==="undefined") return;
  const domains=[...new Set(CONCEPTS.map(c=>c.domain))];
  const xs=[120,300,480,660,840], ys=[74,172];
  let s=`<svg viewBox="0 0 960 252" role="img" aria-label="Number of concepts in each of the ten domains">`;
  s+=`<ellipse cx="480" cy="124" rx="438" ry="104" fill="none" stroke="rgba(25,20,35,.22)" stroke-width="2" stroke-dasharray="3 9"/>`;
  domains.forEach((d,i)=>{
    const n=CONCEPTS.filter(c=>c.domain===d).length;
    const r=Math.round(20+n*1.15), x=xs[i%5], y=ys[Math.floor(i/5)], col=CONCEPT_COLORS[d]||"#5b4bc4";
    const active=conceptCat===d;
    s+=`<g class="orbit-g" data-orbit="${esc(d)}"><title>${esc(d)}: ${n} concepts</title>
      <circle cx="${x}" cy="${y}" r="${r}" fill="${col}" stroke="${active?"#f2b705":"#191423"}" stroke-width="${active?5:2.5}"/>
      <text x="${x}" y="${y+2}" text-anchor="middle" dominant-baseline="middle" font-family="Fraunces" font-weight="800" font-size="21" fill="#fff">${n}</text>
      <text x="${x}" y="${y+r+17}" text-anchor="middle" font-size="12.5" font-weight="800" fill="#191423" font-family="Space Grotesk">${esc(ORBIT_SHORT[d]||d)}</text></g>`;
  });
  s+=`</svg>`;
  el.innerHTML=s;
  el.querySelectorAll("[data-orbit]").forEach(g=>g.addEventListener("click",()=>{conceptCat=g.dataset.orbit;renderConcepts();}));
}

/* ---------- habit loop lab ---------- */
const HABITS=[
 {icon:"👀",name:"Cue",color:"#b97d05",soft:"#fff3d6",desc:"A trigger the brain notices: a time, place, emotion or notification sound. Repetition gives cues their power — they are the loop's on-switch, firing before any conscious decision.",tip:"Make good cues obvious and bad cues invisible. Phone in another room beats willpower every time."},
 {icon:"💭",name:"Craving",color:"#e94f37",soft:"#fdecea",desc:"The motivational surge — strictly, craving is for the state change the reward promises, not the reward itself. Dopamine “wanting” peaks here, before any payoff arrives.",tip:"Ride the wave: cravings crest and pass within minutes. Delay, breathe, surf — the tide goes out on its own."},
 {icon:"🏃",name:"Response",color:"#2b50aa",soft:"#e3ecff",desc:"The habit act itself. Repetition chunks the sequence in the basal ganglia until it runs below conscious effort — efficient, and stubborn for the same reason.",tip:"Shrink the first step until starting feels trivial (the 2-minute rule). Design the response; motivation follows action."},
 {icon:"🏆",name:"Reward",color:"#0e9a7b",soft:"#dcf5ec",desc:"The payoff that teaches the brain to repeat the loop — relief, pleasure or a progress signal. Immediate rewards teach powerfully; delayed ones compete poorly against instant loops.",tip:"Reward instantly and honestly: tick the calendar, pair it with coffee, mark the streak. Satisfying closes the loop."}
];
let habitIdx=0;
let habitAuto=!matchMedia("(prefers-reduced-motion: reduce)").matches;
function renderHabitLoop(){
  const wheel=$("#habitWheel"), detail=$("#habitDetail"), btn=$("#habitAuto"); if(!wheel||!detail) return;
  const cx=180, cy=158, R=104;
  let s=`<svg viewBox="0 0 360 332" role="img" aria-label="Habit loop diagram: cue, craving, response, reward">`;
  s+=`<circle class="habit-ring" cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#191423" stroke-width="3" stroke-dasharray="7 10" opacity=".45"/>`;
  HABITS.forEach((h,i)=>{
    const a=(-90+i*90)*Math.PI/180, x=cx+R*Math.cos(a), y=cy+R*Math.sin(a), active=i===habitIdx;
    s+=`<g class="habit-node" data-habit="${i}"><title>${h.name}</title>
      <circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="37" fill="${h.soft}" stroke="${h.color}" stroke-width="${active?5:2.5}"/>
      <text x="${x.toFixed(0)}" y="${y.toFixed(0)}" text-anchor="middle" dominant-baseline="middle" font-size="27">${h.icon}</text>
      <text x="${x.toFixed(0)}" y="${(y+56).toFixed(0)}" text-anchor="middle" font-size="13.5" font-weight="800" fill="${active?h.color:"#191423"}" font-family="Space Grotesk">${i+1} · ${h.name.toUpperCase()}</text></g>`;
  });
  s+=`<text x="${cx}" y="${cy-4}" text-anchor="middle" font-family="Fraunces" font-weight="800" font-size="16" fill="#191423">THE LOOP</text><text x="${cx}" y="${cy+16}" text-anchor="middle" font-size="11" font-weight="700" fill="#6f6a86">runs itself</text></svg>`;
  wheel.innerHTML=s;
  const h=HABITS[habitIdx];
  detail.innerHTML=`<h4>${h.icon} ${habitIdx+1} · ${h.name}</h4><p class="emo-job">${h.desc}</p><p><b>Redesign move:</b> ${h.tip}</p>`;
  if(btn) btn.textContent=habitAuto?"⏸ Pause auto-cycle":"▶ Auto-cycle the loop";
  wheel.querySelectorAll("[data-habit]").forEach(n=>n.addEventListener("click",()=>{habitIdx=+n.dataset.habit;habitAuto=false;renderHabitLoop();}));
}
const habitBtn=$("#habitAuto");
if(habitBtn) habitBtn.addEventListener("click",()=>{habitAuto=!habitAuto;renderHabitLoop();});
setInterval(()=>{ if(habitAuto && $("#habitWheel")){ habitIdx=(habitIdx+1)%HABITS.length; renderHabitLoop(); } },2400);

/* ---------- OCEAN archetype presets ---------- */
const OCEAN_PROFILES=[
 {name:"🧭 The Explorer",vals:{O:88,C:35,E:72,A:45,N:40}},
 {name:"🏗️ The Builder",vals:{O:35,C:90,E:40,A:55,N:28}},
 {name:"🤝 The Harmoniser",vals:{O:55,C:60,E:50,A:92,N:35}},
 {name:"🔭 The Philosopher",vals:{O:92,C:55,E:25,A:60,N:50}},
 {name:"⚡ The Sprinter",vals:{O:70,C:30,E:85,A:35,N:70}}
];
function renderOceanPresets(){
  const el=$("#oceanPresets"); if(!el) return;
  el.innerHTML=OCEAN_PROFILES.map((p,i)=>`<button type="button" class="preset-btn" data-preset="${i}">${p.name}</button>`).join("");
  el.querySelectorAll("[data-preset]").forEach(b=>b.addEventListener("click",()=>{
    Object.assign(oceanState, OCEAN_PROFILES[+b.dataset.preset].vals);
    renderSliders(); renderRadar();
  }));
}

/* ---------- hero count-up ---------- */
function animateHeroStats(){
  if(matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  $$(".hero-stats strong").forEach(el=>{
    const target=parseInt(el.textContent,10); if(isNaN(target)) return;
    const t0=performance.now(), dur=1100;
    (function tick(t){
      const p=Math.min(1,(t-t0)/dur);
      el.textContent=Math.round(target*(1-Math.pow(1-p,3)));
      if(p<1) requestAnimationFrame(tick);
    })(t0);
  });
}

/* ---------- init ---------- */
refreshProgress();
renderModules();
renderBrain();
renderSliders(); renderRadar(); renderOceanTraits();
renderBiases();
renderQuiz();
renderGlossary();
renderGestalt();
renderMem(0);
renderConcepts();
renderPersp();
renderEmotionWheel();
renderHabitLoop();
renderOceanPresets();
renderMaturity();
animateHeroStats();
initReveal();
openLesson("1-1",false);
})();
