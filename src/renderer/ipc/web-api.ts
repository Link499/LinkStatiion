/**
 * Web 模拟 API
 * 用于在没有 Electron 的浏览器环境中预览
 */

interface MockAccount {
  id: number
  platform: string
  username: string
  remark?: string
  isActive: boolean
}

interface MockProduct {
  code: string
  name: string
  category: string
  price: number
  unit: string
  isKeyProduct?: boolean
}

interface MockLog {
  id: number
  action: string
  productId?: string
  quantity?: number
  platforms?: string
  result?: string
  status: string
  createdAt: string
}

// 模拟数据
const mockAccounts: MockAccount[] = [
  { id: 1, platform: 'jd', username: 'jd_***@example.com', remark: '测试账号', isActive: true }
]

const mockProducts: MockProduct[] = [
  { code: 'P001', name: '珍珠奶茶', category: '奶茶', price: 18, unit: '杯', isKeyProduct: true },
  { code: 'P002', name: '椰果奶茶', category: '奶茶', price: 18, unit: '杯', isKeyProduct: true },
  { code: 'P003', name: '波霸奶茶', category: '奶茶', price: 20, unit: '杯', isKeyProduct: true },
  { code: 'P004', name: '芋泥波波', category: '奶茶', price: 22, unit: '杯', isKeyProduct: true },
  { code: 'P005', name: '杨枝甘露', category: '果茶', price: 24, unit: '杯', isKeyProduct: true },
  { code: 'P006', name: '柠檬水', category: '果茶', price: 15, unit: '杯' },
  { code: 'P007', name: '百香果茶', category: '果茶', price: 18, unit: '杯' },
  { code: 'P008', name: '葡萄多多的', category: '果茶', price: 22, unit: '杯', isKeyProduct: true },
  { code: 'P009', name: '抹茶拿铁', category: '特调', price: 22, unit: '杯' },
  { code: 'P010', name: '红豆奶茶', category: '奶茶', price: 18, unit: '杯' },
  { code: 'P011', name: '燕麦奶茶', category: '奶茶', price: 20, unit: '杯' },
  { code: 'P012', name: '芋泥啵啵', category: '奶茶', price: 24, unit: '杯', isKeyProduct: true },
  { code: 'P013', name: '茉莉奶绿', category: '奶茶', price: 18, unit: '杯' },
  { code: 'P014', name: '烧仙草奶茶', category: '奶茶', price: 22, unit: '杯' },
  { code: 'P015', name: '芒果冰沙', category: '冰沙', price: 20, unit: '杯' },
  { code: 'P016', name: '草莓冰沙', category: '冰沙', price: 20, unit: '杯' },
  { code: 'P017', name: '芝芝莓莓', category: '水果茶', price: 28, unit: '杯', isKeyProduct: true },
  { code: 'P018', name: '多肉葡萄', category: '水果茶', price: 26, unit: '杯', isKeyProduct: true }
]

let mockLogs: MockLog[] = []
let logIdCounter = 1

// 模拟延迟
function delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

// Web API 实现
export const webAPI = {
  account: {
    list: async (): Promise<MockAccount[]> => {
      await delay(50)
      return [...mockAccounts]
    },
    save: async (account: Partial<MockAccount>): Promise<MockAccount> => {
      await delay(100)
      if (account.id) {
        const index = mockAccounts.findIndex(a => a.id === account.id)
        if (index >= 0) {
          mockAccounts[index] = { ...mockAccounts[index], ...account } as MockAccount
          return mockAccounts[index]
        }
      }
      const newAccount: MockAccount = {
        id: Date.now(),
        platform: account.platform || 'jd',
        username: account.username || '',
        remark: account.remark,
        isActive: account.isActive !== false
      }
      mockAccounts.push(newAccount)
      return newAccount
    },
    delete: async (id: number): Promise<boolean> => {
      await delay(50)
      const index = mockAccounts.findIndex(a => a.id === id)
      if (index >= 0) {
        mockAccounts.splice(index, 1)
        return true
      }
      return false
    },
    test: async (platform: string): Promise<{ success: boolean; message: string }> => {
      await delay(500)
      return { success: true, message: 'Web预览模式下无法测试真实登录' }
    }
  },

  inventory: {
    check: async (platform?: string): Promise<any[]> => {
      await delay(100)  // 缩短延迟
      const results: any[] = []
      const platforms = platform ? [platform] : ['jd', 'meituan', 'douyin', 'ele']
      for (const product of mockProducts) {
        for (const p of platforms) {
          results.push({
            productId: product.code,
            productName: product.name,
            platform: p,
            quantity: Math.floor(Math.random() * 100),
            status: Math.random() > 0.2 ? 'online' : 'offline',
            lastUpdate: new Date()
          })
        }
      }
      return results
    },
    set: async (productId: string, quantity: number, platforms?: string[]): Promise<Record<string, string>> => {
      await delay(200)  // 缩短延迟
      const result: Record<string, string> = {}
      const targetPlatforms = platforms || ['jd', 'meituan', 'douyin', 'ele']
      for (const p of targetPlatforms) {
        result[p] = Math.random() > 0.1 ? 'success' : 'failed'
      }
      
      // 添加日志
      mockLogs.unshift({
        id: logIdCounter++,
        action: 'SET_INVENTORY',
        productId,
        quantity,
        platforms: targetPlatforms.join(','),
        result: JSON.stringify(result),
        status: Object.values(result).every(v => v === 'success') ? 'success' : 'partial',
        createdAt: new Date().toISOString()
      })
      
      return result
    },
    batchSet: async (productIds: string[], quantity: number, platforms?: string[]): Promise<any[]> => {
      await delay(500)  // 缩短延迟
      const results: any[] = []
      for (const productId of productIds) {
        results.push({
          productId,
          result: { jd: 'success', meituan: 'success', douyin: 'success', ele: 'success' },
          success: true
        })
        
        mockLogs.unshift({
          id: logIdCounter++,
          action: 'BATCH_SET_INVENTORY',
          productId,
          quantity,
          platforms: (platforms || ['jd', 'meituan', 'douyin', 'ele']).join(','),
          result: 'success',
          status: 'success',
          createdAt: new Date().toISOString()
        })
      }
      return results
    }
  },

  log: {
    list: async (limit = 50): Promise<MockLog[]> => {
      await delay(50)
      return mockLogs.slice(0, limit)
    },
    clear: async (): Promise<boolean> => {
      await delay(50)
      mockLogs = []
      return true
    }
  },

  product: {
    list: async (): Promise<MockProduct[]> => {
      await delay(50)
      return [...mockProducts]
    },
    get: async (code: string): Promise<MockProduct | null> => {
      await delay(50)
      return mockProducts.find(p => p.code === code) || null
    },
    update: async (product: Partial<MockProduct>): Promise<MockProduct | null> => {
      await delay(50)
      const index = mockProducts.findIndex(p => p.code === product.code)
      if (index >= 0) {
        mockProducts[index] = { ...mockProducts[index], ...product }
        return mockProducts[index]
      }
      return null
    }
  },

  system: {
    getVersion: async () => ({
      app: '1.0.0-web-preview',
      electron: 'N/A',
      chrome: navigator.userAgent,
      node: 'N/A'
    }),
    openExternal: async (url: string): Promise<boolean> => {
      window.open(url, '_blank')
      return true
    }
  },

  on: () => {},
  off: () => {}
}

export default webAPI
