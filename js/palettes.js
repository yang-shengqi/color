/* oklch-color · palettes.js —— classic 命名空间件（依赖按 <script> 顺序，勿改） */
(function (OK) {
'use strict';
/* js/palettes.js —— 内置精选色库数据（离线、零依赖）：色系 × 色板。可后续替换为完整中式/日式/莫兰迪库 */
const FAM_TABS = [
  { key: 'all', label: '全部' },
  { key: 'green', label: '绿' }, { key: 'cyan', label: '青' }, { key: 'blue', label: '蓝' },
  { key: 'purple', label: '紫' }, { key: 'pink', label: '粉' }, { key: 'red', label: '红' },
  { key: 'orange', label: '橙' }, { key: 'yellow', label: '黄' }, { key: 'neutral', label: '中性' },
];
const SORT_TABS = [
  { key: 'hue', label: '色相' }, { key: 'chroma', label: '彩度' }, { key: 'light', label: '明度' },
];
const PALETTES = {
  green: ['#ECFDF5', '#A7F3D0', '#6EE7B7', '#34D399', '#10B981', '#059669', '#047857', '#065F46', '#064E3B', '#022C22'],
  cyan: ['#ECFEFF', '#A5F3FC', '#67E8F9', '#22D3EE', '#06B6D4', '#0891B2', '#0E7490', '#155E75', '#164E63', '#083344'],
  blue: ['#EFF6FF', '#BFDBFE', '#93C5FD', '#60A5FA', '#3B82F6', '#2563EB', '#1D4ED8', '#1E40AF', '#1E3A8A', '#172554'],
  purple: ['#F5F3FF', '#DDD6FE', '#C4B5FD', '#A78BFA', '#8B5CF6', '#7C3AED', '#6D28D9', '#5B21B6', '#4C1D95', '#2E1065'],
  pink: ['#FDF2F8', '#FBCFE8', '#F9A8D4', '#F472B6', '#EC4899', '#DB2777', '#BE185D', '#9D174D', '#831843', '#500724'],
  red: ['#FEF2F2', '#FECACA', '#FCA5A5', '#F87171', '#EF4444', '#DC2626', '#B91C1C', '#991B1B', '#7F1D1D', '#450A0A'],
  orange: ['#FFF7ED', '#FED7AA', '#FDBA74', '#FB923C', '#F97316', '#EA580C', '#C2410C', '#9A3412', '#7C2D12', '#431407'],
  yellow: ['#FEFCE8', '#FEF08A', '#FDE047', '#FACC15', '#EAB308', '#CA8A04', '#A16207', '#854D0E', '#713F12', '#422006'],
  neutral: ['#F9FAFB', '#F3F4F6', '#E5E7EB', '#D1D5DB', '#9CA3AF', '#6B7280', '#4B5563', '#374151', '#1F2937', '#111827'],
};

OK.palettes = Object.assign(OK.palettes || {}, { FAM_TABS, SORT_TABS, PALETTES });
})(window.OKC = window.OKC || {});
