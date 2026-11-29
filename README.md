# Escape from UPT – The Locked Classroom

**Escape from UPT** is a browser-based escape room developed for a university assignment on interactive 360° environments. Campus security has sealed Room 401 after hours. Explore the photographed classroom, collect useful items, and recover four numbered fragments to unlock the exit.

## Run locally

1. Download or clone this repository. Open the project folder in VS Code and install the **Live Server** extension by Ritwick Dey if needed.
2. Right-click **index.html** and choose **Open with Live Server**.
3. Choose a difficulty, then select **Start Game**. Loading the menu or opening **How to Play** leaves the timer at zero.

Use a modern browser with WebGL, native dialogs, and pointer events. An internet connection is required for the pinned A-Frame 1.7.0 script. Web Audio, fullscreen, and local storage are optional. The application requires no build step, package installation, or backend.

## GitHub Pages

After release approval, open the repository’s **Settings → Pages**. Select **Deploy from a branch**, choose the approved release branch and **/(root)**, then save. Open the URL shown in Pages settings and verify a full playthrough there. The root `.nojekyll` file enables direct static publishing, and the local assets use relative paths so the app can run below a repository subdirectory. See [GitHub’s publishing-source instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Play

- Drag the photograph with a mouse or a finger to look around from the original viewpoint. Select a marker to inspect the object.
- Collect useful items and open their thumbnails in the inventory. Drag the enlarged illustration to rotate it, adjust **Zoom** for a closer look, or choose **Reset orientation**. The scan data and other puzzle details appear below the illustration. Closing the inspection returns control to the panorama.
- Select the staff access card in inventory, then tap the **RFID reader** beside the lecture display. Watch the card approach the scanner. Once the green LED lights, select the monitor to answer the calibration puzzle. Its dialog also provides card selection, scanning, answer entry, and hints.
- Use **Show a hint** inside an unfinished puzzle if needed. The three hints for each puzzle are shown in order and counted only when first revealed.
- Work on the puzzles in any order. The staff card is required at the register and at the monitor. The encrypted document requires the separately posted cipher reference. The backup console is independent.
- Select the **Exit keypad** beside the door to zoom in from the same viewpoint. Press its physical digits, **Clear**, **Del** (Backspace), and **Submit**. Use **Accessible keypad** for HTML controls, or **Back to room** to return to the previous view. The exit accepts codes after all four fragments are recovered.
- The victory screen records completion time, solved puzzles, hints used, and incorrect four-digit submissions made after all fragments were found.

## Modes and replay

| Mode | Configuration | Memory rounds | Optional hints | Score multiplier |
| --- | --- | --- | --- | --- |
| Classic | Original classroom puzzles | 3, 4, 5 at original speed | No session limit | ×1 |
| Easy | Short staff register, addition sequences, and short cipher words | 3, 4, 5 at a slower speed | No session limit | ×1 |
| Normal | Longer register, arithmetic or square sequences, and longer cipher words | 4, 5, 6 at standard speed | No session limit | ×1.5 |
| Hard | Larger register, multiplication, square, or growing-gap sequences, and longer cipher words | 5, 6, 8 at a faster speed | 3 per session | ×2 |

- The optional **How to Play** panel covers looking, interacting, inventory and inspection, hints, fragments, and the exit. **Fullscreen** appears when the browser exposes the Fullscreen API.
- The Backup Console shows the current input count. Playback fills the symbol with its own color. Accepted mouse, touch, or keyboard input brightens and briefly compresses the selected key, even on a mismatch. Press **Space** or **Enter** on a focused key. Reduced-motion mode keeps the color contrast and omits the scale effect.
- **Menu** in the HUD offers **Replay same puzzles**, **New session**, and **Main menu**. Confirm before discarding an active run. Replay uses the exact current configuration. New session reshuffles staff names and register order in every mode. Classic keeps its original puzzle solutions. The timer continues while in-game dialogs are open.
- Generated configurations keep the access card, matching staff record, terminal rule, cipher reference, memory sequence, and hints together. Override fragments are strings, so a leading zero counts as a digit. The illustrations are reusable artwork and the changing details appear in the interface.

## Scoring and records

```text
score = floor(max(0, 2000 − 2 × elapsed whole seconds
                  − 35 × incorrect puzzle answers
                  − 75 × incorrect final codes
                  − 50 × hints used) × mode multiplier)
```

A memory mismatch counts once, then requires a retry. The final keypad counts a wrong four-digit submission after all fragments are recovered. Incomplete entries, denied RFID access, and mandatory instructions incur no penalty. Hints count when first revealed and remain available for review.

**Personal Best** shows the fastest time, highest score, and completions per mode, plus the total completed runs. Records and the last selected mode are stored locally when browser storage is available. Resetting records requires confirmation and preserves the selected mode and audio settings.

## Audio and atmosphere

- **Start Game** enables sound after a valid browser gesture. The ambience combines low equipment hum, ventilation, and occasional soft electronic pulses. The hum and pulses pan as you turn past the lecture display. Ambience fades down when the tab is hidden, when you return to the menu, and when you escape.
- Select **Audio** in the HUD to adjust **Master**, **Ambient**, and **Sound effects**, mute all sound, or reset defaults. Preferences survive room restarts and are saved for the current site when browser storage is available. If the browser pauses audio, another interaction can resume it. The room remains fully playable when Web Audio is missing, blocked, or muted.
- The memory console pairs every symbol with its own tone. It still shows the symbol sequence and input feedback with sound disabled. An incorrect final code briefly pulses the red LED and adds a red vignette. A correct code pulses the green LED and plays an access chime, mechanical unlock, and short victory theme. Reduced-motion mode skips the vignette and LED pulses and displays victory statistics immediately.

## Grading walkthrough

<details>
<summary>Spoilers for Classic mode</summary>

| Slot | Location | How to solve | Fragment |
| --- | --- | --- | --- |
| 1 | Conference table | Collect the card from the window station. Match the cardholder's name and badge ending **64** in the register, then enter staff ID **268**. | 7 |
| 2 | Lecture display near the exit | Select the card and present it to the reader. The gaps in **4, 7, 13, 22, 34** are **3, 6, 9, 12**. Add **15** to enter **49**. | 3 |
| 3 | Storage cabinet | Collect the reference sheet by the rear blind. For each letter of **QLQH**, read the letter above it in the reference and submit **NINE**. | 1 |
| 4 | Backup console at the other display | Play each round. Repeat **Circle → Square → Triangle**, then add **Diamond** in round two and **Circle** in round three. | 9 |

Enter **7319** at the exit.

</details>

## Testing

Release preparation included headless Chrome playthroughs at desktop and narrow-window sizes on a case-sensitive, repository-style HTTP path. The tests covered all four modes, including Classic and randomized leading-zero overrides, 256 staff configurations, inventory and devices, repeated memory inputs, scoring, records, and session resets. The full playthroughs ran with Web Audio disabled. Separate browser checks covered audio settings and persistence, fullscreen, reduced motion, and mouse controls.

Physical touch behavior, perceived audio and animation quality, and the eventual GitHub Pages URL require manual verification.

### Manual test checklist

1. Start the room and drag in both directions. Open and close a marker dialog, then confirm dragging resumes.
2. Open the monitor before collecting the access card and verify that it shows **ACCESS DENIED**. Click the RFID reader without a card and check the contextual message. Collect the card, reopen its pickup to verify it appears once in inventory, then inspect and select it. Check rotation, zoom, and reset, and verify that the camera stays still until the inspection closes. Tap the reader and confirm the card animation, green LED, and unlocked monitor.
3. Try an incorrect entry in each puzzle before solving it. Check that reopening a solved puzzle leaves its fragment and the count unchanged.
4. At the backup console, close the dialog during playback, reopen it, and play again. Input a wrong symbol and use **Retry round**. Confirm that **Replay sequence** restarts the current sequence and that completing all three rounds records one fragment.
5. Reveal successive hints, close and reopen the puzzle, and check that previously revealed hints are still visible.
6. Focus the keypad and try submitting before solving all four puzzles. Try every physical digit, Clear, Del, and Submit. Check that the accessible keypad shares the current entry and **Back to room** restores the original view. After solving all puzzles, submit a short entry, a wrong code, and the correct code. Check the display and victory metrics.
7. Select **Replay same puzzles**. Verify the cleared fragments and inventory, zeroed timer, locked exit, unauthenticated monitor, hidden hints, and console back at round one.
8. Reload and listen before and after **Start Game**. Confirm that sound starts only after the gesture, the ambience stays quiet, and switching tabs fades the hum out and back in. Restart twice and listen for any doubled ambience.
9. Open **Audio** and adjust each slider, then try mute, unmute, and reset. Confirm the room stays still while settings are open and can be dragged after closing them. Test that preferences survive restart and reload.
10. Compare the RFID, inventory, hint, and keypad sounds. Check that a single 3D or accessible keypad press makes one sound and that closing the memory puzzle mid-sequence cuts its tone. Listen for overlapping sounds or harsh volume changes during both exit outcomes, then replay muted to verify that the visual cues suffice.
11. Try the tutorial, settings, and records from the main menu with the timer at zero. Test fullscreen if available. Try canceling and confirming each in-game menu action.
12. Start several runs in Easy, Normal, and Hard. Solve using the generated details, verify the Hard hint limit across puzzles, and enter every slot including any leading zero. Check that fast repeats illuminate the key on each tap, that mismatches get the same press feedback, and that closing or restarting clears feedback. After winning, compare the score breakdown and per-mode records, then reload to check persistence.

## Architecture

- **index.html** contains the scene, HUD, inventory panel, and dialogs.
- **style.css** provides the responsive interface and memory button states.
- **script.js** owns the session, panorama controls, inventory, and puzzle logic. The 3D keypad and the accessible keypad share the same validation.
- **devices.js** builds the A-Frame devices, limits raycasting to visible device controls, draws the world-space displays, and handles scanner animation and inspection. The `deviceLayout` object defines panorama offsets, distance, local tilt, scale, and label placement for each device.
- **audio.js** owns one gesture-activated audio context, master and channel gains, procedural ambience and effects, visibility handling, and preference storage. All sound is synthesized in the browser.
- **session.js** owns mode definitions, configuration generation, score calculation, and storage for per-mode records.
- **assets/** contains the original 6080 × 3040 panorama and the four transparent PNGs.

## Assignment requirements

| Requirement | Implementation |
| --- | --- |
| A-Frame | `index.html` loads A-Frame 1.7.0 and defines the scene. |
| Photographic 360° panorama | `assets/401.jpg` is a 6080 × 3040 photograph mapped to the inside of the scene sphere. |
| Text over specific parts of the panorama | `script.js` projects hotspot labels from photo anchors. World-space displays are drawn in `devices.js`. |
| Transparent PNGs | The access card, maintenance sheet, register, and security tag in `assets/` have alpha channels. The game uses PNGs for inventory, inspection, and scanning. |
| Geometric elements | The scene sphere, rings, clue shapes, device housings, LEDs, and buttons use A-Frame primitives. |
| Coherent story | The menu briefing, access card, security devices, four fragments, and exit follow the Room 401 lockout story. |
| Animations | Marker motion, scanner and keypad feedback, Backup Console signals, and exit effects are implemented in `devices.js`, `script.js`, and `style.css`. |
| Interactive elements | Players explore with a fixed-position camera, inspect and collect items, solve puzzles, and enter the override through 3D or accessible HTML controls. |

## Limitations

- Progress resets on reload. Preferences and records are browser-local.
- Fullscreen and audio activation depend on browser policy. Sound is optional for all puzzles.
- The camera rotates from a single fixed viewpoint. Device alignment is based on the photographed scene.
- The original panorama contains embedded GPS metadata. Review that metadata before public deployment.

## Credits

- The classroom panorama was provided for the assignment. The instructor permitted its use and publication.
- The four transparent PNG illustrations were made for this project. Sound is synthesized in the browser with the Web Audio API.
- The scene uses the [A-Frame 1.7.0 library](https://aframe.io/docs/1.7.0/introduction/installation.html).

## Version history

| Version | Highlights |
| --- | --- |
| 1.0.0 | First playable photographic 360° escape room |
| 1.1.0 | Inventory, four linked puzzles, and hints |
| 1.2.0 | World-space devices and interactive inventory inspection |
| 1.3.0 | Procedural audio and atmospheric feedback |
| 1.4.0 | Difficulty modes, randomized sessions, scoring, and records |
| 2.0.0 preparation | Academic documentation, static-hosting checks, and final QA |
