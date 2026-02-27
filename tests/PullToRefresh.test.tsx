// @vitest-environment jsdom
import { render, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { PullToRefresh } from '../components/ui/PullToRefresh';

// Mock soundService
vi.mock('../services/soundService', () => ({
  soundService: {
    playRefresh: vi.fn(),
    playTick: vi.fn(),
    playTap: vi.fn(),
    playSuccess: vi.fn(),
  },
}));

// Mock framer-motion
vi.mock('framer-motion', async () => {
  const actual = await vi.importActual('framer-motion');
  const MotionValue = actual.MotionValue;
  const useMotionValue = actual.useMotionValue;

  return {
    ...actual,
    animate: vi.fn(),
    useMotionValue: useMotionValue,
    MotionValue: MotionValue,
  };
});

describe('PullToRefresh Performance', () => {
  let addEventListenerSpy: any;

  beforeEach(() => {
    addEventListenerSpy = vi.spyOn(HTMLElement.prototype, 'addEventListener');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('demonstrates event listener STABILITY on drag', async () => {
    const onRefresh = vi.fn().mockResolvedValue(undefined);

    const { getByText } = render(
      <PullToRefresh onRefresh={onRefresh}>
        <div>Test Content</div>
      </PullToRefresh>
    );

    const content = getByText('Test Content');
    const container = content.parentElement?.parentElement;
    if (!container) throw new Error('Container not found');

    // Initial mount calls
    // The optimized component should add listeners once.
    // Note: Due to React Strict Mode or test environment quirks, it might unmount/remount.
    // We care about what happens *during* the drag.

    addEventListenerSpy.mockClear();

    // Start drag
    fireEvent.touchStart(container, {
      touches: [{ clientY: 100 }]
    });

    // Move 1
    await act(async () => {
      fireEvent.touchMove(container, {
        touches: [{ clientY: 120 }],
        cancelable: true,
      });
    });

    // Move 2
    await act(async () => {
      fireEvent.touchMove(container, {
        touches: [{ clientY: 140 }],
        cancelable: true,
      });
    });

    // Check if listeners were re-added
    const reAddedCalls = addEventListenerSpy.mock.calls.filter((c: any) => c[0] === 'touchmove').length;
    console.log('Re-added listener calls (Optimized):', reAddedCalls);

    // In the OPTIMIZED version, this MUST be 0.
    expect(reAddedCalls).toBe(0);
  });
});
