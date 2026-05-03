import { Page } from 'playwright'
import log from 'electron-log'
import { IPlatform, PlatformConfig, InventoryStatus } from '../types'
import { AccountService } from '../../database/services'
import path from 'path'
import fs from 'fs'

/**
 * 饿了么平台实现
 */
export class ElePlatform implements IPlatform {
  readonly config: PlatformConfig = {
    name: '饿了么',
    code: 'ele',
    loginUrl: 'https://奶茶商家登录链接-placeholder',
    dashboardUrl: 'https://奶茶商家后台链接-placeholder',
    productListUrl: 'https://奶茶商品管理链接-placeholder'
  }

  /**
   * 登录饿了么商家后台
   */
  async login(page: Page): Promise<boolean> {
    try {
      log.info('开始饿了么登录流程...')
      
      const account = await AccountService.getByPlatform('ele')
      if (!account) {
        throw new Error('未配置饿了么账号，请先在设置中添加')
      }

      // 饿了么商家后台
      await page.goto(this.config.loginUrl, { 
        waitUntil: 'networkidle',
        timeout: 60000 
      })

      const currentUrl = page.url()
      if (!currentUrl.includes('login')) {
        log.info('饿了么已登录')
        return true
      }

      await page.waitForSelector('input[type="text"], input[name="phone"]', { timeout: 10000 })
      await page.fill('input[type="text"], input[name="phone"]', account.username)
      await this.randomWait(500, 1000)

      const passwordInput = await page.$('input[type="password"]')
      if (passwordInput) {
        await passwordInput.fill(account.password)
        await this.randomWait(500, 1000)
      }

      await page.click('button[type="submit"], .login-btn')
      await this.randomWait(2000, 3000)

      const isLoggedIn = !page.url().includes('login')
      log.info(`饿了么登录${isLoggedIn ? '成功' : '失败'}`)
      
      return isLoggedIn

    } catch (error) {
      log.error('饿了么登录失败:', error)
      return false
    }
  }

  /**
   * 检查库存
   */
  async checkInventory(page: Page): Promise<InventoryStatus[]> {
    const results: InventoryStatus[] = []

    try {
      const productList = this.loadProductList()
      
      await page.goto(this.config.productListUrl, { 
        waitUntil: 'networkidle',
        timeout: 60000 
      })

      for (const product of productList) {
        try {
          const searchInput = await page.$('input[placeholder*="商品"], input[placeholder*="搜索"]')
          if (searchInput) {
            await searchInput.fill('')
            await searchInput.fill(product.code)
            await page.keyboard.press('Enter')
            await this.randomWait(1000, 2000)
          }

          const quantity = await this.extractInventory(page)
          
          results.push({
            productId: product.code,
            productName: product.name,
            platform: 'ele',
            quantity,
            status: quantity > 0 ? 'online' : 'offline',
            lastUpdate: new Date()
          })

        } catch (error) {
          log.warn(`检查产品 ${product.code} 库存失败:`, error)
          results.push({
            productId: product.code,
            productName: product.name,
            platform: 'ele',
            quantity: 0,
            status: 'error',
            lastUpdate: new Date(),
            errorMsg: String(error)
          })
        }
      }

    } catch (error) {
      log.error('饿了么库存检查失败:', error)
    }

    return results
  }

  /**
   * 设置库存
   */
  async setInventory(page: Page, productCode: string, quantity: number): Promise<boolean> {
    try {
      log.info(`饿了么设置产品 ${productCode} 库存为 ${quantity}`)

      await page.goto(this.config.productListUrl, { 
        waitUntil: 'networkidle',
        timeout: 60000 
      })

      const searchInput = await page.$('input[placeholder*="商品"], input[placeholder*="搜索"]')
      if (searchInput) {
        await searchInput.fill('')
        await searchInput.fill(productCode)
        await page.keyboard.press('Enter')
        await this.randomWait(1500, 2500)
      }

      const editBtn = await page.$('button:has-text("编辑"), .edit-btn')
      if (editBtn) {
        await editBtn.click()
        await this.randomWait(1000, 1500)
      }

      const inventoryInput = await page.$('input[name*="stock"], input[name*="inventory"]')
      if (inventoryInput) {
        await inventoryInput.fill('')
        await inventoryInput.fill(quantity.toString())
        await this.randomWait(300, 500)
      }

      const saveBtn = await page.$('button:has-text("保存"), button:has-text("确定")')
      if (saveBtn) {
        await saveBtn.click()
        await this.randomWait(1000, 2000)
      }

      return await this.checkOperationSuccess(page)

    } catch (error) {
      log.error('饿了么设置库存失败:', error)
      return false
    }
  }

  /**
   * 登出
   */
  async logout(page: Page): Promise<void> {
    log.info('饿了么会话保持活跃')
  }

  private loadProductList(): Array<{ code: string; name: string }> {
    try {
      const productPath = path.join(process.cwd(), 'resources', 'product-list.json')
      if (fs.existsSync(productPath)) {
        return JSON.parse(fs.readFileSync(productPath, 'utf-8'))
      }
    } catch (error) {
      log.warn('加载产品列表失败:', error)
    }
    return []
  }

  private async extractInventory(page: Page): Promise<number> {
    try {
      const selectors = ['.stock', '.inventory', '[class*="quantity"]', '[class*="stock"]']
      for (const selector of selectors) {
        const element = await page.$(selector)
        if (element) {
          const text = await element.textContent()
          const match = text?.match(/\d+/)
          if (match) return parseInt(match[0])
        }
      }
    } catch (error) {
      log.warn('提取库存失败:', error)
    }
    return 0
  }

  private async checkOperationSuccess(page: Page): Promise<boolean> {
    try {
      const successSelectors = ['.success', '[class*="success"]', 'text=成功', 'text=完成']
      for (const selector of successSelectors) {
        const element = await page.$(selector)
        if (element) return true
      }
    } catch (error) {}
    return false
  }

  private async randomWait(min: number, max: number) {
    const delay = min + Math.random() * (max - min)
    await new Promise(r => setTimeout(r, delay))
  }
}
