'use strict';

const byId = (id) => document.getElementById(id);
const room = byId('room');
const view = byId('view');
const briefing = byId('briefing');
const clueDialog = byId('clue-dialog');
const keypad = byId('keypad');
const victory = byId('victory');
const slots = [...byId('clue-slots').children];

const clues = [
  { title: 'Lecture display', digit: '7', u: .831, v: .464, shape: 'box',
    image: 'maintenance.png', description: 'A maintenance memo tucked behind the display identifies the first override digit.' },
  { title: 'Window station', digit: '3', u: .241, v: .460, shape: 'octahedron',
    image: 'access-card.png', description: 'An access card is clipped to the window frame. Its backup table lists the second digit.' },
  { title: 'Conference table', digit: '1', u: .432, v: .759, shape: 'dodecahedron',
    image: 'register.png', description: 'A paper register beside the table socket lists the third digit under today’s room check.' },
  { title: 'Storage cabinet', digit: '9', u: .621, v: .492, shape: 'icosahedron',
    image: 'security-tag.png', description: 'Security left a numbered seal on the storage cabinet. It carries the final digit.' }
];
const exit = { title: 'Exit keypad', u: .902, v: .475 };
const expectedCode = clues.map(({ digit }) => digit).join('');
const collected = new Set();
const markers = [];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

let phase = 'briefing';
let startTime = 0;
let code = '';
let yaw = 0;
let pitch = 0;
let drag = null;

function timeLabel(ms) {
  const seconds = Math.floor(ms / 1000);
  return [Math.floor(seconds / 60), seconds % 60].map((part) => String(part).padStart(2, '0')).join(':');
}

function updateEvidence() {
  clues.forEach(({ digit }, index) => {
    const found = collected.has(index);
    slots[index].classList.toggle('found', found);
    slots[index].querySelector('strong').textContent = found ? digit : '–';
    markers[index].button.classList.toggle('collected', found);
    markers[index].button.setAttribute('aria-label', found ? clues[index].title + ', collected' : clues[index].title);
    markers[index].ring.setAttribute('material', 'color', found ? '#b7e7cd' : '#73e9ed');
  });
  byId('progress').textContent = collected.size + ' / ' + clues.length;
}

function inspectClue(index) {
  const clue = clues[index];
  const alreadyFound = collected.has(index);
  collected.add(index);
  updateEvidence();
  const slot = String(index + 1).padStart(2, '0');
  byId('clue-index').textContent = 'Evidence / Record ' + slot;
  byId('clue-title').textContent = clue.title;
  byId('clue-image').src = 'assets/' + clue.image;
  byId('clue-description').textContent = clue.description;
  byId('clue-status').textContent = (alreadyFound ? 'Already recorded in slot ' : 'Added to slot ') + slot;
  byId('clue-digit').textContent = clue.digit;
  clueDialog.showModal();
}

function renderCode(message = '') {
  byId('code-display').textContent = [...code.padEnd(4, '·')].join(' ');
  byId('keypad-status').textContent = message;
}

function openKeypad() {
  code = '';
  renderCode();
  keypad.showModal();
}

function pressKey(key) {
  if (key === 'Clear') code = '';
  else if (key === '⌫') code = code.slice(0, -1);
  else if (code.length < 4) code += key;
  renderCode();
}

function unlock() {
  if (phase !== 'playing') return;
  if (code.length !== 4) {
    renderCode('Enter all four digits.');
    return;
  }
  if (code !== expectedCode) {
    code = '';
    renderCode('Access denied. Check the evidence log and try again.');
    return;
  }
  phase = 'won';
  const elapsed = timeLabel(performance.now() - startTime);
  byId('timer').textContent = elapsed;
  byId('completion-time').textContent = elapsed;
  byId('lock-state').textContent = '● Exit unlocked';
  byId('lock-state').classList.add('unlocked');
  keypad.close();
  victory.showModal();
}

function applyView() {
  view.object3D.rotation.set(pitch, yaw, 0, 'YXZ');
}

function startGame() {
  collected.clear();
  code = '';
  renderCode();
  updateEvidence();
  byId('timer').textContent = '00:00';
  byId('lock-state').textContent = '● Exit locked';
  byId('lock-state').classList.remove('unlocked');
  yaw = -.72;
  pitch = -.055;
  applyView();
  startTime = performance.now();
  phase = 'playing';
  briefing.close();
  victory.close();
  // Restore a useful keyboard starting point after closing the modal.
  projectMarkers();
  markers[0].button.focus({ preventScroll: true });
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

function createKeypadModel() {
  const model = document.createElement('a-entity');
  const housing = document.createElement('a-box');
  housing.setAttribute('scale', '.135 .17 .04');
  housing.setAttribute('material', 'shader: flat; color: #172630');
  model.append(housing);
  for (let index = 0; index < 12; index++) {
    const key = document.createElement('a-box');
    key.setAttribute('position', {
      x: (index % 3 - 1) * .033,
      y: (.5 - Math.floor(index / 3)) * .032,
      z: .025
    });
    key.setAttribute('scale', '.021 .021 .012');
    key.setAttribute('material', 'shader: flat; color: #ffcf8c');
    model.append(key);
  }
  return model;
}

function createMarker(item, index) {
  const isExit = item === exit;
  const color = isExit ? '#ffcf8c' : '#73e9ed';
  const point = panoramaPoint(item.u, item.v, 5);
  const entity = document.createElement('a-entity');
  const ring = document.createElement('a-ring');
  ring.setAttribute('radius-inner', .095);
  ring.setAttribute('radius-outer', .108);
  ring.setAttribute('material', 'shader: flat; color: ' + color + '; transparent: true; opacity: 0.85');
  if (!reducedMotion.matches) {
    ring.setAttribute('animation', 'property: material.opacity; from: 0.45; to: 0.95; dur: 1350; dir: alternate; loop: true; easing: easeInOutSine');
  }
  const shape = isExit ? createKeypadModel() : document.createElement('a-' + item.shape);
  if (!isExit) {
    shape.setAttribute('scale', '.105 .105 .105');
    shape.setAttribute('radius', .65);
    shape.setAttribute('material', 'shader: flat; color: ' + color + '; wireframe: true');
    if (!reducedMotion.matches) {
      shape.setAttribute('animation', 'property: rotation; from: 18 0 12; to: 18 360 12; dur: 6200; loop: true; easing: linear');
    }
  }
  entity.setAttribute('position', point);
  entity.append(ring, shape);
  room.append(entity);
  // Aim the front of the marker at the camera before A-Frame applies position.
  const { Matrix4, Vector3 } = AFRAME.THREE;
  const orientation = new Matrix4().lookAt(new Vector3(), point, new Vector3(0, 1, 0));
  entity.object3D.quaternion.setFromRotationMatrix(orientation);

  const button = document.createElement('button');
  button.className = isExit ? 'hotspot exit' : 'hotspot';
  button.type = 'button';
  button.hidden = true;
  const label = document.createElement('span');
  label.className = 'hotspot-label';
  label.textContent = item.title;
  button.append(label);
  button.addEventListener('click', () => {
    if (phase !== 'playing') return;
    if (isExit) openKeypad();
    else inspectClue(index);
  });
  const highlight = () => entity.setAttribute('scale', '1.18 1.18 1.18');
  const restore = () => entity.setAttribute('scale', '1 1 1');
  button.addEventListener('pointerenter', highlight);
  button.addEventListener('pointerleave', restore);
  button.addEventListener('focus', highlight);
  button.addEventListener('blur', restore);
  byId('hotspots').append(button);
  return { point, button, ring };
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
    button.hidden = !visible;
    if (visible) {
      const flip = x + button.offsetWidth > width - 10;
      button.classList.toggle('flip', flip);
      const left = x - (flip ? button.offsetWidth - 19 : 19);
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

  for (const key of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Clear', '0', '⌫']) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = key;
    if (key === '⌫') button.setAttribute('aria-label', 'Delete last digit');
    button.addEventListener('click', () => pressKey(key));
    byId('keys').append(button);
  }
  byId('submit-code').addEventListener('click', unlock);
  byId('start').addEventListener('click', startGame);
  byId('restart').addEventListener('click', startGame);
  for (const dialog of [briefing, victory]) {
    dialog.addEventListener('cancel', (event) => event.preventDefault());
  }

  const canvasDragStart = (event) => {
    if (phase !== 'playing' || event.button !== 0 || drag) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    room.setPointerCapture(event.pointerId);
    room.classList.add('dragging');
  };
  room.addEventListener('pointerdown', canvasDragStart);
  room.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    yaw += (event.clientX - drag.x) * .005;
    pitch = Math.max(-1.52, Math.min(1.52, pitch + (event.clientY - drag.y) * .005));
    drag.x = event.clientX;
    drag.y = event.clientY;
    applyView();
  });
  room.addEventListener('lostpointercapture', () => {
    drag = null;
    room.classList.remove('dragging');
  });

  const initialize = () => {
    const panorama = byId('panorama');
    if (!panorama.naturalWidth) {
      byId('loading').textContent = 'The classroom photo could not load. Check assets/401.jpg and reload.';
      return;
    }
    clues.forEach((clue, index) => markers.push(createMarker(clue, index)));
    markers.push(createMarker(exit));
    yaw = -.72;
    pitch = -.055;
    applyView();
    byId('loading').hidden = true;
    byId('start').disabled = false;
    byId('start').focus();
    function frame(now) {
      if (phase === 'playing') {
        const elapsed = timeLabel(Math.max(0, now - startTime));
        if (byId('timer').textContent !== elapsed) byId('timer').textContent = elapsed;
      }
      projectMarkers();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  };
  if (room.hasLoaded) initialize();
  else room.addEventListener('loaded', initialize, { once: true });
}

initializeApp();
