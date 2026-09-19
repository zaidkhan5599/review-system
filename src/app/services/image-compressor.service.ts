import { Injectable } from '@angular/core';

export interface CompressionOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  format?: 'image/webp' | 'image/jpeg';
}

export interface CompressedResult {
  dataUrl: string;
  originalSizeBytes: number;
  compressedSizeBytes: number;
  savingsPercent: number;
  formattedOriginalSize: string;
  formattedCompressedSize: string;
  width: number;
  height: number;
}

@Injectable({
  providedIn: 'root'
})
export class ImageCompressorService {

  /**
   * Compresses an uploaded image File using HTML5 Canvas to WebP format.
   */
  async compressFile(file: File, options?: CompressionOptions): Promise<CompressedResult> {
    const originalSizeBytes = file.size;
    const objectUrl = URL.createObjectURL(file);

    try {
      const img = await this.loadImage(objectUrl);
      return this.processImage(img, originalSizeBytes, options);
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  /**
   * Compresses an existing Base64 Data URL to WebP format.
   */
  async compressDataUrl(dataUrl: string, options?: CompressionOptions): Promise<CompressedResult> {
    const originalSizeBytes = this.estimateBase64SizeBytes(dataUrl);
    const img = await this.loadImage(dataUrl);
    return this.processImage(img, originalSizeBytes, options);
  }

  /**
   * Internal image processor that handles dimension scaling and canvas encoding.
   */
  private processImage(
    img: HTMLImageElement,
    originalSizeBytes: number,
    options?: CompressionOptions
  ): CompressedResult {
    const maxWidth = options?.maxWidth || 1280;
    const maxHeight = options?.maxHeight || 800;
    const quality = options?.quality !== undefined ? options.quality : 0.82;
    const format = options?.format || 'image/webp';

    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;

    // Calculate proportional downscaling
    if (width > maxWidth || height > maxHeight) {
      const ratio = Math.min(maxWidth / width, maxHeight / height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context not available');
    }

    // High quality bicubic image smoothing
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Draw and export
    ctx.drawImage(img, 0, 0, width, height);
    
    let dataUrl = canvas.toDataURL(format, quality);

    // If browser doesn't support WebP export in canvas, it falls back to PNG dataUrl.
    // If that happens and format was webp, fallback to high-compatibility JPEG
    if (format === 'image/webp' && !dataUrl.startsWith('data:image/webp')) {
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    const compressedSizeBytes = this.estimateBase64SizeBytes(dataUrl);
    const savings = Math.max(0, Math.round(((originalSizeBytes - compressedSizeBytes) / originalSizeBytes) * 100));

    return {
      dataUrl,
      originalSizeBytes,
      compressedSizeBytes,
      savingsPercent: savings,
      formattedOriginalSize: this.formatBytes(originalSizeBytes),
      formattedCompressedSize: this.formatBytes(compressedSizeBytes),
      width,
      height
    };
  }

  private loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(new Error('Failed to load image for compression: ' + err));
      img.src = src;
    });
  }

  private estimateBase64SizeBytes(base64String: string): number {
    const commaIndex = base64String.indexOf(',');
    const base64Data = commaIndex !== -1 ? base64String.substring(commaIndex + 1) : base64String;
    const padding = (base64Data.endsWith('==') ? 2 : base64Data.endsWith('=') ? 1 : 0);
    return Math.max(0, Math.floor((base64Data.length * 3) / 4) - padding);
  }

  formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    const val = parseFloat((bytes / Math.pow(k, i)).toFixed(1));
    return `${val} ${sizes[i]}`;
  }
}
