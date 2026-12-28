'use strict';
/* Woven: words become cloth, and the cloth makes music.
 *
 * The phrase is woven with itself. It runs along the bottom as upright strings and up
 * the side as crosswise threads, and wherever two letters meet, one rule decides the weave:
 *   the same letter       a solid square
 *   two alike             (both vowels, or both consonants) diagonal lines
 *   two unlike            the pale upright string stays on top
 *
 * A Chinese character has three layers:
 *   its radical, from the Kangxi dictionary, chooses the main colour
 *   its parts divide the cloth, and a part's colour comes forward where it meets itself
 *   its strokes weave the way they are written: 一 as level lines, 丨 as upright lines, 丶 as dots */

/* When the page runs on username.github.io/repo this is worked out for you.
   On a custom domain, set it by hand, for example 'username/woven'. */
const REPO = '' || (location.hostname.endsWith('.github.io')
  ? location.hostname.split('.')[0] + '/' + (location.pathname.split('/')[1] || location.hostname) : '');

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ------------------------------------------------------------------ *
 * 1. Words to threads
 * A thread is { kind 0-15, sub 0-3, mark 0-9, start } or { gap 0-3 }. Its kind sets its colour
 * and note: 0-4 are the vowels, in warm colours, and the rest are cool. Consonants share kinds,
 * and sub tells apart the ones in this phrase, in the order they turn up.
 * A brushstroke also has { pid, mark 1-8, how, lead, rad, pos }: which part it belongs to, the kind
 * of stroke, how the parts are put together, whether its part carries the main colour, which colour
 * that is, and 1 or 2 where a part or a character begins.
 * ------------------------------------------------------------------ */
const DYES = [
  [178, 62, 46], [212, 162, 66], [202, 104, 120], [206, 112, 58], [128, 58, 92],
  [48, 74, 122], [74, 118, 156], [112, 84, 58], [58, 106, 80], [118, 134, 72],
  [40, 104, 116], [94, 82, 136], [92, 108, 128], [32, 46, 84], [92, 96, 62], [104, 92, 84],
];
const NOTES = [4, 6, 8, 3, 5, 0, 2, 7, 1, 3, 4, 2, 5, 0, 1, 6];
const SILK = [226, 214, 188];                        // the strings are undyed, with a breath of their letter's colour
// the main colours, chosen by radical
const RAD_DYES = [
  [48, 84, 146], [58, 110, 76], [188, 60, 42], [200, 154, 70], [146, 160, 170],                      // water, wood, fire, earth, metal
  [172, 54, 86], [208, 106, 126], [178, 122, 90], [142, 100, 64], [42, 116, 124], [126, 88, 146],    // heart, woman, person, hand, speech, thread
  [226, 176, 60], [70, 74, 132], [134, 150, 76], [162, 84, 46], [98, 146, 180], [114, 94, 86],       // sun, moon, grass, animal, rain, house
  [212, 122, 92], [106, 60, 94], [96, 106, 112], [220, 150, 92], [84, 150, 142],                     // mouth, road, stone, food, bird
];
// the strokes of a part are shades of one colour: level, upright, sweeping, turning
const FAMILY = [0, 0, 1, 2, 2, 2, 0, 3, 1], SHADE = [[12, 10, 4], [-16, -12, -4], [24, 21, 10], [-28, -22, -8]];
const inkOf = t => {
  if (!isStroke(t)) return DYES[t.kind].map(v => clamp(v + t.sub * 16, 12, 245));
  const main = RAD_DYES[t.rad], own = DYES[t.kind].map((v, k) => (v + t.sub * 16) * .6 + main[k] * .4);
  const deep = Math.hypot(...own.map((v, k) => v - main[k])) < 60 ? .62 : 1;         // too like the main colour: a deeper shade of it
  return main.map((v, k) => clamp((t.lead ? v : own[k] * deep) + SHADE[FAMILY[t.mark]][k], 12, 245));
};
const KIND = {};
['a', 'e', 'i', 'o', 'u', 'tb', 'np', 'sf', 'rv', 'hk', 'lg', 'dj', 'cwx', 'mz', 'yq'].forEach((set, k) => { for (const c of set) KIND[c] = k; });
const FULL = 144;                                    // the loom holds this many threads

/* Chinese characters weave stroke by stroke, in stroke order. */
let strokes = null;
function strokesOf(ch) {
  if (!strokes) {
    strokes = new Map();
    for (const [, c, s] of (window.STROKES || '').matchAll(/(\D)(\d+)/gu)) strokes.set(c, s);
  }
  if (strokes.has(ch)) return strokes.get(ch);
  let h = ch.codePointAt(0), s = '';                 // a rare character: invent steady strokes for it
  for (let i = 0; i < 9; i++) { h = (h * 1103515245 + 12345) & 0x7fffffff; s += 1 + (h >> 12) % 8; }
  return s;
}
const isStroke = t => t.mark > 0 && t.mark < 9;
const same = (a, b) => isStroke(a) !== isStroke(b) ? false : isStroke(a) ? a.pid === b.pid : a.kind === b.kind && a.sub === b.sub;
// a part written more than once in one character
const twins = (a, b) => isStroke(a) && isStroke(b) && a.pid === b.pid && a.cid === b.cid && a.head !== b.head && a.how !== 2;
const keyOf = t => isStroke(t) ? 'part ' + t.pid : t;   // what plays together when a stripe is clicked

/* The parts of a character, from parts.js: 爱 is 爫, 冖 and 友. Only how it is built, not what it means. */
const PART_DYE = { 水: 5, 冫: 6, 手: 7, 心: 0, 人: 14, 火: 3, 言: 10, 金: 12, 糸: 4, 食: 1, 艸: 9, 刀: 12, 犬: 7, 竹: 9, 宀: 15, 冖: 13, 辶: 11, 囗: 13, 木: 8, 日: 1, 月: 6, 女: 2, 子: 3, 口: 4, 土: 7, 山: 14, 田: 9, 石: 15, 雨: 6, 目: 10, 友: 2, 又: 7, 力: 0, 羽: 11, 禾: 1, 米: 1, 门: 7, 門: 7, 白: 12, 夕: 11, 王: 3, 玉: 9 };
let shapes = null, variants = null;
function partsOf(ch) {
  if (!shapes) {
    const P = window.PARTS || { shapes: '', variants: '' };
    shapes = new Map(P.shapes.split(' ').map(x => { const c = String.fromCodePoint(x.codePointAt(0) || 32); return [c, x.slice(c.length)]; }));
    variants = new Map(); const v = [...P.variants]; for (let i = 0; i < v.length; i += 2) variants.set(v[i], v[i + 1]);
  }
  const n = strokesOf(ch).length, m = /^(\d)(\D+)(\d+)$/u.exec(shapes.get(ch) || '');
  if (!m || m[3].length !== n) return { how: 0, mixed: false, parts: [ch], at: Array(n).fill(0) };
  return { how: m[1] % 3, mixed: m[1] > 2, parts: [...m[2]], at: [...m[3]].map(Number) };
}
/* The Kangxi radical of a character, 1 to 214, or 0 if it isn't listed. */
let radicals = null;
function radicalOf(ch) {
  if (!radicals) { radicals = new Map(); (window.RADICALS || '').split(' ').forEach((g, i) => { for (const c of g) radicals.set(c, i + 1); }); }
  return radicals.get(ch) || 0;
}
const radicalChar = n => String.fromCodePoint(0x2f00 + n - 1).normalize('NFKC');
const RAD_DYE = {};
['水', '木爿竹', '火赤', '土田里邑', '金刀戈斤矢', '心血', '女色', '人儿子父老臣身', '手又寸廾爪攴殳支', '言音曰舌', '糸衣巾幺玄',
  '日黃玉', '月夕黑鬼', '艸禾青韭龍', '犬牛馬豕虍鹿鼠皮革角毛', '雨冫气風', '宀广穴戶門瓦尸囗', '口齒甘欠鼻', '辵走足彳行疋廴', '山石厂阜谷骨', '米食皿酉鬲香麥', '鳥隹羽魚虫飛貝目']
  .forEach((set, i) => { for (const c of set) RAD_DYE[c] = i; });
const radDye = ch => { const n = radicalOf(ch); return n ? RAD_DYE[radicalChar(n)] ?? 5 + n * 7 % 17 : 5 + ch.codePointAt(0) % 17; };
/* Which part carries the main colour: the one that is the radical, or else the largest. */
function leadOf(ch, p) {
  const n = radicalOf(ch), root = n && radicalChar(n), by = p.parts.map((_, k) => p.at.filter(x => x === k).length);
  const hits = p.parts.map((x, k) => rootOf(x) === root || (n && radicalOf(rootOf(x)) === n && radicalOf(x) === n) ? k : -1).filter(k => k >= 0);
  const exact = hits.filter(k => rootOf(p.parts[k]) === root);
  return exact.length ? exact : hits.length ? hits.slice(0, 1) : [by.indexOf(Math.max(...by))];
}
/* The entry in 说文解字: [older form it is listed under, citation]. */
let shuowen = null;
function quoteOf(ch) {
  if (!shuowen) shuowen = new Map((window.SHUOWEN || '').split('|').map(x => { const [head, says] = x.split(':'), [c, old] = head; return [c, [old || '', says]]; }));
  return shuowen.get(ch);
}
const rootOf = part => variants.get(part) || part;    // 氵 is water, the same as 水
/* Fill in what can be worked out from the threads alone. */
function dress(list) {
  let head = null, first = null, cid = -1, voice = 2; const tint = {}, turns = {};
  list.forEach((t, i) => {
    if (t.gap !== undefined) { head = null; return; }
    if (!isStroke(t)) { head = null; if (t.start) voice = VOICE[t.kind]; t.voice = voice; t.lift = t.kind < 5; return; }
    if (t.pos === 2 || !head) { first = t; cid++; }
    if (t.pos || !head) { head = t; t.n = 0; t.turn = turns[t.pid] = (turns[t.pid] ?? -1) + 1; } else t.n = list[i - 1].n + 1;
    t.head = head; t.first = first; t.cid = cid; t.voice = VOICE[t.kind]; t.lift = !t.lead;
    const met = tint[t.kind] = tint[t.kind] || [];
    if (!met.includes(t.pid)) met.push(t.pid);
    t.sub = Math.min(3, met.indexOf(t.pid));
  });
  return list;
}
const isVowel = t => !isStroke(t) && t.kind < 5;

/* Returns the threads, with list.words alongside for the labels only you see. */
function spin(text) {
  const out = [], seen = {}, met = []; out.words = [];
  const gap = g => { if (out.length) out.push({ gap: g }); };
  const word = (text, threads) => { threads.forEach((t, i) => out.push({ sub: 0, mark: 0, ...t, start: i ? 0 : 1 })); out.words.push(text); };
  const clean = text.normalize('NFC').trim().replace(/\s+/g, ' ');
  for (const [bit] of clean.matchAll(/\p{Script=Han}|(?:(?!\p{Script=Han})[\p{L}\p{M}\p{N}\p{S}\p{Cf}'’])+|[^]/gu)) {
    if (/^\p{Script=Han}/u.test(bit)) {
      const p = partsOf(bit), rad = radDye(bit), leads = leadOf(bit, p);
      word(bit, [...strokesOf(bit)].map((s, i) => {
        const part = p.parts[p.at[i]], root = part === '？' ? '？' + bit : rootOf(part);
        if (!met.includes(root)) met.push(root);
        return { kind: PART_DYE[root] ?? (root.codePointAt(root.length > 1 && part === '？' ? 1 : 0) * 2654435761 >>> 0) % 16, pid: Math.min(63, met.indexOf(root)), mark: +s, how: p.how, lead: leads.includes(p.at[i]) ? 1 : 0, rad, pos: !i ? 2 : p.at[i] !== p.at[i - 1] ? 1 : 0, ch: part === '？' ? '' : part };
      }));
    }
    else if (bit === ' ') gap(0);
    else if (/[.。…]/u.test(bit)) gap(2);
    else if (/[!?！？]/u.test(bit)) gap(3);
    else if (!/[\p{L}\p{N}\p{S}]/u.test(bit)) gap(1);
    else {
      const threads = [];
      for (const c of bit.toLowerCase().normalize('NFD')) {
        if (/\p{M}/u.test(c)) { if (threads.length && c !== '\ufe0f') threads[threads.length - 1].mark = 9; }
        else if (/[\p{L}\p{N}\p{S}]/u.test(c)) {
          const kind = c in KIND ? KIND[c] : 5 + (c.codePointAt(0) * 2654435761 >>> 0) % 11;
          const met = seen[kind] = seen[kind] || [];
          if (!met.includes(c)) met.push(c);
          threads.push({ kind, sub: Math.min(3, met.indexOf(c)), ch: c });
        }
      }
      if (threads.length) word(bit, threads);
    }
  }
  while (out.length && out[out.length - 1].gap === 0) out.pop();
  return dress(out);
}
const hasThread = list => list.some(t => t.gap === undefined);
const cut = list => { const l = list.slice(0, FULL); l.words = list.words; return l; };

/* The pattern as text: four characters a thread, then the typing rhythm. */
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const encode = list => '5' + list.map(t => {
  const v = t.gap !== undefined ? 11000000 + t.gap
    : isStroke(t) ? t.kind + 16 * (t.pid + 64 * (t.mark - 1 + 8 * (t.how + 3 * (t.lead + 2 * (t.rad + 32 * t.pos)))))
    : 10000000 + t.kind + 16 * (t.sub + 4 * ((t.mark ? 1 : 0) + 2 * t.start));
  return B64[v >> 18] + B64[v >> 12 & 63] + B64[v >> 6 & 63] + B64[v & 63];
}).join('') + (list.some(t => t.beat) ? '.' + list.map(t => B64[t.beat || 3]).join('') : '');
function decode(code) {
  if (typeof code !== 'string' || !/^5([\w-]{4}){1,144}(\.[B-M]+)?$/.test(code)) return null;
  const out = [], [body, beats] = code.slice(1).split('.');
  if (beats && beats.length * 4 !== body.length) return null;
  for (let i = 0; i < body.length; i += 4) {
    let v = [0, 1, 2, 3].reduce((n, k) => n * 64 + B64.indexOf(body[i + k]), 0);
    if (v >= 11000000) { if (v > 11000003) return null; out.push({ gap: v - 11000000 }); continue; }
    if (v >= 10000000) { v -= 10000000; if (v >= 256) return null; out.push({ kind: v % 16, sub: (v >> 4) % 4, mark: (v >> 6) % 2 * 9, start: v >> 7 }); continue; }
    const pos = v / 1572864 | 0, rad = (v / 49152 | 0) % 32;
    if (pos > 2 || rad >= RAD_DYES.length) return null;
    out.push({ kind: v % 16, sub: 0, pid: (v >> 4) % 64, mark: 1 + (v >> 10) % 8, how: (v >> 13) % 3, lead: (v / 24576 | 0) % 2, rad, pos, start: pos === 2 ? 1 : 0 });
  }
  if (beats) out.forEach((t, i) => { t.beat = B64.indexOf(beats[i]); });
  return hasThread(out) ? dress(out) : null;
}
/* A letter has one note. Each kind of brushstroke has one too, and the melody leaps between two octaves,
   so a part has its own tune. When the part returns, so does the tune, with its octaves traded. */
const STROKE_NOTE = [0, 0, 2, 1, 4, 4, 0, 3, 3];
const noteOf = t => isStroke(t) ? STROKE_NOTE[t.mark] + 5 * ((t.mark + (t.n || 0) + (t.head ? t.head.turn : 0)) & 1) : NOTES[t.kind];
/* How a thread is touched goes with its colour: 0 pressed, 1 repeated, 2 low and open, 3 harmonics, 4 falling. */
const VOICE = [1, 2, 4, 1, 0, 4, 3, 2, 0, 0, 4, 3, 3, 2, 2, 3];

/* Time. Each stroke has its own length, as long as the hand takes over it, and there is a breath between parts.
   The more strokes a character has, the quicker it moves: 山 is slow, 霜 flows. Words go by their letters,
   and by how fast they were typed. */
const LENGTH = [0, 4, 3, 3, 4, 1, 2, 3, 2], REST = [2, 4, 6, 6];
function timing(list) {                              // seconds in a unit, and each thread's length in units
  const threads = list.filter(t => t.gap === undefined), han = threads.filter(isStroke).length * 2 > threads.length;
  const heads = threads.filter(t => t.start).length || 1, size = threads.length / heads;
  const beats = threads.filter(t => !isStroke(t)).map(t => t.beat || 3), mean = beats.reduce((a, b) => a + b, 0) / (beats.length || 1);
  let unit = han ? .18 - .115 * clamp((size - 2) / 13, 0, 1) : (.17 - .08 * clamp((size - 2) / 8, 0, 1)) * clamp(mean / 3, .8, 1.3);
  const lasts = t => t.gap !== undefined ? REST[t.gap] : isStroke(t) ? LENGTH[t.mark]
    : Math.max(1, (isVowel(t) ? 3 : 1 + t.kind % 2) + clamp(Math.round(((t.beat || 3) - mean) / 2), -1, 3));
  return { unit, lasts };
}
// a breath before a new part, and a longer one before a new character
const breath = (a, b) => !a || !b || a.gap !== undefined || b.gap !== undefined ? 0 : isStroke(a) && isStroke(b) ? a.cid !== b.cid ? 4 : a.head !== b.head ? 2 : 0 : isStroke(a) !== isStroke(b) ? 3 : 0;
function onsets(list) {                              // when each thread sounds, in seconds
  const { unit, lasts } = timing(list); let at = 0;
  const out = list.map((t, i) => { if (i) at += (lasts(list[i - 1]) + breath(list[i - 1], t)) * unit; return at; });
  out.end = at + lasts(list[list.length - 1]) * unit;
  return out;
}



/* ------------------------------------------------------------------ *
 * 2. Threads to cloth
 * The threads run out from one edge, turn back on themselves until they fill
 * half the cloth, then mirror. Warp and weft follow the same order, as in an
 * old coverlet, which is what makes the diamonds and crosses appear.
 * ------------------------------------------------------------------ */
function layout(list) {
  const n = list.length, per = n <= 6 ? 5 : n <= 10 ? 4 : n <= 16 ? 3 : n <= 36 ? 2 : 1, g = per > 2 ? 2 : 1;
  const run = part => {
    const lines = [];
    const spread = t => {
      if (t.gap === undefined) return Array.from({ length: per }, (_, k) => ({ t, k }));
      const hole = c => Array(c).fill(null);
      if (t.gap === 2) return hole(g * 2);
      if (t.gap === 3) return [...hole(g), { t: { kind: 1, sub: 3, mark: 0 }, k: 0 }, ...hole(g)];
      return hole(g);
    };
    for (let i = 0, dir = 1, guard = 0; guard < part.length || lines.length < 32; guard++) {
      lines.push(...spread(part[i]));
      if (guard === part.length - 1) lines.pass = lines.length;
      if (part.length > 1) { if (i + dir < 0 || i + dir >= part.length) dir = -dir; i += dir; }
    }
    return lines;
  };
  const first = run(list.slice(0, 72)), weft = first.slice(0, 80);
  if (weft.length % 2) weft.push(weft[weft.length - 1]);
  let warp = weft;
  if (n > 72) {                                      // a long text carries on into the warp
    warp = run(list.slice(72)).slice(0, weft.length);
    for (let i = warp.length; i < weft.length; i++) warp.push(weft[i]);
  }
  const both = half => [...half, ...half.slice().reverse()];
  return { weft: both(weft), warp: both(warp), N: weft.length * 2, half: weft.length, pass: first.pass };
}
/* Each stroke weaves the way it is written. h is how much colour shows: 1 a little, 2 half, 3 most. */
// (the small regular stitches in 横 and 竖 hold the long threads down)
const LOOKS = [,
  (x, y, h) => y % 4 < h && (x + y * 3) % 8 !== 0,                    // 横 level lines
  (x, y, h) => x % 4 < h || (y + x * 3) % 8 === 0,                    // 竖 upright lines
  (x, y, h) => (x + y) % 4 < h,                                       // 撇 leaning one way
  (x, y, h) => (x - y + 160) % 4 < h,                                 // 捺 leaning the other
  (x, y, h) => h === 2 ? ((x >> 1) + (y >> 1)) % 2 === 0 : (x % 4 < 2 && y % 4 < 2) === (h === 1),   // 点 dots
  (x, y, h) => (x + y * 2) % 8 < h * 2,                               // 提 a steep slant
  (x, y, h) => (Math.max(x % 8, y % 8) + 2) % 4 < h,                  // 折 corners
  (x, y, h) => (Math.max(x % 8, 7 - y % 8) + 2) % 4 < h,   // 钩 hooks
];
/* Where two parts meet, the crosswise stroke sets the weave. Side by side, the upright one does; one around another, they take turns. */
const leads = (a, b, x, y) => a.cid !== b.cid || a.pid === b.pid || b.how === 1 ? b : b.how === 0 ? a : ((x >> 2) + (y >> 2)) % 2 ? a : b;
// Does the weft pass over the warp here? 2 means over, with a knot.
function crossing(c, i, j) {
  const a = c.warp[i], b = c.weft[j];
  if (!a || !b) return b ? 1 : 0;
  const x = Math.min(i, c.N - 1 - i), y = Math.min(j, c.N - 1 - j);
  if (b.t.mark === 9 && (x + y * 2) % 5 === 0) return 2;                     // an accent leaves small knots
  if (isStroke(a.t) && isStroke(b.t)) {
    const h = same(a.t, b.t) ? twins(a.t, b.t) ? 2 : 3 : a.t.cid === b.t.cid ? 2 : 1;    // the same part, one character, two characters
    return LOOKS[leads(a.t, b.t, x, y).mark](x, y, h) ? 1 : 0;
  }
  if (same(a.t, b.t)) return (x * 2 + y) % 5 ? 1 : 0;                        // the same letter: solid
  if (!isStroke(a.t) && !isStroke(b.t) && isVowel(a.t) === isVowel(b.t)) return (x + y) % 4 < 2 ? 1 : 0;   // alike: diagonal lines
  return (x * 2 + y) % 5 ? 0 : 1;                                            // unlike: the string stays on top
}
function makeCloth(list) {
  const c = layout(list);
  c.list = list;
  c.home = noteOf(list.find(t => t.gap === undefined));
  c.warpInk = c.warp.map(a => a && inkOf(a.t).map((v, k) => SILK[k] * .8 + v * .2));
  c.weftInk = c.weft.map(b => b && inkOf(b.t));
  let w = -1;
  list.forEach(t => { if (t.gap === undefined) { if (t.start) w++; t.word = w; } });
  c.spans = []; c.letters = [];                      // where each word and letter sits, from the bottom edge up
  for (let j = 0; j < Math.min(c.pass, c.half); j++) {
    const line = c.weft[j] && c.weft[j].t, t = line && (line.head || line);
    if (!t || t.word === undefined) continue;
    const s = c.spans[c.spans.length - 1], l = c.letters[c.letters.length - 1];
    if (s && s.word === t.word) s.to = j + 1; else c.spans.push({ word: t.word, t, from: j, to: j + 1 });
    if (l && l.t === t) l.to = j + 1; else c.letters.push({ t, from: j, to: j + 1 });
  }
  c.over = new Uint8Array(c.N * c.N);
  for (let j = 0; j < c.N; j++) for (let i = 0; i < c.N; i++) c.over[j * c.N + i] = crossing(c, i, j);
  return c;
}

/* Every pixel is a point on a round, slightly uneven thread lit from the upper left. */
const GRAIN = new Float32Array(4096);
{ let s = 11; for (let i = 0; i < 4096; i++) { s = s * 16807 % 2147483647; GRAIN[i] = s / 2147483647; } }
function render(c, size, warpOnly) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const cx = cv.getContext('2d'), img = cx.createImageData(size, size), D = img.data, N = c.N, s = size / N;
  for (let py = 0, o = 0; py < size; py++) {
    const y0 = py / s;
    for (let px = 0; px < size; px++, o += 4) {
      const x0 = px / s;
      const x = x0 + .13 * Math.sin(y0 * .31 + x0 * .11) + .05 * Math.sin(y0 * 1.1 + x0 * .7);
      const y = y0 + .13 * Math.sin(x0 * .27 + y0 * .13 + 2) + .05 * Math.sin(x0 * .9 + y0 * .6);
      const i = clamp(Math.floor(x), 0, N - 1), j = clamp(Math.floor(y), 0, N - 1);
      const a = c.warpInk[i], b = warpOnly ? null : c.weftInk[j], ov = c.over[j * N + i];
      const fu = x - i - .5, fv = y - j - .5;
      const tw = (warpOnly ? .33 : .43) + .07 * GRAIN[i * 7 & 4095] + .03 * Math.sin(y * .8 + i * 5);
      const tf = .44 + .07 * GRAIN[j * 13 + 99 & 4095] + .03 * Math.sin(x * .8 + j * 5);
      const inA = a && Math.abs(fu) < tw, inB = b && Math.abs(fv) < tf;
      if (!inA && !inB) continue;
      const weftTop = ov > 0, useB = inB && (weftTop || !inA);
      const n = useB ? fv / tf : fu / tw, along = useB ? x : y, end = useB ? fu : fv;
      let ink = useB ? b : a, lit = .5 + .55 * Math.sqrt(1 - n * n) - .1 * n;
      if (useB !== weftTop && a && b) lit *= .5;     // seen through from underneath
      else if (a && b) {                             // dips where it goes under its neighbour
        const near = end > 0 ? 1 : -1;
        const nb = useB ? (i + near < 0 || i + near >= N ? 1 : c.over[j * N + i + near]) > 0
                        : (j + near < 0 || j + near >= N ? 0 : c.over[(j + near) * N + i]) === 0;
        if (!nb) { const e = Math.abs(end) * 2; lit *= 1 - .42 * e * e; }
      }
      lit *= 1 + .07 * Math.sin((along * 1.7 + n * .45) * 6.283) + .13 * (GRAIN[px * 31 + py * 197 & 4095] - .5)
               + .1 * (GRAIN[(useB ? j * 57 + (x * 1.5 | 0) : i * 91 + (y * 1.5 | 0)) & 4095] - .5);
      if (ov === 2 && b) {                           // a knot sits proud of the cloth
        const r = Math.hypot(fu, fv) / .5;
        if (r < 1) { ink = [236, 224, 198]; lit = .55 + .65 * Math.sqrt(1 - r * r) - .15 * (fu + fv); }
      }
      D[o] = ink[0] * lit; D[o + 1] = ink[1] * lit; D[o + 2] = ink[2] * lit; D[o + 3] = 255;
    }
  }
  cx.putImageData(img, 0, 0);
  return cv;
}

/* ------------------------------------------------------------------ *
 * 3. Sound: silk strings, as on a guqin and a guzheng (D E F# A B)
 * The stroke or letter picks the note. The part, or the word, is how it is touched.
 * ------------------------------------------------------------------ */
const SCALE = [0, 2, 4, 7, 9];
const pitch = d => 146.83 * Math.pow(2, (SCALE[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5)) / 12);
let ac = null, dry, room, hiss;
const strings = new Map();
function audio() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.connect(ac.destination);
    dry = ac.createGain(); dry.gain.value = .8;      // through a hollow wooden body
    let body = dry;
    for (const [f, q, g] of [[210, 1.4, 4], [480, 1.6, 3], [2600, .9, -4]]) {
      const b = ac.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = f; b.Q.value = q; b.gain.value = g; body.connect(b); body = b;
    }
    body.connect(comp);
    const verb = ac.createConvolver(), len = ac.sampleRate * 2.6 | 0, ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; }
    verb.buffer = ir; room = ac.createGain(); room.gain.value = .24; room.connect(verb); verb.connect(comp);
    hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1;
  }
  if (ac.state !== 'running') ac.resume();
}
const sounding = () => ac && ac.state === 'running';
/* A plucked string, worked out sample by sample. 'zheng' is bright, struck by a nail near the bridge;
   'qin' is dark silk, touched by a fingertip. */
function silk(f, kind) {
  const key = kind + Math.round(f * 10);
  if (strings.has(key)) return strings.get(key);
  const zheng = kind === 'zheng', sr = ac.sampleRate, w = zheng ? .42 : .5, n = Math.floor(sr / f + w), len = sr * 2.8 | 0;
  const buf = ac.createBuffer(1, len, sr), d = buf.getChannelData(0), raw = new Float32Array(n), ring = new Float32Array(n);
  let lp = 0, peak = 0;
  for (let p = 0; p < 2; p++) for (let i = 0; i < n; i++) { lp += (zheng ? .34 : .2) * ((Math.random() * 2 - 1) - lp); raw[i] = lp; }
  const at = Math.max(1, Math.round(n * (zheng ? .19 : .27)));                // where along the string it is plucked
  for (let i = 0; i < n; i++) ring[i] = raw[i] - .9 * raw[(i + n - at) % n];
  const keep = Math.pow(.001, 1 / (f * (zheng ? 3 : 4)));
  for (let i = 0; i < len; i++) {
    const k = i % n, v = ring[k];
    d[i] = v; peak = Math.max(peak, Math.abs(v));
    ring[k] = keep * ((1 - w) * v + w * ring[(k + 1) % n]);
  }
  for (let i = 0; i < len; i++) d[i] *= Math.min(1, (len - i) / (sr * .3)) / peak;
  const made = { buf, rate: f * (n - w) / sr };      // corrects for using a whole number of samples
  strings.set(key, made);
  return made;
}
/* bends: [[seconds, semitones], ...] the left hand pressing the string */
function string(kind, degree, vel, wait, pan, { bends, shake = 0, short } = {}) {
  const t = ac.currentTime + Math.max(0, wait), { buf, rate } = silk(pitch(degree), kind);
  const s = ac.createBufferSource(), lp = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = buf; s.playbackRate.value = rate;
  if (bends) {
    s.playbackRate.setValueAtTime(rate * 2 ** (bends[0][1] / 12), t);
    for (const [at, semis] of bends.slice(1)) s.playbackRate.exponentialRampToValueAtTime(rate * 2 ** (semis / 12), t + at);
  }
  if (shake) {                                       // vibrato that arrives after the pluck
    const o = ac.createOscillator(), a = ac.createGain();
    o.frequency.value = 5.6; a.gain.setValueAtTime(0, t + .18); a.gain.linearRampToValueAtTime(rate * shake, t + .45);
    o.connect(a); a.connect(s.playbackRate); o.start(t); o.stop(t + 2.6);
  }
  lp.type = 'lowpass'; lp.frequency.value = kind === 'zheng' ? 900 + 2300 * vel : 700 + 1700 * vel;
  g.gain.setValueAtTime((kind === 'zheng' ? .78 : .6) * vel, t);
  if (short) g.gain.setTargetAtTime(0, t + short, .05);
  s.connect(lp); lp.connect(g); out(g, pan); s.start(t); s.stop(t + (short ? short + .4 : 2.8));
}
function harmonic(degree, vel, wait, pan, short) {   // the string barely touched, so only its overtones ring
  const t = ac.currentTime + Math.max(0, wait), f = pitch(degree > 6 ? degree - 5 : degree) * 2, g = ac.createGain();
  g.gain.value = .34 * vel;
  for (const [m, a, fade] of [[1, .8, .75], [2, .16, .35], [3, .04, .15]]) {
    const o = ac.createOscillator(), e = ac.createGain(), hold = short ? .3 : 1;
    o.frequency.value = f * m; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(a, t + .004); e.gain.setTargetAtTime(0, t + .01, fade * hold);
    o.connect(e); e.connect(g); o.start(t); o.stop(t + fade * hold * 6);
  }
  out(g, pan);
}
function out(node, pan) {
  let end = node;
  if (ac.createStereoPanner) { end = ac.createStereoPanner(); end.pan.value = clamp(pan, -.7, .7); node.connect(end); }
  end.connect(dry); end.connect(room);
}
/* ring: a harmonic, for something meeting itself. plain: one clean pluck, for brushing. mark: a brushstroke, which the left hand follows. */
function tone(t, degree, vel, wait = 0, pan = 0, { ring = false, plain = false, mark = plain ? 0 : t.mark } = {}) {
  if (!sounding() || vel <= 0) return;
  const el = t.voice ?? 2;
  let d = degree > 9 ? 5 + degree % 5 : Math.max(0, degree);                // stays in the warm middle of the instrument
  const opts = {};
  if (t.lift && !ring && d < 8) d += 5;              // the radical stays low, and the other parts sing above it; so do vowels
  if (d > 9) { vel *= .8; mark = mark === 5 ? 5 : 0; }                       // high strings are never bent, or they squeak
  if (ring) { harmonic(d, vel * .8, wait, pan); return; }
  const press = d > 6 ? .5 : 1;                      // the left hand presses less on short, high strings, or they squeak
  if (mark === 3) opts.bends = [[0, 0], [.16, 0], [.42, -2 * press]];                   // sweeping left: slides down
  if (mark === 4) { opts.bends = [[0, -press], [.2, 0]]; opts.shake = .005; }    // sweeping right: opens into vibrato
  if (mark === 6) opts.bends = [[0, -press], [.18, 0]];                          // rising
  if (mark === 8) opts.bends = [[0, 0], [.16, 0], [.34, press], [.56, 0]];          // hooked: up and back
  if (mark === 5) opts.short = .25;                                           // dotted
  if (mark === 7) string('qin', d - 5, vel * .5, wait + .02, pan, {});      // turning: thumb and finger, an octave apart
  if (el === 3) harmonic(d, vel, wait, pan, mark === 5);
  else if (el === 2) string('qin', d - 5, vel, wait, pan, opts);
  else if (plain) string('zheng', d, vel, wait, pan, opts);
  else if (el === 0) string('zheng', d, vel, wait, pan, isStroke(t) && d <= 9 ? { bends: [[0, -press], [.08, -press], [.28, 0]], shake: .004, ...opts } : { shake: .004 });
  else if (el === 1) { const n = vel > .5 ? 3 : 1; for (let i = 0; i < n; i++) string('zheng', d, vel * [.55, .7, .9][i + 3 - n], wait + i * .09, pan, i === n - 1 ? opts : {}); }
  else { if (vel > .4) string('zheng', d + 1, vel * .4, wait, pan + .15, {}); string('zheng', d, vel, wait + (vel > .4 ? .09 : 0), pan, { shake: .003, ...opts }); }
}
/* A thread heard in its place. The way parts sit on the page is the way they sit in sound. */
function speak(t, vel, wait, pan) {
  if (isStroke(t) && t.pos === 1) {
    if (t.how === 0) pan = t.head.pid % 2 ? .5 : -.5;                                              // side by side: one answers the other
    if (t.how === 1) tone(t.first, noteOf(t.first), vel * .35, wait, -pan, { plain: true });        // stacked: they sound together
    if (t.how === 2) tone(t.first, noteOf(t.first), vel * .35, wait, 0, { ring: true });            // enclosed: the outer part rings around the inner
  }
  tone(t, noteOf(t), vel, wait, pan);
}
function knock(vel, wait = 0) {
  if (!sounding()) return;
  const t = ac.currentTime + Math.max(0, wait), o = ac.createOscillator(), g = ac.createGain();
  o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(92, t + .05);
  g.gain.setValueAtTime(.4 * vel, t); g.gain.exponentialRampToValueAtTime(.001, t + .16);
  o.connect(g); g.connect(dry); g.connect(room); o.start(t); o.stop(t + .2);
  const n = ac.createBufferSource(), b = ac.createBiquadFilter(), e = ac.createGain();
  n.buffer = hiss; b.type = 'bandpass'; b.frequency.value = 620; b.Q.value = 2.5;
  e.gain.setValueAtTime(.3 * vel, t); e.gain.exponentialRampToValueAtTime(.001, t + .05);
  n.connect(b); b.connect(e); e.connect(dry); n.start(t); n.stop(t + .1);
}
function flourish(el, wait) {                        // a run of strings when a character is complete
  if (!sounding()) return;
  if (el === 4) for (let i = 0; i < 7; i++) string('zheng', 9 - i, .2 + i * .02, wait + i * .075, .4 - i * .11, {});
  if (el === 0) for (let i = 0; i < 5; i++) string('zheng', 2 + i, .22 + i * .03, wait + i * .09, i * .15 - .3, {});
  if (el === 1) for (let i = 0; i < 4; i++) string('zheng', 3, .2 + i * .07, wait + i * .11, 0, {});
  if (el === 2) { string('qin', -5, .8, wait, -.1, {}); string('qin', 0, .6, wait + .06, .1, {}); }
  if (el === 3) [1, 3, 6].forEach((d, i) => harmonic(d, .5, wait + i * .13, i * .3 - .3));
}
function cadence(home, wait) {                       // come to rest on the first note
  const h = home % 5;
  if (sounding()) [h, h + 5, h + 7, h + 10].forEach((d, i) => string(i > 1 ? 'zheng' : 'qin', d - 5, .65, wait + i * .18, i * .2 - .3, i === 3 ? { shake: .004 } : {}));
}
const RISE = [0, 2, 1, 4, 2];                        // neighbouring threads of one letter ripple outward
const degreeOf = line => noteOf(line.t) + RISE[line.k % 5];

/* ------------------------------------------------------------------ *
 * 4. The loom
 * ------------------------------------------------------------------ */
const cv = $('loom'), cx = cv.getContext('2d');
const PLAIN = { N: 64, warpInk: Array(64).fill([120, 113, 98]) };
let W = 0, H = 0, C = 0, X = 0, Y = 0, dpr = 1;
let cloth = null, picture = null, bare = null;
let phase = 'typing', raf = 0;                       // typing, weaving, done
const seconds = () => performance.now() / 1000;
const ease = u => { u = clamp(u, 0, 1); return 1 - (1 - u) ** 3; };

function size() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  W = cv.clientWidth; H = cv.clientHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  C = Math.floor(Math.min(W - 28, H - 96)); X = Math.round((W - C) / 2); Y = Math.round((H - C) / 2) - 10;
  if (phase === 'typing' && told) entries(...told);
  wake();
}
function wood(x, y, w, h) {
  const g = cx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#9a6f48'); g.addColorStop(.35, '#7c5535'); g.addColorStop(1, '#4b321f');
  cx.fillStyle = g; cx.beginPath(); cx.roundRect ? cx.roundRect(x, y, w, h, h * .4) : cx.rect(x, y, w, h); cx.fill();
}
function shuttle(x, y, ink) {
  if (calm) return;
  cx.fillStyle = '#c99a66'; cx.beginPath();
  cx.moveTo(x - 36, y); cx.quadraticCurveTo(x, y - 13, x + 36, y); cx.quadraticCurveTo(x, y + 13, x - 36, y); cx.fill();
  cx.fillStyle = ink ? `rgb(${ink})` : '#2a2320'; cx.beginPath(); cx.ellipse(x, y, 17, 3.6, 0, 0, 7); cx.fill();
}

/* Typing: each new letter is woven as it is typed, and the strands move over to make room. */
let live = { cloth: PLAIN, img: null, rows: 0, list: [] }, prior = live, movedAt = -9, throwTime = .3, throws = 0, jolt = 0, newest = -1, meeting = null;
let keyAt = 0;
const twin = (a, b) => a.gap === b.gap && a.kind === b.kind && a.sub === b.sub && a.mark === b.mark && a.pid === b.pid && a.pos === b.pos && a.rad === b.rad && a.lead === b.lead;
function typed(value, grew) {
  const all = spin(value), list = cut(all), old = live.list, now = seconds();
  let p = 0, q = 0;
  while (p < list.length && p < old.length && twin(list[p], old[p])) { list[p].beat = old[p].beat; p++; }
  while (q < list.length - p && q < old.length - p && twin(list[list.length - 1 - q], old[old.length - 1 - q])) { list[list.length - 1 - q].beat = old[old.length - 1 - q].beat; q++; }
  const fresh = list.slice(p, list.length - q);
  fresh.forEach((t, i) => { t.beat = isStroke(t) && (i || !t.pos) ? [2, 4, 5][t.pos] : i || p === 0 ? 2 : clamp(Math.round((now - keyAt) / .08), 1, 12); });
  keyAt = now;
  say(all.length > FULL ? `The loom is full at ${FULL} threads. Anything after that is left off.` : '');
  if (!fresh.length && list.length === old.length) { if (grew) { audio(); knock(.45); } return; }
  prior = live; movedAt = now; throws++;
  const c = hasThread(list) ? makeCloth(list) : PLAIN;
  live = { cloth: c, img: c === PLAIN ? null : render(c, 640), rows: c === PLAIN ? 0 : Math.min(c.pass, c.half), list };
  explain(list, fresh.length ? list[list.length - 1 - q] : null);
  audio();
  if (fresh.length) {
    const whole = onsets(list), at = fresh.map((_, i) => whole[p + i] - whole[p]), sum = at[at.length - 1];
    const fit = Math.min(1, 3 / (sum || 1));
    throwTime = Math.max(.26, sum * fit + .12); jolt = 1;
    newest = p;
    fresh.slice(0, 40).forEach((t, i) => { if (t.gap === undefined) speak(t, .85, at[i] * fit, i % 2 ? .25 : -.25); });
    // the letters just before it answer softly, so a word grows into a phrase
    if (fresh.length <= 2) list.slice(Math.max(0, p - 2), p).reverse().forEach((t, i) => { if (t.gap === undefined) tone(t, noteOf(t), .28 - i * .1, .18 * (i + 1), i ? -.4 : .4, { plain: true }); });
    knock(.5, throwTime * .9);
    const t = fresh[fresh.length - 1];                // it has been here before: ring, and light the squares where they meet
    if (t.gap === undefined && list.some(o => o.gap === undefined && same(o, t) && (isStroke(t) ? o.head !== t.head : o !== t))) { tone(t, noteOf(t), .55, throwTime + .1, 0, { ring: true }); meeting = { t, at: now + throwTime }; }
    else if (isStroke(t) && !list.some(o => o.cid === t.cid - 1 && o.voice === t.first.voice)) { flourish(t.first.voice, throwTime + .12); jolt = 1.6; }
  } else {                                            // backspace unweaves
    throwTime = .2; jolt = .5; newest = -1;
    const gone = old[p];
    if (gone && gone.gap === undefined) tone({ mark: 3, kind: 5 }, noteOf(gone), .4);
    knock(.25);
  }
  wake();
}
let brushed = [];                                    // strings plucked by hand while the loom is bare
const HUI = [1 / 8, 1 / 6, 1 / 5, 1 / 4, 1 / 3, 2 / 5, 1 / 2, 3 / 5, 2 / 3, 3 / 4, 4 / 5, 5 / 6, 7 / 8];
function drawHui(alpha, down = C) {                  // the thirteen pearl dots that mark a guqin's harmonics
  if (alpha <= 0) return;
  cx.globalAlpha = alpha; cx.fillStyle = '#efe6d2';
  for (const h of HUI) if (h * C < down - 6) { cx.beginPath(); cx.arc(X + 9, Y + h * C, h === .5 ? 6 : 4, 0, 7); cx.fill(); }
  cx.globalAlpha = 1;
}
/* The phrase along the bottom and up the side, so each crossing can be looked up. Only you see these. */
const pale = ink => `rgb(${ink.map((v, k) => v * .5 + [233, 223, 202][k] * .5 | 0)})`;
let looking = null;                                  // the crossing being pointed at
const beside = () => W - X - C > 250;                  // is there room for dictionary entries next to the cloth?
/* Break Chinese text into at most n lines of a given width. */
function wrapped(text, width, n) {
  const lines = ['']; let cut = false;
  n = Math.max(n, text.split('\n').length);
  for (const ch of text) {
    if (ch === '\n') { lines.push(''); continue; }
    const at = lines.length - 1;
    if (cx.measureText(lines[at] + ch).width <= width || '，。、：）'.includes(ch)) lines[at] += ch;
    else if (lines.length < n) lines.push(ch);
    else { cut = true; break; }
  }
  if (cut) lines[n - 1] = [...lines[n - 1]].slice(0, -1).join('') + '…';
  return lines;
}
/* Each character with its entry, next to its own band. Where bands are thin the entries move up to make room. */
function drawEntries(c, rows) {
  const s = C / c.N, serif = '"Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", STSong, SimSun, serif', x = X + C + 36;
  let floor = 1e9;
  for (const p of c.spans) {
    if (p.from >= rows) break;
    if (!isStroke(p.t)) continue;
    const [head, says] = entryParts(c.list.words[p.word]), to = Math.min(p.to, rows), tall = (to - p.from) * s;
    cx.font = `21px ${serif}`; const wide = cx.measureText(head).width + 12;
    cx.font = `16px ${serif}`;
    const lines = wrapped(says, Math.min(300, W - x - wide - 16), Math.max(1, Math.floor(tall / 21))), h = Math.max(21, lines.length * 21);
    const y = Math.min(Y + C - (p.from + to) / 2 * s, floor - h / 2);
    if (y < 14) break;
    floor = y - h / 2;
    cx.fillStyle = '#b9b09c'; lines.forEach((l, i) => cx.fillText(l, x + wide, y + (i - (lines.length - 1) / 2) * 21));
    cx.font = `21px ${serif}`; cx.fillStyle = '#d9cfb8'; cx.fillText(head, x, y);
  }
}
function drawLabels(c, rows, fade) {
  if (!c.letters) return;
  const s = C / c.N, words = c.list.words, face = '"Gill Sans", "Avenir Next", "PingFang SC", sans-serif';
  const at = looking && c === cloth && phase === 'done' ? [c.warp[looking.i], c.weft[looking.j]].map(l => l && (l.t.head || l.t)) : [];
  cx.globalAlpha = fade; cx.textBaseline = 'middle';
  const letter = (p, x, y, on) => {
    const text = p.t.ch;
    cx.font = `${on ? '700 23px' : '16px'} ${face}`; cx.fillStyle = on ? '#fff' : pale(inkOf(p.t)); cx.fillText(text, x, y);
  };
  let y0 = 1e9, x0 = -1e9;
  cx.textAlign = 'center';
  for (const p of c.letters) {
    if (!p.t.ch) continue;
    const shown = Math.min(p.to, rows), y = Y + C - (p.from + shown) / 2 * s, x = X + (p.from + p.to) / 2 * s;
    if (p.from < rows && X > 40 && (y0 - y >= 13 || at[1] === p.t)) { y0 = y; letter(p, X - 30, y, at[1] === p.t); }
    if (c.warp[p.from] && c.warp[p.from].t === p.t && (x - x0 >= (isStroke(p.t) ? 17 : 11) || at[0] === p.t)) { x0 = x; letter(p, x, Y + C + 47, at[0] === p.t); }
  }
  if (words && W - X - C > 104) {
    cx.textAlign = 'left'; let last = 1e9;
    if (beside()) drawEntries(c, rows);
    for (const p of c.spans) {
      if (p.from >= rows) break;
      const top = Y + C - Math.min(p.to, rows) * s, y = (top + Y + C - p.from * s) / 2, w = words[p.word] || '', text = w;
      cx.fillStyle = '#8f8878'; cx.fillRect(X + C + 24, top + 1, 2, Math.max(2, (Math.min(p.to, rows) - p.from) * s - 2));
      if (isStroke(p.t) && beside()) { last = y; continue; }
      if (last - y < 17) continue;
      last = y; cx.fillStyle = '#d9cfb8'; cx.font = `17px ${face}`;
      cx.fillText(text.length > 18 ? text.slice(0, 17) + '…' : text, X + C + 34, y, W - X - C - 40);
    }
  }
  cx.globalAlpha = 1;
}
/* Light up every place in these rows where the thread meets its own letter. */
function drawMeetings(c, t, rows, glow) {
  const s = C / c.N;
  cx.fillStyle = `rgba(255,246,220,${glow})`;
  for (let i = 0; i < c.N;) {
    let e = i + 1; const a = c.warp[i];
    while (e < c.N && c.warp[e] && a && c.warp[e].t === a.t) e++;
    if (a && same(a.t, t)) for (const p of c.letters) if (p.from < rows && same(p.t, t)) cx.fillRect(X + i * s, Y + C - Math.min(rows, p.to) * s, (e - i) * s, (Math.min(rows, p.to) - p.from) * s);
    i = e;
  }
}
function drawTyping(now) {
  brushed = brushed.filter(h => now - h.at < 1);
  const m = ease((now - movedAt) / .5), a = prior.cloth, b = live.cloth, sa = C / a.N, sb = C / b.N;
  const still = calm ? 0 : 1, kick = still * jolt * Math.exp(-(now - movedAt) * 3.2);
  cx.lineWidth = Math.max(1, (sa + (sb - sa) * m) * .62);
  for (let i = 0; i < b.N; i++) {
    // each strand keeps its place counted from the nearer edge; new ones arrive from the middle
    const right = i >= b.N / 2, e = right ? b.N - 1 - i : i, known = e < a.N / 2;
    const from = known ? (e + .5) * sa : C / 2, at = from + ((e + .5) * sb - from) * m, x = X + (right ? C - at : at);
    const ink = b.warpInk[i], was = known ? a.warpInk[right ? a.N - 1 - e : e] : null;
    if (!ink) continue;
    const mix = was ? ink.map((v, k) => was[k] + (v - was[k]) * m) : ink;
    let pull = still * (Math.sin(now * .9 + i * .35) * 3 + Math.sin(now * 1.7 + i * 1.3) * 2) + kick * 16 * Math.sin((now - movedAt) * 26 - e * .3);
    for (const h of brushed) if (Math.abs(x - X - h.x * C) < C * .022) pull += still * 9 * Math.sin((now - h.at) * 60) * Math.exp(-(now - h.at) * 5);
    cx.globalAlpha = known && was ? 1 : m;
    cx.strokeStyle = `rgb(${mix.map(v => v * .85 | 0)})`;
    cx.beginPath(); cx.moveTo(x, Y - 24); cx.bezierCurveTo(x + pull, Y + C * .33, x - pull * .7, Y + C * .66, x, Y + C + 24); cx.stroke();
  }
  cx.globalAlpha = 1;
  if (phase === 'typing') { drawHui(1, C - live.rows * sb); if (live.rows) drawLabels(b, live.rows, m); }
  const slip = (l, alpha, h, hold) => {              // the cloth so far, up to height h
    if (!l.img || h <= 0) return;
    cx.save(); cx.beginPath(); cx.rect(X, Y + C - Math.min(h, hold), C, Math.min(h, hold));
    if (h > hold) { const w = C * reach; cx.rect(left ? X + C - w : X, Y + C - h, w, h - hold); }
    cx.clip(); cx.globalAlpha = alpha;
    if (alpha === 1) cx.clearRect(X, Y, C, C);
    cx.drawImage(l.img, X, Y, C, C); cx.restore();
  };
  const f = (now - movedAt) / throwTime, reach = clamp(f, 0, 1), left = throws % 2 === 0;
  const was = prior.rows * sa, is = live.rows * sb, base = Math.min(was, is);
  if (m < 1) slip(prior, 1, Math.min(was, Math.max(base, was + (is - was) * m)), 1e9);
  slip(live, m, is, is > was + 1 ? was : 1e9);
  if (meeting && live.rows && phase === 'typing') {
    const e = now - meeting.at;
    if (e > 1.3) meeting = null; else if (e > 0) drawMeetings(live.cloth, meeting.t, live.rows, .55 * Math.sin(Math.min(1, e / 1.3) * Math.PI));
  }
  if (f < 1 && newest >= 0 && live.rows) {
    const line = live.cloth.weftInk[live.rows - 1];
    shuttle(X + (left ? C - C * reach : C * reach), Y + C - is, line);
  }
}

/* Weaving the rest, in the rhythm it was typed. */
let began = 0, rowAt = [], planned = 0, start = 0, lead = 0;
function prepare(list) {
  cloth = makeCloth(list);
  const px = Math.min(1200, Math.round(Math.max(700, C * dpr)));
  picture = render(cloth, px); bare = render(cloth, px, true);
  quietStripes(); humming = [];
}
function weave(list, from = 0) {
  prepare(list);
  const { weft, N } = cloth, { unit, lasts } = timing(list), spans = [];
  for (let j = from; j < N;) {                       // one stretch of rows for each thread
    let e = j + 1;
    while (e < N && (weft[e] ? weft[j] && weft[e].t === weft[j].t : !weft[j])) e++;
    const t = weft[j] ? weft[j].t : { gap: 1 }, next = e < N && weft[e] ? weft[e].t : null;
    spans.push([j, e, Math.max((lasts(t) + breath(t, next)) * unit, (e - j) * .03)]); j = e;
  }
  const total = spans.reduce((s, x) => s + x[2], 0), fit = Math.min(1, 18 / total) * Math.max(1, Math.min(1.3, 3 / total));
  rowAt = Array(N).fill(0);
  let t = 0;
  for (const [j, e, d] of spans) for (let r = j; r < e; r++) rowAt[r] = t += d * fit / (e - j);
  start = from; planned = from; lead = from ? .3 : 1.1;
  phase = 'weaving'; began = seconds();
  if (!from) { prior = live = { cloth: PLAIN, img: null, rows: 0, list: [] }; }
  show(); wake();
}
function finish() { phase = 'done'; summary(); live = prior = { cloth: PLAIN, img: null, rows: 0, list: [] }; show(); wake(); }
function plan(t) {                                   // hand notes to the audio clock just before they are due
  const { N, weft } = cloth;
  while (planned < N) {
    const wait = (planned > start ? rowAt[planned - 1] : 0) - t;
    if (wait > .12) return;
    const line = weft[planned], before = weft[planned - 1];
    if (wait > -.15) {
      const first = !line || !before || before.t !== line.t;
      if (line) {
        if (first) speak(line.t, .9, wait, planned % 2 ? .3 : -.3);
        else if (line.k % 2 === 0 && (line.t.mark === 1 || line.t.mark === 4)) tone(line.t, degreeOf(line), .16, wait, planned % 2 ? .3 : -.3, { plain: true });
        if (first) knock(.5, wait);
      }
      if (planned === N - 1) cadence(cloth.home, wait + .4);
    }
    planned++;
  }
}
function drawWeaving(now) {
  const t = now - began - lead, { N, weftInk } = cloth, s = C / N, P = picture.width;
  if (t < 0 && !start) {
    prior = live = { cloth, img: null, rows: 0, list: [] };
    movedAt = -9; drawTyping(now); return;
  }
  plan(t);
  let row = start;
  while (row < N && rowAt[row] <= t) row++;
  if (row >= N && t > rowAt[N - 1] + .3) finish();
  const from = row > start ? rowAt[row - 1] : 0, f = row < N ? clamp((t - from) / (rowAt[row] - from), 0, 1) : 0, fell = C - row * s;
  drawEnds();
  cx.drawImage(bare, 0, 0, P, P, X, Y, C, C);
  drawLabels(cloth, row, 1);
  cx.save(); cx.beginPath(); cx.rect(X, Y + fell, C, C - fell);
  const right = row % 2 === 0, reach = Math.min(1, f * 1.15) * C;
  if (row < N) cx.rect(right ? X : X + C - reach, Y + fell - s, reach, s);
  cx.clip(); cx.clearRect(X, Y, C, C); cx.drawImage(picture, X, Y, C, C); cx.restore();
  if (row < N) {
    const beat = !calm && f > .6 ? Math.sin((f - .6) / .4 * Math.PI) : 0;
    wood(X - 10, Y + fell - s - 40 + beat * 26, C + 20, 9);
    shuttle(X + (right ? reach : C - reach), Y + fell - s * .5, weftInk[row]);
  }
}
function drawEnds() {                                // the warp running out to the beams
  const P = bare.width;
  cx.drawImage(bare, 0, 0, P, 2, X, Y - 24, C, 24); cx.drawImage(bare, 0, P - 2, P, 2, X, Y + C, C, 24);
}

/* ------------------------------------------------------------------ *
 * 5. The finished cloth performs
 * A part plays its own phrase, each stroke for as long as it lasts, then takes a breath. Phrases have
 * different lengths, so when several play together they keep falling in new ways. A letter reads its
 * own weave as a rhythm: where its thread lies on top it sounds, where it dives under it rests.
 * ------------------------------------------------------------------ */
const STEPS = 16;
let playing = [], stepAt = 0, stepNo = 0, stepLen = .18, ticker = 0, flashes = [], recital = null;
function rhythmOf(c, t) {
  if (isStroke(t)) {
    const { lasts } = timing(c.list), steps = [];
    for (const o of c.list) if (o.head === t.head) {
      steps.push({ x: Math.max(0, c.warp.findIndex(l => l && l.t === o)), vel: steps.length ? .55 : .8, degree: noteOf(o) });
      for (let k = 1; k < lasts(o); k++) steps.push(null);
    }
    do steps.push(null); while (steps.length < 7);
    return steps;
  }
  const row = c.weft.findIndex(l => l && l.t === t), mid = row + 1 < c.half && c.weft[row + 1] && c.weft[row + 1].t === t ? row + 1 : row;
  const cells = Array.from({ length: STEPS }, (_, s) => Math.floor(s * c.half / STEPS));
  const on = cells.map(x => c.warp[x] && crossing(c, x, mid));
  const steps = cells.map((x, s) => {
    if (!on[s] || (on[(s + STEPS - 1) % STEPS] && s % 2)) return null;         // a long float is held, not repeated
    return { x, vel: s % 4 === 0 ? .8 : .55, degree: noteOf(c.warp[x].t), ring: !isStroke(t) && same(c.warp[x].t, t) };
  });
  if (!steps.some(Boolean)) steps[0] = { x: 0, vel: .7, degree: noteOf(t) };
  steps.length = 12 + t.kind % 5;                    // each letter's loop has its own length
  if (!steps.some(Boolean)) steps[0] = { x: 0, vel: .7, degree: noteOf(t) };
  return steps;
}
function addStripe(t) {
  t = t.head || t;
  if (playing.some(p => keyOf(p.t) === keyOf(t))) return;
  playing.push({ t, steps: rhythmOf(cloth, t) });
  if (playing.length > 7) playing.shift();
  if (!ticker) {
    stepLen = timing(cloth.list).unit * (isStroke(t) ? 1.1 : 1.3);
    stepNo = 0; stepAt = seconds() + .05; ticker = setInterval(tick, 25); tick();
  }
  wake();
}
function toggleStripe(t) {
  if (recital) endRecital();
  if (playing.some(p => keyOf(p.t) === keyOf(t))) { playing = playing.filter(p => keyOf(p.t) !== keyOf(t)); if (!playing.length) quietStripes(); } else addStripe(t);
  show(); wake();
}
function quietStripes() { clearInterval(ticker); ticker = 0; playing = []; flashes = []; recital = null; }
function tick() {
  const now = seconds();
  if (stepAt < now - .2) stepAt = now + .03;
  while (stepAt < now + .11) {
    const loud = 1.05 / Math.sqrt(Math.max(1, playing.length)), wait = stepAt - now;
    for (const p of playing) {
      const h = p.steps[stepNo % p.steps.length];
      if (!h) continue;
      tone(p.t, h.degree, h.vel * loud, wait, h.x / cloth.half * 1.1 - .55, { ring: h.ring, mark: stepNo % p.steps.length === 0 ? p.t.mark : 0 });
      flashes.push({ t: p.t, x: h.x, at: stepAt });
    }
    stepNo++; stepAt += stepLen;
  }
}
/* Let it play: not a loop but a piece. Each part, or each word, is a phrase with a breath after it. Then, as the
   cloth mirrors itself, the music turns round and goes back to where it began, lighter and a little quicker. */
function compose(c) {
  const { unit, lasts } = timing(c.list), home = c.home % 5, notes = [];
  let phrases = [], last = null;
  for (const t of c.list) {
    if (t.gap !== undefined) { last = null; continue; }
    if (!last || (isStroke(t) ? t.head !== last.head : t.start)) phrases.push([]);
    phrases[phrases.length - 1].push(t); last = t;
  }
  const hop = Math.ceil(phrases.length / 9); phrases = phrases.filter((_, i) => i % hop === 0);
  let at = 0;
  const low = (d, vel) => notes.push({ at, low: d - 5, vel });
  phrases.forEach((ph, k) => {                       // going out
    if (!k || ph[0].start) low(home, .45);
    ph.forEach(t => { notes.push({ at, t, vel: .85, x: 1 }); at += lasts(t) * unit * 1.15; });
    const end = ph[ph.length - 1];
    notes.push({ at: at + unit, t: end, vel: .32, ring: true });             // the last note answers itself, far away
    at += (phrases[k + 1] && phrases[k + 1][0].start ? 5 : 3) * unit;
  });
  at += 2 * unit;
  const back = phrases.slice().reverse(), count = back.reduce((n, ph) => n + ph.length, 0); let n = 0;
  back.forEach((ph, k) => {                          // and coming back
    if (back[k + 1]) low(noteOf(back[k + 1][0]) % 5, .4); else low(home, .45);
    ph.slice().reverse().forEach(t => {
      const slow = ++n > count - 3 ? 1.3 + .25 * (n - count + 3) : .85;     // it slows down to finish
      notes.push({ at, t, vel: .6, x: 1, plain: true, up: noteOf(t) < 5 }); at += lasts(t) * unit * slow;
    });
    at += 2 * unit;
  });
  notes.sort((a, b) => a.at - b.at);
  notes.end = at;
  return notes;
}
function startRecital() {
  quietStripes();
  const notes = compose(cloth);
  recital = { notes, k: 0, began: seconds() + .1 };
  playing = [{ t: notes.find(n => n.x).t }];
  ticker = setInterval(recite, 25); recite(); show(); wake();
}
function recite() {
  const now = seconds(), { notes, began } = recital;
  while (recital.k < notes.length && began + notes[recital.k].at < now + .11) {
    const n = notes[recital.k++], wait = began + n.at - now;
    if (wait > -.2) {
      if (n.t) tone(n.t, noteOf(n.t) + (n.up ? 5 : 0), n.vel, wait, recital.k % 2 ? .25 : -.25, { ring: !!n.ring, plain: !!n.plain });
      else if (sounding()) string('qin', n.low, n.vel, wait, 0);
    }
    if (!n.x) continue;
    playing = [...playing.filter(p => keyOf(p.t) !== keyOf(n.t)), { t: n.t }].slice(-3);                  // the last few stay lit
    flashes.push({ t: n.t, x: Math.max(0, cloth.warp.findIndex(l => l && l.t === n.t)), at: began + n.at });
  }
  if (!recital.closing && now > began + notes.end) { recital.closing = now; cadence(cloth.home, .05); }
  if (recital.closing && now > recital.closing + 1.6) endRecital();
}
function endRecital() { quietStripes(); show(); wake(); }

let humming = [];
function drawDone(now) {
  const { N, half, weft } = cloth, P = picture.width, k = P / C, s = C / N;
  drawEnds();
  cx.drawImage(picture, X, Y, C, C);
  drawLabels(cloth, cloth.half, 1);
  if (playing.length) {
    cx.fillStyle = 'rgba(21,25,29,.62)'; cx.fillRect(X, Y, C, C);
    const lit = new Set(playing.map(p => keyOf(p.t)));
    for (let j = 0; j < N; j++) if (weft[j] && lit.has(keyOf(weft[j].t))) cx.drawImage(picture, 0, j * s * k, P, s * k, X, Y + j * s, C, s);
    flashes = flashes.filter(h => now - h.at < .5);
    const w = Math.ceil(half / STEPS) * s;
    cx.globalCompositeOperation = 'lighter';
    for (const h of flashes) {
      if (now < h.at || !lit.has(keyOf(h.t))) continue;
      cx.globalAlpha = .9 * Math.exp(-(now - h.at) * 7);
      for (let j = 0; j < N; j++) if (weft[j] && keyOf(weft[j].t) === keyOf(h.t)) for (const x of [h.x * s, C - h.x * s - w]) cx.drawImage(picture, x * k, j * s * k, w * k, s * k, X + x, Y + j * s, w, s);
    }
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
  }
  if (looking && !playing.length) {                  // the two letters being pointed at, across the whole cloth
    const a = cloth.warp[looking.i], b = weft[looking.j];
    const run = (lines, at) => { let p = at, q = at + 1; const id = l => l.t.head || l.t; while (p > 0 && lines[p - 1] && id(lines[p - 1]) === id(lines[at])) p--; while (q < N && lines[q] && id(lines[q]) === id(lines[at])) q++; return [p, q]; };
    cx.strokeStyle = 'rgba(255,248,228,.75)'; cx.lineWidth = 1.5;
    if (a) { const [p, q] = run(cloth.warp, looking.i); cx.strokeRect(X + p * s, Y - 1, (q - p) * s, C + 2); }
    if (b) { const [p, q] = run(weft, looking.j); cx.strokeRect(X - 1, Y + p * s, C + 2, (q - p) * s); if (a) { const [m, n] = run(cloth.warp, looking.i); cx.lineWidth = 3; cx.strokeStyle = '#fff'; cx.strokeRect(X + m * s, Y + p * s, (n - m) * s, (q - p) * s); } }
  }
  humming = humming.filter(h => now - h.at < .9);
  for (const h of humming) {                         // plucked threads shiver
    const e = now - h.at, d = calm ? 0 : h.amp * Math.sin(e * 62) * Math.exp(-e * 5);
    if (!playing.length) h.row ? cx.drawImage(picture, 0, h.i * s * k, P, s * k, X, Y + h.i * s + d, C, s) : cx.drawImage(picture, h.i * s * k, 0, s * k, P, X + h.i * s + d, Y, s, C);
    cx.fillStyle = `rgba(255,244,214,${.3 * Math.exp(-e * 6)})`;
    h.row ? cx.fillRect(X, Y + h.i * s, C, s) : cx.fillRect(X + h.i * s, Y, s, C);
  }
}
function frame() {
  raf = 0;
  const now = seconds();
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cx.clearRect(0, 0, W, H);
  if (phase === 'typing') drawTyping(now);
  else if (phase === 'weaving') drawWeaving(now);
  if (phase === 'done') drawDone(now);
  wood(X - 18, Y - 34, C + 36, 14); wood(X - 18, Y + C + 20, C + 36, 14);
  if (phase === 'weaving' || playing.length || humming.length || (phase === 'typing' && (!calm || now - movedAt < 1.4))) wake();
}
function wake() { if (!raf && !$('weaving').hidden) raf = requestAnimationFrame(frame); }

/* Brushing the cloth: you hear whichever thread lies on top, in the voice of its colour. */
const harmonicSoft = (d, vel, wait, pan) => { if (sounding()) harmonic(clamp(d, 0, 9), vel * .4, wait, pan); };
function touch(c, i, j, vel, wait) {
  const a = c.warp[i], b = c.weft[j];
  if (!a && !b) return false;                        // a hole is silent
  const pan = i / c.N * 1.2 - .6;
  if (!a || !b) { harmonicSoft(degreeOf(a || b), vel, wait, pan); return true; }  // loose threads ring faintly
  const top = c.over[j * c.N + i] ? b : a;
  tone(top.t, top === b ? noteOf(b.t) + RISE[i % 5] : degreeOf(a), vel, wait, pan, { plain: true, ring: a.k === 0 && same(a.t, b.t) });
  return true;
}
function strum(c, from, to, seen) {
  const at = v => clamp(Math.floor(v * c.N), 0, c.N - 1), i1 = at(to.x), j1 = at(to.y);
  const cross = (p, q, row) => {
    const n = Math.abs(q - p), dir = Math.sign(q - p), hop = Math.max(1, Math.ceil(n / 5));
    for (let k = hop, o = 0; k <= n; k += hop, o++) {
      const h = p + dir * k;
      if (touch(c, row ? i1 : h, row ? h : j1, row ? .4 : .55, o * .025) && seen) seen(h, row);
    }
  };
  cross(at(from.x), i1, false); cross(at(from.y), j1, true);
}
function brush(from, to) {                           // the bare loom is already an instrument, of 15 strings
  const at = v => clamp(Math.floor(v * 15), 0, 14), p = at(from.x), q = at(to.x), dir = Math.sign(q - p);
  for (let k = 1; k <= Math.abs(q - p); k++) {
    const i = p + dir * k;
    if (sounding()) HUI.some(h => Math.abs(h - to.y) < .012) ? harmonic(i % 10, .5, k * .03, i / 14 - .5) : string('qin', i - 5, .6, k * .03, i / 14 - .5);
    brushed.push({ x: (i + .5) / 15, at: seconds() });
  }
  if (brushed.length > 24) brushed = brushed.slice(-24);
  wake();
}
let hand = null, press = null;
const spot = e => { const b = cv.getBoundingClientRect(); return { x: (e.clientX - b.left - X) / C, y: (e.clientY - b.top - Y) / C }; };
const inside = p => p.x >= 0 && p.x < 1 && p.y >= 0 && p.y < 1;
const shiver = (i, row) => { humming.push({ i, row, at: seconds(), amp: 4 }); if (humming.length > 60) humming.shift(); wake(); };
cv.addEventListener('pointerdown', e => {
  audio();
  if (phase === 'typing' && !gift) { e.preventDefault(); $('words').focus(); }
  if (phase !== 'done') return;
  hand = spot(e); press = inside(hand) ? { x: e.clientX, y: e.clientY } : null;
});
cv.addEventListener('pointermove', e => {
  const p = spot(e);
  if (phase === 'typing' && !gift) { if (hand && inside(hand) && inside(p)) brush(hand, p); hand = p; return; }
  if (phase !== 'done') return;
  if (inside(p)) look(Math.floor(p.x * cloth.N), Math.floor(p.y * cloth.N)); else if (hand && inside(hand)) summary();
  if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8) press = null;
  if (hand && !press && (inside(p) || inside(hand))) strum(cloth, hand, p, shiver);
  hand = p;
});
cv.addEventListener('pointerleave', () => { hand = press = null; if (phase === 'done') summary(); });
cv.addEventListener('pointercancel', () => { hand = press = null; });
cv.addEventListener('pointerup', e => {
  if (press && phase === 'done') { const line = cloth.weft[Math.floor(spot(e).y * cloth.N)]; if (line) toggleStripe(line.t); }
  press = null;
  if (e.pointerType !== 'mouse') hand = null;
});
let finger = { i: 0, j: 0 };
cv.addEventListener('keydown', e => {
  if (phase !== 'done') return;
  const N = cloth.N, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  finger.i %= N; finger.j %= N;
  if (d) {
    finger = { i: (finger.i + d[0] + N) % N, j: (finger.j + d[1] + N) % N };
    audio(); touch(cloth, finger.i, finger.j, .7, 0); look(finger.i, finger.j); shiver(d[0] ? finger.i : finger.j, !d[0]);
  } else if (e.key === 'Enter' || e.key === ' ') { audio(); const line = cloth.weft[finger.j]; if (line) toggleStripe(line.t); } else return;
  e.preventDefault();
});

/* ------------------------------------------------------------------ *
 * 6. The quilt
 * ------------------------------------------------------------------ */
const mine = {
  read() { try { return JSON.parse(localStorage.getItem('woven-squares-5') || '[]').filter(decode); } catch { return []; } },
  add(code) { const all = this.read(); if (!all.includes(code)) { try { localStorage.setItem('woven-squares-5', JSON.stringify([...all, code].slice(-24))); } catch {} } },
};
let squares = [], travelling = 0, job = 0;
const SAMPLES = ['爱', '家', '自然', '月亮', '妈妈', '山水', 'home', 'love', 'hello', 'rain', 'thank you', 'moonlight'];
function buildQuilt() {
  const shared = (window.QUILT || []).filter(decode), own = mine.read().filter(c => !shared.includes(c));
  const codes = [...SAMPLES.map(word => ({ word })), ...shared.map(code => ({ code })), ...own.map(code => ({ code, own: true }))];
  $('patches').textContent = $('samples-woven').textContent = ''; squares = [];
  const ticket = ++job;
  codes.forEach(({ word, code, own }, i) => {
    const b = document.createElement('button'), c = makeCloth(word ? cut(spin(word)) : decode(code));
    b.className = own ? 'patch own' : 'patch';
    b.setAttribute('aria-label', word ? `${word}. Open it up close.` : `Square ${i + 1 - SAMPLES.length}${own ? ', yours, saved on this device' : ''}. Open it up close.`);
    b.onclick = () => { stopTravel(); audio(); prepare(c.list); phase = 'done'; fromQuilt = true; open('loom'); summary(); };
    let last = null;
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect(), p = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
      if (last && !travelling) strum(c, last, p);
      last = p;
    });
    b.addEventListener('pointerleave', () => { last = null; });
    if (word) {                                      // samples carry their word; everyone else's stay private
      const box = document.createElement('div'), name = document.createElement('p');
      name.textContent = word; name.setAttribute('aria-hidden', 'true'); box.append(b, name); $('samples-woven').append(box);
    } else $('patches').append(b);
    squares.push({ b, c });
  });
  fitQuilt();
  let k = 0;                                         // draw a square at a time so the page never stalls
  const next = () => {
    if (ticket !== job || k >= squares.length) return;
    squares[k].b.append(render(squares[k].c, 420)); k++;
    setTimeout(next, 0);
  };
  next();
  $('quilt-note').textContent = own.length ? 'Squares with a dashed edge are yours. They are saved on this device and are not in the shared quilt yet.'
    : shared.length ? '' : 'No squares yet. Weave something, then choose Share to add the first.';
}
function fitQuilt() {
  const n = squares.length - SAMPLES.length;
  if (n < 1) return;
  const wide = innerWidth - 32, tall = Math.max(260, innerHeight - 310);
  let best = 1, side = 0;
  for (let cols = 1; cols <= n; cols++) { const s = Math.min(wide / cols, tall / Math.ceil(n / cols)); if (s > side) { side = s; best = cols; } }
  side = Math.min(200, Math.max(56, Math.floor(side))); best = Math.max(1, Math.min(best, Math.floor(wide / side)));
  $('patches').style.gridTemplateColumns = `repeat(${best}, ${side}px)`;
}
function travel() {
  if (travelling) { stopTravel(); return; }
  audio();
  $('travel').textContent = 'Stop';
  $('quilt').classList.add('playing');
  let k = 0;
  const step = () => {
    squares.forEach((s, i) => s.b.classList.toggle('lit', i === k));
    if (k >= squares.length) { stopTravel(); return; }
    const { c } = squares[k];
    const some = c.list.slice(0, 14), when = onsets(some), at = when.end + .2;
    some.forEach((t, i) => { if (t.gap === undefined) speak(t, .8, .03 + when[i], i % 2 ? .25 : -.25); });
    if (sounding()) string('qin', c.home - 5, .5, .03, 0);
    k++;
    travelling = setTimeout(step, Math.max(.8, at) * 1000);
  };
  step();
}
function stopTravel() {
  clearTimeout(travelling); travelling = 0;
  $('travel').textContent = 'Play them all';
  $('quilt').classList.remove('playing');
  squares.forEach(s => s.b.classList.remove('lit'));
}

/* ------------------------------------------------------------------ *
 * 7. The page
 * ------------------------------------------------------------------ */
let fromQuilt = false, gift = null;
const say = text => { $('say').textContent = text; };
/* Making sense of it: which letters meet, and what that does to the weave. */
const sense = (main, more = '', zh = false) => { $('sense-main').textContent = main; $('sense-more').textContent = more; $('sense').className = zh ? 'zh' : ''; $('sense').lang = zh ? 'zh' : 'en'; };
const welcome = () => sense('Brush the strings or type a word meaningful to you.');
const listed = all => all.length > 1 ? all.slice(0, -1).join(', ') + ' and ' + all[all.length - 1] : all[0];
const nameOf = t => t.ch || (isStroke(t) ? 'a part' : isVowel(t) ? 'a vowel' : 'a consonant');
/* A Chinese character speaks for itself: its dictionary entry, or just its parts if it has none. */
/* Some characters in the dictionary are so rare that a device has no shape for them, only an empty box. */
const drawn = new Map(), tester = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
tester.canvas.width = tester.canvas.height = 24;
function shapeOf(ch) {
  tester.clearRect(0, 0, 24, 24); tester.font = '20px "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", STSong, SimSun, serif'; tester.textBaseline = 'middle'; tester.fillText(ch, 2, 12);
  return tester.getImageData(0, 0, 24, 24).data.filter((_, i) => i % 4 === 3).join();
}
let boxes = null;
function canDraw(ch) {
  const n = ch.codePointAt(0);
  if (n >= 0x4e00 && n < 0x9fa6 || n < 0x3400) return true;
  if (!boxes) boxes = [0x2fa6d, 0x3fffd, 0x9fffd].map(k => shapeOf(String.fromCodePoint(k)));
  if (!drawn.has(ch)) { const s = shapeOf(ch); drawn.set(ch, !boxes.includes(s) && /[1-9]/.test(s)); }
  return drawn.get(ch);
}
/* Stand in for a missing shape, in brackets: for a sound part, the modern part that replaced it, or else 缺, missing. */
function readable(says, parts) {
  const lost = [...new Set([...says].filter(c => !canDraw(c)))];
  if (!lost.length) return says;
  const left = parts.filter(p => p !== '？' && canDraw(p) && !says.includes(rootOf(p)) && !says.includes(p));
  return [...says].map(c => !lost.includes(c) ? c : lost.length === 1 && left.length === 1 && parts.length > 1 && says.includes(c + '聲') ? `〔${left[0]}〕` : '〔缺〕').join('');
}
/* 说文 gives 愛 as a way of walking and the meaning love to 㤅. Copyists later wrote 愛 for both, as 段玉裁 notes, so both are shown.
   (The shuowen.org text of 㤅 has 先 for 旡, a slip; 段玉裁's edition has the right sound part.) */
const ALSO = { 爱: '㤅：惠也。从心旡聲。', 愛: '㤅：惠也。从心旡聲。' };
function entryParts(ch) {
  const said = quoteOf(ch), p = partsOf(ch).parts;
  if (said) return [ch + (said[0] && canDraw(said[0]) ? `（${said[0]}）` : ''), readable(said[1] + (ALSO[ch] ? '\n' + ALSO[ch] : ''), p)];
  return [ch, (p.length > 1 && !p.includes('？') ? p.join('、') : '') + '（说文未收）'];
}
const entry = ch => entryParts(ch).join('：').replace('：（', '（').replace('\n', '　');
/* Every character typed so far: beside the cloth if there is room, or else listed here. */
let told = null;
function entries(list, t) {
  const all = [...new Set(list.filter(o => isStroke(o)).map(o => list.words[o.word]))], now = list.words[t.word];
  sense('', '', true);
  if (beside()) return;
  $('sense-main').replaceChildren(...all.map(ch => { const e = document.createElement('span'); e.textContent = entry(ch); if (ch === now) e.className = 'now'; return e; }));
  const m = $('sense-main'), e = m.querySelector('.now');
  if (e) m.scrollTop = e.offsetTop + e.offsetHeight - m.clientHeight;
}
function explain(list, t) {
  told = null;
  if (!hasThread(list)) { welcome(); return; }
  const near = t && t.gap !== undefined ? list.slice(0, list.indexOf(t)).reverse().find(o => o.gap === undefined) : null;
  if (near && isStroke(near)) { told = [list, near]; entries(list, near); return; }
  if (!t || t.gap !== undefined) { sense('A pause leaves an opening in the cloth.', 'Your words run along the bottom and up the side, so every letter meets every other.'); return; }
  if (isStroke(t)) { told = [list, t]; entries(list, t); return; }
  const n = list.filter(o => o.gap === undefined && same(o, t)).length, name = nameOf(t);
  if (n > 1) sense(`${name} again. Where it meets itself, its colour comes to the surface.`, 'Watch the squares light up.');
  else if (list.length === 1) sense(`${name} is your first thread.`, 'It runs both ways: upright as a string, and crosswise as cloth.');
  else sense(`${name} is new, so it brings ${isVowel(t) ? 'a warm colour' : 'a cool colour'}.`, isVowel(t) ? 'It shares the surface with other vowels, and hides beneath the consonants.' : 'It shares the surface with other consonants, and hides beneath the vowels.');
}
function readAt(c, i, j) {
  const a = c.warp[i], b = c.weft[j];
  if (!a && !b) return ['Two pauses meet, so there is only a hole.', 'Silence.'];
  if (!a || !b) return ['A pause, with nothing to cross.', 'The threads run loose here.'];
  const x = nameOf(a.t), y = nameOf(b.t), words = c.list.words, up = v => v[0].toUpperCase() + v.slice(1);
  const main = a.t.ch ? `${x} meets ${y}.` : up(`${x} meets ${y}.`);
  if (isStroke(a.t) && isStroke(b.t)) {
    const p = words && words[a.t.word], q = words && words[b.t.word], one = a.t.cid === b.t.cid;
    if (p && q) return [`${a.t.ch || p} × ${b.t.ch || q}`, one || p === q ? entry(p) : `${p} × ${q}`, true];
    return [same(a.t, b.t) ? 'A part meets itself.' : 'Two parts meet.', same(a.t, b.t) ? 'Its colour comes forward.' : one ? 'They belong to one character, so silk and colour share the surface.' : 'They belong to different characters, so the pale strings come forward.'];
  }
  if (same(a.t, b.t)) return [main, 'The same thread both ways, so its colour makes a solid square.'];
  if (isStroke(a.t) !== isStroke(b.t)) return [main, 'Two kinds of writing, so the pale string stays on top.'];
  if (isVowel(a.t) !== isVowel(b.t)) return [main, 'A vowel and a consonant, so the pale string stays on top.'];
  return [main, `${isVowel(a.t) ? 'Both are vowels' : 'Both are consonants'}, so they take turns and make diagonal lines.`];
}
function look(i, j) { looking = { i, j }; sense(...readAt(cloth, i, j)); wake(); }
function summary() {
  looking = null;
  sense('Point at the cloth to look closer. Click a stripe to play it.');
  wake();
}
let sharing = false;                                 // the finished cloth has two sets of buttons
function show() {
  $('ask').hidden = phase !== 'typing' || !!gift;
  $('gift').hidden = phase !== 'typing' || !gift;
  $('during').hidden = phase !== 'weaving';
  if (phase !== 'done') sharing = false;
  $('after').hidden = phase !== 'done' || sharing;
  $('sharing').hidden = !sharing;
  $('add').hidden = fromQuilt;
  $('perform').textContent = playing.length ? 'Stop' : 'Let it play';
  cv.tabIndex = phase === 'done' ? 0 : -1;
}
function open(view) {
  const quilt = view === 'quilt';
  $('weaving').hidden = quilt; $('quilt').hidden = !quilt;
  $('to-loom').setAttribute('aria-pressed', !quilt); $('to-quilt').setAttribute('aria-pressed', quilt);
  say('');
  if (quilt) { if (phase === 'weaving') finish(); quietStripes(); buildQuilt(); } else { stopTravel(); show(); size(); }
}
function empty() {
  quietStripes();
  phase = 'typing'; cloth = null; gift = null; fromQuilt = false; length = 0;
  live = prior = { cloth: PLAIN, img: null, rows: 0, list: [] }; movedAt = seconds(); jolt = .6; newest = -1;
  $('words').value = ''; say(''); welcome(); show(); wake(); $('words').focus();
}
let length = 0;
const read = () => { const v = $('words').value; typed(v, v.length > length); length = v.length; };
$('words').addEventListener('input', e => { if (!e.isComposing) read(); });    // wait for pinyin to become a character
$('words').addEventListener('compositionend', read);
$('ask').addEventListener('submit', e => {
  e.preventDefault();
  if ($('words').value.length !== length) read();
  if (!hasThread(live.list)) { say('Type at least one letter, number or character.'); return; }
  audio(); fromQuilt = false; length = 0;
  $('words').value = ''; $('words').blur();
  weave(live.list, live.rows);
});
$('unwrap').onclick = () => { audio(); const list = gift; gift = null; weave(list); };
$('skip').onclick = finish;
$('perform').onclick = () => { audio(); if (playing.length) endRecital(); else startRecital(); };
const openShare = on => { sharing = on; say(''); show(); $(on ? 'share' : 'to-share').focus(); };
$('to-share').onclick = () => openShare(true);
$('back').onclick = () => openShare(false);
$('sharing').addEventListener('keydown', e => { if (e.key === 'Escape') openShare(false); });
$('new').onclick = empty;
$('share').onclick = async () => {
  const url = location.href.split('#')[0] + '#' + encode(cloth.list);
  try { await navigator.clipboard.writeText(url); say('Link copied. It holds the pattern and your typing rhythm, not your words.'); }
  catch { prompt('Copy this link:', url); }
};
$('save').onclick = () => {
  const o = document.createElement('canvas'), c = o.getContext('2d');
  o.width = o.height = 1500; c.fillStyle = '#15191d'; c.fillRect(0, 0, 1500, 1500);
  c.drawImage(render(cloth, 1380), 60, 60);
  o.toBlob(b => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = 'woven.png'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });
};
$('add').onclick = () => {
  const code = encode(cloth.list);
  mine.add(code);
  if (!REPO) { say('Saved to your quilt on this device. Adding to the shared quilt works once this page is on GitHub.'); return; }
  const q = new URLSearchParams({ title: 'A square for the quilt', body: code });
  window.open(`https://github.com/${REPO}/issues/new?${q}`, '_blank', 'noopener');
  say('Post the issue on GitHub to send your square. Your GitHub name will show there.');
};
$('to-loom').onclick = () => { if (!$('weaving').hidden) return; if (fromQuilt) { open('loom'); empty(); } else open('loom'); };
$('to-quilt').onclick = () => { audio(); open('quilt'); };
$('travel').onclick = travel;
addEventListener('resize', fitQuilt);
new ResizeObserver(() => { if (cv.clientWidth) size(); }).observe(cv);
function arrive() {
  const list = decode(location.hash.slice(1));
  if (!list) return;
  quietStripes();
  phase = 'typing'; fromQuilt = false; gift = list;
  live = prior = { cloth: makeCloth(list), img: null, rows: 0, list: [] };
  sense(''); open('loom');
}
addEventListener('hashchange', arrive);
$('to-how').onclick = () => { $('how').showModal(); $('how').scrollTop = 0; };
$('how-close').onclick = () => $('how').close();
[['e', 'e'], ['e', 'a'], ['h', 'e']].forEach(([up, over], k) => {              // three little samples for the guide
  const [a, b] = [up, over].map(ch => ({ kind: KIND[ch], sub: 0, mark: 0, ch })), c = { N: 24, warp: Array(24).fill({ t: a, k: 0 }), weft: Array(24).fill({ t: b, k: 0 }) };
  c.warpInk = c.warp.map(l => inkOf(l.t).map((v, k) => SILK[k] * .8 + v * .2)); c.weftInk = c.weft.map(l => inkOf(l.t)); c.over = new Uint8Array(576);
  for (let q = 0; q < 576; q++) c.over[q] = same(a, b) ? ((q % 24 * 2 + (q / 24 | 0)) % 5 ? 1 : 0) : isVowel(a) === isVowel(b) ? ((q % 24 + (q / 24 | 0)) % 4 < 2 ? 1 : 0) : ((q % 24 * 2 + (q / 24 | 0)) % 5 ? 0 : 1);
  $('samples').children[k].prepend(render(c, 264));
});
{                                                    // and three for Chinese: colours, areas, textures
  const strips = pics => { const o = document.createElement('canvas'), x = o.getContext('2d'); o.width = o.height = 264; pics.forEach((p, k) => x.drawImage(p, k * 88, 0, 88, 264, k * 90, 0, 84, 264)); return o; };
  const woven = w => render(makeCloth(cut(spin(w))), 264);
  const texture = mark => {
    const t = { ...spin('山')[0], mark }, c = { N: 24, warp: Array(24).fill({ t, k: 0 }), weft: Array(24).fill({ t, k: 0 }), over: new Uint8Array(576) };
    c.warpInk = c.warp.map(() => SILK); c.weftInk = c.weft.map(() => RAD_DYES[3]);
    for (let n = 0; n < 576; n++) c.over[n] = LOOKS[mark](n % 24, n / 24 | 0, 2) ? 1 : 0;
    return render(c, 264);
  };
  [strips(['水', '木', '火'].map(woven)), woven('好'), strips([1, 2, 5].map(texture))].forEach((p, k) => $('samples-zh').children[k].prepend(p));
}
welcome(); show(); size(); arrive();
if (!gift && matchMedia('(hover: hover)').matches) $('words').focus();
