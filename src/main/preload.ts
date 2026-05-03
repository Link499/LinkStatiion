import { contextBridge, ipcRenderer } from 'electron'

// 暴露给渲染进程的 API
const electronAPI = {
  // 账号相关
  account: {
    list: () => ipcRenderer.invoke('account:list'),
    save: (account: any) => ipcRenderer.invoke('account:save', account),
    delete: (id: number) => ipcRenderer.invoke('account:delete', id),
    test: (platform: string) => ipcRenderer.invoke('account:test', platform)
  },
  
  // 库存相关
  inventory: {
    check: (platform?: string) => ipcRenderer.invoke('inventory:check', platform),
    set: (productId: string, quantity: number, platforms?: string[]) => 
      ipcRenderer.invoke('inventory:set', productId, quantity, platforms),
    batchSet: (productIds: string[], quantity: number, platforms?: string[]) =>
      ipcRenderer.invoke('inventory:batch-set', productIds, quantity, platforms)
  },
  
  // 日志相关
  log: {
    list: (limit?: number) => ipcRenderer.invoke('log:list', limit),
    clear: () => ipcRenderer.invoke('log:clear')
  },
  
  // 产品相关
  product: {
    list: () => ipcRenderer.invoke('product:list'),
    get: (id: string) => ipcRenderer.invoke('product:get', id),
    update: (product: any) => ipcRenderer.invoke('product:update', product)
  },
  
  // 系统相关
  system: {
    getVersion: () => ipcRenderer.invoke('system:version'),
    openExternal: (url: string) => ipcRenderer.invoke('system:open-external', url)
  },
  
  // 事件监听
  on: (channel: string, callback: (...args: any[]) => void) => {
    const validChannels = ['inventory:progress', 'operation:status']
    if (validChannels.includes(channel)) {
      ipcRenderer.on(channel, (_, ...args) => callback(...args))
    }
  },
  
  // 移除事件监听
  off: (channel: string, callback: (...args: any[]) => void) => {
    const validChannels = ['inventory:progress', 'operation:status']
    if (validChannels.includes(channel)) {
      ipcRenderer.removeListener(channel, callback)
    }
  }
}

// 使用 contextBridge 安全暴露 API
contextBridge.exposeInMainWorld('electronAPI', electronAPI)

// 类型声明供前端使用
export type ElectronAPI = typeof electronAPI
