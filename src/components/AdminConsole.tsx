import { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  Download,
  Loader2,
  Lock,
  LogOut,
  MessageCircle,
  Search,
  Trash2,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  db,
  handleFirestoreError,
  isVerifiedAdminUser,
  OperationType,
} from '../lib/firebase';
import {
  buildWhatsappHref,
  getPaletteById,
  getTemplateById,
  STATUS_LABELS,
  STATUS_ORDER,
} from '../lib/catalog';
import { cleanWhatsappForHref, formatArabicDateTime } from '../lib/validation';
import type {
  CommentRecord,
  RequestStatus,
  WebsiteRequestRecord,
} from '../types/project';

interface AdminConsoleProps {
  authReady: boolean;
  authUser: User | null;
  onGoogleLogin: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onBackToClient: () => void;
}

export function AdminConsole({
  authReady,
  authUser,
  onGoogleLogin,
  onSignOut,
  onBackToClient,
}: AdminConsoleProps) {
  const isAdmin = isVerifiedAdminUser(authUser);

  const [tab, setTab] = useState<'requests' | 'comments'>('requests');
  const [requests, setRequests] = useState<WebsiteRequestRecord[]>([]);
  const [comments, setComments] = useState<CommentRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | RequestStatus>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteCommentId, setConfirmDeleteCommentId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!authReady || !isAdmin) return;
    setLoading(true);
    setActionError(null);

    const reqQuery = query(
      collection(db, 'website_requests'),
      orderBy('createdAt', 'desc'),
      limit(100),
    );
    const unsubRequests = onSnapshot(
      reqQuery,
      (snapshot) => {
        const rows: WebsiteRequestRecord[] = snapshot.docs.map((snap) => {
          const data = snap.data();
          return {
            id: snap.id,
            clientName: String(data.clientName || ''),
            clientEmail: String(data.clientEmail || ''),
            whatsapp: String(data.whatsapp || ''),
            projectName: data.projectName ? String(data.projectName) : undefined,
            projectGoal: String(data.projectGoal || ''),
            paletteId: data.paletteId || 'obsidian-gold',
            paletteColors: Array.isArray(data.paletteColors) ? data.paletteColors : [],
            templateId: data.templateId || 'editorial-commerce',
            logoName: data.logoName ? String(data.logoName) : undefined,
            logoDataUrl: data.logoDataUrl ? String(data.logoDataUrl) : undefined,
            extraNotes: data.extraNotes ? String(data.extraNotes) : undefined,
            deviceType: data.deviceType === 'mobile' ? 'mobile' : 'desktop',
            status: STATUS_ORDER.includes(data.status) ? data.status : 'new',
            clientSessionId: String(data.clientSessionId || ''),
            ownerUid: data.ownerUid ? String(data.ownerUid) : undefined,
            parentRequestId: data.parentRequestId ? String(data.parentRequestId) : undefined,
            createdAtMs: data.createdAt?.toMillis?.() ?? Date.now(),
            updatedAtMs: data.updatedAt?.toMillis?.() ?? Date.now(),
            syncedToCloud: true,
          };
        });
        setRequests(rows);
        setSelectedId((prev) =>
          prev && rows.some((r) => r.id === prev) ? prev : rows[0]?.id || null,
        );
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        try {
          handleFirestoreError(err, OperationType.LIST, 'website_requests');
        } catch {
          setActionError('تعذر جلب الطلبات.');
        }
      },
    );

    const cmtQuery = query(
      collection(db, 'comments'),
      orderBy('createdAt', 'desc'),
      limit(100),
    );
    const unsubComments = onSnapshot(
      cmtQuery,
      (snapshot) => {
        const rows: CommentRecord[] = snapshot.docs.map((snap) => {
          const data = snap.data();
          return {
            id: snap.id,
            authorName: String(data.authorName || ''),
            projectTitle: data.projectTitle ? String(data.projectTitle) : undefined,
            content: String(data.content || ''),
            ownerUid: data.ownerUid ? String(data.ownerUid) : undefined,
            createdAtMs: data.createdAt?.toMillis?.() ?? Date.now(),
          };
        });
        setComments(rows);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'comments');
        } catch {
          setActionError('تعذر جلب التعليقات.');
        }
      },
    );

    return () => {
      unsubRequests();
      unsubComments();
    };
  }, [authReady, isAdmin]);

  const filteredRequests = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.clientName.toLowerCase().includes(q) ||
        item.clientEmail.toLowerCase().includes(q) ||
        item.whatsapp.toLowerCase().includes(q) ||
        (item.projectName || '').toLowerCase().includes(q) ||
        item.projectGoal.toLowerCase().includes(q)
      );
    });
  }, [requests, search, statusFilter]);

  const selected =
    filteredRequests.find((r) => r.id === selectedId) ||
    filteredRequests[0] ||
    null;

  const stats = useMemo(() => {
    const total = requests.length;
    const newCount = requests.filter((r) => r.status === 'new').length;
    const inProgressCount = requests.filter(
      (r) => r.status === 'in_progress' || r.status === 'reviewing',
    ).length;
    const completedCount = requests.filter((r) => r.status === 'completed').length;
    return { total, newCount, inProgressCount, completedCount };
  }, [requests]);

  const handleStatusChange = async (id: string, nextStatus: RequestStatus) => {
    setUpdatingId(id);
    setActionError(null);
    try {
      await updateDoc(doc(db, 'website_requests', id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `website_requests/${id}`);
      } catch {
        setActionError('تعذر تحديث الحالة.');
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteRequest = async (id: string) => {
    setUpdatingId(id);
    setActionError(null);
    try {
      await deleteDoc(doc(db, 'website_requests', id));
      setConfirmDeleteId(null);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `website_requests/${id}`);
      } catch {
        setActionError('تعذر حذف الطلب.');
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteComment = async (id: string) => {
    setUpdatingId(id);
    setActionError(null);
    try {
      await deleteDoc(doc(db, 'comments', id));
      setConfirmDeleteCommentId(null);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `comments/${id}`);
      } catch {
        setActionError('تعذر حذف التعليق.');
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const handleExportCsv = () => {
    const header = [
      'ID',
      'Client Name',
      'Email',
      'WhatsApp',
      'Project Name',
      'Palette',
      'Template',
      'Device',
      'Status',
      'Goal',
      'Extra Notes',
      'Created At',
    ];
    const escapeCell = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const lines = [
      header.join(','),
      ...requests.map((r) =>
        [
          r.id,
          r.clientName,
          r.clientEmail,
          r.whatsapp,
          r.projectName || '',
          getPaletteById(r.paletteId).name,
          getTemplateById(r.templateId).name,
          r.deviceType,
          STATUS_LABELS[r.status],
          r.projectGoal,
          r.extraNotes || '',
          new Date(r.createdAtMs).toISOString(),
        ]
          .map((c) => escapeCell(String(c)))
          .join(','),
      ),
    ];
    const blob = new Blob([`\uFEFF${lines.join('\n')}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'vyomer-requests.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  if (!isAdmin) {
    return (
      <div className="min-h-[calc(100vh-6rem)] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-[2rem] glass-panel-gold p-8 space-y-6 text-center">
          <span className="h-14 w-14 mx-auto rounded-full bg-[#E5B842]/15 border border-[#E5B842]/45 flex items-center justify-center text-[#E5B842]">
            <Lock className="h-6 w-6" aria-hidden="true" />
          </span>

          <div>
            <h1 className="font-display text-2xl font-bold text-white mb-2">
              لوحة الإدارة
            </h1>
            <p className="text-sm text-white/65 leading-relaxed">
              تأكيد الدخول بحساب المالك المعتمد
              <span className="block mt-1 font-mono text-xs text-[#E5B842]" dir="ltr">
                {ADMIN_EMAIL}
              </span>
            </p>
          </div>

          {authUser && !isAdmin && (
            <p className="rounded-2xl text-xs text-[#FCA5A5] bg-[#7F1D1D]/35 border border-[#F87171]/35 px-4 py-2.5">
              الحساب ({authUser.email}) غير مخوّل لعرض الطلبات.
            </p>
          )}

          {authError && (
            <p className="rounded-2xl text-xs text-[#FCA5A5] bg-[#7F1D1D]/35 border border-[#F87171]/35 px-4 py-2.5">
              {authError}
            </p>
          )}

          <div className="space-y-3">
            <button
              type="button"
              onClick={() => {
                setAuthError(null);
                void onGoogleLogin().catch(() => {
                  setAuthError('تعذر إتمام تسجيل الدخول.');
                });
              }}
              className="btn-glass-gold w-full h-12 text-sm"
            >
              {authUser ? 'التبديل لحساب المالك' : 'الدخول عبر Google'}
            </button>

            <button
              type="button"
              onClick={onBackToClient}
              className="btn-glass w-full h-11 text-xs"
            >
              العودة للواجهة الرئيسية
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <main className="mx-auto max-w-[1300px] px-4 sm:px-6 lg:px-8 py-8 space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#E5B842] font-semibold mb-1">Vyomer site</p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
            لوحة الإدارة والطلبات
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={requests.length === 0}
            className="btn-glass px-4 h-10 text-xs"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>تصدير CSV</span>
          </button>
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="btn-glass px-4 h-10 text-xs"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>خروج</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-3xl glass-panel p-5">
          <p className="text-xs text-white/50 mb-1">إجمالي الطلبات</p>
          <p className="font-display text-3xl font-bold tabular-nums text-white">{stats.total}</p>
        </div>
        <div className="rounded-3xl glass-panel-gold p-5">
          <p className="text-xs text-[#E5B842] mb-1">جديدة</p>
          <p className="font-display text-3xl font-bold tabular-nums text-[#F7D875]">
            {stats.newCount}
          </p>
        </div>
        <div className="rounded-3xl glass-panel p-5">
          <p className="text-xs text-white/50 mb-1">قيد التنفيذ</p>
          <p className="font-display text-3xl font-bold tabular-nums text-white">
            {stats.inProgressCount}
          </p>
        </div>
        <div className="rounded-3xl glass-panel p-5">
          <p className="text-xs text-white/50 mb-1">مكتملة</p>
          <p className="font-display text-3xl font-bold tabular-nums text-[#86EFAC]">
            {stats.completedCount}
          </p>
        </div>
      </div>

      {actionError && (
        <div className="rounded-2xl border border-[#F87171]/40 bg-[#7F1D1D]/35 text-[#FCA5A5] px-4 py-3 text-sm">
          {actionError}
        </div>
      )}

      {/* Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex rounded-full glass-panel p-1 gap-1">
          <button
            type="button"
            onClick={() => setTab('requests')}
            className={`px-5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'requests'
                ? 'bg-[#E5B842] text-[#0A0906]'
                : 'text-white/65 hover:text-white'
            }`}
          >
            الطلبات ({requests.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('comments')}
            className={`px-5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'comments'
                ? 'bg-[#E5B842] text-[#0A0906]'
                : 'text-white/65 hover:text-white'
            }`}
          >
            التعليقات ({comments.length})
          </button>
        </div>

        {tab === 'requests' && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search
                className="h-4 w-4 text-white/40 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث..."
                className="glass-input h-10 pr-10 pl-4 w-56 text-xs"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | RequestStatus)}
              className="glass-input h-10 px-4 w-auto text-xs"
            >
              <option value="all">كل الحالات</option>
              {STATUS_ORDER.map((st) => (
                <option key={st} value={st}>
                  {STATUS_LABELS[st]}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {tab === 'requests' ? (
        loading ? (
          <div className="rounded-[2rem] glass-panel p-12 flex items-center justify-center gap-2 text-sm text-white/55">
            <Loader2 className="h-4 w-4 animate-spin text-[#E5B842]" />
            <span>جارٍ تحميل الطلبات...</span>
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="rounded-[2rem] glass-panel p-12 text-center text-sm text-white/55">
            لا توجد طلبات مطابقة حالياً.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 rounded-[1.75rem] glass-panel overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="border-b border-white/10 text-[11px] text-white/50">
                  <tr>
                    <th className="py-3.5 px-4 font-semibold">العميل</th>
                    <th className="py-3.5 px-4 font-semibold">القالب</th>
                    <th className="py-3.5 px-4 font-semibold">الجهاز</th>
                    <th className="py-3.5 px-4 font-semibold">الحالة</th>
                    <th className="py-3.5 px-4 font-semibold">التاريخ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {filteredRequests.map((item) => {
                    const isSel = selected?.id === item.id;
                    const tpl = getTemplateById(item.templateId);
                    return (
                      <tr
                        key={item.id}
                        onClick={() => {
                          setSelectedId(item.id);
                          setConfirmDeleteId(null);
                        }}
                        className={`cursor-pointer transition-colors ${
                          isSel ? 'bg-[#E5B842]/12' : 'hover:bg-white/[0.04]'
                        }`}
                      >
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-white text-sm">{item.clientName}</p>
                          <p className="text-[11px] font-mono text-white/50" dir="ltr">
                            {item.whatsapp}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-white/75 whitespace-nowrap">
                          {tpl.name}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-white/55 whitespace-nowrap">
                          {item.deviceType === 'mobile' ? 'هاتف' : 'حاسوب'}
                        </td>
                        <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                          <span
                            className={
                              item.status === 'new'
                                ? 'text-[#E5B842] font-semibold'
                                : item.status === 'completed'
                                  ? 'text-[#86EFAC] font-semibold'
                                  : 'text-white/75'
                            }
                          >
                            {STATUS_LABELS[item.status]}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-[11px] font-mono tabular-nums text-white/45 whitespace-nowrap">
                          {formatArabicDateTime(item.createdAtMs)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {selected && (
              <aside className="lg:col-span-5 rounded-[1.75rem] glass-panel p-6 space-y-5">
                <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
                  <div>
                    <p className="text-[11px] font-mono text-[#E5B842]" dir="ltr">
                      {selected.id}
                    </p>
                    <h2 className="font-display text-xl font-bold text-white mt-1">
                      {selected.clientName}
                    </h2>
                    {selected.projectName && (
                      <p className="text-xs text-white/55 mt-0.5">{selected.projectName}</p>
                    )}
                  </div>

                  <select
                    aria-label="تحديث الحالة"
                    value={selected.status}
                    disabled={updatingId === selected.id}
                    onChange={(e) =>
                      void handleStatusChange(selected.id, e.target.value as RequestStatus)
                    }
                    className="glass-input h-9 px-3 w-auto text-xs font-semibold text-[#E5B842]"
                  >
                    {STATUS_ORDER.map((st) => (
                      <option key={st} value={st}>
                        {STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <p className="text-white/45 mb-1">البريد الإلكتروني</p>
                    <a
                      href={`mailto:${selected.clientEmail}`}
                      className="font-mono text-white hover:text-[#E5B842] break-all"
                      dir="ltr"
                    >
                      {selected.clientEmail}
                    </a>
                  </div>
                  <div>
                    <p className="text-white/45 mb-1">واتساب</p>
                    <a
                      href={`https://wa.me/${cleanWhatsappForHref(selected.whatsapp)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-[#E5B842] hover:underline"
                      dir="ltr"
                    >
                      {selected.whatsapp}
                    </a>
                  </div>
                  <div>
                    <p className="text-white/45 mb-1">الألوان</p>
                    <p className="text-white mb-1.5">{getPaletteById(selected.paletteId).name}</p>
                    <div className="flex items-center -space-x-1 space-x-reverse">
                      {getPaletteById(selected.paletteId).colors.map((hex) => (
                        <span
                          key={hex}
                          className="h-4 w-4 rounded-full"
                          style={{
                            backgroundColor: hex,
                            boxShadow: '0 0 0 1px rgba(255,255,255,0.28)',
                          }}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-white/45 mb-1">القالب والجهاز</p>
                    <p className="text-white">{getTemplateById(selected.templateId).name}</p>
                    <p className="text-white/55 mt-0.5">
                      {selected.deviceType === 'mobile' ? 'هاتف محمول' : 'حاسوب'}
                    </p>
                  </div>
                </div>

                <div className="border-t border-white/10 pt-4">
                  <p className="text-xs text-white/45 mb-1.5">هدف الموقع</p>
                  <p className="text-sm text-white/85 leading-relaxed whitespace-pre-wrap">
                    {selected.projectGoal}
                  </p>
                  {selected.extraNotes && (
                    <div className="mt-4 pt-3 border-t border-white/10">
                      <p className="text-xs text-white/45 mb-1">تفاصيل إضافية</p>
                      <p className="text-sm text-white/85 leading-relaxed whitespace-pre-wrap">
                        {selected.extraNotes}
                      </p>
                    </div>
                  )}
                </div>

                {selected.logoDataUrl && (
                  <div className="border-t border-white/10 pt-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className="h-12 w-12 rounded-2xl bg-white p-1.5 flex items-center justify-center">
                        <img
                          src={selected.logoDataUrl}
                          alt="شعار العميل"
                          className="max-h-full max-w-full object-contain"
                        />
                      </span>
                      <span className="text-xs text-white/55 truncate max-w-[150px]" dir="ltr">
                        {selected.logoName || 'logo'}
                      </span>
                    </div>
                    <a
                      href={selected.logoDataUrl}
                      download={selected.logoName || `${selected.id}-logo`}
                      className="btn-glass px-3.5 h-8 text-xs"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>تحميل</span>
                    </a>
                  </div>
                )}

                <div className="border-t border-white/10 pt-4 flex flex-wrap items-center justify-between gap-3">
                  <a
                    href={buildWhatsappHref(
                      `السلام عليكم ${selected.clientName}، تواصل معك بخصوص طلب موقعك عبر Vyomer site.`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-glass-gold px-5 h-9 text-xs"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>مراسلة</span>
                  </a>

                  {confirmDeleteId === selected.id ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleDeleteRequest(selected.id)}
                        disabled={updatingId === selected.id}
                        className="btn-glass-danger px-4 h-9 text-xs"
                      >
                        تأكيد الحذف
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="btn-glass px-3.5 h-9 text-xs"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(selected.id)}
                      className="btn-glass-danger px-4 h-9 text-xs"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>حذف</span>
                    </button>
                  )}
                </div>
              </aside>
            )}
          </div>
        )
      ) : (
        <div className="space-y-3">
          {comments.length === 0 ? (
            <div className="rounded-[2rem] glass-panel p-10 text-center text-sm text-white/55">
              لا توجد تعليقات حالياً.
            </div>
          ) : (
            comments.map((cmt) => (
              <div
                key={cmt.id}
                className="rounded-[1.5rem] glass-panel p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-white/50 mb-1">
                    <strong className="text-sm text-white">{cmt.authorName}</strong>
                    {cmt.projectTitle && (
                      <>
                        <span>·</span>
                        <span>{cmt.projectTitle}</span>
                      </>
                    )}
                    <span>·</span>
                    <span className="font-mono tabular-nums">
                      {formatArabicDateTime(cmt.createdAtMs)}
                    </span>
                  </div>
                  <p className="text-sm text-white/80">{cmt.content}</p>
                </div>

                {confirmDeleteCommentId === cmt.id ? (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleDeleteComment(cmt.id)}
                      className="btn-glass-danger px-4 h-9 text-xs"
                    >
                      حذف نهائي
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteCommentId(null)}
                      className="btn-glass px-3.5 h-9 text-xs"
                    >
                      إلغاء
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteCommentId(cmt.id)}
                    className="btn-glass-danger px-4 h-9 text-xs shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>حذف</span>
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </main>
  );
}
