import React, { useState, useEffect, useRef } from 'react';
import { motion, animate, useMotionValue, MotionValue, useTransform } from 'framer-motion';
import { RefreshCw } from 'lucide-react';
import { soundService } from '../../services/soundService';

interface PullToRefreshProps {
    onRefresh: () => Promise<void>;
    children: React.ReactNode;
    pullY?: MotionValue<number>;
}

export const PullToRefresh: React.FC<PullToRefreshProps> = ({ onRefresh, children, pullY }) => {
    // 1. Stable values & refs
    const internalY = useMotionValue(0);
    const y = pullY || internalY;

    const PULL_THRESHOLD = 80;
    const REFRESH_Y = 60;

    const [isRefreshing, setIsRefreshing] = useState(false);
    const isRefreshingRef = useRef(false);
    const canDragRef = useRef(true);
    const onRefreshRef = useRef(onRefresh);
    const containerRef = useRef<HTMLDivElement>(null);
    const startY = useRef(0);
    const isActuallyDragging = useRef(false);

    // Sync refs
    useEffect(() => {
        isRefreshingRef.current = isRefreshing;
    }, [isRefreshing]);

    useEffect(() => {
        onRefreshRef.current = onRefresh;
    }, [onRefresh]);

    // Scroll listener (independent)
    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;
        const scrollParent = el.closest('.overflow-y-auto');
        if (!scrollParent) return;

        const handleScroll = () => {
            canDragRef.current = scrollParent.scrollTop <= 0;
        };

        handleScroll();
        scrollParent.addEventListener('scroll', handleScroll, { passive: true });
        return () => scrollParent.removeEventListener('scroll', handleScroll);
    }, []);

    // 4. Handle Release Logic
    const handleRelease = async () => {
        const currentY = y.get();

        if (currentY >= PULL_THRESHOLD) {
            setIsRefreshing(true);
            soundService.playRefresh();

            // Animate to loading position
            animate(y, REFRESH_Y, { type: 'spring', stiffness: 300, damping: 30 });

            try {
                await onRefreshRef.current();
            } finally {
                setIsRefreshing(false);
                // Animate back to top
                animate(y, 0, { type: 'spring', stiffness: 300, damping: 30 });
            }
        } else {
            // Spring back if not triggered
            animate(y, 0, { type: 'spring', stiffness: 300, damping: 30 });
        }
    };

    // Use a ref to store the latest handleRelease so we can call it from the event listener
    // without including it in the dependency array (which would re-bind listeners).
    const handleReleaseRef = useRef(handleRelease);
    useEffect(() => {
        handleReleaseRef.current = handleRelease;
    });

    // 5. Main Event Listeners (Bound ONCE)
    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;

        const handleTouchStart = (e: TouchEvent) => {
            if (!canDragRef.current || isRefreshingRef.current) return;
            startY.current = e.touches[0].clientY;
            isActuallyDragging.current = false;
        };

        const handleTouchMove = (e: TouchEvent) => {
            if (!canDragRef.current || isRefreshingRef.current) return;

            const currentY = e.touches[0].clientY;
            const diff = currentY - startY.current;

            if (diff > 0) {
                // If pulling down
                if (e.cancelable) {
                    e.preventDefault(); // Prevent native scroll
                    isActuallyDragging.current = true;

                    const resistance = 0.4;
                    const newY = diff * resistance;
                    y.set(newY);
                }
            } else {
                isActuallyDragging.current = false;
            }
        };

        const handleTouchEnd = () => {
            if (isActuallyDragging.current) {
                handleReleaseRef.current();
            }
            isActuallyDragging.current = false;
        };

        el.addEventListener('touchstart', handleTouchStart, { passive: true });
        el.addEventListener('touchmove', handleTouchMove, { passive: false });
        el.addEventListener('touchend', handleTouchEnd, { passive: true });

        return () => {
            el.removeEventListener('touchstart', handleTouchStart);
            el.removeEventListener('touchmove', handleTouchMove);
            el.removeEventListener('touchend', handleTouchEnd);
        };
    }, [y]); // Only depends on 'y' (which is stable)

    // 6. Derived Animations
    const pullProgress = useTransform(y, [0, PULL_THRESHOLD], [0, 1]);
    const indicatorY = useTransform(y, [0, PULL_THRESHOLD], [-20, 30]);
    // Clamp rotation to 0-540
    const rotate = useTransform(pullProgress, [0, 1], [0, 540], { clamp: false });

    return (
        <div ref={containerRef} className="relative w-full min-h-full">
            {/* Pull Indicator */}
            <motion.div
                style={{
                    y: indicatorY,
                    opacity: pullProgress,
                    scale: pullProgress
                }}
                className="absolute top-0 left-0 right-0 flex items-center justify-center pointer-events-none z-[100]"
            >
                <div className="bg-surface/80 backdrop-blur-xl rounded-full p-3 border border-outline/20 shadow-lg transition-colors">
                    <motion.div
                        style={{ rotate: isRefreshing ? undefined : rotate }}
                        animate={isRefreshing ? { rotate: 360 } : undefined}
                        transition={isRefreshing ? { repeat: Infinity, duration: 1, ease: "linear" } : undefined}
                    >
                        <RefreshCw size={24} className={isRefreshing ? 'text-primary' : 'text-primary/60'} />
                    </motion.div>
                </div>
            </motion.div>

            {/* Main Content */}
            <motion.div
                style={{ y }}
                className="w-full origin-top"
            >
                {children}
            </motion.div>
        </div>
    );
};
