<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { api } from '../ipc'
import ProductCard from './ProductCard.vue'

// 数据状态
const loading = ref(false)
const products = ref<any[]>([])
const inventoryStatus = ref<Record<string, any>>({})
const currentPlatform = ref<string>('all')
const batchProgress = ref({ current: 0, total: 0, status: '' })

// 平台列表
const platforms = [
  { key: 'all', name: '全部平台' },
  { key: 'jd', name: '京东秒送' },
  { key: 'meituan', name: '美团闪购' },
  { key: 'douyin', name: '抖店' },
  { key: 'ele', name: '饿了么' }
]

// 按分类分组的产品
const groupedProducts = computed(() => {
  const groups: Record<string, any[]> = {}
  for (const product of products.value) {
    const category = product.category || '其他'
    if (!groups[category]) {
      groups[category] = []
    }
    groups[category].push(product)
  }
  return groups
})

// 筛选后的产品
const filteredProducts = computed(() => {
  if (currentPlatform.value === 'all') {
    return products.value
  }
  return products.value
})

// 获取产品的库存状态
function getInventoryStatus(productCode: string, platform: string): any {
  const key = `${productCode}-${platform}`
  return inventoryStatus.value[key] || { quantity: 0, status: 'unknown' }
}

// 刷新库存
async function refreshInventory() {
  loading.value = true
  try {
    const results = await api.inventory.check(currentPlatform.value === 'all' ? undefined : currentPlatform.value)
    
    // 更新库存状态
    inventoryStatus.value = {}
    for (const item of results) {
      const key = `${item.productId}-${item.platform}`
      inventoryStatus.value[key] = item
    }
    
    // 如果是全部检查，也更新本地产品数据
    if (currentPlatform.value === 'all' && results.length > 0) {
      // 按产品聚合
      const productMap: Record<string, any> = {}
      for (const item of results) {
        if (!productMap[item.productId]) {
          productMap[item.productId] = {
            ...products.value.find(p => p.code === item.productId),
            inventory: {}
          }
        }
        productMap[item.productId].inventory[item.platform] = item
      }
      products.value = Object.values(productMap)
    }
  } catch (error) {
    console.error('刷新库存失败:', error)
    alert('刷新库存失败: ' + (error as Error).message)
  } finally {
    loading.value = false
  }
}

// 设置单个产品库存
async function setInventory(productCode: string, quantity: number, platform?: string) {
  loading.value = true
  try {
    const platforms = platform ? [platform] : undefined
    const result = await api.inventory.set(productCode, quantity, platforms)
    
    // 显示结果
    const successCount = Object.values(result).filter(v => v === 'success').length
    const totalCount = Object.keys(result).length
    
    if (successCount === totalCount) {
      alert('库存设置成功')
    } else if (successCount > 0) {
      alert(`部分平台设置成功 (${successCount}/${totalCount})`)
    } else {
      alert('库存设置失败')
    }
    
    // 刷新状态
    await refreshInventory()
  } catch (error) {
    console.error('设置库存失败:', error)
    alert('设置库存失败: ' + (error as Error).message)
  } finally {
    loading.value = false
  }
}

// 批量上架
async function batchOnline() {
  if (!confirm('确定要上架所有产品吗？')) return
  
  loading.value = true
  try {
    const productIds = products.value.map(p => p.code)
    const results = await api.inventory.batchSet(productIds, 1)
    
    const successCount = results.filter(r => r.success).length
    alert(`批量上架完成: ${successCount}/${results.length} 成功`)
    
    await refreshInventory()
  } catch (error) {
    console.error('批量上架失败:', error)
    alert('批量上架失败: ' + (error as Error).message)
  } finally {
    loading.value = false
  }
}

// 批量下架
async function batchOffline() {
  if (!confirm('确定要下架所有产品吗？')) return
  
  loading.value = true
  try {
    const productIds = products.value.map(p => p.code)
    const results = await api.inventory.batchSet(productIds, 0)
    
    const successCount = results.filter(r => r.success).length
    alert(`批量下架完成: ${successCount}/${results.length} 成功`)
    
    await refreshInventory()
  } catch (error) {
    console.error('批量下架失败:', error)
    alert('批量下架失败: ' + (error as Error).message)
  } finally {
    loading.value = false
  }
}

// 监听进度事件
function onProgress(data: any) {
  batchProgress.value = data
}

onMounted(async () => {
  // 加载产品列表
  products.value = await api.product.list()
  
  // 监听批量操作进度
  api.on('inventory:progress', onProgress)
  
  // 自动刷新库存
  await refreshInventory()
})
</script>

<template>
  <div class="dashboard">
    <!-- 头部 -->
    <div class="card">
      <div class="card-header">
        <h2 class="card-title">库存总览</h2>
        <div class="btn-group">
          <button 
            class="btn btn-primary" 
            @click="refreshInventory"
            :disabled="loading"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M23 4v6h-6"/>
              <path d="M1 20v-6h6"/>
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
            </svg>
            {{ loading ? '检查中...' : '刷新库存' }}
          </button>
          <button 
            class="btn btn-success" 
            @click="batchOnline"
            :disabled="loading"
          >
            一键上架
          </button>
          <button 
            class="btn btn-danger" 
            @click="batchOffline"
            :disabled="loading"
          >
            一键下架
          </button>
        </div>
      </div>
      
      <!-- 平台筛选 -->
      <div class="platform-tabs">
        <button
          v-for="platform in platforms"
          :key="platform.key"
          class="platform-tab"
          :class="{ active: currentPlatform === platform.key }"
          @click="currentPlatform = platform.key"
        >
          {{ platform.name }}
        </button>
      </div>

      <!-- 批量操作进度 -->
      <div v-if="batchProgress.status === 'processing'" class="progress-info">
        <div class="progress-text">
          正在处理: {{ batchProgress.current }}/{{ batchProgress.total }}
        </div>
        <div class="progress-bar">
          <div 
            class="progress-fill" 
            :style="{ width: `${(batchProgress.current / batchProgress.total) * 100}%` }"
          ></div>
        </div>
      </div>
    </div>

    <!-- 加载状态 -->
    <div v-if="loading && products.length === 0" class="loading">
      <div class="loading-spinner"></div>
      加载中...
    </div>

    <!-- 产品列表 -->
    <div v-else class="products-section">
      <!-- 按分类显示 -->
      <div v-for="(items, category) in groupedProducts" :key="category" class="category-section">
        <h3 class="category-title">{{ category }}</h3>
        <div class="product-grid">
          <ProductCard
            v-for="product in items"
            :key="product.code"
            :product="product"
            :inventory="getInventoryStatus(product.code, currentPlatform === 'all' ? 'jd' : currentPlatform)"
            @set-inventory="(qty, platform) => setInventory(product.code, qty, platform)"
          />
        </div>
      </div>

      <!-- 空状态 -->
      <div v-if="products.length === 0" class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
          <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
          <line x1="12" y1="22.08" x2="12" y2="12"/>
        </svg>
        <h3>暂无产品数据</h3>
        <p>请先在设置中添加产品</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.platform-tabs {
  display: flex;
  gap: 8px;
  margin-top: 16px;
  flex-wrap: wrap;
}

.platform-tab {
  padding: 8px 16px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  background: var(--bg-white);
  cursor: pointer;
  transition: all 0.2s;
  font-size: 14px;
}

.platform-tab:hover {
  border-color: var(--primary-color);
  color: var(--primary-color);
}

.platform-tab.active {
  background: var(--primary-color);
  border-color: var(--primary-color);
  color: white;
}

.progress-info {
  margin-top: 16px;
  padding: 12px;
  background: var(--bg-gray);
  border-radius: var(--radius-md);
}

.progress-text {
  font-size: 14px;
  margin-bottom: 8px;
  color: var(--text-secondary);
}

.category-section {
  margin-bottom: 32px;
}

.category-title {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 16px;
  padding-bottom: 8px;
  border-bottom: 2px solid var(--primary-color);
  display: inline-block;
}

.product-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
}
</style>
