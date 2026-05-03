import { Page } from 'playwright'

/**
 * 库存状态
 */
export interface InventoryStatus {
  productId: string
  productName: string
  platform: string
  quantity: number
  status: 'online' | 'offline' | 'error'
  lastUpdate: Date
  errorMsg?: string
}

/**
 * 平台配置
 */
export interface PlatformConfig {
  name: string
  code: string
  loginUrl: string
  dashboardUrl: string
  productListUrl: string
}

/**
 * 操作结果
 */
export interface OperationResult {
  success: boolean
  message?: string
  data?: any
}

/**
 * 平台基类接口
 */
export interface IPlatform {
  readonly config: PlatformConfig
  login(page: Page): Promise<boolean>
  checkInventory(page: Page): Promise<InventoryStatus[]>
  setInventory(page: Page, productCode: string, quantity: number): Promise<boolean>
  logout(page: Page): Promise<void>
}

/**
 * 浏览器配置
 */
export interface BrowserConfig {
  headless: boolean
  slowMo: number
  userAgent?: string
}

/**
 * 引擎配置
 */
export interface EngineConfig {
  browser: BrowserConfig
  retryTimes: number
  retryDelay: number
  randomDelay: boolean
  maxDelay: number
}

/**
 * 账号信息
 */
export interface AccountInfo {
  id: number
  platform: string
  username: string
  password: string
  isActive: boolean
}

/**
 * 产品信息
 */
export interface ProductInfo {
  id: string
  code: string
  name: string
  category?: string
  price?: number
  unit?: string
}

/**
 * 日志条目
 */
export interface LogEntry {
  id?: number
  action: string
  productId?: string
  quantity?: number
  platforms?: string
  result?: string
  status: 'success' | 'failed' | 'partial'
  createdAt?: Date
}
