// @vitest-environment jsdom
import { render, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { PullToRefresh } from '../components/ui/PullToRefresh';
import { useMotionValue } from 'framer-motion';

// Mock soundService
vi.mock('../services/soundService', () => ({
  soundService: {
    playRefresh: vi.fn(),
  },
}));

describe('PullToRefresh Performance', () => {
  let addEventListenerSpy: any;
  let removeEventListenerSpy: any;

  beforeEach(() => {
    addEventListenerSpy = vi.spyOn(HTMLElement.prototype, 'addEventListener');
    removeEventListenerSpy = vi.spyOn(HTMLElement.prototype, 'removeEventListener');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should not re-bind event listeners on touchmove', () => {
    const onRefresh = vi.fn().mockResolvedValue(undefined);

    const Wrapper = () => {
        const y = useMotionValue(0);
        return (
            <div className="overflow-y-auto" style={{ height: 500 }}>
                <PullToRefresh onRefresh={onRefresh} pullY={y}>
                    <div style={{ height: 1000 }}>Content</div>
                </PullToRefresh>
            </div>
        );
    };

    const { container } = render(<Wrapper />);

    // Find the element that has the listeners attached.
    // PullToRefresh renders a div with ref=containerRef as the root.
    const ptrElement = container.querySelector('div.relative.w-full.min-h-full');
    expect(ptrElement).toBeTruthy();

    if (!ptrElement) throw new Error('PullToRefresh element not found');

    // Filter calls for 'touchmove' only on the ptrElement (although spy is global, filtering by event type is good enough as render only mounts this)
    const initialTouchMoveCalls = addEventListenerSpy.mock.calls.filter((c: any) => c[0] === 'touchmove').length;
    const baselineAddCalls = initialTouchMoveCalls;

    // Trigger touchstart
    fireEvent.touchStart(ptrElement, { touches: [{ clientY: 100 }] });

    // Trigger touchmove multiple times
    act(() => {
        fireEvent.touchMove(ptrElement, { touches: [{ clientY: 110 }], cancelable: true });
    });
    act(() => {
        fireEvent.touchMove(ptrElement, { touches: [{ clientY: 120 }], cancelable: true });
    });
    act(() => {
        fireEvent.touchMove(ptrElement, { touches: [{ clientY: 130 }], cancelable: true });
    });

    // Verify listeners were NOT re-added
    const finalTouchMoveCalls = addEventListenerSpy.mock.calls.filter((c: any) => c[0] === 'touchmove').length;

    console.log(`Baseline Add Calls: ${baselineAddCalls}`);
    console.log(`Final Add Calls: ${finalTouchMoveCalls}`);

    // In current implementation, we expect re-binding, so final > baseline
    // But the assertion expects equality (so it should fail now)
    expect(finalTouchMoveCalls).toBe(baselineAddCalls);

    const removeCalls = removeEventListenerSpy.mock.calls.filter((c: any) => c[0] === 'touchmove').length;
    expect(removeCalls).toBe(0);
  });
});
