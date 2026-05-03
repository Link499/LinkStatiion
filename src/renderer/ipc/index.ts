/**
 * IPC 调用封装
 * 封装所有与 Electron 主进程的通信
 * 自动检测环境并选择正确的 API
 */

import { webAPI } from './web-api'

declare global {
  interface Window {
    electronAPI: {
      account: {
        list: () => Promise<any[]>
        save: (account: any) => Promise<any>
        delete: (id: number) => Promise<boolean>
        test: (platform: string) => Promise<{ success: boolean; message: string }>
      }
      inventory: {
        check: (platform?: string) => Promise<any[]>
        set: (productId: string, quantity: number, platforms?: string[]) => Promise<Record<string, string>>
        batchSet: (productIds: string[], quantity: number, platforms?: string[]) => Promise<any[]>
      }
      log: {
        list: (limit?: number) => Promise<any[]>
        clear: () => Promise<boolean>
      }
      product: {
        list: () => Promise<any[]>
        get: (id: string) => Promise<any>
        update: (product: any) => Promise<any>
      }
      system: {
        getVersion: () => Promise<{ app: string; electron: string; chrome: string; node: string }>
        openExternal: (url: string) => Promise<boolean>
      }
      on: (channel: string, callback: (...args: any[]) => void) => void
      off: (channel: string, callback: (...args: any[]) => void) => void
    }
  }
}

// 检测是否在 Electron 环境中
const isElectron = typeof window !== 'undefined' && window.electronAPI !== undefined

// 导出 API
export const api = isElectron ? window.electronAPI : webAPI

export default api
