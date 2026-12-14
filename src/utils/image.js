export function resolveStorageUrl(url) {
  const value = String(url || '').trim()

  if (!value) return ''
  if (/^(https?:)?\/\//.test(value) || value.startsWith('data:') || value.startsWith('blob:')) return value

  const baseURL = import.meta.env.VITE_API_BASE_URL || ''

  if (value.startsWith('/storage/')) return `${baseURL}${value}`
  if (value.startsWith('storage/')) return `${baseURL}/${value}`

  return `${baseURL}/storage/${value.startsWith('/') ? value.slice(1) : value}`
}

export function getItemImageUrl(item) {
  if (!item) return ''

  let url = ''

  if (item.image) {
    url = item.image
  } else if (item.image_url) {
    url = item.image_url
  } else if (Array.isArray(item.images) && item.images.length) {
    const firstImage = item.images[0]

    url = typeof firstImage === 'string'
      ? firstImage
      : firstImage?.image_url || firstImage?.url || firstImage?.path || ''
  }

  return resolveStorageUrl(url)
}
