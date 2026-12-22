const $ = id => document.getElementById(id);
const portrait = document.querySelector('.visual');
const motion = matchMedia('(prefers-reduced-motion: no-preference)');

function curve(group, d) {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', d);
  group.append(path);
  return path;
}
for (let n=0; n<48; n++) {
  const t = n/47;
  const path = curve($('waves'), `M0 ${210+160*t} C140 ${420-350*t} 286 ${-85+130*t} 500 ${165+205*t}`);
  path.setAttribute('opacity', .16+.45*Math.sin(Math.PI*t));
}

$('palette').onclick = () => {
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

$('attention').onclick = () => $('model').showModal();
$('robot').onclick = () => {
  $('mission').showModal();
  route();
};

// Toy vectors for a single causal attention head.
const words = ['A','robot','finds','its','charger'];
const keys = [[0,0],[2,0],[0,2],[1,1],[0.2,0.5]];
const queries = [[0,0],[-1,0],[1,0],[2,0],[0.7,1.3]];
let selected = 3;
words.forEach((word, i) => {
  const token = document.createElement('button');
  token.textContent = word;
  token.onclick = () => { selected = i; attention(); };
  $('tokens').append(token);
  const row = document.createElement('div');
  row.innerHTML = `${word}<i></i><span></span>`;
  $('weights').append(row);
});
function attention() {
  const [x,y] = queries[selected];
  const t = $('temp').valueAsNumber;
  $('value').value = t.toFixed(1);
  const scores = keys.map(([a,b], i) => i > selected ? 0 : Math.exp((x*a + y*b) / (Math.SQRT2*t)));
  const sum = scores.reduce((a,b) => a+b);
  $('arcs').replaceChildren();
  scores.forEach((score,i) => {
    const row = $('weights').children[i];
    const weight = (100*score/sum).toFixed(1) + '%';
    $('tokens').children[i].setAttribute('aria-pressed', i === selected);
    row.style.setProperty('--weight', weight);
    row.lastChild.textContent = i > selected ? 'masked' : weight;
    if (i < selected) {
      const start = 40+80*selected;
      const end = 40+80*i;
      const peak = 48-15*(selected-i);
      const arc = curve($('arcs'), `M${start} 74 C${start} ${peak} ${end} ${peak} ${end} 74`);
      arc.setAttribute('pathLength', 1);
      arc.setAttribute('stroke-width', 1+7*score/sum);
      arc.setAttribute('opacity', .25+.75*score/sum);
    }
  });
}
$('temp').oninput = attention;
attention();

const original = [1,6,8,11,13,16,19,23];
const goals = [0,4,18];
function shortest(start, goal, walls) {
  const queue = [[start]];
  const seen = new Set([start,...walls]);
  for (const path of queue) {
    const from = path.at(-1);
    if (from === goal) return path;
    for (const next of [from-5,from+1,from+5,from-1]) {
      if (next<0 || next>=25 || Math.abs(next%5-from%5)>1 || seen.has(next)) continue;
      seen.add(next);
      queue.push([...path,next]);
    }
  }
  return [];
}

function decide() {
  const energy = $('battery').valueAsNumber;
  $('charge').value = `${energy} / 12`;
  const [,door,charger] = goals;
  const direct = shortest(20,door,original).length-1;
  const refill = shortest(20,charger,original).length-1;
  const after = shortest(charger,door,original).length-1;
  const action = energy >= direct ? ['Go straight to the door',`Arrive with ${energy-direct} units left.`]
    : energy >= refill ? ['Recharge first',`Move ${refill} steps, recharge to 12, then move ${after} steps to the door.`]
    : ['Stop and ask for help','Even the charger is out of reach.'];
  $('trace').replaceChildren();
  for (const [title,detail] of [
    ['Read battery',`${energy} units available.`],
    ['Check map',`Door: ${direct} moves. Charger: ${refill} moves.`],
    action
  ]) {
    const item = document.createElement('li');
    const heading = document.createElement('strong');
    heading.textContent = title;
    item.append(heading,detail);
    $('trace').append(item);
  }
}
$('battery').oninput = decide;
$('agent').onclick = () => { $('workflow').showModal(); decide(); };

const destinations = [...$('destinations').children];
let target = 1;
let walls = new Set(original);
let timer;
const tiles = Array.from({length:25}, (_,i) => {
  const button = document.createElement('button');
  button.disabled = i === 20 || goals.includes(i);
  button.onclick = () => {
    if (walls.has(i)) walls.delete(i);
    else walls.add(i);
    route();
  };
  $('map').append(button);
  return button;
});
function route() {
  clearTimeout(timer);
  const path = shortest(20,goals[target],walls);
  const name = destinations[target].textContent;
  destinations.forEach((button,i) => button.setAttribute('aria-pressed', i === target));
  tiles.forEach((tile,i) => {
    tile.className = walls.has(i) ? 'wall' : '';
    const place = destinations[goals.indexOf(i)]?.textContent;
    tile.textContent = place || '';
    tile.classList.toggle('place', Boolean(place));
    const label = place || (i===20 ? 'Start' : walls.has(i) ? 'Remove wall' : 'Add wall');
    tile.setAttribute('aria-label', `${label}, row ${Math.floor(i/5)+1}, column ${i%5+1}`);
  });
  $('plan').value = path.length ? `${name} · ${path.length-1} steps` : 'No route · remove a wall';
  tiles[20].className = 'bot';
  tiles[20].textContent = '▣';
  function move(step) {
    const prev = tiles[path[step-1]];
    prev.className = 'trail';
    prev.textContent = '·';
    const current = tiles[path[step]];
    const arrived = step === path.length-1;
    current.className = arrived ? 'bot place' : 'bot';
    current.textContent = arrived ? name : '▣';
    if (step+1 < path.length) {
      if (motion.matches) timer = setTimeout(() => move(step+1),180);
      else move(step+1);
    }
  }
  if (path.length && motion.matches) timer = setTimeout(() => move(1),260);
  else if (path.length) move(1);
}
$('mission').onclose = () => clearTimeout(timer);
destinations.forEach((button,i) => button.onclick = () => {target=i;route();});
$('restore').onclick = () => {walls=new Set(original);target=1;route();};
