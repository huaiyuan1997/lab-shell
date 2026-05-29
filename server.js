const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data', 'db.json');

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ---- 数据存储 (JSON文件) ----
function loadData() {
  try {
    if (!fs.existsSync(DATA_FILE)) return getDefaultData();
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(raw);
  } catch { return getDefaultData(); }
}

function saveData(data) {
  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function getDefaultData() {
  return {
    users: [
      { id: 1, username: 'Pamqhy', password: 'a010565452', nickname: '齐先生', role: 'admin' }
    ],
    projects: [
      { id: 1, name: '新药研发项目A', code: 'DRUG-A-2026', manager: '齐先生', status: '进行中', description: '新型小分子抑制剂研发', createdAt: '2026-01-15', deadline: '2026-12-31' },
      { id: 2, name: '化合物库建设', code: 'COMP-LIB-2026', manager: '齐先生', status: '已完成', description: '建立含5000个化合物的筛选库', createdAt: '2026-02-01', deadline: '2026-06-30' }
    ],
    tasks: [
      { id: 1, projectId: 1, name: '靶点验证', assignee: '齐先生', status: '已完成', progress: 100, priority: '高', createdAt: '2026-01-20', deadline: '2026-03-01' },
      { id: 2, projectId: 1, name: '先导化合物筛选', assignee: '齐先生', status: '进行中', progress: 60, priority: '高', createdAt: '2026-03-05', deadline: '2026-07-01' },
      { id: 3, projectId: 1, name: '体外活性测试', assignee: '齐先生', status: '待开始', progress: 0, priority: '中', createdAt: '2026-05-01', deadline: '2026-08-01' }
    ],
    experiments: [
      { id: 1, projectId: 1, title: '化合物XXX的合成实验', content: '## 实验目的\n合成目标化合物XXX\n\n## 实验步骤\n1. 称取原料A 5.0g\n2. 加入溶剂B 50mL\n3. 升温至80°C反应2h\n4. TLC监测反应进程\n\n## 实验结果\n得到白色固体3.2g，收率65%', status: '已完成', createdBy: '齐先生', createdAt: '2026-02-15', updatedAt: '2026-02-16' },
      { id: 2, projectId: 1, title: 'HPLC纯度分析', content: '## 实验目的\n测定化合物XXX的纯度\n\n## 实验方法\n- HPLC条件：C18色谱柱\n- 流动相：乙腈/水=70/30\n- 检测波长：254nm\n\n## 结果\n纯度>98%，符合要求', status: '已完成', createdBy: '齐先生', createdAt: '2026-02-20', updatedAt: '2026-02-20' }
    ],
    nextId: { project: 3, task: 4, experiment: 3, user: 2 }
  };
}

// ---- Auth中间件 (简易版) ----
function auth(req, res, next) {
  const token = req.headers['x-auth-token'];
  if (!token) return res.status(401).json({ error: '未登录' });
  req.userId = parseInt(token);
  const db = loadData();
  req.user = db.users.find(u => u.id === req.userId);
  if (!req.user) return res.status(401).json({ error: '用户不存在' });
  req.db = db;
  next();
}

// ---- API路由 ----

// 登录
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const db = loadData();
  const user = db.users.find(u => u.username === username && u.password === password);
  if (!user) return res.status(401).json({ error: '账号或密码错误' });
  res.json({ status: '1', data: { user: { id: user.id, username: user.username, nickname: user.nickname, role: user.role } } });
});

// 获取当前用户
app.get('/api/me', auth, (req, res) => {
  const { id, username, nickname, role } = req.user;
  res.json({ id, username, nickname, role });
});

// 仪表盘统计
app.get('/api/dashboard', auth, (req, res) => {
  const db = req.db;
  res.json({
    projectCount: db.projects.length,
    taskCount: db.tasks.length,
    experimentCount: db.experiments.length,
    completedTasks: db.tasks.filter(t => t.status === '已完成').length,
    activeProjects: db.projects.filter(p => p.status === '进行中').length
  });
});

// ---- 项目管理 ----
app.get('/api/projects', auth, (req, res) => {
  res.json(req.db.projects);
});

app.get('/api/projects/:id', auth, (req, res) => {
  const p = req.db.projects.find(p => p.id === parseInt(req.params.id));
  if (!p) return res.status(404).json({ error: '项目不存在' });
  res.json(p);
});

app.post('/api/projects', auth, (req, res) => {
  const db = req.db;
  const { name, code, description, deadline } = req.body;
  if (!name) return res.status(400).json({ error: '项目名不能为空' });
  const p = {
    id: db.nextId.project++,
    name, code: code || `P${Date.now()}`,
    manager: req.user.nickname,
    status: '进行中',
    description: description || '',
    createdAt: new Date().toISOString().split('T')[0],
    deadline: deadline || ''
  };
  db.projects.push(p);
  saveData(db);
  res.json(p);
});

app.put('/api/projects/:id', auth, (req, res) => {
  const db = req.db;
  const p = db.projects.find(p => p.id === parseInt(req.params.id));
  if (!p) return res.status(404).json({ error: '项目不存在' });
  Object.assign(p, req.body, { id: p.id });
  saveData(db);
  res.json(p);
});

app.delete('/api/projects/:id', auth, (req, res) => {
  const db = req.db;
  const idx = db.projects.findIndex(p => p.id === parseInt(req.params.id));
  if (idx === -1) return res.status(404).json({ error: '项目不存在' });
  db.projects.splice(idx, 1);
  db.tasks = db.tasks.filter(t => t.projectId !== parseInt(req.params.id));
  db.experiments = db.experiments.filter(e => e.projectId !== parseInt(req.params.id));
  saveData(db);
  res.json({ success: true });
});

// ---- 任务管理 ----
app.get('/api/projects/:id/tasks', auth, (req, res) => {
  res.json(req.db.tasks.filter(t => t.projectId === parseInt(req.params.id)));
});

app.post('/api/tasks', auth, (req, res) => {
  const db = req.db;
  const { projectId, name, assignee, deadline, priority } = req.body;
  if (!name) return res.status(400).json({ error: '任务名不能为空' });
  const task = {
    id: db.nextId.task++,
    projectId: parseInt(projectId),
    name, assignee: assignee || req.user.nickname,
    status: '待开始', progress: 0,
    priority: priority || '中',
    createdAt: new Date().toISOString().split('T')[0],
    deadline: deadline || ''
  };
  db.tasks.push(task);
  saveData(db);
  res.json(task);
});

app.put('/api/tasks/:id', auth, (req, res) => {
  const db = req.db;
  const task = db.tasks.find(t => t.id === parseInt(req.params.id));
  if (!task) return res.status(404).json({ error: '任务不存在' });
  Object.assign(task, req.body, { id: task.id });
  if (task.progress >= 100) task.status = '已完成';
  saveData(db);
  res.json(task);
});

app.delete('/api/tasks/:id', auth, (req, res) => {
  const db = req.db;
  const idx = db.tasks.findIndex(t => t.id === parseInt(req.params.id));
  if (idx === -1) return res.status(404).json({ error: '任务不存在' });
  db.tasks.splice(idx, 1);
  saveData(db);
  res.json({ success: true });
});

// ---- 实验记录本 ----
app.get('/api/projects/:id/experiments', auth, (req, res) => {
  res.json(req.db.experiments.filter(e => e.projectId === parseInt(req.params.id)));
});

app.get('/api/experiments', auth, (req, res) => {
  res.json(req.db.experiments);
});

app.get('/api/experiments/:id', auth, (req, res) => {
  const e = req.db.experiments.find(e => e.id === parseInt(req.params.id));
  if (!e) return res.status(404).json({ error: '实验不存在' });
  res.json(e);
});

app.post('/api/experiments', auth, (req, res) => {
  const db = req.db;
  const { projectId, title, content } = req.body;
  if (!title) return res.status(400).json({ error: '标题不能为空' });
  const exp = {
    id: db.nextId.experiment++,
    projectId: parseInt(projectId) || null,
    title, content: content || '',
    status: '草稿',
    createdBy: req.user.nickname,
    createdAt: new Date().toISOString().split('T')[0],
    updatedAt: new Date().toISOString().split('T')[0]
  };
  db.experiments.push(exp);
  saveData(db);
  res.json(exp);
});

app.put('/api/experiments/:id', auth, (req, res) => {
  const db = req.db;
  const exp = db.experiments.find(e => e.id === parseInt(req.params.id));
  if (!exp) return res.status(404).json({ error: '实验不存在' });
  Object.assign(exp, req.body, { id: exp.id, updatedAt: new Date().toISOString().split('T')[0] });
  saveData(db);
  res.json(exp);
});

app.delete('/api/experiments/:id', auth, (req, res) => {
  const db = req.db;
  const idx = db.experiments.findIndex(e => e.id === parseInt(req.params.id));
  if (idx === -1) return res.status(404).json({ error: '实验不存在' });
  db.experiments.splice(idx, 1);
  saveData(db);
  res.json({ success: true });
});

// ---- 用户管理 ----
app.get('/api/users', auth, (req, res) => {
  res.json(req.db.users.map(u => ({ id: u.id, username: u.username, nickname: u.nickname, role: u.role })));
});

app.post('/api/users', auth, (req, res) => {
  const db = req.db;
  const { username, password, nickname } = req.body;
  if (!username || !password) return res.status(400).json({ error: '用户名和密码不能为空' });
  if (db.users.find(u => u.username === username)) return res.status(400).json({ error: '用户名已存在' });
  const user = { id: db.nextId.user++, username, password, nickname: nickname || username, role: 'member' };
  db.users.push(user);
  saveData(db);
  res.json({ id: user.id, username: user.username, nickname: user.nickname, role: user.role });
});

// 前端入口 - 所有未匹配的路由返回 index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n  🧪 鹰谷数字化实验室 轻量版`);
  console.log(`  ─────────────────────────────`);
  console.log(`  地址: http://localhost:${PORT}`);
  console.log(`  账号: Pamqhy`);
  console.log(`  密码: a010565452`);
  console.log(`  ─────────────────────────────\n`);
});
