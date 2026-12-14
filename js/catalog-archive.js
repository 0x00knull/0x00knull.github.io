function platformRecords(catalog, platform, manifest) {
    if (!platform) return [];
    const curated = platform.categories.flatMap(c => c.items.map(item => ({...item,category:c.id})));
    return archiveWithWriteups(curated, manifest.filter(x => x.platform === platform.id))
        .map(item => ArchiveCatalog.decorate(catalog, {platform:platform.id, ...item}));
}

function archiveCardKey(item, edition) {
    return edition && Number.isInteger(item.day) ? 'day:' + item.day : item.slug;
}

function archiveOrderKey(item, edition) {
    return item.url || item.unpublished || ['Unpublished','Under editing'].includes(item.status) && item.url === null ? item.slug : archiveCardKey(item, edition);
}

function cardsInSection(entries, edition, section) {
    const keys = new Set(section.cards);
    return entries.filter(item => keys.has(archiveCardKey(item,edition)));
}

function collectionCards(catalog, id, category, edition, records) {
    if (!category) return [];
    let entries = records.filter(r => r.category === category.id && (!edition || r.edition === edition.id));
    if (edition) {
        const items = edition.items || [];
        const published = new Set(entries.map(r => archiveCardKey(r, edition)));
        entries = entries.map(r => {
            const item = items.find(i => archiveCardKey(i, edition) === archiveCardKey(r, edition));
            return {...r,image:r.image || item?.image};
        });
        const pending = items.filter(i => !published.has(archiveCardKey(i, edition)));
        entries.push(...pending.map(i => ArchiveCatalog.decorate(catalog, {...i,slug:i.slug || 'day-'+i.day,platform:id,category:category.id,edition:edition.id})));
        entries.sort((a,b) => (a.day ?? Infinity) - (b.day ?? Infinity));
    }
    const order = (edition || category).cardOrder || [];
    if (order.length) {
        const rank = new Map(order.map((key,index) => [key,index]));
        // An unpublished day keeps its position when its writeup acquires a slug.
        const position = item => rank.get(archiveOrderKey(item,edition)) ?? rank.get(archiveCardKey(item,edition)) ?? order.length;
        entries.sort((a,b) => position(a) - position(b));
    }
    return entries;
}

async function showCatalogArchive(grid, showRecords) {
    const [catalog, manifest] = await Promise.all([ArchiveCatalog.ready, fetch('writeups/manifest.json', {cache:'no-cache'}).then(r => r.ok ? r.json() : [])]);
    const id = new URLSearchParams(location.search).get('platform') || grid.dataset.page;
    const platform = catalog.platforms.find(p => p.id === id);
    const directory = grid.closest('.archive-directory');
    const tabs = document.querySelector('.htb-modes,.thm-switch');
    const heading = document.getElementById('room-directory-title');
    const emptyHeading = directory.querySelector('#noResults h3');
    const defaultEmptyHeading = emptyHeading.textContent;
    const resetFilters = directory.querySelector('#reset-room-filters');
    const kicker = document.querySelector('.archive-header .sec-kicker');
    kicker.textContent = platform?.name || 'Unknown platform';
    function description(text) {
        const p = document.createElement('p');
        p.className = 'catalog-description';
        p.textContent = text.trim();
        return p;
    }
    if (platform?.description?.trim()) kicker.parentElement.append(description(platform.description));
    tabs.replaceChildren();
    const groups = document.createElement('div');
    groups.className = 'catalog-editions';
    const back = document.createElement('a');
    back.className = 'aoc-back';
    back.textContent = '← Back';
    directory.before(groups, back);
    const intro = document.createElement('div');
    const sectionLinks = document.createElement('nav');
    sectionLinks.className = 'edition-sections';
    sectionLinks.setAttribute('aria-label','Edition sections');
    heading.closest('.room-directory-heading').after(intro,sectionLinks);
    const categories = platform?.categories || [];
    tabs.classList.add('htb-modes');
    document.title = (platform?.name || 'Platform') + ' writeups';
    const routeId = c => ArchiveCatalog.route(id,c.id);
    const editionRoute = (c,e) => ArchiveCatalog.route(id,c.id,e.id);
    const records = platformRecords(catalog, platform, manifest);
    const buttons = categories.map(c => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = c.name;
        button.onclick = () => { location.hash = routeId(c); };
        tabs.append(button);
        return button;
    });
    function render() {
        const hash = location.hash.slice(1);
        const matchesEdition = (c,e) => hash === editionRoute(c,e) || hash.startsWith(editionRoute(c,e) + '/');
        const c = categories.find(c => routeId(c) === hash || c.editions.some(e => matchesEdition(c,e)) ||
            (id === 'thm' && c.id === 'advent' && /^advent-20\d\d(?:\/|$)/.test(hash))) || categories[0];
        const discovered = id === 'thm' && c?.id === 'advent' ? records.filter(r => r.category === 'advent' && r.edition && !c.editions.some(e => e.id === r.edition))
            .map(r => ({id:r.edition,name:'Advent of Cyber ' + r.edition})) : [];
        const editions = [...new Map([...(c?.editions || []), ...discovered].map(e => [e.id,e])).values()];
        const edition = c?.layout === 'editions' && editions.find(e => matchesEdition(c,e));
        const sections = edition?.sections || [];
        const section = sections.find(s => hash === editionRoute(c,edition) + '/' + s.id);
        const grouped = c?.layout === 'editions' && !edition;
        buttons.forEach((b,i) => b.setAttribute('aria-pressed', String(categories[i] === c)));
        tabs.hidden = !!edition || categories.length <= 1;
        groups.replaceChildren(); groups.hidden = !grouped;
        back.hidden = !edition;
        if (edition) {
            back.href = '#' + (section ? editionRoute(c,edition) : routeId(c));
            back.setAttribute('aria-label','Back to ' + (section ? edition.name : c.name));
        }
        directory.hidden = !!grouped;
        sectionLinks.replaceChildren();
        sectionLinks.hidden = !sections.length || !!section;
        intro.replaceChildren(); intro.hidden = true;
        if (grouped) {
            if (c.description?.trim()) {
                const label = document.createElement('h2'); label.textContent = c.name;
                const header = document.createElement('header'); header.append(label,description(c.description));
                groups.append(header);
            }
            for (const e of editions) {
                const card = document.createElement('article'); card.className = 'aoc-edition';
                const cover = document.createElement('div'); cover.className = 'aoc-cover';
                if (e.image) { const img = document.createElement('img'); img.className = 'aoc-banner'; img.alt = ''; img.src = e.image; cover.append(img); }
                const title = document.createElement('h2'); title.className = 'aoc-cover-title'; title.textContent = e.name;
                if (e.image) title.classList.add('aoc-sr-only');
                cover.append(title);
                const body = document.createElement('div'); body.className = 'aoc-edition-body';
                const copy = document.createElement('div');
                const name = document.createElement('h3'); name.textContent = e.name; copy.append(name);
                if (e.description?.trim()) copy.append(description(e.description));
                const a = document.createElement('a'); a.className = 'aoc-view'; a.textContent = 'View writeups →'; a.href = '#' + editionRoute(c,e);
                body.append(copy,a); card.append(cover,body); groups.append(card);
            }
            if (!editions.length) groups.append('No editions yet.');
            return;
        }
        heading.textContent = section?.name || edition?.name || (id==='thm' && c?.id==='machine' && c.name==='Rooms' ? 'Room directory' : c?.name) || 'Writeups';
        const current = section || edition || c;
        if (current?.description?.trim()) { intro.append(description(current.description)); intro.hidden = false; }
        if (!section) for (const s of sections) {
            const link = document.createElement('a'); link.href = '#' + editionRoute(c,edition) + '/' + s.id;
            link.setAttribute('aria-label',s.name);
            const name = document.createElement('strong'); name.textContent = s.name;
            link.append(name);
            if (s.description?.trim()) {
                const note = description(s.description);
                note.id = 'edition-section-note-' + s.id;
                link.setAttribute('aria-describedby',note.id);
                link.append(note);
            }
            sectionLinks.append(link);
        }
        const allCards = collectionCards(catalog,id,c,edition,records);
        const cards = section ? cardsInSection(allCards,edition,section) : allCards;
        const emptySection = Boolean(section) && !cards.length;
        emptyHeading.textContent = emptySection ? 'No writeups in this section yet.' : defaultEmptyHeading;
        resetFilters.hidden = emptySection;
        showRecords(cards, c, edition, id);
    }
    window.addEventListener('hashchange', render);
    render();
}
