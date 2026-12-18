(() => {
  const one = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const note = one('.note');
  const heading = one('.note strong');
  const color = document.createElement('button');
  color.type = 'button';
  color.textContent = one('.note .top span').textContent;
  color.title = '切换便签颜色';
  color.setAttribute('aria-label', '切换便签颜色');
  one('.note .top span').replaceWith(color);
  const tones = ['mint', 'blue', 'pink', ''];
  let tone = 0;
  color.addEventListener('click', () => {
    const next = tones[tone++ % tones.length];
    if (next) note.dataset.tone = next;
    else delete note.dataset.tone;
  });

  // Drag only the heading so the task labels still work on touch screens.
  heading.tabIndex = 0;
  heading.title = '拖动标题移动便签，双击复位';
  heading.setAttribute('aria-label', '周末去野餐，可用方向键移动，按 Escape 复位');
  const desk = one('.desk');
  let drag, x = 0, y = 0;
  const clamp = (n,max) => Math.max(0,Math.min(n,max));
  function place(left,top) {
    x = clamp(left,desk.clientWidth - note.offsetWidth) - note.offsetLeft;
    y = clamp(top,desk.clientHeight - note.offsetHeight) - note.offsetTop;
    note.style.transform = 'translate(' + x + 'px,' + y + 'px) rotate(-6deg)';
  }
  function reset() {
    drag = null;
    x = y = 0;
    note.style.removeProperty('transform');
  }
  heading.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    heading.setPointerCapture(event.pointerId);
    drag = {id:event.pointerId, dx:note.offsetLeft + x - event.clientX, dy:note.offsetTop + y - event.clientY};
  });
  heading.addEventListener('pointermove', event => {
    if (drag && drag.id === event.pointerId) place(event.clientX + drag.dx,event.clientY + drag.dy);
  });
  heading.addEventListener('lostpointercapture', () => { drag = null; });
  heading.addEventListener('dblclick', reset);
  heading.addEventListener('keydown', event => {
    if (event.key === 'Escape') reset();
    const step = {ArrowRight:[16,0],ArrowLeft:[-16,0],ArrowDown:[0,16],ArrowUp:[0,-16]}[event.key];
    if (!step) return;
    event.preventDefault();
    place(note.offsetLeft + x + step[0],note.offsetTop + y + step[1]);
  });
  new ResizeObserver(reset).observe(desk);

  // Both views use the same demo tasks. No storage or network requests.
  const tasks = all('.note input');
  function progress() {
    const count = tasks.filter(t => t.checked).length;
    one('.sheet-end output').value = count === tasks.length ? '全部备齐，出发！' : '已备好 ' + count + ' / ' + tasks.length;
  }
  one('.packing').replaceChildren();
  tasks.forEach(task => {
    const row = task.closest('label').cloneNode(true);
    const other = row.querySelector('input');
    one('.packing').append(row);
    other.checked = task.checked;
    task.onchange = () => { other.checked = task.checked; progress(); };
    other.onchange = () => { task.checked = other.checked; progress(); };
  });
  one('#picnic .sheet-end').hidden = false;
  progress();

  // The study example reuses the homepage lake drawing.
  const scene = one('.photo svg').cloneNode(true);
  scene.querySelector('#sky').id = 'class-sky';
  scene.querySelector('[fill="url(#sky)"]').setAttribute('fill','url(#class-sky)');
  one('.diagram').append(scene);
  one('.align').hidden = false;
  const layout = all('[data-pos]');
  layout.forEach(b => b.onclick = () => {
    layout.forEach(item => item.setAttribute('aria-pressed',item === b));
    one('.lesson').dataset.layout = b.dataset.pos;
  });
  function replay() {
    const flow = one('.flow');
    flow.classList.remove('play');
    void flow.offsetWidth;
    flow.classList.add('play');
  }
  one('.again').hidden = matchMedia('(prefers-reduced-motion: reduce)').matches;
  one('.again').onclick = replay;
  const cases = all('.choices button');
  function choose(selected) {
    const id = selected.getAttribute('aria-controls');
    cases.forEach(b => b.setAttribute('aria-pressed',b === selected));
    all('.captions p').forEach(p => { p.hidden = p.dataset.for !== id; });
    all('.sheet').forEach(sheet => { sheet.hidden = sheet.id !== id; });
    if (id === 'game') replay();
  }
  cases.forEach(b => b.onclick = () => choose(b));
  choose(cases[0]);
  one('.choices').hidden = false;
})();


(() => {
  const gallery = document.querySelector('#gallery');
  if (!gallery) return;
  const find = selector => gallery.querySelector(selector);
  const frames = [...gallery.querySelectorAll('.gallery-open .capture')];
  const captions = [...gallery.querySelectorAll('.gallery-copy > div')];
  const stage = find('.gallery-open');
  const strip = find('.gallery-strip');
  const viewer = find('dialog');
  let current = 0;
  const thumbs = frames.map((frame, index) => {
    const button = document.createElement('button');
    const miniature = frame.cloneNode(true);
    miniature.hidden = false;
    miniature.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.className = 'thumb-label';
    label.textContent = captions[index].dataset.label;
    button.type = 'button';
    button.setAttribute('aria-label', '查看' + label.textContent);
    button.append(miniature, label);
    button.onclick = () => select(index);
    strip.append(button);
    return button;
  });
  function enlarge() {
    find('.viewer-bar strong').textContent = captions[current].dataset.label;
    const image = find('.viewer-image');
    image.replaceChildren(frames[current].cloneNode(true));
    image.scrollLeft = 0;
  }
  function renderSlide(index) {
    current = (index + frames.length) % frames.length;
    frames.forEach((frame, i) => {
      frame.hidden = captions[i].hidden = i !== current;
      if (i === current) thumbs[i].setAttribute('aria-current', 'true');
      else thumbs[i].removeAttribute('aria-current');
    });
    const digits = n => String(n).padStart(2, '0');
    find('.gallery-name').textContent = captions[current].dataset.label;
    find('.gallery-count').textContent = digits(current + 1) + ' / ' + digits(frames.length);
    if (viewer.open) enlarge();
  }
  function stopAutoplay() {
    clearInterval(timer);
    find('.gallery-copy').setAttribute('aria-live', 'polite');
  }
  function select(index) {
    stopAutoplay();
    renderSlide(index);
  }
  gallery.querySelectorAll('[data-step]').forEach(button => {
    button.onclick = () => select(current + Number(button.dataset.step));
  });
  gallery.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    select(current + (event.key === 'ArrowLeft' ? -1 : 1));
    if (strip.contains(event.target)) thumbs[current].focus({preventScroll:true});
  });
  let swipe;
  stage.addEventListener('touchstart', event => {
    swipe = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive:true});
  stage.addEventListener('touchend', event => {
    if (!swipe) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - swipe.clientX;
    if (Math.abs(dx) > Math.max(42, Math.abs(end.clientY - swipe.clientY))) {
      if (event.cancelable) event.preventDefault();
      select(current + (dx < 0 ? 1 : -1));
    }
    else if (Math.hypot(dx, end.clientY - swipe.clientY) < 10) {
      if (event.cancelable) event.preventDefault();
      openViewer();
    }
    swipe = null;
  }, {passive:false});
  stage.onclick = openViewer;
  function openViewer() {
    if (viewer.open) return;
    stopAutoplay();
    enlarge();
    viewer.showModal();
  }
  find('.viewer-bar button').onclick = () => viewer.close();
  viewer.addEventListener('click', event => { if (event.target === viewer) viewer.close(); });
  stage.disabled = strip.hidden = find('.gallery-controls').hidden = false;
  renderSlide(0);
  const timer = setInterval(() => {
    if (!document.hidden) renderSlide(current + 1);
  }, 7000);
})();
