/**
 * The demo's content: seven invented projects. No such app, company, place or person; they are here so the screens have
 * something to show (projects.html, card.html). The morph's demo uses the same seven. Their pictures are drawn in pictures.ts,
 * by slug.
 */
import type { Drawing } from './flow';

export interface Project {
  slug: string;
  /** The name, and the giant word on a full-screen picture. */
  word: string;
  title: string;
  kind: string;
  year: string;
  summary: string;
  /** A colour of the demo's palette (screens.css: c-teal, c-yellow …). */
  colour: string;
  facts: [string, string][];
  /** Captions of its three slides on projects.html: the main window, the second one, how it works. */
  captions: [string, string, string];
  flow: Drawing;
}

type Box = [label: string, sub: string];
/** Four steps in a row and one below that leads back to the second. */
const loop = (a: Box, b: Box, c: Box, d: Box, e: Box): Drawing => ({
  nodes: { a: [0, 8, 21, 12, ...a], b: [26.3, 8, 21, 12, ...b], c: [52.6, 8, 21, 12, ...c], d: [79, 8, 21, 12, ...d], e: [52.6, 28, 21, 12, ...e] },
  edges: [{ from: 'a', to: 'b', side: 'rl' }, { from: 'b', to: 'c', side: 'rl' }, { from: 'c', to: 'd', side: 'rl' }, { from: 'd', to: 'e', side: 'br', via: [[89.5, 34]] }, { from: 'e', to: 'b', side: 'lb', via: [[36.8, 34]], dashed: 1 }],
});
/** Two steps, then two ways side by side, then one end. */
const fork = (a: Box, b: Box, c: Box, d: Box, e: Box): Drawing => ({
  nodes: { a: [0, 17, 21, 12, ...a], b: [26.3, 17, 21, 12, ...b], c: [52.6, 5, 21, 12, ...c], d: [52.6, 29, 21, 12, ...d], e: [79, 17, 21, 12, ...e] },
  edges: [{ from: 'a', to: 'b', side: 'rl' }, { from: 'b', to: 'c', side: 'rl', via: [[50, 23], [50, 11]] }, { from: 'b', to: 'd', side: 'rl', via: [[50, 23], [50, 35]] }, { from: 'c', to: 'e', side: 'rt', via: [[89.5, 11]] }, { from: 'd', to: 'e', side: 'rb', via: [[89.5, 35]] }],
});

export const PROJECTS: Project[] = [
  {
    slug: 'atlas', word: 'Atlas', title: 'The bike routes of a city, on one map', kind: 'Map app', year: '2024', colour: 'teal',
    summary: 'A map that knows only bike routes. Pick one from the list and it shows the way, the climb and the turns.',
    facts: [['for', 'people new to a city'], ['shows', '46 routes, 310 km'], ['works', 'without a connection']],
    captions: ['The map · one route, everything else quiet', 'The climb · every profile at the same scale', 'From a ride to a route'],
    flow: loop(['ride', 'recorded once'], ['clean up', 'snap to streets'], ['check', 'a second rider'], ['publish', 'to every phone'], ['correct', 'reports']),
  },
  {
    slug: 'ledger', word: 'Ledger', title: 'Bookkeeping for a shop with one till', kind: 'Bookkeeping', year: '2023', colour: 'yellow',
    summary: 'A cash book on a screen. What came in, what went out and what is left, one line each.',
    facts: [['for', 'shops of one to five people'], ['takes', 'ten minutes a day'], ['exports', 'one file for the tax office']],
    captions: ['The book · April, eight entries', 'The year · in beside out', 'From a receipt to the book'],
    flow: fork(['receipt', 'paper or photo'], ['entry', 'day and amount'], ['cash book', 'every line'], ['year', 'by month'], ['tax file', 'once a year']),
  },
  {
    slug: 'harbor', word: 'Harbor', title: 'A booking board for a small ferry line', kind: 'Booking board', year: '2022', colour: 'blue',
    summary: 'Four boats, twelve sailings a day, one board. The office sees what is full, the crew sees who is coming.',
    facts: [['for', 'an office of three and four crews'], ['holds', '12 sailings a day'], ['runs on', 'one wall screen, many phones']],
    captions: ['The board · four boats, one Saturday', 'The deck · place by place', 'From a call to a place on deck'],
    flow: loop(['call', 'or the website'], ['hold', 'ten minutes'], ['book', 'name and plate'], ['load', 'by the crew'], ['cancel', 'frees the place']),
  },
  {
    slug: 'field-notes', word: 'Field notes', title: 'A notebook that knows where it was opened', kind: 'Notebook app', year: '2025', colour: 'pink',
    summary: 'Notes taken outdoors: a few lines, a sketch, a photo. Place, time and weather write themselves.',
    facts: [['for', 'walkers, gardeners, school classes'], ['keeps', 'text, sketches, photos'], ['stores', 'plain files, on the device']],
    captions: ['A page · words, a sketch, a photo', 'The month · a mark for every note', 'From the path to the page'],
    flow: fork(['open', 'one tap'], ['note', 'time and place'], ['words', 'a few lines'], ['sketch', 'or a photo'], ['page', 'a plain file']),
  },
  {
    slug: 'signal', word: 'Signal', title: 'Status pages that say what is wrong', kind: 'Status page', year: '2024', colour: 'violet',
    summary: 'A page that stays up when everything else is down, and tells people in plain words what is happening.',
    facts: [['for', 'teams that run a service'], ['checks', 'every 20 seconds'], ['sends', 'mail, text message, feed']],
    captions: ['The page · five services, sixty days', 'One morning · a slow hour and its messages', 'From a failed check to a message'],
    flow: loop(['check', 'from outside'], ['compare', 'with yesterday'], ['mark', 'the page changes'], ['tell', 'mail and text'], ['repair', 'then check again']),
  },
  {
    slug: 'orchard', word: 'Orchard', title: 'A harvest planned row by row', kind: 'Harvest planner', year: '2021', colour: 'lime',
    summary: 'Which rows are ripe, how many crates they fill and who picks them, before the rain.',
    facts: [['for', 'orchards of up to 2 000 trees'], ['plans', '14 weeks, day by day'], ['used', 'in the field, with gloves on']],
    captions: ['The rows · today’s are framed', 'The season · six varieties', 'From a sample to the cold store'],
    flow: loop(['sample', 'three fruits'], ['estimate', 'days to ripe'], ['plan', 'rows and crew'], ['pick', 'before the rain'], ['weigh', 'crates per row']),
  },
  {
    slug: 'kiln', word: 'Kiln', title: 'A pottery studio’s shop, one firing at a time', kind: 'Shop', year: '2025', colour: 'red',
    summary: 'Every piece exists once. The shop fills when the kiln is opened and empties until the next firing.',
    facts: [['for', 'a studio of two'], ['sells', 'about 40 pieces a firing'], ['opens', 'every third week']],
    captions: ['The shelf · six pieces of the last firing', 'The firing · hour eleven of sixteen', 'From clay to the shelf'],
    flow: fork(['throw', 'and dry'], ['first fire', '960 °C'], ['glaze', 'dip or brush'], ['record', 'size and price'], ['open', 'the shop fills']),
  },
];
