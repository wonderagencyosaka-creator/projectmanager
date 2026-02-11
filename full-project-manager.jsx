import React, { useState, useEffect } from 'react';
import { 
  Calendar, Users, Tag, Plus, X, Edit2, GripVertical, List, BarChart3, 
  Settings, Bell, Mail, MessageSquare, Paperclip, Clock, CheckSquare,
  Search, Filter, TrendingUp, Home, ChevronDown, Send, Trash2, User
} from 'lucide-react';

// Store with localStorage persistence
const useStore = () => {
  const [tasks, setTasks] = useState(() => {
    const saved = localStorage.getItem('tasks');
    return saved ? JSON.parse(saved) : [
      {
        id: 1,
        projectId: 1,
        title: 'UIデザイン作成',
        description: 'ワイヤーフレームからモックアップを作成',
        status: 'doing',
        assignee: '田中太郎',
        startDate: '2026-02-03',
        dueDate: '2026-02-10',
        label: 'design',
        createdAt: '2026-02-01T10:00:00',
        updatedAt: '2026-02-01T10:00:00',
        comments: [],
        attachments: [],
        subtasks: [
          { id: 1, title: 'ワイヤーフレーム確認', completed: true },
          { id: 2, title: 'カラースキーム決定', completed: false }
        ],
        activities: [
          { id: 1, type: 'created', user: '田中太郎', timestamp: '2026-02-01T10:00:00' }
        ]
      }
    ];
  });

  const [members, setMembers] = useState(() => {
    const saved = localStorage.getItem('members');
    return saved ? JSON.parse(saved) : [
      { id: 1, name: '田中太郎', email: 'tanaka@example.com', role: 'admin' },
      { id: 2, name: '佐藤花子', email: 'sato@example.com', role: 'member' },
      { id: 3, name: '鈴木一郎', email: 'suzuki@example.com', role: 'member' }
    ];
  });

  const [settings, setSettings] = useState(() => {
    const saved = localStorage.getItem('settings');
    return saved ? JSON.parse(saved) : {
      projectName: 'マイプロジェクト',
      notifications: {
        taskAssigned: true,
        dueDateReminder: true,
        statusChanged: true,
        commentAdded: true,
        reminderDays: 1
      },
      labels: {
        design: { name: 'デザイン', color: 'bg-purple-100 text-purple-700' },
        development: { name: '開発', color: 'bg-blue-100 text-blue-700' },
        testing: { name: 'テスト', color: 'bg-green-100 text-green-700' },
        bug: { name: 'バグ', color: 'bg-red-100 text-red-700' }
      },
      statuses: [
        { id: 'todo', title: 'TODO', color: 'bg-gray-50 border-gray-200' },
        { id: 'doing', title: 'DOING', color: 'bg-blue-50 border-blue-200' },
        { id: 'review', title: 'REVIEW', color: 'bg-yellow-50 border-yellow-200' },
        { id: 'done', title: 'DONE', color: 'bg-green-50 border-green-200' }
      ]
    };
  });

  useEffect(() => {
    localStorage.setItem('tasks', JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem('members', JSON.stringify(members));
  }, [members]);

  useEffect(() => {
    localStorage.setItem('settings', JSON.stringify(settings));
  }, [settings]);

  return { tasks, setTasks, members, setMembers, settings, setSettings };
};

const FullProjectManager = () => {
  const { tasks, setTasks, members, setMembers, settings, setSettings } = useStore();
  const [currentView, setCurrentView] = useState('kanban');
  const [currentPage, setCurrentPage] = useState('board'); // 'board', 'dashboard', 'settings'
  const [editingTask, setEditingTask] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [draggedTask, setDraggedTask] = useState(null);
  const [filters, setFilters] = useState({ assignee: 'all', label: 'all', search: '' });
  const [ganttScale, setGanttScale] = useState('week');
  const [selectedTask, setSelectedTask] = useState(null);
  const [showTaskDetail, setShowTaskDetail] = useState(false);

  const statusColors = {
    todo: 'bg-gray-400',
    doing: 'bg-blue-500',
    review: 'bg-yellow-500',
    done: 'bg-green-500'
  };

  // Filter tasks
  const filteredTasks = tasks.filter(task => {
    if (filters.assignee !== 'all' && task.assignee !== filters.assignee) return false;
    if (filters.label !== 'all' && task.label !== filters.label) return false;
    if (filters.search && !task.title.toLowerCase().includes(filters.search.toLowerCase()) && 
        !task.description.toLowerCase().includes(filters.search.toLowerCase())) return false;
    return true;
  });

  // Get my tasks
  const getMyTasks = () => {
    const currentUser = members[0]?.name; // Simplified: first member is current user
    return tasks.filter(t => t.assignee === currentUser);
  };

  // Get overdue tasks
  const getOverdueTasks = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return tasks.filter(t => {
      if (!t.dueDate || t.status === 'done') return false;
      const due = new Date(t.dueDate);
      due.setHours(0, 0, 0, 0);
      return due < today;
    });
  };

  // Add activity log
  const addActivity = (taskId, type, user, details = '') => {
    setTasks(tasks.map(t => {
      if (t.id === taskId) {
        const activity = {
          id: Date.now(),
          type,
          user,
          timestamp: new Date().toISOString(),
          details
        };
        return { ...t, activities: [...(t.activities || []), activity] };
      }
      return t;
    }));
  };

  // Drag and drop handlers
  const handleDragStart = (e, task) => {
    setDraggedTask(task);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e, status) => {
    e.preventDefault();
    if (draggedTask && draggedTask.status !== status) {
      setTasks(tasks.map(t => 
        t.id === draggedTask.id ? { ...t, status, updatedAt: new Date().toISOString() } : t
      ));
      addActivity(draggedTask.id, 'statusChanged', members[0]?.name, `${draggedTask.status} → ${status}`);
      setDraggedTask(null);
    }
  };

  // Task CRUD
  const handleSaveTask = (taskData) => {
    const currentUser = members[0]?.name;
    if (taskData.id) {
      setTasks(tasks.map(t => {
        if (t.id === taskData.id) {
          const updated = { ...taskData, updatedAt: new Date().toISOString() };
          addActivity(taskData.id, 'updated', currentUser);
          return updated;
        }
        return t;
      }));
    } else {
      const newTask = { 
        ...taskData, 
        id: Date.now(), 
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        comments: [],
        attachments: [],
        subtasks: [],
        activities: [
          { id: Date.now(), type: 'created', user: currentUser, timestamp: new Date().toISOString() }
        ]
      };
      setTasks([...tasks, newTask]);
    }
    setShowModal(false);
    setEditingTask(null);
  };

  const handleDeleteTask = (id) => {
    setTasks(tasks.filter(t => t.id !== id));
  };

  // Comments
  const addComment = (taskId, text) => {
    const currentUser = members[0]?.name;
    setTasks(tasks.map(t => {
      if (t.id === taskId) {
        const comment = {
          id: Date.now(),
          user: currentUser,
          text,
          timestamp: new Date().toISOString()
        };
        addActivity(taskId, 'commented', currentUser);
        return { ...t, comments: [...(t.comments || []), comment] };
      }
      return t;
    }));
  };

  // Subtasks
  const toggleSubtask = (taskId, subtaskId) => {
    setTasks(tasks.map(t => {
      if (t.id === taskId) {
        const updatedSubtasks = t.subtasks.map(st => 
          st.id === subtaskId ? { ...st, completed: !st.completed } : st
        );
        return { ...t, subtasks: updatedSubtasks };
      }
      return t;
    }));
  };

  const addSubtask = (taskId, title) => {
    setTasks(tasks.map(t => {
      if (t.id === taskId) {
        const subtask = { id: Date.now(), title, completed: false };
        return { ...t, subtasks: [...(t.subtasks || []), subtask] };
      }
      return t;
    }));
  };

  // Gantt helpers
  const getGanttDates = () => {
    const today = new Date();
    const dates = [];
    const range = ganttScale === 'week' ? 14 : 60;
    for (let i = -7; i < range; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      dates.push(date);
    }
    return dates;
  };

  const getTaskPosition = (task, dates) => {
    if (!task.startDate || !task.dueDate) return null;
    const start = new Date(task.startDate);
    const end = new Date(task.dueDate);
    const firstDate = dates[0];
    const startOffset = Math.floor((start - firstDate) / (1000 * 60 * 60 * 24));
    const duration = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
    return { startOffset, duration };
  };

  // Calculate progress
  const getProgress = (task) => {
    if (!task.subtasks || task.subtasks.length === 0) return 0;
    const completed = task.subtasks.filter(st => st.completed).length;
    return Math.round((completed / task.subtasks.length) * 100);
  };

  // Components
  const Sidebar = () => (
    <div className="w-64 bg-white border-r border-gray-200 flex flex-col">
      <div className="p-6">
        <h1 className="text-xl font-bold text-gray-900">{settings.projectName}</h1>
        <p className="text-xs text-gray-500 mt-1">プロジェクト管理</p>
      </div>

      <nav className="flex-1 px-3">
        <button
          onClick={() => setCurrentPage('dashboard')}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg mb-1 transition-colors ${
            currentPage === 'dashboard' ? 'bg-blue-50 text-blue-600' : 'text-gray-700 hover:bg-gray-50'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="font-medium">ダッシュボード</span>
        </button>

        <button
          onClick={() => setCurrentPage('board')}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg mb-1 transition-colors ${
            currentPage === 'board' ? 'bg-blue-50 text-blue-600' : 'text-gray-700 hover:bg-gray-50'
          }`}
        >
          <List className="w-5 h-5" />
          <span className="font-medium">ボード</span>
        </button>

        <button
          onClick={() => setCurrentPage('settings')}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
            currentPage === 'settings' ? 'bg-blue-50 text-blue-600' : 'text-gray-700 hover:bg-gray-50'
          }`}
        >
          <Settings className="w-5 h-5" />
          <span className="font-medium">設定</span>
        </button>
      </nav>

      <div className="p-4 border-t border-gray-200">
        <div className="text-xs text-gray-500">
          <div className="flex items-center justify-between mb-1">
            <span>全タスク</span>
            <span className="font-semibold">{tasks.length}</span>
          </div>
          <div className="flex items-center justify-between mb-1">
            <span>完了</span>
            <span className="font-semibold">{tasks.filter(t => t.status === 'done').length}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>期限切れ</span>
            <span className="font-semibold text-red-600">{getOverdueTasks().length}</span>
          </div>
        </div>
      </div>
    </div>
  );

  const TaskCard = ({ task }) => {
    const progress = getProgress(task);
    const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'done';

    return (
      <div
        draggable
        onDragStart={(e) => handleDragStart(e, task)}
        onClick={() => {
          setSelectedTask(task);
          setShowTaskDetail(true);
        }}
        className="bg-white rounded-lg p-3 mb-2 shadow-sm border border-gray-200 hover:shadow-md transition-shadow cursor-pointer group"
      >
        <div className="flex items-start justify-between mb-2">
          <h3 className="text-sm font-medium text-gray-900 flex-1">{task.title}</h3>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setEditingTask(task);
              setShowModal(true);
            }}
            className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-100 rounded"
          >
            <Edit2 className="w-3 h-3 text-gray-500" />
          </button>
        </div>

        {task.subtasks && task.subtasks.length > 0 && (
          <div className="mb-2">
            <div className="flex items-center gap-2 text-xs text-gray-600 mb-1">
              <CheckSquare className="w-3 h-3" />
              <span>{task.subtasks.filter(st => st.completed).length}/{task.subtasks.length}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-1.5">
              <div className="bg-blue-500 h-1.5 rounded-full" style={{ width: `${progress}%` }}></div>
            </div>
          </div>
        )}
        
        <div className="flex flex-wrap gap-1.5 text-xs">
          {task.label && (
            <span className={`px-2 py-0.5 rounded ${settings.labels[task.label].color}`}>
              {settings.labels[task.label].name}
            </span>
          )}
          
          {task.assignee && (
            <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-700 flex items-center gap-1">
              <Users className="w-3 h-3" />
              {task.assignee}
            </span>
          )}
          
          {task.dueDate && (
            <span className={`px-2 py-0.5 rounded flex items-center gap-1 ${
              isOverdue ? 'bg-red-50 text-red-700' : 'bg-orange-50 text-orange-700'
            }`}>
              <Calendar className="w-3 h-3" />
              {new Date(task.dueDate).toLocaleDateString('ja-JP', { month: 'short', day: 'numeric' })}
            </span>
          )}

          {task.comments && task.comments.length > 0 && (
            <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 flex items-center gap-1">
              <MessageSquare className="w-3 h-3" />
              {task.comments.length}
            </span>
          )}

          {task.attachments && task.attachments.length > 0 && (
            <span className="px-2 py-0.5 rounded bg-green-50 text-green-700 flex items-center gap-1">
              <Paperclip className="w-3 h-3" />
              {task.attachments.length}
            </span>
          )}
        </div>
      </div>
    );
  };

  const TaskDetailModal = ({ task, onClose }) => {
    const [newComment, setNewComment] = useState('');
    const [newSubtask, setNewSubtask] = useState('');

    if (!task) return null;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
          <div className="sticky top-0 bg-white border-b border-gray-200 p-6 flex items-center justify-between">
            <h2 className="text-2xl font-semibold text-gray-900">{task.title}</h2>
            <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 grid grid-cols-3 gap-6">
            {/* Main content */}
            <div className="col-span-2 space-y-6">
              {/* Description */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-2">説明</h3>
                <p className="text-gray-600">{task.description || '説明なし'}</p>
              </div>

              {/* Subtasks */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                  <CheckSquare className="w-4 h-4" />
                  サブタスク ({task.subtasks?.filter(st => st.completed).length || 0}/{task.subtasks?.length || 0})
                </h3>
                <div className="space-y-2">
                  {task.subtasks?.map(subtask => (
                    <label key={subtask.id} className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer">
                      <input
                        type="checkbox"
                        checked={subtask.completed}
                        onChange={() => toggleSubtask(task.id, subtask.id)}
                        className="w-4 h-4 text-blue-600 rounded"
                      />
                      <span className={subtask.completed ? 'line-through text-gray-400' : 'text-gray-700'}>
                        {subtask.title}
                      </span>
                    </label>
                  ))}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newSubtask}
                      onChange={(e) => setNewSubtask(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter' && newSubtask.trim()) {
                          addSubtask(task.id, newSubtask);
                          setNewSubtask('');
                        }
                      }}
                      placeholder="サブタスクを追加..."
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      onClick={() => {
                        if (newSubtask.trim()) {
                          addSubtask(task.id, newSubtask);
                          setNewSubtask('');
                        }
                      }}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
                    >
                      追加
                    </button>
                  </div>
                </div>
              </div>

              {/* Comments */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4" />
                  コメント ({task.comments?.length || 0})
                </h3>
                <div className="space-y-3 mb-4">
                  {task.comments?.map(comment => (
                    <div key={comment.id} className="bg-gray-50 rounded-lg p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-medium text-gray-900">{comment.user}</span>
                        <span className="text-xs text-gray-500">
                          {new Date(comment.timestamp).toLocaleString('ja-JP')}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700">{comment.text}</p>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && newComment.trim()) {
                        addComment(task.id, newComment);
                        setNewComment('');
                      }
                    }}
                    placeholder="コメントを入力..."
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    onClick={() => {
                      if (newComment.trim()) {
                        addComment(task.id, newComment);
                        setNewComment('');
                      }
                    }}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Activity Log */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  アクティビティ
                </h3>
                <div className="space-y-2">
                  {task.activities?.slice().reverse().map(activity => (
                    <div key={activity.id} className="text-xs text-gray-600 flex items-start gap-2">
                      <span className="text-gray-400">
                        {new Date(activity.timestamp).toLocaleString('ja-JP')}
                      </span>
                      <span>
                        <strong>{activity.user}</strong> が
                        {activity.type === 'created' && '作成しました'}
                        {activity.type === 'updated' && '更新しました'}
                        {activity.type === 'statusChanged' && `ステータスを変更しました (${activity.details})`}
                        {activity.type === 'commented' && 'コメントしました'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Sidebar info */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">ステータス</label>
                <span className={`inline-block px-3 py-1 rounded-lg text-sm font-medium ${
                  statusColors[task.status]
                } text-white`}>
                  {settings.statuses.find(s => s.id === task.status)?.title}
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">担当者</label>
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-900">{task.assignee || '未割当'}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">期限</label>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-900">
                    {task.dueDate ? new Date(task.dueDate).toLocaleDateString('ja-JP') : '未設定'}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">開始日</label>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-900">
                    {task.startDate ? new Date(task.startDate).toLocaleDateString('ja-JP') : '未設定'}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">ラベル</label>
                {task.label && (
                  <span className={`inline-block px-2 py-1 rounded text-xs ${settings.labels[task.label].color}`}>
                    {settings.labels[task.label].name}
                  </span>
                )}
              </div>

              <div className="pt-4 border-t border-gray-200">
                <button
                  onClick={() => {
                    setEditingTask(task);
                    setShowModal(true);
                    onClose();
                  }}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 mb-2"
                >
                  編集
                </button>
                <button
                  onClick={() => {
                    if (confirm('このタスクを削除しますか？')) {
                      handleDeleteTask(task.id);
                      onClose();
                    }
                  }}
                  className="w-full px-4 py-2 border border-red-300 text-red-600 rounded-lg hover:bg-red-50"
                >
                  削除
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const TaskModal = ({ task, onClose, onSave }) => {
    const [formData, setFormData] = useState(task || {
      title: '',
      description: '',
      status: 'todo',
      assignee: '',
      startDate: '',
      dueDate: '',
      label: 'development',
      projectId: 1
    });

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-gray-900">
              {task ? 'タスクを編集' : '新規タスク'}
            </h2>
            <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">タイトル *</label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="タスク名を入力"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">説明</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                rows="3"
                placeholder="詳細を入力"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">担当者</label>
                <select
                  value={formData.assignee}
                  onChange={(e) => setFormData({ ...formData, assignee: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">未割当</option>
                  {members.map(m => <option key={m.id} value={m.name}>{m.name}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ラベル</label>
                <select
                  value={formData.label}
                  onChange={(e) => setFormData({ ...formData, label: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {Object.entries(settings.labels).map(([key, val]) => (
                    <option key={key} value={key}>{val.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">開始日</label>
                <input
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">期限</label>
                <input
                  type="date"
                  value={formData.dueDate}
                  onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">ステータス</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {settings.statuses.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
              </select>
            </div>
          </div>

          <div className="flex gap-3 mt-6">
            <button
              onClick={() => onSave(formData)}
              disabled={!formData.title}
              className="flex-1 bg-blue-600 text-white px-4 py-2.5 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            >
              保存
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              キャンセル
            </button>
          </div>
        </div>
      </div>
    );
  };

  const SettingsPage = () => {
    const [activeTab, setActiveTab] = useState('members'); // 'members', 'notifications', 'project', 'labels'
    const [newMember, setNewMember] = useState({ name: '', email: '', role: 'member' });

    const addMember = () => {
      if (newMember.name && newMember.email) {
        setMembers([...members, { ...newMember, id: Date.now() }]);
        setNewMember({ name: '', email: '', role: 'member' });
      }
    };

    const removeMember = (id) => {
      setMembers(members.filter(m => m.id !== id));
    };

    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">設定</h1>

        <div className="bg-white rounded-xl border border-gray-200">
          {/* Tabs */}
          <div className="flex border-b border-gray-200">
            {[
              { id: 'members', label: 'メンバー', icon: Users },
              { id: 'notifications', label: '通知', icon: Bell },
              { id: 'project', label: 'プロジェクト', icon: Settings },
              { id: 'labels', label: 'ラベル', icon: Tag }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-4 border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-6">
            {/* Members Tab */}
            {activeTab === 'members' && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">メンバー管理</h3>
                
                <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                  <h4 className="text-sm font-medium text-gray-700 mb-3">新しいメンバーを追加</h4>
                  <div className="grid grid-cols-3 gap-3">
                    <input
                      type="text"
                      placeholder="名前"
                      value={newMember.name}
                      onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                      className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <input
                      type="email"
                      placeholder="メールアドレス"
                      value={newMember.email}
                      onChange={(e) => setNewMember({ ...newMember, email: e.target.value })}
                      className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <select
                      value={newMember.role}
                      onChange={(e) => setNewMember({ ...newMember, role: e.target.value })}
                      className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="admin">管理者</option>
                      <option value="member">メンバー</option>
                      <option value="viewer">閲覧者</option>
                    </select>
                  </div>
                  <button
                    onClick={addMember}
                    disabled={!newMember.name || !newMember.email}
                    className="mt-3 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                  >
                    追加
                  </button>
                </div>

                <div className="space-y-2">
                  {members.map(member => (
                    <div key={member.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                          <User className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                          <div className="font-medium text-gray-900">{member.name}</div>
                          <div className="text-sm text-gray-500">{member.email}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm px-3 py-1 bg-white border border-gray-300 rounded-lg">
                          {member.role === 'admin' ? '管理者' : member.role === 'member' ? 'メンバー' : '閲覧者'}
                        </span>
                        <button
                          onClick={() => removeMember(member.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Notifications Tab */}
            {activeTab === 'notifications' && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">通知設定</h3>
                
                <div className="space-y-4">
                  <label className="flex items-center justify-between p-4 bg-gray-50 rounded-lg cursor-pointer">
                    <div>
                      <div className="font-medium text-gray-900">タスク割り当て通知</div>
                      <div className="text-sm text-gray-500">自分にタスクが割り当てられたときに通知</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.notifications.taskAssigned}
                      onChange={(e) => setSettings({
                        ...settings,
                        notifications: { ...settings.notifications, taskAssigned: e.target.checked }
                      })}
                      className="w-5 h-5 text-blue-600 rounded"
                    />
                  </label>

                  <label className="flex items-center justify-between p-4 bg-gray-50 rounded-lg cursor-pointer">
                    <div>
                      <div className="font-medium text-gray-900">期限リマインダー</div>
                      <div className="text-sm text-gray-500">期限前に自動でリマインド</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.notifications.dueDateReminder}
                      onChange={(e) => setSettings({
                        ...settings,
                        notifications: { ...settings.notifications, dueDateReminder: e.target.checked }
                      })}
                      className="w-5 h-5 text-blue-600 rounded"
                    />
                  </label>

                  {settings.notifications.dueDateReminder && (
                    <div className="ml-4 p-4 bg-blue-50 rounded-lg">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        リマインダーのタイミング
                      </label>
                      <select
                        value={settings.notifications.reminderDays}
                        onChange={(e) => setSettings({
                          ...settings,
                          notifications: { ...settings.notifications, reminderDays: parseInt(e.target.value) }
                        })}
                        className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="1">1日前</option>
                        <option value="3">3日前</option>
                        <option value="7">1週間前</option>
                      </select>
                    </div>
                  )}

                  <label className="flex items-center justify-between p-4 bg-gray-50 rounded-lg cursor-pointer">
                    <div>
                      <div className="font-medium text-gray-900">ステータス変更通知</div>
                      <div className="text-sm text-gray-500">タスクのステータスが変更されたときに通知</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.notifications.statusChanged}
                      onChange={(e) => setSettings({
                        ...settings,
                        notifications: { ...settings.notifications, statusChanged: e.target.checked }
                      })}
                      className="w-5 h-5 text-blue-600 rounded"
                    />
                  </label>

                  <label className="flex items-center justify-between p-4 bg-gray-50 rounded-lg cursor-pointer">
                    <div>
                      <div className="font-medium text-gray-900">コメント通知</div>
                      <div className="text-sm text-gray-500">自分のタスクにコメントが追加されたときに通知</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.notifications.commentAdded}
                      onChange={(e) => setSettings({
                        ...settings,
                        notifications: { ...settings.notifications, commentAdded: e.target.checked }
                      })}
                      className="w-5 h-5 text-blue-600 rounded"
                    />
                  </label>
                </div>

                <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="flex items-start gap-3">
                    <Mail className="w-5 h-5 text-blue-600 mt-0.5" />
                    <div>
                      <div className="font-medium text-blue-900 mb-1">通知の送信先</div>
                      <div className="text-sm text-blue-700">
                        通知は各メンバーの登録メールアドレス宛に送信されます。
                        メールアドレスの変更は「メンバー管理」タブから行えます。
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Project Tab */}
            {activeTab === 'project' && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">プロジェクト設定</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      プロジェクト名
                    </label>
                    <input
                      type="text"
                      value={settings.projectName}
                      onChange={(e) => setSettings({ ...settings, projectName: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="pt-4 border-t border-gray-200">
                    <h4 className="text-sm font-medium text-gray-700 mb-3">ステータス列</h4>
                    <div className="space-y-2">
                      {settings.statuses.map(status => (
                        <div key={status.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                          <div className={`w-3 h-3 rounded ${status.color.split(' ')[0]}`}></div>
                          <span className="flex-1 font-medium text-gray-900">{status.title}</span>
                          <span className="text-sm text-gray-500">{status.id}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Labels Tab */}
            {activeTab === 'labels' && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">ラベル設定</h3>
                
                <div className="space-y-3">
                  {Object.entries(settings.labels).map(([key, label]) => (
                    <div key={key} className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                      <span className={`px-3 py-1 rounded ${label.color}`}>
                        {label.name}
                      </span>
                      <span className="text-sm text-gray-500 ml-auto">{key}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="text-sm text-blue-700">
                    ℹ️ ラベルのカスタマイズ機能は今後のバージョンで追加予定です
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const DashboardPage = () => {
    const myTasks = getMyTasks();
    const overdueTasks = getOverdueTasks();
    const todayTasks = tasks.filter(t => {
      if (!t.dueDate) return false;
      const due = new Date(t.dueDate);
      const today = new Date();
      return due.toDateString() === today.toDateString();
    });

    const completionRate = tasks.length > 0 
      ? Math.round((tasks.filter(t => t.status === 'done').length / tasks.length) * 100)
      : 0;

    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">ダッシュボード</h1>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-6 rounded-xl border border-gray-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-600">全タスク</span>
              <List className="w-5 h-5 text-gray-400" />
            </div>
            <div className="text-3xl font-bold text-gray-900">{tasks.length}</div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-gray-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-600">自分のタスク</span>
              <User className="w-5 h-5 text-blue-400" />
            </div>
            <div className="text-3xl font-bold text-blue-600">{myTasks.length}</div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-gray-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-600">期限切れ</span>
              <Clock className="w-5 h-5 text-red-400" />
            </div>
            <div className="text-3xl font-bold text-red-600">{overdueTasks.length}</div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-gray-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-600">完了率</span>
              <TrendingUp className="w-5 h-5 text-green-400" />
            </div>
            <div className="text-3xl font-bold text-green-600">{completionRate}%</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6">
          {/* My Tasks */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">自分のタスク</h2>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {myTasks.length === 0 ? (
                <p className="text-gray-500 text-sm text-center py-8">タスクはありません</p>
              ) : (
                myTasks.map(task => (
                  <div
                    key={task.id}
                    onClick={() => {
                      setSelectedTask(task);
                      setShowTaskDetail(true);
                    }}
                    className="p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="text-sm font-medium text-gray-900">{task.title}</h3>
                        <div className="flex gap-2 mt-1">
                          <span className={`text-xs px-2 py-0.5 rounded ${statusColors[task.status]} text-white`}>
                            {settings.statuses.find(s => s.id === task.status)?.title}
                          </span>
                          {task.dueDate && (
                            <span className="text-xs text-gray-500">
                              {new Date(task.dueDate).toLocaleDateString('ja-JP')}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Today's Tasks */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">今日が期限</h2>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {todayTasks.length === 0 ? (
                <p className="text-gray-500 text-sm text-center py-8">タスクはありません</p>
              ) : (
                todayTasks.map(task => (
                  <div
                    key={task.id}
                    onClick={() => {
                      setSelectedTask(task);
                      setShowTaskDetail(true);
                    }}
                    className="p-3 border border-orange-200 bg-orange-50 rounded-lg hover:bg-orange-100 cursor-pointer"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="text-sm font-medium text-gray-900">{task.title}</h3>
                        <div className="flex gap-2 mt-1">
                          <span className="text-xs text-gray-600">{task.assignee}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Overdue Tasks */}
        {overdueTasks.length > 0 && (
          <div className="mt-6 bg-white rounded-xl border border-red-200 p-6">
            <h2 className="text-lg font-semibold text-red-600 mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5" />
              期限切れタスク
            </h2>
            <div className="space-y-2">
              {overdueTasks.map(task => (
                <div
                  key={task.id}
                  onClick={() => {
                    setSelectedTask(task);
                    setShowTaskDetail(true);
                  }}
                  className="p-3 border border-red-200 bg-red-50 rounded-lg hover:bg-red-100 cursor-pointer"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="text-sm font-medium text-gray-900">{task.title}</h3>
                      <div className="flex gap-2 mt-1">
                        <span className="text-xs text-gray-600">{task.assignee}</span>
                        <span className="text-xs text-red-600">
                          期限: {new Date(task.dueDate).toLocaleDateString('ja-JP')}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const KanbanView = () => (
    <div className="grid grid-cols-4 gap-4">
      {settings.statuses.map(status => (
        <div
          key={status.id}
          onDragOver={handleDragOver}
          onDrop={(e) => handleDrop(e, status.id)}
          className={`${status.color} rounded-xl p-4 min-h-[600px] border`}
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-800">
              {status.title}
              <span className="ml-2 text-sm font-normal text-gray-500">
                {filteredTasks.filter(t => t.status === status.id).length}
              </span>
            </h2>
            <button
              onClick={() => {
                setEditingTask({ status: status.id });
                setShowModal(true);
              }}
              className="p-1 hover:bg-white hover:bg-opacity-50 rounded transition-colors"
            >
              <Plus className="w-4 h-4 text-gray-600" />
            </button>
          </div>

          {filteredTasks
            .filter(task => task.status === status.id)
            .map(task => <TaskCard key={task.id} task={task} />)}
        </div>
      ))}
    </div>
  );

  const GanttView = () => {
    const dates = getGanttDates();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return (
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[1200px]">
            <div className="flex border-b border-gray-200 bg-gray-50">
              <div className="w-64 p-4 font-semibold text-gray-700 border-r border-gray-200">
                タスク
              </div>
              <div className="flex-1 flex">
                {dates.map((date, i) => {
                  const isToday = date.toDateString() === today.toDateString();
                  const isWeekend = date.getDay() === 0 || date.getDay() === 6;
                  
                  return (
                    <div
                      key={i}
                      className={`flex-1 min-w-[40px] p-2 text-center text-xs border-r border-gray-200
                        ${isToday ? 'bg-blue-100 font-semibold text-blue-700' : ''}
                        ${isWeekend ? 'bg-gray-100' : ''}`}
                    >
                      <div>{date.getDate()}</div>
                      <div className="text-gray-500">{['日', '月', '火', '水', '木', '金', '土'][date.getDay()]}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {filteredTasks.map((task) => {
              const position = getTaskPosition(task, dates);
              
              return (
                <div key={task.id} className="flex border-b border-gray-200 hover:bg-gray-50">
                  <div className="w-64 p-3 border-r border-gray-200">
                    <div className="text-sm font-medium text-gray-900 mb-1">{task.title}</div>
                    <div className="flex gap-1.5 text-xs flex-wrap">
                      {task.label && (
                        <span className={`px-1.5 py-0.5 rounded ${settings.labels[task.label].color}`}>
                          {settings.labels[task.label].name}
                        </span>
                      )}
                      {task.assignee && (
                        <span className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-700">
                          {task.assignee}
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex-1 relative h-16 flex items-center">
                    {dates.map((date, i) => {
                      const isToday = date.toDateString() === today.toDateString();
                      const isWeekend = date.getDay() === 0 || date.getDay() === 6;
                      
                      return (
                        <div
                          key={i}
                          className={`flex-1 min-w-[40px] h-full border-r border-gray-200
                            ${isWeekend ? 'bg-gray-50' : ''}
                            ${isToday ? 'bg-blue-50' : ''}`}
                        />
                      );
                    })}
                    
                    {position && position.startOffset >= 0 && (
                      <div
                        className={`absolute h-8 ${statusColors[task.status]} rounded flex items-center px-2 text-white text-xs font-medium shadow-sm cursor-pointer hover:shadow-md transition-shadow`}
                        style={{
                          left: `${(position.startOffset / dates.length) * 100}%`,
                          width: `${(position.duration / dates.length) * 100}%`
                        }}
                        onClick={() => {
                          setSelectedTask(task);
                          setShowTaskDetail(true);
                        }}
                      >
                        <span className="truncate">{task.title}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const BoardPage = () => (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold text-gray-900">ボード</h1>
          <div className="flex items-center gap-4">
            {/* View switcher */}
            <div className="flex bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setCurrentView('kanban')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-2
                  ${currentView === 'kanban' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
              >
                <List className="w-4 h-4" />
                カンバン
              </button>
              <button
                onClick={() => setCurrentView('gantt')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-2
                  ${currentView === 'gantt' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
              >
                <BarChart3 className="w-4 h-4" />
                ガント
              </button>
            </div>

            <button
              onClick={() => {
                setEditingTask(null);
                setShowModal(true);
              }}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 font-medium"
            >
              <Plus className="w-4 h-4" />
              新規タスク
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder="タスクを検索..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <select
            value={filters.assignee}
            onChange={(e) => setFilters({ ...filters, assignee: e.target.value })}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">全員</option>
            {members.map(m => <option key={m.id} value={m.name}>{m.name}</option>)}
          </select>

          <select
            value={filters.label}
            onChange={(e) => setFilters({ ...filters, label: e.target.value })}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">全ラベル</option>
            {Object.entries(settings.labels).map(([key, val]) => (
              <option key={key} value={key}>{val.name}</option>
            ))}
          </select>

          {currentView === 'gantt' && (
            <select
              value={ganttScale}
              onChange={(e) => setGanttScale(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="week">2週間</option>
              <option value="month">2ヶ月</option>
            </select>
          )}
        </div>
      </div>

      {/* Main view */}
      {currentView === 'kanban' ? <KanbanView /> : <GanttView />}
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar />

      <main className="flex-1 overflow-auto">
        {currentPage === 'dashboard' && <DashboardPage />}
        {currentPage === 'board' && <BoardPage />}
        {currentPage === 'settings' && <SettingsPage />}
      </main>

      {/* Modals */}
      {showModal && (
        <TaskModal
          task={editingTask}
          onClose={() => {
            setShowModal(false);
            setEditingTask(null);
          }}
          onSave={handleSaveTask}
        />
      )}

      {showTaskDetail && selectedTask && (
        <TaskDetailModal
          task={selectedTask}
          onClose={() => {
            setShowTaskDetail(false);
            setSelectedTask(null);
          }}
        />
      )}
    </div>
  );
};

export default FullProjectManager;
