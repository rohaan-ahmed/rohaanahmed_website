(() => {
    const button = document.getElementById('site-menu-toggle');
    const links = document.getElementById('site-links');
    if (!button || !links) return;
    const setOpen = open => {
        button.setAttribute('aria-expanded', String(open));
        button.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
        links.classList.toggle('is-open', open);
    };
    button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'));
    links.addEventListener('click', event => { if (event.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') { setOpen(false); button.focus(); } });
    document.addEventListener('pointerdown', event => { if (!event.target.closest('.content-navbar')) setOpen(false); });
    matchMedia('(min-width:781px)').addEventListener('change', event => { if(event.matches) setOpen(false); });
})();
