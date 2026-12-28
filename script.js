const menu = document.querySelector('#menu');
const links = document.querySelector('#links');

function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  links.classList.toggle('open', open);
}

menu.onclick = () => toggleMenu(!links.classList.contains('open'));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) toggleMenu(false);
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
    if (event.pointerType === 'mouse') flip(true);
  };
  poster.onpointerleave = event => {
    if (event.pointerType === 'mouse') flip(false);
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
