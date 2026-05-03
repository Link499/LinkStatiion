<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { api } from '../ipc'

// 数据状态
const loading = ref(false)
const logs = ref<any[]>([])
const filterStatus = ref<string>('all')

// 获取操作类型文本
function getActionText(action: string): string {
  const actionMap: Record<string, string> = {
    'CHECK_INVENTORY': '检查库存',
    'SET_INVENTORY': '设置库存',
    'BATCH_SET_INVENTORY': '批量设置库存'
  }
  return actionMap[action] || action
}

// 获取状态样式
function getStatusClass(status: string): string {
  switch (status) {
    case 'success': return 'badge-success'
    case 'failed': return 'badge-danger'
    case 'partial': return 'badge-warning'
    default: return 'badge-info'
  }
}

// 获取状态文本
function getStatusText(status: string): string {
  switch (status) {
    case 'success': return '成功'
    case 'failed': return '失败'
    case 'partial': return '部分成功'
    default: return status
  }
}

// 获取平台标签类
function getPlatformClass(platform: string): string {
  return `platform-${platform}`
}

// 格式化时间
function formatTime(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

// 筛选后的日志
const filteredLogs = computed(() => {
  if (filterStatus.value === 'all') {
    return logs.value
  }
  return logs.value.filter(log => log.status === filterStatus.value)
})

// 加载日志
async function loadLogs() {
  loading.value = true
  try {
    logs.value = await api.log.list(100)
  } catch (error) {
    console.error('加载日志失败:', error)
  } finally {
    loading.value = false
  }
}

// 清空日志
async function clearLogs() {
  if (!confirm('确定要清空所有日志吗？')) return

  loading.value = true
  try {
    await api.log.clear()
    logs.value = []
    alert('日志已清空')
  } catch (error) {
    console.error('清空日志失败:', error)
    alert('清空日志失败')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadLogs()
})
</script>

<template>
  <div class="operation-log">
    <div class="card">
      <div class="card-header">
        <h2 class="card-title">操作日志</h2>
        <div class="btn-group">
          <select v-model="filterStatus" class="input" style="width: 120px;">
            <option value="all">全部</option>
            <option value="success">成功</option>
            <option value="failed">失败</option>
            <option value="partial">部分成功</option>
          </select>
          <button class="btn btn-secondary" @click="loadLogs" :disabled="loading">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M23 4v6h-6"/>
              <path d="M1 20v-6h6"/>
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
            </svg>
            刷新
          </button>
          <button class="btn btn-danger" @click="clearLogs" :disabled="loading">
            清空日志
          </button>
        </div>
      </div>

      <!-- 加载状态 -->
      <div v-if="loading && logs.length === 0" class="loading">
        <div class="loading-spinner"></div>
        加载中...
      </div>

      <!-- 日志列表 -->
      <table v-else-if="filteredLogs.length > 0" class="table">
        <thead>
          <tr>
            <th>时间</th>
            <th>操作</th>
            <th>产品</th>
            <th>数量</th>
            <th>平台</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="log in filteredLogs" :key="log.id">
            <td class="time-cell">{{ formatTime(log.createdAt) }}</td>
            <td>{{ getActionText(log.action) }}</td>
            <td>{{ log.productId || '-' }}</td>
            <td>{{ log.quantity || '-' }}</td>
            <td>
              <div class="platform-tags">
                <span 
                  v-for="platform in (log.platforms || '').split(',')" 
                  :key="platform"
                  v-show="platform"
                  class="platform-tag"
                  :class="getPlatformClass(platform)"
                >
                  {{ platform }}
                </span>
              </div>
            </td>
            <td>
              <span :class="['badge', getStatusClass(log.status)]">
                {{ getStatusText(log.status) }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>

      <!-- 空状态 -->
      <div v-else class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="8" y1="6" x2="21" y2="6"/>
          <line x1="8" y1="12" x2="21" y2="12"/>
          <line x1="8" y1="18" x2="21" y2="18"/>
          <line x1="3" y1="6" x2="3.01" y2="6"/>
          <line x1="3" y1="12" x2="3.01" y2="12"/>
          <line x1="3" y1="18" x2="3.01" y2="18"/>
        </svg>
        <h3>暂无日志</h3>
        <p>执行库存操作后会在此显示日志</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.time-cell {
  font-family: monospace;
  font-size: 12px;
  color: var(--text-secondary);
}

.platform-tags {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}
</style>
