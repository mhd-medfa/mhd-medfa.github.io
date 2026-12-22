const portrait = document.querySelector('.visual');
const arcade = document.querySelector('dialog');
const board = document.querySelector('#board');
const score = document.querySelector('output');
const reset = document.querySelector('#reset');
const pulse = document.querySelector('#pulse');
const sync = document.querySelector('#sync');
const hint = document.querySelector('#hint');
const motion = matchMedia('(prefers-reduced-motion: no-preference)');

document.addEventListener('click', event => {
  if (!motion.matches || !event.detail || event.target.closest('a,dialog')) return;
  const ring = document.createElement('div');
  ring.style.cssText = `position:fixed;pointer-events:none;left:${event.clientX - 10}px;top:${event.clientY - 10}px;width:20px;height:20px;border-radius:50%;border:1px solid var(--fire)`;
  document.body.append(ring);
  ring.animate([{transform:'scale(.3)'}, {transform:'scale(4)', opacity:0}], 480).onfinish = () => ring.remove();
});

document.querySelector('#palette').onclick = () => {
  const root = document.documentElement;
  root.dataset.tone = ((Number(root.dataset.tone) || 0) + 1) % 3;
};

portrait.onpointermove = event => {
  if (!motion.matches || event.pointerType !== 'mouse') return;
  const box = portrait.getBoundingClientRect();
  portrait.style.setProperty('--x', `${18 * ((event.clientX - box.left) / box.width - .5)}px`);
  portrait.style.setProperty('--y', `${18 * ((event.clientY - box.top) / box.height - .5)}px`);
};
portrait.onpointerleave = () => {
  portrait.style.removeProperty('--x');
  portrait.style.removeProperty('--y');
};

const cells = Array.from({length: 9}, (_, i) => {
  const cell = document.createElement('button');
  cell.onclick = () => play(i);
  board.append(cell);
  return cell;
});
let mode, moves, started, misses, done;

function light(i, on) {
  cells[i].classList.toggle('lit', on);
  cells[i].setAttribute('aria-label', `Node ${i + 1}, ${on ? 'on' : 'off'}`);
}

function flip(i) {
  cells.forEach((cell, j) => {
    const distance = Math.abs(i % 3 - j % 3) + Math.abs(Math.floor(i / 3) - Math.floor(j / 3));
    if (distance <= 1) light(j, !cell.classList.contains('lit'));
  });
}

function start(game) {
  mode = game;
  done = false;
  moves = misses = 0;
  reset.textContent = 'Restart';
  pulse.setAttribute('aria-pressed', mode === pulse);
  sync.setAttribute('aria-pressed', mode === sync);
  cells.forEach((_, i) => light(i, mode === sync));
  if (mode === sync) {
    hint.textContent = 'Light all nine. Each tap flips a node and its neighbors above, below, left and right.';
    // Three reversible moves from the solution guarantee a solvable board.
    const pool = cells.map((_, i) => i);
    for (let n = 0; n < 3; n++) flip(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    score.textContent = '0 moves';
  } else {
    hint.textContent = 'Tap 7 glowing nodes. The first hit starts the clock. Each miss adds 1 second.';
    light(4, true);
    score.textContent = '0 / 7';
  }
}

function play(i) {
  if (done) return;
  if (mode === sync) {
    flip(i);
    moves++;
    done = cells.every(cell => cell.classList.contains('lit'));
    score.textContent = `${done ? 'Solved · ' : ''}${moves} ${moves === 1 ? 'move' : 'moves'}`;
  } else {
    if (cells[i].classList.contains('lit')) {
      if (!moves) started = performance.now();
      moves++;
      done = moves === 7;
      light(i, false);
      if (!done) light((i + 1 + Math.floor(Math.random() * 8)) % 9, true);
    } else {
      misses++;
    }
    score.textContent = done
      ? `7 / 7 · ${((performance.now() - started) / 1000 + misses).toFixed(2)}s`
      : `${moves} / 7 · +${misses}s`;
  }
  if (done) {
    reset.textContent = 'Play again';
    reset.focus({preventScroll: true});
    if (motion.matches) board.animate([{filter:'brightness(1.7)'},{filter:'none'}], 420);
  }
}

portrait.onclick = () => {
  start(pulse);
  arcade.showModal();
};
pulse.onclick = () => start(pulse);
sync.onclick = () => start(sync);
reset.onclick = () => start(mode);
