/**
 * Catálogo de Ícones Lordicon
 * Cor: #52B788 (verde sálvia)
 */

export const LORDICON = {
  // Menu
  dashboard: 'https://cdn.lordicon.com/ewtxwele.json',
  transactions: 'https://cdn.lordicon.com/ejurburo.json',
  wallet: 'https://cdn.lordicon.com/ynsswhvj.json',
  creditCard: 'https://cdn.lordicon.com/hnzvpwtz.json',
  budget: 'https://cdn.lordicon.com/lbeordmv.json',
  target: 'https://cdn.lordicon.com/ysoasulr.json',
  stats: 'https://cdn.lordicon.com/brjnosij.json',
  calendar: 'https://cdn.lordicon.com/azemaxsk.json',
  investments: 'https://cdn.lordicon.com/erxuunyq.json',
  simulator: 'https://cdn.lordicon.com/erxuunyq.json',
  reconciliation: 'https://cdn.lordicon.com/zdfcfvwu.json',
  debts: 'https://cdn.lordicon.com/rxkwccmc.json',
  cashflow: 'https://cdn.lordicon.com/ntjwyxgv.json',
  automations: 'https://cdn.lordicon.com/rihvnffu.json',
  reserves: 'https://cdn.lordicon.com/ahudpsun.json',
  events: 'https://cdn.lordicon.com/bgfqzjey.json',
  monthCloseout: 'https://cdn.lordicon.com/xyfswyxf.json',
  subscriptions: 'https://cdn.lordicon.com/hnzvpwtz.json',
  
  // Interface
  bell: 'https://cdn.lordicon.com/qtpaiyhf.json',
  bellRing: 'https://cdn.lordicon.com/qtpaiyhf.json',
  search: 'https://cdn.lordicon.com/kkvxgpti.json',
  settings: 'https://cdn.lordicon.com/qawxkplz.json',
  wrench: 'https://cdn.lordicon.com/qawxkplz.json',
  sun: 'https://cdn.lordicon.com/pwlnbxzy.json',
  moon: 'https://cdn.lordicon.com/pwlnbxzy.json',
  upload: 'https://cdn.lordicon.com/smwmetfi.json',
  
  // User Menu
  profile: 'https://cdn.lordicon.com/spzqjmbt.json',
  settingsGear: 'https://cdn.lordicon.com/umuwriak.json',
  shieldCheck: 'https://cdn.lordicon.com/xzybfbcm.json',
  logout: 'https://cdn.lordicon.com/gwvmctbb.json',
  shield: 'https://cdn.lordicon.com/abgykmtd.json',
  tag: 'https://cdn.lordicon.com/ynhknmbh.json',
} as const;

export type LordIconName = keyof typeof LORDICON;

// ── Aliases expected by AnimatedIcon.tsx and IconsShowcase.tsx ───────────────
export const LORDICON_URLS = LORDICON;

export function getLordIconUrl(name: LordIconName): string {
  return LORDICON[name];
}
