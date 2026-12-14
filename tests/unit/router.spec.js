import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import router from '@/router'

describe('router guard and critical routes', () => {
  beforeEach(async () => {
    localStorage.clear()
    setActivePinia(createPinia())

    if (router.currentRoute.value.path !== '/') {
      await router.replace('/').catch(() => {})
    }
  })

  it('redirects unauthenticated users away from protected pages', async () => {
    await router.push('/publish')

    expect(router.currentRoute.value.path).toBe('/login')
    expect(router.currentRoute.value.query.redirect).toBe('/publish')
  })

  it('registers the network error page used by the request layer', async () => {
    await router.push('/network-error')

    expect(router.currentRoute.value.name).toBe('NetworkError')
  })
})
