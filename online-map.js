(function (root) {
  'use strict';

  var CAMPUS_BOUNDS_WGS84 = {
    south: 31.01895,
    west: 121.41843,
    north: 31.03588,
    east: 121.44598,
    centerLat: 31.02741,
    centerLon: 121.43220
  };

  // 由 OSM way 288249651 实测：东川路相对正东逆时针倾斜 19.516°
  var CAMPUS_ROTATION_DEG = 19.516;
  var CAMPUS_ROTATED_CENTER = { lat: 31.027603, lon: 121.432284 };
  var CAMPUS_ROTATED_SPAN = { lonDeg: 0.02495, latDeg: 0.01415 };

  function computeRotatedFitZoom(viewportW, viewportH) {
    var w = Math.max(100, Number(viewportW) || 800);
    var h = Math.max(60, Number(viewportH) || 454);
    var zW = Math.log((w * 360) / (256 * CAMPUS_ROTATED_SPAN.lonDeg)) / Math.LN2;
    var zH = Math.log((h * 360) / (256 * CAMPUS_ROTATED_SPAN.latDeg)) / Math.LN2;
    return Math.min(zW, zH);
  }

  // 上海交通大学（闵行校区）精确围墙轮廓（OSM way 288249651，44 点闭合多边形）
  var CAMPUS_POLYGON_WGS84 = [
    [31.02951, 121.41843], [31.02813, 121.41903], [31.02799, 121.41909],
    [31.02488, 121.42043], [31.02246, 121.42149], [31.01895, 121.42300],
    [31.01989, 121.42588], [31.02006, 121.42640], [31.02030, 121.42712],
    [31.01998, 121.42729], [31.01987, 121.42772], [31.02070, 121.43038],
    [31.02102, 121.43026], [31.02119, 121.43090], [31.02090, 121.43101],
    [31.02125, 121.43214], [31.02144, 121.43206], [31.02407, 121.44028],
    [31.02447, 121.44043], [31.02459, 121.44085], [31.02469, 121.44120],
    [31.02454, 121.44163], [31.02545, 121.44467], [31.02578, 121.44589],
    [31.02593, 121.44598], [31.02620, 121.44593], [31.02712, 121.44553],
    [31.02839, 121.44496], [31.03043, 121.44406], [31.03585, 121.44180],
    [31.03574, 121.44102], [31.03571, 121.44045], [31.03573, 121.43984],
    [31.03581, 121.43919], [31.03588, 121.43864], [31.03510, 121.43628],
    [31.03507, 121.43620], [31.03381, 121.43224], [31.03379, 121.43220],
    [31.03261, 121.42861], [31.03207, 121.42684], [31.03032, 121.42107],
    [31.03029, 121.42097], [31.02951, 121.41843]
  ];

  // 上海交通大学闵行校区真实 OSM WGS-84 坐标
  var REAL_CAMPUS_LOCATIONS = {
    '一餐': {
      name: '第一餐饮大楼（一餐）',
      short: '一餐',
      lat: 31.024126,
      lon: 121.427285,
      zone: '西区核心',
      desc: '紧邻包玉刚图书馆与上中下院，西区教学区 CBD'
    },
    '二餐': {
      name: '第二餐饮大楼（二餐）',
      short: '二餐',
      lat: 31.024876,
      lon: 121.431689,
      zone: '东区大转盘旁',
      desc: '东一/东二区之间，近东上中下院，交大顶流人气食堂'
    },
    '三餐': {
      name: '第三餐饮大楼（三餐）',
      short: '三餐',
      lat: 31.028649,
      lon: 121.428496,
      zone: '北中/捭阖塘',
      desc: '宿舍区旁，毗邻捭阖塘荷花池与瑞幸咖啡'
    },
    '四餐': {
      name: '第四餐饮大楼（四餐）',
      short: '四餐',
      lat: 31.027120,
      lon: 121.422253,
      zone: '西区/理科区',
      desc: '正对李政道图书馆，近理科群楼与霍英东体育馆'
    },
    '五餐': {
      name: '第五餐饮大楼（五餐）',
      short: '五餐',
      lat: 31.025608,
      lon: 121.436700,
      zone: '电院/软件区',
      desc: '电院群楼西侧、软件大楼北侧，工科师生根据地'
    },
    '六餐': {
      name: '第六餐饮大楼（六餐）',
      short: '六餐',
      lat: 31.031206,
      lon: 121.440044,
      zone: '东北部科研区',
      desc: '临近生药与船建学院，环境清幽'
    },
    '七餐': {
      name: '第七餐饮大楼（七餐）',
      short: '七餐',
      lat: 31.031599,
      lon: 121.436484,
      zone: '医学大楼广场',
      desc: '文选医学大楼与转化医学大楼之间，冬日寿喜锅圣地'
    },
    '玉兰苑': {
      name: '玉兰苑',
      short: '玉兰苑',
      lat: 31.025439,
      lon: 121.426717,
      zone: '西区生活带',
      desc: '紧邻一餐，支持微信/支付宝校外支付'
    },
    '哈乐': {
      name: '哈乐餐厅',
      short: '哈乐',
      lat: 31.022740,
      lon: 121.427819,
      zone: '西一区周边',
      desc: '西区公寓附近，早点与快手简餐便利点'
    }
  };

  var REAL_CAMPUS_LANDMARKS = [
    { key: 'baotu', name: '包玉刚图书馆', short: '包图', lat: 31.024741, lon: 121.426338 },
    { key: 'dongshang', name: '东上院', short: '东上院', lat: 31.023549, lon: 121.434338 },
    { key: 'seiee', name: '电院群楼', short: '电院', lat: 31.027205, lon: 121.437708 },
    { key: 'tdli', name: '李政道图书馆', short: '李图', lat: 31.027297, lon: 121.421719 },
    { key: 'kaixuan', name: '凯旋门（东川路）', short: '凯旋门', lat: 31.024591, lon: 121.440846 },
    { key: 'siyuanmen', name: '东川路南门（思源门）', short: '思源门', lat: 31.02095, lon: 121.42952 }
  ];

  var LANDMARK_BY_KEY = {};
  for (var i = 0; i < REAL_CAMPUS_LANDMARKS.length; i++) {
    LANDMARK_BY_KEY[REAL_CAMPUS_LANDMARKS[i].key] = REAL_CAMPUS_LANDMARKS[i];
  }

  // WGS-84 -> GCJ-02（高德火星坐标纠偏，避免 ~500m 偏移）
  var PI = Math.PI;
  var AXIS = 6378245.0;
  var EE = 0.00669342162296594323;

  function transformLat(x, y) {
    var ret = -100.0 + 2.0 * x + 3.0 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x));
    ret += (20.0 * Math.sin(6.0 * x * PI) + 20.0 * Math.sin(2.0 * x * PI)) * 2.0 / 3.0;
    ret += (20.0 * Math.sin(y * PI) + 40.0 * Math.sin(y / 3.0 * PI)) * 2.0 / 3.0;
    ret += (160.0 * Math.sin(y / 12.0 * PI) + 320 * Math.sin(y * PI / 30.0)) * 2.0 / 3.0;
    return ret;
  }

  function transformLon(x, y) {
    var ret = 300.0 + x + 2.0 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x));
    ret += (20.0 * Math.sin(6.0 * x * PI) + 20.0 * Math.sin(2.0 * x * PI)) * 2.0 / 3.0;
    ret += (20.0 * Math.sin(x * PI) + 40.0 * Math.sin(x / 3.0 * PI)) * 2.0 / 3.0;
    ret += (150.0 * Math.sin(x / 12.0 * PI) + 300.0 * Math.sin(x / 30.0 * PI)) * 2.0 / 3.0;
    return ret;
  }

  function wgs84ToGcj02(lat, lon) {
    if (lon < 72.004 || lon > 137.8347 || lat < 0.8293 || lat > 55.8271) {
      return { lat: lat, lon: lon };
    }
    var dLat = transformLat(lon - 105.0, lat - 35.0);
    var dLon = transformLon(lon - 105.0, lat - 35.0);
    var radLat = lat / 180.0 * PI;
    var magic = Math.sin(radLat);
    magic = 1 - EE * magic * magic;
    var sqrtMagic = Math.sqrt(magic);
    dLat = (dLat * 180.0) / ((AXIS * (1 - EE)) / (magic * sqrtMagic) * PI);
    dLon = (dLon * 180.0) / (AXIS / sqrtMagic * Math.cos(radLat) * PI);
    return { lat: lat + dLat, lon: lon + dLon };
  }

  function isInsideCampus(lat, lon) {
    var pad = 0.002;
    return (
      lat >= CAMPUS_BOUNDS_WGS84.south - pad &&
      lat <= CAMPUS_BOUNDS_WGS84.north + pad &&
      lon >= CAMPUS_BOUNDS_WGS84.west - pad &&
      lon <= CAMPUS_BOUNDS_WGS84.east + pad
    );
  }

  function haversineMeters(lat1, lon1, lat2, lon2) {
    var R = 6371000;
    var dLat = (lat2 - lat1) * PI / 180;
    var dLon = (lon2 - lon1) * PI / 180;
    var a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * PI / 180) * Math.cos(lat2 * PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function estimateRealRoute(startCoord, canteenShort) {
    var start = startCoord || LANDMARK_BY_KEY.baotu;
    var dest = REAL_CAMPUS_LOCATIONS[canteenShort];
    if (!dest) return null;

    var straight = haversineMeters(start.lat, start.lon, dest.lat, dest.lon);
    var meters = Math.max(30, Math.round((straight * 1.22) / 10) * 10);
    var walkMins = Math.max(1, Math.round(meters / 75));
    var bikeMins = Math.max(1, Math.round(meters / 230));

    var tip;
    if (meters <= 250) {
      tip = '就在附近！步行约 ' + walkMins + ' 分钟直达，趁热冲～';
    } else if (walkMins <= 8) {
      tip = '沿着校内林荫道走约 ' + walkMins + ' 分钟，顺便吹吹风消消食。';
    } else {
      tip = '横跨校园距离稍远，建议扫辆小蓝车约 ' + bikeMins + ' 分钟更省脚力！';
    }

    return {
      start: start,
      dest: dest,
      meters: meters,
      walkMins: walkMins,
      bikeMins: bikeMins,
      tip: tip
    };
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function createOnlineMapController(opts) {
    var viewportEl = opts.viewportEl || opts.leafletEl;
    var leafletEl = opts.leafletEl;
    var svgEl = opts.svgEl;
    var attribEl = opts.attribEl || null;
    var onSelectCanteen = opts.onSelectCanteen || function () {};
    var onModeChange = opts.onModeChange || function () {};

    var hasLeaflet = typeof root.L !== 'undefined' && Boolean(leafletEl);
    var mode = hasLeaflet ? 'amap' : 'svg';
    var map = null;
    var tileLayer = null;
    var maskLayer = null;
    var markersLayer = null;
    var lastState = null;
    var resizeTimer = null;

    function projectCoord(lat, lon) {
      if (mode === 'amap') {
        var g = wgs84ToGcj02(lat, lon);
        return [g.lat, g.lon];
      }
      return [lat, lon];
    }

    function getCampusLatLngBounds() {
      var sw = projectCoord(CAMPUS_BOUNDS_WGS84.south, CAMPUS_BOUNDS_WGS84.west);
      var ne = projectCoord(CAMPUS_BOUNDS_WGS84.north, CAMPUS_BOUNDS_WGS84.east);
      return root.L.latLngBounds(sw, ne);
    }

    function renderCampusMask() {
      if (!map || !maskLayer) return;
      maskLayer.clearLayers();
      var worldRing = [
        [30.5, 120.5],
        [30.5, 122.5],
        [31.6, 122.5],
        [31.6, 120.5]
      ];
      var campusHole = CAMPUS_POLYGON_WGS84.map(function (pt) {
        return projectCoord(pt[0], pt[1]);
      });
      // 仅保留交大闵行校区区域，校外以暖米色纸纹遮罩柔和隐去
      root.L.polygon([worldRing, campusHole], {
        stroke: false,
        fillColor: '#F5EFE2',
        fillOpacity: 0.96,
        interactive: false
      }).addTo(maskLayer);
      root.L.polygon(campusHole, {
        color: '#CBB9A0',
        weight: 2.5,
        fill: false,
        interactive: false
      }).addTo(maskLayer);
    }

    function ensureLeafletMap() {
      if (!hasLeaflet || map) return;
      map = root.L.map(leafletEl, {
        center: projectCoord(CAMPUS_ROTATED_CENTER.lat, CAMPUS_ROTATED_CENTER.lon),
        zoom: 15.5,
        zoomSnap: 0,
        dragging: false,
        scrollWheelZoom: false,
        doubleClickZoom: false,
        touchZoom: false,
        boxZoom: false,
        keyboard: false,
        zoomControl: false,
        attributionControl: false
      });
      maskLayer = root.L.layerGroup().addTo(map);
      markersLayer = root.L.layerGroup().addTo(map);
      applyTileLayer();
      renderCampusMask();
      fitCampus();
      setTimeout(fitCampus, 150);

      if (typeof root.addEventListener === 'function') {
        root.addEventListener('resize', function () {
          if (resizeTimer) clearTimeout(resizeTimer);
          resizeTimer = setTimeout(function () {
            invalidateSize();
          }, 150);
        });
      }
    }

    function applyTileLayer() {
      if (!map) return;
      if (tileLayer) {
        map.removeLayer(tileLayer);
        tileLayer = null;
      }
      if (mode === 'amap') {
        tileLayer = root.L.tileLayer(
          'https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',
          {
            subdomains: ['1', '2', '3', '4'],
            maxZoom: 18
          }
        ).addTo(map);
        if (attribEl) attribEl.textContent = '高德地图 · 交大闵行校区';
      } else if (mode === 'osm') {
        tileLayer = root.L.tileLayer(
          'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
          {
            maxZoom: 19
          }
        ).addTo(map);
        if (attribEl) attribEl.textContent = '© OpenStreetMap · 交大闵行校区';
      }
    }

    function fitCampus() {
      if (mode !== 'svg' && map && viewportEl) {
        var vw = viewportEl.clientWidth;
        if (!vw || vw < 50) return;
        var vh = viewportEl.clientHeight || Math.round(vw / 1.764);
        leafletEl.style.width = Math.ceil(vw * 1.26) + 'px';
        leafletEl.style.height = Math.ceil(vh * 1.68) + 'px';
        var fitZoom = computeRotatedFitZoom(vw, vh);
        map.invalidateSize({ animate: false });
        map.setView(projectCoord(CAMPUS_ROTATED_CENTER.lat, CAMPUS_ROTATED_CENTER.lon), fitZoom, { animate: false });
      }
    }

    function renderSvgFallback(state) {
      if (!svgEl || !root.SJTUFood || !root.SJTUFood.renderCampusMapSvg) return;
      var startKey = (state.startCoord && state.startCoord.key) ? state.startCoord.key : 'baotu';
      // svg fallback uses old keys where kaixuan maps to dongshang
      if (startKey === 'kaixuan' || startKey === 'gps') startKey = 'baotu';
      svgEl.innerHTML = root.SJTUFood.renderCampusMapSvg({
        selectedCanteen: state.selectedCanteen,
        selectedWindow: state.selectedWindow,
        startKey: startKey,
        highlightedCanteens: state.highlightedCanteens || [],
        zoomed: false
      });

      var pins = svgEl.querySelectorAll('.map-pin');
      for (var p = 0; p < pins.length; p++) {
        (function (pin) {
          var handler = function () {
            onSelectCanteen(pin.getAttribute('data-canteen'));
          };
          pin.addEventListener('click', handler);
          pin.addEventListener('keydown', function (ev) {
            if (ev.key === 'Enter' || ev.key === ' ') {
              ev.preventDefault();
              handler();
            }
          });
        })(pins[p]);
      }
    }

    function renderLeafletMarkers(state) {
      ensureLeafletMap();
      if (!map || !markersLayer) return;
      markersLayer.clearLayers();

      var selectedCanteen = state.selectedCanteen || null;
      var selectedWindow = state.selectedWindow || null;
      var startCoord = state.startCoord || LANDMARK_BY_KEY.baotu;
      var highlighted = {};
      var list = state.highlightedCanteens || [];
      for (var i = 0; i < list.length; i++) highlighted[list[i]] = true;

      // 路线虚线（保持全地图视角，不放大！）
      if (selectedCanteen && REAL_CAMPUS_LOCATIONS[selectedCanteen]) {
        var destLoc = REAL_CAMPUS_LOCATIONS[selectedCanteen];
        var pStart = projectCoord(startCoord.lat, startCoord.lon);
        var pDest = projectCoord(destLoc.lat, destLoc.lon);

        root.L.polyline([pStart, pDest], {
          color: '#D9683F',
          weight: 4,
          opacity: 0.92,
          dashArray: '8 8',
          className: 'sjtu-route-polyline'
        }).addTo(markersLayer);
      }

      // 起点标记
      var startLatLng = projectCoord(startCoord.lat, startCoord.lon);
      var startIcon = root.L.divIcon({
        className: 'sjtu-div-icon',
        html: '<div class="sjtu-start-pin"><span>起点 · ' + escapeHtml(startCoord.short || '当前') + '</span></div>',
        iconSize: [0, 0],
        iconAnchor: [0, 0]
      });
      root.L.marker(startLatLng, { icon: startIcon, interactive: false, zIndexOffset: 200 }).addTo(markersLayer);

      // 9 个食堂标记
      var keys = Object.keys(REAL_CAMPUS_LOCATIONS);
      for (var k = 0; k < keys.length; k++) {
        (function (key) {
          var loc = REAL_CAMPUS_LOCATIONS[key];
          var isSelected = selectedCanteen === key;
          var isHighlighted = Boolean(highlighted[key]);
          var latLng = projectCoord(loc.lat, loc.lon);

          var cls = 'sjtu-pin' + (isSelected ? ' is-selected' : '') + (isHighlighted ? ' is-highlighted' : '');
          var callout = '';
          if (isSelected) {
            var route = estimateRealRoute(startCoord, key);
            var title = selectedWindow
              ? selectedWindow.canteenShort + ' · ' + selectedWindow.floor + ' ' + selectedWindow.windowName
              : loc.name;
            var sub = route ? ('约 ' + route.meters + 'm · 步行 ' + route.walkMins + ' 分钟') : loc.zone;
            var calloutCls = 'sjtu-callout';
            if (loc.lat >= 31.0282) calloutCls += ' callout-below';
            if (loc.lon <= 121.424) calloutCls += ' callout-align-left';
            else if (loc.lon >= 121.438) calloutCls += ' callout-align-right';
            callout =
              '<div class="' + calloutCls + '">' +
                '<div class="sjtu-callout-title">' + escapeHtml(title) + '</div>' +
                '<div class="sjtu-callout-sub">' + escapeHtml(sub) + ' 🐸</div>' +
              '</div>';
          }

          var html =
            '<div class="' + cls + '">' +
              (isSelected ? '<span class="sjtu-pin-pulse"></span>' : '') +
              '<span class="sjtu-pin-dot"></span>' +
              '<span class="sjtu-pin-label">' + escapeHtml(loc.short) + '</span>' +
              callout +
            '</div>';

          var icon = root.L.divIcon({
            className: 'sjtu-div-icon',
            html: html,
            iconSize: [0, 0],
            iconAnchor: [0, 0]
          });

          var marker = root.L.marker(latLng, {
            icon: icon,
            zIndexOffset: isSelected ? 600 : (isHighlighted ? 300 : 100),
            title: loc.name
          }).addTo(markersLayer);

          marker.on('click', function () {
            onSelectCanteen(key);
          });
        })(keys[k]);
      }
    }

    function update(state) {
      lastState = state;
      if (mode === 'svg') {
        viewportEl.classList.add('hidden');
        svgEl.classList.remove('hidden');
        renderSvgFallback(state);
      } else {
        svgEl.classList.add('hidden');
        viewportEl.classList.remove('hidden');
        renderLeafletMarkers(state);
      }
    }

    function setMode(nextMode) {
      if ((nextMode === 'amap' || nextMode === 'osm') && !hasLeaflet) {
        mode = 'svg';
      } else {
        mode = nextMode;
      }
      if (mode !== 'svg' && map) {
        applyTileLayer();
        renderCampusMask();
        fitCampus();
      }
      if (lastState) update(lastState);
      if (mode !== 'svg') invalidateSize();
      onModeChange(mode);
    }

    function invalidateSize() {
      if (map && mode !== 'svg') {
        setTimeout(function () {
          map.invalidateSize();
          fitCampus();
        }, 120);
      }
    }

    return {
      update: update,
      setMode: setMode,
      fitCampus: fitCampus,
      invalidateSize: invalidateSize,
      getMode: function () { return mode; },
      hasLeaflet: function () { return hasLeaflet; }
    };
  }

  var api = {
    CAMPUS_BOUNDS_WGS84: CAMPUS_BOUNDS_WGS84,
    CAMPUS_POLYGON_WGS84: CAMPUS_POLYGON_WGS84,
    CAMPUS_ROTATION_DEG: CAMPUS_ROTATION_DEG,
    CAMPUS_ROTATED_CENTER: CAMPUS_ROTATED_CENTER,
    CAMPUS_ROTATED_SPAN: CAMPUS_ROTATED_SPAN,
    REAL_CAMPUS_LOCATIONS: REAL_CAMPUS_LOCATIONS,
    REAL_CAMPUS_LANDMARKS: REAL_CAMPUS_LANDMARKS,
    wgs84ToGcj02: wgs84ToGcj02,
    isInsideCampus: isInsideCampus,
    haversineMeters: haversineMeters,
    estimateRealRoute: estimateRealRoute,
    computeRotatedFitZoom: computeRotatedFitZoom,
    createOnlineMapController: createOnlineMapController
  };

  root.SJTUFood = Object.assign(root.SJTUFood || {}, api);

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
