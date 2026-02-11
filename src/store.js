import { useState, useEffect } from 'react';

export const useStore = () => {
    // プロジェクト
    const [projects, setProjects] = useState(() => {
        const saved = localStorage.getItem('projects');
        return saved ? JSON.parse(saved) : [
            { id: 1, name: 'マイプロジェクト', color: '#3B82F6', createdAt: '2026-02-01T10:00:00' }
        ];
    });

    const [currentProjectId, setCurrentProjectId] = useState(() => {
        const saved = localStorage.getItem('currentProjectId');
        return saved ? JSON.parse(saved) : 'all'; // 'all' = 全プロジェクト表示
    });

    // タスク
    const [tasks, setTasks] = useState(() => {
        const saved = localStorage.getItem('tasks');
        return saved ? JSON.parse(saved) : [
            {
                id: 1, projectId: 1, title: 'UIデザイン作成',
                description: 'ワイヤーフレームからモックアップを作成',
                status: 'doing', assignee: '田中太郎',
                startDate: '2026-02-03', dueDate: '2026-02-10',
                label: 'design', createdAt: '2026-02-01T10:00:00',
                updatedAt: '2026-02-01T10:00:00', comments: [], attachments: [],
                subtasks: [
                    { id: 1, title: 'ワイヤーフレーム確認', completed: true },
                    { id: 2, title: 'カラースキーム決定', completed: false }
                ],
                activities: [{ id: 1, type: 'created', user: '田中太郎', timestamp: '2026-02-01T10:00:00' }]
            }
        ];
    });

    // 購入品
    const [purchases, setPurchases] = useState(() => {
        const saved = localStorage.getItem('purchases');
        return saved ? JSON.parse(saved) : [
            {
                id: 1, projectId: 1, name: 'ノートPC', category: 'equipment',
                unitPrice: 150000, quantity: 2, total: 300000,
                url: 'https://example.com/laptop', notes: '開発用',
                status: 'approved', purchaseStatus: 'purchased',
                priority: 'high', assignee: '田中太郎',
                approver: '佐藤花子', approvalComment: '',
                orderDate: '2026-02-01', deliveryDate: '2026-02-05',
                paymentMethod: 'company_card', receiptUrl: '',
                isRecurring: false, recurringInterval: null,
                createdAt: '2026-02-01T10:00:00', updatedAt: '2026-02-01T10:00:00'
            }
        ];
    });

    // 予算
    const [budget, setBudget] = useState(() => {
        const saved = localStorage.getItem('budget');
        return saved ? JSON.parse(saved) : {
            total: 1000000,
            categories: { equipment: 500000, software: 200000, office_supplies: 100000, consumables: 100000, other: 100000 },
            alertThreshold: 80
        };
    });

    // メンバー（カラー対応）
    const [members, setMembers] = useState(() => {
        const saved = localStorage.getItem('members');
        return saved ? JSON.parse(saved) : [
            { id: 1, name: '田中太郎', email: 'tanaka@example.com', role: 'admin', color: '#3B82F6' },
            { id: 2, name: '佐藤花子', email: 'sato@example.com', role: 'member', color: '#10B981' },
            { id: 3, name: '鈴木一郎', email: 'suzuki@example.com', role: 'member', color: '#F59E0B' }
        ];
    });

    // 設定（ラベル、ステータス、カテゴリ、支払い方法すべてカスタマイズ可能）
    const [settings, setSettings] = useState(() => {
        const saved = localStorage.getItem('settings');
        return saved ? JSON.parse(saved) : {
            notifications: {
                taskAssigned: true, dueDateReminder: true, statusChanged: true,
                commentAdded: true, reminderDays: 1, budgetAlert: true, purchaseApproval: true
            },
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
    });

    // LocalStorage同期
    useEffect(() => { localStorage.setItem('projects', JSON.stringify(projects)); }, [projects]);
    useEffect(() => { localStorage.setItem('currentProjectId', JSON.stringify(currentProjectId)); }, [currentProjectId]);
    useEffect(() => { localStorage.setItem('tasks', JSON.stringify(tasks)); }, [tasks]);
    useEffect(() => { localStorage.setItem('purchases', JSON.stringify(purchases)); }, [purchases]);
    useEffect(() => { localStorage.setItem('budget', JSON.stringify(budget)); }, [budget]);
    useEffect(() => { localStorage.setItem('members', JSON.stringify(members)); }, [members]);
    useEffect(() => { localStorage.setItem('settings', JSON.stringify(settings)); }, [settings]);

    return {
        projects, setProjects,
        currentProjectId, setCurrentProjectId,
        tasks, setTasks,
        purchases, setPurchases,
        budget, setBudget,
        members, setMembers,
        settings, setSettings
    };
};

// 購入ステータス（固定）
export const purchaseStatuses = {
    pending: { name: '申請中', color: 'bg-yellow-100 text-yellow-700' },
    approved: { name: '承認済み', color: 'bg-green-100 text-green-700' },
    rejected: { name: '却下', color: 'bg-red-100 text-red-700' },
    ordered: { name: '発注済み', color: 'bg-blue-100 text-blue-700' },
    purchased: { name: '購入完了', color: 'bg-purple-100 text-purple-700' }
};

// 優先度（固定）
export const priorities = {
    urgent: { name: '緊急', color: 'bg-red-100 text-red-700' },
    high: { name: '高', color: 'bg-orange-100 text-orange-700' },
    medium: { name: '中', color: 'bg-yellow-100 text-yellow-700' },
    low: { name: '低', color: 'bg-gray-100 text-gray-700' }
};

// カラーパレット（カラーピッカー用）
export const colorPalette = [
    '#EF4444', '#F97316', '#F59E0B', '#EAB308', '#84CC16',
    '#22C55E', '#10B981', '#14B8A6', '#06B6D4', '#0EA5E9',
    '#3B82F6', '#6366F1', '#8B5CF6', '#A855F7', '#D946EF',
    '#EC4899', '#F43F5E', '#6B7280', '#374151', '#1F2937'
];
