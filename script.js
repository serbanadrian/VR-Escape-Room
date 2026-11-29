'use strict';

const byId = (id) => document.getElementById(id);
const room = byId('room');
const view = byId('view');
const briefing = byId('briefing');
const objectDialog = byId('object-dialog');
const keypad = byId('keypad');
const victory = byId('victory');
const objectContent = byId('object-content');
const slots = [...byId('clue-slots').children];

const items = {
  card: {
    title: 'Staff access card', image: 'access-card.png',
    detail: 'Cardholder M. Ionescu · Badge ending 64',
    use: 'Compare these details with the conference table register. Select the card to authenticate at the lecture display.'
  },
  memo: {
    title: 'Cipher reference', image: 'maintenance.png',
    detail: 'Plain:    ABCDEFGHIJKLMNOPQRSTUVWXYZ\nRecorded: DEFGHIJKLMNOPQRSTUVWXYZABC',
    use: 'Find each recorded letter in the bottom row, then read the letter above it.'
  },
  document: {
    title: 'Encrypted document', image: 'register.png',
    detail: 'Recorded passphrase: QLQH',
    use: 'Enter the decoded word at the storage cabinet. The cipher reference is posted near the rear blind.'
  }
};

const puzzles = {
  identity: {
    slot: 1, digit: '7', answer: '268',
    hints: ['Look for a staff card at the window station.', 'Match both the initial and the badge ending.', 'Use the ID from the row for M. Ionescu with a badge ending in 64.'],
    invalid: 'ID rejected. Check the initial and badge ending against the same row.'
  },
  terminal: {
    slot: 2, digit: '3', answer: '49',
    hints: ['Compare each reading to the one before it.', 'The gaps are 3, 6, 9 and 12.', 'Add the next gap in that pattern to 34.'],
    invalid: 'Calibration rejected. Check how much the readings increase each time.'
  },
  cipher: {
    slot: 3, digit: '1', answer: 'NINE',
    hints: ['Look for a reference sheet near the rear blind.', 'Find each ciphertext letter in the Recorded row and read the letter directly above it.', 'Both Qs decode to N. Keep the repeated letter in both positions.'],
    invalid: 'Passphrase rejected. Decode each recorded letter in order and enter the resulting word.'
  },
  memory: {
    slot: 4, digit: '9',
    hints: ['Watch the highlighted symbols before pressing any buttons.', 'Each round keeps the previous pattern and adds one symbol.', 'Replay the round as often as needed. Try naming the symbols aloud as they appear.']
  }
};

const locations = [
  { id: 'terminal', title: 'Lecture display', u: .831, v: .464, shape: 'box' },
  { id: 'reader', title: 'RFID reader', anchor: 'terminal' },
  { id: 'card', title: 'Window station', u: .241, v: .460, shape: 'octahedron' },
  { id: 'identity', title: 'Conference table', u: .432, v: .759, shape: 'dodecahedron' },
  { id: 'cipher', title: 'Storage cabinet', u: .621, v: .492, shape: 'icosahedron' },
  { id: 'memo', title: 'Rear blind', u: .488, v: .451, shape: 'box' },
  { id: 'memory', title: 'Backup console', u: .044, v: .480, shape: 'dodecahedron' },
  { id: 'exit', title: 'Exit keypad', u: .902, v: .475 }
];

const memoryKeys = [
  { name: 'Circle', symbol: '●', color: 'red' },
  { name: 'Triangle', symbol: '▲', color: 'blue' },
  { name: 'Square', symbol: '■', color: 'green' },
  { name: 'Diamond', symbol: '◆', color: 'gold' }
];
const memoryPattern = [0, 2, 1, 3, 0];
const roundLengths = [3, 4, 5];
const orderedPuzzles = Object.entries(puzzles).sort(([, a], [, b]) => a.slot - b.slot);
const markers = [];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function newSession(phase) {
  return {
    phase, startTime: 0, code: '', inventory: new Set(), selected: null,
    solved: new Set(), authenticated: false, hints: {}, hintsUsed: 0, attempts: 0,
    memory: { round: 0, entered: 0, mode: 'ready' }
  };
}

let state = newSession('briefing');
let activeObject = null;
let memoryTimer = null;
let yaw = 0;
let pitch = 0;
let drag = null;
let devices;
let deviceView = null;
let scanInProgress = false;
let exitSignal = 'locked';
const feedback = byId('device-feedback');
const audio = createGameAudio();
const audioSettings = byId('audio-settings');
const atmosphere = byId('room-atmosphere');
let roomEffect;
let victoryTimer;
let exitSignalAt = -Infinity;
let monitorBearing = 0;

function timeLabel(ms) {
  const seconds = Math.floor(ms / 1000);
  return [Math.floor(seconds / 60), seconds % 60].map((part) => String(part).padStart(2, '0')).join(':');
}

function updateEvidence() {
  orderedPuzzles.forEach(([id, puzzle], index) => {
    const found = state.solved.has(id);
    slots[index].classList.toggle('found', found);
    slots[index].querySelector('strong').textContent = found ? puzzle.digit : '–';
  });
  for (const { id, button, ring } of markers) {
    if (id === 'exit') continue;
    const done = state.solved.has(id) || state.inventory.has(id);
    button.classList.toggle('collected', done);
    button.setAttribute('aria-label', button.textContent + (done ? (puzzles[id] ? ', solved' : ', collected') : ''));
    if (ring) ring.setAttribute('material', 'color', done ? '#b7e7cd' : '#73e9ed');
  }
  byId('progress').textContent = state.solved.size + ' / ' + orderedPuzzles.length;
  byId('objective').textContent = state.solved.size === orderedPuzzles.length
    ? 'Objective · Enter the fragments at the exit.'
    : state.inventory.has('card') ? 'Objective · Recover all four code fragments.'
      : 'Objective · Find the staff access card.';
}

function updateInventory() {
  byId('item-selection').textContent = state.selected
    ? 'Selected · ' + items[state.selected].title
    : state.inventory.size ? 'Select an item to inspect' : 'Empty';
  const list = byId('items');
  list.replaceChildren();
  for (const id of state.inventory) {
    const item = items[id];
    const button = makeButton(item.title, () => openObject(id, true));
    button.className = 'inventory-item';
    button.title = item.title;
    button.setAttribute('aria-label', 'Inspect ' + item.title);
    button.setAttribute('aria-pressed', String(state.selected === id));
    const image = document.createElement('img');
    image.src = 'assets/' + item.image;
    image.alt = '';
    button.replaceChildren(image);
    list.append(button);
  }
}

function collect(id) {
  if (state.inventory.has(id)) return;
  state.inventory.add(id);
  audio.play('collect');
  updateInventory();
  updateEvidence();
}

function makeButton(label, action) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click', action);
  return button;
}

function objectStatus(message) {
  byId('object-status').textContent = message;
}

function renderItem(id) {
  const item = items[id];
  const owned = state.inventory.has(id);
  const selected = state.selected === id;
  objectContent.innerHTML = `
    <p class="readout">${item.detail}</p>
    <p>${item.use}</p>`;
  addInspection(objectContent, item);
  objectContent.append(makeButton(owned ? (selected ? 'Deselect item' : 'Select item') : 'Collect item', () => {
    if (owned) {
      state.selected = selected ? null : id;
      audio.play('select');
      updateInventory();
      renderItem(id);
      objectContent.querySelector('button').focus();
      objectStatus(selected ? 'Item deselected.' : item.title + ' selected.');
      return;
    }
    collect(id);
    renderItem(id);
    objectContent.querySelector('button').focus();
    objectStatus(item.title + ' added to inventory.');
  }));
}

function renderHints(id) {
  const panel = byId('hint-panel');
  const list = byId('hint-list');
  const button = byId('next-hint');
  panel.hidden = !puzzles[id] || state.solved.has(id);
  list.replaceChildren();
  if (panel.hidden) return;
  const shown = state.hints[id] || 0;
  const { hints } = puzzles[id];
  for (const hint of hints.slice(0, shown)) {
    const entry = document.createElement('li');
    entry.textContent = hint;
    list.append(entry);
  }
  button.hidden = shown === hints.length;
  button.textContent = shown ? 'Show next hint' : 'Show a hint';
}

function solve(id) {
  if (state.solved.has(id)) return;
  state.solved.add(id);
  audio.play('answerOK');
  audio.play('fragment', .29);
  updateEvidence();
  renderPuzzle(id);
  objectDialog.querySelector('[method="dialog"] button').focus();
}

function renderAnswerForm(id, label, numeric = true) {
  const form = document.createElement('form');
  form.className = 'answer-form';
  form.innerHTML = `
    <label for="answer-input">${label}</label>
    <div><input id="answer-input" inputmode="${numeric ? 'numeric' : 'text'}"
      autocomplete="off" spellcheck="false" maxlength="12" required>
    <button class="primary" type="submit">Verify</button></div>`;
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const answer = form.querySelector('input').value.trim().toUpperCase();
    if (answer === puzzles[id].answer) solve(id);
    else {
      audio.play('answerFail');
      objectStatus(puzzles[id].invalid);
    }
  });
  objectContent.append(form);
}

function renderIdentity() {
  objectContent.innerHTML = `
    <img class="object-image" src="assets/register.png" alt="" width="120" height="120">
    <p>Find the staff ID that matches the cardholder and badge ending on the access card.</p>
    <table class="register">
      <thead><tr><th scope="col">Cardholder</th><th scope="col">Badge ends</th><th scope="col">Staff ID</th></tr></thead>
      <tbody>
        <tr><td>M. Ionescu</td><td>46</td><td>581</td></tr>
        <tr><td>A. Ionescu</td><td>64</td><td>426</td></tr>
        <tr><td>M. Ionescu</td><td>64</td><td>268</td></tr>
        <tr><td>M. Popescu</td><td>64</td><td>357</td></tr>
      </tbody>
    </table>`;
  if (state.inventory.has('card')) {
    objectContent.insertAdjacentHTML('beforeend', `<details><summary>Read access card</summary>
      <p class="readout">${items.card.detail}</p></details>`);
    renderAnswerForm('identity', 'Staff ID');
  } else {
    objectStatus('Find the access card at the window station to verify a staff ID.');
  }
}

function renderTerminal() {
  if (!state.authenticated) {
    objectContent.innerHTML = '<p class="readout denied">ACCESS DENIED</p>';
    const hasCard = state.inventory.has('card');
    objectStatus(hasCard ? 'Select the staff access card, then present it to the reader.' : 'Find the staff access card at the window station.');
    if (!hasCard) return;
    if (state.selected !== 'card') {
      objectContent.append(makeButton('Select access card', () => {
        state.selected = 'card';
        audio.play('select');
        updateInventory();
        renderPuzzle('terminal');
        objectContent.querySelector('button').focus();
      }));
      return;
    }
    objectContent.append(makeButton('Present selected card', () => {
      presentCard();
    }));
    return;
  }
  objectContent.innerHTML = `
    <p class="readout success">CARD ACCEPTED</p>
    <p>Restore the calibration log by entering its next reading.</p>
    <p class="readout">4 · 7 · 13 · 22 · 34 · ?</p>`;
  renderAnswerForm('terminal', 'Next reading');
}

function renderCipher() {
  collect('document');
  const doc = items.document;
  objectContent.innerHTML = `
    <img class="object-image" src="assets/${doc.image}" alt="" width="120" height="120">
    <p class="readout">${doc.detail}</p>
    <p>Decode the passphrase on this document. It has been filed in your inventory.</p>`;
  if (state.inventory.has('memo')) {
    objectContent.insertAdjacentHTML('beforeend', `<details><summary>Read cipher reference</summary>
      <p class="readout">${items.memo.detail}</p></details>`);
    renderAnswerForm('cipher', 'Decoded word', false);
  } else {
    objectStatus('Retrieve the reference sheet near the rear blind to decode the document.');
  }
}

function stopMemoryPlayback() {
  clearTimeout(memoryTimer);
  audio.cancel('memory');
  memoryTimer = null;
  state.memory.entered = 0;
  state.memory.mode = 'ready';
}

function renderMemory(message = 'Watch the sequence, then repeat it.') {
  const { round, entered, mode } = state.memory;
  objectContent.innerHTML = `
    <p class="readout" id="memory-round">Round ${round + 1} / ${roundLengths.length} · ${roundLengths[round]} signals</p>
    <div class="memory-grid" aria-labelledby="memory-round"></div>`;
  const grid = objectContent.querySelector('.memory-grid');
  memoryKeys.forEach(({ name, symbol, color }, index) => {
    const button = makeButton(symbol + ' ' + name, () => pressMemory(index));
    button.className = 'memory-key ' + color;
    button.disabled = mode !== 'input';
    grid.append(button);
  });
  const replay = makeButton(mode === 'retry' ? 'Retry round' : mode === 'ready' ? 'Play sequence' : 'Replay sequence', playMemory);
  replay.disabled = mode === 'playing';
  objectContent.append(replay);
  objectStatus(mode === 'input' ? `Repeat the sequence · ${entered} / ${roundLengths[round]}` : message);
}

function playMemory() {
  stopMemoryPlayback();
  const memory = state.memory;
  const sequence = memoryPattern.slice(0, roundLengths[memory.round]);
  memory.mode = 'playing';
  renderMemory('Watch the signals.');
  const buttons = [...objectContent.querySelectorAll('.memory-key')];
  let index = 0;

  // One pending timeout makes a close or restart cancel the entire playback.
  function flash() {
    if (!objectDialog.open || activeObject !== 'memory' || state.memory !== memory) return;
    if (index === sequence.length) {
      memoryTimer = null;
      memory.mode = 'input';
      renderMemory();
      return;
    }
    const key = sequence[index++];
    buttons[key].classList.add('lit');
    audio.memory(key, true);
    objectStatus(`Signal ${index} · ${memoryKeys[key].name}`);
    memoryTimer = setTimeout(() => {
      buttons[key].classList.remove('lit');
      memoryTimer = setTimeout(flash, 280);
    }, 700);
  }
  memoryTimer = setTimeout(flash, 300);
}

function pressMemory(index) {
  const memory = state.memory;
  if (memory.mode !== 'input') return;
  audio.memory(index, false);
  if (index !== memoryPattern[memory.entered]) {
    audio.play('answerFail', .16);
    stopMemoryPlayback();
    memory.mode = 'retry';
    renderMemory('Signal mismatch. Retry the same round.');
    objectContent.querySelector(':scope > button').focus();
    return;
  }
  memory.entered++;
  if (memory.entered < roundLengths[memory.round]) {
    objectStatus(`Repeat the sequence · ${memory.entered} / ${roundLengths[memory.round]}`);
    return;
  }
  stopMemoryPlayback();
  if (memory.round === roundLengths.length - 1) {
    solve('memory');
    return;
  }
  memory.round++;
  renderMemory('Round accepted. Play the next sequence.');
  objectContent.querySelector(':scope > button').focus();
}

const puzzleRenderers = { identity: renderIdentity, terminal: renderTerminal, cipher: renderCipher, memory: renderMemory };

function renderPuzzle(id) {
  objectContent.replaceChildren();
  objectStatus('');
  renderHints(id);
  const { slot, digit } = puzzles[id];
  if (state.solved.has(id)) {
    objectContent.innerHTML = `<div class="record"><span>Fragment ${slot} recorded</span><strong>${digit}</strong></div>`;
    return;
  }
  puzzleRenderers[id]();
}

function openObject(id, fromInventory = false) {
  stopDrag();
  devices?.hover(null);
  showDeviceFeedback('');
  stopMemoryPlayback();
  activeObject = id;
  const puzzle = puzzles[id];
  if (!puzzle) audio.play('inspectOpen');
  const location = locations.find((entry) => entry.id === id);
  byId('object-label').textContent = puzzle ? 'Security puzzle / Fragment 0' + puzzle.slot
    : fromInventory ? 'Room 401 / Inventory' : 'Room 401 / ' + location.title;
  byId('object-title').textContent = puzzle ? location.title : items[id].title;
  if (puzzle) renderPuzzle(id);
  else {
    objectStatus('');
    renderHints(id);
    renderItem(id);
  }
  if (!objectDialog.open) objectDialog.showModal();
  else objectDialog.querySelector('[method="dialog"] button').focus();
}

function closeObject(event) {
  event.preventDefault();
  if (items[activeObject]) audio.play('inspectClose');
  stopMemoryPlayback();
  activeObject = null;
  objectDialog.close();
}

function renderCode(message = '') {
  byId('code-display').textContent = [...state.code.padEnd(4, '·')].join(' ');
  byId('keypad-status').textContent = message;
  if (deviceView) showDeviceFeedback(message || 'Enter the four-digit override code.');
}

function keypadGuidance() {
  return state.solved.size < orderedPuzzles.length
    ? 'Exit sealed. Recover all four fragments before submitting a code.' : '';
}

function openKeypad() {
  stopDrag();
  if (!deviceView) state.code = '';
  renderCode(keypadGuidance());
  keypad.showModal();
}

function pressKey(key) {
  audio.play(key === 'Clear' || key === '⌫' ? 'erase' : 'key');
  exitSignal = 'locked';
  if (key === 'Clear') state.code = '';
  else if (key === '⌫') state.code = state.code.slice(0, -1);
  else if (state.code.length < 4) state.code += key;
  renderCode(keypadGuidance());
}

function unlock() {
  if (state.phase !== 'playing') return;
  audio.play('key');
  const guidance = keypadGuidance();
  if (guidance) {
    exitSignal = 'locked';
    renderCode(guidance);
    return;
  }
  if (state.code.length !== 4) {
    exitSignal = 'short';
    renderCode('Enter all four digits.');
    return;
  }
  if (state.code !== orderedPuzzles.map(([, puzzle]) => puzzle.digit).join('')) {
    state.attempts++;
    state.code = '';
    exitSignal = 'denied';
    exitSignalAt = performance.now();
    audio.cancel('denied');
    audio.play('denied');
    animateAtmosphere('denied');
    renderCode('Access denied. Check the fragment order and try again.');
    return;
  }
  state.phase = 'won';
  exitSignal = 'accepted';
  exitSignalAt = performance.now();
  audio.setPlaying(false);
  audio.play('granted', .07);
  audio.play('door', .42);
  audio.play('victory', .83);
  const elapsed = timeLabel(performance.now() - state.startTime);
  byId('timer').textContent = elapsed;
  byId('completion-time').textContent = elapsed;
  byId('completion-puzzles').textContent = state.solved.size + ' / ' + orderedPuzzles.length;
  byId('completion-hints').textContent = state.hintsUsed;
  byId('completion-attempts').textContent = state.attempts;
  byId('lock-state').textContent = '● Exit unlocked';
  byId('lock-state').classList.add('unlocked');
  keypad.close();
  showDeviceFeedback('Override accepted. Exit unlocked.');
  byId('device-controls').hidden = true;
  animateAtmosphere('accepted');
  const showVictory = () => {
    leaveKeypadView(false);
    showDeviceFeedback('');
    victory.showModal();
  };
  if (reducedMotion.matches) showVictory();
  else victoryTimer = setTimeout(showVictory, 830);
}

function animateAtmosphere(signal) {
  roomEffect?.cancel();
  if (reducedMotion.matches) return;
  atmosphere.dataset.signal = signal;
  roomEffect = atmosphere.animate?.([{ opacity: 0 }, { opacity: .75, offset: .23 }, { opacity: 0 }], {
    duration: signal === 'denied' ? 850 : 1000, easing: 'ease-in-out'
  });
}

function showDeviceFeedback(message) {
  if (feedback.textContent !== message) feedback.textContent = message;
  feedback.hidden = !message;
}

function presentCard() {
  if (scanInProgress) return;
  const inTerminal = objectDialog.open && activeObject === 'terminal';
  const notify = inTerminal ? objectStatus : showDeviceFeedback;
  if (state.authenticated) {
    notify('Card accepted. Open the lecture display to continue.');
    return;
  }
  if (state.selected !== 'card' || !state.inventory.has('card')) {
    audio.play('authFail');
    notify(state.inventory.has('card') ? 'Select the staff access card from inventory.' : 'Find the staff access card at the window station.');
    return;
  }
  notify('Scanning staff access card…');
  audio.play('scan');
  scanInProgress = true;
  devices.beginScan(() => {
    scanInProgress = false;
    state.authenticated = true;
    audio.play('authOK');
    if (objectDialog.open && activeObject === 'terminal') {
      renderPuzzle('terminal');
      byId('answer-input').focus();
    } else if (!objectDialog.open && !keypad.open && !deviceView) {
      showDeviceFeedback('Card accepted. Open the lecture display to continue.');
    }
  });
}

function focusKeypad(point) {
  if (deviceView) return;
  stopDrag();
  devices.hover(null);
  deviceView = { yaw, pitch, fov: room.camera.fov };
  yaw = Math.atan2(-point.x, -point.z);
  pitch = Math.asin(point.y / point.length());
  state.code = '';
  exitSignal = 'locked';
  room.classList.add('device-focused');
  byId('device-controls').hidden = false;
  updateFocusProjection();
  applyView();
  projectMarkers();
  renderCode(keypadGuidance());
  byId('leave-device').focus();
}

function updateFocusProjection() {
  if (!deviceView) return;
  const aspect = room.clientWidth / room.clientHeight;
  // Keep the complete keypad in frame on narrow portrait screens.
  room.camera.fov = Math.max(12, 2 * Math.atan(.62 / (2 * deviceLayout.exit.radius * aspect)) * 180 / Math.PI);
  room.camera.updateProjectionMatrix();
}

function leaveKeypadView(restoreFocus = true) {
  if (!deviceView) return;
  ({ yaw, pitch } = deviceView);
  room.camera.fov = deviceView.fov;
  room.camera.updateProjectionMatrix();
  deviceView = null;
  room.classList.remove('device-focused');
  byId('device-controls').hidden = true;
  showDeviceFeedback('');
  devices.hover(null);
  applyView();
  projectMarkers();
  if (restoreFocus) markers.find(({ id }) => id === 'exit').button.focus({ preventScroll: true });
}

function useKey(key) {
  if (key === 'Submit') unlock();
  else pressKey(key);
}

function bindAudioSettings() {
  const channels = ['master', 'ambient', 'effects'];
  function render() {
    for (const channel of channels) {
      byId(channel + '-volume').value = audio.settings[channel];
      byId(channel + '-level').textContent = audio.settings[channel] + '%';
    }
    byId('mute-audio').checked = audio.settings.muted;
  }
  if (!audio.available) {
    byId('audio-status').textContent = 'Web Audio is unavailable in this browser. All puzzles remain playable.';
  }
  for (const channel of channels) {
    byId(channel + '-volume').addEventListener('input', (event) => {
      audio.save({ [channel]: event.target.valueAsNumber });
      render();
    });
  }
  byId('mute-audio').addEventListener('change', (event) => audio.save({ muted: event.target.checked }));
  byId('reset-audio').addEventListener('click', () => {
    audio.save();
    render();
  });
  byId('audio-settings-button').addEventListener('click', (event) => {
    if (state.phase !== 'playing') return;
    stopDrag();
    if (event.isTrusted) audio.unlock();
    render();
    audioSettings.showModal();
  });
  // A subsequent gesture can recover audio after a browser interruption.
  document.addEventListener('pointerdown', (event) => {
    if (event.isTrusted && state.phase === 'playing') audio.unlock();
  }, { passive: true });
  render();
}

function updateDevices(now) {
  const solved = state.solved.has('terminal');
  const authenticated = state.authenticated;
  const ready = state.solved.size === orderedPuzzles.length;
  const terminalColor = authenticated ? '#83f4b4' : '#ff7777';
  const exitStates = {
    locked: [ready ? 'AWAITING CODE' : 'FRAGMENTS ' + state.solved.size + '/4', ready ? '#ffcf8c' : '#ff7777'],
    short: ['ENTER FOUR DIGITS', '#ffcf8c'],
    denied: ['ACCESS DENIED', '#ff7777'],
    accepted: ['EXIT UNLOCKED', '#83f4b4']
  };
  const [exit, exitColor] = exitStates[exitSignal];
  devices.update(now, {
    digits: [...state.code.padEnd(4, '·')].join(' '), exit, exitColor,
    exitPulse: !reducedMotion.matches && (exitSignal === 'denied' || exitSignal === 'accepted')
      ? Math.sin(Math.PI * Math.max(0, 1 - Math.max(0, now - exitSignalAt) / 750)) : 0,
    terminalLines: solved ? ['CALIBRATION COMPLETE', 'FRAGMENT 02 RECORDED']
      : authenticated ? ['CARD ACCEPTED', '4  7  13  22  34  ?', 'SELECT TO RESPOND']
      : ['ACCESS DENIED', 'PRESENT STAFF CARD'],
    terminalColor,
    terminalBackground: solved ? '#15382d' : authenticated ? '#10313a' : '#281b24',
    reader: authenticated ? 'ACCEPTED' : state.selected === 'card' ? 'TAP TO SCAN' : 'RFID READER'
  });
}

function applyView() {
  view.object3D.rotation.set(pitch, yaw, 0, 'YXZ');
  audio.spatial(Math.sin(yaw - monitorBearing) * .66);
}

function stopDrag() {
  const pointer = drag?.id;
  drag = null;
  if (pointer !== undefined && room.hasPointerCapture(pointer)) room.releasePointerCapture(pointer);
  room.classList.remove('dragging', 'device-hover');
}

function startGame(event) {
  clearTimeout(victoryTimer);
  roomEffect?.cancel();
  audio.cancel();
  if (event?.isTrusted) audio.unlock();
  audio.setPlaying(true);
  leaveKeypadView(false);
  devices.reset();
  scanInProgress = false;
  exitSignal = 'locked';
  showDeviceFeedback('');
  stopMemoryPlayback();
  stopDrag();
  activeObject = null;
  for (const dialog of [briefing, objectDialog, keypad, audioSettings, victory]) dialog.close();
  state = newSession('playing');
  objectContent.replaceChildren();
  objectStatus('');
  renderHints(null);
  renderCode();
  updateEvidence();
  updateInventory();
  byId('timer').textContent = '00:00';
  byId('lock-state').textContent = '● Exit locked';
  byId('lock-state').classList.remove('unlocked');
  yaw = -.72;
  pitch = -.055;
  applyView();
  state.startTime = performance.now();
  projectMarkers();
}

// Three.js sphere UVs, with the X axis mirrored to match the inward panorama.
function panoramaPoint(u, v, radius) {
  const azimuth = u * 2 * Math.PI;
  const polar = v * Math.PI;
  return new AFRAME.THREE.Vector3(
    radius * Math.cos(azimuth) * Math.sin(polar),
    radius * Math.cos(polar),
    radius * Math.sin(azimuth) * Math.sin(polar)
  );
}

function devicePoint(location, label = false) {
  const cfg = deviceLayout[location.id];
  const anchor = location.anchor ? locations.find(({ id }) => id === location.anchor) : location;
  return panoramaPoint(anchor.u + cfg.du, anchor.v + cfg.dv + (label ? cfg.labelOffset : 0), cfg.radius);
}

function createMarker(item) {
  const isDevice = Boolean(deviceLayout[item.id]);
  const point = isDevice ? devicePoint(item, true) : panoramaPoint(item.u, item.v, 5);
  let ring;
  let entity;
  if (!isDevice) {
    entity = document.createElement('a-entity');
    entity.setAttribute('position', point);
    ring = document.createElement('a-ring');
    ring.setAttribute('radius-inner', .085);
    ring.setAttribute('radius-outer', .098);
    ring.setAttribute('material', 'shader: flat; color: #73e9ed; transparent: true; opacity: 0.72');
    const shape = document.createElement('a-' + item.shape);
    shape.setAttribute('scale', '.098 .098 .098');
    shape.setAttribute('radius', .65);
    shape.setAttribute('material', 'shader: flat; color: #73e9ed; wireframe: true');
    if (!reducedMotion.matches) {
      shape.setAttribute('animation', 'property: rotation; from: 18 0 12; to: 18 360 12; dur: 7400; loop: true; easing: linear');
      entity.setAttribute('animation__hover', 'property: scale; to: 1.22 1.22 1.22; dur: 150; startEvents: highlight');
      entity.setAttribute('animation__rest', 'property: scale; to: 1 1 1; dur: 150; startEvents: restore');
    }
    entity.append(ring, shape);
    room.append(entity);
    const { Matrix4, Vector3 } = AFRAME.THREE;
    entity.object3D.quaternion.setFromRotationMatrix(new Matrix4().lookAt(new Vector3(), point, new Vector3(0, 1, 0)));
  }

  const button = document.createElement('button');
  button.className = ['hotspot', isDevice && 'device-label', item.id === 'exit' && 'exit'].filter(Boolean).join(' ');
  button.type = 'button';
  button.hidden = true;
  const label = document.createElement('span');
  label.className = 'hotspot-label';
  label.textContent = item.title;
  button.append(label);
  button.addEventListener('click', () => {
    if (state.phase !== 'playing') return;
    if (item.id === 'exit') focusKeypad(devicePoint(item));
    else if (item.id === 'reader') presentCard();
    else openObject(item.id);
  });
  if (entity) {
    const mark = (active) => {
      if (reducedMotion.matches) entity.setAttribute('scale', active ? '1.22 1.22 1.22' : '1 1 1');
      else entity.emit(active ? 'highlight' : 'restore', null, false);
    };
    button.addEventListener('pointerenter', () => mark(true));
    button.addEventListener('pointerleave', () => mark(false));
    button.addEventListener('focus', () => mark(true));
    button.addEventListener('blur', () => mark(false));
  }
  byId('hotspots').append(button);
  return { id: item.id, point, button, ring };
}


// Project the labels from the same points as the 3D markers for crisp text
// and mouse targets that stay aligned as the player looks around.
function projectMarkers() {
  const camera = room.camera;
  camera.updateWorldMatrix(true, false);
  const width = room.clientWidth;
  const height = room.clientHeight;
  for (const { point, button } of markers) {
    const projected = point.clone().project(camera);
    const x = (projected.x + 1) * width / 2;
    const y = (1 - projected.y) * height / 2;
    const visible = projected.z >= -1 && projected.z <= 1 && x >= 18 && x <= width - 18 && y >= 18 && y <= height - 18;
    button.hidden = !visible || Boolean(deviceView);
    if (!button.hidden) {
      const flip = x + button.offsetWidth > width - 10;
      button.classList.toggle('flip', flip);
      const left = button.classList.contains('device-label')
        ? Math.max(8, Math.min(width - button.offsetWidth - 8, x - button.offsetWidth / 2))
        : x - (flip ? button.offsetWidth - 19 : 19);
      button.style.transform = 'translate(' + left + 'px, ' + (y - button.offsetHeight / 2) + 'px)';
    }
  }
}

function initializeApp() {
  briefing.showModal();
  if (!window.AFRAME) {
    byId('loading').textContent = 'A-Frame could not load. Check your connection and reload this page.';
    return;
  }
  bindAudioSettings();

  for (const key of keypadKeys.filter((value) => value !== 'Submit')) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = key;
    if (key === '⌫') button.setAttribute('aria-label', 'Delete last digit');
    button.addEventListener('click', () => pressKey(key));
    byId('keys').append(button);
  }
  byId('next-hint').addEventListener('click', () => {
    const id = activeObject;
    if (!puzzles[id] || state.solved.has(id)) return;
    const shown = state.hints[id] || 0;
    if (shown >= puzzles[id].hints.length) return;
    state.hints[id] = shown + 1;
    state.hintsUsed++;
    audio.play('hint');
    renderHints(id);
    if (byId('next-hint').hidden) objectDialog.querySelector('[method="dialog"] button').focus();
  });
  objectDialog.addEventListener('close', () => {
    if (objectDialog.open) return;
    stopMemoryPlayback();
    activeObject = null;
  });
  objectDialog.querySelector('[method="dialog"]').addEventListener('submit', closeObject);
  objectDialog.addEventListener('cancel', closeObject);
  keypad.addEventListener('keydown', (event) => {
    if (/^[0-9]$/.test(event.key)) pressKey(event.key);
    else if (event.key === 'Backspace') pressKey('⌫');
    else return;
    event.preventDefault();
  });
  byId('submit-code').addEventListener('click', unlock);
  byId('start').addEventListener('click', startGame);
  byId('restart').addEventListener('click', startGame);
  for (const dialog of [briefing, victory]) {
    dialog.addEventListener('cancel', (event) => event.preventDefault());
  }

  function worldMode() {
    if (state.phase !== 'playing' || objectDialog.open || keypad.open || audioSettings.open) return null;
    return deviceView ? 'keypad' : 'room';
  }

  room.addEventListener('pointerdown', (event) => {
    if (!worldMode() || event.button !== 0 || drag) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, distance: 0 };
    room.setPointerCapture(event.pointerId);
  });
  room.addEventListener('pointermove', (event) => {
    const mode = worldMode();
    if (!mode) return;
    if (drag?.id !== event.pointerId) {
      if (!drag) {
        const target = devices.pick(event.clientX, event.clientY, mode);
        devices.hover(target);
        room.classList.toggle('device-hover', Boolean(target));
      }
      return;
    }
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    drag.distance += Math.hypot(dx, dy);
    drag.x = event.clientX;
    drag.y = event.clientY;
    if (drag.distance < 5 || deviceView) return;
    room.classList.add('dragging');
    devices.hover(null);
    showDeviceFeedback('');
    yaw += dx * .005;
    pitch = Math.max(-1.52, Math.min(1.52, pitch + dy * .005));
    applyView();
  });
  room.addEventListener('pointerup', (event) => {
    if (drag?.id !== event.pointerId) return;
    const mode = worldMode();
    const tap = drag.distance + Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 5;
    stopDrag();
    if (tap && mode) devices.activate(devices.pick(event.clientX, event.clientY, mode));
  });
  room.addEventListener('lostpointercapture', (event) => {
    if (drag?.id === event.pointerId) stopDrag();
  });
  room.addEventListener('pointerleave', () => {
    devices?.hover(null);
    room.classList.remove('device-hover');
  });
  byId('leave-device').addEventListener('click', () => leaveKeypadView());
  byId('fallback-keypad').addEventListener('click', openKeypad);
  window.addEventListener('resize', updateFocusProjection);
  document.addEventListener('keydown', (event) => {
    if (!deviceView || keypad.open || state.phase !== 'playing' || event.defaultPrevented) return;
    if (event.key === 'Escape') leaveKeypadView();
    else if (event.key === 'Backspace') useKey('⌫');
    else if (/^[0-9]$/.test(event.key)) useKey(event.key);
    else return;
    event.preventDefault();
  });


  const initialize = () => {
    const panorama = byId('panorama');
    if (!panorama.naturalWidth) {
      byId('loading').textContent = 'The classroom photo could not load. Check assets/401.jpg and reload.';
      return;
    }
    const anchors = Object.fromEntries(locations.filter(({ id }) => deviceLayout[id])
      .map((location) => [location.id, devicePoint(location)]));
    monitorBearing = Math.atan2(-anchors.terminal.x, -anchors.terminal.z);
    devices = createDevices(room, anchors, {
      focus: () => focusKeypad(anchors.exit),
      terminal: () => openObject('terminal'),
      reader: presentCard,
      key: useKey
    }, reducedMotion);
    locations.forEach((location) => markers.push(createMarker(location)));
    yaw = -.72;
    pitch = -.055;
    applyView();
    byId('loading').hidden = true;
    byId('start').disabled = false;
    byId('start').focus();
    function frame(now) {
      if (state.phase === 'playing') {
        const elapsed = timeLabel(Math.max(0, now - state.startTime));
        if (byId('timer').textContent !== elapsed) byId('timer').textContent = elapsed;
      }
      updateDevices(now);
      projectMarkers();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  };
  if (room.hasLoaded) initialize();
  else room.addEventListener('loaded', initialize, { once: true });
}

initializeApp();
