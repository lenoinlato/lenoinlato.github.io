(function () {
      var INTRO_KEY = 'lp_intro_played';
      var FADE_DURATION_MS = 250;
      var root = document.documentElement;
      var isNavigating = false;

      function prefersReducedMotion() {
            return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      }

      function markIntroPlayed() {
            try {
                  sessionStorage.setItem(INTRO_KEY, '1');
            } catch (e) {}
      }

      function revealPage() {
            if (!root.classList.contains('page-enter')) return;
            requestAnimationFrame(function () {
                  requestAnimationFrame(function () {
                        root.classList.remove('page-enter');
                  });
            });
      }

      // Ensure subsequent page loads fade in smoothly once ready
      if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', revealPage, { once: true });
      } else {
            revealPage();
      }
      window.addEventListener('load', function () {
            root.classList.remove('page-enter');
      }, { once: true });

      // Restore visibility when navigating back/forward via browser cache (bfcache)
      window.addEventListener('pageshow', function () {
            isNavigating = false;
            root.classList.remove('page-leaving', 'page-enter');
      });

      function isSamePage(url) {
            return (
                  url.protocol === window.location.protocol &&
                  url.host === window.location.host &&
                  url.pathname === window.location.pathname &&
                  url.search === window.location.search
            );
      }

      function resolveInternalUrl(rawHref) {
            if (!rawHref) return null;
            var trimmed = rawHref.trim();
            if (
                  !trimmed ||
                  trimmed.charAt(0) === '#' ||
                  /^(mailto:|tel:|javascript:|data:)/i.test(trimmed)
            ) {
                  return null;
            }
            var url;
            try {
                  url = new URL(trimmed, window.location.href);
            } catch (e) {
                  return null;
            }
            if (
                  url.protocol !== window.location.protocol ||
                  url.host !== window.location.host
            ) {
                  return null;
            }
            if (isSamePage(url)) {
                  return null;
            }
            return url.href;
      }

      function fadeAndNavigate(targetUrl) {
            if (isNavigating) return;
            isNavigating = true;
            markIntroPlayed();

            var resizeMenu = document.getElementById('resize');
            if (resizeMenu && resizeMenu.classList.contains('active')) {
                  resizeMenu.classList.remove('active');
                  var toggleBtn = document.getElementById('toggle');
                  if (toggleBtn) toggleBtn.classList.remove('on');
            }

            if (prefersReducedMotion()) {
                  window.location.href = targetUrl;
                  return;
            }

            root.classList.add('page-leaving');
            window.setTimeout(function () {
                  window.location.href = targetUrl;
            }, FADE_DURATION_MS);
      }

      // Intercept internal <a> links and onclick="location.href='...'" elements
      document.addEventListener(
            'click',
            function (e) {
                  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
                        return;
                  }

                  var anchor = e.target.closest('a[href]');
                  if (anchor) {
                        if (anchor.target && anchor.target !== '_self') return;
                        if (anchor.hasAttribute('download')) return;
                        var anchorUrl = resolveInternalUrl(anchor.getAttribute('href'));
                        if (anchorUrl) {
                              e.preventDefault();
                              e.stopPropagation();
                              fadeAndNavigate(anchorUrl);
                        }
                        return;
                  }

                  var onclickEl = e.target.closest('[onclick]');
                  if (onclickEl) {
                        var handler = onclickEl.getAttribute('onclick') || '';
                        var match = handler.match(/location\.href\s*=\s*['"]([^'"]+)['"]/);
                        if (match) {
                              var cardUrl = resolveInternalUrl(match[1]);
                              if (cardUrl) {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    fadeAndNavigate(cardUrl);
                              }
                        }
                  }
            },
            true
      );
})();
