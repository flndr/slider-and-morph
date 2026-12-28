/**
 * What the slider demo shows of a project: its ground and the two windows floating together (card.html), each window alone
 * (projects.html). The drawings themselves are in /drawings (shared with the morph demo).
 */
import { move, svg } from '../../../drawings/draw';
import { H, W, drawing, h2, w2 } from '../../../drawings/projects';

/** What the pages show of a project: its ground and the two windows floating together (card.html), each window alone (projects.html). */
export const pictures = (slug: string) => {
  const p = drawing(slug);
  return {
    ground: svg(1440, 900, '', p.ground, { cls: 'pic__tex', slice: true }),
    windows: svg(700, 576, p.names.join('. '), move(120, 0, p.main) + move(0, 306, p.second)),
    main: svg(W, H, p.names[0], p.main),
    second: svg(w2, h2, p.names[1], p.second),
  };
};
