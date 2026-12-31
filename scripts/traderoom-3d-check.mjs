import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
const html=fs.readFileSync(new URL('../public/traderoom/3d.html',import.meta.url),'utf8')
const fixture=html.match(/<script id="fixture" type="application\/json">([\s\S]*?)<\/script>/)[1]
test('same exact synthetic fixture and no private user asset embedded in public source',()=>{
 const sha=createHash('sha256').update(fixture).digest('hex')
 assert.equal(sha,'835d1ab112972bb71311cc479f20b05b3b8a72f4f2f663783e1eee51439a86c8')
 assert.ok(html.includes(sha));assert.doesNotMatch(html,/data:image\/jpeg;base64/)
 const data=JSON.parse(fixture);assert.equal(data.roster.length,12);assert.equal(data.events.length,12)
})
test('genuine depth-tested WebGL meshes and event-position replay, no runtime network',()=>{
 assert.match(html,/getContext\("webgl"/);assert.match(html,/gl.enable\(gl.DEPTH_TEST\)/);assert.match(html,/gl.drawArrays\(gl.TRIANGLES/);assert.match(html,/function agentMesh\(/);assert.match(html,/requestAnimationFrame\(frame\)/);assert.match(html,/function position\(name\)/);assert.match(html,/if\(playing\)\{elapsed\+=delta/);assert.match(html,/prefers-reduced-motion/);assert.match(html,/connect-src 'none'/);assert.doesNotMatch(html,/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource)\s*\(|\/api\/trade|sendOrder|placeOrder/)
})
test('embedded licensed design fonts and exact source hashes; approved visual palette present',()=>{
 const hashes=[...html.matchAll(/data:font\/woff2;base64,([A-Za-z0-9+/=]+)'/g)].map(m=>createHash('sha256').update(Buffer.from(m[1],'base64')).digest('hex'))
 assert.deepEqual(hashes,['575ab2f1149aed13f8eb93ef8bef7a1a80a84fe5104bae416c74757683742a6d','96065785398c97f83cf8069603d8cf8ff16e07d84e0cc25858a8f4187c3969a1','cb93c65d81cf7b6e65497772caad112d6ff9148e77e964e74b07c958bb040d98','bec5cb12f6f0ef6b7c4c3629e16c110d5fd5b5a222ad4f7c2af968aa5b21e2e5'])
 for(const color of ['#0A0A0F','#0F1A14','#C8A96E','#1A2820','#E8E8E8'])assert.ok(html.includes(color))
 for(const name of ['orbitron','inter','jetbrains-mono'])assert.match(fs.readFileSync(new URL('../public/traderoom/licenses/'+name+'-OFL.txt',import.meta.url),'utf8'),/SIL OPEN FONT LICENSE/)
})
