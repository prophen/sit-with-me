import type { CreatureLook } from '../../shared/appearance';
import { sculpt } from './sculpt';

self.onmessage = (e: MessageEvent<{ key: string; look: CreatureLook }>) => {
  const s = sculpt(e.data.look);
  self.postMessage({ key: e.data.key, sculpture: s }, { transfer: [s.position.buffer, s.normal.buffer, s.index.buffer, s.rig.buffer, s.paint.buffer] });
};
