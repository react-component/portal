import * as React from 'react';
import {
  getTargetScrollBarSize,
  removeCSS,
  updateCSS,
  useLayoutEffect,
} from '@rc-component/util';
import { isBodyOverflowing } from './util';

const UNIQUE_ID = `rc-util-locker-${Date.now()}`;

let uuid = 0;

function getScrollBarCompensation() {
  if (!isBodyOverflowing()) {
    return '';
  }

  const root = window.getComputedStyle(document.documentElement);
  if (!root.getPropertyValue('scrollbar-gutter').includes('stable')) {
    const { width } = getTargetScrollBarSize(document.body);
    return `width: calc(100% - ${width}px);`;
  }

  // A stable viewport gutter does not reserve space for a separate body scrollbar.
  if (root.overflowY && root.overflowY !== 'visible') {
    const body = window.getComputedStyle(document.body);
    const gutter = body.getPropertyValue('scrollbar-gutter');
    if (gutter.includes('both-edges')) {
      return '';
    }

    // Preserve an earlier lock and temporarily override an inline auto gutter.
    if (
      gutter === 'stable' ||
      body.overflowY === 'scroll' ||
      (body.overflowY === 'auto' &&
        document.body.scrollHeight > document.body.clientHeight)
    ) {
      return 'scrollbar-gutter: stable !important;';
    }
  }

  return '';
}

export default function useScrollLocker(lock?: boolean) {
  const mergedLock = !!lock;
  const [id] = React.useState(() => {
    uuid += 1;
    return `${UNIQUE_ID}_${uuid}`;
  });

  useLayoutEffect(() => {
    if (mergedLock) {
      updateCSS(
        `
html body {
  overflow-y: hidden;
  ${getScrollBarCompensation()}
}`,
        id,
      );
    } else {
      removeCSS(id);
    }

    return () => {
      removeCSS(id);
    };
  }, [mergedLock, id]);
}
