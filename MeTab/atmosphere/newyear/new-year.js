/**
 * MeTab New Year Atmosphere
 * 元旦：每年 1 月 1 日—1 月 3 日
 * 春节：农历除夕—正月初五
 * 日期统一按 Asia/Shanghai（北京时间）判断。
 */
(() => {
    "use strict";

    const TIME_ZONE = "Asia/Shanghai";
    const DECOR_ID = "metabNewYearDecor";
    let decor = null;
    let lastMode = "";

    function getBeijingDateParts(date = new Date()) {
        const parts = new Intl.DateTimeFormat("en-US", {
            timeZone: TIME_ZONE,
            year: "numeric",
            month: "numeric",
            day: "numeric"
        }).formatToParts(date);

        const values = Object.fromEntries(
            parts
                .filter(part => part.type !== "literal")
                .map(part => [part.type, Number(part.value)])
        );

        return {
            year: values.year,
            month: values.month,
            day: values.day
        };
    }

    function getFestivalMode() {
        const { year, month, day } = getBeijingDateParts();

        if (month === 1 && day >= 1 && day <= 3) {
            return {
                type: "new-year",
                title: "元旦快乐",
                subtitle: "新岁启封，万事顺意"
            };
        }

        if (typeof lunarDate !== "function") return null;

        // 使用北京时间的公历日期构造本地日期载体，供现有农历算法计算。
        const lunarToday = lunarDate(new Date(year, month - 1, day, 12));
        const lunarTomorrow = lunarDate(new Date(year, month - 1, day + 1, 12));

        // 除夕：今天是腊月最后一天，下一天为正月初一（兼容腊月廿九）。
        const isNewYearEve =
            lunarToday.month === 12 &&
            lunarTomorrow.month === 1 &&
            lunarTomorrow.day === 1;

        if (isNewYearEve) {
            return {
                type: "spring-festival",
                title: "除夕快乐",
                subtitle: "辞旧迎新，阖家安康"
            };
        }

        if (lunarToday.month === 1 && lunarToday.day >= 1 && lunarToday.day <= 5) {
            const titles = ["春节快乐", "新春快乐", "新春快乐", "新春快乐", "新春快乐"];
            const subtitles = [
                "新春纳福，万事顺遂",
                "喜迎新春，平安喜乐",
                "春风得意，岁岁安康",
                "新岁常欢愉，年年皆胜意",
                "愿新的一年，所行皆坦途"
            ];
            const index = lunarToday.day - 1;

            return {
                type: "spring-festival",
                title: titles[index],
                subtitle: subtitles[index]
            };
        }

        return null;
    }

function createDecor() {
    if (decor) return decor;

    decor = document.createElement("div");
    decor.id = DECOR_ID;
    decor.className = "metab-newyear-decor";

    decor.innerHTML = `
        <!-- 顶部装饰 -->
        <div class="metab-newyear-top-ornament">
            <span class="metab-newyear-top-line"></span>
            <span class="metab-newyear-cloud">⌁</span>
            <span class="metab-newyear-top-diamond">✧</span>
            <span class="metab-newyear-cloud metab-newyear-cloud-right">⌁</span>
            <span class="metab-newyear-top-line"></span>
        </div>

        <!-- 左侧装饰 -->
        <div class="metab-newyear-side metab-newyear-side-left">
            <div class="metab-newyear-lantern metab-newyear-lantern-large"><span></span></div>
            <div class="metab-newyear-lantern metab-newyear-lantern-small"><span></span></div>
            <div class="metab-newyear-tassel"></div>
            <div class="metab-newyear-branch">
                <i>✿</i><i>✧</i><i>✿</i><i>✧</i>
            </div>
        </div>

        <!-- 右侧装饰 -->
        <div class="metab-newyear-side metab-newyear-side-right">
            <div class="metab-newyear-lantern metab-newyear-lantern-large"><span></span></div>
            <div class="metab-newyear-lantern metab-newyear-lantern-small"><span></span></div>
            <div class="metab-newyear-tassel"></div>
            <div class="metab-newyear-branch">
                <i>✿</i><i>✧</i><i>✿</i><i>✧</i>
            </div>
        </div>

        <!-- 新春祝福 -->
        <div class="metab-newyear-greeting">
            <span class="metab-newyear-greeting-mark">✦</span>
            <span class="metab-newyear-title"></span>
            <span class="metab-newyear-subtitle"></span>
            <span class="metab-newyear-greeting-mark">✦</span>
        </div>

        <!-- 金色微光 -->
        <div class="metab-newyear-sparkles"></div>

        <!-- 飘落花瓣 -->
        <div class="metab-newyear-petals">
            <i>✿</i><i>✧</i><i>✿</i><i>✧</i>
            <i>✿</i><i>✧</i><i>✿</i><i>✧</i>
        </div>

        <!-- 底部纹饰 -->
        <div class="metab-newyear-bottom-ornament">
            <span>❧</span>
            <i>✦</i>
            <span>祥云纳福 · 新春如意</span>
            <i>✦</i>
            <span>❧</span>
        </div>
    `;

// 为灯笼添加交互
decor.querySelectorAll(".metab-newyear-lantern").forEach((lantern, index) => {
    lantern.setAttribute("role", "button");
    lantern.setAttribute("tabindex", "0");
    lantern.setAttribute("aria-label", `第 ${index + 1} 个灯笼，点击点亮或熄灭`);

const toggleLantern = () => {
    const isLit = lantern.classList.toggle("is-lit");
    lantern.setAttribute("aria-pressed", String(isLit));
};

    lantern.addEventListener("click", toggleLantern);

    lantern.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            toggleLantern();
        }
    });
});

    document.body.appendChild(decor);
    return decor;
}

    function updateNewYearAtmosphere() {
        const festival = getFestivalMode();
        const mode = festival?.type || "";

        if (!festival) {
            document.body.classList.remove("metab-newyear-active", "metab-newyear-spring");
            decor?.remove();
            decor = null;
            lastMode = "";
            return;
        }

        const root = createDecor();
        document.body.classList.add("metab-newyear-active");
        document.body.classList.toggle("metab-newyear-spring", festival.type === "spring-festival");

        const title = root.querySelector(".metab-newyear-title");
        const subtitle = root.querySelector(".metab-newyear-subtitle");

        if (lastMode !== mode || title.textContent !== festival.title) {
            title.textContent = festival.title;
            subtitle.textContent = festival.subtitle;
        }

        lastMode = mode;
    }

    function init() {
        updateNewYearAtmosphere();
        window.setInterval(updateNewYearAtmosphere, 60 * 1000);
        document.addEventListener("visibilitychange", () => {
            if (!document.hidden) updateNewYearAtmosphere();
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init, { once: true });
    } else {
        init();
    }
})();
