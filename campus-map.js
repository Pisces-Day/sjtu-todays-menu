(function (root) {
  'use strict';

  var MAP_WIDTH = 920;
  var MAP_HEIGHT = 520;
  var METERS_PER_UNIT = 2.6;

  var CAMPUS_LOCATIONS = {
    '一餐': {
      name: '第一餐饮大楼（一餐）',
      short: '一餐',
      x: 255,
      y: 305,
      zone: '西区核心',
      desc: '紧邻包玉刚图书馆与上中下院，西区教学区 CBD'
    },
    '哈乐': {
      name: '哈乐餐厅',
      short: '哈乐',
      x: 185,
      y: 350,
      zone: '西一区周边',
      desc: '位于西区学生公寓附近，早点与快手简餐便利点'
    },
    '玉兰苑': {
      name: '玉兰苑',
      short: '玉兰苑',
      x: 220,
      y: 245,
      zone: '西区生活带',
      desc: '靠近一餐与西区生活区，支持微信/支付宝校外支付'
    },
    '四餐': {
      name: '第四餐饮大楼（四餐）',
      short: '四餐',
      x: 265,
      y: 145,
      zone: '西区/理科区',
      desc: '正对李政道图书馆，近西三~西五宿舍与霍英东体育馆'
    },
    '二餐': {
      name: '第二餐饮大楼（二餐）',
      short: '二餐',
      x: 545,
      y: 270,
      zone: '东区大转盘旁',
      desc: '东一/东二区之间，近东上中下院，交大顶流人气食堂'
    },
    '三餐': {
      name: '第三餐饮大楼（三餐）',
      short: '三餐',
      x: 645,
      y: 185,
      zone: '东三/捭阖塘',
      desc: '东三宿舍对面，毗邻捭阖塘荷花池与瑞幸咖啡'
    },
    '五餐': {
      name: '第五餐饮大楼（五餐）',
      short: '五餐',
      x: 650,
      y: 345,
      zone: '电院/软件区',
      desc: '电院群楼西侧、软件大楼北侧，工科师生根据地'
    },
    '六餐': {
      name: '第六餐饮大楼（六餐）',
      short: '六餐',
      x: 735,
      y: 115,
      zone: '生药/船建科研区',
      desc: '临近生物、药学、船建学院与蔷薇园，环境清幽'
    },
    '七餐': {
      name: '第七餐饮大楼（七餐）',
      short: '七餐',
      x: 805,
      y: 370,
      zone: '东区医学广场',
      desc: '文选医学大楼与转化医学大楼之间，冬日寿喜锅圣地'
    }
  };

  var CAMPUS_LANDMARKS = [
    { key: 'baotu', name: '包玉刚图书馆', short: '包图', x: 295, y: 345 },
    { key: 'dongshang', name: '东上中下院', short: '东上中下院', x: 500, y: 325 },
    { key: 'seiee', name: '电院群楼', short: '电院', x: 715, y: 350 },
    { key: 'tdli', name: '李政道图书馆', short: '李图', x: 315, y: 155 },
    { key: 'dongsushe', name: '东三宿舍', short: '东三宿舍', x: 695, y: 205 },
    { key: 'siyuanmen', name: '思源门（拖鞋门）', short: '思源门', x: 165, y: 448 }
  ];

  var LANDMARK_BY_KEY = {};
  for (var i = 0; i < CAMPUS_LANDMARKS.length; i++) {
    LANDMARK_BY_KEY[CAMPUS_LANDMARKS[i].key] = CAMPUS_LANDMARKS[i];
  }

  function escapeSvg(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function estimateRoute(startKey, canteenShort) {
    var start = LANDMARK_BY_KEY[startKey] || LANDMARK_BY_KEY.baotu;
    var dest = CAMPUS_LOCATIONS[canteenShort];
    if (!dest) return null;

    var dx = dest.x - start.x;
    var dy = dest.y - start.y;
    var hypot = Math.sqrt(dx * dx + dy * dy);
    var manhattan = Math.abs(dx) + Math.abs(dy);
    var rawMeters = (0.65 * hypot + 0.35 * manhattan) * METERS_PER_UNIT;
    var meters = Math.max(40, Math.round(rawMeters / 10) * 10);
    var walkMins = Math.max(1, Math.round(meters / 75));
    var bikeMins = Math.max(1, Math.round(meters / 230));

    // 尽量沿主干道（思源南路/宣怀大道/叔同路）折线绕行，避免直线穿湖
    var points = [[start.x, start.y]];
    var crossesRiver = (start.x < 420 && dest.x > 420) || (start.x > 420 && dest.x < 420);

    if (crossesRiver) {
      points.push([start.x, 295]);
      points.push([420, 295]);
      points.push([dest.x, 295]);
    } else if (Math.abs(dx) > 60 && Math.abs(dy) > 55) {
      var midX = dest.x >= 500 ? 595 : 285;
      if (Math.abs(start.x - midX) < Math.abs(dest.x - midX)) {
        points.push([midX, start.y]);
        points.push([midX, dest.y]);
      } else {
        points.push([start.x, dest.y]);
      }
    }
    points.push([dest.x, dest.y]);

    // 去掉连续重复点
    var cleaned = [];
    for (var p = 0; p < points.length; p++) {
      var prev = cleaned[cleaned.length - 1];
      if (!prev || prev[0] !== points[p][0] || prev[1] !== points[p][1]) {
        cleaned.push(points[p]);
      }
    }

    var tip;
    if (crossesRiver) {
      tip = '跨东西区经过宣怀大道/淡水河，骑小蓝车约 ' + bikeMins + ' 分钟更省脚力！';
    } else if (meters <= 240) {
      tip = '就在附近！步行约 ' + walkMins + ' 分钟直达，趁热冲～';
    } else if (walkMins <= 7) {
      tip = '沿校内主干道散步约 ' + walkMins + ' 分钟，顺便消消食。';
    } else {
      tip = '距离稍远，建议扫一辆共享单车约 ' + bikeMins + ' 分钟到达。';
    }

    return {
      start: start,
      dest: dest,
      meters: meters,
      walkMins: walkMins,
      bikeMins: bikeMins,
      points: cleaned,
      crossesRiver: crossesRiver,
      tip: tip
    };
  }

  function renderCampusMapSvg(options) {
    var opts = options || {};
    var selectedCanteen = opts.selectedCanteen || null;
    var selectedWindow = opts.selectedWindow || null;
    var startKey = opts.startKey || 'baotu';
    var highlighted = opts.highlightedCanteens || [];
    var zoomed = Boolean(opts.zoomed && selectedCanteen && CAMPUS_LOCATIONS[selectedCanteen]);

    var highlightMap = {};
    for (var h = 0; h < highlighted.length; h++) {
      highlightMap[highlighted[h]] = true;
    }

    var viewBox = '0 0 ' + MAP_WIDTH + ' ' + MAP_HEIGHT;
    if (zoomed) {
      var focus = CAMPUS_LOCATIONS[selectedCanteen];
      var vw = 380;
      var vh = 220;
      var vx = clamp(focus.x - vw / 2, 0, MAP_WIDTH - vw);
      var vy = clamp(focus.y - vh / 2, 0, MAP_HEIGHT - vh);
      viewBox = vx + ' ' + vy + ' ' + vw + ' ' + vh;
    }

    var startLandmark = LANDMARK_BY_KEY[startKey] || LANDMARK_BY_KEY.baotu;
    var route = selectedCanteen ? estimateRoute(startKey, selectedCanteen) : null;

    var parts = [];
    parts.push(
      '<svg class="campus-map-svg" viewBox="' + viewBox + '" role="img" aria-label="上海交通大学闵行校区食堂地图">' +
        '<defs>' +
          '<pattern id="sjtuGrid" width="40" height="40" patternUnits="userSpaceOnUse">' +
            '<path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(122,92,66,0.06)" stroke-width="1"/>' +
          '</pattern>' +
          '<filter id="pinShadow" x="-30%" y="-30%" width="160%" height="160%">' +
            '<feDropShadow dx="0" dy="2" stdDeviation="2.5" flood-color="rgba(61,44,34,0.22)"/>' +
          '</filter>' +
        '</defs>'
    );

    // 1. 校园底色与范围框
    parts.push(
      '<rect x="0" y="0" width="' + MAP_WIDTH + '" height="' + MAP_HEIGHT + '" fill="#F5EFE2"/>' +
      '<rect x="0" y="0" width="' + MAP_WIDTH + '" height="' + MAP_HEIGHT + '" fill="url(#sjtuGrid)"/>' +
      // 绿化片区色块
      '<rect x="46" y="46" width="828" height="422" rx="26" fill="#FAF6EC" stroke="#CBB9A0" stroke-width="2.5"/>' +
      '<ellipse cx="220" cy="400" rx="108" ry="44" fill="#DCE9D5" opacity="0.7"/>' +
      '<ellipse cx="485" cy="242" rx="92" ry="52" fill="#DCE9D5" opacity="0.65"/>' +
      '<ellipse cx="620" cy="175" rx="68" ry="38" fill="#DCE9D5" opacity="0.65"/>' +
      '<rect x="665" y="72" width="160" height="82" rx="20" fill="#E1ECDA" opacity="0.55"/>' +
      '<rect x="745" y="315" width="110" height="106" rx="18" fill="#E1ECDA" opacity="0.45"/>'
    );

    // 边界路名
    parts.push(
      '<g class="map-edge-labels" font-size="12" font-weight="700" fill="#8C7460" text-anchor="middle">' +
        '<text x="460" y="28">剑 川 路（北界）</text>' +
        '<text x="460" y="498">东 川 路 800 号（南界）</text>' +
        '<text x="22" y="260" transform="rotate(-90 22 260)">沧 源 路（西界）</text>' +
        '<text x="898" y="260" transform="rotate(90 898 260)">莲 花 南 路（东界）</text>' +
      '</g>'
    );

    // 2. 水系（思源湖 / 淡水河 / 涵泽湖 / 捭阖塘）
    parts.push(
      '<g class="map-water">' +
        // 淡水河（东西区分界）
        '<path d="M 412 46 C 425 140, 405 220, 420 295 C 432 360, 412 415, 426 468" fill="none" stroke="#B7D9E8" stroke-width="18" stroke-linecap="round"/>' +
        '<path d="M 412 46 C 425 140, 405 220, 420 295 C 432 360, 412 415, 426 468" fill="none" stroke="#8FBED4" stroke-width="1.2" stroke-dasharray="6 6"/>' +
        // 思源湖
        '<ellipse cx="215" cy="405" rx="58" ry="24" fill="#B7D9E8" stroke="#86B4CA" stroke-width="1.6"/>' +
        '<text x="215" y="409" font-size="11" font-weight="700" fill="#3B6D87" text-anchor="middle">思源湖</text>' +
        // 涵泽湖
        '<ellipse cx="478" cy="242" rx="34" ry="18" fill="#B7D9E8" stroke="#86B4CA" stroke-width="1.5"/>' +
        '<text x="478" y="246" font-size="10.5" font-weight="700" fill="#3B6D87" text-anchor="middle">涵泽湖</text>' +
        // 捭阖塘
        '<ellipse cx="604" cy="176" rx="28" ry="14" fill="#B7D9E8" stroke="#86B4CA" stroke-width="1.5"/>' +
        '<text x="604" y="180" font-size="10" font-weight="700" fill="#3B6D87" text-anchor="middle">捭阖塘</text>' +
      '</g>'
    );

    // 3. 校内主干道与大转盘
    parts.push(
      '<g class="map-roads">' +
        // 宣怀大道（东西主轴）
        '<line x1="88" y1="295" x2="874" y2="295" stroke="#EAE1D1" stroke-width="16" stroke-linecap="round"/>' +
        '<line x1="88" y1="295" x2="874" y2="295" stroke="#D3C3AB" stroke-width="1.5" stroke-dasharray="8 6"/>' +
        // 思源南路/北路（西区纵向）
        '<line x1="285" y1="88" x2="285" y2="454" stroke="#EAE1D1" stroke-width="12" stroke-linecap="round"/>' +
        // 叔同路（东区纵向）
        '<line x1="595" y1="80" x2="595" y2="444" stroke="#EAE1D1" stroke-width="12" stroke-linecap="round"/>' +
        // 西区生活连接道
        '<line x1="175" y1="245" x2="360" y2="245" stroke="#EFE8DA" stroke-width="7"/>' +
        // 东区南部通道
        '<line x1="595" y1="355" x2="835" y2="355" stroke="#EFE8DA" stroke-width="7"/>' +
        // 东区北部通道
        '<line x1="595" y1="150" x2="775" y2="150" stroke="#EFE8DA" stroke-width="7"/>' +
        // 东区大转盘
        '<circle cx="520" cy="295" r="18" fill="#FAF6EC" stroke="#D3C3AB" stroke-width="6"/>' +
        '<text x="520" y="324" font-size="9.5" fill="#8A7562" font-weight="600" text-anchor="middle">大转盘</text>' +
        // 路名标注
        '<text x="360" y="290" font-size="10.5" fill="#7D6856" font-weight="700" text-anchor="middle">宣怀大道</text>' +
        '<text x="595" y="428" font-size="10" fill="#7D6856" font-weight="700" text-anchor="middle">叔同路</text>' +
        '<text x="308" y="408" font-size="10" fill="#7D6856" font-weight="700" text-anchor="middle">思源南路</text>' +
        // 校门标注
        '<rect x="132" y="454" width="66" height="20" rx="6" fill="#4A3528"/>' +
        '<text x="165" y="468" font-size="10" font-weight="700" fill="#FFFDF9" text-anchor="middle">思源门</text>' +
        '<rect x="838" y="284" width="46" height="22" rx="6" fill="#4A3528"/>' +
        '<text x="861" y="299" font-size="9.5" font-weight="700" fill="#FFFDF9" text-anchor="middle">庙门</text>' +
      '</g>'
    );

    // 4. 教学楼与参考地标色块
    parts.push(
      '<g class="map-buildings" font-size="9.5" font-weight="600" fill="#756151" text-anchor="middle">' +
        '<rect x="275" y="330" width="46" height="28" rx="5" fill="#EFE4D2" stroke="#CBB69A"/>' +
        '<text x="298" y="347">包图</text>' +
        '<rect x="315" y="232" width="54" height="32" rx="5" fill="#EFE4D2" stroke="#CBB69A"/>' +
        '<text x="342" y="252">上中下院</text>' +
        '<rect x="300" y="138" width="44" height="28" rx="5" fill="#EFE4D2" stroke="#CBB69A"/>' +
        '<text x="322" y="156">李图</text>' +
        '<rect x="160" y="128" width="48" height="28" rx="5" fill="#EFE4D2" stroke="#CBB69A"/>' +
        '<text x="184" y="146">霍体</text>' +
        '<rect x="458" y="176" width="56" height="26" rx="5" fill="#EFE4D2" stroke="#CBB69A"/>' +
        '<text x="486" y="193">主图书馆</text>' +
        '<rect x="470" y="314" width="60" height="28" rx="5" fill="#EFE4D2" stroke="#CBB69A"/>' +
        '<text x="500" y="332">东上中下院</text>' +
        '<rect x="692" y="334" width="52" height="30" rx="5" fill="#EFE4D2" stroke="#CBB69A"/>' +
        '<text x="718" y="353">电院群楼</text>' +
        '<rect x="676" y="190" width="50" height="26" rx="5" fill="#EFE4D2" stroke="#CBB69A"/>' +
        '<text x="701" y="207">东三宿舍</text>' +
        '<rect x="646" y="88" width="58" height="26" rx="5" fill="#EFE4D2" stroke="#CBB69A"/>' +
        '<text x="675" y="105">生药/船建</text>' +
        '<rect x="780" y="394" width="56" height="24" rx="5" fill="#EFE4D2" stroke="#CBB69A"/>' +
        '<text x="808" y="410">医学大楼</text>' +
      '</g>'
    );

    // 指北针
    parts.push(
      '<g transform="translate(838, 86)">' +
        '<circle cx="0" cy="0" r="18" fill="rgba(255,253,249,0.9)" stroke="#CBB9A0" stroke-width="1.5"/>' +
        '<path d="M0 -12 L4 2 L0 -1 L-4 2 Z" fill="#D9683F"/>' +
        '<path d="M0 12 L3 2 L0 4 L-3 2 Z" fill="#B5A391"/>' +
        '<text x="0" y="-13" font-size="8.5" font-weight="800" fill="#766154" text-anchor="middle" dy="-2">N</text>' +
      '</g>'
    );

    // 分区水印
    parts.push(
      '<text x="148" y="86" font-size="15" font-weight="800" fill="rgba(125,104,86,0.22)">西 区</text>' +
      '<text x="530" y="86" font-size="15" font-weight="800" fill="rgba(125,104,86,0.22)">东 区</text>'
    );

    // 5. 路线折线
    if (route && route.points.length >= 2) {
      var polyStr = route.points.map(function (pt) { return pt[0] + ',' + pt[1]; }).join(' ');
      parts.push(
        '<polyline class="map-route-line" points="' + polyStr + '" fill="none" stroke="#D9683F" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="8 7"/>'
      );
    }

    // 6. 起点蓝点标记
    parts.push(
      '<g class="map-start-marker" transform="translate(' + startLandmark.x + ',' + startLandmark.y + ')">' +
        '<circle cx="0" cy="0" r="9" fill="rgba(74,137,184,0.22)"/>' +
        '<circle cx="0" cy="0" r="5" fill="#4A89B8" stroke="#FFFFFF" stroke-width="2"/>' +
        '<text x="0" y="-12" font-size="9.5" font-weight="800" fill="#255275" text-anchor="middle">起点·' + escapeSvg(startLandmark.short) + '</text>' +
      '</g>'
    );

    // 7. 全部 9 个食堂标注点
    var keys = Object.keys(CAMPUS_LOCATIONS);
    for (var k = 0; k < keys.length; k++) {
      var key = keys[k];
      var loc = CAMPUS_LOCATIONS[key];
      var isSelected = selectedCanteen === key;
      var isHighlighted = Boolean(highlightMap[key]);

      var fillColor = isSelected ? '#D9683F' : (isHighlighted ? '#E09F3E' : '#5E4637');
      var radius = isSelected ? 12 : (isHighlighted ? 9.5 : 8);

      parts.push(
        '<g class="map-pin' + (isSelected ? ' is-selected' : '') + (isHighlighted ? ' is-highlighted' : '') + '" ' +
          'data-canteen="' + escapeSvg(key) + '" role="button" tabindex="0" ' +
          'aria-label="查看 ' + escapeSvg(loc.name) + ' 位置">'
      );

      if (isSelected) {
        parts.push(
          '<circle class="map-pulse" cx="' + loc.x + '" cy="' + loc.y + '" r="16" fill="rgba(217,104,63,0.28)"/>' +
          '<circle class="map-pulse map-pulse-delay" cx="' + loc.x + '" cy="' + loc.y + '" r="16" fill="rgba(217,104,63,0.18)"/>'
        );
      } else if (isHighlighted) {
        parts.push(
          '<circle cx="' + loc.x + '" cy="' + loc.y + '" r="13" fill="rgba(224,159,62,0.24)"/>'
        );
      }

      parts.push(
        '<circle cx="' + loc.x + '" cy="' + loc.y + '" r="' + radius + '" fill="' + fillColor + '" stroke="#FFFDF9" stroke-width="2.4" filter="url(#pinShadow)"/>' +
        '<circle cx="' + loc.x + '" cy="' + loc.y + '" r="' + (isSelected ? 4 : 2.6) + '" fill="#FFFDF9"/>'
      );

      // 标签胶囊
      var labelW = loc.short.length * 11 + 14;
      var labelY = loc.y + (isSelected ? 22 : 19);
      if (key === '七餐' && !isSelected) labelY = loc.y - 22;

      parts.push(
        '<rect x="' + (loc.x - labelW / 2) + '" y="' + (labelY - 10) + '" width="' + labelW + '" height="16" rx="8" ' +
          'fill="' + (isSelected ? '#D9683F' : 'rgba(255,253,249,0.92)') + '" ' +
          'stroke="' + (isSelected ? '#B44822' : 'rgba(74,53,40,0.2)') + '" stroke-width="1"/>' +
        '<text x="' + loc.x + '" y="' + (labelY + 1.5) + '" font-size="10.5" font-weight="800" ' +
          'fill="' + (isSelected ? '#FFFDF9' : '#3D2C22') + '" text-anchor="middle">' + escapeSvg(loc.short) + '</text>'
      );

      parts.push('</g>');
    }

    // 8. 选中窗口浮动气泡（最后绘制确保在最顶层）
    if (selectedCanteen && CAMPUS_LOCATIONS[selectedCanteen]) {
      var target = CAMPUS_LOCATIONS[selectedCanteen];
      var calloutTitle = selectedWindow
        ? selectedWindow.canteenShort + ' · ' + selectedWindow.floor + ' ' + selectedWindow.windowName
        : target.name;
      var calloutSub = route
        ? '约 ' + route.meters + 'm · 步行 ' + route.walkMins + ' 分钟'
        : target.zone;

      var estW = clamp(Math.max(calloutTitle.length * 11.5, calloutSub.length * 9.5) + 26, 138, 260);
      var boxX = clamp(target.x - estW / 2, 14, MAP_WIDTH - estW - 14);
      var boxY = target.y - 68;
      if (boxY < 16) boxY = target.y + 36;

      parts.push(
        '<g class="map-callout" pointer-events="none" filter="url(#pinShadow)">' +
          '<rect x="' + boxX + '" y="' + boxY + '" width="' + estW + '" height="44" rx="10" fill="#3D2C22" stroke="#D9683F" stroke-width="1.8"/>' +
          '<text x="' + (boxX + estW / 2) + '" y="' + (boxY + 18) + '" font-size="11.5" font-weight="800" fill="#FFFDF9" text-anchor="middle">' + escapeSvg(calloutTitle) + '</text>' +
          '<text x="' + (boxX + estW / 2) + '" y="' + (boxY + 34) + '" font-size="10" font-weight="600" fill="#FFD3A8" text-anchor="middle">' + escapeSvg(calloutSub) + ' 🐸</text>' +
        '</g>'
      );
    }

    parts.push('</svg>');
    return parts.join('');
  }

  var api = {
    MAP_WIDTH: MAP_WIDTH,
    MAP_HEIGHT: MAP_HEIGHT,
    CAMPUS_LOCATIONS: CAMPUS_LOCATIONS,
    CAMPUS_LANDMARKS: CAMPUS_LANDMARKS,
    estimateRoute: estimateRoute,
    renderCampusMapSvg: renderCampusMapSvg
  };

  root.SJTUFood = Object.assign(root.SJTUFood || {}, api);

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
