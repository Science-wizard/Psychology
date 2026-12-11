/* PsycheLab app — renders curriculum, labs, quiz, glossary */
(function(){
"use strict";
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const esc = s => s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");

/* ---------- marquee ---------- */
const words = ["◎ Gestalt laws","⬤ Proximity · Similarity · Closure","🧠 Brain & body","🔦 Attention spotlight","🐢 System 1 vs 2","🪤 Cognitive biases","🎭 Five Factor Model","🔍 36 deep concepts","👥 Social psychology","🌱 Development","🏆 Mental health","🔬 Experiments"];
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

/* ---------- progress ---------- */
const KEY="psychlab-progress-v1";
let done = new Set(JSON.parse(localStorage.getItem(KEY)||"[]"));
const ALL_LESSONS = MODULES.flatMap(m=>m.lessons.map(l=>({...l,module:m})));
function saveProgress(){ localStorage.setItem(KEY, JSON.stringify([...done])); }
function refreshProgress(){
  const pct = Math.round(done.size/ALL_LESSONS.length*100);
  $("#chipPct").textContent = pct+"%";
  $("#chipBar").style.width = pct+"%";
  $("#pathProgress").textContent = `${done.size} of ${ALL_LESSONS.length} lessons complete (${pct}%)` + (done.size===ALL_LESSONS.length ? " — 🏆 Course complete, hero!" : "");
}

/* ---------- modules + search ---------- */
let activeLessonId = null;
function renderModules(filter=""){
  const f = filter.trim().toLowerCase();
  $("#modules").innerHTML = MODULES.map(m=>{
    const lessons = m.lessons.filter(l=>!f || (l.title+" "+l.intro+" "+m.title).toLowerCase().includes(f));
    if(f && !lessons.length) return "";
    const mDone = m.lessons.filter(l=>done.has(l.id)).length;
    const pct = Math.round(mDone/m.lessons.length*100);
    const cards = lessons.map(l=>`
      <button type="button" class="lesson-card ${l.id===activeLessonId?"active":""}" data-lesson="${l.id}">
        <span class="l-top"><span>Lesson ${l.id} · ${l.mins} min</span><span class="${done.has(l.id)?"l-done":""}">${done.has(l.id)?"✓ Done":"○ Open"}</span></span>
        <span class="l-title">${esc(l.title)}</span>
        <span class="l-intro">${esc(l.intro)}</span>
      </button>`).join("");
    return `<section class="module">
      <div class="module-head" style="border-left-color:${m.color}">
        <span class="module-num">${m.num}</span>
        <span class="module-icon">${m.icon}</span>
        <div><h3>${esc(m.title)}</h3><p>${esc(m.subtitle)}</p></div>
        <span class="module-prog">${mDone}/${m.lessons.length} done<br><span class="module-tag" style="background:${m.color};margin-left:0">${esc(m.tag)}</span></span>
      </div>
      <div class="module-bar"><i style="width:${pct}%;background:${m.color}"></i></div>
      <div class="lessons">${cards}</div>
    </section>`;
  }).join("") || `<p class="no-results">No lessons match “${esc(filter)}”. Try “memory”, “bias” or “brain”.</p>`;
  $$("[data-lesson]").forEach(b=>b.addEventListener("click",()=>openLesson(b.dataset.lesson,true)));
}
$("#lessonSearch").addEventListener("input",e=>renderModules(e.target.value));

/* ---------- lesson reader ---------- */
function openLesson(id, scroll){
  const idx = ALL_LESSONS.findIndex(l=>l.id===id); if(idx<0) return;
  const l = ALL_LESSONS[idx]; activeLessonId = id;
  const isDone = done.has(id);
  $("#reader").innerHTML = `
    <div class="reader-head">
      <div>
        <p class="reader-kicker" style="color:${l.module.color}">Module ${l.module.num} · ${esc(l.module.title)} · Lesson ${l.id} · ${l.mins} min</p>
        <h3>${esc(l.title)}</h3>
        <p class="intro">${esc(l.intro)}</p>
      </div>
    </div>
    ${l.body.map(p=>`<p class="body">${p}</p>`).join("")}
    <div class="reader-grid">
      <div class="mini-card example"><h4>🌍 Real-life example</h4><p>${l.example}</p></div>
      <div class="mini-card try"><h4>✋ Try it (2 minutes)</h4><p>${l.tryIt}</p></div>
    </div>
    <div class="mini-card myth"><h4>🕵️ Myth vs fact</h4><p><strong>Myth:</strong> ${esc(l.myth)}<br><strong>Fact:</strong> ${esc(l.fact)}</p></div>
    <h4 style="margin:22px 0 0;font-family:'Space Grotesk'">🔑 Key terms</h4>
    <div class="terms">${l.terms.map(t=>`<span class="term-chip"><b>${esc(t[0])}</b> — ${esc(t[1])}</span>`).join("")}</div>
    <div class="reader-actions">
      <button type="button" class="btn btn-nav btn-small" id="prevBtn" ${idx===0?"disabled":""}>← Previous</button>
      <button type="button" class="btn btn-done btn-small ${isDone?"done":""}" id="doneBtn">${isDone?"✓ Completed — tap to undo":"Mark complete ✓"}</button>
      <span class="spacer"></span>
      <button type="button" class="btn btn-nav btn-small" id="nextBtn" ${idx===ALL_LESSONS.length-1?"disabled":""}>Next lesson →</button>
    </div>`;
  $("#doneBtn").addEventListener("click",()=>{
    if(done.has(id)) done.delete(id); else done.add(id);
    saveProgress(); refreshProgress(); renderModules($("#lessonSearch").value); openLesson(id,false);
  });
  const prev=$("#prevBtn"), next=$("#nextBtn");
  if(prev) prev.addEventListener("click",()=>openLesson(ALL_LESSONS[idx-1].id,true));
  if(next) next.addEventListener("click",()=>openLesson(ALL_LESSONS[idx+1].id,true));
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
      <h5 style="color:${t.color}">When high</h5><ul>${t.high.map(x=>`<li>${x}</li>`).join("")}</ul>
      <h5 style="color:${t.color}">When low</h5><ul>${t.low.map(x=>`<li>${x}</li>`).join("")}</ul>
      <h5>Facets (NEO-PI-R)</h5><p class="facets">${esc(t.facets)}</p>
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

/* ---------- concept atlas ---------- */
const CONCEPT_COLORS={"Foundations":"#5b4bc4","Gestalt & Perception":"#e94f37","Brain & Body":"#2b50aa","Learning":"#0e9a7b","Memory & Thinking":"#3e9bd6","Personality":"#8a5fc0","Social":"#d97b16","Development":"#d84f8a","Motivation & Emotion":"#b97d05","Therapy & Wellbeing":"#0b6e54"};
let conceptCat="All", conceptQuery="";
function renderConcepts(){
  const grid=$("#conceptGrid"); if(!grid||typeof CONCEPTS==="undefined") return;
  const domains=["All",...new Set(CONCEPTS.map(c=>c.domain))];
  $("#conceptChips").innerHTML=domains.map(d=>`<button type="button" class="chip ${d===conceptCat?"active":""}" data-cdomain="${esc(d)}">${esc(d)}</button>`).join("");
  $$("#conceptChips .chip").forEach(ch=>ch.addEventListener("click",()=>{conceptCat=ch.dataset.cdomain;renderConcepts();}));
  const q=conceptQuery.trim().toLowerCase();
  const list=CONCEPTS.filter(c=>(conceptCat==="All"||c.domain===conceptCat)&&(!q||(c.name+" "+c.tag+" "+c.deep+" "+c.domain).toLowerCase().includes(q)));
  $("#conceptCount").textContent=`Showing ${list.length} of ${CONCEPTS.length} concepts`+(conceptCat!=="All"?` · ${conceptCat}`:"");
  grid.innerHTML=list.map((c,i)=>`
    <article class="concept-card" style="--domain:${CONCEPT_COLORS[c.domain]||"#5b4bc4"}">
      <div class="concept-top"><span class="concept-icon">${c.icon}</span><span class="concept-domain">${esc(c.domain)}</span></div>
      <h3>${esc(c.name)}</h3><p class="concept-tag">${esc(c.tag)}</p>
      <div class="concept-body">
        <p>${esc(c.deep)}</p>
        <p class="c-example"><b>Example:</b> ${esc(c.example)}</p>
        <p class="c-why"><b>Why it matters:</b> ${esc(c.why)}</p>
      </div>
      <div class="concept-actions">
        <button type="button" class="btn btn-small" data-cdeep="${CONCEPTS.indexOf(c)}">Deep dive ↓</button>
        ${c.lesson?`<button type="button" class="btn btn-small btn-nav" data-clesson="${c.lesson}">Lesson ${c.lesson} →</button>`:""}
      </div>
    </article>`).join("")||`<p class="no-results" style="padding:0">No concepts match. Try “memory”, “Bandura” or “stress”.</p>`;
  grid.querySelectorAll("[data-cdeep]").forEach(btn=>btn.addEventListener("click",()=>{
    const card=btn.closest(".concept-card"); const open=card.classList.toggle("open");
    btn.textContent=open?"Close ↑":"Deep dive ↓";
  }));
  grid.querySelectorAll("[data-clesson]").forEach(btn=>btn.addEventListener("click",()=>openLesson(btn.dataset.clesson,true)));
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
initReveal();
openLesson("1-1",false);
})();
