(function () {
  'use strict';

  var NS = window.SJTUFood;
  var WINDOWS = NS.SJTU_CANTEEN_WINDOWS;
  var OPTIONS = NS.FILTER_OPTIONS;
  var PRESETS = NS.PRESET_QUERIES;
  var SPICY_LABELS = NS.SPICY_LABELS;
  var STORAGE_KEY = 'sjtu_food_user_state_v1';

  function loadUserState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { want: [], tried: [], notes: {}, theme: 'light' };
      var parsed = JSON.parse(raw);
      return {
        want: Array.isArray(parsed.want) ? parsed.want : [],
        tried: Array.isArray(parsed.tried) ? parsed.tried : [],
        notes: parsed.notes && typeof parsed.notes === 'object' ? parsed.notes : {},
        theme: parsed.theme === 'dark' ? 'dark' : 'light'
      };
    } catch (e) {
      return { want: [], tried: [], notes: {}, theme: 'light' };
    }
  }

  var userState = loadUserState();

  function saveUserState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(userState));
    } catch (e) {
      // Ignore storage quota errors
    }
  }

  var state = {
    activeTab: 'find',
    text: '',
    mealPeriod: null,
    spicyPref: '',
    maxBudget: null,
    areaOrCanteen: null,
    flavors: [],
    sortBy: 'match',
    viewMode: 'grid',
    favSubTab: 'want',
    compareIds: [],
    pickedId: null,
    lastResponse: null,
    mapStartKey: 'baotu',
    gpsCoord: null,
    mapSelectedCanteen: null,
    mapCollapsed: false,
    sidebarCanteen: null
  };

  var els = {
    brandHomeBtn: document.getElementById('brandHomeBtn'),
    favBadge: document.getElementById('favBadge'),
    departurePill: document.getElementById('departurePill'),
    departureLabel: document.getElementById('departureLabel'),
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    phoneModeBtn: document.getElementById('phoneModeBtn'),
    shareBtn: document.getElementById('shareBtn'),
    blindBoxBtn: document.getElementById('blindBoxBtn'),
    tabFind: document.getElementById('tabFind'),
    tabMap: document.getElementById('tabMap'),
    tabFav: document.getElementById('tabFav'),
    queryInput: document.getElementById('queryInput'),
    clearQueryBtn: document.getElementById('clearQueryBtn'),
    searchBtn: document.getElementById('searchBtn'),
    heroRandomBtn: document.getElementById('heroRandomBtn'),
    globalShuiyuanLink: document.getElementById('globalShuiyuanLink'),
    globalXhsLink: document.getElementById('globalXhsLink'),
    presetsRow: document.getElementById('presetsRow'),
    mealFilters: document.getElementById('mealFilters'),
    spicyFilters: document.getElementById('spicyFilters'),
    budgetFilters: document.getElementById('budgetFilters'),
    canteenFilters: document.getElementById('canteenFilters'),
    flavorFilters: document.getElementById('flavorFilters'),
    resetFiltersBtn: document.getElementById('resetFiltersBtn'),
    whaleStatusText: document.getElementById('whaleStatusText'),
    intentTags: document.getElementById('intentTags'),
    inlineMapSlot: document.getElementById('inlineMapSlot'),
    fullMapSlot: document.getElementById('fullMapSlot'),
    mapModule: document.getElementById('mapModule'),
    mapStatusText: document.getElementById('mapStatusText'),
    openFullMapBtn: document.getElementById('openFullMapBtn'),
    mapToggleBtn: document.getElementById('mapToggleBtn'),
    mapBody: document.getElementById('mapBody'),
    mapStartFilters: document.getElementById('mapStartFilters'),
    gpsBtn: document.getElementById('gpsBtn'),
    glViewport: document.getElementById('glViewport'),
    glMapEl: document.getElementById('glMapEl'),
    svgMapEl: document.getElementById('svgMapEl'),
    mapAttrib: document.getElementById('mapAttrib'),
    dock3DBtn: document.getElementById('dock3DBtn'),
    dockRotLBtn: document.getElementById('dockRotLBtn'),
    dockRotRBtn: document.getElementById('dockRotRBtn'),
    dockGpsBtn: document.getElementById('dockGpsBtn'),
    dockFocusBtn: document.getElementById('dockFocusBtn'),
    dockResetBtn: document.getElementById('dockResetBtn'),
    mapRouteInfo: document.getElementById('mapRouteInfo'),
    resultCountText: document.getElementById('resultCountText'),
    pickedSummaryText: document.getElementById('pickedSummaryText'),
    sortSelect: document.getElementById('sortSelect'),
    viewGridBtn: document.getElementById('viewGridBtn'),
    viewListBtn: document.getElementById('viewListBtn'),
    fallbackBox: document.getElementById('fallbackBox'),
    fallbackText: document.getElementById('fallbackText'),
    relaxBtn: document.getElementById('relaxBtn'),
    cardsGrid: document.getElementById('cardsGrid'),
    sidebarCount: document.getElementById('sidebarCount'),
    sidebarCanteens: document.getElementById('sidebarCanteens'),
    sidebarList: document.getElementById('sidebarList'),
    favRandomBtn: document.getElementById('favRandomBtn'),
    wantCount: document.getElementById('wantCount'),
    triedCount: document.getElementById('triedCount'),
    notedCount: document.getElementById('notedCount'),
    favGrid: document.getElementById('favGrid'),
    favEmpty: document.getElementById('favEmpty'),
    favEmptyText: document.getElementById('favEmptyText'),
    goFindBtn: document.getElementById('goFindBtn'),
    frogEggBtn: document.getElementById('frogEggBtn'),
    compareBar: document.getElementById('compareBar'),
    compareCount: document.getElementById('compareCount'),
    compareChips: document.getElementById('compareChips'),
    compareClearBtn: document.getElementById('compareClearBtn'),
    compareOpenBtn: document.getElementById('compareOpenBtn'),
    modalBackdrop: document.getElementById('modalBackdrop'),
    modalCard: document.getElementById('modalCard'),
    modalCloseX: document.getElementById('modalCloseX'),
    modalContent: document.getElementById('modalContent'),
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
    }, 3000);
  }

  function getActiveStartCoord() {
    if (state.mapStartKey === 'gps' && state.gpsCoord) return state.gpsCoord;
    var list = NS.REAL_CAMPUS_LANDMARKS;
    for (var i = 0; i < list.length; i++) {
      if (list[i].key === state.mapStartKey) return list[i];
    }
    return list[0];
  }

  function updateDeparturePill() {
    var s = getActiveStartCoord();
    els.departureLabel.textContent = (s.short || '包图') + '出发';
  }

  function applyTheme(t) {
    userState.theme = t === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', userState.theme);
    els.themeToggleBtn.textContent = userState.theme === 'dark' ? '☀️' : '🌙';
    saveUserState();
    if (mapController) mapController.setTheme(userState.theme);
  }

  function updateModeTabs(activeMode) {
    var btns = document.querySelectorAll('.map-mode-btn');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('active', btns[i].getAttribute('data-mode') === activeMode);
    }
  }

  var latestRouteInfo = null;

  var mapController = NS.createOnlineMapController({
    viewportEl: els.glViewport,
    glEl: els.glMapEl,
    svgEl: els.svgMapEl,
    attribEl: els.mapAttrib,
    theme: userState.theme,
    onSelectCanteen: function (canteen) {
      state.mapSelectedCanteen = canteen;
      state.sidebarCanteen = canteen;
      state.mapCollapsed = false;
      if (state.activeTab === 'find') {
        state.areaOrCanteen = canteen;
        renderFilters();
        updateResults(false);
        renderCampusMap(true);
      } else {
        renderMapSidebar();
        renderCampusMap(true);
      }
      var loc = NS.REAL_CAMPUS_LOCATIONS[canteen];
      showToast('已定位 3D 大楼：' + (loc ? loc.name : canteen));
    },
    onRouteResolved: function (info) {
      latestRouteInfo = info;
      renderRouteCard(info);
    },
    onModeChange: function (m) {
      updateModeTabs(m);
    }
  });

  function updateGlobalCommunityLinks() {
    var links = NS.buildGlobalCommunityLinks(state.text);
    els.globalShuiyuanLink.href = links.shuiyuan;
    els.globalXhsLink.href = links.xiaohongshu;
  }

  function updateSavedCounts() {
    var wantN = userState.want.length;
    var triedN = userState.tried.length;
    var notedN = Object.keys(userState.notes).filter(function (k) {
      return String(userState.notes[k] || '').trim().length > 0;
    }).length;
    els.wantCount.textContent = wantN;
    els.triedCount.textContent = triedN;
    els.notedCount.textContent = notedN;
    els.favBadge.textContent = wantN;
    els.favBadge.classList.toggle('hidden', wantN === 0);
  }

  function toggleListMembership(listName, id) {
    var arr = userState[listName];
    var idx = arr.indexOf(id);
    if (idx === -1) {
      arr.push(id);
      showToast(listName === 'want' ? '❤️ 已加入想吃清单' : '✅ 已标记为吃过');
    } else {
      arr.splice(idx, 1);
      showToast(listName === 'want' ? '已移出想吃清单' : '已取消吃过标记');
    }
    saveUserState();
    updateSavedCounts();
    if (state.lastResponse) renderCards(state.lastResponse);
    if (state.activeTab === 'fav') renderFavTab();
  }

  function toggleCompare(id) {
    var idx = state.compareIds.indexOf(id);
    if (idx !== -1) {
      state.compareIds.splice(idx, 1);
    } else {
      if (state.compareIds.length >= 3) {
        showToast('最多同时对比 3 家窗口哦，请先移除一家');
        return;
      }
      state.compareIds.push(id);
    }
    renderCompareBar();
    if (state.lastResponse) renderCards(state.lastResponse);
  }

  function renderCompareBar() {
    var ids = state.compareIds;
    els.compareCount.textContent = ids.length;
    els.compareBar.classList.toggle('hidden', ids.length === 0);
    els.compareChips.innerHTML = ids.map(function (id) {
      var w = WINDOWS.find(function (x) { return x.id === id; });
      if (!w) return '';
      return '<span class="compare-chip">' + escapeHtml(w.canteenShort + '·' + w.windowName) +
        '<button type="button" data-rm="' + escapeHtml(id) + '" aria-label="移除">✕</button></span>';
    }).join('');
    var rmBtns = els.compareChips.querySelectorAll('button[data-rm]');
    for (var i = 0; i < rmBtns.length; i++) {
      rmBtns[i].addEventListener('click', function (ev) {
        toggleCompare(ev.currentTarget.getAttribute('data-rm'));
      });
    }
  }

  function switchTab(tab) {
    state.activeTab = tab;
    var tabBtns = document.querySelectorAll('.nav-tab');
    for (var i = 0; i < tabBtns.length; i++) {
      tabBtns[i].classList.toggle('active', tabBtns[i].getAttribute('data-tab') === tab);
    }
    els.tabFind.classList.toggle('hidden', tab !== 'find');
    els.tabMap.classList.toggle('hidden', tab !== 'map');
    els.tabFav.classList.toggle('hidden', tab !== 'fav');

    // 复用同一个 MapLibre WebGL 实例在不同页签间切换
    if (tab === 'map') {
      els.fullMapSlot.appendChild(els.mapModule);
      state.mapCollapsed = false;
      els.openFullMapBtn.classList.add('hidden');
      renderMapSidebar();
      renderCampusMap();
      mapController.resize();
      setTimeout(function () {
        if (state.mapSelectedCanteen) mapController.focusRoute(true);
        else mapController.resetCamera();
      }, 140);
    } else if (tab === 'find') {
      els.inlineMapSlot.appendChild(els.mapModule);
      els.openFullMapBtn.classList.remove('hidden');
      renderCampusMap();
      mapController.resize();
    } else if (tab === 'fav') {
      renderFavTab();
    }

    try {
      window.location.hash = tab === 'find' ? '#/find' : (tab === 'map' ? '#/map' : '#/fav');
    } catch (e) {}
  }

  function readUrlState() {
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
    } catch (e) {}
  }

  function buildShareUrl() {
    var base = window.location.protocol === 'file:'
      ? window.location.href.split('?')[0].split('#')[0]
      : (window.location.origin + window.location.pathname);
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
        showToast('🔗 已复制分享链接，发给同学即可直达！');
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
            '<circle cx="30" cy="30" r="24" fill="var(--gold-soft)" stroke="var(--gold)" stroke-width="3.5"/>' +
            '<text x="30" y="34" text-anchor="middle" font-size="12" font-weight="800" fill="var(--gold)">' +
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
    var strokeColor = percent >= 84 ? '#E84921' : (percent >= 68 ? '#3F7D56' : (percent >= 58 ? '#D9922B' : '#9B8A7E'));
    var tierClass = percent >= 84 ? 'tier-perfect' : (percent >= 68 ? 'tier-good' : (percent >= 58 ? 'tier-ok' : 'tier-low'));

    return (
      '<div class="match-ring-wrap">' +
        '<svg class="match-ring" viewBox="0 0 60 60">' +
          '<circle cx="30" cy="30" r="' + r + '" fill="none" stroke="rgba(120,95,75,0.16)" stroke-width="5"/>' +
          '<circle cx="30" cy="30" r="' + r + '" fill="none" stroke="' + strokeColor + '" stroke-width="5" stroke-linecap="round" ' +
            'stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + offset.toFixed(1) + '" transform="rotate(-90 30 30)"/>' +
          '<text x="30" y="34" text-anchor="middle" font-size="13" font-weight="800" fill="currentColor">' + percent + '%</text>' +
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
    els.presetsRow.innerHTML = '<span class="presets-label">快捷场景：</span>';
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
    renderFilterGroup(els.mealFilters, [{ value: null, label: '不限' }].concat(
      OPTIONS.mealPeriods.map(function (m) { return { value: m, label: m }; })
    ), function (it) { return state.mealPeriod === it.value; }, function (it) {
      state.mealPeriod = it.value; renderFilters(); updateResults();
    });

    renderFilterGroup(els.spicyFilters, [{ value: '', label: '不限' }].concat(OPTIONS.spicyLevels),
      function (it) { return state.spicyPref === it.value; }, function (it) {
        state.spicyPref = it.value; renderFilters(); updateResults();
      });

    renderFilterGroup(els.budgetFilters, [{ value: null, label: '不限' }].concat(OPTIONS.budgets),
      function (it) { return state.maxBudget === it.value; }, function (it) {
        state.maxBudget = it.value; renderFilters(); updateResults();
      });

    renderFilterGroup(els.canteenFilters, [{ value: null, label: '全校区' }].concat(
      OPTIONS.canteens.map(function (c) { return { value: c, label: c }; })
    ), function (it) { return state.areaOrCanteen === it.value; }, function (it) {
      state.areaOrCanteen = it.value; renderFilters(); updateResults();
    });

    renderFilterGroup(els.flavorFilters, OPTIONS.flavors.map(function (f) { return { value: f, label: f }; }),
      function (it) { return state.flavors.indexOf(it.value) !== -1; }, function (it) {
        var idx = state.flavors.indexOf(it.value);
        if (idx === -1) state.flavors.push(it.value);
        else state.flavors.splice(idx, 1);
        renderFilters(); updateResults();
      }, 'sage');
  }

  function renderWhaleBanner(response) {
    var tags = response.parsedIntent.summaryTags.slice();
    if (state.mealPeriod) tags.push('筛选:' + state.mealPeriod);
    if (state.spicyPref !== '') tags.push('筛选:' + SPICY_LABELS[parseInt(state.spicyPref, 10)]);
    if (state.maxBudget !== null) tags.push('筛选:≤' + state.maxBudget + '元');
    if (state.areaOrCanteen) tags.push('筛选:' + state.areaOrCanteen);
    for (var f = 0; f < state.flavors.length; f++) tags.push('口味:' + state.flavors[f]);
    var uniqueTags = tags.filter(function (v, idx, self) { return self.indexOf(v) === idx; });

    if (!response.hasActiveQuery) {
      els.whaleStatusText.textContent = '大肥鱼待命中：已置顶短剧 3 道同款，点击卡片可查水源/小红书评价并直搜原帖！';
      els.intentTags.innerHTML = '<span class="intent-tag">支持自然语言</span><span class="intent-tag">支持否定词（如：不要辣）</span><span class="intent-tag">3D 建筑点击直达</span>';
      return;
    }

    var top = response.topMatches[0];
    if (response.fallbackUsed) {
      els.whaleStatusText.textContent = '大肥鱼解析完成：当前条件较严，已为你找出最接近的 3 个备选窗口。';
    } else if (top) {
      els.whaleStatusText.textContent = '大肥鱼首推：' + top.item.canteenShort + ' · ' + top.item.floor + ' ' + top.item.windowName + '（匹配度 ' + top.matchPercent + '%）！';
    }
    els.intentTags.innerHTML = uniqueTags.map(function (t) { return '<span class="intent-tag">' + escapeHtml(t) + '</span>'; }).join('');
  }

  function sortEntries(entries) {
    var start = getActiveStartCoord();
    var copy = entries.slice();
    if (state.sortBy === 'distance') {
      copy.sort(function (a, b) {
        var ra = NS.estimateRealRoute(start, a.item.canteenShort);
        var rb = NS.estimateRealRoute(start, b.item.canteenShort);
        return (ra ? ra.meters : 9999) - (rb ? rb.meters : 9999);
      });
    } else if (state.sortBy === 'priceAsc') {
      copy.sort(function (a, b) { return a.item.priceAvg - b.item.priceAvg; });
    } else if (state.sortBy === 'drama') {
      copy.sort(function (a, b) {
        var ad = a.item.dramaTag ? 1 : 0;
        var bd = b.item.dramaTag ? 1 : 0;
        if (bd !== ad) return bd - ad;
        return (b.matchPercent || 0) - (a.matchPercent || 0);
      });
    }
    return copy;
  }

  function buildCardHtml(entry) {
    var item = entry.item;
    var start = getActiveStartCoord();
    var route = NS.estimateRealRoute(start, item.canteenShort);
    var isPicked = state.pickedId === item.id;
    var isWant = userState.want.indexOf(item.id) !== -1;
    var isCmp = state.compareIds.indexOf(item.id) !== -1;
    var noteText = String(userState.notes[item.id] || '').trim();
    var spicyText = SPICY_LABELS[item.spicyLevel] + (item.spicyLevel > 0 ? ' ' + '🌶'.repeat(item.spicyLevel) : '');

    return (
      '<article class="window-card' + (isPicked ? ' picked' : '') + (item.dramaTag ? ' is-drama' : '') + '" data-id="' + escapeHtml(item.id) + '">' +
        '<div class="card-top">' +
          '<div class="card-heading">' +
            '<div class="canteen-line">' +
              '<span class="canteen-badge">' + escapeHtml(item.canteenShort) + '</span>' +
              '<span class="floor-badge">' + escapeHtml(item.floor) + '</span>' +
              (item.dramaTag ? '<span class="drama-badge">🎬 同款</span>' : '') +
            '</div>' +
            '<h3 class="window-name">' + escapeHtml(item.windowName) + '</h3>' +
          '</div>' +
          '<div class="card-top-right">' +
            '<button class="heart-btn' + (isWant ? ' active' : '') + '" data-action="want" data-id="' + escapeHtml(item.id) + '" type="button" title="想吃清单">' + (isWant ? '♥' : '♡') + '</button>' +
            renderMatchRing(entry.matchPercent, entry.tier) +
          '</div>' +
        '</div>' +
        '<div class="dishes-row">' + item.signatureDishes.map(function (d) { return '<span class="dish-pill">' + escapeHtml(d) + '</span>'; }).join('') + '</div>' +
        '<div class="meta-row">' +
          '<span class="meta-price">¥' + item.priceMin + '–' + item.priceMax + '</span>' +
          '<span>' + escapeHtml(spicyText) + '</span>' +
          (route ? '<span>约 ' + route.meters + 'm · 步行 ' + route.walkMins + ' 分</span>' : '') +
        '</div>' +
        '<div class="review-box sy"><span class="review-badge sy">水源</span><span>' + escapeHtml(item.shuiyuanTip || item.highlight) + '</span></div>' +
        '<div class="review-box xhs"><span class="review-badge xhs">小红书</span><span>' + escapeHtml(item.xhsTip || '') + '</span></div>' +
        (noteText ? '<div class="card-note-preview">📝 我的笔记：' + escapeHtml(noteText) + '</div>' : '') +
        '<div class="card-actions">' +
          '<button class="btn btn-ghost" data-action="detail" data-id="' + escapeHtml(item.id) + '" type="button">详情&搜帖</button>' +
          '<button class="btn btn-ghost' + (isCmp ? ' active' : '') + '" data-action="compare" data-id="' + escapeHtml(item.id) + '" type="button">' + (isCmp ? '✓ 已加对比' : '+ 对比') + '</button>' +
          '<button class="btn btn-primary" data-action="pick" data-id="' + escapeHtml(item.id) + '" type="button">' + (isPicked ? '✅ 已定这家' : '3D定位') + '</button>' +
        '</div>' +
      '</article>'
    );
  }

  function bindCardContainerEvents(container) {
    var cards = container.querySelectorAll('.window-card');
    for (var i = 0; i < cards.length; i++) {
      cards[i].addEventListener('click', function (ev) {
        var actionBtn = ev.target.closest('button[data-action]');
        if (actionBtn) {
          ev.stopPropagation();
          var act = actionBtn.getAttribute('data-action');
          var id = actionBtn.getAttribute('data-id');
          if (act === 'want') toggleListMembership('want', id);
          else if (act === 'compare') toggleCompare(id);
          else if (act === 'detail') openDetailModal(id);
          else if (act === 'pick') selectWindow(id);
          return;
        }
        openDetailModal(ev.currentTarget.getAttribute('data-id'));
      });
    }
  }

  function renderCards(response) {
    var displayList = sortEntries(response.topMatches);
    els.cardsGrid.classList.toggle('list-view', state.viewMode === 'list');

    if (response.hasActiveQuery) {
      if (response.fallbackUsed) {
        els.fallbackBox.classList.remove('hidden');
        els.fallbackText.textContent = '没有完全满足所有条件的窗口（均低于 58% 匹配线），以下是最接近的 3 个备选。';
        els.resultCountText.textContent = '最接近备选：3 个窗口';
      } else {
        els.fallbackBox.classList.add('hidden');
        els.resultCountText.textContent = '匹配到 ' + displayList.length + ' 个窗口';
      }
    } else {
      els.fallbackBox.classList.add('hidden');
      els.resultCountText.textContent = '全部窗口 ' + displayList.length + ' 个（短剧同款置顶）';
    }

    var pickedItem = state.pickedId ? WINDOWS.find(function (w) { return w.id === state.pickedId; }) : null;
    els.pickedSummaryText.textContent = pickedItem ? '✅ 已锁定：' + pickedItem.canteenShort + ' · ' + pickedItem.floor + ' ' + pickedItem.windowName : '';

    els.cardsGrid.innerHTML = displayList.map(buildCardHtml).join('');
    bindCardContainerEvents(els.cardsGrid);
  }

  function renderFavTab() {
    updateSavedCounts();
    var ids = [];
    if (state.favSubTab === 'want') ids = userState.want.slice();
    else if (state.favSubTab === 'tried') ids = userState.tried.slice();
    else ids = Object.keys(userState.notes).filter(function (k) { return String(userState.notes[k] || '').trim().length > 0; });

    var entries = ids.map(function (id) {
      var item = WINDOWS.find(function (w) { return w.id === id; });
      if (!item) return null;
      return { item: item, matchPercent: null, tier: item.dramaTag ? '短剧同款' : '口碑推荐', breakdown: [], reasons: [] };
    }).filter(Boolean);

    if (entries.length === 0) {
      els.favGrid.innerHTML = '';
      els.favEmpty.classList.remove('hidden');
      els.favEmptyText.textContent = state.favSubTab === 'want' ? '想吃清单还是空的，去「找窗口」点亮几个 ♡ 吧！' : (state.favSubTab === 'tried' ? '还没有标记吃过的窗口。' : '还没有写过干饭笔记，打开任意窗口详情即可记录。');
    } else {
      els.favEmpty.classList.add('hidden');
      els.favGrid.innerHTML = entries.map(buildCardHtml).join('');
      bindCardContainerEvents(els.favGrid);
    }
  }

  function renderMapStartFilters() {
    var items = NS.REAL_CAMPUS_LANDMARKS.map(function (lm) { return { value: lm.key, label: lm.short }; });
    renderFilterGroup(els.mapStartFilters, items, function (it) { return state.mapStartKey === it.value; }, function (it) {
      state.mapStartKey = it.value;
      els.gpsBtn.classList.remove('active');
      updateDeparturePill();
      renderMapStartFilters();
      renderCampusMap();
      if (state.lastResponse) renderCards(state.lastResponse);
    }, 'sage');
    els.gpsBtn.classList.toggle('active', state.mapStartKey === 'gps' && Boolean(state.gpsCoord));
    updateDeparturePill();
  }

  function renderMapSidebar() {
    var canteenChips = [{ value: null, label: '全部' }].concat(OPTIONS.canteens.map(function (c) { return { value: c, label: c }; }));
    renderFilterGroup(els.sidebarCanteens, canteenChips, function (it) { return state.sidebarCanteen === it.value; }, function (it) {
      state.sidebarCanteen = it.value;
      if (it.value) state.mapSelectedCanteen = it.value;
      renderMapSidebar();
      renderCampusMap(Boolean(it.value));
    });

    var list = state.sidebarCanteen ? WINDOWS.filter(function (w) { return w.canteenShort === state.sidebarCanteen; }) : WINDOWS;
    els.sidebarCount.textContent = list.length + ' 个窗口';
    var start = getActiveStartCoord();
    els.sidebarList.innerHTML = list.map(function (w) {
      var r = NS.estimateRealRoute(start, w.canteenShort);
      var active = state.pickedId === w.id;
      return (
        '<button type="button" class="sidebar-item' + (active ? ' active' : '') + '" data-id="' + escapeHtml(w.id) + '">' +
          '<div class="sidebar-item-top"><span>' + escapeHtml(w.windowName) + '</span><span style="color:var(--accent)">¥' + w.priceAvg + '</span></div>' +
          '<div class="sidebar-item-sub">' + escapeHtml(w.canteenShort + ' · ' + w.floor) + (r ? ' · 约 ' + r.meters + 'm' : '') + '</div>' +
        '</button>'
      );
    }).join('');
    var btns = els.sidebarList.querySelectorAll('.sidebar-item');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function (ev) {
        selectWindow(ev.currentTarget.getAttribute('data-id'), true);
      });
    }
  }

  function renderCampusMap(autoFocus) {
    els.mapBody.classList.toggle('hidden', state.mapCollapsed);
    els.mapToggleBtn.textContent = state.mapCollapsed ? '展开' : '收起';

    var pickedWindow = state.pickedId ? WINDOWS.find(function (w) { return w.id === state.pickedId; }) : null;
    var activeCanteen = state.mapSelectedCanteen || (pickedWindow ? pickedWindow.canteenShort : null);
    var highlighted = [];
    if (state.lastResponse && state.lastResponse.hasActiveQuery) {
      var seen = {};
      state.lastResponse.topMatches.slice(0, 5).forEach(function (e) {
        if (!seen[e.item.canteenShort]) {
          seen[e.item.canteenShort] = true;
          highlighted.push(e.item.canteenShort);
        }
      });
    }

    if (activeCanteen && NS.REAL_CAMPUS_LOCATIONS[activeCanteen]) {
      var loc = NS.REAL_CAMPUS_LOCATIONS[activeCanteen];
      els.mapStatusText.textContent = pickedWindow && pickedWindow.canteenShort === activeCanteen
        ? '已定位：' + activeCanteen + ' · ' + pickedWindow.floor + ' ' + pickedWindow.windowName
        : '正在查看：' + loc.name + '（' + loc.zone + '）';
    } else {
      els.mapStatusText.textContent = '拖动可旋转视角，点击任意 3D 食堂建筑或下方卡片「3D定位」直接显示路线。';
    }

    var startCoord = getActiveStartCoord();
    mapController.update({
      selectedCanteen: activeCanteen,
      selectedWindow: pickedWindow && pickedWindow.canteenShort === activeCanteen ? pickedWindow : null,
      startCoord: startCoord,
      highlightedCanteens: highlighted,
      autoFocus: Boolean(autoFocus)
    });
    updateModeTabs(mapController.getMode());

    if (activeCanteen && NS.REAL_CAMPUS_LOCATIONS[activeCanteen]) {
      var fallbackRoute = NS.estimateRealRoute(startCoord, activeCanteen);
      renderRouteCard(
        latestRouteInfo && latestRouteInfo.dest && latestRouteInfo.dest.short === activeCanteen
          ? latestRouteInfo
          : fallbackRoute
      );
    } else {
      latestRouteInfo = null;
      els.mapRouteInfo.classList.add('hidden');
    }
  }

  function renderRouteCard(route) {
    if (!route || !route.dest) {
      els.mapRouteInfo.classList.add('hidden');
      return;
    }
    var pickedWindow = state.pickedId ? WINDOWS.find(function (w) { return w.id === state.pickedId; }) : null;
    var dest = route.dest;
    var targetLabel = pickedWindow && pickedWindow.canteenShort === dest.short
      ? dest.name + ' · ' + pickedWindow.floor + ' ' + pickedWindow.windowName
      : dest.name + '（' + dest.zone + '）';
    var stepsText = route.roadSummary ? ('🧭 ' + route.roadSummary) : route.tip;
    var sourceTag = route.source === 'osrm' ? '真实校道步行路线' : '校内估算路线';

    els.mapRouteInfo.classList.remove('hidden');
    els.mapRouteInfo.innerHTML =
      '<div class="map-route-main">' +
        '<p class="map-route-title">📍 ' + escapeHtml(targetLabel) + '</p>' +
        '<p class="map-route-tip">' + escapeHtml(sourceTag + ' · ' + route.tip) + '</p>' +
        '<span class="route-steps-pill">' + escapeHtml(stepsText) + '</span>' +
      '</div>' +
      '<div class="map-route-metrics">' +
        '<span class="metric-pill">约 ' + route.meters + ' m</span>' +
        '<span class="metric-pill sage">步行约 ' + route.walkMins + ' 分钟</span>' +
        '<span class="metric-pill sage">骑车约 ' + route.bikeMins + ' 分钟</span>' +
      '</div>';
  }

  function requestGpsStart(forceFocus) {
    if (!navigator.geolocation) {
      showToast('当前浏览器不支持定位，已保持默认出发地');
      if (forceFocus) mapController.focusActive(true);
      return;
    }
    showToast('正在获取你在闵行校区的实时位置…');
    navigator.geolocation.getCurrentPosition(
      function (pos) {
        if (!NS.isInsideCampus(pos.coords.latitude, pos.coords.longitude)) {
          showToast('你当前不在交大闵行校区范围内，已保留「包图」出发');
          if (forceFocus) mapController.focusActive(true);
          return;
        }
        state.gpsCoord = { key: 'gps', name: '我的当前位置', short: '我在这里', lat: pos.coords.latitude, lon: pos.coords.longitude };
        state.mapStartKey = 'gps';
        renderMapStartFilters();
        renderCampusMap(true);
        if (state.lastResponse) renderCards(state.lastResponse);
        showToast('已切换为你的校内实时位置！');
      },
      function () {
        showToast('未获取到定位权限，已保持默认出发地');
        if (forceFocus) mapController.focusActive(true);
      },
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 60000 }
    );
  }

  function selectWindow(id, stayInCurrentTab) {
    state.pickedId = id;
    var item = WINDOWS.find(function (w) { return w.id === id; });
    if (item) {
      state.mapSelectedCanteen = item.canteenShort;
      state.sidebarCanteen = item.canteenShort;
      state.mapCollapsed = false;
      showToast('已在 3D 地图高亮：' + item.canteenShort + ' · ' + item.floor + ' ' + item.windowName);
    }
    if (state.lastResponse) renderCards(state.lastResponse);
    if (state.activeTab === 'map') renderMapSidebar();
    renderCampusMap(true);
    mapController.resize();
    if (!stayInCurrentTab && state.activeTab === 'find' && els.inlineMapSlot.scrollIntoView) {
      els.inlineMapSlot.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function showModal(html, isWide) {
    els.modalCard.classList.toggle('wide', Boolean(isWide));
    els.modalContent.innerHTML = html;
    els.modalBackdrop.classList.remove('hidden');
  }

  function closeModal() {
    els.modalBackdrop.classList.add('hidden');
  }

  function isMobileBrowser() {
    return /Android|iPhone|iPad|iPod|Mobile|MicroMessenger/i.test(navigator.userAgent || '');
  }

  function openMobileXhsModal(links, backToDetailId) {
    if (!links || !links.xhsQuery) return;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(links.xhsQuery).catch(function () {});
    }
    var html =
      '<div style="text-align:center;">' +
        '<h2 style="margin:4px 0 8px;">📕 手机端打开小红书</h2>' +
        '<p style="margin:0 0 10px;font-size:13px;color:var(--ink-muted);">小红书屏蔽了手机浏览器直接搜索，可一键唤起 App 或用网页版替代：</p>' +
        '<div style="background:var(--surface-soft);border:1px solid var(--border);border-radius:12px;padding:10px 12px;font-size:13.5px;font-weight:700;margin-bottom:14px;word-break:break-all;">' +
          escapeHtml(links.xhsQuery) +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:8px;">' +
          '<a class="btn btn-primary" style="justify-content:center;" href="' + links.xiaohongshuApp + '">📱 打开小红书 App 直搜</a>' +
          '<a class="btn btn-whale" style="justify-content:center;" href="' + links.xiaohongshuWebFallback + '" target="_blank" rel="noopener noreferrer">🌐 百度网页搜小红书帖 ↗</a>' +
          '<button id="xhsCopyBtn" class="btn btn-ghost" style="justify-content:center;" type="button">📋 复制关键词</button>' +
          (backToDetailId ? '<button id="xhsBackBtn" class="btn btn-ghost" style="justify-content:center;" type="button">← 返回窗口详情</button>' : '') +
        '</div>' +
      '</div>';
    showModal(html, false);

    document.getElementById('xhsCopyBtn').addEventListener('click', function () {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(links.xhsQuery).then(function () {
          showToast('已复制搜索词，打开小红书粘贴即可');
        }).catch(function () {
          window.prompt('复制以下搜索词：', links.xhsQuery);
        });
      } else {
        window.prompt('复制以下搜索词：', links.xhsQuery);
      }
    });
    if (backToDetailId) {
      document.getElementById('xhsBackBtn').addEventListener('click', function () {
        openDetailModal(backToDetailId);
      });
    }
  }

  function openDetailModal(id, extraBannerText) {
    var item = WINDOWS.find(function (w) { return w.id === id; });
    if (!item) return;
    var entry = (state.lastResponse && state.lastResponse.results.find(function (r) { return r.item.id === id; })) || { matchPercent: null, breakdown: [] };
    var route = NS.estimateRealRoute(getActiveStartCoord(), item.canteenShort);
    var links = NS.buildCommunityLinks(item);
    var isWant = userState.want.indexOf(id) !== -1;
    var isTried = userState.tried.indexOf(id) !== -1;
    var isCmp = state.compareIds.indexOf(id) !== -1;
    var currentNote = userState.notes[id] || '';

    var breakdownHtml = '';
    if (entry.breakdown && entry.breakdown.length > 0) {
      breakdownHtml =
        '<div class="breakdown-box">' +
          entry.breakdown.map(function (b) {
            return '<div class="breakdown-item"><span>' + escapeHtml(b.label) + ' (' + b.weightPct + '%)</span>' +
              '<div class="bar-track"><div class="bar-fill" style="width:' + b.score + '%"></div></div>' +
              '<span>' + b.score + '分</span></div>';
          }).join('') +
          '<div style="color:var(--whale);font-weight:700;margin-top:6px;">🐳 ' + escapeHtml(item.whaleTip) + '</div>' +
        '</div>';
    } else {
      breakdownHtml = '<div class="breakdown-box" style="color:var(--whale);font-weight:700;">🐳 ' + escapeHtml(item.whaleTip) + '</div>';
    }

    var html =
      (extraBannerText ? '<div class="drama-badge" style="margin-bottom:8px;display:inline-block;">' + escapeHtml(extraBannerText) + '</div>' : '') +
      '<div class="canteen-line"><span class="canteen-badge">' + escapeHtml(item.canteenShort) + '</span>' +
      '<span class="floor-badge">' + escapeHtml(item.floor) + '</span>' +
      (item.dramaTag ? '<span class="drama-badge">' + escapeHtml(item.dramaTag) + '</span>' : '') + '</div>' +
      '<h2 style="margin:6px 0 4px;font-size:22px;">' + escapeHtml(item.windowName) + '</h2>' +
      '<p style="margin:0;font-size:13px;color:var(--ink-muted);">' + escapeHtml(item.highlight) + '</p>' +
      '<div class="detail-kpi-grid">' +
        '<div class="detail-kpi"><div class="detail-kpi-label">人均参考</div><div class="detail-kpi-value" style="color:var(--accent)">¥' + item.priceMin + '–' + item.priceMax + '</div></div>' +
        '<div class="detail-kpi"><div class="detail-kpi-label">距' + escapeHtml(getActiveStartCoord().short) + '</div><div class="detail-kpi-value">' + (route ? route.meters + 'm · ' + route.walkMins + '分' : '-') + '</div></div>' +
        '<div class="detail-kpi"><div class="detail-kpi-label">当前匹配度</div><div class="detail-kpi-value">' + (entry.matchPercent !== null ? entry.matchPercent + '%' : '浏览模式') + '</div></div>' +
      '</div>' +
      '<div class="dishes-row" style="margin-bottom:8px;">' + item.signatureDishes.map(function (d) { return '<span class="dish-pill">' + escapeHtml(d) + '</span>'; }).join('') + '</div>' +
      breakdownHtml +
      '<div class="detail-section-title">社区口碑 & 直搜原帖</div>' +
      '<div class="review-box sy" style="margin-bottom:6px;"><span class="review-badge sy">水源</span><span>' + escapeHtml(item.shuiyuanTip) + '</span></div>' +
      '<div class="review-box xhs"><span class="review-badge xhs">小红书</span><span>' + escapeHtml(item.xhsTip) + '</span></div>' +
      '<div class="detail-comm-actions">' +
        '<a class="comm-chip shuiyuan" href="' + links.shuiyuan + '" target="_blank" rel="noopener noreferrer">🌊 水源社区搜原帖 ↗</a>' +
        '<a id="detailXhsLink" class="comm-chip xhs" href="' + links.xiaohongshu + '" target="_blank" rel="noopener noreferrer">📕 小红书搜实拍 ↗</a>' +
        '<a class="comm-chip dp" href="' + links.dianping + '" target="_blank" rel="noopener noreferrer">⭐ 查大众点评 ↗</a>' +
        '<a class="comm-chip shuiyuan" href="' + links.amapNav + '" target="_blank" rel="noopener noreferrer">🧭 高德找店 ↗</a>' +
      '</div>' +
      '<div class="detail-section-title">📝 我的干饭笔记（本地自动保存）</div>' +
      '<textarea id="detailNoteInput" class="note-textarea" placeholder="记录踩雷/必加配菜/避开排队时间…">' + escapeHtml(currentNote) + '</textarea>' +
      '<div class="detail-footer-actions">' +
        '<button id="dWantBtn" class="btn btn-ghost' + (isWant ? ' active' : '') + '" type="button">' + (isWant ? '♥ 已想吃' : '♡ 想吃') + '</button>' +
        '<button id="dTriedBtn" class="btn btn-ghost' + (isTried ? ' active' : '') + '" type="button">' + (isTried ? '✅ 已吃过' : '标记吃过') + '</button>' +
        '<button id="dCmpBtn" class="btn btn-ghost' + (isCmp ? ' active' : '') + '" type="button">' + (isCmp ? '✓ 已对比' : '+ 对比') + '</button>' +
        '<button id="dMapBtn" class="btn btn-primary" type="button">🏙️ 3D 地图定位</button>' +
      '</div>';

    showModal(html, false);

    document.getElementById('detailNoteInput').addEventListener('input', function (ev) {
      userState.notes[id] = ev.target.value;
      saveUserState();
      updateSavedCounts();
    });
    document.getElementById('dWantBtn').addEventListener('click', function () {
      toggleListMembership('want', id);
      openDetailModal(id, extraBannerText);
    });
    document.getElementById('dTriedBtn').addEventListener('click', function () {
      toggleListMembership('tried', id);
      openDetailModal(id, extraBannerText);
    });
    document.getElementById('dCmpBtn').addEventListener('click', function () {
      toggleCompare(id);
      openDetailModal(id, extraBannerText);
    });
    document.getElementById('detailXhsLink').addEventListener('click', function (ev) {
      if (isMobileBrowser()) {
        ev.preventDefault();
        openMobileXhsModal(links, id);
      }
    });
    document.getElementById('dMapBtn').addEventListener('click', function () {
      closeModal();
      switchTab('map');
      selectWindow(id, true);
    });
  }

  function openCompareModal() {
    var items = state.compareIds.map(function (id) { return WINDOWS.find(function (w) { return w.id === id; }); }).filter(Boolean);
    if (items.length === 0) return;
    var start = getActiveStartCoord();
    var headers = items.map(function (w) { return '<th>' + escapeHtml(w.canteenShort + ' · ' + w.windowName) + '</th>'; }).join('');
    var row = function (label, fn) {
      return '<tr><th>' + label + '</th>' + items.map(function (w) { return '<td>' + fn(w) + '</td>'; }).join('') + '</tr>';
    };
    var html =
      '<h2 style="margin:0 0 8px;">窗口并排对比</h2>' +
      '<div style="overflow-x:auto;"><table class="compare-table"><thead><tr><th>维度</th>' + headers + '</tr></thead><tbody>' +
      row('位置', function (w) { return escapeHtml(w.canteenShort + ' ' + w.floor); }) +
      row('参考价格', function (w) { return '¥' + w.priceMin + '–' + w.priceMax + '（均 ¥' + w.priceAvg + '）'; }) +
      row('辣度', function (w) { return escapeHtml(SPICY_LABELS[w.spicyLevel]); }) +
      row('距' + escapeHtml(start.short), function (w) { var r = NS.estimateRealRoute(start, w.canteenShort); return r ? '约 ' + r.meters + 'm（步行 ' + r.walkMins + ' 分）' : '-'; }) +
      row('招牌菜', function (w) { return escapeHtml(w.signatureDishes.join(' / ')); }) +
      row('水源评价', function (w) { return escapeHtml(w.shuiyuanTip); }) +
      row('小红书', function (w) { return escapeHtml(w.xhsTip); }) +
      row('操作', function (w) { return '<button class="btn btn-primary js-cmp-pick" data-id="' + escapeHtml(w.id) + '" type="button">选定这家</button>'; }) +
      '</tbody></table></div>';
    showModal(html, true);
    var pBtns = els.modalContent.querySelectorAll('.js-cmp-pick');
    for (var i = 0; i < pBtns.length; i++) {
      pBtns[i].addEventListener('click', function (ev) {
        var pid = ev.currentTarget.getAttribute('data-id');
        closeModal();
        selectWindow(pid);
      });
    }
  }

  function openBlindBoxModal(customPool) {
    var pool = customPool || (state.lastResponse ? state.lastResponse.topMatches : []);
    var picked = NS.pickBlindBox(pool);
    if (!picked) {
      showToast('暂无候选窗口，请先重置条件～');
      return;
    }
    var item = picked.item;
    var pct = picked.matchPercent !== null ? '匹配度 ' + picked.matchPercent + '%' : '人气推荐';
    showModal(
      '<div style="text-align:center;">' +
        '<img class="modal-dafeiyu" src="./assets/dafeiyu-full.png" alt="大肥鱼">' +
        '<h2 style="margin:6px 0;">大肥鱼帮你拍板！</h2>' +
        '<p style="margin:0 0 12px;color:var(--ink-muted);font-size:13px;">今天就去这家干饭吧（' + escapeHtml(pct) + '）：</p>' +
        '<div style="text-align:left;background:var(--surface-soft);padding:12px;border-radius:14px;border:1px solid var(--border);margin-bottom:14px;">' +
          '<div class="canteen-line"><span class="canteen-badge">' + escapeHtml(item.canteenShort) + '</span><span class="floor-badge">' + escapeHtml(item.floor) + '</span></div>' +
          '<h3 style="margin:6px 0 4px;">' + escapeHtml(item.windowName) + '</h3>' +
          '<p style="margin:0;font-size:12.5px;color:var(--ink-muted);">' + escapeHtml(item.signatureDishes.join(' / ')) + ' · ¥' + item.priceMin + '–' + item.priceMax + '</p>' +
        '</div>' +
        '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">' +
          '<button id="bbReroll" class="btn btn-ghost" type="button">换一家</button>' +
          '<button id="bbDetail" class="btn btn-whale" type="button">看详情&搜帖</button>' +
          '<button id="bbGo" class="btn btn-primary" type="button">就决定是它了！</button>' +
        '</div>' +
      '</div>', false
    );
    document.getElementById('bbReroll').addEventListener('click', function () { openBlindBoxModal(pool); });
    document.getElementById('bbDetail').addEventListener('click', function () { openDetailModal(item.id, '🐳 大肥鱼盲盒抽中'); });
    document.getElementById('bbGo').addEventListener('click', function () { closeModal(); selectWindow(item.id); });
  }

  function openFrogModal() {
    var top = (state.lastResponse && state.lastResponse.topMatches[0]) ? state.lastResponse.topMatches[0].item : WINDOWS[2];
    showModal(
      '<div style="text-align:center;">' +
        '<div class="standee-stage"><img class="standee-img" src="./assets/standee-frog.png" alt="流动立牌">' +
          '<div class="standee-note">前方干饭<br>速冲' + escapeHtml(top.canteenShort) + '！</div></div>' +
        '<h2 style="margin:6px 0;">发现校园神秘流动立牌！</h2>' +
        '<p style="font-size:13px;color:var(--ink-muted);margin:0 0 14px;">纸条情报：前方干饭，速冲 <strong>' + escapeHtml(top.canteenShort + ' · ' + top.floor + ' ' + top.windowName) + '</strong>！</p>' +
        '<div style="display:flex;gap:8px;justify-content:center;">' +
          '<button id="frogGo" class="btn btn-primary" type="button">听立牌的，3D 定位</button>' +
          '<button id="frogClose" class="btn btn-ghost" type="button">悄悄溜走</button>' +
        '</div>' +
      '</div>', false
    );
    document.getElementById('frogGo').addEventListener('click', function () { closeModal(); selectWindow(top.id); });
    document.getElementById('frogClose').addEventListener('click', closeModal);
  }

  function updateResults(allowAutoFrog) {
    updateGlobalCommunityLinks();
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
      openFrogModal();
    }
  }

  function resetAll() {
    state.text = '';
    state.mealPeriod = null;
    state.spicyPref = '';
    state.maxBudget = null;
    state.areaOrCanteen = null;
    state.flavors = [];
    state.pickedId = null;
    state.mapSelectedCanteen = null;
    autoFrogShownForQuery = '';
    els.queryInput.value = '';
    els.clearQueryBtn.classList.add('hidden');
    renderFilters();
    updateResults(false);
  }

  function bindEvents() {
    els.brandHomeBtn.addEventListener('click', function () { switchTab('find'); });

    var navTabs = document.querySelectorAll('.nav-tab');
    for (var t = 0; t < navTabs.length; t++) {
      navTabs[t].addEventListener('click', function (ev) {
        switchTab(ev.currentTarget.getAttribute('data-tab'));
      });
    }

    els.departurePill.addEventListener('click', function () {
      var list = NS.REAL_CAMPUS_LANDMARKS;
      var curIdx = list.findIndex(function (l) { return l.key === state.mapStartKey; });
      var next = list[(curIdx + 1) % list.length];
      state.mapStartKey = next.key;
      renderMapStartFilters();
      renderCampusMap();
      if (state.lastResponse) renderCards(state.lastResponse);
      showToast('已切换出发地：' + next.name);
    });

    els.themeToggleBtn.addEventListener('click', function () {
      applyTheme(userState.theme === 'dark' ? 'light' : 'dark');
    });

    if (els.phoneModeBtn) {
      els.phoneModeBtn.addEventListener('click', function () {
        var active = document.body.classList.toggle('phone-mode');
        els.phoneModeBtn.classList.toggle('active', active);
        els.phoneModeBtn.textContent = active ? '🖥 电脑视图' : '📱 手机视图';
        showToast(active ? '已切换为手机演示视图' : '已切换回电脑宽屏视图');
        mapController.resize();
        setTimeout(function () {
          if (state.mapSelectedCanteen) mapController.focusRoute(true);
          else mapController.fitCampus(true);
        }, 160);
      });
    }

    if (els.globalXhsLink) {
      els.globalXhsLink.addEventListener('click', function (ev) {
        if (isMobileBrowser()) {
          ev.preventDefault();
          openMobileXhsModal(NS.buildGlobalCommunityLinks(state.text));
        }
      });
    }

    els.shareBtn.addEventListener('click', copyShareLink);
    els.blindBoxBtn.addEventListener('click', function () { openBlindBoxModal(); });
    els.heroRandomBtn.addEventListener('click', function () { openBlindBoxModal(); });
    els.frogEggBtn.addEventListener('click', openFrogModal);
    els.goFindBtn.addEventListener('click', function () { switchTab('find'); });

    els.favRandomBtn.addEventListener('click', function () {
      var pool = userState.want.map(function (id) {
        var item = WINDOWS.find(function (w) { return w.id === id; });
        return item ? { item: item, matchPercent: 85 } : null;
      }).filter(Boolean);
      if (pool.length === 0) {
        showToast('想吃清单为空，先添加几个喜欢的窗口吧！');
        return;
      }
      openBlindBoxModal(pool);
    });

    var subtabs = document.querySelectorAll('.fav-subtab');
    for (var st = 0; st < subtabs.length; st++) {
      subtabs[st].addEventListener('click', function (ev) {
        state.favSubTab = ev.currentTarget.getAttribute('data-sub');
        for (var j = 0; j < subtabs.length; j++) subtabs[j].classList.toggle('active', subtabs[j] === ev.currentTarget);
        renderFavTab();
      });
    }

    els.queryInput.addEventListener('input', function () {
      state.text = els.queryInput.value;
      els.clearQueryBtn.classList.toggle('hidden', !state.text);
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(function () { updateResults(true); }, 120);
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

    els.sortSelect.addEventListener('change', function () {
      state.sortBy = els.sortSelect.value;
      if (state.lastResponse) renderCards(state.lastResponse);
    });

    els.viewGridBtn.addEventListener('click', function () {
      state.viewMode = 'grid';
      els.viewGridBtn.classList.add('active');
      els.viewListBtn.classList.remove('active');
      if (state.lastResponse) renderCards(state.lastResponse);
    });
    els.viewListBtn.addEventListener('click', function () {
      state.viewMode = 'list';
      els.viewListBtn.classList.add('active');
      els.viewGridBtn.classList.remove('active');
      if (state.lastResponse) renderCards(state.lastResponse);
    });

    // 3D 地图控制栏
    els.openFullMapBtn.addEventListener('click', function () { switchTab('map'); });
    els.mapToggleBtn.addEventListener('click', function () {
      state.mapCollapsed = !state.mapCollapsed;
      renderCampusMap();
      if (!state.mapCollapsed) mapController.resize();
    });
    els.gpsBtn.addEventListener('click', requestGpsStart);

    var modeBtns = document.querySelectorAll('.map-mode-btn');
    for (var m = 0; m < modeBtns.length; m++) {
      modeBtns[m].addEventListener('click', function (ev) {
        var next = ev.currentTarget.getAttribute('data-mode');
        updateModeTabs(next);
        mapController.setMode(next);
        mapController.resize();
      });
    }

    els.dock3DBtn.addEventListener('click', function () {
      var on = mapController.toggle3D();
      els.dock3DBtn.classList.toggle('active', on);
      els.dock3DBtn.textContent = on ? '3D 立体' : '2D 俯视';
    });
    els.dockRotLBtn.addEventListener('click', function () { mapController.rotateBy(-20); });
    els.dockRotRBtn.addEventListener('click', function () { mapController.rotateBy(20); });
    els.dockGpsBtn.addEventListener('click', function () {
      requestGpsStart(true);
    });
    els.dockFocusBtn.addEventListener('click', function () {
      if (!state.mapSelectedCanteen) {
        showToast('已聚焦当前位置，选中食堂后将自动框选完整路线');
      }
      mapController.focusActive(true);
    });
    els.dockResetBtn.addEventListener('click', function () { mapController.resetCamera(); });

    // 对比栏
    els.compareClearBtn.addEventListener('click', function () {
      state.compareIds = [];
      renderCompareBar();
      if (state.lastResponse) renderCards(state.lastResponse);
    });
    els.compareOpenBtn.addEventListener('click', openCompareModal);

    // 弹窗 & 快捷键
    els.modalCloseX.addEventListener('click', closeModal);
    els.modalBackdrop.addEventListener('click', function (ev) {
      if (ev.target === els.modalBackdrop) closeModal();
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !els.modalBackdrop.classList.contains('hidden')) {
        closeModal();
      } else if (ev.key === '/' && document.activeElement !== els.queryInput && document.activeElement.tagName !== 'TEXTAREA') {
        ev.preventDefault();
        switchTab('find');
        els.queryInput.focus();
      }
    });
  }

  applyTheme(userState.theme);
  readUrlState();
  renderPresets();
  renderFilters();
  renderMapStartFilters();
  updateSavedCounts();
  renderCompareBar();
  bindEvents();
  updateResults(false);
  if (window.location.hash === '#/map') switchTab('map');
  else if (window.location.hash === '#/fav') switchTab('fav');
})();
