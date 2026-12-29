# Netflix Overlay Remover

A Chrome extension that intelligently removes Netflix household restriction overlays while preserving page functionality and video controls.

## Features

✅ **Smart Overlay Detection** - Identifies and removes blocking screens without affecting legitimate Netflix dialogs  
✅ **Control Restoration** - Attempts to restore Netflix's native controls first, with custom fallback  
✅ **SPA Navigation** - Handles Netflix's React-based single-page application seamlessly  
✅ **Fallback Video Player** - Custom controls appear automatically if Netflix controls are lost  
✅ **Keyboard Shortcuts** - Full keyboard support for video playback  
✅ **Future-Proof** - Resilient to Netflix UI updates and re-renders

## Installation

### Load Unpacked (Developer Mode)

1. **Download the Extension**
   - Download all extension files to a folder (e.g., `netflix-overlay-remover`)

2. **Open Chrome Extensions Page**
   - Navigate to `chrome://extensions/`
   - Or Menu → Extensions → Manage Extensions

3. **Enable Developer Mode**
   - Toggle "Developer mode" in the top-right corner

4. **Load the Extension**
   - Click "Load unpacked"
   - Select the `netflix-overlay-remover` folder
   - The extension icon should appear in your toolbar

5. **Visit Netflix**
   - Go to `https://www.netflix.com`
   - The extension will automatically handle blocking overlays

## How It Works

### Overlay Detection Strategy

The extension uses multiple detection methods:

1. **DOM Selectors** - Matches specific Netflix modal classes:
   - `div.nf-modal.interstitial-full-screen`
   - `div[data-uia="clcsModal"]`
   - Household-specific dialog elements

2. **Content Analysis** - Analyzes text content for blocking indicators:
   - "household", "not part of", "create an account"
   - Distinguishes from legitimate dialogs ("still watching", "episode selection")

3. **Button Detection** - Identifies specific action buttons:
   - "Create Account", "Watch Temporarily", "Sign Out"

### Control Restoration Flow

```
Overlay Detected → Remove Overlay → Wait 1s
         ↓
Check for Netflix Controls
         ↓
    Found? ─────→ Ensure Visible → Done
         ↓ No
    Try 5 times (1s intervals)
         ↓
    Still Not Found?
         ↓
    Inject Custom Controls → Done
```

### Custom Video Controls

When Netflix's native controls can't be restored, the extension injects a minimal, Netflix-styled player:

- **Progress Bar** - Seek through video with hover effects
- **Play/Pause** - Toggle playback
- **Volume** - Mute/unmute
- **Fullscreen** - Enter/exit fullscreen mode
- **Auto-hide** - Controls fade after 3 seconds of inactivity

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Space` or `K` | Play/Pause |
| `←` | Rewind 10 seconds |
| `→` | Forward 10 seconds |
| `M` | Mute/Unmute |
| `F` | Toggle Fullscreen |

## Technical Architecture

### Files Structure

```
netflix-overlay-remover/
├── manifest.json          # Extension configuration
├── content.js            # Main logic (overlay detection & removal)
├── styles.css            # Custom control styles
├── popup.html            # Extension popup interface
├── popup.js              # Popup functionality
└── icons/                # Extension icons
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

### Key Components

**NetflixOverlayHandler Class**
- `checkForOverlays()` - Scans DOM for blocking overlays
- `isBlockingOverlay()` - Validates overlay vs legitimate dialog
- `removeOverlay()` - Safely removes overlay and restores state
- `monitorNetflixControls()` - Attempts to restore native controls
- `injectCustomControls()` - Fallback custom player injection

**MutationObserver**
- Watches for DOM changes (React re-renders, new overlays)
- Debounced to avoid performance issues
- Handles SPA navigation detection

**State Management**
- `processedOverlays` - WeakSet to avoid re-processing
- `isProcessing` - Prevents concurrent removal operations
- `removalCooldown` - Rate limiting to avoid flashing

## Troubleshooting

### Extension Not Working

1. **Check Extension Status**
   - Open `chrome://extensions/`
   - Ensure the extension is enabled
   - Check for errors in the console

2. **Reload the Extension**
   - Click the refresh icon on the extension card
   - Reload the Netflix page

3. **Clear Cache**
   - Clear browser cache and cookies for Netflix
   - Hard refresh Netflix page (Ctrl+Shift+R)

### Controls Not Appearing

- Wait 5-10 seconds after overlay removal
- The extension tries to restore Netflix controls first
- Custom controls appear as fallback after 5 attempts
- Check browser console for errors (F12)

### Overlay Keeps Coming Back

- This extension only removes UI overlays
- It does NOT bypass Netflix's backend authentication
- The overlay may reappear if Netflix re-validates
- Use "Watch Temporarily" for temporary access

## Limitations

⚠️ **Important Notes:**

- This extension only removes UI-level blocking screens
- It does NOT bypass Netflix's backend authentication or account restrictions
- It does NOT enable playback on restricted accounts
- The overlay may reappear after a period of time
- This is a UI convenience tool, not an account sharing solution

## Development

### Modifying the Extension

1. Edit the source files
2. Go to `chrome://extensions/`
3. Click the refresh icon on the extension
4. Reload Netflix to test changes

### Adding Debug Logging

Open the browser console (F12) to see extension logs:
- `[Netflix Extension] Initializing...`
- `[Netflix Extension] Removing blocking overlay`
- `[Netflix Extension] Custom controls injected`

## Privacy & Security

- **No data collection** - Extension runs entirely locally
- **No external requests** - All processing happens in your browser
- **Open source** - All code is visible and auditable
- **Minimal permissions** - Only requests Netflix domain access

## License

This extension is provided as-is for educational purposes.

## Support

If you encounter issues:
1. Check the Troubleshooting section above
2. Open browser console (F12) for error messages
3. Disable and re-enable the extension
4. Report issues with console logs and screenshots

---

**Version:** 1.0.0  
**Last Updated:** February 2026
