import { describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  post: vi.fn(),
  put: vi.fn()
}))

vi.mock('@/api/request', () => ({
  default: {
    post: mocks.post,
    put: mocks.put
  }
}))

import { createItemApi, updateItemApi } from '@/api/item'
import { createPublishForm, DEFAULT_VISIBILITY, VISIBILITY_OPTIONS } from '@/constants/publish'

describe('publish form contract', () => {
  it('defaults visibility to public and exposes the three requirement values', () => {
    const form = createPublishForm()

    expect(form.visibility).toBe(DEFAULT_VISIBILITY)
    expect(VISIBILITY_OPTIONS.map(option => option.value)).toEqual(['public', 'matched', 'admin_only'])
  })

  it('always sends visibility when creating an item', () => {
    const form = createPublishForm()

    createItemApi({
      ...form,
      name: '黑色耳机',
      categoryId: 1,
      location: '图书馆',
      happenTime: '2026-12-01 10:00:00',
      description: '黑色入耳式耳机，充电盒有划痕',
      contact: '13800000000'
    })

    expect(mocks.post).toHaveBeenCalledWith(
      '/api/lost-found/items',
      expect.objectContaining({
        name: '黑色耳机',
        visibility: 'public'
      })
    )
  })

  it('sends visibility when editing an item', () => {
    const form = createPublishForm()

    updateItemApi(1001, { ...form, visibility: 'matched' })

    expect(mocks.put).toHaveBeenCalledWith(
      '/api/lost-found/items/1001',
      expect.objectContaining({ visibility: 'matched' })
    )
  })
})
