import { useState, useRef, useCallback } from 'react';
import { Menu, X, Home, List, ShoppingCart, Settings, AlertTriangle, Plus, LogOut, UserPlus, Flag, ExternalLink, Image as ImageIcon, Calendar, TrendingUp, Clock, Users, CheckCircle2, Target } from 'lucide-react';
import { useFirestoreStore, purchaseStatuses, priorities, colorPalette } from './lib/firestoreStore';
import { useAuth } from './contexts/AuthContext';

export default function App() {
    const { user, loading: authLoading, login, logout, isAuthenticated } = useAuth();
    const workspaceId = 'shared-workspace';
    const {
        projects, setProjects, currentProjectId, setCurrentProjectId,
        tasks, setTasks, purchases, setPurchases, budget, setBudget,
        members, setMembers, settings, setSettings,
        invites, createInvite, acceptInvite, deleteInvite,
        milestones, setMilestones,
        currentUserRole, isOwner, isAdmin, isMember, canEditSettings, canInviteMembers, canAssignTasks,
        loading: dataLoading
    } = useFirestoreStore(workspaceId, user?.uid, user?.email);

    const [currentView, setCurrentView] = useState('kanban');
    const [currentPage, setCurrentPage] = useState('dashboard');
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [editingTask, setEditingTask] = useState(null);
    const [editingPurchase, setEditingPurchase] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [showPurchaseModal, setShowPurchaseModal] = useState(false);
    const [showBudgetModal, setShowBudgetModal] = useState(false);
    const [draggedTask, setDraggedTask] = useState(null);
    const [filters, setFilters] = useState({ assignee: 'all', label: 'all', search: '' });
    const [selectedTask, setSelectedTask] = useState(null);
    const [showTaskDetail, setShowTaskDetail] = useState(false);
    const [settingsTab, setSettingsTab] = useState('members');
    const [editingMilestone, setEditingMilestone] = useState(null);
    const [showMilestonePopup, setShowMilestonePopup] = useState(null);
    const [registrationName, setRegistrationName] = useState('');
    const [purchaseSort, setPurchaseSort] = useState({ key: 'name', order: 'asc' });
    const [ganttRange, setGanttRange] = useState('3m');
    const [touchDragTask, setTouchDragTask] = useState(null);

    // === ローディング / ログイン ===
    if (authLoading || (!isAuthenticated && false)) {
        return (<div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center"><div className="text-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div><p className="text-gray-600">読み込み中...</p></div></div>);
    }
    if (!isAuthenticated) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
                    <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-6"><List className="w-8 h-8 text-white" /></div>
                    <h1 className="text-2xl font-bold text-gray-900 mb-2">プロジェクト管理</h1>
                    <p className="text-gray-600 mb-8">チームで効率的にタスクを管理しましょう</p>
                    <button onClick={login} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-xl transition-colors flex items-center justify-center gap-3">
                        <svg className="w-5 h-5" viewBox="0 0 24 24"><path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
                        Googleでログイン
                    </button>
                </div>
            </div>
        );
    }
    if (dataLoading) {
        return (<div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center"><div className="text-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div><p className="text-gray-600">データを読み込み中...</p></div></div>);
    }

    const pendingInvite = invites.find(i => i.email === user?.email);
    const currentMember = members.find(m => m.uid === user?.uid);

    if (pendingInvite && !currentMember) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full">
                    <div className="text-center mb-6"><div className="w-16 h-16 bg-green-500 rounded-2xl flex items-center justify-center mx-auto mb-4"><UserPlus className="w-8 h-8 text-white" /></div><h1 className="text-2xl font-bold mb-2">招待を承認</h1><p className="text-gray-600">「{pendingInvite.role === 'admin' ? '管理者' : 'メンバー'}」として招待されました</p></div>
                    <div className="space-y-4">
                        <input type="text" value={registrationName} onChange={e => setRegistrationName(e.target.value)} placeholder="あなたの名前を入力" className="w-full px-4 py-3 border rounded-xl" />
                        <button onClick={async () => { if (registrationName.trim()) { await acceptInvite(pendingInvite.id, registrationName.trim()); setRegistrationName(''); }}} disabled={!registrationName.trim()} className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white py-3 px-4 rounded-xl">参加する</button>
                    </div>
                </div>
            </div>
        );
    }
    if (!currentMember && members.length > 0) {
        return (<div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4"><div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center"><h1 className="text-2xl font-bold mb-2">アクセス権限がありません</h1><p className="text-gray-600 mb-6">オーナーからの招待が必要です。</p><button onClick={logout} className="text-blue-600 hover:underline">別のアカウントでログイン</button></div></div>);
    }

    // === フィルタリング（文字列比較に統一）===
    const filteredTasks = tasks.filter(t => {
        if (isMember && t.assignee !== currentMember?.name) return false;
        if (currentProjectId !== 'all' && String(t.projectId) !== String(currentProjectId)) return false;
        if (filters.assignee !== 'all' && t.assignee !== filters.assignee) return false;
        if (filters.label !== 'all' && t.label !== filters.label) return false;
        if (filters.search && !t.title.toLowerCase().includes(filters.search.toLowerCase())) return false;
        return true;
    });
    const filteredPurchases = purchases.filter(p => currentProjectId === 'all' || String(p.projectId) === String(currentProjectId));

    // === ヘルパー ===
    const getLabel = (id) => settings.labels.find(l => l.id === id) || { name: id, color: '#6B7280' };
    const getStatus = (id) => settings.statuses.find(s => s.id === id) || { title: id, color: '#6B7280' };
    const getCategory = (id) => settings.categories.find(c => c.id === id) || { name: id };
    const getMember = (name) => members.find(m => m.name === name);
    const getProject = (id) => projects.find(p => String(p.id) === String(id));

    const getMemberStats = () => members.map(m => ({
        ...m,
        total: tasks.filter(t => t.assignee === m.name && (currentProjectId === 'all' || String(t.projectId) === String(currentProjectId))).length,
        done: tasks.filter(t => t.assignee === m.name && t.status === 'done' && (currentProjectId === 'all' || String(t.projectId) === String(currentProjectId))).length
    }));
    const getOverdueTasks = () => {
        const today = new Date(); today.setHours(0, 0, 0, 0);
        return filteredTasks.filter(t => t.dueDate && t.status !== 'done' && new Date(t.dueDate) < today);
    };

    // 予算計算（現在カテゴリのみ）
    const validCatIds = new Set(settings.categories.map(c => c.id));
    const effectiveBudgetTotal = Object.entries(budget.categories || {}).filter(([k]) => validCatIds.has(k)).reduce((s, [, v]) => s + v, 0) || budget.total;
    const calculateBudgetStats = () => {
        const spent = filteredPurchases.filter(p => p.status === 'purchased').reduce((s, p) => s + (p.total || 0), 0);
        const expected = filteredPurchases.filter(p => p.status !== 'purchased' && p.status !== 'rejected').reduce((s, p) => s + (p.total || 0), 0);
        const remaining = effectiveBudgetTotal - spent;
        const pct = effectiveBudgetTotal > 0 ? (spent / effectiveBudgetTotal) * 100 : 0;
        return { totalSpent: spent, expectedCost: expected, remaining, effectiveTotal: effectiveBudgetTotal, usagePercent: pct, isNearLimit: pct >= (budget.alertThreshold || 80) };
    };
    const budgetStats = calculateBudgetStats();

    // === タスク・備品操作 ===
    const handleDragStart = (e, task) => setDraggedTask(task);
    const handleDragOver = (e) => e.preventDefault();
    const handleDrop = (e, status) => { e.preventDefault(); if (draggedTask && draggedTask.status !== status) { setTasks(tasks.map(t => t.id === draggedTask.id ? { ...t, status } : t)); setDraggedTask(null); }};

    const handleSaveTask = (data) => {
        if (data.id) { setTasks(tasks.map(t => t.id === data.id ? { ...data, updatedAt: new Date().toISOString() } : t)); }
        else { setTasks([...tasks, { ...data, id: `task_${Date.now()}`, projectId: data.projectId || (currentProjectId === 'all' ? projects[0]?.id : currentProjectId), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), comments: [], subtasks: [], activities: [] }]); }
        setShowModal(false); setEditingTask(null);
    };
    const handleDeleteTask = (id) => setTasks(tasks.filter(t => t.id !== id));

    const handleSavePurchase = (data) => {
        const total = (Number(data.unitPrice) || 0) * (Number(data.quantity) || 0);
        if (data.id) { setPurchases(purchases.map(p => p.id === data.id ? { ...data, unitPrice: Number(data.unitPrice) || 0, quantity: Number(data.quantity) || 0, total } : p)); }
        else { setPurchases([...purchases, { ...data, unitPrice: Number(data.unitPrice) || 0, quantity: Number(data.quantity) || 0, total, id: `purchase_${Date.now()}`, projectId: data.projectId || (currentProjectId === 'all' ? projects[0]?.id : currentProjectId), createdAt: new Date().toISOString() }]); }
        setShowPurchaseModal(false); setEditingPurchase(null);
    };
    const handleDeletePurchase = (id) => setPurchases(purchases.filter(p => p.id !== id));
    const togglePurchaseStatus = (id) => setPurchases(purchases.map(p => p.id === id ? { ...p, status: p.status === 'purchased' ? 'pending' : 'purchased' } : p));

    const sortedPurchases = [...filteredPurchases].sort((a, b) => { const av = a[purchaseSort.key] || '', bv = b[purchaseSort.key] || ''; return purchaseSort.order === 'asc' ? (av > bv ? 1 : -1) : (av < bv ? 1 : -1); });

    const toggleSubtask = (taskId, stId) => setTasks(tasks.map(t => t.id === taskId ? { ...t, subtasks: t.subtasks.map(st => st.id === stId ? { ...st, completed: !st.completed } : st) } : t));
    const addSubtask = (taskId, title) => setTasks(tasks.map(t => t.id === taskId ? { ...t, subtasks: [...(t.subtasks || []), { id: Date.now(), title, completed: false }] } : t));
    const addComment = (taskId, text) => { const nm = currentMember?.name || 'ユーザー'; setTasks(tasks.map(t => t.id === taskId ? { ...t, comments: [...(t.comments || []), { id: Date.now(), user: nm, text, timestamp: new Date().toISOString() }] } : t)); };

    // ガント：期間に応じたセル幅を変更（縮尺）
    const ganttConfig = { 'current': { days: 35, cellW: 36 }, '1m': { days: 37, cellW: 30 }, '3m': { days: 97, cellW: 16 }, '6m': { days: 187, cellW: 8 } };
    const getGanttDates = () => {
        const dates = [], today = new Date(), cfg = ganttConfig[ganttRange] || ganttConfig['3m'];
        for (let i = -7; i < cfg.days; i++) { const d = new Date(today); d.setDate(today.getDate() + i); dates.push(d); }
        return dates;
    };
    const cellW = (ganttConfig[ganttRange] || ganttConfig['3m']).cellW;
    const getTaskPosition = (task, dates) => {
        if (!task.startDate || !task.dueDate) return null;
        const s = new Date(task.startDate), e = new Date(task.dueDate);
        return { startOffset: Math.floor((s - dates[0]) / 86400000), duration: Math.ceil((e - s) / 86400000) + 1 };
    };
    const getMonthHeaders = (dates) => {
        const months = []; let cur = null;
        dates.forEach((d, i) => { const m = `${d.getFullYear()}-${d.getMonth()}`; if (m !== cur) { months.push({ start: i, month: d.getMonth() + 1, year: d.getFullYear() }); cur = m; }});
        return months;
    };

    const exportToCSV = () => {
        const h = ['品名', 'カテゴリ', '単価', '個数', '合計', 'ステータス', '担当者'];
        const r = filteredPurchases.map(p => [p.name, getCategory(p.category).name, p.unitPrice, p.quantity, p.total, purchaseStatuses[p.status]?.name || p.status, p.assignee]);
        const csv = [h.join(','), ...r.map(x => x.map(c => `"${c}"`).join(','))].join('\n');
        const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `備品_${new Date().toISOString().split('T')[0]}.csv`; a.click();
    };

    const convertFileToBase64 = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });

    // === 画像添付コンポーネント ===
    const ImageAttachment = ({ images, onChange }) => {
        const ref = useRef(null);
        const handle = async (e) => {
            const newImgs = [];
            for (const f of Array.from(e.target.files)) {
                if (f.size > 2 * 1024 * 1024) { alert('2MB以下にしてください: ' + f.name); continue; }
                try { newImgs.push({ id: Date.now() + Math.random(), name: f.name, data: await convertFileToBase64(f) }); } catch {}
            }
            onChange([...(images || []), ...newImgs]);
            if (ref.current) ref.current.value = '';
        };
        return (<div><label className="text-xs text-gray-500 block mb-1">写真添付</label><div className="flex flex-wrap gap-2 mb-2">{(images || []).map((img, i) => (<div key={img.id || i} className="relative group"><img src={img.data} alt="" className="w-16 h-16 object-cover rounded-lg border" /><button type="button" onClick={() => onChange(images.filter((_, j) => j !== i))} className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100">×</button></div>))}</div><input ref={ref} type="file" accept="image/*" multiple onChange={handle} className="hidden" /><button type="button" onClick={() => ref.current?.click()} className="flex items-center gap-1 px-3 py-1.5 border border-dashed rounded-lg text-sm text-gray-600 hover:bg-gray-50"><ImageIcon className="w-4 h-4" />写真を追加</button></div>);
    };

    // === 金額入力コンポーネント（0が残らない）===
    const MoneyInput = ({ value, onChange, label, placeholder, min = 0 }) => {
        const [raw, setRaw] = useState(value === 0 ? '' : String(value));
        const handleFocus = () => { if (Number(raw) === 0) setRaw(''); };
        const handleChange = (e) => { setRaw(e.target.value); onChange(e.target.value === '' ? 0 : Number(e.target.value)); };
        const handleBlur = () => { if (raw === '') { setRaw(''); onChange(0); } };
        return (<div><label className="text-xs text-gray-500 block mb-1">{label}</label><input type="number" placeholder={placeholder} value={raw} onFocus={handleFocus} onChange={handleChange} onBlur={handleBlur} className="w-full px-3 py-2 border rounded-lg" min={min} /></div>);
    };

    // === Sidebar ===
    const Sidebar = () => (
        <div className={`${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 w-64 bg-white border-r flex-shrink-0 flex flex-col fixed md:relative h-full z-40 transition-transform`}>
            <div className="p-4 border-b flex items-center justify-between">
                <select value={currentProjectId} onChange={e => setCurrentProjectId(e.target.value)} className="flex-1 font-bold text-gray-900 bg-transparent border-none focus:outline-none">
                    <option value="all">全プロジェクト</option>
                    {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                {isAdmin && <button onClick={() => setProjects([...projects, { id: `project_${Date.now()}`, name: '新規プロジェクト', color: colorPalette[projects.length % colorPalette.length], createdAt: new Date().toISOString() }])} className="p-1 hover:bg-gray-100 rounded hidden md:block"><Plus className="w-4 h-4" /></button>}
            </div>
            <nav className="flex-1 p-2">
                {[{ id: 'dashboard', icon: Home, label: 'ダッシュボード' }, { id: 'board', icon: List, label: 'ボード' }, { id: 'purchases', icon: ShoppingCart, label: '備品管理' }, { id: 'settings', icon: Settings, label: '設定' }].map(item => (
                    <button key={item.id} onClick={() => { setCurrentPage(item.id); setSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg mb-1 ${currentPage === item.id ? 'bg-blue-50 text-blue-600' : 'text-gray-700 hover:bg-gray-50'}`}>
                        <item.icon className="w-5 h-5" /><span className="font-medium">{item.label}</span>
                        {item.id === 'purchases' && budgetStats.isNearLimit && <AlertTriangle className="w-4 h-4 text-orange-500 ml-auto" />}
                    </button>
                ))}
            </nav>
            <div className="p-4 border-t text-xs text-gray-500">
                <div className="flex justify-between mb-1"><span>タスク</span><span className="font-semibold">{filteredTasks.length}</span></div>
                <div className="flex justify-between"><span>完了</span><span className="font-semibold">{filteredTasks.filter(t => t.status === 'done').length}</span></div>
                <div className="mt-3 pt-3 border-t"><div className="font-semibold text-gray-700 mb-2">予算</div>
                    <div className="flex justify-between"><span>残額</span><span className={budgetStats.isNearLimit ? 'text-orange-600' : 'text-green-600'}>¥{budgetStats.remaining.toLocaleString()}</span></div>
                    <div className="w-full bg-gray-200 rounded-full h-2 mt-2"><div className={`h-2 rounded-full ${budgetStats.isNearLimit ? 'bg-orange-500' : 'bg-blue-500'}`} style={{ width: `${Math.min(budgetStats.usagePercent, 100)}%` }} /></div>
                </div>
                <div className="mt-3 pt-3 border-t">
                    <div className="flex items-center gap-2 mb-2">{user?.photoURL && <img src={user.photoURL} alt="" className="w-6 h-6 rounded-full" />}<span className="font-medium text-gray-700 truncate">{user?.displayName || user?.email}</span></div>
                    <button onClick={logout} className="w-full flex items-center justify-center gap-2 px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg"><LogOut className="w-4 h-4" /><span>ログアウト</span></button>
                </div>
            </div>
        </div>
    );

    const ProjectSelector = () => (
        <select value={currentProjectId} onChange={e => setCurrentProjectId(e.target.value)} className="px-3 py-2 border rounded-lg bg-white font-medium">
            <option value="all">全プロジェクト</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
    );


    // === TaskModal (写真添付対応) ===
    const TaskModal = ({ task, onClose, onSave }) => {
        const defPid = currentProjectId === 'all' ? (projects[0]?.id || 'project_1') : currentProjectId;
        const [form, setForm] = useState(task || { title: '', description: '', status: settings.statuses[0]?.id || 'todo', assignee: '', startDate: '', dueDate: '', label: '', projectId: defPid, images: [] });
        return (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
                    <div className="flex justify-between mb-4"><h2 className="text-xl font-bold">{task?.id ? 'タスク編集' : '新規タスク'}</h2><button onClick={onClose}><X className="w-5 h-5" /></button></div>
                    <div className="space-y-4">
                        <input type="text" placeholder="タイトル *" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
                        <textarea placeholder="説明" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 border rounded-lg" rows="3" />
                        <div className="grid grid-cols-2 gap-4">
                            <div><label className="text-xs text-gray-500 block mb-1">担当者</label><select value={form.assignee} onChange={e => setForm({ ...form, assignee: e.target.value })} className="w-full px-3 py-2 border rounded-lg"><option value="">未設定</option>{members.map(m => <option key={m.id} value={m.name}>{m.name}</option>)}</select></div>
                            <div><label className="text-xs text-gray-500 block mb-1">プロジェクト</label><select value={form.projectId || defPid} onChange={e => setForm({ ...form, projectId: e.target.value })} className="w-full px-3 py-2 border rounded-lg">{projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div><label className="text-xs text-gray-500 block mb-1">ラベル</label><select value={form.label} onChange={e => setForm({ ...form, label: e.target.value })} className="w-full px-3 py-2 border rounded-lg"><option value="">なし</option>{settings.labels.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select></div>
                            <div><label className="text-xs text-gray-500 block mb-1">ステータス</label><select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} className="w-full px-3 py-2 border rounded-lg">{settings.statuses.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}</select></div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div><label className="text-xs text-gray-500">開始日</label><input type="date" value={form.startDate || ''} onChange={e => setForm({ ...form, startDate: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
                            <div><label className="text-xs text-gray-500">期限</label><input type="date" value={form.dueDate || ''} onChange={e => setForm({ ...form, dueDate: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
                        </div>
                        <ImageAttachment images={form.images || []} onChange={(imgs) => setForm({ ...form, images: imgs })} />
                    </div>
                    <div className="flex gap-3 mt-6"><button onClick={() => onSave(form)} disabled={!form.title} className="flex-1 bg-blue-600 text-white py-2 rounded-lg disabled:opacity-50">保存</button><button onClick={onClose} className="px-4 py-2 border rounded-lg">キャンセル</button></div>
                </div>
            </div>
        );
    };

    // === PurchaseModal (ラベル付き + 金額0改善 + 写真) ===
    const PurchaseModal = ({ purchase, onClose, onSave }) => {
        const defPid = currentProjectId === 'all' ? (projects[0]?.id || 'project_1') : currentProjectId;
        const [form, setForm] = useState(purchase || { name: '', category: settings.categories[0]?.id || 'equipment', unitPrice: 0, quantity: 1, status: 'pending', priority: 'medium', assignee: '', paymentMethod: settings.paymentMethods[0]?.id || 'company_card', url: '', deliveryDate: '', projectId: defPid, images: [] });
        return (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
                    <div className="flex justify-between mb-4"><h2 className="text-xl font-bold">{purchase?.id ? '備品編集' : '新規備品'}</h2><button onClick={onClose}><X className="w-5 h-5" /></button></div>
                    <div className="space-y-3">
                        <div><label className="text-xs text-gray-500 block mb-1">品名 *</label><input type="text" placeholder="例: ノートPC" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
                        <div className="grid grid-cols-2 gap-3">
                            <div><label className="text-xs text-gray-500 block mb-1">カテゴリ</label><select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 border rounded-lg">{settings.categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
                            <div><label className="text-xs text-gray-500 block mb-1">優先度</label><select value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })} className="w-full px-3 py-2 border rounded-lg">{Object.entries(priorities).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}</select></div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div><label className="text-xs text-gray-500 block mb-1">プロジェクト</label><select value={form.projectId || defPid} onChange={e => setForm({ ...form, projectId: e.target.value })} className="w-full px-3 py-2 border rounded-lg">{projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
                            <div><label className="text-xs text-gray-500 block mb-1">納品予定日</label><input type="date" value={form.deliveryDate || ''} onChange={e => setForm({ ...form, deliveryDate: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <MoneyInput value={form.unitPrice} onChange={v => setForm({ ...form, unitPrice: v })} label="単価 (円)" placeholder="例: 15000" />
                            <MoneyInput value={form.quantity} onChange={v => setForm({ ...form, quantity: v })} label="個数" placeholder="例: 2" min={1} />
                        </div>
                        <div className="p-3 bg-blue-50 rounded-lg text-center"><span className="text-sm text-gray-600">合計: </span><span className="text-xl font-bold text-blue-600">¥{((Number(form.unitPrice) || 0) * (Number(form.quantity) || 0)).toLocaleString()}</span></div>
                        <div className="grid grid-cols-2 gap-3">
                            <div><label className="text-xs text-gray-500 block mb-1">担当者</label><select value={form.assignee} onChange={e => setForm({ ...form, assignee: e.target.value })} className="w-full px-3 py-2 border rounded-lg"><option value="">未設定</option>{members.map(m => <option key={m.id} value={m.name}>{m.name}</option>)}</select></div>
                            <div><label className="text-xs text-gray-500 block mb-1">支払方法</label><select value={form.paymentMethod} onChange={e => setForm({ ...form, paymentMethod: e.target.value })} className="w-full px-3 py-2 border rounded-lg">{settings.paymentMethods.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
                        </div>
                        <div><label className="text-xs text-gray-500 block mb-1">商品URL</label><input type="url" placeholder="https://..." value={form.url || ''} onChange={e => setForm({ ...form, url: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
                        <div><label className="text-xs text-gray-500 block mb-1">ステータス</label><select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} className="w-full px-3 py-2 border rounded-lg">{Object.entries(purchaseStatuses).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}</select></div>
                        <ImageAttachment images={form.images || []} onChange={(imgs) => setForm({ ...form, images: imgs })} />
                    </div>
                    <div className="flex gap-3 mt-6"><button onClick={() => onSave(form)} disabled={!form.name} className="flex-1 bg-blue-600 text-white py-2 rounded-lg disabled:opacity-50">保存</button><button onClick={onClose} className="px-4 py-2 border rounded-lg">キャンセル</button></div>
                </div>
            </div>
        );
    };

    // === BudgetModal (管理者のみ) ===
    const BudgetModal = ({ onClose }) => {
        const [form, setForm] = useState({ ...budget });
        const handleCatChange = (catId, value) => {
            const newCats = { ...form.categories, [catId]: Number(value) || 0 };
            const validIds = new Set(settings.categories.map(c => c.id));
            const newTotal = Object.entries(newCats).filter(([k]) => validIds.has(k)).reduce((s, [, v]) => s + v, 0);
            setForm({ ...form, categories: newCats, total: newTotal });
        };
        const ro = !isAdmin;
        return (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
                    <div className="flex justify-between items-center mb-4"><div className="flex items-center gap-2"><h2 className="text-xl font-bold">予算設定</h2>{ro && <span className="text-xs text-orange-600 bg-orange-50 px-2 py-1 rounded">閲覧のみ</span>}</div><button onClick={onClose}><X className="w-5 h-5" /></button></div>
                    <div className="space-y-4">
                        <div><label className="text-sm text-gray-600">総予算 (カテゴリ合計)</label><input type="number" value={form.total} readOnly className="w-full px-3 py-2 border rounded-lg bg-gray-100 cursor-not-allowed" /></div>
                        <div><label className="text-sm text-gray-600">アラート閾値 (%)</label><input type="number" value={form.alertThreshold} onChange={e => !ro && setForm({ ...form, alertThreshold: Number(e.target.value) })} className={`w-full px-3 py-2 border rounded-lg ${ro ? 'bg-gray-100 cursor-not-allowed' : ''}`} readOnly={ro} /></div>
                        <div><label className="text-sm text-gray-600 mb-2 block">カテゴリ別予算</label>{settings.categories.map(c => (<div key={c.id} className="flex items-center gap-2 mb-2"><span className="w-28 text-sm">{c.name}</span><input type="number" value={form.categories[c.id] || 0} onChange={e => !ro && handleCatChange(c.id, e.target.value)} className={`flex-1 px-3 py-1 border rounded ${ro ? 'bg-gray-100 cursor-not-allowed' : ''}`} readOnly={ro} /></div>))}</div>
                    </div>
                    <div className="flex gap-3 mt-6">{!ro && <button onClick={() => { setBudget(form, settings.categories); onClose(); }} className="flex-1 bg-blue-600 text-white py-2 rounded-lg">保存</button>}<button onClick={onClose} className={`px-4 py-2 border rounded-lg ${ro ? 'flex-1' : ''}`}>{ro ? '閉じる' : 'キャンセル'}</button></div>
                </div>
            </div>
        );
    };

    // === TaskDetailModal ===
    const TaskDetailModal = ({ task, onClose }) => {
        const [newComment, setNewComment] = useState('');
        const [newSubtask, setNewSubtask] = useState('');
        if (!task) return null;
        const label = getLabel(task.label);
        const status = getStatus(task.status);
        return (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                    <div className="sticky top-0 bg-white border-b p-4 flex justify-between"><h2 className="text-xl font-bold">{task.title}</h2><button onClick={onClose}><X className="w-5 h-5" /></button></div>
                    <div className="p-4 space-y-4">
                        <div className="flex flex-wrap gap-2">
                            <span className="px-2 py-1 rounded text-sm text-white" style={{ backgroundColor: status.color }}>{status.title}</span>
                            {task.label && <span className="px-2 py-1 rounded text-sm text-white" style={{ backgroundColor: label.color }}>{label.name}</span>}
                            {task.assignee && <span className="px-2 py-1 rounded text-sm bg-gray-100">{task.assignee}</span>}
                            {task.dueDate && <span className="px-2 py-1 rounded text-sm bg-orange-100 text-orange-700">{new Date(task.dueDate).toLocaleDateString('ja-JP')}</span>}
                        </div>
                        <p className="text-gray-600">{task.description || '説明なし'}</p>
                        {task.images?.length > 0 && <div><h3 className="font-semibold mb-2">添付画像</h3><div className="flex flex-wrap gap-2">{task.images.map((img, i) => <img key={i} src={img.data} alt="" className="w-24 h-24 object-cover rounded-lg border cursor-pointer hover:opacity-80" onClick={() => window.open(img.data, '_blank')} />)}</div></div>}
                        <div><h3 className="font-semibold mb-2">サブタスク</h3>
                            {task.subtasks?.map(st => (<label key={st.id} className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer"><input type="checkbox" checked={st.completed} onChange={() => toggleSubtask(task.id, st.id)} className="w-4 h-4" /><span className={st.completed ? 'line-through text-gray-400' : ''}>{st.title}</span></label>))}
                            <div className="flex gap-2 mt-2"><input type="text" value={newSubtask} onChange={e => setNewSubtask(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && newSubtask.trim()) { addSubtask(task.id, newSubtask); setNewSubtask(''); }}} placeholder="サブタスク追加..." className="flex-1 px-3 py-2 border rounded-lg text-sm" /><button onClick={() => { if (newSubtask.trim()) { addSubtask(task.id, newSubtask); setNewSubtask(''); }}} className="px-3 py-2 bg-blue-600 text-white rounded-lg text-sm">追加</button></div>
                        </div>
                        <div><h3 className="font-semibold mb-2">コメント</h3>
                            {task.comments?.map(c => (<div key={c.id} className="bg-gray-50 rounded p-2 mb-2"><div className="flex justify-between text-xs text-gray-500 mb-1"><span className="font-medium">{c.user}</span><span>{new Date(c.timestamp).toLocaleString('ja-JP')}</span></div><p className="text-sm">{c.text}</p></div>))}
                            <div className="flex gap-2"><input type="text" value={newComment} onChange={e => setNewComment(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && newComment.trim()) { addComment(task.id, newComment); setNewComment(''); }}} placeholder="コメント..." className="flex-1 px-3 py-2 border rounded-lg" /><button onClick={() => { if (newComment.trim()) { addComment(task.id, newComment); setNewComment(''); }}} className="px-4 py-2 bg-blue-600 text-white rounded-lg">送信</button></div>
                        </div>
                    </div>
                    <div className="border-t p-4 flex gap-2">
                        <button onClick={() => { setEditingTask(task); setShowModal(true); onClose(); }} className="flex-1 bg-blue-600 text-white py-2 rounded-lg">編集</button>
                        <button onClick={() => { if (confirm('削除しますか？')) { handleDeleteTask(task.id); onClose(); }}} className="px-4 py-2 border border-red-300 text-red-600 rounded-lg">削除</button>
                    </div>
                </div>
            </div>
        );
    };


    // === TaskCard (iPhone長押し修正: user-select:none, touch-action:none) ===
    const TaskCard = ({ task }) => {
        const label = getLabel(task.label);
        const member = getMember(task.assignee);
        const touchTimerRef = useRef(null);
        const handleTouchStart = (e) => {
            touchTimerRef.current = setTimeout(() => { setTouchDragTask(task); }, 400);
        };
        const handleTouchEnd = () => { clearTimeout(touchTimerRef.current); };
        const handleTouchMove = () => { clearTimeout(touchTimerRef.current); };
        return (
            <div
                draggable
                onDragStart={e => handleDragStart(e, task)}
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                onTouchMove={handleTouchMove}
                onClick={() => { if (!touchDragTask) { setSelectedTask(task); setShowTaskDetail(true); }}}
                className={`bg-white p-3 rounded-lg shadow-sm border hover:shadow-md cursor-pointer select-none ${touchDragTask?.id === task.id ? 'ring-2 ring-blue-500 bg-blue-50' : ''}`}
                style={{ WebkitUserSelect: 'none', userSelect: 'none', touchAction: touchDragTask ? 'none' : 'auto', WebkitTouchCallout: 'none' }}
            >
                <div className="font-medium mb-2">{task.title}</div>
                <div className="flex flex-wrap gap-1 mb-2">{task.label && <span className="px-2 py-0.5 rounded text-xs text-white" style={{ backgroundColor: label.color }}>{label.name}</span>}</div>
                <div className="flex justify-between items-center text-xs text-gray-500">
                    {task.assignee && <div className="flex items-center gap-1"><div className="w-5 h-5 rounded-full flex items-center justify-center text-white text-xs" style={{ backgroundColor: member?.color || '#6B7280' }}>{task.assignee[0]}</div>{task.assignee}</div>}
                    {task.dueDate && <span>{new Date(task.dueDate).toLocaleDateString('ja-JP', { month: 'short', day: 'numeric' })}</span>}
                </div>
            </div>
        );
    };

    // === DashboardPage (実用的なダッシュボード) ===
    const DashboardPage = () => {
        const memberStats = getMemberStats();
        const overdueTasks = getOverdueTasks();
        const completedCount = filteredTasks.filter(t => t.status === 'done').length;
        const completionRate = filteredTasks.length > 0 ? Math.round((completedCount / filteredTasks.length) * 100) : 0;
        const today = new Date(); today.setHours(0, 0, 0, 0);

        // 今週期限のタスク
        const endOfWeek = new Date(today); endOfWeek.setDate(today.getDate() + (7 - today.getDay()));
        const thisWeekTasks = filteredTasks.filter(t => t.dueDate && t.status !== 'done' && new Date(t.dueDate) >= today && new Date(t.dueDate) <= endOfWeek);

        // ステータス別カウント
        const statusCounts = settings.statuses.map(s => ({ ...s, count: filteredTasks.filter(t => t.status === s.id).length }));

        // 直近のアクティビティ（最近更新されたタスク5件）
        const recentTasks = [...filteredTasks].sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '')).slice(0, 5);

        // 近日のマイルストーン
        const upcomingMilestones = [...milestones].filter(m => m.date >= today.toISOString().split('T')[0]).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);

        // 承認待ち備品
        const pendingPurchases = purchases.filter(p => p.status === 'pending').slice(0, 5);

        return (
            <div className="p-4 md:p-6 space-y-4 md:space-y-6">
                <div className="sticky top-[44px] md:top-0 z-10 bg-gray-50 pb-2 -mx-4 px-4 md:mx-0 md:px-0 pt-1 flex justify-between items-center">
                    <h1 className="text-xl md:text-2xl font-bold">ダッシュボード</h1>
                    <div className="hidden md:block"><ProjectSelector /></div>
                </div>

                {/* KPIカード */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-white rounded-xl p-4 border"><div className="flex items-center gap-2 text-gray-500 text-sm mb-1"><Target className="w-4 h-4" />全タスク</div><div className="text-2xl font-bold">{filteredTasks.length}</div></div>
                    <div className="bg-white rounded-xl p-4 border"><div className="flex items-center gap-2 text-gray-500 text-sm mb-1"><CheckCircle2 className="w-4 h-4 text-green-500" />完了率</div><div className="text-2xl font-bold text-green-600">{completionRate}%</div><div className="w-full bg-gray-200 rounded-full h-1.5 mt-2"><div className="h-1.5 rounded-full bg-green-500" style={{ width: `${completionRate}%` }} /></div></div>
                    <div className="bg-white rounded-xl p-4 border"><div className="flex items-center gap-2 text-gray-500 text-sm mb-1"><Clock className="w-4 h-4 text-red-500" />期限切れ</div><div className="text-2xl font-bold text-red-600">{overdueTasks.length}</div></div>
                    <div className="bg-white rounded-xl p-4 border"><div className="flex items-center gap-2 text-gray-500 text-sm mb-1"><TrendingUp className="w-4 h-4 text-blue-500" />予算残</div><div className={`text-2xl font-bold ${budgetStats.isNearLimit ? 'text-orange-600' : 'text-blue-600'}`}>¥{budgetStats.remaining.toLocaleString()}</div><div className="text-xs text-gray-500 mt-1">{budgetStats.usagePercent.toFixed(0)}% 使用</div></div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* ステータス別進捗 */}
                    <div className="bg-white rounded-xl p-4 border">
                        <h2 className="font-bold mb-4 flex items-center gap-2"><List className="w-5 h-5" />ステータス別</h2>
                        <div className="space-y-3">{statusCounts.map(s => (
                            <div key={s.id} className="flex items-center gap-3">
                                <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: s.color }} />
                                <span className="w-20 text-sm font-medium">{s.title}</span>
                                <div className="flex-1 bg-gray-100 rounded-full h-6 relative overflow-hidden">
                                    <div className="h-full rounded-full flex items-center justify-end pr-2 text-xs font-semibold text-white" style={{ width: `${filteredTasks.length > 0 ? (s.count / filteredTasks.length) * 100 : 0}%`, backgroundColor: s.color, minWidth: s.count > 0 ? '2rem' : '0' }}>{s.count > 0 && s.count}</div>
                                </div>
                            </div>
                        ))}</div>
                    </div>

                    {/* 今週の期限タスク */}
                    <div className="bg-white rounded-xl p-4 border">
                        <h2 className="font-bold mb-4 flex items-center gap-2"><Calendar className="w-5 h-5" />今週の期限タスク</h2>
                        {thisWeekTasks.length === 0 ? <p className="text-gray-400 text-sm">今週期限のタスクはありません</p> :
                            <div className="space-y-2">{thisWeekTasks.map(t => {
                                const st = getStatus(t.status);
                                return (<div key={t.id} onClick={() => { setSelectedTask(t); setShowTaskDetail(true); }} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg cursor-pointer">
                                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: st.color }} />
                                    <span className="flex-1 text-sm truncate">{t.title}</span>
                                    <span className="text-xs text-gray-500">{new Date(t.dueDate).toLocaleDateString('ja-JP', { month: 'short', day: 'numeric' })}</span>
                                    {t.assignee && <div className="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs flex-shrink-0" style={{ backgroundColor: getMember(t.assignee)?.color || '#6B7280' }}>{t.assignee[0]}</div>}
                                </div>);
                            })}</div>
                        }
                    </div>

                    {/* メンバー別進捗 */}
                    <div className="bg-white rounded-xl p-4 border">
                        <h2 className="font-bold mb-4 flex items-center gap-2"><Users className="w-5 h-5" />メンバー別進捗</h2>
                        <div className="space-y-3">{memberStats.map(m => (
                            <div key={m.id} className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm flex-shrink-0" style={{ backgroundColor: m.color }}>{m.name[0]}</div>
                                <div className="flex-1">
                                    <div className="flex justify-between text-sm"><span className="font-medium">{m.name}</span><span className="text-gray-500">{m.done}/{m.total}</span></div>
                                    <div className="w-full bg-gray-200 rounded-full h-2 mt-1"><div className="h-2 rounded-full bg-blue-500" style={{ width: `${m.total > 0 ? (m.done / m.total) * 100 : 0}%` }} /></div>
                                </div>
                            </div>
                        ))}</div>
                    </div>

                    {/* 期限切れ + 承認待ち + マイルストーン */}
                    <div className="space-y-4">
                        {overdueTasks.length > 0 && <div className="bg-red-50 rounded-xl p-4 border border-red-200">
                            <h2 className="font-bold text-red-700 mb-3 flex items-center gap-2"><AlertTriangle className="w-5 h-5" />期限切れ ({overdueTasks.length})</h2>
                            <div className="space-y-2">{overdueTasks.slice(0, 5).map(t => (<div key={t.id} onClick={() => { setSelectedTask(t); setShowTaskDetail(true); }} className="bg-white p-2 rounded-lg flex justify-between items-center cursor-pointer hover:shadow text-sm"><span className="truncate">{t.title}</span><span className="text-red-600 flex-shrink-0 ml-2">{new Date(t.dueDate).toLocaleDateString('ja-JP', { month: 'short', day: 'numeric' })}</span></div>))}</div>
                        </div>}

                        {pendingPurchases.length > 0 && <div className="bg-yellow-50 rounded-xl p-4 border border-yellow-200">
                            <h2 className="font-bold text-yellow-700 mb-3 flex items-center gap-2"><ShoppingCart className="w-5 h-5" />承認待ち備品 ({pendingPurchases.length})</h2>
                            <div className="space-y-2">{pendingPurchases.map(p => (<div key={p.id} className="bg-white p-2 rounded-lg flex justify-between items-center text-sm"><span className="truncate">{p.name}</span><span className="font-semibold text-yellow-700">¥{(p.total || 0).toLocaleString()}</span></div>))}</div>
                        </div>}

                        {upcomingMilestones.length > 0 && <div className="bg-white rounded-xl p-4 border">
                            <h2 className="font-bold mb-3 flex items-center gap-2"><Flag className="w-5 h-5" />近日のマイルストーン</h2>
                            <div className="space-y-2">{upcomingMilestones.map(m => {
                                const daysLeft = Math.ceil((new Date(m.date) - today) / 86400000);
                                return (<div key={m.id} className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg">
                                    <Flag className="w-4 h-4 flex-shrink-0" style={{ color: m.color }} />
                                    <div className="flex-1"><div className="font-medium text-sm">{m.title}</div><div className="text-xs text-gray-500">{m.date}</div></div>
                                    <span className={`text-xs font-semibold px-2 py-1 rounded ${daysLeft <= 7 ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>{daysLeft}日後</span>
                                </div>);
                            })}</div>
                        </div>}

                        {/* 直近更新タスク */}
                        <div className="bg-white rounded-xl p-4 border">
                            <h2 className="font-bold mb-3 flex items-center gap-2"><Clock className="w-5 h-5" />最近の更新</h2>
                            {recentTasks.length === 0 ? <p className="text-gray-400 text-sm">まだタスクがありません</p> :
                                <div className="space-y-2">{recentTasks.map(t => {
                                    const st = getStatus(t.status);
                                    return (<div key={t.id} onClick={() => { setSelectedTask(t); setShowTaskDetail(true); }} className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer text-sm">
                                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: st.color }} />
                                        <span className="flex-1 truncate">{t.title}</span>
                                        <span className="text-xs text-gray-400">{t.updatedAt ? new Date(t.updatedAt).toLocaleDateString('ja-JP', { month: 'short', day: 'numeric' }) : ''}</span>
                                    </div>);
                                })}</div>
                            }
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    // === BoardPage (Kanban + Gantt with zoom) ===
    const BoardPage = () => (
        <div className="p-4 md:p-6">
            <div className="sticky top-[44px] md:top-0 z-10 bg-gray-50 pb-3 -mx-4 px-4 md:mx-0 md:px-0 pt-1">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 mb-3">
                    <div className="flex gap-2 flex-wrap">
                        <div className="hidden md:block"><ProjectSelector /></div>
                        <button onClick={() => setCurrentView('kanban')} className={`px-3 py-1.5 rounded-lg text-sm ${currentView === 'kanban' ? 'bg-blue-600 text-white' : 'bg-gray-100'}`}>カンバン</button>
                        <button onClick={() => setCurrentView('gantt')} className={`px-3 py-1.5 rounded-lg text-sm ${currentView === 'gantt' ? 'bg-blue-600 text-white' : 'bg-gray-100'}`}>ガント</button>
                        {currentView === 'gantt' && (
                            <select value={ganttRange} onChange={e => setGanttRange(e.target.value)} className="px-2 py-1.5 border rounded-lg bg-white text-sm">
                                <option value="current">拡大</option><option value="1m">1ヶ月</option><option value="3m">3ヶ月</option><option value="6m">6ヶ月</option>
                            </select>
                        )}
                    </div>
                    <div className="flex gap-2 w-full md:w-auto">
                        <input type="text" placeholder="検索..." value={filters.search} onChange={e => setFilters({ ...filters, search: e.target.value })} className="px-3 py-1.5 border rounded-lg flex-1 md:flex-none md:w-40 text-sm" />
                        <select value={filters.assignee} onChange={e => setFilters({ ...filters, assignee: e.target.value })} className="px-2 py-1.5 border rounded-lg text-sm hidden md:block"><option value="all">担当者</option>{members.map(m => <option key={m.id} value={m.name}>{m.name}</option>)}</select>
                        <button onClick={() => { setEditingTask(null); setShowModal(true); }} className="bg-blue-600 text-white px-3 py-1.5 rounded-lg flex items-center gap-1 text-sm"><Plus className="w-4 h-4" />タスク</button>
                    </div>
                </div>
            </div>

            {/* タッチドラッグ中のヒント */}
            {touchDragTask && <div className="bg-blue-100 border border-blue-300 rounded-lg p-2 mb-4 text-sm text-blue-700 text-center">「{touchDragTask.title}」を移動中 — 移動先のカラムをタップ ／ <button onClick={() => setTouchDragTask(null)} className="underline font-semibold">キャンセル</button></div>}

            {currentView === 'kanban' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {settings.statuses.map(status => {
                        const handleTouchDrop = () => { if (touchDragTask && touchDragTask.status !== status.id) { setTasks(tasks.map(t => t.id === touchDragTask.id ? { ...t, status: status.id } : t)); setTouchDragTask(null); }};
                        return (
                            <div key={status.id} onDragOver={handleDragOver} onDrop={e => handleDrop(e, status.id)} onClick={touchDragTask ? handleTouchDrop : undefined}
                                className={`rounded-xl p-3 min-h-[300px] border-2 ${status.bgColor} ${touchDragTask && touchDragTask.status !== status.id ? 'ring-2 ring-blue-400 ring-dashed' : ''}`}>
                                <div className="flex justify-between items-center mb-3">
                                    <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full" style={{ backgroundColor: status.color }} /><span className="font-semibold">{status.title}</span></div>
                                    <span className="text-sm text-gray-500">{filteredTasks.filter(t => t.status === status.id).length}</span>
                                </div>
                                <div className="space-y-2">{filteredTasks.filter(t => t.status === status.id).map(task => <TaskCard key={task.id} task={task} />)}</div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="bg-white rounded-xl border overflow-x-auto">
                    {(() => {
                        const dates = getGanttDates();
                        const months = getMonthHeaders(dates);
                        const getMilestonePos = (m) => { const off = Math.floor((new Date(m.date) - dates[0]) / 86400000); return off >= 0 && off < dates.length ? off : null; };
                        const showDayLabels = cellW >= 16;
                        return (
                            <div style={{ minWidth: dates.length * cellW + 200 }}>
                                <div className="flex border-b bg-gray-50 sticky top-0">
                                    <div className="w-48 flex-shrink-0 p-2 font-semibold border-r">タスク</div>
                                    <div className="flex-1 relative">
                                        <div className="flex h-6 border-b">{months.map((m, i) => <div key={i} className="absolute top-0 text-xs font-semibold px-1 bg-blue-100 text-blue-700 rounded" style={{ left: m.start * cellW }}>{m.year}/{m.month}月</div>)}</div>
                                        <div className="flex h-6 relative">
                                            {showDayLabels && dates.map((d, i) => <div key={i} className={`text-center text-xs ${d.getDay() === 0 || d.getDay() === 6 ? 'bg-gray-100' : ''}`} style={{ width: cellW }}>{d.getDate()}</div>)}
                                            {milestones.map(m => { const pos = getMilestonePos(m); if (pos === null) return null; return (<div key={m.id} onClick={() => setShowMilestonePopup(m)} className="absolute top-0 h-6 flex items-center justify-center cursor-pointer hover:scale-125 transition-transform z-20" style={{ left: pos * cellW + (cellW / 2 - 12) }} title={`${m.title}: ${m.description}`}><div className="w-6 h-6 rounded-full flex items-center justify-center shadow-md border-2 border-white" style={{ backgroundColor: m.color }}><Flag className="w-3.5 h-3.5 text-white" /></div></div>); })}
                                        </div>
                                    </div>
                                </div>
                                <div className="relative">
                                    {filteredTasks.map(task => {
                                        const pos = getTaskPosition(task, dates);
                                        const status = getStatus(task.status);
                                        const isMe = currentMember && task.assignee === currentMember.name;
                                        return (
                                            <div key={task.id} className={`flex border-b hover:bg-gray-50 ${isMe ? 'bg-orange-50' : ''}`}>
                                                <div className="w-48 flex-shrink-0 p-2 border-r truncate flex items-center gap-2 text-sm">
                                                    {isMe && <div className="w-2 h-2 rounded-full bg-orange-500 flex-shrink-0" />}{task.title}
                                                </div>
                                                <div className="flex-1 relative h-10">
                                                    {milestones.map(m => { const mP = getMilestonePos(m); if (mP === null) return null; return <div key={m.id} className="absolute top-0 h-full w-0.5 opacity-30" style={{ left: mP * cellW + cellW / 2, backgroundColor: m.color }} />; })}
                                                    {pos && <div onClick={() => { setSelectedTask(task); setShowTaskDetail(true); }} className={`absolute top-1 h-8 rounded cursor-pointer text-white text-xs flex items-center px-1 overflow-hidden ${isMe ? 'ring-2 ring-orange-500 ring-offset-1' : ''}`} style={{ left: pos.startOffset * cellW, width: Math.max(pos.duration * cellW, cellW), backgroundColor: status.color }}>{cellW >= 12 && <span className="truncate">{task.title}</span>}</div>}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })()}
                </div>
            )}
        </div>
    );

    // === PurchasesPage ===
    const PurchasesPage = () => {
        const handleSort = (key) => setPurchaseSort(prev => ({ key, order: prev.key === key && prev.order === 'asc' ? 'desc' : 'asc' }));
        const SortHeader = ({ label, sortKey }) => (<th className="text-left p-2 md:p-3 cursor-pointer hover:bg-gray-100 select-none whitespace-nowrap text-xs md:text-sm" onClick={() => handleSort(sortKey)}>{label} {purchaseSort.key === sortKey && (purchaseSort.order === 'asc' ? '↑' : '↓')}</th>);

        return (
            <div className="p-4 md:p-6">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 mb-4">
                    <div className="flex items-center gap-3 w-full md:w-auto">
                        <h1 className="text-xl md:text-2xl font-bold">備品管理</h1>
                        <div className="hidden md:block"><ProjectSelector /></div>
                    </div>
                    <div className="flex gap-2 w-full md:w-auto">
                        <button onClick={() => setShowBudgetModal(true)} className="px-3 py-2 border rounded-lg text-sm flex-1 md:flex-none">予算</button>
                        <button onClick={exportToCSV} className="px-3 py-2 border rounded-lg text-sm hidden md:block">CSV</button>
                        <button onClick={() => { setEditingPurchase(null); setShowPurchaseModal(true); }} className="bg-blue-600 text-white px-3 py-2 rounded-lg flex items-center gap-1 text-sm flex-1 md:flex-none"><Plus className="w-4 h-4" />追加</button>
                    </div>
                </div>
                {/* 予算サマリー（モバイル: 横スクロール） */}
                <div className="flex gap-3 mb-4 overflow-x-auto pb-2 -mx-4 px-4 md:mx-0 md:px-0 md:grid md:grid-cols-5">
                    <div className="bg-white rounded-xl p-3 border cursor-pointer hover:shadow min-w-[120px] flex-shrink-0 md:min-w-0" onClick={() => setShowBudgetModal(true)}><div className="text-xs text-gray-500">総予算</div><div className="text-lg font-bold">¥{budgetStats.effectiveTotal.toLocaleString()}</div></div>
                    <div className="bg-white rounded-xl p-3 border min-w-[120px] flex-shrink-0 md:min-w-0"><div className="text-xs text-gray-500">予想</div><div className="text-lg font-bold text-gray-700">¥{budgetStats.expectedCost.toLocaleString()}</div></div>
                    <div className="bg-white rounded-xl p-3 border min-w-[120px] flex-shrink-0 md:min-w-0"><div className="text-xs text-gray-500">支出</div><div className="text-lg font-bold text-red-600">¥{budgetStats.totalSpent.toLocaleString()}</div></div>
                    <div className="bg-white rounded-xl p-3 border min-w-[120px] flex-shrink-0 md:min-w-0"><div className="text-xs text-gray-500">残額</div><div className={`text-lg font-bold ${budgetStats.isNearLimit ? 'text-orange-600' : 'text-green-600'}`}>¥{budgetStats.remaining.toLocaleString()}</div></div>
                    <div className="bg-white rounded-xl p-3 border min-w-[120px] flex-shrink-0 md:min-w-0"><div className="text-xs text-gray-500">使用率</div><div className={`text-lg font-bold ${budgetStats.isNearLimit ? 'text-orange-600' : 'text-blue-600'}`}>{budgetStats.usagePercent.toFixed(1)}%</div></div>
                </div>

                {/* テーブル: theadをstickyで固定 */}
                <div className="bg-white rounded-xl border overflow-auto max-h-[calc(100vh-320px)] md:max-h-none">
                    <table className="w-full min-w-[700px]">
                        <thead className="bg-gray-50 sticky top-0 z-10 shadow-sm"><tr>
                            <SortHeader label="品名" sortKey="name" /><SortHeader label="カテゴリ" sortKey="category" />
                            <th className="text-right p-2 md:p-3 whitespace-nowrap text-xs md:text-sm">単価</th>
                            <th className="text-right p-2 md:p-3 whitespace-nowrap text-xs md:text-sm">数量</th>
                            <th className="text-right p-2 md:p-3 whitespace-nowrap text-xs md:text-sm">合計</th>
                            <SortHeader label="ステータス" sortKey="status" /><SortHeader label="担当" sortKey="assignee" />
                            <th className="p-2 md:p-3 text-center text-xs md:text-sm">完了</th><th className="p-2 md:p-3"></th>
                        </tr></thead>
                        <tbody>{sortedPurchases.map(p => (
                            <tr key={p.id} className={`border-t hover:bg-gray-50 ${p.status === 'purchased' ? 'bg-green-50' : ''}`}>
                                <td className="p-2 md:p-3">
                                    <div className="flex items-center gap-1">
                                        <span className="text-sm">{p.name}</span>
                                        {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} className="text-blue-500 hover:text-blue-700 flex-shrink-0"><ExternalLink className="w-3.5 h-3.5" /></a>}
                                    </div>
                                    {p.images?.length > 0 && <div className="flex gap-1 mt-1">{p.images.slice(0, 3).map((img, i) => <img key={i} src={img.data} alt="" className="w-7 h-7 object-cover rounded border" />)}{p.images.length > 3 && <span className="text-xs text-gray-400 self-center">+{p.images.length - 3}</span>}</div>}
                                </td>
                                <td className="p-2 md:p-3 text-xs md:text-sm">{getCategory(p.category).name}</td>
                                <td className="p-2 md:p-3 text-right text-xs md:text-sm">¥{(p.unitPrice || 0).toLocaleString()}</td>
                                <td className="p-2 md:p-3 text-right text-xs md:text-sm">{p.quantity}</td>
                                <td className="p-2 md:p-3 text-right font-semibold text-xs md:text-sm">¥{(p.total || 0).toLocaleString()}</td>
                                <td className="p-2 md:p-3"><span className={`px-1.5 py-0.5 rounded text-xs ${purchaseStatuses[p.status]?.color || ''}`}>{purchaseStatuses[p.status]?.name || p.status}</span></td>
                                <td className="p-2 md:p-3 text-xs md:text-sm">{p.assignee}</td>
                                <td className="p-2 md:p-3 text-center"><input type="checkbox" checked={p.status === 'purchased'} onChange={() => togglePurchaseStatus(p.id)} className="w-5 h-5 cursor-pointer accent-green-600" /></td>
                                <td className="p-2 md:p-3">
                                    <div className="flex gap-1 justify-end">
                                        <button onClick={() => { setEditingPurchase(p); setShowPurchaseModal(true); }} className="text-blue-600 text-xs px-1.5 py-0.5 hover:bg-blue-50 rounded">編集</button>
                                        <button onClick={() => { if (confirm('削除しますか？')) handleDeletePurchase(p.id); }} className="text-red-600 text-xs px-1.5 py-0.5 hover:bg-red-50 rounded">削除</button>
                                    </div>
                                </td>
                            </tr>
                        ))}</tbody>
                    </table>
                </div>
            </div>
        );
    };

    // === SettingsPage ===
    const SettingsPage = () => {
        const tab = settingsTab; const setTab = setSettingsTab;
        const [newMember, setNewMember] = useState({ name: '', email: '', color: colorPalette[members.length % colorPalette.length] });
        const [newLabel, setNewLabel] = useState({ id: '', name: '', color: colorPalette[0] });
        const [newStatus, setNewStatus] = useState({ id: '', title: '', color: colorPalette[0] });
        const [newCategory, setNewCategory] = useState({ id: '', name: '' });
        const [newPayment, setNewPayment] = useState({ id: '', name: '' });

        const EditableInput = ({ value, onSave, type = 'text', className = '', placeholder = '' }) => {
            const [lv, setLv] = useState(value);
            return (<input type={type} value={lv} onChange={e => setLv(e.target.value)} onBlur={() => { if (lv !== value) onSave(lv); }} onKeyDown={e => { if (e.key === 'Enter') e.target.blur(); }} className={className} placeholder={placeholder} />);
        };

        const availableTabs = [
            { id: 'members', label: 'メンバー' },
            ...(isAdmin ? [{ id: 'statuses', label: 'ステータス' }, { id: 'labels', label: 'ラベル' }, { id: 'categories', label: 'カテゴリ' }, { id: 'payments', label: '支払方法' }, { id: 'projects', label: 'プロジェクト' }] : []),
            ...(canInviteMembers ? [{ id: 'invites', label: '招待管理' }] : []),
            ...(isAdmin ? [{ id: 'milestones', label: 'マイルストーン' }] : [])
        ];

        return (
            <div className="p-4 md:p-6">
                <h1 className="text-2xl font-bold mb-6">設定</h1>
                <div className="flex flex-wrap gap-2 border-b mb-6">{availableTabs.map(t => (<button key={t.id} onClick={() => setTab(t.id)} className={`px-4 py-2 ${tab === t.id ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-600'}`}>{t.label}</button>))}</div>

                {tab === 'members' && <div className="bg-white rounded-xl border p-4"><div className="space-y-2 mb-4">{members.map(m => (
                    <div key={m.id} className="flex items-center gap-3 p-2 bg-gray-50 rounded flex-wrap">
                        <input type="color" defaultValue={m.color} onBlur={e => setMembers(members.map(x => x.id === m.id ? { ...x, color: e.target.value } : x))} className="w-8 h-8 rounded cursor-pointer" />
                        <EditableInput value={m.name} onSave={val => setMembers(members.map(x => x.id === m.id ? { ...x, name: val } : x))} className="flex-1 min-w-[100px] px-2 py-1 border rounded" />
                        <EditableInput value={m.email} onSave={val => setMembers(members.map(x => x.id === m.id ? { ...x, email: val } : x))} type="email" className="flex-1 min-w-[140px] px-2 py-1 border rounded" />
                        {isAdmin ? (
                            <select value={m.role || 'member'} onChange={e => { if (m.role !== 'owner') setMembers(members.map(x => x.id === m.id ? { ...x, role: e.target.value } : x)); }} disabled={m.role === 'owner'} className={`px-2 py-1 border rounded text-sm ${m.role === 'owner' ? 'bg-gray-100 cursor-not-allowed' : ''}`}>
                                <option value="owner" disabled>オーナー</option><option value="admin">管理者</option><option value="member">メンバー</option>
                            </select>
                        ) : (
                            <span className={`px-2 py-1 rounded text-xs ${m.role === 'owner' ? 'bg-purple-100 text-purple-700' : m.role === 'admin' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'}`}>{m.role === 'owner' ? 'オーナー' : m.role === 'admin' ? '管理者' : 'メンバー'}</span>
                        )}
                        {isAdmin && m.role !== 'owner' && <button onClick={() => setMembers(members.filter(x => x.id !== m.id))} className="text-red-500 hover:bg-red-50 p-1 rounded"><X className="w-4 h-4" /></button>}
                    </div>))}</div>
                    {isAdmin && <div className="flex gap-2 flex-wrap"><input type="color" value={newMember.color} onChange={e => setNewMember({ ...newMember, color: e.target.value })} className="w-10 h-10 rounded" /><input type="text" placeholder="名前" value={newMember.name} onChange={e => setNewMember({ ...newMember, name: e.target.value })} className="flex-1 min-w-[100px] px-3 py-2 border rounded-lg" /><input type="email" placeholder="メール" value={newMember.email} onChange={e => setNewMember({ ...newMember, email: e.target.value })} className="flex-1 min-w-[140px] px-3 py-2 border rounded-lg" /><button onClick={() => { if (newMember.name) { setMembers([...members, { ...newMember, id: `member_${Date.now()}`, role: 'member' }]); setNewMember({ name: '', email: '', color: colorPalette[(members.length + 1) % colorPalette.length] }); }}} className="bg-blue-600 text-white px-4 py-2 rounded-lg">追加</button></div>}
                </div>}

                {tab === 'statuses' && <div className="bg-white rounded-xl border p-4"><div className="space-y-2 mb-4">{settings.statuses.map(s => (
                    <div key={s.id} className="flex items-center gap-3 p-2 bg-gray-50 rounded">
                        <input type="color" defaultValue={s.color} onBlur={e => setSettings({ ...settings, statuses: settings.statuses.map(x => x.id === s.id ? { ...x, color: e.target.value } : x) })} className="w-8 h-8 rounded" />
                        <EditableInput value={s.title} onSave={val => setSettings({ ...settings, statuses: settings.statuses.map(x => x.id === s.id ? { ...x, title: val } : x) })} className="flex-1 px-2 py-1 border rounded" />
                        <button onClick={() => setSettings({ ...settings, statuses: settings.statuses.filter(x => x.id !== s.id) })} className="text-red-500 p-1"><X className="w-4 h-4" /></button>
                    </div>))}</div>
                    <div className="flex gap-2"><input type="color" value={newStatus.color} onChange={e => setNewStatus({ ...newStatus, color: e.target.value })} className="w-10 h-10 rounded" /><input type="text" placeholder="ステータス名" value={newStatus.title} onChange={e => setNewStatus({ ...newStatus, title: e.target.value, id: e.target.value.toLowerCase().replace(/\s+/g, '_') })} className="flex-1 px-3 py-2 border rounded-lg" /><button onClick={() => { if (newStatus.title) { setSettings({ ...settings, statuses: [...settings.statuses, { ...newStatus, bgColor: 'bg-gray-50 border-gray-200' }] }); setNewStatus({ id: '', title: '', color: colorPalette[0] }); }}} className="bg-blue-600 text-white px-4 py-2 rounded-lg">追加</button></div>
                </div>}

                {tab === 'labels' && <div className="bg-white rounded-xl border p-4"><div className="space-y-2 mb-4">{settings.labels.map(l => (
                    <div key={l.id} className="flex items-center gap-3 p-2 bg-gray-50 rounded">
                        <input type="color" defaultValue={l.color} onBlur={e => setSettings({ ...settings, labels: settings.labels.map(x => x.id === l.id ? { ...x, color: e.target.value } : x) })} className="w-8 h-8 rounded" />
                        <EditableInput value={l.name} onSave={val => setSettings({ ...settings, labels: settings.labels.map(x => x.id === l.id ? { ...x, name: val } : x) })} className="flex-1 px-2 py-1 border rounded" />
                        <button onClick={() => setSettings({ ...settings, labels: settings.labels.filter(x => x.id !== l.id) })} className="text-red-500 p-1"><X className="w-4 h-4" /></button>
                    </div>))}</div>
                    <div className="flex gap-2"><input type="color" value={newLabel.color} onChange={e => setNewLabel({ ...newLabel, color: e.target.value })} className="w-10 h-10 rounded" /><input type="text" placeholder="ラベル名" value={newLabel.name} onChange={e => setNewLabel({ ...newLabel, name: e.target.value, id: e.target.value.toLowerCase().replace(/\s+/g, '_') })} className="flex-1 px-3 py-2 border rounded-lg" /><button onClick={() => { if (newLabel.name) { setSettings({ ...settings, labels: [...settings.labels, newLabel] }); setNewLabel({ id: '', name: '', color: colorPalette[0] }); }}} className="bg-blue-600 text-white px-4 py-2 rounded-lg">追加</button></div>
                </div>}

                {tab === 'categories' && <div className="bg-white rounded-xl border p-4"><div className="space-y-2 mb-4">{settings.categories.map(c => (
                    <div key={c.id} className="flex items-center gap-3 p-2 bg-gray-50 rounded">
                        <EditableInput value={c.name} onSave={val => setSettings({ ...settings, categories: settings.categories.map(x => x.id === c.id ? { ...x, name: val } : x) })} className="flex-1 px-2 py-1 border rounded" />
                        <button onClick={() => setSettings({ ...settings, categories: settings.categories.filter(x => x.id !== c.id) })} className="text-red-500 p-1"><X className="w-4 h-4" /></button>
                    </div>))}</div>
                    <div className="flex gap-2"><input type="text" placeholder="カテゴリ名" value={newCategory.name} onChange={e => setNewCategory({ name: e.target.value, id: e.target.value.toLowerCase().replace(/\s+/g, '_') })} className="flex-1 px-3 py-2 border rounded-lg" /><button onClick={() => { if (newCategory.name) { setSettings({ ...settings, categories: [...settings.categories, newCategory] }); setNewCategory({ id: '', name: '' }); }}} className="bg-blue-600 text-white px-4 py-2 rounded-lg">追加</button></div>
                </div>}

                {tab === 'payments' && <div className="bg-white rounded-xl border p-4"><div className="space-y-2 mb-4">{settings.paymentMethods.map(p => (
                    <div key={p.id} className="flex items-center gap-3 p-2 bg-gray-50 rounded">
                        <EditableInput value={p.name} onSave={val => setSettings({ ...settings, paymentMethods: settings.paymentMethods.map(x => x.id === p.id ? { ...x, name: val } : x) })} className="flex-1 px-2 py-1 border rounded" />
                        <button onClick={() => setSettings({ ...settings, paymentMethods: settings.paymentMethods.filter(x => x.id !== p.id) })} className="text-red-500 p-1"><X className="w-4 h-4" /></button>
                    </div>))}</div>
                    <div className="flex gap-2"><input type="text" placeholder="支払方法名" value={newPayment.name} onChange={e => setNewPayment({ name: e.target.value, id: e.target.value.toLowerCase().replace(/\s+/g, '_') })} className="flex-1 px-3 py-2 border rounded-lg" /><button onClick={() => { if (newPayment.name) { setSettings({ ...settings, paymentMethods: [...settings.paymentMethods, newPayment] }); setNewPayment({ id: '', name: '' }); }}} className="bg-blue-600 text-white px-4 py-2 rounded-lg">追加</button></div>
                </div>}

                {tab === 'projects' && <div className="bg-white rounded-xl border p-4"><div className="space-y-2 mb-4">{projects.map(p => (
                    <div key={p.id} className="flex items-center gap-3 p-2 bg-gray-50 rounded">
                        <input type="color" defaultValue={p.color} onBlur={e => setProjects(projects.map(x => x.id === p.id ? { ...x, color: e.target.value } : x))} className="w-8 h-8 rounded" />
                        <EditableInput value={p.name} onSave={val => setProjects(projects.map(x => x.id === p.id ? { ...x, name: val } : x))} className="flex-1 px-2 py-1 border rounded" />
                        <button onClick={() => { if (projects.length > 1) setProjects(projects.filter(x => x.id !== p.id)); }} className="text-red-500 p-1" disabled={projects.length <= 1}><X className="w-4 h-4" /></button>
                    </div>))}</div>
                    <button onClick={() => setProjects([...projects, { id: `project_${Date.now()}`, name: '新規プロジェクト', color: colorPalette[projects.length % colorPalette.length], createdAt: new Date().toISOString() }])} className="bg-blue-600 text-white px-4 py-2 rounded-lg">プロジェクト追加</button>
                </div>}

                {tab === 'invites' && canInviteMembers && <InviteTab />}
                {tab === 'milestones' && isAdmin && <MilestoneTab />}
            </div>
        );
    };

    // === InviteTab ===
    const InviteTab = () => {
        const [inviteEmail, setInviteEmail] = useState('');
        const [inviteRole, setInviteRole] = useState('member');
        return (
            <div className="bg-white rounded-xl border p-4">
                <h3 className="font-semibold mb-4">新しいメンバーを招待</h3>
                <div className="flex gap-2 mb-6">
                    <input type="email" value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} placeholder="メールアドレス" className="flex-1 px-3 py-2 border rounded-lg" />
                    <select value={inviteRole} onChange={e => setInviteRole(e.target.value)} className="px-3 py-2 border rounded-lg"><option value="member">メンバー</option><option value="admin">管理者</option></select>
                    <button onClick={async () => { if (inviteEmail.trim()) { await createInvite(inviteEmail.trim(), inviteRole); setInviteEmail(''); }}} className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2"><UserPlus className="w-4 h-4" />招待</button>
                </div>
                {invites.length > 0 && <div><h4 className="text-sm font-medium text-gray-600 mb-2">保留中の招待</h4><div className="space-y-2">{invites.map(inv => (
                    <div key={inv.id} className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                        <div><span className="font-medium">{inv.email}</span><span className={`ml-2 text-xs px-2 py-1 rounded ${inv.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-700'}`}>{inv.role === 'admin' ? '管理者' : 'メンバー'}</span></div>
                        <button onClick={() => deleteInvite(inv.id)} className="text-red-500 hover:bg-red-50 p-1 rounded"><X className="w-4 h-4" /></button>
                    </div>
                ))}</div></div>}
            </div>
        );
    };

    // === MilestoneTab (日付順ソート) ===
    const MilestoneTab = () => {
        const [newMilestone, setNewMilestone] = useState({ title: '', description: '', date: '', color: '#EF4444' });
        const [editMil, setEditMil] = useState(null);
        const sortedMilestones = [...milestones].sort((a, b) => (a.date || '').localeCompare(b.date || ''));
        return (
            <div className="bg-white rounded-xl border p-4">
                <h3 className="font-semibold mb-4">マイルストーン（目標日）</h3>
                <p className="text-sm text-gray-600 mb-4">ガントチャートに表示される重要な日程を設定します</p>
                <div className="space-y-2 mb-6">{sortedMilestones.map(m => (
                    <div key={m.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                        {editMil?.id === m.id ? (<>
                            <input type="color" value={editMil.color} onChange={e => setEditMil({ ...editMil, color: e.target.value })} className="w-8 h-8 rounded cursor-pointer" />
                            <div className="flex-1 grid grid-cols-3 gap-2">
                                <input type="text" value={editMil.title} onChange={e => setEditMil({ ...editMil, title: e.target.value })} className="px-2 py-1 border rounded" placeholder="タイトル" />
                                <input type="date" value={editMil.date} onChange={e => setEditMil({ ...editMil, date: e.target.value })} className="px-2 py-1 border rounded" />
                                <input type="text" value={editMil.description} onChange={e => setEditMil({ ...editMil, description: e.target.value })} className="px-2 py-1 border rounded" placeholder="説明" />
                            </div>
                            <button onClick={() => { setMilestones(milestones.map(x => x.id === editMil.id ? editMil : x)); setEditMil(null); }} className="text-green-600 hover:bg-green-50 px-2 py-1 rounded text-sm">保存</button>
                            <button onClick={() => setEditMil(null)} className="text-gray-500 hover:bg-gray-100 px-2 py-1 rounded text-sm">キャンセル</button>
                        </>) : (<>
                            <Flag className="w-5 h-5" style={{ color: m.color }} />
                            <div className="flex-1"><div className="font-medium">{m.title}</div><div className="text-sm text-gray-500">{m.date} - {m.description}</div></div>
                            <button onClick={() => setEditMil({ ...m })} className="text-blue-500 hover:bg-blue-50 px-2 py-1 rounded text-sm">編集</button>
                            <button onClick={() => setMilestones(milestones.filter(x => x.id !== m.id))} className="text-red-500 p-1"><X className="w-4 h-4" /></button>
                        </>)}
                    </div>
                ))}</div>
                <div className="border-t pt-4">
                    <h4 className="text-sm font-medium mb-3">新規マイルストーン追加</h4>
                    <div className="grid grid-cols-2 gap-3 mb-3">
                        <input type="text" value={newMilestone.title} onChange={e => setNewMilestone({ ...newMilestone, title: e.target.value })} placeholder="タイトル" className="px-3 py-2 border rounded-lg" />
                        <input type="date" value={newMilestone.date} onChange={e => setNewMilestone({ ...newMilestone, date: e.target.value })} className="px-3 py-2 border rounded-lg" />
                    </div>
                    <div className="flex gap-3 mb-3">
                        <input type="text" value={newMilestone.description} onChange={e => setNewMilestone({ ...newMilestone, description: e.target.value })} placeholder="詳細説明" className="flex-1 px-3 py-2 border rounded-lg" />
                        <input type="color" value={newMilestone.color} onChange={e => setNewMilestone({ ...newMilestone, color: e.target.value })} className="w-10 h-10 rounded cursor-pointer" />
                    </div>
                    <button onClick={() => { if (newMilestone.title && newMilestone.date) { setMilestones([...milestones, { ...newMilestone, id: `milestone_${Date.now()}` }]); setNewMilestone({ title: '', description: '', date: '', color: '#EF4444' }); }}} className="bg-blue-600 text-white px-4 py-2 rounded-lg">追加</button>
                </div>
            </div>
        );
    };

    // === Main Return ===
    const MobileBottomNav = () => (
        <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t z-30 safe-area-bottom">
            <div className="flex justify-around py-1">
                {[{ id: 'dashboard', icon: Home, label: 'ホーム' }, { id: 'board', icon: List, label: 'ボード' }, { id: 'purchases', icon: ShoppingCart, label: '備品' }, { id: 'settings', icon: Settings, label: '設定' }].map(item => (
                    <button key={item.id} onClick={() => setCurrentPage(item.id)} className={`flex flex-col items-center py-1 px-3 rounded-lg min-w-[60px] ${currentPage === item.id ? 'text-blue-600' : 'text-gray-500'}`}>
                        <item.icon className="w-5 h-5" />
                        <span className="text-[10px] mt-0.5 font-medium">{item.label}</span>
                        {item.id === 'purchases' && budgetStats.isNearLimit && <div className="absolute top-0 right-1 w-2 h-2 bg-orange-500 rounded-full" />}
                    </button>
                ))}
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-gray-50 flex">
            <Sidebar />
            {sidebarOpen && <div className="fixed inset-0 bg-black/30 z-30 md:hidden" onClick={() => setSidebarOpen(false)} />}
            <main className="flex-1 overflow-auto md:ml-0 min-h-screen pb-16 md:pb-0">
                <div className="md:hidden sticky top-0 z-20 bg-white border-b px-3 py-2 flex items-center gap-3">
                    <button onClick={() => setSidebarOpen(true)} className="p-2 hover:bg-gray-100 rounded"><Menu className="w-5 h-5" /></button>
                    <select value={currentProjectId} onChange={e => setCurrentProjectId(e.target.value)} className="flex-1 font-semibold text-gray-900 bg-transparent border-none focus:outline-none text-sm">
                        <option value="all">全プロジェクト</option>
                        {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                </div>
                {currentPage === 'dashboard' && <DashboardPage />}
                {currentPage === 'board' && <BoardPage />}
                {currentPage === 'purchases' && <PurchasesPage />}
                {currentPage === 'settings' && <SettingsPage />}
            </main>
            <MobileBottomNav />
            {showModal && <TaskModal task={editingTask} onClose={() => { setShowModal(false); setEditingTask(null); }} onSave={handleSaveTask} />}
            {showPurchaseModal && <PurchaseModal purchase={editingPurchase} onClose={() => { setShowPurchaseModal(false); setEditingPurchase(null); }} onSave={handleSavePurchase} />}
            {showBudgetModal && <BudgetModal onClose={() => setShowBudgetModal(false)} />}
            {showTaskDetail && <TaskDetailModal task={selectedTask} onClose={() => { setShowTaskDetail(false); setSelectedTask(null); }} />}
            {showMilestonePopup && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowMilestonePopup(null)}>
                    <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4 shadow-2xl" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center gap-3 mb-4"><Flag className="w-6 h-6" style={{ color: showMilestonePopup.color }} /><h2 className="text-xl font-bold">{showMilestonePopup.title}</h2></div>
                        <p className="text-gray-600 mb-4">{showMilestonePopup.description}</p>
                        <div className="text-sm text-gray-500 mb-4">日付: {showMilestonePopup.date}</div>
                        <button onClick={() => setShowMilestonePopup(null)} className="bg-gray-200 px-4 py-2 rounded-lg">閉じる</button>
                    </div>
                </div>
            )}
        </div>
    );
}
