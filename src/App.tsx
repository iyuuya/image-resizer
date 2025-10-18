import { type ChangeEvent, useEffect, useMemo, useState } from 'react'
import { DEFAULT_PATTERN, formatFileName } from './filename'
import { type ResizedImage, resizeImage } from './resize'
import JSZip from 'jszip'

function App() {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [maxWidth, setMaxWidth] = useState<number>(256)
  const [maxHeight, setMaxHeight] = useState<number>(256)
  const [fileNamePattern, setFileNamePattern] = useState<string>(DEFAULT_PATTERN)
  const [resizedImages, setResizedImages] = useState<ResizedImage[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      resizedImages.forEach(({ url }) => URL.revokeObjectURL(url))
    }
  }, [resizedImages])

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []).filter((file) => file.type.startsWith('image/'))
    setSelectedFiles(files)
    setResizedImages([])
    setErrorMessage(null)
  }

  const canResize = useMemo(() => {
    return selectedFiles.length > 0 && maxWidth > 0 && maxHeight > 0 && !isProcessing
  }, [selectedFiles, maxWidth, maxHeight, isProcessing])

  const canDownload = useMemo(() => {
    return resizedImages.length > 0 && !isProcessing
  }, [resizedImages, isProcessing])

  const handleResize = async () => {
    if (!canResize) {
      return
    }

    setIsProcessing(true)
    setErrorMessage(null)

    try {
      const results = await Promise.all(
        selectedFiles.map((file) => resizeImage(file, maxWidth, maxHeight, fileNamePattern)),
      )
      setResizedImages(results)
    } catch (error) {
      if (error instanceof Error) {
        setErrorMessage(error.message)
      } else {
        setErrorMessage('リサイズに失敗しました')
      }
      setResizedImages([])
    } finally {
      setIsProcessing(false)
    }
  }

  const handleDownload = async () => {
    if (!canDownload) {
      return
    }

    const zip = new JSZip()
    resizedImages.forEach(({ fileName, blob }) => {
      zip.file(fileName, blob)
    })

    const zipBlob = await zip.generateAsync({ type: 'blob' })

    const timestamp = new Date()
      .toISOString()
      .replace(/[:.]/g, '')
      .replace('T', '_')
      .slice(0, 15)
    const downloadName = `resized_${timestamp}.zip`

    const url = URL.createObjectURL(zipBlob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = downloadName
    anchor.click()
    URL.revokeObjectURL(url)
  }

  const handleWidthChange = (event: ChangeEvent<HTMLInputElement>) => {
    setMaxWidth(Math.max(1, Number.parseInt(event.target.value, 10) || 1))
  }

  const handleHeightChange = (event: ChangeEvent<HTMLInputElement>) => {
    setMaxHeight(Math.max(1, Number.parseInt(event.target.value, 10) || 1))
  }

  const handlePatternChange = (event: ChangeEvent<HTMLInputElement>) => {
    setFileNamePattern(event.target.value)
  }

  return (
    <div className="app">
      <header>
        <h1>画像一括リサイズ</h1>
        <p>画像をまとめてアップロードし、最大幅・最大高さを指定してリサイズします。</p>
        <p>注意: ブラウザ上で処理するのでPCスペックによっては不安定になる場合があります。</p>
      </header>

      <section className="controls">
        <label className="file-input">
          <span>画像ファイル（複数可）</span>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileChange}
          />
        </label>

        <div className="size-inputs">
          <label>
            最大幅 (px)
            <input
              type="number"
              min={1}
              value={maxWidth}
              onChange={handleWidthChange}
            />
          </label>
          <label>
            最大高さ (px)
            <input
              type="number"
              min={1}
              value={maxHeight}
              onChange={handleHeightChange}
            />
          </label>
        </div>

        <div className="pattern-input">
          <label>
            ファイル名パターン
            <input
              type="text"
              value={fileNamePattern}
              placeholder={DEFAULT_PATTERN}
              onChange={handlePatternChange}
            />
          </label>
          <p className="help">
            例: サンプル.jpg → <code>{formatFileName(fileNamePattern, 'サンプル', maxWidth, maxHeight, 'jpg')}</code>
          </p>
          <p className="help">
            プレースホルダー:
            <code>{'{name}'}</code>
            <code>{'{width}'}</code>
            <code>{'{height}'}</code>
            <code>{'{ext}'}</code>
          </p>
        </div>

        <div className="actions">
          <button
            type="button"
            onClick={handleResize}
            disabled={!canResize}
          >
            {isProcessing ? '処理中…' : 'リサイズ開始'}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={!canDownload}
          >
            ZIPでダウンロード
          </button>
        </div>

        {errorMessage && <p className="error">{errorMessage}</p>}
      </section>

      <section className="preview">
        {resizedImages.length > 0 ? (
          <>
            <h2>リサイズ結果</h2>
            <ul>
              {resizedImages.map(({ fileName, url, width, height }, index) => (
                <li key={`${fileName}-${index}`}>
                  <figure>
                    <img
                      src={url}
                      alt={fileName}
                      loading="lazy"
                    />
                    <figcaption>
                      <span className="filename">{fileName}</span>
                      <span className="dimensions">
                        {width} × {height}px
                      </span>
                    </figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="placeholder">リサイズ結果はここに表示されます。</p>
        )}
      </section>
    </div>
  )
}

export default App
