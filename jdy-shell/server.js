const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3002;
const DATA_FILE = path.join(__dirname, 'data', 'db.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function loadData() {
  try {
    if (!fs.existsSync(DATA_FILE)) return getDefaultData();
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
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
      { id: 1, username: '15606029268', password: 'jd123456', nickname: '管理员', company: '潘普洛纳生物', role: 'admin' }
    ],
    goods: [
      { id: 1, name: '实验试剂A', code: 'SP-001', category: '试剂', unit: '瓶', spec: '500ml', price: 128 },
      { id: 2, name: '培养皿', code: 'SP-002', category: '耗材', unit: '包', spec: '10只/包', price: 45 },
      { id: 3, name: '移液枪', code: 'SP-003', category: '仪器', unit: '支', spec: '100-1000ul', price: 880 },
    ],
    customers: [
      { id: 1, name: '上海生物科技公司', code: 'KH-001', contact: '张经理', phone: '138****1234', balance: 50000 },
      { id: 2, name: '北京医药研究院', code: 'KH-002', contact: '李工', phone: '139****5678', balance: 120000 },
    ],
    suppliers: [
      { id: 1, name: '广州化工原料公司', code: 'GYS-001', contact: '王总', phone: '137****9012', balance: 30000 },
    ],
    accounts: [
      { id: 1, name: '银行存款-工行', code: '1002', balance: 586000 },
      { id: 2, name: '库存现金', code: '1001', balance: 8500 },
    ],
    subjects: [
      { id: 1, name: '库存商品', code: '1405', level: 1 },
      { id: 2, name: '银行存款', code: '1002', level: 1 },
      { id: 3, name: '应收账款', code: '1122', level: 1 },
    ],
    vouchers: [
      { id: 1, date: '2026-05-28', summary: '购买实验试剂', debit: 5000, credit: 5000, status: '已审核' },
      { id: 2, date: '2026-05-29', summary: '收到客户货款', debit: 30000, credit: 30000, status: '已审核' },
    ],
    nextId: { goods: 4, customers: 3, suppliers: 2, accounts: 3, subjects: 4, vouchers: 3 }
  };
}

function auth(req, res, next) {
  const token = req.headers['x-auth-token'];
  if (!token) return res.status(401).json({ error: '未登录' });
  const db = loadData();
  const user = db.users.find(u => u.id === parseInt(token));
  if (!user) return res.status(401).json({ error: '用户不存在' });
  req.user = user; req.db = db; next();
}

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const db = loadData();
  const user = db.users.find(u => u.username === username && u.password === password);
  if (!user) return res.status(401).json({ error: '账号或密码错误' });
  res.json({ status: '1', data: { user: { id: user.id, username: user.username, nickname: user.nickname, company: user.company, role: user.role } } });
});

app.get('/api/me', auth, (req, res) => res.json(req.user));

// Goods
app.get('/api/goods', auth, (req, res) => res.json(req.db.goods));
app.post('/api/goods', auth, (req, res) => {
  const db = req.db; const g = req.body;
  g.id = db.nextId.goods++;
  db.goods.push(g); saveData(db); res.json(g);
});
app.delete('/api/goods/:id', auth, (req, res) => {
  const db = req.db; const idx = db.goods.findIndex(g => g.id === parseInt(req.params.id));
  if (idx >= 0) db.goods.splice(idx, 1);
  saveData(db); res.json({ success: true });
});

// Customers
app.get('/api/customers', auth, (req, res) => res.json(req.db.customers));
app.post('/api/customers', auth, (req, res) => {
  const db = req.db; const c = req.body;
  c.id = db.nextId.customers++;
  db.customers.push(c); saveData(db); res.json(c);
});

// Suppliers
app.get('/api/suppliers', auth, (req, res) => res.json(req.db.suppliers));

// Vouchers
app.get('/api/vouchers', auth, (req, res) => res.json(req.db.vouchers));
app.post('/api/vouchers', auth, (req, res) => {
  const db = req.db; const v = req.body;
  v.id = db.nextId.vouchers++;
  db.vouchers.push(v); saveData(db); res.json(v);
});

// Dashboard stats
app.get('/api/dashboard', auth, (req, res) => {
  const db = req.db;
  res.json({ goodsCount: db.goods.length, customerCount: db.customers.length, supplierCount: db.suppliers.length, voucherCount: db.vouchers.length });
});

app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n  🌟 金蝶AI星辰 轻量演示版`);
  console.log(`  ─────────────────────────────`);
  console.log(`  地址: http://localhost:${PORT}`);
  console.log(`  账号: 15606029268`);
  console.log(`  密码: jd123456`);
  console.log(`  ─────────────────────────────\n`);
});
