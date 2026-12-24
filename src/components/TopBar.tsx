import { BrandMark } from './BrandMark';
import { buildWhatsappHref, DEVELOPER_WHATSAPP_DISPLAY } from '../lib/catalog';

export type AppView = 'wizard' | 'dashboard' | 'comments' | 'admin';

interface TopBarProps {
  view: AppView;
  hasSavedRequests: boolean;
  onNavigate: (view: AppView) => void;
  onStartNew: () => void;
}

export function TopBar({ view, hasSavedRequests, onNavigate, onStartNew }: TopBarProps) {
  const whatsappHref = buildWhatsappHref('السلام عليكم، أود الاستفسار عن تصميم موقع عبر Vyomer site.');

  return (
    <header className="sticky top-0 z-40 px-3 sm:px-6 pt-3">
      <div className="mx-auto max-w-[1260px] h-16 px-4 sm:px-5 rounded-full glass-panel flex items-center justify-between gap-6">
        <BrandMark
          size="sm"
          onClick={() => onNavigate(hasSavedRequests ? 'dashboard' : 'wizard')}
        />

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-white/70">
          <button
            type="button"
            onClick={() => onNavigate('wizard')}
            className={`whitespace-nowrap shrink-0 cursor-pointer pb-0.5 transition-colors border-b ${
              view === 'wizard'
                ? 'border-[#E5B842] text-white'
                : 'border-transparent hover:text-white'
            }`}
          >
            طلب موقع
          </button>

          {hasSavedRequests && (
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className={`whitespace-nowrap shrink-0 cursor-pointer pb-0.5 transition-colors border-b ${
                view === 'dashboard'
                  ? 'border-[#E5B842] text-white'
                  : 'border-transparent hover:text-white'
              }`}
            >
              مساحتي
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigate('comments')}
            className={`whitespace-nowrap shrink-0 cursor-pointer pb-0.5 transition-colors border-b ${
              view === 'comments'
                ? 'border-[#E5B842] text-white'
                : 'border-transparent hover:text-white'
            }`}
          >
            التعليقات
          </button>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="whitespace-nowrap shrink-0 pb-0.5 border-b border-transparent hover:text-[#E5B842] transition-colors font-mono text-xs"
            dir="ltr"
          >
            {DEVELOPER_WHATSAPP_DISPLAY}
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          {view === 'admin' ? (
            <button
              type="button"
              onClick={() => onNavigate(hasSavedRequests ? 'dashboard' : 'wizard')}
              className="btn-glass px-4 py-2 text-xs sm:text-sm whitespace-nowrap shrink-0"
            >
              واجهة العملاء
            </button>
          ) : (
            <button
              type="button"
              onClick={onStartNew}
              className="btn-glass-gold px-5 py-2 text-xs sm:text-sm whitespace-nowrap shrink-0"
            >
              مشروع جديد
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
