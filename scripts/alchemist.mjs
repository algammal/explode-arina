// Front and back views for the free Alchemist, who only comes in side view.
// node scripts/alchemist.mjs, then npm run sprites
import { at, l, o, p, ramp, svg, writeViews } from './pixelart.mjs';

const GOLD = '#d8982c';
const defs = ramp('coat', ['#8c38b0', '#642488', '#3c1058']) + ramp('hood', ['#fff4e4', '#e8d4bc', '#a88c74']) + ramp('gold', ['#f8cc58', '#c8841c', '#80480c'], [0, 1])
  + ramp('boot', ['#a05820', '#6c3410', '#381406']) + ramp('trousers', ['#4c4a50', '#302c34', '#18141c']) + ramp('skin', ['#f8c8a0', '#e8a478', '#a86040']) + ramp('hair', ['#8c3098', '#581868', '#300838'], [0, 1])
  + ramp('glass', ['#b0f8d8', '#48c89c', '#187858'], [.4, 1]) + ramp('shirt', ['#f8f0e0', '#d0b890', '#906830']) + ramp('leather', ['#985424', '#5c2c10', '#301408']);

function leg(side, [lift, near], back) {
  const y = near * 2.5 - lift, k = y * .6;
  return at(96 + 9.5 * side, 0, p(`M-7 104 H7 L6 ${124 + k} H-6Z`, 'url(#trousers)') + p(`M-6 ${121 + k} H6 L6 ${135 + y} ${back ? `L7 ${142 + y} H-7` : `L9 ${142 + y} H-8`} L-6 ${135 + y}Z`, 'url(#boot)')
    + p(`M-7 ${120 + k} H7 V${124 + k} H-7Z`, 'url(#boot)') + (back ? l(`M0 ${126 + k} V${139 + y}`, '#381406') : l(`M-5 ${131 + y} H5 M-6 ${136 + y} H6`, '#c07838')));
}
const flask = o(0, 0, 8.5, 8, 'url(#glass)') + p('M-3 -13 H3 V-7 H-3Z', '#d8f4ec') + p('M-3.5 -17 H3.5 V-13 H-3.5Z', 'url(#leather)') + l('M-5 -2 Q-4 -6 -1 -6', '#f0fff8', 1.5) + o(2, 2, .6, .6, '#d8ffec') + o(-2, 4, .6, .6, '#d8ffec');

function alchemist(back, { left = [0, 0], right = [0, 0], up = 0, lean = 0, swing = 0, crest = 0 }) {
  const m = back ? -1 : 1; // the flask stays in the left hand
  const s = leg(-1, left, back) + leg(1, right, back);
  const w = swing;
  let b = '';
  if (back) b += p(`M80 76 Q96 70 112 76 L117 100 L${126 + w} 126 L${111 + w} 130 L${96.5 + w} 127 L${82 + w} 130 L${67 + w} 126 L76 100Z`, 'url(#coat)') + l(`M68.500 124 L${82 + w} 127.500 L${96.5 + w} 124.500 L${111 + w} 127.500 L125 124`, GOLD, 3)
    + l(`M96 78 L${96.5 + w} 124 M84 102 L${80 + w} 124 M109 102 L${113 + w} 124`, '#30084a', 1.5) + p('M78 95 Q96 100 115 95 L116 99.500 Q96 104 77 99.500Z', 'url(#leather)');
  else {
    b += p('M86 74 H107 L108 108 H85Z', 'url(#shirt)') + l('M96.5 80 V106 M91 84 V106 M102 84 V106', '#b08040') + p('M84 93 H109 V98 H84Z', 'url(#leather)') + p('M93 92 H100 V99 H93Z', 'url(#gold)');
    const flap = (e, d) => p(`M${96 - 14 * e} 76 L${96 - 6 * e} 74 L${96 - 8 * e} 96 L${96 - 14 * e + d} 128 L${96 - 29 * e + d} 124 L${96 - 19 * e} 100Z`, 'url(#coat)')
      + l(`M${96 - 6.500 * e} 76 L${96 - 8.500 * e} 96 L${96 - 14.500 * e + d} 126 L${96 - 28 * e + d} 122.500`, GOLD, 2.5) + l(`M${96 - 19 * e} 102 L${96 - 22 * e + d} 120`, '#30084a', 1.5);
    b += flap(1, w) + flap(-1, w) + p('M110 101 H122 L123 113 Q116 117 109 113Z', 'url(#leather)') + l('M110 105 H122', '#c07838') + p('M113 96 H118 V103 H113Z', 'url(#glass)');
  }
  // The free arm swings, the other one holds up the flask.
  const free = at(0, w, p('M82 77 Q72 80 68 100 L79 104 L86 88Z', 'url(#coat)') + p('M67 98 L80 102 L79 106 L66 102Z', 'url(#gold)') + o(72, 107, 4.5, 4.5, 'url(#skin)'));
  const hold = at(0, -w * .5, p('M110 77 Q119 82 121 92 L128 86 L134 93 Q126 104 116 102 L106 88Z', 'url(#coat)') + p('M126 84 L136 92 L133 95.500 L123.500 87.500Z', 'url(#gold)') + at(131, 73, flask) + p('M124 79 Q131 86 138 79 L136 86 Q131 90 126 86Z', 'url(#skin)'));
  const arms = back ? `<g transform="translate(192.500 0) scale(-1 1)">${free + hold}</g>` : free + hold;
  // Hood.
  const c = crest;
  let h = back ? p(`M78 74 Q73 60 78 52 Q84 41 97 41 Q110 42 115 53 Q119 62 114 74 Q96 82 78 74Z`, 'url(#hood)') + p(`M88 47 Q96 43 105 47 Q104 60 ${99 + c} 71 L${95 + c} 71 Q89 60 88 47Z`, 'url(#hood)', '#8c7058') + l('M82 58 Q82 68 87 74 M111 58 Q111 68 106 74', '#a88c74', 1.5) + l('M79 74 Q96 82 114 74', GOLD, 2)
    : p(`M78 74 Q73 60 78 53 Q83 45 90 43 Q92 38 ${99 + c} 36 Q101 40 105 43 Q112 47 115 54 Q119 63 114 74 Q96 82 78 74Z`, 'url(#hood)') + p('M83 73 Q79 57 96.500 52 Q114 57 110 73 Q96 80 83 73Z', 'url(#gold)') + p('M86 71 Q82 59 96.500 55 Q111 59 107 71 Q96 78 86 71Z', 'url(#skin)')
      + p('M85 70 Q81 58 96.500 54.500 Q112 58 108 70 L105 62 L101 65 L98 60 L94 65 L91 61 L88 65Z', 'url(#hair)') + p('M89.500 66 H92 V70 H89.500Z M101 66 H103.500 V70 H101Z', '#180818', 'none', 0) + l('M95 73.500 H98', '#984830') + l('M81 60 Q80 52 88 47', '#fffaf0', 1.5);
  return svg(defs, s + at(lean, up, b + arms + (back ? '' : p('M88 75 L96.500 84 L105 75Z', 'url(#gold)')) + at(0, up * .5, h)));
}
await writeViews('alchemist', alchemist);
