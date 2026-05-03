<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  product: any
  inventory?: any
}>()

const emit = defineEmits<{
  (e: 'set-inventory', quantity: number, platform?: string): void
}>()

// 库存状态文本
const statusText = computed(() => {
  if (!props.inventory) return '未知'
  switch (props.inventory.status) {
    case 'online': return '上架中'
    case 'offline': return '已下架'
    case 'error': return '错误'
    default: return '未知'
  }
})

// 库存状态样式
const statusClass = computed(() => {
  if (!props.inventory) return 'badge-info'
  switch (props.inventory.status) {
    case 'online': return 'badge-success'
    case 'offline': return 'badge-danger'
    case 'error': return 'badge-warning'
    default: return 'badge-info'
  }
})

// 数量文本
const quantityText = computed(() => {
  if (!props.inventory) return '-'
  return props.inventory ? props.inventory.quantity.toString() : '0'
})

// 上架
function handleOnline() {
  emit('set-inventory', 1)
}

// 下架
function handleOffline() {
  emit('set-inventory', 0)
}

// 获取平台名称
function getPlatformName(code: string): string {
  const names: Record<string, string> = {
    jd: '京东',
    meituan: '美团',
    douyin: '抖店',
    ele: '饿了么'
  }
  return names[code] || code
}
</script>

<template>
  <div class="product-card">
    <div class="product-header">
      <div class="product-info">
        <h4 class="product-name">{{ product.name }}</h4>
        <span class="product-code">{{ product.code }}</span>
      </div>
      <span class="badge" :class="statusClass">{{ statusText }}</span>
    </div>

    <div class="product-body">
      <div class="product-detail">
        <span class="label">分类</span>
        <span class="value">{{ product.category || '-' }}</span>
      </div>
      <div class="product-detail">
        <span class="label">价格</span>
        <span class="value">¥{{ (product.price || 0).toFixed(2) }}</span>
      </div>
      <div class="product-detail">
        <span class="label">单位</span>
        <span class="value">{{ product.unit || '杯' }}</span>
      </div>
      <div class="product-detail highlight">
        <span class="label">当前库存</span>
        <span class="value quantity">{{ quantityText }}</span>
      </div>
    </div>

    <div class="product-actions">
      <button 
        class="btn btn-success btn-sm" 
        @click="handleOnline"
        :disabled="inventory && inventory.status === 'online'"
      >
        上架
      </button>
      <button 
        class="btn btn-danger btn-sm" 
        @click="handleOffline"
        :disabled="inventory && inventory.status === 'offline'"
      >
        下架
      </button>
    </div>
  </div>
</template>

<style scoped>
.product-card {
  background: var(--bg-white);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: 20px;
  transition: all 0.2s;
  border: 1px solid var(--border-color);
}

.product-card:hover {
  box-shadow: var(--shadow-md);
  border-color: var(--primary-color);
}

.product-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 16px;
}

.product-info {
  flex: 1;
}

.product-name {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 4px;
}

.product-code {
  font-size: 12px;
  color: var(--text-secondary);
  background: var(--bg-gray);
  padding: 2px 6px;
  border-radius: var(--radius-sm);
}

.product-body {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
  margin-bottom: 16px;
}

.product-detail {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.product-detail.highlight {
  background: var(--bg-gray);
  padding: 8px;
  border-radius: var(--radius-sm);
  grid-column: span 2;
}

.label {
  font-size: 12px;
  color: var(--text-secondary);
}

.value {
  font-size: 14px;
  font-weight: 500;
}

.value.quantity {
  font-size: 24px;
  font-weight: 700;
  color: var(--primary-color);
}

.product-actions {
  display: flex;
  gap: 8px;
}

.btn-sm {
  flex: 1;
  padding: 8px 12px;
  font-size: 13px;
}
</style>
