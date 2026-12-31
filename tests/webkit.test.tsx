import React from 'react';
import { render } from '@testing-library/react';
import Portal from '../src';

jest.mock('../src/util', () => {
  const origin = jest.requireActual('../src/util');
  return {
    ...origin,
    isBodyOverflowing: () => true,
  };
});

jest.mock('@rc-component/util', () => {
  const origin = jest.requireActual('@rc-component/util');
  const React = jest.requireActual('react');
  return {
    ...origin,
    // Revert `useLayoutEffect` back to real one since we should keep order for test
    useLayoutEffect: React.useLayoutEffect,
    getTargetScrollBarSize: () => ({ width: 93, height: 1128 }),
  };
});

describe('::-webkit-scrollbar', () => {
  it('support ::-webkit-scrollbar', () => {
    render(
      <Portal open autoLock>
        <p />
      </Portal>,
    );

    expect(document.body).toHaveStyle({
      width: 'calc(100% - 93px)',
    });
  });

  it.each(['stable', 'stable both-edges'])(
    'keeps the body width with scrollbar-gutter: %s on the root',
    gutter => {
      const { style } = document.documentElement;
      style.setProperty('scrollbar-gutter', gutter);
      try {
        const width = window.getComputedStyle(document.body).width;
        render(<Portal open autoLock />);

        expect(document.body).toHaveStyle({ overflowY: 'hidden' });
        expect(window.getComputedStyle(document.body).width).toBe(width);
      } finally {
        style.removeProperty('scrollbar-gutter');
      }
    },
  );

  it('reserves a separate body scrollbar with a stable root gutter', () => {
    const style = document.createElement('style');
    style.textContent = `
      html { overflow-y: hidden; scrollbar-gutter: stable; }
      body { overflow-y: scroll; }
    `;
    document.head.appendChild(style);
    try {
      render(<Portal open autoLock />);

      expect(document.body).toHaveStyle({
        overflowY: 'hidden',
        'scrollbar-gutter': 'stable',
      });
    } finally {
      style.remove();
    }
  });
});
