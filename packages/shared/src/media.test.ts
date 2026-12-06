import { describe, expect, it } from 'vitest';
import { mediaPathSchema } from './schemas';
import { imageUploadError, MAX_IMAGE_BYTES, mediaPath, svgHasScript } from './media';

describe('imageUploadError', () => {
  it('accepts the allowed image types up to 10 MB', () => {
    expect(imageUploadError({ type: 'image/webp', size: 1000 })).toBeUndefined();
    expect(imageUploadError({ type: 'image/svg+xml', size: MAX_IMAGE_BYTES })).toBeUndefined();
  });

  it('refuses other types and large files', () => {
    expect(imageUploadError({ type: 'image/gif', size: 1000 })).toMatch(/Only JPEG/);
    expect(imageUploadError({ type: 'application/pdf', size: 1000 })).toMatch(/Only JPEG/);
    expect(imageUploadError({ type: 'image/png', size: MAX_IMAGE_BYTES + 1 })).toMatch(/10 MB/);
  });
});

describe('svgHasScript', () => {
  it('finds scripts, event handlers and javascript links', () => {
    expect(svgHasScript('<svg><script>alert(1)</script></svg>')).toBe(true);
    expect(svgHasScript('<svg onload="x()"></svg>')).toBe(true);
    expect(svgHasScript('<svg><a href="javascript:x()"></a></svg>')).toBe(true);
    expect(svgHasScript('<svg><foreignObject></foreignObject></svg>')).toBe(true);
  });

  it('passes plain drawings', () => {
    expect(svgHasScript('<svg viewBox="0 0 10 10"><path d="M0 0h10"/></svg>')).toBe(false);
  });
});

describe('mediaPath', () => {
  it('builds a bucket path the schema accepts', () => {
    const path = mediaPath('image/jpeg', '0b6c1f9e-6c2e-4a8e-9a51-1f2d3c4b5a69', new Date('2026-03-09T12:00:00Z'));
    expect(path).toBe('2026/03/0b6c1f9e-6c2e-4a8e-9a51-1f2d3c4b5a69.jpg');
    expect(mediaPathSchema.safeParse(path).success).toBe(true);
  });
});
