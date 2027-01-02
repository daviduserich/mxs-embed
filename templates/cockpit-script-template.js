
function acpShowReauthBanner(reasonText) {
  if (document.getElementById("acp-reauth-banner")) return;
  var bar = document.createElement("div");
  bar.id = "acp-reauth-banner";
  bar.setAttribute("role", "alert");
  bar.style.cssText = "position:fixed;bottom:16px;right:16px;z-index:99999;max-width:420px;background:#1e293b;color:#f8fafc;border:1px solid #f97316;border-radius:10px;padding:14px 16px;box-shadow:0 16px 40px rgba(0,0,0,0.45);font-family:Inter,system-ui,sans-serif;font-size:13.5px;display:flex;align-items:center;gap:12px;justify-content:space-between;";
  var txt = document.createElement("div");
  txt.textContent = reasonText || "Deine Sitzung ist abgelaufen. Ungespeicherte Texte bleiben offen.";
  var btn = document.createElement("a");
  btn.href = "/login?next=" + encodeURIComponent(window.location.pathname + window.location.search);
  btn.textContent = "Neu anmelden";
  btn.style.cssText = "flex-shrink:0;padding:8px 12px;border-radius:7px;background:#f97316;color:#fff;font-weight:700;text-decoration:none;font-size:13px;";
  bar.appendChild(txt);
  bar.appendChild(btn);
  if (document.body) document.body.appendChild(bar);
}

(function wrapFetchForWebPilotAuth() {
  if (typeof window === "undefined" || !window.fetch || window.__wpAuthFetchWrapped) return;
  window.__wpAuthFetchWrapped = true;
  var origFetch = window.fetch.bind(window);
  window.fetch = function(input, init) {
    var urlStr = (typeof input === "string") ? input : (input && input.url ? input.url : "");
    var isApi = urlStr.indexOf("/api/") === 0 || urlStr.indexOf(window.location.origin + "/api/") === 0;
    var nextInit = init ? Object.assign({}, init) : {};
    if (isApi && !nextInit.credentials) {
      nextInit.credentials = "include";
    }
    return origFetch(input, nextInit).then(function(res) {
      if (isApi && res && res.status === 401 && urlStr.indexOf("/api/auth/login") === -1) {
        acpShowReauthBanner("Anmeldung abgelaufen (HTTP 401). Bitte kurz neu anmelden, um weiterzuspeichern.");
      }
      return res;
    });
  };
})();

function acpIsLightMode() {
  if (window.WP_SERVER_ENFORCED_MODE === "light") return true;
  if (window.ACP_COCKPIT_LIGHT_MODE === true) return true;
  try {
    var sp = new URLSearchParams(window.location.search);
    var m = (sp.get("mode") || "").toLowerCase();
    var l = sp.get("light");
    if (m === "light" || l === "1" || l === "true") {
      window.ACP_COCKPIT_LIGHT_MODE = true;
      return true;
    }
    var sk = "wp_cockpit_mode_" + window.location.pathname;
    if (sessionStorage.getItem(sk) === "light") {
      window.ACP_COCKPIT_LIGHT_MODE = true;
      return true;
    }
  } catch (_) {}
  return !!(document.body && document.body.classList.contains("acp-cockpit-light-mode"));
}

var ACP_DUAL_VARIANT_BASES = [
  "holz-susi", "herzensarbeit", "joma", "mondocani",
  "get-more-sales", "imp-marketing", "frees", "innere-staerke", "fcschlieren", "die-schule"
];

function acpGetVorschauClientSlug(subfolder) {
  var pathSeg = (window.location.pathname.split("/")[1] || "").toLowerCase();
  if (pathSeg && pathSeg !== "cockpit-app.html" && pathSeg !== "webpilot") {
    return pathSeg.replace(/^preview-/, "");
  }
  var raw = (subfolder || "").replace(/^preview-/, "");
  var host = (window.location && window.location.hostname) ? window.location.hostname.toLowerCase() : "";
  if (host !== "studio.fastsite.ch" && ACP_DUAL_VARIANT_BASES.indexOf(raw) !== -1) {
    return raw + "-vollversion";
  }
  return raw;
}

function acpGetDualVariantInfo() {
  var profileSlug = (typeof ACP_CLIENT_PROFILE !== "undefined" && ACP_CLIENT_PROFILE.slug) ? ACP_CLIENT_PROFILE.slug : "";
  var pathSeg = (window.location.pathname.split("/")[1] || "").toLowerCase();
  var rawSlug = (profileSlug || pathSeg).replace(/^preview-/, "");
  var baseSlug = rawSlug.replace(/-(?:vollversion|vv|v1|v2)$/, "");
  var isDual = (ACP_DUAL_VARIANT_BASES.indexOf(baseSlug) !== -1);
  var isV2 = (/-v2$/i.test(profileSlug) || /-v2$/i.test(pathSeg) || /-v1$/i.test(pathSeg));
  return {
    isDual: isDual,
    baseSlug: baseSlug,
    isV2: isV2
  };
}

function acpInitVersionModeSwitch() {
  var wrap = document.getElementById("acp-version-mode-switch");
  if (!wrap || acpIsLightMode()) {
    if (wrap) wrap.style.display = "none";
    return;
  }
  var info = acpGetDualVariantInfo();
  if (!info.isDual) {
    wrap.style.display = "none";
    return;
  }
  wrap.style.display = "inline-flex";
  var btnFull = document.getElementById("acp-btn-variant-full");
  var btnV2 = document.getElementById("acp-btn-variant-v2");
  if (btnFull) {
    btnFull.classList.toggle("is-active", !info.isV2);
    if (!info.isV2 && typeof ACP_STELLEN !== "undefined" && ACP_STELLEN.length > 2) {
      btnFull.innerHTML = "<span>Vollversion (" + ACP_STELLEN.length + " Seiten)</span>";
    } else {
      btnFull.innerHTML = "<span>Vollversion (5 Seiten)</span>";
    }
  }
  if (btnV2) {
    btnV2.classList.toggle("is-active", info.isV2);
    btnV2.innerHTML = "<span>Zeigeversion (2 Seiten)</span>";
  }
}

function acpSwitchSiteVariant(targetVariant) {
  var info = acpGetDualVariantInfo();
  if (!info.isDual) return;
  var wantV2 = (targetVariant === "v2");
  if (wantV2 === info.isV2) return;
  var search = window.location.search || "";
  var host = window.location.hostname || "";
  if (acpIsFastSiteAppHost(host)) {
    var isStudioHost = String(host || "").toLowerCase() === "studio.fastsite.ch";
    var targetSlug = wantV2 ? (info.baseSlug + "-v2") : (isStudioHost ? info.baseSlug : (info.baseSlug + "-vollversion"));
    window.location.href = "/" + targetSlug + "/cockpit" + search;
  } else {
    var targetFolder = wantV2 ? ("preview-" + info.baseSlug + "-v2") : ("preview-" + info.baseSlug);
    window.location.href = "/" + targetFolder + "/cockpit.html" + search;
  }
}

function acpSetSimulatorDevice(mode) {
  var stage = document.getElementById("acp-studio-stage") || document.querySelector(".acp-studio-stage");
  var btnDesk = document.getElementById("acp-btn-device-desktop") || document.getElementById("acp-device-btn-desktop");
  var btnMob = document.getElementById("acp-btn-device-mobile") || document.getElementById("acp-device-btn-mobile");
  var tagEl = document.querySelector(".acp-stage-device-tag");
  var isMob = (mode === "mobile");
  if (stage) stage.classList.toggle("is-mobile-device", isMob);
  if (btnDesk) btnDesk.classList.toggle("is-active", !isMob);
  if (btnMob) btnMob.classList.toggle("is-active", isMob);
  if (tagEl) tagEl.textContent = isMob ? "Mobile · 375px Smartphone" : "Desktop · 100% Fluid";
  if (typeof acpReviewState !== "undefined") {
    acpReviewState.viewport = isMob ? "mobile" : "desktop";
    if (typeof acpSyncReviewOverlaySizeAndPins === "function") {
      setTimeout(acpSyncReviewOverlaySizeAndPins, 80);
    }
  }
}


function acpIsFastSiteAppHost(h) {
  var host = String(h !== undefined ? h : ((typeof window !== "undefined" && window.location && window.location.hostname) || "")).toLowerCase();
  return host.indexOf("vorschau.") === 0 || host === "studio.fastsite.ch";
}

function acpGetActivePreviewUrl() {
  var iframe = document.getElementById("acp-widget-viewport");
  var profileSlug = (typeof ACP_CLIENT_PROFILE !== "undefined" && ACP_CLIENT_PROFILE.slug) ? ACP_CLIENT_PROFILE.slug : "";
  var clientSlug = acpResolveActiveClientSlug() || profileSlug;
  var cleanClient = acpIsFastSiteAppHost() ? acpGetVorschauClientSlug(clientSlug) : clientSlug.replace("preview-", "");

  var targetFile = "index.html";
  var job = (typeof getActiveJob === "function") ? getActiveJob() : null;
  if (iframe && typeof acpGetActualIframeFile === "function") {
    targetFile = acpGetActualIframeFile(iframe);
  } else if (job && job.datei) {
    targetFile = job.datei;
  }

  var cleanPage = targetFile.replace(/\.html$/, "");
  if (cleanPage === "index") cleanPage = "";

  var matchedJob = (job && job.datei === targetFile) ? job : null;
  if (typeof ACP_STELLEN !== "undefined" && Array.isArray(ACP_STELLEN) && targetFile) {
    for (var si = 0; si < ACP_STELLEN.length; si++) {
      if (ACP_STELLEN[si] && ACP_STELLEN[si].datei === targetFile) {
        matchedJob = ACP_STELLEN[si];
        break;
      }
    }
  }
  if (matchedJob && (matchedJob.embedded_page_url || (matchedJob.is_live && matchedJob.live_url))) {
    return matchedJob.embedded_page_url || matchedJob.live_url;
  }
  if (typeof ACP_CLIENT_PROFILE !== "undefined" && ACP_CLIENT_PROFILE.host_jobs_url) {
    var hj = String(ACP_CLIENT_PROFILE.host_jobs_url);
    if (/^https?:\/\//i.test(hj)) {
      var hjHost = "";
      try { hjHost = new URL(hj).hostname.toLowerCase(); } catch (eHj) {}
      if (hjHost && hjHost.indexOf("vorschau.") !== 0 && hjHost !== "studio.fastsite.ch" && hjHost !== "embed.magnet-xs.ch") {
        return hj.replace(/\/+$/, "") + "/" + (cleanPage ? cleanPage : "");
      }
    }
  }

  var isDirectHost = acpIsFastSiteAppHost();
  var url = "";

  if (isDirectHost) {
    url = window.location.origin + "/" + cleanClient + "/" + (cleanPage ? cleanPage : "");
  } else {
    url = (job && job.edge_url) ? job.edge_url : (window.location.origin + "/" + cleanClient + "/" + (cleanPage ? cleanPage + ".html" : "index.html"));
  }
  return url;
}

function acpOpenPreviewInNewTab(e) {
  if (e && e.preventDefault) e.preventDefault();
  if (e && e.stopPropagation) e.stopPropagation();
  var url = acpGetActivePreviewUrl();
  window.open(url, "_blank");
}


// =======================================================
// LIVE-AKTIVITÄTS-LOGGING & AUDIT-TRAIL
// =======================================================
var acpClientLogs = [];
function acpLog(level, message, details) {
  var now = new Date();
  var timeStr = now.toTimeString().split(' ')[0];
  var entry = {
    time: timeStr,
    level: level || 'info',
    message: message || '',
    details: details || ''
  };
  acpClientLogs.push(entry);

  var consoleEl = document.getElementById("acp-log-console");
  if (consoleEl) {
    if (acpClientLogs.length === 1 && consoleEl.innerText.indexOf("Warte auf Aktionen") !== -1) {
      consoleEl.innerHTML = "";
    }
    var color = '#38bdf8';
    var tag = 'INFO';
    if (level === 'swap') { color = '#facc15'; tag = 'SWAP'; }
    if (level === 'success') { color = '#22c55e'; tag = 'SUCCESS'; }
    if (level === 'error') { color = '#ef4444'; tag = 'ERROR'; }
    if (level === 'server') { color = '#a855f7'; tag = 'SERVER'; }

    var item = document.createElement("div");
    item.style.marginBottom = "6px";
    item.style.wordBreak = "break-all";
    item.innerHTML = '<span style="color:#64748b;">[' + timeStr + ']</span> ' +
      '<span style="color:' + color + '; font-weight:700;">[' + tag + ']</span> ' +
      '<span>' + message + '</span>' +
      (details ? '<div style="color:#94a3b8; font-size:11px; margin-left:14px; margin-top:2px; font-family:monospace;">' + details + '</div>' : '');
    consoleEl.appendChild(item);
    consoleEl.scrollTop = consoleEl.scrollHeight;
  }

  var countBadge = document.getElementById("acp-log-count");
  if (countBadge) {
    countBadge.style.display = "inline-block";
    countBadge.textContent = acpClientLogs.length;
    if (level === 'error') {
      countBadge.style.background = '#ef4444';
    }
  }

  if (level === 'error') {
    console.error('[FastSite Studio]', timeStr, message, details || '');
  } else {
    console.log('[FastSite Studio]', timeStr, message, details || '');
  }
}

function acpToggleLogModal() {
  var modal = document.getElementById("acp-log-modal");
  if (!modal) return;
  modal.classList.toggle("is-open");
  acpUpdateBodyModalClass();
}

function acpClearClientLog() {
  acpClientLogs = [];
  var consoleEl = document.getElementById("acp-log-console");
  if (consoleEl) consoleEl.innerHTML = '<div style="color:#64748b; font-style:italic;">Protokoll geleert.</div>';
  var countBadge = document.getElementById("acp-log-count");
  if (countBadge) {
    countBadge.textContent = "0";
    countBadge.style.background = "#d97706";
  }
}

function acpFetchServerLog() {
  var clientSlug = acpResolveActiveClientSlug();
  if (!clientSlug) { acpLog('error', 'Mandanten-Kennung fehlt (fail-closed).'); return; }
  acpLog('info', ' Frage Server-Logbuch ab...', 'Mandant: ' + clientSlug);
  fetch('/api/publish-career/logs?client=' + encodeURIComponent(clientSlug))
    .then(function(res) { return res.json(); })
    .then(function(data) {
      if (data && data.ok) {
        acpLog('server', 'Server-Log geladen (' + data.client + '):', '<pre style="margin:4px 0; white-space:pre-wrap; max-height:200px; overflow-y:auto; background:rgba(0,0,0,0.3); padding:6px; border-radius:4px;">' + (data.log || 'Keine Daten') + '</pre>');
      } else {
        acpLog('error', 'Konnte Server-Log nicht laden: ' + ((data && data.error) || 'Unbekannt'));
      }
    })
    .catch(function(err) {
      acpLog('error', 'Netzwerkfehler beim Laden des Server-Logs: ' + err.message);
    });
}

// =======================================================
// MAGNET-XS COCKPIT FRAMEWORK v3.3.0 (SWISS ARCHITECTURAL CANVAS)
// Build: 2026-10-03 15:30 CEST
// =======================================================
var ACP_COCKPIT_VERSION = "v4.0.0";
var ACP_COCKPIT_BUILD = "2026-10-30-v4.0-zen-obsidian";

function sanitizeStellen(list) {
  if (!Array.isArray(list)) return [];
  return list.filter(function(j) {
    if (!j) return false;
    var f = (j.datei || "").toLowerCase();
    var id = (j.id || "").toLowerCase();
    var t = (j.titel || "").toLowerCase();
    return f.indexOf("cockpit") === -1 && id.indexOf("cockpit") === -1 && t.indexOf("cockpit") === -1;
  }).map(function(j) {
    j.is_hidden = Boolean(j.is_hidden);
    j.redirect_target = j.redirect_target ? String(j.redirect_target) : "";
    j.inbound_body_links = (j.inbound_body_links && typeof j.inbound_body_links === "object")
      ? j.inbound_body_links
      : { count: 0, files: [] };
    return j;
  });
}

// Mandanten- & Branchen-Profil (Dynamisch injiziert durch build_client_cockpit.py)
var ACP_CLIENT_PROFILE = /* __CLIENT_PROFILE_JSON__ */;

// Manifest-Daten mit robusten Fallbacks
var ACP_BILDER = /* __BILDER_JSON__ */;
var ACP_STELLEN = sanitizeStellen(/* __STELLEN_JSON__ */);

// Globaler State
var activeJobId = "";
var acpMenuOpen = false;
var acpInspectorActive = false;
var acpImagesModalOpen = false;
var acpDirectoryModalOpen = false;
var acpHelpModalOpen = false;
var acpSelectedSwapImage = null; // { rel_path, filename }
var acpTargetSwapSlot = null;    // { slot, isImg, isHero, currentSrc, datei }
var acpClickedTargetElement = null; // Direktes iFrame-DOM-Element für chirurgischen Bildtausch
var acpCurrentImageFilter = 'alle';
var acpCurrentJobFilter = 'alle';
var acpPageVisPending = {};
var acpPageVisSeq = {};
var acpHideModalTargetFile = '';
var acpCurrentImageSort = 'newest';
var acpJustUploadedRelPath = '';
var acpJustUploadedRelPaths = {};
var acpImageUploadAbortController = null;
var acpImageUploadSeq = 0;
var acpLocalBlobPreviews = {}; // Map: rel_path / filename -> blob: URL (0ms Sofort-Preview aus Browser-RAM)
var acpCurrentMediaTab = "images";
var acpMediaPdfs = [];
var acpMediaVideos = [];
var acpMediaPdfFilter = "alle";
var acpMediaPdfSort = "newest";
var acpMediaVideoFilter = "alle";
var acpMediaUploadInFlight = false;
var acpPdfUploadInFlight = false;
var acpActiveVideoXhr = null;
var acpActiveVideoUid = null;
var acpVideoPollTimer = null;
var acpMediaReqGen = 0;
var acpImagesReqGen = 0;
var acpImageUploadInFlight = false;
var acpImagesAbortCtrl = null;
var acpPdfsAbortCtrl = null;
var acpMediaPickerContext = null;
var acpInlineSaving = false;
var acpSectionBaseHashes = {};
var acpPageBaseHashes = {};
var acpSectionReordering = false;
var acpNewPageInFlight = false;
var acpNewPageMode = "starter";
var acpNewPageTemplate = "standard";
var acpNewPageTemplateManual = false;
var acpNewPageSlugManual = false;
var acpNewPageAbortCtrl = null;
var ACP_FIXED_SECTION_IDS = {
  "top-strip": true,
  "pikett-bar": true,
  "trust-strip": true,
  "top-bar": true,
  "header": true,
  "site-header": true,
  "footer": true,
  "site-footer": true
};
function acpGetFixedHandleTooltip(sec) {
  var sidLow = String((sec && sec.id) || "").toLowerCase();
  var tagLow = String((sec && sec.tag) || "").toLowerCase();
  if (sidLow === "top-bar" || sidLow === "header" || sidLow === "site-header" || tagLow === "header") {
    return "Fixiert: Hauptnavigation bleibt immer oben";
  }
  if (sidLow === "footer" || sidLow === "site-footer" || tagLow === "footer") {
    return "Fixiert: Fusszeile bleibt immer ganz unten";
  }
  if (sidLow === "top-strip" || sidLow === "pikett-bar" || sidLow === "trust-strip") {
    return "Fixiert: Oberes Infoband bleibt immer oben";
  }
  return "Fixierter Seiten-Bereich";
}
var acpCurrentPageLoadGen = 0;
var acpReplaceSectionInFlight = false;
var acpReplaceUserEdited = false;
var acpActiveReplacePageGen = 0;
var acpReplaceAbortCtrl = null;
var acpNewSectionInFlight = false;
var acpNewAbortCtrl = null;
var acpSectionsViewMode = "list";
try {
  var _savedSecView = localStorage.getItem("acp_sections_view_mode");
  if (_savedSecView === "list" || _savedSecView === "grid") acpSectionsViewMode = _savedSecView;
} catch (_) {}
var acpCommittedMovableOrder = [];
var acpPendingSectionOrder = null;
var acpMovableGroupsByFile = {};
var acpMovableGroupById = {};
var acpReorderAbortCtrl = null;
var acpDraggingSectionId = null;
var acpSectionRemoving = false;
var acpRemoveAbortCtrl = null;
var acpPendingRemoveSecId = "";
var acpInvalidatedFiles = {};

function acpResolveActiveClientSlug() {
  var explicitRaw = (typeof window !== "undefined" && window.ACP_CURRENT_CLIENT != null)
    ? String(window.ACP_CURRENT_CLIENT).trim()
    : "";
  if (explicitRaw) {
    if (explicitRaw === "__CLIENT_SLUG__" || !/^[a-z0-9-]+$/i.test(explicitRaw)) {
      return "";
    }
    return explicitRaw.toLowerCase();
  }
  var siteParam = "";
  try {
    var usp = new URLSearchParams(window.location.search || "");
    siteParam = (usp.get("site") || "").replace(/^sites\//, "").trim();
  } catch (_) {}
  if (siteParam) {
    if (!/^[a-z0-9-]+$/i.test(siteParam)) {
      return "";
    }
    return siteParam.toLowerCase();
  }
  var activeJob = (typeof getActiveJob === "function") ? getActiveJob() : null;
  var activeJobSlug = (activeJob && activeJob.folder) ? String(activeJob.folder).trim() : "";
  var profileSlug = (typeof ACP_CLIENT_PROFILE !== "undefined" && ACP_CLIENT_PROFILE && ACP_CLIENT_PROFILE.slug)
    ? String(ACP_CLIENT_PROFILE.slug).trim()
    : ((window.ACP_CLIENT_PROFILE && window.ACP_CLIENT_PROFILE.slug) ? String(window.ACP_CLIENT_PROFILE.slug).trim() : "");
  var pathSeg = "";
  try {
    var segs = (window.location.pathname || "").split("/").filter(Boolean);
    if (segs.length > 0 && segs[0] !== "cockpit-app.html" && segs[0] !== "webpilot") {
      pathSeg = segs[0];
    }
  } catch (_) {}
  var cand = activeJobSlug || profileSlug || pathSeg;
  if (!cand || cand === "__CLIENT_SLUG__" || !/^[a-z0-9-]+$/i.test(cand)) {
    return "";
  }
  return cand.toLowerCase();
}

function acpDecodeBasicHtmlEntities(rawStr) {
  if (!rawStr) return "";
  return String(rawStr)
    .replace(/&szlig;/gi, "\u00df")
    .replace(/&mdash;/gi, "\u2014")
    .replace(/&ndash;/gi, "\u2013")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#0*([0-9]+);/g, function(_, dec) {
      var code = parseInt(dec, 10);
      return (code >= 0 && code <= 0x10FFFF) ? String.fromCodePoint(code) : _;
    })
    .replace(/&#x0*([0-9a-f]+);/gi, function(_, hex) {
      var code = parseInt(hex, 16);
      return (code >= 0 && code <= 0x10FFFF) ? String.fromCodePoint(code) : _;
    });
}

function acpGetAvailableImagePaths(limit) {
  var maxItems = limit || 40;
  var list = [];
  var seen = {};
  if (typeof ACP_BILDER !== "undefined" && Array.isArray(ACP_BILDER)) {
    for (var i = 0; i < ACP_BILDER.length && list.length < maxItems; i++) {
      var b = ACP_BILDER[i];
      var rel = (b && (b.rel_path || b.filename)) ? String(b.rel_path || b.filename).trim() : "";
      if (rel && !seen[rel]) {
        seen[rel] = true;
        list.push(rel);
      }
    }
  }
  return list;
}

function acpGetKnownSitePages() {
  var knownMap = {};
  var rootList = [];
  var rootSeen = {};

  function addPageCandidate(rawPath) {
    if (!rawPath) return;
    var clean = String(rawPath).trim();
    try { clean = decodeURIComponent(clean); } catch (_) {}
    clean = clean.split("#")[0].split("?")[0].trim();
    if (!clean || /^(?:https?:|mailto:|tel:|#|javascript:|vbscript:|data:)/i.test(clean)) return;
    if (clean.indexOf("/") === 0) return;
    var norm = clean.replace(/^\.\//, "");
    var low = norm.toLowerCase();
    if (!/\.html$/i.test(low)) return;
    if (low === "cockpit.html" || low === "404.html" || low === "cockpit-app.html") return;
    knownMap[low] = true;
    if (norm.indexOf("/") === -1 && !rootSeen[low]) {
      rootSeen[low] = true;
      rootList.push(norm);
    }
  }

  if (typeof ACP_STELLEN !== "undefined" && Array.isArray(ACP_STELLEN)) {
    for (var i = 0; i < ACP_STELLEN.length; i++) {
      var st = ACP_STELLEN[i];
      if (st && st.datei) addPageCandidate(st.datei);
    }
  }

  var iframe = document.getElementById("acp-widget-viewport");
  var doc = null;
  try {
    doc = iframe ? (iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document)) : null;
  } catch (_) {}
  if (doc && doc.querySelectorAll) {
    var anchors = doc.querySelectorAll("a[href]");
    for (var j = 0; j < anchors.length; j++) {
      addPageCandidate(anchors[j].getAttribute("href") || "");
    }
  }

  rootList.sort(function(a, b) {
    if (a.toLowerCase() === "index.html") return -1;
    if (b.toLowerCase() === "index.html") return 1;
    return a.localeCompare(b);
  });

  return {
    list: rootList,
    knownMap: knownMap,
    hasPool: rootList.length >= 1
  };
}

function acpGetKnownContactLinks() {
  var list = [];
  var seen = {};
  var dummyRe = /beispiel-|beispiel\.|@beispiel|example\.|deine-domain|ihre-domain|musterfirma|your-domain|placeholder\.|test@test\./i;
  var iframe = document.getElementById("acp-widget-viewport");
  var doc = null;
  try {
    doc = iframe ? (iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document)) : null;
  } catch (_) {}
  if (doc && doc.querySelectorAll) {
    var anchors = doc.querySelectorAll("a[href^='mailto:'], a[href^='tel:']");
    for (var i = 0; i < anchors.length && list.length < 6; i++) {
      var href = String(anchors[i].getAttribute("href") || "").trim();
      var low = href.toLowerCase();
      if (!href || dummyRe.test(low) || seen[low]) continue;
      seen[low] = true;
      list.push(href);
    }
  }
  return list;
}

function acpGetSafeHeaderDivHint(cssCtx) {
  var list = (cssCtx && Array.isArray(cssCtx.classes)) ? cssCtx.classes : [];
  var candidates = ["section-header", "section-head", "sec-head"];
  for (var i = 0; i < candidates.length; i++) {
    var c = candidates[i];
    for (var j = 0; j < list.length; j++) {
      var norm = String(list[j] || "").trim().replace(/^\./, "");
      if (norm === c) return '<div class="' + c + '">';
    }
  }
  return "<div>";
}

function acpExtractRootSectionAttrs(rawOpenTag) {
  var tag = String(rawOpenTag || "");
  var mDs = /\sdata-section\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i.exec(tag);
  var mId = /\sid\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i.exec(tag);
  return {
    dataSection: mDs ? String(mDs[1] !== undefined ? mDs[1] : (mDs[2] !== undefined ? mDs[2] : (mDs[3] || ""))).trim() : "",
    id: mId ? String(mId[1] !== undefined ? mId[1] : (mId[2] !== undefined ? mId[2] : (mId[3] || ""))).trim() : ""
  };
}

function acpSyncRootSectionIdentity(cleanHtml, targetSecId, origHadMatchingId) {
  var s = String(cleanHtml || "");
  var target = String(targetSecId || "").trim();
  if (!target) return s;
  var firstLt = s.indexOf("<");
  if (firstLt === -1) return s;
  var inQuote = "";
  var gt = -1;
  for (var i = firstLt + 1; i < s.length; i++) {
    var ch = s.charAt(i);
    if (inQuote) {
      if (ch === inQuote) inQuote = "";
    } else if (ch === '"' || ch === "'") {
      inQuote = ch;
    } else if (ch === ">") {
      gt = i;
      break;
    }
  }
  if (gt === -1) return s;
  var openTag = s.slice(firstLt, gt + 1);
  var attrs = acpExtractRootSectionAttrs(openTag);
  var updated = openTag;
  if (/\sdata-section\s*=/i.test(updated)) {
    updated = updated.replace(/(\sdata-section\s*=\s*)(?:"[^"]*"|'[^']*'|[^\s"'>]+)/i, '$1"' + target + '"');
  } else {
    updated = updated.replace(/^<([a-zA-Z][a-zA-Z0-9:-]*)/, '<$1 data-section="' + target + '"');
  }
  var hasIdAttr = /\sid\s*=/i.test(updated);
  if (hasIdAttr && attrs.id.toLowerCase() !== target.toLowerCase()) {
    updated = updated.replace(/(\sid\s*=\s*)(?:"[^"]*"|'[^']*'|[^\s"'>]+)/i, '$1"' + target + '"');
  } else if (!hasIdAttr && origHadMatchingId) {
    updated = updated.replace(/^<([a-zA-Z][a-zA-Z0-9:-]*)/, '<$1 id="' + target + '"');
  }
  return s.slice(0, firstLt) + updated + s.slice(gt + 1);
}

function acpBuildWebsiteContractBlock(opts) {
  var o = opts || {};
  var cssCtx = o.cssCtx || (typeof acpExtractClientCssContextFromIframe === "function"
    ? acpExtractClientCssContextFromIframe()
    : { classes: [".section-wrap", ".section-inner", ".section-header", ".section-kicker", ".section-title", ".section-desc", ".her-card", ".btn-cta"], tokens: [] });
  var pages = acpGetKnownSitePages();
  var pageList = pages.list.slice();
  if (o.newPageSlug) {
    var npFile = String(o.newPageSlug).trim().toLowerCase() + ".html";
    if (!pages.knownMap[npFile]) pageList.push(npFile);
  }
  var contacts = acpGetKnownContactLinks();
  var availImgs = acpGetAvailableImagePaths(40);
  var totalPoolCount = (typeof ACP_BILDER !== "undefined" && Array.isArray(ACP_BILDER)) ? ACP_BILDER.length : availImgs.length;
  var extraImgHint = (totalPoolCount > availImgs.length) ? (" (+" + (totalPoolCount - availImgs.length) + " weitere im Bild-Manager)") : "";
  var activeFile = o.activeFile ? String(o.activeFile) : "";
  var subfolderNote = (activeFile && activeFile.indexOf("/") !== -1)
    ? (" (Hinweis Unterordner '" + activeFile + "': Root-Seiten mit '../' verlinken, z. B. '../kontakt.html')")
    : "";

  return (
    "- ECHTE CSS-KLASSEN DIESER WEBSITE (NIEMALS eigene Klassen erfinden): " + cssCtx.classes.join(", ") + "\n" +
    "- ECHTE SEITEN & LINKS DIESER WEBSITE" + subfolderNote + ": " + (pageList.length > 0 ? pageList.join(", ") : "index.html") +
      ". Erfinde NIEMALS nicht existierende Seiten (wie leistungen.html), KEINE Platzhalter-Domains (beispiel-..., example.com), KEINEN fuehrenden '/' (/kontakt.html) und KEINE leeren Button-Links (href=\"#\").\n" +
    (contacts.length > 0 ? ("- ECHTE KONTAKT-LINKS DIESER WEBSITE: " + contacts.join(", ") + "\n") : "") +
    "- ECHTE BILDER & PLATZHALTER (STRIKT): " + (availImgs.length > 0 ? (availImgs.join(", ") + extraImgHint) : "(keine hochgeladen – nutze zwingend den Bildplatzhalter)") +
      ". NIEMALS Bildpfade erfinden (wie logos/partner-1.svg), NIEMALS externe/protokollrelative Bild-URLs (https://..., //...) in src/srcset/poster/CSS url(...), NIEMALS 1x1-GIFs oder grosse <svg>-Attrappen. Fuer neue Bilder IMMER genau diesen klickbaren Platzhalter (mit einmaligem data-slot) nutzen:\n" +
      "  <div data-acp-image-placeholder=\"true\" data-slot=\"<eindeutiger_slot_name>\" style=\"width:100%; aspect-ratio:16/9; border:1px dashed rgba(148,163,184,0.45); border-radius:8px; display:flex; align-items:center; justify-content:center; padding:16px;\">Bildplatzhalter</div>\n" +
    "- FORMULARE & FLUIDES GRID: NIEMALS tote <form>-Tags (ohne Handler oder .php/https://-action) einbauen – verlinke stattdessen per Button auf die Kontaktseite! NIEMALS inline style=\"grid-template-columns: ...\" verwenden (zerstoert Smartphone-Ansicht!).\n" +
    "- STRUKTUR & SPRACHE: NIEMALS <style>, <script>, <!DOCTYPE>, <html>, <head>, <body>, <iframe>, <link>, <meta> sowie NIEMALS <header> oder <footer> in Inhalts-Sektionen (" + acpGetSafeHeaderDivHint(cssCtx) + " nutzen!). 100 % Schweizer Hochdeutsch ('ss' statt Eszett, kein langer englischer Gedankenstrich Em-Dash)."
  );
}

function acpBuildServerAirbagValidationObj(payload, fallbackMsg, opts) {
  var p = payload || {};
  var o = opts || {};
  var code = p.airbag_code || p.code || "";
  var issues = Array.isArray(p.airbag_issues) && p.airbag_issues.length > 0 ? p.airbag_issues.slice() : [];
  if (!code && !issues.length) return null;
  if (!issues.length && fallbackMsg) issues.push(String(fallbackMsg));
  return {
    ok: false,
    code: code || "SERVER_AIRBAG",
    error: String(fallbackMsg || issues[0] || ""),
    issues: issues,
    mode: o.mode || p.mode || "replace",
    newPageSlug: o.newPageSlug || p.newPageSlug || ""
  };
}

function acpGroupAirbagIssues(issues) {
  if (!Array.isArray(issues) || issues.length === 0) return [];
  var missingImgs = [];
  var externalImgs = [];
  var placeholderImgs = [];
  var others = [];
  var seenOther = {};

  for (var i = 0; i < issues.length; i++) {
    var msg = String(issues[i] || "").trim();
    if (!msg) continue;
    var mMiss = /^Bildpfad '([^']+)' existiert auf dieser Website nicht/i.exec(msg);
    if (mMiss) {
      if (missingImgs.indexOf(mMiss[1]) === -1) missingImgs.push(mMiss[1]);
      continue;
    }
    var mExt = /^Externe oder protokollrelative Bild-URL '([^']+)'/i.exec(msg);
    if (mExt) {
      if (externalImgs.indexOf(mExt[1]) === -1) externalImgs.push(mExt[1]);
      continue;
    }
    var mFake = /^Platzhalter-Bild-URL '([^']+)'/i.exec(msg);
    if (mFake) {
      if (placeholderImgs.indexOf(mFake[1]) === -1) placeholderImgs.push(mFake[1]);
      continue;
    }
    if (!seenOther[msg]) {
      seenOther[msg] = true;
      others.push(msg);
    }
  }

  var grouped = [];
  function formatGroup(list, singleTpl, multiTpl) {
    if (list.length === 0) return;
    if (list.length === 1) {
      grouped.push(singleTpl(list[0]));
      return;
    }
    var shown = list.slice(0, 12).map(function(x) { return "'" + x + "'"; }).join(", ");
    var rest = list.length > 12 ? (" (+" + (list.length - 12) + " weitere)") : "";
    grouped.push(multiTpl(list.length, shown + rest));
  }

  formatGroup(
    missingImgs,
    function(u) { return "Bildpfad '" + u + "' existiert auf dieser Website nicht – nutze ein vorhandenes Bild oder einen FastSite-Bildplatzhalter."; },
    function(n, s) { return n + " nicht existierende Bildpfade (" + s + ") – ALLE durch vorhandene Bilder oder klickbare FastSite-Bildplatzhalter ersetzen."; }
  );
  formatGroup(
    externalImgs,
    function(u) { return "Externe oder protokollrelative Bild-URL '" + u + "' ist verboten – nutze ein vorhandenes lokales Bild oder einen FastSite-Bildplatzhalter."; },
    function(n, s) { return n + " externe/protokollrelative Bild-URLs (" + s + ") – ALLE durch vorhandene lokale Bilder oder klickbare FastSite-Bildplatzhalter ersetzen."; }
  );
  formatGroup(
    placeholderImgs,
    function(u) { return "Platzhalter-Bild-URL '" + u + "' ist nicht erlaubt – nutze ein vorhandenes Bild oder einen FastSite-Bildplatzhalter."; },
    function(n, s) { return n + " Platzhalter-Bild-URLs (" + s + ") – ALLE durch echte Bilder oder klickbare FastSite-Bildplatzhalter ersetzen."; }
  );

  for (var j = 0; j < others.length; j++) {
    grouped.push(others[j]);
  }
  return grouped;
}

function acpAutoFixAirbagHtml(rawHtml, opts) {
  if (typeof rawHtml !== "string" || !rawHtml.trim()) {
    return { html: typeof rawHtml === "string" ? rawHtml : "", changed: false, fixCount: 0, imgFixes: 0, linkFixes: 0, langFixes: 0, summaryParts: [] };
  }
  var o = opts || {};
  var mode = o.mode ? String(o.mode).toLowerCase() : "replace";
  var working = rawHtml.trim();

  // 1. Mode-bewusstes Abschälen von Markdown-Codefences & KI-Begleittext
  var fenceMatches = [];
  var fenceRe = /```(?:html|xml|htm)?\s*\r?\n?([\s\S]*?)```/gi;
  var fm;
  while ((fm = fenceRe.exec(working)) !== null) {
    if (fm[1] && fm[1].trim()) fenceMatches.push(fm[1].trim());
  }
  if (fenceMatches.length > 0) {
    working = (mode === "new-page") ? fenceMatches.join("\n\n") : fenceMatches[0];
  } else {
    var secBlocks = working.match(/<section\b[\s\S]*?<\/section>/gi);
    if (secBlocks && secBlocks.length > 0) {
      var firstIdx = working.toLowerCase().indexOf("<section");
      var lastClose = working.toLowerCase().lastIndexOf("</section>");
      var hasPreambleOrTail = (firstIdx > 0 || (lastClose !== -1 && lastClose + 10 < working.length));
      if (hasPreambleOrTail) {
        working = (mode === "new-page") ? secBlocks.join("\n\n") : secBlocks[0];
      }
    }
  }

  // 2. Kommentare, <script> und <style> vor jeder Mutation schützen
  var protectedChunks = [];
  function stashProtected(match) {
    var idx = protectedChunks.length;
    protectedChunks.push(match);
    return "\u0000ACP_PROT_" + idx + "\u0000";
  }
  working = working
    .replace(/<!--[\s\S]*?-->/g, stashProtected)
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, stashProtected)
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, stashProtected);

  // 3. Vorhandene data-slot-Namen sammeln (Eindeutigkeit garantieren)
  var usedSlots = {};
  var slotScanRe = /\sdata-slot\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi;
  var sm;
  while ((sm = slotScanRe.exec(working)) !== null) {
    var sv = String(sm[1] !== undefined ? sm[1] : (sm[2] !== undefined ? sm[2] : (sm[3] || ""))).trim().toLowerCase();
    if (sv) usedSlots[sv] = true;
  }

  function allocUniqueSlot(rawHint) {
    var base = String(rawHint || "").trim().toLowerCase()
      .replace(/^.*[\/\\]/, "")
      .replace(/\.[a-z0-9]{1,6}(?:[?#].*)?$/i, "")
      .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/\u00df/g, "ss")
      .replace(/[^a-z0-9_]+/g, "_")
      .replace(/^_+|_+$/g, "");
    if (!base) base = "bild_platzhalter";
    base = base.slice(0, 42).replace(/_+$/g, "") || "bild_platzhalter";
    if (!usedSlots[base]) {
      usedSlots[base] = true;
      return base;
    }
    var n = 2;
    while (usedSlots[base + "_" + n]) n++;
    var finalSlot = base + "_" + n;
    usedSlots[finalSlot] = true;
    return finalSlot;
  }

  // 4. Ungültige <img>-Tags (fehlend, extern, leer, 1x1-GIF, Fake-Host) -> klickbarer FastSite-Bildplatzhalter
  var imgPool = o.imgPool || (typeof acpCollectKnownIframeImages === "function" ? acpCollectKnownIframeImages() : { knownMap: {}, hasPool: false });
  var fakeImgHosts = Array.isArray(o.fakeImgHosts)
    ? o.fakeImgHosts
    : ["via.placeholder.com", "placehold.co", "placeholder.com", "picsum.photos", "dummyimage.com", "unsplash.com", "pexels.com", "pixabay.com", "shutterstock.com", "istockphoto.com", "example.com", "beispiel-"];

  function normMedia(rawVal) {
    var dec = (typeof acpDecodeBasicHtmlEntities === "function") ? acpDecodeBasicHtmlEntities(String(rawVal || "")) : String(rawVal || "");
    try { dec = decodeURIComponent(dec); } catch (_) {}
    return dec.replace(/[\u0000-\u0020]+/g, "").toLowerCase();
  }

  function isInvalidImgSrc(rawSrc) {
    var trimmed = String(rawSrc || "").trim();
    if (!trimmed) return true;
    var norm = normMedia(trimmed);
    if (norm.indexOf("r0lgodlhaqab") !== -1 || norm.indexOf("data:image/svg+xml") === 0) return true;
    if (/^(?:https?:|\/\/)/i.test(norm)) return true;
    for (var fi = 0; fi < fakeImgHosts.length; fi++) {
      if (norm.indexOf(fakeImgHosts[fi]) !== -1) return true;
    }
    var schM = /^([a-z0-9+.-]+):/i.exec(norm);
    if (schM && schM[1] !== "data") return true;
    if (norm.indexOf("data:") !== 0 && imgPool && imgPool.hasPool) {
      var np = (typeof acpDecodeBasicHtmlEntities === "function") ? acpDecodeBasicHtmlEntities(trimmed) : trimmed;
      try { np = decodeURIComponent(np); } catch (_) {}
      np = np.replace(/^\/+/, "").split("#")[0].split("?")[0].toLowerCase();
      if (np && (!imgPool.knownMap || !imgPool.knownMap[np])) return true;
    }
    return false;
  }

  var imgFixes = 0;
  var imgTagRe = /<img\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
  working = working.replace(imgTagRe, function(tagStr) {
    var srcM = /\ssrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i.exec(tagStr);
    var rawSrc = srcM ? String(srcM[1] !== undefined ? srcM[1] : (srcM[2] !== undefined ? srcM[2] : (srcM[3] || ""))).trim() : "";
    if (!isInvalidImgSrc(rawSrc)) return tagStr;
    var existingSlotM = /\sdata-slot\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i.exec(tagStr);
    var existingSlot = existingSlotM ? String(existingSlotM[1] || existingSlotM[2] || existingSlotM[3] || "").trim().toLowerCase() : "";
    var altM = /\salt\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(tagStr);
    var altHint = altM ? String(altM[1] !== undefined ? altM[1] : (altM[2] || "")).trim() : "";
    var slotName = existingSlot ? existingSlot.replace(/[^a-z0-9_]+/g, "_").slice(0, 48) : allocUniqueSlot(rawSrc || altHint || "bild_platzhalter");
    if (existingSlot) usedSlots[slotName] = true;
    imgFixes++;
    return '<div data-acp-image-placeholder="true" data-slot="' + slotName + '" style="width:100%; aspect-ratio:16/9; border:1px dashed rgba(148,163,184,0.45); border-radius:8px; display:flex; align-items:center; justify-content:center; padding:16px;">Bildplatzhalter</div>';
  });

  // 4b. Paarige, landmark-sichere Umwandlung von <header>/<footer> in Inhalts-Sektionen -> <div> (Safari-sicher, 0 Lookbehinds)
  var landmarkFixes = 0;
  var afSecIdLow = String(o.secId || "").trim().toLowerCase();
  var afExpTagLow = String(o.expectedRootTag || "").trim().toLowerCase();
  var afFixedIds = { "header": true, "top-bar": true, "site-header": true, "footer": true, "site-footer": true };
  var afIsFixedLandmark = Boolean(mode === "replace" && (afFixedIds[afSecIdLow] || afExpTagLow === "header" || afExpTagLow === "footer"));
  if (!afIsFixedLandmark) {
    var lmTagRe = /<(\/?)(header|footer)(?=[\s>])(?:[^>\"']|\"[^\"]*\"|'[^']*')*>/gi;
    var lmStacks = { header: [], footer: [] };
    var lmPairs = [];
    var lmm;
    while ((lmm = lmTagRe.exec(working)) !== null) {
      var isClose = lmm[1] === "/";
      var tName = lmm[2].toLowerCase();
      if (!isClose) {
        lmStacks[tName].push({ start: lmm.index, end: lmm.index + lmm[0].length, raw: lmm[0], name: tName });
      } else if (lmStacks[tName].length > 0) {
        var openTok = lmStacks[tName].pop();
        lmPairs.push({ open: openTok, close: { start: lmm.index, end: lmm.index + lmm[0].length, raw: lmm[0], name: tName } });
      }
    }
    if (lmPairs.length > 0) {
      var edits = [];
      for (var lpi = 0; lpi < lmPairs.length; lpi++) {
        var pr = lmPairs[lpi];
        var newOpen = pr.open.raw.replace(/^<(header|footer)/i, "<div");
        edits.push({ start: pr.open.start, end: pr.open.end, text: newOpen });
        edits.push({ start: pr.close.start, end: pr.close.end, text: "</div>" });
        landmarkFixes++;
      }
      edits.sort(function(a, b) { return b.start - a.start; });
      for (var ei = 0; ei < edits.length; ei++) {
        working = working.slice(0, edits[ei].start) + edits[ei].text + working.slice(edits[ei].end);
      }
    }
  }

  // 5. Führendes '/' bei internen .html-Links entfernen (strikt ohne '//example.com')
  var linkFixes = 0;
  var aTagRe = /<a\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
  working = working.replace(aTagRe, function(aTag) {
    return aTag.replace(/(\shref\s*=\s*)(?:"([^"]*)"|'([^']*)')/i, function(full, prefix, dq, sq) {
      var quote = (dq !== undefined) ? '"' : "'";
      var val = (dq !== undefined) ? dq : sq;
      var trimmed = String(val || "").trim();
      if (/^\/[^/]+\.html(?:[?#]|$)/i.test(trimmed)) {
        linkFixes++;
        return prefix + quote + trimmed.replace(/^\/+/, "") + quote;
      }
      return full;
    });
  });

  // 6. Schweizer Sprach-Glättung NUR in sichtbaren Textknoten (Safari-sicher, 0 Lookbehinds!)
  var langFixes = 0;
  var parts = working.split(/(<(?:[^>"']|"[^"]*"|'[^']*')*>)/g);
  for (var pi = 0; pi < parts.length; pi += 2) {
    var seg = parts[pi];
    if (!seg) continue;
    seg = seg.replace(/(?:\u00df|&szlig;|&#223;|&#xdf;)/gi, function() {
      langFixes++;
      return "ss";
    });
    seg = seg.replace(/(\.)?(?:\u2014|&mdash;|&#8212;|&#x2014;)/gi, function(m, dot) {
      if (dot) return m;
      langFixes++;
      return "\u2013";
    });
    parts[pi] = seg;
  }
  working = parts.join("");

  // 7. Geschützte Kommentare/Scripts/Styles unverändert restaurieren
  working = working.replace(/\u0000ACP_PROT_(\d+)\u0000/g, function(_, idxStr) {
    return protectedChunks[parseInt(idxStr, 10)] || "";
  });

  var fixCount = imgFixes + linkFixes + langFixes + landmarkFixes;
  var summaryParts = [];
  if (landmarkFixes > 0) summaryParts.push(landmarkFixes + "x <header>/<footer> in <div> umgewandelt");
  if (imgFixes > 0) summaryParts.push(imgFixes + " Bildplatzhalter eingesetzt");
  if (linkFixes > 0) summaryParts.push(linkFixes + (linkFixes === 1 ? " Link-Pfad korrigiert" : " Link-Pfade korrigiert"));
  if (langFixes > 0) summaryParts.push(langFixes + (langFixes === 1 ? " Schweizer Sprach-Korrektur" : " Schweizer Sprach-Korrekturen"));

  return {
    html: working,
    changed: fixCount > 0,
    fixCount: fixCount,
    imgFixes: imgFixes,
    linkFixes: linkFixes,
    langFixes: langFixes,
    landmarkFixes: landmarkFixes,
    summaryParts: summaryParts
  };
}

function acpInspectTopLevelHtmlRoots(htmlStr) {
  var cleaned = String(htmlStr || "").replace(/<!--[\s\S]*?-->/g, " ");
  var voidTags = {
    area: true, base: true, br: true, col: true, embed: true, hr: true,
    img: true, input: true, link: true, meta: true, param: true,
    source: true, track: true, wbr: true
  };
  var roots = [];
  var depth = 0;
  var unbalanced = false;
  var i = 0;
  var len = cleaned.length;
  while (i < len) {
    var lt = cleaned.indexOf("<", i);
    if (lt === -1) break;
    var nextCh = cleaned.charAt(lt + 1);
    if (nextCh === "!" || nextCh === "?") {
      var gtDecl = cleaned.indexOf(">", lt + 2);
      if (gtDecl === -1) break;
      i = gtDecl + 1;
      continue;
    }
    var j = lt + 1;
    var quote = "";
    while (j < len) {
      var ch = cleaned.charAt(j);
      if (quote) {
        if (ch === quote) quote = "";
      } else {
        if (ch === '"' || ch === "'") quote = ch;
        else if (ch === ">") break;
      }
      j++;
    }
    if (j >= len) break;
    var rawTag = cleaned.slice(lt, j + 1);
    var inner = cleaned.slice(lt + 1, j).trim();
    i = j + 1;
    if (!inner) continue;
    var isClose = inner.charAt(0) === "/";
    var mName = isClose ? /^\/\s*([a-zA-Z][a-zA-Z0-9:-]*)/.exec(inner) : /^([a-zA-Z][a-zA-Z0-9:-]*)/.exec(inner);
    if (!mName) continue;
    var tagName = mName[1].toLowerCase();
    var isSelfClosing = !isClose && /\/\s*$/.test(inner);
    if (isClose) {
      if (voidTags[tagName]) continue;
      if (depth > 0) depth--;
      else unbalanced = true;
    } else {
      if (depth === 0) {
        roots.push({ tag: tagName, rawOpen: rawTag });
      }
      if (!voidTags[tagName] && !isSelfClosing) {
        depth++;
      }
    }
  }
  return { roots: roots, unbalanced: unbalanced || depth !== 0 };
}

function acpExtractLocalImgSrcsFromHtml(htmlStr) {
  var map = {};
  var cleaned = String(htmlStr || "").replace(/<!--[\s\S]*?-->/g, " ");
  var imgRe = /<img\b([^>]*)>/gi;
  var m;
  while ((m = imgRe.exec(cleaned)) !== null) {
    var attrs = m[1] || "";
    var sm = /(?:^|\s)src\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i.exec(attrs);
    if (!sm) continue;
    var raw = acpDecodeBasicHtmlEntities(sm[1] || sm[2] || sm[3] || "");
    var norm = String(raw).trim().replace(/^\/+/, "").split("#")[0].split("?")[0].toLowerCase();
    if (!norm || norm.indexOf("data:") === 0 || norm.indexOf("http://") === 0 || norm.indexOf("https://") === 0 || norm.indexOf("//") === 0) {
      continue;
    }
    map[norm] = true;
  }
  return Object.keys(map);
}

function acpBuildAirbagCorrectionPrompt(validation, opts) {
  var v = validation || {};
  var o = opts || {};
  var mode = o.mode || v.mode || "replace";
  var newPageSlug = o.newPageSlug || v.newPageSlug || "";
  var issues = (Array.isArray(v.issues) && v.issues.length > 0)
    ? v.issues
    : (v.error ? [v.error] : ["Unzulaessige HTML- oder Design-Struktur erkannt."]);
  var cssCtx = (typeof acpExtractClientCssContextFromIframe === "function")
    ? acpExtractClientCssContextFromIframe()
    : { classes: [".section-wrap", ".section-inner", ".section-header", ".section-kicker", ".section-title", ".section-desc", ".her-card", ".btn-cta"], tokens: [] };
  var pages = acpGetKnownSitePages();
  var pageList = pages.list.slice();
  if (newPageSlug) {
    var npf = String(newPageSlug).trim().toLowerCase() + ".html";
    if (!pages.knownMap[npf]) pageList.push(npf);
  }
  var contacts = acpGetKnownContactLinks();
  var availImgs = acpGetAvailableImagePaths(40);
  var imgLine = availImgs.length > 0
    ? availImgs.join(", ")
    : "(aktuell keine hochgeladenen Bilder im Pool – nutze unbedingt den Bildplatzhalter unten!)";

  var groupedIssues = acpGroupAirbagIssues(issues);
  var issueBlock = groupedIssues.slice(0, 30).map(function(it, idx) {
    return (idx + 1) + ". " + String(it);
  }).join("\n");

  var isStructuralOrLoss = (v.code === "MULTI_ROOT_FRAGMENT" || v.code === "MISSING_SECTION_WRAPPER" || v.code === "MASSIVE_CONTENT_LOSS");
  var outputTargetText = (mode === "new-page")
    ? "Bitte gib mir die Sektionen JETZT korrigiert und komplett als saubere <section data-section=\"...\" id=\"...\">...</section>-Bloecke aus und halte dich STRIKT an diese Regeln:"
    : (isStructuralOrLoss
        ? "WICHTIG: Gib mir JETZT EXAKT EINEN vollständigen <section id=\"...\" data-section=\"...\">...</section>-Block aus, der ALLE bestehenden Einträge und Bilder 1:1 behält (nicht abkürzen und keine losen Einzel-<div>s!). Halte dich STRIKT an diese Regeln:"
        : "Bitte gib mir denselben Abschnitt JETZT korrigiert und komplett in einem einzigen <section ...>...</section>-Codeblock aus und halte dich STRIKT an diese Regeln:");

  return (
    "ACHTUNG: Der FastSite-Airbag hat deine letzte HTML-Antwort wegen folgender Verstoessen gegen die Website-Vorgaben blockiert:\n" +
    issueBlock + "\n\n" +
    outputTargetText + "\n" +
    "1. VERBOTENE TAGS: NIEMALS <style>, <script>, <iframe>, <link>, <meta>, <!DOCTYPE>, <html>, <head>, <body> sowie NIEMALS <header> oder <footer> innerhalb einer Inhalts-Sektion verwenden (nutze " + acpGetSafeHeaderDivHint(cssCtx) + " statt <header>).\n" +
    "2. NUR ECHTE CSS-KLASSEN DIESER WEBSITE: Erfinde KEINE eigenen Klassennamen (wie __grid, __inner, __header). Nutze ausschliesslich vorhandene Klassen dieser Seite:\n" +
    "   " + cssCtx.classes.join(", ") + "\n" +
    "3. LINKS & KONTAKT: Nutze fuer interne Links ausschliesslich existierende Seiten dieser Website (ohne fuehrenden '/'): " + (pageList.join(", ") || "index.html") + ".\n" +
    (contacts.length > 0 ? ("   Echte Kontakt-Links: " + contacts.join(", ") + "\n") : "") +
    "   Erfinde KEINE Platzhalter-Domains (beispiel-..., example.com) und KEINE leeren Button-Links (href=\"#\").\n" +
    "4. BILDER & LOGOS (SEHR WICHTIG): Erfinde NIEMALS Bildpfade wie logos/partner-1.svg, KEINE externen/protokollrelativen URLs (https://..., //...) in src/srcset/poster/CSS url(...), und KEINE grossen <svg>-Attrappen!\n" +
    "   - Entweder nutze vorhandene echte Bildpfade dieser Website: " + imgLine + "\n" +
    "   - ODER (fuer neue Bilder/Logos, die ich danach im FastSite-Cockpit per Klick hochlade) nutze EXAKT diesen klickbaren FastSite-Platzhalter (mit einmaligem data-slot pro Bild):\n" +
    "     <div data-acp-image-placeholder=\"true\" data-slot=\"eindeutiger_bild_name\" style=\"width:100%; aspect-ratio:16/9; border:1px dashed rgba(148,163,184,0.45); border-radius:8px; display:flex; align-items:center; justify-content:center; padding:16px;\">Bildplatzhalter</div>\n" +
    "5. FORMULARE, MOBILE-GRID & SCHWEIZER SPRACHE: Keine toten/externen <form>-Tags (lieber Link auf Kontaktseite), KEIN inline style=\"grid-template-columns: ...\", und 100 % Schweizer Hochdeutsch ('ss' statt Eszett, kein langer Gedankenstrich Em-Dash)."
  );
}

function acpRenderAirbagStatusMessage(statusEl, kind, titlePrefix, messageText, validationObj, tipText, uiOpts) {
  if (!statusEl) return;
  statusEl.style.display = "block";
  statusEl.style.padding = "12px 14px";
  statusEl.style.borderRadius = "8px";
  if (kind === "error") {
    statusEl.style.color = "#fecaca";
    statusEl.style.background = "rgba(127, 29, 29, 0.34)";
    statusEl.style.border = "1px solid rgba(239, 68, 68, 0.45)";
  } else if (kind === "warn") {
    statusEl.style.color = "#fde68a";
    statusEl.style.background = "rgba(245, 158, 11, 0.12)";
    statusEl.style.border = "1px solid rgba(245, 158, 11, 0.35)";
  } else {
    statusEl.style.color = "#bbf7d0";
    statusEl.style.background = "rgba(34, 197, 94, 0.12)";
    statusEl.style.border = "1px solid rgba(34, 197, 94, 0.35)";
  }
  statusEl.innerHTML = "";

  var isAiModelRejection = !!(
    validationObj && (
      validationObj.code ||
      (Array.isArray(validationObj.issues) && validationObj.issues.length > 0)
    )
  );

  var msgWrap = document.createElement("div");
  var strongEl = document.createElement("strong");
  strongEl.style.color = kind === "error" ? "#f87171" : (kind === "warn" ? "#fbbf24" : "#4ade80");
  strongEl.textContent = isAiModelRejection
    ? "Achtung: Der HTML-Code Ihres KI-Modells entspricht nicht den FastSite-Vorgaben."
    : (titlePrefix ? (titlePrefix + " ") : "");
  msgWrap.appendChild(strongEl);
  if (!isAiModelRejection) {
    var txtSpan = document.createElement("span");
    txtSpan.textContent = String(messageText || "");
    msgWrap.appendChild(txtSpan);
  }
  statusEl.appendChild(msgWrap);

  var rawIssuesList = (validationObj && Array.isArray(validationObj.issues) && validationObj.issues.length > 0)
    ? validationObj.issues
    : (isAiModelRejection && messageText ? [String(messageText)] : []);
  var issuesList = acpGroupAirbagIssues(rawIssuesList);

  if (issuesList.length > 0) {
    var ul = document.createElement("ul");
    ul.style.margin = "8px 0 0 18px";
    ul.style.padding = "0";
    ul.style.fontSize = "12px";
    ul.style.lineHeight = "1.45";
    ul.style.color = "#fee2e2";
    var maxShown = Math.min(issuesList.length, 6);
    for (var i = 0; i < maxShown; i++) {
      var li = document.createElement("li");
      li.style.marginBottom = "3px";
      li.textContent = String(issuesList[i] || "");
      ul.appendChild(li);
    }
    if (issuesList.length > 6) {
      var liMore = document.createElement("li");
      liMore.textContent = "... und " + (issuesList.length - 6) + " weitere Punkte (im Korrektur-Auftrag vollständig enthalten).";
      ul.appendChild(liMore);
    }
    statusEl.appendChild(ul);
  }

  if (isAiModelRejection) {
    var guideDiv = document.createElement("div");
    guideDiv.style.fontSize = "12px";
    guideDiv.style.color = "#e2e8f0";
    guideDiv.style.marginTop = "8px";
    guideDiv.style.paddingTop = "8px";
    guideDiv.style.borderTop = "1px solid rgba(255,255,255,0.12)";
    guideDiv.textContent = "So lösen Sie das in 10 Sekunden selbst: 1. Klicken Sie auf «Korrektur-Auftrag für KI kopieren» · 2. Fügen Sie den Text als nächste Nachricht in Ihr KI-Modell (ChatGPT, Claude, Gemini …) ein · 3. Fügen Sie die korrigierte Antwort wieder hier ein.";
    statusEl.appendChild(guideDiv);

    var btnRow = document.createElement("div");
    btnRow.style.marginTop = "10px";
    btnRow.style.display = "flex";
    btnRow.style.flexWrap = "wrap";
    btnRow.style.gap = "8px";
    btnRow.style.alignItems = "center";

    var fixBtn = document.createElement("button");
    fixBtn.type = "button";
    fixBtn.className = "acp-btn-primary";
    fixBtn.style.fontSize = "12.5px";
    fixBtn.style.padding = "8px 14px";
    fixBtn.textContent = "Korrektur-Auftrag für KI kopieren";

    var fallbackBox = document.createElement("textarea");
    fallbackBox.readOnly = true;
    fallbackBox.rows = 5;
    fallbackBox.style.display = "none";
    fallbackBox.style.width = "100%";
    fallbackBox.style.marginTop = "8px";
    fallbackBox.style.background = "#07090e";
    fallbackBox.style.color = "#e2e8f0";
    fallbackBox.style.border = "1px solid rgba(255,255,255,0.18)";
    fallbackBox.style.borderRadius = "8px";
    fallbackBox.style.padding = "8px 10px";
    fallbackBox.style.fontSize = "11.5px";
    fallbackBox.style.fontFamily = "'JetBrains Mono', monospace";

    fixBtn.addEventListener("click", function() {
      var fixPrompt = acpBuildAirbagCorrectionPrompt(validationObj);
      var showFallback = function() {
        fallbackBox.value = fixPrompt;
        fallbackBox.style.display = "block";
        try { fallbackBox.focus(); fallbackBox.select(); } catch (_) {}
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(fixPrompt).then(function() {
          fixBtn.textContent = "Korrektur-Auftrag kopiert";
          if (typeof acpShowToast === "function") {
            acpShowToast("Korrektur-Auftrag für Ihr KI-Modell kopiert – jetzt dort einfügen.");
          }
        }).catch(showFallback);
      } else {
        showFallback();
      }
    });
    if (uiOpts && uiOpts.textareaEl && typeof uiOpts.onRevalidate === "function") {
      var afMode = uiOpts.mode || (validationObj && validationObj.mode) || "replace";
      var afSecId = uiOpts.secId || (validationObj && validationObj.secId) || "";
      var afExpectedRootTag = uiOpts.expectedRootTag || (validationObj && validationObj.expectedRootTag) || "";
      var afPreview = acpAutoFixAirbagHtml(uiOpts.textareaEl.value || "", { mode: afMode, secId: afSecId, expectedRootTag: afExpectedRootTag });
      if (afPreview.changed && afPreview.fixCount > 0) {
        var autoFixBtn = document.createElement("button");
        autoFixBtn.type = "button";
        autoFixBtn.className = "acp-btn-primary";
        autoFixBtn.setAttribute("data-acp-airbag-autofix", "true");
        autoFixBtn.style.fontSize = "12.5px";
        autoFixBtn.style.padding = "8px 14px";
        autoFixBtn.style.background = "#15803d";
        autoFixBtn.style.borderColor = "#16a34a";
        autoFixBtn.style.color = "#ffffff";
        autoFixBtn.textContent = "Automatisch reparieren (" + afPreview.fixCount + (afPreview.fixCount === 1 ? " Stelle)" : " Stellen)");
        autoFixBtn.addEventListener("click", function() {
          if (typeof uiOpts.isBusy === "function" && uiOpts.isBusy()) return;
          if (typeof uiOpts.isStale === "function" && uiOpts.isStale()) return;
          var curVal = uiOpts.textareaEl.value || "";
          var applied = acpAutoFixAirbagHtml(curVal, { mode: afMode, secId: afSecId, expectedRootTag: afExpectedRootTag });
          if (!applied.changed) return;
          uiOpts.textareaEl._acpPrevBeforeAutoFix = curVal;
          uiOpts.textareaEl.value = applied.html;
          uiOpts.onRevalidate(applied);
        });
        btnRow.appendChild(autoFixBtn);
      }
    }
    btnRow.appendChild(fixBtn);
    if (uiOpts && uiOpts.mode === "replace" && validationObj && validationObj.code === "MASSIVE_CONTENT_LOSS" && issuesList.length === 1 && typeof uiOpts.onForceContentLoss === "function") {
      var forceLossBtn = document.createElement("button");
      forceLossBtn.type = "button";
      forceLossBtn.className = "acp-btn-secondary";
      forceLossBtn.setAttribute("data-acp-airbag-force-loss", "true");
      forceLossBtn.style.fontSize = "12px";
      forceLossBtn.style.padding = "8px 12px";
      forceLossBtn.textContent = "Absichtlich komplett ersetzen";
      forceLossBtn.addEventListener("click", function() {
        if (typeof uiOpts.isBusy === "function" && uiOpts.isBusy()) return;
        if (typeof uiOpts.isStale === "function" && uiOpts.isStale()) return;
        uiOpts.onForceContentLoss();
      });
      btnRow.appendChild(forceLossBtn);
    }
    statusEl.appendChild(btnRow);
    statusEl.appendChild(fallbackBox);
  } else if (tipText) {
    var tipDiv = document.createElement("div");
    tipDiv.style.fontSize = "11.5px";
    tipDiv.style.color = "#cbd5e1";
    tipDiv.style.marginTop = "4px";
    tipDiv.textContent = tipText;
    statusEl.appendChild(tipDiv);
  }
}
function acpMakeAirbagModalUiOpts(mode, textareaEl, statusEl, extra) {
  var ex = extra || {};
  return {
    mode: mode,
    secId: ex.secId || "",
    expectedRootTag: ex.expectedRootTag || "",
    textareaEl: textareaEl,
    isBusy: ex.isBusy || null,
    isStale: ex.isStale || null,
    onRevalidate: function(applied) {
      if (typeof ex.afterApply === "function") ex.afterApply(applied);
      var reval = (typeof ex.validateFn === "function") ? ex.validateFn(textareaEl.value) : null;
      if (reval && reval.ok) {
        var summary = (applied && Array.isArray(applied.summaryParts) && applied.summaryParts.length > 0)
          ? applied.summaryParts.join(", ")
          : (applied.fixCount + " Stellen korrigiert");
        if (typeof ex.onSuccess === "function") ex.onSuccess(reval, applied);
        acpRenderAirbagStatusMessage(
          statusEl,
          "success",
          "Automatisch repariert:",
          summary + " – jetzt einfach auf Speichern klicken."
        );
      } else if (reval) {
        acpRenderAirbagStatusMessage(
          statusEl,
          "error",
          "Airbag-Schranke:",
          reval.error,
          reval,
          null,
          acpMakeAirbagModalUiOpts(mode, textareaEl, statusEl, ex)
        );
      }
    }
  };
}

var acpSelectedInlineLink = null;
var acpInlineLinkOrigHref = "";
var acpInlineRemoving = false;
var acpInlineCurrentDoc = null;

function acpEscapeHtml(str) {
  return String(str == null ? "" : str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Smart Thumbnail Error Handler: Falls Cloudflare Pages Edge das frisch hochgeladene Bild noch deployt (404),
// wird automatisch bis zu 6x alle 2.5s nachgefragt, anstatt sofort permanent 'Bild fehlt' anzuzeigen.
function acpHandleThumbError(imgEl, originalSrc) {
  if (!imgEl) return;
  var retries = parseInt(imgEl.getAttribute("data-acp-retries") || "0", 10);
  if (retries < 6) {
    imgEl.setAttribute("data-acp-retries", (retries + 1).toString());
    imgEl.style.opacity = "0.35";
    imgEl.style.filter = "grayscale(80%)";
    imgEl.style.transition = "opacity 0.3s ease, filter 0.3s ease";
    setTimeout(function() {
      if (!imgEl) return;
      var clean = (originalSrc || imgEl.getAttribute("data-original-src") || imgEl.src || "").split("?")[0];
      if (!clean) return;
      imgEl.src = clean + "?cf_t=" + Date.now();
      imgEl.onload = function() {
        imgEl.style.opacity = "1";
        imgEl.style.filter = "none";
        imgEl.removeAttribute("data-acp-retries");
      };
    }, 2500);
    return;
  }
  // Nach 6 Fehlversuchen (~15s Edge-Deployment Timeout)
  imgEl.style.opacity = "1";
  imgEl.style.filter = "none";
  imgEl.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect fill="%231e293b" width="100" height="100"/><text fill="%2364748b" x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-size="12">Bild fehlt</text></svg>';
}

// Body Scroll-Lock Manager (Verhindert doppelte Scrollbalken im Vollbildmodus)
function acpUpdateBodyModalClass() {
  var isAnyOpen = false;
  var modals = document.querySelectorAll(".acp-modal-backdrop, #acp-replace-section-modal, #acp-new-section-modal, #acp-new-page-modal");
  for (var i = 0; i < modals.length; i++) {
    if (modals[i].classList.contains("is-open") || modals[i].style.display === "flex") {
      isAnyOpen = true;
      break;
    }
  }
  if (isAnyOpen) {
    document.body.classList.add("acp-modal-open");
  } else {
    document.body.classList.remove("acp-modal-open");
  }
  var swapDock = document.getElementById("acp-swap-dock");
  var inlineDock = document.getElementById("acp-inline-edit-dock");
  var isDockOpen = (swapDock && (swapDock.classList.contains("is-open") || swapDock.classList.contains("is-visible") || swapDock.classList.contains("is-active"))) ||
                   (inlineDock && (inlineDock.classList.contains("is-open") || inlineDock.classList.contains("is-active") || inlineDock.style.display === "block"));
  if (isDockOpen) {
    document.body.classList.add("acp-dock-open");
  } else {
    document.body.classList.remove("acp-dock-open");
  }
}

// ESC Taste schliesst Tausch-Modus und alle Modals
document.addEventListener("keydown", function(e) {
  if (e.key === "Escape") {
    if (typeof acpReviewState !== "undefined" && acpReviewState.composerOpen) {
      e.preventDefault();
      if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
      if (typeof acpCancelReviewComposer === "function") acpCancelReviewComposer();
      return;
    }
    var im = document.getElementById("acp-images-modal");
    if (im && im.classList.contains("is-open")) {
      acpCloseImagesModal();
      return;
    }
    if (acpSelectedSwapImage) {
      acpCancelSwap();
      return;
    }
    var linkBar = document.getElementById("acp-inline-link-bar");
    if ((linkBar && linkBar.classList.contains("is-visible")) || acpSelectedInlineLink) {
      if (document.activeElement && document.activeElement.id === "acp-inline-link-input") {
        document.activeElement.blur();
      }
      acpDeselectInlineLink();
      return;
    }
    var rsm = document.getElementById("acp-remove-section-modal");
    if (rsm && (rsm.classList.contains("is-open") || rsm.style.display === "flex")) {
      if (!acpSectionRemoving) {
        acpCloseRemoveSectionModal();
      }
      return;
    }
    var sm = document.getElementById("acp-sections-modal");
    if (sm && sm.classList.contains("is-open")) { acpCloseSectionsModal(); return; }
    var rm = document.getElementById("acp-replace-section-modal");
    if (rm && rm.style.display !== "none") acpCloseReplaceSectionModal();
    var npm = document.getElementById("acp-new-page-modal");
    if (npm && npm.style.display !== "none" && npm.classList.contains("is-open")) {
      acpCloseNewPageModal();
      return;
    }
    var nm = document.getElementById("acp-new-section-modal");
    if (nm && nm.style.display !== "none") acpCloseNewSectionModal();
    var vpo = document.getElementById("acp-video-preview-overlay");
    if (vpo && vpo.classList.contains("is-open")) {
      acpCloseVideoPreview();
      return;
    }
    var dm = document.getElementById("acp-directory-modal");
    if (dm && dm.classList.contains("is-open")) acpToggleDirectoryModal();
    var hm = document.getElementById("acp-help-modal");
    if (hm && hm.classList.contains("is-open")) acpToggleHelpModal();
    var mm = document.getElementById("acp-modules-modal");
    if (mm && mm.classList.contains("is-open")) acpCloseModulesModal();
    var lm = document.getElementById("acp-log-modal");
    if (lm && lm.classList.contains("is-open")) acpToggleLogModal();
    var dvm = document.getElementById("designVibeModal");
    if (dvm && dvm.classList.contains("is-open")) acpCloseDesignVibeModal();
    var hmod = document.getElementById("acp-history-modal");
    if (hmod && hmod.classList.contains("is-open")) {
      if (acpHistoryRenamingSha || acpHistoryNamingCommitSha) {
        acpCancelSnapshotInlineEditors();
        return;
      }
      acpCloseHistoryModal();
      return;
    }
    if (typeof acpReviewState !== "undefined" && acpReviewState.active && typeof acpSetReviewMode === "function") {
      acpSetReviewMode(false);
    }
  }
});

// -------------------------------------------------------
// [1] STELLEN-VERWALTUNG & JOB PICKER
// -------------------------------------------------------
function getActiveJob() {
  for (var i = 0; i < ACP_STELLEN.length; i++) {
    if (ACP_STELLEN[i].id === activeJobId) return ACP_STELLEN[i];
  }
  return ACP_STELLEN[0] || {};
}

function acpCleanUrlLabel(u) {
  if (!u) return "";
  var s = String(u);
  var protoIdx = s.indexOf("://");
  if (protoIdx !== -1) {
    s = s.substring(protoIdx + 3);
  }
  if (s.charAt(s.length - 1) === "/") {
    s = s.substring(0, s.length - 1);
  }
  return s;
}

function updateLiveStatusBadge(job) {
  var wrap = document.getElementById("acp-live-badge-wrap");
  if (!wrap) return;
  if (!job) { wrap.innerHTML = ""; return; }
  
  if (job.is_live) {
    var url = job.embedded_page_url || job.live_url || "https://dachdecker-berneroberland.ch/jobs/";
    var domain = job.embedded_page_label || (job.host_label || acpCleanUrlLabel(url));
    wrap.innerHTML = '<a href="' + url + '" target="_blank" rel="noopener noreferrer" class="acp-live-status-pill is-live" title="Dieses Inserat ist öffentlich als Live-Widget eingebaut auf: ' + url + ' (Klicken, um Seite im neuen Tab zu öffnen)">' +
      '<span class="acp-live-pulse-dot"></span>' +
      '<span>LIVE · ' + domain + '</span>' +
      '<span class="acp-pill-ext">↗</span>' +
    '</a>';
  } else if (job.id && job.id.indexOf("zurbuchen") !== -1) {
    wrap.innerHTML = '<span class="acp-live-status-pill is-ready" title="Bereit zur Einbettung auf zurbuchen-holzbau.ch">' +
      '<span class="acp-draft-dot is-ready"></span>' +
      '<span>BEREIT · Zurbuchen Holzbau</span>' +
    '</span>';
  } else {
    wrap.innerHTML = '<span class="acp-live-status-pill is-draft" title="Dieser Entwurf ist noch in keiner Website als Widget eingebaut. Er steht bereit im Studio zur Bearbeitung und Einbettung.">' +
      '<span class="acp-draft-dot"></span>' +
      '<span>ENTWURF · Nicht eingebettet</span>' +
    '</span>';
  }
}
window.acpUpdateLiveBadge = updateLiveStatusBadge;

function acpToggleJobDropdown() {
  var dd = document.getElementById("acp-job-dropdown");
  var wrap = document.getElementById("acp-job-picker-wrap");
  if (!dd) return;
  var isOpen = dd.classList.contains("is-open");
  if (isOpen) {
    dd.classList.remove("is-open");
    if (wrap) wrap.classList.remove("is-open");
  } else {
    dd.classList.add("is-open");
    if (wrap) wrap.classList.add("is-open");
  }
}

document.addEventListener("click", function(e) {
  var wrap = document.getElementById("acp-job-picker-wrap");
  if (wrap && !wrap.contains(e.target)) {
    var dd = document.getElementById("acp-job-dropdown");
    if (dd) dd.classList.remove("is-open");
    wrap.classList.remove("is-open");
  }
});

function renderJobPicker() {
  var list = document.getElementById("acp-dropdown-list");
  var countEl = document.getElementById("dropdown-count");
  if (countEl) countEl.textContent = ACP_STELLEN.length;
  if (!list) return;

  var html = "";
  for (var i = 0; i < ACP_STELLEN.length; i++) {
    var j = ACP_STELLEN[i];
    var isActive = (j.id === activeJobId);
    var activeClass = isActive ? "active" : "";
    
    var badgeHtml = "";
    var targetLineHtml = "";
    if (j.is_hidden) {
      badgeHtml = '<span class="acp-badge-mini badge-hidden">AUSGEBLENDET</span>';
      targetLineHtml = '<div class="dropdown-item-target is-draft"><span class="target-bullet">○</span> <span>Für Besucher ausgeblendet</span></div>';
    } else if (j.is_live) {
      badgeHtml = '<span class="acp-badge-mini live">LIVE WIDGET</span>';
      var tgt = j.embedded_page_label || (j.embedded_page_url ? acpCleanUrlLabel(j.embedded_page_url) : 'Eingebaut');
      targetLineHtml = '<div class="dropdown-item-target is-live" title="' + (j.embedded_page_url || '') + '"><span class="target-bullet">↗</span> <span>Eingebaut: ' + tgt + '</span></div>';
    } else if (j.id && j.id.indexOf("zurbuchen") !== -1) {
      badgeHtml = '<span class="acp-badge-mini ready"> BEREIT</span>';
      targetLineHtml = '<div class="dropdown-item-target is-ready"><span class="target-bullet">○</span> <span>Bereit zur Einbettung</span></div>';
    } else {
      badgeHtml = '<span class="acp-badge-mini draft">ENTWURF</span>';
      targetLineHtml = '<div class="dropdown-item-target is-draft"><span class="target-bullet">○</span> <span>Entwurf · Nicht eingebaut</span></div>';
    }

    html += '<div class="acp-dropdown-item ' + activeClass + '" onclick="acpSwitchJob(\'' + j.id + '\'); acpToggleJobDropdown();">' +
      '<div class="dropdown-item-left">' +
        '<div class="dropdown-item-title">' + j.titel + '</div>' +
        '<div class="dropdown-item-meta"><span>' + j.firma + '</span> · <span class="dropdown-file-name">' + j.datei + '</span></div>' +
        targetLineHtml +
      '</div>' +
      '<div class="dropdown-item-right">' +
        badgeHtml +
        (isActive ? '<span class="check-icon">AKTIV</span>' : '') +
      '</div>' +
    '</div>';
  }
  list.innerHTML = html;

  var currentJob = getActiveJob();
  if (currentJob && currentJob.id) {
    var iconEl = document.getElementById("picker-current-icon");
    var titleEl = document.getElementById("picker-current-title");
    var firmEl = document.getElementById("picker-current-firm");
    if (iconEl) iconEl.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/></svg>';
    if (titleEl) titleEl.textContent = currentJob.titel;
    if (firmEl) firmEl.textContent = currentJob.firma ? currentJob.firma.split(" ")[0] : "";
    updateLiveStatusBadge(currentJob);
  }
}

function acpNormalizePageFile(rawPathOrUrl) {
  if (!rawPathOrUrl || typeof rawPathOrUrl !== "string") return "";
  var clean = rawPathOrUrl.split("?")[0].split("#")[0].trim();
  if (!clean || clean.toLowerCase() === "about:blank" || clean.toLowerCase() === "blank") return "";
  clean = clean.replace(/^https?:\/\/[^\/]+/i, "");
  var parts = clean.split("/").filter(function(p) { return !!p; });
  if (parts.length === 0) return "index.html";

  var profileSlug = (typeof ACP_CLIENT_PROFILE !== "undefined" && ACP_CLIENT_PROFILE.slug) ? String(ACP_CLIENT_PROFILE.slug).toLowerCase() : "";
  var vorschauSlug = (typeof acpGetVorschauClientSlug === "function") ? String(acpGetVorschauClientSlug(profileSlug)).toLowerCase() : "";
  var winSeg = (window.location.pathname.split("/")[1] || "").toLowerCase();

  var firstLow = parts[0].toLowerCase();
  var isSitePrefix = (
    firstLow === "sites" ||
    firstLow.indexOf("preview-") === 0 ||
    /-(?:vollversion|vv|v1|v2)$/.test(firstLow) ||
    (profileSlug && firstLow === profileSlug) ||
    (vorschauSlug && firstLow === vorschauSlug) ||
    (winSeg && firstLow === winSeg)
  );
  if (firstLow === "sites" && parts.length > 1) {
    parts = parts.slice(1);
    firstLow = parts[0].toLowerCase();
    isSitePrefix = (
      firstLow.indexOf("preview-") === 0 ||
      /-(?:vollversion|vv|v1|v2)$/.test(firstLow) ||
      (profileSlug && firstLow === profileSlug) ||
      (vorschauSlug && firstLow === vorschauSlug) ||
      (winSeg && firstLow === winSeg)
    );
  }
  var origLen = parts.length;
  if (isSitePrefix && parts.length > 1) {
    parts = parts.slice(1);
  } else if (isSitePrefix && parts.length === 1 && !/\.html$/i.test(firstLow)) {
    return "index.html";
  }

  var lastSeg = parts[parts.length - 1];
  var low = lastSeg.toLowerCase();
  var isRootIndexSlug = (
    !low ||
    low === "index" ||
    low === "index.html" ||
    low === "cockpit" ||
    low === "cockpit.html" ||
    low.indexOf("preview-") === 0 ||
    /-(?:vollversion|vv|v1|v2)$/.test(low) ||
    (profileSlug && low === profileSlug) ||
    (vorschauSlug && low === vorschauSlug) ||
    (origLen === 1 && !isSitePrefix && !/\.html$/i.test(low)) ||
    (winSeg && low === winSeg && !/\.html$/i.test(low))
  );
  if (parts.length === 1 && isRootIndexSlug) return "index.html";
  var normFile = /\.html$/i.test(lastSeg) ? lastSeg : (lastSeg + ".html");
  if (parts.length === 2 && /^[a-z0-9-]+$/i.test(parts[0])) {
    return parts[0] + "/" + normFile;
  }
  return normFile;
}

function acpComputeRelativePrefix(targetFile) {
  if (!targetFile || typeof targetFile !== "string") return "";
  var norm = targetFile.replace(/^\/+/, "");
  return norm.indexOf("/") !== -1 ? "../" : "";
}

function acpGetActualIframeFile(frame) {
  if (!frame) return "index.html";
  try {
    var win = frame.contentWindow;
    if (win && win.location) {
      var href = "";
      try { href = win.location.href || ""; } catch (_) {}
      var path = "";
      try { path = win.location.pathname || ""; } catch (_) {}
      if (href && href !== "about:blank" && path) {
        var normLive = acpNormalizePageFile(path);
        if (normLive) return normLive;
      }
    }
  } catch (_) {}

  var attrSrc = frame.getAttribute("src") || frame.src || "";
  var normAttr = acpNormalizePageFile(attrSrc);
  return normAttr || "index.html";
}

function acpUpdateStageForJob(job) {
  if (!job || !job.id) return null;
  var hostDomain = job.host_label || "dachdecker-berneroberland.ch";
  var firmaName = job.firma || "Kundenbetrieb";
  var brandColor = job.farb_akzent || "#3b82f6";

  var stageUrl = document.getElementById("acp-stage-browser-url");
  var stageLink = document.getElementById("acp-stage-external-link");
  var stagePill = document.getElementById("acp-stage-client-pill");
  var profileSlug = (typeof ACP_CLIENT_PROFILE !== "undefined" && ACP_CLIENT_PROFILE.slug) ? ACP_CLIENT_PROFILE.slug : "";
  var subfolder = job.folder || profileSlug || ((job.firma && job.firma.indexOf("Zurbuchen") !== -1) ? "zurbuchen" : "hiltbrand");
  var cleanClient = acpIsFastSiteAppHost() ? acpGetVorschauClientSlug(subfolder) : (profileSlug.replace("preview-", "") || subfolder.replace("preview-", ""));
  var edgePreviewUrl = job.edge_url || ("https://embed.magnet-xs.ch/" + subfolder + "/" + job.datei);

  var isDirectHost = acpIsFastSiteAppHost();
  var cleanPage = (job.datei || "index.html").replace(/\.html$/, "");
  if (cleanPage === "index") cleanPage = "";

  var targetLiveUrl = "";
  var displayUrl = "";

  if (job.embedded_page_url || (job.is_live && job.live_url)) {
    targetLiveUrl = job.embedded_page_url || job.live_url;
    displayUrl = targetLiveUrl.replace(/^https?:\/\//, "");
  } else if (isDirectHost) {
    targetLiveUrl = window.location.origin + "/" + cleanClient + "/" + (cleanPage ? cleanPage : "");
    displayUrl = window.location.origin.replace(/^https?:\/\//, "") + "/" + cleanClient + "/" + (cleanPage ? cleanPage : "");
  } else {
    targetLiveUrl = edgePreviewUrl;
    displayUrl = edgePreviewUrl.replace(/^https?:\/\//, "");
  }

  if (stageUrl) stageUrl.textContent = displayUrl;
  if (stageLink) {
    stageLink.href = targetLiveUrl;
    stageLink.title = "Seite im neuen Tab öffnen (" + targetLiveUrl + ")";
  }
  var topPreviewBtn = document.getElementById("acp-btn-open-preview-tab");
  if (topPreviewBtn) {
    topPreviewBtn.href = targetLiveUrl;
    topPreviewBtn.title = "Vorschau «" + (job.titel || firmaName) + "» im neuen Tab öffnen (" + targetLiveUrl + ")";
  }
  if (stagePill) stagePill.textContent = firmaName;
  return {
    hostDomain: hostDomain,
    firmaName: firmaName,
    brandColor: brandColor,
    subfolder: subfolder,
    edgePreviewUrl: edgePreviewUrl
  };
}

function acpSyncCockpitToIframeLocation(frame) {
  if (!frame || typeof ACP_STELLEN === "undefined" || !Array.isArray(ACP_STELLEN)) return;
  var livePathname = "";
  try {
    if (frame.contentWindow && frame.contentWindow.location) {
      if ((frame.contentWindow.location.href || "") === "about:blank") return;
      livePathname = frame.contentWindow.location.pathname || "";
    }
  } catch (_) {
    return;
  }
  if (!livePathname) return;

  var actualFile = acpNormalizePageFile(livePathname);
  if (!actualFile) return;

  var matchedJob = null;
  var actualLow = actualFile.toLowerCase();
  var actualBaseLow = actualLow.split("/").pop();
  for (var i = 0; i < ACP_STELLEN.length; i++) {
    var d = (ACP_STELLEN[i].datei || "").toLowerCase();
    if (d === actualLow || d === actualBaseLow) {
      matchedJob = ACP_STELLEN[i];
      break;
    }
  }
  if (!matchedJob) return;

  var prevJobId = activeJobId;
  acpScannedSections = [];
  if (matchedJob.id !== prevJobId) {
    acpCurrentPageLoadGen++;
    acpPendingSectionOrder = null;
    acpCommittedMovableOrder = [];
    if (typeof acpUpdateSectionsOrderBar === "function") acpUpdateSectionsOrderBar();
    if (acpReorderAbortCtrl) { try { acpReorderAbortCtrl.abort(); } catch(_) {} acpReorderAbortCtrl = null; }
    acpSectionReordering = false;
    if (acpRemoveAbortCtrl) { try { acpRemoveAbortCtrl.abort(); } catch(_) {} acpRemoveAbortCtrl = null; }
    acpSectionRemoving = false;
    if (typeof acpCloseRemoveSectionModal === "function") acpCloseRemoveSectionModal(true);
    if (acpReplaceAbortCtrl) { try { acpReplaceAbortCtrl.abort(); } catch(_) {} acpReplaceAbortCtrl = null; }
    if (acpNewAbortCtrl) { try { acpNewAbortCtrl.abort(); } catch(_) {} acpNewAbortCtrl = null; }
    if (acpNewPageAbortCtrl) { try { acpNewPageAbortCtrl.abort(); } catch(_) {} acpNewPageAbortCtrl = null; }
    if (typeof acpResetStoererOnPageSwitch === "function") acpResetStoererOnPageSwitch();
    activeJobId = matchedJob.id;
    renderJobPicker();
    acpUpdateStageForJob(matchedJob);
    updateSnippetBox();
    if (typeof acpDirtySections !== "undefined" && acpDirtySections && typeof acpDirtySections.clear === "function") {
      acpDirtySections.clear(); acpJustPublishedAtCh = ""; setTimeout(acpCheckServerDraftForCurrentPage, 300);
      if (typeof acpUpdateInlineEditStatus === "function") acpUpdateInlineEditStatus();
    }
  }
  if (typeof acpSectionsModalOpen !== "undefined" && acpSectionsModalOpen && typeof acpScanAndRenderSections === "function") {
    acpScanAndRenderSections();
  }
}

function acpSwitchJob(jobId, forceReload) {
  acpCurrentPageLoadGen++;
  acpPendingSectionOrder = null;
  acpCommittedMovableOrder = [];
  if (typeof acpUpdateSectionsOrderBar === "function") acpUpdateSectionsOrderBar();
  if (acpReorderAbortCtrl) { try { acpReorderAbortCtrl.abort(); } catch(_) {} acpReorderAbortCtrl = null; }
  acpSectionReordering = false;
  if (acpRemoveAbortCtrl) { try { acpRemoveAbortCtrl.abort(); } catch(_) {} acpRemoveAbortCtrl = null; }
  acpSectionRemoving = false;
  if (typeof acpCloseRemoveSectionModal === "function") acpCloseRemoveSectionModal(true);
  if (acpReplaceAbortCtrl) { try { acpReplaceAbortCtrl.abort(); } catch(_) {} acpReplaceAbortCtrl = null; }
  if (acpNewAbortCtrl) { try { acpNewAbortCtrl.abort(); } catch(_) {} acpNewAbortCtrl = null; }
  if (acpNewPageAbortCtrl) { try { acpNewPageAbortCtrl.abort(); } catch(_) {} acpNewPageAbortCtrl = null; }
  if (typeof acpResetStoererOnPageSwitch === "function") acpResetStoererOnPageSwitch();
  if (acpMediaPickerContext && typeof acpCloseImagesModal === "function") acpCloseImagesModal();
  if (typeof acpDeselectInlineLink === "function") acpDeselectInlineLink();
  if (acpSyncPollTimer) {
    clearTimeout(acpSyncPollTimer);
    acpSyncPollTimer = null;
  }
  activeJobId = jobId;
  var job = getActiveJob();
  if (!job || !job.id) return;
  
  renderJobPicker();
  if (typeof acpUpdateHiddenPageBanner === "function") acpUpdateHiddenPageBanner(job);

  var stageInfo = acpUpdateStageForJob(job) || {};
  var hostDomain = stageInfo.hostDomain || job.host_label || "dachdecker-berneroberland.ch";
  var firmaName = stageInfo.firmaName || job.firma || "Kundenbetrieb";
  var brandColor = stageInfo.brandColor || job.farb_akzent || "#3b82f6";
  var subfolder = stageInfo.subfolder || job.folder || "";
  var edgePreviewUrl = stageInfo.edgePreviewUrl || job.edge_url || ("https://embed.magnet-xs.ch/" + subfolder + "/" + job.datei);

  // Fallbacks for mock headers if present
  var hBadge = document.getElementById("host-badge");
  var hTitle = document.getElementById("host-title");
  var hDesc = document.getElementById("host-desc");
  var hHeader = document.getElementById("host-header");
  var fBadge = document.getElementById("host-footer-badge");
  var fTitle = document.getElementById("host-footer-title");
  var fDesc = document.getElementById("host-footer-desc");
  var fFooter = document.getElementById("host-footer");

  if (hBadge) hBadge.innerHTML = '<span>BEREICH 1: BESTEHENDE WEBSEITE (' + hostDomain + ')</span>';
  if (hTitle) hTitle.textContent = "Kopfzeile der Kunden-Webseite: " + firmaName;
  if (hDesc) hDesc.textContent = "Hier bleibt das Firmenlogo und das normale Navigationsmenü von " + hostDomain + " fix bestehen.";
  if (hHeader) { hHeader.style.borderBottomColor = brandColor; }

  if (fBadge) fBadge.innerHTML = '<span>BEREICH 3: BESTEHENDE WEBSEITE (' + hostDomain + ')</span>';
  if (fTitle) fTitle.textContent = "Fusszeile der Kunden-Webseite: " + firmaName;
  if (fDesc) fDesc.textContent = "Hier bleibt der bestehende Footer von " + hostDomain + " mit Adressen und Impressum unverändert bestehen.";
  if (fFooter) { fFooter.style.borderTopColor = brandColor; }

  var frame = document.getElementById("acp-widget-viewport");
  if (frame && job.datei) {
    var actualCurrentFile = acpGetActualIframeFile(frame);
    var cleanCurrent = actualCurrentFile.replace(/\.html$/, "").toLowerCase();
    var cleanTarget = job.datei.replace(/\.html$/, "").toLowerCase();
    var isSameJob = (cleanCurrent === cleanTarget);
    if (acpInvalidatedFiles && job.datei && acpInvalidatedFiles[job.datei]) {
      delete acpInvalidatedFiles[job.datei];
      forceReload = true;
    }

    if (!isSameJob || forceReload) {
      acpScannedSections = [];
      frame.style.opacity = "0.3";
      var targetSrc = "";
      if (window.location.protocol === "file:") {
        targetSrc = job.datei + "?embed=true";
      } else {
        var base = edgePreviewUrl;
        if (acpIsFastSiteAppHost()) {
          var cleanClient = acpGetVorschauClientSlug(subfolder);
          var cleanPage = job.datei.replace(/\.html$/, "");
          base = window.location.origin + "/" + cleanClient + "/" + cleanPage;
        } else if (window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost" || window.location.hostname.indexOf("webpilot.") !== -1) {
          var siteOverride = (new URLSearchParams(window.location.search).get("site") || subfolder || "preview-holz-susi-v2").replace(/^sites\//, "");
          base = window.location.origin + "/" + siteOverride + "/" + job.datei;
        } else if (base.indexOf("embed.magnet-xs.ch") !== -1 && base.endsWith(".html")) {
          base = base.replace(/\.html$/, "");
        }
        targetSrc = base + (base.indexOf("?") === -1 ? "?embed=true" : "&embed=true");
      }
      if (forceReload) {
        var sep = targetSrc.indexOf("?") === -1 ? "?" : "&";
        targetSrc += sep + "t=" + Date.now();
      }
      frame.src = targetSrc;
      frame.onload = function() {
        acpMediaPickerContext = null;
        frame.style.opacity = "1";
        if (typeof acpCurrentDesignState !== "undefined") {
          acpCurrentDesignState.heroBgTouched = false;
          acpCurrentDesignState.hasHeroBgImage = false;
        }
        if (typeof acpReadCurrentColorsFromIframe === "function") {
          acpReadCurrentColorsFromIframe();
        }
        if (acpInspectorActive) {
          frame.contentWindow.postMessage({ type: "acp-toggle-inspector", active: true }, "*");
        }
        if (acpSelectedSwapImage && !acpIsLightMode()) {
          acpDispatchSwapMode(true);
          acpRenderSwapDockTargets();
        }
        if (acpInlineEditActive) {
          try {
            var doc = frame.contentDocument || (frame.contentWindow && frame.contentWindow.document);
            if (doc) acpApplyInlineEditToIframe(doc);
            acpCheckServerDraftForCurrentPage();
            setTimeout(function() {
              try {
                var doc2 = frame.contentDocument || (frame.contentWindow && frame.contentWindow.document);
                if (doc2) acpApplyInlineEditToIframe(doc2);
                if (typeof acpSyncReviewModeOnIframe === "function" && typeof acpReviewState !== "undefined" && acpReviewState.active) {
                  acpSyncReviewModeOnIframe(doc2);
                }
              } catch (_) {}
            }, 350);
          } catch (_) {}
        }
        try {
          var docRev = frame.contentDocument || (frame.contentWindow && frame.contentWindow.document);
          if (docRev && typeof acpSyncReviewModeOnIframe === "function") {
            acpSyncReviewModeOnIframe(docRev);
          }
        } catch (_) {}
      };
    } else {
      // Job ist bereits aktiv geladen: iFrame NICHT neu laden, damit Bildtausch-Vorschau nicht zurückspringt!
      if (acpInspectorActive && frame.contentWindow) {
        frame.contentWindow.postMessage({ type: "acp-toggle-inspector", active: true }, "*");
      }
      if (acpSelectedSwapImage && frame.contentWindow && !acpIsLightMode()) {
        acpDispatchSwapMode(true);
        acpRenderSwapDockTargets();
      }
      if (acpInlineEditActive) {
        try {
          var docSame = frame.contentDocument || (frame.contentWindow && frame.contentWindow.document);
          if (docSame) acpApplyInlineEditToIframe(docSame);
        } catch (_) {}
      }
      try {
        var docSameRev = frame.contentDocument || (frame.contentWindow && frame.contentWindow.document);
        if (docSameRev && typeof acpSyncReviewModeOnIframe === "function") {
          acpSyncReviewModeOnIframe(docSameRev);
        }
      } catch (_) {}
    }
  }

  updateSnippetBox();
  acpShowToast("Vorschau gewechselt auf: <strong>" + job.titel + "</strong>");
}

function updateSnippetBox() {
  var job = getActiveJob();
  if (!job || !job.id) return;
  var label = document.getElementById("code-job-label");
  var pre = document.getElementById("active-widget-snippet");
  if (label) label.textContent = job.titel + " (" + job.firma + ")";
  if (pre) pre.textContent = job.widget_code;
}

function acpCopyActiveCode() {
  var job = getActiveJob();
  var fallbackSlug = (typeof ACP_CLIENT_PROFILE !== "undefined" && ACP_CLIENT_PROFILE.slug) ? ACP_CLIENT_PROFILE.slug : "preview-holz-susi";
  var fallbackTitle = (job && job.titel) ? job.titel : ((typeof ACP_CLIENT_PROFILE !== "undefined" && ACP_CLIENT_PROFILE.name) ? ACP_CLIENT_PROFILE.name : "Website");
  var fallbackFile = (job && job.datei) ? job.datei : "index.html";
  var codeToCopy = (job && job.widget_code) ? job.widget_code : ('<iframe src="https://embed.magnet-xs.ch/' + fallbackSlug + '/' + fallbackFile + '?embed=true" style="width:100%;min-height:900px;border:0;" loading="lazy"></iframe>');

  var btn = document.getElementById("acp-btn-copy-code");
  var lbl = document.getElementById("acp-btn-copy-code-lbl") || (btn ? btn.querySelector(".nav-label") : null);
  if (lbl) {
    lbl.textContent = "✓ Kopiert!";
    if (btn) btn.style.borderColor = "rgba(16, 185, 129, 0.65)";
    setTimeout(function() {
      lbl.textContent = "Code";
      if (btn) btn.style.borderColor = "";
    }, 2200);
  }

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(codeToCopy).catch(function() {});
    acpShowToast("✓ <strong>" + fallbackTitle + "</strong> · Einbettungs-Code in die Zwischenablage kopiert!", 3800);
  } else {
    acpShowToast("✓ <strong>" + fallbackTitle + "</strong> · Einbettungs-Code bereit!", 3800);
  }
}

function acpCopyJobCode(jobId) {
  for (var i = 0; i < ACP_STELLEN.length; i++) {
    if (ACP_STELLEN[i].id === jobId) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(ACP_STELLEN[i].widget_code);
        acpShowToast("Widget-Code für <strong>" + ACP_STELLEN[i].titel + "</strong> kopiert!");
      } else {
        window.prompt("Kopiere diesen Einbettungs-Code:", ACP_STELLEN[i].widget_code);
      }
      return;
    }
  }
}

function acpCopyAiPrompt(btn) {
  var text = "Bitte gib mir den Quellcode immer als eine einzige, vollständige und ungekürzte HTML-Datei aus – ausnahmslos von <!DOCTYPE html> bis </html>. Verwende keine Code-Auslassungen (wie // ... restlicher Code ...), keine Zusammenfassungen und erstelle die Ausgabe direkt als einhängenden Code-Block in deiner Antwort.";
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text);
    acpShowToast("KI-Befehl in die Zwischenablage kopiert!");
    if (btn) {
      var orig = btn.textContent;
      btn.textContent = "Kopiert!";
      setTimeout(function() { btn.textContent = orig; }, 2000);
    }
  } else {
    window.prompt("Kopiere diesen Befehl für deine KI:", text);
  }
}

function acpCopyOnlineUrl(btn) {
  var url = window.location.href;
  if (window.location.protocol === "file:" && typeof ACP_CLIENT_PROFILE !== "undefined" && ACP_CLIENT_PROFILE.host_url) {
    url = ACP_CLIENT_PROFILE.host_url;
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url);
    acpShowToast("<strong>Online-Cockpit Link kopiert!</strong><br><small>" + url + "</small>");
    if (btn) {
      var orig = btn.textContent;
      btn.textContent = "Kopiert!";
      setTimeout(function() { btn.textContent = orig; }, 2000);
    }
  } else {
    window.prompt("Kopiere die Online-Cockpit Adresse:", url);
  }
}

function acpToggleHelpModal() {
  var modal = document.getElementById("acp-help-modal");
  if (!modal) return;
  modal.classList.toggle("is-open");
  acpUpdateBodyModalClass();
}

// -------------------------------------------------------
// [1b] FASTSITE MODULE & ERWEITERUNGEN (READ-ONLY)
// -------------------------------------------------------
var acpAuthBootGen = 0;
if (typeof window !== "undefined" && !window.WP_AUTH_STATE) {
  window.WP_AUTH_STATE = "loading";
}

var ACP_STUDIO_MODULES = [
  {
    key: "google_reviews",
    siteField: "google_reviews_enabled",
    fetchedField: "google_reviews_fetched_at",
    icon: "star",
    title: "Google-Bewertungen (Live-Sync)",
    category: "Vertrauen & Sichtbarkeit",
    description: "Zeigt Ihre verifizierten Google-Kundenbewertungen direkt auf Ihrer Website im passenden Design und weckt sofort Vertrauen bei neuen Besuchern.",
    benefits: [
      "Automatischer 48-Stunden-Abgleich über unsere eigene Domain, ohne dass Sie etwas pflegen müssen.",
      "100 % Schweizer Datenschutz (nDSG): Besucher-Browser senden keine direkten Anfragen an Google-Server.",
      "Saubere Einbindung in die bestehenden Sektionen Ihrer Website inklusive direktem Link zu Ihrem Google-Profil."
    ]
  },
  {
    key: "fssr",
    siteField: "fssr_enabled",
    fetchedField: "fssr_updated_at",
    icon: "sun",
    title: "FastSite Solarrechner",
    category: "Lead-Gewinnung & Kalkulation",
    description: "Berechnet für Besucher direkt auf Ihrer Website das Solarpotenzial ihres Dachs mit offiziellen Bundesdaten (sonnendach.ch & ElCom) und erstellt ein 1-Seiten-Dossier (PDF-Versand an Interessenten im Cockpit steuerbar).",
    benefits: [
      "Offizielle Dachflächen- und Gemeindetarif-Daten aus der Schweiz, 100 % datenschutzkonform (CH-revDSG).",
      "Eigene Richtpreise, Margen und Pauschalen passen Sie direkt hier im Cockpit in 30 Sekunden selbst an.",
      "Qualifizierte Anfragen landen mit allen Dach- und Finanzkennzahlen direkt in Ihrem Postfach."
    ]
  }
];

var ACP_FSSR_CUSTOMER_FIELDS = [
  { key: "strompreis_fallback", label: "Strompreis (Fallback)", unit: "CHF/kWh", min: 0.05, max: 1.50, step: 0.01, defaultVal: 0.29 },
  { key: "ruecklief_chf", label: "Rückliefervergütung", unit: "CHF/kWh", min: 0.00, max: 0.80, step: 0.01, defaultVal: 0.12 },
  { key: "eiv_bis30_angebaut", label: "EIV bis 30 kWp (angebaut)", unit: "CHF/kWp", min: 0, max: 1000, step: 10, defaultVal: 360 },
  { key: "eiv_bis30_integriert", label: "EIV bis 30 kWp (integriert)", unit: "CHF/kWp", min: 0, max: 1000, step: 10, defaultVal: 400 },
  { key: "eiv_ab30_angebaut", label: "EIV ab 30 kWp (angebaut)", unit: "CHF/kWp", min: 0, max: 1000, step: 10, defaultVal: 300 },
  { key: "eiv_ab30_integriert", label: "EIV ab 30 kWp (integriert)", unit: "CHF/kWp", min: 0, max: 1000, step: 10, defaultVal: 340 },
  { key: "speicher_pro_kwh_chf", label: "Batteriespeicher", unit: "CHF/kWh", min: 100, max: 2000, step: 10, defaultVal: 850 },
  { key: "wallbox_chf", label: "Wallbox (inkl. Montage)", unit: "CHF", min: 500, max: 15000, step: 50, defaultVal: 2400 },
  { key: "wp_chf", label: "Wärmepumpe (Richtpreis)", unit: "CHF", min: 5000, max: 150000, step: 500, defaultVal: 38000 },
  { key: "pv_marge_faktor", label: "PV-Preisfaktor (Marge)", unit: "Faktor", min: 0.70, max: 1.50, step: 0.01, defaultVal: 1.0 }
];

function acpIsWebsiteStudioFlag() {
  if (typeof document !== "undefined") {
    if (document.documentElement && document.documentElement.classList.contains("acp-website-studio")) return true;
    if (document.body && document.body.classList.contains("acp-website-studio")) return true;
  }
  if (typeof ACP_CLIENT_PROFILE !== "undefined" && ACP_CLIENT_PROFILE) {
    if (ACP_CLIENT_PROFILE.is_website_studio) return true;
    var st = String(ACP_CLIENT_PROFILE.studio_title || "");
    if (st.indexOf("FASTSITE") !== -1 || st.indexOf("WEBPILOT") !== -1) return true;
  }
  return false;
}

function acpNormalizeSiteMatchKey(slugVal) {
  return String(slugVal || "")
    .trim()
    .toLowerCase()
    .replace(/^preview-/, "")
    .replace(/-(?:vollversion|vv|v1|v2)$/, "");
}

function acpResolveMatchedAuthSite(me) {
  if (!me || !Array.isArray(me.sites) || !me.sites.length) return null;
  var curRaw = "";
  if (typeof acpResolveActiveClientSlug === "function") {
    curRaw = acpResolveActiveClientSlug() || "";
  }
  if (!curRaw && typeof ACP_CLIENT_PROFILE !== "undefined" && ACP_CLIENT_PROFILE && ACP_CLIENT_PROFILE.slug) {
    curRaw = String(ACP_CLIENT_PROFILE.slug);
  }
  if (!curRaw && typeof window !== "undefined" && window.location && window.location.pathname) {
    curRaw = window.location.pathname.split("/")[1] || "";
  }
  var curLower = String(curRaw || "").trim().toLowerCase();
  if (!curLower) return null;

  for (var i = 0; i < me.sites.length; i++) {
    var s1 = me.sites[i];
    if (s1 && String(s1.slug || "").trim().toLowerCase() === curLower) {
      return s1;
    }
  }
  var normCur = acpNormalizeSiteMatchKey(curLower);
  if (!normCur) return null;
  for (var j = 0; j < me.sites.length; j++) {
    var s2 = me.sites[j];
    if (s2 && acpNormalizeSiteMatchKey(s2.slug) === normCur) {
      return s2;
    }
  }
  return null;
}

function acpFormatModuleChDate(isoStr) {
  if (!isoStr) return "";
  var norm = String(isoStr)
    .trim()
    .replace(/^(\d{4}-\d{2}-\d{2})\s+/, "$1T")
    .replace(/([+-]\d{2})$/, "$1:00");
  var d = new Date(norm);
  if (isNaN(d.getTime())) return "";
  try {
    if (typeof Intl !== "undefined" && typeof Intl.DateTimeFormat === "function") {
      var fmt = new Intl.DateTimeFormat("de-CH", {
        timeZone: "Europe/Zurich",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
      });
      var parts = fmt.formatToParts(d);
      var map = {};
      for (var i = 0; i < parts.length; i++) {
        map[parts[i].type] = parts[i].value;
      }
      if (map.day && map.month && map.year && map.hour && map.minute) {
        return map.day + "." + map.month + "." + map.year + ", " + map.hour + ":" + map.minute + " Uhr";
      }
    }
  } catch (e) {}
  var pad = function(n) { return n < 10 ? "0" + n : String(n); };
  return pad(d.getDate()) + "." + pad(d.getMonth() + 1) + "." + d.getFullYear() + ", " + pad(d.getHours()) + ":" + pad(d.getMinutes()) + " Uhr";
}

function acpResolvePartnerStudioUrl() {
  if (typeof window !== "undefined" && window.location) {
    var host = String(window.location.hostname || "").toLowerCase();
    var proto = String(window.location.protocol || "").toLowerCase();
    if ((proto === "https:" || proto === "http:") &&
        (host === "vorschau.fastsite.ch" || host === "studio.fastsite.ch" || host === "fastsite.ch" || host.slice(-14) === ".pages.dev")) {
      return window.location.origin + "/partner/";
    }
  }
  return "https://vorschau.fastsite.ch/partner/";
}

function acpMakeLightEl(tag, className, textVal) {
  var el = document.createElement(tag);
  el.setAttribute("data-acp-light-allowed", "1");
  if (className) el.className = className;
  if (typeof textVal === "string") el.textContent = textVal;
  return el;
}

function acpMakeModuleStarSvg() {
  var ns = "http://www.w3.org/2000/svg";
  var svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", "18");
  svg.setAttribute("height", "18");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("data-acp-light-allowed", "1");
  var poly = document.createElementNS(ns, "polygon");
  poly.setAttribute("points", "12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2");
  poly.setAttribute("data-acp-light-allowed", "1");
  svg.appendChild(poly);
  return svg;
}

function acpMakeModuleSunSvg() {
  var ns = "http://www.w3.org/2000/svg";
  var svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", "18");
  svg.setAttribute("height", "18");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("data-acp-light-allowed", "1");
  var circle = document.createElementNS(ns, "circle");
  circle.setAttribute("cx", "12");
  circle.setAttribute("cy", "12");
  circle.setAttribute("r", "4");
  circle.setAttribute("data-acp-light-allowed", "1");
  svg.appendChild(circle);
  var rays = [
    ["12", "2", "12", "4"], ["12", "20", "12", "22"],
    ["4.93", "4.93", "6.34", "6.34"], ["17.66", "17.66", "19.07", "19.07"],
    ["2", "12", "4", "12"], ["20", "12", "22", "12"],
    ["6.34", "17.66", "4.93", "19.07"], ["19.07", "4.93", "17.66", "6.34"]
  ];
  for (var r = 0; r < rays.length; r++) {
    var ln = document.createElementNS(ns, "line");
    ln.setAttribute("x1", rays[r][0]);
    ln.setAttribute("y1", rays[r][1]);
    ln.setAttribute("x2", rays[r][2]);
    ln.setAttribute("y2", rays[r][3]);
    ln.setAttribute("data-acp-light-allowed", "1");
    svg.appendChild(ln);
  }
  return svg;
}

function acpBuildFssrEditorBlock(matchedSite, updatedDateNode) {
  var wrap = acpMakeLightEl("div", "acp-fssr-editor-wrap");
  wrap.id = "acp-fssr-editor-wrap";

  var intro = acpMakeLightEl(
    "p",
    "acp-fssr-editor-intro",
    "Steuern Sie hier den PDF-Versand an Interessenten sowie Ihre 10 Kalkulations-Parameter. Änderungen wirken sofort im Solarrechner auf Ihrer Website."
  );
  wrap.appendChild(intro);

  var form = acpMakeLightEl("form", "");
  form.id = "acp-fssr-editor-form";
  form.noValidate = true;

  var grid = acpMakeLightEl("div", "acp-fssr-grid");
  var cfg = (matchedSite && matchedSite.fssr_config && typeof matchedSite.fssr_config === "object")
    ? matchedSite.fssr_config
    : {};
  var inputsByKey = {};

  var toggleCard = acpMakeLightEl("div", "acp-fssr-toggle-card");
  var toggleRow = acpMakeLightEl("label", "acp-fssr-toggle-row");
  toggleRow.setAttribute("for", "acp-fssr-input-send-visitor-pdf");
  var sendPdfInput = acpMakeLightEl("input", "acp-fssr-toggle-checkbox");
  sendPdfInput.type = "checkbox";
  sendPdfInput.id = "acp-fssr-input-send-visitor-pdf";
  sendPdfInput.name = "send_visitor_pdf";
  sendPdfInput.checked = (cfg.send_visitor_pdf === true);
  toggleRow.appendChild(sendPdfInput);
  toggleRow.appendChild(acpMakeLightEl("span", "acp-fssr-toggle-title", "Informations-PDF (mit Ansprechpartner & Eckdaten) automatisch an Interessenten senden"));
  toggleCard.appendChild(toggleRow);
  toggleCard.appendChild(
    acpMakeLightEl(
      "p",
      "acp-fssr-toggle-hint",
      "Ein (Empfohlen): Interessent erhält ein unverbindliches 1-Seiten-Informations-PDF mit Ihrem Ansprechpartner (keine Offerte). Aus: Nur neutrale Bestätigung ohne PDF; Sie als Betrieb erhalten intern immer das volle Datenblatt."
    )
  );
  form.appendChild(toggleCard);

  for (var i = 0; i < ACP_FSSR_CUSTOMER_FIELDS.length; i++) {
    var f = ACP_FSSR_CUSTOMER_FIELDS[i];
    var fieldEl = acpMakeLightEl("div", "acp-fssr-field");

    var head = acpMakeLightEl("div", "acp-fssr-field-head");
    var lbl = acpMakeLightEl("label", "acp-fssr-label", f.label);
    lbl.setAttribute("for", "acp-fssr-input-" + f.key);
    head.appendChild(lbl);
    head.appendChild(acpMakeLightEl("span", "acp-fssr-unit", f.unit));
    fieldEl.appendChild(head);

    var inp = acpMakeLightEl("input", "acp-fssr-input");
    inp.type = "number";
    inp.id = "acp-fssr-input-" + f.key;
    inp.name = f.key;
    inp.min = String(f.min);
    inp.max = String(f.max);
    inp.step = String(f.step);
    inp.inputMode = "decimal";
    var rawVal = (typeof cfg[f.key] === "number" && isFinite(cfg[f.key])) ? cfg[f.key] : f.defaultVal;
    inp.value = String(rawVal);
    inputsByKey[f.key] = inp;
    fieldEl.appendChild(inp);

    fieldEl.appendChild(acpMakeLightEl("span", "acp-fssr-hint", "Bereich: " + f.min + " bis " + f.max + " " + f.unit));
    grid.appendChild(fieldEl);
  }
  form.appendChild(grid);

  var statusEl = acpMakeLightEl("div", "acp-fssr-status");
  statusEl.id = "acp-fssr-status";
  statusEl.setAttribute("role", "status");
  statusEl.setAttribute("aria-live", "polite");

  var footer = acpMakeLightEl("div", "acp-fssr-footer");
  var footerBtns = acpMakeLightEl("div", "acp-fssr-footer-btns");

  var saveBtn = acpMakeLightEl("button", "acp-module-cta", "Parameter speichern");
  saveBtn.type = "submit";
  saveBtn.id = "acp-btn-fssr-save";

  var cancelBtn = acpMakeLightEl("button", "acp-module-btn-secondary", "Schliessen");
  cancelBtn.type = "button";
  cancelBtn.id = "acp-btn-fssr-cancel";
  cancelBtn.addEventListener("click", function() {
    wrap.classList.remove("is-open");
    var tBtn = document.getElementById("acp-btn-fssr-toggle-editor");
    if (tBtn) {
      tBtn.textContent = "Parameter anpassen";
      tBtn.setAttribute("aria-expanded", "false");
    }
  });

  footerBtns.appendChild(saveBtn);
  footerBtns.appendChild(cancelBtn);
  footer.appendChild(footerBtns);
  form.appendChild(statusEl);
  form.appendChild(footer);

  function setFssrStatus(msg, isOk) {
    statusEl.textContent = msg;
    statusEl.className = "acp-fssr-status is-visible " + (isOk ? "is-ok" : "is-error");
  }

  form.addEventListener("submit", function(ev) {
    ev.preventDefault();
    if (saveBtn.disabled) return;

    var patch = {
      send_visitor_pdf: Boolean(sendPdfInput.checked)
    };
    var firstErr = null;
    for (var j = 0; j < ACP_FSSR_CUSTOMER_FIELDS.length; j++) {
      var fld = ACP_FSSR_CUSTOMER_FIELDS[j];
      var el = inputsByKey[fld.key];
      el.classList.remove("is-invalid");
      var normStr = String(el.value || "").trim().replace(",", ".");
      var num = normStr === "" ? NaN : Number(normStr);
      if (!isFinite(num) || num < fld.min || num > fld.max) {
        el.classList.add("is-invalid");
        if (!firstErr) {
          firstErr = fld.label + " muss zwischen " + fld.min + " und " + fld.max + " " + fld.unit + " liegen.";
        }
      } else {
        patch[fld.key] = num;
      }
    }

    if (firstErr) {
      setFssrStatus(firstErr, false);
      return;
    }

    saveBtn.disabled = true;
    var origLabel = saveBtn.textContent;
    saveBtn.textContent = "Wird gespeichert ...";
    statusEl.className = "acp-fssr-status";
    statusEl.textContent = "";

    fetch("/api/auth/site/fssr-config", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        site_slug: matchedSite.slug,
        fssr_config: patch
      })
    })
      .then(function(res) {
        return res.json().catch(function() { return {}; }).then(function(data) {
          return { ok: res.ok, status: res.status, data: data || {} };
        });
      })
      .then(function(result) {
        if (result.ok && result.data && result.data.ok) {
          var savedCfg = (result.data.fssr_config && typeof result.data.fssr_config === "object")
            ? result.data.fssr_config
            : patch;
          matchedSite.fssr_config = Object.assign({}, matchedSite.fssr_config || {}, savedCfg);
          sendPdfInput.checked = (matchedSite.fssr_config.send_visitor_pdf === true);
          if (result.data.fssr_updated_at) {
            matchedSite.fssr_updated_at = result.data.fssr_updated_at;
          }
          if (updatedDateNode) {
            var fmtDate = acpFormatModuleChDate(matchedSite.fssr_updated_at);
            updatedDateNode.textContent = fmtDate || "Gerade eben gespeichert";
          }
          setFssrStatus(result.data.message || "Solarrechner-Parameter gespeichert.", true);
        } else {
          var errMsg = (result.data && result.data.error)
            ? String(result.data.error)
            : "Speichern fehlgeschlagen (Status " + result.status + ").";
          setFssrStatus(errMsg, false);
        }
      })
      .catch(function() {
        setFssrStatus("Verbindungsfehler beim Speichern. Ihre Eingaben bleiben erhalten, bitte erneut versuchen.", false);
      })
      .then(function() {
        saveBtn.disabled = false;
        saveBtn.textContent = origLabel;
      });
  });

  wrap.appendChild(form);
  return wrap;
}

var _acpTrackingAbortCtrl = null;
var _acpTrackingReqSeq = 0;

function acpAbortTrackingLoad() {
  if (_acpTrackingAbortCtrl) {
    try { _acpTrackingAbortCtrl.abort(); } catch (_) {}
    _acpTrackingAbortCtrl = null;
  }
}

function acpMakeModuleAnalyticsSvg() {
  var ns = "http://www.w3.org/2000/svg";
  var svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "18");
  svg.setAttribute("height", "18");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("data-acp-light-allowed", "1");
  var lines = [
    ["18", "20", "18", "10"],
    ["12", "20", "12", "4"],
    ["6", "20", "6", "14"]
  ];
  for (var i = 0; i < lines.length; i++) {
    var ln = document.createElementNS(ns, "line");
    ln.setAttribute("x1", lines[i][0]);
    ln.setAttribute("y1", lines[i][1]);
    ln.setAttribute("x2", lines[i][2]);
    ln.setAttribute("y2", lines[i][3]);
    ln.setAttribute("data-acp-light-allowed", "1");
    svg.appendChild(ln);
  }
  return svg;
}

function acpExtractTrackingPreview(field, rawValue) {
  var raw = String(rawValue || "").trim();
  if (!raw) return { ok: true, value: "", warn: "", label: "" };
  if (/<script[\s\S]*alert\s*\(/i.test(raw) || /onerror\s*=|onclick\s*=|javascript:/i.test(raw)) {
    return { ok: false, value: "", warn: "", label: "Unerlaubter Code erkannt." };
  }
  if (field === "gsc_token") {
    var metaM = raw.match(/name\s*=\s*["']google-site-verification["'][^>]*content\s*=\s*["']([A-Za-z0-9_-]{20,120})["']/i)
      || raw.match(/content\s*=\s*["']([A-Za-z0-9_-]{20,120})["'][^>]*name\s*=\s*["']google-site-verification["']/i);
    var tok = metaM ? metaM[1] : raw;
    if (/^[A-Za-z0-9_-]{20,120}$/.test(tok)) {
      return { ok: true, value: tok, warn: "", label: "Erkannt: " + tok.slice(0, 12) + "..." + tok.slice(-6) };
    }
    return { ok: false, value: "", warn: "", label: "Ungültiger Search-Console-Token (20-120 Zeichen oder komplettes meta-Tag einfügen)." };
  }
  if (field === "gtm_id") {
    var gtmM = raw.toUpperCase().match(/\b(GTM-[A-Z0-9]{4,12})\b/);
    if (gtmM) {
      var hasGtag = /gtag\s*\(/i.test(raw);
      return {
        ok: true,
        value: gtmM[1],
        warn: hasGtag ? "Hinweis: Misch-Snippet mit gtag() erkannt. Es wird sauber nur " + gtmM[1] + " gespeichert." : "",
        label: hasGtag ? "" : ("Erkannt: " + gtmM[1])
      };
    }
    return { ok: false, value: "", warn: "", label: "Format erwartet: GTM-XXXXXXX" };
  }
  if (field === "ga4_id") {
    var gaM = raw.toUpperCase().match(/\b(G-[A-Z0-9]{6,14})\b/);
    if (gaM) {
      return { ok: true, value: gaM[1], warn: "", label: "Erkannt: " + gaM[1] };
    }
    return { ok: false, value: "", warn: "", label: "Format erwartet: G-XXXXXXXXXX" };
  }
  if (field === "meta_pixel_id") {
    var fbM = raw.match(/fbq\s*\(\s*["']init["']\s*,\s*["']([0-9]{10,20})["']/i) || raw.match(/^\s*([0-9]{10,20})\s*$/);
    if (fbM) {
      return { ok: true, value: fbM[1], warn: "", label: "Erkannt: " + fbM[1] };
    }
    return { ok: false, value: "", warn: "", label: "Nur 10 bis 20 Ziffern oder fbq('init', '...') erlaubt." };
  }
  return { ok: true, value: raw, warn: "", label: "" };
}

var ACP_TRACKING_PRIVACY_SNIPPET =
  "Analyse- & Marketing-Dienste (Google & Meta)\n" +
  "Soweit Sie über unseren Cookie-Hinweis ausdrücklich einwilligen, setzen wir Google Tag Manager, Google Analytics 4 und/oder Meta Pixel ein, um die Nutzung dieser Website auszuwerten und unsere Kommunikation zu verbessern. Ohne Ihre Einwilligung werden keine dieser Dienste geladen und keine Analyse- oder Marketing-Cookies gesetzt. Ihre Auswahl können Sie jederzeit über die Schaltfläche «Cookie-Einstellungen» am unteren Seitenrand ändern oder widerrufen. Anbieter können Daten in die USA oder andere Drittstaaten übermitteln; Rechtsgrundlagen sind das Schweizer Datenschutzgesetz (revDSG) sowie, soweit anwendbar, die DSGVO.";

function acpBuildTrackingModuleCard(matchedSite) {
  var card = acpMakeLightEl("div", "acp-module-card");
  card.id = "acp-tracking-module-card";

  var head = acpMakeLightEl("div", "acp-module-card-head");
  var titleRow = acpMakeLightEl("div", "acp-module-title-row");
  var iconBox = acpMakeLightEl("div", "acp-module-icon");
  iconBox.appendChild(acpMakeModuleAnalyticsSvg());
  var titleWrap = acpMakeLightEl("div");
  titleWrap.appendChild(acpMakeLightEl("div", "acp-module-category", "PARTNER-VERWALTUNG"));
  titleWrap.appendChild(acpMakeLightEl("h4", "acp-module-title", "Tracking, Google & Cookie-Hinweis"));
  titleRow.appendChild(iconBox);
  titleRow.appendChild(titleWrap);
  head.appendChild(titleRow);

  var badge = acpMakeLightEl("span", "acp-module-badge is-muted", "Wird geladen");
  badge.id = "acp-tracking-badge";
  head.appendChild(badge);
  card.appendChild(head);

  card.appendChild(acpMakeLightEl(
    "p",
    "acp-module-desc",
    "Verwalten Sie Google Search Console, Google Tag Manager (GTM), Google Analytics 4 (GA4) und Meta Pixel direkt über geprüfte ID-Felder inklusive kostenlosem Cookie-Consent-Banner (CH revDSG & EU Consent Mode v2)."
  ));

  var wrap = acpMakeLightEl("div", "acp-fssr-editor-wrap");
  wrap.id = "acp-tracking-editor-wrap";

  var actionsRow = acpMakeLightEl("div", "acp-module-actions-row");
  var toggleBtn = acpMakeLightEl("button", "acp-module-cta", "Tracking einrichten");
  toggleBtn.type = "button";
  toggleBtn.id = "acp-btn-tracking-toggle-editor";
  toggleBtn.setAttribute("aria-expanded", "false");
  toggleBtn.setAttribute("aria-controls", "acp-tracking-editor-wrap");
  toggleBtn.addEventListener("click", function() {
    var nowOpen = wrap.classList.toggle("is-open");
    toggleBtn.textContent = nowOpen ? "Editor schliessen" : "Tracking einrichten";
    toggleBtn.setAttribute("aria-expanded", nowOpen ? "true" : "false");
  });
  actionsRow.appendChild(toggleBtn);
  var videoHelpBtn = acpMakeLightEl("button", "acp-module-btn-secondary", "Video-Anleitung");
  videoHelpBtn.type = "button";
  videoHelpBtn.id = "acp-btn-tracking-video-help";
  videoHelpBtn.addEventListener("click", function() {
    acpOpenTrackingVideoHelp();
  });
  actionsRow.appendChild(videoHelpBtn);
  card.appendChild(actionsRow);

  var form = document.createElement("form");
  form.className = "acp-tracking-form";
  form.noValidate = true;

  var grid = acpMakeLightEl("div", "acp-fssr-grid");

  function makeField(idKey, labelText, unitText, placeholderText, hintText) {
    var fWrap = acpMakeLightEl("div", "acp-fssr-field");
    var fHead = acpMakeLightEl("div", "acp-fssr-field-head");
    var lbl = acpMakeLightEl("label", "acp-fssr-label", labelText);
    lbl.setAttribute("for", "acp-trk-" + idKey);
    fHead.appendChild(lbl);
    fHead.appendChild(acpMakeLightEl("span", "acp-fssr-unit", unitText));
    fWrap.appendChild(fHead);

    var inp = document.createElement("input");
    inp.type = "text";
    inp.id = "acp-trk-" + idKey;
    inp.className = "acp-fssr-input";
    inp.placeholder = placeholderText;
    inp.autocomplete = "off";
    inp.spellcheck = false;
    fWrap.appendChild(inp);

    var prev = acpMakeLightEl("div", "acp-tracking-preview", hintText);
    prev.id = "acp-trk-prev-" + idKey;
    fWrap.appendChild(prev);

    grid.appendChild(fWrap);
    return { input: inp, preview: prev, defaultHint: hintText };
  }

  var fields = {
    gsc_token: makeField("gsc_token", "Google Search Console", "meta / Token", "gFP3xC2... oder <meta ...>", "Kein Cookie-Banner nötig."),
    gtm_id: makeField("gtm_id", "Google Tag Manager", "GTM-XXXXXXX", "GTM-TLC867RB oder Snippet", "Erkennt ID auch aus Misch-Snippet."),
    ga4_id: makeField("ga4_id", "Google Analytics 4", "G-XXXXXXXXXX", "G-AB12CD34EF", "Leer lassen, falls über GTM gesteuert."),
    meta_pixel_id: makeField("meta_pixel_id", "Meta Pixel", "10-20 Ziffern", "123456789012345 oder fbq(...)", "Lädt strikt erst nach Einwilligung.")
  };

  form.appendChild(grid);

  // Toggles
  var togglesWrap = acpMakeLightEl("div", "acp-tracking-toggles");

  var consentCard = acpMakeLightEl("div", "acp-fssr-toggle-card");
  var consentRow = acpMakeLightEl("label", "acp-fssr-toggle-row");
  var consentInput = document.createElement("input");
  consentInput.type = "checkbox";
  consentInput.id = "acp-trk-consent-optin";
  consentInput.className = "acp-fssr-toggle-checkbox";
  consentRow.appendChild(consentInput);
  consentRow.appendChild(acpMakeLightEl("span", "acp-fssr-toggle-title", "Cookie-Banner aktiv (CH revDSG + EU Consent Mode v2)"));
  consentCard.appendChild(consentRow);
  var consentHint = acpMakeLightEl("p", "acp-fssr-toggle-hint", "Bei Google/Meta werden Skripte erst nach Klick auf «Alle akzeptieren» geladen. Für Search Console allein bleibt der Banner automatisch aus.");
  consentCard.appendChild(consentHint);
  togglesWrap.appendChild(consentCard);

  var previewCard = acpMakeLightEl("div", "acp-fssr-toggle-card");
  var previewRow = acpMakeLightEl("label", "acp-fssr-toggle-row");
  var previewInput = document.createElement("input");
  previewInput.type = "checkbox";
  previewInput.id = "acp-trk-allow-preview";
  previewInput.className = "acp-fssr-toggle-checkbox";
  previewRow.appendChild(previewInput);
  previewRow.appendChild(acpMakeLightEl("span", "acp-fssr-toggle-title", "Auch auf Vorschau testen"));
  previewCard.appendChild(previewRow);
  previewCard.appendChild(acpMakeLightEl("p", "acp-fssr-toggle-hint", "Standard: aus, damit Aufrufe auf vorschau.fastsite.ch die Kundenstatistik nicht verfälschen."));
  togglesWrap.appendChild(previewCard);

  form.appendChild(togglesWrap);

  // Privacy link dropdown
  var privField = acpMakeLightEl("div", "acp-fssr-field");
  var privHead = acpMakeLightEl("div", "acp-fssr-field-head");
  var privLbl = acpMakeLightEl("label", "acp-fssr-label", "Datenschutz-Link im Cookie-Banner");
  privLbl.setAttribute("for", "acp-trk-privacy-url");
  privHead.appendChild(privLbl);
  privHead.appendChild(acpMakeLightEl("span", "acp-fssr-unit", "Lokale Seite"));
  privField.appendChild(privHead);
  var privSelect = document.createElement("select");
  privSelect.id = "acp-trk-privacy-url";
  privSelect.className = "acp-tracking-select";
  var emptyOpt = document.createElement("option");
  emptyOpt.value = "";
  emptyOpt.textContent = "Kein Link anzeigen";
  privSelect.appendChild(emptyOpt);
  privField.appendChild(privSelect);
  form.appendChild(privField);

  // Yellow CH revDSG Notice + 1-Click Copy Button
  var noticeBox = acpMakeLightEl("div", "acp-tracking-notice");
  noticeBox.appendChild(acpMakeLightEl(
    "p",
    "",
    "Hinweis (CH revDSG / DSGVO): Sobald Google Analytics, Tag Manager oder Meta Pixel aktiv sind, sollte die Datenschutzerklärung einen entsprechenden Abschnitt enthalten. Den Widerruf («Cookie-Einstellungen») blendet FastSite automatisch ein."
  ));
  var copyBtn = acpMakeLightEl("button", "acp-module-btn-secondary", "Datenschutz-Textbaustein kopieren");
  copyBtn.type = "button";
  copyBtn.id = "acp-trk-copy-privacy";
  copyBtn.style.alignSelf = "flex-start";
  noticeBox.appendChild(copyBtn);
  form.appendChild(noticeBox);

  var statusBox = acpMakeLightEl("div", "acp-fssr-status");
  statusBox.id = "acp-trk-status";
  form.appendChild(statusBox);

  var footer = acpMakeLightEl("div", "acp-fssr-footer");
  footer.appendChild(acpMakeLightEl("span", "acp-fssr-hint", "Alle 4 Felder leeren & speichern entfernt Tracking und Banner rückstandslos."));
  var fBtns = acpMakeLightEl("div", "acp-fssr-footer-btns");
  var saveBtn = acpMakeLightEl("button", "acp-module-cta", "Speichern");
  saveBtn.type = "submit";
  saveBtn.id = "acp-trk-save-btn";
  fBtns.appendChild(saveBtn);
  footer.appendChild(fBtns);
  form.appendChild(footer);

  wrap.appendChild(form);
  card.appendChild(wrap);

  var lastHadTracker = false;
  var inFlight = false;
  var initialLoadDone = false;

  function setStatus(msg, kind) {
    statusBox.textContent = msg || "";
    statusBox.className = "acp-fssr-status";
    if (!msg) return;
    statusBox.classList.add("is-visible");
    if (kind === "ok") statusBox.classList.add("is-ok");
    else if (kind === "warn") statusBox.classList.add("acp-tracking-status-warn");
    else statusBox.classList.add("is-error");
  }

  function hasAnyTrackerInput() {
    var g = acpExtractTrackingPreview("gtm_id", fields.gtm_id.input.value);
    var a = acpExtractTrackingPreview("ga4_id", fields.ga4_id.input.value);
    var m = acpExtractTrackingPreview("meta_pixel_id", fields.meta_pixel_id.input.value);
    return !!(g.value || a.value || m.value);
  }

  function refreshLiveState(autoEnableConsent) {
    var keys = ["gsc_token", "gtm_id", "ga4_id", "meta_pixel_id"];
    var allValid = true;
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var f = fields[k];
      var res = acpExtractTrackingPreview(k, f.input.value);
      f.input.classList.toggle("is-invalid", !res.ok);
      f.preview.className = "acp-tracking-preview";
      if (!String(f.input.value || "").trim()) {
        f.preview.textContent = f.defaultHint;
      } else if (!res.ok) {
        allValid = false;
        f.preview.classList.add("is-error");
        f.preview.textContent = res.label;
      } else if (res.warn) {
        f.preview.classList.add("is-warn");
        f.preview.textContent = res.warn;
      } else {
        f.preview.textContent = res.label;
      }
    }
    var hasTrk = hasAnyTrackerInput();
    if (!hasTrk) {
      consentInput.checked = false;
      consentInput.disabled = true;
      consentHint.textContent = "Für Search Console allein nicht nötig – es werden keine Analyse- oder Marketing-Cookies gesetzt.";
    } else {
      consentInput.disabled = false;
      if (autoEnableConsent && !lastHadTracker) {
        consentInput.checked = true;
      }
      consentHint.textContent = "Empfohlen: aktiv lassen, damit Google/Meta erst nach Klick auf «Alle akzeptieren» geladen werden.";
    }
    lastHadTracker = hasTrk;
    return allValid;
  }

  function updateBadgeFromCfg(cfg) {
    var hasAny = !!(cfg && (cfg.gsc_token || cfg.gtm_id || cfg.ga4_id || cfg.meta_pixel_id));
    if (hasAny) {
      var parts = [];
      if (cfg.gsc_token) parts.push("GSC");
      if (cfg.gtm_id) parts.push("GTM");
      if (cfg.ga4_id) parts.push("GA4");
      if (cfg.meta_pixel_id) parts.push("Meta");
      badge.className = "acp-module-badge is-active";
      badge.textContent = "Aktiv (" + parts.join(", ") + ")";
    } else {
      badge.className = "acp-module-badge is-muted";
      badge.textContent = "Inaktiv";
    }
  }

  ["gsc_token", "gtm_id", "ga4_id", "meta_pixel_id"].forEach(function(k) {
    fields[k].input.addEventListener("input", function() {
      refreshLiveState(initialLoadDone);
    });
  });

  copyBtn.addEventListener("click", function() {
    var orig = copyBtn.textContent;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(ACP_TRACKING_PRIVACY_SNIPPET).then(function() {
        copyBtn.textContent = "Textbaustein kopiert";
        setTimeout(function() { copyBtn.textContent = orig; }, 2200);
      }).catch(function() {
        setStatus("Kopieren fehlgeschlagen – bitte Browser-Berechtigung prüfen.", "error");
      });
    } else {
      setStatus("Zwischenablage wird in diesem Browser nicht unterstützt.", "error");
    }
  });

  form.addEventListener("submit", function(ev) {
    ev.preventDefault();
    if (inFlight) return;
    if (!refreshLiveState(false)) {
      setStatus("Bitte korrigieren Sie die rot markierten Felder vor dem Speichern.", "error");
      return;
    }
    var gscVal = fields.gsc_token.input.value.trim();
    var gtmVal = fields.gtm_id.input.value.trim();
    var ga4Val = fields.ga4_id.input.value.trim();
    var metaVal = fields.meta_pixel_id.input.value.trim();
    var hasTrk = hasAnyTrackerInput();
    var payload = {
      client: matchedSite.slug,
      gsc_token: gscVal,
      gtm_id: gtmVal,
      ga4_id: ga4Val,
      meta_pixel_id: metaVal,
      consent_mode: (hasTrk && consentInput.checked) ? "opt_in" : "off",
      allow_on_preview: previewInput.checked === true,
      privacy_url: privSelect.value || ""
    };

    inFlight = true;
    saveBtn.disabled = true;
    var origLabel = saveBtn.textContent;
    saveBtn.textContent = "Speichere ...";
    setStatus("", "");

    fetch("/api/publish-career/tracking-config", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
      .then(function(res) {
        return res.json().catch(function() { return {}; }).then(function(data) {
          return { ok: res.ok, status: res.status, data: data || {} };
        });
      })
      .then(function(result) {
        if (result.ok && result.data && result.data.ok) {
          var saved = result.data.config || {};
          fields.gsc_token.input.value = saved.gsc_token || "";
          fields.gtm_id.input.value = saved.gtm_id || "";
          fields.ga4_id.input.value = saved.ga4_id || "";
          fields.meta_pixel_id.input.value = saved.meta_pixel_id || "";
          consentInput.checked = (saved.consent_mode === "opt_in");
          previewInput.checked = (saved.allow_on_preview === true);
          privSelect.value = saved.privacy_url || "";
          lastHadTracker = !!(saved.gtm_id || saved.ga4_id || saved.meta_pixel_id);
          refreshLiveState(false);
          updateBadgeFromCfg(saved);
          var warns = Array.isArray(result.data.warnings) ? result.data.warnings : [];
          if (warns.length > 0) {
            setStatus("Gespeichert. Hinweis: " + warns.join(" | "), "warn");
          } else {
            var count = Array.isArray(result.data.changed_files) ? result.data.changed_files.length : 0;
            setStatus(
              count > 0
                ? ("Tracking-Konfiguration gespeichert (" + count + " Dateien aktualisiert).")
                : "Tracking-Konfiguration gespeichert (keine Änderung nötig).",
              "ok"
            );
          }
        } else {
          var errMsg = (result.data && result.data.error)
            ? String(result.data.error)
            : ("Speichern fehlgeschlagen (Status " + result.status + ").");
          setStatus(errMsg, "error");
        }
      })
      .catch(function() {
        setStatus("Verbindungsfehler beim Speichern. Ihre Eingaben bleiben erhalten.", "error");
      })
      .then(function() {
        inFlight = false;
        saveBtn.disabled = false;
        saveBtn.textContent = origLabel;
      });
  });

  // Load current config with AbortController + sequence guard (R-05)
  acpAbortTrackingLoad();
  var reqSeq = ++_acpTrackingReqSeq;
  var ctrl = (typeof AbortController === "function") ? new AbortController() : null;
  _acpTrackingAbortCtrl = ctrl;
  var fetchOpts = { method: "GET", credentials: "include" };
  if (ctrl) fetchOpts.signal = ctrl.signal;

  fetch("/api/publish-career/tracking-config?client=" + encodeURIComponent(matchedSite.slug), fetchOpts)
    .then(function(res) {
      return res.json().catch(function() { return {}; }).then(function(data) {
        return { ok: res.ok, status: res.status, data: data || {} };
      });
    })
    .then(function(result) {
      if (reqSeq !== _acpTrackingReqSeq) return;
      if (!result.ok || !result.data || !result.data.ok) {
        badge.className = "acp-module-badge is-muted";
        badge.textContent = "Nicht geladen";
        setStatus(
          (result.data && result.data.error) ? String(result.data.error) : "Tracking-Status konnte nicht geladen werden.",
          "error"
        );
        return;
      }
      var cfg = result.data.config || {};
      var pages = Array.isArray(result.data.pages) ? result.data.pages : [];
      while (privSelect.options.length > 1) privSelect.remove(1);
      for (var pi = 0; pi < pages.length; pi++) {
        var opt = document.createElement("option");
        opt.value = pages[pi];
        opt.textContent = pages[pi];
        privSelect.appendChild(opt);
      }
      fields.gsc_token.input.value = cfg.gsc_token || "";
      fields.gtm_id.input.value = cfg.gtm_id || "";
      fields.ga4_id.input.value = cfg.ga4_id || "";
      fields.meta_pixel_id.input.value = cfg.meta_pixel_id || "";
      lastHadTracker = !!(cfg.gtm_id || cfg.ga4_id || cfg.meta_pixel_id);
      consentInput.checked = (cfg.consent_mode === "opt_in");
      previewInput.checked = (cfg.allow_on_preview === true);
      if (cfg.privacy_url) {
        var foundOpt = false;
        for (var oi = 0; oi < privSelect.options.length; oi++) {
          if (privSelect.options[oi].value === cfg.privacy_url) { foundOpt = true; break; }
        }
        if (!foundOpt) {
          var customOpt = document.createElement("option");
          customOpt.value = cfg.privacy_url;
          customOpt.textContent = cfg.privacy_url;
          privSelect.appendChild(customOpt);
        }
        privSelect.value = cfg.privacy_url;
      } else if (pages.indexOf("datenschutz.html") !== -1) {
        privSelect.value = "datenschutz.html";
      } else if (pages.indexOf("kontakt.html") !== -1) {
        privSelect.value = "kontakt.html";
      }
      refreshLiveState(false);
      updateBadgeFromCfg(cfg);
      initialLoadDone = true;
    })
    .catch(function(err) {
      if (err && err.name === "AbortError") return;
      if (reqSeq !== _acpTrackingReqSeq) return;
      badge.className = "acp-module-badge is-muted";
      badge.textContent = "Offline";
      setStatus("Verbindungsfehler beim Laden der Tracking-Konfiguration.", "error");
    })
    .then(function() {
      if (reqSeq === _acpTrackingReqSeq) _acpTrackingAbortCtrl = null;
    });

  return card;
}

function acpRenderModulesModal() {
  var btn = document.getElementById("acp-btn-open-modules");
  var pill = document.getElementById("acp-modules-btn-pill");
  var list = document.getElementById("acp-modules-list");
  var isWebsite = acpIsWebsiteStudioFlag();

  if (!isWebsite) {
    if (btn) btn.style.setProperty("display", "none", "important");
    acpCloseModulesModal();
    return;
  }
  if (btn) btn.style.removeProperty("display");

  var authState = (typeof window !== "undefined" && window.WP_AUTH_STATE) ? window.WP_AUTH_STATE : "loading";
  var me = (typeof window !== "undefined" && window.WP_AUTH_ME) ? window.WP_AUTH_ME : null;
  var matchedSite = (authState === "ok" && me) ? acpResolveMatchedAuthSite(me) : null;

  var activeCount = 0;
  if (matchedSite) {
    for (var acIdx = 0; acIdx < ACP_STUDIO_MODULES.length; acIdx++) {
      if (matchedSite[ACP_STUDIO_MODULES[acIdx].siteField] === true) activeCount++;
    }
  }
  var isEnabled = activeCount > 0;
  if (btn) {
    btn.classList.toggle("is-module-active", authState === "ok" && matchedSite !== null && isEnabled);
  }
  if (pill) {
    if (authState === "ok" && matchedSite) {
      pill.hidden = false;
      pill.textContent = activeCount > 1 ? (activeCount + " aktiv") : (isEnabled ? "Aktiv" : "Buchbar");
      pill.className = "acp-modules-pill " + (isEnabled ? "is-active" : "is-bookable");
    } else {
      pill.hidden = true;
      pill.textContent = "";
      pill.className = "acp-modules-pill";
    }
  }

  if (!list) return;
  while (list.firstChild) list.removeChild(list.firstChild);

  if (authState === "loading") {
    var loadCard = acpMakeLightEl("div", "acp-module-card");
    var loadHead = acpMakeLightEl("div", "acp-module-card-head");
    var loadTitleRow = acpMakeLightEl("div", "acp-module-title-row");
    var loadIcon = acpMakeLightEl("div", "acp-module-icon");
    loadIcon.appendChild(acpMakeModuleStarSvg());
    var loadTitles = acpMakeLightEl("div");
    loadTitles.appendChild(acpMakeLightEl("div", "acp-module-category", "FASTSITE MODULE"));
    loadTitles.appendChild(acpMakeLightEl("h4", "acp-module-title", "Modulstatus wird geladen ..."));
    loadTitleRow.appendChild(loadIcon);
    loadTitleRow.appendChild(loadTitles);
    loadHead.appendChild(loadTitleRow);
    loadHead.appendChild(acpMakeLightEl("span", "acp-module-badge is-muted", "Wird geprüft"));
    loadCard.appendChild(loadHead);
    loadCard.appendChild(acpMakeLightEl("p", "acp-module-desc", "Einen Moment bitte, der aktuelle Aktivierungsstatus Ihrer Website-Module wird geladen."));
    list.appendChild(loadCard);
    return;
  }

  if (authState !== "ok" || !matchedSite) {
    var errCard = acpMakeLightEl("div", "acp-module-card");
    var errHead = acpMakeLightEl("div", "acp-module-card-head");
    var errTitleRow = acpMakeLightEl("div", "acp-module-title-row");
    var errIcon = acpMakeLightEl("div", "acp-module-icon");
    errIcon.appendChild(acpMakeModuleStarSvg());
    var errTitles = acpMakeLightEl("div");
    errTitles.appendChild(acpMakeLightEl("div", "acp-module-category", "STATUS NICHT VERFÜGBAR"));
    errTitles.appendChild(acpMakeLightEl("h4", "acp-module-title", "Modulstatus derzeit nicht verfügbar"));
    errTitleRow.appendChild(errIcon);
    errTitleRow.appendChild(errTitles);
    errHead.appendChild(errTitleRow);
    errHead.appendChild(acpMakeLightEl("span", "acp-module-badge is-muted", "Nicht verbunden"));
    errCard.appendChild(errHead);
    errCard.appendChild(acpMakeLightEl("div", "acp-module-info-box", "Modulstatus derzeit nicht verfügbar. Bitte melden Sie sich neu an oder wenden Sie sich an Ihren FastSite-Partner."));
    list.appendChild(errCard);
    return;
  }

  var partnerName = (matchedSite.agency_name && String(matchedSite.agency_name).trim()) ? String(matchedSite.agency_name).trim() : "Ihren FastSite-Partner";
  var effRole = String((matchedSite && matchedSite.effective_role) || (me && me.highest_role) || "");
  var isPartnerManager = (effRole === "platform_owner" || effRole === "agency_owner");
  var partnerUrl = acpResolvePartnerStudioUrl();

  for (var mIdx = 0; mIdx < ACP_STUDIO_MODULES.length; mIdx++) {
    var mod = ACP_STUDIO_MODULES[mIdx];
    var modActive = matchedSite[mod.siteField] === true;
    var card = acpMakeLightEl("div", "acp-module-card" + (modActive ? " is-active" : ""));

    var head = acpMakeLightEl("div", "acp-module-card-head");
    var titleRow = acpMakeLightEl("div", "acp-module-title-row");
    var iconBox = acpMakeLightEl("div", "acp-module-icon");
    iconBox.appendChild(mod.icon === "sun" ? acpMakeModuleSunSvg() : acpMakeModuleStarSvg());
    var titleWrap = acpMakeLightEl("div");
    titleWrap.appendChild(acpMakeLightEl("div", "acp-module-category", mod.category));
    titleWrap.appendChild(acpMakeLightEl("h4", "acp-module-title", mod.title));
    titleRow.appendChild(iconBox);
    titleRow.appendChild(titleWrap);
    head.appendChild(titleRow);
    head.appendChild(acpMakeLightEl("span", "acp-module-badge " + (modActive ? "is-active" : "is-bookable"), modActive ? "Aktiv" : "Buchbar"));
    card.appendChild(head);

    card.appendChild(acpMakeLightEl("p", "acp-module-desc", mod.description));

    var ul = acpMakeLightEl("ul", "acp-module-benefits");
    for (var b = 0; b < mod.benefits.length; b++) {
      ul.appendChild(acpMakeLightEl("li", "", mod.benefits[b]));
    }
    card.appendChild(ul);

    if (modActive) {
      var meta = acpMakeLightEl("div", "acp-module-meta");
      var m1 = acpMakeLightEl("div", "acp-module-meta-item");
      m1.appendChild(acpMakeLightEl("strong", "", "Status: "));
      m1.appendChild(document.createTextNode("Aktiv"));
      meta.appendChild(m1);

      var formattedDate = acpFormatModuleChDate(matchedSite[mod.fetchedField]);
      var m2 = acpMakeLightEl("div", "acp-module-meta-item");
      m2.appendChild(acpMakeLightEl("strong", "", "Letzte Aktualisierung: "));
      var dateTextNode = document.createTextNode(
        formattedDate || (mod.key === "fssr" ? "Standardwerte aktiv" : "Wird automatisch beim nächsten Abruf synchronisiert")
      );
      m2.appendChild(dateTextNode);
      meta.appendChild(m2);

      var m3 = acpMakeLightEl("div", "acp-module-meta-item");
      m3.appendChild(acpMakeLightEl("strong", "", "Betreut durch: "));
      m3.appendChild(document.createTextNode(partnerName));
      meta.appendChild(m3);
      card.appendChild(meta);

      if (mod.key === "fssr") {
        var fssrEditorWrap = acpBuildFssrEditorBlock(matchedSite, dateTextNode);
        var fssrActions = acpMakeLightEl("div", "acp-module-actions-row");
        var fssrToggleBtn = acpMakeLightEl("button", "acp-module-cta", "Parameter anpassen");
        fssrToggleBtn.type = "button";
        fssrToggleBtn.id = "acp-btn-fssr-toggle-editor";
        fssrToggleBtn.setAttribute("aria-expanded", "false");
        fssrToggleBtn.setAttribute("aria-controls", "acp-fssr-editor-wrap");
        fssrToggleBtn.addEventListener("click", (function(edWrap, tBtn) {
          return function() {
            var nowOpen = edWrap.classList.toggle("is-open");
            tBtn.textContent = nowOpen ? "Editor schliessen" : "Parameter anpassen";
            tBtn.setAttribute("aria-expanded", nowOpen ? "true" : "false");
          };
        })(fssrEditorWrap, fssrToggleBtn));
        fssrActions.appendChild(fssrToggleBtn);
        if (isPartnerManager) {
          var fssrPartnerLink = acpMakeLightEl("a", "acp-module-btn-secondary", "In der Zentrale verwalten");
          fssrPartnerLink.href = partnerUrl;
          fssrPartnerLink.target = "_blank";
          fssrPartnerLink.rel = "noopener noreferrer";
          fssrActions.appendChild(fssrPartnerLink);
        }
        card.appendChild(fssrActions);
        card.appendChild(fssrEditorWrap);
      } else if (isPartnerManager) {
        var mgrRow = acpMakeLightEl("div", "acp-module-upsell");
        mgrRow.appendChild(acpMakeLightEl("p", "acp-module-upsell-note", "Dieses Modul ist für Ihre Website freigeschaltet. Place ID und Aktivierung verwalten Sie zentral in der FastSite Zentrale."));
        var mgrLink = acpMakeLightEl("a", "acp-module-cta", "In der Zentrale verwalten");
        mgrLink.href = partnerUrl;
        mgrLink.target = "_blank";
        mgrLink.rel = "noopener noreferrer";
        mgrRow.appendChild(mgrLink);
        card.appendChild(mgrRow);
      } else {
        card.appendChild(acpMakeLightEl("div", "acp-module-info-box", "Dieses Modul ist aktiv und hält Ihre Google-Bewertungen automatisch aktuell. Für Anpassungen wenden Sie sich direkt an " + partnerName + "."));
      }
    } else {
      var upsell = acpMakeLightEl("div", "acp-module-upsell");
      upsell.appendChild(acpMakeLightEl("p", "acp-module-upsell-note", "Möchten Sie dieses Modul für Ihre Website freischalten? Wenden Sie sich direkt an " + partnerName + " – die Einrichtung dauert nur wenige Minuten."));
      if (isPartnerManager) {
        var actLink = acpMakeLightEl("a", "acp-module-cta", "Im Partner-Studio aktivieren");
        actLink.href = partnerUrl;
        actLink.target = "_blank";
        actLink.rel = "noopener noreferrer";
        upsell.appendChild(actLink);
      }
      card.appendChild(upsell);
    }

    list.appendChild(card);
  }

  if (isPartnerManager && !acpIsLightMode()) {
    list.appendChild(acpBuildTrackingModuleCard(matchedSite));
  }
}

function acpOpenModulesModal() {
  if (!acpIsWebsiteStudioFlag()) return;
  acpRenderModulesModal();
  var modal = document.getElementById("acp-modules-modal");
  if (!modal) return;
  modal.classList.add("is-open");
  acpUpdateBodyModalClass();
}

function acpCloseModulesModal() {
  acpAbortTrackingLoad();
  var modal = document.getElementById("acp-modules-modal");
  if (!modal) return;
  modal.classList.remove("is-open");
  acpUpdateBodyModalClass();
}

function acpToggleModulesModal() {
  if (!acpIsWebsiteStudioFlag()) return;
  var modal = document.getElementById("acp-modules-modal");
  if (!modal) return;
  if (modal.classList.contains("is-open")) {
    acpCloseModulesModal();
  } else {
    acpOpenModulesModal();
  }
}

// -------------------------------------------------------
// [2] BILDER-VERZEICHNIS & ASSET-GALERIE
// -------------------------------------------------------
function acpRestoreMediaModalTabs() {
  var tabs = ["images", "pdfs", "videos"];
  for (var i = 0; i < tabs.length; i++) {
    var btn = document.getElementById("acp-media-tab-" + tabs[i]);
    if (btn) {
      btn.classList.remove("is-picker-disabled");
      btn.disabled = false;
      btn.removeAttribute("aria-disabled");
    }
  }
  var banner = document.getElementById("acp-media-picker-banner");
  if (banner) {
    banner.classList.remove("is-visible");
    banner.style.display = "none";
  }
}

function acpCloseImagesModal() {
  acpImagesModalOpen = false;
  acpMediaPickerContext = null;
  var modal = document.getElementById("acp-images-modal");
  if (modal) modal.classList.remove("is-open");
  acpRestoreMediaModalTabs();
  acpUpdateBodyModalClass();
  var statusBox = document.getElementById("acp-upload-status");
  if (statusBox) statusBox.classList.remove("is-active");
  acpCloseVideoPreview();
  if (acpImageUploadInFlight) {
    acpAbortImageUpload();
  }
  if (acpMediaUploadInFlight || acpActiveVideoUid) {
    acpAbortVideoUpload(true);
  }
  acpStopVideoPoller();
  acpMediaReqGen++;
  acpImagesReqGen++;
}

function acpCancelMediaPicker() {
  acpCloseImagesModal();
}

function acpOpenMediaPicker(ctx) {
  if (acpIsLightMode()) return;
  if (!ctx || !ctx.targetEl || !ctx.targetEl.isConnected) {
    acpShowToast("Das Ziel-Element ist nicht mehr im Dokument vorhanden. Bitte erneut auswählen.");
    return;
  }
  var wantType = ctx.type === "pdf" ? "pdf" : "image";
  acpMediaPickerContext = {
    type: wantType,
    targetEl: ctx.targetEl,
    doc: ctx.doc || null,
    isPlaceholderBox: !!ctx.isPlaceholderBox,
    pageLoadGen: (typeof ctx.pageLoadGen === "number" ? ctx.pageLoadGen : acpCurrentPageLoadGen)
  };

  var banner = document.getElementById("acp-media-picker-banner");
  var bannerTxt = document.getElementById("acp-media-picker-banner-text");
  if (banner) {
    banner.classList.add("is-visible");
    banner.style.display = "flex";
  }
  if (bannerTxt) {
    bannerTxt.textContent = wantType === "pdf"
      ? "Wähle ein PDF-Dokument aus, um es direkt mit diesem Button oder Link zu verknüpfen."
      : "Wähle ein Foto aus, um die gewählte Bildstelle direkt zu ersetzen.";
  }

  var allowTab = wantType === "pdf" ? "pdfs" : "images";
  var tabs = ["images", "pdfs", "videos"];
  for (var i = 0; i < tabs.length; i++) {
    var t = tabs[i];
    var btn = document.getElementById("acp-media-tab-" + t);
    if (btn) {
      var locked = (t !== allowTab);
      btn.classList.toggle("is-picker-disabled", locked);
      btn.disabled = locked;
      if (locked) btn.setAttribute("aria-disabled", "true");
      else btn.removeAttribute("aria-disabled");
    }
  }

  acpImagesModalOpen = true;
  var modal = document.getElementById("acp-images-modal");
  if (modal) modal.classList.add("is-open");
  acpUpdateBodyModalClass();

  acpSwitchMediaTab(allowTab);
  if (allowTab === "images") {
    acpRefreshImages();
  }
}

function acpToggleImagesModal() {
  if (acpIsLightMode()) return;
  if (acpImagesModalOpen) {
    acpCloseImagesModal();
    return;
  }
  acpMediaPickerContext = null;
  acpRestoreMediaModalTabs();
  acpImagesModalOpen = true;
  var modal = document.getElementById("acp-images-modal");
  if (modal) modal.classList.add("is-open");
  acpUpdateBodyModalClass();

  var statusBox = document.getElementById("acp-upload-status");
  if (statusBox) statusBox.classList.remove("is-active");

  var imgTabBadge = document.getElementById("acp-tab-count-images");
  if (imgTabBadge) imgTabBadge.textContent = ACP_BILDER.length;
  acpSwitchMediaTab("images");
  acpRefreshImages();
  acpRenderImagesGrid();
  if (window.location.protocol === "http:" || window.location.protocol === "https:") {
    acpRefreshPdfs(false);
    acpRefreshVideos(false);
  }
}

function acpSetImageFilter(category) {
  acpCurrentImageFilter = category;
  var pills = document.querySelectorAll(".acp-filter-pill");
  pills.forEach(function(p) { p.classList.remove("active"); });
  if (event && event.target) event.target.classList.add("active");
  acpRenderImagesGrid();
}

function acpFilterImages() {
  acpRenderImagesGrid();
}

function acpSetImageSort(sortKey) {
  acpCurrentImageSort = sortKey;
  acpRenderImagesGrid();
}

function acpRenderImagesGrid() {
  var grid = document.getElementById("acp-images-grid");
  if (!grid) return;

  var searchInput = document.getElementById("acp-images-search");
  var query = (searchInput ? searchInput.value : "").toLowerCase().trim();

  var countAll = ACP_BILDER.length;
  var countUsed = ACP_BILDER.filter(function(b) { return b.is_used; }).length;
  var elAll = document.getElementById("count-all");
  var elUsed = document.getElementById("count-used");
  if (elAll) elAll.textContent = countAll;
  var elTabImg = document.getElementById("acp-tab-count-images");
  if (elTabImg) elTabImg.textContent = countAll;
  if (elUsed) elUsed.textContent = countUsed;

  var filtered = ACP_BILDER.filter(function(b) {
    if (acpCurrentImageFilter === 'used' && !b.is_used) return false;
    if (acpCurrentImageFilter === 'hero' && b.category !== 'Hero & Header') return false;
    if (acpCurrentImageFilter === 'team' && b.category !== 'Team & Porträt') return false;
    if (acpCurrentImageFilter === 'benefit') {
      var workLabel = (window.ACP_CLIENT_PROFILE && window.ACP_CLIENT_PROFILE.work_category_label) || 'Baustelle & Benefit';
      if (b.category !== 'Baustelle & Benefit' && b.category !== 'Baustelle & Projekte' && b.category !== workLabel) return false;
    }
    if (acpCurrentImageFilter === 'logo' && b.category !== 'Logo & Icon') return false;

    if (query) {
      var matchName = b.filename.toLowerCase().indexOf(query) !== -1;
      var matchPath = b.rel_path.toLowerCase().indexOf(query) !== -1;
      var matchCat = (b.category || '').toLowerCase().indexOf(query) !== -1;
      return matchName || matchPath || matchCat;
    }
    return true;
  });

  // Sortierung anwenden
  filtered.sort(function(a, b) {
    if (acpCurrentImageSort === 'newest') {
      return (b.mtime || 0) - (a.mtime || 0);
    }
    if (acpCurrentImageSort === 'oldest') {
      return (a.mtime || 0) - (b.mtime || 0);
    }
    if (acpCurrentImageSort === 'name_asc') {
      return (a.filename || '').localeCompare(b.filename || '');
    }
    if (acpCurrentImageSort === 'name_desc') {
      return (b.filename || '').localeCompare(a.filename || '');
    }
    if (acpCurrentImageSort === 'size_desc') {
      return (b.size_kb || 0) - (a.size_kb || 0);
    }
    if (acpCurrentImageSort === 'used') {
      if (a.is_used !== b.is_used) {
        return a.is_used ? -1 : 1;
      }
      return (b.mtime || 0) - (a.mtime || 0);
    }
    return 0;
  });

  if (filtered.length === 0) {
    grid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 50px 20px; color: #94a3b8;">' +
      '<div style="font-size: 32px; margin-bottom: 10px;"></div>' +
      '<div>Keine Bilder für diese Auswahl gefunden.</div>' +
    '</div>';
    return;
  }

  var isImagePickerMode = !!(acpMediaPickerContext && acpMediaPickerContext.type === "image");
  var html = '';
  for (var i = 0; i < filtered.length; i++) {
    var img = filtered[i];
    var escRel = acpEscapeHtml(img.rel_path || '');
    var escFile = acpEscapeHtml(img.filename || '');
    var escDims = acpEscapeHtml(img.dimensions || '');
    var escSize = acpEscapeHtml(img.size_kb || 0);
    var isNewlyUploaded = !!((acpJustUploadedRelPaths && (acpJustUploadedRelPaths[img.rel_path] || acpJustUploadedRelPaths[img.filename])) || (acpJustUploadedRelPath && (img.rel_path === acpJustUploadedRelPath || img.filename === acpJustUploadedRelPath)));
    var cardClasses = 'acp-image-card' + (isNewlyUploaded ? ' is-just-uploaded' : '');
    var newBadge = isNewlyUploaded ? '<div class="acp-card-new-badge">NEU HOCHGELADEN</div>' : '';
    var dateMeta = img.mtime_str ? ' · ' + acpEscapeHtml(img.mtime_str) : '';
    var badgeClass = img.is_used ? 'badge-used' : 'badge-free';
    var usedList = Array.isArray(img.used_in) ? img.used_in : [];
    var badgeText = img.is_used ? 'Im Einsatz (' + usedList.length + ')' : 'Frei verfügbar';
    var usedDetails = '';
    if (img.is_used && usedList.length > 0) {
      var escUsedFiles = acpEscapeHtml(usedList.map(function(u){return u.datei;}).join(', '));
      usedDetails = '<div style="font-size:10px; color:#94a3b8; margin-top:3px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="' + escUsedFiles + '">' +
        escUsedFiles +
      '</div>';
    }

    var effectiveThumbSrc = acpLocalBlobPreviews[img.rel_path] || acpLocalBlobPreviews[img.filename] || img.rel_path;
    var escThumb = acpEscapeHtml(effectiveThumbSrc || '');
    var primaryBtnHtml = isImagePickerMode
      ? '<button type="button" class="btn-card-swap" data-rel="' + escRel + '" data-name="' + escFile + '" onclick="acpPickMediaAsset(\'image\', this.getAttribute(\'data-rel\'), this.getAttribute(\'data-name\'))" title="Dieses Foto direkt in die gewählte Bildstelle einsetzen">Foto einsetzen</button>'
      : '<button type="button" class="btn-card-swap" data-rel="' + escRel + '" data-name="' + escFile + '" onclick="acpSelectSwapImage(this.getAttribute(\'data-rel\'), this.getAttribute(\'data-name\'))" title="Als neues Foto für Bildtausch auswählen">Als Tausch-Bild wählen</button>';

    html += '<div class="' + cardClasses + '">' +
      '<div class="acp-card-thumb-wrap">' +
        newBadge +
        '<img src="' + escThumb + '" alt="' + escFile + '" class="acp-card-thumb" loading="lazy" data-original-src="' + escRel + '" onerror="acpHandleThumbError(this, this.getAttribute(\'data-original-src\'));">' +
      '</div>' +
      '<div class="acp-card-body">' +
        '<div class="acp-card-title" title="' + escFile + '">' + escFile + '</div>' +
        '<div class="acp-card-meta">' + escDims + ' · ' + escSize + ' KB' + dateMeta + '</div>' +
        '<div class="acp-card-badge ' + badgeClass + '">' + badgeText + usedDetails + '</div>' +
        '<div class="acp-card-actions">' +
          primaryBtnHtml +
          '<button type="button" class="btn-card-copy" data-rel="' + escRel + '" onclick="acpCopyImagePath(this.getAttribute(\'data-rel\'))" title="Pfad in die Zwischenablage kopieren">Pfad</button>' +
          '<button type="button" class="btn-card-delete ' + (img.is_used ? 'is-disabled' : '') + '" data-rel="' + escRel + '" data-name="' + escFile + '" data-used="' + (img.is_used ? '1' : '0') + '" onclick="acpDeleteImage(this.getAttribute(\'data-rel\'), this.getAttribute(\'data-name\'), this.getAttribute(\'data-used\')===\'1\')" title="' + (img.is_used ? 'Im Einsatz, kann nicht gelöscht werden' : 'Foto dauerhaft löschen') + '">×</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }
  grid.innerHTML = html;
}

function acpCopyImagePath(relPath) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(relPath);
  }
  acpShowToast('Bildpfad <code>' + acpEscapeHtml(relPath) + '</code> kopiert!');
}

function acpRefreshImages(highlightRelPath, showToast) {
  if (acpIsLightMode()) return;
  if (window.location.protocol === "http:" || window.location.protocol === "https:") {
    var imgGen = ++acpImagesReqGen;
    try { if (acpImagesAbortCtrl) acpImagesAbortCtrl.abort(); } catch (_) {}
    acpImagesAbortCtrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
    var fetchOpts = acpImagesAbortCtrl ? { signal: acpImagesAbortCtrl.signal } : {};
    fetch("bilder.json?t=" + Date.now(), fetchOpts)
      .then(function(res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function(data) {
        if (imgGen !== acpImagesReqGen) return;
        if (Array.isArray(data) && data.length > 0) {
          ACP_BILDER = data;
          if (highlightRelPath) {
            var foundIdx = -1;
            for (var i = 0; i < ACP_BILDER.length; i++) {
              if (ACP_BILDER[i].rel_path === highlightRelPath || ACP_BILDER[i].filename === highlightRelPath) {
                foundIdx = i;
                break;
              }
            }
            if (foundIdx > -1) {
              var item = ACP_BILDER.splice(foundIdx, 1)[0];
              ACP_BILDER.unshift(item);
            }
          }
          acpRenderImagesGrid();
          if (showToast) {
            acpShowToast('Bilder-Pool aktualisiert (' + ACP_BILDER.length + ' Fotos bereit)');
          }
        }
      })
      .catch(function(err) {
        if (err && err.name === "AbortError") return;
        console.warn("Konnte bilder.json nicht dynamisch abrufen:", err.message);
      });
  }
}

function acpTriggerImageFilePicker(event) {
  if (acpIsLightMode()) return;
  if (event && event.target && event.target.closest && event.target.closest("#acp-upload-status")) {
    return;
  }
  if (acpImageUploadInFlight) {
    acpShowToast("Es läuft bereits ein Foto-Upload. Bitte kurz warten.");
    return;
  }
  var input = document.getElementById("acp-image-file-input");
  if (input) input.click();
}

function acpAbortImageUpload(event) {
  if (event && event.stopPropagation) event.stopPropagation();
  acpImageUploadSeq++;
  if (acpImageUploadAbortController) {
    try { acpImageUploadAbortController.abort(); } catch (_) {}
  }
}

function acpRevokeBlobUrls(urls) {
  if (!Array.isArray(urls) || !(window.URL && window.URL.revokeObjectURL)) return;
  for (var i = 0; i < urls.length; i++) {
    if (urls[i]) {
      try { URL.revokeObjectURL(urls[i]); } catch (_) {}
    }
  }
}

function acpBuildImageUploadBatches(validFiles, maxFilesPerBatch, maxBytesPerBatch) {
  var opts = window.__ACP_IMAGE_BATCH_OPTS || {};
  var maxFiles = (typeof maxFilesPerBatch === "number" && maxFilesPerBatch > 0)
    ? maxFilesPerBatch
    : (typeof opts.maxFiles === "number" && opts.maxFiles > 0 ? opts.maxFiles : 10);
  var maxBytes = (typeof maxBytesPerBatch === "number" && maxBytesPerBatch > 0)
    ? maxBytesPerBatch
    : (typeof opts.maxBytes === "number" && opts.maxBytes > 0 ? opts.maxBytes : 16 * 1024 * 1024);

  var batches = [];
  var current = [];
  var currentBytes = 0;
  for (var i = 0; i < validFiles.length; i++) {
    var f = validFiles[i];
    var fSize = f && typeof f.size === "number" ? f.size : 0;
    if (current.length > 0 && (current.length >= maxFiles || (currentBytes + fSize) > maxBytes)) {
      batches.push(current);
      current = [];
      currentBytes = 0;
    }
    current.push(f);
    currentBytes += fSize;
  }
  if (current.length > 0) {
    batches.push(current);
  }
  return batches;
}

function acpHandleFileInput(event) {
  if (!event || !event.target || !event.target.files) return;
  var files = Array.prototype.slice.call(event.target.files);
  event.target.value = "";
  if (files.length > 0) {
    acpUploadImageFiles(files);
  }
}

function acpInitUploadDropzone() {
  var zone = document.getElementById("acp-upload-zone");
  if (!zone) return;

  ["dragenter", "dragover"].forEach(function(eventName) {
    zone.addEventListener(eventName, function(e) {
      e.preventDefault();
      e.stopPropagation();
      zone.classList.add("dragover");
    }, false);
  });

  ["dragleave", "drop"].forEach(function(eventName) {
    zone.addEventListener(eventName, function(e) {
      e.preventDefault();
      e.stopPropagation();
      zone.classList.remove("dragover");
    }, false);
  });

  zone.addEventListener("drop", function(e) {
    var dt = e.dataTransfer;
    if (dt && dt.files && dt.files.length > 0) {
      var files = Array.prototype.slice.call(dt.files);
      acpUploadImageFiles(files);
    }
  }, false);
}

function acpUploadImageFile(file) {
  return acpUploadImageFiles(file ? [file] : []);
}

function acpUploadImageFiles(fileList) {
  if (acpIsLightMode()) return;
  var files = fileList ? Array.prototype.slice.call(fileList) : [];
  if (files.length === 0) return;

  if (acpImageUploadInFlight) {
    acpShowToast("Es läuft bereits ein Foto-Upload. Bitte kurz warten.");
    return;
  }

  if (window.location.protocol === "file:") {
    acpShowToast("Im lokalen Dateimodus: Bitte lege Fotos direkt in deinen Ordner <code>images/</code> ab.");
    return;
  }

  var MAX_TOTAL_SELECT = 30;
  if (files.length > MAX_TOTAL_SELECT) {
    acpShowToast("Maximal " + MAX_TOTAL_SELECT + " Fotos pro Durchgang möglich. Bitte wähle eine kleinere Gruppe.");
    return;
  }

  var validExts = [".jpg", ".jpeg", ".png", ".webp", ".svg", ".gif"];
  var validFiles = [];
  var clientRejected = [];

  for (var i = 0; i < files.length; i++) {
    var f = files[i];
    if (!f || !f.name) continue;
    var fNameLower = f.name.toLowerCase();
    var extMatch = validExts.some(function(ext) { return fNameLower.endsWith(ext); });
    if (!extMatch) {
      clientRejected.push({ original_name: f.name, error: "Dateiformat nicht unterstützt (erlaubt: JPG, PNG, WebP, SVG, GIF)." });
      continue;
    }
    var isSvg = fNameLower.endsWith(".svg");
    var maxBytesForFile = isSvg ? (1 * 1024 * 1024) : (15 * 1024 * 1024);
    if (f.size === 0) {
      clientRejected.push({ original_name: f.name, error: "Datei ist leer (0 Bytes)." });
      continue;
    }
    if (f.size > maxBytesForFile) {
      clientRejected.push({ original_name: f.name, error: isSvg ? "SVG grösser als 1 MB." : "Foto grösser als 15 MB." });
      continue;
    }
    validFiles.push(f);
  }

  if (validFiles.length === 0) {
    var rejMsg = clientRejected.length === 1
      ? ("<code>" + acpEscapeHtml(clientRejected[0].original_name) + "</code>: " + acpEscapeHtml(clientRejected[0].error))
      : (clientRejected.length + " Dateien übersprungen (Format, 0 Bytes oder Dateigrösse ungültig).");
    acpShowToast("Upload abgelehnt: " + rejMsg, 5000);
    return;
  }

  var clientSlug = acpResolveActiveClientSlug();
  if (!clientSlug) {
    acpShowToast("Mandanten-Kennung ungültig – Upload blockiert.");
    return;
  }

  var statusBox = document.getElementById("acp-upload-status");
  var statusText = document.getElementById("acp-upload-status-text");
  if (statusBox) statusBox.classList.add("is-active");

  // Offenes bilder.json-Fetch abbrechen, damit keine veraltete Antwort ACP_BILDER ueberschreibt
  acpImagesReqGen++;
  if (acpImagesAbortCtrl) {
    try { acpImagesAbortCtrl.abort(); } catch (_) {}
  }

  var batches = acpBuildImageUploadBatches(validFiles);
  var mySeq = ++acpImageUploadSeq; // Genau EINMAL vor der Paket-Schleife setzen!
  var allUploaded = [];
  var allRejected = clientRejected.slice();
  var totalUploadedKb = 0;
  var startedBatches = 0;
  var aborted = false;

  acpImageUploadInFlight = true;

  function runBatch(batchIdx) {
    if (mySeq !== acpImageUploadSeq) {
      aborted = true;
      return Promise.resolve();
    }
    if (batchIdx >= batches.length) {
      return Promise.resolve();
    }

    var batch = batches[batchIdx];
    var uploadedSoFar = allUploaded.length;
    if (statusText) {
      if (batches.length === 1 && batch.length === 1) {
        statusText.textContent = "Foto '" + batch[0].name + "' wird hochgeladen & bereitgestellt...";
      } else if (batches.length === 1) {
        statusText.textContent = batch.length + " Fotos werden hochgeladen & bereitgestellt...";
      } else {
        statusText.textContent = "Paket " + (batchIdx + 1) + " von " + batches.length +
          " (" + uploadedSoFar + " von " + validFiles.length + " Fotos) wird hochgeladen & bereitgestellt...";
      }
    }

    // Lokale Blob-URLs strikt pro Paket (kein globaler file.name Pre-Pop!)
    var batchBlobUrls = [];
    for (var b = 0; b < batch.length; b++) {
      var bUrl = "";
      try {
        if (window.URL && window.URL.createObjectURL) {
          bUrl = URL.createObjectURL(batch[b]);
        }
      } catch (_) {
        bUrl = "";
      }
      batchBlobUrls.push(bUrl);
    }

    var fd = new FormData();
    for (var j = 0; j < batch.length; j++) {
      fd.append("files", batch[j]);
    }
    fd.append("client", clientSlug);

    var ctrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
    acpImageUploadAbortController = ctrl;
    startedBatches++;

    var fetchOpts = { method: "POST", body: fd };
    if (ctrl) fetchOpts.signal = ctrl.signal;

    return fetch("/api/publish-career/upload-image", fetchOpts)
      .then(function(res) {
        return res.json().then(function(json) {
          if (!res.ok) {
            var errObj = new Error((json && json.error) || ("HTTP " + res.status));
            errObj.rejected = (json && Array.isArray(json.rejected)) ? json.rejected : [];
            throw errObj;
          }
          return json;
        });
      })
      .then(function(data) {
        if (mySeq !== acpImageUploadSeq) {
          acpRevokeBlobUrls(batchBlobUrls);
          aborted = true;
          return;
        }
        if (!data || !data.ok) {
          acpRevokeBlobUrls(batchBlobUrls);
          throw new Error((data && data.error) || "Upload fehlgeschlagen");
        }

        var usedIndices = {};
        var upList = Array.isArray(data.uploaded) && data.uploaded.length > 0
          ? data.uploaded
          : (data.filename ? [{ filename: data.filename, rel_path: data.rel_path, size_kb: data.size_kb, client_index: 0 }] : []);

        for (var u = 0; u < upList.length; u++) {
          var item = upList[u];
          var cIdx = (typeof item.client_index === "number") ? item.client_index : -1;
          if (cIdx >= 0 && batchBlobUrls[cIdx]) {
            if (item.rel_path) acpLocalBlobPreviews[item.rel_path] = batchBlobUrls[cIdx];
            if (item.filename) acpLocalBlobPreviews[item.filename] = batchBlobUrls[cIdx];
            usedIndices[cIdx] = true;
          }
          if (item.rel_path) {
            acpJustUploadedRelPaths[item.rel_path] = true;
          }
          if (item.filename) {
            acpJustUploadedRelPaths[item.filename] = true;
          }
          allUploaded.push(item);
          totalUploadedKb += (typeof item.size_kb === "number" ? item.size_kb : 0);
        }

        // Alle nicht verwendeten Blob-URLs (z. B. abgelehnte Dateien) sofort freigeben
        for (var rIdx = 0; rIdx < batchBlobUrls.length; rIdx++) {
          if (!usedIndices[rIdx] && batchBlobUrls[rIdx]) {
            try { URL.revokeObjectURL(batchBlobUrls[rIdx]); } catch (_) {}
          }
        }

        if (Array.isArray(data.rejected) && data.rejected.length > 0) {
          for (var rj = 0; rj < data.rejected.length; rj++) {
            allRejected.push(data.rejected[rj]);
          }
        }

        if (upList.length > 0 && upList[0].rel_path) {
          acpJustUploadedRelPath = upList[0].rel_path;
        }
        if (Array.isArray(data.bilder) && data.bilder.length > 0) {
          ACP_BILDER = data.bilder;
        }

        acpCurrentImageSort = "newest";
        var sortEl = document.getElementById("acp-images-sort");
        if (sortEl) sortEl.value = "newest";
        acpRenderImagesGrid();

        var modal = document.getElementById("acp-images-modal");
        if (modal) {
          var modalBody = modal.querySelector(".acp-modal-body");
          if (modalBody) modalBody.scrollTop = 0;
        }

        return runBatch(batchIdx + 1);
      })
      .catch(function(err) {
        acpRevokeBlobUrls(batchBlobUrls);
        if (err && err.name === "AbortError") {
          aborted = true;
          return;
        }
        if (mySeq !== acpImageUploadSeq) {
          aborted = true;
          return;
        }
        if (err && Array.isArray(err.rejected) && err.rejected.length > 0 && batches.length > 1) {
          for (var ej = 0; ej < err.rejected.length; ej++) {
            allRejected.push(err.rejected[ej]);
          }
          return runBatch(batchIdx + 1);
        }
        throw err;
      });
  }

  return runBatch(0)
    .then(function() {
      if (aborted || mySeq !== acpImageUploadSeq) {
        if (startedBatches > 0) {
          var abortMsg = allUploaded.length > 0
            ? ("Upload abgebrochen. " + allUploaded.length + " Foto(s) wurden bereits gespeichert; ein laufendes Paket wird serverseitig ggf. noch fertiggestellt.")
            : "Upload abgebrochen. Ein bereits gesendetes Paket wird serverseitig ggf. noch fertiggestellt.";
          acpShowToast(abortMsg, 5000);
          if (acpImagesModalOpen) acpRefreshImages(null, false);
        }
        return;
      }

      var roundedKb = Math.round(totalUploadedKb * 10) / 10;
      var skipSuffix = "";
      if (allRejected.length > 0) {
        var firstRejName = acpEscapeHtml((allRejected[0] && (allRejected[0].original_name || allRejected[0].filename)) || "Datei");
        var firstRejErr = acpEscapeHtml((allRejected[0] && allRejected[0].error) || "ungültig");
        skipSuffix = allRejected.length === 1
          ? (" (1 Datei übersprungen: <code>" + firstRejName + "</code> – " + firstRejErr + ")")
          : (" (" + allRejected.length + " Dateien übersprungen, u. a. <code>" + firstRejName + "</code>)");
      }

      if (allUploaded.length === 1) {
        acpShowToast("Foto <code>" + acpEscapeHtml(allUploaded[0].filename) + "</code> (" + acpEscapeHtml(allUploaded[0].size_kb) + " KB) erfolgreich im Bilder-Pool bereitgestellt!" + skipSuffix, allRejected.length > 0 ? 5500 : 3500);
      } else if (allUploaded.length > 1) {
        acpShowToast(allUploaded.length + " Fotos (" + roundedKb + " KB) erfolgreich im Bilder-Pool bereitgestellt!" + skipSuffix, allRejected.length > 0 ? 5500 : 4000);
      } else {
        acpShowToast("Keine gültigen Fotos hochgeladen." + skipSuffix, 5000);
      }
    })
    .catch(function(err) {
      console.error("Upload-Fehler:", err);
      var safeErr = acpEscapeHtml((err && err.message) || "Unbekannter Fehler");
      acpShowToast("Upload fehlgeschlagen: " + safeErr, 5000);
      acpReportClientEvent("error", "Foto-Upload im Cockpit fehlgeschlagen", (err && err.message) || "unknown");
    })
    .finally(function() {
      acpImageUploadInFlight = false;
      acpImageUploadAbortController = null;
      if (statusBox) statusBox.classList.remove("is-active");
      var fileInput = document.getElementById("acp-image-file-input");
      if (fileInput) fileInput.value = "";
    });
}

function acpDeleteImage(relPath, filename, isUsed) {
  var safeName = acpEscapeHtml(filename);
  if (isUsed) {
    acpShowToast("Das Foto <code>" + safeName + "</code> wird aktuell in einer Stelle verwendet und kann nicht gelöscht werden. Tausche es zuerst aus.");
    return;
  }

  if (window.location.protocol === "file:") {
    acpShowToast("Im lokalen Dateimodus: Bitte lösche die Datei direkt aus deinem Ordner <code>images/</code>.");
    return;
  }

  var confirmed = confirm("Möchtest du das Foto '" + filename + "' wirklich löschen?\n\nEs wird dauerhaft aus dem Bilder-Pool, dem lokalen Ordner und dem Website-Speicher entfernt.");
  if (!confirmed) return;

  var statusBox = document.getElementById("acp-upload-status");
  var statusText = document.getElementById("acp-upload-status-text");
  if (statusBox) statusBox.classList.add("is-active");
  if (statusText) statusText.textContent = "Foto '" + filename + "' wird gelöscht...";

  var clientSlug = acpResolveActiveClientSlug();
  if (!clientSlug) { if (statusBox) statusBox.classList.remove("is-active"); acpShowToast("Mandanten-Kennung ungültig – Löschen blockiert."); return; }

  fetch("/api/publish-career/delete-image", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rel_path: relPath, client: clientSlug })
  })
    .then(function(res) {
      return res.json().then(function(json) {
        if (!res.ok) throw new Error(json.error || ("HTTP " + res.status));
        return json;
      });
    })
    .then(function(data) {
      if (statusBox) statusBox.classList.remove("is-active");
      if (data.ok) {
        if (Array.isArray(data.bilder)) {
          ACP_BILDER = data.bilder;
        } else {
          ACP_BILDER = ACP_BILDER.filter(function(b) { return b.rel_path !== relPath; });
        }
        if (acpJustUploadedRelPath === relPath) {
          acpJustUploadedRelPath = null;
        }
        if (acpJustUploadedRelPaths) {
          delete acpJustUploadedRelPaths[relPath];
          delete acpJustUploadedRelPaths[filename];
        }
        var oldBlob = acpLocalBlobPreviews[relPath] || acpLocalBlobPreviews[filename];
        if (oldBlob && window.URL && window.URL.revokeObjectURL && String(oldBlob).indexOf("blob:") === 0) {
          try { URL.revokeObjectURL(oldBlob); } catch (_) {}
        }
        delete acpLocalBlobPreviews[relPath];
        delete acpLocalBlobPreviews[filename];
        acpRenderImagesGrid();
        acpShowToast("Foto <code>" + safeName + "</code> erfolgreich gelöscht.");
      } else {
        throw new Error(data.error || "Löschen fehlgeschlagen");
      }
    })
    .catch(function(err) {
      if (statusBox) statusBox.classList.remove("is-active");
      console.error("Lösch-Fehler:", err);
      acpShowToast("Löschen fehlgeschlagen: " + acpEscapeHtml((err && err.message) || "Unbekannter Fehler"));
      acpReportClientEvent("error", "Foto-Löschen im Cockpit fehlgeschlagen", (err && err.message) || "unknown");
    });
}

// -------------------------------------------------------
// [2b] 3-TYPEN-MEDIATHEK: PDF-DOKUMENTE & STREAM-VIDEOS
// -------------------------------------------------------
function acpGetMediaClientSlug() {
  return acpResolveActiveClientSlug();
}

function acpShowMediaError(kind, msg) {
  var banner = document.getElementById(kind === "pdf" ? "acp-pdf-error-banner" : "acp-video-error-banner");
  var txt = document.getElementById(kind === "pdf" ? "acp-pdf-error-text" : "acp-video-error-text");
  if (txt) txt.textContent = msg || "Ein Fehler ist aufgetreten.";
  if (banner) banner.classList.add("is-visible");
}

function acpClearMediaError(kind) {
  var banner = document.getElementById(kind === "pdf" ? "acp-pdf-error-banner" : "acp-video-error-banner");
  var txt = document.getElementById(kind === "pdf" ? "acp-pdf-error-text" : "acp-video-error-text");
  if (txt) txt.textContent = "";
  if (banner) banner.classList.remove("is-visible");
}

function acpCopyMediaText(text, toastMsg) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(String(text || ""));
  }
  acpShowToast(acpEscapeHtml(toastMsg || "In die Zwischenablage kopiert!"));
}

function acpSwitchMediaTab(tab) {
  if (acpIsLightMode()) return;
  var nextTab = (tab === "pdfs" || tab === "videos") ? tab : "images";
  if (acpMediaPickerContext) {
    var allowedTab = acpMediaPickerContext.type === "pdf" ? "pdfs" : "images";
    if (nextTab !== allowedTab) return;
  }
  if (acpCurrentMediaTab === "images" && nextTab !== "images") {
    if (acpImageUploadInFlight) {
      acpAbortImageUpload();
    }
  }
  if (acpCurrentMediaTab === "videos" && nextTab !== "videos") {
    if (acpMediaUploadInFlight || acpActiveVideoUid) {
      acpAbortVideoUpload(true);
    }
  }
  acpStopVideoPoller();
  acpMediaReqGen++;
  acpCurrentMediaTab = nextTab;

  var tabs = ["images", "pdfs", "videos"];
  for (var i = 0; i < tabs.length; i++) {
    var t = tabs[i];
    var btn = document.getElementById("acp-media-tab-" + t);
    var panel = document.getElementById("acp-media-panel-" + t);
    var isActive = (t === nextTab);
    if (btn) {
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-selected", isActive ? "true" : "false");
    }
    if (panel) {
      panel.style.display = isActive ? "block" : "none";
    }
  }

  if (nextTab === "images") {
    acpRenderImagesGrid();
  } else if (nextTab === "pdfs") {
    acpRenderPdfsGrid();
    acpRefreshPdfs(false);
  } else if (nextTab === "videos") {
    acpRenderVideosGrid();
    acpRefreshVideos(false);
  }
}

function acpParseApiResponse(res) {
  return res.text().then(function(raw) {
    var data = {};
    try {
      data = raw ? JSON.parse(raw) : {};
    } catch (_) {
      data = {};
    }
    if (!res.ok) {
      var fallbackMsg = "HTTP " + res.status;
      if (res.status === 404) fallbackMsg = "Endpunkt oder Datei nicht gefunden (HTTP 404).";
      else if (res.status === 409) fallbackMsg = "Aktion blockiert: Datei ist noch im Einsatz oder gesperrt (HTTP 409).";
      else if (res.status === 429) fallbackMsg = "Zu viele Anfragen in kurzer Zeit (HTTP 429). Bitte kurz warten.";
      else if (res.status === 502 || res.status === 503 || res.status === 504) {
        fallbackMsg = "Mediendienst vorübergehend nicht erreichbar (HTTP " + res.status + ").";
      }
      throw new Error((data && data.error) ? data.error : fallbackMsg);
    }
    return data;
  });
}

// --- PDF-DOKUMENTE ---
function acpRefreshPdfs(showToast) {
  if (acpIsLightMode()) return;
  if (window.location.protocol !== "http:" && window.location.protocol !== "https:") return;
  var reqGen = acpMediaReqGen;
  var slug = acpGetMediaClientSlug();
  try { if (acpPdfsAbortCtrl) acpPdfsAbortCtrl.abort(); } catch (_) {}
  acpPdfsAbortCtrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
  var pdfFetchOpts = acpPdfsAbortCtrl ? { signal: acpPdfsAbortCtrl.signal } : {};
  fetch("/api/publish-career/media-pdfs?client=" + encodeURIComponent(slug), pdfFetchOpts)
    .then(acpParseApiResponse)
    .then(function(data) {
      if (reqGen !== acpMediaReqGen) return;
      acpClearMediaError("pdf");
      acpMediaPdfs = Array.isArray(data.pdfs) ? data.pdfs : [];
      var tabBadge = document.getElementById("acp-tab-count-pdfs");
      if (tabBadge) tabBadge.textContent = acpMediaPdfs.length;
      var qPill = document.getElementById("acp-pdfs-quota-pill");
      if (qPill) {
        var lim = data.limits || {};
        qPill.textContent = (data.total_count || acpMediaPdfs.length) + " / " + (lim.max_count || 100) + " PDFs · " + (data.total_mb || 0) + " / " + (lim.max_total_mb || 100) + " MB";
      }
      acpRenderPdfsGrid();
      if (showToast) {
        acpShowToast("PDF-Liste aktualisiert (" + acpMediaPdfs.length + " Dokumente)");
      }
    })
    .catch(function(err) {
      if (err && err.name === "AbortError") return;
      if (reqGen !== acpMediaReqGen) return;
      acpShowMediaError("pdf", "PDFs konnten nicht geladen werden: " + err.message);
    });
}

function acpSetPdfFilter(filterVal) {
  acpMediaPdfFilter = filterVal || "alle";
  var pills = document.querySelectorAll("#acp-pdf-filter-pills .acp-filter-pill");
  for (var i = 0; i < pills.length; i++) {
    pills[i].classList.toggle("active", pills[i].getAttribute("data-pdf-filter") === acpMediaPdfFilter);
  }
  acpRenderPdfsGrid();
}

function acpSetPdfSort(sortKey) {
  acpMediaPdfSort = sortKey || "newest";
  acpRenderPdfsGrid();
}

function acpRenderPdfsGrid() {
  var grid = document.getElementById("acp-pdfs-grid");
  if (!grid) return;

  var countAll = acpMediaPdfs.length;
  var countUsed = acpMediaPdfs.filter(function(p) { return !!p.is_used; }).length;
  var countFree = countAll - countUsed;
  var elAll = document.getElementById("count-pdfs-all");
  var elUsed = document.getElementById("count-pdfs-used");
  var elFree = document.getElementById("count-pdfs-free");
  var elTab = document.getElementById("acp-tab-count-pdfs");
  if (elAll) elAll.textContent = countAll;
  if (elUsed) elUsed.textContent = countUsed;
  if (elFree) elFree.textContent = countFree;
  if (elTab) elTab.textContent = countAll;

  var searchEl = document.getElementById("acp-pdfs-search");
  var q = (searchEl ? searchEl.value : "").toLowerCase().trim();

  var filtered = acpMediaPdfs.filter(function(p) {
    if (acpMediaPdfFilter === "used" && !p.is_used) return false;
    if (acpMediaPdfFilter === "free" && p.is_used) return false;
    if (q) {
      var fn = (p.filename || "").toLowerCase();
      var rp = (p.rel_path || "").toLowerCase();
      return fn.indexOf(q) !== -1 || rp.indexOf(q) !== -1;
    }
    return true;
  });

  filtered.sort(function(a, b) {
    if (acpMediaPdfSort === "name_asc") return (a.filename || "").localeCompare(b.filename || "");
    if (acpMediaPdfSort === "size_desc") return (b.size_bytes || 0) - (a.size_bytes || 0);
    if (acpMediaPdfSort === "used") {
      if (!!a.is_used !== !!b.is_used) return a.is_used ? -1 : 1;
      return (b.mtime || 0) - (a.mtime || 0);
    }
    return (b.mtime || 0) - (a.mtime || 0);
  });

  if (filtered.length === 0) {
    grid.innerHTML = '<div style="grid-column:1/-1; text-align:center; padding:44px 20px; color:#94a3b8;">Keine PDF-Dokumente gefunden. Lade oben dein erstes PDF hoch.</div>';
    return;
  }

  var docSvg = '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>';
  var html = "";
  for (var i = 0; i < filtered.length; i++) {
    var pdf = filtered[i];
    var escFile = acpEscapeHtml(pdf.filename);
    var escRel = acpEscapeHtml(pdf.rel_path);
    var badgeClass = pdf.is_used ? "badge-used" : "badge-free";
    var badgeText = pdf.is_used ? ("Im Einsatz (" + (pdf.used_in ? pdf.used_in.length : 0) + ")") : "Frei verfügbar";
    var usedDetails = "";
    if (pdf.is_used && Array.isArray(pdf.used_in) && pdf.used_in.length > 0) {
      var escUsed = acpEscapeHtml(pdf.used_in.join(", "));
      usedDetails = '<div style="font-size:10px; color:#94a3b8; margin-top:3px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="' + escUsed + '">' + escUsed + '</div>';
    }
    var sizeLabel = (pdf.size_bytes >= 1024 * 1024) ? (pdf.size_mb + " MB") : (pdf.size_kb + " KB");
    var dateMeta = pdf.mtime_str ? (" · " + acpEscapeHtml(pdf.mtime_str)) : "";
    var encodedHref = pdf.rel_path.split("/").map(encodeURIComponent).join("/");

    html += '<div class="acp-image-card">' +
      '<div class="acp-media-doc-thumb">' +
        docSvg +
        '<span class="acp-media-type-badge">PDF</span>' +
      '</div>' +
      '<div class="acp-card-body">' +
        '<div class="acp-card-title" title="' + escFile + '">' + escFile + '</div>' +
        '<div class="acp-card-meta">' + escRel + ' · ' + sizeLabel + dateMeta + '</div>' +
        '<div class="acp-card-badge ' + badgeClass + '">' + badgeText + usedDetails + '</div>' +
        '<div class="acp-media-actions-wrap">' +
          ((acpMediaPickerContext && acpMediaPickerContext.type === "pdf")
            ? '<button type="button" class="btn-card-swap" data-rel="' + escRel + '" data-name="' + escFile + '" onclick="acpPickMediaAsset(\'pdf\', this.getAttribute(\'data-rel\'), this.getAttribute(\'data-name\'))">PDF verknüpfen</button>'
            : '<button type="button" class="btn-card-swap" data-rel="' + escRel + '" data-name="' + escFile + '" onclick="acpCopyPdfAiPrompt(this.getAttribute(\'data-rel\'), this.getAttribute(\'data-name\'))">KI-Prompt</button>') +
          '<a href="' + encodedHref + '" target="_blank" rel="noopener noreferrer" class="btn-card-copy" style="text-decoration:none; display:inline-flex; align-items:center;">Öffnen</a>' +
          '<button type="button" class="btn-card-copy" data-rel="' + escRel + '" onclick="acpCopyMediaText(this.getAttribute(\'data-rel\'), \'PDF-Pfad kopiert!\')">Link</button>' +
          '<button type="button" class="btn-card-delete ' + (pdf.is_used ? "is-disabled" : "") + '" data-rel="' + escRel + '" data-name="' + escFile + '" data-used="' + (pdf.is_used ? "1" : "0") + '" onclick="acpDeletePdf(this.getAttribute(\'data-rel\'), this.getAttribute(\'data-name\'), this.getAttribute(\'data-used\')===\'1\')" title="' + (pdf.is_used ? "Im Einsatz, kann nicht gelöscht werden" : "PDF löschen") + '">×</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }
  grid.innerHTML = html;
}

function acpCopyPdfAiPrompt(relPath, filename) {
  var promptText = "Bitte verlinke das PDF-Dokument \"" + filename + "\" (Pfad: " + relPath + ") sauber als Download-Button mit target=\"_blank\" rel=\"noopener noreferrer\" im gewünschten Abschnitt meiner Website.";
  acpCopyMediaText(promptText, "KI-Prompt für PDF kopiert!");
}

function acpHandlePdfFileInput(event) {
  var input = event && event.target;
  var file = input && input.files && input.files[0];
  if (file) {
    acpUploadPdfFile(file);
  }
  if (input) input.value = "";
}

function acpInitPdfDropzone() {
  var zone = document.getElementById("acp-pdf-upload-zone");
  if (!zone) return;
  ["dragenter", "dragover"].forEach(function(ev) {
    zone.addEventListener(ev, function(e) { e.preventDefault(); e.stopPropagation(); zone.classList.add("dragover"); }, false);
  });
  ["dragleave", "drop"].forEach(function(ev) {
    zone.addEventListener(ev, function(e) { e.preventDefault(); e.stopPropagation(); zone.classList.remove("dragover"); }, false);
  });
  zone.addEventListener("drop", function(e) {
    var dt = e.dataTransfer;
    if (dt && dt.files && dt.files.length > 0) {
      acpUploadPdfFile(dt.files[0]);
    }
  }, false);
}

function acpUploadPdfFile(file) {
  if (!file) return;
  acpClearMediaError("pdf");
  var inputEl = document.getElementById("acp-pdf-file-input");

  if (acpPdfUploadInFlight) {
    acpShowMediaError("pdf", "Es läuft bereits ein PDF-Upload. Bitte kurz warten.");
    return;
  }
  if (!file.name.toLowerCase().endsWith(".pdf")) {
    acpShowMediaError("pdf", "Nicht unterstütztes Format: Erlaubt sind ausschliesslich PDF-Dateien (.pdf).");
    if (inputEl) inputEl.value = "";
    return;
  }
  if (file.size <= 0) {
    acpShowMediaError("pdf", "Leere Datei (0 Bytes) kann nicht hochgeladen werden.");
    if (inputEl) inputEl.value = "";
    return;
  }
  if (file.size > 15 * 1024 * 1024) {
    acpShowMediaError("pdf", "Die PDF-Datei ist grösser als 15 MB.");
    if (inputEl) inputEl.value = "";
    return;
  }

  acpPdfUploadInFlight = true;
  var statusBox = document.getElementById("acp-pdf-upload-status");
  var statusText = document.getElementById("acp-pdf-upload-status-text");
  if (statusBox) statusBox.classList.add("is-active");
  if (statusText) statusText.textContent = "PDF '" + file.name + "' wird hochgeladen & bereitgestellt...";

  var fd = new FormData();
  fd.append("file", file);
  fd.append("client", acpGetMediaClientSlug());

  fetch("/api/publish-career/upload-pdf", { method: "POST", body: fd })
    .then(acpParseApiResponse)
    .then(function(data) {
      acpPdfUploadInFlight = false;
      if (statusBox) statusBox.classList.remove("is-active");
      if (inputEl) inputEl.value = "";
      acpShowToast("PDF <code>" + acpEscapeHtml(data.filename) + "</code> erfolgreich hochgeladen!");
      acpRefreshPdfs(false);
    })
    .catch(function(err) {
      acpPdfUploadInFlight = false;
      if (statusBox) statusBox.classList.remove("is-active");
      if (inputEl) inputEl.value = "";
      acpShowMediaError("pdf", "PDF-Upload fehlgeschlagen: " + err.message);
    });
}

function acpDeletePdf(relPath, filename, isUsed) {
  acpClearMediaError("pdf");
  if (isUsed) {
    acpShowMediaError("pdf", "Löschen verweigert: '" + filename + "' ist aktuell auf deiner Website verlinkt.");
    return;
  }
  var confirmed = confirm("Möchtest du das PDF '" + filename + "' wirklich dauerhaft löschen?");
  if (!confirmed) return;

  fetch("/api/publish-career/delete-pdf", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ client: acpGetMediaClientSlug(), rel_path: relPath })
  })
    .then(acpParseApiResponse)
    .then(function() {
      acpShowToast("PDF <code>" + acpEscapeHtml(filename) + "</code> gelöscht.");
      acpRefreshPdfs(false);
    })
    .catch(function(err) {
      acpShowMediaError("pdf", err.message);
    });
}

// --- VIDEOS (CLOUDFLARE STREAM) ---
function acpTriggerVideoFilePicker(event) {
  if (acpMediaUploadInFlight) return;
  if (event && event.target && event.target.closest && event.target.closest(".acp-video-title-row")) return;
  var inp = document.getElementById("acp-video-file-input");
  if (inp) inp.click();
}

function acpStopVideoPoller() {
  if (acpVideoPollTimer) {
    clearInterval(acpVideoPollTimer);
    acpVideoPollTimer = null;
  }
}

function acpStartVideoEncodingPoller(uid) {
  acpStopVideoPoller();
  if (!uid) return;
  var attempts = 0;
  acpVideoPollTimer = setInterval(function() {
    attempts++;
    if (!acpImagesModalOpen || acpCurrentMediaTab !== "videos" || attempts > 30) {
      acpStopVideoPoller();
      return;
    }
    acpRefreshVideos(false, uid);
  }, 4000);
}

function acpAbortVideoUpload(silent) {
  var uidToClean = acpActiveVideoUid;
  if (acpActiveVideoXhr) {
    try { acpActiveVideoXhr.abort(); } catch (_) {}
    acpActiveVideoXhr = null;
  }
  acpMediaUploadInFlight = false;
  acpActiveVideoUid = null;
  acpStopVideoPoller();
  acpMediaReqGen++;

  var inp = document.getElementById("acp-video-file-input");
  if (inp) inp.value = "";
  var progWrap = document.getElementById("acp-video-progress-wrap");
  if (progWrap) progWrap.classList.remove("is-active");
  var bar = document.getElementById("acp-video-progress-bar");
  if (bar) bar.style.width = "0%";
  var pct = document.getElementById("acp-video-progress-pct");
  if (pct) pct.textContent = "0 %";

  if (uidToClean) {
    fetch("/api/publish-career/delete-video", {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ client: acpGetMediaClientSlug(), uid: uidToClean, only_pending: true })
    }).catch(function() {});
  }
  if (!silent) {
    acpShowToast("Video-Upload abgebrochen und sauber bereinigt.");
  }
}

function acpRefreshVideos(showToast, activeUidOverride) {
  if (window.location.protocol !== "http:" && window.location.protocol !== "https:") return;
  var reqGen = acpMediaReqGen;
  var slug = acpGetMediaClientSlug();
  var url = "/api/publish-career/media-videos?client=" + encodeURIComponent(slug);
  var effUid = activeUidOverride || acpActiveVideoUid;
  if (effUid) url += "&active_uid=" + encodeURIComponent(effUid);

  fetch(url)
    .then(acpParseApiResponse)
    .then(function(data) {
      if (reqGen !== acpMediaReqGen) return;
      acpClearMediaError("video");
      acpMediaVideos = Array.isArray(data.videos) ? data.videos : [];
      var tabBadge = document.getElementById("acp-tab-count-videos");
      if (tabBadge) tabBadge.textContent = acpMediaVideos.length;
      var qPill = document.getElementById("acp-videos-quota-pill");
      if (qPill && data.quota) {
        qPill.textContent = (data.quota.used_videos || 0) + " / " + (data.quota.max_videos || 30) + " Videos · " + (data.quota.used_minutes || 0) + " / " + (data.quota.max_minutes || 120) + " Min.";
      }
      if (activeUidOverride) {
        var found = acpMediaVideos.find(function(v) { return v.uid === activeUidOverride; });
        if (found && (found.ready_to_stream || found.state === "ready" || found.state === "error")) {
          acpStopVideoPoller();
        }
      }
      acpRenderVideosGrid();
      if (showToast) {
        acpShowToast("Videoliste aktualisiert (" + acpMediaVideos.length + " Videos)");
      }
    })
    .catch(function(err) {
      if (reqGen !== acpMediaReqGen) return;
      acpShowMediaError("video", err.message);
    });
}

function acpSetVideoFilter(filterVal) {
  acpMediaVideoFilter = filterVal || "alle";
  var pills = document.querySelectorAll("#acp-video-filter-pills .acp-filter-pill");
  for (var i = 0; i < pills.length; i++) {
    pills[i].classList.toggle("active", pills[i].getAttribute("data-video-filter") === acpMediaVideoFilter);
  }
  acpRenderVideosGrid();
}

function acpRenderVideosGrid() {
  var grid = document.getElementById("acp-videos-grid");
  if (!grid) return;

  var countAll = acpMediaVideos.length;
  var countReady = acpMediaVideos.filter(function(v) { return v.ready_to_stream || v.state === "ready"; }).length;
  var countUsed = acpMediaVideos.filter(function(v) { return !!v.is_used; }).length;
  var elAll = document.getElementById("count-videos-all");
  var elReady = document.getElementById("count-videos-ready");
  var elUsed = document.getElementById("count-videos-used");
  var elTab = document.getElementById("acp-tab-count-videos");
  if (elAll) elAll.textContent = countAll;
  if (elReady) elReady.textContent = countReady;
  if (elUsed) elUsed.textContent = countUsed;
  if (elTab) elTab.textContent = countAll;

  var searchEl = document.getElementById("acp-videos-search");
  var q = (searchEl ? searchEl.value : "").toLowerCase().trim();

  var filtered = acpMediaVideos.filter(function(v) {
    if (acpMediaVideoFilter === "ready" && !(v.ready_to_stream || v.state === "ready")) return false;
    if (acpMediaVideoFilter === "used" && !v.is_used) return false;
    if (q) {
      var tt = (v.title || "").toLowerCase();
      var uu = (v.uid || "").toLowerCase();
      return tt.indexOf(q) !== -1 || uu.indexOf(q) !== -1;
    }
    return true;
  });

  if (filtered.length === 0) {
    grid.innerHTML = '<div style="grid-column:1/-1; text-align:center; padding:44px 20px; color:#94a3b8;">Noch keine Videos für diesen Mandanten hochgeladen.</div>';
    return;
  }

  var videoSvg = '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>';
  var html = "";
  for (var i = 0; i < filtered.length; i++) {
    var v = filtered[i];
    var escTitle = acpEscapeHtml(v.title || v.uid);
    var escUid = acpEscapeHtml(v.uid);
    var isReady = !!(v.ready_to_stream || v.state === "ready");
    var stateLabel = isReady ? "Bereit" : ("Wird verarbeitet (" + acpEscapeHtml(v.state) + ")");
    var thumbHtml = isReady && v.thumbnail_url
      ? '<img src="' + acpEscapeHtml(v.thumbnail_url) + '" alt="' + escTitle + '" class="acp-card-thumb" loading="lazy" onerror="this.style.display=\'none\';">'
      : '<div class="acp-media-doc-thumb" style="border-bottom:none; height:100%;">' + videoSvg + '<span class="acp-media-type-badge">' + stateLabel + '</span></div>';

    var durLabel = v.duration ? (Math.round(v.duration) + " s") : "–";
    var sizeLabel = v.size_mb ? (v.size_mb + " MB") : "–";
    var badgeClass = v.is_used ? "badge-used" : "badge-free";
    var badgeText = v.is_used ? ("Im Einsatz (" + (v.used_in ? v.used_in.length : 0) + ")") : "Frei verfügbar";
    var usedDetails = "";
    if (v.is_used && Array.isArray(v.used_in) && v.used_in.length > 0) {
      var escUsed = acpEscapeHtml(v.used_in.join(", "));
      usedDetails = '<div style="font-size:10px; color:#94a3b8; margin-top:3px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="' + escUsed + '">' + escUsed + '</div>';
    }

    html += '<div class="acp-image-card">' +
      '<div class="acp-card-thumb-wrap">' + thumbHtml + '</div>' +
      '<div class="acp-card-body">' +
        '<div class="acp-card-title" title="' + escTitle + '">' + escTitle + '</div>' +
        '<div class="acp-card-meta">' + durLabel + ' · ' + sizeLabel + ' · ' + stateLabel + '</div>' +
        '<div class="acp-card-badge ' + badgeClass + '">' + badgeText + usedDetails + '</div>' +
        '<div class="acp-media-actions-wrap">' +
          '<button type="button" class="btn-card-swap" data-uid="' + escUid + '" onclick="acpOpenVideoPreview(this.getAttribute(\'data-uid\'))">Vorschau</button>' +
          '<button type="button" class="btn-card-copy" data-uid="' + escUid + '" onclick="acpCopyVideoEmbed(this.getAttribute(\'data-uid\'))">Embed-Code</button>' +
          '<button type="button" class="btn-card-copy" data-uid="' + escUid + '" onclick="acpCopyVideoLink(this.getAttribute(\'data-uid\'))">Link</button>' +
          '<button type="button" class="btn-card-copy" data-uid="' + escUid + '" onclick="acpCopyVideoAiPrompt(this.getAttribute(\'data-uid\'))">KI-Prompt</button>' +
          '<button type="button" class="btn-card-delete ' + (v.is_used ? "is-disabled" : "") + '" data-uid="' + escUid + '" data-title="' + escTitle + '" data-used="' + (v.is_used ? "1" : "0") + '" onclick="acpDeleteVideo(this.getAttribute(\'data-uid\'), this.getAttribute(\'data-title\'), this.getAttribute(\'data-used\')===\'1\')" title="' + (v.is_used ? "Auf Website eingebettet, kann nicht gelöscht werden" : "Video löschen") + '">×</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }
  grid.innerHTML = html;
}

function acpFindVideoByUid(uid) {
  for (var i = 0; i < acpMediaVideos.length; i++) {
    if (acpMediaVideos[i].uid === uid) return acpMediaVideos[i];
  }
  return null;
}

function acpCopyVideoEmbed(uid) {
  var v = acpFindVideoByUid(uid);
  if (v && v.embed_code) acpCopyMediaText(v.embed_code, "Embed-Code kopiert!");
}

function acpCopyVideoLink(uid) {
  var v = acpFindVideoByUid(uid);
  if (v && v.iframe_url) acpCopyMediaText(v.iframe_url, "Video-Link kopiert!");
}

function acpCopyVideoAiPrompt(uid) {
  var v = acpFindVideoByUid(uid);
  if (!v) return;
  var promptText = "Bitte bette das Video \"" + v.title + "\" responsiv (16:9) an der gewünschten Stelle meiner Website ein. Embed-Code:\n" + v.embed_code;
  acpCopyMediaText(promptText, "KI-Prompt für Video kopiert!");
}

function acpOpenVideoPreview(uid) {
  var v = acpFindVideoByUid(uid);
  if (!v || !v.iframe_url) return;
  var overlay = document.getElementById("acp-video-preview-overlay");
  var titleEl = document.getElementById("acp-video-preview-title");
  var stage = document.getElementById("acp-video-preview-stage");
  if (titleEl) titleEl.textContent = v.title || "Video-Vorschau";
  if (stage) {
    stage.innerHTML = "";
    var ifr = document.createElement("iframe");
    ifr.src = v.iframe_url;
    ifr.allow = "accelerometer;gyroscope;autoplay;encrypted-media;picture-in-picture;";
    ifr.allowFullscreen = true;
    ifr.style.cssText = "border:none;position:absolute;top:0;left:0;width:100%;height:100%;";
    stage.appendChild(ifr);
  }
  if (overlay) overlay.classList.add("is-open");
}

function acpOpenReviewVideoHelp() {
  var overlay = document.getElementById("acp-video-preview-overlay");
  var titleEl = document.getElementById("acp-video-preview-title");
  var stage = document.getElementById("acp-video-preview-stage");
  if (titleEl) titleEl.textContent = "Video-Anleitung: Korrektur-Modus (Feedback & Pins)";
  if (stage) {
    stage.innerHTML = "";
    var vid = document.createElement("video");
    vid.src = "https://vorschau.fastsite.ch/reports/fastsite-korrektur-modus-erklaervideo.mp4";
    vid.controls = true;
    vid.autoplay = true;
    vid.playsInline = true;
    vid.preload = "metadata";
    vid.setAttribute("data-acp-light-allowed", "1");
    vid.style.cssText = "position:absolute;top:0;left:0;width:100%;height:100%;background:#000;outline:none;";
    stage.appendChild(vid);
  }
  if (overlay) overlay.classList.add("is-open");
}

function acpOpenTrackingVideoHelp() {
  var overlay = document.getElementById("acp-video-preview-overlay");
  var titleEl = document.getElementById("acp-video-preview-title");
  var stage = document.getElementById("acp-video-preview-stage");
  if (titleEl) titleEl.textContent = "Video-Anleitung: Tracking, Google & Cookie-Hinweis";
  if (stage) {
    stage.innerHTML = "";
    var vid = document.createElement("video");
    vid.src = "https://vorschau.fastsite.ch/reports/fastsite-tracking-cookie-erklaervideo.mp4";
    vid.controls = true;
    vid.autoplay = true;
    vid.playsInline = true;
    vid.preload = "metadata";
    vid.setAttribute("data-acp-light-allowed", "1");
    vid.style.cssText = "position:absolute;top:0;left:0;width:100%;height:100%;background:#000;outline:none;";
    stage.appendChild(vid);
  }
  if (overlay) overlay.classList.add("is-open");
}

function acpCloseVideoPreview() {
  var overlay = document.getElementById("acp-video-preview-overlay");
  var stage = document.getElementById("acp-video-preview-stage");
  if (stage) stage.innerHTML = "";
  if (overlay) overlay.classList.remove("is-open");
}

function acpHandleVideoFileInput(event) {
  var input = event && event.target;
  var file = input && input.files && input.files[0];
  if (file) {
    acpUploadVideoFile(file);
  }
  if (input) input.value = "";
}

function acpInitVideoDropzone() {
  var zone = document.getElementById("acp-video-upload-zone");
  if (!zone) return;
  ["dragenter", "dragover"].forEach(function(ev) {
    zone.addEventListener(ev, function(e) { e.preventDefault(); e.stopPropagation(); zone.classList.add("dragover"); }, false);
  });
  ["dragleave", "drop"].forEach(function(ev) {
    zone.addEventListener(ev, function(e) { e.preventDefault(); e.stopPropagation(); zone.classList.remove("dragover"); }, false);
  });
  zone.addEventListener("drop", function(e) {
    var dt = e.dataTransfer;
    if (dt && dt.files && dt.files.length > 0) {
      acpUploadVideoFile(dt.files[0]);
    }
  }, false);
}

function acpUploadVideoFile(file) {
  if (!file) return;
  acpClearMediaError("video");
  var inputEl = document.getElementById("acp-video-file-input");

  if (acpMediaUploadInFlight) {
    acpShowMediaError("video", "Es läuft bereits ein Video-Upload. Bitte zuerst abschliessen oder abbrechen.");
    return;
  }

  var lowerName = file.name.toLowerCase();
  var validExts = [".mp4", ".mov", ".webm", ".m4v"];
  var isValid = validExts.some(function(ext) { return lowerName.endsWith(ext); });
  if (!isValid) {
    acpShowMediaError("video", "Nicht unterstütztes Videoformat. Erlaubt sind MP4, MOV, WebM und M4V.");
    if (inputEl) inputEl.value = "";
    return;
  }
  if (file.size <= 0) {
    acpShowMediaError("video", "Leere Datei (0 Bytes) kann nicht hochgeladen werden.");
    if (inputEl) inputEl.value = "";
    return;
  }
  if (file.size > 200 * 1024 * 1024) {
    acpShowMediaError("video", "Das Video ist grösser als 200 MB. Bitte komprimiere oder kürze die Datei.");
    if (inputEl) inputEl.value = "";
    return;
  }

  acpMediaUploadInFlight = true;
  var titleInp = document.getElementById("acp-video-title-input");
  var rawTitle = titleInp ? titleInp.value.trim() : "";
  if (!rawTitle) {
    rawTitle = file.name.replace(/\.[^.]+$/, "");
  }

  var progWrap = document.getElementById("acp-video-progress-wrap");
  var progLabel = document.getElementById("acp-video-progress-label");
  var progPct = document.getElementById("acp-video-progress-pct");
  var progBar = document.getElementById("acp-video-progress-bar");
  if (progWrap) progWrap.classList.add("is-active");
  if (progLabel) progLabel.textContent = "Upload-Slot wird reserviert für '" + file.name + "'...";
  if (progPct) progPct.textContent = "0 %";
  if (progBar) progBar.style.width = "0%";

  fetch("/api/publish-career/video-direct-upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client: acpGetMediaClientSlug(),
      title: rawTitle,
      filename: file.name,
      size_bytes: file.size
    })
  })
    .then(acpParseApiResponse)
    .then(function(data) {
      if (!acpMediaUploadInFlight) return;
      if (!data.upload_url || !data.uid) {
        throw new Error("Keine gültige Upload-URL vom Server erhalten.");
      }
      acpActiveVideoUid = data.uid;
      if (progLabel) progLabel.textContent = "Video '" + file.name + "' wird in die Video-Bibliothek hochgeladen...";

      var formData = new FormData();
      formData.append("file", file);

      var xhr = new XMLHttpRequest();
      acpActiveVideoXhr = xhr;
      xhr.open("POST", data.upload_url, true);
      xhr.timeout = 90 * 60 * 1000;

      xhr.upload.onprogress = function(ev) {
        if (ev.lengthComputable && ev.total > 0) {
          var percent = Math.min(100, Math.round((ev.loaded / ev.total) * 100));
          if (progBar) progBar.style.width = percent + "%";
          if (progPct) progPct.textContent = percent + " %";
        }
      };

      xhr.onload = function() {
        var finishedUid = acpActiveVideoUid;
        acpActiveVideoXhr = null;
        if (xhr.status >= 200 && xhr.status < 300) {
          acpMediaUploadInFlight = false;
          acpActiveVideoUid = null;
          if (progWrap) progWrap.classList.remove("is-active");
          if (inputEl) inputEl.value = "";
          if (titleInp) titleInp.value = "";
          acpShowToast("Video hochgeladen! Video-Optimierung läuft...");
          acpRefreshVideos(false, finishedUid);
          acpStartVideoEncodingPoller(finishedUid);
        } else {
          acpAbortVideoUpload(true);
          acpShowMediaError("video", "Video-Upload fehlgeschlagen (HTTP " + xhr.status + ").");
        }
      };

      xhr.onerror = function() {
        acpAbortVideoUpload(true);
        acpShowMediaError("video", "Netzwerkfehler beim Video-Upload. Bitte Verbindung prüfen und erneut versuchen.");
      };

      xhr.ontimeout = function() {
        acpAbortVideoUpload(true);
        acpShowMediaError("video", "Zeitüberschreitung beim Video-Upload (90 Min.).");
      };

      xhr.send(formData);
    })
    .catch(function(err) {
      acpMediaUploadInFlight = false;
      acpActiveVideoXhr = null;
      acpActiveVideoUid = null;
      if (progWrap) progWrap.classList.remove("is-active");
      if (inputEl) inputEl.value = "";
      acpShowMediaError("video", err.message);
    });
}

function acpDeleteVideo(uid, title, isUsed) {
  acpClearMediaError("video");
  if (isUsed) {
    acpShowMediaError("video", "Löschen verweigert: Das Video '" + title + "' ist aktuell auf deiner Website eingebettet.");
    return;
  }
  var confirmed = confirm("Möchtest du das Video '" + title + "' wirklich dauerhaft aus der Video-Bibliothek löschen?");
  if (!confirmed) return;

  fetch("/api/publish-career/delete-video", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ client: acpGetMediaClientSlug(), uid: uid, only_pending: false })
  })
    .then(acpParseApiResponse)
    .then(function() {
      acpShowToast("Video gelöscht.");
      acpRefreshVideos(false);
    })
    .catch(function(err) {
      acpShowMediaError("video", err.message);
    });
}

function acpEnsureSpotlightCssInDoc(doc) {
  if (!doc) return;
  var existing = doc.getElementById("acp-swap-spotlight-css");
  if (!existing) {
    var style = doc.createElement("style");
    style.id = "acp-swap-spotlight-css";
    style.textContent = [
      "body.acp-swap-mode-active .top-bar,",
      "body.acp-swap-mode-active header:not(:has(img)),",
      "body.acp-swap-mode-active h1,",
      "body.acp-swap-mode-active h2,",
      "body.acp-swap-mode-active h3,",
      "body.acp-swap-mode-active h4,",
      "body.acp-swap-mode-active h5,",
      "body.acp-swap-mode-active p,",
      "body.acp-swap-mode-active .eyebrow,",
      "body.acp-swap-mode-active .eyebrow2,",
      "body.acp-swap-mode-active .trust,",
      "body.acp-swap-mode-active .hero-cta,",
      "body.acp-swap-mode-active .btn,",
      "body.acp-swap-mode-active button,",
      "body.acp-swap-mode-active .gruende,",
      "body.acp-swap-mode-active .grund,",
      "body.acp-swap-mode-active .inserat,",
      "body.acp-swap-mode-active .inserat-bg,",
      "body.acp-swap-mode-active .blitz-bewerbung,",
      "body.acp-swap-mode-active .blitz-karte,",
      "body.acp-swap-mode-active .form-box,",
      "body.acp-swap-mode-active form,",
      "body.acp-swap-mode-active .faq,",
      "body.acp-swap-mode-active .rot-linie,",
      "body.acp-swap-mode-active .sticky-cta,",
      "body.acp-swap-mode-active .wa-direkt-box,",
      "body.acp-swap-mode-active .kontakt-karte,",
      "body.acp-swap-mode-active .vorteil,",
      "body.acp-swap-mode-active .fakten,",
      "body.acp-swap-mode-active .leistungen,",
      "body.acp-swap-mode-active .cta-band,",
      "body.acp-swap-mode-active footer {",
      "  opacity: 0.25 !important;",
      "  pointer-events: none !important;",
      "  transition: opacity 0.3s ease !important;",
      "}",
      "body.acp-swap-mode-active .hero {",
      "  position: relative !important;",
      "  cursor: pointer !important;",
      "  pointer-events: auto !important;",
      "  outline: 5px solid #facc15 !important;",
      "  outline-offset: -5px !important;",
      "  box-shadow: inset 0 0 100px rgba(250, 204, 21, 0.45), 0 0 60px rgba(250, 204, 21, 0.7) !important;",
      "  opacity: 1 !important;",
      "}",
      "body.acp-swap-mode-active .hero:hover {",
      "  outline-color: #ffffff !important;",
      "  box-shadow: inset 0 0 120px rgba(250, 204, 21, 0.65), 0 0 80px rgba(250, 204, 21, 0.9) !important;",
      "}",
      "body.acp-swap-mode-active .hero::before {",
      "  content: \"HIER KLICKEN: HERO-BILD SOFORT ERSETZEN (oder ESC zum Abbrechen)\" !important;",
      "  position: absolute !important;",
      "  top: 24px !important;",
      "  left: 50% !important;",
      "  transform: translateX(-50%) !important;",
      "  z-index: 1000 !important;",
      "  background: #facc15 !important;",
      "  color: #0f172a !important;",
      "  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;",
      "  font-size: 14px !important;",
      "  font-weight: 800 !important;",
      "  letter-spacing: 0.5px !important;",
      "  padding: 10px 24px !important;",
      "  border-radius:8px;",
      "  box-shadow: 0 4px 25px rgba(0,0,0,0.7), 0 0 30px rgba(250, 204, 21, 0.9) !important;",
      "  pointer-events: none !important;",
      "  animation: acpPulseBadge 1.8s infinite ease-in-out !important;",
      "  white-space: nowrap !important;",
      "}",
      "body.acp-swap-mode-active img,",
      "body.acp-swap-mode-active [data-slot*=\"bild\"],",
      "body.acp-swap-mode-active [data-slot*=\"foto\"],",
      "body.acp-swap-mode-active [data-slot*=\"image\"],",
      "body.acp-swap-mode-active [data-slot*=\"logo\"],",
      "body.acp-swap-mode-active .kollege img,",
      "body.acp-swap-mode-active .team-card img {",
      "  opacity: 1 !important;",
      "  outline: 4px solid #facc15 !important;",
      "  outline-offset: 4px !important;",
      "  box-shadow: 0 0 35px rgba(250, 204, 21, 0.95), 0 0 15px rgba(250, 204, 21, 0.8) !important;",
      "  cursor: pointer !important;",
      "  pointer-events: auto !important;",
      "  position: relative !important;",
      "  z-index: 200 !important;",
      "  transition: transform 0.2s ease, box-shadow 0.2s ease, outline-color 0.2s ease !important;",
      "}",
      "body.acp-swap-mode-active img:hover,",
      "body.acp-swap-mode-active [data-slot*=\"bild\"]:hover,",
      "body.acp-swap-mode-active [data-slot*=\"foto\"]:hover {",
      "  transform: scale(1.06) !important;",
      "  outline-color: #ffffff !important;",
      "  box-shadow: 0 0 50px rgba(250, 204, 21, 1), 0 0 25px #ffffff !important;",
      "}",
      "body.acp-swap-mode-active .team,",
      "body.acp-swap-mode-active .kollegen,",
      "body.acp-swap-mode-active .kollege {",
      "  opacity: 1 !important;",
      "  pointer-events: auto !important;",
      "}",
      "body.acp-swap-mode-active .kollege strong,",
      "body.acp-swap-mode-active .kollege span {",
      "  opacity: 0.9 !important;",
      "  color: #facc15 !important;",
      "}"
    ].join("\n");
    doc.head.appendChild(style);
  }

  if (!doc._acpSwapListenerAttached) {
    doc._acpSwapListenerAttached = true;
    doc.addEventListener("click", function(e) {
      if (!acpSelectedSwapImage) return;
      var targetImg = e.target.closest ? e.target.closest("img") : null;
      var targetHero = e.target.closest ? e.target.closest(".hero, [data-slot*='hero']") : null;
      var thisDocFile = (doc.location && doc.location.pathname) ? doc.location.pathname.split("/").pop().split("?")[0] : "";
      if (targetImg) {
        e.preventDefault();
        e.stopPropagation();
        acpClickedTargetElement = targetImg;
        var src = (targetImg.getAttribute("src") || "").replace(/['"]/g, "").split("?")[0].trim();
        var slot = targetImg.getAttribute("data-slot") || targetImg.id || (src.split("/").pop() || "image");
        var isHero = (targetImg.classList && targetImg.classList.contains("hero")) || src.indexOf("hero") !== -1;

        // Kontext-Ermittlung zur eindeutigen Isolierung (Name, Alt-Attribut, Slot)
        var card = targetImg.closest ? targetImg.closest(".member-card, .team-card, .team-upload-box, [data-slot], [data-member-id], article, section, div") : null;
        var nameEl = card ? card.querySelector(".member-name, [id*='Name'], [name*='name'], h2, h3, h4, strong") : null;
        var slotContext = targetImg.getAttribute("alt") || (nameEl ? (nameEl.value || nameEl.textContent || "").trim() : "") || targetImg.id || "";

        acpSelectTargetDirect(src, slot, isHero, thisDocFile, slotContext);
      } else if (targetHero) {
        e.preventDefault();
        e.stopPropagation();
        acpClickedTargetElement = targetHero;
        acpSelectTargetDirect("images/hero.jpg", "hero.hintergrund.bild", true, thisDocFile, "hero");
      }
    }, true);

    doc.addEventListener("keydown", function(e) {
      if (e.key === "Escape" && acpSelectedSwapImage) {
        acpCancelSwap();
      }
    }, true);
  }
}

function acpStartSwapMode() {
  if (acpIsLightMode()) return false;
  acpDispatchSwapMode(true);
  return true;
}

function acpDispatchSwapMode(active) {
  if (active && acpIsLightMode()) active = false;
  var frame = document.getElementById("acp-widget-viewport");
  if (frame && frame.contentWindow) {
    frame.contentWindow.postMessage({ type: "acp-toggle-swap-mode", active: !!active }, "*");
    try {
      if (frame.contentDocument && frame.contentDocument.body) {
        frame.contentDocument.body.classList.toggle("acp-swap-mode-active", !!active);
        acpEnsureSpotlightCssInDoc(frame.contentDocument);
      }
    } catch(e) {}
  }
}

function getUsedImagesForCurrentJob() {
  var currentJob = getActiveJob();
  var activeFile = currentJob.datei || 'Hiltbrand_Dachdecker_Pragmatisch.html';
  var list = [];
  var seen = {};
  if (Array.isArray(ACP_BILDER)) {
    for (var i = 0; i < ACP_BILDER.length; i++) {
      var b = ACP_BILDER[i];
      if (b.is_used && Array.isArray(b.used_in)) {
        for (var k = 0; k < b.used_in.length; k++) {
          if (b.used_in[k].datei === activeFile) {
            var key = b.filename;
            if (!seen[key]) {
              seen[key] = true;
              list.push({
                filename: b.filename,
                rel_path: b.rel_path,
                slot: b.used_in[k].slot || (b.used_in[k].is_hero ? 'hero.hintergrund.bild' : b.filename),
                is_hero: !!b.used_in[k].is_hero,
                category: b.category || ''
              });
            }
            break;
          }
        }
      }
    }
  }
  return list;
}

function acpRenderSwapDockTargets() {
  var targetHint = document.getElementById("acp-swap-target-hint");
  if (!targetHint) return;
  var currentJob = getActiveJob();
  var activeFile = (currentJob && currentJob.datei) || "index.html";
  var usedImages = getUsedImagesForCurrentJob();
  if (usedImages.length > 0) {
    var btnsHtml = '<div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">' +
      '<span style="color:#facc15; font-size:12px; font-weight:700;"> Wähle das zu ersetzende Bild:</span>';
    for (var u = 0; u < usedImages.length; u++) {
      var uImg = usedImages[u];
      var label = uImg.is_hero ? ('Hero-Hintergrund (' + uImg.filename + ')') : ('' + uImg.filename);
      btnsHtml += '<button type="button" class="btn-swap-target-choice" onclick="acpSelectTargetDirect(\'' + uImg.rel_path + '\', \'' + uImg.slot + '\', ' + uImg.is_hero + ', \'' + activeFile + '\')">' + label + '</button>';
    }
    btnsHtml += '<span style="color:#94a3b8; font-size:11px;">(oder klicke in der Vorschau darauf)</span></div>';
    targetHint.innerHTML = btnsHtml;
  } else {
    targetHint.innerHTML = '<span style="color:#facc15; font-size:12px; font-weight:700;"> Klicke jetzt in der Vorschau auf das Bild, das du ersetzen möchtest...</span>';
  }
}

function acpSelectSwapImage(relPath, filename) {
  if (acpIsLightMode()) return;
  acpSelectedSwapImage = { rel_path: relPath, filename: filename };
  acpLog("info", "Tausch-Bild ausgewählt: " + filename, "Pfad: " + relPath);
  if (acpImagesModalOpen) {
    acpToggleImagesModal();
  }

  var dock = document.getElementById("acp-swap-dock");
  var thumb = document.getElementById("acp-swap-source-thumb");
  var nameEl = document.getElementById("acp-swap-source-name");
  var targetHint = document.getElementById("acp-swap-target-hint");
  var actionsBox = document.getElementById("acp-swap-actions");

  var effectiveThumb = acpLocalBlobPreviews[relPath] || acpLocalBlobPreviews[filename] || relPath;
  if (thumb) {
    thumb.src = effectiveThumb;
    thumb.onerror = function() {
      acpHandleThumbError(thumb, relPath);
    };
  }
  if (nameEl) nameEl.textContent = filename;

  acpRenderSwapDockTargets();

  if (actionsBox) actionsBox.style.display = "none";
  if (dock) {
    dock.classList.add("is-visible");
    dock.classList.add("is-active");
  }
  acpUpdateBodyModalClass();

  if (!acpInspectorActive) {
    acpToggleInspector();
  }

  acpDispatchSwapMode(true);

  window.scrollTo({ top: 0, behavior: "smooth" });
  acpShowToast('Tausch-Bild gewählt: <strong>' + filename + '</strong><br><small>Wähle nun das Zielbild in der gelben Leiste oben oder klicke in der Vorschau darauf.</small>', 5000);
}

function acpSelectTargetDirect(srcPath, slotName, isHero, docFile, slotContext) {
  acpHandleSlotClick({
    slot: slotName,
    isImg: true,
    isHero: isHero,
    currentSrc: srcPath,
    datei: docFile,
    context: slotContext || ""
  });
}

function acpResetTargetChoice() {
  acpTargetSwapSlot = null;
  var actionsBox = document.getElementById("acp-swap-actions");
  if (actionsBox) actionsBox.style.display = "none";
  if (acpSelectedSwapImage) {
    acpSelectSwapImage(acpSelectedSwapImage.rel_path, acpSelectedSwapImage.filename);
  }
}

function acpCancelSwap(silent) {
  acpSelectedSwapImage = null;
  acpTargetSwapSlot = null;
  acpClickedTargetElement = null;
  var dock = document.getElementById("acp-swap-dock");
  if (dock) {
    dock.classList.remove("is-visible");
    dock.classList.remove("is-active");
  }
  acpUpdateBodyModalClass();
  var targetHint = document.getElementById("acp-swap-target-hint");
  if (targetHint) {
    targetHint.textContent = " Klicke jetzt in der Vorschau auf das zu ersetzende Bild!";
    targetHint.style.color = "#94a3b8";
  }
  var actionsBox = document.getElementById("acp-swap-actions");
  if (actionsBox) actionsBox.style.display = "none";
  acpDispatchSwapMode(false);
  if (!silent) {
    acpShowToast('Tausch-Vorgang beendet.');
  }
}

function acpHandleSlotClick(data) {
  if (typeof acpReviewState !== "undefined" && acpReviewState.active) return;
  if (acpIsLightMode()) return;
  if (!acpSelectedSwapImage) {
    acpShowToast('<strong>Klick-Inspektor:</strong> Öffne zuerst oben <strong>[ Bilder ]</strong> und wähle ein Tausch-Foto aus!', 4000);
    return;
  }

  var currentJob = getActiveJob();
  var currentSrc = (data.currentSrc || data.src || '').replace(/['"]/g, '').split('?')[0].trim();
  if (!currentSrc && data.isHero) {
    currentSrc = 'images/hero.jpg';
  }
  var cleanOld = currentSrc.split('/').pop().split('?')[0].trim();

  // 1. Primär: Explizit übergebene Datei
  var activeFile = data.datei || '';

  // 2. Sekundär: Echte Datei aus dem iFrame-Location auslesen
  if (!activeFile) {
    try {
      var frame = document.getElementById("acp-widget-viewport");
      if (frame && frame.contentDocument && frame.contentDocument.location) {
        var realFile = frame.contentDocument.location.pathname.split('/').pop().split('?')[0];
        if (realFile && realFile.endsWith('.html')) {
          activeFile = realFile;
        }
      }
    } catch(e) {}
  }

  // 3. Tertiär: Smart Resolver aus ACP_BILDER (weiss exakt, wo welches Foto vorkommt!)
  if (Array.isArray(ACP_BILDER) && cleanOld) {
    for (var b = 0; b < ACP_BILDER.length; b++) {
      if (ACP_BILDER[b].filename === cleanOld || ACP_BILDER[b].rel_path === currentSrc) {
        if (Array.isArray(ACP_BILDER[b].used_in) && ACP_BILDER[b].used_in.length > 0) {
          var inActive = ACP_BILDER[b].used_in.some(function(u) { return u.datei === activeFile; });
          if (!inActive) {
            activeFile = ACP_BILDER[b].used_in[0].datei;
          }
        }
        break;
      }
    }
  }

  // 4. Fallback auf aktiven Job
  if (!activeFile) {
    activeFile = (currentJob && currentJob.datei) || 'index.html';
  }

  acpTargetSwapSlot = {
    slot: data.slot || 'hero.hintergrund.bild',
    isImg: data.isImg,
    isHero: data.isHero,
    currentSrc: currentSrc,
    datei: activeFile,
    context: data.context || ''
  };

  // 1. Sofortige visuelle Rückmeldung im iframe (Zero-Latency Feedback!)
  var frame = document.getElementById("acp-widget-viewport");
  if (frame && frame.contentWindow) {
    var effectivePreviewSrc = acpLocalBlobPreviews[acpSelectedSwapImage.rel_path] || acpLocalBlobPreviews[acpSelectedSwapImage.filename] || acpSelectedSwapImage.rel_path;
    frame.contentWindow.postMessage({
      type: "acp-apply-swap-preview",
      slot: acpTargetSwapSlot.slot,
      isHero: acpTargetSwapSlot.isHero,
      newSrc: effectivePreviewSrc,
      oldSrc: acpTargetSwapSlot.currentSrc
    }, "*");

    // Direktes In-Memory DOM-Update im iFrame (wirkt sofort ohne Seiten-Reload!)
    try {
      var idoc = frame.contentDocument || (frame.contentWindow && frame.contentWindow.document);
      if (idoc) {
        if (acpClickedTargetElement) {
          if (acpClickedTargetElement.tagName === "IMG") {
            acpClickedTargetElement.src = effectivePreviewSrc;
          } else {
            acpClickedTargetElement.style.backgroundImage = 'url("' + effectivePreviewSrc + '")';
          }
          acpClickedTargetElement.style.outline = "4px solid #22c55e";
        } else {
          var imgs = idoc.querySelectorAll("img");
          for (var m = 0; m < imgs.length; m++) {
            var isrc = (imgs[m].getAttribute("src") || "").replace(/['"]/g, "").split("?")[0].trim();
            if (isrc === acpTargetSwapSlot.currentSrc || (cleanOld && isrc.indexOf(cleanOld) !== -1)) {
              imgs[m].src = effectivePreviewSrc;
              imgs[m].style.outline = "4px solid #22c55e";
              break;
            }
          }
        }
      }
    } catch(e) {}
  }

  var targetHint = document.getElementById("acp-swap-target-hint");
  var actionsBox = document.getElementById("acp-swap-actions");
  var cleanOld = (acpTargetSwapSlot.currentSrc.split('/').pop() || acpTargetSwapSlot.slot).split('?')[0].trim();
  var cleanNew = (acpSelectedSwapImage.filename || '').split('?')[0].trim();
  if (cleanOld && cleanNew && cleanOld === cleanNew) {
    acpLog("info", "Bild bereits aktiv: " + cleanNew, "Kein erneuter Tausch nötig.");
    acpShowToast('<strong>Dieses Bild ist bereits aktiv.</strong><br><small>Tausch-Modus wurde automatisch beendet.</small>', 4500);
    acpCancelSwap(true);
    return;
  }

  if (targetHint) {
    targetHint.innerHTML = '<span style="color:#22c55e; font-weight:700;">Tausche:</span> ' +
      '<strong style="color:#f87171;">' + cleanOld + '</strong> → <strong style="color:#38bdf8;">' + cleanNew + '</strong> in <code>' + activeFile + '</code>';
  }
  if (actionsBox) {
    actionsBox.style.display = "flex";
  }

  // 2. Automatischer 1-Klick-Tausch sofort ausführen!
  acpExecuteDirectSwap();
}

function acpReportClientEvent(level, message, details) {
  try {
    if (window.location.protocol === "http:" || window.location.protocol === "https:") {
      fetch("/api/publish-career/log-client-event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          level: level || "info",
          message: message || "Browser-Ereignis",
          details: details ? (typeof details === "string" ? details : JSON.stringify(details)) : ""
        }),
        keepalive: true
      }).catch(function() {});
    }
  } catch(e) {}
}

var acpIsSwapping = false;
var acpSyncPollTimer = null;

function acpAutoSyncViewport(targetFile, cleanNewImageName, jobId) {
  if (acpSyncPollTimer) {
    clearTimeout(acpSyncPollTimer);
    acpSyncPollTimer = null;
  }

  var frame = document.getElementById("acp-widget-viewport");
  if (!frame) return;

  var currentSrc = "";
  try {
    if (frame.contentWindow && frame.contentWindow.location && frame.contentWindow.location.href && frame.contentWindow.location.href !== "about:blank") {
      currentSrc = frame.contentWindow.location.href;
    }
  } catch (_) {}
  if (!currentSrc) currentSrc = frame.getAttribute("src") || frame.src || "";
  if (!currentSrc) return;

  // Saubere Basis-URL ohne veraltete Cache-Buster oder Probes
  var cleanBase = currentSrc.split("&t=")[0].split("?t=")[0].split("&_probe=")[0].split("?_probe=")[0];
  var sep = cleanBase.indexOf("?") === -1 ? "?" : "&";

  var pollCount = 0;
  var maxPolls = 14; // Bis zu 14 Versuche * 2000ms = 28 Sekunden
  var pollInterval = 2000;

  acpLog("info", "Starte automatische Edge-CDN-Synchronisation...", "Datei: " + targetFile + " · Neues Foto: " + cleanNewImageName);

  function pollEdge() {
    pollCount++;
    var probeUrl = cleanBase + sep + "_probe=" + Date.now();

    fetch(probeUrl, { cache: "no-store" })
      .then(function(res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.text();
      })
      .then(function(html) {
        var isLive = (cleanNewImageName && html.indexOf(cleanNewImageName) !== -1);
        if (isLive || pollCount >= maxPolls) {
          acpLog("success", "Edge CDN synchronisiert! Lade Viewport automatisch neu...", "Versuch " + pollCount + " · Datei: " + targetFile);
          acpReloadViewportWithTransition(cleanBase);
        } else {
          acpSyncPollTimer = setTimeout(pollEdge, pollInterval);
        }
      })
      .catch(function(err) {
        if (pollCount >= maxPolls) {
          acpLog("warn", "Edge-Probe Timeout erreicht. Führe Fallback-Reload durch.");
          acpReloadViewportWithTransition(cleanBase);
        } else {
          acpSyncPollTimer = setTimeout(pollEdge, pollInterval);
        }
      });
  }

  // Erster CDN-Check nach 2.5 Sekunden
  acpSyncPollTimer = setTimeout(pollEdge, 2500);
}

function acpReloadViewportWithTransition(cleanBaseUrl) {
  var frame = document.getElementById("acp-widget-viewport");
  if (!frame) return;

  frame.style.transition = "opacity 0.25s ease";
  frame.style.opacity = "0.3";

  var sep = cleanBaseUrl.indexOf("?") === -1 ? "?" : "&";
  var reloadSrc = cleanBaseUrl + sep + "t=" + Date.now();

  frame.src = reloadSrc;
  frame.onload = function() {
    frame.style.opacity = "1";
    acpShowToast('<strong>Live-Vorschau aktualisiert!</strong><br><small>Die Seite wurde automatisch mit dem neuen Bild synchronisiert.</small>', 5000);
    acpLog("success", "Vorschau automatisch aktualisiert", reloadSrc);
  };
}

function acpExecuteDirectSwap() {
  if (acpIsLightMode()) return;
  if (!acpSelectedSwapImage || !acpTargetSwapSlot) return;
  if (acpIsSwapping) {
    acpShowToast('<strong>Bildtausch läuft bereits...</strong> Einen kurzen Moment bitte.', 3000);
    return;
  }
  acpIsSwapping = true;

  var btn = document.querySelector(".btn-swap-exec");
  if (btn) {
    btn.disabled = true;
    btn.textContent = "Tausche & Deploye...";
  }

  var currentJob = getActiveJob();
  var activeFile = (acpTargetSwapSlot && acpTargetSwapSlot.datei) || (currentJob ? currentJob.datei : 'index.html');
  var cleanOld = (acpTargetSwapSlot.currentSrc.split('/').pop() || acpTargetSwapSlot.slot).split('?')[0].trim();
  var cleanNew = (acpSelectedSwapImage.filename || '').split('?')[0].trim();
  acpLog("swap", "Tauschziel im Inserat gewählt: " + cleanOld + " → " + cleanNew, "Datei: " + activeFile + " · Slot: " + acpTargetSwapSlot.slot);

  acpShowToast('<strong>Bildtausch gestartet:</strong> Tausche ' + cleanOld + ' → ' + cleanNew + '...<br><small>Website wird aktualisiert...</small>', 8000);

  var swapClientSlug = acpResolveActiveClientSlug();
  if (!swapClientSlug) { acpIsSwapping = false; acpShowToast('Mandanten-Kennung ungültig – Bildtausch blockiert.'); if (btn) { btn.disabled = false; btn.textContent = 'Bild jetzt tauschen'; } return; }
  var payload = {
    client: swapClientSlug,
    file: activeFile,
    old_path: acpTargetSwapSlot.currentSrc.split('?')[0].trim(),
    new_path: acpSelectedSwapImage.rel_path.split('?')[0].trim(),
    is_hero: !!acpTargetSwapSlot.isHero,
    slot: acpTargetSwapSlot.slot || "",
    context: acpTargetSwapSlot.context || ""
  };

  acpLog("info", "Speichere Bildtausch...", "Mandant: " + (payload.client || "") + " · " + cleanOld + " → " + cleanNew);
  fetch("/api/publish-career/swap-image", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  })
  .then(function(res) {
    return res.json().then(function(data) { return { ok: res.ok, data: data }; });
  })
  .then(function(result) {
    acpIsSwapping = false;
    if (result.ok && result.data.ok) {
      // 1. Bild im iFrame-DOM sicher arretieren (Zero-Latency ohne 404-Bruch)
      var safePreviewSrc = (acpLocalBlobPreviews && (acpLocalBlobPreviews[payload.new_path] || acpLocalBlobPreviews[cleanNew])) || "";

      try {
        var f = document.getElementById("acp-widget-viewport");
        var idoc = f ? (f.contentDocument || (f.contentWindow && f.contentWindow.document)) : null;
        if (idoc) {
          var targetEl = acpClickedTargetElement;
          if (!targetEl) {
            var allImgs = idoc.querySelectorAll("img");
            for (var k = 0; k < allImgs.length; k++) {
              var imgS = (allImgs[k].getAttribute("src") || "").replace(/['"]/g, "").split("?")[0].trim();
              if (imgS === payload.old_path || (cleanOld && imgS.indexOf(cleanOld) !== -1)) {
                targetEl = allImgs[k];
                break;
              }
            }
          }
          if (targetEl) {
            targetEl.setAttribute("data-acp-current-src", payload.new_path);
            if (safePreviewSrc && (safePreviewSrc.startsWith("blob:") || safePreviewSrc.startsWith("data:"))) {
              if (targetEl.tagName === "IMG") {
                targetEl.src = safePreviewSrc;
              } else {
                targetEl.style.backgroundImage = 'url("' + safePreviewSrc + '")';
              }
            } else {
              var probe = new Image();
              probe.onload = function() {
                if (targetEl.tagName === "IMG") {
                  targetEl.src = probe.src;
                } else {
                  targetEl.style.backgroundImage = 'url("' + probe.src + '")';
                }
              };
              probe.src = payload.new_path + "?t=" + Date.now();
            }
            targetEl.style.outline = "4px solid #22c55e";
            setTimeout((function(el) { return function() { if (el) el.style.outline = ""; }; })(targetEl), 4000);
          }
        }
      } catch(e) {}

      // 2. Swap-Dock & Spotlight lautlos schliessen
      acpCancelSwap(true);

      // 3. Bilder-Pool aktualisieren (zeigt nun an, wo das Bild neu im Einsatz ist)
      acpRefreshImages();

      // 4. Erfolgs-Meldung & Status
      acpLog("success", "Bildtausch auf dem Server verarbeitet!", "Edge CDN synchronisiert · Datei: " + payload.file);
      acpShowToast('<strong>Bild im HTML verankert!</strong><br><small>Edge CDN synchronisiert... Die Vorschau aktualisiert sich gleich automatisch.</small>', 15000);

      // 5. Automatischer Viewport Edge-CDN AutoSync & Seamless Reload!
      acpAutoSyncViewport(activeFile, cleanNew, (currentJob ? currentJob.id : null));
    } else {
      var err = (result.data && result.data.error) || 'Fehler beim Bildtausch';
      acpLog("error", " Tausch vom Server abgewiesen: " + err, JSON.stringify(result.data));
      acpShowToast(' <strong>Fehler:</strong> ' + err, 7000);
      acpReportClientEvent('error', 'Bildtausch abgelehnt: ' + err, payload);
      if (btn) {
        btn.disabled = false;
        btn.textContent = "Direkt im HTML tauschen";
      }
    }
  })
  .catch(function(err) {
    acpIsSwapping = false;
    acpShowToast(' <strong>Netzwerkfehler:</strong> ' + err.message, 6000);
    acpReportClientEvent('error', 'Netzwerkfehler bei Bildtausch: ' + err.message, payload);
    if (btn) {
      btn.disabled = false;
      btn.textContent = "Direkt im HTML tauschen";
    }
  });
}

function acpCopyCombinedPrompt() {
  if (!acpSelectedSwapImage || !acpTargetSwapSlot) return;

  var promptText = 'Ersetze in der Datei "' + acpTargetSwapSlot.datei + '" im Slot "' + acpTargetSwapSlot.slot + '" das Bild (' + acpTargetSwapSlot.currentSrc + ') durch das neue Bild "' + acpSelectedSwapImage.rel_path + '".\n\n' +
    'REGELN:\n' +
    '1. Gib ausnahmslos den VOLLSTÄNDIGEN Quellcode von <!DOCTYPE html> bis </html> aus.\n' +
    '2. Keine Kürzungen, keine Auslassungen, keine Platzhalter.\n' +
    '3. Belasse alle Design-Systeme, WhatsApp-Buttons und CSS-Regeln unverändert.';

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(promptText);
  }
  acpShowToast('<strong>ChatGPT-Kombi-Prompt kopiert!</strong><br><small>Füge den Befehl in ChatGPT oder Gemini ein.</small>', 5000);
  acpCancelSwap();
}

// -------------------------------------------------------
// [3] STELLEN-ZENTRALE & INSERATE-MANAGER
// -------------------------------------------------------
function acpToggleDirectoryModal() {
  if (acpIsLightMode()) return;
  var npBtn = document.getElementById("acp-btn-open-new-page");
  if (npBtn) npBtn.style.display = acpIsLightMode() ? "none" : "";
  var modal = document.getElementById("acp-directory-modal");
  if (!modal) return;
  var isOpen = modal.classList.contains("is-open");
  if (!isOpen) {
    renderDirectoryTable();
    updateSnippetBox();
    modal.classList.add("is-open");
  } else {
    modal.classList.remove("is-open");
  }
  acpUpdateBodyModalClass();
}

function acpSetJobFilter(filter) {
  acpCurrentJobFilter = filter;
  renderDirectoryTable();
}

function acpFilterJobs() {
  renderDirectoryTable();
}


function acpFindJobByFile(file) {
  var fl = String(file || "").toLowerCase();
  for (var i = 0; i < ACP_STELLEN.length; i++) {
    if (ACP_STELLEN[i] && String(ACP_STELLEN[i].datei || "").toLowerCase() === fl) {
      return ACP_STELLEN[i];
    }
  }
  return null;
}

function acpUpdateHiddenPageBanner(jobObj) {
  var banner = document.getElementById("acp-hidden-page-banner");
  var txt = document.getElementById("acp-hidden-page-banner-text");
  if (!banner) return;
  var j = jobObj || getActiveJob();
  if (j && j.is_hidden) {
    banner.hidden = false;
    if (txt) {
      var extra = j.redirect_target ? (" Inhalts-Links zeigen aktuell auf " + j.redirect_target + ".") : "";
      txt.textContent = "Diese Seite (" + j.datei + ") ist für Besucher ausgeblendet (im Cockpit weiter bearbeitbar)." + extra;
    }
  } else {
    banner.hidden = true;
  }
}

function acpUnhideCurrentPage() {
  var j = getActiveJob();
  if (!j || !j.datei) return;
  acpRequestTogglePageVisibility(j.datei, false);
}

function acpCloseHidePageModal() {
  var modal = document.getElementById("acp-hide-page-modal");
  if (modal) modal.classList.remove("is-open");
  acpHideModalTargetFile = "";
}

function acpConfirmHidePageModal() {
  var file = acpHideModalTargetFile;
  var sel = document.getElementById("acp-hide-page-redirect-select");
  var redir = sel ? String(sel.value || "").trim() : "";
  acpCloseHidePageModal();
  if (file) acpExecuteTogglePageVisibility(file, true, redir);
}

function acpRequestTogglePageVisibility(file, nextHidden) {
  var j = acpFindJobByFile(file);
  if (!j || acpPageVisPending[file]) return;
  if (nextHidden && j.inbound_body_links && j.inbound_body_links.count > 0) {
    acpHideModalTargetFile = j.datei;
    var modal = document.getElementById("acp-hide-page-modal");
    var titleEl = document.getElementById("acp-hide-page-modal-title");
    var descEl = document.getElementById("acp-hide-page-modal-desc");
    var sel = document.getElementById("acp-hide-page-redirect-select");
    if (titleEl) titleEl.textContent = "«" + (j.titel || j.datei) + "» ausblenden";
    var fileSummary = (j.inbound_body_links.files || []).map(function(f) {
      return f.file + " (" + f.count + "×)";
    }).join(", ");
    if (descEl) {
      descEl.textContent = "Auf deiner Website zeigen noch " + j.inbound_body_links.count + " Buttons/Links im Seiteninhalt auf diese Seite" + (fileSummary ? (" [" + fileSummary + "]") : "") + ". Damit niemand auf eine Fehlerseite klickt, kannst du sie direkt umleiten.";
    }
    if (sel) {
      sel.innerHTML = "";
      var hasKontakt = false;
      var hasIndex = false;
      var opts = [];
      for (var i = 0; i < ACP_STELLEN.length; i++) {
        var cand = ACP_STELLEN[i];
        if (!cand || cand.is_hidden) continue;
        var cf = String(cand.datei || "").toLowerCase();
        if (cf === String(j.datei || "").toLowerCase()) continue;
        if (cf === "kontakt.html") hasKontakt = true;
        if (cf === "index.html") hasIndex = true;
        opts.push({ value: cand.datei, label: (cand.titel || cand.datei) + " (" + cand.datei + ")" });
      }
      var defaultVal = hasKontakt ? "kontakt.html" : (hasIndex ? "index.html" : "");
      for (var k = 0; k < opts.length; k++) {
        var opt = document.createElement("option");
        opt.value = opts[k].value;
        opt.textContent = opts[k].label;
        if (opts[k].value.toLowerCase() === defaultVal) opt.selected = true;
        sel.appendChild(opt);
      }
      var noneOpt = document.createElement("option");
      noneOpt.value = "";
      noneOpt.textContent = "Nicht umleiten (Links manuell anpassen)";
      if (!defaultVal) noneOpt.selected = true;
      sel.appendChild(noneOpt);
    }
    if (modal) modal.classList.add("is-open");
    return;
  }
  acpExecuteTogglePageVisibility(j.datei, nextHidden, "");
}

function acpExecuteTogglePageVisibility(file, nextHidden, redirectTarget) {
  var slug = (typeof ACP_CLIENT_PROFILE !== "undefined" && ACP_CLIENT_PROFILE.slug) ? ACP_CLIENT_PROFILE.slug : "";
  if (!slug || acpPageVisPending[file]) return;
  acpPageVisPending[file] = true;
  var seq = (acpPageVisSeq[file] = (acpPageVisSeq[file] || 0) + 1);
  renderDirectoryTable();

  fetch("/api/publish-career/toggle-page-visibility", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client: slug,
      file: file,
      hidden: Boolean(nextHidden),
      redirect_target: redirectTarget || ""
    })
  })
    .then(function(res) {
      return res.json().catch(function() { return {}; }).then(function(body) {
        return { status: res.status, body: body };
      });
    })
    .then(function(out) {
      if (seq !== acpPageVisSeq[file]) return;
      if (out.status < 200 || out.status >= 300 || !out.body || !out.body.ok) {
        acpShowToast((out.body && out.body.error) || "Sichtbarkeit konnte nicht geändert werden.", 5000);
        return;
      }
      var j = acpFindJobByFile(file);
      if (j) {
        j.is_hidden = Boolean(out.body.is_hidden);
        j.redirect_target = out.body.redirect_target || "";
      }
      renderJobPicker();
      acpUpdateHiddenPageBanner();
      var frame = document.getElementById("acp-widget-viewport");
      if (frame) {
        var curSrc = (frame.getAttribute("src") || frame.src || "").split(/[?&]t=/)[0];
        if (curSrc) frame.src = curSrc + (curSrc.indexOf("?") === -1 ? "?" : "&") + "t=" + Date.now();
      }
      if (nextHidden) {
        var redirCnt = out.body.body_links_redirected || 0;
        var warnCnt = (out.body.body_links_warning || []).length;
        var msg = "<strong>Seite ausgeblendet:</strong> " + acpEscapeHtml(file);
        if (redirCnt > 0 && out.body.redirect_target) {
          msg += "<br><small>" + redirCnt + " Inhalts-Button(s) vorübergehend auf " + acpEscapeHtml(out.body.redirect_target) + " umgeleitet.</small>";
        } else if (warnCnt > 0) {
          msg += "<br><small>Hinweis: " + warnCnt + " Inhalts-Button(s) zeigen noch auf diese Seite.</small>";
        }
        acpShowToast(msg, 5500);
      } else {
        acpShowToast("<strong>Seite wieder eingeblendet:</strong> " + acpEscapeHtml(file) + "<br><small>Navigation & Links wurden wiederhergestellt.</small>", 4500);
      }
    })
    .catch(function() {
      if (seq === acpPageVisSeq[file]) {
        acpShowToast("Netzwerkfehler beim Ändern der Seiten-Sichtbarkeit.", 5000);
      }
    })
    .finally(function() {
      delete acpPageVisPending[file];
      renderDirectoryTable();
    });
}

function renderDirectoryTable() {
  var tbody = document.getElementById("acp-directory-tbody");
  if (!tbody) return;

  var searchInput = document.getElementById("acp-jobs-search");
  var query = (searchInput ? searchInput.value : "").toLowerCase().trim();

  var countAll = ACP_STELLEN.length;
  var countLive = ACP_STELLEN.filter(function(j) { return !!j.is_live && !j.is_hidden; }).length;
  var countHidden = ACP_STELLEN.filter(function(j) { return !!j.is_hidden; }).length;
  var countDraft = ACP_STELLEN.filter(function(j) { return !j.is_live && !j.is_hidden; }).length;

  // Firmen-Zählung dynamisch ermitteln
  var companyCounts = {};
  ACP_STELLEN.forEach(function(j) {
    var fn = (j.firma || "").trim();
    if (fn) {
      companyCounts[fn] = (companyCounts[fn] || 0) + 1;
    }
  });
  var companyNames = Object.keys(companyCounts);

  // Filter-Pills dynamisch rendern falls Pills-Container vorhanden
  var pillsContainer = document.getElementById("acp-jobs-filter-pills");
  if (pillsContainer) {
    var isWebsite = (typeof ACP_CLIENT_PROFILE !== "undefined" && (ACP_CLIENT_PROFILE.is_website_studio || (ACP_CLIENT_PROFILE.studio_title && (ACP_CLIENT_PROFILE.studio_title.indexOf("FASTSITE") !== -1 || ACP_CLIENT_PROFILE.studio_title.indexOf("WEBPILOT") !== -1))));
    var allLabel = isWebsite ? "Alle Seiten" : " Alle Inserate";
    var liveLabel = isWebsite ? "Live publiziert" : "Live eingebettet";
    var pillsHtml = '<button type="button" class="acp-job-filter-pill' + (acpCurrentJobFilter === 'alle' ? ' active' : '') + '" data-filter="alle" onclick="acpSetJobFilter(\'alle\')">' + allLabel + ' (<span id="count-jobs-all">' + countAll + '</span>)</button>';
    
    pillsHtml += ' <button type="button" class="acp-job-filter-pill' + (acpCurrentJobFilter === 'live' ? ' active' : '') + '" data-filter="live" onclick="acpSetJobFilter(\'live\')">' + liveLabel + ' (<span id="count-jobs-live">' + countLive + '</span>)</button>';
    
    pillsHtml += ' <button type="button" class="acp-job-filter-pill' + (acpCurrentJobFilter === 'draft' ? ' active' : '') + '" data-filter="draft" onclick="acpSetJobFilter(\'draft\')"> Entwürfe (<span id="count-jobs-draft">' + countDraft + '</span>)</button>';
    if (isWebsite && countHidden > 0) {
      pillsHtml += ' <button type="button" class="acp-job-filter-pill' + (acpCurrentJobFilter === 'hidden' ? ' active' : '') + '" data-filter="hidden" onclick="acpSetJobFilter(\'hidden\')">Ausgeblendet (<span id="count-jobs-hidden">' + countHidden + '</span>)</button>';
    }

    if (companyNames.length > 1) {
      companyNames.forEach(function(cName) {
        var isAct = (acpCurrentJobFilter === cName || acpCurrentJobFilter === ('firma:' + cName) || (cName.indexOf('Hiltbrand') !== -1 && acpCurrentJobFilter === 'hiltbrand') || (cName.indexOf('Zurbuchen') !== -1 && acpCurrentJobFilter === 'zurbuchen'));
        var icon = '';
        var cLower = cName.toLowerCase();
        if (cLower.indexOf('holz') !== -1 || cLower.indexOf('zurbuchen') !== -1) icon = '';
        else if (cLower.indexOf('dach') !== -1 || cLower.indexOf('hiltbrand') !== -1 || cLower.indexOf('gebäude') !== -1) icon = '';
        
        pillsHtml += ' <button type="button" class="acp-job-filter-pill' + (isAct ? ' active' : '') + '" data-filter="firma:' + cName + '" onclick="acpSetJobFilter(\'firma:' + cName.replace(/'/g, "\\'") + '\')">' + icon + ' ' + cName + ' (<span>' + companyCounts[cName] + '</span>)</button>';
      });
    }
    
    pillsContainer.innerHTML = pillsHtml;
  }

  var filtered = ACP_STELLEN.filter(function(j) {
    if (acpCurrentJobFilter === 'live' && (!j.is_live || j.is_hidden)) return false;
    if (acpCurrentJobFilter === 'draft' && (j.is_live || j.is_hidden)) return false;
    if (acpCurrentJobFilter === 'hidden' && !j.is_hidden) return false;
    if (acpCurrentJobFilter.indexOf('firma:') === 0) {
      var targetFirma = acpCurrentJobFilter.substring(6);
      if ((j.firma || '').indexOf(targetFirma) === -1) return false;
    }
    if (acpCurrentJobFilter === 'hiltbrand' && (j.firma || '').indexOf('Hiltbrand') === -1) return false;
    if (acpCurrentJobFilter === 'zurbuchen' && (j.firma || '').indexOf('Zurbuchen') === -1) return false;

    if (query) {
      var mFile = (j.datei || '').toLowerCase().indexOf(query) !== -1;
      var mTitle = (j.titel || '').toLowerCase().indexOf(query) !== -1;
      var mFirma = (j.firma || '').toLowerCase().indexOf(query) !== -1;
      return mFile || mTitle || mFirma;
    }
    return true;
  });

  if (filtered.length === 0) {
    var emptyMsg = "Keine passenden Stellen gefunden.";
    if (acpCurrentJobFilter === "live") {
      emptyMsg = "Noch keine Stellen als Live-Widget eingebaut. Kopiere den Widget-Code eines Entwurfs, um ihn in deine Website einzubinden.";
    } else if (acpCurrentJobFilter === "draft") {
      emptyMsg = "Keine un-eingebetteten Entwürfe vorhanden. Alle Stellen sind aktuell live eingebunden.";
    }
    tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:48px 20px; color:#64748b; font-family:\'JetBrains Mono\',monospace; font-size:13px;">' + emptyMsg + '</td></tr>';
    return;
  }

  var html = "";
  for (var i = 0; i < filtered.length; i++) {
    var j = filtered[i];
    var subfolder = j.folder || (window.ACP_CLIENT_PROFILE && window.ACP_CLIENT_PROFILE.slug) || ((j.firma && j.firma.indexOf('Zurbuchen') !== -1) ? 'zurbuchen' : 'hiltbrand');
    var edgePreviewUrl = j.edge_url || ('https://embed.magnet-xs.ch/' + subfolder + '/' + j.datei);
    var cleanEdgeDomain = 'embed.magnet-xs.ch/' + subfolder + '/' + j.datei;

    var isCurrent = (j.id === activeJobId);
    var rowClass = (isCurrent ? "is-active-job" : "") + (j.is_hidden ? " is-hidden-page" : "");
    
    var statusBadge = "";
    if (j.is_hidden) {
      var redirSub = j.redirect_target ? ('Links → ' + acpEscapeHtml(j.redirect_target)) : 'Für Besucher ausgeblendet';
      statusBadge = '<div class="job-status-cell">' +
        '<span class="acp-table-badge badge-hidden">' +
          '<span class="badge-dot-hidden">●</span> AUSGEBLENDET' +
        '</span>' +
        '<div class="job-embedded-subline text-muted">' + redirSub + '</div>' +
      '</div>';
    } else if (j.is_live) {
      var liveTgtUrl = j.embedded_page_url || j.live_url;
      var liveTgtLbl = j.embedded_page_label || (liveTgtUrl ? acpCleanUrlLabel(liveTgtUrl) : 'Live');
      statusBadge = '<div class="job-status-cell">' +
        '<a href="' + liveTgtUrl + '" target="_blank" rel="noopener noreferrer" class="acp-table-badge badge-live" title="Öffentlich eingebaut auf ' + liveTgtUrl + ' (Klicken, um die Live-Seite im neuen Tab zu öffnen)">' +
          '<span class="badge-dot-live">●</span> LIVE WIDGET ↗' +
        '</a>' +
        '<div class="job-embedded-subline" title="' + liveTgtUrl + '">Eingebaut: <strong>' + liveTgtLbl + '</strong></div>' +
      '</div>';
    } else if (j.id && j.id.indexOf("zurbuchen") !== -1) {
      statusBadge = '<div class="job-status-cell">' +
        '<span class="acp-table-badge badge-ready">' +
          '<span class="badge-dot-ready">●</span> BEREIT' +
        '</span>' +
        '<div class="job-embedded-subline text-muted">Bereit zur Einbettung</div>' +
      '</div>';
    } else {
      statusBadge = '<div class="job-status-cell">' +
        '<span class="acp-table-badge badge-draft">' +
          '<span class="badge-dot-draft">●</span> ENTWURF' +
        '</span>' +
        '<div class="job-embedded-subline text-muted">Nicht eingebaut</div>' +
      '</div>';
    }

    var svgCheck = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
    var svgArrow = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>';
    var svgFile = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>';
    var svgCopy = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
    var svgLink = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
    var svgCode = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>';
    var svgEye = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
    var svgEyeOff = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
    var isWebsiteRow = (typeof ACP_CLIENT_PROFILE !== "undefined" && (ACP_CLIENT_PROFILE.is_website_studio || (ACP_CLIENT_PROFILE.studio_title && (ACP_CLIENT_PROFILE.studio_title.indexOf("FASTSITE") !== -1 || ACP_CLIENT_PROFILE.studio_title.indexOf("WEBPILOT") !== -1))));

    var actionBtn = isCurrent ?
      '<button type="button" class="btn-job-action btn-job-selected" disabled><span class="action-icon" style="display:inline-flex;align-items:center;">' + svgCheck + '</span><span>Aktiv</span></button>' :
      '<button type="button" class="btn-job-action btn-job-switch" onclick="acpSwitchJob(\'' + j.id + '\'); acpToggleDirectoryModal();"><span class="action-icon" style="display:inline-flex;align-items:center;">' + svgArrow + '</span><span>Auswählen</span></button>';

    html += '<tr class="' + rowClass + '">' +
      '<td>' +
        '<div class="job-meta-cell">' +
          '<div class="job-title-row">' +
            '<span class="job-icon-glyph" style="display:inline-flex;align-items:center;color:#ffa858;">' + svgFile + '</span>' +
            '<strong class="job-title-text">' + j.titel + '</strong>' +
            (isCurrent ? '<span class="job-current-pill">Aktiv</span>' : '') +
          '</div>' +
          '<div class="job-subline-row">' +
            '<span class="job-company-label">' + j.firma + '</span>' +
            '<span class="job-dot-sep">·</span>' +
            '<a href="' + edgePreviewUrl + '" target="_blank" class="job-preview-link" title="Öffentliche Edge-Vorschau im Browser-Tab öffnen">' +
              '<span>' + cleanEdgeDomain + '</span>' +
              '<span class="link-arrow">↗</span>' +
            '</a>' +
          '</div>' +
        '</div>' +
      '</td>' +
      '<td>' +
        statusBadge +
      '</td>' +
      '<td>' +
        '<button type="button" class="job-file-chip" onclick="acpCopyJobFilename(\'' + j.datei + '\')" title="Klicken, um Dateinamen zu kopieren">' +
          '<span class="file-icon" style="display:inline-flex;align-items:center;">' + svgFile + '</span>' +
          '<span class="file-name">' + j.datei + '</span>' +
          '<span class="file-copy-icon" style="display:inline-flex;align-items:center;opacity:0.7;">' + svgCopy + '</span>' +
        '</button>' +
      '</td>' +
      '<td style="text-align:right; white-space:nowrap;">' +
        '<div class="job-actions-cluster">' +
          actionBtn +
          (isWebsiteRow && String(j.datei || '').toLowerCase() !== 'index.html' ? ('<button type="button" class="btn-job-tool btn-job-visibility' + (j.is_hidden ? ' is-hidden' : '') + '" data-page-vis-file="' + acpEscapeHtml(j.datei) + '"' + (acpPageVisPending[j.datei] ? ' disabled' : '') + ' onclick="acpRequestTogglePageVisibility(\'' + acpEscapeHtml(j.datei) + '\', ' + (j.is_hidden ? 'false' : 'true') + ')" title="' + (j.is_hidden ? 'Seite wieder einblenden' : 'Seite vorübergehend ausblenden') + '" aria-label="' + (j.is_hidden ? 'Seite wieder einblenden' : 'Seite ausblenden') + '">' + (j.is_hidden ? svgEyeOff : svgEye) + '</button>') : '') +
          '<button type="button" class="btn-job-tool" onclick="acpCopyPreviewUrl(\'' + edgePreviewUrl + '\', \'' + j.titel + '\')" title="Vorschau-Link teilen (WhatsApp / Mail)" aria-label="Vorschau-Link kopieren">' + svgLink + '</button>' +
          '<button type="button" class="btn-job-tool" onclick="acpCopyJobCode(\'' + j.id + '\')" title="Einbettungs-Code für Webmaster kopieren" aria-label="Einbettungs-Code kopieren">' + svgCode + '</button>' +
        '</div>' +
      '</td>' +
    '</tr>';
  }
  tbody.innerHTML = html;
}

function acpCopyPreviewUrl(url, title) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url);
    acpShowToast(' <strong>Vorschau-Link kopiert!</strong><br><small>' + url + '<br> Ideal zum Teilen per WhatsApp oder E-Mail.</small>', 5000);
  } else {
    window.prompt("Kopiere diesen Vorschau-Link:", url);
  }
}

function acpCopyJobFilename(filename) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(filename);
    acpShowToast('Dateiname <code>' + filename + '</code> kopiert!');
  }
}

// -------------------------------------------------------
// [4] EVENT LISTENER & INSPEKTOR
// -------------------------------------------------------
window.addEventListener("message", function(e) {
  if (e.data && e.data.type === "acp-embed-resize") {
    var frame = document.getElementById("acp-widget-viewport");
    if (frame && e.data.height > 300) {
      frame.style.height = (e.data.height + 10) + "px";
      if (typeof acpSyncReviewOverlaySizeAndPins === "function") {
        setTimeout(acpSyncReviewOverlaySizeAndPins, 40);
      }
    }
  }
  if (e.data && (e.data.type === "acp-slot-click" || e.data.type === "acp-client-slot-click")) {
    acpHandleSlotClick(e.data);
  }
  if (e.data && e.data.type === "acp-toast") {
    acpShowToast(e.data.text);
  }
  if (e.data && e.data.type === "acp-cancel-swap") {
    acpCancelSwap();
  }
});

function acpToggleMenu() {
  if ((document.documentElement && document.documentElement.classList.contains("acp-website-studio")) ||
      (document.body && document.body.classList.contains("acp-website-studio"))) {
    return;
  }
  acpMenuOpen = !acpMenuOpen;
  var panel = document.getElementById("acp-draft-panel");
  if (panel) panel.classList.toggle("is-open", acpMenuOpen);
}

function acpToggleInspector() {
  acpInspectorActive = !acpInspectorActive;
  var btn = document.getElementById("acp-btn-inspector");
  if (btn) {
    if (acpInspectorActive) {
      btn.textContent = "AN";
      btn.classList.add("active");
      acpShowToast("<strong>Klick-Inspektor AN:</strong> Klicke auf ein Bild oder einen Text im Inserat.", 4000);
    } else {
      btn.textContent = "AUS";
      btn.classList.remove("active");
      acpShowToast("Klick-Inspektor AUS");
    }
  }
  var frame = document.getElementById("acp-widget-viewport");
  if (frame && frame.contentWindow) {
    frame.contentWindow.postMessage({ type: "acp-toggle-inspector", active: acpInspectorActive }, "*");
  }
}

var acpToastHideTimer = null;
function acpShowToast(text, duration) {
  var toast = document.getElementById("acp-toast");
  if (!toast) return;
  toast.innerHTML = text;
  toast.classList.add("is-visible");
  toast.classList.add("show");
  if (acpToastHideTimer) clearTimeout(acpToastHideTimer);
  acpToastHideTimer = setTimeout(function() {
    toast.classList.remove("is-visible");
    toast.classList.remove("show");
  }, duration || 3500);
}

// -------------------------------------------------------
// [5] SCHARFSTELLEN / PUBLISH
// -------------------------------------------------------
function acpPublishLive() {
  var btn = document.getElementById("acp-btn-publish");
  if (!btn || btn.disabled) return;

  btn.disabled = true;
  btn.innerHTML = '<span>Airbag prüft...</span>';
  btn.style.background = "#d97706";
  btn.style.color = "#ffffff";

  fetch("/api/publish-career", {
    method: "POST",
    headers: { "Content-Type": "application/json" }
  })
  .then(function(res) {
    return res.json().then(function(data) { return { ok: res.ok, data: data }; });
  })
  .then(function(result) {
    if (result.ok && result.data.ok) {
      btn.innerHTML = '<span>Live geschaltet!</span>';
      btn.style.background = "#10b981";
      btn.style.color = "#ffffff";
      var msg = result.data.message || 'In ca. 15 Sekunden live auf WordPress!';
      acpShowToast('<strong>Erfolgreich scharfgestellt!</strong><br><small>' + msg + '</small>', 6000);
      setTimeout(function() {
        btn.disabled = false;
        btn.innerHTML = '<span>Jetzt scharfstellen</span>';
        btn.style.background = "";
        btn.style.color = "";
      }, 5000);
    } else {
      var err = (result.data && (result.data.error || result.data.details)) || 'Unbekannter Fehler';
      btn.innerHTML = '<span>Fehler beim Deploy</span>';
      btn.style.background = "#ef4444";
      btn.style.color = "#ffffff";
      acpShowToast('<strong>Live-Schaltung abgelehnt:</strong><br><small>' + err + '</small>', 8000);
      acpReportClientEvent('error', 'Live-Schaltung abgelehnt: ' + err);
      setTimeout(function() {
        btn.disabled = false;
        btn.innerHTML = '<span>Jetzt scharfstellen</span>';
        btn.style.background = "";
        btn.style.color = "";
      }, 6000);
    }
  })
  .catch(function(err) {
    btn.innerHTML = '<span> Verbindungsfehler</span>';
    btn.style.background = "#ef4444";
    btn.style.color = "#ffffff";
    acpShowToast(' <strong>Netzwerkfehler:</strong> Konnte den Server nicht erreichen.<br><small>' + err.message + '</small>', 6000);
    acpReportClientEvent('error', 'Verbindungsfehler bei Live-Schaltung: ' + err.message);
    setTimeout(function() {
      btn.disabled = false;
      btn.innerHTML = '<span>Jetzt scharfstellen</span>';
      btn.style.background = "";
      btn.style.color = "";
    }, 5000);
  });
}

// -------------------------------------------------------
// [6] INITIALISIERUNG
// -------------------------------------------------------
function checkEnvironmentAndRender() {
  var isOnline = (window.location.protocol === "http:" || window.location.protocol === "https:");
  var badgeLabel = document.getElementById("acp-brand-label");
  var brandBadge = document.getElementById("acp-brand-badge");
  var onlineBtn = document.getElementById("acp-online-btn");
  var studioTitle = (typeof ACP_CLIENT_PROFILE !== "undefined" && ACP_CLIENT_PROFILE.studio_title) ? ACP_CLIENT_PROFILE.studio_title : "FASTSITE STUDIO";
  var isWebsiteStudio = (studioTitle.indexOf("FASTSITE") !== -1 || studioTitle.indexOf("WEBPILOT") !== -1 || (typeof ACP_CLIENT_PROFILE !== "undefined" && ACP_CLIENT_PROFILE.is_website_studio));
  var pillText = isWebsiteStudio ? "Studio" : "Karriere-Studio";

  if (badgeLabel) badgeLabel.textContent = pillText;
  if (brandBadge) brandBadge.title = "FastSite " + pillText + (isOnline ? " (Online)" : " (Lokal)");
  if (acpIsLightMode()) {
    document.documentElement.classList.add("acp-cockpit-light-mode");
    if (document.body) document.body.classList.add("acp-cockpit-light-mode");
    if (badgeLabel) badgeLabel.textContent = "Kunden-Studio";
    if (brandBadge) brandBadge.title = "FastSite Kunden-Studio";
    var previewTabLbl = document.querySelector("#acp-btn-open-preview-tab .nav-label");
    if (previewTabLbl) previewTabLbl.textContent = "Live-Seite öffnen";
  }

  if (isWebsiteStudio) {
    document.documentElement.classList.add("acp-website-studio");
    if (document.body) document.body.classList.add("acp-website-studio");
    var draftWidget = document.getElementById("acp-draft-widget");
    if (draftWidget) draftWidget.style.display = "none";
    var pickerHeader = document.querySelector(".acp-dropdown-header span:first-child");
    if (pickerHeader) pickerHeader.innerHTML = 'Seite auswählen (<span id="dropdown-count">' + ACP_STELLEN.length + '</span>)';
    var navDir = document.querySelector(".acp-nav-btn-directory .nav-label");
    if (navDir) navDir.textContent = "Seiten";
    var navDirBtn = document.querySelector(".acp-nav-btn-directory");
    if (navDirBtn) navDirBtn.title = "Seiten-Zentrale: Navigation & Entwürfe";
  }

  if (isOnline) {
    if (onlineBtn) {
      onlineBtn.innerHTML = '<span class="nav-icon"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg></span><span class="nav-label">Link</span>';
      onlineBtn.title = "Link zu diesem Online-Cockpit in die Zwischenablage kopieren";
      onlineBtn.onclick = function(e) {
        e.preventDefault();
        acpCopyOnlineUrl(onlineBtn);
      };
    }
  } else {
    if (onlineBtn) {
      var fallbackUrl = (typeof ACP_CLIENT_PROFILE !== "undefined" && ACP_CLIENT_PROFILE.host_url) ? ACP_CLIENT_PROFILE.host_url : window.location.href;
      onlineBtn.href = fallbackUrl;
      onlineBtn.target = "_blank";
      onlineBtn.innerHTML = '<span class="nav-icon"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/></svg></span><span class="nav-label">Online</span>';
      onlineBtn.title = "Online-Cockpit auf embed.magnet-xs.ch öffnen";
    }
  }
  if (typeof acpRenderModulesModal === "function") acpRenderModulesModal();
}

function setupActiveJobAndRender() {
  var params = new URLSearchParams(window.location.search);
  var jobParam = params.get("stelle") || params.get("job");
  if (jobParam) {
    for (var i = 0; i < ACP_STELLEN.length; i++) {
      if (ACP_STELLEN[i].id === jobParam || ACP_STELLEN[i].datei.toLowerCase().indexOf(jobParam.toLowerCase()) !== -1) {
        activeJobId = ACP_STELLEN[i].id;
        break;
      }
    }
  }
  if (!activeJobId && ACP_STELLEN.length > 0) {
    for (var k = 0; k < ACP_STELLEN.length; k++) {
      if (ACP_STELLEN[k].is_live) {
        activeJobId = ACP_STELLEN[k].id;
        break;
      }
    }
    if (!activeJobId) {
      activeJobId = ACP_STELLEN[0].id;
    }
  }
  checkEnvironmentAndRender();
  acpInitVersionModeSwitch();
  renderJobPicker();
  renderDirectoryTable();
  if (activeJobId) {
    acpSwitchJob(activeJobId);
  }
  if (acpIsLightMode()) {
    acpToggleInlineEdit(true);
    acpUpdateInlineEditStatus();
    setTimeout(function() {
      if (acpIsLightMode() && !acpLightEditUserToggled) {
        acpToggleInlineEdit(true);
        acpUpdateInlineEditStatus();
      }
    }, 450);
  }
}

function acpInit() {
  console.log("Magnet-XS Karriere-Cockpit " + ACP_COCKPIT_VERSION + " [Build " + ACP_COCKPIT_BUILD + "] geladen.");
  acpInitUploadDropzone();
  var statusBox = document.getElementById("acp-upload-status");
  if (statusBox) statusBox.classList.remove("is-active");
  if (window.location.protocol === "http:" || window.location.protocol === "https:") {
    acpRefreshImages();
    fetch("stellen.json?t=" + Date.now())
      .then(function(res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function(data) {
        if (Array.isArray(data) && data.length > 0) {
          ACP_STELLEN = sanitizeStellen(data);
        }
        setupActiveJobAndRender();
      })
      .catch(function(err) {
        console.warn("Nutze statische Fallback-Stellen:", err.message);
        setupActiveJobAndRender();
      });
  } else {
    setupActiveJobAndRender();
  }
}

window.addEventListener("DOMContentLoaded", acpInit);


// =======================================================
// [SEKTIONEN & KI-ASSISTENT] v4.0 ZEN OBSIDIAN ENGINE
// =======================================================
var ACP_ICONS = {
  sparkles: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/></svg>',
  edit: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>',
  eye: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
  image: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>',
  grid: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>',
  fileText: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
  compass: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
  shield: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
  award: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>',
  users: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  briefcase: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>',
  send: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>',
  check: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
  x: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
  arrowUp: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>',
  arrowDown: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></svg>',
  grip: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="5" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="19" r="1"/></svg>',
  lock: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
  trash: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>',
  copy: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
  focus: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/></svg>'
};

var acpSectionsModalOpen = false;
var acpScannedSections = [];
var acpActiveEditSectionId = null;

function acpUpdateSectionsOrderBar() {
  if (typeof acpUpdateStoererHeaderStatus === "function") {
    acpUpdateStoererHeaderStatus();
  }
}

function acpConfirmDiscardPendingOrder(actionLabel) {
  if (typeof acpConfirmDiscardPendingSectionsChanges === "function") {
    return acpConfirmDiscardPendingSectionsChanges(actionLabel);
  }
  return true;
}

function acpSetSectionsViewMode(mode) {
  acpSectionsViewMode = (mode === "grid") ? "grid" : "list";
  try { localStorage.setItem("acp_sections_view_mode", acpSectionsViewMode); } catch (_) {}
  var grid = document.getElementById("acp-sections-grid");
  var btnList = document.getElementById("acp-btn-view-list");
  var btnGrid = document.getElementById("acp-btn-view-grid");
  if (grid) {
    grid.classList.toggle("is-list-view", acpSectionsViewMode === "list");
    var cards = grid.querySelectorAll(".acp-section-card");
    for (var i = 0; i < cards.length; i++) {
      cards[i].classList.toggle("is-list-row", acpSectionsViewMode === "list");
    }
  }
  if (btnList) {
    btnList.classList.toggle("is-active", acpSectionsViewMode === "list");
    btnList.setAttribute("aria-selected", acpSectionsViewMode === "list" ? "true" : "false");
  }
  if (btnGrid) {
    btnGrid.classList.toggle("is-active", acpSectionsViewMode === "grid");
    btnGrid.setAttribute("aria-selected", acpSectionsViewMode === "grid" ? "true" : "false");
  }
}

function acpApplyMovableGroupsForFile(targetFile, groupsList) {
  if (!targetFile || !Array.isArray(groupsList)) return;
  acpMovableGroupsByFile[targetFile] = groupsList;
  var map = {};
  for (var gi = 0; gi < groupsList.length; gi++) {
    var grp = Array.isArray(groupsList[gi]) ? groupsList[gi] : [];
    for (var si = 0; si < grp.length; si++) {
      if (grp[si]) map[grp[si]] = gi;
    }
  }
  acpMovableGroupById = map;
}

function acpDetectMovableGroupsInIframe(doc, movableSecs) {
  var groups = [];
  if (!Array.isArray(movableSecs) || movableSecs.length === 0) return groups;
  if (!doc) return [movableSecs.map(function(s) { return s.id; })];
  var currentGroup = [movableSecs[0].id];
  var prevEl = doc.querySelector('[data-section="' + movableSecs[0].id + '"]') || doc.getElementById(movableSecs[0].id);
  for (var i = 1; i < movableSecs.length; i++) {
    var curSec = movableSecs[i];
    var curEl = doc.querySelector('[data-section="' + curSec.id + '"]') || doc.getElementById(curSec.id);
    var sameGroup = false;
    if (prevEl && curEl && prevEl.parentElement && prevEl.parentElement === curEl.parentElement) {
      sameGroup = true;
      var sib = prevEl.nextSibling;
      while (sib && sib !== curEl) {
        if (sib.nodeType === 1) {
          var tn = (sib.tagName || "").toUpperCase();
          if (tn === "HEADER" || tn === "FOOTER" || tn === "MAIN" || tn === "SCRIPT" || tn === "SECTION") {
            sameGroup = false;
            break;
          }
          if (sib.querySelector && sib.querySelector("main, header, footer, script, section")) {
            sameGroup = false;
            break;
          }
        }
        sib = sib.nextSibling;
      }
    }
    if (sameGroup) {
      currentGroup.push(curSec.id);
    } else {
      groups.push(currentGroup);
      currentGroup = [curSec.id];
    }
    prevEl = curEl;
  }
  groups.push(currentGroup);
  return groups;
}

function acpSyncDomOrderMetadata() {
  var grid = document.getElementById("acp-sections-grid");
  if (!grid) return;
  var cards = grid.querySelectorAll(".acp-section-card");
  var movableCards = [];
  var curMovableOrder = [];
  for (var i = 0; i < cards.length; i++) {
    var c = cards[i];
    var badgeEl = c.querySelector(".acp-sec-id-badge");
    if (badgeEl) {
      badgeEl.textContent = "Abschnitt " + String(i + 1).padStart(2, "0");
    }
    if (c.getAttribute("data-movable") === "1") {
      movableCards.push(c);
      curMovableOrder.push(c.getAttribute("data-section-id") || "");
    }
  }
  for (var m = 0; m < movableCards.length; m++) {
    var mc = movableCards[m];
    var mcId = mc.getAttribute("data-section-id") || "";
    var mcGrp = mc.getAttribute("data-group-idx") || "0";
    var prevMov = m > 0 ? movableCards[m - 1] : null;
    var nextMov = m < movableCards.length - 1 ? movableCards[m + 1] : null;
    var canUp = !!(prevMov && (prevMov.getAttribute("data-group-idx") || "0") === mcGrp);
    var canDn = !!(nextMov && (nextMov.getAttribute("data-group-idx") || "0") === mcGrp);
    var upBtn = mc.querySelector('.acp-btn-reorder[data-reorder-dir="up"]');
    var dnBtn = mc.querySelector('.acp-btn-reorder[data-reorder-dir="down"]');
    if (upBtn) {
      if (!canUp) upBtn.setAttribute("data-boundary-disabled", "1");
      else upBtn.removeAttribute("data-boundary-disabled");
      upBtn.disabled = !canUp || !!acpSectionReordering || !!acpSectionRemoving || !!acpStoererDraftLoading;
    }
    if (dnBtn) {
      if (!canDn) dnBtn.setAttribute("data-boundary-disabled", "1");
      else dnBtn.removeAttribute("data-boundary-disabled");
      dnBtn.disabled = !canDn || !!acpSectionReordering || !!acpSectionRemoving || !!acpStoererDraftLoading;
    }
    var remBtn = mc.querySelector('.acp-btn-remove-sec');
    if (remBtn) {
      var isLastMov = (movableCards.length <= 1);
      if (isLastMov) {
        remBtn.setAttribute("data-last-section-disabled", "1");
        remBtn.title = "Letzte verbleibende Inhalts-Sektion kann nicht entfernt werden";
      } else {
        remBtn.removeAttribute("data-last-section-disabled");
        remBtn.title = "Sektion dauerhaft entfernen";
      }
      remBtn.disabled = isLastMov || !!acpSectionReordering || !!acpSectionRemoving;
    }
    if (acpMovableGroupById[mcId] === undefined) {
      acpMovableGroupById[mcId] = parseInt(mcGrp, 10) || 0;
    }
  }
  var isSame = (curMovableOrder.length === acpCommittedMovableOrder.length);
  if (isSame) {
    for (var k = 0; k < curMovableOrder.length; k++) {
      if (curMovableOrder[k] !== acpCommittedMovableOrder[k]) {
        isSame = false;
        break;
      }
    }
  }
  acpPendingSectionOrder = isSame ? null : curMovableOrder;
  acpUpdateSectionsOrderBar();
}

function acpMoveSectionLocally(secId, direction) {
  if (acpIsLightMode() || acpSectionReordering || acpSectionRemoving || acpStoererDraftLoading) return;
  var grid = document.getElementById("acp-sections-grid");
  if (!grid || !secId) return;
  var cards = Array.prototype.slice.call(grid.querySelectorAll('.acp-section-card[data-movable="1"]'));
  var idx = -1;
  for (var i = 0; i < cards.length; i++) {
    if (cards[i].getAttribute("data-section-id") === secId) { idx = i; break; }
  }
  if (idx === -1) return;
  var targetIdx = (direction === "up") ? (idx - 1) : (idx + 1);
  if (targetIdx < 0 || targetIdx >= cards.length) return;
  var moving = cards[idx];
  var target = cards[targetIdx];
  if ((moving.getAttribute("data-group-idx") || "0") !== (target.getAttribute("data-group-idx") || "0")) {
    if (typeof acpShowToast === "function") acpShowToast("Verschieben über eine Container-Grenze ist nicht möglich.", 3500);
    return;
  }
  if (direction === "up") {
    grid.insertBefore(moving, target);
  } else {
    grid.insertBefore(moving, target.nextSibling);
  }
  acpStoererUserEditedSinceOpen = true;
  acpSyncDomOrderMetadata();
}

function acpMoveSectionBeforeOrAfter(dragId, targetId, insertAfter) {
  if (acpIsLightMode() || acpSectionReordering || acpSectionRemoving || acpStoererDraftLoading) return;
  if (!dragId || !targetId || dragId === targetId) return;
  var grid = document.getElementById("acp-sections-grid");
  if (!grid) return;
  var cards = grid.querySelectorAll(".acp-section-card");
  var dragCard = null;
  var targetCard = null;
  for (var i = 0; i < cards.length; i++) {
    var sid = cards[i].getAttribute("data-section-id");
    if (sid === dragId) dragCard = cards[i];
    if (sid === targetId) targetCard = cards[i];
  }
  if (!dragCard || !targetCard) return;
  if (dragCard.getAttribute("data-movable") !== "1" || targetCard.getAttribute("data-movable") !== "1") return;
  if ((dragCard.getAttribute("data-group-idx") || "0") !== (targetCard.getAttribute("data-group-idx") || "0")) {
    if (typeof acpShowToast === "function") acpShowToast("Verschieben über eine Container-Grenze ist nicht möglich.", 3500);
    return;
  }
  grid.insertBefore(dragCard, insertAfter ? targetCard.nextSibling : targetCard);
  acpStoererUserEditedSinceOpen = true;
  acpSyncDomOrderMetadata();
}

function acpResetPendingSectionOrder() {
  if (acpSectionReordering) return;
  var grid = document.getElementById("acp-sections-grid");
  if (!grid || acpCommittedMovableOrder.length === 0) {
    acpPendingSectionOrder = null;
    acpUpdateSectionsOrderBar();
    return;
  }
  var allCards = Array.prototype.slice.call(grid.querySelectorAll(".acp-section-card"));
  var movableMap = {};
  var movableSlots = [];
  for (var i = 0; i < allCards.length; i++) {
    if (allCards[i].getAttribute("data-movable") === "1") {
      movableSlots.push(i);
      movableMap[allCards[i].getAttribute("data-section-id")] = allCards[i];
    }
  }
  var desired = [];
  for (var k = 0; k < acpCommittedMovableOrder.length; k++) {
    var mc = movableMap[acpCommittedMovableOrder[k]];
    if (mc) desired.push(mc);
  }
  if (desired.length === movableSlots.length) {
    var newList = allCards.slice();
    for (var s = 0; s < movableSlots.length; s++) {
      newList[movableSlots[s]] = desired[s];
    }
    for (var n = 0; n < newList.length; n++) {
      grid.appendChild(newList[n]);
    }
  }
  acpPendingSectionOrder = null;
  acpSyncDomOrderMetadata();
}

function acpClearDragClasses() {
  var grid = document.getElementById("acp-sections-grid");
  if (!grid) return;
  var cards = grid.querySelectorAll(".acp-section-card");
  for (var i = 0; i < cards.length; i++) {
    cards[i].classList.remove("is-dragging", "is-drop-before", "is-drop-after");
  }
}

function acpBindUnifiedSectionsLightGuard() {
  var modal = document.getElementById("acp-sections-modal");
  if (!modal || modal.getAttribute("data-acp-light-guard") === "1") return;
  modal.setAttribute("data-acp-light-guard", "1");

  modal.addEventListener("click", function(e) {
    if (!acpIsLightMode()) return;
    if (e.target === modal) return;
    var allowed = e.target && e.target.closest ? e.target.closest('[data-acp-light-allowed="1"]') : null;
    if (!allowed) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);

  modal.addEventListener("dragstart", function(e) {
    if (acpIsLightMode()) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
}

function acpBindSectionsGridDelegation(grid) {
  acpBindUnifiedSectionsLightGuard();
  if (!grid || grid.getAttribute("data-acp-delegated") === "1") return;
  grid.setAttribute("data-acp-delegated", "1");

  grid.addEventListener("click", function(e) {
    var btn = e.target && e.target.closest ? e.target.closest("[data-acp-action]") : null;
    if (!btn || !grid.contains(btn)) return;
    var act = btn.getAttribute("data-acp-action");
    var card = btn.closest(".acp-section-card");
    var secId = card ? card.getAttribute("data-section-id") : (btn.getAttribute("data-section-id") || "");
    if (!act) return;
    if (act === "jump") {
      e.stopPropagation();
      var secMeta = (acpStoererState.sections || []).find(function(s) { return s.id === secId; });
      var dateState = (secMeta && typeof acpGetSectionDateStatus === "function") ? acpGetSectionDateStatus(secMeta) : "active";
      if (secMeta && (secMeta.hidden || dateState !== "active")) {
        acpPeekSectionInCockpit(secId);
      } else {
        acpScrollToSectionInViewport(secId);
      }
    } else if (act === "toggle-visibility") {
      e.stopPropagation();
      acpToggleSecHiddenInModal(secId);
      acpScanAndRenderSections();
    } else if (act === "toggle-dates") {
      e.stopPropagation();
      var drawer = card ? card.querySelector(".acp-sec-dates-drawer") : null;
      if (drawer) drawer.classList.toggle("is-open");
    } else if (act === "set-host") {
      e.stopPropagation();
      acpSetStoererHostSection(secId);
    } else if (act === "open-highlighter") {
      e.stopPropagation();
      acpToggleStoererAccordion(true);
      var modalEl = document.getElementById("acp-sections-modal");
      if (modalEl) modalEl.scrollTop = 0;
    } else if (act === "ai") {
      if (acpIsLightMode()) return;
      acpCopySectionPrompt(secId);
    } else if (act === "replace") {
      if (acpIsLightMode()) return;
      acpOpenReplaceSectionModal(secId);
    } else if (act === "move-up") {
      if (acpIsLightMode()) return;
      acpMoveSectionLocally(secId, "up");
    } else if (act === "move-down") {
      if (acpIsLightMode()) return;
      acpMoveSectionLocally(secId, "down");
    } else if (act === "focus") {
      e.stopPropagation();
      acpFocusSectionInViewport(secId);
    } else if (act === "duplicate") {
      e.stopPropagation();
      if (acpIsLightMode()) return;
      acpDuplicateSection(secId);
    } else if (act === "remove") {
      if (acpIsLightMode()) return;
      if (!acpConfirmDiscardPendingSectionsChanges("eine Sektion zu entfernen")) return;
      acpOpenRemoveSectionModal(secId);
    }
  });

  grid.addEventListener("change", function(e) {
    var inp = e.target && e.target.closest ? e.target.closest("input[data-stoerer-date]") : null;
    if (!inp) return;
    var card = inp.closest(".acp-section-card");
    var secId = card ? card.getAttribute("data-section-id") : (inp.getAttribute("data-section-id") || "");
    var fieldName = inp.getAttribute("data-stoerer-date");
    if (secId && fieldName) {
      acpOnSecDateChange(secId, fieldName, inp.value);
    }
  });

  grid.addEventListener("dragstart", function(e) {
    if (acpIsLightMode() || acpSectionReordering || acpSectionRemoving || acpStoererDraftLoading) { e.preventDefault(); return; }
    var card = e.target && e.target.closest ? e.target.closest(".acp-section-card") : null;
    if (!card || card.getAttribute("data-movable") !== "1") { e.preventDefault(); return; }
    acpDraggingSectionId = card.getAttribute("data-section-id") || "";
    card.classList.add("is-dragging");
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = "move";
      try { e.dataTransfer.setData("text/plain", acpDraggingSectionId); } catch (_) {}
    }
  });

  grid.addEventListener("dragover", function(e) {
    if (!acpDraggingSectionId || acpIsLightMode() || acpSectionReordering || acpSectionRemoving) return;
    var targetCard = e.target && e.target.closest ? e.target.closest(".acp-section-card") : null;
    if (!targetCard || targetCard.getAttribute("data-movable") !== "1") return;
    var dragCard = grid.querySelector('.acp-section-card[data-section-id="' + acpDraggingSectionId + '"]');
    if (!dragCard || targetCard === dragCard) return;
    if ((dragCard.getAttribute("data-group-idx") || "0") !== (targetCard.getAttribute("data-group-idx") || "0")) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
    var rect = targetCard.getBoundingClientRect();
    var isAfter = (acpSectionsViewMode === "list")
      ? (e.clientY > rect.top + rect.height / 2)
      : (e.clientX > rect.left + rect.width / 2);
    var allC = grid.querySelectorAll(".acp-section-card");
    for (var i = 0; i < allC.length; i++) {
      if (allC[i] !== targetCard) allC[i].classList.remove("is-drop-before", "is-drop-after");
    }
    targetCard.classList.toggle("is-drop-before", !isAfter);
    targetCard.classList.toggle("is-drop-after", isAfter);
  });

  grid.addEventListener("dragleave", function(e) {
    var card = e.target && e.target.closest ? e.target.closest(".acp-section-card") : null;
    if (!card) return;
    if (!e.relatedTarget || !card.contains(e.relatedTarget)) {
      card.classList.remove("is-drop-before", "is-drop-after");
    }
  });

  grid.addEventListener("drop", function(e) {
    if (!acpDraggingSectionId || acpIsLightMode() || acpSectionReordering || acpSectionRemoving) return;
    var targetCard = e.target && e.target.closest ? e.target.closest(".acp-section-card") : null;
    var dragId = acpDraggingSectionId;
    if (!targetCard) { acpClearDragClasses(); return; }
    e.preventDefault();
    var targetId = targetCard.getAttribute("data-section-id") || "";
    var isAfter = targetCard.classList.contains("is-drop-after");
    acpClearDragClasses();
    acpDraggingSectionId = null;
    acpMoveSectionBeforeOrAfter(dragId, targetId, isAfter);
  });
}

if (typeof document !== "undefined" && !window._acpGlobalSectionDragendBound) {
  window._acpGlobalSectionDragendBound = true;
  document.addEventListener("dragend", function() {
    acpDraggingSectionId = null;
    acpClearDragClasses();
  });
}

function acpOpenSectionsModal(opts) {
  var modal = document.getElementById("acp-sections-modal");
  if (!modal) return;
  acpBindUnifiedSectionsLightGuard();
  var expandHighlighter = Boolean(opts && opts.expandStoerer);

  if (acpStoererPausedForPeek) {
    acpStoererPausedForPeek = false;
    acpSectionsModalOpen = true;
    modal.classList.add("is-open");
    modal.style.display = "block";
    if (typeof acpUpdateBodyModalClass === "function") acpUpdateBodyModalClass();
    acpSetSectionsViewMode(acpSectionsViewMode || "list");
    if (expandHighlighter) acpToggleStoererAccordion(true);
    acpRenderStoererModal(true);
    acpScanAndRenderSections();
    return;
  }

  if (acpStoererHydrateTimer) {
    clearTimeout(acpStoererHydrateTimer);
    acpStoererHydrateTimer = null;
  }
  var myOpenGen = ++acpStoererReqGen;
  acpStoererUserEditedSinceOpen = false;
  acpStoererDraftLoadError = false;
  acpStoererApiMessage = "";
  acpStoererApiIsError = false;
  acpStoererPanelExpanded = expandHighlighter;

  acpScanSeasonalAndStoererState();
  acpTakeStoererSnapshot();

  acpSectionsModalOpen = true;
  modal.classList.add("is-open");
  modal.style.display = "block";
  modal.scrollTop = 0;
  if (typeof acpUpdateBodyModalClass === "function") acpUpdateBodyModalClass();
  acpSetSectionsViewMode(acpSectionsViewMode || "list");
  acpToggleStoererAccordion(expandHighlighter);
  acpRenderStoererModal(true);
  acpScanAndRenderSections();

  var iframe = document.getElementById("acp-widget-viewport");
  var clientSlug = acpResolveActiveClientSlug();
  var targetFile = iframe ? acpGetActualIframeFile(iframe) : "index.html";

  if (!acpIsLightMode() && targetFile && !acpMovableGroupsByFile[targetFile]) {
    acpFetchSectionHashes(targetFile, false).then(function() {
      if (acpSectionsModalOpen && !acpPendingSectionOrder) {
        var gEl = document.getElementById("acp-sections-grid");
        if (gEl) {
          var cards = gEl.querySelectorAll('.acp-section-card[data-movable="1"]');
          for (var c = 0; c < cards.length; c++) {
            var cid = cards[c].getAttribute("data-section-id");
            if (acpMovableGroupById[cid] !== undefined) {
              cards[c].setAttribute("data-group-idx", String(acpMovableGroupById[cid]));
            }
          }
          acpSyncDomOrderMetadata();
        }
      }
    }).catch(function() {});
  }

  if (acpStoererState.sections.length > 0) {
    acpHydrateStoererDraftFromServer(myOpenGen, clientSlug, targetFile);
    return;
  }

  var attempts = 0;
  var hydrateOnceReady = function() {
    if (myOpenGen !== acpStoererReqGen || !modal.classList.contains("is-open")) return;
    acpScanSeasonalAndStoererState();
    if (acpStoererState.sections.length > 0 || attempts >= 10) {
      acpTakeStoererSnapshot();
      acpRenderStoererModal(true);
      acpScanAndRenderSections();
      var fNow = iframe ? acpGetActualIframeFile(iframe) : targetFile;
      acpHydrateStoererDraftFromServer(myOpenGen, clientSlug, fNow || targetFile);
      return;
    }
    attempts++;
    acpStoererHydrateTimer = setTimeout(hydrateOnceReady, 250);
  };

  if (iframe) {
    var onIframeReady = function() {
      iframe.removeEventListener("load", onIframeReady);
      if (acpStoererHydrateTimer) {
        clearTimeout(acpStoererHydrateTimer);
        acpStoererHydrateTimer = null;
      }
      hydrateOnceReady();
    };
    iframe.addEventListener("load", onIframeReady);
  }
  acpStoererHydrateTimer = setTimeout(hydrateOnceReady, 250);
}

function acpCloseSectionsModal(arg) {
  var modal = document.getElementById("acp-sections-modal");
  if (!modal) return;
  if (acpIsStoererMutating() || acpSectionReordering) {
    acpShowToast("<strong>Bitte kurz warten:</strong> Eine Speicherung im Sektions-Fenster läuft noch.", 3500);
    return;
  }
  var opts = (arg && typeof arg === "object") ? arg : { skipRollback: Boolean(arg) };
  if (!opts.skipConfirm) {
    if (!acpConfirmDiscardPendingSectionsChanges("das Sektions-Fenster zu schliessen")) return;
  }

  acpStoererReqGen++;
  if (acpStoererHydrateTimer) {
    clearTimeout(acpStoererHydrateTimer);
    acpStoererHydrateTimer = null;
  }
  if (acpStoererDraftAbortCtrl) {
    try { acpStoererDraftAbortCtrl.abort(); } catch (_) {}
    acpStoererDraftAbortCtrl = null;
  }
  acpStoererDraftLoading = false;

  if (opts.skipRollback) {
    acpStoererPausedForPeek = acpHasUnsavedSectionsChanges();
  } else {
    acpStoererPausedForPeek = false;
    if (acpHasUnsavedSectionsChanges()) {
      acpRestoreStoererSnapshot();
      acpPendingSectionOrder = null;
    }
    acpStoererUserEditedSinceOpen = false;
  }

  acpSectionsModalOpen = false;
  modal.classList.remove("is-open");
  modal.style.display = "none";
  if (typeof acpUpdateBodyModalClass === "function") acpUpdateBodyModalClass();
}

function acpToggleSectionsModal(opts) {
  var modal = document.getElementById("acp-sections-modal");
  if (modal && modal.classList.contains("is-open")) {
    acpCloseSectionsModal();
  } else {
    acpOpenSectionsModal(opts);
  }
}

function acpHumanizeSectionTitle(sec) {
  var id = (sec.id || "").toLowerCase();
  var rawTitle = (sec.title || "").trim();
  if (id === "top-strip" || id === "pikett-bar" || id === "topbar-strip") {
    return "Kopfzeile & Schnellkontakt";
  }
  if (id === "top-bar" || id === "header" || sec.tag === "header") {
    if (!rawTitle || rawTitle.toLowerCase() === "top-bar" || rawTitle.toLowerCase() === "header" || rawTitle.toLowerCase().indexOf("abschnitt") !== -1 || rawTitle.indexOf("Hauptnavigation") !== -1 || rawTitle.length < 5) {
      return "Hauptnavigation & Markenlogo";
    }
    return "Hauptnavigation · " + rawTitle;
  }
  if (id === "footer" || sec.tag === "footer") {
    return "Fusszeile & Rechtliches";
  }
  if (!rawTitle || rawTitle.toLowerCase() === id) {
    return id.replace(/[-_]+/g, " ").replace(/\b\w/g, function(l) { return l.toUpperCase(); });
  }
  return rawTitle;
}

function acpGetSectionArchetype(sec) {
  var id = (sec.id || "").toLowerCase();
  var raw = (sec.raw || sec.outerHTML || "").toLowerCase();
  var kicker = (sec.kicker || "").toLowerCase();
  var title = (sec.title || "").toLowerCase();

  if (id === "top-strip" || id === "pikett-bar") {
    return { name: "KOPFLEISTE & KONTAKT", icon: ACP_ICONS.compass, isPrimary: false };
  }
  if (id === "top-bar" || id === "header" || sec.tag === "header") {
    return { name: "HAUPTNAVIGATION", icon: ACP_ICONS.compass, isPrimary: false };
  }
  if (id === "footer" || sec.tag === "footer") {
    return { name: "FUSSZEILE & RECHTLICHES", icon: ACP_ICONS.shield, isPrimary: false };
  }
  if (id.includes("hero") || raw.includes("hero-wrap") || raw.includes("progress-hero")) {
    return { name: "STARTBÜHNE (HERO)", icon: ACP_ICONS.sparkles, isPrimary: true };
  }
  if (id.includes("stell") || id.includes("job") || raw.includes("job-card") || title.includes("position") || title.includes("fachbereich")) {
    return { name: "STELLEN & KARRIERE", icon: ACP_ICONS.briefcase, isPrimary: false };
  }
  if (id.includes("benefit") || id.includes("vorteil") || id.includes("kultur") || id.includes("werte") || raw.includes("benefits-grid") || raw.includes("value-cards")) {
    return { name: "VORTEILE & WERTE", icon: ACP_ICONS.award, isPrimary: false };
  }
  if (id.includes("team") || id.includes("stimmen") || id.includes("about") || id.includes("ueber") || raw.includes("team-grid") || raw.includes("quote")) {
    return { name: "TEAM & EINBLICKE", icon: ACP_ICONS.users, isPrimary: false };
  }
  if (id.includes("apply") || id.includes("kontakt") || id.includes("form") || id.includes("quiz") || raw.includes("<form")) {
    return { name: "KONTAKT & ANFRAGE", icon: ACP_ICONS.send, isPrimary: false };
  }
  if (id.includes("service") || id.includes("leistung") || id.includes("angebot") || id.includes("sparte") || raw.includes("service-card")) {
    return { name: "LEISTUNGEN & ANGEBOT", icon: ACP_ICONS.grid, isPrimary: false };
  }
  if (id.includes("warum") || id.includes("mission") || id.includes("vision") || id.includes("problem") || id.includes("chance") || kicker.includes("warum") || kicker.includes("chance") || kicker.includes("mission") || title.includes("unterschied") || title.includes("beides")) {
    return { name: "MISSION & LEITBILD", icon: ACP_ICONS.compass, isPrimary: false };
  }
  if (id.includes("partner") || id.includes("netzwerk") || id.includes("sponsor") || kicker.includes("partner") || kicker.includes("wegbegleiter") || title.includes("unternehmen")) {
    return { name: "PARTNER & NETZWERK", icon: ACP_ICONS.users, isPrimary: false };
  }
  if (id.includes("ausbildung") || id.includes("begleitung") || id.includes("programm") || id.includes("ablauf") || id.includes("weg") || kicker.includes("programm") || kicker.includes("begleitung")) {
    return { name: "PROGRAMM & BEGLEITUNG", icon: ACP_ICONS.award, isPrimary: false };
  }
  if (id.includes("cta") || id.includes("mach-mit") || id.includes("jetzt")) {
    return { name: "HANDLUNGSIMPULS (CTA)", icon: ACP_ICONS.send, isPrimary: false };
  }
  return { name: "INHALTS-SEKTION", icon: ACP_ICONS.fileText, isPrimary: false };
}

function acpAnalyzeSectionContent(el) {
  var imgs = el.querySelectorAll("img").length;
  var cards = el.querySelectorAll(".service-card, .benefit-card, .job-card, .value-card, .team-card, .blog-card, .teaser-card, article").length;
  var cleanNode = el;
  try {
    if (el.querySelector(".wp-cockpit-peek-banner")) {
      cleanNode = el.cloneNode(true);
      var peekBanners = cleanNode.querySelectorAll(".wp-cockpit-peek-banner");
      for (var pb = 0; pb < peekBanners.length; pb++) {
        if (peekBanners[pb].parentNode) peekBanners[pb].parentNode.removeChild(peekBanners[pb]);
      }
    }
  } catch (_) {}
  var text = (cleanNode.textContent || "").replace(/\s+/g, " ").trim();
  var words = text ? text.split(" ").length : 0;
  return { images: imgs, cards: cards, words: words };
}

function acpGenerateMiniPreviewSrcdoc(secHtml, sec) {
  var iframe = document.getElementById("acp-widget-viewport");
  var styles = "";
  var baseHref = window.location.href;
  var bodyBg = "#0f172a";
  var bodyColor = "#f8fafc";
  try {
    var doc = iframe ? (iframe.contentDocument || iframe.contentWindow.document) : null;
    if (doc) {
      if (doc.location && doc.location.href) baseHref = doc.location.href;
      var styleNodes = doc.querySelectorAll("style, link[rel='stylesheet']");
      styleNodes.forEach(function(s) { styles += s.outerHTML; });
      if (doc.body && window.getComputedStyle) {
        var cs = doc.defaultView ? doc.defaultView.getComputedStyle(doc.body) : null;
        if (cs && cs.backgroundColor && cs.backgroundColor !== "rgba(0, 0, 0, 0)" && cs.backgroundColor !== "transparent") {
          bodyBg = cs.backgroundColor;
        }
        if (cs && cs.color) {
          bodyColor = cs.color;
        }
      }
    }
  } catch(e) {}

  var secId = (sec && sec.id ? sec.id : "").toLowerCase();
  var isCompactBar = (secId === "top-strip" || secId === "pikett-bar" || secId === "top-bar" || secId === "header" || (sec && sec.tag === "header"));

  if (isCompactBar) {
    return '<!DOCTYPE html><html><head><meta charset="utf-8"><base href="' + baseHref + '">' + styles +
      '<style>' +
      'html,body{margin:0!important;padding:0!important;width:100%!important;height:100%!important;overflow:hidden!important;background:#0d1320!important;display:flex!important;flex-direction:column!important;justify-content:center!important;padding:36px 48px!important;box-sizing:border-box!important;}' +
      '.wp-stage-frame{background:' + bodyBg + ';color:' + bodyColor + ';border:1px solid rgba(255,255,255,0.14);border-radius:8px;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,0.65);width:100%;}' +
      '.wp-stage-browser{background:#161f33;padding:12px 20px;display:flex;align-items:center;gap:10px;border-bottom:1px solid rgba(255,255,255,0.08);}' +
      '.wp-dot{width:11px;height:11px;border-radius:8px;background:rgba(255,255,255,0.22);display:inline-block;}' +
      '.wp-url{margin-left:12px;height:14px;width:260px;border-radius:4px;background:rgba(255,255,255,0.08);}' +
      '.wp-stage-content{position:relative;width:100%;}' +
      '.wp-stage-content *{position:relative!important;top:auto!important;}' +
      '.wp-stage-skeleton{padding:36px 48px;display:flex;flex-direction:column;gap:16px;background:linear-gradient(180deg, rgba(15,23,42,0.4) 0%, rgba(15,23,42,0.85) 100%);border-top:1px solid rgba(255,255,255,0.06);}' +
      '.wp-sk-line{height:16px;width:45%;border-radius:8px;background:rgba(255,255,255,0.07);}' +
      '.wp-sk-line.w2{width:70%;height:28px;background:rgba(255,255,255,0.10);}' +
      '*{animation:none!important;transition:none!important;}' +
      '</style></head><body>' +
      '<div class="wp-stage-frame">' +
        '<div class="wp-stage-browser"><span class="wp-dot"></span><span class="wp-dot"></span><span class="wp-dot"></span><span class="wp-url"></span></div>' +
        '<div class="wp-stage-content">' + secHtml + '</div>' +
        '<div class="wp-stage-skeleton"><div class="wp-sk-line"></div><div class="wp-sk-line w2"></div></div>' +
      '</div>' +
      '</body></html>';
  }

  return '<!DOCTYPE html><html><head><meta charset="utf-8"><base href="' + baseHref + '">' + styles +
    '<style>html,body{margin:0!important;padding:0!important;overflow:hidden!important;background:' + bodyBg + '!important;color:' + bodyColor + '!important;min-height:100%!important;}*{animation:none!important;transition:none!important;}section[data-wp-hidden="true"]:not(#_wp_never),section[data-wp-date-hidden="true"]:not(#_wp_never),section.wp-seasonal-hidden-section:not(#_wp_never){display:block!important;opacity:0.78!important;}.wp-cockpit-peek-banner{display:none!important;}section.wp-cockpit-peek{outline:none!important;}</style>' +
    '</head><body>' + secHtml + '</body></html>';
}

function acpScrollToSectionInViewport(secId) {
  if (acpSectionsModalOpen && !acpConfirmDiscardPendingOrder("direkt zu diesem Abschnitt springen")) return;
  if (acpSectionsModalOpen) {
    acpCloseSectionsModal({ skipConfirm: true, skipRollback: true });
  }
  var iframe = document.getElementById("acp-widget-viewport");
  if (!iframe) return;
  try {
    var doc = iframe.contentDocument || iframe.contentWindow.document;
    var el = doc.querySelector('[data-section="' + secId + '"]') || doc.getElementById(secId) || doc.querySelector(secId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      var origOutline = el.style.outline;
      var origTransition = el.style.transition;
      el.style.transition = "outline 0.3s ease, box-shadow 0.3s ease";
      el.style.outline = "3px solid #f0852d";
      el.style.boxShadow = "0 0 35px rgba(240, 133, 45, 0.35)";
      setTimeout(function() {
        el.style.outline = origOutline;
        el.style.boxShadow = "";
        el.style.transition = origTransition;
      }, 2400);
    }
  } catch(e) {}
}

function acpScanAndRenderSections(options) {
  var iframe = document.getElementById("acp-widget-viewport");
  var grid = document.getElementById("acp-sections-grid");
  var badge = document.getElementById("acp-sections-count-badge");
  if (!grid || !iframe) return;

  var forceReset = !!(options && options.forceReset);
  if (forceReset) {
    acpPendingSectionOrder = null;
  }

  acpScannedSections = [];
  var doc = null;
  try {
    doc = iframe.contentDocument || iframe.contentWindow.document;
  } catch(e) {
    console.warn("Iframe cross-origin:", e);
  }

  var activeFile = acpGetActualIframeFile(iframe) || "index.html";
  if (doc) {
    var rawNodes = [];
    var hdrCandidates = doc.querySelectorAll("header.top-bar, header");
    var headerEl = null;
    for (var hi = 0; hi < hdrCandidates.length; hi++) {
      if (!hdrCandidates[hi].closest || !hdrCandidates[hi].closest("section, article")) {
        headerEl = hdrCandidates[hi];
        break;
      }
    }
    if (headerEl && !headerEl.hasAttribute("data-section")) {
      headerEl.setAttribute("data-section", "top-bar");
    }
    var ftrCandidates = doc.querySelectorAll("footer.footer, footer");
    var footerEl = null;
    for (var fi = 0; fi < ftrCandidates.length; fi++) {
      if (!ftrCandidates[fi].closest || !ftrCandidates[fi].closest("section, article")) {
        footerEl = ftrCandidates[fi];
        break;
      }
    }
    if (footerEl && !footerEl.hasAttribute("data-section")) {
      footerEl.setAttribute("data-section", "footer");
    }

    var secElements = doc.querySelectorAll("[data-section], section[id], header, footer");
    var seenEls = [];
    secElements.forEach(function(el) {
      if (seenEls.indexOf(el) !== -1) return;
      var elTagLow = (el.tagName || "").toLowerCase();
      if ((elTagLow === "header" || elTagLow === "footer") && el.closest && el.closest("section, article")) return;
      var isNested = false;
      for (var si = 0; si < seenEls.length; si++) {
        if (seenEls[si] && typeof seenEls[si].contains === "function" && seenEls[si].contains(el)) {
          isNested = true;
          break;
        }
      }
      if (isNested) return;
      seenEls.push(el);
      var hadExplicitDataSection = el.hasAttribute("data-section");
      var secId = el.getAttribute("data-section") || el.getAttribute("id") || el.tagName.toLowerCase();
      if (!hadExplicitDataSection) {
        el.setAttribute("data-section", secId);
      }
      rawNodes.push({ el: el, id: secId, hadExplicitDataSection: hadExplicitDataSection });
    });

    rawNodes.forEach(function(item, idx) {
      var el = item.el;
      var secId = item.id;

      var kickerEl = el.querySelector(".section-kicker, .hero-kicker, .overline, .kicker");
      var titleEl = el.querySelector("h1, h2, h3, .section-title, .brand-name, .footer-brand h4");
      var descEl = el.querySelector("p.section-desc, p.lead, p");

      var kicker = kickerEl ? kickerEl.textContent.trim().replace(/^[\/\s●•·]+/, "").trim() : "";
      var rawTitle = titleEl ? titleEl.textContent.trim() : "";
      if (!rawTitle && (secId === "top-bar" || secId === "header")) rawTitle = "Hauptnavigation & Markenlogo";
      if (!rawTitle && secId === "footer") rawTitle = "Fusszeile & Rechtliches";
      if (!rawTitle) rawTitle = "Abschnitt " + secId;

      var desc = descEl ? descEl.textContent.trim() : "";
      if (desc.length > 140) desc = desc.substring(0, 140) + "...";

      var clone = el.cloneNode(true);
      if (typeof acpStripAllEditorArtifactsFromNode === "function") acpStripAllEditorArtifactsFromNode(clone);
      if (typeof acpStripReviewUiFromClone === "function") acpStripReviewUiFromClone(clone);

      var analysis = acpAnalyzeSectionContent(clone);
      var secTag = el.tagName.toLowerCase();
      var isFixed = !!ACP_FIXED_SECTION_IDS[String(secId || "").toLowerCase()];
      var isMovable = !isFixed && (secTag === "section" || (secTag === "div" && !!item.hadExplicitDataSection));
      var secObj = {
        id: secId,
        tag: secTag,
        kicker: kicker,
        title: rawTitle,
        desc: desc,
        outerHTML: clone.outerHTML,
        analysis: analysis,
        isMovable: isMovable,
        index: idx
      };
      secObj.title = acpHumanizeSectionTitle(secObj);
      acpScannedSections.push(secObj);
    });
  }

  var movableSecs = acpScannedSections.filter(function(s) { return !!s.isMovable; });
  acpCommittedMovableOrder = movableSecs.map(function(s) { return s.id; });

  var serverGroups = acpMovableGroupsByFile[activeFile];
  var useServerGroups = false;
  if (Array.isArray(serverGroups) && serverGroups.length > 0) {
    var srvIds = [];
    for (var gi = 0; gi < serverGroups.length; gi++) {
      for (var si2 = 0; si2 < serverGroups[gi].length; si2++) srvIds.push(serverGroups[gi][si2]);
    }
    if (srvIds.length === movableSecs.length) {
      useServerGroups = movableSecs.every(function(m) { return srvIds.indexOf(m.id) !== -1; });
    }
  }
  if (useServerGroups) {
    acpApplyMovableGroupsForFile(activeFile, serverGroups);
  } else {
    var fallbackGroups = acpDetectMovableGroupsInIframe(doc, movableSecs);
    var fMap = {};
    for (var fg = 0; fg < fallbackGroups.length; fg++) {
      for (var fs = 0; fs < fallbackGroups[fg].length; fs++) {
        fMap[fallbackGroups[fg][fs]] = fg;
      }
    }
    acpMovableGroupById = fMap;
  }

  // Wenn eine lokale Umsortierung bereits aktiv ist und exakt zu den gescannten Sektionen passt, beibehalten
  var renderList = acpScannedSections.slice();
  if (Array.isArray(acpPendingSectionOrder) && acpPendingSectionOrder.length === movableSecs.length) {
    var movableLookup = {};
    movableSecs.forEach(function(ms) { movableLookup[ms.id] = ms; });
    var allMatched = acpPendingSectionOrder.every(function(pid) { return !!movableLookup[pid]; });
    if (allMatched) {
      var pIdx = 0;
      renderList = acpScannedSections.map(function(sc) {
        if (!sc.isMovable) return sc;
        return movableLookup[acpPendingSectionOrder[pIdx++]];
      });
    } else {
      acpPendingSectionOrder = null;
    }
  } else if (acpPendingSectionOrder) {
    acpPendingSectionOrder = null;
  }

  var showReorderBtns = !acpIsLightMode() && movableSecs.length > 1;
  acpBindSectionsGridDelegation(grid);
  acpSetSectionsViewMode(acpSectionsViewMode || "list");

  if (badge) {
    badge.textContent = renderList.length + " Abschnitte auf dieser Seite";
  }

  grid.innerHTML = "";
  var renderedMovables = renderList.filter(function(s) { return !!s.isMovable; });

  var firstContentSec = renderList.find(function(s) { return s.tag === "section"; });
  var resolvedHostId = (acpStoererState && acpStoererState.host_section)
    ? acpStoererState.host_section
    : (firstContentSec ? firstContentSec.id : "");

  renderList.forEach(function(sec, idx) {
    var card = document.createElement("div");
    var secIdLower = (sec.id || "").toLowerCase();
    var isStructural = (sec.tag === "header" || sec.tag === "footer" || secIdLower === "top-strip" || secIdLower === "pikett-bar" || secIdLower === "top-bar" || secIdLower === "header" || secIdLower === "footer");
    var isListMode = (acpSectionsViewMode === "list");
    card.className = "acp-section-card" + (isListMode ? " is-list-row" : "");
    card.setAttribute("data-section-id", sec.id);
    card.setAttribute("data-movable", sec.isMovable ? "1" : "0");
    card.setAttribute("data-is-structural", isStructural ? "1" : "0");
    var grpIdx = (sec.isMovable && acpMovableGroupById[sec.id] !== undefined) ? acpMovableGroupById[sec.id] : 0;
    card.setAttribute("data-group-idx", String(grpIdx));
    if (showReorderBtns && sec.isMovable) {
      card.setAttribute("draggable", "true");
    }

    var isCompactBar = (secIdLower === "top-strip" || secIdLower === "pikett-bar" || secIdLower === "top-bar" || secIdLower === "header" || sec.tag === "header");
    var archetype = acpGetSectionArchetype(sec);
    var srcdocHtml = acpGenerateMiniPreviewSrcdoc(sec.outerHTML, sec);
    var numStr = String(idx + 1).padStart(2, "0");

    var metaParts = [];
    if (sec.analysis) {
      if (sec.analysis.images > 0) {
        metaParts.push('<span class="acp-sec-meta-tag">' + ACP_ICONS.image + '<span>' + sec.analysis.images + ' ' + (sec.analysis.images === 1 ? 'Bild' : 'Bilder') + '</span></span>');
      }
      if (sec.analysis.cards > 0) {
        metaParts.push('<span class="acp-sec-meta-tag">' + ACP_ICONS.grid + '<span>' + sec.analysis.cards + ' ' + (sec.analysis.cards === 1 ? 'Element' : 'Elemente') + '</span></span>');
      }
      metaParts.push('<span class="acp-sec-meta-tag">' + ACP_ICONS.fileText + '<span>ca. ' + sec.analysis.words + ' Wörter</span></span>');
    }
    var metaTagsHtml = metaParts.join('<span style="color:#475569;">·</span>');

    var handleHtml = "";
    if (!acpIsLightMode()) {
      if (showReorderBtns && sec.isMovable) {
        handleHtml = '<span class="acp-sec-drag-handle" title="Ziehen zum Umsortieren" aria-label="Zeile ziehen">' + ACP_ICONS.grip + '</span>';
      } else if (!sec.isMovable) {
        var lockTip = acpGetFixedHandleTooltip(sec);
        handleHtml = '<span class="acp-sec-fixed-handle" title="' + acpEscapeHtml(lockTip) + '" aria-label="' + acpEscapeHtml(lockTip) + '">' + ACP_ICONS.lock + '</span>';
      }
    }

    var reorderHtml = "";
    if (showReorderBtns && sec.isMovable) {
      var mIdx = renderedMovables.findIndex(function(m) { return m.id === sec.id; });
      var prevMov = mIdx > 0 ? renderedMovables[mIdx - 1] : null;
      var nextMov = mIdx < renderedMovables.length - 1 ? renderedMovables[mIdx + 1] : null;
      var canUp = !!(prevMov && (acpMovableGroupById[prevMov.id] || 0) === grpIdx);
      var canDn = !!(nextMov && (acpMovableGroupById[nextMov.id] || 0) === grpIdx);
      var disUp = (!canUp ? ' disabled data-boundary-disabled="1"' : ((acpSectionReordering || acpSectionRemoving || acpStoererDraftLoading) ? ' disabled' : ''));
      var disDn = (!canDn ? ' disabled data-boundary-disabled="1"' : ((acpSectionReordering || acpSectionRemoving || acpStoererDraftLoading) ? ' disabled' : ''));
      reorderHtml =
        '<span class="acp-sec-reorder-group">' +
          '<button type="button" class="acp-btn-reorder" data-acp-action="move-up" data-reorder-dir="up" data-section-id="' + acpEscapeHtml(sec.id) + '"' + disUp + ' title="Sektion nach oben verschieben" aria-label="Hoch">' +
            ACP_ICONS.arrowUp +
          '</button>' +
          '<button type="button" class="acp-btn-reorder" data-acp-action="move-down" data-reorder-dir="down" data-section-id="' + acpEscapeHtml(sec.id) + '"' + disDn + ' title="Sektion nach unten verschieben" aria-label="Runter">' +
            ACP_ICONS.arrowDown +
          '</button>' +
        '</span>';
    }

    var secState = (acpStoererState && Array.isArray(acpStoererState.sections))
      ? acpStoererState.sections.find(function(s) { return s.id === sec.id; })
      : null;
    var seasonalStripHtml = "";
    if (!isStructural && sec.tag === "section") {
      var stHidden = secState ? Boolean(secState.hidden) : false;
      var stFrom = secState ? String(secState.visible_from || "") : "";
      var stUntil = secState ? String(secState.visible_until || "") : "";
      var dateStatus = (typeof acpGetSectionDateStatus === "function" && secState) ? acpGetSectionDateStatus(secState) : "active";
      var effectiveHidden = stHidden || dateStatus !== "active";
      var pillClass = effectiveHidden ? "acp-sec-vis-pill is-sleeping" : "acp-sec-vis-pill";
      var pillText = stHidden
        ? "Ausgeblendet"
        : (dateStatus === "expired"
          ? "Ausgeblendet (Zeitraum abgelaufen)"
          : (dateStatus === "before" ? ("Geplant ab " + acpEscapeHtml(stFrom)) : "Sichtbar"));
      var toggleClass = effectiveHidden ? "acp-sec-vis-btn is-show-action" : "acp-sec-vis-btn";
      var toggleLabel = effectiveHidden ? "Einblenden" : "Ausblenden";
      var hasDates = Boolean(stFrom || stUntil);
      var isHighlighterHere = Boolean(
        acpStoererState && acpStoererState.active && acpStoererState.style !== "bar" && resolvedHostId === sec.id
      );
      var hostBtnHtml = isHighlighterHere
        ? '<button type="button" class="acp-sec-host-badge" data-acp-action="open-highlighter" data-section-id="' + acpEscapeHtml(sec.id) + '" data-acp-light-allowed="1" title="Aktions-Highlighter liegt auf dieser Sektion – klicken zum Bearbeiten">' +
            '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>' +
            '<span data-acp-light-allowed="1">Highlighter liegt hier</span>' +
          '</button>'
        : (acpStoererState && acpStoererState.style !== "bar"
            ? '<button type="button" class="acp-sec-host-btn" data-acp-action="set-host" data-section-id="' + acpEscapeHtml(sec.id) + '" data-acp-light-allowed="1" title="Aktions-Highlighter auf diese Sektion legen">' +
                '<span data-acp-light-allowed="1">Highlighter hierhin</span>' +
              '</button>'
            : '');

      seasonalStripHtml =
        '<div class="acp-sec-seasonal-strip" data-acp-light-allowed="1">' +
          '<span class="' + pillClass + '" data-acp-light-allowed="1">' +
            '<span class="acp-status-dot ' + (effectiveHidden ? 'is-sleeping' : 'is-live') + '"></span>' +
            '<span data-acp-light-allowed="1">' + pillText + '</span>' +
          '</span>' +
          '<button type="button" class="' + toggleClass + '" data-acp-action="toggle-visibility" data-section-id="' + acpEscapeHtml(sec.id) + '" data-acp-light-allowed="1">' +
            '<span data-acp-light-allowed="1">' + toggleLabel + '</span>' +
          '</button>' +
          '<button type="button" class="acp-sec-date-toggle" data-acp-action="toggle-dates" data-section-id="' + acpEscapeHtml(sec.id) + '" data-acp-light-allowed="1" title="Automatische Sichtbarkeit nach Datum">' +
            '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>' +
            '<span data-acp-light-allowed="1">' + (hasDates ? 'Zeitraum aktiv' : 'Zeitraum') + '</span>' +
          '</button>' +
          hostBtnHtml +
          '<div class="acp-sec-dates-drawer' + (hasDates ? ' is-open' : '') + '" data-acp-light-allowed="1">' +
            '<label data-acp-light-allowed="1"><span data-acp-light-allowed="1">Sichtbar ab:</span>' +
              '<input type="date" data-stoerer-date="visible_from" data-section-id="' + acpEscapeHtml(sec.id) + '" value="' + acpEscapeHtml(stFrom) + '" data-acp-light-allowed="1">' +
            '</label>' +
            '<label data-acp-light-allowed="1"><span data-acp-light-allowed="1">Sichtbar bis:</span>' +
              '<input type="date" data-stoerer-date="visible_until" data-section-id="' + acpEscapeHtml(sec.id) + '" value="' + acpEscapeHtml(stUntil) + '" data-acp-light-allowed="1">' +
            '</label>' +
          '</div>' +
        '</div>';
    }

    card.innerHTML =
      '<div class="acp-sec-row-left" data-acp-light-allowed="1">' +
        handleHtml +
        '<div class="acp-sec-mini-stage' + (isCompactBar ? ' is-compact-stage' : '') + '" data-acp-action="jump" data-section-id="' + acpEscapeHtml(sec.id) + '" data-acp-light-allowed="1" title="Klicken, um im Simulator direkt zu diesem Abschnitt zu springen">' +
          '<iframe class="acp-sec-mini-iframe" srcdoc="' + srcdocHtml.replace(/"/g, '&quot;') + '"></iframe>' +
          '<div class="acp-sec-mini-overlay" data-acp-action="jump" data-section-id="' + acpEscapeHtml(sec.id) + '" data-acp-light-allowed="1">' +
            '<button type="button" class="acp-sec-mini-jump-btn" data-acp-action="jump" data-section-id="' + acpEscapeHtml(sec.id) + '" data-acp-light-allowed="1">' +
              ACP_ICONS.eye +
              '<span data-acp-light-allowed="1">Im Simulator ansehen</span>' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="acp-sec-info-col" data-acp-light-allowed="1">' +
        '<div class="acp-sec-head">' +
          '<span class="acp-sec-id-badge">Abschnitt ' + numStr + '</span>' +
          '<span class="acp-sec-archetype-pill' + (archetype.isPrimary ? ' is-primary' : '') + '">' +
            archetype.icon +
            '<span>' + acpEscapeHtml(archetype.name) + '</span>' +
          '</span>' +
        '</div>' +
        '<div class="acp-sec-kicker" style="display:block !important;white-space:nowrap !important;overflow:hidden !important;text-overflow:ellipsis !important;max-width:100% !important;height:18px !important;line-height:18px !important;">' + acpEscapeHtml(sec.kicker || archetype.name || 'ABSCHNITT') + '</div>' +
        '<h4 class="acp-sec-title">' + acpEscapeHtml(sec.title) + '</h4>' +
        '<div class="acp-sec-meta-row">' + metaTagsHtml + '</div>' +
        seasonalStripHtml +
      '</div>' +
      '<div class="acp-sec-actions" data-acp-light-allowed="1">' +
        (!acpIsLightMode() ? (
          '<button type="button" class="acp-btn-secondary acp-btn-card-ai" data-acp-action="ai" data-section-id="' + acpEscapeHtml(sec.id) + '" title="Kopiert den abgestimmten KI-Prompt für ChatGPT oder Claude">' +
            ACP_ICONS.sparkles +
            '<span>Mit KI anpassen</span>' +
          '</button>' +
          '<button type="button" class="acp-btn-secondary acp-btn-card-replace" data-acp-action="replace" data-section-id="' + acpEscapeHtml(sec.id) + '" title="Neuen Text oder HTML-Code einfügen und speichern">' +
            ACP_ICONS.edit +
            '<span>Text / Code</span>' +
          '</button>'
        ) : '') +
        '<button type="button" class="acp-btn-secondary acp-btn-focus-sec" data-acp-action="focus" data-section-id="' + acpEscapeHtml(sec.id) + '" data-acp-light-allowed="1" title="Nur diese Sektion im Simulator anzeigen">' +
          ACP_ICONS.focus +
          '<span data-acp-light-allowed="1">Nur diese Sektion</span>' +
        '</button>' +
        (!acpIsLightMode() && sec.isMovable
          ? '<button type="button" class="acp-btn-secondary acp-btn-duplicate-sec" data-acp-action="duplicate" data-section-id="' + acpEscapeHtml(sec.id) + '"' + (acpDuplicatingSectionInFlight ? ' disabled' : '') + ' title="Diese Sektion direkt darunter duplizieren">' +
              ACP_ICONS.copy +
              '<span>Duplizieren</span>' +
            '</button>'
          : '') +
        '<button type="button" class="acp-btn-icon" data-acp-action="jump" data-section-id="' + acpEscapeHtml(sec.id) + '" data-acp-light-allowed="1" title="Im Simulator direkt zu diesem Abschnitt springen">' +
          ACP_ICONS.eye +
        '</button>' +
        (!acpIsLightMode() && sec.isMovable
          ? '<button type="button" class="acp-btn-remove-sec" data-acp-action="remove" data-section-id="' + acpEscapeHtml(sec.id) + '"' +
            ((renderedMovables.length <= 1 || acpSectionReordering || acpSectionRemoving) ? (' disabled' + (renderedMovables.length <= 1 ? ' data-last-section-disabled="1"' : '')) : '') +
            ' title="' + (renderedMovables.length <= 1 ? 'Letzte verbleibende Inhalts-Sektion kann nicht entfernt werden' : 'Sektion dauerhaft entfernen') + '" aria-label="Sektion dauerhaft entfernen">' +
            ACP_ICONS.trash +
            '</button>'
          : '') +
        reorderHtml +
      '</div>';

    grid.appendChild(card);
  });

  acpUpdateSectionsOrderBar();
}
function acpBuildSectionCoachPrompt(targetSecId) {
  var targetSec = acpScannedSections.find(function(s) { return s.id === targetSecId; });
  if (!targetSec) return "";

  var sectionsOutline = acpScannedSections.map(function(s, i) {
    return "   " + (i + 1) + ". [" + s.id + "] " + (s.kicker ? s.kicker + " · " : "") + s.title;
  }).join("\n");

  var targetIdx = acpScannedSections.findIndex(function(s) { return s.id === targetSecId; });
  var prevSec = targetIdx > 0 ? acpScannedSections[targetIdx - 1] : null;
  var nextSec = targetIdx < acpScannedSections.length - 1 ? acpScannedSections[targetIdx + 1] : null;

  var prevInfo = prevSec ? "Direkt davor liegt: [" + prevSec.id + "] " + prevSec.title : "Liegt ganz oben auf der Seite (Hero-Bühne)";
  var nextInfo = nextSec ? "Direkt danach folgt: [" + nextSec.id + "] " + nextSec.title : "Schliesst die Seite ab (direkt vor dem Footer)";

  var profile = window.ACP_CLIENT_PROFILE || {};
  var companyName = profile.company_name || profile.name || "unser Betrieb";
  var industryLabel = profile.industry_label || "Schweizer Handwerks- & Meisterbetrieb";
  var promptRules = (profile.prompt_rules && profile.prompt_rules.length > 0)
    ? profile.prompt_rules.join("\n")
    : "- Schweizer Geschäftsbegriffe: \"Leistungen\" (nie \"Gew\u0065rke\"), \"Handwerker EFZ / Fachmonteure\" (nie \"Ges\u0065llen\"), \"Lernende\" (nie \"Az\u0075bis\"), \"Offerte\" (nie \"Kostenvor\u0061nschlag\"), \"Ferien\" (nie \"Url\u0061ub\"), \"24h-Pikett\" (nie \"Notdi\u0065nst\").";

  var prompt = 
"================================================================================\n" +
"STRIKTE VERHALTENSREGEL FÜR DEINE ALLERERSTE ANTWORT:\n" +
"GIB JETZT NOCH KEINEN PROGRAMMIERCODE AUS! KEIN HTML, KEIN CSS, KEIN JAVASCRIPT!\n" +
"================================================================================\n\n" +

"Du bist mein persönlicher FastSite Sektions-Coach für " + companyName + " (" + industryLabel + ").\n" +
"Ich übergebe dir hier den aktuellen Stand unserer Webseiten-Sektion \"" + targetSec.title + "\" (data-section=\"" + targetSec.id + "\").\n\n" +

"DEINE AUFGABE IN DIESEM CHAT:\n" +
"Coache mich als Inhaber / Webseiten-Betreiber sympathisch, lösungsorientiert und strukturiert durch die Optimierung dieses Abschnitts. Führe ein aktives Beratungsgespräch mit mir, statt mich mit Code zu überrollen!\n\n" +

"--------------------------------------------------------------------------------\n" +
"ANTWORTE IN DEINEM ALLERERSTEN SCHRITT EXAKT IN DIESEM 4-PUNKTE-FORMAT:\n" +
"--------------------------------------------------------------------------------\n" +
"1. Freundliche Begrüssung: Begrüsse mich kurz und stelle dich als mein persönlicher FastSite-Coach für die Sektion \"" + targetSec.title + "\" vor.\n" +
"2. Ehrlicher Status-Check: Fasse in 2 bis 3 Sätzen zusammen, wie dieser Abschnitt aktuell auf Schweizer Besucher und Fachkräfte wirkt und wo er noch Potenzial hat.\n" +
"3. 3 bis 4 konkrete Coaching-Impulse: Mache mir 3-4 massgeschneiderte, sofort verständliche Vorschläge für diesen Abschnitt (z.B. A: Nutzenversprechen schärfen, B: Neues Team- oder Leistungselement hinzufügen, C: Tonalität & Vertrauensbeweise stärken, D: Spezifischer Wunsch nach meiner Wahl).\n" +
"4. Die Coach-Frage: Frage mich am Ende direkt: «Welche dieser Richtungen spricht Sie am meisten an, oder was möchten Sie ganz konkret verändern?»\n\n" +

"--------------------------------------------------------------------------------\n" +
"REGEL FÜR DEN SPÄTEREN CODE-EXPORT (ERST NACH FREIGABE IM CHAT):\n" +
"--------------------------------------------------------------------------------\n" +
"Erst wenn wir die Änderungen gemeinsam besprochen haben und ich sage «Ja, bitte den Code ausgeben» oder «Erstelle den HTML-Code», gibst du mir den vollständigen, sauberen HTML-Codeblock von <section ...> bis </section> aus.\n" +
"- 100% syntaktisch sauber: Alle Tags (<section>, <div>, <span>, <p>) vollständig geschlossen.\n" +
"- Keine Code-Auslassungen (keine Platzhalter wie '... restlicher Code ...')!\n" +
"- STRIKTE AIRBAG-REGEL: NIEMALS <style>, <script>, <iframe>, <link> oder <meta> Tags innerhalb der <section> ausgeben! Diese werden vom FastSite-Sicherheits-Airbag blockiert. Nutze ausschliesslich bestehende CSS-Klassen; falls eine zentrale Layout-/Stylesheet-Änderung nötig wäre, weise im Text klar darauf hin, statt einen <style>-Block in die Sektion zu schreiben.\n\n" +

"================================================================================\n" +
"GESAMT-KONTEXT DER SEITE (NUR ZUR ORIENTIERUNG – NICHT MIT-AUSGEBEN):\n" +
"================================================================================\n" +
"- Alle Abschnitte dieser Seite im Überblick:\n" + sectionsOutline + "\n\n" +
"- Position dieser Sektion im Fluss der Seite:\n" +
"  * " + prevInfo + "\n" +
"  * " + nextInfo + "\n\n" +

"================================================================================\n" +
"VERBINDLICHE SCHWEIZER SPRACH- & DESIGN-DOKTRIN:\n" +
"================================================================================\n" +
(promptRules.indexOf("Schweizer Hochdeutsch") === -1 ? "- Sprache: Authentisches Schweizer Hochdeutsch (100% Verbot von \"\u00df\", verwende immer \"ss\").\n" : "") +
promptRules + "\n" +
"- Kicker-Regel: <span class=\"section-kicker\">Kicker-Text</span> ist 100% freistehend, linksbündig in der Marken-Schriftart (ohne Box, ohne Vor-Strich, ohne JetBrains Mono).\n" +
"- Fluchtlinie: max-width 1100px mit margin 0 auto.\n" +
acpBuildWebsiteContractBlock({
  activeFile: (typeof acpGetActualIframeFile === "function") ? acpGetActualIframeFile(document.getElementById("acp-widget-viewport")) : "index.html",
  cssCtx: (typeof acpExtractClientCssContextFromIframe === "function") ? acpExtractClientCssContextFromIframe() : null
}) + "\n\n" +

"================================================================================\n" +
"AKTUELLER QUELLTEXT DIESER SEKTION (ZUR ANALYSE):\n" +
"================================================================================\n" +
targetSec.outerHTML +
"\n\n================================================================================\n" +
"VERBINDLICHER CODE-EXPORT-VERTRAG (WENN DU DEN CODE AUSGIBST):\n" +
"================================================================================\n" +
"- Gib AUSSCHLIESSLICH diesen einen HTML-Block (<section ...>...</section> bzw. <header>...</header> / <footer>...</footer>) zurück.\n" +
"- KRITISCH BEI LISTEN/GALERIEN (z. B. Referenzen, Team, Leistungen): Gib IMMER die GESAMTE Sektion inkl. ALLER bestehenden Einträge und Bilder in EINEM einzigen <section ...>...</section>-Block aus – NIEMALS nur die neuen Einzel-Karten!\n" +
"- STRIKT VERBOTEN: <style>, <script>, <!DOCTYPE>, <html>, <head>, <body>, <iframe>, <link>, <meta> sowie <header>/<footer> in Inhalts-Sektionen – diese Tags werden vom FastSite-Airbag blockiert!\n" +
"- Halte dich strikt an den oben genannten Website-Vertrag (keine erfundenen CSS-Klassen, Links, Formulare oder Bildpfade; keine Auslassungs-Kommentare).";

  return prompt;
}

function acpCopySectionPrompt(secId) {
  if (acpIsLightMode()) return;
  var promptText = acpBuildSectionCoachPrompt(secId);
  if (!promptText) return;

  navigator.clipboard.writeText(promptText).then(function() {
    acpShowCoachPromptSuccessModal(secId);
  }).catch(function() {
    window.prompt("Kopiere diesen Prompt für ChatGPT / Claude:", promptText);
  });
}

function acpShowCoachPromptSuccessModal(secId) {
  var targetSec = acpScannedSections.find(function(s) { return s.id === secId; });
  var title = targetSec ? targetSec.title : secId;

  var oldToast = document.getElementById("acp-coach-copied-toast");
  if (oldToast && oldToast.parentNode) oldToast.parentNode.removeChild(oldToast);

  var toast = document.createElement("div");
  toast.id = "acp-coach-copied-toast";
  toast.className = "acp-coach-toast";

  toast.innerHTML = 
    '<div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px;">' +
      '<div style="display:flex; align-items:center; gap:10px;">' +
        '<span style="width:32px; height:32px; border-radius:8px; background:rgba(240,133,45,0.14); border:1px solid rgba(240,133,45,0.3); color:#ffa858; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0;">' + ACP_ICONS.sparkles + '</span>' +
        '<div>' +
          '<div class="acp-modal-kicker" style="margin-bottom:2px;">KI-PROMPT IN ZWISCHENABLAGE KOPIERT</div>' +
          '<div style="font-size:14px; font-weight:700; color:#fff;">Abschnitt «' + title + '»</div>' +
        '</div>' +
      '</div>' +
      '<button type="button" class="acp-btn-icon" onclick="this.closest(\'.acp-coach-toast\').remove()" style="min-width:28px; min-height:28px; padding:4px;">' + ACP_ICONS.x + '</button>' +
    '</div>' +
    '<p style="font-size:12.5px; color:#94a3b8; margin:0; line-height:1.45;">' +
      'Der abgestimmte KI-Prompt wurde kopiert. Öffne jetzt ChatGPT oder Claude und füge ihn mit <strong>Strg + V</strong> ein:' +
    '</p>' +
    '<div style="display:flex; gap:10px; margin-top:8px; flex-wrap:wrap;">' +
      '<a href="https://chatgpt.com/" target="_blank" rel="noopener" class="acp-btn-secondary" style="flex:1; min-width:130px; font-size:12px; padding:8px 12px;">' +
        '<span>ChatGPT öffnen (dann Strg + V) ↗</span>' +
      '</a>' +
      '<a href="https://claude.ai/" target="_blank" rel="noopener" class="acp-btn-secondary" style="flex:1; min-width:130px; font-size:12px; padding:8px 12px;">' +
        '<span>Claude öffnen ↗</span>' +
      '</a>' +
      '<button type="button" class="acp-btn-primary" onclick="this.closest(\'.acp-coach-toast\').remove(); acpOpenReplaceSectionModal(\'' + secId + '\')" style="flex:1.4; min-width:160px; font-size:12px; padding:8px 12px;">' +
        '<span>Antwort hier einfügen →</span>' +
      '</button>' +
    '</div>';

  document.body.appendChild(toast);

  setTimeout(function() {
    if (toast && toast.parentNode) {
      toast.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(20px)';
      setTimeout(function() { if (toast && toast.parentNode) toast.parentNode.removeChild(toast); }, 400);
    }
  }, 10000);
}

function acpCopyFullPagePrompt() {
  if (acpIsLightMode()) return;
  var iframe = document.getElementById("acp-widget-viewport");
  var doc = iframe ? (iframe.contentDocument || iframe.contentWindow.document) : null;
  var fullHtml = "";
  if (doc && doc.documentElement) {
    var htmlClone = doc.documentElement.cloneNode(true);
    if (typeof acpStripAllEditorArtifactsFromNode === "function") acpStripAllEditorArtifactsFromNode(htmlClone);
    if (typeof acpStripReviewUiFromClone === "function") acpStripReviewUiFromClone(htmlClone);
    fullHtml = htmlClone.outerHTML;
  }
  if (!fullHtml) {
    alert("Konnte den Quellcode der Seite nicht einlesen.");
    return;
  }
  var profile = window.ACP_CLIENT_PROFILE || {};
  var companyName = profile.company_name || profile.name || "unser Betrieb";
  var industryLabel = profile.industry_label || "Schweizer Unternehmens-Website";
  var promptRules = (profile.prompt_rules && profile.prompt_rules.length > 0)
    ? profile.prompt_rules.join("\n")
    : "- Schweizer Geschäftsbegriffe: \"Leistungen\" (nie \"Gew\u0065rke\"), \"Handwerker EFZ / Fachmonteure\" (nie \"Ges\u0065llen\"), \"Lernende\" (nie \"Az\u0075bis\"), \"Offerte\" (nie \"Kostenvor\u0061nschlag\"), \"Ferien\" (nie \"Url\u0061ub\").";

  var prompt = 
"Du bist mein technischer Web-Redakteur für " + companyName + " (" + industryLabel + ").\n" +
"Ich übergebe dir hier den VOLLSTÄNDIGEN Quellcode meiner Website (HTML5).\n\n" +
"MEINE REGELN:\n" +
"1. Schweizer Hochdeutsch (0x scharfes S, nur 'ss', Schweizer Fachbegriffe):\n" +
promptRules + "\n" +
"2. Schweizer Obsidian-Design & bestehende Klassen beibehalten.\n" +
"3. AUSGABE-PFLICHT: Gib mir den Quellcode immer als eine einzige, vollständige und ungekürzte HTML-Datei aus – ausnahmslos von <!DOCTYPE html> bis </html>. Verwende keine Code-Auslassungen!\n\n" +
"QUELLCODE:\n" + fullHtml;

  navigator.clipboard.writeText(prompt).then(function() {
    alert("Komplette HTML-Seite inklusive Master-Prompt kopiert!\n\nJetzt in ChatGPT oder Claude einfügen.");
  }).catch(function() {
    window.prompt("Kopiere die ganze Seite:", prompt);
  });
}

function acpMarkReplaceUserEdited() {
  acpReplaceUserEdited = true;
}

function acpFindSectionElementInDoc(doc, secId) {
  if (!doc || !secId) return null;
  return (
    doc.querySelector('[data-section="' + secId + '"]') ||
    doc.getElementById(secId) ||
    ((secId === "header" || secId === "top-bar") ? (doc.querySelector("header.top-bar") || doc.querySelector("header.site-header") || Array.prototype.find.call(doc.querySelectorAll("header"), function(h) { return !h.closest || !h.closest("section, article"); }) || null) : null) ||
    ((secId === "footer" || secId === "site-footer") ? (doc.querySelector("footer.site-footer") || Array.prototype.find.call(doc.querySelectorAll("footer"), function(f) { return !f.closest || !f.closest("section, article"); }) || null) : null)
  );
}


var ACP_UNIT_DESC_PLACEHOLDER = "Kurze Beschreibung hier eintragen ...";

function acpStripAllEditorArtifactsFromNode(rootNode, opts) {
  if (!rootNode || !rootNode.querySelectorAll) return rootNode;
  var options = opts || {};
  try {
    var rmSel = '#acp-active-unit-toolbar, #acp-unit-drop-indicator, #acp-unit-grid-preview-css, #acp-active-image-toolbar, #acp-active-image-handle, [id^="acp-active-image-handle"], #acp-inline-edit-styles, #acp-focus-mode-styles, .acp-sec-edit-trigger, #acp-review-pin-layer, #acp-review-pin-style, [data-acp-review-ui="1"]';
    var rmNodes = rootNode.querySelectorAll(rmSel);
    for (var ri = 0; ri < rmNodes.length; ri++) {
      if (rmNodes[ri] && rmNodes[ri].parentNode) rmNodes[ri].parentNode.removeChild(rmNodes[ri]);
    }
    if (!options.keepHiddenDescriptions) {
      var descNodes = rootNode.querySelectorAll('[data-wp-desc-hidden="true"], [data-wp-desc="true"]');
      for (var di = 0; di < descNodes.length; di++) {
        var dNode = descNodes[di];
        if (!dNode || !dNode.parentNode) continue;
        var isHiddenDesc = (dNode.getAttribute("data-wp-desc-hidden") === "true");
        var normDescTxt = String(dNode.textContent || "").replace(/\s+/g, " ").trim();
        if (isHiddenDesc || !normDescTxt || normDescTxt === ACP_UNIT_DESC_PLACEHOLDER) {
          dNode.parentNode.removeChild(dNode);
        }
      }
    }
    var stripClasses = [
      "acp-unit-hovered", "acp-unit-dragging", "acp-unit-drag-active", "acp-inline-dirty-section", "acp-img-selected",
      "acp-img-warn-quality", "acp-img-low-quality", "acp-placeholder-selected",
      "acp-link-selected", "acp-editable-active", "acp-review-mode-active"
    ];
    var stripAttrs = [
      "data-acp-unit-item", "data-acp-unit-group", "data-acp-unit-container", "data-acp-focus-hidden",
      "contenteditable", "data-acp-editable", "data-acp-bound",
      "data-acp-image", "data-acp-current-src", "data-acp-placeholder-box",
      "data-acp-overlay-pass", "data-acp-review-prev-ce"
    ];
    for (var ci = 0; ci < stripClasses.length; ci++) {
      if (rootNode.classList) rootNode.classList.remove(stripClasses[ci]);
    }
    for (var ai = 0; ai < stripAttrs.length; ai++) {
      if (rootNode.removeAttribute) rootNode.removeAttribute(stripAttrs[ai]);
    }
    var allEls = rootNode.querySelectorAll("*");
    for (var i = 0; i < allEls.length; i++) {
      var el = allEls[i];
      if (el.classList) {
        for (var sc = 0; sc < stripClasses.length; sc++) {
          el.classList.remove(stripClasses[sc]);
        }
      }
      if (el.hasAttribute("data-acp-overlay-pass") && el.style && typeof el.style.removeProperty === "function") {
        el.style.removeProperty("pointer-events");
        if (el.getAttribute("style") === "") el.removeAttribute("style");
      }
      for (var sa = 0; sa < stripAttrs.length; sa++) {
        if (el.hasAttribute(stripAttrs[sa])) el.removeAttribute(stripAttrs[sa]);
      }
    }
  } catch (_) {}
  return rootNode;
}

function acpCollectTopLevelSectionNodes(doc) {
  if (!doc || !doc.body) return [];
  var candidates = doc.querySelectorAll("[data-section], section, header, footer");
  var out = [];
  for (var i = 0; i < candidates.length; i++) {
    var el = candidates[i];
    if (!el || !el.tagName) continue;
    var tagLow = el.tagName.toLowerCase();
    if ((tagLow === "header" || tagLow === "footer") && el.closest && el.closest("section, article")) continue;
    var parentEl = el.parentElement;
    if (parentEl && parentEl !== doc.body && parentEl.tagName && parentEl.tagName.toLowerCase() !== "main" && !el.hasAttribute("data-section")) {
      if (parentEl.closest && parentEl.closest("section, header, footer, [data-section]")) continue;
    }
    var nestedInSeen = false;
    for (var j = 0; j < out.length; j++) {
      if (out[j] === el || (out[j].contains && out[j].contains(el))) {
        nestedInSeen = true;
        break;
      }
    }
    if (!nestedInSeen) out.push(el);
  }
  return out;
}

function acpEnsureFocusStyles(doc) {
  if (!doc || !doc.head) return;
  if (doc.getElementById("acp-focus-mode-styles")) return;
  var st = doc.createElement("style");
  st.id = "acp-focus-mode-styles";
  st.textContent = '[data-acp-focus-hidden="1"] { display: none !important; }';
  doc.head.appendChild(st);
}

function acpClearSectionFocus() {
  acpFocusedSectionId = null;
  var banner = document.getElementById("acp-section-focus-banner");
  if (banner) banner.style.display = "none";
  var titleEl = document.getElementById("acp-focus-banner-title");
  if (titleEl) titleEl.textContent = "";
  var iframe = document.getElementById("acp-widget-viewport");
  if (!iframe) return;
  try {
    var doc = iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document);
    if (!doc) return;
    var hiddenEls = doc.querySelectorAll('[data-acp-focus-hidden="1"]');
    for (var i = 0; i < hiddenEls.length; i++) {
      hiddenEls[i].removeAttribute("data-acp-focus-hidden");
    }
  } catch (_) {}
}

function acpFocusSectionInViewport(secId) {
  if (!secId) return;
  if (acpSectionsModalOpen && !acpConfirmDiscardPendingOrder("nur diesen Abschnitt im Simulator anzuzeigen")) return;
  if (acpSectionsModalOpen) {
    acpCloseSectionsModal({ skipConfirm: true, skipRollback: true });
  }
  var iframe = document.getElementById("acp-widget-viewport");
  if (!iframe) return;
  try {
    var doc = iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document);
    if (!doc || !doc.body) return;
    var targetEl = acpFindSectionElementInDoc(doc, secId);
    if (!targetEl) return;
    acpEnsureFocusStyles(doc);
    var topNodes = acpCollectTopLevelSectionNodes(doc);
    for (var i = 0; i < topNodes.length; i++) {
      var n = topNodes[i];
      if (n === targetEl || (n.contains && n.contains(targetEl)) || (targetEl.contains && targetEl.contains(n))) {
        n.removeAttribute("data-acp-focus-hidden");
      } else {
        n.setAttribute("data-acp-focus-hidden", "1");
      }
    }
    var targetHiddenDescendants = targetEl.querySelectorAll('[data-acp-focus-hidden="1"]');
    for (var d = 0; d < targetHiddenDescendants.length; d++) {
      targetHiddenDescendants[d].removeAttribute("data-acp-focus-hidden");
    }
    acpFocusedSectionId = secId;
    var secObj = (acpScannedSections || []).find(function(s) { return s.id === secId; });
    var label = (secObj && secObj.title) ? secObj.title : (targetEl.getAttribute("data-section-label") || secId);
    var titleEl = document.getElementById("acp-focus-banner-title");
    if (titleEl) titleEl.textContent = label;
    var banner = document.getElementById("acp-section-focus-banner");
    if (banner) banner.style.display = "flex";
    if (iframe.contentWindow && typeof iframe.contentWindow.scrollTo === "function") {
      iframe.contentWindow.scrollTo(0, 0);
    }
    if (typeof acpRefreshUnitToolbarPosition === "function") {
      acpRefreshUnitToolbarPosition(doc);
    }
  } catch (e) {
    console.warn("[FastSite Studio] Sektions-Fokus fehlgeschlagen:", e);
  }
}

function acpCollectUsedDocIdentifiers(doc) {
  var slots = new Set();
  var ids = new Set();
  if (!doc || !doc.querySelectorAll) return { slots: slots, ids: ids };
  var slotEls = doc.querySelectorAll("[data-slot]");
  for (var i = 0; i < slotEls.length; i++) {
    var s = String(slotEls[i].getAttribute("data-slot") || "").trim().toLowerCase();
    if (s) slots.add(s);
  }
  var idEls = doc.querySelectorAll("[id], [data-section]");
  for (var j = 0; j < idEls.length; j++) {
    var idV = String(idEls[j].getAttribute("id") || "").trim().toLowerCase();
    var dsV = String(idEls[j].getAttribute("data-section") || "").trim().toLowerCase();
    if (idV) ids.add(idV);
    if (dsV) ids.add(dsV);
  }
  return { slots: slots, ids: ids };
}

function acpNextUniqueSlugValue(rawVal, fallbackPrefix, usedSetLower, maxLen) {
  var limit = maxLen || 64;
  var clean = String(rawVal || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
  if (!clean) clean = fallbackPrefix || "element";
  var base = clean.slice(0, Math.max(8, limit - 12));
  var candidate = base + "-kopie";
  var num = 2;
  while (usedSetLower.has(candidate) || (typeof ACP_FIXED_SECTION_IDS !== "undefined" && ACP_FIXED_SECTION_IDS[candidate])) {
    var sfx = "-kopie-" + num;
    candidate = base.slice(0, Math.max(4, limit - sfx.length)) + sfx;
    num++;
  }
  usedSetLower.add(candidate);
  return candidate;
}

function acpMakeCloneUniqueAttributes(cloneEl, existingSlotSet, existingIdSet, opts) {
  if (!cloneEl) return cloneEl;
  var options = opts || {};
  var usedSlots = existingSlotSet instanceof Set ? existingSlotSet : new Set();
  var usedIds = existingIdSet instanceof Set ? existingIdSet : new Set();
  var idMap = {};
  var idNodes = [];
  if (cloneEl.hasAttribute && cloneEl.hasAttribute("id")) idNodes.push(cloneEl);
  var descIds = cloneEl.querySelectorAll ? cloneEl.querySelectorAll("[id]") : [];
  for (var i = 0; i < descIds.length; i++) idNodes.push(descIds[i]);
  for (var k = 0; k < idNodes.length; k++) {
    var node = idNodes[k];
    var oldId = String(node.getAttribute("id") || "").trim();
    if (!oldId) continue;
    var nextId = acpNextUniqueSlugValue(oldId, "el", usedIds, 64);
    idMap[oldId] = nextId;
    node.setAttribute("id", nextId);
  }
  var idRefAttrs = ["for", "aria-labelledby", "aria-describedby", "aria-controls"];
  for (var r = 0; r < idRefAttrs.length; r++) {
    var attr = idRefAttrs[r];
    var refEls = cloneEl.querySelectorAll ? cloneEl.querySelectorAll("[" + attr + "]") : [];
    for (var reIdx = 0; reIdx < refEls.length; reIdx++) {
      var tokRaw = String(refEls[reIdx].getAttribute(attr) || "").trim();
      if (!tokRaw) continue;
      var parts = tokRaw.split(/\s+/);
      var changed = false;
      for (var pIdx = 0; pIdx < parts.length; pIdx++) {
        if (idMap[parts[pIdx]]) {
          parts[pIdx] = idMap[parts[pIdx]];
          changed = true;
        }
      }
      if (changed) refEls[reIdx].setAttribute(attr, parts.join(" "));
    }
  }
  var hashLinks = cloneEl.querySelectorAll ? cloneEl.querySelectorAll('a[href^="#"]') : [];
  for (var hIdx = 0; hIdx < hashLinks.length; hIdx++) {
    var hVal = String(hashLinks[hIdx].getAttribute("href") || "");
    var targetKey = hVal.slice(1);
    if (targetKey && idMap[targetKey]) {
      hashLinks[hIdx].setAttribute("href", "#" + idMap[targetKey]);
    }
  }

  var slotNodes = [];
  if (cloneEl.hasAttribute && cloneEl.hasAttribute("data-slot")) slotNodes.push(cloneEl);
  var descSlots = cloneEl.querySelectorAll ? cloneEl.querySelectorAll("[data-slot]") : [];
  for (var sIdx = 0; sIdx < descSlots.length; sIdx++) slotNodes.push(descSlots[sIdx]);
  for (var sn = 0; sn < slotNodes.length; sn++) {
    var oldSlot = String(slotNodes[sn].getAttribute("data-slot") || "").trim();
    var nextSlot = acpNextUniqueSlugValue(oldSlot || "slot", "slot", usedSlots, 72);
    slotNodes[sn].setAttribute("data-slot", nextSlot);
  }

  if (options.assignMissingImgSlots) {
    var prefix = String(options.slotPrefix || "sektion").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "") || "sektion";
    var imgs = cloneEl.querySelectorAll ? cloneEl.querySelectorAll("img") : [];
    var imgNum = 1;
    for (var ii = 0; ii < imgs.length; ii++) {
      var curSlot = String(imgs[ii].getAttribute("data-slot") || "").trim();
      if (!curSlot) {
        var newImgSlot = prefix + "-img-" + imgNum;
        while (usedSlots.has(newImgSlot.toLowerCase())) {
          imgNum++;
          newImgSlot = prefix + "-img-" + imgNum;
        }
        usedSlots.add(newImgSlot.toLowerCase());
        imgs[ii].setAttribute("data-slot", newImgSlot);
        imgNum++;
      }
    }
  }

  if (options.downgradeH1 && cloneEl.querySelectorAll && cloneEl.ownerDocument) {
    var h1List = cloneEl.querySelectorAll("h1");
    for (var hi = 0; hi < h1List.length; hi++) {
      var h1El = h1List[hi];
      var h2El = cloneEl.ownerDocument.createElement("h2");
      for (var ha = 0; ha < h1El.attributes.length; ha++) {
        var at = h1El.attributes[ha];
        h2El.setAttribute(at.name, at.value);
      }
      while (h1El.firstChild) h2El.appendChild(h1El.firstChild);
      if (h1El.parentNode) h1El.parentNode.replaceChild(h2El, h1El);
    }
  }
  return cloneEl;
}

function acpDuplicateSection(secId) {
  if (!secId || acpIsLightMode() || acpDuplicatingSectionInFlight) return;
  if (typeof acpConfirmDiscardPendingSectionsChanges === "function" && !acpConfirmDiscardPendingSectionsChanges("eine Sektion zu duplizieren")) return;
  var hasInlinePending = (typeof acpDirtySections !== "undefined" && acpDirtySections.size > 0) ||
    (typeof acpHasPendingInlineLinkEdit === "function" && acpHasPendingInlineLinkEdit());
  if (hasInlinePending) {
    if (!window.confirm("Du hast noch ungesicherte Änderungen im Direkt-Editor. Wenn du die Sektion jetzt duplizierst, wird die Vorschau neu geladen. Jetzt fortfahren?")) {
      return;
    }
  }
  var secMeta = (acpScannedSections || []).find(function(s) { return s.id === secId; });
  if (!secMeta || !secMeta.isMovable || ACP_FIXED_SECTION_IDS[String(secId || "").toLowerCase()]) {
    acpShowToast("<strong>Hinweis:</strong> Diese Struktur-Sektion kann nicht dupliziert werden.");
    return;
  }
  var iframe = document.getElementById("acp-widget-viewport");
  if (!iframe) return;
  var doc = null;
  try { doc = iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document); } catch (_) {}
  if (!doc) return;
  var secEl = acpFindSectionElementInDoc(doc, secId);
  if (!secEl) {
    acpShowToast("<strong>Fehler:</strong> Quell-Sektion wurde im Simulator nicht gefunden.");
    return;
  }
  var clientSlug = acpResolveActiveClientSlug();
  var targetFile = acpGetActualIframeFile(iframe) || "index.html";
  if (!clientSlug) {
    acpShowToast("<strong>Fehler:</strong> Mandanten-Kennung fehlt.");
    return;
  }

  try { if (typeof doc._acpDeselectImage === "function") doc._acpDeselectImage(); } catch (_) {}
  try { if (typeof acpDeselectInlineLink === "function") acpDeselectInlineLink(); } catch (_) {}

  var used = acpCollectUsedDocIdentifiers(doc);
  for (var si = 0; si < (acpScannedSections || []).length; si++) {
    var scId = String(acpScannedSections[si].id || "").trim().toLowerCase();
    if (scId) used.ids.add(scId);
  }
  var baseSlug = String(secId || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 52) || "sektion";
  var newSecId = baseSlug + "-kopie";
  var dupNum = 2;
  while (used.ids.has(newSecId) || ACP_FIXED_SECTION_IDS[newSecId]) {
    var suffix = "-kopie-" + dupNum;
    newSecId = baseSlug.slice(0, Math.max(4, 64 - suffix.length)) + suffix;
    dupNum++;
  }
  used.ids.add(newSecId);

  var clone = secEl.cloneNode(true);
  acpStripAllEditorArtifactsFromNode(clone);
  if (typeof acpStripReviewUiFromClone === "function") acpStripReviewUiFromClone(clone);
  acpMakeCloneUniqueAttributes(clone, used.slots, used.ids, {
    assignMissingImgSlots: true,
    downgradeH1: true,
    slotPrefix: newSecId
  });
  clone.setAttribute("id", newSecId);
  clone.setAttribute("data-section", newSecId);
  if (clone.hasAttribute("data-section-id")) clone.setAttribute("data-section-id", newSecId);
  var origLabel = String(clone.getAttribute("data-section-label") || "").trim();
  if (origLabel && origLabel.slice(-8) !== " (Kopie)") {
    clone.setAttribute("data-section-label", origLabel + " (Kopie)");
  }

  var reqLoadGen = acpCurrentPageLoadGen;
  acpDuplicatingSectionInFlight = true;
  acpSetSectionMutationButtonsDisabled(true);
  var ctrl = typeof AbortController === "function" ? new AbortController() : null;
  var abortTimer = ctrl ? setTimeout(function() { try { ctrl.abort(); } catch (_) {} }, 30000) : null;

  fetch("/api/publish-career/replace-section", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: ctrl ? ctrl.signal : undefined,
    body: JSON.stringify({
      client: clientSlug,
      file: targetFile,
      section_id: newSecId,
      insert_after: secId,
      content: clone.outerHTML,
      edit_source: "duplicate_section"
    })
  })
  .then(function(res) {
    return res.json().catch(function() { return {}; }).then(function(data) {
      if (!res.ok || !data.ok) {
        throw new Error(data.error || ("HTTP " + res.status));
      }
      return data;
    });
  })
  .then(function() {
    if (reqLoadGen !== acpCurrentPageLoadGen) return;
    acpDirtySections.clear();
    acpUnitEditedSections.clear();
    acpPendingFocusAfterLoad = { targetFile: targetFile, secId: newSecId, scrollOnly: true };
    if (acpSectionsModalOpen) {
      acpCloseSectionsModal({ skipConfirm: true, skipRollback: true });
    }
    acpShowToast("<strong>Sektion dupliziert!</strong><br><small>Kopie <code>#" + acpEscapeHtml(newSecId) + "</code> wird im Simulator geladen...</small>", 4500);
    if (typeof acpAutoSyncViewport === "function") {
      acpAutoSyncViewport(targetFile, newSecId, activeJobId);
    }
  })
  .catch(function(err) {
    acpShowToast("<strong>Sektion konnte nicht dupliziert werden:</strong> " + acpEscapeHtml((err && err.message) || "Unbekannter Fehler"), 6000);
  })
  .finally(function() {
    if (abortTimer) clearTimeout(abortTimer);
    acpDuplicatingSectionInFlight = false;
    acpSetSectionMutationButtonsDisabled(false);
  });
}

function acpCleanSectionElementForExport(secEl, secId, opts) {
  if (!secEl) return "";
  var clone = secEl.cloneNode(true);
  acpStripAllEditorArtifactsFromNode(clone, opts);

  // Browser-Extension-Müll (Monica, Grammarly, LanguageTool, LastPass) deterministisch strippen
  var extNodes = clone.querySelectorAll('[id^="monica-"], [class*="monica-"], grammarly-desktop-integration, grammarly-extension, [data-grammarly-shadow-root], lt-mirror, lt-highlighter, [id^="lastpass-"], [data-lastpass-icon-root]');
  for (var eIdx = 0; eIdx < extNodes.length; eIdx++) {
    if (extNodes[eIdx] && extNodes[eIdx].parentNode) extNodes[eIdx].parentNode.removeChild(extNodes[eIdx]);
  }
  var allNodes = clone.querySelectorAll("*");
  for (var nIdx = 0; nIdx < allNodes.length; nIdx++) {
    var attrs = Array.from(allNodes[nIdx].attributes || []);
    for (var aIdx = 0; aIdx < attrs.length; aIdx++) {
      var aName = (attrs[aIdx].name || "").toLowerCase();
      if (aName.indexOf("data-listener-added_") === 0 || aName.indexOf("data-gramm") === 0 || aName.indexOf("data-lt-") === 0 || aName === "spellcheck") {
        allNodes[nIdx].removeAttribute(attrs[aIdx].name);
      }
    }
  }

  // Alle <a>-Links im gesamten Clone synchronisieren (respektiert data-wp-href-locked / data-acp-href-explicit dauerhaft)
  var allLinks = clone.querySelectorAll("a[href]");
  for (var lIdx = 0; lIdx < allLinks.length; lIdx++) {
    var aEl = allLinks[lIdx];
    aEl.classList.remove("acp-link-selected");
    var isLockedHref = aEl.getAttribute("data-wp-href-locked") === "true" || aEl.getAttribute("data-acp-href-explicit") === "1";
    if (isLockedHref) {
      continue;
    }
    var hrefVal = (aEl.getAttribute("href") || "").trim();
    var txtVal = (aEl.textContent || "").trim();
    if (hrefVal.indexOf("tel:") === 0) {
      var cleanTel = txtVal.replace(/[^+0-9]/g, "");
      if (cleanTel.length >= 7) aEl.setAttribute("href", "tel:" + cleanTel);
    } else if ((hrefVal.indexOf("mailto:") === 0 || /mail\.google\.com\/mail\//i.test(hrefVal)) && txtVal.indexOf("@") !== -1) {
      var mailMatch = txtVal.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
      if (mailMatch) {
        aEl.setAttribute("href", "mailto:" + mailMatch[0]);
        if (/mail\.google\.com\/mail\//i.test(hrefVal)) aEl.removeAttribute("target");
      }
    }
  }

  // Team-Porträt alt-Attribut mit geänderter Karten-Überschrift (Name) synchron halten
  var teamPortraits = clone.querySelectorAll("img.team-portrait");
  for (var tpIdx = 0; tpIdx < teamPortraits.length; tpIdx++) {
    var tpImg = teamPortraits[tpIdx];
    var tpCard = tpImg.closest("article, .card, .team-card, .member-card, div");
    var tpHeading = tpCard ? tpCard.querySelector("h2, h3, h4") : null;
    if (tpHeading) {
      var tpName = (tpHeading.textContent || "").trim();
      var tpAlt = (tpImg.getAttribute("alt") || "").trim();
      if (tpName && tpAlt && tpAlt.toLowerCase().indexOf(tpName.toLowerCase()) === -1) {
        var tpRole = tpCard.querySelector(".team-role, .member-role, .role");
        var roleTxt = tpRole ? (tpRole.textContent || "").trim() : "";
        tpImg.setAttribute("alt", roleTxt ? (tpName + " – " + roleTxt) : tpName);
      }
    }
  }

  var editables = clone.querySelectorAll("[contenteditable]");
  for (var i = 0; i < editables.length; i++) {
    editables[i].removeAttribute("contenteditable");
    editables[i].removeAttribute("data-acp-editable");
  }
  var extraEditables = clone.querySelectorAll("[data-acp-editable]");
  for (var j = 0; j < extraEditables.length; j++) {
    extraEditables[j].removeAttribute("data-acp-editable");
  }
  var imgs = clone.querySelectorAll("img");
  for (var k = 0; k < imgs.length; k++) {
    var persistSrc = imgs[k].getAttribute("data-acp-persist-src");
    if (persistSrc) {
      imgs[k].setAttribute("src", persistSrc);
      imgs[k].removeAttribute("data-acp-persist-src");
    } else if ((imgs[k].getAttribute("src") || "").indexOf("blob:") === 0) {
      var origSrc = imgs[k].getAttribute("data-original-src") || imgs[k].getAttribute("data-acp-current-src") || "";
      if (origSrc) imgs[k].setAttribute("src", origSrc);
    }
    imgs[k].removeAttribute("data-acp-image");
    imgs[k].removeAttribute("data-acp-current-src");
    imgs[k].classList.remove("acp-img-selected", "acp-img-warn-quality", "acp-img-low-quality");
  }
  var phBoxes = clone.querySelectorAll("[data-acp-placeholder-box], .acp-placeholder-selected");
  for (var pb = 0; pb < phBoxes.length; pb++) {
    phBoxes[pb].removeAttribute("data-acp-placeholder-box");
    phBoxes[pb].classList.remove("acp-placeholder-selected");
  }
  var overlayPasses = clone.querySelectorAll("[data-acp-overlay-pass]");
  for (var op = 0; op < overlayPasses.length; op++) {
    if (overlayPasses[op].style && typeof overlayPasses[op].style.removeProperty === "function") {
      overlayPasses[op].style.removeProperty("pointer-events");
    }
    overlayPasses[op].removeAttribute("data-acp-overlay-pass");
    if (overlayPasses[op].getAttribute("style") === "") {
      overlayPasses[op].removeAttribute("style");
    }
  }
  clone.classList.remove("acp-inline-dirty-section", "acp-placeholder-selected");
  clone.removeAttribute("data-acp-editable");
  clone.removeAttribute("contenteditable");
  clone.removeAttribute("data-acp-placeholder-box");
  return clone.outerHTML;
}

function acpLoadCurrentSectionCodeIntoModal() {
  var textarea = document.getElementById("acp-replace-code-input");
  var status = document.getElementById("acp-replace-airbag-status");
  if (!textarea) return;
  if (acpReplaceUserEdited && textarea.value.trim().length > 0) {
    if (!confirm("Du hast im Eingabefeld bereits Text bearbeitet. Wirklich mit dem aktuellen Sektions-Code aus der Vorschau überschreiben?")) {
      return;
    }
  }
  var secId = acpActiveEditSectionId;
  var cleanCode = "";
  var iframe = document.getElementById("acp-widget-viewport");
  var doc = iframe ? (iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document)) : null;
  if (doc && secId) {
    var liveEl = acpFindSectionElementInDoc(doc, secId);
    if (liveEl) {
      cleanCode = acpCleanSectionElementForExport(liveEl, secId);
    }
  }
  if (!cleanCode && secId && Array.isArray(acpScannedSections)) {
    var scanned = acpScannedSections.find(function(s) { return s.id === secId; });
    if (scanned && scanned.outerHTML) cleanCode = scanned.outerHTML;
  }
  if (!cleanCode) {
    acpRenderAirbagStatusMessage(status, "error", "Hinweis:", "Aktueller Sektions-Code konnte nicht aus der Vorschau gelesen werden.");
    return;
  }
  textarea.value = cleanCode;
  acpReplaceUserEdited = false;
  if (status) {
    status.style.display = "none";
    status.innerHTML = "";
  }
  acpUpdateReplaceTextFeedback();
  textarea.focus();
}

function acpClearReplaceCodeInput() {
  var textarea = document.getElementById("acp-replace-code-input");
  var status = document.getElementById("acp-replace-airbag-status");
  var feedback = document.getElementById("acp-replace-live-feedback");
  var counter = document.getElementById("acp-replace-char-counter");
  if (textarea) textarea.value = "";
  acpReplaceUserEdited = false;
  if (status) {
    status.style.display = "none";
    status.innerHTML = "";
  }
  if (counter) counter.textContent = "0 Zeichen";
  if (feedback) {
    feedback.innerHTML = '<span style="color:#94a3b8;">Noch kein Inhalt eingefügt. Füge deinen Text mit Strg + V ein.</span>';
  }
  if (textarea) textarea.focus();
}

function acpOpenReplaceSectionModal(secId) {
  if (acpIsLightMode()) return;
  if (typeof acpConfirmDiscardPendingSectionsChanges === "function" && !acpConfirmDiscardPendingSectionsChanges("einen Abschnitt zu ersetzen")) return;
  acpActiveEditSectionId = secId;
  acpReplaceUserEdited = false;
  acpActiveReplacePageGen = acpCurrentPageLoadGen;
  var modal = document.getElementById("acp-replace-section-modal");
  var title = document.getElementById("acp-replace-modal-title");
  var textarea = document.getElementById("acp-replace-code-input");
  var status = document.getElementById("acp-replace-airbag-status");
  var feedback = document.getElementById("acp-replace-live-feedback");
  var counter = document.getElementById("acp-replace-char-counter");

  var targetSecObj = (acpScannedSections || []).find(function(s) { return s.id === secId; });
  var targetSecLabel = (targetSecObj && targetSecObj.title) ? targetSecObj.title : ("Abschnitt " + secId);
  if (title) {
    title.textContent = targetSecLabel + " – Inhalt oder Code einsetzen";
  }
  var targetBadge = document.getElementById("acp-replace-target-badge");
  if (targetBadge) {
    var vpEl = document.getElementById("acp-widget-viewport");
    var curTargetFile = (vpEl && typeof acpGetActualIframeFile === "function") ? acpGetActualIframeFile(vpEl) : "index.html";
    targetBadge.textContent = "Ziel-Abschnitt: " + targetSecLabel + " · Kennung: [" + secId + "] · Seite: " + curTargetFile;
    targetBadge.style.display = "block";
  }
  if (textarea) {
    textarea.value = "";
    textarea.placeholder = "Hier die Antwort oder den neuen Text aus ChatGPT / Claude einfügen (Strg + V)...";
  }
  if (status) {
    if (typeof acpDirtySections !== "undefined" && acpDirtySections && acpDirtySections.size > 0) {
      acpRenderAirbagStatusMessage(
        status,
        "warn",
        "Hinweis zu Direkt-Änderungen:",
        "Es gibt noch ungesicherte Änderungen in " + acpDirtySections.size + (acpDirtySections.size === 1 ? " Sektion." : " Sektionen.") + " Speichere sie zuerst mit «Online stellen», wenn sie beim Neuladen erhalten bleiben sollen."
      );
    } else {
      status.style.display = "none";
      status.innerHTML = "";
    }
  }
  if (counter) {
    counter.textContent = "0 Zeichen";
  }
  if (feedback) {
    feedback.innerHTML = '<span style="color:#94a3b8;">Noch kein Inhalt eingefügt. Füge deinen Text mit Strg + V ein.</span>';
  }

  if (modal) {
    modal.classList.add("is-open");
    modal.style.display = "flex";
  }
  acpUpdateBodyModalClass();

  // Fokus sofort ins Eingabefeld
  setTimeout(function() {
    if (textarea) textarea.focus();
  }, 100);
}

function acpCloseReplaceSectionModal() {
  if (acpReplaceAbortCtrl) { try { acpReplaceAbortCtrl.abort(); } catch(_) {} acpReplaceAbortCtrl = null; }
  acpReplaceSectionInFlight = false;
  acpActiveEditSectionId = null;
  var modal = document.getElementById("acp-replace-section-modal");
  if (modal) {
    modal.classList.remove("is-open");
    modal.style.display = "none";
  }
  acpUpdateBodyModalClass();
}

function acpUpdateReplaceTextFeedback() {
  var textarea = document.getElementById("acp-replace-code-input");
  var feedback = document.getElementById("acp-replace-live-feedback");
  var counter = document.getElementById("acp-replace-char-counter");
  var status = document.getElementById("acp-replace-airbag-status");
  if (!textarea || !feedback) return;

  var val = textarea.value.trim();
  if (counter) {
    counter.textContent = val.length + " Zeichen";
  }

  if (!val) {
    feedback.innerHTML = '<span style="color:#94a3b8;">Noch kein Inhalt eingefügt. Füge deinen Text mit Strg + V ein.</span>';
    if (status) status.style.display = "none";
    return;
  }

  var lines = val.split("\n").length;
  var words = val.split(/\s+/).filter(Boolean).length;
  var chars = val.length;

  feedback.innerHTML =
    '<span style="display:inline-flex; align-items:center; gap:8px; color:#10b981; font-weight:700;">' +
      '<span style="font-size:16px;"></span>' +
      '<span>Text ist drin! ' + lines + ' Zeilen · ' + words + ' Wörter · ' + chars + ' Zeichen erkannt. Bereit zum Absenden!</span>' +
    '</span>';
}

function acpCollectSelectorClassesFromCssRules(ruleList, classSet) {
  if (!ruleList) return;
  for (var i = 0; i < ruleList.length; i++) {
    var rule = ruleList[i];
    if (!rule) continue;
    if (rule.selectorText) {
      var mCls;
      var clsRe = /\.([a-zA-Z_-][a-zA-Z0-9_-]*)/g;
      while ((mCls = clsRe.exec(rule.selectorText)) !== null) {
        classSet[mCls[1]] = true;
      }
    }
    if (rule.cssRules) {
      acpCollectSelectorClassesFromCssRules(rule.cssRules, classSet);
    }
  }
}

function acpExtractDefinedCssClassesFromIframe() {
  var classSet = {};
  var iframe = document.getElementById("acp-widget-viewport");
  var doc = null;
  try {
    doc = iframe ? (iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document)) : null;
  } catch (_) {}
  if (!doc) return { available: false, classSet: classSet };

  var crossOriginBlocked = false;
  if (doc.styleSheets) {
    for (var s = 0; s < doc.styleSheets.length; s++) {
      try {
        var sheet = doc.styleSheets[s];
        var rules = sheet.cssRules || sheet.rules;
        if (rules) {
          acpCollectSelectorClassesFromCssRules(rules, classSet);
        }
      } catch (secErr) {
        crossOriginBlocked = true;
      }
    }
  }
  if (crossOriginBlocked) {
    return { available: false, classSet: {} };
  }

  // Ergaenzend aus Inline-<style>-Selektor-Kopfzeilen vor '{' lesen (niemals Werte/Dateinamen)
  var styleTags = doc.querySelectorAll ? doc.querySelectorAll("style") : [];
  for (var st = 0; st < styleTags.length; st++) {
    var cssRaw = (styleTags[st].textContent || "").replace(/\/\*[\s\S]*?\*\//g, "");
    var hdrRe = /(?:^|[};])\s*([^{};@]+)\{/g;
    var hm;
    while ((hm = hdrRe.exec(cssRaw)) !== null) {
      var sel = hm[1];
      var cm;
      var cRe = /\.([a-zA-Z_-][a-zA-Z0-9_-]*)/g;
      while ((cm = cRe.exec(sel)) !== null) {
        classSet[cm[1]] = true;
      }
    }
  }

  var cnt = Object.keys(classSet).length;
  return { available: cnt >= 20, classSet: classSet };
}

function acpCollectKnownIframeImages() {
  var known = {};
  if (typeof ACP_BILDER !== "undefined" && Array.isArray(ACP_BILDER)) {
    for (var i = 0; i < ACP_BILDER.length; i++) {
      var b = ACP_BILDER[i];
      if (!b) continue;
      [b.rel_path, b.filename].forEach(function(p) {
        if (p) {
          var norm = String(p).trim().replace(/^\/+/, "").split("#")[0].split("?")[0].toLowerCase();
          if (norm) known[norm] = true;
        }
      });
    }
  }
  var iframe = document.getElementById("acp-widget-viewport");
  var doc = null;
  try {
    doc = iframe ? (iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document)) : null;
  } catch (_) {}
  if (doc && doc.querySelectorAll) {
    var imgs = doc.querySelectorAll("img[src]");
    for (var j = 0; j < imgs.length; j++) {
      var raw = imgs[j].getAttribute("src") || "";
      var n = String(raw).trim().replace(/^\/+/, "").split("#")[0].split("?")[0].toLowerCase();
      if (n && n.indexOf("data:") !== 0) known[n] = true;
    }
  }
  return { knownMap: known, hasPool: (typeof ACP_BILDER !== "undefined" && Array.isArray(ACP_BILDER) && ACP_BILDER.length > 0) };
}

function acpRunSharedSectionChecks(clean, secId, opts) {
  var mode = (opts && opts.mode) ? String(opts.mode) : "replace";
  var newPageSlug = (opts && opts.newPageSlug) ? String(opts.newPageSlug).trim().toLowerCase() : "";
  var isInlineOrDraft = (mode === "inline" || mode === "draft");
  var isNewMode = (mode === "new" || mode === "new-page");
  var secLow = String(secId || "").trim().toLowerCase();
  var isFixedLandmarkSec = (secLow === "header" || secLow === "top-bar" || secLow === "site-header" || secLow === "footer" || secLow === "site-footer");
  var issues = [];
  var primaryCode = "";
  var primaryTag = "";
  var primaryLine = 0;

  function addIssue(code, msg, tagName, lineNo) {
    if (!primaryCode) {
      primaryCode = code;
      primaryTag = tagName || "";
      primaryLine = lineNo || 0;
    }
    if (issues.indexOf(msg) === -1) issues.push(msg);
  }

  // 1. Verbotene ausfuehrbare / Dokument-Tags
  var forbiddenPat = isNewMode
    ? /<(script|iframe|object|embed|meta|base|style|link|html|head|body)(?:\s|>|$)|<!doctype/i
    : /<(script|iframe|object|embed|meta|base|style|link)(?:\s|>|$)|<!doctype|<(?:html|head|body)(?:\s|>|$)/i;
  var mTag = forbiddenPat.exec(clean);
  if (mTag) {
    var lineNo = clean.slice(0, mTag.index).split(/\r?\n/).length;
    var tagName = String(mTag[1] || "doctype").toLowerCase();
    addIssue("FORBIDDEN_TAG", "Zeile " + lineNo + ": <" + tagName + "> ist in Inhalts-Sektionen nicht erlaubt (CSS gehört nicht in das Einfüge-Feld).", tagName, lineNo);
  }

  // 1b. Event-Handler & javascript:
  var allowedHandlers = /^(?:toggleDrawer\(\)|toggleMobileMenu\(\)|closeMobileMenu\(\)|document\.getElementById\(\x27(?:mobileDrawer|mobileNavDrawer)\x27\)\.classList\.(?:toggle|remove|add)\(\x27open\x27\)|document\.getElementById\(\x27[a-zA-Z0-9_-]+\x27\)\.scrollIntoView\([\s\S]*\)|filterSparten\([\s\S]*\)|filterRatgeber\([\s\S]*\)|ceSelectAdvisor\([\s\S]*\)|gfdSetCalc\([\s\S]*\)|closeJotFormModal\(\)|toggleFaq\([\s\S]*\)|selectQuizOpt\([\s\S]*\)|selectQuizOption\([\s\S]*\)|selectJobForApply\([\s\S]*\)|setJobChoice\([\s\S]*\)|toggleJobs\(\)|handleApplySubmit\(event\)|handleJobSubmit\(event\)|handleContactSubmit\(event\)|handleHer11Submit\(event\)|handleHer11ContactSubmit\(event\)|selectContactTopic\([\s\S]*\)|syncTopicChips\([\s\S]*\)|selectRolePill\([\s\S]*\)|wp[a-zA-Z0-9_]+\([\s\S]*\)|return\s+wp[a-zA-Z0-9_]+\([\s\S]*\)|handleExpressApply\(event\)|sendeBewerbung\(event\)|submitCotraApplication\([\s\S]*\)|playInterviewVideo\(this\)|openLightbox\([\s\S]*\)|closeLightbox\(\)|toggleLightboxZoom\(event\)|event\.preventDefault\(\).*?|history\.back\(\))$/i;
  var evRegex = /\s(on[a-zA-Z]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
  var evMatch;
  while ((evMatch = evRegex.exec(clean)) !== null) {
    var evName = (evMatch[1] || "").toLowerCase();
    var evBody = (evMatch[2] || evMatch[3] || evMatch[4] || "").trim();
    var evLine = clean.slice(0, evMatch.index).split(/\r?\n/).length;
    if (evName === "onerror" || evName === "onload" || evName === "onunload" || evName.indexOf("onmouse") === 0 || evName.indexOf("onkey") === 0 || !allowedHandlers.test(evBody)) {
      addIssue("FORBIDDEN_EVENT", "Zeile " + evLine + ": Inline-JavaScript (" + evName + ") ist aus Sicherheitsgründen verboten.", evName, evLine);
    }
  }
  if (/(href|src|action|formaction)\s*=\s*["'\s]*javascript:/i.test(clean)) {
    addIssue("FORBIDDEN_EVENT", "javascript:-Links sind aus Sicherheitsgründen verboten.");
  }

  // 2. Verschachtelte <header>/<footer>-Tags in Inhalts-Sektionen
  if (!isFixedLandmarkSec || mode === "new" || mode === "new-page") {
    var lmMatch = /<(header|footer)(?:\s|>|$)/i.exec(clean);
    if (lmMatch) {
      var lmTag = String(lmMatch[1] || "").toLowerCase();
      var lmLine = clean.slice(0, lmMatch.index).split(/\r?\n/).length;
      var lmHintCtx = { classes: Object.keys((defCss && defCss.classSet) || {}) };
      addIssue("NESTED_LANDMARK_TAG", "Zeile " + lmLine + ": <" + lmTag + "> ist nur für die globale Navigation/Fusszeile reserviert – nutze stattdessen " + acpGetSafeHeaderDivHint(lmHintCtx) + ".", lmTag, lmLine);
    }
  }

  // 2b. Symmetrische Schweizer Sprach-Prüfung auf sichtbarem Text (kommentar- und attribut-sicher, inkl. inline/draft)
  var visNoComments = clean.replace(/<!--[\s\S]*?-->/g, " ");
  var visNoTags = visNoComments.replace(/<(?:[^>"']|"[^"]*"|'[^']*')*>/g, " ");
  var visDecoded = acpDecodeBasicHtmlEntities(visNoTags).replace(/\.\u2014/g, " ");
  if (visDecoded.indexOf("\u00df") !== -1) {
    addIssue("SWISS_LANG_VIOLATION", "Schweizer Sprach-Schranke: Eszett (\u00df) ist in FastSite-Texten verboten – immer 'ss' verwenden.");
  }
  if (visDecoded.indexOf("\u2014") !== -1) {
    addIssue("SWISS_LANG_VIOLATION", "Schweizer Sprach-Schranke: Langer englischer Gedankenstrich (Em-Dash) erkannt – bitte Komma, Doppelpunkt oder kurzen Bindestrich (–) nutzen.");
  }

  // 3 & 4. Medien-, Bildpfad-, SVG-, Link-, Form-, Inline-Grid- & CSS-Klassen-Checks (nicht bei inline/draft)
  if (!isInlineOrDraft) {
    var imgPool = acpCollectKnownIframeImages();
    var pagePool = acpGetKnownSitePages();
    var fakeImgHosts = ["via.placeholder.com", "placehold.co", "placeholder.com", "picsum.photos", "dummyimage.com", "unsplash.com", "pexels.com", "pixabay.com", "shutterstock.com", "istockphoto.com", "example.com", "beispiel-"];
    var fakeLinkHosts = ["beispiel-", "beispiel.", "@beispiel", "example.", "deine-domain", "ihre-domain", "musterfirma", "your-domain", "placeholder.", "test@test."];
    var seenSlots = {};
    var dupSlots = {};
    var tagRe = /<([a-zA-Z][a-zA-Z0-9:-]*)(?:\s+(?:[^>"']|"[^"]*"|'[^']*')*)?>/g;
    var tm;
    var unknownClasses = {};
    var defCss = acpExtractDefinedCssClassesFromIframe();
    var layoutTagSet = { section: true, div: true, ul: true, li: true, article: true };

    function normalizeMediaCandidate(rawVal) {
      var dec = acpDecodeBasicHtmlEntities(String(rawVal || ""));
      try { dec = decodeURIComponent(dec); } catch (_) {}
      return dec.replace(/[\u0000-\u0020]+/g, "").toLowerCase();
    }

    function checkMediaUrlValue(rawU, label) {
      var rawTrim = String(rawU || "").trim();
      if (!rawTrim) return;
      var norm = normalizeMediaCandidate(rawTrim);
      if (norm.indexOf("r0lgodlhaqab") !== -1 || norm.indexOf("data:image/svg+xml") === 0) {
        addIssue("BROKEN_OR_FAKE_IMAGE", "Unsichtbare 1x1-GIF- oder SVG-Daten-Pixel in " + label + " sind nicht erlaubt.");
        return;
      }
      if (/^(?:https?:|\/\/)/i.test(norm)) {
        addIssue("BROKEN_OR_FAKE_IMAGE", "Externe oder protokollrelative Bild-URL '" + rawTrim + "' in " + label + " ist verboten (nutze ein vorhandenes lokales Bild oder einen klickbaren FastSite-Bildplatzhalter).");
        return;
      }
      if (fakeImgHosts.some(function(h) { return norm.indexOf(h) !== -1; })) {
        addIssue("BROKEN_OR_FAKE_IMAGE", "Platzhalter-Bild-URL '" + rawTrim + "' in " + label + " ist nicht erlaubt.");
        return;
      }
      var schM = /^([a-z0-9+.-]+):/i.exec(norm);
      if (schM && schM[1] !== "data") {
        addIssue("BROKEN_OR_FAKE_IMAGE", "Unerlaubtes Bild-Schema '" + schM[1] + ":' in " + label + ".");
        return;
      }
      if (norm.indexOf("data:") !== 0 && imgPool.hasPool) {
        var np = acpDecodeBasicHtmlEntities(rawTrim);
        try { np = decodeURIComponent(np); } catch (_) {}
        np = np.replace(/^\/+/, "").split("#")[0].split("?")[0].toLowerCase();
        if (np && !imgPool.knownMap[np]) {
          addIssue("BROKEN_OR_FAKE_IMAGE", "Bildpfad '" + rawTrim + "' existiert auf dieser Website nicht – nutze ein vorhandenes Bild oder einen FastSite-Bildplatzhalter.");
        }
      }
    }

    while ((tm = tagRe.exec(clean)) !== null) {
      var tName = tm[1].toLowerCase();
      var tStr = tm[0];

      // Inline grid check (ausserhalb Platzhalter)
      if (tStr.toLowerCase().indexOf("data-acp-image-placeholder") === -1) {
        var stAttrM = /\sstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(tStr);
        if (stAttrM) {
          var stTxt = String(stAttrM[1] !== undefined ? stAttrM[1] : (stAttrM[2] || ""));
          if (/grid-template-columns\s*:/i.test(stTxt)) {
            addIssue("INLINE_FIXED_GRID", "Starr eingebettetes Inline-Grid (style=\"grid-template-columns: ...\") ist verboten – zerstört die Smartphone-Ansicht. Bitte fluide CSS-Klassen dieser Website nutzen.");
          }
          var cssUrlRe = /url\(\s*(['"]?)(.*?)\1\s*\)/gi;
          var cuM;
          while ((cuM = cssUrlRe.exec(stTxt)) !== null) {
            var cssUrlRaw = String(cuM[2] || "").trim();
            var cssUrlNorm = normalizeMediaCandidate(cssUrlRaw);
            if (/^(?:https?:|\/\/|javascript:|vbscript:|data:image\/svg\+xml)/i.test(cssUrlNorm) || fakeImgHosts.some(function(h) { return cssUrlNorm.indexOf(h) !== -1; })) {
              addIssue("BROKEN_OR_FAKE_IMAGE", "Externe oder unsichere Bild-URL '" + cssUrlRaw + "' in style=\"url(...)\" ist verboten.");
            }
          }
        }
      }

      // data-slot Sammeln
      var slotM = /\sdata-slot\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i.exec(tStr);
      var slotVal = slotM ? String(slotM[1] || slotM[2] || slotM[3] || "").trim() : "";
      if (slotVal) {
        if (seenSlots[slotVal]) dupSlots[slotVal] = true;
        seenSlots[slotVal] = true;
      }

      // srcset (img/source)
      if (tName === "img" || tName === "source") {
        var srcsetM = /\ssrcset\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(tStr);
        if (srcsetM) {
          var ssVal = String(srcsetM[1] !== undefined ? srcsetM[1] : (srcsetM[2] || ""));
          ssVal.split(/,\s+(?![^;]*;base64)/).forEach(function(cand) {
            var tok = cand.trim().split(/\s+/)[0];
            if (tok) checkMediaUrlValue(tok, "<" + tName + " srcset>");
          });
        }
      }

      if (tName === "img") {
        var srcM = /\ssrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i.exec(tStr);
        var rawSrc = srcM ? String(srcM[1] || srcM[2] || srcM[3] || "").trim() : "";
        if (!srcM || !rawSrc) {
          addIssue("BROKEN_OR_FAKE_IMAGE", "Ein <img>-Element hat keinen gültigen Bildpfad (src ist leer).");
        } else {
          checkMediaUrlValue(rawSrc, "<img src>");
        }
        if (isNewMode && !slotVal) {
          addIssue("NON_EDITABLE_MEDIA", "Ein neues <img> benötigt zwingend data-slot=\"...\", damit das Bild danach im Cockpit per Klick getauscht werden kann.");
        }
      } else if (tName === "source") {
        var sSrcM = /\ssrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i.exec(tStr);
        if (sSrcM) checkMediaUrlValue(String(sSrcM[1] || sSrcM[2] || sSrcM[3] || ""), "<source src>");
      } else if (tName === "video") {
        var postM = /\sposter\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i.exec(tStr);
        if (postM) checkMediaUrlValue(String(postM[1] || postM[2] || postM[3] || ""), "<video poster>");
      } else if (tName === "image") {
        var imgHrefM = /\s(?:xlink:)?href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i.exec(tStr);
        if (imgHrefM) checkMediaUrlValue(String(imgHrefM[1] || imgHrefM[2] || imgHrefM[3] || ""), "<image href>");
      } else if (tName === "a") {
        var hrefM = /\shref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i.exec(tStr);
        if (hrefM) {
          var rawHref = String(hrefM[1] !== undefined ? hrefM[1] : (hrefM[2] !== undefined ? hrefM[2] : (hrefM[3] || ""))).trim();
          var decHref = acpDecodeBasicHtmlEntities(rawHref);
          try { decHref = decodeURIComponent(decHref); } catch (_) {}
          decHref = decHref.trim();
          var normHref = decHref.replace(/[\u0000-\u0020]+/g, "").toLowerCase();

          if (/^(?:https?:\/\/|mailto:)/i.test(normHref) && fakeLinkHosts.some(function(h) { return normHref.indexOf(h) !== -1; })) {
            addIssue("BROKEN_OR_FAKE_LINK", "Platzhalter-Link '" + rawHref + "' ist nicht erlaubt – bitte echte Ziel-Seite oder echte Kontakt-Adresse nutzen.");
          } else if (/^\/[^/]+\.html(?:[?#]|$)/i.test(decHref)) {
            addIssue("BROKEN_OR_FAKE_LINK", "Link '" + rawHref + "' beginnt mit '/' – auf FastSite-Seiten führt das zu 404 (nutze '" + decHref.replace(/^\/+/, "") + "').");
          } else if (normHref === "" || normHref === "#") {
            var hasJsToggle = /\bonclick\s*=|\brole\s*=\s*(?:"button"|'button'|button\b)|\bdata-(?:toggle|modal|tab|action|filter|bs-toggle)\s*=/i.test(tStr);
            if (!hasJsToggle) {
              addIssue("BROKEN_OR_FAKE_LINK", "Leerer Platzhalter-Link (href=\"" + rawHref + "\") ist nicht erlaubt – bitte echte Unterseite oder #Sektions-Anker verlinken.");
            }
          } else if (!/^(?:https?:|mailto:|tel:|#|javascript:|vbscript:|data:)/i.test(normHref)) {
            var hrefPath = decHref.split("#")[0].split("?")[0].trim();
            var hrefPathLow = hrefPath.toLowerCase();
            if (/\.html$/i.test(hrefPathLow) && hrefPath.indexOf("/") === -1 && pagePool.hasPool) {
              var isSelfNew = (newPageSlug && hrefPathLow === (newPageSlug + ".html"));
              if (!pagePool.knownMap[hrefPathLow] && !isSelfNew) {
                var allowedList = pagePool.list.slice();
                if (newPageSlug && !pagePool.knownMap[newPageSlug + ".html"]) allowedList.push(newPageSlug + ".html");
                addIssue("BROKEN_OR_FAKE_LINK", "Link-Ziel '" + hrefPath + "' existiert auf dieser Website nicht (verfügbar: " + allowedList.slice(0, 12).join(", ") + ").");
              }
            }
          }
        }
      } else if (tName === "form") {
        var fActM = /\saction\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i.exec(tStr);
        var fFaM = /\sformaction\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i.exec(tStr);
        var fOnSub = /\bonsubmit\s*=\s*(?:"[^"]+"|'[^']+'|[^\s>]+)/i.test(tStr);
        var actNorm = fActM ? normalizeMediaCandidate(fActM[1] !== undefined ? fActM[1] : (fActM[2] || fActM[3] || "")) : "";
        var faNorm = fFaM ? normalizeMediaCandidate(fFaM[1] !== undefined ? fFaM[1] : (fFaM[2] || fFaM[3] || "")) : "";
        if (/^(?:https?:|\/\/)/i.test(actNorm) || actNorm.indexOf(".php") !== -1 || /^(?:https?:|\/\/)/i.test(faNorm) || faNorm.indexOf(".php") !== -1) {
          addIssue("DEAD_FORM", "Totes oder externes Formular-Ziel (<form action>) erkannt – verlinke stattdessen per Button auf die Kontaktseite.");
        } else if (!fOnSub && (actNorm === "" || actNorm === "#")) {
          addIssue("DEAD_FORM", "Totes Formular (<form> ohne gültige action oder FastSite-Handler) erkannt – verlinke stattdessen per Button auf die Kontaktseite.");
        }
      } else if (tName === "svg" && !isFixedLandmarkSec) {
        if (tStr.toLowerCase().indexOf("data-acp-image-placeholder") === -1) {
          var wM = /\swidth\s*=\s*(?:"([0-9]+(?:\.[0-9]+)?)"|'([0-9]+(?:\.[0-9]+)?)'|([0-9]+(?:\.[0-9]+)?))/i.exec(tStr);
          var hM = /\sheight\s*=\s*(?:"([0-9]+(?:\.[0-9]+)?)"|'([0-9]+(?:\.[0-9]+)?)'|([0-9]+(?:\.[0-9]+)?))/i.exec(tStr);
          var wVal = wM ? parseFloat(wM[1] || wM[2] || wM[3]) : null;
          var hVal = hM ? parseFloat(hM[1] || hM[2] || hM[3]) : null;
          var isFastsiteStoererSvg =
            /(?:^|\s)class\s*=\s*(?:"[^"]*\bwp-stoerer-seal-ring\b[^"]*"|'[^']*\bwp-stoerer-seal-ring\b[^']*')/i.test(tStr) &&
            /(?:^|\s)aria-hidden\s*=\s*(?:"true"|'true'|true(?:\s|>|$))/i.test(tStr) &&
            (wVal === null || wVal <= 140) &&
            (hVal === null || hVal <= 140);
          var isLargeSvg = false;
          if (!isFastsiteStoererSvg) {
            if (wVal !== null || hVal !== null) {
              if ((wVal !== null && wVal >= 120) || (hVal !== null && hVal >= 120)) isLargeSvg = true;
            } else {
              var vbM = /viewBox\s*=\s*["']\s*[-0-9.]+[,\s]+[-0-9.]+[,\s]+([0-9.]+)[,\s]+([0-9.]+)\s*["']/i.exec(tStr);
              if (vbM && (parseFloat(vbM[1]) >= 120 || parseFloat(vbM[2]) >= 120)) {
                isLargeSvg = true;
              }
            }
          }
          if (isLargeSvg) {
            addIssue("NON_EDITABLE_MEDIA", "Grosse SVG-Grafik (>= 120px) statt echtem Bild oder FastSite-Platzhalter erkannt (im Cockpit nicht per Klick austauschbar).");
          }
        }
      }

      if (defCss.available && layoutTagSet[tName]) {
        var clsM = /\sclass\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(tStr);
        if (clsM) {
          var clsParts = String(clsM[1] || clsM[2] || "").split(/\s+/);
          for (var cp = 0; cp < clsParts.length; cp++) {
            var cn = clsParts[cp].trim();
            if (!cn || cn.indexOf("acp-") === 0 || cn.indexOf("wp-") === 0) continue;
            if (!defCss.classSet[cn]) {
              unknownClasses[cn] = true;
            }
          }
        }
      }
    }

    var dupKeys = Object.keys(dupSlots);
    if (dupKeys.length > 0) {
      addIssue("NON_EDITABLE_MEDIA", "Doppelter data-slot (\"" + dupKeys.join("\", \"") + "\") gefunden – bitte jede Bildstelle eindeutig benennen.");
    }

    var unkList = Object.keys(unknownClasses);
    if (defCss.available && unkList.length >= 2) {
      addIssue("UNKNOWN_CSS_CLASSES", "Unbekannte CSS-Klassen dieser Website nicht bekannt (" + unkList.slice(0, 5).map(function(c) { return "." + c; }).join(", ") + ") – würden ungestylt dargestellt.");
    }
  }

  // 4b. Inhaltsverlust-Schranke (gegen abgekürzte KI-Ausgaben bei grossen Sektionen)
  if (mode === "replace" && !(opts && opts.allowContentLoss)) {
    var existingHtml = (opts && opts.existingHtml) ? String(opts.existingHtml) : "";
    if (!existingHtml && secId && typeof acpScannedSections !== "undefined" && Array.isArray(acpScannedSections)) {
      var foundExistingSec = acpScannedSections.find(function(s) { return s.id === secId; });
      if (foundExistingSec && foundExistingSec.outerHTML) existingHtml = String(foundExistingSec.outerHTML);
    }
    if (!existingHtml && secId && typeof acpFindSectionElementInDoc === "function") {
      try {
        var vpFrame = document.getElementById("acp-widget-viewport");
        var vpDoc = vpFrame ? (vpFrame.contentDocument || (vpFrame.contentWindow && vpFrame.contentWindow.document)) : null;
        var vpSecEl = vpDoc ? acpFindSectionElementInDoc(vpDoc, secId) : null;
        if (vpSecEl && vpSecEl.outerHTML) existingHtml = String(vpSecEl.outerHTML);
      } catch (_) {}
    }
    if (existingHtml) {
      var oldLocalImgs = acpExtractLocalImgSrcsFromHtml(existingHtml);
      if (oldLocalImgs.length >= 4) {
        var newLocalImgMap = {};
        var newLocalImgs = acpExtractLocalImgSrcsFromHtml(clean);
        for (var nli = 0; nli < newLocalImgs.length; nli++) newLocalImgMap[newLocalImgs[nli]] = true;
        var keptLocalCount = 0;
        for (var oli = 0; oli < oldLocalImgs.length; oli++) {
          if (newLocalImgMap[oldLocalImgs[oli]]) keptLocalCount++;
        }
        if ((oldLocalImgs.length >= 4 && keptLocalCount === 0) ||
            (oldLocalImgs.length >= 6 && (keptLocalCount / oldLocalImgs.length) < 0.25 && clean.length < existingHtml.length * 0.55)) {
          addIssue("MASSIVE_CONTENT_LOSS", "Massiver Inhaltsverlust erkannt: In der bestehenden Sektion waren " + oldLocalImgs.length + " Bilder vorhanden, im eingefügten Code bleiben nur " + keptLocalCount + " davon erhalten. Sehr wahrscheinlich hat das KI-Modell die Sektion abgekürzt und nur neue Elemente statt der kompletten Sektion ausgegeben.");
        }
      }
    }
  }

  // 5. Tag-Balancierung
  var checkTags = ["section", "header", "footer", "div", "p", "span", "a", "h1", "h2", "h3", "h4", "ul", "ol", "li"];
  for (var i = 0; i < checkTags.length; i++) {
    var tag = checkTags[i];
    var openRegex = new RegExp("<" + tag + "([\\s>])", "gi");
    var closeRegex = new RegExp("</" + tag + ">", "gi");
    var openCount = (clean.match(openRegex) || []).length;
    var closeCount = (clean.match(closeRegex) || []).length;
    if (openCount !== closeCount) {
      addIssue("TAG_MISMATCH", "Tag-Fehler bei <" + tag + ">: Wurde " + openCount + "x geöffnet, aber " + closeCount + "x geschlossen.");
    }
  }

  if (issues.length > 0) {
    return {
      ok: false,
      code: primaryCode || "AIRBAG_REJECTED",
      tagName: primaryTag,
      lineNumber: primaryLine,
      issues: issues,
      error: issues[0],
      mode: mode,
      newPageSlug: newPageSlug
    };
  }
  return { ok: true, html: clean, mode: mode, newPageSlug: newPageSlug };
}

function acpNormalizeAndValidateSection(rawInput, secId, opts) {
  if (!rawInput || !rawInput.trim()) {
    return { ok: false, error: "Das Textfeld ist noch leer. Bitte füge zuerst den Text oder Code ein." };
  }

  var clean = rawInput.trim();
  var mode = (opts && opts.mode) ? String(opts.mode) : "replace";

  // 1. Markdown-Codefences & LLM-Begleittext extrahieren (OHNE vorangestelltes <style>/<script> still abzuschneiden!)
  var fenceMatch = clean.match(/```(?:html|xml)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1].trim()) {
    clean = fenceMatch[1].trim();
  } else {
    var tagStart = clean.search(/<(section|div|header|footer)\b/i);
    if (tagStart > 0) {
      var prefixTxt = clean.slice(0, tagStart);
      if (!/<(script|style|iframe|object|embed|meta|base|link|!doctype|html|head|body)\b/i.test(prefixTxt)) {
        var allCloses = clean.match(/<\/(section|div|header|footer)>/gi);
        if (allCloses && allCloses.length > 0) {
          var lastCloseTag = allCloses[allCloses.length - 1];
          var lastCloseIdx = clean.lastIndexOf(lastCloseTag);
          if (lastCloseIdx > tagStart) {
            clean = clean.substring(tagStart, lastCloseIdx + lastCloseTag.length).trim();
          }
        }
      }
    }
  }

  clean = clean.replace(/^(?:html|xml)\s*\n?/i, "").trim();

  // 1b. Destruktive Inline-Grid-Styles nur bei inline/draft neutralisieren (replace/new melden INLINE_FIXED_GRID)
  if (mode === "inline" || mode === "draft") {
    clean = clean.replace(/(class=["'][^"']*(?:service-cards|teaser-grid|blog-grid|benefits-grid|value-cards|team-grid|jobs-grid)[^"']*["'][^>]*?)style="([^"]*)"/gi, function(match, pre, styleContent) {
      var newStyle = styleContent
        .replace(/display\s*:\s*grid\s*;?/gi, "")
        .replace(/grid-template-columns\s*:\s*[^;]+;?/gi, "")
        .replace(/width\s*:\s*100%\s*;?/gi, "")
        .replace(/gap\s*:\s*[^;]+;?/gi, "")
        .trim();
      if (!newStyle || newStyle === ";") return pre.trim();
      return pre + 'style="' + newStyle + '"';
    });
  }

  // 2. Sektions-Erkennung (strikt Root-Tag), Single-Root-Schranke & Auto-Wrapper für reinen Text
  var detectedSecId = null;
  var detectedDataSec = "";
  var detectedRootId = "";
  var autoSyncedSectionId = null;
  var preRootsInfo = acpInspectTopLevelHtmlRoots(clean);
  if (preRootsInfo && preRootsInfo.roots && preRootsInfo.roots.length === 1) {
    var preRootAttrs = acpExtractRootSectionAttrs(preRootsInfo.roots[0].rawOpen);
    detectedDataSec = preRootAttrs.dataSection;
    detectedRootId = preRootAttrs.id;
    detectedSecId = detectedDataSec || detectedRootId || null;
  } else {
    var mDataSecFallback = clean.match(/data-section=["']([^"']+)["']/i);
    if (mDataSecFallback && mDataSecFallback[1]) detectedSecId = mDataSecFallback[1];
  }

  var hasAnyHtmlTag = /<[a-z][\s\S]*>/i.test(clean);
  var hasForbiddenTopTag = /<(?:script|style|iframe|object|embed|meta|base|link|!doctype|html|head|body)(?:\s|>|$)/i.test(clean);

  if (!hasAnyHtmlTag) {
    var paragraphs = clean.split(/\n\s*\n/).map(function(p) {
      return '    <p class="section-desc">' + acpEscapeHtml(p.trim()).replace(/\n/g, '<br>') + '</p>';
    }).join('\n');
    clean = '<section class="section-wrap" id="' + secId + '" data-section="' + secId + '">\n  <div class="section-inner">\n' + paragraphs + '\n  </div>\n</section>';
  } else if (!hasForbiddenTopTag) {
    var rootInfo = acpInspectTopLevelHtmlRoots(clean);
    var roots = rootInfo.roots || [];

    if (mode === "replace" || mode === "new") {
      if (roots.length > 1) {
        var tagPreview = roots.slice(0, 4).map(function(r) { return "<" + r.tag + ">"; }).join(", ");
        var secHint = secId ? (' id="' + secId + '" data-section="' + secId + '"') : "";
        var multiMsg = "Mehrere einzelne HTML-Blöcke ohne gemeinsame Sektions-Hülle erkannt (" + roots.length + " Elemente: " + tagPreview + "). Eine Sektion muss zwingend in genau einem umschliessenden <section" + secHint + ">...</section>-Block geliefert werden.";
        return {
          ok: false,
          code: "MULTI_ROOT_FRAGMENT",
          issues: [multiMsg],
          error: multiMsg,
          mode: mode,
          detectedSecId: detectedSecId
        };
      }
      if (roots.length === 1) {
        var expectedTag = (opts && opts.expectedRootTag) ? String(opts.expectedRootTag).trim().toLowerCase() : "";
        if (!expectedTag && mode === "new") {
          expectedTag = "section";
        } else if (!expectedTag && mode === "replace" && secId) {
          if (typeof acpScannedSections !== "undefined" && Array.isArray(acpScannedSections)) {
            var scannedMatch = acpScannedSections.find(function(s) { return s.id === secId; });
            if (scannedMatch && scannedMatch.tag) expectedTag = String(scannedMatch.tag).toLowerCase();
          }
          if (!expectedTag && typeof acpFindSectionElementInDoc === "function") {
            try {
              var vpFr = document.getElementById("acp-widget-viewport");
              var vpDc = vpFr ? (vpFr.contentDocument || (vpFr.contentWindow && vpFr.contentWindow.document)) : null;
              var vpEl = vpDc ? acpFindSectionElementInDoc(vpDc, secId) : null;
              if (vpEl && vpEl.tagName) expectedTag = vpEl.tagName.toLowerCase();
            } catch (_) {}
          }
        }
        if ((expectedTag === "section" || expectedTag === "header" || expectedTag === "footer") && roots[0].tag !== expectedTag) {
          var secHintWrap = secId ? (' id="' + secId + '" data-section="' + secId + '"') : "";
          var wrapMsg = "Die bestehende Sektion ist ein <" + expectedTag + ">-Block, der eingefügte Code beginnt jedoch mit <" + roots[0].tag + ">. Bitte den vollständigen <" + expectedTag + secHintWrap + ">...</" + expectedTag + ">-Block inklusive aller bestehenden Inhalte zurückgeben.";
          return {
            ok: false,
            code: "MISSING_SECTION_WRAPPER",
            issues: [wrapMsg],
            error: wrapMsg,
            mode: mode,
            detectedSecId: detectedSecId
          };
        }
        if (mode === "replace" && secId) {
          var targetLow = String(secId).trim().toLowerCase();
          var rAttrs = acpExtractRootSectionAttrs(roots[0].rawOpen);
          var rDs = rAttrs.dataSection;
          var rId = rAttrs.id;
          var knownMap = {};
          if (opts && Array.isArray(opts.knownSectionIds)) {
            for (var ki = 0; ki < opts.knownSectionIds.length; ki++) {
              var kItem = String(opts.knownSectionIds[ki] || "").trim().toLowerCase();
              if (kItem) knownMap[kItem] = true;
            }
          } else if (typeof acpScannedSections !== "undefined" && Array.isArray(acpScannedSections) && acpScannedSections.length > 0) {
            for (var si = 0; si < acpScannedSections.length; si++) {
              var sObj = acpScannedSections[si];
              if (sObj && sObj.id) knownMap[String(sObj.id).trim().toLowerCase()] = true;
            }
          } else if (typeof acpCollectTopLevelSectionNodes === "function") {
            try {
              var kFrame = document.getElementById("acp-widget-viewport");
              var kDoc = kFrame ? (kFrame.contentDocument || (kFrame.contentWindow && kFrame.contentWindow.document)) : null;
              if (kDoc) {
                var kNodes = acpCollectTopLevelSectionNodes(kDoc);
                for (var kn = 0; kn < kNodes.length; kn++) {
                  var kid = String(kNodes[kn].getAttribute("data-section") || kNodes[kn].id || "").trim().toLowerCase();
                  if (kid) knownMap[kid] = true;
                }
              }
            } catch (_) {}
          }
          var foreignId = "";
          if (rDs && rDs.toLowerCase() !== targetLow && knownMap[rDs.toLowerCase()]) foreignId = rDs;
          else if (rId && rId.toLowerCase() !== targetLow && knownMap[rId.toLowerCase()]) foreignId = rId;
          if (foreignId) {
            var wrongMsg = "Falsche Ziel-Sektion erkannt: Der eingefügte Code gehört zum Abschnitt [" + foreignId + "], du bearbeitest aber gerade [" + secId + "]. Bitte schliesse das Fenster und öffne den richtigen Abschnitt – oder korrigiere das Einfüge-Feld.";
            return {
              ok: false,
              code: "WRONG_TARGET_SECTION",
              issues: [wrongMsg],
              error: wrongMsg,
              mode: mode,
              detectedSecId: foreignId
            };
          }
          var origHadMatchingId = false;
          if (opts && typeof opts.origHadMatchingId === "boolean") {
            origHadMatchingId = opts.origHadMatchingId;
          } else if (typeof acpFindSectionElementInDoc === "function") {
            try {
              var oFr = document.getElementById("acp-widget-viewport");
              var oDc = oFr ? (oFr.contentDocument || (oFr.contentWindow && oFr.contentWindow.document)) : null;
              var oEl = oDc ? acpFindSectionElementInDoc(oDc, secId) : null;
              if (oEl && oEl.id && String(oEl.id).trim().toLowerCase() === targetLow) origHadMatchingId = true;
            } catch (_) {}
          }
          var mismatchDs = Boolean(rDs && rDs.toLowerCase() !== targetLow);
          var mismatchId = Boolean(rId && rId.toLowerCase() !== targetLow);
          if (mismatchDs || mismatchId) {
            autoSyncedSectionId = mismatchDs ? rDs : rId;
            clean = acpSyncRootSectionIdentity(clean, secId, origHadMatchingId);
          } else if (!/\bdata-section\s*=/i.test(roots[0].rawOpen)) {
            clean = acpSyncRootSectionIdentity(clean, secId, origHadMatchingId);
          }
        } else if (!/\bdata-section\s*=/i.test(roots[0].rawOpen)) {
          clean = clean.replace(/^<([a-zA-Z][a-zA-Z0-9:-]*)\b/i, '<$1 data-section="' + (detectedSecId || secId) + '"');
        }
      } else {
        clean = '<section class="section-wrap" id="' + secId + '" data-section="' + secId + '">\n  <div class="section-inner">\n' + clean + '\n  </div>\n</section>';
      }
    } else {
      var isSingleInlineRoot = roots.length === 1 && /^(section|header|footer|div)$/i.test(roots[0].tag);
      if (!isSingleInlineRoot) {
        clean = '<section class="section-wrap" id="' + secId + '" data-section="' + secId + '">\n  <div class="section-inner">\n' + clean + '\n  </div>\n</section>';
      } else if (!/\bdata-section\s*=/i.test(roots[0].rawOpen)) {
        clean = clean.replace(/^<([a-zA-Z][a-zA-Z0-9:-]*)\b/i, '<$1 data-section="' + (detectedSecId || secId) + '"');
      }
    }
  }

  var checkRes = acpRunSharedSectionChecks(clean, secId, {
    mode: mode,
    existingHtml: (opts && opts.existingHtml) ? opts.existingHtml : "",
    allowContentLoss: !!(opts && opts.allowContentLoss)
  });
  if (!checkRes.ok) {
    checkRes.detectedSecId = detectedSecId;
    return checkRes;
  }
  return { ok: true, html: checkRes.html, detectedSecId: (mode === "replace" && secId ? secId : detectedSecId), autoSyncedSectionId: autoSyncedSectionId };
}

function acpSubmitReplaceSection(submitOpts) {
  if (acpIsLightMode()) return;
  if (acpReplaceSectionInFlight) return;
  var allowLossOverride = !!(submitOpts && submitOpts.allowContentLoss);

  var textarea = document.getElementById("acp-replace-code-input");
  var status = document.getElementById("acp-replace-airbag-status");
  var applyBtn = document.getElementById("acp-btn-apply-replace");
  if (!acpActiveEditSectionId || !String(acpActiveEditSectionId).trim()) {
    acpRenderAirbagStatusMessage(status, "error", "Ziel-Abschnitt fehlt:", "Bitte das Fenster schliessen und den gewünschten Abschnitt erneut öffnen.");
    return;
  }
  if (!textarea || !textarea.value || !textarea.value.trim()) {
    acpRenderAirbagStatusMessage(status, "error", "Bitte zuerst Text einfügen:", "Das Feld ist noch leer.");
    return;
  }

  var clientSlug = acpResolveActiveClientSlug();
  if (!clientSlug) {
    acpRenderAirbagStatusMessage(status, "error", "Sicherheits-Sperre:", "Mandanten-Kennung ungültig oder nicht geladen – Speichern aus Sicherheitsgründen blockiert.");
    return;
  }

  if (acpActiveReplacePageGen && acpActiveReplacePageGen !== acpCurrentPageLoadGen) {
    acpRenderAirbagStatusMessage(status, "error", "Seitenwechsel erkannt:", "Die Seite im Simulator wurde inzwischen gewechselt. Bitte schliesse das Modal und öffne es auf der aktuellen Seite neu.");
    return;
  }

  var lockedTargetSecId = String(acpActiveEditSectionId).trim();
  var lockedSecObj = (acpScannedSections || []).find(function(s) { return s.id === lockedTargetSecId; });
  var lockedExpectedRootTag = (lockedSecObj && lockedSecObj.tag) ? String(lockedSecObj.tag).toLowerCase() : "";
  var replaceUiOpts = acpMakeAirbagModalUiOpts("replace", textarea, status, {
    secId: lockedTargetSecId,
    expectedRootTag: lockedExpectedRootTag,
    isBusy: function() { return Boolean(acpReplaceSectionInFlight); },
    isStale: function() { return Boolean(acpActiveReplacePageGen && acpActiveReplacePageGen !== acpCurrentPageLoadGen); },
    afterApply: function() {
      acpReplaceUserEdited = true;
      if (typeof acpUpdateReplaceTextFeedback === "function") acpUpdateReplaceTextFeedback();
    },
    validateFn: function(v) { return acpNormalizeAndValidateSection(v, acpActiveEditSectionId, { mode: "replace", allowContentLoss: allowLossOverride }); },
    onForceContentLoss: function() {
      if (typeof window.confirm === "function" && !window.confirm("Möchten Sie die bestehende Sektion wirklich fast vollständig durch diesen kürzeren Inhalt ersetzen?")) {
        return;
      }
      acpSubmitReplaceSection({ allowContentLoss: true });
    }
  });
  var validation = acpNormalizeAndValidateSection(textarea.value, acpActiveEditSectionId, { mode: "replace", allowContentLoss: allowLossOverride });
  if (!validation.ok) {
    acpRenderAirbagStatusMessage(status, "error", "Airbag-Schranke:", validation.error, validation, null, replaceUiOpts);
    return;
  }

  var targetSecId = lockedTargetSecId;

  var iframe = document.getElementById("acp-widget-viewport");
  var targetFile = iframe ? acpGetActualIframeFile(iframe) : "index.html";
  var reqGen = acpCurrentPageLoadGen;
  var hashKey = targetFile + "::" + targetSecId;

  acpReplaceSectionInFlight = true;
  if (acpReplaceAbortCtrl) { try { acpReplaceAbortCtrl.abort(); } catch(_) {} }
  var localReplaceCtrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
  acpReplaceAbortCtrl = localReplaceCtrl;

  if (applyBtn) {
    applyBtn.disabled = true;
    applyBtn.innerHTML = "<span>Speichere &amp; Edge CDN synchronisieren...</span>";
  }

  var greenMsg = validation.autoSyncedSectionId
    ? ("Abschnitts-Kennung automatisch von [" + validation.autoSyncedSectionId + "] an [" + targetSecId + "] angepasst. Prüfe Hash & sende...")
    : ("Prüfe Hash & sende Sektion [" + targetSecId + "] auf die Website...");
  acpRenderAirbagStatusMessage(status, "warn", "Airbag grün:", greenMsg);

  var ensureHashPromise = acpSectionBaseHashes[hashKey]
    ? Promise.resolve(acpSectionBaseHashes[hashKey])
    : acpFetchSectionHashes(targetFile, true).then(function() {
        return acpSectionBaseHashes[hashKey] || "";
      });

  ensureHashPromise
  .then(function(expectedSha) {
    if (reqGen !== acpCurrentPageLoadGen) {
      throw new Error("Vorgang durch Seitenwechsel abgebrochen.");
    }
    if (!expectedSha || !/^[0-9a-f]{64}$/i.test(expectedSha)) {
      throw new Error("Sicherheits-Hash für [" + targetSecId + "] in '" + targetFile + "' fehlt. Bitte Vorschau neu laden.");
    }
    var payload = {
      client: clientSlug,
      file: targetFile,
      section_id: targetSecId,
      content: validation.html,
      expected_section_sha256: expectedSha,
      edit_source: "ai_paste"
    };
    if (allowLossOverride) {
      payload.allow_content_loss = true;
    }
    return fetch("/api/publish-career/replace-section", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: localReplaceCtrl ? localReplaceCtrl.signal : undefined
    });
  })
  .then(function(res) {
    return res.json().then(function(j) {
      if (!res.ok) {
        var errObj = new Error((j && j.error) ? j.error : ("HTTP " + res.status));
        errObj.status = res.status;
        errObj.payload = j;
        throw errObj;
      }
      return j;
    });
  })
  .then(function(data) {
    if (reqGen !== acpCurrentPageLoadGen) return;
    if (data && data.section_sha256) {
      acpSectionBaseHashes[hashKey] = data.section_sha256;
    }
    acpReplaceUserEdited = false;
    acpCloseReplaceSectionModal();

    if (typeof acpDeselectInlineLink === "function") acpDeselectInlineLink();
    if (typeof acpDirtySections !== "undefined" && acpDirtySections) {
      acpDirtySections.delete(targetSecId);
    }
    if (typeof acpActiveServerDraft !== "undefined" && acpActiveServerDraft && acpActiveServerDraft.draft && acpActiveServerDraft.draft.sections) {
      delete acpActiveServerDraft.draft.sections[targetSecId];
      if (Object.keys(acpActiveServerDraft.draft.sections).length === 0) {
        acpActiveServerDraft = null;
        var draftResumeBanner = document.getElementById("acp-draft-resume-banner");
        if (draftResumeBanner) draftResumeBanner.classList.remove("is-visible");
      }
    }
    if (typeof acpCheckServerDraftForCurrentPage === "function") {
      acpCheckServerDraftForCurrentPage();
    }
    if (typeof acpUpdateInlineEditStatus === "function") acpUpdateInlineEditStatus();

    var shouldReloadPreview = true;
    if (typeof acpDirtySections !== "undefined" && acpDirtySections && acpDirtySections.size > 0) {
      shouldReloadPreview = window.confirm("Es gibt noch ungesicherte Direkt-Änderungen in anderen Sektionen. Vorschau trotzdem neu laden?");
    }

    if (shouldReloadPreview) {
      if (typeof acpAutoSyncViewport === "function") {
        acpAutoSyncViewport(targetFile, "", (typeof getActiveJob === "function" && getActiveJob()) ? getActiveJob().id : null);
      } else if (iframe) {
        var curSrc = iframe.src.split("?")[0];
        iframe.src = curSrc + "?t=" + Date.now();
      }

      setTimeout(function() {
        acpScanAndRenderSections();
      }, 1500);
    }

    var toast = document.createElement("div");
    toast.style.position = "fixed";
    toast.style.bottom = "30px";
    toast.style.right = "30px";
    toast.style.background = "#059669";
    toast.style.color = "#ffffff";
    toast.style.padding = "14px 22px";
    toast.style.borderRadius = "8px";
    toast.style.fontFamily = "'JetBrains Mono', monospace";
    toast.style.fontSize = "13px";
    toast.style.fontWeight = "700";
    toast.style.boxShadow = "0 10px 30px rgba(0,0,0,0.5)";
    toast.style.zIndex = "99999";
    toast.style.display = "flex";
    toast.style.alignItems = "center";
    toast.style.gap = "10px";
    toast.textContent = "Sektion [" + targetSecId + "] erfolgreich dauerhaft gespeichert und bereitgestellt!";
    document.body.appendChild(toast);
    setTimeout(function() { toast.remove(); }, 5000);
  })
  .catch(function(err) {
    if (reqGen !== acpCurrentPageLoadGen) return;
    if (err && err.name === "AbortError") {
      acpFetchSectionHashes(targetFile, true).catch(function() {});
      return;
    }
    console.error("Fehler beim Ersetzen der Sektion:", err);
    var errMsg = (err && err.message) ? err.message : String(err);
    var srvVal = acpBuildServerAirbagValidationObj(err && err.payload, errMsg, { mode: "replace" });
    acpRenderAirbagStatusMessage(status, "error", "Server-Fehler:", errMsg, srvVal, null, replaceUiOpts);
  })
  .finally(function() {
    if (acpReplaceAbortCtrl === localReplaceCtrl) {
      acpReplaceSectionInFlight = false;
      acpReplaceAbortCtrl = null;
      if (applyBtn) {
        applyBtn.disabled = false;
        applyBtn.innerHTML = "<span>Änderung jetzt live speichern</span>";
      }
    }
  });
}

/* ======================================================= */
/* WYSIWYG IN-PLACE TEXT-EDITOR («KLICK & SCHREIB»)         */
/* ======================================================= */
var acpInlineEditActive = false;
var acpLightEditUserToggled = false;
var acpDirtySections = new Set();
var acpUnitEditedSections = new Set();
var acpDuplicatingSectionInFlight = false;
var acpFocusedSectionId = null;
var acpPendingFocusAfterLoad = null;

function acpSyncInlineDockPosition() {
  var inlineDock = document.getElementById("acp-inline-edit-dock");
  var swapDock = document.getElementById("acp-swap-dock");
  if (window.innerWidth <= 768) {
    if (inlineDock) inlineDock.style.removeProperty("top");
    if (swapDock) swapDock.style.removeProperty("top");
    return;
  }
  var bar = document.querySelector(".acp-cockpit-bar");
  var barH = bar ? (bar.offsetHeight || 56) : 56;
  if (inlineDock) {
    inlineDock.style.setProperty("top", barH + "px", "important");
  }
  if (swapDock) {
    swapDock.style.setProperty("top", barH + "px", "important");
  }
}

function acpResolveInlineSection(el) {
  if (!el || !el.closest) return null;
  var candSec = el.closest("[data-section]") || el.closest("section[id]") || el.closest("section.hero") || el.closest("section");
  if (!candSec) {
    var hdrC = el.closest("header");
    if (hdrC && (!hdrC.closest || !hdrC.closest("section, article"))) candSec = hdrC;
  }
  if (!candSec) {
    var ftrC = el.closest("footer");
    if (ftrC && (!ftrC.closest || !ftrC.closest("section, article"))) candSec = ftrC;
  }
  var sec = candSec;
  if (!sec) return null;
  var tag = (sec.tagName || "").toLowerCase();
  var secId = sec.getAttribute("data-section") || sec.id || "";
  if (!secId) {
    if (tag === "section" && sec.classList && sec.classList.contains("hero")) secId = "hero";
    else if (tag === "header") secId = "header";
    else if (tag === "footer") secId = "footer";
  }
  if (!secId) return null;
  return { el: sec, id: secId };
}

function acpFetchSectionHashes(targetFile, forceRefresh) {
  if (window.location.protocol !== "http:" && window.location.protocol !== "https:") {
    return Promise.reject(new Error("Hash-Prüfung erfordert HTTP/HTTPS."));
  }
  var clientSlug = acpResolveActiveClientSlug();
  if (!clientSlug || !targetFile) {
    return Promise.reject(new Error("Mandanten- oder Seiten-Kontext fehlt."));
  }
  return fetch("/api/publish-career/section-hashes?client=" + encodeURIComponent(clientSlug) + "&file=" + encodeURIComponent(targetFile), {
    cache: forceRefresh ? "no-store" : "default"
  })
    .then(function(res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
    .then(function(data) {
      if (!data || !data.ok || !data.hashes) {
        throw new Error("Ungültige Hash-Antwort vom Server.");
      }
      var keys = Object.keys(data.hashes);
      for (var i = 0; i < keys.length; i++) {
        acpSectionBaseHashes[targetFile + "::" + keys[i]] = data.hashes[keys[i]];
      }
      if (data.page_sha256) {
        acpPageBaseHashes[targetFile] = String(data.page_sha256).toLowerCase();
      }
      if (Array.isArray(data.movable_groups)) {
        acpApplyMovableGroupsForFile(targetFile, data.movable_groups);
      }
      return data.hashes;
    });
}

function acpLoadSectionBaseHashes(targetFile) {
  if (window.location.protocol !== "http:" && window.location.protocol !== "https:") return Promise.resolve();
  if (!targetFile) return Promise.resolve();
  return acpFetchSectionHashes(targetFile, false).catch(function() {});
}

function acpClassifyLinkHref(href) {
  var h = String(href || "").trim();
  var low = h.toLowerCase();
  if (low.indexOf("mailto:") === 0) return { kind: "mailto", label: "E-MAIL" };
  if (low.indexOf("tel:") === 0) return { kind: "tel", label: "TELEFON" };
  if (/\.pdf(?:[?#].*)?$/i.test(low) || low.indexOf("assets/pdfs/") !== -1) return { kind: "pdf", label: "PDF" };
  if (h.indexOf("#") === 0) return { kind: "anchor", label: "ANKER" };
  return { kind: "web", label: "WEB-LINK" };
}

function acpValidateAndNormalizeInlineHref(raw, relPrefix) {
  var val = String(raw || "").trim();
  if (!val) {
    return { ok: false, error: "Bitte eine gültige Ziel-Adresse oder einen Dateipfad eingeben." };
  }
  var norm = val;
  try {
    if (typeof norm.normalize === "function") norm = norm.normalize("NFKC");
  } catch (_) {}
  var stripped = norm.replace(/[\u0000-\u0020\u007f-\u00a0\u200b-\u200f\u2028-\u202f\ufeff]/g, "").toLowerCase();
  var decCheck = stripped;
  try { decCheck = decodeURIComponent(stripped); } catch (_) {}

  if (!stripped || stripped.indexOf("//") === 0 || decCheck.indexOf("//") === 0 || stripped.indexOf("\\") !== -1 || decCheck.indexOf("\\") !== -1) {
    return { ok: false, error: "Ungültige URL: Protokollrelative (//) oder Backslash-Pfade sind nicht erlaubt." };
  }
  if (/^(?:javascript|vbscript|data|file|ftp):/i.test(stripped) || /^(?:javascript|vbscript|data|file|ftp):/i.test(decCheck)) {
    return { ok: false, error: "Sicherheits-Schranke: Dieses URL-Schema ist nicht erlaubt." };
  }

  if (val.charAt(0) === "#") {
    if (val.length < 2 || /[\s<>"]/.test(val)) {
      return { ok: false, error: "Ungültiger Seiten-Anker (z. B. #kontakt)." };
    }
    return { ok: true, href: val, kind: "anchor" };
  }

  if (/^https?:\/\//i.test(val)) {
    if (!/^https?:\/\/[^\s\/$.?#].[^\s]*$/i.test(val)) {
      return { ok: false, error: "Bitte eine vollständige URL mit https:// oder http:// eingeben." };
    }
    return { ok: true, href: val, kind: /\.pdf(?:[?#].*)?$/i.test(val) ? "pdf" : "web" };
  }

  if (/^mailto:/i.test(val)) {
    var mailBody = val.slice(7).trim();
    var mailAddr = mailBody.split("?")[0].trim();
    if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(mailAddr)) {
      return { ok: false, error: "Bitte eine gültige E-Mail-Adresse nach mailto: eingeben." };
    }
    return { ok: true, href: "mailto:" + mailBody, kind: "mailto" };
  }

  if (/^tel:/i.test(val)) {
    var telBody = val.slice(4).trim().replace(/[\s()-]/g, "");
    if (!/^\+?[0-9]{5,20}$/.test(telBody)) {
      return { ok: false, error: "Bitte eine gültige Telefonnummer nach tel: eingeben." };
    }
    return { ok: true, href: "tel:" + telBody, kind: "tel" };
  }

  if (val.indexOf(":") !== -1) {
    return { ok: false, error: "Unbekanntes oder nicht erlaubtes URL-Schema." };
  }

  // Relativer Pfad
  var pathOnly = val.split("#")[0].split("?")[0];
  if (!pathOnly || pathOnly.indexOf("\\") !== -1) {
    return { ok: false, error: "Ungültiger relativer Pfad." };
  }
  var segs = pathOnly.split("/");
  if (relPrefix === "../") {
    if (pathOnly.indexOf("../../") !== -1) {
      return { ok: false, error: "Pfad-Traversal über mehrere Ebenen ist nicht erlaubt." };
    }
    for (var sIdx = 0; sIdx < segs.length; sIdx++) {
      if (segs[sIdx] === ".." && sIdx > 0) {
        return { ok: false, error: "Ungültige Pfadangabe." };
      }
    }
    if (!/^(?:\.\.\/(?:assets\/pdfs\/[a-zA-Z0-9._-]+\.pdf|images\/[a-zA-Z0-9._/-]+|[a-z0-9_-]+\.html)|[a-z0-9_-]+\.html)$/i.test(pathOnly)) {
      return { ok: false, error: "Erlaubt sind relative Pfade wie ../assets/pdfs/..., ../images/... oder datei.html." };
    }
  } else {
    if (pathOnly.indexOf("..") !== -1) {
      return { ok: false, error: "Pfad-Traversal (..) ist auf der Hauptebene nicht erlaubt." };
    }
    if (!/^(?:assets\/pdfs\/[a-zA-Z0-9._-]+\.pdf|images\/[a-zA-Z0-9._/-]+|(?:[a-z0-9-]+\/)?[a-z0-9_-]+\.html)$/i.test(pathOnly)) {
      return { ok: false, error: "Erlaubt sind Pfade wie assets/pdfs/..., images/... oder unterseite.html." };
    }
  }
  return { ok: true, href: val, kind: /\.pdf(?:[?#].*)?$/i.test(val) ? "pdf" : "web" };
}

function acpRefreshInlineLinkMismatchHint(aEl) {
  var hintEl = document.getElementById("acp-inline-link-hint");
  var syncBtn = document.getElementById("acp-btn-inline-link-sync-text");
  if (!aEl || !hintEl || !syncBtn) return;

  var href = (aEl.getAttribute("href") || "").trim();
  var txt = (aEl.textContent || "").trim();
  var showSync = false;
  var hintMsg = "";

  if (/^mailto:/i.test(href)) {
    var targetMail = href.slice(7).split("?")[0].trim();
    var textMailMatch = txt.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
    if (textMailMatch && textMailMatch[0].toLowerCase() !== targetMail.toLowerCase()) {
      showSync = true;
      hintMsg = "Hinweis: Der angezeigte Text (" + textMailMatch[0] + ") weicht vom E-Mail-Ziel (" + targetMail + ") ab.";
    }
  } else if (/^tel:/i.test(href)) {
    var targetTelDigits = href.slice(4).replace(/[^+0-9]/g, "");
    var textTelDigits = txt.replace(/[^+0-9]/g, "");
    if (textTelDigits.length >= 6 && targetTelDigits && textTelDigits !== targetTelDigits) {
      showSync = true;
      hintMsg = "Hinweis: Die angezeigte Rufnummer weicht vom Tel-Ziel (" + href.slice(4) + ") ab.";
    }
  }

  if (showSync) {
    hintEl.textContent = hintMsg;
    hintEl.style.display = "block";
    syncBtn.style.display = "inline-flex";
  } else {
    hintEl.style.display = "none";
    hintEl.textContent = "";
    syncBtn.style.display = "none";
  }
}

function acpHasOtherInlineContentInHost(hostEl, aEl) {
  if (!hostEl) return false;
  var stack = [hostEl];
  while (stack.length > 0) {
    var cur = stack.pop();
    var nodes = cur.childNodes || [];
    for (var i = 0; i < nodes.length; i++) {
      var ch = nodes[i];
      if (ch === aEl) continue;
      if (ch.nodeType === 3) {
        if ((ch.nodeValue || "").trim()) return true;
      } else if (ch.nodeType === 1) {
        if (ch.contains && ch.contains(aEl)) {
          stack.push(ch);
        } else {
          return true;
        }
      }
    }
  }
  return false;
}

function acpCanRemoveInlineLink(aEl) {
  if (!aEl || !aEl.isConnected || acpIsLightMode() || acpInlineSaving || acpDraftSaving) return false;
  var secInfo = acpResolveInlineSection(aEl);
  if (!secInfo || !secInfo.id || !secInfo.el) return false;

  var blockedSec = ["header", "top-bar", "top-strip", "trust-strip", "pikett-bar", "site-header", "site-footer", "footer", "nav", "navigation"];
  if (blockedSec.indexOf(String(secInfo.id).toLowerCase()) !== -1) return false;

  if (aEl.closest && aEl.closest("header, nav, [role='navigation'], .nav, .menu, .navbar, footer, form, h1, h2, h3, h4, h5, h6, .top-bar, .top-strip, .trust-strip, .pikett-bar, .site-header, .site-footer, .mobile-nav, .mobile-drawer, .nav-drawer, .mobile-nav-drawer, .ausbau-drawer, .mobile-thumb-bar, .thumb-bar, .mobile-sticky-bar, .brand-logo-wrap, [data-studio-ignore='true'], [data-acp-placeholder-box='true'], [data-acp-overlay-pass='1'], [data-section='header'], [data-section='top-bar'], [data-section='top-strip'], [data-section='trust-strip'], [data-section='pikett-bar'], [data-section='footer']")) {
    return false;
  }

  if (
    (aEl.hasAttribute && aEl.hasAttribute("data-acp-action")) ||
    (aEl.classList && (
      aEl.classList.contains("brand-logo") ||
      aEl.classList.contains("brand-logo-link") ||
      aEl.classList.contains("nav-cta") ||
      aEl.classList.contains("nav-cta-btn") ||
      aEl.classList.contains("btn-desk-cta") ||
      aEl.classList.contains("btn-header-cta") ||
      aEl.classList.contains("header-cta")
    ))
  ) {
    return false;
  }

  if (aEl.querySelector && aEl.querySelector("img, picture, video, h1, h2, h3, h4, h5, h6, section, article, ul, ol, table, figure, blockquote, p, div, form")) {
    return false;
  }

  if (aEl.querySelectorAll) {
    var innerTextEls = aEl.querySelectorAll("span, strong, b, em, i, small");
    var nonEmptyInner = 0;
    for (var ti = 0; ti < innerTextEls.length; ti++) {
      if ((innerTextEls[ti].textContent || "").trim()) {
        nonEmptyInner++;
        if (nonEmptyInner >= 2) return false;
      }
    }
  }

  var parent = aEl.parentNode;
  if (!parent || parent.nodeType !== 1) return false;
  var pNodes = parent.childNodes || [];
  for (var pi = 0; pi < pNodes.length; pi++) {
    var pch = pNodes[pi];
    if (pch === aEl) continue;
    if (pch.nodeType === 3 && (pch.nodeValue || "").trim()) return false;
    if (pch.nodeType === 1) {
      var pTag = (pch.tagName || "").toUpperCase();
      if (pTag !== "A" && pTag !== "BUTTON" && pTag !== "BR") return false;
    }
  }

  var inlineHost = aEl.closest ? aEl.closest("p, li, td, th, blockquote, figcaption, label, dt, dd, span, strong, em, small") : null;
  if (inlineHost && acpHasOtherInlineContentInHost(inlineHost, aEl)) return false;

  var blockInlineHost = aEl.closest ? aEl.closest("p, li, td, th, blockquote, figcaption, label, dt, dd") : null;
  if (blockInlineHost && blockInlineHost !== inlineHost && acpHasOtherInlineContentInHost(blockInlineHost, aEl)) return false;

  return true;
}

function acpResolveInternalPageTarget(rawHref) {
  var h = String(rawHref || "").trim();
  if (!h || h.indexOf("#") === 0) return null;
  var iframe = document.getElementById("acp-widget-viewport");
  if (!iframe || !iframe.contentWindow) return null;
  var baseHref = "";
  try {
    baseHref = String(iframe.contentWindow.location.href || "");
  } catch (_) {
    return null;
  }
  if (!baseHref) return null;
  var baseUrl, targetUrl;
  try {
    baseUrl = new URL(baseHref);
    targetUrl = new URL(h, baseHref);
  } catch (_) {
    return null;
  }
  if (baseUrl.origin === "null" || targetUrl.origin === "null") return null;
  if (targetUrl.protocol !== "http:" && targetUrl.protocol !== "https:") return null;
  if (targetUrl.origin !== window.location.origin) return null;

  var baseSegs = (baseUrl.pathname || "").split("/").filter(Boolean);
  if (!baseSegs.length) return null;
  var siteRootSeg = baseSegs[0];
  var sitePrefix = "/" + siteRootSeg;
  var targetPath = targetUrl.pathname || "";
  if (targetPath !== sitePrefix && targetPath.indexOf(sitePrefix + "/") !== 0) return null;

  var lowPath = targetPath.toLowerCase();
  if (/\.(pdf|png|jpe?g|webp|gif|svg|mp4|webm|zip|docx?|xlsx?)$/i.test(lowPath)) return null;
  if (lowPath.indexOf("/cockpit") !== -1) return null;

  var isHtmlOrDir = lowPath.endsWith(".html") || lowPath.endsWith("/") || targetPath === sitePrefix;
  if (!isHtmlOrDir) return null;

  if (!targetUrl.searchParams.has("embed")) {
    targetUrl.searchParams.set("embed", "true");
  }
  var cleanFile = targetPath.slice(sitePrefix.length).replace(/^\/+/, "") || "index.html";
  return {
    url: targetUrl.href,
    pathname: targetPath,
    file: cleanFile
  };
}

function acpOpenActiveInlineLinkPage() {
  if ((typeof acpInlineSaving !== "undefined" && acpInlineSaving) || (typeof acpDraftSaving !== "undefined" && acpDraftSaving)) {
    return;
  }
  var inp = document.getElementById("acp-inline-link-input");
  var rawHref = (inp && inp.value && inp.value.trim()) ? inp.value.trim() : (acpSelectedInlineLink ? String(acpSelectedInlineLink.getAttribute("href") || "").trim() : "");
  var target = acpResolveInternalPageTarget(rawHref);
  if (!target) return;

  var hasPendingLink = (typeof acpHasPendingInlineLinkEdit === "function" && acpHasPendingInlineLinkEdit());
  if ((typeof acpDirtySections !== "undefined" && acpDirtySections.size > 0) || hasPendingLink) {
    if (!window.confirm("Du hast ungespeicherte Änderungen auf dieser Seite. Trotzdem zur anderen Seite wechseln?")) {
      return;
    }
  }

  var matchedJob = null;
  if (typeof ACP_STELLEN !== "undefined" && Array.isArray(ACP_STELLEN)) {
    var iframe = document.getElementById("acp-widget-viewport");
    var baseHref = "";
    try { baseHref = String(iframe && iframe.contentWindow ? iframe.contentWindow.location.href : ""); } catch (_) {}
    for (var i = 0; i < ACP_STELLEN.length; i++) {
      var j = ACP_STELLEN[i];
      var jFile = String(j.file || j.url || "").trim();
      if (!jFile || !baseHref) continue;
      try {
        var jUrl = new URL(jFile, baseHref);
        if (jUrl.origin === window.location.origin && jUrl.pathname === target.pathname) {
          matchedJob = j;
          break;
        }
      } catch (_) {}
    }
  }

  if (matchedJob && typeof acpSwitchJob === "function") {
    if (typeof acpDirtySections !== "undefined") acpDirtySections.clear();
    if (typeof acpDraftSavedClean !== "undefined") acpDraftSavedClean = true;
    if (typeof acpUpdateInlineEditStatus === "function") acpUpdateInlineEditStatus();
    acpDeselectInlineLink();
    acpSwitchJob(matchedJob.id);
    return;
  }

  var frame = document.getElementById("acp-widget-viewport");
  if (!frame || !frame.contentWindow) return;
  try {
    frame.contentWindow.location.href = target.url;
    if (typeof acpDirtySections !== "undefined") acpDirtySections.clear();
    if (typeof acpDraftSavedClean !== "undefined") acpDraftSavedClean = true;
    if (typeof acpUpdateInlineEditStatus === "function") acpUpdateInlineEditStatus();
    acpDeselectInlineLink();
  } catch (err) {
    console.warn("[FastSite Studio] Seitenwechsel über Link-Leiste fehlgeschlagen:", err);
  }
}

function acpSelectInlineLink(aEl, skipInputReset) {
  if (!aEl) return;
  if (acpSelectedInlineLink && acpSelectedInlineLink !== aEl) {
    try { acpSelectedInlineLink.classList.remove("acp-link-selected"); } catch (_) {}
  }
  acpSelectedInlineLink = aEl;
  aEl.classList.add("acp-link-selected");
  var curHref = (aEl.getAttribute("href") || "").trim();
  acpInlineLinkOrigHref = curHref;

  var bar = document.getElementById("acp-inline-link-bar");
  var badge = document.getElementById("acp-inline-link-type-badge");
  var lbl = document.getElementById("acp-inline-link-label");
  var inp = document.getElementById("acp-inline-link-input");
  var errEl = document.getElementById("acp-inline-link-error");

  var info = acpClassifyLinkHref(curHref);
  if (badge) badge.textContent = info.label;
  if (lbl) {
    var cleanTxt = (aEl.textContent || "").replace(/\s+/g, " ").trim();
    lbl.textContent = cleanTxt ? ("«" + (cleanTxt.length > 28 ? cleanTxt.slice(0, 28) + "..." : cleanTxt) + "»") : "";
  }
  if (inp && !skipInputReset) {
    inp.value = curHref;
  }
  if (errEl) {
    errEl.style.display = "none";
    errEl.textContent = "";
  }
  acpRefreshInlineLinkMismatchHint(aEl);
  var openPageBtn = document.getElementById("acp-btn-inline-link-open-page");
  if (openPageBtn) {
    openPageBtn.style.display = acpResolveInternalPageTarget(curHref) ? "inline-flex" : "none";
  }
  var rmBtn = document.getElementById("acp-btn-inline-link-remove");
  if (rmBtn) {
    rmBtn.style.display = acpCanRemoveInlineLink(aEl) ? "inline-flex" : "none";
  }
  if (bar) {
    bar.classList.add("is-visible");
    bar.style.display = "flex";
  }
  acpSyncInlineDockPosition();
}

function acpDeselectInlineLink() {
  var prevSelected = acpSelectedInlineLink;
  acpSelectedInlineLink = null;
  if (prevSelected) {
    try { prevSelected.classList.remove("acp-link-selected"); } catch (_) {}
  }
  acpInlineLinkOrigHref = "";
  var bar = document.getElementById("acp-inline-link-bar");
  if (bar) {
    bar.classList.remove("is-visible");
    bar.style.display = "none";
  }
  var errEl = document.getElementById("acp-inline-link-error");
  if (errEl) {
    errEl.style.display = "none";
    errEl.textContent = "";
  }
  var hintEl = document.getElementById("acp-inline-link-hint");
  if (hintEl) {
    hintEl.style.display = "none";
    hintEl.textContent = "";
  }
  var syncBtn = document.getElementById("acp-btn-inline-link-sync-text");
  if (syncBtn) syncBtn.style.display = "none";
  var openPageBtn = document.getElementById("acp-btn-inline-link-open-page");
  if (openPageBtn) openPageBtn.style.display = "none";
  var rmBtn = document.getElementById("acp-btn-inline-link-remove");
  if (rmBtn) rmBtn.style.display = "none";
  if (typeof acpUpdateInlineEditStatus === "function") acpUpdateInlineEditStatus();
}

function acpHasPendingInlineLinkEdit() {
  var bar = document.getElementById("acp-inline-link-bar");
  var inp = document.getElementById("acp-inline-link-input");
  if (!bar || !bar.classList.contains("is-visible") || !inp) return false;
  if (!acpSelectedInlineLink || !acpSelectedInlineLink.isConnected) return false;
  var curHref = (acpSelectedInlineLink.getAttribute("href") || "").trim();
  return inp.value.trim() !== curHref;
}

function acpApplyInlineLinkEdit() {
  var inp = document.getElementById("acp-inline-link-input");
  var errEl = document.getElementById("acp-inline-link-error");
  if (!inp || !acpSelectedInlineLink || !acpSelectedInlineLink.isConnected) return false;

  var iframe = document.getElementById("acp-widget-viewport");
  var targetFile = iframe ? acpGetActualIframeFile(iframe) : "index.html";
  var relPrefix = acpComputeRelativePrefix(targetFile);

  var res = acpValidateAndNormalizeInlineHref(inp.value, relPrefix);
  if (!res.ok) {
    if (errEl) {
      errEl.textContent = res.error;
      errEl.style.display = "block";
    }
    return false;
  }
  if (errEl) {
    errEl.style.display = "none";
    errEl.textContent = "";
  }

  var aEl = acpSelectedInlineLink;
  aEl.setAttribute("href", res.href);
  aEl.setAttribute("data-wp-href-locked", "true");
  aEl.setAttribute("data-acp-href-explicit", "1");
  if (res.kind === "pdf") {
    aEl.setAttribute("target", "_blank");
    aEl.setAttribute("rel", "noopener noreferrer");
  }
  inp.value = res.href;
  acpInlineLinkOrigHref = res.href;

  var badge = document.getElementById("acp-inline-link-type-badge");
  if (badge) badge.textContent = acpClassifyLinkHref(res.href).label;
  acpRefreshInlineLinkMismatchHint(aEl);

  var secInfo = acpResolveInlineSection(aEl);
  if (secInfo) {
    acpDirtySections.add(secInfo.id);
    secInfo.el.classList.add("acp-inline-dirty-section");
    acpUpdateInlineEditStatus();
  }
  return true;
}

function acpSyncActiveLinkTextToHref() {
  var aEl = acpSelectedInlineLink;
  if (!aEl || !aEl.isConnected) return;
  var href = (aEl.getAttribute("href") || "").trim();
  var replacement = "";
  var oldPattern = null;
  if (/^mailto:/i.test(href)) {
    replacement = href.slice(7).split("?")[0].trim();
    oldPattern = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
  } else if (/^tel:/i.test(href)) {
    replacement = href.slice(4).trim();
    oldPattern = /\+?[0-9][0-9\s()\/-]{5,}/;
  }
  if (!replacement) return;

  var updated = false;
  var spans = aEl.querySelectorAll("span");
  for (var i = 0; i < spans.length; i++) {
    var sp = spans[i];
    if (sp.querySelector("svg, img")) continue;
    var spTxt = (sp.textContent || "").trim();
    if (!spTxt) continue;
    if (oldPattern && oldPattern.test(spTxt)) {
      sp.textContent = spTxt.replace(oldPattern, replacement);
    } else {
      sp.textContent = replacement;
    }
    updated = true;
    break;
  }
  if (!updated) {
    for (var c = 0; c < aEl.childNodes.length; c++) {
      var cn = aEl.childNodes[c];
      if (cn.nodeType === 3 && cn.nodeValue && cn.nodeValue.trim().length > 0) {
        if (oldPattern && oldPattern.test(cn.nodeValue)) {
          cn.nodeValue = cn.nodeValue.replace(oldPattern, replacement);
        } else {
          cn.nodeValue = replacement;
        }
        updated = true;
        break;
      }
    }
  }
  if (!updated && !aEl.querySelector("svg, img")) {
    aEl.textContent = replacement;
  }

  var lbl = document.getElementById("acp-inline-link-label");
  if (lbl) {
    var cleanTxt = (aEl.textContent || "").replace(/\s+/g, " ").trim();
    lbl.textContent = cleanTxt ? ("«" + (cleanTxt.length > 28 ? cleanTxt.slice(0, 28) + "..." : cleanTxt) + "»") : "";
  }
  acpRefreshInlineLinkMismatchHint(aEl);

  var secInfo = acpResolveInlineSection(aEl);
  if (secInfo) {
    acpDirtySections.add(secInfo.id);
    secInfo.el.classList.add("acp-inline-dirty-section");
    acpUpdateInlineEditStatus();
  }
}

function acpRemoveActiveInlineLink() {
  if (acpInlineRemoving || acpInlineSaving || acpDraftSaving || acpIsLightMode()) return false;
  var aEl = acpSelectedInlineLink;
  if (!acpCanRemoveInlineLink(aEl)) return false;
  var secInfo = acpResolveInlineSection(aEl);
  if (!secInfo || !secInfo.id || !secInfo.el) return false;

  var label = (aEl.textContent || "").replace(/\s+/g, " ").trim() || (aEl.getAttribute("href") || "Button");
  if (label.length > 48) label = label.slice(0, 48) + "...";

  acpInlineRemoving = true;
  try {
    if (!window.confirm("Button «" + label + "» wirklich aus dieser Sektion entfernen?\n\nHinweis: Erst nach «Online stellen» live, vorher über «Änderungen verwerfen» jederzeit rückgängig.")) {
      return false;
    }
    try {
      aEl.blur();
      var docRef = aEl.ownerDocument || document;
      var sel = docRef && docRef.getSelection ? docRef.getSelection() : null;
      if (sel && sel.removeAllRanges) sel.removeAllRanges();
    } catch (_) {}

    var parent = aEl.parentNode;
    if (!parent) return false;
    parent.removeChild(aEl);

    if (
      parent !== secInfo.el &&
      parent.nodeType === 1 &&
      (parent.tagName === "DIV" || parent.tagName === "P") &&
      !parent.id &&
      !parent.hasAttribute("data-section") &&
      !parent.hasAttribute("data-section-id") &&
      !parent.hasAttribute("data-slot") &&
      !parent.hasAttribute("data-acp-placeholder-box") &&
      !(parent.matches && parent.matches("[class*='card'], .section-inner, .hero-inner, .hero-grid, .split-grid, [class*='grid']")) &&
      parent.children.length === 0 &&
      !(parent.textContent || "").trim() &&
      parent.parentNode
    ) {
      parent.parentNode.removeChild(parent);
    }

    acpSelectedInlineLink = null;
    acpDirtySections.add(secInfo.id);
    secInfo.el.classList.add("acp-inline-dirty-section");
    acpDraftSavedClean = false;
    acpDeselectInlineLink();
    if (typeof acpShowToast === "function") {
      acpShowToast("Button entfernt. Zum Übernehmen auf «Online stellen» klicken.", 4000);
    }
    return true;
  } finally {
    acpInlineRemoving = false;
  }
}

function acpOpenPdfPickerForActiveLink() {
  if (acpIsLightMode()) return;
  if (!acpSelectedInlineLink || !acpSelectedInlineLink.isConnected) {
    acpShowToast("Bitte zuerst einen Link oder Button in der Vorschau anklicken.");
    return;
  }
  acpOpenMediaPicker({
    type: "pdf",
    targetEl: acpSelectedInlineLink,
    doc: acpInlineCurrentDoc
  });
}

function acpExtToImageMime(relPath) {
  var clean = String(relPath || "").split("?")[0].split("#")[0].toLowerCase();
  if (/\.webp$/.test(clean)) return "image/webp";
  if (/\.avif$/.test(clean)) return "image/avif";
  if (/\.(?:jpg|jpeg)$/.test(clean)) return "image/jpeg";
  if (/\.png$/.test(clean)) return "image/png";
  if (/\.gif$/.test(clean)) return "image/gif";
  if (/\.svg$/.test(clean)) return "image/svg+xml";
  return "";
}

function acpPickMediaAsset(kind, relPath, filename) {
  var ctx = acpMediaPickerContext;
  if (!ctx || !ctx.targetEl || !ctx.targetEl.isConnected) {
    acpShowToast("Das Ziel-Element wurde zwischenzeitlich neu geladen. Bitte erneut auswählen.");
    acpCloseImagesModal();
    return;
  }
  if (
    ctx.doc !== acpInlineCurrentDoc ||
    acpInlineEditActive !== true ||
    typeof ctx.pageLoadGen !== "number" ||
    ctx.pageLoadGen !== acpCurrentPageLoadGen
  ) {
    acpShowToast("Die Vorschau-Seite wurde zwischenzeitlich gewechselt oder die Bearbeitung beendet. Bitte erneut auswählen.");
    acpCloseImagesModal();
    return;
  }
  var iframe = document.getElementById("acp-widget-viewport");
  var targetFile = iframe ? acpGetActualIframeFile(iframe) : "index.html";
  var relPrefix = acpComputeRelativePrefix(targetFile);

  if (kind === "image") {
    var rawRel = String(relPath || "").trim();
    if (
      !rawRel ||
      rawRel.charAt(0) === "/" ||
      rawRel.indexOf("..") !== -1 ||
      rawRel.indexOf("\\") !== -1 ||
      rawRel.indexOf("//") !== -1 ||
      /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(rawRel) ||
      !/^images\/[a-zA-Z0-9._\/-]+$/.test(rawRel)
    ) {
      acpCloseImagesModal();
      acpShowToast("Ungültiger Bildpfad: Nur relative Pfade unter <code>images/</code> sind erlaubt.");
      return;
    }
    if (ctx.isPlaceholderBox === true && !ctx.targetEl.hasAttribute("data-acp-placeholder-box")) {
      acpCloseImagesModal();
      return;
    }
    var cleanRel = rawRel;
    var targetUrl = relPrefix + cleanRel;
    var localPreview = (typeof acpLocalBlobPreviews !== "undefined" && (acpLocalBlobPreviews[cleanRel] || acpLocalBlobPreviews[filename])) || "";
    var targetDoc = ctx.doc || acpInlineCurrentDoc || ctx.targetEl.ownerDocument;
    var finalImg = null;

    if (ctx.isPlaceholderBox === true) {
      var box = ctx.targetEl;
      var slotAttr = box.getAttribute("data-slot") || "";
      if (slotAttr) box.removeAttribute("data-slot");

      var prevBoxRadius = (box.style && box.style.borderRadius) ? box.style.borderRadius : "";
      var prevAspect = (box.style && box.style.aspectRatio) ? box.style.aspectRatio : "";
      var prevMinH = (box.style && box.style.minHeight) ? box.style.minHeight : "";
      var compBoxStyle = (targetDoc && targetDoc.defaultView && targetDoc.defaultView.getComputedStyle)
        ? targetDoc.defaultView.getComputedStyle(box)
        : null;
      if (!prevBoxRadius && compBoxStyle && compBoxStyle.borderRadius && compBoxStyle.borderRadius !== "0px") {
        prevBoxRadius = compBoxStyle.borderRadius;
      }
      if (!prevAspect && compBoxStyle && compBoxStyle.aspectRatio && compBoxStyle.aspectRatio !== "auto") {
        prevAspect = compBoxStyle.aspectRatio;
      }

      var newImg = targetDoc.createElement("img");
      if (slotAttr) newImg.setAttribute("data-slot", slotAttr);
      var cleanAlt = String(filename || cleanRel.split("/").pop() || "Bild")
        .replace(/\.[^.]+$/, "")
        .replace(/[-_]+/g, " ")
        .trim() || "Bild";
      newImg.setAttribute("alt", cleanAlt);
      newImg.setAttribute("data-acp-persist-src", targetUrl);
      newImg.setAttribute("data-acp-current-src", targetUrl);
      newImg.setAttribute("data-acp-image", "true");
      newImg.setAttribute("loading", "lazy");
      newImg.setAttribute("decoding", "async");
      newImg.src = localPreview || targetUrl;
      newImg.style.width = "100%";
      newImg.style.height = "100%";
      newImg.style.objectFit = "cover";
      newImg.style.display = "block";
      if (prevBoxRadius) newImg.style.borderRadius = prevBoxRadius;

      while (box.firstChild) {
        box.removeChild(box.firstChild);
      }
      box.style.padding = "0";
      box.style.border = "";
      box.style.background = "";
      box.style.backgroundColor = "";
      var minHPx = parseFloat(prevMinH) || 0;
      if (prevAspect) {
        box.style.aspectRatio = prevAspect;
      } else if (minHPx >= 180) {
        box.style.minHeight = minHPx + "px";
      } else {
        box.style.aspectRatio = "4 / 3";
      }
      box.removeAttribute("data-acp-placeholder-box");
      box.removeAttribute("data-acp-image-placeholder");
      box.removeAttribute("data-image-placeholder");
      box.classList.remove("acp-placeholder-selected");
      box.appendChild(newImg);
      finalImg = newImg;
    } else {
      var imgEl = ctx.targetEl;
      imgEl.setAttribute("data-acp-persist-src", targetUrl);
      imgEl.setAttribute("data-acp-current-src", targetUrl);
      imgEl.removeAttribute("srcset");
      imgEl.removeAttribute("data-srcset");
      imgEl.removeAttribute("data-image-placeholder");
      imgEl.removeAttribute("data-acp-image-placeholder");
      if (imgEl.style && imgEl.style.opacity === "0") {
        imgEl.style.opacity = "";
      }
      var rectImg = imgEl.getBoundingClientRect ? imgEl.getBoundingClientRect() : null;
      var attrW = parseFloat(imgEl.getAttribute("width") || "999");
      var attrH = parseFloat(imgEl.getAttribute("height") || "999");
      if ((rectImg && (rectImg.width <= 2 || rectImg.height <= 2)) || attrW <= 2 || attrH <= 2) {
        if (attrW <= 2) imgEl.removeAttribute("width");
        if (attrH <= 2) imgEl.removeAttribute("height");
        imgEl.style.width = "100%";
        imgEl.style.height = "100%";
        imgEl.style.objectFit = "cover";
      }
      imgEl.src = localPreview || targetUrl;

      if (imgEl.parentElement) {
        var parentEl = imgEl.parentElement;
        if (parentEl.tagName && parentEl.tagName.toLowerCase() === "picture") {
          var newMime = acpExtToImageMime(cleanRel);
          var sources = Array.from(parentEl.querySelectorAll("source"));
          for (var s = 0; s < sources.length; s++) {
            var srcType = (sources[s].getAttribute("type") || "").toLowerCase().trim();
            if (newMime && srcType === newMime) {
              sources[s].setAttribute("srcset", targetUrl);
              sources[s].removeAttribute("data-srcset");
            } else {
              sources[s].remove();
            }
          }
        } else {
          var sibs = Array.from(parentEl.children);
          for (var si = 0; si < sibs.length; si++) {
            var sib = sibs[si];
            if (sib === imgEl) continue;
            var isMarkedOverlay = sib.getAttribute("data-acp-overlay-pass") === "1";
            var sibTxt = (sib.textContent || "").replace(/\s+/g, " ").trim();
            var isShortPhOverlay = !sib.querySelector("img, a, button, h1, h2, h3, video, iframe, form") &&
              sibTxt.length <= 120 &&
              /(bildplatzhalter|fotoplatzhalter|bild hochladen|foto hochladen|bild einfügen|foto einfügen|image placeholder|porträt|portrait|\+)/i.test(sibTxt);
            if (isMarkedOverlay || isShortPhOverlay) {
              sib.remove();
            }
          }
          var pStyleAttr = (parentEl.getAttribute("style") || "").toLowerCase();
          if ((parentEl.style && parentEl.style.borderStyle === "dashed") || pStyleAttr.indexOf("dashed") !== -1) {
            parentEl.style.border = "";
            parentEl.style.background = "";
            parentEl.style.backgroundColor = "";
          }
        }
      }
      finalImg = imgEl;
    }

    var secImgInfo = acpResolveInlineSection(finalImg);
    if (secImgInfo) {
      acpDirtySections.add(secImgInfo.id);
      secImgInfo.el.classList.add("acp-inline-dirty-section");
      acpUpdateInlineEditStatus();
    } else {
      acpShowToast("Hinweis: Bild liegt ausserhalb einer benannten Sektion.");
    }
    var repWin = targetDoc && targetDoc.defaultView ? targetDoc.defaultView : null;
    if (repWin) {
      try { repWin.dispatchEvent(new Event("resize")); } catch (_) {}
      finalImg.addEventListener("load", function() {
        try { repWin.dispatchEvent(new Event("resize")); } catch (_) {}
      }, { once: true });
    }
    acpCloseImagesModal();
    if (targetDoc && typeof targetDoc._acpSelectImage === "function") {
      targetDoc._acpSelectImage(finalImg);
    }
    acpShowToast("Foto <code>" + acpEscapeHtml(filename || cleanRel) + "</code> eingesetzt – jetzt oben speichern.");
  } else if (kind === "pdf") {
    var cleanRel = String(relPath || "").replace(/^\/+/, "");
    var targetUrl = relPrefix + cleanRel;
    var aEl = ctx.targetEl;
    aEl.setAttribute("href", targetUrl);
    aEl.setAttribute("target", "_blank");
    aEl.setAttribute("rel", "noopener noreferrer");
    aEl.setAttribute("data-wp-href-locked", "true");
    aEl.setAttribute("data-acp-href-explicit", "1");

    var inp = document.getElementById("acp-inline-link-input");
    if (inp) inp.value = targetUrl;
    acpSelectInlineLink(aEl, true);

    var secPdfInfo = acpResolveInlineSection(aEl);
    if (secPdfInfo) {
      acpDirtySections.add(secPdfInfo.id);
      secPdfInfo.el.classList.add("acp-inline-dirty-section");
      acpUpdateInlineEditStatus();
    }
    acpCloseImagesModal();
    acpShowToast("PDF <code>" + acpEscapeHtml(filename || cleanRel) + "</code> verknüpft – jetzt oben speichern.");
  }
}

function acpToggleInlineEdit(forceState, opts) {
  if (typeof acpReviewState !== "undefined" && acpReviewState.active && forceState !== false) {
    acpShowToast("Bitte zuerst den Korrektur-Modus beenden, um Texte direkt zu bearbeiten.");
    return;
  }
  if (opts && opts.userInitiated) {
    acpLightEditUserToggled = true;
  }
  if (typeof forceState === "boolean") {
    acpInlineEditActive = forceState;
  } else {
    acpInlineEditActive = !acpInlineEditActive;
  }

  var btn = document.getElementById("acp-btn-toggle-inline-edit");
  var dock = document.getElementById("acp-inline-edit-dock");
  var iframe = document.getElementById("acp-widget-viewport");

  if (acpInlineEditActive) {
    if (btn) {
      
      var lbl = btn.querySelector(".nav-label");
      btn.classList.add("is-active");
      var lbl = btn.querySelector(".nav-label");
      if (lbl) lbl.textContent = "Direkt-Bearbeitung aktiv";
    }
    if (dock) {
      dock.style.display = "block";
      dock.classList.add("is-active");
    }
    acpUpdateBodyModalClass();
    acpSyncInlineDockPosition();
    if (iframe) {
      try {
        var doc = iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document);
        if (doc) acpApplyInlineEditToIframe(doc);
      } catch (err) {
        console.error("[FastSite Studio] Iframe-Zugriffsfehler beim Starten:", err);
      }
    }
  } else {
    if (btn) {
      
      var lbl = btn.querySelector(".nav-label");
      btn.classList.remove("is-active");
      var lbl = btn.querySelector(".nav-label");
      if (lbl) lbl.textContent = "Direkt bearbeiten";
    }
    acpJustPublishedAtCh = "";
    if (typeof acpDeselectInlineLink === "function") acpDeselectInlineLink();
    if (dock) {
      dock.style.display = "none";
      dock.classList.remove("is-active");
    }
    acpUpdateBodyModalClass();
    if (iframe) {
      try {
        var doc = iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document);
        if (doc) acpRemoveInlineEditFromIframe(doc);
      } catch (err) {
        console.error("[FastSite Studio] Iframe-Zugriffsfehler beim Beenden:", err);
      }
    }
  }
}

function acpIsPlaceholderImg(img) {
  if (!img || (img.tagName || "").toLowerCase() !== "img") return false;
  var rawSrc = (img.getAttribute("src") || "").trim();
  if (!rawSrc || rawSrc.indexOf("data:image/gif;base64") === 0) return true;
  if (img.hasAttribute("data-image-placeholder") || img.hasAttribute("data-acp-image-placeholder")) return true;
  return false;
}

function acpIsImagePlaceholderContainer(el, doc) {
  if (!el || el.nodeType !== 1) return false;
  if (el.closest('#acp-active-image-toolbar, #acp-active-image-handle, #acp-active-image-handle-right, #acp-active-image-handle-corner, [data-studio-ignore="true"]')) {
    return false;
  }
  var tag = (el.tagName || "").toLowerCase();
  if (["section", "header", "footer", "main", "nav", "form", "article", "body", "html"].indexOf(tag) !== -1) {
    return false;
  }
  if (el.querySelector("a, button, input, select, textarea, form, h1, h2, h3, video, iframe, canvas, picture, audio, embed, object")) {
    return false;
  }
  if (el.querySelector("img")) {
    return false;
  }
  var rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
  if (!rect || rect.width < 60 || rect.height < 60) {
    return false;
  }
  if (el.hasAttribute("data-acp-image-placeholder") || el.hasAttribute("data-image-placeholder")) {
    return true;
  }
  var txt = (el.textContent || "").replace(/\s+/g, " ").trim();
  if (txt.length > 80) return false;
  if (!/(bildplatzhalter|fotoplatzhalter|bild hochladen|foto hochladen|bild einfügen|foto einfügen|image placeholder)/i.test(txt)) {
    return false;
  }
  if (el.querySelector("svg")) return true;
  var inlineStyle = (el.getAttribute("style") || "").toLowerCase();
  if (inlineStyle.indexOf("dashed") !== -1) return true;
  if (el.style && el.style.aspectRatio) return true;
  var slotAttr = (el.getAttribute("data-slot") || "").toLowerCase();
  if (/(bild|foto|image|img|photo|portrait|visual|avatar|thumb|media)/i.test(slotAttr)) return true;
  var comp = (doc && doc.defaultView && doc.defaultView.getComputedStyle) ? doc.defaultView.getComputedStyle(el) : null;
  if (comp) {
    if (
      comp.borderStyle === "dashed" ||
      comp.borderTopStyle === "dashed" ||
      comp.borderRightStyle === "dashed" ||
      comp.borderBottomStyle === "dashed" ||
      comp.borderLeftStyle === "dashed"
    ) {
      return true;
    }
    if (comp.aspectRatio && comp.aspectRatio !== "auto") return true;
  }
  return false;
}

function acpBindImagePlaceholders(doc) {
  if (!doc || !doc.body || acpIsLightMode()) return 0;

  // A) Placeholder <img> with sibling overlay
  var phImgs = doc.querySelectorAll('img[data-acp-image="true"]');
  for (var ii = 0; ii < phImgs.length; ii++) {
    var phImg = phImgs[ii];
    if (!acpIsPlaceholderImg(phImg) || !phImg.parentElement) continue;
    var sibs = Array.from(phImg.parentElement.children);
    for (var si = 0; si < sibs.length; si++) {
      var sib = sibs[si];
      if (sib === phImg) continue;
      if (sib.matches && sib.matches('#acp-active-image-toolbar, #acp-active-image-handle, #acp-active-image-handle-right, #acp-active-image-handle-corner')) continue;
      var sTag = (sib.tagName || "").toLowerCase();
      if (["a", "button", "h1", "h2", "h3", "img", "video", "iframe", "script", "style"].indexOf(sTag) !== -1) continue;
      if (sib.querySelector("img, a, button, h1, h2, h3, video, iframe, form")) continue;
      var sibTxt = (sib.textContent || "").replace(/\s+/g, " ").trim();
      if (sibTxt.length <= 120 && (/(bildplatzhalter|fotoplatzhalter|bild hochladen|foto hochladen|bild einfügen|foto einfügen|image placeholder|porträt|portrait|\+)/i.test(sibTxt) || sib.querySelector("svg"))) {
        sib.setAttribute("data-acp-overlay-pass", "1");
        sib.style.pointerEvents = "none";
        sib.removeAttribute("contenteditable");
        sib.removeAttribute("data-acp-editable");
        var sibEditables = sib.querySelectorAll("[contenteditable], [data-acp-editable]");
        for (var se = 0; se < sibEditables.length; se++) {
          sibEditables[se].removeAttribute("contenteditable");
          sibEditables[se].removeAttribute("data-acp-editable");
        }
      }
    }
  }

  // B) Pure placeholder boxes without <img>
  var rawCands = doc.querySelectorAll("[data-acp-image-placeholder], [data-image-placeholder], section [data-slot], section div, section figure");
  var matches = [];
  for (var ci = 0; ci < rawCands.length; ci++) {
    var cand = rawCands[ci];
    if (cand.textContent && cand.textContent.length > 120 && !cand.hasAttribute("data-acp-image-placeholder") && !cand.hasAttribute("data-image-placeholder")) {
      continue;
    }
    if (acpIsImagePlaceholderContainer(cand, doc)) {
      matches.push(cand);
    }
  }

  function hasExplicitAttrOrSlot(el) {
    return el.hasAttribute("data-acp-image-placeholder") || el.hasAttribute("data-image-placeholder") || el.hasAttribute("data-slot");
  }

  var deduped = [];
  for (var mi = 0; mi < matches.length; mi++) {
    var m = matches[mi];
    var drop = false;
    for (var oi = 0; oi < matches.length; oi++) {
      if (oi === mi) continue;
      var other = matches[oi];
      if (m.contains(other) && hasExplicitAttrOrSlot(other)) {
        drop = true;
        break;
      }
      if (other.contains(m) && !hasExplicitAttrOrSlot(m)) {
        drop = true;
        break;
      }
    }
    if (!drop) deduped.push(m);
  }

  for (var bi = 0; bi < deduped.length; bi++) {
    var box = deduped[bi];
    box.setAttribute("data-acp-placeholder-box", "true");
    box.removeAttribute("contenteditable");
    box.removeAttribute("data-acp-editable");
    var boxEdits = box.querySelectorAll("[contenteditable], [data-acp-editable]");
    for (var be = 0; be < boxEdits.length; be++) {
      boxEdits[be].removeAttribute("contenteditable");
      boxEdits[be].removeAttribute("data-acp-editable");
    }
  }
  return deduped.length;
}

var ACP_REPEATABLE_UNIT_CLASSES = [
  "ref-project", "dl-card", "service-card", "feature-card", "pillar-card",
  "her-card", "sponsor-card", "team-card", "testimonial-card", "faq-item",
  "work-card", "net-card", "kunden-card", "wert-item", "content-card",
  "blog-card", "wp-blog-card", "partner-card", "project-card", "story-card",
  "member-card", "review-card", "post-card", "value-card", "benefit-card",
  "offer-card", "pricing-card", "step-card"
];
var ACP_UNIT_EXCLUDED_CLASSES = [
  "split-editorial", "split-grid", "hero-grid", "hero-modern-mosaic",
  "contact-layout", "footer-grid", "orig-shell", "ref-pair-grid", "ref-card",
  "hero-badge-card", "hero-media-card", "wp-partner-vcard", "sponsor-grid",
  "sponsor-quote-card", "form-card"
];
var ACP_INNER_GRID_CLASSES = [
  "ref-pair-grid", "wp-inner-grid", "wp-photo-grid", "gallery-grid", "photo-grid", "media-grid"
];
var ACP_PARENT_GRID_CLASSES = [
  "dl-grid", "grid-2", "grid-3", "grid-4", "cards-grid", "service-grid",
  "team-grid", "subservices-grid", "wp-tile-grid-2", "wp-card-grid"
];
var ACP_MAX_GRID_CARDS = 12;

function acpEnsureUnitGridPreviewCss(doc) {
  if (!doc || !doc.head) return;
  if (doc.getElementById("acp-unit-grid-preview-css")) return;
  var st = doc.createElement("style");
  st.id = "acp-unit-grid-preview-css";
  st.textContent =
    ':where([data-wp-grid="true"]){gap:24px;align-items:stretch;}' +
    '[data-wp-grid="true"]{display:grid !important;width:100%;box-sizing:border-box;}' +
    '[data-wp-grid="true"]>*{min-width:0;max-width:100%;}' +
    '[data-wp-grid="true"][data-wp-cols="1"]{grid-template-columns:minmax(0,1fr) !important;max-width:760px;margin-inline:auto;}' +
    '[data-wp-grid="true"][data-wp-cols="2"]{grid-template-columns:repeat(2,minmax(0,1fr)) !important;}' +
    '[data-wp-grid="true"][data-wp-cols="3"]{grid-template-columns:repeat(3,minmax(0,1fr)) !important;}' +
    '[data-wp-grid="true"][data-wp-cols="4"]{grid-template-columns:repeat(4,minmax(0,1fr)) !important;}' +
    '@media (max-width:900px){[data-wp-grid="true"][data-wp-cols="3"],[data-wp-grid="true"][data-wp-cols="4"]{grid-template-columns:repeat(2,minmax(0,1fr)) !important;}}' +
    '@media (max-width:768px){[data-wp-grid="true"][data-wp-cols="1"],[data-wp-grid="true"][data-wp-cols="2"],[data-wp-grid="true"][data-wp-cols="3"],[data-wp-grid="true"][data-wp-cols="4"]{grid-template-columns:minmax(0,1fr) !important;max-width:100%;}}' +
    ':where([data-wp-desc="true"]){margin:0.5rem 0 1.25rem;font-size:0.96rem;line-height:1.65;color:var(--text,inherit);}' +
    '[data-wp-desc="true"][data-wp-desc-align="center"]{max-width:820px;margin:-10px auto 22px;text-align:center;}' +
    '[data-wp-desc-hidden="true"]{display:none !important;}';
  doc.head.appendChild(st);
}

function acpElHasAnyClass(el, classList) {
  if (!el || !el.classList) return false;
  for (var i = 0; i < classList.length; i++) {
    if (el.classList.contains(classList[i])) return true;
  }
  return false;
}

function acpIsInsideExcludedUnitContext(el) {
  var cur = el;
  while (cur && cur.tagName) {
    var t = cur.tagName.toLowerCase();
    if (t === "body" || t === "html") break;
    if (t === "header" || t === "footer" || t === "nav" || t === "form") return true;
    if (cur.getAttribute && cur.getAttribute("data-wp-no-unit") === "true") return true;
    if (acpElHasAnyClass(cur, ACP_UNIT_EXCLUDED_CLASSES)) return true;
    cur = cur.parentElement;
  }
  return false;
}

function acpDiscoverRepeatableUnits(doc) {
  var found = [];
  if (!doc || !doc.body || acpIsLightMode()) return found;
  var topSecs = acpCollectTopLevelSectionNodes(doc);
  for (var si = 0; si < topSecs.length; si++) {
    var secEl = topSecs[si];
    var secId = String(secEl.getAttribute("data-section") || secEl.getAttribute("id") || "").trim();
    var secIdLow = secId.toLowerCase();
    var secTagLow = (secEl.tagName || "").toLowerCase();
    if (!secId || ACP_FIXED_SECTION_IDS[secIdLow] || secTagLow === "header" || secTagLow === "footer") continue;
    if (secEl.getAttribute("data-wp-no-unit") === "true") continue;

    var oldMarks = secEl.querySelectorAll("[data-acp-unit-item], [data-acp-unit-group]");
    for (var om = 0; om < oldMarks.length; om++) {
      oldMarks[om].removeAttribute("data-acp-unit-item");
      oldMarks[om].removeAttribute("data-acp-unit-group");
      oldMarks[om].classList.remove("acp-unit-hovered");
    }

    var allCandidates = secEl.querySelectorAll("[data-wp-item=\"true\"], " + ACP_REPEATABLE_UNIT_CLASSES.map(function(c) { return "." + c; }).join(", "));
    var groupBuckets = new Map();
    for (var ci = 0; ci < allCandidates.length; ci++) {
      var cand = allCandidates[ci];
      if (!cand.parentElement || cand === secEl) continue;
      if (acpIsInsideExcludedUnitContext(cand)) continue;
      if (cand.querySelector && cand.querySelector("form")) continue;
      var parentGroupKey = "";
      if (cand.getAttribute("data-wp-item") === "true") {
        parentGroupKey = "wp-item";
      } else {
        for (var ak = 0; ak < ACP_REPEATABLE_UNIT_CLASSES.length; ak++) {
          if (cand.classList && cand.classList.contains(ACP_REPEATABLE_UNIT_CLASSES[ak])) {
            parentGroupKey = "cls:" + ACP_REPEATABLE_UNIT_CLASSES[ak];
            break;
          }
        }
      }
      if (!parentGroupKey) continue;
      if (!groupBuckets.has(cand.parentElement)) groupBuckets.set(cand.parentElement, {});
      var mapObj = groupBuckets.get(cand.parentElement);
      if (!mapObj[parentGroupKey]) mapObj[parentGroupKey] = [];
      mapObj[parentGroupKey].push(cand);
    }

    var bucketList = [];
    groupBuckets.forEach(function(keyMap, parentNode) {
      var depth = 0;
      var walk = parentNode;
      while (walk && walk !== secEl) {
        depth++;
        walk = walk.parentElement;
      }
      bucketList.push({ parentNode: parentNode, keyMap: keyMap, depth: depth });
    });
    bucketList.sort(function(a, b) { return a.depth - b.depth; });

    for (var bi = 0; bi < bucketList.length; bi++) {
      var parentNode = bucketList[bi].parentNode;
      var keyMap = bucketList[bi].keyMap;
      var keys = Object.keys(keyMap);
      for (var ki = 0; ki < keys.length; ki++) {
        var gk = keys[ki];
        var items = keyMap[gk];
        var prevGroupContainer = (parentNode.getAttribute && parentNode.getAttribute("data-acp-unit-container") === gk);
        if (gk !== "wp-item" && items.length < 2 && !prevGroupContainer) continue;
        if (parentNode.setAttribute && items.length >= 2) parentNode.setAttribute("data-acp-unit-container", gk);
        var fullKey = secId + "::" + gk;
        for (var ui = 0; ui < items.length; ui++) {
          var unit = items[ui];
          if (unit.parentElement && unit.parentElement.closest && unit.parentElement.closest('[data-acp-unit-item="1"]')) continue;
          if (unit.querySelectorAll) {
            var nestedMarks = unit.querySelectorAll("[data-acp-unit-item], [data-acp-unit-group]");
            for (var nm = 0; nm < nestedMarks.length; nm++) {
              nestedMarks[nm].removeAttribute("data-acp-unit-item");
              nestedMarks[nm].removeAttribute("data-acp-unit-group");
              nestedMarks[nm].classList.remove("acp-unit-hovered");
            }
          }
          unit.setAttribute("data-acp-unit-item", "1");
          unit.setAttribute("data-acp-unit-group", fullKey);
          found.push(unit);
        }
      }
    }
  }
  return found;
}

function acpGetUnitGroupSiblings(unitEl) {
  if (!unitEl || !unitEl.parentElement) return [];
  var gKey = unitEl.getAttribute("data-acp-unit-group") || "";
  var kids = Array.from(unitEl.parentElement.children);
  return kids.filter(function(ch) {
    return ch.getAttribute && ch.getAttribute("data-acp-unit-item") === "1" && (ch.getAttribute("data-acp-unit-group") || "") === gKey;
  });
}

function acpGetGridCardChildren(gridEl) {
  if (!gridEl || !gridEl.children) return [];
  var out = [];
  var kids = gridEl.children;
  for (var i = 0; i < kids.length; i++) {
    var ch = kids[i];
    var t = (ch.tagName || "").toLowerCase();
    if (t === "script" || t === "style") continue;
    if (ch.getAttribute && (ch.getAttribute("data-studio-ignore") === "true" || ch.getAttribute("data-wp-desc") === "true")) continue;
    out.push(ch);
  }
  return out;
}

function acpResolveUnitGridTarget(doc, unitEl) {
  if (!doc || !unitEl) return null;
  var innerSel = '[data-wp-grid="true"], ' + ACP_INNER_GRID_CLASSES.map(function(c) { return "." + c; }).join(", ");
  var innerCands = unitEl.querySelectorAll ? unitEl.querySelectorAll(innerSel) : [];
  for (var i = 0; i < innerCands.length; i++) {
    var cand = innerCands[i];
    if (!cand || cand === unitEl || !unitEl.contains(cand)) continue;
    if (cand.closest && cand.closest('#acp-active-unit-toolbar, [data-studio-ignore="true"]')) continue;
    var cards = acpGetGridCardChildren(cand);
    if (cards.length >= 1) {
      return { mode: "inner", gridEl: cand, cards: cards };
    }
  }
  var parent = unitEl.parentElement;
  if (parent && parent.tagName) {
    var pTag = parent.tagName.toLowerCase();
    var isLandmark = (pTag === "section" || pTag === "main" || pTag === "body" || pTag === "html" || pTag === "header" || pTag === "footer" || pTag === "nav");
    if (!isLandmark && !acpElHasAnyClass(parent, ACP_UNIT_EXCLUDED_CLASSES)) {
      var hasParentGridMarker = parent.getAttribute("data-wp-grid") === "true" || parent.hasAttribute("data-wp-cols") || acpElHasAnyClass(parent, ACP_PARENT_GRID_CLASSES);
      var isComputedGrid = false;
      try {
        var win = doc.defaultView || window;
        var cs = win.getComputedStyle(parent);
        if (cs && cs.display === "grid") {
          var tracks = String(cs.gridTemplateColumns || "").trim().split(/\s+/).filter(Boolean);
          if (tracks.length >= 2) isComputedGrid = true;
        }
      } catch (_) {}
      if (hasParentGridMarker || isComputedGrid) {
        return { mode: "parent", gridEl: parent, cards: acpGetUnitGroupSiblings(unitEl) };
      }
    }
  }
  return null;
}

function acpGetCurrentGridCols(doc, gridEl, cardCount) {
  if (!gridEl) return 2;
  var attrVal = parseInt(String(gridEl.getAttribute("data-wp-cols") || ""), 10);
  if (attrVal >= 1 && attrVal <= 4) return attrVal;
  try {
    var win = doc.defaultView || window;
    var cs = win.getComputedStyle(gridEl);
    var gtc = String((cs && cs.gridTemplateColumns) || "").trim();
    if (gtc && gtc !== "none") {
      var tracks = gtc.split(/\s+/).filter(Boolean);
      if (tracks.length >= 1) return Math.max(1, Math.min(4, tracks.length));
    }
  } catch (_) {}
  return Math.max(1, Math.min(4, cardCount || 2));
}

function acpSupportsUnitDescription(unitEl) {
  if (!unitEl || !unitEl.tagName) return false;
  var t = unitEl.tagName.toLowerCase();
  if (t === "details") return false;
  if (unitEl.classList && unitEl.classList.contains("faq-item")) return false;
  return true;
}

function acpFindUnitDescriptionEl(unitEl, innerGridEl) {
  if (!unitEl || !unitEl.querySelectorAll) return null;
  var explicit = unitEl.querySelectorAll('[data-wp-desc="true"]');
  for (var i = 0; i < explicit.length; i++) {
    if (innerGridEl && innerGridEl.contains(explicit[i])) continue;
    return explicit[i];
  }
  var kids = unitEl.children || [];
  for (var k = 0; k < kids.length; k++) {
    var ch = kids[k];
    if (innerGridEl && (ch === innerGridEl || innerGridEl.contains(ch))) continue;
    if ((ch.tagName || "").toLowerCase() === "p" && !ch.classList.contains("card-cta-wrap") && !ch.querySelector("a.btn, button")) {
      return ch;
    }
  }
  var clsMatch = unitEl.querySelectorAll('p[data-slot$="_desc"], p[data-slot$="-desc"], .ref-project-desc, .card-desc, .dl-card-desc');
  for (var m = 0; m < clsMatch.length; m++) {
    if (innerGridEl && innerGridEl.contains(clsMatch[m])) continue;
    return clsMatch[m];
  }
  return null;
}

function acpMarkUnitSectionDirty(doc, unitEl) {
  var secInfo = acpResolveInlineSection(unitEl);
  if (!secInfo) return false;
  acpDirtySections.add(secInfo.id);
  acpUnitEditedSections.add(secInfo.id);
  secInfo.el.classList.add("acp-inline-dirty-section");
  if (typeof acpUpdateInlineEditStatus === "function") acpUpdateInlineEditStatus();
  return true;
}

function acpAddGridCard(doc, unitEl) {
  if (!doc || !unitEl || acpIsLightMode()) return null;
  var gridInfo = acpResolveUnitGridTarget(doc, unitEl);
  if (!gridInfo || gridInfo.mode !== "inner" || !unitEl.contains(gridInfo.gridEl)) return null;
  if (gridInfo.cards.length >= ACP_MAX_GRID_CARDS) {
    if (typeof acpShowToast === "function") acpShowToast("Maximal " + ACP_MAX_GRID_CARDS + " Karten pro Raster moeglich.", 3500);
    return null;
  }
  var secInfo = acpResolveInlineSection(unitEl);
  if (!secInfo) return null;
  try { if (typeof doc._acpDeselectImage === "function") doc._acpDeselectImage(); } catch (_) {}
  try { if (typeof acpDeselectInlineLink === "function") acpDeselectInlineLink(); } catch (_) {}

  var lastCard = gridInfo.cards[gridInfo.cards.length - 1];
  var clone = lastCard.cloneNode(true);
  clone.classList.remove("acp-unit-hovered", "acp-unit-dragging", "acp-img-selected", "acp-placeholder-selected", "acp-link-selected");
  var used = acpCollectUsedDocIdentifiers(doc);
  acpMakeCloneUniqueAttributes(clone, used.slots, used.ids, {
    assignMissingImgSlots: true,
    downgradeH1: true,
    slotPrefix: secInfo.id + "-card"
  });
  gridInfo.gridEl.appendChild(clone);
  var newCount = acpGetGridCardChildren(gridInfo.gridEl).length;
  gridInfo.gridEl.setAttribute("data-wp-grid", "true");
  gridInfo.gridEl.setAttribute("data-wp-cols", String(Math.min(4, Math.max(1, newCount))));
  acpEnsureUnitGridPreviewCss(doc);
  if (typeof acpApplyEditableSelectorsToRoot === "function") {
    acpApplyEditableSelectorsToRoot(clone);
  }
  var cloneImgs = clone.querySelectorAll ? clone.querySelectorAll("img") : [];
  for (var i = 0; i < cloneImgs.length; i++) cloneImgs[i].setAttribute("data-acp-image", "true");
  if (typeof acpBindImagePlaceholders === "function") acpBindImagePlaceholders(doc);
  acpMarkUnitSectionDirty(doc, unitEl);
  acpRefreshUnitToolbarPosition(doc);
  return clone;
}

function acpRemoveGridCard(doc, unitEl) {
  if (!doc || !unitEl || acpIsLightMode()) return false;
  var gridInfo = acpResolveUnitGridTarget(doc, unitEl);
  if (!gridInfo || gridInfo.mode !== "inner" || !unitEl.contains(gridInfo.gridEl)) return false;
  if (gridInfo.cards.length <= 1) return false;
  var victim = gridInfo.cards[gridInfo.cards.length - 1];
  try {
    if (doc._acpSelectedImage && victim.contains(doc._acpSelectedImage) && typeof doc._acpDeselectImage === "function") {
      doc._acpDeselectImage();
    }
  } catch (_) {}
  try {
    if (typeof acpDeselectInlineLink === "function") acpDeselectInlineLink();
  } catch (_) {}
  var prevCols = parseInt(String(gridInfo.gridEl.getAttribute("data-wp-cols") || ""), 10) || acpGetCurrentGridCols(doc, gridInfo.gridEl, gridInfo.cards.length);
  gridInfo.gridEl.removeChild(victim);
  var newCount = acpGetGridCardChildren(gridInfo.gridEl).length;
  gridInfo.gridEl.setAttribute("data-wp-grid", "true");
  if (newCount <= 1) {
    gridInfo.gridEl.setAttribute("data-wp-cols", "1");
  } else if (prevCols > newCount) {
    gridInfo.gridEl.setAttribute("data-wp-cols", String(Math.min(4, newCount)));
  } else {
    gridInfo.gridEl.setAttribute("data-wp-cols", String(Math.max(1, Math.min(4, prevCols))));
  }
  acpEnsureUnitGridPreviewCss(doc);
  acpMarkUnitSectionDirty(doc, unitEl);
  acpRefreshUnitToolbarPosition(doc);
  return true;
}

function acpSetGridCols(doc, unitEl, cols) {
  if (!doc || !unitEl || acpIsLightMode()) return false;
  var cNum = parseInt(String(cols), 10);
  if (!(cNum >= 1 && cNum <= 4)) return false;
  var gridInfo = acpResolveUnitGridTarget(doc, unitEl);
  if (!gridInfo || !gridInfo.gridEl) return false;
  if (gridInfo.gridEl.getAttribute("data-wp-grid") === "true" && gridInfo.gridEl.getAttribute("data-wp-cols") === String(cNum)) {
    return true;
  }
  gridInfo.gridEl.setAttribute("data-wp-grid", "true");
  gridInfo.gridEl.setAttribute("data-wp-cols", String(cNum));
  acpEnsureUnitGridPreviewCss(doc);
  acpMarkUnitSectionDirty(doc, unitEl);
  acpRefreshUnitToolbarPosition(doc);
  return true;
}

function acpToggleUnitDescription(doc, unitEl) {
  if (!doc || !unitEl || acpIsLightMode() || !acpSupportsUnitDescription(unitEl)) return null;
  var gridInfo = acpResolveUnitGridTarget(doc, unitEl);
  var innerGridEl = (gridInfo && gridInfo.mode === "inner") ? gridInfo.gridEl : null;
  var descEl = acpFindUnitDescriptionEl(unitEl, innerGridEl);
  acpEnsureUnitGridPreviewCss(doc);

  if (descEl) {
    var isHidden = descEl.hasAttribute("hidden") || descEl.getAttribute("data-wp-desc-hidden") === "true";
    descEl.setAttribute("data-wp-desc", "true");
    if (isHidden) {
      descEl.removeAttribute("hidden");
      descEl.removeAttribute("data-wp-desc-hidden");
      descEl.setAttribute("contenteditable", "true");
      descEl.setAttribute("data-acp-editable", "true");
      try { descEl.focus(); } catch (_) {}
    } else {
      descEl.setAttribute("data-wp-desc-hidden", "true");
      descEl.setAttribute("hidden", "");
      descEl.removeAttribute("contenteditable");
      descEl.removeAttribute("data-acp-editable");
    }
    acpMarkUnitSectionDirty(doc, unitEl);
    acpRefreshUnitToolbarPosition(doc);
    return descEl;
  }

  var secInfo = acpResolveInlineSection(unitEl);
  var used = acpCollectUsedDocIdentifiers(doc);
  var newSlot = acpNextUniqueSlugValue((secInfo ? secInfo.id : "unit") + "_desc", "desc", used.slots, 72);
  var pEl = doc.createElement("p");
  pEl.setAttribute("data-wp-desc", "true");
  pEl.setAttribute("data-slot", newSlot);
  pEl.textContent = ACP_UNIT_DESC_PLACEHOLDER;

  var heading = unitEl.querySelector("h1, h2, h3, h4");
  try {
    if (heading) {
      var hStyle = (doc.defaultView || window).getComputedStyle(heading);
      if (hStyle && hStyle.textAlign === "center") {
        pEl.setAttribute("data-wp-desc-align", "center");
      }
    }
  } catch (_) {}

  if (innerGridEl && innerGridEl.parentElement === unitEl) {
    unitEl.insertBefore(pEl, innerGridEl);
  } else if (heading && heading.parentElement === unitEl) {
    unitEl.insertBefore(pEl, heading.nextSibling);
  } else {
    var ctaAnchor = unitEl.querySelector(".card-cta, .card-cta-wrap, a.btn, button");
    if (ctaAnchor && ctaAnchor.parentElement === unitEl) {
      unitEl.insertBefore(pEl, ctaAnchor);
    } else {
      unitEl.appendChild(pEl);
    }
  }
  pEl.setAttribute("contenteditable", "true");
  pEl.setAttribute("data-acp-editable", "true");
  acpMarkUnitSectionDirty(doc, unitEl);
  acpRefreshUnitToolbarPosition(doc);
  try {
    pEl.focus();
    var win = doc.defaultView || window;
    if (win.getSelection && doc.createRange) {
      var rng = doc.createRange();
      rng.selectNodeContents(pEl);
      var sel = win.getSelection();
      sel.removeAllRanges();
      sel.addRange(rng);
    }
  } catch (_) {}
  return pEl;
}

function acpReorderUnitInGroup(doc, unitEl, targetUnitEl, insertAfter) {
  if (!doc || !unitEl || !targetUnitEl || unitEl === targetUnitEl || acpIsLightMode()) return false;
  if (!unitEl.parentElement || unitEl.parentElement !== targetUnitEl.parentElement) return false;
  var g1 = unitEl.getAttribute("data-acp-unit-group") || "";
  var g2 = targetUnitEl.getAttribute("data-acp-unit-group") || "";
  if (!g1 || g1 !== g2) return false;
  var sibs = acpGetUnitGroupSiblings(unitEl);
  var srcIdx = sibs.indexOf(unitEl);
  var tgtIdx = sibs.indexOf(targetUnitEl);
  if (srcIdx === -1 || tgtIdx === -1) return false;
  var refNode = insertAfter ? targetUnitEl.nextSibling : targetUnitEl;
  if (refNode === unitEl || (insertAfter && srcIdx === tgtIdx + 1) || (!insertAfter && srcIdx === tgtIdx - 1)) {
    return false;
  }
  unitEl.parentElement.insertBefore(unitEl, refNode);
  acpMarkUnitSectionDirty(doc, unitEl);
  acpRefreshUnitToolbarPosition(doc);
  return true;
}

function acpCancelUnitDrag(doc) {
  if (!doc) return;
  var st = doc._acpUnitDragState;
  if (st && st.cleanup) {
    try { st.cleanup(); } catch (_) {}
  }
  doc._acpUnitDragState = null;
  var ind = doc.getElementById("acp-unit-drop-indicator");
  if (ind && ind.parentNode) ind.parentNode.removeChild(ind);
  var draggingEls = doc.querySelectorAll ? doc.querySelectorAll(".acp-unit-dragging") : [];
  for (var i = 0; i < draggingEls.length; i++) draggingEls[i].classList.remove("acp-unit-dragging");
  if (doc.body && doc.body.classList) doc.body.classList.remove("acp-unit-drag-active");
  doc._acpUnitToolbarHovered = false;
}

function acpStartUnitDrag(doc, unitEl, downEvent) {
  if (!doc || !unitEl || !unitEl.parentElement || acpIsLightMode()) return;
  var sibs = acpGetUnitGroupSiblings(unitEl);
  if (sibs.length <= 1) return;
  acpCancelUnitToolbarHide(doc);
  acpCancelUnitDrag(doc);
  var win = doc.defaultView || window;

  var state = {
    unitEl: unitEl,
    siblings: sibs,
    startX: downEvent.clientX || 0,
    startY: downEvent.clientY || 0,
    active: false,
    targetEl: null,
    insertAfter: false,
    cleanup: null
  };

  function ensureIndicator() {
    var ind = doc.getElementById("acp-unit-drop-indicator");
    if (!ind) {
      ind = doc.createElement("div");
      ind.id = "acp-unit-drop-indicator";
      ind.setAttribute("data-studio-ignore", "true");
      doc.body.appendChild(ind);
    }
    return ind;
  }

  function updateTarget(cx, cy) {
    var best = null;
    var bestDist = Infinity;
    for (var i = 0; i < state.siblings.length; i++) {
      var s = state.siblings[i];
      if (!s.isConnected) continue;
      var r = s.getBoundingClientRect();
      var midX = (r.left + r.right) / 2;
      var midY = (r.top + r.bottom) / 2;
      var dist = Math.hypot(cx - midX, cy - midY);
      if (dist < bestDist) {
        bestDist = dist;
        best = { el: s, rect: r };
      }
    }
    if (!best || best.el === unitEl) {
      state.targetEl = null;
      var oldInd = doc.getElementById("acp-unit-drop-indicator");
      if (oldInd) oldInd.style.display = "none";
      return;
    }
    var sameRowCount = 0;
    for (var j = 0; j < state.siblings.length; j++) {
      var sr = state.siblings[j].getBoundingClientRect();
      if (Math.abs(sr.top - best.rect.top) < 20) sameRowCount++;
    }
    var ind = ensureIndicator();
    ind.style.display = "block";
    if (sameRowCount >= 2) {
      var afterH = cx > (best.rect.left + best.rect.right) / 2;
      state.targetEl = best.el;
      state.insertAfter = afterH;
      ind.style.top = Math.round(best.rect.top) + "px";
      ind.style.left = Math.round(afterH ? best.rect.right - 2 : best.rect.left - 2) + "px";
      ind.style.width = "4px";
      ind.style.height = Math.max(24, Math.round(best.rect.height)) + "px";
    } else {
      var afterV = cy > (best.rect.top + best.rect.bottom) / 2;
      state.targetEl = best.el;
      state.insertAfter = afterV;
      ind.style.left = Math.round(best.rect.left) + "px";
      ind.style.top = Math.round(afterV ? best.rect.bottom - 2 : best.rect.top - 2) + "px";
      ind.style.width = Math.max(40, Math.round(best.rect.width)) + "px";
      ind.style.height = "4px";
    }
  }

  function onMove(ev) {
    if (doc._acpUnitDragState !== state) return;
    var dx = (ev.clientX || 0) - state.startX;
    var dy = (ev.clientY || 0) - state.startY;
    if (!state.active) {
      if (Math.hypot(dx, dy) < 6) return;
      state.active = true;
      unitEl.classList.add("acp-unit-dragging");
      if (doc.body && doc.body.classList) doc.body.classList.add("acp-unit-drag-active");
    }
    var vh = win.innerHeight || 667;
    if ((ev.clientY || 0) < 56) {
      try { win.scrollBy(0, -24); } catch (_) {}
    } else if ((ev.clientY || 0) > vh - 56) {
      try { win.scrollBy(0, 24); } catch (_) {}
    }
    try {
      if (window !== win && window.document) {
        var frameEl = document.getElementById("acp-widget-viewport");
        if (frameEl) {
          var fRect = frameEl.getBoundingClientRect();
          var parentY = fRect.top + (ev.clientY || 0);
          var pVh = window.innerHeight || 667;
          if (parentY < 72) window.scrollBy(0, -24);
          else if (parentY > pVh - 56) window.scrollBy(0, 24);
        }
      }
    } catch (_) {}
    updateTarget(ev.clientX || 0, ev.clientY || 0);
  }

  function onUp(ev) {
    if (doc._acpUnitDragState !== state) return;
    var wasActive = state.active;
    var tgt = state.targetEl;
    var after = state.insertAfter;
    acpCancelUnitDrag(doc);
    if (wasActive) {
      doc._acpUnitJustDragged = true;
      setTimeout(function() { doc._acpUnitJustDragged = false; }, 0);
      if (tgt && tgt !== unitEl) {
        acpReorderUnitInGroup(doc, unitEl, tgt, after);
      }
      acpRefreshUnitToolbarPosition(doc);
    }
  }

  function onCancel() {
    if (doc._acpUnitDragState === state) acpCancelUnitDrag(doc);
  }

  function onKey(ev) {
    if (ev && ev.key === "Escape" && doc._acpUnitDragState === state) {
      ev.preventDefault();
      ev.stopPropagation();
      if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
      acpCancelUnitDrag(doc);
    }
  }

  state.cleanup = function() {
    doc.removeEventListener("pointermove", onMove, true);
    doc.removeEventListener("pointerup", onUp, true);
    doc.removeEventListener("pointercancel", onCancel, true);
    doc.removeEventListener("keydown", onKey, true);
    try { if (window.document && window.document !== doc) window.document.removeEventListener("keydown", onKey, true); } catch (_) {}
    try { win.removeEventListener("blur", onCancel); } catch (_) {}
  };

  doc._acpUnitDragState = state;
  doc.addEventListener("pointermove", onMove, true);
  doc.addEventListener("pointerup", onUp, true);
  doc.addEventListener("pointercancel", onCancel, true);
  doc.addEventListener("keydown", onKey, true);
  try { if (window.document && window.document !== doc) window.document.addEventListener("keydown", onKey, true); } catch (_) {}
  try { win.addEventListener("blur", onCancel); } catch (_) {}
}

function acpRefreshUnitToolbarPosition(doc, opts) {
  if (!doc || !doc.body) return;
  var tb = doc.getElementById("acp-active-unit-toolbar");
  if (!tb) return;
  var activeUnit = doc._acpActiveUnitEl;
  if (!activeUnit || !activeUnit.isConnected || acpIsLightMode()) {
    tb.style.display = "none";
    return;
  }
  var sibs = acpGetUnitGroupSiblings(activeUnit);
  var idx = sibs.indexOf(activeUnit);
  if (idx === -1) {
    tb.style.display = "none";
    return;
  }
  var btnDrag = tb.querySelector('[data-unit-act="drag"]');
  var btnUp = tb.querySelector('[data-unit-act="up"]');
  var btnDown = tb.querySelector('[data-unit-act="down"]');
  var btnRemove = tb.querySelector('[data-unit-act="remove"]');
  if (btnDrag) btnDrag.disabled = (sibs.length <= 1);
  if (btnUp) btnUp.disabled = (idx <= 0);
  if (btnDown) btnDown.disabled = (idx >= sibs.length - 1);
  if (btnRemove) {
    btnRemove.disabled = (sibs.length <= 1);
    btnRemove.title = sibs.length <= 1 ? "Mindestens eine Einheit muss erhalten bleiben" : "Einheit löschen";
  }

  var gridInfo = acpResolveUnitGridTarget(doc, activeUnit);
  var btnCardAdd = tb.querySelector('[data-unit-act="card-add"]');
  var btnCardRem = tb.querySelector('[data-unit-act="card-remove"]');
  var colsWrap = tb.querySelector('[data-unit-cols-wrap="1"]');
  var gridSep = tb.querySelector('[data-unit-sep-grid="1"]');
  var isInner = Boolean(gridInfo && gridInfo.mode === "inner");
  if (btnCardAdd) {
    btnCardAdd.style.display = isInner ? "inline-flex" : "none";
    btnCardAdd.disabled = isInner ? (gridInfo.cards.length >= ACP_MAX_GRID_CARDS) : true;
  }
  if (btnCardRem) {
    btnCardRem.style.display = isInner ? "inline-flex" : "none";
    btnCardRem.disabled = isInner ? (gridInfo.cards.length <= 1) : true;
  }
  if (colsWrap) {
    colsWrap.style.display = gridInfo ? "inline-flex" : "none";
    if (gridInfo) {
      var curCols = acpGetCurrentGridCols(doc, gridInfo.gridEl, gridInfo.cards.length);
      var colBtns = colsWrap.querySelectorAll('[data-unit-act="cols"]');
      for (var cb = 0; cb < colBtns.length; cb++) {
        var cVal = parseInt(String(colBtns[cb].getAttribute("data-cols") || "0"), 10);
        colBtns[cb].classList.toggle("is-active", cVal === curCols);
      }
    }
  }

  var btnDesc = tb.querySelector('[data-unit-act="desc-toggle"]');
  var descSupported = acpSupportsUnitDescription(activeUnit);
  if (btnDesc) {
    btnDesc.style.display = descSupported ? "inline-flex" : "none";
    if (descSupported) {
      var dEl = acpFindUnitDescriptionEl(activeUnit, isInner ? gridInfo.gridEl : null);
      var dVisible = Boolean(dEl && !dEl.hasAttribute("hidden") && dEl.getAttribute("data-wp-desc-hidden") !== "true");
      btnDesc.textContent = dVisible ? "− Beschreibung" : "+ Beschreibung";
      btnDesc.title = dVisible ? "Beschreibungstext dieser Einheit ausblenden" : "Optionalen Beschreibungstext einblenden";
    }
  }
  if (gridSep) gridSep.style.display = (gridInfo || descSupported) ? "inline-block" : "none";

  var win = doc.defaultView || window;
  var rect = activeUnit.getBoundingClientRect();
  var visTop = rect.top;
  var visBottom = rect.bottom;
  var visH = win.innerHeight || 900;
  try {
    if (window !== win && window.document) {
      var frameEl = document.getElementById("acp-widget-viewport");
      if (frameEl && frameEl.contentDocument === doc) {
        var fRect = frameEl.getBoundingClientRect();
        visTop = fRect.top + rect.top;
        visBottom = fRect.top + rect.bottom;
        visH = window.innerHeight || 900;
      }
    }
  } catch (_) {}
  var cullOffscreen = Boolean(opts && opts.cullOffscreen === true);
  if (rect.width === 0 || rect.height === 0 || (cullOffscreen && (visBottom < 0 || visTop > visH))) {
    tb.style.display = "none";
    return;
  }
  tb.style.display = "inline-flex";
  var tbRect = tb.getBoundingClientRect();
  var tbW = Math.max(180, tbRect.width || tb.offsetWidth || 260);
  var tbH = Math.max(28, tbRect.height || tb.offsetHeight || 34);
  var scrollX = win.scrollX || 0;
  var scrollY = win.scrollY || 0;
  var clientW = (doc.documentElement && doc.documentElement.clientWidth) ? doc.documentElement.clientWidth : (win.innerWidth || 375);
  var rawTop = rect.top + scrollY - tbH - 6;
  if (rect.top < tbH + 10) {
    rawTop = (rect.height < 140) ? (rect.bottom + scrollY + 6) : (rect.top + scrollY + 6);
  }
  var rawLeft = rect.right + scrollX - tbW;
  var minLeft = scrollX + 4;
  var maxLeft = Math.max(minLeft, scrollX + clientW - tbW - 4);
  tb.style.top = Math.max(4, Math.round(rawTop)) + "px";
  tb.style.left = Math.round(Math.max(minLeft, Math.min(rawLeft, maxLeft))) + "px";
}

function acpIsInsideEditorOverlay(el) {
  return Boolean(el && el.closest && el.closest('#acp-active-unit-toolbar, #acp-active-image-toolbar, .acp-image-handle, [id^="acp-active-image-handle"], [data-studio-ignore="true"]'));
}

function acpHasActiveEditableFocusInUnit(doc, unitEl) {
  if (!doc || !unitEl || !doc.activeElement) return false;
  var ae = doc.activeElement;
  if (!unitEl.contains(ae)) return false;
  if (ae.isContentEditable === true) return true;
  var ceAttr = ae.getAttribute ? ae.getAttribute("contenteditable") : null;
  if (ceAttr === "true" || ceAttr === "") return true;
  var tag = (ae.tagName || "").toUpperCase();
  return (tag === "INPUT" || tag === "TEXTAREA");
}

function acpCancelUnitToolbarHide(doc) {
  if (!doc) return;
  if (doc._acpUnitHideTimer) {
    try { clearTimeout(doc._acpUnitHideTimer); } catch (_) {}
    doc._acpUnitHideTimer = null;
  }
}

function acpClearActiveUnitToolbar(doc) {
  if (!doc) return;
  acpCancelUnitToolbarHide(doc);
  doc._acpUnitToolbarHovered = false;
  if (doc._acpActiveUnitEl) {
    try { doc._acpActiveUnitEl.classList.remove("acp-unit-hovered"); } catch (_) {}
  }
  doc._acpActiveUnitEl = null;
  var tb = doc.getElementById ? doc.getElementById("acp-active-unit-toolbar") : null;
  if (tb) tb.style.display = "none";
}

function acpScheduleUnitToolbarHide(doc, delayMs) {
  if (!doc || doc._acpUnitDragState || doc._acpUnitToolbarHovered) return;
  if (acpHasActiveEditableFocusInUnit(doc, doc._acpActiveUnitEl)) return;
  acpCancelUnitToolbarHide(doc);
  var ms = (typeof delayMs === "number" && delayMs >= 0) ? delayMs : 180;
  doc._acpUnitHideTimer = setTimeout(function() {
    doc._acpUnitHideTimer = null;
    if (!doc || doc._acpUnitDragState || doc._acpUnitToolbarHovered) return;
    if (acpHasActiveEditableFocusInUnit(doc, doc._acpActiveUnitEl)) return;
    acpClearActiveUnitToolbar(doc);
  }, ms);
}

function acpSetActiveUnitForToolbar(doc, unitEl) {
  if (!doc || !doc.body || acpIsLightMode()) return;
  acpCancelUnitToolbarHide(doc);
  if (!unitEl) {
    acpClearActiveUnitToolbar(doc);
    return;
  }
  if (doc._acpActiveUnitEl && doc._acpActiveUnitEl !== unitEl) {
    try { doc._acpActiveUnitEl.classList.remove("acp-unit-hovered"); } catch (_) {}
  }
  doc._acpActiveUnitEl = unitEl;
  if (unitEl.classList) unitEl.classList.add("acp-unit-hovered");
  acpRefreshUnitToolbarPosition(doc);
}

function acpDuplicateUnit(doc, unitEl, pos) {
  if (!doc || !unitEl || !unitEl.parentElement || acpIsLightMode()) return null;
  try { if (typeof doc._acpDeselectImage === "function") doc._acpDeselectImage(); } catch (_) {}
  try { if (typeof acpDeselectInlineLink === "function") acpDeselectInlineLink(); } catch (_) {}
  var secInfo = acpResolveInlineSection(unitEl);
  if (!secInfo) return null;
  var used = acpCollectUsedDocIdentifiers(doc);
  var clone = unitEl.cloneNode(true);
  clone.classList.remove("acp-unit-hovered", "acp-unit-dragging", "acp-img-selected", "acp-placeholder-selected", "acp-link-selected");
  acpMakeCloneUniqueAttributes(clone, used.slots, used.ids, { assignMissingImgSlots: false, downgradeH1: false });
  if (pos === "before") {
    unitEl.parentElement.insertBefore(clone, unitEl);
  } else {
    unitEl.parentElement.insertBefore(clone, unitEl.nextSibling);
  }
  acpDiscoverRepeatableUnits(doc);
  if (typeof acpApplyEditableSelectorsToRoot === "function") {
    acpApplyEditableSelectorsToRoot(clone);
  }
  if (!acpIsLightMode() && clone.querySelectorAll) {
    var cloneImgs = clone.querySelectorAll("img");
    for (var i = 0; i < cloneImgs.length; i++) cloneImgs[i].setAttribute("data-acp-image", "true");
    if (typeof acpBindImagePlaceholders === "function") acpBindImagePlaceholders(doc);
  }
  acpMarkUnitSectionDirty(doc, clone);
  acpSetActiveUnitForToolbar(doc, clone);
  return clone;
}

function acpMoveUnit(doc, unitEl, dir) {
  if (!doc || !unitEl || !unitEl.parentElement || acpIsLightMode()) return false;
  var sibs = acpGetUnitGroupSiblings(unitEl);
  var idx = sibs.indexOf(unitEl);
  if (idx === -1) return false;
  if (dir === "up" && idx > 0) {
    unitEl.parentElement.insertBefore(unitEl, sibs[idx - 1]);
  } else if (dir === "down" && idx < sibs.length - 1) {
    unitEl.parentElement.insertBefore(sibs[idx + 1], unitEl);
  } else {
    return false;
  }
  acpMarkUnitSectionDirty(doc, unitEl);
  acpRefreshUnitToolbarPosition(doc);
  return true;
}

function acpRemoveUnit(doc, unitEl) {
  if (!doc || !unitEl || !unitEl.parentElement || acpIsLightMode()) return false;
  var sibs = acpGetUnitGroupSiblings(unitEl);
  if (sibs.length <= 1) return false;
  try { if (typeof doc._acpDeselectImage === "function") doc._acpDeselectImage(); } catch (_) {}
  try { if (typeof acpDeselectInlineLink === "function") acpDeselectInlineLink(); } catch (_) {}
  var secInfo = acpResolveInlineSection(unitEl);
  var idx = sibs.indexOf(unitEl);
  var nextFocus = sibs[idx + 1] || sibs[idx - 1] || null;
  unitEl.parentElement.removeChild(unitEl);
  if (secInfo) {
    acpDirtySections.add(secInfo.id);
    acpUnitEditedSections.add(secInfo.id);
    secInfo.el.classList.add("acp-inline-dirty-section");
    if (typeof acpUpdateInlineEditStatus === "function") acpUpdateInlineEditStatus();
  }
  acpDiscoverRepeatableUnits(doc);
  acpSetActiveUnitForToolbar(doc, nextFocus);
  return true;
}

function acpInitUnitToolbarForIframe(doc) {
  if (!doc || !doc.body || acpIsLightMode()) return;
  acpDiscoverRepeatableUnits(doc);
  var tb = doc.getElementById("acp-active-unit-toolbar");
  if (!tb) {
    tb = doc.createElement("div");
    tb.id = "acp-active-unit-toolbar";
    tb.className = "acp-unit-toolbar";
    tb.setAttribute("data-studio-ignore", "true");
    tb.style.display = "none";
    tb.innerHTML =
      '<button type="button" class="acp-unit-tb-btn acp-unit-drag-handle" data-unit-act="drag" aria-label="Einheit ziehen" title="Einheit innerhalb dieser Gruppe ziehen"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="18" r="1"/></svg></button>' +
      '<button type="button" class="acp-unit-tb-btn" data-unit-act="before" title="Einheit darüber duplizieren">+ Darüber</button>' +
      '<button type="button" class="acp-unit-tb-btn" data-unit-act="after" title="Einheit darunter duplizieren">+ Darunter</button>' +
      '<button type="button" class="acp-unit-tb-btn" data-unit-act="up" aria-label="Nach oben" title="Einheit nach oben verschieben"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg></button>' +
      '<button type="button" class="acp-unit-tb-btn" data-unit-act="down" aria-label="Nach unten" title="Einheit nach unten verschieben"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></svg></button>' +
      '<button type="button" class="acp-unit-tb-btn is-danger" data-unit-act="remove" title="Einheit löschen">Löschen</button>' +
      '<span class="acp-unit-tb-sep" data-unit-sep-grid="1"></span>' +
      '<button type="button" class="acp-unit-tb-btn" data-unit-act="card-add" title="Weitere Karte im Raster hinzufügen">+ Karte</button>' +
      '<button type="button" class="acp-unit-tb-btn" data-unit-act="card-remove" title="Letzte Karte im Raster entfernen">− Karte</button>' +
      '<span class="acp-unit-cols-group" data-unit-cols-wrap="1" role="group" aria-label="Spalten">' +
        '<button type="button" class="acp-unit-tb-btn acp-unit-col-btn" data-unit-act="cols" data-cols="1" title="1 Spalte">1</button>' +
        '<button type="button" class="acp-unit-tb-btn acp-unit-col-btn" data-unit-act="cols" data-cols="2" title="2 Spalten">2</button>' +
        '<button type="button" class="acp-unit-tb-btn acp-unit-col-btn" data-unit-act="cols" data-cols="3" title="3 Spalten">3</button>' +
        '<button type="button" class="acp-unit-tb-btn acp-unit-col-btn" data-unit-act="cols" data-cols="4" title="4 Spalten">4</button>' +
      '</span>' +
      '<button type="button" class="acp-unit-tb-btn" data-unit-act="desc-toggle" title="Optionalen Beschreibungstext einblenden">+ Beschreibung</button>';
    doc.body.appendChild(tb);
  }
  if (!tb._acpHoverBound) {
    tb._acpHoverBound = true;
    tb.addEventListener("mouseenter", function() {
      doc._acpUnitToolbarHovered = true;
      acpCancelUnitToolbarHide(doc);
    });
    tb.addEventListener("mouseleave", function() {
      doc._acpUnitToolbarHovered = false;
      acpScheduleUnitToolbarHide(doc, 180);
    });
    tb.addEventListener("pointerdown", function() {
      acpCancelUnitToolbarHide(doc);
    }, true);
  }
  if (!doc._acpUnitDelegated) {
    doc._acpUnitDelegated = true;
    doc.body.addEventListener("mouseover", function(e) {
      if (!acpInlineEditActive || acpIsLightMode() || doc._acpUnitDragState) return;
      if (acpIsInsideEditorOverlay(e.target)) {
        acpCancelUnitToolbarHide(doc);
        return;
      }
      doc._acpUnitToolbarHovered = false;
      var u = e.target && e.target.closest ? e.target.closest('[data-acp-unit-item="1"]') : null;
      if (u) {
        acpCancelUnitToolbarHide(doc);
        var curUnitTb = doc.getElementById("acp-active-unit-toolbar");
        if (doc._acpActiveUnitEl !== u || !curUnitTb || curUnitTb.style.display === "none") {
          acpSetActiveUnitForToolbar(doc, u);
        }
      } else if (doc._acpActiveUnitEl) {
        acpScheduleUnitToolbarHide(doc, 180);
      }
    });
    doc.body.addEventListener("focusin", function(e) {
      if (!acpInlineEditActive || acpIsLightMode() || doc._acpUnitDragState) return;
      var u = e.target && e.target.closest ? e.target.closest('[data-acp-unit-item="1"]') : null;
      if (u) {
        acpCancelUnitToolbarHide(doc);
        acpSetActiveUnitForToolbar(doc, u);
      }
    });
    doc.body.addEventListener("focusout", function(e) {
      if (!acpInlineEditActive || acpIsLightMode() || doc._acpUnitDragState) return;
      var rel = e.relatedTarget;
      if (rel && (acpIsInsideEditorOverlay(rel) || (doc._acpActiveUnitEl && doc._acpActiveUnitEl.contains(rel)))) {
        return;
      }
      acpScheduleUnitToolbarHide(doc, 180);
    });
    if (doc.documentElement) {
      doc.documentElement.addEventListener("mouseleave", function() {
        if (!acpInlineEditActive || acpIsLightMode() || doc._acpUnitDragState) return;
        doc._acpUnitToolbarHovered = false;
        acpScheduleUnitToolbarHide(doc, 180);
      });
    }
    doc.body.addEventListener("pointerdown", function(e) {
      if (!acpInlineEditActive || acpIsLightMode()) return;
      var dragBtn = e.target && e.target.closest ? e.target.closest('#acp-active-unit-toolbar [data-unit-act="drag"]') : null;
      if (!dragBtn || dragBtn.disabled) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      var activeU = doc._acpActiveUnitEl;
      if (!activeU) return;
      e.preventDefault();
      e.stopPropagation();
      acpStartUnitDrag(doc, activeU, e);
    }, true);
    doc.body.addEventListener("click", function(e) {
      if (!acpInlineEditActive || acpIsLightMode()) return;
      if (doc._acpUnitJustDragged) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      var btn = e.target && e.target.closest ? e.target.closest("#acp-active-unit-toolbar [data-unit-act]") : null;
      if (btn) {
        acpCancelUnitToolbarHide(doc);
        e.preventDefault();
        e.stopPropagation();
        var act = btn.getAttribute("data-unit-act");
        var activeU = doc._acpActiveUnitEl;
        if (!activeU) return;
        if (act === "before") acpDuplicateUnit(doc, activeU, "before");
        else if (act === "after") acpDuplicateUnit(doc, activeU, "after");
        else if (act === "up") acpMoveUnit(doc, activeU, "up");
        else if (act === "down") acpMoveUnit(doc, activeU, "down");
        else if (act === "remove") acpRemoveUnit(doc, activeU);
        else if (act === "card-add") acpAddGridCard(doc, activeU);
        else if (act === "card-remove") acpRemoveGridCard(doc, activeU);
        else if (act === "cols") acpSetGridCols(doc, activeU, btn.getAttribute("data-cols"));
        else if (act === "desc-toggle") acpToggleUnitDescription(doc, activeU);
        return;
      }
      var uTap = e.target && e.target.closest ? e.target.closest('[data-acp-unit-item="1"]') : null;
      if (uTap) {
        acpCancelUnitToolbarHide(doc);
        acpSetActiveUnitForToolbar(doc, uTap);
      } else if (!acpIsInsideEditorOverlay(e.target) && doc._acpActiveUnitEl) {
        acpClearActiveUnitToolbar(doc);
      }
    }, true);
    if (doc.defaultView) {
      doc.defaultView.addEventListener("scroll", function() {
        if (doc._acpActiveUnitEl && !doc._acpUnitDragState) acpRefreshUnitToolbarPosition(doc, { cullOffscreen: true });
      }, { passive: true });
      doc.defaultView.addEventListener("resize", function() {
        if (doc._acpActiveUnitEl && !doc._acpUnitDragState) acpRefreshUnitToolbarPosition(doc);
      }, { passive: true });
      doc.defaultView.addEventListener("pagehide", function() {
        acpCancelUnitDrag(doc);
        acpClearActiveUnitToolbar(doc);
      });
    }
    if (!window._acpUnitParentScrollBound) {
      window._acpUnitParentScrollBound = true;
      window.addEventListener("scroll", function() {
        var f = document.getElementById("acp-widget-viewport");
        var fDoc = null;
        try { fDoc = f ? f.contentDocument : null; } catch (_) {}
        if (fDoc && fDoc._acpActiveUnitEl && !fDoc._acpUnitDragState) {
          acpRefreshUnitToolbarPosition(fDoc, { cullOffscreen: true });
        }
      }, { passive: true });
    }
  }
}

var ACP_EDITABLE_SELECTORS = [
  "[data-slot]",
  "h1", "h2", "h3", "h4", "h5", "h6", "p", "li",
  "div", "span", "strong", "b", "em", "i", "u", "small", "code", "mark", "cite", "time",
  "a", "td", "th", "dt", "dd", "label", "blockquote", "figcaption",
  ".section-kicker", ".section-title", ".section-desc",
  ".hero-kicker", ".hero-title", ".hero-desc",
  ".service-title", ".desk-nav-link", "button:not(.btn-swap-exec)", ".btn",
  ".contacts-panel-title", ".leader-name", ".leader-role", ".leader-phone",
  ".sparte-tag-badge", ".sparte-tab-num", ".sparte-tab-title",
  ".sparte-ref-meta", ".sparte-ref-sub", ".quiz-q-title",
  ".timeline-year", ".timeline-text", ".score-big-number", ".score-bar-val"
];
var ACP_EDITABLE_SKIP_TAGS = {
  "img": 1, "svg": 1, "path": 1, "circle": 1, "rect": 1, "line": 1, "polyline": 1, "polygon": 1,
  "video": 1, "audio": 1, "iframe": 1, "canvas": 1, "input": 1, "select": 1, "textarea": 1, "option": 1,
  "script": 1, "style": 1, "head": 1, "meta": 1, "link": 1, "br": 1, "hr": 1,
  "ul": 1, "ol": 1, "table": 1, "thead": 1, "tbody": 1, "tr": 1, "form": 1,
  "section": 1, "article": 1, "header": 1, "footer": 1, "nav": 1, "main": 1, "body": 1, "html": 1
};

function acpApplyEditableSelectorsToRoot(rootEl) {
  if (!rootEl || !rootEl.querySelectorAll) return;
  var candidates = [];
  if (rootEl.matches && rootEl.matches(ACP_EDITABLE_SELECTORS.join(","))) {
    candidates.push(rootEl);
  }
  var desc = rootEl.querySelectorAll(ACP_EDITABLE_SELECTORS.join(","));
  for (var di = 0; di < desc.length; di++) candidates.push(desc[di]);
  for (var i = 0; i < candidates.length; i++) {
    var el = candidates[i];
    var tag = (el.tagName || "").toLowerCase();
    if (ACP_EDITABLE_SKIP_TAGS[tag]) continue;
    if (el.hasAttribute("hidden") || el.getAttribute("data-wp-desc-hidden") === "true" || (el.closest && el.closest('[hidden], [data-wp-desc-hidden="true"]'))) continue;
    if (el.closest('#acp-active-unit-toolbar, #acp-active-image-toolbar, #acp-active-image-handle, #acp-active-image-handle-right, #acp-active-image-handle-corner, [data-studio-ignore="true"]')) continue;
    if (el.closest('[data-acp-image-placeholder], [data-image-placeholder], [data-acp-placeholder-box="true"]')) continue;
    if (el.classList.contains("btn-swap-exec")) continue;
    if (!el.textContent || !el.textContent.trim()) continue;
    if (el.querySelector("div, p, ul, ol, li, h1, h2, h3, h4, h5, h6, section, article, header, footer, nav, table, form, button, figure, blockquote")) {
      continue;
    }
    var hasDirectText = false;
    for (var c = 0; c < el.childNodes.length; c++) {
      var cn = el.childNodes[c];
      if (cn.nodeType === 3 && cn.nodeValue && cn.nodeValue.trim().length > 0) {
        hasDirectText = true;
        break;
      }
    }
    var isExplicitLeafSlot = el.hasAttribute("data-slot") && !el.querySelector("[data-slot], svg, img, video, iframe, canvas, input, select, textarea");
    if (!hasDirectText && !isExplicitLeafSlot) {
      continue;
    }
    el.setAttribute("contenteditable", "true");
    el.setAttribute("data-acp-editable", "true");
  }
}

function acpEnableInlineEdit(docOverride) {
  if (docOverride && docOverride.body) {
    return acpApplyInlineEditToIframe(docOverride);
  }
  acpToggleInlineEdit(true);
}

function acpApplyInlineEditToIframe(doc) {
  if (!doc || !doc.body) return;
  if (typeof acpReviewState !== "undefined" && acpReviewState.active) return;
  acpEnsureUnitGridPreviewCss(doc);

  // 1. Inject Styles
  var existingStyle = doc.getElementById("acp-inline-edit-styles");
  if (!existingStyle) {
    var style = doc.createElement("style");
    style.id = "acp-inline-edit-styles";
    style.textContent = 
      '[data-acp-editable="true"] {' +
      '  outline: 1.5px dashed rgba(245, 158, 11, 0.45) !important;' +
      '  outline-offset: 3px !important;' +
      '  cursor: text !important;' +
      '  border-radius:8px;' +
      '  transition: outline 0.15s ease, background 0.15s ease !important;' +
      '}' +
      '[data-acp-editable="true"]:hover {' +
      '  outline: 1.5px dashed #f59e0b !important;' +
      '  background: rgba(245, 158, 11, 0.08) !important;' +
      '}' +
      '[data-acp-editable="true"]:focus {' +
      '  outline: 2px solid #10b981 !important;' +
      '  background: rgba(16, 185, 129, 0.08) !important;' +
      '  box-shadow: 0 0 10px rgba(16, 185, 129, 0.25) !important;' +
      '}' +
      '[data-acp-image="true"] {' +
      '  cursor: pointer !important;' +
      '  transition: outline 0.15s ease, box-shadow 0.15s ease !important;' +
      '}' +
      '[data-acp-image="true"]:hover {' +
      '  outline: 2px dashed #f59e0b !important;' +
      '  outline-offset: 3px !important;' +
      '}' +
      '[data-acp-image="true"].acp-img-selected {' +
      '  outline: 3px solid #10b981 !important;' +
      '  outline-offset: 3px !important;' +
      '  box-shadow: 0 0 16px rgba(16, 185, 129, 0.45) !important;' +
      '}' +
      '[data-acp-image="true"].acp-img-selected.acp-img-warn-quality {' +
      '  outline: 3px solid #f59e0b !important;' +
      '  box-shadow: 0 0 16px rgba(245, 158, 11, 0.45) !important;' +
      '}' +
      '[data-acp-image="true"].acp-img-selected.acp-img-low-quality {' +
      '  outline: 3px solid #ef4444 !important;' +
      '  box-shadow: 0 0 20px rgba(239, 68, 68, 0.65) !important;' +
      '}' +
      '[data-acp-placeholder-box="true"] {' +
      '  cursor: pointer !important;' +
      '  transition: outline-color 0.15s ease, box-shadow 0.15s ease !important;' +
      '}' +
      '[data-acp-placeholder-box="true"]:hover {' +
      '  outline: 2px dashed rgba(240, 133, 45, 0.85) !important;' +
      '  outline-offset: 2px !important;' +
      '}' +
      '[data-acp-placeholder-box="true"].acp-placeholder-selected {' +
      '  outline: 2px solid #f0852d !important;' +
      '  outline-offset: 2px !important;' +
      '  box-shadow: 0 0 0 4px rgba(240, 133, 45, 0.22) !important;' +
      '}' +
      '.acp-image-toolbar.acp-tb-two-row {' +
      '  flex-direction: column !important;' +
      '  align-items: stretch !important;' +
      '  gap: 6px !important;' +
      '  padding: 7px 10px !important;' +
      '}' +
      '.acp-tb-row {' +
      '  display: flex;' +
      '  align-items: center;' +
      '  flex-wrap: wrap;' +
      '  gap: 5px;' +
      '}' +
      '.acp-img-handle-right {' +
      '  position: absolute;' +
      '  z-index: 99992;' +
      '  width: 14px;' +
      '  height: 36px;' +
      '  border-radius: 6px;' +
      '  background: #10b981;' +
      '  border: 2px solid #ffffff;' +
      '  box-shadow: 0 2px 8px rgba(0,0,0,0.35);' +
      '  cursor: ew-resize;' +
      '  display: flex;' +
      '  align-items: center;' +
      '  justify-content: center;' +
      '  color: #ffffff;' +
      '  user-select: none;' +
      '}' +
      '.acp-img-handle-corner {' +
      '  position: absolute;' +
      '  z-index: 99993;' +
      '  width: 22px;' +
      '  height: 22px;' +
      '  border-radius: 6px;' +
      '  background: #10b981;' +
      '  border: 2px solid #ffffff;' +
      '  box-shadow: 0 2px 10px rgba(0,0,0,0.45);' +
      '  cursor: nwse-resize;' +
      '  display: flex;' +
      '  align-items: center;' +
      '  justify-content: center;' +
      '  color: #ffffff;' +
      '  user-select: none;' +
      '}' +
      '.acp-image-toolbar {' +
      '  position: absolute !important;' +
      '  z-index: 999999 !important;' +
      '  background: rgba(15, 23, 42, 0.96) !important;' +
      '  backdrop-filter: blur(12px) !important;' +
      '  -webkit-backdrop-filter: blur(12px) !important;' +
      '  border: 1px solid rgba(16, 185, 129, 0.5) !important;' +
      '  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.65) !important;' +
      '  border-radius:8px;' +
      '  padding: 4px 8px !important;' +
      '  display: flex !important;' +
      '  align-items: center !important;' +
      '  gap: 5px !important;' +
      '  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;' +
      '  font-size: 11px !important;' +
      '  color: #f8fafc !important;' +
      '  white-space: nowrap !important;' +
      '  box-sizing: border-box !important;' +
      '  max-width: calc(100% - 20px) !important;' +
      '}' +
      '.acp-image-toolbar button {' +
      '  background: rgba(255, 255, 255, 0.08) !important;' +
      '  border: 1px solid rgba(255, 255, 255, 0.2) !important;' +
      '  color: #f8fafc !important;' +
      '  font-size: 11px !important;' +
      '  font-weight: 700 !important;' +
      '  padding: 3px 6px !important;' +
      '  border-radius:8px;' +
      '  cursor: pointer !important;' +
      '  transition: all 0.15s ease !important;' +
      '  line-height: 1.2 !important;' +
      '}' +
      '.acp-image-toolbar button:hover {' +
      '  background: #10b981 !important;' +
      '  color: #022c22 !important;' +
      '  border-color: #34d399 !important;' +
      '}' +
      '.acp-image-toolbar button.is-active {' +
      '  background: #10b981 !important;' +
      '  color: #022c22 !important;' +
      '  border-color: #34d399 !important;' +
      '  box-shadow: 0 0 8px rgba(16, 185, 129, 0.4) !important;' +
      '}' +
      '.acp-image-toolbar .tb-sep {' +
      '  width: 1px;' +
      '  height: 14px;' +
      '  background: rgba(255, 255, 255, 0.2);' +
      '}' +
      '.acp-img-resize-handle {' +
      '  position: absolute !important;' +
      '  z-index: 999998 !important;' +
      '  background: #10b981 !important;' +
      '  color: #022c22 !important;' +
      '  font-family: "JetBrains Mono", monospace !important;' +
      '  font-size: 11px !important;' +
      '  font-weight: 800 !important;' +
      '  padding: 3px 12px !important;' +
      '  border-radius:8px;' +
      '  cursor: ns-resize !important;' +
      '  user-select: none !important;' +
      '  box-shadow: 0 4px 14px rgba(0,0,0,0.6) !important;' +
      '  display: flex !important;' +
      '  align-items: center !important;' +
      '  gap: 4px !important;' +
      '}' +
      'a.acp-link-selected {' +
      '  outline: 2.5px solid #f0852d !important;' +
      '  outline-offset: 3px !important;' +
      '  box-shadow: 0 0 12px rgba(240, 133, 45, 0.4) !important;' +
      '}' +
      '@media (max-width: 640px) {' +
      '  .acp-image-toolbar {' +
      '    flex-wrap: wrap !important;' +
      '    white-space: normal !important;' +
      '    max-width: calc(100vw - 16px) !important;' +
      '    width: auto !important;' +
      '    padding: 6px 8px !important;' +
      '    gap: 4px !important;' +
      '  }' +
      '  .acp-image-toolbar .tb-sep {' +
      '    display: none !important;' +
      '  }' +
      '}' +
      '.acp-inline-dirty-section {' +
      '  box-shadow: 0 0 0 2px #10b981 !important;' +
      '}' +
      '.acp-unit-hovered {' +
      '  outline: 2px dashed rgba(240, 133, 45, 0.78) !important;' +
      '  outline-offset: 4px !important;' +
      '}' +
      '.acp-unit-toolbar {' +
      '  position: absolute !important; z-index: 2147483640 !important;' +
      '  display: inline-flex; align-items: center; flex-wrap: wrap; gap: 4px;' +
      '  max-width: calc(100vw - 12px) !important; padding: 4px 6px !important;' +
      '  border-radius: 10px !important; background: rgba(15, 23, 42, 0.96) !important;' +
      '  border: 1px solid rgba(240, 133, 45, 0.65) !important;' +
      '  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.45) !important;' +
      '  font-family: Inter, system-ui, sans-serif !important;' +
      '}' +
      '.acp-unit-tb-btn {' +
      '  display: inline-flex !important; align-items: center !important; justify-content: center !important;' +
      '  appearance: none !important; border: 1px solid rgba(255,255,255,0.18) !important;' +
      '  background: rgba(255,255,255,0.10) !important; color: #f8fafc !important;' +
      '  border-radius: 6px !important; padding: 4px 8px !important; min-height: 24px !important; font-size: 11px !important;' +
      '  font-weight: 600 !important; line-height: 1.2 !important; cursor: pointer !important;' +
      '  white-space: nowrap !important;' +
      '}' +
      '.acp-unit-tb-btn:hover:not(:disabled) { background: rgba(240, 133, 45, 0.28) !important; border-color: #f0852d !important; }' +
      '.acp-unit-tb-btn.is-danger { color: #fecaca !important; border-color: rgba(239, 68, 68, 0.45) !important; }' +
      '.acp-unit-tb-btn.is-danger:hover:not(:disabled) { background: rgba(239, 68, 68, 0.3) !important; }' +
      '.acp-unit-tb-btn:disabled { opacity: 0.38 !important; cursor: not-allowed !important; }' +
      '.acp-unit-tb-btn.is-active { background: rgba(240, 133, 45, 0.32) !important; border-color: #f0852d !important; color: #ffffff !important; }' +
      '.acp-unit-drag-handle { touch-action: none !important; cursor: grab !important; padding: 4px 6px !important; }' +
      '.acp-unit-drag-handle:active { cursor: grabbing !important; }' +
      '.acp-unit-tb-sep { width: 1px !important; height: 16px !important; background: rgba(255,255,255,0.18) !important; margin: 0 2px !important; }' +
      '.acp-unit-cols-group { display: inline-flex !important; align-items: center !important; gap: 2px !important; }' +
      '.acp-unit-col-btn { min-width: 22px !important; padding: 4px 6px !important; }' +
      '.acp-unit-dragging { opacity: 0.55 !important; outline: 2px solid #f0852d !important; }' +
      '.acp-unit-drag-active, .acp-unit-drag-active * { user-select: none !important; }' +
      '#acp-unit-drop-indicator { position: fixed !important; z-index: 2147483645 !important; pointer-events: none !important; background: #f0852d !important; border-radius: 2px !important; box-shadow: 0 0 0 2px rgba(240, 133, 45, 0.28) !important; }' +
      '@media (max-width: 520px) {' +
      '  .acp-unit-toolbar { padding: 3px 5px !important; gap: 3px !important; }' +
      '  .acp-unit-tb-btn { padding: 3px 6px !important; font-size: 10.5px !important; min-height: 22px !important; }' +
      '  .acp-unit-col-btn { min-width: 20px !important; padding: 3px 5px !important; }' +
      '}';
    doc.head.appendChild(style);
  }

  // 1b. Ensure all Sparten cards are visible when entering inline edit mode
  try {
    if (doc.defaultView && typeof doc.defaultView.filterSparten === "function") {
      var allBtn = doc.querySelector(".sparte-tab-btn");
      doc.defaultView.filterSparten("all", allBtn);
    }
    if (doc.defaultView) {
      doc.defaultView.acpEnableInlineEdit = function() { acpApplyInlineEditToIframe(doc); };
    }
  } catch (_) {}

  // 2. Select all [data-slot] text elements and all leaf text elements without block children
  acpApplyEditableSelectorsToRoot(doc);

  acpInlineCurrentDoc = doc;
  var vpFrameForHash = document.getElementById("acp-widget-viewport");
  if (vpFrameForHash) {
    acpLoadSectionBaseHashes(acpGetActualIframeFile(vpFrameForHash));
  }

  // 3. Select image elements & placeholder boxes (deactivated in Light Mode: text-only editing)
  if (!acpIsLightMode()) {
    var imgs = doc.querySelectorAll("img");
    for (var j = 0; j < imgs.length; j++) {
      var imgEl = imgs[j];
      imgEl.setAttribute("data-acp-image", "true");
    }
    acpBindImagePlaceholders(doc);
  } else {
    var remImgs = doc.querySelectorAll('[data-acp-image="true"]');
    for (var rj = 0; rj < remImgs.length; rj++) {
      remImgs[rj].removeAttribute("data-acp-image");
      remImgs[rj].classList.remove("acp-img-selected");
    }
    var remPhs = doc.querySelectorAll('[data-acp-placeholder-box="true"], .acp-placeholder-selected');
    for (var rp = 0; rp < remPhs.length; rp++) {
      remPhs[rp].removeAttribute("data-acp-placeholder-box");
      remPhs[rp].classList.remove("acp-placeholder-selected");
    }
    var remOv = doc.querySelectorAll("[data-acp-overlay-pass]");
    for (var ro = 0; ro < remOv.length; ro++) {
      if (remOv[ro].style && typeof remOv[ro].style.removeProperty === "function") {
        remOv[ro].style.removeProperty("pointer-events");
      }
      remOv[ro].removeAttribute("data-acp-overlay-pass");
    }
    var remTb = doc.getElementById("acp-active-image-toolbar");
    if (remTb) remTb.remove();
    var remHandle = doc.getElementById("acp-active-image-handle");
    if (remHandle) remHandle.remove();
    var remRight = doc.getElementById("acp-active-image-handle-right");
    if (remRight) remRight.remove();
    var remCorner = doc.getElementById("acp-active-image-handle-corner");
    if (remCorner) remCorner.remove();
  }

  // 4. Image & placeholder selection & resize helper functions
  var inlineState = doc._acpInlineState || (doc._acpInlineState = {
    currentSelectedImg: null,
    currentSelectedPlaceholder: null,
    currentImagePanCleanup: null
  });
  var currentSelectedImg = inlineState.currentSelectedImg;
  var currentSelectedPlaceholder = inlineState.currentSelectedPlaceholder;
  var currentImagePanCleanup = inlineState.currentImagePanCleanup;

  function acpParseObjectPosition(img) {
    var raw = (img && img.style && img.style.objectPosition) ? img.style.objectPosition : "";
    if (!raw && img && doc.defaultView && doc.defaultView.getComputedStyle) {
      try { raw = doc.defaultView.getComputedStyle(img).objectPosition || ""; } catch (_) {}
    }
    raw = String(raw || "50% 50%").trim().toLowerCase();
    var parts = raw.split(/\s+/);
    function toPct(tok) {
      if (!tok) return 50;
      if (tok === "left" || tok === "top") return 0;
      if (tok === "right" || tok === "bottom") return 100;
      if (tok === "center") return 50;
      if (tok.indexOf("%") !== -1) {
        var n = parseFloat(tok);
        return isNaN(n) ? 50 : Math.max(0, Math.min(100, Math.round(n)));
      }
      return 50;
    }
    var x = 50, y = 50;
    if (parts.length === 1) {
      if (parts[0] === "top" || parts[0] === "bottom") { y = toPct(parts[0]); }
      else { x = toPct(parts[0]); }
    } else if (parts.length >= 2) {
      if (parts[0] === "top" || parts[0] === "bottom") {
        y = toPct(parts[0]);
        x = toPct(parts[1]);
      } else {
        x = toPct(parts[0]);
        y = toPct(parts[1]);
      }
    }
    return { x: x, y: y };
  }

  function acpParseImageZoom(img) {
    if (!img || !img.style) return 1;
    var tf = String(img.style.transform || "");
    var m = tf.match(/scale\(([0-9.]+)\)/i);
    if (!m) return 1;
    var z = parseFloat(m[1]);
    return (isNaN(z) || z < 1) ? 1 : Math.min(2.5, z);
  }

  function acpApplyZoomClip(img, zoom, xPct, yPct) {
    var z = Math.max(1, Math.min(2.5, Math.round(zoom * 100) / 100));
    var cx = Math.max(0, Math.min(100, Math.round(xPct)));
    var cy = Math.max(0, Math.min(100, Math.round(yPct)));
    if (z <= 1.001) {
      img.style.transform = "";
      img.style.transformOrigin = "";
      img.style.clipPath = "";
      return 1;
    }
    var factor = 1 - (1 / z);
    var tIns = (cy * factor).toFixed(2);
    var rIns = ((100 - cx) * factor).toFixed(2);
    var bIns = ((100 - cy) * factor).toFixed(2);
    var lIns = (cx * factor).toFixed(2);
    var br = "0px";
    try {
      if (doc.defaultView && doc.defaultView.getComputedStyle) {
        br = doc.defaultView.getComputedStyle(img).borderRadius || "0px";
      }
    } catch (_) {}
    img.style.transformOrigin = cx + "% " + cy + "%";
    img.style.transform = "scale(" + z.toFixed(2) + ")";
    img.style.clipPath = "inset(" + tIns + "% " + rIns + "% " + bIns + "% " + lIns + "% round " + br + ")";
    return z;
  }

  function acpEvaluateImageQuality(img) {
    var nw = img.naturalWidth || 0;
    var nh = img.naturalHeight || 0;
    var rw = img.offsetWidth || 1;
    var rh = img.offsetHeight || 1;
    var z = acpParseImageZoom(img);
    if (!nw || !nh) return { level: "ok", ratio: 2, label: "Scharf", detail: "" };
    var fit = (img.style.objectFit || "").toLowerCase();
    if (!fit && doc.defaultView && doc.defaultView.getComputedStyle) {
      try { fit = (doc.defaultView.getComputedStyle(img).objectFit || "cover").toLowerCase(); } catch (_) {}
    }
    var baseRatio = (fit === "contain") ? Math.max(nw / rw, nh / rh) : Math.min(nw / rw, nh / rh);
    var eff = baseRatio / z;
    var detail = "Original " + nw + "×" + nh + " px · Effektive Dichte " + eff.toFixed(2) + "×";
    if (eff < 1.0) {
      return { level: "low", ratio: eff, label: "Achtung: Qualität zu tief!", detail: detail };
    }
    if (eff < 1.4) {
      return { level: "warn", ratio: eff, label: "Limit (" + eff.toFixed(1) + "×)", detail: detail };
    }
    return { level: "ok", ratio: eff, label: "Scharf", detail: detail };
  }

  function acpDeselectImage() {
    var panClean = inlineState.currentImagePanCleanup || currentImagePanCleanup;
    if (typeof panClean === "function") {
      try { panClean(); } catch (_) {}
      inlineState.currentImagePanCleanup = null;
      currentImagePanCleanup = null;
    }
    var selImg = inlineState.currentSelectedImg || currentSelectedImg;
    if (selImg) {
      selImg.classList.remove("acp-img-selected", "acp-img-warn-quality", "acp-img-low-quality");
      if (selImg.style && (selImg.style.cursor === "grab" || selImg.style.cursor === "grabbing")) {
        selImg.style.cursor = "";
      }
      inlineState.currentSelectedImg = null;
      currentSelectedImg = null;
    }
    var selPh = inlineState.currentSelectedPlaceholder || currentSelectedPlaceholder;
    if (selPh) {
      selPh.classList.remove("acp-placeholder-selected");
      inlineState.currentSelectedPlaceholder = null;
      currentSelectedPlaceholder = null;
    }
    var oldTb = doc.getElementById("acp-active-image-toolbar");
    if (oldTb) oldTb.remove();
    var oldHandle = doc.getElementById("acp-active-image-handle");
    if (oldHandle) oldHandle.remove();
    var oldRight = doc.getElementById("acp-active-image-handle-right");
    if (oldRight) oldRight.remove();
    var oldCorner = doc.getElementById("acp-active-image-handle-corner");
    if (oldCorner) oldCorner.remove();
  }

  function acpUpdateImageToolbarActiveStates(tb, img) {
    if (!tb || !img) return;
    var currentH = Math.round(img.offsetHeight || 300);
    var pos = acpParseObjectPosition(img);

    var currentW = Math.round(img.offsetWidth || 200);
    var wInput = tb.querySelector(".acp-tb-width-input");
    if (wInput && doc.activeElement !== wInput) {
      wInput.value = String(currentW);
    }
    var hInput = tb.querySelector(".acp-tb-height-input");
    if (hInput && doc.activeElement !== hInput) {
      hInput.value = String(currentH);
    }
    var panReadout = tb.querySelector(".acp-tb-pan-readout");
    if (panReadout) {
      panReadout.textContent = pos.x + "% · " + pos.y + "%";
    }
    var zVal = acpParseImageZoom(img);
    var zoomReadout = tb.querySelector(".acp-tb-zoom-val");
    if (zoomReadout) {
      zoomReadout.textContent = Math.round(zVal * 100) + "%";
    }
    var fitBtn = tb.querySelector('[data-action="fit-toggle"]');
    if (fitBtn) {
      var isContain = ((img.style.objectFit || "").toLowerCase() === "contain");
      fitBtn.classList.toggle("is-active", isContain);
      fitBtn.textContent = isContain ? "Ganz zeigen ✓" : "Ganz zeigen";
    }
    var qual = acpEvaluateImageQuality(img);
    img.classList.toggle("acp-img-low-quality", qual.level === "low");
    img.classList.toggle("acp-img-warn-quality", qual.level === "warn");
    var qBadge = tb.querySelector(".acp-tb-quality-badge");
    if (qBadge) {
      qBadge.textContent = qual.label;
      qBadge.title = qual.detail || "Live-Qualitätsprüfung anhand der echten Original-Auflösung";
      if (qual.level === "low") {
        qBadge.style.background = "rgba(239,68,68,0.22)";
        qBadge.style.borderColor = "rgba(239,68,68,0.65)";
        qBadge.style.color = "#fecaca";
      } else if (qual.level === "warn") {
        qBadge.style.background = "rgba(245,158,11,0.18)";
        qBadge.style.borderColor = "rgba(245,158,11,0.5)";
        qBadge.style.color = "#fde68a";
      } else {
        qBadge.style.background = "rgba(16,185,129,0.16)";
        qBadge.style.borderColor = "rgba(16,185,129,0.38)";
        qBadge.style.color = "#6ee7b7";
      }
    }

    var buttons = tb.querySelectorAll("button");
    for (var b = 0; b < buttons.length; b++) {
      var btn = buttons[b];
      var action = btn.getAttribute("data-action");
      var val = btn.getAttribute("data-val");
      btn.classList.remove("is-active");

      if (action === "ratio") {
        var actualRatio = (currentW > 0 && currentH > 0) ? (currentW / currentH) : 0;
        var natRatio = (img.naturalWidth > 0 && img.naturalHeight > 0) ? (img.naturalWidth / img.naturalHeight) : 0;
        if (val === "orig") {
          if (natRatio > 0 && actualRatio > 0 && (Math.abs(actualRatio - natRatio) / natRatio) <= 0.035) {
            btn.classList.add("is-active");
          }
        } else if (val && val.indexOf("/") > 0) {
          var rParts = val.split("/");
          var rNum = parseFloat(rParts[0]), rDen = parseFloat(rParts[1]);
          var targetR = (rNum > 0 && rDen > 0) ? (rNum / rDen) : 0;
          if (targetR > 0 && actualRatio > 0 && (Math.abs(actualRatio - targetR) / targetR) <= 0.035) {
            btn.classList.add("is-active");
          }
        }
      } else if (action === "focus") {
        if (val === "50% 0%" && pos.y <= 10 && Math.abs(pos.x - 50) <= 10) btn.classList.add("is-active");
        else if (val === "50% 50%" && Math.abs(pos.x - 50) <= 10 && Math.abs(pos.y - 50) <= 10) btn.classList.add("is-active");
        else if (val === "50% 100%" && pos.y >= 90 && Math.abs(pos.x - 50) <= 10) btn.classList.add("is-active");
      }
    }
  }

  function acpPositionImageControls(img) {
    var tb = doc.getElementById("acp-active-image-toolbar");
    var handle = doc.getElementById("acp-active-image-handle");
    if (!tb && !handle) return;

    var rect = img.getBoundingClientRect();
    var scrollY = doc.defaultView.scrollY || doc.documentElement.scrollTop || 0;
    var scrollX = doc.defaultView.scrollX || doc.documentElement.scrollLeft || 0;

    var viewportWidth = doc.documentElement.clientWidth || doc.body.clientWidth || (doc.defaultView && doc.defaultView.innerWidth) || 1200;

    if (tb) {
      var tbH = tb.offsetHeight || 42;
      var tbTop = rect.top + scrollY - tbH - 6;
      if (tbTop < scrollY + 8) {
        tbTop = rect.top + scrollY + 8;
      }
      tb.style.top = tbTop + "px";

      var tbWidth = tb.offsetWidth || 340;
      var imgLeftDoc = rect.left + scrollX;
      var imgRightDoc = rect.right + scrollX;

      var targetLeft = imgLeftDoc;
      if (targetLeft + tbWidth > viewportWidth - 8) {
        targetLeft = imgRightDoc - tbWidth;
      }
      targetLeft = Math.max(8, Math.min(targetLeft, Math.max(8, viewportWidth - tbWidth - 8)));
      tb.style.left = targetLeft + "px";
    }

    if (handle) {
      handle.style.top = (rect.bottom + scrollY - 14) + "px";
      var handleWidth = handle.offsetWidth || 90;
      var handleLeft = rect.left + scrollX + (rect.width / 2) - (handleWidth / 2);
      handleLeft = Math.max(10, Math.min(handleLeft, viewportWidth - handleWidth - 10));
      handle.style.left = handleLeft + "px";
    }
    var rHandle = doc.getElementById("acp-active-image-handle-right");
    if (rHandle) {
      rHandle.style.top = (rect.top + scrollY + (rect.height / 2) - 18) + "px";
      rHandle.style.left = Math.min(viewportWidth - 18, rect.right + scrollX - 7) + "px";
    }
    var cHandle = doc.getElementById("acp-active-image-handle-corner");
    if (cHandle) {
      cHandle.style.top = (rect.bottom + scrollY - 11) + "px";
      cHandle.style.left = Math.min(viewportWidth - 26, rect.right + scrollX - 11) + "px";
    }
  }

  var acpArrowUpSvg = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>';
  var acpTargetSvg = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/></svg>';
  var acpArrowDownSvg = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></svg>';
  var acpSwapImgSvg = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';
  var acpResizeSvg = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="7 8 12 3 17 8"/><polyline points="7 16 12 21 17 16"/></svg>';

  function acpSelectPlaceholderBox(box) {
    if (acpIsLightMode() || !box) return;
    acpDeselectImage();
    if (typeof acpDeselectInlineLink === "function") acpDeselectInlineLink();
    inlineState.currentSelectedPlaceholder = box;
    currentSelectedPlaceholder = box;
    box.classList.add("acp-placeholder-selected");

    var tb = doc.createElement("div");
    tb.id = "acp-active-image-toolbar";
    tb.className = "acp-image-toolbar";
    tb.style.setProperty("max-width", "calc(100vw - 16px)", "important");
    tb.style.setProperty("flex-wrap", "wrap", "important");
    tb.style.setProperty("white-space", "normal", "important");
    tb.innerHTML =
      '<span style="color:#ffa858; font-weight:800; font-size:11px; letter-spacing:0.04em;">BILDPLATZHALTER</span>' +
      '<button type="button" data-action="swap-placeholder" title="Echtes Foto aus Mediathek in diesen Platzhalter einsetzen" style="background:linear-gradient(135deg,#f0852d 0%,#d4651a 100%) !important; border-color:rgba(255,255,255,0.28) !important; color:#ffffff !important; display:inline-flex !important; align-items:center !important; gap:4px !important;">' + acpSwapImgSvg + '<span>Foto aus Mediathek einsetzen</span></button>' +
      '<button type="button" data-action="close" aria-label="Auswahl schliessen" title="Schliessen">×</button>';

    tb.addEventListener("click", function(e) {
      e.stopPropagation();
      var btn = e.target.closest("button");
      if (!btn) return;
      var action = btn.getAttribute("data-action");
      if (action === "close") {
        acpDeselectImage();
        return;
      }
      if (action === "swap-placeholder") {
        acpOpenMediaPicker({
          type: "image",
          targetEl: box,
          doc: doc,
          isPlaceholderBox: true,
          pageLoadGen: acpCurrentPageLoadGen
        });
      }
    });

    doc.body.appendChild(tb);
    acpPositionImageControls(box);
    if (doc.defaultView && typeof doc.defaultView.requestAnimationFrame === "function") {
      doc.defaultView.requestAnimationFrame(function() { acpPositionImageControls(box); });
    }
  }

  function acpSelectImage(img) {
    if (acpIsLightMode()) return;
    acpDeselectImage();
    if (typeof acpDeselectInlineLink === "function") acpDeselectInlineLink();
    inlineState.currentSelectedImg = img;
    currentSelectedImg = img;
    img.classList.add("acp-img-selected");

    var tb = doc.createElement("div");
    tb.id = "acp-active-image-toolbar";
    tb.className = "acp-image-toolbar acp-tb-two-row";
    tb.innerHTML =
      '<div class="acp-tb-row">' +
        '<span style="color:#34d399; font-weight:800; font-size:11px; display:inline-flex; align-items:center; gap:4px;"><span>BILD</span></span>' +
        '<button type="button" class="tb-btn-swap-forward" data-action="swap-forward" title="Foto direkt aus der Mediathek tauschen" style="background:linear-gradient(135deg,#f0852d 0%,#d4651a 100%) !important; border-color:rgba(255,255,255,0.28) !important; color:#ffffff !important; display:inline-flex !important; align-items:center !important; gap:4px !important;">' + acpSwapImgSvg + '<span>Foto tauschen</span></button>' +
        '<span class="tb-sep"></span>' +
        '<span style="color:#94a3b8; font-size:10px; font-weight:700;">FORMAT:</span>' +
        '<button type="button" data-action="ratio" data-val="orig" title="Echtes Original-Seitenverhältnis des Fotos (randlos ohne Beschnitt)">Original</button>' +
        '<button type="button" data-action="ratio" data-val="16/9" title="Breitbild-Querformat (16:9)">16:9</button>' +
        '<button type="button" data-action="ratio" data-val="4/3" title="Klassisches Querformat (4:3)">4:3</button>' +
        '<button type="button" data-action="ratio" data-val="1/1" title="Quadrat (1:1)">1:1</button>' +
        '<button type="button" data-action="ratio" data-val="3/4" title="Hochformat / Porträt (3:4)">3:4</button>' +
        (!img.classList.contains("card-img-top") && !img.classList.contains("hero-media-img")
          ? '<span style="display:inline-flex;align-items:center;gap:3px;margin-left:2px;" title="Exakte Breite × Höhe in Pixel (48 bis 1120)">' +
              '<input type="number" class="acp-tb-width-input" min="48" max="1120" step="8" value="' + Math.round(img.offsetWidth || 200) + '" aria-label="Exakte Breite in Pixel" style="width:52px;height:24px;padding:0 4px;border-radius:4px;border:1px solid rgba(255,255,255,0.22);background:rgba(15,23,42,0.85);color:#ffffff;font-size:11px;font-weight:700;font-variant-numeric:tabular-nums;text-align:right;outline:none;">' +
              '<span style="color:#64748b;font-size:10px;font-weight:700;">×</span>' +
              '<input type="number" class="acp-tb-height-input" min="48" max="900" step="8" value="' + Math.round(img.offsetHeight || 300) + '" aria-label="Exakte Höhe in Pixel" style="width:52px;height:24px;padding:0 4px;border-radius:4px;border:1px solid rgba(255,255,255,0.22);background:rgba(15,23,42,0.85);color:#ffffff;font-size:11px;font-weight:700;font-variant-numeric:tabular-nums;text-align:right;outline:none;">' +
              '<span style="color:#94a3b8;font-size:10px;font-weight:700;">px</span>' +
            '</span>'
          : '<span style="display:inline-flex;align-items:center;gap:3px;margin-left:2px;" title="Exakte Höhe in Pixel eintippen (80 bis 900)">' +
              '<input type="number" class="acp-tb-height-input" min="80" max="900" step="10" value="' + Math.round(img.offsetHeight || 300) + '" aria-label="Exakte Höhe in Pixel" style="width:58px;height:24px;padding:0 5px;border-radius:4px;border:1px solid rgba(255,255,255,0.22);background:rgba(15,23,42,0.85);color:#ffffff;font-size:11px;font-weight:700;font-variant-numeric:tabular-nums;text-align:right;outline:none;">' +
              '<span style="color:#94a3b8;font-size:10px;font-weight:700;">px</span>' +
            '</span>') +
        '<span class="tb-sep"></span>' +
        '<button type="button" data-action="fit-toggle" title="Komplettes Foto ohne Beschnitt einpassen (object-fit: contain)">Ganz zeigen</button>' +
        '<button type="button" class="acp-tb-img-reset" data-action="img-reset" title="Nur dieses Foto auf den Stand vor der Bearbeitung zurücksetzen" style="display:none;margin-left:auto;background:rgba(245,158,11,0.22) !important;border-color:rgba(245,158,11,0.6) !important;color:#fde68a !important;font-weight:700;align-items:center;gap:3px;">↺ Zurück</button>' +
        '<button type="button" data-action="close" title="Schliessen (ESC)" style="margin-left:4px; background:rgba(239,68,68,0.2) !important; border-color:rgba(239,68,68,0.4) !important; color:#fca5a5 !important; padding:3px 7px !important;">×</button>' +
      '</div>' +
      '<div class="acp-tb-row">' +
        '<span style="color:#94a3b8; font-size:10px; font-weight:700;" title="Zoom per Buttons oder Strg/Cmd + Mausrad direkt auf dem Bild">ZOOM:</span>' +
        '<button type="button" data-action="zoom-step" data-val="-0.1" title="Herauszoomen (-10 % oder Strg + Mausrad)" style="padding:3px 8px !important;font-weight:800;">−</button>' +
        '<span class="acp-tb-zoom-val" title="Strg/Cmd + Mausrad auf dem Bild zum Zoomen" style="color:#f8fafc;font-size:11px;font-weight:700;font-variant-numeric:tabular-nums;min-width:36px;text-align:center;">100%</span>' +
        '<button type="button" data-action="zoom-step" data-val="0.1" title="Hineinzoomen (+10 % oder Strg + Mausrad)" style="padding:3px 8px !important;font-weight:800;">+</button>' +
        '<button type="button" data-action="zoom-reset" title="Zoom auf 100 % zurücksetzen">100%</button>' +
        '<span class="tb-sep"></span>' +
        '<span style="color:#94a3b8; font-size:10px; font-weight:700;" title="Bild mit Maus packen & in alle 4 Richtungen ziehen oder Pfeiltasten nutzen">AUSSCHNITT:</span>' +
        '<button type="button" data-action="focus" data-val="50% 0%" title="Oben fokussieren" style="display:inline-flex;align-items:center;gap:3px;">' + acpArrowUpSvg + '<span>Oben</span></button>' +
        '<button type="button" data-action="focus" data-val="50% 50%" title="Mitte zurücksetzen" style="display:inline-flex;align-items:center;gap:3px;">' + acpTargetSvg + '<span>Mitte</span></button>' +
        '<button type="button" data-action="focus" data-val="50% 100%" title="Unten fokussieren" style="display:inline-flex;align-items:center;gap:3px;">' + acpArrowDownSvg + '<span>Unten</span></button>' +
        '<span class="acp-tb-pan-readout" title="Maus-Ziehen oder Pfeiltasten (Shift = 10%)" style="color:#94a3b8;font-size:10px;font-weight:700;font-variant-numeric:tabular-nums;padding:2px 6px;border-radius:4px;background:rgba(148,163,184,0.12);border:1px solid rgba(148,163,184,0.25);white-space:nowrap;">50% · 50%</span>' +
        '<span class="tb-sep"></span>' +
        '<span class="acp-tb-quality-badge" title="Live-Qualitätsprüfung anhand der echten Original-Auflösung" style="font-size:10px;font-weight:800;padding:2px 8px;border-radius:4px;border:1px solid rgba(16,185,129,0.38);background:rgba(16,185,129,0.16);color:#6ee7b7;white-space:nowrap;">Scharf</span>' +
      '</div>';

    function acpResolveImageAspectWrapper(elImg) {
      var pEl = elImg && elImg.parentElement;
      if (!pEl) return null;
      var pTag = (pEl.tagName || "").toLowerCase();
      if (pTag === "body" || pTag === "html" || pTag === "section" || pTag === "article" || pTag === "main" || pTag === "header" || pTag === "footer") {
        return null;
      }
      if (pEl.classList.contains("hero-media") || pEl.classList.contains("job-image-wrap") || pEl.classList.contains("team-media")) {
        return { el: pEl, kind: "managed" };
      }
      if (pTag !== "div" && pTag !== "figure" && pTag !== "span" && pTag !== "picture") {
        return null;
      }
      if (!pEl.children || pEl.children.length !== 1 || pEl.children[0] !== elImg) {
        return null;
      }
      for (var ni = 0; ni < pEl.childNodes.length; ni++) {
        var cNode = pEl.childNodes[ni];
        if (cNode && cNode.nodeType === 3 && String(cNode.nodeValue || "").trim().length > 0) {
          return null;
        }
      }
      var iframeWin = (elImg.ownerDocument && elImg.ownerDocument.defaultView) || window;
      var pCs = null;
      var iCs = null;
      try {
        pCs = iframeWin.getComputedStyle(pEl);
        iCs = iframeWin.getComputedStyle(elImg);
      } catch (_) {}
      if (pCs && (pCs.display === "grid" || pCs.display === "inline-grid")) {
        return null;
      }
      if (iCs && iCs.position === "absolute") {
        return null;
      }
      var hasInlineRatio = Boolean(pEl.style && pEl.style.aspectRatio);
      var hasComputedRatio = Boolean(pCs && pCs.aspectRatio && pCs.aspectRatio !== "auto");
      if (hasInlineRatio || hasComputedRatio) {
        return { el: pEl, kind: "aspect" };
      }
      return null;
    }

    function syncWrapperOnWidthChange(wrapper, curH) {
      if (!wrapper || !wrapper.el) return;
      wrapper.el.style.aspectRatio = "";
      var hadExplicitPxH = /^\d+(\.\d+)?px$/i.test(String(wrapper.el.style.height || "").trim());
      wrapper.el.style.height = hadExplicitPxH ? (curH + "px") : "auto";
    }

    var imgWrapperInit = acpResolveImageAspectWrapper(img);
    function acpGetActiveImageWrapper() {
      if (imgWrapperInit && imgWrapperInit.el && imgWrapperInit.el.isConnected) {
        return imgWrapperInit;
      }
      var resolved = acpResolveImageAspectWrapper(img);
      if (resolved) imgWrapperInit = resolved;
      return resolved;
    }
    var imgInitialSnap = {
      height: img.style.height || "",
      maxHeight: img.style.maxHeight || "",
      minHeight: img.style.minHeight || "",
      aspectRatio: img.style.aspectRatio || "",
      flex: img.style.flex || "",
      width: img.style.width || "",
      maxWidth: img.style.maxWidth || "",
      objectFit: img.style.objectFit || "",
      objectPosition: img.style.objectPosition || "",
      transform: img.style.transform || "",
      transformOrigin: img.style.transformOrigin || "",
      clipPath: img.style.clipPath || "",
      backgroundColor: img.style.backgroundColor || "",
      parentEl: imgWrapperInit ? imgWrapperInit.el : null,
      parentHeight: imgWrapperInit ? (imgWrapperInit.el.style.height || "") : null,
      parentMaxHeight: imgWrapperInit ? (imgWrapperInit.el.style.maxHeight || "") : null,
      parentMinHeight: imgWrapperInit ? (imgWrapperInit.el.style.minHeight || "") : null,
      parentAspectRatio: imgWrapperInit ? (imgWrapperInit.el.style.aspectRatio || "") : null
    };

    function showPerImageResetBtn(show) {
      var rb = tb.querySelector(".acp-tb-img-reset");
      if (rb) rb.style.display = show ? "inline-flex" : "none";
    }

    function markImgSectionDirty() {
      showPerImageResetBtn(true);
      acpDraftSavedClean = false;
      var secInfo = acpResolveInlineSection(img);
      if (secInfo && secInfo.el) {
        acpDirtySections.add(secInfo.id);
        secInfo.el.classList.add("acp-inline-dirty-section");
        acpUpdateInlineEditStatus();
      }
    }

    function applyHeightPx(rawPx) {
      var numH = parseInt(rawPx, 10);
      if (isNaN(numH)) return;
      numH = Math.max(80, Math.min(900, numH));
      var h = numH + "px";
      img.style.aspectRatio = "";
      img.style.flex = "0 0 auto";
      img.style.height = h;
      img.style.maxHeight = "none";
      img.style.objectFit = "cover";
      var hWrapper = acpGetActiveImageWrapper();
      if (hWrapper && hWrapper.el) {
        hWrapper.el.style.aspectRatio = "";
        hWrapper.el.style.height = h;
        hWrapper.el.style.maxHeight = "none";
      }
      acpUpdateImageToolbarActiveStates(tb, img);
      markImgSectionDirty();
      setTimeout(function() { acpPositionImageControls(img); }, 40);
    }

    function applyAspectRatio(ratioKey) {
      var targetRatio = 0;
      var ratioCss = "";
      if (ratioKey === "orig") {
        if (!(img.naturalWidth > 0 && img.naturalHeight > 0)) return;
        targetRatio = img.naturalWidth / img.naturalHeight;
        ratioCss = img.naturalWidth + " / " + img.naturalHeight;
        acpApplyZoomClip(img, 1, 50, 50);
      } else if (ratioKey === "16/9") {
        targetRatio = 16 / 9;
        ratioCss = "16 / 9";
      } else if (ratioKey === "4/3") {
        targetRatio = 4 / 3;
        ratioCss = "4 / 3";
      } else if (ratioKey === "1/1") {
        targetRatio = 1;
        ratioCss = "1 / 1";
      } else if (ratioKey === "3/4") {
        targetRatio = 3 / 4;
        ratioCss = "3 / 4";
      } else {
        return;
      }

      var curW = Math.round(img.getBoundingClientRect().width || img.offsetWidth || 300);
      var isFullBleed = img.classList.contains("card-img-top") || img.classList.contains("hero-media-img");
      var parentW = (img.parentElement && img.parentElement.clientWidth) ? img.parentElement.clientWidth : 0;

      if (!isFullBleed) {
        if (parentW > 0 && curW >= parentW - 4) {
          if (curW / targetRatio > 900) {
            img.style.width = Math.max(48, Math.round(900 * targetRatio)) + "px";
            img.style.maxWidth = "100%";
          }
        } else {
          var wUse = (curW / targetRatio > 900) ? Math.max(48, Math.round(900 * targetRatio)) : curW;
          img.style.width = wUse + "px";
          img.style.maxWidth = "100%";
        }
      }

      img.style.aspectRatio = ratioCss;
      img.style.flex = "0 0 auto";
      img.style.height = "auto";
      img.style.minHeight = "0";
      img.style.maxHeight = "900px";
      img.style.objectFit = "cover";
      img.style.backgroundColor = "";

      var arWrapper = acpGetActiveImageWrapper();
      if (arWrapper && arWrapper.el) {
        arWrapper.el.style.aspectRatio = ratioCss;
        arWrapper.el.style.height = "auto";
        arWrapper.el.style.minHeight = "0";
        arWrapper.el.style.maxHeight = (arWrapper.kind === "managed") ? "none" : "";
      }

      acpUpdateImageToolbarActiveStates(tb, img);
      markImgSectionDirty();
      setTimeout(function() {
        acpUpdateImageToolbarActiveStates(tb, img);
        acpPositionImageControls(img);
      }, 40);
    }

    function applyPanXY(xPct, yPct) {
      var cx = Math.max(0, Math.min(100, Math.round(xPct)));
      var cy = Math.max(0, Math.min(100, Math.round(yPct)));
      if ((img.style.objectFit || "").toLowerCase() !== "contain") {
        img.style.objectFit = "cover";
      }
      img.style.objectPosition = cx + "% " + cy + "%";
      var curZ = acpParseImageZoom(img);
      if (curZ > 1.001) acpApplyZoomClip(img, curZ, cx, cy);
      acpUpdateImageToolbarActiveStates(tb, img);
      markImgSectionDirty();
    }

    function applyZoomLevel(nextZoom) {
      var pos = acpParseObjectPosition(img);
      var z = acpApplyZoomClip(img, nextZoom, pos.x, pos.y);
      if (z > 1.001 && (img.style.objectFit || "").toLowerCase() === "contain") {
        img.style.objectFit = "cover";
      }
      acpUpdateImageToolbarActiveStates(tb, img);
      markImgSectionDirty();
    }

    function applyWidthPx(rawW) {
      var numW = parseInt(rawW, 10);
      if (isNaN(numW)) return;
      numW = Math.max(48, Math.min(1120, numW));
      var wWrapper = acpGetActiveImageWrapper();
      var curH = Math.round(img.offsetHeight || 200);
      if (img.style.height === "auto" || img.style.aspectRatio || (wWrapper && (wWrapper.el.style.aspectRatio || wWrapper.kind === "aspect"))) {
        img.style.height = curH + "px";
        img.style.aspectRatio = "";
      }
      syncWrapperOnWidthChange(wWrapper, curH);
      img.style.width = numW + "px";
      img.style.maxWidth = "100%";
      img.style.objectFit = (img.style.objectFit || "").toLowerCase() === "contain" ? "contain" : "cover";
      acpUpdateImageToolbarActiveStates(tb, img);
      markImgSectionDirty();
      setTimeout(function() { acpPositionImageControls(img); }, 40);
    }

    var wInputEl = tb.querySelector(".acp-tb-width-input");
    if (wInputEl) {
      wInputEl.addEventListener("click", function(e) { e.stopPropagation(); });
      wInputEl.addEventListener("mousedown", function(e) { e.stopPropagation(); });
      wInputEl.addEventListener("keydown", function(e) {
        e.stopPropagation();
        if (e.key === "Enter") {
          e.preventDefault();
          applyWidthPx(wInputEl.value);
          wInputEl.blur();
        }
      });
      wInputEl.addEventListener("change", function() {
        applyWidthPx(wInputEl.value);
      });
    }

    var hInputEl = tb.querySelector(".acp-tb-height-input");
    if (hInputEl) {
      hInputEl.addEventListener("click", function(e) { e.stopPropagation(); });
      hInputEl.addEventListener("mousedown", function(e) { e.stopPropagation(); });
      hInputEl.addEventListener("keydown", function(e) {
        e.stopPropagation();
        if (e.key === "Enter") {
          e.preventDefault();
          applyHeightPx(hInputEl.value);
          hInputEl.blur();
        }
      });
      hInputEl.addEventListener("change", function() {
        applyHeightPx(hInputEl.value);
      });
    }

    tb.addEventListener("click", function(e) {
      e.stopPropagation();
      var btn = e.target.closest("button");
      if (!btn) return;
      var action = btn.getAttribute("data-action");
      var val = btn.getAttribute("data-val");

      if (action === "close") {
        acpDeselectImage();
        return;
      }
      if (action === "swap-forward") {
        acpOpenMediaPicker({ type: "image", targetEl: img, doc: doc, isPlaceholderBox: false, pageLoadGen: acpCurrentPageLoadGen });
        return;
      }

      if (action === "ratio") {
        applyAspectRatio(val);
      } else if (action === "focus") {
        img.style.objectFit = "cover";
        img.style.objectPosition = val;
        var posAfter = acpParseObjectPosition(img);
        var curZAfter = acpParseImageZoom(img);
        if (curZAfter > 1.001) acpApplyZoomClip(img, curZAfter, posAfter.x, posAfter.y);
        acpUpdateImageToolbarActiveStates(tb, img);
        markImgSectionDirty();
      } else if (action === "zoom-step") {
        var deltaZ = parseFloat(val) || 0;
        applyZoomLevel(acpParseImageZoom(img) + deltaZ);
      } else if (action === "zoom-reset") {
        applyZoomLevel(1);
      } else if (action === "img-reset") {
        img.style.height = imgInitialSnap.height;
        img.style.maxHeight = imgInitialSnap.maxHeight;
        img.style.minHeight = imgInitialSnap.minHeight;
        img.style.aspectRatio = imgInitialSnap.aspectRatio;
        img.style.flex = imgInitialSnap.flex;
        img.style.width = imgInitialSnap.width;
        img.style.maxWidth = imgInitialSnap.maxWidth;
        img.style.objectFit = imgInitialSnap.objectFit;
        img.style.objectPosition = imgInitialSnap.objectPosition;
        img.style.transform = imgInitialSnap.transform;
        img.style.transformOrigin = imgInitialSnap.transformOrigin;
        img.style.clipPath = imgInitialSnap.clipPath;
        img.style.backgroundColor = imgInitialSnap.backgroundColor;
        if (imgInitialSnap.parentEl && imgInitialSnap.parentEl.isConnected) {
          if (imgInitialSnap.parentHeight !== null) imgInitialSnap.parentEl.style.height = imgInitialSnap.parentHeight;
          if (imgInitialSnap.parentMaxHeight !== null) imgInitialSnap.parentEl.style.maxHeight = imgInitialSnap.parentMaxHeight;
          if (imgInitialSnap.parentMinHeight !== null) imgInitialSnap.parentEl.style.minHeight = imgInitialSnap.parentMinHeight;
          if (imgInitialSnap.parentAspectRatio !== null) imgInitialSnap.parentEl.style.aspectRatio = imgInitialSnap.parentAspectRatio;
        }
        showPerImageResetBtn(false);
        acpUpdateImageToolbarActiveStates(tb, img);
        setTimeout(function() { acpPositionImageControls(img); }, 40);
      } else if (action === "fit-toggle") {
        var curFit = (img.style.objectFit || "").toLowerCase();
        if (curFit === "contain") {
          img.style.objectFit = "cover";
          img.style.backgroundColor = "";
        } else {
          applyZoomLevel(1);
          img.style.objectFit = "contain";
          img.style.objectPosition = "50% 50%";
          img.style.backgroundColor = "#f8fafc";
        }
        acpUpdateImageToolbarActiveStates(tb, img);
        markImgSectionDirty();
      }
    });

    // 4-Richtungen Maus-Pan direkt auf dem markierten Bild + Pfeiltasten (← ↑ ↓ →)
    img.style.cursor = "grab";
    var isPanning = false;
    var panMoved = false;
    var panStartMouseX = 0, panStartMouseY = 0;
    var panStartX = 50, panStartY = 50;

    function onImgMouseDown(e) {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      isPanning = true;
      panMoved = false;
      panStartMouseX = e.clientX;
      panStartMouseY = e.clientY;
      var cur = acpParseObjectPosition(img);
      panStartX = cur.x;
      panStartY = cur.y;
      img.style.cursor = "grabbing";
      var rect = img.getBoundingClientRect();
      var refW = Math.max(120, rect.width || 300);
      var refH = Math.max(120, rect.height || 300);

      function onPanMove(mv) {
        if (!isPanning) return;
        var dx = mv.clientX - panStartMouseX;
        var dy = mv.clientY - panStartMouseY;
        if (Math.abs(dx) >= 3 || Math.abs(dy) >= 3) panMoved = true;
        if (!panMoved) return;
        var nx = Math.max(0, Math.min(100, Math.round(panStartX - (dx / refW) * 100)));
        var ny = Math.max(0, Math.min(100, Math.round(panStartY - (dy / refH) * 100)));
        img.style.objectFit = "cover";
        img.style.objectPosition = nx + "% " + ny + "%";
        var panZ = acpParseImageZoom(img);
        if (panZ > 1.001) acpApplyZoomClip(img, panZ, nx, ny);
        var pr = tb.querySelector(".acp-tb-pan-readout");
        if (pr) pr.textContent = nx + "% · " + ny + "%";
        if (handle) handle.innerHTML = acpResizeSvg + ' <span>Ausschnitt: ' + nx + '% · ' + ny + '%</span>';
      }

      function onPanUp() {
        if (!isPanning) return;
        isPanning = false;
        img.style.cursor = "grab";
        doc.removeEventListener("mousemove", onPanMove);
        doc.removeEventListener("mouseup", onPanUp);
        try {
          window.removeEventListener("mousemove", onPanMove);
          window.removeEventListener("mouseup", onPanUp);
        } catch (_) {}
        if (panMoved) {
          acpUpdateImageToolbarActiveStates(tb, img);
          markImgSectionDirty();
        }
        if (handle) handle.innerHTML = acpResizeSvg + ' <span>Ziehen</span>';
      }

      doc.addEventListener("mousemove", onPanMove);
      doc.addEventListener("mouseup", onPanUp);
      try {
        window.addEventListener("mousemove", onPanMove);
        window.addEventListener("mouseup", onPanUp);
      } catch (_) {}
    }

    function onArrowKeyPan(e) {
      var activeImg = inlineState.currentSelectedImg || currentSelectedImg;
      if (!activeImg || activeImg !== img) return;
      var activeTag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
      if (activeTag === "input" || activeTag === "textarea" || activeTag === "select") return;
      if (e.target && e.target.isContentEditable) return;
      var step = e.shiftKey ? 10 : 2;
      var cur = acpParseObjectPosition(img);
      if (e.key === "ArrowLeft") { e.preventDefault(); applyPanXY(cur.x - step, cur.y); }
      else if (e.key === "ArrowRight") { e.preventDefault(); applyPanXY(cur.x + step, cur.y); }
      else if (e.key === "ArrowUp") { e.preventDefault(); applyPanXY(cur.x, cur.y - step); }
      else if (e.key === "ArrowDown") { e.preventDefault(); applyPanXY(cur.x, cur.y + step); }
    }

    function onImgWheelZoom(e) {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      e.stopPropagation();
      var stepZ = e.deltaY < 0 ? 0.1 : -0.1;
      applyZoomLevel(acpParseImageZoom(img) + stepZ);
    }

    img.addEventListener("mousedown", onImgMouseDown);
    img.addEventListener("wheel", onImgWheelZoom, { passive: false });
    doc.addEventListener("keydown", onArrowKeyPan);
    try { window.addEventListener("keydown", onArrowKeyPan); } catch (_) {}
    inlineState.currentImagePanCleanup = currentImagePanCleanup = function() {
      img.removeEventListener("mousedown", onImgMouseDown);
      img.removeEventListener("wheel", onImgWheelZoom);
      doc.removeEventListener("keydown", onArrowKeyPan);
      try { window.removeEventListener("keydown", onArrowKeyPan); } catch (_) {}
    };

    var handle = doc.createElement("div");
    handle.id = "acp-active-image-handle";
    handle.className = "acp-img-resize-handle";
    handle.innerHTML = acpResizeSvg + ' <span>Ziehen</span>';

    // Drag handling
    var isDragging = false;
    var startY = 0;
    var startHeight = 0;

    handle.addEventListener("mousedown", function(e) {
      e.preventDefault();
      e.stopPropagation();
      isDragging = true;
      startY = e.clientY;
      startHeight = img.offsetHeight || 300;

      function onMouseMove(moveEvent) {
        if (!isDragging) return;
        var delta = moveEvent.clientY - startY;
        var newH = Math.max(80, Math.min(900, startHeight + delta));
        img.style.aspectRatio = "";
        img.style.flex = "0 0 auto";
        img.style.height = newH + "px";
        img.style.maxHeight = "none";
        img.style.objectFit = "cover";
        var bdWrapper = acpGetActiveImageWrapper();
        if (bdWrapper && bdWrapper.el) {
          bdWrapper.el.style.aspectRatio = "";
          bdWrapper.el.style.height = newH + "px";
          bdWrapper.el.style.maxHeight = "none";
        }
        handle.innerHTML = acpResizeSvg + ' <span>Höhe: ' + newH + 'px</span>';
        acpPositionImageControls(img);
      }

      function onMouseUp() {
        if (!isDragging) return;
        isDragging = false;
        doc.removeEventListener("mousemove", onMouseMove);
        doc.removeEventListener("mouseup", onMouseUp);
        try {
          window.removeEventListener("mousemove", onMouseMove);
          window.removeEventListener("mouseup", onMouseUp);
        } catch (_) {}

        var dragSecInfo = acpResolveInlineSection(img);
        if (dragSecInfo) {
          var sec = dragSecInfo.el;
          var secId = dragSecInfo.id;
          acpDirtySections.add(secId);
          sec.classList.add("acp-inline-dirty-section");
          acpUpdateInlineEditStatus();
        }
        markImgSectionDirty();
        handle.innerHTML = acpResizeSvg + ' <span>Ziehen</span>';
        acpPositionImageControls(img);
        var tbEl = doc.getElementById("acp-active-image-toolbar");
        if (tbEl) acpUpdateImageToolbarActiveStates(tbEl, img);
      }

      doc.addEventListener("mousemove", onMouseMove);
      doc.addEventListener("mouseup", onMouseUp);
      try {
        window.addEventListener("mousemove", onMouseMove);
        window.addEventListener("mouseup", onMouseUp);
      } catch (_) {}
    });

    var isFullBleedImg = img.classList.contains("card-img-top") || img.classList.contains("hero-media-img");
    if (!isFullBleedImg) {
      var rightHandle = doc.createElement("div");
      rightHandle.id = "acp-active-image-handle-right";
      rightHandle.className = "acp-img-handle-right";
      rightHandle.title = "Breite ziehen";
      rightHandle.innerHTML = '<svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><line x1="2.5" y1="2" x2="2.5" y2="12"/><line x1="5.5" y1="2" x2="5.5" y2="12"/></svg>';

      rightHandle.addEventListener("mousedown", function(e) {
        e.preventDefault();
        e.stopPropagation();
        var rDragging = true;
        var sX = e.clientX;
        var sW = img.offsetWidth || 120;
        var rhWrapper = acpGetActiveImageWrapper();
        var rhCurH = Math.round(img.offsetHeight || 200);
        if (img.style.aspectRatio || img.style.height === "auto" || (rhWrapper && (rhWrapper.el.style.aspectRatio || rhWrapper.kind === "aspect"))) {
          img.style.height = rhCurH + "px";
          img.style.aspectRatio = "";
        }
        var maxParentW = (img.parentElement && img.parentElement.clientWidth) ? Math.max(240, img.parentElement.clientWidth) : 960;

        function onRMove(mv) {
          if (!rDragging) return;
          var newW = Math.max(48, Math.min(maxParentW, Math.round(sW + (mv.clientX - sX))));
          syncWrapperOnWidthChange(rhWrapper, rhCurH);
          img.style.width = newW + "px";
          img.style.maxWidth = "100%";
          img.style.objectFit = (img.style.objectFit || "").toLowerCase() === "contain" ? "contain" : "cover";
          handle.innerHTML = acpResizeSvg + ' <span>' + newW + ' × ' + Math.round(img.offsetHeight || 0) + ' px</span>';
          acpUpdateImageToolbarActiveStates(tb, img);
          acpPositionImageControls(img);
        }
        function onRUp() {
          if (!rDragging) return;
          rDragging = false;
          doc.removeEventListener("mousemove", onRMove);
          doc.removeEventListener("mouseup", onRUp);
          try { window.removeEventListener("mousemove", onRMove); window.removeEventListener("mouseup", onRUp); } catch (_) {}
          markImgSectionDirty();
          handle.innerHTML = acpResizeSvg + ' <span>Ziehen</span>';
          acpUpdateImageToolbarActiveStates(tb, img);
          acpPositionImageControls(img);
        }
        doc.addEventListener("mousemove", onRMove);
        doc.addEventListener("mouseup", onRUp);
        try { window.addEventListener("mousemove", onRMove); window.addEventListener("mouseup", onRUp); } catch (_) {}
      });

      var cornerHandle = doc.createElement("div");
      cornerHandle.id = "acp-active-image-handle-corner";
      cornerHandle.className = "acp-img-handle-corner";
      cornerHandle.title = "Ecke ziehen: Proportional vergrössern/verkleinern (Shift = exakt 1:1 Quadrat)";
      cornerHandle.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>';

      cornerHandle.addEventListener("mousedown", function(e) {
        e.preventDefault();
        e.stopPropagation();
        var cDragging = true;
        var sX = e.clientX, sY = e.clientY;
        var sW = img.offsetWidth || 120;
        var sH = img.offsetHeight || 120;
        var ratio = sW / Math.max(1, sH);
        var maxParentW = (img.parentElement && img.parentElement.clientWidth) ? Math.max(240, img.parentElement.clientWidth) : 960;

        function onCMove(mv) {
          if (!cDragging) return;
          var dx = mv.clientX - sX;
          var dy = mv.clientY - sY;
          var delta = (Math.abs(dx) >= Math.abs(dy)) ? dx : dy * ratio;
          var newW = Math.max(48, Math.min(maxParentW, Math.round(sW + delta)));
          var newH = mv.shiftKey ? newW : Math.max(48, Math.min(900, Math.round(newW / ratio)));
          img.style.aspectRatio = "";
          img.style.width = newW + "px";
          img.style.maxWidth = "100%";
          img.style.height = newH + "px";
          img.style.maxHeight = "none";
          var chWrapper = acpGetActiveImageWrapper();
          if (chWrapper && chWrapper.el) {
            chWrapper.el.style.aspectRatio = "";
            chWrapper.el.style.height = newH + "px";
            chWrapper.el.style.maxHeight = "none";
          }
          img.style.objectFit = (img.style.objectFit || "").toLowerCase() === "contain" ? "contain" : "cover";
          handle.innerHTML = acpResizeSvg + ' <span>' + newW + ' × ' + newH + ' px</span>';
          acpUpdateImageToolbarActiveStates(tb, img);
          acpPositionImageControls(img);
        }
        function onCUp() {
          if (!cDragging) return;
          cDragging = false;
          doc.removeEventListener("mousemove", onCMove);
          doc.removeEventListener("mouseup", onCUp);
          try { window.removeEventListener("mousemove", onCMove); window.removeEventListener("mouseup", onCUp); } catch (_) {}
          markImgSectionDirty();
          handle.innerHTML = acpResizeSvg + ' <span>Ziehen</span>';
          acpUpdateImageToolbarActiveStates(tb, img);
          acpPositionImageControls(img);
        }
        doc.addEventListener("mousemove", onCMove);
        doc.addEventListener("mouseup", onCUp);
        try { window.addEventListener("mousemove", onCMove); window.addEventListener("mouseup", onCUp); } catch (_) {}
      });

      doc.body.appendChild(rightHandle);
      doc.body.appendChild(cornerHandle);
    }

    doc.body.appendChild(tb);
    doc.body.appendChild(handle);
    acpPositionImageControls(img);
    if (doc.defaultView && typeof doc.defaultView.requestAnimationFrame === "function") {
      doc.defaultView.requestAnimationFrame(function() { acpPositionImageControls(img); });
    }
    acpUpdateImageToolbarActiveStates(tb, img);
  }

  doc._acpSelectImage = acpSelectImage;
  doc._acpDeselectImage = acpDeselectImage;
  doc._acpSelectPlaceholderBox = acpSelectPlaceholderBox;

  if (!acpIsLightMode()) {
    acpInitUnitToolbarForIframe(doc);
  }

  // 5. Attach listeners (once per document)
  if (!doc._acpInlineListenersAttached) {
    doc._acpInlineListenersAttached = true;

    if (doc.defaultView) {
      doc.defaultView.addEventListener("scroll", function() {
        var activeTarget = inlineState.currentSelectedImg || inlineState.currentSelectedPlaceholder;
        if (activeTarget) acpPositionImageControls(activeTarget);
      }, { passive: true });
      doc.defaultView.addEventListener("resize", function() {
        var activeTarget = inlineState.currentSelectedImg || inlineState.currentSelectedPlaceholder;
        if (activeTarget) acpPositionImageControls(activeTarget);
      }, { passive: true });
    }

    doc.addEventListener("click", function(e) {
      if (!acpInlineEditActive) return;
      if (e.target.closest("#acp-active-unit-toolbar") || e.target.closest("#acp-active-image-toolbar") || e.target.closest("#acp-active-image-handle") || e.target.closest("#acp-active-image-handle-right") || e.target.closest("#acp-active-image-handle-corner")) {
        return;
      }
      var img = e.target.closest("img");
      if (acpIsLightMode() && img) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (img && img.getAttribute("data-acp-image") === "true") {
        e.preventDefault();
        e.stopPropagation();
        acpSelectImage(img);
        return;
      }
      if (!acpIsLightMode()) {
        var ovHitEl = e.target.closest('[data-acp-overlay-pass="1"]');
        var isOverlayHit = Boolean(ovHitEl);
        var isTextOrInteractiveHit = !isOverlayHit && Boolean(e.target.closest('[data-acp-editable="true"], a, button, input, select, textarea, h1, h2, h3, h4, p'));
        if (!isTextOrInteractiveHit) {
          var directWrap = ovHitEl ? ovHitEl.parentElement : e.target.closest("div, figure, picture");
          if (directWrap && !directWrap.matches("section, article, header, footer, main, nav, body")) {
            var directPhImgs = Array.from(directWrap.children).filter(function(ch) {
              return ch.tagName && ch.tagName.toLowerCase() === "img" && ch.getAttribute("data-acp-image") === "true" && acpIsPlaceholderImg(ch);
            });
            if (directPhImgs.length === 1 && (isOverlayHit || !directWrap.querySelector("a, button, h1, h2, h3"))) {
              e.preventDefault();
              e.stopPropagation();
              acpSelectImage(directPhImgs[0]);
              return;
            }
          }
        }
        var phBox = e.target.closest('[data-acp-placeholder-box="true"]');
        if (phBox) {
          e.preventDefault();
          e.stopPropagation();
          acpSelectPlaceholderBox(phBox);
          return;
        }
      }
      acpDeselectImage();
      var a = e.target.closest("a[href]") || e.target.closest("a");
      if (a) {
        e.preventDefault();
        e.stopPropagation();
        acpSelectInlineLink(a);
      } else {
        acpDeselectInlineLink();
      }
      var btn = e.target.closest("button:not(.btn-swap-exec)");
      if (btn) {
        e.preventDefault();
        e.stopPropagation();
      }
      var lbl = e.target.closest("label");
      if (lbl) {
        e.preventDefault();
      }
    }, true);

    doc.addEventListener("input", function(e) {
      if (!acpInlineEditActive) return;
      var secInfo = acpResolveInlineSection(e.target);
      if (secInfo) {
        acpDirtySections.add(secInfo.id);
        secInfo.el.classList.add("acp-inline-dirty-section");
        acpUpdateInlineEditStatus();
      } else {
        acpShowToast("Dieser Bereich hat keine gültige Sektions-ID und kann nicht direkt gespeichert werden.");
      }
    }, true);

    doc.addEventListener("paste", function(e) {
      if (!acpInlineEditActive) return;
      var target = e.target;
      if (target && target.isContentEditable) {
        e.preventDefault();
        var text = (e.clipboardData || window.clipboardData).getData("text/plain");
        doc.execCommand("insertText", false, text);
      }
    }, true);

    doc.addEventListener("keydown", function(e) {
      if (!acpInlineEditActive) return;
      if (e.key === "Enter") {
        var tag = (e.target.tagName || "").toLowerCase();
        var singleLineClasses = ["section-kicker", "contacts-panel-title", "leader-name", "leader-role", "leader-phone", "sparte-tag-badge", "sparte-tab-num", "sparte-tab-title", "timeline-year"];
        var isSingleLineClass = singleLineClasses.some(function(cls) { return e.target.classList && e.target.classList.contains(cls); });
        if (["h1", "h2", "h3", "h4", "h5", "h6", "button", "a", "span", "strong", "label"].indexOf(tag) !== -1 || isSingleLineClass) {
          e.preventDefault();
        }
      } else if (e.key === "Escape") {
        var im = document.getElementById("acp-images-modal");
        if (im && im.classList.contains("is-open")) {
          acpCloseImagesModal();
          return;
        }
        if (doc._acpUnitDragState) {
          acpCancelUnitDrag(doc);
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        var hadUnitToolbar = Boolean(doc._acpActiveUnitEl);
        var hadSelection = Boolean(inlineState.currentSelectedImg || inlineState.currentSelectedPlaceholder || acpSelectedInlineLink || hadUnitToolbar);
        acpDeselectImage();
        acpDeselectInlineLink();
        if (hadUnitToolbar) {
          acpClearActiveUnitToolbar(doc);
          e.preventDefault();
          e.stopPropagation();
        }
        if (hadSelection) {
          return;
        }
        if (acpIsLightMode()) {
          if (doc.activeElement && typeof doc.activeElement.blur === "function") {
            doc.activeElement.blur();
          }
        } else {
          acpToggleInlineEdit(false);
        }
      }
    }, true);
  }
}

function acpRemoveInlineEditFromIframe(doc) {
  if (!doc) return;
  if (typeof doc._acpDeselectImage === "function") {
    try { doc._acpDeselectImage(); } catch (_) {}
  }
  acpDeselectInlineLink();
  var selLinks = doc.querySelectorAll("a.acp-link-selected");
  for (var sl = 0; sl < selLinks.length; sl++) {
    selLinks[sl].classList.remove("acp-link-selected");
  }
  acpCancelUnitDrag(doc);
  acpClearActiveUnitToolbar(doc);
  if (!doc.querySelector('[data-wp-grid="true"], [data-wp-desc="true"]')) {
    var prevGridStyle = doc.getElementById("acp-unit-grid-preview-css");
    if (prevGridStyle) prevGridStyle.remove();
  }
  var oldUnitTb = doc.getElementById("acp-active-unit-toolbar");
  if (oldUnitTb) oldUnitTb.remove();
  var unitHovered = doc.querySelectorAll(".acp-unit-hovered, [data-acp-unit-item], [data-acp-unit-group], [data-acp-unit-container]");
  for (var uh = 0; uh < unitHovered.length; uh++) {
    unitHovered[uh].classList.remove("acp-unit-hovered");
    unitHovered[uh].removeAttribute("data-acp-unit-item");
    unitHovered[uh].removeAttribute("data-acp-unit-group");
    unitHovered[uh].removeAttribute("data-acp-unit-container");
  }
  var oldTb = doc.getElementById("acp-active-image-toolbar");
  if (oldTb) oldTb.remove();
  var oldHandle = doc.getElementById("acp-active-image-handle");
  if (oldHandle) oldHandle.remove();
  var oldRight = doc.getElementById("acp-active-image-handle-right");
  if (oldRight) oldRight.remove();
  var oldCorner = doc.getElementById("acp-active-image-handle-corner");
  if (oldCorner) oldCorner.remove();

  var editables = doc.querySelectorAll('[data-acp-editable="true"]');
  for (var i = 0; i < editables.length; i++) {
    editables[i].removeAttribute("contenteditable");
    editables[i].removeAttribute("data-acp-editable");
  }
  var imgs = doc.querySelectorAll('[data-acp-image="true"]');
  for (var k = 0; k < imgs.length; k++) {
    imgs[k].removeAttribute("data-acp-image");
    imgs[k].classList.remove("acp-img-selected", "acp-img-warn-quality", "acp-img-low-quality");
    if (imgs[k].style && (imgs[k].style.cursor === "grab" || imgs[k].style.cursor === "grabbing")) imgs[k].style.cursor = "";
  }
  var phBoxes = doc.querySelectorAll('[data-acp-placeholder-box], .acp-placeholder-selected');
  for (var pb = 0; pb < phBoxes.length; pb++) {
    phBoxes[pb].removeAttribute("data-acp-placeholder-box");
    phBoxes[pb].classList.remove("acp-placeholder-selected");
  }
  var overlayPasses = doc.querySelectorAll("[data-acp-overlay-pass]");
  for (var op = 0; op < overlayPasses.length; op++) {
    if (overlayPasses[op].style && typeof overlayPasses[op].style.removeProperty === "function") {
      overlayPasses[op].style.removeProperty("pointer-events");
    }
    overlayPasses[op].removeAttribute("data-acp-overlay-pass");
  }
  var dirtySecs = doc.querySelectorAll('.acp-inline-dirty-section');
  for (var j = 0; j < dirtySecs.length; j++) {
    dirtySecs[j].classList.remove('acp-inline-dirty-section');
  }
  var style = doc.getElementById("acp-inline-edit-styles");
  if (style) style.remove();
}

function acpDisableInlineEdit(docOverride) {
  return acpRemoveInlineEditFromIframe(docOverride || acpInlineCurrentDoc);
}

var acpLastPublishedCh = "";
var acpJustPublishedAtCh = "";
var acpActiveServerDraft = null;
var acpDraftSaving = false;
var acpDraftSavedClean = false;

function acpFormatNowCh() {
  var now = new Date();
  try {
    var parts = new Intl.DateTimeFormat("de-CH", {
      timeZone: "Europe/Zurich",
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    }).formatToParts(now);
    var map = {};
    for (var i = 0; i < parts.length; i++) map[parts[i].type] = parts[i].value;
    if (map.day && map.month && map.hour && map.minute) {
      return map.day + "." + map.month + "., " + map.hour + ":" + map.minute + " Uhr";
    }
  } catch (_) {}
  var pad = function(n) { return (n < 10 ? "0" : "") + n; };
  return pad(now.getDate()) + "." + pad(now.getMonth() + 1) + "., " + pad(now.getHours()) + ":" + pad(now.getMinutes()) + " Uhr";
}

function acpCheckServerDraftForCurrentPage() {
  var iframe = document.getElementById("acp-widget-viewport");
  if (!iframe) return;
  var targetFile = acpGetActualIframeFile(iframe);
  var clientSlug = acpResolveActiveClientSlug();
  if (!clientSlug || !targetFile) return;

  fetch("/api/publish-career/cockpit/draft?client=" + encodeURIComponent(clientSlug) + "&file=" + encodeURIComponent(targetFile), {
    credentials: "same-origin"
  })
  .then(function(r) { return r.ok ? r.json() : null; })
  .then(function(data) {
    if (!data || !data.ok) return;
    if (!acpJustPublishedAtCh && data.last_published_ch) acpLastPublishedCh = data.last_published_ch;
    var banner = document.getElementById("acp-draft-resume-banner");
    var msg = document.getElementById("acp-draft-resume-msg");
    if (data.has_draft && data.draft && data.draft.sections) {
      acpActiveServerDraft = { file: targetFile, client: clientSlug, draft: data.draft };
      if (banner && !acpInlineEditActive) {
        if (msg) {
          msg.textContent = "Entwurf vom " + (data.draft.saved_at_ch || "kürzlich") + " gespeichert – noch nicht öffentlich.";
        }
        banner.classList.add("is-visible");
      }
    } else {
      acpActiveServerDraft = null;
      if (banner) banner.classList.remove("is-visible");
    }
    acpUpdateInlineEditStatus();
  })
  .catch(function() {});
}

function acpResumeServerDraft() {
  if (!acpActiveServerDraft || !acpActiveServerDraft.draft || !acpActiveServerDraft.draft.sections) return;
  var banner = document.getElementById("acp-draft-resume-banner");
  if (banner) banner.classList.remove("is-visible");
  if (!acpInlineEditActive) acpToggleInlineEdit(true);

  var iframe = document.getElementById("acp-widget-viewport");
  var doc = iframe ? (iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document)) : null;
  if (!doc) return;

  var sections = acpActiveServerDraft.draft.sections;
  var applied = 0;
  Object.keys(sections).forEach(function(secId) {
    var secEl = acpFindSectionElementInDoc(doc, secId);
    if (!secEl) return;
    var tmp = doc.createElement("div");
    tmp.innerHTML = sections[secId];
    var newNode = tmp.firstElementChild;
    if (newNode && secEl.parentNode) {
      secEl.parentNode.replaceChild(newNode, secEl);
      acpDirtySections.add(secId);
      newNode.classList.add("acp-inline-dirty-section");
      applied++;
    }
  });
  if (applied > 0) {
    try { acpEnsureUnitGridPreviewCss(doc); acpApplyInlineEditToIframe(doc); } catch (_) {}
    acpDraftSavedClean = true;
    acpUpdateInlineEditStatus();
    acpShowToast("<strong>Entwurf geladen:</strong> Stand vom " + (acpActiveServerDraft.draft.saved_at_ch || "") + " geöffnet (noch nicht öffentlich).", 5000);
  }
}

function acpSaveServerDraft() {
  if (acpDraftSaving || acpInlineSaving) return;
  if (typeof acpHasPendingInlineLinkEdit === "function" && acpHasPendingInlineLinkEdit()) {
    if (!acpApplyInlineLinkEdit()) return;
  }
  if (acpDirtySections.size === 0) return;

  var iframe = document.getElementById("acp-widget-viewport");
  var doc = iframe ? (iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document)) : null;
  if (!doc) return;

  var targetFile = acpGetActualIframeFile(iframe);
  var clientSlug = acpResolveActiveClientSlug();
  if (!clientSlug) return;

  var sectionsPayload = {};
  var secIds = Array.from(acpDirtySections);
  for (var i = 0; i < secIds.length; i++) {
    var sid = secIds[i];
    var secEl = acpFindSectionElementInDoc(doc, sid);
    if (!secEl) continue;
    var cleanHtml = acpCleanSectionElementForExport(secEl, sid, { keepHiddenDescriptions: true });
    var validation = acpNormalizeAndValidateSection(cleanHtml, sid, { mode: "draft" });
    if (!validation.ok) {
      acpShowToast("<strong>Entwurf abgelehnt:</strong> " + validation.error, 6000);
      return;
    }
    sectionsPayload[sid] = validation.html;
  }

  acpDraftSaving = true;
  acpUpdateInlineEditStatus();

  fetch("/api/publish-career/cockpit/draft", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ client: clientSlug, file: targetFile, sections: sectionsPayload, edit_source: "draft" })
  })
  .then(function(r) { return r.json().then(function(j) { if (!r.ok || !j.ok) throw new Error((j && j.error) || ("HTTP " + r.status)); return j; }); })
  .then(function(res) {
    acpDraftSavedClean = true;
    acpActiveServerDraft = {
      file: targetFile,
      client: clientSlug,
      draft: { saved_at: res.saved_at, saved_at_ch: res.saved_at_ch, section_count: res.section_count, sections: sectionsPayload }
    };
    acpShowToast("<strong>Als Entwurf gespeichert (" + (res.saved_at_ch || "jetzt") + "):</strong> Noch nicht öffentlich – du kannst später an jedem Computer weiterarbeiten.", 6500);
  })
  .catch(function(err) {
    acpShowToast("<strong>Entwurf-Fehler:</strong> " + (err && err.message ? err.message : String(err)), 6000);
  })
  .finally(function() {
    acpDraftSaving = false;
    acpUpdateInlineEditStatus();
  });
}

function acpDeleteServerDraft(silent) {
  var iframe = document.getElementById("acp-widget-viewport");
  var targetFile = (acpActiveServerDraft && acpActiveServerDraft.file) || (iframe ? acpGetActualIframeFile(iframe) : "index.html");
  var clientSlug = (acpActiveServerDraft && acpActiveServerDraft.client) || acpResolveActiveClientSlug();
  if (!clientSlug) return;

  fetch("/api/publish-career/cockpit/draft", {
    method: "DELETE",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ client: clientSlug, file: targetFile })
  })
  .then(function() {
    acpActiveServerDraft = null;
    var banner = document.getElementById("acp-draft-resume-banner");
    if (banner) banner.classList.remove("is-visible");
    if (!silent) {
      acpShowToast("<strong>Entwurf gelöscht:</strong> Der öffentliche Stand bleibt unverändert.", 4500);
    }
  })
  .catch(function() {});
}

function acpDiscardInlineEdits() {
  var iframe = document.getElementById("acp-widget-viewport");
  var scrollY = 0;
  try {
    if (iframe && iframe.contentWindow) scrollY = iframe.contentWindow.scrollY || 0;
  } catch (_) {}
  var parentScrollY = window.scrollY || 0;

  acpDirtySections.clear();
  acpUnitEditedSections.clear();
  acpDraftSavedClean = true;
  if (typeof acpDeselectInlineLink === "function") acpDeselectInlineLink();
  acpToggleInlineEdit(false);

  if (iframe) {
    var baseSrc = (iframe.getAttribute("src") || "").split("?")[0];
    if (baseSrc) {
      iframe.addEventListener("load", function restoreScrollOnce() {
        iframe.removeEventListener("load", restoreScrollOnce);
        setTimeout(function() {
          try { if (iframe.contentWindow) iframe.contentWindow.scrollTo(0, scrollY); } catch (_) {}
          try { window.scrollTo(0, parentScrollY); } catch (_) {}
        }, 80);
      });
      iframe.src = baseSrc + "?t=" + Date.now();
    }
  }
  var standInfo = acpLastPublishedCh ? (" (" + acpLastPublishedCh + ")") : "";
  acpShowToast("<strong>Änderungen verworfen:</strong> Öffentlicher Stand" + standInfo + " wiederhergestellt.", 5000);
}

window.addEventListener("beforeunload", function(e) {
  var stoererUnsaved = false;
  try {
    var stm = document.getElementById("acp-sections-modal");
    stoererUnsaved = Boolean(
      stm &&
      stm.classList.contains("is-open") &&
      typeof acpHasUnsavedSectionsChanges === "function" &&
      acpHasUnsavedSectionsChanges() &&
      !(typeof acpIsStoererMutating === "function" && acpIsStoererMutating()) &&
      !acpSectionReordering
    );
  } catch (_) {}
  if ((acpInlineEditActive && acpDirtySections.size > 0 && !acpDraftSavedClean && !acpInlineSaving) ||
      stoererUnsaved) {
    e.preventDefault();
    e.returnValue = "";
  }
});

function acpUpdateInlineEditStatus() {
  var count = acpDirtySections.size;
  var hasPendingLink = (typeof acpHasPendingInlineLinkEdit === "function") && acpHasPendingInlineLinkEdit();
  var dockEl = document.getElementById("acp-inline-edit-dock");
  var stateBadge = document.getElementById("acp-inline-state-badge");
  var statePill = document.getElementById("acp-inline-state-pill");
  var statusText = document.getElementById("acp-inline-edit-status-text");
  var saveBtn = document.getElementById("acp-btn-save-inline");
  var saveLbl = document.getElementById("acp-btn-save-inline-lbl");
  var saveSub = document.getElementById("acp-btn-save-inline-sub");
  var draftBtn = document.getElementById("acp-btn-save-draft");
  var draftLbl = document.getElementById("acp-btn-save-draft-lbl");
  var discardBtn = document.getElementById("acp-btn-discard-inline");
  var discardSub = document.getElementById("acp-btn-discard-inline-sub");

  var pubText = acpLastPublishedCh || "";
  var isBusy = !!acpInlineSaving || !!acpDraftSaving;
  var allActionBtns = [saveBtn, draftBtn, discardBtn];

  if (count > 0 || hasPendingLink) {
    acpJustPublishedAtCh = "";
    if (dockEl) {
      dockEl.classList.add("is-dirty");
      dockEl.classList.remove("is-clean");
    }
    if (statePill) {
      statePill.textContent = count > 0
        ? ("ENTWURF · " + count + (count === 1 ? " BEREICH" : " BEREICHE"))
        : "ENTWURF · LINK";
    }
    if (stateBadge) {
      stateBadge.classList.remove("is-online", "is-published");
      stateBadge.classList.add("is-draft");
    }
    if (statusText) {
      var pubSuffix = pubText ? (" · Live-Seite vom " + pubText) : "";
      if (acpDraftSavedClean && acpActiveServerDraft && acpActiveServerDraft.draft && acpActiveServerDraft.draft.saved_at_ch) {
        statusText.textContent = "Entwurf gesichert (" + acpActiveServerDraft.draft.saved_at_ch + ")" + pubSuffix;
      } else {
        statusText.textContent = "Noch nicht öffentlich" + pubSuffix;
      }
    }
    for (var i = 0; i < allActionBtns.length; i++) {
      var b = allActionBtns[i];
      if (!b) continue;
      b.style.display = "inline-flex";
      b.classList.remove("is-idle");
      b.classList.toggle("is-busy", isBusy);
      b.disabled = isBusy;
    }
    if (saveLbl) saveLbl.textContent = acpInlineSaving ? "Wird online gestellt..." : "Online stellen";
    if (saveSub) saveSub.textContent = acpInlineSaving ? "Bitte kurz warten" : "In ca. 30 Sek. öffentlich sichtbar";
    if (draftLbl) draftLbl.textContent = acpDraftSaving ? "Speichere Entwurf..." : "Als Entwurf speichern";
    if (discardSub) discardSub.textContent = "Zurück zur aktuellen Live-Seite";
  } else {
    if (dockEl) {
      dockEl.classList.add("is-clean");
      dockEl.classList.remove("is-dirty");
    }
    if (acpJustPublishedAtCh) {
      if (statePill) statePill.textContent = "ONLINE GESTELLT";
      if (stateBadge) {
        stateBadge.classList.remove("is-draft", "is-online");
        stateBadge.classList.add("is-published");
      }
      if (statusText) {
        statusText.textContent = acpJustPublishedAtCh + " · In ca. 30 Sek. öffentlich sichtbar";
      }
    } else {
      if (statePill) statePill.textContent = "ÖFFENTLICH ONLINE";
      if (stateBadge) {
        stateBadge.classList.remove("is-draft", "is-published");
        stateBadge.classList.add("is-online");
      }
      if (statusText) {
        var standLead = pubText ? ("Live-Seite vom " + pubText + " · ") : "";
        statusText.textContent = standLead + (acpIsLightMode()
          ? "Text zum Umschreiben anklicken"
          : "Text oder Bild anklicken");
      }
    }
    for (var j = 0; j < allActionBtns.length; j++) {
      var ib = allActionBtns[j];
      if (!ib) continue;
      ib.style.display = "inline-flex";
      ib.classList.add("is-idle");
      ib.classList.remove("is-busy");
      ib.disabled = true;
    }
    if (saveLbl) saveLbl.textContent = "Online stellen";
    if (saveSub) saveSub.textContent = "In ca. 30 Sek. öffentlich sichtbar";
    if (draftLbl) draftLbl.textContent = "Als Entwurf speichern";
    if (discardSub) discardSub.textContent = "Zurück zur aktuellen Live-Seite";
  }
}

function acpSaveInlineEdits() {
  if (acpInlineSaving) return;
  if (acpHasPendingInlineLinkEdit()) {
    if (!acpApplyInlineLinkEdit()) {
      acpShowToast("Bitte zuerst die fehlerhafte Link-Eingabe korrigieren.");
      return;
    }
  }
  if (acpDirtySections.size === 0) return;

  var iframe = document.getElementById("acp-widget-viewport");
  if (!iframe) return;
  var doc = iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document);
  if (!doc) return;

  var targetFile = acpGetActualIframeFile(iframe);
  var clientSlug = acpResolveActiveClientSlug();
  if (!clientSlug) {
    acpShowToast("<strong>Fehler beim Speichern:</strong> Mandanten-Kennung ungültig – Speichern blockiert.", 6000);
    return;
  }
  var saveBtn = document.getElementById("acp-btn-save-inline");
  var saveLbl = document.getElementById("acp-btn-save-inline-lbl");

  acpInlineSaving = true;
  acpUpdateInlineEditStatus();

  var sectionsToSave = Array.from(acpDirtySections);
  var savePromises = sectionsToSave.map(function(secId) {
    var secEl = acpFindSectionElementInDoc(doc, secId);
    if (!secEl) {
      console.warn("[FastSite Studio] Sektion nicht im DOM gefunden:", secId);
      return Promise.reject(new Error("Sektion '" + secId + "' nicht im Dokument gefunden."));
    }

    var cleanHtml = acpCleanSectionElementForExport(secEl, secId);

    var validation = acpNormalizeAndValidateSection(cleanHtml, secId, { mode: "inline" });
    if (!validation.ok) {
      return Promise.reject(new Error(validation.error));
    }

    var payload = {
      client: clientSlug,
      file: targetFile,
      section_id: secId,
      content: validation.html,
      edit_source: acpUnitEditedSections.has(secId) ? "unit_editor" : "inline"
    };
    var baseSha = acpSectionBaseHashes[targetFile + "::" + secId];
    if (baseSha) {
      payload.expected_section_sha256 = baseSha;
    }

    return fetch("/api/publish-career/replace-section", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
    .then(function(res) {
      if (!res.ok) {
        return res.json().then(function(j) { throw new Error(j.error || ("HTTP " + res.status)); });
      }
      return res.json();
    })
    .then(function(resData) {
      acpDirtySections.delete(secId);
      acpUnitEditedSections.delete(secId);
      secEl.classList.remove("acp-inline-dirty-section");
      try {
        var pubDescNodes = secEl.querySelectorAll('[data-wp-desc-hidden="true"], [data-wp-desc="true"]');
        for (var pdi = 0; pdi < pubDescNodes.length; pdi++) {
          var pdn = pubDescNodes[pdi];
          if (!pdn || !pdn.parentNode) continue;
          var pdTxt = String(pdn.textContent || "").replace(/\s+/g, " ").trim();
          if (pdn.getAttribute("data-wp-desc-hidden") === "true" || !pdTxt || pdTxt === ACP_UNIT_DESC_PLACEHOLDER) {
            pdn.parentNode.removeChild(pdn);
          }
        }
      } catch (_) {}
      if (resData && resData.section_sha256) {
        acpSectionBaseHashes[targetFile + "::" + secId] = resData.section_sha256;
      }
      return resData;
    });
  });

  Promise.all(savePromises)
  .then(function() {
    acpDirtySections.clear();
    acpUnitEditedSections.clear();
    acpLastPublishedCh = acpFormatNowCh();
    acpJustPublishedAtCh = acpLastPublishedCh;
    acpDraftSavedClean = false;
    acpActiveServerDraft = null;
    if (typeof acpDeleteServerDraft === "function") acpDeleteServerDraft(true);
    setTimeout(function() {
      if (typeof acpCheckServerDraftForCurrentPage === "function") acpCheckServerDraftForCurrentPage();
    }, 3500);

    var toast = document.createElement("div");
    toast.style.position = "fixed";
    toast.style.bottom = "30px";
    toast.style.right = "30px";
    toast.style.background = "#059669";
    toast.style.color = "#ffffff";
    toast.style.padding = "14px 22px";
    toast.style.borderRadius = "8px";
    toast.style.fontFamily = "'JetBrains Mono', monospace";
    toast.style.fontSize = "13px";
    toast.style.fontWeight = "700";
    toast.style.boxShadow = "0 10px 30px rgba(0,0,0,0.5)";
    toast.style.zIndex = "99999";
    toast.style.display = "flex";
    toast.style.alignItems = "center";
    toast.style.gap = "10px";
    toast.innerHTML = "<span></span><span>Online gestellt! In ca. 30 Sek. auf der Website sichtbar.</span>";
    document.body.appendChild(toast);
    setTimeout(function() { toast.remove(); }, 5000);

    setTimeout(function() {
      if (typeof acpScanAndRenderSections === "function") {
        acpScanAndRenderSections();
      }
    }, 1200);
  })
  .catch(function(err) {
    console.error("[FastSite Studio] Fehler beim Speichern der Inline-Änderungen:", err);
    acpShowToast("<strong>Fehler beim Speichern:</strong> " + acpEscapeHtml(err && err.message ? err.message : String(err)), 7000);
  })
  .finally(function() {
    acpInlineSaving = false;
    acpUpdateInlineEditStatus();
  });
}

function acpBuildReferenceSectionExcerpt(afterSecId) {
  var out = { html: "", refId: afterSecId || "", bgHint: "" };
  var iframe = document.getElementById("acp-widget-viewport");
  var doc = null;
  try {
    doc = iframe ? (iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document)) : null;
  } catch (_) {}
  if (!doc) return out;

  var candidates = [afterSecId];
  if (Array.isArray(acpScannedSections)) {
    for (var i = 0; i < acpScannedSections.length; i++) {
      var s = acpScannedSections[i];
      if (s && s.isMovable && s.id && candidates.indexOf(s.id) === -1) {
        candidates.push(s.id);
      }
    }
  }
  var targetEl = null;
  for (var ci = 0; ci < candidates.length; ci++) {
    var cid = candidates[ci];
    if (!cid || ACP_FIXED_SECTION_IDS[String(cid).toLowerCase()]) continue;
    var el = doc.querySelector('[data-section="' + cid + '"]') || doc.getElementById(cid);
    if (el) {
      targetEl = el;
      out.refId = cid;
      break;
    }
  }
  if (!targetEl) return out;

  try {
    var win = doc.defaultView;
    if (win && win.getComputedStyle) {
      var bgEl = targetEl;
      while (bgEl) {
        var bg = win.getComputedStyle(bgEl).backgroundColor;
        if (bg && bg !== "transparent" && bg !== "rgba(0, 0, 0, 0)") {
          out.bgHint = bg;
          break;
        }
        bgEl = bgEl.parentElement;
      }
    }
  } catch (_) {}

  var clone = targetEl.cloneNode(true);
  var junk = clone.querySelectorAll(
    'script, style, svg, [class*="acp-"], [data-acp-edit], [data-acp-slot], grammarly-desktop-integration, grammarly-extension, [class*="grammarly"], [id*="lastpass"], [class*="lastpass"], [data-lastpass-icon-root], [data-extension-id]'
  );
  for (var j = 0; j < junk.length; j++) {
    if (junk[j] && junk[j].parentNode) junk[j].parentNode.removeChild(junk[j]);
  }
  var allNodes = clone.querySelectorAll("*");
  for (var a = 0; a < allNodes.length; a++) {
    var node = allNodes[a];
    var attrs = Array.prototype.slice.call(node.attributes || []);
    for (var at = 0; at < attrs.length; at++) {
      var an = attrs[at].name;
      if (an && an.indexOf("data-acp-") === 0) {
        node.removeAttribute(an);
      }
    }
    if (node.tagName === "IMG") {
      var srcV = node.getAttribute("src") || "";
      if (srcV.indexOf("data:") === 0) node.setAttribute("src", "placeholder-image.jpg");
    }
  }

  var rawHtml = String(clone.outerHTML || "").replace(/[\t ]{2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  var maxLen = 3200;
  if (rawHtml.length > maxLen) {
    var truncNote = "\n<!-- ... Referenz-Auszug gekürzt ... -->";
    var limit = maxLen - truncNote.length;
    var cutArea = rawHtml.slice(0, limit);
    var lastGt = cutArea.lastIndexOf(">");
    if (lastGt > 800) {
      rawHtml = cutArea.slice(0, lastGt + 1) + truncNote;
    } else {
      rawHtml = cutArea + truncNote;
    }
  }
  out.html = rawHtml;
  return out;
}

function acpOpenNewSectionModal() {
  if (acpIsLightMode()) return;
  if (typeof acpConfirmDiscardPendingSectionsChanges === "function" && !acpConfirmDiscardPendingSectionsChanges("eine neue Sektion zu erstellen")) return;
  var modal = document.getElementById("acp-new-section-modal");
  var select = document.getElementById("acp-new-sec-position");
  var applyBtn = document.getElementById("acp-btn-apply-new");
  var status = document.getElementById("acp-new-airbag-status");
  if (status) status.style.display = "none";

  var pageBadge = document.getElementById("acp-new-sec-active-page-badge");
  if (pageBadge) {
    var vp = document.getElementById("acp-widget-viewport");
    var activeFile = vp ? acpGetActualIframeFile(vp) : "index.html";
    var activeLabel = activeFile === "index.html" ? "Startseite" : activeFile.replace(/\.html$/i, "");
    if (typeof ACP_STELLEN !== "undefined" && Array.isArray(ACP_STELLEN)) {
      var matchedJob = ACP_STELLEN.find(function(j) { return j.datei === activeFile; });
      if (matchedJob && matchedJob.titel) activeLabel = matchedJob.titel;
    }
    pageBadge.textContent = "Aktive Seite: " + activeLabel + " (" + activeFile + ")";
  }

  if (select) {
    var prevSelected = select.value;
    select.innerHTML = "";
    var headerIdx = -1;
    var footerIdx = -1;
    for (var hi = 0; hi < acpScannedSections.length; hi++) {
      var hSec = acpScannedSections[hi];
      var hSidLow = String((hSec && hSec.id) || "").toLowerCase();
      var hTagLow = String((hSec && hSec.tag) || "").toLowerCase();
      if (hTagLow === "header" || hSidLow === "top-bar" || hSidLow === "header" || hSidLow === "site-header") {
        headerIdx = hi;
      }
      if (footerIdx === -1 && (hTagLow === "footer" || hSidLow === "footer" || hSidLow === "site-footer")) {
        footerIdx = hi;
      }
    }
    var numbered = [];
    for (var i = 0; i < acpScannedSections.length; i++) {
      var sc = acpScannedSections[i];
      var sidLow = String((sc && sc.id) || "").toLowerCase();
      var tagLow = String((sc && sc.tag) || "").toLowerCase();
      if (!sidLow) continue;
      if (ACP_FIXED_SECTION_IDS[sidLow] || tagLow === "header" || tagLow === "footer") continue;
      if (headerIdx !== -1 && i <= headerIdx) continue;
      if (footerIdx !== -1 && i >= footerIdx) continue;
      numbered.push({ sec: sc, posNum: String(i + 1).padStart(2, "0") });
    }
    if (numbered.length === 0) {
      for (var j = 0; j < acpScannedSections.length; j++) {
        var fsc = acpScannedSections[j];
        var fSidLow = String((fsc && fsc.id) || "").toLowerCase();
        var fTagLow = String((fsc && fsc.tag) || "").toLowerCase();
        if (!fSidLow) continue;
        if (fSidLow === "top-strip" || fSidLow === "pikett-bar" || fSidLow === "trust-strip" || fSidLow === "footer" || fSidLow === "site-footer" || fTagLow === "footer") continue;
        if (footerIdx !== -1 && j >= footerIdx) continue;
        var isSafeHeader = (j === headerIdx && (footerIdx === -1 || j < footerIdx));
        var isSafeContent = (!ACP_FIXED_SECTION_IDS[fSidLow] && (headerIdx === -1 || j > headerIdx));
        if (isSafeHeader || isSafeContent) {
          numbered.push({ sec: fsc, posNum: String(j + 1).padStart(2, "0") });
        }
      }
    }
    if (numbered.length === 0) {
      var emptyOpt = document.createElement("option");
      emptyOpt.value = "";
      emptyOpt.textContent = "Kein gültiger Einfügepunkt vorhanden";
      emptyOpt.disabled = true;
      emptyOpt.selected = true;
      select.appendChild(emptyOpt);
    } else {
      var defaultHeroId = "";
      numbered.forEach(function(item) {
        var opt = document.createElement("option");
        opt.value = item.sec.id;
        opt.textContent = "Nach " + item.posNum + " – " + item.sec.title;
        select.appendChild(opt);
        if (!defaultHeroId) {
          var lowId = String(item.sec.id || "").toLowerCase();
          var arch = acpGetSectionArchetype(item.sec);
          if (lowId.indexOf("hero") !== -1 || (arch && arch.isPrimary)) {
            defaultHeroId = item.sec.id;
          }
        }
      });
      if (prevSelected && numbered.some(function(n) { return n.sec.id === prevSelected; })) {
        select.value = prevSelected;
      } else if (defaultHeroId) {
        select.value = defaultHeroId;
      }
    }
    select.disabled = (numbered.length === 0);
    if (applyBtn) applyBtn.disabled = (numbered.length === 0);
  }
  if (modal) { modal.classList.add("is-open"); modal.style.display = "flex"; }
  acpUpdateBodyModalClass();
}

function acpCloseNewSectionModal() {
  if (acpNewAbortCtrl) { try { acpNewAbortCtrl.abort(); } catch(_) {} acpNewAbortCtrl = null; }
  acpNewSectionInFlight = false;
  var modal = document.getElementById("acp-new-section-modal");
  if (modal) { modal.classList.remove("is-open"); modal.style.display = "none"; }
  acpUpdateBodyModalClass();
}

function acpCopyGeneratedNewSectionPrompt() {
  var select = document.getElementById("acp-new-sec-position");
  var topicInput = document.getElementById("acp-new-sec-topic");
  var pos = select ? select.value : "";
  var topic = topicInput && topicInput.value && topicInput.value.trim() ? topicInput.value.trim() : "Unsere Partnerbetriebe & Netzwerke";

  var afterIdx = acpScannedSections.findIndex(function(s) { return s.id === pos; });
  if (afterIdx === -1) {
    afterIdx = acpScannedSections.findIndex(function(s) { return !!s.isMovable; });
  }
  if (afterIdx === -1) afterIdx = 0;
  var afterSec = acpScannedSections[afterIdx] || { id: "hero", title: "Startbühne" };
  var nextSec = (afterIdx + 1 < acpScannedSections.length) ? acpScannedSections[afterIdx + 1] : null;

  var slug = topic.toLowerCase()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/\u00df/g, "ss")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "neue-sektion";

  var iframe = document.getElementById("acp-widget-viewport");
  var activeFile = iframe ? acpGetActualIframeFile(iframe) : "index.html";
  var outlineLines = acpScannedSections.map(function(s, idx) {
    var numStr = String(idx + 1).padStart(2, "0");
    var marker = (idx === afterIdx) ? "  <-- NEUE SEKTION FOLGT DIREKT DANACH" : "";
    return "   " + numStr + ". [" + s.id + "] " + s.title + marker;
  }).join("\n");

  var cssCtx = acpExtractClientCssContextFromIframe();
  var extCssFiles = [];
  try {
    var doc = iframe ? (iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document)) : null;
    if (doc) {
      var links = doc.querySelectorAll('link[rel="stylesheet"]');
      for (var l = 0; l < links.length; l++) {
        var h = links[l].getAttribute("href");
        if (h) extCssFiles.push(h);
      }
    }
  } catch (_) {}

  var refExcerpt = acpBuildReferenceSectionExcerpt(afterSec.id);
  var profile = window.ACP_CLIENT_PROFILE || {};
  var companyName = profile.company_name || profile.name || "unser Betrieb";
  var industryLabel = profile.industry_label || "Schweizer Unternehmens-Website";
  var promptRules = (profile.prompt_rules && profile.prompt_rules.length > 0)
    ? profile.prompt_rules.join("\n")
    : "- Schweizer Geschäftsbegriffe: \"Leistungen\" (nie \"Gew\u0065rke\"), \"Handwerker EFZ / Fachmonteure\" (nie \"Ges\u0065llen\"), \"Lernende\" (nie \"Az\u0075bis\"), \"Offerte\" (nie \"Kostenvor\u0061nschlag\"), \"Ferien\" (nie \"Url\u0061ub\").";

  var prompt =
"================================================================================\n" +
"1. ROLLE & STRIKTE REGEL FÜR ANTWORT 1 (NOCH KEIN CODE!):\n" +
"GIB IN DEINER ALLERERSTEN ANTWORT NOCH KEIN HTML, KEIN CSS UND KEIN JAVASCRIPT AUS!\n" +
"================================================================================\n\n" +
"Du bist mein FastSite Sektions-Coach für " + companyName + " (" + industryLabel + ").\n" +
"Ich möchte einen NEUEN Abschnitt zum Thema \"" + topic + "\" erstellen.\n\n" +
"WEG A (INTERVIEW) ODER WEG B (DOKUMENT):\n" +
"- Antworte zuerst mit einer kurzen Begrüssung und 3 bis 5 präzisen Coaching-Fragen (Zielgruppe, Kernnutzen, Belege/Zahlen, gewünschter Aufbau und Call-to-Action).\n" +
"- Weise mich ausdrücklich darauf hin: Falls ich bereits ein Konzept, Stichpunkte oder ein Dokument (PDF/Word) habe, kann ich es hier einfach hochladen oder reinkopieren statt alles einzeln zu beantworten.\n" +
"- Erst wenn ich deine Fragen beantworte oder ein Dokument gebe, schlägst du die fertige Struktur vor und erzeugst danach den Code.\n\n" +
"--------------------------------------------------------------------------------\n" +
"2. AKTIVE SEITE & KOMPLETTE SEITEN-LANDKARTE (" + activeFile + "):\n" +
"--------------------------------------------------------------------------------\n" +
(outlineLines || "   01. [" + afterSec.id + "] " + afterSec.title) + "\n\n" +
"--------------------------------------------------------------------------------\n" +
"3. EXAKTE EINFÜGE-POSITION & KONTRAST-NACHBARN:\n" +
"--------------------------------------------------------------------------------\n" +
"- Direkt DAVOR: [" + afterSec.id + "] " + afterSec.title + (refExcerpt.bgHint ? " (Hintergrundfarbe: " + refExcerpt.bgHint + ")" : "") + "\n" +
"- Direkt DANACH: " + (nextSec ? ("[" + nextSec.id + "] " + nextSec.title) : "Seiten-Ende") + "\n" +
"- Achte auf harmonischen Rhythmus (Flächen-Kontrast/Abstand zur vorherigen Sektion) und klare Weiterleitung zur nächsten Sektion.\n\n" +
"--------------------------------------------------------------------------------\n" +
"4. DESIGN-SYSTEM, CSS-KLASSEN & TOKENS DIESER WEBSITE:\n" +
"--------------------------------------------------------------------------------\n" +
"- Bestehende Layout-Klassen: " + cssCtx.classes.join(", ") + "\n" +
(cssCtx.tokens.length > 0 ? ("- Vorhandene CSS-Variablen:\n  " + cssCtx.tokens.join("\n  ") + "\n") : "") +
(extCssFiles.length > 0 ? ("- Externe Stylesheets der Seite: " + extCssFiles.join(", ") + "\n") : "") +
"\n" +
(refExcerpt.html ? (
"--------------------------------------------------------------------------------\n" +
"5. VERBINDLICHE DESIGN-VORLAGE (REFERENZ-SEKTION [" + refExcerpt.refId + "] DERSELBEN SEITE):\n" +
"--------------------------------------------------------------------------------\n" +
"Lehne Typografie, Abstände, Kicker-Stil, Karten-Aufbau und Buttons exakt an diese bestehende Sektion an:\n" +
refExcerpt.html + "\n\n"
) : "") +
"--------------------------------------------------------------------------------\n" +
"6. TECHNISCHE & SPRACHLICHE LEITPLANKEN (AB ANTWORT 2):\n" +
"--------------------------------------------------------------------------------\n" +
"- Genau ein Wurzel-Block: <section class=\"section-wrap\" data-section=\"" + slug + "\" id=\"" + slug + "\">...</section>\n" +
"- KEIN <h1> verwenden (<h1> bleibt auf der Startbühne); nutze <h2> und <h3>.\n" +
acpBuildWebsiteContractBlock({
  activeFile: activeFile,
  cssCtx: cssCtx
}) + "\n" +
promptRules + "\n\n" +
"--------------------------------------------------------------------------------\n" +
"7. AUSGABE-FORMAT FÜR DEN PASTE-BACK:\n" +
"--------------------------------------------------------------------------------\n" +
"Sobald ich den Inhalt freigegeben habe, liefere den kompletten Code in einem einzigen HTML-Codeblock von <section ...> bis </section> ohne umschliessende Seitentags.";

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(prompt).then(function() {
      if (typeof acpShowToast === "function") {
        acpShowToast("Interview-Prompt inkl. Design-Vorlage kopiert! Jetzt in ChatGPT oder Claude einfügen.", 4500);
      }
    }).catch(function() {
      window.prompt("Kopiere diesen Interview-Prompt:", prompt);
    });
  } else {
    window.prompt("Kopiere diesen Interview-Prompt:", prompt);
  }
}

function acpSubmitNewSection() {
  if (acpIsLightMode()) return;
  if (acpNewSectionInFlight) return;

  var select = document.getElementById("acp-new-sec-position");
  var topicInput = document.getElementById("acp-new-sec-topic");
  var textarea = document.getElementById("acp-new-sec-code-input");
  var status = document.getElementById("acp-new-airbag-status");
  var applyBtn = document.getElementById("acp-btn-apply-new");

  var rawVal = textarea ? (textarea.value || "").trim() : "";
  if (!rawVal) {
    acpRenderAirbagStatusMessage(status, "error", "Bitte zuerst Code einfügen:", "Das Feld in Schritt B ist noch leer.");
    return;
  }

  if (typeof acpDirtySections !== "undefined" && acpDirtySections && acpDirtySections.size > 0) {
    var okDiscard = window.confirm(
      "Es gibt ungespeicherte Direkt-Bearbeitungen. Beim Einfügen einer neuen Sektion wird die Vorschau neu geladen und ungespeicherte Textänderungen verfallen. Fortfahren?"
    );
    if (!okDiscard) return;
  }

  var clientSlug = acpResolveActiveClientSlug();
  if (!clientSlug) {
    acpRenderAirbagStatusMessage(status, "error", "Sicherheits-Sperre:", "Mandanten-Kennung ungültig oder nicht geladen – Einfügen blockiert.");
    return;
  }

  var insertAfter = (select && select.value) ? String(select.value).trim() : "";
  if (!insertAfter && acpScannedSections && acpScannedSections.length > 0) {
    var appHeaderIdx = -1;
    var appFooterIdx = -1;
    for (var ahi = 0; ahi < acpScannedSections.length; ahi++) {
      var ahSec = acpScannedSections[ahi];
      var ahSid = String((ahSec && ahSec.id) || "").toLowerCase();
      var ahTag = String((ahSec && ahSec.tag) || "").toLowerCase();
      if (ahTag === "header" || ahSid === "top-bar" || ahSid === "header" || ahSid === "site-header") {
        appHeaderIdx = ahi;
      }
      if (appFooterIdx === -1 && (ahTag === "footer" || ahSid === "footer" || ahSid === "site-footer")) {
        appFooterIdx = ahi;
      }
    }
    var safeMov = acpScannedSections.find(function(s, idx) {
      var sLow = String((s && s.id) || "").toLowerCase();
      var tLow = String((s && s.tag) || "").toLowerCase();
      if (!sLow || !s.isMovable) return false;
      if (ACP_FIXED_SECTION_IDS[sLow] || tLow === "header" || tLow === "footer") return false;
      if (appHeaderIdx !== -1 && idx <= appHeaderIdx) return false;
      if (appFooterIdx !== -1 && idx >= appFooterIdx) return false;
      return true;
    });
    if (safeMov) {
      insertAfter = safeMov.id;
    } else if (appHeaderIdx !== -1 && (appFooterIdx === -1 || appHeaderIdx < appFooterIdx)) {
      var hdrSec = acpScannedSections[appHeaderIdx];
      var hdrIdLow = String((hdrSec && hdrSec.id) || "").toLowerCase();
      if (hdrIdLow && hdrIdLow !== "top-strip" && hdrIdLow !== "pikett-bar" && hdrIdLow !== "trust-strip" && hdrIdLow !== "footer" && hdrIdLow !== "site-footer") {
        insertAfter = hdrSec.id;
      }
    }
  }
  if (!insertAfter) {
    acpRenderAirbagStatusMessage(status, "error", "Airbag-Schranke:", "Kein gültiger Einfügepunkt (unterhalb der Hauptnavigation) vorhanden – Einfügen blockiert.");
    return;
  }

  var topic = topicInput && topicInput.value ? topicInput.value.trim() : "neuer-abschnitt";
  var slug = topic.toLowerCase()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/\u00df/g, "ss")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || ("sektion-" + Date.now().toString().slice(-4));

  var newSecPageGen = acpCurrentPageLoadGen;
  var newSecUiOpts = acpMakeAirbagModalUiOpts("new", textarea, status, {
    isBusy: function() { return Boolean(acpNewSectionInFlight); },
    isStale: function() { return Boolean(newSecPageGen && newSecPageGen !== acpCurrentPageLoadGen); },
    validateFn: function(v) { return acpNormalizeAndValidateSection(v, slug, { mode: "new" }); }
  });
  var validation = acpNormalizeAndValidateSection(rawVal, slug, { mode: "new" });
  if (!validation.ok) {
    acpRenderAirbagStatusMessage(status, "error", "Airbag-Schranke:", validation.error, validation, null, newSecUiOpts);
    return;
  }

  var rawSecId = (validation.detectedSecId || slug).toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64);
  if (!rawSecId || !/^[a-z0-9]/.test(rawSecId) || rawSecId === "header" || rawSecId === "top-bar" || rawSecId === "site-header" || rawSecId === "footer" || rawSecId === "site-footer") {
    rawSecId = slug;
  }
  var existingIds = {};
  if (Array.isArray(acpScannedSections)) {
    acpScannedSections.forEach(function(s) {
      if (s && s.id) existingIds[String(s.id).toLowerCase()] = true;
    });
  }
  var finalSecId = rawSecId;
  var finalHtml = validation.html;
  if (existingIds[String(finalSecId).toLowerCase()]) {
    var suffix = 2;
    while (existingIds[String(rawSecId + "-" + suffix).toLowerCase()]) {
      suffix++;
    }
    finalSecId = rawSecId + "-" + suffix;
    finalHtml = finalHtml.replace(/^<([a-zA-Z0-9]+)\b([^>]*)>/, function(m0, tagN, attrs) {
      var updatedAttrs = attrs;
      if (/\bdata-section\s*=\s*["'][^"']*["']/i.test(updatedAttrs)) {
        updatedAttrs = updatedAttrs.replace(/\bdata-section\s*=\s*["'][^"']*["']/i, 'data-section="' + finalSecId + '"');
      } else {
        updatedAttrs += ' data-section="' + finalSecId + '"';
      }
      if (/\bid\s*=\s*["'][^"']*["']/i.test(updatedAttrs)) {
        updatedAttrs = updatedAttrs.replace(/\bid\s*=\s*["'][^"']*["']/i, 'id="' + finalSecId + '"');
      } else {
        updatedAttrs += ' id="' + finalSecId + '"';
      }
      return "<" + tagN + updatedAttrs + ">";
    });
    if (typeof acpShowToast === "function") {
      acpShowToast("Sektions-ID [" + rawSecId + "] existierte schon und wurde auf [" + finalSecId + "] angepasst.", 4500);
    }
  }

  var iframe = document.getElementById("acp-widget-viewport");
  var targetFile = iframe ? acpGetActualIframeFile(iframe) : "index.html";
  var reqGen = acpCurrentPageLoadGen;

  acpNewSectionInFlight = true;
  if (acpNewAbortCtrl) { try { acpNewAbortCtrl.abort(); } catch(_) {} }
  var localNewCtrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
  acpNewAbortCtrl = localNewCtrl;

  if (applyBtn) {
    applyBtn.disabled = true;
    applyBtn.innerHTML = "<span>Sektion wird online gestellt...</span>";
  }
  acpRenderAirbagStatusMessage(status, "warn", "Airbag grün:", "Füge neue Sektion [" + finalSecId + "] nach [" + insertAfter + "] in " + targetFile + " ein...");

  fetch("/api/publish-career/replace-section", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client: clientSlug,
      file: targetFile,
      section_id: finalSecId,
      insert_after: insertAfter,
      content: finalHtml,
      edit_source: "ai_paste"
    }),
    signal: localNewCtrl ? localNewCtrl.signal : undefined
  })
  .then(function(res) {
    if (!res.ok) {
      return res.json().then(function(j) {
        var e = new Error((j && j.error) ? j.error : ("HTTP " + res.status));
        e.payload = j;
        throw e;
      });
    }
    return res.json();
  })
  .then(function() {
    if (reqGen !== acpCurrentPageLoadGen) return;
    if (textarea) textarea.value = "";
    acpCloseNewSectionModal();

    if (typeof acpDirtySections !== "undefined" && acpDirtySections && typeof acpDirtySections.clear === "function") {
      acpDirtySections.clear();
    }
    if (typeof acpFormatNowCh === "function") {
      acpLastPublishedCh = acpFormatNowCh();
      acpJustPublishedAtCh = acpLastPublishedCh;
    }
    if (typeof acpUpdateInlineEditStatus === "function") acpUpdateInlineEditStatus();
    if (typeof acpShowToast === "function") {
      acpShowToast("Neue Sektion [" + acpEscapeHtml(finalSecId) + "] online gestellt! In ca. 30 Sek. sichtbar.", 4500);
    }

    if (iframe) {
      var onNewSecLoaded = function() {
        iframe.removeEventListener("load", onNewSecLoaded);
        if (reqGen !== acpCurrentPageLoadGen) return;
        acpScanAndRenderSections({ forceReset: true });
      };
      iframe.addEventListener("load", onNewSecLoaded);
    }
    if (typeof acpAutoSyncViewport === "function") {
      acpAutoSyncViewport(targetFile, "", (typeof getActiveJob === "function" && getActiveJob()) ? getActiveJob().id : null);
    } else if (iframe) {
      var curSrc = (iframe.getAttribute("src") || iframe.src || "").split("?")[0];
      if (curSrc) iframe.src = curSrc + "?t=" + Date.now();
    }
  })
  .catch(function(err) {
    if (reqGen !== acpCurrentPageLoadGen) return;
    if (err && err.name === "AbortError") return;
    var errMsg = (err && err.message) ? err.message : String(err);
    var srvVal = acpBuildServerAirbagValidationObj(err && err.payload, errMsg, { mode: "new" });
    acpRenderAirbagStatusMessage(status, "error", "Fehler beim Veröffentlichen:", errMsg, srvVal, null, newSecUiOpts);
  })
  .finally(function() {
    acpNewSectionInFlight = false;
    if (acpNewAbortCtrl === localNewCtrl) acpNewAbortCtrl = null;
    if (applyBtn) {
      applyBtn.disabled = (!select || !select.value);
      applyBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg><span>Neue Sektion online stellen</span>';
    }
  });
}
function acpRemoveSection(secId) {
  if (typeof acpOpenRemoveSectionModal === "function") {
    acpOpenRemoveSectionModal(secId);
  }
}


  var viewportIframe = document.getElementById("acp-widget-viewport");
  if (viewportIframe) {
    viewportIframe.addEventListener("load", function() {
      acpCurrentPageLoadGen++;
      acpMediaPickerContext = null;
      acpFocusedSectionId = null;
      acpUnitEditedSections.clear();
      var focusBanner = document.getElementById("acp-section-focus-banner");
      if (focusBanner) focusBanner.style.display = "none";
      viewportIframe.style.opacity = "1";
      var loadedFile = (typeof acpGetActualIframeFile === "function") ? acpGetActualIframeFile(viewportIframe) : "";
      var hashLoadPromise = loadedFile ? acpLoadSectionBaseHashes(loadedFile) : Promise.resolve();
      if (hashLoadPromise && typeof hashLoadPromise.finally === "function") {
        hashLoadPromise.finally(function() {
          var pending = acpPendingFocusAfterLoad;
          try {
            if (pending && (!pending.targetFile || pending.targetFile === loadedFile)) {
              if (typeof acpScanAndRenderSections === "function") acpScanAndRenderSections({ forceReset: true });
              if (pending.secId && typeof acpScrollToSectionInViewport === "function") {
                acpScrollToSectionInViewport(pending.secId);
              }
            }
          } finally {
            acpPendingFocusAfterLoad = null;
          }
        });
      }
      if (typeof acpSyncCockpitToIframeLocation === "function") {
        acpSyncCockpitToIframeLocation(viewportIframe);
      }
      if (acpInlineEditActive) {
        try {
          var doc = viewportIframe.contentDocument || (viewportIframe.contentWindow && viewportIframe.contentWindow.document);
          if (doc) acpApplyInlineEditToIframe(doc);
          setTimeout(function() {
            try {
              var doc2 = viewportIframe.contentDocument || (viewportIframe.contentWindow && viewportIframe.contentWindow.document);
              if (doc2) acpApplyInlineEditToIframe(doc2);
            } catch (_) {}
          }, 350);
        } catch(e) {
          console.warn("[FastSite Studio] Konnte Inline-Edit nach Iframe-Reload nicht reaktivieren:", e);
        }
      }
    });
  }


/* ============================================================================
 * FASTSITE STUDIO v4.1 – FARBTABELLE, STIL-WELTEN & KI VIBE-CODING TO CSS
 * ============================================================================ */
var acpCurrentDesignState = {
  preset: "",
  heroGradient: "",
  vibeCssBlock: "",
  navStyle: "underline",
  navItems: [],
  hasHeroBgImage: false,
  heroBgTouched: false,
  colorsTouched: false,
  navTouched: false,
  styleMatrix: {
    archetype: "original",
    surface: "original",
    rhythm: "original",
    heroLayout: "original",
    typo: "original"
  },
  colors: {
    primary: "#8c6747",
    primaryInk: "",
    primaryOnLight: "",
    heroBg: "#2c3140",
    heroText: "#ffffff",
    bodyBg: "#f8f4ef",
    cardBg: "#ffffff",
    footerBg: "#2c3140",
    footerText: "#d5dae2"
  }
};

var ACP_DESIGN_PRESETS = {
  rose_creme: {
    label: "1. Warmes Rosé & Creme (Praxis, Herzensarbeit & Coaching – Hell)",
    heroGradient: "linear-gradient(135deg, #fdf8f5 0%, #f7ebe8 55%, #f3e2dd 100%)",
    colors: {
      primary: "#9b2c47",
      heroBg: "#fdf8f5",
      heroText: "#2b161e",
      bodyBg: "#fdf8f5",
      cardBg: "#ffffff",
      footerBg: "#f3e2dd",
      footerText: "#2b161e"
    }
  },
  swiss_arch: {
    label: "2. Schweizer Architektur-Hell (Reinweiss, Warmgrau & Terracotta)",
    heroGradient: "linear-gradient(135deg, #ffffff 0%, #f5f5f4 55%, #e7e5e4 100%)",
    colors: {
      primary: "#c2410c",
      heroBg: "#f5f5f4",
      heroText: "#1c1917",
      bodyBg: "#ffffff",
      cardBg: "#fafaf9",
      footerBg: "#1c1917",
      footerText: "#f5f5f4"
    }
  },
  natur_holz: {
    label: "3. Natur, Holz & Handwerk (Elfenbein, Eiche-Gold & Anthrazit)",
    heroGradient: "linear-gradient(135deg, #fdfaf6 0%, #f4efe6 55%, #ebe3d5 100%)",
    colors: {
      primary: "#b45309",
      heroBg: "#fdfaf6",
      heroText: "#1e293b",
      bodyBg: "#fdfaf6",
      cardBg: "#ffffff",
      footerBg: "#1e293b",
      footerText: "#f8fafc"
    }
  },
  klar_vertrauen: {
    label: "4. Klar & Vertrauensvoll (Helles Eisblau, Weiss & Marineblau)",
    heroGradient: "linear-gradient(135deg, #ffffff 0%, #f0f7ff 55%, #e0effe 100%)",
    colors: {
      primary: "#1e3a8a",
      heroBg: "#f0f7ff",
      heroText: "#0f172a",
      bodyBg: "#f8fafc",
      cardBg: "#ffffff",
      footerBg: "#0f172a",
      footerText: "#f1f5f9"
    }
  },
  sport_verein: {
    label: "5. Sport & Vereins-Frische (Klares Weiss, Vereins-Rot & Tiefblau)",
    heroGradient: "linear-gradient(135deg, #ffffff 0%, #f8fafc 55%, #f1f5f9 100%)",
    colors: {
      primary: "#d6201e",
      heroBg: "#f8fafc",
      heroText: "#111827",
      bodyBg: "#ffffff",
      cardBg: "#f8fafc",
      footerBg: "#111827",
      footerText: "#f9fafb"
    }
  },
  abend_kontrast: {
    label: "6. Edler Abend-Kontrast (Dunkle Startbühne & Warme Gold-Akzente)",
    heroGradient: "linear-gradient(135deg, #18232c 0%, #0f172a 100%)",
    colors: {
      primary: "#d97706",
      heroBg: "#18232c",
      heroText: "#ffffff",
      bodyBg: "#f8fafc",
      cardBg: "#ffffff",
      footerBg: "#0f172a",
      footerText: "#f1f5f9"
    }
  }
};

function acpRgbToHex(rgbStr) {
  if (!rgbStr || typeof rgbStr !== "string") return "";
  var s = rgbStr.trim();
  if (s === "transparent") return "";
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(s)) {
    return ("#" + s[1] + s[1] + s[2] + s[2] + s[3] + s[3]).toLowerCase();
  }
  var m = s.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([0-9.]+))?/i);
  if (!m) return "";
  if (m[4] !== undefined && parseFloat(m[4]) === 0) return "";
  var r = Math.max(0, Math.min(255, parseInt(m[1], 10)));
  var g = Math.max(0, Math.min(255, parseInt(m[2], 10)));
  var b = Math.max(0, Math.min(255, parseInt(m[3], 10)));
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toLowerCase();
}

function acpShowVibeBanner(msg, isError) {
  var banner = document.getElementById("acp-vibe-status-banner");
  if (!banner) return;
  banner.style.display = "flex";
  banner.style.borderColor = isError ? "rgba(239,68,68,0.45)" : "rgba(16,185,129,0.45)";
  banner.style.background = isError ? "rgba(239,68,68,0.14)" : "rgba(16,185,129,0.14)";
  banner.style.color = isError ? "#fecaca" : "#bbf7d0";
  banner.innerHTML = '<span>' + msg + '</span>';
}

function acpNormalizeStrictHexJs(val) {
  var s = String(val || "").trim();
  if (!s) return "";
  if (s[0] !== "#") s = "#" + s;
  if (!/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(s)) return "";
  if (s.length === 4) {
    return ("#" + s[1] + s[1] + s[2] + s[2] + s[3] + s[3]).toLowerCase();
  }
  return s.toLowerCase();
}

function acpWcagRelativeLuminance(hexColor) {
  var norm = acpNormalizeStrictHexJs(hexColor);
  if (!norm) return 0;
  var r = parseInt(norm.slice(1, 3), 16) / 255;
  var g = parseInt(norm.slice(3, 5), 16) / 255;
  var b = parseInt(norm.slice(5, 7), 16) / 255;
  function lin(c) { return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function acpWcagContrastDetails(hexColor) {
  var norm = acpNormalizeStrictHexJs(hexColor) || "#8c6747";
  var lum = acpWcagRelativeLuminance(norm);
  var ratioWhite = 1.05 / (lum + 0.05);
  var lumDark = acpWcagRelativeLuminance("#0b1a3b");
  var ratioDark = (Math.max(lum, lumDark) + 0.05) / (Math.min(lum, lumDark) + 0.05);
  var ink = "#ffffff";
  var ratio = ratioWhite;
  if (ratioWhite >= 4.5) {
    ink = "#ffffff";
    ratio = ratioWhite;
  } else if (ratioDark >= 4.5 && ratioDark > ratioWhite) {
    ink = "#0b1a3b";
    ratio = ratioDark;
  } else if (ratioWhite >= 3.0) {
    ink = "#ffffff";
    ratio = ratioWhite;
  } else if (ratioDark > ratioWhite) {
    ink = "#0b1a3b";
    ratio = ratioDark;
  }
  var level = ratio >= 7.0 ? "AAA" : (ratio >= 4.5 ? "AA" : (ratio >= 3.0 ? "AA Gross" : "Niedrig"));
  return { hex: norm, ink: ink, ratio: ratio, level: level };
}

function acpWcagPrimaryInk(hexColor) {
  return acpWcagContrastDetails(hexColor).ink;
}

function acpWcagContrastRatio(hexA, hexB) {
  var lumA = acpWcagRelativeLuminance(hexA);
  var lumB = acpWcagRelativeLuminance(hexB);
  var hi = Math.max(lumA, lumB);
  var lo = Math.min(lumA, lumB);
  return (hi + 0.05) / (lo + 0.05);
}

function acpRgbToHsl(r, g, b) {
  var rf = Math.max(0.0, Math.min(1.0, r / 255.0));
  var gf = Math.max(0.0, Math.min(1.0, g / 255.0));
  var bf = Math.max(0.0, Math.min(1.0, b / 255.0));
  var mx = Math.max(rf, gf, bf);
  var mn = Math.min(rf, gf, bf);
  var l = (mx + mn) / 2.0;
  if (mx === mn) return { h: 0.0, s: 0.0, l: l };
  var d = mx - mn;
  var s = l > 0.5 ? d / (2.0 - mx - mn) : d / (mx + mn);
  var h;
  if (mx === rf) {
    h = (gf - bf) / d + (gf < bf ? 6.0 : 0.0);
  } else if (mx === gf) {
    h = (bf - rf) / d + 2.0;
  } else {
    h = (rf - gf) / d + 4.0;
  }
  return { h: h / 6.0, s: s, l: l };
}

function acpHslToHex(h, s, l) {
  function hue2rgb(p, q, t) {
    if (t < 0.0) t += 1.0;
    if (t > 1.0) t -= 1.0;
    if (t < 1.0 / 6.0) return p + (q - p) * 6.0 * t;
    if (t < 0.5) return q;
    if (t < 2.0 / 3.0) return p + (q - p) * (2.0 / 3.0 - t) * 6.0;
    return p;
  }
  var rf, gf, bf;
  if (s <= 0.0) {
    rf = gf = bf = l;
  } else {
    var q = l < 0.5 ? l * (1.0 + s) : l + s - l * s;
    var p = 2.0 * l - q;
    rf = hue2rgb(p, q, h + 1.0 / 3.0);
    gf = hue2rgb(p, q, h);
    bf = hue2rgb(p, q, h - 1.0 / 3.0);
  }
  function toHexByte(val) {
    var n = Math.max(0, Math.min(255, Math.round(val * 255.0)));
    var hx = n.toString(16);
    return hx.length === 1 ? "0" + hx : hx;
  }
  return "#" + toHexByte(rf) + toHexByte(gf) + toHexByte(bf);
}

function acpWcagPrimaryOnLight(hexColor, bgHex, minRatio) {
  var norm = acpNormalizeStrictHexJs(hexColor);
  if (!norm) return "#0b1a3b";
  var bgNorm = acpNormalizeStrictHexJs(bgHex) || "#ffffff";
  var minR = (typeof minRatio === "number" && minRatio > 0) ? minRatio : 5.0;
  var bgLum = acpWcagRelativeLuminance(bgNorm);
  var ratio = acpWcagContrastRatio(norm, bgNorm);
  if (bgLum < 0.25) {
    return ratio >= 4.5 ? norm : "#ffffff";
  }
  if (ratio >= 4.5) {
    return norm;
  }
  var r = parseInt(norm.slice(1, 3), 16);
  var g = parseInt(norm.slice(3, 5), 16);
  var b = parseInt(norm.slice(5, 7), 16);
  var hsl = acpRgbToHsl(r, g, b);
  var sWork = hsl.s < 0.08 ? 0.0 : Math.min(0.88, Math.max(hsl.s, 0.45));
  var lo = 0.0;
  var hi = hsl.l;
  var best = "";
  for (var i = 0; i < 20; i++) {
    var mid = (lo + hi) / 2.0;
    var cand = acpHslToHex(hsl.h, sWork, mid);
    if (acpWcagContrastRatio(cand, bgNorm) >= minR) {
      best = cand;
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return best || "#0b1a3b";
}

function acpWcagPrimaryOnDark(primaryHex, darkBgHex, minRatio) {
  var norm = acpNormalizeStrictHexJs(primaryHex);
  if (!norm) return "#ffffff";
  var bgNorm = acpNormalizeStrictHexJs(darkBgHex) || "#121212";
  var minR = (typeof minRatio === "number" && minRatio > 0) ? minRatio : 4.5;
  if (acpWcagRelativeLuminance(bgNorm) >= 0.45) {
    return acpWcagPrimaryOnLight(norm, bgNorm);
  }
  if (acpWcagContrastRatio(norm, bgNorm) >= minR) {
    return norm;
  }
  var r = parseInt(norm.slice(1, 3), 16);
  var g = parseInt(norm.slice(3, 5), 16);
  var b = parseInt(norm.slice(5, 7), 16);
  var hsl = acpRgbToHsl(r, g, b);
  var sWork = hsl.s < 0.08 ? 0.0 : Math.min(0.92, Math.max(hsl.s, 0.55));
  var lo = hsl.l;
  var hi = 0.96;
  var best = "";
  for (var i = 0; i < 24; i++) {
    var mid = (lo + hi) / 2.0;
    var cand = acpHslToHex(hsl.h, sWork, mid);
    if (acpWcagContrastRatio(cand, bgNorm) >= minR) {
      best = cand;
      hi = mid;
    } else {
      lo = mid;
    }
  }
  return best || "#ffffff";
}

function acpResolveNavIsLight(colors) {
  if (!colors || typeof colors !== "object") return true;
  var keys = ["headerBg", "heroBg", "bodyBg"];
  for (var i = 0; i < keys.length; i++) {
    var val = acpNormalizeStrictHexJs(colors[keys[i]]);
    if (val) return acpWcagRelativeLuminance(val) >= 0.45;
  }
  return true;
}

function acpIsHeaderLightInIframe(doc, heroBg, colors) {
  var colObj = colors || (typeof acpCurrentDesignState !== "undefined" && acpCurrentDesignState ? acpCurrentDesignState.colors : null) || {};
  var expHdr = acpNormalizeStrictHexJs(colObj.headerBg);
  if (expHdr) {
    return acpWcagRelativeLuminance(expHdr) >= 0.45;
  }
  if (doc) {
    try {
      var win = doc.defaultView || doc.parentWindow;
      var hdrEl = doc.querySelector("header.top-bar, .top-bar, .site-header, header");
      if (hdrEl && win && typeof win.getComputedStyle === "function") {
        var hdrHex = acpRgbToHex(win.getComputedStyle(hdrEl).backgroundColor);
        if (hdrHex) {
          return acpWcagRelativeLuminance(hdrHex) >= 0.45;
        }
      }
    } catch (e) {}
  }
  return acpResolveNavIsLight({
    headerBg: colObj.headerBg || "",
    heroBg: heroBg || colObj.heroBg || "",
    bodyBg: colObj.bodyBg || ""
  });
}

function acpUpdatePrimaryContrastBadge(hexColor) {
  var badge = document.getElementById("acp-primary-contrast-badge");
  if (!badge) return;
  var c = (acpCurrentDesignState && acpCurrentDesignState.colors) || {};
  var prim = acpNormalizeStrictHexJs(hexColor || c.primary) || "#8c6747";
  var customInk = acpNormalizeStrictHexJs(c.primaryInk);
  var ink = customInk || acpWcagPrimaryInk(prim);
  var ratio = acpWcagContrastRatio(ink, prim);
  if (ratio < 4.5) {
    badge.textContent = "Buttontext: " + ink + " (Kontrast " + ratio.toFixed(1) + ":1 · Kontrast niedrig)";
    badge.style.background = "rgba(245, 158, 11, 0.22)";
    badge.style.color = "#fcd34d";
    badge.style.borderColor = "rgba(245, 158, 11, 0.65)";
  } else {
    var level = ratio >= 7.0 ? "AAA" : "AA";
    badge.textContent = "Buttontext: " + ink + " (Kontrast " + ratio.toFixed(1) + ":1 · " + level + ")";
    badge.style.background = prim;
    badge.style.color = ink;
    badge.style.borderColor = (ink === "#0b1a3b") ? "rgba(11,26,59,0.35)" : "rgba(255,255,255,0.28)";
  }
}

function acpUpdatePrimaryOnLightBadge(hexColor, bgHex) {
  var badge = document.getElementById("acp-primary-onlight-badge");
  if (!badge) return;
  var c = (acpCurrentDesignState && acpCurrentDesignState.colors) || {};
  var prim = acpNormalizeStrictHexJs(hexColor || c.primary) || "#8c6747";
  var bg = acpNormalizeStrictHexJs(bgHex || c.bodyBg) || "#ffffff";
  var customOnLight = acpNormalizeStrictHexJs(c.primaryOnLight);
  var eff = customOnLight || acpWcagPrimaryOnLight(prim, bg);
  var ratio = acpWcagContrastRatio(eff, bg);
  if (ratio < 4.5) {
    badge.textContent = "Auf Hell: " + eff + " (Kontrast " + ratio.toFixed(1) + ":1 · Kontrast niedrig)";
    badge.style.background = "rgba(245, 158, 11, 0.22)";
    badge.style.color = "#fcd34d";
    badge.style.borderColor = "rgba(245, 158, 11, 0.65)";
  } else {
    var level = ratio >= 7.0 ? "AAA" : "AA";
    badge.textContent = "Auf Hell: " + eff + " (Kontrast " + ratio.toFixed(1) + ":1 · " + level + ")";
    badge.style.background = bg;
    badge.style.color = eff;
    badge.style.borderColor = "rgba(15,23,42,0.22)";
  }
}

function acpSyncColorInputsFromState(skipHexKey) {
  var keys = ["primary", "heroBg", "heroText", "bodyBg", "cardBg", "footerBg", "footerText"];
  for (var i = 0; i < keys.length; i++) {
    var k = keys[i];
    var val = acpCurrentDesignState.colors[k] || "#ffffff";
    var picker = document.getElementById("acp-col-picker-" + k);
    var hexInp = document.getElementById("acp-col-hex-" + k);
    if (picker && /^#[0-9a-fA-F]{6}$/.test(val)) picker.value = val;
    if (hexInp && skipHexKey !== k) hexInp.value = val;
  }
  var autoInk = acpWcagPrimaryInk(acpCurrentDesignState.colors.primary);
  var autoOnLight = acpWcagPrimaryOnLight(acpCurrentDesignState.colors.primary, acpCurrentDesignState.colors.bodyBg || "#ffffff");
  var customInk = acpNormalizeStrictHexJs(acpCurrentDesignState.colors.primaryInk);
  var customOnLight = acpNormalizeStrictHexJs(acpCurrentDesignState.colors.primaryOnLight);

  var inkPicker = document.getElementById("acp-col-picker-primaryInk");
  var inkHex = document.getElementById("acp-col-hex-primaryInk");
  var inkBtn = document.getElementById("acp-btn-auto-primaryInk");
  if (inkPicker) inkPicker.value = customInk || autoInk;
  if (inkHex && skipHexKey !== "primaryInk") inkHex.value = customInk;
  if (inkBtn) inkBtn.classList.toggle("is-active", !customInk);

  var olPicker = document.getElementById("acp-col-picker-primaryOnLight");
  var olHex = document.getElementById("acp-col-hex-primaryOnLight");
  var olBtn = document.getElementById("acp-btn-auto-primaryOnLight");
  if (olPicker) olPicker.value = customOnLight || autoOnLight;
  if (olHex && skipHexKey !== "primaryOnLight") olHex.value = customOnLight;
  if (olBtn) olBtn.classList.toggle("is-active", !customOnLight);

  acpUpdatePrimaryContrastBadge(acpCurrentDesignState.colors.primary);
  acpUpdatePrimaryOnLightBadge(acpCurrentDesignState.colors.primary, acpCurrentDesignState.colors.bodyBg);
}

function acpReadCurrentColorsFromIframe() {
  var iframe = document.getElementById("acp-widget-viewport");
  var doc = iframe ? (iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document)) : null;
  var win = iframe ? iframe.contentWindow : null;
  if (!doc || !win) return;

  try {
    var rootStyle = win.getComputedStyle(doc.documentElement);
    var bodyEl = doc.body;
    var heroEl = doc.querySelector(".hero-section, .hero, .page-hero, .hero-wrap, [data-section='hero']");
    var heroTitleEl = doc.querySelector(".hero-title, .hero-section h1, .hero h1, .page-hero h1, .hero-wrap h1");
    var btnEl = doc.querySelector(".btn-cta-gold, .btn-cta-primary, .btn-primary, .btn-haupt, .btn-gold, .nav-cta, .btn:not(.wa):not(.hell)");
    var cardCandidates = doc.querySelectorAll(".content-card, .pillar-card, .card, .vorteil-karte, .stimme-karte, .bento-card, .grund, .feature-card-box, .more-solutions-card");
    var cardEl = null;
    for (var ci = 0; ci < cardCandidates.length; ci++) {
      var cand = cardCandidates[ci];
      if (!cand) continue;
      if (cand.closest && cand.closest(".hero-section, .hero, .page-hero, .section-dark, .dark-section")) continue;
      if (cand.classList && (cand.classList.contains("card-dark") || cand.classList.contains("her-card-dark") || cand.classList.contains("feature-card-box--dark") || cand.classList.contains("bento-card") || cand.classList.contains("jobs-info-card"))) continue;
      cardEl = cand;
      break;
    }
    if (!cardEl && cardCandidates.length > 0) cardEl = cardCandidates[0];
    var footerEl = doc.querySelector(".site-footer, footer");
    var footerTitleEl = doc.querySelector(".site-footer .footer-title, .site-footer a, footer p, footer a, footer");

    // 1. Primärfarbe
    var primaryVars = ["--primary", "--rot", "--gold-dark", "--crimson", "--brand", "--brand-primary", "--pink", "--accent", "--fca-red", "--fcs-blue", "--scf-green", "--gold"];
    var pVar = "";
    for (var pi = 0; pi < primaryVars.length; pi++) {
      var candidate = acpRgbToHex(rootStyle.getPropertyValue(primaryVars[pi]));
      if (candidate) {
        pVar = candidate;
        break;
      }
    }
    if (!pVar && btnEl) {
      pVar = acpRgbToHex(win.getComputedStyle(btnEl).backgroundColor);
    }
    if (!pVar && typeof getActiveJob === "function" && getActiveJob() && getActiveJob().farb_akzent) {
      pVar = acpRgbToHex(getActiveJob().farb_akzent);
    }
    if (!pVar && window.ACP_CLIENT_PROFILE && window.ACP_CLIENT_PROFILE.brand_color) {
      pVar = acpRgbToHex(window.ACP_CLIENT_PROFILE.brand_color);
    }
    if (pVar) acpCurrentDesignState.colors.primary = pVar;

    // 2. Startbühne Hintergrund (heroBg) & Hintergrundbild-Schutz
    if (heroEl) {
      var heroStyle = win.getComputedStyle(heroEl);
      var bgImg = heroStyle.backgroundImage || "none";
      var rawBgCol = heroStyle.backgroundColor || "";
      var hBg = acpRgbToHex(rawBgCol);
      var hasUrlImg = (bgImg !== "none" && bgImg.toLowerCase().indexOf("url(") !== -1);
      if (hBg && hBg !== "#000000") {
        acpCurrentDesignState.colors.heroBg = hBg;
        acpCurrentDesignState.hasHeroBgImage = hasUrlImg;
      } else if (bgImg === "none" && hBg) {
        acpCurrentDesignState.colors.heroBg = hBg;
        acpCurrentDesignState.hasHeroBgImage = false;
      } else if (bgImg !== "none") {
        var stageFallback = acpRgbToHex(
          rootStyle.getPropertyValue("--anthrazit") ||
          rootStyle.getPropertyValue("--charcoal-deep") ||
          rootStyle.getPropertyValue("--navy-deep") ||
          rootStyle.getPropertyValue("--navy")
        ) || "#2c3140";
        acpCurrentDesignState.colors.heroBg = stageFallback;
        acpCurrentDesignState.hasHeroBgImage = true;
      }
    }

    // 3. Startbühne Text (heroText)
    if (heroTitleEl) {
      var hTxt = acpRgbToHex(win.getComputedStyle(heroTitleEl).color);
      if (hTxt) acpCurrentDesignState.colors.heroText = hTxt;
    } else if (heroEl) {
      var hTxtFallback = acpRgbToHex(win.getComputedStyle(heroEl).color);
      if (hTxtFallback) acpCurrentDesignState.colors.heroText = hTxtFallback;
    }

    // 4. Seitenhintergrund (bodyBg)
    var bBg = "";
    if (bodyEl) {
      bBg = acpRgbToHex(win.getComputedStyle(bodyEl).backgroundColor);
    }
    if (!bBg) {
      bBg = acpRgbToHex(
        rootStyle.getPropertyValue("--holz-hell") ||
        rootStyle.getPropertyValue("--bg-page") ||
        rootStyle.getPropertyValue("--bg-ivory") ||
        rootStyle.getPropertyValue("--bg-light") ||
        rootStyle.getPropertyValue("--hell")
      );
    }
    if (bBg) acpCurrentDesignState.colors.bodyBg = bBg;

    // 5. Sektions- & Karten-Flächen (cardBg)
    var cBg = "";
    if (cardEl) {
      cBg = acpRgbToHex(win.getComputedStyle(cardEl).backgroundColor);
    }
    if (!cBg) {
      cBg = acpRgbToHex(
        rootStyle.getPropertyValue("--holz-hell") ||
        rootStyle.getPropertyValue("--bg-alt") ||
        rootStyle.getPropertyValue("--bg-Warm") ||
        rootStyle.getPropertyValue("--bg-card") ||
        rootStyle.getPropertyValue("--hell")
      );
    }
    if (cBg) acpCurrentDesignState.colors.cardBg = cBg;

    // 6. Footer (footerBg & footerText)
    var fBg = "";
    if (footerEl) {
      fBg = acpRgbToHex(win.getComputedStyle(footerEl).backgroundColor);
    }
    if (!fBg) {
      fBg = acpRgbToHex(
        rootStyle.getPropertyValue("--anthrazit") ||
        rootStyle.getPropertyValue("--navy-deep") ||
        rootStyle.getPropertyValue("--charcoal-deep")
      );
    }
    if (fBg) acpCurrentDesignState.colors.footerBg = fBg;

    if (footerTitleEl) {
      var fTxt = acpRgbToHex(win.getComputedStyle(footerTitleEl).color);
      if (fTxt) acpCurrentDesignState.colors.footerText = fTxt;
    }

    var existingStyle = doc.getElementById("wp-custom-design-vibe");
    var cssEditor = document.getElementById("acp-vibe-css-editor");
    var existingCssText = existingStyle ? (existingStyle.textContent || "").trim() : "";
    if (existingStyle && cssEditor) {
      cssEditor.value = existingCssText;
    } else if (cssEditor && !existingStyle) {
      cssEditor.value = "";
    }
    var mInkFlag = existingCssText.match(/WP_AUTO_INK\s*:\s*([01])/);
    var mOnLightFlag = existingCssText.match(/WP_AUTO_ONLIGHT\s*:\s*([01])/);
    if (mInkFlag && mInkFlag[1] === "0") {
      var mInkVal = existingCssText.match(/--primary-ink\s*:\s*(#[0-9a-fA-F]{3,6})/i);
      var parsedInk = acpNormalizeStrictHexJs((mInkVal && mInkVal[1]) || rootStyle.getPropertyValue("--primary-ink"));
      acpCurrentDesignState.colors.primaryInk = parsedInk || "";
    } else {
      acpCurrentDesignState.colors.primaryInk = "";
    }
    if (mOnLightFlag && mOnLightFlag[1] === "0") {
      var mOlVal = existingCssText.match(/--primary-on-light\s*:\s*(#[0-9a-fA-F]{3,6})/i);
      var parsedOl = acpNormalizeStrictHexJs((mOlVal && mOlVal[1]) || rootStyle.getPropertyValue("--primary-on-light"));
      acpCurrentDesignState.colors.primaryOnLight = parsedOl || "";
    } else {
      acpCurrentDesignState.colors.primaryOnLight = "";
    }
    acpCurrentDesignState.colorsTouched = (existingCssText.indexOf("1. FARBTABELLE") !== -1 || existingCssText.indexOf("WP_AUTO_INK") !== -1);
    acpCurrentDesignState.navTouched = existingCssText.indexOf("HAUPTMENUE & NAVIGATION") !== -1;
    var parsedMatrix = acpParseStyleMatrixFromText(existingCssText, doc);
    acpCurrentDesignState.styleMatrix = parsedMatrix;
  } catch (e) {
    console.warn("[FastSite Studio] Konnte Farben nicht aus Iframe lesen:", e);
  }
  acpSyncColorInputsFromState();
  acpSyncStyleMatrixUI();
}

var ACP_SUBNAV_EXCLUDED_CLASSES = ["mobile-toggle", "mobile-menu-btn", "btn-cta", "btn-header-cta", "nav-mega-link", "mega-link", "dropdown-item", "dropdown-link", "submenu-link", "mob-sublink"];

function acpGetIframePrimaryNavElements(doc) {
  if (!doc) return [];
  var navContainer = doc.querySelector("header .main-nav, header .nav-links, .site-header nav, header nav, .top-bar nav");
  if (!navContainer) return [];
  var items = Array.prototype.slice.call(navContainer.querySelectorAll("a, button"));
  return items.filter(function(el) {
    if (el.closest && el.closest(".nav-mega, .nav-mega-panel, .dropdown-menu, .mega-menu, [role='menu'], [data-mega-panel]")) return false;
    if (el.classList) {
      for (var ci = 0; ci < ACP_SUBNAV_EXCLUDED_CLASSES.length; ci++) {
        if (el.classList.contains(ACP_SUBNAV_EXCLUDED_CLASSES[ci])) return false;
      }
    }
    return true;
  });
}

function acpFindNavTriggerLabelSpan(el) {
  if (!el || !el.children) return null;
  for (var i = 0; i < el.children.length; i++) {
    var ch = el.children[i];
    if (!ch || !ch.tagName || ch.tagName.toUpperCase() !== "SPAN") continue;
    if (ch.querySelector && ch.querySelector("svg")) continue;
    var cls = (ch.className && typeof ch.className === "string") ? ch.className.toLowerCase() : "";
    if (cls && (cls.indexOf("icon") !== -1 || cls.indexOf("caret") !== -1 || cls.indexOf("chevron") !== -1 || cls.indexOf("badge") !== -1 || cls.indexOf("dot") !== -1)) continue;
    return ch;
  }
  return null;
}

function acpGetNavTriggerLabel(el) {
  if (!el) return "";
  var spanEl = acpFindNavTriggerLabelSpan(el);
  if (spanEl) return (spanEl.textContent || "").replace(/\s+/g, " ").trim();
  if (el.childNodes) {
    for (var i = 0; i < el.childNodes.length; i++) {
      var n = el.childNodes[i];
      if (n && n.nodeType === 3) {
        var tv = (n.nodeValue || "").replace(/\s+/g, " ").trim();
        if (tv) return tv;
      }
    }
  }
  return (el.textContent || "").replace(/\s+/g, " ").trim();
}

function acpSetNavTriggerLabel(el, newLabel) {
  if (!el) return;
  var spanEl = acpFindNavTriggerLabelSpan(el);
  if (spanEl) {
    spanEl.textContent = newLabel;
    return;
  }
  if (el.childNodes) {
    for (var i = 0; i < el.childNodes.length; i++) {
      var n = el.childNodes[i];
      if (n && n.nodeType === 3 && (n.nodeValue || "").trim()) {
        n.nodeValue = newLabel;
        return;
      }
    }
  }
  var hasSvg = el.querySelector && el.querySelector("svg");
  if (!hasSvg) {
    el.textContent = newLabel;
  }
}

function acpReadCurrentNavFromIframe() {
  var doc = null;
  try {
    var iframe = document.getElementById("acp-widget-viewport");
    doc = iframe ? (iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document)) : null;
  } catch (e) {
    doc = null;
  }
  if (!doc) {
    acpRenderNavEditorList();
    return;
  }
  var els = acpGetIframePrimaryNavElements(doc);
  var items = [];
  for (var i = 0; i < els.length; i++) {
    var el = els[i];
    var label = acpGetNavTriggerLabel(el);
    var href = el.getAttribute("data-nav-href") || el.getAttribute("href") || ("punkt-" + (i + 1));
    items.push({
      index: i,
      href: href,
      label: label
    });
  }
  acpCurrentDesignState.navItems = items;
  acpRenderNavEditorList();
}

function acpRenderNavEditorList() {
  var listEl = document.getElementById("acp-nav-editor-list");
  if (!listEl) return;
  var items = acpCurrentDesignState.navItems || [];
  listEl.classList.remove("acp-nav-cols-1", "acp-nav-cols-2", "acp-nav-cols-3", "acp-nav-cols-4");
  if (items.length >= 1 && items.length <= 4) {
    listEl.classList.add("acp-nav-cols-" + items.length);
  }
  if (items.length === 0) {
    listEl.innerHTML = '<div style="grid-column:1/-1;font-size:13px;color:#94a3b8;padding:8px 0;">Keine Hauptmenü-Punkte im aktuellen Dokument erkannt.</div>';
    return;
  }
  var html = [];
  for (var i = 0; i < items.length; i++) {
    var it = items[i];
    var numStr = (i + 1) < 10 ? ("0" + (i + 1)) : ("" + (i + 1));
    var safeVal = (it.label || "").replace(/"/g, "&quot;");
    var safeHref = (it.href || "").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    html.push(
      '<div class="acp-nav-item-card">' +
        '<div class="acp-nav-item-head">' +
          '<span class="acp-nav-item-num">Menü ' + numStr + '</span>' +
          '<span class="acp-nav-item-href" title="' + safeHref + '">' + safeHref + '</span>' +
        '</div>' +
        '<input type="text" class="acp-nav-item-input" data-nav-index="' + i + '" value="' + safeVal + '" oninput="acpOnNavItemInput(' + i + ', this.value)" aria-label="Menüpunkt ' + numStr + ' umbenennen">' +
      '</div>'
    );
  }
  listEl.innerHTML = html.join("");
}

function acpOnNavItemInput(idx, newVal) {
  var clean = (newVal || "").replace(/\u00df/g, "ss");
  if (acpCurrentDesignState.navItems && acpCurrentDesignState.navItems[idx]) {
    acpCurrentDesignState.navItems[idx].label = clean.trim();
  }
  var doc = null;
  try {
    var iframe = document.getElementById("acp-widget-viewport");
    doc = iframe ? (iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document)) : null;
  } catch (e) {
    doc = null;
  }
  if (!doc) return;
  var els = acpGetIframePrimaryNavElements(doc);
  if (els[idx]) {
    acpSetNavTriggerLabel(els[idx], clean);
  }
}

function acpBuildNavStyleCss(styleKey, primaryColor, headerIsLight, onLightColor) {
  var pCol = (headerIsLight && onLightColor) ? onLightColor : (primaryColor || "#9b2c47");
  var base = [
    "/* === HAUPTMENUE & NAVIGATION (GLOBAL EINZEILIG AUF DESKTOP) === */",
    "@media (min-width: 1024px) {",
    "  header .main-nav, header .nav-links, .site-header nav {",
    "    display: flex !important;",
    "    flex-wrap: nowrap !important;",
    "    white-space: nowrap !important;",
    "    align-items: center !important;"
  ];
  var topNavSel = "header .nav-link:not(.nav-mega-link):not(.mega-link):not(.dropdown-item):not(.dropdown-link):not(.submenu-link), header .nav-links > a:not(.nav-mega-link):not(.dropdown-item), header .nav-links > :is(li, div, .nav-item, .nav-dropdown) > a:not(.nav-mega-link):not(.mega-link):not(.dropdown-item):not(.dropdown-link):not(.submenu-link)";
  var topNavActiveSel = "header .nav-link:not(.nav-mega-link):not(.mega-link):not(.dropdown-item):not(.dropdown-link):not(.submenu-link):hover, header .nav-link:not(.nav-mega-link):not(.mega-link):not(.dropdown-item):not(.dropdown-link):not(.submenu-link).active, header .nav-links > a:not(.nav-mega-link):not(.dropdown-item):hover, header .nav-links > a:not(.nav-mega-link):not(.dropdown-item).active, header .nav-links > :is(li, div, .nav-item, .nav-dropdown) > a:not(.nav-mega-link):not(.mega-link):not(.dropdown-item):not(.dropdown-link):not(.submenu-link):hover, header .nav-links > :is(li, div, .nav-item, .nav-dropdown) > a:not(.nav-mega-link):not(.mega-link):not(.dropdown-item):not(.dropdown-link):not(.submenu-link).active";
  if (styleKey === "pill") {
    base.push("    gap: 10px !important;");
    base.push("  }");
    base.push("  " + topNavSel + " {");
    base.push("    white-space: nowrap !important;");
    base.push("    padding: 6px 12px !important;");
    base.push("    border: 1px solid transparent !important;");
    base.push("    border-radius: 4px !important;");
    base.push("    background: transparent !important;");
    base.push("  }");
    base.push("  " + topNavActiveSel + " {");
    base.push("    color: " + pCol + " !important;");
    base.push("    background-color: rgba(155, 44, 71, 0.08) !important;");
    base.push("    border-color: " + pCol + " !important;");
    base.push("  }");
  } else if (styleKey === "minimal") {
    base.push("    gap: 26px !important;");
    base.push("  }");
    base.push("  " + topNavSel + " {");
    base.push("    white-space: nowrap !important;");
    base.push("    padding: 6px 0 !important;");
    base.push("    border: none !important;");
    base.push("    border-radius: 0 !important;");
    base.push("    background: transparent !important;");
    base.push("  }");
    base.push("  " + topNavActiveSel + " {");
    base.push("    color: " + pCol + " !important;");
    base.push("    background: transparent !important;");
    base.push("  }");
  } else {
    base.push("    gap: 24px !important;");
    base.push("  }");
    base.push("  " + topNavSel + " {");
    base.push("    white-space: nowrap !important;");
    base.push("    padding: 6px 2px !important;");
    base.push("    border: none !important;");
    base.push("    border-bottom: 2px solid transparent !important;");
    base.push("    border-radius: 0 !important;");
    base.push("    background: transparent !important;");
    base.push("  }");
    base.push("  " + topNavActiveSel + " {");
    base.push("    color: " + pCol + " !important;");
    base.push("    background: transparent !important;");
    base.push("    border-bottom-color: " + pCol + " !important;");
    base.push("  }");
  }
  base.push("  header .nav-mega, header .nav-mega-panel, header .dropdown-menu, header .mega-menu { white-space: normal !important; }");
  base.push("}");
  return base.join("\n");
}

var ACP_STYLE_ARCHETYPES = {
  original: {
    label: "Original-Design",
    surface: "original",
    rhythm: "original",
    heroLayout: "original",
    typo: "original"
  },
  editorial: {
    label: "1. Boutique Editorial (Magazin-Stil)",
    surface: "hairlines",
    rhythm: "magazine_split",
    heroLayout: "editorial_banner",
    typo: "editorial_serif"
  },
  atelier: {
    label: "2. Atelier & Organisch (Praxis)",
    surface: "tonal",
    rhythm: "editorial_airy",
    heroLayout: "reversed_split",
    typo: "warm_humanist"
  },
  swiss_studio: {
    label: "3. Swiss Studio (Architektur-Raster)",
    surface: "swiss_grid",
    rhythm: "magazine_split",
    heroLayout: "open_atelier",
    typo: "swiss_geometric"
  },
  craft_bold: {
    label: "4. Handwerk & Werkstoff (Markant)",
    surface: "accent_top",
    rhythm: "editorial_airy",
    heroLayout: "editorial_banner",
    typo: "craft_grotesk"
  },
  bento_modern: {
    label: "5. Modern Bento (Kachel-System)",
    surface: "original",
    rhythm: "original",
    heroLayout: "original",
    typo: "swiss_geometric"
  }
};

var acpDesignVibeSnapshot = null;

function acpDefaultStyleMatrix() {
  return {
    archetype: "original",
    surface: "original",
    rhythm: "original",
    heroLayout: "original",
    typo: "original"
  };
}

function acpNormalizeStyleMatrix(raw) {
  var m = acpDefaultStyleMatrix();
  if (raw && typeof raw === "object") {
    if (raw.archetype) m.archetype = String(raw.archetype);
    if (raw.surface) m.surface = String(raw.surface);
    if (raw.rhythm) m.rhythm = String(raw.rhythm);
    if (raw.heroLayout) m.heroLayout = String(raw.heroLayout);
    else if (raw.hero_layout) m.heroLayout = String(raw.hero_layout);
    if (raw.typo) m.typo = String(raw.typo);
  }
  return m;
}

function acpDetectArchetypeFromAxes(m) {
  var keys = Object.keys(ACP_STYLE_ARCHETYPES);
  for (var i = 0; i < keys.length; i++) {
    var k = keys[i];
    var a = ACP_STYLE_ARCHETYPES[k];
    if (a.surface === m.surface && a.rhythm === m.rhythm && a.heroLayout === m.heroLayout && a.typo === m.typo) {
      return k;
    }
  }
  return "custom";
}

function acpIsStyleMatrixActive(m) {
  if (!m) return false;
  return (m.surface !== "original" || m.rhythm !== "original" || m.heroLayout !== "original" || m.typo !== "original");
}

function acpParseStyleMatrixFromText(cssText, doc) {
  if (cssText) {
    var match = cssText.match(/\/\*\s*WP_STYLE_MATRIX:(\{[^*]+\})\s*\*\//);
    if (match && match[1]) {
      try {
        return acpNormalizeStyleMatrix(JSON.parse(match[1]));
      } catch (e) {}
    }
  }
  if (doc && doc.body) {
    var b = doc.body;
    var da = b.getAttribute("data-wp-archetype");
    var ds = b.getAttribute("data-wp-surface");
    var dr = b.getAttribute("data-wp-rhythm");
    var dh = b.getAttribute("data-wp-hero");
    var dt = b.getAttribute("data-wp-typo");
    if (da || ds || dr || dh || dt) {
      return acpNormalizeStyleMatrix({
        archetype: da || "custom",
        surface: ds || "original",
        rhythm: dr || "original",
        heroLayout: dh || "original",
        typo: dt || "original"
      });
    }
  }
  return acpDefaultStyleMatrix();
}

function acpApplyStyleMatrixAttributesToDoc(doc, m) {
  if (!doc || !doc.body) return;
  var mat = acpNormalizeStyleMatrix(m);
  if (acpIsStyleMatrixActive(mat) || (mat.archetype && mat.archetype !== "original")) {
    doc.body.setAttribute("data-wp-archetype", mat.archetype || "custom");
    doc.body.setAttribute("data-wp-surface", mat.surface);
    doc.body.setAttribute("data-wp-rhythm", mat.rhythm);
    doc.body.setAttribute("data-wp-hero", mat.heroLayout);
    doc.body.setAttribute("data-wp-typo", mat.typo);
  } else {
    doc.body.removeAttribute("data-wp-archetype");
    doc.body.removeAttribute("data-wp-surface");
    doc.body.removeAttribute("data-wp-rhythm");
    doc.body.removeAttribute("data-wp-hero");
    doc.body.removeAttribute("data-wp-typo");
  }
}

function acpSyncStyleMatrixUI() {
  var m = acpNormalizeStyleMatrix(acpCurrentDesignState.styleMatrix);
  acpCurrentDesignState.styleMatrix = m;
  var archCards = document.querySelectorAll(".acp-style-arch-card[data-archetype]");
  for (var i = 0; i < archCards.length; i++) {
    archCards[i].classList.toggle("is-active", archCards[i].getAttribute("data-archetype") === m.archetype);
  }
  var axisBtns = document.querySelectorAll(".acp-style-axis-btn[data-axis][data-val]");
  for (var j = 0; j < axisBtns.length; j++) {
    var ax = axisBtns[j].getAttribute("data-axis");
    var val = axisBtns[j].getAttribute("data-val");
    axisBtns[j].classList.toggle("is-active", m[ax] === val);
  }
  var badge = document.getElementById("acp-style-matrix-active-badge");
  if (badge) {
    if (!acpIsStyleMatrixActive(m)) {
      badge.textContent = "AKTIV: ORIGINAL-DESIGN";
    } else if (ACP_STYLE_ARCHETYPES[m.archetype]) {
      badge.textContent = "AKTIV: " + ACP_STYLE_ARCHETYPES[m.archetype].label.toUpperCase();
    } else {
      badge.textContent = "AKTIV: INDIVIDUELLE MATRIX";
    }
  }
}

function acpHasLocalSelfHostedFonts() {
  try {
    if (typeof window !== "undefined" && window.ACP_SITE_HAS_LOCAL_FONTS) return true;
    if (typeof document !== "undefined") {
      var f = document.getElementById("acp-widget-viewport");
      var idoc = f ? (f.contentDocument || (f.contentWindow && f.contentWindow.document)) : null;
      if (idoc && idoc.querySelector('link[href*="fonts/"], link[href$="-fonts.css"]')) return true;
    }
  } catch (e) {}
  return false;
}

function acpGetStyleFontImportCss(typo) {
  if (acpHasLocalSelfHostedFonts()) return "";
  if (typo === "editorial_serif") {
    return "@import url('https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,600;0,6..72,700;1,6..72,400&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');";
  }
  if (typo === "warm_humanist") {
    return "@import url('https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,600;0,700;1,400&family=Source+Sans+3:wght@400;500;600;700&display=swap');";
  }
  if (typo === "craft_grotesk") {
    return "@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600;700&display=swap');";
  }
  if (typo === "swiss_geometric") {
    return "@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');";
  }
  if (typo === "spartan_inter") {
    return "@import url('https://fonts.googleapis.com/css2?family=League+Spartan:wght@500;600;700;800&family=Inter:wght@400;500;600;700&display=swap');";
  }
  return "";
}

function acpBuildStyleMatrixCss(rawMatrix) {
  var m = acpNormalizeStyleMatrix(rawMatrix);
  if (!acpIsStyleMatrixActive(m)) return "";
  var out = [];
  out.push("/* === 2. STIL- & HANDSCHRIFT-MATRIX === */");

  var cardSel = ":is(.content-card, .pillar-card, .testimonial-card, .founder-card, .card, .vorteil-karte, .stimme-karte, .bento-card, .grund, .service-card, .feature-card)";
  var lightSecSel = "section:not(.dark-section):not(.hero-section):not(.hero):not(.page-hero):not(.cta-band):not(.blitz)";

  // Schutz gegen S-31b (Karten-Anatomie-Horizont auf Desktop bei Schrift-/Layout-Wechsel)
  out.push("@media (min-width: 769px) {");
  out.push("  .card-badge-row { min-height: 64px !important; align-items: flex-start !important; align-content: flex-start !important; }");
  out.push("  .card h3, .content-card h3, .bento-card h3, .service-card h3, .feature-card h3, .pillar-card h3, .grund h3, .vorteil-karte h3 { min-height: 2.55em !important; }");
  out.push("}");

  // Achse 1: surface
  if (m.surface === "hairlines") {
    out.push(lightSecSel + " " + cardSel + " {");
    out.push("  background: transparent !important; background-color: transparent !important;");
    out.push("  border: none !important; border-top: 1px solid var(--border-strong, rgba(15, 23, 42, 0.20)) !important;");
    out.push("  border-radius: 0px !important; box-shadow: none !important;");
    out.push("  padding-left: 0 !important; padding-right: 0 !important;");
    out.push("  color: var(--text-main, inherit) !important;");
    out.push("}");
    out.push(lightSecSel + " .content-card.card-dark { border-top: 2px solid var(--primary, var(--gold-dark, currentColor)) !important; }");
    out.push(lightSecSel + " .pillar-card .pillar-body { padding: 20px 0 6px !important; }");
    out.push(lightSecSel + " .founder-card .founder-top { padding: 20px 0 0 !important; }");
    out.push(lightSecSel + " .founder-card .founder-body { padding: 16px 0 6px !important; }");
    out.push(".pillar-img-wrap, .pillar-img-wrap img, .founder-portrait, .hero-media-card, .btn-cta, .btn, .meta-badge, .top-bar-badge, .icon-box, .form-input, .form-textarea, .wp-role-tile { border-radius: 0px !important; }");
    out.push(".hero-media-card { box-shadow: none !important; border: 1px solid var(--border-strong, rgba(15, 23, 42, 0.16)) !important; }");
    // S-23 Schutz: unterste Kacheln in .hero-grid behalten Boden-Ausrichtung bei align-items: stretch
    out.push(".hero-grid { align-items: stretch !important; }");
    out.push(".hero-grid > div:first-child { display: flex !important; flex-direction: column !important; justify-content: space-between !important; }");
    out.push(".hero-badge-card { background: transparent !important; background-color: transparent !important; box-shadow: none !important; border: none !important; border-top: 1px solid var(--border-strong, rgba(15, 23, 42, 0.18)) !important; border-bottom: 1px solid var(--border-strong, rgba(15, 23, 42, 0.14)) !important; border-radius: 0px !important; padding: 12px 0 !important; }");
  } else if (m.surface === "tonal") {
    out.push(lightSecSel + " " + cardSel + " {");
    out.push("  border: none !important; box-shadow: none !important; border-radius: 8px !important;");
    out.push("  background-color: var(--bg-Warm, var(--bg-alt, #f6f2ed)) !important;");
    out.push("}");
    out.push("section[style*='bg-Warm'] " + cardSel + ", section[style*='--surface'] " + cardSel + " { background-color: #ffffff !important; }");
    out.push(".pillar-img-wrap, .hero-media-card, .founder-portrait, .btn-cta, .btn, .form-input, .form-textarea, .wp-role-tile { border-radius: 8px !important; box-shadow: none !important; }");
    out.push(".hero-badge-card { background-color: rgba(255, 255, 255, 0.72) !important; border: none !important; border-left: 3px solid var(--primary, var(--gold-dark, currentColor)) !important; box-shadow: none !important; border-radius: 8px !important; }");
  } else if (m.surface === "swiss_grid") {
    out.push(lightSecSel + " " + cardSel + " {");
    out.push("  background-color: var(--bg-page, #ffffff) !important;");
    out.push("  border: 1px solid var(--border-strong, rgba(15, 23, 42, 0.24)) !important;");
    out.push("  border-radius: 0px !important; box-shadow: none !important;");
    out.push("}");
    out.push(".pillar-img-wrap, .pillar-img-wrap img, .founder-portrait, .hero-media-card, .hero-badge-card, .btn-cta, .btn, .meta-badge, .top-bar-badge, .icon-box, .form-input, .form-textarea, .wp-role-tile { border-radius: 0px !important; box-shadow: none !important; }");
  } else if (m.surface === "accent_top") {
    out.push(lightSecSel + " " + cardSel + " {");
    out.push("  border: 1px solid var(--border-light, rgba(15, 23, 42, 0.14)) !important;");
    out.push("  border-top: 4px solid var(--primary, var(--gold-dark, var(--accent, #1e293b))) !important;");
    out.push("  border-radius: 4px !important; box-shadow: none !important;");
    out.push("}");
    out.push(".pillar-img-wrap, .hero-media-card, .hero-badge-card, .btn-cta, .btn, .form-input, .form-textarea, .wp-role-tile { border-radius: 4px !important; box-shadow: none !important; }");
  }

  // Achse 2: rhythm
  if (m.rhythm === "magazine_split") {
    out.push("@media (min-width: 1024px) {");
    out.push("  main > section:not(.hero-section):not(.hero):not(.page-hero):not(.hero-wrap):not(.dark-section):not(.cta-band):not(.blitz):not(#kontakt):not(#blitz):not([data-section='cta-banner']):not([data-section='hero']) > .container:has(> .section-head),");
    out.push("  main > section:not(.hero-section):not(.hero):not(.page-hero):not(.hero-wrap):not(.dark-section):not(.cta-band):not(.blitz):not(#kontakt):not(#blitz):not([data-section='cta-banner']):not([data-section='hero']) > .container:has(> .section-header) {");
    out.push("    display: grid !important;");
    out.push("    grid-template-columns: 300px minmax(0, 1fr) !important;");
    out.push("    column-gap: 44px !important;");
    out.push("    row-gap: 28px !important;");
    out.push("    align-items: start !important;");
    out.push("  }");
    out.push("  main > section:not(.hero-section):not(.hero):not(.page-hero):not(.hero-wrap):not(.dark-section):not(.cta-band):not(.blitz):not(#kontakt):not(#blitz):not([data-section='cta-banner']):not([data-section='hero']) > .container > :is(.section-head, .section-header) {");
    out.push("    grid-column: 1 !important;");
    out.push("    grid-row: 1 !important;");
    out.push("    position: sticky !important;");
    out.push("    top: 96px !important;");
    out.push("    margin-bottom: 0 !important;");
    out.push("    max-width: none !important;");
    out.push("  }");
    out.push("  main > section:not(.hero-section):not(.hero):not(.page-hero):not(.hero-wrap):not(.dark-section):not(.cta-band):not(.blitz):not(#kontakt):not(#blitz):not([data-section='cta-banner']):not([data-section='hero']) > .container > :is(.section-head, .section-header) ~ * {");
    out.push("    grid-column: 2 !important;");
    out.push("    min-width: 0 !important;");
    out.push("  }");
    out.push("  main > section > .container > :is(.section-head, .section-header) ~ .grid-3 {");
    out.push("    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;");
    out.push("    gap: 24px !important;");
    out.push("  }");
    out.push("  main > section > .container > :is(.section-head, .section-header) ~ .grid-3 > :last-child:nth-child(odd) {");
    out.push("    grid-column: 1 / -1 !important;");
    out.push("  }");
    out.push("  main > section > .container > :is(.section-head, .section-header) ~ .grid-2 .founder-top {");
    out.push("    grid-template-columns: 1fr !important;");
    out.push("    gap: 14px !important;");
    out.push("  }");
    out.push("}");
  } else if (m.rhythm === "editorial_airy") {
    out.push("@media (min-width: 1024px) {");
    out.push("  main > section:not(.hero-section):not(.hero):not(.page-hero):not(.hero-wrap) { padding: 104px 0 !important; }");
    out.push("  .section-head, .section-header { max-width: 820px !important; margin-bottom: 52px !important; }");
    out.push("  .grid-2, .grid-3, .grid-4 { gap: 32px !important; }");
    out.push("}");
  }

  // Achse 3: heroLayout
  if (m.heroLayout === "editorial_banner") {
    out.push("@media (min-width: 1024px) {");
    out.push("  .hero-section .hero-grid, .hero .hero-grid, .page-hero .hero-grid {");
    out.push("    grid-template-columns: 1fr !important;");
    out.push("    gap: 34px !important;");
    out.push("  }");
    out.push("  .hero-section .hero-grid > div:first-child {");
    out.push("    max-width: 860px !important; margin: 0 auto !important; text-align: center !important; align-items: center !important;");
    out.push("  }");
    out.push("  .hero-section .hero-actions { justify-content: center !important; }");
    out.push("  .hero-section .hero-badges { grid-template-columns: repeat(4, minmax(0, 1fr)) !important; width: 100% !important; max-width: 1080px !important; text-align: left !important; }");
    out.push("  .hero-section .hero-media-card { max-width: 1080px !important; width: 100% !important; margin: 0 auto !important; }");
    out.push("  .hero-section .hero-media-card img { height: 440px !important; max-height: 480px !important; object-fit: cover !important; object-position: center 8% !important; }");
    out.push("}");
  } else if (m.heroLayout === "reversed_split") {
    out.push("@media (min-width: 1024px) {");
    out.push("  .hero-section .hero-grid { grid-template-columns: 0.88fr 1.12fr !important; align-items: stretch !important; }");
    out.push("  .hero-section .hero-grid > *:first-child { order: 2 !important; }");
    out.push("  .hero-section .hero-grid > *:last-child { order: 1 !important; }");
    out.push("}");
  } else if (m.heroLayout === "open_atelier") {
    out.push(".hero-media-card, .hero-card { background: transparent !important; border: none !important; box-shadow: none !important; border-radius: 0px !important; }");
    out.push(".hero-media-caption { background: transparent !important; border-top: 1px solid var(--border-strong, rgba(15, 23, 42, 0.16)) !important; border-bottom: 1px solid var(--border-strong, rgba(15, 23, 42, 0.12)) !important; padding: 14px 0 !important; }");
  }

  // Achse 4: typo
  if (m.typo === "editorial_serif") {
    out.push("body { font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif !important; }");
    out.push("h1, h2, h3, h4, .section-title, .hero-title, .brand-name { font-family: 'Newsreader', Georgia, serif !important; letter-spacing: -0.015em !important; font-weight: 600 !important; }");
    out.push(".section-kicker, .section-eyebrow, .hero-eyebrow, .kicker, .meta-badge, .nav-link, .btn-cta { font-family: 'Plus Jakarta Sans', sans-serif !important; }");
  } else if (m.typo === "warm_humanist") {
    out.push("body { font-family: 'Source Sans 3', 'Plus Jakarta Sans', sans-serif !important; }");
    out.push("h1, h2, h3, h4, .section-title, .hero-title, .brand-name { font-family: 'Lora', Georgia, serif !important; letter-spacing: -0.01em !important; }");
    out.push(".section-kicker, .section-eyebrow, .hero-eyebrow, .kicker, .meta-badge, .nav-link, .btn-cta { font-family: 'Source Sans 3', 'Plus Jakarta Sans', sans-serif !important; }");
  } else if (m.typo === "swiss_geometric") {
    out.push("body, h1, h2, h3, h4, .section-title, .hero-title, .brand-name, .section-kicker, .nav-link, .btn-cta { font-family: 'Plus Jakarta Sans', -apple-system, sans-serif !important; }");
    out.push("h1, h2, .section-title, .hero-title { letter-spacing: -0.025em !important; }");
  } else if (m.typo === "craft_grotesk") {
    out.push("body { font-family: 'Inter', -apple-system, sans-serif !important; }");
    out.push("h1, h2, h3, h4, .section-title, .hero-title, .brand-name, .nav-link, .btn-cta { font-family: 'Space Grotesk', 'Plus Jakarta Sans', sans-serif !important; letter-spacing: -0.02em !important; }");
  } else if (m.typo === "spartan_inter") {
    out.push("body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif !important; }");
    out.push("h1, h2, h3, h4, .section-title, .hero-title, .brand-name { font-family: 'League Spartan', 'Inter', sans-serif !important; letter-spacing: -0.02em !important; }");
    out.push(".section-kicker, .section-eyebrow, .hero-eyebrow, .hero-kicker, .kicker, .sektion-label, .hero-badge-val, .section-subtitle, .meta-badge, .meta-badge-dark, .card-tag-badge, .blog-tag-badge, .trust-badge-pink, .nav-link, .btn-cta, .btn-cta-gold, .btn-cta-primary, .btn-cta-pink, .btn-desk-cta, .btn-primary, .btn-haupt, .nav-cta, .header-cta, .form-submit, .topic-chip-btn, .form-input, .form-textarea, .wp-role-tile, .wp-btn-mini, .hero-visual-caption span, [style*='Montserrat'], .wp-partner-attr-title, .wp-partner-modal-kicker, .wp-partner-modal-title, .wp-partner-vcard-name, .wp-partner-vcard-badge, .wp-partner-direct-btn, .wp-partner-form-title, .wp-partner-submit-btn, button, input, textarea, select { font-family: 'Inter', -apple-system, sans-serif !important; }");
  }

  return out.join("\n");
}

function acpSelectStyleArchetype(archKey) {
  var arch = ACP_STYLE_ARCHETYPES[archKey] || ACP_STYLE_ARCHETYPES.original;
  acpCurrentDesignState.styleMatrix = {
    archetype: archKey in ACP_STYLE_ARCHETYPES ? archKey : "original",
    surface: arch.surface,
    rhythm: arch.rhythm,
    heroLayout: arch.heroLayout,
    typo: arch.typo
  };
  acpSyncStyleMatrixUI();
  var css = acpBuildClientSideColorCss();
  acpInjectLiveDesignCss(css);
  acpShowVibeBanner("Handschrift «" + arch.label + "» live im Simulator aktiviert (Markenfarben bleiben unverändert).", false);
}

function acpSelectStyleMatrixAxis(axis, val) {
  var m = acpNormalizeStyleMatrix(acpCurrentDesignState.styleMatrix);
  m[axis] = val;
  m.archetype = acpDetectArchetypeFromAxes(m);
  acpCurrentDesignState.styleMatrix = m;
  acpSyncStyleMatrixUI();
  var css = acpBuildClientSideColorCss();
  acpInjectLiveDesignCss(css);
  acpShowVibeBanner("Stil-Matrix angepasst (" + axis + ": " + val + "). Live im Simulator sichtbar.", false);
}

function acpTakeDesignVibeSnapshot() {
  var iframe = document.getElementById("acp-widget-viewport");
  var doc = iframe ? (iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document)) : null;
  var existingStyle = doc ? doc.getElementById("wp-custom-design-vibe") : null;
  var editor = document.getElementById("acp-vibe-css-editor");
  var promptInp = document.getElementById("acp-vibe-prompt-input");
  acpDesignVibeSnapshot = {
    state: JSON.parse(JSON.stringify(acpCurrentDesignState)),
    iframeCss: existingStyle ? existingStyle.textContent : null,
    hadStyleTag: Boolean(existingStyle),
    editorValue: editor ? editor.value : "",
    promptValue: promptInp ? promptInp.value : ""
  };
}

function acpRestoreDesignVibeSnapshot() {
  if (!acpDesignVibeSnapshot) return;
  var snap = acpDesignVibeSnapshot;
  acpCurrentDesignState = JSON.parse(JSON.stringify(snap.state));
  var iframe = document.getElementById("acp-widget-viewport");
  var doc = iframe ? (iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document)) : null;
  if (doc && doc.head) {
    var styleEl = doc.getElementById("wp-custom-design-vibe");
    if (snap.hadStyleTag && snap.iframeCss) {
      if (!styleEl) {
        styleEl = doc.createElement("style");
        styleEl.id = "wp-custom-design-vibe";
        doc.head.appendChild(styleEl);
      }
      styleEl.textContent = snap.iframeCss;
    } else if (styleEl) {
      styleEl.remove();
    }
    acpApplyStyleMatrixAttributesToDoc(doc, acpCurrentDesignState.styleMatrix);
  }
  var editor = document.getElementById("acp-vibe-css-editor");
  if (editor) editor.value = snap.editorValue || "";
  var promptInp = document.getElementById("acp-vibe-prompt-input");
  if (promptInp) promptInp.value = snap.promptValue || "";
  if (doc && Array.isArray(acpCurrentDesignState.navItems)) {
    var els = acpGetIframePrimaryNavElements(doc);
    for (var i = 0; i < acpCurrentDesignState.navItems.length && i < els.length; i++) {
      acpSetNavTriggerLabel(els[i], acpCurrentDesignState.navItems[i].label || "");
    }
  }
  acpSyncColorInputsFromState();
  acpSyncStyleMatrixUI();
  acpRenderNavEditorList();
}

function acpSelectNavStyle(styleKey) {
  acpCurrentDesignState.navStyle = styleKey || "underline";
  acpCurrentDesignState.navTouched = true;
  var btns = document.querySelectorAll("[data-nav-style]");
  for (var i = 0; i < btns.length; i++) {
    btns[i].classList.toggle("is-active", btns[i].getAttribute("data-nav-style") === acpCurrentDesignState.navStyle);
  }
  var css = acpBuildClientSideColorCss();
  acpInjectLiveDesignCss(css);
  var styleNames = {
    underline: "Einzeilig · Feine Unterstreichung",
    pill: "Einzeilig · Dezenter Pill-Akzent",
    minimal: "Einzeilig · Schlicht & Minimal"
  };
  acpShowVibeBanner("Menü-Stil «" + (styleNames[acpCurrentDesignState.navStyle] || styleKey) + "» live im Simulator aktiviert!", false);
}

function acpOpenDesignVibeModal() {
  if (acpIsLightMode()) return;
  var modal = document.getElementById("designVibeModal");
  if (!modal) return;
  var banner = document.getElementById("acp-vibe-status-banner");
  if (banner) banner.style.display = "none";
  acpReadCurrentColorsFromIframe();
  acpReadCurrentNavFromIframe();
  acpSyncStyleMatrixUI();
  acpTakeDesignVibeSnapshot();
  modal.classList.add("is-open");
  modal.style.display = "flex";
  acpUpdateBodyModalClass();
}

function acpCloseDesignVibeModal(skipRollback) {
  var modal = document.getElementById("designVibeModal");
  if (!modal) return;
  if (!skipRollback) {
    acpRestoreDesignVibeSnapshot();
  }
  modal.classList.remove("is-open");
  modal.style.display = "none";
  acpUpdateBodyModalClass();
}

function acpHexToRgba(hexVal, alpha) {
  var norm = acpNormalizeStrictHexJs(hexVal);
  if (!norm) return "";
  var r = parseInt(norm.slice(1, 3), 16);
  var g = parseInt(norm.slice(3, 5), 16);
  var b = parseInt(norm.slice(5, 7), 16);
  var aStr = Number(alpha).toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
  return "rgba(" + r + ", " + g + ", " + b + ", " + aStr + ")";
}

function acpBuildClientSideColorCss() {
  var c = acpCurrentDesignState.colors;
  var m = acpNormalizeStyleMatrix(acpCurrentDesignState.styleMatrix);
  var hasMatrix = acpIsStyleMatrixActive(m);
  var includeColors = Boolean(acpCurrentDesignState.colorsTouched);
  var includeNav = Boolean(acpCurrentDesignState.colorsTouched || acpCurrentDesignState.navTouched);
  var hasVibe = Boolean(acpCurrentDesignState.vibeCssBlock && acpCurrentDesignState.vibeCssBlock.trim());

  if (!hasMatrix && !includeColors && !includeNav && !hasVibe) {
    return "";
  }

  var lines = [];
  if (hasMatrix || (m.archetype && m.archetype !== "original")) {
    lines.push("/* WP_STYLE_MATRIX:" + JSON.stringify(m) + " */");
    var fontImp = acpGetStyleFontImportCss(m.typo);
    if (fontImp) lines.push(fontImp);
  }

  if (includeColors) {
    var applyHeroBg = (!acpCurrentDesignState.hasHeroBgImage || acpCurrentDesignState.heroBgTouched);
    var heroBgRule = "";
    if (applyHeroBg) {
      heroBgRule = acpCurrentDesignState.heroGradient
        ? "background: " + acpCurrentDesignState.heroGradient + " !important; background-color: " + c.heroBg + " !important; "
        : "background: " + c.heroBg + " !important; background-color: " + c.heroBg + " !important; ";
    }
    var customInk = acpNormalizeStrictHexJs(c.primaryInk);
    var customOnLight = acpNormalizeStrictHexJs(c.primaryOnLight);
    var isAutoInk = customInk ? "0" : "1";
    var isAutoOnLight = customOnLight ? "0" : "1";
    var primaryInk = customInk || (c.primary ? acpWcagPrimaryInk(c.primary) : "#ffffff");
    var primaryOnLight = customOnLight || (c.primary ? acpWcagPrimaryOnLight(c.primary, c.bodyBg || "#ffffff") : "#0b1a3b");
    var effOnLight = (c.primary || customOnLight) ? primaryOnLight : "";
    lines.push("/* === 1. FARBTABELLE (HEX & COLOR-PICKER) === */");
    lines.push("/* WP_AUTO_INK:" + isAutoInk + " WP_AUTO_ONLIGHT:" + isAutoOnLight + " */");
    lines.push(":root {");
    if (c.primary) {
      lines.push("  --primary: " + c.primary + " !important;");
      lines.push("  --primary-ink: " + primaryInk + " !important;");
      lines.push("  --primary-on-light: " + primaryOnLight + " !important;");
      lines.push("  --rot: " + c.primary + " !important;");
      lines.push("  --rot-dunkel: " + c.primary + " !important;");
      lines.push("  --accent: " + c.primary + " !important;");
      lines.push("  --brand: " + c.primary + " !important;");
      lines.push("  --gold: " + c.primary + " !important;");
      lines.push("  --gold-dark: " + c.primary + " !important;");
      lines.push("  --crimson: " + c.primary + " !important;");
      lines.push("  --crimson-bright: " + c.primary + " !important;");
      lines.push("  --pink: " + c.primary + " !important;");
      lines.push("  --pink-hover: " + c.primary + " !important;");
    } else {
      if (customInk) lines.push("  --primary-ink: " + primaryInk + " !important;");
      if (customOnLight) lines.push("  --primary-on-light: " + primaryOnLight + " !important;");
    }
    if (effOnLight) {
      var softRgba = acpHexToRgba(effOnLight, 0.08);
      var borderRgba = acpHexToRgba(effOnLight, 0.22);
      if (softRgba) lines.push("  --pink-soft: " + softRgba + " !important;");
      if (borderRgba) lines.push("  --pink-border: " + borderRgba + " !important;");
    }
    if (c.bodyBg) {
      lines.push("  --bg-page: " + c.bodyBg + " !important;");
      lines.push("  --holz-hell: " + c.bodyBg + " !important;");
    }
    var cardIsDarkJs = !!(c.cardBg && acpWcagRelativeLuminance(c.cardBg) < 0.45);
    var bodyIsLightJs = (!c.bodyBg) || (acpWcagRelativeLuminance(c.bodyBg) >= 0.45);
    if (c.cardBg && !(cardIsDarkJs && bodyIsLightJs)) {
      lines.push("  --bg-Warm: " + c.cardBg + " !important;");
      lines.push("  --bg-alt: " + c.cardBg + " !important;");
    }
    lines.push("}");
    if (c.bodyBg) {
      lines.push("body { background-color: " + c.bodyBg + " !important; }");
    }
    var accentTextClasses = [".section-kicker", ".section-eyebrow", ".hero-eyebrow", ".kicker", ".sektion-label", ".hero-badge-val", ".section-subtitle", ".card-tag-badge", ".blog-tag-badge", ".icon-box-pink", ".card-link", ".text-link", ".read-more-link", ".wp-step-indicator"];
    var darkContainers = [".section-dark", ".dark-section", ".cta-band", ".blitz", ".her-card-dark", ".her-card-pink-callout", ".cta-banner-box"];
    if (!c.footerBg || acpWcagRelativeLuminance(c.footerBg) < 0.45) {
      darkContainers.push(".site-footer", "footer");
    }
    if (c.primary) {
      var primaryBtnSelectors = ".btn-cta-gold, .btn-cta-primary, .btn-cta-pink, .btn-desk-cta, .btn-primary, .btn-haupt, .nav-cta, .header-cta, .sticky-cta a, .form-submit, .thumb-btn-pink";
      var primaryHoverSelectors = primaryBtnSelectors.split(",").map(function(s) {
        var t = s.trim();
        return t + ":hover, " + t + ":focus-visible";
      }).join(", ");
      var primaryChildSelectors = primaryBtnSelectors.split(",").map(function(s) {
        var t = s.trim();
        return t + " > span, " + t + " > svg";
      }).join(", ");
      lines.push(primaryBtnSelectors + " { background-color: " + c.primary + " !important; border-color: " + c.primary + " !important; color: var(--primary-ink, " + primaryInk + ") !important; }");
      lines.push(primaryHoverSelectors + " { color: var(--primary-ink, " + primaryInk + ") !important; }");
      lines.push(primaryChildSelectors + " { color: var(--primary-ink, " + primaryInk + ") !important; }");
    }
    if (effOnLight) {
      lines.push(accentTextClasses.join(", ") + " { color: var(--primary-on-light, " + effOnLight + ") !important; }");
      var lightSoft = acpHexToRgba(effOnLight, 0.08);
      var lightBorder = acpHexToRgba(effOnLight, 0.22);
      if (lightSoft && lightBorder) {
        lines.push(".icon-box-pink { background-color: " + lightSoft + " !important; border-color: " + lightBorder + " !important; color: var(--primary-on-light, " + effOnLight + ") !important; }");
      }
      var darkAccentTarget = c.primary || "#ffffff";
      if (c.primary) {
        var darkAccentSelList = [];
        for (var dci = 0; dci < darkContainers.length; dci++) {
          for (var aci = 0; aci < accentTextClasses.length; aci++) {
            darkAccentSelList.push(darkContainers[dci] + " " + accentTextClasses[aci]);
          }
        }
        lines.push(darkAccentSelList.join(", ") + " { color: var(--primary, " + c.primary + ") !important; }");
      }
      var darkSoftBase = acpHexToRgba(darkAccentTarget, 0.14);
      var darkBorderBase = acpHexToRgba(darkAccentTarget, 0.32);
      if (darkSoftBase && darkBorderBase) {
        lines.push(darkContainers.join(", ") + " { --pink-soft: " + darkSoftBase + " !important; --pink-border: " + darkBorderBase + " !important; }");
      }
      var darkIconSelList = [];
      for (var dki = 0; dki < darkContainers.length; dki++) {
        darkIconSelList.push(darkContainers[dki] + " .icon-box-pink");
      }
      lines.push(darkIconSelList.join(", ") + " { background-color: rgba(255, 255, 255, 0.08) !important; border-color: rgba(255, 255, 255, 0.22) !important; color: var(--primary, " + darkAccentTarget + ") !important; }");
      if (!c.cardBg || acpWcagRelativeLuminance(c.cardBg) >= 0.45) {
        var cardItemsJs = ".content-card, .pillar-card, .testimonial-card, .card, .hero-badge-card, .vorteil-karte, .stimme-karte, .bento-card, .her-card, .grund";
        lines.push(":is(.section-dark, .dark-section) :is(" + cardItemsJs + "):not(.split-col-card) :is(" + accentTextClasses.join(", ") + ") { color: var(--primary-on-light, " + effOnLight + ") !important; }");
        if (lightSoft && lightBorder) {
          lines.push(":is(.section-dark, .dark-section) :is(" + cardItemsJs + "):not(.split-col-card) .icon-box-pink { background-color: " + lightSoft + " !important; border-color: " + lightBorder + " !important; color: var(--primary-on-light, " + effOnLight + ") !important; }");
        }
      }
      lines.push(".section-kicker::before { background-color: var(--primary-on-light, " + effOnLight + ") !important; }");
    }
    if (c.primary) {
      var heroAccentSel = ".hero-section .hero-kicker, .hero-wrap .hero-kicker, .page-hero .hero-kicker, .hero-section .section-kicker, .hero-wrap .section-kicker, .page-hero .section-kicker, .hero-title span, .hero h1 em, .hero h1 span";
      var heroIsDark = (!c.heroBg) || (acpWcagRelativeLuminance(c.heroBg) < 0.45);
      var heroAccentVal = heroIsDark ? ("var(--primary, " + c.primary + ")") : ("var(--primary-on-light, " + primaryOnLight + ")");
      lines.push(heroAccentSel + " { color: " + heroAccentVal + " !important; }");
      lines.push(".hero-tag { background-color: " + c.primary + " !important; color: var(--primary-ink, " + primaryInk + ") !important; }");
      lines.push(".card-tag-badge, .blog-tag-badge { background-color: rgba(15, 23, 42, 0.03) !important; border-color: rgba(15, 23, 42, 0.14) !important; }");
      var darkBadgeSelList = [];
      for (var dbi = 0; dbi < darkContainers.length; dbi++) {
        darkBadgeSelList.push(darkContainers[dbi] + " .card-tag-badge");
        darkBadgeSelList.push(darkContainers[dbi] + " .blog-tag-badge");
      }
      lines.push(darkBadgeSelList.join(", ") + " { background-color: rgba(255, 255, 255, 0.08) !important; border-color: rgba(255, 255, 255, 0.18) !important; }");
      lines.push(".hero-badge-card, .contact-direct-item { border-left-color: " + c.primary + " !important; }");
    }
    lines.push(".hero-section, .hero, .page-hero, .hero-wrap, [data-section='hero'] { " + heroBgRule + "color: " + c.heroText + " !important; }");
    lines.push(".hero-section h1, .hero-section .hero-title, .hero-section .hero-lead, .page-hero h1, .page-hero p, .hero-trust-item, .hero-badge-lbl, .hero h1, .hero .hero-sub, .hero p, .hero-wrap h1 { color: " + c.heroText + " !important; }");
    lines.push(".hero-media-caption, .hero-quickbar { background-color: " + c.heroBg + " !important; color: " + c.heroText + " !important; }");
    lines.push(".hero-media-caption * { color: " + c.heroText + " !important; }");
    if (c.cardBg) {
      if (cardIsDarkJs) {
        var darkCardSafeJs = ":is(.content-card, .pillar-card, .testimonial-card, .card, .hero-badge-card, .vorteil-karte, .stimme-karte, .bento-card, .her-card, .grund, .feature-card-box, .more-solutions-card):not(.logo-tile):not(.contact-panel):not(.faq-item):not(.wp-gr-card)";
        var primaryOnDarkJs = c.primary ? acpWcagPrimaryOnDark(c.primary, c.cardBg) : "#ffffff";
        lines.push(darkCardSafeJs + " { background-color: " + c.cardBg + " !important; color: #ffffff !important; border-color: rgba(255, 255, 255, 0.14) !important; }");
        lines.push(darkCardSafeJs + " :is(h1, h2, h3, h4, strong, .card-title, .card-meta-val) { color: #ffffff !important; }");
        lines.push(darkCardSafeJs + " :is(p, li, .card-meta-lbl, .card-sub, .muted) { color: rgba(255, 255, 255, 0.82) !important; }");
        lines.push(darkCardSafeJs + " .card-meta-grid { background-color: rgba(255, 255, 255, 0.06) !important; border-color: rgba(255, 255, 255, 0.16) !important; }");
        lines.push(darkCardSafeJs + " :is(.section-kicker, .section-eyebrow, .hero-eyebrow, .kicker, .sektion-label, .hero-badge-val, .section-subtitle, .card-link, .text-link, .read-more-link, .more-solutions-cta, .wp-step-indicator, a:not(.btn):not(.btn-primary):not(.btn-cta):not(.btn-cta-primary):not(.btn-cta-gold):not(.btn-cta-pink):not(.btn-outline-light):not(.btn-secondary)) { color: " + primaryOnDarkJs + " !important; }");
        lines.push(darkCardSafeJs + " :is(.card-tag-badge, .blog-tag-badge, .icon-box-pink) { background-color: rgba(255, 255, 255, 0.08) !important; border-color: rgba(255, 255, 255, 0.22) !important; color: " + primaryOnDarkJs + " !important; }");
        lines.push(":is(" + darkCardSafeJs + ", .section-dark, .dark-section) .btn-outline-light { color: #ffffff !important; border-color: rgba(255, 255, 255, 0.35) !important; background-color: transparent !important; }");
      } else {
        lines.push(".content-card, .pillar-card, .testimonial-card, .card, .hero-badge-card, .vorteil-karte, .stimme-karte, .bento-card, .her-card, .grund, .feature-card-box, .more-solutions-card { background-color: " + c.cardBg + " !important; }");
      }
    }
    lines.push(".site-footer, footer { background-color: " + c.footerBg + " !important; color: " + c.footerText + " !important; }");
    lines.push(".site-footer .footer-title, .site-footer a, .site-footer p, .site-footer .footer-bottom, .site-footer div, footer p, footer a { color: " + c.footerText + " !important; }");
  }

  if (includeNav) {
    lines.push("");
    var navIframeDoc = null;
    try {
      var navIframe = typeof document !== "undefined" ? document.getElementById("acp-widget-viewport") : null;
      navIframeDoc = navIframe ? (navIframe.contentDocument || (navIframe.contentWindow && navIframe.contentWindow.document)) : null;
    } catch (e) {
      navIframeDoc = null;
    }
    var navPrimaryOnLight = acpNormalizeStrictHexJs(c.primaryOnLight) || acpWcagPrimaryOnLight(c.primary, c.bodyBg || "#ffffff");
    var headerIsLight = acpIsHeaderLightInIframe(navIframeDoc, c.heroBg, c);
    lines.push(acpBuildNavStyleCss(acpCurrentDesignState.navStyle || "underline", c.primary, headerIsLight, navPrimaryOnLight));
  }

  if (hasMatrix) {
    lines.push("");
    lines.push(acpBuildStyleMatrixCss(m));
  }

  if (hasVibe) {
    lines.push("");
    lines.push(acpCurrentDesignState.vibeCssBlock);
  }
  return lines.join("\n").trim();
}

function acpInjectLiveDesignCss(cssString) {
  var iframe = document.getElementById("acp-widget-viewport");
  var doc = iframe ? (iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document)) : null;
  var cleanCss = (cssString || "").trim();
  if (doc && doc.head) {
    var styleEl = doc.getElementById("wp-custom-design-vibe");
    if (cleanCss) {
      if (!styleEl) {
        styleEl = doc.createElement("style");
        styleEl.id = "wp-custom-design-vibe";
        doc.head.appendChild(styleEl);
      }
      styleEl.textContent = cleanCss;
    } else if (styleEl) {
      styleEl.remove();
    }
    acpApplyStyleMatrixAttributesToDoc(doc, acpCurrentDesignState.styleMatrix);
  }
  var editor = document.getElementById("acp-vibe-css-editor");
  if (editor) editor.value = cleanCss;
  if (typeof acpScanAndRenderSections === "function") {
    var secModal = document.getElementById("acp-sections-modal");
    if (secModal && secModal.classList.contains("is-open")) {
      acpScanAndRenderSections();
    }
  }
}

function acpResetAutoColor(key) {
  if (!key) return;
  acpCurrentDesignState.colorsTouched = true;
  acpCurrentDesignState.colors[key] = "";
  acpSyncColorInputsFromState();
  var css = acpBuildClientSideColorCss();
  acpInjectLiveDesignCss(css);
}

function acpOnColorInput(key, val) {
  if (!val) return;
  var clean = acpNormalizeStrictHexJs(val);
  if (!clean) return;
  acpCurrentDesignState.colorsTouched = true;
  acpCurrentDesignState.colors[key] = clean;
  if (key === "heroBg") {
    acpCurrentDesignState.heroGradient = "";
    acpCurrentDesignState.heroBgTouched = true;
  }
  if (key === "primary" || key === "bodyBg" || key === "primaryInk" || key === "primaryOnLight") {
    acpSyncColorInputsFromState();
  } else {
    var hexInp = document.getElementById("acp-col-hex-" + key);
    if (hexInp) hexInp.value = clean;
  }
  var css = acpBuildClientSideColorCss();
  acpInjectLiveDesignCss(css);
}

function acpOnHexInput(key, val) {
  if (!val) return;
  var clean = acpNormalizeStrictHexJs(val);
  if (clean) {
    acpCurrentDesignState.colorsTouched = true;
    acpCurrentDesignState.colors[key] = clean;
    if (key === "heroBg") {
      acpCurrentDesignState.heroGradient = "";
      acpCurrentDesignState.heroBgTouched = true;
    }
    if (key === "primary" || key === "bodyBg" || key === "primaryInk" || key === "primaryOnLight") {
      acpSyncColorInputsFromState(key);
    } else {
      var picker = document.getElementById("acp-col-picker-" + key);
      if (picker) picker.value = clean;
    }
    var css = acpBuildClientSideColorCss();
    acpInjectLiveDesignCss(css);
  }
}

function acpOnHexBlur(key) {
  acpSyncColorInputsFromState();
}

function acpSwitchHeroBrightness(mode) {
  acpCurrentDesignState.colorsTouched = true;
  acpCurrentDesignState.heroBgTouched = true;
  var btnLight = document.getElementById("acp-btn-hero-light");
  var btnDark = document.getElementById("acp-btn-hero-dark");
  if (mode === "light") {
    acpCurrentDesignState.colors.heroBg = "#fdf8f5";
    acpCurrentDesignState.colors.heroText = "#2b161e";
    acpCurrentDesignState.heroGradient = "linear-gradient(135deg, #fdf8f5 0%, #f7ebe8 55%, #f3e2dd 100%)";
    if (btnLight) btnLight.classList.add("is-active");
    if (btnDark) btnDark.classList.remove("is-active");
    acpShowVibeBanner("Startbühne (Hero) auf «Hell & Freundlich» mit dunkler Kontrast-Schrift (#2b161e) umgestellt.", false);
  } else {
    acpCurrentDesignState.colors.heroBg = "#18232c";
    acpCurrentDesignState.colors.heroText = "#ffffff";
    acpCurrentDesignState.heroGradient = "linear-gradient(135deg, #18232c 0%, #0f172a 100%)";
    if (btnDark) btnDark.classList.add("is-active");
    if (btnLight) btnLight.classList.remove("is-active");
    acpShowVibeBanner("Startbühne (Hero) auf «Dunkel & Kontrast» mit weisser Schrift (#ffffff) umgestellt.", false);
  }
  acpSyncColorInputsFromState();
  var css = acpBuildClientSideColorCss();
  acpInjectLiveDesignCss(css);
}

function acpApplyDesignPreset(presetKey) {
  var preset = ACP_DESIGN_PRESETS[presetKey];
  if (!preset) return;
  acpCurrentDesignState.colorsTouched = true;
  acpCurrentDesignState.heroBgTouched = true;
  acpCurrentDesignState.preset = preset.label;
  acpCurrentDesignState.heroGradient = preset.heroGradient || "";
  acpCurrentDesignState.colors.primaryInk = "";
  acpCurrentDesignState.colors.primaryOnLight = "";
  var keys = ["primary", "heroBg", "heroText", "bodyBg", "cardBg", "footerBg", "footerText"];
  for (var i = 0; i < keys.length; i++) {
    var k = keys[i];
    if (preset.colors[k]) acpCurrentDesignState.colors[k] = preset.colors[k];
  }
  acpSyncColorInputsFromState();

  var cards = document.querySelectorAll(".acp-vibe-preset-card");
  for (var j = 0; j < cards.length; j++) {
    cards[j].classList.toggle("is-active", cards[j].getAttribute("data-preset") === presetKey);
  }

  var css = acpBuildClientSideColorCss();
  acpInjectLiveDesignCss(css);
  acpShowVibeBanner("Stil-Vorlage «" + preset.label + "» live im Simulator aktiviert!", false);
}

function acpInsertVibeChip(text) {
  var inp = document.getElementById("acp-vibe-prompt-input");
  if (!inp) return;
  inp.value = text;
  acpRunVibeCssTest();
}

function acpOnManualCssEdit(cssVal) {
  acpInjectLiveDesignCss(cssVal);
}

function acpRunVibeCssTest() {
  var inp = document.getElementById("acp-vibe-prompt-input");
  var promptText = inp ? inp.value.trim() : "";
  if (!promptText) {
    acpShowVibeBanner("Bitte gib zuerst einen Design-Wunsch ein oder klicke auf einen der 5 Schnell-Befehle.", true);
    return;
  }

  var btn = document.getElementById("acp-btn-test-vibe-css");
  var lbl = document.getElementById("acp-btn-test-vibe-css-lbl");
  if (btn) btn.disabled = true;
  if (lbl) lbl.textContent = "KI übersetzt Wunsch in CSS...";

  var clientSlug = acpResolveActiveClientSlug();
  if (!clientSlug) { if (btn) btn.disabled = false; if (lbl) lbl.textContent = "KI-Design-Wunsch jetzt live testen"; acpShowVibeBanner("Mandanten-Kennung ungültig – Design-Test blockiert.", true); return; }

  fetch("/api/publish-career/cockpit/vibe-css", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client: clientSlug,
      prompt: promptText,
      colors: acpCurrentDesignState.colors
    })
  })
    .then(function(res) { return res.json(); })
    .then(function(data) {
      if (data && data.ok && data.css) {
        acpInjectLiveDesignCss(data.css);
        var detailsEl = document.getElementById("acp-vibe-css-details");
        if (detailsEl) detailsEl.open = true;
        acpShowVibeBanner("Live-Vorschau aktualisiert: " + (data.explanation || "CSS erfolgreich im Simulator angewendet!"), false);
      } else {
        throw new Error((data && data.error) || "Unbekannter Fehler");
      }
    })
    .catch(function(err) {
      var fallbackCss = acpBuildClientSideColorCss();
      acpInjectLiveDesignCss(fallbackCss);
      acpShowVibeBanner("Lokale CSS-Engine im Simulator angewendet (" + err.message + ").", false);
    })
    .finally(function() {
      if (btn) btn.disabled = false;
      if (lbl) lbl.textContent = "KI-Design-Wunsch jetzt live testen";
    });
}

function acpResetDesignVibe() {
  acpCurrentDesignState.vibeCssBlock = "";
  acpCurrentDesignState.heroGradient = "";
  acpCurrentDesignState.preset = "";
  acpCurrentDesignState.heroBgTouched = false;
  acpCurrentDesignState.colorsTouched = false;
  acpCurrentDesignState.navTouched = false;
  acpCurrentDesignState.colors.primaryInk = "";
  acpCurrentDesignState.colors.primaryOnLight = "";
  acpCurrentDesignState.styleMatrix = acpDefaultStyleMatrix();
  var inp = document.getElementById("acp-vibe-prompt-input");
  if (inp) inp.value = "";
  var editor = document.getElementById("acp-vibe-css-editor");
  if (editor) editor.value = "";

  var iframe = document.getElementById("acp-widget-viewport");
  var doc = iframe ? (iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document)) : null;
  if (doc) {
    var existing = doc.getElementById("wp-custom-design-vibe");
    if (existing) existing.remove();
    acpApplyStyleMatrixAttributesToDoc(doc, acpCurrentDesignState.styleMatrix);
  }
  acpReadCurrentColorsFromIframe();
  acpUpdatePrimaryContrastBadge(acpCurrentDesignState.colors.primary);
  acpSyncStyleMatrixUI();
  acpShowVibeBanner("Alle temporären Design-, Stil-Matrix- & Farb-Änderungen im Simulator zurückgesetzt.", false);
}

function acpSaveDesignVibe() {
  var editor = document.getElementById("acp-vibe-css-editor");
  var cssToSave = (editor && editor.value.trim()) ? editor.value.trim() : acpBuildClientSideColorCss();
  var promptInp = document.getElementById("acp-vibe-prompt-input");
  var vibePrompt = promptInp ? promptInp.value.trim() : "";

  var clientSlug = acpResolveActiveClientSlug();
  if (!clientSlug) { acpShowVibeBanner("Mandanten-Kennung ungültig – Design-Speicherung blockiert.", true); return; }

  var btnTop = document.getElementById("acp-btn-save-design-top");
  var btnBot = document.getElementById("acp-btn-save-design-bottom");
  var lblBot = document.getElementById("acp-btn-save-design-bottom-lbl");
  if (btnTop) btnTop.disabled = true;
  if (btnBot) btnBot.disabled = true;
  if (lblBot) lblBot.textContent = "Speichere auf allen Seiten...";

  fetch("/api/publish-career/cockpit/save-design", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client: clientSlug,
      css: cssToSave,
      colors: acpCurrentDesignState.colors,
      preset: acpCurrentDesignState.preset,
      vibe_prompt: vibePrompt,
      nav_style: acpCurrentDesignState.navStyle || "underline",
      nav_items: acpCurrentDesignState.navItems || [],
      style_matrix: acpCurrentDesignState.styleMatrix || acpDefaultStyleMatrix()
    })
  })
    .then(function(res) { return res.json(); })
    .then(function(data) {
      if (data && data.ok) {
        acpTakeDesignVibeSnapshot();
        acpShowVibeBanner(data.message || "Design & Farben dauerhaft auf allen Seiten gespeichert!", false);
        if (typeof acpLog === "function") {
          acpLog("success", "Design & Farben dauerhaft gespeichert", "Aktualisierte Seiten: " + (data.updated_count || 0));
        }
      } else {
        throw new Error((data && data.error) || "Speichern fehlgeschlagen");
      }
    })
    .catch(function(err) {
      acpShowVibeBanner("Fehler beim dauerhaften Speichern: " + err.message, true);
    })
    .finally(function() {
      if (btnTop) btnTop.disabled = false;
      if (btnBot) btnBot.disabled = false;
      if (lblBot) lblBot.textContent = "Design & Farben dauerhaft speichern";
    });
}

var acpVibeSpeechRec = null;
function acpToggleVibeDictation() {
  var btn = document.getElementById("acp-btn-vibe-dictate");
  var lbl = document.getElementById("acp-btn-vibe-dictate-lbl");
  var inp = document.getElementById("acp-vibe-prompt-input");
  var SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    acpShowVibeBanner("Spracherkennung wird in diesem Browser nicht direkt unterstützt. Bitte tippe deinen Wunsch ins Textfeld ein.", true);
    return;
  }
  if (acpVibeSpeechRec) {
    try { acpVibeSpeechRec.stop(); } catch (e) {}
    acpVibeSpeechRec = null;
    if (btn) btn.classList.remove("is-recording");
    if (lbl) lbl.textContent = "Wunsch per Mikrofon einsprechen";
    return;
  }
  acpVibeSpeechRec = new SpeechRecognition();
  acpVibeSpeechRec.lang = "de-CH";
  acpVibeSpeechRec.continuous = false;
  acpVibeSpeechRec.interimResults = false;
  if (btn) btn.classList.add("is-recording");
  if (lbl) lbl.textContent = "Höre zu... (Jetzt sprechen)";

  acpVibeSpeechRec.onresult = function(event) {
    var transcript = "";
    for (var i = event.resultIndex; i < event.results.length; i++) {
      transcript += event.results[i][0].transcript;
    }
    if (inp && transcript) {
      inp.value = (inp.value ? inp.value + " " : "") + transcript.replace(/\u00df/g, "ss").trim();
    }
  };
  acpVibeSpeechRec.onend = function() {
    acpVibeSpeechRec = null;
    if (btn) btn.classList.remove("is-recording");
    if (lbl) lbl.textContent = "Wunsch per Mikrofon einsprechen";
  };
  acpVibeSpeechRec.onerror = function() {
    acpVibeSpeechRec = null;
    if (btn) btn.classList.remove("is-recording");
    if (lbl) lbl.textContent = "Wunsch per Mikrofon einsprechen";
  };
  acpVibeSpeechRec.start();
}

/* FASTSITE SAISON-SEKTIONEN & AKTIONS-STOERER ENGINE (v2.0 - 3-Knopf-Entwurf) */
var acpStoererState = {
  active: false,
  hasStoererDom: true,
  style: "seal",
  theme: "brand",
  host_section: "",
  line1: "AKTUELLER HINWEIS",
  line2: "Ihr Aktions-Titel",
  line3: "Mehr erfahren ↓",
  target: "",
  visible_from: "",
  visible_until: "",
  sections: []
};
var acpStoererDatesDrawerOpen = false;

var acpStoererModalSnapshot = null;
var acpStoererLiveSnapshot = null;
var acpStoererSavedDraft = null;
var acpStoererSaving = false;
var acpStoererDraftSaving = false;
var acpStoererDraftDeleting = false;
var acpStoererDraftLoading = false;
var acpStoererDraftLoadError = false;
var acpStoererUserEditedSinceOpen = false;
var acpStoererPausedForPeek = false;
var acpStoererPanelExpanded = false;
var acpStoererJustPublishedAtCh = "";
var acpStoererApiMessage = "";
var acpStoererApiIsError = false;
var acpStoererReqGen = 0;
var acpStoererActiveSaveGen = 0;
var acpStoererActiveDraftGen = 0;
var acpStoererActiveDiscardGen = 0;
var acpStoererActiveLoadGen = 0;
var acpStoererDraftAbortCtrl = null;
var acpStoererMutateAbortCtrl = null;
var acpStoererHydrateTimer = null;

function acpGetIframeDoc() {
  var iframe = document.getElementById("acp-widget-viewport");
  if (!iframe) return null;
  try {
    return iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document);
  } catch (e) {
    return null;
  }
}

function acpIsStoererMutating() {
  return Boolean(acpStoererSaving || acpStoererDraftSaving || acpStoererDraftDeleting || acpSectionReordering);
}

function acpLocalTodayIsoJs() {
  var now = new Date();
  var y = now.getFullYear();
  var m = String(now.getMonth() + 1).padStart(2, "0");
  var d = String(now.getDate()).padStart(2, "0");
  return y + "-" + m + "-" + d;
}

function acpGetSectionDateStatus(sec) {
  if (!sec) return "active";
  var today = acpLocalTodayIsoJs();
  var vf = String(sec.visible_from || "").trim();
  var vu = String(sec.visible_until || "").trim();
  if (vf && today < vf) return "before";
  if (vu && today > vu) return "expired";
  return "active";
}

function acpGetStoererDateStatus() {
  var today = acpLocalTodayIsoJs();
  var vf = String(acpStoererState.visible_from || "").trim();
  var vu = String(acpStoererState.visible_until || "").trim();
  if (vf && today < vf) return "before";
  if (vu && today > vu) return "expired";
  return "active";
}

function acpIsTargetSectionHidden(targetVal) {
  var t = String(targetVal || "").trim();
  if (!t || t.charAt(0) !== "#") return false;
  var secId = t.slice(1);
  var sec = (acpStoererState.sections || []).find(function(s) { return s.id === secId; });
  if (!sec) return false;
  return Boolean(sec.hidden || acpGetSectionDateStatus(sec) !== "active");
}

function acpFirstVisibleSectionId() {
  var secs = acpStoererState.sections || [];
  var vis = secs.find(function(s) { return !s.hidden && acpGetSectionDateStatus(s) === "active"; });
  if (vis) return vis.id;
  return secs.length > 0 ? secs[0].id : "";
}

function acpSerializeStoererComparable(st) {
  if (!st) return "";
  var secs = Array.isArray(st.sections)
    ? st.sections.map(function(s) {
        return {
          id: String(s.id || ""),
          hidden: Boolean(s.hidden),
          visible_from: String(s.visible_from || ""),
          visible_until: String(s.visible_until || "")
        };
      }).sort(function(a, b) {
        return a.id < b.id ? -1 : (a.id > b.id ? 1 : 0);
      })
    : [];
  var stStyle = String(st.style || "seal");
  return JSON.stringify({
    sections: secs,
    hasStoererDom: true,
    stoerer: {
      active: Boolean(st.active),
      style: stStyle,
      theme: String(st.theme || "brand"),
      host_section: stStyle === "bar" ? "" : String(st.host_section || ""),
      line1: String(st.line1 || "").replace(/\u00df/g, "ss").trim(),
      line2: String(st.line2 || "").replace(/\u00df/g, "ss").trim(),
      line3: String(st.line3 || "").replace(/\u00df/g, "ss").trim(),
      target: String(st.target || "").trim(),
      visible_from: String(st.visible_from || "").trim(),
      visible_until: String(st.visible_until || "").trim()
    }
  });
}

function acpNormalizeDraftOrder(orderArr, committedOrder) {
  if (!Array.isArray(orderArr) || !Array.isArray(committedOrder) || orderArr.length === 0) return null;
  if (orderArr.length !== committedOrder.length) return null;
  var allowed = {};
  for (var i = 0; i < committedOrder.length; i++) allowed[committedOrder[i]] = true;
  var seen = {};
  var out = [];
  for (var j = 0; j < orderArr.length; j++) {
    var id = String(orderArr[j] || "").trim();
    if (!id || !allowed[id] || seen[id]) return null;
    seen[id] = true;
    out.push(id);
  }
  if (typeof acpMovableGroupById === "object" && acpMovableGroupById) {
    for (var k = 0; k < out.length; k++) {
      var origG = acpMovableGroupById[committedOrder[k]];
      var newG = acpMovableGroupById[out[k]];
      if (origG !== undefined && newG !== undefined && origG !== newG) return null;
    }
  }
  return out;
}

function acpIsOrderDiffFromLive() {
  if (acpIsLightMode()) return false;
  if (!Array.isArray(acpPendingSectionOrder) || acpPendingSectionOrder.length === 0) return false;
  if (!Array.isArray(acpCommittedMovableOrder) || acpPendingSectionOrder.length !== acpCommittedMovableOrder.length) return false;
  for (var i = 0; i < acpPendingSectionOrder.length; i++) {
    if (acpPendingSectionOrder[i] !== acpCommittedMovableOrder[i]) return true;
  }
  return false;
}

function acpIsStoererDiffFromLive() {
  if (!acpStoererLiveSnapshot) return false;
  return acpSerializeStoererComparable(acpStoererState) !== acpSerializeStoererComparable(acpStoererLiveSnapshot);
}

function acpIsAnySectionsDiffFromLive() {
  return Boolean(acpIsStoererDiffFromLive() || acpIsOrderDiffFromLive());
}

function acpIsStoererDraftSavedClean() {
  if (!acpStoererSavedDraft || !acpStoererSavedDraft.state) return false;
  return acpSerializeStoererComparable(acpStoererState) === acpSerializeStoererComparable(acpStoererSavedDraft.state);
}

function acpIsSectionsDraftSavedClean() {
  if (!acpStoererSavedDraft || !acpStoererSavedDraft.state) return false;
  var stoererMatch = acpSerializeStoererComparable(acpStoererState) === acpSerializeStoererComparable(acpStoererSavedDraft.state);
  var curOrderKey = acpIsOrderDiffFromLive() ? JSON.stringify(acpPendingSectionOrder) : "";
  var savedOrderArr = Array.isArray(acpStoererSavedDraft.order) ? acpStoererSavedDraft.order : null;
  var savedOrderKey = (savedOrderArr && JSON.stringify(savedOrderArr) !== JSON.stringify(acpCommittedMovableOrder)) ? JSON.stringify(savedOrderArr) : "";
  return Boolean(stoererMatch && curOrderKey === savedOrderKey);
}

function acpHasUnsavedStoererChanges() {
  return Boolean(acpIsStoererDiffFromLive() && !acpIsStoererDraftSavedClean());
}

function acpHasUnsavedSectionsChanges() {
  return Boolean(acpIsAnySectionsDiffFromLive() && !acpIsSectionsDraftSavedClean());
}

function acpBuildSectionsChangeSummaryLabel() {
  var dOrd = acpIsOrderDiffFromLive();
  var dSt = acpIsStoererDiffFromLive();
  if (dOrd && dSt) return "Reihenfolge & Sichtbarkeit geändert";
  if (dOrd) return "Reihenfolge geändert";
  return "Sichtbarkeit / Highlighter geändert";
}

function acpConfirmDiscardPendingSectionsChanges(actionLabel) {
  if (!acpHasUnsavedSectionsChanges()) return true;
  if (acpIsStoererMutating()) {
    acpShowToast("<strong>Bitte kurz warten:</strong> Eine Speicherung im Sektions-Fenster läuft noch.", 3500);
    return false;
  }
  var ok = window.confirm(
    acpBuildSectionsChangeSummaryLabel() + " – ungesicherte Änderungen verwerfen und " +
    (actionLabel || "fortfahren") + "?"
  );
  if (ok) {
    acpRestoreStoererSnapshot();
    acpPendingSectionOrder = null;
    if (typeof acpResetPendingSectionOrder === "function") acpResetPendingSectionOrder();
    acpStoererUserEditedSinceOpen = false;
    acpStoererPausedForPeek = false;
    if (typeof acpScanAndRenderSections === "function") acpScanAndRenderSections({ forceReset: true });
  }
  return ok;
}

function acpConfirmDiscardPendingStoerer(actionLabel) {
  return acpConfirmDiscardPendingSectionsChanges(actionLabel);
}

function acpScanSeasonalAndStoererState() {
  var doc = acpGetIframeDoc();
  if (!doc) return;

  var secs = [];
  var nodes = doc.querySelectorAll("section[id], section[data-section]");
  var seen = [];
  for (var i = 0; i < nodes.length; i++) {
    var el = nodes[i];
    if (seen.indexOf(el) !== -1) continue;
    seen.push(el);
    var secId = el.getAttribute("id") || el.getAttribute("data-section");
    if (!secId) continue;
    if (!el.getAttribute("id")) el.setAttribute("id", secId);
    var isSeasonal = el.getAttribute("data-wp-seasonal") === "true";
    var isHidden = el.getAttribute("data-wp-hidden") === "true";
    var visFrom = el.getAttribute("data-wp-visible-from") || "";
    var visUntil = el.getAttribute("data-wp-visible-until") || "";
    var customTitle = el.getAttribute("data-wp-title") || "";
    var hEl = el.querySelector("h1, h2, h3, .section-title");
    var title = customTitle || (hEl ? hEl.textContent.trim() : ("Abschnitt " + secId));
    secs.push({
      id: secId,
      title: title,
      seasonal: isSeasonal,
      hidden: isHidden,
      visible_from: visFrom,
      visible_until: visUntil
    });
  }

  acpStoererState.sections = secs;
  acpStoererState.hasStoererDom = true;
  var firstVisibleSec = secs.find(function(s) { return !s.hidden && acpGetSectionDateStatus(s) === "active"; }) || (secs.length > 0 ? secs[0] : null);
  var defaultHostId = firstVisibleSec ? firstVisibleSec.id : "";

  var stEl = doc.querySelector("[data-wp-stoerer]");
  if (stEl) {
    acpStoererState.active = stEl.getAttribute("data-wp-stoerer-active") !== "false";
    acpStoererState.style = stEl.getAttribute("data-wp-stoerer") || "seal";
    acpStoererState.theme = stEl.getAttribute("data-wp-stoerer-theme") || "brand";
    acpStoererState.target = stEl.getAttribute("data-wp-stoerer-target") || stEl.getAttribute("href") || "";
    acpStoererState.visible_from = stEl.getAttribute("data-wp-visible-from") || "";
    acpStoererState.visible_until = stEl.getAttribute("data-wp-visible-until") || "";
    var parentSec = stEl.closest ? stEl.closest("section") : null;
    var domHost = stEl.getAttribute("data-wp-stoerer-host") || (parentSec ? (parentSec.getAttribute("id") || parentSec.getAttribute("data-section") || "") : "");
    acpStoererState.host_section = acpStoererState.style === "bar" ? "" : (domHost || defaultHostId);
    var l1 = stEl.querySelector('[data-wp-stoerer-line="1"], .wp-stoerer-line1');
    var l2 = stEl.querySelector('[data-wp-stoerer-line="2"], .wp-stoerer-line2');
    var l3 = stEl.querySelector('[data-wp-stoerer-line="3"], .wp-stoerer-line3');
    if (l1) acpStoererState.line1 = l1.textContent.trim();
    if (l2) acpStoererState.line2 = l2.textContent.trim();
    if (l3) acpStoererState.line3 = l3.textContent.trim();
  } else {
    acpStoererState.active = false;
    acpStoererState.style = "seal";
    acpStoererState.theme = "brand";
    acpStoererState.host_section = defaultHostId;
    acpStoererState.line1 = "AKTUELLER HINWEIS";
    acpStoererState.line2 = "Ihr Aktions-Titel";
    acpStoererState.line3 = "Mehr erfahren ↓";
    acpStoererState.target = (defaultHostId ? ("#" + defaultHostId) : "");
    acpStoererState.visible_from = "";
    acpStoererState.visible_until = "";
  }
}

function acpTakeStoererSnapshot() {
  acpStoererLiveSnapshot = JSON.parse(JSON.stringify(acpStoererState));
  acpStoererModalSnapshot = acpStoererLiveSnapshot;
}

function acpRestoreStoererSnapshot() {
  var snap = acpStoererLiveSnapshot || acpStoererModalSnapshot;
  if (!snap) return;
  acpStoererState = JSON.parse(JSON.stringify(snap));
  acpApplyStoererStateToIframe();
  acpRenderStoererModal(true);
}

function acpMergeStoererDraftIntoState(baseState, draftObj) {
  var merged = JSON.parse(JSON.stringify(baseState));
  if (!draftObj) return merged;
  if (Array.isArray(draftObj.sections)) {
    var byId = {};
    draftObj.sections.forEach(function(ds) {
      if (ds && ds.id) byId[String(ds.id)] = ds;
    });
    merged.sections.forEach(function(sec) {
      var ds = byId[String(sec.id)];
      if (ds) {
        sec.hidden = Boolean(ds.hidden);
        sec.visible_from = String(ds.visible_from || "");
        sec.visible_until = String(ds.visible_until || "");
      }
    });
  }
  if (draftObj.stoerer && typeof draftObj.stoerer === "object") {
    merged.active = Boolean(draftObj.stoerer.active);
    merged.style = String(draftObj.stoerer.style || "seal");
    merged.theme = String(draftObj.stoerer.theme || "brand");
    merged.host_section = merged.style === "bar" ? "" : String(draftObj.stoerer.host_section != null ? draftObj.stoerer.host_section : merged.host_section);
    merged.line1 = String(draftObj.stoerer.line1 != null ? draftObj.stoerer.line1 : merged.line1);
    merged.line2 = String(draftObj.stoerer.line2 != null ? draftObj.stoerer.line2 : merged.line2);
    merged.line3 = String(draftObj.stoerer.line3 != null ? draftObj.stoerer.line3 : merged.line3);
    merged.target = String(draftObj.stoerer.target != null ? draftObj.stoerer.target : merged.target);
    merged.visible_from = String(draftObj.stoerer.visible_from != null ? draftObj.stoerer.visible_from : (merged.visible_from || ""));
    merged.visible_until = String(draftObj.stoerer.visible_until != null ? draftObj.stoerer.visible_until : (merged.visible_until || ""));
  }
  return merged;
}

function acpToggleStoererAccordion(forceExpand) {
  var acc = document.getElementById("acp-stoerer-accordion");
  var btn = document.getElementById("acp-stoerer-expand-btn");
  var lbl = document.getElementById("acp-stoerer-expand-lbl");
  if (typeof forceExpand === "boolean") {
    acpStoererPanelExpanded = forceExpand;
  } else {
    acpStoererPanelExpanded = !acpStoererPanelExpanded;
  }
  if (acc) acc.classList.toggle("is-expanded", acpStoererPanelExpanded);
  if (btn) btn.setAttribute("aria-expanded", acpStoererPanelExpanded ? "true" : "false");
  if (lbl) lbl.textContent = acpStoererPanelExpanded ? "Zuklappen" : "Bearbeiten";
}

function acpUpdateStoererHeaderStatus() {
  var badgeEl = document.getElementById("acp-stoerer-header-badge");
  var pillEl = document.getElementById("acp-stoerer-header-pill");
  var statusEl = document.getElementById("acp-stoerer-save-status");
  var saveBtn = document.getElementById("acp-btn-save-stoerer");
  var saveLbl = document.getElementById("acp-btn-save-stoerer-lbl");
  var saveSub = document.getElementById("acp-btn-save-stoerer-sub");
  var draftBtn = document.getElementById("acp-btn-draft-stoerer");
  var draftLbl = document.getElementById("acp-btn-draft-stoerer-lbl");
  var discardBtn = document.getElementById("acp-btn-discard-stoerer");
  var discardSub = document.getElementById("acp-btn-discard-stoerer-sub");
  var closeBtn = document.getElementById("acp-btn-close-sections");

  var hasUnsavedInline = (typeof acpDirtySections !== "undefined" && acpDirtySections.size > 0 && !acpDraftSavedClean);
  var isMutating = acpIsStoererMutating();
  var diffFromLive = acpIsAnySectionsDiffFromLive();
  var draftSavedClean = acpIsSectionsDraftSavedClean();
  var hasServerDraft = Boolean(acpStoererSavedDraft && acpStoererSavedDraft.state);
  var pubText = (typeof acpLastPublishedCh !== "undefined" && acpLastPublishedCh) ? acpLastPublishedCh : "";

  function setBadgeState(cls, pillText) {
    if (badgeEl) {
      badgeEl.classList.remove("is-online", "is-draft", "is-published");
      badgeEl.classList.add(cls);
    }
    if (pillEl) pillEl.textContent = pillText;
  }

  function setBtnIdle(btn, idle) {
    if (!btn) return;
    btn.classList.toggle("is-idle", Boolean(idle));
    btn.disabled = Boolean(idle || isMutating || hasUnsavedInline || acpStoererDraftLoading);
  }

  if (closeBtn) {
    closeBtn.disabled = Boolean(isMutating);
  }

  if (acpStoererDraftLoading && !isMutating) {
    setBadgeState("is-draft", "LADE ENTWURF");
    if (statusEl) {
      statusEl.style.color = "#94a3b8";
      statusEl.textContent = "Prüfe gespeicherten Server-Entwurf...";
    }
    [saveBtn, draftBtn, discardBtn].forEach(function(b) {
      if (!b) return;
      b.classList.remove("is-busy");
      b.classList.add("is-idle");
      b.disabled = true;
    });
    return;
  }

  if (hasUnsavedInline) {
    setBadgeState("is-draft", "DIREKT-EDITOR OFFEN");
    if (statusEl) {
      statusEl.style.color = "#fde68a";
      statusEl.textContent = "Achtung: Oben im Direkt-Editor sind noch ungesicherte Änderungen offen. Bitte zuerst dort speichern oder verwerfen.";
    }
    [saveBtn, draftBtn, discardBtn].forEach(function(b) {
      if (!b) return;
      b.classList.remove("is-busy");
      b.classList.add("is-idle");
      b.disabled = true;
    });
    return;
  }

  if (isMutating) {
    setBadgeState("is-draft", (acpStoererSaving || acpSectionReordering) ? "WIRD ONLINE GESTELLT" : (acpStoererDraftSaving ? "ENTWURF SPEICHERN" : "WIRD VERWORFEN"));
    [saveBtn, draftBtn, discardBtn].forEach(function(b) {
      if (!b) return;
      b.classList.remove("is-idle");
      b.classList.add("is-busy");
      b.disabled = true;
    });
    if (saveLbl) saveLbl.textContent = (acpStoererSaving || acpSectionReordering) ? "Wird online gestellt..." : "Online stellen";
    if (saveSub) saveSub.textContent = (acpStoererSaving || acpSectionReordering) ? "Bitte kurz warten" : "In ca. 30 Sek. öffentlich sichtbar";
    if (draftLbl) draftLbl.textContent = acpStoererDraftSaving ? "Speichere Entwurf..." : "Als Entwurf speichern";
    if (statusEl) {
      statusEl.style.color = "#94a3b8";
      statusEl.textContent = acpStoererSaving
        ? "Änderungen werden auf die Website übertragen..."
        : (acpStoererDraftSaving ? "Entwurf wird privat auf dem Server gesichert..." : "Entwurf wird verworfen und Live-Stand wiederhergestellt...");
    }
    return;
  }

  [saveBtn, draftBtn, discardBtn].forEach(function(b) {
    if (b) b.classList.remove("is-busy");
  });
  if (saveLbl) saveLbl.textContent = "Online stellen";
  if (saveSub) saveSub.textContent = "In ca. 30 Sek. öffentlich sichtbar";
  if (draftLbl) draftLbl.textContent = "Als Entwurf speichern";
  if (discardSub) discardSub.textContent = "Zurück zur aktuellen Live-Seite";

  if (acpStoererDraftLoadError && !diffFromLive) {
    setBadgeState("is-draft", "STATUS UNKLAR");
    if (statusEl) {
      statusEl.style.color = "#fca5a5";
      statusEl.textContent = acpStoererApiMessage || "Entwurfs-Status konnte nicht vom Server geladen werden – bitte kurz neu laden.";
    }
    setBtnIdle(saveBtn, true);
    setBtnIdle(draftBtn, true);
    setBtnIdle(discardBtn, true);
    return;
  }

  if (diffFromLive && !draftSavedClean) {
    setBadgeState("is-draft", "ENTWURF · UNGESPEICHERT");
    if (statusEl) {
      statusEl.style.color = acpStoererApiIsError ? "#fca5a5" : "#fcd34d";
      statusEl.textContent = acpStoererApiMessage || (acpBuildSectionsChangeSummaryLabel() + " · Noch nicht gespeichert & noch nicht öffentlich.");
    }
    setBtnIdle(saveBtn, false);
    setBtnIdle(draftBtn, false);
    setBtnIdle(discardBtn, false);
    return;
  }

  if ((diffFromLive && draftSavedClean) || hasServerDraft) {
    var savedAtCh = (acpStoererSavedDraft && acpStoererSavedDraft.saved_at_ch) ? acpStoererSavedDraft.saved_at_ch : "kürzlich";
    setBadgeState("is-draft", "ENTWURF GESPEICHERT");
    if (statusEl) {
      statusEl.style.color = acpStoererApiIsError ? "#fca5a5" : "#93c5fd";
      statusEl.textContent = acpStoererApiMessage || ("Entwurf gesichert (" + savedAtCh + ") – noch nicht öffentlich.");
    }
    setBtnIdle(saveBtn, false);
    setBtnIdle(draftBtn, true);
    setBtnIdle(discardBtn, false);
    return;
  }

  if (acpStoererJustPublishedAtCh) {
    setBadgeState("is-published", "ONLINE GESTELLT");
    if (statusEl) {
      statusEl.style.color = "#a7f3d0";
      statusEl.textContent = acpStoererApiMessage || (acpStoererJustPublishedAtCh + " · In ca. 30 Sek. öffentlich sichtbar.");
    }
  } else {
    setBadgeState("is-online", "ÖFFENTLICH ONLINE");
    if (statusEl) {
      statusEl.style.color = acpStoererApiIsError ? "#fca5a5" : "#94a3b8";
      if (acpStoererApiMessage) {
        statusEl.textContent = acpStoererApiMessage;
      } else if (acpStoererDraftLoading) {
        statusEl.textContent = "Prüfe gespeicherten Server-Entwurf...";
      } else {
        var standLead = pubText ? ("Live-Seite vom " + pubText + " · ") : "";
        statusEl.textContent = standLead + "Änderungen hier werden erst nach Klick auf «Online stellen» öffentlich.";
      }
    }
  }
  setBtnIdle(saveBtn, true);
  setBtnIdle(draftBtn, true);
  setBtnIdle(discardBtn, true);
}

function acpRenderStoererModal(skipScan) {
  if (!skipScan) {
    acpScanSeasonalAndStoererState();
  }

  var hostSel = document.getElementById("acp-stoerer-host-select");
  var targetSel = document.getElementById("acp-stoerer-target-select");
  var secs = acpStoererState.sections || [];
  var fallbackHost = secs.length > 0 ? secs[0].id : "";
  if (acpStoererState.style !== "bar" && !acpStoererState.host_section && fallbackHost) {
    acpStoererState.host_section = fallbackHost;
  }

  if (hostSel) {
    hostSel.innerHTML = "";
    var matchedHost = false;
    secs.forEach(function(sec) {
      var opt = document.createElement("option");
      opt.value = sec.id;
      opt.textContent = "#" + sec.id + " · " + sec.title;
      if (acpStoererState.host_section === sec.id) {
        opt.selected = true;
        matchedHost = true;
      }
      hostSel.appendChild(opt);
    });
    if (!matchedHost && secs.length > 0 && acpStoererState.style !== "bar") {
      acpStoererState.host_section = secs[0].id;
      hostSel.value = secs[0].id;
    }
    hostSel.disabled = (acpStoererState.style === "bar");
  }

  if (targetSel) {
    targetSel.innerHTML = "";
    var matchedTarget = false;
    secs.forEach(function(sec) {
      var opt = document.createElement("option");
      opt.value = "#" + sec.id;
      opt.textContent = "#" + sec.id + " · " + sec.title;
      if (acpStoererState.target === "#" + sec.id) {
        opt.selected = true;
        matchedTarget = true;
      }
      targetSel.appendChild(opt);
    });
    if (acpStoererState.target && !matchedTarget) {
      var extraOpt = document.createElement("option");
      extraOpt.value = acpStoererState.target;
      extraOpt.textContent = acpStoererState.target;
      extraOpt.selected = true;
      targetSel.appendChild(extraOpt);
    }
  }

  var in1 = document.getElementById("acp-stoerer-line1");
  var in2 = document.getElementById("acp-stoerer-line2");
  var in3 = document.getElementById("acp-stoerer-line3");
  var thSel = document.getElementById("acp-stoerer-theme-select");
  if (in1) in1.value = acpStoererState.line1;
  if (in2) in2.value = acpStoererState.line2;
  if (in3) in3.value = acpStoererState.line3;
  if (thSel) thSel.value = acpStoererState.theme;
  var vfIn = document.getElementById("acp-stoerer-visible-from");
  var vuIn = document.getElementById("acp-stoerer-visible-until");
  if (vfIn) vfIn.value = acpStoererState.visible_from || "";
  if (vuIn) vuIn.value = acpStoererState.visible_until || "";

  acpSyncStoererControlsUI();
  acpUpdateStoererLivePreview(false);
}

function acpSyncStoererControlsUI() {
  var accEl = document.getElementById("acp-stoerer-accordion");
  var actBtn = document.getElementById("acp-stoerer-active-btn");
  var actDot = document.getElementById("acp-stoerer-active-dot");
  var actLbl = document.getElementById("acp-stoerer-active-lbl");
  var stPill = document.getElementById("acp-stoerer-status-pill");
  var stLbl = document.getElementById("acp-stoerer-status-lbl");
  var summaryEl = document.getElementById("acp-stoerer-summary-text");
  var hostBarNote = document.getElementById("acp-stoerer-host-bar-note");
  var hostWarn = document.getElementById("acp-stoerer-host-warning");
  var hostSel = document.getElementById("acp-stoerer-host-select");

  var stDateStatus = acpGetStoererDateStatus();
  var stEffectiveVisible = Boolean(acpStoererState.active && stDateStatus === "active");
  var stHasDates = Boolean(acpStoererState.visible_from || acpStoererState.visible_until);

  if (accEl) accEl.classList.toggle("is-active-highlighter", Boolean(acpStoererState.active));
  if (hostSel) hostSel.disabled = (acpStoererState.style === "bar");
  if (hostBarNote) hostBarNote.style.display = (acpStoererState.style === "bar") ? "block" : "none";

  var styleLabel = acpStoererState.style === "ribbon"
    ? "Plakette"
    : (acpStoererState.style === "bar" ? "Top-Leiste" : "Siegel -8°");

  if (summaryEl) {
    if (!acpStoererState.active) {
      summaryEl.textContent = "Ausgeblendet (nicht öffentlich) · Eingebautes Modul für Hinweise, Aktionen oder Ferien";
    } else if (stDateStatus === "expired") {
      summaryEl.textContent = "Ausgeblendet (Zeitraum abgelaufen) · Eingebautes Modul für Hinweise, Aktionen oder Ferien";
    } else if (stDateStatus === "before") {
      summaryEl.textContent = "Geplant ab " + acpStoererState.visible_from + " (" + styleLabel + ")" + (acpStoererState.target ? (" · Klick -> " + acpStoererState.target) : "");
    } else if (acpStoererState.style === "bar") {
      summaryEl.textContent = "Sichtbar als Top-Leiste ganz oben" + (acpStoererState.target ? (" · Klick -> " + acpStoererState.target) : "");
    } else {
      var hId = acpStoererState.host_section || (acpStoererState.sections[0] ? acpStoererState.sections[0].id : "");
      summaryEl.textContent = "Sichtbar auf: #" + hId + " (" + styleLabel + ")" + (acpStoererState.target ? (" · Klick -> " + acpStoererState.target) : "");
    }
  }

  if (hostWarn) {
    var warnMsg = "";
    if (acpStoererState.active && acpStoererState.style !== "bar" && acpStoererState.host_section) {
      var hs = (acpStoererState.sections || []).find(function(s) { return s.id === acpStoererState.host_section; });
      if (hs && (hs.hidden || acpGetSectionDateStatus(hs) !== "active")) {
        warnMsg = "Hinweis: Die gewählte Ziel-Sektion ist aktuell ausgeblendet – bitte eine sichtbare Sektion oder «Top-Leiste» wählen.";
      }
    }
    if (!warnMsg && acpStoererState.active && acpIsTargetSectionHidden(acpStoererState.target)) {
      warnMsg = "Hinweis: Das gewählte Sprungziel (" + acpStoererState.target + ") ist aktuell ausgeblendet – bitte ein sichtbares Sprungziel wählen.";
    }
    hostWarn.style.display = warnMsg ? "block" : "none";
    if (warnMsg) {
      hostWarn.textContent = warnMsg;
    }
  }

  if (actBtn && actDot && actLbl && stPill && stLbl) {
    if (stEffectiveVisible) {
      stPill.className = "acp-sec-vis-pill";
      actDot.className = "acp-status-dot is-live";
      stLbl.textContent = "Sichtbar";
      actBtn.className = "acp-sec-vis-btn";
      actLbl.textContent = "Ausblenden";
    } else {
      stPill.className = "acp-sec-vis-pill is-sleeping";
      actDot.className = "acp-status-dot is-sleeping";
      if (!acpStoererState.active) {
        stLbl.textContent = "Ausgeblendet";
      } else if (stDateStatus === "expired") {
        stLbl.textContent = "Ausgeblendet (Zeitraum abgelaufen)";
      } else {
        stLbl.textContent = "Geplant ab " + acpStoererState.visible_from;
      }
      actBtn.className = "acp-sec-vis-btn is-show-action";
      actLbl.textContent = "Einblenden";
    }
  }
  var dateToggleLbl = document.getElementById("acp-stoerer-date-toggle-lbl");
  var datesDrawer = document.getElementById("acp-stoerer-dates-drawer");
  if (dateToggleLbl) dateToggleLbl.textContent = stHasDates ? "Zeitraum aktiv" : "Zeitraum";
  if (datesDrawer) {
    datesDrawer.classList.toggle("is-open", Boolean(stHasDates || acpStoererDatesDrawerOpen));
  }
  var styleBtns = document.querySelectorAll("#acp-stoerer-style-group .acp-stoerer-style-btn");
  for (var i = 0; i < styleBtns.length; i++) {
    var b = styleBtns[i];
    b.classList.toggle("is-active", b.getAttribute("data-style") === acpStoererState.style);
  }
}

function acpEnsurePreviewSeasonalStyleInDoc(doc) {
  if (!doc || !doc.head) return;
  if (doc.getElementById("wp-seasonal-style") || doc.getElementById("wp-seasonal-core-style")) return;
  var st = doc.createElement("style");
  st.id = "wp-seasonal-core-style";
  st.textContent = [
    'section[data-wp-hidden="true"]:not(.wp-cockpit-peek),section[data-wp-date-hidden="true"]:not(.wp-cockpit-peek),.wp-stoerer[data-wp-stoerer-active="false"],.wp-stoerer.wp-seasonal-hidden-stoerer{display:none!important;}',
    '.wp-stoerer-host{position:relative!important;}',
    '.wp-stoerer{font-family:Plus Jakarta Sans,system-ui,sans-serif;text-decoration:none!important;color:#fff!important;cursor:pointer;box-sizing:border-box;}',
    '.wp-stoerer[data-wp-stoerer-theme="brand"]{background:linear-gradient(135deg,#92400E 0%,#451A03 100%);border-color:#F59E0B;}',
    '.wp-stoerer[data-wp-stoerer-theme="nature"]{background:linear-gradient(135deg,#166534 0%,#052E16 100%);border-color:#4ADE80;}',
    '.wp-stoerer[data-wp-stoerer-theme="gold"]{background:linear-gradient(135deg,#854D0E 0%,#422006 100%);border-color:#FACC15;}',
    '.wp-stoerer[data-wp-stoerer-theme="obsidian"]{background:linear-gradient(135deg,#1E293B 0%,#0F172A 100%);border-color:#F59E0B;}',
    '@media(min-width:1024px){.wp-stoerer[data-wp-stoerer="seal"]{position:absolute;top:14px;right:14px;width:144px;height:144px;border-radius:999px;border:2px solid #F59E0B;box-shadow:0 14px 30px rgba(20,14,8,.38);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:12px;z-index:25;}.wp-stoerer[data-wp-stoerer="seal"] .wp-stoerer-mobile-icon{display:none;}.wp-stoerer[data-wp-stoerer="seal"] .wp-stoerer-seal-content{transform:rotate(-8deg);display:flex;flex-direction:column;align-items:center;gap:2px;}}',
    '@media(max-width:1023px){.wp-stoerer[data-wp-stoerer="seal"]{position:relative;width:100%;border-radius:8px;border:1.5px solid #F59E0B;padding:10px 12px;margin:8px 0;display:flex;align-items:center;gap:10px;}.wp-stoerer[data-wp-stoerer="seal"] .wp-stoerer-seal-ring{display:none;}}',
    '.wp-stoerer[data-wp-stoerer="ribbon"],.wp-stoerer[data-wp-stoerer="bar"]{position:relative;width:100%;border-radius:8px;border:1.5px solid #F59E0B;padding:10px 14px;margin:8px 0;display:flex;align-items:center;justify-content:space-between;gap:10px;z-index:15;}',
    '.wp-stoerer-line1{font-size:10px;font-weight:800;text-transform:uppercase;color:#FDE68A;}.wp-stoerer-line2{font-size:14px;font-weight:800;color:#fff;}.wp-stoerer-line3{font-size:11px;font-weight:700;color:#FEF3C7;}'
  ].join("");
  doc.head.appendChild(st);
}

function acpApplyStoererStateToIframe() {
  var doc = acpGetIframeDoc();
  if (!doc) return;

  acpEnsurePreviewSeasonalStyleInDoc(doc);

  var allSecs = doc.querySelectorAll("section[id], section[data-section]");
  for (var si = 0; si < allSecs.length; si++) {
    allSecs[si].classList.remove("wp-stoerer-host");
  }

  acpStoererState.sections.forEach(function(sec) {
    var el = doc.getElementById(sec.id) || doc.querySelector('[data-section="' + sec.id + '"]');
    if (!el) return;
    el.setAttribute("data-wp-hidden", sec.hidden ? "true" : "false");
    if (sec.visible_from) el.setAttribute("data-wp-visible-from", sec.visible_from);
    else el.removeAttribute("data-wp-visible-from");
    if (sec.visible_until) el.setAttribute("data-wp-visible-until", sec.visible_until);
    else el.removeAttribute("data-wp-visible-until");
    var ds = acpGetSectionDateStatus(sec);
    if (!sec.hidden && ds !== "active" && !el.classList.contains("wp-cockpit-peek")) {
      el.setAttribute("data-wp-date-hidden", "true");
    } else {
      el.removeAttribute("data-wp-date-hidden");
    }
  });

  var stEl = doc.querySelector("[data-wp-stoerer]");
  if (!stEl && acpStoererState.active) {
    stEl = doc.createElement("a");
    stEl.id = "wpHeroStoerer";
    stEl.className = "wp-stoerer";
    stEl.innerHTML =
      '<svg class="wp-stoerer-seal-ring" viewBox="0 0 120 120" fill="none" aria-hidden="true">' +
        '<circle cx="60" cy="60" r="56" stroke="#FDE68A" stroke-width="1.5" stroke-dasharray="4 3"/>' +
        '<circle cx="60" cy="60" r="50" stroke="#FEF3C7" stroke-width="0.9" stroke-opacity="0.6"/>' +
      '</svg>' +
      '<span class="wp-stoerer-mobile-icon" aria-hidden="true"></span>' +
      '<span class="wp-stoerer-seal-content">' +
        '<span class="wp-stoerer-line1" data-wp-stoerer-line="1"></span>' +
        '<span class="wp-stoerer-line2" data-wp-stoerer-line="2"></span>' +
        '<span class="wp-stoerer-line3" data-wp-stoerer-line="3"></span>' +
      '</span>';
  }

  if (stEl) {
    var stStyle = acpStoererState.style || "seal";
    var targetHostId = stStyle === "bar" ? "" : (acpStoererState.host_section || (acpStoererState.sections[0] ? acpStoererState.sections[0].id : ""));
    stEl.setAttribute("data-wp-stoerer", stStyle);
    stEl.setAttribute("data-wp-stoerer-theme", acpStoererState.theme || "brand");
    stEl.setAttribute("data-wp-stoerer-active", acpStoererState.active ? "true" : "false");
    stEl.setAttribute("data-wp-stoerer-host", targetHostId);
    stEl.setAttribute("data-wp-stoerer-target", acpStoererState.target || "");
    if (acpStoererState.visible_from) stEl.setAttribute("data-wp-visible-from", acpStoererState.visible_from);
    else stEl.removeAttribute("data-wp-visible-from");
    if (acpStoererState.visible_until) stEl.setAttribute("data-wp-visible-until", acpStoererState.visible_until);
    else stEl.removeAttribute("data-wp-visible-until");
    stEl.setAttribute("href", acpStoererState.target || "#");
    var l1 = stEl.querySelector('[data-wp-stoerer-line="1"], .wp-stoerer-line1');
    var l2 = stEl.querySelector('[data-wp-stoerer-line="2"], .wp-stoerer-line2');
    var l3 = stEl.querySelector('[data-wp-stoerer-line="3"], .wp-stoerer-line3');
    if (l1) l1.textContent = acpStoererState.line1;
    if (l2) l2.textContent = acpStoererState.line2;
    if (l3) l3.textContent = acpStoererState.line3;

    if (stStyle === "bar") {
      var mainEl = doc.querySelector("main") || doc.body;
      if (mainEl && stEl.parentNode !== mainEl) {
        mainEl.insertBefore(stEl, mainEl.firstChild);
      }
    } else if (targetHostId) {
      var hostSec = doc.getElementById(targetHostId) || doc.querySelector('[data-section="' + targetHostId + '"]');
      if (hostSec) {
        hostSec.classList.add("wp-stoerer-host");
        var hmc = (targetHostId.toLowerCase() === "hero" && stStyle === "seal") ? hostSec.querySelector(".hero-media-card") : null;
        var container = hmc || hostSec;
        if (stEl.parentNode !== container) {
          container.insertBefore(stEl, container.firstChild);
        }
      }
    }
  }

  var iframe = document.getElementById("acp-widget-viewport");
  if (iframe && iframe.contentWindow && typeof iframe.contentWindow.wpSyncSeasonalVisibility === "function") {
    iframe.contentWindow.wpSyncSeasonalVisibility();
  }
}

function acpEnsureVisibleStoererTarget(preferredId) {
  if (!acpStoererState.target || acpIsTargetSectionHidden(acpStoererState.target)) {
    var pref = String(preferredId || "").trim();
    var prefSec = pref ? (acpStoererState.sections || []).find(function(s) { return s.id === pref; }) : null;
    var chosenId = (prefSec && !prefSec.hidden && acpGetSectionDateStatus(prefSec) === "active")
      ? prefSec.id
      : acpFirstVisibleSectionId();
    if (chosenId) {
      acpStoererState.target = "#" + chosenId;
      var targetSel = document.getElementById("acp-stoerer-target-select");
      if (targetSel) targetSel.value = acpStoererState.target;
    }
  }
}

function acpSetStoererHostSection(secId) {
  acpStoererUserEditedSinceOpen = true;
  acpStoererJustPublishedAtCh = "";
  acpStoererApiMessage = "";
  acpStoererApiIsError = false;
  acpStoererState.host_section = String(secId || "").trim();
  if (!acpStoererState.active) {
    acpStoererState.active = true;
  }
  if (acpStoererState.style === "bar") {
    acpStoererState.style = "seal";
  }
  acpEnsureVisibleStoererTarget(acpStoererState.host_section);
  var hostSel = document.getElementById("acp-stoerer-host-select");
  if (hostSel && hostSel.value !== acpStoererState.host_section) {
    hostSel.value = acpStoererState.host_section;
  }
  acpSyncStoererControlsUI();
  acpApplyStoererStateToIframe();
  acpUpdateStoererHeaderStatus();
  if (typeof acpScanAndRenderSections === "function") {
    acpScanAndRenderSections();
  }
}

function acpToggleSecHiddenInModal(secId) {
  acpStoererUserEditedSinceOpen = true;
  acpStoererJustPublishedAtCh = "";
  acpStoererApiMessage = "";
  acpStoererApiIsError = false;
  var clearedDates = false;
  for (var i = 0; i < acpStoererState.sections.length; i++) {
    if (acpStoererState.sections[i].id === secId) {
      var s = acpStoererState.sections[i];
      var dStatus = acpGetSectionDateStatus(s);
      if (s.hidden) {
        s.hidden = false;
        if (dStatus !== "active") {
          s.visible_from = "";
          s.visible_until = "";
          clearedDates = true;
        }
      } else if (dStatus !== "active") {
        s.hidden = false;
        s.visible_from = "";
        s.visible_until = "";
        clearedDates = true;
      } else {
        s.hidden = true;
      }
      break;
    }
  }
  if (clearedDates && typeof acpShowToast === "function") {
    acpShowToast("<strong>Zeitraum entfernt:</strong> Sektion ist nach Klick auf «Online stellen» wieder dauerhaft sichtbar.", 4500);
  }
  acpApplyStoererStateToIframe();
  acpRenderStoererModal(true);
}

function acpQuickToggleSectionVisibility(secId) {
  acpScanSeasonalAndStoererState();
  acpToggleSecHiddenInModal(secId);
  if (typeof acpScanAndRenderSections === "function") {
    acpScanAndRenderSections();
  }
}

function acpOnSecDateChange(secId, field, val) {
  acpStoererUserEditedSinceOpen = true;
  acpStoererJustPublishedAtCh = "";
  acpStoererApiMessage = "";
  acpStoererApiIsError = false;
  for (var i = 0; i < acpStoererState.sections.length; i++) {
    if (acpStoererState.sections[i].id === secId) {
      acpStoererState.sections[i][field] = val || "";
      break;
    }
  }
  acpApplyStoererStateToIframe();
  acpSyncStoererControlsUI();
  acpUpdateStoererHeaderStatus();
  if (typeof acpScanAndRenderSections === "function") {
    acpScanAndRenderSections();
  }
}

function acpPeekSectionInCockpit(secId) {
  var doc = acpGetIframeDoc();
  if (!doc) return;
  acpStoererPausedForPeek = true;
  acpCloseSectionsModal({ skipConfirm: true, skipRollback: true });
  var el = doc.getElementById(secId) || doc.querySelector('[data-section="' + secId + '"]');
  if (el) {
    el.classList.add("wp-cockpit-peek");
    el.removeAttribute("data-wp-date-hidden");
    var iframe = document.getElementById("acp-widget-viewport");
    if (iframe && iframe.contentWindow && typeof iframe.contentWindow.wpSyncSeasonalVisibility === "function") {
      iframe.contentWindow.wpSyncSeasonalVisibility();
    }
    setTimeout(function() {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      if (typeof acpInlineEditActive !== "undefined" && !acpInlineEditActive && typeof acpToggleInlineEdit === "function") {
        acpToggleInlineEdit();
      }
    }, 180);
  }
}

function acpToggleStoererActiveState() {
  acpStoererUserEditedSinceOpen = true;
  acpStoererJustPublishedAtCh = "";
  acpStoererApiMessage = "";
  acpStoererApiIsError = false;
  var dStatus = acpGetStoererDateStatus();
  var clearedDates = false;
  if (!acpStoererState.active || dStatus !== "active") {
    acpStoererState.active = true;
    if (dStatus !== "active") {
      acpStoererState.visible_from = "";
      acpStoererState.visible_until = "";
      acpStoererDatesDrawerOpen = false;
      var vfIn = document.getElementById("acp-stoerer-visible-from");
      var vuIn = document.getElementById("acp-stoerer-visible-until");
      if (vfIn) vfIn.value = "";
      if (vuIn) vuIn.value = "";
      clearedDates = true;
    }
  } else {
    acpStoererState.active = false;
  }
  if (acpStoererState.active && !acpStoererState.host_section && acpStoererState.sections.length > 0 && acpStoererState.style !== "bar") {
    acpStoererState.host_section = acpFirstVisibleSectionId();
  }
  if (acpStoererState.active) {
    acpEnsureVisibleStoererTarget(acpStoererState.host_section);
  }
  if (clearedDates && typeof acpShowToast === "function") {
    acpShowToast("<strong>Zeitraum entfernt:</strong> Aktions-Highlighter ist nach Klick auf «Online stellen» wieder sichtbar.", 4500);
  }
  acpSyncStoererControlsUI();
  acpUpdateStoererLivePreview(true);
  if (typeof acpScanAndRenderSections === "function") {
    acpScanAndRenderSections();
  }
}

function acpToggleStoererDatesDrawer() {
  acpStoererDatesDrawerOpen = !acpStoererDatesDrawerOpen;
  var datesDrawer = document.getElementById("acp-stoerer-dates-drawer");
  if (datesDrawer) {
    var stHasDates = Boolean(acpStoererState.visible_from || acpStoererState.visible_until);
    datesDrawer.classList.toggle("is-open", Boolean(stHasDates || acpStoererDatesDrawerOpen));
  }
}

function acpOnStoererDateChange(field, val) {
  acpStoererUserEditedSinceOpen = true;
  acpStoererJustPublishedAtCh = "";
  acpStoererApiMessage = "";
  acpStoererApiIsError = false;
  acpStoererDatesDrawerOpen = true;
  if (field === "visible_from" || field === "visible_until") {
    acpStoererState[field] = val || "";
  }
  acpSyncStoererControlsUI();
  acpUpdateStoererLivePreview(true);
  if (typeof acpScanAndRenderSections === "function") {
    acpScanAndRenderSections();
  }
}

function acpSelectStoererStyle(style) {
  acpStoererUserEditedSinceOpen = true;
  acpStoererJustPublishedAtCh = "";
  acpStoererApiMessage = "";
  acpStoererApiIsError = false;
  acpStoererState.style = style || "seal";
  if (acpStoererState.style !== "bar" && !acpStoererState.host_section && acpStoererState.sections.length > 0) {
    acpStoererState.host_section = acpStoererState.sections[0].id;
  }
  acpSyncStoererControlsUI();
  acpUpdateStoererLivePreview(true);
  if (typeof acpScanAndRenderSections === "function") {
    acpScanAndRenderSections();
  }
}

function acpSelectStoererTheme(theme) {
  acpStoererUserEditedSinceOpen = true;
  acpStoererJustPublishedAtCh = "";
  acpStoererApiMessage = "";
  acpStoererApiIsError = false;
  acpStoererState.theme = theme || "brand";
  acpUpdateStoererLivePreview(true);
}

function acpUpdateStoererLivePreview(isUserAction) {
  if (isUserAction === true) {
    acpStoererUserEditedSinceOpen = true;
    acpStoererJustPublishedAtCh = "";
    acpStoererApiMessage = "";
    acpStoererApiIsError = false;
  }
  var in1 = document.getElementById("acp-stoerer-line1");
  var in2 = document.getElementById("acp-stoerer-line2");
  var in3 = document.getElementById("acp-stoerer-line3");
  var targetSel = document.getElementById("acp-stoerer-target-select");
  var hostSel = document.getElementById("acp-stoerer-host-select");
  if (in1) acpStoererState.line1 = in1.value.replace(/\u00df/g, "ss");
  if (in2) acpStoererState.line2 = in2.value.replace(/\u00df/g, "ss");
  if (in3) acpStoererState.line3 = in3.value.replace(/\u00df/g, "ss");
  if (targetSel && targetSel.value) acpStoererState.target = targetSel.value;
  if (hostSel && hostSel.value && acpStoererState.style !== "bar") acpStoererState.host_section = hostSel.value;

  var p1 = document.getElementById("acp-stoerer-prev-l1");
  var p2 = document.getElementById("acp-stoerer-prev-l2");
  var p3 = document.getElementById("acp-stoerer-prev-l3");
  var badge = document.getElementById("acp-stoerer-live-preview-badge");
  var inner = document.getElementById("acp-stoerer-live-preview-inner");
  if (p1) p1.textContent = acpStoererState.line1;
  if (p2) p2.textContent = acpStoererState.line2;
  if (p3) p3.textContent = acpStoererState.line3;
  var isVisPreview = Boolean(acpStoererState.active && acpGetStoererDateStatus() === "active");
  if (badge) {
    badge.setAttribute("data-preview-style", acpStoererState.style);
    badge.setAttribute("data-preview-theme", acpStoererState.theme);
    badge.style.opacity = isVisPreview ? "1" : "0.45";
  }
  if (inner) {
    inner.style.transform = acpStoererState.style === "seal" ? "rotate(-8deg)" : "none";
  }
  var mp1 = document.getElementById("acp-stoerer-mini-l1");
  var mp2 = document.getElementById("acp-stoerer-mini-l2");
  var mp3 = document.getElementById("acp-stoerer-mini-l3");
  var mbadge = document.getElementById("acp-stoerer-mini-badge");
  var minner = document.getElementById("acp-stoerer-mini-inner");
  if (mp1) mp1.textContent = acpStoererState.line1;
  if (mp2) mp2.textContent = acpStoererState.line2;
  if (mp3) mp3.textContent = acpStoererState.line3;
  if (mbadge) {
    mbadge.setAttribute("data-preview-style", acpStoererState.style);
    mbadge.setAttribute("data-preview-theme", acpStoererState.theme);
    mbadge.style.opacity = isVisPreview ? "1" : "0.62";
  }
  if (minner) {
    minner.style.transform = acpStoererState.style === "seal" ? "rotate(-8deg)" : "none";
  }
  var kickerEl = document.getElementById("acp-stoerer-preview-kicker");
  if (kickerEl) {
    if (acpStoererState.style === "ribbon") {
      kickerEl.textContent = "LIVE-VORSCHAU (PLAKETTE)";
    } else if (acpStoererState.style === "bar") {
      kickerEl.textContent = "LIVE-VORSCHAU (TOP-LEISTE)";
    } else {
      kickerEl.textContent = "LIVE-VORSCHAU (SIEGEL -8°)";
    }
  }
  acpSyncStoererControlsUI();
  acpApplyStoererStateToIframe();
  acpUpdateStoererHeaderStatus();
}

function acpResetStoererOnPageSwitch() {
  acpStoererReqGen++;
  if (acpStoererHydrateTimer) {
    clearTimeout(acpStoererHydrateTimer);
    acpStoererHydrateTimer = null;
  }
  if (acpStoererDraftAbortCtrl) {
    try { acpStoererDraftAbortCtrl.abort(); } catch (_) {}
    acpStoererDraftAbortCtrl = null;
  }
  if (acpStoererMutateAbortCtrl) {
    try { acpStoererMutateAbortCtrl.abort(); } catch (_) {}
    acpStoererMutateAbortCtrl = null;
  }
  if (typeof acpReorderAbortCtrl !== "undefined" && acpReorderAbortCtrl) {
    try { acpReorderAbortCtrl.abort(); } catch (_) {}
    acpReorderAbortCtrl = null;
  }
  acpPendingSectionOrder = null;
  acpSectionReordering = false;
  acpStoererSaving = false;
  acpStoererDraftSaving = false;
  acpStoererDraftDeleting = false;
  acpStoererDraftLoading = false;
  acpStoererDraftLoadError = false;
  acpStoererSavedDraft = null;
  acpStoererLiveSnapshot = null;
  acpStoererModalSnapshot = null;
  acpStoererJustPublishedAtCh = "";
  acpStoererUserEditedSinceOpen = false;
  acpStoererPausedForPeek = false;
  acpStoererPanelExpanded = false;
  acpStoererDatesDrawerOpen = false;
  acpStoererApiMessage = "";
  acpStoererApiIsError = false;
  var modal = document.getElementById("acp-sections-modal");
  if (modal && modal.classList.contains("is-open")) {
    acpSectionsModalOpen = false;
    modal.classList.remove("is-open");
    modal.style.display = "none";
    if (typeof acpUpdateBodyModalClass === "function") acpUpdateBodyModalClass();
  }
}

function acpHydrateStoererDraftFromServer(myOpenGen, clientSlug, targetFile) {
  var modal = document.getElementById("acp-sections-modal");
  if (!modal || !clientSlug || !targetFile) return;
  if (myOpenGen !== acpStoererReqGen || !modal.classList.contains("is-open")) return;

  if (acpStoererDraftAbortCtrl) {
    try { acpStoererDraftAbortCtrl.abort(); } catch (_) {}
    acpStoererDraftAbortCtrl = null;
  }
  var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  acpStoererDraftAbortCtrl = ctrl;
  acpStoererDraftLoading = true;
  acpStoererDraftLoadError = false;
  acpStoererActiveLoadGen = myOpenGen;
  if (typeof acpSyncDomOrderMetadata === "function") acpSyncDomOrderMetadata();
  acpUpdateStoererHeaderStatus();

  fetch("/api/publish-career/cockpit/stoerer-draft?client=" + encodeURIComponent(clientSlug) + "&file=" + encodeURIComponent(targetFile), {
    method: "GET",
    credentials: "same-origin",
    signal: ctrl ? ctrl.signal : undefined
  })
  .then(function(res) {
    return res.json().catch(function() { return null; }).then(function(data) {
      if (!res.ok || !data || !data.ok) {
        throw new Error((data && data.error) || ("HTTP " + res.status));
      }
      return data;
    });
  })
  .then(function(data) {
    if (myOpenGen !== acpStoererReqGen || !modal.classList.contains("is-open")) return;
    if (data.last_published_ch && typeof acpLastPublishedCh !== "undefined" && !acpLastPublishedCh) {
      acpLastPublishedCh = data.last_published_ch;
    }
    if (data.has_draft && data.draft) {
      var baseForMerge = acpStoererLiveSnapshot || acpStoererState;
      var mergedState = acpMergeStoererDraftIntoState(baseForMerge, data.draft);
      var rawDraftOrder = Array.isArray(data.draft.order) ? data.draft.order : null;
      var validDraftOrder = (!acpIsLightMode() && rawDraftOrder)
        ? acpNormalizeDraftOrder(rawDraftOrder, acpCommittedMovableOrder)
        : null;
      var hadInvalidOrder = Boolean(!acpIsLightMode() && rawDraftOrder && !validDraftOrder);
      var stoererDiffInDraft = Boolean(
        acpStoererLiveSnapshot &&
        acpSerializeStoererComparable(mergedState) !== acpSerializeStoererComparable(acpStoererLiveSnapshot)
      );
      if (hadInvalidOrder && !stoererDiffInDraft) {
        acpStoererSavedDraft = null;
        acpPendingSectionOrder = null;
        acpStoererApiIsError = false;
        acpStoererApiMessage = "Hinweis: Ein veralteter Reihenfolge-Entwurf wurde verworfen (Sektionsstruktur hat sich geändert).";
        fetch("/api/publish-career/cockpit/stoerer-draft", {
          method: "DELETE",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ client: clientSlug, file: targetFile })
        }).catch(function() {});
      } else {
        acpStoererSavedDraft = {
          client: clientSlug,
          file: targetFile,
          saved_at: data.draft.saved_at || "",
          saved_at_ch: data.draft.saved_at_ch || "",
          state: mergedState,
          order: validDraftOrder ? validDraftOrder.slice() : null
        };
        if (!acpStoererUserEditedSinceOpen) {
          acpStoererState = JSON.parse(JSON.stringify(mergedState));
          if (validDraftOrder && JSON.stringify(validDraftOrder) !== JSON.stringify(acpCommittedMovableOrder)) {
            acpPendingSectionOrder = validDraftOrder.slice();
          } else {
            acpPendingSectionOrder = null;
          }
          if (hadInvalidOrder) {
            acpStoererApiIsError = false;
            acpStoererApiMessage = "Hinweis: Veraltete Entwurfs-Reihenfolge wurde ignoriert – Sichtbarkeit/Highlighter bleiben erhalten.";
          }
          acpApplyStoererStateToIframe();
          acpRenderStoererModal(true);
          if (typeof acpScanAndRenderSections === "function") acpScanAndRenderSections();
        } else {
          acpStoererApiIsError = false;
          acpStoererApiMessage = "Hinweis: Server-Entwurf (" + (data.draft.saved_at_ch || "kürzlich") + ") vorhanden – deine aktuellen Eingaben wurden beibehalten.";
        }
      }
    } else {
      acpStoererSavedDraft = null;
    }
  })
  .catch(function(err) {
    if (err && err.name === "AbortError") return;
    if (myOpenGen !== acpStoererReqGen || !modal.classList.contains("is-open")) return;
    acpStoererDraftLoadError = true;
    acpStoererApiIsError = true;
    acpStoererApiMessage = "Entwurfs-Status konnte nicht vom Server geladen werden – bitte kurz neu laden.";
  })
  .finally(function() {
    if (acpStoererActiveLoadGen === myOpenGen) {
      acpStoererDraftLoading = false;
      if (typeof acpSyncDomOrderMetadata === "function") acpSyncDomOrderMetadata();
      acpUpdateStoererHeaderStatus();
    }
  });
}

function acpOpenStoererModal() {
  acpOpenSectionsModal({ expandStoerer: true });
}

function acpCloseStoererModal(arg) {
  acpCloseSectionsModal(arg);
}

function acpToggleStoererModal() {
  var modal = document.getElementById("acp-sections-modal");
  if (!modal) return;
  if (modal.classList.contains("is-open")) {
    acpCloseSectionsModal();
  } else {
    acpOpenSectionsModal({ expandStoerer: true });
  }
}

function acpBuildStoererPayload(clientSlug, targetFile, opts) {
  var forDraft = Boolean(opts && opts.forDraft);
  var orderDiff = (!acpIsLightMode() && acpIsOrderDiffFromLive()) ? acpPendingSectionOrder.slice() : null;
  var stoererDiff = acpIsStoererDiffFromLive();
  var stStyle = acpStoererState.style || "seal";
  if (forDraft && orderDiff && !stoererDiff) {
    return {
      site: clientSlug,
      client: clientSlug,
      file: targetFile || "index.html",
      sections: [],
      stoerer: null,
      order: orderDiff
    };
  }
  var p = {
    site: clientSlug,
    client: clientSlug,
    file: targetFile || "index.html",
    sections: acpStoererState.sections.map(function(s) {
      return {
        id: s.id,
        hidden: Boolean(s.hidden),
        visible_from: s.visible_from || "",
        visible_until: s.visible_until || ""
      };
    }),
    stoerer: {
      active: Boolean(acpStoererState.active),
      style: stStyle,
      theme: acpStoererState.theme || "brand",
      host_section: stStyle === "bar" ? "" : (acpStoererState.host_section || ""),
      line1: acpStoererState.line1 || "",
      line2: acpStoererState.line2 || "",
      line3: acpStoererState.line3 || "",
      target: acpStoererState.target || "",
      visible_from: acpStoererState.visible_from || "",
      visible_until: acpStoererState.visible_until || ""
    }
  };
  if (forDraft && orderDiff) {
    p.order = orderDiff;
  }
  return p;
}

function acpSaveStoererDraft() {
  if (acpIsStoererMutating() || acpStoererDraftLoading) return;
  if (typeof acpDirtySections !== "undefined" && acpDirtySections.size > 0 && !acpDraftSavedClean) {
    acpShowToast("<strong>Bitte zuerst oben im Direkt-Editor entscheiden:</strong> Offene Text-/Bild-Änderungen erst online stellen, als Entwurf speichern oder verwerfen.", 6500);
    return;
  }
  var iframe = document.getElementById("acp-widget-viewport");
  var targetFile = iframe ? acpGetActualIframeFile(iframe) : "index.html";
  var clientSlug = acpResolveActiveClientSlug();
  if (!clientSlug) {
    acpStoererApiIsError = true;
    acpStoererApiMessage = "Mandanten-Kennung ungültig – Entwurf blockiert.";
    acpUpdateStoererHeaderStatus();
    return;
  }

  acpUpdateStoererLivePreview(false);
  if (acpStoererMutateAbortCtrl) {
    try { acpStoererMutateAbortCtrl.abort(); } catch (_) {}
  }
  var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  acpStoererMutateAbortCtrl = ctrl;
  acpStoererDraftSaving = true;
  acpStoererApiMessage = "";
  acpStoererApiIsError = false;
  var myGen = ++acpStoererReqGen;
  acpStoererActiveDraftGen = myGen;
  acpUpdateStoererHeaderStatus();

  var payload = acpBuildStoererPayload(clientSlug, targetFile, { forDraft: true });
  var snapshotState = JSON.parse(JSON.stringify(acpStoererState));
  var snapshotOrder = Array.isArray(payload.order) ? payload.order.slice() : null;

  fetch("/api/publish-career/cockpit/stoerer-draft", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: ctrl ? ctrl.signal : undefined
  })
  .then(function(res) {
    return res.json().catch(function() { return {}; }).then(function(data) {
      return { ok: res.ok, status: res.status, data: data || {} };
    });
  })
  .then(function(resp) {
    if (!resp.ok || !resp.data.ok) {
      throw new Error((resp.data && resp.data.error) || ("Entwurf fehlgeschlagen (HTTP " + resp.status + ")"));
    }
    acpStoererSavedDraft = {
      client: clientSlug,
      file: targetFile,
      saved_at: resp.data.saved_at || "",
      saved_at_ch: resp.data.saved_at_ch || acpFormatNowCh(),
      state: snapshotState,
      order: snapshotOrder
    };
    acpStoererDraftLoadError = false;
    acpStoererJustPublishedAtCh = "";
    acpStoererApiIsError = false;
    acpStoererApiMessage = "Als Entwurf gespeichert (" + acpStoererSavedDraft.saved_at_ch + ") – noch nicht öffentlich.";
    acpShowToast("<strong>Entwurf gespeichert (" + acpEscapeHtml(acpStoererSavedDraft.saved_at_ch) + "):</strong> Noch nicht öffentlich – du kannst später weiterarbeiten.", 6000);
  })
  .catch(function(err) {
    if (err && err.name === "AbortError") return;
    if (myGen === acpStoererReqGen) {
      acpStoererApiIsError = true;
      acpStoererApiMessage = "Entwurf-Fehler: " + (err && err.message ? err.message : "Offline");
    }
  })
  .finally(function() {
    acpStoererDraftSaving = false;
    acpUpdateStoererHeaderStatus();
  });
}

function acpDiscardStoererEdits() {
  if (acpIsStoererMutating() || acpStoererDraftLoading) return;
  if (typeof acpDirtySections !== "undefined" && acpDirtySections.size > 0 && !acpDraftSavedClean) return;

  var hasServerDraft = Boolean(acpStoererSavedDraft && acpStoererSavedDraft.state);
  if (!hasServerDraft) {
    acpStoererUserEditedSinceOpen = false;
    acpStoererPausedForPeek = false;
    acpStoererJustPublishedAtCh = "";
    acpStoererApiIsError = false;
    acpStoererApiMessage = "";
    acpPendingSectionOrder = null;
    if (typeof acpResetPendingSectionOrder === "function") acpResetPendingSectionOrder();
    acpRestoreStoererSnapshot();
    if (typeof acpScanAndRenderSections === "function") acpScanAndRenderSections({ forceReset: true });
    acpShowToast("<strong>Änderungen verworfen:</strong> Öffentlicher Stand wiederhergestellt.", 4500);
    return;
  }

  var iframe = document.getElementById("acp-widget-viewport");
  var targetFile = (acpStoererSavedDraft && acpStoererSavedDraft.file) || (iframe ? acpGetActualIframeFile(iframe) : "index.html");
  var clientSlug = (acpStoererSavedDraft && acpStoererSavedDraft.client) || acpResolveActiveClientSlug();
  if (!clientSlug) return;

  if (acpStoererMutateAbortCtrl) {
    try { acpStoererMutateAbortCtrl.abort(); } catch (_) {}
  }
  var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  acpStoererMutateAbortCtrl = ctrl;
  acpStoererDraftDeleting = true;
  acpStoererApiMessage = "";
  acpStoererApiIsError = false;
  var myGen = ++acpStoererReqGen;
  acpStoererActiveDiscardGen = myGen;
  acpUpdateStoererHeaderStatus();

  fetch("/api/publish-career/cockpit/stoerer-draft", {
    method: "DELETE",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ client: clientSlug, file: targetFile }),
    signal: ctrl ? ctrl.signal : undefined
  })
  .then(function(res) {
    return res.json().catch(function() { return {}; }).then(function(data) {
      return { ok: res.ok, status: res.status, data: data || {} };
    });
  })
  .then(function(resp) {
    if (!resp.ok || !resp.data.ok) {
      throw new Error((resp.data && resp.data.error) || ("Löschen fehlgeschlagen (HTTP " + resp.status + ")"));
    }
    acpStoererSavedDraft = null;
    acpStoererDraftLoadError = false;
    acpStoererUserEditedSinceOpen = false;
    acpStoererPausedForPeek = false;
    acpStoererJustPublishedAtCh = "";
    acpStoererApiIsError = false;
    acpStoererApiMessage = "";
    acpPendingSectionOrder = null;
    if (typeof acpResetPendingSectionOrder === "function") acpResetPendingSectionOrder();
    acpRestoreStoererSnapshot();
    if (typeof acpScanAndRenderSections === "function") acpScanAndRenderSections({ forceReset: true });
    acpShowToast("<strong>Entwurf verworfen:</strong> Öffentlicher Stand wiederhergestellt.", 5000);
  })
  .catch(function(err) {
    if (err && err.name === "AbortError") return;
    if (myGen === acpStoererReqGen) {
      acpStoererApiIsError = true;
      acpStoererApiMessage = "Verwerfen fehlgeschlagen (" + (err && err.message ? err.message : "Offline") + "). Entwurf bleibt erhalten.";
    }
  })
  .finally(function() {
    acpStoererDraftDeleting = false;
    acpUpdateStoererHeaderStatus();
  });
}

function acpReloadIframeAfterSectionsPublish(iframe, targetFile) {
  if (!iframe) return;
  var expectedGen = acpCurrentPageLoadGen + 1;
  var onReloaded = function() {
    iframe.removeEventListener("load", onReloaded);
    if (acpCurrentPageLoadGen !== expectedGen) return;
    if (acpSectionsModalOpen && typeof acpScanAndRenderSections === "function") {
      acpScanAndRenderSections({ forceReset: true });
      acpTakeStoererSnapshot();
      acpUpdateStoererHeaderStatus();
    }
  };
  iframe.addEventListener("load", onReloaded);
  var cleanSrc = (iframe.getAttribute("src") || iframe.src || "").split(/[?&]t=/)[0];
  if (cleanSrc) {
    iframe.src = cleanSrc + (cleanSrc.indexOf("?") === -1 ? "?" : "&") + "t=" + Date.now();
  }
}

function acpSaveSeasonalStoerer() {
  if (acpIsStoererMutating() || acpStoererDraftLoading) return;
  if (typeof acpDirtySections !== "undefined" && acpDirtySections.size > 0 && !acpDraftSavedClean) {
    acpShowToast("<strong>Bitte zuerst oben im Direkt-Editor entscheiden:</strong> Offene Text-/Bild-Änderungen erst online stellen, als Entwurf speichern oder verwerfen.", 6500);
    return;
  }

  var iframe = document.getElementById("acp-widget-viewport");
  var targetFile = iframe ? acpGetActualIframeFile(iframe) : "index.html";
  var clientSlug = acpResolveActiveClientSlug();
  if (!clientSlug) {
    acpStoererApiIsError = true;
    acpStoererApiMessage = "Mandanten-Kennung ungültig – Speichern blockiert.";
    acpUpdateStoererHeaderStatus();
    return;
  }

  var needOrder = acpIsOrderDiffFromLive();
  var needStoerer = acpIsStoererDiffFromLive();

  if (needOrder && typeof acpDirtySections !== "undefined" && acpDirtySections.size > 0 && acpDraftSavedClean) {
    if (!window.confirm("Im Direkt-Editor liegt ein gespeicherter Entwurf. Beim Online-Stellen der neuen Reihenfolge wird die Vorschau neu geladen. Fortfahren?")) {
      return;
    }
  }

  // Cleanup-Pfad: verwaister Server-Entwurf ohne Diff
  if (!needOrder && !needStoerer) {
    if (acpStoererSavedDraft) {
      acpDiscardStoererEdits();
    }
    return;
  }

  acpUpdateStoererLivePreview(false);
  if (acpStoererMutateAbortCtrl) {
    try { acpStoererMutateAbortCtrl.abort(); } catch (_) {}
  }
  var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  acpStoererMutateAbortCtrl = ctrl;
  acpStoererSaving = true;
  if (needOrder) acpSectionReordering = true;
  acpStoererApiMessage = "";
  acpStoererApiIsError = false;
  var myGen = ++acpStoererReqGen;
  acpStoererActiveSaveGen = myGen;
  var savedAt = (acpStoererSavedDraft && acpStoererSavedDraft.saved_at) ? acpStoererSavedDraft.saved_at : null;
  acpUpdateStoererHeaderStatus();

  function runStoererPublish() {
    var payload = acpBuildStoererPayload(clientSlug, targetFile, { forDraft: false });
    payload.request_id = "st-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
    return fetch("/api/publish-career/update-seasonal-stoerer", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: ctrl ? ctrl.signal : undefined
    })
    .then(function(res) {
      return res.json().catch(function() { return {}; }).then(function(data) {
        return { ok: res.ok, status: res.status, data: data || {} };
      });
    })
    .then(function(resp) {
      if (!resp.ok || resp.data.error) {
        throw new Error((resp.data && resp.data.error) || ("Speichern fehlgeschlagen (HTTP " + resp.status + ")"));
      }
      if (resp.data && typeof resp.data.resolved_host === "string") {
        acpStoererState.host_section = resp.data.resolved_host;
      }
      acpApplyStoererStateToIframe();
      acpTakeStoererSnapshot();
      acpStoererSavedDraft = null;
      acpStoererDraftLoadError = false;
      acpStoererUserEditedSinceOpen = false;
      acpStoererPausedForPeek = false;
      acpStoererJustPublishedAtCh = (resp.data && resp.data.last_published_ch) || (typeof acpFormatNowCh === "function" ? acpFormatNowCh() : "");
      if (acpStoererJustPublishedAtCh && typeof acpLastPublishedCh !== "undefined") {
        acpLastPublishedCh = acpStoererJustPublishedAtCh;
      }
      if (needOrder) {
        acpReloadIframeAfterSectionsPublish(iframe, targetFile);
      }
      if (typeof acpShowToast === "function") {
        acpShowToast(needOrder
          ? "<strong>Online gestellt:</strong> Reihenfolge, Sichtbarkeit &amp; Highlighter sind in ca. 30 Sek. öffentlich sichtbar."
          : "<strong>Online gestellt:</strong> Sichtbarkeit &amp; Highlighter sind in ca. 30 Sek. öffentlich sichtbar.", 5000);
      }
    });
  }

  function runReorderStep(orderToSend, draftAction) {
    return acpFetchSectionHashes(targetFile, true)
    .then(function() {
      if (myGen !== acpStoererReqGen) throw { name: "AbortError" };
      var pageSha = acpPageBaseHashes[targetFile] || "";
      if (!/^[0-9a-f]{64}$/i.test(pageSha)) {
        throw new Error("Seiten-Hash fehlt. Bitte Vorschau neu laden.");
      }
      var rBody = {
        client: clientSlug,
        file: targetFile,
        order: orderToSend,
        expected_page_sha256: pageSha,
        request_id: "reord-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8),
        stoerer_draft_action: draftAction
      };
      if (savedAt) rBody.expected_draft_saved_at = savedAt;
      return fetch("/api/publish-career/reorder-section", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(rBody),
        signal: ctrl ? ctrl.signal : undefined
      });
    })
    .then(function(res) {
      return res.json().catch(function() { return {}; }).then(function(j) {
        if (!res.ok) {
          var err = new Error((j && j.error) ? j.error : ("HTTP " + res.status));
          err.status = res.status;
          throw err;
        }
        return j;
      });
    })
    .then(function(data) {
      if (myGen !== acpStoererReqGen) throw { name: "AbortError" };
      if (data && data.page_sha256) acpPageBaseHashes[targetFile] = String(data.page_sha256).toLowerCase();
      if (data && data.hashes) {
        var hKeys = Object.keys(data.hashes);
        for (var k = 0; k < hKeys.length; k++) {
          acpSectionBaseHashes[targetFile + "::" + hKeys[k]] = data.hashes[hKeys[k]];
        }
      }
      if (data && Array.isArray(data.movable_groups)) acpApplyMovableGroupsForFile(targetFile, data.movable_groups);
      acpCommittedMovableOrder = (data && Array.isArray(data.movable_order)) ? data.movable_order.slice() : orderToSend.slice();
      acpPendingSectionOrder = null;
      acpSectionReordering = false;
      if (draftAction === "clear_if_order_only") {
        acpStoererSavedDraft = null;
        acpStoererDraftLoadError = false;
        acpStoererUserEditedSinceOpen = false;
        acpStoererPausedForPeek = false;
      } else if (acpStoererSavedDraft) {
        acpStoererSavedDraft.order = null;
      }
      return data;
    });
  }

  var step1Done = false;
  var chain;
  if (needOrder && !needStoerer) {
    var ord1 = acpPendingSectionOrder.slice();
    chain = runReorderStep(ord1, "clear_if_order_only").then(function() {
      step1Done = true;
      acpStoererJustPublishedAtCh = (typeof acpFormatNowCh === "function") ? acpFormatNowCh() : "";
      if (acpStoererJustPublishedAtCh && typeof acpLastPublishedCh !== "undefined") acpLastPublishedCh = acpStoererJustPublishedAtCh;
      acpReloadIframeAfterSectionsPublish(iframe, targetFile);
      if (typeof acpShowToast === "function") {
        acpShowToast("<strong>Online gestellt:</strong> Neue Reihenfolge ist in ca. 30 Sek. öffentlich sichtbar.", 5000);
      }
    });
  } else if (!needOrder && needStoerer) {
    chain = runStoererPublish();
  } else {
    var ordBoth = acpPendingSectionOrder.slice();
    chain = runReorderStep(ordBoth, "strip_order").then(function() {
      step1Done = true;
      if (myGen !== acpStoererReqGen) throw { name: "AbortError" };
      return runStoererPublish();
    });
  }

  chain
  .catch(function(err) {
    if (err && err.name === "AbortError") return;
    if (myGen !== acpStoererReqGen) return;
    acpStoererApiIsError = true;
    var msg = (err && err.message) ? err.message : String(err);
    if (step1Done && needStoerer) {
      acpStoererApiMessage = "Reihenfolge ist live. Sichtbarkeit/Highlighter konnte noch nicht gespeichert werden (" + msg + ") – bitte erneut auf «Online stellen» klicken.";
      if (typeof acpSyncDomOrderMetadata === "function") acpSyncDomOrderMetadata();
    } else {
      acpStoererApiMessage = "Online stellen fehlgeschlagen: " + msg;
    }
    if (typeof acpShowToast === "function") {
      acpShowToast("<strong>Fehler:</strong> " + acpEscapeHtml(acpStoererApiMessage), 6500);
    }
  })
  .finally(function() {
    acpStoererSaving = false;
    acpSectionReordering = false;
    if (acpStoererMutateAbortCtrl === ctrl) acpStoererMutateAbortCtrl = null;
    acpUpdateStoererHeaderStatus();
  });
}

window.acpOpenSectionsModal = acpOpenSectionsModal;
window.acpCloseSectionsModal = acpCloseSectionsModal;
window.acpToggleSectionsModal = acpToggleSectionsModal;
window.acpOpenStoererModal = acpOpenStoererModal;
window.acpCloseStoererModal = acpCloseStoererModal;
window.acpToggleStoererModal = acpToggleStoererModal;
window.acpToggleStoererAccordion = acpToggleStoererAccordion;
window.acpToggleStoererDatesDrawer = acpToggleStoererDatesDrawer;
window.acpOnStoererDateChange = acpOnStoererDateChange;
window.acpSetStoererHostSection = acpSetStoererHostSection;
window.acpSaveStoererDraft = acpSaveStoererDraft;
window.acpDiscardStoererEdits = acpDiscardStoererEdits;
window.acpSaveSeasonalStoerer = acpSaveSeasonalStoerer;
window.acpConfirmDiscardPendingSectionsChanges = acpConfirmDiscardPendingSectionsChanges;
window.acpNormalizeDraftOrder = acpNormalizeDraftOrder;
window.acpHasUnsavedSectionsChanges = acpHasUnsavedSectionsChanges;
window.acpIsOrderDiffFromLive = acpIsOrderDiffFromLive;
window.acpIsSectionsDraftSavedClean = acpIsSectionsDraftSavedClean;
window.acpResetStoererOnPageSwitch = acpResetStoererOnPageSwitch;

window.addEventListener("message", function(ev) {
  if (ev && ev.data && ev.data.type === "ACP_OPEN_STOERER_MODAL") {
    acpOpenStoererModal();
  }
});


function acpOpenTeamModal(siteSlug, siteName) {
  var ROLE_LABELS = {
    platform_owner: "Super-Admin",
    platform_staff: "Plattform-Mitarbeiter",
    agency_owner: "Agentur-Inhaber",
    agency_staff: "Agentur-Mitarbeiter",
    client_owner: "Kunden-Inhaber",
    client_staff: "Kunden-Mitarbeiter"
  };
  var oldOv = document.getElementById("wp-team-modal-overlay");
  if (oldOv && oldOv.parentNode) oldOv.parentNode.removeChild(oldOv);

  var ov = document.createElement("div");
  ov.id = "wp-team-modal-overlay";
  ov.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(2,6,23,0.78);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:12px;";

  var box = document.createElement("div");
  box.id = "wp-team-modal";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.style.cssText = "width:min(560px,100%);max-height:calc(100vh - 24px);overflow-y:auto;background:#0f172a;color:#f8fafc;border:1px solid rgba(148,163,184,0.26);border-radius:14px;padding:20px;box-sizing:border-box;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;gap:14px;box-shadow:0 24px 60px rgba(0,0,0,0.65);";

  var hdr = document.createElement("div");
  hdr.style.cssText = "display:flex;align-items:flex-start;justify-content:space-between;gap:12px;";
  var hL = document.createElement("div");
  var hT = document.createElement("h3");
  hT.style.cssText = "margin:0;font-size:18px;font-weight:700;color:#ffffff;";
  hT.textContent = "Team & Zugänge";
  var hS = document.createElement("div");
  hS.style.cssText = "margin-top:4px;font-size:13px;color:#94a3b8;word-break:break-word;";
  hS.textContent = (siteName || siteSlug) + " (" + siteSlug + ")";
  hL.appendChild(hT);
  hL.appendChild(hS);

  var closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.textContent = "Schliessen";
  closeBtn.style.cssText = "min-height:36px;padding:6px 12px;border-radius:8px;border:1px solid rgba(148,163,184,0.28);background:rgba(255,255,255,0.06);color:#e2e8f0;font-size:13px;font-weight:600;cursor:pointer;flex-shrink:0;";
  function closeModal() {
    if (ov.parentNode) ov.parentNode.removeChild(ov);
    document.removeEventListener("keydown", onEsc);
  }
  function onEsc(e) {
    if (e.key === "Escape") closeModal();
  }
  closeBtn.addEventListener("click", closeModal);
  ov.addEventListener("click", function(e) { if (e.target === ov) closeModal(); });
  document.addEventListener("keydown", onEsc);
  hdr.appendChild(hL);
  hdr.appendChild(closeBtn);
  box.appendChild(hdr);

  var modeBox = document.createElement("div");
  modeBox.style.cssText = "display:none;padding:12px;border-radius:10px;background:rgba(30,41,59,0.72);border:1px solid rgba(148,163,184,0.2);gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;";
  box.appendChild(modeBox);

  var statusEl = document.createElement("div");
  statusEl.style.cssText = "display:none;padding:10px 12px;border-radius:8px;font-size:13.5px;";
  box.appendChild(statusEl);
  function showStatus(msg, ok) {
    statusEl.style.display = "block";
    statusEl.style.background = ok ? "rgba(34,197,94,0.14)" : "rgba(239,68,68,0.14)";
    statusEl.style.border = ok ? "1px solid rgba(34,197,94,0.4)" : "1px solid rgba(239,68,68,0.4)";
    statusEl.style.color = ok ? "#86efac" : "#fca5a5";
    statusEl.textContent = msg;
  }

  var listEl = document.createElement("div");
  listEl.style.cssText = "display:flex;flex-direction:column;gap:8px;";
  listEl.textContent = "Lade Team-Zugänge...";
  box.appendChild(listEl);

  var form = document.createElement("form");
  form.style.cssText = "display:flex;flex-direction:column;gap:10px;padding-top:8px;border-top:1px solid rgba(148,163,184,0.18);";
  var fTitle = document.createElement("div");
  fTitle.style.cssText = "font-size:13px;font-weight:700;color:#cbd5e1;";
  fTitle.textContent = "Neuen Zugang einladen";
  form.appendChild(fTitle);

  var emailInput = document.createElement("input");
  emailInput.id = "wp-team-invite-email";
  emailInput.type = "email";
  emailInput.required = true;
  emailInput.placeholder = "E-Mail-Adresse eingeben (z. B. mitarbeiter@firma.ch)";
  emailInput.style.cssText = "width:100%;min-height:44px;padding:10px 12px;font-size:16px;border-radius:8px;border:1px solid rgba(148,163,184,0.28);background:#020617;color:#f8fafc;box-sizing:border-box;";
  form.appendChild(emailInput);

  var roleSelect = document.createElement("select");
  roleSelect.id = "wp-team-invite-role";
  roleSelect.style.cssText = "width:100%;min-height:44px;padding:10px 12px;font-size:16px;border-radius:8px;border:1px solid rgba(148,163,184,0.28);background:#020617;color:#f8fafc;box-sizing:border-box;";
  form.appendChild(roleSelect);

  var invBtn = document.createElement("button");
  invBtn.type = "submit";
  invBtn.textContent = "Zugang freigeben & Einladung senden";
  invBtn.style.cssText = "width:100%;min-height:44px;padding:10px 16px;border-radius:8px;border:none;background:#f97316;color:#ffffff;font-size:15px;font-weight:700;cursor:pointer;";
  form.appendChild(invBtn);
  box.appendChild(form);

  ov.appendChild(box);
  document.body.appendChild(ov);

  function loadMembers() {
    fetch("/api/auth/team/members?scope=site&site=" + encodeURIComponent(siteSlug), {
      method: "GET",
      credentials: "include"
    })
    .then(function(r) { return r.json().then(function(d) { return { status: r.status, data: d }; }); })
    .then(function(res) {
      if (res.status !== 200 || !res.data || !res.data.ok) {
        listEl.textContent = "";
        showStatus((res.data && res.data.error) || "Zugänge konnten nicht geladen werden.", false);
        return;
      }
      var d = res.data;
      roleSelect.textContent = "";
      (d.allowed_roles || []).forEach(function(rk) {
        var opt = document.createElement("option");
        opt.value = rk;
        opt.textContent = (ROLE_LABELS[rk] || rk) + " (" + rk + ")";
        roleSelect.appendChild(opt);
      });

      if (d.can_change_site_mode) {
        modeBox.textContent = "";
        modeBox.style.display = "flex";
        var ml = document.createElement("span");
        ml.style.cssText = "font-size:13px;font-weight:600;color:#e2e8f0;";
        ml.textContent = "Kunden-Cockpit-Modus:";
        var mr = document.createElement("div");
        mr.style.cssText = "display:flex;gap:8px;align-items:center;flex-wrap:wrap;width:100%;";
        var mSel = document.createElement("select");
        mSel.style.cssText = "flex:1;min-width:190px;min-height:42px;padding:8px 10px;font-size:16px;border-radius:8px;border:1px solid rgba(148,163,184,0.28);background:#020617;color:#f8fafc;box-sizing:border-box;";
        [
          { v: "full", l: "Voll-Cockpit (Design, Bilder, Texte)" },
          { v: "light", l: "Light (nur Texte & Aktuelles)" }
        ].forEach(function(item) {
          var o = document.createElement("option");
          o.value = item.v;
          o.textContent = item.l;
          if (d.site_cockpit_mode === item.v) o.selected = true;
          mSel.appendChild(o);
        });
        var mSave = document.createElement("button");
        mSave.type = "button";
        mSave.textContent = "Speichern";
        mSave.style.cssText = "min-height:42px;padding:8px 14px;border-radius:8px;border:1px solid rgba(148,163,184,0.3);background:rgba(255,255,255,0.08);color:#ffffff;font-size:14px;font-weight:600;cursor:pointer;";
        mSave.addEventListener("click", function() {
          mSave.disabled = true;
          fetch("/api/auth/team/site-mode", {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ site_slug: d.site_slug, cockpit_mode: mSel.value })
          })
          .then(function(r) { return r.json().then(function(x) { return { status: r.status, data: x }; }); })
          .then(function(r2) {
            if (r2.status === 200 && r2.data && r2.data.ok) {
              showStatus(r2.data.message || "Modus gespeichert.", true);
            } else {
              showStatus((r2.data && r2.data.error) || "Speichern fehlgeschlagen.", false);
            }
          })
          .finally(function() { mSave.disabled = false; });
        });
        mr.appendChild(mSel);
        mr.appendChild(mSave);
        modeBox.appendChild(ml);
        modeBox.appendChild(mr);
      }

      listEl.textContent = "";
      if (!d.members || !d.members.length) {
        var emp = document.createElement("div");
        emp.style.cssText = "font-size:13px;color:#94a3b8;padding:4px 0;";
        emp.textContent = "Noch keine direkten Kunden-Zugänge eingetragen.";
        listEl.appendChild(emp);
        return;
      }
      d.members.forEach(function(m) {
        var row = document.createElement("div");
        row.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 12px;border-radius:8px;background:rgba(30,41,59,0.65);border:1px solid rgba(148,163,184,0.16);";
        var left = document.createElement("div");
        var em = document.createElement("div");
        em.style.cssText = "font-size:14px;font-weight:600;color:#ffffff;word-break:break-word;";
        em.textContent = m.user_email + (m.is_self ? " (Du)" : "");
        var rl = document.createElement("div");
        rl.style.cssText = "font-size:12px;color:#94a3b8;";
        rl.textContent = ROLE_LABELS[m.role] || m.role;
        left.appendChild(em);
        left.appendChild(rl);
        row.appendChild(left);
        if (m.can_revoke && !m.is_self) {
          var rb = document.createElement("button");
          rb.type = "button";
          rb.textContent = "Entfernen";
          rb.style.cssText = "min-height:36px;padding:6px 12px;border-radius:7px;border:1px solid rgba(239,68,68,0.45);background:rgba(239,68,68,0.12);color:#fca5a5;font-size:13px;font-weight:600;cursor:pointer;";
          rb.addEventListener("click", function() {
            rb.disabled = true;
            fetch("/api/auth/team/revoke", {
              method: "POST",
              credentials: "include",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ membership_id: m.id })
            })
            .then(function(r) { return r.json().then(function(x) { return { status: r.status, data: x }; }); })
            .then(function(r2) {
              if (r2.status === 200 && r2.data && r2.data.ok) {
                showStatus(r2.data.message || "Zugang entfernt.", true);
                loadMembers();
              } else {
                showStatus((r2.data && r2.data.error) || "Entfernen fehlgeschlagen.", false);
              }
            })
            .finally(function() { rb.disabled = false; });
          });
          row.appendChild(rb);
        }
        listEl.appendChild(row);
      });
    })
    .catch(function() {
      listEl.textContent = "";
      showStatus("Verbindungsfehler beim Laden der Zugänge.", false);
    });
  }

  form.addEventListener("submit", function(e) {
    e.preventDefault();
    var emVal = emailInput.value.trim();
    var rVal = roleSelect.value;
    if (!emVal || !rVal) return;
    invBtn.disabled = true;
    fetch("/api/auth/team/invite", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: emVal, role: rVal, scope: "site", site_slug: siteSlug })
    })
    .then(function(r) { return r.json().then(function(x) { return { status: r.status, data: x }; }); })
    .then(function(res) {
      if (res.status === 201 && res.data && res.data.ok) {
        emailInput.value = "";
        showStatus(res.data.message || "Einladung gespeichert.", true);
        loadMembers();
      } else {
        showStatus((res.data && res.data.error) || "Einladung fehlgeschlagen.", false);
      }
    })
    .catch(function() {
      showStatus("Verbindungsfehler bei der Einladung.", false);
    })
    .finally(function() { invBtn.disabled = false; });
  });

  loadMembers();
}


function wpResolveTargetCockpitUrl(targetSlug, allSites) {
  var s = String(targetSlug || "").trim();
  if (!s) return "/partner/";
  var isLight = (typeof acpIsLightMode === "function") ? acpIsLightMode() : false;
  var lightQuery = isLight ? "?mode=light" : "";
  var host = (window.location && window.location.hostname) ? window.location.hostname.toLowerCase() : "";
  if (acpIsFastSiteAppHost(host)) {
    if (s === "preview-hiltbrand") {
      return "/preview-hiltbrand/cockpit" + lightQuery;
    }
    if (s.indexOf("preview-") === 0) {
      var rest = s.slice(8);
      var hasV2 = Array.isArray(allSites) && allSites.some(function(x) { return x.slug === s + "-v2"; });
      if (hasV2 && host !== "studio.fastsite.ch" && s.slice(-3) !== "-v2" && s.indexOf("-original") === -1 && s.indexOf("-modern") === -1) {
        return "/" + rest + "-vollversion/cockpit" + lightQuery;
      }
      return "/" + rest + "/cockpit" + lightQuery;
    }
    return "/" + s + "/cockpit" + lightQuery;
  }
  return "/" + s + "/cockpit.html" + lightQuery;
}

function wpRenderArchivedVariantBanner(matchedSite, allSites, me) {
  var banner = document.getElementById("wp-archived-variant-banner");
  if (!banner) return;
  if (!matchedSite || matchedSite.variant_status !== "archived") {
    banner.style.display = "none";
    return;
  }
  var titleEl = document.getElementById("wp-archived-title");
  var detailEl = document.getElementById("wp-archived-detail");
  var switchBtn = document.getElementById("wp-archived-switch-btn");

  if (titleEl) {
    titleEl.textContent = "Hinweis: Diese Variante (" + matchedSite.slug + ") ist archiviert.";
  }

  var grp = String(matchedSite.variant_group || "").trim();
  var accessible = Array.isArray(allSites) ? allSites : [];
  var fav = null;
  if (grp) {
    for (var i = 0; i < accessible.length; i++) {
      var c1 = accessible[i];
      if (String(c1.variant_group || "").trim() === grp && c1.slug !== matchedSite.slug && c1.variant_status === "active_favorite") {
        fav = c1;
        break;
      }
    }
    if (!fav) {
      for (var j = 0; j < accessible.length; j++) {
        var c2 = accessible[j];
        if (String(c2.variant_group || "").trim() === grp && c2.slug !== matchedSite.slug && c2.variant_status !== "archived") {
          fav = c2;
          break;
        }
      }
    }
  }

  if (detailEl) {
    var parts = [];
    if (matchedSite.variant_note) {
      parts.push("Notiz: " + matchedSite.variant_note);
    }
    if (fav) {
      var prefix = (fav.variant_status === "active_favorite") ? "Aktive Kunden-Variante: " : "Aktive Variante: ";
      var favDesc = prefix + (fav.display_name || fav.slug) + " (" + fav.slug + ")";
      if (fav.variant_note) favDesc += " · " + fav.variant_note;
      parts.push(favDesc);
    }
    detailEl.textContent = parts.join(" · ");
  }

  if (switchBtn) {
    var btnLbl = switchBtn.querySelector("span");
    if (fav) {
      switchBtn.href = wpResolveTargetCockpitUrl(fav.slug, accessible);
      if (btnLbl) {
        btnLbl.textContent = (fav.variant_status === "active_favorite")
          ? "Zur aktiven Kunden-Variante wechseln"
          : "Zur aktiven Variante wechseln";
      }
      switchBtn.style.display = "inline-flex";
    } else if (me && me.is_partner_portal_allowed) {
      switchBtn.href = "/partner/";
      if (btnLbl) btnLbl.textContent = "Zurück zum Partner-Dashboard";
      switchBtn.style.display = "inline-flex";
    } else {
      switchBtn.style.display = "none";
    }
  }
  banner.style.display = "flex";
}

function wpDismissArchivedBanner() {
  var banner = document.getElementById("wp-archived-variant-banner");
  if (banner) banner.style.display = "none";
}

window.wpResolveTargetCockpitUrl = wpResolveTargetCockpitUrl;
window.wpRenderArchivedVariantBanner = wpRenderArchivedVariantBanner;
window.wpDismissArchivedBanner = wpDismissArchivedBanner;

function acpBootstrapAuthSession() {
  var bootGen = ++acpAuthBootGen;
  window.WP_AUTH_STATE = "loading";
  if (typeof acpRenderModulesModal === "function") acpRenderModulesModal();
  fetch("/api/auth/me", { method: "GET", credentials: "include" })
    .then(function(res) {
      if (bootGen !== acpAuthBootGen) return null;
      if (res.status !== 200) {
        window.WP_AUTH_STATE = "error";
        if (window.location.protocol === "https:") {
          acpShowReauthBanner("Bitte im Studio anmelden, um Änderungen zu speichern.");
        }
        return null;
      }
      return res.json();
    })
    .then(function(me) {
      if (bootGen !== acpAuthBootGen) return;
      if (!me || !me.authenticated) {
        window.WP_AUTH_STATE = "error";
        if (typeof acpRenderModulesModal === "function") acpRenderModulesModal();
        return;
      }
      window.WP_AUTH_ME = me;
      window.WP_AUTH_STATE = "ok";
      if (typeof acpRenderModulesModal === "function") acpRenderModulesModal();

      // Serverseitiger Modus-Lock (full vs light) pro Site (vereinheitlichtes Matching)
      var curSlug = ((typeof ACP_CLIENT_PROFILE !== "undefined" && ACP_CLIENT_PROFILE.slug) ? ACP_CLIENT_PROFILE.slug : (window.location.pathname.split("/")[1] || "")).toLowerCase();
      var matchedSite = (typeof acpResolveMatchedAuthSite === "function") ? acpResolveMatchedAuthSite(me) : null;
      if (typeof window.wpRenderArchivedVariantBanner === "function") {
        window.wpRenderArchivedVariantBanner(matchedSite, me.sites || [], me);
      }
      if (matchedSite && matchedSite.effective_mode === "light" && (matchedSite.effective_role === "client_owner" || matchedSite.effective_role === "client_staff" || matchedSite.effective_role === "agency_staff")) {
        window.WP_SERVER_ENFORCED_MODE = "light";
        window.ACP_COCKPIT_LIGHT_MODE = true;
        if (typeof acpCloseImagesModal === "function" && acpImagesModalOpen) acpCloseImagesModal();
        if (typeof checkEnvironmentAndRender === "function") checkEnvironmentAndRender();
        if (typeof acpToggleInlineEdit === "function" && !acpLightEditUserToggled) acpToggleInlineEdit(true);
        if (typeof acpUpdateInlineEditStatus === "function") acpUpdateInlineEditStatus();
        if (typeof acpSyncInlineDockPosition === "function") acpSyncInlineDockPosition();
      }

      var histBtn = document.getElementById("acp-btn-open-history");
      if (histBtn) {
        var effRole = (matchedSite && matchedSite.effective_role) || me.highest_role || "";
        var allowedRoles = ["platform_owner", "platform_staff", "agency_owner", "agency_staff", "client_owner"];
        var canHistory = !acpIsLightMode() && allowedRoles.indexOf(effRole) !== -1;
        histBtn.classList.toggle("is-role-hidden", !canHistory);
      }

      var resolvedSiteSlug = (matchedSite && matchedSite.slug) ? matchedSite.slug : curSlug;
      var resolvedSiteName = (matchedSite && matchedSite.display_name) ? matchedSite.display_name : resolvedSiteSlug;
      var canManageThisSite = Boolean(
        me.can_manage_team && (
          me.highest_role === "platform_owner" ||
          (matchedSite && (matchedSite.effective_role === "agency_owner" || matchedSite.effective_role === "client_owner"))
        )
      );

      // Kompakte User-/SSO-/Logout-Pill in Zeile 1 (#acp-topbar-account-slot, Fallback .acp-cockpit-right)
      var accountSlot = document.getElementById("acp-topbar-account-slot");
      var barRight = accountSlot || document.querySelector(".acp-cockpit-right");
      if (barRight && !document.getElementById("wp-auth-topbar-cluster")) {
        var cluster = document.createElement("div");
        cluster.id = "wp-auth-topbar-cluster";
        cluster.style.cssText = accountSlot
          ? "display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;max-width:100%;"
          : "display:inline-flex;align-items:center;gap:6px;margin-left:4px;padding-left:8px;border-left:1px solid rgba(255,255,255,0.12);";

        var userTag = document.createElement("span");
        userTag.id = "wp-auth-user-pill";
        userTag.style.cssText = "font-size:12px;color:#cbd5e1;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);border-radius:4px;padding:4px 8px;max-width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
        userTag.title = me.email + " (" + me.highest_role + ")";
        userTag.textContent = me.email;
        cluster.appendChild(userTag);

        if (canManageThisSite) {
          var teamBtn = document.createElement("button");
          teamBtn.type = "button";
          teamBtn.className = "acp-nav-btn";
          teamBtn.id = "wp-auth-team-btn";
          teamBtn.title = "Benutzer, Mitarbeiter & Cockpit-Modus dieser Website verwalten";
          var tIconSpan = document.createElement("span");
          tIconSpan.className = "nav-icon";
          tIconSpan.style.cssText = "display:inline-flex;align-items:center;";
          var tSvgNs = "http://www.w3.org/2000/svg";
          var tSvg = document.createElementNS(tSvgNs, "svg");
          tSvg.setAttribute("width", "14");
          tSvg.setAttribute("height", "14");
          tSvg.setAttribute("viewBox", "0 0 24 24");
          tSvg.setAttribute("fill", "none");
          tSvg.setAttribute("stroke", "currentColor");
          tSvg.setAttribute("stroke-width", "2");
          tSvg.setAttribute("stroke-linecap", "round");
          tSvg.setAttribute("stroke-linejoin", "round");
          var tp1 = document.createElementNS(tSvgNs, "path");
          tp1.setAttribute("d", "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2");
          var tc1 = document.createElementNS(tSvgNs, "circle");
          tc1.setAttribute("cx", "9");
          tc1.setAttribute("cy", "7");
          tc1.setAttribute("r", "4");
          var tp2 = document.createElementNS(tSvgNs, "path");
          tp2.setAttribute("d", "M22 21v-2a4 4 0 0 0-3-3.87");
          var tp3 = document.createElementNS(tSvgNs, "path");
          tp3.setAttribute("d", "M16 3.13a4 4 0 0 1 0 7.75");
          tSvg.appendChild(tp1);
          tSvg.appendChild(tc1);
          tSvg.appendChild(tp2);
          tSvg.appendChild(tp3);
          tIconSpan.appendChild(tSvg);
          var tLblSpan = document.createElement("span");
          tLblSpan.className = "nav-label";
          tLblSpan.textContent = "Team";
          teamBtn.appendChild(tIconSpan);
          teamBtn.appendChild(tLblSpan);
          teamBtn.addEventListener("click", function() {
            acpOpenTeamModal(resolvedSiteSlug, resolvedSiteName);
          });
          cluster.appendChild(teamBtn);
        }

        if (me.is_partner_portal_allowed) {
          var dashLink = document.createElement("a");
          dashLink.className = "acp-nav-btn";
          dashLink.href = "/partner/";
          dashLink.title = "Zurück zum Partner- & Agentur-Dashboard";
          dashLink.textContent = "Dashboard";
          cluster.appendChild(dashLink);
        }

        var logoutBtn = document.createElement("button");
        logoutBtn.type = "button";
        logoutBtn.className = "acp-nav-btn";
        logoutBtn.id = "wp-auth-logout-btn";
        logoutBtn.title = "Vom FastSite Studio abmelden";
        logoutBtn.textContent = "Abmelden";
        logoutBtn.addEventListener("click", function() {
          fetch("/api/auth/logout", { method: "POST", credentials: "include" })
            .finally(function() { window.location.assign("/login"); });
        });
        cluster.appendChild(logoutBtn);
        barRight.appendChild(cluster);
      }
      if (typeof acpInitReviewPinsFromAuth === "function") acpInitReviewPinsFromAuth(me, matchedSite);
      if (typeof acpSyncInlineDockPosition === "function") acpSyncInlineDockPosition();
    })
    .catch(function() {
      if (bootGen !== acpAuthBootGen) return;
      window.WP_AUTH_STATE = "error";
      if (typeof acpRenderModulesModal === "function") acpRenderModulesModal();
    })
    .finally(function() {
      document.documentElement.classList.remove("acp-auth-resolving");
      if (typeof acpSyncInlineDockPosition === "function") acpSyncInlineDockPosition();
    });
}

// =======================================================
// [PAKET A+] ZEITREISE, GEMERKTE STÄNDE & 1-KLICK-ROLLBACK
// =======================================================
var acpHistoryListGen = 0;
var acpHistoryListAbort = null;
var acpHistoryPreviewGen = 0;
var acpHistoryPreviewAbort = null;
var acpHistoryRestoring = false;
var acpHistorySnapSaving = false;
var acpHistoryItems = [];
var acpHistorySnapshots = [];
var acpHistorySnapshotsWarning = "";
var acpHistoryHeadSha = "";
var acpHistorySelectedSha = "";
var acpHistorySelectedFile = "";
var acpHistoryScope = "page";
var acpHistoryRenamingSha = "";
var acpHistoryNamingCommitSha = "";

function acpGetHistoryClientSlug() {
  var currentJob = (typeof getActiveJob === "function") ? getActiveJob() : null;
  return (currentJob && currentJob.folder) ||
    (window.ACP_CLIENT_PROFILE && window.ACP_CLIENT_PROFILE.slug) ||
    (window.location.pathname.split("/")[1] || "");
}

function acpSetHistoryStatus(text, kind) {
  var el = document.getElementById("acp-history-status-msg");
  if (!el) return;
  el.textContent = text || "";
  el.classList.remove("is-error", "is-success");
  if (kind === "error") el.classList.add("is-error");
  if (kind === "success") el.classList.add("is-success");
}

function acpSetHistoryPreviewOverlay(text, visible) {
  var ov = document.getElementById("acp-history-preview-overlay");
  if (!ov) return;
  if (typeof text === "string") ov.textContent = text;
  ov.classList.toggle("is-visible", !!visible);
}

function acpClearHistoryIframe() {
  var ifr = document.getElementById("acp-history-preview-iframe");
  if (ifr) {
    ifr.srcdoc = "";
  }
}

function acpMakeSnapshotIcon(kind) {
  var ns = "http://www.w3.org/2000/svg";
  var svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", "12");
  svg.setAttribute("height", "12");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  if (kind === "bookmark") {
    var p = document.createElementNS(ns, "path");
    p.setAttribute("d", "M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z");
    svg.appendChild(p);
  } else if (kind === "pencil") {
    var p1 = document.createElementNS(ns, "path");
    p1.setAttribute("d", "M12 20h9");
    var p2 = document.createElementNS(ns, "path");
    p2.setAttribute("d", "M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z");
    svg.appendChild(p1);
    svg.appendChild(p2);
  } else if (kind === "trash") {
    var pol = document.createElementNS(ns, "polyline");
    pol.setAttribute("points", "3 6 5 6 21 6");
    var pa = document.createElementNS(ns, "path");
    pa.setAttribute("d", "M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6");
    var pb = document.createElementNS(ns, "path");
    pb.setAttribute("d", "M10 11v6");
    var pc = document.createElementNS(ns, "path");
    pc.setAttribute("d", "M14 11v6");
    svg.appendChild(pol);
    svg.appendChild(pa);
    svg.appendChild(pb);
    svg.appendChild(pc);
  }
  return svg;
}

function acpUpdateSnapshotControls() {
  var warnEl = document.getElementById("acp-history-snapshots-warning");
  if (warnEl) {
    warnEl.textContent = acpHistorySnapshotsWarning || "";
    warnEl.classList.toggle("is-visible", Boolean(acpHistorySnapshotsWarning));
  }
  var locked = Boolean(acpHistorySnapshotsWarning) || acpHistorySnapSaving || acpHistoryRestoring;
  var inp = document.getElementById("acp-snapshot-name-input");
  var btn = document.getElementById("acp-btn-snapshot-save-current");
  if (inp) inp.disabled = locked;
  if (btn) btn.disabled = locked;
}

function acpCancelSnapshotInlineEditors() {
  acpHistoryRenamingSha = "";
  acpHistoryNamingCommitSha = "";
  acpRenderHistoryList();
}

function acpOpenHistoryModal() {
  if (acpIsLightMode()) return;
  var modal = document.getElementById("acp-history-modal");
  if (!modal) return;
  acpHistoryItems = [];
  acpHistorySnapshots = [];
  acpHistorySnapshotsWarning = "";
  acpHistoryHeadSha = "";
  acpHistorySelectedSha = "";
  acpHistorySelectedFile = "";
  acpHistoryRenamingSha = "";
  acpHistoryNamingCommitSha = "";
  var inp = document.getElementById("acp-snapshot-name-input");
  if (inp) inp.value = "";
  acpUpdateSnapshotControls();
  acpClearHistoryIframe();
  modal.classList.add("is-open");
  acpUpdateBodyModalClass();
  acpSetHistoryStatus("", "");
  acpLoadHistoryList();
}

function acpCloseHistoryModal() {
  if (acpHistoryListAbort) {
    try { acpHistoryListAbort.abort(); } catch (_) {}
    acpHistoryListAbort = null;
  }
  if (acpHistoryPreviewAbort) {
    try { acpHistoryPreviewAbort.abort(); } catch (_) {}
    acpHistoryPreviewAbort = null;
  }
  acpHistoryRenamingSha = "";
  acpHistoryNamingCommitSha = "";
  acpClearHistoryIframe();
  var modal = document.getElementById("acp-history-modal");
  if (modal) modal.classList.remove("is-open");
  acpUpdateBodyModalClass();
}

function acpGetSelectedHistoryEntry() {
  for (var i = 0; i < acpHistoryItems.length; i++) {
    if (acpHistoryItems[i].sha === acpHistorySelectedSha) return acpHistoryItems[i];
  }
  for (var j = 0; j < acpHistorySnapshots.length; j++) {
    if (acpHistorySnapshots[j].sha === acpHistorySelectedSha) return acpHistorySnapshots[j];
  }
  return null;
}

function acpFindSnapshotBySha(sha) {
  if (!sha || !Array.isArray(acpHistorySnapshots)) return null;
  for (var i = 0; i < acpHistorySnapshots.length; i++) {
    if (acpHistorySnapshots[i].sha === sha) return acpHistorySnapshots[i];
  }
  return null;
}

function acpSelectHistoryScope(scope) {
  acpHistoryScope = (scope === "site") ? "site" : "page";
  var bPage = document.getElementById("acp-history-scope-page");
  var bSite = document.getElementById("acp-history-scope-site");
  if (bPage) bPage.classList.toggle("is-active", acpHistoryScope === "page");
  if (bSite) bSite.classList.toggle("is-active", acpHistoryScope === "site");
  acpUpdateHistoryRestoreBtn();
}

function acpUpdateHistoryRestoreBtn() {
  var btn = document.getElementById("acp-btn-history-restore");
  var lbl = document.getElementById("acp-btn-history-restore-lbl");
  var pageNameEl = document.getElementById("acp-history-scope-page-name");
  if (pageNameEl) {
    pageNameEl.textContent = acpHistorySelectedFile || "index.html";
  }
  if (!btn || !lbl) return;

  var hasAny = (acpHistoryItems && acpHistoryItems.length > 0) || (acpHistorySnapshots && acpHistorySnapshots.length > 0);
  if (!hasAny) {
    btn.disabled = true;
    lbl.textContent = "Noch keine früheren Stände vorhanden";
    return;
  }
  if (acpHistoryRestoring) {
    btn.disabled = true;
    lbl.textContent = "Stelle Stand wieder her...";
    return;
  }
  if (acpHistorySnapSaving) {
    btn.disabled = true;
    lbl.textContent = "Gemerkten Stand speichern...";
    return;
  }
  var entry = acpGetSelectedHistoryEntry();
  if (!entry) {
    btn.disabled = true;
    lbl.textContent = "Bitte Stand wählen";
    return;
  }
  if (entry.commit_exists === false) {
    btn.disabled = true;
    lbl.textContent = "Stand nicht mehr in Git verfügbar";
    return;
  }
  if (entry.is_current) {
    btn.disabled = true;
    lbl.textContent = "Aktueller Live-Stand";
    return;
  }
  btn.disabled = false;
  lbl.textContent = acpHistoryScope === "site"
    ? "Ganze Website auf diesen Stand zurücksetzen"
    : "Diese Seite auf diesen Stand wiederherstellen";
}

function acpBuildFileChipsRow(files) {
  var wrap = document.createElement("div");
  wrap.className = "acp-history-files";
  if (Array.isArray(files)) {
    for (var j = 0; j < files.length; j++) {
      var chip = document.createElement("span");
      chip.className = "acp-history-file-chip";
      chip.textContent = String(files[j] || "");
      wrap.appendChild(chip);
    }
  }
  return wrap;
}

function acpBuildInlineNameForm(initialVal, onSave, onCancel, isDisabled) {
  var wrap = document.createElement("div");
  wrap.className = "acp-history-rename-wrap";
  wrap.addEventListener("click", function(ev) { ev.stopPropagation(); });

  var inputEl = document.createElement("input");
  inputEl.type = "text";
  inputEl.className = "acp-history-rename-input";
  inputEl.maxLength = 80;
  inputEl.placeholder = "Namen eingeben (2–80 Zeichen)...";
  inputEl.value = initialVal || "";
  inputEl.disabled = !!isDisabled;
  inputEl.addEventListener("click", function(ev) { ev.stopPropagation(); });
  inputEl.addEventListener("keydown", function(ev) {
    ev.stopPropagation();
    if (ev.key === "Enter") {
      ev.preventDefault();
      onSave(inputEl.value);
    } else if (ev.key === "Escape") {
      ev.preventDefault();
      onCancel();
    }
  });
  wrap.appendChild(inputEl);

  var saveBtn = document.createElement("button");
  saveBtn.type = "button";
  saveBtn.className = "acp-history-mini-btn is-primary";
  saveBtn.textContent = "Speichern";
  saveBtn.disabled = !!isDisabled;
  saveBtn.addEventListener("click", function(ev) {
    ev.stopPropagation();
    onSave(inputEl.value);
  });
  wrap.appendChild(saveBtn);

  var cancelBtn = document.createElement("button");
  cancelBtn.type = "button";
  cancelBtn.className = "acp-history-mini-btn";
  cancelBtn.textContent = "Abbrechen";
  cancelBtn.disabled = !!isDisabled;
  cancelBtn.addEventListener("click", function(ev) {
    ev.stopPropagation();
    onCancel();
  });
  wrap.appendChild(cancelBtn);

  return { wrap: wrap, inputEl: inputEl };
}

function acpRenderHistoryList() {
  var listEl = document.getElementById("acp-history-list");
  if (!listEl) return;
  listEl.textContent = "";
  acpUpdateSnapshotControls();

  var activeInlineInput = null;
  var editLocked = Boolean(acpHistorySnapshotsWarning) || acpHistorySnapSaving || acpHistoryRestoring;

  // 1. Sektion: Gemerkte Staende
  var snapHeader = document.createElement("div");
  snapHeader.className = "acp-history-section-label";
  snapHeader.textContent = "Gemerkte Stände (" + (acpHistorySnapshots ? acpHistorySnapshots.length : 0) + ")";
  listEl.appendChild(snapHeader);

  if (!acpHistorySnapshots || acpHistorySnapshots.length === 0) {
    var emptySnap = document.createElement("div");
    emptySnap.className = "acp-history-empty-box";
    emptySnap.textContent = "Noch keine gemerkten Stände. Gib oben einen Namen ein oder klicke bei einem Stand in der Chronik auf «Merken».";
    listEl.appendChild(emptySnap);
  } else {
    for (var sIdx = 0; sIdx < acpHistorySnapshots.length; sIdx++) {
      (function(snap) {
        var isSel = (snap.sha === acpHistorySelectedSha);
        var card = document.createElement("div");
        card.className = "acp-history-item acp-history-snap-item" + (isSel ? " is-selected" : "") + (snap.commit_exists === false ? " is-missing" : "");
        card.setAttribute("role", "button");
        card.setAttribute("tabindex", "0");
        card.setAttribute("data-sha", snap.sha || "");
        card.addEventListener("click", function() {
          acpSelectHistoryCommit(snap.sha);
        });
        card.addEventListener("keydown", function(ev) {
          if (ev.target === card && (ev.key === "Enter" || ev.key === " ")) {
            ev.preventDefault();
            acpSelectHistoryCommit(snap.sha);
          }
        });

        var topRow = document.createElement("div");
        topRow.className = "acp-history-item-top";

        var titleEl = document.createElement("span");
        titleEl.className = "acp-history-snap-title";
        titleEl.textContent = snap.name || "";
        topRow.appendChild(titleEl);

        var badgeEl = document.createElement("span");
        if (snap.commit_exists === false) {
          badgeEl.className = "acp-history-badge is-missing";
          badgeEl.textContent = "Stand nicht in Git";
        } else if (snap.is_current) {
          badgeEl.className = "acp-history-badge is-live";
          badgeEl.textContent = "Aktueller Live-Stand";
        } else {
          badgeEl.className = "acp-history-badge is-saved";
          badgeEl.textContent = snap.short_sha || "";
        }
        topRow.appendChild(badgeEl);
        card.appendChild(topRow);

        var metaTime = document.createElement("div");
        metaTime.className = "acp-history-actor";
        metaTime.textContent = "Stand vom " + (snap.commit_timestamp_label || snap.short_sha || "") + " · Gemerkt am " + (snap.created_at_label || "");
        card.appendChild(metaTime);

        var metaBy = document.createElement("div");
        metaBy.className = "acp-history-actor";
        metaBy.textContent = "Gemerkt von: " + (snap.created_by || "Agentur / System") + (snap.created_role ? (" (" + snap.created_role + ")") : "");
        card.appendChild(metaBy);

        card.appendChild(acpBuildFileChipsRow(snap.files));

        if (acpHistoryRenamingSha === snap.sha) {
          var inlineForm = acpBuildInlineNameForm(
            snap.name || "",
            function(newVal) { acpSaveSnapshot(snap.sha, newVal, { isRename: true }); },
            function() { acpCancelSnapshotInlineEditors(); },
            editLocked
          );
          card.appendChild(inlineForm.wrap);
          activeInlineInput = inlineForm.inputEl;
        } else {
          var actionsRow = document.createElement("div");
          actionsRow.className = "acp-history-snap-actions";

          var renameBtn = document.createElement("button");
          renameBtn.type = "button";
          renameBtn.className = "acp-history-mini-btn";
          renameBtn.disabled = editLocked;
          renameBtn.appendChild(acpMakeSnapshotIcon("pencil"));
          var renLbl = document.createElement("span");
          renLbl.textContent = "Umbenennen";
          renameBtn.appendChild(renLbl);
          renameBtn.addEventListener("click", function(ev) {
            ev.stopPropagation();
            if (editLocked) return;
            acpHistoryRenamingSha = snap.sha || "";
            acpHistoryNamingCommitSha = "";
            acpRenderHistoryList();
          });
          actionsRow.appendChild(renameBtn);

          var delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "acp-history-mini-btn is-danger";
          delBtn.disabled = editLocked;
          delBtn.appendChild(acpMakeSnapshotIcon("trash"));
          var delLbl = document.createElement("span");
          delLbl.textContent = "Entfernen";
          delBtn.appendChild(delLbl);
          delBtn.addEventListener("click", function(ev) {
            ev.stopPropagation();
            if (editLocked) return;
            acpDeleteSnapshot(snap.sha);
          });
          actionsRow.appendChild(delBtn);

          card.appendChild(actionsRow);
        }

        listEl.appendChild(card);
      })(acpHistorySnapshots[sIdx]);
    }
  }

  // 2. Sektion: Chronik (Letzte 30 Aenderungen)
  var chronikHeader = document.createElement("div");
  chronikHeader.className = "acp-history-section-label is-chronik";
  chronikHeader.textContent = "Chronik (Letzte 30 Änderungen)";
  listEl.appendChild(chronikHeader);

  if (!acpHistoryItems || acpHistoryItems.length === 0) {
    var emptyHist = document.createElement("div");
    emptyHist.className = "acp-history-empty-box";
    emptyHist.textContent = "Noch keine früheren Stände vorhanden.";
    listEl.appendChild(emptyHist);
  } else {
    for (var i = 0; i < acpHistoryItems.length; i++) {
      (function(item) {
        var isSel = (item.sha === acpHistorySelectedSha);
        var card = document.createElement("div");
        card.className = "acp-history-item" + (isSel ? " is-selected" : "");
        card.setAttribute("role", "button");
        card.setAttribute("tabindex", "0");
        card.setAttribute("data-sha", item.sha || "");
        card.addEventListener("click", function() {
          acpSelectHistoryCommit(item.sha);
        });
        card.addEventListener("keydown", function(ev) {
          if (ev.target === card && (ev.key === "Enter" || ev.key === " ")) {
            ev.preventDefault();
            acpSelectHistoryCommit(item.sha);
          }
        });

        var topRow = document.createElement("div");
        topRow.className = "acp-history-item-top";

        var timeEl = document.createElement("span");
        timeEl.className = "acp-history-time";
        timeEl.textContent = item.timestamp_label || item.timestamp || "";
        topRow.appendChild(timeEl);

        var badgeEl = document.createElement("span");
        if (item.is_current) {
          badgeEl.className = "acp-history-badge is-live";
          badgeEl.textContent = "Aktueller Live-Stand";
        } else {
          badgeEl.className = "acp-history-badge";
          badgeEl.textContent = item.short_sha || "";
        }
        topRow.appendChild(badgeEl);
        card.appendChild(topRow);

        var actorEl = document.createElement("div");
        actorEl.className = "acp-history-actor";
        actorEl.textContent = (item.actor || "Agentur / System") + (item.actor_role ? (" (" + item.actor_role + ")") : "");
        card.appendChild(actorEl);

        var sumEl = document.createElement("div");
        sumEl.className = "acp-history-summary";
        sumEl.textContent = item.summary || "Website-Änderung";
        card.appendChild(sumEl);

        card.appendChild(acpBuildFileChipsRow(item.files));

        var existingSnap = acpFindSnapshotBySha(item.sha);
        if (acpHistoryNamingCommitSha === item.sha) {
          var nameForm = acpBuildInlineNameForm(
            existingSnap ? (existingSnap.name || "") : "",
            function(newVal) { acpSaveSnapshot(item.sha, newVal, { isRename: Boolean(existingSnap) }); },
            function() { acpCancelSnapshotInlineEditors(); },
            editLocked
          );
          card.appendChild(nameForm.wrap);
          activeInlineInput = nameForm.inputEl;
        } else {
          var cActions = document.createElement("div");
          cActions.className = "acp-history-snap-actions";

          if (existingSnap) {
            var savedPill = document.createElement("span");
            savedPill.className = "acp-history-badge is-saved";
            savedPill.textContent = "Gemerkt: " + (existingSnap.name || "");
            cActions.appendChild(savedPill);
          }

          var markBtn = document.createElement("button");
          markBtn.type = "button";
          markBtn.className = "acp-history-mini-btn";
          markBtn.disabled = editLocked;
          markBtn.appendChild(acpMakeSnapshotIcon("bookmark"));
          var markLbl = document.createElement("span");
          markLbl.textContent = existingSnap ? "Namen ändern" : "Merken";
          markBtn.appendChild(markLbl);
          markBtn.addEventListener("click", function(ev) {
            ev.stopPropagation();
            if (editLocked) return;
            acpHistoryNamingCommitSha = item.sha || "";
            acpHistoryRenamingSha = "";
            acpRenderHistoryList();
          });
          cActions.appendChild(markBtn);
          card.appendChild(cActions);
        }

        listEl.appendChild(card);
      })(acpHistoryItems[i]);
    }
  }

  acpUpdateHistoryRestoreBtn();
  if (activeInlineInput) {
    setTimeout(function() {
      try {
        activeInlineInput.focus();
        activeInlineInput.select();
      } catch (_) {}
    }, 0);
  }
}

function acpLoadHistoryList() {
  var listEl = document.getElementById("acp-history-list");
  if (listEl && acpHistoryItems.length === 0 && acpHistorySnapshots.length === 0) {
    listEl.textContent = "";
    var loadingBox = document.createElement("div");
    loadingBox.style.cssText = "padding:16px; color:#94a3b8; font-size:13px;";
    loadingBox.textContent = "Verlauf wird geladen...";
    listEl.appendChild(loadingBox);
  }
  if (acpHistoryListAbort) {
    try { acpHistoryListAbort.abort(); } catch (_) {}
  }
  acpHistoryListGen += 1;
  var myGen = acpHistoryListGen;
  acpHistoryListAbort = (typeof AbortController !== "undefined") ? new AbortController() : null;

  var slug = acpGetHistoryClientSlug();
  var fetchOpts = { method: "GET", credentials: "include" };
  if (acpHistoryListAbort) fetchOpts.signal = acpHistoryListAbort.signal;

  fetch("/api/publish-career/cockpit/history?client=" + encodeURIComponent(slug), fetchOpts)
    .then(function(res) {
      return res.json().then(function(data) { return { ok: res.ok, status: res.status, data: data }; });
    })
    .then(function(resp) {
      if (myGen !== acpHistoryListGen) return;
      if (!resp.ok || !resp.data || !resp.data.ok) {
        var msg = (resp.data && resp.data.error) || "Verlauf konnte nicht geladen werden.";
        if (listEl) {
          listEl.textContent = "";
          var errBox = document.createElement("div");
          errBox.style.cssText = "padding:16px; color:#fca5a5; font-size:13px;";
          errBox.textContent = msg;
          listEl.appendChild(errBox);
        }
        acpSetHistoryStatus(msg, "error");
        acpUpdateHistoryRestoreBtn();
        return;
      }
      acpHistoryItems = Array.isArray(resp.data.entries) ? resp.data.entries : [];
      acpHistorySnapshots = Array.isArray(resp.data.snapshots) ? resp.data.snapshots : [];
      acpHistorySnapshotsWarning = (typeof resp.data.snapshots_warning === "string") ? resp.data.snapshots_warning : "";
      acpHistoryHeadSha = resp.data.head_sha || "";
      acpUpdateSnapshotControls();

      if (acpHistoryItems.length === 0 && acpHistorySnapshots.length === 0) {
        acpHistorySelectedSha = "";
        acpClearHistoryIframe();
        acpSetHistoryPreviewOverlay("Noch keine früheren Stände vorhanden.", true);
        acpRenderHistoryList();
        return;
      }

      var targetSha = acpHistorySelectedSha;
      var stillExists = false;
      for (var i = 0; i < acpHistoryItems.length; i++) {
        if (acpHistoryItems[i].sha === targetSha) { stillExists = true; break; }
      }
      if (!stillExists) {
        for (var j = 0; j < acpHistorySnapshots.length; j++) {
          if (acpHistorySnapshots[j].sha === targetSha) { stillExists = true; break; }
        }
      }
      if (!stillExists) {
        if (acpHistoryItems.length > 1) {
          targetSha = acpHistoryItems[1].sha;
        } else if (acpHistoryItems.length > 0) {
          targetSha = acpHistoryItems[0].sha;
        } else {
          targetSha = acpHistorySnapshots[0].sha;
        }
      }
      acpSelectHistoryCommit(targetSha);
    })
    .catch(function(err) {
      if (err && err.name === "AbortError") return;
      if (myGen !== acpHistoryListGen) return;
      acpSetHistoryStatus("Netzwerkfehler beim Laden des Verlaufs.", "error");
    });
}

function acpSelectHistoryCommit(sha) {
  acpHistorySelectedSha = sha || "";
  var entry = acpGetSelectedHistoryEntry();
  var metaEl = document.getElementById("acp-history-selected-meta");
  if (metaEl) {
    if (entry) {
      if (entry.name) {
        metaEl.textContent = entry.name + " · " + (entry.commit_timestamp_label || entry.short_sha || "") + " (" + (entry.short_sha || "") + ")";
      } else {
        metaEl.textContent = (entry.timestamp_label || "") + " (" + (entry.short_sha || "") + ") - " + (entry.actor || "Agentur / System");
      }
    } else {
      metaEl.textContent = "Bitte Stand links wählen";
    }
  }
  acpSetHistoryStatus("", "");
  acpRenderHistoryList();

  if (entry && entry.commit_exists === false) {
    acpClearHistoryIframe();
    acpSetHistoryPreviewOverlay("Dieser gemerkte Stand ist in der Git-Historie nicht mehr vorhanden. Du kannst ihn links entfernen.", true);
    return;
  }

  var currentJob = (typeof getActiveJob === "function") ? getActiveJob() : null;
  var preferredFile = acpHistorySelectedFile || (currentJob && currentJob.datei) || "index.html";
  if (entry && Array.isArray(entry.files)) {
    var htmlChanged = [];
    for (var i = 0; i < entry.files.length; i++) {
      if (/\.html$/i.test(entry.files[i])) htmlChanged.push(entry.files[i]);
    }
    if (htmlChanged.length > 0 && htmlChanged.indexOf(preferredFile) === -1) {
      preferredFile = htmlChanged[0];
    }
  }
  acpLoadHistoryPreview(acpHistorySelectedSha, preferredFile);
}

function acpSaveCurrentSnapshot() {
  var inp = document.getElementById("acp-snapshot-name-input");
  var rawVal = inp ? inp.value : "";
  acpSaveSnapshot("current", rawVal, { clearTopInput: true });
}

function acpSaveSnapshot(sha, rawName, opts) {
  if (acpHistorySnapSaving || acpHistoryRestoring || acpHistorySnapshotsWarning) return;
  var cleanedName = String(rawName || "").replace(/\s+/g, " ").trim();
  if (cleanedName.length < 2 || cleanedName.length > 80) {
    acpSetHistoryStatus("Bitte einen Namen mit 2 bis 80 Zeichen eingeben.", "error");
    return;
  }
  if (/[<>&"'`]/.test(cleanedName)) {
    acpSetHistoryStatus("Name darf keine Sonderzeichen (<, >, &, \", ', `) enthalten.", "error");
    return;
  }

  var reqSlug = acpGetHistoryClientSlug();
  acpHistorySnapSaving = true;
  acpUpdateSnapshotControls();
  acpUpdateHistoryRestoreBtn();
  acpSetHistoryStatus("Speichere gemerkten Stand...", "");

  fetch("/api/cockpit/history/snapshots", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client: reqSlug,
      sha: sha || "current",
      name: cleanedName
    })
  })
    .then(function(res) {
      return res.json()
        .catch(function() { return { ok: false, error: "Server-Antwort konnte nicht gelesen werden (HTTP " + res.status + ")." }; })
        .then(function(data) { return { ok: res.ok, status: res.status, data: data }; });
    })
    .then(function(resp) {
      if (reqSlug !== acpGetHistoryClientSlug()) return;
      if (!resp.ok || !resp.data || !resp.data.ok) {
        var errMsg = (resp.data && resp.data.error) || "Stand konnte nicht gemerkt werden.";
        if (resp.status === 404) {
          errMsg = "Speicher-Endpunkt aktuell nicht verfügbar. Bitte später erneut versuchen.";
        }
        acpSetHistoryStatus(errMsg, "error");
        return;
      }
      acpHistorySnapshots = Array.isArray(resp.data.snapshots) ? resp.data.snapshots : acpHistorySnapshots;
      if (resp.data.head_sha) acpHistoryHeadSha = resp.data.head_sha;
      acpHistoryRenamingSha = "";
      acpHistoryNamingCommitSha = "";
      if (opts && opts.clearTopInput) {
        var inp = document.getElementById("acp-snapshot-name-input");
        if (inp) inp.value = "";
      }
      var savedSha = (resp.data.snapshot && resp.data.snapshot.sha) || "";
      if (savedSha) {
        acpHistorySelectedSha = savedSha;
      }
      acpSelectHistoryCommit(acpHistorySelectedSha);
      var msgText = (opts && opts.isRename)
        ? "Name des gemerkten Stands aktualisiert."
        : "Stand «" + cleanedName + "» sicher gemerkt.";
      acpSetHistoryStatus(msgText, "success");
      acpShowToast(acpEscapeHtml(msgText), 4000);
    })
    .catch(function() {
      if (reqSlug !== acpGetHistoryClientSlug()) return;
      acpSetHistoryStatus("Netzwerkfehler beim Speichern des gemerkten Stands.", "error");
    })
    .finally(function() {
      acpHistorySnapSaving = false;
      acpUpdateSnapshotControls();
      acpUpdateHistoryRestoreBtn();
      acpRenderHistoryList();
    });
}

function acpDeleteSnapshot(sha) {
  if (acpHistorySnapSaving || acpHistoryRestoring || acpHistorySnapshotsWarning) return;
  if (!sha) return;

  var reqSlug = acpGetHistoryClientSlug();
  acpHistorySnapSaving = true;
  acpUpdateSnapshotControls();
  acpUpdateHistoryRestoreBtn();
  acpSetHistoryStatus("Entferne gemerkten Stand...", "");

  fetch("/api/cockpit/history/snapshots/delete", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client: reqSlug,
      sha: sha
    })
  })
    .then(function(res) {
      return res.json()
        .catch(function() { return { ok: false, error: "Server-Antwort konnte nicht gelesen werden (HTTP " + res.status + ")." }; })
        .then(function(data) { return { ok: res.ok, status: res.status, data: data }; });
    })
    .then(function(resp) {
      if (reqSlug !== acpGetHistoryClientSlug()) return;
      if (!resp.ok || !resp.data || !resp.data.ok) {
        var errMsg = (resp.data && resp.data.error) || "Gemerkter Stand konnte nicht entfernt werden.";
        acpSetHistoryStatus(errMsg, "error");
        return;
      }
      acpHistorySnapshots = Array.isArray(resp.data.snapshots) ? resp.data.snapshots : [];
      if (resp.data.head_sha) acpHistoryHeadSha = resp.data.head_sha;
      if (acpHistoryRenamingSha === sha) acpHistoryRenamingSha = "";
      if (acpHistorySelectedSha === sha && !acpGetSelectedHistoryEntry()) {
        if (acpHistoryItems.length > 0) {
          acpHistorySelectedSha = acpHistoryItems[0].sha;
        } else if (acpHistorySnapshots.length > 0) {
          acpHistorySelectedSha = acpHistorySnapshots[0].sha;
        } else {
          acpHistorySelectedSha = "";
          acpClearHistoryIframe();
        }
      }
      if (acpHistorySelectedSha) {
        acpSelectHistoryCommit(acpHistorySelectedSha);
      } else {
        acpRenderHistoryList();
      }
      acpSetHistoryStatus("Gemerkter Stand entfernt.", "success");
    })
    .catch(function() {
      if (reqSlug !== acpGetHistoryClientSlug()) return;
      acpSetHistoryStatus("Netzwerkfehler beim Entfernen des gemerkten Stands.", "error");
    })
    .finally(function() {
      acpHistorySnapSaving = false;
      acpUpdateSnapshotControls();
      acpUpdateHistoryRestoreBtn();
      acpRenderHistoryList();
    });
}

function acpOnHistoryFileChange(newFile) {
  if (!newFile || !acpHistorySelectedSha) return;
  acpHistorySelectedFile = newFile;
  acpUpdateHistoryRestoreBtn();
  acpLoadHistoryPreview(acpHistorySelectedSha, newFile);
}

function acpLoadHistoryPreview(sha, file) {
  if (!sha) return;
  if (acpHistoryPreviewAbort) {
    try { acpHistoryPreviewAbort.abort(); } catch (_) {}
  }
  acpHistoryPreviewGen += 1;
  var myGen = acpHistoryPreviewGen;
  acpHistoryPreviewAbort = (typeof AbortController !== "undefined") ? new AbortController() : null;

  acpClearHistoryIframe();
  acpSetHistoryPreviewOverlay("Sichere Vorschau wird geladen...", true);

  var slug = acpGetHistoryClientSlug();
  var reqFile = file || "index.html";
  var fetchOpts = { method: "GET", credentials: "include" };
  if (acpHistoryPreviewAbort) fetchOpts.signal = acpHistoryPreviewAbort.signal;

  var url = "/api/publish-career/cockpit/history/preview?client=" + encodeURIComponent(slug) +
    "&sha=" + encodeURIComponent(sha) +
    "&file=" + encodeURIComponent(reqFile);

  fetch(url, fetchOpts)
    .then(function(res) {
      return res.json().then(function(data) { return { ok: res.ok, status: res.status, data: data }; });
    })
    .then(function(resp) {
      if (myGen !== acpHistoryPreviewGen) return;
      if (!resp.ok || !resp.data || !resp.data.ok) {
        var msg = (resp.data && resp.data.error) || "Vorschau konnte nicht geladen werden.";
        acpClearHistoryIframe();
        acpSetHistoryPreviewOverlay(msg, true);
        return;
      }
      var selEl = document.getElementById("acp-history-file-select");
      var htmlList = Array.isArray(resp.data.restorable_html_files) ? resp.data.restorable_html_files : [resp.data.file];
      if (selEl) {
        selEl.textContent = "";
        for (var i = 0; i < htmlList.length; i++) {
          var fname = String(htmlList[i] || "");
          var opt = document.createElement("option");
          opt.value = fname;
          opt.textContent = fname;
          if (fname === resp.data.file) opt.selected = true;
          selEl.appendChild(opt);
        }
      }
      acpHistorySelectedFile = resp.data.file || reqFile;
      acpUpdateHistoryRestoreBtn();

      var ifr = document.getElementById("acp-history-preview-iframe");
      if (ifr) {
        ifr.srcdoc = resp.data.html || "";
      }
      acpSetHistoryPreviewOverlay("", false);
    })
    .catch(function(err) {
      if (err && err.name === "AbortError") return;
      if (myGen !== acpHistoryPreviewGen) return;
      acpClearHistoryIframe();
      acpSetHistoryPreviewOverlay("Netzwerkfehler beim Laden der Vorschau.", true);
    });
}

function acpMakeIdempotencyKey() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "idem-" + Date.now() + "-" + Math.random().toString(36).slice(2, 10);
}

function acpRestoreHistoryCommit() {
  if (acpHistoryRestoring || acpHistorySnapSaving) return;
  var entry = acpGetSelectedHistoryEntry();
  if (!entry || entry.is_current || entry.commit_exists === false) return;

  acpHistoryRestoring = true;
  acpUpdateSnapshotControls();
  acpUpdateHistoryRestoreBtn();
  acpSetHistoryStatus("Stelle ausgewählten Stand wieder her...", "");

  var slug = acpGetHistoryClientSlug();
  var payload = {
    client: slug,
    sha: entry.sha,
    scope: acpHistoryScope,
    file: acpHistoryScope === "page" ? (acpHistorySelectedFile || "index.html") : "",
    expected_head_sha: acpHistoryHeadSha,
    idempotency_key: acpMakeIdempotencyKey()
  };

  fetch("/api/publish-career/cockpit/history/restore", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  })
    .then(function(res) {
      return res.json().then(function(data) { return { ok: res.ok, status: res.status, data: data }; });
    })
    .then(function(resp) {
      if (slug !== acpGetHistoryClientSlug()) return;
      if (resp.status === 409) {
        var conflictMsg = (resp.data && resp.data.error) || "Inzwischen wurde eine neuere Änderung gespeichert. Verlauf wird aktualisiert.";
        acpSetHistoryStatus(conflictMsg, "error");
        acpShowToast("<strong>Konflikt erkannt:</strong> Verlauf wird aktualisiert.", 4500);
        acpLoadHistoryList();
        return;
      }
      if (!resp.ok || !resp.data || !resp.data.ok) {
        var errMsg = (resp.data && resp.data.error) || "Wiederherstellung fehlgeschlagen.";
        acpSetHistoryStatus(errMsg, "error");
        acpShowToast("<strong>Wiederherstellung fehlgeschlagen:</strong> " + acpEscapeHtml(errMsg), 5000);
        return;
      }

      var keptCount = Array.isArray(resp.data.kept_newer_files) ? resp.data.kept_newer_files.length : 0;
      var okText = resp.data.message || "Stand erfolgreich wiederhergestellt.";
      if (keptCount > 0) {
        okText += " (" + keptCount + " neuere Unterseite(n)/Datei(en) blieben erhalten.)";
      }
      acpSetHistoryStatus(okText, "success");
      acpShowToast("<strong>Zeitreise erfolgreich:</strong> " + acpEscapeHtml(okText), 5500);

      // In-Place-Refresh des Vorschau-iFrames ohne F5
      var vp = document.getElementById("acp-widget-viewport");
      if (vp) {
        var curSrc = vp.getAttribute("src") || "index.html?embed=true";
        if (acpHistoryScope === "page" && acpHistorySelectedFile) {
          curSrc = acpHistorySelectedFile + "?embed=true";
        }
        var cleanBase = curSrc.split("?")[0] || "index.html";
        vp.src = cleanBase + "?embed=true&t=" + Date.now();
      }
      acpHistorySelectedSha = "";
      acpLoadHistoryList();
    })
    .catch(function() {
      if (slug !== acpGetHistoryClientSlug()) return;
      acpSetHistoryStatus("Verbindungsfehler bei der Wiederherstellung. Bitte erneut versuchen.", "error");
    })
    .finally(function() {
      acpHistoryRestoring = false;
      acpUpdateSnapshotControls();
      acpUpdateHistoryRestoreBtn();
    });
}

document.addEventListener("DOMContentLoaded", function() {
  acpInitPdfDropzone();
  acpInitVideoDropzone();
  window.addEventListener("pagehide", function() {
    if (acpMediaUploadInFlight || acpActiveVideoUid) {
      acpAbortVideoUpload(true);
    }
  });
  var linkInp = document.getElementById("acp-inline-link-input");
  if (linkInp) {
    linkInp.addEventListener("input", function() {
      if (typeof acpUpdateInlineEditStatus === "function") acpUpdateInlineEditStatus();
    });
    linkInp.addEventListener("keydown", function(ev) {
      if (ev.key === "Enter") {
        ev.preventDefault();
        ev.stopPropagation();
        acpApplyInlineLinkEdit();
      } else if (ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        linkInp.blur();
        acpDeselectInlineLink();
      }
    });
  }
  acpSyncInlineDockPosition();
  window.addEventListener("resize", acpSyncInlineDockPosition, { passive: true });
  acpBootstrapAuthSession();
  var params = new URLSearchParams(window.location.search);
  var siteParam = (params.get("site") || "").replace(/^sites\//, "");
  if (siteParam && (window.location.pathname === "/cockpit-app.html" || window.location.pathname.endsWith("/cockpit-app.html"))) {
    var iframe = document.getElementById("acp-widget-viewport");
    if (iframe) {
      iframe.setAttribute("src", "/" + siteParam + "/index.html");
    }
  }
  if (params.get("open") === "stoerer") {
    setTimeout(acpOpenStoererModal, 450);
  }
});

/* ======================================================= */
/* PAKET 2: SEKTIONEN VERSCHIEBEN & NEUE UNTERSEITE        */
/* ======================================================= */
function acpSetSectionMutationButtonsDisabled(disabled) {
  var isLocked = !!disabled || !!acpSectionReordering || !!acpSectionRemoving || !!acpDuplicatingSectionInFlight;
  var btns = document.querySelectorAll("#acp-sections-grid .acp-btn-reorder");
  for (var i = 0; i < btns.length; i++) {
    btns[i].disabled = isLocked || btns[i].hasAttribute("data-boundary-disabled");
  }
  var remBtns = document.querySelectorAll("#acp-sections-grid .acp-btn-remove-sec");
  for (var j = 0; j < remBtns.length; j++) {
    remBtns[j].disabled = isLocked || remBtns[j].hasAttribute("data-last-section-disabled");
  }
  var dupBtns = document.querySelectorAll("#acp-sections-grid .acp-btn-duplicate-sec");
  for (var k = 0; k < dupBtns.length; k++) {
    dupBtns[k].disabled = isLocked;
  }
  var rBtn = document.getElementById("acp-btn-reset-order");
  var cBtn = document.getElementById("acp-btn-commit-order");
  if (rBtn) rBtn.disabled = isLocked;
  if (cBtn) cBtn.disabled = isLocked;
}

function acpSetReorderButtonsDisabled(disabled) {
  acpSetSectionMutationButtonsDisabled(disabled);
}

function acpCollectRemoveWarnings(secObj, doc) {
  var warnings = [];
  if (!secObj) return warnings;
  var secId = secObj.id || "";
  var el = null;
  if (doc) {
    try {
      el = doc.querySelector('[data-section="' + secId + '"]') || doc.getElementById(secId);
    } catch (_) {}
  }
  var htmlStr = el ? (el.innerHTML || "") : (secObj.outerHTML || "");
  if (el ? !!el.querySelector("h1") : /<h1\b/i.test(htmlStr)) {
    warnings.push("Dieser Abschnitt enthält die Hauptüberschrift (H1) dieser Seite.");
  }
  if (el ? !!el.querySelector("form") : /<form\b/i.test(htmlStr)) {
    warnings.push("Dieser Abschnitt enthält ein Formular zur Anfrage oder Bewerbung.");
  }
  if (/wa\.me\//i.test(htmlStr)) {
    warnings.push("Dieser Abschnitt enthält einen direkten WhatsApp-Link (wa.me).");
  }
  if (doc && secId) {
    var targetIds = [secId];
    if (el) {
      var idEls = el.querySelectorAll("[id]");
      for (var k = 0; k < idEls.length; k++) {
        var cid = idEls[k].getAttribute("id");
        if (cid && targetIds.indexOf(cid) === -1) targetIds.push(cid);
      }
    }
    var hasExternalAnchorRef = false;
    var anchors = doc.querySelectorAll('a[href^="#"]');
    for (var a = 0; a < anchors.length; a++) {
      var anch = anchors[a];
      if (el && el.contains(anch)) continue;
      var hrefVal = (anch.getAttribute("href") || "").trim();
      if (hrefVal.length > 1) {
        var frag = hrefVal.slice(1);
        if (targetIds.indexOf(frag) !== -1) {
          hasExternalAnchorRef = true;
          break;
        }
      }
    }
    if (hasExternalAnchorRef) {
      warnings.push("Ein anderer Link oder Button auf dieser Seite verweist als Sprungziel (#" + secId + ") auf diesen Abschnitt.");
    }
  }
  return warnings;
}

function acpOpenRemoveSectionModal(secId) {
  if (acpIsLightMode()) return;
  if (typeof acpConfirmDiscardPendingSectionsChanges === "function" && !acpConfirmDiscardPendingSectionsChanges("eine Sektion zu entfernen")) return;
  if (acpIsLightMode() || acpSectionRemoving || acpSectionReordering) return;
  if (!secId || !/^[a-zA-Z0-9_-]+$/.test(String(secId))) return;
  var secObj = acpScannedSections.find(function(s) { return s.id === secId; });
  if (!secObj || !secObj.isMovable) {
    if (typeof acpShowToast === "function") {
      acpShowToast("Feste Layout-Bereiche können nicht entfernt werden.", 4000);
    }
    return;
  }
  var movableSecs = acpScannedSections.filter(function(s) { return !!s.isMovable; });
  if (movableSecs.length <= 1) {
    if (typeof acpShowToast === "function") {
      acpShowToast("Die letzte verbleibende Inhalts-Sektion einer Seite kann nicht entfernt werden.", 4500);
    }
    return;
  }

  var hasDirtyInline = (typeof acpDirtySections !== "undefined" && acpDirtySections && acpDirtySections.size > 0);
  var hasDirtyLink = (typeof acpHasPendingInlineLinkEdit === "function" && acpHasPendingInlineLinkEdit());
  if (hasDirtyInline || hasDirtyLink) {
    var okDirty = window.confirm(
      "Es gibt ungespeicherte Direkt-Bearbeitungen. Beim Entfernen der Sektion wird die Seite neu geladen und ungespeicherte Änderungen verfallen. Fortfahren?"
    );
    if (!okDirty) return;
  }

  var iframe = document.getElementById("acp-widget-viewport");
  var doc = null;
  try {
    doc = iframe ? (iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document)) : null;
  } catch (_) {}

  var nameEl = document.getElementById("acp-remove-sec-name");
  var metaEl = document.getElementById("acp-remove-sec-meta");
  var warnEl = document.getElementById("acp-remove-sec-warnings");
  var errEl = document.getElementById("acp-remove-section-error");
  var modal = document.getElementById("acp-remove-section-modal");
  if (!modal) return;

  if (nameEl) nameEl.textContent = secObj.title || secObj.id;
  if (metaEl) metaEl.textContent = "Bereichs-ID: " + secObj.id;

  var warns = acpCollectRemoveWarnings(secObj, doc);
  if (warnEl) {
    if (warns.length > 0) {
      warnEl.innerHTML =
        '<div style="font-weight:700; color:#fbbf24; margin-bottom:6px;">Wichtige Hinweise zu diesem Abschnitt:</div>' +
        '<ul style="margin:0; padding-left:18px; display:flex; flex-direction:column; gap:4px;">' +
        warns.map(function(w) { return '<li>' + acpEscapeHtml(w) + '</li>'; }).join("") +
        '</ul>';
      warnEl.style.display = "block";
    } else {
      warnEl.innerHTML = "";
      warnEl.style.display = "none";
    }
  }
  if (errEl) {
    errEl.style.display = "none";
    errEl.textContent = "";
  }

  acpPendingRemoveSecId = secId;
  modal.classList.add("is-open");
  modal.style.display = "flex";
  acpUpdateBodyModalClass();
}

function acpCloseRemoveSectionModal(force) {
  if (acpSectionRemoving && !force) return;
  var modal = document.getElementById("acp-remove-section-modal");
  var errEl = document.getElementById("acp-remove-section-error");
  if (modal) {
    modal.classList.remove("is-open");
    modal.style.display = "none";
  }
  if (errEl) {
    errEl.style.display = "none";
    errEl.textContent = "";
  }
  acpPendingRemoveSecId = "";
  acpUpdateBodyModalClass();
}

function acpSetRemoveModalControlsLocked(locked) {
  var confirmBtn = document.getElementById("acp-btn-confirm-remove-sec");
  var cancelBtn = document.getElementById("acp-btn-cancel-remove-sec");
  var closeBtn = document.getElementById("acp-btn-close-remove-modal");
  if (cancelBtn) cancelBtn.disabled = !!locked;
  if (closeBtn) closeBtn.disabled = !!locked;
  if (confirmBtn) {
    confirmBtn.disabled = !!locked;
    confirmBtn.innerHTML = locked
      ? '<span>Entferne Sektion...</span>'
      : '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg><span>Sektion dauerhaft entfernen</span>';
  }
}

function acpConfirmAndRemoveSection() {
  if (acpIsLightMode() || acpSectionRemoving || !acpPendingRemoveSecId) return;
  var secId = acpPendingRemoveSecId;
  if (!/^[a-zA-Z0-9_-]+$/.test(secId)) return;

  var iframe = document.getElementById("acp-widget-viewport");
  var targetFile = iframe ? acpGetActualIframeFile(iframe) : "index.html";
  var requestFile = targetFile;
  var clientSlug = acpResolveActiveClientSlug();
  if (!clientSlug || !targetFile) {
    if (typeof acpShowToast === "function") acpShowToast("Mandanten- oder Seiten-Kontext fehlt.", 5000);
    return;
  }

  var errEl = document.getElementById("acp-remove-section-error");
  if (errEl) {
    errEl.style.display = "none";
    errEl.textContent = "";
  }

  var requestId = (window.crypto && typeof window.crypto.randomUUID === "function")
    ? window.crypto.randomUUID()
    : ("rm-" + Date.now() + "-" + Math.random().toString(36).slice(2, 10));
  var reqGen = acpCurrentPageLoadGen;

  acpSectionRemoving = true;
  acpSetSectionMutationButtonsDisabled(true);
  acpSetRemoveModalControlsLocked(true);

  if (acpRemoveAbortCtrl) { try { acpRemoveAbortCtrl.abort(); } catch (_) {} }
  acpRemoveAbortCtrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
  var timeoutId = setTimeout(function() {
    if (acpRemoveAbortCtrl) { try { acpRemoveAbortCtrl.abort(); } catch (_) {} }
  }, 60000);

  acpFetchSectionHashes(targetFile, true)
  .then(function() {
    if (reqGen !== acpCurrentPageLoadGen) {
      throw new Error("Vorgang durch Seitenwechsel abgebrochen.");
    }
    var pageSha = acpPageBaseHashes[targetFile] || "";
    if (!/^[0-9a-f]{64}$/i.test(pageSha)) {
      throw new Error("Seiten-Hash fehlt. Bitte Vorschau neu laden.");
    }
    return fetch("/api/publish-career/remove-section", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client: clientSlug,
        file: targetFile,
        section_id: secId,
        expected_page_sha256: pageSha,
        request_id: requestId
      }),
      signal: acpRemoveAbortCtrl ? acpRemoveAbortCtrl.signal : undefined
    });
  })
  .then(function(res) {
    return res.json().then(function(j) {
      if (!res.ok) {
        var err = new Error((j && j.error) ? j.error : ("HTTP " + res.status));
        err.status = res.status;
        throw err;
      }
      return j;
    });
  })
  .then(function(data) {
    // Cache- & Hash-Invalidierung fuer requestFile immer durchfuehren, auch bei reqGen-Wechsel
    if (data && data.page_sha256) {
      acpPageBaseHashes[requestFile] = String(data.page_sha256).toLowerCase();
    }
    var existingPrefix = requestFile + "::";
    var baseKeys = Object.keys(acpSectionBaseHashes);
    for (var bk = 0; bk < baseKeys.length; bk++) {
      if (baseKeys[bk].indexOf(existingPrefix) === 0) {
        delete acpSectionBaseHashes[baseKeys[bk]];
      }
    }
    if (data && data.hashes) {
      var hKeys = Object.keys(data.hashes);
      for (var k = 0; k < hKeys.length; k++) {
        acpSectionBaseHashes[existingPrefix + hKeys[k]] = data.hashes[hKeys[k]];
      }
    }
    if (data && Array.isArray(data.movable_groups)) {
      acpMovableGroupsByFile[requestFile] = data.movable_groups;
    }
    acpInvalidatedFiles[requestFile] = true;

    if (reqGen !== acpCurrentPageLoadGen) return;

    if (data && Array.isArray(data.movable_groups)) {
      acpApplyMovableGroupsForFile(requestFile, data.movable_groups);
    }
    if (data && Array.isArray(data.movable_order)) {
      acpCommittedMovableOrder = data.movable_order.slice();
    }
    acpPendingSectionOrder = null;

    if (typeof acpDirtySections !== "undefined" && acpDirtySections && typeof acpDirtySections.clear === "function") {
      acpDirtySections.clear();
    }
    if (typeof acpDeselectInlineLink === "function") {
      acpDeselectInlineLink();
    }
    if (typeof acpSelectedSwapImage !== "undefined" && acpSelectedSwapImage && typeof acpCancelSwap === "function") {
      acpCancelSwap(true);
    }
    if (typeof acpDraftSavedClean !== "undefined") {
      acpDraftSavedClean = false;
    }
    if (typeof acpFormatNowCh === "function") {
      acpLastPublishedCh = acpFormatNowCh();
      acpJustPublishedAtCh = acpLastPublishedCh;
    }
    if (typeof acpUpdateInlineEditStatus === "function") {
      acpUpdateInlineEditStatus();
    }
    if (typeof acpCheckServerDraftForCurrentPage === "function") {
      acpCheckServerDraftForCurrentPage();
    }

    acpCloseRemoveSectionModal(true);

    if (typeof acpShowToast === "function") {
      acpShowToast("Sektion dauerhaft entfernt! In ca. 30 Sek. auf der Website sichtbar.", 4500);
    }
    if (iframe) {
      var onReloaded = function() {
        iframe.removeEventListener("load", onReloaded);
        delete acpInvalidatedFiles[requestFile];
        if (reqGen !== acpCurrentPageLoadGen) return;
        if (acpSectionsModalOpen) {
          acpScanAndRenderSections({ forceReset: true });
        }
      };
      iframe.addEventListener("load", onReloaded);
      var cleanSrc = (iframe.getAttribute("src") || iframe.src || "").split(/[?&]t=/)[0];
      if (cleanSrc) {
        iframe.src = cleanSrc + (cleanSrc.indexOf("?") === -1 ? "?" : "&") + "t=" + Date.now();
      }
    }
  })
  .catch(function(err) {
    if (reqGen !== acpCurrentPageLoadGen) return;
    if (err && err.name === "AbortError") {
      var tMsg = "Zeitüberschreitung (60s): Bitte Status prüfen und bei Bedarf erneut versuchen.";
      if (errEl) {
        errEl.textContent = tMsg;
        errEl.style.display = "block";
      }
      if (typeof acpShowToast === "function") {
        acpShowToast("<strong>" + acpEscapeHtml(tMsg) + "</strong>", 6000);
      }
      return;
    }
    console.error("[FastSite Studio] Fehler beim Entfernen der Sektion:", err);
    var msg = (err && err.message) ? err.message : String(err);
    if (errEl) {
      errEl.textContent = msg;
      errEl.style.display = "block";
    }
    if (typeof acpShowToast === "function") {
      acpShowToast("<strong>Entfernen fehlgeschlagen:</strong> " + acpEscapeHtml(msg), 6000);
    }
  })
  .finally(function() {
    clearTimeout(timeoutId);
    // Lock-Release IMMER vor reqGen-Check!
    acpSectionRemoving = false;
    acpRemoveAbortCtrl = null;
    acpSetRemoveModalControlsLocked(false);
    if (reqGen !== acpCurrentPageLoadGen) return;
    acpSetSectionMutationButtonsDisabled(false);
    acpUpdateSectionsOrderBar();
    if (acpSectionsModalOpen) {
      acpSyncDomOrderMetadata();
    }
  });
}

function acpCommitPendingSectionOrder() {
  if (acpIsLightMode() || acpSectionReordering) return;
  if (!Array.isArray(acpPendingSectionOrder) || acpPendingSectionOrder.length === 0) return;

  if (typeof acpDirtySections !== "undefined" && acpDirtySections && acpDirtySections.size > 0) {
    var okDiscard = window.confirm(
      "Es gibt ungespeicherte Direkt-Bearbeitungen. Beim Speichern der Reihenfolge wird die Seite neu geladen und ungespeicherte Textänderungen verfallen. Fortfahren?"
    );
    if (!okDiscard) return;
  }

  var iframe = document.getElementById("acp-widget-viewport");
  var targetFile = iframe ? acpGetActualIframeFile(iframe) : "index.html";
  var clientSlug = acpResolveActiveClientSlug();
  if (!clientSlug || !targetFile) {
    if (typeof acpShowToast === "function") acpShowToast("Mandanten- oder Seiten-Kontext fehlt.", 5000);
    return;
  }

  var orderToSend = acpPendingSectionOrder.slice();
  var requestId = "reord-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
  var reqGen = acpCurrentPageLoadGen;

  acpSectionReordering = true;
  acpSetReorderButtonsDisabled(true);
  acpUpdateSectionsOrderBar();

  if (acpReorderAbortCtrl) { try { acpReorderAbortCtrl.abort(); } catch (_) {} }
  acpReorderAbortCtrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
  var timeoutId = setTimeout(function() {
    if (acpReorderAbortCtrl) { try { acpReorderAbortCtrl.abort(); } catch (_) {} }
  }, 60000);

  acpFetchSectionHashes(targetFile, true)
  .then(function() {
    if (reqGen !== acpCurrentPageLoadGen) {
      throw new Error("Vorgang durch Seitenwechsel abgebrochen.");
    }
    var pageSha = acpPageBaseHashes[targetFile] || "";
    if (!/^[0-9a-f]{64}$/i.test(pageSha)) {
      throw new Error("Seiten-Hash fehlt. Bitte Vorschau neu laden.");
    }
    return fetch("/api/publish-career/reorder-section", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client: clientSlug,
        file: targetFile,
        order: orderToSend,
        expected_page_sha256: pageSha,
        request_id: requestId
      }),
      signal: acpReorderAbortCtrl ? acpReorderAbortCtrl.signal : undefined
    });
  })
  .then(function(res) {
    return res.json().then(function(j) {
      if (!res.ok) {
        var err = new Error((j && j.error) ? j.error : ("HTTP " + res.status));
        err.status = res.status;
        throw err;
      }
      return j;
    });
  })
  .then(function(data) {
    if (reqGen !== acpCurrentPageLoadGen) return;
    if (data && data.page_sha256) {
      acpPageBaseHashes[targetFile] = String(data.page_sha256).toLowerCase();
    }
    if (data && data.hashes) {
      var hKeys = Object.keys(data.hashes);
      for (var k = 0; k < hKeys.length; k++) {
        acpSectionBaseHashes[targetFile + "::" + hKeys[k]] = data.hashes[hKeys[k]];
      }
    }
    if (data && Array.isArray(data.movable_groups)) {
      acpApplyMovableGroupsForFile(targetFile, data.movable_groups);
    }
    if (data && Array.isArray(data.movable_order)) {
      acpCommittedMovableOrder = data.movable_order.slice();
    } else {
      acpCommittedMovableOrder = orderToSend.slice();
    }
    acpPendingSectionOrder = null;

    if (typeof acpDirtySections !== "undefined" && acpDirtySections && typeof acpDirtySections.clear === "function") {
      acpDirtySections.clear();
    }
    if (typeof acpFormatNowCh === "function") {
      acpLastPublishedCh = acpFormatNowCh();
      acpJustPublishedAtCh = acpLastPublishedCh;
    }
    if (typeof acpUpdateInlineEditStatus === "function") acpUpdateInlineEditStatus();
    if (typeof acpShowToast === "function") {
      acpShowToast("Reihenfolge online gestellt! In ca. 30 Sek. auf der Website sichtbar.", 4500);
    }
    if (iframe) {
      var onReloaded = function() {
        iframe.removeEventListener("load", onReloaded);
        if (reqGen !== acpCurrentPageLoadGen) return;
        if (acpSectionsModalOpen) {
          acpScanAndRenderSections({ forceReset: true });
        }
      };
      iframe.addEventListener("load", onReloaded);
      var cleanSrc = (iframe.getAttribute("src") || iframe.src || "").split(/[?&]t=/)[0];
      if (cleanSrc) {
        iframe.src = cleanSrc + (cleanSrc.indexOf("?") === -1 ? "?" : "&") + "t=" + Date.now();
      }
    }
  })
  .catch(function(err) {
    if (reqGen !== acpCurrentPageLoadGen) return;
    if (err && err.name === "AbortError") {
      if (typeof acpShowToast === "function") {
        acpShowToast("<strong>Zeitüberschreitung (60s):</strong> Bitte Status prüfen und bei Bedarf erneut versuchen.", 6000);
      }
      return;
    }
    console.error("[FastSite Studio] Fehler beim Speichern der Reihenfolge:", err);
    var msg = (err && err.message) ? err.message : String(err);
    if (typeof acpShowToast === "function") {
      acpShowToast("<strong>Reihenfolge fehlgeschlagen:</strong> " + acpEscapeHtml(msg), 6000);
    } else {
      alert(msg);
    }
  })
  .finally(function() {
    clearTimeout(timeoutId);
    acpSectionReordering = false;
    acpReorderAbortCtrl = null;
    if (reqGen !== acpCurrentPageLoadGen) return;
    acpSetReorderButtonsDisabled(false);
    acpUpdateSectionsOrderBar();
    if (acpSectionsModalOpen) {
      acpSyncDomOrderMetadata();
    }
  });
}

function acpReorderSection(secId, direction) {
  acpMoveSectionLocally(secId, direction);
}
function acpSlugifyClient(str) {
  return String(str || "")
    .trim()
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/\u00df/g, "ss")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "");
}

function acpOpenNewPageModal() {
  if (acpIsLightMode()) return;
  var modal = document.getElementById("acp-new-page-modal");
  var statusEl = document.getElementById("acp-np-airbag-status");
  if (statusEl) {
    statusEl.style.display = "none";
    statusEl.innerHTML = "";
  }
  acpNewPageSlugManual = false;
  acpNewPageTemplateManual = false;
  acpSelectNewPageTemplate("standard", false);
  var openApplyBtn = document.getElementById("acp-btn-apply-new-page");
  if (openApplyBtn) {
    openApplyBtn.disabled = false;
    openApplyBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg><span>Seite anlegen &amp; live schalten</span>';
  }
  acpOnNewPageTitleInput();
  acpSwitchNewPageMode(acpNewPageMode || "starter");
  if (modal) {
    modal.classList.add("is-open");
    modal.style.display = "flex";
  }
  acpUpdateBodyModalClass();
  setTimeout(function() {
    var tEl = document.getElementById("acp-np-title");
    if (tEl) tEl.focus();
  }, 60);
}

function acpCloseNewPageModal() {
  if (acpNewPageAbortCtrl) {
    try { acpNewPageAbortCtrl.abort(); } catch(_) {}
    acpNewPageAbortCtrl = null;
  }
  acpNewPageInFlight = false;
  var closeApplyBtn = document.getElementById("acp-btn-apply-new-page");
  if (closeApplyBtn) {
    closeApplyBtn.disabled = false;
    closeApplyBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg><span>Seite anlegen &amp; live schalten</span>';
  }
  var modal = document.getElementById("acp-new-page-modal");
  if (modal) {
    modal.classList.remove("is-open");
    modal.style.display = "none";
  }
  acpUpdateBodyModalClass();
}

function acpOnNewPageTitleInput() {
  var titleEl = document.getElementById("acp-np-title");
  var slugEl = document.getElementById("acp-np-slug");
  var prevEl = document.getElementById("acp-np-slug-preview");
  var titleVal = titleEl ? titleEl.value : "";
  if (slugEl && !acpNewPageSlugManual) {
    slugEl.value = acpSlugifyClient(titleVal);
  }
  var curSlug = slugEl ? acpSlugifyClient(slugEl.value) : "";
  if (prevEl) {
    prevEl.textContent = "Datei: " + (curSlug || "neue-seite") + ".html";
  }
  acpUpdateNewPageTemplateHint(titleVal, curSlug);
  if (acpNewPageMode === "ai") {
    var codeTa = document.getElementById("acp-np-sections-code");
    if (codeTa && codeTa.value && codeTa.value.trim()) acpUpdateNewPageCodeFeedback();
  }
}

function acpOnNewPageSlugInput() {
  acpNewPageSlugManual = true;
  var titleEl = document.getElementById("acp-np-title");
  var slugEl = document.getElementById("acp-np-slug");
  var prevEl = document.getElementById("acp-np-slug-preview");
  var titleVal = titleEl ? titleEl.value : "";
  var curSlug = slugEl ? acpSlugifyClient(slugEl.value) : "";
  if (prevEl) {
    prevEl.textContent = "Datei: " + (curSlug || "neue-seite") + ".html";
  }
  acpUpdateNewPageTemplateHint(titleVal, curSlug);
  if (acpNewPageMode === "ai") {
    var codeTa = document.getElementById("acp-np-sections-code");
    if (codeTa && codeTa.value && codeTa.value.trim()) acpUpdateNewPageCodeFeedback();
  }
}

function acpSelectNewPageTemplate(tpl, isManual) {
  acpNewPageTemplate = (tpl === "blog") ? "blog" : "standard";
  if (isManual === true) {
    acpNewPageTemplateManual = true;
  }
  var stdBtn = document.getElementById("acp-np-tpl-standard");
  var blogBtn = document.getElementById("acp-np-tpl-blog");
  var descEl = document.getElementById("acp-np-starter-desc");
  var hintEl = document.getElementById("acp-np-tpl-hint");
  if (stdBtn) {
    stdBtn.classList.toggle("is-active", acpNewPageTemplate === "standard");
    stdBtn.setAttribute("aria-checked", acpNewPageTemplate === "standard" ? "true" : "false");
  }
  if (blogBtn) {
    blogBtn.classList.toggle("is-active", acpNewPageTemplate === "blog");
    blogBtn.setAttribute("aria-checked", acpNewPageTemplate === "blog" ? "true" : "false");
  }
  if (descEl) {
    descEl.textContent = (acpNewPageTemplate === "blog")
      ? "Erstellt eine sofort einsatzbereite Blog-Seite im Design deines Betriebs mit 3 Beitrags-Karten, klickbaren Bildplatzhaltern und Aufklapp-Lesemodus. Neue Beiträge duplizierst du per Klick über '+ Darüber'."
      : "Erstellt eine saubere Unterseite mit Einstiegs-Bühne, 3 Schwerpunkten und Kontakt-Aufruf im Design deines Betriebs. Danach kannst du jeden Abschnitt direkt im Simulator anpassen.";
  }
  if (hintEl && (acpNewPageTemplate === "blog" || acpNewPageTemplateManual)) {
    hintEl.style.display = "none";
  }
}

function acpUpdateNewPageTemplateHint(titleVal, slugVal) {
  var hintEl = document.getElementById("acp-np-tpl-hint");
  if (!hintEl) return;
  var combined = String(titleVal || "") + " " + String(slugVal || "");
  var looksLikeBlog = /\b(?:blog|journal|magazin|neuigkeiten|aktuelles|news|ratgeber|beitraege|beiträge)\b/i.test(combined);
  var show = (acpNewPageMode === "starter") && (acpNewPageTemplate === "standard") && !acpNewPageTemplateManual && looksLikeBlog;
  hintEl.style.display = show ? "flex" : "none";
}

function acpSwitchNewPageMode(mode) {
  acpNewPageMode = (mode === "ai") ? "ai" : "starter";
  var tabS = document.getElementById("acp-np-tab-starter");
  var tabA = document.getElementById("acp-np-tab-ai");
  var panS = document.getElementById("acp-np-panel-starter");
  var panA = document.getElementById("acp-np-panel-ai");
  if (tabS) tabS.classList.toggle("is-active", acpNewPageMode === "starter");
  if (tabA) tabA.classList.toggle("is-active", acpNewPageMode === "ai");
  if (panS) panS.style.display = (acpNewPageMode === "starter") ? "block" : "none";
  if (panA) panA.style.display = (acpNewPageMode === "ai") ? "block" : "none";
  var titleEl = document.getElementById("acp-np-title");
  var slugEl = document.getElementById("acp-np-slug");
  acpUpdateNewPageTemplateHint(titleEl ? titleEl.value : "", slugEl ? slugEl.value : "");
}

function acpExtractClientCssContextFromIframe() {
  var classSet = {};
  var tokensList = [];
  var iframe = document.getElementById("acp-widget-viewport");
  var doc = null;
  try {
    doc = iframe ? (iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document)) : null;
  } catch (_) {}

  var interestingRe = /(?:section|container|inner|wrap|kicker|title|desc|lead|card|grid|btn|cta|hero|pillar|teaser)/i;
  if (doc && doc.body) {
    var els = doc.querySelectorAll("[class]");
    for (var i = 0; i < els.length && Object.keys(classSet).length < 40; i++) {
      var clsAttr = els[i].getAttribute("class") || "";
      var parts = clsAttr.split(/\s+/);
      for (var p = 0; p < parts.length; p++) {
        var c = parts[p].trim();
        if (c && c.indexOf("acp-") !== 0 && interestingRe.test(c)) {
          classSet["." + c] = true;
        }
      }
    }
    var styleTags = doc.querySelectorAll("style");
    var varSeen = {};
    for (var s = 0; s < styleTags.length; s++) {
      var cssTxt = styleTags[s].textContent || "";
      var mVar;
      var varRe = /(--[a-zA-Z0-9_-]+)\s*:\s*([^;}{\n]+)/g;
      while ((mVar = varRe.exec(cssTxt)) !== null && tokensList.length < 12) {
        var vn = mVar[1];
        if (!varSeen[vn] && /bg|accent|primary|text|ink|surface|border|font/i.test(vn)) {
          varSeen[vn] = true;
          tokensList.push(vn + ": " + mVar[2].trim());
        }
      }
    }
  }
  var classes = Object.keys(classSet);
  if (classes.length === 0) {
    classes = [".section-wrap", ".section-inner", ".section-kicker", ".section-title", ".section-desc", ".content-card", ".btn-cta"];
  }
  return {
    classes: classes.slice(0, 28),
    tokens: tokensList
  };
}

function acpCopyNewPageCoachPrompt() {
  var titleEl = document.getElementById("acp-np-title");
  var slugEl = document.getElementById("acp-np-slug");
  var kickerEl = document.getElementById("acp-np-kicker");
  var descEl = document.getElementById("acp-np-description");

  var pageTitle = (titleEl && titleEl.value.trim()) ? titleEl.value.trim() : "Neue Unterseite";
  var slug = (slugEl && slugEl.value.trim()) ? acpSlugifyClient(slugEl.value) : acpSlugifyClient(pageTitle);
  var kicker = (kickerEl && kickerEl.value.trim()) ? kickerEl.value.trim() : "ÜBERBLICK";
  var desc = (descEl && descEl.value.trim()) ? descEl.value.trim() : "";

  var profile = window.ACP_CLIENT_PROFILE || {};
  var companyName = profile.company_name || profile.name || "unser Betrieb";
  var industryLabel = profile.industry_label || "Schweizer Unternehmens-Website";
  var promptRules = (profile.prompt_rules && profile.prompt_rules.length > 0)
    ? profile.prompt_rules.join("\n")
    : "- Schweizer Hochdeutsch (100% 'ss' statt Eszett, keine englischen Gedankenstriche '\u2014').";

  var cssCtx = acpExtractClientCssContextFromIframe();
  var classesLine = cssCtx.classes.join(", ");
  var tokensLine = cssCtx.tokens.length > 0 ? ("\nVORHANDENE CSS-TOKENS:\n- " + cssCtx.tokens.join("\n- ") + "\n") : "";

  var prompt =
"================================================================================\n" +
"AUFGABE: NEUE FASTSITE-UNTERSEITE ERSTELLEN (" + pageTitle + " / " + (slug || "neue-seite") + ".html)\n" +
"================================================================================\n\n" +
"Du bist mein persönlicher FastSite Seiten-Coach für " + companyName + " (" + industryLabel + ").\n" +
"Erstelle den vollständigen Inhaltsbereich (2 bis 4 eigenständige <section>-Blöcke) für unsere neue Unterseite:\n" +
"- Seitentitel: " + pageTitle + "\n" +
"- Kicker: " + kicker + "\n" +
(desc ? ("- Kurzbeschreibung: " + desc + "\n") : "") +
"\n" +
"ECHTE CSS-KLASSEN DIESER KUNDEN-WEBSITE (DIREKT NUTZEN):\n" +
classesLine + "\n" +
tokensLine + "\n" +
"SPRACH- & DESIGN-DOKTRIN:\n" +
promptRules + "\n" +
"- Maximal 1 <h1> in der ersten Sektion, alle weiteren Sektionen nutzen <h2>/<h3>.\n" +
"- Jede Sektion benötigt ein eindeutiges data-section=\"...\" und id=\"...\" Attribut.\n" +
"- Keine Header-, Nav- oder Footer-Blöcke ausgeben – diese klont FastSite automatisch!\n" +
acpBuildWebsiteContractBlock({
  activeFile: "index.html",
  newPageSlug: slug || "neue-seite",
  cssCtx: cssCtx
}) + "\n\n" +
"================================================================================\n" +
"VERBINDLICHER CODE-EXPORT-VERTRAG (WENN DU DEN CODE AUSGIBST):\n" +
"================================================================================\n" +
"- Gib AUSSCHLIESSLICH einen oder mehrere saubere <section data-section=\"...\" id=\"...\">...</section>-Blöcke zurück.\n" +
"- STRIKT VERBOTEN: <style>, <script>, <!DOCTYPE>, <html>, <head>, <body>, <iframe>, <link>, <meta>, <header>, <footer> sowie Inline-Event-Handler (onload/onerror/onclick) – diese werden vom FastSite-Airbag blockiert!\n" +
"- Halte dich strikt an den oben genannten Website-Vertrag.";

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(prompt).then(function() {
      if (typeof acpShowToast === "function") {
        acpShowToast("KI-Prompt für neue Unterseite mit echten Kunden-Klassen kopiert!", 4000);
      }
    }).catch(function() {
      window.prompt("Kopiere diesen Prompt:", prompt);
    });
  } else {
    window.prompt("Kopiere diesen Prompt:", prompt);
  }
}

function acpNormalizeAndValidateMultiSections(rawInput, baseSlug) {
  if (!rawInput || !String(rawInput).trim()) {
    return { ok: false, error: "Das Code-Feld ist noch leer. Bitte füge mindestens eine <section> ein." };
  }
  var clean = String(rawInput).trim();
  var fenceMatch = clean.match(/```(?:html|xml)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1].trim()) {
    clean = fenceMatch[1].trim();
  } else {
    var tagStart = clean.search(/<(section|div)\b/i);
    if (tagStart > 0) {
      var prefixTxt = clean.slice(0, tagStart);
      if (!/<(script|style|iframe|object|embed|meta|base|link|!doctype|html|head|body)\b/i.test(prefixTxt)) {
        var allCloses = clean.match(/<\/(section|div)>/gi);
        if (allCloses && allCloses.length > 0) {
          var lastClose = allCloses[allCloses.length - 1];
          var lastIdx = clean.lastIndexOf(lastClose);
          if (lastIdx > tagStart) {
            clean = clean.substring(tagStart, lastIdx + lastClose.length).trim();
          }
        }
      }
    }
  }
  clean = clean.replace(/^(?:html|xml)\s*\n?/i, "").trim();

  var cleanSlug = String(baseSlug || "").trim().toLowerCase();
  var sharedCheck = acpRunSharedSectionChecks(clean, "", { mode: "new-page", newPageSlug: cleanSlug });
  if (!sharedCheck.ok) {
    return sharedCheck;
  }

  var secCount = (clean.match(/<section\b/gi) || []).length;
  var divSecCount = (clean.match(/<div\b[^>]*data-section=/gi) || []).length;
  if (secCount + divSecCount === 0) {
    return { ok: false, code: "NO_SECTION_ROOT", mode: "new-page", newPageSlug: cleanSlug, issues: ["Bitte mindestens einen <section data-section=\"...\">...</section>-Block einfügen."], error: "Bitte mindestens einen <section data-section=\"...\">...</section>-Block einfügen." };
  }
  return { ok: true, html: clean, sectionCount: secCount + divSecCount, mode: "new-page", newPageSlug: cleanSlug };
}

function acpUpdateNewPageCodeFeedback() {
  var ta = document.getElementById("acp-np-sections-code");
  var fb = document.getElementById("acp-np-code-feedback");
  var statusEl = document.getElementById("acp-np-airbag-status");
  if (!ta || !fb) return;
  var val = ta.value.trim();
  if (!val) {
    fb.style.color = "#94a3b8";
    fb.textContent = "Noch keine Sektionen eingefügt.";
    if (statusEl) { statusEl.style.display = "none"; statusEl.innerHTML = ""; }
    return;
  }
  var slugEl = document.getElementById("acp-np-slug");
  var titleEl = document.getElementById("acp-np-title");
  var curSlug = acpSlugifyClient((slugEl && slugEl.value.trim()) ? slugEl.value : (titleEl ? titleEl.value : "")) || "";
  var res = acpNormalizeAndValidateMultiSections(val, curSlug);
  var npUiOpts = acpMakeAirbagModalUiOpts("new-page", ta, statusEl, {
    isBusy: function() { return Boolean(acpNewPageInFlight); },
    validateFn: function(v) { return acpNormalizeAndValidateMultiSections(v, curSlug); },
    onSuccess: function(reval) {
      fb.style.color = "#10b981";
      fb.textContent = reval.sectionCount + " gültige Sektion(en) erkannt (" + ta.value.length + " Zeichen). Bereit zum Anlegen.";
    }
  });
  if (!res.ok) {
    fb.style.color = "#ef4444";
    fb.textContent = res.error;
    if (statusEl) {
      acpRenderAirbagStatusMessage(statusEl, "error", "Airbag-Schranke:", res.error, res, null, npUiOpts);
    }
  } else {
    fb.style.color = "#10b981";
    fb.textContent = res.sectionCount + " gültige Sektion(en) erkannt (" + val.length + " Zeichen). Bereit zum Anlegen.";
    if (statusEl) { statusEl.style.display = "none"; statusEl.innerHTML = ""; }
  }
}

function acpSubmitNewPage() {
  if (acpIsLightMode()) return;
  if (acpNewPageInFlight) return;

  var titleEl = document.getElementById("acp-np-title");
  var slugEl = document.getElementById("acp-np-slug");
  var kickerEl = document.getElementById("acp-np-kicker");
  var descEl = document.getElementById("acp-np-description");
  var addNavEl = document.getElementById("acp-np-add-nav");
  var navLblEl = document.getElementById("acp-np-nav-label");
  var codeEl = document.getElementById("acp-np-sections-code");
  var statusEl = document.getElementById("acp-np-airbag-status");
  var applyBtn = document.getElementById("acp-btn-apply-new-page");

  var title = titleEl ? titleEl.value.trim() : "";
  var slugRaw = slugEl ? slugEl.value.trim() : "";
  var slug = acpSlugifyClient(slugRaw || title);
  var kicker = kickerEl ? kickerEl.value.trim() : "";
  var description = descEl ? descEl.value.trim() : "";
  var addToNav = !!(addNavEl && addNavEl.checked);
  var navLabel = (navLblEl && navLblEl.value.trim()) ? navLblEl.value.trim() : title;

  if (!title || title.length < 2) {
    acpRenderAirbagStatusMessage(statusEl, "error", "Eingabe fehlt:", "Bitte einen Seitentitel (mindestens 2 Zeichen) eingeben.");
    return;
  }
  if (!/^[a-z0-9][a-z0-9-]{1,48}$/.test(slug)) {
    acpRenderAirbagStatusMessage(statusEl, "error", "Ungültiger Slug:", "Bitte einen gültigen URL-Slug (nur Kleinbuchstaben, Zahlen, Bindestrich) angeben.");
    return;
  }

  var sectionsHtml = "";
  if (acpNewPageMode === "ai") {
    var rawCode = codeEl ? codeEl.value.trim() : "";
    var val = acpNormalizeAndValidateMultiSections(rawCode, slug);
    if (!val.ok) {
      acpRenderAirbagStatusMessage(statusEl, "error", "Airbag-Schranke:", val.error, val);
      return;
    }
    sectionsHtml = val.html;
  }

  var clientSlug = acpResolveActiveClientSlug();
  if (!clientSlug) {
    acpRenderAirbagStatusMessage(statusEl, "error", "Sicherheits-Sperre:", "Mandanten-Kennung ungültig oder nicht geladen.");
    return;
  }

  var npReqGen = acpCurrentPageLoadGen;
  acpNewPageInFlight = true;
  if (acpNewPageAbortCtrl) { try { acpNewPageAbortCtrl.abort(); } catch(_) {} }
  var localNpCtrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
  acpNewPageAbortCtrl = localNpCtrl;
  var timeoutId = setTimeout(function() {
    if (localNpCtrl) { try { localNpCtrl.abort(); } catch(_) {} }
  }, 35000);

  if (applyBtn) {
    applyBtn.disabled = true;
    applyBtn.innerHTML = "<span>Seite wird erstellt &amp; live geschaltet...</span>";
  }
  acpRenderAirbagStatusMessage(statusEl, "warn", "Erstellung läuft:", "Klone Kunden-Design und speichere " + slug + ".html...");

  var npPayload = {
    client: clientSlug,
    title: title,
    slug: slug,
    kicker: kicker,
    description: description,
    add_to_nav: addToNav,
    nav_label: navLabel,
    sections_html: sectionsHtml
  };
  if (acpNewPageMode !== "ai") {
    npPayload.page_template = (acpNewPageTemplate === "blog") ? "blog" : "standard";
  }

  fetch("/api/publish-career/create-page", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(npPayload),
    signal: localNpCtrl ? localNpCtrl.signal : undefined
  })
  .then(function(res) {
    return res.json().then(function(j) {
      if (!res.ok) {
        var err = new Error((j && j.error) ? j.error : ("HTTP " + res.status));
        err.status = res.status;
        err.payload = j;
        throw err;
      }
      return j;
    });
  })
  .then(function(data) {
    if (npReqGen !== acpCurrentPageLoadGen) return;
    if (!data || !data.ok || !data.page) {
      throw new Error("Ungültige Server-Antwort beim Erstellen der Seite.");
    }
    if (typeof ACP_STELLEN !== "undefined" && Array.isArray(ACP_STELLEN)) {
      var exists = ACP_STELLEN.some(function(it) { return it && it.id === data.page.id; });
      if (!exists) ACP_STELLEN.push(data.page);
    }
    acpCloseNewPageModal();
    var dirModal = document.getElementById("acp-directory-modal");
    if (dirModal && dirModal.classList.contains("is-open")) {
      acpToggleDirectoryModal();
    }
    if (typeof renderJobPicker === "function") renderJobPicker();
    if (typeof renderDirectoryTable === "function") renderDirectoryTable();
    acpSwitchJob(data.page.id, true);

    var toastMsg = data.message || ("Unterseite '" + data.page.datei + "' angelegt.");
    if (data.nav_note && !data.nav_added) {
      toastMsg += " (" + data.nav_note + ")";
    }
    if (typeof acpShowToast === "function") {
      acpShowToast(acpEscapeHtml(toastMsg), 5500);
    }
  })
  .catch(function(err) {
    if (npReqGen !== acpCurrentPageLoadGen) return;
    if (err && err.name === "AbortError") {
      acpRenderAirbagStatusMessage(statusEl, "error", "Zeitüberschreitung:", "Anfrage nach 35s abgebrochen. Bitte erneut versuchen.");
      return;
    }
    var errMsg = (err && err.message) ? err.message : String(err);
    var srvVal = acpBuildServerAirbagValidationObj(err && err.payload, errMsg, { mode: "new-page", newPageSlug: slug });
    var npSrvUiOpts = acpMakeAirbagModalUiOpts("new-page", codeEl, statusEl, {
      isBusy: function() { return Boolean(acpNewPageInFlight); },
      validateFn: function(v) { return acpNormalizeAndValidateMultiSections(v, slug); },
      onSuccess: function(reval) {
        var fbEl = document.getElementById("acp-np-code-feedback");
        if (fbEl) {
          fbEl.style.color = "#10b981";
          fbEl.textContent = reval.sectionCount + " gültige Sektion(en) erkannt (" + (codeEl ? codeEl.value.length : 0) + " Zeichen). Bereit zum Anlegen.";
        }
      }
    });
    acpRenderAirbagStatusMessage(statusEl, "error", "Fehler:", errMsg, srvVal, null, npSrvUiOpts);
  })
  .finally(function() {
    clearTimeout(timeoutId);
    if (acpNewPageAbortCtrl === localNpCtrl) {
      acpNewPageInFlight = false;
      acpNewPageAbortCtrl = null;
      if (applyBtn) {
        applyBtn.disabled = false;
        applyBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg><span>Seite anlegen &amp; live schalten</span>';
      }
    }
  });
}

(function() {
  function hookNewSecInputReset() {
    var newTa = document.getElementById("acp-new-sec-code-input");
    if (newTa && !newTa._acpResetHooked) {
      newTa._acpResetHooked = true;
      var clearIfEmpty = function() {
        var st = document.getElementById("acp-new-airbag-status");
        if (st && (!newTa.value || !newTa.value.trim())) {
          st.style.display = "none";
          st.innerHTML = "";
        }
      };
      newTa.addEventListener("input", clearIfEmpty);
      newTa.addEventListener("paste", function() { setTimeout(clearIfEmpty, 30); });
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", hookNewSecInputReset);
  } else {
    hookNewSecInputReset();
  }

  function hookDraftCheck() {
    var fr = document.getElementById("acp-widget-viewport");
    if (fr && !fr._acpDraftHooked) {
      fr._acpDraftHooked = true;
      fr.addEventListener("load", function() {
        setTimeout(function() {
          if (typeof acpCheckServerDraftForCurrentPage === "function") acpCheckServerDraftForCurrentPage();
        }, 350);
      });
    }
    setTimeout(function() {
      if (typeof acpCheckServerDraftForCurrentPage === "function") acpCheckServerDraftForCurrentPage();
    }, 800);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", hookDraftCheck);
  else hookDraftCheck();
})();


// =======================================================
// VISUELLES KORREKTUR- & FEEDBACK-SYSTEM (STUFE 1)
// =======================================================
var acpReviewState = {
  active: false,
  drawerOpen: false,
  canShow: false,
  isInternal: false,
  siteEnabled: false,
  siteSlug: "",
  viewport: "desktop",
  pins: [],
  approxPinIds: {},
  statusTab: "open",
  visFilter: "all",
  truncated: false,
  nextAfterPin: null,
  fetchSeq: 0,
  abortCtrl: null,
  pendingPinIds: {},
  confirmDeletePinId: null,
  savingDraft: false,
  composerOpen: false,
  composerVisibility: "internal",
  composerKind: "correction",
  draftAudio: null,
  replyDraftAudio: null,
  recordingActive: false,
  recordingTarget: null,
  mediaRecorder: null,
  mediaStream: null,
  recordingChunks: [],
  recordingStartedAt: 0,
  recordingTimerId: null,
  transcribingTarget: null,
  transcribeAbortCtrl: null,
  transcribeSeq: 0,
  expandedPinIds: {},
  replyOpenPinId: null,
  replyPendingPinIds: {},
  archivedLoaded: false,
  archivingResolved: false,
  draft: null,
  dragSession: null,
  touchRectArmed: false,
  highlightedPinId: null,
  pendingJumpPinId: null,
  prevInlineEdit: false,
  prevInspector: false,
  origLightHintHtml: null,
  autoBootedFromQuery: false
};

function acpStripReviewUiFromClone(root) {
  if (!root || !root.querySelectorAll) return;
  if (typeof acpStripAllEditorArtifactsFromNode === "function") acpStripAllEditorArtifactsFromNode(root);
  try {
    var uiNodes = root.querySelectorAll('#acp-review-pin-layer, #acp-review-pin-style, [data-acp-review-ui="1"]');
    for (var i = 0; i < uiNodes.length; i++) {
      if (uiNodes[i] && uiNodes[i].parentNode) uiNodes[i].parentNode.removeChild(uiNodes[i]);
    }
    var ceNodes = root.querySelectorAll('[data-acp-review-prev-ce]');
    for (var j = 0; j < ceNodes.length; j++) {
      ceNodes[j].removeAttribute("data-acp-review-prev-ce");
    }
    if (root.classList) root.classList.remove("acp-review-mode-active");
    if (root.body && root.body.classList) root.body.classList.remove("acp-review-mode-active");
  } catch (_) {}
}

function acpUpdateReviewTopbarOffset() {
  try {
    var bar = document.querySelector(".acp-cockpit-bar");
    var inlineDock = document.getElementById("acp-inline-edit-dock");
    var swapDock = document.getElementById("acp-swap-dock");
    var barRect = bar ? bar.getBoundingClientRect() : null;
    var topPx = barRect ? Math.round(Math.max(barRect.bottom || 0, bar.offsetHeight || 58)) : 58;
    [inlineDock, swapDock].forEach(function(el) {
      if (el && window.getComputedStyle(el).display !== "none") {
        var er = el.getBoundingClientRect();
        var eh = Math.max(er ? er.height : 0, el.offsetHeight || 0);
        if (eh > 0 && er && er.bottom < (window.innerHeight * 0.5)) {
          topPx = Math.max(topPx, Math.round(er.bottom), Math.round((bar ? bar.offsetHeight : 58) + eh));
        }
      }
    });
    topPx = Math.max(48, topPx);
    if (document.documentElement) {
      document.documentElement.style.setProperty("--acp-topbar-h", topPx + "px");
    }
  } catch (_) {}
}

function acpGenerateReviewIdemKey() {
  try {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return "rev_" + window.crypto.randomUUID().replace(/-/g, "");
    }
  } catch (_) {}
  return "rev_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 12);
}

function acpGetReviewIframeDoc() {
  var frame = document.getElementById("acp-widget-viewport");
  if (!frame) return null;
  try {
    return frame.contentDocument || (frame.contentWindow && frame.contentWindow.document) || null;
  } catch (_) {
    return null;
  }
}

function acpGetCurrentReviewPageName() {
  var frame = document.getElementById("acp-widget-viewport");
  if (frame && typeof acpGetActualIframeFile === "function") {
    var f = String(acpGetActualIframeFile(frame) || "").trim();
    if (f) return f;
  }
  var job = (typeof getActiveJob === "function") ? getActiveJob() : null;
  return (job && job.datei) ? String(job.datei) : "index.html";
}

function acpNormalizeReviewPageCmp(val) {
  return String(val || "index.html").split("?")[0].split("#")[0].replace(/^\/+/, "").toLowerCase() || "index.html";
}

function acpUpdateReviewCountsUi() {
  var openCount = 0;
  var resolvedCount = 0;
  var archivedCount = 0;
  for (var i = 0; i < acpReviewState.pins.length; i++) {
    var p = acpReviewState.pins[i];
    if (!p) continue;
    if (p.status === "resolved") resolvedCount++;
    else if (p.status === "archived") archivedCount++;
    else openCount++;
  }
  var openEl = document.getElementById("acp-review-count-open");
  var resEl = document.getElementById("acp-review-count-resolved");
  var archEl = document.getElementById("acp-review-count-archived");
  if (openEl) openEl.textContent = String(openCount);
  if (resEl) resEl.textContent = String(resolvedCount);
  if (archEl) archEl.textContent = String(archivedCount);

  var archBar = document.getElementById("acp-review-archive-bar");
  if (archBar) {
    var canArch = acpReviewState.isInternal || (acpReviewState.effectiveRole === "client_owner");
    archBar.hidden = !(acpReviewState.statusTab === "resolved" && resolvedCount > 0 && canArch);
  }

  var badgeEl = document.getElementById("acp-review-btn-badge");
  if (badgeEl) {
    badgeEl.textContent = String(openCount);
    badgeEl.hidden = openCount <= 0;
  }
}

function acpInitReviewPinsFromAuth(me, matchedSite) {
  var btn = document.getElementById("acp-btn-toggle-review-pins");
  var badge = document.getElementById("acp-review-btn-badge");
  if (!me || window.WP_AUTH_STATE !== "ok" || !matchedSite || !matchedSite.slug) {
    acpReviewState.canShow = false;
    acpReviewState.siteSlug = "";
    if (btn) btn.hidden = true;
    var helpBtn0 = document.getElementById("acp-btn-review-video-help");
    if (helpBtn0) helpBtn0.hidden = true;
    if (badge) badge.hidden = true;
    return;
  }

  var effRole = String(matchedSite.effective_role || me.highest_role || "");
  var isInternal = (
    effRole === "platform_owner" ||
    effRole === "platform_staff" ||
    effRole === "agency_owner" ||
    effRole === "agency_staff"
  );
  var siteEnabled = (matchedSite.review_pins_enabled === true);
  // Striktes WYSIWYG-Light-Mode-Gate: in ?mode=light entscheidet ausschliesslich review_pins_enabled
  var canShow = acpIsLightMode() ? siteEnabled : (isInternal || siteEnabled);

  acpReviewState.isInternal = isInternal;
  acpReviewState.effectiveRole = effRole;
  acpReviewState.siteEnabled = siteEnabled;
  acpReviewState.siteSlug = String(matchedSite.slug || "").trim();
  acpReviewState.canShow = Boolean(canShow);

  var stage = document.getElementById("acp-studio-stage");
  acpReviewState.viewport = (stage && stage.classList.contains("is-mobile-device")) ? "mobile" : "desktop";

  var visFilterWrap = document.getElementById("acp-review-vis-filter");
  if (visFilterWrap) visFilterWrap.hidden = !isInternal;

  var guideLink = document.getElementById("acp-review-guide-link");
  var guideLbl = document.getElementById("acp-review-guide-label");
  if (guideLink) {
    var showPartnerGuide = Boolean(isInternal && !acpIsLightMode());
    guideLink.href = showPartnerGuide
      ? "https://vorschau.fastsite.ch/reports/fastsite-korrektur-modus-partner-leitfaden.pdf"
      : "https://vorschau.fastsite.ch/reports/fastsite-korrektur-modus-kunden-anleitung.pdf";
    if (guideLbl) {
      guideLbl.textContent = showPartnerGuide ? "Partner-Leitfaden (PDF)" : "Kurzanleitung (PDF)";
    }
  }

  if (!canShow) {
    if (btn) btn.hidden = true;
    if (badge) badge.hidden = true;
    if (acpReviewState.active) acpSetReviewMode(false);
    return;
  }

  if (btn) btn.hidden = false;
  var helpBtn1 = document.getElementById("acp-btn-review-video-help");
  if (helpBtn1) helpBtn1.hidden = !acpReviewState.canShow;
  var initOpen = (typeof matchedSite.review_pins_open_count === "number" && matchedSite.review_pins_open_count > 0)
    ? matchedSite.review_pins_open_count
    : 0;
  if (badge) {
    if (initOpen > 0) {
      badge.hidden = false;
      badge.textContent = String(initOpen);
    } else {
      badge.hidden = true;
      badge.textContent = "0";
    }
  }

  try {
    var usp = new URLSearchParams(window.location.search || "");
    if (!acpReviewState.autoBootedFromQuery && usp.get("review") === "1") {
      acpReviewState.autoBootedFromQuery = true;
      acpSetReviewMode(true);
    }
  } catch (_) {}
}

function acpToggleReviewMode() {
  if (!acpReviewState.canShow) return;
  acpSetReviewMode(!acpReviewState.active);
}

function acpToggleReviewTouchRectMode() {
  acpReviewState.touchRectArmed = !acpReviewState.touchRectArmed;
  var tBtn = document.getElementById("acp-btn-review-touch-rect");
  if (tBtn) {
    tBtn.classList.toggle("is-active", acpReviewState.touchRectArmed);
    tBtn.setAttribute("aria-pressed", acpReviewState.touchRectArmed ? "true" : "false");
  }
  var doc = acpGetReviewIframeDoc();
  if (doc && doc.body) {
    doc.body.classList.toggle("acp-review-touch-rect-armed", acpReviewState.touchRectArmed);
  }
}

function acpSetReviewStatusTab(status) {
  acpReviewState.statusTab = (status === "resolved" || status === "archived") ? status : "open";
  var tabs = [
    ["open", "acp-review-tab-open"],
    ["resolved", "acp-review-tab-resolved"],
    ["archived", "acp-review-tab-archived"]
  ];
  for (var i = 0; i < tabs.length; i++) {
    var el = document.getElementById(tabs[i][1]);
    if (el) {
      var act = (acpReviewState.statusTab === tabs[i][0]);
      el.classList.toggle("is-active", act);
      el.setAttribute("aria-selected", act ? "true" : "false");
    }
  }
  acpUpdateReviewCountsUi();
  if (acpReviewState.statusTab === "archived" && !acpReviewState.archivedLoaded) {
    acpFetchArchivedReviewPins();
  }
  acpRenderReviewDrawer();
  acpSyncReviewOverlaySizeAndPins();
}

function acpSetReviewVisFilter(vis) {
  acpReviewState.visFilter = (vis === "client" || vis === "internal") ? vis : "all";
  var ids = { all: "acp-review-vis-all", client: "acp-review-vis-client", internal: "acp-review-vis-internal" };
  Object.keys(ids).forEach(function(k) {
    var b = document.getElementById(ids[k]);
    if (b) b.classList.toggle("is-active", acpReviewState.visFilter === k);
  });
  acpRenderReviewDrawer();
  acpSyncReviewOverlaySizeAndPins();
}

function acpSuspendIframeEditorsForReview(doc) {
  if (!doc || !doc.body) return;
  try {
    var editStyle = doc.getElementById("acp-inline-edit-styles");
    if (editStyle) editStyle.disabled = true;
    var ceEls = doc.querySelectorAll('[contenteditable="true"], [data-acp-editable="true"]');
    for (var i = 0; i < ceEls.length; i++) {
      var el = ceEls[i];
      if (el.getAttribute("contenteditable") === "true") {
        el.setAttribute("data-acp-review-prev-ce", "1");
        el.setAttribute("contenteditable", "false");
      }
    }
  } catch (_) {}
}

function acpRestoreIframeEditorsAfterReview(doc) {
  if (!doc || !doc.body) return;
  try {
    var editStyle = doc.getElementById("acp-inline-edit-styles");
    if (editStyle) editStyle.disabled = false;
    var prevEls = doc.querySelectorAll('[data-acp-review-prev-ce="1"]');
    for (var i = 0; i < prevEls.length; i++) {
      prevEls[i].setAttribute("contenteditable", "true");
      prevEls[i].removeAttribute("data-acp-review-prev-ce");
    }
  } catch (_) {}
}

function acpSetReviewMode(active) {
  var nextActive = Boolean(active && acpReviewState.canShow);
  if (nextActive === acpReviewState.active) return;

  if (!nextActive && typeof acpStopAllReviewMedia === "function") acpStopAllReviewMedia();
  acpReviewState.active = nextActive;
  acpReviewState.drawerOpen = nextActive;
  acpReviewState.touchRectArmed = false;
  var tBtn = document.getElementById("acp-btn-review-touch-rect");
  if (tBtn) {
    tBtn.classList.remove("is-active");
    tBtn.setAttribute("aria-pressed", "false");
  }

  var btn = document.getElementById("acp-btn-toggle-review-pins");
  if (btn) {
    btn.classList.toggle("is-active", nextActive);
    btn.setAttribute("aria-pressed", nextActive ? "true" : "false");
  }

  var drawer = document.getElementById("acp-review-drawer");
  if (drawer) {
    acpUpdateReviewTopbarOffset();
    drawer.hidden = !nextActive;
    if (nextActive) setTimeout(acpUpdateReviewTopbarOffset, 320);
  }
  if (document.body) {
    document.body.classList.toggle("acp-review-drawer-open", nextActive);
  }

  var hintBadge = document.getElementById("acp-light-mode-hint-badge");
  var hintSpan = hintBadge ? hintBadge.querySelector("span") : null;
  if (hintSpan) {
    if (nextActive) {
      if (acpReviewState.origLightHintHtml === null) {
        acpReviewState.origLightHintHtml = hintSpan.textContent || "";
      }
      hintSpan.textContent = "Korrektur-Modus aktiv: Klick setzt Pin, Ziehen markiert Bereich";
    } else if (acpReviewState.origLightHintHtml !== null) {
      hintSpan.textContent = acpReviewState.origLightHintHtml;
    }
  }

  var doc = acpGetReviewIframeDoc();
  if (nextActive) {
    acpReviewState.prevInlineEdit = Boolean(typeof acpInlineEditActive !== "undefined" && acpInlineEditActive);
    acpReviewState.prevInspector = Boolean(typeof acpInspectorActive !== "undefined" && acpInspectorActive);
    if (typeof acpDeselectImage === "function") acpDeselectImage();
    if (typeof acpDeselectInlineLink === "function") acpDeselectInlineLink();
    if (typeof acpSelectedSwapImage !== "undefined" && acpSelectedSwapImage && typeof acpCancelSwap === "function") {
      acpCancelSwap(true);
    }
    if (acpReviewState.prevInspector && typeof acpToggleInspector === "function") {
      acpToggleInspector();
    }
    if (acpReviewState.prevInlineEdit && typeof acpToggleInlineEdit === "function") {
      acpToggleInlineEdit(false);
    }
    if (doc) {
      acpSyncReviewModeOnIframe(doc);
    }
    acpFetchReviewPins();
  } else {
    if (acpReviewState.abortCtrl) {
      try { acpReviewState.abortCtrl.abort(); } catch (_) {}
      acpReviewState.abortCtrl = null;
    }
    acpCancelReviewComposer();
    acpClearReviewDragBox();
    if (doc) {
      if (doc.body) {
        doc.body.classList.remove("acp-review-mode-active");
        doc.body.classList.remove("acp-review-touch-rect-armed");
      }
      var layer = doc.getElementById("acp-review-pin-layer");
      if (layer) layer.style.display = "none";
      acpRestoreIframeEditorsAfterReview(doc);
    }
    if (acpReviewState.prevInlineEdit && typeof acpToggleInlineEdit === "function") {
      acpToggleInlineEdit(true);
    }
    if (acpReviewState.prevInspector && typeof acpToggleInspector === "function") {
      acpToggleInspector();
    }
  }
}

function acpSyncReviewModeOnIframe(doc) {
  if (!doc || !doc.body) return;
  if (!acpReviewState.active) {
    if (doc.body) doc.body.classList.remove("acp-review-mode-active");
    var layerOff = doc.getElementById("acp-review-pin-layer");
    if (layerOff) layerOff.style.display = "none";
    return;
  }
  acpSuspendIframeEditorsForReview(doc);
  acpEnsureReviewOverlayInDoc(doc);
  doc.body.classList.add("acp-review-mode-active");
  var layer = doc.getElementById("acp-review-pin-layer");
  if (layer) layer.style.display = "block";
  acpSyncReviewOverlaySizeAndPins();

  if (acpReviewState.pendingJumpPinId) {
    var targetId = acpReviewState.pendingJumpPinId;
    var match = null;
    for (var i = 0; i < acpReviewState.pins.length; i++) {
      if (acpReviewState.pins[i].id === targetId) {
        match = acpReviewState.pins[i];
        break;
      }
    }
    if (match && acpNormalizeReviewPageCmp(match.page) === acpNormalizeReviewPageCmp(acpGetCurrentReviewPageName())) {
      acpReviewState.pendingJumpPinId = null;
      setTimeout(function() { acpScrollAndPulsePin(match); }, 120);
    }
  }
}

function acpEnsureReviewOverlayInDoc(doc) {
  if (!doc || !doc.body) return;
  if (!doc.getElementById("acp-review-pin-style")) {
    var st = doc.createElement("style");
    st.id = "acp-review-pin-style";
    st.setAttribute("data-studio-ignore", "true");
    st.setAttribute("data-acp-review-ui", "1");
    st.textContent =
      "body.acp-review-mode-active { cursor: crosshair !important; }" +
      "body.acp-review-mode-active.acp-review-touch-rect-armed { touch-action: none !important; }" +
      "#acp-review-pin-layer { position: absolute; top: 0; left: 0; pointer-events: none; z-index: 2147483000; overflow: visible; box-sizing: border-box; }" +
      ".acp-rv-pin { position: absolute; transform: translate(-50%, -100%); min-width: 28px; height: 28px; padding: 0 7px; border-radius: 8px; background: #f0852d; color: #0b0e14; border: 2px solid #ffffff; box-shadow: 0 4px 14px rgba(0,0,0,0.45); font-family: 'Inter', sans-serif; font-size: 12px; font-weight: 800; line-height: 24px; text-align: center; cursor: pointer; pointer-events: auto; user-select: none; }" +
      ".acp-rv-pin.is-resolved { background: #10b981; color: #06281e; opacity: 0.78; }" +
      ".acp-rv-pin.is-internal { background: #0f172a; color: #ffa858; border-color: #f0852d; }" +
      ".acp-rv-pin.is-draft { background: #ffffff; color: #f0852d; border-color: #f0852d; animation: acpRvPulse 1s infinite; }" +
      ".acp-rv-pin.is-pulsing, .acp-rv-rect.is-pulsing { box-shadow: 0 0 0 6px rgba(240, 133, 45, 0.55), 0 8px 20px rgba(0,0,0,0.5) !important; }" +
      ".acp-rv-rect { position: absolute; border: 2px solid #f0852d; background: rgba(240, 133, 45, 0.14); border-radius: 4px; pointer-events: none; box-sizing: border-box; }" +
      ".acp-rv-rect.is-resolved { border-color: #10b981; background: rgba(16, 185, 129, 0.12); opacity: 0.78; }" +
      ".acp-rv-rect.is-internal { border-style: dashed; }" +
      ".acp-rv-rect-badge { position: absolute; top: -12px; left: -2px; min-width: 24px; height: 22px; padding: 0 6px; border-radius: 4px; background: #f0852d; color: #0b0e14; border: 1.5px solid #ffffff; font-family: 'Inter', sans-serif; font-size: 11px; font-weight: 800; line-height: 19px; cursor: pointer; pointer-events: auto; }" +
      ".acp-rv-rect.is-resolved .acp-rv-rect-badge { background: #10b981; color: #06281e; }" +
      ".acp-rv-drag-box { position: absolute; border: 2px dashed #f0852d; background: rgba(240, 133, 45, 0.18); border-radius: 4px; pointer-events: none; box-sizing: border-box; }" +
      "@keyframes acpRvPulse { 0%, 100% { transform: translate(-50%, -100%) scale(1); } 50% { transform: translate(-50%, -100%) scale(1.12); } }";
    (doc.head || doc.body).appendChild(st);
  }

  if (!doc.getElementById("acp-review-pin-layer")) {
    var layer = doc.createElement("div");
    layer.id = "acp-review-pin-layer";
    layer.setAttribute("data-studio-ignore", "true");
    layer.setAttribute("data-acp-review-ui", "1");
    doc.body.appendChild(layer);
  }

  if (!doc._acpReviewListenersAttached) {
    doc._acpReviewListenersAttached = true;

    try {
      var win = doc.defaultView;
      if (win && typeof win.ResizeObserver === "function" && doc.documentElement) {
        var ro = new win.ResizeObserver(function() {
          if (acpReviewState.active) acpSyncReviewOverlaySizeAndPins();
        });
        ro.observe(doc.documentElement);
      }
    } catch (_) {}

    doc.addEventListener("click", function(e) {
      if (!acpReviewState.active) return;
      var uiHit = e.target && e.target.closest ? e.target.closest('[data-acp-review-ui="1"]') : null;
      if (uiHit) {
        var pinBtn = e.target.closest("[data-acp-pin-id]");
        if (pinBtn) {
          e.preventDefault();
          e.stopPropagation();
          var pid = pinBtn.getAttribute("data-acp-pin-id");
          acpFocusPinCardInDrawer(pid);
        }
        return;
      }
      e.preventDefault();
      e.stopPropagation();
    }, true);

    doc.addEventListener("pointerdown", function(e) {
      if (!acpReviewState.active) return;
      if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
      if (e.target && e.target.closest && e.target.closest('[data-acp-review-ui="1"]')) return;

      var docEl = doc.documentElement;
      var scrollW = Math.max(docEl ? docEl.scrollWidth : 0, doc.body ? doc.body.scrollWidth : 0, 1);
      var scrollH = Math.max(docEl ? docEl.scrollHeight : 0, doc.body ? doc.body.scrollHeight : 0, 1);
      var win = doc.defaultView;
      var scrollX = win ? (win.scrollX || 0) : 0;
      var scrollY = win ? (win.scrollY || 0) : 0;
      var docX = e.clientX + scrollX;
      var docY = e.clientY + scrollY;
      var allowDragRect = (e.pointerType !== "touch") || acpReviewState.touchRectArmed;

      acpReviewState.dragSession = {
        pointerId: e.pointerId,
        pointerType: e.pointerType || "mouse",
        startClientX: e.clientX,
        startClientY: e.clientY,
        startDocX: docX,
        startDocY: docY,
        curDocX: docX,
        curDocY: docY,
        scrollW: scrollW,
        scrollH: scrollH,
        targetEl: e.target,
        allowDragRect: allowDragRect,
        isDraggingRect: false
      };

      if (allowDragRect && e.pointerType === "mouse") {
        e.preventDefault();
      }
    }, true);

    doc.addEventListener("pointermove", function(e) {
      var ds = acpReviewState.dragSession;
      if (!acpReviewState.active || !ds || (ds.pointerId !== undefined && e.pointerId !== ds.pointerId)) return;
      var dx = e.clientX - ds.startClientX;
      var dy = e.clientY - ds.startClientY;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (!ds.allowDragRect) {
        if (dist > 10) {
          acpReviewState.dragSession = null;
        }
        return;
      }
      if (dist >= 6) {
        ds.isDraggingRect = true;
        var win = doc.defaultView;
        ds.curDocX = e.clientX + (win ? (win.scrollX || 0) : 0);
        ds.curDocY = e.clientY + (win ? (win.scrollY || 0) : 0);
        acpRenderReviewDragBox(doc, ds);
      }
    }, true);

    doc.addEventListener("pointercancel", function() {
      acpReviewState.dragSession = null;
      acpClearReviewDragBox();
    }, true);

    doc.addEventListener("pointerup", function(e) {
      var ds = acpReviewState.dragSession;
      if (!acpReviewState.active || !ds || (ds.pointerId !== undefined && e.pointerId !== ds.pointerId)) return;
      acpReviewState.dragSession = null;
      acpClearReviewDragBox();

      var win = doc.defaultView;
      var scrollX = win ? (win.scrollX || 0) : 0;
      var scrollY = win ? (win.scrollY || 0) : 0;
      var endDocX = e.clientX + scrollX;
      var endDocY = e.clientY + scrollY;
      var dx = e.clientX - ds.startClientX;
      var dy = e.clientY - ds.startClientY;
      var dist = Math.sqrt(dx * dx + dy * dy);

      var docEl = doc.documentElement;
      var docW = Math.max(docEl ? docEl.scrollWidth : 0, doc.body ? doc.body.scrollWidth : 0, 1);
      var docH = Math.max(docEl ? docEl.scrollHeight : 0, doc.body ? doc.body.scrollHeight : 0, 1);

      if (ds.isDraggingRect && ds.allowDragRect) {
        var left = Math.max(0, Math.min(ds.startDocX, endDocX));
        var top = Math.max(0, Math.min(ds.startDocY, endDocY));
        var w = Math.abs(endDocX - ds.startDocX);
        var h = Math.abs(endDocY - ds.startDocY);
        if (w >= 10 && h >= 10) {
          if (acpReviewState.touchRectArmed) acpToggleReviewTouchRectMode();
          acpOpenComposerForRect(doc, left, top, w, h, docW, docH, ds.targetEl);
          return;
        }
      }

      if (dist < (ds.pointerType === "touch" ? 10 : 6)) {
        acpOpenComposerForPoint(doc, ds.targetEl, e.clientX, e.clientY, endDocX, endDocY, docW, docH);
      }
    }, true);

    doc.addEventListener("keydown", function(e) {
      if (e.key === "Escape") {
        if (acpReviewState.composerOpen) {
          e.preventDefault();
          acpReviewState.draftAudio = null;
      acpUpdateAudioChipUi("composer");
      acpCancelReviewComposer();
        } else if (acpReviewState.active) {
          e.preventDefault();
          acpSetReviewMode(false);
        }
      }
    }, true);
  }
}

function acpRenderReviewDragBox(doc, ds) {
  var layer = doc.getElementById("acp-review-pin-layer");
  if (!layer) return;
  var box = layer.querySelector(".acp-rv-drag-box");
  if (!box) {
    box = doc.createElement("div");
    box.className = "acp-rv-drag-box";
    box.setAttribute("data-acp-review-ui", "1");
    layer.appendChild(box);
  }
  var left = Math.max(0, Math.min(ds.startDocX, ds.curDocX));
  var top = Math.max(0, Math.min(ds.startDocY, ds.curDocY));
  var w = Math.max(2, Math.abs(ds.curDocX - ds.startDocX));
  var h = Math.max(2, Math.abs(ds.curDocY - ds.startDocY));
  box.style.left = left + "px";
  box.style.top = top + "px";
  box.style.width = w + "px";
  box.style.height = h + "px";
}

function acpClearReviewDragBox() {
  var doc = acpGetReviewIframeDoc();
  if (!doc) return;
  var layer = doc.getElementById("acp-review-pin-layer");
  if (!layer) return;
  var boxes = layer.querySelectorAll(".acp-rv-drag-box");
  for (var i = 0; i < boxes.length; i++) {
    if (boxes[i] && boxes[i].parentNode) boxes[i].parentNode.removeChild(boxes[i]);
  }
}

function acpEscapeCssIdent(val) {
  var s = String(val || "");
  if (window.CSS && typeof window.CSS.escape === "function") return window.CSS.escape(s);
  return s.replace(/([^a-zA-Z0-9_-])/g, "\\$1");
}

function acpBuildRobustCssSelector(el, doc) {
  if (!el || !doc || el === doc.body || el === doc.documentElement) return "body";
  try {
    if (el.id && !/^acp-|^wp-/i.test(el.id)) {
      var byId = "#" + acpEscapeCssIdent(el.id);
      if (doc.querySelectorAll(byId).length === 1) return byId;
    }
    var slotAttr = el.getAttribute("data-slot");
    if (slotAttr) {
      var bySlot = '[data-slot="' + slotAttr.replace(/"/g, '\\"') + '"]';
      if (doc.querySelectorAll(bySlot).length === 1) return bySlot;
    }
    var parts = [];
    var cur = el;
    while (cur && cur.nodeType === 1 && cur !== doc.body && cur !== doc.documentElement && parts.length < 6) {
      var tag = cur.tagName.toLowerCase();
      var secAttr = cur.getAttribute("data-section-id") || cur.getAttribute("data-section");
      if (secAttr) {
        var attrName = cur.hasAttribute("data-section-id") ? "data-section-id" : "data-section";
        var secSel = tag + "[" + attrName + '="' + secAttr.replace(/"/g, '\\"') + '"]';
        parts.unshift(secSel);
        var fullTest = parts.join(" > ");
        if (doc.querySelectorAll(fullTest).length === 1) return fullTest.slice(0, 600);
        break;
      }
      var idx = 1;
      var sib = cur.previousElementSibling;
      while (sib) {
        if (sib.tagName === cur.tagName) idx++;
        sib = sib.previousElementSibling;
      }
      parts.unshift(tag + ":nth-of-type(" + idx + ")");
      cur = cur.parentElement;
    }
    var built = parts.join(" > ");
    if (built && doc.querySelector(built) === el) return built.slice(0, 600);
  } catch (_) {}
  return (el.tagName ? el.tagName.toLowerCase() : "body");
}

function acpFindContainingSection(el, doc) {
  var cur = el;
  while (cur && cur.nodeType === 1 && cur !== doc.documentElement) {
    if (cur.hasAttribute("data-section-id") || cur.hasAttribute("data-section")) {
      return cur;
    }
    var tag = cur.tagName.toLowerCase();
    if (tag === "section" || tag === "header" || tag === "footer" || tag === "main") {
      return cur;
    }
    cur = cur.parentElement;
  }
  return doc.body;
}

function acpClampPct(val) {
  if (!isFinite(val)) return 0;
  return Math.max(0, Math.min(100, Math.round(val * 1000) / 1000));
}

function acpOpenComposerForPoint(doc, targetEl, clientX, clientY, docX, docY, docW, docH) {
  var anchorEl = (targetEl && targetEl.nodeType === 1 && targetEl !== doc.documentElement) ? targetEl : doc.body;
  var rect = anchorEl.getBoundingClientRect();
  var win = doc.defaultView;
  var sx = win ? (win.scrollX || 0) : 0;
  var sy = win ? (win.scrollY || 0) : 0;
  var elDocLeft = rect.left + sx;
  var elDocTop = rect.top + sy;
  var relX = rect.width > 1 ? acpClampPct(((docX - elDocLeft) / rect.width) * 100) : 50;
  var relY = rect.height > 1 ? acpClampPct(((docY - elDocTop) / rect.height) * 100) : 50;
  var secEl = acpFindContainingSection(anchorEl, doc);
  var secId = (secEl && (secEl.getAttribute("data-section-id") || secEl.getAttribute("data-section") || secEl.id)) || "";
  var slotEl = anchorEl.closest ? anchorEl.closest("[data-slot]") : null;
  var dataSlot = slotEl ? (slotEl.getAttribute("data-slot") || "") : "";
  var excerpt = (anchorEl.textContent || "").replace(/\s+/g, " ").trim().slice(0, 140);

  acpReviewState.draft = {
    pin_type: "point",
    page: acpGetCurrentReviewPageName(),
    viewport: acpReviewState.viewport || "desktop",
    css_selector: acpBuildRobustCssSelector(anchorEl, doc),
    section_id: secId.slice(0, 160),
    data_slot: dataSlot.slice(0, 160),
    target_excerpt: excerpt,
    rel_x: relX,
    rel_y: relY,
    rel_w: null,
    rel_h: null,
    page_x_pct: acpClampPct((docX / docW) * 100),
    page_y_pct: acpClampPct((docY / docH) * 100),
    previewDocX: docX,
    previewDocY: docY,
    idempotency_key: acpGenerateReviewIdemKey()
  };
  acpOpenReviewComposerUi();
}

function acpOpenComposerForRect(doc, left, top, w, h, docW, docH, targetEl) {
  var secEl = acpFindContainingSection(targetEl || doc.body, doc);
  var sRect = secEl.getBoundingClientRect();
  var win = doc.defaultView;
  var sx = win ? (win.scrollX || 0) : 0;
  var sy = win ? (win.scrollY || 0) : 0;
  var secLeft = sRect.left + sx;
  var secTop = sRect.top + sy;
  var secW = Math.max(sRect.width || 0, docW);
  var secH = Math.max(sRect.height || 0, 1);

  var relX = acpClampPct(((left - secLeft) / secW) * 100);
  var relY = acpClampPct(((top - secTop) / secH) * 100);
  var relW = Math.max(0.5, acpClampPct((w / secW) * 100));
  var relH = Math.max(0.5, acpClampPct((h / secH) * 100));
  var secId = (secEl && (secEl.getAttribute("data-section-id") || secEl.getAttribute("data-section") || secEl.id)) || "";

  acpReviewState.draft = {
    pin_type: "rect",
    page: acpGetCurrentReviewPageName(),
    viewport: acpReviewState.viewport || "desktop",
    css_selector: acpBuildRobustCssSelector(secEl, doc),
    section_id: secId.slice(0, 160),
    data_slot: "",
    target_excerpt: secId ? ("Bereich in Sektion " + secId) : "Markierter Bereich",
    rel_x: relX,
    rel_y: relY,
    rel_w: relW,
    rel_h: relH,
    page_x_pct: acpClampPct((left / docW) * 100),
    page_y_pct: acpClampPct((top / docH) * 100),
    previewLeft: left,
    previewTop: top,
    previewW: w,
    previewH: h,
    idempotency_key: acpGenerateReviewIdemKey()
  };
  acpOpenReviewComposerUi();
}

function acpOpenReviewComposerUi() {
  var comp = document.getElementById("acp-review-composer");
  if (!comp || !acpReviewState.draft) return;
  acpReviewState.composerOpen = true;
  acpReviewState.composerVisibility = acpReviewState.isInternal ? "internal" : "client";

  var tgt = document.getElementById("acp-review-composer-target");
  if (tgt) {
    var d = acpReviewState.draft;
    var kindLbl = (d.pin_type === "rect") ? "Bereich" : "Punkt-Pin";
    var secTxt = d.section_id ? (" · Sektion: " + d.section_id) : "";
    var excTxt = d.target_excerpt ? (" · " + d.target_excerpt.slice(0, 60)) : "";
    tgt.textContent = kindLbl + " (" + d.viewport + ")" + secTxt + excTxt;
  }

  var visWrap = document.getElementById("acp-review-composer-vis-wrap");
  if (visWrap) {
    visWrap.hidden = !acpReviewState.isInternal;
    acpSetComposerVisibility("internal");
  }

  var errEl = document.getElementById("acp-review-composer-error");
  if (errEl) { errEl.hidden = true; errEl.textContent = ""; }

  var ta = document.getElementById("acp-review-comment-input");
  if (ta) {
    ta.value = "";
    if (!ta.getAttribute("data-acp-keybound")) {
      ta.setAttribute("data-acp-keybound", "1");
      ta.addEventListener("keydown", function(ev) {
        if ((ev.ctrlKey || ev.metaKey) && ev.key === "Enter") {
          ev.preventDefault();
          acpSubmitReviewPin();
        }
      });
    }
  }

  comp.hidden = false;
  acpSyncReviewOverlaySizeAndPins();
  setTimeout(function() { if (ta) ta.focus(); }, 30);
}

function acpSetComposerVisibility(vis) {
  acpReviewState.composerVisibility = (vis === "client") ? "client" : "internal";
  var bInt = document.getElementById("acp-review-comp-vis-internal");
  var bCli = document.getElementById("acp-review-comp-vis-client");
  if (bInt) bInt.classList.toggle("is-active", acpReviewState.composerVisibility === "internal");
  if (bCli) bCli.classList.toggle("is-active", acpReviewState.composerVisibility === "client");
}

function acpCancelReviewComposer() {
  if (typeof acpStopAllReviewMedia === "function") acpStopAllReviewMedia();
  if (acpReviewState.draftAudio && acpReviewState.draftAudio.draft_audio_path) {
    acpRemoveReviewDraftAudio("composer");
  }
  acpReviewState.composerOpen = false;
  acpReviewState.draft = null;
  var comp = document.getElementById("acp-review-composer");
  if (comp) comp.hidden = true;
  var errEl = document.getElementById("acp-review-composer-error");
  if (errEl) { errEl.hidden = true; errEl.textContent = ""; }
  var ta = document.getElementById("acp-review-comment-input");
  if (ta) {
    ta.value = "";
    try { ta.blur(); } catch (_) {}
  }
  acpSyncReviewOverlaySizeAndPins();
}

function acpSetComposerError(msg) {
  var errEl = document.getElementById("acp-review-composer-error");
  if (!errEl) return;
  if (msg) {
    errEl.textContent = String(msg);
    errEl.hidden = false;
  } else {
    errEl.textContent = "";
    errEl.hidden = true;
  }
}

function acpSubmitReviewPin() {
  if (acpReviewState.savingDraft || !acpReviewState.draft || !acpReviewState.siteSlug) return;
  var ta = document.getElementById("acp-review-comment-input");
  var comment = ta ? String(ta.value || "").trim() : "";
  if (!comment) {
    acpSetComposerError("Bitte gib zuerst deinen Korrekturwunsch ein oder diktiere ihn.");
    if (ta) ta.focus();
    return;
  }

  var saveBtn = document.getElementById("acp-btn-review-save");
  acpReviewState.savingDraft = true;
  if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = "Speichert ..."; }
  acpSetComposerError("");

  var d = acpReviewState.draft;
  var payload = {
    site_slug: acpReviewState.siteSlug,
    page: d.page,
    viewport: d.viewport,
    pin_type: d.pin_type,
    css_selector: d.css_selector,
    section_id: d.section_id || null,
    data_slot: d.data_slot || null,
    target_excerpt: d.target_excerpt || "",
    rel_x: d.rel_x,
    rel_y: d.rel_y,
    rel_w: d.rel_w,
    rel_h: d.rel_h,
    page_x_pct: d.page_x_pct,
    page_y_pct: d.page_y_pct,
    comment: comment,
    pin_kind: acpReviewState.composerKind || "correction",
    draft_audio_path: (acpReviewState.draftAudio && acpReviewState.draftAudio.draft_audio_path) || null,
    audio_mime: (acpReviewState.draftAudio && acpReviewState.draftAudio.audio_mime) || null,
    audio_duration_sec: (acpReviewState.draftAudio && acpReviewState.draftAudio.audio_duration_sec) || null,
    visibility: acpReviewState.isInternal ? acpReviewState.composerVisibility : "client",
    idempotency_key: d.idempotency_key
  };

  fetch("/api/auth/review-pins", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  })
    .then(function(res) {
      return res.json().catch(function() { return {}; }).then(function(body) {
        return { status: res.status, body: body };
      });
    })
    .then(function(out) {
      if (out.status === 403 && out.body && out.body.code === "review_pins_disabled") {
        acpHandleReviewDisabledMidSession();
        return;
      }
      if (out.status === 429) {
        acpSetComposerError((out.body && out.body.error) || "Zu viele Pins in kurzer Zeit. Dein Text bleibt erhalten – bitte kurz warten.");
        return;
      }
      if (out.status < 200 || out.status >= 300 || !out.body || !out.body.ok || !out.body.pin) {
        acpSetComposerError((out.body && out.body.error) || "Speichern fehlgeschlagen. Bitte erneut versuchen.");
        return;
      }
      var createdPin = out.body.pin;
      var exists = acpReviewState.pins.some(function(x) { return x && x.id === createdPin.id; });
      if (!exists) {
        acpReviewState.pins.push(createdPin);
        acpReviewState.pins.sort(function(a, b) { return (a.pin_number || 0) - (b.pin_number || 0); });
      }
      acpCancelReviewComposer();
      acpUpdateReviewCountsUi();
      acpRenderReviewDrawer();
      acpSyncReviewOverlaySizeAndPins();
      acpShowToast("Korrektur-Pin <strong>#" + createdPin.pin_number + "</strong> gespeichert.");
    })
    .catch(function() {
      acpSetComposerError("Netzwerkfehler beim Speichern. Dein Text bleibt erhalten.");
    })
    .finally(function() {
      acpReviewState.savingDraft = false;
      if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = "Pin speichern"; }
    });
}

function acpHandleReviewDisabledMidSession() {
  acpReviewState.siteEnabled = false;
  if (!acpReviewState.isInternal || acpIsLightMode()) {
    acpReviewState.canShow = false;
    var btn = document.getElementById("acp-btn-toggle-review-pins");
    if (btn) btn.hidden = true;
    var helpBtn2 = document.getElementById("acp-btn-review-video-help");
    if (helpBtn2) helpBtn2.hidden = true;
    acpSetReviewMode(false);
    acpShowToast("Der Korrektur-Modus wurde für diese Website geschlossen.");
  }
}

function acpFetchReviewPins(appendAfterPin) {
  if (!acpReviewState.siteSlug) return;
  if (acpReviewState.abortCtrl) {
    try { acpReviewState.abortCtrl.abort(); } catch (_) {}
  }
  var ctrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
  acpReviewState.abortCtrl = ctrl;
  var seq = ++acpReviewState.fetchSeq;

  var url = "/api/auth/review-pins?site=" + encodeURIComponent(acpReviewState.siteSlug) + "&status=active";
  if (appendAfterPin) {
    url += "&after_pin=" + encodeURIComponent(String(appendAfterPin));
  }

  fetch(url, {
    method: "GET",
    credentials: "include",
    signal: ctrl ? ctrl.signal : undefined
  })
    .then(function(res) {
      return res.json().catch(function() { return {}; }).then(function(body) {
        return { status: res.status, body: body };
      });
    })
    .then(function(out) {
      if (seq !== acpReviewState.fetchSeq) return;
      if (out.status === 403 && out.body && out.body.code === "review_pins_disabled") {
        acpHandleReviewDisabledMidSession();
        return;
      }
      if (out.status < 200 || out.status >= 300 || !out.body || !out.body.ok) {
        acpShowToast((out.body && out.body.error) || "Korrektur-Pins konnten nicht geladen werden.");
        return;
      }
      var incoming = Array.isArray(out.body.pins) ? out.body.pins : [];
      if (appendAfterPin) {
        var seen = {};
        for (var i = 0; i < acpReviewState.pins.length; i++) seen[acpReviewState.pins[i].id] = true;
        for (var j = 0; j < incoming.length; j++) {
          if (!seen[incoming[j].id]) acpReviewState.pins.push(incoming[j]);
        }
      } else {
        acpReviewState.pins = incoming;
      }
      acpReviewState.truncated = Boolean(out.body.truncated);
      acpReviewState.nextAfterPin = out.body.next_after_pin || null;

      var loadWrap = document.getElementById("acp-review-load-more-wrap");
      if (loadWrap) loadWrap.hidden = !acpReviewState.truncated;

      acpUpdateReviewCountsUi();
      acpRenderReviewDrawer();
      acpSyncReviewOverlaySizeAndPins();
    })
    .catch(function(err) {
      if (err && err.name === "AbortError") return;
    });
}

function acpLoadMoreReviewPins() {
  if (acpReviewState.truncated && acpReviewState.nextAfterPin) {
    acpFetchReviewPins(acpReviewState.nextAfterPin);
  }
}

function acpUpdateReviewPinStatus(pin, nextStatus) {
  if (!pin || acpReviewState.pendingPinIds[pin.id]) return;
  acpReviewState.pendingPinIds[pin.id] = true;
  acpRenderReviewDrawer();

  fetch("/api/auth/review-pins/" + encodeURIComponent(pin.id) + "/update", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: nextStatus })
  })
    .then(function(res) {
      return res.json().catch(function() { return {}; }).then(function(body) {
        return { status: res.status, body: body };
      });
    })
    .then(function(out) {
      if (out.status === 403 && out.body && out.body.code === "review_pins_disabled") {
        acpHandleReviewDisabledMidSession();
        return;
      }
      if (out.status < 200 || out.status >= 300 || !out.body || !out.body.ok || !out.body.pin) {
        acpShowToast((out.body && out.body.error) || "Status konnte nicht geändert werden.");
        return;
      }
      var updated = out.body.pin;
      for (var i = 0; i < acpReviewState.pins.length; i++) {
        if (acpReviewState.pins[i].id === updated.id) {
          acpReviewState.pins[i] = updated;
          break;
        }
      }
      acpUpdateReviewCountsUi();
      acpRenderReviewDrawer();
      acpSyncReviewOverlaySizeAndPins();
    })
    .catch(function() {
      acpShowToast("Netzwerkfehler beim Aktualisieren.");
    })
    .finally(function() {
      delete acpReviewState.pendingPinIds[pin.id];
      acpRenderReviewDrawer();
    });
}

function acpDeleteReviewPin(pin) {
  if (!pin || acpReviewState.pendingPinIds[pin.id]) return;
  if (acpReviewState.confirmDeletePinId !== pin.id) {
    acpReviewState.confirmDeletePinId = pin.id;
    acpRenderReviewDrawer();
    return;
  }
  acpReviewState.confirmDeletePinId = null;
  acpReviewState.pendingPinIds[pin.id] = true;
  acpRenderReviewDrawer();

  fetch("/api/auth/review-pins/" + encodeURIComponent(pin.id), {
    method: "DELETE",
    credentials: "include"
  })
    .then(function(res) {
      return res.json().catch(function() { return {}; }).then(function(body) {
        return { status: res.status, body: body };
      });
    })
    .then(function(out) {
      if (out.status === 403 && out.body && out.body.code === "review_pins_disabled") {
        acpHandleReviewDisabledMidSession();
        return;
      }
      if (out.status < 200 || out.status >= 300 || !out.body || !out.body.ok) {
        acpShowToast((out.body && out.body.error) || "Pin konnte nicht gelöscht werden.");
        return;
      }
      acpReviewState.pins = acpReviewState.pins.filter(function(x) { return x && x.id !== pin.id; });
      delete acpReviewState.approxPinIds[pin.id];
      acpUpdateReviewCountsUi();
      acpRenderReviewDrawer();
      acpSyncReviewOverlaySizeAndPins();
      acpShowToast("Pin <strong>#" + pin.pin_number + "</strong> gelöscht.");
    })
    .catch(function() {
      acpShowToast("Netzwerkfehler beim Löschen.");
    })
    .finally(function() {
      delete acpReviewState.pendingPinIds[pin.id];
      acpRenderReviewDrawer();
    });
}

function acpGetFilteredDrawerPins() {
  return acpReviewState.pins.filter(function(p) {
    if (!p) return false;
    var st = p.status || "open";
    if (acpReviewState.statusTab === "resolved" && st !== "resolved") return false;
    if (acpReviewState.statusTab === "archived" && st !== "archived") return false;
    if (acpReviewState.statusTab === "open" && st !== "open") return false;
    if (acpReviewState.isInternal && acpReviewState.visFilter !== "all") {
      if (p.visibility !== acpReviewState.visFilter) return false;
    }
    return true;
  });
}


function acpSetComposerKind(kind) {
  acpReviewState.composerKind = (kind === "update") ? "update" : "correction";
  var bCorr = document.getElementById("acp-review-kind-correction");
  var bUpd = document.getElementById("acp-review-kind-update");
  if (bCorr) bCorr.classList.toggle("is-active", acpReviewState.composerKind === "correction");
  if (bUpd) bUpd.classList.toggle("is-active", acpReviewState.composerKind === "update");
}

function acpStopAllReviewMedia() {
  if (acpReviewState.recordingTimerId) {
    clearInterval(acpReviewState.recordingTimerId);
    acpReviewState.recordingTimerId = null;
  }
  if (acpReviewState.mediaRecorder && acpReviewState.mediaRecorder.state !== "inactive") {
    try { acpReviewState.mediaRecorder.onstop = null; acpReviewState.mediaRecorder.stop(); } catch (_) {}
  }
  acpReviewState.mediaRecorder = null;
  if (acpReviewState.mediaStream) {
    try { acpReviewState.mediaStream.getTracks().forEach(function(t) { t.stop(); }); } catch (_) {}
  }
  acpReviewState.mediaStream = null;
  acpReviewState.recordingActive = false;
  acpReviewState.recordingTarget = null;
  if (acpReviewState.transcribeAbortCtrl) {
    try { acpReviewState.transcribeAbortCtrl.abort(); } catch (_) {}
    acpReviewState.transcribeAbortCtrl = null;
  }
  acpReviewState.transcribingTarget = null;
  acpUpdateRecordBtnUi("composer");
  var audios = document.querySelectorAll("#acp-review-drawer audio");
  for (var i = 0; i < audios.length; i++) {
    try { audios[i].pause(); } catch (_) {}
  }
}

function acpUpdateRecordBtnUi(targetMode) {
  var isComp = (targetMode === "composer");
  var btn = document.getElementById(isComp ? "acp-btn-review-record" : "acp-btn-reply-record");
  var lbl = document.getElementById(isComp ? "acp-btn-review-record-label" : "acp-btn-reply-record-label");
  if (!btn || !lbl) return;
  var isRec = (acpReviewState.recordingActive && acpReviewState.recordingTarget === targetMode);
  var isTr = (acpReviewState.transcribingTarget === targetMode);
  btn.classList.toggle("is-recording", isRec);
  btn.disabled = isTr;
  if (isTr) {
    lbl.textContent = "Transkribiert ...";
  } else if (isRec) {
    var sec = Math.max(0, Math.floor((Date.now() - acpReviewState.recordingStartedAt) / 1000));
    lbl.textContent = "Stopp (" + sec + "s / 90s)";
  } else {
    lbl.textContent = "Einsprechen";
  }
}

function acpUpdateAudioChipUi(targetMode) {
  var isComp = (targetMode === "composer");
  var chip = document.getElementById(isComp ? "acp-review-audio-chip" : "acp-reply-audio-chip");
  var lbl = document.getElementById(isComp ? "acp-review-audio-chip-label" : "acp-reply-audio-chip-label");
  var info = isComp ? acpReviewState.draftAudio : acpReviewState.replyDraftAudio;
  if (!chip) return;
  if (info && info.draft_audio_path) {
    chip.hidden = false;
    if (lbl) lbl.textContent = "Sprachnotiz (" + String(info.audio_duration_sec || 1) + "s)";
  } else {
    chip.hidden = true;
  }
}

function acpRemoveReviewDraftAudio(targetMode) {
  var isComp = (targetMode === "composer");
  var info = isComp ? acpReviewState.draftAudio : acpReviewState.replyDraftAudio;
  if (isComp) acpReviewState.draftAudio = null;
  else acpReviewState.replyDraftAudio = null;
  acpUpdateAudioChipUi(targetMode);
  if (info && info.draft_audio_path && acpReviewState.siteSlug) {
    fetch("/api/auth/review-pins/audio-draft", {
      method: "DELETE",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ site_slug: acpReviewState.siteSlug, draft_audio_path: info.draft_audio_path })
    }).catch(function() {});
  }
}

function acpPickSupportedAudioMime() {
  if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") return "";
  var cands = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  for (var i = 0; i < cands.length; i++) {
    try { if (MediaRecorder.isTypeSupported(cands[i])) return cands[i]; } catch (_) {}
  }
  return "";
}

function acpToggleReviewVoiceRecord(targetMode) {
  if (acpReviewState.transcribingTarget) return;
  if (acpReviewState.recordingActive) {
    if (acpReviewState.mediaRecorder && acpReviewState.mediaRecorder.state !== "inactive") {
      try { acpReviewState.mediaRecorder.stop(); } catch (_) {}
    }
    return;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
    acpShowToast("Sprachaufnahme wird in diesem Browser leider nicht unterstützt.");
    return;
  }
  acpReviewState.recordingTarget = targetMode;
  navigator.mediaDevices.getUserMedia({ audio: true }).then(function(stream) {
    acpReviewState.mediaStream = stream;
    acpReviewState.recordingChunks = [];
    var mime = acpPickSupportedAudioMime();
    var rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
    acpReviewState.mediaRecorder = rec;
    acpReviewState.recordingActive = true;
    acpReviewState.recordingStartedAt = Date.now();
    rec.ondataavailable = function(ev) {
      if (ev && ev.data && ev.data.size > 0) acpReviewState.recordingChunks.push(ev.data);
    };
    rec.onstop = function() {
      var durSec = Math.max(1, Math.min(90, Math.round((Date.now() - acpReviewState.recordingStartedAt) / 1000)));
      var usedMime = rec.mimeType || mime || "audio/webm";
      var chunks = acpReviewState.recordingChunks.slice();
      if (acpReviewState.recordingTimerId) { clearInterval(acpReviewState.recordingTimerId); acpReviewState.recordingTimerId = null; }
      try { stream.getTracks().forEach(function(t) { t.stop(); }); } catch (_) {}
      acpReviewState.mediaStream = null;
      acpReviewState.mediaRecorder = null;
      acpReviewState.recordingActive = false;
      acpReviewState.recordingTarget = null;
      if (!chunks.length) { acpUpdateRecordBtnUi(targetMode); return; }
      var blob = new Blob(chunks, { type: usedMime });
      acpUploadAndTranscribeVoice(targetMode, blob, usedMime, durSec);
    };
    rec.start(250);
    acpUpdateRecordBtnUi(targetMode);
    acpReviewState.recordingTimerId = setInterval(function() {
      var sec = Math.floor((Date.now() - acpReviewState.recordingStartedAt) / 1000);
      acpUpdateRecordBtnUi(targetMode);
      if (sec >= 90 && rec.state !== "inactive") {
        try { rec.stop(); } catch (_) {}
      }
    }, 500);
  }).catch(function() {
    acpReviewState.recordingActive = false;
    acpReviewState.recordingTarget = null;
    acpUpdateRecordBtnUi(targetMode);
    acpShowToast("Mikrofon-Zugriff wurde abgelehnt. Du kannst deinen Wunsch einfach eintippen.");
  });
}

function acpUploadAndTranscribeVoice(targetMode, blob, mimeType, durSec) {
  if (!acpReviewState.siteSlug) return;
  if (blob.size > 2 * 1024 * 1024) {
    acpShowToast("Die Aufnahme ist leider zu gross (max. 2 MB).");
    acpUpdateRecordBtnUi(targetMode);
    return;
  }
  if (acpReviewState.transcribeAbortCtrl) {
    try { acpReviewState.transcribeAbortCtrl.abort(); } catch (_) {}
  }
  var ctrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
  acpReviewState.transcribeAbortCtrl = ctrl;
  var seq = ++acpReviewState.transcribeSeq;
  acpReviewState.transcribingTarget = targetMode;
  acpUpdateRecordBtnUi(targetMode);

  var url = "/api/auth/review-pins/audio-transcribe?site=" + encodeURIComponent(acpReviewState.siteSlug) + "&duration_sec=" + encodeURIComponent(String(durSec));
  fetch(url, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": mimeType || "audio/webm" },
    body: blob,
    signal: ctrl ? ctrl.signal : undefined
  }).then(function(res) {
    return res.json().catch(function() { return {}; }).then(function(body) { return { status: res.status, body: body }; });
  }).then(function(out) {
    if (seq !== acpReviewState.transcribeSeq) return;
    if (out.status < 200 || out.status >= 300 || !out.body || !out.body.ok) {
      acpShowToast((out.body && out.body.error) ? out.body.error : "Sprachnotiz konnte nicht verarbeitet werden.");
      return;
    }
    var audioInfo = {
      draft_audio_path: out.body.draft_audio_path,
      audio_mime: out.body.audio_mime,
      audio_duration_sec: out.body.audio_duration_sec || durSec
    };
    var taId = (targetMode === "composer") ? "acp-review-comment-input" : "acp-reply-comment-input";
    var ta = document.getElementById(taId);
    if (targetMode === "composer") acpReviewState.draftAudio = audioInfo;
    else acpReviewState.replyDraftAudio = audioInfo;
    acpUpdateAudioChipUi(targetMode);
    if (ta && out.body.transcript) {
      ta.value = ta.value ? (ta.value.trim() + " " + out.body.transcript) : out.body.transcript;
      ta.focus();
    }
  }).catch(function(err) {
    if (err && err.name === "AbortError") return;
    acpShowToast("Netzwerkfehler bei der Sprachaufnahme.");
  }).finally(function() {
    if (seq === acpReviewState.transcribeSeq) {
      acpReviewState.transcribingTarget = null;
      acpReviewState.transcribeAbortCtrl = null;
      acpUpdateRecordBtnUi(targetMode);
    }
  });
}

function acpFetchArchivedReviewPins() {
  if (!acpReviewState.siteSlug) return;
  var url = "/api/auth/review-pins?site=" + encodeURIComponent(acpReviewState.siteSlug) + "&status=archived";
  fetch(url, { method: "GET", credentials: "include" })
    .then(function(r) { return r.json().catch(function() { return {}; }); })
    .then(function(body) {
      if (!body || !body.ok || !Array.isArray(body.pins)) return;
      acpReviewState.archivedLoaded = true;
      var existingIds = {};
      for (var i = 0; i < acpReviewState.pins.length; i++) existingIds[acpReviewState.pins[i].id] = true;
      for (var j = 0; j < body.pins.length; j++) {
        if (!existingIds[body.pins[j].id]) acpReviewState.pins.push(body.pins[j]);
      }
      acpUpdateReviewCountsUi();
      acpRenderReviewDrawer();
    }).catch(function() {});
}

function acpArchiveAllResolvedPins() {
  if (acpReviewState.archivingResolved || !acpReviewState.siteSlug) return;
  acpReviewState.archivingResolved = true;
  var btn = document.getElementById("acp-btn-review-archive-all");
  if (btn) { btn.disabled = true; btn.textContent = "Archiviert ..."; }
  fetch("/api/auth/review-pins/archive-resolved", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ site_slug: acpReviewState.siteSlug })
  }).then(function(r) { return r.json().catch(function() { return {}; }).then(function(b) { return { status: r.status, body: b }; }); })
    .then(function(out) {
      if (out.status < 200 || out.status >= 300 || !out.body || !out.body.ok) {
        acpShowToast((out.body && out.body.error) || "Archivierung fehlgeschlagen.");
        return;
      }
      for (var i = 0; i < acpReviewState.pins.length; i++) {
        if (acpReviewState.pins[i] && acpReviewState.pins[i].status === "resolved") {
          acpReviewState.pins[i].status = "archived";
        }
      }
      acpUpdateReviewCountsUi();
      acpRenderReviewDrawer();
      acpSyncReviewOverlaySizeAndPins();
      acpShowToast(String(out.body.archived_count || 0) + " erledigte Pins archiviert.");
    }).catch(function() {
      acpShowToast("Netzwerkfehler beim Archivieren.");
    }).finally(function() {
      acpReviewState.archivingResolved = false;
      if (btn) { btn.disabled = false; btn.textContent = "Alle archivieren"; }
    });
}

function acpSubmitReviewReply(pin) {
  if (!pin || !pin.id || acpReviewState.replyPendingPinIds[pin.id]) return;
  var ta = document.getElementById("acp-reply-comment-input");
  var comment = ta ? String(ta.value || "").trim() : "";
  if (!comment) {
    acpShowToast("Bitte eine Antwort eingeben oder einsprechen.");
    if (ta) ta.focus();
    return;
  }
  acpReviewState.replyPendingPinIds[pin.id] = true;
  var sendBtn = document.getElementById("acp-btn-reply-send");
  if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = "Sendet ..."; }
  var payload = {
    comment: comment,
    idempotency_key: acpGenerateReviewIdemKey(),
    draft_audio_path: (acpReviewState.replyDraftAudio && acpReviewState.replyDraftAudio.draft_audio_path) || null,
    audio_mime: (acpReviewState.replyDraftAudio && acpReviewState.replyDraftAudio.audio_mime) || null,
    audio_duration_sec: (acpReviewState.replyDraftAudio && acpReviewState.replyDraftAudio.audio_duration_sec) || null
  };
  fetch("/api/auth/review-pins/" + encodeURIComponent(pin.id) + "/replies", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  }).then(function(r) { return r.json().catch(function() { return {}; }).then(function(b) { return { status: r.status, body: b }; }); })
    .then(function(out) {
      if (out.status < 200 || out.status >= 300 || !out.body || !out.body.ok) {
        acpShowToast((out.body && out.body.error) || "Antwort konnte nicht gespeichert werden.");
        return;
      }
      if (!Array.isArray(pin.replies)) pin.replies = [];
      if (out.body.reply && out.body.reply.id) {
        var exists = pin.replies.some(function(x) { return x && x.id === out.body.reply.id; });
        if (!exists) pin.replies.push(out.body.reply);
      }
      acpReviewState.replyDraftAudio = null;
      acpReviewState.replyOpenPinId = null;
      acpRenderReviewDrawer();
      acpShowToast("Antwort gespeichert.");
    }).catch(function() {
      acpShowToast("Netzwerkfehler beim Senden der Antwort.");
    }).finally(function() {
      delete acpReviewState.replyPendingPinIds[pin.id];
      if (sendBtn) { sendBtn.disabled = false; sendBtn.textContent = "Senden"; }
    });
}

function acpBuildReviewMsgNode(authorEmail, text, audioUrl, isLatest) {
  var box = document.createElement("div");
  box.className = "acp-review-msg-item" + (isLatest ? " is-latest" : "");
  box.setAttribute("data-acp-light-allowed", "1");
  var auth = document.createElement("div");
  auth.className = "acp-review-msg-author";
  auth.setAttribute("data-acp-light-allowed", "1");
  auth.textContent = String(authorEmail || "");
  box.appendChild(auth);
  var body = document.createElement("div");
  body.className = "acp-review-msg-text";
  body.setAttribute("data-acp-light-allowed", "1");
  body.textContent = String(text || "");
  box.appendChild(body);
  if (audioUrl) {
    var aud = document.createElement("audio");
    aud.className = "acp-review-audio-player";
    aud.controls = true;
    aud.preload = "none";
    aud.src = audioUrl;
    aud.setAttribute("data-acp-light-allowed", "1");
    box.appendChild(aud);
  }
  return box;
}

function acpRenderReviewDrawer() {
  var listEl = document.getElementById("acp-review-drawer-list");
  if (!listEl) return;
  while (listEl.firstChild) listEl.removeChild(listEl.firstChild);

  var items = acpGetFilteredDrawerPins();
  if (!items.length) {
    var emp = document.createElement("div");
    emp.className = "acp-review-empty";
    emp.setAttribute("data-acp-light-allowed", "1");
    emp.textContent = (acpReviewState.statusTab === "resolved")
      ? "Noch keine erledigten Korrektur-Pins in dieser Ansicht."
      : "Keine offenen Korrektur-Pins. Klicke direkt auf die Vorschau, um einen Pin zu setzen.";
    listEl.appendChild(emp);
    return;
  }

  for (var i = 0; i < items.length; i++) {
    (function(pin) {
      var isRes = (pin.status === "resolved");
      var isPend = Boolean(acpReviewState.pendingPinIds[pin.id]);
      var isConfDel = (acpReviewState.confirmDeletePinId === pin.id);

      var card = document.createElement("div");
      card.className = "acp-review-card" + (isRes ? " is-resolved" : "") + (acpReviewState.highlightedPinId === pin.id ? " is-highlighted" : "");
      card.setAttribute("data-acp-review-card-id", pin.id);
      card.setAttribute("data-acp-light-allowed", "1");

      var head = document.createElement("div");
      head.className = "acp-review-card-head";
      head.setAttribute("data-acp-light-allowed", "1");

      var numRow = document.createElement("div");
      numRow.className = "acp-review-card-num-row";
      numRow.setAttribute("data-acp-light-allowed", "1");

      var numBadge = document.createElement("span");
      numBadge.className = "acp-review-num-badge";
      numBadge.setAttribute("data-acp-light-allowed", "1");
      numBadge.textContent = "#" + String(pin.pin_number);
      numRow.appendChild(numBadge);

      var pageTag = document.createElement("span");
      pageTag.className = "acp-review-tag";
      pageTag.setAttribute("data-acp-light-allowed", "1");
      pageTag.textContent = String(pin.page || "index.html");
      numRow.appendChild(pageTag);

      var vpTag = document.createElement("span");
      vpTag.className = "acp-review-tag";
      vpTag.setAttribute("data-acp-light-allowed", "1");
      vpTag.textContent = (pin.viewport === "mobile") ? "Mobile" : "Desktop";
      numRow.appendChild(vpTag);

      if (acpReviewState.isInternal) {
        var visTag = document.createElement("span");
        visTag.className = "acp-review-tag " + (pin.visibility === "internal" ? "is-internal" : "is-client");
        visTag.setAttribute("data-acp-light-allowed", "1");
        visTag.textContent = (pin.visibility === "internal") ? "Intern" : "Kunde";
        numRow.appendChild(visTag);
      }

      if (acpReviewState.approxPinIds[pin.id]) {
        var approxTag = document.createElement("span");
        approxTag.className = "acp-review-tag is-approx";
        approxTag.setAttribute("data-acp-light-allowed", "1");
        approxTag.textContent = "Position geschaetzt";
        numRow.appendChild(approxTag);
      }

      head.appendChild(numRow);
      card.appendChild(head);

      if (pin.pin_kind === "update") {
        var kindTag = document.createElement("span");
        kindTag.className = "acp-review-tag is-update";
        kindTag.setAttribute("data-acp-light-allowed", "1");
        kindTag.textContent = "Geändert";
        numRow.appendChild(kindTag);
      }

      var replies = Array.isArray(pin.replies) ? pin.replies : [];
      var pinAudioUrl = pin.audio_gcs_path ? ("/api/auth/review-pins/" + encodeURIComponent(pin.id) + "/audio") : "";
      var isExpanded = Boolean(acpReviewState.expandedPinIds[pin.id]);

      if (replies.length === 0) {
        var jumpBtn = document.createElement("button");
        jumpBtn.type = "button";
        jumpBtn.className = "acp-review-jump-btn";
        jumpBtn.setAttribute("data-acp-light-allowed", "1");
        jumpBtn.title = "Im Simulator zu diesem Pin springen";
        jumpBtn.textContent = String(pin.comment || "");
        jumpBtn.addEventListener("click", function() { acpJumpToReviewPin(pin); });
        card.appendChild(jumpBtn);
        if (pinAudioUrl) {
          var pAud = document.createElement("audio");
          pAud.className = "acp-review-audio-player";
          pAud.controls = true;
          pAud.preload = "none";
          pAud.src = pinAudioUrl;
          pAud.setAttribute("data-acp-light-allowed", "1");
          card.appendChild(pAud);
        }
      } else {
        var earlierCount = replies.length;
        var toggleBtn = document.createElement("button");
        toggleBtn.type = "button";
        toggleBtn.className = "acp-review-thread-toggle";
        toggleBtn.setAttribute("data-acp-light-allowed", "1");
        toggleBtn.setAttribute("aria-expanded", isExpanded ? "true" : "false");
        toggleBtn.textContent = isExpanded
          ? "Verlauf einklappen"
          : (earlierCount === 1 ? "1 frühere Nachricht anzeigen" : (String(earlierCount) + " frühere Nachrichten anzeigen"));
        toggleBtn.addEventListener("click", function() {
          acpReviewState.expandedPinIds[pin.id] = !acpReviewState.expandedPinIds[pin.id];
          acpRenderReviewDrawer();
        });
        card.appendChild(toggleBtn);

        if (isExpanded) {
          var tList = document.createElement("div");
          tList.className = "acp-review-thread-list";
          tList.setAttribute("data-acp-light-allowed", "1");
          tList.appendChild(acpBuildReviewMsgNode(pin.author_email, pin.comment, pinAudioUrl, false));
          for (var ri = 0; ri < replies.length; ri++) {
            var rep = replies[ri];
            var repAud = rep.audio_gcs_path ? ("/api/auth/review-pins/replies/" + encodeURIComponent(rep.id) + "/audio") : "";
            tList.appendChild(acpBuildReviewMsgNode(rep.author_email, rep.comment, repAud, ri === replies.length - 1));
          }
          card.appendChild(tList);
        } else {
          var latest = replies[replies.length - 1];
          var latAud = latest.audio_gcs_path ? ("/api/auth/review-pins/replies/" + encodeURIComponent(latest.id) + "/audio") : "";
          card.appendChild(acpBuildReviewMsgNode(latest.author_email, latest.comment, latAud, true));
        }
      }

      var meta = document.createElement("div");
      meta.className = "acp-review-card-meta";
      meta.setAttribute("data-acp-light-allowed", "1");
      var authSpan = document.createElement("span");
      authSpan.textContent = String(pin.author_email || "");
      var typeSpan = document.createElement("span");
      typeSpan.textContent = (pin.pin_type === "rect") ? "Bereich" : "Punkt-Pin";
      meta.appendChild(authSpan);
      meta.appendChild(typeSpan);
      card.appendChild(meta);

      var actions = document.createElement("div");
      actions.className = "acp-review-card-actions";
      actions.setAttribute("data-acp-light-allowed", "1");

      var jmpBtn2 = document.createElement("button");
      jmpBtn2.type = "button";
      jmpBtn2.className = "acp-review-card-btn";
      jmpBtn2.setAttribute("data-acp-light-allowed", "1");
      jmpBtn2.textContent = "Zeigen";
      jmpBtn2.addEventListener("click", function() { acpJumpToReviewPin(pin); });
      actions.appendChild(jmpBtn2);

      var resBtn = document.createElement("button");
      resBtn.type = "button";
      resBtn.className = "acp-review-card-btn" + (isRes ? "" : " is-resolve");
      resBtn.setAttribute("data-acp-light-allowed", "1");
      resBtn.disabled = isPend;
      resBtn.textContent = isRes ? "Wieder öffnen" : "Erledigen";
      resBtn.addEventListener("click", function() {
        acpUpdateReviewPinStatus(pin, isRes ? "open" : "resolved");
      });
      actions.appendChild(resBtn);

      var delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "acp-review-card-btn" + (isConfDel ? " is-danger" : "");
      delBtn.setAttribute("data-acp-light-allowed", "1");
      delBtn.disabled = isPend;
      delBtn.textContent = isConfDel ? "Wirklich löschen?" : "Löschen";
      delBtn.addEventListener("click", function() { acpDeleteReviewPin(pin); });
      actions.appendChild(delBtn);

      if (pin.status !== "archived") {
        var repBtn = document.createElement("button");
        repBtn.type = "button";
        repBtn.className = "acp-review-card-btn";
        repBtn.setAttribute("data-acp-light-allowed", "1");
        repBtn.textContent = (acpReviewState.replyOpenPinId === pin.id) ? "Abbrechen" : "Antworten";
        repBtn.addEventListener("click", function() {
          if (acpReviewState.replyOpenPinId === pin.id) {
            acpStopAllReviewMedia();
            if (acpReviewState.replyDraftAudio) acpRemoveReviewDraftAudio("reply");
            acpReviewState.replyOpenPinId = null;
          } else {
            acpReviewState.replyOpenPinId = pin.id;
          }
          acpRenderReviewDrawer();
        });
        actions.appendChild(repBtn);
      }
      if (pin.status === "resolved") {
        var archBtn = document.createElement("button");
        archBtn.type = "button";
        archBtn.className = "acp-review-card-btn";
        archBtn.setAttribute("data-acp-light-allowed", "1");
        archBtn.textContent = "Archiv";
        archBtn.addEventListener("click", function() { acpUpdateReviewPinStatus(pin.id, "archived"); });
        actions.appendChild(archBtn);
      }
      card.appendChild(actions);

      if (acpReviewState.replyOpenPinId === pin.id && pin.status !== "archived") {
        var rBox = document.createElement("div");
        rBox.className = "acp-review-reply-box";
        rBox.setAttribute("data-acp-light-allowed", "1");
        var rTa = document.createElement("textarea");
        rTa.id = "acp-reply-comment-input";
        rTa.className = "acp-review-textarea";
        rTa.rows = 2;
        rTa.maxLength = 4000;
        rTa.placeholder = "Antwort eintippen oder einsprechen ...";
        rTa.setAttribute("data-acp-light-allowed", "1");
        rBox.appendChild(rTa);

        var rBar = document.createElement("div");
        rBar.className = "acp-review-voice-bar";
        rBar.setAttribute("data-acp-light-allowed", "1");

        var rMic = document.createElement("button");
        rMic.type = "button";
        rMic.id = "acp-btn-reply-record";
        rMic.className = "acp-review-voice-btn";
        rMic.setAttribute("data-acp-light-allowed", "1");
        rMic.addEventListener("click", function() { acpToggleReviewVoiceRecord("reply"); });
        var rMicLbl = document.createElement("span");
        rMicLbl.id = "acp-btn-reply-record-label";
        rMicLbl.setAttribute("data-acp-light-allowed", "1");
        rMicLbl.textContent = "Einsprechen";
        rMic.appendChild(rMicLbl);
        rBar.appendChild(rMic);

        var rChip = document.createElement("span");
        rChip.id = "acp-reply-audio-chip";
        rChip.className = "acp-review-audio-chip";
        rChip.setAttribute("data-acp-light-allowed", "1");
        rChip.hidden = !(acpReviewState.replyDraftAudio && acpReviewState.replyDraftAudio.draft_audio_path);
        var rChipLbl = document.createElement("span");
        rChipLbl.id = "acp-reply-audio-chip-label";
        rChipLbl.setAttribute("data-acp-light-allowed", "1");
        rChipLbl.textContent = "Sprachnotiz";
        rChip.appendChild(rChipLbl);
        rBar.appendChild(rChip);

        var rSend = document.createElement("button");
        rSend.type = "button";
        rSend.id = "acp-btn-reply-send";
        rSend.className = "acp-btn-primary";
        rSend.style.padding = "5px 12px";
        rSend.style.fontSize = "11.5px";
        rSend.setAttribute("data-acp-light-allowed", "1");
        rSend.textContent = "Senden";
        rSend.addEventListener("click", function() { acpSubmitReviewReply(pin); });
        rBar.appendChild(rSend);

        rBox.appendChild(rBar);
        card.appendChild(rBox);
      }

      listEl.appendChild(card);
    })(items[i]);
  }
}

function acpFocusPinCardInDrawer(pinId) {
  if (!pinId) return;
  acpReviewState.highlightedPinId = pinId;
  acpRenderReviewDrawer();
  var listEl = document.getElementById("acp-review-drawer-list");
  if (listEl) {
    var card = listEl.querySelector('[data-acp-review-card-id="' + String(pinId).replace(/"/g, "") + '"]');
    if (card && typeof card.scrollIntoView === "function") {
      card.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }
}

function acpJumpToReviewPin(pin) {
  if (!pin) return;
  var targetVp = (pin.viewport === "mobile") ? "mobile" : "desktop";
  if (acpReviewState.viewport !== targetVp && typeof acpSetSimulatorDevice === "function") {
    acpSetSimulatorDevice(targetVp);
  }

  var curPage = acpNormalizeReviewPageCmp(acpGetCurrentReviewPageName());
  var targetPage = acpNormalizeReviewPageCmp(pin.page);
  if (curPage !== targetPage && typeof ACP_STELLEN !== "undefined" && Array.isArray(ACP_STELLEN)) {
    var targetJob = null;
    for (var i = 0; i < ACP_STELLEN.length; i++) {
      var jf = acpNormalizeReviewPageCmp(ACP_STELLEN[i].datei);
      if (jf === targetPage) {
        targetJob = ACP_STELLEN[i];
        break;
      }
    }
    if (targetJob && typeof acpSwitchJob === "function") {
      acpReviewState.pendingJumpPinId = pin.id;
      acpSwitchJob(targetJob.id);
      return;
    }
  }
  setTimeout(function() { acpScrollAndPulsePin(pin); }, 90);
}

function acpScrollAndPulsePin(pin) {
  var doc = acpGetReviewIframeDoc();
  if (!doc) return;
  acpSyncReviewOverlaySizeAndPins();
  var layer = doc.getElementById("acp-review-pin-layer");
  if (!layer) return;
  var marker = layer.querySelector('[data-acp-pin-id="' + String(pin.id).replace(/"/g, "") + '"]');
  if (marker && typeof marker.scrollIntoView === "function") {
    marker.scrollIntoView({ behavior: "smooth", block: "center" });
    marker.classList.add("is-pulsing");
    setTimeout(function() { marker.classList.remove("is-pulsing"); }, 1800);
  }
  acpFocusPinCardInDrawer(pin.id);
}

function acpResolvePinDocPosition(pin, doc, docW, docH) {
  var win = doc.defaultView;
  var sx = win ? (win.scrollX || 0) : 0;
  var sy = win ? (win.scrollY || 0) : 0;
  var approx = false;
  var anchor = null;

  try {
    if (pin.css_selector) {
      var el = doc.querySelector(pin.css_selector);
      if (el) {
        var r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) anchor = { el: el, rect: r };
      }
    }
    if (!anchor && pin.data_slot) {
      var elSlot = doc.querySelector('[data-slot="' + String(pin.data_slot).replace(/"/g, '\\"') + '"]');
      if (elSlot) {
        var rs = elSlot.getBoundingClientRect();
        if (rs.width > 0 && rs.height > 0) { anchor = { el: elSlot, rect: rs }; approx = true; }
      }
    }
    if (!anchor && pin.section_id) {
      var elSec = doc.querySelector('[data-section-id="' + String(pin.section_id).replace(/"/g, '\\"') + '"], [data-section="' + String(pin.section_id).replace(/"/g, '\\"') + '"]') || doc.getElementById(pin.section_id);
      if (elSec) {
        var rsec = elSec.getBoundingClientRect();
        if (rsec.width > 0 && rsec.height > 0) { anchor = { el: elSec, rect: rsec }; approx = true; }
      }
    }
  } catch (_) {}

  if (pin.pin_type === "rect") {
    if (anchor) {
      var baseW = Math.max(anchor.rect.width, 1);
      var baseH = Math.max(anchor.rect.height, 1);
      return {
        approx: approx,
        left: (anchor.rect.left + sx) + (Number(pin.rel_x) / 100) * baseW,
        top: (anchor.rect.top + sy) + (Number(pin.rel_y) / 100) * baseH,
        width: Math.max(12, (Number(pin.rel_w || 10) / 100) * baseW),
        height: Math.max(12, (Number(pin.rel_h || 10) / 100) * baseH)
      };
    }
    return {
      approx: true,
      left: (Number(pin.page_x_pct) / 100) * docW,
      top: (Number(pin.page_y_pct) / 100) * docH,
      width: Math.max(24, (Number(pin.rel_w || 20) / 100) * docW),
      height: Math.max(24, (Number(pin.rel_h || 12) / 100) * docH)
    };
  }

  if (anchor) {
    return {
      approx: approx,
      left: (anchor.rect.left + sx) + (Number(pin.rel_x) / 100) * anchor.rect.width,
      top: (anchor.rect.top + sy) + (Number(pin.rel_y) / 100) * anchor.rect.height
    };
  }
  return {
    approx: true,
    left: (Number(pin.page_x_pct) / 100) * docW,
    top: (Number(pin.page_y_pct) / 100) * docH
  };
}

function acpSyncReviewOverlaySizeAndPins() {
  if (!acpReviewState.active) return;
  var doc = acpGetReviewIframeDoc();
  if (!doc || !doc.body) return;
  var layer = doc.getElementById("acp-review-pin-layer");
  if (!layer) return;

  var docEl = doc.documentElement;
  var docW = Math.max(docEl ? docEl.scrollWidth : 0, doc.body.scrollWidth || 0, 1);
  var docH = Math.max(docEl ? docEl.scrollHeight : 0, doc.body.scrollHeight || 0, 1);
  layer.style.width = docW + "px";
  layer.style.height = docH + "px";

  while (layer.firstChild) layer.removeChild(layer.firstChild);

  var curPage = acpNormalizeReviewPageCmp(acpGetCurrentReviewPageName());
  var curVp = acpReviewState.viewport || "desktop";
  var items = acpGetFilteredDrawerPins();
  var approxChanged = false;

  for (var i = 0; i < items.length; i++) {
    var pin = items[i];
    if (acpNormalizeReviewPageCmp(pin.page) !== curPage) continue;
    if (pin.viewport !== curVp) continue;

    var pos = acpResolvePinDocPosition(pin, doc, docW, docH);
    var prevApprox = Boolean(acpReviewState.approxPinIds[pin.id]);
    if (pos.approx !== prevApprox) {
      if (pos.approx) acpReviewState.approxPinIds[pin.id] = true;
      else delete acpReviewState.approxPinIds[pin.id];
      approxChanged = true;
    }

    if (pin.pin_type === "rect") {
      var box = doc.createElement("div");
      box.className = "acp-rv-rect" + (pin.status === "resolved" ? " is-resolved" : "") + (pin.visibility === "internal" ? " is-internal" : "");
      box.setAttribute("data-acp-review-ui", "1");
      box.setAttribute("data-acp-pin-id", pin.id);
      box.style.left = pos.left + "px";
      box.style.top = pos.top + "px";
      box.style.width = pos.width + "px";
      box.style.height = pos.height + "px";

      var rBadge = doc.createElement("button");
      rBadge.type = "button";
      rBadge.className = "acp-rv-rect-badge";
      rBadge.setAttribute("data-acp-review-ui", "1");
      rBadge.setAttribute("data-acp-pin-id", pin.id);
      rBadge.textContent = "#" + String(pin.pin_number);
      box.appendChild(rBadge);
      layer.appendChild(box);
    } else {
      var marker = doc.createElement("button");
      marker.type = "button";
      marker.className = "acp-rv-pin" + (pin.status === "resolved" ? " is-resolved" : "") + (pin.visibility === "internal" ? " is-internal" : "");
      marker.setAttribute("data-acp-review-ui", "1");
      marker.setAttribute("data-acp-pin-id", pin.id);
      marker.style.left = pos.left + "px";
      marker.style.top = pos.top + "px";
      marker.textContent = "#" + String(pin.pin_number);
      layer.appendChild(marker);
    }
  }

  if (acpReviewState.composerOpen && acpReviewState.draft && acpNormalizeReviewPageCmp(acpReviewState.draft.page) === curPage) {
    var d = acpReviewState.draft;
    if (d.pin_type === "rect") {
      var dBox = doc.createElement("div");
      dBox.className = "acp-rv-drag-box";
      dBox.setAttribute("data-acp-review-ui", "1");
      dBox.style.left = (d.previewLeft || 0) + "px";
      dBox.style.top = (d.previewTop || 0) + "px";
      dBox.style.width = (d.previewW || 40) + "px";
      dBox.style.height = (d.previewH || 40) + "px";
      layer.appendChild(dBox);
    } else {
      var dPin = doc.createElement("div");
      dPin.className = "acp-rv-pin is-draft";
      dPin.setAttribute("data-acp-review-ui", "1");
      dPin.style.left = (d.previewDocX || 0) + "px";
      dPin.style.top = (d.previewDocY || 0) + "px";
      dPin.textContent = "+";
      layer.appendChild(dPin);
    }
  }

  if (approxChanged) {
    acpRenderReviewDrawer();
  }
}

window.addEventListener("resize", function() {
  if (acpReviewState.active) {
    acpUpdateReviewTopbarOffset();
    acpSyncReviewOverlaySizeAndPins();
  }
}, { passive: true });

window.acpSetReviewMode = acpSetReviewMode;
window.acpToggleReviewMode = acpToggleReviewMode;
window.acpSetReviewStatusTab = acpSetReviewStatusTab;
window.acpSetReviewVisFilter = acpSetReviewVisFilter;
window.acpToggleReviewTouchRectMode = acpToggleReviewTouchRectMode;
window.acpSetComposerVisibility = acpSetComposerVisibility;
window.acpCancelReviewComposer = acpCancelReviewComposer;
window.acpSubmitReviewPin = acpSubmitReviewPin;
window.acpLoadMoreReviewPins = acpLoadMoreReviewPins;
window.acpSyncReviewModeOnIframe = acpSyncReviewModeOnIframe;
window.acpSyncReviewOverlaySizeAndPins = acpSyncReviewOverlaySizeAndPins;
