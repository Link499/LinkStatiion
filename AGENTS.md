# O2O库存助手 - 项目规范

## 项目概述

O2O库存助手是一款帮助华为授权体验的商家管理多平台库存的桌面应用，支持京东秒送、美团闪购、抖店、饿了么等平台。

## 技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| 桌面框架 | Electron + Vue 3 | 跨平台桌面应用 |
| 核心引擎 | OpenClaw + Playwright | 浏览器自动化 |
| 数据存储 | SQLite + TypeORM | 本地轻量数据库 |
| 构建工具 | Vite + Electron Builder | 快速构建打包 |
| 前端框架 | Vue 3 + Pinia | 状态管理 |

## 项目结构

```
o2o-inventory-helper/
├── src/
│   ├── main/                      # Electron主进程
│   │   ├── index.ts              # 主进程入口
│   │   ├── preload.ts            # 预加载脚本
│   │   ├── ipc-handlers.ts       # IPC通信处理
│   │   ├── openclaw/             # OpenClaw核心引擎
│   │   │   ├── index.ts          # 引擎入口
│   │   │   ├── types.ts          # 类型定义
│   │   │   └── platforms/        # 各平台实现
│   │   │       ├── jd.ts        # 京东秒送
│   │   │       ├── meituan.ts   # 美团闪购
│   │   │       ├── douyin.ts    # 抖店
│   │   │       └── ele.ts       # 饿了么
│   │   └── database/             # 数据库层
│   │       ├── index.ts          # 数据库连接
│   │       ├── entities/         # 数据实体
│   │       └── services/         # 数据库服务
│   └── renderer/                 # 前端渲染进程
│       ├── main.ts              # 前端入口
│       ├── App.vue              # 根组件
│       ├── style.css            # 全局样式
│       ├── ipc/                 # IPC调用封装
│       │   ├── index.ts         # 主API
│       │   └── web-api.ts       # Web预览API
│       └── components/          # Vue组件
│           ├── Dashboard.vue    # 库存看板
│           ├── ProductCard.vue  # 产品卡片
│           ├── AccountList.vue  # 账号管理
│           ├── OperationLog.vue # 操作日志
│           └── Settings.vue     # 设置
├── resources/
│   └── product-list.json        # 18款产品清单
├── vite.config.ts               # Vite配置(Web预览)
├── vite.electron.config.ts.bak  # Vite配置(Electron)
└── package.json                 # 项目配置
```

## 开发命令

```bash
# Web预览模式
pnpm dev

# Electron开发模式
pnpm dev:electron

# 构建Web版本
pnpm build

# 构建Electron应用
pnpm build:electron
```

## 核心功能

### 1. 库存看板
- 显示所有产品的库存状态
- 支持按平台筛选
- 支持一键上架/下架
- 支持批量操作

### 2. 账号管理
- 添加/编辑/删除平台账号
- 密码加密存储
- 账号状态管理

### 3. 操作日志
- 记录所有库存操作
- 支持按状态筛选
- 支持清空日志

### 4. OpenClaw引擎
- Playwright浏览器自动化
- 多平台登录管理
- 库存检查与设置
- 反爬处理机制

## 数据库

### 数据表

#### accounts - 账号表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | int | 主键 |
| platform | string | 平台代码 |
| username | string | 用户名 |
| password | string | 密码(加密) |
| remark | string | 备注 |
| isActive | bool | 是否启用 |

#### products - 产品表
| 字段 | 类型 | 说明 |
|------|------|------|
| code | string | 产品编码(主键) |
| name | string | 产品名称 |
| category | string | 分类 |
| price | decimal | 价格 |
| unit | string | 单位 |
| isKeyProduct | bool | 是否为重点产品 |

#### operation_logs - 操作日志表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | int | 主键 |
| action | string | 操作类型 |
| productId | string | 产品编码 |
| quantity | int | 数量 |
| platforms | string | 平台列表 |
| result | string | 结果 |
| status | string | 状态 |
| createdAt | datetime | 创建时间 |

## API接口

### 账号相关
- `account:list` - 获取账号列表
- `account:save` - 保存账号
- `account:delete` - 删除账号
- `account:test` - 测试账号登录

### 库存相关
- `inventory:check` - 检查库存
- `inventory:set` - 设置库存
- `inventory:batch-set` - 批量设置库存

### 日志相关
- `log:list` - 获取日志列表
- `log:clear` - 清空日志

### 产品相关
- `product:list` - 获取产品列表
- `product:get` - 获取产品详情
- `product:update` - 更新产品

## 注意事项

1. **反爬处理**：使用 `--disable-blink-features=AutomationControlled` 隐藏自动化特征
2. **验证码处理**：MVP阶段建议使用有头模式，人工处理验证码
3. **批量操作延迟**：平台间添加 3-5 秒随机延迟，防止被风控
4. **密码加密**：使用 AES 加密存储密码

## 后续优化

1. 添加验证码自动识别
2. 支持更多平台
3. 数据同步与备份
4. 定时任务自动化
