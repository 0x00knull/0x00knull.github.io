(async () => {
    const grid = document.querySelector('.platforms-grid');
    const templates = [...grid.children];
    try {
        const [catalog, entries] = await Promise.all([ArchiveCatalog.ready, fetch('writeups/manifest.json',{cache:'no-cache'}).then(r => {
            if (!r.ok) throw Error('Manifest unavailable'); return r.json();
        })]);
        const cards = catalog.platforms.map(p => {
            const card = templates[p.id === 'thm' ? 1 : 0].cloneNode(true);
            const icon = card.querySelector('.card-icon');
            if (p.image) {
                const img = document.createElement('img'); img.alt = ''; img.className='platform-logo-img'; img.src=p.image; icon.replaceChildren(img);
            } else if (p.id !== 'thm') {
                icon.textContent = p.name.slice(0,1).toUpperCase(); icon.classList.add('platform-initial');
            }
            card.querySelector('h2').textContent=p.name;
            const description=card.querySelector('.card-desc');
            if (p.description?.trim()) description.textContent=p.description.trim();
            else description.remove();
            card.querySelector('.status-live').textContent=new Set(entries.filter(e=>e.platform===p.id && e.url && e.status !== 'Hidden').map(e=>e.slug)).size;
            const link = card.querySelector('a');
            link.href=ArchiveCatalog.link(p.id);
            if (/^#[0-9a-f]{6}$/i.test(p.buttonColor)) {
                link.classList.remove('access-btn-htb','access-btn-thm');
                link.classList.add('access-btn-custom');
                link.style.setProperty('--archive-accent',p.buttonColor);
            }
            return card;
        });
        grid.replaceChildren(...cards);
    } catch { for (const count of grid.querySelectorAll('.status-live')) count.textContent='Unavailable'; }
})();
