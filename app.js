const $ = id => document.getElementById(id);
const S = { token: localStorage.getItem('nf_tok') || '', name: localStorage.getItem('nf_name') || '' };
const dev = (() => { let d = localStorage.getItem('nf_dev'); if (!d) { d = 'D' + Math.random().toString(36).slice(2, 12); localStorage.setItem('nf_dev', d); } return d; })();
const esc = x => String(x == null ? '' : x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const AR = '٠١٢٣٤٥٦٧٨٩', norm = x => String(x || '').replace(/[٠-٩]/g, d => AR.indexOf(d)).trim();
let tt; function toast(m) { const t = $('toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(tt); tt = setTimeout(() => t.style.display = 'none', 2800); }
async function api(fn, args) {
  if (!window.NAFE_API) throw new Error('رابط الخادم غير مضبوط');
  const r = await fetch(window.NAFE_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ api: 'nafe', fn, token: S.token, device: dev }, args || {})) });
  const j = await r.json();
  if (j && j.code === 'AUTH') logout(true);
  return j;
}
const call = (name, args) => api('call', { name, args });
function show(v) { $('loginV').classList.toggle('hide', v !== 'login'); $('appV').classList.toggle('hide', v !== 'app'); }
function logout(silent) { S.token = ''; localStorage.removeItem('nf_tok'); show('login'); if (!silent) toast('تم الخروج'); }
async function login() {
  $('lgMsg').textContent = ''; const pin = norm($('lgPin').value); if (!pin) return;
  $('lgGo').disabled = true;
  try {
    const r = await api('login', { pin, name: $('lgName').value.trim() });
    if (r.success) { S.token = r.token; S.name = r.name; localStorage.setItem('nf_tok', r.token); localStorage.setItem('nf_name', r.name); $('lgPin').value = ''; enter(); }
    else $('lgMsg').textContent = r.message || 'فشل الدخول';
  } catch (e) { $('lgMsg').textContent = 'تعذر الاتصال: ' + e.message; }
  $('lgGo').disabled = false;
}
const QP = new URLSearchParams(location.search);
const RET = (() => { const r = QP.get('return') || ''; return /^(https:\/\/nafe3store1\.github\.io\/|https:\/\/script\.google\.com\/macros\/s\/AKfycb(xkTtK8jCpf|ynxaYOf)[A-Za-z0-9_-]*\/|http:\/\/localhost:\d+\/)/.test(r) ? r : ''; })();
const goBack = code => { const u = new URL(RET); u.searchParams.delete('qr'); if (code) u.searchParams.set('qr', code); location.replace(u.toString()); };
let autoDone = false;
const EMB = QP.get('embed') === '1';
const post = m => { try { parent.postMessage(Object.assign({ qrnafe: 1 }, m), location.origin); } catch (e) {} };

function enter() {
  show('app'); $('who').textContent = S.name; $('out').innerHTML = '';
  if (EMB && !autoDone) { autoDone = true; const b0 = document.createElement('button'); b0.className = 'btn sec'; b0.textContent = '✕ إغلاق ورجوع للبيع'; b0.onclick = () => post({ type: 'close' }); $('appV').appendChild(b0); setTimeout(async () => { const c = await scan('وجّه الكاميرا على الكود'); if (c) { post({ type: 'scanned', code: c }); lookup(c, false); } else post({ type: 'close' }); }, 300); return; }
  if (RET) { const b = document.createElement('button'); b.className = 'btn sec'; b.id = 'backBtn'; b.textContent = '↩ رجوع لشاشة البيع'; b.onclick = () => goBack(''); $('appV').appendChild(b); }
  if (RET && !QP.get('reg') && !autoDone) { autoDone = true; setTimeout(async () => { const c = await scan('وجّه الكاميرا على الكود'); if (c) goBack(c); }, 300); }
  else if (QP.get('reg') && !autoDone) { autoDone = true; regForm(QP.get('reg')); }
}

let scanner = null, scanBusy = false;
async function stopScan() {
  if (scanner) { const s = scanner; scanner = null; try { await s.stop(); } catch (e) {} try { s.clear(); } catch (e) {} }
  $('scanV').classList.add('hide');
}
function codeValid(v) {
  if (!/^\d+$/.test(v) || ![8, 12, 13].includes(v.length)) return true;
  const d = v.split('').map(Number), n = d.length, chk = d[n - 1]; let t = 0;
  for (let k = 0; k < n - 1; k++) t += d[k] * (((n - 1 - k) % 2 === 1) ? 3 : 1);
  return (10 - t % 10) % 10 === chk;
}
function scan(title) {
  return new Promise(resolve => {
    $('scanTitle').textContent = title || 'وجّه الكاميرا على الكود';
    $('scanMsg').textContent = 'جاري تشغيل الكاميرا...';
    $('scanV').classList.remove('hide');
    let done = false;
    const fin = async v => { if (done) return; done = true; await stopScan(); resolve(v); };
    $('scanX').onclick = () => fin(null);
    const go = () => {
      const F = Html5QrcodeSupportedFormats;
      scanner = new Html5Qrcode('reader', { formatsToSupport: [F.EAN_13, F.EAN_8, F.UPC_A, F.UPC_E, F.CODE_128, F.CODE_39, F.QR_CODE, F.ITF], experimentalFeatures: { useBarCodeDetector: true }, verbose: false });
      let last = '', cnt = 0, lastAt = 0;
      const onOk = txt => {
        const v = String(txt || '').trim(); if (!v || done) return;
        if (!codeValid(v)) { $('scanMsg').textContent = 'قراءة غير صحيحة (' + v + ') بيعيد المحاولة...'; return; }
        const now = Date.now();
        if (v === last && now - lastAt < 2500) cnt++; else { last = v; cnt = 1; }
        lastAt = now;
        $('scanMsg').textContent = 'قرأت: ' + v + (cnt < 2 ? ' ... بيتأكد' : '');
        if (cnt >= 2) fin(v);
      };
      const cfg = { fps: 12, aspectRatio: 1.7778, qrbox: (w, h) => ({ width: Math.floor(w * 0.92), height: Math.floor(Math.min(h * 0.6, w * 0.55)) }) };
      const hi = Object.assign({}, cfg, { videoConstraints: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 }, advanced: [{ focusMode: 'continuous' }] } });
      scanner.start({ facingMode: 'environment' }, hi, onOk, () => {})
        .then(() => { $('scanMsg').textContent = 'وجّه الكاميرا على الباركود (اثبت لحظة)'; })
        .catch(() => { try { scanner.clear(); } catch (e) {} scanner = new Html5Qrcode('reader', { formatsToSupport: [F.EAN_13, F.EAN_8, F.UPC_A, F.UPC_E, F.CODE_128, F.CODE_39, F.QR_CODE, F.ITF], experimentalFeatures: { useBarCodeDetector: true }, verbose: false });
          scanner.start({ facingMode: 'environment' }, cfg, onOk, () => {}).then(() => { $('scanMsg').textContent = 'وجّه الكاميرا على الباركود (اثبت لحظة)'; })
            .catch(e => { $('scanMsg').textContent = 'تعذر فتح الكاميرا: ' + (e && e.message ? e.message : e) + ' (اسمح للكاميرا من إعدادات المتصفح)'; }); });
    };
    if (typeof Html5Qrcode !== 'undefined') go(); else { $('scanMsg').textContent = 'بيحمل مكتبة المسح...'; let n = 0; const iv = setInterval(() => { if (done) return clearInterval(iv); if (typeof Html5Qrcode !== 'undefined') { clearInterval(iv); go(); } else if (++n > 75) { clearInterval(iv); $('scanMsg').textContent = 'مكتبة المسح لم تتحمل. افحص النت وجرب تاني.'; } }, 200); }
  });
}

function isLink(t) { return /^https?:\/\/\S+$/i.test(t); }
function card(p) {
  const av = p.qty > 0;
  return '<div class="card res"><div style="font-size:20px"><b>' + esc(p.name) + '</b></div>' +
    '<div><span class="pill ' + (av ? 'ok' : 'bad') + '">' + (av ? 'متاح ✅' : 'غير متاح ❌') + '</span></div>' +
    '<div class="price">' + esc(p.price) + ' ج.م</div>' +
    '<div>المتاح بالمحل: <b>' + esc(p.qty) + '</b></div>' +
    '<div class="mu">كود المحل: ' + esc(p.code) + (p.cat ? ' • ' + esc(p.cat) : '') + (p.serial ? ' • السيريال: ' + esc(p.serial) : '') + '</div></div>';
}
async function lookup(code, byText) {
  const out = $('out'); out.innerHTML = '<div class="card mu">جاري البحث عن ' + esc(code) + '...</div>';
  let r;
  try { r = await api('products', byText ? { q: code } : { bc: code }); } catch (e) { out.innerHTML = '<div class="card" style="color:var(--bad)">تعذر الاتصال: ' + esc(e.message) + '</div>'; return; }
  if (!r || !r.success) { out.innerHTML = '<div class="card" style="color:var(--bad)">' + esc((r && r.message) || 'تعذر البحث') + '</div>'; return; }
  const list = r.list || [];
  if (list.length) {
    if (EMB && !byText) { post({ type: 'found', code: code, item: list[0] }); return; }
    out.innerHTML = list.slice(0, byText ? 12 : 1).map(card).join('') + (!byText && list.length > 1 ? '<div class="mu">فيه ' + list.length + ' أصناف بنفس الكود، المعروض الأول</div>' : '') + '<button class="btn" id="again">📷 مسح كود تاني</button>';
    $('again').onclick = doScan;
    return;
  }
  let h = '<div class="card res"><div class="pill bad">غير مسجل</div><div class="mu" style="word-break:break-all;margin:6px 0">' + esc(code) + '</div>';
  if (isLink(code)) h += '<button class="btn sec" id="openLink">🔗 فتح الرابط</button>';
  h += '<button class="btn" id="reg">➕ تسجيل منتج</button></div><button class="btn sec" id="again">📷 مسح كود تاني</button>';
  out.innerHTML = h;
  $('again').onclick = doScan;
  $('reg').onclick = () => regForm(code);
  if ($('openLink')) $('openLink').onclick = () => { window.open(code, '_blank', 'noopener'); };
}
async function doScan() {
  const code = await scan('وجّه الكاميرا على الكود');
  if (code) lookup(code, false);
}
function regForm(serial) {
  const out = $('out');
  out.innerHTML = '<div class="card"><b>➕ تسجيل منتج جديد</b>' +
    '<div class="mu" style="margin:6px 0">يتسجل صف جديد بكود محل جديد، والكود المقروء يتحفظ كسيريال. مفيش تعديل ولا مسح لأي صنف موجود.</div>' +
    '<label class="lb">السيريال / الكود المقروء</label><div class="row"><input id="rgSerial" style="flex:3"><button class="btn sec" id="rgScan" style="flex:1;margin:4px 0 8px">📷 مسح</button></div>' +
    '<label class="lb">اسم الصنف</label><input id="rgName" placeholder="اسم الصنف">' +
    '<label class="lb">القسم</label><input id="rgCat" placeholder="القسم (مثلاً: باك شفاف)" value="عام">' +
    '<div class="row"><div><label class="lb">سعر الشراء</label><input id="rgBuy" inputmode="decimal" placeholder="0"></div><div><label class="lb">سعر البيع</label><input id="rgSell" inputmode="decimal" placeholder="0"></div><div><label class="lb">الكمية</label><input id="rgQty" inputmode="numeric" placeholder="0"></div></div>' +
    '<div id="rgMsg" class="mu" style="margin:4px 0"></div><button class="btn" id="rgSave">حفظ الصنف</button><button class="btn sec" id="rgCancel">إلغاء</button></div>';
  $('rgSerial').value = serial || '';
  $('rgCancel').onclick = () => { $('out').innerHTML = ''; };
  $('rgScan').onclick = async () => { const c = await scan('امسح الكود اللي هيتحفظ كسيريال'); if (c) $('rgSerial').value = c; };
  $('rgSave').onclick = async function () {
    const b = this, msg = $('rgMsg'), sr = $('rgSerial').value.trim(), nm = $('rgName').value.trim();
    const nz = v => { const n = Number(norm(v)); return isFinite(n) && v.trim() !== '' ? n : (v.trim() === '' ? 0 : NaN); };
    const buy = nz($('rgBuy').value), sell = nz($('rgSell').value), qty = nz($('rgQty').value);
    if (!sr) { msg.textContent = 'السيريال فاضي'; return; }
    if (!nm) { msg.textContent = 'اكتب اسم الصنف'; return; }
    if ([buy, sell, qty].some(isNaN) || buy < 0 || sell < 0 || qty < 0) { msg.textContent = 'الأرقام لازم تكون صحيحة'; return; }
    b.disabled = true; msg.textContent = 'جاري الحفظ...';
    try {
      const r = await call('qrAddProduct', [nm, $('rgCat').value.trim() || 'عام', String(buy), String(sell), String(qty), sr]);
      if (r && r.success) { toast('تم الحفظ'); if (EMB) post({ type: 'registered', item: { code: r.code, name: r.name, serial: r.serial, price: sell, qty: qty, cat: $('rgCat').value.trim() || 'عام' } }); out.innerHTML = '<div class="card res"><div class="pill ok">اتسجل ✅</div><div><b>' + esc(r.name) + '</b></div><div class="mu">كود المحل: ' + esc(r.code) + ' • السيريال: ' + esc(r.serial) + '</div></div><button class="btn" id="again">📷 مسح كود تاني</button>'; $('again').onclick = doScan; return; }
      msg.textContent = (r && r.message) || 'فشل الحفظ'; b.disabled = false;
    } catch (e) {
      msg.textContent = 'الاتصال قطع، بنراجع لو اتسجل...';
      try { const c = await api('products', { bc: sr }); if (c && c.success && c.list && c.list.length) { if (EMB) post({ type: 'registered', item: c.list[0] }); out.innerHTML = '<div class="card res"><div class="pill ok">اتسجل ✅</div></div>' + card(c.list[0]); return; } msg.textContent = 'مفيش حفظ حصل. اتأكد من النت واضغط حفظ تاني.'; } catch (e2) { msg.textContent = 'مش قادر أتأكد. ابحث بالكود قبل ما تعيد الحفظ.'; }
      b.disabled = false;
    }
  };
}
$('lgGo').onclick = login;
$('lgPin').addEventListener('keydown', e => { if (e.key === 'Enter') login(); });
$('lgOut').onclick = async () => { try { await api('logout'); } catch (e) {} logout(); };
$('scanBtn').onclick = doScan;
$('manBtn').onclick = () => { const v = norm($('manual').value); if (v) lookup(v, true); };
$('manual').addEventListener('keydown', e => { if (e.key === 'Enter') $('manBtn').click(); });
if (S.token) enter(); else show('login');
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
