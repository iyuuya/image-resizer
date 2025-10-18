export function getExtension(file: File, blob: Blob): string {
  const originalName = file.name
  const dotIndex = originalName.lastIndexOf('.')
  if (dotIndex !== -1 && dotIndex < originalName.length - 1) {
    return originalName.slice(dotIndex + 1)
  }

  if (blob.type) {
    switch (blob.type) {
      case 'image/jpeg':
        return 'jpg'
      case 'image/gif':
        return 'gif'
      case 'image/bmp':
        return 'bmp'
      case 'image/png':
        return 'png'
      case 'image/webp':
        return 'webp'
    }
  }

  return 'png'
}

export const DEFAULT_PATTERN = '{name}_{width}x{height}.{ext}'

export function formatFileName(
  pattern: string,
  baseName: string,
  width: number,
  height: number,
  extension: string,
): string {
  const fallback = `${baseName}_${width}x${height}.${extension}`
  const template = pattern.trim() || DEFAULT_PATTERN
  const replacements: Record<'name' | 'width' | 'height' | 'ext', string> = {
    name: baseName,
    width: `${width}`,
    height: `${height}`,
    ext: extension,
  }

  const replaced = template.replace(/\{(name|width|height|ext)\}/g, (_, key: keyof typeof replacements) => {
    return replacements[key]
  })

  const trimmed = replaced.trim() || fallback

  if (!template.includes('{ext}') && !trimmed.toLowerCase().endsWith(`.${extension.toLowerCase()}`)) {
    return `${trimmed}.${extension}`
  }

  if (!trimmed.includes('.')) {
    return `${trimmed}.${extension}`
  }

  return trimmed
}
