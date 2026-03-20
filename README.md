# Imgo

Compress & convert images to web-friendly formats right from your terminal.

Supports: **JPG, PNG, WebP, TIFF, AVIF, HEIC, HEIF, GIF, SVG**

## Installation

```bash
npm install -g imgo
```

After installation, add the following to your `~/.zshrc` to ensure the command is available globally:

```bash
# Open .zshrc
nano ~/.zshrc

# Add this line at the end of the file
export PATH="$(npm prefix -g)/bin:$PATH"

# Save and reload
source ~/.zshrc
```

Verify installation:

```bash
imgo --version
```

## Usage

Navigate to the folder containing your images, then run:

### Compress only (keep original format)

```bash
imgo
```

Compresses all images in the current directory while preserving their original format. HEIC/HEIF files are automatically converted to JPEG.

### Compress + Convert to WebP

```bash
imgo -w
```

### Compress + Convert to PNG

```bash
imgo -p
```

### Compress + Convert to JPEG

```bash
imgo -j
```

### Options

| Flag | Description |
|------|-------------|
| `-w` | Convert all images to WebP |
| `-p` | Convert all images to PNG |
| `-j` | Convert all images to JPEG |
| `-q, --quality <number>` | Output quality 1-100 (default: 80) |
| `-d, --dir <path>` | Source directory (default: current directory) |
| `-V, --version` | Show version |
| `-h, --help` | Show help |

### Examples

```bash
# Compress all images in current folder
imgo

# Convert to WebP with custom quality
imgo -w -q 90

# Process images from a specific folder
imgo -w -d ~/Pictures/photos

# Convert to JPEG with lower quality for smaller size
imgo -j -q 60
```

## Output

All processed images are saved to a `result/` folder inside the source directory.

After processing, you'll see a summary table:

```
  IMGO
  Compress + Convert → WEBP | Quality: 80
  Source: /Users/you/photos
  Output: /Users/you/photos/result

  ✔ IMG_9998.HEIC → IMG_9998.webp  1.86 MB → 476.0 KB  -75.0%
  ✔ IMG_9999.HEIC → IMG_9999.webp  2.61 MB → 926.2 KB  -65.3%

  Summary: 2 image(s) processed
  Total:   5.0 MB → 568 KB  (-88.9%)
  Saved:   4.5 MB
```

## Supported Input Formats

- JPEG / JPG
- PNG
- WebP
- TIFF
- AVIF
- HEIC / HEIF (Apple photos)
- GIF
- SVG

## Requirements

- Node.js >= 18.0.0

## License

MIT
