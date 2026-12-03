import { createHash } from 'crypto'

// Signed upload to Cloudinary. `file` can be a File/Blob.
// Extra params (e.g. public_id, overwrite) are included in the signature.
export async function uploadToCloudinary(
  file: Blob,
  folder: string,
  extra: Record<string, string> = {},
): Promise<string> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME
  const apiKey    = process.env.CLOUDINARY_API_KEY
  const apiSecret = process.env.CLOUDINARY_API_SECRET
  if (!cloudName || !apiKey || !apiSecret) throw new Error('Cloudinary credentials not set')

  const timestamp = String(Math.round(Date.now() / 1000))
  const params: Record<string, string> = { ...extra, folder, timestamp }
  const toSign = Object.keys(params).sort().map(k => `${k}=${params[k]}`).join('&')
  const signature = createHash('sha256').update(toSign + apiSecret).digest('hex')

  const fd = new FormData()
  fd.append('file', file)
  fd.append('api_key', apiKey)
  fd.append('signature', signature)
  for (const [k, v] of Object.entries(params)) fd.append(k, v)

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    { method: 'POST', body: fd },
  )
  if (!res.ok) throw new Error(`Cloudinary error: ${res.status} ${res.statusText}`)
  const data = await res.json()
  return data.secure_url as string
}
