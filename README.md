# Escape from UPT – The Locked Classroom

Room 401 is locked after hours. Inspect four records in the photographic classroom and use their digits to open the exit.

## Launch with VS Code Live Server

1. Open this folder in VS Code and install the **Live Server** extension by Ritwick Dey if needed.
2. Right-click **index.html** and select **Open with Live Server**.
3. Wait for the classroom to load, then choose **Begin search**. Keep the browser online so it can load A-Frame 1.7.0 from its CDN.

The app uses plain HTML, CSS and JavaScript and requires a WebGL-capable browser. The original 6080 × 3040 panorama is stored at **assets/401.jpg**.

## Play and test

- Hold the left mouse button on the photograph and drag to look around. The camera rotates in place.
- Click the markers at the lecture display, window, conference table and storage cabinet. Each opens an illustrated record and fills its numbered slot. Reopen a collected record and verify that the count stays the same.
- Click the keypad marker beside the dark classroom door. Click **Unlock exit** with fewer than four digits to check the incomplete-entry message. Try **0000** to check the access-denied message. **Clear** empties the keypad and **⌫** removes the last digit.
- Use the digits in evidence slot order. The solution for grading is **7319**. Verify that the victory screen shows a fixed completion time.
- Click **Restart room** and verify that the timer starts over, the evidence slots and keypad are cleared, the initial view returns and the exit is locked. Play again using the same code.

## Project files

- **index.html** contains the A-Frame scene, HUD and dialogs.
- **style.css** styles the overlays, controls and responsive layouts.
- **script.js** anchors markers to panorama coordinates and manages the camera, evidence, timer and keypad.
- **assets/** contains the original panorama and four original transparent PNG clue illustrations.
