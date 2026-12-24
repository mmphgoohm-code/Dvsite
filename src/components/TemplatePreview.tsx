import { getContrastText } from '../lib/catalog';
import type { PaletteOption, TemplateOption } from '../types/project';

interface TemplatePreviewProps {
  template: TemplateOption;
  palette: PaletteOption;
  logoDataUrl?: string;
  projectTitle?: string;
  projectGoal?: string;
  mode?: 'card' | 'live';
}

export function TemplatePreview({
  template,
  palette,
  logoDataUrl,
  projectTitle,
  projectGoal,
  mode = 'card',
}: TemplatePreviewProps) {
  const accentText = getContrastText(palette.accent);
  const isLive = mode === 'live';

  return (
    <div
      className={`w-full overflow-hidden flex flex-col select-none transition-colors duration-300 ${
        isLive ? 'rounded-2xl border border-white/10 min-h-[290px] sm:min-h-[340px]' : 'aspect-[16/11]'
      }`}
      style={{ backgroundColor: palette.bg, color: palette.text }}
    >
      {/* Sleek mini browser chrome */}
      <div
        className="flex items-center justify-between gap-2 px-3.5 py-2 border-b"
        style={{
          backgroundColor: palette.surface,
          borderColor: 'rgba(128,128,128,0.18)',
        }}
      >
        <div className="flex items-center gap-1.5" dir="ltr">
          <span className="h-2 w-2 rounded-full bg-current opacity-25" />
          <span className="h-2 w-2 rounded-full bg-current opacity-25" />
          <span className="h-2 w-2 rounded-full opacity-80" style={{ backgroundColor: palette.accent }} />
        </div>
        {isLive && (
          <span
            className="text-[10px] font-mono opacity-55 truncate max-w-[180px]"
            dir="ltr"
          >
            {template.id}.vyomer.site
          </span>
        )}
        <span className="h-2 w-10 rounded-full bg-current opacity-15" />
      </div>

      {/* Mini navbar inside preview */}
      <div
        className={`flex items-center justify-between gap-2 border-b ${
          isLive ? 'px-5 py-3' : 'px-3.5 py-2'
        }`}
        style={{ borderColor: 'rgba(128,128,128,0.12)' }}
      >
        <div className="flex items-center gap-2 min-w-0">
          {logoDataUrl ? (
            <img
              src={logoDataUrl}
              alt=""
              className={`${isLive ? 'h-6 w-6' : 'h-4 w-4'} rounded-full object-contain shrink-0`}
              referrerPolicy="no-referrer"
            />
          ) : (
            <span
              className={`${isLive ? 'h-5 w-5' : 'h-3 w-3'} rounded-full shrink-0`}
              style={{ backgroundColor: palette.accent }}
            />
          )}
          {isLive ? (
            <span className="text-xs font-bold truncate">
              {projectTitle || template.name}
            </span>
          ) : (
            <span className="h-2 w-10 rounded-full bg-current opacity-70" />
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="h-1.5 w-6 rounded-full bg-current opacity-30 hidden sm:inline-block" />
          <span
            className={`${isLive ? 'px-3 py-1 text-[10px] font-bold' : 'h-3.5 w-8'} rounded-full inline-flex items-center justify-center`}
            style={{ backgroundColor: palette.accent, color: accentText }}
          >
            {isLive ? 'ابدأ الآن' : ''}
          </span>
        </div>
      </div>

      {/* Distinct structural layouts */}
      <div className={`flex-1 flex flex-col ${isLive ? 'p-5 sm:p-7 gap-4' : 'p-3.5 gap-2.5'}`}>
        {template.id === 'editorial-commerce' && (
          <>
            <div className="grid grid-cols-12 gap-2.5 flex-1 items-stretch">
              <div
                className="col-span-7 rounded-xl p-3 flex flex-col justify-end gap-1.5"
                style={{ backgroundColor: palette.surface }}
              >
                {isLive ? (
                  <>
                    <h4 className="font-display text-base sm:text-lg font-bold leading-snug line-clamp-2">
                      {projectTitle || 'متجرك الإلكتروني الفاخر'}
                    </h4>
                    <p className="text-[11px] opacity-65 line-clamp-2">
                      {projectGoal}
                    </p>
                  </>
                ) : (
                  <>
                    <div className="h-2 w-3/4 rounded-full bg-current opacity-75" />
                    <div className="h-1.5 w-1/2 rounded-full bg-current opacity-35" />
                  </>
                )}
                <span
                  className={`${isLive ? 'px-3 py-1 text-[10px] font-bold mt-1' : 'h-3 w-10'} rounded-full self-start`}
                  style={{ backgroundColor: palette.accent, color: accentText }}
                >
                  {isLive ? 'تسوق الآن' : ''}
                </span>
              </div>
              <div className="col-span-5 grid grid-rows-2 gap-2">
                <div className="rounded-xl" style={{ backgroundColor: palette.surface }} />
                <div className="rounded-xl opacity-85" style={{ backgroundColor: palette.accent }} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className={`${isLive ? 'h-12' : 'h-5'} rounded-lg`}
                  style={{ backgroundColor: palette.surface }}
                />
              ))}
            </div>
          </>
        )}

        {template.id === 'corporate-grid' && (
          <div className="flex-1 flex flex-col justify-between gap-2.5">
            <div className="space-y-1.5">
              {isLive ? (
                <>
                  <h4 className="font-display text-lg font-bold leading-snug">
                    {projectTitle || 'حضور مؤسسي احترافي'}
                  </h4>
                  <p className="text-[11px] opacity-65 line-clamp-2 max-w-md">
                    {projectGoal}
                  </p>
                </>
              ) : (
                <>
                  <div className="h-2.5 w-2/3 rounded-full bg-current opacity-80" />
                  <div className="h-1.5 w-4/5 rounded-full bg-current opacity-30" />
                </>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2 flex-1">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="rounded-xl p-2.5 flex flex-col justify-between"
                  style={{ backgroundColor: palette.surface }}
                >
                  <span
                    className={`${isLive ? 'h-6 w-6' : 'h-3 w-3'} rounded-full`}
                    style={{ backgroundColor: palette.accent }}
                  />
                  <div className="space-y-1">
                    <div className="h-1.5 w-3/4 rounded-full bg-current opacity-55" />
                    <div className="h-1.5 w-1/2 rounded-full bg-current opacity-25" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {template.id === 'minimal-portfolio' && (
          <div className="grid grid-cols-12 gap-2.5 flex-1 items-stretch">
            <div className="col-span-5 flex flex-col justify-center gap-2">
              {isLive ? (
                <>
                  <h4 className="font-display text-base font-bold leading-snug">
                    {projectTitle || 'معرض الأعمال'}
                  </h4>
                  <p className="text-[10px] opacity-65 line-clamp-3">{projectGoal}</p>
                </>
              ) : (
                <>
                  <div className="h-2.5 w-full rounded-full bg-current opacity-80" />
                  <div className="h-2.5 w-2/3 rounded-full bg-current opacity-80" />
                </>
              )}
              <span
                className={`${isLive ? 'px-3 py-1 text-[10px] font-bold' : 'h-3.5 w-12'} rounded-full self-start`}
                style={{ backgroundColor: palette.accent, color: accentText }}
              >
                {isLive ? 'تواصل' : ''}
              </span>
            </div>
            <div className="col-span-7 grid grid-cols-2 gap-2">
              <div className="rounded-xl" style={{ backgroundColor: palette.surface }} />
              <div className="rounded-xl opacity-85" style={{ backgroundColor: palette.accent }} />
              <div className="col-span-2 rounded-xl" style={{ backgroundColor: palette.surface }} />
            </div>
          </div>
        )}

        {template.id === 'saas-showcase' && (
          <div className="flex-1 flex flex-col gap-2.5">
            <div className="text-center flex flex-col items-center gap-1.5">
              {isLive ? (
                <>
                  <h4 className="font-display text-base font-bold">
                    {projectTitle || 'منصتك الرقمية'}
                  </h4>
                  <p className="text-[10px] opacity-65 line-clamp-1 max-w-sm">
                    {projectGoal}
                  </p>
                </>
              ) : (
                <>
                  <div className="h-2.5 w-28 rounded-full bg-current opacity-80" />
                  <div className="h-1.5 w-36 rounded-full bg-current opacity-30" />
                </>
              )}
            </div>
            <div
              className="flex-1 rounded-xl p-2.5 grid grid-cols-3 gap-2"
              style={{ backgroundColor: palette.surface }}
            >
              <div className="col-span-2 flex flex-col gap-2">
                <div className="flex-1 rounded-lg bg-current opacity-10" />
                <div className="h-1/3 flex gap-2">
                  <div className="flex-1 rounded-lg" style={{ backgroundColor: palette.accent }} />
                  <div className="flex-1 rounded-lg bg-current opacity-15" />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <div className="h-4 rounded-md bg-current opacity-20" />
                <div className="h-4 rounded-md bg-current opacity-15" />
                <div className="flex-1 rounded-md bg-current opacity-10" />
              </div>
            </div>
          </div>
        )}

        {template.id === 'landing-funnel' && (
          <div className="flex-1 flex flex-col justify-between gap-2.5">
            <div
              className="rounded-xl p-4 flex flex-col items-center text-center gap-1.5 flex-1 justify-center"
              style={{ backgroundColor: palette.surface }}
            >
              {isLive ? (
                <>
                  <h4 className="font-display text-lg font-bold">
                    {projectTitle || 'صفحة مبيعات مركزة'}
                  </h4>
                  <p className="text-[11px] opacity-65 line-clamp-2 max-w-sm">
                    {projectGoal}
                  </p>
                </>
              ) : (
                <>
                  <div className="h-2.5 w-2/3 rounded-full bg-current opacity-80" />
                  <div className="h-1.5 w-1/2 rounded-full bg-current opacity-35" />
                </>
              )}
              <span
                className={`${isLive ? 'px-4 py-1.5 text-[10px] font-bold mt-1' : 'h-4 w-16'} rounded-full`}
                style={{ backgroundColor: palette.accent, color: accentText }}
              >
                {isLive ? 'اطلب الآن' : ''}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 h-8">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="rounded-lg flex items-center justify-center"
                  style={{ backgroundColor: palette.surface }}
                >
                  <span className="h-1.5 w-8 rounded-full" style={{ backgroundColor: palette.accent }} />
                </div>
              ))}
            </div>
          </div>
        )}

        {template.id === 'booking-studio' && (
          <div className="grid grid-cols-12 gap-2.5 flex-1 items-stretch">
            <div className="col-span-7 flex flex-col gap-2">
              {isLive ? (
                <h4 className="font-display text-sm font-bold truncate">
                  {projectTitle || 'حجز المواعيد'}
                </h4>
              ) : (
                <div className="h-2.5 w-24 rounded-full bg-current opacity-80" />
              )}
              <div
                className="flex-1 rounded-xl p-2 grid grid-cols-4 gap-1.5"
                style={{ backgroundColor: palette.surface }}
              >
                {Array.from({ length: 12 }).map((_, i) => (
                  <span
                    key={i}
                    className="rounded-md bg-current/10"
                    style={i === 5 || i === 9 ? { backgroundColor: palette.accent, opacity: 1 } : undefined}
                  />
                ))}
              </div>
            </div>
            <div
              className="col-span-5 rounded-xl p-2.5 flex flex-col justify-between"
              style={{ backgroundColor: palette.surface }}
            >
              <div className="space-y-1.5">
                <div className="h-2 rounded-full bg-current opacity-20" />
                <div className="h-2 rounded-full bg-current opacity-20" />
                <div className="h-2 w-2/3 rounded-full bg-current opacity-20" />
              </div>
              <span
                className={`${isLive ? 'py-1.5 text-[10px] font-bold text-center' : 'h-4'} w-full rounded-full`}
                style={{ backgroundColor: palette.accent, color: accentText }}
              >
                {isLive ? 'تأكيد الحجز' : ''}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
