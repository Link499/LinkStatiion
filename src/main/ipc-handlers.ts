import { ipcMain, app, shell } from 'electron'
import log from 'electron-log'
import { OpenClawEngine } from './openclaw'
import { AccountService, ProductService, LogService } from './database/services'

// 全局引擎实例
const engine = new OpenClawEngine()

export function registerIpcHandlers() {
  log.info('开始注册 IPC 处理器...')

  // ========== 账号相关 ==========
  ipcMain.handle('account:list', async () => {
    try {
      return await AccountService.list()
    } catch (error) {
      log.error('获取账号列表失败:', error)
      throw error
    }
  })

  ipcMain.handle('account:save', async (_, account) => {
    try {
      return await AccountService.save(account)
    } catch (error) {
      log.error('保存账号失败:', error)
      throw error
    }
  })

  ipcMain.handle('account:delete', async (_, id: number) => {
    try {
      return await AccountService.delete(id)
    } catch (error) {
      log.error('删除账号失败:', error)
      throw error
    }
  })

  ipcMain.handle('account:test', async (_, platform: string) => {
    try {
      return await engine.testPlatform(platform)
    } catch (error) {
      log.error('测试账号失败:', error)
      throw error
    }
  })

  // ========== 库存相关 ==========
  ipcMain.handle('inventory:check', async (_, platform?: string) => {
    try {
      log.info(`开始检查库存，平台: ${platform || '全部'}`)
      const result = await engine.checkAllInventory(platform)
      log.info(`库存检查完成，共 ${result.length} 条记录`)
      return result
    } catch (error) {
      log.error('检查库存失败:', error)
      throw error
    }
  })

  ipcMain.handle('inventory:set', async (_, productId: string, quantity: number, platforms?: string[]) => {
    try {
      log.info(`设置库存: 产品=${productId}, 数量=${quantity}, 平台=${platforms?.join(',') || '全部'}`)
      
      const result = await engine.setInventory(productId, quantity, platforms)
      
      // 记录操作日志
      await LogService.create({
        action: 'SET_INVENTORY',
        productId,
        quantity,
        platforms: platforms?.join(','),
        result: JSON.stringify(result),
        status: Object.values(result).every(r => r === 'success') ? 'success' : 'partial'
      })
      
      return result
    } catch (error) {
      log.error('设置库存失败:', error)
      throw error
    }
  })

  ipcMain.handle('inventory:batch-set', async (event, productIds: string[], quantity: number, platforms?: string[]) => {
    try {
      log.info(`批量设置库存: 产品=${productIds.length}个, 数量=${quantity}, 平台=${platforms?.join(',') || '全部'}`)
      
      const results = []
      const total = productIds.length
      
      for (let i = 0; i < productIds.length; i++) {
        const productId = productIds[i]
        
        // 发送进度事件
        event.sender.send('inventory:progress', {
          current: i + 1,
          total,
          productId,
          status: 'processing'
        })
        
        try {
          const result = await engine.setInventory(productId, quantity, platforms)
          results.push({ productId, result, success: true })
          
          // 记录操作日志
          await LogService.create({
            action: 'BATCH_SET_INVENTORY',
            productId,
            quantity,
            platforms: platforms?.join(','),
            result: JSON.stringify(result),
            status: 'success'
          })
        } catch (error) {
          log.error(`设置产品 ${productId} 库存失败:`, error)
          results.push({ productId, result: null, success: false, error: String(error) })
          
          await LogService.create({
            action: 'BATCH_SET_INVENTORY',
            productId,
            quantity,
            platforms: platforms?.join(','),
            result: String(error),
            status: 'failed'
          })
        }
        
        // 平台之间加随机延迟，防反爬
        if (i < productIds.length - 1) {
          await new Promise(r => setTimeout(r, 3000 + Math.random() * 5000))
        }
      }
      
      // 发送完成事件
      event.sender.send('inventory:progress', {
        current: total,
        total,
        status: 'completed'
      })
      
      return results
    } catch (error) {
      log.error('批量设置库存失败:', error)
      throw error
    }
  })

  // ========== 日志相关 ==========
  ipcMain.handle('log:list', async (_, limit = 50) => {
    try {
      return await LogService.list(limit)
    } catch (error) {
      log.error('获取日志列表失败:', error)
      throw error
    }
  })

  ipcMain.handle('log:clear', async () => {
    try {
      return await LogService.clear()
    } catch (error) {
      log.error('清空日志失败:', error)
      throw error
    }
  })

  // ========== 产品相关 ==========
  ipcMain.handle('product:list', async () => {
    try {
      return await ProductService.list()
    } catch (error) {
      log.error('获取产品列表失败:', error)
      throw error
    }
  })

  ipcMain.handle('product:get', async (_, id: string) => {
    try {
      return await ProductService.getById(id)
    } catch (error) {
      log.error('获取产品详情失败:', error)
      throw error
    }
  })

  ipcMain.handle('product:update', async (_, product) => {
    try {
      return await ProductService.update(product)
    } catch (error) {
      log.error('更新产品失败:', error)
      throw error
    }
  })

  // ========== 系统相关 ==========
  ipcMain.handle('system:version', () => {
    return {
      app: app.getVersion(),
      electron: process.versions.electron,
      chrome: process.versions.chrome,
      node: process.versions.node
    }
  })

  ipcMain.handle('system:open-external', async (_, url: string) => {
    try {
      await shell.openExternal(url)
      return true
    } catch (error) {
      log.error('打开外部链接失败:', error)
      return false
    }
  })

  log.info('IPC 处理器注册完成')
}
