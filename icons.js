// 统一明代织金线描风格 SVG 图标库（严丝合缝，1.5px 统一描边）
const BASE = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"';

export const ICONS = {
  // 顶栏与系统图标
  hourglass: `<svg ${BASE}><path d="M6 3h12M6 21h12M7 3v3a5 5 0 0 0 5 5 5 5 0 0 0 5-5V3M7 21v-3a5 5 0 0 1 5-5 5 5 0 0 1 5 5v3"/><path d="M10 18h4"/></svg>`,
  authority: `<svg ${BASE}><path d="M12 2 5 5v6c0 5 3.1 8.8 7 11 3.9-2.2 7-6 7-11V5l-7-3Z"/><path d="M12 7v6M9.5 10h5"/></svg>`,
  soundOn: `<svg ${BASE}><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>`,
  soundOff: `<svg ${BASE}><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="m16 9 5 6M21 9l-5 6"/></svg>`,
  scroll: `<svg ${BASE}><path d="M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6"/><path d="M6 4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2 2 2 0 0 0 2-2V6a2 2 0 0 0-2-2Z"/><path d="M11 9h5M11 13h4"/></svg>`,
  seal: `<svg ${BASE}><rect x="5" y="13" width="14" height="7" rx="1.5"/><path d="M9 13V8a3 3 0 0 1 6 0v5"/><path d="M4 20h16"/></svg>`,

  // 四大锦衣审讯令图标
  courtesy: `<svg ${BASE}><path d="M12 3c2.5 0 4.5 2 4.5 4.5S14.5 12 12 12 7.5 10 7.5 7.5 9.5 3 12 3Z"/><path d="M5 20c1.4-3.2 4.1-5 7-5s5.6 1.8 7 5"/><path d="M9.5 15.5 12 17l2.5-1.5"/></svg>`,
  present: `<svg ${BASE}><path d="M4 7h16v12H4z"/><path d="M8 7V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M9 12h6M9 15h4"/></svg>`,
  confront: `<svg ${BASE}><path d="M4 5h9v10H4z"/><path d="M11 9h9v10h-9z"/><path d="m7 9 3 2-3 2"/></svg>`,
  pressure: `<svg ${BASE}><path d="M14.5 4.5 19.5 9.5 9 20H4v-5L14.5 4.5Z"/><path d="m12 7 5 5"/><path d="M16 4l4 4"/></svg>`,

  // 6 件物证专属图标
  ev_jade_record: `<svg ${BASE}><path d="M12 3 16 7v12a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V7l4-4Z"/><circle cx="12" cy="12" r="2.2"/><path d="M12 7v2.5M12 14.5V17"/></svg>`,
  ev_wood_token: `<svg ${BASE}><path d="M7 3h10l-1 8-3 2 2 2-2 6H7V3Z"/><path d="M10 7h3M10 11h2"/></svg>`,
  ev_incense_ash: `<svg ${BASE}><path d="M5 14h14l-1.5 5a2 2 0 0 1-1.9 1.5H8.4A2 2 0 0 1 6.5 19L5 14Z"/><path d="M9 10c0-2 1.5-2.5 1.5-4.5M13.5 10c0-2 1.5-2.5 1.5-4.5"/><path d="M4 14h16"/></svg>`,
  ev_blueprint: `<svg ${BASE}><rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="M4 10h16M10 4v16M14 14h3v3h-3z"/></svg>`,
  ev_wine_bill: `<svg ${BASE}><path d="M9 3h6l-1 4a5 5 0 0 1 3 4.6V19a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-7.4A5 5 0 0 1 10 7L9 3Z"/><path d="M9 14h6"/></svg>`,
  ev_secret_letter: `<svg ${BASE}><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/><circle cx="12" cy="13" r="1.8" fill="currentColor"/></svg>`,

  // 口供默认图标
  testimony: `<svg ${BASE}><path d="M5 5h14v11H9l-4 3V5Z"/><path d="M8.5 9.5h7M8.5 12.5h4.5"/></svg>`,
};

export function getEvidenceIcon(evidenceId) {
  return ICONS[evidenceId] || ICONS.scroll;
}
