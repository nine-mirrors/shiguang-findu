const pick = (map, key, fallback) => map[key] ?? fallback

export const AUDIT_STATUS_TEXT = {
  approved: '已通过',
  rejected: '已拒绝',
  pending: '待审核'
}

export const AUDIT_STATUS_TYPE = {
  approved: 'success',
  rejected: 'danger',
  pending: 'warning'
}

export const CLAIM_STATUS_TEXT = {
  approved: '待交接',
  handover_pending: '待交接',
  completed: '已完成',
  rejected: '已拒绝',
  wrong_return_pending: '归还待审核',
  pending: '待核验'
}

export const CLAIM_STATUS_TYPE = {
  approved: 'success',
  handover_pending: 'success',
  completed: 'success',
  rejected: 'danger',
  wrong_return_pending: 'warning',
  pending: 'warning'
}

export const CLAIM_TYPE_TEXT = {
  claim: '认领申请',
  wrong_return: '领错归还',
  clue: '线索提交'
}

export const CLAIM_METHOD_TEXT = {
  offline: '线下领取',
  delivery: '邮寄申请'
}

export const CLAIM_METHOD_TYPE = {
  offline: 'success',
  delivery: 'warning'
}

export const ITEM_STATUS_TEXT = {
  done: '已完成',
  completed: '已完成',
  closed: '已完成',
  claiming: '认领中',
  open: '进行中'
}

export const DISPOSAL_STATUS_TEXT = {
  transferred: '已移交',
  near_expired: '临近到期',
  overdue: '已滞留',
  normal: '正常保管'
}

export const DISPOSAL_STATUS_TONE = {
  transferred: 'green',
  near_expired: 'orange',
  overdue: 'red',
  normal: 'blue'
}

export const BLACKLIST_STATUS_TEXT = {
  inactive: '已解除',
  expired: '已过期',
  active: '限制中'
}

export const BLACKLIST_STATUS_TYPE = {
  inactive: 'info',
  expired: 'warning',
  active: 'danger'
}

export const VERIFY_STATUS_TEXT = {
  approved: '已通过',
  rejected: '已驳回',
  pending: '待审核'
}

export const VERIFY_STATUS_TYPE = {
  approved: 'success',
  rejected: 'danger',
  pending: 'warning'
}

export const LIMIT_TYPE_TEXT = {
  publish: '限制发布',
  claim: '限制认领',
  all: '限制全部'
}

export const auditStatusText = status => pick(AUDIT_STATUS_TEXT, status, '待审核')
export const auditStatusType = status => pick(AUDIT_STATUS_TYPE, status, 'warning')

export const claimStatusText = status => pick(CLAIM_STATUS_TEXT, status, '待核验')
export const claimStatusType = status => pick(CLAIM_STATUS_TYPE, status, 'warning')
export const claimTypeText = type => pick(CLAIM_TYPE_TEXT, type, '认领申请')
export const claimMethodText = method => pick(CLAIM_METHOD_TEXT, method, '线下领取')
export const claimMethodType = method => pick(CLAIM_METHOD_TYPE, method, 'success')

export const itemStatusText = (status, type = 'lost') => {
  if (['done', 'completed'].includes(status)) return type === 'lost' ? '已找回' : '已认领'
  if (status === 'closed') return '已关闭'
  if (status === 'claiming') return '认领中'

  return type === 'lost' ? '寻找中' : '待认领'
}

export const myItemStatusText = status => {
  if (['done', 'completed', 'closed'].includes(status)) return '已完成'
  if (status === 'claiming') return '认领中'

  return '进行中'
}

export const myItemStatusType = status => {
  return ['done', 'completed', 'closed'].includes(status) ? 'success' : 'warning'
}

export const disposalStatusText = status => pick(DISPOSAL_STATUS_TEXT, status, '正常保管')
export const disposalStatusTone = status => pick(DISPOSAL_STATUS_TONE, status, 'blue')
export const blacklistStatusText = status => pick(BLACKLIST_STATUS_TEXT, status, '限制中')
export const blacklistStatusType = status => pick(BLACKLIST_STATUS_TYPE, status, 'danger')
export const verifyStatusText = status => pick(VERIFY_STATUS_TEXT, status, '待审核')
export const verifyStatusType = status => pick(VERIFY_STATUS_TYPE, status, 'warning')
export const limitTypeText = type => pick(LIMIT_TYPE_TEXT, type, '限制全部')
