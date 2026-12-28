/**
 * The seven invented projects of both demos, drawn: for each a ground of lines (1440 × 900), the app's main window
 * (580 × 410, light) and a second one (300 × 270, dark), in the demo's palette. Both demos make their pictures of these
 * (packages/morph/demo/pictures.ts, packages/slider/demo/pictures.ts); the two packages still import nothing from each
 * other, this folder belongs to neither.
 */
import { ACCENT, BAR, INK, ON, box, chance, circle, curve, each, line, move, pane, path, poly, rect, text, win } from './draw';

export const W = 580, H = 410; // the main window
const C = H - BAR; // the main window, its content's height
export const w2 = 300, h2 = 270; // the second one
export interface Picture { ground: string; main: string; second: string; names: [string, string] }
const stroke = (o: number, sw = 1) => ({ stroke: 'currentColor', sw, o });
const wave = (y: number, amp: number, len: number, phase: number, step = 60): [number, number][] =>
  Array.from({ length: Math.ceil(1560 / step) + 1 }, (_, i) => [i * step - 60, y + amp * Math.sin((i * step) / len + phase)]);

/* ---- Atlas: a map with one route on it, and how steep it is ---- */
const atlas = (): Picture => {
  const hill = (cx: number, cy: number, rings: number, step: number, salt: number) => each(rings, k => path(curve(Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2, r = (k + 1) * step * (1 + 0.24 * Math.sin(a * 2 + salt) + 0.12 * Math.sin(a * 3 + salt * 2 + k * 0.12));
    return [cx + r * 1.25 * Math.cos(a), cy + r * Math.sin(a)] as [number, number];
  }), true), stroke(0.3)));
  const xs = [-60, -10, 52, 96, 150, 214, 258, 322, 380, 430, 500], ys = [-80, -26, 30, 84, 150, 196, 262, 318, 370, 430, 480];
  const route: [number, number][] = [[52, 370], [52, 262], [150, 262], [150, 150], [258, 150], [258, 84], [380, 84], [380, 196], [430, 196]];
  const map = `${rect(0, 0, 410, C, { f: '#f4f4f1' })}<g transform="rotate(-13 205 190)">
    ${each(xs.length - 1, i => each(ys.length - 1, j => (chance(i * 11 + j, 3) > 0.16 ? '' : rect(xs[i], ys[j], xs[i + 1] - xs[i], ys[j + 1] - ys[j], { f: ACCENT, o: 0.35 }))))}
    ${path(curve([[-80, 330], [40, 316], [110, 226], [210, 226], [300, 260], [390, 300], [520, 262]]), { stroke: ACCENT, sw: 30, o: 0.45 })}
    ${xs.map((x, i) => path(`M${x} -100V500`, { stroke: '#fff', sw: i % 3 === 1 ? 11 : 6 })).join('')}${ys.map((y, i) => path(`M-100 ${y}H540`, { stroke: '#fff', sw: i % 3 === 1 ? 11 : 6 })).join('')}
    ${path('M-100 60L230 -100M120 500L520 250', { stroke: '#fff', sw: 9 })}
    ${path(poly(route), { stroke: INK, sw: 7 })}${path(poly(route), { stroke: ACCENT, sw: 3 })}
    ${route.filter((_, i) => i % 2 === 0).map(([x, y]) => rect(x - 6, y - 6, 12, 12, { f: '#fff', stroke: INK, sw: 2 })).join('')}
  </g>${rect(286, 338, 112, 30, { f: '#fff' })}${box(286, 338, 111, 29, 0.3)}${path('M298 356v4h60v-4', stroke(0.8))}${text(364, 361, '1 km', { s: 10, m: true })}`;
  const list = [['River loop', '12.4 km', 'flat'], ['Old tram line', '8.1 km', 'flat'], ['Mill hill', '15.0 km', 'steep'], ['Allotments', '5.6 km', 'gravel'], ['Harbour wall', '9.3 km', 'windy'], ['North woods', '18.7 km', 'hilly']];
  const main = win(W, H, 'atlas · routes', `${pane(170, 0, 410, C, map)}${line(170, 0, 170, C, 0.25)}
    ${box(14, 14, 141, 24)}${text(23, 30, 'Where to?', { s: 11, o: 0.55 })}
    ${list.map(([a, b, c], i) => `${i ? '' : rect(0, 52, 170, 50, { f: ACCENT })}<g${i ? '' : ` color="${ON}"`}>${text(14, 74 + i * 50, a, { s: 13, w: 500 })}${text(14, 90 + i * 50, `${b} · ${c}`, { s: 9.5, m: true, o: 0.7 })}</g>${line(0, 102 + i * 50, 170, 102 + i * 50)}`).join('')}`);
  const up: [number, number][] = [[0, 58], [28, 52], [56, 60], [84, 34], [112, 26], [140, 44], [168, 14], [196, 8], [224, 36], [252, 50], [268, 46]];
  const second = win(w2, h2, 'river loop', `${text(16, 46, '12.4 km', { s: 32, w: 500 })}${text(16, 66, '48 min · 74 m up', { s: 10.5, m: true, o: 0.7 })}
    ${move(16, 92, `${each(4, i => line(0, i * 24, 268, i * 24, 0.2))}${path(`${curve(up)}L268 72L0 72Z`, { f: ACCENT, o: 0.35 })}${path(curve(up), { stroke: ACCENT, sw: 2 })}${line(168, -6, 168, 72, 0.7, '2 3')}${rect(164.5, 10.5, 8, 8, { f: '#fff' })}`)}
    ${[['0.0', 'Start at the lock'], ['4.2', 'Left, over the footbridge'], ['7.9', 'Top of the climb']].map(([k, s], i) => `${line(16, 180 + i * 20, 284, 180 + i * 20)}${text(16, 194 + i * 20, k, { s: 9.5, m: true, o: 0.7 })}${text(52, 194 + i * 20, s, { s: 11.5 })}`).join('')}`, true);
  return { ground: hill(1010, 330, 17, 46, 0.6) + hill(150, 760, 7, 40, 2.4), main, second, names: ['A map of a city with one bike route drawn on it, beside a list of routes', 'The route’s length, its climb as a profile, and the first turns'] };
};

/* ---- Ledger: the book, and the year as bars ---- */
const ledger = (): Picture => {
  const rows = [['03.04', 'Till, Thursday', '412.60', '', '6 218.40'], ['03.04', 'Flour and sugar', '', '184.20', '6 034.20'], ['04.04', 'Till, Friday', '538.10', '', '6 572.30'], ['05.04', 'Rent, April', '', '960.00', '5 612.30'], ['05.04', 'Till, Saturday', '731.45', '', '6 343.75'], ['07.04', 'Electricity', '', '143.80', '6 199.95'], ['07.04', 'Paper bags', '', '38.50', '6 161.45'], ['08.04', 'Till, Tuesday', '366.90', '', '6 528.35']];
  const main = win(W, H, 'ledger · april', `
    ${text(20, 44, 'April', { s: 26, w: 500 })}${text(560, 32, 'in the till and the bank', { s: 9.5, m: true, a: 'end', o: 0.65 })}${text(560, 52, '6 528.35', { s: 18, w: 500, a: 'end' })}
    ${rect(0, 66, W, 24, { f: ACCENT })}<g color="${ON}">${text(20, 82, 'day', { s: 9.5, m: true })}${text(74, 82, 'what', { s: 9.5, m: true })}${text(376, 82, 'in', { s: 9.5, m: true, a: 'end' })}${text(462, 82, 'out', { s: 9.5, m: true, a: 'end' })}${text(560, 82, 'left', { s: 9.5, m: true, a: 'end' })}</g>
    ${rows.map(([d, s, i, o, b], k) => { const y = 90 + k * 29; return `${k === 3 ? rect(0, y, W, 29, { f: ACCENT, o: 0.28 }) : ''}${text(20, y + 19, d, { s: 10, m: true, o: 0.65 })}${text(74, y + 19, s, { s: 13 })}${text(376, y + 19, i, { s: 11, m: true, a: 'end' })}${text(462, y + 19, o, { s: 11, m: true, a: 'end' })}${text(560, y + 19, b, { s: 11, m: true, a: 'end', o: 0.65 })}${line(0, y + 29, W, y + 29, 0.14)}`; }).join('')}
    ${line(300, 90, 300, 322, 0.14)}${line(388, 90, 388, 322, 0.14)}${line(474, 90, 474, 322, 0.14)}
    ${rect(20, 338, 112, 28)}${text(76, 356, 'Add an entry', { s: 12, w: 500, a: 'middle', f: '#fff' })}${box(142, 338, 128, 27, 0.5)}${text(206, 356, 'Photo of a receipt', { s: 12, a: 'middle' })}${text(560, 356, 'saved 18:42', { s: 9.5, m: true, a: 'end', o: 0.6 })}`);
  const ins = [58, 52, 66, 74, 80, 92, 97, 88, 76, 82, 98, 118], outs = [49, 47, 55, 78, 60, 63, 70, 66, 61, 58, 72, 81];
  const second = win(w2, h2, 'the year', `${text(16, 42, '+ 8 140', { s: 28, w: 500 })}${text(284, 40, 'in and out, by month', { s: 9.5, m: true, a: 'end', o: 0.7 })}
    ${each(5, i => line(16, 70 + i * 32, 284, 70 + i * 32, i === 4 ? 0.6 : 0.18))}
    ${ins.map((v, i) => `${rect(18 + i * 22.4, 198 - v, 9, v, { f: ACCENT })}${rect(28 + i * 22.4, 198 - outs[i], 6, outs[i], { o: 0.55 })}${text(26 + i * 22.4, 213, 'JFMAMJJASOND'[i], { s: 9, m: true, a: 'middle', o: 0.7 })}`).join('')}
    ${rect(16, 224, 8, 8, { f: ACCENT })}${text(30, 232, 'in', { s: 9.5, m: true })}${rect(60, 224, 8, 8, { o: 0.55 })}${text(74, 232, 'out', { s: 9.5, m: true })}`, true);
  const ground = each(24, i => path(`M0 ${20.5 + i * 38}H1440`, stroke(0.22))) + path('M150.5 0V900M154.5 0V900M980.5 0V900M1180.5 0V900M1380.5 0V900', stroke(0.3));
  return { ground, main, second, names: ['A cash book for April: day, what, in, out and what is left', 'Twelve months as bars, money in beside money out'] };
};

/* ---- Harbor: the day's sailings on a board, and one ferry's deck ---- */
const harbor = (): Picture => {
  const X = 92, hour = 60, boats: [string, string, [number, number, string, number][]][] = [
    ['Tern', '28 cars', [[0.2, 1.6, 'Outer isle', 0.9], [2.4, 1.6, 'Mainland', 0.55], [4.7, 1.6, 'Outer isle', 0.68]]],
    ['Gannet', '28 cars', [[1.1, 1.6, 'Mainland', 1], [3.4, 1.6, 'Outer isle', 0.7], [5.8, 1.6, 'Mainland', 0.2]]],
    ['Plover', '18 cars', [[0.5, 0.9, 'Skerry', 0.4], [1.9, 0.9, 'Skerry', 0.8], [3.3, 0.9, 'Skerry', 0.6], [5.1, 0.9, 'Skerry', 0.1]]],
    ['Dunlin', 'on foot', [[0.9, 1.2, 'Lighthouse', 0.5], [4.1, 1.2, 'Lighthouse', 0.25]]],
  ];
  const main = win(W, H, 'harbor · saturday', `
    ${text(20, 42, 'Saturday', { s: 24, w: 500 })}${text(132, 42, '12 sailings · 147 cars booked', { s: 10, m: true, o: 0.65 })}${box(468, 22, 91, 26, 0.5)}${text(514, 39, 'New booking', { s: 12, w: 500, a: 'middle' })}
    ${each(8, i => `${text(X + i * hour, 78, `${String(7 + i).padStart(2, '0')}:00`, { s: 9.5, m: true, o: 0.65 })}${line(X + i * hour, 86, X + i * hour, C, 0.14)}`)}
    ${boats.map(([name, size, trips], k) => { const y = 86 + k * 70; return `${line(0, y, W, y, 0.25)}${text(20, y + 31, name, { s: 14, w: 500 })}${text(20, y + 47, size, { s: 9.5, m: true, o: 0.65 })}
      ${trips.map(([at, long, to, full]) => { const x = X + at * hour, w = long * hour; return `${rect(x, y + 14, w, 42, { f: '#fff' })}${rect(x, y + 14, w, 42, { f: ACCENT, o: 0.16 })}${rect(x, y + 48, w * full, 8, { f: ACCENT })}${box(x, y + 14, w - 1, 41, 0.6)}${text(x + 7, y + 34, to, { s: 11, w: 500 })}`; }).join('')}`; }).join('')}
    ${line(0, 366, W, 366, 0.25)}${path(`M${X + 200} 84V${C}`, { stroke: INK, sw: 2 })}${rect(X + 180, 64, 42, 18)}${text(X + 201, 77, '10:20', { s: 10, m: true, a: 'middle', f: '#fff' })}`);
  const taken = (i: number) => chance(i, 9) < 0.62;
  const second = win(w2, h2, 'tern · 11:42', `${text(16, 40, `${Array.from({ length: 28 }, (_, i) => taken(i)).filter(Boolean).length} of 28`, { s: 26, w: 500 })}${text(284, 38, 'car deck', { s: 9.5, m: true, a: 'end', o: 0.7 })}
    ${path('M18 74H226C256 76 276 100 286 125C276 150 256 174 226 176H18Z', { stroke: 'currentColor', sw: 1.5 })}
    ${each(28, i => { const x = 28 + (i % 7) * 28, y = 82 + Math.floor(i / 7) * 22; return taken(i) ? rect(x, y, 23, 17, { f: ACCENT }) + rect(x + 13, y + 3, 4, 11, { f: '#fff', o: 0.7 }) : box(x, y, 22, 16, 0.45); })}
    ${path('M234 96h16v58h-16z', stroke(0.6))}
    ${text(16, 204, 'Next free place', { s: 12 })}${text(284, 204, 'row 3, left', { s: 10, m: true, a: 'end' })}${line(16, 212, 284, 212, 0.25)}${text(16, 230, 'Sails to the outer isle', { s: 12 })}${text(284, 230, '95 min', { s: 10, m: true, a: 'end' })}`, true);
  return { ground: each(24, i => path(curve(wave(30 + i * 38, 7 + 9 * Math.abs(Math.sin(i * 0.5)), 88 + (i % 5) * 7, i * 0.9, 45)), stroke(0.34))), main, second, names: ['A board of the day’s sailings: four boats, their trips by the hour and how full each is', 'A ferry’s car deck from above, booked places filled'] };
};

/* ---- Field notes: a page with a sketch, and the month it belongs to ---- */
const fieldNotes = (): Picture => {
  const leaf = (x: number, y: number, r: number, k: number) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})">${path('M0 0C12 -20 12 -44 0 -66C-12 -44 -12 -20 0 0Z', { f: ACCENT, stroke: INK, sw: 1.2 / k })}${path('M0 0V-58M0 -14L7 -22M0 -14L-7 -22M0 -28L8 -36M0 -28L-8 -36M0 -42L5 -48M0 -42L-5 -48', { stroke: INK, sw: 0.9 / k })}</g>`;
  const list = [['Hazel, by the weir', 'today 08:15'], ['Two herons', 'yesterday'], ['Moss on the north wall', '12 May'], ['Rain, all day', '11 May'], ['First swifts', '9 May'], ['The fallen oak', '6 May']];
  const main = win(W, H, 'field notes', `
    ${list.map(([a, b], i) => `${i ? '' : rect(0, 0, 178, 58, { f: ACCENT })}<g${i ? '' : ` color="${ON}"`}>${text(16, 26 + i * 58, a, { s: 12.5, w: 500 })}${text(16, 43 + i * 58, b, { s: 9.5, m: true, o: 0.7 })}</g>${line(0, 58 + i * 58, 178, 58 + i * 58)}`).join('')}${line(178, 0, 178, C, 0.25)}
    ${each(14, i => line(178, 80 + i * 22, W, 80 + i * 22, 0.1))}
    ${text(202, 44, 'Hazel, by the weir', { s: 23, w: 500 })}${text(202, 62, '14 may · 08:15 · 11 °C · light wind', { s: 9.5, m: true, o: 0.65 })}
    ${['Leaves out on the south side,', 'still folded on the north.', 'Four catkins left, all of them', 'low down. The bark is dry', 'above the old flood mark.'].map((s, i) => text(202, 97 + i * 22, s, { s: 13.5 })).join('')}
    ${path(curve([[470, 372], [474, 310], [464, 240], [478, 168], [472, 96]]), { stroke: INK, sw: 2.2 })}
    ${leaf(473, 318, 62, 1.05)}${leaf(468, 274, -58, 1.15)}${leaf(466, 232, 52, 1.1)}${leaf(474, 188, -54, 0.95)}${leaf(477, 156, 44, 0.8)}${leaf(472, 100, 4, 0.85)}
    ${text(202, 232, 'leaf 6 cm', { s: 10, m: true, o: 0.75 })}${path('M262 228H398', { stroke: INK, sw: 1, o: 0.5, dash: '2 3' })}
    ${rect(202, 256, 74, 54, { f: ACCENT, o: 0.3 })}${path('M202 300L224 278L240 292L254 272L276 298V310H202Z', { f: ACCENT })}${box(202, 256, 73, 53, 0.5)}${text(202, 326, 'the weir', { s: 9.5, m: true, o: 0.7 })}
    ${box(202, 342, 52, 20, 0.5)}${text(228, 356, 'tree', { s: 9.5, m: true, a: 'middle' })}${box(262, 342, 52, 20, 0.5)}${text(288, 356, 'river', { s: 9.5, m: true, a: 'middle' })}`);
  const marks = (day: number) => (day > 14 ? 0 : Math.floor(chance(day, 4) * 4));
  const notes = Array.from({ length: 14 }, (_, i) => marks(i + 1)).reduce((a, b) => a + b);
  const second = win(w2, h2, 'may', `${text(16, 40, 'May', { s: 26, w: 500 })}${text(284, 38, `${notes} notes`, { s: 9.5, m: true, a: 'end', o: 0.7 })}
    ${each(7, i => text(35 + i * 38.3, 64, 'MTWTFSS'[i], { s: 9, m: true, a: 'middle', o: 0.6 }))}
    ${each(35, i => { const d = i - 3, k = marks(d), x = 16 + (i % 7) * 38.3, y = 72 + Math.floor(i / 7) * 32; if (d < 1 || d > 31) return box(x, y, 36, 29, 0.12); return `${d === 14 ? rect(x, y, 37, 30, { f: ACCENT }) : box(x, y, 36, 29, 0.3)}<g${d === 14 ? ` color="${ON}"` : ''}>${text(x + 5, y + 12, String(d), { s: 9, m: true, o: d > 14 ? 0.45 : 0.9 })}${each(k, j => rect(x + 5 + j * 8, y + 20, 5, 5, { f: d === 14 ? ON : ACCENT }))}</g>`; })}`, true);
  const ground = path(each(36, i => each(23, j => `M${17 + i * 40} ${20 + j * 40}h7m-3.5 -3.5v7`)), stroke(0.3));
  return { ground, main, second, names: ['A notebook page about a hazel, with a drawing of its leaves, beside the list of notes', 'The month as a calendar, a mark for every note'] };
};

/* ---- Signal: ninety days of each service, and one bad morning ---- */
const signal = (): Picture => {
  const services: [string, string, number[]][] = [['Website', '100 %', []], ['Sign-in', '99.98 %', [31]], ['Payments', '99.71 %', [12, 47, 48]], ['Mail', '99.94 %', [22]], ['Search', '99.99 %', [53]]];
  const main = win(W, H, 'signal · status', `
    ${rect(20, 20, 540, 54, { f: ACCENT })}<g color="${ON}">${rect(36, 41, 12, 12)}${text(60, 53, 'Everything is running', { s: 19, w: 500 })}${text(544, 51, 'checked 20 s ago', { s: 10, m: true, a: 'end', o: 0.85 })}</g>
    ${services.map(([name, up, bad], k) => { const y = 90 + k * 56; return `${text(20, y + 14, name, { s: 13.5, w: 500 })}${text(560, y + 14, up, { s: 10, m: true, a: 'end', o: 0.7 })}${each(60, i => rect(20 + i * 9.03, y + 22, 6, 22, bad.includes(i) ? { f: INK } : { f: ACCENT, o: 0.55 + 0.45 * chance(i, k) }))}`; }).join('')}
    ${text(20, 373, '60 days ago', { s: 9.5, m: true, o: 0.6 })}${text(560, 373, 'today', { s: 9.5, m: true, a: 'end', o: 0.6 })}`);
  const ms = Array.from({ length: 45 }, (_, i): [number, number] => [i * 6.09, 104 - 16 - 10 * chance(i, 6) - (i > 24 && i < 33 ? [26, 58, 74, 66, 70, 48, 30, 12][i - 25] : 0)]);
  const second = win(w2, h2, 'payments', `${text(16, 42, '184 ms', { s: 28, w: 500 })}${text(284, 40, 'time to answer', { s: 9.5, m: true, a: 'end', o: 0.7 })}
    ${move(16, 62, `${rect(150, 0, 50, 104, { f: ACCENT, o: 0.4 })}${each(5, i => line(0, i * 26, 268, i * 26, i === 4 ? 0.6 : 0.18))}${path(`${poly(ms)}`, { stroke: 'currentColor', sw: 1.8 })}${['06:00', '09:00', '12:00'].map((s, i) => text(i * 134, 120, s, { s: 9, m: true, o: 0.7, a: i === 1 ? 'middle' : i ? 'end' : undefined })).join('')}`)}
    ${[['09:14', 'Payments answer slowly'], ['09:22', 'Found: a full disk'], ['09:51', 'Fixed. Watching it']].map(([k, s], i) => `${line(16, 190 + i * 17, 284, 190 + i * 17)}${text(16, 202 + i * 17, k, { s: 9.5, m: true, o: 0.7 })}${text(64, 202 + i * 17, s, { s: 11 })}`).join('')}`, true);
  const beat = (y: number, at: number) => `M0 ${y}H${at}l14 -10l12 10h16l10 14l16 -74l18 92l12 -32h20l16 -12l16 12H1440`;
  return { ground: each(12, i => path(beat(66.5 + i * 76, 80 + ((i * 397) % 1150)), stroke(0.42))), main, second, names: ['A status page: five services, each with sixty days as bars, a few of them bad', 'A morning’s response times with one slow hour, and the messages sent about it'] };
};

/* ---- Orchard: the trees from above, and what is ripe when ---- */
const orchard = (): Picture => {
  /** A tree: the stronger its colour, the riper. In today's two rows most are ready. */
  const tree = (x: number, y: number, today: boolean, i: number) => circle(x, y, 11 + 3 * chance(i, 5), { f: ACCENT, o: today ? (chance(i, 7) < 0.75 ? 1 : 0.5) : 0.25 + 0.35 * chance(i, 2) })
    + (today && chance(i, 7) < 0.75 ? circle(x, y, 11 + 3 * chance(i, 5), { f: 'none', stroke: INK, sw: 1 }) : '') + circle(x, y, 1.6, { o: 0.7 });
  const main = win(W, H, 'orchard · rows', `
    ${pane(0, 0, 400, C, `${rect(0, 0, 400, C, { f: '#f4f4f1' })}${each(9, r => `${rect(34, 27 + r * 38, 350, 24, { f: '#fff' })}${text(14, 43 + r * 38, String.fromCharCode(65 + r), { s: 10, m: true, o: 0.7 })}${each(12, c => (chance(r * 12 + c, 8) < 0.05 ? path(`M${46 + c * 29} ${35 + r * 38}l8 8m0 -8l-8 8`, { stroke: INK, sw: 1.2, o: 0.5 }) : tree(50 + c * 29, 39 + r * 38, r === 3 || r === 4, r * 12 + c)))}`)}
      ${path('M34 135.5H384V213.5H34Z', { stroke: INK, sw: 2 })}${rect(34, 118, 88, 18)}${text(78, 131, 'pick today', { s: 9.5, m: true, a: 'middle', f: '#fff' })}`)}
    ${line(400, 0, 400, C, 0.25)}${text(418, 44, 'Rows D, E', { s: 22, w: 500 })}${text(418, 62, '24 trees · 2 varieties', { s: 9.5, m: true, o: 0.65 })}
    ${[['Pickers', '4'], ['Crates', '62'], ['Ladders', '3'], ['Cold store', 'bay 2'], ['Rain', 'from 15:00']].map(([a, b], i) => `${line(418, 80 + i * 32, 562, 80 + i * 32)}${text(418, 101 + i * 32, a, { s: 12.5 })}${text(562, 101 + i * 32, b, { s: 10.5, m: true, a: 'end' })}`).join('')}${line(418, 240, 562, 240)}
    ${text(418, 268, 'Ripe', { s: 12.5 })}${text(562, 268, '71 %', { s: 10.5, m: true, a: 'end' })}${rect(418, 278, 144, 12, { f: ACCENT, o: 0.35 })}${rect(418, 278, 102, 12, { f: ACCENT })}${box(418, 278, 143, 11, 0.6)}
    ${rect(418, 330, 144, 32)}${text(490, 350, 'Start picking', { s: 13, w: 500, a: 'middle', f: '#fff' })}`);
  const kinds: [string, number, number][] = [['Early red', 0, 2.2], ['Russet', 1.4, 3], ['Pippin', 2.8, 3.2], ['Pear, green', 1.9, 1.8], ['Quince', 5, 2.4], ['Late keeper', 5.6, 2.4]];
  const second = win(w2, h2, 'harvest', `${text(16, 40, '14 weeks', { s: 26, w: 500 })}${text(284, 38, 'what is ripe when', { s: 9.5, m: true, a: 'end', o: 0.7 })}
    ${['aug', 'sep', 'oct', 'nov'].map((m, i) => `${text(100 + i * 46, 64, m, { s: 9, m: true, o: 0.7 })}${line(96 + i * 46, 54, 96 + i * 46, 232, 0.2)}`).join('')}
    ${kinds.map(([name, at, long], i) => { const y = 74 + i * 26; return `${line(16, y, 284, y, 0.18)}${text(16, y + 17, name, { s: 11.5 })}${rect(96 + at * 23, y + 6, long * 23, 14, { f: ACCENT })}`; }).join('')}
    ${path('M166.5 54V232', { stroke: '#fff', sw: 1.5 })}`, true);
  return { ground: each(20, i => each(13, j => circle(36 + i * 72 + (j % 2) * 36, 36 + j * 72, 14 + 12 * chance(i + j * 20, 1), { f: 'none', stroke: 'currentColor', sw: 1, o: 0.3 }) + circle(36 + i * 72 + (j % 2) * 36, 36 + j * 72, 2, { o: 0.3 }))), main, second, names: ['An orchard from above, nine rows of trees, with today’s rows marked and what they need', 'Six varieties and the weeks each is ripe'] };
};

/* ---- Kiln: the shelf, and the firing ---- */
const kiln = (): Picture => {
  const pots: [string, string, string, string][] = [
    ['Bowl', '34', 'M22 44H98C98 72 82 92 70 94V99H50V94C38 92 22 72 22 44Z', 'M22 44H98C97.8 52 96 60 93 66C70 58 50 72 27 66C24 60 22.2 52 22 44Z'],
    ['Jug', '58', 'M42 22H76L73 40C88 50 90 84 74 99H44C28 84 30 50 45 40Z', 'M33 62C50 70 70 54 85 62C86 78 82 91 74 99H44C36 91 32 78 33 62Z'],
    ['Cup', '19', 'M36 42H80V84C80 94 74 99 66 99H50C42 99 36 94 36 84Z', 'M36 42H80V62C66 70 50 56 36 62Z'],
    ['Bottle', '46', 'M53 12H67V38C84 48 86 70 82 99H38C34 70 36 48 53 38Z', 'M53 12H67V38C76 43 81 51 83 61C68 54 52 70 37 61C39 51 44 43 53 38Z'],
    ['Plate', '28', 'M10 76H110C106 88 88 94 76 95V99H44V95C32 94 14 88 10 76Z', 'M10 76H110C109 79 107 82 104 84H16C13 82 11 79 10 76Z'],
    ['Vase', '72', 'M46 16H74C70 30 88 44 86 66C84 86 72 92 72 99H48C48 92 36 86 34 66C32 44 50 30 46 16Z', 'M34 66C52 74 68 58 86 66C84 86 72 92 72 99H48C48 92 36 86 34 66Z'],
  ];
  const main = win(W, H, 'kiln · shop', `
    ${text(20, 36, 'From the last firing', { s: 21, w: 500 })}${text(560, 34, 'bag · 2', { s: 10, m: true, a: 'end' })}${line(0, 52, W, 52, 0.25)}
    ${pots.map(([name, price, shape, glaze], i) => { const x = (i % 3) * 193.3, y = 52 + Math.floor(i / 3) * 165; return `${i % 3 ? line(x, y, x, y + 165, 0.2) : ''}${line(0, y + 165, W, y + 165, 0.2)}${i === 1 ? rect(x + 1, y + 1, 192.3, 164, { f: ACCENT, o: 0.22 }) : ''}
      ${move(x + 36, y + 12, `${line(-14, 99, 134, 99, 0.35)}${path(shape, { f: '#fff' })}${path(glaze, { f: i % 2 ? ACCENT : INK })}${i === 1 ? path('M43 46C22 44 18 76 34 80', { stroke: INK, sw: 5 }) : i === 2 ? path('M80 52C98 50 98 80 80 78', { stroke: INK, sw: 5 }) : ''}${path(shape, { stroke: INK, sw: 1.5 })}`)}
      ${text(x + 20, y + 149, name, { s: 13, w: 500 })}${text(x + 174, y + 149, price, { s: 11, m: true, a: 'end' })}`; }).join('')}`);
  const heat: [number, number][] = [[0, 126], [40, 108], [70, 92], [92, 90], [132, 40], [160, 12], [182, 10], [206, 50], [236, 92], [268, 116]];
  const second = win(w2, h2, 'firing 41', `${text(16, 42, '1 240 °C', { s: 28, w: 500 })}${text(284, 40, 'hour 11 of 16', { s: 9.5, m: true, a: 'end', o: 0.7 })}
    ${move(16, 64, `${each(6, i => line(0, i * 26, 268, i * 26, i === 5 ? 0.6 : 0.18))}${path(`${curve(heat.slice(0, 7))}V130H0Z`, { f: ACCENT, o: 0.45 })}${path(curve(heat), { stroke: 'currentColor', sw: 1, dash: '3 4', o: 0.8 })}${path(curve(heat.slice(0, 7)), { stroke: ACCENT, sw: 2.5 })}${rect(177.5, 5.5, 9, 9, { f: '#fff' })}${['0 h', '8 h', '16 h'].map((s, i) => text(i * 134, 146, s, { s: 9, m: true, o: 0.7, a: i === 1 ? 'middle' : i ? 'end' : undefined })).join('')}`)}
    ${text(16, 230, 'Open the door', { s: 12 })}${text(284, 230, 'tomorrow, 10:00', { s: 10, m: true, a: 'end' })}`, true);
  return { ground: each(20, i => `<ellipse cx="1010" cy="430" rx="${46 + i * 58}" ry="${30 + i * 41}" fill="none" stroke="currentColor" stroke-width="${i % 4 === 3 ? 2 : 1}" opacity=".34"/>`), main, second, names: ['A small shop’s shelf: a bowl, a jug, a cup, a bottle, a plate and a vase with their prices', 'The temperature of a firing over sixteen hours, at its peak now'] };
};

const PICTURES: Record<string, () => Picture> = { atlas, ledger, harbor, 'field-notes': fieldNotes, signal, orchard, kiln };

/** One project's drawings, by its slug. */
export const drawing = (slug: string): Picture => PICTURES[slug]();
