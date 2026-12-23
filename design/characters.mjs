// Character profile sheets: four original characters, drawn by code in the ninja's style
// (about three heads tall, wide stance, dark flat shading, glowing edge lines).
// node design/characters.mjs <output folder>  ->  index.html + pictures
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import sharp from 'sharp';

const INK = '#15122b';
const p = (d, fill, line = INK, w = 3) => `<path d="${d}" fill="${fill}" stroke="${line}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const l = (d, line, w = 3) => p(d, 'none', line, w);
const o = (x, y, rx, ry, fill, line = INK, w = 3) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${line}" stroke-width="${w}"/>`;
const flip = s => `<g transform="translate(300 0) scale(-1 1)">${s}</g>`;
const both = s => s + flip(s);
const turned = (v, s) => v === 'right' ? `<g transform="translate(43 0) scale(.8 1)">${s}</g>` : s; // a face looking to the side
const at = (dx, dy, s) => `<g transform="translate(${dx} ${dy})">${s}</g>`;

// ---------- 1. Vizard: a master of disguise who changes faces ----------
const W = { a: '#5b2a6e', b: '#3b1a4d', rim: '#ff8a5c', bone: '#fbf0dc', shade: '#e3cdb4' };
function moon(mood) { // the porcelain face
  let s = p('M108 84 Q150 58 192 84 Q196 130 150 158 Q104 130 108 84Z', W.bone) + p('M150 70 Q180 70 192 84 Q196 130 150 158Z', W.shade, 'none', 0);
  if (mood === 'ready') s += both(p('M118 102 Q130 88 142 104 Q130 110 118 102Z', INK)) + l('M130 130 Q152 144 174 126', INK, 4) + p('M127 112 L132 122 L122 122Z', '#e4475b', 'none', 0);
  if (mood === 'happy') s += both(l('M117 106 Q129 90 142 106', INK, 5)) + p('M126 122 Q150 130 174 122 Q170 148 150 149 Q130 148 126 122Z', '#e4475b') + l('M133 128 Q150 133 167 128', '#fff', 4);
  if (mood === 'angry') s += both(p('M116 92 L143 106 Q130 116 119 106Z', INK)) + l('M128 140 L136 130 L144 140 L152 130 L160 140 L170 130', INK, 4);
  if (mood === 'hit') s += both(o(130, 102, 11, 13, '#fff') + o(130, 104, 3.5, 4, INK)) + o(150, 136, 8, 10, INK) + l('M172 70 L164 84 L174 92 L166 104', INK, 2.5);
  return s;
}
function vizardHead(v, mood = 'ready') {
  const horn = p('M112 62 C88 26 48 40 40 88 C58 74 80 80 98 104Z', W.a, W.rim) + p('M98 104 C82 82 60 74 40 88 C52 60 78 58 104 82Z', W.b, 'none', 0) + o(40, 94, 9, 9, '#ffc857') + l('M35 96 H45', INK, 2);
  const hood = p('M150 42 C104 42 90 82 95 122 C98 154 126 168 150 168 C174 168 202 154 205 122 C210 82 196 42 150 42Z', W.a, W.rim);
  if (v === 'back') return both(horn) + hood + p('M150 44 C196 44 208 84 203 122 C200 152 174 166 150 166Z', W.b, 'none', 0) + l('M150 44 V166', W.rim, 2);
  return both(horn) + hood + (v === 'right' ? `<g transform="translate(41 2) scale(.82 1)">${moon(mood)}</g>` : at(0, 2, moon(mood)));
}
const tiny = (x, y, mood, r = 0, k = .3) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k}) translate(-150 -110)">${moon(mood)}</g>`;
function vizard(v, { mood = 'ready', breath = 0, sway = 0, squash = 1 } = {}) {
  if (v === 'right') return vizardSide(null);
  const d = v === 'right' ? 10 : 0;
  const leg = p('M122 246 L110 306 L140 306 L148 250Z', '#2a2446') + l('M117 270 L144 272 M113 290 L142 291', '#ff8a5c', 4) + p('M112 304 L140 304 L141 326 L88 328 Q82 312 112 304Z', W.b, W.rim) + o(88, 320, 5, 5, '#ffc857');
  const arm = p('M114 168 C86 176 74 204 64 236 L98 248 C104 224 118 210 124 200Z', W.a, W.rim) + p('M64 236 L98 248 L94 258 L58 245Z', '#ff8a5c') + p('M66 248 Q58 268 72 274 Q90 276 92 256Z', W.bone);
  let s = both(at(0, breath * .6, arm));
  s += p('M112 162 L188 162 L216 280 L188 266 L170 286 L150 268 L130 286 L112 266 L84 280Z', W.a, W.rim) + p('M150 162 L188 162 L216 280 L188 266 L170 286 L150 268Z', W.b, 'none', 0);
  if (v === 'back') s += l('M150 168 V266', W.rim, 2) + tiny(128, 214, 'happy', -10, .42) + tiny(172, 214, 'angry', 10, .42) + tiny(150, 246, 'hit', 0, .36);
  else s += at(d, 0, l('M150 168 V266', W.rim, 2) + p('M163 194 L183 190 L186 208 L166 212Z', '#ff8a5c') + l('M168 197 L181 205 M180 195 L170 207', '#ffc857', 2) + p('M108 222 L192 222 L195 234 L105 234Z', '#ffc857') + tiny(122, 242, 'happy', -8) + tiny(150, 246, 'angry') + tiny(178, 242, 'hit', 8));
  s += p('M102 158 L116 184 L128 168 L139 190 L150 170 L161 190 L172 168 L184 184 L198 158 Q150 178 102 158Z', '#ff8a5c');
  return both(leg) + at(0, breath, s) + `<g transform="translate(0 ${breath * 1.7}) rotate(${sway} 150 160) translate(150 0) scale(${squash} 1) translate(-150 0)">${vizardHead(v, mood)}</g>`;
}

// Seen from the side. t = 0..1 through one walk (two steps), null = standing.
function vizardSide(t) {
  const walk = t !== null, a = (t ?? 0) * 2 * Math.PI, rad = Math.PI / 180;
  const limb = (x, y, a1, l1, a2, l2) => { const kx = x + Math.sin(a1 * rad) * l1, ky = y + Math.cos(a1 * rad) * l1; return [x, y, kx, ky, kx + Math.sin(a2 * rad) * l2, ky + Math.cos(a2 * rad) * l2]; };
  const legAt = f => { const h = walk ? 30 * Math.sin(f) : 4, bend = walk ? 6 + 52 * Math.max(0, Math.cos(f)) ** 1.5 : 2; return { j: limb(148, 240, h, 36, h - bend, 40), foot: walk ? -(h - bend) * .55 - (Math.sin(f) > .5 ? 10 : 0) : 0 }; };
  const near = legAt(a), far = legAt(a + Math.PI);
  const lift = 318 - Math.max(near.j[5], far.j[5]); // the lower foot stays on the ground
  const tube = ([x, y, kx, ky, ex, ey], w, fill, rim) => [[w + 6, INK], [w + 3, rim], [w - 2, fill]].map(([n, c]) => `<path d="M${x} ${y} L${kx} ${ky} L${ex} ${ey}" fill="none" stroke="${c}" stroke-width="${n}" stroke-linejoin="round" stroke-linecap="round"/>`).join('');
  const leg = ({ j, foot }, dark) => tube(j, 20, dark ? '#1c1833' : '#2a2446', dark ? '#a8563c' : W.rim) + `<g transform="translate(${j[4]} ${j[5]}) rotate(${foot})">${p('M-14 -10 L13 -10 Q36 -4 40 8 L-14 9Z', dark ? '#2b1239' : W.b, dark ? '#a8563c' : W.rim) + o(40, 1, 5, 5, '#ffc857')}</g>`;
  const arm = (f, dark) => { const u = walk ? 34 * Math.sin(f) : 6, j = limb(148, 180, u, 32, u + 20 + (walk ? 12 * Math.sin(f) : 0), 26); return o(j[4] + 3, j[5] + 9, 11, 12, dark ? W.shade : W.bone) + tube(j, 25, dark ? W.b : W.a, dark ? '#a8563c' : W.rim) + o(j[4], j[5] + 1, 14, 6, '#ff8a5c'); };
  const swing = walk ? 9 * Math.sin(a * 2 - .8) : 0, bell = walk ? 7 * Math.sin(a * 2 - 1.2) : 0;
  const coat = p(`M126 164 L170 164 Q184 206 ${196 + swing / 2} 266 L${174 + swing / 2} 254 L${156 + swing / 2} 276 L${134 - swing / 2} 258 L${98 - swing} 284 Q112 214 126 164Z`, W.a, W.rim) + p(`M126 164 Q138 164 142 165 Q124 220 ${116 - swing} 272 L${98 - swing} 284 Q112 214 126 164Z`, W.b, 'none', 0) + p('M113 222 L189 222 L191 234 L111 234Z', '#ffc857') + tiny(140 - swing * .3, 243, 'happy', swing) + tiny(174 + swing * .3, 243, 'angry', swing);
  const collar = p('M116 158 L124 182 L136 168 L146 188 L156 170 L168 186 L180 158 Q150 174 116 158Z', '#ff8a5c');
  const horn = (dy, d) => p(`M118 58 C92 26 50 42 ${38 - bell / 2} ${98 + dy} C58 80 84 84 104 104Z`, d ? W.b : W.a, W.rim) + o(38 - bell / 2, 104 + dy, 9, 9, '#ffc857') + l(`M${33 - bell / 2} ${106 + dy} h10`, INK, 2);
  const head = `<g transform="translate(300 0) scale(-1 1)">${at(24, 8, `<g transform="translate(26 6) scale(.8)">${horn(bell, true)}</g>`)}</g>` + horn(-bell, false)
    + p('M146 42 C102 42 88 84 94 124 C98 154 124 168 148 168 C176 168 196 154 198 124 C202 84 188 42 146 42Z', W.a, W.rim) + p('M146 44 C104 44 90 84 96 124 C100 152 122 164 140 166 C112 140 104 80 146 44Z', W.b, 'none', 0)
    + p('M160 80 Q186 68 200 84 L203 104 L213 119 L202 124 Q200 142 178 158 Q148 124 160 80Z', W.bone) + p('M160 80 Q166 77 172 76 Q162 116 184 153 L178 158 Q148 124 160 80Z', W.shade, 'none', 0)
    + p('M178 103 Q188 90 199 103 Q189 110 178 103Z', INK) + l('M176 128 Q186 142 200 133', INK, 4) + p('M184 111 L189 121 L179 121Z', '#e4475b', 'none', 0);
  const lean = walk ? 3 : 0;
  return at(0, lift, leg(far, true) + `<g transform="rotate(${lean} 150 250)">${arm(a, true)}</g>` + leg(near, false) + `<g transform="rotate(${lean} 150 250)">${coat + collar + at(0, walk ? 1.5 * Math.cos(a * 2) : 0, head) + arm(a + Math.PI, false)}</g>`);
}
// 25 pictures each; the last one leads back into the first.
const FRAMES = 25;
const walkFrame = i => vizardSide(i / FRAMES);
const idleFrame = i => { // breathes, then swaps to the laughing face and back
  const a = i / FRAMES * 2 * Math.PI, gap = Math.min(Math.abs(i - 10), Math.abs(i - 19));
  return vizard('front', { breath: 1.6 * (1 - Math.cos(a * 2)), sway: 2 * Math.sin(a), mood: i >= 10 && i < 19 ? 'happy' : 'ready', squash: gap === 0 ? .8 : gap === 1 ? .9 : 1 });
};

// ---------- 2. Ironshell: a sea turtle who boxes ----------
const T = { a: '#5f86a6', b: '#41617f', rim: '#ffd27a', shell: '#c4643a', shellB: '#8d3f2c', belly: '#f3dcae', glove: '#d8344f', gloveB: '#9c1f3c' };
function ironshellHead(v, mood = 'ready') {
  let s = p('M150 52 C108 52 92 84 98 118 C102 148 128 160 150 160 C172 160 198 148 202 118 C208 84 192 52 150 52Z', T.a, INK) + p('M150 53 C192 53 207 84 201 118 C197 147 172 158 150 158 C188 140 190 80 150 53Z', T.b, 'none', 0);
  const spots = o(128, 68, 7, 5, T.b, 'none', 0) + o(148, 62, 5, 4, T.b, 'none', 0) + o(166, 72, 6, 4, '#34506b', 'none', 0);
  if (v === 'back') return s + spots + o(140, 90, 8, 6, T.b, 'none', 0) + o(168, 100, 7, 5, '#34506b', 'none', 0);
  s += spots;
  let eye = '', mouth = '', brow = p('M110 88 Q124 74 142 88 Q126 88 112 97Z', '#fff');
  if (mood === 'ready') { eye = o(128, 104, 11, 10, '#fff') + o(130, 105, 5, 6, INK, 'none', 0) + p('M116 100 Q128 90 140 100 L140 95 Q128 86 116 95Z', T.b, 'none', 0); }
  if (mood === 'happy') eye = l('M117 107 Q128 93 139 107', INK, 5);
  if (mood === 'angry') { eye = p('M116 98 L141 106 Q132 116 120 110Z', '#fff') + o(131, 106, 4, 4, INK, 'none', 0); brow = p('M108 82 L144 96 L142 104 L110 94Z', '#fff'); }
  if (mood === 'hit') eye = l('M119 97 L137 112 M137 97 L119 112', INK, 5);
  mouth = mood === 'happy' ? p('M134 138 Q150 142 166 138 Q162 153 150 153 Q138 153 134 138Z', '#7a2338') : mood === 'hit' ? o(150, 146, 8, 7, '#7a2338') : l('M138 147 Q150 143 162 147', INK, 3);
  const tash = p('M150 122 C136 118 116 124 98 146 C116 146 138 144 150 132Z', '#fff') + l('M112 140 Q126 132 140 130', '#c9d6e2', 2);
  return s + turned(v, both(eye + brow) + mouth + both(tash) + o(150, 121, 10, 7, '#7ba3c2'));
}
function shellShape(dx = 0) {
  const spikes = [[74, 176, 48, 168, 70, 198], [68, 208, 40, 212, 70, 232], [76, 240, 52, 258, 90, 258]].map(([a, b, c, e, f, g]) => p(`M${a} ${b} L${c} ${e} L${f} ${g}Z`, T.belly)).join('');
  return at(dx, 0, both(spikes) + p('M150 142 C92 142 66 180 68 216 C70 254 108 276 150 276 C192 276 230 254 232 216 C234 180 208 142 150 142Z', T.shell, T.rim) + p('M150 143 C208 143 232 180 230 216 C228 252 192 274 150 274 C204 246 204 178 150 143Z', T.shellB, 'none', 0));
}
function ironshell(v) {
  const d = v === 'right' ? 10 : 0;
  const leg = p('M116 252 L106 296 Q90 314 86 326 L140 326 L146 262Z', T.a) + o(96, 322, 4, 3, T.belly, 'none', 0) + o(108, 323, 4, 3, T.belly, 'none', 0) + p('M108 246 L150 250 L148 284 L104 280Z', '#264d73', T.rim);
  const arm = p('M112 170 C88 176 76 194 70 216 L94 226 C100 208 112 200 120 196Z', T.a) + p('M66 208 L98 220 L94 232 L62 220Z', '#fff') + p('M62 222 C40 224 32 250 46 264 C62 278 92 270 96 248 C98 236 92 230 88 230Z', T.glove, INK) + p('M46 264 C62 278 92 270 96 248 C84 262 62 264 40 254Z', T.gloveB, 'none', 0) + l('M52 234 Q60 228 68 232', '#ffb3bd', 3);
  if (v === 'back') return both(leg) + both(arm) + ironshellHead(v) + shellShape() + p('M150 172 L176 188 V218 L150 234 L124 218 V188Z', T.shell, T.rim) + l('M150 172 V143 M176 188 L212 168 M176 218 L214 240 M150 234 V274 M124 218 L86 240 M124 188 L88 168', T.rim, 3) + p('M150 186 L158 206 L150 200 L142 206Z', T.belly);
  let s = shellShape(v === 'right' ? -20 : 0) + both(leg) + p('M150 152 C116 152 104 184 106 214 C108 244 128 256 150 256 C172 256 192 244 194 214 C196 184 184 152 150 152Z', T.belly) + at(d, 0, l('M150 160 V254 M110 190 Q150 200 186 190 M108 220 Q150 230 188 220', '#cfae78', 3));
  s += p('M104 242 Q150 258 196 242 L196 254 Q150 270 104 254Z', '#e9e2cf') + l('M116 248 L120 260 M134 252 L138 264 M154 253 L156 265 M174 250 L176 261', '#a8946a', 2) + both(arm);
  return s + ironshellHead(v);
}

// ---------- 3. Furnax: a giant steam robot ----------
const B = { a: '#c97b45', b: '#8a4a2f', hi: '#efb27a', iron: '#38445f', ironB: '#252d47', rim: '#6ff0e0', fire: '#ffb02e' };
const rivet = (...c) => c.map(([x, y]) => o(x, y, 2.6, 2.6, B.hi, B.b, 1)).join('');
function furnaxHead(v, mood = 'ready') {
  const d = v === 'right' ? 18 : 0;
  let s = p('M136 34 L164 34 L161 66 L139 66Z', B.iron) + p('M130 26 H170 V38 H130Z', B.ironB, B.rim, 2.5) + o(160, 14, 9, 7, '#cfd6e6', 'none', 0) + o(174, 4, 6, 5, '#aab3c9', 'none', 0);
  s += both(p('M100 96 H86 V124 H100Z', B.iron, B.rim, 2.5)) + p('M98 138 V104 C98 72 122 60 150 60 C178 60 202 72 202 104 V138Z', B.a) + p('M150 61 C178 61 200 73 200 104 V136 H168 C184 108 178 76 150 61Z', B.b, 'none', 0) + p('M92 134 H208 V150 H92Z', B.iron, B.rim, 2.5) + l('M112 88 Q118 74 134 70', B.hi, 4);
  if (v === 'back') return s + l('M150 62 V134', B.b, 3) + rivet([118, 98], [118, 118], [182, 98], [182, 118], [140, 84], [140, 118], [160, 84], [160, 118]);
  const glow = { ready: '#6ff0e0', happy: '#a7f06f', angry: '#ff5a4a', hit: '#7d8aa8' }[mood];
  const lens = { ready: o(150, 102, 13, 13, glow, '#fff', 2) + o(154, 97, 4, 4, '#fff', 'none', 0), happy: l('M134 108 Q150 86 166 108', glow, 8), angry: p('M130 94 L170 94 L158 112 L142 112Z', glow, '#fff', 2), hit: l('M140 92 L160 112 M160 92 L140 112', glow, 6) }[mood];
  return s + at(d, 0, o(150, 102, 30, 28, B.iron, B.hi, 4) + o(150, 102, 22, 21, '#0f1327', INK, 2) + lens + rivet([150, 74], [122, 102], [178, 102], [150, 130]));
}
function furnax(v) {
  const d = v === 'right' ? 12 : 0;
  const leg = p('M116 252 H142 V290 H116Z', B.iron) + l('M116 264 H142 M116 276 H142', B.rim, 2.5) + p('M106 286 H146 L150 326 H88 Q86 300 106 286Z', B.a) + p('M88 316 H150 V328 H86Z', B.ironB, B.rim, 2.5);
  const arm = p('M78 182 L98 192 L82 226 L58 216Z', B.iron) + l('M70 198 L91 208 M64 208 L86 218', B.rim, 2.5) + o(96, 176, 23, 21, B.a) + l('M82 168 Q90 158 102 160', B.hi, 4) + p('M42 220 L88 224 L90 262 Q68 282 38 262Z', B.a) + p('M38 250 L90 250 L90 262 Q68 282 38 262Z', B.b, 'none', 0) + l('M52 252 V270 M66 252 V274 M79 252 V270', INK, 3) + rivet([50, 232], [66, 234], [81, 236]);
  let s = both(leg);
  const tank = 'M150 148 C104 148 92 176 94 208 C96 246 118 262 150 262 C182 262 204 246 206 208 C208 176 196 148 150 148Z';
  s += p(tank, B.a) + p('M150 149 C196 149 206 176 204 208 C202 246 182 260 150 260 C190 232 190 176 150 149Z', B.b, 'none', 0) + p('M96 222 Q150 240 204 222 L201 236 Q150 254 99 236Z', B.iron, B.rim, 2.5);
  if (v === 'back') s += both(p('M118 164 H142 V222 H118Z', B.iron, B.rim, 2.5) + l('M118 178 H142 M118 208 H142', B.hi, 3)) + o(150, 192, 15, 15, '#f7efe0', B.hi, 4) + l('M150 192 L158 183', '#d8344f', 3);
  else s += at(d, 0, p('M126 176 Q150 166 174 176 V214 Q150 222 126 214Z', '#4a1712', B.hi, 4) + p('M132 210 Q134 192 142 198 Q148 176 156 194 Q164 188 168 210 Q150 216 132 210Z', B.fire, '#ff6a2b', 3) + l('M138 172 V216 M150 170 V218 M162 172 V216', B.iron, 3.5)) + rivet([108, 190], [108, 206], [192, 190], [192, 206]);
  return s + both(arm) + furnaxHead(v);
}

// ---------- 4. Volley: a football star ----------
const F = { skin: '#a8673f', skinB: '#814a2e', hair: '#2d1733', hairB: '#4b2650', kit: '#6a35c9', kitB: '#472190', rim: '#c6ff4a', boot: '#ff4f9a' };
function volleyHead(v, mood = 'ready') {
  const puffs = [[96, 78, 24], [112, 48, 26], [150, 36, 28], [188, 48, 26], [204, 78, 24], [92, 110, 20], [208, 110, 20]];
  const hair = puffs.map(([x, y, r]) => o(x, y, r, r, F.hair, F.rim, 2.5)).join('') + o(150, 84, 58, 50, F.hair, 'none', 0) + [[104, 54], [138, 34], [176, 44], [90, 84]].map(([x, y]) => l(`M${x - 8} ${y + 4} Q${x} ${y - 10} ${x + 9} ${y}`, F.hairB, 4)).join('');
  if (v === 'back') return p('M136 140 H164 V168 H136Z', F.skinB) + hair + o(150, 110, 54, 42, F.hair, 'none', 0) + l('M118 122 Q128 108 138 122 M156 134 Q166 120 178 132 M140 88 Q150 74 162 86', F.hairB, 4) + p('M97 88 Q150 108 203 88 L203 101 Q150 121 97 101Z', F.rim);
  let s = p('M138 146 H162 V170 H138Z', F.skinB) + hair + p('M106 92 Q106 156 150 160 Q194 156 194 92 Q150 72 106 92Z', F.skin) + p('M194 92 Q194 156 150 160 Q184 138 180 86Z', F.skinB, 'none', 0);
  let eye = o(128, 114, 10, 12, '#fff') + o(130, 115, 6, 8, INK, 'none', 0) + o(132, 111, 2.4, 2.4, '#fff', 'none', 0), brow = l('M116 98 Q126 92 138 98', F.hair, 5);
  let mouth = l('M138 141 Q152 150 166 137', INK, 3.5);
  if (mood === 'happy') { eye = l('M118 118 Q128 104 139 118', INK, 5); mouth = p('M134 134 Q150 139 168 134 Q164 153 150 153 Q137 152 134 134Z', '#fff'); }
  if (mood === 'angry') { brow = l('M114 97 L139 106', F.hair, 6); mouth = p('M136 138 H165 V148 H136Z', '#fff') + l('M145 138 V148 M155 138 V148', INK, 2); }
  if (mood === 'hit') { eye = l('M119 108 L137 122 M137 108 L119 122', INK, 5); mouth = o(150, 144, 8, 8, '#5b1a2c'); }
  s += p('M104 88 Q150 68 196 88 L195 101 Q150 81 105 101Z', F.rim);
  return s + turned(v, both(eye + brow) + mouth + o(150, 128, 4, 2.5, F.skinB, 'none', 0) + p('M116 128 l10 3 l-10 4z', '#ffb35c', 'none', 0) + p('M184 128 l-10 3 l10 4z', '#ffb35c', 'none', 0));
}
const ball = (x, y) => o(x, y, 23, 23, '#211a3d', F.rim, 3) + p(`M${x} ${y - 9} l9 7 l-3.5 10 h-11 l-3.5 -10Z`, F.boot, F.rim, 2) + l(`M${x} ${y - 9} v-13 M${x + 9} ${y - 2} l13 -4 M${x + 5.5} ${y + 8} l8 11 M${x - 5.5} ${y + 8} l-8 11 M${x - 9} ${y - 2} l-13 -4`, F.rim, 2.5);
function volley(v) {
  const d = v === 'right' ? 10 : 0;
  const leg = p('M124 246 L116 278 L140 280 L146 250Z', F.skin) + p('M115 274 L141 276 L136 310 L108 308Z', '#211a3d', F.rim) + l('M114 284 L139 286', F.rim, 3) + p('M108 304 L137 306 L139 326 H88 Q86 310 108 304Z', F.boot) + l('M96 330 v3 M112 330 v3 M128 330 v3', INK, 4);
  const arm = p('M96 200 L78 226 Q74 240 84 244 L94 242 L114 212Z', F.skin) + o(82, 243, 12, 12, F.skin) + p('M76 222 L98 234 L94 242 L72 231Z', F.rim) + p('M116 164 C98 168 90 186 84 204 L112 218 L126 192Z', F.kit, F.rim);
  let s = both(leg) + both(arm) + p('M114 162 Q150 176 186 162 L190 238 H110Z', F.kit, F.rim) + p('M150 170 Q170 170 186 162 L190 238 H160Z', F.kitB, 'none', 0) + p('M108 234 H192 L198 268 L154 270 L150 254 L146 270 L102 268Z', '#211a3d', F.rim) + p('M138 166 L150 182 L162 166 L156 162 H144Z', v === 'back' ? F.kit : F.skinB);
  s += v === 'back' ? p('M150 184 l6 14 h15 l-12 9 l5 15 l-14 -9 l-14 9 l5 -15 l-12 -9 h15Z', F.boot, F.rim, 2.5) : at(d, 0, p('M162 178 L126 212 L146 210 L136 234 L172 200 L152 202Z', F.boot, F.rim, 2.5));
  return s + volleyHead(v) + (v === 'back' ? '' : ball(226, 306));
}

// ---------- the sheets ----------
const heroes = [
  { id: 'vizard', en: 'Vizard', ar: 'فيزارد', role: 'The trickster', draw: vizard, head: vizardHead, rim: W.rim, colours: [W.a, W.b, W.rim, '#ffc857', W.bone], story: 'A master of disguise with a porcelain face for every mood, swapped in the middle of a fight. Nobody has seen the real one.', look: ['Moon-shaped porcelain face', 'Two-horned hood with bells', 'Spare faces on belt and back'], stats: [3, 3, 3], note: 'Balanced: same as the ninja today', move: 'Changes face on every bomb, win or hit' },
  { id: 'ironshell', en: 'Ironshell', ar: 'آيرون شيل', role: 'The tough one', draw: ironshell, head: ironshellHead, rim: T.rim, colours: [T.a, T.shell, T.belly, T.glove, '#264d73'], story: 'A veteran sea turtle and undefeated heavyweight champion. Slow to start, very hard to knock down.', look: ['White moustache and eyebrows', 'Spiked copper shell', 'Red boxing gloves, rope belt'], stats: [4, 2, 3], note: 'One extra heart, but slower', move: 'Tucks into the shell when hit' },
  { id: 'furnax', en: 'Furnax', ar: 'فورناكس', role: 'The powerhouse', draw: furnax, head: furnaxHead, rim: B.rim, colours: [B.a, B.b, B.iron, B.rim, B.fire], story: 'A giant copper war machine that runs on steam. The fire in its chest never goes out.', look: ['One round porthole eye', 'Chimney that really smokes', 'Furnace burning in the chest'], stats: [3, 2, 4], note: 'Bigger blast from the start, a little slower', move: 'Eye turns red and the chimney puffs' },
  { id: 'volley', en: 'Volley', ar: 'فولي', role: 'The fast one', draw: volley, head: volleyHead, rim: F.rim, colours: [F.kit, F.rim, F.boot, F.hair, F.skin], story: 'A star striker with a shot like lightning. Nobody takes the ball from her, and nobody can catch her.', look: ['Big curls and lime headband', 'Purple kit with a pink bolt', 'Her own glowing ball'], stats: [2, 4, 3], note: 'Faster, but one heart less', move: 'Kicks the bomb into place like a ball' },
];
const fig = (inner, box = '0 -12 300 352') => `<svg viewBox="${box}"><g filter="url(#edge)">${inner}</g></svg>`;
const bars = (n, name, c) => `<div class=stat><span>${name}</span>${[1, 2, 3, 4, 5].map(i => `<i style="${i <= n ? `background:${c};box-shadow:0 0 8px ${c}88` : ''}"></i>`).join('')}</div>`;
const sheet = h => `<section id="${h.id}" style="--c:${h.rim}"><header><h2>${h.en}</h2><h3 lang=ar dir=rtl>${h.ar}</h3><b>${h.role}</b></header>
<div class=views>${['front', 'right', 'back'].map((v, i) => `<figure>${fig(h.draw(v))}<figcaption>${['Front', 'Side', 'Back'][i]}</figcaption></figure>`).join('')}</div>
${h.id === 'vizard' ? moves : ''}<div class=faces>${['ready', 'happy', 'angry', 'hit'].map(m => `<figure>${fig(h.head('front', m), '30 -6 240 184')}<figcaption>${{ ready: 'Ready', happy: 'Wins', angry: 'Attacks', hit: 'Gets hit' }[m]}</figcaption></figure>`).join('')}</div>
<div class=info><div><p>${h.story}</p><ul>${h.look.map(x => `<li>${x}</li>`).join('')}</ul></div><div>${bars(h.stats[0], 'Hearts', h.rim)}${bars(h.stats[1], 'Speed', h.rim)}${bars(h.stats[2], 'Blast', h.rim)}<p class=note>${h.note}</p><p class=note>${h.move}</p><div class=pal>${h.colours.map(c => `<i style="background:${c}"></i>`).join('')}</div></div></div></section>`;

const EDGE = `<filter id=edge x="-10%" y="-10%" width="120%" height="120%"><feMorphology in=SourceAlpha operator=dilate radius=1.6 result=a /><feFlood flood-color="#c2367f"/><feComposite in2=a operator=in result=b /><feMerge><feMergeNode in=b /><feMergeNode in=SourceGraphic /></feMerge></filter>`;
const out = process.argv[2]; mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
for (const [name, frame] of [['walk', walkFrame], ['idle', idleFrame]]) { // 5 x 5 pictures of 256 pixels, like the ninja's sheets
  const page = await browser.newPage({ viewport: { width: 1280, height: 1280 }, deviceScaleFactor: 2 });
  await page.setContent(`<style>body{margin:0;display:grid;grid-template-columns:repeat(5,256px)}svg{display:block;width:256px;height:256px}</style>${Array.from({ length: FRAMES }, (_, i) => fig(frame(i), '-26 -12 352 352')).join('')}<svg style="position:absolute;width:0;height:0">${EDGE}</svg>`);
  await page.screenshot({ path: `${out}/vizard-${name}.png`, omitBackground: true });
  await page.close();
}
const moves = `<div class=moves>${[['walk', 'Walk · 25 pictures'], ['idle', 'Standing · 25 pictures, swaps face']].map(([n, t]) => `<figure><div class=play data-ms="${n === 'walk' ? 40 : 100}" style="background-image:url(vizard-${n}.png)"></div><figcaption>${t} · <a href="vizard-${n}.png">see the sheet</a></figcaption></figure>`).join('')}</div>`;
const PLAY = `<script>document.querySelectorAll('.play').forEach(e=>{let i=0;setInterval(()=>{i=(i+1)%25;e.style.backgroundPosition=i%5*25+'% '+(i/5|0)*25+'%'},+e.dataset.ms)})</script>`;
const art = fileURLToPath(new URL('../src/components/charecters/ninja/ninja-idle-down.png', import.meta.url));
const ninja = (await sharp(await sharp(art).extract({ left: 0, top: 0, width: 512, height: 512 }).toBuffer()).trim().png().toBuffer()).toString('base64');
const line = [`<figure><div class=nin><img src="data:image/png;base64,${ninja}"></div><figcaption>Ninja (now)</figcaption></figure>`, ...heroes.map(h => `<figure>${fig(h.draw('front'))}<figcaption>${h.en} · ${h.ar}</figcaption></figure>`)].join('');
const html = `<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Bomb Duel characters</title><style>
*{box-sizing:border-box;margin:0}body{background:#100d20;color:#efeaff;font:16px/1.45 system-ui,'Noto Sans Arabic',sans-serif;padding:24px 16px;max-width:1100px;margin:auto}
h1{font-size:28px;margin-bottom:4px}body>p{color:#b9b1d6;margin-bottom:16px}svg{display:block;width:100%}figure{min-width:0}figcaption{text-align:center;font-size:13px;color:#b9b1d6;padding-top:4px}
.line{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;background:#e8d5a0;border-radius:16px;padding:16px 12px;align-items:end}.line figcaption{color:#3b3050;font-weight:600}.nin{aspect-ratio:300/352;display:flex;align-items:end;justify-content:center;padding-bottom:3%}.nin img{height:86%}
section{background:#1b1733;border:1px solid #352d5c;border-top:4px solid var(--c);border-radius:16px;padding:20px;margin-top:24px}header{display:flex;gap:14px;align-items:baseline;margin-bottom:12px}h2{font-size:30px;color:var(--c)}h3{font-size:26px}header b{margin-left:auto;color:#b9b1d6;font-weight:600}
.views{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.views svg{background:#2a2450;border-radius:12px;padding:4%}.faces{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:12px}.faces svg{background:#241f45;border-radius:12px}
.moves{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}.play{aspect-ratio:1;max-width:420px;margin:auto;background-color:#e8d5a0;background-size:500% 500%;border-radius:12px}a{color:var(--c)}
.info{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:16px}ul{padding-left:20px;margin-top:8px;color:#cfc8ea}.stat{display:flex;gap:6px;align-items:center;margin-bottom:8px}.stat span{width:64px}.stat i{flex:1;height:12px;border-radius:4px;background:#352d5c}.note{color:#cfc8ea;margin-top:6px}.pal{display:flex;gap:6px;margin-top:12px}.pal i{width:32px;height:32px;border-radius:8px;border:2px solid #0006}
@media(max-width:640px){.line{grid-template-columns:repeat(3,1fr)}.info{grid-template-columns:1fr}.views{gap:6px}section{padding:14px}h2{font-size:24px}h3{font-size:22px}}
</style><svg width=0 height=0 style="position:absolute">${EDGE}</svg>
<h1>Bomb Duel · four new characters</h1><p>Original designs in the ninja's style. First drawings, nothing is in the game yet.</p><div class=line>${line}</div>${heroes.map(sheet).join('')}${PLAY}</html>`;
writeFileSync(`${out}/index.html`, html);
const page = await browser.newPage({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 2 });
await page.goto(`file://${out}/index.html`);
await page.locator('.line').screenshot({ path: `${out}/lineup.png` });
for (const h of heroes) await page.locator(`#${h.id}`).screenshot({ path: `${out}/${h.id}.png` });
await browser.close();
