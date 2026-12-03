// Runs in the browser before an owner's photo is uploaded. Phone photos are
// often huge and store their rotation in EXIF data instead of in the pixels,
// so they can show up sideways. Drawing the photo onto a canvas applies that
// rotation for real, shrinks it to at most MAX_SIDE pixels and saves it as a
// JPEG, which also drops EXIF data such as GPS location. If anything fails,
// the original file is sent and the server still straightens and resizes it.

const MAX_SIDE = 2000

export async function preparePhotoForUpload(file: File): Promise<File> {
  try {
    if (typeof createImageBitmap !== 'function') return file
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
    const w = Math.round(bitmap.width * scale)
    const h = Math.round(bitmap.height * scale)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    ctx.fillStyle = '#ffffff' // transparent PNGs get a white background, not black
    ctx.fillRect(0, 0, w, h)
    ctx.drawImage(bitmap, 0, 0, w, h)
    bitmap.close()
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.88))
    if (!blob) return file
    const name = file.name.replace(/\.[^.]+$/, '') + '.jpg'
    return new File([blob], name, { type: 'image/jpeg' })
  } catch {
    return file
  }
}
