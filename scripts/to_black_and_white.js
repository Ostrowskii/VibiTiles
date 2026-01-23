#!/usr/bin/env node
const fs = require('fs');
const { PNG } = require('pngjs');

const inputPath = process.argv[2];

if (!inputPath) {
  console.error('Usage: to_black_and_white <input.png> > output.png');
  process.exit(1);
}

const targets = [
  { r: 0, g: 0, b: 0 },
  { r: 85, g: 85, b: 85 },
  { r: 170, g: 170, b: 170 },
  { r: 255, g: 255, b: 255 }
];

function getLuminance(color) {
  return 0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b;
}

function buildColorMap(png) {
  const colors = new Map();
  const data = png.data;
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a === 0) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const key = `${r},${g},${b}`;
    if (!colors.has(key)) {
      colors.set(key, { r, g, b });
    }
  }

  const list = Array.from(colors.values());
  if (list.length !== 4) {
    const preview = list.slice(0, 8).map(c => `rgb(${c.r},${c.g},${c.b})`);
    const suffix = list.length > 8 ? ', etc' : '';
    console.error(
      `Preto e branco disponivel para imagens com 4 cores. A sua imagem tem ${list.length} cores e elas sao: ${preview.join(', ')}${suffix}`
    );
    process.exit(2);
  }

  list.sort((a, b) => getLuminance(a) - getLuminance(b));
  const map = new Map();
  list.forEach((color, idx) => {
    map.set(`${color.r},${color.g},${color.b}`, targets[idx]);
  });
  return map;
}

fs.createReadStream(inputPath)
  .pipe(new PNG())
  .on('parsed', function () {
    const map = buildColorMap(this);
    const data = this.data;

    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a === 0) continue;
      const key = `${data[i]},${data[i + 1]},${data[i + 2]}`;
      const target = map.get(key);
      if (!target) continue;
      data[i] = target.r;
      data[i + 1] = target.g;
      data[i + 2] = target.b;
    }

    this.pack().pipe(process.stdout);
  })
  .on('error', (err) => {
    console.error(err.message);
    process.exit(1);
  });
