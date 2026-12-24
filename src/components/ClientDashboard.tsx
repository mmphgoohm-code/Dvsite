import { useRef, useState } from 'react';
import {
  Check,
  Loader2,
  MessageCircle,
  Monitor,
  Pencil,
  Plus,
  Save,
  Smartphone,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  buildClientBriefMessage,
  buildWhatsappHref,
  DEVELOPER_WHATSAPP_DISPLAY,
  getPaletteById,
  getTemplateById,
  PALETTE_OPTIONS,
  STATUS_LABELS,
  STATUS_ORDER,
  TEMPLATE_OPTIONS,
} from '../lib/catalog';
import {
  compressLogoFile,
  EMAIL_REGEX,
  formatArabicDateTime,
  LIMITS,
  validateGoal,
  WHATSAPP_REGEX,
} from '../lib/validation';
import type { PaletteId, TemplateId, WebsiteRequestRecord } from '../types/project';
import { BrandMark } from './BrandMark';
import { CommentsSection } from './CommentsSection';
import { TemplatePreview } from './TemplatePreview';

interface ClientDashboardProps {
  requests: WebsiteRequestRecord[];
  activeRequestId: string | null;
  authUser: User | null;
  onSelectRequest: (id: string) => void;
  onAddAnotherWebsite: (base: WebsiteRequestRecord) => void;
  onUpdateRequest: (
    requestId: string,
    updates: {
      clientName: string;
      clientEmail: string;
      whatsapp: string;
      projectName: string;
      projectGoal: string;
      paletteId: PaletteId;
      templateId: TemplateId;
      logoName: string;
      logoDataUrl: string;
      extraNotes: string;
    },
  ) => Promise<void>;
  onGoogleSync: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function ClientDashboard({
  requests,
  activeRequestId,
  authUser,
  onSelectRequest,
  onAddAnotherWebsite,
  onUpdateRequest,
  onGoogleSync,
  onSignOut,
}: ClientDashboardProps) {
  const active =
    requests.find((r) => r.id === activeRequestId) || requests[0] || null;

  const [editing, setEditing] = useState(false);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [clientName, setClientName] = useState(active?.clientName || '');
  const [clientEmail, setClientEmail] = useState(active?.clientEmail || '');
  const [whatsapp, setWhatsapp] = useState(active?.whatsapp || '');
  const [projectName, setProjectName] = useState(active?.projectName || '');
  const [projectGoal, setProjectGoal] = useState(active?.projectGoal || '');
  const [paletteId, setPaletteId] = useState<PaletteId>(active?.paletteId || 'obsidian-gold');
  const [templateId, setTemplateId] = useState<TemplateId>(
    active?.templateId || 'editorial-commerce',
  );
  const [logoName, setLogoName] = useState(active?.logoName || '');
  const [logoDataUrl, setLogoDataUrl] = useState(active?.logoDataUrl || '');
  const [extraNotes, setExtraNotes] = useState(active?.extraNotes || '');

  if (!active) return null;

  const startEdit = (record: WebsiteRequestRecord) => {
    setClientName(record.clientName);
    setClientEmail(record.clientEmail);
    setWhatsapp(record.whatsapp);
    setProjectName(record.projectName || '');
    setProjectGoal(record.projectGoal);
    setPaletteId(record.paletteId);
    setTemplateId(record.templateId);
    setLogoName(record.logoName || '');
    setLogoDataUrl(record.logoDataUrl || '');
    setExtraNotes(record.extraNotes || '');
    setErrorMessage(null);
    setSaveMessage(null);
    setEditing(true);
  };

  const handleSave = async () => {
    setErrorMessage(null);
    setSaveMessage(null);

    if (clientName.trim().length < LIMITS.clientNameMin) {
      setErrorMessage('أدخل الاسم الكامل بشكل صحيح.');
      return;
    }
    if (!EMAIL_REGEX.test(clientEmail.trim())) {
      setErrorMessage('أدخل بريداً إلكترونياً صالحاً.');
      return;
    }
    if (!WHATSAPP_REGEX.test(whatsapp.trim())) {
      setErrorMessage('أدخل رقم واتساب صحيحاً.');
      return;
    }
    const goalErr = validateGoal(projectGoal);
    if (goalErr) {
      setErrorMessage(goalErr);
      return;
    }

    setSaving(true);
    try {
      await onUpdateRequest(active.id, {
        clientName: clientName.trim(),
        clientEmail: clientEmail.trim(),
        whatsapp: whatsapp.trim(),
        projectName: projectName.trim(),
        projectGoal: projectGoal.trim(),
        paletteId,
        templateId,
        logoName,
        logoDataUrl,
        extraNotes: extraNotes.trim(),
      });
      setSaveMessage('تم حفظ التغييرات بنجاح.');
      setEditing(false);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'تعذر حفظ التعديلات.');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadLogo = async (file: File | null) => {
    if (!file) return;
    setErrorMessage(null);
    setUploadingLogo(true);
    try {
      const compressed = await compressLogoFile(file);
      if (editing) {
        setLogoName(compressed.name);
        setLogoDataUrl(compressed.dataUrl);
      } else {
        setSaving(true);
        await onUpdateRequest(active.id, {
          clientName: active.clientName,
          clientEmail: active.clientEmail,
          whatsapp: active.whatsapp,
          projectName: active.projectName || '',
          projectGoal: active.projectGoal,
          paletteId: active.paletteId,
          templateId: active.templateId,
          logoName: compressed.name,
          logoDataUrl: compressed.dataUrl,
          extraNotes: active.extraNotes || '',
        });
        setSaveMessage('تم تحديث الشعار.');
        setSaving(false);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'تعذر معالجة الشعار.');
    } finally {
      setUploadingLogo(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const palette = getPaletteById(active.paletteId);
  const template = getTemplateById(active.templateId);
  const currentStepIdx = STATUS_ORDER.indexOf(active.status);
  const whatsappBrief = buildClientBriefMessage({
    clientName: active.clientName,
    projectName: active.projectName,
    clientEmail: active.clientEmail,
    whatsapp: active.whatsapp,
    projectGoal: active.projectGoal,
    paletteName: palette.name,
    templateName: template.name,
    hasLogo: Boolean(active.logoDataUrl),
    extraNotes: active.extraNotes,
  });

  return (
    <main className="mx-auto max-w-[1260px] px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        onChange={(e) => void handleUploadLogo(e.target.files?.[0] || null)}
      />

      {/* Rich Personalized Welcome Hero */}
      <section className="rounded-[2rem] glass-panel-gold p-7 sm:p-10 space-y-7">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-4 sm:gap-5">
            {active.logoDataUrl ? (
              <span className="h-16 w-16 sm:h-20 sm:w-20 rounded-full bg-white p-2 flex items-center justify-center shrink-0 ring-2 ring-[#E5B842]/50">
                <img
                  src={active.logoDataUrl}
                  alt="شعار المشروع"
                  className="max-h-full max-w-full object-contain"
                />
              </span>
            ) : (
              <BrandMark size="md" showWordmark={false} />
            )}

            <div>
              <p className="text-xs text-[#E5B842] font-semibold mb-1">
                {STATUS_LABELS[active.status]} · {formatArabicDateTime(active.updatedAtMs)}
              </p>
              <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white leading-tight">
                مرحباً، {active.clientName}
              </h1>
              <p className="text-sm text-white/60 mt-1">
                {active.projectName || template.name}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => startEdit(active)}
              className="btn-glass px-5 h-11 text-xs sm:text-sm"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>تعديل</span>
            </button>

            <button
              type="button"
              onClick={() => onAddAnotherWebsite(active)}
              className="btn-glass px-5 h-11 text-xs sm:text-sm"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>موقع آخر</span>
            </button>

            <a
              href={buildWhatsappHref(whatsappBrief)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-glass-gold px-6 h-11 text-xs sm:text-sm"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>واتساب المطور</span>
            </a>
          </div>
        </div>

        {/* Clean 4-stage visual progress bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-white/10">
          {STATUS_ORDER.map((st, idx) => {
            const reached = idx <= currentStepIdx;
            return (
              <div key={st} className="space-y-2">
                <div
                  className={`h-1.5 rounded-full transition-colors ${
                    reached ? 'bg-[#E5B842]' : 'bg-white/12'
                  }`}
                />
                <p
                  className={`text-xs font-semibold ${
                    reached ? 'text-white' : 'text-white/40'
                  }`}
                >
                  {STATUS_LABELS[st]}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Project Switcher */}
      {requests.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {requests.map((item, idx) => {
            const selected = item.id === active.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setEditing(false);
                  setSaveMessage(null);
                  onSelectRequest(item.id);
                }}
                className={`px-5 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  selected
                    ? 'bg-[#E5B842] text-[#0A0906]'
                    : 'btn-glass'
                }`}
              >
                {item.projectName || `موقع ${idx + 1}`}
              </button>
            );
          })}
        </div>
      )}

      {saveMessage && (
        <div className="rounded-2xl border border-[#86EFAC]/40 bg-[#14532D]/35 text-[#BBF7D0] px-5 py-3 text-sm flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0" />
            <span>{saveMessage}</span>
          </span>
          <button
            type="button"
            onClick={() => setSaveMessage(null)}
            className="cursor-pointer opacity-75 hover:opacity-100"
            aria-label="إغلاق"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="rounded-2xl border border-[#F87171]/40 bg-[#7F1D1D]/35 text-[#FCA5A5] px-5 py-3 text-sm">
          {errorMessage}
        </div>
      )}

      {/* Inline Editor */}
      {editing ? (
        <section className="rounded-[2rem] glass-panel p-6 sm:p-9 space-y-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <h2 className="font-display text-xl font-bold text-white">
              تعديل بيانات المشروع
            </h2>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="btn-glass px-4 py-1.5 text-xs"
            >
              إلغاء
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-white/75 mb-2">الاسم</label>
              <input
                type="text"
                value={clientName}
                maxLength={LIMITS.clientNameMax}
                onChange={(e) => setClientName(e.target.value)}
                className="glass-input h-11 px-4 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-white/75 mb-2">البريد</label>
              <input
                type="email"
                dir="ltr"
                value={clientEmail}
                maxLength={LIMITS.clientEmailMax}
                onChange={(e) => setClientEmail(e.target.value)}
                className="glass-input h-11 px-4 text-sm text-left"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-white/75 mb-2">واتساب</label>
              <input
                type="tel"
                dir="ltr"
                value={whatsapp}
                maxLength={LIMITS.whatsappMax}
                onChange={(e) => setWhatsapp(e.target.value)}
                className="glass-input h-11 px-4 text-sm text-left font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-white/75 mb-2">اسم المشروع</label>
              <input
                type="text"
                value={projectName}
                maxLength={LIMITS.projectNameMax}
                onChange={(e) => setProjectName(e.target.value)}
                className="glass-input h-11 px-4 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-white/75 mb-2">الألوان</label>
              <select
                value={paletteId}
                onChange={(e) => setPaletteId(e.target.value as PaletteId)}
                className="glass-input h-11 px-4 text-sm"
              >
                {PALETTE_OPTIONS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-white/75 mb-2">القالب</label>
              <select
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value as TemplateId)}
                className="glass-input h-11 px-4 text-sm"
              >
                {TEMPLATE_OPTIONS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-white/75 mb-2">هدف الموقع</label>
            <textarea
              rows={4}
              value={projectGoal}
              maxLength={LIMITS.projectGoalMax}
              onChange={(e) => setProjectGoal(e.target.value)}
              className="glass-input p-4 text-sm resize-y"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-white/75 mb-2">تفاصيل إضافية</label>
            <textarea
              rows={3}
              value={extraNotes}
              maxLength={LIMITS.extraNotesMax}
              placeholder="أي ملاحظات أو إضافات..."
              onChange={(e) => setExtraNotes(e.target.value)}
              className="glass-input p-4 text-sm resize-y"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
            <div className="flex items-center gap-3">
              {logoDataUrl && (
                <div className="h-12 w-12 rounded-2xl bg-white p-1.5 flex items-center justify-center">
                  <img src={logoDataUrl} alt="الشعار" className="max-h-full max-w-full object-contain" />
                </div>
              )}
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploadingLogo}
                className="btn-glass px-4 h-10 text-xs"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{logoDataUrl ? 'تغيير الشعار' : 'رفع شعار'}</span>
              </button>
              {logoDataUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setLogoName('');
                    setLogoDataUrl('');
                  }}
                  className="btn-glass-danger px-4 h-10 text-xs"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>حذف</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving}
              className="btn-glass-gold h-11 px-8 text-sm"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" aria-hidden="true" />
              )}
              <span>حفظ</span>
            </button>
          </div>
        </section>
      ) : (
        /* Live Preview + Project Details */
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Interactive Live Website Preview */}
          <div className="lg:col-span-7 rounded-[2rem] glass-panel p-5 sm:p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  معاينة موقعك
                </h2>
                <p className="text-xs text-white/50">
                  {template.name} · {palette.name}
                </p>
              </div>
              <div className="inline-flex items-center gap-1 p-1 rounded-full bg-white/[0.06] border border-white/10">
                <button
                  type="button"
                  onClick={() => setPreviewMode('desktop')}
                  className={`px-3 py-1.5 rounded-full text-xs flex items-center gap-1.5 cursor-pointer transition-colors ${
                    previewMode === 'desktop'
                      ? 'bg-[#E5B842] text-[#0A0906] font-bold'
                      : 'text-white/60 hover:text-white'
                  }`}
                >
                  <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>حاسوب</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('mobile')}
                  className={`px-3 py-1.5 rounded-full text-xs flex items-center gap-1.5 cursor-pointer transition-colors ${
                    previewMode === 'mobile'
                      ? 'bg-[#E5B842] text-[#0A0906] font-bold'
                      : 'text-white/60 hover:text-white'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>هاتف</span>
                </button>
              </div>
            </div>

            <div className="flex-1 flex items-center justify-center">
              <div
                className={`transition-all duration-300 ${
                  previewMode === 'mobile' ? 'w-full max-w-[320px]' : 'w-full'
                }`}
              >
                <TemplatePreview
                  mode="live"
                  template={template}
                  palette={palette}
                  logoDataUrl={active.logoDataUrl}
                  projectTitle={active.projectName}
                  projectGoal={active.projectGoal}
                />
              </div>
            </div>
          </div>

          {/* Clean Summary Card */}
          <div className="lg:col-span-5 rounded-[2rem] glass-panel p-6 sm:p-7 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <h2 className="font-display text-lg font-bold text-white">ملخص الطلب</h2>
                <div className="flex items-center -space-x-1.5 space-x-reverse">
                  {palette.colors.map((hex) => (
                    <span
                      key={hex}
                      className="h-5 w-5 rounded-full"
                      style={{
                        backgroundColor: hex,
                        boxShadow: '0 0 0 1px rgba(255,255,255,0.28)',
                      }}
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-white/45 mb-1">البريد الإلكتروني</p>
                  <p className="font-mono text-xs text-white break-all" dir="ltr">
                    {active.clientEmail}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-white/45 mb-1">واتساب</p>
                  <p className="font-mono text-xs text-[#E5B842]" dir="ltr">
                    {active.whatsapp}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs text-white/45 mb-1.5">هدف الموقع</p>
                <p className="text-sm text-white/85 leading-relaxed whitespace-pre-wrap">
                  {active.projectGoal}
                </p>
              </div>

              {active.extraNotes && (
                <div>
                  <p className="text-xs text-white/45 mb-1.5">تفاصيل إضافية</p>
                  <p className="text-sm text-white/85 leading-relaxed whitespace-pre-wrap">
                    {active.extraNotes}
                  </p>
                </div>
              )}
            </div>

            <div className="border-t border-white/10 pt-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {active.logoDataUrl ? (
                  <span className="h-12 w-12 rounded-2xl bg-white p-1.5 flex items-center justify-center shrink-0">
                    <img
                      src={active.logoDataUrl}
                      alt="شعار المشروع"
                      className="max-h-full max-w-full object-contain"
                    />
                  </span>
                ) : (
                  <span className="h-12 w-12 rounded-2xl border border-dashed border-white/25 flex items-center justify-center text-[10px] text-white/45 shrink-0">
                    شعار
                  </span>
                )}
                <span className="text-xs text-white/60 truncate max-w-[140px]" dir="ltr">
                  {active.logoName || 'غير مرفق'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploadingLogo || saving}
                className="btn-glass px-4 h-9 text-xs"
              >
                {uploadingLogo || saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{active.logoDataUrl ? 'تغيير الشعار' : 'رفع شعار'}</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Direct WhatsApp + Sync Strip */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-[1.75rem] glass-panel-gold p-6 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <p className="text-xs text-[#E5B842] font-semibold mb-1">واتساب المطور</p>
            <p className="font-mono text-base font-medium text-white" dir="ltr">
              {DEVELOPER_WHATSAPP_DISPLAY}
            </p>
          </div>
          <a
            href={buildWhatsappHref(whatsappBrief)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-glass-gold px-5 h-10 text-xs"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>إرسال طلبي</span>
          </a>
        </div>

        <div className="rounded-[1.75rem] glass-panel p-6 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <p className="text-xs text-white/50 font-semibold mb-1">المزامنة السحابية</p>
            <p className="text-sm text-white truncate max-w-[230px]" dir="ltr">
              {authUser ? authUser.email : 'محفوظ في قاعدة البيانات'}
            </p>
          </div>
          {authUser ? (
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="btn-glass px-5 h-10 text-xs"
            >
              تسجيل الخروج
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void onGoogleSync()}
              className="btn-glass px-5 h-10 text-xs"
            >
              ربط Google
            </button>
          )}
        </div>
      </section>

      {/* Embedded Comments */}
      <CommentsSection
        compact
        defaultName={active.clientName}
        defaultProjectTitle={active.projectName || template.name}
      />
    </main>
  );
}
