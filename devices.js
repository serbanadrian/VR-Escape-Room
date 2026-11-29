'use strict';

// Positions are offsets from each location's panorama anchor. Tilts are local
// degrees after facing the panorama origin. Scale is relative to the base model.
const deviceLayout = {
  exit: { du: 0, dv: 0, radius: 5, tilt: [0, -8, 0], scale: 1, labelOffset: .034 },
  terminal: { du: 0, dv: 0, radius: 5, tilt: [0, -12, 1], scale: 1, labelOffset: -.043 },
  reader: { du: .023, dv: .042, radius: 5, tilt: [-12, -8, 0], scale: 1, labelOffset: .017 }
};
const keypadKeys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Clear', '0', '⌫', 'Submit'];

function createDevices(scene, anchors, actions, motion) {
  const { CanvasTexture, Euler, Matrix4, Quaternion, Raycaster, Vector2, Vector3, SRGBColorSpace } = AFRAME.THREE;
  const ray = new Raycaster();
  const pointer = new Vector2();
  const controls = [];
  const colors = { case: '#263744', trim: '#456270', screen: '#0c202a', key: '#304957', hover: '#49778a',
    cyan: '#92f3fa', red: '#ff7777', green: '#83f4b4', amber: '#ffcf8c' };
  let pointed = null;
  let scan = null;

  function primitive(parent, tag, attrs) {
    const element = document.createElement(tag);
    for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value);
    parent.append(element);
    return element;
  }

  function box(parent, x, y, z, width, height, depth, color) {
    return primitive(parent, 'a-box', {
      position: { x, y, z }, width, height, depth, material: 'shader: flat; color: ' + color
    });
  }

  function face(parent, x, y, z, width, height, pixels = 512, animate = false) {
    const canvas = document.createElement('canvas');
    canvas.width = pixels;
    canvas.height = Math.round(pixels * height / width);
    const context = canvas.getContext('2d');
    const plane = primitive(parent, 'a-plane', { position: { x, y, z }, width, height });
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    const install = () => {
      const mesh = plane.getObject3D('mesh');
      mesh.material.map = texture;
      mesh.material.needsUpdate = true;
    };
    plane.setAttribute('material', 'shader: flat; color: #fff');
    if (animate && !motion.matches) {
      plane.setAttribute('animation', 'property: scale; from: .96 .93 1; to: 1 1 1; dur: 210; startEvents: screenchange');
    }
    if (plane.hasLoaded) install();
    else plane.addEventListener('loaded', install, { once: true });
    let previous;
    return (lines, ink = colors.cyan, background = colors.screen) => {
      const signature = [lines, ink, background].join('|');
      if (signature === previous) return;
      previous = signature;
      context.fillStyle = background;
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = ink;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.font = '700 ' + (canvas.height / (lines.length + .5) * .66) + 'px monospace';
      lines.forEach((line, i) => context.fillText(line, canvas.width / 2, canvas.height * (i + .5) / lines.length, canvas.width * .92));
      texture.needsUpdate = true;
      if (animate && !motion.matches) plane.emit('screenchange', null, false);
    };
  }

  function mount(id) {
    const cfg = deviceLayout[id];
    const point = anchors[id];
    const root = primitive(scene, 'a-entity', { id: 'device-' + id, position: point,
      scale: { x: cfg.scale, y: cfg.scale, z: cfg.scale } });
    const rotation = new Matrix4().lookAt(new Vector3(), point, new Vector3(0, 1, 0));
    root.object3D.quaternion.setFromRotationMatrix(rotation).multiply(
      new Quaternion().setFromEuler(new Euler(...cfg.tilt.map((degrees) => degrees * Math.PI / 180)))
    );
    return root;
  }

  function target(entity, color, action, options = {}) {
    controls.push({ entity, color, action, ...options, pressedAt: -Infinity });
  }

  const exit = mount('exit');
  const exitBody = box(exit, 0, 0, 0, .46, .64, .065, colors.case);
  target(exitBody, colors.case, actions.focus, { mode: 'room' });
  box(exit, 0, 0, .033, .43, .61, .018, colors.trim);
  const exitScreen = face(exit, 0, .191, .047, .392, .145);
  const exitRed = box(exit, .127, .284, .047, .034, .017, .012, colors.red);
  const exitGreen = box(exit, .176, .284, .047, .034, .017, .012, '#294a40');

  keypadKeys.forEach((key, index) => {
    const wide = key === 'Submit';
    const x = wide ? 0 : (index % 3 - 1) * .133;
    const y = .072 - Math.floor(index / 3) * .071;
    const width = wide ? .388 : .122;
    const ink = wide ? colors.green : colors.cyan;
    const base = wide ? '#25473d' : colors.key;
    const cap = primitive(exit, 'a-entity', { position: { x, y, z: .05 } });
    const keyBox = box(cap, 0, 0, 0, width, .060, .026, base);
    keyBox.dataset.key = key;
    const draw = face(cap, 0, 0, .014, width * .95, .052, 256);
    const highlight = (background) => draw([key === '⌫' ? 'DEL' : key.toUpperCase()], ink, background);
    highlight(base);
    target(keyBox, base, () => actions.key(key), { cap, mode: 'keypad', highlight });
  });

  const terminal = mount('terminal');
  const monitor = box(terminal, 0, 0, 0, .71, .37, .044, colors.case);
  const terminalScreen = face(terminal, 0, 0, .025, .676, .334, 512, true);
  target(monitor, colors.case, actions.terminal, { mode: 'room' });

  const reader = mount('reader');
  const readerBody = box(reader, 0, 0, 0, .239, .155, .044, colors.case);
  target(readerBody, colors.case, actions.reader, { mode: 'room' });
  const readerScreen = face(reader, 0, -.011, .025, .205, .094, 256);
  const readerRed = box(reader, .050, .062, .025, .026, .012, .01, colors.red);
  const readerGreen = box(reader, .084, .062, .025, .026, .012, .01, '#294a40');
  const card = primitive(reader, 'a-plane', { visible: false, width: .24, height: .24,
    material: 'shader: flat; src: #card-texture; transparent: true; alphaTest: 0.05; side: double' });

  function beginScan(done) {
    if (scan) return;
    scan = { start: performance.now(), done };
    card.setAttribute('visible', true);
    card.object3D.position.set(-.19, .112, .19);
  }

  function tint(entity, color) {
    if (entity.dataset.tint === color) return;
    entity.dataset.tint = color;
    entity.setAttribute('material', 'color', color);
  }

  function hover(control) {
    if (pointed === control) return;
    if (pointed) {
      tint(pointed.entity, pointed.color);
      pointed.highlight?.(pointed.color);
    }
    pointed = control;
    if (pointed) {
      tint(pointed.entity, colors.hover);
      pointed.highlight?.(colors.hover);
    }
  }

  function pick(clientX, clientY, mode) {
    const rect = scene.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    pointer.set((clientX - rect.left) / rect.width * 2 - 1, 1 - (clientY - rect.top) / rect.height * 2);
    scene.camera.updateWorldMatrix(true, false);
    ray.setFromCamera(pointer, scene.camera);
    const eligible = controls.filter((control) => control.mode === mode && control.entity.getObject3D('mesh'));
    const meshes = eligible.map(({ entity }) => {
      const mesh = entity.getObject3D('mesh');
      mesh.updateWorldMatrix(true, false);
      return mesh;
    });
    const hit = ray.intersectObjects(meshes, false)[0];
    return hit ? eligible[meshes.indexOf(hit.object)] : null;
  }

  function activate(control) {
    if (!control) return;
    control.pressedAt = performance.now();
    control.action();
  }

  function update(now, status) {
    exitScreen([status.digits, status.exit], status.exitColor);
    const unlocked = status.exitColor === colors.green;
    tint(exitRed, unlocked ? '#542e37' : status.exitColor);
    tint(exitGreen, unlocked ? colors.green : '#294a40');
    exitRed.object3D.scale.setScalar(unlocked ? 1 : 1 + status.exitPulse * .36);
    exitGreen.object3D.scale.setScalar(unlocked ? 1 + status.exitPulse * .36 : 1);
    terminalScreen(status.terminalLines, status.terminalColor, status.terminalBackground);
    readerScreen([scan ? 'SCANNING' : status.reader], scan ? colors.amber : status.terminalColor);
    const accepted = status.terminalColor === colors.green;
    tint(readerRed, accepted ? '#542e37' : scan ? colors.amber : colors.red);
    tint(readerGreen, accepted ? colors.green : '#294a40');
    if (scan) {
      const fraction = Math.min(1, (now - scan.start) / (motion.matches ? 80 : 520));
      const remaining = 1 - Math.max(0, fraction);
      card.object3D.position.set(-.19 * remaining, .112 * remaining, .036 + .154 * remaining);
      if (fraction === 1) {
        const { done } = scan;
        scan = null;
        card.setAttribute('visible', false);
        done();
      }
    }
    for (const control of controls) {
      if (control.cap) control.cap.object3D.position.z = .05 - .016 * (
        motion.matches ? 0 : Math.max(0, 1 - (now - control.pressedAt) / 155)
      );
    }
  }

  function reset() {
    scan = null;
    card.setAttribute('visible', false);
    hover(null);
    for (const control of controls) control.pressedAt = -Infinity;
  }

  return { pick, hover, activate, update, beginScan, reset };
}

function addInspection(container, item) {
  const stage = document.createElement('div');
  stage.className = 'inspection-stage';
  stage.setAttribute('aria-label', 'Drag the illustration to rotate it');
  const image = document.createElement('img');
  image.src = 'assets/' + item.image;
  image.alt = item.title;
  image.draggable = false;
  stage.append(image);

  const tools = document.createElement('div');
  tools.className = 'inspection-tools';
  tools.innerHTML = '<label>Zoom <input type="range" min="100" max="175" value="100"></label>' +
    '<button type="button">Reset orientation</button>';
  const zoom = tools.querySelector('input');
  let x = 0;
  let y = 0;
  let pointer = null;

  function render() {
    image.style.transform = 'rotateX(' + x + 'deg) rotateY(' + y + 'deg) scale(' + zoom.value / 100 + ')';
  }
  stage.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || pointer) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointermove', (event) => {
    if (event.pointerId !== pointer?.id) return;
    x = Math.max(-70, Math.min(70, x - (event.clientY - pointer.y) * .55));
    y = (y + (event.clientX - pointer.x) * .65) % 360;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    render();
  });
  stage.addEventListener('lostpointercapture', () => { pointer = null; });
  zoom.addEventListener('input', render);
  tools.querySelector('button').addEventListener('click', () => {
    x = 0;
    y = 0;
    zoom.value = '100';
    render();
  });
  container.prepend(stage, tools);
}
