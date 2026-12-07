/* ============ 小账本 · 核心逻辑 ============ */

// 预设分类
const CATEGORIES = {
  expense: [
    { key: 'meal',   emoji: '🍜', name: '餐饮' },
    { key: 'trans',  emoji: '🚗', name: '交通' },
    { key: 'shop',   emoji: '🛒', name: '购物' },
    { key: 'home',   emoji: '🏠', name: '居住' },
    { key: 'fun',    emoji: '🎮', name: '娱乐' },
    { key: 'health', emoji: '💊', name: '医疗' },
    { key: 'study',  emoji: '📚', name: '学习' },
    { key: 'gift',   emoji: '🎁', name: '人情' },
    { key: 'beauty', emoji: '💄', name: '美妆' },
    { key: 'pet',    emoji: '🐶', name: '宠物' },
    { key: 'travel', emoji: '✈️', name: '旅行' },
    { key: 'tech',   emoji: '📱', name: '数码' },
    { key: 'otherE', emoji: '📦', name: '其他' },
  ],
  income: [
    { key: 'salary', emoji: '💰', name: '工资' },
    { key: 'redpack',emoji: '🧧', name: '红包' },
    { key: 'invest', emoji: '📈', name: '理财' },
    { key: 'side',   emoji: '💼', name: '兼职' },
    { key: 'bonus',  emoji: '🏆', name: '奖金' },
    { key: 'otherI', emoji: '✨', name: '其他' },
  ]
};

// 存储 key
const STORAGE_KEY = 'ledger_bills_v1';

/* ============ 记录校验与规范化 ============ */
function isValidDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00');
  return !isNaN(d) && fmtDate(d) === s; // 拒绝 2026-02-30 这类不存在的日期
}
function isValidTime(s) {
  return typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
}
function isValidBill(b) {
  return !!b && typeof b.id === 'string' && b.id.length > 0
    && (b.type === 'income' || b.type === 'expense')
    && typeof b.amount === 'number' && isFinite(b.amount) && b.amount > 0
    && typeof b.category === 'string'
    && isValidDate(b.date);
}
function normalizeBill(b) {
  return {
    id: b.id,
    type: b.type,
    amount: Math.round(b.amount * 100) / 100,
    category: b.category,
    note: typeof b.note === 'string' ? b.note : '',
    date: b.date,
    time: isValidTime(b.time) ? b.time : '00:00',
  };
}

/* ============ 数据层（localStorage 持久化 + 内存兜底 + 异常提示） ============ */
const Store = {
  _mem: [],
  _warned: false,
  getAll() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return (this._mem = []);
      const data = JSON.parse(raw);
      const list = Array.isArray(data) ? data : [];
      const valid = list.filter(isValidBill).map(normalizeBill);
      if (valid.length < list.length && !this._warned) {
        this._warned = true;
        showToast(`发现 ${list.length - valid.length} 条异常记录，已自动忽略`);
      }
      return (this._mem = valid);
    } catch {
      showToastOnce(this, '本地数据读取失败，请用备份文件恢复');
      return this._mem;
    }
  },
  save(bills) {
    this._mem = bills;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(bills));
      return true;
    } catch (e) {
      const quota = e && (e.name === 'QuotaExceededError' || e.code === 22 || e.code === 1014);
      showToast(quota ? '存储空间已满，请导出备份后清理' : '本地保存失败，请尽快导出备份');
      return false;
    }
  },
  add(bill) {
    const bills = this.getAll();
    bills.unshift(bill);
    return this.save(bills);
  },
  update(id, patch) {
    const bills = this.getAll();
    const idx = bills.findIndex(b => b.id === id);
    if (idx === -1) return false;
    bills[idx] = normalizeBill({ ...bills[idx], ...patch });
    return this.save(bills);
  },
  remove(id) {
    const bills = this.getAll().filter(b => b.id !== id);
    return this.save(bills);
  },
};

/* ============ 工具函数 ============ */
function pad(n) { return n < 10 ? '0' + n : '' + n; }
function fmtDate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
}
function fmtCNDate(dateStr) {
  const [y, m, d] = dateStr.split('-');
  return `${y}年${parseInt(m)}月${parseInt(d)}日`;
}
function fmtAmount(n) {
  return Number(n).toFixed(2);
}
function weekDay(dateStr) {
  const days = ['周日','周一','周二','周三','周四','周五','周六'];
  return days[new Date(dateStr).getDay()];
}
function getCat(type, key) {
  return CATEGORIES[type].find(c => c.key === key) || { emoji: '📦', name: '其他' };
}
function isSameMonth(dateStr, y, m) {
  const [yy, mm] = dateStr.split('-');
  return parseInt(yy) === y && parseInt(mm) === m;
}
function genId() { return Date.now().toString(36) + Math.random().toString(36).slice(2,7); }

/* ============ 状态 ============ */
const now = new Date();
const state = {
  curYear: now.getFullYear(),
  curMonth: now.getMonth() + 1,
  currentType: 'expense',       // 弹窗中选中的类型
  editType: 'expense',          // 编辑弹窗的类型
  statsType: 'expense',         // 分类统计的类型
  selectedCategory: null,       // 弹窗中选中的分类 key
  editCategory: null,
};

/* ============ 渲染：顶部汇总 ============ */
function renderSummary() {
  const bills = Store.getAll().filter(b => isSameMonth(b.date, state.curYear, state.curMonth));
  let income = 0, expense = 0;
  bills.forEach(b => {
    if (b.type === 'income') income += b.amount;
    else expense += b.amount;
  });
  const label = document.getElementById('monthLabel');
  label.textContent = `${state.curYear}年${state.curMonth}月`;
  const nowD = new Date();
  label.classList.toggle(
    'is-current',
    state.curYear === nowD.getFullYear() && state.curMonth === nowD.getMonth() + 1
  );
  document.getElementById('monthIncome').textContent = fmtAmount(income);
  document.getElementById('monthExpense').textContent = fmtAmount(expense);
  document.getElementById('monthBalance').textContent = fmtAmount(income - expense);
}

/* ============ 渲染：账单列表 ============ */
function renderBillList() {
  const bills = Store.getAll();
  // 过滤当前月份
  const filtered = bills.filter(b => isSameMonth(b.date, state.curYear, state.curMonth));

  const listEl = document.getElementById('billList');
  const emptyEl = document.getElementById('emptyTip');
  listEl.innerHTML = '';

  if (filtered.length === 0) {
    emptyEl.classList.remove('hidden');
    return;
  }
  emptyEl.classList.add('hidden');

  // 按日期分组（日期倒序）
  const groups = {};
  filtered.forEach(b => {
    (groups[b.date] = groups[b.date] || []).push(b);
  });
  const sortedDates = Object.keys(groups).sort((a, b) => b.localeCompare(a));

  sortedDates.forEach(date => {
    const items = groups[date].sort((a, b) => b.time.localeCompare(a.time));
    let dIn = 0, dOut = 0;
    items.forEach(i => { i.type === 'income' ? dIn += i.amount : dOut += i.amount; });

    const group = document.createElement('div');
    group.className = 'day-group';
    group.innerHTML = `
      <div class="day-header">
        <span class="day-date">${fmtCNDate(date)} ${weekDay(date)}</span>
        <span class="day-sum">
          ${dIn > 0 ? `<span class="d-income">收 +${fmtAmount(dIn)}</span>` : ''}
          ${dOut > 0 ? `<span class="d-expense">支 -${fmtAmount(dOut)}</span>` : ''}
        </span>
      </div>
    `;
    items.forEach(b => {
      const cat = getCat(b.type, b.category);
      const item = document.createElement('div');
      item.className = 'bill-item';
      item.dataset.id = b.id;
      item.innerHTML = `
        <div class="bill-icon">${cat.emoji}</div>
        <div class="bill-info">
          <div class="bill-category">${cat.name}</div>
          ${b.note ? `<div class="bill-note">${escapeHtml(b.note)}</div>` : ''}
        </div>
        <div class="bill-amount ${b.type}">${b.type === 'income' ? '+' : '-'}${fmtAmount(b.amount)}</div>
      `;
      item.addEventListener('click', () => openEdit(b.id));
      group.appendChild(item);
    });
    listEl.appendChild(group);
  });
}

function escapeHtml(s) {
  const div = document.createElement('div');
  div.textContent = s;
  return div.innerHTML;
}

/* ============ 渲染：分类统计 ============ */
function renderStats() {
  const bills = Store.getAll().filter(b =>
    isSameMonth(b.date, state.curYear, state.curMonth) && b.type === state.statsType
  );
  const listEl = document.getElementById('statsList');
  const emptyEl = document.getElementById('statsEmpty');
  const summaryEl = document.getElementById('statsSummary');
  const typeName = state.statsType === 'expense' ? '支出' : '收入';
  listEl.innerHTML = '';

  // 按分类汇总（金额 + 笔数）
  const agg = {};
  bills.forEach(b => {
    if (!agg[b.category]) agg[b.category] = { amount: 0, count: 0 };
    agg[b.category].amount += b.amount;
    agg[b.category].count += 1;
  });
  const total = Object.values(agg).reduce((s, v) => s + v.amount, 0);

  // 顶部合计
  summaryEl.innerHTML = `${state.curYear}年${state.curMonth}月${typeName}合计 <b>¥${fmtAmount(total)}</b> · 共 ${bills.length} 笔`;

  if (bills.length === 0) {
    emptyEl.classList.remove('hidden');
    return;
  }
  emptyEl.classList.add('hidden');

  const sorted = Object.entries(agg).sort((a, b) => b[1].amount - a[1].amount);

  sorted.forEach(([key, val]) => {
    const cat = getCat(state.statsType, key);
    const pct = total > 0 ? (val.amount / total * 100).toFixed(1) : 0;
    const card = document.createElement('div');
    card.className = 'stat-card';
    card.innerHTML = `
      <div class="stat-head">
        <div class="stat-icon">${cat.emoji}</div>
        <div class="stat-name">${cat.name}<span class="stat-count">${val.count}笔</span></div>
        <div class="stat-amount ${state.statsType}">${state.statsType === 'income' ? '+' : '-'}${fmtAmount(val.amount)}</div>
        <span class="stat-percent">${pct}%</span>
      </div>
      <div class="stat-bar">
        <div class="stat-bar-fill ${state.statsType}" style="width:${pct}%"></div>
      </div>
    `;
    listEl.appendChild(card);
  });
}

/* ============ 弹窗：新增 ============ */
function openAddModal() {
  state.currentType = 'expense';
  state.selectedCategory = null;
  document.getElementById('amountInput').value = '';
  document.getElementById('noteInput').value = '';
  document.getElementById('dateInput').value = fmtDate(new Date());
  renderTypeBtns('add');
  renderCategoryGrid('add');
  document.getElementById('addModal').classList.remove('hidden');
  // 自动聚焦金额
  setTimeout(() => document.getElementById('amountInput').focus(), 100);
}

function closeAddModal() {
  document.getElementById('addModal').classList.add('hidden');
}

function renderTypeBtns(mode, presetType) {
  const modal = mode === 'add' ? 'addModal' : 'editModal';
  const container = document.querySelector(`#${modal} .type-switch`);
  const btns = container.querySelectorAll('.type-btn');
  const cur = mode === 'add' ? state.currentType : state.editType;
  btns.forEach(b => {
    const t = b.dataset.type;
    b.classList.toggle('active', t === cur);
  });
}

function renderCategoryGrid(mode, presetKey) {
  const grid = document.getElementById(mode === 'add' ? 'categoryGrid' : 'editCategoryGrid');
  const type = mode === 'add' ? state.currentType : state.editType;
  const selected = mode === 'add' ? state.selectedCategory : state.editCategory;
  grid.innerHTML = '';
  CATEGORIES[type].forEach(cat => {
    const el = document.createElement('div');
    el.className = 'category-item';
    if ((presetKey && cat.key === presetKey) || (!presetKey && selected === cat.key)) {
      el.classList.add('selected');
      if (mode === 'add') state.selectedCategory = cat.key;
      else state.editCategory = cat.key;
    }
    el.innerHTML = `<div class="category-emoji">${cat.emoji}</div><div class="category-name">${cat.name}</div>`;
    el.addEventListener('click', () => {
      if (mode === 'add') state.selectedCategory = cat.key;
      else state.editCategory = cat.key;
      renderCategoryGrid(mode, mode === 'add' ? state.selectedCategory : state.editCategory);
    });
    grid.appendChild(el);
  });
}

/* ============ 保存新增 ============ */
function saveBill() {
  const amount = parseFloat(document.getElementById('amountInput').value);
  if (!amount || amount <= 0) { shake(document.getElementById('amountInput')); return; }
  if (!state.selectedCategory) { shake(document.getElementById('categoryGrid')); return; }
  const note = document.getElementById('noteInput').value.trim();
  const date = document.getElementById('dateInput').value;
  const now2 = new Date();
  const bill = {
    id: genId(),
    type: state.currentType,
    amount: Math.round(amount * 100) / 100,
    category: state.selectedCategory,
    note,
    date,
    time: `${pad(now2.getHours())}:${pad(now2.getMinutes())}`,
  };
  const persisted = Store.add(bill);
  syncViewToDate(date);
  closeAddModal();
  refresh();
  showToast(persisted ? '已保存' : '已记录，但本地保存失败，请导出备份');
}

function syncViewToDate(dateStr) {
  const [y, m] = dateStr.split('-').map(Number);
  if (y !== state.curYear || m !== state.curMonth) {
    state.curYear = y;
    state.curMonth = m;
  }
}

/* ============ 数据管理：导出 / 导入备份 ============ */
function openDataModal() {
  updateDataInfo();
  document.getElementById('dataModal').classList.remove('hidden');
}
function closeDataModal() {
  document.getElementById('dataModal').classList.add('hidden');
}
function updateDataInfo() {
  const n = Store.getAll().length;
  document.getElementById('dataInfo').textContent = `本地共 ${n} 条记录`;
}

function buildBackupText() {
  const bills = Store.getAll();
  if (!bills.length) return null;
  return JSON.stringify({ app: 'ledger', version: 1, exportedAt: new Date().toISOString(), bills }, null, 2);
}

function exportBackup() {
  const text = buildBackupText();
  if (!text) { showToast('还没有记录可导出'); return; }
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const d = new Date();
  a.href = url;
  a.download = `小账本备份-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('已发起下载；没反应就用「复制备份文本」');
}

async function copyBackupText() {
  const text = buildBackupText();
  if (!text) { showToast('还没有记录可复制'); return; }
  const ta = document.getElementById('backupText');
  ta.value = text;
  try {
    await navigator.clipboard.writeText(text);
    showToast('已复制，粘贴到备忘录保存即可');
  } catch {
    // 剪贴板不可用（非 https、权限被拒等）：退化为手动全选复制
    ta.focus();
    ta.select();
    showToast('请全选复制文本框里的内容');
  }
}

function mergeBackupText(text) {
  try {
    const parsed = JSON.parse(text);
    const list = Array.isArray(parsed) ? parsed : parsed && parsed.bills;
    if (!Array.isArray(list)) throw new Error('bad format');
    const valid = list.filter(isValidBill).map(normalizeBill);
    if (!valid.length) { showToast('内容里没有有效记录'); return false; }
    // 按 id 合并：已有记录被同名覆盖，其余保留，不会误删现有数据
    const map = new Map(Store.getAll().map(b => [b.id, b]));
    valid.forEach(b => map.set(b.id, b));
    Store.save([...map.values()]);
    refresh();
    updateDataInfo();
    const skipped = list.length - valid.length;
    showToast(`已导入 ${valid.length} 条${skipped > 0 ? `，忽略 ${skipped} 条无效` : ''}`);
    return true;
  } catch {
    showToast('备份格式不对，导入失败');
    return false;
  }
}

function importFromTextarea() {
  const text = document.getElementById('backupText').value.trim();
  if (!text) { showToast('先把备份文本粘贴到文本框'); return; }
  mergeBackupText(text);
}

function importBackup(file) {
  const reader = new FileReader();
  reader.onload = () => mergeBackupText(reader.result);
  reader.onerror = () => showToast('文件读取失败，请重试');
  reader.readAsText(file);
}

/* ============ 弹窗：编辑 ============ */
function openEdit(id) {
  const bill = Store.getAll().find(b => b.id === id);
  if (!bill) return;
  document.getElementById('editId').value = id;
  document.getElementById('editAmount').value = bill.amount;
  document.getElementById('editNote').value = bill.note || '';
  document.getElementById('editDate').value = bill.date;
  state.editType = bill.type;
  state.editCategory = bill.category;
  renderTypeBtns('edit');
  renderCategoryGrid('edit', bill.category);
  document.getElementById('editModal').classList.remove('hidden');
}

function closeEditModal() {
  document.getElementById('editModal').classList.add('hidden');
}

function updateBill() {
  const id = document.getElementById('editId').value;
  const amount = parseFloat(document.getElementById('editAmount').value);
  if (!amount || amount <= 0) { shake(document.getElementById('editAmount')); return; }
  if (!state.editCategory) { shake(document.getElementById('editCategoryGrid')); return; }
  const patch = {
    type: state.editType,
    amount: Math.round(amount * 100) / 100,
    category: state.editCategory,
    note: document.getElementById('editNote').value.trim(),
    date: document.getElementById('editDate').value,
  };
  Store.update(id, patch);
  syncViewToDate(patch.date);
  closeEditModal();
  refresh();
  showToast('已更新');
}

function deleteBill() {
  const id = document.getElementById('editId').value;
  if (!confirm('确定删除这条记录吗？')) return;
  Store.remove(id);
  closeEditModal();
  refresh();
}

/* ============ 辅助 ============ */
let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2200);
}
function showToastOnce(obj, msg) {
  if (obj._toastShown) return;
  obj._toastShown = true;
  showToast(msg);
}

function shiftMonth(delta) {
  let m = state.curMonth + delta;
  let y = state.curYear;
  while (m < 1) { m += 12; y--; }
  while (m > 12) { m -= 12; y++; }
  state.curYear = y;
  state.curMonth = m;
  refresh();
}

function backToCurrentMonth() {
  const d = new Date();
  state.curYear = d.getFullYear();
  state.curMonth = d.getMonth() + 1;
  refresh();
}

function shake(el) {
  el.style.transition = 'transform 0.1s';
  el.style.transform = 'translateX(-6px)';
  setTimeout(() => { el.style.transform = 'translateX(6px)'; }, 100);
  setTimeout(() => { el.style.transform = 'translateX(0)'; }, 200);
}

function refresh() {
  renderSummary();
  renderBillList();
  renderStats();
}

/* ============ 事件绑定 ============ */
document.addEventListener('DOMContentLoaded', () => {
  // FAB
  document.getElementById('fabBtn').addEventListener('click', openAddModal);

  // 月份切换
  document.getElementById('prevMonth').addEventListener('click', () => shiftMonth(-1));
  document.getElementById('nextMonth').addEventListener('click', () => shiftMonth(1));
  document.getElementById('monthLabel').addEventListener('click', backToCurrentMonth);

  // 数据管理
  document.getElementById('settingsBtn').addEventListener('click', openDataModal);
  document.getElementById('dataClose').addEventListener('click', closeDataModal);
  document.getElementById('dataModal').addEventListener('click', e => {
    if (e.target.id === 'dataModal') closeDataModal();
  });
  document.getElementById('exportBtn').addEventListener('click', exportBackup);
  document.getElementById('copyBtn').addEventListener('click', copyBackupText);
  document.getElementById('importTextBtn').addEventListener('click', importFromTextarea);
  document.getElementById('importBtn').addEventListener('click', () => {
    document.getElementById('importFile').click();
  });
  document.getElementById('importFile').addEventListener('change', e => {
    const file = e.target.files && e.target.files[0];
    if (file) importBackup(file);
    e.target.value = ''; // 允许重复选同一文件
  });

  // 关闭弹窗
  document.getElementById('modalClose').addEventListener('click', closeAddModal);
  document.getElementById('editClose').addEventListener('click', closeEditModal);
  document.getElementById('addModal').addEventListener('click', e => {
    if (e.target.id === 'addModal') closeAddModal();
  });
  document.getElementById('editModal').addEventListener('click', e => {
    if (e.target.id === 'editModal') closeEditModal();
  });

  // 保存
  document.getElementById('saveBtn').addEventListener('click', saveBill);
  document.getElementById('updateBtn').addEventListener('click', updateBill);
  document.getElementById('deleteBtn').addEventListener('click', deleteBill);

  // 类型切换（新增）
  document.querySelectorAll('#addModal .type-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.currentType = btn.dataset.type;
      state.selectedCategory = null;
      renderTypeBtns('add');
      renderCategoryGrid('add');
    });
  });
  // 类型切换（编辑）
  document.querySelectorAll('#editModal .type-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.editType = btn.dataset.type;
      state.editCategory = null;
      renderTypeBtns('edit');
      renderCategoryGrid('edit');
    });
  });

  // Tab 切换
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const view = tab.dataset.view;
      document.getElementById('viewList').classList.toggle('active', view === 'list');
      document.getElementById('viewStats').classList.toggle('active', view === 'stats');
    });
  });

  // 统计类型切换
  document.querySelectorAll('.switch-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.switch-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.statsType = btn.dataset.type;
      renderStats();
    });
  });

  // 回车保存（金额输入）
  document.getElementById('amountInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') saveBill();
  });
  document.getElementById('editAmount').addEventListener('keydown', e => {
    if (e.key === 'Enter') updateBill();
  });

  // 阻止数字输入的滚动
  document.querySelectorAll('input[type=number]').forEach(inp => {
    inp.addEventListener('wheel', e => e.preventDefault(), { passive: false });
  });

  // 初始渲染
  refresh();
});
