import { useEffect, useState } from 'react';
import { Check, Loader2, ShieldCheck } from 'lucide-react';

interface HumanCheckProps {
  verified: boolean;
  onChange: (verified: boolean) => void;
}

export function HumanCheck({ verified, onChange }: HumanCheckProps) {
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!checking) return;
    const timer = window.setTimeout(() => {
      setChecking(false);
      onChange(true);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [checking, onChange]);

  const handleToggle = () => {
    if (checking) return;
    if (verified) {
      onChange(false);
      return;
    }
    setChecking(true);
  };

  return (
    <div
      className={`rounded-2xl border px-4 py-3 flex items-center justify-between gap-4 backdrop-blur-md transition-colors ${
        verified
          ? 'bg-[#E5B842]/12 border-[#E5B842]/55 text-white'
          : 'bg-white/[0.04] border-white/[0.12] text-white/90 hover:border-white/25'
      }`}
    >
      <button
        type="button"
        onClick={handleToggle}
        role="checkbox"
        aria-checked={verified}
        className="flex items-center gap-3 text-right flex-1 min-h-[30px] cursor-pointer"
      >
        <span
          className={`h-6 w-6 rounded-lg flex items-center justify-center border transition-colors shrink-0 ${
            verified
              ? 'bg-[#E5B842] border-[#F7D875] text-[#0A0906]'
              : checking
                ? 'border-[#E5B842] bg-white/5'
                : 'border-white/30 bg-white/[0.04]'
          }`}
        >
          {checking ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E5B842]" />
          ) : verified ? (
            <Check className="h-4 w-4 stroke-[2.75]" />
          ) : null}
        </span>
        <span className="text-sm font-medium">
          {checking ? 'جارٍ التحقق...' : verified ? 'تم التحقق البشري' : 'أنا لست روبوت'}
        </span>
      </button>

      <ShieldCheck
        className={`h-4 w-4 shrink-0 ${verified ? 'text-[#E5B842]' : 'text-white/40'}`}
        aria-hidden="true"
      />
    </div>
  );
}
