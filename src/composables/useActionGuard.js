import { ref } from 'vue'

export function useActionGuard() {
  const actionLoading = ref(new Set())

  const getActionKey = (scope, id) => `${scope}:${id || ''}`

  const isActionLoading = (scope, id) => {
    return actionLoading.value.has(getActionKey(scope, id))
  }

  const setActionLoading = (scope, id, value) => {
    const key = getActionKey(scope, id)
    const next = new Set(actionLoading.value)

    if (value) {
      next.add(key)
    } else {
      next.delete(key)
    }

    actionLoading.value = next
  }

  const runAction = async (scope, id, task) => {
    if (isActionLoading(scope, id)) return false

    setActionLoading(scope, id, true)

    try {
      await task()
      return true
    } finally {
      setActionLoading(scope, id, false)
    }
  }

  return {
    actionLoading,
    getActionKey,
    isActionLoading,
    setActionLoading,
    runAction
  }
}
