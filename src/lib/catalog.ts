import type { PaletteOption, RequestStatus, TemplateOption } from '../types/project';

export const ADMIN_ACCESS_CODE = 'Nwgu2008';
export const DEVELOPER_WHATSAPP_DISPLAY = '+212 727-715446';
export const DEVELOPER_WHATSAPP_NUMBER = '212727715446';

// User-provided official Vyomer site logo
export const BRAND_LOGO_URL = '/assets/aistudio/file_00000000f1d491f4b7746a21996bfdfa_7522ae3d.png';

export const PALETTE_OPTIONS: PaletteOption[] = [
  {
    id: 'obsidian-gold',
    name: 'أسود وذهبي فاخر',
    colors: ['#09090B', '#18181B', '#F0C449', '#FFFFFF'],
    bg: '#09090B',
    surface: '#18181B',
    accent: '#F0C449',
    text: '#FFFFFF',
  },
  {
    id: 'ivory-gold',
    name: 'أبيض نقي وذهبي',
    colors: ['#FFFFFF', '#F3F1EA', '#C89B2B', '#111113'],
    bg: '#FFFFFF',
    surface: '#F3F1EA',
    accent: '#C89B2B',
    text: '#111113',
  },
  {
    id: 'royal-yellow',
    name: 'أزرق ليلي وفضي',
    colors: ['#0A1628', '#15253E', '#38BDF8', '#F8FAFC'],
    bg: '#0A1628',
    surface: '#15253E',
    accent: '#38BDF8',
    text: '#F8FAFC',
  },
  {
    id: 'midnight-amber',
    name: 'زمردي داكن وذهبي',
    colors: ['#061F1A', '#0E332C', '#DFB64E', '#F4FBF8'],
    bg: '#061F1A',
    surface: '#0E332C',
    accent: '#DFB64E',
    text: '#F4FBF8',
  },
  {
    id: 'charcoal-cream',
    name: 'عنابي ملكي وعاجي',
    colors: ['#1E0B12', '#33131E', '#E3C16F', '#FAF5F0'],
    bg: '#1E0B12',
    surface: '#33131E',
    accent: '#E3C16F',
    text: '#FAF5F0',
  },
  {
    id: 'graphite-champagne',
    name: 'أبيض عصري وكحلي',
    colors: ['#F8FAFC', '#E9EEF5', '#0F172A', '#E5B842'],
    bg: '#F8FAFC',
    surface: '#E9EEF5',
    accent: '#0F172A',
    text: '#0F172A',
  },
];

export const TEMPLATE_OPTIONS: TemplateOption[] = [
  {
    id: 'editorial-commerce',
    name: 'متجر إلكتروني',
    category: 'تجارة',
  },
  {
    id: 'corporate-grid',
    name: 'موقع شركة',
    category: 'أعمال',
  },
  {
    id: 'minimal-portfolio',
    name: 'معرض أعمال',
    category: 'شخصي',
  },
  {
    id: 'saas-showcase',
    name: 'منصة رقمية',
    category: 'تقنية',
  },
  {
    id: 'landing-funnel',
    name: 'صفحة مبيعات',
    category: 'تسويق',
  },
  {
    id: 'booking-studio',
    name: 'حجز ومواعيد',
    category: 'خدمات',
  },
];

export const STATUS_LABELS: Record<RequestStatus, string> = {
  new: 'جديد',
  reviewing: 'قيد المراجعة',
  in_progress: 'قيد التنفيذ',
  completed: 'مكتمل',
};

export const STATUS_ORDER: RequestStatus[] = ['new', 'reviewing', 'in_progress', 'completed'];

export function getPaletteById(id: string): PaletteOption {
  return PALETTE_OPTIONS.find((item) => item.id === id) || PALETTE_OPTIONS[0];
}

export function getTemplateById(id: string): TemplateOption {
  return TEMPLATE_OPTIONS.find((item) => item.id === id) || TEMPLATE_OPTIONS[0];
}

export function getContrastText(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#0A0A0A';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? '#0A0A0C' : '#FFFFFF';
}

export function buildWhatsappHref(message: string): string {
  return `https://wa.me/${DEVELOPER_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function buildClientBriefMessage(params: {
  clientName: string;
  projectName?: string;
  clientEmail: string;
  whatsapp: string;
  projectGoal: string;
  paletteName: string;
  templateName: string;
  hasLogo: boolean;
  extraNotes?: string;
}): string {
  const lines = [
    'السلام عليكم، أود المتابعة بخصوص طلب تصميم موقع عبر Vyomer site:',
    `الاسم: ${params.clientName}`,
    params.projectName ? `اسم المشروع: ${params.projectName}` : '',
    `البريد الإلكتروني: ${params.clientEmail}`,
    `رقم الواتساب: ${params.whatsapp}`,
    `الألوان: ${params.paletteName}`,
    `القالب: ${params.templateName}`,
    `الشعار: ${params.hasLogo ? 'مرفق في الطلب' : 'غير مرفق بعد'}`,
    `الهدف: ${params.projectGoal}`,
    params.extraNotes ? `تفاصيل إضافية: ${params.extraNotes}` : '',
  ].filter(Boolean);
  return lines.join('\n');
}
