function homeTracks(home) {
    const titles = [...home.querySelectorAll('.greeting')];
    const reveal = titles.length;
    const duration = reveal + 1;
    const above = { top: '20vh', left: '50vw', width: '20vh', height: '20vh' };
    const hidden = { bottom: '10vh', opacity: 0, fontSize: '1rem' };

    return {
        duration,
        tracks: [
            {
                element: home.querySelector('#avatar'),
                frames: [
                    { at: 0, top: '50vh', left: '50vw', width: '30vh', height: '30vh' },
                    { at: 1, ...above },
                    { at: reveal, ...above },
                    { at: duration, ...above, top: 'var(--profile-y)', left: 'var(--profile-x)',
                        width: 'var(--profile-size)', height: 'var(--profile-size)' },
                ],
            },
            {
                element: home.querySelector('#avatar-name'),
                frames: [
                    { at: reveal, opacity: 0, pointerEvents: 'none' },
                    { at: duration, opacity: 1, pointerEvents: 'auto' },
                ],
            },
            ...titles.map((element, i) => ({
                element,
                frames: [
                    { at: i, ...hidden },
                    { at: i + 1, bottom: 'var(--title-bottom)', opacity: 1, fontSize: 'var(--title-size)' },
                    { at: i + 2, ...hidden },
                ],
            })),
            ...[...home.querySelectorAll('#intro > div')].map((element, i) => ({
                element,
                frames: [
                    { at: reveal, transform: `translateX(${10 + i * 3}vw)`, opacity: 0 },
                    { at: duration, transform: 'translateX(0)', opacity: 1 },
                ],
            })),
        ],
    };
}

// A static section only needs the transition from the preceding section.
export const scenes = { home: homeTracks, project: () => ({ duration: 0, tracks: [] }) };
