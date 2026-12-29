# Quick Start Guide

Get your Netflix Overlay Remover extension running in 5 minutes!

## Prerequisites
- Google Chrome browser
- The extension files (already provided)

## Step 1: Generate Icons (2 minutes)

1. Open `icon-generator.html` in your browser (double-click the file)
2. Click each "Download" button:
   - Download `icon16.png`
   - Download `icon48.png`
   - Download `icon128.png`
3. Move all three files into the `icons/` folder

**Alternative:** Skip this step - the extension works without icons (you'll just see a warning in Chrome).

## Step 2: Load Extension (1 minute)

1. Open Chrome and go to: `chrome://extensions/`
2. Toggle **"Developer mode"** ON (top-right corner)
3. Click **"Load unpacked"** (top-left)
4. Select the `netflix-overlay-remover` folder
5. Done! You should see the extension in your list

## Step 3: Test It (2 minutes)

1. Go to `https://www.netflix.com`
2. If you see a household restriction overlay → it should disappear automatically
3. Click on any movie/show
4. If another overlay appears → it will be removed
5. Video should play with either:
   - Netflix's original controls, OR
   - Custom controls at the bottom

## That's It!

Your extension is now active and will automatically:
- ✅ Remove blocking overlays on all Netflix pages
- ✅ Restore page functionality (scroll, click, etc.)
- ✅ Provide video controls if Netflix's controls are lost
- ✅ Work across page navigation

## Keyboard Shortcuts

Once video is playing:
- **Space** or **K** = Play/Pause
- **← Arrow** = Rewind 10 seconds
- **→ Arrow** = Forward 10 seconds
- **M** = Mute/Unmute
- **F** = Fullscreen

## Troubleshooting

### Extension Not Appearing?
- Make sure you selected the correct folder (should contain `manifest.json`)
- Check that Developer mode is enabled
- Refresh the extensions page

### Overlay Not Removed?
- Open Console (F12) and look for `[Netflix Extension]` messages
- Wait a few seconds - detection is automatic
- Try refreshing the Netflix page

### No Video Controls?
- Wait up to 10 seconds - the extension tries to restore Netflix controls first
- Custom controls will appear as fallback
- Move your mouse to make controls visible

## Need More Help?

- See `INSTALLATION_GUIDE.md` for detailed steps
- See `README.md` for full feature documentation
- See `ARCHITECTURE.md` for technical details

---

**Enjoy your Netflix! 🎬**
