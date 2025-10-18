import { formatFileName, getExtension } from './filename'

export type ResizedImage = {
  fileName: string
  blob: Blob
  url: string
  width: number
  height: number
}

async function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('画像を読み込めませんでした'))
    }
    img.src = url
  })
}

export async function resizeImage(
  file: File,
  maxWidth: number,
  maxHeight: number,
  pattern: string,
): Promise<ResizedImage> {
  const image = await loadImage(file)

  let targetWidth = image.width
  let targetHeight = image.height

  const widthRatio = maxWidth / targetWidth
  const heightRatio = maxHeight / targetHeight
  const scale = Math.min(1, widthRatio, heightRatio)

  targetWidth = Math.max(1, Math.round(targetWidth * scale))
  targetHeight = Math.max(1, Math.round(targetHeight * scale))

  const canvas = document.createElement('canvas')
  canvas.width = targetWidth
  canvas.height = targetHeight

  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('Canvas のコンテキストを取得できませんでした')
  }

  context.drawImage(image, 0, 0, targetWidth, targetHeight)

  const supportedMimeTypes = new Set(['image/png', 'image/jpeg', 'image/webp'])
  const mimeType = supportedMimeTypes.has(file.type) ? file.type : 'image/png'
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (generated) => {
        if (generated) {
          resolve(generated)
        } else {
          reject(new Error('Canvas から Blob を生成できませんでした'))
        }
      },
      mimeType,
      mimeType === 'image/jpeg' ? 0.92 : undefined,
    )
  })

  const originalName = file.name
  const dotIndex = originalName.lastIndexOf('.')
  const baseName = dotIndex === -1 ? originalName : originalName.slice(0, dotIndex)
  const extension = getExtension(file, blob)

  const fileName = formatFileName(pattern, baseName, targetWidth, targetHeight, extension)
  const url = URL.createObjectURL(blob)

  return {
    blob,
    fileName,
    url,
    width: targetWidth,
    height: targetHeight,
  }
}
