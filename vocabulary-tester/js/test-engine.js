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
      pool.get(key).push({ word: String(item.word || "").trim().toLowerCase(), answer: item.answer });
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

  // 选 3 个干扰项：同词性、与正确释义互不包含、释义长度尽量接近（加随机抖动）。
  // 这样四个选项格式与长度相近，正确答案不会因为带分号双词义而暴露。
  function pickDistractors(item, pool, rng) {
    const answer = item.answer;
    const selfWord = String(item.word || "").trim().toLowerCase();
    const collect = (group) => group.filter((c) => c.word !== selfWord && !isOverlap(c.answer, answer));
    let candidates = collect(pool.get(coarsePos(item.pos)) || []);
    if (candidates.length < 3) {
      const all = [];
      for (const arr of pool.values()) all.push(...arr);
      candidates = collect(all);
    }
    const target = answer.length;
    const scored = candidates.map((c) => ({
      c,
      score: Math.abs(c.answer.length - target) + rng() * 3
    }));
    scored.sort((a, b) => a.score - b.score);
    const top = scored.slice(0, Math.min(15, scored.length)).map((s) => s.c);
    return shuffle(top, rng).slice(0, 3).map((c) => c.answer);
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
    createTest,
    calculateResult,
    wilsonInterval
  });
})(typeof window !== "undefined" ? window : globalThis);

;

;

;
