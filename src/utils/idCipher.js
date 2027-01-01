const KEY = 'upjauvardhak-admin-route-id'
const encode = (value) => {
  const text = String(value)
  let out = ''
  for (let i = 0; i < text.length; i += 1) {
    out += String.fromCharCode(text.charCodeAt(i) ^ KEY.charCodeAt(i % KEY.length))
  }
  return btoa(out).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

const decode = (value) => {
  if (!value) return ''
  try {
    const base64 = String(value).replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
    const bytes = atob(padded)
    let out = ''
    for (let i = 0; i < bytes.length; i += 1) {
      out += String.fromCharCode(bytes.charCodeAt(i) ^ KEY.charCodeAt(i % KEY.length))
    }
    return /^\d+$/.test(out) ? out : ''
  } catch {
    return ''
  }
}

export const encodeId = encode
export const decodeId = decode
