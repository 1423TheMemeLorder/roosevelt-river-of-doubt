/*
  Roosevelt - The River of Doubt (1902-1914)
  Animated, source-aware 1914 historical expedition atlas.
*/

(() => {
  'use strict';

  const {
    SOURCES,
    TYPE_META,
    PHASE_COLORS,
    EVENTS,
    ROUTE_VIA,
    AUXILIARY_BRANCHES,
    HISTORIC_COUNTRY_LABELS,
    HISTORIC_LABELS,
    RIVER_HYDROLOGY,
    PEOPLE,
    LANDMARKS,
    LANDMARK_COLORS,
    REGIONS,
    SAIL_EVENTS,
    RAPID_EVENTS,
    FEVER_EVENTS,
    DEATH_EVENTS,
    RENAMING_EVENTS
  } = window.ATLAS_DATA;

  const REGION_DB_NAME = "roosevelt-river-of-doubt";
  const REGION_DB_STORE = "atlas-settings";
  const REGION_DB_KEY = "expedition-region-colors";
  const REGION_LOCAL_KEY = "roosevelt.regionColors.v1";
  const HEX_COLOR = /^#[0-9a-f]{6}$/i;
  const PROCLAMATION_ANIMATION_MS = 3400;
  const PLAY_SVG = '<svg aria-hidden="true" viewBox="0 0 16 16"><polygon points="4,2 14,8 4,14" fill="currentColor"/></svg>';
  const PAUSE_SVG = '<svg aria-hidden="true" viewBox="0 0 16 16"><rect x="3" y="2" width="3.5" height="12" fill="currentColor"/><rect x="9.5" y="2" width="3.5" height="12" fill="currentColor"/></svg>';

  let currentIndex = 0;
  let playing = false;
  let playTimer = null;
  let animationFrame = null;
  let specialEffectTimer = null;
  let followRoute = true;
  let detailsDismissed = false;
  let activeTypes = new Set(Object.keys(TYPE_META));
  let showCamps = true;
  let showAuxBranches = true;
  let showHistoricBorders = true;
  let markers = [];
  let landmarkMarkers = [];
  let landmarkMarkerByName = new Map();
  let selectedRegionId = "river-of-doubt";
  let regionColors = Object.fromEntries(REGIONS.map(r => [r.id, r.color]));
  let regionLayers = new Map();
  let regionsVisible = false;
  let regionSaveTimer = null;
  let regionDbPromise = null;
  let searchActiveIndex = -1;

  // Map setup
  const map = L.map("map", {
    zoomControl: false,
    minZoom: 2,
    worldCopyJump: true,
    renderer: L.svg({ padding: 0.5 })
  }).setView([-10.5, -59.5], 4);

  map.createPane("historicBordersPane");
  map.getPane("historicBordersPane").style.zIndex = 240;
  map.createPane("historicalRegions");
  map.getPane("historicalRegions").style.zIndex = 260;
  L.control.zoom({ position: "topright" }).addTo(map);

  // Label-free borderless relief tiles for true 1914 cartography (no 2026 cities or borders)
  const historicRelief = L.tileLayer(
    "https://services.arcgisonline.com/ArcGIS/rest/services/World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}",
    { maxZoom: 13, attribution: "Relief &copy; Esri - 1914 Borders: historical-basemaps" }
  );
  const historicTerrain = L.tileLayer(
    "https://services.arcgisonline.com/ArcGIS/rest/services/World_Terrain_Base/MapServer/tile/{z}/{y}/{x}",
    { maxZoom: 13, attribution: "Terrain &copy; Esri - 1914 Borders: historical-basemaps" }
  );
  const imagery = L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    { maxZoom: 19, attribution: "Tiles &copy; Esri - World Imagery" }
  );
  const modernRef = L.tileLayer(
    "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    { maxZoom: 19, attribution: "&copy; OpenStreetMap contributors" }
  );

  historicRelief.addTo(map);
  map.getPane("tilePane").classList.add("is-historic-base");

  L.control.layers(
    {
      "1914 Historic Relief": historicRelief,
      "1914 Parchment Terrain": historicTerrain,
      "Canopy Satellite": imagery,
      "Modern Reference": modernRef
    },
    null,
    { position: "topright" }
  ).addTo(map);

  map.on("baselayerchange", (ev) => {
    const isHistoric = ev.layer === historicRelief || ev.layer === historicTerrain;
    map.getPane("tilePane").classList.toggle("is-historic-base", isHistoric);
  });

  // 1914 Historical Borders & State Labels Layer (clean solid ink, no criss-crossing dashed clutter)
  const historicBordersGroup = L.layerGroup().addTo(map);
  if (window.WORLD_1914_GEOJSON) {
    L.geoJSON(window.WORLD_1914_GEOJSON, {
      pane: "historicBordersPane",
      interactive: false,
      style: () => ({
        color: "#8a7554",
        weight: 0.95,
        opacity: 0.44,
        fillColor: "#e6d8bc",
        fillOpacity: 0.03
      })
    }).addTo(historicBordersGroup);
  }

  const historicLabelMarkers = [];
  HISTORIC_COUNTRY_LABELS.forEach(lbl => {
    const m = L.marker([lbl.lat, lbl.lng], {
      icon: L.divIcon({ className: "sr-only", iconSize: [1, 1] }),
      interactive: false
    });
    m.bindTooltip(lbl.text, {
      permanent: true,
      direction: "center",
      className: lbl.cls,
      opacity: 0.92
    });
    m.addTo(historicBordersGroup);
  });

  HISTORIC_LABELS.forEach(lbl => {
    const m = L.marker([lbl.lat, lbl.lng], {
      icon: L.divIcon({ className: "sr-only", iconSize: [1, 1] }),
      interactive: false
    });
    m.bindTooltip(lbl.text, {
      permanent: true,
      direction: "center",
      className: lbl.cls,
      opacity: 0.95
    });
    m.addTo(historicBordersGroup);
    historicLabelMarkers.push(m);
  });

  // Subtle Amazon & Paraguay river hydrology lines for wild river-basin context
  const hydrologyGroup = L.layerGroup().addTo(map);
  RIVER_HYDROLOGY.forEach(river => {
    L.polyline(river.points, {
      pane: "historicBordersPane",
      color: "#3d7a68",
      weight: river.name.includes("Amazonas") ? 2.0 : 1.2,
      opacity: 0.36,
      smoothFactor: 1.5,
      interactive: false
    }).addTo(hydrologyGroup);
  });

  const regionLayerGroup = L.layerGroup();
  const landmarkLayerGroup = L.layerGroup().addTo(map);
  const effectsLayer = L.layerGroup().addTo(map);

  // Route segments & animation geometry
  const eventCoords = EVENTS.map(e => [e.lat, e.lng]);
  const routeSegments = EVENTS.map((event, index) =>
    index === 0
      ? [eventCoords[0]]
      : [eventCoords[index - 1], ...(ROUTE_VIA[event.title] || []), eventCoords[index]]
  );

  function flattenRoute(segments) {
    return segments.flatMap((seg, i) => (i === 0 ? seg : seg.slice(1)));
  }
  function routeThrough(idx) {
    return flattenRoute(routeSegments.slice(0, idx + 1));
  }
  function routeFrom(idx) {
    const future = flattenRoute(routeSegments.slice(idx + 1));
    return future.length ? [eventCoords[idx], ...future.slice(1)] : [eventCoords[idx]];
  }

  const routeCoords = flattenRoute(routeSegments);
  const routeGeometry = { smoothFactor: 0, lineCap: "round", lineJoin: "round", interactive: false };
  const routeBase = L.polyline(routeCoords, {
    ...routeGeometry,
    color: "#3e4b38",
    opacity: 0.62,
    weight: 2.4,
    className: "route-base"
  }).addTo(map);
  const routeFuture = L.polyline(routeFrom(0), {
    ...routeGeometry,
    color: "#5b4426",
    opacity: 0.56,
    weight: 2.8,
    dashArray: "1 9",
    className: "route-future explorer-dots-future"
  }).addTo(map);
  const routePast = L.polyline(routeThrough(0), {
    ...routeGeometry,
    color: "#c83b2b",
    opacity: 0.96,
    weight: 4.5,
    dashArray: "1 11",
    className: "route-progress explorer-dots-past"
  }).addTo(map);

  // Auxiliary branches (Fiala/Laurindo Papagaio-Tapajós & Miller/Amílcar Gy-Paraná)
  const auxBranchGroup = L.layerGroup().addTo(map);
  AUXILIARY_BRANCHES.forEach(branch => {
    L.polyline(branch.points, {
      smoothFactor: 0,
      lineCap: "round",
      color: branch.color,
      opacity: 0.62,
      weight: 2.0,
      dashArray: "1 8"
    }).bindTooltip(branch.label, { sticky: true }).addTo(auxBranchGroup);
  });

  // Subtle emerald-amber highlight along the uncharted River of Doubt corridor
  const doubtStartIdx = EVENTS.findIndex(e => e.id === "passo-da-duvida-1914");
  const doubtEndIdx = EVENTS.findIndex(e => e.id === "aripuana-1914");
  const doubtCoords = flattenRoute(routeSegments.slice(doubtStartIdx, doubtEndIdx + 1));
  L.polyline(doubtCoords, {
    smoothFactor: 0,
    color: "#1b7855",
    opacity: 0.34,
    weight: 10,
    interactive: false
  }).addTo(map);

  function markerIcon(event, active = false) {
    const meta = TYPE_META[event.type];
    return L.divIcon({
      className: `campaign-marker ${active ? "is-active" : ""}`,
      html: `<div class="marker-core" style="--marker-color:${meta.color}">${meta.icon}</div>`,
      iconSize: active ? [40, 40] : [22, 22],
      iconAnchor: active ? [20, 20] : [11, 11]
    });
  }

  EVENTS.forEach((event, index) => {
    const marker = L.marker([event.lat, event.lng], {
      icon: markerIcon(event, index === 0),
      riseOnHover: true,
      keyboard: true
    });
    marker.on("click", () => selectEvent(index, true, false, true));
    marker.bindTooltip(`<b>${escapeHTML(event.title)}</b><br>${escapeHTML(event.date)}`, {
      direction: "top",
      offset: [0, -10],
      opacity: 0.94
    });
    marker.addTo(map);
    markers.push(marker);
  });

  const routeDotMarker = L.marker(routeCoords[0], {
    icon: L.divIcon({
      className: "route-dot-marker",
      html: '<div class="route-dot"></div>',
      iconSize: [24, 24],
      iconAnchor: [12, 12]
    }),
    zIndexOffset: 1000,
    interactive: false,
    keyboard: false
  }).addTo(map);

  function updateRouteDotIcon(isSailing) {
    const boatSVG = `<svg viewBox="0 0 24 24" fill="none" stroke="#08120c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 16h18l-2-5-7-4-7 4z" fill="#08120c" fill-opacity="0.15"/><path d="M12 7V3"/><path d="M9 6l3-3 3 3"/><path d="M2 20c2-1.8 4-1.8 6 0s4 1.8 6 0 4-1.8 6 0" stroke="#1b6b63" stroke-width="1.8"/></svg>`;
    const html = isSailing ? `<div class="route-dot is-sailing">${boatSVG}</div>` : '<div class="route-dot"></div>';
    routeDotMarker.setIcon(L.divIcon({
      className: "route-dot-marker",
      html,
      iconSize: [24, 24],
      iconAnchor: [12, 12]
    }));
  }

  // DOM elements
  const els = {
    eventList: document.querySelector("#eventList"),
    eventCard: document.querySelector("#eventCard"),
    cardKicker: document.querySelector("#cardKicker"),
    cardTitle: document.querySelector("#cardTitle"),
    cardPlace: document.querySelector("#cardPlace"),
    cardTags: document.querySelector("#cardTags"),
    cardPhotoWrap: document.querySelector("#cardPhotoWrap"),
    cardPhoto: document.querySelector("#cardPhoto"),
    cardPhotoCaption: document.querySelector("#cardPhotoCaption"),
    cardSummary: document.querySelector("#cardSummary"),
    decisionGrid: document.querySelector("#decisionGrid"),
    confidenceNote: document.querySelector("#confidenceNote"),
    eventPosition: document.querySelector("#eventPosition"),
    playbackDate: document.querySelector("#playbackDate"),
    playbackTitle: document.querySelector("#playbackTitle"),
    range: document.querySelector("#timelineRange"),
    playButton: document.querySelector("#playButton"),
    playIcon: document.querySelector("#playIcon"),
    speed: document.querySelector("#speedSelect"),
    followButton: document.querySelector("#followButton"),
    search: document.querySelector("#searchInput"),
    searchShell: document.querySelector("#searchShell"),
    searchResults: document.querySelector("#searchResults"),
    camps: document.querySelector("#campsToggle"),
    auxToggle: document.querySelector("#auxRouteToggle"),
    historicBordersToggle: document.querySelector("#historicBordersToggle"),
    filters: document.querySelector("#typeFilters"),
    workspace: document.querySelector("#workspace"),
    sidebarToggle: document.querySelector("#sidebarToggle"),
    legendToggle: document.querySelector("#legendToggle"),
    mapLegend: document.querySelector("#mapLegend"),
    legendClose: document.querySelector("#legendClose"),
    regionsButton: document.querySelector("#regionsButton"),
    regionPanel: document.querySelector("#regionPanel"),
    regionPanelClose: document.querySelector("#regionPanelClose"),
    regionsToggle: document.querySelector("#regionsToggle"),
    regionSelect: document.querySelector("#regionSelect"),
    regionColor: document.querySelector("#regionColor"),
    regionColorValue: document.querySelector("#regionColorValue"),
    regionDescription: document.querySelector("#regionDescription"),
    regionSaveStatus: document.querySelector("#regionSaveStatus"),
    regionColorFile: document.querySelector("#regionColorFile"),
    personDialog: document.querySelector("#personDialog"),
    personPhoto: document.querySelector("#personPhoto"),
    personPhotoCaption: document.querySelector("#personPhotoCaption"),
    personMonogram: document.querySelector("#personMonogram"),
    personName: document.querySelector("#personName"),
    personMeta: document.querySelector("#personMeta"),
    personAliases: document.querySelector("#personAliases"),
    personSummary: document.querySelector("#personSummary"),
    personConnection: document.querySelector("#personConnection"),
    personEpisodeList: document.querySelector("#personEpisodeList"),
    personSourceList: document.querySelector("#personSourceList"),
    telemetryPhase: document.querySelector("#telemetryPhase"),
    telemetryHealth: document.querySelector("#telemetryHealth"),
    telemetryTransport: document.querySelector("#telemetryTransport"),
    photoLightbox: document.querySelector("#photoLightbox"),
    lightboxImg: document.querySelector("#lightboxImg"),
    lightboxCaption: document.querySelector("#lightboxCaption")
  };

  function highResPhotoUrl(src) {
    if (!src) return "";
    return src.replace(/\/(\d+)px-([^/]+)$/, (match, width, file) =>
      Number(width) < 1200 ? `/1200px-${file}` : match
    );
  }

  function openLightbox(src, caption = "") {
    if (!src || !els.photoLightbox) return;
    const hiRes = highResPhotoUrl(src);
    els.lightboxImg.onerror = () => {
      if (els.lightboxImg.src !== src) {
        els.lightboxImg.src = src;
      }
    };
    els.lightboxImg.src = hiRes;
    els.lightboxImg.alt = caption || "Historical expedition photograph";
    els.lightboxCaption.textContent = caption || "";
    els.lightboxCaption.hidden = !caption;
    if (!els.photoLightbox.open) els.photoLightbox.showModal();
  }

  // Landmarks
  function buildLandmarks() {
    const groups = new Map();
    LANDMARKS.forEach(lm => {
      const key = `${lm.lat.toFixed(3)},${lm.lng.toFixed(3)}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(lm);
    });

    groups.forEach(group => {
      const { lat, lng } = group[0];
      const visualSite = group[0];
      const color = LANDMARK_COLORS[visualSite.kind] || "#f4cf7e";
      const marker = L.circleMarker([lat, lng], {
        radius: 5.5,
        color,
        fillColor: color,
        fillOpacity: 0.9,
        weight: 1.7,
        opacity: 0.95,
        bubblingMouseEvents: false
      });
      const popup = group
        .map(lm => {
          const caption = lm.imageCaption || `${lm.name} (${lm.kind})`;
          const photoHtml = lm.image
            ? `<button type="button" class="landmark-popup-photo-wrap" data-lightbox-src="${escapeHTML(lm.image)}" data-lightbox-caption="${escapeHTML(caption)}" aria-label="Enlarge ${escapeHTML(lm.name)} photograph"><img class="landmark-popup-photo" src="${escapeHTML(lm.image)}" alt="${escapeHTML(lm.name)}" loading="lazy" /><span class="photo-zoom-hint" aria-hidden="true">Enlarge</span></button>`
            : "";
          return `<div class="landmark-popup-row"><span class="landmark-popup-kind">${escapeHTML(lm.kind)}</span><strong>${escapeHTML(lm.name)}</strong>${photoHtml}</div>`;
        })
        .join("");
      const names = group.map(lm => lm.name).join(" / ");
      marker.bindPopup(`<div class="landmark-popup-group">${popup}</div>`, {
        closeButton: false,
        offset: [0, -5],
        maxWidth: 260,
        className: "custom-landmark-popup"
      });
      marker.bindTooltip(escapeHTML(names), {
        permanent: true,
        direction: "right",
        offset: [14, 0],
        className: "landmark-map-label",
        opacity: 0.95
      });
      marker.addTo(landmarkLayerGroup);
      landmarkMarkers.push(marker);
      group.forEach(lm => landmarkMarkerByName.set(lm.name, marker));
    });
    updateLandmarkLabelVisibility();
    map.on("zoomend", updateLandmarkLabelVisibility);
  }

  function updateLandmarkLabelVisibility() {
    const z = map.getZoom();
    map.getContainer().classList.toggle("landmark-labels-visible", z >= 6.0);
    map.getContainer().classList.toggle("historic-subcountries-visible", z >= 3.8);
    map.getContainer().classList.toggle("historic-labels-visible", z >= 4.2);
    map.getContainer().classList.toggle("region-labels-visible", z >= 4.5 || !els.regionPanel.hidden);
  }

  // Optional Region Highlight Zones (Off by default; user-customizable)
  function cleanRegionColors(candidate) {
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) return {};
    const knownIds = new Set(REGIONS.map(r => r.id));
    return Object.fromEntries(
      Object.entries(candidate)
        .filter(([id, color]) => knownIds.has(id) && typeof color === "string" && HEX_COLOR.test(color))
        .map(([id, color]) => [id, color.toUpperCase()])
    );
  }

  function setRegionSaveStatus(message, isError = false) {
    els.regionSaveStatus.textContent = message;
    els.regionSaveStatus.classList.toggle("is-error", isError);
  }

  function openRegionDatabase() {
    if (regionDbPromise) return regionDbPromise;
    regionDbPromise = new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) { reject(new Error("IndexedDB unavailable")); return; }
      const req = indexedDB.open(REGION_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(REGION_DB_STORE)) {
          db.createObjectStore(REGION_DB_STORE, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error("Database open error"));
    });
    return regionDbPromise;
  }

  async function readDatabaseRegionColors() {
    const db = await openRegionDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(REGION_DB_STORE, "readonly");
      const req = tx.objectStore(REGION_DB_STORE).get(REGION_DB_KEY);
      req.onsuccess = () => resolve(cleanRegionColors(req.result?.colors));
      req.onerror = () => reject(req.error || new Error("Read failed"));
    });
  }

  async function writeDatabaseRegionColors() {
    const db = await openRegionDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(REGION_DB_STORE, "readwrite");
      tx.objectStore(REGION_DB_STORE).put({
        id: REGION_DB_KEY,
        schemaVersion: 1,
        colors: { ...regionColors },
        updatedAt: new Date().toISOString()
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error("Save failed"));
    });
  }

  async function readBundledRegionColors() {
    if (!/^https?:$/.test(location.protocol)) return {};
    try {
      const res = await fetch("region-colors.json", { cache: "no-store" });
      if (!res.ok) return {};
      const payload = await res.json();
      return cleanRegionColors(payload.regionColors || payload.colors || payload);
    } catch (_) {
      return {};
    }
  }

  function readLocalRegionColors() {
    try { return cleanRegionColors(JSON.parse(localStorage.getItem(REGION_LOCAL_KEY) || "{}")); }
    catch (_) { return {}; }
  }

  async function persistRegionColors() {
    let localSaved = false;
    let dbSaved = false;
    try { localStorage.setItem(REGION_LOCAL_KEY, JSON.stringify(regionColors)); localSaved = true; } catch (_) {}
    try { await writeDatabaseRegionColors(); dbSaved = true; } catch (_) {}
    if (dbSaved || localSaved) {
      const time = new Intl.DateTimeFormat([], { hour: "2-digit", minute: "2-digit" }).format(new Date());
      setRegionSaveStatus(`${dbSaved ? "Saved to local database" : "Saved to browser storage"} - ${time}`);
    } else {
      setRegionSaveStatus("Automatic saving blocked. Export a colour file to keep edits.", true);
    }
  }

  function scheduleRegionSave() {
    clearTimeout(regionSaveTimer);
    setRegionSaveStatus("Saving colours...");
    regionSaveTimer = setTimeout(persistRegionColors, 180);
  }

  function regionById(id) { return REGIONS.find(r => r.id === id); }

  function applyRegionStyle(id) {
    const layer = regionLayers.get(id);
    if (!layer) return;
    const selected = id === selectedRegionId;
    layer.setStyle({
      color: selected ? "#f4cf7e" : regionColors[id],
      fillColor: regionColors[id],
      fillOpacity: selected ? 0.24 : 0.14,
      opacity: selected ? 0.92 : 0.65,
      weight: selected ? 2.2 : 1.2
    });
    const path = layer.getElement();
    if (path) path.classList.toggle("is-selected", selected);
    const tooltip = layer.getTooltip()?.getElement();
    if (tooltip) tooltip.classList.toggle("is-selected", selected);
  }

  function applyAllRegionStyles() { REGIONS.forEach(r => applyRegionStyle(r.id)); }

  function showRegionPanel(show = true) {
    els.regionPanel.hidden = !show;
    els.regionsButton.setAttribute("aria-expanded", String(show));
    if (show && !regionsVisible) {
      setRegionsVisible(true);
    }
    updateLandmarkLabelVisibility();
    if (show) requestAnimationFrame(() => els.regionSelect.focus({ preventScroll: true }));
  }

  function selectRegion(id, openPanel = false) {
    const region = regionById(id);
    if (!region) return;
    selectedRegionId = id;
    els.regionSelect.value = id;
    els.regionColor.value = regionColors[id];
    els.regionColorValue.value = regionColors[id].toUpperCase();
    els.regionDescription.textContent = region.description;
    applyAllRegionStyles();
    if (openPanel) showRegionPanel(true);
  }

  function buildRegions() {
    els.regionSelect.innerHTML = REGIONS.map(r => `<option value="${r.id}">${escapeHTML(r.name)}</option>`).join("");
    REGIONS.forEach(region => {
      const polygon = L.polygon(region.points, {
        pane: "historicalRegions",
        className: "historical-region",
        interactive: true,
        smoothFactor: 1.25,
        bubblingMouseEvents: false
      });
      polygon.bindTooltip(region.name, { permanent: true, direction: "center", className: "region-label", opacity: 1 });
      polygon.on("click", () => selectRegion(region.id, true));
      polygon.addTo(regionLayerGroup);
      regionLayers.set(region.id, polygon);
    });
    selectRegion(selectedRegionId);
  }

  function setRegionsVisible(visible) {
    regionsVisible = visible;
    els.regionsToggle.checked = visible;
    if (visible && !map.hasLayer(regionLayerGroup)) regionLayerGroup.addTo(map);
    if (!visible && map.hasLayer(regionLayerGroup)) map.removeLayer(regionLayerGroup);
    if (visible) requestAnimationFrame(applyAllRegionStyles);
  }

  async function loadRegionColors() {
    const defaults = Object.fromEntries(REGIONS.map(r => [r.id, r.color]));
    const bundled = await readBundledRegionColors();
    const local = readLocalRegionColors();
    let database = {};
    try { database = await readDatabaseRegionColors(); } catch (_) {}
    regionColors = { ...defaults, ...bundled, ...local, ...database };
    applyAllRegionStyles();
    selectRegion(selectedRegionId);
    const hasSaved = Object.keys(database).length || Object.keys(local).length;
    setRegionSaveStatus(hasSaved ? "Saved region colours restored." : "Region zones hidden by default. Check box above to display.");
  }

  function exportRegionColors() {
    const payload = {
      schemaVersion: 1,
      atlas: "Roosevelt - The River of Doubt",
      updatedAt: new Date().toISOString(),
      regionColors: Object.fromEntries(REGIONS.map(r => [r.id, regionColors[r.id]]))
    };
    const blob = new Blob([`${JSON.stringify(payload, null, 2)}\n`], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "roosevelt-region-colors.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setRegionSaveStatus("Colour file exported as backup.");
  }

  async function importRegionColorFile(file) {
    if (!file) return;
    try {
      const payload = JSON.parse(await file.text());
      const imported = cleanRegionColors(payload.regionColors || payload.colors || payload);
      if (!Object.keys(imported).length) throw new Error("No valid region colours found");
      regionColors = { ...Object.fromEntries(REGIONS.map(r => [r.id, r.color])), ...imported };
      applyAllRegionStyles();
      selectRegion(selectedRegionId);
      await persistRegionColors();
      setRegionSaveStatus(`${Object.keys(imported).length} region colours imported and saved.`);
    } catch (err) {
      setRegionSaveStatus(`Import failed: ${err.message}`, true);
    } finally {
      els.regionColorFile.value = "";
    }
  }

  // Distance calculation
  function haversine(a, b) {
    const R = 6371;
    const rad = v => (v * Math.PI) / 180;
    const dLat = rad(b[0] - a[0]);
    const dLng = rad(b[1] - a[1]);
    const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
  }
  const schematicKm = routeCoords.slice(1).reduce((sum, p, i) => sum + haversine(routeCoords[i], p), 0);
  document.querySelector("#eventCount").textContent = EVENTS.length;
  const distEl = document.querySelector("#distanceEstimate");
  if (distEl) distEl.textContent = `${Math.round(schematicKm / 1000)}k`;
  els.range.max = EVENTS.length - 1;

  // Utilities & Search
  function escapeHTML(value) {
    return String(value).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
  }

  function normalizeSearch(value) {
    return String(value || "")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().replace(/'/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  }

  function matchScore(searchText, query) {
    const text = normalizeSearch(searchText);
    const nq = normalizeSearch(query);
    if (!nq) return -1;
    const tokens = nq.split(/\s+/).filter(Boolean);
    if (!tokens.every(t => text.includes(t))) return -1;
    if (text === nq) return 120;
    if (text.startsWith(nq)) return 90;
    if (text.includes(nq)) return 70;
    return 40 + tokens.reduce((s, t) => s + (text.split(" ").some(w => w.startsWith(t)) ? 5 : 1), 0);
  }

  function personSearchScore(person, query) {
    const pScore = matchScore(person.name, query);
    const aScore = Math.max(-1, ...person.aliases.map(a => matchScore(a, query)));
    const cScore = matchScore(`${person.role} ${person.summary} ${person.connection}`, query);
    return Math.max(pScore, aScore > -1 ? aScore - 4 : -1, cScore > -1 ? cScore - 30 : -1);
  }

  function eventSearchScore(event, query) {
    const tScore = matchScore(event.title, query);
    const cScore = matchScore(
      `${event.title} ${event.place} ${event.date} ${event.phase} ${event.summary} ${event.decision} ${event.outcome} ${event.medicalNote} ${event.politicalNote} ${event.camp}`,
      query
    );
    return Math.max(tScore, cScore > -1 ? cScore - 20 : -1);
  }

  function personInitials(name) {
    const words = name.replace(/\b(the|of|de|da|do|Col\.|Lt\.|Dr\.|Sgt\.|Capt\.|Father)\b/gi, "").trim().split(/\s+/);
    return `${words[0]?.[0] || ""}${words.length > 1 ? words.at(-1)[0] : ""}`.toUpperCase();
  }

  function closeSearchResults() {
    els.searchResults.hidden = true;
    els.search.setAttribute("aria-expanded", "false");
    els.search.removeAttribute("aria-activedescendant");
    searchActiveIndex = -1;
  }

  function searchResultButtons() {
    return [...els.searchResults.querySelectorAll(".search-result")];
  }

  function setActiveSearchResult(index) {
    const buttons = searchResultButtons();
    if (!buttons.length) { searchActiveIndex = -1; return; }
    searchActiveIndex = (index + buttons.length) % buttons.length;
    buttons.forEach((btn, idx) => {
      const active = idx === searchActiveIndex;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    const activeBtn = buttons[searchActiveIndex];
    els.search.setAttribute("aria-activedescendant", activeBtn.id);
    activeBtn.scrollIntoView({ block: "nearest" });
  }

  function renderSearchResults() {
    const query = els.search.value.trim();
    if (normalizeSearch(query).length < 2) { closeSearchResults(); return; }

    const people = PEOPLE.map(person => ({ person, score: personSearchScore(person, query) }))
      .filter(r => r.score >= 0).sort((a, b) => b.score - a.score || a.person.name.localeCompare(b.person.name)).slice(0, 7);
    const episodes = EVENTS.map((event, index) => ({ event, index, score: eventSearchScore(event, query) }))
      .filter(r => r.score >= 0).sort((a, b) => b.score - a.score || a.index - b.index).slice(0, 8);
    const landmarks = LANDMARKS.map(landmark => ({ landmark, score: matchScore(landmark.name, query) }))
      .filter(r => r.score >= 0).sort((a, b) => b.score - a.score || a.landmark.name.localeCompare(b.landmark.name)).slice(0, 7);

    if (!people.length && !episodes.length && !landmarks.length) {
      els.searchResults.innerHTML = `<p class="search-result-empty">No people, episodes, or sites match <b>"${escapeHTML(query)}"</b>.</p>`;
    } else {
      const peopleHtml = people.length
        ? `<section class="search-result-section" aria-label="People">
            <div class="search-result-heading"><span>People</span><strong>${people.length}</strong></div>
            ${people.map(({ person }, i) => `<button type="button" class="search-result" id="search-person-${i}" role="option" aria-selected="false" data-person-id="${person.id}">
              <span class="search-result-icon" aria-hidden="true">${person.image ? `<img src="${escapeHTML(person.image)}" alt="" onerror="this.remove();" />` : personInitials(person.name)}</span>
              <span class="search-result-copy"><strong>${escapeHTML(person.name)}</strong><small>${escapeHTML(person.role)}</small></span>
              <span class="search-result-kind">Profile</span>
            </button>`).join("")}
          </section>`
        : "";
      const episodesHtml = episodes.length
        ? `<section class="search-result-section" aria-label="Expedition episodes">
            <div class="search-result-heading"><span>Expedition episodes</span><strong>${episodes.length}</strong></div>
            ${episodes.map(({ event, index }, i) => `<button type="button" class="search-result" id="search-event-${i}" role="option" aria-selected="false" data-event-index="${index}">
              <span class="search-result-icon event" style="--result-color:${TYPE_META[event.type].color}" aria-hidden="true">${TYPE_META[event.type].icon}</span>
              <span class="search-result-copy"><strong>${escapeHTML(event.title)}</strong><small>${escapeHTML(event.place)}</small></span>
              <span class="search-result-kind">${escapeHTML(event.date)}</span>
            </button>`).join("")}
          </section>`
        : "";
      const landmarksHtml = landmarks.length
        ? `<section class="search-result-section" aria-label="Outposts and landmarks">
            <div class="search-result-heading"><span>Outposts &amp; rivers</span><strong>${landmarks.length}</strong></div>
            ${landmarks.map(({ landmark }, i) => `<button type="button" class="search-result" id="search-landmark-${i}" role="option" aria-selected="false" data-landmark-name="${escapeHTML(landmark.name)}">
              <span class="search-result-icon landmark" aria-hidden="true"><svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="4.5"/><circle cx="8" cy="8" r="1"/><path d="M8 1v2M8 13v2M1 8h2m10 0h2"/></svg></span>
              <span class="search-result-copy"><strong>${escapeHTML(landmark.name)}</strong><small>${escapeHTML(landmark.kind)}</small></span>
              <span class="search-result-kind">Map</span>
            </button>`).join("")}
          </section>`
        : "";
      els.searchResults.innerHTML = peopleHtml + episodesHtml + landmarksHtml;
    }

    els.searchResults.hidden = false;
    els.search.setAttribute("aria-expanded", "true");
    els.search.removeAttribute("aria-activedescendant");
    searchActiveIndex = -1;
  }

  function openPersonProfile(personId) {
    const person = PEOPLE.find(p => p.id === personId);
    if (!person) return;
    const episodes = person.eventTitles
      .map(title => ({ event: EVENTS.find(ev => ev.title === title), title }))
      .filter(item => item.event);

    els.personMonogram.textContent = personInitials(person.name);
    if (person.image) {
      els.personPhoto.src = person.image;
      els.personPhoto.alt = person.name;
      els.personPhoto.hidden = false;
      els.personMonogram.hidden = true;
      els.personPhoto.onerror = () => {
        els.personPhoto.hidden = true;
        els.personMonogram.hidden = false;
      };
      els.personPhotoCaption.textContent = person.imageCaption || "";
      els.personPhotoCaption.hidden = !person.imageCaption;
    } else {
      els.personPhoto.hidden = true;
      els.personMonogram.hidden = false;
      els.personPhotoCaption.hidden = true;
    }
    els.personName.textContent = person.name;
    els.personMeta.textContent = `${person.dates} | ${person.role}`;
    els.personAliases.textContent = person.aliases.length ? `Also known as ${person.aliases.join(", ")}` : "";
    els.personAliases.hidden = !person.aliases.length;
    els.personSummary.textContent = person.summary;
    els.personConnection.textContent = person.connection;
    els.personEpisodeList.innerHTML = episodes.length
      ? episodes.map(({ event }) => {
          const idx = EVENTS.indexOf(event);
          return `<button type="button" class="person-episode-button" data-person-event-index="${idx}"><span>${escapeHTML(event.title)}</span><small>${escapeHTML(event.date)}</small></button>`;
        }).join("")
      : '<p class="person-no-episodes">No mapped episodes linked.</p>';

    const srcLinks = person.sourceKeys.map(k => SOURCES[k]).filter(Boolean);
    els.personSourceList.innerHTML = `<div class="person-source-links">${srcLinks.map(s => `<a href="${s.url}" target="_blank" rel="noopener">${escapeHTML(s.label)}</a>`).join("")}</div>`;
    if (!els.personDialog.open) els.personDialog.showModal();
  }

  function revealEventFromSearch(index) {
    const event = EVENTS[index];
    if (!event) return;
    if (!activeTypes.has(event.type)) {
      activeTypes.add(event.type);
      const btn = els.filters.querySelector(`[data-type="${event.type}"]`);
      if (btn) {
        btn.classList.add("is-active");
        btn.setAttribute("aria-pressed", "true");
      }
    }
    if (event.type === "camp" && !showCamps) {
      showCamps = true;
      els.camps.checked = true;
    }
    renderTimeline();
    applyFilters();
    stopPlayback();
    selectEvent(index, true, false, true);
  }

  function revealLandmarkFromSearch(name) {
    const marker = landmarkMarkerByName.get(name);
    if (!marker) return;
    map.flyTo(marker.getLatLng(), Math.max(map.getZoom(), 7), { duration: 0.7 });
    window.setTimeout(() => marker.openPopup(), 740);
  }

  function chooseSearchResult(button) {
    if (!button) return;
    closeSearchResults();
    if (button.dataset.personId) openPersonProfile(button.dataset.personId);
    else if (button.dataset.eventIndex !== undefined) revealEventFromSearch(Number(button.dataset.eventIndex));
    else if (button.dataset.landmarkName) revealLandmarkFromSearch(button.dataset.landmarkName);
  }

  // Filters & Chronology Sidebar
  function buildFilters() {
    els.filters.innerHTML = Object.entries(TYPE_META)
      .map(([type, meta]) => `<button class="filter-chip is-active" data-type="${type}" aria-pressed="true">${escapeHTML(meta.label)}</button>`)
      .join("");

    els.filters.addEventListener("click", ev => {
      const btn = ev.target.closest("[data-type]");
      if (!btn) return;
      const type = btn.dataset.type;
      activeTypes.has(type) ? activeTypes.delete(type) : activeTypes.add(type);
      btn.classList.toggle("is-active", activeTypes.has(type));
      btn.setAttribute("aria-pressed", String(activeTypes.has(type)));
      renderTimeline();
      applyFilters();
    });
  }

  function isVisible(event) {
    const matchesAnyActiveCategory = event.categories.some(cat => activeTypes.has(cat));
    return matchesAnyActiveCategory && (showCamps || event.type !== "camp");
  }

  function renderTimeline() {
    let lastYear = null;
    const visible = EVENTS.map((event, index) => ({ event, index })).filter(x => isVisible(x.event));
    if (!visible.length) {
      els.eventList.innerHTML = '<p class="no-results">No episodes match these filters.</p>';
      return;
    }

    els.eventList.innerHTML = visible
      .map(({ event, index }) => {
        const yearHdr = event.year !== lastYear ? `<div class="year-divider">${escapeHTML(event.year)}</div>` : "";
        lastYear = event.year;
        return `${yearHdr}<button class="timeline-event ${index === currentIndex ? "is-active" : ""}" data-index="${index}">
          <span class="event-type-glyph" style="color:${TYPE_META[event.type].color}">${TYPE_META[event.type].icon}</span>
          <span class="event-copy"><strong>${escapeHTML(event.title)}</strong><small>${escapeHTML(event.place)}</small></span>
          <span class="event-date">${escapeHTML(event.date)}</span>
        </button>`;
      })
      .join("");

    els.eventList.querySelectorAll("[data-index]").forEach(btn =>
      btn.addEventListener("click", () => selectEvent(Number(btn.dataset.index), true, false, true))
    );
  }

  function applyFilters() {
    EVENTS.forEach((event, index) => {
      const visible = isVisible(event);
      if (visible && !map.hasLayer(markers[index])) markers[index].addTo(map);
      if (!visible && map.hasLayer(markers[index])) map.removeLayer(markers[index]);
    });
  }

  // Local Marker Effects (Zero screen-edge blue/red overlays)
  function triggerSpecialEffects(event, index) {
    clearTimeout(specialEffectTimer);
    specialEffectTimer = null;
    effectsLayer.clearLayers();

    // Prevent landmark tooltip from colliding with milestone flag plaques
    landmarkMarkers.forEach(lm => {
      const tip = lm.getTooltip()?.getElement();
      if (!tip) return;
      const ll = lm.getLatLng();
      const close = Math.abs(ll.lat - event.lat) < 0.25 && Math.abs(ll.lng - event.lng) < 0.25;
      tip.style.visibility = close ? "hidden" : "";
    });

    if (RAPID_EVENTS.includes(event.title)) {
      const rapidIcon = L.divIcon({
        className: "rapids-effect",
        html: '<div class="rapids-ring"></div>',
        iconSize: [48, 48],
        iconAnchor: [24, 24]
      });
      L.marker([event.lat, event.lng], { icon: rapidIcon, interactive: false, zIndexOffset: 200 }).addTo(effectsLayer);
    }

    if (FEVER_EVENTS.includes(event.title)) {
      const feverIcon = L.divIcon({
        className: "fever-effect",
        html: '<div class="fever-pulse">+</div>',
        iconSize: [46, 46],
        iconAnchor: [23, 23]
      });
      L.marker([event.lat, event.lng], { icon: feverIcon, interactive: false, zIndexOffset: 205 }).addTo(effectsLayer);
    }

    if (DEATH_EVENTS.includes(event.title)) {
      const deathIcon = L.divIcon({
        className: "death-effect",
        html: '<div class="tombstone"><svg aria-hidden="true" viewBox="0 0 24 24" width="34" height="34"><path d="M12 3v18M7 9h10" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></div>',
        iconSize: [54, 54],
        iconAnchor: [27, 27]
      });
      L.marker([event.lat, event.lng], { icon: deathIcon, interactive: false, zIndexOffset: 210 }).addTo(effectsLayer);
      specialEffectTimer = setTimeout(() => {
        if (currentIndex !== index) return;
        effectsLayer.clearLayers();
        specialEffectTimer = null;
      }, 3000);
    }

    const proclamation = RENAMING_EVENTS[event.title];
    if (proclamation) {
      const flagIcon = L.divIcon({
        className: "foundation-effect-marker",
        html: `<div class="foundation-effect" aria-hidden="true">
          <div class="foundation-glow"></div>
          <svg class="foundation-svg" viewBox="0 0 120 74" role="presentation">
            <line class="foundation-pole" x1="60" y1="62" x2="60" y2="12" />
            <path class="foundation-flag" d="M60 13 L100 23 L60 34 Z" />
          </svg>
          <span class="foundation-label"><small>EXPEDITION MILESTONE</small><strong>${escapeHTML(proclamation)}</strong></span>
        </div>`,
        iconSize: [220, 128],
        iconAnchor: [110, 56]
      });
      L.marker([event.lat, event.lng], { icon: flagIcon, interactive: false, zIndexOffset: 220 }).addTo(effectsLayer);
    }

    const prevEvent = index > 0 ? EVENTS[index - 1] : null;
    const isSailing = SAIL_EVENTS.includes(event.title) || (prevEvent && SAIL_EVENTS.includes(prevEvent.title));
    updateRouteDotIcon(isSailing);
  }

  function selectEvent(index, pan = false, fromAnimation = false, revealDetails = false) {
    index = Math.max(0, Math.min(EVENTS.length - 1, index));
    if (!fromAnimation && playing) stopPlayback();
    currentIndex = index;
    const event = EVENTS[index];

    els.range.value = index;
    els.playbackDate.textContent = event.date;
    els.playbackTitle.textContent = event.title;
    els.cardKicker.textContent = `${event.phase} | ${event.date}`;
    els.cardTitle.textContent = event.title;
    els.cardPlace.textContent = event.place;

    const categoryBadges = event.categories
      .map(cat => `<span class="card-tag" style="border-color:${TYPE_META[cat].color};color:${TYPE_META[cat].color}">${escapeHTML(TYPE_META[cat].label)}</span>`)
      .join("");
    const sourceBadges = event.sources.map(k => `<span class="card-tag">${escapeHTML(k)}</span>`).join("");
    els.cardTags.innerHTML = categoryBadges + sourceBadges;

    if (event.image) {
      els.cardPhoto.src = event.image;
      els.cardPhoto.alt = event.imageCaption || event.title;
      els.cardPhotoCaption.textContent = event.imageCaption || "";
      els.cardPhotoWrap.hidden = false;
      els.cardPhoto.onerror = () => { els.cardPhotoWrap.hidden = true; };
    } else {
      els.cardPhotoWrap.hidden = true;
    }

    els.cardSummary.textContent = event.summary;

    let gridHtml = `<dt>Decision</dt><dd>${escapeHTML(event.decision)}</dd><dt>Outcome</dt><dd>${escapeHTML(event.outcome)}</dd>`;
    if (event.medicalNote) {
      gridHtml += `<dt class="is-medical">Sickness</dt><dd>${escapeHTML(event.medicalNote)}</dd>`;
    }
    if (event.politicalNote) {
      gridHtml += `<dt class="is-political">Politics</dt><dd>${escapeHTML(event.politicalNote)}</dd>`;
    }
    if (event.camp) {
      gridHtml += `<dt>Camp / Hub</dt><dd>${escapeHTML(event.camp)} - ${escapeHTML(event.transport)}</dd>`;
    }
    els.decisionGrid.innerHTML = gridHtml;

    els.confidenceNote.textContent = `Evidence note: ${event.confidence}. Health: ${event.healthStatus}.`;
    els.eventPosition.textContent = `${index + 1} / ${EVENTS.length}`;

    els.telemetryPhase.textContent = event.phase;
    els.telemetryHealth.textContent = event.healthStatus;
    els.telemetryHealth.className = `telemetry-status is-${event.healthLevel}`;
    els.telemetryTransport.textContent = event.transport;

    if (revealDetails) detailsDismissed = false;
    els.eventCard.classList.toggle("is-empty", detailsDismissed);
    els.eventCard.setAttribute("aria-hidden", String(detailsDismissed));
    els.eventCard.style.borderTopColor = PHASE_COLORS[event.phase] || "#3ba176";

    markers.forEach((m, i) => {
      const active = i === index;
      m.setIcon(markerIcon(EVENTS[i], active));
      m.setZIndexOffset(active ? 1500 : 0);
    });
    routePast.setLatLngs(routeThrough(index));
    routeFuture.setLatLngs(routeFrom(index));
    if (!fromAnimation) routeDotMarker.setLatLng(eventCoords[index]);

    triggerSpecialEffects(event, index);
    renderTimeline();

    const activeRow = els.eventList.querySelector(`[data-index="${index}"]`);
    if (activeRow) activeRow.scrollIntoView({ block: "nearest", behavior: "smooth" });

    if (pan && followRoute) {
      const targetZoom = 11;
      const targetLatLng = L.latLng(event.lat, event.lng);
      if (!detailsDismissed) {
        const pt = map.project(targetLatLng, targetZoom);
        const focusOffset = map.getSize().x > 900 ? 155 : map.getSize().x * 0.25;
        const shifted = map.unproject(L.point(pt.x - focusOffset, pt.y), targetZoom);
        map.flyTo(shifted, targetZoom, { duration: 0.85 });
      } else {
        map.flyTo(targetLatLng, targetZoom, { duration: 0.85 });
      }
    }
  }

  // Smooth Animated Route Interpolation
  function pointAlongLeg(leg, progress) {
    const lengths = leg.slice(1).map((pt, i) => haversine(leg[i], pt));
    const total = lengths.reduce((sum, l) => sum + l, 0);
    let remaining = total * progress;
    const visited = [leg[0]];

    for (let i = 0; i < lengths.length; i++) {
      const start = leg[i], end = leg[i + 1], len = lengths[i];
      if (remaining <= len || i === lengths.length - 1) {
        const frac = len ? Math.min(1, remaining / len) : 0;
        const p1 = map.project(L.latLng(start[0], start[1]), 18);
        const p2 = map.project(L.latLng(end[0], end[1]), 18);
        const pt = L.point(p1.x + (p2.x - p1.x) * frac, p1.y + (p2.y - p1.y) * frac);
        return { position: map.unproject(pt, 18), visited, remaining: leg.slice(i + 1) };
      }
      visited.push(end);
      remaining -= len;
    }
    return { position: L.latLng(leg[leg.length - 1]), visited, remaining: [] };
  }

  function setAnimatedRoutePosition(startIndex, progress) {
    const leg = routeSegments[startIndex + 1];
    const rp = pointAlongLeg(leg, progress);
    const past = [...routeThrough(startIndex), ...rp.visited.slice(1), rp.position];
    const future = [rp.position, ...rp.remaining, ...routeFrom(startIndex + 1).slice(1)];
    routeDotMarker.setLatLng(rp.position);
    routePast.setLatLngs(past);
    routeFuture.setLatLngs(future);
  }

  function snapToSegment(startIndex) {
    if (!followRoute) return;
    const endIndex = Math.min(startIndex + 1, EVENTS.length - 1);
    if (endIndex === startIndex) return;
    const bounds = L.latLngBounds(routeSegments[endIndex]);
    const compact = map.getSize().x <= 900 && map.getZoom() < 6;
    if (!map.getBounds().contains(bounds) || compact) {
      map.fitBounds(bounds.pad(0.8), { animate: false, maxZoom: 7 });
    }
  }

  function animateStep() {
    if (!playing) return;
    if (currentIndex >= EVENTS.length - 1) { stopPlayback(); return; }
    const startIndex = currentIndex;
    const endIndex = currentIndex + 1;
    const duration = Number(els.speed.value);
    const moveDuration = duration * 0.74;
    const started = performance.now();
    cancelAnimationFrame(animationFrame);

    const frame = now => {
      if (!playing || currentIndex !== startIndex) return;
      const t = Math.min(1, (now - started) / moveDuration);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      setAnimatedRoutePosition(startIndex, eased);
      if (t < 1) {
        animationFrame = requestAnimationFrame(frame);
      } else {
        animationFrame = null;
        selectEvent(endIndex, false, true);
        if (endIndex === EVENTS.length - 1) stopPlayback();
        else {
          snapToSegment(endIndex);
          const extraPause = RENAMING_EVENTS[EVENTS[endIndex].title] ? PROCLAMATION_ANIMATION_MS : 0;
          playTimer = setTimeout(animateStep, Math.max(duration - moveDuration, extraPause));
        }
      }
    };
    animationFrame = requestAnimationFrame(frame);
  }

  function startPlayback() {
    if (currentIndex >= EVENTS.length - 1) selectEvent(0, true);
    playing = true;
    els.playIcon.innerHTML = PAUSE_SVG;
    els.playButton.setAttribute("aria-label", "Pause timeline");
    els.eventCard.classList.add("is-playing");
    map.getContainer().classList.add("route-playing");
    snapToSegment(currentIndex);
    animateStep();
  }

  function stopPlayback() {
    playing = false;
    clearTimeout(playTimer);
    playTimer = null;
    els.eventCard.classList.remove("is-playing");
    map.getContainer().classList.remove("route-playing");
    if (animationFrame !== null) cancelAnimationFrame(animationFrame);
    animationFrame = null;
    routeDotMarker.setLatLng(eventCoords[currentIndex]);
    routePast.setLatLngs(routeThrough(currentIndex));
    routeFuture.setLatLngs(routeFrom(currentIndex));
    els.playIcon.innerHTML = PLAY_SVG;
    els.playButton.setAttribute("aria-label", "Play timeline");
    triggerSpecialEffects(EVENTS[currentIndex], currentIndex);
  }

  // Sources dialog
  function buildSources() {
    document.querySelector("#sourceList").innerHTML = Object.values(SOURCES)
      .map(s => `<li><a href="${s.url}" target="_blank" rel="noopener">${escapeHTML(s.label)}</a></li>`)
      .join("");
  }

  function fitCampaignBounds() {
    map.invalidateSize({ animate: false });
    const wide = map.getSize().x > 900;
    map.fitBounds(L.latLngBounds(routeCoords), {
      animate: false,
      paddingTopLeft: wide ? [410, 62] : [20, 60],
      paddingBottomRight: wide ? [40, 110] : [20, 110]
    });
    routeFuture.redraw();
    routePast.redraw();
  }

  function focusRiverOfDoubt() {
    stopPlayback();
    const riverStart = EVENTS.findIndex(ev => ev.id === "passo-da-duvida-1914");
    const riverEnd = EVENTS.findIndex(ev => ev.id === "aripuana-1914");
    const riverBounds = L.latLngBounds(EVENTS.slice(riverStart, riverEnd + 1).map(ev => [ev.lat, ev.lng]));
    const wide = map.getSize().x > 900;
    map.flyToBounds(riverBounds, {
      duration: 1.0,
      maxZoom: 7,
      paddingTopLeft: wide ? [410, 60] : [20, 60],
      paddingBottomRight: wide ? [40, 110] : [20, 110]
    });
    if (riverStart >= 0) selectEvent(riverStart, false, false, true);
  }

  // Sidebar collapse state
  let savedSidebarPref = null;
  function setSidebarCollapsed(collapsed, persist = true) {
    els.workspace.classList.toggle("sidebar-collapsed", collapsed);
    els.sidebarToggle.setAttribute("aria-expanded", String(!collapsed));
    els.sidebarToggle.title = collapsed ? "Open expedition log" : "Collapse expedition log";
    const icon = els.sidebarToggle.querySelector(".sidebar-toggle-icon");
    if (icon) icon.innerHTML = collapsed ? '<svg viewBox="0 0 16 16" width="14" height="14"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' : '<svg viewBox="0 0 16 16" width="14" height="14"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    if (persist) {
      savedSidebarPref = collapsed;
      try { localStorage.setItem("roosevelt.sidebarCollapsed", String(collapsed)); } catch (_) {}
    }
    window.setTimeout(() => map.invalidateSize({ pan: false }), 240);
  }

  try {
    const stored = localStorage.getItem("roosevelt.sidebarCollapsed");
    if (stored !== null) savedSidebarPref = stored === "true";
  } catch (_) {}

  const sidebarBreakpoint = window.matchMedia("(max-width: 900px)");
  setSidebarCollapsed(sidebarBreakpoint.matches || (savedSidebarPref ?? false), false);
  sidebarBreakpoint.addEventListener("change", ev => {
    setSidebarCollapsed(ev.matches || (savedSidebarPref ?? false), false);
  });

  // Event bindings
  els.playButton.addEventListener("click", () => (playing ? stopPlayback() : startPlayback()));
  els.range.addEventListener("input", ev => { stopPlayback(); selectEvent(Number(ev.target.value), true); });
  els.search.addEventListener("input", renderSearchResults);
  els.search.addEventListener("focus", renderSearchResults);
  els.search.addEventListener("keydown", ev => {
    if (ev.key === "ArrowDown") {
      ev.preventDefault();
      if (els.searchResults.hidden) renderSearchResults();
      setActiveSearchResult(searchActiveIndex + 1);
    } else if (ev.key === "ArrowUp") {
      ev.preventDefault();
      if (els.searchResults.hidden) renderSearchResults();
      setActiveSearchResult(searchActiveIndex - 1);
    } else if (ev.key === "Enter" && searchActiveIndex >= 0) {
      ev.preventDefault();
      chooseSearchResult(searchResultButtons()[searchActiveIndex]);
    } else if (ev.key === "Escape" && !els.searchResults.hidden) {
      ev.preventDefault();
      closeSearchResults();
    }
  });
  els.searchResults.addEventListener("click", ev => chooseSearchResult(ev.target.closest(".search-result")));
  els.searchResults.addEventListener("mousemove", ev => {
    const btn = ev.target.closest(".search-result");
    if (!btn) return;
    const idx = searchResultButtons().indexOf(btn);
    if (idx >= 0 && idx !== searchActiveIndex) setActiveSearchResult(idx);
  });
  els.personEpisodeList.addEventListener("click", ev => {
    const btn = ev.target.closest("[data-person-event-index]");
    if (!btn) return;
    els.personDialog.close();
    revealEventFromSearch(Number(btn.dataset.personEventIndex));
  });
  document.addEventListener("pointerdown", ev => {
    if (!els.searchShell.contains(ev.target)) closeSearchResults();
  });

  els.camps.addEventListener("change", ev => {
    showCamps = ev.target.checked;
    renderTimeline();
    applyFilters();
  });
  els.auxToggle.addEventListener("change", ev => {
    showAuxBranches = ev.target.checked;
    if (showAuxBranches && !map.hasLayer(auxBranchGroup)) auxBranchGroup.addTo(map);
    if (!showAuxBranches && map.hasLayer(auxBranchGroup)) map.removeLayer(auxBranchGroup);
  });
  els.historicBordersToggle.addEventListener("change", ev => {
    showHistoricBorders = ev.target.checked;
    if (showHistoricBorders && !map.hasLayer(historicBordersGroup)) historicBordersGroup.addTo(map);
    if (!showHistoricBorders && map.hasLayer(historicBordersGroup)) map.removeLayer(historicBordersGroup);
  });
  els.followButton.addEventListener("click", () => {
    followRoute = !followRoute;
    els.followButton.classList.toggle("is-active", followRoute);
    els.followButton.setAttribute("aria-pressed", String(followRoute));
  });

  document.querySelector("#prevEvent").addEventListener("click", () => { stopPlayback(); selectEvent(currentIndex - 1, true, false, true); });
  document.querySelector("#nextEvent").addEventListener("click", () => { stopPlayback(); selectEvent(currentIndex + 1, true, false, true); });
  document.querySelector("#riverJumpButton").addEventListener("click", focusRiverOfDoubt);
  document.querySelector("#focusAmazonBtn").addEventListener("click", focusRiverOfDoubt);
  document.querySelector("#latestButton").addEventListener("click", () => selectEvent(EVENTS.length - 1, true, false, true));
  document.querySelector("#cardClose").addEventListener("click", () => {
    detailsDismissed = true;
    els.eventCard.classList.add("is-empty");
    els.eventCard.setAttribute("aria-hidden", "true");
  });

  els.sidebarToggle.addEventListener("click", () => setSidebarCollapsed(!els.workspace.classList.contains("sidebar-collapsed")));
  function setLegendVisible(visible) {
    els.mapLegend.hidden = !visible;
    els.legendToggle.hidden = visible;
    els.legendToggle.setAttribute("aria-expanded", String(visible));
    if (visible) els.legendClose.focus();
    else els.legendToggle.focus();
  }
  els.legendToggle.addEventListener("click", () => setLegendVisible(true));
  els.legendClose.addEventListener("click", () => setLegendVisible(false));
  els.regionsButton.addEventListener("click", () => showRegionPanel(els.regionPanel.hidden));
  els.regionPanelClose.addEventListener("click", () => showRegionPanel(false));
  els.regionsToggle.addEventListener("change", ev => setRegionsVisible(ev.target.checked));
  els.regionSelect.addEventListener("change", ev => selectRegion(ev.target.value));
  els.regionColor.addEventListener("input", ev => {
    regionColors[selectedRegionId] = ev.target.value.toUpperCase();
    els.regionColorValue.value = regionColors[selectedRegionId];
    applyRegionStyle(selectedRegionId);
    scheduleRegionSave();
  });
  document.querySelector("#resetRegionColor").addEventListener("click", () => {
    regionColors[selectedRegionId] = regionById(selectedRegionId).color.toUpperCase();
    selectRegion(selectedRegionId);
    scheduleRegionSave();
  });
  document.querySelector("#resetAllRegionColors").addEventListener("click", () => {
    if (!window.confirm("Reset every highlight zone to its original colour?")) return;
    regionColors = Object.fromEntries(REGIONS.map(r => [r.id, r.color.toUpperCase()]));
    applyAllRegionStyles();
    selectRegion(selectedRegionId);
    scheduleRegionSave();
  });
  document.querySelector("#exportRegionColors").addEventListener("click", exportRegionColors);
  document.querySelector("#importRegionColors").addEventListener("click", () => els.regionColorFile.click());
  els.regionColorFile.addEventListener("change", ev => importRegionColorFile(ev.target.files?.[0]));
  document.querySelector("#sourcesButton").addEventListener("click", () => document.querySelector("#sourcesDialog").showModal());
  document.querySelector("#aboutButton").addEventListener("click", () => document.querySelector("#aboutDialog").showModal());

  // Lightbox enlargement for Event Card, Person Portrait, and Landmark Popup photos
  els.cardPhotoWrap.addEventListener("click", () => {
    const src = els.cardPhoto.getAttribute("src");
    if (src && !els.cardPhotoWrap.hidden) {
      openLightbox(src, els.cardPhotoCaption.textContent || els.cardTitle.textContent);
    }
  });
  els.cardPhotoWrap.addEventListener("keydown", ev => {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      els.cardPhotoWrap.click();
    }
  });
  els.personPhoto.addEventListener("click", () => {
    const src = els.personPhoto.getAttribute("src");
    if (src && !els.personPhoto.hidden) {
      openLightbox(src, els.personPhotoCaption.textContent || els.personName.textContent);
    }
  });
  els.personPhoto.addEventListener("keydown", ev => {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      els.personPhoto.click();
    }
  });
  map.getContainer().addEventListener("click", ev => {
    const photoBtn = ev.target.closest("[data-lightbox-src]");
    if (!photoBtn) return;
    ev.preventDefault();
    ev.stopPropagation();
    openLightbox(photoBtn.dataset.lightboxSrc, photoBtn.dataset.lightboxCaption || "");
  });
  els.photoLightbox.addEventListener("click", ev => {
    if (ev.target === els.photoLightbox) els.photoLightbox.close();
  });

  document.addEventListener("keydown", ev => {
    if (ev.code === "Escape" && !els.regionPanel.hidden) { showRegionPanel(false); return; }
    if (document.querySelector("dialog[open]") || ["INPUT", "SELECT", "TEXTAREA", "BUTTON"].includes(document.activeElement.tagName)) return;
    if (ev.key === "/") { ev.preventDefault(); els.search.focus(); }
    if (ev.key.toLowerCase() === "b") setSidebarCollapsed(!els.workspace.classList.contains("sidebar-collapsed"));
    if (ev.code === "Space") { ev.preventDefault(); playing ? stopPlayback() : startPlayback(); }
    if (ev.code === "ArrowRight") { stopPlayback(); selectEvent(currentIndex + 1, true); }
    if (ev.code === "ArrowLeft") { stopPlayback(); selectEvent(currentIndex - 1, true); }
  });

  // Boot
  buildFilters();
  buildSources();
  buildRegions();
  buildLandmarks();
  loadRegionColors();
  renderTimeline();
  applyFilters();

  const urlParams = new URLSearchParams(window.location.search);
  const startEventParam = urlParams.get("event");
  const startIdx = startEventParam ? Math.max(0, EVENTS.findIndex(ev => ev.id === startEventParam)) : 0;
  selectEvent(startIdx, startIdx > 0, false, true);

  if (startIdx === 0) {
    requestAnimationFrame(() => fitCampaignBounds());
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(fitCampaignBounds);
    }
  }

  const mapResizeObserver = new ResizeObserver(() => {
    map.invalidateSize({ pan: false });
  });
  mapResizeObserver.observe(document.querySelector("#map"));
})();
