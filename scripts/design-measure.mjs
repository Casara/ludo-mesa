// Reads the preset cards' laid-out heights from a first run of
// scripts/design.mjs (the file converted to JSON by figcraft-cli) and prints
// them for the second run (DESIGN_MEASURED). The first run lays text out
// with FigCraft's built-in fonts, so the heights, and the file, are the same
// on every machine.

import { readFileSync } from 'node:fs';

const { nodes } = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const top = (node) => (nodes[node.parent]?.type === 'frame' ? top(nodes[node.parent]) : node);
const frames = { phone: 'Configuração', tablet: 'Configuração · tablet' };

const heights = Object.fromEntries(
  Object.entries(frames).map(([key, name]) => {
    const grid = Object.values(nodes).find((n) => n.name === 'Presets' && top(n).name === name);
    if (!grid) throw new Error(`no preset cards in the frame ${name}`);
    return [key, grid.children.map((id) => nodes[id].height)];
  }),
);
process.stdout.write(`${JSON.stringify(heights)}\n`);
