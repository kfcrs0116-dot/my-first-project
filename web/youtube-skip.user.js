// ==UserScript==
// @name         YouTube 広告スキップ自動タップ
// @namespace    kensho-assistant
// @version      1.0.0
// @description  YouTube の広告に「スキップ」ボタンが出たら自動で押します（ブラウザ版 YouTube 用）
// @match        https://www.youtube.com/*
// @match        https://m.youtube.com/*
// @match        https://music.youtube.com/*
// @run-at       document-idle
// @grant        none
// @updateURL    https://kfcrs0116-dot.github.io/my-first-project/youtube-skip.user.js
// @downloadURL  https://kfcrs0116-dot.github.io/my-first-project/youtube-skip.user.js
// ==/UserScript==

(function () {
  "use strict";

  // 「スキップ」ボタンとして知られているクラス名（YouTube の画面変更で増減する）
  const SELECTORS = [
    ".ytp-skip-ad-button",
    ".ytp-ad-skip-button",
    ".ytp-ad-skip-button-modern",
    ".ytp-ad-skip-button-slot button",
    ".ytp-skip-ad-button-container button",
    ".videoAdUiSkipButton",
  ].join(",");
  // クラス名が変わったときの予備：広告再生中のプレーヤー内で、文字が完全に一致するボタンだけを押す
  const AD_PLAYER = ".ad-showing, .ad-interrupting";
  const SKIP_TEXT = /^(スキップ|広告をスキップ|skip|skip ads?)$/i;
  const INTERVAL_MS = 250;
  const COOLDOWN_MS = 1000;

  const lastClicked = new WeakMap();

  function isVisible(el) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return false;
    const s = getComputedStyle(el);
    return s.display !== "none" && s.visibility !== "hidden" && el.getAttribute("aria-hidden") !== "true";
  }

  function label(el) {
    return (el.textContent || el.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim();
  }

  function findSkipButtons() {
    const found = new Set(document.querySelectorAll(SELECTORS));
    for (const player of document.querySelectorAll(AD_PLAYER)) {
      for (const b of player.querySelectorAll("button, [role=button]")) {
        if (SKIP_TEXT.test(label(b))) found.add(b);
      }
    }
    return [...found].filter(isVisible);
  }

  function tap(el) {
    const now = Date.now();
    if (now - (lastClicked.get(el) || 0) < COOLDOWN_MS) return false;
    lastClicked.set(el, now);
    const opts = { bubbles: true, cancelable: true, view: window };
    for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup"]) {
      const Ev = type.startsWith("pointer") && window.PointerEvent ? PointerEvent : MouseEvent;
      el.dispatchEvent(new Ev(type, opts));
    }
    el.click();
    return true;
  }

  let toastTimer;
  function toast(msg) {
    let t = document.getElementById("yt-skip-toast");
    if (!t) {
      t = document.createElement("div");
      t.id = "yt-skip-toast";
      t.style.cssText =
        "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483647;" +
        "background:rgba(0,0,0,.8);color:#fff;padding:8px 14px;border-radius:999px;" +
        "font:14px/1.4 system-ui,sans-serif;pointer-events:none;transition:opacity .3s";
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.style.opacity = "1";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.style.opacity = "0"; }, 1500);
  }

  function check() {
    for (const b of findSkipButtons()) {
      if (tap(b)) toast("⏭ 広告をスキップしました");
    }
  }

  setInterval(check, INTERVAL_MS);
  check();
})();
