import { HOLES, WORLDS, courseOf } from '../sim/holes';
import { World } from '../sim/world';
import { Stage } from '../view/gl';
import { HoleView } from '../view/scene';

/** Little plans of every hole for the world pages, one row per world. */
const W = 44, H = 60, stage = new Stage(document.querySelector('canvas')!);
(window as unknown as { sheet: () => string }).sheet = () => {
  const cv = document.createElement('canvas'), g = cv.getContext('2d')!; cv.width = W * 9; cv.height = H * WORLDS.length;
  WORLDS.forEach((w, row) => HOLES[w].forEach((_, col) => {
    const course = courseOf(`${w}/${col}`), view = new HoleView(stage, course, w, 1, true), [x0, y0, x1, y1] = course.box, unit = Math.min((W - 2) / (x1 - x0 + 0.8), (H - 2) / (y1 - y0 + 0.8)), hw = W / unit / 2, hh = H / unit / 2, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    view.update(new World(course), 0.016, 0);
    // Drawn larger first, so that thin curbs survive.
    const big = stage.chart(view.root, [cx - hw, cy - hh, cx + hw, cy + hh], unit * 4);
    g.imageSmoothingQuality = 'high'; g.drawImage(big, col * W, row * H, W, H);
  }));
  return cv.toDataURL();
};
