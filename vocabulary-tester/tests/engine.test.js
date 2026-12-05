(function (root) {
  "use strict";

  const tests = [];
  const results = [];
  const engine = root.VocabEngine;
  const words = root.VOCAB_WORDS;

  function test(name, run) {
    tests.push({ name, run });
  }

  function assert(condition, message) {
    if (!condition) throw new Error(message || "断言失败");
  }

  function equal(actual, expected, message) {
    if (actual !== expected) throw new Error(`${message || "值不相等"}：期望 ${expected}，实际 ${actual}`);
  }

  function close(actual, expected, tolerance, message) {
    if (Math.abs(actual - expected) > tolerance) {
      throw new Error(`${message || "数值不接近"}：期望 ${expected}，实际 ${actual}`);
    }
  }

  function seededRandom(seed) {
    return function () {
      seed |= 0;
      seed = seed + 0x6D2B79F5 | 0;
      let value = Math.imul(seed ^ seed >>> 15, 1 | seed);
      value = value + Math.imul(value ^ value >>> 7, 61 | value) ^ value;
      return ((value ^ value >>> 14) >>> 0) / 4294967296;
    };
  }

  function answersWithCorrectCounts(questions, countsByBand) {
    const seen = new Map();
    return questions.map((question) => {
      const position = seen.get(question.band) || 0;
      seen.set(question.band, position + 1);
      return position < countsByBand[question.band]
        ? question.correctIndex
        : (question.correctIndex + 1) % 4;
    });
  }

  test("题库通过完整字段和唯一性校验", () => {
    const validation = engine.validateWordBank(words);
    assert(validation.valid, validation.errors.slice(0, 20).join("\n"));
  });

  test("题库恰好 480 词、8 档且每档 60 词", () => {
    equal(words.length, 480, "题库总量");
    for (let band = 3; band <= 10; band += 1) {
      equal(words.filter((item) => item.band === band).length, 60, `第 ${band} 档词数`);
    }
  });

  test("词目为唯一小写单词且 id 唯一", () => {
    equal(new Set(words.map((item) => item.id)).size, 480, "id 数量");
    equal(new Set(words.map((item) => item.word.toLowerCase())).size, 480, "词目数量");
    words.forEach((item) => {
      assert(item.word === item.word.toLowerCase(), `${item.id} 含大写字母`);
      assert(!/\s/.test(item.word.trim()), `${item.id} 是短语或含空格`);
    });
  });

  test("每题有四个不同且非空的中文选项", () => {
    words.forEach((item) => {
      const options = [item.answer, ...item.distractors];
      equal(options.length, 4, `${item.id} 选项数`);
      equal(new Set(options).size, 4, `${item.id} 选项唯一性`);
      options.forEach((option) => assert(option.trim().length > 0, `${item.id} 存在空选项`));
    });
  });

  test("每轮 48 题、每档 6 题且词目不重复", () => {
    const questions = engine.createTest(words, seededRandom(42));
    equal(questions.length, 48, "试卷题数");
    equal(new Set(questions.map((item) => item.id)).size, 48, "试卷词目数");
    for (let band = 3; band <= 10; band += 1) {
      equal(questions.filter((item) => item.band === band).length, 6, `第 ${band} 档题数`);
    }
  });

  test("试卷选项唯一且正确答案索引有效", () => {
    engine.createTest(words, seededRandom(7)).forEach((question) => {
      equal(question.options.length, 4, `${question.id} 选项数`);
      equal(new Set(question.options).size, 4, `${question.id} 选项唯一性`);
      assert(question.correctIndex >= 0 && question.correctIndex <= 3, `${question.id} 正确索引越界`);
      const source = words.find((item) => item.id === question.id);
      equal(question.options[question.correctIndex], source.answer, `${question.id} 正确答案`);
    });
  });

  test("固定随机种子可复现同一试卷", () => {
    const first = engine.createTest(words, seededRandom(2026));
    const second = engine.createTest(words, seededRandom(2026));
    equal(JSON.stringify(first), JSON.stringify(second), "固定种子试卷");
  });

  test("Fisher–Yates 洗牌不修改原数组", () => {
    const original = [1, 2, 3, 4, 5];
    const copy = original.slice();
    const shuffled = engine.shuffle(original, seededRandom(9));
    equal(JSON.stringify(original), JSON.stringify(copy), "原数组被修改");
    equal(new Set(shuffled).size, original.length, "洗牌后元素数量");
  });

  test("全对时估算为 18,000 且不越界", () => {
    const questions = engine.createTest(words, seededRandom(11));
    const answers = questions.map((question) => question.correctIndex);
    const result = engine.calculateResult(questions, answers);
    equal(result.estimate, 18000, "全对估算");
    equal(result.upper, 18000, "全对上限");
    equal(result.correctTotal, 48, "全对答对数");
    assert(result.nearCeiling, "全对未提示接近上限");
    assert(result.lower <= result.estimate && result.upper >= result.estimate, "参考范围不含点估算");
  });

  test("全错时估算不低于 0", () => {
    const questions = engine.createTest(words, seededRandom(12));
    const answers = questions.map((question) => (question.correctIndex + 1) % 4);
    const result = engine.calculateResult(questions, answers);
    equal(result.estimate, 0, "全错估算");
    equal(result.lower, 0, "全错下限");
    equal(result.correctTotal, 0, "全错答对数");
    assert(!result.nearCeiling, "全错错误提示接近上限");
    assert(result.upper >= result.estimate, "全错参考范围无效");
  });

  test("加权 25% 正确率经猜测校正后接近 0", () => {
    const questions = engine.createTest(words, seededRandom(13));
    const answers = answersWithCorrectCounts(questions, { 3: 2, 4: 2, 5: 2, 6: 1, 7: 1, 8: 1, 9: 2, 10: 1 });
    const result = engine.calculateResult(questions, answers);
    equal(result.correctTotal, 12, "25% 原始答对数");
    close(result.rawEstimate, 0, 0.000001, "猜测校正原始估算");
    equal(result.estimate, 0, "猜测校正后估算");
    assert(result.lower <= result.estimate && result.upper >= result.estimate, "参考范围不含点估算");
  });

  test("固定 50% 正确率使用各档权重计算", () => {
    const questions = engine.createTest(words, seededRandom(14));
    const answers = answersWithCorrectCounts(questions, { 3: 3, 4: 3, 5: 3, 6: 3, 7: 3, 8: 3, 9: 3, 10: 3 });
    const result = engine.calculateResult(questions, answers);
    close(result.rawEstimate, 6000, 0.000001, "50% 加权原始估算");
    equal(result.estimate, 6000, "50% 取整估算");
    equal(result.correctTotal, 24, "50% 答对数");
    assert(result.lower <= result.estimate && result.upper >= result.estimate, "参考范围不含点估算");
  });

  test("未答完或答案数量不正确时拒绝提交", () => {
    const questions = engine.createTest(words, seededRandom(15));
    let threw = false;
    try {
      engine.calculateResult(questions, Array(48).fill(null));
    } catch (error) {
      threw = /尚未作答/.test(error.message);
    }
    assert(threw, "未答完时没有抛出错误");
  });

  test("掌握判定需累计作答 3 次且正确率超过 50%", () => {
    assert(!engine.isMastered(null), "空记录不应被判定为掌握");
    assert(!engine.isMastered({ attempts: 2, correct: 2 }), "作答 2 次不应掌握");
    assert(!engine.isMastered({ attempts: 3, correct: 1 }), "3 次答对 1 次不应掌握");
    assert(!engine.isMastered({ attempts: 4, correct: 2 }), "正确率恰好 50% 不应掌握");
    assert(engine.isMastered({ attempts: 3, correct: 2 }), "3 次答对 2 次应掌握");
    assert(engine.isMastered({ attempts: 5, correct: 4 }), "5 次答对 4 次应掌握");
  });

  test("已掌握单词不再抽入试卷并计入剩余数量", () => {
    const progress = {};
    words.filter((item) => item.band === 3).forEach((item) => {
      progress[item.id] = { attempts: 3, correct: 3 };
    });
    equal(engine.countRemaining(words, progress), 420, "剩余未掌握数量");
    const questions = engine.createTest(words, seededRandom(31), progress);
    equal(questions.length, 42, "排除整档后的题数");
    equal(questions.filter((question) => progress[question.id]).length, 0, "仍抽到已掌握词");

    const allMastered = {};
    words.forEach((item) => { allMastered[item.id] = { attempts: 3, correct: 3 }; });
    equal(engine.countRemaining(words, allMastered), 0, "全部掌握后剩余数量");
    equal(engine.createTest(words, seededRandom(33), allMastered).length, 0, "全部掌握后题目数");
  });

  test("某档剩余不足 6 词时按剩余数量出题并可正常计分", () => {
    const progress = {};
    words.filter((item) => item.band === 3).slice(0, 56).forEach((item) => {
      progress[item.id] = { attempts: 3, correct: 3 };
    });
    const questions = engine.createTest(words, seededRandom(32), progress);
    equal(questions.length, 46, "部分掌握后的题数");
    equal(questions.filter((question) => question.band === 3).length, 4, "第 3 档剩余题数");
    const answers = questions.map((question) => question.correctIndex);
    const result = engine.calculateResult(questions, answers);
    equal(result.correctTotal, 46, "变长试卷答对数");
    equal(result.total, 46, "变长试卷题目数");
    assert(result.estimate <= engine.MAX_VOCABULARY, "估算越界");
  });

  test("Wilson 区间始终在 0 到 1 内", () => {
    for (let correct = 0; correct <= 6; correct += 1) {
      const interval = engine.wilsonInterval(correct, 6);
      assert(interval.lower >= 0 && interval.lower <= correct / 6, `${correct}/6 下限无效`);
      assert(interval.upper <= 1 && interval.upper >= correct / 6, `${correct}/6 上限无效`);
    }
  });

  tests.forEach(({ name, run }) => {
    try {
      run();
      results.push({ name, passed: true });
    } catch (error) {
      results.push({ name, passed: false, error: error.message });
    }
  });

  const passed = results.filter((result) => result.passed).length;
  const failed = results.length - passed;
  root.__TEST_RESULTS__ = { passed, failed, total: results.length, results };

  if (typeof document !== "undefined") {
    const summary = document.getElementById("test-summary");
    summary.textContent = `共 ${results.length} 项：${passed} 项通过，${failed} 项失败。`;
    const list = document.getElementById("test-results");
    results.forEach((result) => {
      const item = document.createElement("li");
      item.className = result.passed ? "passed" : "failed";
      item.textContent = `${result.passed ? "通过" : "失败"} · ${result.name}${result.error ? `\n${result.error}` : ""}`;
      list.appendChild(item);
    });
  } else {
    results.forEach((result) => console.log(`${result.passed ? "PASS" : "FAIL"} ${result.name}${result.error ? `\n${result.error}` : ""}`));
    console.log(`\n${passed}/${results.length} tests passed`);
    if (failed && typeof process !== "undefined") process.exitCode = 1;
  }
})(typeof window !== "undefined" ? window : globalThis);
