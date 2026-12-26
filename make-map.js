// Makes kibera.js, the small map that the page uses, from the full OpenStreetMap download.
// 1. Send this query to https://overpass-api.de/api/interpreter and save the answer as kibera.json:
//    [out:json][timeout:60];way["building"](-1.3170,36.7800,-1.3090,36.7930);out geom;
// 2. node make-map.js kibera.json
const Small = (() => {
  const F = typeof module !== 'undefined' ? require('./core.js') : Fire
  return osm => {
    const H = F.neighbourhood(F.homes(osm)), left = Math.min(...H.map(h => h.box[0])), low = Math.min(...H.map(h => h.box[1]))
    const rows = H.map(h => [h.id, ...h.p.slice(0, -1).flatMap(([x, y]) => [Math.round((x - left) * 10), Math.round((y - low) * 10)])])
    return `// One neighbourhood of Kibera, Nairobi. © OpenStreetMap contributors, open licence (ODbL): https://www.openstreetmap.org/copyright
// Each row is one building: its OpenStreetMap number, then its corners as x, y, x, y in tenths of a metre (x to the east, y to the north).
const KIBERA = { date: '${osm.osm3s.timestamp_osm_base.slice(0, 10)}', buildings: [
${rows.map(r => JSON.stringify(r)).join(',\n')}
] }
if (typeof module !== 'undefined') module.exports = KIBERA
`
  }
})()
if (typeof module !== 'undefined') { const fs = require('fs'); fs.writeFileSync(__dirname + '/kibera.js', Small(JSON.parse(fs.readFileSync(process.argv[2], 'utf8')))) }
