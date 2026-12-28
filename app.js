/* =====================================================================
   Move well: the workout app. Private to each person (private/{email}).
   ===================================================================== */
import * as F from '/family.js';
import * as P from './plan.js';
import * as M from './muscles.js';
import { IMPORTED_WORKS } from './imported.js';
import { KB_WORKS } from './kettlebell.js';
import { EVOLVE_WORKS, EVOLVE_FINISHERS, ANYTIME, MOBILITY, finisherSession } from './evolve.js';
Object.assign(M.WORKS, IMPORTED_WORKS, EVOLVE_WORKS, KB_WORKS);

const $ = s => document.querySelector(s);
const esc = F.esc;
const TODAY = () => P.iso(new Date());
const fmt = s => { s = Math.max(0, Math.round(s)); return Math.floor(s/60) + ':' + String(s%60).padStart(2,'0'); };
const local = { get(k,d){ try{ const v = localStorage.getItem('mw-'+k); return v===null ? d : JSON.parse(v); }catch(e){ return d; } }, set(k,v){ try{ localStorage.setItem('mw-'+k, JSON.stringify(v)); }catch(e){} } };

let metrics = [], tests = [];
let user = null, S = {}, IMP = null, logs = [], periods = [], symptoms = {}, pweeks = {}, view = 'today';
let loaded = {meta:0, logs:0, cycle:0};

/* ---------- Voice: the recorded trainer phrases live in one file (voice.mp3),
   with voice.json giving each phrase's start and length in seconds ---------- */
let VOICE = {}; fetch('voice.json').then(r=>r.json()).then(j=>{ VOICE = j; }).catch(()=>{});
const voiceOn = () => local.get('voice', true);
const vAudio = new Audio(); vAudio.preload = 'auto'; let vQueue = [], vBusy = false, vStop = null;
try{ if(navigator.audioSession) navigator.audioSession.type = 'transient'; }catch(e){}
/* Web Audio voice: each phrase plays from a compact copy of the recordings with an exact start
   and length, so the sound system itself stops it (it can never run on into other phrases).
   Falls back to the old player if Web Audio isn't available. */
let vCtx = null, vBuf = null, vTight = null, vNextAt = 0, vSources = [];
function audioCtx(){ try{ vCtx = vCtx || new (window.AudioContext || window.webkitAudioContext)(); if(vCtx.state === 'suspended') vCtx.resume(); }catch(e){} return vCtx; }
async function loadVoiceBuffer(){
  if(vBuf || loadVoiceBuffer.busy) return; loadVoiceBuffer.busy = true;
  try{ const ctx = audioCtx(); if(!ctx) return;
    const [j, ab] = await Promise.all([fetch('voice-tight.json').then(r => r.json()), fetch('voice-tight.mp3').then(r => r.arrayBuffer())]);
    vBuf = await new Promise((ok, no) => ctx.decodeAudioData(ab, ok, no)); vTight = j;
  }catch(e){ vBuf = null; } finally { loadVoiceBuffer.busy = false; }
}
// iPhones only allow sound after a tap, so get it ready on the first tap
document.addEventListener('pointerdown', () => { audioCtx(); loadVoiceBuffer(); }, {once:true, capture:true});
function sayWebAudio(lines){
  const ctx = vCtx; if(!ctx || !vBuf || !vTight) return false;
  vNextAt = Math.max(vNextAt, ctx.currentTime + 0.03);
  lines.forEach(l => { const seg = vTight[l]; if(!seg) return;
    const src = ctx.createBufferSource(); src.buffer = vBuf; const g = ctx.createGain(); g.gain.value = 1;
    src.connect(g); g.connect(ctx.destination); src.start(vNextAt, seg[0], seg[1]);   // plays exactly this phrase, then stops
    vSources.push(src); src.onended = () => { vSources = vSources.filter(x => x !== src); };
    vNextAt += seg[1] + 0.12; });
  return true;
}
function say(...lines){
  if(!voiceOn()) return;
  const flat = lines.flat().filter(Boolean);
  if(sayWebAudio(flat)) return;
  flat.forEach(l => { if(VOICE[l]) vQueue.push(VOICE[l]); });
  if(!vBusy) nextClip();
}
// Each phrase plays as its own slice of voice.mp3 ("#t=start,end"), so the phone's audio player
// stops at the end of the phrase by itself, even if the app's timers are paused (screen locked,
// switched to music). A position check and a time limit back that up.
let vToken = 0;
function nextClip(){
  clearTimeout(vStop); const seg = vQueue.shift(); const token = ++vToken;
  if(!seg){ vBusy = false; try{ vAudio.pause(); }catch(e){} return; }
  vBusy = true;
  const [start, len] = seg, from = Math.max(0, start - 0.05), end = start + len + 0.08;
  const base = (window.VOICE_SRC || 'voice.mp3');
  const done = () => { if(token !== vToken) return; vToken++; try{ vAudio.pause(); }catch(e){} nextClip(); };
  vAudio.onpause = () => { if(token === vToken && vBusy) done(); };
  vAudio.onended = () => { if(token === vToken) done(); };
  if(base.startsWith('data:')){ if(vAudio.src !== base) vAudio.src = base; try{ vAudio.currentTime = from; }catch(e){} }
  else vAudio.src = `${base}#t=${from.toFixed(2)},${end.toFixed(2)}`;
  const safety = Date.now() + (len + 2.5)*1000;
  vAudio.play().then(() => { const watch = () => { if(token !== vToken) return; if(vAudio.currentTime >= end || Date.now() > safety) done(); else vStop = setTimeout(watch, 40); }; watch(); })
    .catch(() => { vQueue = []; vBusy = false; });
}
function quiet(){ vQueue = []; clearTimeout(vStop); vBusy = false; vToken++; try{ vAudio.pause(); }catch(e){}
  vSources.forEach(src => { try{ src.stop(); }catch(e){} }); vSources = []; vNextAt = 0; }
// If the app goes into the background (screen locked, switched apps), stop talking straight away.
document.addEventListener('visibilitychange', () => { if(document.hidden) quiet(); });
window.addEventListener('pagehide', () => quiet());

/* ---------- Look and features (Nathan: dark lime, no cycle) ---------- */
let famLook = null; // from the family apps' saved style: Classic green → dark
const look = () => S.look || famLook || 'light';
const cycleOn = () => S.cycle !== undefined ? !!S.cycle : look() !== 'dark';
const MAPCOLS = () => look()==='dark' ? ['#2B2F2A','#5E7A2A','#C8F35C'] : ['#E4E1EE','#AFC0FF','#3A5BF0'];
function applyLook(){
  document.documentElement.dataset.look = look();
  const tb = document.querySelector('#tabs [data-go="cycle"]'); if(tb) tb.hidden = !cycleOn();
  document.querySelector('#tabs .in').style.gridTemplateColumns = `repeat(${cycleOn()?6:5},1fr)`;
  const mt = document.querySelector('meta[name="theme-color"]'); if(mt) mt.content = look()==='dark' ? '#0E0F0E' : '#F2F1F7';
}
function muscleBlock(ids, size=150, withLabel=true){
  const w = M.worked(ids); if(!w.main.length) return '';
  return `<div class="mm">${M.bodyMap(w.main, w.sup, MAPCOLS(), size)}${withLabel ? `<p class="mm-l"><b>${esc(M.label(w.main))}</b>${w.sup.length?`<br><span>also ${esc(M.label(w.sup))}</span>`:''}</p>` : ''}</div>`;
}
const sessionIds = sess => (sess.ex||[]).flatMap(b => (b.ss||[b]).map(i=>i.id));

/* ---------- Data ---------- */
const metaSave = patch => F.patch('~move_meta', 'state', patch);
const isDone = (date, key) => logs.find(l => l.date===date && l.planKey===key);
const thisWeek = () => P.monday(TODAY());
const periodWeek = (date=TODAY()) => { const w = pweeks[P.monday(date)] || null; return w && (cycleOn() || w.any) ? w : null; };   // 'any': chosen from "Need an easier week?", not tied to the cycle
function lastSets(exId){
  const ls = logs.filter(l => l.sets && l.sets[exId] && l.sets[exId].length).sort((a,b)=> (b.at||0)-(a.at||0));
  return ls.length ? ls[0].sets[exId] : null;
}
function pb(exId){ let m = 0; logs.forEach(l => (l.sets && l.sets[exId] || []).forEach(s => { if(+s.w > m) m = +s.w; })); return m; }

// Saves straight away on the phone (Firestore keeps it locally and syncs in the background),
// so the screen never waits on a slow connection. Empty fields are removed first, because
// the database rejects them.
function saveLog(log){
  const item = JSON.parse(JSON.stringify({id:F.uid('l'), at:Date.now(), date:TODAY(), ...log, pendingCal:true}));
  F.put('~move_logs', item).then(() => addToCalendar(item).catch(()=>{})).catch(e => toast('Saved on this phone. It will sync when you’re back online.'));
  return item;
}
async function removeLog(log){
  await F.remove('~move_logs', log.id);
  if(log.calId) removeFromCalendar(log).catch(()=>{});
}

/* ---------- Google Calendar (her Exercise calendar) ---------- */
const CALAPI = 'https://www.googleapis.com/calendar/v3';
const tok = () => { const t = F.savedToken(F.EVENTS_SCOPE); return t && t.token; };
function connect(then){ F.connectGoogle((t, err) => { if(t){ then && then(t); render(); } else toast(err==='notSetUp' ? 'Google isn’t set up yet.' : err==='loading' ? 'Google is still loading, try again in a moment.' : 'Google connection was cancelled.'); }, user && user.email, F.EVENTS_SCOPE); }
async function addToCalendar(log){
  const t = tok(); if(!t || !S.calendarId || log.calId) return;
  const desc = log.sets ? Object.entries(log.sets).map(([id, ss]) => (P.EX[id] ? P.EX[id].n : id) + ': ' + ss.map(s => (s.w ? s.w+' kg × ' : '') + (s.r||'')).join(', ')).join('\n') : (log.note || '');
  const ev = await F.gfetch(`${CALAPI}/calendars/${encodeURIComponent(S.calendarId)}/events`, t, {method:'POST', body: JSON.stringify({summary:P.eventTitle(log), description: desc + (log.link ? '\n'+log.link : '') + '\n\nAdded by Move well', start:{date:log.date}, end:{date:P.addDays(log.date,1)}, transparency:'transparent'})});
  await F.patch('~move_logs', log.id, {calId: ev.id, pendingCal:false});
}
async function removeFromCalendar(log){ const t = tok(); if(!t || !S.calendarId || !log.calId) return; await F.gfetch(`${CALAPI}/calendars/${encodeURIComponent(S.calendarId)}/events/${encodeURIComponent(log.calId)}`, t, {method:'DELETE'}).catch(()=>{}); }
async function syncPending(){ for(const l of logs.filter(l => l.pendingCal && !l.calId)){ try{ await addToCalendar(l); }catch(e){ if(e.code===401) break; } } }
async function importHistory(btn){
  const t = tok(); if(!t || !S.calendarId){ toast('Connect Google and choose your Exercise calendar first.'); return; }
  btn.disabled = true; btn.textContent = 'Reading your calendar…';
  const until = (S.appStart || TODAY()) + 'T00:00:00Z', dates = [], runs = [], types = {};
  let page = '', n = 0;
  try{
    do{
      const j = await F.gfetch(`${CALAPI}/calendars/${encodeURIComponent(S.calendarId)}/events?singleEvents=true&maxResults=2500&timeMin=2000-01-01T00:00:00Z&timeMax=${until}${page ? '&pageToken='+page : ''}`, t);
      (j.items||[]).forEach(ev => { if(!ev.start || !ev.start.date || ev.status==='cancelled') return; const c = P.classify(ev.summary); dates.push(ev.start.date); types[c.type] = (types[c.type]||0)+1; if(c.type==='run') runs.push({date:ev.start.date, mins:c.mins, km:c.km}); n++; });
      page = j.nextPageToken || '';
    } while(page);
    dates.sort();
    await F.put('~move_meta', {id:'import', at:Date.now(), total:n, dates, runs, types, first: dates[0] || null});
    toast(`Imported ${n} past workouts from your calendar 🎉`);
  }catch(e){ toast(e.code===401 ? 'Google needs reconnecting. Tap Connect, then try again.' : 'Couldn’t read the calendar. Please try again.'); }
  btn.disabled = false; btn.textContent = 'Import past workouts again';
}

/* ---------- Toast ---------- */
let toastT = null;
function toast(msg){ let t = $('#toast'); if(!t){ t = document.createElement('div'); t.id='toast'; t.setAttribute('role','status'); t.style.cssText='pointer-events:none;position:fixed;left:50%;transform:translateX(-50%);bottom:calc(var(--tabh) + 20px + env(safe-area-inset-bottom,0px));background:var(--btn);color:var(--btnInk);padding:10px 16px;border-radius:999px;font-weight:700;z-index:99;max-width:90vw;text-align:center;font-size:14px'; document.body.appendChild(t); }
  t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(()=>{ t.hidden = true; }, 3200); }

/* ---------- Sheets ---------- */
let sheetReturn = null;
function openSheet(title, html, onReady){ sheetReturn = document.activeElement; $('#sheetTitle').textContent = title; $('#sheetBody').innerHTML = html; $('#sheet').hidden = false; onReady && onReady($('#sheetBody')); setTimeout(()=>$('#sheet [data-close]').focus(), 30); }
function closeSheet(){ $('#sheet').hidden = true; if(sheetReturn && sheetReturn.focus) sheetReturn.focus(); }
$('#sheet').addEventListener('click', e => { if(e.target.id==='sheet' || e.target.closest('[data-close]')) closeSheet(); });
document.addEventListener('keydown', e => { if(e.key==='Escape'){ if(!$('#sheet').hidden) closeSheet(); else if(!$('#player').hidden) confirmClosePlayer(); } });   // a sheet over the player closes first

/* ---------- Navigation ---------- */
const VIEWS = ['today','programs','run','stretch','cycle','progress'];
function go(v){ if(!VIEWS.includes(v)) v = 'today'; view = v; if(location.hash !== '#'+v) history.replaceState(null,'','#'+v); render(); window.scrollTo(0,0); }
window.addEventListener('hashchange', () => go(location.hash.slice(1)));
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if(g){ e.preventDefault(); go(g.dataset.go); } });

function render(){
  P.setCaliState(S.cali || {}, {bar: !!S.hasBar});
  if(!user) return;
  applyLook(); if(view==='cycle' && !cycleOn()) view = 'today';
  VIEWS.forEach(v => { $('#v-'+v).hidden = v!==view; });
  document.querySelectorAll('#tabs [data-go]').forEach(b => b.setAttribute('aria-current', b.dataset.go===view ? 'page' : 'false'));
  ({today:renderToday, programs:renderPrograms, run:renderRun, stretch:renderStretch, cycle:renderCycle, progress:renderProgress})[view]();
}

/* =====================================================================
   TODAY
   ===================================================================== */
function estMins(sess){ let n = 0, t = 0; (sess.ex||[]).forEach(b => { if(b.emom){ t += b.emom; return; } if(b.total){ t += Math.round(b.total / 12); return; } (b.ss||[b]).forEach(x => { n += x.sets; }); }); return Math.round(3 + n*1.6 + t + 5); }
function cycleChip(){
  if(!cycleOn() || !periods.length) return '';
  const st = P.cycleStats(periods), day = P.cycleDay(st, TODAY()), ph = P.phase(st, day);
  return ph ? `<button class="chip" data-go="cycle" type="button" style="border:0">🌸 Cycle day ${day} · ${esc(ph.n)}</button>` : '';
}
function renderToday(){
  const date = TODAY(), pw = periodWeek(date), plan = P.planFor(S, date, {periodWeek:pw}), p = P.program(S.program);
  const h = new Date().getHours(), first = (user.displayName||'').split(' ')[0];
  const wk = P.programWeek(S, date), rw = S.runStart ? P.runWeek(S, date) : 0;
  const pending = logs.filter(l => l.pendingCal && !l.calId).length;
  let html = '';
  if(pending && S.calendarId) html += `<div class="banner"><span>📅 ${pending} workout${pending>1?'s':''} waiting to go in your Exercise calendar.</span><button class="btn" id="syncNow" type="button">Add now</button></div>`;
  html += `<h1>${h<12?'Good morning':h<17?'Good afternoon':'Good evening'}${first?', '+esc(first):''}! 👋</h1>
    <p class="sub">${S.program && wk>=1 && wk<=p.weeks ? `Week ${wk} of ${esc(p.name)}` : 'No program running'}${S.addon && S.addon.id && P.addonWeek(S, date) >= 1 && P.addonWeek(S, date) <= (P.PROGRAMS.find(q => q.id === S.addon.id) || {weeks:0}).weeks ? ` + week ${P.addonWeek(S, date)} of ${esc(P.program(S.addon.id).name)}` : ''}${rw && rw<=P.runPlan(S).length ? ` · run week ${rw} of ${P.runPlan(S).length}` : ''}</p>
    ${missedCardHTML()}
    <div class="row" style="margin-bottom:12px">${cycleChip()}${pw && pw.mode!=='none' ? `<button class="chip" id="pwChange" type="button" style="border:0">${pw.mode==='pause'?'🛋️ Paused':pw.mode==='rest'?'😴 Rest and recovery':'🌸 Gentle'} this week${P.isHeld(S, date)?' · doesn’t count':''} · change</button>` : ''}</div>
    ${S.program || S.runStart ? `<div class="row" style="gap:8px;margin:-4px 0 12px"><button class="chip" type="button" data-addrun="1" style="border:0">🏃‍♀️ Add an easy run this week</button>${pw && pw.mode!=='none' ? '' : '<button class="chip" type="button" data-easier="1" style="border:0">😮‍💨 Need an easier week?</button>'}</div>` : ''}`;
  // week strip
  const mon = P.monday(date);
  html += `<div class="card"><div class="week">${P.DAY_NAMES.map((dn,i) => { const d = P.addDays(mon,i), pl = P.planFor(S, d, {periodWeek:periodWeek(d)}).filter(x=>!x.night && !x.optional);
      const done = logs.some(l => l.date===d && l.kind!=='stretch-night' && !(l.planKey==='night'));
      const sk = !done && skipOn(d), run = pl.some(x=>x.kind==='run'), cls = (done ? 'done' : sk ? 'skip' : run ? 'run' : pl.length ? 'plan' : '') + (d===date ? ' today' : '');
      return `<button type="button" class="wd" data-day="${d}" aria-label="${dn} ${P.parse(d).getDate()}${sk ? ', time off: ' + esc(reasonOf(sk)[2]) : ''}: see the day"><div class="d" style="${d===date?'color:var(--blue);font-weight:800':''}">${d===date?'Today':dn}</div><div class="n ${cls}${isPeriodDay(d)?' flow':''}">${done?'✓':sk?reasonOf(sk)[1]:P.parse(d).getDate()}</div></button>`; }).join('')}</div>
    <div class="row" style="justify-content:center;gap:8px"><button type="button" class="calbtn" data-week="${P.monday(date)}">🗓️ Week</button><button type="button" class="calbtn" data-cal="${date.slice(0,7)}">📅 Calendar ⌄</button></div>
    <p class="note" style="margin:6px 0 0">● done · ○ planned · <span style="color:#7A9A1E">●</span> run${cycleOn()?' · 🌸 period':''}${(S.skips||[]).length ? ' · ⏸ time off' : ''}</p></div>`;
  // today's sessions (or a time-off card, if today is skipped)
  const off = skipOn(date), peek = off && skipPeek === date;
  if(off) html += skipCardHTML(off, date, peek);
  const main = off && !peek ? [] : plan.filter(x => !x.night && !x.optional);
  if(!S.program) html += `<div class="tint c-pink" style="margin-top:12px"><p class="kicker">Get started</p><p class="big">Choose a program</p><p class="muted">Pick from 11 programs. Weeks run Monday to Sunday.</p><button class="btn" data-go="programs" type="button">See programs</button></div>`;
  main.forEach(x => {
    const d = isDone(date, x.key);
    if(x.kind==='strength'){
      const c = x.period ? 'c-peach' : 'c-'+(P.program(x.program || S.program).c||'pink');
      html += `<div class="tint ${c} hero" style="margin-top:12px"><div class="mm-float">${muscleBlock(sessionIds(x.session), 104, false)}</div><p class="kicker">${x.period?'Period week':'Today'}</p><p class="big"><button type="button" class="ovt" data-overview="${x.key}|${date}" aria-label="See the full ${esc(x.title)} workout">${esc(x.title)} <span aria-hidden="true">›</span></button></p>
        <p class="muted" style="margin:0 0 10px">${esc((x.session.ex||[]).map(b => (b.ss||[b]).map(i=>i.label||P.EX[i.id].n).join(' + ')).slice(0,3).join(' · '))}${x.session.ex.length>3?' and more':''}</p>
        <div class="row" style="margin-bottom:12px">${x.session.style?`<span class="chip">✨ ${esc(x.session.style)}</span>`:''}<span class="chip">⏱ about ${estMins(x.session)} min</span>${x.gym?'<span class="chip">🏋️ Gym stations</span>':''}${x.gentle?'<span class="chip">🌸 Gentler version</span>':''}${x.week?`<span class="chip">Week ${x.week}</span>`:''}${x.addon && x.addon.name ? `<span class="chip">➕ ${esc(x.addon.e + ' ' + x.addon.name)} to finish</span>` : x.addon ? `<span class="chip">➕ ${esc(P.program(x.program).name)}</span>` : ''}</div>
        ${d ? `<div class="row"><span class="chip" style="background:var(--btn);color:var(--btnInk)">✓ Done${logs.filter(l=>l.date===date && l.planKey===x.key).length>1 ? ' ×'+logs.filter(l=>l.date===date && l.planKey===x.key).length : ''}</span><button class="btn soft" type="button" data-start="${x.key}">↻ Do another session</button><button class="btn soft" type="button" data-fin="1">➕ Add a finisher</button><button class="btn soft" type="button" data-undo="${d.id}">Undo</button></div>`
            : `<div class="row"><button class="btn" type="button" data-start="${x.key}">▶ Start workout</button><button class="btn soft" type="button" data-overview="${x.key}|${date}">👀 Overview</button><button class="btn soft" type="button" data-more="${x.key}" aria-label="More options for ${esc(x.title)}">⋯ More</button></div>`}
        ${!d && P.program(S.program).restNote ? `<p class="note" style="margin:10px 0 0">💛 ${esc(P.program(S.program).restNote)}</p>` : ''}</div>`;
    } else if(x.kind==='run' && x.extra){
      html += `<div class="tint c-lime" style="margin-top:12px"><p class="kicker">Extra run · just this week</p><p class="big">${x.mins ? x.mins+' min easy' : 'Easy, by feel'}</p><p class="muted" style="margin:0 0 10px">${x.mins ? 'Slow and chatty. Walk breaks are welcome.' : 'No time or distance to hit. Run, walk, stop when you’ve had enough.'}</p>
        ${d ? `<div class="row"><span class="chip" style="background:var(--btn);color:var(--btnInk)">✓ ${esc(P.eventTitle(d))}</span><button class="btn soft" type="button" data-undo="${d.id}">Undo</button></div>`
            : `<div class="row"><button class="btn" type="button" data-run="${x.key}">▶ Start run</button><button class="btn soft" type="button" data-logrun="${x.key}">Log a run</button><button class="btn soft" type="button" data-xrundel="${x.key.slice(5)}">Remove</button></div>`}</div>`;
    } else if(x.kind==='run'){
      const next = nextRunKm(), note = P.runNotes(S)[(x.week||1)-1];
      html += `<div class="tint c-lime" style="margin-top:12px"><p class="kicker">Run · week ${x.week}</p><p class="big">${next.km} km easy</p><p class="muted" style="margin:0 0 10px">${esc(next.why || note || 'Chatty pace. Walk breaks are welcome.')}</p>${d ? '' : '<p class="note heattip" style="margin:-4px 0 10px;color:var(--ink)"></p>'}
        ${d ? `<div class="row"><span class="chip" style="background:var(--btn);color:var(--btnInk)">✓ ${esc(P.eventTitle(d))}</span><button class="btn soft" type="button" data-undo="${d.id}">Undo</button></div>`
            : `<div class="row"><button class="btn" type="button" data-run="${x.key}">▶ Start run</button><button class="btn soft" type="button" data-logrun="${x.key}">Log a run</button><button class="btn soft" type="button" data-more="${x.key}" aria-label="More options for the run">⋯ More</button></div>
               ${runExtrasHTML()}`}</div>`;
    } else if(x.kind==='stretch'){
      const vidTurn = deepThisWeek() % 2 === 1;   // alternate: app stretch first, a video the second time
      html += `<div class="tint c-sky" style="margin-top:12px"><p class="kicker">Deep stretch · ${deepThisWeek()} of 2 this week</p><p class="big">${vidTurn ? 'Video stretch day' : 'App stretch day'}</p><p class="muted" style="margin:0 0 10px">${vidTurn ? 'Pick a Mady Morrison stretch for wherever you feel tight, then mark it done.' : 'About 25 minutes, all over, and different every time.'}</p>
        ${d ? `<div class="row"><span class="chip" style="background:var(--btn);color:var(--btnInk)">✓ Done</span><button class="btn soft" type="button" data-undo="${d.id}">Undo</button></div>`
          : `<div class="row">${vidTurn ? `<a class="btn" href="https://www.youtube.com/@madymorrison/videos" target="_blank" rel="noopener">▶ Mady Morrison videos ↗</a><button class="btn soft" type="button" data-stretch="deep" data-key="deep">App stretch instead</button>` : `<button class="btn" type="button" data-stretch="deep" data-key="deep">▶ Start app stretch</button><a class="btn soft" href="https://www.youtube.com/@madymorrison/videos" target="_blank" rel="noopener">Video instead ↗</a>`}<button class="btn soft" type="button" data-quick="deep">Mark done</button></div>`}</div>`;
    }
  });
  if(S.program && !off && !main.some(x=>x.kind==='strength')) html += `<div class="card" style="margin-top:12px"><p class="kicker muted">Rest day</p><p style="margin:4px 0 0">No strength session today. Enjoy it! 🌿 Feel like moving anyway? Try a finisher or log something below.</p><div class="row" style="margin-top:10px"><button class="btn soft" type="button" data-anyfor="rest">🔄 Pick any workout</button><button class="btn soft" type="button" data-skip="${date}">⏸ Taking time off?</button></div></div>`;
  const actCh = Object.entries(S.challenges||{}).filter(([id,c]) => c && !c.done && P.CHALLENGES.some(x => x.id === id));
  if(actCh.length) html += `<div class="card" style="margin-top:12px"><p class="kicker muted" style="margin:0 0 2px">Your challenge${actCh.length>1?'s':''} 🏆</p>${actCh.map(([id,c]) => challengeRow(id,c)).join('')}</div>`;
  if(testDue() && !logs.some(l=>l.date===date && l.kind==='test')) html += `<div class="tint c-lime" style="margin-top:12px"><p class="kicker">${tests.length ? 'Every 6 weeks' : 'Your starting point'}</p><p class="big">🏆 Fitness test day</p><p class="muted">Eight quick tests, about 25 minutes${tests.length ? ', to see how far you’ve come since '+esc(tests[tests.length-1].date) : ''}.</p><div class="row"><button class="btn" type="button" data-starttest="1">▶ Start the tests</button></div></div>`;
  const todays = logs.filter(l => l.date===date).sort((a,b)=>(a.at||0)-(b.at||0));
  if(todays.length) html += `<div class="card" style="margin-top:12px"><p class="kicker muted" style="margin:0 0 4px">Done today 🎉</p>${todays.map(l=>`<div class="item" style="padding:8px 0"><span class="ic ${l.kind==='run'?'c-lime':l.kind==='stretch'?'c-lilac':l.kind==='finisher'?'c-peach':'c-pink'}" style="width:34px;height:34px;font-size:16px">${l.kind==='run'?'🏃‍♀️':l.kind==='stretch'?'🌿':l.kind==='finisher'?'🔥':isWalk(l)?walkIcon(l):l.manual?'✨':'💪'}</span><span><b style="font-size:15px">${esc(P.eventTitle(l))}</b>${l.mins||(isWalk(l)&&l.km)?`<span class="s">${[isWalk(l)&&l.km?l.km+' km':'', l.mins?l.mins+' min':''].filter(Boolean).join(' · ')}</span>`:''}</span><button class="btn soft" type="button" data-undo="${l.id}" aria-label="Remove ${esc(P.eventTitle(l))}">Remove</button></div>`).join('')}</div>`;
  const wkWalk = walkTotals(thisWeek(), P.addDays(thisWeek(), 6)), wkRide = walkTotals(thisWeek(), P.addDays(thisWeek(), 6), true);
  const wkLine = [wkWalk.km ? `🚶‍♀️ ${fmtKm(wkWalk.km)} km` : '', wkRide.km ? `🚲 ${fmtKm(wkRide.km)} km` : ''].filter(Boolean).join(' · ');
  html += `<div class="grid2" style="margin-top:14px"><button class="btn line" type="button" data-walk="1" style="padding:14px">🚶‍♀️ Walk, hike or ride${wkLine ? `<span style="display:block;font-weight:600;font-size:12.5px;opacity:.75">${wkLine} this week</span>` : ''}</button><button class="btn line" id="logOwn" type="button" style="padding:14px">➕ Log a workout</button></div><button class="btn line wide" id="openTimer" type="button" style="margin-top:10px;padding:13px">⏱️ Workout timer<span style="font-weight:600;font-size:12.5px;opacity:.75"> · EMOM, intervals, AMRAP</span></button>`;
  // tonight
  const nd = isDone(date,'night');
  html += `<div class="tint c-lilac" style="margin-top:12px"><p class="kicker">Tonight 🌙</p><p class="big" style="font-size:22px">10-minute wind-down stretch</p>
    ${nd ? `<div class="row"><span class="chip" style="background:var(--btn);color:var(--btnInk)">✓ Done</span><button class="btn soft" type="button" data-undo="${nd.id}">Undo</button></div>` : `<div class="row"><button class="btn" type="button" data-stretch="night" data-key="night">▶ Start</button><button class="btn soft" type="button" data-quick="night">Mark done</button></div>`}</div>`;
  plan.filter(x => x.optional && x.kind==='strength').forEach(x => { const od = isDone(date, x.key), op = P.program(x.program);
    html += `<div class="tint c-${op.c||'lilac'}" style="margin-top:12px"><p class="kicker">Optional · week ${x.week}</p><p class="big" style="font-size:22px"><button type="button" class="ovt" data-overview="${x.key}|${date}">${esc(x.title)} <span aria-hidden="true">›</span></button></p>
      <p class="muted" style="margin:0 0 10px">${esc(op.optionalNote || 'Only if you feel like it.')} · about ${estMins(x.session)} min</p>
      ${od ? `<div class="row"><span class="chip" style="background:var(--btn);color:var(--btnInk)">✓ Done</span><button class="btn soft" type="button" data-undo="${od.id}">Undo</button></div>`
           : `<div class="row"><button class="btn" type="button" data-start="${x.key}">▶ Start</button><button class="btn soft" type="button" data-overview="${x.key}|${date}">👀 Overview</button></div>`}</div>`; });
  const opt = plan.find(x=>x.optional && x.kind==='run');
  if(opt && !isDone(date, opt.key)) html += `<div class="card" style="margin-top:12px"><div class="item" style="padding:0;border:0"><span class="ic c-lime">🏃‍♀️</span><span><b>Optional easy run</b><span class="s">About 3 km, only if you feel like it</span></span><button class="btn soft" type="button" data-run="runopt">Start</button></div></div>`;
  // finishers
  html += `<h2>Finishers <small>tack one on the end</small></h2><div class="grid3">${P.FINISHERS.map(f=>`<button class="tile c-${f.c}" type="button" data-finisher="${f.id}"><span class="e">${f.e}</span><b>${esc(f.name)}</b><span>${f.mins.join(' or ')} min</span></button>`).join('')}<button class="tile" style="background:var(--card);box-shadow:inset 0 0 0 1.5px var(--line)" type="button" data-finisher="surprise"><span class="e">🎲</span><b>Surprise me</b><span>fits your time</span></button></div>
    <h2>Evolve & my finishers <small>rounds of reps</small></h2><div class="grid2">${EVOLVE_FINISHERS.map(f=>`<button class="tile c-${f.badge==='Evolve'?'lilac':'peach'}" type="button" data-evfin="${f.id}"><span class="badge">${esc(f.badge)}</span><span class="e">${f.e}</span><b>${esc(f.name)}</b><span>${f.rounds} rounds · ${f.items.length} moves</span></button>`).join('')}</div>`;
  // challenges
  const act = Object.entries(S.challenges||{}).filter(([id,c]) => c && !c.done);
  html += `<h2>Challenges <small><button class="link" style="border:0;background:none;padding:0" id="browseCh" type="button">Browse</button></small></h2>`;
  html += act.length ? `<p class="empty">Your challenge${act.length>1?'s are':' is'} up the top, under today’s workout. ☝️</p>` : `<p class="empty">No challenge running. Sprinkle one in whenever you like.</p>`;
  $('#v-today').innerHTML = html;
  document.querySelectorAll('#v-today .heattip').forEach(heatTip);
  watchLink0();
}
function isPeriodDay(d){ return cycleOn() && periods.some(p => d >= p.start && d < P.addDays(p.start, p.days||5)); }
function deepThisWeek(){ const m = thisWeek(); return logs.filter(l => l.planKey==='deep' && P.monday(l.date)===m).length; }
/* Missed a week? Repeat it: moves the program (or run plan) start back by a week,
   so this week picks up where you left off instead of jumping ahead. */
function shiftWeek(which, days){
  const upd = {};
  if(which !== 'run' && S.programStart) upd.programStart = P.addDays(S.programStart, days);
  if(which !== 'program' && S.runStart) upd.runStart = P.addDays(S.runStart, days);
  Object.assign(S, upd); metaSave(upd); render();
}
function missedLastWeek(){
  const lastMon = P.addDays(P.monday(TODAY()), -7), days = [0,1,2,3,4,5,6].map(i => P.addDays(lastMon, i));
  if((S.skipChecked||{})[lastMon]) return null;
  const inWeek = l => l.date >= lastMon && l.date < P.monday(TODAY());
  let strength = 0, strengthDone = logs.filter(l => inWeek(l) && l.kind==='strength').length, run = false;
  days.forEach(d => P.planFor(S, d).forEach(x => { if(x.kind==='strength') strength++; if(x.kind==='run' && !x.optional) run = true; }));
  const runDone = logs.some(l => inWeek(l) && l.kind==='run');
  const missStrength = strength > 0 && strengthDone === 0 && P.programWeek(S, lastMon) >= 1;
  const missRun = run && !runDone;
  return missStrength || missRun ? {lastMon, missStrength, missRun} : null;
}
function missedCardHTML(){
  const m = missedLastWeek(); if(!m) return '';
  const what = m.missStrength && m.missRun ? 'workouts or run' : m.missRun ? 'run' : 'workouts';
  const lastSk = [0,1,2,3,4,5,6].map(i => skipOn(P.addDays(m.lastMon, i))).find(Boolean);
  return `<div class="tint c-peach" style="margin:0 0 14px"><p class="kicker">Missed last week?</p><p style="margin:0 0 10px">${lastSk ? `You had time off last week (${reasonOf(lastSk)[1]} ${esc(reasonOf(lastSk)[2].toLowerCase())}).` : `No ${what} were logged last week.`} Repeat that week so you pick up where you left off, rather than jumping ahead. (Life happens! 💛)</p>
    <div class="row">${m.missRun && S.runStart ? `<button class="btn" type="button" data-repeat="run">Repeat the run week</button>` : ''}${m.missStrength ? `<button class="btn${m.missRun ? ' soft' : ''}" type="button" data-repeat="program">Repeat the workout week</button>` : ''}${m.missRun && m.missStrength && S.runStart ? `<button class="btn soft" type="button" data-repeat="both">Repeat both</button>` : ''}<button class="btn soft" type="button" data-repeat="no">Carry on</button></div></div>`;
}
// Warm-up, run and cool-down are separate: none flows into the next (runs are often logged afterwards)
function runExtrasHTML(){
  const warmDone = isDone(TODAY(),'prerun'), coolDone = isDone(TODAY(),'post');
  return `<div class="runx">
    <div class="runx-i"><span class="runx-k">Before</span><b>⚡ 5-min warm-up</b><span class="s">Leg swings, lunges, drills</span><div class="row" style="gap:6px;margin-top:8px">${warmDone ? '<span class="chip">✓ Done</span>' : `<button class="btn rx-go" type="button" data-stretch="prerun" data-key="prerun">Start</button>`}<a class="rx-yt" href="https://www.youtube.com/results?search_query=5+minute+dynamic+warm+up+before+running" target="_blank" rel="noopener">YouTube ↗</a></div></div>
    <div class="runx-i"><span class="runx-k">After</span><b>🌿 5-min cool-down</b><span class="s">Quads, calves, hips</span><div class="row" style="gap:6px;margin-top:8px">${coolDone ? '<span class="chip">✓ Done</span>' : `<button class="btn rx-go" type="button" data-stretch="post" data-key="post">Start</button>`}<a class="rx-yt" href="https://www.youtube.com/results?search_query=5+minute+cool+down+stretch+after+running" target="_blank" rel="noopener">YouTube ↗</a></div></div>
  </div>`;
}
function nextRunKm(week){
  const rw = Math.min(week || P.runWeek(S, TODAY()), P.runPlan(S).length), planned = P.runPlan(S)[rw-1];
  if(week) return {km:planned};
  const runs = logs.filter(l => l.kind==='run' && l.planKey==='run').sort((a,b)=>(b.at||0)-(a.at||0));
  const last = runs[0];
  if(last && last.knee && last.knee!=='good' && last.km && planned > last.km) return {km:+last.km, why:`Your knee was ${last.knee==='sore'?'sore':'a bit niggly'} last run, so this one stays at ${last.km} km. 💛`};
  return {km:planned};
}
function challengeRow(id, c){
  const ch = P.CHALLENGES.find(x=>x.id===id); if(!ch) return '';
  if(ch.km){ const m = TODAY().slice(0,7), km = logs.filter(l => (l.kind==='run' || l.type==='walk' || l.type==='hike') && l.date.slice(0,7)===m).reduce((a,l)=>a+(+l.km||0),0);
    return `<div class="item"><span class="ic c-lime">${ch.e}</span><span><b>${esc(ch.name)}</b><span class="s">${km.toFixed(1)} of ${ch.km} km</span><div class="prog" style="margin-top:6px"><i style="width:${Math.min(100,km/ch.km*100)}%"></i></div></span><button class="btn soft" type="button" data-chmanage="${id}" aria-label="Change or stop ${esc(ch.name)}" style="padding:8px 10px">⋯</button></div>`; }
  const dayN = Math.floor((P.parse(TODAY()) - P.parse(c.start))/864e5), ticked = (c.ticks||[]).includes(TODAY()), doneN = (c.ticks||[]).length;
  const more = `<button class="btn soft" type="button" data-chmanage="${id}" aria-label="Change or stop ${esc(ch.name)}" style="padding:8px 10px">⋯</button>`;
  if(dayN < 0) return `<div class="item"><span class="ic c-peach">${ch.e}</span><span><b>${esc(ch.name)}</b><span class="s">Starts ${P.DAY_NAMES[P.dow(c.start)]} ${P.parse(c.start).getDate()} ${F.MONTHS[P.parse(c.start).getMonth()].slice(0,3)} · day 1: ${esc(ch.target(0))}</span></span>${more}</div>`;
  if(dayN >= ch.days) return `<div class="item"><span class="ic c-peach">${ch.e}</span><span><b>${esc(ch.name)}</b><span class="s">Finished: ${doneN} of ${ch.days} days 🎉</span></span><button class="btn soft" type="button" data-chquit="${id}">Clear</button></div>`;
  return `<div class="item"><span class="ic c-peach">${ch.e}</span><span><b>${esc(ch.name)} · day ${dayN+1}</b><span class="s">Today: ${esc(ch.target(dayN))}</span><div class="prog" style="margin-top:6px"><i style="width:${doneN/ch.days*100}%"></i></div></span>${ch.timer ? `<button class="btn soft" type="button" data-chtimer="${id}" aria-label="Open the timer" style="padding:8px 10px">⏱️</button>` : ''}${more}<button class="tick" type="button" aria-pressed="${ticked}" aria-label="Done today" data-chtick="${id}">${ticked?'✓':''}</button></div>`;
}

/* clicks on Today and elsewhere */
document.addEventListener('click', async e => {
  const t = e.target.closest('button,a'); if(!t) return;
  const d = t.dataset;
  if(t.id==='syncNow'){ if(tok()) { await syncPending(); toast('Added to your calendar 📅'); } else connect(()=>syncPending()); return; }
  if(t.id==='logOwn') return manualSheet();
  if(t.id==='openTimer') return timerSheet();
  if(d.chtimer){ const ch = P.CHALLENGES.find(x => x.id === d.chtimer), c0 = (S.challenges || {})[d.chtimer]; const dn = c0 ? Math.floor((P.parse(TODAY()) - P.parse(c0.start))/864e5) : 0; return timerSheet({...ch.timer, moves: ch.id === 'kbemom7' ? `${10 + dn} swings` : ch.timer.moves}); }
  if(t.id==='browseCh') return challengesSheet();
  if(t.id==='pwChange') return feelingSheet(periodWeek().from || TODAY());
  if(d.easier) return feelingSheet(TODAY(), true);
  if(d.more) return moreSheet(d.more);
  if(d.walk) return walkSheet(d.walk === '1' ? null : d.walk);
  if(d.skip) return skipSheet(d.skip);
  if(d.skipedit) return skipSheet(null, d.skipedit);
  if(d.skipback) return skipBack(d.skipback);
  if(d.skippeek){ skipPeek = TODAY(); return render(); }
  if(d.addrun) return addRunSheet();
  if(d.gymday) return gymDaySheet(d.gymday);
  if(d.xrundel){ const wk = P.monday(TODAY()), all = {...(S.extraRuns||{})}; all[wk] = (all[wk]||[]).filter(r => r.id !== d.xrundel); if(!all[wk].length) delete all[wk];
    S.extraRuns = all; metaSave({extraRuns:all}); render(); return toast('Run removed'); }
  if(t.id==='openSettings') return settingsSheet();
  if(d.undo){ const l = logs.find(x=>x.id===d.undo); if(t.closest('#sheet')) closeSheet(); if(l) await removeLog(l); return; }
  if(d.quick){ const x = P.planFor(S, TODAY(), {periodWeek:periodWeek()}).find(i=>i.key===d.quick); if(x) saveLog({kind:x.kind, title:x.title, planKey:x.key, quick:true, program:x.program, week:x.week}); toast('Nice work! ✓'); return; }
  if(d.start){ const x = P.planFor(S, TODAY(), {periodWeek:periodWeek()}).find(i=>i.key===d.start); if(x) startStrength(x); return; }
  if(d.run){ return startRun(d.run); }
  if(d.runwhere){ return runWhereSheet(); }
  if(d.rweek){ return runWeekSheet(+d.rweek); }
  if(d.rwgo){ closeSheet(); return startRun('run', +d.rwgo); }
  if(d.rwlog){ closeSheet(); return setTimeout(() => runLogSheet('run', null, {week:+d.rwlog}), 250); }
  if(d.rwset){ closeSheet(); return setRunWeek(+d.rwset); }
  if(d.runprog){ return runStartSheet(d.runprog); }
  if(d.runstop){ if(!t.dataset.sure){ t.dataset.sure = 1; t.textContent = 'Tap again to stop'; return; }
    const hist = (S.runHistory||[]).slice(); hist.push({id:P.runProgram(S).id, start:S.runStart, end:TODAY()});
    await metaSave({runStart:null, runHistory:hist}); toast('Running plan stopped. Your runs are all still saved.'); return; }
  if(d.chmanage){ return challengeManageSheet(d.chmanage); }
  if(d.chday){ const [id, day] = d.chday.split('|'), c = {...(S.challenges||{})[id]}; c.start = day; c.ticks = (c.ticks||[]).filter(x => x >= day);
    await metaSave({challenges:{...(S.challenges||{}), [id]:c}}); closeSheet(); toast(day === TODAY() ? 'Starts today! 🏆' : `Now starts ${P.DAY_NAMES[P.dow(day)]} ${P.parse(day).getDate()} 🏆`); return; }
  if(d.logrun){ return runLogSheet(d.logrun, null); }
  if(d.stretch){ return startStretch(d.stretch, d.key || null); }
  if(d.finisher){ return finisherSheet(d.finisher); }
  if(d.evfin){ return evFinisherSheet(d.evfin); }
  if(d.evfinstart){ const f = EVOLVE_FINISHERS.find(x => x.id === d.evfinstart); closeSheet(); return startStrength({key:'fin-'+f.id, kind:'strength', slot:'A', title:f.name, session:finisherSession(f), logKind:'finisher'}); }
  if(d.anyfor){ return anytimeSheet(d.anyfor); }
  if(d.weekpick){ return weekPickSheet(); }
  if(d.swapin){ const [key, day] = d.swapin.split('|'); return swapIntoToday(key, day); }
  if(d.pickprog){ const [pid, key] = d.pickprog.split('|'); return pickProgramSheet(pid, key); }
  if(d.chsheet){ return challengesSheet(); }
  if(d.anyprog){ const [pid, slot, wk, key] = d.anyprog.split('|'), p = P.PROGRAMS.find(q => q.id === pid); if(!p) return;
    const sess = p.weeksData ? P.explicitSession(p, slot, +wk) : P.sessionFor(p.days[slot], +wk), x = P.planFor(S, TODAY(), {periodWeek:periodWeek()}).find(i => i.key === key);
    const title = p.id === S.program ? p.days[slot].title : `${p.days[slot].title} · ${p.name}`;
    closeSheet(); return startStrength({...(x || {key:'any-'+pid+'-'+slot, kind:'strength', slot, program:pid, week:+wk}), slot, title, session:sess, swappedFrom: x ? x.title : null}); }
  if(d.anytime){ const [id, key] = d.anytime.split('|'), a = ANYTIME.find(x => x.id === id), x = P.planFor(S, TODAY(), {periodWeek:periodWeek()}).find(i => i.key === key);
    closeSheet(); return startStrength({...(x || {key:'any-'+id, kind:'strength', slot:'A'}), title:a.name, session:a.session, swappedFrom: x ? x.title : null}); }
  if(d.mob){ const m = MOBILITY.find(x => x.id === d.mob); return startStrength({key:'mob-'+m.id, kind:'strength', slot:'A', title:m.name, session:m.session, logKind:'stretch'}); }
  if(d.mobsee){ return mobilitySheet(d.mobsee); }
  if(d.fin){ return finisherSheet('pick'); }
  if(d.chtick){ const c = {...(S.challenges||{})[d.chtick]}; const tk = new Set(c.ticks||[]); tk.has(TODAY()) ? tk.delete(TODAY()) : tk.add(TODAY()); c.ticks = [...tk]; await metaSave({challenges:{...(S.challenges||{}), [d.chtick]:c}}); return; }
  if(d.chquit){ if(t.dataset.confirm && !t.dataset.sure){ t.dataset.sure = 1; t.textContent = 'Tap again to stop'; return; }
    const all = {...(S.challenges||{})}; delete all[d.chquit]; await F.put('~move_meta', {...S, id:'state', challenges:all}); closeSheet(); toast('Challenge stopped'); return; }
  if(d.chjoin){ return challengeStartSheet(d.chjoin); }
  if(d.chgo){ const [id, day] = d.chgo.split('|'); await metaSave({challenges:{...(S.challenges||{}), [id]:{start:day, ticks:[]}}}); closeSheet();
    toast(day === TODAY() ? 'Challenge started! 🏆' : `Challenge starts ${P.DAY_NAMES[P.dow(day)]} ${P.parse(day).getDate()} 🏆`); return; }
  if(d.addonpick){ closeSheet(); return setTimeout(() => addonSheet(d.addonpick === '1' ? null : d.addonpick), 250); }
  if(d.prog){ return programSheet(d.prog); }
  if(d.editcycle){ return editCycleSheet(d.editcycle); }
  if(d.metric){ return metricSheet(d.metric); }
  if(d.starttest){ return startTests(); }
  if(d.overview){ const [key, day] = d.overview.split('|'); return overviewSheet(key, day); }
  if(d.startany){ const [key, day] = d.startany.split('|'); return startAnyWorkout(key, day); }
  if(d.day){ return daySheet(d.day); }
  if(d.cal){ return calendarSheet(d.cal); }
  if(d.week){ return weekSheet(d.week); }
  if(d.repeat){ const lastMon = P.addDays(P.monday(TODAY()), -7), skipChecked = {...(S.skipChecked||{}), [lastMon]: true}; S.skipChecked = skipChecked; metaSave({skipChecked});
    if(d.repeat !== 'no'){ shiftWeek(d.repeat === 'both' ? 'all' : d.repeat, 7); toast(d.repeat==='run' ? 'Run week repeated ✓' : d.repeat==='program' ? 'Workout week repeated ✓' : 'Both repeated ✓'); } else render(); return; }
  if(d.shiftweek){ const [w, n] = d.shiftweek.split('|'); shiftWeek(w, +n); return settingsSheet(); }
  if(d.exstats){ exBack = null; return exStatsSheet(d.exstats); }
  if(d.allex){ return allExercisesSheet(); }
  if(d.runmode){ runMode = d.runmode; return render(); }
  if(d.skill){ return skillSheet(d.skill); }
  if(d.skillset){ return skillSettingsSheet(); }
  if(t.id==='mAdd') return addMetricsSheet();
  if(t.id==='mChoose') return chooseMetricsSheet();
});

/* =====================================================================
   PLAYER (strength, finishers, stretches, runs)
   ===================================================================== */
let PL = null, plTimer = null, wake = null;
async function keepAwake(on){ try{ if(on && 'wakeLock' in navigator) wake = await navigator.wakeLock.request('screen'); else if(!on && wake){ await wake.release(); wake = null; } }catch(e){} }
function openPlayer(){ $('#player').hidden = false; document.body.classList.add('inplayer'); document.body.style.overflow='hidden'; keepAwake(true); }
function closePlayer(){ closeAll(); clearProgress(); clearInterval(plTimer); plTimer = null; quiet(); PL = null; $('#player').hidden = true; document.body.classList.remove('inplayer'); document.body.style.overflow=''; keepAwake(false); render(); }
function confirmClosePlayer(){ if(!PL || PL.finished || confirm('Leave this workout? Anything not saved will be lost.')) closePlayer(); }
const playerClick = e => { if(e.target.closest('[data-pclose]')) confirmClosePlayer(); else if(e.target.closest('[data-pback]')){ closeAll(); goBack(); } else if(e.target.closest('[data-swapex]')) swapPanel();
  else if(e.target.closest('[data-pall]')) drawAll(); else if(e.target.closest('[data-pnow]')) closeAll();
  else if(e.target.closest('[data-pex]')){ exBack = null; exStatsSheet(e.target.closest('[data-pex]').dataset.pex); }
  else if(e.target.closest('[data-pnext]')) doNext(e.target.closest('[data-pnext]').dataset.pnext); };
$('#player').addEventListener('click', playerClick); $('#pall').addEventListener('click', playerClick);
// Swap the current exercise for another that works the same muscles (for the rest of this workout)
function swapPanel(){
  const s = PL.steps[PL.i]; if(!s) return;
  const alts = P.alternativesFor(s.id, M.WORKS);
  clearInterval(plTimer); quiet();
  $('#player').innerHTML = `<div class="in">${header(PL.x.title || 'Workout')}<div class="now"><p class="kicker">Swap ${esc(s.label || nameOf(s.id))} for…</p>
    <p class="note" style="margin:0 0 10px">These work the same muscles. Your choice is used for the rest of this workout.</p>
    <div class="stack" style="gap:8px">${alts.map(a => { const w = M.worked([a]); return `<button type="button" class="item" data-swapto="${a}" style="width:100%;border:0;background:var(--soft);border-radius:14px;padding:10px 12px;text-align:left;color:inherit;cursor:pointer"><span><b style="font-size:15px">${esc(nameOf(a))}</b><span class="s">${esc(P.gear(a))}${w.main.length ? ' · ' + esc(M.label(w.main)) : ''}</span></span></button>`; }).join('') || '<p class="note">No close swaps for this one.</p>'}</div>
    <button type="button" class="btn soft wide" id="swapCancel" style="margin-top:12px">Keep ${esc(s.label || nameOf(s.id))}</button></div></div>`;
  $('#swapCancel').onclick = () => drawStep();
  document.querySelectorAll('[data-swapto]').forEach(b => b.onclick = () => {
    const to = b.dataset.swapto, from = s.id;
    for(let k = PL.i; k < PL.steps.length; k++){ const st = PL.steps[k]; if(st.id !== from) continue;
      const reps = st.type==='set' || st.type==='hold' ? P.fitReps(to, st.reps, 0) : st.reps, timed = /\d\s*s\b/.test(String(reps));
      PL.steps[k] = {...st, id:to, label:undefined, reps, type: st.type==='timed' ? 'timed' : (timed ? 'hold' : 'set'), secs: timed ? (+String(reps).match(/\d+/)[0] || st.secs) : st.secs, sides: timed && /each/.test(String(reps)) }; }
    toast(`Swapped to ${nameOf(to)} ✓`); drawStep();
  });
}
function goBack(){
  if(!PL || !canGoBack()) return;
  clearInterval(plTimer); quiet();
  if(PL.kind==='strength'){
    const prev = PL.hist.pop(), st = PL.steps[prev];
    if(PL.logged && PL.logged[prev]){ const arr = PL.sets[st.id] || []; arr.pop(); if(!arr.length) delete PL.sets[st.id]; delete PL.logged[prev]; }
    PL.i = prev; drawStep(); toast('Back to '+nameOf(st.id)+(st.type==='set' ? `, set ${st.round}` : ''));
  } else if(PL.kind==='finisher'){ PL.i = Math.max(0, PL.i-1); drawInterval(false); }
  else if(PL.kind==='stretch'){ PL.i = Math.max(0, PL.i-1); drawStretch(); }
  else if(PL.kind==='run'){ PL.p = Math.max(0, PL.p-1); PL.phaseStart = Date.now(); drawRun(); }
}

function swap(id, gentle){ return gentle && P.EX[id] && P.EX[id].low ? P.EX[id].low : id; }
function perSide(reps){ return /each/.test(String(reps)); }
const gearChip = id => `<span class="chip" style="background:var(--soft)">🏋️ ${esc(P.gear(id))}</span>`;
/* A countdown that runs off the real clock, so it stays right while the phone is in
   another app; when you come back it catches up (and moves on if time is up). */
function countdown(secs, onTick, onDone){
  let end = Date.now() + secs*1000, held = null, last = null;
  const step = () => { if(held !== null) return; const left = Math.max(0, Math.ceil((end - Date.now())/1000));
    if(left !== last){ last = left; onTick(left); } if(left <= 0){ clearInterval(plTimer); onDone(); } };
  clearInterval(plTimer); plTimer = setInterval(step, 250); step();
  return { pause(){ if(held === null) held = end - Date.now(); }, resume(){ if(held !== null){ end = Date.now() + held; held = null; } }, add(s){ end += s*1000; last = null; step(); }, get paused(){ return held !== null; } };
}
document.addEventListener('visibilitychange', () => { if(!document.hidden && PL) { /* timers catch up on their next tick */ } });
// A short "get ready" countdown before a timer starts. Calls done() when finished.
/* Countdown beeps (instead of spoken numbers, so they always match the screen):
   a short beep at 3, 2 and 1, and a longer, higher one on "Go". */
let beepCtx = null;
function beep(go){
  if(!voiceOn()) return;
  try{ beepCtx = audioCtx(); if(!beepCtx) return;
    const o = beepCtx.createOscillator(), g = beepCtx.createGain(), t = beepCtx.currentTime, len = go ? 0.45 : 0.16;
    o.type = 'sine'; o.frequency.value = go ? 1046 : 784; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(beepCtx.destination); o.start(t); o.stop(t + len + 0.05); }catch(e){}
}
const countBeep = n => { if(n === 3 || n === 2 || n === 1) beep(false); };
// The "get ready" countdown: the trainer says the exercise first, then beeps on 3, 2, 1 and Go.
function leadIn(el, label, clip, done, secs=3){
  say(clip);
  return countdown(secs, n => { if(n > 0){ el.innerHTML = `<span style="display:block;font-size:15px;font-weight:700;opacity:.75">${esc(label)}</span>${n}`; countBeep(n); } }, () => { beep(true); done(); });
}
function isTimed(reps){ return /\d\s*s\b/.test(String(reps)); }
function secsOf(reps){ const m = String(reps).match(/(\d+)\s*s/); return m ? +m[1] : 30; }

function startStrength(x){
  const sess = x.session, gentle = x.gentle || x.period, steps = [];
  const seed = P.daySeed(TODAY(), x.slot), warm = P.warmFor(sess.warm||'full', seed).map(([id, secs]) => [id, P.EX[id] && P.EX[id].side ? 20 : secs]);
  if(sess.warmItems) sess.warmItems.forEach(it => steps.push({type:'timed', warm:true, id:it.id, secs:it.secs, sides:it.sides, note:it.note, rest:10}));
  else warm.forEach(([id,s]) => { const sid = swap(id,gentle); steps.push({type:'timed', warm:true, id:sid, secs:s, sides: !!(P.EX[sid] && P.EX[sid].side), rest:10}); });
  // 5-minute calisthenics skill practice: two skills at your level, rotating each workout
  const isCaliProgram = sess.ex.some(b => (b.ss || [b]).some(i => i.cali));
  if(skillBlockOn() && !isCaliProgram && !sess.warmItems && !sess.noSkill){
    const focus = (S.skillFocus && S.skillFocus.length ? S.skillFocus : ['handstand','lsit','push','legs']).filter(k => P.CALI[k] && (!P.CALI[k].bar || S.hasBar));
    const n = logs.filter(l => l.kind === 'strength').length;
    [focus[n % focus.length], focus[(n + 1) % focus.length]].filter((k, i, a) => k && a.indexOf(k) === i).forEach(k => {
      const lv = P.caliLevel(k), timed = isTimed(lv.reps);
      for(let r = 1; r <= 2; r++) steps.push({type: timed ? 'hold' : 'set', skill:true, id:lv.id, round:r, sets:2, reps:lv.reps, secs: timed ? secsOf(lv.reps) : 0, sides: timed && /each/.test(lv.reps),
        note:`Skill practice · ${P.CALI[k].name} ladder, ${lv.tier} (step ${lv.index+1} of ${lv.count})`, rest:45});
    });
  }
  sess.ex.forEach((b, bi) => {
    if(b.emom){   // one EMOM step: the timer runs the whole block (gentler weeks run it 25% shorter)
      const list = b.ss.map(i => ({...i, id:swap(i.id, gentle)})), mins = gentle ? Math.max(list.length, Math.round(b.emom * 0.75 / list.length) * list.length) : b.emom;
      steps.push({type:'emom', id:list[0].id, list, mins, every:b.every || 60, head:b.head, note:b.note, label:`EMOM ${mins} min`, round:1, sets:1, rest:60, block:bi});
      return; }
    if(b.total){   // a total-reps target (e.g. 100 swings), broken up however you like
      const target = gentle ? Math.round(b.total * 0.7 / 5) * 5 : b.total;
      steps.push({type:'total', id:swap(b.id, gentle), target, reps:`${target} total`, head:b.head, note:b.note, round:1, sets:1, rest:b.rest || 60, block:bi});
      return; }
    const items = (b.ss || [b]).map(i => ({...i, id:swap(i.id, gentle), sets: gentle ? Math.max(2, i.sets-1) : i.sets}));
    const rounds = Math.max(...items.map(i=>i.sets));
    for(let r=1; r<=rounds; r++) items.forEach((it, k) => { if(r > it.sets) return; const lastInRound = k===items.length-1;
      steps.push({type: isTimed(it.reps) ? 'hold' : 'set', note:[r===1 && k===0 && b.head ? b.head : '', it.note || ''].filter(Boolean).join(' · ') || undefined, label:it.label, id:it.id, round:r, sets:it.sets, reps:it.reps, secs: isTimed(it.reps) ? secsOf(it.reps) : 0, sides: isTimed(it.reps) && perSide(it.reps), rest: lastInRound ? (it.rest||60) : 0, ss: items.length>1, block:bi}); });
  });
  if(sess.coolItems) sess.coolItems.forEach((it, k) => steps.push({type:'timed', cool:true, first:k===0, auto:k>0, id:it.id, secs:it.secs, sides:it.sides, note:it.note, rest:0}));
  else P.coolFor(sess.warm||'full', seed).forEach(([id, secs], k) => steps.push({type:'timed', cool:true, first:k===0, auto:k>0, id, secs, sides: !!(P.STRETCH[id] && P.STRETCH[id].side), rest:0}));
  PL = {kind:'strength', x, gentle, steps, i:0, sets:{}, started:Date.now()};
  if(sess.style) toast(`${sess.style}: ${sess.styleNote}`);
  openPlayer(); say(new Date().getHours()<11 ? "Good morning! Let's get moving." : null, "Let's start with a quick warm-up."); drawStep();
}
function canGoBack(){ return PL && (PL.kind==='strength' ? (PL.hist||[]).length > 0 : PL.kind==='run' ? PL.p > 0 : PL.i > 0); }
function header(title){ const n = PL.steps.length, i = Math.min(PL.i, n); return `<div class="bar"><button class="x" type="button" data-pclose>✕ Close</button><b style="text-align:center">${esc(title)}</b><span class="note">${i}/${n}</span></div>
  <div class="row" style="justify-content:space-between;margin-top:8px"><button class="x" type="button" data-pback ${canGoBack()?'':'disabled style="opacity:.4"'} aria-label="Go back to the previous ${PL.kind==='strength'?'set or exercise':'step'}">← Back</button>${PL.kind==='strength' ? '<button class="x" type="button" data-pall="1">📋 Whole workout</button>' : ''}</div><div class="pbar"><i style="width:${i/n*100}%"></i></div>`; }
function watchLink(id){ const ex = P.EX[id] || P.STRETCH[id]; return ex ? `<a class="chip link" href="${P.yt(ex.q)}" target="_blank" rel="noopener">▶ Watch how</a>` : ''; }
function nameOf(id){ return (P.EX[id] || P.STRETCH[id] || {n:id}).n; }
function nameOfStep(s){ return (s && s.cool ? (P.STRETCH[s.id] || P.EX[s.id]) : (P.EX[s.id] || P.STRETCH[s.id]) || {n:s.id}).n; }
function upNext(from, count=3){ return PL.steps.slice(from, from+count).map(s => `<div class="item" style="padding:8px 0"><span class="ic" style="width:32px;height:32px;font-size:15px;background:var(--line)">${s.type==='set'||s.type==='total'?'🏋️':s.warm?'🔥':'⏱'}</span><span><b style="font-size:14.5px">${esc(s.type==='total' ? nameOf(s.id) : s.label||nameOf(s.id))}</b><span class="s">${s.type==='emom' ? esc(s.list.map(x => nameOf(x.id)).join(' / ')) : s.type==='total' ? `${s.target} in total` : s.type==='set'?`Set ${s.round} of ${s.sets} · ${esc(P.repsLabel(s.id, s.reps))}`: (s.secs||'')+' s'+(s.sides?' each side':'')} · ${esc(P.gear(s.id))}</span></span><span></span></div>`).join(''); }

function drawStep(){
  clearInterval(plTimer);
  while(PL.steps[PL.i] && (PL.logged || {})[PL.i] && ['set','hold'].includes(PL.steps[PL.i].type)){ (PL.hist = PL.hist || []).push(PL.i); PL.i++; }   // already logged from the whole view
  saveProgress();
  if(allOpen()) setTimeout(() => { if(allOpen() && PL) drawAll(); }, 0);
  const s = PL.steps[PL.i]; const title = PL.x.title || 'Workout';
  if(!s) return finishStrength();
  if(PL.i>0 && PL.steps[PL.i-1].warm && !s.warm) say("Warm-up done. Let's get into it.");
  if(s.type==='emom') return drawEmomStep(s, title);
  if(s.type==='total') return drawTotalStep(s, title);
  if(s.type==='timed' || s.type==='hold'){
    // Phases: one timer, or left side, a 3-second switch, then right side
    const phases = s.sides ? [{label:'Left side', secs:s.secs}, {label:'Switch sides', secs:3, gap:true}, {label:'Right side', secs:s.secs}] : [{label:'', secs:s.secs}];
    let pi = 0, left = phases[0].secs, running = false, started = false;
    $('#player').innerHTML = `<div class="in">${header(title)}<div class="now ${s.warm?'c-peach':s.cool?'c-mint':''}"><div class="row" style="justify-content:space-between"><span class="kicker">${s.warm?'Warm-up':s.cool?'Cool-down':`Set ${s.round} of ${s.sets}`}</span>${watchLink(s.id)}</div><p class="name">${!s.warm && !s.cool && P.EX[s.id] ? `<button type="button" class="pexn" data-pex="${s.id}">${esc(s.label||nameOf(s.id))} <span aria-hidden="true">📈</span></button>` : esc(s.label||nameOf(s.id))}</p>
      <div class="row" style="margin-top:4px">${gearChip(s.id)}${s.sides?`<span class="chip" style="background:var(--soft)">${s.secs} s each side</span>`:''}${!s.warm && !s.cool ? '<button type="button" class="chip" data-swapex="1" style="border:0;cursor:pointer">🔄 Swap</button>' : ''}</div>${s.note?`<p class="note" style="margin:6px 0 0;color:var(--ink)">📝 ${esc(s.note)}</p>`:''}
      ${s.warm||s.cool?'':muscleBlock([s.id], 132)}<p class="kicker" id="side" style="text-align:center;margin:10px 0 0">${s.sides?'Left side first':''}</p><div class="clock" id="clk">${fmt(left)}</div>
      <div class="row" style="justify-content:center"><button class="btn" id="go" type="button">▶ Start</button><button class="btn soft" id="skip" type="button">Skip</button></div>${s.cool?'<div class="row" style="justify-content:center;margin-top:10px"><button class="btn soft" id="skipCool" type="button">Skip cool-down</button></div>':''}</div><h2>Up next</h2><div class="card">${upNext(PL.i+1)}</div></div>`;
    const clk = $('#clk'), sideEl = $('#side'); let cd = null;
    const runPhase = () => { const ph = phases[pi]; sideEl.textContent = ph.label;
      cd = countdown(ph.secs, n => { clk.textContent = fmt(n); if(!ph.gap && !s.cool) countBeep(n); }, () => { if(!ph.gap && !s.cool) beep(true);
        pi++;
        if(pi < phases.length){ say(phases[pi].gap ? (s.cool ? 'Gently switch sides.' : 'Switch sides.') : null); runPhase(); return; }
        if(s.type==='hold'){ (PL.sets[s.id] = PL.sets[s.id] || []).push({r:s.secs+' s'+(s.sides?' each side':'')}); (PL.logged = PL.logged || {})[PL.i] = true; }
        advance(s); }); };
    $('#go').onclick = () => {
      if(!started){ started = true; running = true; $('#go').textContent='⏸ Pause'; if(s.cool) leadIn(clk, s.first ? 'Get into position' : 'Next stretch', s.first ? null : 'Hold this stretch.', runPhase, s.first ? 5 : 4); else leadIn(clk, 'Get ready', P.EX[s.id] ? P.EX[s.id].v : null, runPhase, 5); return; }
      if(!cd) return;
      if(running){ cd.pause(); running = false; $('#go').textContent='▶ Resume'; } else { cd.resume(); running = true; $('#go').textContent='⏸ Pause'; } };
    $('#skip').onclick = () => { clearInterval(plTimer); advance(s); };
    const sc = $('#skipCool'); if(sc) sc.onclick = () => { clearInterval(plTimer); quiet(); PL.i = PL.steps.length; finishStrength(); };
    if(s.cool && s.first) say("Let's stretch.");
    if(s.auto) $('#go').click();   // cool-down stretches flow into each other
    return;
  }
  // a set with weights or reps
  const last = lastSets(s.id), lastStr = last ? last.map(x => (x.w ? x.w+' kg × ' : '') + x.r).join(', ') : null;
  const sug = s.round===1 ? P.nextStep(last, s.reps, PL.gentle) : null;
  const done = PL.sets[s.id] || [], prev = done[done.length-1];
  const w0 = prev ? prev.w : sug ? sug.w : (last ? Math.max(...last.map(x=>+x.w||0)) : ''), r0 = prev ? prev.r : P.topReps(s.reps);
  const ex = P.EX[s.id] || {};
  $('#player').innerHTML = `<div class="in">${header(title)}<div class="now"><div class="row" style="justify-content:space-between"><span class="kicker">Set ${s.round} of ${s.sets}${s.ss?' · superset':''}</span>${watchLink(s.id)}</div>
    <p class="name"><button type="button" class="pexn" data-pex="${s.id}" aria-label="${esc(s.label||ex.n||s.id)}: see your history and chart">${esc(s.label||ex.n||s.id)} <span aria-hidden="true">📈</span></button></p><div class="row" style="margin:4px 0 6px">${gearChip(s.id)}<button type="button" class="chip" data-swapex="1" style="border:0;cursor:pointer">🔄 Swap</button></div><p class="muted" style="margin:0;font-weight:700;color:var(--ink)">${esc(P.repsLabel(s.id, s.reps))}${PL.gentle?' · gentler version':''}</p>${PL.x.session && PL.x.session.tempo ? '<p class="note" style="margin:4px 0 0">🐢 Tempo week: lower slowly for 3 seconds</p>' : ''}${s.note?`<p class="note" style="margin:4px 0 0;color:var(--ink)">📝 ${esc(s.note)}</p>`:''}
    ${muscleBlock([s.id], 132)}
    ${lastStr ? `<p class="note" style="margin:8px 0 0">Last time: ${esc(lastStr)}</p>` : ''}
    ${sug ? `<div class="suggest">${sug.up?'📈':'💡'} ${esc(sug.msg)}</div>` : ''}
    <div class="setrow">${ex.w ? `<span></span><label><input id="w" inputmode="decimal" value="${w0}" aria-label="Weight in kg"><small>kg</small></label>` : '<span></span><span></span>'}<label><input id="r" inputmode="numeric" value="${r0}" aria-label="${ex.dist ? 'Distance' : 'Reps'}"><small>${ex.dist ? (/km/.test(String(s.reps)) ? 'km' : 'metres') : /each/.test(String(s.reps)) || (ex.side && !ex.alt) ? 'reps per side' : ex.alt ? 'total reps' : 'reps'}</small></label></div>
    <button class="btn wide" id="setDone" type="button" style="margin-top:14px;padding:15px">✓ Done set</button></div>
    <h2>Up next</h2><div class="card">${upNext(PL.i+1)}</div></div>`;
  const prevStep = PL.steps[PL.i-1], changed = !(prevStep && prevStep.id===s.id && prevStep.type!=='timed');
  if(changed) say(PL.i>0 ? 'Next up...' : null, ex.v, sug ? sug.clip : null);
  if(s.round===s.sets && s.sets>1 && (changed || !s.ss)) say('Last set!');
  $('#setDone').onclick = () => { const w = ex.w ? +String($('#w').value).replace(',','.') || 0 : 0, r = +$('#r').value || 0;
    (PL.sets[s.id] = PL.sets[s.id] || []).push({w, r}); (PL.logged = PL.logged || {})[PL.i] = true;
    if(ex.w && w > pb(s.id) && pb(s.id) > 0){ say('New personal best! Well done.'); toast('New personal best! 🎉'); }
    advance(s); };
}
/* ---------- The whole workout at a glance (like a workout log) ----------
   Every exercise with its sets: what you did last time, what you've done today, and what's still to come.
   Tap an exercise for its chart and records; "Do this next" moves it up if the equipment is busy. */
const groupKey = st => st.skill ? 'k' + st.id : st.block != null ? 'b' + st.block : 'x' + st.id;
function drawAll(){
  // Opens on top of the focused view (asked 23 Dec 2026), so a timer that's running underneath keeps going.
  const pall = $('#pall'), keepScroll = pall.hidden ? 0 : pall.scrollTop;
  const title = PL.x.title || 'Workout', cur = PL.steps[PL.i];
  const all = PL.steps.map((st, i) => ({...st, i}));
  const work = all.filter(st => !st.warm && !st.cool && st.type !== 'emom' && st.type !== 'total');
  const groups = []; work.forEach(st => { const k = groupKey(st); let g = groups.find(x => x.k === k); if(!g){ g = {k, ids:[], steps:[], first:st.i}; groups.push(g); } g.steps.push(st); if(!g.ids.includes(st.id)) g.ids.push(st.id); });
  // EMOM and total-reps blocks sit in their own place in the order, not at the top
  all.filter(st => st.type === 'emom' || st.type === 'total').forEach(st => groups.push({k:'s' + st.i, special:st, first:st.i}));
  groups.sort((x, y) => x.first - y.first);
  const warmLeft = PL.steps.slice(PL.i).some(st => st.warm), coolN = PL.steps.filter(st => st.cool).length;
  const exBlock = (id, g) => { const ex = P.EX[id] || {}, steps = g.steps.filter(st => st.id === id), done = PL.sets[id] || [], last = lastSets(id) || [];
    const rows = steps.map((st, k) => { const d = done[k], isNow = cur && st.i === PL.i, prev = last[k], canLog = !d && k === done.length && st.i >= PL.i;
      const prevTxt = prev ? (prev.w ? prev.w + ' kg × ' : '') + prev.r : '–';
      const lastW = done.length ? done[done.length-1].w : prev && prev.w;
      const cells = d ? (st.type === 'hold' ? `<span class="tv" style="grid-column:span 2">${esc(String(d.r))}</span>`
          : `${ex.w ? `<input class="tin" inputmode="decimal" value="${esc(d.w ?? '')}" data-ew="${id}|${k}" aria-label="Set ${k+1} kg">` : '<span></span>'}<input class="tin" inputmode="numeric" value="${esc(d.r ?? '')}" data-er="${id}|${k}" aria-label="Set ${k+1} reps">`)
        : canLog && st.type === 'set' ? `${ex.w ? `<input class="tin" inputmode="decimal" value="${esc(lastW ?? '')}" id="lw-${st.i}" aria-label="Set ${k+1} kg">` : '<span></span>'}<input class="tin" inputmode="numeric" value="${esc(String(P.topReps ? P.topReps(st.reps) : st.reps))}" id="lr-${st.i}" aria-label="Set ${k+1} reps">`
        : `<span class="tv muted">${ex.w ? (prev && prev.w ? prev.w : '–') : ''}</span><span class="tv muted">${esc(String(P.topReps ? P.topReps(st.reps) : st.reps))}</span>`;
      const tick = d ? '✓' : canLog && st.type === 'set' ? `<button type="button" class="tlog" data-plog="${st.i}" aria-label="Log set ${k+1} of ${esc(nameOf(id))}">✓</button>` : isNow ? '<span class="nowtag">Now</span>' : '';
      return `<div class="trow ${d ? 'did' : ''} ${isNow ? 'cur' : ''}"><span class="tn">${isNow ? '▶' : k + 1}</span><span class="tp">${esc(prevTxt)}</span>${cells}<span class="tk">${tick}</span></div>`; }).join('');
    return `<div class="exb"><button type="button" class="pexn" data-pex="${id}" style="font-size:18px">${esc(steps[0].label || ex.n || id)} <span aria-hidden="true">📈</span></button>
      <p class="note" style="margin:2px 0 6px">${esc(P.repsLabel(id, steps[0].reps))} · ${steps.length} set${steps.length === 1 ? '' : 's'}${steps[0].note ? ' · ' + esc(steps[0].note) : ''}</p>
      <div class="thead"><span>Set</span><span>Previous</span><span>${ex.w ? 'kg' : ''}</span><span>${isTimed(steps[0].reps) ? 'Time' : ex.dist ? 'Dist' : 'Reps'}</span><span>✓</span></div>${rows}</div>`; };
  const specialCard = st => `<div class="card" style="margin-top:10px"><span class="chip" style="margin-bottom:6px">${esc(st.head || st.label || '')}</span>${st.type === 'emom'
      ? st.list.map(x => { const did = (PL.sets[x.id] || []).length; return `<p style="margin:6px 0 0"><b>${esc(nameOf(x.id))}</b><span class="note" style="display:block;margin:0">${esc(P.repsLabel(x.id, x.reps))}${did ? ` · ${did} round${did === 1 ? '' : 's'} done` : ''}</span></p>`; }).join('')
      : `<p style="margin:4px 0 0"><b>${esc(nameOf(st.id) + ': ' + st.target + ' in total')}</b></p>`}
    <p class="note" style="margin:6px 0 0">${st.i < PL.i ? '✓ Done' : st.i === PL.i ? '▶ Now · tap Back to my set to run it' : 'Still to come'}</p></div>`;
  const body = groups.map(g => { if(g.special) return specialCard(g.special);
    const left = g.steps.filter(st => st.i >= PL.i && !(PL.logged || {})[st.i]), started = g.steps.some(st => st.i < PL.i || (PL.logged || {})[st.i]), isCur = cur && g.steps.some(st => st.i === PL.i);
    const canNext = left.length && !isCur && !started;
    return `<div class="card" style="margin-top:10px">${g.steps[0].ss ? '<span class="chip" style="margin-bottom:6px">Superset</span>' : g.steps[0].skill ? '<span class="chip" style="margin-bottom:6px">Skill practice</span>' : ''}${g.ids.map(id => exBlock(id, g)).join('')}
      ${canNext ? `<button class="btn soft" type="button" data-pnext="${g.k}" style="margin-top:8px">⏭ Do this next</button>` : ''}${!left.length ? '<p class="note" style="margin:8px 0 0">✓ All done</p>' : ''}</div>`; }).join('');
  pall.innerHTML = `<div class="in">${header(title)}
    <div class="row" style="justify-content:space-between;align-items:center;margin-top:10px"><h2 style="margin:0">📋 Whole workout</h2><button class="btn" type="button" data-pnow="1">▶ Back to ${cur ? (cur.warm ? 'the warm-up' : cur.cool ? 'the cool-down' : 'my set') : 'finish'}</button></div>
    <p class="note liveT" id="liveT" hidden></p>
    <p class="note" style="margin:6px 0 0">${warmLeft ? '🔥 Warm-up first · ' : ''}Fill in a set and tap ✓ to log it, or type over a done set to change it. Tap an exercise for your chart and records.${coolN ? ' 🌿 Cool-down at the end.' : ''}</p>
    ${body}</div>`;
  pall.hidden = false; pall.scrollTop = keepScroll;
  pall.querySelectorAll('[data-ew],[data-er]').forEach(inp => inp.onchange = () => { const [id, k] = (inp.dataset.ew || inp.dataset.er).split('|'), row = (PL.sets[id] || [])[+k]; if(!row) return;
    if(inp.dataset.ew) row.w = +String(inp.value).replace(',', '.') || 0; else row.r = +inp.value || 0; saveProgress(); toast('Updated ✓'); });
  pall.querySelectorAll('[data-plog]').forEach(btn => btn.onclick = () => logFromAll(+btn.dataset.plog));
  // Show a timer that's running in the focused view
  if(!keepScroll){ const c0 = $('#player .clock'); lastLive = c0 ? c0.textContent.trim() : ''; }
  clearInterval(allTick); const tickLive = () => { const el = $('#liveT'); if(!el || pall.hidden){ clearInterval(allTick); return; }
    const c = $('#player .clock'), lab = $('#player .rest') ? 'Rest' : $('#player #tlab') ? ($('#player #tlab').textContent || 'Timer') : $('#player #side') ? (($('#player .now .kicker') || {}).textContent || 'Timer') : '';
    const txt = c ? c.textContent.trim() : '', moving = txt && txt !== lastLive; lastLive = txt;
    if(c && (moving || $('#player .rest'))){ el.hidden = false; el.textContent = `⏱️ ${lab ? lab + ' · ' : ''}${txt} · still running`; } else if(!moving) el.hidden = true; };
  allTick = setInterval(tickLive, 500); tickLive();
}
let allTick = null, lastLive = '';
function closeAll(){ const p = $('#pall'); if(p){ p.hidden = true; p.innerHTML = ''; } clearInterval(allTick); }
const allOpen = () => { const p = $('#pall'); return p && !p.hidden; };
// Log a set straight from the whole-workout view
function logFromAll(si){
  const st = PL.steps[si]; if(!st) return; const ex = P.EX[st.id] || {};
  const wEl = $('#lw-' + si), rEl = $('#lr-' + si);
  const w = ex.w && wEl ? +String(wEl.value).replace(',', '.') || 0 : 0, r = rEl ? +rEl.value || 0 : 0;
  (PL.sets[st.id] = PL.sets[st.id] || []).push(ex.w ? {w, r} : {r}); (PL.logged = PL.logged || {})[si] = true;
  if(ex.w && w > pb(st.id) && pb(st.id) > 0) toast('New personal best! 🎉'); else toast('Logged ✓');
  if(si === PL.i){ clearInterval(plTimer); quiet(); (PL.hist = PL.hist || []).push(PL.i); PL.i++; saveProgress(); drawStep(); }   // only redraw the focused view if it was this set (keeps a running timer going)
  else saveProgress();
  drawAll();
}
function doNext(k){
  const rest = PL.steps.slice(PL.i), cur = rest[0], move = rest.filter(st => !st.warm && !st.cool && groupKey(st) === k);
  if(!move.length) return;
  // finish the warm-up first if it isn't done yet
  const head = cur && cur.warm ? rest.filter(st => st.warm) : [];
  const others = rest.filter(st => !move.includes(st) && !head.includes(st));
  PL.steps = [...PL.steps.slice(0, PL.i), ...head, ...move, ...others];
  saveProgress(); toast(`${nameOf(move[0].id)} is up next ✓`); closeAll(); drawStep();
}

/* ---------- Picking up a workout after the app was closed ----------
   The workout in progress is kept on the phone after every step. If the app is closed
   by accident, opening it again asks: keep going, finish and save, or quit. */
const PROGRESS_KEY = 'mw-progress';
function saveProgress(){
  if(!PL || PL.kind !== 'strength' || PL.finished) return;
  try{ localStorage.setItem(PROGRESS_KEY, JSON.stringify({at:Date.now(), date:TODAY(), PL:{kind:PL.kind, x:PL.x, gentle:PL.gentle, steps:PL.steps, i:PL.i, sets:PL.sets, logged:PL.logged||{}, hist:PL.hist||[], started:PL.started, totalDone:PL.totalDone||null, totalW:PL.totalW??null, emomR:PL.emomR||null, emomW:PL.emomW??null}})); }catch(e){}
}
function clearProgress(){ try{ localStorage.removeItem(PROGRESS_KEY); }catch(e){} }
function savedProgress(){
  try{ const p = JSON.parse(localStorage.getItem(PROGRESS_KEY) || 'null');
    if(!p || !p.PL || !p.PL.steps) return null;
    if(Date.now() - p.at > 12*3600000){ clearProgress(); return null; }   // older than 12 hours: let it go
    return p; }catch(e){ return null; }
}
let resumeAsked = false;
function checkResume(){
  if(resumeAsked || PL || !user) return;
  const p = savedProgress(); if(!p) return;
  resumeAsked = true;
  const st = p.PL.steps[Math.min(p.PL.i, p.PL.steps.length-1)] || {}, n = p.PL.steps.length;
  const setsDone = Object.values(p.PL.sets||{}).reduce((t,a)=>t+a.length, 0);
  const ago = Math.round((Date.now()-p.at)/60000), agoTxt = ago < 1 ? 'just now' : ago < 60 ? `${ago} min ago` : `${Math.floor(ago/60)} h ${ago%60} min ago`;
  const where = st.warm ? 'the warm-up' : st.cool ? 'the cool-down' : st.type==='set' || st.type==='hold' ? `${nameOf(st.id)}, set ${st.round} of ${st.sets}` : nameOf(st.id);
  openSheet('Pick up where you left off? 💪', `
    <div class="tint c-pink" style="margin:0 0 12px"><p class="kicker">Workout in progress</p><p class="big" style="font-size:22px">${esc(p.PL.x.title || 'Workout')}</p>
      <p class="muted" style="margin:4px 0 0">You were up to <b>${esc(where)}</b> (step ${Math.min(p.PL.i+1, n)} of ${n}) · ${setsDone} set${setsDone===1?'':'s'} logged · last touched ${agoTxt}</p>
      <div class="pbar" style="margin-top:10px"><i style="width:${Math.round(p.PL.i/n*100)}%"></i></div></div>
    <div class="stack"><button class="btn wide" type="button" id="rsGo" style="padding:15px">▶ Keep going</button>
      ${setsDone ? '<button class="btn soft wide" type="button" id="rsSave">✓ Finish now and save what I did</button>' : ''}
      <button class="btn line wide" type="button" id="rsQuit">✕ Quit this workout</button></div>`, body => {
    const restore = () => { PL = {...p.PL}; PL.started = (p.PL.started || Date.now()) + (Date.now() - p.at); closeSheet(); openPlayer(); };   // the time away doesn't count
    body.querySelector('#rsGo').onclick = () => { restore(); drawStep(); toast('Welcome back! 💪'); };
    const sv = body.querySelector('#rsSave'); if(sv) sv.onclick = () => { restore(); PL.i = PL.steps.length; finishStrength(); };
    body.querySelector('#rsQuit').onclick = () => { if(confirm('Quit this workout? The sets you did won’t be saved.')){ clearProgress(); closeSheet(); toast('Workout cleared'); } };
  });
}

function advance(s){
  (PL.hist = PL.hist || []).push(PL.i);
  PL.i++;
  while(PL.steps[PL.i] && (PL.logged || {})[PL.i] && ['set','hold'].includes(PL.steps[PL.i].type)){ PL.hist.push(PL.i); PL.i++; }
  saveProgress();
  const next = PL.steps[PL.i];
  if(!next) return drawStep();
  if(s.rest > 0 && !s.warm) return restScreen(s.rest, next);
  drawStep();
}
function restScreen(secs, next){
  let left = secs; const title = PL.x.title || 'Workout';
  // only announce the rest when a recording matches it exactly
  const restClip = {15:'Rest for fifteen seconds.', 30:'Rest for thirty seconds.', 45:'Rest for forty-five seconds.', 60:'Rest for one minute.', 90:'Rest for ninety seconds.'}[secs];
  if(restClip) say(restClip);
  $('#player').innerHTML = `<div class="in">${header(title)}<div class="rest"><p class="kicker" style="opacity:.8">Rest</p><div class="clock" id="clk">${fmt(left)}</div><p style="margin:0 0 14px">Next: <b>${esc(nameOf(next.id))}</b>${next.type==='set'?` · set ${next.round} of ${next.sets}`:''}</p>
    <div class="row" style="justify-content:center"><button class="btn soft" id="plus" type="button" style="color:inherit">+15 s</button><button class="btn soft" id="skip" type="button" style="color:inherit">Skip rest</button></div></div>
    <p class="note" style="text-align:center;margin-top:12px">Take a sip of water 💧</p></div>`;
  const cd = countdown(secs, n => { const c = $('#clk'); if(c) c.textContent = fmt(n); countBeep(n); }, () => { beep(true); drawStep(); });
  if(allOpen()) setTimeout(() => { if(allOpen() && PL) drawAll(); }, 0);
  $('#plus').onclick = () => cd.add(15);
  $('#skip').onclick = () => { clearInterval(plTimer); drawStep(); };
}

/* ---------- Timers: EMOM, intervals, AMRAP and stopwatch ----------
   One engine drives them all: a list of timed segments with beeps on 3, 2, 1 and a longer
   beep as each new minute or round starts. Times come from the clock, so a locked screen
   doesn't lose time (beeps need the screen on: the app keeps it awake while it runs). */
function segBar(n, cur){ return `<div class="segs" aria-hidden="true">${Array.from({length:n}, (_, k) => `<i class="${k < cur ? 'done' : k === cur ? 'on' : ''}"></i>`).join('')}</div>`; }
function timerPanel(el, cfg){
  // cfg: {plan:[{secs, name, reps, rest}], label(i), onDone(doneSegs, secs, extra), amrap, countUp, cap}
  let i = 0, cd = null, started = false, running = false, rounds = 0, t0 = 0, swT = null;
  const plan = cfg.plan, n = plan.length;
  const draw = () => {
    const seg = plan[Math.min(i, n - 1)], nx = plan.slice(i + 1).find(x => !x.rest);
    el.innerHTML = `<div class="tm ${seg && seg.rest ? 'resting' : ''}">
      <p class="tmname">${cfg.countUp ? '⏱️ Stopwatch' : seg.rest ? 'Rest' : esc(seg.name || 'Go')}</p>
      ${seg && seg.reps && !seg.rest ? `<p class="tmreps">${esc(seg.reps)}</p>` : ''}
      ${!cfg.countUp && nx && n > 1 ? `<p class="tmnext">Next: ${esc(nx.name || '')}${nx.reps ? ' · ' + esc(nx.reps) : ''}</p>` : ''}
      <div class="clock" id="tclk">${cfg.countUp ? '0:00' : fmt(seg.secs)}</div>
      <p class="tmlab" id="tlab">${cfg.countUp ? (cfg.cap ? `Time cap ${cfg.cap} min` : 'Counting up') : esc(cfg.label(i))}</p>
      ${n > 1 ? segBar(n, i) : ''}
      ${cfg.amrap ? `<div class="row" style="justify-content:center;margin:12px 0 0"><button class="btn line" type="button" id="tRound" style="color:inherit">＋ Round done</button><span class="chip" id="tRounds" style="font-size:16px">${rounds} rounds</span></div>` : ''}
      <div class="row" style="justify-content:center;margin-top:14px"><button class="btn" type="button" id="tGo">${!started ? '▶ Start' : running ? '⏸ Pause' : '▶ Resume'}</button><button class="btn line" type="button" id="tReset" style="color:inherit">↺ Reset</button></div>
      <button class="btn soft wide" type="button" id="tDone" style="margin-top:10px;color:inherit">✓ ${cfg.doneLabel || 'Done'}</button></div>`;
    el.querySelector('#tGo').onclick = toggle; el.querySelector('#tReset').onclick = reset; el.querySelector('#tDone').onclick = finish;
    const rb = el.querySelector('#tRound'); if(rb) rb.onclick = () => { rounds++; el.querySelector('#tRounds').textContent = rounds + ' rounds'; beep(false); };
  };
  const clk = () => el.querySelector('#tclk');
  const runSeg = () => {
    const seg = plan[i]; draw(); running = true; el.querySelector('#tGo').textContent = '⏸ Pause';
    if(!seg.rest && seg.clip) say(seg.clip);
    cd = countdown(seg.secs, v => { const c = clk(); if(c) c.textContent = fmt(v); countBeep(v); }, () => {
      i++; if(i >= n){ beep(true); return finish(true); }
      beep(true); runSeg(); });
  };
  const runUp = () => { running = true; t0 = Date.now() - (t0 || 0); draw(); el.querySelector('#tGo').textContent = '⏸ Pause';
    clearInterval(plTimer); plTimer = setInterval(() => { const sec = (Date.now() - t0) / 1000; const c = clk(); if(c) c.textContent = fmt(sec);
      if(cfg.cap && sec >= cfg.cap * 60){ beep(true); finish(true); } }, 250); };
  function toggle(){
    if(!started){ started = true; if(cfg.countUp){ t0 = 0; leadIn(clk(), 'Get ready', null, runUp, 5); } else leadIn(clk(), 'Get ready', null, runSeg, 5); el.querySelector('#tGo').textContent = '⏸ Pause'; running = true; return; }
    if(cfg.countUp){ if(running){ clearInterval(plTimer); t0 = Date.now() - t0; running = false; el.querySelector('#tGo').textContent = '▶ Resume'; } else runUp(); return; }
    if(!cd) return;
    if(running){ cd.pause(); running = false; el.querySelector('#tGo').textContent = '▶ Resume'; } else { cd.resume(); running = true; el.querySelector('#tGo').textContent = '⏸ Pause'; }
  }
  function reset(){ clearInterval(plTimer); cd = null; i = 0; started = false; running = false; rounds = 0; t0 = 0; draw(); }
  function finish(auto){
    clearInterval(plTimer);
    const secs = cfg.countUp ? (running ? (t0 > 1e12 ? Date.now() - t0 : 0) : t0) / 1000 : plan.slice(0, i).reduce((a, x) => a + x.secs, 0);
    cfg.onDone(plan.slice(0, i).filter(x => !x.rest).length, Math.round(secs), {rounds, auto: auto === true});
  }
  draw();
  return {reset};
}
// EMOM inside a workout: "every minute on the minute", alternating the block's moves
function drawEmomStep(s, title){
  const every = s.every || 60, segs = Math.round(s.mins * 60 / every), list = s.list, rounds = Math.ceil(segs / list.length);
  const weighted = list.filter(x => (P.EX[x.id] || {}).w), last = weighted.length ? lastSets(weighted[0].id) : null;
  const w0 = PL.emomW != null ? PL.emomW : last ? Math.max(...last.map(x => +x.w || 0)) || '' : '';
  $('#player').innerHTML = `<div class="in">${header(title)}<div class="now c-peach"><div class="row" style="justify-content:space-between"><span class="kicker">${esc(s.head || 'EMOM')}</span></div>
    <p class="note" style="margin:6px 0 0;color:var(--ink)"><b>Start the timer and let it run.</b> It beeps at the start of every ${every === 60 ? 'minute' : fmt(every)}. Do that ${every === 60 ? 'minute' : 'round'}’s exercise, rest for what’s left, then go again on the beep.</p>
    ${weighted.length ? `<div class="setrow" style="margin-top:10px"><span class="note" style="align-self:center">Bell weight</span><label><input id="ew" inputmode="decimal" value="${w0}" aria-label="Bell weight in kg"><small>kg</small></label><span></span></div>` : ''}
    <div class="emlist">${list.map((x, k) => `<div class="emrow"><span><span class="kicker">${every === 60 ? 'Minute' : 'Round'} ${k + 1}</span><b>${esc(nameOf(x.id))}</b><span class="note emrange">${esc(P.repsLabel(x.id, x.reps))}</span>${x.note ? `<span class="note">${esc(x.note)}</span>` : ''}</span><label class="emin"><input inputmode="numeric" data-emr="${k}" value="${esc(String((PL.emomR || {})[k] ?? P.topReps(x.reps)))}" aria-label="Reps you're doing of ${esc(nameOf(x.id))}"><small>${/each/.test(String(x.reps)) ? 'reps/side' : 'reps'}</small></label></div>`).join('')}</div>
    <div id="emT"></div>${s.note ? `<p class="note" style="margin:8px 0 0;color:var(--ink)">📝 ${esc(s.note)}</p>` : ''}</div>
    <h2>Up next</h2><div class="card">${upNext(PL.i+1)}</div></div>`;
  const plan = Array.from({length:segs}, (_, k) => { const x = list[k % list.length]; return {secs:every, name:nameOf(x.id), reps:P.repsLabel(x.id, x.reps), clip:(P.EX[x.id] || {}).v, k:k % list.length}; });
  const wIn = $('#ew'); if(wIn) wIn.onchange = () => { PL.emomW = +String(wIn.value).replace(',', '.') || 0; };
  // Reps you're actually doing each round (asked 23 Dec 2026) — the range shows underneath the name
  const repsOf = k => { const v = (PL.emomR || {})[k]; return v != null && v !== '' ? v : P.topReps(list[k].reps); };
  $('#player').querySelectorAll('[data-emr]').forEach(inp => inp.onchange = () => { (PL.emomR = PL.emomR || {})[inp.dataset.emr] = +inp.value || 0; saveProgress(); });
  timerPanel($('#emT'), {plan, label:k => `${every === 60 ? 'Minute' : 'Interval'} ${Math.min(k + 1, segs)} of ${segs} · round ${Math.min(Math.floor(k / list.length) + 1, rounds)} of ${rounds}`, doneLabel:'Done, next part',
    onDone(done){
      const w = wIn ? +String(wIn.value).replace(',', '.') || 0 : 0;
      plan.slice(0, done).forEach(seg => { const x = list[seg.k], ex = P.EX[x.id] || {}; (PL.sets[x.id] = PL.sets[x.id] || []).push(ex.w ? {w, r:repsOf(seg.k)} : {r:repsOf(seg.k)}); });
      if(done){ (PL.logged = PL.logged || {})[PL.i] = true; say(done >= segs ? 'Great work.' : null); }
      PL.emomW = null; PL.emomR = null; advance(s); }});
}
// A total-reps target: tap in each set as you go
function drawTotalStep(s, title){
  const ex = P.EX[s.id] || {}, last = lastSets(s.id), done = PL.totalDone || [];
  const sum = done.reduce((a, x) => a + x, 0), w0 = PL.totalW != null ? PL.totalW : last ? Math.max(...last.map(x => +x.w || 0)) || '' : '';
  const chunks = [5, 10, 15, 20, 25].filter(c => c <= Math.max(10, s.target));
  $('#player').innerHTML = `<div class="in">${header(title)}<div class="now"><div class="row" style="justify-content:space-between"><span class="kicker">${esc(s.head || 'Total reps')}</span>${watchLink(s.id)}</div>
    <p class="name"><button type="button" class="pexn" data-pex="${s.id}">${esc(nameOf(s.id))} <span aria-hidden="true">📈</span></button></p>${s.note ? `<p class="note" style="margin:2px 0 0;color:var(--ink)">📝 ${esc(s.note)}</p>` : ''}
    <div class="clock" style="margin:14px 0 4px">${sum}<span style="font-size:.4em;opacity:.6"> / ${s.target}</span></div>
    <div class="pbar" style="margin:0 0 10px"><i style="width:${Math.min(100, sum / s.target * 100)}%"></i></div>
    <p class="note" style="text-align:center;margin:0 0 10px" id="tElapsed">${done.length ? `${done.length} set${done.length === 1 ? '' : 's'}: ${done.join(' + ')}` : 'Tap how many you did after each set'}</p>
    <div class="row" style="justify-content:center">${chunks.map(c => `<button class="btn line" type="button" data-tadd="${c}" style="color:inherit;min-width:64px">+${c}</button>`).join('')}</div>
    ${ex.w ? `<div class="setrow" style="margin-top:12px"><span class="note" style="align-self:center">Bell weight</span><label><input id="tw" inputmode="decimal" value="${w0}" aria-label="Bell weight in kg"><small>kg</small></label><span></span></div>` : ''}
    <div class="row" style="justify-content:center;margin-top:12px">${done.length ? '<button class="btn soft" type="button" id="tUndo" style="color:inherit">↶ Undo last</button>' : ''}<button class="btn" type="button" id="tFin">${sum >= s.target ? '🎉 Done!' : '✓ Finish here'}</button></div></div>
    <h2>Up next</h2><div class="card">${upNext(PL.i+1)}</div></div>`;
  if(!done.length) say(PL.i > 0 ? 'Next up...' : null, ex.v);
  const keepW = () => { const t = $('#tw'); if(t) PL.totalW = +String(t.value).replace(',', '.') || 0; };
  $('#player').querySelectorAll('[data-tadd]').forEach(b => b.onclick = () => { keepW(); PL.totalDone = [...done, +b.dataset.tadd]; const ns = sum + +b.dataset.tadd;
    if(ns >= s.target && sum < s.target){ beep(true); say('Great work.'); } saveProgress(); drawTotalStep(s, title); });
  const u = $('#tUndo'); if(u) u.onclick = () => { keepW(); PL.totalDone = done.slice(0, -1); drawTotalStep(s, title); };
  $('#tFin').onclick = () => { keepW(); const w = ex.w ? PL.totalW || 0 : 0;
    if(done.length){ PL.sets[s.id] = [...(PL.sets[s.id] || []), ...done.map(r => ex.w ? {w, r} : {r})]; (PL.logged = PL.logged || {})[PL.i] = true; }
    PL.totalDone = null; PL.totalW = null; advance(s); };
}
// The standalone timer (Today → ⏱️ Timer, and challenges that use it)
const TIMER_MODES = [['emom','EMOM','Every minute on the minute'],['intervals','Intervals','Work and rest, e.g. 40/20 or Tabata'],['amrap','AMRAP','As many rounds as possible'],['stopwatch','Stopwatch','For time, with an optional cap']];
function timerSheet(pre){
  const saved = local.get('timer', {}) || {}, c = {mode:'emom', mins:10, every:60, work:40, rest:20, rounds:8, cap:0, moves:'', ...saved, ...(pre || {})};
  const f = (id, label, val, unit) => `<label class="l" for="${id}">${label}</label><div class="row" style="gap:8px;align-items:center"><input class="f" id="${id}" inputmode="numeric" value="${val}" style="max-width:110px"><span class="note">${unit}</span></div>`;
  const body = () => c.mode === 'emom' ? f('tMins', 'How long?', c.mins, 'minutes') + `<label class="l">Every</label><div class="chips">${[[60,'1 min'],[90,'90 s'],[120,'2 min'],[30,'30 s']].map(([v, t]) => `<button class="chip" type="button" data-every="${v}" aria-pressed="${+c.every === v}">${t}</button>`).join('')}</div>`
    : c.mode === 'intervals' ? f('tWork', 'Work', c.work, 'seconds') + f('tRest', 'Rest', c.rest, 'seconds') + f('tRounds', 'Rounds', c.rounds, `rounds · <button class="chip" type="button" id="tabata" style="border:0">Tabata 20/10 × 8</button>`)
    : c.mode === 'amrap' ? f('tMins', 'How long?', c.mins, 'minutes')
    : f('tCap', 'Time cap (optional)', c.cap || '', 'minutes');
  const draw = () => openSheet('⏱️ Workout timer', `<div class="chips">${TIMER_MODES.map(([m, t]) => `<button class="chip" type="button" data-mode="${m}" aria-pressed="${c.mode === m}">${t}</button>`).join('')}</div>
    <p class="note" style="margin:8px 0 0">${TIMER_MODES.find(m => m[0] === c.mode)[2]}</p>${body()}
    ${c.mode !== 'stopwatch' ? `<label class="l" for="tMoves">Moves (optional)</label><input class="f" id="tMoves" value="${esc(c.moves || '')}" placeholder="${c.mode === 'emom' ? 'e.g. 10 swings, 8 push-ups' : 'e.g. swings, squats, burpees'}"><p class="note" style="margin:4px 0 0">Separate with commas. ${c.mode === 'emom' ? 'Each minute takes the next move in turn.' : 'Shown on the timer in turn.'}</p>` : ''}
    <button class="btn wide" type="button" id="tStart" style="margin-top:16px;padding:15px">▶ Open the timer</button>`, b => {
      const read = () => { const g = id => { const el = b.querySelector('#' + id); return el ? Math.max(0, +el.value || 0) : null; };
        if(g('tMins') != null) c.mins = g('tMins') || 10; if(g('tWork') != null) c.work = g('tWork') || 40; if(g('tRest') != null) c.rest = g('tRest'); if(g('tRounds') != null) c.rounds = g('tRounds') || 8;
        if(g('tCap') != null) c.cap = g('tCap'); const mv = b.querySelector('#tMoves'); if(mv) c.moves = mv.value; };
      b.querySelectorAll('[data-mode]').forEach(x => x.onclick = () => { read(); c.mode = x.dataset.mode; draw(); });
      b.querySelectorAll('[data-every]').forEach(x => x.onclick = () => { read(); c.every = +x.dataset.every; draw(); });
      const tb = b.querySelector('#tabata'); if(tb) tb.onclick = () => { read(); c.work = 20; c.rest = 10; c.rounds = 8; draw(); };
      b.querySelector('#tStart').onclick = () => { read(); local.set('timer', {...c, title:undefined}); closeSheet(); startTimer(c); };
    });
  draw();
}
function startTimer(c){
  const moves = String(c.moves || '').split(',').map(x => x.trim()).filter(Boolean);
  const mv = k => moves.length ? moves[k % moves.length] : '';
  let plan = [], label = () => '', title = '', mins = 0;
  if(c.mode === 'emom'){ const every = +c.every || 60, segs = Math.max(1, Math.round(c.mins * 60 / every));
    plan = Array.from({length:segs}, (_, k) => ({secs:every, name:mv(k) || 'Go!'}));
    label = k => `${every === 60 ? 'Minute' : 'Interval'} ${Math.min(k + 1, segs)} of ${segs}${moves.length > 1 ? ` · round ${Math.min(Math.floor(k / moves.length) + 1, Math.ceil(segs / moves.length))} of ${Math.ceil(segs / moves.length)}` : ''}`;
    title = `EMOM ${c.mins} min`; mins = c.mins; }
  else if(c.mode === 'intervals'){ for(let k = 0; k < c.rounds; k++){ plan.push({secs:c.work, name:mv(k) || 'Work'}); if(c.rest && k < c.rounds - 1) plan.push({secs:c.rest, rest:true, name:'Rest'}); }
    label = i => `Round ${Math.min(Math.floor(i / (c.rest ? 2 : 1)) + 1, c.rounds)} of ${c.rounds}`; title = c.work === 20 && c.rest === 10 && c.rounds === 8 ? 'Tabata' : `Intervals ${c.work}/${c.rest}`; mins = Math.round((c.work * c.rounds + c.rest * (c.rounds - 1)) / 60); }
  else if(c.mode === 'amrap'){ plan = [{secs:c.mins * 60, name:moves.join(' → ') || 'As many rounds as you can'}]; label = () => `AMRAP ${c.mins} min`; title = `AMRAP ${c.mins} min`; mins = c.mins; }
  else { plan = [{secs:0, name:''}]; title = c.cap ? `For time (cap ${c.cap} min)` : 'Stopwatch'; }
  PL = {kind:'timer', x:{title}, steps:[], i:0}; openPlayer();
  $('#player').innerHTML = `<div class="in"><div class="bar"><button class="x" type="button" data-pclose>✕ Close</button><b style="text-align:center">${esc(title)}</b><span></span></div><div class="now c-peach" style="margin-top:14px"><div id="tmT"></div></div>
    <p class="note" style="text-align:center;margin-top:12px">Keep the app open: the screen stays on while the timer runs. Turn sound on in your settings for the beeps.</p></div>`;
  timerPanel($('#tmT'), {plan, label, amrap:c.mode === 'amrap', countUp:c.mode === 'stopwatch', cap:c.cap || 0, doneLabel:'Finish',
    onDone(done, secs, extra){ PL.finished = true; const m = Math.max(1, Math.round(secs / 60));
      if(secs < 30){ closePlayer(); return; }
      finishSimple('finisher', title + (c.mode === 'amrap' && extra.rounds ? ` · ${extra.rounds} rounds` : c.mode === 'stopwatch' ? ` · ${fmt(secs)}` : ''), m); }});
}

async function finishStrength(){
  PL.finished = true; say(PL.steps.some(x=>x.cool) ? 'Slowly come out of the stretch.' : null, 'Workout complete! Amazing work.');
  const mins = Math.round((Date.now()-PL.started)/60000), x = PL.x;
  const list = Object.entries(PL.sets).filter(([id,ss]) => P.EX[id] && P.EX[id].w && ss.some(x=>x.w)).map(([id,ss]) => `<div class="item" style="padding:8px 0"><span class="ic c-pink" style="width:32px;height:32px;font-size:15px">🏋️</span><span><b style="font-size:14.5px">${esc(P.EX[id].n)}</b><span class="s">${ss.map(s=>(s.w?s.w+' kg × ':'')+s.r+(s.w?'':' reps')).join(', ')}</span></span><span></span></div>`).join('');
  $('#player').innerHTML = `<div class="in"><div class="bar"><span></span><b>All done!</b><span></span></div><div class="tint c-lime" style="margin-top:14px;text-align:center"><p style="font-size:44px;margin:0">🎉</p><p class="big">${esc(x.title)} complete</p><p class="muted">About ${mins} minutes. Proud of you for showing up today.</p></div>
    ${list ? `<h2>Your weights</h2><div class="card">${list}</div>` : ''}
    <div class="stack" style="margin-top:16px"><button class="btn wide" id="saveW" type="button" style="padding:15px">Save workout</button><button class="btn line wide" id="saveFin" type="button">Save and add a finisher</button></div></div>`;
  let saved = false;
  const save = btn => { if(saved) return true; saved = true; ['#saveW','#saveFin'].forEach(sel => { const b = $(sel); if(b){ b.disabled = true; } }); btn.textContent = 'Saving…';
    try{ saveLog({kind:x.logKind || 'strength', title:x.title, planKey:x.logKind ? null : x.key, program:x.program, week:x.week, gentle:!!PL.gentle, sets:PL.sets, mins}); toast('Saved! 💪'); return true; }
    catch(e){ saved = false; ['#saveW','#saveFin'].forEach(sel => { const b = $(sel); if(b) b.disabled = false; }); btn.textContent = 'Try again'; toast('Couldn’t save. Please try again.'); return false; } };
  $('#saveW').onclick = e => { if(save(e.currentTarget)) closePlayer(); };
  $('#saveFin').onclick = e => { if(save(e.currentTarget)){ closePlayer(); finisherSheet('pick'); } };
}

/* ---------- Evolve and My notes: finishers, anytime workouts, mobility ---------- */
const movesList = items => items.map(it => `<div class="fm"><span><b>${esc(it.label || nameOf(it.id))}</b><span class="s">${esc(P.repsLabel(it.id, it.reps))}${it.sets && it.sets > 1 ? ' · ' + it.sets + ' sets' : ''} · ${esc(P.gear(it.id))}</span></span>${watchLink(it.id)}</div>`).join('');
function evFinisherSheet(id){
  const f = EVOLVE_FINISHERS.find(x => x.id === id); if(!f) return;
  openSheet(`${f.e} ${f.name}`, `<p class="muted" style="margin-top:0"><span class="chip">✨ ${esc(f.badge)}</span> ${esc(f.how)}</p>
    <div class="card">${movesList(f.items)}</div>
    <p class="note">Do every move once, then rest and go again. The app counts your rounds.</p>
    <button class="btn wide" type="button" data-evfinstart="${f.id}" style="margin-top:12px;padding:15px">▶ Start · ${f.rounds} rounds</button>`);
}
/* ---------- Not feeling it? Pick ANY workout ----------
   Quick swaps, any workout from any program (any week), finishers, mobility and challenges.
   A swapped workout still ticks off today's planned one; the program itself doesn't change. */
function anytimeSheet(key){
  const x = P.planFor(S, TODAY(), {periodWeek:periodWeek()}).find(i => i.key === key);
  const others = weekOthers(TODAY());
  const progTile = p => `<button class="tile c-${p.c||'pink'}" type="button" data-pickprog="${p.id}|${key}" style="min-height:96px">${p.id===S.program?'<span class="badge">Yours</span>':''}<span class="e">${p.e}</span><b>${esc(p.name)}</b><span>${Object.keys(p.days||{}).length} workouts · ${esc(p.tag||'')}</span></button>`;
  const progs = [...P.PROGRAMS].sort((a, b) => (b.id===S.program) - (a.id===S.program));
  openSheet('Not feeling it? 💛', `<p class="muted" style="margin-top:0">${x ? `Swap <b>${esc(x.title)}</b> for anything you like. It still ticks off today, and your program stays the same.` : 'Pick anything you feel like doing today.'}</p>
    ${others.length ? `<button class="card" type="button" data-weekpick="1" style="border:0;text-align:left;display:flex;gap:12px;align-items:center;width:100%;color:inherit"><span style="font-size:24px">🔀</span><span><b style="display:block">One of this week’s workouts</b><span class="note">${others.length} still to do this week</span></span></button>` : ''}
    <h2>Quick swaps</h2><div class="stack">${ANYTIME.map(a => `<div class="tint c-${a.badge==='Evolve'?'lilac':'peach'}"><p class="kicker">✨ ${esc(a.badge)} · about ${a.mins} min</p><p class="big" style="font-size:20px">${a.e} ${esc(a.name)}</p><p class="muted" style="margin:0 0 6px">${esc(a.how)}</p>
      <details class="fmoves"><summary>See the moves</summary>${movesList(a.session.ex.flatMap(b => b.ss || [b]))}</details>
      <button class="btn" type="button" data-anytime="${a.id}|${key}" style="margin-top:10px">▶ Do this instead</button></div>`).join('')}</div>
    <h2>Any workout from any program</h2><p class="note" style="margin:-4px 0 10px">Tap a program to see its workouts.</p>
    <div class="grid2">${progs.map(progTile).join('')}</div>
    <h2>Something short</h2>
    <div class="grid3">${P.FINISHERS.map(f=>`<button class="tile c-${f.c}" type="button" data-finisher="${f.id}"><span class="e">${f.e}</span><b>${esc(f.name)}</b><span>${f.mins.join(' or ')} min</span></button>`).join('')}</div>
    <div class="grid2" style="margin-top:10px">${EVOLVE_FINISHERS.map(f=>`<button class="tile c-${f.badge==='Evolve'?'lilac':'peach'}" type="button" data-evfin="${f.id}"><span class="e">${f.e}</span><b>${esc(f.name)}</b><span>${f.rounds} rounds</span></button>`).join('')}${MOBILITY.map(m => `<button class="tile c-mint" type="button" data-mobsee="${m.id}"><span class="e">${m.e}</span><b>${esc(m.name)}</b><span>${m.mins} min</span></button>`).join('')}</div>
    <div class="grid2" style="margin-top:12px"><button class="btn soft" type="button" data-chsheet="1">🏆 Challenges</button><button class="btn soft" type="button" id="openTimer">⏱️ Timer</button></div>`);
}
// One program's workouts for a chosen week, each ready to do today instead
function pickProgramSheet(pid, key, week){
  const p = P.PROGRAMS.find(q => q.id === pid); if(!p) return;
  const isCur = pid === S.program, wk = week || (isCur ? Math.max(1, Math.min(p.weeks, P.programWeek(S, TODAY()))) : 1);
  const slots = Object.keys(p.days || {});
  const sessFor = slot => p.weeksData ? P.explicitSession(p, slot, wk) : P.sessionFor(p.days[slot], wk);
  openSheet(`${p.e} ${p.name}`, `<p class="note" style="margin-top:0">${isCur ? 'Your program. ' : ''}Pick a week, then a workout.</p>
    ${p.weeks > 1 ? `<div class="chips">${Array.from({length:p.weeks}, (_, i) => i + 1).map(n => `<button class="chip" type="button" data-pw="${n}" ${n===wk?'aria-pressed="true"':''}>Week ${n}</button>`).join('')}</div>` : ''}
    <div class="stack" style="margin-top:12px">${slots.map(slot => { const ss = sessFor(slot);
      return `<div class="card"><b style="font-size:17px">${esc(p.days[slot].title)}</b>${ss.style ? ` <span class="chip" style="font-size:12px">✨ ${esc(ss.style)}</span>` : ''}<p class="note" style="margin:4px 0 0">⏱ about ${estMins(ss)} min · ${ss.ex.flatMap(b => b.ss || [b]).length} moves</p>
        <details class="fmoves"><summary>See the moves</summary>${movesList(ss.ex.flatMap(b => b.ss || [b]).map(P.resolveItem))}</details>
        <button class="btn" type="button" data-anyprog="${pid}|${slot}|${wk}|${key}" style="margin-top:10px">▶ Do this today</button></div>`; }).join('')}</div>
    <button class="btn soft wide" type="button" id="ppBack" style="margin-top:12px">← Back to all options</button>`, body => {
    body.querySelectorAll('[data-pw]').forEach(b => b.onclick = () => pickProgramSheet(pid, key, +b.dataset.pw));
    body.querySelector('#ppBack').onclick = () => anytimeSheet(key);
  });
}
function mobilitySheet(id){
  const m = MOBILITY.find(x => x.id === id); if(!m) return;
  openSheet(`${m.e} ${m.name}`, `<p class="muted" style="margin-top:0"><span class="chip">✨ ${esc(m.badge)}</span> ${esc(m.how)}</p><div class="card">${movesList(m.session.ex.flatMap(b => b.ss || [b]))}</div>
    <button class="btn wide" type="button" data-mob="${m.id}" style="margin-top:12px;padding:15px">▶ Start · about ${m.mins} min</button>`);
}

/* ---------- Finishers ---------- */
function finisherSheet(id){
  const list = id==='pick' || id==='surprise' ? P.FINISHERS : [P.FINISHERS.find(f=>f.id===id)];
  if(id==='surprise'){ const gentle = periodWeek() && periodWeek().mode!=='none'; const pool = P.FINISHERS.filter(f=>!(gentle && f.jumpy)); const f = pool[Math.floor(Math.random()*pool.length)]; return startFinisher(f, f.mins[0]); }
  openSheet(id==='pick' ? 'Add a finisher' : list[0].name, `<div class="stack">${list.map(f => `<div class="tint c-${f.c}"><p class="big" style="font-size:20px">${f.e} ${esc(f.name)}</p><p class="muted" style="margin:0 0 6px">${f.on} s on, ${f.off} s off · ${f.moves.length} moves</p><details class="fmoves"><summary>See the moves and how to do them</summary>${f.moves.map(m=>`<div class="fm"><span><b>${esc(P.EX[m].n)}</b><span class="s">${esc(P.gear(m))}</span></span>${watchLink(m)}</div>`).join('')}</details><div class="row" style="margin-top:10px">${f.mins.map(m=>`<button class="btn" type="button" data-fstart="${f.id}" data-m="${m}">▶ ${m} min</button>`).join('')}</div></div>`).join('')}</div>`, body => {
    body.onclick = e => { const b = e.target.closest('[data-fstart]'); if(!b) return; closeSheet(); startFinisher(P.FINISHERS.find(f=>f.id===b.dataset.fstart), +b.dataset.m); };
  });
}
function startFinisher(f, mins){
  const gentle = periodWeek() && periodWeek().mode!=='none';
  const ints = P.finisherIntervals(f, mins).map(s => ({...s, id: swap(s.id, gentle)}));
  PL = {kind:'finisher', f, mins, steps: ints, i:0, x:{title:f.name}};
  openPlayer(); say(P.FINISHER_CLIP[f.id]); PL.leadIn = true; drawInterval(false);
}
function drawInterval(resting){
  clearInterval(plTimer);
  const s = PL.steps[PL.i]; if(!s){ PL.finished = true; say('Finisher done! Great job.'); return finishSimple('finisher', PL.f.name, PL.mins); }
  let left = resting ? s.rest : s.secs; const nx = resting ? PL.steps[PL.i+1] : null;
  if(resting && !nx){ PL.i++; return drawInterval(false); }
  const show = resting ? nx : s;
  $('#player').innerHTML = `<div class="in">${header(PL.f.name)}<div class="${resting?'rest':'now c-'+PL.f.c}"><div class="row" style="justify-content:space-between"><span class="kicker">${resting?'Rest · next up':'Go!'}</span>${watchLink(show.id)}</div><p class="name">${esc(nameOf(show.id))}</p><div class="row" style="margin:4px 0">${gearChip(show.id)}</div>${resting?'':muscleBlock([s.id], 120)}<div class="clock" id="clk">${fmt(left)}</div>
    <div class="row" style="justify-content:center"><button class="btn soft" id="pause" type="button" style="color:inherit">⏸ Pause</button><button class="btn soft" id="skip" type="button" style="color:inherit">Skip</button></div></div></div>`;
  let cd = null;
  const run = () => cd = countdown(left, n => { $('#clk').textContent = fmt(n); countBeep(n); }, () => { beep(true); if(resting){ PL.i++; drawInterval(false); } else drawInterval(true); });
  $('#pause').onclick = () => { if(!cd) return; if(cd.paused){ cd.resume(); $('#pause').textContent = '⏸ Pause'; } else { cd.pause(); $('#pause').textContent = '▶ Resume'; } };
  $('#skip').onclick = () => { clearInterval(plTimer); if(resting){ PL.i++; drawInterval(false); } else drawInterval(true); };
  if(resting){ say('Next up...', P.EX[nx.id].v); run(); }
  else if(PL.leadIn){ PL.leadIn = false; leadIn($('#clk'), 'Get ready', P.EX[s.id].v, () => { $('#clk').textContent = fmt(left); run(); }, 5); }
  else { say(P.EX[s.id].v); run(); }
}
function finishSimple(kind, title, mins, planKey){
  $('#player').innerHTML = `<div class="in"><div class="tint c-lime" style="margin-top:30px;text-align:center"><p style="font-size:44px;margin:0">✨</p><p class="big">${esc(title)} done</p><p class="muted">${mins} minutes. Great job!</p></div><button class="btn wide" id="saveS" type="button" style="margin-top:16px;padding:15px">Save</button><button class="btn line wide" type="button" data-pclose style="margin-top:10px">Close without saving</button></div>`;
  $('#saveS').onclick = () => { saveLog({kind, title, mins, planKey: planKey||null}); toast('Saved! ✨'); closePlayer(); };
}

/* ---------- Stretches ---------- */
function startStretch(rid, key){
  const base = P.ROUTINES[rid] || P.QUICK_STRETCH[rid], steps = [];
  const r = rid==='deep' ? {...base, list: P.deepFor(P.daySeed(TODAY(), 'D') + logs.filter(l => l.routine==='deep' || l.title==='Deep Stretch').length)} : base;
  r.list.forEach(([id, s]) => { if(P.STRETCH[id].side){ steps.push({id, secs:s, side:'Left side'}); steps.push({id, secs:s, side:'Right side', switch:1}); } else steps.push({id, secs:s}); });
  PL = {kind:'stretch', r, rid, key, steps, i:0, x:{title:r.name}};
  openPlayer(); say("Let's stretch."); PL.leadIn = true; drawStretch();
}
function drawStretch(){
  clearInterval(plTimer);
  const s = PL.steps[PL.i];
  if(!s){ PL.finished = true; if(PL.r.dynamic){ beep(true); return finishSimple('stretch', 'Pre-run warm-up', PL.r.mins, PL.key); } say(PL.rid==='night' ? 'Stretch complete. Sleep well.' : 'Slowly come out of the stretch.'); return finishSimple('stretch', PL.rid==='deep' ? 'Deep Stretch' : PL.rid==='post' ? 'Post-run cool-down' : 'Stretch', PL.r.mins, PL.key); }
  let left = s.secs, paused = false;
  $('#player').innerHTML = `<div class="in">${header(PL.r.name)}<div class="now c-${PL.rid==='night'?'lilac':'sky'}"><div class="row" style="justify-content:space-between"><span class="kicker">${s.side||(PL.r.dynamic ? 'Keep moving' : 'Hold')}</span>${watchLink(s.id)}</div><p class="name">${esc(P.STRETCH[s.id].n)}</p><div class="clock" id="clk">${fmt(left)}</div>
    <div class="row" style="justify-content:center"><button class="btn soft" id="pause" type="button">⏸ Pause</button><button class="btn soft" id="skip" type="button">Next</button></div></div><h2>Up next</h2><div class="card">${PL.steps.slice(PL.i+1,PL.i+4).map(n=>`<div class="item" style="padding:8px 0"><span class="ic" style="width:32px;height:32px;font-size:15px;background:var(--line)">🌿</span><span><b style="font-size:14.5px">${esc(P.STRETCH[n.id].n)}</b><span class="s">${n.side||''} ${n.secs} s</span></span><span></span></div>`).join('')}</div></div>`;
  let cd = null;
  const run = () => cd = countdown(left, n => { $('#clk').textContent = fmt(n); if(n===Math.floor(s.secs/2) && s.secs>=50) say('Relax a little deeper.'); }, () => { PL.i++; drawStretch(); });
  $('#pause').onclick = () => { if(!cd) return; if(cd.paused){ cd.resume(); $('#pause').textContent = '⏸ Pause'; } else { cd.pause(); $('#pause').textContent = '▶ Resume'; } };
  $('#skip').onclick = () => { clearInterval(plTimer); PL.i++; drawStretch(); };
  const clk = $('#clk'), go = () => { clk.textContent = fmt(left); run(); };
  if(PL.leadIn){ PL.leadIn = false; leadIn(clk, 'Get into position', null, go, 5); }
  else if(s.switch){ leadIn(clk, 'Switch sides', 'Gently switch sides.', go, 3); }
  else if(PL.r.dynamic) leadIn(clk, 'Next move · get ready', null, go, 4);
  else leadIn(clk, 'Next stretch · get into position', null, () => { say(PL.i%3===0 ? 'Breathe into it.' : 'Hold this stretch.'); go(); }, 5);
}

/* ---------- Runs ---------- */
function startRun(key, week){
  const xr = key.startsWith('xrun-') ? P.planFor(S, TODAY(), {periodWeek:periodWeek()}).find(i => i.key === key) : null;
  const opt = key==='runopt', km = xr ? 0 : opt ? 3 : nextRunKm(week).km, pace = local.get('pace', 8); // minutes per km
  const runMins = xr ? (xr.mins || 0) : Math.round(km*pace);
  const phases = [{n:'Warm-up walk', secs:300, clip:"Let's start with a five-minute warm-up walk."}, {n:'Run', secs:runMins*60, clip: xr ? 'Start running. Slow and easy, go by feel.' : 'Start running. Nice and easy.', run:1}, {n:'Cool-down walk', secs:300, clip:'Time for your cool-down walk.'}];
  PL = {kind:'run', key, km, runWeek: key==='run' ? (week || P.runWeek(S, TODAY())) : null, easy:!!xr, easyMins:runMins, phases, p:0, started:Date.now(), phaseStart:Date.now(), runSecs:0, x:{title:'Run'}, steps:phases, i:0, said:{}};
  openPlayer(); say(phases[0].clip); drawRun();
}
function drawRun(){
  clearInterval(plTimer);
  const ph = PL.phases[PL.p]; if(!ph){ PL.finished = true; say('Run complete. How did your knee feel today?'); return runLogSheet(PL.key, Math.round(PL.runSecs/60), {week:PL.runWeek}); }
  PL.i = PL.p;
  $('#player').innerHTML = `<div class="in">${header(PL.easy ? 'Easy run' : `Run · ${PL.km} km`)}<div class="now c-lime"><span class="kicker">${esc(ph.n)}</span><p class="name">${ph.run ? (PL.easy ? (PL.easyMins ? PL.easyMins+' min easy' : 'Easy, by feel') : `${PL.km} km easy`) : esc(ph.n)}</p><div class="clock" id="clk">0:00</div><p class="muted" style="text-align:center;margin:0" id="sub"></p>
    <div class="row" style="justify-content:center;margin-top:12px"><button class="btn" id="next" type="button">${ph.run?'I’ve finished running':'Skip'}</button></div></div>
    <p class="note" style="margin-top:12px">Keep the screen on for voice cues. With the phone locked in a pocket, cues may not play, but the time is still counted when you come back.</p></div>`;
  const tick = () => {
    const el = (Date.now()-PL.phaseStart)/1000, left = ph.secs-el;
    $('#clk').textContent = fmt(ph.run ? el : Math.max(0,left));
    if(ph.run && PL.easy && !ph.secs){ PL.runSecs = el; $('#sub').textContent = 'No target today · tap when you’ve had enough'; }
    else if(ph.run){ PL.runSecs = el; $('#sub').textContent = `Planned about ${Math.round(ph.secs/60)} min · chatty pace`;
      const frac = el/ph.secs; if(frac>=.5 && !PL.said.half){ PL.said.half=1; say("Halfway. You're doing so well."); } if(frac>=.9 && !PL.said.near){ PL.said.near=1; say('Nearly there. Keep going.'); }
      if(el>=ph.secs && !PL.said.end){ PL.said.end=1; toast('That’s your planned distance! Tap when you’ve finished.'); } }
    else { $('#sub').textContent = 'left'; if(left<=0) nextPhase(); }
  };
  plTimer = setInterval(tick, 1000); tick();
  $('#next').onclick = nextPhase;
}
function nextPhase(){ PL.p++; PL.phaseStart = Date.now(); const ph = PL.phases[PL.p]; if(ph) say(ph.clip); drawRun(); }
/* HYROX gym days: the home swaps become real stations (SkiErg, sled, rower, sandbag, wall balls) for that day only */
function gymDaySheet(date){
  const on = !!(S.gymDays && S.gymDays[date]); let div = S.hyroxDivision || 'open';
  const html = `<p class="muted" style="margin-top:0">${on ? 'Today uses the real HYROX stations.' : 'Swap today’s home versions for the real stations: SkiErg, sled push and pull, rower, sandbag and wall balls. Weights build quickly towards race weight, and the race-style days use the real race distances.'}</p>
    <h3 style="margin:14px 0 6px">Division</h3><div class="chips" role="group" aria-label="Division">${Object.entries(P.DIVISIONS).map(([k,v]) => `<button class="chip" type="button" data-div="${k}" aria-pressed="${k===div}">${esc(v.name)}</button>`).join('')}</div>
    <p class="note" id="divNote" style="margin-top:8px"></p>
    <button class="btn wide" id="gymGo" type="button" style="margin-top:14px;padding:15px">${on ? '🏡 Back to the home swaps' : '🏋️ Use the real stations today'}</button>${on ? '<button class="btn soft wide" id="gymDiv" type="button" style="margin-top:8px">Just save the division</button>' : ''}`;
  openSheet('🏋️ Gym day', html, body => {
    const note = () => { const v = P.DIVISIONS[div]; body.querySelector('#divNote').textContent = `Race weights: sled push ${v.push} kg and sled pull ${v.pull} kg (including the sled), farmers carry 2 × ${v.farmer} kg, sandbag ${v.bag} kg, wall ball ${v.ball} kg.`; };
    note();
    body.querySelectorAll('[data-div]').forEach(b => b.onclick = () => { div = b.dataset.div; body.querySelectorAll('[data-div]').forEach(x => x.setAttribute('aria-pressed', String(x===b))); note(); });
    const save = turnOn => { const all = {...(S.gymDays||{})}; Object.keys(all).forEach(k => { if(k < P.addDays(TODAY(), -30)) delete all[k]; });
      if(turnOn) all[date] = true; else delete all[date];
      S.gymDays = all; S.hyroxDivision = div; metaSave({gymDays:all, hyroxDivision:div}); closeSheet(); render(); };
    body.querySelector('#gymGo').onclick = () => { save(!on); toast(on ? 'Back to the home swaps 🏡' : 'Real stations today 🏋️'); };
    const dv = body.querySelector('#gymDiv'); if(dv) dv.onclick = () => { save(true); toast('Division saved'); };
  });
}
/* ---------- Heat, effort and walk breaks ----------
   Weather for Mount Barker at the hour she ran (Open-Meteo, free, no key), a heat adjustment
   from temperature + dew point (the Hadley table runners use), and effort from how hard it felt
   (1–10 × minutes, the "session RPE" load coaches use). A hot or run/walk day isn't marked as going backwards. */
const WX = {lat:-35.07, lon:138.86, cache:{}};
async function wxHourly(){
  if(WX.cache.at && Date.now() - WX.cache.at < 30*60e3) return WX.cache.h;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${WX.lat}&longitude=${WX.lon}&hourly=temperature_2m,dew_point_2m,apparent_temperature&past_days=92&forecast_days=2&timezone=Australia%2FAdelaide`;
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 6000);
  try { const j = await (await fetch(url, {signal:ctl.signal})).json(); WX.cache = {at:Date.now(), h:j.hourly}; return j.hourly; }
  catch(e){ return null; } finally { clearTimeout(tm); }
}
// Weather at a date and time ("2026-12-13", "11:20"), averaged over the run
async function wxAt(date, hhmm, mins){
  const h = await wxHourly(); if(!h || !h.time) return null;
  const [hh, mm] = String(hhmm || '12:00').split(':').map(Number), midMins = hh*60 + (mm||0) + (mins||0)/2;
  const k = Math.max(0, Math.min(23, Math.floor(midMins/60))), f = (midMins/60) - k, i = h.time.indexOf(`${date}T${String(k).padStart(2,'0')}:00`);
  if(i < 0) return null;
  const at = arr => { const a = arr[i], b = arr[i+1] ?? a; return Math.round((a + (b - a) * f) * 10) / 10; };
  return {t:at(h.temperature_2m), dp:at(h.dew_point_2m), feel:at(h.apparent_temperature)};
}
// Temperature + dew point (°F) → % slower: 100 or less 0%, 110 0.5%, 120 1%, 130 2%, 140 3%, 150 4.5%, 160 6%, 170 8%, 180 10%
function heatPct(t, dp){
  if(t == null || dp == null) return 0;
  const sum = t*9/5 + 32 + dp*9/5 + 32, pts = [[100,0],[110,.5],[120,1],[130,2],[140,3],[150,4.5],[160,6],[170,8],[180,10]];
  if(sum <= 100) return 0; if(sum >= 180) return 10;
  for(let k = 1; k < pts.length; k++) if(sum <= pts[k][0]){ const [x0,y0] = pts[k-1], [x1,y1] = pts[k]; return Math.round((y0 + (y1-y0)*(sum-x0)/(x1-x0)) * 10) / 10; }
  return 10;
}
const fmtPace = p => { if(!p || !isFinite(p)) return '–'; const m = Math.floor(p), sec = Math.round((p - m) * 60); return `${sec === 60 ? m+1 : m}:${String(sec === 60 ? 0 : sec).padStart(2,'0')}/km`; };
const RPE = [[3,'😌 Easy'],[5,'🙂 Steady'],[7,'😤 Hard'],[9,'🥵 Very hard'],[10,'💀 Everything']];
const rpeName = v => (RPE.find(([n]) => n >= v) || RPE[RPE.length-1])[1];
// Her usual cool-weather pace: the median of her last runs without lots of walking
function usualPace(exceptId){
  const ps = logs.filter(l => l.kind==='run' && l.id !== exceptId && l.walk !== 'lots' && +l.km > 0 && +l.mins > 0).sort((a,b) => (b.at||0) - (a.at||0)).slice(0, 8)
    .map(l => l.adjPace || (l.mins / l.km)).sort((a,b) => a - b);
  return ps.length >= 2 ? ps[Math.floor(ps.length/2)] : (local.get('pace') || null);
}
function runInsight(r, long){
  const bits = [];
  if(r.wx) bits.push(`🌡️ ${Math.round(r.wx.t)}°C${r.wx.feel != null && Math.abs(r.wx.feel - r.wx.t) >= 2 ? ` (felt ${Math.round(r.wx.feel)}°)` : ''}`);
  if(r.heat >= 1) bits.push(`heat +${r.heat}%`);
  if(r.adjPace && r.heat >= 1) bits.push(`≈ ${fmtPace(r.adjPace)} in cool weather`);
  if(r.walk === 'bit') bits.push('some walking'); if(r.walk === 'lots') bits.push('run/walk');
  if(r.rpe) bits.push(`${rpeName(r.rpe)}${long ? ` · effort ${Math.round(r.rpe * (r.mins||0))}` : ''}`);
  if(r.hr) bits.push(`❤️ ${r.hr}`);
  return bits.join(' · ');
}
function runLogSheet(key, mins, pre){
  pre = pre || {};
  const rp = P.runPlan(S), curW = Math.min(P.runWeek(S, TODAY()), rp.length), wkDef = pre.week || curW;
  const planned = pre.km || (key==='runopt' ? 3 : key==='run' ? nextRunKm(pre.week).km : '');
  const now = new Date(), dur = +(pre.mins || mins || 0), st = new Date(now.getTime() - dur*60e3);
  const startDef = pre.start || `${String(st.getHours()).padStart(2,'0')}:${String(st.getMinutes()).padStart(2,'0')}`;
  const html = `${pre.fromWatch ? '<p class="note" style="margin-top:0">⌚ From your Apple Watch. Check it looks right, then save.</p>' : ''}
    <div class="grid2" style="gap:10px"><div><label class="l" for="rk">Distance (km)</label><input class="f" id="rk" inputmode="decimal" value="${planned}"></div>
    <div><label class="l" for="rm">Time (minutes)</label><input class="f" id="rm" inputmode="decimal" value="${dur || ''}"></div>
    <div><label class="l" for="rd">Date</label><input class="f" id="rd" type="date" value="${pre.date || TODAY()}" max="${TODAY()}"></div>
    <div><label class="l" for="rs">Started at</label><input class="f" id="rs" type="time" value="${startDef}"></div></div>
    ${key==='run' && S.runStart ? `<label class="l" for="rwk">Which week’s run is this?</label><select class="f" id="rwk">${rp.map((km,i) => `<option value="${i+1}" ${i+1===wkDef?'selected':''}>Week ${i+1}: ${km} km${i+1===curW?' (this week)':''}${runDoneWeek(i+1)?' ✓':''}</option>`).join('')}</select>` : ''}
    <label class="l" for="rh">Average heart rate (optional, from your watch)</label><input class="f" id="rh" inputmode="numeric" value="${pre.hr || ''}" placeholder="e.g. 152">
    <label class="l" id="rpl">How hard did it feel?</label><div class="chips" role="group" aria-labelledby="rpl">${RPE.map(([v,n]) => `<button class="chip" type="button" data-rpe="${v}" aria-pressed="${v===5}">${n}</button>`).join('')}</div>
    <label class="l" id="wl">Did you walk some of it?</label><div class="chips" role="group" aria-labelledby="wl"><button class="chip" type="button" data-walk="no" aria-pressed="true">Ran it all</button><button class="chip" type="button" data-walk="bit" aria-pressed="false">A few walk breaks</button><button class="chip" type="button" data-walk="lots" aria-pressed="false">Run/walk</button></div>
    <p class="note" id="walkHint" style="margin-top:6px"></p>
    <label class="l" id="kl">How did your knee feel?</label><div class="chips" role="group" aria-labelledby="kl"><button class="chip" type="button" data-knee="good" aria-pressed="true">😊 Fine</button><button class="chip" type="button" data-knee="niggly" aria-pressed="false">😐 A bit niggly</button><button class="chip" type="button" data-knee="sore" aria-pressed="false">😣 Sore</button></div>
    <p class="note" id="kneeNote" style="margin-top:8px">Next run grows a little. 🎉</p>
    <button class="btn wide" id="saveRun" type="button" style="margin-top:16px;padding:15px">Save run</button>`;
  const doIt = body => { let knee = 'good', rpe = 5, walk = 'no', touchedWalk = false;
    const pick = (attr, set) => body.querySelectorAll(`[data-${attr}]`).forEach(b => b.onclick = () => { set(b.dataset[attr]); body.querySelectorAll(`[data-${attr}]`).forEach(x=>x.setAttribute('aria-pressed', String(x===b))); });
    pick('knee', v => { knee = v; body.querySelector('#kneeNote').textContent = knee==='good' ? 'Next run grows a little. 🎉' : knee==='niggly' ? 'Next run stays the same distance. 💛' : 'Next run stays the same. If it keeps hurting, see a physio. 💛'; });
    pick('rpe', v => rpe = +v); pick('walk', v => { walk = v; touchedWalk = true; });
    // A gentle nudge if the pace looks like there was some walking (heat is allowed for when she saves)
    const hint = () => { const km = +String(body.querySelector('#rk').value).replace(',','.') || 0, m = +String(body.querySelector('#rm').value).replace(',','.') || 0, u = usualPace();
      body.querySelector('#walkHint').textContent = km && m && u && !touchedWalk && m/km > u * 1.18 ? `That’s slower than your usual ${fmtPace(u)}. If it was hot or you walked a bit, tap above. It still counts! 💛` : ''; };
    ['#rk','#rm'].forEach(sel => body.querySelector(sel).addEventListener('input', hint)); hint();
    body.querySelector('#saveRun').onclick = async () => {
      const btn = body.querySelector('#saveRun'); btn.disabled = true; btn.textContent = 'Checking the weather…';
      const km = +String(body.querySelector('#rk').value).replace(',','.') || 0, m = +String(body.querySelector('#rm').value).replace(',','.') || 0;
      const date = body.querySelector('#rd').value || TODAY(), start = body.querySelector('#rs').value || null, hr = +body.querySelector('#rh').value || null;
      const wx = start ? await wxAt(date, start, m) : null, heat = wx ? heatPct(wx.t, wx.dp) : 0;
      const pace = km && m ? m / km : null, adjPace = pace ? Math.round(pace / (1 + heat/100) * 100) / 100 : null;
      const rwSel = body.querySelector('#rwk'), rWeek = rwSel ? +rwSel.value : null;
      const log = {kind:'run', title:'Run', km, mins:m, knee, planKey: key==='run' ? 'run' : date===TODAY() ? (key||null) : null, ...(rWeek ? {runWeek:rWeek, runProg:P.runProgram(S).id} : {}), date, start, rpe, walk, ...(hr ? {hr} : {}), ...(wx ? {wx, heat} : {}), ...(adjPace ? {adjPace} : {}), ...(pre.fromWatch ? {src:'watch'} : {})};
      const usual = usualPace(), hrs = logs.filter(l => l.kind==='run' && +l.hr > 0).map(l => +l.hr).sort((a,b) => a - b);
      saveLog(log);
      if(adjPace && walk !== 'lots') local.set('pace', Math.max(5, Math.min(12, adjPace)));   // her pace guess uses cool-weather pace, so a hot day doesn't slow it down
      if(!$('#player').hidden) closePlayer(); else closeSheet();
      runSummary(log, pace, usual, hrs.length >= 3 ? hrs[Math.floor(hrs.length/2)] : null);
    };
  };
  if(!$('#player').hidden){ $('#player').innerHTML = `<div class="in"><div class="bar"><span></span><b>Run complete 🎉</b><span></span></div><div class="card" style="margin-top:14px">${html}</div><button class="btn line wide" type="button" data-pclose style="margin-top:10px">Close without saving</button></div>`; doIt($('#player')); }
  else openSheet(pre.fromWatch ? '⌚ Run from your watch' : 'Log a run', html, doIt);
}
// After saving: what the heat did, the effort, and whether it looks like a run/walk
function runSummary(r, pace, u, usualHr){
  const lines = [];
  if(r.wx){ lines.push(`🌡️ <b>${Math.round(r.wx.t)}°C</b> when you ran${r.wx.feel != null ? `, feeling like ${Math.round(r.wx.feel)}°C` : ''} (dew point ${Math.round(r.wx.dp)}°C).`);
    lines.push(r.heat >= 1 ? `That heat costs about <b>${r.heat}%</b>, so your ${fmtPace(pace)} is worth about <b>${fmtPace(r.adjPace)}</b> on a cool morning. ${r.heat >= 10 ? 'That’s too hot for hard running: easy or run/walk only. 🥵' : ''}` : 'Not enough heat to slow you down. 👌'); }
  else if(r.start) lines.push('Couldn’t get the weather just now, so there’s no heat adjustment on this one.');
  if(r.rpe) lines.push(`Effort: <b>${rpeName(r.rpe)}</b> · score ${Math.round(r.rpe * (r.mins||0))} (how hard × minutes, so a slow hot run still counts as real work).`);
  if(u && r.adjPace){ const ratio = r.adjPace / u;
    if(r.walk === 'lots') lines.push('Run/walk logged. That’s smart training on a hot day, and it still builds your engine. 💪');
    else if(ratio > 1.18 && r.walk === 'no') lines.push(`Even after the heat, that’s slower than your usual ${fmtPace(u)}. Was there some walking or a hilly route? Totally fine, it all counts. 💛`);
    else if(ratio < 0.97) lines.push(`Faster than your usual ${fmtPace(u)} once the heat is counted. 🔥`);
    else lines.push(`Right on your usual pace (${fmtPace(u)}) once the heat is counted. 👍`); }
  if(r.hr && usualHr && r.hr >= usualHr + 8) lines.push(`Your heart rate (${r.hr}) was higher than your usual ${usualHr}. Heat does that: on hot days slow down, walk when you need to, and drink plenty. 💧`);
  openSheet('Run saved! 🏃‍♀️', `${lines.map(l => `<p style="margin:0 0 10px">${l}</p>`).join('')}<button class="btn wide" type="button" id="sumOk">Done</button>`, b => b.querySelector('#sumOk').onclick = closeSheet);
}
// Today's run card: a heads-up on hot days with the coolest time to go
async function heatTip(el){
  const h = await wxHourly(); if(!h || !h.time || !el.isConnected) return;
  const day = TODAY(), hrs = h.time.map((t,i) => ({t, h:+t.slice(11,13), temp:h.temperature_2m[i], dp:h.dew_point_2m[i]})).filter(x => x.t.startsWith(day));
  const nowH = new Date().getHours(), ahead = hrs.filter(x => x.h >= nowH && x.h >= 5 && x.h <= 20); if(!ahead.length) return;
  const max = Math.max(...hrs.map(x => x.temp)); if(max < 27) return;
  const best = ahead.reduce((a,b) => b.temp < a.temp ? b : a), hp = heatPct(best.temp, best.dp);
  el.innerHTML = `🌡️ Hot day: up to ${Math.round(max)}°C. Coolest time left today is about ${best.h % 12 || 12} ${best.h < 12 ? 'am' : 'pm'} (${Math.round(best.temp)}°C${hp >= 1 ? `, about ${hp}% slower` : ''}). Go by feel, walk breaks welcome, and take water. 💧`;
}

/* =====================================================================
   MANUAL LOG ("Log my own workout")
   ===================================================================== */
/* ---------- Walks, hikes and bike rides (saved as manual logs with type 'walk', 'hike' or 'ride') ---------- */
const WALK_KINDS = [['walk','🚶‍♀️','Walk'],['family','👨‍👩‍👧','Family walk'],['dog','🐕','Dog walk'],['hike','🥾','Hike'],['ride','🚲','Bike ride']];
const WALK_PACE = [['easy','😌','Easy stroll'],['brisk','🚶‍♀️','Brisk'],['hilly','⛰️','Hilly or hard']];
const RIDE_PACE = [['easy','😌','Easy cruise'],['brisk','🚲','Steady'],['hilly','⛰️','Hilly or hard']];
const isWalk = l => l.manual && (l.type === 'walk' || l.type === 'hike' || l.type === 'ride');
const isRide = l => l.manual && l.type === 'ride';
const walkIcon = l => (WALK_KINDS.find(k => k[0] === l.walkKind) || (l.type === 'hike' ? WALK_KINDS[3] : l.type === 'ride' ? WALK_KINDS[4] : WALK_KINDS[0]))[1];
const fmtKm = k => (Math.round(k * 10) / 10).toLocaleString('en-AU');
const fmtMinsLong = m => m >= 60 ? `${Math.floor(m/60)} h${m%60 ? ' ' + m%60 + ' min' : ''}` : `${m} min`;
// On foot (walks and hikes) unless ride is true
function walkTotals(from, to, ride){ const w = logs.filter(l => isWalk(l) && !!isRide(l) === !!ride && l.date >= from && l.date <= to);
  return {n:w.length, km:w.reduce((a,l)=>a+(+l.km||0),0), mins:w.reduce((a,l)=>a+(+l.mins||0),0)}; }
function walkSheet(onDate){
  const pick = {kind:'family', pace:'brisk'};
  openSheet('Log a walk, hike or ride', `
    <label class="l" id="wkL">What kind?</label><div class="chips" role="group" aria-labelledby="wkL">${WALK_KINDS.map(([k,e,t]) => `<button class="chip" type="button" data-wk="${k}" aria-pressed="${pick.kind===k}">${e} ${t}</button>`).join('')}</div>
    <label class="l" for="wkWhere">Where? (optional)</label><input class="f" id="wkWhere" placeholder="e.g. into Mount Barker for breakfast">
    <div class="grid2"><div><label class="l" for="wkKm">Distance (km)</label><input class="f" id="wkKm" inputmode="decimal" placeholder="e.g. 5.5"></div><div><label class="l" for="wkMins">Minutes</label><input class="f" id="wkMins" inputmode="numeric" placeholder="e.g. 75"></div></div>
    <p class="note" style="margin:6px 0 0">Not sure? Your Apple Watch or phone’s Health app shows the distance. A rough guess is fine too.</p>
    <label class="l" id="wpL">How did it feel?</label><div class="chips" id="wpChips" role="group" aria-labelledby="wpL"></div>
    <label style="display:flex;gap:10px;align-items:center;margin:14px 0 0;font-weight:600"><input type="checkbox" id="wkPram" style="width:22px;height:22px"> <span id="wkPramL">👶 Pushing the pram or carrying a little one</span></label>
    <label class="l" for="wkDate">Date</label><input class="f" id="wkDate" type="date" value="${onDate && onDate <= TODAY() ? onDate : TODAY()}" max="${TODAY()}">
    <p class="note" id="wkErr" style="color:#B3261E;margin:10px 0 0" role="alert"></p>
    <button class="btn wide" id="wkSave" type="button" style="margin-top:12px;padding:15px">Save walk</button>`, body => {
    const paces = () => { const ride = pick.kind === 'ride';
      body.querySelector('#wpChips').innerHTML = (ride ? RIDE_PACE : WALK_PACE).map(([k,e,t]) => `<button class="chip" type="button" data-wp="${k}" aria-pressed="${pick.pace===k}">${e} ${t}</button>`).join('');
      body.querySelectorAll('[data-wp]').forEach(b => b.onclick = () => { pick.pace = b.dataset.wp; body.querySelectorAll('[data-wp]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
      body.querySelector('#wkPramL').textContent = ride ? '👶 Towing a kid trailer or kid seat' : '👶 Pushing the pram or carrying a little one';
      body.querySelector('#wkSave').textContent = ride ? 'Save ride' : pick.kind === 'hike' ? 'Save hike' : 'Save walk';
      body.querySelector('#wkKm').placeholder = ride ? 'e.g. 15' : 'e.g. 5.5'; };
    paces();
    body.querySelectorAll('[data-wk]').forEach(b => b.onclick = () => { pick.kind = b.dataset.wk; body.querySelectorAll('[data-wk]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); paces(); });
    ['#wkKm','#wkMins'].forEach(id => body.querySelector(id).oninput = () => body.querySelector('#wkErr').textContent = '');
    body.querySelector('#wkSave').onclick = () => {
      const km = +String(body.querySelector('#wkKm').value).replace(',', '.') || 0, mins = +body.querySelector('#wkMins').value || 0;
      if(!km && !mins){ body.querySelector('#wkErr').textContent = 'Add the distance or the minutes (a rough guess is fine).'; return; }
      const k = WALK_KINDS.find(x => x[0] === pick.kind), where = body.querySelector('#wkWhere').value.trim(), date = body.querySelector('#wkDate').value || TODAY();
      const title = `${k[2]}${where ? ': ' + where : ''}${km ? ` (${fmtKm(km)} km)` : ''}`;
      const ride = pick.kind === 'ride', before = walkTotals(P.monday(date), P.addDays(P.monday(date), 6), ride).km;
      saveLog({kind:'manual', manual:true, type: ride ? 'ride' : pick.kind === 'hike' ? 'hike' : 'walk', walkKind:pick.kind, title, date, mins, km: km || null, place: where || null, pace:pick.pace, pram: body.querySelector('#wkPram').checked || null});
      closeSheet();
      toast(`${k[1]} ${ride ? 'Ride' : pick.kind === 'hike' ? 'Hike' : 'Walk'} saved!${before + km ? ` ${fmtKm(before + km)} km of ${ride ? 'riding' : 'walking'} that week` : ''} 🎉`);
    };
  });
}

const OWN_TYPES = [['Upper Body','💪'],['Lower Body','🍑'],['Full Body','🏋️‍♀️'],['Core','🔥'],['Pilates','🧘‍♀️'],['Yoga','🌿'],['Stretch','🌙'],['HIIT','⚡'],['Run','🏃‍♀️'],['Walk','🚶‍♀️'],['YouTube follow-along','▶️'],['Other','✨']];
function manualSheet(onDate){
  const today = P.planFor(S, TODAY(), {periodWeek:periodWeek()}).filter(x => !isDone(TODAY(), x.key));
  openSheet('Log my own workout', `
    <label class="l" id="tl">What did you do?</label><div class="chips" role="group" aria-labelledby="tl">${OWN_TYPES.map(([t,e],i)=>`<button class="chip" type="button" data-type="${esc(t)}" aria-pressed="${i===0}">${e} ${esc(t)}</button>`).join('')}</div>
    <label class="l" for="mt">Name (this is what goes in your Exercise calendar)</label><input class="f" id="mt" value="Upper Body">
    <div class="grid2"><div><label class="l" for="md">Date</label><input class="f" id="md" type="date" value="${onDate && onDate<=TODAY() ? onDate : TODAY()}" max="${TODAY()}"></div><div><label class="l" for="mm">Minutes</label><input class="f" id="mm" inputmode="numeric" placeholder="e.g. 30"></div></div>
    <div id="kmWrap" hidden><label class="l" for="mk">Distance (km)</label><input class="f" id="mk" inputmode="decimal" placeholder="e.g. 4"></div>
    <label class="l" for="ml">Link (optional, e.g. the YouTube video)</label><input class="f" id="ml" type="url" placeholder="https://…">
    <label class="l" for="mp">Does it count as one of this week’s planned sessions?</label>
    <select class="f" id="mp"><option value="">No, it’s an extra</option>${today.map(x=>`<option value="${x.key}">Yes: replaces today’s ${esc(x.title)}</option>`).join('')}</select>
    <p class="note" style="margin-top:6px">Choose “replaces” and today’s planned session is ticked off, so it counts towards your week.</p>
    <button class="btn wide" id="ownSave" type="button" style="margin-top:16px;padding:15px">Save</button>`, body => {
    let type = 'Upper Body';
    body.querySelectorAll('[data-type]').forEach(b => b.onclick = () => { type = b.dataset.type; body.querySelectorAll('[data-type]').forEach(x=>x.setAttribute('aria-pressed', String(x===b)));
      body.querySelector('#mt').value = type==='YouTube follow-along' ? 'Follow-along workout' : type; body.querySelector('#kmWrap').hidden = !(type==='Run' || type==='Walk'); });
    body.querySelector('#ownSave').onclick = async () => {
      const title = body.querySelector('#mt').value.trim() || type, date = body.querySelector('#md').value || TODAY(), mins = +body.querySelector('#mm').value || 0, km = +String(body.querySelector('#mk').value).replace(',','.') || 0, link = body.querySelector('#ml').value.trim(), pk = body.querySelector('#mp').value;
      const kind = type==='Run' ? 'run' : 'manual';
      saveLog({kind, title: kind==='run' ? 'Run' : title, type: type.toLowerCase(), date, mins, km: km||null, link: link||null, planKey: date===TODAY() ? (pk||null) : null, manual:true});
      closeSheet(); toast('Logged! It counts towards your week ✨');
    };
  });
}

/* =====================================================================
   PROGRAMS
   ===================================================================== */
function renderPrograms(){
  const cur = S.program ? P.program(S.program) : null, wk = P.programWeek(S, TODAY());
  let html = `<h1>Programs</h1><p class="sub">Tap one to see it. Switch any time; weeks run Monday to Sunday.</p>`;
  if(cur){ const sessions = logs.filter(l => l.program===cur.id && l.kind==='strength' && l.date >= S.programStart).length, total = cur.weeks*(cur.fourDays ? 4 : 3);
    html += `<div class="tint c-${cur.c}"><p class="kicker">Current program</p><p class="big">${cur.e} ${esc(cur.name)}</p><p class="muted" style="margin:0 0 10px">${wk>cur.weeks ? 'Finished! 🎉 Pick your next one below.' : `Week ${Math.max(1,wk)} of ${cur.weeks} · ${sessions} of ${total} sessions done`}</p><div class="prog"><i style="width:${Math.min(100,sessions/total*100)}%"></i></div><div class="row" style="margin-top:12px"><button class="btn soft" type="button" data-prog="${cur.id}">View</button></div></div>`; }
  if(cur) html += addonCardHTML();
  const tile = p => `<button class="tile c-${p.c}" type="button" data-prog="${p.id}">${p.badge?`<span class="badge">${esc(p.badge)}</span>`:p.isNew?'<span class="badge">New</span>':''}<span class="e">${p.e}</span><b>${esc(p.name)}</b><span>${p.weeks} week${p.weeks>1?'s':''} · ${esc(p.tag)}</span></button>`;
  const owners = [...new Set(P.PROGRAMS.filter(p=>p.owner).map(p=>p.owner))];
  owners.forEach(o => { html += `<h2>${esc(o)}’s programs</h2><div class="grid2">${P.PROGRAMS.filter(p=>p.owner===o).map(tile).join('')}</div>`; });
  const srcs = [...new Set(P.PROGRAMS.filter(p=>p.src).map(p=>p.src))];
  srcs.forEach(o => { html += `<h2>✨ From ${esc(o)}</h2><div class="grid2">${P.PROGRAMS.filter(p=>p.src===o).map(tile).join('')}</div>`; });
  const kbs = P.PROGRAMS.filter(p => p.kb && !p.owner);
  if(kbs.length) html += `<h2>🔔 Kettlebells</h2><p class="note" style="margin:-6px 0 10px">Strength, EMOMs and finishers. One bell is enough for most; a pull-up bar helps.</p><div class="grid2">${kbs.map(tile).join('')}</div>`;
  html += `<h2>All programs</h2><div class="grid2">${P.PROGRAMS.filter(p=>!p.owner && !p.src && !p.kb).map(p => `<button class="tile c-${p.c}" type="button" data-prog="${p.id}">${p.isNew?'<span class="badge">New</span>':''}<span class="e">${p.e}</span><b>${esc(p.name)}</b><span>${p.weeks} week${p.weeks>1?'s':''} · ${esc(p.tag)}</span></button>`).join('')}</div>`;
  const hist = (S.history||[]).slice().reverse();
  if(hist.length) html += `<h2>Past programs</h2><div class="card">${hist.map(h => { const p = P.program(h.id); return `<div class="item"><span class="ic c-${p.c}">${p.e}</span><span><b>${esc(p.name)}</b><span class="s">${esc(h.start)} to ${esc(h.end)}</span></span><span></span></div>`; }).join('')}</div>`;
  $('#v-programs').innerHTML = html;
}
/* ---------- A second program alongside the main one (asked 25 Dec 2026) ---------- */
function addonCardHTML(){
  const ad = S.addon, ap = ad && ad.id ? P.PROGRAMS.find(q => q.id === ad.id) : null;
  if(!ap) return `<div class="card" style="margin-top:12px"><b>➕ Add a second program</b><p class="note" style="margin:4px 0 8px">Pair it with something else, e.g. calisthenics skills on the end of each workout, or on your free days.</p><button class="btn soft" type="button" data-addonpick="1">➕ Add a second program</button></div>`;
  const aw = P.addonWeek(S, TODAY());
  return `<div class="tint c-${ap.c||'lilac'}" style="margin-top:12px"><p class="kicker">Second program</p><p class="big" style="font-size:22px">${ap.e} ${esc(ap.name)}</p>
    <p class="muted" style="margin:0 0 10px">${ad.mode === 'days' ? `On its own days: ${P.addonSlots(ap).map(k => P.DAY_NAMES[(ad.days||{})[k]]).filter(Boolean).join(', ')}` : 'A short version at the end of each workout'} · ${aw < 1 ? `starts ${esc(ad.start)}` : aw > ap.weeks ? 'finished 🎉' : `week ${aw} of ${ap.weeks}`}</p>
    <div class="row"><button class="btn soft" type="button" data-prog="${ap.id}">View</button><button class="btn soft" type="button" data-addonpick="1">✎ Change</button></div></div>`;
}
function addonSheet(preId){
  const main = P.program(S.program), sch = {...P.DEFAULT_SCHEDULE, ...(S.schedule||{})};
  const mainDays = ['A','B','C','D'].filter(k => main.days[k] && (k !== 'D' || main.fourDays || main.days.D)).map(k => sch[k]);
  const cur = S.addon && S.addon.id ? S.addon : null;
  const c = {id: preId || (cur && cur.id) || (P.PROGRAMS.find(q => q.id === 'cali') ? 'cali' : P.PROGRAMS.find(q => q.id !== S.program).id),
    mode: (cur && cur.mode) || 'after', days: {...((cur && cur.days) || {})}, when: cur && preId == null ? 'keep' : 'this'};
  const freeDays = n => { const free = [0,1,2,3,4,5,6].filter(d => !mainDays.includes(d)), pool = free.length ? free : [0,1,2,3,4,5,6]; return Array.from({length:n}, (_, i) => pool[Math.floor(i * pool.length / n) % pool.length]); };
  const draw = () => {
    const ap = P.PROGRAMS.find(q => q.id === c.id), slots = P.addonSlots(ap);
    if(c.mode === 'days' && slots.some(k => c.days[k] == null)){ const f = freeDays(slots.length); slots.forEach((k, i) => { if(c.days[k] == null) c.days[k] = f[i]; }); }
    const ex = ap.weeksData ? P.explicitSession(ap, slots[0], 1) : P.sessionFor(ap.days[slots[0]], 1), shortMins = estMins({ex:P.addonShort(ex, ap)}) - 8;
    const groups = [['', P.PROGRAMS.filter(p => !p.owner && !p.src && !p.kb)], ...[...new Set(P.PROGRAMS.filter(p => p.owner).map(p => p.owner))].map(o => [o + '’s programs', P.PROGRAMS.filter(p => p.owner === o)]),
      ['Kettlebells', P.PROGRAMS.filter(p => p.kb && !p.owner)], ...[...new Set(P.PROGRAMS.filter(p => p.src).map(p => p.src))].map(o => ['From ' + o, P.PROGRAMS.filter(p => p.src === o)])];
    openSheet('➕ Second program', `<p class="muted" style="margin-top:0">${esc(main.e + ' ' + main.name)} stays your main program. Add a second one to go with it. It keeps its own weeks.</p>
      <label class="l" for="adId">Second program</label><select class="f" id="adId">${groups.map(([g, ps]) => { const opts = ps.filter(p => p.id !== S.program).map(p => `<option value="${p.id}" ${p.id === c.id ? 'selected' : ''}>${esc(p.e + ' ' + p.name)} · ${p.weeks} wk</option>`).join(''); return opts ? (g ? `<optgroup label="${esc(g)}">${opts}</optgroup>` : opts) : ''; }).join('')}</select>
      <h3 style="margin:16px 0 6px">How should it fit in?</h3>
      <div class="stack" style="gap:8px">
        <button class="chip" type="button" data-admode="after" aria-pressed="${c.mode === 'after'}" style="display:block;width:100%;text-align:left;padding:12px 14px;border-radius:14px"><b>At the end of each workout</b><br><span class="note">A short version: 3 exercises, up to 3 sets, about ${Math.max(8, shortMins)} min extra. No extra days.</span></button>
        <button class="chip" type="button" data-admode="days" aria-pressed="${c.mode === 'days'}" style="display:block;width:100%;text-align:left;padding:12px 14px;border-radius:14px"><b>On its own days</b><br><span class="note">The full workouts, about ${estMins(ex)} min each, on the days you pick.</span></button></div>
      ${c.mode === 'days' ? slots.map(k => `<p style="font-weight:800;margin:14px 0 6px">${esc(ap.days[k].title)}</p><div class="chips">${P.DAY_NAMES.map((dn, i) => `<button class="chip" type="button" data-adday="${k}|${i}" aria-pressed="${c.days[k] === i}">${dn}${mainDays.includes(i) ? ' •' : ''}</button>`).join('')}</div>`).join('') + `<p class="note" style="margin:8px 0 0">• = a ${esc(main.name)} day. Doubling up is fine, just a longer session.</p>` : ''}
      <h3 style="margin:16px 0 6px">Start</h3>
      <div class="chips">${cur && cur.id === c.id ? `<button class="chip" type="button" data-adwhen="keep" aria-pressed="${c.when === 'keep'}">Keep my week (${Math.max(1, P.addonWeek(S, TODAY()))})</button>` : ''}<button class="chip" type="button" data-adwhen="this" aria-pressed="${c.when === 'this'}">This week</button><button class="chip" type="button" data-adwhen="next" aria-pressed="${c.when === 'next'}">Next Monday</button></div>
      <button class="btn wide" type="button" id="adGo" style="margin-top:16px;padding:15px">${cur ? 'Save' : 'Add'} ${esc(ap.name)} ▶</button>
      ${cur ? '<button class="btn line wide" type="button" id="adStop" style="margin-top:8px">✕ Stop the second program</button>' : ''}`, b => {
      b.querySelector('#adId').onchange = e => { c.id = e.target.value; c.days = {}; if(c.when === 'keep') c.when = 'this'; draw(); };
      b.querySelectorAll('[data-admode]').forEach(x => x.onclick = () => { c.mode = x.dataset.admode; draw(); });
      b.querySelectorAll('[data-adday]').forEach(x => x.onclick = () => { const [k, i] = x.dataset.adday.split('|'); c.days[k] = +i; draw(); });
      b.querySelectorAll('[data-adwhen]').forEach(x => x.onclick = () => { c.when = x.dataset.adwhen; draw(); });
      b.querySelector('#adGo').onclick = async () => {
        const start = c.when === 'keep' ? cur.start : c.when === 'next' ? P.addDays(thisWeek(), 7) : thisWeek();
        const addon = {id:c.id, start, mode:c.mode, days: c.mode === 'days' ? Object.fromEntries(slots.map(k => [k, c.days[k]])) : {}};
        Object.assign(S, {addon}); await metaSave({addon}); closeSheet(); toast(`${ap.name} added ${c.mode === 'days' ? 'on its own days' : 'to the end of each workout'} ✓`); render(); };
      const st = b.querySelector('#adStop'); if(st) st.onclick = async () => { if(!st.dataset.sure){ st.dataset.sure = 1; st.textContent = 'Tap again to stop'; return; }
        S.addon = null; await metaSave({addon:null}); closeSheet(); toast('Second program stopped. Your workouts are all still saved.'); render(); };
    });
  };
  draw();
}
function programSheet(id){
  const p = P.program(id), mon = thisWeek(), nextMon = P.addDays(mon, 7), sch = {...P.DEFAULT_SCHEDULE, ...(S.schedule||{})};
  const dayHTML = (slot, days) => { const d = (days || p.days)[slot]; if(!d) return ''; return `<div class="card" style="margin-top:10px"><p class="kicker muted">${P.DAY_NAMES[sch[slot]]}${d.optional ? ' · optional' : ''}</p><p style="font-weight:800;font-size:17px;margin:2px 0 6px">${esc(d.title)}</p>${d.gear ? `<p class="note" style="margin:-2px 0 6px">🧺 ${esc(d.gear)}</p>` : ''}${muscleBlock(sessionIds(d), 120)}${d.ex.map(b => (b.head ? `<p class="kicker" style="margin:10px 0 0">${esc(b.head)}</p>` : '') + (b.ss||[b]).map(P.resolveItem).map((x,k) => `<div class="item" style="padding:7px 0"><span class="ic" style="width:30px;height:30px;font-size:13px;background:var(--line)">${b.emom ? k+1 : b.ss&&b.ss.length>1?(k?'↳':'SS'):'•'}</span><span><b style="font-size:14.5px">${esc(x.label||P.EX[x.id].n)}</b><span class="s">${b.emom ? 'Minute ' + (k+1) + ' · ' + esc(P.repsLabel(x.id, x.reps)) : b.total ? esc(x.reps) : x.sets + ' sets · ' + esc(P.repsLabel(x.id, x.reps))} · ${esc(P.gear(x.id))}</span></span><a class="link" style="font-size:13px" href="${P.yt(P.EX[x.id].q)}" target="_blank" rel="noopener">Watch</a></div>`).join('')).join('')}</div>`; };
  // A lighter list for the other weeks (no body maps)
  const weekList = (slot, days) => { const d = days[slot]; if(!d) return ''; return `<p style="font-weight:800;margin:12px 0 2px">${P.DAY_NAMES[sch[slot]]}${d.optional ? ' (optional)' : ''} · ${esc(d.title)}</p>${d.note ? `<p class="note" style="margin:0 0 4px">${esc(d.note)}</p>` : ''}${d.ex.map(b => (b.head ? `<p class="kicker" style="margin:8px 0 0">${esc(b.head)}</p>` : '') + (b.ss||[b]).map(P.resolveItem).map((x,k) => `<p class="note" style="margin:2px 0;color:var(--ink)">${b.emom ? 'Min ' + (k+1) + ' ' : b.ss && b.ss.length > 1 ? (k ? '↳ ' : 'SS ') : '• '}${esc(x.label||P.EX[x.id].n)} <span class="muted">· ${b.emom ? esc(P.repsLabel(x.id, x.reps)) : b.total ? esc(x.reps) : x.sets + ' × ' + esc(P.repsLabel(x.id, x.reps))}</span></p>`).join('')).join('')}`; };
  const isCur = S.program===id;
  openSheet(`${p.e} ${p.name}`, `<p class="muted" style="margin-top:0">${esc(p.blurb)}</p><div class="row"><span class="chip" style="background:var(--card)">${p.weeks} week${p.weeks>1?'s':''}</span><span class="chip" style="background:var(--card)">${esc(p.level)}</span><span class="chip" style="background:var(--card)">${p.fourDays ? '4 sessions a week' : p.days.D ? '3 sessions + 1 optional' : '3 sessions a week'}</span>${p.badge ? `<span class="chip" style="background:var(--card)">✨ ${esc(p.badge)}</span>` : ''}</div>
    ${p.src && p.weeksData ? `<h3 style="margin:16px 0 0">Weeks 1–2</h3>${['A','B','C','D'].map(k => dayHTML(k, p.weeksData[1].days)).join('')}<h3 style="margin:18px 0 0">Weeks 3–4 · new series</h3>${['A','B','C','D'].map(k => dayHTML(k, p.weeksData[3].days)).join('')}${p.optionalNote ? `<p class="note" style="margin-top:10px">💛 ${esc(p.optionalNote)}</p>` : ''}`
      : ['A','B','C','D'].map(k => dayHTML(k)).join('')}
    ${p.weeksData ? `<div class="card" style="margin-top:12px"><b>How the ${Object.keys(p.weeksData).length} weeks work</b>${Object.keys(p.weeksData).map(Number).map(w=>`<p class="note" style="margin:6px 0 0;color:var(--ink)"><b>Week ${w}: ${esc((p.weeksData[String(w)]||{}).phase||'')}.</b> ${esc((p.progression||{})['week_'+w]||'')}</p>`).join('')}${(p.progression||{}).after_cycle?`<p class="note" style="margin:6px 0 0">After week 4: ${esc(p.progression.after_cycle)}</p>`:''}</div>
      ${p.src ? '' : `<p class="note" style="margin-top:8px">Shown above: week 1. Every week brings different sessions: tap a week to see it.</p>${Object.keys(p.weeksData).map(Number).filter(w => w > 1).map(w => `<details class="card" style="margin-top:8px"><summary style="font-weight:800;cursor:pointer">Week ${w} · ${esc(p.weeksData[w].phase || '')}</summary>${['A','B','C','D'].map(k => weekList(k, p.weeksData[w].days)).join('')}</details>`).join('')}`}
      ${p.nutrition && p.nutrition.protein ? `<details class="card" style="margin-top:10px"><summary style="font-weight:800;cursor:pointer">Recovery notes from the program</summary>${Object.entries(p.nutrition).map(([k,v])=>`<p class="note" style="margin:6px 0 0;color:var(--ink)"><b>${esc(k.replace('_',' '))}:</b> ${esc(v)}</p>`).join('')}</details>` : ''}`
      : `<p class="note" style="margin-top:12px">Sets build gently from week to week through your weights: the app suggests when to go up.</p>`}
    ${S.program && !isCur ? `<div class="card" style="margin-top:12px"><b>➕ Do it alongside ${esc(P.program(S.program).name)}?</b><p class="note" style="margin:4px 0 8px">Keep your current program and add this one as a second program: a short version at the end of each workout, or on its own days.</p><button class="btn soft" type="button" data-addonpick="${id}">${S.addon && S.addon.id === id ? '✎ Change how it fits in' : '➕ Add as my second program'}</button></div>` : ''}
    ${isCur ? `<p class="chip" style="margin-top:10px">This is your current program · week ${Math.max(1, P.programWeek(S, TODAY()))} of ${p.weeks}</p>
      <details class="card" style="margin-top:10px" id="restartBox"><summary style="font-weight:800;cursor:pointer;padding:8px 0">↺ Restart this plan</summary>
      <p class="note" style="margin:4px 0 0">Starts ${esc(p.name)} again from the week you pick. Everything you’ve already done stays in your history and charts.</p>` : ''}${`${p.weeks > 1 ? `<h3 style="margin:16px 0 6px">Start at week</h3><div class="chips" role="group" aria-label="Start week">${Array.from({length: p.weeks}, (_, i) => i + 1).map(w => `<button class="chip" type="button" data-sweek="${w}" aria-pressed="${w===1}">Week ${w}</button>`).join('')}</div>` : ''}
      <h3 style="margin:16px 0 6px">Start with</h3>
      <div class="chips" role="group" aria-label="First workout">${['A','B','C'].filter(k=>p.days[k]).map((k,i)=>`<button class="chip" type="button" data-sfirst="${k}" aria-pressed="${i===0}">Day ${i+1} · ${esc(p.days[k].title)}</button>`).join('')}</div>
      <h3 style="margin:16px 0 6px">Start on</h3>
      <div class="chips" role="group" aria-label="Start day">${[[TODAY(),'Today'],[P.addDays(TODAY(),1),'Tomorrow'],[nextMon,'Next Monday']].map(([d,l],i)=>`<button class="chip" type="button" data-sday="${d}" aria-pressed="${i===0}">${l} · ${P.DAY_NAMES[P.dow(d)]} ${P.parse(d).getDate()}</button>`).join('')}</div>
      <label class="l" for="sdate">Or pick a date</label><input class="f" id="sdate" type="date" value="${TODAY()}" min="${TODAY()}">
      <div id="splan" class="card" style="margin-top:12px"></div>
      <button class="btn wide" type="button" id="pGo" style="margin-top:12px;padding:15px">${isCur ? '↺ Restart' : 'Start'} ${esc(p.name)} ▶</button>`}${isCur ? '</details>' : ''}`,
    body => {
      const dateIn = body.querySelector('#sdate'); if(!dateIn) return;
      const keys = ['A','B','C'].filter(k => p.days[k]), sch = {A:0, B:2, C:4, ...(S.schedule || {})};
      let first = keys[0], keep = null, startWeek = 1;   // keep: which workouts stay this first week (null = all)
      // Week 1 order: the chosen workout, the ones after it, then the earlier ones if there's room
      const order = () => { const i = keys.indexOf(first); return [...keys.slice(i), ...keys.slice(0, i)]; };
      const fitPlan = d => {
        const wk = P.monday(d), days = [0,1,2,3,4,5,6].map(i => P.addDays(wk, i)), left = days.filter(x => x >= d);
        const want = order().filter(k => !keep || keep.includes(k));
        const gap = want.length > 1 && left.length >= want.length * 2 - 1 ? 2 : 1;   // a rest day in between when there's room
        const placed = want.map((k, i) => ({k, day: left[i * gap]})).filter(x => x.day);
        const moves = {};
        keys.forEach(k => { const def = days[sch[k]], pl = placed.find(x => x.k === k);
          if(!pl) moves['str-'+k+'@'+def] = 'skip';               // dropped (or no room) this week
          else if(pl.day !== def) moves['str-'+k+'@'+def] = pl.day; });
        return {wk, left, want, placed, moves, short: order().length > left.length};
      };
      const show = () => { const d = dateIn.value || TODAY(), f = fitPlan(d), all = order();
        if(f.short && (!keep || keep.length > f.left.length)) keep = all.slice(0, f.left.length);
        const ff = fitPlan(d), tooMany = keep && keep.length > ff.left.length;
        body.querySelector('#splan').innerHTML = `<b>Week ${startWeek}${startWeek > 1 ? ` <span class="note" style="font-weight:400">(weeks 1–${startWeek-1} skipped)</span>` : ''}</b>
          ${f.short ? `<p class="note" style="color:var(--ink);margin:6px 0">There ${f.left.length===1?'is':'are'} only <b>${f.left.length} day${f.left.length===1?'':'s'}</b> left this week for ${all.length} workouts. Which would you like to keep? (Untick the one to drop.)</p>
            <div class="chips">${all.map(k => `<button class="chip" type="button" data-keep="${k}" aria-pressed="${keep.includes(k)}">${keep.includes(k)?'✓':'✕'} ${esc(p.days[k].title)}</button>`).join('')}</div>` : ''}
          <div style="margin-top:8px">${ff.placed.map(x => `<div class="prrow"><span><b>${esc(p.days[x.k].title)}</b><span class="s">Day ${keys.indexOf(x.k)+1}</span></span><b>${P.DAY_NAMES[P.dow(x.day)]} ${P.parse(x.day).getDate()}</b></div>`).join('')}
          ${keys.filter(k => !ff.placed.some(x => x.k===k)).map(k => `<div class="prrow" style="opacity:.6"><span><b>${esc(p.days[k].title)}</b><span class="s">dropped this week</span></span><span class="note">–</span></div>`).join('')}</div>
          ${tooMany ? '<p class="note" style="color:var(--coral,#D9534F)">Untick one more to fit the days left.</p>' : '<p class="note" style="margin:8px 0 0">From next Monday, your usual days take over. You can drag workouts in the 🗓️ Week view any time.</p>'}`;
        body.querySelector('#pGo').disabled = !!tooMany;
        body.querySelectorAll('[data-keep]').forEach(c => c.onclick = () => { const k = c.dataset.keep; keep = keep.includes(k) ? keep.filter(x=>x!==k) : [...keep, k]; show(); }); };
      body.querySelectorAll('[data-sweek]').forEach(c => c.onclick = () => { startWeek = +c.dataset.sweek; body.querySelectorAll('[data-sweek]').forEach(x => x.setAttribute('aria-pressed', String(x===c))); show(); });
      body.querySelectorAll('[data-sfirst]').forEach(c => c.onclick = () => { first = c.dataset.sfirst; keep = null; body.querySelectorAll('[data-sfirst]').forEach(x => x.setAttribute('aria-pressed', String(x===c))); show(); });
      body.querySelectorAll('[data-sday]').forEach(c => c.onclick = () => { dateIn.value = c.dataset.sday; keep = null; body.querySelectorAll('[data-sday]').forEach(x => x.setAttribute('aria-pressed', String(x===c))); show(); });
      dateIn.onchange = () => { keep = null; body.querySelectorAll('[data-sday]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.sday===dateIn.value))); show(); };
      show();
      body.querySelector('#pGo').onclick = async () => {
        const d = dateIn.value && dateIn.value >= TODAY() ? dateIn.value : TODAY(), f = fitPlan(d), start = P.addDays(f.wk, -7 * (startWeek - 1));
        const hist = (S.history||[]).slice(); if(S.program) hist.push({id:S.program, start:S.programStart, end:P.addDays(d,-1)});
        const moves = {...(S.moves||{})}; delete moves[f.wk]; if(Object.keys(f.moves).length) moves[f.wk] = f.moves;
        await metaSave({program:id, programStart:start, history:hist, moves}); closeSheet();
        toast(`${p.name} ${isCur ? 'restarts' : 'starts'} ${d===TODAY() ? 'today' : P.DAY_NAMES[P.dow(d)]} with ${p.days[first].title}${startWeek > 1 ? ' (week ' + startWeek + ')' : ''}! 🎉`); go('today'); };
    });
}

/* =====================================================================
   RUN
   ===================================================================== */
function renderRun(){
  const rp = P.runPlan(S), prog = P.runProgram(S), goal = rp[rp.length-1];
  let html = `<h1>${esc(prog.name)} ${prog.e}</h1><p class="sub">One key run a week, building gently, plus an optional easy run. Your knee check decides whether the next run grows.</p>`;
  if(!S.runStart){ html += `<div class="tint c-lime"><p class="big">Start a running plan</p><p class="muted">Pick a plan below and choose when it starts.</p></div>`; }
  else {
    const rw = P.runWeek(S, TODAY()), runs = logs.filter(l => l.kind==='run'), cw = Math.min(rw, rp.length);
    const best = Math.max(0, ...runs.map(r=>+r.km||0), ...((IMP&&IMP.runs)||[]).map(r=>+r.km||0));
    const doneN = rp.filter((_,i) => runDoneWeek(i+1)).length;
    html += `<div class="tint c-lime"><p class="kicker">Week ${cw} of ${rp.length}${rw > rp.length ? ' · plan finished 🎉' : ''}</p><p class="big">Next: ${nextRunKm().km} km</p><div class="prog" style="margin:8px 0"><i style="width:${Math.round(doneN/rp.length*100)}%"></i></div><p class="muted" style="margin:0 0 10px">${doneN} of ${rp.length} weekly runs done · longest run ${best||0} km${best >= goal ? ' · goal reached! 🎉' : ` · goal ${goal} km`}</p><div class="row"><button class="btn" type="button" data-run="run">▶ Start run</button><button class="btn soft" type="button" data-logrun="run">Log a run</button><button class="btn soft" type="button" data-runwhere="1">📍 Change week</button></div>${runExtrasHTML()}</div>`;
    html += `<h2>The plan <small>tap a week to do it, log it or jump to it</small></h2><div class="card">${rp.map((km,i) => { const done = runDoneWeek(i+1), cur = i+1===cw;
      return `<button type="button" class="item" data-rweek="${i+1}" style="width:100%;text-align:left;background:${cur?'var(--soft, rgba(0,0,0,.04))':'none'};border:0;border-top:1px solid var(--line);font:inherit;color:inherit;cursor:pointer"><span class="ic ${done?'c-lime':''}" style="${done?'':'background:var(--line)'}">${done?'✓':i+1}</span><span><b>Week ${i+1}: ${km} km${i===rp.length-1?' 🎉':''}${cur?' · this week':''}</b><span class="s">${done ? esc(P.eventTitle(done)) + ' · ' + esc(done.date) : esc(P.runNotes(S)[i]||'Easy, chatty pace')}</span></span><span class="note" aria-hidden="true">›</span></button>`; }).join('')}</div>`;
  }
  html += `<h2>Running plans</h2><div class="stack">${P.RUN_PROGRAMS.map(r => { const on = S.runStart && P.runProgram(S).id === r.id;
    return `<div class="card"><div class="item" style="padding:0;border:0"><span class="ic c-lime">${r.e}</span><span><b>${esc(r.name)}</b><span class="s">${esc(r.blurb)} · ${r.km.length} weeks</span></span>${on ? '<span class="chip">Running</span>' : `<button class="btn soft" type="button" data-runprog="${r.id}">${S.runStart ? 'Switch' : 'Start'}</button>`}</div></div>`; }).join('')}</div>
    ${S.runStart ? `<div class="row" style="margin-top:10px"><button class="btn soft" type="button" data-runprog="${P.runProgram(S).id}">↻ Restart this plan</button><button class="btn soft" type="button" data-runstop="1">Stop the running plan</button></div>` : ''}`;
  const recent = logs.filter(l=>l.kind==='run').sort((a,b)=>a.date<b.date?1:-1).slice(0,8);
  html += `<h2>Recent runs</h2>${recent.length ? `<div class="card">${recent.map(r=>`<div class="item"><span class="ic c-lime">🏃‍♀️</span><span><b>${esc(P.eventTitle(r))}</b><span class="s">${esc(r.date)}${r.start ? ' · ' + esc(r.start) : ''}${r.runWeek ? ' · week ' + r.runWeek + ' run' : ''} · knee ${r.knee==='good'?'😊':r.knee==='niggly'?'😐':r.knee==='sore'?'😣':'–'}${runInsight(r, true) ? '<br>' + esc(runInsight(r, true)) : ''}</span></span><button class="btn soft" type="button" data-undo="${r.id}">Remove</button></div>`).join('')}</div>` : '<p class="empty">No runs logged yet.</p>'}`;
  if(!S.runStart) html += `<h2>Before and after any run</h2>${runExtrasHTML()}`;
  $('#v-run').innerHTML = html;
}
/* Which run counts for plan week n: one saved against that week (and this plan),
   or, for runs logged before weeks were saved, the key run in that calendar week. */
function runDoneWeek(n){
  if(!S.runStart) return null;
  const pid = P.runProgram(S).id, runs = logs.filter(l => l.kind==='run');
  const tagged = runs.find(r => r.runWeek === n && (r.runProg || '10k') === pid && r.date >= P.monday(S.runStart));
  if(tagged) return tagged;
  const wkMon = P.addDays(P.monday(S.runStart), (n-1)*7);
  return runs.find(r => !r.runWeek && r.planKey==='run' && P.monday(r.date)===wkMon) || null;
}
// Jump to a week: moves the plan start so that week is this week (past ticks stay with their weeks)
function setRunWeek(n){
  const cur = P.runWeek(S, TODAY()), upd = {runStart: P.addDays(S.runStart, (cur - n) * 7)};
  Object.assign(S, upd); metaSave(upd); render(); toast(`You’re on week ${n} now 🏃‍♀️`);
}
function runWeekSheet(n){
  const rp = P.runPlan(S), done = runDoneWeek(n), cur = Math.min(P.runWeek(S, TODAY()), rp.length);
  openSheet(`Week ${n}: ${rp[n-1]} km`, `<p class="muted" style="margin-top:0">${esc(P.runNotes(S)[n-1] || 'Easy, chatty pace. Walk breaks are welcome.')}</p>
    ${done ? `<p class="note">✓ Done: ${esc(P.eventTitle(done))} on ${esc(done.date)}</p>` : ''}
    <div class="stack"><button class="btn" type="button" data-rwgo="${n}">▶ Do this run now</button>
    <button class="btn soft" type="button" data-rwlog="${n}">✓ Log it as done</button>
    ${n !== cur ? `<button class="btn soft" type="button" data-rwset="${n}">📍 Make week ${n} my current week</button>` : '<p class="note">This is your current week.</p>'}
    ${done ? `<button class="btn soft" type="button" data-undo="${done.id}">Untick this week (remove that run)</button>` : ''}</div>`);
}
function runWhereSheet(){
  const rp = P.runPlan(S), cur = Math.min(P.runWeek(S, TODAY()), rp.length);
  openSheet('Which week are you up to?', `<p class="muted" style="margin-top:0">Pick the week you want this week to be. Runs you’ve already done stay ticked on their own weeks.</p>
    <div class="chips">${rp.map((km,i) => `<button class="chip" type="button" data-rwset="${i+1}" aria-pressed="${i+1===cur}">Week ${i+1} · ${km} km${runDoneWeek(i+1)?' ✓':''}</button>`).join('')}</div>`);
}
// Start (or switch to) a running plan on a chosen week, from the week you pick
function runStartSheet(id){
  const r = P.RUN_PROGRAMS.find(x => x.id === id), thisMon = thisWeek(), nextMon = P.addDays(thisMon, 7);
  openSheet(`${r.e} ${r.name}`, `<p class="muted" style="margin-top:0">${esc(r.blurb)}</p>
    <label class="l" id="rsw">When does it start?</label><div class="chips" role="group" aria-labelledby="rsw"><button class="chip" type="button" data-rsday="${thisMon}" aria-pressed="true">This week</button><button class="chip" type="button" data-rsday="${nextMon}" aria-pressed="false">Next week (${P.parse(nextMon).getDate()} ${F.MONTHS[P.parse(nextMon).getMonth()].slice(0,3)})</button></div>
    <label class="l" for="rsd">Or pick a date</label><input class="f" id="rsd" type="date" min="${TODAY()}" value="">
    <label class="l" for="rsk">Start at</label><select class="f" id="rsk">${r.km.map((km,i) => `<option value="${i+1}">Week ${i+1}: ${km} km</option>`).join('')}</select>
    <p class="note">Weeks run Monday to Sunday, and your key run is on your usual run day (change it in ⚙️ Settings).</p>
    <button class="btn wide" id="rsGo" type="button" style="margin-top:12px">Start ${esc(r.name)}</button>`, body => {
    let day = thisMon;
    body.querySelectorAll('[data-rsday]').forEach(c => c.onclick = () => { day = c.dataset.rsday; body.querySelector('#rsd').value = ''; body.querySelectorAll('[data-rsday]').forEach(x => x.setAttribute('aria-pressed', String(x===c))); });
    body.querySelector('#rsd').onchange = e => { if(e.target.value){ day = P.monday(e.target.value); body.querySelectorAll('[data-rsday]').forEach(x => x.setAttribute('aria-pressed', 'false')); } };
    body.querySelector('#rsGo').onclick = async () => { const wk = +body.querySelector('#rsk').value || 1;
      const hist = (S.runHistory||[]).slice(); if(S.runStart) hist.push({id:P.runProgram(S).id, start:S.runStart, end:P.addDays(TODAY(), -1)});
      await metaSave({runProg:id, runStart:P.addDays(day, -7 * (wk - 1)), runHistory:hist}); closeSheet();
      toast(`${r.name} starts ${day === thisMon ? 'this week' : 'the week of ' + P.parse(day).getDate() + ' ' + F.MONTHS[P.parse(day).getMonth()].slice(0,3)}! 🏃‍♀️`); };
  });
}

/* =====================================================================
   STRETCH
   ===================================================================== */
function renderStretch(){
  const r = P.ROUTINES, card = (k, c, extra) => `<div class="tint c-${c}" style="margin-top:12px"><p class="kicker">${extra}</p><p class="big">${r[k].e} ${esc(r[k].name)}</p><p class="muted" style="margin:0 0 10px">${r[k].list.map(([id])=>P.STRETCH[id].n).slice(0,5).join(' · ')}…</p><button class="btn" type="button" data-stretch="${k}" data-key="${k==='night'?'night':k==='deep'?'deep':''}">▶ Start · ${r[k].mins} min</button></div>`;
  $('#v-stretch').innerHTML = `<h1>Stretch 🌿</h1><p class="sub">Every night before bed, plus a deep stretch twice a week.</p>
    ${card('night','lilac', isDone(TODAY(),'night') ? 'Tonight · done ✓' : 'Tonight')}${card('deep','sky', `${deepThisWeek()} of 2 this week`)}${card('prerun','lime','Before a run')}${card('post','mint','After a run')}${card('roll','peach','Before your deep stretch, or any time')}`
    + `<h2>Quick flexibility stretches</h2><p class="muted" style="margin:-4px 0 10px">Short and targeted, for wherever you feel tight. They count towards flexibility challenges.</p><div class="grid2">${Object.entries(P.QUICK_STRETCH).map(([k,q]) => `<button class="tile c-${{hips:'pink',hams:'lime',back:'lilac',upper:'sky',splits:'peach'}[k]}" type="button" data-stretch="${k}"><span class="e">${q.e}</span><b>${esc(q.name)}</b><span>${q.mins} min</span></button>`).join('')}</div>`
    + `<h2>Hip & knee strength <small>my notes</small></h2><p class="muted" style="margin:-4px 0 10px">For happy knees on runs. The full routine, or a 3-minute mini when you’re short on time.</p><div class="grid2">${MOBILITY.map(m => `<button class="tile c-${m.id==='hk_full'?'lime':'mint'}" type="button" data-mobsee="${m.id}"><span class="badge">${esc(m.badge)}</span><span class="e">${m.e}</span><b>${esc(m.name)}</b><span>${m.mins} min</span></button>`).join('')}</div>`
    + `<p class="note" style="margin-top:14px">Prefer a video? <a href="https://www.youtube.com/@madymorrison/videos" target="_blank" rel="noopener">Mady Morrison’s stretches ↗</a></p>`
    + `${''}
    <h2>All stretches</h2><div class="card">${Object.entries(P.STRETCH).map(([id,s])=>`<div class="item" style="padding:8px 0"><span class="ic" style="width:32px;height:32px;font-size:14px;background:var(--line)">🌿</span><span><b style="font-size:14.5px">${esc(s.n)}</b>${s.side?'<span class="s">each side</span>':''}</span><a class="link" style="font-size:13px" href="${P.yt(s.q)}" target="_blank" rel="noopener">Watch how</a></div>`).join('')}</div>`;
}

/* =====================================================================
   CYCLE (private)
   ===================================================================== */
const SYMPTOMS = ['Cramps','Backache','Headache','Bloating','Tired','Low mood','Great energy'];
function renderCycle(){
  const st = P.cycleStats(periods), date = TODAY(), day = P.cycleDay(st, date), ph = P.phase(st, day), open = periods.find(p => !p.ended && date >= p.start);
  const petal = (k) => `<svg width="18" height="18" viewBox="-10 -10 20 20" aria-hidden="true" style="transform:rotate(${k%2?45:0}deg)"><ellipse rx="3" ry="9" fill="${k%2?'var(--u-rose)':'var(--u-green)'}"/><ellipse rx="9" ry="3" fill="${k%2?'var(--u-rose)':'var(--u-green)'}"/><circle r="2.2" fill="var(--bg)"/></svg>`;
  let html = `<div class="petals">${Array.from({length:12},(_,k)=>petal(k)).join('')}</div><div class="cyc"><span class="mark" aria-hidden="true">cy<br>cle</span><p style="margin:0;font-weight:600">${esc((user.displayName||'').split(' ')[0] || 'Hi')}, today is</p>
    <p style="font-size:clamp(24px,7vw,30px);font-weight:500;margin:4px 0 6px;max-width:72%;line-height:1.15">${day ? `Day ${day} · <b>${esc(ph.n)}</b>` : 'No cycle logged yet'}</p><p style="margin:0 0 14px;max-width:80%">${ph ? esc(ph.note) : ''}</p>
    <div class="row">${open ? `<button class="cbtn" id="pEnd" type="button">Period ended</button>` : `<button class="cbtn" id="pStart" type="button">🩸 Period started</button>`}<button class="chip" id="symBtn" type="button" style="border:0;background:rgba(255,255,255,.6);color:var(--u-green)">📝 Log how I feel</button></div>
    <div class="row" style="margin-top:14px">${st.next ? `<span class="chip" style="background:rgba(255,255,255,.6)">Next period about ${P.parse(st.next).getDate()} ${F.MONTHS[P.parse(st.next).getMonth()].slice(0,3)}</span>` : ''}<span class="chip" style="background:rgba(255,255,255,.6)">Average cycle ${st.avg} days</span><span class="chip" style="background:rgba(255,255,255,.6)">Period ${st.plen} days</span></div></div>`;
  // calendar
  const now = P.parse(date), y = now.getFullYear(), m = now.getMonth(), first = new Date(y, m, 1), startOff = (first.getDay()+6)%7, dim = new Date(y, m+1, 0).getDate();
  const predicted = st.next ? Array.from({length:st.plen},(_,k)=>P.addDays(st.next,k)) : [];
  const ovu = st.next ? P.addDays(st.next, -14) : null, fert = ovu ? Array.from({length:7},(_,k)=>P.addDays(ovu,k-5)) : [];
  let cells = ['M','T','W','T','F','S','S'].map(d=>`<span class="h">${d}</span>`).join('') + '<span></span>'.repeat(startOff);
  for(let d=1; d<=dim; d++){ const ds = P.iso(new Date(y,m,d)); const cls = isPeriodDay(ds) ? 'p' : predicted.includes(ds) ? 'pr' : fert.includes(ds) ? 'fw' : ''; cells += `<span class="c ${cls} ${ds===date?'t':''}">${d}</span>`; }
  html += `<div class="card" style="margin-top:12px"><div class="row" style="justify-content:space-between"><b>${F.MONTHS[m]}</b><span class="note">estimates, not medical advice</span></div><div class="cal" style="margin-top:10px">${cells}</div><p class="note" style="margin:10px 0 0"><span style="color:var(--u-rose)">●</span> period · ○ predicted · <span style="color:var(--u-green)">●</span> fertile window (estimate, not for contraception)</p></div>`;
  // today's symptoms
  const todayS = (symptoms[date] && symptoms[date].list) || [];
  if(todayS.length) html += `<p class="note" style="margin-top:10px">Today: ${todayS.map(esc).join(', ')}</p>`;
  // recent cycles
  const ps = periods.slice().sort((a,b)=>a.start<b.start?1:-1).slice(0,6);
  html += `<h2>Recent cycles</h2><div class="card">${ps.map((p,i) => { const nxt = ps[i-1], len = nxt ? Math.round((P.parse(nxt.start)-P.parse(p.start))/864e5) : null; return `<button type="button" class="item" data-editcycle="${esc(p.id)}" style="grid-template-columns:90px 1fr auto;padding:9px 0;width:100%;border:0;border-bottom:1px solid var(--line);background:none;text-align:left;color:inherit" aria-label="Edit the period that started ${esc(p.start)}"><span class="note" style="font-weight:700;color:var(--ink)">${P.parse(p.start).getDate()} ${F.MONTHS[P.parse(p.start).getMonth()].slice(0,3)}</span><span style="height:10px;border-radius:999px;background:linear-gradient(90deg,var(--u-rose) 0 ${Math.round((p.days||5)/31*100)}%,var(--u-cream) 0)"></span><span class="note">${p.days||5} days${p.assumed?' (assumed)':''} · ${len ? len+'-day cycle' : 'current'} ›</span></button>`; }).join('') || '<p class="empty">No cycles yet.</p>'}</div>`;
  html += `<p class="note" style="margin-top:6px">Tap a cycle to change its dates or length.</p><div class="card" style="margin-top:12px;background:var(--u-cream)"><b>Your patterns</b><p class="note" style="margin:6px 0 0;color:var(--ink)">From your Flo history: cramps and backache in the first couple of days, and tiredness and headaches in the last few days before a period. The app keeps those days a bit gentler when you ask it to.</p></div>
    <p class="note" style="margin-top:12px">🔒 Only you can see this. Predictions are estimates from your past cycles, not medical advice.</p>`;
  if(!periods.length) html += `<div class="card" style="margin-top:12px"><b>Bring in your Flo history?</b><p class="note" style="margin:6px 0 10px;color:var(--ink)">Adds the 6 cycles from your Flo report (June to November 2026), so predictions work straight away.</p><button class="cbtn" id="floGo" type="button">Add my Flo history</button></div>`;
  $('#v-cycle').innerHTML = html;
  const fg = $('#floGo'); if(fg) fg.onclick = async () => { for(const p of P.FLO_HISTORY) await F.put('~move_cycle', {id:'p'+p.start, start:p.start, days:p.days, ended:true, from:'Flo'}); toast('Flo history added 🌸'); };
  const sB = $('#pStart'); if(sB) sB.onclick = () => openSheet('Period started', `<label class="l" for="pd">When did it start?</label><input class="f" id="pd" type="date" value="${date}" max="${date}"><button class="btn wide" id="pOk" type="button" style="margin-top:14px">Save</button>`, body => {
    body.querySelector('#pOk').onclick = async () => { const d = body.querySelector('#pd').value || date; await F.put('~move_cycle', {id:'p'+d, start:d, days:st.plen}); closeSheet(); if(P.monday(d)===thisWeek()) feelingSheet(d); else toast('Saved 🌸'); }; });
  const eB = $('#pEnd'); if(eB) eB.onclick = async () => { const days = Math.round((P.parse(date)-P.parse(open.start))/864e5)+1; await F.patch('~move_cycle', open.id, {days, ended:true, assumed:false}); toast('Saved 🌸'); };
  $('#symBtn').onclick = () => openSheet('How are you feeling today?', `<div class="chips">${SYMPTOMS.map(s=>`<button class="chip" type="button" data-sym="${esc(s)}" aria-pressed="${todayS.includes(s)}">${esc(s)}</button>`).join('')}</div><button class="btn wide" id="symOk" type="button" style="margin-top:16px">Save</button>`, body => {
    body.querySelectorAll('[data-sym]').forEach(b => b.onclick = () => b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed')!=='true')));
    body.querySelector('#symOk').onclick = async () => { const list = [...body.querySelectorAll('[data-sym][aria-pressed="true"]')].map(b=>b.dataset.sym); await F.put('~move_symptoms', {id:date, list}); closeSheet(); toast('Saved 🌸'); }; });
}
// If "Period ended" wasn't tapped, assume it finished after the usual length (from past cycles).
function autoEndPeriods(){
  const st = P.cycleStats(periods.filter(p => p.ended)), usual = st.plen || 5, today = TODAY();
  periods.filter(p => !p.ended && P.addDays(p.start, usual) <= today).forEach(p => {
    p.ended = true; p.days = usual; p.assumed = true;
    F.patch('~move_cycle', p.id, {ended:true, days:usual, assumed:true}).catch(()=>{});
  });
}
function editCycleSheet(id){
  const p = periods.find(x => x.id===id); if(!p) return;
  openSheet('Edit this period', `<label class="l" for="ec-s">Started on</label><input class="f" id="ec-s" type="date" value="${p.start}" max="${TODAY()}">
    <label class="l" for="ec-d">How many days did it last?</label><input class="f" id="ec-d" inputmode="numeric" value="${p.days||5}">
    ${p.assumed ? '<p class="note" style="margin-top:8px">This length was assumed from your usual cycle, because “Period ended” wasn’t tapped.</p>' : ''}
    <div class="stack" style="margin-top:16px"><button class="btn wide" id="ec-ok" type="button">Save</button><button class="btn line wide" id="ec-del" type="button">Delete this period</button></div>`, body => {
    body.querySelector('#ec-ok').onclick = async () => {
      const start = body.querySelector('#ec-s').value || p.start, days = Math.max(1, Math.min(15, +body.querySelector('#ec-d').value || 5));
      if(start !== p.start){ await F.remove('~move_cycle', p.id); await F.put('~move_cycle', {id:'p'+start, start, days, ended:true}); }
      else await F.put('~move_cycle', {id:p.id, start, days, ended:true});
      closeSheet(); toast('Saved 🌸'); };
    body.querySelector('#ec-del').onclick = async () => { if(confirm('Delete this period?')){ await F.remove('~move_cycle', p.id); closeSheet(); toast('Deleted'); } };
  });
}
function feelingSheet(from, any){
  const wk0 = P.monday(from), held = P.isHeld(S, from), cur = pweeks[wk0];
  any = any || !!(cur && cur.any);
  openSheet('How are you feeling this week?', `<p class="muted" style="margin-top:0">Your choice only changes the rest of this week, from today.</p>
    <label class="chkl" style="display:flex;gap:10px;align-items:flex-start;margin:0 0 12px;font-weight:600"><input type="checkbox" id="pwHold" ${held || !cur ? 'checked' : ''} style="width:22px;height:22px;margin-top:2px"> <span>Don’t count this week<span class="note" style="display:block;font-weight:400">Next Monday picks up where I left off, instead of moving on to the next week.</span></span></label>
    <div class="stack">${[['none','💪','Keep going','Stay on your program as normal'],['gentle','🌸','Gentler version','Same program, lighter: fewer sets and no jumping'],['pause','🛋️','Gentle movement only','Gentle movement sessions replace the rest of this week'],['rest','😴','Extra rest and recovery','No workouts or runs for the rest of this week, just stretches']].map(([k,e,t,s])=>`<button class="card" type="button" data-mode="${k}" style="border:0;text-align:left;display:flex;gap:12px;align-items:center"><span style="font-size:26px">${e}</span><span><b style="display:block;font-size:16px">${t}</b><span class="note">${s}</span></span></button>`).join('')}</div>`, body => {
    body.onclick = async e => { const b = e.target.closest('[data-mode]'); if(!b) return; const wk = P.monday(from), mode = b.dataset.mode;
      const hold = mode !== 'none' && body.querySelector('#pwHold').checked;
      setHold(wk, hold);
      await F.put('~move_periodweek', {id:wk, week:wk, mode, from, ...(any ? {any:true} : {})}); closeSheet();
      toast(mode==='none' ? 'Keep going! 💪' : mode==='gentle' ? 'Gentler week set 🌸' : mode==='rest' ? 'Rest up this week 😴' + (hold ? ' Your program waits for you.' : '') : 'Gentle week set. Rest well 🛋️'); };
  });
}

/* ---------- More options under today's workout ---------- */
function moreSheet(key){
  const date = TODAY(), x = P.planFor(S, date, {periodWeek:periodWeek()}).find(i => i.key === key); if(!x) return;
  const row = (attrs, e, t, sub) => `<button class="card" type="button" ${attrs} style="border:0;text-align:left;display:flex;gap:12px;align-items:center;width:100%;margin-top:8px;color:inherit"><span style="font-size:24px" aria-hidden="true">${e}</span><span><b style="display:block">${t}</b><span class="note">${sub}</span></span></button>`;
  const strength = x.kind === 'strength';
  openSheet(strength ? esc(x.title) : 'Today’s run', `<div class="stack" style="gap:0">
    ${row(`data-quick="${x.key}"`, '✓', 'Mark done', 'Did it already, or did it your own way')}
    ${strength && weekOthers(date).length ? row('data-weekpick="1"', '🔀', 'Do a different workout from this week', 'Swap days around') : ''}
    ${strength && !x.period ? row(`data-anyfor="${x.key}"`, '🔄', 'Not feeling it?', 'Pick any workout, finisher or challenge') : ''}
    ${strength && String(x.program||'').startsWith('hyrox') && !x.period ? row(`data-gymday="${date}"`, x.gym ? '🏡' : '🏋️', x.gym ? 'At home after all?' : 'At the gym today?', x.gym ? 'Back to the home swaps' : 'Use the real stations') : ''}
    ${row(`data-skip="${date}"`, '⏸', 'Skip today or take time off', 'Sick, sore, busy or away: record why and for how long')}
  </div>`, body => body.addEventListener('click', e => { if(e.target.closest('[data-quick],[data-weekpick],[data-anyfor],[data-gymday],[data-skip]')) closeSheet(); }, true));
}

/* ---------- Time off: skip today or a few days, with a reason. Saved in state.skips:
   {id, from, days (null = until I'm better), reason, note, at}. Nothing is deleted from your plan. ---------- */
const SKIP_REASONS = [['sick','🤒','Sick'],['injury','🤕','Sore or injured'],['tired','😴','Tired, need rest'],['busy','📅','Busy'],['family','👨‍👩‍👧','Family'],['away','✈️','Away'],['period','🌸','Period'],['other','✏️','Something else']];
const reasonOf = sk => SKIP_REASONS.find(r => r[0] === sk.reason) || SKIP_REASONS[SKIP_REASONS.length - 1];
let skipPeek = null;   // "show today's workout anyway"
const skipEnd = sk => sk.days ? P.addDays(sk.from, sk.days - 1) : null;   // null: still off
function skipOn(d){ return (S.skips || []).find(sk => d >= sk.from && (sk.days ? d <= skipEnd(sk) : d <= TODAY())); }
const dayNice = d => { const t = P.parse(d); return `${P.DAY_NAMES[P.dow(d)]} ${t.getDate()} ${F.MONTHS[t.getMonth()]}`; };
function skipSpan(sk){ if(!sk.days) return `since ${dayNice(sk.from)}, until you’re better`;
  return sk.days === 1 ? dayNice(sk.from) : `${dayNice(sk.from)} to ${dayNice(skipEnd(sk))} (${sk.days} days)`; }
const SKIP_TIPS = {sick:'Rest, sip fluids and let your body recover 💧 Ease back in once you’ve had a day or two of feeling normal.', injury:'Rest it, and get it checked if it isn’t settling. Gentle stretches only if they feel good.', tired:'Rest is part of training 😌 You’ll come back stronger.', busy:'Life happens 💛 Your workouts will be here tomorrow.', family:'Family first 💛 Your workouts will wait.', away:'Enjoy it! A walk counts if you feel like moving.', period:'Be gentle with yourself 🌸', other:'Your workouts will wait for you 💛'};
function skipCardHTML(sk, date, peek){
  const r = reasonOf(sk), n = Math.round((P.parse(date) - P.parse(sk.from)) / 864e5) + 1;
  const of = sk.days ? ` of ${sk.days}` : '';
  return `<div class="tint c-peach" style="margin-top:12px"><p class="kicker">Time off${sk.days === 1 ? ' today' : ` · day ${n}${of}`}</p><p class="big">${r[1]} ${esc(r[2])}</p>
    <p class="muted" style="margin:0 0 10px">${esc(SKIP_TIPS[sk.reason] || SKIP_TIPS.other)}${sk.note ? `<br><span style="color:var(--ink)">“${esc(sk.note)}”</span>` : ''}</p>
    <div class="row">${sk.days === 1 && sk.from === date ? `<button class="btn" type="button" data-skipback="${sk.id}">Undo, I’m training today</button>` : `<button class="btn" type="button" data-skipback="${sk.id}">${sk.reason === 'sick' || sk.reason === 'injury' ? 'I’m feeling better 🎉' : 'I’m back today'}</button>`}<button class="btn soft" type="button" data-skipedit="${sk.id}">Change</button></div>
    ${peek ? '' : `<button class="link" type="button" data-skippeek="1" style="border:0;background:none;padding:10px 0 0;font-weight:700;color:inherit;display:block">👀 Show today’s workout anyway ›</button>`}</div>`;
}
function skipSheet(from, editId){
  const old = editId ? (S.skips || []).find(x => x.id === editId) : null;
  from = old ? old.from : from || TODAY();
  const pick = {reason: old ? old.reason : '', days: old ? old.days : 1, note: old ? old.note || '' : ''};
  const lens = [[1,'Just ' + (from === TODAY() ? 'today' : 'this day')],[2,'2 days'],[3,'3 days'],[4,'4 days'],[5,'5 days'],[7,'A week'],[0,'Until I’m better']];
  const holdDefault = () => !pick.days || pick.days >= 3;
  openSheet(old ? 'Change time off' : from === TODAY() ? 'Skip today or take time off' : 'Time off from ' + dayNice(from), `
    <p class="l" style="margin-top:0">Why?</p><div class="chips" role="group" aria-label="Why">${SKIP_REASONS.map(([k,e,t]) => `<button class="chip" type="button" data-sr="${k}" aria-pressed="${pick.reason===k}">${e} ${t}</button>`).join('')}</div>
    <p class="l">How long?</p><div class="chips" role="group" aria-label="How long">${lens.map(([n,t]) => `<button class="chip" type="button" data-sd="${n}" aria-pressed="${(pick.days||0)===n}">${t}</button>`).join('')}</div>
    <p class="note" id="skSpan" style="margin:8px 0 0"></p>
    <label class="l" for="skNote">Note (optional)</label><input id="skNote" class="in" value="${esc(pick.note)}" placeholder="e.g. gastro, sore knee, kids sick" style="width:100%">
    ${old ? '' : `<label class="chkl" style="display:flex;gap:10px;align-items:flex-start;margin:14px 0 0;font-weight:600"><input type="checkbox" id="skHold" style="width:22px;height:22px;margin-top:2px"> <span>Don’t count this time off<span class="note" style="display:block;font-weight:400">Your program picks up where you left off instead of moving on.</span></span></label>`}
    <p class="note" id="skErr" style="color:#B3261E;margin:10px 0 0" role="alert"></p>
    <button class="btn wide" type="button" id="skOk" style="margin-top:12px">${old ? 'Save' : 'Save time off'}</button>
    ${old ? `<button class="btn soft wide" type="button" id="skDel" style="margin-top:8px">Remove this time off</button>` : ''}`, body => {
    const hold = body.querySelector('#skHold'); let holdTouched = false;
    const span = () => { const tmp = {from, days: pick.days || null}; body.querySelector('#skSpan').textContent = skipSpan(tmp).replace(/^./, c => c.toUpperCase()); if(hold && !holdTouched) hold.checked = holdDefault(); };
    span(); if(hold) hold.onchange = () => holdTouched = true;
    body.querySelectorAll('[data-sr]').forEach(b => b.onclick = () => { pick.reason = b.dataset.sr; body.querySelectorAll('[data-sr]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); body.querySelector('#skErr').textContent = ''; });
    body.querySelectorAll('[data-sd]').forEach(b => b.onclick = () => { pick.days = +b.dataset.sd || null; body.querySelectorAll('[data-sd]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); span(); });
    body.querySelector('#skOk').onclick = () => {
      if(!pick.reason){ body.querySelector('#skErr').textContent = 'Pick a reason first.'; return; }
      const sk = {...(old || {id:F.uid('off'), from, at:Date.now()}), reason:pick.reason, days:pick.days || null, note:body.querySelector('#skNote').value.trim()};
      const skips = [...(S.skips || []).filter(x => x.id !== sk.id), sk].sort((a,b) => a.from < b.from ? -1 : 1);
      S.skips = skips; metaSave({skips});
      if(hold && hold.checked){ const end = skipEnd(sk) || TODAY(); for(let w = P.monday(sk.from); w <= P.monday(end); w = P.addDays(w, 7)) setHold(w, true); }
      skipPeek = null; closeSheet(); render();
      toast(sk.days === 1 ? `${reasonOf(sk)[1]} Day off saved. See you tomorrow 💛` : `${reasonOf(sk)[1]} Time off saved. Rest up 💛`);
    };
    const del = body.querySelector('#skDel'); if(del) del.onclick = () => { const skips = (S.skips || []).filter(x => x.id !== old.id); S.skips = skips; metaSave({skips}); closeSheet(); render(); toast('Time off removed'); };
  });
}
// "I'm feeling better" / "I'm back": time off ends yesterday (or is removed if it started today)
function skipBack(id){
  const sk = (S.skips || []).find(x => x.id === id); if(!sk) return;
  const t = TODAY(), days = Math.round((P.parse(t) - P.parse(sk.from)) / 864e5);
  const skips = days <= 0 ? (S.skips || []).filter(x => x.id !== id) : (S.skips || []).map(x => x.id === id ? {...x, days} : x);
  S.skips = skips; metaSave({skips}); skipPeek = null; render();
  if(days >= 1 && (sk.reason === 'sick' || sk.reason === 'injury')){
    openSheet('Welcome back 💛', `<p class="muted" style="margin-top:0">You had ${days === 1 ? 'a day' : days + ' days'} off. Ease back in so you don’t knock yourself out again?</p>
      <div class="stack"><button class="btn wide" type="button" id="wbGentle">🌸 Gentler version for the rest of this week</button><button class="btn soft wide" type="button" id="wbNormal">💪 Back to normal</button></div>`, body => {
      body.querySelector('#wbGentle').onclick = async () => { await F.put('~move_periodweek', {id:P.monday(t), week:P.monday(t), mode:'gentle', from:t, any:true}); closeSheet(); toast('Gentler week set 🌸'); };
      body.querySelector('#wbNormal').onclick = () => { closeSheet(); toast('Welcome back! 💪'); };
    });
  } else toast(days <= 0 ? 'Back on! 💪' : 'Welcome back! 💪');
}

// Hold a week (it doesn't count towards the program), or stop holding it
function setHold(wk, on){ const hs = new Set(S.holdWeeks || []); if(on) hs.add(wk); else hs.delete(wk); const holdWeeks = [...hs].sort(); if(holdWeeks.join() === (S.holdWeeks||[]).join()) return; S.holdWeeks = holdWeeks; metaSave({holdWeeks}); }
/* ---------- Add an easy run this week ---------- */
function addRunSheet(){
  const t = TODAY(), mon = P.monday(t), days = [...Array(7)].map((_,i)=>P.addDays(mon,i)).filter(d => d >= t);
  let pick = {date:t, mins:0};
  openSheet('Add an easy run this week', `<p class="muted" style="margin-top:0">A slow, easy run, just for this week. It doesn’t change your running plan.</p>
    <p class="l">Which day?</p><div class="chips" role="group" aria-label="Day">${days.map((d,i)=>`<button class="chip" type="button" data-rd="${d}" aria-pressed="${i===0}">${d===t?'Today':P.DAY_NAMES[P.dow(d)]+' '+P.parse(d).getDate()}</button>`).join('')}</div>
    <p class="l">How long?</p><div class="chips" role="group" aria-label="How long">${[[0,'Untimed, go by feel'],[20,'20 min easy'],[30,'30 min easy']].map(([m,l],i)=>`<button class="chip" type="button" data-rm="${m}" aria-pressed="${i===0}">${l}</button>`).join('')}</div>
    <div class="card" style="margin-top:16px"><b>Make this run its own week?</b><p class="note" style="margin:4px 0 10px">Your workouts come off for the rest of this week, and next Monday your program picks up where you left off.</p>
      <div class="stack"><button class="btn wide" type="button" id="arOwn">Yes, just the run this week</button><button class="btn soft wide" type="button" id="arAdd">No, add it to my week</button></div></div>`, body => {
    body.querySelectorAll('[data-rd]').forEach(b => b.onclick = () => { pick.date = b.dataset.rd; body.querySelectorAll('[data-rd]').forEach(x=>x.setAttribute('aria-pressed', String(x===b))); });
    body.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { pick.mins = +b.dataset.rm; body.querySelectorAll('[data-rm]').forEach(x=>x.setAttribute('aria-pressed', String(x===b))); });
    const add = async own => {
      const all = {...(S.extraRuns||{})}; all[mon] = [...(all[mon]||[]), {id:F.uid('r'), date:pick.date, mins:pick.mins}];
      S.extraRuns = all; metaSave({extraRuns:all});
      if(own){ setHold(mon, true); await F.put('~move_periodweek', {id:mon, week:mon, mode:'rest', from:t, any:true}); }
      closeSheet(); render(); toast(own ? 'Just the run this week 🏃‍♀️ Your program waits for you.' : 'Easy run added 🏃‍♀️');
    };
    body.querySelector('#arOwn').onclick = () => add(true); body.querySelector('#arAdd').onclick = () => add(false);
  });
}

/* =====================================================================
   DAY VIEW AND MONTH CALENDAR
   ===================================================================== */
const KIND_ICON = {run:'🏃‍♀️', stretch:'🌿', finisher:'🔥', test:'🏆', strength:'💪'};
function dayDone(d){ return logs.filter(l => l.date===d).sort((a,b)=>(a.at||0)-(b.at||0)); }
function dayPlan(d){ return S.program || S.runStart ? P.planFor(S, d, {periodWeek:periodWeek(d)}) : []; }
function daySheet(d){
  const dt = P.parse(d), title = `${P.DAY_NAMES[P.dow(d)]} ${dt.getDate()} ${F.MONTHS[dt.getMonth()]}`;
  const done = dayDone(d), plan = dayPlan(d), past = d <= TODAY();
  const doneHTML = done.length ? done.map(l => `<div class="item" style="padding:9px 0"><span class="ic c-pink" style="width:36px;height:36px">${l.manual?'✨':KIND_ICON[l.kind]||'💪'}</span><span><b>${esc(P.eventTitle(l))}</b><span class="s">${[l.mins?l.mins+' min':'', l.km?l.km+' km':'', l.sets?Object.keys(l.sets).length+' exercises':''].filter(Boolean).join(' · ')}</span></span><button class="btn soft" type="button" data-dview="${l.id}">View</button></div>`).join('') : `<p class="note">${past ? 'Nothing logged this day.' : ''}</p>`;
  const planHTML = plan.length ? plan.map(x => {
    const exs = x.session && x.kind !== 'strength' ? x.session.ex.flatMap(b=>b.ss||[b]).map(i => `${esc(i.label || (P.EX[i.id]||{}).n || i.id)} <span class="note">${i.sets} × ${esc(P.repsLabel(i.id, i.reps))}</span>`) : [];
    const rich = x.session && x.kind === 'strength' ? `<p class="note" style="margin:6px 0 0">⏱ about ${estMins(x.session)} min · tap an exercise for how to do it and your history</p><div class="ovday">${ovMainHTML(x)}</div>` : '';
    const ticked = done.some(l => l.planKey===x.key);
    return `<div class="card" style="margin-top:8px"><b>${ticked?'✓ ':''}${esc(x.title)}</b>${x.session && x.session.style ? ` <span class="chip" style="font-size:12px">✨ ${esc(x.session.style)}</span>` : ''}${x.optional ? ' <span class="note">(optional)</span>' : ''}
      ${rich}${exs.length ? `<ul style="margin:8px 0 0;padding-left:18px">${exs.map(e=>`<li style="margin:3px 0">${e}</li>`).join('')}</ul>` : x.km ? `<p class="note" style="margin:6px 0 0;color:var(--ink)">${x.km} km</p>` : ''}
      <div class="row" style="margin-top:10px">${!ticked && x.kind==='strength' && d !== TODAY() && P.monday(d) === P.monday(TODAY()) ? `<button class="btn" type="button" data-startany="${esc(x.key)}|${d}">▶ Do it today</button>` : ''}${x.kind==='strength' ? `<button class="btn soft" type="button" data-overview="${esc(x.key)}|${d}">👀 Overview &amp; weights</button>` : ''}</div></div>`; }).join('') : '<p class="note">Rest day. 😌</p>';
  const sk = skipOn(d), skHTML = sk ? `<div class="tint c-peach" style="margin:0 0 12px"><p class="kicker">Time off</p><p style="margin:2px 0 8px"><b>${reasonOf(sk)[1]} ${esc(reasonOf(sk)[2])}</b> · ${esc(skipSpan(sk))}${sk.note ? `<br><span class="note" style="color:var(--ink)">${esc(sk.note)}</span>` : ''}</p><button class="btn soft" type="button" data-skipedit="${sk.id}">Change or remove</button></div>`
    : '';
  openSheet(title, `${skHTML}${past ? `<h3 style="margin:4px 0 6px">Done</h3><div class="card">${doneHTML}</div>` : ''}
    <h3 style="margin:16px 0 6px">${past ? 'Planned' : 'Planned for this day'}</h3>${planHTML}
    ${past ? `<button class="btn line wide" id="dLog" type="button" style="margin-top:14px">➕ Log a workout on this day</button>` : ''}
    ${sk ? '' : `<button class="btn soft wide" type="button" data-skip="${d}" style="margin-top:10px">⏸ Record time off from this day</button>`}
    <button class="btn soft wide" type="button" data-cal="${d.slice(0,7)}" style="margin-top:10px">📅 Open the calendar</button>`, body => {
    const lb = body.querySelector('#dLog'); if(lb) lb.onclick = () => manualSheet(d);
    body.querySelectorAll('[data-dview]').forEach(b => b.onclick = () => logDetail(b.dataset.dview, d));
    body.querySelectorAll('[data-ovstats]').forEach(b => b.onclick = () => { exBack = {label:'Back to '+title, go:() => daySheet(d)}; exStatsSheet(b.dataset.ovstats); });
  });
}
/* One exercise row: sets × reps, gear, last time and today's weight. Tap for its history. */
function ovPlan(i, gentle){
  const ex = P.EX[i.id] || {}, last = lastSets(i.id), sug = P.nextStep(last, i.reps, gentle);
  const one = v => (v.w ? v.w+' kg × ' : '') + v.r;
  const lastStr = last ? (last.length > 1 && last.every(v => one(v) === one(last[0])) ? `${last.length} sets of ${one(last[0])}` : last.map(one).join(', ')) : '';
  const lastLog = last ? logs.filter(l => l.sets && l.sets[i.id] && l.sets[i.id].length).sort((a,b)=>(b.at||0)-(a.at||0))[0] : null;
  let today = '';
  if(ex.w){ today = sug && sug.w ? `${sug.w} kg` : last ? `${Math.max(...last.map(v=>+v.w||0))} kg` : '?'; }
  return {ex, last, lastStr, lastLog, sug, today};
}
function ovRow(i, ssTag, gentle, mode){ const p = ovPlan(i, gentle);
  return `<button type="button" class="ovrow" data-ovstats="${esc(i.id)}" aria-label="${esc(i.label || p.ex.n || i.id)}: see how to do it and your history">
    <span class="ovl"><b>${ssTag ? `<span class="ovss">${ssTag}</span> ` : ''}${esc(i.label || p.ex.n || i.id)} <span class="ovchev" aria-hidden="true">›</span></b>
      <span class="s">${mode === 'emom' ? esc(P.repsLabel(i.id, i.reps)) + ' each time · ' + i.sets + ' rounds' : mode === 'total' ? esc(i.reps) + ', in as many sets as you need' : i.sets + ' sets × ' + esc(P.repsLabel(i.id, i.reps))} · ${esc(P.gear(i.id))}</span>
      ${p.lastStr ? `<span class="s ovlast">Last time${p.lastLog ? ' ('+esc(shortDate(p.lastLog.date))+')' : ''}: ${esc(p.lastStr)}</span>` : (p.ex.w ? '<span class="s ovlast">First time: choose a weight where the last 2 reps feel hard</span>' : '')}
      ${p.sug && p.sug.up ? `<span class="s ovup">📈 You hit every rep last time, so go up today</span>` : ''}</span>
    <span class="ovw">${p.ex.w ? `<b>${esc(p.today)}</b><small>${p.today==='?' ? 'you choose' : 'today'}</small>` : `<small>${/\d\s*s\b/.test(String(i.reps)) ? 'hold' : 'body-<br>weight'}</small>`}</span></button>`; }
function ovBlocks(x){
  const gentle = x.gentle || x.period;
  return x.session.ex.map(b => (b.ss || [b]).map(i => ({...i, id:swap(i.id, gentle), sets: gentle ? Math.max(2, i.sets-1) : i.sets})));
}
function ovMainHTML(x){
  const gentle = x.gentle || x.period, letters = 'ABCDEFGH', raw = x.session.ex;
  return ovBlocks(x).map((b, bi) => { const blk = raw[bi] || {}, head = blk.head ? `<p class="kicker" style="margin:10px 0 2px">${esc(blk.head)}</p>` : '';
    if(blk.emom) return `<div class="ovss-box">${head || `<p class="kicker" style="margin:0 0 2px">EMOM ${blk.emom} min</p>`}<p class="note" style="margin:0 0 4px">⏱️ One move at the top of each minute, in turn. The timer beeps you through.</p>${b.map((i,k) => ovRow(i, 'Min ' + (k+1), gentle, 'emom')).join('')}</div>`;
    if(blk.total) return head + ovRow(b[0], '', gentle, 'total');
    return b.length > 1
    ? `<div class="ovss-box">${head}<p class="kicker" style="margin:0 0 2px">Superset ${letters[bi]||''} · go back and forth</p>${b.map((i,k) => ovRow(i, (letters[bi]||'')+(k+1), gentle)).join('')}</div>`
    : head + ovRow(b[0], '', gentle); }).join('');
}

/* ---------- Workout overview: everything for the day before you press Start ---------- */
function overviewSheet(key, day){
  day = day || TODAY();
  const x = dayPlan(day).find(i => i.key === key) || P.planFor(S, day, {periodWeek:periodWeek(day)}).find(i => i.key === key);
  if(!x || !x.session) return;
  const sess = x.session, gentle = x.gentle || x.period, seed = P.daySeed(day, x.slot);
  const blocks = sess.ex.map(b => (b.ss || [b]).map(i => ({...i, id:swap(i.id, gentle), sets: gentle ? Math.max(2, i.sets-1) : i.sets})));
  const all = blocks.flat();
  const GEAR_WORDS = [['🏋️ Dumbbells',/dumbb/i],['🪑 Bench',/bench/i],['🔔 Kettlebell',/kettle/i],['🟦 Band',/band/i],['🧘 Mat',/mat\b|floor/i],['🔩 Pull-up bar',/pull-?up bar|\bbar\b/i],['📦 Step or box',/step|box/i],['🪑 Chair',/chair/i],['🧱 Wall',/wall/i],['🌀 Foam roller',/roller/i]];
  const gearText = all.map(i => P.gear(i.id)).join(' | ');
  const gearList = GEAR_WORDS.filter(([,re]) => re.test(gearText)).map(([g]) => g);
  const plan = i => ovPlan(i, gentle), row = (i, ssTag) => ovRow(i, ssTag, gentle);
  const letters = 'ABCDEFGH';
  const mainHTML = blocks.map((b, bi) => b.length > 1
      ? `<div class="ovss-box"><p class="kicker" style="margin:0 0 2px">Superset ${letters[bi]||''} · go back and forth</p>${b.map((i,k) => row(i, (letters[bi]||'')+(k+1))).join('')}</div>`
      : row(b[0])).join('');
  const warm = sess.warmItems ? sess.warmItems.map(it => [it.id, it.secs]) : P.warmFor(sess.warm||'full', seed);
  const cool = sess.coolItems ? sess.coolItems.map(it => [it.id, it.secs]) : P.coolFor(sess.warm||'full', seed);
  const mini = list => list.map(([id, secs]) => `<li>${esc(nameOf(id))} <span class="note">${secs} s</span></li>`).join('');
  // the dumbbells to set out: suggested weight per exercise, heaviest first
  const setOut = all.map(i => ({n: i.label || (P.EX[i.id]||{}).n || i.id, w: (P.EX[i.id]||{}).w ? plan(i).sug && plan(i).sug.w || (lastSets(i.id) ? Math.max(...lastSets(i.id).map(v=>+v.w||0)) : 0) : 0})).filter(v => v.w > 0);
  const weights = [...new Set(setOut.map(v => v.w))].sort((a,b)=>b-a);
  const isToday = day === TODAY(), done = isDone(day, x.key);
  openSheet(x.title, `
    <div class="row" style="margin:0 0 10px"><span class="chip">⏱ about ${estMins(sess)} min</span><span class="chip">${all.length} exercises</span>${sess.style?`<span class="chip">✨ ${esc(sess.style)}</span>`:''}${gentle?'<span class="chip">🌸 Gentler version</span>':''}</div>
    ${sess.styleNote ? `<p class="note" style="color:var(--ink);margin:0 0 10px">${esc(sess.styleNote)}</p>` : ''}
    <div class="card ovgear"><p class="kicker" style="margin:0 0 6px">🧺 Set out</p>
      <p style="margin:0">${gearList.length ? gearList.map(g => `<span class="chip" style="background:var(--soft)">${esc(g)}</span>`).join(' ') : '<span class="chip" style="background:var(--soft)">🧘 Just you and a mat</span>'}</p>
      ${weights.length ? `<p style="margin:8px 0 0"><b>Dumbbells:</b> ${weights.map(w => `<span class="chip ovkg">${w} kg</span>`).join(' ')}</p>` : ''}</div>
    <h3 style="margin:16px 0 6px">🔥 Warm-up <span class="note">about ${Math.round(warm.reduce((t,[,s])=>t+s,0)/60)} min</span></h3><ul class="ovmini">${mini(warm)}</ul>
    ${skillBlockOn() && !sess.warmItems && !sess.ex.some(b => (b.ss||[b]).some(i => i.cali)) ? '<p class="note" style="margin:4px 0 0">➕ Then 5 minutes of skill practice at your level</p>' : ''}
    <h3 style="margin:16px 0 6px">💪 Workout <span class="note">tap one for its history</span></h3><div class="card" style="padding:4px 14px">${mainHTML}</div>
    <h3 style="margin:16px 0 6px">🌿 Cool-down</h3><ul class="ovmini">${mini(cool)}</ul>
    <div class="row" style="margin-top:16px">${isToday && !done ? `<button class="btn" type="button" id="ovGo">▶ Start workout</button>` : !isToday && !done && P.monday(day) === P.monday(TODAY()) ? `<button class="btn" type="button" data-startany="${esc(x.key)}|${day}">▶ Do it today</button>` : done ? '<span class="chip" style="background:var(--btn);color:var(--btnInk)">✓ Done</span>' : ''}<button class="btn soft" type="button" data-close>Close</button></div>`, body => {
    const g = body.querySelector('#ovGo'); if(g) g.onclick = () => { closeSheet(); startStrength(x); };
    body.querySelectorAll('[data-ovstats]').forEach(b => b.onclick = () => { exBack = {label:'Back to '+x.title, go:() => overviewSheet(key, day)}; exStatsSheet(b.dataset.ovstats); });
  });
}
function shortDate(d){ const t = P.parse(d); return `${t.getDate()} ${F.MONTHS[t.getMonth()].slice(0,3)}`; }
function logDetail(id, back){
  const l = logs.find(x=>x.id===id); if(!l) return;
  const sets = l.sets ? Object.entries(l.sets).map(([ex, arr]) => `<button type="button" class="item" data-exstats="${ex}" style="padding:8px 0;width:100%;border:0;border-bottom:1px solid var(--line);background:none;text-align:left;color:inherit"><span><b>${esc((P.EX[ex]||{}).n || ex)}</b><span class="s">${arr.map(s=>s.w ? `${s.w} kg × ${s.r}` : `${s.r}`).join(' · ')}</span></span><span class="note">📈</span></button>`).join('') : '';
  openSheet(P.eventTitle(l), `<p class="note">${esc(l.date)}${l.mins?` · ${l.mins} min`:''}${l.km?` · ${l.km} km`:''}${l.link?` · <a href="${esc(l.link)}" target="_blank" rel="noopener">link ↗</a>`:''}</p>${sets ? `<div class="card">${sets}</div>` : ''}
    <div class="row" style="margin-top:14px"><button class="btn soft" type="button" id="ldBack">← Back to the day</button><button class="btn line" type="button" data-undo="${l.id}">Remove</button></div>`, body => { body.querySelector('#ldBack').onclick = () => daySheet(back); });
}
/* ---------- Week view: drag workouts to other days (that week only) ---------- */
// Start a workout planned for another day: it moves to today (same week), so it's logged and ticked today.
/* ---------- Do a different workout from this week, today ----------
   Pick any of this week's other strength workouts that isn't done. It swaps places with today's:
   the chosen one moves to today, and today's moves to the chosen one's day (if that day is still to come). */
function weekOthers(date){
  const mon = P.monday(date), out = [];
  for(let i = 0; i < 7; i++){ const d = P.addDays(mon, i); if(d === date) continue;
    dayPlan(d).filter(x => x.kind === 'strength' && !x.night).forEach(x => { if(!dayDone(d).some(l => l.planKey === x.key)) out.push({x, d}); }); }
  return out;
}
function weekPickSheet(){
  const date = TODAY(), list = weekOthers(date), cur = dayPlan(date).find(x => x.kind === 'strength' && !x.optional && !isDone(date, x.key));
  openSheet('🔀 Pick a workout for today', `<p class="note" style="margin-top:0">${cur ? `It swaps places with today’s <b>${esc(cur.title)}</b>, so nothing is lost. Just for this week.` : 'It moves to today, just for this week.'}</p>
    <div class="card">${list.map(({x, d}) => `<div class="item" style="padding:10px 0"><span class="ic c-${(P.program(x.program)||{}).c||'pink'}">💪</span><span><b>${esc(x.title)}</b><span class="s">${d < date ? 'Missed on ' : 'Planned for '}${P.DAY_NAMES[P.dow(d)]} ${P.parse(d).getDate()}${x.optional ? ' · optional' : ''} · about ${estMins(x.session)} min</span></span><button class="btn" type="button" data-swapin="${esc(x.key)}|${d}">Do it today</button></div>`).join('')}</div>
    <p class="note">Or tap 🗓️ Week on Today to drag workouts between days.</p>`);
}
function swapIntoToday(key, day){
  const date = TODAY(), wk = P.monday(date), x = dayPlan(day).find(i => i.key === key); if(!x) return;
  const cur = dayPlan(date).find(i => i.kind === 'strength' && !i.optional && !isDone(date, i.key));
  const moves = {...(S.moves || {})}, week = {...(moves[wk] || {})};
  const set = (item, from, to) => { const k = item.key + '@' + (item.movedFrom || from), home = item.movedFrom || from; if(to === home) delete week[k]; else week[k] = to; };
  set(x, day, date);
  if(cur && day > date) set(cur, date, day);   // swap places when the other day is still to come
  if(Object.keys(week).length) moves[wk] = week; else delete moves[wk];
  S.moves = moves; metaSave({moves}); closeSheet(); render();
  toast(cur && day > date ? `Swapped ✓ ${cur.title} is now on ${P.DAY_NAMES[P.dow(day)]}` : `${x.title} moved to today ✓`);
}
function startAnyWorkout(key, day){
  const x = dayPlan(day).find(i => i.key === key); if(!x) return;
  const today = TODAY();
  if(day !== today && P.monday(day) === P.monday(today)){
    const wk = P.monday(today), from = x.movedFrom || day, moves = {...(S.moves||{})}, week = {...(moves[wk]||{})};
    week[x.key + '@' + from] = today; moves[wk] = week; S.moves = moves; metaSave({moves});
  }
  closeSheet(); render();
  if(x.kind === 'strength') setTimeout(() => startStrength(x), 50);
  else toast(`${x.title} moved to today ✓`);
}
function moveItem(x, fromDay, toDay){
  const wk = P.monday(fromDay), from = x.movedFrom || fromDay, k = x.key + '@' + from;
  if(P.monday(toDay) !== wk){ toast('Workouts can move within the same week.'); return; }
  const moves = {...(S.moves || {})}, week = {...(moves[wk] || {})};
  if(toDay === from) delete week[k]; else week[k] = toDay;
  if(Object.keys(week).length) moves[wk] = week; else delete moves[wk];
  // keep only this week and later, so old moves don't pile up
  Object.keys(moves).forEach(w => { if(w < P.addDays(P.monday(TODAY()), -7)) delete moves[w]; });
  S.moves = moves; metaSave({moves}); render(); weekSheet(wk);
  const nm = P.DAY_NAMES[P.dow(toDay)];
  toast(toDay === from ? `${x.title} is back on ${nm} ✓` : `${x.title} moved to ${nm} ✓`);
}
/* Remove a planned workout from one week (it's stored as a move to 'off'), or bring it back. */
function saveWeekMoves(wk, week){
  const moves = {...(S.moves || {})};
  if(Object.keys(week).length) moves[wk] = week; else delete moves[wk];
  S.moves = moves; metaSave({moves}); render();
}
function removeItem(x, day){
  const wk = P.monday(day), week = {...((S.moves || {})[wk] || {})};
  week[x.key + '@' + (x.movedFrom || day)] = 'off';
  saveWeekMoves(wk, week); weekSheet(wk);
  toast(`${x.title} removed from this week ✓`);
}
function restoreItem(wk, k, title){
  const week = {...((S.moves || {})[wk] || {})}; delete week[k];
  saveWeekMoves(wk, week); weekSheet(wk);
  toast(`${title} is back ✓`);
}
// Workouts removed from a week, shown on the day they were first planned for
function removedOn(wk, d){
  const week = (S.moves || {})[wk] || {}, plain = {...S, moves:{...(S.moves || {}), [wk]:{}}};
  return Object.entries(week).filter(([k, to]) => to === 'off' && k.slice(k.lastIndexOf('@') + 1) === d).map(([k]) => {
    const key = k.slice(0, k.lastIndexOf('@')), x = P.planFor(plain, d, {periodWeek:periodWeek(d)}).find(i => i.key === key);
    return x ? {k, x} : null; }).filter(Boolean);
}
// Clear what's still to do this week (from today on), keeping anything already done
function clearWeekSheet(wk){
  const today = TODAY(), from = wk > today ? wk : today, list = [];
  for(let i = 0; i < 7; i++){ const d = P.addDays(wk, i); if(d < from) continue;
    dayPlan(d).filter(x => !x.night && !dayDone(d).some(l => l.planKey === x.key)).forEach(x => list.push({x, d})); }
  if(!list.length){ toast('Nothing left to clear this week 😌'); return; }
  openSheet('🧹 Clear this week?', `<p class="note" style="margin-top:0">These come off ${from === today && wk <= today ? 'the rest of ' : ''}this week. Anything you’ve already done stays. Your program carries on as normal next week.</p>
    <div class="card">${list.map(({x, d}) => `<div class="item" style="padding:8px 0"><span class="ic c-pink" style="width:34px;height:34px">${KIND_ICON[x.kind]||'💪'}</span><span><b>${esc(x.title)}</b><span class="s">${d === today ? 'Today' : P.DAY_NAMES[P.dow(d)] + ' ' + P.parse(d).getDate()}</span></span></div>`).join('')}</div>
    <p class="note">You can still log any walk, run or workout you do. Want your program to wait for you instead? Use ⏸ Skip today or take time off.</p>
    <div class="row" style="margin-top:12px"><button class="btn" type="button" id="cwGo">🧹 Clear ${list.length} workout${list.length === 1 ? '' : 's'}</button><button class="btn soft" type="button" id="cwBack">← Back</button></div>`, body => {
    body.querySelector('#cwBack').onclick = () => weekSheet(wk);
    body.querySelector('#cwGo').onclick = () => {
      const week = {...((S.moves || {})[wk] || {})};
      list.forEach(({x, d}) => { week[x.key + '@' + (x.movedFrom || d)] = 'off'; });
      saveWeekMoves(wk, week); weekSheet(wk);
      toast(`Week cleared ✓ Do whatever feels good 💛`); };
  });
}
function weekSheet(wk){
  const days = [0,1,2,3,4,5,6].map(i => P.addDays(wk, i)), today = TODAY();
  const moved = Object.keys((S.moves||{})[wk] || {}).length;
  const canClear = days.some(d => d >= today && dayPlan(d).some(x => !x.night && !dayDone(d).some(l => l.planKey === x.key)));
  const card = (x, d) => { const done = dayDone(d).some(l => l.planKey===x.key), canMove = !done && !x.night;
    return `<div class="wcard ${done?'done':''} ${canMove?'drag':''}" ${canMove?`data-wkey="${esc(x.key)}" data-wday="${d}" tabindex="0" role="button" aria-label="${esc(x.title)} on ${P.DAY_NAMES[P.dow(d)]}. Hold and drag, or tap to move or remove"`:''}>
      <span class="we">${KIND_ICON[x.kind]||'💪'}</span><span class="wt"><b>${done?'✓ ':''}${esc(x.title)}</b>${x.movedFrom?`<span class="note">moved from ${P.DAY_NAMES[P.dow(x.movedFrom)]}</span>`:x.optional?'<span class="note">optional</span>':''}</span>${canMove?'<span class="grip" aria-hidden="true">⠿</span>':''}</div>`; };
  openSheet('🗓️ Your week', `<div class="row" style="justify-content:space-between;align-items:center"><button class="btn soft" type="button" data-week="${P.addDays(wk,-7)}" aria-label="Previous week">‹</button><b>${P.parse(wk).getDate()} ${F.MONTHS[P.parse(wk).getMonth()].slice(0,3)} – ${P.parse(days[6]).getDate()} ${F.MONTHS[P.parse(days[6]).getMonth()].slice(0,3)}</b><button class="btn soft" type="button" data-week="${P.addDays(wk,7)}" aria-label="Next week">›</button></div>
    <p class="note" style="margin:8px 0">Hold and drag a workout to another day, or tap it to move or remove it. Changes are for this week only.</p>
    <div class="wgrid">${days.map(d => { const items = dayPlan(d).filter(x => !x.night);
      return `<div class="wday ${d===today?'now':''} ${d<today?'past':''}" data-dropday="${d}"><div class="wdh"><b>${d===today?'Today':P.DAY_NAMES[P.dow(d)]}</b><span>${P.parse(d).getDate()}</span></div><div class="wlist">${items.map(x=>card(x,d)).join('')}${removedOn(wk, d).map(({k, x}) => `<div class="wcard gone"><span class="we">${KIND_ICON[x.kind]||'💪'}</span><span class="wt"><b>${esc(x.title)}</b><span class="note">removed</span></span><button class="btn soft" type="button" data-restore="${esc(k)}" data-rtitle="${esc(x.title)}" style="padding:6px 10px;font-size:13px">↺ Bring back</button></div>`).join('')}${items.length || removedOn(wk, d).length ? '' : '<span class="note">Rest day</span>'}</div></div>`; }).join('')}</div>
    ${canClear ? `<button class="btn line wide" type="button" id="wkClear" style="margin-top:12px">🧹 Clear ${wk > today ? 'this' : 'the rest of this'} week</button>` : ''}
    ${moved ? `<button class="btn soft wide" type="button" id="wkReset" style="margin-top:10px">↺ Reset this week to my usual plan</button>` : ''}`, body => {
    const cl = body.querySelector('#wkClear'); if(cl) cl.onclick = () => clearWeekSheet(wk);
    body.querySelectorAll('[data-restore]').forEach(b => b.onclick = () => restoreItem(wk, b.dataset.restore, b.dataset.rtitle));
    const rs = body.querySelector('#wkReset'); if(rs) rs.onclick = () => { const moves = {...(S.moves||{})}; delete moves[wk]; S.moves = moves; metaSave({moves}); render(); weekSheet(wk); toast('Back to your usual days ✓'); };
    const itemFor = (key, d) => dayPlan(d).find(x => x.key === key);
    // tap to move
    const pickDay = (key, d) => { const x = itemFor(key, d); if(!x) return;
      openSheet(x.title, `<p class="note" style="margin-top:0">Move it to another day this week:</p><div class="chips">${days.map(dd => `<button class="chip" type="button" data-to="${dd}" ${dd===d?'aria-pressed="true"':''}>${P.DAY_NAMES[P.dow(dd)]} ${P.parse(dd).getDate()}</button>`).join('')}</div>
        <button class="btn line wide" type="button" id="mvDel" style="margin-top:14px">🗑️ Remove from this week</button>
        <p class="note" style="margin:6px 0 0">Just this week. Your program stays the same, and you can bring it back from the week view.</p>
        <button class="btn soft wide" type="button" id="mvBack" style="margin-top:12px">← Back to the week</button>`, b2 => {
        b2.querySelectorAll('[data-to]').forEach(c => c.onclick = () => moveItem(x, d, c.dataset.to));
        b2.querySelector('#mvDel').onclick = () => removeItem(x, d);
        b2.querySelector('#mvBack').onclick = () => weekSheet(wk); }); };
    // hold and drag: touch on phones (stops the page scrolling once a card is lifted), mouse elsewhere
    body.querySelectorAll('.wcard.drag').forEach(el => {
      const key = el.dataset.wkey, from = el.dataset.wday;
      let timer = null, ghost = null, sx = 0, sy = 0, lx = 0, ly = 0, dragging = false, moved = false;
      const zoneAt = (x, y) => { if(ghost) ghost.style.display = 'none'; const pt = document.elementFromPoint(x, y); if(ghost) ghost.style.display = ''; return pt && pt.closest('[data-dropday]'); };
      const lift = () => { dragging = true; if(navigator.vibrate) navigator.vibrate(30); const r = el.getBoundingClientRect();
        ghost = el.cloneNode(true); ghost.classList.add('ghost'); Object.assign(ghost.style, {position:'fixed', left:r.left+'px', top:r.top+'px', width:r.width+'px', zIndex:200, pointerEvents:'none'});
        document.body.appendChild(ghost); el.classList.add('lifted'); };
      const follow = (x, y) => { lx = x; ly = y; ghost.style.transform = `translate(${x-sx}px, ${y-sy}px)`; const z = zoneAt(x, y);
        body.querySelectorAll('.wday').forEach(w => w.classList.toggle('over', w===z));
        // scroll the sheet when dragging near its top or bottom edge
        const pnl = el.closest('.sheet .in, .sheet > div, .panel') || body.parentElement; const r = pnl.getBoundingClientRect();
        if(y < r.top + 60) pnl.scrollTop -= 12; else if(y > r.bottom - 60) pnl.scrollTop += 12; };
      const drop = () => { const z = zoneAt(lx, ly); ghost && ghost.remove(); ghost = null; el.classList.remove('lifted'); body.querySelectorAll('.wday').forEach(w => w.classList.remove('over')); dragging = false;
        const x = itemFor(key, from); if(z && x && z.dataset.dropday !== from) moveItem(x, from, z.dataset.dropday); };
      // touch
      el.addEventListener('touchstart', e => { const t = e.touches[0]; sx = lx = t.clientX; sy = ly = t.clientY; moved = false; timer = setTimeout(lift, 250); }, {passive:true});
      el.addEventListener('touchmove', e => { const t = e.touches[0];
        if(dragging){ e.preventDefault(); follow(t.clientX, t.clientY); return; }
        if(Math.abs(t.clientX-sx) > 8 || Math.abs(t.clientY-sy) > 8){ moved = true; clearTimeout(timer); } }, {passive:false});
      el.addEventListener('touchend', e => { clearTimeout(timer); if(dragging){ e.preventDefault(); drop(); } else if(!moved){ e.preventDefault(); pickDay(key, from); } });
      el.addEventListener('touchcancel', () => { clearTimeout(timer); if(dragging) drop(); });
      // mouse
      el.addEventListener('mousedown', e => { sx = lx = e.clientX; sy = ly = e.clientY; moved = false; timer = setTimeout(lift, 220);
        const mm = ev => { if(dragging){ ev.preventDefault(); follow(ev.clientX, ev.clientY); } else if(Math.abs(ev.clientX-sx) > 8 || Math.abs(ev.clientY-sy) > 8){ moved = true; clearTimeout(timer); } };
        const mu = () => { clearTimeout(timer); document.removeEventListener('mousemove', mm); document.removeEventListener('mouseup', mu); if(dragging) drop(); else if(!moved) pickDay(key, from); };
        document.addEventListener('mousemove', mm); document.addEventListener('mouseup', mu); });
      el.addEventListener('keydown', e => { if(e.key==='Enter' || e.key===' '){ e.preventDefault(); pickDay(key, from); } });
      el.addEventListener('contextmenu', e => e.preventDefault());
    });
  }, 'Your week');
}
function calendarSheet(ym){
  const [y, m] = ym.split('-').map(Number), first = new Date(y, m-1, 1), startPad = (first.getDay()+6)%7, daysIn = new Date(y, m, 0).getDate();
  const prev = P.iso(new Date(y, m-2, 1)).slice(0,7), next = P.iso(new Date(y, m, 1)).slice(0,7);
  let cells = '';
  for(let i=0; i<startPad; i++) cells += '<span></span>';
  let doneCount = 0; const offDays = {}, offE = {};
  for(let n=1; n<=daysIn; n++){
    const d = P.iso(new Date(y, m-1, n)), done = dayDone(d), plan = d > TODAY() ? dayPlan(d).filter(x=>!x.night && !x.optional) : [];
    if(done.length) doneCount++;
    const kinds = [...new Set(done.map(l => l.kind==='run' ? 'run' : l.kind==='stretch' ? 'str' : 'wk'))];
    const dots = done.length ? kinds.map(k=>`<i class="cd ${k}"></i>`).join('') : plan.length ? '<i class="cd plan"></i>' : '';
    const sk = !done.length && skipOn(d); if(sk){ const r = reasonOf(sk); offDays[r[2]] = (offDays[r[2]] || 0) + 1; offE[r[2]] = r[1]; }
    cells += `<button type="button" class="cday${d===TODAY()?' now':''}${isPeriodDay(d)?' flow':''}" data-day="${d}" aria-label="${n} ${F.MONTHS[m-1]}${done.length?', '+done.length+' done':sk?', time off: '+esc(reasonOf(sk)[2]):plan.length?', planned':''}"><span>${n}</span><span class="dots">${sk ? `<span style="font-size:11px;line-height:1">${reasonOf(sk)[1]}</span>` : dots}</span></button>`;
  }
  openSheet('📅 Calendar', `<div class="row" style="justify-content:space-between;align-items:center"><button class="btn soft" type="button" data-cal="${prev}" aria-label="Previous month">‹</button><b style="font-size:18px">${F.MONTHS[m-1]} ${y}</b><button class="btn soft" type="button" data-cal="${next}" aria-label="Next month">›</button></div>
    <div class="cgrid" style="margin-top:12px">${P.DAY_NAMES.map(d=>`<span class="ch">${d[0]}</span>`).join('')}${cells}</div>
    <p class="note" style="margin-top:10px"><i class="cd wk"></i> workout · <i class="cd run"></i> run · <i class="cd str"></i> stretch · <i class="cd plan"></i> planned${cycleOn()?' · 🌸 period':''}</p>
    <div class="tint c-mint" style="margin-top:10px"><b>${doneCount} active day${doneCount===1?'':'s'}</b> in ${F.MONTHS[m-1]} 🎉</div>
    ${((w, r) => w.n || r.n ? `<div class="card" style="margin-top:10px"><b>Out and about in ${F.MONTHS[m-1]}</b>${[[w,'🚶‍♀️','walk or hike','walks and hikes'],[r,'🚲','ride','rides']].filter(([t]) => t.n).map(([t,e,one,many]) => `<p class="note" style="margin:4px 0 0;color:var(--ink)">${e} ${t.n} ${t.n===1?one:many}${t.km ? ` · ${fmtKm(t.km)} km` : ''}${t.mins ? ` · ${fmtMinsLong(t.mins)}` : ''}</p>`).join('')}</div>` : '')(walkTotals(`${y}-${String(m).padStart(2,'0')}-01`, `${y}-${String(m).padStart(2,'0')}-31`), walkTotals(`${y}-${String(m).padStart(2,'0')}-01`, `${y}-${String(m).padStart(2,'0')}-31`, true))}
    ${Object.keys(offDays).length ? `<div class="card" style="margin-top:10px"><b>Time off in ${F.MONTHS[m-1]}</b><p class="note" style="margin:4px 0 0;color:var(--ink)">${Object.entries(offDays).map(([k, n]) => `${offE[k]} ${esc(k)}: ${n} day${n===1?'':'s'}`).join(' · ')}</p></div>` : ''}`);
}

/* =====================================================================
   CALISTHENICS SKILLS: your level on each ladder, and the 5-minute skill block
   ===================================================================== */
const skillBlockOn = () => S.skillBlock !== undefined ? !!S.skillBlock : look() !== 'dark';
function skillsHTML(){
  return `<h2>Calisthenics skills 🤸‍♀️ <small><button class="link" style="border:0;background:none;padding:0" type="button" data-skillset="1">Settings</button></small></h2>
    <div class="card">${Object.entries(P.CALI).filter(([k,c]) => !c.bar || S.hasBar).map(([k,c]) => { const lv = P.caliLevel(k);
      return `<button type="button" class="item" data-skill="${k}" style="padding:10px 0;width:100%;border:0;border-bottom:1px solid var(--line);background:none;text-align:left;color:inherit">
        <span class="ic c-lilac" style="width:34px;height:34px;font-size:17px">${c.e}</span><span><b style="font-size:15px">${esc(c.name)}</b><span class="s">${esc(lv.tier)} · ${esc(nameOf(lv.id))} · ${esc(P.repsLabel(lv.id, lv.reps))}</span></span>
        <span style="display:flex;gap:3px" aria-label="Step ${lv.index+1} of ${lv.count}">${c.levels.map((_,i) => `<i style="width:7px;height:7px;border-radius:50%;background:${i <= lv.index ? 'var(--btn)' : 'var(--line)'};display:block"></i>`).join('')}</span></button>`; }).join('')}
    <p class="note" style="margin:10px 0 0">${skillBlockOn() ? '5-minute skill practice is on: two skills at your level after each warm-up.' : 'The 5-minute skill block is off.'} Tap a skill to change your level.</p></div>`;
}
function skillSheet(k){
  const c = P.CALI[k], lv = P.caliLevel(k), tiers = [...new Set(c.levels.map(l => l.tier))];
  openSheet(`${c.e} ${c.name}`, `<p class="note" style="margin-top:0">Goal: ${esc(c.goal)}. When you can do the target with good form, move up a step. Ready for a different level? Just choose it.</p>
    ${tiers.map(t => `<h3 style="margin:14px 0 6px">${t}</h3><div class="card">${c.levels.map((l,i) => l.tier !== t ? '' : `<div class="prrow"><span><b>${i===lv.index ? '✓ ' : ''}${esc(nameOf(l.id))}</b><span class="s">Target: ${esc(P.repsLabel(l.id, l.reps))} · ${watchLink(l.id)}</span></span>${i===lv.index ? '<span class="chip">Your level</span>' : `<button class="btn soft" type="button" data-setlevel="${k}|${i}" style="padding:7px 12px">${i > lv.index ? 'Move up' : 'Use this'}</button>`}</div>`).join('')}</div>`).join('')}`, b => {
    b.querySelectorAll('[data-setlevel]').forEach(x => x.onclick = () => { const [sk, i] = x.dataset.setlevel.split('|'); const cali = {...(S.cali||{}), [sk]: +i}; S.cali = cali; metaSave({cali}); P.setCaliState(cali, {bar: !!S.hasBar}); render(); skillSheet(sk); toast(`${P.CALI[sk].name}: ${P.CALI[sk].levels[+i].tier} level ✓`); });
  });
}
function skillSettingsSheet(){
  const focus = S.skillFocus && S.skillFocus.length ? S.skillFocus : ['handstand','lsit','push','legs'];
  openSheet('Skill practice settings', `<div class="prrow"><span><b>5-minute skill block in every workout</b><span class="s">Two skills at your level, straight after the warm-up</span></span><button class="btn ${skillBlockOn()?'':'soft'}" type="button" id="skOn">${skillBlockOn() ? 'On' : 'Off'}</button></div>
    <h3 style="margin:16px 0 6px">Skills to practise</h3><div class="chips">${Object.entries(P.CALI).filter(([k,c]) => !c.bar || S.hasBar).map(([k,c]) => `<button class="chip" type="button" data-focus="${k}" aria-pressed="${focus.includes(k)}">${c.e} ${esc(c.name)}</button>`).join('')}</div>
    <h3 style="margin:16px 0 6px">Equipment</h3><div class="prrow"><span><b>I have a pull-up bar</b><span class="s">Adds the pull-up ladder; until then, rows stand in</span></span><button class="btn ${S.hasBar?'':'soft'}" type="button" id="skBar">${S.hasBar ? 'Yes' : 'No'}</button></div>`, b => {
    b.querySelector('#skOn').onclick = () => { S.skillBlock = !skillBlockOn(); metaSave({skillBlock:S.skillBlock}); skillSettingsSheet(); render(); };
    b.querySelector('#skBar').onclick = () => { S.hasBar = !S.hasBar; metaSave({hasBar:S.hasBar}); skillSettingsSheet(); render(); };
    b.querySelectorAll('[data-focus]').forEach(x => x.onclick = () => { let f = new Set(focus); f.has(x.dataset.focus) ? f.delete(x.dataset.focus) : f.add(x.dataset.focus); if(!f.size) return toast('Keep at least one skill.'); S.skillFocus = [...f]; metaSave({skillFocus:S.skillFocus}); skillSettingsSheet(); render(); });
  });
}

/* =====================================================================
   EXERCISE STATS (like Hevy): graphs, personal records, set records, history
   ===================================================================== */
const e1rm = (w, r) => r > 0 ? (r === 1 ? w : w * (1 + r / 30)) : 0;          // Epley estimate
function exHistory(id){
  return logs.filter(l => l.sets && l.sets[id]).sort((a,b) => a.date < b.date ? -1 : 1).map(l => {
    const sets = l.sets[id].map(st => ({w:+st.w || 0, r:+String(st.r).replace(/[^\d.]/g,'') || 0}));
    return {date:l.date, id:l.id, title:l.title, sets,
      heaviest: Math.max(0, ...sets.map(s=>s.w)), one: Math.max(0, ...sets.map(s=>e1rm(s.w, s.r))),
      bestSet: sets.reduce((b,s) => s.w*s.r > b.w*b.r ? s : b, {w:0,r:0}), volume: sets.reduce((t,s) => t + s.w*s.r, 0), reps: sets.reduce((t,s)=>t+s.r,0)};
  });
}
const STAT_MODES = [['heaviest','Heaviest weight','kg'],['one','One rep max','kg'],['bestSetVol','Best set volume','kg'],['volume','Session volume','kg'],['reps','Total reps','']];
let exMode = 'heaviest', exRange = 'year';
function exChart(hist, mode){
  const cut = exRange==='3m' ? P.addDays(TODAY(), -91) : exRange==='year' ? P.addDays(TODAY(), -365) : '0000';
  const pts = hist.filter(h => h.date >= cut).map(h => ({date:h.date, v: mode==='bestSetVol' ? h.bestSet.w*h.bestSet.r : h[mode]})).filter(p => p.v > 0);
  if(pts.length < 2) return `<p class="note" style="margin:14px 0">${pts.length ? 'One session so far: the graph appears after the next one.' : 'No sessions in this range yet.'}</p>`;
  const W = 340, H = 190, L = 40, B = 24, vs = pts.map(p=>p.v), lo = Math.min(...vs), hi = Math.max(...vs), pad = (hi-lo)*0.15 || hi*0.1 || 1, y0 = lo - pad, y1 = hi + pad;
  const t0 = P.parse(pts[0].date).getTime(), t1 = P.parse(pts[pts.length-1].date).getTime() || t0+1;
  const X = d => L + (P.parse(d).getTime()-t0)/((t1-t0)||1)*(W-L-10), Y = v => 10 + (1-(v-y0)/(y1-y0))*(H-B-10);
  const fmt = v => (Math.round(v*10)/10) + (STAT_MODES.find(m=>m[0]===mode)[2] ? ' kg' : '');
  const best = pts.reduce((b,p) => p.v >= b.v ? p : b, pts[0]);
  const ticks = [0, Math.floor(pts.length/2), pts.length-1].map(i => pts[i]);
  return `<p style="margin:12px 0 4px"><b style="font-size:24px">${fmt(pts[pts.length-1].v)}</b> <span class="note">latest · best ${fmt(best.v)} on ${esc(niceDate(best.date))}</span></p>
    <svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(STAT_MODES.find(m=>m[0]===mode)[1])} over time">
    ${[0,0.5,1].map(f => { const v = y0 + (y1-y0)*(1-f), yy = 10 + f*(H-B-10); return `<line x1="${L}" x2="${W-6}" y1="${yy}" y2="${yy}" stroke="var(--line)"/><text x="${L-6}" y="${yy+4}" font-size="10" text-anchor="end" fill="var(--muted)">${Math.round(v)}</text>`; }).join('')}
    <polyline points="${pts.map(p => X(p.date)+','+Y(p.v)).join(' ')}" fill="none" stroke="var(--blue)" stroke-width="2.5" stroke-linejoin="round"/>
    ${pts.map(p => `<circle cx="${X(p.date)}" cy="${Y(p.v)}" r="${p===best?5:3.5}" fill="${p===best?'var(--blue)':'var(--card)'}" stroke="var(--blue)" stroke-width="2"/>`).join('')}
    ${ticks.map((p,i) => `<text x="${X(p.date)}" y="${H-6}" font-size="10" text-anchor="${i===0?'start':i===2?'end':'middle'}" fill="var(--muted)">${esc(niceDate(p.date, true))}</text>`).join('')}</svg>`;
}
function niceDate(d, short){ const dt = P.parse(d); return `${dt.getDate()} ${F.MONTHS[dt.getMonth()].slice(0,3)}${short ? '' : ' ' + String(dt.getFullYear()).slice(2)}`; }
let exBack = null;   // where "← Back" goes from an exercise's history (the day or the overview)
const backBtn = () => exBack ? `<button class="btn soft" type="button" data-exback style="margin:0 0 10px">← ${esc(exBack.label)}</button>` : '';
function bindBack(b){ const k = b.querySelector('[data-exback]'); if(k) k.onclick = () => { const f = exBack.go; exBack = null; f(); }; }
function exStatsSheet(id, tab='summary'){
  const ex = P.EX[id] || {n:id}, hist = exHistory(id);
  if(!hist.length){ openSheet(ex.n, `${backBtn()}<p class="note" style="margin-top:0">No sets logged for this one yet. Your weights will show here after your first go.</p><p>${esc(P.gear(id))}</p>${muscleBlock([id], 150)}<p style="margin-top:10px">${watchLink(id)}</p>`, bindBack); return; }
  const all = hist.flatMap(h => h.sets.map(s => ({...s, date:h.date})));
  const heavy = all.reduce((b,s) => s.w > b.w || (s.w===b.w && s.r>b.r) ? s : b, all[0]);
  const one = all.reduce((b,s) => e1rm(s.w,s.r) > e1rm(b.w,b.r) ? s : b, all[0]);
  const bsv = all.reduce((b,s) => s.w*s.r > b.w*b.r ? s : b, all[0]);
  const bses = hist.reduce((b,h) => h.volume > b.volume ? h : b, hist[0]);
  // best weight for each number of reps
  const byReps = {}; all.forEach(s => { if(s.r>0 && s.r<=20 && s.w>0 && (!byReps[s.r] || s.w > byReps[s.r].w)) byReps[s.r] = s; });
  const tabs = `<div class="chips" role="tablist" style="margin:4px 0 6px">${[['summary','Summary'],['history','History'],['how','How to']].map(([k,l])=>`<button class="chip" type="button" role="tab" data-extab="${k}" aria-pressed="${tab===k}">${l}</button>`).join('')}</div>`;
  let body = '';
  if(tab==='summary') body = `<div class="chips" role="group" aria-label="Time range">${[['3m','3 months'],['year','Year'],['all','All time']].map(([k,l])=>`<button class="chip" type="button" data-exrange="${k}" aria-pressed="${exRange===k}">${l}</button>`).join('')}</div>
    ${exChart(hist, exMode)}
    <div class="chips" role="group" aria-label="What to graph" style="margin-top:6px">${STAT_MODES.map(([k,l])=>`<button class="chip" type="button" data-exmode="${k}" aria-pressed="${exMode===k}">${l}</button>`).join('')}</div>
    <h3 style="margin:18px 0 6px">🏅 Personal records</h3><div class="card">
      ${[['Heaviest weight', `${heavy.w} kg${heavy.r?` × ${heavy.r}`:''}`, heavy.date], ['Best one rep max (estimated)', `${Math.round(e1rm(one.w,one.r)*10)/10} kg`, one.date], ['Best set volume', `${bsv.w} kg × ${bsv.r}`, bsv.date], ['Best session volume', `${Math.round(bses.volume)} kg`, bses.date], ['Sessions logged', String(hist.length), '']].map(([k,v,d])=>`<div class="prrow"><span><b style="font-size:15px">${k}</b>${d?`<span class="s">${esc(niceDate(d))}</span>`:''}</span><b style="color:var(--blue)">${v}</b></div>`).join('')}</div>
    ${Object.keys(byReps).length ? `<details class="card" style="margin-top:10px"><summary style="font-weight:800;cursor:pointer;padding:8px 0">Set records (best weight for each rep count)</summary>${Object.keys(byReps).map(Number).sort((a,b)=>a-b).map(r=>`<div class="prrow"><span><b>${r} rep${r===1?'':'s'}</b><span class="s">${esc(niceDate(byReps[r].date))}</span></span><b>${byReps[r].w} kg</b></div>`).join('')}</details>` : ''}
    <p class="note" style="margin-top:10px">One rep max is estimated from your sets (Epley formula), so you never need to test a true max. Dumbbell weights are per dumbbell, as you log them.</p>`;
  if(tab==='history') body = hist.slice().reverse().map(h => `<div class="card" style="margin-top:8px"><b>${esc(niceDate(h.date))}</b> <span class="note">${esc(h.title||'')}</span>${h.sets.map((s,i)=>`<div class="prrow"><span class="note" style="width:22px">${i+1}</span><span>${s.w?`<b>${s.w} kg</b> × `:''}${s.r} reps</span><span class="note">${s.w&&s.r?`1RM ~${Math.round(e1rm(s.w,s.r))}`:''}</span></div>`).join('')}</div>`).join('');
  if(tab==='how') body = `<p>${esc(ex.n)}${P.gear ? ` · ${esc(P.gear(id))}` : ''}</p>${muscleBlock([id], 150)}<p style="margin-top:10px">${watchLink(id)}</p>`;
  openSheet(ex.n, backBtn() + tabs + body, b => {
    bindBack(b);
    b.querySelectorAll('[data-extab]').forEach(x => x.onclick = () => exStatsSheet(id, x.dataset.extab));
    b.querySelectorAll('[data-exmode]').forEach(x => x.onclick = () => { exMode = x.dataset.exmode; exStatsSheet(id, 'summary'); });
    b.querySelectorAll('[data-exrange]').forEach(x => x.onclick = () => { exRange = x.dataset.exrange; exStatsSheet(id, 'summary'); });
  });
}
function allExercisesSheet(){
  const ids = [...new Set(logs.filter(l=>l.sets).flatMap(l => Object.keys(l.sets)))].map(id => ({id, h:exHistory(id)})).filter(x=>x.h.length).sort((a,b) => b.h[b.h.length-1].date.localeCompare(a.h[a.h.length-1].date));
  openSheet('📈 Your exercises', ids.length ? `<div class="card">${ids.map(({id,h}) => `<button type="button" class="item" data-exstats="${id}" style="padding:9px 0;width:100%;border:0;border-bottom:1px solid var(--line);background:none;text-align:left;color:inherit"><span><b style="font-size:15px">${esc((P.EX[id]||{n:id}).n)}</b><span class="s">${h.length} session${h.length===1?'':'s'} · last ${esc(niceDate(h[h.length-1].date))}</span></span><b>${Math.max(...h.map(x=>x.heaviest))||'–'} kg ›</b></button>`).join('')}</div>` : '<p class="empty">Log a workout with weights to see your exercises here.</p>');
}

/* ---------- Improvement charts on the Progress tab ---------- */
function miniLine(vals, w=84, h=28){
  if(vals.length < 2) return '';
  const lo = Math.min(...vals), hi = Math.max(...vals), r = (hi-lo) || 1;
  const pts = vals.map((v,i) => `${(i/(vals.length-1))*(w-4)+2},${h-3-((v-lo)/r)*(h-6)}`).join(' ');
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="var(--blue)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
function trendChart(pts, fmt, lowerIsBetter){
  if(pts.length < 2) return `<p class="note" style="margin:10px 0">${pts.length ? 'One so far: the chart appears after the next one.' : 'Nothing logged yet.'}</p>`;
  const W = 340, H = 170, L = 40, B = 22, vs = pts.map(p=>p.v), lo = Math.min(...vs), hi = Math.max(...vs), pad = (hi-lo)*0.15 || hi*0.1 || 1, y0 = lo-pad, y1 = hi+pad;
  const t0 = P.parse(pts[0].date).getTime(), t1 = P.parse(pts[pts.length-1].date).getTime();
  const X = d => L + (P.parse(d).getTime()-t0)/((t1-t0)||1)*(W-L-10), Y = v => 8 + (1-(v-y0)/(y1-y0))*(H-B-8);
  const best = pts.reduce((b,p) => (lowerIsBetter ? p.v <= b.v : p.v >= b.v) ? p : b, pts[0]);
  const ticks = [0, Math.floor(pts.length/2), pts.length-1].map(i => pts[i]);
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Progress chart">${[0,0.5,1].map(f => { const v = y0+(y1-y0)*(1-f), yy = 8+f*(H-B-8); return `<line x1="${L}" x2="${W-6}" y1="${yy}" y2="${yy}" stroke="var(--line)"/><text x="${L-6}" y="${yy+4}" font-size="10" text-anchor="end" fill="var(--muted)">${esc(fmt(v,true))}</text>`; }).join('')}
    <polyline points="${pts.map(p => X(p.date)+','+Y(p.v)).join(' ')}" fill="none" stroke="var(--blue)" stroke-width="2.5" stroke-linejoin="round"/>
    ${pts.map(p => `<circle cx="${X(p.date)}" cy="${Y(p.v)}" r="${p===best?5:3}" fill="${p===best?'var(--blue)':'var(--card)'}" stroke="var(--blue)" stroke-width="2"/>`).join('')}
    ${ticks.map((p,i) => `<text x="${X(p.date)}" y="${H-5}" font-size="10" text-anchor="${i===0?'start':i===2?'end':'middle'}" fill="var(--muted)">${esc(niceDate(p.date, true))}</text>`).join('')}</svg>`;
}
let runMode = 'km';
function runningHTML(){
  const runs = logs.filter(l => l.kind==='run' && +l.km > 0).sort((a,b)=>a.date<b.date?-1:1);
  if(!runs.length) return '';
  const paced = runs.filter(r => +r.mins > 0).map(r => ({...r, pace: r.mins / r.km}));
  const fmtPace = p => `${Math.floor(p)}:${String(Math.round((p%1)*60)).padStart(2,'0')}`;
  const pts = runMode==='km' ? runs.map(r => ({date:r.date, v:+r.km})) : paced.map(r => ({date:r.date, v:r.pace}));
  const longest = runs.reduce((b,r) => +r.km > +b.km ? r : b, runs[0]);
  const fast = paced.filter(r => r.km >= 2).reduce((b,r) => !b || r.pace < b.pace ? r : b, null);
  const five = paced.filter(r => r.km >= 5).reduce((b,r) => !b || r.pace < b.pace ? r : b, null);
  return `<h2>Running 🏃‍♀️</h2><div class="card">
    <div class="chips" role="group" aria-label="Running chart">${[['km','Distance'],['pace','Pace']].map(([k,l])=>`<button class="chip" type="button" data-runmode="${k}" aria-pressed="${runMode===k}">${l}</button>`).join('')}</div>
    ${trendChart(pts, runMode==='km' ? (v,ax) => ax ? (Math.round(v*10)/10)+'' : v+' km' : (v) => fmtPace(v), runMode==='pace')}
    ${runMode==='pace' ? '<p class="note" style="margin:0">Minutes per km: lower is faster.</p>' : ''}
    <div class="prrow"><span><b>Longest run</b><span class="s">${esc(niceDate(longest.date))}</span></span><b style="color:var(--blue)">${longest.km} km</b></div>
    ${fast ? `<div class="prrow"><span><b>Fastest pace</b><span class="s">${fast.km} km · ${esc(niceDate(fast.date))}</span></span><b style="color:var(--blue)">${fmtPace(fast.pace)} /km</b></div>` : ''}
    ${five ? `<div class="prrow"><span><b>Best 5 km time (estimated)</b><span class="s">from your ${five.km} km run · ${esc(niceDate(five.date))}</span></span><b style="color:var(--blue)">${fmtPace(five.pace*5)}</b></div>` : ''}
    <div class="prrow"><span><b>Runs logged</b></span><b>${runs.length} · ${Math.round(runs.reduce((t,r)=>t + +r.km, 0)*10)/10} km total</b></div></div>`;
}
function consistencyHTML(){
  const weeks = []; for(let i=11; i>=0; i--) weeks.push(P.addDays(P.monday(TODAY()), -7*i));
  const counts = weeks.map(w => logs.filter(l => l.date >= w && l.date < P.addDays(w,7) && l.kind!=='test').length), max = Math.max(1, ...counts);
  const avg = Math.round(counts.slice(0,-1).reduce((a,b)=>a+b,0) / 11 * 10) / 10;
  return `<h2>Consistency 📅</h2><div class="card"><div style="display:flex;align-items:flex-end;gap:4px;height:90px">${counts.map((c,i)=>`<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:3px"><span class="note" style="font-size:10px">${c||''}</span><i style="display:block;width:100%;border-radius:6px;height:${Math.max(4, c/max*60)}px;background:${i===11?'var(--blue)':'var(--line)'}"></i></div>`).join('')}</div>
    <p class="note" style="margin:8px 0 0">Workouts each week for the last 12 weeks (this week in blue) · average ${avg} a week</p></div>`;
}

/* =====================================================================
   FITNESS TEST DAY (every 6 weeks, private)
   ===================================================================== */
const TESTS = [
  {k:'balanceL', n:'Balance: left leg', e:'🦩', u:'s', kind:'hold', cap:60, how:'Stand on your left leg with the other foot lifted behind you and your arms by your sides. Tap Start as you lift and Stop when your foot touches down (up to 60 seconds).', goal:30, goalNote:'10 s is the research cut-off; aim to build to 30 s'},
  {k:'balanceR', n:'Balance: right leg', e:'🦩', u:'s', kind:'hold', cap:60, how:'Same again on your right leg.', goal:30, goalNote:'10 s is the research cut-off; aim to build to 30 s'},
  {k:'srt', n:'Sitting-rising test', e:'🧘‍♀️', u:'/10', kind:'score', how:'From standing, sit down cross-legged on the floor, then stand back up. Start at 10, take off 1 for each hand, forearm, knee or side of leg you use for support, and ½ for any wobble. Take your best of two tries.', goal:8, goalNote:'8–10 is a great score'},
  {k:'pushups', n:'Push-ups', e:'💪', u:'reps', kind:'count', how:'As many good push-ups as you can in one go, without resting. Choose full or kneeling, and use the same type next time so you can compare.'},
  {k:'plank', n:'Plank hold', e:'🧱', u:'s', kind:'hold', how:'Forearm plank, in a straight line from head to heels. Stop when your hips drop or you need to rest.'},
  {k:'wallsit', n:'Wall sit', e:'🪑', u:'s', kind:'hold', how:'Back flat against a wall, thighs parallel to the floor, knees over your ankles. Stop when you need to stand.'},
  {k:'carry', n:'Farmer’s carry', e:'🧳', u:'s', kind:'carry', how:'Hold a dumbbell in each hand and walk tall (or stand still) until your grip gives out. Use the same weights each test to compare, or go heavier as you get stronger.'},
  {k:'cardio', n:'12-minute run or walk', e:'🏃‍♀️', u:'km', kind:'distance', optional:true, how:'Optional: run or walk briskly as far as you can in 12 minutes, then enter the distance from your watch or phone. Fine to skip today and do it on a run day.'}
];
const testDay = () => (S.schedule && S.schedule.test !== undefined) ? S.schedule.test : 6;   // Sunday
function nextTestDue(){
  const last = tests.length ? tests[tests.length-1].date : null;
  let d = last ? P.addDays(last, 42) : TODAY();
  for(let i=0; i<7 && P.dow(d)!==testDay(); i++) d = P.addDays(d, 1);
  return d;
}
const testDue = () => TODAY() >= nextTestDue();
const lastBW = () => { const w = series('weight'); return w.length ? w[w.length-1].v : null; };
const fmtSecs = s => s >= 60 ? `${Math.floor(s/60)}:${String(Math.round(s%60)).padStart(2,'0')}` : `${Math.round(s)} s`;
function showVal(t, v, row){
  if(v === undefined || v === null || v === '') return '–';
  if(t.kind==='hold' || t.kind==='carry') return fmtSecs(v) + (t.kind==='carry' && row && row.carryKg ? ` · 2 × ${row.carryKg} kg` : '');
  if(t.kind==='count') return v + (row && row.pushType==='knees' ? ' (kneeling)' : '');
  return v + ' ' + t.u;
}
// Compare a result with the test before (carry: only with the same weights; push-ups: the same type)
function compare(t, row, prev){
  if(!prev || row[t.k]==null || prev[t.k]==null) return '';
  if(t.k==='pushups' && (row.pushType||'full') !== (prev.pushType||'full')) return '';
  if(t.k==='carry' && +row.carryKg !== +prev.carryKg) return +row.carryKg > +prev.carryKg ? '⬆️ heavier weights' : '';
  const d = +row[t.k] - +prev[t.k]; if(Math.abs(d) < 0.01) return '= same';
  const txt = (t.kind==='hold'||t.kind==='carry') ? `${Math.round(Math.abs(d))} s` : t.kind==='distance' ? `${Math.round(Math.abs(d)*100)/100} km` : String(Math.abs(d));
  return d > 0 ? `🎉 +${txt}` : `−${txt}`;
}
const isPB = (t, row) => row[t.k]!=null && tests.filter(x=>x.id!==row.id && x[t.k]!=null && (t.k!=='carry' || +x.carryKg===+row.carryKg)).every(x => +row[t.k] > +x[t.k]) && tests.some(x=>x.id!==row.id && x[t.k]!=null);
let TT = null, ttTimer = null;
function startTests(){ TT = {i:-1, res:{}, pushType:(tests.length && tests[tests.length-1].pushType) || 'full', carryKg:(tests.length && tests[tests.length-1].carryKg) || '', started:Date.now()}; testStep(); }
function testStep(){
  clearInterval(ttTimer);
  if(TT.i < 0) return openSheet('🏆 Fitness test day', `<p>Eight quick tests, about 25 minutes. Do them in order, have a rest between each, and write down your best effort.</p>
    <div class="card" style="margin:10px 0"><b>Warm up first (5 minutes)</b><p class="note" style="color:var(--ink);margin:6px 0 0">March on the spot, 10 squats, 10 arm circles each way, 5 slow push-ups, and a few leg swings.</p></div>
    ${tests.length ? `<p class="note">Last test: ${esc(tests[tests.length-1].date)}. Try to match the conditions (same time of day, same shoes).</p>` : '<p class="note">This is your first test, so it’s your starting point. No pressure: it’s just you against you from here.</p>'}
    <button class="btn wide" id="ttGo" type="button" style="margin-top:12px;padding:15px">Let’s go ▶</button>`, b => { b.querySelector('#ttGo').onclick = () => { TT.i = 0; testStep(); }; });
  if(TT.i >= TESTS.length) return testResults();
  const t = TESTS[TT.i], prev = tests.length ? tests[tests.length-1] : null, cur = TT.res[t.k];
  let ctl = '';
  if(t.kind==='hold' || t.kind==='carry') ctl = `${t.kind==='carry' ? `<label class="l" for="tt-kg">Weight in each hand (kg)</label><input class="f" id="tt-kg" inputmode="decimal" value="${esc(TT.carryKg)}" placeholder="e.g. 12">${lastBW() ? `<p class="note" id="tt-pct"></p>` : ''}` : ''}
    <div class="clock" id="tt-clk" style="text-align:center;margin:12px 0">${cur!=null ? fmtSecs(cur) : '0 s'}</div>
    <div class="row" style="justify-content:center"><button class="btn" id="tt-sw" type="button">▶ Start</button></div>`;
  if(t.kind==='score') ctl = `<div class="row" style="justify-content:center;align-items:center;gap:14px;margin:14px 0"><button class="btn soft" id="tt-m" type="button" aria-label="Half a point less">−</button><span class="clock" id="tt-v" style="margin:0">${cur!=null ? cur : 10}</span><button class="btn soft" id="tt-p" type="button" aria-label="Half a point more">+</button></div>`;
  if(t.kind==='count') ctl = `<div class="chips" role="group" aria-label="Push-up type" style="justify-content:center;margin-top:10px"><button class="chip" type="button" data-pt="full" aria-pressed="${TT.pushType==='full'}">Full</button><button class="chip" type="button" data-pt="knees" aria-pressed="${TT.pushType==='knees'}">Kneeling</button></div>
    <div class="row" style="justify-content:center;align-items:center;gap:14px;margin:14px 0"><button class="btn soft" id="tt-m" type="button" aria-label="One less">−</button><span class="clock" id="tt-v" style="margin:0">${cur!=null ? cur : 0}</span><button class="btn soft" id="tt-p" type="button" aria-label="One more">+</button></div>`;
  if(t.kind==='distance') ctl = `<label class="l" for="tt-km">Distance (km)</label><input class="f" id="tt-km" inputmode="decimal" value="${cur!=null ? cur : ''}" placeholder="e.g. 1.6">`;
  openSheet(`${t.e} ${t.n}`, `<p class="note">Test ${TT.i+1} of ${TESTS.length}</p><p>${esc(t.how)}</p>
    ${prev && prev[t.k]!=null ? `<p class="note" style="color:var(--ink)">Last time: <b>${esc(showVal(t, prev[t.k], prev))}</b></p>` : ''}${t.goalNote ? `<p class="note">🎯 ${esc(t.goalNote)}</p>` : ''}
    ${ctl}
    <div class="row" style="justify-content:space-between;margin-top:16px"><button class="btn soft" id="tt-back" type="button">← Back</button><button class="btn soft" id="tt-skip" type="button">Skip</button><button class="btn" id="tt-next" type="button">${TT.i===TESTS.length-1 ? 'See my results 🏆' : 'Next →'}</button></div>`, b => {
    const val = b.querySelector('#tt-v');
    const step = t.kind==='score' ? 0.5 : 1, max = t.kind==='score' ? 10 : 999;
    if(val){ const setV = v => { v = Math.max(0, Math.min(max, v)); val.textContent = v; TT.res[t.k] = v; };
      if(TT.res[t.k]==null && t.kind==='score') TT.res[t.k] = 10;
      b.querySelector('#tt-m').onclick = () => setV(+val.textContent - step); b.querySelector('#tt-p').onclick = () => setV(+val.textContent + step); }
    b.querySelectorAll('[data-pt]').forEach(c => c.onclick = () => { TT.pushType = c.dataset.pt; b.querySelectorAll('[data-pt]').forEach(x=>x.setAttribute('aria-pressed', String(x===c))); });
    const kg = b.querySelector('#tt-kg'), pct = b.querySelector('#tt-pct');
    const showPct = () => { if(pct && kg){ const k = +String(kg.value).replace(',','.'); pct.textContent = k ? `That’s ${Math.round(k*2/lastBW()*100)}% of your body weight (${lastBW()} kg). The popular benchmark is 75% for a minute.` : ''; } };
    if(kg){ kg.oninput = () => { TT.carryKg = kg.value; showPct(); }; showPct(); }
    const sw = b.querySelector('#tt-sw');
    if(sw){ let start = null; const clk = b.querySelector('#tt-clk');
      sw.onclick = () => {
        if(start === null){ start = Date.now(); sw.textContent = '■ Stop'; beep(true);
          ttTimer = setInterval(() => { const s = (Date.now()-start)/1000; clk.textContent = fmtSecs(s); if(t.cap && s >= t.cap){ sw.click(); } }, 200); }
        else { clearInterval(ttTimer); const s = Math.min(t.cap||9999, Math.round((Date.now()-start)/1000)); TT.res[t.k] = s; clk.textContent = fmtSecs(s); start = null; sw.textContent = '↻ Redo'; if(navigator.vibrate) navigator.vibrate(60); }
      }; }
    const km = b.querySelector('#tt-km'); if(km) km.oninput = () => { const v = +String(km.value).replace(',','.'); if(v > 0) TT.res[t.k] = v; else delete TT.res[t.k]; };
    b.querySelector('#tt-back').onclick = () => { TT.i = Math.max(-1, TT.i-1); testStep(); };
    b.querySelector('#tt-skip').onclick = () => { delete TT.res[t.k]; TT.i++; testStep(); };
    b.querySelector('#tt-next').onclick = () => { if(t.kind==='carry' && TT.res.carry!=null && !(+String(TT.carryKg).replace(',','.') > 0)){ toast('Add the weight in each hand first.'); return; } TT.i++; testStep(); };
  });
}
function testResults(){
  const row = {id:TODAY(), date:TODAY(), ...TT.res, pushType:TT.pushType}, prev = tests.filter(x=>x.date<row.date).pop();
  if(TT.res.carry!=null) row.carryKg = +String(TT.carryKg).replace(',','.');
  if(lastBW()) row.bw = lastBW();
  const done = TESTS.filter(t => row[t.k]!=null);
  if(!done.length){ closeSheet(); toast('No results recorded.'); return; }
  F.put('~move_tests', row).catch(()=>toast('Saved on this phone. It will sync when you’re back online.'));
  saveLog({kind:'test', title:'Fitness test', mins: Math.max(10, Math.round((Date.now()-TT.started)/60000))});
  const wins = done.filter(t => /🎉|⬆️/.test(compare(t,row,prev))).length, pbs = done.filter(t => isPB(t,row)).length;
  say('Workout complete! Amazing work.');
  openSheet('🏆 Your results', `<div class="tint c-lime" style="text-align:center"><p class="big" style="margin:0">${prev ? (wins ? `${wins} improvement${wins===1?'':'s'}! 🎉` : 'Test complete ✓') : 'Your starting point is set! 🌱'}</p><p class="note" style="color:var(--ink);margin:6px 0 0">${prev ? `Compared with ${esc(prev.date)}${pbs?` · ${pbs} new personal best${pbs===1?'':'s'} 🏆`:''}` : 'Next time, you’ll see exactly how far you’ve come.'}</p></div>
    <div class="card" style="margin-top:12px">${done.map(t=>`<div class="item" style="padding:9px 0"><span class="ic c-sky" style="width:36px;height:36px">${t.e}</span><span><b>${esc(t.n)}</b><span class="s">${esc(showVal(t,row[t.k],row))}${t.k==='carry'&&row.bw&&row.carryKg?` · ${Math.round(row.carryKg*2/row.bw*100)}% of body weight`:''}</span></span><span class="note" style="font-weight:800;color:var(--ink)">${isPB(t,row)?'🏆 ':''}${esc(compare(t,row,prev))}</span></div>`).join('')}</div>
    <p class="note" style="margin-top:10px">Next test: ${esc(P.addDays(row.date, 42))} or the next ${P.DAY_NAMES[testDay()]} after. Your graphs are in Progress.</p>
    <button class="btn wide" id="tt-done" type="button" style="margin-top:12px">Done</button>`, b => { b.querySelector('#tt-done').onclick = () => { closeSheet(); go('progress'); }; });
  TT = null;
}
function testsHTML(){
  const due = nextTestDue();
  const cards = TESTS.map(t => { const pts = tests.filter(r => r[t.k]!=null).map(r => ({date:r.date, v:+r[t.k]}));
    if(!pts.length) return '';
    const last = tests.filter(r=>r[t.k]!=null).pop(), best = Math.max(...pts.map(p=>p.v));
    return `<div class="tint c-peach"><span class="note" style="color:var(--ink);font-weight:700">${t.e} ${esc(t.n)}</span><p class="big" style="margin:4px 0 0;font-size:24px">${esc(showVal(t, last[t.k], last))}</p>${pts.length>1 ? barChart(pts, t) : ''}<span class="note">${pts.length>1 ? `Best: ${esc(showVal(t,best,null))}` : 'First result'}${t.goal ? ` · goal ${t.goal}${t.u==='/10'?'':' '+t.u}` : ''}</span></div>`; }).join('');
  return `<h2>Fitness tests 🏆</h2>
    <div class="tint c-lime" style="display:flex;justify-content:space-between;align-items:center;gap:10px"><div><b>${tests.length ? (testDue() ? 'Your next test is due!' : 'Next test') : 'Take your first test'}</b><p class="note" style="margin:2px 0 0;color:var(--ink)">${tests.length ? (testDue() ? 'Whenever suits you this week.' : esc(due)) : 'Sets your starting point. Then every 6 weeks.'}</p></div><button class="btn" type="button" data-starttest="1">${testDue()||!tests.length ? 'Start ▶' : 'Test now'}</button></div>
    ${cards ? `<div class="grid2" style="margin-top:10px">${cards}</div>` : ''}`;
}
// Bars for each test date: easy to see progress at a glance
function barChart(pts, t){
  const w = 150, h = 54, max = Math.max(...pts.map(p=>p.v), t.goal||0) || 1, n = pts.slice(-6), bw = Math.min(22, (w-8)/n.length - 6);
  const gy = t.goal ? h-12-(t.goal/max)*(h-18) : null;
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" aria-hidden="true">${gy!==null?`<line x1="0" x2="${w}" y1="${gy}" y2="${gy}" stroke="var(--ink)" stroke-dasharray="3 3" stroke-opacity=".4"/>`:''}${n.map((p,i)=>{ const bh = Math.max(3,(p.v/max)*(h-18)), x = 4 + i*((w-8)/n.length) + 3; return `<rect x="${x}" y="${h-12-bh}" width="${bw}" height="${bh}" rx="4" fill="${i===n.length-1?'var(--blue)':'var(--muted)'}" fill-opacity="${i===n.length-1?1:.45}"/>`; }).join('')}</svg>`;
}

/* =====================================================================
   BODY AND HEALTH (private)
   ===================================================================== */
const METRICS = [
  {k:'weight', n:'Weight', u:'kg', step:0.1, e:'⚖️', down:true},
  {k:'waist', n:'Waist', u:'cm', step:0.5, e:'📏', down:true},
  {k:'hips', n:'Hips', u:'cm', step:0.5, e:'📏'},
  {k:'chest', n:'Chest', u:'cm', step:0.5, e:'📏'},
  {k:'thigh', n:'Thigh', u:'cm', step:0.5, e:'📏'},
  {k:'arm', n:'Arm', u:'cm', step:0.5, e:'💪'},
  {k:'bodyfat', n:'Body fat', u:'%', step:0.1, e:'📊', down:true},
  {k:'rhr', n:'Resting heart rate', u:'bpm', step:1, e:'❤️', down:true},
  {k:'sleep', n:'Sleep', u:'hours', step:0.25, e:'😴'},
  {k:'steps', n:'Steps', u:'', step:100, e:'👟'}
];
const metricOn = () => S.metricsOn || ['weight','waist'];
const series = k => metrics.filter(m => m[k] !== undefined && m[k] !== null && m[k] !== '').map(m => ({date:m.date, v:+m[k]}));
const fmtV = (v, mt) => mt.k==='steps' ? Math.round(v).toLocaleString('en-AU') : (Math.round(v*10)/10).toString();
function sparkline(pts, w=150, h=44){
  if(pts.length < 2) return '';
  const vs = pts.map(p=>p.v), lo = Math.min(...vs), hi = Math.max(...vs), r = hi-lo || 1;
  const xy = pts.map((p,i) => [i/(pts.length-1)*(w-6)+3, h-4-((p.v-lo)/r)*(h-8)]);
  // a 7-entry rolling average shows the trend under day-to-day ups and downs
  const avg = pts.map((p,i) => { const sl = vs.slice(Math.max(0,i-6), i+1); return sl.reduce((a,b)=>a+b,0)/sl.length; });
  const axy = avg.map((v,i) => [xy[i][0], h-4-((v-lo)/r)*(h-8)]);
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" aria-hidden="true"><polyline points="${xy.map(p=>p.join(',')).join(' ')}" fill="none" stroke="var(--muted)" stroke-width="1.5" stroke-opacity=".45"/><polyline points="${axy.map(p=>p.join(',')).join(' ')}" fill="none" stroke="var(--blue)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
function healthHTML(){
  const on = METRICS.filter(m => metricOn().includes(m.k));
  const cards = on.map(mt => { const pts = series(mt.k), last = pts[pts.length-1], first = pts[0];
    const ago = pts.filter(p => p.date <= P.addDays(TODAY(), -28)).pop();
    const ch = (a,b) => { const d = b.v - a.v; return (d>0?'+':'') + fmtV(d, mt) + (mt.u?' '+mt.u:''); };
    return `<button type="button" class="tint c-sky" data-metric="${mt.k}" style="border:0;text-align:left;width:100%"><span class="note" style="color:var(--ink);font-weight:700">${mt.e} ${esc(mt.n)}</span>
      <p class="big" style="margin:4px 0 0">${last ? fmtV(last.v, mt) + (mt.u ? ` <span style="font-size:15px">${mt.u}</span>` : '') : '–'}</p>
      ${sparkline(pts.slice(-30))}
      <span class="note">${last ? (ago ? `4 weeks: ${ch(ago,last)}` : first && first!==last ? `Since start: ${ch(first,last)}` : `Logged ${esc(last.date)}`) : 'Tap to add'}</span></button>`; }).join('');
  return `<h2>Body & health <small><button class="link" style="border:0;background:none;padding:0" id="mChoose" type="button">Choose what to track</button></small></h2>
    <div class="grid2">${cards || '<p class="empty">Nothing chosen yet.</p>'}</div>
    <button class="btn line wide" id="mAdd" type="button" style="margin-top:10px">➕ Add measurements</button>
    <p class="note" style="margin-top:8px">🔒 Private to you. The blue line is a rolling average: weight naturally goes up and down by a kilo or two day to day, so the trend matters more than any single reading.</p>`;
}
function metricSheet(k){
  const mt = METRICS.find(m=>m.k===k), pts = series(k);
  const w = 320, h = 160, vs = pts.map(p=>p.v), lo = Math.min(...vs), hi = Math.max(...vs), r = (hi-lo) || 1;
  const chart = pts.length > 1 ? `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${esc(mt.n)} over time">${[0,0.5,1].map(f=>`<line x1="0" x2="${w}" y1="${8+f*(h-28)}" y2="${8+f*(h-28)}" stroke="var(--line)"/><text x="2" y="${6+f*(h-28)}" font-size="10" fill="var(--muted)">${fmtV(hi - f*r, mt)}</text>`).join('')}
    ${sparkline(pts, w, h-20).replace('<svg ', '<svg x="0" y="4" ')}<text x="2" y="${h-4}" font-size="10" fill="var(--muted)">${esc(pts[0].date)}</text><text x="${w-2}" y="${h-4}" font-size="10" fill="var(--muted)" text-anchor="end">${esc(pts[pts.length-1].date)}</text></svg>` : '<p class="note">Add a couple of entries to see a chart.</p>';
  openSheet(`${mt.e} ${mt.n}`, `${chart}<button class="btn wide" id="mAdd2" type="button" style="margin:12px 0">➕ Add ${esc(mt.n.toLowerCase())}</button>
    <div class="card">${pts.slice().reverse().map(p=>`<div class="item" style="padding:8px 0"><span class="ic c-sky" style="width:32px;height:32px;font-size:14px">${mt.e}</span><span><b>${fmtV(p.v, mt)} ${mt.u}</b><span class="s">${esc(p.date)}</span></span><button class="btn soft" type="button" data-mdel="${esc(p.date)}">Remove</button></div>`).join('') || '<p class="empty">No entries yet.</p>'}</div>`, body => {
    body.querySelector('#mAdd2').onclick = () => addMetricsSheet([k]);
    body.querySelectorAll('[data-mdel]').forEach(b => b.onclick = async () => { await F.patch('~move_metrics', b.dataset.mdel, {[k]: null}); metricSheet(k); });
  });
}
function addMetricsSheet(only){
  const list = METRICS.filter(m => (only || metricOn()).includes(m.k));
  const todayRow = metrics.find(m => m.date===TODAY()) || {};
  openSheet('Add measurements', `<label class="l" for="m-date">Date</label><input class="f" id="m-date" type="date" value="${TODAY()}" max="${TODAY()}">
    <div class="grid2">${list.map(mt=>`<div><label class="l" for="m-${mt.k}">${mt.e} ${esc(mt.n)}${mt.u?` (${mt.u})`:''}</label><input class="f" id="m-${mt.k}" inputmode="decimal" placeholder="${mt.k==='weight'?'e.g. 64.5':''}" value="${todayRow[mt.k]!=null && todayRow[mt.k]!=='' ? todayRow[mt.k] : ''}"></div>`).join('')}</div>
    <p class="note" style="margin-top:8px">Fill in whatever you measured. Leave the rest blank.</p>
    <button class="btn wide" id="m-save" type="button" style="margin-top:14px;padding:15px">Save</button>`, body => {
    body.querySelector('#m-save').onclick = () => {
      const date = body.querySelector('#m-date').value || TODAY(), row = {id:date, date};
      list.forEach(mt => { const v = String(body.querySelector('#m-'+mt.k).value).replace(',','.').trim(); if(v !== '' && !isNaN(+v)) row[mt.k] = +v; });
      if(Object.keys(row).length <= 2){ toast('Add at least one measurement.'); return; }
      F.patch('~move_metrics', date, row).catch(()=>toast('Saved on this phone. It will sync when you’re back online.'));
      closeSheet(); toast('Saved 📈');
    };
  });
}
function chooseMetricsSheet(){
  openSheet('Choose what to track', `<div class="chips">${METRICS.map(mt=>`<button class="chip" type="button" data-mk="${mt.k}" aria-pressed="${metricOn().includes(mt.k)}">${mt.e} ${esc(mt.n)}</button>`).join('')}</div>
    <button class="btn wide" id="mc-save" type="button" style="margin-top:16px">Save</button>`, body => {
    body.querySelectorAll('[data-mk]').forEach(b => b.onclick = () => b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed')!=='true')));
    body.querySelector('#mc-save').onclick = async () => { await metaSave({metricsOn:[...body.querySelectorAll('[data-mk][aria-pressed="true"]')].map(b=>b.dataset.mk)}); closeSheet(); };
  });
}

/* =====================================================================
   PROGRESS
   ===================================================================== */
function renderProgress(){
  const y = String(new Date().getFullYear()), impDates = (IMP && IMP.dates) || [];
  const allDates = [...logs.filter(l=>l.planKey!=='night').map(l=>l.date), ...impDates];
  const thisYear = allDates.filter(d=>d.startsWith(y)).length;
  // weekly streak
  const weeks = new Set(allDates.map(d=>P.monday(d))); let streak = 0, w = thisWeek(); if(!weeks.has(w)) w = P.addDays(w,-7); while(weeks.has(w)){ streak++; w = P.addDays(w,-7); }
  const runs = [...logs.filter(l=>l.kind==='run'), ...((IMP&&IMP.runs)||[])], longest = Math.max(0, ...runs.map(r=>+r.km||0));
  // last 6 months
  const months = []; const d0 = new Date(); for(let i=5;i>=0;i--){ const d = new Date(d0.getFullYear(), d0.getMonth()-i, 1); months.push(P.iso(d).slice(0,7)); }
  const counts = months.map(m => allDates.filter(d=>d.startsWith(m)).length), max = Math.max(1, ...counts), cols = ['pink','lilac','sky','lime','mint','peach'];
  // personal bests
  const pbs = Object.keys(P.EX).map(id => [id, pb(id)]).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]).slice(0,8);
  const recent = logs.slice().sort((a,b)=>(b.at||0)-(a.at||0)).slice(0,10);
  $('#v-progress').innerHTML = `<h1>Progress 📈</h1><p class="sub">${IMP ? `Includes ${IMP.total} past workouts from your Exercise calendar.` : 'Connect your Exercise calendar in Settings ⚙︎ to bring in your past workouts.'}</p>
    <div class="grid2">${[['pink','Sessions this year',thisYear],['lime','Longest run',longest+' km'],['lilac','Weekly streak',streak+' week'+(streak===1?'':'s')],['sky','All time',allDates.length]].map(([c,a,b])=>`<div class="tint c-${c}"><span class="note" style="color:var(--ink);font-weight:700">${a}</span><p class="big" style="margin:4px 0 0">${b}</p></div>`).join('')}</div>
    ${testsHTML()}
    ${healthHTML()}
    ${consistencyHTML()}
    ${runningHTML()}
    <h2>Sessions per month</h2><div class="card"><div class="bars">${months.map((m,i)=>`<div><b style="color:var(--ink)">${counts[i]}</b><i class="c-${cols[i]}" style="height:${Math.max(6,counts[i]/max*100)}px"></i>${F.MONTHS[+m.slice(5)-1].slice(0,3)}</div>`).join('')}</div></div>
    ${skillsHTML()}
    <h2>Personal bests 🎉 <small><button class="link" style="border:0;background:none;padding:0" type="button" data-allex="1">All exercises</button></small></h2>${pbs.length ? `<div class="card">${pbs.map(([id,v])=>`<button type="button" class="item" data-exstats="${id}" style="padding:9px 0;width:100%;border:0;border-bottom:1px solid var(--line);background:none;text-align:left;color:inherit"><span class="ic c-pink" style="width:32px;height:32px;font-size:15px">🏋️</span><span><b style="font-size:15px">${esc((P.EX[id]||{n:id}).n)}</b><span class="s">${(() => { const h = exHistory(id); const first = h.find(x=>x.heaviest>0); return first && first.heaviest < v ? `+${Math.round((v-first.heaviest)*10)/10} kg since ${esc(niceDate(first.date, true))}` : 'Tap for graphs and records'; })()}</span></span><span style="display:flex;align-items:center;gap:8px">${miniLine(exHistory(id).map(x=>x.heaviest).filter(Boolean).slice(-12))}<b>${v} kg ›</b></span></button>`).join('')}</div>` : '<p class="empty">Log your weights in a workout and your bests show up here.</p>'}
    <h2>Recent</h2>${recent.length ? `<div class="card">${recent.map(l=>`<div class="item"><span class="ic ${l.kind==='run'?'c-lime':l.kind==='stretch'?'c-lilac':l.kind==='finisher'?'c-peach':'c-pink'}">${l.kind==='run'?'🏃‍♀️':l.kind==='stretch'?'🌿':l.kind==='finisher'?'🔥':l.manual?'✨':'💪'}</span><span><b>${esc(P.eventTitle(l))}</b><span class="s">${esc(l.date)} · ${l.calId?'📅 in your calendar':l.pendingCal?'waiting for calendar':''}</span></span><button class="btn soft" type="button" data-undo="${l.id}">Remove</button></div>`).join('')}</div>` : '<p class="empty">Nothing logged yet.</p>'}
    ${(S.history||[]).length ? `<h2>Programs finished</h2><div class="card">${S.history.map(h=>{ const p=P.program(h.id); return `<div class="item"><span class="ic c-${p.c}">${p.e}</span><span><b>${esc(p.name)}</b><span class="s">${esc(h.start)} to ${esc(h.end)}</span></span><span></span></div>`; }).join('')}</div>` : ''}`;
}

/* =====================================================================
   SETTINGS + CHALLENGES
   ===================================================================== */
function settingsSheet(){
  const sch = {...P.DEFAULT_SCHEDULE, ...(S.schedule||{})}, t = tok();
  const sel = (k, label) => `<label class="l" for="s-${k}">${label}</label><select class="f" id="s-${k}">${P.DAY_NAMES.map((d,i)=>`<option value="${i}" ${sch[k]===i?'selected':''}>${d}</option>`).join('')}${k==='runOpt'?`<option value="-1" ${sch[k]===-1?'selected':''}>None</option>`:''}</select>`;
  const p = P.program(S.program);
  openSheet('Settings', `<h2 style="margin-top:0">Your week</h2>
    <div class="grid2">${sel('A', 'Session 1 ('+p.days.A.title+')')}${sel('B','Session 2 ('+p.days.B.title+')')}${sel('C','Session 3 ('+p.days.C.title+')')}${p.days.D ? sel('D','Optional ('+p.days.D.title+')') : ''}${sel('run','Key run')}${sel('runOpt','Optional run')}</div>
    <label class="l" id="dsl">Deep stretch days</label><div class="chips" role="group" aria-labelledby="dsl">${P.DAY_NAMES.map((d,i)=>`<button class="chip" type="button" data-deep="${i}" aria-pressed="${(sch.deep||[]).includes(i)}">${d}</button>`).join('')}</div>
    <label class="l" id="tdl">Fitness test day (every 6 weeks)</label><div class="chips" role="group" aria-labelledby="tdl">${P.DAY_NAMES.map((d,i)=>`<button class="chip" type="button" data-tday="${i}" aria-pressed="${testDay()===i}">${d}</button>`).join('')}</div>
    <h2>Where you’re up to</h2>
    <p class="note" style="margin-top:0">Missed a week, or want to jump ahead? Move your week here.</p>
    ${S.program ? `<div class="prrow"><span><b>${esc(p.name)}</b><span class="s">Week ${P.programWeek(S, TODAY())} of ${p.weeks}</span></span><span class="row" style="gap:6px"><button class="btn soft" type="button" data-shiftweek="program|7" style="padding:7px 11px" ${P.programWeek(S, TODAY()) <= 1 ? 'disabled' : ''}>− 1 week</button><button class="btn soft" type="button" data-shiftweek="program|-7" style="padding:7px 11px">+ 1 week</button></span></div>` : ''}
    ${S.runStart ? `<div class="prrow"><span><b>Run plan</b><span class="s">Week ${Math.min(P.runWeek(S, TODAY()), P.runPlan(S).length)} of ${P.runPlan(S).length} · ${P.runPlan(S)[Math.min(P.runWeek(S, TODAY()), P.runPlan(S).length)-1]} km</span></span><span class="row" style="gap:6px"><button class="btn soft" type="button" data-shiftweek="run|7" style="padding:7px 11px" ${P.runWeek(S, TODAY()) <= 1 ? 'disabled' : ''}>− 1 week</button><button class="btn soft" type="button" data-shiftweek="run|-7" style="padding:7px 11px">+ 1 week</button></span></div>` : ''}
    <button class="btn wide" id="schSave" type="button" style="margin-top:14px">Save my week</button>
    <h2>Exercise calendar 📅</h2>
    ${!F.CAL_CLIENT_ID ? '<p class="note">Google isn’t set up yet.</p>' : !t ? `<p class="note">Connect Google so finished workouts go into your Exercise calendar as all-day events.</p><button class="btn" id="gConnect" type="button">Connect Google</button>`
      : `<p class="note">${S.calendarId ? `Adding workouts to <b>${esc(S.calendarName||'your calendar')}</b>.` : 'Choose your Exercise calendar:'}</p><div id="calPick" class="stack"><p class="note">Loading your calendars…</p></div>
         <button class="btn line wide" id="impBtn" type="button" style="margin-top:12px">${IMP ? 'Import past workouts again' : 'Import past workouts from this calendar'}</button>${IMP ? `<p class="note">Last import: ${IMP.total} workouts${IMP.first ? ', back to '+esc(IMP.first) : ''}.</p>` : ''}`}
    <h2>Look and features</h2>
    <div class="chips" role="group" aria-label="Look"><button class="chip" type="button" data-look="light" aria-pressed="${look()==='light'}">🌸 Pastel</button><button class="chip" type="button" data-look="dark" aria-pressed="${look()==='dark'}">🖤 Dark and lime</button></div>
    <div class="chips" style="margin-top:10px"><button class="chip" type="button" id="cycTog" aria-pressed="${cycleOn()}">🌸 Cycle tracking ${cycleOn()?'on':'off'}</button></div>
    <p class="note">Only changes your own app. Cycle data is always private to you.</p>
    <h2>Sound</h2><div class="chips"><button class="chip" type="button" id="vOn" aria-pressed="${voiceOn()}">🔊 Trainer voice ${voiceOn()?'on':'off'}</button></div>
    <p class="note">Plays over your music. On newer iPhones your music should dip for each prompt.</p>
    <details class="card" style="margin-top:10px"><summary style="font-weight:800;cursor:pointer">🎧 Check the trainer voice</summary>
      <p class="note">Tap a phrase to hear it. If any say something different from the words shown, tell Claude which ones.</p>
      <div class="stack" style="gap:6px;margin-top:8px">${Object.keys(VOICE).filter(l => !/^(Three\. Two\. One|Ten seconds left|Five seconds left)/.test(l)).map((l,i)=>`<button type="button" class="chip" data-vcheck="${i}" style="justify-content:flex-start;text-align:left;border:0">▶ ${esc(l)}</button>`).join('')}</div></details>
    <h2>Account</h2><p class="note">Signed in as ${esc(user.email)}. 🔒 Your workouts and cycle are private to you.</p><button class="btn line" id="out" type="button">Sign out</button>`, async body => {
    body.querySelectorAll('[data-deep]').forEach(b => b.onclick = () => b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed')!=='true')));
    body.querySelectorAll('[data-tday]').forEach(b => b.onclick = () => body.querySelectorAll('[data-tday]').forEach(x => x.setAttribute('aria-pressed', String(x===b))));
    body.querySelector('#schSave').onclick = async () => { const g = k => +body.querySelector('#s-'+k).value;
      await metaSave({schedule:{A:g('A'),B:g('B'),C:g('C'),D: body.querySelector('#s-D') ? g('D') : (S.schedule && S.schedule.D !== undefined ? S.schedule.D : P.DEFAULT_SCHEDULE.D),run:g('run'),runOpt:g('runOpt'),deep:[...body.querySelectorAll('[data-deep][aria-pressed="true"]')].map(b=>+b.dataset.deep), test: +((body.querySelector('[data-tday][aria-pressed="true"]')||{dataset:{tday:6}}).dataset.tday)}}); toast('Your week is saved ✓'); closeSheet(); };
    body.querySelector('#vOn').onclick = e => { local.set('voice', !voiceOn()); e.target.setAttribute('aria-pressed', String(voiceOn())); e.target.textContent = '🔊 Trainer voice '+(voiceOn()?'on':'off'); if(voiceOn()) say('Ready? Let\'s go.'); };
    body.querySelector('#out').onclick = () => F.logOut();
    body.querySelectorAll('[data-vcheck]').forEach(b => b.onclick = () => { const l = Object.keys(VOICE).filter(l => !/^(Three\. Two\. One|Ten seconds left|Five seconds left)/.test(l))[+b.dataset.vcheck]; quiet(); const was = voiceOn(); local.set('voice', true); say(l); local.set('voice', was); });
    body.querySelectorAll('[data-look]').forEach(b => b.onclick = async () => { await metaSave({look:b.dataset.look}); settingsSheet(); });
    body.querySelector('#cycTog').onclick = async () => { await metaSave({cycle: !cycleOn()}); settingsSheet(); };
    const gc = body.querySelector('#gConnect'); if(gc) gc.onclick = () => connect(() => settingsSheet());
    const ib = body.querySelector('#impBtn'); if(ib) ib.onclick = () => importHistory(ib);
    const cp = body.querySelector('#calPick');
    if(cp){ try{ const j = await F.gfetch(CALAPI+'/users/me/calendarList?minAccessRole=writer', tok());
        const items = (j.items||[]).sort((a,b) => (/exercise|workout|fitness/i.test(b.summary)?1:0)-(/exercise|workout|fitness/i.test(a.summary)?1:0));
        cp.innerHTML = `<div class="chips">${items.map(c=>`<button class="chip" type="button" data-cal="${esc(c.id)}" data-name="${esc(c.summary)}" aria-pressed="${c.id===S.calendarId}">${c.id===S.calendarId?'✓ ':''}${esc(c.summary)}</button>`).join('')}</div>`;
        cp.onclick = async e => { const b = e.target.closest('[data-cal]'); if(!b) return; await metaSave({calendarId:b.dataset.cal, calendarName:b.dataset.name}); toast('Exercise calendar chosen 📅'); settingsSheet(); syncPending(); };
      }catch(e){ cp.innerHTML = '<p class="note">Couldn’t load your calendars. Tap Connect again.</p>'; } }
  });
}
function dayChoices(){ const t = TODAY(), tm = P.addDays(t, 1), nm = P.addDays(P.monday(t), 7);
  return [[t,'Today'],[tm,'Tomorrow'],...(nm !== tm ? [[nm,`Next Monday (${P.parse(nm).getDate()} ${F.MONTHS[P.parse(nm).getMonth()].slice(0,3)})`]] : [])]; }
function challengeStartSheet(id){
  const ch = P.CHALLENGES.find(x => x.id === id);
  openSheet(`${ch.e} ${ch.name}`, `<p class="muted" style="margin-top:0">${esc(ch.blurb)}</p>
    ${ch.km ? `<p class="note">This one counts every walk, hike and run this month, so it starts now.</p><button class="btn wide" type="button" data-chgo="${id}|${TODAY()}">Start</button>`
    : `<label class="l">When do you want to start?</label><div class="stack">${dayChoices().map(([d,l]) => `<button class="btn ${d===TODAY()?'':'soft'}" type="button" data-chgo="${id}|${d}">${l}</button>`).join('')}</div>
    <label class="l" for="chd">Or pick a date</label><div class="row"><input class="f" id="chd" type="date" min="${TODAY()}" style="flex:1"><button class="btn soft" type="button" id="chdGo">Start then</button></div>`}`,
    body => { const b = body.querySelector('#chdGo'); if(b) b.onclick = e => { if(b.dataset.chgo) return; e.stopPropagation(); const v = body.querySelector('#chd').value; if(!v) return; b.dataset.chgo = id + '|' + v; b.click(); }; });
}
function challengeManageSheet(id){
  const ch = P.CHALLENGES.find(x => x.id === id), c = (S.challenges||{})[id] || {}, doneN = (c.ticks||[]).length;
  openSheet(`${ch.e} ${ch.name}`, `<p class="muted" style="margin-top:0">${ch.km ? 'Counts this month’s walks, hikes and runs.' : `Started ${esc(c.start)} · ${doneN} day${doneN===1?'':'s'} ticked`}</p>
    ${ch.km ? '' : `<label class="l">Change the start day</label><div class="stack">${dayChoices().map(([d,l]) => `<button class="btn soft" type="button" data-chday="${id}|${d}">${d===TODAY() ? 'Restart from today' : l}</button>`).join('')}</div>
    <label class="l" for="chm">Or pick a date (past or future)</label><div class="row"><input class="f" id="chm" type="date" value="${esc(c.start||'')}" style="flex:1"><button class="btn soft" type="button" id="chmGo">Use this date</button></div>
    <p class="note">Ticks before the new start day are cleared.</p>`}
    <button class="btn line wide" type="button" data-chquit="${id}" data-confirm="1" style="margin-top:14px">Stop this challenge</button>`,
    body => { const b = body.querySelector('#chmGo'); if(b) b.onclick = e => { if(b.dataset.chday) return; e.stopPropagation(); const v = body.querySelector('#chm').value; if(!v) return; b.dataset.chday = id + '|' + v; b.click(); }; });
}
function challengesSheet(){
  openSheet('Challenges 🏆', `<p class="muted" style="margin-top:0">Sprinkle one in alongside your program.</p><p class="note" style="margin-top:0">🪢 Skipping tips: good shoes, a soft surface (grass, a mat or wood, not concrete) and small, low hops on the balls of your feet. Stop if your knees, shins or pelvic floor complain.</p><p class="note" style="margin-top:0">🔔 Kettlebell tips: the swing is a hip hinge, not a squat. Flat back, snap the hips, let the bell float. Stop the set when form slips.</p><div class="stack">${P.CHALLENGES.map(c => { const on = (S.challenges||{})[c.id]; return `<div class="card"><div class="item" style="padding:0;border:0"><span class="ic c-peach">${c.e}</span><span><b>${esc(c.name)}</b><span class="s">${esc(c.blurb)}</span></span>${on ? `<button class="btn soft" type="button" data-chmanage="${c.id}">Running · change</button>` : `<button class="btn" type="button" data-chjoin="${c.id}">Start</button>`}</div></div>`; }).join('')}</div>`);
}

/* ---------- Runs from the Apple Watch ----------
   An iPhone Shortcut (or a tap on a link) opens Move well with the run's numbers:
   ?run=5.2&mins=38.5&start=06:45&date=2026-12-13&hr=152 → "Log a run", filled in, ready to check and save. */
let watchDone = false;
function watchLink0(){
  if(watchDone || !loaded.logs || !loaded.meta) return; watchDone = true;
  const q = new URLSearchParams(location.search); if(!q.has('run')) return;
  const num = k => { const v = parseFloat(String(q.get(k) || '').replace(',', '.')); return isFinite(v) ? v : null; };
  let mins = num('mins'); const secs = num('secs'); if(mins == null && secs != null) mins = Math.round(secs / 6) / 10;
  let km = num('run'); if(km != null && km > 100) km = Math.round(km / 10) / 100;   // metres sent instead of km
  const start = /^\d{1,2}:\d{2}/.test(q.get('start') || '') ? q.get('start').slice(0,5).padStart(5,'0') : null;
  const date = /^\d{4}-\d{2}-\d{2}/.test(q.get('date') || '') ? q.get('date').slice(0,10) : TODAY();
  const pre = {fromWatch:true, km: km ? Math.round(km * 100) / 100 : '', mins: mins ? Math.round(mins * 10) / 10 : '', start, date, hr: num('hr') ? Math.round(num('hr')) : ''};
  q.delete('run'); ['mins','secs','start','date','hr'].forEach(k => q.delete(k));
  history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
  const key = date === TODAY() ? (P.planFor(S, date).find(x => x.kind==='run' && !isDone(date, x.key)) || {}).key : null;
  setTimeout(() => runLogSheet(key || null, null, pre), 300);
}

/* =====================================================================
   START-UP
   ===================================================================== */
$('#signin').onclick = () => F.signIn().catch(() => { $('#gatemsg').textContent = 'Sign-in didn’t work. Please try again.'; });
F.watchUser(u => {
  user = u;
  if(!u){ $('#gate').hidden = false; $('#tabs').hidden = true; VIEWS.forEach(v => $('#v-'+v).hidden = true); return; }
  F.setOwner(u.email); $('#gate').hidden = true; $('#tabs').hidden = false;
  F.listen('~move_meta', rows => { S = rows.find(r=>r.id==='state') || {}; IMP = rows.find(r=>r.id==='import') || null; loaded.meta = 1;
    if(!S.appStart) metaSave({appStart: TODAY()}); render(); }, () => {});
  F.listen('~move_logs', rows => { logs = rows; loaded.logs = 1; render(); }, () => {});
  F.listen('~move_cycle', rows => { periods = rows; loaded.cycle = 1; autoEndPeriods(); render(); }, () => {});
  F.listen('~move_periodweek', rows => { pweeks = {}; rows.forEach(r => pweeks[r.id] = r); render(); }, () => {});
  F.listen('~move_tests', rows => { tests = rows.sort((a,b)=>a.date<b.date?-1:1); render(); }, () => {});
  F.listen('~move_metrics', rows => { metrics = rows.sort((a,b)=>a.date<b.date?-1:1); if(view==='progress') render(); }, () => {});
  F.listen('~move_symptoms', rows => { symptoms = {}; rows.forEach(r => symptoms[r.id] = r); }, () => {});
  F.loadStyle(u.email).then(st => { famLook = st==='green' ? 'dark' : 'light'; render(); }).catch(()=>{});
  go(location.hash.slice(1) || 'today');
  setTimeout(checkResume, 1500);
  setTimeout(() => { if(tok()) syncPending(); }, 2500);
});
document.addEventListener('visibilitychange', () => saveProgress());
