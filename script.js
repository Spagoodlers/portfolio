// Spagoodlers portfolio
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LANG_COLORS = { Python: '#ffd43b', JavaScript: '#f3a76b', HTML: '#ffb3cf', Lua: '#a6dbff', GDScript: '#a8ecd0', 'C#': '#d2b9ff' };

  const state = { projects: [], art: [], artList: [], lightboxList: [], lightboxIndex: 0 };

  /* ---------- Data ---------- */
  // A project's art is a list of file names, or {f, t, m} when an image deserves its own caption.
  const artOf = (p) => (p.art || []).map((a) => (typeof a === 'string'
    ? { src: p.mediaPath + a, title: p.title, medium: 'From the game' }
    : { src: p.mediaPath + a.f, title: a.t || p.title, medium: a.m || 'From the game' }));

  async function load() {
    const [pj, content] = await Promise.all([
      fetch('projects.json?v=20270108').then((r) => r.json()),
      fetch('content.json?v=20270108').then((r) => r.json()),
    ]);
    const released = pj.projects || [];
    const protos = pj.prototypes || [];
    state.projects = [...released, ...protos].map((p) => ({ ...p, prototype: !!p.prototype }));
    // released games first, newest first within each group
    state.projects.sort((a, b) => (+b.dateRange - +a.dateRange) || ((b.month || 0) - (a.month || 0)));

    const gameArt = [];
    state.projects.forEach((p) => artOf(p).forEach((a) => gameArt.push({ ...a, cat: 'game' })));
    state.art = [...content.art, ...gameArt];
    state.featured = pj.featured || [];
    state.videos = content.videos;
    state.repos = content.repos;
    state.writing = content.writing || [];
  }

  /* ---------- Games ---------- */
  function renderGames(filter = 'all') {
    const list = state.projects.filter((p) =>
      filter === 'all' || (filter === 'released' ? !p.prototype : p.prototype));
    $('#game-grid').innerHTML = list.map((p) => {
      const thumb = p.banner ? p.mediaPath + p.banner : ytThumb(p.trailer);
      const img = thumb ? `<img loading="lazy" src="${esc(thumb)}" alt="" />`
        : `<span class="no-img">${esc(p.nickname || p.title)}</span>`;
      return `
        <button class="game" style="--c:${esc(softColor(p.color))}" data-id="${esc(p.id)}" aria-label="Open ${esc(p.title)}">
          <div class="game-pic">${img}</div>
          <div class="game-info">
            <h3>${esc(p.title)}</h3>
            <div class="meta">
              <span class="badge ${p.prototype ? 'proto' : 'rel'}">${p.prototype ? 'Prototype' : 'Released'}</span>
              <span class="badge">${esc(p.engine)}</span>
              <span class="badge">${esc(p.dates || p.dateRange)}</span>
              ${p.press && p.press.length ? `<span class="badge press">Press: ${esc(p.press[0].source)}</span>` : ''}
            </div>
          </div>
        </button>`;
    }).join('');
  }

  /* ---------- Start here: three picks for people in a hurry ---------- */
  // The strip shows three picks at a time. Open all three and they animate out one by one and the next three
  // take their place. It walks through every game, then starts over. Nothing is saved, so a refresh starts again.
  const WAVE = 3;
  let startWave = 0; let startBusy = false;
  const waveSeen = new Set(); // ids opened since the current three appeared
  const markOpened = (id) => { waveSeen.add(id); };
  const startPicks = () => (state.featured || []).map((f) => ({ f, p: state.projects.find((x) => x.id === f.id) })).filter((x) => x.p);
  const waveOf = (picks, w) => Array.from({ length: Math.min(WAVE, picks.length) }, (_, k) => picks[(w * WAVE + k) % picks.length]);
  const waveDone = (picks, w) => waveOf(picks, w).every((x) => waveSeen.has(x.p.id));
  function startHtml(picks, w, anim) {
    return '<h3 class="start-title">' + (w ? 'If you only open three more' : 'If you only open three') + '</h3><div class="start-row">' + waveOf(picks, w).map(({ f, p }, i) => `
      <button class="start-card${anim ? ' is-in' : ''}" style="animation-delay:${i * 150}ms" data-id="${esc(p.id)}" aria-label="Open ${esc(p.title)}">
        <span class="start-pic">${p.banner ? `<img loading="lazy" src="${esc(p.mediaPath + p.banner)}" alt="" />` : ''}</span>
        <span class="start-text"><b>${esc(p.title)}</b><span>${esc(f.why)}</span></span>
      </button>`).join('') + '</div>';
  }
  function renderStart() {
    const box = $('#start-here');
    if (!box) return;
    const picks = startPicks();
    box.hidden = !picks.length;
    startWave = 0;
    box.innerHTML = picks.length ? startHtml(picks, startWave, false) : '';
  }
  function advanceStart() {
    const box = $('#start-here');
    const picks = startPicks();
    if (!box || startBusy || picks.length <= WAVE || !waveDone(picks, startWave)) return;
    startBusy = true;
    const swap = () => { startWave++; waveSeen.clear(); box.innerHTML = startHtml(picks, startWave, !reduceMotion); startBusy = false; };
    if (reduceMotion) { swap(); return; }
    const cards = $$('.start-card', box);
    cards.forEach((c, i) => { c.style.animationDelay = (i * 150) + 'ms'; c.classList.add('is-out'); });
    setTimeout(swap, (cards.length - 1) * 150 + 420);
  }

  // https://www.youtube.com/embed/ID -> https://www.youtube.com/watch?v=ID
  function watchUrl(embed) {
    const m = /embed\/([\w-]{11})/.exec(embed || '');
    return m ? `https://www.youtube.com/watch?v=${m[1]}` : embed;
  }

  // YouTube poster frame for a project that has a trailer but no banner of its own.
  function ytThumb(embed) {
    const m = /embed\/([\w-]{11})/.exec(embed || '');
    return m ? `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg` : '';
  }

  // Mix any project color with white so the whole site stays pastel.
  function softColor(hex) {
    const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || '');
    if (!m) return '#ffb3cf';
    const mix = (v) => Math.round(parseInt(v, 16) * 0.3 + 255 * 0.7);
    return `rgb(${mix(m[1])},${mix(m[2])},${mix(m[3])})`;
  }

  // Each game gets its own link (#game=id): shareable, and the Back button closes the popup.
  let pushedHash = false;
  function openProject(id, fromHistory) {
    const p = state.projects.find((x) => x.id === id);
    if (p) markOpened(p.id);
    if (!p) return;
    if (!fromHistory && location.hash !== '#game=' + id) { history.pushState(null, '', '#game=' + id); pushedHash = true; }
    const links = [];
    if (p.itchUrl) links.push(`<a class="btn btn-hl" href="${esc(p.itchUrl)}" target="_blank" rel="noopener">Play on itch.io</a>`);
    if (p.gitUrl) links.push(`<a class="btn" href="${esc(p.gitUrl)}" target="_blank" rel="noopener">Source code</a>`);
    const artFiles = artOf(p);
    const hl = p.highlights || [];
    const roleAt = hl.findIndex((h) => /^My role:/i.test(h));
    const role0 = roleAt >= 0 ? hl[roleAt].replace(/^My role:\s*/i, '') : '';
    const role = role0.charAt(0).toUpperCase() + role0.slice(1);
    const notes = hl.filter((_, i) => i !== roleAt);

    $('#pd-body').innerHTML = `
      ${p.banner ? `<img class="pd-banner" src="${esc(p.mediaPath + p.banner)}" alt="${esc(p.title)} banner" />` : ''}
      <h2 class="pd-title" id="pd-title">${esc(p.title)}</h2>
      <div class="pd-meta">
        <span class="badge ${p.prototype ? 'proto' : 'rel'}">${esc(p.release && p.release !== 'Unreleased' ? p.release : (p.prototype ? 'Prototype' : 'Released'))}</span>
        <span class="badge">${esc(p.engine)}</span>
        <span class="badge">${esc(p.dates || p.dateRange)}</span>
      </div>
      <p class="pd-copy-row"><button class="pd-copy" id="pd-copy" type="button">Copy link to this game</button></p>
      ${role ? `<p class="pd-role"><b>My role</b> ${esc(role)}</p>` : ''}
      <p class="pd-desc">${esc(p.description)}</p>
      ${notes.length ? `<h3 class="pd-sub">Highlights</h3><ul class="notes">${notes.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
      ${p.build && p.build.length ? `<h3 class="pd-sub">How it works</h3><ul class="notes build">${p.build.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
      ${p.skills && p.skills.length ? `<ul class="tags small">${p.skills.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
      ${p.trailer ? `<h3 class="pd-sub">Trailer</h3><div class="pd-frame"><iframe data-src="${esc(p.trailer)}" title="${esc(p.title)} trailer" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div><p class="yt-fallback"><a href="${esc(watchUrl(p.trailer))}" target="_blank" rel="noopener">Not loading? Watch it on YouTube →</a></p>` : ''}
      ${p.press && p.press.length ? `<h3 class="pd-sub">In the press</h3><ul class="notes press">${p.press.map((x) => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a> <span class="src">${esc(x.source)}</span></li>`).join('')}</ul>` : ''}
      ${p.playthroughs && p.playthroughs.length ? `<h3 class="pd-sub">People who played it</h3><div class="lp-grid">${p.playthroughs.map((v) => `
        <article class="video">
          <div class="video-thumb" data-id="${esc(v.id)}" data-title="${esc(v.title)}">
            <img loading="lazy" src="https://i.ytimg.com/vi/${esc(v.id)}/hqdefault.jpg" alt="" />
            <button class="play-btn" aria-label="Play ${esc(v.title)}"><span class="play" aria-hidden="true">▶</span></button>
          </div>
          <h3><a href="https://www.youtube.com/watch?v=${esc(v.id)}" target="_blank" rel="noopener">${esc(v.title)}</a></h3>
          <p class="yt-fallback">${esc(v.channel)}</p>
        </article>`).join('')}</div>` : ''}
      ${p.embedUrl ? `<h3 class="pd-sub">Play it right here</h3><button class="btn" id="pd-play">Load the game</button><div class="pd-frame game" id="pd-game" hidden><iframe data-src="${esc(p.embedUrl)}" title="${esc(p.title)} playable" allowfullscreen></iframe></div>` : ''}
      ${artFiles.length ? `<h3 class="pd-sub">Art</h3><div class="pd-art">${artFiles.map((a, i) => `<button data-i="${i}" aria-label="View image ${i + 1}"><img loading="lazy" src="${esc(a.src)}" alt="${esc(p.title)} art ${i + 1}" /></button>`).join('')}</div>` : ''}
      ${links.length ? `<div class="links" style="margin-top:20px">${links.join('')}</div>` : ''}
    `;

    const dlg = $('#project-dialog');
    // Trailer loads right away (it's the point of opening the card); the playable build waits for a click.
    $$('#pd-body .pd-frame:not(.game) iframe').forEach((f) => { f.src = f.dataset.src; });
    const playBtn = $('#pd-play');
    if (playBtn) playBtn.addEventListener('click', () => {
      const wrap = $('#pd-game'); const f = $('iframe', wrap);
      f.src = f.dataset.src; wrap.hidden = false; playBtn.hidden = true;
    });
    $$('#pd-body .pd-art button').forEach((b) => b.addEventListener('click', () => openLightbox(artFiles, +b.dataset.i)));

    if (!dlg.open) dlg.showModal();
    $('#pd-win').scrollTop = 0;
    const copy = $('#pd-copy');
    if (copy) copy.addEventListener('click', () => {
      const url = location.origin + location.pathname + '#game=' + p.id;
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => { copy.textContent = 'Link copied'; }, () => { copy.textContent = url; });
    });
  }

  /* ---------- Art ---------- */
  /* Art grid: fixed-size pages with a pager underneath. The pager never moves, so you can click through quickly. */
  let artFilter = 'all';
  const car = { page: 0, cols: 4, rows: 2, minH: 0 };
  const artLayout = () => (innerWidth <= 560 ? { cols: 2, rows: 3 } : innerWidth <= 860 ? { cols: 3, rows: 2 } : { cols: 4, rows: 2 });
  const artCap = () => car.cols * car.rows;
  // spread the pieces evenly over the pages, so the last page is never one lonely tile
  const artPer = () => { const n = state.artList.length; return n ? Math.ceil(n / Math.ceil(n / artCap())) : artCap(); };
  const artPages = () => Math.max(1, Math.ceil(state.artList.length / artPer()));
  const GHOST = 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=';
  function drawArt() {
    const grid = $('#art-grid');
    const start = car.page * artPer();
    const items = state.artList.slice(start, start + artPer());
    grid.style.setProperty('--n', car.cols);
    grid.innerHTML = items.map((a, k) => `
      <button class="art-item" data-i="${start + k}" aria-label="View ${esc(a.title)}">
        <img loading="lazy" src="${esc(a.src)}" alt="${esc(a.title)}" />
        <span>${esc(a.title)}<small>${esc(a.medium)}</small></span>
      </button>`).join('')
      // empty tiles on the last page keep the grid the same size
      + Array.from({ length: artCap() - items.length }, () => `<div class="art-item art-ghost" aria-hidden="true"><img alt="" src="${GHOST}" /><span>&nbsp;<small>&nbsp;</small></span></div>`).join('');
    grid.style.minHeight = '';
    car.minH = Math.max(car.minH, grid.offsetHeight);
    grid.style.minHeight = car.minH + 'px';
    const n = artPages();
    $('#art-count').textContent = `Page ${car.page + 1} of ${n}`;
    $('#art-total').textContent = `${state.artList.length} pieces`;
    $('#art-pager').hidden = n < 2;
    $('#art-prev').disabled = car.page === 0;
    $('#art-next').disabled = car.page >= n - 1;
  }
  function renderArt(filter = artFilter) {
    artFilter = filter;
    state.artList = state.art.filter((a) => (filter === 'all' ? a.cat !== 'game' : a.cat === filter));
    Object.assign(car, artLayout(), { page: 0, minH: 0 });
    drawArt();
  }
  function artGo(dir) {
    const p = car.page + dir;
    if (p < 0 || p >= artPages()) return;
    car.page = p;
    drawArt();
  }
  function artResize() {
    const l = artLayout();
    if (l.cols === car.cols && l.rows === car.rows) return;
    const first = car.page * artPer();
    Object.assign(car, l, { minH: 0 });
    car.page = Math.floor(first / artPer());
    drawArt();
  }

  function openLightbox(list, index) {
    state.lightboxList = list;
    state.lightboxIndex = index;
    showLightbox();
    const dlg = $('#lightbox');
    if (!dlg.open) dlg.showModal();
  }
  function showLightbox() {
    const a = state.lightboxList[state.lightboxIndex];
    if (!a) return;
    const img = $('#lb-img');
    img.src = a.src; img.alt = a.title;
    $('#lb-cap').textContent = a.medium ? `${a.title} · ${a.medium}` : a.title;
    const multi = state.lightboxList.length > 1;
    $('.lb-prev').hidden = $('.lb-next').hidden = !multi;
  }
  function stepLightbox(d) {
    const n = state.lightboxList.length;
    state.lightboxIndex = (state.lightboxIndex + d + n) % n;
    showLightbox();
  }

  /* ---------- Videos ---------- */
  function renderVideos(filter = 'all') {
    const list = state.videos.filter((v) => filter === 'all' || v.cat === filter);
    $('#video-grid').innerHTML = list.map((v) => `
      <article class="video">
        <div class="video-thumb" data-id="${esc(v.id)}" data-title="${esc(v.title)}">
          <img loading="lazy" src="https://i.ytimg.com/vi/${esc(v.id)}/hqdefault.jpg" alt="" />
          <button class="play-btn" aria-label="Play ${esc(v.title)}"><span class="play" aria-hidden="true">▶</span></button>
        </div>
        <h3><a href="https://www.youtube.com/watch?v=${esc(v.id)}" target="_blank" rel="noopener">${esc(v.title)}</a></h3>
        ${v.note ? `<p class="note-line">${esc(v.note)}</p>` : ''}
      </article>`).join('');
  }

  function openVideo(id, title) {
    const dlg = $('#video-dialog');
    $('#vid-frame').innerHTML = `<iframe src="https://www.youtube.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0" title="${esc(title) || 'Video player'}" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    $('#vid-title').textContent = title;
    $('#vid-link').href = `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
    if (!dlg.open) dlg.showModal();
  }

  /* ---------- Code ---------- */
  function renderRepos() {
    $('#repo-grid').innerHTML = state.repos.map((r) => `
      <a class="repo" href="${esc(r.url || 'https://github.com/Spagoodlers/' + r.name)}" target="_blank" rel="noopener">
        <h3>${esc(r.name)}</h3>
        <p>${esc(r.desc)}</p>
        <div class="repo-foot">
          <span class="dot" style="--c:${LANG_COLORS[r.lang] || '#ddd'}"></span><span>${esc(r.lang)}</span>
          ${r.stars ? `<span>${r.stars} stars</span>` : ''}
        </div>
      </a>`).join('');
  }

  /* ---------- Writing ---------- */
  // The "Writing" section only shows if content.json has something in it. Each book opens a reader.
  // Chapter text lives in writing/<id>.json and is fetched the first time the reader opens.
  function renderWriting() {
    const sec = $('#writing');
    if (!state.writing.length) { sec.hidden = true; return; }
    sec.hidden = false;
    $('#writing-list').innerHTML = state.writing.map((w) => `
      <article class="book">
        <button type="button" class="book-cover" data-id="${esc(w.id)}" aria-label="Read ${esc(w.title)}"><img loading="lazy" src="${esc(w.cover)}" alt="Cover of ${esc(w.title)}" /></button>
        <div class="book-text">
          <h3>${esc(w.title)}</h3>
          <p>${esc(w.blurb)}</p>
          <p class="book-note">${w.chapters.length} chapters, about ${(Math.round(w.words / 100) * 100).toLocaleString('en-US')} words.${w.note ? ' ' + esc(w.note) : ''}</p>
          <button type="button" class="btn btn-hl" data-id="${esc(w.id)}">Start reading</button>
        </div>
      </article>`).join('');
  }

  let readerSize = 0;
  function setReaderSize(d) {
    readerSize = Math.max(-2, Math.min(4, readerSize + d));
    $('#rd-win').style.setProperty('--rd', (1.15 + readerSize * 0.1) + 'rem');
    $('#rd-smaller').disabled = readerSize <= -2;
    $('#rd-bigger').disabled = readerSize >= 4;
  }
  const books = {}; // id -> chapters, once loaded
  let reading = null; // { id, i }
  function showChapter(i) {
    const w = state.writing.find((x) => x.id === reading.id);
    const chs = books[reading.id];
    reading.i = Math.max(0, Math.min(chs.length - 1, i));
    const ch = chs[reading.i];
    const last = reading.i === chs.length - 1;
    $('#rd-chap').value = String(reading.i);
    $('#rd-body').innerHTML = `
      <p class="rd-book">${esc(w.title)} · Chapter ${reading.i + 1} of ${chs.length}</p>
      <h2 class="rd-title" id="rd-title">${esc(ch.title)}</h2>
      ${ch.blocks.map((b) => `<p${b.c ? ` class="${b.c}"` : ''}>${esc(b.t)}</p>`).join('')}
      ${last
        ? '<p class="rd-end">That is where the draft stops for now.</p><p class="rd-more">Thanks for reading.</p>'
        : `<p class="rd-end">End of chapter ${reading.i + 1}.</p><p class="rd-more"><button type="button" class="btn btn-hl" id="rd-next">Next: ${esc(chs[reading.i + 1].title)} →</button></p>`}`;
    $('#rd-body').scrollTop = 0;
  }
  async function openReader(id) {
    const w = state.writing.find((x) => x.id === id);
    if (!w) return;
    const dlg = $('#reader-dialog');
    $('#rd-chap').innerHTML = w.chapters.map((t, k) => `<option value="${k}">${k + 1}. ${esc(t)}</option>`).join('');
    reading = { id, i: 0 };
    if (!dlg.open) dlg.showModal();
    if (!books[id]) {
      $('#rd-body').innerHTML = '<p class="rd-end">Loading…</p>';
      try {
        books[id] = (await fetch(`writing/${encodeURIComponent(id)}.json?v=20270108`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })).chapters;
      } catch (err) {
        $('#rd-body').innerHTML = '<p class="rd-end">Could not load the text. Please try again later.</p>';
        return;
      }
    }
    showChapter(0);
  }

  /* ---------- Filters ---------- */
  function wireFilters(groupId, render) {
    const group = $(groupId);
    $$('.chip', group).forEach((c) => c.setAttribute('aria-pressed', c.classList.contains('is-on')));
    group.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      $$('.chip', group).forEach((c) => { c.classList.toggle('is-on', c === chip); c.setAttribute('aria-pressed', c === chip); });
      render(chip.dataset.filter);
    });
  }

  /* ---------- Hero polaroid rotation ---------- */
  function initHeroArt() {
    const picks = state.art.filter((a) => (a.cat === 'painting' || a.cat === '3d') && a.hero !== false);
    if (!picks.length) return;
    const img = $('#hero-art img'); const cap = $('#hero-art figcaption');
    let i = Math.max(0, picks.findIndex((a) => a.title === 'Foothills'));
    // click the painting to see it large, and step through the others from there
    $('#hero-art .polaroid-open').addEventListener('click', () => openLightbox(picks, i));
    if (picks.length < 2 || reduceMotion) return;
    // Load and decode the next picture before touching the visible one, so the swap never shows a blank or half-loaded frame.
    const load = (src) => new Promise((res) => { const p = new Image(); p.onload = p.onerror = () => res(); p.src = src; if (p.decode) p.decode().then(res, res); });
    let busy = false;
    setInterval(async () => {
      if (busy || document.hidden || $('#lightbox').open) return;
      busy = true;
      const n = (i + 1) % picks.length;
      await load(picks[n].src);
      img.style.opacity = 0;
      setTimeout(() => {
        i = n; img.src = picks[i].src; img.alt = picks[i].title; cap.textContent = picks[i].title;
        const show = () => { img.style.opacity = 1; busy = false; };
        img.decode ? img.decode().then(show, show) : show();
      }, 380);
    }, 5000);
  }

  /* ---------- Status counters ---------- */
  function initCounters() {
    const engines = new Set(state.projects.map((p) => p.engine));
    const vals = {
      games: state.projects.filter((p) => !p.prototype).length,
      protos: state.projects.filter((p) => p.prototype).length,
      videos: state.videos.length,
      art: state.art.filter((a) => a.cat !== 'game').length,
      engines: engines.size,
    };
    const els = $$('[data-count]');
    const run = () => els.forEach((el) => {
      const target = vals[el.dataset.count] ?? 0;
      if (reduceMotion) { el.textContent = target; return; }
      let n = 0;
      const t = setInterval(() => { el.textContent = ++n; if (n >= target) clearInterval(t); }, 70);
    });
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { run(); io.disconnect(); }
    }, { threshold: 0.4 });
    io.observe($('#status'));
  }

  /* ---------- Menu highlighting ---------- */
  function initMenu() {
    const links = $$('.tabs a');
    const map = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        links.forEach((l) => l.classList.remove('is-active'));
        const a = map.get(e.target.id);
        if (a) {
          a.classList.add('is-active');
          // Keep the active tab visible on narrow screens by moving only the tab bar sideways.
          // (Calling scrollIntoView here would cancel the page's own smooth scroll.)
          const bar = a.closest('.tabs');
          const want = a.offsetLeft - (bar.clientWidth - a.offsetWidth) / 2;
          if (bar.scrollWidth > bar.clientWidth) bar.scrollLeft = want;
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    map.set('intro', map.get('about')); // the cover and the first page both belong to "About"
    map.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
  }

  /* ---------- Back to top ---------- */
  function initToTop() {
    const btn = $('#to-top');
    const onScroll = () => { btn.hidden = window.scrollY < 900; };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Wiring ---------- */
  function wire() {
    $('#game-grid').addEventListener('click', (e) => { const c = e.target.closest('.game'); if (c) openProject(c.dataset.id); });
    $('#start-here').addEventListener('click', (e) => { const c = e.target.closest('.start-card'); if (c) openProject(c.dataset.id); });
    // a thumbnail that fails to load (offline, blocked) just leaves the dark tile
    document.addEventListener('error', (e) => { const t = e.target; if (t && t.tagName === 'IMG' && t.closest('.video-thumb')) t.style.visibility = 'hidden'; }, true);
    $('#art-grid').addEventListener('click', (e) => {
      const b = e.target.closest('.art-item'); if (b) openLightbox(state.artList, +b.dataset.i);
    });
    const playVideo = (e) => {
      const btn = e.target.closest('.play-btn');
      if (!btn) return;
      const t = btn.closest('.video-thumb');
      openVideo(t.dataset.id, t.dataset.title || '');
    };
    $('#video-grid').addEventListener('click', playVideo);
    $('#pd-body').addEventListener('click', playVideo);

    wireFilters('#game-filters', renderGames);
    wireFilters('#art-filters', (f) => renderArt(f));
    $('#art-prev').addEventListener('click', () => artGo(-1));
    $('#art-next').addEventListener('click', () => artGo(1));
    const stage = $('#art-grid'); let tx = null;
    stage.addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener('touchend', (e) => {
      if (tx === null) return;
      const dx = e.changedTouches[0].clientX - tx; tx = null;
      if (Math.abs(dx) > 50) artGo(dx < 0 ? 1 : -1);
    });
    $('.art-car').addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { artGo(1); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { artGo(-1); e.preventDefault(); }
    });
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(artResize, 150); });
    wireFilters('#video-filters', renderVideos);
    $('#writing-list').addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) openReader(b.dataset.id); });
    $('#rd-smaller').addEventListener('click', () => setReaderSize(-1));
    $('#rd-bigger').addEventListener('click', () => setReaderSize(1));
    setReaderSize(0);
    $('#rd-chap').addEventListener('change', (e) => { if (reading && books[reading.id]) showChapter(+e.target.value); });
    $('#rd-body').addEventListener('click', (e) => { if (e.target.closest('#rd-next') && reading) showChapter(reading.i + 1); });

    // Dialogs: close buttons, backdrop click, stop iframes when closed
    $$('dialog').forEach((d) => {
      d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
    });
    $('#video-dialog').addEventListener('close', () => { $('#vid-frame').innerHTML = ''; });
    $('#project-dialog').addEventListener('close', () => {
      setTimeout(advanceStart, 350);
      $('#pd-body').innerHTML = '';
      if (/^#game=/.test(location.hash)) {
        if (pushedHash) { pushedHash = false; history.back(); }
        else history.replaceState(null, '', location.pathname + location.search);
      }
    });
    addEventListener('popstate', () => {
      const m = /^#game=([\w-]+)$/.exec(location.hash);
      const dlg = $('#project-dialog');
      if (m) openProject(m[1], true);
      else if (dlg.open) { pushedHash = false; dlg.close(); }
    });
    const first = /^#game=([\w-]+)$/.exec(location.hash);
    if (first) openProject(first[1], true);
    // swipe through pictures on touch screens
    let lx = null;
    $('#lightbox').addEventListener('touchstart', (e) => { lx = e.touches[0].clientX; }, { passive: true });
    $('#lightbox').addEventListener('touchend', (e) => {
      if (lx === null) return;
      const dx = e.changedTouches[0].clientX - lx; lx = null;
      if (Math.abs(dx) > 50 && state.lightboxList.length > 1) stepLightbox(dx < 0 ? 1 : -1);
    });
    $('.lb-prev').addEventListener('click', (e) => { e.stopPropagation(); stepLightbox(-1); });
    $('.lb-next').addEventListener('click', (e) => { e.stopPropagation(); stepLightbox(1); });
    $('#lightbox').addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') stepLightbox(-1);
      if (e.key === 'ArrowRight') stepLightbox(1);
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    try {
      await load();
    } catch (err) {
      console.error('Could not load site data', err);
      $('#game-grid').innerHTML = '<p>Could not load the data. If you opened this file straight from disk, serve the folder over http instead (for example with <code>python -m http.server</code>).</p>';
      initMenu();
      return;
    }
    renderGames(); renderStart(); renderArt(); renderVideos(); renderWriting(); renderRepos();
    wire(); initHeroArt(); initCounters(); initMenu(); initToTop();
  });
})();
