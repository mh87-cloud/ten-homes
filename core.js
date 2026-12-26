// Distances are in metres. Works in the browser and in Node.
const Fire = (() => {
  // OpenStreetMap JSON (Overpass "out geom") -> homes with corner points in metres
  function homes(osm) {
    const w = osm.elements.filter(e => e.geometry && e.geometry.length > 3), o = w[0].geometry[0]
    const kx = 111320 * Math.cos(o.lat * Math.PI / 180), ky = 110574
    return w.map(e => {
      const p = e.geometry.map(g => [(g.lon - o.lon) * kx, (g.lat - o.lat) * ky]), x = p.map(q => q[0]), y = p.map(q => q[1])
      return { id: e.id, p, box: [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)] }
    })
  }
  // the small map file (kibera.js) -> the same homes. Its corners are in tenths of a metre.
  function read(map) {
    return map.buildings.map(([id, ...c]) => {
      const p = []; for (let i = 0; i < c.length; i += 2) p.push([c[i] / 10, c[i + 1] / 10]); p.push(p[0])
      const x = p.map(q => q[0]), y = p.map(q => q[1])
      return { id, p, box: [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)] }
    })
  }
  const toLine = (p, a, b) => {
    const x = b[0] - a[0], y = b[1] - a[1], l = x * x + y * y, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / l)) : 0
    return Math.hypot(p[0] - a[0] - t * x, p[1] - a[1] - t * y)
  }
  function gap(p, q) {
    let m = 1e9
    for (let i = 1; i < p.length; i++) for (let j = 1; j < q.length; j++) m = Math.min(m, toLine(p[i], q[j - 1], q[j]), toLine(q[j], p[i - 1], p[i]))
    return m
  }
  // every pair of homes closer than `reach` -> [i, j, gap]
  function pairs(H, reach = 4, cell = 30) {
    const grid = new Map(), seen = new Set(), out = []
    H.forEach(({ box: b }, i) => {
      for (let x = Math.floor((b[0] - reach) / cell); x <= Math.floor((b[2] + reach) / cell); x++)
        for (let y = Math.floor((b[1] - reach) / cell); y <= Math.floor((b[3] + reach) / cell); y++) {
          const k = x + ',' + y; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i)
        }
    })
    for (const l of grid.values()) for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) {
      const i = l[a], j = l[b], k = i * H.length + j, u = H[i].box, v = H[j].box
      if (seen.has(k)) continue; seen.add(k)
      if (u[0] - reach > v[2] || v[0] - reach > u[2] || u[1] - reach > v[3] || v[1] - reach > u[3]) continue
      const g = gap(H[i].p, H[j].p); if (g <= reach) out.push([i, j, g])
    }
    return out
  }
  // Chance that fire crosses a gap: exactly 97%, 52% and 5% at 1, 2 and 3 m (Wang and others, 2021), smooth between, none past 4 m
  function chance(g) {
    if (g > 4) return 0
    const z = g < 2 ? 3.476 - 3.396 * (g - 1) : 0.080 - 3.024 * (g - 2)
    return 1 / (1 + Math.exp(-z))
  }
  // Luck between 0 and 1, always the same for the same two numbers. Fire number 12 meets the same luck with and without protection.
  function luck(a, b) {
    let t = Math.imul(a + 1, 0x9E3779B1) ^ Math.imul(b + 7, 0x85EBCA6B)
    t = Math.imul(t ^ t >>> 15, 0x2C1B3C6D); t = Math.imul(t ^ t >>> 12, 0x297A2D39)
    return ((t ^ t >>> 15) >>> 0) / 4294967296
  }
  const dice = seed => { let k = 0; return () => luck(seed, k++) }
  // One fire. Returns the homes in the order they catch, with the step they catch in. A protected home burns only if the fire starts in it, and it passes nothing on.
  function burn(near, start, safe, fire) {
    const step = new Map([[start, 0]]), q = [start]
    if (!safe[start]) for (let h = 0; h < q.length; h++) for (const [j, c, e] of near[q[h]]) if (!safe[j] && !step.has(j) && luck(fire, e) < c) { step.set(j, step.get(q[h]) + 1); q.push(j) }
    return q.map(i => [i, step.get(i)])
  }
  function neighbours(n, P, f = chance) {
    const A = Array.from({ length: n }, () => [])
    P.forEach(([i, j, g], e) => { const c = f(g); if (c > 0) { A[i].push([j, c, e]); A[j].push([i, c, e]) } })
    return A
  }
  // Many fires, each from a home picked by chance. The same fires every time, so two plans can be compared fairly.
  function many(n, near, safe, runs, first = 0) {
    const size = []
    for (let f = first; f < first + runs; f++) size.push(burn(near, Math.floor(luck(f, 1e9) * n), safe, f).length)
    size.sort((a, b) => a - b)
    return { mean: size.reduce((a, b) => a + b, 0) / runs, worst: size[runs - 1], big: size.filter(x => x >= 100).length / runs }
  }
  // Which homes are joined by a gap of `reach` metres or less -> for every home, the homes it is joined to
  function joined(n, P, reach) {
    const A = Array.from({ length: n }, () => [])
    for (const [i, j, g] of P) if (g <= reach) { A[i].push(j); A[j].push(i) }
    return A
  }
  // The separate groups that are left when the homes in `gone` are taken away
  function islands(A, gone, from) {
    const seen = new Set(), out = []
    for (const s of from) {
      if (gone[s] || seen.has(s)) continue
      const c = [s]; seen.add(s)
      for (let h = 0; h < c.length; h++) for (const j of A[c[h]]) if (!gone[j] && !seen.has(j)) { seen.add(j); c.push(j) }
      out.push(c)
    }
    return out
  }
  // The same map on a windy day: fire jumps `jump` metres further
  const windy = (n, P, jump) => neighbours(n, P, g => chance(Math.max(0, g - jump)))
  // Does the protection of home i hold in this fire? `often` is how often it does, from 0 to 1.
  const holds = (fire, i, often) => often === 1 || luck(fire + 5e6, i) < often
  // Practice fires, used only to choose the ten: the fires `first`, `first + every` and so on, below `runs`.
  // For each fire: the homes it reaches when nothing is protected (ids), the homes that each of them passes it to
  // (home v passes it to the homes to[from[v]] up to to[from[v + 1] - 1]), and whether protection would hold in each of them (ok).
  function practice(near, runs, often = 1, first = 0, every = 1) {
    const fires = []
    for (let f = first; f < runs; f += every) {
      const ids = [Math.floor(luck(f, 1e9) * near.length)], place = new Map([[ids[0], 0]]), from = [0], to = []
      for (let v = 0; v < ids.length; v++) {
        for (const [j, c, e] of near[ids[v]]) if (luck(f, e) < c) {
          if (!place.has(j)) { place.set(j, ids.length); ids.push(j) }
          to.push(place.get(j))
        }
        from.push(to.length)
      }
      fires.push([...[ids, from, to].map(x => Int32Array.from(x)), Uint8Array.from(ids, i => holds(f, i, often) ? 1 : 0)])
    }
    return fires
  }
  // Four kinds of day: an ordinary one, one on which protection holds only half the time, and two on which fire jumps further
  const PRACTICE = 800, DAYS = [{ jump: 0, often: 1 }, { jump: 0, often: .5 }, { jump: .5, often: 1 }, { jump: 1, often: 1 }]
  const allDays = (n, P) => DAYS.flatMap(({ jump, often }, k) => practice(windy(n, P, jump), PRACTICE, often, k, DAYS.length))
  // For every home: how many homes would these fires spare if it were protected too? It spares itself, and every home that the fire
  // can only reach through it. One walk through each fire finds them all (Tarjan's method for cut points).
  function spared(n, fires, safe) {
    const sum = new Float64Array(n), [seen, low, size, behind, parent, at, path] = Array.from({ length: 7 }, () => new Int32Array(n))
    let burnt = 0, time, top
    for (const [ids, from, to, ok] of fires) {
      if (safe[ids[0]] && ok[0]) { burnt++; continue } // only the protected home that it starts in
      const enter = (v, u) => { path[top] = v; parent[v] = u; seen[v] = low[v] = time++; size[v] = 1; behind[v] = 0; at[v] = from[v] }
      seen.fill(-1, 0, ids.length); time = top = 0; enter(0, -1)
      while (top >= 0) {
        const v = path[top], u = parent[v]
        if (at[v] < from[v + 1]) {
          const w = to[at[v]++]
          if (w === u || safe[ids[w]] && ok[w]) continue
          if (seen[w] < 0) { top++; enter(w, v) } else if (seen[w] < low[v]) low[v] = seen[w]
        } else {
          top--; if (ok[v]) sum[ids[v]] += v ? 1 + behind[v] : size[0] - 1
          if (u >= 0) { size[u] += size[v]; if (low[v] < low[u]) low[u] = low[v]; if (low[v] >= seen[u]) behind[u] += size[v] }
        }
      }
      burnt += size[0]
    }
    return { burnt, sum }
  }
  // Which homes to protect. On ordinary days: one at a time, the home that would spare the most others. Then each one is swapped for a better
  // one, for as long as a swap spares at least one more home in an average fire. Then the same swaps again on all four kinds of day, so that the
  // list also holds when the wind blows. It can start from a list that is already there: then only the last part runs. Without `bad`, the last part is left out.
  // It works in steps, so that a page can stay alive while it runs. Each yield says what comes next.
  function* planSteps(n, P, count, start = [], bad = true) {
    yield 'Lighting the practice fires'
    const list = [...start], safe = new Uint8Array(n); list.forEach(i => safe[i] = 1)
    const best = sum => { let m = -1; for (let i = 0; i < n; i++) if (!safe[i] && (m < 0 || sum[i] > sum[m])) m = i; return m }
    function* swap(fires, day) {
      for (let round = 1, better = true; better; round++) {
        better = false
        for (let k = 0; k < count; k++) {
          yield `Is there a better building ${k + 1}? ${day}, round ${round}`
          safe[list[k]] = 0
          const { sum } = spared(n, fires, safe), m = best(sum)
          if (sum[m] >= sum[list[k]] + fires.length) { list[k] = m; better = true }
          safe[list[k]] = 1
        }
      }
    }
    if (list.length < count) {
      const fires = practice(neighbours(n, P), PRACTICE)
      while (list.length < count) {
        yield `Picking building ${list.length + 1} of ${count}`
        const m = best(spared(n, fires, safe).sum); safe[m] = 1; list.push(m)
      }
      yield* swap(fires, 'Ordinary days')
    }
    if (!bad) return list
    yield 'Lighting fires on windy days'
    yield* swap(allDays(n, P), 'All days')
    return list
  }
  // One natural neighbourhood: the biggest group of homes joined by gaps of `near` metres or less
  function neighbourhood(H, near = 3) {
    return islands(joined(H.length, pairs(H), near), new Uint8Array(H.length), [...H.keys()]).sort((a, b) => b.length - a.length)[0].map(i => H[i])
  }
  return { homes, read, pairs, chance, luck, dice, burn, neighbours, many, joined, islands, windy, holds, practice, allDays, spared, PRACTICE, planSteps, neighbourhood }
})()
if (typeof module !== 'undefined') module.exports = Fire
