// Draws the maps and runs the page. The sums are in core.js, the test is in test.js, its numbers are in results.js.
const $ = s => document.querySelector(s)
const H = Fire.read(KIBERA), n = H.length, P = Fire.pairs(H, 5), near = Fire.neighbours(n, P)
const TEN = RESULTS.list, NEW = 100000 // fires from number 100000 on were not used to choose the ten
const WIND = Fire.windy(n, P, 1) // on a windy day, fire jumps one metre further
const ROOFS = ['#7b8184', '#898f92', '#969c9e', '#a3a8a9'], FIRE = '#d8330a', SAFE = '#0b47a1', INK = '#221c16'
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const say = x => x.toLocaleString('en')
const mask = list => { const s = new Uint8Array(n); list.forEach(i => s[i] = 1); return s }
const mid = i => { const b = H[i].box; return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2] }
const between = (x, low, high) => Math.max(low, Math.min(high, x))
const shapes = H.map(h => { const s = new Path2D(); h.p.forEach(([x, y], k) => k ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return s })
const EDGE = 12, ALL = { x: -EDGE, y: -EDGE, w: Math.max(...H.map(h => h.box[2])) + 2 * EDGE, h: Math.max(...H.map(h => h.box[3])) + 2 * EDGE }

// ---- Drawing ----

// Pushes the number badges apart until none of them overlap
function spread(spots, r, wide, high) {
  const out = spots.map(p => [...p]), room = 2 * r + 4
  for (let t = 0; t < 150; t++) for (let a = 0; a < out.length; a++) {
    for (let b = 0; b < a; b++) {
      const x = out[a][0] - out[b][0], y = out[a][1] - out[b][1], d = Math.hypot(x, y) || 1
      if (d < room) { const m = (room - d) / 2 / d; out[a][0] += x * m; out[a][1] += y * m; out[b][0] -= x * m; out[b][1] -= y * m }
    }
    out[a] = [between(out[a][0], r + 3, wide - r - 3), between(out[a][1], r + 3, high - r - 3)]
  }
  return out
}

// Draws one map. `wide` is its width on the screen, `view` is the part to show, in metres, `safe` are the protected buildings in order.
function draw(canvas, wide, { view = ALL, burnt = [], safe = [], at = -1, letters = [], tapes = [], tone = [], ruler = false, fine = 1, first = 1 } = {}) {
  const s = wide / view.w, high = view.h * s, d = Math.min(3, window.devicePixelRatio || 1) * fine, c = canvas.getContext('2d')
  canvas.width = Math.round(wide * d); canvas.height = Math.round(high * d)
  const spot = ([x, y]) => [(x - view.x) * s, (view.y + view.h - y) * s]
  c.lineJoin = 'round'
  c.setTransform(s * d, 0, 0, -s * d, -view.x * s * d, (view.y + view.h) * s * d) // now in metres, north up
  for (let i = 0; i < n; i++) { c.fillStyle = tone[i] || ROOFS[i % 4]; c.fill(shapes[i]) }
  c.fillStyle = c.strokeStyle = FIRE; c.lineWidth = .8 / s
  for (const i of burnt) { c.fill(shapes[i]); c.stroke(shapes[i]) }
  const hit = new Set(burnt)
  for (const i of safe) { c.strokeStyle = '#fff'; c.lineWidth = 5 / s; c.stroke(shapes[i]); c.fillStyle = hit.has(i) ? FIRE : SAFE; c.fill(shapes[i]) }
  if (at >= 0) for (const [colour, w] of [['#fff', 9], [INK, 5]]) { c.strokeStyle = colour; c.lineWidth = w / s; c.stroke(shapes[at]) }

  c.setTransform(d, 0, 0, d, 0, 0) // now in screen pixels
  const line = (a, b, colour, w) => { c.strokeStyle = colour; c.lineWidth = w; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke() }
  for (const [a, b] of tapes) { line(spot(a), spot(b), '#fff', 6); line(spot(a), spot(b), INK, 3) }
  c.textAlign = 'center'; c.textBaseline = 'middle'
  const r = wide < 500 && view === ALL ? 8 : 12, lift = wide > 900 ? r + 9 : 0
  const home = safe.map(i => spot(mid(i))), badge = spread(home.map(([x, y]) => [x, y - lift]), r, wide, high)
  home.forEach((p, k) => { if (Math.hypot(p[0] - badge[k][0], p[1] - badge[k][1]) > r) { line(p, badge[k], '#fff', 5); line(p, badge[k], SAFE, 2.5) } })
  c.font = `700 ${r + 2}px "Trebuchet MS", "Segoe UI", sans-serif`
  badge.forEach(([x, y], k) => {
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = SAFE; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke()
    c.fillStyle = '#fff'; c.fillText(k + first, x, y + 1)
  })
  c.font = '700 15px "Trebuchet MS", "Segoe UI", sans-serif'
  letters.forEach(([i, letter]) => { // keep each letter inside the little map
    const [x, y] = spot(mid(i)), X = between(x, 9, wide - 9), Y = between(y, 11, high - 11)
    c.lineWidth = 4; c.strokeStyle = '#fff'; c.strokeText(letter, X, Y); c.fillStyle = INK; c.fillText(letter, X, Y)
  })
  if (ruler) {
    const y = high - 14
    line([12, y], [12 + 50 * s, y], INK, 3); line([12, y - 5], [12, y + 5], INK, 3); line([12 + 50 * s, y - 5], [12 + 50 * s, y + 5], INK, 3)
    c.fillStyle = INK; c.textAlign = 'left'; c.font = '700 14px "Trebuchet MS", "Segoe UI", sans-serif'
    c.fillText('50 metres', 12, y - 14); c.fillText('North', 28, y - 42)
    c.beginPath(); c.moveTo(18, y - 52); c.lineTo(23, y - 34); c.lineTo(13, y - 34); c.fill()
  }
}

// ---- 1. The same fire on two maps ----

const pair = [{ map: $('#today'), count: $('#countToday'), average: $('#averageToday'), safe: [] }, { map: $('#safer'), count: $('#countSafer'), average: $('#averageSafer'), safe: TEN }]
let burning = [[], []], fireNow = 0, wind = false
function paintPair() {
  pair.forEach((m, k) => { draw(m.map, m.map.parentNode.clientWidth, { burnt: burning[k], safe: m.safe }); m.count.textContent = say(burning[k].length) })
}
function play(fire, note) {
  const start = Math.floor(Fire.luck(fire, 1e9) * n), me = ++fireNow, began = performance.now()
  // [building, moment]: a building catches in its own step, a little earlier or later than the others in that step
  const fires = pair.map(m => Fire.burn(wind ? WIND : near, start, mask(m.safe), fire).map(([i, step]) => [i, step + Fire.luck(i, fire) * .9]).sort((a, b) => a[1] - b[1]))
  const end = Math.max(...fires.map(f => f[f.length - 1][1]))
  const show = t => { burning = fires.map(f => f.filter(x => x[1] <= t).map(x => x[0])); paintPair() }
  $('#said').textContent = ''
  pair.forEach((m, k) => { m.average.innerHTML = `${wind ? 'Average on a windy day:' : 'An average test fire burns'} <b>${say(wind ? RESULTS.jumpOne[k] : [RESULTS.none, RESULTS.ten][k])}</b>.` })
  const out = () => {
    const [a, b] = fires.map(f => f.length)
    const both = `Today it burnt ${say(a)}. ` + (a === b ? 'The ten made no difference to this one. ' : `With the ten protected it burnt ${say(b)}. `)
    $('#said').textContent = (wind ? 'On a windy day, this fire jumps one metre further. ' : 'The fire is out. ') + both + (wind && fire === RESULTS.fire ? '' : note)
    $('#wind').textContent = wind ? 'The same fire on a normal day' : 'The same fire on a windy day'
    pair[0].map.setAttribute('aria-label', `Map of the neighbourhood today: ${a} of ${n} buildings burnt`)
    pair[1].map.setAttribute('aria-label', `Map with ten buildings protected: ${b} of ${n} buildings burnt`)
    $('#start').textContent = 'Same fire again'; $('#other').hidden = $('#wind').hidden = false
  }
  if (calm.matches) { show(Infinity); return out() }
  requestAnimationFrame(function tick(now) {
    if (me !== fireNow) return
    const t = Math.max(0, now - began) * end / Math.min(8000, end * 230) // at most 8 seconds
    show(t); t < end ? requestAnimationFrame(tick) : out()
  })
}
let last = [RESULTS.fire, `That is ${say(RESULTS.typical[0] - RESULTS.typical[1])} fewer, the same as in an average fire.`]
$('#start').onclick = () => play(...last)
$('#wind').onclick = () => { wind = !wind; play(...last) }
$('#other').onclick = () => { last = [NEW + Math.floor(Math.random() * RESULTS.fires), 'This fire was picked by chance.']; play(...last) }

// ---- 2. Your turn ----

const pick = $('#pick'), frame = pick.parentNode, probe = document.createElement('canvas').getContext('2d')
let mine = [], cursor = 0, closer = false, theirs = false
{ let far = 1e9; for (let i = 0; i < n; i++) { const [x, y] = mid(i), d = Math.hypot(x - ALL.w / 2, y - ALL.h / 2); if (d < far) { far = d; cursor = i } } }

function paintPick() { // on a laptop the whole map fits, on a phone you slide it around
  const fit = Math.min(frame.clientWidth / ALL.w, innerHeight * .74 / ALL.h), s = (frame.clientWidth > 900 ? fit : Math.max(fit, 1.7)) * (closer ? 1.8 : 1)
  draw(pick, ALL.w * s, { safe: theirs ? TEN : mine, at: pick.matches(':focus-visible') ? cursor : -1, ruler: true })
  pick.style.width = ALL.w * s + 'px'
}
function middle(i) { // scroll so that building i is in the middle of the frame
  const s = pick.clientWidth / ALL.w, [x, y] = mid(i)
  frame.scrollTo((x - ALL.x) * s - frame.clientWidth / 2, (ALL.y + ALL.h - y) * s - frame.clientHeight / 2)
}
function told(extra = '') {
  $('#picked').textContent = `You have picked ${mine.length} of 10. ${extra}`
  $('#undo').disabled = $('#clear').disabled = !mine.length
}
function changed(extra) {
  theirs = false; $('#show').textContent = "Show this page's ten on the map"; $('#score').hidden = mine.length < 10
  told(extra); paintPick(); if (mine.length === 10) score()
}
function toggle(i) {
  if (i < 0) return
  if (mine.includes(i)) { mine = mine.filter(x => x !== i); return changed('Taken back.') }
  if (mine.length === 10) return told('Take one back before you pick another.')
  mine.push(i); changed()
}
function under(x, y) { // the building under the finger, or else the closest one within 8 metres
  let best = -1, far = 8
  H.forEach(({ box: b }, i) => {
    const away = probe.isPointInPath(shapes[i], x, y) ? 0 : .01 + Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - y, 0, y - b[3]))
    if (away < far) { far = away; best = i }
  })
  return best
}
function score() {
  $('#verdict').textContent = `Burning ${say(RESULTS.fires)} fires with your ten…`; $('#bars').innerHTML = $('#gusts').textContent = ''; $('#show').hidden = true
  const now = mine.join()
  setTimeout(() => {
    const yours = Math.round(Fire.many(n, near, mask(mine), RESULTS.fires, NEW).mean), saved = RESULTS.none - yours
    if (now !== mine.join()) return
    $('#verdict').textContent = yours < RESULTS.ten ? `You beat this page. With your ten, an average fire burns ${say(yours)} buildings.`
      : `With your ten, an average fire burns ${say(yours)} buildings. That is ${say(saved)} fewer than today. This page's ten make it ${say(RESULTS.none - RESULTS.ten)} fewer.`
    $('#bars').innerHTML = [['None protected', RESULTS.none], ['Ten picked by chance', RESULTS.chance], ['Your ten', yours], ["This page's ten", RESULTS.ten]]
      .map(([name, x]) => `<li>${name}<span><i style="--part:${x / RESULTS.none}"></i>${say(x)}</span></li>`).join('')
    $('#show').hidden = false; $('#score').scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' })
    setTimeout(() => { // the same ten on a windy day
      const windy = Math.round(Fire.many(n, WIND, mask(mine), RESULTS.fires, NEW).mean)
      if (now === mine.join()) $('#gusts').textContent = `On a windy day, an average fire burns ${say(windy)} with your ten, and ${say(RESULTS.jumpOne[1])} with this page's ten.`
    }, 400)
  }, 40)
}
pick.onclick = e => { const b = pick.getBoundingClientRect(), s = b.width / ALL.w; toggle(under((e.clientX - b.left) / s + ALL.x, ALL.y + ALL.h - (e.clientY - b.top) / s)) }
pick.onfocus = pick.onblur = paintPick
const WAYS = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }
pick.onkeydown = e => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); return toggle(cursor) }
  const way = WAYS[e.key]; if (!way) return
  e.preventDefault()
  const [x, y] = mid(cursor); let best = -1, far = 1e9
  for (let i = 0; i < n; i++) { // the next building that way: close, and not too far to the side
    const [a, b] = mid(i), along = (a - x) * way[0] + (b - y) * way[1], aside = Math.abs((a - x) * way[1]) + Math.abs((b - y) * way[0])
    if (along > .5 && along + 2 * aside < far) { far = along + 2 * aside; best = i }
  }
  if (best >= 0) cursor = best
  const close = P.filter(([a, b, g]) => (a === cursor || b === cursor) && g <= 2).length
  told(`This building has ${close} close neighbour${close === 1 ? '' : 's'}${mine.includes(cursor) ? ' and is picked' : ''}.`); paintPick(); middle(cursor)
}
$('#undo').onclick = () => { mine.pop(); changed() }
$('#clear').onclick = () => { mine = []; changed() }
$('#zoom').onclick = e => { closer = !closer; e.target.textContent = closer ? 'Further away' : 'Closer'; paintPick(); middle(mine.length ? mine[mine.length - 1] : cursor) }
$('#show').onclick = e => { theirs = !theirs; e.target.textContent = theirs ? 'Show my ten again' : "Show this page's ten on the map"; paintPick(); frame.parentNode.scrollIntoView({ block: 'center' }) }

// ---- Why these ten? Every piece of the neighbourhood gets its own shade ----

const SHADES = ['#4f5659', '#a08a6c', '#75654f', '#92989a', '#b79f7f', '#5f5140', '#7f868a', '#8f7a5c'], whole = [], cut = []
{
  const joined = Fire.joined(n, P, RESULTS.reach), pieces = safe => Fire.islands(joined, mask(safe), [...H.keys()]).sort((a, b) => b.length - a.length)
  const after = pieces(TEN); after.forEach((piece, k) => piece.forEach(i => cut[i] = piece.length < 20 ? '#c2ae91' : SHADES[k]))
  for (const piece of pieces([])) { const shade = cut[after.find(x => piece.includes(x[0]))[0]]; piece.forEach(i => whole[i] = shade) } // a piece that isn't cut keeps its shade
}
function paintWhy() {
  draw($('#whole'), $('#whole').parentNode.clientWidth, { tone: whole })
  draw($('#cut'), $('#cut').parentNode.clientWidth, { tone: cut, safe: TEN })
}

// ---- 3. The list to print ----

const SIDES = ['east', 'north-east', 'north', 'north-west', 'west', 'south-west', 'south', 'south-east']
const side = (i, j) => { const [a, b] = mid(i), [c, d] = mid(j); return SIDES[(Math.round(Math.atan2(d - b, c - a) / Math.PI * 4) + 8) % 8] }
// The shortest line between two buildings, so the paper shows where to hold the tape
function tape(p, q) {
  let best = [1e9]
  const drop = (a, b, c) => {
    const x = c[0] - b[0], y = c[1] - b[1], l = x * x + y * y, t = l ? between(((a[0] - b[0]) * x + (a[1] - b[1]) * y) / l, 0, 1) : 0, to = [b[0] + t * x, b[1] + t * y]
    const d = Math.hypot(a[0] - to[0], a[1] - to[1]); if (d < best[0]) best = [d, a, to]
  }
  for (let i = 1; i < p.length; i++) for (let j = 1; j < q.length; j++) { drop(p[i], q[j - 1], q[j]); drop(q[j], p[i - 1], p[i]) }
  return best.slice(1)
}
let listed = TEN // the ten on the list. They can change when somebody types in measured gaps.
const taped = new Map() // number of a pair of buildings -> the gap that the tape shows, in metres
const gapsOf = i => P.map(([a, b, g], pair) => [a === i ? b : b === i ? a : -1, g, pair]).filter(x => x[0] >= 0 && x[1] <= 3).sort((a, b) => a[1] - b[1])
const letter = m => String.fromCharCode(97 + m)
const onPaper = pair => `measured ${taped.get(pair) ?? '____________'} m`
const CREDIT = '<p>Map: <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>. An example, not advice.</p>'
const CARE = 'Every building here is still at risk. Protect first, with the agreement of the families who live there. Never block a path that people need to escape.'
function sheets() {
  const line = (i, k, [j, g, pair], m) => `<li><label for="tape-${k}-${m}">${letter(m)}, ${side(i, j)}: ${g < .05 ? 'touching' : g.toFixed(1) + ' m'}</label>
    <span class="screen"><input id="tape-${k}-${m}" data-pair="${pair}" type="number" inputmode="decimal" min="0" step="0.1" value="${taped.get(pair) ?? ''}" aria-describedby="help"></span>
    <span class="paper">${onPaper(pair)}</span></li>`
  const card = (i, k) => `<li><canvas data-home="${k}" role="img" aria-label="Small map of building ${k + 1} and the gaps around it"></canvas>
    <div><h3>Building ${k + 1}</h3><ol>${gapsOf(i).map((gap, m) => line(i, k, gap, m)).join('')}</ol></div></li>`
  const cards = (from, to) => `<div class="sheet cards"><p class="care paper">${CARE}</p><ul class="homes">${listed.slice(from, to).map((i, k) => card(i, from + k)).join('')}</ul><div class="paper">${CREDIT}</div></div>`
  $('#sheets').innerHTML = `<div class="sheet"><h3 class="paper">Ten Homes: ten buildings to protect first</h3><p class="care">${CARE}</p>
    <p>The ten work together, like a fence. The numbers are names, not an order. Doors and windows stay the weak points of every building.</p>
    <div class="map"><canvas id="plan" class="screen" role="img" aria-label="Map with the ten buildings numbered"></canvas><canvas id="planPaper" class="paper"></canvas><a class="credit" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a></div>
    <p id="help">For each building, measure the lettered gaps. The distance beside each letter is what the map says, up to three metres. <span class="screen">Type what the tape says, in metres, then work out the ten again.</span></p></div>${cards(0, 5)}${cards(5, 10)}`
}
function paintList() {
  const wide = $('#plan').parentNode.clientWidth
  draw($('#plan'), wide, { safe: listed, ruler: wide > 600 }) // on a phone the ruler would cover buildings
  draw($('#planPaper'), 900, { safe: listed, ruler: true, fine: 1.5 })
  document.querySelectorAll('[data-home]').forEach(canvas => {
    const k = +canvas.dataset.home, i = listed[k], b = H[i].box, w = Math.max(b[2] - b[0], b[3] - b[1]) + 16, [x, y] = mid(i), gaps = gapsOf(i)
    draw(canvas, 150, { view: { x: x - w / 2, y: y - w / 2, w, h: w }, safe: [i], first: k + 1, letters: gaps.map(([j], m) => [j, letter(m)]), tapes: gaps.map(([j]) => tape(H[i].p, H[j].p)), fine: 2 })
  })
}
let turn = 0
const ready = () => { $('#rework').disabled = $('#forget').disabled = !taped.size }
$('#sheets').oninput = e => {
  const pair = +e.target.dataset.pair, x = parseFloat(e.target.value)
  if (x >= 0) taped.set(pair, x); else taped.delete(pair)
  document.querySelectorAll(`[data-pair="${pair}"]`).forEach(box => { // the same gap can be on two cards
    if (box !== e.target) box.value = e.target.value
    box.closest('li').querySelector('.paper').textContent = onPaper(pair)
  })
  ready()
}
$('#rework').onclick = () => {
  // the measured gaps take the place of the map's gaps, everything else stays the same
  const me = ++turn, used = taped.size, Q = P.map((p, pair) => taped.has(pair) ? [p[0], p[1], taped.get(pair)] : p), nearQ = Fire.neighbours(n, Q)
  const average = list => say(Math.round(Fire.many(n, nearQ, mask(list), RESULTS.fires, NEW).mean)), out = $('#reworked'), work = Fire.planSteps(n, Q, 10, listed)
  out.setAttribute('aria-busy', 'true')
  const next = () => {
    if (me !== turn) return
    const step = work.next()
    if (!step.done) { out.textContent = step.value + '…'; return setTimeout(next, 20) }
    const list = step.value, fresh = list.filter(i => !listed.includes(i)), added = []
    listed = listed.map((i, k) => list.includes(i) ? i : (added.push(k + 1), fresh.shift())) // a building that stays keeps its number
    const one = added.length === 1
    out.textContent = `Used ${used} measured gap${used === 1 ? '' : 's'}. ` + (added.length ? `${one ? 'Building' : 'Buildings'} ${new Intl.ListFormat('en-GB').format(added.map(String))} ${one ? 'is' : 'are'} new, so measure ${one ? 'its' : 'their'} gaps too. ` : 'The ten stay the same. ')
      + `With these gaps an average fire burns ${average([])} buildings today, and ${average(listed)} with the ten protected.`
    out.removeAttribute('aria-busy'); sheets(); paintList()
  }
  next()
}
$('#forget').onclick = () => {
  turn++; taped.clear(); listed = TEN; sheets(); paintList(); ready()
  $('#reworked').removeAttribute('aria-busy'); $('#reworked').textContent = "Back to the map's own gaps."
}
$('#cost').oninput = e => { const x = parseFloat(e.target.value); $('#total').textContent = x > 0 ? `All ten: ${say(x * 10)}` : '' }
$('#print').onclick = () => print()

// ---- 4. How we know ----

document.querySelectorAll('[data-r]').forEach(e => e.textContent = say(e.dataset.r.split('.').reduce((o, k) => o[k], RESULTS)))
$('#again').onclick = () => {
  const work = Test.run(), began = performance.now(), out = $('#testing'), flat = r => Object.values(r).flat()
  if (out.hasAttribute('aria-busy')) return // it is already running
  out.setAttribute('aria-busy', 'true')
  const stop = text => { out.textContent = text; out.removeAttribute('aria-busy') }
  const next = () => {
    try {
      const step = work.next()
      if (!step.done) { out.textContent = step.value + '…'; return setTimeout(next, 20) }
      const here = flat(RESULTS), now = flat(step.value), off = here.filter((x, k) => x !== now[k]).length
      stop(`Done in ${Math.round((performance.now() - began) / 1000)} seconds. ` + (off ? `${off} of ${here.length} numbers are different from this page.` : `All ${here.length} numbers match this page.`))
    } catch (err) { stop(err.message) }
  }
  next()
}

sheets()
const paint = () => { paintPair(); paintPick(); paintWhy(); paintList() }
let width = $('main').clientWidth
new ResizeObserver(() => { if (width !== $('main').clientWidth) { width = $('main').clientWidth; paint() } }).observe($('main'))
paint(); middle(cursor)
// The copy for use without internet. Some browsers don't allow it. The page works without it.
if (location.protocol.startsWith('http') && navigator.serviceWorker) navigator.serviceWorker.register('sw.js').catch(() => {})
