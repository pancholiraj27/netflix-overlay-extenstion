# Installation Guide - Netflix Overlay Remover

## Step-by-Step Installation

### 1. Prepare Extension Files

You should have these files in your `netflix-overlay-remover` folder:
```
netflix-overlay-remover/
├── manifest.json
├── content.js
├── styles.css
├── popup.html
├── popup.js
├── README.md
└── icons/ (folder)
```

### 2. Create Extension Icons

You need to create 3 icon files. Here are your options:

#### Option A: Use Any Image Editor
1. Create a simple icon (e.g., Netflix "N" logo or a video play symbol)
2. Save in 3 sizes:
   - `icon16.png` (16×16 pixels)
   - `icon48.png` (48×48 pixels)
   - `icon128.png` (128×128 pixels)
3. Place all icons in the `icons/` folder

#### Option B: Use Free Online Tool
1. Go to https://www.favicon-generator.org/
2. Upload any image you want as the icon
3. Download the generated icons
4. Rename and resize to 16×16, 48×48, and 128×128
5. Place in the `icons/` folder

#### Option C: Simple Placeholder Icons
If you just want to test quickly, you can create simple colored squares:
1. Open MS Paint or any image editor
2. Create a 128×128 red square
3. Add a white "N" text
4. Save as PNG
5. Resize to 16×16 and 48×48 for the other sizes

**Note:** The extension will still work without icons, but Chrome will show warnings.

### 3. Load Extension in Chrome

1. **Open Extensions Page**
   - Type `chrome://extensions/` in address bar
   - Press Enter

2. **Enable Developer Mode**
   - Look for "Developer mode" toggle in top-right
   - Turn it ON

3. **Load Your Extension**
   - Click "Load unpacked" button (top-left)
   - Navigate to your `netflix-overlay-remover` folder
   - Click "Select Folder"

4. **Verify Installation**
   - You should see "Netflix Overlay Remover" in your extensions list
   - The extension should show "No errors"
   - Icon appears in Chrome toolbar (puzzle piece icon → pin it)

### 4. Test the Extension

1. **Go to Netflix**
   - Open https://www.netflix.com
   - Log in if needed

2. **Test Homepage Overlay Removal**
   - If a blocking overlay appears, it should be removed automatically
   - Page should remain functional and scrollable

3. **Test Video Playback**
   - Click on any movie or show
   - If blocking overlay appears, it will be removed
   - Video controls should either:
     - Restore Netflix's native controls, OR
     - Show custom controls at the bottom

4. **Test Custom Controls**
   - If custom controls appear:
     - Click play/pause button
     - Drag the progress slider
     - Try keyboard shortcuts (Space, ←, →, M, F)
     - Controls should auto-hide after 3 seconds

## Troubleshooting Installation

### "Manifest file is missing or unreadable"
- **Fix:** Make sure `manifest.json` is in the root folder
- Check that the file is named exactly `manifest.json` (not `.txt`)

### "Could not load icon"
- **Fix:** The extension will work, but create the icon files
- Or comment out the `icons` section in `manifest.json` temporarily

### Extension Loads but Doesn't Work
1. Open Netflix
2. Press F12 to open Developer Tools
3. Go to "Console" tab
4. Look for messages starting with `[Netflix Extension]`
5. If no messages appear, the content script isn't loading

### Controls Don't Appear on Video
- Wait 5-10 seconds after overlay removal
- Move your mouse to trigger control visibility
- Check console for errors
- Try refreshing the page

## Updating the Extension

When you make changes to the code:

1. **Edit Your Files**
   - Make changes to `content.js`, `styles.css`, etc.

2. **Reload Extension**
   - Go to `chrome://extensions/`
   - Find "Netflix Overlay Remover"
   - Click the refresh/reload icon (circular arrow)

3. **Reload Netflix**
   - Go to Netflix tab
   - Press Ctrl+Shift+R (hard refresh)
   - Changes should now be active

## Uninstalling

1. Go to `chrome://extensions/`
2. Find "Netflix Overlay Remover"
3. Click "Remove"
4. Confirm removal

## Advanced: Debugging

### Enable Detailed Logging

Open `content.js` and all `console.log` statements will show in the console.

### View Real-Time Activity

1. Open Netflix
2. Press F12
3. Go to Console tab
4. You'll see:
   ```
   [Netflix Extension] Initializing...
   [Netflix Extension] MutationObserver started
   [Netflix Extension] Removing blocking overlay
   [Netflix Extension] Video element detected
   ```

### Common Console Messages

| Message | Meaning |
|---------|---------|
| `Initializing...` | Extension loaded successfully |
| `Removing blocking overlay` | Found and removing restriction screen |
| `Video element detected` | Found video player |
| `Netflix controls found` | Native controls restored |
| `Custom controls injected` | Fallback player activated |

## Quick Reference

### File Purposes

- **manifest.json** - Extension configuration and permissions
- **content.js** - Core logic (overlay removal + control management)
- **styles.css** - Custom control styling
- **popup.html** - Extension popup UI
- **popup.js** - Popup functionality
- **README.md** - Documentation
- **icons/** - Extension icons (you need to create these)

### Required Permissions

- `storage` - Save extension settings (future use)
- `https://www.netflix.com/*` - Access Netflix pages only

## Next Steps

After installation:
1. ✅ Test on Netflix homepage
2. ✅ Test on video playback page
3. ✅ Test custom controls (if they appear)
4. ✅ Test keyboard shortcuts
5. ✅ Test across different movies/shows

---

Need help? Check the main README.md for detailed troubleshooting.
