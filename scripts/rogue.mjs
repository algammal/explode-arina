// Front and back views for the free Twin-Dagger Rogue, who only comes in side view.
// node scripts/rogue.mjs, then npm run sprites
import { at, l, o, p, ramp, svg, writeViews } from './pixelart.mjs';

const defs = ramp('hair', ['#f4f0f8', '#b8b0c4', '#686078'], [.5, 1]) + ramp('scarf', ['#3c90e8', '#1858b8', '#082868']) + ramp('leather', ['#4c4848', '#2c2828', '#141010']) + ramp('brown', ['#a87050', '#6c4028', '#341810'])
  + ramp('skin', ['#f8c8a0', '#e0a078', '#a06848']) + ramp('blade', ['#f8fcfc', '#a0b8d0', '#38587c'], [1, 0]);

function leg(side, [lift, near], back) {
  const y = near * 2.5 - lift, k = y * .6;
  return at(96 + 8 * side, 0, p(`M-6.500 94 H6.500 L5.500 ${120 + k} H-5.500Z`, 'url(#leather)') + l(`M-5 ${104 + k * .5} L5 ${101 + k * .5}`, '#8c5838', 2)
    + p(`M-5.500 ${114 + k} H5.500 L5.500 ${128 + y} ${back ? `L6 ${135 + y} H-6` : `L8 ${135 + y} H-8`} L-5.500 ${128 + y}Z`, 'url(#brown)') + l(`M-5 ${118 + k} H5 M-5 ${124 + y} H5`, '#341810', 1.5) + (back ? '' : p(`M-4 ${109 + k} H4 L3 ${115 + k} H-3Z`, 'url(#brown)')));
}
/** One arm with its dagger; drawn on the left, mirrored for the right. */
const arm = dy => at(0, dy, p('M83 73 Q77 74 75 82 L82 86 L87 80Z', 'url(#skin)') + p('M75.500 79 L84 82.500 L83 86 L74.500 82.500Z', 'url(#leather)') + p('M75 84 L82 87 L79 101 L71 99Z', 'url(#leather)') + l('M73.500 90 L80 92 M72.500 95 L79 97', '#a87050', 1.5)
  + p('M70 113 Q62 118 60 127 Q68 125 74.500 114 L76 105 L70 104Z', 'url(#blade)') + l('M72 107 Q70 117 63 124', '#5078a0') + o(74, 102, 4.500, 4, 'url(#skin)') + p('M67 104 L79 106.500 L78.500 109 L66.500 106.500Z', 'url(#brown)'));

function rogue(back, { left = [0, 0], right = [0, 0], up = 0, lean = 0, swing = 0, crest = 0 }) {
  const w = swing, c = crest * 1.6;
  const tails = back ? p(`M91 68 L99 68 L${101 + c} 92 L${106 + c * 2} 112 L${99 + c * 2} 109 L${95 + c * 2} 115 L${91 + c} 92Z`, 'url(#scarf)') + p(`M86 67 L94 68 L${92 + c} 86 L${88 + c * 2} 104 L${84 + c * 2} 100 L${79 + c * 2} 103 L${84 + c} 86Z`, 'url(#scarf)') + l(`M95 70 L${97 + c} 92 L${99 + c * 2} 107 M89 70 L${88 + c} 86 L${84 + c * 2} 98`, '#58a8f4')
    : p(`M106 64 Q120 66 ${125 + c} 77 L${131 + c * 2} 92 L${124 + c * 2} 90 L${120 + c * 2} 96 Q117 80 104 74Z`, 'url(#scarf)') + l(`M110 69 Q119 74 ${124 + c * 1.5} 88`, '#58a8f4');
  let b = back ? '' : tails;
  b += p('M83 70 Q96 65 110 70 L107 86 L108 95 H85 L86 86Z', 'url(#leather)') + (back ? l('M85 74 L107 90 M108 74 L86 90', '#8c5838', 2) : l('M85 73 L107 90', '#a87050', 2.5) + l('M96 80 V93 M88 84 H93 M100 79 H105', '#686060'));
  b += p('M84 91 H109 V96 H84Z', 'url(#brown)') + (back ? '' : p('M93.500 90 H99.500 V97 H93.500Z', '#c8c0c8')) + p('M84 95 L92 96 L90 104 L83 102Z', 'url(#leather)') + p('M109 95 L101 96 L103 104 L110 102Z', 'url(#leather)') + p('M104 95 H111 V102 H104Z', 'url(#brown)');
  b += arm(w) + `<g transform="translate(193 0) scale(-1 1)">${arm(-w)}</g>`;
  let h = back ? '' : p('M86 50 H107 L106 61 L100 66 H93 L87 61Z', 'url(#skin)') + p('M89.500 56 H92.500 V60 H89.500Z M100.500 56 H103.500 V60 H100.500Z', '#181418', 'none', 0) + l('M88.500 54.500 L93 55.500 M104.500 54.500 L100 55.500', '#584858');
  const spikes = back ? 'L110 60 L106 59 L105 65 L100 61 L97 66 L93 61 L88 65 L87 59 L82 60' : 'L110 58 L106 53 L104 57 L100 51 L98 57 L94 51 L91 56 L88 52 L86 59 L82 58';
  h += p(`M81 49 L78 50 L81 44 L79 41 L85 40 L${87 + c / 2} 35 L92 37 L${97 + c / 2} 34 L101 37 L${107 + c / 2} 36 L108 41 L113 43 L111 47 L115 52 L111 53 ${spikes} L82 53 L78 54Z`, 'url(#hair)')
    + l(back ? 'M96 38 L95 60 M88 42 L88 57 M104 42 L104 58 M92 40 L91 56 M100 40 L101 57' : 'M96 38 L95 49 M89 41 L87 51 M103 41 L105 50 M92 39 L90 48 M99.500 39 L101 48', '#807890');
  const scarf = p('M82 61 Q96 69 111 61 L112 69 Q104 76 96 76 Q88 76 81 69Z', 'url(#scarf)') + l('M83 65 Q96 73 110 65', '#58a8f4', 1.5) + l('M84 70 Q96 77 109 70', '#082868');
  return svg(defs, leg(-1, left, back) + leg(1, right, back) + at(lean, up, b + (back ? tails : '') + at(0, up * .5, back ? scarf + h : h + scarf)));
}
await writeViews('rogue', rogue);
