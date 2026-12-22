(function (root) {
  "use strict";

  const BAND_CONFIG = Object.freeze([
    { band: 1, label: "核心一", range: "0–750", shortRange: "0–750", weight: 750 },
    { band: 2, label: "核心二", range: "751–1,500", shortRange: "751–1.5k", weight: 750 },
    { band: 3, label: "进阶一", range: "1,501–2,250", shortRange: "1.5–2.3k", weight: 750 },
    { band: 4, label: "进阶二", range: "2,251–3,000", shortRange: "2.3–3k", weight: 750 },
    { band: 5, label: "提高一", range: "3,001–3,750", shortRange: "3–3.8k", weight: 750 },
    { band: 6, label: "提高二", range: "3,751–4,500", shortRange: "3.8–4.5k", weight: 750 },
    { band: 7, label: "高阶一", range: "4,501–5,250", shortRange: "4.5–5.3k", weight: 750 },
    { band: 8, label: "高阶二", range: "5,251–6,000", shortRange: "5.3–6k", weight: 750 }
  ]);

  const EXPECTED_BANK_SIZE = 2500;
  const BAND_SIZES = Object.freeze([313, 313, 313, 313, 312, 312, 312, 312]);
  const QUESTIONS_PER_BAND = 10;
  const TOTAL_QUESTIONS = BAND_CONFIG.length * QUESTIONS_PER_BAND;
  const MAX_VOCABULARY = BAND_CONFIG.reduce((sum, item) => sum + item.weight, 0);
  const ROUNDING = 100;
  const GUESS_RATE = 0.25;
  const MASTERY_ATTEMPTS = 3;
  const MASTERY_RATE = 0.5;

  function isMastered(record) {
    if (!record || !Number.isFinite(record.attempts) || !Number.isFinite(record.correct)) return false;
    if (record.attempts < MASTERY_ATTEMPTS) return false;
    return record.correct / record.attempts > MASTERY_RATE;
  }

  function countRemaining(words, progress) {
    const records = progress || {};
    return words.filter((item) => !isMastered(records[item.id])).length;
  }

  function shuffle(items, random) {
    const rng = random || Math.random;
    const result = items.slice();
    for (let index = result.length - 1; index > 0; index -= 1) {
      const target = Math.floor(rng() * (index + 1));
      [result[index], result[target]] = [result[target], result[index]];
    }
    return result;
  }

  function validateWordBank(words) {
    const errors = [];
    if (!Array.isArray(words)) {
      return { valid: false, errors: ["题库不是数组"] };
    }
    if (words.length !== EXPECTED_BANK_SIZE) {
      errors.push(`题库应有 ${EXPECTED_BANK_SIZE} 词，实际为 ${words.length}`);
    }

    const ids = new Set();
    const lemmas = new Set();
    const bandCounts = new Map(BAND_CONFIG.map((item) => [item.band, 0]));

    words.forEach((item, index) => {
      const location = item && item.id ? item.id : `第 ${index + 1} 项`;
      if (!item || typeof item !== "object") {
        errors.push(`${location} 不是有效对象`);
        return;
      }
      if (!item.id || ids.has(item.id)) errors.push(`${location} 的 id 缺失或重复`);
      ids.add(item.id);
      if (!item.word || typeof item.word !== "string") errors.push(`${location} 缺少英文单词`);
      const lemma = String(item.word || "").trim().toLowerCase();
      if (lemmas.has(lemma)) errors.push(`${location} 的单词 ${lemma} 重复`);
      lemmas.add(lemma);
      if (!item.pos || typeof item.pos !== "string") errors.push(`${location} 缺少词性`);
      if (!bandCounts.has(item.band)) errors.push(`${location} 的难度档无效`);
      else bandCounts.set(item.band, bandCounts.get(item.band) + 1);
      if (!item.answer || typeof item.answer !== "string" || !item.answer.trim()) {
        errors.push(`${location} 缺少正确答案`);
      }
    });

    BAND_CONFIG.forEach((config, i) => {
      const count = bandCounts.get(config.band) || 0;
      const expected = BAND_SIZES[i];
      if (count !== expected) errors.push(`第 ${config.band} 档应有 ${expected} 词，实际为 ${count}`);
    });
    return { valid: errors.length === 0, errors };
  }

  // 把词性归并到粗粒度分组，干扰项只从同词性的真实释义里选，避免词性不同一眼排除。
  function coarsePos(pos) {
    const raw = String(pos || "").trim().toLowerCase();
    const head = raw.split("/")[0].split("&")[0].replace(/[^a-z]/g, "");
    if (head === "vt" || head === "vi" || head === "v" || head === "aux") return "v";
    if (head === "n" || head === "pron" || head === "num" || head === "art") return "n";
    if (head === "adj" || head === "a" || head === "det") return "adj";
    if (head === "adv") return "adv";
    if (head === "prep") return "prep";
    return "other";
  }

  // 按粗词性建立候选释义池，并按释义去重，保证四个选项互不相同。
  function buildDistractorPool(words) {
    const pool = new Map();
    for (const item of words) {
      const key = coarsePos(item.pos);
      if (!pool.has(key)) pool.set(key, []);
      pool.get(key).push({
        word: String(item.word || "").trim().toLowerCase(),
        answer: item.answer,
        chars: coreChars(item.answer),
        fams: familyIds(item.answer)
      });
    }
    for (const arr of pool.values()) {
      const seen = new Set();
      const deduped = [];
      for (const c of arr) {
        if (seen.has(c.answer)) continue;
        seen.add(c.answer);
        deduped.push(c);
      }
      arr.length = 0;
      arr.push(...deduped);
    }
    return pool;
  }

  function isOverlap(a, b) {
    return a === b || a.includes(b) || b.includes(a);
  }

  // 释义里不承载语义的功能字，判断"是否撞义"时忽略（否则"的""使"等会让比较失真）
  const FUNCTION_CHARS = new Set("的地得了着之其与和及或而等使把被对于是为有…—、；：（）()".split(""));

  // 常见近义/易混释义族：同族的不同说法不能同时出现在一道题里
  const SYNONYM_FAMILIES = [
    ["放弃", "抛弃", "丢弃", "舍弃", "遗弃"],
    ["获得", "取得", "得到", "赢得", "获取"],
    ["提高", "提升", "增强", "加强", "增进"],
    ["减少", "降低", "削减", "削弱"],
    ["增加", "增多", "增长", "扩大"],
    ["重要", "关键", "重大", "要紧"],
    ["明显", "显著", "突出"],
    ["巨大", "庞大", "大量", "众多", "许多"],
    ["允许", "准许", "许可", "批准"],
    ["认为", "以为", "相信", "觉得"],
    ["拥有", "具有", "具备", "持有"],
    ["促进", "推动", "推进", "促使"],
    ["阻碍", "妨碍", "阻挡", "阻挠"],
    ["支持", "拥护", "赞成", "赞同"],
    ["批评", "指责", "谴责", "责备"],
    ["帮助", "协助", "援助", "扶助"],
    ["改变", "变化", "变革", "转变"],
    ["保持", "维持", "维系"],
    ["提供", "供给", "供应"],
    ["需要", "需求", "必需"],
    ["通常", "经常", "常常", "往往"],
    ["立即", "马上", "立刻", "即刻"],
    ["最后", "最终", "终于"],
    ["简单", "容易", "简易"],
    ["困难", "艰难", "艰苦"],
    ["聪明", "智慧", "明智"],
    ["错误", "过失", "失误"],
    ["目标", "目的", "宗旨"],
    ["结果", "后果", "成果"],
    ["影响", "作用", "效果"],
    ["方法", "方式", "手段", "途径"],
    ["原因", "缘故", "缘由"],
    ["情况", "状况", "情形"],
    ["观念", "概念", "理念"],
    ["迅速", "快速", "快捷"],
    ["缓慢", "迟缓"],
    ["安静", "宁静", "寂静"],
    ["害怕", "恐惧", "惧怕"],
    ["生气", "愤怒", "恼火"],
    ["高兴", "愉快", "开心"],
    ["悲伤", "难过", "伤心"],
    ["美丽", "漂亮", "秀丽"],
    ["富有", "富裕", "富足"],
    ["贫穷", "贫困", "穷困"],
    ["浪费", "挥霍"],
    ["节约", "节省", "节俭"],
    ["保护", "保卫", "维护", "守护"],
    ["破坏", "摧毁", "毁坏", "损害"],
    ["请求", "要求", "恳求"],
    ["命令", "指令", "指示"],
    ["拒绝", "回绝", "谢绝"],
    ["接受", "接纳", "接收"],
    ["解决", "处理", "应对"],
    ["忽略", "忽视", "无视"],
    ["强调", "着重"],
    ["展示", "显示", "呈现", "表现"],
    ["预测", "预言", "预料"],
    ["假设", "假定", "假如"],
    ["证明", "证实", "验证"],
    ["解释", "说明", "阐述"],
    ["承认", "认可", "确认"],
    ["怀疑", "质疑", "猜疑"],
    ["鼓励", "激励", "鼓舞"],
    ["限制", "约束", "限定"],
    ["分配", "分派", "分发"],
    ["积累", "积聚", "累积"],
    ["消失", "消逝"],
    ["出现", "显现", "浮现"]
  ];

  const FAMILY_TOKEN_MAP = new Map();
  SYNONYM_FAMILIES.forEach((family, index) => {
    family.forEach((token) => {
      if (!FAMILY_TOKEN_MAP.has(token)) FAMILY_TOKEN_MAP.set(token, []);
      FAMILY_TOKEN_MAP.get(token).push(index);
    });
  });

  function coreChars(text) {
    const set = new Set();
    for (const ch of String(text || "")) {
      if (/[\u4e00-\u9fa5]/.test(ch) && !FUNCTION_CHARS.has(ch)) set.add(ch);
    }
    return set;
  }

  function familyIds(text) {
    const ids = new Set();
    const s = String(text || "");
    FAMILY_TOKEN_MAP.forEach((list, token) => {
      if (s.includes(token)) for (const id of list) ids.add(id);
    });
    return ids;
  }

  function hasCommonChar(setA, setB) {
    const [small, big] = setA.size <= setB.size ? [setA, setB] : [setB, setA];
    for (const ch of small) if (big.has(ch)) return true;
    return false;
  }

  function hasCommonId(setA, setB) {
    const [small, big] = setA.size <= setB.size ? [setA, setB] : [setB, setA];
    for (const id of small) if (big.has(id)) return true;
    return false;
  }

  // 两个释义是否"模糊易混"：互相包含、共用实义字、或属于同一近义词族
  function isConfusable(a, b) {
    return isOverlap(a, b)
      || hasCommonChar(coreChars(a), coreChars(b))
      || hasCommonId(familyIds(a), familyIds(b));
  }

  // 选 3 个干扰项：优先同词性、与正确答案不撞义、长度相近；不够时逐层放宽。
  function pickDistractors(item, pool, rng) {
    const answer = item.answer;
    const selfWord = String(item.word || "").trim().toLowerCase();
    const posKey = coarsePos(item.pos);
    const samePos = pool.get(posKey) || [];
    const otherPos = [];
    for (const [key, arr] of pool) {
      if (key !== posKey) for (const c of arr) otherPos.push(c);
    }

    const answerChars = coreChars(answer);
    const answerFams = familyIds(answer);
    const usable = (c) => c.word !== selfWord && c.answer !== answer && !isOverlap(c.answer, answer);
    const strict = (c) => usable(c) && !hasCommonChar(answerChars, c.chars) && !hasCommonId(answerFams, c.fams);
    const loose = (c) => usable(c) && !hasCommonId(answerFams, c.fams);

    // 从随机起点扫描，凑够 need 个即停，避免每题都全量遍历
    function collect(group, need, predicate) {
      if (!group.length) return [];
      const out = [];
      const start = Math.floor(rng() * group.length);
      for (let i = 0; i < group.length && out.length < need; i += 1) {
        const c = group[(start + i) % group.length];
        if (predicate(c)) out.push(c);
      }
      return out;
    }

    let candidate = collect(samePos, 12, strict);
    if (candidate.length < 3) candidate = collect(samePos, 12, loose);
    if (candidate.length < 3) candidate = collect(samePos, 12, usable);
    if (candidate.length < 3) candidate = collect(otherPos, 12, strict);
    if (candidate.length < 3) candidate = collect(otherPos, 12, usable);
    if (candidate.length < 3) candidate = collect(samePos.concat(otherPos), 12, usable);

    const target = answer.length;
    const scored = candidate.map((c) => ({
      c,
      score: Math.abs(c.answer.length - target) * 2 + rng() * 1.5
    }));
    scored.sort((a, b) => a.score - b.score);

    const picks = [];
    const used = new Set([answer]);
    for (const { c } of shuffle(scored, rng)) {
      if (used.has(c.answer)) continue;
      used.add(c.answer);
      picks.push(c.answer);
      if (picks.length === 3) break;
    }
    return picks;
  }

  function createTest(words, random, progress) {
    const validation = validateWordBank(words);
    if (!validation.valid) throw new Error(validation.errors.join("\n"));
    const rng = random || Math.random;
    const records = progress || {};
    const pool = buildDistractorPool(words);
    const questions = [];

    BAND_CONFIG.forEach((config) => {
      const bandWords = words.filter((item) => item.band === config.band && !isMastered(records[item.id]));
      shuffle(bandWords, rng).slice(0, QUESTIONS_PER_BAND).forEach((item) => {
        const distractors = pickDistractors(item, pool, rng);
        const options = shuffle([item.answer, ...distractors], rng);
        questions.push({
          id: item.id,
          word: item.word,
          pos: item.pos,
          band: item.band,
          options,
          correctIndex: options.indexOf(item.answer)
        });
      });
    });
    return shuffle(questions, rng);
  }

  function clamp(value, minimum, maximum) {
    return Math.min(maximum, Math.max(minimum, value));
  }

  function correctForGuess(rate) {
    return (rate - GUESS_RATE) / (1 - GUESS_RATE);
  }

  function wilsonInterval(correct, total) {
    const z = 1.96;
    const proportion = correct / total;
    const zSquared = z * z;
    const denominator = 1 + zSquared / total;
    const center = (proportion + zSquared / (2 * total)) / denominator;
    const margin = z * Math.sqrt(
      proportion * (1 - proportion) / total + zSquared / (4 * total * total)
    ) / denominator;
    return {
      lower: Math.max(0, Math.min(proportion, center - margin)),
      upper: Math.min(1, Math.max(proportion, center + margin))
    };
  }

  function calculateResult(questions, answers) {
    if (!Array.isArray(questions) || questions.length === 0) {
      throw new Error("没有可作答的题目");
    }
    if (!Array.isArray(answers) || answers.length !== questions.length) {
      throw new Error(`答案应包含 ${questions.length} 项`);
    }
    questions.forEach((question, index) => {
      const answer = answers[index];
      if (!Number.isInteger(answer) || answer < 0 || answer > 3) {
        throw new Error(`第 ${index + 1} 题尚未作答`);
      }
    });

    let rawEstimate = 0;
    let rawLower = 0;
    let rawUpper = 0;
    let correctTotal = 0;
    const bands = [];

    BAND_CONFIG.forEach((config) => {
      const indexes = [];
      questions.forEach((question, index) => {
        if (question.band === config.band) indexes.push(index);
      });
      if (indexes.length > QUESTIONS_PER_BAND) {
        throw new Error(`第 ${config.band} 档题目数量不正确`);
      }
      if (indexes.length === 0) {
        rawEstimate += config.weight;
        rawLower += config.weight;
        rawUpper += config.weight;
        bands.push({
          band: config.band,
          label: config.label,
          range: config.range,
          shortRange: config.shortRange,
          correct: 0,
          total: 0,
          percent: 100,
          mastered: true
        });
        return;
      }
      const correct = indexes.reduce((sum, questionIndex) => {
        const question = questions[questionIndex];
        return sum + (answers[questionIndex] === question.correctIndex ? 1 : 0);
      }, 0);
      const total = indexes.length;
      const rate = correct / total;
      const interval = wilsonInterval(correct, total);
      rawEstimate += config.weight * correctForGuess(rate);
      rawLower += config.weight * correctForGuess(interval.lower);
      rawUpper += config.weight * correctForGuess(interval.upper);
      correctTotal += correct;
      bands.push({
        band: config.band,
        label: config.label,
        range: config.range,
        shortRange: config.shortRange,
        correct,
        total,
        percent: Math.round(rate * 100),
        mastered: false
      });
    });

    const boundedEstimate = clamp(rawEstimate, 0, MAX_VOCABULARY);
    const estimate = clamp(Math.round(boundedEstimate / ROUNDING) * ROUNDING, 0, MAX_VOCABULARY);
    let lower = clamp(Math.floor(clamp(rawLower, 0, MAX_VOCABULARY) / ROUNDING) * ROUNDING, 0, MAX_VOCABULARY);
    let upper = clamp(Math.ceil(clamp(rawUpper, 0, MAX_VOCABULARY) / ROUNDING) * ROUNDING, 0, MAX_VOCABULARY);
    lower = Math.min(lower, estimate);
    upper = Math.max(upper, estimate);

    return {
      estimate,
      lower,
      upper,
      rawEstimate,
      correctTotal,
      total: questions.length,
      nearCeiling: estimate >= MAX_VOCABULARY - 1000,
      bands
    };
  }

  root.VocabEngine = Object.freeze({
    BAND_CONFIG,
    BAND_SIZES,
    EXPECTED_BANK_SIZE,
    QUESTIONS_PER_BAND,
    TOTAL_QUESTIONS,
    MAX_VOCABULARY,
    ROUNDING,
    GUESS_RATE,
    MASTERY_ATTEMPTS,
    MASTERY_RATE,
    shuffle,
    isMastered,
    countRemaining,
    validateWordBank,
    coarsePos,
    buildDistractorPool,
    pickDistractors,
    isConfusable,
    createTest,
    calculateResult,
    wilsonInterval
  });
})(typeof window !== "undefined" ? window : globalThis);

;

;

;

;

;
