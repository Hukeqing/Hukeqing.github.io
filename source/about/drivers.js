const clamp = (value, lower, upper) => Math.min(Math.max(value, lower), upper);

/** Controls the existing one-step-at-a-time scene transition. */
export function createStepController({ maxProgress, render, getDuration }) {
    let current = 0;
    let isAnimating = false;
    let animationFrame = 0;

    const animate = (from, to, startTime, duration) => {
        const tick = (now) => {
            const ratio = clamp((now - startTime) / duration, 0, 1);
            const eased = 1 - Math.pow(1 - ratio, 4);
            render(from * (1 - eased) + to * eased);

            if (ratio < 1) {
                animationFrame = requestAnimationFrame(tick);
                return;
            }

            isAnimating = false;
            animationFrame = 0;
        };

        animationFrame = requestAnimationFrame(tick);
    };

    return {
        step(direction) {
            if (isAnimating || direction === 0) return false;

            const next = clamp(current + Math.sign(direction), 0, maxProgress);
            if (next === current) return false;

            const from = current;
            current = next;
            const duration = getDuration();
            if (duration === 0) {
                render(next);
                return true;
            }

            isAnimating = true;
            animate(from, next, performance.now(), duration);
            return true;
        },
        isAnimating: () => isAnimating,
        destroy() {
            cancelAnimationFrame(animationFrame);
        },
    };
}

/** Adds keyboard and touch equivalents without changing the wheel-based scene flow. */
export function installStepInputs(controller) {
    // Treat a continuous stream of trackpad momentum as one gesture.
    let lastWheel = -Infinity;
    let distance = 0;
    let consumed = false;
    const wheel = (event) => {
        if (event.defaultPrevented || event.ctrlKey || event.metaKey ||
            Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;

        if (event.timeStamp - lastWheel > 140 || distance * event.deltaY < 0) {
            distance = 0;
            consumed = false;
        }
        lastWheel = event.timeStamp;
        distance += event.deltaY * (event.deltaMode === 0 ? 1 : 16);
        if (controller.isAnimating()) consumed = true;
        if (consumed || Math.abs(distance) < 8) return;
        consumed = true;
        controller.step(distance);
    };

    const keydown = (event) => {
        const target = event.target;
        if (event.defaultPrevented || event.metaKey || event.altKey || event.ctrlKey || (target instanceof Element && target.closest('audio, button, input, textarea, select'))) return;

        const direction = ['ArrowDown', 'PageDown', ' '].includes(event.key)
            ? 1
            : ['ArrowUp', 'PageUp'].includes(event.key)
                ? -1
                : 0;
        if (direction !== 0 && (controller.isAnimating() || controller.step(direction))) {
            event.preventDefault();
        }
    };

    let origin;
    const cancelTouch = () => { origin = null; };
    const touchstart = (event) => {
        origin = event.touches.length === 1 && !event.target.closest('audio')
            ? event.touches[0] : null;
    };
    const touchend = (event) => {
        const start = origin;
        cancelTouch();
        if (!start || event.changedTouches.length !== 1) return;
        const end = event.changedTouches[0];
        const dy = start.clientY - end.clientY;
        if (Math.abs(dy) >= 48 && Math.abs(dy) > Math.abs(start.clientX - end.clientX)) {
            controller.step(dy);
        }
    };

    addEventListener('wheel', wheel, { passive: true });
    addEventListener('touchcancel', cancelTouch);
    addEventListener('keydown', keydown);
    addEventListener('touchstart', touchstart, { passive: true });
    addEventListener('touchend', touchend, { passive: true });

    return () => {
        removeEventListener('wheel', wheel);
        removeEventListener('touchcancel', cancelTouch);
        removeEventListener('keydown', keydown);
        removeEventListener('touchstart', touchstart);
        removeEventListener('touchend', touchend);
        controller.destroy();
    };
}
