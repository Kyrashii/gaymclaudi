import { arrange, type SongSpec } from './arrange';
import { render, type Recording } from './render';

export interface Job { id: number; spec: SongSpec; tempo: number; cut?: { from: number; to: number } }
export interface Done { id: number; recording?: Recording; error?: string }

self.onmessage = ({ data }: MessageEvent<Job>) => {
  try {
    const recording = render(arrange(data.spec, data.tempo), data.cut && { ...data.cut, loop: true });
    const all = [...recording.band, ...recording.lead].map((b) => b.slice());
    const out: Done = { id: data.id, recording: { rate: recording.rate, band: [all[0], all[1]], lead: [all[2], all[3]] } };
    (self as unknown as Worker).postMessage(out, all.map((b) => b.buffer));
  } catch (e) { (self as unknown as Worker).postMessage({ id: data.id, error: String(e) } satisfies Done); }
};
