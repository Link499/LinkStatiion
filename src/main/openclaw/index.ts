import { chromium, Browser, Page } from 'playwright'
import log from 'electron-log'
import { JdPlatform } from './platforms/jd'
import { MeituanPlatform } from './platforms/meituan'
import { DouyinPlatform } from './platforms/douyin'
import { ElePlatform } from './platforms/ele'
import { InventoryStatus, EngineConfig, IPlatform } from './types'

/**
 * OpenClaw 引擎 - 核心自动化引擎
 * 负责管理浏览器实例和各平台自动化操作
 */
export class OpenClawEngine {
  private browser: Browser | null = null
  private platforms: Map<string, IPlatform> = new Map()
  private config: EngineConfig

  constructor() {
    // 默认配置
    this.config = {
      browser: {
        headless: false,  // MVP阶段用有头模式，方便调试
        slowMo: 100,      // 放慢操作速度，防反爬
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      },
      retryTimes: 3,
      retryDelay: 2000,
      randomDelay: true,
      maxDelay: 5000
    }

    // 初始化各平台
    this.initPlatforms()
  }

  /**
   * 初始化各平台实现
   */
  private initPlatforms() {
    this.platforms.set('jd', new JdPlatform())
    this.platforms.set('meituan', new MeituanPlatform())
    this.platforms.set('douyin', new DouyinPlatform())
    this.platforms.set('ele', new ElePlatform())
    log.info(`已加载 ${this.platforms.size} 个平台: ${Array.from(this.platforms.keys()).join(', ')}`)
  }

  /**
   * 初始化浏览器实例
   */
  private async initBrowser(): Promise<Browser> {
    if (!this.browser || !this.browser.isConnected()) {
      log.info('初始化浏览器实例...')
      this.browser = await chromium.launch({
        headless: this.config.browser.headless,
        slowMo: this.config.browser.slowMo,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-blink-features=AutomationControlled',  // 隐藏自动化特征
          '--disable-features=IsolateOrigins,site-per-process',
          '--disable-web-security'
        ]
      })

      // 隐藏 webdriver 属性
      const context = await this.browser.newContext({
        userAgent: this.config.browser.userAgent
      })
      
      await context.addInitScript(() => {
        Object.defineProperty(navigator, 'webdriver', { get: () => undefined })
      })
    }
    return this.browser
  }

  /**
   * 获取浏览器上下文
   */
  private async getContext() {
    const browser = await this.initBrowser()
    return browser.newContext({
      userAgent: this.config.browser.userAgent
    })
  }

  /**
   * 添加初始化脚本到页面
   */
  private async setupPage(page: Page) {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'webdriver', { get: () => undefined })
    })
  }

  /**
   * 随机延迟
   */
  private async randomDelay() {
    if (this.config.randomDelay) {
      const delay = Math.random() * this.config.maxDelay
      await new Promise(r => setTimeout(r, delay))
    }
  }

  /**
   * 带重试的操作
   */
  private async withRetry<T>(operation: () => Promise<T>, operationName: string): Promise<T> {
    let lastError: Error | null = null
    
    for (let i = 0; i < this.config.retryTimes; i++) {
      try {
        return await operation()
      } catch (error) {
        lastError = error as Error
        log.warn(`${operationName} 失败 (${i + 1}/${this.config.retryTimes}):`, error)
        
        if (i < this.config.retryTimes - 1) {
          await new Promise(r => setTimeout(r, this.config.retryDelay))
        }
      }
    }
    
    throw lastError
  }

  /**
   * 检查所有平台的库存
   */
  async checkAllInventory(targetPlatform?: string): Promise<InventoryStatus[]> {
    const results: InventoryStatus[] = []
    const platformsToCheck = targetPlatform 
      ? [targetPlatform] 
      : Array.from(this.platforms.keys())

    log.info(`开始检查 ${platformsToCheck.length} 个平台的库存`)

    for (const platformCode of platformsToCheck) {
      const platform = this.platforms.get(platformCode)
      if (!platform) {
        log.warn(`平台 ${platformCode} 未找到，跳过`)
        continue
      }

      try {
        log.info(`检查 ${platform.config.name} 平台库存...`)
        const context = await this.getContext()
        const page = await context.newPage()
        await this.setupPage(page)

        const status = await this.withRetry(
          () => platform.checkInventory(page),
          `${platform.config.name} 库存检查`
        )
        
        results.push(...status)
        log.info(`${platform.config.name} 检查完成: ${status.length} 条记录`)

        await page.close()
        await context.close()
        await this.randomDelay()
        
      } catch (error) {
        log.error(`${platform.config.name} 库存检查失败:`, error)
        results.push({
          productId: '',
          productName: '',
          platform: platformCode,
          quantity: 0,
          status: 'error',
          lastUpdate: new Date(),
          errorMsg: String(error)
        })
      }
    }

    return results
  }

  /**
   * 设置单个产品库存
   */
  async setInventory(
    productCode: string, 
    quantity: number, 
    platforms?: string[]
  ): Promise<Record<string, 'success' | 'failed' | 'error'>> {
    const results: Record<string, 'success' | 'failed' | 'error'> = {}
    const platformsToUpdate = platforms || Array.from(this.platforms.keys())

    log.info(`开始设置产品 ${productCode} 的库存 (数量: ${quantity})`)

    for (const platformCode of platformsToUpdate) {
      const platform = this.platforms.get(platformCode)
      if (!platform) {
        log.warn(`平台 ${platformCode} 未找到，跳过`)
        results[platformCode] = 'error'
        continue
      }

      try {
        log.info(`设置 ${platform.config.name} 平台产品 ${productCode} 的库存...`)
        const context = await this.getContext()
        const page = await context.newPage()
        await this.setupPage(page)

        const success = await this.withRetry(
          () => platform.setInventory(page, productCode, quantity),
          `${platform.config.name} 库存设置`
        )
        
        results[platformCode] = success ? 'success' : 'failed'
        log.info(`${platform.config.name} 设置 ${productCode} 库存: ${success ? '成功' : '失败'}`)

        await platform.logout(page)
        await page.close()
        await context.close()
        await this.randomDelay()
        
      } catch (error) {
        log.error(`${platform.config.name} 设置 ${productCode} 库存失败:`, error)
        results[platformCode] = 'error'
      }
    }

    return results
  }

  /**
   * 测试平台连接
   */
  async testPlatform(platformCode: string): Promise<{ success: boolean; message: string }> {
    const platform = this.platforms.get(platformCode)
    if (!platform) {
      return { success: false, message: `平台 ${platformCode} 未找到` }
    }

    try {
      const context = await this.getContext()
      const page = await context.newPage()
      await this.setupPage(page)

      const success = await this.withRetry(
        () => platform.login(page),
        `${platform.config.name} 登录测试`
      )

      await platform.logout(page)
      await page.close()
      await context.close()

      return { success, message: success ? '登录成功' : '登录失败' }
    } catch (error) {
      return { success: false, message: String(error) }
    }
  }

  /**
   * 关闭浏览器
   */
  async close() {
    if (this.browser) {
      log.info('关闭浏览器...')
      await this.browser.close()
      this.browser = null
    }
  }
}
