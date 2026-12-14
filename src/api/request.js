import axios from 'axios'
import { ElMessage } from 'element-plus'
import { storage } from '@/utils/storage'
import { useUserStore } from '@/stores/user'
import router from '@/router'

const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
  timeout: 15000,
  headers: {
    Accept: 'application/json'
  }
})

const isNetworkError = error => {
  return !error.response || error.code === 'ECONNABORTED' || error.message.includes('Network Error') || error.message.includes('timeout')
}

const normalizeUrl = url => {
  return String(url || '').split('?')[0]
}

const getValidationMessage = data => {
  const validation = data?.errors || data?.data
  const firstField = validation && Object.keys(validation)[0]

  if (!firstField) return ''

  const value = validation[firstField]

  if (Array.isArray(value)) return value[0]
  if (typeof value === 'string') return value

  return ''
}

const redirectToLogin = () => {
  const currentPath = window.location.pathname + window.location.search

  if (window.location.pathname === '/login') return

  router.push(`/login?redirect=${encodeURIComponent(currentPath)}`)
}

const redirectToForbidden = () => {
  if (window.location.pathname === '/403') return

  window.location.href = '/403'
}

const clearAuthState = () => {
  storage.remove('token')
  storage.remove('user')

  try {
    useUserStore().clearAuth()
  } catch {
    // Pinia 尚未初始化时只清理本地存储
  }
}

request.interceptors.request.use(
  config => {
    const token = storage.get('token', '')

    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    return config
  },
  error => {
    return Promise.reject(error)
  }
)

request.interceptors.response.use(
  response => {
    if (response.config.responseType === 'blob') {
      return response.data
    }

    return response.data
  },
  async error => {
    if (axios.isCancel(error)) {
      return Promise.reject(error)
    }

    const status = error.response?.status
    const responseData = error.response?.data

    const validationMessage = getValidationMessage(responseData)
    const message = validationMessage || responseData?.message || error.message || '请求失败'

    if (isNetworkError(error)) {
      if (window.location.pathname !== '/network-error') {
        router.push('/network-error')
      }
      return Promise.reject(error)
    } else if (status === 401) {
      const url = normalizeUrl(error.config?.url)
      const isAuthRequest = url === '/api/auth/login' || url === '/api/auth/register' || url.startsWith('/api/auth/')

      if (!isAuthRequest) {
        await clearAuthState()
        ElMessage.error('登录状态已失效，请重新登录')
        redirectToLogin()
      } else {
        ElMessage.error(message || '账号或密码错误')
      }
    } else if (status === 403) {
      const isBlocked = responseData?.code === 'user_blocked' || responseData?.blocked === true || (message && message.includes('限制'))

      if (isBlocked) {
        ElMessage.error(message || '当前账号已被限制，请联系管理员')
      } else {
        ElMessage.error('当前账号没有操作权限')
        redirectToForbidden()
      }
    } else if (status === 404) {
      ElMessage.error('接口不存在，请检查请求地址')
    } else if (status === 422) {
      ElMessage.error(message || '表单校验失败')
    } else if (status >= 500) {
      ElMessage.error('服务器异常，请稍后再试')
    } else {
      ElMessage.error(message)
    }

    return Promise.reject(error)
  }
)

export default request