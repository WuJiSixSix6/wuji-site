export type Tone = 'ink' | 'hot' | 'done' | 'muted';
export type Point = [number, number];
export type Value = string | number;
export interface Item {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  tone: Tone;
  kind: 'cell' | 'node' | 'label' | 'bar';
}
export interface Edge {
  from: Point;
  to: Point;
  tone: Tone;
  arrow: boolean;
  label: string;
}
export interface Frame {
  note: string;
  items: Item[];
  edges: Edge[];
}
export interface Demo {
  title: string;
  frames: Frame[];
}
export function scene(note: string): Frame {
  return { note, items: [], edges: [] };
}
export function item(
  f: Frame,
  id: string,
  x: number,
  y: number,
  label: Value,
  tone: Tone = 'ink',
  w = 42,
  h = 36,
  kind: Item['kind'] = 'cell',
) {
  f.items.push({ id, x, y, label: String(label), tone, w, h, kind });
}
export function caption(f: Frame, x: number, y: number, label: Value, tone: Tone = 'ink') {
  item(f, 'label-' + x + '-' + y, x, y, label, tone, 0, 0, 'label');
}
export function line(f: Frame, from: Point, to: Point, tone: Tone = 'ink', arrow = false, label = '') {
  f.edges.push({ from, to, tone, arrow, label });
}
export function style(i: number, active: number[], done: number[]): Tone {
  return active.includes(i) ? 'hot' : done.includes(i) ? 'done' : 'ink';
}
export function row(
  f: Frame,
  y: number,
  title: string,
  values: Value[],
  active: number[] = [],
  done: number[] = [],
) {
  caption(f, 51, y, title);
  const gap = Math.min(82, 370 / values.length);
  values.forEach((value, i) =>
    item(
      f,
      y + '-' + i,
      285 + (i - (values.length - 1) / 2) * gap,
      y,
      value,
      style(i, active, done),
      gap - 5,
      38,
    ),
  );
}
export function matrix(f: Frame, cells: Value[][], active: number[], done: number[] = [], offset = 240) {
  const size = Math.min(50, 170 / cells.length, 300 / cells[0].length);
  cells.forEach((r, i) =>
    r.forEach((v, j) => {
      const id = i * r.length + j;
      item(
        f,
        'grid' + id,
        offset + (j - (r.length - 1) / 2) * size,
        96 + (i - (cells.length - 1) / 2) * size,
        v,
        v === '×' ? 'muted' : style(id, active, done),
        size - 4,
        size - 4,
      );
    }),
  );
}
export function graph(
  f: Frame,
  positions: Point[],
  links: [number, number, string?][],
  active: number[],
  done: number[],
  highlighted: number[],
  directed = false,
  labels?: Value[],
) {
  links.forEach(([i, j, label], k) => {
    const [x, y] = positions[i],
      [u, v] = positions[j];
    const scale = 22 / Math.hypot(u - x, v - y);
    const dx = (u - x) * scale,
      dy = (v - y) * scale;
    line(
      f,
      [x + dx, y + dy],
      [u - dx, v - dy],
      highlighted.includes(k) ? 'hot' : done.includes(i) && done.includes(j) ? 'done' : 'ink',
      directed,
      label,
    );
  });
  positions.forEach(([x, y], i) =>
    item(f, 'vertex' + i, x, y, labels?.[i] ?? i, style(i, active, done), 39, 39, 'node'),
  );
}
export function range(end: number, start = 0) {
  return Array.from({ length: Math.max(0, end - start) }, (_, i) => start + i);
}
