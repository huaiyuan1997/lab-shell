const express = require('express');
const fs = require('fs');
const path = require('path');
const fileUpload = require('express-fileupload');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data', 'db.json');
const UPLOAD_DIR = path.join(__dirname, 'public', 'uploads');

app.use(express.json({limit:'50mb'}));
app.use(express.urlencoded({limit:'50mb', extended: true}));
app.use(fileUpload({ limits: { fileSize: 100 * 1024 * 1024 }, createParentPath: true }));
app.use(express.static(path.join(__dirname, 'public')));

if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

function now() {
  return new Date().toISOString().split('T')[0];
}
function nowTime() {
  return new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-');
}

function loadData() {
  try {
    if (!fs.existsSync(DATA_FILE)) return getDefaultData();
    const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    // Migrate old data
    if (!data.messages) data.messages = getDefaultData().messages;
    if (!data.schedule) data.schedule = getDefaultData().schedule;
    if (!data.activityLogs) data.activityLogs = getDefaultData().activityLogs;
    if (!data.nextId) data.nextId = getDefaultData().nextId;
    if (data.nextId && !data.nextId.activityLog) data.nextId.activityLog = data.activityLogs.length + 1;
    if (data.nextId && !data.nextId.message) data.nextId.message = 6;
    if (data.nextId && !data.nextId.schedule) data.nextId.schedule = 4;
    // Migrate experiments to add versions array if missing
    data.experiments.forEach(e => {
      if (!e.versions) e.versions = [];
      if (!e.signHistory) e.signHistory = [];
      if (!e.smiles) e.smiles = '';
      if (!e.files) e.files = [];
    });
    // Sync admin password from default data (for password changes)
    const defaultUser = getDefaultData().users[0];
    const admin = data.users.find(u => u.id === 1);
    if (admin) admin.password = defaultUser.password;
    return data;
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
      { id: 1, username: 'Pamqhy', password: '123456', nickname: '齐先生', role: 'admin', company: '潘普洛纳生物', department: '研发部', title: '总监', email: '', phone: '', leader: '' }
    ],
    projects: [
      { id: 1, name: '新药研发项目A', code: 'DRUG-A-2026', manager: '齐先生', status: '进行中', description: '新型小分子抑制剂研发', createdAt: '2026-01-15', deadline: '2026-12-31' },
      { id: 2, name: '化合物库建设', code: 'COMP-LIB-2026', manager: '齐先生', status: '已完成', description: '建立含5000个化合物的筛选库', createdAt: '2026-02-01', deadline: '2026-06-30' },
      { id: 3, name: '先导化合物优化', code: 'LEAD-OPT-2026', manager: '齐先生', status: '进行中', description: '对先导化合物进行结构优化', createdAt: '2026-03-15', deadline: '2026-09-30' },
      { id: 4, name: '体外药效评价', code: 'INVIVO-2026', manager: '齐先生', status: '进行中', description: '化合物的体外活性及毒性评价', createdAt: '2026-04-01', deadline: '2026-08-31' },
    ],
    tasks: [
      { id: 1, projectId: 1, name: '靶点验证', assignee: '齐先生', status: '已完成', progress: 100, priority: '高', createdAt: '2026-01-20', deadline: '2026-03-01' },
      { id: 2, projectId: 1, name: '先导化合物筛选', assignee: '齐先生', status: '进行中', progress: 60, priority: '高', createdAt: '2026-03-05', deadline: '2026-07-01' },
      { id: 3, projectId: 1, name: '体外活性测试', assignee: '齐先生', status: '待开始', progress: 0, priority: '中', createdAt: '2026-05-01', deadline: '2026-08-01' },
      { id: 4, projectId: 3, name: '化合物结构改造', assignee: '李博士', status: '进行中', progress: 40, priority: '高', createdAt: '2026-03-20', deadline: '2026-07-15' },
      { id: 5, projectId: 3, name: 'ADMET预测分析', assignee: '张工', status: '进行中', progress: 25, priority: '中', createdAt: '2026-04-10', deadline: '2026-08-01' },
      { id: 6, projectId: 4, name: '细胞活性测试', assignee: '林女士', status: '待开始', progress: 0, priority: '高', createdAt: '2026-04-15', deadline: '2026-07-30' },
    ],
    experiments: [
      {
        id: 1, projectId: 1, title: '化合物XXX的合成实验',
        content: '## 实验目的\n合成目标化合物XXX\n\n## 实验步骤\n1. 称取原料A 5.0g\n2. 加入溶剂B 50mL\n3. 升温至80°C反应2h\n4. TLC监测反应进程\n\n## 实验结果\n得到白色固体3.2g，收率65%',
        status: '草稿', createdBy: '齐先生', createdAt: '2026-02-15', updatedAt: '2026-02-16',
        smiles: 'CC(=O)Oc1ccccc1C(=O)O', files: [],
        versions: [], signHistory: []
      },
      {
        id: 2, projectId: 1, title: 'HPLC纯度分析',
        content: '## 实验目的\n测定化合物XXX的纯度\n\n## 实验方法\n- HPLC条件：C18色谱柱\n- 流动相：乙腈/水=70/30\n- 检测波长：254nm\n\n## 结果\n纯度>98%，符合要求',
        status: '已签批', createdBy: '齐先生', createdAt: '2026-02-20', updatedAt: '2026-02-20',
        smiles: '', files: [],
        versions: [], signHistory: [
          { action: '提交', user: '齐先生', time: '2026-02-25 14:30', comment: '' },
          { action: '签批', user: '刘家辉', time: '2026-02-28 09:15', comment: '审核通过，数据完整' }
        ]
      },
      {
        id: 3, projectId: 1, title: 'NMR结构确证',
        content: '## 实验目的\n确证化合物XXX的结构\n\n## 仪器\nBruker 400MHz NMR\n\n## 结果\n1H NMR (400MHz, CDCl3): δ 7.26-7.32 (m, 5H), 3.68 (s, 3H), 2.45 (t, 2H), 1.62 (m, 2H)\n\n结论：结构与目标一致',
        status: '已提交', createdBy: '齐先生', createdAt: '2026-03-10', updatedAt: '2026-03-10',
        smiles: 'c1ccccc1', files: [],
        versions: [], signHistory: [
          { action: '提交', user: '齐先生', time: '2026-03-12 11:00', comment: '请审核' }
        ]
      },
    ],
    messages: [
      { id: 1, type: 'Plug', title: '系统通知', content: '欢迎使用数字化实验室管理系统', time: '2026-05-29 10:30', read: true },
      { id: 2, type: 'InProject', title: '项目状态更新', content: '项目"新药研发项目A"状态已更新', time: '2026-05-29 09:15', read: true },
      { id: 3, type: 'InELN', title: '实验记录提交', content: '实验记录"HPLC纯度分析"已提交审核', time: '2026-05-28 16:45', read: true },
      { id: 4, type: 'Plug', title: '账号安全提醒', content: '您的账号在异地登录，请注意安全', time: '2026-05-30 08:12', read: false },
      { id: 5, type: 'InProject', title: '任务分配提醒', content: '您被分配了新的任务"体外活性测试"', time: '2026-06-01 14:30', read: false },
    ],
    schedule: [
      { id: 1, title: '项目组周会', date: '2026-06-03', time: '10:00', location: '会议室A', remind: true },
      { id: 2, title: '实验数据分析讨论', date: '2026-06-05', time: '14:00', location: '会议室B', remind: false },
      { id: 3, title: '季度总结汇报', date: '2026-06-15', time: '09:00', location: '报告厅', remind: true },
    ],
    activityLogs: [
      { id: 1, time: '2026-05-29 10:30', app: 'Plug', user: '齐先生', content: '用户登录系统', entityType: '', entityId: null },
      { id: 2, time: '2026-05-29 09:15', app: 'InProject', user: '齐先生', content: '创建项目"新药研发项目A"', entityType: 'project', entityId: 1 },
      { id: 3, time: '2026-05-28 16:45', app: 'InELN', user: '齐先生', content: '提交实验记录"HPLC纯度分析"', entityType: 'experiment', entityId: 2 },
      { id: 4, time: '2026-06-01 09:30', app: 'InProject', user: '齐先生', content: '创建任务"体外活性测试"', entityType: 'task', entityId: 3 },
      { id: 5, time: '2026-06-02 10:00', app: 'InProject', user: '齐先生', content: '更新项目"先导化合物优化"进度', entityType: 'project', entityId: 3 },
    ],
    nextId: { project: 5, task: 7, experiment: 4, user: 2, message: 6, schedule: 4, activityLog: 6 }
  };
}

// ============== 审计追踪 (核心FDA功能) ==============
function addLog(db, app, user, content, entityType, entityId) {
  if (!db.activityLogs) db.activityLogs = [];
  if (!db.nextId) db.nextId = {};
  if (!db.nextId.activityLog) db.nextId.activityLog = 1;
  const log = {
    id: db.nextId.activityLog++,
    time: nowTime(),
    app, user, content,
    entityType: entityType || '',
    entityId: entityId || null
  };
  db.activityLogs.push(log);
  if (db.activityLogs.length > 500) db.activityLogs = db.activityLogs.slice(-500);
  saveData(db);
}

// ============== FDA合规检查 ==============
const EXP_LOCKED_STATUSES = ['已提交', '已签批'];

function checkExpLocked(e) {
  if (EXP_LOCKED_STATUSES.includes(e.status)) {
    return `实验记录已"${e.status}"，根据数据完整性要求（ALCOA原则），已锁定不可修改或删除`;
  }
  return null;
}

function auth(req, res, next) {
  const token = req.headers['x-auth-token'];
  if (!token) return res.status(401).json({ error: '未登录' });
  const db = loadData();
  const user = db.users.find(u => u.id === parseInt(token));
  if (!user) return res.status(401).json({ error: '用户不存在' });
  req.user = user; req.db = db; next();
}

// ============== 登录 ==============
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const db = loadData();
  const user = db.users.find(u => u.username === username && u.password === password);
  if (!user) return res.status(401).json({ error: '账号或密码错误' });
  addLog(db, 'Plug', user.nickname, '用户登录系统');
  res.json({ status: '1', data: { user: { id: user.id, username: user.username, nickname: user.nickname, company: user.company, role: user.role } } });
});

app.get('/api/me', auth, (req, res) => {
  const { password, ...safe } = req.user;
  res.json(safe);
});

// ============== 仪表盘 ==============
app.get('/api/dashboard', auth, (req, res) => {
  const db = req.db;
  res.json({
    projectCount: db.projects.length,
    activeProjects: db.projects.filter(p => p.status === '进行中').length,
    taskCount: db.tasks.length,
    completedTasks: db.tasks.filter(t => t.status === '已完成').length,
    experimentCount: db.experiments.length,
    signedExperiments: db.experiments.filter(e => e.status === '已签批').length
  });
});

// ============== 项目管理 ==============
app.get('/api/projects', auth, (req, res) => res.json(req.db.projects));
app.get('/api/projects/:id', auth, (req, res) => {
  const p = req.db.projects.find(x => x.id === parseInt(req.params.id));
  if (!p) return res.status(404).json({ error: '项目不存在' });
  res.json(p);
});
app.post('/api/projects', auth, (req, res) => {
  const db = req.db;
  const { name, code, description, deadline } = req.body;
  if (!name) return res.status(400).json({ error: '项目名不能为空' });
  const p = {
    id: db.nextId.project++, name,
    code: code || `P${Date.now()}`,
    manager: req.user.nickname, status: '进行中',
    description: description || '',
    createdAt: now(), deadline: deadline || ''
  };
  db.projects.push(p); saveData(db);
  addLog(db, 'InProject', req.user.nickname, `创建项目"${name}"`, 'project', p.id);
  res.json(p);
});
app.put('/api/projects/:id', auth, (req, res) => {
  const db = req.db;
  const p = db.projects.find(x => x.id === parseInt(req.params.id));
  if (!p) return res.status(404).json({ error: '项目不存在' });
  Object.assign(p, req.body, { id: p.id });
  saveData(db);
  addLog(db, 'InProject', req.user.nickname, `更新项目"${p.name}"`, 'project', p.id);
  res.json(p);
});
app.delete('/api/projects/:id', auth, (req, res) => {
  const db = req.db;
  const id = parseInt(req.params.id);
  const p = db.projects.find(x => x.id === id);
  db.projects = db.projects.filter(x => x.id !== id);
  db.tasks = db.tasks.filter(t => t.projectId !== id);
  db.experiments = db.experiments.filter(e => e.projectId !== id);
  saveData(db);
  if (p) addLog(db, 'InProject', req.user.nickname, `删除项目"${p.name}"`, 'project', id);
  res.json({ success: true });
});

// ============== 任务管理 ==============
app.get('/api/projects/:id/tasks', auth, (req, res) => {
  res.json(req.db.tasks.filter(t => t.projectId === parseInt(req.params.id)));
});
app.post('/api/tasks', auth, (req, res) => {
  const db = req.db;
  const { projectId, name, assignee, priority, deadline, progress } = req.body;
  if (!name) return res.status(400).json({ error: '任务名不能为空' });
  const t = {
    id: db.nextId.task++, projectId: parseInt(projectId), name,
    assignee: assignee || req.user.nickname,
    status: progress >= 100 ? '已完成' : '进行中',
    progress: progress || 0, priority: priority || '中',
    createdAt: now(), deadline: deadline || ''
  };
  db.tasks.push(t); saveData(db);
  addLog(db, 'InProject', req.user.nickname, `创建任务"${name}"`, 'task', t.id);
  res.json(t);
});
app.put('/api/tasks/:id', auth, (req, res) => {
  const db = req.db;
  const t = db.tasks.find(x => x.id === parseInt(req.params.id));
  if (!t) return res.status(404).json({ error: '任务不存在' });
  Object.assign(t, req.body, { id: t.id });
  if (t.progress >= 100) t.status = '已完成';
  else if (t.progress > 0) t.status = '进行中';
  saveData(db);
  res.json(t);
});
app.delete('/api/tasks/:id', auth, (req, res) => {
  const db = req.db;
  db.tasks = db.tasks.filter(t => t.id !== parseInt(req.params.id));
  saveData(db);
  res.json({ success: true });
});

// ============== 附件上传 ==============
app.post('/api/upload', auth, (req, res) => {
  if (!req.files || !req.files.file) return res.status(400).json({ error: '未选择文件' });
  const file = req.files.file;
  const ext = path.extname(file.name);
  const safeName = `${Date.now()}_${Math.random().toString(36).slice(2,8)}${ext}`;
  const targetPath = path.join(UPLOAD_DIR, safeName);
  file.mv(targetPath, (err) => {
    if (err) return res.status(500).json({ error: '上传失败' });
    res.json({ filename: safeName, originalName: file.name, size: file.size, url: `/uploads/${safeName}` });
  });
});

app.post('/api/upload/delete', auth, (req, res) => {
  const { url } = req.body;
  if (!url) return res.status(400).json({ error: '缺少参数' });
  const filePath = path.join(__dirname, 'public', url);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  res.json({ success: true });
});

// ============== 实验记录（含FDA数据完整性功能） ==============
app.get('/api/experiments', auth, (req, res) => res.json(req.db.experiments));

app.get('/api/experiments/:id', auth, (req, res) => {
  const e = req.db.experiments.find(x => x.id === parseInt(req.params.id));
  if (!e) return res.status(404).json({ error: '实验不存在' });
  res.json(e);
});

app.get('/api/experiments/:id/versions', auth, (req, res) => {
  const e = req.db.experiments.find(x => x.id === parseInt(req.params.id));
  if (!e) return res.status(404).json({ error: '实验不存在' });
  res.json({ current: { title: e.title, content: e.content }, versions: e.versions || [] });
});

// 创建实验记录
app.post('/api/experiments', auth, (req, res) => {
  const db = req.db;
  const { projectId, title, content } = req.body;
  if (!title) return res.status(400).json({ error: '标题不能为空' });
  const e = {
    id: db.nextId.experiment++, projectId: projectId || null,
    title, content: content || '', status: '草稿',
    smiles: req.body.smiles || '', molfile: req.body.molfile || '', drawing: req.body.drawing || '', files: [],
    createdBy: req.user.nickname,
    createdAt: now(), updatedAt: now(),
    versions: [], signHistory: []
  };
  db.experiments.push(e); saveData(db);
  addLog(db, 'InELN', req.user.nickname, `创建实验记录"${title}"`, 'experiment', e.id);
  res.json(e);
});

// 更新实验记录 — FDA锁定检查：已提交/已签批不可修改
app.put('/api/experiments/:id', auth, (req, res) => {
  const db = req.db;
  const e = db.experiments.find(x => x.id === parseInt(req.params.id));
  if (!e) return res.status(404).json({ error: '实验不存在' });

  const lockMsg = checkExpLocked(e);
  if (lockMsg) return res.status(403).json({ error: lockMsg });

  // 保存旧版本（版本控制）
  if (!e.versions) e.versions = [];
  e.versions.push({
    title: e.title, content: e.content, status: e.status,
    updatedBy: req.user.nickname,
    updatedAt: e.updatedAt
  });
  if (e.versions.length > 50) e.versions = e.versions.slice(-50);

  // 更新
  Object.assign(e, req.body, { id: e.id, updatedAt: now() });
  saveData(db);
  addLog(db, 'InELN', req.user.nickname, `编辑实验记录"${e.title}"（版本 ${e.versions.length}）`, 'experiment', e.id);
  res.json(e);
});

// 删除实验记录 — FDA锁定检查：已提交/已签批不可删除
app.delete('/api/experiments/:id', auth, (req, res) => {
  const db = req.db;
  const e = db.experiments.find(x => x.id === parseInt(req.params.id));
  const lockMsg = e ? checkExpLocked(e) : null;
  if (lockMsg) return res.status(403).json({ error: lockMsg });

  db.experiments = db.experiments.filter(x => x.id !== parseInt(req.params.id));
  saveData(db);
  res.json({ success: true });
});

// 提交实验记录 — 草稿→已提交
app.post('/api/experiments/:id/submit', auth, (req, res) => {
  const db = req.db;
  const e = db.experiments.find(x => x.id === parseInt(req.params.id));
  if (!e) return res.status(404).json({ error: '实验不存在' });
  if (e.status !== '草稿') return res.status(400).json({ error: `当前状态为"${e.status}"，不能重复提交` });

  e.status = '已提交';
  e.updatedAt = now();
  if (!e.signHistory) e.signHistory = [];
  e.signHistory.push({ action: '提交', user: req.user.nickname, time: nowTime(), comment: req.body.comment || '' });
  saveData(db);
  addLog(db, 'InELN', req.user.nickname, `提交实验记录"${e.title}"`, 'experiment', e.id);
  res.json(e);
});

// 签批实验记录 — 已提交→已签批（FDA最终锁定）
app.post('/api/experiments/:id/approve', auth, (req, res) => {
  const db = req.db;
  const e = db.experiments.find(x => x.id === parseInt(req.params.id));
  if (!e) return res.status(404).json({ error: '实验不存在' });
  if (e.status !== '已提交') return res.status(400).json({ error: `当前状态为"${e.status}"，只能对"已提交"的记录进行签批` });

  e.status = '已签批';
  e.updatedAt = now();
  if (!e.signHistory) e.signHistory = [];
  e.signHistory.push({ action: '签批', user: req.user.nickname, time: nowTime(), comment: req.body.comment || '审核通过' });
  saveData(db);
  addLog(db, 'InELN', req.user.nickname, `签批实验记录"${e.title}"（🔒 已锁定）`, 'experiment', e.id);
  res.json(e);
});

// ============== 用户管理 ==============
app.get('/api/users', auth, (req, res) => {
  res.json(req.db.users.map(u => ({
    id: u.id, username: u.username, nickname: u.nickname,
    role: u.role, department: u.department, company: u.company
  })));
});
app.post('/api/users', auth, (req, res) => {
  const db = req.db;
  const { username, password, nickname } = req.body;
  if (!username || !password) return res.status(400).json({ error: '用户名和密码不能为空' });
  if (db.users.find(u => u.username === username)) return res.status(400).json({ error: '用户名已存在' });
  const user = {
    id: db.nextId.user++, username, password,
    nickname: nickname || username, role: 'member',
    company: '', department: '', title: '', email: '', phone: '', leader: ''
  };
  db.users.push(user); saveData(db);
  res.json({ id: user.id, username: user.username, nickname: user.nickname, role: user.role });
});

// ============== 个人信息 ==============
app.put('/api/profile', auth, (req, res) => {
  const db = req.db;
  const user = db.users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: '用户不存在' });
  Object.assign(user, req.body, { id: user.id });
  saveData(db);
  res.json({ success: true });
});

// ============== 消息中心 ==============
app.get('/api/messages', auth, (req, res) => {
  const db = req.db;
  const { type } = req.query;
  let msgs = db.messages;
  if (type && type !== 'all') msgs = msgs.filter(m => m.type === type);
  res.json(msgs);
});
app.post('/api/messages/read', auth, (req, res) => {
  const db = req.db;
  const { id } = req.body;
  if (id) { const m = db.messages.find(x => x.id === id); if (m) m.read = true; }
  else db.messages.forEach(m => m.read = true);
  saveData(db); res.json({ success: true });
});
app.post('/api/messages/read-all', auth, (req, res) => {
  const db = req.db;
  db.messages.forEach(m => m.read = true);
  saveData(db); res.json({ success: true });
});

// ============== 日程管理 ==============
app.get('/api/schedule', auth, (req, res) => res.json(req.db.schedule));
app.post('/api/schedule', auth, (req, res) => {
  const db = req.db;
  const { title, date, time, location, remind } = req.body;
  if (!title || !date) return res.status(400).json({ error: '标题和日期不能为空' });
  const s = { id: db.nextId.schedule++, title, date, time: time || '', location: location || '', remind: !!remind };
  db.schedule.push(s); saveData(db);
  res.json(s);
});
app.delete('/api/schedule/:id', auth, (req, res) => {
  const db = req.db;
  db.schedule = db.schedule.filter(s => s.id !== parseInt(req.params.id));
  saveData(db); res.json({ success: true });
});

// ============== 活动日志（审计追踪查看） ==============
app.get('/api/activity-logs', auth, (req, res) => {
  const db = req.db;
  const { app, limit: lim, entityType, entityId } = req.query;
  let logs = db.activityLogs;
  if (app && app !== 'all') logs = logs.filter(l => l.app === app);
  if (entityType) logs = logs.filter(l => l.entityType === entityType);
  if (entityId) logs = logs.filter(l => l.entityId === parseInt(entityId));
  logs.sort((a, b) => b.id - a.id);
  if (lim) logs = logs.slice(0, parseInt(lim));
  res.json(logs);
});

// ============== HTML入口 ==============
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n  🧪 数字化实验室（FDA数据完整性版）`);
  console.log(`  ──────────────────────────────────`);
  console.log(`  地址: http://localhost:${PORT}`);
  console.log(`  账号: Pamqhy`);
  console.log(`  密码: 123456`);
  console.log(`  ──────────────────────────────────\n`);
});
