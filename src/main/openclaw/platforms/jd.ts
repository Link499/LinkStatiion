import { Page } from 'playwright'
import log from 'electron-log'
import { IPlatform, PlatformConfig, InventoryStatus, AccountInfo } from '../types'
import { AccountService } from '../../database/services'
import path from 'path'
import fs from 'fs'

/**
 * 京东秒送平台实现
 */
export class JdPlatform implements IPlatform {
  readonly config: PlatformConfig = {
    name: '京东秒送',
    code: 'jd',
    loginUrl: 'https://passport.jd.com/new/login.aspx?ReturnUrl=https://store.jddj.com/',
    dashboardUrl: 'https://store.jddj.com/dashboard',
    productListUrl: 'https://store.jddj.com/goods/list'
  }

  /**
   * 登录京东商家后台
   */
  async login(page: Page): Promise<boolean> {
    try {
      log.info('开始京东登录流程...')
      
      // 从数据库获取账号
      const account = await AccountService.getByPlatform('jd')
      if (!account) {
        throw new Error('未配置京东账号，请先在设置中添加')
      }

      // 访问登录页
      await page.goto(this.config.loginUrl, { 
        waitUntil: 'networkidle',
        timeout: 60000 
      })

      // 检查是否已登录
      const currentUrl = page.url()
      if (!currentUrl.includes('login')) {
        log.info('京东已登录')
        return true
      }

      // 等待登录表单加载
      await page.waitForSelector('#loginname, input[name="loginname"]', { timeout: 10000 })

      // 填写用户名
      await page.fill('#loginname, input[name="loginname"]', account.username)
      await this.randomWait(500, 1000)

      // 填写密码
      await page.fill('#nloginpwd, input[name="nloginpwd"]', account.password)
      await this.randomWait(500, 1000)

      // 点击登录按钮
      await page.click('#loginsubmit, button[type="submit"]')
      
      // 等待登录完成
      await page.waitForNavigation({ 
        waitUntil: 'networkidle',
        timeout: 30000 
      }).catch(() => {
        log.warn('登录后导航等待超时，继续检查')
      })

      // 验证登录状态
      const isLoggedIn = !page.url().includes('login')
      log.info(`京东登录${isLoggedIn ? '成功' : '失败'}`)
      
      return isLoggedIn

    } catch (error) {
      log.error('京东登录失败:', error)
      return false
    }
  }

  /**
   * 检查库存
   */
  async checkInventory(page: Page): Promise<InventoryStatus[]> {
    const results: InventoryStatus[] = []

    try {
      // 加载产品列表
      const productList = this.loadProductList()
      
      // 访问商品管理页
      await page.goto(this.config.productListUrl, { 
        waitUntil: 'networkidle',
        timeout: 60000 
      })

      // 遍历检查每个产品
      for (const product of productList) {
        try {
          // 搜索产品
          const searchInput = await page.$('input[placeholder*="商品"], input[placeholder*="搜索"]')
          if (searchInput) {
            await searchInput.fill('')
            await searchInput.fill(product.code)
            await page.keyboard.press('Enter')
            await this.randomWait(1000, 2000)
          }

          // 提取库存信息
          const quantity = await this.extractInventory(page)
          
          results.push({
            productId: product.code,
            productName: product.name,
            platform: 'jd',
            quantity,
            status: quantity > 0 ? 'online' : 'offline',
            lastUpdate: new Date()
          })

        } catch (error) {
          log.warn(`检查产品 ${product.code} 库存失败:`, error)
          results.push({
            productId: product.code,
            productName: product.name,
            platform: 'jd',
            quantity: 0,
            status: 'error',
            lastUpdate: new Date(),
            errorMsg: String(error)
          })
        }
      }

    } catch (error) {
      log.error('京东库存检查失败:', error)
    }

    return results
  }

  /**
   * 设置库存
   */
  async setInventory(page: Page, productCode: string, quantity: number): Promise<boolean> {
    try {
      log.info(`京东设置产品 ${productCode} 库存为 ${quantity}`)

      // 搜索产品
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

      // 点击编辑按钮（使用文本定位，更健壮）
      const editBtn = await page.$('button:has-text("编辑"), button:has-text("修改")')
      if (!editBtn) {
        log.warn('未找到编辑按钮')
        return false
      }
      await editBtn.click()
      await this.randomWait(1000, 1500)

      // 找到库存输入框并填写
      const inventoryInput = await page.$('input[name*="inventory"], input[name*="stock"], input[placeholder*="库存"]')
      if (inventoryInput) {
        await inventoryInput.fill('')
        await inventoryInput.fill(quantity.toString())
        await this.randomWait(300, 500)
      }

      // 点击保存按钮
      const saveBtn = await page.$('button:has-text("保存"), button:has-text("确定"), button:has-text("提交")')
      if (saveBtn) {
        await saveBtn.click()
        await this.randomWait(1000, 2000)
      }

      // 检查是否成功（查找成功提示或检查输入框值）
      const success = await this.checkOperationSuccess(page)
      log.info(`京东设置库存${success ? '成功' : '失败'}`)
      
      return success

    } catch (error) {
      log.error('京东设置库存失败:', error)
      return false
    }
  }

  /**
   * 登出
   */
  async logout(page: Page): Promise<void> {
    try {
      // 不需要真正登出，保持登录状态以便复用
      log.info('京东会话保持活跃')
    } catch (error) {
      log.error('京东登出失败:', error)
    }
  }

  /**
   * 加载产品列表
   */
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

  /**
   * 提取库存数量
   */
  private async extractInventory(page: Page): Promise<number> {
    try {
      // 尝试多种选择器
      const selectors = [
        '.inventory',
        '.stock',
        'td:nth-child(4)',
        '[class*="quantity"]',
        '[class*="stock"]'
      ]

      for (const selector of selectors) {
        const element = await page.$(selector)
        if (element) {
          const text = await element.textContent()
          const match = text?.match(/\d+/)
          if (match) {
            return parseInt(match[0])
          }
        }
      }
    } catch (error) {
      log.warn('提取库存失败:', error)
    }
    return 0
  }

  /**
   * 检查操作是否成功
   */
  private async checkOperationSuccess(page: Page): Promise<boolean> {
    try {
      // 查找成功提示
      const successSelectors = [
        '.success',
        '.success-message',
        '[class*="success"]',
        'text=操作成功',
        'text=保存成功'
      ]

      for (const selector of successSelectors) {
        const element = await page.$(selector)
        if (element) {
          return true
        }
      }
    } catch (error) {
      // 忽略错误
    }
    return false
  }

  /**
   * 随机等待
   */
  private async randomWait(min: number, max: number) {
    const delay = min + Math.random() * (max - min)
    await new Promise(r => setTimeout(r, delay))
  }
}
