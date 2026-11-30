import { useEvent } from '@rc-component/util';
import { createContext, useContext, useEffect, useMemo } from 'react';
import { type EscCallback } from './Portal';

interface EscRegistration {
  parent: EscRegistration | null;
  onEsc: EscCallback;
}

export const EscContext = createContext<EscRegistration | null>(null);
let stack: EscRegistration[] = [];

const IME_LOCK_DURATION = 200;
let lastCompositionEndTime = 0;

// Export for testing
export const _test =
  process.env.NODE_ENV === 'test'
    ? () => ({
        stack,
        reset: () => {
          // Not reset stack to ensure effect will clean up correctly
          lastCompositionEndTime = 0;
        },
      })
    : null;

// Global event handlers
const onGlobalKeyDown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && !event.isComposing) {
    const now = Date.now();
    if (now - lastCompositionEndTime < IME_LOCK_DURATION) {
      return;
    }

    const len = stack.length;
    for (let i = len - 1; i >= 0; i -= 1) {
      stack[i].onEsc({
        top: i === len - 1,
        event,
      });
    }
  }
};

const onGlobalCompositionEnd = () => {
  lastCompositionEndTime = Date.now();
};

function attachGlobalEventListeners() {
  window.addEventListener('keydown', onGlobalKeyDown);
  window.addEventListener('compositionend', onGlobalCompositionEnd);
}

function detachGlobalEventListeners() {
  if (stack.length === 0) {
    window.removeEventListener('keydown', onGlobalKeyDown);
    window.removeEventListener('compositionend', onGlobalCompositionEnd);
  }
}

function isDescendant(entry: EscRegistration, ancestor: EscRegistration) {
  for (let parent = entry.parent; parent; parent = parent.parent) {
    if (parent === ancestor) {
      return true;
    }
  }
  return false;
}

export default function useEscKeyDown(open: boolean, onEsc?: EscCallback) {
  const parent = useContext(EscContext);
  const onEventEsc = useEvent(onEsc);
  const registration = useMemo(
    () => ({ parent, onEsc: onEventEsc }),
    [parent, onEventEsc],
  );

  useEffect(() => {
    if (!open) {
      return;
    }

    // Child effects can run before their parent's effect.
    const firstChild = stack.findIndex(entry =>
      isDescendant(entry, registration),
    );
    stack.splice(
      firstChild === -1 ? stack.length : firstChild,
      0,
      registration,
    );
    attachGlobalEventListeners();

    return () => {
      stack = stack.filter(entry => entry !== registration);
      detachGlobalEventListeners();
    };
  }, [open, registration]);

  return registration;
}
