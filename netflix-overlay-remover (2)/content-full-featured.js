/**
 * Netflix Overlay Remover - Content Script
 * Handles blocking overlays and provides fallback video controls
 */

class NetflixOverlayHandler {
  constructor() {
    this.processedOverlays = new WeakSet();
    this.customControlsInjected = false;
    this.videoElement = null;
    this.observer = null;
    this.videoCheckInterval = null;
    this.controlRestoreAttempts = 0;
    this.maxControlRestoreAttempts = 3; // Reduced from 5 to 3 attempts
    
    // State flags
    this.isProcessing = false;
    this.lastOverlayRemoval = 0;
    this.removalCooldown = 500; // ms between removals
    
    this.init();
  }

  init() {
    console.log('[Netflix Extension] Initializing...');
    
    // Start observing immediately
    this.startObserving();
    
    // Check for existing overlays on load
    this.checkForOverlays();
    
    // Monitor for video elements
    this.monitorVideoElement();
    
    // Handle SPA navigation
    this.handleSPANavigation();
  }

  /**
   * Comprehensive overlay selectors - ordered by specificity
   */
  getOverlaySelectors() {
    return [
      // Target the exact structure
      'div[data-no-focus-lock="true"]',
      'div.netflix-sans-font-loaded',
      'div.nf-modal.interstitial-full-screen'
    ];
  }

  /**
   * Safely identify if an element is a blocking overlay vs legitimate dialog
   */
  isBlockingOverlay(element) {
    if (!element) return false;
    
    // Skip if already processed
    if (this.processedOverlays.has(element)) return false;
    
    // Only target the specific structure
    const isNoFocusLock = element.hasAttribute('data-no-focus-lock');
    const isNetflixFont = element.classList.contains('netflix-sans-font-loaded');
    const isInterstitial = element.classList.contains('nf-modal') && element.classList.contains('interstitial-full-screen');
    
    // Must match one of these specific classes/attributes
    if (!isNoFocusLock && !isNetflixFont && !isInterstitial) {
      return false;
    }
    
    // Verify it contains household blocking text
    const text = element.textContent || '';
    const hasBlockingText = /household|not part of|create an account|watch temporarily/i.test(text);
    
    return hasBlockingText;
  }

  /**
   * Check for and remove overlays
   */
  checkForOverlays() {
    if (this.isProcessing) return;
    
    // Cooldown check
    const now = Date.now();
    if (now - this.lastOverlayRemoval < this.removalCooldown) return;
    
    const selectors = this.getOverlaySelectors();
    
    for (const selector of selectors) {
      const elements = document.querySelectorAll(selector);
      
      elements.forEach(element => {
        if (this.isBlockingOverlay(element)) {
          this.removeOverlay(element);
        }
      });
    }
  }

  /**
   * Remove overlay and restore page state
   */
  removeOverlay(overlay) {
    if (!overlay || this.processedOverlays.has(overlay)) return;
    
    this.isProcessing = true;
    this.processedOverlays.add(overlay);
    
    console.log('[Netflix Extension] Removing blocking overlay');
    
    try {
      // Store scroll position
      const scrollY = window.scrollY;
      
      // Remove the overlay
      overlay.remove();
      
      // Also remove modal backgrounds that might remain
      const backgrounds = document.querySelectorAll(
        'div.nf-modal-background, div[data-uia="nf-modal-background"]'
      );
      backgrounds.forEach(bg => {
        if (!this.processedOverlays.has(bg)) {
          this.processedOverlays.add(bg);
          bg.remove();
        }
      });
      
      // Restore body state
      this.restoreBodyState();
      
      // Restore scroll
      window.scrollTo(0, scrollY);
      
      // Mark removal time
      this.lastOverlayRemoval = Date.now();
      
      console.log('[Netflix Extension] Overlay removed successfully');
      
      // If on watch page, monitor for video and controls
      if (this.isWatchPage()) {
        this.monitorNetflixControls();
      }
      
    } catch (error) {
      console.error('[Netflix Extension] Error removing overlay:', error);
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Restore body scroll and interaction state
   */
  restoreBodyState() {
    document.body.style.overflow = '';
    document.documentElement.style.overflow = '';
    
    // Remove any inline styles that might block interaction
    document.body.style.position = '';
    document.body.style.height = '';
    document.body.style.width = '';
    
    // Remove modal-open classes if present
    document.body.classList.remove('modal-open', 'nf-modal-open');
  }

  /**
   * Check if currently on a watch/playback page
   */
  isWatchPage() {
    return window.location.pathname.includes('/watch');
  }

  /**
   * Start MutationObserver to watch for overlays
   */
  startObserving() {
    if (this.observer) return;
    
    this.observer = new MutationObserver((mutations) => {
      // Debounce rapid mutations
      clearTimeout(this.observerTimeout);
      this.observerTimeout = setTimeout(() => {
        this.checkForOverlays();
      }, 100);
    });
    
    this.observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: false // Don't watch attributes to reduce noise
    });
    
    console.log('[Netflix Extension] MutationObserver started');
  }

  /**
   * Monitor for video element and Netflix controls
   */
  monitorVideoElement() {
    this.videoCheckInterval = setInterval(() => {
      if (!this.isWatchPage()) {
        this.cleanup();
        return;
      }
      
      const video = document.querySelector('video');
      
      if (video && video !== this.videoElement) {
        this.videoElement = video;
        console.log('[Netflix Extension] Video element detected');
        
        // Auto-play the video
        if (video.paused) {
          video.play().then(() => {
            console.log('[Netflix Extension] Video auto-played');
          }).catch(err => {
            console.log('[Netflix Extension] Auto-play blocked:', err);
          });
        }
        
        // Check if controls are present immediately and retry
        this.monitorNetflixControls();
      }
    }, 500);
  }

  /**
   * Monitor and restore Netflix controls, or inject custom controls
   */
  monitorNetflixControls() {
    if (!this.videoElement) return;
    
    this.controlRestoreAttempts++;
    
    // Look for Netflix's native controls
    const netflixControls = this.findNetflixControls();
    
    if (netflixControls) {
      console.log('[Netflix Extension] Netflix controls found, ensuring visibility');
      this.ensureControlsVisible(netflixControls);
      this.controlRestoreAttempts = 0;
      return;
    }
    
    // If controls not found and we've tried enough times, inject custom
    if (this.controlRestoreAttempts >= this.maxControlRestoreAttempts) {
      console.log('[Netflix Extension] Netflix controls not found after', this.controlRestoreAttempts, 'attempts, injecting custom controls');
      this.injectCustomControls();
      this.controlRestoreAttempts = 0;
    } else {
      // Try again faster
      console.log('[Netflix Extension] Retry', this.controlRestoreAttempts, '/', this.maxControlRestoreAttempts, 'looking for controls...');
      setTimeout(() => this.monitorNetflixControls(), 500);
    }
  }

  /**
   * Find Netflix's native video controls
   */
  findNetflixControls() {
    const controlSelectors = [
      '.watch-video--player-view',
      '.PlayerControlsNeo__layout',
      '.PlayerControls--control-element',
      'div[class*="PlayerControls"]',
      'div[class*="player-controls"]',
      'div.controls-container',
      '.bottom-controls',
      // Additional selectors for better detection
      '.PlayerControls',
      '.ltr-11vo9g5',
      'div[class*="bottom-controls"]',
      'div[class*="playback-controls"]',
      '.watch-video--bottom-controls-container',
      'div[data-uia="controls-standard"]',
      'div[data-uia="player-controls"]'
    ];
    
    for (const selector of controlSelectors) {
      const controls = document.querySelector(selector);
      if (controls) {
        console.log('[Netflix Extension] Found controls with selector:', selector);
        return controls;
      }
    }
    
    console.log('[Netflix Extension] No Netflix controls found');
    return null;
  }

  /**
   * Ensure Netflix controls are visible
   */
  ensureControlsVisible(controls) {
    controls.style.display = '';
    controls.style.visibility = '';
    controls.style.opacity = '';
    controls.style.pointerEvents = '';
    controls.style.zIndex = '1000';
    
    // Ensure parent containers are visible
    let parent = controls.parentElement;
    while (parent && parent !== document.body) {
      parent.style.display = '';
      parent.style.visibility = '';
      parent.style.opacity = '';
      parent = parent.parentElement;
    }
  }

  /**
   * Inject custom video controls as fallback
   */
  injectCustomControls() {
    if (this.customControlsInjected || !this.videoElement) return;
    
    // Remove any existing custom controls first
    const existing = document.getElementById('netflix-extension-controls');
    if (existing) existing.remove();
    
    const controlsHTML = `
      <div id="netflix-extension-controls" class="netflix-custom-controls">
        <div class="controls-wrapper">
          <div class="progress-container">
            <input 
              type="range" 
              class="progress-bar" 
              min="0" 
              max="100" 
              value="0" 
              step="0.1"
            />
            <div class="progress-time">
              <span class="current-time">0:00</span>
              <span class="duration-time">0:00</span>
            </div>
          </div>
          <div class="button-controls">
            <button class="control-btn play-pause-btn" title="Play/Pause">
              <svg class="play-icon" viewBox="0 0 24 24" width="32" height="32">
                <path fill="currentColor" d="M8 5v14l11-7z"/>
              </svg>
              <svg class="pause-icon" viewBox="0 0 24 24" width="32" height="32" style="display:none;">
                <path fill="currentColor" d="M6 4h4v16H6V4zm8 0h4v16h-4V4z"/>
              </svg>
            </button>
            <button class="control-btn volume-btn" title="Mute/Unmute">
              <svg class="volume-icon" viewBox="0 0 24 24" width="24" height="24">
                <path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/>
              </svg>
            </button>
            <button class="control-btn fullscreen-btn" title="Fullscreen">
              <svg viewBox="0 0 24 24" width="24" height="24">
                <path fill="currentColor" d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/>
              </svg>
            </button>
          </div>
        </div>
      </div>
    `;
    
    // Insert controls
    const container = document.querySelector('.watch-video') || 
                      document.querySelector('#appMountPoint') || 
                      document.body;
    
    const controlsDiv = document.createElement('div');
    controlsDiv.innerHTML = controlsHTML;
    container.appendChild(controlsDiv.firstElementChild);
    
    this.customControlsInjected = true;
    this.attachControlListeners();
    
    console.log('[Netflix Extension] Custom controls injected');
  }

  /**
   * Attach event listeners to custom controls
   */
  attachControlListeners() {
    const controls = document.getElementById('netflix-extension-controls');
    if (!controls || !this.videoElement) return;
    
    const video = this.videoElement;
    const progressBar = controls.querySelector('.progress-bar');
    const playPauseBtn = controls.querySelector('.play-pause-btn');
    const playIcon = controls.querySelector('.play-icon');
    const pauseIcon = controls.querySelector('.pause-icon');
    const volumeBtn = controls.querySelector('.volume-btn');
    const fullscreenBtn = controls.querySelector('.fullscreen-btn');
    const currentTimeSpan = controls.querySelector('.current-time');
    const durationTimeSpan = controls.querySelector('.duration-time');
    
    // Play/Pause
    playPauseBtn.addEventListener('click', () => {
      if (video.paused) {
        video.play();
      } else {
        video.pause();
      }
    });
    
    // Update play/pause icon
    const updatePlayPauseIcon = () => {
      if (video.paused) {
        playIcon.style.display = 'block';
        pauseIcon.style.display = 'none';
      } else {
        playIcon.style.display = 'none';
        pauseIcon.style.display = 'block';
      }
    };
    
    video.addEventListener('play', updatePlayPauseIcon);
    video.addEventListener('pause', updatePlayPauseIcon);
    
    // Progress bar
    video.addEventListener('timeupdate', () => {
      if (video.duration) {
        const progress = (video.currentTime / video.duration) * 100;
        progressBar.value = progress;
        
        currentTimeSpan.textContent = this.formatTime(video.currentTime);
        durationTimeSpan.textContent = this.formatTime(video.duration);
      }
    });
    
    // Seek
    let isSeeking = false;
    
    progressBar.addEventListener('mousedown', () => {
      isSeeking = true;
    });
    
    progressBar.addEventListener('input', () => {
      if (isSeeking && video.duration) {
        const seekTime = (progressBar.value / 100) * video.duration;
        currentTimeSpan.textContent = this.formatTime(seekTime);
      }
    });
    
    progressBar.addEventListener('change', () => {
      if (video.duration) {
        const seekTime = (progressBar.value / 100) * video.duration;
        video.currentTime = seekTime;
      }
      isSeeking = false;
    });
    
    // Volume
    volumeBtn.addEventListener('click', () => {
      video.muted = !video.muted;
    });
    
    // Fullscreen
    fullscreenBtn.addEventListener('click', () => {
      const playerContainer = document.querySelector('.watch-video') || 
                              video.parentElement;
      
      if (!document.fullscreenElement) {
        playerContainer.requestFullscreen().catch(err => {
          console.error('[Netflix Extension] Fullscreen error:', err);
        });
      } else {
        document.exitFullscreen();
      }
    });
    
    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (!this.videoElement) return;
      
      // Only handle if no input is focused
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      
      switch(e.key) {
        case ' ':
        case 'k':
          e.preventDefault();
          video.paused ? video.play() : video.pause();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          video.currentTime = Math.max(0, video.currentTime - 10);
          break;
        case 'ArrowRight':
          e.preventDefault();
          video.currentTime = Math.min(video.duration, video.currentTime + 10);
          break;
        case 'm':
          e.preventDefault();
          video.muted = !video.muted;
          break;
        case 'f':
          e.preventDefault();
          fullscreenBtn.click();
          break;
      }
    });
    
    // Auto-hide controls on mouse idle
    let hideTimeout;
    const controlsContainer = controls;
    
    const showControls = () => {
      controlsContainer.classList.add('visible');
      clearTimeout(hideTimeout);
      hideTimeout = setTimeout(() => {
        if (!video.paused) {
          controlsContainer.classList.remove('visible');
        }
      }, 3000);
    };
    
    document.addEventListener('mousemove', showControls);
    video.addEventListener('play', () => {
      hideTimeout = setTimeout(() => {
        controlsContainer.classList.remove('visible');
      }, 3000);
    });
    video.addEventListener('pause', () => {
      controlsContainer.classList.add('visible');
    });
    
    // Show initially
    showControls();
  }

  /**
   * Format seconds to MM:SS or HH:MM:SS
   */
  formatTime(seconds) {
    if (!seconds || isNaN(seconds)) return '0:00';
    
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  /**
   * Handle SPA navigation
   */
  handleSPANavigation() {
    let lastUrl = location.href;
    
    new MutationObserver(() => {
      const currentUrl = location.href;
      if (currentUrl !== lastUrl) {
        lastUrl = currentUrl;
        console.log('[Netflix Extension] Navigation detected:', currentUrl);
        
        // Reset state
        this.customControlsInjected = false;
        this.controlRestoreAttempts = 0;
        
        // Remove custom controls if present
        const customControls = document.getElementById('netflix-extension-controls');
        if (customControls) customControls.remove();
        
        // Check for overlays on new page
        setTimeout(() => this.checkForOverlays(), 500);
        
        // Monitor video if on watch page
        if (this.isWatchPage()) {
          this.monitorVideoElement();
        }
      }
    }).observe(document, { subtree: true, childList: true });
  }

  /**
   * Cleanup on navigation away from watch page
   */
  cleanup() {
    if (this.videoCheckInterval) {
      clearInterval(this.videoCheckInterval);
      this.videoCheckInterval = null;
    }
    
    const customControls = document.getElementById('netflix-extension-controls');
    if (customControls) {
      customControls.remove();
      this.customControlsInjected = false;
    }
    
    this.videoElement = null;
    this.controlRestoreAttempts = 0;
  }

  /**
   * Destroy observer
   */
  destroy() {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    this.cleanup();
  }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new NetflixOverlayHandler();
  });
} else {
  new NetflixOverlayHandler();
}

// Also try immediate initialization for faster response
new NetflixOverlayHandler();
