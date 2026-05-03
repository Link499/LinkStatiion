<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { api } from '../ipc'
import ProductCard from './ProductCard.vue'

// 数据状态
const loading = ref(false)
const products = ref<any[]>([])
const currentPlatform = ref<string>('all')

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

// 刷新库存
async function refreshInventory() {
  loading.value = true
  try {
    const results = await api.inventory.check()
    
    // 按产品聚合库存信息
    const productMap: Record<string, any> = {}
    for (const item of results) {
      if (!productMap[item.productId]) {
        productMap[item.productId] = {
          code: item.productId,
          name: item.productName,
          category: '',
          inventory: {}
        }
      }
      productMap[item.productId].inventory[item.platform] = item
    }
    
    // 更新产品列表
    products.value = Object.values(productMap)
  } catch (error) {
    console.error('刷新库存失败:', error)
  } finally {
    loading.value = false
  }
}

// 设置单个产品库存
async function setInventory(productCode: string, quantity: number, platform?: string) {
  loading.value = true
  try {
    const targetPlatforms = platform ? [platform] : undefined
    const result = await api.inventory.set(productCode, quantity, targetPlatforms)
    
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
    
    const successCount = results.filter((r: any) => r.success).length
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
    
    const successCount = results.filter((r: any) => r.success).length
    alert(`批量下架完成: ${successCount}/${results.length} 成功`)
    
    await refreshInventory()
  } catch (error) {
    console.error('批量下架失败:', error)
    alert('批量下架失败: ' + (error as Error).message)
  } finally {
    loading.value = false
  }
}

// 初始化
onMounted(() => {
  // 不要自动刷新，让用户手动点击刷新
  // 先显示产品列表
  api.product.list().then(list => {
    products.value = list.map(p => ({
      ...p,
      inventory: {}
    }))
  })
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
          v-for="p in platforms"
          :key="p.key"
          class="platform-tab"
          :class="{ active: currentPlatform === p.key }"
          @click="currentPlatform = p.key"
        >
          {{ p.name }}
        </button>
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
          <div
            v-for="product in items"
            :key="product.code"
            class="product-item"
          >
            <div class="product-header">
              <span class="product-name">{{ product.name }}</span>
              <span class="product-price">¥{{ product.price }}</span>
            </div>
            
            <!-- 各平台库存状态 -->
            <div class="platform-status">
              <div 
                v-for="(inv, plat) in product.inventory" 
                :key="plat"
                class="platform-item"
                :class="{ offline: inv.status === 'offline' }"
              >
                <span class="platform-name">{{ (platforms.find(p => p.key === plat) || {name: plat}).name }}</span>
                <span class="platform-qty">{{ inv.quantity || '-' }}</span>
              </div>
            </div>
            
            <!-- 操作按钮 -->
            <div class="product-actions">
              <button 
                class="btn btn-sm btn-success"
                @click="setInventory(product.code, 1)"
                :disabled="loading"
              >
                上架
              </button>
              <button 
                class="btn btn-sm btn-danger"
                @click="setInventory(product.code, 0)"
                :disabled="loading"
              >
                下架
              </button>
            </div>
          </div>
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
        <p>点击"刷新库存"加载产品数据</p>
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

.product-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}

.product-item {
  background: var(--bg-white);
  border-radius: var(--radius-md);
  padding: 16px;
  box-shadow: var(--shadow-sm);
}

.product-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.product-name {
  font-weight: 600;
  font-size: 16px;
}

.product-price {
  color: var(--primary-color);
  font-weight: 600;
}

.platform-status {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
  margin-bottom: 12px;
}

.platform-item {
  display: flex;
  justify-content: space-between;
  padding: 6px 10px;
  background: var(--bg-gray);
  border-radius: var(--radius-sm);
  font-size: 12px;
}

.platform-item.offline {
  background: #fee2e2;
}

.platform-name {
  color: var(--text-secondary);
}

.platform-qty {
  font-weight: 600;
}

.product-actions {
  display: flex;
  gap: 8px;
}

.btn-sm {
  padding: 6px 12px;
  font-size: 12px;
}

.loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px;
  color: var(--text-secondary);
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid var(--border-color);
  border-top-color: var(--primary-color);
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 16px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px;
  color: var(--text-secondary);
}

.empty-state svg {
  width: 64px;
  height: 64px;
  margin-bottom: 16px;
  opacity: 0.5;
}

.empty-state h3 {
  font-size: 18px;
  margin-bottom: 8px;
}
</style>
