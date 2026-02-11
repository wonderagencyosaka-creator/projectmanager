import { useState, useEffect, useCallback } from 'react';
import { db } from '../lib/firebase';
import {
    collection, doc, onSnapshot, setDoc, updateDoc, deleteDoc,
    query, getDocs, writeBatch
} from 'firebase/firestore';

const defaultProjects = [
    { id: 'project_1', name: 'マイプロジェクト', color: '#3B82F6', createdAt: new Date().toISOString() }
];
const defaultTasks = [];
const defaultPurchases = [];
const defaultBudget = {
    total: 1000000,
    categories: { equipment: 500000, software: 200000, office_supplies: 100000, consumables: 100000, other: 100000 },
    alertThreshold: 80
};
const defaultSettings = {
    notifications: { taskAssigned: true, dueDateReminder: true, statusChanged: true, commentAdded: true, reminderDays: 1, budgetAlert: true, purchaseApproval: true },
    labels: [
        { id: 'design', name: 'デザイン', color: '#8B5CF6' },
        { id: 'development', name: '開発', color: '#3B82F6' },
        { id: 'testing', name: 'テスト', color: '#10B981' },
        { id: 'bug', name: 'バグ', color: '#EF4444' }
    ],
    statuses: [
        { id: 'todo', title: 'TODO', color: '#6B7280', bgColor: 'bg-gray-50 border-gray-200' },
        { id: 'doing', title: 'DOING', color: '#3B82F6', bgColor: 'bg-blue-50 border-blue-200' },
        { id: 'review', title: 'REVIEW', color: '#F59E0B', bgColor: 'bg-yellow-50 border-yellow-200' },
        { id: 'done', title: 'DONE', color: '#10B981', bgColor: 'bg-green-50 border-green-200' }
    ],
    categories: [
        { id: 'equipment', name: '機材' },
        { id: 'software', name: 'ソフトウェア' },
        { id: 'office_supplies', name: 'オフィス用品' },
        { id: 'consumables', name: '消耗品' },
        { id: 'other', name: 'その他' }
    ],
    paymentMethods: [
        { id: 'cash', name: '現金' },
        { id: 'company_card', name: '法人カード' },
        { id: 'invoice', name: '請求書' },
        { id: 'personal_advance', name: '立替' }
    ]
};

export const useFirestoreStore = (workspaceId, currentUserUid = null, currentUserEmail = null) => {
    const [projects, setProjects] = useState([]);
    const [currentProjectId, setCurrentProjectId] = useState('all');
    const [tasks, setTasks] = useState([]);
    const [purchases, setPurchases] = useState([]);
    const [budget, setBudget] = useState(defaultBudget);
    const [members, setMembers] = useState([]);
    const [settings, setSettings] = useState(defaultSettings);
    const [invites, setInvites] = useState([]);
    const [milestones, setMilestones] = useState([]);
    const [currentUserRole, setCurrentUserRole] = useState(null);
    const [loading, setLoading] = useState(true);
    const [initialized, setInitialized] = useState(false);

    const workspacePath = `workspaces/${workspaceId}`;

    const initializeWorkspace = useCallback(async () => {
        if (!workspaceId || initialized) return;
        try {
            const projectsSnap = await getDocs(query(collection(db, workspacePath, 'projects')));
            const membersSnap = await getDocs(query(collection(db, workspacePath, 'members')));
            if (membersSnap.empty && currentUserUid && currentUserEmail) {
                const ownerMember = { id: `member_${currentUserUid}`, name: 'オーナー', email: currentUserEmail, role: 'owner', uid: currentUserUid, color: '#3B82F6', inviteStatus: 'accepted' };
                await setDoc(doc(db, workspacePath, 'members', ownerMember.id), ownerMember);
            }
            if (projectsSnap.empty) {
                const batch = writeBatch(db);
                defaultProjects.forEach(p => { batch.set(doc(db, workspacePath, 'projects', p.id), p); });
                batch.set(doc(db, workspacePath, 'config', 'settings'), defaultSettings);
                batch.set(doc(db, workspacePath, 'config', 'budget'), defaultBudget);
                await batch.commit();
            }
            setInitialized(true);
        } catch (error) { console.error('Workspace initialization error:', error); }
    }, [workspaceId, workspacePath, initialized, currentUserUid, currentUserEmail]);

    useEffect(() => {
        if (currentUserUid && members.length > 0) {
            const cm = members.find(m => m.uid === currentUserUid);
            if (cm) { setCurrentUserRole(cm.role); }
            else {
                const inv = invites.find(i => i.email === currentUserEmail);
                setCurrentUserRole(inv ? 'pending' : null);
            }
        }
    }, [currentUserUid, currentUserEmail, members, invites]);

    useEffect(() => {
        if (!workspaceId) { setLoading(false); return; }
        initializeWorkspace();
        const unsubs = [];
        unsubs.push(onSnapshot(collection(db, workspacePath, 'projects'), (snap) => {
            const data = snap.docs.map(d => ({ ...d.data(), id: d.id }));
            setProjects(data.length > 0 ? data : defaultProjects);
        }));
        unsubs.push(onSnapshot(collection(db, workspacePath, 'tasks'), (snap) => { setTasks(snap.docs.map(d => ({ ...d.data(), id: d.id }))); }));
        unsubs.push(onSnapshot(collection(db, workspacePath, 'purchases'), (snap) => { setPurchases(snap.docs.map(d => ({ ...d.data(), id: d.id }))); }));
        unsubs.push(onSnapshot(collection(db, workspacePath, 'members'), (snap) => {
            const data = snap.docs.map(d => ({ ...d.data(), id: d.id }));
            setMembers(data.length > 0 ? data : []);
        }));
        unsubs.push(onSnapshot(collection(db, workspacePath, 'invites'), (snap) => { setInvites(snap.docs.map(d => ({ ...d.data(), id: d.id }))); }));
        unsubs.push(onSnapshot(collection(db, workspacePath, 'milestones'), (snap) => { setMilestones(snap.docs.map(d => ({ ...d.data(), id: d.id }))); }));
        unsubs.push(onSnapshot(doc(db, workspacePath, 'config', 'settings'), (snap) => { if (snap.exists()) setSettings(snap.data()); }));
        unsubs.push(onSnapshot(doc(db, workspacePath, 'config', 'budget'), (snap) => { if (snap.exists()) setBudget(snap.data()); setLoading(false); }));
        return () => unsubs.forEach(u => u());
    }, [workspaceId, workspacePath, initializeWorkspace]);

    // 差分更新（全削除→全追加ではなく差分だけ処理）
    const diffUpdate = useCallback(async (colName, newItems, curItems) => {
        const colRef = collection(db, workspacePath, colName);
        const batch = writeBatch(db);
        const curMap = new Map(curItems.map(i => [String(i.id), i]));
        const newMap = new Map();
        for (const item of newItems) {
            const id = String(item.id || `${colName}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`);
            const withId = { ...item, id };
            newMap.set(id, withId);
            batch.set(doc(colRef, id), withId);
        }
        for (const [id] of curMap) { if (!newMap.has(id)) batch.delete(doc(colRef, id)); }
        await batch.commit();
    }, [workspacePath]);

    const updateProjects = useCallback(async (v) => { await diffUpdate('projects', v, projects); }, [projects, diffUpdate]);
    const updateTasks = useCallback(async (v) => { await diffUpdate('tasks', v, tasks); }, [tasks, diffUpdate]);
    const updatePurchases = useCallback(async (v) => { await diffUpdate('purchases', v, purchases); }, [purchases, diffUpdate]);
    const updateMembers = useCallback(async (v) => { await diffUpdate('members', v, members); }, [members, diffUpdate]);
    const updateSettings = useCallback(async (v) => { await setDoc(doc(db, workspacePath, 'config', 'settings'), v); }, [workspacePath]);
    const updateBudget = useCallback(async (v, cats = null) => {
        let b = { ...v };
        if (cats) {
            const valid = new Set(cats.map(c => c.id));
            const cleaned = {};
            for (const [k, val] of Object.entries(b.categories || {})) { if (valid.has(k)) cleaned[k] = val; }
            b.categories = cleaned;
            b.total = Object.values(cleaned).reduce((s, x) => s + x, 0);
        }
        await setDoc(doc(db, workspacePath, 'config', 'budget'), b);
    }, [workspacePath]);
    const updateMilestones = useCallback(async (v) => { await diffUpdate('milestones', v, milestones); }, [milestones, diffUpdate]);

    const createInvite = useCallback(async (email, role) => {
        const inviteId = `invite_${Date.now()}`;
        await setDoc(doc(db, workspacePath, 'invites', inviteId), { id: inviteId, email, role, createdAt: new Date().toISOString(), createdBy: currentUserUid });
        const subject = encodeURIComponent('【プロジェクト管理】ワークスペースへの招待');
        const body = encodeURIComponent(`プロジェクト管理アプリへの招待\n\nあなたは「${role === 'admin' ? '管理者' : 'メンバー'}」として招待されました。\n\n${window.location.origin}\n\n※ 心当たりがない場合は無視してください。`);
        window.open(`mailto:${email}?subject=${subject}&body=${body}`, '_blank');
        return inviteId;
    }, [workspacePath, currentUserUid]);

    const acceptInvite = useCallback(async (inviteId, name) => {
        const invite = invites.find(i => i.id === inviteId);
        if (!invite || invite.email !== currentUserEmail) return false;
        const memberId = `member_${currentUserUid}`;
        await setDoc(doc(db, workspacePath, 'members', memberId), { id: memberId, name, email: currentUserEmail, role: invite.role, uid: currentUserUid, color: colorPalette[members.length % colorPalette.length], inviteStatus: 'accepted' });
        await deleteDoc(doc(db, workspacePath, 'invites', inviteId));
        return true;
    }, [workspacePath, currentUserUid, currentUserEmail, invites, members.length]);

    const deleteInvite = useCallback(async (inviteId) => { await deleteDoc(doc(db, workspacePath, 'invites', inviteId)); }, [workspacePath]);

    const isOwner = currentUserRole === 'owner';
    const isAdmin = currentUserRole === 'admin' || currentUserRole === 'owner';
    const isMember = currentUserRole === 'member';

    return {
        projects, setProjects: updateProjects, currentProjectId, setCurrentProjectId,
        tasks, setTasks: updateTasks, purchases, setPurchases: updatePurchases,
        budget, setBudget: updateBudget, members, setMembers: updateMembers,
        settings, setSettings: updateSettings, invites, createInvite, acceptInvite, deleteInvite,
        milestones, setMilestones: updateMilestones, currentUserRole,
        isOwner, isAdmin, isMember,
        canEditSettings: isAdmin, canInviteMembers: isOwner, canAssignTasks: isOwner, loading
    };
};

export const purchaseStatuses = {
    pending: { name: '申請中', color: 'bg-yellow-100 text-yellow-700' },
    approved: { name: '承認済み', color: 'bg-green-100 text-green-700' },
    rejected: { name: '却下', color: 'bg-red-100 text-red-700' },
    ordered: { name: '発注済み', color: 'bg-blue-100 text-blue-700' },
    purchased: { name: '購入完了', color: 'bg-purple-100 text-purple-700' }
};
export const priorities = {
    urgent: { name: '緊急', color: 'bg-red-100 text-red-700' },
    high: { name: '高', color: 'bg-orange-100 text-orange-700' },
    medium: { name: '中', color: 'bg-yellow-100 text-yellow-700' },
    low: { name: '低', color: 'bg-gray-100 text-gray-700' }
};
export const colorPalette = [
    '#EF4444', '#F97316', '#F59E0B', '#EAB308', '#84CC16',
    '#22C55E', '#10B981', '#14B8A6', '#06B6D4', '#0EA5E9',
    '#3B82F6', '#6366F1', '#8B5CF6', '#A855F7', '#D946EF',
    '#EC4899', '#F43F5E', '#6B7280', '#374151', '#1F2937'
];
