(function () {
  'use strict';

  var NS = window.SJTUFood;
  var WINDOWS = NS.SJTU_CANTEEN_WINDOWS;
  var OPTIONS = NS.FILTER_OPTIONS;
  var PRESETS = NS.PRESET_QUERIES;
  var SPICY_LABELS = NS.SPICY_LABELS;

  var state = {
    text: '',
    mealPeriod: null,
    spicyPref: '',
    maxBudget: null,
    areaOrCanteen: null,
    flavors: [],
    expandedIds: {},
    pickedId: null,
    lastResponse: null,
    mapStartKey: 'baotu',
    gpsCoord: null,
    mapSelectedCanteen: null,
    mapCollapsed: false
  };

  var els = {
    scrollMapBtn: document.getElementById('scrollMapBtn'),
    shareBtn: document.getElementById('shareBtn'),
    phoneModeBtn: document.getElementById('phoneModeBtn'),
    blindBoxBtn: document.getElementById('blindBoxBtn'),
    queryInput: document.getElementById('queryInput'),
    clearQueryBtn: document.getElementById('clearQueryBtn'),
    searchBtn: document.getElementById('searchBtn'),
    presetsRow: document.getElementById('presetsRow'),
    mealFilters: document.getElementById('mealFilters'),
    spicyFilters: document.getElementById('spicyFilters'),
    budgetFilters: document.getElementById('budgetFilters'),
    canteenFilters: document.getElementById('canteenFilters'),
    flavorFilters: document.getElementById('flavorFilters'),
    resetFiltersBtn: document.getElementById('resetFiltersBtn'),
    whaleStatusText: document.getElementById('whaleStatusText'),
    intentTags: document.getElementById('intentTags'),
    resultCountText: document.getElementById('resultCountText'),
    pickedSummaryText: document.getElementById('pickedSummaryText'),
    fallbackBox: document.getElementById('fallbackBox'),
    fallbackText: document.getElementById('fallbackText'),
    relaxBtn: document.getElementById('relaxBtn'),
    cardsGrid: document.getElementById('cardsGrid'),
    frogEggBtn: document.getElementById('frogEggBtn'),
    mapSection: document.getElementById('mapSection'),
    mapStatusText: document.getElementById('mapStatusText'),
    mapFitBtn: document.getElementById('mapFitBtn'),
    mapToggleBtn: document.getElementById('mapToggleBtn'),
    mapBody: document.getElementById('mapBody'),
    mapStartFilters: document.getElementById('mapStartFilters'),
    gpsBtn: document.getElementById('gpsBtn'),
    leafletMapEl: document.getElementById('leafletMapEl'),
    svgMapEl: document.getElementById('svgMapEl'),
    mapRouteInfo: document.getElementById('mapRouteInfo'),
    modalBackdrop: document.getElementById('modalBackdrop'),
    modalGraphic: document.getElementById('modalGraphic'),
    modalTitle: document.getElementById('modalTitle'),
    modalDesc: document.getElementById('modalDesc'),
    modalBody: document.getElementById('modalBody'),
    modalActions: document.getElementById('modalActions'),
    toast: document.getElementById('toast')
  };

  var toastTimer = null;
  var debounceTimer = null;
  var autoFrogShownForQuery = '';

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      els.toast.classList.add('hidden');
    }, 3200);
  }

  function getActiveStartCoord() {
    if (state.mapStartKey === 'gps' && state.gpsCoord) {
      return state.gpsCoord;
    }
    var list = NS.REAL_CAMPUS_LANDMARKS;
    for (var i = 0; i < list.length; i++) {
      if (list[i].key === state.mapStartKey) return list[i];
    }
    return list[0];
  }

  function updateModeTabs(activeMode) {
    var btns = document.querySelectorAll('.map-mode-btn');
    for (var i = 0; i < btns.length; i++) {
      var m = btns[i].getAttribute('data-mode');
      btns[i].classList.toggle('active', m === activeMode);
    }
    els.mapFitBtn.classList.toggle('hidden', activeMode === 'svg');
    var mapCanvas = els.leafletMapEl ? els.leafletMapEl.parentElement : null;
    if (mapCanvas) {
      mapCanvas.classList.toggle('is-real-map', activeMode !== 'svg');
    }
  }

  var mapController = NS.createOnlineMapController({
    leafletEl: els.leafletMapEl,
    svgEl: els.svgMapEl,
    onSelectCanteen: function (canteen) {
      state.mapSelectedCanteen = canteen;
      state.mapCollapsed = false;
      state.areaOrCanteen = canteen;
      renderFilters();
      updateResults(false);
      var loc = NS.REAL_CAMPUS_LOCATIONS[canteen];
      showToast('已筛选并定位到：' + (loc ? loc.name : canteen));
    },
    onModeChange: function (activeMode) {
      updateModeTabs(activeMode);
    }
  });

  function readUrlParams() {
    try {
      var params = new URLSearchParams(window.location.search);
      var q = params.get('q');
      var canteen = params.get('canteen');
      var pick = params.get('pick');
      if (q) {
        state.text = q;
        els.queryInput.value = q;
        els.clearQueryBtn.classList.remove('hidden');
      }
      if (canteen && NS.REAL_CAMPUS_LOCATIONS[canteen]) {
        state.areaOrCanteen = canteen;
        state.mapSelectedCanteen = canteen;
      }
      if (pick && WINDOWS.some(function (w) { return w.id === pick; })) {
        var found = WINDOWS.find(function (w) { return w.id === pick; });
        state.pickedId = pick;
        state.mapSelectedCanteen = found.canteenShort;
      }
    } catch (e) {
      // Ignore URL parsing errors in restricted environments
    }
  }

  function buildShareUrl() {
    var base = window.location.origin + window.location.pathname;
    if (window.location.protocol === 'file:') {
      base = window.location.href.split('?')[0];
    }
    var params = new URLSearchParams();
    if (state.text.trim()) params.set('q', state.text.trim());
    if (state.areaOrCanteen) params.set('canteen', state.areaOrCanteen);
    if (state.pickedId) params.set('pick', state.pickedId);
    var qs = params.toString();
    return qs ? (base + '?' + qs) : base;
  }

  function copyShareLink() {
    var url = buildShareUrl();
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(url).then(function () {
        showToast('🔗 已复制分享链接，发给同学打开就能直达当前推荐！');
      }).catch(function () {
        window.prompt('复制以下链接分享给同学：', url);
      });
    } else {
      window.prompt('复制以下链接分享给同学：', url);
    }
  }

  function renderMatchRing(percent, tier) {
    if (percent === null) {
      return (
        '<div class="match-ring-wrap">' +
          '<svg class="match-ring" viewBox="0 0 60 60" aria-hidden="true">' +
            '<circle cx="30" cy="30" r="24" fill="#FBF1DA" stroke="rgba(224,159,62,0.5)" stroke-width="4"/>' +
            '<text x="30" y="34" text-anchor="middle" font-size="13" font-weight="800" fill="#9A630D">' +
              (tier === '短剧同款' ? '同款' : '口碑') +
            '</text>' +
          '</svg>' +
          '<span class="match-tier ' + (tier === '短剧同款' ? 'tier-ok' : 'tier-low') + '">' + escapeHtml(tier) + '</span>' +
        '</div>'
      );
    }

    var r = 24;
    var c = 2 * Math.PI * r;
    var offset = c - (percent / 100) * c;
    var strokeColor = percent >= 84 ? '#D9683F' : (percent >= 68 ? '#5F8F64' : (percent >= 58 ? '#E09F3E' : '#9B8A7E'));
    var tierClass = percent >= 84 ? 'tier-perfect' : (percent >= 68 ? 'tier-good' : (percent >= 58 ? 'tier-ok' : 'tier-low'));

    return (
      '<div class="match-ring-wrap" aria-label="匹配度 ' + percent + '%">' +
        '<svg class="match-ring" viewBox="0 0 60 60">' +
          '<circle cx="30" cy="30" r="' + r + '" fill="none" stroke="rgba(74,53,40,0.1)" stroke-width="5"/>' +
          '<circle cx="30" cy="30" r="' + r + '" fill="none" stroke="' + strokeColor + '" stroke-width="5" ' +
            'stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + offset.toFixed(1) + '" ' +
            'transform="rotate(-90 30 30)"/>' +
          '<text x="30" y="34" text-anchor="middle" font-size="13" font-weight="800" fill="#3D2C22">' + percent + '%</text>' +
        '</svg>' +
        '<span class="match-tier ' + tierClass + '">' + escapeHtml(tier) + '</span>' +
      '</div>'
    );
  }

  function renderFilterGroup(container, items, activeFn, onClickFn, extraClass) {
    container.innerHTML = '';
    for (var i = 0; i < items.length; i++) {
      (function (item) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'chip' + (extraClass ? ' ' + extraClass : '') + (activeFn(item) ? ' active' : '');
        btn.textContent = item.label;
        btn.addEventListener('click', function () {
          onClickFn(item);
        });
        container.appendChild(btn);
      })(items[i]);
    }
  }

  function renderPresets() {
    els.presetsRow.innerHTML = '<span class="presets-label">试试一键体验：</span>';
    for (var i = 0; i < PRESETS.length; i++) {
      (function (preset) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'preset-chip';
        btn.textContent = preset.label;
        btn.addEventListener('click', function () {
          state.text = preset.text;
          els.queryInput.value = preset.text;
          els.clearQueryBtn.classList.remove('hidden');
          updateResults(true);
        });
        els.presetsRow.appendChild(btn);
      })(PRESETS[i]);
    }
  }

  function renderFilters() {
    var mealItems = [{ value: null, label: '不限' }].concat(
      OPTIONS.mealPeriods.map(function (m) { return { value: m, label: m }; })
    );
    renderFilterGroup(els.mealFilters, mealItems, function (it) { return state.mealPeriod === it.value; }, function (it) {
      state.mealPeriod = it.value;
      renderFilters();
      updateResults();
    });

    var spicyItems = [{ value: '', label: '不限' }].concat(OPTIONS.spicyLevels);
    renderFilterGroup(els.spicyFilters, spicyItems, function (it) { return state.spicyPref === it.value; }, function (it) {
      state.spicyPref = it.value;
      renderFilters();
      updateResults();
    });

    var budgetItems = [{ value: null, label: '不限' }].concat(OPTIONS.budgets);
    renderFilterGroup(els.budgetFilters, budgetItems, function (it) { return state.maxBudget === it.value; }, function (it) {
      state.maxBudget = it.value;
      renderFilters();
      updateResults();
    });

    var canteenItems = [{ value: null, label: '全校区' }].concat(
      OPTIONS.canteens.map(function (c) { return { value: c, label: c }; })
    );
    renderFilterGroup(els.canteenFilters, canteenItems, function (it) { return state.areaOrCanteen === it.value; }, function (it) {
      state.areaOrCanteen = it.value;
      renderFilters();
      updateResults();
    });

    var flavorItems = OPTIONS.flavors.map(function (f) { return { value: f, label: f }; });
    renderFilterGroup(els.flavorFilters, flavorItems, function (it) { return state.flavors.indexOf(it.value) !== -1; }, function (it) {
      var idx = state.flavors.indexOf(it.value);
      if (idx === -1) state.flavors.push(it.value);
      else state.flavors.splice(idx, 1);
      renderFilters();
      updateResults();
    }, 'sage');
  }

  function renderWhaleBanner(response) {
    var tags = response.parsedIntent.summaryTags.slice();
    if (state.mealPeriod) tags.push('筛选:' + state.mealPeriod);
    if (state.spicyPref !== '') tags.push('筛选:' + SPICY_LABELS[parseInt(state.spicyPref, 10)]);
    if (state.maxBudget !== null) tags.push('筛选:≤' + state.maxBudget + '元');
    if (state.areaOrCanteen) tags.push('筛选:' + state.areaOrCanteen);
    for (var f = 0; f < state.flavors.length; f++) {
      tags.push('口味:' + state.flavors[f]);
    }

    var seen = {};
    var uniqueTags = [];
    for (var i = 0; i < tags.length; i++) {
      if (!seen[tags[i]]) {
        seen[tags[i]] = true;
        uniqueTags.push(tags[i]);
      }
    }

    if (!response.hasActiveQuery) {
      els.whaleStatusText.textContent = '大肥鱼待命中：先为你置顶了短剧 3 道主角同款，输入口味需求立刻算出真实匹配度！';
      els.intentTags.innerHTML = '<span class="intent-tag">支持自然语言</span><span class="intent-tag">支持否定词（如：不要辣）</span><span class="intent-tag">支持地标（如：包图/电院）</span>';
      return;
    }

    var top = response.topMatches[0];
    if (response.fallbackUsed) {
      els.whaleStatusText.textContent = '大肥鱼解析完成：当前条件太苛刻啦，已为你找出最接近的 3 个备选窗口。';
    } else if (top) {
      els.whaleStatusText.textContent =
        '大肥鱼推荐首推：' + top.item.canteenShort + ' · ' + top.item.floor + ' ' + top.item.windowName +
        '（匹配度 ' + top.matchPercent + '%）！';
    }

    els.intentTags.innerHTML = uniqueTags.map(function (t) {
      return '<span class="intent-tag">' + escapeHtml(t) + '</span>';
    }).join('');
  }

  function renderCards(response) {
    var displayList = response.topMatches;

    if (response.hasActiveQuery) {
      if (response.fallbackUsed) {
        els.fallbackBox.classList.remove('hidden');
        els.fallbackText.textContent = '没有完全满足所有条件的窗口（均低于 58% 匹配线），以下是最接近的 3 个备选供你参考。';
        els.resultCountText.textContent = '最接近备选：3 个窗口';
      } else {
        els.fallbackBox.classList.add('hidden');
        els.resultCountText.textContent = '匹配到 ' + displayList.length + ' 个推荐窗口（按匹配度从高到低排序）';
      }
    } else {
      els.fallbackBox.classList.add('hidden');
      els.resultCountText.textContent = '浏览全部 ' + displayList.length + ' 个闵行口碑窗口（短剧 3 道同款已置顶）';
    }

    var pickedItem = state.pickedId
      ? WINDOWS.find(function (w) { return w.id === state.pickedId; })
      : null;
    els.pickedSummaryText.textContent = pickedItem
      ? '✅ 已锁定：' + pickedItem.canteenShort + ' · ' + pickedItem.floor + ' ' + pickedItem.windowName
      : '';

    var html = '';
    for (var i = 0; i < displayList.length; i++) {
      var entry = displayList[i];
      var item = entry.item;
      var isExpanded = Boolean(state.expandedIds[item.id]);
      var isPicked = state.pickedId === item.id;
      var spicyText = SPICY_LABELS[item.spicyLevel] + (item.spicyLevel > 0 ? ' ' + '🌶'.repeat(item.spicyLevel) : '');

      var dishesHtml = item.signatureDishes.map(function (d) {
        return '<span class="dish-pill">' + escapeHtml(d) + '</span>';
      }).join('');

      var reasonsHtml = entry.reasons.map(function (r) {
        return '<span class="reason-pill">' + escapeHtml(r) + '</span>';
      }).join('');

      var breakdownHtml = '';
      if (isExpanded && entry.breakdown.length > 0) {
        var bars = entry.breakdown.map(function (b) {
          return (
            '<div class="breakdown-item">' +
              '<span>' + escapeHtml(b.label) + ' (' + b.weightPct + '%)</span>' +
              '<div class="bar-track"><div class="bar-fill" style="width:' + b.score + '%"></div></div>' +
              '<span>' + b.score + '分</span>' +
            '</div>'
          );
        }).join('');
        breakdownHtml =
          '<div class="breakdown-box">' +
            bars +
            '<p class="whale-note">🐳 ' + escapeHtml(item.whaleTip) + '</p>' +
          '</div>';
      } else if (isExpanded) {
        breakdownHtml =
          '<div class="breakdown-box">' +
            '<p class="whale-note" style="border-top:none;padding-top:0;margin-top:0;">🐳 ' + escapeHtml(item.whaleTip) + '（输入需求或选择筛选后展示五维权重拆解）</p>' +
          '</div>';
      }

      html +=
        '<article class="window-card' + (isPicked ? ' picked' : '') + (item.dramaTag ? ' is-drama' : '') + '">' +
          '<div class="card-top">' +
            '<div class="card-heading">' +
              '<div class="canteen-line">' +
                '<span class="canteen-badge">' + escapeHtml(item.canteenShort) + '</span>' +
                '<span class="floor-badge">' + escapeHtml(item.floor) + '</span>' +
                (item.dramaTag ? '<span class="drama-badge">🎬 同款</span>' : '') +
              '</div>' +
              '<h3 class="window-name">' + escapeHtml(item.windowName) + '</h3>' +
            '</div>' +
            renderMatchRing(entry.matchPercent, entry.tier) +
          '</div>' +
          '<div class="dishes-row">' + dishesHtml + '</div>' +
          '<div class="meta-row">' +
            '<span class="meta-price">¥' + item.priceMin + '–' + item.priceMax + '</span>' +
            '<span>' + escapeHtml(spicyText) + '</span>' +
            '<span>' + escapeHtml(item.mealPeriods.join(' / ')) + '</span>' +
          '</div>' +
          '<p class="card-highlight">' + escapeHtml(item.highlight) + '</p>' +
          '<div class="reasons-row">' + reasonsHtml + '</div>' +
          '<div class="card-actions">' +
            '<button class="btn btn-ghost js-toggle-detail" data-id="' + escapeHtml(item.id) + '" type="button">' +
              (isExpanded ? '收起拆解' : '算法打分拆解') +
            '</button>' +
            '<button class="btn ' + (isPicked ? 'btn-whale' : 'btn-primary') + ' js-pick-btn" data-id="' + escapeHtml(item.id) + '" type="button">' +
              (isPicked ? '✅ 已选定' : '选定这家') +
            '</button>' +
          '</div>' +
          breakdownHtml +
        '</article>';
    }

    els.cardsGrid.innerHTML = html;

    var toggleButtons = els.cardsGrid.querySelectorAll('.js-toggle-detail');
    for (var t = 0; t < toggleButtons.length; t++) {
      toggleButtons[t].addEventListener('click', function (ev) {
        var id = ev.currentTarget.getAttribute('data-id');
        state.expandedIds[id] = !state.expandedIds[id];
        renderCards(state.lastResponse);
      });
    }

    var pickButtons = els.cardsGrid.querySelectorAll('.js-pick-btn');
    for (var p = 0; p < pickButtons.length; p++) {
      pickButtons[p].addEventListener('click', function (ev) {
        var id = ev.currentTarget.getAttribute('data-id');
        selectWindow(id);
      });
    }
  }

  function renderMapStartFilters() {
    var items = NS.REAL_CAMPUS_LANDMARKS.map(function (lm) {
      return { value: lm.key, label: lm.short };
    });
    renderFilterGroup(
      els.mapStartFilters,
      items,
      function (it) { return state.mapStartKey === it.value; },
      function (it) {
        state.mapStartKey = it.value;
        els.gpsBtn.classList.remove('active');
        renderMapStartFilters();
        renderCampusMap();
      },
      'sage'
    );
    els.gpsBtn.classList.toggle('active', state.mapStartKey === 'gps' && Boolean(state.gpsCoord));
  }

  function renderCampusMap() {
    els.mapBody.classList.toggle('hidden', state.mapCollapsed);
    els.mapToggleBtn.textContent = state.mapCollapsed ? '展开地图' : '收起地图';

    var pickedWindow = state.pickedId
      ? WINDOWS.find(function (w) { return w.id === state.pickedId; })
      : null;

    var activeCanteen = state.mapSelectedCanteen || (pickedWindow ? pickedWindow.canteenShort : null);
    var highlighted = [];
    if (state.lastResponse && state.lastResponse.hasActiveQuery) {
      var seen = {};
      var topSlice = state.lastResponse.topMatches.slice(0, 5);
      for (var i = 0; i < topSlice.length; i++) {
        var c = topSlice[i].item.canteenShort;
        if (!seen[c]) {
          seen[c] = true;
          highlighted.push(c);
        }
      }
    }

    if (activeCanteen && NS.REAL_CAMPUS_LOCATIONS[activeCanteen]) {
      var loc = NS.REAL_CAMPUS_LOCATIONS[activeCanteen];
      if (pickedWindow && pickedWindow.canteenShort === activeCanteen) {
        els.mapStatusText.textContent = '已定位：' + activeCanteen + ' · ' + pickedWindow.floor + ' ' + pickedWindow.windowName;
      } else {
        els.mapStatusText.textContent = '正在查看：' + loc.name + '（' + loc.zone + '）';
      }
    } else {
      els.mapStatusText.textContent = '点击地图上的任意食堂，或在下方卡片点「选定这家」，即可在全地图上直接显示路线。';
    }

    var startCoord = getActiveStartCoord();
    mapController.update({
      selectedCanteen: activeCanteen,
      selectedWindow: pickedWindow && pickedWindow.canteenShort === activeCanteen ? pickedWindow : null,
      startCoord: startCoord,
      highlightedCanteens: highlighted
    });
    updateModeTabs(mapController.getMode());

    if (activeCanteen && NS.REAL_CAMPUS_LOCATIONS[activeCanteen]) {
      var route = NS.estimateRealRoute(startCoord, activeCanteen);
      var dest = route.dest;
      var targetLabel = pickedWindow && pickedWindow.canteenShort === activeCanteen
        ? dest.name + ' · ' + pickedWindow.floor + ' ' + pickedWindow.windowName
        : dest.name + '（' + dest.zone + '）';
      var dishLine = pickedWindow && pickedWindow.canteenShort === activeCanteen
        ? '招牌：' + pickedWindow.signatureDishes.join(' / ') + ' · '
        : '';

      els.mapRouteInfo.classList.remove('hidden');
      els.mapRouteInfo.innerHTML =
        '<div class="map-route-main">' +
          '<p class="map-route-title">📍 ' + escapeHtml(targetLabel) + '</p>' +
          '<p class="map-route-tip">' + escapeHtml(dishLine + route.tip) + '</p>' +
        '</div>' +
        '<div class="map-route-metrics">' +
          '<span class="metric-pill">约 ' + route.meters + ' m</span>' +
          '<span class="metric-pill sage">步行约 ' + route.walkMins + ' 分钟</span>' +
          '<span class="metric-pill sage">骑车约 ' + route.bikeMins + ' 分钟</span>' +
        '</div>';
    } else {
      els.mapRouteInfo.classList.add('hidden');
      els.mapRouteInfo.innerHTML = '';
    }
  }

  function requestGpsStart() {
    if (!navigator.geolocation) {
      showToast('当前浏览器不支持定位，已保持默认出发地「包图」');
      return;
    }
    showToast('正在获取你在闵行校区的实时位置…');
    navigator.geolocation.getCurrentPosition(
      function (pos) {
        var lat = pos.coords.latitude;
        var lon = pos.coords.longitude;
        if (!NS.isInsideCampus(lat, lon)) {
          showToast('检测到你当前不在交大闵行校区范围内，已为你保留出发地「包图」');
          return;
        }
        state.gpsCoord = { key: 'gps', name: '我的当前位置', short: '我在这里', lat: lat, lon: lon };
        state.mapStartKey = 'gps';
        renderMapStartFilters();
        renderCampusMap();
        showToast('已切换到你的校内实时位置作为出发地！');
      },
      function () {
        showToast('未获取到定位权限，已保持默认出发地「包图」');
      },
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 60000 }
    );
  }

  function selectWindow(id) {
    state.pickedId = id;
    var item = WINDOWS.find(function (w) { return w.id === id; });
    if (item) {
      state.mapSelectedCanteen = item.canteenShort;
      state.mapCollapsed = false;
      showToast('已锁定：' + item.canteenShort + ' · ' + item.floor + ' ' + item.windowName + ' — 已在交大全地图标注路线！');
    }
    if (state.lastResponse) renderCards(state.lastResponse);
    renderCampusMap();
    mapController.invalidateSize();
    if (els.mapSection && typeof els.mapSection.scrollIntoView === 'function') {
      els.mapSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function closeModal() {
    els.modalBackdrop.classList.add('hidden');
  }

  function openBlindBoxModal() {
    var pool = state.lastResponse && state.lastResponse.topMatches.length > 0
      ? state.lastResponse.topMatches
      : [];
    var picked = NS.pickBlindBox(pool);
    if (!picked) {
      showToast('暂无候选窗口，请先重置条件～');
      return;
    }
    var item = picked.item;
    var pctText = picked.matchPercent !== null ? '匹配度 ' + picked.matchPercent + '%' : '人气推荐';

    els.modalGraphic.innerHTML =
      '<img class="modal-dafeiyu" src="./assets/dafeiyu-full.png" alt="大肥鱼">';
    els.modalTitle.textContent = '大肥鱼帮你拍板！';
    els.modalDesc.textContent = '按当前匹配度加权随机抽选，今天就去这家干饭吧：';
    els.modalBody.innerHTML =
      '<div class="canteen-line"><span class="canteen-badge">' + escapeHtml(item.canteenShort) + '</span>' +
      '<span class="floor-badge">' + escapeHtml(item.floor) + '</span>' +
      '<span class="drama-badge">' + escapeHtml(pctText) + '</span></div>' +
      '<h3 style="margin:6px 0 4px;">' + escapeHtml(item.windowName) + '</h3>' +
      '<p style="margin:0 0 6px;font-size:13px;color:#554236;">招牌：' + escapeHtml(item.signatureDishes.join(' / ')) + '（¥' + item.priceMin + '–' + item.priceMax + '）</p>' +
      '<p style="margin:0;font-size:12px;color:#2D6089;font-weight:600;">' + escapeHtml(item.whaleTip) + '</p>';

    els.modalActions.innerHTML =
      '<button id="modalReroll" class="btn btn-ghost" type="button">再抽一次</button>' +
      '<button id="modalConfirm" class="btn btn-primary" type="button">就决定是它了！</button>';

    document.getElementById('modalReroll').addEventListener('click', openBlindBoxModal);
    document.getElementById('modalConfirm').addEventListener('click', function () {
      selectWindow(item.id);
      closeModal();
    });
    els.modalBackdrop.classList.remove('hidden');
  }

  function openFrogEasterEggModal() {
    var top = state.lastResponse && state.lastResponse.topMatches[0]
      ? state.lastResponse.topMatches[0].item
      : WINDOWS[2];

    els.modalGraphic.innerHTML =
      '<div class="standee-stage">' +
        '<div class="standee-base" aria-hidden="true"></div>' +
        '<img class="standee-img" src="./assets/standee-frog.png" alt="校园神秘流动立牌">' +
        '<div class="standee-note">' +
          '<div class="standee-note-top">前方干饭</div>' +
          '<div class="standee-note-bottom">速冲' + escapeHtml(top.canteenShort) + '！</div>' +
        '</div>' +
      '</div>';
    els.modalTitle.textContent = '发现校园神秘流动立牌！';
    els.modalDesc.textContent = '你一抬头，它又从包图草丛瞬移到了今天的首推食堂门口。';
    els.modalBody.innerHTML =
      '<p style="margin:0 0 6px;font-size:13px;"><strong>纸条情报：</strong>前方干饭，速冲 <strong>' +
      escapeHtml(top.canteenShort) + ' · ' + escapeHtml(top.floor) + ' ' + escapeHtml(top.windowName) + '</strong>！</p>' +
      '<p style="margin:0;font-size:12px;color:#766154;">（短剧彩蛋提示：这是一块静止的纸板立牌，绝对不是活的——至少在没加错 Prompt 时是这样。）</p>';
    els.modalActions.innerHTML =
      '<button id="frogGoBtn" class="btn btn-primary" type="button">听立牌的，锁定这家</button>' +
      '<button id="frogCloseBtn" class="btn btn-ghost" type="button">悄悄溜走</button>';

    document.getElementById('frogGoBtn').addEventListener('click', function () {
      selectWindow(top.id);
      closeModal();
    });
    document.getElementById('frogCloseBtn').addEventListener('click', closeModal);
    els.modalBackdrop.classList.remove('hidden');
  }

  function updateResults(allowAutoFrog) {
    var response = NS.recommendWindows(WINDOWS, {
      text: state.text,
      mealPeriod: state.mealPeriod,
      spicyPref: state.spicyPref,
      maxBudget: state.maxBudget,
      areaOrCanteen: state.areaOrCanteen,
      flavors: state.flavors
    });
    state.lastResponse = response;
    renderWhaleBanner(response);
    renderCards(response);
    renderCampusMap();

    if (allowAutoFrog && response.easterEggFrog && autoFrogShownForQuery !== state.text) {
      autoFrogShownForQuery = state.text;
      openFrogEasterEggModal();
    }
  }

  function resetAll() {
    state.text = '';
    state.mealPeriod = null;
    state.spicyPref = '';
    state.maxBudget = null;
    state.areaOrCanteen = null;
    state.flavors = [];
    state.expandedIds = {};
    state.pickedId = null;
    state.mapSelectedCanteen = null;
    autoFrogShownForQuery = '';
    els.queryInput.value = '';
    els.clearQueryBtn.classList.add('hidden');
    renderFilters();
    updateResults(false);
  }

  function bindEvents() {
    els.queryInput.addEventListener('input', function () {
      state.text = els.queryInput.value;
      els.clearQueryBtn.classList.toggle('hidden', !state.text);
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(function () {
        updateResults(true);
      }, 120);
    });

    els.queryInput.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') {
        if (debounceTimer) clearTimeout(debounceTimer);
        state.text = els.queryInput.value;
        updateResults(true);
      }
    });

    els.clearQueryBtn.addEventListener('click', function () {
      state.text = '';
      autoFrogShownForQuery = '';
      els.queryInput.value = '';
      els.clearQueryBtn.classList.add('hidden');
      els.queryInput.focus();
      updateResults(false);
    });

    els.searchBtn.addEventListener('click', function () {
      if (debounceTimer) clearTimeout(debounceTimer);
      state.text = els.queryInput.value;
      updateResults(true);
    });

    els.resetFiltersBtn.addEventListener('click', resetAll);

    els.relaxBtn.addEventListener('click', function () {
      state.maxBudget = null;
      state.areaOrCanteen = null;
      state.mealPeriod = null;
      renderFilters();
      updateResults(false);
      showToast('已帮你放宽预算、餐段与食堂范围');
    });

    els.scrollMapBtn.addEventListener('click', function () {
      state.mapCollapsed = false;
      renderCampusMap();
      mapController.invalidateSize();
      if (els.mapSection && typeof els.mapSection.scrollIntoView === 'function') {
        els.mapSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });

    els.shareBtn.addEventListener('click', copyShareLink);

    els.mapFitBtn.addEventListener('click', function () {
      mapController.fitCampus();
    });

    els.mapToggleBtn.addEventListener('click', function () {
      state.mapCollapsed = !state.mapCollapsed;
      renderCampusMap();
      if (!state.mapCollapsed) mapController.invalidateSize();
    });

    var modeBtns = document.querySelectorAll('.map-mode-btn');
    for (var i = 0; i < modeBtns.length; i++) {
      modeBtns[i].addEventListener('click', function (ev) {
        var nextMode = ev.currentTarget.getAttribute('data-mode');
        updateModeTabs(nextMode);
        mapController.setMode(nextMode);
        mapController.invalidateSize();
      });
    }

    els.gpsBtn.addEventListener('click', requestGpsStart);

    els.phoneModeBtn.addEventListener('click', function () {
      var active = document.body.classList.toggle('phone-mode');
      els.phoneModeBtn.classList.toggle('active', active);
      els.phoneModeBtn.textContent = active ? '🖥 返回宽屏视图' : '📱 手机演示视图';
      mapController.invalidateSize();
    });

    els.blindBoxBtn.addEventListener('click', openBlindBoxModal);
    els.frogEggBtn.addEventListener('click', openFrogEasterEggModal);

    els.modalBackdrop.addEventListener('click', function (ev) {
      if (ev.target === els.modalBackdrop) closeModal();
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !els.modalBackdrop.classList.contains('hidden')) {
        closeModal();
      }
    });
  }

  readUrlParams();
  renderPresets();
  renderFilters();
  renderMapStartFilters();
  bindEvents();
  updateResults(false);
})();
