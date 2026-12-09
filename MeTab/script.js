/* ===== 精准时间 & 农历 & 星期 ===== */
let baseTime = null;    // 网络时间基准
let lastTick = null;    // 上一次 tick 的性能时间

// 延迟补偿请求（带超时）
async function fetchTimeWithCompensation(url, parser, timeout = 5000) {
    return new Promise(async (resolve) => {
        const timer = setTimeout(() => resolve(null), timeout);
        try {
            const start = performance.now();
            const res = await fetch(url);
            const end = performance.now();
            clearTimeout(timer);
            if (!res.ok) return resolve(null);
            const data = await res.json();
            const serverTime = parser(data);
            const latency = (end - start) / 2;
            resolve(new Date(serverTime.getTime() + latency));
        } catch {
            clearTimeout(timer);
            resolve(null);
        }
    });
}

// 获取网络时间（多源自动切换）
async function getAccurateNetworkTime() {
    const sources = [
        async () => await fetchTimeWithCompensation(
            "https://timeapi.io/api/Time/current/zone?timeZone=Asia/Shanghai",
            d => new Date(d.dateTime)
        ),
        async () => await fetchTimeWithCompensation(
            "https://worldtimeapi.org/api/timezone/Asia/Shanghai",
            d => new Date(d.datetime)
        )
    ];

    for (let fn of sources) {
        const t = await fn();
        if (t && !isNaN(t.getTime())) return t;
    }

    console.warn("⚠ 使用系统时间（网络不可用）");

    MeTabToast.show(
        "网络时间获取失败，已自动切换为系统时间。",
        "warning"
    );

    return new Date();
}

/* ===== 农历计算（1900-2100） ===== */
const lunarInfo = [0x04bd8,0x04ae0,0x0a570,0x054d5,0x0d260,0x0d950,0x16554,0x056a0,0x09ad0,0x055d2,
0x04ae0,0x0a5b6,0x0a4d0,0x0d250,0x1d255,0x0b540,0x0d6a0,0x0ada2,0x095b0,0x14977,
0x04970,0x0a4b0,0x0b4b5,0x06a50,0x06d40,0x1ab54,0x02b60,0x09570,0x052f2,0x04970,
0x06566,0x0d4a0,0x0ea50,0x06e95,0x05ad0,0x02b60,0x186e3,0x092e0,0x1c8d7,0x0c950,
0x0d4a0,0x1d8a6,0x0b550,0x056a0,0x1a5b4,0x025d0,0x092d0,0x0d2b2,0x0a950,0x0b557,
0x06ca0,0x0b550,0x15355,0x04da0,0x0a5d0,0x14573,0x052d0,0x0a9a8,0x0e950,0x06aa0,
0x0aea6,0x0ab50,0x04b60,0x0aae4,0x0a570,0x05260,0x0f263,0x0d950,0x05b57,0x056a0,
0x096d0,0x04dd5,0x04ad0,0x0a4d0,0x0d4d4,0x0d250,0x0d558,0x0b540,0x0b5a0,0x195a6,
0x095b0,0x049b0,0x0a974,0x0a4b0,0x0b27a,0x06a50,0x06d40,0x0af46,0x0ab60,0x09570,
0x04af5,0x04970,0x064b0,0x074a3,0x0ea50,0x06b58,0x05ac0,0x0ab60,0x096d5,0x092e0,
0x0c960,0x0d954,0x0d4a0,0x0da50,0x07552,0x056a0,0x0abb7,0x025d0,0x092d0,0x0cab5,
0x0a950,0x0b4a0,0x0baa4,0x0ad50,0x055d9,0x04ba0,0x0a5b0,0x15176,0x052b0,0x0a930,
0x07954,0x06aa0,0x0ad50,0x05b52,0x04b60,0x0a6e6,0x0a4e0,0x0d260,0x0ea65,0x0d530,
0x05aa0,0x076a3,0x096d0,0x04bd7,0x04ad0,0x0a4d0,0x1d0b6,0x0d250,0x0d520,0x0dd45,
0x0b5a0,0x056d0,0x055b2,0x049b0,0x0a577,0x0a4b0,0x0aa50,0x1b255,0x06d20,0x0ada0];
const monthName = ["正","二","三","四","五","六","七","八","九","十","冬","腊"];
function lunarDate(date){
    let i,temp=0;
    let base = new Date(1900,0,31);
    let offset = Math.floor((date-base)/86400000);
    let year,month,leap,isLeap=false;
    for(year=1900;year<2101&&offset>0;year++){ temp=yearDays(year); offset-=temp;}
    if(offset<0){ offset+=temp; year--;}
    leap=leapMonth(year);
    for(month=1;month<13&&offset>0;month++){
        if(leap>0&&month==(leap+1)&&!isLeap){--month;isLeap=true;temp=leapDays(year);}
        else temp=monthDays(year,month);
        offset-=temp;
        if(isLeap&&month==(leap+1)) isLeap=false;
    }
    if(offset<0){offset+=temp; month--;}
    const day = offset+1;
    return {year,month,monthName:monthName[month-1],day,dayName:lunarDayName(day)};
}
function yearDays(y){let sum=348;for(let i=0x8000;i>0x8;i>>=1)sum+=(lunarInfo[y-1900]&i)?1:0;return sum+leapDays(y);}
function leapMonth(y){return (lunarInfo[y-1900]&0xf);}
function leapDays(y){return leapMonth(y)?((lunarInfo[y-1900]&0x10000)?30:29):0;}
function monthDays(y,m){return (lunarInfo[y-1900]&(0x10000>>m))?30:29;}
function lunarDayName(n){const sx=["初","十","廿","卅"],dn=["一","二","三","四","五","六","七","八","九","十"];if(n===10)return"初十";if(n===20)return"二十";if(n===30)return"三十";return sx[Math.floor((n-1)/10)]+dn[(n-1)%10];}

const weekName = ["日","一","二","三","四","五","六"];

// —— 快速显示系统时间，避免空白
function showSystemTime() {
    const now = new Date();
    const lunar = lunarDate(now);
    document.getElementById('clock').textContent = now.toLocaleTimeString();
    document.getElementById('date').textContent =
        `${now.getFullYear()}年${now.getMonth()+1}月${now.getDate()}日 星期${weekName[now.getDay()]} ｜ 农历${lunar.monthName}月${lunar.dayName}`;
}
showSystemTime();
setInterval(showSystemTime,1000);

// —— 初始化精准时钟
async function initClock() {
    baseTime = await getAccurateNetworkTime();
    lastTick = performance.now();
    requestAnimationFrame(tick);
}

function tick() {
    const now = new Date(baseTime.getTime() + (performance.now()-lastTick));
    const lunar = lunarDate(now);
    const h = now.getHours().toString().padStart(2,'0');
    const m = now.getMinutes().toString().padStart(2,'0');
    const s = now.getSeconds().toString().padStart(2,'0');
    document.getElementById('clock').textContent = `${h}:${m}:${s}`;
    document.getElementById('date').textContent =
        `${now.getFullYear()}年${now.getMonth()+1}月${now.getDate()}日 星期${weekName[now.getDay()]} ｜ 农历${lunar.monthName}月${lunar.dayName}`;
    requestAnimationFrame(tick);
}

initClock();


/* ===== 搜索引擎逻辑 ===== */
const engineDropdown = document.getElementById("engineDropdown");
const engineSelect = document.getElementById("engineSelect");
const engineIcon = document.getElementById("engineIcon");
let currentEngine = "Bing";

const engineMap = {
  Bing: "https://www.bing.com/search?q=",
  Google: "https://www.google.com/search?q=",
  Baidu: "https://www.baidu.com/s?wd=",
  Yahoo: "https://search.yahoo.com/search;_ylt=?q=",
  Duckduckgo: "https://www.duckduckgo.com/search?q=",
  Yandex: "https://www.yandex.com/search?text="
};

const CUSTOM_ENGINE_KEY = "metab_custom_search_engines";
let customEngines = [];
// 无自定义图标时使用统一的 SVG 放大镜，不回退到 Bing 图标
const fallbackEngineIcon = "data:image/svg+xml;charset=UTF-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23666' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='11' cy='11' r='7'/%3E%3Cpath d='m20 20-4-4'/%3E%3C/svg%3E";

function loadCustomEngines() {
  try {
    const saved = localStorage.getItem(CUSTOM_ENGINE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    customEngines = Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn("[MeTab] 自定义搜索引擎读取失败：", error);
    customEngines = [];
  }

  Object.keys(engineMap).forEach(function (key) {
    if (key.indexOf("custom_") === 0) delete engineMap[key];
  });

  customEngines.forEach(function (item) {
    if (item && item.id && item.url) {
      engineMap["custom_" + item.id] = item.url;
    }
  });
}

function setCurrentEngineIcon(iconUrl) {
  if (!engineIcon) return;

  engineIcon.src = iconUrl || fallbackEngineIcon;
}

function getCustomEngineManagerEntry() {
  if (!engineDropdown) return null;

  let entry = engineDropdown.querySelector(
    '[data-action="custom-search-engine"]'
  );

  if (!entry) {
    entry = document.createElement("div");
    entry.dataset.action = "custom-search-engine";
    entry.textContent = "自定义搜索引擎…";
    engineDropdown.appendChild(entry);
  }

  return entry;
}

function renderCustomEngines() {
  if (!engineDropdown) return;

  engineDropdown.querySelectorAll(".custom-engine-item").forEach(function (item) {
    item.remove();
  });

  const managerEntry = getCustomEngineManagerEntry();

  customEngines.forEach(function (engine) {
    if (!engine || !engine.id || !engine.name || !engine.url) return;

    const item = document.createElement("div");
    item.className = "custom-engine-item";
    item.dataset.engine = "custom_" + engine.id;

    // 保留图标地址，供搜索框左侧图标使用
    item.dataset.icon = engine.icon || "";

    // 菜单只显示搜索引擎名称
    const name = document.createElement("span");
    name.className = "custom-engine-name";
    name.textContent = engine.name;

    item.appendChild(name);

    engineDropdown.insertBefore(item, managerEntry);
  });
}

function restorePreferredEngine() {
  if (!engineDropdown) return;

  const savedEngine = localStorage.getItem("preferredEngine");
  if (!savedEngine) {
    const selectedDefault = engineDropdown.querySelector(
      '[data-engine="' + currentEngine + '"]'
    );
    setCurrentEngineIcon(selectedDefault ? selectedDefault.dataset.icon : "");
    return;
  }

  const exists = !!engineMap[savedEngine];
  if (!exists) {
    currentEngine = "Bing";
    localStorage.setItem("preferredEngine", currentEngine);
    setCurrentEngineIcon(
      engineDropdown.querySelector('[data-engine="Bing"]') ?
        engineDropdown.querySelector('[data-engine="Bing"]').dataset.icon :
        ""
    );
    return;
  }

  currentEngine = savedEngine;

  const selected = engineDropdown.querySelector(
    '[data-engine="' + savedEngine + '"]'
  );

  if (selected) setCurrentEngineIcon(selected.dataset.icon);
}

loadCustomEngines();
renderCustomEngines();

if (engineDropdown) {
  // 所有菜单项统一使用事件委托，支持动态添加的自定义引擎
  engineDropdown.addEventListener("click", function (event) {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const managerEntry = target.closest(
      '[data-action="custom-search-engine"]'
    );

    if (managerEntry) {
      event.preventDefault();
      event.stopPropagation();
      engineDropdown.classList.remove("show");
      return;
    }

    const engineItem = target.closest("[data-engine]");
    if (!engineItem || !engineDropdown.contains(engineItem)) return;

    event.preventDefault();
    event.stopPropagation();

    currentEngine = engineItem.dataset.engine;
    setCurrentEngineIcon(engineItem.dataset.icon);
    engineDropdown.classList.remove("show");
    localStorage.setItem("preferredEngine", currentEngine);
  });
}

// custom-settings.js 保存、编辑或删除后通知这里重新渲染
window.addEventListener("metab-search-engines-changed", function () {
  const previousEngine = currentEngine;

  loadCustomEngines();
  renderCustomEngines();

  if (!engineMap[previousEngine]) {
    currentEngine = "Bing";
    localStorage.setItem("preferredEngine", currentEngine);

    const defaultItem = engineDropdown ?
      engineDropdown.querySelector('[data-engine="Bing"]') : null;

    setCurrentEngineIcon(defaultItem ? defaultItem.dataset.icon : "");
  } else if (previousEngine.indexOf("custom_") === 0) {
    const selected = engineDropdown ?
      engineDropdown.querySelector('[data-engine="' + previousEngine + '"]') : null;

    if (selected) setCurrentEngineIcon(selected.dataset.icon);
  }
});

// 兼容其他标签页修改本地配置
window.addEventListener("storage", function (event) {
  if (event.key !== CUSTOM_ENGINE_KEY) return;

  const previousEngine = currentEngine;
  loadCustomEngines();
  renderCustomEngines();

  if (!engineMap[previousEngine]) {
    currentEngine = "Bing";
    localStorage.setItem("preferredEngine", currentEngine);
    setCurrentEngineIcon("");
  }
});

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", restorePreferredEngine, { once: true });
} else {
  restorePreferredEngine();
}

if (engineSelect && engineDropdown) {
  engineSelect.addEventListener("click", function (event) {
    event.stopPropagation();
    engineDropdown.classList.toggle("show");
  });

  document.addEventListener("click", function (event) {
    if (!engineSelect.contains(event.target) &&
        !engineDropdown.contains(event.target)) {
      engineDropdown.classList.remove("show");
    }
  });
}

/* ===== 搜索跳转 ===== */
function handleInput() {
  const inputElement = document.getElementById('domainInput');
  const input = inputElement.value.trim();

  if (!input) return;

  /* 保存搜索记录 */
  if (typeof saveSearchHistory === "function") {
    saveSearchHistory(input);
  }

  let finalURL = "";

  /* 0️⃣ 已带协议 → 直接跳转 */
  if (/^https?:\/\//i.test(input)) {
    window.open(input, "_blank");
    return;
  }

  /* 拆分 host */
  const [hostPart] = input.split('/');

  /* 1️⃣ IP 地址（最高优先级） */
  const isPureIP =
    /^(\d{1,3}\.){3}\d{1,3}$/.test(hostPart) &&
    hostPart.split('.').every(n => Number(n) <= 255);

  if (isPureIP) {
    window.open(`http://${input}`, "_blank");
    return;
  }

  /* 2️⃣ 中文域名 */
  const isChineseDomain =
    /[\u4e00-\u9fa5]+(\.[\w\u4e00-\u9fa5]+)+/.test(hostPart);

  /* 3️⃣ 英文域名 */
  const isEnglishDomain =
    /^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+$/.test(hostPart);

  /* 4️⃣ 版本号 / 编号（必须搜索） */
  const isVersionLike =
    /^[a-zA-Z]*\d+(\.\d+)+$/.test(input) ||
    /^\d+\.\d+$/.test(input);

  /* 5️⃣ 纯后缀 */
  const isOnlyTLD =
    /^\.[a-zA-Z]+$/.test(input);

  /* 6️⃣ 决策 */
  if (
    !isVersionLike &&
    !isOnlyTLD &&
    (isChineseDomain || isEnglishDomain)
  ) {
    finalURL = `http://${input}`;
  } else {
    if (currentEngine.indexOf("custom_") === 0) {
      const customTemplate = engineMap[currentEngine];
      if (!customTemplate) {
        currentEngine = "Bing";
        finalURL = engineMap.Bing + encodeURIComponent(input);
      } else {
        // 兼容旧版 {searchTerms} 模板；新配置只需填写搜索 URL 前缀，自动追加关键词。
        finalURL = customTemplate.indexOf("{searchTerms}") !== -1
          ? customTemplate.replace(/\{searchTerms\}/g, encodeURIComponent(input))
          : customTemplate + encodeURIComponent(input);
      }
    } else {
      finalURL =
        engineMap[currentEngine] +
        encodeURIComponent(input);
    }
  }

  /* Windows 本地文件路径识别 */
  const isWindowsPath = /^[a-zA-Z]:[\\/]/.test(input);
  const isUncPath = /^\\\\[^\\]+\\[^\\]+/.test(input);

  if (isWindowsPath || isUncPath) {
MeTabToast.show(
  "检测到本地文件路径，请在文件资源管理器中打开该文件。",
  "info"
);
    return;
  }

  window.open(finalURL, "_blank");
}


/* ===== 回车搜索 ===== */
document.getElementById('domainInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    handleInput();
  }
});

/* ===== 新标签页打开 ===== */
document.addEventListener('click', function(e) {
  const target = e.target.closest('a, .quick-item, button.search-btn');
  if (!target) return;

  // 如果是功能按钮或功能下拉菜单，则忽略
  if (target.closest('.lang-wrapper')) return;

  // 默认新标签页打开
  const url = target.href || target.dataset.url;
  if (url) {
    window.open(url, '_blank');
    e.preventDefault();
  }
});

// 适配你现有 CSS（不改 CSS）
const engineBtn = document.querySelector(".engine-select");
const engineMenu = document.querySelector(".engine-dropdown");

let engineAnimating = false;
let engineOpen = false;

// helper：强制重排，保证 animation 可重复触发
function flushReflow(el){
  el.classList.remove("show", "hide");
  void el.offsetWidth; // 强制重排
}

// 开门（播放 popIn）
function openEngine(){
  if (engineAnimating) return;
  engineAnimating = true;

  // 确保没有残留 hide，触发一次重排再加 show
  flushReflow(engineMenu);
  engineMenu.classList.add("show");
  engineOpen = true;
}

// 关门（播放 popOut）
function closeEngine(){
  if (engineAnimating) return;
  engineAnimating = true;

  // 一定先移除 show 再触发重排然后加 hide（保证 popOut 能播放）
  engineMenu.classList.remove("show");
  void engineMenu.offsetWidth; // 强制重排，确保浏览器把 show -> 基态 应用
  engineMenu.classList.add("hide");
  engineOpen = false;
}

// 点击开关
engineBtn.addEventListener("click", (e)=>{
  e.stopPropagation();
  if (engineOpen) closeEngine();
  else openEngine();
});

// 点击搜索引擎后收起菜单（自定义引擎也通过事件委托处理）
engineMenu.addEventListener("click", function (ev) {
  if (ev.target.closest("[data-engine]")) {
    closeEngine();
  }
});

// 关键：监听 animationend，动画播放完成后清理类并允许下一次交互
engineMenu.addEventListener("animationend", (ev) => {
  // 关闭动画结束（popOut）时，移除 hide，恢复到初始状态
  if (ev.animationName === "popOut") {
    engineMenu.classList.remove("hide");
    engineAnimating = false;
    // pointer-events 已由 CSS hide/popOut 控制
    return;
  }

  // 打开动画结束（popIn）时，保留 show（表示处于打开状态），解除锁
  if (ev.animationName === "popIn") {
    engineAnimating = false;
    return;
  }

  // 其他动画结束也解除锁以防万一
  engineAnimating = false;
});

// 点击页面空白处也应收起（和你原来逻辑一致）
document.addEventListener("click", (e) => {
  if (engineOpen && !engineBtn.contains(e.target) && !engineMenu.contains(e.target)) {
    closeEngine();
  }
});

// ------------------ 阻止缩放 ------------------
let startY = 0;
let lastTouchEnd = 0;

document.addEventListener('touchstart', e => {
    startY = e.touches[0].clientY;
});

document.addEventListener('touchmove', e => {
    const moveY = e.touches[0].clientY;
    // 下拉刷新时忽略，不阻止页面滚动
    if (moveY - startY > 50 && window.scrollY === 0) return;
});

// 阻止双击缩放
document.addEventListener('touchend', e => {
    const now = new Date().getTime();
    if (now - lastTouchEnd <= 300) {
        e.preventDefault(); // 阻止双击放大
    }
    lastTouchEnd = now;
}, false);

// 阻止双指捏合缩放
document.addEventListener('gesturestart', e => {
    e.preventDefault();
});



/* ===== 背景切换 ===== */

// 当前是否启用了动态壁纸
let backgroundVideoEnabled = false;

// 动态壁纸恢复定时器
let backgroundVideoRestoreTimers = [];

// 背景加载状态
let backgroundLoadToken = 0;
let backgroundLoadTimeout = null;
let backgroundRetryTimer = null;


/* ===== 清理背景加载定时器 ===== */

function clearBackgroundLoadTimers() {

  if (backgroundLoadTimeout) {
    clearTimeout(backgroundLoadTimeout);
    backgroundLoadTimeout = null;
  }

  if (backgroundRetryTimer) {
    clearTimeout(backgroundRetryTimer);
    backgroundRetryTimer = null;
  }

}


/* ===== 背景加载成功 ===== */

function backgroundLoadSuccess(token) {

  if (token !== backgroundLoadToken) return;

  clearBackgroundLoadTimers();

}


/* ===== 背景加载失败处理 ===== */

function handleBackgroundLoadFailure(url, token, attempt) {

  if (token !== backgroundLoadToken) return;

  clearBackgroundLoadTimers();

  // 首次失败：不弹窗，自动重试一次
  if (attempt === 1) {

    console.warn(
      "[MeTab] 背景首次加载失败，准备重新加载：",
      url
    );

    backgroundRetryTimer = setTimeout(function () {

      if (token !== backgroundLoadToken) return;

      loadBackgroundResource(url, token, 2);

    }, 800);

    return;
  }

  // 第二次失败：提示用户
  console.error(
    "[MeTab] 背景二次加载仍然失败：",
    url
  );

  if (window.MeTabToast) {
    MeTabToast.show(
      "背景加载失败，请检查壁纸链接或网络连接。",
      "error"
    );
  }

}


/* ===== 动态壁纸自动恢复 ===== */

function resumeBackgroundVideo() {

  const video = document.getElementById("bg-video");

  // 页面不可见时不主动播放
  if (document.hidden) return;

  // 当前不是视频壁纸时不处理
  if (!backgroundVideoEnabled) return;

  if (!video || video.style.display === "none" || !video.src) {
    return;
  }

  // 视频已经正常播放，无需处理
  if (!video.paused && !video.ended) return;

  const playPromise = video.play();

  if (playPromise && typeof playPromise.catch === "function") {

    playPromise.catch(function (error) {

      // 自动播放权限限制不反复提示
      if (error && error.name === "NotAllowedError") return;

      // 页面切换期间可能产生中断
      if (error && error.name === "AbortError") return;

      console.warn("[MeTab] 动态壁纸恢复失败：", error);

    });

  }

}


/* ===== 延迟检查视频状态 ===== */

function scheduleBackgroundVideoRestore() {

  backgroundVideoRestoreTimers.forEach(function (timer) {
    clearTimeout(timer);
  });

  backgroundVideoRestoreTimers = [];

  // 分别检查，兼顾浏览器延迟恢复的情况
  [200, 800, 1500].forEach(function (delay) {

    const timer = setTimeout(function () {
      resumeBackgroundVideo();
    }, delay);

    backgroundVideoRestoreTimers.push(timer);

  });

}


/* ===== 页面重新可见时恢复 ===== */

document.addEventListener("visibilitychange", function () {

  if (!document.hidden) {
    scheduleBackgroundVideoRestore();
  }

});


/* ===== 页面从缓存恢复时检查 ===== */

window.addEventListener("pageshow", function () {
  scheduleBackgroundVideoRestore();
});


/* ===== 窗口重新获得焦点时检查 ===== */

window.addEventListener("focus", function () {
  scheduleBackgroundVideoRestore();
});


/* ===== 网络恢复时检查 ===== */

window.addEventListener("online", function () {
  scheduleBackgroundVideoRestore();
});


/* ===== 背景资源加载 ===== */

function loadBackgroundResource(url, token, attempt) {

  if (token !== backgroundLoadToken) return;

  const image = document.getElementById("bg-image");
  const video = document.getElementById("bg-video");

  if (!image || !video) return;

  clearBackgroundLoadTimers();

  const isVideo =
    /\.(mp4|webm|ogg|mov|m4v)(?:$|[?#])/i.test(url);


  /* ===== 图片背景 ===== */

  if (!isVideo) {

    image.onload = function () {

      if (token !== backgroundLoadToken) return;

      backgroundLoadSuccess(token);

      console.log(
        "[MeTab] 图片背景加载成功，第 " + attempt + " 次尝试"
      );

    };

    image.onerror = function () {

      if (token !== backgroundLoadToken) return;

      handleBackgroundLoadFailure(url, token, attempt);

    };

    // 设置加载超时
    backgroundLoadTimeout = setTimeout(function () {

      handleBackgroundLoadFailure(url, token, attempt);

    }, 20000);


    // 第二次加载时重新发起请求
    if (attempt === 2) {

      image.removeAttribute("src");
      image.src = url;

    }

    // 检查第一次请求是否已经完成
    else if (image.getAttribute("src") === url) {

      if (image.complete) {

        if (image.naturalWidth > 0) {

          backgroundLoadSuccess(token);

        } else {

          handleBackgroundLoadFailure(url, token, attempt);

        }

      }

    }

    // 尚未设置过该地址
    else {

      image.src = url;

    }

    return;

  }


/* ===== 视频背景 ===== */

video.onerror = function () {

  if (token !== backgroundLoadToken) return;

  handleBackgroundLoadFailure(url, token, attempt);

};

video.oncanplay = function () {

  if (token !== backgroundLoadToken) return;

  backgroundLoadSuccess(token);

};

  // 设置加载超时
  backgroundLoadTimeout = setTimeout(function () {

    handleBackgroundLoadFailure(url, token, attempt);

  }, 20000);


  // 第二次加载时重新请求视频
  if (attempt === 2) {

    video.pause();
    video.removeAttribute("src");
    video.load();

  }

  video.src = url;
  video.load();

  const playPromise = video.play();

  if (playPromise && typeof playPromise.catch === "function") {

    playPromise.catch(function (error) {

      if (token !== backgroundLoadToken) return;

      // 自动播放权限限制不属于资源加载失败
      if (error && error.name === "NotAllowedError") return;

      // 播放中断不属于资源加载失败
      if (error && error.name === "AbortError") return;

      console.warn("[MeTab] 背景视频播放失败：", error);

      handleBackgroundLoadFailure(url, token, attempt);

    });

  }

}


/* ===== 设置背景 ===== */

function setBackground(url) {

  const image = document.getElementById("bg-image");
  const video = document.getElementById("bg-video");

  if (!url || !image || !video) return;

  // 取消之前的加载和重试任务
  clearBackgroundLoadTimers();

  // 使之前的加载任务失效
  const token = ++backgroundLoadToken;

  // 清理旧的视频恢复任务
  backgroundVideoRestoreTimers.forEach(function (timer) {
    clearTimeout(timer);
  });

  backgroundVideoRestoreTimers = [];

  const isVideo =
    /\.(mp4|webm|ogg|mov|m4v)(?:$|[?#])/i.test(url);


  /* ===== 视频背景 ===== */

  if (isVideo) {

    backgroundVideoEnabled = true;

    image.style.display = "none";

    video.pause();
    video.style.display = "block";

    loadBackgroundResource(url, token, 1);

    // 新视频加载后检查播放状态
    scheduleBackgroundVideoRestore();

  }


  /* ===== 图片背景 ===== */

  else {

    backgroundVideoEnabled = false;

    video.pause();
    video.removeAttribute("src");
    video.load();
    video.style.display = "none";

    image.loading = "eager";
    image.decoding = "async";

    if ("fetchPriority" in image) {
      image.fetchPriority = "high";
    }

    image.style.display = "block";

    // 如果 HTML 已经提前加载了相同图片，
    // 直接接管当前请求，不重复发起请求
    loadBackgroundResource(url, token, 1);

  }

}


/* ===== 壁纸菜单初始化 ===== */

window.addEventListener("load", function () {

  const bgBtn = document.getElementById("bgBtn");
  const bgDropdown = document.getElementById("bgDropdown");

  if (!bgBtn || !bgDropdown) {

    console.error("[MeTab] 壁纸菜单初始化失败");

    if (window.MeTabToast) {
      MeTabToast.show(
        "壁纸菜单初始化失败，页面必要元素不存在。",
        "error"
      );
    }

    return;

  }


  /* ===== 恢复背景 ===== */

  const defaultBg = "image/MeTab-晴天.png";

  let savedBg = null;
  let hasCustomBackground = false;

  try {

    savedBg = localStorage.getItem("preferredBackground");

    const config = JSON.parse(
      localStorage.getItem("metab_custom_background") || "null"
    );

    hasCustomBackground = !!config;

  } catch (error) {

    console.warn("[MeTab] 背景设置读取失败：", error);

  }


  // 自定义壁纸由 custom-settings.js 接管
  if (!hasCustomBackground) {

    const backgroundUrl =
      savedBg || defaultBg;

    setBackground(backgroundUrl);

  }


  /* ===== 展开 / 收起菜单 ===== */

  bgBtn.addEventListener("click", function (e) {

    e.stopPropagation();

    bgDropdown.classList.toggle("show");

  });


  /* ===== 点击空白关闭菜单 ===== */

  document.addEventListener("click", function (e) {

    if (
      !bgBtn.contains(e.target) &&
      !bgDropdown.contains(e.target)
    ) {

      bgDropdown.classList.remove("show");

    }

  });


  /* ===== 内置壁纸切换 ===== */

  bgDropdown.querySelectorAll("[data-bg]").forEach(function (item) {

    item.addEventListener("click", function () {

      const bg = item.dataset.bg;

      if (!bg) return;

      setBackground(bg);

      try {

        localStorage.setItem("preferredBackground", bg);

      } catch (error) {

        console.error("[MeTab] 背景设置保存失败：", error);

        if (window.MeTabToast) {
          MeTabToast.show(
            "壁纸已切换，但设置保存失败。",
            "warning"
          );
        }

      }

      bgDropdown.classList.remove("show");

    });

  });

});

/* ===== 输入框清除按钮 ===== */

const domainInput = document.getElementById("domainInput");
const clearBtn = document.getElementById("clearBtn");
document.getElementById("goBtn").addEventListener("mousedown", e => {
  e.preventDefault();
});

document.getElementById("clearBtn").addEventListener("mousedown", e => {
  e.preventDefault();
});

/* 输入时显示 */
domainInput.addEventListener("input", () => {

  if(domainInput.value.trim()){

    clearBtn.classList.add("show");

  }else{

    clearBtn.classList.remove("show");

  }

});

/* 点击清空 */
clearBtn.addEventListener("click", () => {

  domainInput.value = "";

  clearBtn.classList.remove("show");

  domainInput.focus();

});

/* ===== iOS Safari 视口修复 ===== */

function updateViewportHeight(){

  const vh = window.visualViewport
    ? window.visualViewport.height
    : window.innerHeight;

  document.documentElement.style.setProperty(
    "--vh",
    `${vh}px`
  );
}

/* 初始化 */
updateViewportHeight();

/* 监听 */
window.addEventListener("resize", updateViewportHeight);

if(window.visualViewport){

  visualViewport.addEventListener(
    "resize",
    updateViewportHeight
  );

}
/* ===== 公告系统 ===== */

window.addEventListener("load", async ()=>{

  const noticeModal =
    document.getElementById("noticeModal");

  const noticeContent =
    document.getElementById("noticeContent");

  const noticeClose =
    document.getElementById("noticeClose");

  const noticeHide =
    document.getElementById("noticeHide");

  /* ===== 判断当前语言 ===== */

  const isHant =
    location.pathname.includes("/zh_hant/");

  /* ===== 公告接口 ===== */

  const NOTICE_API = isHant

    ? "https://yc.iqo3333.cn/?lang=hant"

    : "https://yc.iqo3333.cn/?lang=cn";

  /* ===== 本地存储 Key ===== */

  const STORAGE_KEY = isHant

    ? "notice_hidden_hant"

    : "notice_hidden_cn";

  try{

    const res = await fetch(

      NOTICE_API + "&t=" + Date.now(),

      {
        cache:"no-store"
      }
    );

    if(!res.ok){

      throw new Error("公告加载失败");
    }

    const text = await res.text();

    const content = text.trim();

    /* ===== 空公告不弹 ===== */

    if(!content){

      return;
    }

    /* ===== 已隐藏内容 ===== */

    const savedNotice =
      localStorage.getItem(STORAGE_KEY);

    /* ===== 内容未变化 ===== */

    if(savedNotice === content){

      return;
    }

    /* ===== 写入公告 ===== */

    noticeContent.innerHTML = content;

    /* ===== 显示弹窗 ===== */

    noticeModal.classList.add("show");

    /* =========================
       本次关闭
    ========================= */

    noticeClose.addEventListener(

      "click",

      ()=>{

        noticeModal.classList.remove(
          "show"
        );
      }
    );

/* =========================
   不再提示
========================= */

noticeHide.addEventListener(

  "click",

  ()=>{

    /* 保存当前公告 */

    localStorage.setItem(
      STORAGE_KEY,
      content
    );

    /* 已提示过 */

    if(
      !noticeContent.querySelector(
        ".notice-red"
      )
    ){

      const tip =
        document.createElement("div");

      tip.className =
        "notice-red";

      tip.textContent =
        "下次内容变更时将再次弹出";

      tip.style.marginTop =
        "16px";

      noticeContent.appendChild(
        tip
      );
    }

    /* 禁用按钮 */

    noticeHide.disabled = true;

    /* 立即关闭 */

    noticeModal.classList.remove(
      "show"
    );
  }
);
    /* =========================
       点击背景关闭
    ========================= */

    noticeModal.addEventListener(

      "click",

      (e)=>{

        if(e.target === noticeModal){

          noticeModal.classList.remove(
            "show"
          );
        }
      }
    );

}catch(err){

  console.error("MeTab 公告加载失败：", err);

  MeTabToast.show(
    "公告加载失败，请检查网络连接后重试。",
    "error"
  );
}

});


/* =====================================================
   搜索记录系统
   功能：搜索记录、时间显示、时间检索
===================================================== */

(function(){

  const input =
    document.getElementById("domainInput");

  const historyBox =
    document.getElementById("searchHistory");

  const historyList =
    document.getElementById("historyList");

  const clearHistoryBtn =
    document.getElementById("clearHistory");

const clearDialog =
  document.getElementById("historyClearDialog");

const cancelClearBtn =
  document.getElementById("historyCancelClear");

const confirmClearBtn =
  document.getElementById("historyConfirmClear");

const timeSearchToggle =
  document.getElementById("historyTimeSearchToggle");

const TIME_SEARCH_KEY =
  "metab_history_time_search";

// 默认开启，优先读取用户保存的设置
let timeSearchEnabled =
  localStorage.getItem(TIME_SEARCH_KEY) !== "false";

if(timeSearchToggle){

  timeSearchToggle.checked =
    timeSearchEnabled;

  timeSearchToggle.addEventListener("change", function(){

    timeSearchEnabled = this.checked;

    localStorage.setItem(
      TIME_SEARCH_KEY,
      String(timeSearchEnabled)
    );

    renderHistory(input.value);

  });

}

  if(
    !input ||
    !historyBox ||
    !historyList ||
    !clearHistoryBtn
  ){
    return;
  }


  /* ===== 当前语言独立存储 ===== */

  const isHant =
    location.pathname.includes("/zh_hant/");

  const STORAGE_KEY =
    isHant
      ? "metab_search_history_hant"
      : "metab_search_history_cn";


  /* ===== 最大记录数量 ===== */

  const MAX_HISTORY = 100;


  /* ===== 时间格式化 ===== */

  function formatHistoryTime(timestamp){

    if(!timestamp) return "";

    const date = new Date(timestamp);

    if(isNaN(date.getTime())) return "";

    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();

    const hour =
      String(date.getHours()).padStart(2, "0");

    const minute =
      String(date.getMinutes()).padStart(2, "0");

    return `${year}年${month}月${day}日 ${hour}:${minute}`;

  }


  /* ===== 获取历史记录 ===== */

  function getHistory(){

    try{

      const data =
        localStorage.getItem(STORAGE_KEY);

      const history =
        data ? JSON.parse(data) : [];

      if(!Array.isArray(history)) return [];

      // 兼容旧版字符串记录
      return history.map(item => {

        if(typeof item === "string"){

          return {
            text: item,
            time: null
          };

        }

        return {
          text: String(item.text || ""),
          time: item.time || null
        };

      }).filter(item => item.text);

    }catch{

      return [];

    }

  }


  /* ===== 保存历史记录 ===== */

  function saveHistory(history){

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(history)
    );

  }


  /* ===== 添加记录 ===== */

  function addHistory(value){

    const text =
      value.trim();

    if(!text) return;

    let history =
      getHistory();


    /* 删除重复记录 */

    history =
      history.filter(
        item => item.text !== text
      );


    /* 最新记录放在最前 */

    history.unshift({

      text: text,

      time: Date.now()

    });


    /* 限制数量 */

    history =
      history.slice(0, MAX_HISTORY);


    saveHistory(history);

  }


  /* ===== 删除单条记录 ===== */

  function deleteHistory(value){

    const history =
      getHistory().filter(
        item => item.text !== value
      );

    saveHistory(history);

    renderHistory(input.value);

  }


  /* ===== 清空全部记录 ===== */

  function clearHistory(){

    localStorage.removeItem(STORAGE_KEY);

    renderHistory();

  }


  /* ===== 渲染记录 ===== */

  function renderHistory(keyword = ""){

    const history =
      getHistory();


    const text =
      keyword.trim().toLowerCase();


/* 根据开关决定是否同时检索时间 */

const filtered =
  text

    ? history.filter(item => {

        const content =
          item.text.toLowerCase();

        const time =
          timeSearchEnabled
            ? formatHistoryTime(item.time).toLowerCase()
            : "";

        return (
          content.includes(text) ||
          time.includes(text)
        );

      })

    : history;


    historyList.innerHTML = "";


    /* 没有记录 */

    if(!filtered.length){

      historyBox.classList.remove("show");

      historyBox.classList.add("empty");

      return;

    }


    historyBox.classList.remove("empty");


    filtered.forEach(item => {


      const row =
        document.createElement("div");

      row.className =
        "history-item";


      /* ===== 左侧文字 ===== */

      const textBox =
        document.createElement("div");

      textBox.className =
        "history-text";


      const icon =
        document.createElement("span");

      icon.className =
        "history-icon";

      icon.textContent =
        "↻";


      const label =
        document.createElement("span");

      label.textContent =
        item.text;


      textBox.appendChild(icon);

      textBox.appendChild(label);


      /* ===== 右侧操作区域 ===== */

      const actions =
        document.createElement("div");

      actions.className =
        "history-actions";


      /* 记录时间 */

      const time =
        document.createElement("span");

      time.className =
        "history-time";

      time.textContent =
        formatHistoryTime(item.time);


      /* 删除按钮 */

      const del =
        document.createElement("button");

      del.className =
        "history-delete";

      del.type =
        "button";

      del.textContent =
        "×";


      del.addEventListener(

        "click",

        function(e){

          e.stopPropagation();

          deleteHistory(item.text);

        }

      );


      actions.appendChild(time);

      actions.appendChild(del);


      /* ===== 点击记录 → 直接跳转 ===== */

      row.addEventListener(

        "click",

        function(){

          input.value = item.text;

          historyBox.classList.remove("show");

          handleInput();

        }

      );


      row.appendChild(textBox);

      row.appendChild(actions);


      historyList.appendChild(row);

    });


    historyBox.classList.add("show");

  }


  /* ===== 点击输入框 ===== */

  input.addEventListener(

    "focus",

    function(){

      renderHistory(input.value);

    }

  );


  /* ===== 输入时筛选 ===== */

  input.addEventListener(

    "input",

    function(){

      renderHistory(input.value);

    }

  );


  /* ===== 点击外部关闭 ===== */

  document.addEventListener(

    "click",

    function(e){

      if(
        !historyBox.contains(e.target) &&
        e.target !== input
      ){

        historyBox.classList.remove("show");

      }

    }

  );


/* ===== 清空记录确认弹窗 ===== */

clearHistoryBtn.addEventListener("click", function(){
  clearDialog.classList.remove("is-closing");
  clearDialog.hidden = false;
});

/* 关闭弹窗 */

function closeClearDialog(){

  if(clearDialog.hidden || clearDialog.classList.contains("is-closing")){
    return;
  }

  clearDialog.classList.add("is-closing");

  setTimeout(function(){

    clearDialog.hidden = true;
    clearDialog.classList.remove("is-closing");

  }, 200);
}

/* 取消按钮 */

cancelClearBtn.addEventListener("click", function(){
  closeClearDialog();
});

/* 点击遮罩关闭 */

clearDialog.querySelector(".history-dialog-mask")
  .addEventListener("click", function(){
    closeClearDialog();
  });

/* 确认清空 */

confirmClearBtn.addEventListener("click", function(){

  clearHistory();
  closeClearDialog();

});

/* ESC 关闭 */

document.addEventListener("keydown", function(e){

  if(e.key === "Escape" && !clearDialog.hidden){
    closeClearDialog();
  }

});

  /* ===== 暴露给搜索函数 ===== */

  window.saveSearchHistory =
    addHistory;


  /* ===== 页面加载时初始化 ===== */

  renderHistory();

  /* 防止刷新页面时自动展开 */

  historyBox.classList.remove("show");

})();



/* ===== Edge 扩展兼容：HTML 事件绑定 ===== */

document.addEventListener("DOMContentLoaded", function () {

  /* 搜索按钮 */
  var goBtn = document.getElementById("goBtn");

  if (goBtn) {
    goBtn.addEventListener("click", function () {
      if (typeof handleInput === "function") {
        handleInput();
      }
    });
  }

  /* MeTab 介绍页 */
  var profileBtn = document.getElementById("profileBtn");

  if (profileBtn) {
    profileBtn.addEventListener("click", function () {
      window.location.href = "profile.html";
    });
  }

});

// ===== MeTab 新版本检测 =====

(function () {

  var CURRENT_VERSION = 'Ver.9.4.0';

  var API_URL =
    'https://api.github.com/repos/iqo3333/MeTab/releases/latest';

  var versionLink =
    document.getElementById('versionLink');

  var versionUpdate =
    document.getElementById('versionUpdate');

  if (!versionLink || !versionUpdate) return;



  // 提取版本号
  function parseVersion(version) {
    return String(version)
      .replace(/^Ver\./i, '')
      .replace(/^v/i, '')
      .split('.')
      .map(function (item) {
        return parseInt(item, 10) || 0;
      });
  }

  // 比较版本号
  function isNewerVersion(latest, current) {

    var a = parseVersion(latest);
    var b = parseVersion(current);

    var length = Math.max(a.length, b.length);

    for (var i = 0; i < length; i++) {

      var av = a[i] || 0;
      var bv = b[i] || 0;

      if (av > bv) return true;
      if (av < bv) return false;

    }

    return false;
  }

  // 获取最新正式版
  fetch(API_URL, {
    headers: {
      Accept: 'application/vnd.github+json'
    }
  })
    .then(function (response) {

      if (!response.ok) {
        throw new Error('版本信息获取失败');
      }

      return response.json();

    })
    .then(function (release) {

      if (!release || !release.tag_name) return;

      var latestVersion = release.tag_name;

// 发现更新
if (isNewerVersion(latestVersion, CURRENT_VERSION)) {

  versionUpdate.hidden = false;

  versionUpdate.textContent =
    '发现新版本 ' + latestVersion;

  // 新版本提示独立跳转
  versionUpdate.href =
    release.html_url ||
    'https://github.com/iqo3333/MeTab/releases';

}

    })
.catch(function (error) {

  console.warn("MeTab 版本检测失败：", error);

  MeTabToast.show(
    "新版本检测失败，请稍后重试。",
    "warning"
  );

});

})();
// ------------------ 爱心点击效果 ------------------
const colors = ['#e25555', '#ff69b4', '#ff9933', '#66ccff', '#9933ff', '#ff3399'];

// 点击时生成一个爱心
document.addEventListener("click", function(e) {
    createHeart(e.clientX, e.clientY);
});

function createHeart(x, y) {
  const heart = document.createElement("div");
  heart.className = "heart";
  heart.innerText = "❤";
  heart.style.left = x + "px";
  heart.style.top = y + "px";
  heart.style.color = colors[Math.floor(Math.random() * colors.length)];
  document.body.appendChild(heart);
  setTimeout(() => heart.remove(), 1000);
}
