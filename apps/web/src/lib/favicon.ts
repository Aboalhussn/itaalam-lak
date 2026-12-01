import { dayKey, daysAway, iconState, type AppState, type IconState } from '@itaalam/core';
import sunrise from '@assets/brand/icon-states/icon-rounded-sunrise.svg?url';
import sunset from '@assets/brand/icon-states/icon-rounded-sunset.svg?url';
import moon from '@assets/brand/icon-states/icon-rounded-moon.svg?url';
import sleep from '@assets/brand/icon-states/icon-rounded-sleep.svg?url';

const FAVICONS: Record<IconState, string> = { sunrise, sunset, moon, sleep };

/** Browser tab icon follows days away (installed PWA icons are fixed by the manifest and can't change). */
export function applyFavicon(state: AppState, now = Date.now()) {
  const which: IconState = state.settings.dynamicIcon ? iconState(daysAway(state.progress, dayKey(now))) : 'sunrise';
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  link.type = 'image/svg+xml';
  link.href = FAVICONS[which];
  link.dataset.state = which;
}
