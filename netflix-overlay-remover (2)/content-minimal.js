/**
 * Netflix Overlay Remover - MINIMAL VERSION
 * Removes overlay + Auto-plays video + Shows custom controls
 */

class SimpleNetflixOverlayRemover {
  constructor() {
    this.removed = new WeakSet();
    this.video = null;
    this.controlsAdded = false;
    this.init();
  }

  init() {
    console.log('[Netflix] Extension started');
    
    // Remove overlay on load
    this.removeOverlay();
    
    // Watch for overlays and video
    const observer = new MutationObserver(() => {
      this.removeOverlay();
      this.checkVideo();
    });
    
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true
    });
    
    // Check for video every 500ms
    setInterval(() => this.checkVideo(), 500);
  }

  removeOverlay() {
    const overlay = document.querySelector('div[data-no-focus-lock="true"]') ||
                   document.querySelector('div.netflix-sans-font-loaded') ||
                   document.querySelector('div.nf-modal.interstitial-full-screen');
    
    if (!overlay || this.removed.has(overlay)) return;
    
    const text = overlay.textContent || '';
    if (!/household|not part of|create an account/i.test(text)) return;
    
    console.log('[Netflix] Removing overlay');
    this.removed.add(overlay);
    overlay.remove();
    
    // Restore scrolling
    document.body.style.overflow = '';
    document.documentElement.style.overflow = '';
    
    // Check for video after removing overlay
    setTimeout(() => this.checkVideo(), 500);
  }

  checkVideo() {
    const video = document.querySelector('video');
    
    if (!video) return;
    
    // Auto-play if paused
    if (video !== this.video) {
      this.video = video;
      console.log('[Netflix] Video detected');
      
      if (video.paused) {
        video.play().then(() => {
          console.log('[Netflix] Video auto-played');
        }).catch(err => {
          console.log('[Netflix] Auto-play blocked');
        });
      }
      
      // Add custom controls after 1.5 seconds if no controls found
      setTimeout(() => {
        if (!this.hasNetflixControls() && !this.controlsAdded) {
          this.addCustomControls();
        }
      }, 1500);
    }
  }

  hasNetflixControls() {
    const selectors = [
      '.PlayerControlsNeo__layout',
      'div[class*="PlayerControls"]',
      '.watch-video--player-view',
      'div[data-uia="player-controls"]'
    ];
    
    for (const sel of selectors) {
      if (document.querySelector(sel)) {
        console.log('[Netflix] Found Netflix controls');
        return true;
      }
    }
    return false;
  }

  addCustomControls() {
    if (this.controlsAdded || !this.video) return;
    
    console.log('[Netflix] Adding custom controls');
    
    const html = `
      <div id="custom-netflix-controls" style="position:fixed;bottom:0;left:0;right:0;background:linear-gradient(to top,rgba(0,0,0,0.8),transparent);padding:20px 40px 30px;z-index:9999;opacity:0;transition:opacity 0.3s;">
        <div style="max-width:1200px;margin:0 auto;">
          <input type="range" id="seek-bar" min="0" max="100" value="0" step="0.1" style="width:100%;height:6px;background:rgba(255,255,255,0.3);border-radius:3px;margin-bottom:10px;cursor:pointer;">
          <div style="display:flex;gap:15px;align-items:center;">
            <button id="play-btn" style="background:none;border:none;color:white;cursor:pointer;font-size:32px;">▶</button>
            <span id="time-display" style="color:white;font-size:14px;">0:00 / 0:00</span>
            <button id="mute-btn" style="background:none;border:none;color:white;cursor:pointer;font-size:24px;margin-left:auto;">🔊</button>
            <button id="fullscreen-btn" style="background:none;border:none;color:white;cursor:pointer;font-size:24px;">⛶</button>
          </div>
        </div>
      </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', html);
    this.controlsAdded = true;
    
    const controls = document.getElementById('custom-netflix-controls');
    const playBtn = document.getElementById('play-btn');
    const seekBar = document.getElementById('seek-bar');
    const timeDisplay = document.getElementById('time-display');
    const muteBtn = document.getElementById('mute-btn');
    const fullscreenBtn = document.getElementById('fullscreen-btn');
    
    // Play/Pause
    playBtn.onclick = () => {
      if (this.video.paused) {
        this.video.play();
        playBtn.textContent = '⏸';
      } else {
        this.video.pause();
        playBtn.textContent = '▶';
      }
    };
    
    // Update progress
    this.video.ontimeupdate = () => {
      if (this.video.duration) {
        seekBar.value = (this.video.currentTime / this.video.duration) * 100;
        timeDisplay.textContent = this.formatTime(this.video.currentTime) + ' / ' + this.formatTime(this.video.duration);
      }
    };
    
    // Seek
    seekBar.oninput = () => {
      if (this.video.duration) {
        this.video.currentTime = (seekBar.value / 100) * this.video.duration;
      }
    };
    
    // Mute
    muteBtn.onclick = () => {
      this.video.muted = !this.video.muted;
      muteBtn.textContent = this.video.muted ? '🔇' : '🔊';
    };
    
    // Fullscreen
    fullscreenBtn.onclick = () => {
      if (!document.fullscreenElement) {
        (this.video.parentElement || this.video).requestFullscreen();
      } else {
        document.exitFullscreen();
      }
    };
    
    // Show/hide controls on mouse move
    let hideTimeout;
    const showControls = () => {
      controls.style.opacity = '1';
      clearTimeout(hideTimeout);
      hideTimeout = setTimeout(() => {
        if (!this.video.paused) controls.style.opacity = '0';
      }, 3000);
    };
    
    document.addEventListener('mousemove', showControls);
    this.video.onplay = () => setTimeout(() => { if (!this.video.paused) controls.style.opacity = '0'; }, 3000);
    this.video.onpause = () => controls.style.opacity = '1';
    
    showControls();
    
    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT') return;
      
      if (e.key === ' ' || e.key === 'k') {
        e.preventDefault();
        playBtn.click();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.video.currentTime -= 10;
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.video.currentTime += 10;
      } else if (e.key === 'm') {
        e.preventDefault();
        muteBtn.click();
      } else if (e.key === 'f') {
        e.preventDefault();
        fullscreenBtn.click();
      }
    });
  }

  formatTime(sec) {
    if (!sec || isNaN(sec)) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
}

// Start
new SimpleNetflixOverlayRemover();
