(() => {
    const instances = new Map();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    function visibility(frame, visible) {
        frame?.contentWindow?.postMessage({type: 'rover-visibility', visible}, location.origin);
    }
    const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
            const node = entry.target;
            const state = instances.get(node);
            if (!state) continue;
            state.visible = entry.isIntersecting;
            clearTimeout(state.timer);
            if (node.matches('.model-explorer')) {
                visibility(node, state.visible);
                continue;
            }
            if (state.visible && !reduced.matches && !state.frame) {
                const frame = document.createElement('iframe');
                frame.title = 'ExoMars Rover animated preview';
                frame.tabIndex = -1;
                frame.setAttribute('aria-hidden', 'true');
                frame.src = 'ExoMars/Explore.html?preview=1';
                state.frame = frame;
                frame.addEventListener('load', () => visibility(frame, state.visible));
                node.append(frame);
            }
            visibility(state.frame, state.visible);
            if (!state.visible && state.frame) {
                state.timer = setTimeout(() => {
                    state.frame?.remove();
                    state.frame = null;
                    node.classList.remove('is-ready');
                }, 12000);
            }
        }
    }, {threshold: 0.06});
    window.observeModelPreviews = (scope = document) => {
        scope.querySelectorAll('[data-rover-preview], .model-explorer').forEach(node => {
            if (instances.has(node)) return;
            instances.set(node, {visible: false, frame: null, timer: null});
            observer.observe(node);
        });
    };
    addEventListener('message', event => {
        if (event.origin !== location.origin || event.data?.type !== 'rover-ready') return;
        for (const [node, state] of instances) {
            const frame = state.frame || (node.matches('.model-explorer') ? node : null);
            if (frame?.contentWindow === event.source) {
                if (state.frame) node.classList.add('is-ready');
                visibility(frame, state.visible);
            }
        }
    });
    reduced.addEventListener('change', () => {
        for (const [node, state] of instances) {
            if (node.matches('.model-explorer')) continue;
            if (reduced.matches && state.frame) {
                state.frame.remove();
                state.frame = null;
                node.classList.remove('is-ready');
            }
            observer.unobserve(node);
            observer.observe(node);
        }
    });
    window.observeModelPreviews();
})();
