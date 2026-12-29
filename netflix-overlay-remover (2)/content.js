/* Netflix overlay handling and playback controls. */
(() => {
  function removeHouseholdDialog() {
    for (const dialog of document.querySelectorAll(
      'div.nf-modal.interstitial-full-screen, [role="dialog"], [role="alertdialog"], div[data-no-focus-lock="true"]'
    )) {
      if (dialog === document.body || dialog.querySelector('video')) continue;
      if (!/household|not part of|create an account/i.test(dialog.textContent || '')) continue;
      if (dialog.matches('[data-no-focus-lock="true"]') &&
          !dialog.querySelector('.nf-modal, [role="dialog"], [role="alertdialog"]')) continue;
      dialog.remove();
    }
  }
  let scheduled = false;
  new MutationObserver(() => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => { scheduled = false; removeHouseholdDialog(); });
  }).observe(document, { childList: true, subtree: true });
  removeHouseholdDialog();

  let host, root, activeVideo, dragging = false, menuOpen = false, hideTimer;
  let lastReply, requestId = 0;
  document.addEventListener('nxc-response', e => {
    try { lastReply = JSON.parse(e.detail); } catch (_) {}
  });
  function request(action, data = {}) {
    const id = ++requestId;
    lastReply = null;
    document.dispatchEvent(new CustomEvent('nxc-request', { detail: JSON.stringify({ id, action, ...data }) }));
    return lastReply?.id === id ? lastReply : null;
  }
  function videoElement() {
    if (!/^\/watch\//.test(location.pathname)) return null;
    const videos = [...document.querySelectorAll('video')];
    return videos.find(v => v.closest('.watch-video') && v.clientWidth > 0) ||
      videos.find(v => v.clientWidth > 0) || videos[0] || null;
  }
  function toggle(v) {
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  }
  function seek(v, seconds) {
    if (!Number.isFinite(v.duration)) return;
    const time = Math.max(0, Math.min(v.duration, seconds));
    if (!request('seek', { seconds: time })?.ok) v.currentTime = time;
  }
  function time(t) {
    if (!Number.isFinite(t)) return '0:00';
    const n = Math.max(0, Math.floor(t)), h = Math.floor(n / 3600);
    const m = Math.floor(n / 60) % 60, s = String(n % 60).padStart(2, '0');
    return h ? h + ':' + String(m).padStart(2, '0') + ':' + s : m + ':' + s;
  }
  function show() {
    if (!host) return;
    host.classList.add('shown');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (!dragging && !menuOpen && activeVideo && !activeVideo.paused) host.classList.remove('shown');
    }, 3000);
  }
  function closeMenu() {
    if (!root) return;
    root.querySelector('.menu').hidden = true;
    menuOpen = false;
  }
  function openMenu(kind) {
    const menu = root.querySelector('.menu');
    if (menuOpen && menu.dataset.kind === kind) { closeMenu(); show(); return; }
    const tracks = request('tracks');
    menu.replaceChildren();
    menu.dataset.kind = kind;
    const heading = document.createElement('strong');
    heading.textContent = kind === 'audio' ? 'Audio' : 'Subtitles';
    menu.append(heading);
    const list = tracks?.[kind === 'audio' ? 'audio' : 'subtitles'] || [];
    const selected = tracks?.[kind === 'audio' ? 'audioIndex' : 'subtitleIndex'];
    if (!list.length) {
      const note = document.createElement('p');
      note.textContent = 'Tracks unavailable. Use Netflix’s audio and subtitle menu if available.';
      menu.append(note);
    }
    list.forEach((track, index) => {
      const button = document.createElement('button');
      button.textContent = (index === selected ? '✓ ' : '') + track.name;
      button.onclick = () => {
        const result = request(kind, { index });
        if (result?.ok) closeMenu();
        else button.textContent = 'Could not change track';
      };
      menu.append(button);
    });
    menu.hidden = false;
    menuOpen = true;
    show();
  }
  function mount() {
    host = document.createElement('div');
    host.id = 'nxc-player-controls';
    host.style.cssText = 'position:fixed;inset:0;z-index:2147483647;pointer-events:none;opacity:0;transition:opacity .25s;';
    root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>
      :host(.shown), :host(:focus-within) { opacity:1 !important; }
      :host(:not(.shown):not(:focus-within)) .bar { pointer-events:none; }
      * { box-sizing:border-box; }
      .bar { position:absolute; bottom:0; left:0; right:0; padding:42px 4vw 20px; color:white;
        background:linear-gradient(transparent,rgba(0,0,0,.82) 58%,rgba(0,0,0,.95)); font:16px Arial,sans-serif; pointer-events:auto; }
      .timeline { display:block; width:100%; height:18px; margin:0 0 12px; cursor:pointer;
        appearance:none; -webkit-appearance:none; background:transparent; }
      .timeline::-webkit-slider-runnable-track { height:5px; border-radius:3px; background:linear-gradient(to right,#e50914 var(--progress,0%),#666 var(--progress,0%)); }
      .timeline::-webkit-slider-thumb { -webkit-appearance:none; width:15px; height:15px; margin-top:-5px; border-radius:50%; background:#e50914; }
      .row { display:flex; align-items:center; gap:16px; }
      button { background:transparent; color:white; border:0; cursor:pointer; font:inherit; padding:6px; }
      button:hover { color:#ddd; }
      button:focus-visible, input:focus-visible { outline:2px solid white; outline-offset:3px; }
      .spacer { flex:1; }
      .time { font-size:14px; white-space:nowrap; }
      .menu { position:absolute; right:4vw; bottom:88px; background:#181818; padding:16px; width:min(320px,90vw); max-height:50vh; overflow:auto; border-radius:4px; }
      .menu[hidden] { display:none; }
      .menu button { display:block; text-align:left; width:100%; padding:8px 0; }
      .menu p { font-size:14px; }
      svg { display:block; width:24px; height:24px; fill:currentColor; }
      @media(max-width:600px) { .row { gap:5px; } .bar { padding:28px 3vw 12px; } }
    </style>
    <div class="bar">
      <div class="menu" hidden></div>
      <input class="timeline" type="range" min="0" max="1000" value="0" aria-label="Seek playback">
      <div class="row">
        <button class="play" aria-label="Play or pause"></button>
        <button class="back" aria-label="Back 10 seconds">↶ 10</button>
        <button class="forward" aria-label="Forward 10 seconds">10 ↷</button>
        <span class="time">0:00 / 0:00</span><span class="spacer"></span>
        <button class="audio" aria-label="Audio tracks">Audio</button>
        <button class="subs" aria-label="Subtitle tracks">Subtitles</button>
        <button class="full" aria-label="Toggle fullscreen">⛶</button>
      </div>
    </div>`;
    root.querySelector('.play').onclick = () => { if (activeVideo) toggle(activeVideo); show(); };
    root.querySelector('.back').onclick = () => { if (activeVideo) seek(activeVideo, activeVideo.currentTime - 10); show(); };
    root.querySelector('.forward').onclick = () => { if (activeVideo) seek(activeVideo, activeVideo.currentTime + 10); show(); };
    root.querySelector('.audio').onclick = () => openMenu('audio');
    root.querySelector('.subs').onclick = () => openMenu('subtitle');
    root.querySelector('.full').onclick = async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch (_) {}
    };
    const range = root.querySelector('.timeline');
    range.addEventListener('pointerdown', () => { dragging = true; show(); });
    range.addEventListener('input', () => {
      dragging = true;
      if (activeVideo && Number.isFinite(activeVideo.duration)) {
        root.querySelector('.time').textContent = time(Number(range.value) / 1000 * activeVideo.duration) + ' / ' + time(activeVideo.duration);
        range.style.setProperty('--progress', Number(range.value) / 10 + '%');
      }
    });
    function commit() {
      if (dragging && activeVideo && Number.isFinite(activeVideo.duration))
        seek(activeVideo, Number(range.value) / 1000 * activeVideo.duration);
      dragging = false;
      show();
    }
    range.addEventListener('change', commit);
    range.addEventListener('pointerup', commit);
    range.addEventListener('pointercancel', () => { dragging = false; });
    root.querySelector('.bar').addEventListener('pointermove', show);
    root.querySelector('.bar').addEventListener('click', e => e.stopPropagation());
    root.querySelector('.bar').addEventListener('keydown', e => e.stopPropagation());
  }
  function update() {
    const v = videoElement();
    activeVideo = v;
    if (!v || !document.body) {
      if (host?.isConnected) host.remove();
      dragging = false; closeMenu();
      return;
    }
    if (!host) mount();
    const parent = document.fullscreenElement;
    // A fullscreen video cannot contain visible HTML controls.
    const container = parent && parent.tagName !== 'VIDEO' ? parent : document.body;
    if (host.parentNode !== container) { container.appendChild(host); show(); }
    const range = root.querySelector('.timeline');
    if (!dragging) {
      const fraction = Number.isFinite(v.duration) && v.duration > 0 ? v.currentTime / v.duration : 0;
      range.value = String(Math.round(fraction * 1000));
      range.style.setProperty('--progress', fraction * 100 + '%');
      root.querySelector('.time').textContent = time(v.currentTime) + ' / ' + time(v.duration);
    }
    const play = root.querySelector('.play');
    play.textContent = v.paused ? '▶' : 'Ⅱ';
    play.setAttribute('aria-label', v.paused ? 'Play' : 'Pause');
    if (v.paused) host.classList.add('shown');
  }
  document.addEventListener('pointermove', show, true);
  document.addEventListener('pointerdown', show, true);
  document.addEventListener('click', e => {
    if (menuOpen && !e.composedPath().includes(host)) closeMenu();
    const v = videoElement();
    if (v && e.target === v) {
      e.preventDefault(); e.stopImmediatePropagation(); toggle(v); show();
    }
  }, true);
  document.addEventListener('keydown', e => {
    const v = videoElement();
    if (!v || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.repeat) return;
    if (e.code === 'Escape' && menuOpen) { closeMenu(); show(); return; }
    if (e.code !== 'Space' || ![v, document.body, document.documentElement].includes(e.target)) return;
    e.preventDefault(); e.stopImmediatePropagation(); toggle(v); show();
  }, true);
  setInterval(update, 250);
})();
