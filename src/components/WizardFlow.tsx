import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  Palette,
  Smartphone,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react';
import {
  ADMIN_ACCESS_CODE,
  getContrastText,
  getPaletteById,
  PALETTE_OPTIONS,
  TEMPLATE_OPTIONS,
} from '../lib/catalog';
import {
  compressLogoFile,
  LIMITS,
  validateGoal,
  validateStepOne,
} from '../lib/validation';
import type { DeviceType, WizardDraft } from '../types/project';
import { BrandMark } from './BrandMark';
import { HumanCheck } from './HumanCheck';
import { TemplatePreview } from './TemplatePreview';

const STEP_LABELS = ['البيانات', 'الهدف', 'الألوان', 'الشعار', 'القالب'] as const;

interface WizardFlowProps {
  draft: WizardDraft;
  step: number;
  deviceType: DeviceType;
  submitting: boolean;
  submitError: string | null;
  onDraftChange: (patch: Partial<WizardDraft>) => void;
  onStepChange: (step: number) => void;
  onAdminTrigger: () => void;
  onComplete: () => Promise<void>;
}

export function WizardFlow({
  draft,
  step,
  deviceType,
  submitting,
  submitError,
  onDraftChange,
  onStepChange,
  onAdminTrigger,
  onComplete,
}: WizardFlowProps) {
  const [error, setError] = useState<string | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedPalette = getPaletteById(draft.paletteId);
  const isMobile = deviceType === 'mobile';

  const handleNext = async () => {
    setError(null);

    if (step === 0) {
      if (draft.clientName.trim() === ADMIN_ACCESS_CODE) {
        onAdminTrigger();
        return;
      }
      const err = validateStepOne({
        name: draft.clientName,
        email: draft.clientEmail,
        whatsapp: draft.whatsapp,
        humanVerified: draft.humanVerified,
      });
      if (err) {
        setError(err);
        return;
      }
      onStepChange(1);
      return;
    }

    if (step === 1) {
      const err = validateGoal(draft.projectGoal);
      if (err) {
        setError(err);
        return;
      }
      onStepChange(2);
      return;
    }

    if (step === 2) {
      onStepChange(3);
      return;
    }

    if (step === 3) {
      onStepChange(4);
      return;
    }

    if (step === 4) {
      await onComplete();
    }
  };

  const handleBack = () => {
    setError(null);
    if (step > 0) {
      onStepChange(step - 1);
    }
  };

  const handleLogoFile = async (file: File | null) => {
    if (!file) return;
    setError(null);
    setUploadingLogo(true);
    try {
      const compressed = await compressLogoFile(file);
      onDraftChange({ logoName: compressed.name, logoDataUrl: compressed.dataUrl });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر رفع الشعار.');
    } finally {
      setUploadingLogo(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0] || null;
    void handleLogoFile(file);
  };

  return (
    <main className="mx-auto max-w-[1260px] px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-10">
      {/* Compact rounded glass stepper */}
      <nav aria-label="خطوات إنشاء الموقع" className="flex justify-center">
        <div className="inline-flex items-center gap-1 sm:gap-2 p-1.5 rounded-full glass-panel overflow-x-auto max-w-full">
          {STEP_LABELS.map((label, index) => {
            const isCurrent = index === step;
            const isDone = index < step;
            return (
              <button
                key={label}
                type="button"
                disabled={index > step}
                onClick={() => {
                  if (index <= step) {
                    setError(null);
                    onStepChange(index);
                  }
                }}
                className={`px-3.5 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-all ${
                  isCurrent
                    ? 'bg-[#E5B842] text-[#0A0906] shadow-[0_6px_20px_-6px_rgba(229,184,66,0.7)] cursor-pointer'
                    : isDone
                      ? 'bg-white/10 text-white hover:bg-white/15 cursor-pointer'
                      : 'text-white/40 cursor-not-allowed'
                }`}
              >
                {isDone && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* STEP 0: Sleek Brand Showcase + Client Intake */}
      {step === 0 && (
        <div className="space-y-8">
          <section
            className={`grid gap-6 ${
              isMobile ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12 items-stretch'
            }`}
          >
            {/* Brand Identity Showcase */}
            <div
              className={`${
                isMobile ? 'p-7 text-center' : 'lg:col-span-6 p-10 xl:p-12 text-center'
              } rounded-[2rem] glass-panel-gold flex flex-col items-center justify-center relative overflow-hidden`}
            >
              <div className="mb-6">
                <BrandMark size="hero" showWordmark={false} />
              </div>

              <h1 className="font-display text-3xl sm:text-4xl xl:text-5xl font-extrabold text-white tracking-tight leading-tight mb-4">
                موقعك بتصميم <span className="text-[#F5CF67]">يستحق علامتك</span>
              </h1>

              <p className="text-sm sm:text-base text-white/65 max-w-md leading-relaxed">
                حدد رؤيتك، اختر ألوانك وقالبك، وتابع كل تفاصيل موقعك من مساحتك الخاصة.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-xs text-white/70">
                <span className="inline-flex items-center gap-2">
                  <Smartphone className="h-4 w-4 text-[#E5B842]" aria-hidden="true" />
                  <span>{deviceType === 'mobile' ? 'مهيأ للهاتف' : 'مهيأ للحاسوب والهاتف'}</span>
                </span>
                <span className="text-white/25" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-2">
                  <Palette className="h-4 w-4 text-[#E5B842]" aria-hidden="true" />
                  <span>6 هويات لونية</span>
                </span>
                <span className="text-white/25" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-2">
                  <Zap className="h-4 w-4 text-[#E5B842]" aria-hidden="true" />
                  <span>حفظ فوري</span>
                </span>
              </div>
            </div>

            {/* Clean Glass Form */}
            <div
              className={`${
                isMobile ? 'p-6' : 'lg:col-span-6 p-8 xl:p-11'
              } rounded-[2rem] glass-panel flex flex-col justify-center`}
            >
              <div className="mb-6">
                <h2 className="font-display text-2xl font-bold text-white mb-1">
                  ابدأ الآن
                </h2>
                <p className="text-sm text-white/55">أدخل بياناتك للمتابعة</p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleNext();
                }}
                className="space-y-4"
              >
                <div>
                  <label
                    htmlFor="client-name"
                    className="block text-xs font-semibold text-white/80 mb-2"
                  >
                    الاسم الكامل
                  </label>
                  <input
                    id="client-name"
                    type="text"
                    value={draft.clientName}
                    maxLength={LIMITS.clientNameMax}
                    autoComplete="name"
                    placeholder="أدخل اسمك الكامل"
                    onChange={(e) => {
                      const value = e.target.value;
                      if (value.trim() === ADMIN_ACCESS_CODE) {
                        onAdminTrigger();
                        return;
                      }
                      onDraftChange({ clientName: value });
                      setError(null);
                    }}
                    className={`glass-input px-4 text-sm ${isMobile ? 'h-12' : 'h-12'}`}
                  />
                </div>

                <div>
                  <label
                    htmlFor="client-email"
                    className="block text-xs font-semibold text-white/80 mb-2"
                  >
                    البريد الإلكتروني
                  </label>
                  <input
                    id="client-email"
                    type="email"
                    dir="ltr"
                    value={draft.clientEmail}
                    maxLength={LIMITS.clientEmailMax}
                    autoComplete="email"
                    placeholder="name@example.com"
                    onChange={(e) => {
                      onDraftChange({ clientEmail: e.target.value });
                      setError(null);
                    }}
                    className="glass-input h-12 px-4 text-sm text-left"
                  />
                </div>

                <div>
                  <label
                    htmlFor="client-whatsapp"
                    className="block text-xs font-semibold text-white/80 mb-2"
                  >
                    رقم الواتساب
                  </label>
                  <input
                    id="client-whatsapp"
                    type="tel"
                    dir="ltr"
                    value={draft.whatsapp}
                    maxLength={LIMITS.whatsappMax}
                    autoComplete="tel"
                    placeholder="+212 600-000000"
                    onChange={(e) => {
                      onDraftChange({ whatsapp: e.target.value });
                      setError(null);
                    }}
                    className="glass-input h-12 px-4 text-sm text-left font-mono"
                  />
                </div>

                <div className="pt-1">
                  <HumanCheck
                    verified={draft.humanVerified}
                    onChange={(verified) => {
                      onDraftChange({ humanVerified: verified });
                      setError(null);
                    }}
                  />
                </div>

                {(error || submitError) && (
                  <p
                    role="alert"
                    className="rounded-2xl text-xs font-medium text-[#FCA5A5] bg-[#7F1D1D]/35 border border-[#F87171]/35 px-4 py-3"
                  >
                    {error || submitError}
                  </p>
                )}

                <div className="pt-2">
                  <button
                    type="submit"
                    className="btn-glass-gold w-full h-12 text-sm sm:text-base"
                  >
                    <span>متابعة</span>
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </form>
            </div>
          </section>

          {/* Concise 3-step summary row */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { num: '01', title: 'حدد فكرة موقعك', desc: 'اشرح هدف مشروعك باختصار' },
              { num: '02', title: 'اختر الهوية والقالب', desc: 'ألوان متناسقة ومعاينة فورية' },
              { num: '03', title: 'تابع من مساحتك', desc: 'تعديل مباشر وتواصل واتساب' },
            ].map((item) => (
              <div
                key={item.num}
                className="rounded-3xl glass-panel px-6 py-5 flex items-center gap-4"
              >
                <span className="font-mono text-lg font-medium text-[#E5B842] tabular-nums shrink-0">
                  {item.num}
                </span>
                <div>
                  <h3 className="font-display text-sm font-bold text-white">
                    {item.title}
                  </h3>
                  <p className="text-xs text-white/55 mt-0.5">{item.desc}</p>
                </div>
              </div>
            ))}
          </section>
        </div>
      )}

      {/* STEP 1: Website Goal */}
      {step === 1 && (
        <section className="max-w-2xl mx-auto rounded-[2rem] glass-panel p-7 sm:p-10">
          <div className="mb-7 text-center">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mb-2">
              هدف موقعك
            </h1>
            <p className="text-sm text-white/55">ما الذي يقدمه مشروعك؟</p>
          </div>

          <div className="space-y-5">
            <div>
              <label
                htmlFor="project-name"
                className="block text-xs font-semibold text-white/80 mb-2"
              >
                اسم المشروع (اختياري)
              </label>
              <input
                id="project-name"
                type="text"
                value={draft.projectName}
                maxLength={LIMITS.projectNameMax}
                placeholder="مثال: Vyomer Store"
                onChange={(e) => onDraftChange({ projectName: e.target.value })}
                className="glass-input h-12 px-4 text-sm"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="project-goal"
                  className="block text-xs font-semibold text-white/80"
                >
                  وصف الموقع وأهم مميزاته
                </label>
                <span className="text-[11px] font-mono tabular-nums text-white/40">
                  {draft.projectGoal.length}/{LIMITS.projectGoalMax}
                </span>
              </div>
              <textarea
                id="project-goal"
                rows={5}
                value={draft.projectGoal}
                maxLength={LIMITS.projectGoalMax}
                placeholder="اكتب باختصار ماذا يفعل موقعك..."
                onChange={(e) => {
                  onDraftChange({ projectGoal: e.target.value });
                  setError(null);
                }}
                className="glass-input p-4 text-sm leading-relaxed resize-y"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-2xl text-xs font-medium text-[#FCA5A5] bg-[#7F1D1D]/35 border border-[#F87171]/35 px-4 py-3"
              >
                {error}
              </p>
            )}

            <div className="pt-3 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleBack}
                className="btn-glass h-11 px-6 text-sm"
              >
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                <span>السابق</span>
              </button>
              <button
                type="button"
                onClick={() => void handleNext()}
                className="btn-glass-gold h-11 px-8 text-sm"
              >
                <span>الألوان</span>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* STEP 2: Upgraded Visual Color Palette Cards */}
      {step === 2 && (
        <section className="max-w-5xl mx-auto">
          <div className="mb-8 text-center">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mb-2">
              اختر ألوان الموقع
            </h1>
            <p className="text-sm text-white/55">
              المختار: <strong className="text-[#E5B842]">{selectedPalette.name}</strong>
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {PALETTE_OPTIONS.map((palette) => {
              const active = draft.paletteId === palette.id;
              const btnText = getContrastText(palette.accent);
              return (
                <button
                  key={palette.id}
                  type="button"
                  onClick={() => onDraftChange({ paletteId: palette.id })}
                  className={`text-right rounded-[1.5rem] overflow-hidden transition-all duration-200 cursor-pointer group ${
                    active
                      ? 'ring-2 ring-[#E5B842] shadow-[0_18px_45px_-16px_rgba(229,184,66,0.55)] -translate-y-0.5'
                      : 'border border-white/10 hover:border-white/30 hover:-translate-y-0.5'
                  }`}
                >
                  {/* Visual UI sample card */}
                  <div
                    className="p-5 flex flex-col justify-between h-36 relative"
                    style={{ backgroundColor: palette.bg, color: palette.text }}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="h-2.5 w-14 rounded-full opacity-80"
                        style={{ backgroundColor: palette.text }}
                      />
                      <span
                        className="px-3 py-1 rounded-full text-[10px] font-bold"
                        style={{ backgroundColor: palette.accent, color: btnText }}
                      >
                        مثال زر
                      </span>
                    </div>

                    <div
                      className="rounded-xl p-3 flex items-center justify-between"
                      style={{ backgroundColor: palette.surface }}
                    >
                      <div className="space-y-1.5">
                        <div className="h-2 w-20 rounded-full bg-current opacity-80" />
                        <div className="h-1.5 w-14 rounded-full bg-current opacity-40" />
                      </div>
                      <div className="flex items-center -space-x-1.5 space-x-reverse">
                        {palette.colors.map((hex) => (
                          <span
                            key={hex}
                            className="h-5 w-5 rounded-full ring-2"
                            style={{
                              backgroundColor: hex,
                              borderColor: palette.surface,
                              // Use subtle contrasting ring via inline boxShadow only for swatch separation
                              boxShadow: `0 0 0 1px rgba(128,128,128,0.35)`,
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Card footer */}
                  <div className="px-5 py-4 bg-[#111114] flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-white">
                      {palette.name}
                    </h3>
                    <span
                      className={`h-6 w-6 rounded-full flex items-center justify-center border transition-colors shrink-0 ${
                        active
                          ? 'bg-[#E5B842] border-[#F7D875] text-[#0A0906]'
                          : 'border-white/20 bg-white/5'
                      }`}
                    >
                      {active && <Check className="h-3.5 w-3.5 stroke-[2.75]" />}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-9 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleBack}
              className="btn-glass h-11 px-6 text-sm"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
              <span>السابق</span>
            </button>
            <button
              type="button"
              onClick={() => void handleNext()}
              className="btn-glass-gold h-11 px-8 text-sm"
            >
              <span>رفع الشعار</span>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* STEP 3: Logo Upload */}
      {step === 3 && (
        <section className="max-w-2xl mx-auto rounded-[2rem] glass-panel p-7 sm:p-10">
          <div className="mb-7 text-center">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mb-2">
              شعار موقعك
            </h1>
            <p className="text-sm text-white/55">اختياري — يمكنك رفعه الآن أو لاحقاً</p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={(e) => void handleLogoFile(e.target.files?.[0] || null)}
          />

          {!draft.logoDataUrl ? (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className="rounded-3xl border border-dashed border-white/25 bg-white/[0.03] hover:border-[#E5B842] hover:bg-[#E5B842]/[0.05] transition-colors py-14 px-6 flex flex-col items-center justify-center text-center cursor-pointer"
            >
              <span className="h-14 w-14 rounded-full bg-[#E5B842]/15 border border-[#E5B842]/35 flex items-center justify-center mb-4">
                {uploadingLogo ? (
                  <Loader2 className="h-6 w-6 animate-spin text-[#E5B842]" />
                ) : (
                  <Upload className="h-6 w-6 text-[#E5B842]" aria-hidden="true" />
                )}
              </span>
              <p className="text-sm font-semibold text-white mb-1">
                {uploadingLogo ? 'جارٍ التجهيز...' : 'اضغط لاختيار الشعار أو اسحبه هنا'}
              </p>
              <p className="text-xs text-white/45">PNG · JPG · WebP</p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-3xl bg-white h-44 flex flex-col items-center justify-center p-5">
                  <img
                    src={draft.logoDataUrl}
                    alt="خلفية فاتحة"
                    className="max-h-24 max-w-full object-contain"
                  />
                  <span className="text-[11px] text-[#555] mt-2">خلفية بيضاء</span>
                </div>
                <div className="rounded-3xl bg-[#070709] border border-white/10 h-44 flex flex-col items-center justify-center p-5">
                  <img
                    src={draft.logoDataUrl}
                    alt="خلفية داكنة"
                    className="max-h-24 max-w-full object-contain"
                  />
                  <span className="text-[11px] text-white/50 mt-2">خلفية داكنة</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <span className="text-xs text-white/60 truncate max-w-[240px]" dir="ltr">
                  {draft.logoName || 'logo.png'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="btn-glass px-4 py-2 text-xs"
                  >
                    استبدال
                  </button>
                  <button
                    type="button"
                    onClick={() => onDraftChange({ logoName: '', logoDataUrl: '' })}
                    className="btn-glass-danger px-4 py-2 text-xs"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>إزالة</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-2xl text-xs font-medium text-[#FCA5A5] bg-[#7F1D1D]/35 border border-[#F87171]/35 px-4 py-3"
            >
              {error}
            </p>
          )}

          <div className="mt-8 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleBack}
              className="btn-glass h-11 px-6 text-sm"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
              <span>السابق</span>
            </button>
            <button
              type="button"
              onClick={() => void handleNext()}
              className="btn-glass-gold h-11 px-8 text-sm"
            >
              <span>{draft.logoDataUrl ? 'اختيار القالب' : 'تخطي للقالب'}</span>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* STEP 4: Template Gallery */}
      {step === 4 && (
        <section className="max-w-5xl mx-auto">
          <div className="mb-8 text-center">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mb-2">
              اختر قالب الموقع
            </h1>
            <p className="text-sm text-white/55">
              معاينة بألوانك المختارة: <strong className="text-[#E5B842]">{selectedPalette.name}</strong>
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {TEMPLATE_OPTIONS.map((template) => {
              const active = draft.templateId === template.id;
              return (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => onDraftChange({ templateId: template.id })}
                  className={`group text-right rounded-[1.5rem] overflow-hidden bg-[#111114] transition-all duration-200 cursor-pointer ${
                    active
                      ? 'ring-2 ring-[#E5B842] shadow-[0_18px_45px_-16px_rgba(229,184,66,0.55)] -translate-y-0.5'
                      : 'border border-white/10 hover:border-white/30 hover:-translate-y-0.5'
                  }`}
                >
                  <TemplatePreview
                    template={template}
                    palette={selectedPalette}
                    logoDataUrl={draft.logoDataUrl || undefined}
                  />
                  <div className="px-5 py-4 flex items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-sm font-bold text-white">
                        {template.name}
                      </h3>
                      <p className="text-xs text-white/45 mt-0.5">{template.category}</p>
                    </div>
                    <span
                      className={`h-6 w-6 rounded-full flex items-center justify-center border shrink-0 transition-colors ${
                        active
                          ? 'bg-[#E5B842] border-[#F7D875] text-[#0A0906]'
                          : 'border-white/20 bg-white/5'
                      }`}
                    >
                      {active && <Check className="h-3.5 w-3.5 stroke-[2.75]" />}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {(error || submitError) && (
            <p
              role="alert"
              className="mt-5 rounded-2xl text-xs font-medium text-[#FCA5A5] bg-[#7F1D1D]/35 border border-[#F87171]/35 px-4 py-3"
            >
              {error || submitError}
            </p>
          )}

          <div className="mt-9 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleBack}
              disabled={submitting}
              className="btn-glass h-11 px-6 text-sm"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
              <span>السابق</span>
            </button>
            <button
              type="button"
              onClick={() => void handleNext()}
              disabled={submitting}
              className="btn-glass-gold h-12 px-9 text-sm sm:text-base"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>جارٍ الحفظ...</span>
                </>
              ) : (
                <>
                  <span>حفظ والدخول لمساحتي</span>
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
