'use strict';
const $ = s => document.querySelector(s);
const state = { lang: 'uz', mode: 'full', result: '', orig: '' };

/* ---------- Lugʻatlar ---------- */
const UZ_VOCAB = `salom assalomu alaykum rahmat yaxshi yomon katta kichik bugun ertaga kecha hozir doim hamma hamisha kerak mumkin kitob maktab universitet oʻqituvchi oʻquvchi talaba doʻst oila ota ona aka uka opa singil bola bolalar odam odamlar inson hayot dunyo vatan Oʻzbekiston shahar qishloq ish vaqt hafta yil soat daqiqa savol javob soʻz matn xato xatolar imlo toʻgʻri notoʻgʻri tuzatish tekshirish sayt dastur kompyuter telefon internet til tanlash kiritish yozish oʻqish koʻrish bilish qilish boʻlish mukammal qulaylik foydalanuvchi yangi eski chiroyli juda haqida uchun bilan lekin ammo yoki chunki agar balki albatta qanday nima nega qayerda qachon kimga kimdan boshqa boshqacha oʻzbek oʻzi oʻzim oʻzing boʻladi boʻlgan boʻlmaydi koʻp yoʻq bor yoʻl yoʻnalish qoʻshish qoʻl qoʻshiq tushunish oʻrganish oʻrgatish ishlash dam olish sevgi baxt quvonch muvaffaqiyat natija maqsad reja loyiha jamoa mijoz xizmat narx sifat tez sekin oson qiyin muhim hamyon pul bozor doʻkon mashina yoʻlovchi sayohat mehmon hammasi har bir hech narsa hech kim ham faqat yana allaqachon hali endi keyin oldin ichida tashqarida yuqori past`.split(/\s+/);
const D = {
  uz: { xozir:'hozir', xamma:'hamma', xammasi:'hammasi', xar:'har', xamisha:'hamisha', hato:'xato', hatolar:'xatolar', hatolarni:'xatolarni', yaxsi:'yaxshi', yaxhsi:'yaxshi', raxmat:'rahmat', rahmt:'rahmat', togirlab:'toʻgʻrilab', togrilab:'toʻgʻrilab', togirlash:'toʻgʻrilash', organish:'oʻrganish', orgatish:'oʻrgatish', hoqadigan:'yoqadigan', hoqadi:'yoqadi' },
  en: { teh:'the', recieve:'receive', definately:'definitely', seperate:'separate', occured:'occurred', wich:'which', adress:'address', beleive:'believe', becuase:'because', freind:'friend', thier:'their', alot:'a lot', untill:'until', tommorow:'tomorrow', goverment:'government', enviroment:'environment', dont:"don't", cant:"can't", wont:"won't", im:"I'm", ive:"I've", thats:"that's", doesnt:"doesn't", didnt:"didn't", isnt:"isn't", wasnt:"wasn't", couldnt:"couldn't", shouldnt:"shouldn't", wouldnt:"wouldn't", youre:"you're", theyre:"they're", mispell:'misspell', acommodate:'accommodate', wierd:'weird' },
  ru: { извените:'извините', пожалуста:'пожалуйста', сдесь:'здесь', тоесть:'то есть', вобщем:'в общем', будующий:'будущий', колличество:'количество', спосибо:'спасибо', незнаю:'не знаю', чтото:'что-то', здраствуйте:'здравствуйте', сигодня:'сегодня', ихний:'их', вабще:'вообще', мож:'может', щас:'сейчас', канешно:'конечно', почемуто:'почему-то', нибудь:'нибудь' }
};
const strip = s => s.replace(/[ʻʼ'’`]/g, '');
const VMAP = {}; UZ_VOCAB.forEach(w => { if (/[ʻʼ]/.test(w)) VMAP[strip(w.toLowerCase())] = w.toLowerCase(); });
const VSET = new Set(UZ_VOCAB.map(w => w.toLowerCase()));
const VPLAIN = UZ_VOCAB.map(w => [strip(w.toLowerCase()), w.toLowerCase()]);

/* ---------- Yordamchilar ---------- */
function matchCase(src, out) {
  if (src === src.toUpperCase() && src.length > 1) return out.toUpperCase();
  if (/^\p{Lu}/u.test(src)) return out[0].toUpperCase() + out.slice(1);
  return out;
}
function ed1(a, b) {
  const la = a.length, lb = b.length;
  if (Math.abs(la - lb) > 1 || a === b) return false;
  let i = 0; while (i < la && i < lb && a[i] === b[i]) i++;
  if (la === lb) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  return la < lb ? a.slice(i) === b.slice(i + 1) : a.slice(i + 1) === b.slice(i);
}
function fixCase(w) {
  if (w.length < 2 || /\d/.test(w)) return w;
  const hasU = /\p{Lu}/u.test(w), hasL = /\p{Ll}/u.test(w);
  if (!hasU || !hasL) return w;
  if (/^\p{Lu}/u.test(w) && !/\p{Lu}/u.test(w.slice(1))) return w;
  return w[0] + w.slice(1).toLowerCase();
}
function fixWord(w, lang) {
  let x = fixCase(w);
  const low = x.toLowerCase(), key = low.replace(/[ʻʼ]/g, m => m);
  const d = D[lang] && D[lang][strip(low) === low ? low : key];
  if (d) return matchCase(x, d);
  if (lang === 'uz' && low.length >= 3) {
    if (VSET.has(low)) return x;
    const s = strip(low);
    for (let k = s.length; k >= 3; k--) {
      const hit = VMAP[s.slice(0, k)];
      if (hit && s.slice(0, k) !== hit && (k === s.length || strip(hit) === s.slice(0, k))) {
        if (strip(low) === s) return matchCase(x, hit + s.slice(k));
      }
    }
    if (low.length >= 5 && !/^\p{Lu}/u.test(w)) {
      const c = VPLAIN.filter(([p, o]) => p[0] === s[0] && (ed1(s, p) || (s === p && low !== o)));
      if (c.length === 1) return matchCase(x, c[0][1]);
    }
  }
  return x;
}

/* ---------- Mahalliy tuzatish ---------- */
function localFix(text, lang) {
  let t = text.replace(/\r\n/g, '\n');
  if (lang === 'uz') {
    t = t.replace(/([oOgG])['`‘’ʼ´ʻ](?=\p{L}|\s|$)/gu, '$1ʻ');
    t = t.replace(/(\p{L})['`‘’´](?=\p{L})/gu, '$1ʼ');
  }
  t = t.replace(/[\p{L}\p{N}ʻʼ'’]+/gu, w => /^\d+$/.test(w) ? w : fixWord(w, lang));
  if (lang === 'en') t = t.replace(/(^|[^\p{L}\p{N}])i(?=$|[^\p{L}\p{N}])/gu, '$1I');
  t = t.replace(/[ \t]+/g, ' ').replace(/ +\n/g, '\n').replace(/^ +/gm, '');
  t = t.replace(/ +\.(?=\p{L})/gu, '. ').replace(/ +([,.;:!?])/g, '$1').replace(/,{2,}/g, ',').replace(/\.{4,}/g, '...');
  t = t.replace(/([,;!?])(?=\p{L})/gu, '$1 ').replace(/(\p{Ll})\.(?=\p{Lu})/gu, '$1. ');
  for (let i = 0; i < 2; i++) t = t.replace(/(^|[^\p{L}\p{N}])(\p{L}{2,})([ \t]+)\2(?=$|[^\p{L}\p{N}])/giu, '$1$2');
  t = t.replace(/(^|[.!?…]\s+|\n\s*)(\p{Ll})/gu, (m, a, b) => a + b.toUpperCase());
  if (lang === 'uz') t = t.replace(/\boʻzbekiston/gi, m => 'Oʻzbekiston' + m.slice(11));
  return t.trim();
}

/* ---------- LanguageTool (en, ru) ---------- */
async function ltFix(text, lang) {
  const code = { en: 'en-US', ru: 'ru-RU' }[lang];
  if (!code || text.length > 19000) return text;
  const r = await fetch('https://api.languagetool.org/v2/check', { method: 'POST', body: new URLSearchParams({ text, language: code }), signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error('LT');
  const j = await r.json();
  const ok = state.mode === 'full' ? () => true : m => ['TYPOS', 'CASING', 'PUNCTUATION', 'TYPOGRAPHY'].includes(m.rule.category.id);
  let out = text, end = Infinity;
  j.matches.filter(m => m.replacements.length && ok(m)).sort((a, b) => b.offset - a.offset).forEach(m => {
    if (m.offset + m.length > end) return;
    out = out.slice(0, m.offset) + m.replacements[0].value + out.slice(m.offset + m.length);
    end = m.offset;
  });
  return out;
}

/* ---------- Bepul AI ---------- */
async function aiFix(text, lang) {
  const name = { uz: 'Uzbek (Latin script; use ʻ in oʻ/gʻ and ʼ for the apostrophe sign)', en: 'English', ru: 'Russian' }[lang];
  const sys = `You are a meticulous proofreader for ${name}. Fix every spelling mistake, wrong capital/lowercase letters, missing, extra or swapped letters, and punctuation${state.mode === 'full' ? ', plus grammar errors' : ''}. Do NOT rephrase, translate, summarize, add or remove content. Keep line breaks. Return ONLY the corrected text, nothing else.`;
  const r = await fetch('https://text.pollinations.ai/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'openai', private: true, messages: [{ role: 'system', content: sys }, { role: 'user', content: text }] }), signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error('AI');
  const out = (await r.text()).trim();
  if (!out || out.length < text.length * 0.6 || out.length > text.length * 1.5 || /^\s*\{"error/.test(out)) throw new Error('AI-bad');
  return out;
}

/* ---------- Tilni aniqlash ---------- */
function detect(t) {
  const cyr = (t.match(/[\u0400-\u04FF]/g) || []).length, lat = (t.match(/[a-z]/gi) || []).length;
  if (cyr > lat) return 'ru';
  if (/[oOgG]['`’ʻʼ]|\b(va|bilan|men|sen|bu|uchun|emas|kerak|yaxshi|salom|ozbek|haqida|juda)\b/i.test(t)) return 'uz';
  return 'en';
}

/* ---------- Farqlar (diff) ---------- */
const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
function diffHTML(a, b) {
  const re = /\s+|[\p{L}\p{N}ʻʼ'’`]+|[^\s\p{L}\p{N}]/gu;
  const A = a.match(re) || [], B = b.match(re) || [];
  let s = 0; while (s < A.length && s < B.length && A[s] === B[s]) s++;
  let ea = A.length, eb = B.length; while (ea > s && eb > s && A[ea - 1] === B[eb - 1]) { ea--; eb--; }
  const X = A.slice(s, ea), Y = B.slice(s, eb), n = X.length, m = Y.length;
  let mid = '';
  if (n * m > 3e6) mid = (n ? `<del>${esc(X.join(''))}</del>` : '') + (m ? `<ins>${esc(Y.join(''))}</ins>` : '');
  else {
    const W = m + 1, T = new Uint16Array((n + 1) * W);
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i * W + j] = X[i] === Y[j] ? T[(i + 1) * W + j + 1] + 1 : Math.max(T[(i + 1) * W + j], T[i * W + j + 1]);
    let i = 0, j = 0, del = '', ins = '';
    const flush = () => { if (del || ins) mid += (del.trim() ? `<del>${esc(del)}</del>` : esc(del)) + (ins ? `<ins>${esc(ins)}</ins>` : ''); del = ins = ''; };
    while (i < n || j < m) {
      if (i < n && j < m && X[i] === Y[j]) { flush(); mid += esc(X[i]); i++; j++; }
      else if (j < m && (i === n || T[i * W + j + 1] >= T[(i + 1) * W + j])) ins += Y[j++];
      else del += X[i++];
    }
    flush();
  }
  return esc(A.slice(0, s).join('')) + mid + esc(A.slice(ea).join(''));
}
function countChanges(a, b) {
  const re = /[\p{L}\p{N}ʻʼ'’`]+|[^\s\p{L}\p{N}]/gu, A = a.match(re) || [], B = b.match(re) || [];
  let n = 0; const used = new Map(); B.forEach(w => used.set(w, (used.get(w) || 0) + 1));
  A.forEach(w => { const c = used.get(w); if (c) used.set(w, c - 1); else n++; });
  return n;
}

/* ---------- UI ---------- */
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.id); toast.id = setTimeout(() => t.classList.remove('show'), 2200); }
function updateCount() { const v = $('#input').value; $('#count').textContent = `${(v.match(/\S+/g) || []).length} soʻz · ${v.length} belgi`; }
function render() {
  const box = $('#result');
  if (!state.result) return;
  box.innerHTML = $('#diffToggle').checked ? diffHTML(state.orig, state.result) : esc(state.result);
}
function setSeg(id, attr, val) { document.querySelectorAll(`#${id} button`).forEach(b => b.classList.toggle('on', b.dataset[attr] === val)); }

async function run() {
  const text = $('#input').value;
  if (!text.trim()) return toast('Avval matn kiriting');
  const btn = $('#checkBtn'); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>Tekshirilmoqda…';
  const t0 = performance.now(); let lang = state.lang, notes = [];
  if (lang === 'auto') { lang = detect(text); notes.push({ uz: 'Oʻzbekcha', en: 'English', ru: 'Русский' }[lang] + ' aniqlandi'); }
  let out = localFix(text, lang);
  if (lang !== 'uz') { try { out = await ltFix(out, lang); } catch { notes.push('onlayn tekshiruv ishlamadi'); } }
  if ($('#aiToggle').checked) {
    try { out = await aiFix(out, lang); out = localFix(out, lang); notes.push('AI qoʻllandi'); } catch { notes.push('AI ishlamadi — mahalliy tekshiruv'); }
  }
  state.orig = text; state.result = out;
  render();
  const n = countChanges(text, out);
  $('#stat').textContent = (n ? `${n} ta tuzatish` : 'Xato topilmadi ✓') + ` · ${((performance.now() - t0) / 1000).toFixed(1)}s` + (notes.length ? ' · ' + notes.join(', ') : '');
  saveHist(text);
  btn.disabled = false; btn.innerHTML = '✔ Tekshirish <small>Ctrl+Enter</small>';
}

/* Tarix */
const HK = 'wordfix_hist';
const getHist = () => { try { return JSON.parse(localStorage.getItem(HK)) || []; } catch { return []; } };
function saveHist(t) { try { const h = [t, ...getHist().filter(x => x !== t)].slice(0, 5); localStorage.setItem(HK, JSON.stringify(h)); } catch {} showHist(); }
function showHist() {
  const h = getHist(), ul = $('#histList'); $('#histBox').hidden = !h.length; ul.innerHTML = '';
  h.forEach(t => { const li = document.createElement('li'); li.textContent = t.replace(/\s+/g, ' '); li.onclick = () => { $('#input').value = t; updateCount(); scrollTo({ top: 0, behavior: 'smooth' }); }; ul.append(li); });
}

/* Hodisalar */
$('#langSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; state.lang = b.dataset.lang; setSeg('langSeg', 'lang', state.lang); try { localStorage.setItem('wf_lang', state.lang); } catch {} };
$('#modeSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; state.mode = b.dataset.mode; setSeg('modeSeg', 'mode', state.mode); };
$('#input').addEventListener('input', updateCount);
$('#input').addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') run(); });
$('#checkBtn').onclick = run;
$('#clearBtn').onclick = () => { $('#input').value = ''; state.result = ''; $('#result').innerHTML = '<span class="muted">Natija shu yerda chiqadi.</span>'; $('#stat').textContent = '—'; updateCount(); };
$('#pasteBtn').onclick = async () => { try { $('#input').value = await navigator.clipboard.readText(); updateCount(); } catch { toast('Joylash uchun Ctrl+V bosing'); } };
$('#fileIn').onchange = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { $('#input').value = r.result; updateCount(); }; r.readAsText(f); e.target.value = ''; };
$('#diffToggle').onchange = render;
$('#copyBtn').onclick = async () => { if (!state.result) return toast('Natija yoʻq'); try { await navigator.clipboard.writeText(state.result); toast('Nusxalandi ✓'); } catch { toast('Nusxalab boʻlmadi'); } };
$('#useBtn').onclick = () => { if (!state.result) return; $('#input').value = state.result; updateCount(); toast('Natija chap tomonga olindi'); };
$('#dlBtn').onclick = () => { if (!state.result) return toast('Natija yoʻq'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([state.result], { type: 'text/plain;charset=utf-8' })); a.download = 'wordfix.txt'; a.click(); URL.revokeObjectURL(a.href); };
$('#histClear').onclick = () => { try { localStorage.removeItem(HK); } catch {} showHist(); };
$('#themeBtn').onclick = () => { const d = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = d; try { localStorage.setItem('wf_theme', d); } catch {} };

(function init() {
  let th = null, lg = null; try { th = localStorage.getItem('wf_theme'); lg = localStorage.getItem('wf_lang'); } catch {}
  document.documentElement.dataset.theme = th || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  if (lg) { state.lang = lg; setSeg('langSeg', 'lang', lg); }
  showHist(); updateCount();
})();
