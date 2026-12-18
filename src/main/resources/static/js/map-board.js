(() => {
  const VIEW = { w: 800, h: 759 };
  const MAP_ZOOM_MAX = 4;
  const CENTER_FIX = { 11: [252, 154], 28: [200, 152], 41: [248, 172] };
  const SIDO_NAME = {
    "11": "서울", "26": "부산", "27": "대구", "28": "인천", "29": "광주",
    "30": "대전", "31": "울산", "36": "세종", "41": "경기", "42": "강원",
    "43": "충북", "44": "충남", "45": "전북", "46": "전남", "47": "경북",
    "48": "경남", "50": "제주"
  };
  const CAPITAL = ["11", "28", "41"];
  const SIGUNGU_XY = {
    11110: [0.02, -0.08], 11140: [0.04, 0.02], 11170: [-0.02, 0.18],
    11200: [0.18, 0.08], 11215: [0.32, 0.12], 11230: [0.18, -0.08],
    11260: [0.32, -0.18], 11290: [0.08, -0.22], 11305: [0.05, -0.38],
    11320: [0.08, -0.48], 11350: [0.28, -0.38], 11380: [-0.28, -0.28],
    11410: [-0.14, -0.08], 11440: [-0.22, 0.08], 11470: [-0.38, 0.18],
    11500: [-0.48, 0.02], 11530: [-0.38, 0.32], 11545: [-0.28, 0.42],
    11560: [-0.22, 0.22], 11590: [-0.08, 0.32], 11620: [-0.08, 0.45],
    11650: [0.08, 0.38], 11680: [0.22, 0.42], 11710: [0.38, 0.32],
    11740: [0.48, 0.18],
    26110: [-0.05, 0.18], 26140: [-0.22, 0.12], 26170: [0.12, 0.08],
    26200: [0.02, 0.42], 26230: [0.02, 0.08], 26260: [0.18, -0.08],
    26290: [0.18, 0.28], 26320: [-0.08, -0.18], 26350: [0.42, 0.08],
    26380: [-0.32, 0.28], 26410: [0.22, -0.22], 26440: [-0.48, 0.05],
    26470: [0.12, 0.02], 26500: [0.32, 0.18], 26530: [-0.18, 0.08],
    26710: [0.55, -0.12],
    27110: [0.02, 0.02], 27140: [0.32, -0.08], 27170: [-0.28, 0.05],
    27200: [0.05, 0.32], 27230: [-0.02, -0.38], 27260: [0.38, 0.28],
    27290: [-0.32, 0.28], 27710: [-0.48, 0.48], 27720: [0.12, -0.72],
    28110: [0.18, 0.12], 28140: [0.32, 0.02], 28177: [0.12, 0.22],
    28185: [0.18, 0.42], 28200: [0.38, 0.22], 28237: [0.08, -0.08],
    28245: [0.34, -0.12], 28260: [-0.08, 0.08], 28710: [-0.55, -0.55],
    28720: [-0.35, 0.55],
    29110: [0.28, 0.02], 29140: [-0.12, 0.08], 29155: [0.08, 0.32],
    29170: [0.05, -0.32], 29200: [-0.38, 0.08],
    30110: [0.32, 0.08], 30140: [0.05, 0.08], 30170: [-0.18, 0.12],
    30200: [-0.32, -0.08], 30230: [0.18, -0.28],
    31110: [-0.08, 0.08], 31140: [0.02, 0.32], 31170: [0.28, 0.05],
    31200: [0.08, -0.28], 31710: [-0.22, 0.18],
    36110: [0, 0],
    41111: [248, 192], 41113: [246, 200], 41115: [248, 196],
    41117: [255, 198], 41131: [272, 168], 41133: [276, 172],
    41135: [278, 180], 41150: [260, 124], 41171: [240, 176],
    41173: [246, 175], 41192: [220, 154], 41194: [222, 160],
    41196: [218, 148], 41210: [230, 166], 41220: [242, 230],
    41250: [255, 92], 41271: [222, 188], 41273: [214, 190],
    41281: [238, 138], 41285: [224, 136], 41287: [216, 136],
    41290: [254, 168], 41310: [278, 146], 41360: [292, 138],
    41370: [248, 210], 41390: [218, 180], 41410: [240, 184],
    41430: [248, 182], 41450: [286, 156], 41461: [282, 200],
    41463: [268, 192], 41465: [262, 186], 41480: [220, 112],
    41500: [318, 186], 41550: [268, 222], 41570: [208, 142],
    41590: [232, 212], 41610: [300, 172], 41630: [248, 108],
    41650: [288, 95],     41670: [338, 186], 41800: [248, 62],
    41820: [328, 112], 41830: [332, 158],
    42110: [-0.32, -0.06], 42130: [-0.22, 0.34], 42150: [0.34, 0.02],
    42170: [0.40, 0.20], 42190: [0.14, 0.44], 42210: [0.30, -0.34],
    42230: [0.38, 0.30], 42720: [-0.10, 0.04], 42730: [-0.14, 0.24],
    42750: [0.02, 0.40], 42760: [0.14, 0.20], 42770: [0.24, 0.24],
    42780: [-0.34, -0.44], 42790: [-0.24, -0.30], 42800: [-0.08, -0.34],
    42810: [0.08, -0.22], 42820: [0.24, -0.44], 42830: [0.34, -0.18],
    43111: [-0.12, 0.30], 43112: [-0.20, 0.32], 43113: [-0.26, 0.28],
    43114: [-0.08, 0.22], 43130: [0.02, -0.18], 43150: [0.22, -0.28],
    43720: [0.06, 0.18], 43730: [0.10, 0.34], 43740: [0.18, 0.44],
    43745: [-0.18, 0.08], 43750: [-0.28, 0.04], 43760: [0.08, 0.02],
    43770: [-0.10, -0.04], 43800: [0.28, -0.18],
    44131: [0.22, -0.18], 44133: [0.14, -0.22], 44150: [0.08, 0.08],
    44180: [-0.28, 0.22], 44200: [0.18, -0.08], 44210: [-0.32, -0.08],
    44230: [0.12, 0.28], 44250: [0.20, 0.16], 44270: [-0.18, -0.18],
    44710: [0.28, 0.32], 44760: [-0.08, 0.24], 44770: [-0.16, 0.36],
    44790: [0.02, 0.18], 44800: [-0.12, 0.06], 44810: [0.06, -0.02],
    44825: [-0.42, 0.02],
    45111: [0.08, 0.18], 45113: [0.08, 0.04], 45130: [-0.32, -0.18],
    45140: [-0.12, -0.12], 45180: [-0.18, 0.28], 45190: [0.18, 0.40],
    45210: [-0.22, 0.12], 45710: [0.16, 0.08], 45720: [0.28, 0.02],
    45730: [0.34, -0.12], 45740: [0.30, 0.18], 45750: [0.18, 0.22],
    45770: [0.08, 0.34], 45790: [-0.28, 0.38], 45800: [-0.34, 0.22],
    46110: [-0.38, 0.12], 46130: [0.42, 0.18], 46150: [0.22, 0.02],
    46170: [-0.12, 0.06], 46230: [0.32, -0.04], 46710: [0.02, -0.18],
    46720: [0.16, -0.08], 46730: [0.28, -0.16], 46770: [0.18, 0.32],
    46780: [0.12, 0.18], 46790: [0.04, 0.02], 46800: [0.02, 0.22],
    46810: [-0.08, 0.28], 46820: [-0.22, 0.36], 46830: [-0.18, 0.16],
    46840: [-0.28, 0.08], 46860: [-0.30, -0.02], 46870: [-0.32, -0.18],
    46880: [-0.08, -0.12], 46890: [0.08, 0.44], 46900: [-0.38, 0.40],
    46910: [-0.48, 0.18],
    47111: [0.38, 0.06], 47113: [0.36, -0.08], 47130: [0.26, 0.28],
    47150: [-0.42, 0.04], 47170: [0.02, -0.22], 47190: [-0.30, 0.10],
    47210: [-0.06, -0.40], 47230: [0.08, 0.22], 47250: [-0.36, -0.14],
    47280: [-0.32, -0.30], 47290: [-0.12, 0.36],
    47730: [0.00, -0.06], 47750: [0.18, -0.18], 47760: [0.16, -0.36],
    47770: [0.40, -0.20], 47820: [-0.02, 0.44], 47830: [-0.26, 0.36],
    47840: [-0.36, 0.26], 47850: [-0.22, 0.20], 47900: [-0.14, -0.26],
    47920: [0.04, -0.46], 47930: [0.34, -0.46], 47940: [0.48, -0.08],
    48121: [0.18, 0.04], 48123: [0.22, 0.10], 48125: [0.10, 0.12],
    48127: [0.12, 0.02], 48129: [0.28, 0.18], 48170: [-0.18, 0.16],
    48220: [0.08, 0.42], 48240: [-0.04, 0.34], 48250: [0.32, 0.08],
    48270: [0.08, -0.08], 48310: [0.18, 0.36], 48330: [0.38, -0.02],
    48720: [-0.08, 0.06], 48730: [0.04, 0.12], 48740: [0.02, -0.04],
    48820: [0.00, 0.28], 48840: [-0.12, 0.46], 48850: [-0.28, 0.30],
    48860: [-0.24, 0.14], 48870: [-0.32, 0.04], 48880: [-0.28, -0.12],
    48890: [-0.16, 0.02],
    50110: [-0.12, -0.18], 50130: [0.12, 0.28]
  };

  let svgCache = "";
  let landCache = new Map();
  let activeFilter = "";
  let clusterState = [];
  let onDeletePerson = null;
  let hostName = "";

  async function paint(options) {
    const wrap = document.getElementById(options.wrapId || "korea-wrap");
    if (!wrap) {
      return;
    }
    onDeletePerson = options.onDeletePerson || null;
    hostName = options.host.name;
    if (!svgCache) {
      // 해시 붙은 주소(템플릿 data-map-src)로 받아야 1년 캐시돼도 지도 바꿀 때 안 섞임
      svgCache = await fetch(wrap.dataset.mapSrc || "/img/korea-map.svg").then((res) => res.text());
    }
    const canvas = document.createElement("div");
    canvas.className = "korea-canvas";
    canvas.innerHTML = svgCache;
    const svg = canvas.querySelector("svg");
    if (!svg) {
      return;
    }
    svg.removeAttribute("width");
    svg.removeAttribute("height");
    svg.setAttribute("role", "img");
    svg.setAttribute("overflow", "visible");
    svg.classList.add("korea-map");
    svg.querySelectorAll("path.sido-land").forEach((path) => {
      path.setAttribute("fill", "#f7e2b8");
      path.style.fill = "";
      path.style.stroke = "";
    });
    if (options.quiet) {
      // 합류 직후 다시 그릴 땐 핀이 처음부터 다시 떨어지지 않게 함
      canvas.classList.add("is-quiet");
    }
    // 기울기는 바깥 층, 확대는 안쪽 층(canvas). 둘을 나눠야 핀치 좌표가 안 틀어짐
    const tilt = document.createElement("div");
    tilt.className = "korea-tilt";
    tilt.appendChild(canvas);
    const banners = [...wrap.querySelectorAll(":scope > .drop-banner")];
    wrap.replaceChildren(tilt, ...banners);
    landCache = new Map();

    const people = options.people || [];
    const hostPoint = pinPoint(svg, options.host.sidoCode, options.host.sigunguCode);
    clusterState = buildClusters(svg, people, options.extras || []);
    separateClusters(svg, clusterState, hostPoint);
    colorRegions(svg, options.host.sigunguCode, clusterState);
    const nameLayer = document.createElement("div");
    nameLayer.className = "pin-name-layer";
    const layer = document.createElement("div");
    layer.className = "cluster-layer";
    addSparkles(layer);
    clusterState.forEach((cluster, index) => {
      layer.appendChild(createClusterPin(cluster, index));
      addClusterNames(nameLayer, cluster, options.freshName);
    });
    const hostPin = createHostPin(hostPoint, options.host.name);
    layer.appendChild(hostPin);
    // 방장 이름표는 핀 층 위에 둠. 이름 층(핀 아래)에 두면 같은 동네 친구 핀에 가려짐
    layer.appendChild(createPinName(
      hostPoint[0],
      hostPoint[1],
      clipNick(options.host.name) || "나",
      "is-host",
      null,
      "host",
      16,
      0
    ));
    if (addChiFlow(layer, clusterState, hostPoint)) {
      hostPin.classList.add("is-receiving");
    }
    canvas.appendChild(nameLayer);
    canvas.appendChild(layer);
    bindMapZoom(wrap);
    ensureExpandUi(wrap);
    resetZoom(wrap, false);
    if (wrap.classList.contains("is-expanded")) {
      fitExpandedMap(wrap);
    }
    requestAnimationFrame(() => {
      canvas.classList.add("is-ready");
      layoutLabels(wrap);
    });
    applyFilter();
  }

  function sidoBox(svg, code) {
    const path = sidoPath(svg, code);
    if (!path || typeof path.getBBox !== "function") {
      return null;
    }
    const box = path.getBBox();
    return (box.width || box.height) ? box : null;
  }

  function sidoPath(svg, code) {
    const key = String(code || "");
    if (!key) {
      return null;
    }
    const direct = svg.querySelector(`path.sido-land[data-code="${key}"]`);
    if (direct) {
      return direct;
    }
    return [...svg.querySelectorAll("path.sido-land[data-alias]")].find((path) =>
      (path.getAttribute("data-alias") || "").split(",").includes(key)
    ) || null;
  }

  function landCodeOf(svg, code) {
    const path = sidoPath(svg, code);
    return path ? String(path.getAttribute("data-code") || "") : String(code || "");
  }

  function pointInLand(svg, code, x, y) {
    const path = sidoPath(svg, code);
    if (!path || typeof path.isPointInFill !== "function") {
      return true;
    }
    const point = svg.createSVGPoint();
    point.x = x;
    point.y = y;
    try {
      return path.isPointInFill(point);
    } catch (error) {
      return true;
    }
  }

  function landSamples(svg, code) {
    if (landCache.has(code)) {
      return landCache.get(code);
    }
    const box = sidoBox(svg, code);
    const samples = [];
    if (box) {
      const step = Math.max(2.4, Math.min(box.width, box.height) / 10);
      for (let x = box.x + step / 2; x < box.x + box.width; x += step) {
        for (let y = box.y + step / 2; y < box.y + box.height; y += step) {
          if (pointInLand(svg, code, x, y)) {
            samples.push([x, y]);
          }
        }
      }
    }
    landCache.set(code, samples);
    return samples;
  }

  function landCenter(svg, code) {
    if (CENTER_FIX[code]) {
      return CENTER_FIX[code].slice();
    }
    const samples = landSamples(svg, code);
    if (samples.length) {
      return [
        samples.reduce((sum, point) => sum + point[0], 0) / samples.length,
        samples.reduce((sum, point) => sum + point[1], 0) / samples.length
      ];
    }
    const box = sidoBox(svg, code);
    if (box) {
      return [box.x + box.width / 2, box.y + box.height / 2];
    }
    return [400, 380];
  }

  function landSpan(svg, code) {
    const samples = landSamples(svg, code);
    if (samples.length > 1) {
      const xs = samples.map((point) => point[0]);
      const ys = samples.map((point) => point[1]);
      return [
        Math.max(24, Math.max(...xs) - Math.min(...xs)),
        Math.max(24, Math.max(...ys) - Math.min(...ys))
      ];
    }
    const box = sidoBox(svg, code);
    return [box ? box.width : 24, box ? box.height : 24];
  }

  function clampToLand(svg, code, x, y) {
    if (pointInLand(svg, code, x, y)) {
      return [x, y];
    }
    const samples = landSamples(svg, code);
    if (!samples.length) {
      return landCenter(svg, code);
    }
    let best = samples[0];
    let bestDist = Infinity;
    samples.forEach((point) => {
      const dist = (point[0] - x) ** 2 + (point[1] - y) ** 2;
      if (dist < bestDist) {
        bestDist = dist;
        best = point;
      }
    });
    return best.slice();
  }

  function hashOffset(code) {
    let hash = 2166136261;
    const text = String(code || "");
    for (let i = 0; i < text.length; i += 1) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const nx = ((hash >>> 0) % 1000) / 1000 - 0.5;
    const ny = ((hash >>> 11) % 1000) / 1000 - 0.5;
    return [nx * 0.55, ny * 0.55];
  }

  function pinPoint(svg, sidoCode, sigunguCode) {
    const land = String(sigunguCode || sidoCode || "");
    if (land && sidoPath(svg, land)) {
      return landCenter(svg, land);
    }
    const known = SIGUNGU_XY[Number(sigunguCode)];
    if (known && (Math.abs(known[0]) > 1.5 || Math.abs(known[1]) > 1.5)) {
      return clampToLand(svg, sidoCode, known[0], known[1]);
    }
    const center = landCenter(svg, sidoCode);
    const [spanW, spanH] = landSpan(svg, sidoCode);
    const [nx, ny] = known || hashOffset(sigunguCode || sidoCode);
    return clampToLand(
      svg,
      sidoCode,
      center[0] + nx * spanW * 0.36,
      center[1] + ny * spanH * 0.36
    );
  }

  function shortPinLabel(full, sidoCode) {
    let text = String(full || "").trim();
    const sido = SIDO_NAME[sidoCode] || "";
    if (sido && text.startsWith(sido)) {
      text = text.slice(sido.length).replace(/^[\s/]+/, "");
    }
    text = text.replace(/(\S+)\s+(\S+)구$/g, "$1 $2").replace(/(\S+)\s+(\S+)군$/g, "$1 $2");
    const trimmed = text.replace(/[구군시]$/g, "").trim();
    if (trimmed.length >= 2) {
      text = trimmed;
    }
    return text || sido || "지역";
  }

  function separateClusters(svg, clusters, hostPoint) {
    const min = 26;
    for (let pass = 0; pass < 3; pass += 1) {
      for (let i = 0; i < clusters.length; i += 1) {
        for (let j = i + 1; j < clusters.length; j += 1) {
          const dx = clusters[j].x - clusters[i].x;
          const dy = clusters[j].y - clusters[i].y;
          const dist = Math.hypot(dx, dy) || 0.01;
          if (dist >= min) {
            continue;
          }
          const push = (min - dist) / 2;
          const ux = dx / dist;
          const uy = dy / dist;
          clusters[i].x -= ux * push;
          clusters[i].y -= uy * push;
          clusters[j].x += ux * push;
          clusters[j].y += uy * push;
        }
      }
    }
    clusters.forEach((cluster) => {
      const land = clusterLand(cluster);
      if (!land) {
        return;
      }
      const clamped = clampToLand(svg, land, cluster.x, cluster.y);
      cluster.x = clamped[0];
      cluster.y = clamped[1];
    });
    if (hostPoint && clusters.length) {
      clusters.forEach((cluster) => {
        const dx = cluster.x - hostPoint[0];
        const dy = cluster.y - hostPoint[1];
        const dist = Math.hypot(dx, dy) || 0.01;
        if (dist >= 22) {
          return;
        }
        const push = (22 - dist);
        cluster.x += (dx / dist) * push;
        cluster.y += (dy / dist) * push;
        const land = clusterLand(cluster);
        if (land) {
          const clamped = clampToLand(svg, land, cluster.x, cluster.y);
          cluster.x = clamped[0];
          cluster.y = clamped[1];
        }
      });
    }
  }

  function rankScore(person) {
    return Math.max(person.score || 0, person.reverseScore || 0);
  }

  function rankLabelOf(person) {
    return MapApp.rankMeta(person).label;
  }

  function rankColorOf(person) {
    return MapApp.rankMeta(person).color;
  }

  function buildClusters(svg, people, extras) {
    const all = people.map((person) => ({ ...person, named: true })).concat(extras);
    const byKey = new Map();
    all.forEach((person) => {
      const key = person.sigunguCode || person.sidoCode;
      if (!key) {
        return;
      }
      if (!byKey.has(key)) {
        byKey.set(key, []);
      }
      byKey.get(key).push(person);
    });
    return [...byKey.entries()].map(([key, grouped]) => {
      grouped = MapApp.sortPeople(grouped);
      const best = grouped[0];
      const point = pinPoint(svg, best.sidoCode, best.sigunguCode);
      return {
        id: key,
        name: best.sido || SIDO_NAME[best.sidoCode] || key,
        shortName: shortPinLabel(best.sido, best.sidoCode),
        x: point[0],
        y: point[1],
        count: grouped.length,
        people: grouped,
        labels: [...new Set(grouped.map(rankLabelOf).filter(Boolean))],
        bestScore: rankScore(best),
        color: rankColorOf(best)
      };
    }).filter((cluster) => cluster.count > 0);
  }

  function mixHex(from, to, t) {
    const hex = (value) => [
      parseInt(value.slice(1, 3), 16),
      parseInt(value.slice(3, 5), 16),
      parseInt(value.slice(5, 7), 16)
    ];
    const a = hex(from);
    const b = hex(to);
    const n = Math.max(0, Math.min(1, t));
    return `#${[0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * n).toString(16).padStart(2, "0")).join("")}`;
  }

  function landCodeAt(svg, x, y) {
    const paths = [...svg.querySelectorAll("path.sido-land")];
    const point = svg.createSVGPoint();
    point.x = x;
    point.y = y;
    for (let i = paths.length - 1; i >= 0; i -= 1) {
      const path = paths[i];
      if (typeof path.isPointInFill !== "function") {
        continue;
      }
      try {
        if (path.isPointInFill(point)) {
          return String(path.getAttribute("data-code") || "");
        }
      } catch (error) {
      }
    }
    return "";
  }

  function clusterLand(cluster) {
    return String(cluster.people[0]?.sigunguCode || cluster.people[0]?.sidoCode || "");
  }

  function dominantMateColor(people) {
    const rank = { "부랄짝꿍": 5, "인생짝꿍": 4, "비즈니스짝꿍": 3, "어색짝꿍": 2, "손절위기짝꿍": 1 };
    const tally = new Map();
    people.forEach((person) => {
      const meta = MapApp.rankMeta(person);
      const key = meta.label || "";
      const current = tally.get(key) || { n: 0, color: meta.color, score: 0, rank: rank[key] || 0 };
      current.n += 1;
      current.score = Math.max(current.score, rankScore(person));
      current.color = meta.color || current.color;
      tally.set(key, current);
    });
    const best = [...tally.values()].sort((a, b) => b.n - a.n || b.rank - a.rank || b.score - a.score)[0];
    return best?.color || "#ff7048";
  }

  function colorRegions(svg, hostSigungu, clusters) {
    const byLand = {};
    clusters.forEach((cluster) => {
      const raw = clusterLand(cluster);
      let code = sidoPath(svg, raw) ? landCodeOf(svg, raw) : "";
      if (!code) {
        code = landCodeAt(svg, cluster.x, cluster.y);
      }
      if (!code) {
        return;
      }
      byLand[code] = (byLand[code] || []).concat(cluster.people);
    });
    const host = sidoPath(svg, hostSigungu) ? landCodeOf(svg, hostSigungu) : "";
    svg.querySelectorAll("path.sido-land").forEach((path) => {
      const code = String(path.getAttribute("data-code") || "");
      const people = byLand[code] || [];
      const home = !!host && code === host;
      path.classList.toggle("is-home", home);
      path.classList.toggle("is-filled", people.length > 0 && !home);
      if (home) {
        path.style.fill = "#ffc44a";
        path.style.stroke = "#c48910";
        return;
      }
      if (people.length) {
        const color = dominantMateColor(people);
        path.style.fill = color;
        path.style.stroke = mixHex(color, "#3a2416", 0.28);
        return;
      }
      path.style.fill = "";
      path.style.stroke = "";
      path.setAttribute("fill", "#f7e2b8");
      path.setAttribute("stroke", "rgba(196, 148, 82, 0.22)");
    });
    svg.querySelectorAll("path.sido-land.is-filled, path.sido-land.is-home").forEach((path) => {
      path.parentNode.appendChild(path);
    });
  }

  function clipNick(name) {
    const text = String(name || "").replace(/\s+/g, "").trim();
    if (!text) {
      return "";
    }
    return text.slice(-2);
  }

  function nameOffset(index, count) {
    if (count <= 1) {
      return [15, 0];
    }
    if (count === 2) {
      return index === 0 ? [-18, 0] : [18, 0];
    }
    const [ox, oy] = grapeOffset(index, count);
    return [ox * 2.35, oy * 2.35];
  }

  function addClusterNames(nameLayer, cluster, freshName) {
    const named = cluster.people.filter((item) => item.named && item.name);
    const layout = cluster.count > 1 ? Math.min(cluster.count, 9) : 1;
    named.slice(0, 9).forEach((person, index) => {
      const caption = clipNick(person.name);
      if (!caption) {
        return;
      }
      const [nx, ny] = nameOffset(index, layout);
      const label = createPinName(
        cluster.x,
        cluster.y,
        caption,
        freshName && person.name === freshName ? "is-fresh" : "",
        cluster.labels,
        cluster.id,
        nx,
        ny
      );
      label.dataset.sido = String(person.sidoCode || "");
      nameLayer.appendChild(label);
    });
  }

  function createPinName(x, y, text, extraClass, labels, clusterId, nx, ny) {
    const el = document.createElement("span");
    el.className = extraClass ? `pin-name ${extraClass}` : "pin-name";
    el.style.left = `${(x / VIEW.w) * 100}%`;
    el.style.top = `${(y / VIEW.h) * 100}%`;
    el.style.setProperty("--nx", `${nx || 0}px`);
    el.style.setProperty("--ny", `${ny || 0}px`);
    el.textContent = text;
    if (labels && labels.length) {
      el.dataset.labels = labels.join(",");
    }
    if (clusterId != null && clusterId !== "") {
      el.dataset.clusterId = String(clusterId);
    }
    return el;
  }

  function createClusterPin(cluster, index) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = cluster.count > 1 ? "cluster-pin is-many" : "cluster-pin";
    button.dataset.labels = cluster.labels.join(",");
    button.dataset.clusterId = String(cluster.id);
    button.style.left = `${(cluster.x / VIEW.w) * 100}%`;
    button.style.top = `${(cluster.y / VIEW.h) * 100}%`;
    button.style.setProperty("--pin", cluster.color);
    button.style.setProperty("--delay", `${0.12 + index * 0.08}s`);
    const named = cluster.people.filter((item) => item.named && item.name).map((item) => item.name);
    button.setAttribute("aria-label", named.length
      ? `${named.map(clipNick).join(", ")} ${cluster.count}명`
      : `${cluster.name} ${cluster.count}명`);
    const shown = Math.min(cluster.count, 9);
    const dots = Array.from({ length: shown }, (_, i) => {
      const [ox, oy] = grapeOffset(i, shown);
      const delay = 0.12 + index * 0.08 + i * 0.1;
      return `<span class="cluster-dot" style="--ox:${ox}px; --oy:${oy}px; --delay:${delay}s"></span>`;
    }).join("");
    button.innerHTML = `<span class="cluster-glow"></span>${dots}`;
    button.addEventListener("click", () => openSheet(cluster));
    return button;
  }

  function grapeOffset(index, count) {
    if (count <= 1) {
      return [0, 0];
    }
    if (count === 2) {
      return index === 0 ? [-7, 2] : [7, -2];
    }
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    const radius = 6 + Math.min(count, 8) * 1.15;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  }

  function createHostPin(point, name) {
    const host = document.createElement("div");
    host.className = "host-pin";
    host.style.left = `${(point[0] / VIEW.w) * 100}%`;
    host.style.top = `${(point[1] / VIEW.h) * 100}%`;
    host.setAttribute("aria-label", `${name}의 거주지역`);
    host.innerHTML = `
      <span class="host-ring"></span>
      <span class="host-ring is-late"></span>
      <span class="host-dot"></span>
    `;
    return host;
  }

  function addChiFlow(layer, clusters, hostPoint) {
    if (!hostPoint || !clusters.length || prefersReducedMotion()) {
      return false;
    }
    const toX = (hostPoint[0] / VIEW.w) * 100;
    const toY = (hostPoint[1] / VIEW.h) * 100;
    let sparkIndex = 0;
    clusters.forEach((cluster, index) => {
      const fromX = (cluster.x / VIEW.w) * 100;
      const fromY = (cluster.y / VIEW.h) * 100;
      if (Math.hypot(toX - fromX, toY - fromY) < 4) {
        return;
      }
      const sparks = Math.min(3, Math.max(1, cluster.count));
      for (let i = 0; i < sparks && sparkIndex < 12; i += 1) {
        const spark = document.createElement("span");
        spark.className = "chi-spark";
        spark.style.setProperty("--from-x", `${fromX}%`);
        spark.style.setProperty("--from-y", `${fromY}%`);
        spark.style.setProperty("--to-x", `${toX}%`);
        spark.style.setProperty("--to-y", `${toY}%`);
        spark.style.setProperty("--delay", `${0.35 + index * 0.12 + i * 0.35}s`);
        spark.style.setProperty("--pin", cluster.color);
        layer.appendChild(spark);
        sparkIndex += 1;
      }
    });
    return sparkIndex > 0;
  }

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function zoomState(wrap) {
    if (!wrap._mapZoom) {
      wrap._mapZoom = {
        scale: 1,
        x: 0,
        y: 0,
        pointers: new Map(),
        pinch: null,
        lastTap: 0,
        suppressClick: false
      };
    }
    return wrap._mapZoom;
  }

  function mapCanvas(wrap) {
    return wrap.querySelector(".korea-canvas");
  }

  function clampZoom(wrap) {
    const z = zoomState(wrap);
    z.scale = Math.min(MAP_ZOOM_MAX, Math.max(1, z.scale));
    if (z.scale <= 1) {
      z.scale = 1;
      z.x = 0;
      z.y = 0;
      return;
    }
    const canvas = mapCanvas(wrap);
    if (!canvas) {
      return;
    }
    const minX = Math.min(0, wrap.clientWidth - canvas.offsetWidth * z.scale);
    const minY = Math.min(0, wrap.clientHeight - canvas.offsetHeight * z.scale);
    z.x = Math.min(0, Math.max(minX, z.x));
    z.y = Math.min(0, Math.max(minY, z.y));
  }

  function applyZoom(wrap, animate) {
    const canvas = mapCanvas(wrap);
    const z = zoomState(wrap);
    if (!canvas) {
      return;
    }
    scheduleLayout(wrap);
    if (z.scale <= 1.02) {
      z.scale = 1;
      z.x = 0;
      z.y = 0;
    }
    wrap.classList.toggle("is-zoomed", z.scale > 1);
    if (z.scale === 1) {
      if (animate && !prefersReducedMotion()) {
        canvas.classList.add("is-zoom-reset");
        canvas.style.transform = "translate(0px, 0px) scale(1)";
        window.setTimeout(() => {
          canvas.classList.remove("is-zoom-reset");
          if (zoomState(wrap).scale === 1) {
            canvas.style.transform = "";
          }
        }, 280);
      } else {
        canvas.classList.remove("is-zoom-reset");
        canvas.style.transform = "";
      }
      return;
    }
    canvas.classList.remove("is-zoom-reset");
    canvas.style.transform = `translate(${z.x}px, ${z.y}px) scale(${z.scale})`;
  }

  function resetZoom(wrap, animate) {
    const z = zoomState(wrap);
    z.scale = 1;
    z.x = 0;
    z.y = 0;
    z.pinch = null;
    applyZoom(wrap, animate);
  }

  function zoomAround(wrap, nextScale, cx, cy) {
    const z = zoomState(wrap);
    const prev = z.scale || 1;
    const next = Math.min(MAP_ZOOM_MAX, Math.max(1, nextScale));
    if (next === 1) {
      resetZoom(wrap, false);
      return;
    }
    const ratio = next / prev;
    z.x = cx - (cx - z.x) * ratio;
    z.y = cy - (cy - z.y) * ratio;
    z.scale = next;
    clampZoom(wrap);
    applyZoom(wrap, false);
  }

  function wrapPoint(wrap, clientX, clientY) {
    const rect = wrap.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
  }

  function pointerDistance(points) {
    const [a, b] = points;
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function pointerMid(wrap, points) {
    const [a, b] = points;
    return wrapPoint(wrap, (a.x + b.x) / 2, (a.y + b.y) / 2);
  }

  function finePointer() {
    return window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  }

  function expandBackdrop() {
    let el = document.getElementById("map-expand-backdrop");
    if (!el) {
      el = document.createElement("button");
      el.type = "button";
      el.id = "map-expand-backdrop";
      el.className = "map-expand-backdrop";
      el.setAttribute("aria-label", "크게 보기 닫기");
      el.addEventListener("click", () => collapseMap());
      document.body.appendChild(el);
    }
    return el;
  }

  function expandCloseBtn() {
    let el = document.getElementById("map-expand-close");
    if (!el) {
      el = document.createElement("button");
      el.type = "button";
      el.id = "map-expand-close";
      el.className = "map-expand-close";
      el.setAttribute("aria-label", "닫기");
      el.textContent = "닫기";
      el.addEventListener("click", (event) => {
        event.stopPropagation();
        collapseMap();
      });
      document.body.appendChild(el);
    }
    return el;
  }

  function ensureExpandUi(wrap) {
    if (!wrap.querySelector(".map-expand-btn")) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "map-expand-btn";
      btn.textContent = "크게 보기";
      btn.addEventListener("click", (event) => {
        event.stopPropagation();
        openExpand(wrap);
      });
      wrap.appendChild(btn);
    }
  }

  function fitExpandedMap(wrap) {
    if (!wrap) {
      return;
    }
    if (!wrap.classList.contains("is-expanded")) {
      wrap.style.top = "";
      wrap.style.left = "";
      wrap.style.width = "";
      wrap.style.height = "";
      return;
    }
    const sideGutter = 200;
    const topGap = 60;
    const bottomGap = 84;
    const availW = Math.max(240, Math.min(680, window.innerWidth - sideGutter * 2));
    const availH = Math.max(200, window.innerHeight - topGap - bottomGap);
    const aspect = VIEW.w / VIEW.h;
    let width = availW;
    let height = width / aspect;
    if (height > availH) {
      height = availH;
      width = height * aspect;
    }
    wrap.style.width = `${Math.floor(width)}px`;
    wrap.style.height = `${Math.floor(height)}px`;
    wrap.style.left = `${Math.round((window.innerWidth - width) / 2)}px`;
    wrap.style.top = `${Math.round(topGap + Math.max(0, availH - height) / 2)}px`;
  }

  function scheduleLayout(wrap) {
    window.clearTimeout(wrap._labelTimer);
    wrap._labelTimer = window.setTimeout(() => layoutLabels(wrap), 140);
  }

  function boxHit(a, b) {
    return a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
  }

  /**
   * 이름표 겹침 풀기. 수도권처럼 몰리면 이름 대신 "서울 18명" 묶음을 보여 주고, 누르면 목록
   * 1. 화면 배율 기준으로 이름표 상자를 잡음 (이름표는 확대해도 글자 크기 고정)
   * 2. 우선순위(방장 > 방금 들어온 사람 > 궁합 순) 대로 놓고, 겹치면 숨김
   * 3. 한 시도에서 많이 숨으면 그 시도는 묶음 하나로 바꾸고 다시 놓음
   */
  function layoutLabels(wrap) {
    const canvas = wrap ? mapCanvas(wrap) : null;
    if (!canvas || !canvas.isConnected) {
      return;
    }
    const zoom = zoomState(wrap).scale || 1;
    canvas.style.setProperty("--z", String(zoom));
    canvas.querySelectorAll(".sido-bubble").forEach((el) => el.remove());
    const width = canvas.offsetWidth;
    const height = canvas.offsetHeight;
    if (!width || !height) {
      return;
    }
    // 1.
    const items = [...canvas.querySelectorAll(".pin-name:not(.is-drop)")].map((el, index) => {
      // 처음 자리(nx)를 기억해 두고 매번 거기서 다시 계산 (확대하면 다시 배치하니까)
      if (el.dataset.nx0 == null) {
        el.dataset.nx0 = el.style.getPropertyValue("--nx") || "0px";
      }
      if (!el.classList.contains("is-host")) {
        el.style.setProperty("--nx", el.dataset.nx0);
      }
      const nx = parseFloat(el.style.getPropertyValue("--nx")) || 0;
      const ny = parseFloat(el.style.getPropertyValue("--ny")) || 0;
      const x = (parseFloat(el.style.left) / 100) * width * zoom + nx;
      const y = (parseFloat(el.style.top) / 100) * height * zoom + ny;
      const w = el.offsetWidth + 2;
      const h = el.offsetHeight + 2;
      const fixed = el.classList.contains("is-host") || el.classList.contains("is-fresh");
      const box = { l: x - w / 2, r: x + w / 2, t: y - h / 2, b: y + h / 2 };
      // 혼자 있는 핀 이름은 오른쪽이 막히면 왼쪽으로 뒤집어 봄
      const flip = !fixed && ny === 0 && nx > 0 ? { l: box.l - 2 * nx, r: box.r - 2 * nx, t: box.t, b: box.b } : null;
      return { el, index, fixed, nx, cid: el.dataset.clusterId || "", sido: el.dataset.sido || "", box, flip };
    }).sort((a, b) => (b.fixed - a.fixed) || (a.index - b.index));
    // 이름표가 남의 핀을 덮지 않게 핀 자리도 막힌 칸으로 봄 (자기 핀은 제외)
    const pinSpots = [...canvas.querySelectorAll(".cluster-pin, .host-pin")].map((el) => {
      const x = (parseFloat(el.style.left) / 100) * width * zoom;
      const y = (parseFloat(el.style.top) / 100) * height * zoom;
      const r = el.classList.contains("host-pin") ? 9 : 6;
      return { cid: el.classList.contains("host-pin") ? "host" : (el.dataset.clusterId || ""), box: { l: x - r, r: x + r, t: y - r, b: y + r } };
    });
    const onPin = (item, box) => pinSpots.some((pin) => pin.cid !== item.cid && boxHit(pin.box, box));

    // 2.
    const place = (list, taken) => list.map((item) => {
      if (item.fixed) {
        taken.push(item.box);
        item.flipped = false;
        return true;
      }
      const fits = (box) => !taken.some((other) => boxHit(other, box)) && !onPin(item, box);
      const box = fits(item.box) ? item.box : (item.flip && fits(item.flip) ? item.flip : null);
      item.flipped = !!box && box === item.flip;
      if (box) {
        taken.push(box);
      }
      return !!box;
    });
    placeHostLabel(canvas, items, width, height, zoom);
    const firstTry = place(items, []);
    const tally = new Map();
    items.forEach((item, i) => {
      if (item.fixed || !item.sido) {
        return;
      }
      const t = tally.get(item.sido) || { all: 0, hidden: 0 };
      t.all += 1;
      t.hidden += firstTry[i] ? 0 : 1;
      tally.set(item.sido, t);
    });

    // 3.
    // 많이 당겨 보면 묶지 않고 겹치는 이름만 숨김 (핀을 누르면 목록)
    const grouped = new Set([...tally.entries()]
      .filter(([, t]) => zoom < 2.5 && t.hidden >= 3 && t.hidden / t.all >= 0.3)
      .map(([sido]) => sido));
    const taken = items.filter((item) => item.fixed).map((item) => item.box);
    const layer = canvas.querySelector(".cluster-layer");
    // 서울·인천·경기가 같이 몰리면 "수도권" 묶음 하나로
    const bundles = new Map();
    grouped.forEach((sido) => {
      const key = CAPITAL.includes(sido) ? "capital" : sido;
      bundles.set(key, (bundles.get(key) || []).concat(sido));
    });
    bundles.forEach((sidos, key) => {
      const clusters = clusterState.filter((cluster) => sidos.includes(String(cluster.people[0]?.sidoCode || "")));
      if (!clusters.length || !layer) {
        return;
      }
      const name = key === "capital" && sidos.length > 1 ? "수도권" : (SIDO_NAME[sidos[0]] || "");
      const people = MapApp.sortPeople(clusters.flatMap((cluster) => cluster.people));
      const cx = clusters.reduce((sum, c) => sum + c.x, 0) / clusters.length;
      const cy = clusters.reduce((sum, c) => sum + c.y, 0) / clusters.length;
      const spanX = Math.max(...clusters.map((c) => c.x)) - Math.min(...clusters.map((c) => c.x));
      const bubble = document.createElement("button");
      bubble.type = "button";
      bubble.className = "sido-bubble";
      bubble.style.left = `${(cx / VIEW.w) * 100}%`;
      bubble.style.top = `${(cy / VIEW.h) * 100}%`;
      bubble.style.setProperty("--pin", rankColorOf(people[0]));
      bubble.innerHTML = `${escapeHtml(name)} <b>${people.length}</b>명`;
      bubble.setAttribute("aria-label", `${name} ${people.length}명 목록 보기`);
      bubble.dataset.labels = [...new Set(people.map(rankLabelOf).filter(Boolean))].join(",");
      bubble.addEventListener("click", (event) => {
        event.stopPropagation();
        openSheet({ id: `bundle-${key}`, name, count: people.length, people });
      });
      layer.appendChild(bubble);
      const bx = (cx / VIEW.w) * width * zoom;
      const by = (cy / VIEW.h) * height * zoom;
      const bw = bubble.offsetWidth + 4;
      const bh = bubble.offsetHeight + 4;
      // 묶음은 핀 무리 옆(동쪽 먼저)에 붙여서 핀을 가리지 않게
      const side = (spanX / VIEW.w) * width * zoom / 2 + bw / 2 + 10;
      const spots = [[side, 0], [side, -bh], [side, bh], [-side, 0], [0, -bh * 1.6], [0, bh * 1.6], [0, 0]];
      let chosen = spots[spots.length - 1];
      for (const spot of spots) {
        const tryBox = { l: bx + spot[0] - bw / 2, r: bx + spot[0] + bw / 2, t: by + spot[1] - bh / 2, b: by + spot[1] + bh / 2 };
        const inside = tryBox.l >= 0 && tryBox.r <= width * zoom && tryBox.t >= 0;
        if (inside && !taken.some((other) => boxHit(other, tryBox))) {
          chosen = spot;
          break;
        }
      }
      bubble.style.setProperty("--bx", `${chosen[0]}px`);
      bubble.style.setProperty("--by", `${chosen[1]}px`);
      taken.push({ l: bx + chosen[0] - bw / 2, r: bx + chosen[0] + bw / 2, t: by + chosen[1] - bh / 2, b: by + chosen[1] + bh / 2 });
    });
    const rest = items.filter((item) => !item.fixed && !grouped.has(item.sido));
    const shown = place(rest, taken);
    items.forEach((item) => {
      item.el.classList.toggle("is-crowded", !item.fixed && (grouped.has(item.sido) || !shown[rest.indexOf(item)]));
      if (item.flipped && !grouped.has(item.sido)) {
        item.el.style.setProperty("--nx", `${-item.nx}px`);
      }
    });
    applyFilter();
  }

  /**
   * 방장 이름표를 핀이 없는 쪽(오른쪽 → 왼쪽 → 위 → 아래 → 대각선)에 붙임
   * 같은 동네·옆 동네 친구 핀이 몰려 있으면 오른쪽 고정 자리는 핀에 덮였음
   * 빈 쪽이 없으면 가장 덜 겹치는 쪽. 이름표가 핀 위 층이라 겹쳐도 글자는 보임
   */
  function placeHostLabel(canvas, items, width, height, zoom) {
    const host = items.find((item) => item.el.classList.contains("is-host"));
    if (!host) {
      return;
    }
    const pinBox = (el, r) => {
      const x = (parseFloat(el.style.left) / 100) * width * zoom;
      const y = (parseFloat(el.style.top) / 100) * height * zoom;
      return { l: x - r, r: x + r, t: y - r, b: y + r };
    };
    const pins = [...canvas.querySelectorAll(".cluster-pin")].map((el) => {
      const count = el.querySelectorAll(".cluster-dot").length;
      return pinBox(el, count > 1 ? 8 + Math.min(count, 8) * 1.4 : 8);
    });
    const hx = (parseFloat(host.el.style.left) / 100) * width * zoom;
    const hy = (parseFloat(host.el.style.top) / 100) * height * zoom;
    const w = host.el.offsetWidth + 2;
    const h = host.el.offsetHeight + 2;
    const gap = 13;
    const spots = [
      [gap + w / 2, 0], [-(gap + w / 2), 0], [0, -(gap + h / 2)], [0, gap + h / 2],
      [gap + w / 2, -(gap + h / 2) + 4], [-(gap + w / 2), -(gap + h / 2) + 4],
      [gap + w / 2, gap + h / 2 - 4], [-(gap + w / 2), gap + h / 2 - 4]
    ];
    const boxAt = ([dx, dy]) => ({ l: hx + dx - w / 2, r: hx + dx + w / 2, t: hy + dy - h / 2, b: hy + dy + h / 2 });
    const inside = (box) => box.l >= 0 && box.r <= width * zoom && box.t >= 0 && box.b <= height * zoom;
    const hits = (box) => pins.filter((pin) => boxHit(pin, box)).length;
    let best = spots[0];
    let bestHits = Infinity;
    for (const spot of spots) {
      const box = boxAt(spot);
      if (!inside(box)) {
        continue;
      }
      const n = hits(box);
      if (n < bestHits) {
        best = spot;
        bestHits = n;
      }
      if (n === 0) {
        break;
      }
    }
    host.el.style.setProperty("--nx", `${best[0]}px`);
    host.el.style.setProperty("--ny", `${best[1]}px`);
    host.box = boxAt(best);
  }

  function openExpand(wrap) {
    if (!wrap || !finePointer() || wrap.classList.contains("is-expanded")) {
      return;
    }
    resetZoom(wrap, false);
    expandBackdrop().classList.add("is-open");
    expandCloseBtn().classList.add("is-open");
    wrap.classList.add("is-expanded");
    document.body.classList.add("is-map-expanded");
    fitExpandedMap(wrap);
    requestAnimationFrame(() => {
      fitExpandedMap(wrap);
      resetZoom(wrap, false);
      layoutLabels(wrap);
    });
  }

  function closeExpand(wrap) {
    if (!wrap || !wrap.classList.contains("is-expanded")) {
      return;
    }
    wrap.classList.remove("is-expanded");
    wrap.style.top = "";
    wrap.style.left = "";
    wrap.style.width = "";
    wrap.style.height = "";
    resetZoom(wrap, false);
    if (!document.querySelector(".korea-wrap.is-expanded")) {
      document.body.classList.remove("is-map-expanded");
      const backdrop = document.getElementById("map-expand-backdrop");
      const close = document.getElementById("map-expand-close");
      if (backdrop) {
        backdrop.classList.remove("is-open");
      }
      if (close) {
        close.classList.remove("is-open");
      }
    }
  }

  function collapseMap() {
    document.querySelectorAll(".korea-wrap.is-expanded").forEach(closeExpand);
  }

  function bindMapZoom(wrap) {
    if (!wrap || wrap.dataset.zoomBound) {
      return;
    }
    wrap.dataset.zoomBound = "true";
    const z = zoomState(wrap);
    if (!window.__mapExpandResize) {
      window.__mapExpandResize = true;
      window.addEventListener("resize", () => {
        document.querySelectorAll(".korea-wrap.is-expanded").forEach((el) => {
          resetZoom(el, false);
          fitExpandedMap(el);
        });
      });
    }

    wrap.addEventListener("pointerdown", (event) => {
      z.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (z.pointers.size === 2) {
        const points = [...z.pointers.values()];
        const mid = pointerMid(wrap, points);
        z.pinch = {
          dist: pointerDistance(points) || 1,
          scale: z.scale,
          x: z.x,
          y: z.y,
          cx: mid.x,
          cy: mid.y
        };
        z.suppressClick = true;
        event.preventDefault();
      } else if (z.scale > 1 && event.pointerType === "touch") {
        event.preventDefault();
      }
      if (
        event.pointerType === "touch"
        && z.pointers.size === 1
        && z.scale > 1
        && !event.target.closest(".cluster-pin")
      ) {
        const now = Date.now();
        if (now - z.lastTap < 280) {
          resetZoom(wrap, true);
          z.lastTap = 0;
          z.suppressClick = true;
          event.preventDefault();
        } else {
          z.lastTap = now;
        }
      }
    }, { passive: false });

    wrap.addEventListener("pointermove", (event) => {
      if (!z.pointers.has(event.pointerId)) {
        return;
      }
      if (z.scale === 1 && z.pointers.size < 2) {
        z.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
        return;
      }
      const prev = z.pointers.get(event.pointerId);
      z.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (z.pointers.size === 2 && z.pinch && z.pinch.dist) {
        event.preventDefault();
        const points = [...z.pointers.values()];
        const dist = pointerDistance(points);
        const mid = pointerMid(wrap, points);
        zoomAround(wrap, z.pinch.scale * (dist / z.pinch.dist), mid.x, mid.y);
        z.suppressClick = true;
        return;
      }
      if (z.pointers.size === 1 && z.scale > 1) {
        event.preventDefault();
        z.x += event.clientX - prev.x;
        z.y += event.clientY - prev.y;
        clampZoom(wrap);
        applyZoom(wrap, false);
        if (Math.hypot(event.clientX - prev.x, event.clientY - prev.y) > 2) {
          z.suppressClick = true;
        }
      }
    }, { passive: false });

    const endPointer = (event) => {
      z.pointers.delete(event.pointerId);
      if (z.pointers.size < 2) {
        z.pinch = null;
      }
      if (!z.pointers.size && z.scale < 1.08) {
        resetZoom(wrap, z.scale !== 1);
      }
    };
    wrap.addEventListener("pointerup", endPointer);
    wrap.addEventListener("pointercancel", endPointer);

    wrap.addEventListener("touchstart", (event) => {
      if (event.touches.length < 2) {
        return;
      }
      event.preventDefault();
      wrap.classList.add("is-pinching");
      const first = event.touches[0];
      const second = event.touches[1];
      z.pinch = {
        dist: Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY) || 1,
        scale: z.scale
      };
      z.suppressClick = true;
    }, { passive: false });

    wrap.addEventListener("touchmove", (event) => {
      if (event.touches.length < 2 || !z.pinch) {
        return;
      }
      event.preventDefault();
      const first = event.touches[0];
      const second = event.touches[1];
      const dist = Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY) || 1;
      const mid = wrapPoint(wrap, (first.clientX + second.clientX) / 2, (first.clientY + second.clientY) / 2);
      zoomAround(wrap, z.pinch.scale * (dist / z.pinch.dist), mid.x, mid.y);
      z.suppressClick = true;
    }, { passive: false });

    wrap.addEventListener("touchend", (event) => {
      if (event.touches.length < 2) {
        z.pinch = null;
        wrap.classList.remove("is-pinching");
      }
      if (!event.touches.length && z.scale < 1.08) {
        resetZoom(wrap, z.scale !== 1);
      }
    }, { passive: false });
    wrap.addEventListener("touchcancel", (event) => {
      wrap.classList.remove("is-pinching");
      z.pinch = null;
      if (!event.touches.length && z.scale < 1.08) {
        resetZoom(wrap, z.scale !== 1);
      }
    }, { passive: false });

    ["gesturestart", "gesturechange", "gestureend"].forEach((name) => {
      wrap.addEventListener(name, (event) => event.preventDefault(), { passive: false });
    });

    wrap.addEventListener("click", (event) => {
      if (!z.suppressClick) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      z.suppressClick = false;
    }, true);

    wrap.addEventListener("click", (event) => {
      if (!finePointer() || wrap.classList.contains("is-expanded")) {
        return;
      }
      if (event.target.closest(".cluster-pin, .host-pin, .pin-name, .sido-bubble, .map-expand-btn")) {
        return;
      }
      openExpand(wrap);
    });

    wrap.addEventListener("wheel", (event) => {
      if (!wrap.classList.contains("is-expanded")) {
        return;
      }
      event.preventDefault();
      const p = wrapPoint(wrap, event.clientX, event.clientY);
      zoomAround(wrap, z.scale * (event.deltaY > 0 ? 1 / 1.12 : 1.12), p.x, p.y);
    }, { passive: false });
  }

  function addSparkles(layer) {
    const spots = [
      [18, 12], [72, 10], [88, 28], [12, 42], [64, 36],
      [40, 58], [82, 62], [22, 74], [54, 80], [76, 88],
      [34, 22], [8, 66]
    ];
    spots.forEach(([x, y], index) => {
      const spark = document.createElement("span");
      spark.className = "map-spark";
      spark.style.left = `${x}%`;
      spark.style.top = `${y}%`;
      spark.style.setProperty("--delay", `${index * 0.28}s`);
      layer.appendChild(spark);
    });
  }

  function bindUi() {
    const stats = document.getElementById("map-stats");
    if (stats && !stats.dataset.bound) {
      stats.dataset.bound = "true";
      stats.addEventListener("click", (event) => {
        const button = event.target.closest(".map-stat");
        if (!button || !stats.contains(button)) {
          return;
        }
        const key = button.dataset.filter || "";
        activeFilter = activeFilter === key ? "" : key;
        applyFilter();
      });
    }
    const sheet = document.getElementById("map-sheet");
    if (!sheet || sheet.dataset.bound) {
      return;
    }
    sheet.dataset.bound = "true";
    document.getElementById("map-sheet-close").addEventListener("click", closeSheet);
    document.getElementById("map-sheet-backdrop").addEventListener("click", closeSheet);
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") {
        return;
      }
      if (sheet.classList.contains("is-open")) {
        closeSheet();
        return;
      }
      collapseMap();
    });
  }

  function applyFilter() {
    document.querySelectorAll("#map-stats .map-stat").forEach((button) => {
      button.classList.toggle("is-on", !!activeFilter && button.dataset.filter === activeFilter);
    });
    document.querySelectorAll(".korea-canvas").forEach((canvas) => {
      canvas.classList.toggle("is-filtered", !!activeFilter);
    });
    document.querySelectorAll(".cluster-pin").forEach((pin) => {
      const labels = (pin.dataset.labels || "").split(",").filter(Boolean);
      const on = !activeFilter || labels.includes(activeFilter);
      pin.classList.toggle("is-dim", !on);
      pin.classList.toggle("is-hot", !!activeFilter && on);
    });
    document.querySelectorAll(".sido-bubble").forEach((el) => {
      const labels = (el.dataset.labels || "").split(",").filter(Boolean);
      el.classList.toggle("is-dim", !!activeFilter && !labels.includes(activeFilter));
    });
    document.querySelectorAll(".pin-name[data-labels]").forEach((el) => {
      const labels = (el.dataset.labels || "").split(",").filter(Boolean);
      const on = !activeFilter || labels.includes(activeFilter);
      el.classList.toggle("is-dim", !on);
    });
    document.querySelectorAll("#map-rank li").forEach((item) => {
      item.hidden = !!activeFilter && item.dataset.label !== activeFilter;
    });
    const rank = document.getElementById("map-rank");
    if (rank) {
      rank.classList.toggle("is-open", !!activeFilter || rank.dataset.opened === "1");
      const more = rank.parentElement?.querySelector(".map-rank-more");
      if (more) {
        more.hidden = !!activeFilter;
      }
    }
  }

  function openSheet(cluster) {
    clearOpenCluster();
    if (cluster.count > 1) {
      document.querySelectorAll(`[data-cluster-id="${cluster.id}"]`).forEach((el) => {
        el.classList.add("is-open");
      });
    }
    const sheet = document.getElementById("map-sheet");
    const list = document.getElementById("map-sheet-list");
    const visible = activeFilter
      ? cluster.people.filter((person) => rankLabelOf(person) === activeFilter)
      : cluster.people;
    const named = visible.filter((person) => person.named);
    const extra = visible.length - named.length;
    document.getElementById("map-sheet-title").textContent = cluster.name;
    document.getElementById("map-sheet-count").textContent = `${visible.length}명`;
    list.innerHTML = named.map((person) => MapApp.sheetRowHtml(person, hostName, !!onDeletePerson)).join("")
      + (extra > 0 ? `<li class="is-extra"><span>그 외 ${extra}명</span></li>` : "");
    list.querySelectorAll(".map-sheet-remove").forEach((button) => {
      button.addEventListener("click", () => onDeletePerson(Number(button.dataset.id)));
    });
    sheet.hidden = false;
    requestAnimationFrame(() => sheet.classList.add("is-open"));
    document.body.classList.add("is-sheet-open");
  }

  function closeSheet() {
    clearOpenCluster();
    const sheet = document.getElementById("map-sheet");
    if (!sheet) {
      return;
    }
    sheet.classList.remove("is-open");
    document.body.classList.remove("is-sheet-open");
    window.setTimeout(() => {
      if (!sheet.classList.contains("is-open")) {
        sheet.hidden = true;
      }
    }, 280);
  }

  function clearOpenCluster() {
    document.querySelectorAll(".cluster-pin.is-open, .pin-name.is-open").forEach((el) => {
      el.classList.remove("is-open");
    });
  }

  function escapeHtml(value) {
    return MapApp.escapeHtml(value);
  }

  function sleep(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  /**
   * 합류한 사람의 핀이 지도에 떨어지는 연출. 지도를 다시 그리지 않고 지금 그려진 판 위에서만 움직임
   * 1. 내 동네 쪽으로 기울이며 당김 2. 핀이 위에서 떨어져 튐 3. 동네가 색으로 번짐 4. 안내 띠 5. 원래 자리로
   * 위치는 paint 와 같은 계산(buildClusters·separateClusters)이라 다시 그려도 핀이 안 튐
   */
  async function dropPin(options) {
    const wrap = document.getElementById(options.wrapId || "korea-wrap");
    const svg = wrap ? wrap.querySelector("svg.korea-map") : null;
    const tilt = wrap ? wrap.querySelector(".korea-tilt") : null;
    const person = options.person;
    if (!svg || !tilt || !person || prefersReducedMotion()) {
      return;
    }
    collapseMap();
    resetZoom(wrap, false);
    landCache = new Map();
    const hostPoint = pinPoint(svg, options.host.sidoCode, options.host.sigunguCode);
    const clusters = buildClusters(svg, options.people || [], []);
    separateClusters(svg, clusters, hostPoint);
    const mine = clusters.find((cluster) => cluster.people.some((item) => item.name === person.name));
    const point = mine ? [mine.x, mine.y] : pinPoint(svg, person.sidoCode, person.sigunguCode);
    const color = MapApp.rankMeta(person).color || "#ff2d95";
    const left = `${(point[0] / VIEW.w) * 100}%`;
    const top = `${(point[1] / VIEW.h) * 100}%`;

    // 1.
    tilt.style.transformOrigin = `${left} ${top}`;
    wrap.classList.add("is-dropping");
    await sleep(700);

    // 2.
    const layer = wrap.querySelector(".cluster-layer");
    const nameLayer = wrap.querySelector(".pin-name-layer");
    const pin = document.createElement("span");
    pin.className = "drop-pin";
    pin.style.left = left;
    pin.style.top = top;
    pin.style.setProperty("--pin", color);
    pin.innerHTML = `<i class="drop-pin-shadow"></i><i class="drop-pin-ripple"></i><b class="drop-pin-head"></b>`;
    layer?.appendChild(pin);
    await sleep(620);

    // 3.
    const land = sidoPath(svg, person.sigunguCode) || sidoPath(svg, person.sidoCode);
    if (land && !land.classList.contains("is-home")) {
      land.classList.add("is-filled", "is-fresh-land");
      land.style.fill = color;
      land.style.stroke = mixHex(color, "#3a2416", 0.28);
      land.parentNode.appendChild(land);
    }
    nameLayer?.appendChild(createPinName(point[0], point[1], clipNick(person.name), "is-fresh is-drop", null, "", 15, 0));

    // 4.
    if (options.banner) {
      const banner = document.createElement("div");
      banner.className = "drop-banner";
      banner.setAttribute("role", "status");
      banner.innerHTML = `<strong>${escapeHtml(options.banner.title)}</strong>${options.banner.sub ? `<span>${escapeHtml(options.banner.sub)}</span>` : ""}`;
      banner.addEventListener("animationend", (event) => {
        if (event.animationName === "drop-banner-out") {
          banner.remove();
        }
      });
      wrap.appendChild(banner);
    }
    await sleep(1300);

    // 5.
    wrap.classList.remove("is-dropping");
    await sleep(560);
  }

  window.MapBoard = { paint, bindUi, closeSheet, collapseMap, escapeHtml, dropPin };
})();
