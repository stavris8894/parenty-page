// Parenty website analytics (Google Tag Manager GTM-TK4KS8P7 + Google Consent Mode v2 + Meta Pixel)
// Runs synchronously in <head> before gtm.js so default consent is always registered first.
(function () {
    var CONSENT_KEY = "analytics_consent";
    var UTM_STORAGE_KEY = "parenty_utm";
    var APPLE_PROVIDER_TOKEN = "128447108";
    var META_PIXEL_ID = "1472113688375456";
    var UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
    var EEA_UK_CH = [
        "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR",
        "HU", "IS", "IE", "IT", "LV", "LI", "LT", "LU", "MT", "NL", "NO", "PL",
        "PT", "RO", "SK", "SI", "ES", "SE", "GB", "CH"
    ];

    function loadAttribution() {
        var params = new URLSearchParams(window.location.search);
        var fromUrl = {};
        var hasUrlUtm = false;
        UTM_KEYS.forEach(function (key) {
            var val = params.get(key);
            if (val) {
                fromUrl[key] = val;
                if (key === "utm_source" || key === "utm_campaign") hasUrlUtm = true;
            }
        });
        if (hasUrlUtm) {
            try {
                sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(fromUrl));
            } catch (e) {}
            return fromUrl;
        }
        try {
            var cached = sessionStorage.getItem(UTM_STORAGE_KEY);
            if (cached) return JSON.parse(cached) || {};
        } catch (e) {}
        return {};
    }

    var activeUtms = loadAttribution();

    function decorateStoreUrl(href) {
        if (!href || (!activeUtms.utm_campaign && !activeUtms.utm_source)) return href;
        try {
            var url = new URL(href, window.location.origin);
            if (url.hostname === "play.google.com" && !url.searchParams.has("referrer")) {
                var refParams = new URLSearchParams();
                UTM_KEYS.forEach(function (key) {
                    if (activeUtms[key]) refParams.set(key, activeUtms[key]);
                });
                if (refParams.toString()) {
                    url.searchParams.set("referrer", refParams.toString());
                    return url.toString();
                }
            } else if (url.hostname === "apps.apple.com" && APPLE_PROVIDER_TOKEN && !url.searchParams.has("ct")) {
                var ct = String(activeUtms.utm_campaign || activeUtms.utm_source).slice(0, 40);
                url.pathname = url.pathname.replace(/\/app\/[^/]+\/id(\d+)/, "/app/apple-store/id$1");
                url.searchParams.set("pt", APPLE_PROVIDER_TOKEN);
                url.searchParams.set("ct", ct);
                url.searchParams.set("mt", "8");
                return url.toString();
            }
        } catch (e) {}
        return href;
    }

    window.__parentyDecorateStoreUrl = decorateStoreUrl;

    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () {
        window.dataLayer.push(arguments);
    };

    var saved = null;
    try {
        saved = localStorage.getItem(CONSENT_KEY);
    } catch (e) {}

    function consentPayload(status) {
        return {
            analytics_storage: status,
            ad_storage: status,
            ad_user_data: status,
            ad_personalization: status
        };
    }

    // Privacy-protective by default in EEA/UK/CH; outside those regions granted unless declined.
    if (saved === "granted") {
        window.gtag("consent", "default", consentPayload("granted"));
    } else if (saved === "denied") {
        window.gtag("consent", "default", consentPayload("denied"));
    } else {
        var eeaDefault = consentPayload("denied");
        eeaDefault.region = EEA_UK_CH;
        eeaDefault.wait_for_update = 500;
        window.gtag("consent", "default", eeaDefault);
        window.gtag("consent", "default", consentPayload("granted"));
    }

    window.gtag("js", new Date());
    window.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });

    // Meta Pixel (Parenty Website Pixel) for Instagram/Meta conversion optimization
    var fbqReadyCallbacks = [];
    window.__parentyFbqReady = false;
    function markFbqReady() {
        if (window.__parentyFbqReady) return;
        window.__parentyFbqReady = true;
        while (fbqReadyCallbacks.length) {
            try { fbqReadyCallbacks.shift()(); } catch (e) {}
        }
    }
    window.__parentyOnFbqReady = function (cb) {
        if (typeof cb !== "function") return;
        if (window.__parentyFbqReady) cb();
        else fbqReadyCallbacks.push(cb);
    };

    if (META_PIXEL_ID && !window.fbq) {
        (function (f, b, e, v, n, t, s) {
            if (f.fbq) return;
            n = f.fbq = function () {
                n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
            };
            if (!f._fbq) f._fbq = n;
            n.push = n;
            n.loaded = true;
            n.version = "2.0";
            n.queue = [];
            t = b.createElement(e);
            t.async = true;
            t.src = v;
            t.onload = markFbqReady;
            t.onerror = markFbqReady;
            s = b.getElementsByTagName(e)[0];
            if (s && s.parentNode) s.parentNode.insertBefore(t, s);
            else b.head.appendChild(t);
        })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
        if (saved === "denied") {
            window.fbq("consent", "revoke");
        }
        window.fbq("init", META_PIXEL_ID);
        window.fbq("track", "PageView");
    } else {
        markFbqReady();
    }

    function isLikelyEeaUkCh() {
        try {
            var tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
            if (!tz) return true;
            if (tz.indexOf("Europe/") === 0) return true;
            if (tz === "Asia/Nicosia" || tz === "Atlantic/Reykjavik" || tz === "Atlantic/Canary" ||
                tz === "Atlantic/Madeira" || tz === "Atlantic/Azores" || tz === "Atlantic/Faroe") {
                return true;
            }
            return false;
        } catch (e) {
            return true;
        }
    }

    function trackStoreClick(store, placement, pageLang) {
        window.dataLayer.push({
            event: "store_click",
            store: store,
            page_lang: pageLang || document.documentElement.lang || "en",
            placement: placement || "page"
        });
        if (typeof window.fbq === "function") {
            window.fbq("track", "Lead", {
                content_name: store,
                content_category: placement || "page",
                content_type: "app_download"
            });
            window.fbq("trackCustom", "StoreClick", {
                store: store,
                placement: placement || "page",
                page_lang: pageLang || document.documentElement.lang || "en"
            });
        }
    }

    window.__parentyTrackStoreClick = trackStoreClick;

    function setConsent(value) {
        try {
            localStorage.setItem(CONSENT_KEY, value);
        } catch (e) {}
        var status = value === "granted" ? "granted" : "denied";
        window.gtag("consent", "update", consentPayload(status));
        if (typeof window.fbq === "function") {
            window.fbq("consent", status === "granted" ? "grant" : "revoke");
        }
        window.dataLayer.push({
            event: "consent_updated",
            analytics_consent: status
        });
    }

    document.addEventListener("DOMContentLoaded", function () {
        var banner = document.getElementById("cookieBanner");
        var acceptBtn = document.getElementById("cookieAccept");
        var declineBtn = document.getElementById("cookieDecline");

        if (banner) {
            if (saved !== "granted" && saved !== "denied" && isLikelyEeaUkCh()) {
                banner.hidden = false;
            }
            if (acceptBtn) {
                acceptBtn.addEventListener("click", function () {
                    setConsent("granted");
                    banner.hidden = true;
                });
            }
            if (declineBtn) {
                declineBtn.addEventListener("click", function () {
                    setConsent("denied");
                    banner.hidden = true;
                });
            }
            document.querySelectorAll("[data-cookie-settings]").forEach(function (trigger) {
                trigger.addEventListener("click", function () {
                    banner.hidden = false;
                    if (declineBtn) declineBtn.focus();
                });
            });
        }

        // Forward UTM attribution to outbound App Store and Google Play links
        document.querySelectorAll('a[href*="apps.apple.com"], a[href*="play.google.com"]').forEach(function (anchor) {
            var currentHref = anchor.getAttribute("href");
            var decorated = decorateStoreUrl(currentHref);
            if (decorated !== currentHref) anchor.setAttribute("href", decorated);
        });

        // Push clean GTM Data Layer & Meta Pixel events for App Store / Google Play clicks and audience switches
        var pageLang = document.documentElement.lang || "en";
        var isMobileUa = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || "") ||
            (/Macintosh/.test(navigator.userAgent || "") && navigator.maxTouchPoints > 1);
        document.addEventListener("click", function (event) {
            var link = event.target && event.target.closest ? event.target.closest("a[href]") : null;
            if (link) {
                var href = decorateStoreUrl(link.getAttribute("href") || "");
                var store = null;
                if (href.indexOf("apps.apple.com") !== -1) store = "app_store";
                else if (href.indexOf("play.google.com") !== -1) store = "google_play";
                if (store) {
                    if (link.dataset && link.dataset.storeNavPending === "1") {
                        event.preventDefault();
                        return;
                    }
                    var section = link.closest("section, nav, header, footer, main");
                    var placement = (link.dataset && link.dataset.placement) ||
                        (section && (section.id || section.className.split(" ")[0])) || "page";
                    trackStoreClick(store, placement, pageLang);

                    // On mobile (especially iOS Instagram In-App Browser), Universal Links immediately suspend
                    // the WebView before fbq("track", "Lead") finishes sending. Hold navigation ~220ms to flush.
                    var unmodified = !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0;
                    if (unmodified && (isMobileUa || link.getAttribute("target") !== "_blank")) {
                        event.preventDefault();
                        if (link.dataset) link.dataset.storeNavPending = "1";
                        window.setTimeout(function () {
                            if (link.dataset) delete link.dataset.storeNavPending;
                            window.location.href = href;
                        }, 220);
                    }
                }
            }

            var audBtn = event.target && event.target.closest ? event.target.closest(".mode-switch [data-audience], .audience-switch [data-audience]") : null;
            if (audBtn && audBtn.getAttribute("aria-current") !== "page") {
                window.dataLayer.push({
                    event: "audience_switch",
                    audience: audBtn.dataset.audience || "",
                    page_lang: pageLang
                });
            }
        });
    });
})();
