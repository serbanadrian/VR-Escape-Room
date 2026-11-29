# Escape from UPT – The Locked Classroom

Campus security has sealed Room 401 after hours. Explore the photographic classroom, collect useful items, and recover four numbered fragments of the door override code.

## Launch

1. Open this folder in VS Code and install the **Live Server** extension by Ritwick Dey if needed.
2. Right-click **index.html** and choose **Open with Live Server**.
3. Wait for the classroom to load, then select **Begin search**.

The site uses A-Frame 1.7.0, plain JavaScript, HTML, CSS, and the native Web Audio API. The A-Frame CDN requires an internet connection, and the scene requires a WebGL-capable browser. GitHub Pages can serve the files directly from a published directory containing **index.html**.

## Play

- Drag the photograph with a mouse or a finger to look around from the original viewpoint. Select a marker to inspect the object.
- Collect useful items and open their thumbnails in the inventory. Drag the enlarged illustration to rotate it, adjust **Zoom** for a closer look, or choose **Reset orientation**. The scan data and other puzzle details appear below the illustration. Closing the inspection returns control to the panorama.
- Select the staff access card in inventory, then tap the **RFID reader** beside the lecture display. Watch the card approach the scanner. Once the green LED lights, select the monitor to answer the calibration puzzle. Its dialog also provides card selection, scanning, answer entry, and hints.
- Use **Show a hint** inside an unfinished puzzle if needed. The three hints for each puzzle are shown in order and counted only when first revealed.
- Work on the puzzles in any order. The staff card is required at the register and at the monitor. The encrypted document requires the separately posted cipher reference. The backup console is independent.
- Select the **Exit keypad** beside the door to zoom in from the same viewpoint. Press its physical digits, **Clear**, **Del** (Backspace), and **Submit**. Use **Accessible keypad** for HTML controls, or **Back to room** to return to the previous view. The exit accepts codes after all four fragments are recovered.
- The victory screen records completion time, solved puzzles, hints used, and incorrect four-digit submissions made after all fragments were found.

## Audio and atmosphere

- **Begin search** is the first gesture that enables sound. The ambience combines low equipment hum, ventilation, and occasional soft electronic pulses. The hum and pulses pan as you turn past the lecture display. Ambience fades down when the tab is hidden and when you escape.
- Select **Audio** in the HUD to adjust **Master**, **Ambient**, and **Sound effects**, mute all sound, or reset defaults. Preferences survive room restarts and are saved for the current site when browser storage is available. If the browser pauses audio, another interaction can resume it. The room remains fully playable when Web Audio is missing, blocked, or muted.
- The memory console pairs every symbol with its own tone. It still shows the symbol sequence and input feedback with sound disabled. An incorrect final code briefly pulses the red LED and adds a red vignette. A correct code pulses the green LED and plays an access chime, mechanical unlock, and short victory theme. Reduced-motion mode skips the vignette and LED pulses and displays victory statistics immediately.

## Grading solution

| Slot | Location | How to solve | Fragment |
| --- | --- | --- | --- |
| 1 | Conference table | Collect the card from the window station. Match **M. Ionescu** and badge ending **64** in the register, then enter staff ID **268**. | 7 |
| 2 | Lecture display near the exit | Select the card and present it to the reader. The gaps in **4, 7, 13, 22, 34** are **3, 6, 9, 12**. Add **15** to enter **49**. | 3 |
| 3 | Storage cabinet | Collect the reference sheet by the rear blind. For each letter of **QLQH**, read the letter above it in the reference and submit **NINE**. | 1 |
| 4 | Backup console at the other display | Play each round. Repeat **Circle → Square → Triangle**, then add **Diamond** in round two and **Circle** in round three. | 9 |

Enter **7319** at the exit.

## Manual test checklist

1. Start the room and drag in both directions. Open and close a marker dialog, then confirm dragging resumes.
2. Open the monitor before collecting the access card and verify that it shows **ACCESS DENIED**. Click the RFID reader without a card and check the contextual message. Collect the card, reopen its pickup to verify it appears once in inventory, then inspect and select it. Check rotation, zoom, and reset, and verify that the camera stays still until the inspection closes. Tap the reader and confirm the card animation, green LED, and unlocked monitor.
3. Try **581** at the register, **46** at the monitor, and **WRONG** at the cabinet after collecting the reference. Confirm that each is rejected, then enter the correct answer. Check that reopening a solved puzzle leaves its fragment and the count unchanged.
4. At the backup console, close the dialog during playback, reopen it, and play again. Input a wrong symbol and use **Retry round**. Confirm that **Replay sequence** restarts the current sequence and that completing all three rounds records one fragment.
5. Reveal successive hints, close and reopen the puzzle, and check that previously revealed hints are still visible.
6. Focus the keypad and try submitting before solving all four puzzles. Try every physical digit, Clear, Del, and Submit. Check that the accessible keypad shares the current entry and **Back to room** restores the original view. After solving all puzzles, submit a short entry, a wrong code, and the correct code. Check the display and victory metrics.
7. Select **Restart room**. Verify the cleared fragments and inventory, zeroed timer, locked exit, unauthenticated monitor, hidden hints, and console back at round one.
8. Reload and listen before and after **Begin search**. Confirm that sound starts only after the gesture, the ambience stays quiet, and switching tabs fades the hum out and back in. Restart twice and listen for any doubled ambience.
9. Open **Audio** and adjust each slider, then try mute, unmute, and reset. Confirm the room stays still while settings are open and can be dragged after closing them. Test that preferences survive restart and reload.
10. Compare the RFID, inventory, hint, and keypad sounds. Check that a single 3D or accessible keypad press makes one sound and that closing the memory puzzle mid-sequence cuts its tone. Listen for overlapping sounds or harsh volume changes during both exit outcomes, then replay muted to verify that the visual cues suffice.

## Files and limitations

- **index.html** contains the scene, HUD, inventory panel, and dialogs.
- **style.css** provides the responsive interface and memory button states.
- **script.js** owns the session, panorama controls, inventory, and puzzle logic. The 3D keypad and the accessible keypad share the same validation.
- **devices.js** builds the A-Frame devices, limits raycasting to visible device controls, draws the world-space displays, and handles scanner animation and inspection. The `deviceLayout` object defines panorama offsets, distance, local tilt, scale, and label placement for each device.
- **audio.js** owns one gesture-activated audio context, master and channel gains, procedural ambience and effects, visibility handling, and preference storage. All sound is synthesized in the browser.
- **assets/** contains the original 6080 × 3040 panorama and the four transparent PNGs.
- Progress is held in memory and resets on reload. The memory patterns are fixed for grading. The 5–10 minute target depends on player exploration and has not been measured in a first-time playtest.
- The terminal uses a dialog for typed answers and hints. The device placement is anchored to the photo. Final alignment of the monitor, scanner, and keypad can be tuned in `deviceLayout`.
