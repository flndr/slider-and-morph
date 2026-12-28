/**
 * What the morph demo shows of a project: the Cover's ground and its two floating windows, and the page's two pictures on
 * the project's colour. The drawings themselves are in /drawings (shared with the slider's demo).
 */
import { ACCENT, ON, move, rect, svg } from '../../../drawings/draw';
import { H, W, drawing, h2, w2 } from '../../../drawings/projects';

/** Everything a project shows: the Cover's ground and its floating windows, and the page's two pictures (on the project's colour). */
export const pictures = (slug: string) => {
  const p = drawing(slug);
  const ground = (w: number, h: number, scale: number) => `${rect(0, 0, w, h, { f: ACCENT })}<g color="${ON}">${move(w / 2 - 720 * scale, h / 2 - 450 * scale, p.ground, scale)}</g>`;
  return {
    ground: svg(1440, 900, '', p.ground, { cls: 'cover__tex', slice: true }),
    windows: svg(700, 576, p.names.join('. '), move(120, 0, p.main) + move(0, 306, p.second), { cls: 'cover__pic' }),
    main: svg(1160, 600, p.names[0], ground(1160, 600, 0.84) + move((1160 - W * 1.22) / 2, (600 - H * 1.22) / 2, p.main, 1.22), { slice: true }),
    second: svg(560, 420, p.names[1], ground(560, 420, 0.7) + move((560 - w2 * 1.2) / 2, (420 - h2 * 1.2) / 2, p.second, 1.2), { slice: true }),
  };
};
