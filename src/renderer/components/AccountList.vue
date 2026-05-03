<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { api } from '../ipc'

// 数据状态
const loading = ref(false)
const accounts = ref<any[]>([])
const showModal = ref(false)
const editingAccount = ref<any>(null)
const testingPlatform = ref<string | null>(null)

// 表单数据
const formData = ref({
  platform: 'jd',
  username: '',
  password: '',
  remark: '',
  isActive: true
})

// 平台列表
const platformOptions = [
  { value: 'jd', label: '京东秒送' },
  { value: 'meituan', label: '美团闪购' },
  { value: 'douyin', label: '抖店' },
  { value: 'ele', label: '饿了么' }
]

// 获取平台标签类
function getPlatformClass(platform: string): string {
  return `platform-${platform}`
}

// 获取平台名称
function getPlatformName(code: string): string {
  const platform = platformOptions.find(p => p.value === code)
  const platform = platformOptions.find(p => p.value === code)
  return platform ? platform.label : code
}

// 加载账号列表
async function loadAccounts() {
  loading.value = true
  try {
    accounts.value = await api.account.list()
  } catch (error) {
    console.error('加载账号失败:', error)
    alert('加载账号失败: ' + (error as Error).message)
  } finally {
    loading.value = false
  }
}

// 打开新增弹窗
function openAddModal() {
  editingAccount.value = null
  formData.value = {
    platform: 'jd',
    username: '',
    password: '',
    remark: '',
    isActive: true
  }
  showModal.value = true
}

// 打开编辑弹窗
function openEditModal(account: any) {
  editingAccount.value = account
  formData.value = {
    platform: account.platform,
    username: account.username,
    password: '',  // 不显示密码
    remark: account.remark || '',
    isActive: account.isActive
  }
  showModal.value = true
}

// 关闭弹窗
function closeModal() {
  showModal.value = false
  editingAccount.value = null
}

// 保存账号
async function saveAccount() {
  if (!formData.value.username || !formData.value.password) {
    alert('请填写用户名和密码')
    return
  }

  loading.value = true
  try {
    const data: any = {
      platform: formData.value.platform,
      username: formData.value.username,
      password: formData.value.password,
      remark: formData.value.remark,
      isActive: formData.value.isActive
    }

    if (editingAccount.value) {
      data.id = editingAccount.value.id
    }

    await api.account.save(data)
    alert(editingAccount.value ? '更新成功' : '添加成功')
    closeModal()
    await loadAccounts()
  } catch (error) {
    console.error('保存账号失败:', error)
    alert('保存账号失败: ' + (error as Error).message)
  } finally {
    loading.value = false
  }
}

// 删除账号
async function deleteAccount(id: number) {
  if (!confirm('确定要删除这个账号吗？')) return

  loading.value = true
  try {
    await api.account.delete(id)
    alert('删除成功')
    await loadAccounts()
  } catch (error) {
    console.error('删除账号失败:', error)
    alert('删除账号失败: ' + (error as Error).message)
  } finally {
    loading.value = false
  }
}

// 测试账号
async function testAccount(platform: string) {
  testingPlatform.value = platform
  try {
    const result = await api.account.test(platform)
    if (result.success) {
      alert('账号测试成功！')
    } else {
      alert('账号测试失败: ' + result.message)
    }
  } catch (error) {
    console.error('测试账号失败:', error)
    alert('测试账号失败: ' + (error as Error).message)
  } finally {
    testingPlatform.value = null
  }
}

onMounted(() => {
  loadAccounts()
})
</script>

<template>
  <div class="account-list">
    <div class="card">
      <div class="card-header">
        <h2 class="card-title">账号管理</h2>
        <button class="btn btn-primary" @click="openAddModal">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="12" y1="5" x2="12" y2="19"/>
            <line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          添加账号
        </button>
      </div>

      <!-- 加载状态 -->
      <div v-if="loading && accounts.length === 0" class="loading">
        <div class="loading-spinner"></div>
        加载中...
      </div>

      <!-- 账号列表 -->
      <table v-else-if="accounts.length > 0" class="table">
        <thead>
          <tr>
            <th>平台</th>
            <th>用户名</th>
            <th>备注</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="account in accounts" :key="account.id">
            <td>
              <span class="platform-tag" :class="getPlatformClass(account.platform)">
                {{ getPlatformName(account.platform) }}
              </span>
            </td>
            <td>{{ account.username }}</td>
            <td>{{ account.remark || '-' }}</td>
            <td>
              <span :class="['badge', account.isActive ? 'badge-success' : 'badge-danger']">
                {{ account.isActive ? '启用' : '禁用' }}
              </span>
            </td>
            <td>
              <div class="btn-group">
                <button 
                  class="btn btn-secondary btn-sm" 
                  @click="testAccount(account.platform)"
                  :disabled="testingPlatform === account.platform"
                >
                  {{ testingPlatform === account.platform ? '测试中...' : '测试' }}
                </button>
                <button class="btn btn-secondary btn-sm" @click="openEditModal(account)">
                  编辑
                </button>
                <button class="btn btn-danger btn-sm" @click="deleteAccount(account.id)">
                  删除
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>

      <!-- 空状态 -->
      <div v-else class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
          <circle cx="9" cy="7" r="4"/>
          <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
          <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
        </svg>
        <h3>暂无账号</h3>
        <p>点击上方按钮添加平台账号</p>
      </div>
    </div>

    <!-- 弹窗 -->
    <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal">
        <div class="modal-header">
          <h3 class="modal-title">
            {{ editingAccount ? '编辑账号' : '添加账号' }}
          </h3>
          <button class="modal-close" @click="closeModal">&times;</button>
        </div>
        <div class="modal-body">
          <div class="input-group">
            <label class="input-label">平台</label>
            <select v-model="formData.platform" class="input">
              <option v-for="opt in platformOptions" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </option>
            </select>
          </div>
          <div class="input-group">
            <label class="input-label">用户名/手机号</label>
            <input 
              v-model="formData.username" 
              type="text" 
              class="input" 
              placeholder="请输入用户名或手机号"
            />
          </div>
          <div class="input-group">
            <label class="input-label">密码</label>
            <input 
              v-model="formData.password" 
              type="password" 
              class="input" 
              :placeholder="editingAccount ? '不修改请留空' : '请输入密码'"
            />
          </div>
          <div class="input-group">
            <label class="input-label">备注</label>
            <input 
              v-model="formData.remark" 
              type="text" 
              class="input" 
              placeholder="可选，添加备注信息"
            />
          </div>
          <div class="input-group">
            <label class="checkbox-label">
              <input v-model="formData.isActive" type="checkbox" />
              <span>启用账号</span>
            </label>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="closeModal">取消</button>
          <button class="btn btn-primary" @click="saveAccount" :disabled="loading">
            {{ loading ? '保存中...' : '保存' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.checkbox-label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.checkbox-label input {
  width: 18px;
  height: 18px;
}

.btn-sm {
  padding: 6px 12px;
  font-size: 12px;
}
</style>
