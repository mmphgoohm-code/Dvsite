import { useEffect, useState } from 'react';
import type { DeviceType } from '../types/project';

// Regex constants mirrored from firebase-blueprint.json & firestore.rules
export const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const WHATSAPP_REGEX = /^\+?[0-9\s\-]{7,24}$/;
export const SAFE_ID_REGEX = /^[a-zA-Z0-9_\-]+$/;

export const LIMITS = {
  clientNameMin: 2,
  clientNameMax: 100,
  clientEmailMax: 150,
  whatsappMax: 24,
  projectNameMax: 120,
  projectGoalMin: 8,
  projectGoalMax: 1500,
  logoNameMax: 120,
  logoDataUrlMax: 180000,
  extraNotesMax: 2000,
  authorNameMin: 2,
  authorNameMax: 80,
  projectTitleMax: 100,
  commentMin: 3,
  commentMax: 600,
} as const;

const SESSION_KEY = 'nasaq_client_session_id';
const LOCAL_REQUESTS_KEY = 'nasaq_client_requests_v1';

export function detectDeviceType(): DeviceType {
  if (typeof window === 'undefined') return 'desktop';
  const width = window.innerWidth;
  const ua = navigator.userAgent || '';
  const mobileUa = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const coarsePointer =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  return width < 768 || (mobileUa && width < 1024) || (coarsePointer && width < 900)
    ? 'mobile'
    : 'desktop';
}

export function useDeviceType(): DeviceType {
  const [device, setDevice] = useState<DeviceType>(() => detectDeviceType());

  useEffect(() => {
    const handleResize = () => {
      setDevice(detectDeviceType());
    };
    handleResize();
    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return device;
}

export function createSafeId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now()}${Math.floor(Math.random() * 1e6)}`;
  return `${prefix}_${rand}`.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 80);
}

export function getOrCreateClientSessionId(): string {
  try {
    const existing = localStorage.getItem(SESSION_KEY);
    if (existing && SAFE_ID_REGEX.test(existing) && existing.length <= 80) {
      return existing;
    }
    const created = createSafeId('cli');
    localStorage.setItem(SESSION_KEY, created);
    return created;
  } catch {
    return createSafeId('cli');
  }
}

export function readLocalRequests<T>(): T[] {
  try {
    const raw = localStorage.getItem(LOCAL_REQUESTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalRequests<T>(items: T[]): void {
  try {
    localStorage.setItem(LOCAL_REQUESTS_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function validateStepOne(params: {
  name: string;
  email: string;
  whatsapp: string;
  humanVerified: boolean;
}): string | null {
  const name = params.name.trim();
  const email = params.email.trim();
  const whatsapp = params.whatsapp.trim();

  if (name.length < LIMITS.clientNameMin || name.length > LIMITS.clientNameMax) {
    return 'أدخل الاسم الكامل بشكل صحيح (حرفان على الأقل).';
  }
  if (!EMAIL_REGEX.test(email) || email.length > LIMITS.clientEmailMax) {
    return 'أدخل بريداً إلكترونياً صالحاً.';
  }
  if (!WHATSAPP_REGEX.test(whatsapp) || whatsapp.length > LIMITS.whatsappMax) {
    return 'أدخل رقم واتساب صحيحاً بالأرقام فقط.';
  }
  if (!params.humanVerified) {
    return 'يرجى تأكيد خانة التحقق البشري أولاً.';
  }
  return null;
}

export function validateGoal(goal: string): string | null {
  const trimmed = goal.trim();
  if (trimmed.length < LIMITS.projectGoalMin) {
    return 'اشرح هدف موقعك بإيجاز (8 أحرف على الأقل).';
  }
  if (trimmed.length > LIMITS.projectGoalMax) {
    return 'تجاوز الوصف الحد المسموح به (1500 حرف).';
  }
  return null;
}

export async function compressLogoFile(file: File): Promise<{ name: string; dataUrl: string }> {
  if (!file.type.startsWith('image/')) {
    throw new Error('يرجى اختيار ملف صورة صالح (PNG أو JPG أو WebP).');
  }
  if (file.size > 6 * 1024 * 1024) {
    throw new Error('حجم الصورة كبير جداً. الحد الأقصى 6 ميجابايت.');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الشعار.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('تعذر معالجة الصورة المرفوعة.'));
    el.src = rawDataUrl;
  });

  const maxSide = 320;
  const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
  const targetW = Math.max(1, Math.round(img.width * scale));
  const targetH = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('المتصفح لا يدعم ضغط الصورة حالياً.');
  }
  ctx.clearRect(0, 0, targetW, targetH);
  ctx.drawImage(img, 0, 0, targetW, targetH);

  let output = canvas.toDataURL('image/webp', 0.86);
  if (output.length > LIMITS.logoDataUrlMax || !output.startsWith('data:image/webp;base64,')) {
    output = canvas.toDataURL('image/png');
  }
  if (output.length > LIMITS.logoDataUrlMax) {
    output = canvas.toDataURL('image/jpeg', 0.72);
  }
  if (output.length > LIMITS.logoDataUrlMax) {
    const smallCanvas = document.createElement('canvas');
    const factor = 0.6;
    smallCanvas.width = Math.max(1, Math.round(targetW * factor));
    smallCanvas.height = Math.max(1, Math.round(targetH * factor));
    const smallCtx = smallCanvas.getContext('2d');
    if (smallCtx) {
      smallCtx.drawImage(img, 0, 0, smallCanvas.width, smallCanvas.height);
      output = smallCanvas.toDataURL('image/jpeg', 0.7);
    }
  }
  if (output.length > LIMITS.logoDataUrlMax) {
    throw new Error('تعذر تصغير الشعار للحد المناسب للحفظ السحابي.');
  }

  return {
    name: file.name.slice(0, LIMITS.logoNameMax),
    dataUrl: output,
  };
}

export function formatArabicDate(ms: number): string {
  if (!ms || Number.isNaN(ms)) return '—';
  try {
    return new Intl.DateTimeFormat('ar-MA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(ms));
  } catch {
    return new Date(ms).toLocaleDateString();
  }
}

export function formatArabicDateTime(ms: number): string {
  if (!ms || Number.isNaN(ms)) return '—';
  try {
    return new Intl.DateTimeFormat('ar-MA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return new Date(ms).toLocaleString();
  }
}

export function cleanWhatsappForHref(raw: string): string {
  return raw.replace(/[^0-9]/g, '');
}
