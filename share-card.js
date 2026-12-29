import { encode } from './vendor/uqr-0.1.2.mjs';

const ink = '#102d1a', green = '#327620', lime = '#c4ee9c', sun = '#ffe100', paper = '#fffff4';
let mark;
async function loadMark() {
  const response = await fetch('assets/flower.svg');
  const svg = new DOMParser().parseFromString(await response.text(), 'image/svg+xml');
  return new Path2D(svg.querySelector('path').getAttribute('d'));
}

// QR and illustration are rendered on-device. No list or image is uploaded.
export async function drawCard(items, url, format) {
  const [flower] = await Promise.all([
    mark ||= loadMark().catch(error => { mark = null; throw error; }),
    document.fonts.load('900 100px Unbounded', 'IT Поляна'),
    document.fonts.load('500 40px Inter', 'Таруса 2025')
  ]);
  const story = format === 'story';
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = story ? 1920 : 1350;
  const ctx = canvas.getContext('2d');

  function text(value, x, y, size, color, bold = false, align = 'left', max = 1080) {
    ctx.fillStyle = color;
    ctx.textAlign = align;
    const font = bold ? 'Unbounded' : 'Inter';
    do {
      ctx.font = (bold ? '900 ' : '500 ') + size + 'px ' + font;
      ctx.letterSpacing = (bold ? -.045 : -.02) * size + 'px';
      size--;
    } while (ctx.measureText(value).width > max && size > 25);
    ctx.fillText(value, x, y, max);
  }

  function bloom(x, y, size, color, angle = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(size / 167, size / 167);
    ctx.translate(-83.5, -91.5);
    ctx.fillStyle = color;
    ctx.fill(flower);
    ctx.restore();
  }

  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // The contours repeat the live meadow's silhouette.
  const path = new Path2D(document.querySelector('.lawn path').getAttribute('d'));
  const mid = story ? 866 : 615;
  const height = story ? 760 : 580;
  for (let i = 4; i >= 0; i--) {
    ctx.save();
    ctx.translate(540, mid);
    ctx.rotate(-.08);
    ctx.scale((1000 + i * 110) / 480, (height + i * 80) / 222);
    ctx.translate(-240, -111);
    ctx.fillStyle = i % 2 ? ink : green;
    ctx.fill(path);
    ctx.restore();
  }

  // A consistent visual rhythm for a single visit or all 27 events.
  const n = items.length;
  const rows = n <= 3 ? 1 : Math.max(2, Math.ceil(n / (story ? 5 : 6)));
  const order = [0, -1, 1, -.55, .7];
  let index = 0;
  for (let r = 0; r < rows; r++) {
    const cols = Math.ceil((n - index) / (rows - r));
    const dx = Math.min(780 / cols, 330);
    const dy = height * .78 / rows;
    for (let c = 0; c < cols; c++, index++) {
      const item = items[index];
      const size = Math.min(dx * .81, dy * (rows > 1 ? .61 : .77)) * [1,.9,1.05,.94][index%4];
      const tilt = ((item.id.charCodeAt(1) % 7) - 3) * .1;
      const x = 540 + (c - (cols - 1) / 2) * dx + (rows > 1 ? (r % 2 ? 18 : -18) : 0);
      const y = mid + (r - (rows - 1) / 2) * dy - size * .17 + order[index%5] * dy * .093;
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(size / 100, size / 100);
      ctx.fillStyle = lime;
      ctx.fill(new Path2D('M0 49Q-9 78 1 98Q-1 75 5 49M0 88Q-25 87-34 60Q-7 61 0 88M-1 78Q6 49 34 49Q29 73-1 78'));
      ctx.restore();
      bloom(x, y, size, item.color, tilt);
    }
  }

  const top = story ? 185 : 0;
  text('25–27 июля 2025', 64, top + 92, 40, lime);
  text('Таруса', 1016, top + 92, 40, lime, false, 'right');
  text('IT', 53, top + 268, 167, sun, true, 'left', 144);
  bloom(280, top + 207, 116, sun);
  text('Поляна', 365, top + 268, 178, paper, true, 'left', 662);

  // Show times for a single day, or one highlight per day for a weekend.
  const dayGroups = new Map();
  for (const item of items) {
    if (!dayGroups.has(item.date)) dayGroups.set(item.date, []);
    dayGroups.get(item.date).push(item);
  }
  const singleDay = dayGroups.size === 1;
  const base = story ? 1340 : 980;
  ctx.fillStyle = paper;
  ctx.beginPath();
  ctx.roundRect(44, base, 992, 320, 44);
  ctx.fill();
  ctx.strokeStyle = '#9baf94';
  ctx.setLineDash([11,12]);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(751,base);
  ctx.lineTo(751,base+320);
  ctx.stroke();
  for (const y of [base,base+320]) {
    ctx.beginPath();
    ctx.fillStyle = ink;
    ctx.arc(751,y,19,0,Math.PI*2);
    ctx.fill();
  }
  text('Мой план', 85, base + 83, 54, ink, true);
  text(singleDay ? items[0].date : items.length + ' из 27', 708, base + 82, 35, green, false, 'right');
  const highlights = singleDay
    ? items.slice(0, 3).map((item, i) => [item.time, item.title, i === 2 ? items.length - 3 : 0])
    : [...dayGroups].map(([date, group]) => [date.slice(0, 2) + '.07', group[0].title, group.length - 1]);
  highlights.forEach(([label, title, extra], i) => {
    const y = base + 205 + (i - (highlights.length - 1) / 2) * 62;
    text(label, 85, y, 34, green);
    text(title, 207, y, 36, ink, false, 'left', extra ? 432 : 498);
    if (extra) text('+' + extra, 708, y, 34, green, false, 'right');
  });

  const qr = encode(url, { ecc:'M', border:4 });
  const unit = Math.floor(270 / qr.size);
  const x = Math.round(894 - unit * qr.size / 2);
  const y = Math.round(base + 139 - unit * qr.size / 2);
  ctx.fillStyle = ink;
  qr.data.forEach((row, j) => row.forEach((on, i) => {
    if (on) ctx.fillRect(x + i * unit, y + j * unit, unit, unit);
  }));
  text('Открыть план', 894, base + 284, 28, ink, false, 'center');
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(), 'image/png'));
}
