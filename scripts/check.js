#!/usr/bin/env node
/* Kiểm tra trước khi đăng: node scripts/check.js
   Bắt các lỗi âm thầm: thiếu dấu phẩy trong data.js, thiếu giờ, chữ quá dài làm thẻ nhảy chiều cao,
   file nhắc tới mà không tồn tại, ảnh xem trước quá nặng. Không cần cài gì, chỉ cần Node 18 trở lên. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const pub = path.join(__dirname, '..', 'public');
const file = f => path.join(pub, f);
const read = f => fs.readFileSync(file(f), 'utf8');
const errors = [];
const bad = msg => errors.push(msg);

/* giới hạn đo thật trên trình duyệt với font Apple, ở trường hợp xấu nhất là Android 360x800 (cao hơn 760px nên dùng chữ 17px):
   dài hơn thì thẻ cao thêm và bộ chọn bên dưới bị đẩy xuống. Đo ở 360x800: lời giải 96, ý chính 43 ký tự. Trừ hao một chút. */
const MAX_KEY = 42, MAX_TEXT = 94, MAX_OG_KB = 300;
const DAYS = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật'];
const HOURS = Array.from({ length: 18 }, (_, i) => i + 6);

/* 1. js/data.js: đủ 7 ngày x 18 giờ, mỗi ô là [ý chính, lời giải] */
let DATA;
try { DATA = vm.runInNewContext(read('js/data.js') + ';DATA', {}, { timeout: 1000 }); }
catch (e) { bad('js/data.js không chạy được: ' + e.message); }
if (DATA) {
  if (!Array.isArray(DATA) || DATA.length !== 7) bad('DATA phải có đúng 7 ngày (Thứ Hai đến Chủ Nhật)');
  else DATA.forEach((day, d) => {
    const seenKey = new Map();
    HOURS.forEach(h => {
      const where = `${DAYS[d]} ${h}h`, cell = day[h];
      if (!Array.isArray(cell) || cell.length !== 2 || cell.some(s => typeof s !== 'string' || !s.trim())) {
        return bad(`${where}: phải là ["ý chính", "lời giải"] và không rỗng`);
      }
      const [key, text] = cell;
      for (const [label, s] of [['ý chính', key], ['lời giải', text]]) {
        if (s !== s.trim() || / {2,}/.test(s)) bad(`${where} (${label}): thừa khoảng trắng`);
        if (s !== s.normalize('NFC')) bad(`${where} (${label}): chữ Việt chưa chuẩn hóa NFC (dấu rời)`);
      }
      if (key.length > MAX_KEY) bad(`${where}: ý chính ${key.length} ký tự, tối đa ${MAX_KEY}`);
      if (text.length > MAX_TEXT) bad(`${where}: lời giải ${text.length} ký tự, tối đa ${MAX_TEXT}`);
      if (seenKey.has(key)) bad(`${where}: trùng ý chính với ${seenKey.get(key)}h`);
      seenKey.set(key, h);
    });
    const extra = Object.keys(day).map(Number).filter(h => !HOURS.includes(h));
    if (extra.length) bad(`${DAYS[d]}: giờ ngoài 6-23: ${extra}`);
  });
}

/* 2. mọi file js/*.js: ít nhất không lỗi cú pháp */
for (const f of fs.readdirSync(file('js')).filter(f => f.endsWith('.js'))) {
  try { new vm.Script(read('js/' + f), { filename: 'js/' + f }); }
  catch (e) { bad(`js/${f} lỗi cú pháp: ${e.message}`); }
}

/* 3. index.html: mọi đường dẫn nội bộ phải trỏ tới file có thật, giữ đúng 2 chỗ __SITE_URL__ */
const html = read('index.html');
for (const m of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
  const ref = m[1];
  if (/^(https?:|data:|#)/.test(ref)) continue;
  if (ref.startsWith('fonts/apple/')) continue; /* font Apple cá nhân không nằm trong repo */
  if (!fs.existsSync(file(ref))) bad(`index.html trỏ tới file không có: ${ref}`);
}
const placeholders = html.match(/__SITE_URL__/g) || [];
if (placeholders.length !== 2) bad(`index.html phải có đúng 2 chỗ __SITE_URL__ (og:url, og:image), đang có ${placeholders.length}`);
const og = html.match(/__SITE_URL__([^"]+)"/g) || [];
for (const m of og) {
  const name = m.slice('__SITE_URL__'.length, -1);
  if (name && !fs.existsSync(file(name))) bad(`og:image trỏ tới file không có: ${name}`);
}

/* 4. fonts/apple.css: font Apple là tùy chọn (không commit). Có thư mục thì kiểm tra đủ file, không có thì chỉ báo. */
let appleNote = '';
if (fs.existsSync(file('fonts/apple.css'))) {
  const urls = [...read('fonts/apple.css').matchAll(/url\(\.\/(apple\/[^)]+)\)/g)].map(m => m[1]);
  const missing = urls.filter(u => !fs.existsSync(file('fonts/' + u)));
  if (fs.existsSync(file('fonts/apple'))) missing.forEach(u => bad(`fonts/apple.css trỏ tới font không có: ${u} (chạy python3 scripts/subset-fonts.py)`));
  else appleNote = ' Font Apple chưa có trên máy này nên trang dùng font hệ thống (bình thường khi chạy CI).';
}
/* 4b. không còn font mở nào đi kèm, và CSS không nhắc tới chúng nữa */
const css = read('css/style.css');
for (const name of ['Inter', 'Newsreader', 'JetBrains']) if (css.includes(name)) bad(`css/style.css còn nhắc font mở ${name}`);
if (css.includes('.orbs') || html0().includes('class="orbs"')) bad('còn sót quả cầu nền (.orbs)');
function html0() { return read('index.html'); }

/* 5. manifest: JSON hợp lệ, icon có thật và đúng kích thước khai báo */
const pngSize = f => { const b = fs.readFileSync(file(f)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
try {
  const mf = JSON.parse(read('manifest.webmanifest'));
  for (const ic of mf.icons || []) {
    if (!fs.existsSync(file(ic.src))) { bad(`manifest: thiếu icon ${ic.src}`); continue; }
    const [w, h] = pngSize(ic.src), [dw, dh] = ic.sizes.split('x').map(Number);
    if (w !== dw || h !== dh) bad(`manifest: ${ic.src} khai báo ${ic.sizes} nhưng thật là ${w}x${h}`);
  }
} catch (e) { bad('manifest.webmanifest lỗi: ' + e.message); }

/* 6. ảnh xem trước khi chia sẻ: 1200x630, nhẹ để WhatsApp và các app chat chịu hiện */
const ogFile = (html.match(/__SITE_URL__(og\.[a-z]+)/) || [])[1];
if (ogFile && fs.existsSync(file(ogFile))) {
  const kb = fs.statSync(file(ogFile)).size / 1024;
  if (kb > MAX_OG_KB) bad(`${ogFile} nặng ${Math.round(kb)}KB, nên dưới ${MAX_OG_KB}KB`);
}

if (errors.length) {
  console.error(`Có ${errors.length} vấn đề:\n` + errors.map(e => '  - ' + e).join('\n'));
  process.exit(1);
}
console.log('OK: 126 lời giải, mã nguồn, đường dẫn, manifest và ảnh chia sẻ đều hợp lệ.' + appleNote);
