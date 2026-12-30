const hover = window.matchMedia('(hover:hover)');
const menu = document.querySelector('#menu');
const links = document.querySelector('#links');
const header = document.querySelector('header');
const mobile = matchMedia('(max-width:900px)');
const quickLinks = document.querySelector('.quick-links');
const about = document.querySelector('#about');
const tickets = document.querySelector('#tickets');
const clearAreas = document.querySelectorAll('#venue .switch, #promo, #posters .all-events, #speakers, #map');

function updateShortcuts() {
  if (!mobile.matches) return;
  const bottom = innerHeight;
  const inContent = about.getBoundingClientRect().top < 80 && tickets.getBoundingClientRect().top > bottom;
  const obstructed = inContent && [...clearAreas].some(area => {
    const bounds = area.getBoundingClientRect();
    return bounds.top < bottom && bounds.bottom > bottom - 100;
  });
  quickLinks.classList.toggle('ready', inContent && !obstructed);
}
window.addEventListener('resize', updateShortcuts);
mobile.addEventListener('change', () => toggleMenu(false));

let lastY = 0;

function updateHeader() {
  const y = Math.max(0, window.scrollY);
  if (y > 0 && Math.abs(y - lastY) < 12) return;
  updateShortcuts();
  header.classList.toggle('scrolled', y > 100);
  header.classList.toggle('away', y > 100 && y > lastY);
  lastY = y;
}

window.addEventListener('scroll', updateHeader, { passive: true });
updateHeader();

function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  links.classList.toggle('open', open);
  if (open) links.scrollTop = 0;
}

menu.onclick = event => {
  toggleMenu(!links.classList.contains('open'));
  if (!event.detail && links.classList.contains('open')) links.querySelector('a').focus();
};
document.addEventListener('click', event => {
  if (links.classList.contains('open') && !menu.contains(event.target)) toggleMenu(false);

  // Only upward jumps need room for the returning navigation bar.
  const link = event.target.closest('a[href^="#"]');
  if (link) {
    const target = document.getElementById(link.hash.slice(1));
    revealTarget(target);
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
    button.onclick = event => {
      const scene = button.querySelector('.scene-name');
      if (scene) {
        document.querySelector('#venue .scene').textContent = scene.textContent;
        if (group.scrollWidth > group.clientWidth) {
          const center = button.getBoundingClientRect().left + button.clientWidth / 2;
          group.scrollBy({
            left: center - group.getBoundingClientRect().left - group.clientWidth / 2,
            behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
          });
        }
      } else {
        // A tap on pinned dates starts the next day at its first event.
        // Deep links and checkout select the day without moving the page.
        if (event.isTrusted && mobile.matches && button.getAttribute('aria-pressed') !== 'true' &&
            group.previousElementSibling.getBoundingClientRect().bottom < 0) {
          group.parentElement.scrollIntoView({ block:'start', behavior:'instant' });
        }
        const previous = group.querySelector('[aria-pressed=true]');
        group.dataset.direction = buttons.indexOf(button) < buttons.indexOf(previous) ? 'back' : 'forward';
      }
      for (const tab of buttons) {
        const panel = document.getElementById(tab.getAttribute('aria-controls'));
        tab.setAttribute('aria-pressed', String(tab === button));
        if (tab === button && panel.dataset.src) {
          // Keep the thumbnail visible while the selected photo downloads.
          panel.style.backgroundImage = 'url("' + tab.querySelector('img').src + '")';
          panel.onload = () => { panel.style.backgroundImage = ''; };
          panel.src = panel.dataset.src;
          delete panel.dataset.src;
        }
        panel.hidden = tab !== button;
      }
      if (scene) {
        updateShortcuts();
        if (film.hidden) {
          promo.pause();
          showCover();
        } else if (event.isTrusted) {
          // A swipe only reveals the poster. A direct tap starts playback.
          playFilm(event);
        }
      }
    };
  }
}

// The venue's thumbnails and horizontal swipes share the same selection.
const venue = document.querySelector('#venue');
const film = venue.querySelector('#promo');
const promo = film.querySelector('video');
const cover = film.querySelector('.film-cover');

function showCover() {
  promo.hidden = true;
  cover.hidden = false;
}

function playFilm(event) {
  cover.hidden = true;
  promo.hidden = false;
  if (film.getBoundingClientRect().top < 0) film.scrollIntoView({ block:'center' });
  if (event.detail === 0) promo.focus({ preventScroll:true });
  promo.play().catch(() => { /* Keep native controls available if playback is blocked. */ });
}

showCover();
cover.addEventListener('click', playFilm);
promo.addEventListener('ended', showCover);
if ('IntersectionObserver' in window) {
  new IntersectionObserver(entries => {
    if (!entries[entries.length - 1].isIntersecting) promo.pause();
  }).observe(film);
}
const photos = [...venue.querySelectorAll('.switch button')];
let touchStart;
venue.addEventListener('touchstart', event => {
  touchStart = !event.target.closest('.switch, video') && event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
venue.addEventListener('touchend', event => {
  if (!touchStart) return;
  const end = event.changedTouches[0];
  const dx = end.clientX - touchStart.clientX;
  const dy = end.clientY - touchStart.clientY;
  touchStart = null;
  if (Math.abs(dx) < Math.max(40, Math.abs(dy) * 1.5)) return;
  const current = photos.findIndex(tab => tab.getAttribute('aria-pressed') === 'true');
  photos[(current - Math.sign(dx) + photos.length) % photos.length].click();
});

// Keep native touch scrolling and provide a button alternative.
const strip = document.querySelector('#poster-list');
const [previous, next] = document.querySelectorAll('.poster-nav button');
function updatePosters() {
  previous.disabled = strip.scrollLeft <= 2;
  next.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 2;
}
function scrollPoster(direction) {
  const [first, second] = strip.children;
  strip.scrollBy({ left: direction * (second.offsetLeft - first.offsetLeft) });
}
previous.onclick = () => scrollPoster(-1);
next.onclick = () => scrollPoster(1);
strip.addEventListener('scroll', updatePosters, { passive: true });
window.addEventListener('resize', updatePosters);
updatePosters();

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

// On a wide screen the profile touches its flower so the pointer can reach the links.
// On touch screens the native popover opens in the centre and dismisses on outside tap.
const floatingProfile = window.matchMedia('(min-width:901px) and (hover:hover)');

function positionProfile(profile) {
  if (!floatingProfile.matches) {
    profile.style.left = profile.style.top = '';
    return;
  }
  const flower = profile.previousElementSibling.getBoundingClientRect();
  if (flower.bottom < 0 || flower.top > innerHeight) {
    profile.hidePopover();
    return;
  }
  const edge = document.documentElement.clientWidth - profile.offsetWidth - 12;
  const left = flower.right < edge ? flower.right - 18 : flower.left - profile.offsetWidth + 18;
  const top = flower.top + (flower.height - profile.offsetHeight) / 2;
  profile.style.left = Math.max(12, Math.min(edge, left)) + 'px';
  profile.style.top = Math.max(12, Math.min(innerHeight - profile.offsetHeight - 12, top)) + 'px';
}

for (const flower of document.querySelectorAll('.blossom')) {
  const profile = flower.nextElementSibling;
  let preview = false;
  let timer;

  flower.onpointerenter = event => {
    if (!floatingProfile.matches || event.pointerType !== 'mouse' || profile.matches(':popover-open')) return;
    if (document.querySelector('.guest-info:popover-open:focus-within')) return;
    timer = setTimeout(() => {
      if (!flower.matches(':hover') || profile.matches(':popover-open')) return;
      preview = true;
      profile.showPopover({ source: flower });
      positionProfile(profile);
    }, 140);
  };
  flower.onclick = event => {
    clearTimeout(timer);
    if (preview && profile.matches(':popover-open')) event.preventDefault();
    preview = false;
  };
  flower.parentElement.onpointerenter = () => clearTimeout(timer);
  flower.parentElement.onpointerleave = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (preview && !profile.matches(':focus-within')) profile.hidePopover();
    }, 120);
  };
  profile.ontoggle = () => {
    if (profile.matches(':popover-open')) positionProfile(profile);
    else preview = false;
  };
  profile.onclick = event => {
    if (event.target.closest('a')) profile.hidePopover();
  };
}

function updateProfile() {
  const profile = document.querySelector('.guest-info:popover-open');
  if (profile) positionProfile(profile);
}
window.addEventListener('resize', updateProfile);
window.addEventListener('scroll', updateProfile, { passive:true });

// Reveal the right panel before the browser follows a poster or speaker link.
function revealTarget(target) {
  if (!target?.matches('details')) return;
  const day = target.closest('#schedule ul');
  if (day) document.querySelector('[aria-controls="' + day.id + '"]').click();
  target.open = true;
}

function restoreTarget() {
  const target = document.getElementById(location.hash.slice(1));
  const hiddenDay = target?.closest('#schedule ul[hidden]');
  revealTarget(target);
  if (hiddenDay) target.scrollIntoView();
}
window.addEventListener('hashchange', restoreTarget);
restoreTarget();

const overnight = document.querySelector('.overnight input');
const packing = document.querySelector('#packing');
const meter = packing.querySelector('progress');
const campingItems = packing.querySelector('#camp-items');
const packingKey = 'it-polyana:2027:packing';
const packingInputs = [...packing.querySelectorAll('input')];
try {
  const saved = JSON.parse(localStorage.getItem(packingKey));
  if (Array.isArray(saved)) {
    for (const input of packingInputs) input.checked = saved.includes(input.name);
  }
} catch { /* Storage may be unavailable in private browsing. */ }

function updatePacking(save = true) {
  campingItems.inert = !overnight.checked;
  const items = packing.querySelectorAll('.items input:not([inert] input)');
  const count = [...items].filter(item => item.checked).length;
  meter.max = items.length;
  meter.value = count;
  packing.querySelector('output').textContent = count === items.length
    ? 'Всё собрано! До встречи на поляне!'
    : 'Собрано ' + count + ' из ' + items.length;
  if (!save) return;
  try {
    const checked = packingInputs.filter(input => input.checked).map(input => input.name);
    localStorage.setItem(packingKey, JSON.stringify(checked));
  } catch { /* Keep the checklist usable without storage. */ }
}
packing.addEventListener('change', () => updatePacking());
updatePacking(false);

const checkout = document.querySelector('#checkout');
const form = checkout.querySelector('form');
const steps = [...form.querySelectorAll('.step')];
const title = checkout.querySelector('h2');
const back = checkout.querySelector('.back');
const save = checkout.querySelector('.save');
const guest = form.querySelector('#guest');
const mail = form.querySelector('#mail');
let order;
let step;

function showStep(index) {
  step = index;
  const done = index === steps.length;
  const date = order.day ? form.elements.visit.value : '23–25 июля';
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
    overnight.checked = order.camp;
    updatePacking();
    let tip = 'Увидимся в пятницу на открытии у главной сцены!';
    if (order.day) tip = 'Увидимся на поляне ' + date + '! В программе уже выбран твой день.';
    const dayIndex = order.day ? [...form.elements.visit].findIndex(input => input.checked) : 0;
    document.querySelectorAll('#schedule .switch button')[dayIndex].click();
    if (order.camp) tip = 'Захвати палатку и спальник. Ждём у костра в пятницу в 21:00!';
    if (order.group) tip = 'У вас один билет на четверых. Встречайтесь у жёлтого входа и заходите вместе!';
    checkout.querySelector('.farewell').textContent = tip;
    checkout.querySelector('.pass img').src = drawPass(order, date, guest.value.trim());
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
  const price = ticket.querySelector('b').textContent;
  ticket.querySelector('.tear').dataset.price = price;
  const stub = ticket.querySelector('.stub');
  stub.setAttribute('aria-label', stub.getAttribute('aria-label') + ', ' + price);
  stub.onclick = () => {
    order = {
      fare: ticket.querySelector('h3').textContent,
      price,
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
const proposal = document.querySelector('#proposal');
const proposalForm = proposal.querySelector('form');
const proposalTitle = proposal.querySelector('h2');
const proposalResult = proposal.querySelector('.proposal-result');

document.querySelector('[aria-controls="proposal"]').onclick = () => proposal.showModal();
proposalForm.onsubmit = event => {
  event.preventDefault();
  proposalResult.querySelector('.talk-preview').textContent = '«' + proposalForm.querySelector('#talk-topic').value.trim() + '»';
  proposalForm.hidden = true;
  proposalResult.hidden = false;
  proposalTitle.textContent = 'Спасибо за идею!';
  proposalTitle.focus();
  proposal.scrollTop = 0;
};
proposalResult.querySelector('button').onclick = () => proposal.close();
proposal.onclose = () => {
  proposalForm.reset();
  proposalResult.querySelector('.talk-preview').textContent = '';
  proposalForm.hidden = false;
  proposalResult.hidden = true;
  proposalTitle.textContent = 'Стать спикером';
};

for (const button of document.querySelectorAll('.socials button')) {
  button.onclick = () => document.getElementById(button.getAttribute('aria-controls')).showModal();
}

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.onclick = event => {
    if (event.target.closest('a[href^="#"]')) dialog.close();
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  };
}

const wallet = checkout.querySelector('.wallet');
const walletLabel = wallet.querySelector('span');
const walletName = /Android/i.test(navigator.userAgent) ? 'Google Wallet' : 'Apple Wallet';
walletLabel.textContent = 'Добавить в ' + walletName;
wallet.onclick = () => {
  walletLabel.textContent = 'Добавлено в ' + walletName;
  wallet.disabled = true;
};

save.onclick = () => {
  save.textContent = 'Скачано';
  save.disabled = true;
};
checkout.onclose = () => {
  form.reset();
  checkout.querySelector('.buyer').textContent = '';
  wallet.disabled = false;
  walletLabel.textContent = 'Добавить в ' + walletName;
  save.disabled = false;
  save.textContent = 'Скачать билет';
  const img = checkout.querySelector('.pass img');
  img.removeAttribute('src');
  img.alt = '';
};

// Render the ticket preview locally.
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
  line(date + ' 2027  ·  Таруса', 60, 222, '500 52px Inter', '#c4ee9c', 775);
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
const mapWindow = document.querySelector('#map-window');
const zoom = document.querySelector('.map-zoom');
const mapView = document.querySelector('#map-view');
const pan = document.querySelector('#map-pan');
const key = document.querySelector('#map-key');
const keyButton = mapView.querySelector('[aria-controls="map-key"]');
const plus = mapView.querySelector('[data-in]');
const minus = mapView.querySelector('[data-out]');
const fit = mapView.querySelector('[data-fit]');
let currentZone;

function fitWidth() {
  return Math.min(pan.clientWidth, pan.clientHeight * 32 / 33);
}

// Keep the same point on the map beneath the fingers as scale changes.
function resizeMap(width, x = pan.clientWidth / 2, y = pan.clientHeight / 2) {
  closeZone();
  const old = map.getBoundingClientRect();
  const frame = pan.getBoundingClientRect();
  const u = (frame.left + x - old.left) / old.width;
  const v = (frame.top + y - old.top) / old.height;
  const min = fitWidth();
  width = Math.min(1920, Math.max(min, width));
  map.style.width = width + 'px';
  pan.scrollLeft = u * width - x;
  pan.scrollTop = v * map.offsetHeight - y;
  minus.disabled = width <= min + 1;
  plus.disabled = width >= 1919;
}

function toggleKey(open) {
  closeZone();
  key.hidden = !open;
  pan.hidden = open;
  keyButton.setAttribute('aria-expanded', String(open));
  keyButton.textContent = open ? 'К карте' : 'Легенда';
  for (const button of [fit, minus, plus]) button.hidden = open;
  if (open) key.scrollTop = 0;
}

zoom.onclick = () => {
  closeZone();
  mapWindow.style.aspectRatio = '32 / 33';
  pan.append(map);
  mapView.showModal();
  resizeMap(Math.max(960, pan.clientHeight * 1.33, fitWidth()));
  pan.scrollLeft = (map.offsetWidth - pan.clientWidth) / 2;
  pan.scrollTop = map.offsetHeight * .064;
};
mapView.onclose = () => {
  pointers.clear();
  toggleKey(false);
  map.style.width = '';
  mapWindow.append(map);
  mapWindow.style.aspectRatio = '';
  zoom.focus({ preventScroll:true });
};
keyButton.onclick = () => toggleKey(key.hidden);
fit.onclick = () => resizeMap(fitWidth());
plus.onclick = () => resizeMap(map.offsetWidth * 1.4);
minus.onclick = () => resizeMap(map.offsetWidth / 1.4);
new ResizeObserver(() => {
  if (mapView.open && !pan.hidden && map.offsetWidth < fitWidth()) resizeMap(fitWidth());
}).observe(pan);

map.querySelectorAll('.zone').forEach((zone, i) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = zone.getAttribute('aria-label');
  button.dataset.number = String(i + 1).padStart(2, '0');
  button.onclick = () => {
    toggleKey(false);
    resizeMap(Math.max(960, map.offsetWidth));
    pan.scrollLeft = zone.offsetLeft - pan.clientWidth / 2;
    pan.scrollTop = zone.offsetTop - pan.clientHeight * .3;
    zone.focus({ preventScroll:true });
    showZone(zone);
  };
  key.querySelector('.map-index').append(button);
});

const pointers = new Map();
let moved = false;
function gesture() {
  const [a, b = a] = pointers.values();
  const rect = pan.getBoundingClientRect();
  return {
    x:(a.clientX + b.clientX) / 2 - rect.left,
    y:(a.clientY + b.clientY) / 2 - rect.top,
    distance:Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
  };
}
pan.onpointerdown = event => {
  if (event.button !== 0 || event.target.closest('.map-tip')) return;
  moved = pointers.size > 0;
  pointers.set(event.pointerId, event);
  event.target.setPointerCapture(event.pointerId);
};
pan.onpointermove = event => {
  const start = pointers.get(event.pointerId);
  if (!start) return;
  if (!moved && Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) < 5) return;
  moved = true;
  closeZone();
  const before = gesture();
  pointers.set(event.pointerId, event);
  const after = gesture();
  if (before.distance > 0) resizeMap(map.offsetWidth * after.distance / before.distance, before.x, before.y);
  pan.scrollLeft += before.x - after.x;
  pan.scrollTop += before.y - after.y;
};
pan.onpointerup = pan.onpointercancel = pan.onlostpointercapture = event => pointers.delete(event.pointerId);
pan.addEventListener('click', event => {
  if (moved && event.detail) event.stopPropagation();
}, true);
pan.onwheel = closeZone;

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
  if (mapView.open) return;
  const bounds = zone.getBoundingClientRect();
  const frame = mapWindow.getBoundingClientRect();
  const spaceBelow = Math.min(innerHeight, frame.bottom) - bounds.bottom;
  const spaceAbove = bounds.top - Math.max(0, frame.top);
  tip.classList.toggle('above', spaceBelow < tip.offsetHeight + 12 && spaceAbove > spaceBelow);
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
  if (!event.target.closest('.zone, .map-index button')) closeZone();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeZone();
});

// One entrance per element. Keep content visible until the observer fires,
// including when following a direct link or restoring a scrolled page.
if ('IntersectionObserver' in window && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  // Space replies apart even when a fast scroll brings all cursors into view at once.
  let nextReply = 0;
  function playReply(cursor) {
    const bubble = cursor.querySelector('span');
    const text = bubble.textContent;
    const now = performance.now();
    const delay = Math.max(0, nextReply - now);
    const interval = 68;
    nextReply = now + delay + text.length * interval + 180;
    cursor.style.setProperty('--cue', delay + 'ms');
    cursor.classList.replace('waiting', 'arrived');
    bubble.dataset.typed = '';
    let index = 0;
    function typeLetter() {
      bubble.dataset.typed = text.slice(0, ++index);
      if (index < text.length) setTimeout(typeLetter, interval);
      else setTimeout(() => delete bubble.dataset.typed, 330);
    }
    setTimeout(typeLetter, delay + 420);
  }

  // Wait until the bubble itself is visible so the typing isn't over before it scrolls in.
  const chat = new IntersectionObserver(entries => {
    for (const { target, intersectionRatio } of entries) {
      if (intersectionRatio < .75) continue;
      chat.unobserve(target);
      playReply(target);
    }
  }, { threshold:.75, rootMargin:'0px 0px -24px' });
  document.querySelectorAll('.voices .cursor').forEach(cursor => {
    cursor.classList.add('waiting');
    chat.observe(cursor);
  });

  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (target.matches(':focus-within')) continue;
      target.classList.add('arrived');
    }
  }, { rootMargin:'24px 0px' });
  document.querySelectorAll(`
    #about h2, #about p, #people h2, .grid article, .heading, #schedule .switch, #schedule ul, #speakers-title,
    .blossom, .location, .invite-copy, .fare-head, .packing-card, .brands > div,
    footer .wordmark, .meadow
  `).forEach(element => observer.observe(element));
}
