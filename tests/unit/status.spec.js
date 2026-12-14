import { describe, expect, it } from 'vitest'
import {
  auditStatusText,
  auditStatusType,
  blacklistStatusText,
  claimMethodText,
  claimStatusText,
  claimStatusType,
  claimTypeText,
  disposalStatusText,
  itemStatusText,
  myItemStatusText,
  verifyStatusText
} from '@/constants/status'

describe('status mappings', () => {
  it('maps audit status text and tag type', () => {
    expect(auditStatusText('approved')).toBe('已通过')
    expect(auditStatusText('rejected')).toBe('已拒绝')
    expect(auditStatusText('pending')).toBe('待审核')
    expect(auditStatusType('approved')).toBe('success')
    expect(auditStatusType('rejected')).toBe('danger')
    expect(auditStatusType('pending')).toBe('warning')
  })

  it('maps claim status consistently for list and review pages', () => {
    expect(claimStatusText('approved')).toBe('待交接')
    expect(claimStatusText('handover_pending')).toBe('待交接')
    expect(claimStatusText('completed')).toBe('已完成')
    expect(claimStatusText('wrong_return_pending')).toBe('归还待审核')
    expect(claimStatusText('unexpected')).toBe('待核验')
    expect(claimStatusType('completed')).toBe('success')
    expect(claimStatusType('rejected')).toBe('danger')
  })

  it('maps claim type and pickup method', () => {
    expect(claimTypeText('wrong_return')).toBe('领错归还')
    expect(claimTypeText('clue')).toBe('线索提交')
    expect(claimTypeText('claim')).toBe('认领申请')
    expect(claimMethodText('delivery')).toBe('邮寄申请')
    expect(claimMethodText('offline')).toBe('线下领取')
  })

  it('keeps card and my-posts item status wording distinct', () => {
    expect(itemStatusText('open', 'lost')).toBe('寻找中')
    expect(itemStatusText('open', 'found')).toBe('待认领')
    expect(itemStatusText('done', 'found')).toBe('已认领')
    expect(myItemStatusText('done')).toBe('已完成')
    expect(myItemStatusText('claiming')).toBe('认领中')
  })

  it('maps admin-only status labels', () => {
    expect(disposalStatusText('near_expired')).toBe('临近到期')
    expect(disposalStatusText('unknown')).toBe('正常保管')
    expect(blacklistStatusText('inactive')).toBe('已解除')
    expect(verifyStatusText('rejected')).toBe('已驳回')
  })
})
