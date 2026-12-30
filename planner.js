(() => {
  const panel = document.querySelector('#my-meadow');
  const openers = document.querySelectorAll('.open-plan');
  const field = panel.querySelector('.garden-flowers');
  const caption = panel.querySelector('.garden-caption');
  const days = panel.querySelector('.plan-days');
  const undo = panel.querySelector('.plan-undo');
  const status = document.querySelector('.plan-status');
  const storageKey = 'it-polyana:2027:events';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const events = [];
  let undoTimer, noticeTimer;

  const types = {
    talk: ['#ffe100', 'Выступление'],
    workshop: ['#fffff4', 'Практика'],
    music: ['#c5adff', 'Музыка и шоу'],
    social: ['#ffaacb', 'Отдых и общение']
  };

  function element(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  // Read the same titles, times, locations and order as the festival programme.
  for (const day of document.querySelectorAll('#schedule ul')) {
    const date = day.getAttribute('aria-label');
    const weekday = document.querySelector('[aria-controls="' + day.id + '"] span').textContent;
    const group = element('section', 'plan-day');
    group.append(element('h3', '', date), element('span', 'plan-weekday', weekday));
    const list = element('ul', '');
    group.append(list);
    days.append(group);

    for (const event of day.querySelectorAll('details')) {
      const id = event.id;
      const title = event.querySelector('summary b').textContent;
      const time = event.querySelector('time').textContent;
      const place = event.querySelector('summary span').textContent;
      const [color, type] = types[event.dataset.kind];
      const pick = element('button', 'pick');
      pick.type = 'button';
      pick.onclick = () => toggle(item);
      event.after(pick);

      const row = element('li', 'plan-row');
      row.style.setProperty('--petal', color);
      const link = element('a', 'plan-link');
      link.href = '#' + id;
      const copy = element('span', 'plan-copy');
      copy.append(element('strong', '', title), element('span', '', place));
      const marker = element('span', 'plan-marker');
      marker.title = type;
      link.append(marker, element('time', '', time), copy);
      const remove = element('button', 'remove-event');
      remove.type = 'button';
      remove.setAttribute('aria-label', 'Убрать «' + title + '» из моей поляны');
      remove.onclick = () => { if (!incoming || !saved.has(id)) toggle(item); };
      row.append(link, remove);
      list.append(row);

      const flower = element('button', 'garden-flower');
      flower.type = 'button';
      flower.style.setProperty('--petal', color);
      const label = date + ' · ' + time + ' · ' + title;
      flower.setAttribute('aria-label', type + '. ' + label);
      function showName() {
        caption.textContent = label;
        caption.hidden = false;
      }
      flower.onpointermove = e => { if (e.pointerType === 'mouse' && caption.hidden) showName(); };
      flower.onfocus = showName;
      flower.onblur = flower.onpointerleave = () => { caption.hidden = true; };
      flower.onclick = () => {
        caption.hidden = true;
        days.querySelector('.highlight')?.classList.remove('highlight');
        row.classList.add('highlight');
        link.focus({ preventScroll:true });
        row.scrollIntoView({ block:'center', behavior:reduced.matches ? 'instant' : 'smooth' });
      };
      field.append(flower);
      const item = { id, title, pick, row, flower, date, time, color };
      events.push(item);
    }
  }

  function readSaved() {
    try {
      const ids = JSON.parse(localStorage.getItem(storageKey));
      if (Array.isArray(ids)) return new Set(events.filter(item => ids.includes(item.id)).map(item => item.id));
    } catch { /* Continue without storage in private browsing. */ }
    return new Set();
  }
  let saved = readSaved();

  // Short lists have their own compositions. Larger fields grow in staggered rows.
  function plant(items) {
    const n = items.length;
    const layouts = [
      [], [[50,39]], [[35,43],[66,39]],
      [[23,46],[49,34],[73,52]],
      [[19,46],[41,31],[59,54],[81,40]],
      [[16,49],[35,29],[49,57],[65,34],[83,52]],
      [[14,45],[31,28],[39,61],[56,39],[70,64],[84,34]],
      [[14,43],[30,25],[33,62],[48,45],[62,29],[68,64],[84,45]]
    ];
    const rows = n < 8 ? 0 : Math.ceil(n / (n > 20 ? 6 : 5));
    field.parentElement.style.setProperty('--rows', rows);
    let i = 0;
    for (let r = 0; r < (rows || 1); r++) {
      const cols = rows ? Math.ceil((n - i) / (rows - r)) : n;
      for (let c = 0; c < cols; c++, i++) {
        const [x,y] = layouts[n]?.[i] || [
          50 + (c - (cols - 1) / 2) * ((r === 0 || r === rows - 1 ? 76 : 85) / cols) + (r % 2 ? 1 : -1),
          12 + (r + .5) * 70 / rows + (c % 2 ? -2 : 2)
        ];
        const style = items[i].flower.style;
        style.left = x + '%';
        style.top = y + '%';
        const size = rows ? 66 / cols : [0,24,21,17,14,13,12,11][n];
        const width = size * [1,.88,1.08,.94][i%4] + 'cqw';
        // Leave headroom for the stem above each successive row.
        const limit = [0,0,45,34,30,28][rows];
        style.setProperty('--size', rows ? 'min(' + width + ', ' + limit + 'px)' : width);
        style.setProperty('--tilt', [-12,9,-5,15,4][i%5] + 'deg');
        style.setProperty('--delay', (-i * .71) + 's');
      }
    }
  }

  const plurals = new Intl.PluralRules('ru');
  function count(n, forms) {
    return n + ' ' + forms[plurals.select(n)];
  }

  // Permanent positions for the 2027 edition. Reordering the schedule must not break old links.
  const linkIds = [
    'coffee','opening','ai','coworking','prototype','portfolio','live','dinner','fire',
    'yoga','breakfast','sounds','dj','recording','beat','frisbee','jam','light',
    'meditation','books','photo','projects','picnic','postcards','showcase','acoustic','closing'
  ];
  const shareButton = panel.querySelector('#share-open');
  const importButton = panel.querySelector('#import-plan');
  const programLink = panel.querySelector('.plan-bottom a');
  const title = panel.querySelector('#meadow-title');
  const sharePanel = document.querySelector('#share-plan');
  let incoming = null;

  function linkFor(items) {
    const mask = items.reduce((bits, item) => bits | (1 << linkIds.indexOf(item.id)), 0);
    const url = new URL(location.protocol === 'file:' ? 'https://poliana-ten.vercel.app/' : location.origin);
    url.hash = 'p1=' + mask.toString(36);
    return url.href;
  }

  function showPlan() {
    status.textContent = '';
    undo.hidden = true;
    caption.hidden = true;
    days.querySelector('.highlight')?.classList.remove('highlight');
    if (!panel.open) panel.showModal();
    panel.querySelector('.plan-scroll').scrollTop = 0;
  }

  function readLink() {
    if (!location.hash.startsWith('#p1=')) {
      if (incoming && panel.open) panel.close();
      return;
    }
    const token = location.hash.slice(4);
    const bits = /^[a-z0-9]{1,6}$/.test(token) ? parseInt(token, 36) : 0;
    if (!bits || bits >= 2 ** linkIds.length) {
      status.textContent = 'Ссылка на подборку повреждена';
      setTimeout(() => { status.textContent = ''; }, 4000);
      return;
    }
    incoming = new Set(linkIds.filter((id, i) => bits & (1 << i)));
    if (sharePanel.open) sharePanel.close();
    render();
    showPlan();
  }

  function leaveShared() {
    if (!incoming) return;
    incoming = null;
    if (location.hash.startsWith('#p1=')) history.replaceState(null, '', location.pathname + location.search);
    render();
  }

  function persist() {
    try { localStorage.setItem(storageKey, JSON.stringify([...saved])); } catch { /* Session only. */ }
    render();
  }

  importButton.onclick = () => {
    for (const id of incoming) saved.add(id);
    persist();
    programLink.focus({ preventScroll:true });
  };

  function render() {
    const selected = events.filter(item => (incoming || saved).has(item.id));
    const missing = selected.filter(item => !saved.has(item.id));
    const hint = panel.querySelector('.guest-hint');
    title.textContent = incoming ? 'Поляна друга' : 'Моя поляна';
    panel.classList.toggle('shared', !!incoming);
    hint.hidden = !incoming;
    hint.textContent = missing.length ? 'Добавь всю подборку или выбери события по одному. Твой план сохранится.' : 'Все события уже на твоей поляне.';
    shareButton.hidden = !!incoming || !selected.length;
    importButton.hidden = !incoming || !missing.length;
    const n = selected.length;
    const eventForms = {one:'событие', few:'события', many:'событий'};
    const total = count(n, eventForms);
    for (const opener of openers) {
      opener.querySelector('.plan-count').textContent = saved.size;
      opener.setAttribute('aria-label', 'Моя поляна, ' + count(saved.size, eventForms));
    }
    for (const { id, title, pick, row, flower } of events) {
      const on = saved.has(id);
      pick.setAttribute('aria-pressed', String(on));
      pick.setAttribute('aria-label', 'Моя поляна · ' + title);
      pick.title = on ? 'Убрать из моей поляны' : 'Добавить в мою поляну';
      row.hidden = flower.hidden = incoming ? !incoming.has(id) : !on;
      const action = row.querySelector('button');
      action.disabled = !!incoming && on;
      const verb = incoming ? (on ? 'Уже добавлено' : 'Добавить к себе') : 'Убрать из моей поляны';
      action.setAttribute('aria-label', verb + ' · ' + title);
      action.title = verb;
    }
    let dayCount = 0;
    for (const group of days.children) {
      group.hidden = !group.querySelector('li:not([hidden])');
      if (!group.hidden) dayCount++;
    }
    caption.hidden = true;
    panel.querySelector('.plan-empty').hidden = n > 0;
    panel.querySelector('.seedling').toggleAttribute('hidden', n > 0);
    panel.querySelector('.plan-stats').textContent = n ? total + ' · ' + count(dayCount, {one:'день',few:'дня',many:'дней'}) : '';
    programLink.textContent = incoming ? 'Моя поляна' : n ? 'Программа' : 'Смотреть программу';
    plant(selected);
  }

  function toggle(item) {
    const removing = saved.has(item.id);
    const visible = events.filter(entry => !entry.row.hidden);
    if (removing) saved.delete(item.id);
    else saved.add(item.id);
    persist();
    if (incoming) return;

    clearTimeout(undoTimer);
    undo.hidden = true;
    if (panel.open) {
      if (removing) {
        const index = visible.indexOf(item);
        const nearby = visible[index + 1] || visible[index - 1];
        undo.hidden = false;
        undo.querySelector('button').onclick = () => {
          toggle(item);
          item.row.querySelector('a').focus();
        };
        undoTimer = setTimeout(() => {
          if (!undo.matches(':focus-within')) undo.hidden = true;
        }, 5000);
        const target = nearby?.row.querySelector('button') || panel.querySelector('.plan-bottom a');
        target.focus({preventScroll:true});
        if (nearby) target.scrollIntoView({block:'nearest', behavior:'instant'});
      }
    } else {
      if (!reduced.matches) {
        for (const badge of document.querySelectorAll('.plan-count')) {
          badge.animate([{transform:'scale(1)'}, {transform:'scale(1.35)'}, {transform:'scale(1)'}], 340);
        }
      }
      clearTimeout(noticeTimer);
      status.textContent = removing ? 'Убрано из моей поляны' : 'Добавлено в мою поляну';
      noticeTimer = setTimeout(() => { status.textContent = ''; }, 1700);
    }
  }

  for (const opener of openers) opener.onclick = showPlan;
  panel.onclose = leaveShared;
  programLink.onclick = event => {
    if (!incoming) return;
    event.preventDefault();
    event.stopPropagation();
    leaveShared();
    showPlan();
  };
  window.addEventListener('hashchange', readLink);
  window.addEventListener('storage', event => {
    if (event.key !== storageKey && event.key !== null) return;
    saved = readSaved();
    undo.hidden = true;
    render();
  });
  const copy = sharePanel.querySelector('#copy-plan');
  const manual = sharePanel.querySelector('.manual-link');
  const sendLink = sharePanel.querySelector('.send-link');
  const formats = sharePanel.querySelectorAll('[data-format]');
  const preview = sharePanel.querySelector('.card-preview img');
  const pending = sharePanel.querySelector('.card-preview p');
  const actions = sharePanel.querySelector('#card-actions');
  const download = sharePanel.querySelector('#download-card');
  const send = sharePanel.querySelector('#send-card');
  const feedback = sharePanel.querySelector('.share-feedback');
  let snapshot, url, cardFile, renderId = 0, copyTimer;

  function resetPreview() {
    renderId++;
    if (preview.src) URL.revokeObjectURL(preview.src);
    preview.removeAttribute('src');
    preview.hidden = actions.hidden = true;
    feedback.textContent = '';
    cardFile = null;
  }

  async function makeCard(format) {
    resetPreview();
    const id = renderId;
    for (const tab of formats) tab.setAttribute('aria-pressed', String(tab.dataset.format === format));
    pending.textContent = 'Собираем карточку…';
    pending.hidden = false;
    try {
      const { drawCard } = await import('./share-card.js');
      if (id !== renderId) return;
      const blob = await drawCard(snapshot, url, format);
      if (id !== renderId) return;
      const filename = 'it-polyana-' + format + '.png';
      cardFile = new File([blob], filename, { type:'image/png' });
      preview.src = download.href = URL.createObjectURL(blob);
      download.download = filename;
      send.hidden = !navigator.canShare?.({ files:[cardFile] });
      pending.hidden = true;
      preview.hidden = actions.hidden = false;
    } catch {
      if (id === renderId) pending.textContent = 'Карточка не загрузилась. Попробуй ещё раз или скопируй ссылку.';
    }
  }

  shareButton.onclick = () => {
    snapshot = events.filter(item => saved.has(item.id));
    if (!snapshot.length) return;
    url = linkFor(snapshot);
    manual.value = url;
    manual.hidden = true;
    copy.querySelector('span').textContent = 'Скопировать ссылку';
    sendLink.hidden = !navigator.share;
    sharePanel.showModal();
    sharePanel.scrollTop = 0;
    makeCard('post');
  };
  sharePanel.onclose = () => {
    clearTimeout(copyTimer);
    resetPreview();
  };
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(url);
      const label = copy.querySelector('span');
      label.textContent = 'Ссылка скопирована';
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => { label.textContent = 'Скопировать ссылку'; }, 2600);
    } catch {
      manual.hidden = false;
      manual.focus();
      manual.select();
    }
  };
  for (const tab of formats) tab.onclick = () => makeCard(tab.dataset.format);
  async function share(data, errorText) {
    feedback.textContent = '';
    try { await navigator.share(data); }
    catch (error) {
      if (error.name !== 'AbortError') feedback.textContent = errorText;
    }
  }
  sendLink.onclick = () => share({ title:'Моя поляна', text:'Моя программа на IT Поляне. Пойдём вместе?', url },
    'Не получилось отправить. Скопируй ссылку вручную.');
  send.onclick = () => share({ files:[cardFile] }, 'Не получилось отправить. Скачай карточку в PNG.');

  render();
  readLink();
})();
