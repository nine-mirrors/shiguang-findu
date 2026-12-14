/**
 * 统一处理后端返回的多种包裹结构：
 * - 直接返回数组
 * - { list: [] } / { items: [] } / { data: [] }
 * - { data: { list: [] } }
 */
export function getPayload(res) {
  if (Array.isArray(res)) return res
  if (res && typeof res === 'object' && res.data !== undefined && res.data !== null) {
    if (Array.isArray(res.data)) return res
    if (typeof res.data === 'object') return res.data
  }

  return res ?? {}
}

export function normalizeList(res) {
  const payload = getPayload(res)
  const list = payload?.list || payload?.data || payload?.items || payload || []

  return Array.isArray(list) ? list : []
}

const readNumber = value => {
  if (value === undefined || value === null || value === '') return null
  const number = Number(value)

  return Number.isFinite(number) ? number : null
}

/**
 * 归一化分页列表。
 * 后端返回 total / pagination.total / meta.total 时视为服务端分页，
 * 否则返回完整数组，由调用方继续做前端分页兜底。
 */
export function normalizePagedList(res, fallbackPage = 1, fallbackPageSize = 10) {
  const payload = getPayload(res)
  const list = normalizeList(res)
  const total = [
    res?.total,
    res?.total_count,
    res?.pagination?.total,
    res?.meta?.total,
    payload?.total,
    payload?.total_count,
    payload?.pagination?.total,
    payload?.meta?.total
  ].reduce((found, value) => (found === null ? readNumber(value) : found), null)

  const page = readNumber(payload?.page ?? payload?.current_page ?? payload?.pagination?.page ?? res?.page)
  const pageSize = readNumber(payload?.page_size ?? payload?.per_page ?? payload?.pagination?.page_size ?? res?.page_size)

  return {
    list,
    total: total === null ? list.length : total,
    serverPaged: total !== null,
    page: page ?? fallbackPage,
    pageSize: pageSize ?? fallbackPageSize
  }
}

export function normalizeItems(res) {
  return normalizeList(res)
}

export function normalizeItem(res) {
  const payload = getPayload(res)

  return payload?.item || payload || null
}

export function normalizeFavorites(res) {
  return normalizeList(res)
}

export function normalizeFavoriteItems(list) {
  return list
    .map(item => item.item || item.lost_found_item || item.lostFoundItem || item)
    .filter(item => item && item.id)
}

export function normalizeFavoriteIds(list) {
  return list
    .map(item => {
      if (typeof item !== 'object' || item === null) return String(item)

      return String(
        item.item_id ||
        item.itemId ||
        item.lost_found_item_id ||
        item.lostFoundItemId ||
        item.item?.id ||
        item.lost_found_item?.id ||
        item.lostFoundItem?.id ||
        item.id ||
        ''
      )
    })
    .filter(Boolean)
}

export function normalizeCategories(res) {
  return normalizeList(res).map(item => {
    if (typeof item === 'string') {
      return {
        id: item,
        name: item,
        icon: ''
      }
    }

    return {
      id: item.id,
      name: item.name,
      icon: item.icon || '',
      sort: item.sort ?? 0
    }
  })
}

export function normalizeNotifications(res) {
  return normalizeList(res)
}

export function normalizeUserPayload(res) {
  const payload = getPayload(res)

  return payload?.user || payload
}

export function normalizeAuthPayload(res) {
  const payload = getPayload(res)

  return {
    token: payload?.token || '',
    user: payload?.user || null
  }
}

export function normalizeVerification(res) {
  return getPayload(res) || {}
}

export function normalizeDashboard(res) {
  const payload = getPayload(res) || {}

  // 适配后端可能返回的多种字段名
  return {
    total: payload.total || payload['信息总数'] || payload.item_total || 0,
    pending: payload.pending || payload['待审核'] || payload.item_pending || payload.items_pending || 0,
    retained: payload.retained || payload['已关闭'] || payload.storage_retained || payload.retained_count || 0,
    blacklist: payload.blacklist || payload.risk_users || payload.blacklist_count || payload.risk_count || payload['风险用户'] || payload['黑名单'] || 0,
    claimPending: payload.claimPending || payload.claim_pending || payload.claims_pending || payload['认领待核验'] || 0,
    todos: payload.todos || payload.admin_todos || payload.today_todos || [],
    retainedItems: payload.retainedItems || payload.retained_items || payload.storage_items || [],
    locations: payload.locations || payload.hot_locations || payload.hotLocations || []
  }
}
