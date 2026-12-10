import { useEffect } from 'react';

/**
 * Webflow-style bidirectional scroll reveal observer.
 * Reveals elements with weighted Ease-Out-Quint motion when entering the viewport
 * from either scrolling down or scrolling back up, and resets when scrolled out.
 */
export const useScrollRevealObserver = (watchKey) => {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;

    const prefersReduced =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const observed = new WeakSet();

    const setInitialOrVisible = (el) => {
      if (prefersReduced || typeof IntersectionObserver === 'undefined') {
        el.setAttribute('data-wf-visible', 'true');
        return;
      }
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight || 800;
      const inView = rect.top < vh - 16 && rect.bottom > 16;
      if (inView) {
        el.setAttribute('data-wf-visible', 'true');
      } else {
        el.setAttribute('data-wf-visible', 'false');
        el.setAttribute('data-wf-dir', rect.top < 0 ? 'up' : 'down');
      }
    };

    const observer =
      !prefersReduced && typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                const el = entry.target;
                if (entry.isIntersecting) {
                  el.setAttribute('data-wf-visible', 'true');
                } else {
                  el.setAttribute('data-wf-visible', 'false');
                  el.setAttribute(
                    'data-wf-dir',
                    entry.boundingClientRect.top < 0 ? 'up' : 'down'
                  );
                }
              }
            },
            {
              threshold: 0.05,
              rootMargin: '0px 0px -24px 0px',
            }
          )
        : null;

    const registerElements = () => {
      const nodes = document.querySelectorAll('[data-wf-reveal]');
      nodes.forEach((el) => {
        if (!observed.has(el)) {
          observed.add(el);
          setInitialOrVisible(el);
          if (observer) observer.observe(el);
        }
      });
    };

    registerElements();

    const mutationObserver = new MutationObserver(() => {
      registerElements();
    });
    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => {
      mutationObserver.disconnect();
      if (observer) observer.disconnect();
    };
  }, [watchKey]);
};
