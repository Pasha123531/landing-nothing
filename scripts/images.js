import { mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const sourceDir = 'assets-originals';
const outputDir = 'public/optimized';
const targetWidths = [320, 640, 960, 1260, 1920, 2520];

const originals = await readdir(sourceDir).catch((error) => {
  if (error.code !== 'ENOENT') throw error;
  return [];
});

if (originals.length === 0) {
  console.log('Додай оригінали з макета до assets-originals/.');
}

for (const file of originals) {
  if (!/\.(jpe?g|png|webp)$/i.test(file)) continue;

  const source = sharp(path.join(sourceDir, file)).autoOrient();
  const { autoOrient, hasAlpha } = await source.metadata();
  const maxWidth = Math.min(autoOrient.width, targetWidths.at(-1));
  const widths = [
    ...targetWidths.filter((width) => width < maxWidth),
    maxWidth,
  ];
  const name = path.parse(file).name;
  const heroQuality = name === 'hero' || name === 'hero-tablet';

  await mkdir(outputDir, { recursive: true });
  for (const width of widths) {
    const base = path.join(outputDir, `${name}-${width}`);
    const resized = source.clone().resize({ width, withoutEnlargement: true });
    await resized
      .clone()
      .avif({ quality: heroQuality ? 72 : 55 })
      .toFile(`${base}.avif`);
    await resized
      .clone()
      .webp({ quality: heroQuality ? 86 : 80 })
      .toFile(`${base}.webp`);
    if (hasAlpha) {
      await resized.png().toFile(`${base}.png`);
    } else {
      await resized.jpeg({ quality: 82, mozjpeg: true }).toFile(`${base}.jpg`);
    }
  }
}
