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
    '一餐': { name: '第一餐饮大楼（一餐）', short: '一餐', lat: 31.024126, lon: 121.427285, zone: '西区核心', desc: '紧邻包玉刚图书馆与上中下院，西区教学区 CBD' },
    '二餐': { name: '第二餐饮大楼（二餐）', short: '二餐', lat: 31.024876, lon: 121.431689, zone: '东区大转盘旁', desc: '东一/东二区之间，近东上中下院，交大顶流人气食堂' },
    '三餐': { name: '第三餐饮大楼（三餐）', short: '三餐', lat: 31.028649, lon: 121.428496, zone: '北中/捭阖塘', desc: '宿舍区旁，毗邻捭阖塘荷花池与瑞幸咖啡' },
    '四餐': { name: '第四餐饮大楼（四餐）', short: '四餐', lat: 31.027120, lon: 121.422253, zone: '西区/理科区', desc: '正对李政道图书馆，近理科群楼与霍英东体育馆' },
    '五餐': { name: '第五餐饮大楼（五餐）', short: '五餐', lat: 31.025608, lon: 121.436700, zone: '电院/软件区', desc: '电院群楼西侧、软件大楼北侧，工科师生根据地' },
    '六餐': { name: '第六餐饮大楼（六餐）', short: '六餐', lat: 31.031206, lon: 121.440044, zone: '东北部科研区', desc: '临近生药与船建学院，环境清幽' },
    '七餐': { name: '第七餐饮大楼（七餐）', short: '七餐', lat: 31.031599, lon: 121.436484, zone: '医学大楼广场', desc: '文选医学大楼与转化医学大楼之间，冬日寿喜锅圣地' },
    '玉兰苑': { name: '玉兰苑', short: '玉兰苑', lat: 31.025439, lon: 121.426717, zone: '西区生活带', desc: '紧邻一餐，支持微信/支付宝校外支付' },
    '哈乐': { name: '哈乐餐厅', short: '哈乐', lat: 31.022740, lon: 121.427819, zone: '西一区周边', desc: '西区公寓附近，早点与快手简餐便利点' }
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

  // WGS-84 -> GCJ-02（高德火星坐标纠偏）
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

  function computeRotatedFitZoom(viewportW, viewportH) {
    var w = Math.max(100, Number(viewportW) || 800);
    var h = Math.max(60, Number(viewportH) || 454);
    var zW = Math.log((w * 360) / (256 * CAMPUS_ROTATED_SPAN.lonDeg)) / Math.LN2;
    var zH = Math.log((h * 360) / (256 * CAMPUS_ROTATED_SPAN.latDeg)) / Math.LN2;
    return Math.min(zW, zH);
  }

  function computeRouteBounds(startCoord, destCoord, routeCoords) {
    var minLon = Infinity;
    var maxLon = -Infinity;
    var minLat = Infinity;
    var maxLat = -Infinity;
    var count = 0;

    function addPoint(lon, lat) {
      if (!Number.isFinite(lon) || !Number.isFinite(lat)) return;
      if (lon < minLon) minLon = lon;
      if (lon > maxLon) maxLon = lon;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      count += 1;
    }

    if (startCoord) addPoint(Number(startCoord.lon), Number(startCoord.lat));
    if (destCoord) addPoint(Number(destCoord.lon), Number(destCoord.lat));
    if (Array.isArray(routeCoords)) {
      for (var i = 0; i < routeCoords.length; i++) {
        var pt = routeCoords[i];
        if (Array.isArray(pt) && pt.length >= 2) {
          addPoint(Number(pt[0]), Number(pt[1]));
        }
      }
    }

    if (count === 0) return null;
    if (maxLon - minLon < 0.0005) {
      minLon -= 0.00025;
      maxLon += 0.00025;
    }
    if (maxLat - minLat < 0.0005) {
      minLat -= 0.00025;
      maxLat += 0.00025;
    }
    return [[minLon, minLat], [maxLon, maxLat]];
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

  function detectWebGL() {
    if (typeof root.document === 'undefined') return false;
    try {
      var c = root.document.createElement('canvas');
      return Boolean(c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl'));
    } catch (e) {
      return false;
    }
  }

  var routeCache = {};

  function formatRouteSteps(steps) {
    if (!Array.isArray(steps) || steps.length === 0) return '沿校内步行道直达';
    var names = [];
    for (var i = 0; i < steps.length; i++) {
      var st = steps[i];
      if (!st) continue;
      var label = '';
      if (st.name && String(st.name).trim()) {
        label = String(st.name).trim();
      } else if (st.maneuver && st.maneuver.type === 'roundabout') {
        label = '大转盘';
      }
      if (label && names[names.length - 1] !== label) {
        names.push(label);
      }
    }
    if (names.length === 0) return '沿校内步行道直达';
    return '沿 ' + names.slice(0, 5).join(' → ') + ' 抵达';
  }

  function fetchRealWalkingRoute(startCoord, canteenShort) {
    var start = startCoord || LANDMARK_BY_KEY.baotu;
    var dest = REAL_CAMPUS_LOCATIONS[canteenShort];
    if (!dest) return Promise.resolve(null);

    var key = start.lat.toFixed(4) + ',' + start.lon.toFixed(4) + '->' + canteenShort;
    if (routeCache[key]) return Promise.resolve(routeCache[key]);

    var fallback = estimateRealRoute(start, canteenShort);
    fallback.coordinates = [[start.lon, start.lat], [dest.lon, dest.lat]];
    fallback.roadSummary = fallback.tip;
    fallback.source = 'fallback';

    if (typeof root.fetch !== 'function') return Promise.resolve(fallback);

    var url =
      'https://router.project-osrm.org/route/v1/foot/' +
      start.lon.toFixed(6) + ',' + start.lat.toFixed(6) + ';' +
      dest.lon.toFixed(6) + ',' + dest.lat.toFixed(6) +
      '?overview=full&geometries=geojson&steps=true';

    var controller = typeof root.AbortController === 'function' ? new root.AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, 4500) : null;

    return root.fetch(url, controller ? { signal: controller.signal } : undefined)
      .then(function (res) {
        if (timer) clearTimeout(timer);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        var rt = data && data.routes && data.routes[0];
        if (!rt || !rt.geometry || !Array.isArray(rt.geometry.coordinates) || rt.geometry.coordinates.length < 2) {
          throw new Error('Empty route');
        }
        var meters = Math.max(30, Math.round(rt.distance / 10) * 10);
        var walkMins = Math.max(1, Math.round(meters / 75));
        var bikeMins = Math.max(1, Math.round(meters / 230));
        var steps = rt.legs && rt.legs[0] && rt.legs[0].steps ? rt.legs[0].steps : [];
        var result = {
          start: start,
          dest: dest,
          meters: meters,
          walkMins: walkMins,
          bikeMins: bikeMins,
          coordinates: rt.geometry.coordinates,
          roadSummary: formatRouteSteps(steps),
          tip: walkMins <= 6 ? ('步行约 ' + walkMins + ' 分钟直达') : ('步行约 ' + walkMins + ' 分钟 / 骑车约 ' + bikeMins + ' 分钟'),
          source: 'osrm'
        };
        routeCache[key] = result;
        return result;
      })
      .catch(function () {
        if (timer) clearTimeout(timer);
        return fallback;
      });
  }

  function createOnlineMapController(opts) {
    var viewportEl = opts.viewportEl;
    var glEl = opts.glEl;
    var svgEl = opts.svgEl;
    var attribEl = opts.attribEl || null;
    var onSelectCanteen = opts.onSelectCanteen || function () {};
    var onModeChange = opts.onModeChange || function () {};
    var onRouteResolved = opts.onRouteResolved || function () {};

    var canUseGL = typeof root.maplibregl !== 'undefined' && Boolean(glEl) && detectWebGL();
    // 默认使用建模更干净的 OpenFreeMap 原生 3D 矢量校园地图
    var mode = canUseGL ? 'openfreemap' : 'svg';
    var theme = opts.theme === 'dark' ? 'dark' : 'light';
    var is3D = true;
    var map = null;
    var styleReady = false;
    var markers = [];
    var lastState = null;
    var activeRouteKey = '';
    var activeRouteCoords = null;
    var lastFocusSig = '';
    var lastStartSig = '';
    var focusInitialized = false;

    function projectLonLat(lat, lon) {
      if (mode === 'amap3d') {
        var g = wgs84ToGcj02(lat, lon);
        return [g.lon, g.lat];
      }
      return [lon, lat];
    }

    function buildMaskGeoJSON() {
      var worldRing = [
        [120.5, 30.5],
        [122.5, 30.5],
        [122.5, 31.6],
        [120.5, 31.6],
        [120.5, 30.5]
      ];
      var hole = CAMPUS_POLYGON_WGS84.map(function (pt) {
        return projectLonLat(pt[0], pt[1]);
      });
      return {
        mask: {
          type: 'Feature',
          geometry: { type: 'Polygon', coordinates: [worldRing, hole] }
        },
        outline: {
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: hole }
        }
      };
    }

    function buildBuildingsGeoJSON(selectedCanteen, highlightedList) {
      var raw = (root.SJTUFood && root.SJTUFood.SJTU_3D_BUILDINGS) || { type: 'FeatureCollection', features: [] };
      var hlMap = {};
      for (var h = 0; h < (highlightedList || []).length; h++) {
        hlMap[highlightedList[h]] = true;
      }

      var features = raw.features
        // OpenFreeMap 模式保留原生精致 3D 建筑，仅叠加 9 大食堂高亮模型避免重影
        .filter(function (f) {
          return mode === 'openfreemap' ? f.properties.kind === 'canteen' : true;
        })
        .map(function (f) {
        var cs = f.properties.canteenShort || '';
        var isSel = Boolean(cs && selectedCanteen === cs);
        var isHl = Boolean(cs && hlMap[cs]);
        var status = isSel ? 'selected' : (isHl ? 'highlighted' : (f.properties.kind === 'canteen' ? 'canteen' : (f.properties.kind === 'landmark' ? 'landmark' : 'campus')));
        var height = f.properties.height || 14;
        if (isSel) height = 44;
        else if (isHl) height = 32;
        else if (f.properties.kind === 'canteen') height = 25;

        var coords = f.geometry.coordinates.map(function (ring) {
          return ring.map(function (lonLat) {
            return projectLonLat(lonLat[1], lonLat[0]);
          });
        });

        return {
          type: 'Feature',
          properties: {
            name: f.properties.name || '',
            canteenShort: cs,
            kind: f.properties.kind || 'campus',
            status: status,
            height: height
          },
          geometry: { type: 'Polygon', coordinates: coords }
        };
      });

      return { type: 'FeatureCollection', features: features };
    }

    function buildRouteGeoJSON(startCoord, selectedCanteen, customCoords) {
      if (!selectedCanteen || !REAL_CAMPUS_LOCATIONS[selectedCanteen] || !startCoord) {
        return { type: 'FeatureCollection', features: [] };
      }
      var dest = REAL_CAMPUS_LOCATIONS[selectedCanteen];
      var coords;
      if (Array.isArray(customCoords) && customCoords.length >= 2) {
        coords = customCoords.map(function (lonLat) {
          return projectLonLat(lonLat[1], lonLat[0]);
        });
      } else {
        coords = [
          projectLonLat(startCoord.lat, startCoord.lon),
          projectLonLat(dest.lat, dest.lon)
        ];
      }
      return {
        type: 'FeatureCollection',
        features: [{
          type: 'Feature',
          geometry: {
            type: 'LineString',
            coordinates: coords
          }
        }]
      };
    }

    function requestRouteUpdate(state) {
      var selectedCanteen = state && state.selectedCanteen;
      var startCoord = state && state.startCoord;
      if (!selectedCanteen || !startCoord || !REAL_CAMPUS_LOCATIONS[selectedCanteen]) {
        activeRouteKey = '';
        activeRouteCoords = null;
        return;
      }
      var key = startCoord.lat.toFixed(4) + ',' + startCoord.lon.toFixed(4) + '->' + selectedCanteen;
      if (key === activeRouteKey && activeRouteCoords) return;
      activeRouteKey = key;
      activeRouteCoords = null;

      fetchRealWalkingRoute(startCoord, selectedCanteen).then(function (info) {
        if (!info || activeRouteKey !== key) return;
        activeRouteCoords = info.coordinates;
        if (map && styleReady && map.getSource('sjtu-route')) {
          map.getSource('sjtu-route').setData(buildRouteGeoJSON(startCoord, selectedCanteen, info.coordinates));
        }
        onRouteResolved(info);
        if (info.source === 'osrm' && map && styleReady) {
          focusRoute(true);
        }
      });
    }

    function getMaxBounds() {
      var sw = projectLonLat(CAMPUS_BOUNDS_WGS84.south - 0.004, CAMPUS_BOUNDS_WGS84.west - 0.005);
      var ne = projectLonLat(CAMPUS_BOUNDS_WGS84.north + 0.004, CAMPUS_BOUNDS_WGS84.east + 0.005);
      return [sw, ne];
    }

    function getBaseStyle() {
      if (mode === 'openfreemap') {
        return 'https://tiles.openfreemap.org/styles/liberty';
      }
      return {
        version: 8,
        sources: {
          amap: {
            type: 'raster',
            tiles: [
              'https://webrd01.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',
              'https://webrd02.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',
              'https://webrd03.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',
              'https://webrd04.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}'
            ],
            tileSize: 256
          }
        },
        layers: [
          {
            id: 'bg',
            type: 'background',
            paint: { 'background-color': theme === 'dark' ? '#1E1B18' : '#F5EFE2' }
          },
          {
            id: 'amap-tiles',
            type: 'raster',
            source: 'amap',
            minzoom: 0,
            maxzoom: 19,
            paint: theme === 'dark'
              ? { 'raster-brightness-max': 0.52, 'raster-saturation': -0.55, 'raster-contrast': 0.15 }
              : { 'raster-brightness-max': 0.98, 'raster-saturation': -0.15 }
          }
        ]
      };
    }

    function installCustomLayers() {
      if (!map) return;
      var masks = buildMaskGeoJSON();
      var state = lastState || {};
      var buildings = buildBuildingsGeoJSON(state.selectedCanteen, state.highlightedCanteens);
      var route = buildRouteGeoJSON(state.startCoord, state.selectedCanteen, activeRouteCoords);

      if (!map.getSource('sjtu-mask')) {
        map.addSource('sjtu-mask', { type: 'geojson', data: masks.mask });
        map.addLayer({
          id: 'sjtu-mask-fill',
          type: 'fill',
          source: 'sjtu-mask',
          paint: {
            'fill-color': theme === 'dark' ? '#1B1917' : '#F5EFE2',
            'fill-opacity': 0.93
          }
        });
      } else {
        map.getSource('sjtu-mask').setData(masks.mask);
        map.setPaintProperty('sjtu-mask-fill', 'fill-color', theme === 'dark' ? '#1B1917' : '#F5EFE2');
      }

      if (!map.getSource('sjtu-outline')) {
        map.addSource('sjtu-outline', { type: 'geojson', data: masks.outline });
        map.addLayer({
          id: 'sjtu-outline-line',
          type: 'line',
          source: 'sjtu-outline',
          paint: {
            'line-color': theme === 'dark' ? '#5A4C40' : '#C7B296',
            'line-width': 2.5
          }
        });
      } else {
        map.getSource('sjtu-outline').setData(masks.outline);
      }

      if (!map.getSource('sjtu-buildings')) {
        map.addSource('sjtu-buildings', { type: 'geojson', data: buildings });
        map.addLayer({
          id: 'sjtu-buildings-3d',
          type: 'fill-extrusion',
          source: 'sjtu-buildings',
          paint: {
            'fill-extrusion-height': ['get', 'height'],
            'fill-extrusion-base': 0,
            'fill-extrusion-opacity': [
              'match', ['get', 'status'],
              'selected', 0.98,
              'highlighted', 0.94,
              'canteen', 0.92,
              0.78
            ],
            'fill-extrusion-color': [
              'match', ['get', 'status'],
              'selected', '#E84921',
              'highlighted', '#E09F3E',
              'canteen', '#C97B55',
              'landmark', theme === 'dark' ? '#4C433B' : '#DECDB6',
              theme === 'dark' ? '#36302B' : '#EAE1D2'
            ]
          }
        });
      } else {
        map.getSource('sjtu-buildings').setData(buildings);
      }

      if (!map.getSource('sjtu-route')) {
        map.addSource('sjtu-route', { type: 'geojson', data: route });
        map.addLayer({
          id: 'sjtu-route-casing',
          type: 'line',
          source: 'sjtu-route',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#FFFFFF',
            'line-width': 9,
            'line-opacity': 0.92
          }
        });
        map.addLayer({
          id: 'sjtu-route-line',
          type: 'line',
          source: 'sjtu-route',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#E84921',
            'line-width': 5,
            'line-dasharray': [2.2, 1.4],
            'line-opacity': 0.98
          }
        });
      } else {
        map.getSource('sjtu-route').setData(route);
      }

      if (attribEl) {
        attribEl.textContent = mode === 'openfreemap'
          ? 'OpenFreeMap 3D · 交大闵行校区'
          : '高德地图 · 交大闵行校区 3D';
      }

      // 点击 3D 食堂大楼直接选中
      if (!map._sjtuClickBound) {
        map._sjtuClickBound = true;
        map.on('click', 'sjtu-buildings-3d', function (e) {
          var f = e.features && e.features[0];
          var cs = f && f.properties && f.properties.canteenShort;
          if (cs && REAL_CAMPUS_LOCATIONS[cs]) {
            onSelectCanteen(cs);
          }
        });
        map.on('mouseenter', 'sjtu-buildings-3d', function (e) {
          var f = e.features && e.features[0];
          if (f && f.properties && f.properties.canteenShort) {
            map.getCanvas().style.cursor = 'pointer';
          }
        });
        map.on('mouseleave', 'sjtu-buildings-3d', function () {
          map.getCanvas().style.cursor = '';
        });
      }

      styleReady = true;
      renderMarkers(state);
      requestRouteUpdate(state);
    }

    function clearMarkers() {
      for (var i = 0; i < markers.length; i++) {
        markers[i].remove();
      }
      markers = [];
    }

    function renderMarkers(state) {
      if (!map || !styleReady) return;
      clearMarkers();

      var selectedCanteen = state.selectedCanteen || null;
      var selectedWindow = state.selectedWindow || null;
      var startCoord = state.startCoord || LANDMARK_BY_KEY.baotu;
      var hlMap = {};
      var hlList = state.highlightedCanteens || [];
      for (var i = 0; i < hlList.length; i++) hlMap[hlList[i]] = true;

      // 起点 / 实时定位脉冲蓝点标记
      var isGps = startCoord.key === 'gps';
      var sEl = root.document.createElement('div');
      sEl.className = 'gl-loc-beacon';
      sEl.innerHTML =
        '<span class="gl-loc-label">' + (isGps ? '📍 我的实时位置' : ('📍 当前位置 · ' + escapeHtml(startCoord.short || '包图'))) + '</span>' +
        '<div class="gl-loc-dot-wrap"><span class="gl-loc-ring"></span><span class="gl-loc-dot"></span></div>';
      markers.push(
        new root.maplibregl.Marker({ element: sEl, anchor: 'bottom' })
          .setLngLat(projectLonLat(startCoord.lat, startCoord.lon))
          .addTo(map)
      );

      // 9 个食堂浮动标签
      var keys = Object.keys(REAL_CAMPUS_LOCATIONS);
      for (var k = 0; k < keys.length; k++) {
        (function (key) {
          var loc = REAL_CAMPUS_LOCATIONS[key];
          var isSel = selectedCanteen === key;
          var isHl = Boolean(hlMap[key]);

          var el = root.document.createElement('div');
          el.className = 'gl-pin' + (isSel ? ' is-selected' : '') + (isHl ? ' is-highlighted' : '');

          var callout = '';
          if (isSel) {
            var route = estimateRealRoute(startCoord, key);
            var title = selectedWindow
              ? selectedWindow.canteenShort + ' · ' + selectedWindow.floor + ' ' + selectedWindow.windowName
              : loc.name;
            var sub = route ? ('约 ' + route.meters + 'm · 步行 ' + route.walkMins + ' 分钟') : loc.zone;
            callout =
              '<div class="sjtu-callout">' +
                '<div class="sjtu-callout-title">' + escapeHtml(title) + '</div>' +
                '<div class="sjtu-callout-sub">' + escapeHtml(sub) + ' 🐸</div>' +
              '</div>';
          }

          el.innerHTML =
            (isSel ? '<span class="gl-pin-pulse"></span>' : '') +
            '<span class="gl-pin-label">' + escapeHtml(loc.short) + '</span>' +
            callout;

          el.addEventListener('click', function (ev) {
            ev.stopPropagation();
            onSelectCanteen(key);
          });

          markers.push(
            new root.maplibregl.Marker({ element: el, anchor: 'bottom', offset: [0, isSel ? -12 : -6] })
              .setLngLat(projectLonLat(loc.lat, loc.lon))
              .addTo(map)
          );
        })(keys[k]);
      }
    }

    function fitCampus(animate) {
      if (!map || mode === 'svg') return;
      var vw = (viewportEl && viewportEl.clientWidth) || 900;
      var vh = (viewportEl && viewportEl.clientHeight) || 500;
      var z = Math.min(16.2, Math.max(14.6, computeRotatedFitZoom(vw, vh) - 0.12));
      var optsObj = {
        center: projectLonLat(CAMPUS_ROTATED_CENTER.lat, CAMPUS_ROTATED_CENTER.lon),
        zoom: z,
        bearing: -CAMPUS_ROTATION_DEG,
        pitch: is3D ? 48 : 0
      };
      if (animate) map.easeTo(Object.assign(optsObj, { duration: 550 }));
      else map.jumpTo(optsObj);
    }

    function ensureMap() {
      if (!canUseGL || map) return;
      styleReady = false;
      map = new root.maplibregl.Map({
        container: glEl,
        style: getBaseStyle(),
        center: projectLonLat(CAMPUS_ROTATED_CENTER.lat, CAMPUS_ROTATED_CENTER.lon),
        zoom: 15.1,
        minZoom: 14.3,
        maxZoom: 18.5,
        bearing: -CAMPUS_ROTATION_DEG,
        pitch: is3D ? 48 : 0,
        maxBounds: getMaxBounds(),
        attributionControl: false
      });

      map.on('style.load', function () {
        installCustomLayers();
        setTimeout(function () {
          if (map) {
            map.resize();
            if (lastState && lastState.selectedCanteen && REAL_CAMPUS_LOCATIONS[lastState.selectedCanteen]) {
              focusRoute(false);
            } else {
              fitCampus(false);
            }
          }
        }, 80);
      });
    }

    function renderSvgFallback(state) {
      if (!svgEl || !root.SJTUFood || !root.SJTUFood.renderCampusMapSvg) return;
      var startKey = (state.startCoord && state.startCoord.key) ? state.startCoord.key : 'baotu';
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

    function update(state) {
      lastState = state;
      if (mode === 'svg') {
        if (viewportEl) viewportEl.classList.add('hidden');
        if (svgEl) svgEl.classList.remove('hidden');
        renderSvgFallback(state);
        return;
      }

      if (svgEl) svgEl.classList.add('hidden');
      if (viewportEl) viewportEl.classList.remove('hidden');
      ensureMap();

      if (map && styleReady) {
        if (map.getSource('sjtu-buildings')) {
          map.getSource('sjtu-buildings').setData(buildBuildingsGeoJSON(state.selectedCanteen, state.highlightedCanteens));
        }
        requestRouteUpdate(state);
        if (map.getSource('sjtu-route')) {
          map.getSource('sjtu-route').setData(buildRouteGeoJSON(state.startCoord, state.selectedCanteen, activeRouteCoords));
        }
        renderMarkers(state);

        var sc = state.startCoord;
        var startSig = sc ? ((sc.key || '') + ':' + sc.lat.toFixed(4) + ',' + sc.lon.toFixed(4)) : '';
        var routeSig = startSig + '->' + (state.selectedCanteen || '');
        if (state.autoFocus === true || (focusInitialized && routeSig !== lastFocusSig)) {
          if (state.selectedCanteen && REAL_CAMPUS_LOCATIONS[state.selectedCanteen]) {
            focusRoute(true);
          } else if (startSig !== lastStartSig || state.autoFocus === true) {
            focusStart(true);
          }
        }
        focusInitialized = true;
        lastFocusSig = routeSig;
        lastStartSig = startSig;
      }
    }

    function setMode(nextMode) {
      if ((nextMode === 'amap3d' || nextMode === 'openfreemap') && !canUseGL) {
        mode = 'svg';
      } else {
        mode = nextMode;
      }

      if (mode !== 'svg') {
        if (svgEl) svgEl.classList.add('hidden');
        if (viewportEl) viewportEl.classList.remove('hidden');
        ensureMap();
        if (map) {
          styleReady = false;
          map.setMaxBounds(getMaxBounds());
          map.setStyle(getBaseStyle());
        }
      } else if (lastState) {
        update(lastState);
      }
      onModeChange(mode);
    }

    function setTheme(nextTheme) {
      theme = nextTheme === 'dark' ? 'dark' : 'light';
      if (map && mode !== 'svg') {
        if (mode === 'amap3d') {
          styleReady = false;
          map.setStyle(getBaseStyle());
        } else if (styleReady) {
          installCustomLayers();
        }
      }
    }

    function toggle3D() {
      is3D = !is3D;
      if (map && mode !== 'svg') {
        map.easeTo({ pitch: is3D ? 48 : 0, duration: 480 });
      }
      return is3D;
    }

    function rotateBy(deltaDeg) {
      if (map && mode !== 'svg') {
        map.easeTo({ bearing: map.getBearing() + deltaDeg, duration: 360 });
      }
    }

    function resetCamera() {
      if (map && mode !== 'svg') {
        fitCampus(true);
      }
    }

    function focusSelected() {
      if (!map || mode === 'svg' || !lastState || !lastState.selectedCanteen) return;
      var loc = REAL_CAMPUS_LOCATIONS[lastState.selectedCanteen];
      if (!loc) return;
      map.easeTo({
        center: projectLonLat(loc.lat, loc.lon),
        zoom: 17.2,
        pitch: is3D ? 56 : 0,
        duration: 600
      });
    }

    function focusStart(animate) {
      if (!map || mode === 'svg' || !lastState || !lastState.startCoord) return;
      if (glEl && glEl.clientWidth > 0 && glEl.clientHeight > 0) map.resize();
      var doAnim = animate !== false;
      map.easeTo({
        center: projectLonLat(lastState.startCoord.lat, lastState.startCoord.lon),
        zoom: 16.6,
        bearing: map.getBearing(),
        pitch: is3D ? 50 : 0,
        duration: doAnim ? 550 : 0
      });
    }

    function focusRoute(animate) {
      if (!map || mode === 'svg' || !lastState) return;
      var sel = lastState.selectedCanteen;
      if (!sel || !REAL_CAMPUS_LOCATIONS[sel]) {
        focusStart(animate);
        return;
      }
      if (glEl && glEl.clientWidth > 0 && glEl.clientHeight > 0) map.resize();

      var startCoord = lastState.startCoord || LANDMARK_BY_KEY.baotu;
      var dest = REAL_CAMPUS_LOCATIONS[sel];
      var projectedRoute = null;
      if (Array.isArray(activeRouteCoords) && activeRouteCoords.length >= 2) {
        projectedRoute = activeRouteCoords.map(function (lonLat) {
          return projectLonLat(lonLat[1], lonLat[0]);
        });
      }
      var pStart = projectLonLat(startCoord.lat, startCoord.lon);
      var pDest = projectLonLat(dest.lat, dest.lon);
      var bounds = computeRouteBounds(
        { lon: pStart[0], lat: pStart[1] },
        { lon: pDest[0], lat: pDest[1] },
        projectedRoute
      );
      if (!bounds) return;

      var vw = (viewportEl && viewportEl.clientWidth) || 900;
      var padding = vw < 560
        ? { top: 88, bottom: 72, left: 40, right: 40 }
        : { top: 108, bottom: 78, left: 68, right: 68 };
      var doAnim = animate !== false;
      map.fitBounds(bounds, {
        padding: padding,
        maxZoom: 17.1,
        bearing: map.getBearing(),
        pitch: is3D ? 50 : 0,
        duration: doAnim ? 650 : 0
      });
    }

    function focusActive(animate) {
      if (lastState && lastState.selectedCanteen && REAL_CAMPUS_LOCATIONS[lastState.selectedCanteen]) {
        focusRoute(animate);
      } else {
        focusStart(animate);
      }
    }

    function resize() {
      if (map && mode !== 'svg') {
        setTimeout(function () {
          map.resize();
        }, 80);
      }
    }

    return {
      update: update,
      setMode: setMode,
      setTheme: setTheme,
      toggle3D: toggle3D,
      rotateBy: rotateBy,
      resetCamera: resetCamera,
      focusSelected: focusSelected,
      focusStart: focusStart,
      focusRoute: focusRoute,
      focusActive: focusActive,
      resize: resize,
      fitCampus: fitCampus,
      getMode: function () { return mode; },
      is3D: function () { return is3D; },
      hasWebGL: function () { return canUseGL; }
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
    formatRouteSteps: formatRouteSteps,
    fetchRealWalkingRoute: fetchRealWalkingRoute,
    computeRotatedFitZoom: computeRotatedFitZoom,
    computeRouteBounds: computeRouteBounds,
    createOnlineMapController: createOnlineMapController
  };

  root.SJTUFood = Object.assign(root.SJTUFood || {}, api);

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
