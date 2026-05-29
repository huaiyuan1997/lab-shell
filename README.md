# 🧪 鹰谷数字化实验室 - 轻量版

---

## 快速启动

### Windows
```bash
双击 start.bat
# 或命令行执行：
npm install && node server.js
```

### macOS / Linux
```bash
npm install && node server.js
```

### 访问地址
```
http://localhost:3000
```

---

## 默认账号

| 用户名 | 密码 | 角色 |
|-------|------|------|
| Pamqhy | a010565452 | 管理员 |

---

## 功能列表

- ✅ **登录/登出** — 简化版，无需验证码
- ✅ **仪表盘** — 项目/任务/实验统计概览
- ✅ **项目管理** — 创建/编辑/删除项目
- ✅ **任务管理** — 创建任务、设置优先级、进度追踪
- ✅ **实验记录本(ELN)** — 创建/编辑实验记录，支持 Markdown 格式
- ✅ **用户管理** — 添加/查看用户
- ✅ **个人信息** — 编辑昵称

---

## 技术栈

| 层 | 技术 |
|---|------|
| 后端 | Node.js + Express |
| 数据存储 | JSON 文件 (data/db.json) |
| 前端 | 纯 HTML + CSS + JS (无框架依赖) |

## 部署到云服务器

### 方案1: 直接部署 (有 Node.js 的服务器)

```bash
# 上传代码到服务器
scp -r lab-shell user@your-server:/opt/

# SSH 登录后执行
cd /opt/lab-shell
npm install

# 使用 pm2 持久化运行
npm install -g pm2
pm2 start server.js --name lab-shell
pm2 save
pm2 startup

# 现在可以通过 http://your-server-ip:3000 访问
```

### 方案2: 使用 Docker (需要 Docker 环境)

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package.json server.js ./
COPY public ./public
COPY data ./data
RUN npm install
EXPOSE 3000
CMD ["node", "server.js"]
```

```bash
docker build -t lab-shell .
docker run -d -p 3000:3000 --name lab lab-shell
```

### 方案3: 部署到 Railway (免费)

1. 注册 [Railway.app](https://railway.app)
2. 创建新项目 → Deploy from GitHub repo
3. 添加环境变量: 无需额外配置
4. Railway 会自动检测 Node.js 并启动

---

## 数据文件

所有数据存储在 `data/db.json`，可以直接编辑该文件手动修改数据。

## 注意事项

- 此版本为轻量演示版，所有数据存在本地 JSON 文件中
- 重启后数据保留
- 如需重置数据，删除 `data/db.json` 后重启即可
