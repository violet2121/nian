/**
 * 图标矢量源。
 * 每项都是一段自包含的 <svg>：自带 fill / stroke / stroke-width，
 * 不依赖外部 CSS；颜色统一写 currentColor，由 AppIcon 在运行时替换成实际颜色。
 */
export const icons: Record<string, string> = {
  /* Q 版指示手势：食指朝上，用于指向首页中间的「心 法」入口 */
  'hand-point':
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M19.4 29.6V12.2a4.3 4.3 0 0 1 8.6 0v10.6"/><path d="M28 22.8v-1.6a3.6 3.6 0 0 1 7.2 0v6.4"/><path d="M35.2 27.6v-1a3.2 3.2 0 0 1 3.2 3.2v2.6"/><path d="M19.4 29.6c-4.6 0-6.8 2.3-6.8 6 0 3.7 3 6.6 6.9 6.6h9.9c4.2 0 7.6-3.4 7.6-7.6v-3.6"/></svg>',

  /* 毛笔风格的勾 / 叉：粗主笔 + 细飞白，用于白金首页目标与心魔行首 */
  'brush-check':
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M4.3 12.8c1.8 1 3.4 2.4 4.8 4.2 3.5-5.6 6.8-9.2 10.8-11.7" stroke-width="2.5"/><path d="M5.4 13.6c1.4.8 2.7 2 3.8 3.6 3.1-4.9 6.1-8.3 9.6-10.7" stroke-width="1" opacity=".45"/></svg>',
  'brush-cross':
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M6.2 6.4c3.2 3.6 6.7 7.2 11.2 11.1" stroke-width="2.5"/><path d="M18 5.9C14 9.9 10 13.9 5.9 18.1" stroke-width="2.5"/><path d="M7.4 7.4c2.9 3.2 6.1 6.3 9.9 9.8" stroke-width=".9" opacity=".4"/><path d="M16.8 7c-3.5 3.5-7 7-10.4 10.4" stroke-width=".9" opacity=".4"/></svg>',
  /* 微信品牌标识（聊天气泡 + 眼睛），用于登录入口 */
  wechat:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M9.3 3.4C5.3 3.4 2 6.2 2 9.6c0 1.9 1 3.6 2.6 4.8l-.6 2 2.2-1.1c.8.2 1.7.4 2.6.4h.4a5.7 5.7 0 0 1-.2-1.4c0-3.6 3.5-6.4 7.7-6.4h.4C16 5.6 12.9 3.4 9.3 3.4zm-2 3.3a1 1 0 1 1 0 2 1 1 0 0 1 0-2zm4.6 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2z"/><path d="M22 14.2c0-2.9-2.9-5.3-6.4-5.3s-6.4 2.4-6.4 5.3 2.9 5.3 6.4 5.3c.7 0 1.4-.1 2.1-.3l1.9 1-.5-1.7c1.7-1 2.9-2.6 2.9-4.3zm-8.6-.8a.9.9 0 1 1 0-1.8.9.9 0 0 1 0 1.8zm4.3 0a.9.9 0 1 1 0-1.8.9.9 0 0 1 0 1.8z"/></svg>',
  palette:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 1 0 0 18c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.4-.3-.3-.5-.8-.5-1.3 0-1.1.9-2 2-2H17a5 5 0 0 0 5-5c0-3.5-3-6.3-6.8-6.3z"/><circle cx="7.5" cy="12" r="1.2"/><circle cx="10.5" cy="7.5" r="1.2"/><circle cx="15" cy="8.5" r="1.2"/></svg>',

  /* ---------- 底部标签栏 ---------- */
  'tab-home':
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 10.4 12 4l7.5 6.4V19a1.4 1.4 0 0 1-1.4 1.4h-3.2v-5.1h-5.8v5.1H5.9A1.4 1.4 0 0 1 4.5 19z"/></svg>',
  'tab-box':
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3.6 8.4 12 4l8.4 4.4v7.2L12 20l-8.4-4.4z"/><path d="M3.6 8.4 12 12.8l8.4-4.4M12 12.8V20" opacity=".6"/></svg>',
  'tab-mine':
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8.6" r="3.6"/><path d="M5.4 19.4c.9-3.4 3.4-5.2 6.6-5.2s5.7 1.8 6.6 5.2"/></svg>',

  /* ---------- 通用动作 ---------- */
  back:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14.6 6 9 12l5.6 6"/></svg>',
  gear:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19.1 14.6a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5v.2a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1h.2a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/></svg>',
  trash:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4.6 7h14.8M9.4 7V5.2c0-.6.5-1.1 1.1-1.1h3c.6 0 1.1.5 1.1 1.1V7"/><path d="M6.4 7l.8 11.1c.1.9.8 1.6 1.7 1.6h6.2c.9 0 1.6-.7 1.7-1.6L17.6 7"/><path d="M10.2 10.6v5.6M13.8 10.6v5.6"/></svg>',

  /* ---------- 我的 ---------- */
  'user-avatar':
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8.4" r="3.6"/><path d="M5.4 19.4c.9-3.4 3.4-5.2 6.6-5.2s5.7 1.8 6.6 5.2"/></svg>',
  list:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4.6h14M5 9.4h9M5 14.2h11M5 19h7"/></svg>',
  dial:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 17.4 9.4 14M14.6 10 18 6.6"/><circle cx="12" cy="12" r="8.2" opacity=".55"/><circle cx="7.6" cy="16" r="1.5"/><circle cx="16.4" cy="7.4" r="1.5"/></svg>',

  /* ---------- 插画 ---------- */
  taiji:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 130" width="90" height="130"><g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="40" cy="62" r="38" stroke-width="1.4" stroke-dasharray="2 9" opacity=".45"/><circle cx="38" cy="23" r="9.2"/><path d="M31 14.4c1.8-4.6 5.6-5.2 8-2.4" opacity=".85"/><path d="M38 32.2v5"/><path d="M38 37.2c1.3 9.8 1.1 19-.4 28.8"/><path d="M35 42.6c-7.4.8-11.8 4.4-11.8 9.4 0 2.2 1.2 4 3 5.2"/><path d="M25.4 58.4c1.4.6 2.8.4 4-.4" opacity=".8"/><path d="M40.6 43.6c4.6 2 8.4 5 11.6 9.2"/><path d="M52.2 52.8c3-2 5.8-3.6 8.4-5"/><g transform="rotate(-10 68 48)"><rect x="59.8" y="43.6" width="10.6" height="8.8" rx="3"/><path d="M70.4 45.4l5.4-1.2M70.4 48l6 .4M70 50.6l5.2 1.6" opacity=".85"/><path d="M60.4 52.4c-1.6.8-3 .6-4-.2" opacity=".8"/></g><path d="M37.6 66c-3.8 13.4-7.8 26.8-10.8 41.2"/><path d="M37.6 66c7.2 12 11.6 23.8 15.8 39.2"/><path d="M26.8 107.2l-6 2"/><path d="M53.4 105.2l6.6 3.4"/></g><g fill="currentColor"><circle cx="82.4" cy="35.6" r="1.8" opacity=".85"/><circle cx="84.6" cy="46.6" r="1.2" opacity=".7"/><circle cx="74.4" cy="31" r="1.1" opacity=".6"/></g></svg>',
  'empty-goals':
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 96" width="120" height="96"><ellipse cx="60" cy="82" rx="40" ry="6" fill="currentColor" opacity=".08"/><rect x="24" y="26" width="72" height="46" rx="12" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".5"/><path d="M24 40h72" stroke="currentColor" stroke-width="1.4" opacity=".35"/><path d="M42 18h36" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity=".45"/><circle cx="60" cy="54" r="11" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".7"/><path d="M60 49v10M55 54h10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity=".8"/></svg>',

  /* ---------- 百宝箱背景装饰 ---------- */
  'deco-compass':
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><circle cx="120" cy="120" r="104" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="3 10"/><circle cx="120" cy="120" r="76" fill="none" stroke="currentColor" stroke-width="0.8" opacity=".55"/><path d="M120 14v20M120 206v20M14 120h20M206 120h20M45 45l14 14M181 181l14 14M195 45l-14 14M59 181l-14 14" stroke="currentColor" stroke-width="1" stroke-linecap="round" opacity=".6"/></svg>',
  'deco-star':
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><g stroke="currentColor" stroke-width="0.9" opacity=".75"><path d="M18 34l28-10 22 20 26-14"/><path d="M46 24l8 40" opacity=".45"/></g><g fill="currentColor"><circle cx="18" cy="34" r="2.2"/><circle cx="46" cy="24" r="1.6"/><circle cx="68" cy="44" r="1.8"/><circle cx="94" cy="30" r="1.4" opacity=".7"/><circle cx="54" cy="64" r="1.2" opacity=".6"/></g></svg>',
  'deco-cloud':
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 80" width="160" height="80"><g fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round"><path d="M14 46c10-14 28-14 36-2 8-10 24-8 28 4 10-4 20 0 22 8"/><path d="M32 60c8-8 20-8 26 0" opacity=".6"/><path d="M6 28c8-6 18-4 22 4" opacity=".45"/></g></svg>',
  'deco-mountain':
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 160" width="400" height="160" preserveAspectRatio="none"><path d="M0 126l46-40 34 24 52-54 44 48 36-26 48 46 40-32 50 34" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/><path d="M0 148l60-32 44 20 60-42 52 36 46-22 58 38 40-20 40 22" fill="none" stroke="currentColor" stroke-width="0.8" opacity=".55" stroke-linejoin="round"/></svg>',

  /* ---------- 关于 / 反馈 / 更新 ---------- */
  info:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.6"/><path d="M12 11.2v4.8"/><circle cx="12" cy="7.6" r="1.1" fill="currentColor" stroke="none"/></svg>',
  mail:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3.4" y="5.4" width="17.2" height="13.2" rx="2.4"/><path d="M4.6 7.2 12 12.6l7.4-5.4"/></svg>',
  update:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 3.6v3.8h-3.8"/></svg>',
  shield:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.2 19 5.8v5.3c0 4.3-2.9 7.4-7 9.2-4.1-1.8-7-4.9-7-9.2V5.8z"/><path d="M9 12.1l2 2 4-4"/></svg>',
  sparkle:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.4l1.9 5.4 5.4 1.9-5.4 1.9L12 18l-1.9-5.4-5.4-1.9 5.4-1.9z"/><path d="M18.6 15.6l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9z" opacity=".7"/></svg>',
  pen:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 5.3l4 4L9.6 18.4 4 19.8l1.4-5.6z"/><path d="M12.7 7.3l4 4"/></svg>',
  send:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11.8 20.5 4 13 20.4l-2.5-7.3z"/><path d="M10.5 13.1 20.5 4"/></svg>'
}
