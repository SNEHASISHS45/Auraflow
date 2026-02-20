import { render, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React, { useState } from 'react';
import { PullToRefresh } from '../components/ui/PullToRefresh';
import { useMotionValue } from 'framer-motion';

// Mock soundService
vi.mock('../services/soundService', () => ({
  soundService: {
    playRefresh: vi.fn(),
    playTick: vi.fn(),
  }
}));

// Mock framer-motion to avoid animation issues in test
vi.mock('framer-motion', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    animate: vi.fn(),
  };
});

function TestComponent() {
  const pullY = useMotionValue(0);
  const [count, setCount] = useState(0);

  return (
    <div>
      <button onClick={() => setCount(c => c + 1)}>Rerender</button>
      <PullToRefresh onRefresh={async () => {}} pullY={pullY}>
        <div>Content</div>
      </PullToRefresh>
    </div>
  );
}

describe('PullToRefresh Performance', () => {
  let addSpy: any;
  let removeSpy: any;

  beforeEach(() => {
    addSpy = vi.spyOn(EventTarget.prototype, 'addEventListener');
    removeSpy = vi.spyOn(EventTarget.prototype, 'removeEventListener');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should not re-bind event listeners on re-render', () => {
    const { getByText } = render(<TestComponent />);

    // Initial render count
    // touchstart is added by PullToRefresh
    const initialAddCalls = addSpy.mock.calls.filter((call: any[]) => call[0] === 'touchstart').length;

    // Trigger re-render
    fireEvent.click(getByText('Rerender'));

    // Final count
    const finalAddCalls = addSpy.mock.calls.filter((call: any[]) => call[0] === 'touchstart').length;

    console.log(`Initial calls: ${initialAddCalls}, Final calls: ${finalAddCalls}`);

    // If optimized, finalAddCalls should be equal to initialAddCalls
    expect(finalAddCalls).toBe(initialAddCalls);
  });
});
