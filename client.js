/* [AI Client Scope Sandbox] 无限进步 - infinite-progress */
(() => {
  try {
/* [AI Client Scope Sandbox] 无限进步 - infinite-progress */
(() => {
  try {
/* ====================================================================
   无限进步 — 自我学习状态实时显示插件（客户端）
   Web GUI 顶部显示学习进度条：已记住的事实数、已积累的技能数
   ==================================================================== */

(function () {
  'use strict';

  // ---- 配置 ----
  const STORAGE_KEY = 'infinite-progress-state';
  const REFRESH_INTERVAL_MS = 5000;

  // ---- 从 sessionProjection 获取数据 ----
  function fetchProjection() {
    try {
      const proj = window.__dsh?.getSessionProjections?.();
      if (proj && proj['infinite-progress']) {
        const v = proj['infinite-progress'];
        saveToLocal(v);
        renderIndicator(v);
        return;
      }
    } catch (e) {
      // projection API 不可用时降级
    }
    // 降级：读本地存储
    const saved = loadFromLocal();
    if (saved) renderIndicator(saved);
  }

  function saveToLocal(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch { /* 无存储权限 */ }
  }

  function loadFromLocal() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }

  // ---- 渲染 UI 状态条 ----
  function renderIndicator(state) {
    if (!state) return;
    const { facts = 0, skills = 0, reviews = 0 } = state;
    const total = facts + skills;
    const barId = 'infinite-progress-bar';

    let bar = document.getElementById(barId);
    if (!bar) {
      bar = document.createElement('div');
      bar.id = barId;
      bar.style.cssText = [
        'display: flex',
        'align-items: center',
        'gap: 12px',
        'padding: 4px 16px',
        'font-size: 12px',
        'color: var(--ds-text-secondary, #888)',
        'background: var(--ds-bg-header, rgba(255,255,255,0.05))',
        'border-bottom: 1px solid var(--ds-border, rgba(255,255,255,0.1))',
        'font-family: system-ui, -apple-system, sans-serif',
        'transition: opacity 0.3s ease',
      ].join(';');

      // 插入到对话区域上方
      const target = document.querySelector('.ds-chat-header, .ds-header, .chat-header, header') ||
                     document.querySelector('.app > div:first-child') ||
                     document.body.firstElementChild;
      if (target && target.parentNode) {
        target.parentNode.insertBefore(bar, target);
      } else {
        document.body.prepend(bar);
      }
    }

    // 没有学习数据时半透明显示
    bar.style.opacity = total > 0 ? '1' : '0.5';

    const glyphs = { facts: '\uD83E\uDDE0', skills: '\uD83D\uDCDD', reviews: '\uD83D\uDD0D' };
    bar.innerHTML = [
      `<span style="font-weight:600;color:var(--ds-text, #ccc);margin-right:4px;">\u221E\u8FDB\u6B65</span>`,
      `<span title="\u5DF2\u8BB0\u4F4F\u7684\u4E8B\u5B9E">${glyphs.facts} ${facts}</span>`,
      `<span title="\u5DF2\u79EF\u7D2F\u7684\u6280\u80FD">${glyphs.skills} ${skills}</span>`,
      total > 0 ? `<span style="opacity:0.5">| \u5DF2\u5B66\u4E60 ${total} \u9879\u77E5\u8BC6</span>` : '',
      `<span title="\u540E\u53F0\u56DE\u987E\u6B21\u6570" style="opacity:0.4;font-size:11px;">${glyphs.reviews}${reviews}</span>`,
    ].filter(Boolean).join('');
  }

  // ---- 初始化 ----
  function init() {
    // 第一次渲染
    fetchProjection();

    // 监听投影更新（插件系统推送）
    const origProj = window.__dsh?.getSessionProjections;
    if (origProj) {
      const proto = Object.getPrototypeOf(origProj);
      if (proto) {
        const origApply = proto.apply;
        // 直接监听 shadow DOM 或 zustand store 更新
      }
    }

    // 定期轮询刷新
    setInterval(fetchProjection, REFRESH_INTERVAL_MS);

    // 监听 DSH 自定义事件
    document.addEventListener('dsh:projection-update', (e) => {
      if (e.detail?.key === 'infinite-progress') {
        const v = e.detail.value;
        if (v) { saveToLocal(v); renderIndicator(v); }
      }
    });

    console.log('[Infinite Progress] \u221E\u8FDB\u6B65 \u5B66\u4E60\u72B6\u6001\u680F\u5DF2\u542F\u52A8');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})(); } catch(e) { console.warn('[AI Safe Guard] client.js inner wrapper failed:', e?.message || e); }
  })(); } catch(e) { console.warn('[AI Safe Guard] client.js outer wrapper failed:', e?.message || e); }
})();