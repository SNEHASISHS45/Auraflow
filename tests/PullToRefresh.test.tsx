/**
 * @vitest-environment jsdom
 */
import { render, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { PullToRefresh } from '../components/ui/PullToRefresh';
import React, { useState } from 'react';

// Mock soundService
vi.mock('../services/soundService', () => ({
    soundService: {
        playRefresh: vi.fn(),
    }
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

    it('should not re-attach touch listeners on re-renders', async () => {
        const TestComponent = () => {
            const [count, setCount] = useState(0);
            return (
                <div className="overflow-y-auto" style={{ height: '500px' }}>
                    <button onClick={() => setCount(c => c + 1)}>Update</button>
                    {/* Passing a new inline function prop simulates parent re-render causing prop change */}
                    <PullToRefresh onRefresh={async () => { console.log('refresh'); }}>
                        <div style={{ height: '1000px' }}>
                            Content {count}
                        </div>
                    </PullToRefresh>
                </div>
            );
        };

        const { getByText } = render(<TestComponent />);

        // Initial render: expect listeners to be added
        const initialTouchStartCalls = addEventListenerSpy.mock.calls.filter((call: any) => call[0] === 'touchstart').length;
        expect(initialTouchStartCalls).toBeGreaterThan(0);

        // Clear the spy to track subsequent calls
        addEventListenerSpy.mockClear();

        // Trigger a re-render
        await act(async () => {
            fireEvent.click(getByText('Update'));
        });

        // Check if listeners were re-added
        const newTouchStartCalls = addEventListenerSpy.mock.calls.filter((call: any) => call[0] === 'touchstart').length;

        // This assertion will FAIL initially because the listeners ARE re-added due to the new onRefresh prop
        expect(newTouchStartCalls).toBe(0);
    });
});
