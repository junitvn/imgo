import chalk from 'chalk';

const SUPPORTED_EXTENSIONS = new Set([
  '.jpg', '.jpeg', '.png', '.webp', '.tiff', '.tif',
  '.avif', '.heic', '.heif', '.gif', '.svg',
]);

export function isSupportedImage(filename) {
  const ext = filename.toLowerCase().slice(filename.lastIndexOf('.'));
  return SUPPORTED_EXTENSIONS.has(ext);
}

export function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const value = bytes / Math.pow(1024, i);
  return `${value.toFixed(value < 10 ? 2 : 1)} ${units[i]}`;
}

export function formatReduction(originalSize, newSize) {
  if (originalSize === 0) return '0%';
  const reduction = ((originalSize - newSize) / originalSize) * 100;
  const sign = reduction >= 0 ? '-' : '+';
  const color = reduction >= 0 ? chalk.green : chalk.red;
  return color(`${sign}${Math.abs(reduction).toFixed(1)}%`);
}

export function getOutputExtension(format) {
  const map = {
    webp: '.webp',
    png: '.png',
    jpeg: '.jpg',
    jpg: '.jpg',
  };
  return map[format] || null;
}

export function stripExtension(filename) {
  const lastDot = filename.lastIndexOf('.');
  return lastDot > 0 ? filename.slice(0, lastDot) : filename;
}

export function getExtension(filename) {
  const lastDot = filename.lastIndexOf('.');
  return lastDot > 0 ? filename.slice(lastDot).toLowerCase() : '';
}
