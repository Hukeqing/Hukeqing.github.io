import { createStepController, installStepInputs } from './drivers.js';
import { scenes } from './scene-config.js';
import { createTimeline } from './timeline.js';

function start() {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const surface = document.querySelector('.animate-container');
    const tip = document.querySelector('.scroll-tip');
    const timeline = createTimeline(scenes);
    let progress = 0;
    let height = 0;

    function render(value) {
        progress = value;
        timeline.setProgress(value);
        tip.hidden = value === timeline.totalDuration;
        window.scrollTo(0, height * value);
    }

    function resize() {
        height = surface.getBoundingClientRect().height;
        render(progress);
    }

    try {
        const controller = createStepController({
            maxProgress: timeline.totalDuration,
            render,
            getDuration: () => reduced.matches ? 0 : 1000,
        });
        const observer = new ResizeObserver(resize);
        document.body.classList.add('animated');
        resize();
        observer.observe(surface);
        installStepInputs(controller);
    } catch (error) {
        document.body.classList.remove('animated');
        timeline.reset();
        throw error;
    }
}

start();
