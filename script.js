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

for (const button of document.querySelectorAll('[aria-haspopup="dialog"]')) {
  const dialog = document.getElementById(button.getAttribute('aria-controls'));
  button.onclick = () => dialog.showModal();
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  };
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
