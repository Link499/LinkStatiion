import { getDataSource } from '../index'
import { Account } from '../entities/Account'
import { Product } from '../entities/Product'
import { OperationLog } from '../entities/Log'
import CryptoJS from 'crypto-js'
import log from 'electron-log'

// 加密密钥（建议生产环境使用更安全的方案）
const ENCRYPTION_KEY = 'o2o-inventory-helper-secret-key'

/**
 * 密码加密
 */
function encrypt(text: string): string {
  return CryptoJS.AES.encrypt(text, ENCRYPTION_KEY).toString()
}

/**
 * 密码解密
 */
function decrypt(text: string): string {
  const bytes = CryptoJS.AES.decrypt(text, ENCRYPTION_KEY)
  return bytes.toString(CryptoJS.enc.Utf8)
}

/**
 * 账号服务
 */
export const AccountService = {
  /**
   * 获取所有账号
   */
  async list(): Promise<Account[]> {
    const repo = getDataSource().getRepository(Account)
    const accounts = await repo.find({
      order: { createdAt: 'DESC' }
    })
    // 返回时隐藏密码
    return accounts.map(a => ({
      ...a,
      password: undefined
    }))
  },

  /**
   * 根据平台获取账号
   */
  async getByPlatform(platform: string): Promise<Account | null> {
    const repo = getDataSource().getRepository(Account)
    const account = await repo.findOne({
      where: { platform, isActive: true }
    })
    if (account) {
      // 解密密码
      account.password = decrypt(account.password)
    }
    return account
  },

  /**
   * 保存账号
   */
  async save(account: Partial<Account>): Promise<Account> {
    const repo = getDataSource().getRepository(Account)
    
    // 如果有密码，进行加密
    if (account.password) {
      account.password = encrypt(account.password)
    }
    
    const entity = repo.create(account)
    return await repo.save(entity)
  },

  /**
   * 删除账号
   */
  async delete(id: number): Promise<boolean> {
    const repo = getDataSource().getRepository(Account)
    const result = await repo.delete(id)
    return (result.affected ?? 0) > 0
  },

  /**
   * 更新账号
   */
  async update(id: number, data: Partial<Account>): Promise<Account | null> {
    const repo = getDataSource().getRepository(Account)
    const account = await repo.findOne({ where: { id } })
    
    if (!account) return null
    
    if (data.password) {
      data.password = encrypt(data.password)
    }
    
    Object.assign(account, data)
    return await repo.save(account)
  }
}

/**
 * 产品服务
 */
export const ProductService = {
  /**
   * 获取所有产品
   */
  async list(): Promise<Product[]> {
    const repo = getDataSource().getRepository(Product)
    return await repo.find({
      order: { category: 'ASC', code: 'ASC' }
    })
  },

  /**
   * 根据编码获取产品
   */
  async getById(code: string): Promise<Product | null> {
    const repo = getDataSource().getRepository(Product)
    return await repo.findOne({ where: { code } })
  },

  /**
   * 更新产品
   */
  async update(product: Partial<Product>): Promise<Product | null> {
    const repo = getDataSource().getRepository(Product)
    const existing = await repo.findOne({ where: { code: product.code } })
    
    if (!existing) return null
    
    Object.assign(existing, product)
    return await repo.save(existing)
  },

  /**
   * 获取重点产品
   */
  async getKeyProducts(): Promise<Product[]> {
    const repo = getDataSource().getRepository(Product)
    return await repo.find({
      where: { isKeyProduct: true },
      order: { code: 'ASC' }
    })
  },

  /**
   * 根据分类获取产品
   */
  async getByCategory(category: string): Promise<Product[]> {
    const repo = getDataSource().getRepository(Product)
    return await repo.find({
      where: { category },
      order: { code: 'ASC' }
    })
  }
}

/**
 * 日志服务
 */
export const LogService = {
  /**
   * 创建日志
   */
  async create(logEntry: Partial<OperationLog>): Promise<OperationLog> {
    const repo = getDataSource().getRepository(OperationLog)
    const entity = repo.create(logEntry)
    return await repo.save(entity)
  },

  /**
   * 获取最近日志
   */
  async list(limit = 50): Promise<OperationLog[]> {
    const repo = getDataSource().getRepository(OperationLog)
    return await repo.find({
      order: { createdAt: 'DESC' },
      take: limit
    })
  },

  /**
   * 清空日志
   */
  async clear(): Promise<boolean> {
    const repo = getDataSource().getRepository(OperationLog)
    await repo.clear()
    return true
  },

  /**
   * 获取产品的操作历史
   */
  async getProductHistory(productId: string, limit = 20): Promise<OperationLog[]> {
    const repo = getDataSource().getRepository(OperationLog)
    return await repo.find({
      where: { productId },
      order: { createdAt: 'DESC' },
      take: limit
    })
  },

  /**
   * 获取平台操作统计
   */
  async getPlatformStats(platforms: string[]): Promise<Record<string, { success: number; failed: number }>> {
    const repo = getDataSource().getRepository(OperationLog)
    const stats: Record<string, { success: number; failed: number }> = {}
    
    for (const platform of platforms) {
      const successCount = await repo.count({
        where: { platforms: platform, status: 'success' }
      })
      const failedCount = await repo.count({
        where: { platforms: platform, status: 'failed' }
      })
      stats[platform] = { success: successCount, failed: failedCount }
    }
    
    return stats
  }
}
