/**
 * Netflix Overlay Remover - ULTRA SIMPLE
 * 1. Remove overlay
 * 2. Auto-play video
 * 3. Show custom controls ALWAYS
 */

console.log('[Netflix] Starting...');

// Remove overlay continuously
setInterval(() => {
  const overlay = document.querySelector('div[data-no-focus-lock="true"]') ||
                 document.querySelector('div.netflix-sans-font-loaded') ||
                 document.querySelector('div.nf-modal.interstitial-full-screen');
  
  if (overlay) {
    const text = overlay.textContent || '';
    if (/household|not part of|create an account/i.test(text)) {
      console.log('[Netflix] Removing overlay');
      overlay.remove();
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    }
  }
}, 100);

// Check for video and add controls
let hasAutoPlayed = false;

setInterval(() => {
  const video = document.querySelector('video');
  
  if (!video) return;
  
  // AUTO-PLAY VIDEO - only once, so it doesn't fight manual pause
  if (!hasAutoPlayed && video.paused && video.readyState >= 2) {
    console.log('[Netflix] Auto-playing video');
    video.play().catch(() => {});
    hasAutoPlayed = true;
  }
  
  // ADD CONTROLS if not already added
  if (!document.getElementById('my-controls')) {
    console.log('[Netflix] Adding controls');
    addControls(video);
  }
}, 500);

function addControls(video) {
  // Remove old controls if any
  const old = document.getElementById('my-controls');
  if (old) old.remove();
  
  // Create controls HTML
  const controls = document.createElement('div');
  controls.id = 'my-controls';
  controls.innerHTML = `
    <div style="position: fixed; bottom: 0; left: 0; right: 0; background: linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.6) 70%, transparent 100%); padding: 30px 50px; z-index: 99999; transition: opacity 0.3s;">
      <div style="max-width: 1400px; margin: 0 auto;">
        
        <!-- Progress Bar -->
        <input type="range" id="progress" min="0" max="1000" value="0" 
          style="width: 100%; height: 8px; margin-bottom: 15px; cursor: pointer; 
          -webkit-appearance: none; background: rgba(255,255,255,0.3); border-radius: 4px; outline: none;">
        
        <div style="display: flex; align-items: center; gap: 20px;">
          
          <!-- Play/Pause Button -->
          <button id="play-pause" style="background: none; border: none; color: white; cursor: pointer; font-size: 40px; padding: 0; line-height: 1;">
            ▶
          </button>
          
          <!-- Time Display -->
          <div id="time" style="color: white; font-size: 16px; font-weight: 500; min-width: 120px;">
            0:00 / 0:00
          </div>
          
          <!-- Spacer -->
          <div style="flex: 1;"></div>
          
          <!-- Volume Button -->
          <button id="volume" style="background: none; border: none; color: white; cursor: pointer; font-size: 28px; padding: 0;">
            🔊
          </button>
          
          <!-- Fullscreen Button -->
          <button id="fullscreen" style="background: none; border: none; color: white; cursor: pointer; font-size: 28px; padding: 0;">
            ⛶
          </button>
          
        </div>
      </div>
    </div>
  `;
  
  document.body.appendChild(controls);
  
  // Get elements
  const progressBar = document.getElementById('progress');
  const playPauseBtn = document.getElementById('play-pause');
  const timeDisplay = document.getElementById('time');
  const volumeBtn = document.getElementById('volume');
  const fullscreenBtn = document.getElementById('fullscreen');
  
  // Style progress bar thumb
  const style = document.createElement('style');
  style.textContent = `
    #progress::-webkit-slider-thumb {
      -webkit-appearance: none;
      width: 18px;
      height: 18px;
      background: #e50914;
      border-radius: 50%;
      cursor: pointer;
      box-shadow: 0 2px 10px rgba(0,0,0,0.5);
    }
    #progress::-moz-range-thumb {
      width: 18px;
      height: 18px;
      background: #e50914;
      border: none;
      border-radius: 50%;
      cursor: pointer;
    }
    #my-controls button:hover {
      opacity: 0.7;
    }
  `;
  document.head.appendChild(style);
  
  // Track seeking state to avoid conflicts
  let isSeeking = false;
  
  // Robust progress/time updater - runs on an interval so it keeps working
  // even if Netflix swaps/reloads the video element internally
  setInterval(() => {
    if (isSeeking) return;
    if (video.duration && isFinite(video.duration)) {
      progressBar.value = (video.currentTime / video.duration) * 1000;
      timeDisplay.textContent = formatTime(video.currentTime) + ' / ' + formatTime(video.duration);
    }
  }, 250);
  
  // Play/Pause
  playPauseBtn.addEventListener('click', () => {
    if (video.paused) {
      video.play();
      playPauseBtn.textContent = '⏸';
    } else {
      video.pause();
      playPauseBtn.textContent = '▶';
    }
  });
  
  video.addEventListener('play', () => playPauseBtn.textContent = '⏸');
  video.addEventListener('pause', () => playPauseBtn.textContent = '▶');
  
  // CLICK ANYWHERE ON THE SCREEN (except the controls bar) TO PLAY/PAUSE
  document.addEventListener('click', (e) => {
    // Ignore clicks on the controls bar itself (buttons, slider, etc.)
    if (controls.contains(e.target)) return;
    
    if (video.paused) {
      video.play();
    } else {
      video.pause();
    }
  });
  
  // Seek - handle both live drag preview and final seek
  progressBar.addEventListener('mousedown', () => {
    isSeeking = true;
  });
  
  progressBar.addEventListener('touchstart', () => {
    isSeeking = true;
  });
  
  progressBar.addEventListener('input', () => {
    // Live preview while dragging
    if (video.duration) {
      const previewTime = (progressBar.value / 1000) * video.duration;
      timeDisplay.textContent = formatTime(previewTime) + ' / ' + formatTime(video.duration);
    }
  });
  
  progressBar.addEventListener('change', () => {
    // Actually seek when user releases
    if (video.duration && isFinite(video.duration)) {
      const targetTime = (progressBar.value / 1000) * video.duration;
      seekSafely(video, targetTime);
    }
    isSeeking = false;
  });
  
  progressBar.addEventListener('mouseup', () => {
    isSeeking = false;
  });
  
  progressBar.addEventListener('touchend', () => {
    isSeeking = false;
  });
  
  // Volume
  volumeBtn.addEventListener('click', () => {
    video.muted = !video.muted;
    volumeBtn.textContent = video.muted ? '🔇' : '🔊';
  });
  
  // Fullscreen
  fullscreenBtn.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      (video.closest('.watch-video') || video.parentElement || document.body).requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  });
  
  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    
    switch(e.key) {
      case ' ':
      case 'k':
        e.preventDefault();
        playPauseBtn.click();
        break;
      case 'ArrowLeft':
        e.preventDefault();
        seekSafely(video, Math.max(0, video.currentTime - 10));
        break;
      case 'ArrowRight':
        e.preventDefault();
        seekSafely(video, Math.min(video.duration, video.currentTime + 10));
        break;
      case 'm':
        e.preventDefault();
        volumeBtn.click();
        break;
      case 'f':
        e.preventDefault();
        fullscreenBtn.click();
        break;
    }
  });
  
  // Auto-hide controls
  let hideTimer;
  controls.style.opacity = '1';
  
  document.addEventListener('mousemove', () => {
    controls.style.opacity = '1';
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (!video.paused) {
        controls.style.opacity = '0';
      }
    }, 3000);
  });
  
  video.addEventListener('play', () => {
    hideTimer = setTimeout(() => {
      controls.style.opacity = '0';
    }, 3000);
  });
  
  video.addEventListener('pause', () => {
    controls.style.opacity = '1';
    clearTimeout(hideTimer);
  });
  
  console.log('[Netflix] Controls added successfully');
}

function isTimeBuffered(video, time) {
  const buffered = video.buffered;
  for (let i = 0; i < buffered.length; i++) {
    if (time >= buffered.start(i) && time <= buffered.end(i)) {
      return true;
    }
  }
  return false;
}

function seekSafely(video, targetTime) {
  // Netflix streams video via DRM + adaptive bitrate with a limited buffer.
  // Jumping to a timestamp that hasn't been downloaded/decrypted yet
  // breaks the DRM session (Error M7375 "Pardon the interruption").
  // So we only allow seeking within the already-buffered range.
  if (isTimeBuffered(video, targetTime)) {
    video.currentTime = targetTime;
  } else {
    console.warn('[Netflix] Seek target not buffered yet, skipping to avoid playback error. ' +
      'Netflix only lets you jump within the already-loaded portion of the video.');
    // Snap back the slider to the actual current position instead
    if (video.duration && isFinite(video.duration)) {
      const progressBar = document.getElementById('progress');
      if (progressBar) {
        progressBar.value = (video.currentTime / video.duration) * 1000;
      }
    }
  }
}

function formatTime(seconds) {
  if (!seconds || isNaN(seconds)) return '0:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  
  if (h > 0) {
    return h + ':' + pad(m) + ':' + pad(s);
  }
  return m + ':' + pad(s);
}

function pad(num) {
  return num < 10 ? '0' + num : num;
}

console.log('[Netflix] Script loaded');
