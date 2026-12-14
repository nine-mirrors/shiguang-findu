export const VISIBILITY_OPTIONS = [
  {
    value: 'public',
    label: '公开',
    desc: '所有登录用户都可在失物大厅看到该信息'
  },
  {
    value: 'matched',
    label: '仅匹配用户',
    desc: '仅系统匹配到的潜在失主或拾得人可见'
  },
  {
    value: 'admin_only',
    label: '仅管理员',
    desc: '仅管理员可见，适合含敏感线索的信息'
  }
]

export const DEFAULT_VISIBILITY = 'public'

export const createPublishForm = () => ({
  type: 'lost',
  name: '',
  categoryId: '',
  categoryName: '',
  location: '',
  happenTime: '',
  description: '',
  contact: '',
  visibility: DEFAULT_VISIBILITY,
  images: [],
  imageFiles: [],
  claimHint: '',
  retentionDays: 30,
  isValuable: false
})
