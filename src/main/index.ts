import { app, BrowserWindow, shell } from 'electron'
import path from 'path'
import log from 'electron-log'
import { registerIpcHandlers } from './ipc-handlers'
import { initDatabase } from './database'

// 配置日志
log.transports.file.level = 'info'
log.transports.console.level = 'debug'
log.info('应用启动中...')

// 全局异常处理
process.on('uncaughtException', (error) => {
  log.error('未捕获的异常:', error)
  app.quit()
})

process.on('unhandledRejection', (reason) => {
  log.error('未处理的Promise拒绝:', reason)
})

let mainWindow: BrowserWindow | null = null

const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']

async function createWindow() {
  log.info('创建主窗口...')
  
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 1000,
    minHeight: 700,
    show: false,
    autoHideMenuBar: false,
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  // 窗口准备好后显示，避免白屏闪烁
  mainWindow.once('ready-to-show', () => {
    log.info('窗口准备就绪')
    mainWindow?.show()
  })

  // 开发环境加载 Vite dev server
  if (VITE_DEV_SERVER_URL) {
    log.info('加载开发服务器:', VITE_DEV_SERVER_URL)
    mainWindow.loadURL(VITE_DEV_SERVER_URL)
    // 开发环境打开 DevTools
    mainWindow.webContents.openDevTools()
  } else {
    // 生产环境加载打包后的文件
    const indexPath = path.join(__dirname, '../../dist/index.html')
    log.info('加载生产文件:', indexPath)
    mainWindow.loadFile(indexPath)
  }

  // 点击外部链接时使用系统浏览器打开
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

// 初始化应用
app.whenReady().then(async () => {
  log.info('Electron 应用已就绪')
  
  try {
    // 初始化数据库
    await initDatabase()
    log.info('数据库初始化完成')
    
    // 注册 IPC 处理器
    registerIpcHandlers()
    log.info('IPC 处理器注册完成')
    
    // 创建主窗口
    await createWindow()
    log.info('主窗口创建完成')
    
  } catch (error) {
    log.error('初始化失败:', error)
    app.quit()
  }

  // macOS 特性：点击 dock 图标时重建窗口
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

// 所有窗口关闭时退出应用（Windows/Linux）
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    log.info('所有窗口已关闭，应用退出')
    app.quit()
  }
})

// 应用退出前清理
app.on('before-quit', () => {
  log.info('应用即将退出，执行清理...')
})
