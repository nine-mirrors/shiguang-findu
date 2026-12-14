import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  clearAuth: vi.fn(),
  push: vi.fn(),
  error: vi.fn()
}))

vi.mock('@/stores/user', () => ({
  useUserStore: () => ({ clearAuth: mocks.clearAuth })
}))

vi.mock('@/router', () => ({
  default: { push: mocks.push }
}))

vi.mock('element-plus', () => ({
  ElMessage: { error: mocks.error }
}))

import request from '@/api/request'
import { storage } from '@/utils/storage'

const rejectHandler = request.interceptors.response.handlers[0].rejected

const makeError = (overrides = {}) => ({
  config: { url: '/api/user/profile' },
  message: 'Request failed with status code 401',
  ...overrides
})

describe('request response interceptor', () => {
  beforeEach(() => {
    localStorage.clear()
    window.history.pushState({}, '', '/profile')
  })

  it('clears localStorage and Pinia state on 401 then redirects to login', async () => {
    storage.set('token', 'expired-token')
    storage.set('user', { id: 1 })

    const error = makeError({
      response: { status: 401, data: { message: 'Unauthenticated' } }
    })

    await rejectHandler(error).catch(() => {})

    expect(storage.get('token', '')).toBe('')
    expect(storage.get('user', null)).toBeNull()
    expect(mocks.clearAuth).toHaveBeenCalledTimes(1)
    expect(mocks.push).toHaveBeenCalledWith('/login?redirect=%2Fprofile')
  })

  it('does not clear auth for failed login requests', async () => {
    storage.set('token', 'still-valid')

    const error = makeError({
      config: { url: '/api/auth/login' },
      response: { status: 401, data: { message: '账号或密码错误' } }
    })

    await rejectHandler(error).catch(() => {})

    expect(storage.get('token', '')).toBe('still-valid')
    expect(mocks.clearAuth).not.toHaveBeenCalled()
    expect(mocks.push).not.toHaveBeenCalled()
  })

  it('redirects to the network error page when there is no response', async () => {
    const error = makeError({
      message: 'Network Error',
      response: undefined
    })

    await rejectHandler(error).catch(() => {})

    expect(mocks.push).toHaveBeenCalledWith('/network-error')
  })
})
