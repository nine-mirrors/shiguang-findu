import { describe, expect, it } from 'vitest'
import { normalizeList, normalizePagedList } from '@/utils/normalizers'
import { resolveStorageUrl } from '@/utils/image'

describe('normalizers', () => {
  it('unwraps common list envelopes', () => {
    expect(normalizeList([{ id: 1 }])).toEqual([{ id: 1 }])
    expect(normalizeList({ list: [{ id: 2 }] })).toEqual([{ id: 2 }])
    expect(normalizeList({ data: { items: [{ id: 3 }] } })).toEqual([{ id: 3 }])
  })

  it('detects server-side pagination when total is returned', () => {
    const paged = normalizePagedList({ list: [{ id: 1 }], total: 42 })

    expect(paged.serverPaged).toBe(true)
    expect(paged.total).toBe(42)
    expect(paged.list).toHaveLength(1)
  })

  it('falls back to client-side pagination for plain arrays', () => {
    const paged = normalizePagedList([{ id: 1 }, { id: 2 }], 2, 5)

    expect(paged.serverPaged).toBe(false)
    expect(paged.total).toBe(2)
    expect(paged.page).toBe(2)
    expect(paged.pageSize).toBe(5)
  })
})

describe('image url resolution', () => {
  it('keeps absolute and data urls unchanged', () => {
    expect(resolveStorageUrl('https://cdn.example.com/a.png')).toBe('https://cdn.example.com/a.png')
    expect(resolveStorageUrl('data:image/png;base64,abc')).toBe('data:image/png;base64,abc')
  })

  it('prefixes relative storage paths', () => {
    expect(resolveStorageUrl('/storage/a.png')).toBe('/storage/a.png')
    expect(resolveStorageUrl('lost-found/a.png')).toBe('/storage/lost-found/a.png')
  })
})
