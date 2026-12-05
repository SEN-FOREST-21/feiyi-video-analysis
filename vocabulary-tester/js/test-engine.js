(function (root) {
  "use strict";

  const BAND_CONFIG = Object.freeze([
    { band: 3, label: "初中阶", range: "2,001–4,000", shortRange: "2–4k", weight: 2000 },
    { band: 4, label: "中阶", range: "4,001–6,000", shortRange: "4–6k", weight: 2000 },
    { band: 5, label: "中高阶", range: "6,001–8,000", shortRange: "6–8k", weight: 2000 },
    { band: 6, label: "高阶", range: "8,001–10,000", shortRange: "8–10k", weight: 2000 },
    { band: 7, label: "进阶一", range: "10,001–12,000", shortRange: "10–12k", weight: 2000 },
    { band: 8, label: "进阶二", range: "12,001–14,000", shortRange: "12–14k", weight: 2000 },
    { band: 9, label: "高阶一", range: "14,001–17,000", shortRange: "14–17k", weight: 3000 },
    { band: 10, label: "高阶二", range: "17,001–20,000", shortRange: "17–20k", weight: 3000 }
  ]);

  const EXPECTED_BANK_SIZE = 480;
  const WORDS_PER_BAND = 60;
  const QUESTIONS_PER_BAND = 6;
  const TOTAL_QUESTIONS = BAND_CONFIG.length * QUESTIONS_PER_BAND;
  const MAX_VOCABULARY = BAND_CONFIG.reduce((sum, item) => sum + item.weight, 0);
  const ROUNDING = 500;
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
      if (!item.answer || typeof item.answer !== "string") errors.push(`${location} 缺少正确答案`);
      if (!Array.isArray(item.distractors) || item.distractors.length !== 3) {
        errors.push(`${location} 必须有三个干扰项`);
      } else {
        const options = [item.answer, ...item.distractors];
        if (options.some((option) => typeof option !== "string" || !option.trim())) {
          errors.push(`${location} 存在空选项`);
        }
        if (new Set(options).size !== 4) errors.push(`${location} 的四个选项必须互不相同`);
      }
    });

    bandCounts.forEach((count, band) => {
      if (count !== WORDS_PER_BAND) errors.push(`第 ${band} 档应有 ${WORDS_PER_BAND} 词，实际为 ${count}`);
    });
    return { valid: errors.length === 0, errors };
  }

  function createTest(words, random, progress) {
    const validation = validateWordBank(words);
    if (!validation.valid) throw new Error(validation.errors.join("\n"));
    const rng = random || Math.random;
    const records = progress || {};
    const questions = [];

    BAND_CONFIG.forEach((config) => {
      const bandWords = words.filter((item) => item.band === config.band && !isMastered(records[item.id]));
      shuffle(bandWords, rng).slice(0, QUESTIONS_PER_BAND).forEach((item) => {
        const options = shuffle([item.answer, ...item.distractors], rng);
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
    EXPECTED_BANK_SIZE,
    WORDS_PER_BAND,
    QUESTIONS_PER_BAND,
    TOTAL_QUESTIONS,
    MAX_VOCABULARY,
    ROUNDING,
    MASTERY_ATTEMPTS,
    MASTERY_RATE,
    shuffle,
    isMastered,
    countRemaining,
    validateWordBank,
    createTest,
    calculateResult,
    wilsonInterval
  });
})(typeof window !== "undefined" ? window : globalThis);
