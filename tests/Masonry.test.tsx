import { render, act, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { Masonry } from '../components/ui/Masonry';

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

describe('Masonry Performance', () => {
    it('should not re-bind resize event listener on re-render with stable props', () => {
        const addEventListenerSpy = vi.spyOn(window, 'addEventListener');
        const removeEventListenerSpy = vi.spyOn(window, 'removeEventListener');

        const TestComponent = () => {
            const [count, setCount] = React.useState(0);
            return (
                <div>
                    <button onClick={() => setCount(c => c + 1)}>Re-render-Default</button>
                    {/* Masonry with default props (columns not provided) */}
                    <Masonry
                        items={[{ id: 1 }]}
                        renderItem={() => <div key="1">Item</div>}
                    />
                </div>
            );
        };

        const { getByText } = render(<TestComponent />);

        // Get initial count (might be 2 due to StrictMode)
        const initialCallCount = addEventListenerSpy.mock.calls.filter(call => call[0] === 'resize').length;

        // Force re-render
        act(() => {
            getByText('Re-render-Default').click();
        });

        const finalCallCount = addEventListenerSpy.mock.calls.filter(call => call[0] === 'resize').length;

        expect(finalCallCount).toBe(initialCallCount);
    });

    it('should not re-bind resize event listener when columns prop is structurally equal but new reference', () => {
        const addEventListenerSpy = vi.spyOn(window, 'addEventListener');

        const TestComponent = () => {
            const [count, setCount] = React.useState(0);
            // Simulate passing new object literal on every render (like in Explore.tsx)
            const columns = { 640: 2, 1024: 3 };

            return (
                <div>
                    <button onClick={() => setCount(c => c + 1)}>Re-render-Prop</button>
                    <Masonry
                        items={[{ id: 1 }]}
                        columns={columns}
                        renderItem={() => <div key="1">Item</div>}
                    />
                </div>
            );
        };

        const { getByText } = render(<TestComponent />);

        const initialCallCount = addEventListenerSpy.mock.calls.filter(call => call[0] === 'resize').length;

        act(() => {
            getByText('Re-render-Prop').click();
        });

        const finalCallCount = addEventListenerSpy.mock.calls.filter(call => call[0] === 'resize').length;

        expect(finalCallCount).toBe(initialCallCount);
    });
});
