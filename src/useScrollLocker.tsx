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

export default function useScrollLocker(lock?: boolean) {
  const mergedLock = !!lock;
  const [id] = React.useState(() => {
    uuid += 1;
    return `${UNIQUE_ID}_${uuid}`;
  });

  useLayoutEffect(() => {
    if (mergedLock) {
      const scrollbarSize = getTargetScrollBarSize(document.body).width;
      // A stable root gutter still occupies space when scrolling is locked.
      const needsCompensation =
        isBodyOverflowing() &&
        !window
          .getComputedStyle(document.documentElement)
          .getPropertyValue('scrollbar-gutter')
          .includes('stable');

      updateCSS(
        `
html body {
  overflow-y: hidden;
  ${needsCompensation ? `width: calc(100% - ${scrollbarSize}px);` : ''}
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
