'use strict';

const gameModes = {
  classic: { label: 'Classic', rounds: [3, 4, 5], flash: 700, gap: 280, multiplier: 1, hints: Infinity },
  easy: { label: 'Easy', rounds: [3, 4, 5], flash: 900, gap: 350, multiplier: 1, hints: Infinity },
  normal: { label: 'Normal', rounds: [4, 5, 6], flash: 700, gap: 280, multiplier: 1.5, hints: Infinity },
  hard: { label: 'Hard', rounds: [5, 6, 8], flash: 540, gap: 230, multiplier: 2, hints: 3 }
};

const memoryKeys = [
  { name: 'Circle', symbol: '●', color: 'red' },
  { name: 'Triangle', symbol: '▲', color: 'blue' },
  { name: 'Square', symbol: '■', color: 'green' },
  { name: 'Diamond', symbol: '◆', color: 'gold' }
];

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const puzzleOrder = ['identity', 'terminal', 'cipher', 'memory'];
// Each surname has two initials so Classic can keep its same-surname decoy.
const staffNames = [
  'M. Popescu', 'A. Popescu', 'E. Stan', 'C. Stan', 'R. Marin', 'V. Marin',
  'D. Radu', 'O. Radu', 'I. Pavel', 'S. Pavel', 'T. Dumitru', 'N. Dumitru',
  'L. Stoica', 'P. Stoica', 'A. Petrescu', 'D. Petrescu', 'G. Tudor', 'I. Tudor',
  'V. Gheorghe', 'M. Gheorghe', 'C. Enache', 'R. Enache', 'N. Dobre', 'S. Dobre',
  'O. Neagu', 'T. Neagu', 'F. Ilie', 'E. Ilie', 'H. Munteanu', 'P. Munteanu',
  'S. Stanciu', 'L. Stanciu', 'I. Sandu', 'G. Sandu', 'D. Barbu', 'A. Barbu',
  'R. Voicu', 'V. Voicu', 'M. Lupu', 'C. Lupu', 'E. Bălan', 'N. Bălan',
  'T. Mocanu', 'F. Mocanu'
];

function createConfiguration(mode, random = Math.random) {
  const difficulty = gameModes[mode];
  const classic = mode === 'classic';
  const integer = (min, max) => min + Math.floor(random() * (max - min + 1));
  const choose = (list) => list[integer(0, list.length - 1)];

  function shuffle(list) {
    const copy = [...list];
    for (let index = copy.length - 1; index > 0; index--) {
      const other = integer(0, index);
      [copy[index], copy[other]] = [copy[other], copy[index]];
    }
    return copy;
  }

  const names = shuffle(staffNames);
  let staff;
  let holder;
  if (classic) {
    const [name, ...otherNames] = names;
    const surname = name.slice(3);
    holder = { name, badge: '64', id: '268' };
    staff = [
      { name, badge: '46', id: '581' },
      { name: otherNames.find((entry) => entry.slice(3) === surname), badge: holder.badge, id: '426' },
      holder,
      { name: otherNames.find((entry) => entry.slice(3) !== surname), badge: holder.badge, id: '357' }
    ];
  } else {
    const badge = integer(10, 99);
    const distinctBadge = String(10 + ((badge - 10 + integer(1, 89)) % 90));
    const count = { easy: 3, normal: 5, hard: 7 }[mode];
    const ids = shuffle(Array.from({ length: 900 }, (_, i) => String(i + 100))).slice(0, count);
    holder = { name: names[0], badge: String(badge), id: ids[0] };
    staff = [
      holder,
      { name: holder.name, badge: distinctBadge, id: ids[1] },
      ...names.slice(1, count - 1).map((name, i) => ({ name, badge: i % 2 ? distinctBadge : holder.badge, id: ids[i + 2] }))
    ];
  }
  staff = shuffle(staff);

  let readings;
  let sequenceHints;
  let ruleNote = '';
  if (classic) {
    readings = [4, 7, 13, 22, 34, 49];
    sequenceHints = ['Compare each reading to the one before it.', 'The gaps are 3, 6, 9 and 12.', 'Add the next gap in that pattern to 34.'];
  } else {
    const family = choose({
      easy: ['arithmetic'], normal: ['arithmetic', 'squares'], hard: ['geometric', 'gaps', 'squares']
    }[mode]);
    const seed = integer(2, 9);
    const step = integer(2, 8);
    switch (family) {
      case 'arithmetic':
        readings = Array.from({ length: 6 }, (_, i) => seed + i * step);
        ruleNote = 'A constant amount is added at each step.';
        sequenceHints = ['Compare adjacent readings.', 'The difference is the same at each step.', 'Add ' + step + ' to the last reading.'];
        break;
      case 'squares':
        readings = Array.from({ length: 6 }, (_, i) => (seed + i) ** 2);
        ruleNote = 'These readings are squares of consecutive whole numbers.';
        sequenceHints = ['Think of numbers multiplied by themselves.', 'The square roots increase by one.', 'Square the integer after ' + (seed + 4) + '.'];
        break;
      case 'geometric': {
        const ratio = integer(2, 4);
        readings = Array.from({ length: 6 }, (_, i) => seed * ratio ** i);
        ruleNote = 'The reader applies the same multiplier at each step.';
        sequenceHints = ['Divide a reading by the one before it.', 'Each step uses the same ratio.', 'Multiply the last reading by ' + ratio + '.'];
        break;
      }
      default:
        readings = Array.from({ length: 6 }, (_, i) => seed + i * step + i * (i - 1));
        ruleNote = 'The gaps between readings grow by a constant amount.';
        sequenceHints = ['Write down the gaps between adjacent readings.', 'Each gap is two greater than the previous one.', 'Add ' + (step + 8) + ' to the last reading.'];
    }
  }

  const word = classic ? 'NINE' : choose({
    easy: ['LOCK', 'DOOR', 'EXIT', 'CARD'],
    normal: ['ACCESS', 'CAMPUS', 'SIGNAL', 'SECURE'],
    hard: ['OVERRIDE', 'VENTILATION', 'CALIBRATE', 'CLASSROOM']
  }[mode]);
  const shift = classic ? 3 : integer(1, mode === 'easy' ? 4 : 25);
  const reference = alphabet.slice(shift) + alphabet.slice(0, shift);
  const cipher = [...word].map((letter) => reference[alphabet.indexOf(letter)]).join('');
  const override = classic ? '7319' : Array.from({ length: 4 }, () => integer(0, 9)).join('');
  const memoryPattern = classic ? [0, 2, 1, 3, 0]
    : Array.from({ length: difficulty.rounds.at(-1) }, () => integer(0, 3));
  const definitions = {
    identity: {
      answer: holder.id,
      hints: ['Look for a staff card at the window station.', classic
        ? 'Match both the initial and the badge ending.' : 'Match both the cardholder and the badge ending.',
        'Use the ID from the row for ' + holder.name + ' with badge ending ' + holder.badge + '.'],
      invalid: classic ? 'ID rejected. Check the initial and badge ending against the same row.'
        : 'ID rejected. Check the cardholder and badge ending against the same row.'
    },
    terminal: {
      answer: String(readings.at(-1)), hints: sequenceHints,
      invalid: classic ? 'Calibration rejected. Check how much the readings increase each time.'
        : 'Calibration rejected. Apply the same rule to the last reading.'
    },
    cipher: {
      answer: word,
      hints: ['Look for a reference sheet near the rear blind.',
        'Find each ciphertext letter in the Recorded row and read the letter directly above it.',
        classic ? 'Both Qs decode to N. Keep the repeated letter in both positions.'
          : 'Start with ' + cipher[0] + ', which decodes to ' + word[0] + '. Repeat for each remaining letter.'],
      invalid: 'Passphrase rejected. Decode the recorded letters in order and enter the resulting word.'
    },
    memory: {
      hints: ['Watch the highlighted symbols before pressing any buttons.', classic
        ? 'Each round keeps the previous pattern and adds one symbol.' : 'Each round keeps the previous pattern and adds more symbols.',
        'Replay the round as often as needed. Try naming the symbols as they appear.']
    }
  };
  const puzzles = Object.fromEntries(puzzleOrder.map((id, index) => [id, {
    ...definitions[id], slot: index + 1, digit: override[index]
  }]));
  return {
    mode, difficulty, staff, holder, readings: readings.slice(0, -1), ruleNote, shift, reference, cipher,
    override, memoryPattern, puzzles, orderedPuzzles: Object.entries(puzzles),
    items: {
      card: {
        title: 'Staff access card', image: 'access-card.png',
        detail: 'Cardholder ' + holder.name + ' · Badge ending ' + holder.badge,
        use: 'Compare these details with the conference table register. Select the card to authenticate at the lecture display.'
      },
      memo: {
        title: 'Cipher reference', image: 'maintenance.png',
        detail: 'Plain:    ' + alphabet + '\nRecorded: ' + reference,
        use: 'Find each recorded letter in the bottom row, then read the letter above it.'
      },
      document: {
        title: 'Encrypted document', image: 'register.png',
        detail: 'Recorded passphrase: ' + cipher,
        use: 'Enter the decoded word at the storage cabinet. The cipher reference is posted near the rear blind.'
      }
    }
  };
}

function scoreRun(elapsed, mistakes, attempts, hints, multiplier) {
  const time = Math.floor(elapsed / 1000) * 2;
  const puzzlePenalty = mistakes * 35;
  const exitPenalty = attempts * 75;
  const hintPenalty = hints * 50;
  const base = 2000;
  const score = Math.floor(Math.max(0, base - time - puzzlePenalty - exitPenalty - hintPenalty) * multiplier);
  return { time, puzzlePenalty, exitPenalty, hintPenalty, base, multiplier, score };
}

function createRecords(storageProvider = () => localStorage) {
  const key = 'upt-records-v1';
  const modes = Object.keys(gameModes);
  const empty = () => Object.fromEntries(modes.map((mode) => [mode, { count: 0, bestTime: null, bestScore: null }]));
  const valid = (value) => Number.isSafeInteger(value) && value >= 0;
  let selected = 'classic';
  let records = empty();
  try {
    const saved = JSON.parse(storageProvider().getItem(key));
    if (saved && modes.includes(saved.selected)) selected = saved.selected;
    for (const mode of modes) {
      const record = saved?.records?.[mode];
      if (valid(record?.count) && record.count > 0 && valid(record.bestTime) && valid(record.bestScore)) {
        records[mode] = { count: record.count, bestTime: record.bestTime, bestScore: record.bestScore };
      }
    }
  } catch { /* Persistence is optional. */ }
  function write() {
    try { storageProvider().setItem(key, JSON.stringify({ selected, records })); } catch { /* Keep session records. */ }
  }
  return {
    get selected() { return selected; },
    get records() { return records; },
    select(mode) {
      if (!modes.includes(mode)) return;
      selected = mode;
      write();
    },
    submit(mode, elapsed, score) {
      const record = records[mode];
      const time = Math.floor(elapsed);
      record.count++;
      record.bestTime = record.bestTime === null ? time : Math.min(record.bestTime, time);
      record.bestScore = record.bestScore === null ? score : Math.max(record.bestScore, score);
      write();
    },
    reset() { records = empty(); write(); }
  };
}
