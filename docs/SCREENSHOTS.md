# 用户手册截图复拍指南（隔离演示数据）

复拍用户手册截图时，使用独立的 `backend/data/docs-screenshots.db`，不要连接生产库或包含真实数据的开发库。

## 操作步骤（Windows PowerShell）

依次在三个终端执行：

```powershell
# 终端 1：初始化空截图数据库并启动后端
Set-Location backend
node scripts/seed-docs-screenshots.js init
$env:DB_PATH = (Join-Path (Get-Location) 'data\docs-screenshots.db')
$env:PORT = '3001'
npm run dev
```

```powershell
# 终端 2：后端启动至少 35 秒后播种（确保空数据库的调度器已完成初始化）
Set-Location backend
node scripts/seed-docs-screenshots.js seed
```

```powershell
# 终端 3：启动使用隔离后端的前端
Set-Location frontend
$env:VITE_API_PROXY_TARGET = 'http://localhost:3001'
.\node_modules\.bin\vite.cmd --host 127.0.0.1 --port 5175 --strictPort
```

## 截图要求

打开 `http://127.0.0.1:5175`，切换到英文界面；概览、项目、主机和服务截图使用 **All Projects**，拓扑图选择 **Atlas Commerce**。演示数据使用虚构名称和保留测试网段，服务告警关闭、主机监控关闭。截图文件位于 `docs/images/`。

---

# User Manual Screenshot Guide (Isolated Demo Data)

When retaking user manual screenshots, use the isolated `backend/data/docs-screenshots.db`; do not connect to a production or real-data development database.

## Steps (Windows PowerShell)

Run these commands in three separate terminals:

```powershell
# Terminal 1: initialize the empty screenshot database and start the backend
Set-Location backend
node scripts/seed-docs-screenshots.js init
$env:DB_PATH = (Join-Path (Get-Location) 'data\docs-screenshots.db')
$env:PORT = '3001'
npm run dev
```

```powershell
# Terminal 2: seed at least 35 seconds after backend startup so its empty scheduler has initialized
Set-Location backend
node scripts/seed-docs-screenshots.js seed
```

```powershell
# Terminal 3: start the frontend with the isolated backend proxy
Set-Location frontend
$env:VITE_API_PROXY_TARGET = 'http://localhost:3001'
.\node_modules\.bin\vite.cmd --host 127.0.0.1 --port 5175 --strictPort
```

## Screenshot Requirements

Open `http://127.0.0.1:5175` and switch to English. Use **All Projects** for the overview, projects, hosts, and services screenshots; select **Atlas Commerce** for the topology screenshot. Demo names are synthetic, addresses use a reserved test network, service alerts are disabled, and host monitoring is disabled. Screenshot files are in `docs/images/`.
