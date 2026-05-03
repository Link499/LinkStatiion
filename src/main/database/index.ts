import { DataSource } from 'typeorm'
import { app } from 'electron'
import path from 'path'
import log from 'electron-log'
import { Account } from './entities/Account'
import { Product } from './entities/Product'
import { OperationLog } from './entities/Log'
import fs from 'fs'

let dataSource: DataSource

/**
 * 初始化数据库连接
 */
export async function initDatabase(): Promise<DataSource> {
  try {
    // 确定数据库路径
    const userDataPath = app.getPath('userData')
    const dbPath = path.join(userDataPath, 'inventory-helper.db')
    
    log.info(`数据库路径: ${dbPath}`)

    // 确保目录存在
    if (!fs.existsSync(userDataPath)) {
      fs.mkdirSync(userDataPath, { recursive: true })
    }

    // 创建数据源
    dataSource = new DataSource({
      type: 'better-sqlite3',
      database: dbPath,
      entities: [Account, Product, OperationLog],
      synchronize: true,  // MVP阶段自动同步表结构
      logging: false,
      // SQLite 特定配置
      extra: {
        // 启用 WAL 模式提升并发性能
        verbose: undefined
      }
    })

    // 初始化连接
    await dataSource.initialize()
    log.info('数据库连接已建立')

    // 初始化产品数据
    await initProductData()
    
    return dataSource

  } catch (error) {
    log.error('数据库初始化失败:', error)
    throw error
  }
}

/**
 * 初始化产品数据
 */
async function initProductData() {
  try {
    const productRepo = dataSource.getRepository(Product)
    const count = await productRepo.count()

    if (count === 0) {
      log.info('开始初始化产品数据...')
      
      // 尝试从 resources 目录加载
      let productList: any[] = []
      try {
        const productPath = path.join(process.cwd(), 'resources', 'product-list.json')
        if (fs.existsSync(productPath)) {
          productList = JSON.parse(fs.readFileSync(productPath, 'utf-8'))
        }
      } catch (error) {
        log.warn('加载产品列表文件失败:', error)
      }

      // 如果没有产品数据，创建默认数据
      if (productList.length === 0) {
        productList = getDefaultProducts()
      }

      // 保存到数据库
      const products = productList.map(p => {
        const product = new Product()
        product.code = p.code
        product.name = p.name
        product.category = p.category || '奶茶'
        product.price = p.price || 0
        product.unit = p.unit || '杯'
        return product
      })

      await productRepo.save(products)
      log.info(`产品数据初始化完成，共 ${products.length} 款`)
    } else {
      log.info(`产品数据已存在，共 ${count} 款`)
    }

  } catch (error) {
    log.error('产品数据初始化失败:', error)
  }
}

/**
 * 获取默认产品列表
 */
function getDefaultProducts(): Array<{ code: string; name: string; category: string; price: number; unit: string }> {
  return [
    { code: 'P001', name: '珍珠奶茶', category: '奶茶', price: 18, unit: '杯' },
    { code: 'P002', name: '椰果奶茶', category: '奶茶', price: 18, unit: '杯' },
    { code: 'P003', name: '波霸奶茶', category: '奶茶', price: 20, unit: '杯' },
    { code: 'P004', name: '芋泥波波', category: '奶茶', price: 22, unit: '杯' },
    { code: 'P005', name: '杨枝甘露', category: '果茶', price: 24, unit: '杯' },
    { code: 'P006', name: '柠檬水', category: '果茶', price: 15, unit: '杯' },
    { code: 'P007', name: '百香果茶', category: '果茶', price: 18, unit: '杯' },
    { code: 'P008', name: '葡萄多多的', category: '果茶', price: 22, unit: '杯' },
    { code: 'P009', name: '抹茶拿铁', category: '特调', price: 22, unit: '杯' },
    { code: 'P010', name: '红豆奶茶', category: '奶茶', price: 18, unit: '杯' },
    { code: 'P011', name: '燕麦奶茶', category: '奶茶', price: 20, unit: '杯' },
    { code: 'P012', name: '芋泥啵啵', category: '奶茶', price: 24, unit: '杯' },
    { code: 'P013', name: '茉莉奶绿', category: '奶茶', price: 18, unit: '杯' },
    { code: 'P014', name: '烧仙草奶茶', category: '奶茶', price: 22, unit: '杯' },
    { code: 'P015', name: '芒果冰沙', category: '冰沙', price: 20, unit: '杯' },
    { code: 'P016', name: '草莓冰沙', category: '冰沙', price: 20, unit: '杯' },
    { code: 'P017', name: '芝芝莓莓', category: '水果茶', price: 28, unit: '杯' },
    { code: 'P018', name: '多肉葡萄', category: '水果茶', price: 26, unit: '杯' }
  ]
}

/**
 * 获取数据源
 */
export function getDataSource(): DataSource {
  if (!dataSource || !dataSource.isInitialized) {
    throw new Error('数据库未初始化')
  }
  return dataSource
}

export { dataSource }
