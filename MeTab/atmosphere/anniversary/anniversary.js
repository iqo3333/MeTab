
/* =====================================================
   MeTab Ver.9.0.0 周年庆典
   功能：
   1. 北京时间自动判断活动日期
   2. 自动计算 Ver.9.0.0 发布周年
   3. 每次打开页面自动展示
   4. 支持关闭与入场动画
   5. 点击「开始体验」后本年度不再弹出
===================================================== */

(() => {

  const modal = document.getElementById('anniversaryModal');
  const closeBtn = document.getElementById('anniversaryClose');
  const enterBtn = document.getElementById('anniversaryEnter');

  const numberEl = document.getElementById('anniversaryNumber');
  const unitEl = document.getElementById('anniversaryUnit');
  const mainTextEl = document.getElementById('anniversaryMainText');

  const STORAGE_KEY = 'metab_anniversary_entered_year';

  if (!modal || !closeBtn || !enterBtn) return;

  /* ===== 获取北京时间 ===== */

  function getBeijingDate() {

    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric'
    }).formatToParts(new Date());

    const result = {};

    parts.forEach(part => {
      if (part.type !== 'literal') {
        result[part.type] = Number(part.value);
      }
    });

    return result;
  }

  /* ===== 数字转中文 ===== */

  function toChineseNumber(number) {

    const numbers = [
      '零', '一', '二', '三', '四',
      '五', '六', '七', '八', '九', '十'
    ];

    if (number <= 10) {
      return numbers[number];
    }

    if (number < 20) {
      return `十${numbers[number % 10]}`;
    }

    if (number < 100) {
      const tens = Math.floor(number / 10);
      const units = number % 10;

      return `${numbers[tens]}十${units ? numbers[units] : ''}`;
    }

    return String(number);
  }

  /* ===== 更新周年信息 ===== */

  function updateAnniversary(year) {

    const anniversaryYears = year - 2025;

    if (anniversaryYears < 1) return false;

    const chineseYears = toChineseNumber(anniversaryYears);

    numberEl.innerHTML = `<span>${anniversaryYears}</span>`;

    unitEl.textContent =
      `YEAR${anniversaryYears > 1 ? 'S' : ''} ANNIVERSARY`;

    mainTextEl.textContent =
      `MeTab Ver.9.0.0 发布${chineseYears}周年`;

    return true;
  }

  /* ===== 判断本年度是否已开始体验 ===== */

  function hasEnteredThisYear(year) {

    try {
      return localStorage.getItem(STORAGE_KEY) === String(year);
    } catch (error) {
      console.warn('MeTab 周年庆典状态读取失败：', error);
      return false;
    }

  }

  /* ===== 记录本年度已开始体验 ===== */

  function saveEnteredYear(year) {

    try {
      localStorage.setItem(STORAGE_KEY, String(year));
    } catch (error) {
      console.warn('MeTab 周年庆典状态保存失败：', error);
    }

  }

  /* ===== 判断活动时间 ===== */

  function checkAnniversary() {

    try {

      const date = getBeijingDate();

      const year = date.year;
      const month = date.month;
      const day = date.day;

      // 每年 12 月 1 日至 12 月 7 日
      const isAnniversaryPeriod =
        month === 12 &&
        day >= 1 &&
        day <= 7;

      if (!isAnniversaryPeriod) return;

      if (!updateAnniversary(year)) return;

      // 本年度已点击「开始体验」，不再展示
      if (hasEnteredThisYear(year)) return;

      modal.hidden = false;

      document.body.style.overflow = 'hidden';

    } catch (error) {

      console.warn('MeTab 周年庆典初始化失败：', error);

    }

  }

  /* ===== 关闭周年庆典 ===== */

  function closeAnniversary(entered) {

    if (modal.hidden || modal.classList.contains('is-closing')) {
      return;
    }

    // 仅点击「开始体验」时记录本年度状态
    if (entered) {
      const date = getBeijingDate();
      saveEnteredYear(date.year);
    }

    modal.classList.add('is-closing');

    document.body.style.overflow = '';

    window.setTimeout(() => {

      modal.hidden = true;
      modal.classList.remove('is-closing');

    }, 550);

  }

  /* ===== 绑定事件 ===== */

  // 右上角关闭：仅关闭本次弹窗
  closeBtn.addEventListener('click', () => {
    closeAnniversary(false);
  });

  // 开始体验：本年度不再弹出
  enterBtn.addEventListener('click', () => {
    closeAnniversary(true);
  });

  document.addEventListener('keydown', event => {

    if (event.key === 'Escape' && !modal.hidden) {
      closeAnniversary(false);
    }

  });

  /* ===== 启动 ===== */

  checkAnniversary();

})();
