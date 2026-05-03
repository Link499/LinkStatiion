<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { api } from '../ipc'

// 版本信息
const versionInfo = ref({
  app: '',
  electron: '',
  chrome: '',
  node: ''
})

// 加载版本信息
async function loadVersionInfo() {
  try {
    versionInfo.value = await api.system.getVersion()
  } catch (error) {
    console.error('获取版本信息失败:', error)
  }
}

// 打开外部链接
async function openLink(url: string) {
  try {
    await api.system.openExternal(url)
  } catch (error) {
    console.error('打开链接失败:', error)
  }
}

onMounted(() => {
  loadVersionInfo()
})
</script>

<template>
  <div class="settings">
    <div class="card">
      <div class="card-header">
        <h2 class="card-title">设置</h2>
      </div>

      <!-- 关于 -->
      <div class="settings-section">
        <h3 class="section-title">关于</h3>
        <div class="info-list">
          <div class="info-item">
            <span class="info-label">应用版本</span>
            <span class="info-value">{{ versionInfo.app || '1.0.0' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">Electron</span>
            <span class="info-value">{{ versionInfo.electron || '-' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">Chrome</span>
            <span class="info-value">{{ versionInfo.chrome || '-' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">Node.js</span>
            <span class="info-value">{{ versionInfo.node || '-' }}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h2 class="card-title">使用说明</h2>
      </div>

      <div class="settings-section">
        <div class="guide-content">
          <h4>功能介绍</h4>
          <p>O2O库存助手是一款帮助奶茶店商家管理多平台库存的工具，支持京东秒送、美团闪购、抖店、饿了么等平台。</p>

          <h4>使用步骤</h4>
          <ol>
            <li>在「账号管理」中添加各平台的登录账号</li>
            <li>点击「测试」按钮验证账号是否可用</li>
            <li>在「库存看板」中查看和批量管理库存</li>
            <li>使用「一键上架」和「一键下架」功能批量操作</li>
          </ol>

          <h4>注意事项</h4>
          <ul>
            <li>批量操作会有 3-5 秒的随机延迟，防止被平台风控</li>
            <li>建议先测试单个产品，确认无误后再批量操作</li>
            <li>遇到验证码时请手动处理，工具会自动等待</li>
            <li>定期检查账号状态，确保登录有效</li>
          </ul>

          <h4>常见问题</h4>
          <div class="faq-item">
            <strong>Q: 登录失败怎么办？</strong>
            <p>A: 检查账号密码是否正确，平台是否需要验证码，确认网络连接正常。</p>
          </div>
          <div class="faq-item">
            <strong>Q: 批量操作中断怎么办？</strong>
            <p>A: 可以在「操作日志」中查看已完成的部分，重新执行未成功的操作。</p>
          </div>
          <div class="faq-item">
            <strong>Q: 如何修改产品信息？</strong>
            <p>A: 目前产品信息需要手动同步，后续版本会支持自动同步。</p>
          </div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h2 class="card-title">快捷入口</h2>
      </div>

      <div class="settings-section">
        <div class="link-grid">
          <button class="link-card" @click="openLink('https://store.jddj.com/')">
            <span class="link-icon platform-jd">京</span>
            <span class="link-text">京东商家后台</span>
          </button>
          <button class="link-card" @click="openLink('https://e.meituan.com/')">
            <span class="link-icon platform-meituan">美</span>
            <span class="link-text">美团商家后台</span>
          </button>
          <button class="link-card" @click="openLink('https://haohuo.jinritemai.com/')">
            <span class="link-icon platform-douyin">抖</span>
            <span class="link-text">抖店商家后台</span>
          </button>
          <button class="link-card" @click="openLink('https://merchant.ele.me/')">
            <span class="link-icon platform-ele">饿</span>
            <span class="link-text">饿了么商家后台</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.settings-section {
  margin-bottom: 24px;
}

.settings-section:last-child {
  margin-bottom: 0;
}

.section-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-secondary);
  margin-bottom: 16px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.info-list {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}

.info-item {
  display: flex;
  justify-content: space-between;
  padding: 12px 16px;
  background: var(--bg-gray);
  border-radius: var(--radius-md);
}

.info-label {
  color: var(--text-secondary);
}

.info-value {
  font-weight: 500;
  font-family: monospace;
}

.guide-content h4 {
  font-size: 16px;
  margin: 20px 0 12px;
  color: var(--text-primary);
}

.guide-content h4:first-child {
  margin-top: 0;
}

.guide-content p {
  color: var(--text-secondary);
  line-height: 1.8;
  margin-bottom: 12px;
}

.guide-content ol,
.guide-content ul {
  color: var(--text-secondary);
  line-height: 2;
  padding-left: 24px;
}

.guide-content li {
  margin-bottom: 4px;
}

.faq-item {
  margin-bottom: 16px;
  padding: 12px 16px;
  background: var(--bg-gray);
  border-radius: var(--radius-md);
}

.faq-item strong {
  display: block;
  margin-bottom: 8px;
  color: var(--text-primary);
}

.faq-item p {
  margin: 0;
  color: var(--text-secondary);
}

.link-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}

.link-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  background: var(--bg-gray);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all 0.2s;
}

.link-card:hover {
  border-color: var(--primary-color);
  background: var(--bg-white);
}

.link-icon {
  width: 40px;
  height: 40px;
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  font-weight: 700;
  color: white;
}

.link-icon.platform-jd { background: #e2372a; }
.link-icon.platform-meituan { background: #ffc300; color: #333; }
.link-icon.platform-douyin { background: #161823; }
.link-icon.platform-ele { background: #0080ff; }

.link-text {
  font-weight: 500;
}
</style>
