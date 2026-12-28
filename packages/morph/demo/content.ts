/**
 * The demo's content: seven invented projects. No such app, company, place or person; they are here so the tiles have pages
 * to open into. The slider's demo uses the same seven names. Their pictures are drawn in pictures.ts, by slug.
 */
import type { Drawing } from './flow';

export interface Project {
  slug: string;
  /** The giant word on the Cover. */
  word: string;
  title: string;
  kind: string;
  year: string;
  summary: string;
  /** A colour of the demo's palette (demo.css: c-teal, c-yellow …). */
  colour: string;
  facts: [string, string][];
  /** The page's sections: an id, a heading, paragraphs. */
  parts: { id: string; title: string; text: string[] }[];
  decisions: { title: string; why: string; cost: string }[];
  /** Captions of the page's three pictures: the main window, the second one, how it works. */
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
    parts: [
      { id: 'problem', title: 'Every street looks the same', text: ['A general map draws a quiet lane and a four-lane road in almost the same line. Someone on a bike has to learn the difference by riding both.', 'Atlas leaves out what a rider does not need. Streets are pale, water and parks are tinted, and the chosen route is the only strong line on the screen.'] },
      { id: 'route', title: 'A route is a line and a profile', text: ['Length alone says little about a ride. Beside every route stands its climb, drawn at the same scale for all of them, so a flat twelve kilometres and a steep eight can be compared at a glance.'] },
      { id: 'offline', title: 'It has to work in a tunnel', text: ['The whole map is stored on the phone the first time it opens. After that only corrections are loaded, a few kilobytes at a time.'] },
    ],
    decisions: [
      { title: 'A fixed list of routes', why: 'Forty-six routes that someone has ridden are worth more than any number computed on the spot.', cost: 'There is no route from door to door.' },
      { title: 'One route at a time', why: 'Two strong lines on a small map cross, and nobody can tell them apart while riding.', cost: 'Comparing happens in the list, not on the map.' },
    ],
    captions: ['The map · one route, everything else quiet', 'The climb · every profile at the same scale', 'From a ride to a route'],
    flow: loop(['ride', 'recorded once'], ['clean up', 'snap to streets'], ['check', 'a second rider'], ['publish', 'to every phone'], ['correct', 'reports']),
  },
  {
    slug: 'ledger', word: 'Ledger', title: 'Bookkeeping for a shop with one till', kind: 'Bookkeeping', year: '2023', colour: 'yellow',
    summary: 'A cash book on a screen. What came in, what went out and what is left, one line each.',
    facts: [['for', 'shops of one to five people'], ['takes', 'ten minutes a day'], ['exports', 'one file for the tax office']],
    parts: [
      { id: 'problem', title: 'Made for accountants, used by bakers', text: ['Most bookkeeping programs open with a chart of accounts. A baker opens with a till and a shoebox of receipts.', 'Ledger starts from the paper cash book such shops already keep: a day, a few words, an amount in one of two columns.'] },
      { id: 'entry', title: 'An entry takes five seconds', text: ['The cursor waits in the amount. A receipt can be photographed instead, and the entry is filled in from the picture for a person to confirm.', 'Nothing is ever deleted. A wrong line is crossed out and stays readable, as it would on paper.'] },
      { id: 'year', title: 'The year on one screen', text: ['Twelve pairs of bars show which months carry the others. It is the only chart in the program, and for most shops it is enough.'] },
    ],
    decisions: [
      { title: 'Two columns, no categories', why: 'Categories were the step where people stopped. The words of an entry are enough to sort it later.', cost: 'The yearly report needs a pass by hand.' },
      { title: 'Cross out, never delete', why: 'A book with gaps raises questions, and a crossed-out line answers them.', cost: 'A messy week stays visible.' },
    ],
    captions: ['The book · April, eight entries', 'The year · in beside out', 'From a receipt to the book'],
    flow: fork(['receipt', 'paper or photo'], ['entry', 'day and amount'], ['cash book', 'every line'], ['year', 'by month'], ['tax file', 'once a year']),
  },
  {
    slug: 'harbor', word: 'Harbor', title: 'A booking board for a small ferry line', kind: 'Booking board', year: '2022', colour: 'blue',
    summary: 'Four boats, twelve sailings a day, one board. The office sees what is full, the crew sees who is coming.',
    facts: [['for', 'an office of three and four crews'], ['holds', '12 sailings a day'], ['runs on', 'one wall screen, many phones']],
    parts: [
      { id: 'problem', title: 'The board was a whiteboard', text: ['Bookings came by telephone and went onto a whiteboard with a marker. It worked until two people picked up two telephones.', 'The new board keeps the picture everyone knew: boats down the side, hours along the top, a block for every sailing.'] },
      { id: 'full', title: 'How full is a shape', text: ['Each sailing carries a bar that grows with its bookings. From across the room the office sees which boat has space, without reading a number.'] },
      { id: 'deck', title: 'The deck, place by place', text: ['On the phone the same sailing opens as the car deck seen from above. The crew loads from the bow and taps a place when a car stands on it.'] },
    ],
    decisions: [
      { title: 'Hold a place for ten minutes', why: 'A caller looking for a number plate should not lose the last place.', cost: 'A full boat can have a free place for ten minutes.' },
      { title: 'Only today and tomorrow on the wall', why: 'Weather changes the plan faster than anyone books further ahead.', cost: 'Later days are one step away.' },
    ],
    captions: ['The board · four boats, one Saturday', 'The deck · place by place', 'From a call to a place on deck'],
    flow: loop(['call', 'or the website'], ['hold', 'ten minutes'], ['book', 'name and plate'], ['load', 'by the crew'], ['cancel', 'frees the place']),
  },
  {
    slug: 'field-notes', word: 'Field notes', title: 'A notebook that knows where it was opened', kind: 'Notebook app', year: '2025', colour: 'pink',
    summary: 'Notes taken outdoors: a few lines, a sketch, a photo. Place, time and weather write themselves.',
    facts: [['for', 'walkers, gardeners, school classes'], ['keeps', 'text, sketches, photos'], ['stores', 'plain files, on the device']],
    parts: [
      { id: 'problem', title: 'Cold hands write short notes', text: ['Outside there is wind, glare and one free hand. Whatever takes more than a moment is left for later and then forgotten.', 'A new note opens empty, with the keyboard up. The date, the place, the temperature and the wind are already on it.'] },
      { id: 'sketch', title: 'Drawing beside the words', text: ['A sketch sits on the same page as the text, not in an attachment. A finger is a coarse pen, so lines are smoothed a little and never straightened.'] },
      { id: 'again', title: 'The same place, a year later', text: ['Notes made near each other are shown together. Standing at the weir in May brings up the weir of the May before, which is often the reason for keeping notes at all.'] },
    ],
    decisions: [
      { title: 'Plain files in a folder', why: 'A notebook should outlive the app it was written in.', cost: 'Search has to build its own index.' },
      { title: 'No sharing', why: 'People write differently when someone might read it.', cost: 'A class hands in its notes as printed pages.' },
    ],
    captions: ['A page · words, a sketch, a photo', 'The month · a mark for every note', 'From the path to the page'],
    flow: fork(['open', 'one tap'], ['note', 'time and place'], ['words', 'a few lines'], ['sketch', 'or a photo'], ['page', 'a plain file']),
  },
  {
    slug: 'signal', word: 'Signal', title: 'Status pages that say what is wrong', kind: 'Status page', year: '2024', colour: 'violet',
    summary: 'A page that stays up when everything else is down, and tells people in plain words what is happening.',
    facts: [['for', 'teams that run a service'], ['checks', 'every 20 seconds'], ['sends', 'mail, text message, feed']],
    parts: [
      { id: 'problem', title: 'All green, and nothing works', text: ['Many status pages are updated by hand, by the people who are busy repairing. For the first half hour they are wrong.', 'Signal checks from outside, the way a visitor would, and changes the page itself. A person adds the words.'] },
      { id: 'days', title: 'Sixty days, sixty bars', text: ['Every service is a row of bars, one for each day. A dark bar is a bad day, and it opens the messages that were sent on it.', 'The percentages stand beside the bars, small. A bar says when it happened, a number only that it did.'] },
      { id: 'words', title: 'Three messages are enough', text: ['What is slow, what was found, what was done. The editor offers these three and a time for the next one.'] },
    ],
    decisions: [
      { title: 'Hosted apart from everything it watches', why: 'A status page that fails together with the service is worth nothing.', cost: 'A second provider, and a second bill.' },
      { title: 'The check decides, not the team', why: 'Nobody has to choose the moment to admit a problem.', cost: 'Now and then a false alarm is public for a minute.' },
    ],
    captions: ['The page · five services, sixty days', 'One morning · a slow hour and its messages', 'From a failed check to a message'],
    flow: loop(['check', 'from outside'], ['compare', 'with yesterday'], ['mark', 'the page changes'], ['tell', 'mail and text'], ['repair', 'then check again']),
  },
  {
    slug: 'orchard', word: 'Orchard', title: 'A harvest planned row by row', kind: 'Harvest planner', year: '2021', colour: 'lime',
    summary: 'Which rows are ripe, how many crates they fill and who picks them, before the rain.',
    facts: [['for', 'orchards of up to 2 000 trees'], ['plans', '14 weeks, day by day'], ['used', 'in the field, with gloves on']],
    parts: [
      { id: 'problem', title: 'Ripe is a week, not a date', text: ['A row is ready for about seven days. Pick too early and the fruit stays hard, too late and it lies in the grass.', 'Orchard shows every tree from above. The stronger its colour, the closer it is, judged from the last sample and the weather since.'] },
      { id: 'day', title: 'The plan for one day', text: ['Each morning the rows to pick are framed. Beside them stands what they need: pickers, crates, ladders and space in the cold store.'] },
      { id: 'gloves', title: 'Big targets', text: ['The plan is used on a tablet hung from a tractor. Every button is as wide as a thumb in a glove, and nothing needs two fingers.'] },
    ],
    decisions: [
      { title: 'Rows, not single trees', why: 'A crew moves along a row. A plan by tree would send it back and forth.', cost: 'An early tree waits for its neighbours.' },
      { title: 'Plan three days, sketch the rest', why: 'The forecast is good for about three days.', cost: 'The cold store is booked on an estimate.' },
    ],
    captions: ['The rows · today’s are framed', 'The season · six varieties', 'From a sample to the cold store'],
    flow: loop(['sample', 'three fruits'], ['estimate', 'days to ripe'], ['plan', 'rows and crew'], ['pick', 'before the rain'], ['weigh', 'crates per row']),
  },
  {
    slug: 'kiln', word: 'Kiln', title: 'A pottery studio’s shop, one firing at a time', kind: 'Shop', year: '2025', colour: 'red',
    summary: 'Every piece exists once. The shop fills when the kiln is opened and empties until the next firing.',
    facts: [['for', 'a studio of two'], ['sells', 'about 40 pieces a firing'], ['opens', 'every third week']],
    parts: [
      { id: 'problem', title: 'Nothing to restock', text: ['Shop software counts stock. Here the stock of everything is one, and a sold bowl never comes back in the same glaze.', 'So the shop is arranged by firing, not by kind. The newest one is the front page, and older ones are shown as they sold out.'] },
      { id: 'kiln', title: 'The kiln is on the page', text: ['While a firing runs, the shop shows its temperature. People come back to look at a curve, and they are there when the door opens.'] },
      { id: 'pictures', title: 'All pieces to one scale', text: ['Every piece is shown on the same shelf line at the same scale. A cup looks smaller than a jug, because it is.'] },
    ],
    decisions: [
      { title: 'No reservations', why: 'Two people with forty pieces cannot keep a waiting list.', cost: 'Someone is always a minute late.' },
      { title: 'Sold pieces stay visible', why: 'They show what the studio makes, and what the next firing may bring.', cost: 'The page holds more that cannot be bought than can.' },
    ],
    captions: ['The shelf · six pieces of the last firing', 'The firing · hour eleven of sixteen', 'From clay to the shelf'],
    flow: fork(['throw', 'and dry'], ['first fire', '960 °C'], ['glaze', 'dip or brush'], ['record', 'size and price'], ['open', 'the shop fills']),
  },
];
