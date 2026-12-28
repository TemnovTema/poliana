const hover = window.matchMedia('(hover:hover)');
const menu = document.querySelector('#menu');
const links = document.querySelector('#links');
const header = document.querySelector('header');
let lastY = 0;

function updateHeader() {
  const y = Math.max(0, window.scrollY);
  if (y > 0 && Math.abs(y - lastY) < 12) return;
  header.classList.toggle('scrolled', y > 100);
  header.classList.toggle('away', y > 100 && y > lastY);
  lastY = y;
}

window.addEventListener('scroll', updateHeader, { passive: true });
updateHeader();

function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  links.classList.toggle('open', open);
}

menu.onclick = () => toggleMenu(!links.classList.contains('open'));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) toggleMenu(false);

  // Only upward jumps need room for the returning navigation bar.
  const link = event.target.closest('a[href^="#"]');
  if (link) {
    const target = document.getElementById(link.hash.slice(1));
    target?.classList.toggle('from-below', target.getBoundingClientRect().top < 0);
  }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && links.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});

for (const group of document.querySelectorAll('.switch')) {
  const buttons = [...group.querySelectorAll('button')];
  for (const button of buttons) {
    button.onclick = () => {
      for (const tab of buttons) {
        const panel = document.getElementById(tab.getAttribute('aria-controls'));
        tab.setAttribute('aria-pressed', String(tab === button));
        panel.hidden = tab !== button;
      }
    };
  }
}

for (const poster of document.querySelectorAll('.poster')) {
  const flip = open => {
    poster.setAttribute('aria-expanded', String(open));
    poster.querySelector('.poster-back').setAttribute('aria-hidden', String(!open));
  };

  poster.onpointerenter = event => {
    if (hover.matches && event.pointerType === 'mouse') flip(true);
  };
  poster.onpointerleave = event => {
    if (hover.matches && event.pointerType === 'mouse') flip(false);
  };
  poster.onclick = () => flip(poster.getAttribute('aria-expanded') !== 'true');
  poster.onblur = () => flip(false);
  poster.onkeydown = event => {
    if (event.key === 'Escape') flip(false);
  };
}

// All three posters feature events from the opening day.
for (const poster of document.querySelectorAll('#posters .grid a')) {
  poster.onclick = () => document.querySelector('#schedule button').click();
}

const checkout = document.querySelector('#checkout');
const form = checkout.querySelector('form');
const steps = [...form.querySelectorAll('.step')];
const title = checkout.querySelector('h2');
const back = checkout.querySelector('.back');
const guest = form.querySelector('#guest');
const mail = form.querySelector('#mail');
let order;
let step;

function showStep(index) {
  step = index;
  const done = index === steps.length;
  const date = order.day ? form.elements.visit.value : '25–27 июля';
  const dateLabel = order.day ? date : order.period;
  const summary = [order.fare, ...dateLabel.split(' · '), order.price]
    .map(part => part.replaceAll(' ', '\u00a0')).join('\u00a0· ');

  steps.forEach((panel, i) => { panel.hidden = i !== index; });
  form.hidden = done;
  guest.disabled = mail.disabled = index !== 1;
  checkout.querySelector('.success').hidden = !done;
  back.hidden = index === 0 || done;
  checkout.querySelector('.progress').textContent = done ? 'Демо · не для входа' : 'Демо · ' + (index + 1) + ' из 3';
  const greeting = order.group ? 'Ура, вы с нами!' : 'Ура, ты с нами!';
  title.textContent = [order.fare, 'На кого билет?', 'Оплата', greeting][index];

  if (done) {
    let tip = 'Увидимся в пятницу на открытии у главной сцены!';
    if (order.day) tip = 'Увидимся на поляне ' + date + '! В программе уже выбран твой день.';
    const dayIndex = order.day ? [...form.elements.visit].findIndex(input => input.checked) : 0;
    document.querySelectorAll('#schedule .switch button')[dayIndex].click();
    if (order.camp) tip = 'Захвати палатку и спальник. Ждём у костра в пятницу в 21:00!';
    if (order.group) tip = 'У вас один билет на четверых. Встречайтесь у жёлтого входа и заходите вместе!';
    checkout.querySelector('.farewell').textContent = tip;
    const png = drawPass(order, date, guest.value.trim());
    for (const link of checkout.querySelectorAll('[download]')) link.href = png;
    checkout.querySelector('.pass img').src = png;
    checkout.querySelector('.pass img').alt = 'IT Поляна, Таруса, ' + summary + ', ' + guest.value.trim();
  } else {
    form.querySelector('.next').textContent = ['Продолжить', 'К оплате', 'Оплатить ' + order.price][index];
    for (const line of form.querySelectorAll('.summary')) line.textContent = summary;
    form.querySelector('.buyer').textContent = guest.value.trim() + '\n' + mail.value;
  }
  if (!checkout.open) checkout.showModal();
  checkout.scrollTop = 0;
  title.focus({ preventScroll: true });
}

for (const ticket of document.querySelectorAll('.ticket')) {
  ticket.querySelector('.stub').onclick = () => {
    order = {
      fare: ticket.querySelector('h3').textContent,
      price: ticket.querySelector('b').textContent,
      period: ticket.querySelector('small').textContent,
      day: ticket.classList.contains('day'),
      camp: ticket.classList.contains('camp'),
      group: ticket.classList.contains('company')
    };
    form.querySelector('.fare-period').textContent = order.period;
    form.querySelector('.fare-price').textContent = order.price;
    form.querySelector('.benefits').replaceChildren(ticket.querySelector('template').content.cloneNode(true));
    form.querySelector('fieldset').hidden = !order.day;
    showStep(0);
  };
}

// The demo never sends the form or requests payment details.
form.onsubmit = event => {
  event.preventDefault();
  showStep(step + 1);
};
back.onclick = () => showStep(step - 1);
checkout.querySelector('.close').onclick = () => checkout.close();
checkout.onclick = event => {
  if (event.target.closest('.after-sale a')) {
    checkout.close();
  }
  if (event.target !== checkout) return;
  const rect = checkout.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom) checkout.close();
};
checkout.onclose = () => {
  form.reset();
  checkout.querySelector('.buyer').textContent = '';
  for (const link of checkout.querySelectorAll('[download]')) link.removeAttribute('href');
  const img = checkout.querySelector('.pass img');
  img.removeAttribute('src');
  img.alt = '';
};

// Use the same artwork for the final screen and the offline PNG.
function drawPass(order, date, name) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 760;
  const ctx = canvas.getContext('2d');
  const ink = '#102d1a';
  const sun = '#ffe100';
  function line(text, x, y, font, color, width = 1080) {
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.fillText(text, x, y, width);
  }
  ctx.beginPath();
  ctx.roundRect(0, 0, 1200, 760, 56);
  ctx.clip();
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, 1200, 760);
  ctx.fillStyle = sun;
  ctx.fillRect(0, 482, 1200, 278);
  ctx.drawImage(document.querySelector('.test-card img'), 862, -72, 405, 444);
  line('IT Поляна', 60, 137, '900 105px Unbounded', '#fffff4', 770);
  line(date + ' 2025  ·  Таруса', 60, 222, '500 52px Inter', '#c4ee9c', 775);
  line(order.fare, 60, 405, '900 74px Unbounded', sun, 810);
  ctx.fillStyle = ink;
  for (let x = 70; x < 1140; x += 38) ctx.fillRect(x, 482, 21, 6);
  line(name, 60, 610, '500 64px Inter', ink, 1050);
  line((order.group ? '4 гостя' : '1 гость') + '  ·  ' + order.price, 60, 704, '500 48px Inter', ink);
  line('ДЕМО', 918, 704, '900 44px Unbounded', ink);
  ctx.globalCompositeOperation = 'destination-out';
  for (const x of [0, 1200]) {
    ctx.beginPath();
    ctx.arc(x, 482, 34, 0, Math.PI * 2);
    ctx.fill();
  }
  return canvas.toDataURL('image/png');
}

const map = document.querySelector('.map');
let currentZone;

function closeZone() {
  if (!currentZone) return;
  currentZone.setAttribute('aria-expanded', 'false');
  currentZone.nextElementSibling.hidden = true;
  currentZone = null;
}

function showZone(zone) {
  closeZone();
  currentZone = zone;
  const tip = zone.nextElementSibling;
  zone.setAttribute('aria-expanded', 'true');
  tip.hidden = false;
  const bounds = zone.getBoundingClientRect();
  const spaceBelow = Math.min(innerHeight, map.getBoundingClientRect().bottom) - bounds.bottom;
  tip.classList.toggle('above', spaceBelow < tip.offsetHeight + 12 && bounds.top > spaceBelow);
}

for (const zone of map.querySelectorAll('.zone')) {
  zone.onpointerenter = event => {
    if (hover.matches && event.pointerType === 'mouse') showZone(zone);
  };
  zone.onpointerleave = event => {
    if (hover.matches && event.pointerType === 'mouse' && zone === currentZone) closeZone();
  };
  zone.onclick = event => {
    if (zone === currentZone && !(hover.matches && event.pointerType === 'mouse')) closeZone();
    else showZone(zone);
  };
  zone.onblur = () => {
    if (zone === currentZone) closeZone();
  };
}
document.addEventListener('click', event => {
  if (!event.target.closest('.zone')) closeZone();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeZone();
});
