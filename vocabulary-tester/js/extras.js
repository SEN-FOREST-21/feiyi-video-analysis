/* extras.js — CET-6 作文模板 + 翻译高频词
 * 独立模块，不影响词汇测试主流程。
 * 数据：模板参考 2017–2026 CET-6 写作真题，译法参考新东方官方译法。
 */
(function (root) {
  "use strict";

  // ===================== 作文模板 =====================
  const WRITING_TEMPLATES = [
    {
      id: "topic-self-improve",
      title: "自我提升 · 终身学习 / 新技能适应变化",
      examples: [
        "2023-12 卷二：Learning is a lifelong task instead of an activity limited to school years",
        "2022-06 卷三：学习新技能以适应快速变化的世界",
      ],
      prompt: "给出一个观点句 + 表态支持 / 反对，用论据展开。",
      skeleton: [
        { para: 1, role: "引入 + 表态", text: "Nowadays, a growing number of people argue that __________ [topic]. I fully agree with this opinion. / I cannot agree more. / I take the opposite view." },
        { para: 2, role: "分论点 1", text: "Admittedly / It is true that __________ [concession or opposite]... However / Yet, __________ [你的论点 1]. For example, __________ [具体例子]." },
        { para: 3, role: "分论点 2", text: "Furthermore / Besides, __________ [你的论点 2]. A recent survey by __________ [权威主体] shows that __________ [数据 / 调查结论]. This strongly indicates that __________ [回题目]." },
        { para: 4, role: "总结", text: "To conclude / In a word, __________ [重述观点]. Only by __________ [呼吁 / 做法] can we __________ [益处]." },
      ],
      sample: [
        // 2023-12 卷二 范文（真题）
        "Nowadays, a growing number of people argue that learning is a lifelong task instead of an activity limited to school years. I fully agree with this opinion.",
        "Admittedly, school offers systematic courses and professional guidance, helping us master basic theories and thinking methods. However, school learning is time-limited. Once we graduate, we step into a fast-changing world full of new technologies and new rules that textbooks cannot predict.",
        "Lifelong learning helps us keep pace with the times. Employees who keep learning new skills are more competitive in the job market. Besides, reading and self-study in spare time also enrich our minds and broaden our horizons, bringing us inner satisfaction beyond material gains.",
        "To conclude, learning never ends. Only by staying curious and continuing to learn throughout our lives can we adapt to an ever-changing world and live a more fulfilling life.",
      ],
    },
    {
      id: "topic-env-lifestyle",
      title: "环保 · 绿色生活方式 / 可持续发展",
      examples: [
        "2022-06 卷一：Nowadays more and more people choose to live an environmentally friendly lifestyle",
        "2020 预测热门：碳中和 / 低碳出行 / 垃圾分类",
      ],
      prompt: "句首给出一个趋势陈述，要求评论、举例或个人经验。",
      skeleton: [
        { para: 1, role: "引入 + 肯定趋势", text: "Nowadays more and more people choose to __________ [topic]. This is an encouraging trend that deserves our support." },
        { para: 2, role: "原因 1 + 论据", text: "To begin with, __________ [原因 1] has prompted this change. According to a recent survey by CCTV / the Ministry of Ecology and Environment, __________ [数据 / 现象]." },
        { para: 3, role: "原因 2 + 个人经验", text: "In my daily life, I can see this trend clearly. For instance / Take __________ [个人经历] as an example. Such small actions, when multiplied by millions, add up to a significant impact." },
        { para: 4, role: "建议 + 总结", text: "To make this trend more sustainable, the government should __________ [政策]. And we as individuals can also contribute by __________ [具体行动]. In this way, we can leave a greener planet for future generations." },
      ],
      sample: [
        "Nowadays more and more people choose to live an environmentally friendly lifestyle. This is an encouraging trend that deserves our active support.",
        "To begin with, growing awareness of climate change has prompted this change. According to a recent survey by the Ministry of Ecology and Environment, over 60% of urban residents now regularly sort their household waste, and nearly half choose public transport or bicycles over private cars.",
        "In my daily life, I can see this trend clearly. Take the community where I live as an example: neighborhood volunteers organize a monthly 'green swap' day where residents exchange second-hand books, clothes and household items. Such small actions, when multiplied by millions, add up to a significant impact on resource conservation.",
        "To make this trend more sustainable, local governments should provide more convenient public facilities such as bike lanes and recycling stations. And we as individuals can also contribute by reducing single-use plastics and saving energy at home. In this way, we can leave a greener planet for future generations.",
      ],
    },
    {
      id: "topic-responsibility",
      title: "责任 · 社会责任 / 家庭责任 / 集体责任",
      examples: [
        "2019-12：家庭责任感 / 集体责任感 / 社会责任感（三套对比）",
        "2021 趋势：志愿活动 / 公共服务 / 青年担当",
      ],
      prompt: "给出一个责任主题，要求从不同角度展开、可对比。",
      skeleton: [
        { para: 1, role: "定义 + 表态", text: "The concept of __________ responsibility has drawn increasing attention in recent years. In my view, taking this responsibility seriously is essential for both individuals and society as a whole." },
        { para: 2, role: "重要性 1（对个人）", text: "For individuals, having a strong sense of __________ responsibility helps cultivate character. Those who actively __________ [行动] often report greater satisfaction and a clearer sense of purpose. Moreover, it builds trust and credibility in interpersonal relationships." },
        { para: 3, role: "重要性 2（对社会）", text: "From society's perspective, collective responsibility is what holds communities together. If every citizen __________ [行动], we would see far fewer __________ [问题] and a more harmonious living environment." },
        { para: 4, role: "总结 + 呼吁", text: "Taking __________ responsibility is not an extra burden but an integral part of being a mature member of society. By practicing it in small ways every day, we can make a positive difference." },
      ],
      sample: [
        "The concept of social responsibility has drawn increasing attention in recent years. In my view, taking social responsibility seriously is essential for both individuals and society as a whole.",
        "For individuals, having a strong sense of social responsibility helps cultivate character. Those who actively volunteer, donate to causes they believe in, or simply follow public rules often report greater life satisfaction and a clearer sense of purpose. Moreover, it builds trust and credibility in interpersonal relationships.",
        "From society's perspective, collective responsibility is what holds communities together. If every citizen respected public property, reported safety hazards, and looked out for their neighbors, we would see far fewer accidents, disputes and environmental problems.",
        "Taking social responsibility is not an extra burden but an integral part of being a mature member of society. By practicing it in small ways every day — keeping a park clean, helping an elderly stranger cross the street, or simply following traffic rules — we can make a positive difference.",
      ],
    },
    {
      id: "topic-trust",
      title: "信任 · 师生 / 雇主雇员 / 买卖双方",
      examples: [
        "2018-06：师生之间信任的重要性 / 雇员与雇主之间信任的重要性 / 买卖双方信任的重要性（三套对比）",
      ],
      prompt: "同一个主题「信任」，换不同主体（雇主-雇员 / 师生 / 医患 / 电商），模板通用。",
      skeleton: [
        { para: 1, role: "引入", text: "Trust is one of the most valuable assets in any __________ [relationship: workplace / classroom / market]. Without it, __________ [后果: cooperation breaks down / learning becomes ineffective / prices rise and quality drops]." },
        { para: 2, role: "信任能带来什么", text: "When __________ A 和 __________ B 之间存在信任，remarkable benefits follow. __________ [主体 A] feel more __________ [motivated / open to feedback / confident] and are willing to __________ [go the extra mile / share honestly / make repeated purchases]. On the other side, __________ [主体 B] gain __________ [loyalty / respect / a steady customer base]." },
        { para: 3, role: "缺失信任的代价", text: "Conversely, a lack of trust is extremely costly. __________ [具体现象: employee turnover / students tuning out / consumers shopping around] wastes resources, damages reputation, and creates a vicious cycle that is hard to break." },
        { para: 4, role: "怎么建信任", text: "Building trust takes time and consistent effort: honest communication, keeping promises, treating each other as equals, and being transparent when problems arise. In the long run, trust is the foundation of every healthy __________ [relationship / institution / market]." },
      ],
      sample: [
        "Trust is one of the most valuable assets in any employer-employee relationship. Without it, cooperation breaks down, motivation fades, and talented people leave.",
        "When trust exists between an employer and employees, remarkable benefits follow. Employees feel more motivated and are willing to go the extra mile — staying late to finish a project, sharing constructive ideas openly, and taking initiative on new responsibilities. The employer gains lower turnover, higher productivity and a strong internal culture.",
        "Conversely, a lack of trust is extremely costly. Distrust leads employees to withhold information, make minimal effort, and actively look for other jobs. Meanwhile, employers waste resources monitoring performance, second-guessing decisions and repairing damaged morale.",
        "Building trust takes time and consistent effort: honest communication, keeping promises, treating each other as equals, and being transparent when problems arise. In the long run, trust is the foundation of every healthy workplace.",
      ],
    },
    {
      id: "topic-idol",
      title: "青少年追星 / 偶像崇拜的两面性",
      examples: [
        "2021-12 卷二：Living in an age of entertainment, many teenagers are so keen on star chasing...",
        "历年常考：粉丝经济 / 互联网红人 / 偶像的榜样作用",
      ],
      prompt: "现象评述类模板，先描述现象再分两方面评论最后给出看法。",
      skeleton: [
        { para: 1, role: "描述现象", text: "Living in an age when modern people have never attached more importance to entertainment, many teenagers are so keen on __________ [topic] that they __________ [现象: imitate idols, spare no efforts to meet them, even at great expenses]." },
        { para: 2, role: "正面影响", text: "From a positive perspective, __________ can inspire young people. Many __________ [idols / role models] are accomplished in their fields and promote positive values such as __________ [hard work / charity / patriotism]. For teenagers who lack clear goals, a good idol can actually serve as a role model." },
        { para: 3, role: "负面影响 + 批评", text: "However, the problem is that some youngsters have already lost their mind when facing those idols. They __________ [negative behavior], which is not only a waste of time and money but may also mislead them in terms of values and self-image." },
        { para: 4, role: "结论 + 怎么平衡", text: "Star chasing itself is not bad — what matters is keeping it rational. Teenagers should be encouraged to admire __________ [qualities / achievements] of their idols rather than merely their appearance or fame, and parents should guide them to develop their own hobbies and goals." },
      ],
      sample: [
        "Living in an age when modern people have never attached more importance to entertainment, many teenagers are so keen on star chasing that they imitate their idols' way of thinking and style of dressing. What's more, they may also spare no efforts to meet their idols in person, even at great expenses.",
        "From a positive perspective, idol worship can inspire young people. Many stars are accomplished in their fields and promote positive values such as hard work, charity and patriotism. For teenagers who lack clear goals, a good idol can actually serve as a role model and a source of motivation.",
        "However, the problem is that some youngsters have already lost their mind when facing those idols. They skip classes to wait for autographs, spend their pocket money on expensive concert tickets or idol merchandise, and even engage in irrational online disputes with rival fan clubs. This behavior is not only a waste of time and money but may also mislead them in terms of values and self-image.",
        "Star chasing itself is not bad — what matters is keeping it rational. Teenagers should be encouraged to admire the qualities and achievements of their idols rather than merely their appearance or fame, and parents should guide them to develop their own hobbies, talents and life goals.",
      ],
    },
    {
      id: "topic-goal",
      title: "目标设定 · 现实目标 + 坚持不懈",
      examples: [
        "2024-12 卷一：To increase the likelihood of success, one should set realistic goals and work persistently towards them",
        "2018：工作兴趣 vs 压力；课业 vs 课外活动",
      ],
      prompt: "万能通用三段式，几乎什么成功 / 成长类题都能套。",
      skeleton: [
        { para: 1, role: "点题 + 表态", text: "__________ [题目给出的观点句]. I could not agree more / I find this remark particularly enlightening." },
        { para: 2, role: "分论点 1：现实目标的意义", text: "First, realistic goals give us __________ [方向 / 可衡量的进展 / 成就感]. Setting an unrealistic goal such as __________ [反例] often leads to frustration and discouragement. A realistic goal, by contrast, allows us to celebrate each milestone along the way." },
        { para: 3, role: "分论点 2：坚持不懈的意义", text: "Second, even a good goal means nothing without persistent effort. Many people __________ [中途放弃的例子], only to find that others with similar talent but greater persistence eventually succeed. As the saying goes, 'A journey of a thousand miles begins with a single step — and the second one, and the third.'" },
        { para: 4, role: "总结 + 行动呼吁", text: "In short, realistic goals and persistent effort go hand in hand. The former tells us where to aim; the latter gets us there. Keep both in mind, and we are much more likely to succeed." },
      ],
      sample: [
        "To increase the likelihood of success, one should set realistic goals and work persistently towards them. I find this remark particularly enlightening.",
        "First, realistic goals give us direction and a sense of measurable progress. Setting an unrealistic goal such as 'becoming a billionaire by thirty' often leads to frustration and discouragement, because the path from here to there is neither clear nor controllable. A realistic goal — say, 'complete an online certification and move into a more specialized role within two years' — allows us to celebrate each milestone along the way.",
        "Second, even a good goal means nothing without persistent effort. Many people start projects with great enthusiasm but abandon them at the first obstacle, only to find that others with similar talent but greater persistence eventually succeed. As the saying goes, 'A journey of a thousand miles begins with a single step — and the second one, and the third.'",
        "In short, realistic goals and persistent effort go hand in hand. The former tells us where to aim; the latter gets us there. Keep both in mind, and we are much more likely to achieve meaningful success.",
      ],
    },
  ];

  // ===================== 翻译高频词 =====================
  const TRANSLATION_GROUPS = [
    {
      id: "culture", name: "传统文化 / 非遗",
      note: "历年最高频，几乎每年必出一套文化类翻译。",
      items: [
        ["传统文化", "traditional culture"],
        ["文化传承", "cultural inheritance / inheritance of culture"],
        ["非物质文化遗产", "intangible cultural heritage (ICH)"],
        ["民俗", "folk customs"],
        ["传统技艺", "traditional craftsmanship"],
        ["工匠精神", "craftsman spirit"],
        ["文化自信", "cultural confidence"],
        ["文化交流", "cultural exchange"],
        ["四大发明", "the Four Great Inventions"],
        ["造纸术 / 印刷术", "paper-making / printing"],
        ["火药 / 指南针", "gunpowder / compass"],
        ["丝绸之路", "the Silk Road"],
        ["瓷器", "porcelain / china"],
        ["丝绸", "silk"],
        ["书法", "calligraphy"],
        ["国画", "traditional Chinese painting"],
        ["京剧", "Peking Opera"],
        ["剪纸", "paper-cutting"],
        ["刺绣", "embroidery"],
        ["皮影戏", "shadow puppetry"],
        ["武术", "martial arts"],
        ["太极拳", "Tai Chi"],
        ["中医", "traditional Chinese medicine (TCM)"],
        ["茶文化", "tea culture"],
        ["瓷器之都 / 鱼米之乡", "the capital of porcelain / a land of plenty"],
      ],
    },
    {
      id: "thought", name: "思想学派 / 哲学",
      note: "文化主题下的细分高频，曾直接考过儒家 / 道家思想。",
      items: [
        ["儒家思想 / 儒学", "Confucianism"],
        ["道家思想 / 道家", "Taoism / Daoism"],
        ["禅宗", "Zen Buddhism"],
        ["孔夫子 / 孔子", "Confucius"],
        ["老子", "Laozi / Lao Tzu"],
        ["思想学派", "school of thought"],
        ["和谐 / 和谐社会", "harmony / a harmonious society"],
        ["天人合一", "the unity of humanity and nature"],
        ["中庸之道", "the doctrine of the mean"],
        ["知行合一", "the unity of knowledge and action"],
        ["仁者乐山，智者乐水", "the benevolent love mountains; the wise love water"],
      ],
    },
    {
      id: "festival", name: "传统节日",
      note: "常考节日起源和习俗，熟悉官方译名即可。",
      items: [
        ["春节", "Spring Festival / Chinese New Year"],
        ["元宵节", "Lantern Festival"],
        ["清明节", "Tomb-Sweeping Day"],
        ["端午节", "Dragon Boat Festival"],
        ["中秋节", "Mid-Autumn Festival"],
        ["重阳节", "Double Ninth Festival"],
        ["腊八节", "Laba Festival"],
        ["习俗 / 传统", "custom / tradition"],
        ["团聚 / 阖家团圆", "family reunion / reunion with one's family"],
        ["祭祖", "ancestor worship / paying respect to ancestors"],
      ],
    },
    {
      id: "economy", name: "经济社会发展",
      note: "翻译另一大常考题材：改革开放 / 小康 / 乡村振兴 / 数字经济。",
      items: [
        ["改革开放", "reform and opening-up"],
        ["小康社会", "a moderately prosperous society"],
        ["全面建成小康社会", "to build a moderately prosperous society in all respects"],
        ["乡村振兴", "rural revitalization"],
        ["脱贫攻坚 / 精准扶贫", "poverty alleviation / targeted poverty reduction"],
        ["共同富裕", "common prosperity"],
        ["基础设施", "infrastructure"],
        ["高速铁路 / 高铁", "high-speed railway"],
        ["新能源 / 清洁能源", "new energy / clean energy"],
        ["绿色发展", "green development"],
        ["人与自然和谐共生", "the harmonious coexistence of humanity and nature"],
        ["丝绸之路经济带", "Silk Road Economic Belt"],
        ["数字经济", "digital economy"],
        ["可持续发展", "sustainable development"],
        ["双循环新发展格局", "a new development pattern of 'dual circulation'"],
      ],
    },
    {
      id: "science", name: "科技 / 数字时代",
      note: "AI / 人工智能 / 新能源 是近年新增高频。",
      items: [
        ["人工智能", "artificial intelligence (AI)"],
        ["大数据", "big data"],
        ["云计算", "cloud computing"],
        ["物联网", "the Internet of Things (IoT)"],
        ["电子商务 / 电商", "e-commerce"],
        ["网上购物", "online shopping"],
        ["移动支付", "mobile payment"],
        ["共享单车", "bike-sharing / shared bicycles"],
        ["航天技术", "aerospace technology"],
        ["北斗卫星导航系统", "BeiDou Navigation Satellite System"],
        ["5G 技术", "5G technology"],
        ["科技创新", "scientific and technological innovation"],
      ],
    },
    {
      id: "edu-youth", name: "教育 / 青年成长",
      note: "独立翻译考教育的概率略低，但作文高频出现。",
      items: [
        ["终身学习", "lifelong learning"],
        ["素质教育", "education for all-round development / quality-oriented education"],
        ["应试教育", "exam-oriented education"],
        ["内卷", "involution (cultural term, keep as-is or explain)"],
        ["躺平", "lying flat (cultural term, keep as-is or explain)"],
        ["青年一代", "the younger generation / today's youth"],
        ["价值观", "values / sense of values"],
        ["就业 / 就业压力", "employment / employment pressure"],
        ["创业", "entrepreneurship / starting a business"],
        ["志愿活动", "volunteer activities / volunteer work"],
      ],
    },
  ];

  // ===================== 渲染 + 路由 =====================
  function $(id) { return document.getElementById(id); }

  function escapeHtml(s) {
    return String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  }

  function renderTemplates(container) {
    const html = WRITING_TEMPLATES.map((tpl) => {
      const examples = (tpl.examples || []).map((e) => `<li>${escapeHtml(e)}</li>`).join("");
      const skeleton = tpl.skeleton.map((s) =>
        `<div class="tpl-para"><span class="tpl-para-label">Para ${s.para} · ${escapeHtml(s.role)}</span><p>${escapeHtml(s.text).replace(/__________/g, '<span class="placeholder">占位符</span>')}</p></div>`
      ).join("");
      const sample = tpl.sample.map((s) => `<p>${escapeHtml(s)}</p>`).join("");
      return `
        <article class="content-card template-card" data-id="${tpl.id}">
          <header class="content-card-header">
            <h3>${escapeHtml(tpl.title)}</h3>
            <p class="content-note">适用：${escapeHtml(tpl.prompt)}</p>
          </header>
          <details open class="content-block">
            <summary>近年真题示例</summary>
            <ul class="examples-list">${examples}</ul>
          </details>
          <details class="content-block">
            <summary>写作骨架（万能句 + 占位符）</summary>
            <div class="skeleton-block">${skeleton}</div>
            <p class="tip">把 <span class="placeholder">占位符</span> 替换成题目给定的观点句、论据和你的例子，即可写出一篇完整作文。</p>
          </details>
          <details class="content-block">
            <summary>参考范文（约 200 词）</summary>
            <div class="sample-essay">${sample}</div>
          </details>
        </article>`;
    }).join("");
    container.innerHTML = html;
  }

  function renderTranslation(container) {
    const html = TRANSLATION_GROUPS.map((g) => {
      const rows = g.items.map(([zh, en]) =>
        `<tr><td>${escapeHtml(zh)}</td><td lang="en">${escapeHtml(en)}</td></tr>`
      ).join("");
      return `
        <article class="content-card glossary-card" data-id="${g.id}">
          <header class="content-card-header">
            <h3>${escapeHtml(g.name)}</h3>
            <p class="content-note">${escapeHtml(g.note)}</p>
          </header>
          <table class="glossary-table">
            <thead><tr><th>中文</th><th>官方译法</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </article>`;
    }).join("");
    container.innerHTML = html;
  }

  function setupNav() {
    // Home button in both extra screens
    document.querySelectorAll(".nav-home").forEach((btn) => {
      btn.addEventListener("click", () => {
        var app = root.VocabApp;
        if (app && typeof app.showScreen === "function") app.showScreen("welcome");
      });
    });
  }

  function init() {
    var wt = $("writing-content");
    var tt = $("translation-content");
    if (wt) renderTemplates(wt);
    if (tt) renderTranslation(tt);
    setupNav();
  }

  // DOM ready — wait for existing script chain to complete
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  root.VocabExtras = Object.freeze({
    WRITING_TEMPLATES: WRITING_TEMPLATES,
    TRANSLATION_GROUPS: TRANSLATION_GROUPS,
    init: init,
  });
})(window);
