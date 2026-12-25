(function (root) {
  'use strict';

  var CANTEEN_ALIASES = [
    { match: /第一餐饮|一餐/, value: '一餐' },
    { match: /第二餐饮|二餐/, value: '二餐' },
    { match: /第三餐饮|三餐/, value: '三餐' },
    { match: /第四餐饮|四餐/, value: '四餐' },
    { match: /第五餐饮|五餐/, value: '五餐' },
    { match: /第六餐饮|六餐/, value: '六餐' },
    { match: /第七餐饮|七餐/, value: '七餐' },
    { match: /玉兰苑|玉兰/, value: '玉兰苑' },
    { match: /哈乐餐厅|哈乐/, value: '哈乐' }
  ];

  var LANDMARK_MAP = [
    { pattern: /包图|包玉刚|上中下院|西区/, canteens: ['一餐', '二餐'], label: '近包图/西区' },
    { pattern: /东上|东中|东下|大转盘/, canteens: ['二餐'], label: '近东西交界/大转盘' },
    { pattern: /东三|荷花池|捭阖/, canteens: ['三餐'], label: '近东三/捭阖塘' },
    { pattern: /李图|李政道|霍体|理科|研究生宿舍/, canteens: ['四餐'], label: '近李图/理科群楼' },
    { pattern: /电院|软件/, canteens: ['五餐'], label: '近电院/软件大楼' },
    { pattern: /生药|生物|药学|船建|蔷薇园/, canteens: ['六餐'], label: '近生药/船建' },
    { pattern: /医学|转化|文选/, canteens: ['七餐'], label: '近医学/转化楼' }
  ];

  var SYNONYM_GROUPS = [
    ['烤肉', '串', '羊肉串', '新疆', '烧烤', '烧腊'],
    ['汤', '暖汤', '热乎', '暖胃', '馄饨', '寿喜锅', '汤面', '粥', '米线'],
    ['锅', '火锅', '寿喜锅', '香锅', '冒菜', '鸡锅', '烤鱼'],
    ['咖啡', '提神', '瑞幸', '奶茶', '拿铁', '下午茶'],
    ['蛋堡', '肉蛋堡', '汉堡', '鸡蛋灌饼', '灌饼'],
    ['咖喱', '蛋包饭', '滑蛋', '咖喱蛋包饭'],
    ['减脂', '减肥', '低脂', '轻食', '少油', '健康'],
    ['早八', '早餐', '早点', '早饭'],
    ['面', '面条', '拉面', '油泼面', '豌杂面', '汤面', '米线'],
    ['饭', '米饭', '盖饭', '拌饭', '石锅', '手抓饭', '蛋包饭']
  ];

  var STOP_PHRASES = [
    '不要辣', '不吃辣', '别辣', '不辣', '免辣', '不想吃辣',
    '不想吃面', '不吃面', '不要面',
    '不想吃米饭', '不吃米饭', '不要米饭', '不想吃饭', '不吃饭',
    '别太贵', '不要太贵', '不太贵',
    '想吃什么', '推荐一下', '帮我推荐', '给我推荐', '今天吃什么', '我想吃', '想吃',
    '来点', '来份', '求推荐', '附近', '有什么', '好吃的', '写完代码', '写代码',
    '校外朋友来玩', '朋友来玩', '冬天和室友聚餐', '和室友聚餐', '微信支付', '支付宝',
    '流动奶蛙', '奶蛙', '立牌', '召唤', '以内', '以下', '不超过'
  ];

  var SPICY_LABELS = ['不辣', '微辣', '中辣', '麻辣'];

  function unique(arr) {
    var seen = {};
    var out = [];
    for (var i = 0; i < arr.length; i++) {
      var item = arr[i];
      if (item && !seen[item]) {
        seen[item] = true;
        out.push(item);
      }
    }
    return out;
  }

  function extractBigrams(str) {
    var cleaned = str.replace(/[^\u4e00-\u9fa5a-zA-Z0-9]+/g, '').toLowerCase();
    var out = [];
    if (!cleaned) return out;
    if (cleaned.length <= 2) {
      out.push(cleaned);
      return out;
    }
    for (var i = 0; i < cleaned.length - 1; i++) {
      out.push(cleaned.slice(i, i + 2));
    }
    return unique(out);
  }

  function expandSynonyms(terms) {
    var expanded = terms.slice();
    for (var i = 0; i < terms.length; i++) {
      var t = terms[i];
      for (var g = 0; g < SYNONYM_GROUPS.length; g++) {
        var group = SYNONYM_GROUPS[g];
        if (group.indexOf(t) !== -1) {
          for (var j = 0; j < group.length; j++) {
            expanded.push(group[j]);
          }
        }
      }
    }
    return unique(expanded);
  }

  function parseNaturalQuery(rawText) {
    var text = String(rawText || '').trim();
    var lower = text.toLowerCase();

    var intent = {
      rawText: text,
      maxSpicy: null,
      desiredSpicy: null,
      negatedSpicy: false,
      excludedCategories: [],
      excludedTerms: [],
      maxBudget: null,
      mealPeriod: null,
      canteens: [],
      landmarkLabel: null,
      moods: [],
      flavors: [],
      requiresExternalPay: false,
      easterEggFrog: false,
      contentTerms: [],
      bigrams: [],
      summaryTags: []
    };

    if (!text) return intent;

    if (/奶蛙|立牌/.test(text)) {
      intent.easterEggFrog = true;
      intent.summaryTags.push('彩蛋:流动奶蛙');
    }

    // Negations
    if (/不要辣|不吃辣|别辣|不辣|免辣|不想吃辣/.test(text)) {
      intent.negatedSpicy = true;
      intent.maxSpicy = 0;
      intent.desiredSpicy = 0;
      intent.summaryTags.push('排除:辣味');
    }
    if (/不想吃面|不吃面|不要面/.test(text)) {
      intent.excludedCategories.push('面粉');
      intent.excludedTerms.push('面', '面条', '馄饨', '水饺', '米线');
      intent.summaryTags.push('排除:面食');
    }
    if (/不想吃米饭|不吃米饭|不要米饭|不想吃饭/.test(text)) {
      intent.excludedCategories.push('米饭');
      intent.excludedTerms.push('米饭', '拌饭', '盖饭', '蛋包饭');
      intent.summaryTags.push('排除:米饭');
    }
    if (/别太贵|不要太贵|不太贵/.test(text)) {
      intent.maxBudget = 16;
    }

    // Spicy preference (only when not negated)
    if (!intent.negatedSpicy) {
      if (/特辣|爆辣|重辣|重口味|嗜辣|麻辣/.test(text)) {
        intent.desiredSpicy = 3;
        intent.flavors.push('麻辣');
        intent.summaryTags.push('辣度:麻辣');
      } else if (/中辣|辣一点|来点辣|香辣|酸辣/.test(text)) {
        intent.desiredSpicy = 2;
        if (/酸辣/.test(text)) intent.flavors.push('酸辣');
        intent.summaryTags.push('辣度:中辣');
      } else if (/微辣|一点辣|微麻/.test(text)) {
        intent.desiredSpicy = 1;
        intent.summaryTags.push('辣度:微辣');
      } else if (/清淡/.test(text)) {
        intent.desiredSpicy = 0;
        intent.maxSpicy = 0;
        intent.flavors.push('清淡');
        intent.summaryTags.push('口味:清淡');
      }
    } else if (/清淡/.test(text)) {
      intent.flavors.push('清淡');
    }

    // Budget extraction
    var numMatch = text.match(/(?:不超过|<=|≤)?\s*(\d{1,3})\s*(?:元|块|rmb|元以内|块以内|以下|以内)/i);
    if (!numMatch) {
      numMatch = text.match(/预算\s*(\d{1,3})/);
    }
    if (numMatch) {
      var parsedNum = parseInt(numMatch[1], 10);
      if (!isNaN(parsedNum) && parsedNum > 0 && parsedNum <= 500) {
        intent.maxBudget = parsedNum;
      }
    } else if (intent.maxBudget === null) {
      if (/便宜|省钱|穷鬼|平价|性价比/.test(text)) {
        intent.maxBudget = 15;
      } else if (/犒劳|大餐/.test(text)) {
        intent.maxBudget = 45;
      }
    }
    if (intent.maxBudget !== null) {
      intent.summaryTags.push('预算:≤' + intent.maxBudget + '元');
    }

    // Meal period
    if (/早八|早上|早餐|清晨|早饭|早点/.test(text)) {
      intent.mealPeriod = '早餐';
      if (/早八/.test(text)) intent.moods.push('早八救急');
    } else if (/中午|午饭|午餐/.test(text)) {
      intent.mealPeriod = '午餐';
    } else if (/晚上|晚饭|晚餐|傍晚/.test(text)) {
      intent.mealPeriod = '晚餐';
    } else if (/宵夜|夜宵|深夜|熬夜|刷夜/.test(text)) {
      intent.mealPeriod = '夜宵';
      intent.moods.push('深夜暖胃');
    }
    if (intent.mealPeriod) {
      intent.summaryTags.push('时段:' + intent.mealPeriod);
    }

    // Canteen direct mentions
    for (var c = 0; c < CANTEEN_ALIASES.length; c++) {
      if (CANTEEN_ALIASES[c].match.test(text)) {
        intent.canteens.push(CANTEEN_ALIASES[c].value);
      }
    }

    // Landmark mentions
    for (var l = 0; l < LANDMARK_MAP.length; l++) {
      if (LANDMARK_MAP[l].pattern.test(text)) {
        intent.landmarkLabel = LANDMARK_MAP[l].label;
        for (var k = 0; k < LANDMARK_MAP[l].canteens.length; k++) {
          intent.canteens.push(LANDMARK_MAP[l].canteens[k]);
        }
      }
    }
    intent.canteens = unique(intent.canteens);
    if (intent.landmarkLabel) {
      intent.summaryTags.push(intent.landmarkLabel);
    } else if (intent.canteens.length > 0) {
      intent.summaryTags.push('食堂:' + intent.canteens.join('/'));
    }

    // Payment & moods
    if (/微信|支付宝|校外|朋友来玩/.test(text)) {
      intent.requiresExternalPay = true;
      intent.moods.push('校外支付');
      intent.summaryTags.push('支付:校外友好');
    }
    if (/减脂|减肥|低脂|轻食|少油/.test(text)) {
      intent.moods.push('减脂轻负担');
      intent.flavors.push('清淡');
      intent.summaryTags.push('需求:减脂低脂');
    }
    if (/赶ddl|写代码|算力|论文|自习|代码|熬夜/.test(lower)) {
      intent.moods.push('赶DDL充能');
      if (/熬夜|代码|ddl/.test(lower)) intent.summaryTags.push('场景:赶DDL');
    }
    if (/聚餐|室友|约饭|庆功/.test(text)) {
      intent.moods.push('好友聚餐');
      intent.summaryTags.push('场景:聚餐');
    }
    if (/暖胃|热乎|暖汤|冬天|冬日/.test(text)) {
      intent.flavors.push('暖汤');
      intent.moods.push('深夜暖胃');
    }

    // Flavor keywords directly
    var knownFlavors = ['咸香', '鲜香', '咖喱', '甜咸', '酸辣', '蒜香', '奶香', '芝士', '碳水'];
    for (var f = 0; f < knownFlavors.length; f++) {
      if (text.indexOf(knownFlavors[f]) !== -1) {
        if (knownFlavors[f] === '奶香' || knownFlavors[f] === '芝士') {
          intent.flavors.push('奶香/芝士');
        } else if (knownFlavors[f] === '碳水') {
          intent.flavors.push('碳水满足');
        } else {
          intent.flavors.push(knownFlavors[f]);
        }
      }
    }
    intent.flavors = unique(intent.flavors);
    intent.moods = unique(intent.moods);

    // Strip stop phrases and numbers to isolate dish/food content terms
    var stripped = text;
    for (var s = 0; s < STOP_PHRASES.length; s++) {
      stripped = stripped.split(STOP_PHRASES[s]).join(' ');
    }
    stripped = stripped
      .replace(/\d{1,3}\s*(?:元|块|rmb)/gi, ' ')
      .replace(/一餐|二餐|三餐|四餐|五餐|六餐|七餐|玉兰苑|玉兰|哈乐餐厅|哈乐/g, ' ')
      .replace(/包图|包玉刚|上中下院|电院|软件|李图|李政道|霍体|理科|东三|荷花池|捭阖|生物|药学|船建|医学|转化|文选|大转盘/g, ' ')
      .replace(/早餐|早八|早点|早饭|午餐|午饭|中午|晚餐|晚饭|晚上|夜宵|宵夜|深夜|冬天|冬日|室友|朋友/g, ' ')
      .replace(/在|去|的|了|想|吃|要|和|或|给|来|个|碗|份|顿|吧|吗|呢|呀|啊|·|,|，|。|、|！|？/g, ' ')
      .trim();

    var rawTokens = stripped ? stripped.split(/\s+/).filter(function (t) { return t.length > 0; }) : [];
    var knownDishes = [
      '烤鱼', '蛋堡', '咖喱蛋包饭', '蛋包饭', '咖喱', '寿喜锅', '鸡蛋灌饼', '灌饼',
      '羊肉串', '烤肉', '手抓饭', '牛奶饭', '麻辣香锅', '香锅', '酸菜鱼', '石锅拌饭',
      '石锅饭', '水饺', '饺子', '馄饨', '油泼面', '豌杂面', '酸辣粉', '烤鸭饭',
      '烤鸭', '烧腊', '生煎', '凉皮', '冒菜', '意面', '披萨', '牛排', '汉堡',
      '小笼包', '汤面', '胡辣汤', '米线', '鸡锅', '菠萝包', '月饼', '奶茶',
      '咖啡', '瑞幸', '粥', '轻食', '低脂', '蒸蛋', '鲈鱼', '拌饭', '牛肉饭',
      '铁板烧', '铁板', '麦当劳', '炸鸡', '薯条', '鸡胸肉', '面条', '米饭', '鱼'
    ];

    var foundDishes = [];
    for (var d = 0; d < knownDishes.length; d++) {
      var dish = knownDishes[d];
      if (text.indexOf(dish) !== -1 && intent.excludedTerms.indexOf(dish) === -1) {
        foundDishes.push(dish);
      }
    }

    var allTerms = unique(rawTokens.concat(foundDishes));
    // Exclude purely redundant flavor tokens if they are already captured in intent.flavors
    var filteredTerms = allTerms.filter(function (t) {
      return intent.excludedTerms.indexOf(t) === -1 && t.length >= 1;
    });

    intent.contentTerms = unique(filteredTerms);
    intent.bigrams = extractBigrams(stripped);

    if (foundDishes.length > 0) {
      // Show top 2 longest matched dish keywords so "咖喱蛋包饭" doesn't spam "咖喱/蛋包饭"
      var displayDishes = foundDishes
        .slice()
        .sort(function (a, b) { return b.length - a.length; })
        .slice(0, 2);
      intent.summaryTags.unshift('菜品:' + displayDishes.join('/'));
    } else if (rawTokens.length > 0 && !intent.easterEggFrog) {
      intent.summaryTags.unshift('关键词:' + rawTokens[0].slice(0, 8));
    }

    intent.summaryTags = unique(intent.summaryTags);
    return intent;
  }

  function buildCriteria(userInput) {
    var input = userInput || {};
    var parsed = parseNaturalQuery(input.text || '');

    var explicitMeal = input.mealPeriod || null;
    var explicitSpicy = input.spicyPref !== undefined && input.spicyPref !== null && input.spicyPref !== ''
      ? parseInt(input.spicyPref, 10)
      : null;
    var explicitBudget = input.maxBudget !== undefined && input.maxBudget !== null && input.maxBudget !== ''
      ? parseInt(input.maxBudget, 10)
      : null;
    var explicitCanteen = input.areaOrCanteen || null;
    var explicitFlavors = Array.isArray(input.flavors) ? input.flavors.filter(Boolean) : [];
    var explicitMood = input.mood || null;

    var mergedFlavors = unique(explicitFlavors.concat(parsed.flavors));
    var mergedMoods = unique((explicitMood ? [explicitMood] : []).concat(parsed.moods));
    var mergedCanteens = explicitCanteen ? [explicitCanteen] : parsed.canteens.slice();
    var mergedMeal = explicitMeal || parsed.mealPeriod;
    var mergedBudget = explicitBudget !== null && !isNaN(explicitBudget) ? explicitBudget : parsed.maxBudget;
    var mergedSpicy = explicitSpicy !== null && !isNaN(explicitSpicy) ? explicitSpicy : parsed.desiredSpicy;
    var maxSpicy = explicitSpicy === 0 ? 0 : (explicitSpicy !== null ? null : parsed.maxSpicy);

    var hasContentQuery = parsed.contentTerms.length > 0 && !parsed.easterEggFrog;
    var hasActiveQuery = Boolean(
      hasContentQuery ||
      mergedMeal ||
      mergedSpicy !== null ||
      mergedFlavors.length > 0 ||
      mergedBudget !== null ||
      mergedCanteens.length > 0 ||
      mergedMoods.length > 0 ||
      parsed.requiresExternalPay ||
      parsed.excludedCategories.length > 0 ||
      parsed.easterEggFrog
    );

    return {
      parsed: parsed,
      hasActiveQuery: hasActiveQuery,
      hasContentQuery: hasContentQuery,
      mealPeriod: mergedMeal,
      desiredSpicy: mergedSpicy,
      maxSpicy: maxSpicy,
      negatedSpicy: parsed.negatedSpicy && explicitSpicy === null,
      flavors: mergedFlavors,
      maxBudget: mergedBudget,
      canteens: mergedCanteens,
      explicitCanteen: explicitCanteen,
      moods: mergedMoods,
      requiresExternalPay: parsed.requiresExternalPay,
      excludedCategories: parsed.excludedCategories,
      excludedTerms: parsed.excludedTerms,
      contentTerms: hasContentQuery ? parsed.contentTerms : [],
      expandedTerms: hasContentQuery ? expandSynonyms(parsed.contentTerms) : [],
      bigrams: hasContentQuery ? parsed.bigrams : []
    };
  }

  function scoreWindow(item, criteria) {
    var haystack = [
      item.canteen,
      item.canteenShort,
      item.windowName,
      item.signatureDishes.join(' '),
      item.flavors.join(' '),
      item.categories.join(' '),
      item.highlight,
      item.keywords.join(' ')
    ].join(' ').toLowerCase();

    var dishBlob = item.signatureDishes.join(' ').toLowerCase();
    var nameBlob = item.windowName.toLowerCase();
    var reasons = [];

    // 1. Text / Dish Semantic Score
    var textScore = 62;
    if (criteria.contentTerms.length > 0) {
      var exactHit = false;
      var keywordHitCount = 0;
      var synonymHitCount = 0;

      for (var i = 0; i < criteria.contentTerms.length; i++) {
        var term = criteria.contentTerms[i].toLowerCase();
        if (dishBlob.indexOf(term) !== -1 || nameBlob.indexOf(term) !== -1) {
          exactHit = true;
          keywordHitCount += 2;
        } else if (haystack.indexOf(term) !== -1) {
          keywordHitCount += 1;
        }
      }

      if (keywordHitCount === 0 && criteria.expandedTerms.length > 0) {
        for (var e = 0; e < criteria.expandedTerms.length; e++) {
          var syn = criteria.expandedTerms[e].toLowerCase();
          if (haystack.indexOf(syn) !== -1) {
            synonymHitCount += 1;
          }
        }
      }

      var bigramHits = 0;
      for (var b = 0; b < criteria.bigrams.length; b++) {
        if (haystack.indexOf(criteria.bigrams[b]) !== -1) {
          bigramHits += 1;
        }
      }
      var bigramScore = criteria.bigrams.length > 0
        ? Math.min(70, Math.round((bigramHits / criteria.bigrams.length) * 75))
        : 0;

      if (exactHit) {
        textScore = Math.min(100, 92 + Math.min(8, keywordHitCount * 2));
        reasons.push('精准命中菜品/窗口');
      } else if (keywordHitCount > 0) {
        textScore = Math.min(95, 76 + keywordHitCount * 6);
        reasons.push('匹配「' + criteria.contentTerms[0] + '」相关');
      } else if (synonymHitCount > 0) {
        textScore = Math.min(82, 62 + synonymHitCount * 5);
        reasons.push('同类风味相近');
      } else if (bigramScore > 0) {
        textScore = bigramScore;
      } else {
        textScore = 15;
      }
    }

    // Penalize negated categories / terms
    var hasExcluded = false;
    for (var ec = 0; ec < criteria.excludedCategories.length; ec++) {
      if (item.categories.indexOf(criteria.excludedCategories[ec]) !== -1) {
        textScore = Math.max(5, textScore - 45);
        hasExcluded = true;
      }
    }
    if (hasExcluded) {
      reasons.push('含已排除品类');
    }

    // 2. Flavor & Spicy Score
    var flavorScore = 70;
    var hasFlavorConstraint = criteria.flavors.length > 0 || criteria.desiredSpicy !== null;
    if (hasFlavorConstraint) {
      var spicyPart = 75;
      if (criteria.desiredSpicy !== null) {
        var diff = Math.abs(item.spicyLevel - criteria.desiredSpicy);
        if (criteria.maxSpicy === 0 && item.spicyLevel >= 2) {
          spicyPart = 8;
        } else if (criteria.maxSpicy === 0 && item.spicyLevel === 1) {
          spicyPart = 32;
        } else if (diff === 0) {
          spicyPart = 100;
          if (criteria.desiredSpicy === 0) {
            reasons.push('不辣 · ' + (criteria.negatedSpicy ? '避开辣味' : '清淡友好'));
          } else {
            reasons.push('辣度契合 · ' + SPICY_LABELS[item.spicyLevel]);
          }
        } else if (diff === 1) {
          spicyPart = 72;
        } else if (diff === 2) {
          spicyPart = 35;
        } else {
          spicyPart = 15;
        }
      }

      var tagPart = 70;
      if (criteria.flavors.length > 0) {
        var matchedFlavors = [];
        for (var fl = 0; fl < criteria.flavors.length; fl++) {
          if (item.flavors.indexOf(criteria.flavors[fl]) !== -1) {
            matchedFlavors.push(criteria.flavors[fl]);
          }
        }
        tagPart = Math.round((matchedFlavors.length / criteria.flavors.length) * 100);
        if (matchedFlavors.length > 0) {
          reasons.push('口味:' + matchedFlavors.slice(0, 2).join('/'));
        }
      }

      if (criteria.desiredSpicy !== null && criteria.flavors.length > 0) {
        flavorScore = Math.round(spicyPart * 0.55 + tagPart * 0.45);
      } else if (criteria.desiredSpicy !== null) {
        flavorScore = spicyPart;
      } else {
        flavorScore = tagPart;
      }
    }

    // 3. Scene Score (mealPeriod + mood + payment)
    var sceneScore = 72;
    var sceneParts = [];
    if (criteria.mealPeriod) {
      if (item.mealPeriods.indexOf(criteria.mealPeriod) !== -1) {
        sceneParts.push(100);
        reasons.push(criteria.mealPeriod + '供应');
      } else {
        sceneParts.push(25);
      }
    }
    if (criteria.moods.length > 0) {
      var moodHits = 0;
      for (var m = 0; m < criteria.moods.length; m++) {
        if (item.moods.indexOf(criteria.moods[m]) !== -1) {
          moodHits += 1;
        }
      }
      if (moodHits > 0) {
        sceneParts.push(Math.min(100, 82 + moodHits * 18));
        if (criteria.moods.indexOf('减脂轻负担') !== -1 && item.moods.indexOf('减脂轻负担') !== -1) {
          reasons.push('减脂轻负担');
        } else if (criteria.moods.indexOf('好友聚餐') !== -1 && item.moods.indexOf('好友聚餐') !== -1) {
          reasons.push('适合好友聚餐');
        } else if (criteria.moods.indexOf('赶DDL充能') !== -1 && item.moods.indexOf('赶DDL充能') !== -1) {
          reasons.push('赶DDL充能');
        }
      } else {
        sceneParts.push(38);
      }
    }
    if (criteria.requiresExternalPay) {
      var supportsExternal = item.paymentTags.indexOf('微信') !== -1 || item.paymentTags.indexOf('支付宝') !== -1;
      if (supportsExternal) {
        sceneParts.push(100);
        reasons.push('支持微信/支付宝');
      } else {
        sceneParts.push(15);
      }
    }
    if (sceneParts.length > 0) {
      var sumScene = 0;
      for (var sp = 0; sp < sceneParts.length; sp++) sumScene += sceneParts[sp];
      sceneScore = Math.round(sumScene / sceneParts.length);
    }

    // 4. Budget Score
    var budgetScore = 76;
    if (criteria.maxBudget !== null) {
      if (item.priceAvg <= criteria.maxBudget) {
        budgetScore = 100;
        reasons.push('预算内(均¥' + item.priceAvg + ')');
      } else if (item.priceMin <= criteria.maxBudget) {
        var span = Math.max(1, item.priceAvg - item.priceMin);
        var ratio = (criteria.maxBudget - item.priceMin) / span;
        budgetScore = Math.round(62 + ratio * 30);
        reasons.push('部分菜品≤¥' + criteria.maxBudget);
      } else {
        var over = item.priceMin - criteria.maxBudget;
        budgetScore = Math.max(8, Math.round(52 - over * 4));
      }
    }

    // 5. Location Score
    var locationScore = 72;
    if (criteria.canteens.length > 0) {
      if (criteria.canteens.indexOf(item.canteenShort) !== -1) {
        locationScore = 100;
        reasons.push(criteria.parsed.landmarkLabel ? criteria.parsed.landmarkLabel : '位于' + item.canteenShort);
      } else {
        locationScore = 42;
      }
    }

    // Dynamic active weights
    var rawWeights = {
      text: criteria.contentTerms.length > 0 ? 3.2 : 0.6,
      flavor: hasFlavorConstraint ? 2.4 : 0.7,
      scene: sceneParts.length > 0 ? 2.0 : 0.7,
      budget: criteria.maxBudget !== null ? 1.8 : 0.6,
      location: criteria.canteens.length > 0 ? 2.1 : 0.6
    };

    var weightTotal = rawWeights.text + rawWeights.flavor + rawWeights.scene + rawWeights.budget + rawWeights.location;
    var weightedSum =
      (textScore * rawWeights.text +
        flavorScore * rawWeights.flavor +
        sceneScore * rawWeights.scene +
        budgetScore * rawWeights.budget +
        locationScore * rawWeights.location) / weightTotal;

    // Hard safety cap if user explicitly forbids spicy and dish is medium/very spicy
    if (criteria.maxSpicy === 0 && item.spicyLevel >= 2) {
      weightedSum = Math.min(weightedSum, 42);
    }

    var matchPercent = Math.max(12, Math.min(99, Math.round(weightedSum)));
    var tier = matchPercent >= 84 ? '绝配' : (matchPercent >= 68 ? '很搭' : (matchPercent >= 58 ? '可选' : '偏离'));

    var breakdown = [
      { key: 'text', label: '语义菜品', score: textScore, weightPct: Math.round((rawWeights.text / weightTotal) * 100) },
      { key: 'flavor', label: '口味辣度', score: flavorScore, weightPct: Math.round((rawWeights.flavor / weightTotal) * 100) },
      { key: 'scene', label: '时段场景', score: sceneScore, weightPct: Math.round((rawWeights.scene / weightTotal) * 100) },
      { key: 'budget', label: '预算匹配', score: budgetScore, weightPct: Math.round((rawWeights.budget / weightTotal) * 100) },
      { key: 'location', label: '位置距离', score: locationScore, weightPct: Math.round((rawWeights.location / weightTotal) * 100) }
    ];

    var dedupedReasons = unique(reasons).slice(0, 4);
    if (dedupedReasons.length === 0 && item.dramaTag) {
      dedupedReasons.push(item.dramaTag);
    }

    return {
      item: item,
      matchPercent: matchPercent,
      tier: tier,
      breakdown: breakdown,
      reasons: dedupedReasons,
      tieBreaker: item.dramaTag ? 1 : 0
    };
  }

  function recommendWindows(windows, userInput) {
    var list = Array.isArray(windows) ? windows : [];
    var criteria = buildCriteria(userInput);

    if (!criteria.hasActiveQuery) {
      var curated = list.slice().sort(function (a, b) {
        var aHero = a.dramaTag ? 1 : 0;
        var bHero = b.dramaTag ? 1 : 0;
        if (aHero !== bHero) return bHero - aHero;
        return 0;
      });
      var browseResults = curated.map(function (item) {
        return {
          item: item,
          matchPercent: null,
          tier: item.dramaTag ? '短剧同款' : '口碑推荐',
          breakdown: [],
          reasons: item.dramaTag ? [item.dramaTag, item.area] : [item.area, '均价 ¥' + item.priceAvg],
          tieBreaker: item.dramaTag ? 1 : 0
        };
      });
      return {
        results: browseResults,
        topMatches: browseResults,
        fallbackUsed: false,
        parsedIntent: criteria.parsed,
        easterEggFrog: criteria.parsed.easterEggFrog,
        hasActiveQuery: false
      };
    }

    // Special frog Easter egg with no other food constraint: return all with drama heroes first
    if (criteria.parsed.easterEggFrog &&
        criteria.contentTerms.length === 0 &&
        !criteria.mealPeriod &&
        criteria.desiredSpicy === null &&
        criteria.flavors.length === 0 &&
        criteria.maxBudget === null &&
        criteria.canteens.length === 0 &&
        criteria.moods.length === 0) {
      var frogList = list.slice().sort(function (a, b) {
        var aHero = a.dramaTag ? 1 : 0;
        var bHero = b.dramaTag ? 1 : 0;
        return bHero - aHero;
      }).map(function (item, idx) {
        var pct = item.dramaTag ? 98 - idx : Math.max(70, 86 - Math.floor(idx / 3));
        return {
          item: item,
          matchPercent: pct,
          tier: pct >= 84 ? '绝配' : '很搭',
          breakdown: [
            { key: 'text', label: '语义菜品', score: item.dramaTag ? 98 : 80, weightPct: 20 },
            { key: 'flavor', label: '口味辣度', score: 85, weightPct: 20 },
            { key: 'scene', label: '时段场景', score: 92, weightPct: 20 },
            { key: 'budget', label: '预算匹配', score: 88, weightPct: 20 },
            { key: 'location', label: '位置距离', score: 90, weightPct: 20 }
          ],
          reasons: item.dramaTag ? ['奶蛙指定打卡', item.dramaTag] : ['奶蛙路标候选', item.area],
          tieBreaker: item.dramaTag ? 1 : 0
        };
      });
      return {
        results: frogList,
        topMatches: frogList,
        fallbackUsed: false,
        parsedIntent: criteria.parsed,
        easterEggFrog: true,
        hasActiveQuery: true
      };
    }

    var scored = list.map(function (item) {
      return scoreWindow(item, criteria);
    });

    scored.sort(function (a, b) {
      if (b.matchPercent !== a.matchPercent) return b.matchPercent - a.matchPercent;
      if (b.tieBreaker !== a.tieBreaker) return b.tieBreaker - a.tieBreaker;
      return a.item.priceAvg - b.item.priceAvg;
    });

    var topMatches = scored.filter(function (entry) {
      return entry.matchPercent >= 58;
    });

    var fallbackUsed = false;
    if (topMatches.length === 0) {
      fallbackUsed = true;
      topMatches = scored.slice(0, 3);
    }

    return {
      results: scored,
      topMatches: topMatches,
      fallbackUsed: fallbackUsed,
      parsedIntent: criteria.parsed,
      easterEggFrog: criteria.parsed.easterEggFrog,
      hasActiveQuery: true
    };
  }

  function pickBlindBox(candidates, seedRandom) {
    if (!Array.isArray(candidates) || candidates.length === 0) return null;
    var rng = typeof seedRandom === 'function' ? seedRandom : Math.random;
    var weights = candidates.map(function (entry) {
      var score = (entry && typeof entry.matchPercent === 'number') ? entry.matchPercent : 70;
      return Math.max(10, Math.pow(score / 10, 2));
    });
    var total = 0;
    for (var i = 0; i < weights.length; i++) total += weights[i];
    var target = rng() * total;
    var acc = 0;
    for (var j = 0; j < candidates.length; j++) {
      acc += weights[j];
      if (target <= acc) return candidates[j];
    }
    return candidates[candidates.length - 1];
  }

  var api = {
    SPICY_LABELS: SPICY_LABELS,
    parseNaturalQuery: parseNaturalQuery,
    buildCriteria: buildCriteria,
    scoreWindow: scoreWindow,
    recommendWindows: recommendWindows,
    pickBlindBox: pickBlindBox
  };

  root.SJTUFood = Object.assign(root.SJTUFood || {}, api);

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
