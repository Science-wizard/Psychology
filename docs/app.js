/* PsycheLab app — renders curriculum, labs, quiz, glossary */
(function(){
"use strict";
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const esc = s => s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");

/* ---------- marquee ---------- */
const words = ["🧠 Brain & body","🎓 Conditioning","💭 Memory","🪤 Cognitive biases","🎭 Five Factor Model","👥 Social psychology","🌱 Development","🏆 Mental health","🔬 Experiments","🎨 Personality"];
$("#marquee").innerHTML = (words.concat(words)).map(w=>`<span>${w}</span><span>✦</span>`).join("");

/* ---------- neural canvas ---------- */
(function(){
  const cv = $("#neural"); if(!cv) return;
  const ctx = cv.getContext("2d"); let W,H,nodes=[];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function size(){
    W = cv.width = cv.offsetWidth; H = cv.height = cv.offsetHeight;
    const n = Math.min(70, Math.floor(W*H/26000));
    nodes = Array.from({length:n},()=>({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.35,vy:(Math.random()-.5)*.35,r:Math.random()*2+1}));
  }
  function draw(){
    ctx.clearRect(0,0,W,H);
    for(const a of nodes){
      a.x+=a.vx; a.y+=a.vy;
      if(a.x<0||a.x>W)a.vx*=-1; if(a.y<0||a.y>H)a.vy*=-1;
      ctx.beginPath(); ctx.arc(a.x,a.y,a.r,0,7); ctx.fillStyle="rgba(255,255,255,.5)"; ctx.fill();
    }
    for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
      const a=nodes[i],b=nodes[j],d=Math.hypot(a.x-b.x,a.y-b.y);
      if(d<130){ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle=`rgba(167,159,208,${(1-d/130)*.35})`;ctx.lineWidth=1;ctx.stroke();}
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

/* ---------- init ---------- */
refreshProgress();
renderModules();
renderBrain();
renderSliders(); renderRadar(); renderOceanTraits();
renderBiases();
renderQuiz();
renderGlossary();
openLesson("1-1",false);
})();
