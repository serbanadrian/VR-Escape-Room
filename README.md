# Escape from UPT – The Locked Classroom

Campus security has sealed Room 401 after hours. Explore the photographic classroom, collect useful items, and recover four numbered fragments of the door override code.

## Launch

1. Open this folder in VS Code and install the **Live Server** extension by Ritwick Dey if needed.
2. Right-click **index.html** and choose **Open with Live Server**.
3. Wait for the classroom to load, then select **Begin search**.

The site uses A-Frame 1.7.0, plain JavaScript, HTML, and CSS. The A-Frame CDN requires an internet connection, and the scene requires a WebGL-capable browser. GitHub Pages can serve the files directly from a published directory containing **index.html**.

## Play

- Drag the photograph with a mouse or a finger to look around from the original viewpoint. Select a marker to inspect the object.
- Collect useful items and open their thumbnails in the inventory to inspect or select them. The objective and numbered fragment slots are shown separately from the inventory.
- Use **Show a hint** inside an unfinished puzzle if needed. The three hints for each puzzle are shown in order and counted only when first revealed.
- Work on the puzzles in any order. The staff card is required at the register and at the monitor. The encrypted document requires the separately posted cipher reference. The backup console is independent.
- Visit the exit keypad after recovering all four fragments. Use the on-screen controls or the keyboard digits and Backspace. The victory screen records completion time, solved puzzles, hints used, and incorrect four-digit submissions made after all fragments were found.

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
2. Open the monitor before collecting the access card and verify that it shows **ACCESS DENIED**. Collect the card twice, check that there is one inventory entry, and inspect and select it. Authenticate at the monitor.
3. Try **581** at the register, **46** at the monitor, and **WRONG** at the cabinet after collecting the reference. Confirm that each is rejected, then enter the correct answer. Check that reopening a solved puzzle leaves its fragment and the count unchanged.
4. At the backup console, close the dialog during playback, reopen it, and play again. Input a wrong symbol and use **Retry round**. Confirm that **Replay sequence** restarts the current sequence and that completing all three rounds records one fragment.
5. Reveal successive hints, close and reopen the puzzle, and check that previously revealed hints are still visible.
6. Try opening the exit before solving all four puzzles. After solving them, test a short entry, Clear, Backspace, and an incorrect four-digit entry. Enter the correct code and check the victory metrics.
7. Select **Restart room**. Verify the cleared fragments and inventory, zeroed timer, locked exit, unauthenticated monitor, hidden hints, and console back at round one.

## Files and limitations

- **index.html** contains the scene, HUD, inventory panel, and dialogs.
- **style.css** provides the responsive interface and memory button states.
- **script.js** manages panorama markers, inventory, puzzles, hints, keypad, and session state.
- **assets/** contains the original 6080 × 3040 panorama and the four transparent PNGs.
- Progress is held in memory and resets on reload. The memory patterns are fixed for grading. The 5–10 minute target depends on player exploration and has not been measured in a first-time playtest.
