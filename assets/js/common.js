// أدوات مشتركة: عقد اللآلئ (التحفيز)، القراءة الصوتية، محرّك الأسئلة
const PEARLS = ['diag', 'path', 'planner', 'final'];
const PATHS = ['shore', 'sail', 'diver'];
export const getPearls = () => { try { return JSON.parse(localStorage.getItem('dana_pearls') || '[]'); } catch (e) { return []; } };
export function addPearl(id) {
  if (PATHS.includes(id)) id = 'path';
  const p = getPearls(); if (!p.includes(id)) { p.push(id); try { localStorage.setItem('dana_pearls', JSON.stringify(p)); } catch (e) {} }
  renderNecklace();
}
export function renderNecklace() {
  const el = document.querySelector('.necklace'); if (!el) return;
  const p = getPearls(); el.innerHTML = PEARLS.map(id => `<span class="${p.includes(id) ? 'on' : ''}" title="لؤلؤة"></span>`).join('');
  el.title = `جمعتَ ${p.length} من ${PEARLS.length} لآلئ في عِقد دانة`;
}
export function speak(text) {
  try { if (!('speechSynthesis' in window)) return false; speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = 'ar-SA'; u.rate = 0.9;
    const v = speechSynthesis.getVoices().find(v => v.lang && v.lang.startsWith('ar')); if (v) u.voice = v;
    speechSynthesis.speak(u); return true; } catch (e) { return false; }
}
export function bindSay(root = document) {
  root.querySelectorAll('[data-say]').forEach(b => { if (b._b) return; b._b = 1; b.addEventListener('click', () => speak(b.dataset.say)); });
}
// صوت تحفيزي قصير عبر Web Audio (بلا ملفات)
let ac; export function tone(ok = true) {
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.value = ok ? 660 : 220; o.type = ok ? 'sine' : 'triangle'; g.gain.setValueAtTime(.15, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + (ok ? .35 : .5)); o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + .5);
    if (ok) { const o2 = ac.createOscillator(), g2 = ac.createGain(); o2.frequency.value = 880; g2.gain.setValueAtTime(.12, ac.currentTime + .15);
      g2.gain.exponentialRampToValueAtTime(.001, ac.currentTime + .5); o2.connect(g2); g2.connect(ac.destination); o2.start(ac.currentTime + .15); o2.stop(ac.currentTime + .55); }
  } catch (e) {}
}
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* محرّك الأسئلة
 cfg = {mode:'formative'|'diagnostic', questions:[{q, img, opts:[..], a:index, fb:[..] , hint, skill}], onFinish(result)} */
export function runQuiz(root, cfg) {
  const Q = cfg.questions; let i = 0; const answers = []; let tries = 0;
  const shuffle = cfg.mode === 'formative';
  function view() {
    const q = Q[i]; tries = 0;
    const order = q.opts.map((_, k) => k); if (shuffle) order.sort(() => Math.random() - .5);
    root.innerHTML = `<div class="card qbox">
      <div class="row" style="justify-content:space-between"><b>السؤال ${i + 1} من ${Q.length}</b><span class="muted">${esc(cfg.badge || '')}</span></div>
      <div class="progress" aria-hidden="true"><i style="width:${i / Q.length * 100}%"></i></div>
      <div class="row" style="margin-top:.6rem;flex-wrap:nowrap"><button class="say" aria-label="استمع" data-say="${esc(q.q + '. ' + q.opts.join('، '))}">🔊</button><h2 style="margin:0">${esc(q.q)}</h2></div>
      ${q.img ? `<img class="qimg" src="${q.img}" alt="${esc(q.alt || 'صورة توضيحية للسؤال')}">` : ''}
      <div class="qopts">${order.map(k => `<button class="qopt" data-k="${k}">${'أبجد'[order.indexOf(k)]}) ${esc(q.opts[k])}</button>`).join('')}</div>
      <div class="fbz"></div><div class="row" style="margin-top:.6rem"><button class="btn next" hidden>التالي ⬅</button></div></div>`;
    bindSay(root);
    root.querySelectorAll('.qopt').forEach(b => b.onclick = () => pick(+b.dataset.k, b));
  }
  function pick(k, b) {
    const q = Q[i], fbz = root.querySelector('.fbz'), next = root.querySelector('.next');
    if (cfg.mode === 'diagnostic') {
      root.querySelectorAll('.qopt').forEach(x => x.classList.remove('sel')); b.classList.add('sel');
      answers[i] = { k, ok: k === q.a, skill: q.skill }; next.hidden = false; next.onclick = adv; return;
    }
    tries++;
    if (k === q.a) {
      tone(true); b.classList.add('right'); root.querySelectorAll('.qopt').forEach(x => x.disabled = true);
      if (answers[i] === undefined) answers[i] = { k, ok: tries === 1, skill: q.skill };
      fbz.innerHTML = `<div class="fb ok">✔ أحسنت! ${esc(q.fb ? q.fb[k] : '')}</div>`; next.hidden = false; next.onclick = adv;
    } else {
      tone(false); b.classList.add('wrong'); b.disabled = true;
      if (answers[i] === undefined) answers[i] = { k, ok: false, skill: q.skill };
      fbz.innerHTML = `<div class="fb no">✘ ليست الإجابة الأفضل. ${esc(q.fb ? q.fb[k] : '')}</div>` + (q.hint ? `<div class="fb hint">💡 تلميح: ${esc(q.hint)} — حاول مرة أخرى.</div>` : '');
    }
  }
  function adv() { i++; if (i < Q.length) view(); else cfg.onFinish({ answers, correct: answers.filter(a => a.ok).length, total: Q.length }); }
  view();
}
export function header(title) {
  const base = document.querySelector('meta[name=base]')?.content || '../';
  const h = document.createElement('header'); h.className = 'top';
  h.innerHTML = `<a class="brand" href="${base}index.html">🐚 سرّ البحرين</a><span class="muted" style="color:#cfe">${esc(title)}</span><span class="sp"></span><div class="necklace" aria-label="عقد اللآلئ"></div>`;
  document.body.prepend(h); renderNecklace();
}
