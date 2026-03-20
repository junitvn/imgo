import { readdir, readFile, stat, mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import convert from 'heic-convert';
import chalk from 'chalk';
import ora from 'ora';
import {
  isSupportedImage,
  formatBytes,
  formatReduction,
  getOutputExtension,
  stripExtension,
  getExtension,
} from './utils.js';

const QUALITY_PRESETS = {
  webp: { quality: 80, effort: 6, smartSubsample: true },
  png: { compressionLevel: 9, adaptiveFiltering: true, palette: false },
  jpeg: { quality: 80, mozjpeg: true },
};

function buildSharpPipeline(pipeline, format, quality) {
  switch (format) {
    case 'webp':
      return pipeline.webp({ ...QUALITY_PRESETS.webp, quality });
    case 'png':
      return pipeline.png({ ...QUALITY_PRESETS.png });
    case 'jpeg':
    case 'jpg':
      return pipeline.jpeg({ ...QUALITY_PRESETS.jpeg, quality });
    default:
      return pipeline;
  }
}

function detectFormatFromExt(ext) {
  const map = {
    '.jpg': 'jpeg', '.jpeg': 'jpeg',
    '.png': 'png',
    '.webp': 'webp',
    '.tiff': 'tiff', '.tif': 'tiff',
    '.avif': 'avif',
    '.gif': 'gif',
  };
  return map[ext] || null;
}

function isHeic(ext) {
  return ext === '.heic' || ext === '.heif';
}

async function decodeHeic(inputPath) {
  const inputBuffer = await readFile(inputPath);
  const jpegBuffer = await convert({
    buffer: inputBuffer,
    format: 'JPEG',
    quality: 1,
  });
  return sharp(jpegBuffer);
}

function compressInOriginalFormat(pipeline, ext, quality) {
  const format = detectFormatFromExt(ext);
  if (!format) return pipeline;

  switch (format) {
    case 'jpeg':
      return pipeline.jpeg({ quality, mozjpeg: true });
    case 'png':
      return pipeline.png({ compressionLevel: 9, adaptiveFiltering: true });
    case 'webp':
      return pipeline.webp({ quality, effort: 6, smartSubsample: true });
    case 'tiff':
      return pipeline.tiff({ quality, compression: 'deflate' });
    case 'avif':
      return pipeline.avif({ quality, effort: 4 });
    case 'gif':
      return pipeline.gif();
    default:
      return pipeline;
  }
}

export async function processImages({ sourceDir, outputFormat, quality }) {
  const absDir = resolve(sourceDir);
  const resultDir = join(absDir, 'result');

  let files;
  try {
    files = await readdir(absDir);
  } catch {
    throw new Error(`Cannot read directory: ${absDir}`);
  }

  const imageFiles = files.filter(
    (f) => isSupportedImage(f) && f !== 'result'
  );

  if (imageFiles.length === 0) {
    console.log(chalk.yellow('\n⚠  No supported images found in this directory.\n'));
    console.log(chalk.dim('  Supported formats: JPG, PNG, WebP, TIFF, AVIF, HEIC, HEIF, GIF, SVG\n'));
    return;
  }

  await mkdir(resultDir, { recursive: true });

  const modeLabel = outputFormat
    ? `Compress + Convert → ${outputFormat.toUpperCase()}`
    : 'Compress (keep original format)';

  console.log('');
  console.log(chalk.bold.hex('#FF6B35')('  IMGO'));
  console.log(chalk.dim(`  ${modeLabel} | Quality: ${quality}`));
  console.log(chalk.dim(`  Source: ${absDir}`));
  console.log(chalk.dim(`  Output: ${resultDir}`));
  console.log('');

  const spinner = ora({
    text: `Processing ${imageFiles.length} image(s)...`,
    color: 'cyan',
  }).start();

  const results = [];
  let totalOriginal = 0;
  let totalResult = 0;
  let successCount = 0;
  let failCount = 0;

  for (let i = 0; i < imageFiles.length; i++) {
    const file = imageFiles[i];
    const inputPath = join(absDir, file);
    const ext = getExtension(file);
    const baseName = stripExtension(file);

    let outExt;
    if (outputFormat) {
      outExt = getOutputExtension(outputFormat);
    } else {
      outExt = ext === '.heic' || ext === '.heif' ? '.jpg' : ext;
    }

    const outputFileName = `${baseName}${outExt}`;
    const outputPath = join(resultDir, outputFileName);

    spinner.text = chalk.dim(`  [${i + 1}/${imageFiles.length}] ${file}`);

    try {
      const inputStat = await stat(inputPath);
      const originalSize = inputStat.size;

      let pipeline;
      if (isHeic(ext)) {
        pipeline = await decodeHeic(inputPath);
      } else {
        pipeline = sharp(inputPath, { failOn: 'none' });
      }

      if (outputFormat) {
        pipeline = buildSharpPipeline(pipeline, outputFormat, quality);
      } else {
        if (isHeic(ext)) {
          pipeline = pipeline.jpeg({ quality, mozjpeg: true });
        } else if (ext === '.svg') {
          pipeline = pipeline.png({ compressionLevel: 9 });
        } else {
          pipeline = compressInOriginalFormat(pipeline, ext, quality);
        }
      }

      await pipeline.toFile(outputPath);

      const outputStat = await stat(outputPath);
      const newSize = outputStat.size;

      totalOriginal += originalSize;
      totalResult += newSize;
      successCount++;

      results.push({
        file,
        outputFile: outputFileName,
        originalSize,
        newSize,
        success: true,
      });
    } catch (err) {
      failCount++;
      results.push({
        file,
        outputFile: outputFileName,
        originalSize: 0,
        newSize: 0,
        success: false,
        error: err.message,
      });
    }
  }

  spinner.stop();

  results.forEach((r) => {
    if (r.success) {
      console.log(
        chalk.green('  ✔ ') +
        chalk.white(r.file) +
        chalk.dim(' → ') +
        chalk.cyan(r.outputFile) +
        chalk.dim('  ') +
        chalk.dim(formatBytes(r.originalSize)) +
        chalk.dim(' → ') +
        chalk.white(formatBytes(r.newSize)) +
        '  ' +
        formatReduction(r.originalSize, r.newSize)
      );
    } else {
      console.log(
        chalk.red('  ✖ ') +
        chalk.red(r.file) +
        chalk.dim(' — ') +
        chalk.red(r.error)
      );
    }
  });

  console.log('');

  if (successCount > 0) {
    const totalSavedPercent = ((totalOriginal - totalResult) / totalOriginal) * 100;
    const savedSign = totalSavedPercent >= 0 ? '-' : '+';
    const savedColor = totalSavedPercent >= 0 ? chalk.green : chalk.red;

    console.log(
      chalk.bold('  Summary: ') +
      chalk.white(`${successCount} image(s) processed`) +
      (failCount > 0 ? chalk.red(` | ${failCount} failed`) : '')
    );
    console.log(
      chalk.bold('  Total:   ') +
      chalk.dim(formatBytes(totalOriginal)) +
      chalk.dim(' → ') +
      chalk.white(formatBytes(totalResult)) +
      '  ' +
      savedColor(`(${savedSign}${Math.abs(totalSavedPercent).toFixed(1)}%)`)
    );
    console.log(
      chalk.bold('  Saved:   ') +
      savedColor(formatBytes(totalOriginal - totalResult))
    );
  }

  if (failCount > 0) {
    console.log('');
    console.log(chalk.red.bold('  Errors:'));
    results
      .filter((r) => !r.success)
      .forEach((r) => {
        console.log(chalk.red(`    ✖ ${r.file}: ${r.error}`));
      });
  }

  console.log('');
  console.log(chalk.dim(`  Results saved to: ${resultDir}`));
  console.log('');
}
