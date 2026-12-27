import * as React from 'react';
import { canUseDom, useLayoutEffect } from '@rc-component/util';
import OrderContext from './Context';
import type { QueueCreate } from './Context';

const EMPTY_LIST = [];

/**
 * Will add `div` to document. Nest call will keep order
 * @param render Render DOM in document
 */
export default function useDom(
  render: boolean,
  debug?: string,
): [HTMLDivElement, QueueCreate] {
  const [ele] = React.useState(() => {
    if (!canUseDom()) {
      return null;
    }

    const defaultEle = document.createElement('div');

    if (process.env.NODE_ENV !== 'production' && debug) {
      defaultEle.setAttribute('data-debug', debug);
    }

    return defaultEle;
  });

  // ========================== Order ==========================
  const appendedRef = React.useRef(false);

  const queueCreate = React.useContext(OrderContext);
  const [queue, setQueue] = React.useState<VoidFunction[]>(EMPTY_LIST);

  const mergedQueueCreate =
    queueCreate ||
    (!render || appendedRef.current
      ? undefined
      : (appendFn: VoidFunction) => {
          setQueue(origin => {
            const newQueue = [appendFn, ...origin];
            return newQueue;
          });
        });

  // =========================== DOM ===========================
  function append() {
    if (!ele.parentElement) {
      document.body.appendChild(ele);
    }

    appendedRef.current = true;
  }

  function cleanup() {
    ele.parentElement?.removeChild(ele);

    appendedRef.current = false;
  }

  useLayoutEffect(() => {
    let active = true;
    if (render) {
      if (queueCreate) {
        // The child can unmount before its parent drains the queue.
        queueCreate(() => {
          if (active) append();
        });
      } else {
        append();
      }
    } else {
      cleanup();
    }

    return () => {
      active = false;
      cleanup();
    };
  }, [render]);

  useLayoutEffect(() => {
    if (queue.length) {
      queue.forEach(appendFn => appendFn());
      // A child can queue a new append during this commit.
      setQueue(pending => {
        if (pending === queue) return EMPTY_LIST;
        const processed = new Set(queue);
        return pending.filter(appendFn => !processed.has(appendFn));
      });
    }
  }, [queue]);

  return [ele, mergedQueueCreate];
}
