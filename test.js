// Every test result on the page comes from here.
// With Node: node test.js        (node test.js save also writes the numbers into results.js)
// Without Node: press "Run the test again" on the page.
const Test = (() => {
  const node = typeof module !== 'undefined'
  const F = node ? require('./core.js') : Fire, map = node ? require('./kibera.js') : KIBERA
  const FIRES = 2500, NEW = 100000, TEN = 10 // results come from fires that were not used to choose the ten
  const check = (ok, what) => { if (!ok) throw new Error('Check failed: ' + what) }

  // The textbook rival, "betweenness": protect the building that most shortest paths go through, then look again.
  function between(links, count) {
    const n = links.length, gone = new Uint8Array(n), out = [], S = new Int32Array(n), step = new Int32Array(n), ways = new Float64Array(n), load = new Float64Array(n)
    while (out.length < count) {
      const through = new Float64Array(n)
      for (let s = 0; s < n; s++) {
        if (gone[s]) continue
        step.fill(-1); ways.fill(0); load.fill(0)
        let size = 1; S[0] = s; step[s] = 0; ways[s] = 1
        for (let h = 0; h < size; h++) for (const x of links[S[h]]) {
          if (gone[x]) continue
          if (step[x] < 0) { step[x] = step[S[h]] + 1; S[size++] = x }
          if (step[x] === step[S[h]] + 1) ways[x] += ways[S[h]]
        }
        for (let h = size - 1; h > 0; h--) { // back from the furthest building
          const x = S[h]
          for (const v of links[x]) if (step[v] === step[x] - 1) load[v] += ways[v] / ways[x] * (1 + load[x])
          through[x] += load[x]
        }
      }
      let m = 0; for (let i = 1; i < n; i++) if (through[i] > through[m]) m = i
      gone[m] = 1; out.push(m)
    }
    return out
  }

  // Does one piece of work at a time, so the page stays alive. Each yield says what comes next. Returns the numbers.
  function* run() {
    yield 'Checking the chances and the tape measure'
    for (const [gap, c] of [[1, .97], [2, .52], [3, .05]]) check(Math.abs(F.chance(gap) - c) < .002, `the chance at ${gap} m should be ${c}`)
    check(F.chance(4.1) === 0 && F.chance(.2) > .99, 'no jump past 4 m, almost certain at 20 cm')
    const square = (x, y, s = 4) => ({ p: [[x, y], [x + s, y], [x + s, y + s], [x, y + s], [x, y]], box: [x, y, x + s, y + s] })
    const found = F.pairs([square(0, 0), square(5, 0), square(11, 0), square(11, 20)]).map(x => [x[0], x[1], +x[2].toFixed(3)])
    check(JSON.stringify(found) === '[[0,1,1],[1,2,2]]', 'the gaps between four squares')

    const H = F.read(map), n = H.length, P = F.pairs(H, 5), near = F.neighbours(n, P)
    const further = [0, .5, 1].map(m => F.windy(n, P, m)), WIND = further[2] // on a windy day, fire jumps one metre further
    const mask = l => { const s = new Uint8Array(n); l.forEach(i => s[i] = 1); return s }
    const mean = (l, N = near) => F.many(n, N, mask(l), FIRES, NEW).mean
    const out = { buildings: n, fires: FIRES }

    yield 'Burning the map as it is today'
    out.none = mean([])
    const calm = yield* F.planSteps(n, P, TEN, [], false), list = yield* F.planSteps(n, P, TEN, calm) // first picked for ordinary days only, then for all days
    check(list.length === TEN && new Set(list).size === TEN, 'ten different buildings')
    yield 'Checking the quick count against real fires'
    for (const often of [1, .5]) {
      const few = F.practice(near, 200, often)
      const total = l => { let t = 0; for (let f = 0; f < 200; f++) t += F.many(n, near, mask(l.filter(i => F.holds(f, i, often))), 1, f).mean; return t }
      for (const l of [[], list.slice(0, 5), list.slice(0, 9)]) {
        const { burnt, sum } = F.spared(n, few, mask(l)), next = list[l.length]
        check(burnt === total(l) && burnt - sum[next] === total([...l, next]), `the quick count with ${l.length} protected, holding ${often * 100}% of the time`)
      }
    }
    yield 'Burning it again with the ten protected'
    out.ten = mean(list); out.list = list; out.reach = 2.5 // metres: fire crosses a wider gap less than one time in five
    check(F.chance(out.reach) < .2, 'less than one time in five')
    const joined = F.joined(n, P, out.reach), biggest = l => Math.max(...F.islands(joined, mask(l), [...H.keys()]).map(c => c.length))
    out.pieces = [biggest([]), biggest(list)] // the biggest group of buildings joined by gaps of `reach` metres or less, without and with the ten
    yield 'Checking that protection never makes a fire bigger'
    const none = mask([]), safe = mask(list), huge = [0, 0], saves = Math.round(out.none) - Math.round(out.ten)
    let shown = null, sum = 0, squares = 0
    for (let f = NEW; f < NEW + FIRES; f++) {
      const start = Math.floor(F.luck(f, 1e9) * n), a = F.burn(near, start, none, f).length, b = F.burn(near, start, safe, f).length
      check(b <= a, 'protection made fire ' + f + ' bigger')
      sum += a; squares += a * a; huge[0] += a >= 500; huge[1] += b >= 500
      // The fire to show first is one where the ten save as many buildings as in an average fire. Of those, the one closest to today's average.
      const far = Math.abs(a - b - saves) * n + Math.abs(a - out.none)
      if (!shown || far < shown.far) shown = { far, fire: f, both: [a, b] }
    }
    out.fire = shown.fire; out.typical = shown.both
    out.huge = huge.map(x => x / FIRES * 100) // of 100 fires, how many burn 500 buildings or more
    out.margin = 1.96 * Math.sqrt((squares / FIRES - (sum / FIRES) ** 2) / FIRES) // how far the average moves when other fires are drawn
    yield 'Ten buildings picked by chance, five times'
    const lucky = [1, 2, 3, 4, 5].map(s => { const r = F.dice(40 + s), x = new Set(); while (x.size < TEN) x.add(Math.floor(r() * n)); return [...x] })
    out.chance = lucky.reduce((a, l) => a + mean(l), 0) / 5
    const days = F.allDays(n, P)
    function* rival(name, pick) { // a rival gets four tries, with other limits for a close gap. The practice fires of all four kinds of day show which try is best.
      let best = null
      for (const reach of [2, 2.3, 2.6, 3]) {
        yield `${name}, gaps up to ${reach} metres`
        const list = pick(F.joined(n, P, reach)), t = F.spared(n, days, mask(list)).burnt
        if (!best || t < best.t) best = { t, list }
      }
      return best.list
    }
    const busy = yield* rival('Ten buildings with the most close neighbours', links => [...links.keys()].sort((a, b) => links[b].length - links[a].length).slice(0, TEN))
    const textbook = yield* rival('The textbook method', links => between(links, TEN)); out.busy = mean(busy); out.between = mean(textbook)
    yield 'What if protection holds only half the time?'
    const weak = l => { let t = 0; for (let f = NEW; f < NEW + FIRES; f++) t += F.many(n, near, mask(l.filter(i => F.holds(f, i, .5))), 1, f).mean; return t / FIRES }
    // how a test ends for the ten of the textbook method, ten picked by chance (five times) and the ten with the most close neighbours
    const others = test => [test(textbook), lucky.reduce((a, l) => a + test(l), 0) / 5, test(busy)]
    out.half = weak(list); out.halfOthers = others(weak)
    yield 'What if the map is wrong by up to a metre?'
    const parts = [0, 1, 2, 3, 4] // five wrong maps: on each one, every gap is up to a metre longer or shorter, by chance
    const wrong = parts.map(k => F.neighbours(n, P.map(([i, j, g], e) => [i, j, Math.max(0, g + 2 * F.luck(k + 7e6, e) - 1)])))
    const lost = l => parts.reduce((t, k) => t + F.many(n, wrong[k], mask(l), FIRES / 5, NEW + k * FIRES / 5).mean / 5, 0)
    out.wrong = [lost([]), lost(list)]; out.wrongOthers = others(lost)
    yield 'What if fire jumps further?'
    out.jumpHalf = [mean([], further[1]), mean(list, further[1])]
    out.jumpOne = [mean([], WIND), mean(list, WIND)]
    out.calm = [mean(calm), mean(calm, WIND)] // the ten picked for ordinary days only: on an ordinary day and one metre further
    out.windy = others(l => mean(l, WIND)) // one metre further
    for (const k in out) if (k !== 'list' && k !== 'reach') out[k] = Array.isArray(out[k]) ? out[k].map(Math.round) : Math.round(out[k])
    return out
  }

  const file = r => `// Written by test.js. Every test result on the page comes from this file.\nconst RESULTS = ${JSON.stringify(r)}\nif (typeof module !== 'undefined') module.exports = RESULTS\n`
  return { run, file }
})()

if (typeof module !== 'undefined') {
  const work = Test.run()
  let step = work.next()
  while (!step.done) { console.log(step.value); step = work.next() }
  console.log(step.value)
  if (process.argv[2] === 'save') require('fs').writeFileSync(__dirname + '/results.js', Test.file(step.value))
}
