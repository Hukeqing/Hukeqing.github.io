function compileTrack({ element, frames }, duration) {
    if (!element || frames.length < 2 || frames.some(({ at }, i) =>
        !Number.isFinite(at) || at < 0 || at > duration || (i && at <= frames[i - 1].at))) {
        throw new Error('Missing animation target or invalid keyframe order in About scene');
    }

    const start = frames[0].at;
    const end = frames.at(-1).at;
    const keyframes = frames.map(({ at, ...styles }) => ({
        ...styles, offset: (at - start) / (end - start),
    }));
    const animation = element.animate(keyframes, { duration: (end - start) * 1000, fill: 'both' });
    animation.pause();

    return {
        animation,
        seek(local) {
            animation.currentTime = (local - start) * 1000;
            const hidden = (local <= start && frames[0].opacity === 0)
                || (local >= end && frames.at(-1).opacity === 0);
            if (element.inert !== hidden) element.inert = hidden;
        },
    };
}

export function createTimeline(scenes) {
    const sections = [];
    let totalDuration = 0;
    function reset() {
        for (const { container, tracks } of sections) {
            for (const track of tracks) track.animation.cancel();
            container.style.removeProperty('--height');
            container.inert = false;
            container.querySelectorAll('[inert]').forEach(element => element.inert = false);
        }
    }

    try {
        for (const container of document.querySelectorAll('main > [data-scene]')) {
            const { duration, tracks } = scenes[container.dataset.scene](container);
            if (!Number.isInteger(duration) || duration < 0) throw new Error('Invalid scene duration');
            // One viewport between scenes, plus one per internal animation step.
            const start = sections.length ? totalDuration + 1 : 0;
            totalDuration = start + duration;
            const section = { container, start, duration, tracks: [] };
            sections.push(section);
            container.style.setProperty('--height', `${(duration + 1) * 100}vh`);
            for (const track of tracks) section.tracks.push(compileTrack(track, duration));
        }
    } catch (error) {
        reset();
        throw error;
    }

    return {
        totalDuration,
        reset,
        setProgress(progress) {
            for (const { container, start, duration, tracks } of sections) {
                const local = progress - start;
                const outside = local <= -1 || local >= duration + 1;
                if (container.inert !== outside) container.inert = outside;
                for (const track of tracks) track.seek(local);
            }
        },
    };
}
