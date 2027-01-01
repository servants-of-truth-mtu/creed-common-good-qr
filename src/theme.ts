export interface Theme {
  pageBg: string;
  text: string;
  textSecondary: string;
  muted: string;
  faint: string;
  border: string;
  itemBorder: string;
  cardBg: string;
  primary: string;
  primaryText: string;
  primarySoft: string;
  tabIdle: string;
  chipIdleBg: string;
  chipIdleText: string;
  chipActiveBg: string;
  chipActiveText: string;
  itemBg: string;
  errorBg: string;
  errorText: string;
  noticeBg: string;
  noticeText: string;
  danger: string;
}

export function getTheme(oled: boolean): Theme {
  if (oled) {
    return {
      pageBg: '#000000',
      text: '#e5e7eb',
      textSecondary: '#d1d5db',
      muted: '#9ca3af',
      faint: '#6b7280',
      border: '#374151',
      itemBorder: '#222222',
      cardBg: '#000000',
      primary: '#1e3a8a',
      primaryText: '#ffffff',
      primarySoft: '#93c5fd',
      tabIdle: '#1f2937',
      chipIdleBg: '#000000',
      chipIdleText: '#e5e7eb',
      chipActiveBg: '#1e3a8a',
      chipActiveText: '#ffffff',
      itemBg: '#0a0a0a',
      errorBg: '#1c0a0a',
      errorText: '#fca5a5',
      noticeBg: '#03150e',
      noticeText: '#6ee7b7',
      danger: '#ef4444',
    };
  }
  return {
    pageBg: '#ffffff',
    text: '#111111',
    textSecondary: '#333333',
    muted: '#555555',
    faint: '#666666',
    border: '#dddddd',
    itemBorder: '#eeeeee',
    cardBg: '#ffffff',
    primary: '#1e3a8a',
    primaryText: '#ffffff',
    primarySoft: '#1e3a8a',
    tabIdle: '#64748b',
    chipIdleBg: '#ffffff',
    chipIdleText: '#111111',
    chipActiveBg: '#dbeafe',
    chipActiveText: '#111111',
    itemBg: '#f8fafc',
    errorBg: '#fef2f2',
    errorText: '#991b1b',
    noticeBg: '#ecfdf5',
    noticeText: '#065f46',
    danger: '#b91c1c',
  };
}
