import type { BrandId } from '../types';

export interface BrandMeta {
  id: BrandId;
  bn: string;
  en: string;
  bg: string;
  fg: string;
  accent?: string;
}

export const BD_BRANDS: BrandMeta[] = [
  { id: 'local', bn: 'খোলা / নিজস্ব', en: 'Local / Loose', bg: '#E6F4EC', fg: '#0B6B46' },
  { id: 'pran', bn: 'প্রাণ', en: 'PRAN', bg: '#E21B22', fg: '#FFFFFF', accent: '#FFD200' },
  { id: 'radhuni', bn: 'রাঁধুনী (স্কয়ার)', en: 'Radhuni', bg: '#0E6B3A', fg: '#FFFFFF', accent: '#F4C430' },
  { id: 'aci_pure', bn: 'এসিআই পিওর', en: 'ACI Pure', bg: '#0056A3', fg: '#FFFFFF', accent: '#7CC6FE' },
  { id: 'fresh', bn: 'ফ্রেশ', en: 'Fresh', bg: '#008C45', fg: '#FFFFFF', accent: '#E31E24' },
  { id: 'teer', bn: 'তীর', en: 'Teer', bg: '#1D3557', fg: '#FFFFFF', accent: '#F4A261' },
  { id: 'rupchanda', bn: 'রূপচাঁদা', en: 'Rupchanda', bg: '#F2B705', fg: '#6E1414', accent: '#C8102E' },
  { id: 'aarong', bn: 'আড়ং ডেইরি', en: 'Aarong Dairy', bg: '#0B7A75', fg: '#FFFFFF', accent: '#F6E05E' },
  { id: 'ispahani', bn: 'ইস্পাহানি', en: 'Ispahani', bg: '#0F4C3A', fg: '#FFFFFF', accent: '#E9C46A' },
  { id: 'bashundhara', bn: 'বসুন্ধরা', en: 'Bashundhara', bg: '#C62828', fg: '#FFFFFF', accent: '#1565C0' },
  { id: 'olympic', bn: 'অলিম্পিক', en: 'Olympic', bg: '#1B4F9C', fg: '#FFFFFF', accent: '#F9A825' },
  { id: 'marks', bn: 'মার্কস', en: 'Marks', bg: '#003F88', fg: '#FFFFFF', accent: '#FFCA3A' },
  { id: 'diploma', bn: 'ডিপ্লোমা', en: 'Diploma', bg: '#B71C1C', fg: '#FFFFFF', accent: '#FFF176' },
  { id: 'dano', bn: 'ডানো', en: 'Dano', bg: '#0D47A1', fg: '#FFFFFF', accent: '#E53935' },
  { id: 'maggi', bn: 'ম্যাগি', en: 'Maggi', bg: '#FFCE00', fg: '#D62828', accent: '#D62828' },
  { id: 'unilever', bn: 'ইউনিলিভার', en: 'Unilever', bg: '#005EFF', fg: '#FFFFFF', accent: '#90CAF9' },
];

export function getBrandMeta(id?: BrandId): BrandMeta {
  return BD_BRANDS.find((b) => b.id === id) ?? BD_BRANDS[0];
}
