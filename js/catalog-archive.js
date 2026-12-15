function platformRecords(catalog, platform, manifest) {
    if (!platform) return [];
    const curated = platform.categories.flatMap(c => c.items.map(item => ({...item,category:c.id})));
    const rows = archiveWithWriteups(curated, manifest.filter(x => x.platform === platform.id))
        .map(item => ArchiveCatalog.decorate(catalog, {platform:platform.id, ...item}));
    const targets = new Map(manifest.map(item=>[item.slug,item]));
    for (const category of platform.categories) {
        for (const owner of [category,...(category.editions || [])]) {
            const edition=owner===category ? null : owner;
            const inGroup=row=>row.category===category.id && row.edition===(edition?.id || '');
            const sameCard=(row,item)=>archiveCardKey(row,edition)===archiveCardKey(item,edition);
            for (const item of owner.items) {
                if (!item.linkedSlug) continue;
                const target=targets.get(item.linkedSlug);
                const readable=target && /^[\w-]+$/.test(target.slug) && target.url==='writeups/'+target.slug+'.html' &&
                    !target.hidden && !target.unpublished && /^(?:public|published|live)?$/i.test(target.status || '');
                // Keep the card's own identity, day, art and position. Only the
                // destination comes from a visible article in this site's manifest.
                const linked=ArchiveCatalog.decorate(catalog,{...item,slug:item.slug || 'day-'+item.day,
                    platform:platform.id,category:category.id,edition:edition?.id || '',
                    url:readable ? target.url : null, status:readable ? 'Published' : item.status});
                const existing=rows.findIndex(row=>inGroup(row) && sameCard(row,item));
                if (existing<0) rows.push(linked);
                else rows[existing]=linked;
                // An automatic listing in the same collection would duplicate
                // the destination. Keep other days, curated and sectioned cards.
                const duplicate=rows.findIndex(row=>row!==linked && inGroup(row) && row.slug===item.linkedSlug &&
                    !Number.isInteger(row.day) &&
                    !owner.items.some(other=>sameCard(row,other)) &&
                    !edition?.sections?.some(section=>section.cards.includes(archiveCardKey(row,edition))));
                if (duplicate>=0) rows.splice(duplicate,1);
            }
        }
    }
    return rows;
}

function archiveCardKey(item, edition) {
    return edition && Number.isInteger(item.day) ? 'day:' + item.day : item.slug;
}

function archiveOrderKey(item, edition) {
    if (item.linkedSlug) return archiveCardKey(item,edition);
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

// The platform directory and its cross-category search use the same snapshot.
let platformManifest;
function loadPlatformManifest() {
    return platformManifest ??= fetch('writeups/manifest.json', {cache:'no-cache'}).then(r => {
        if (!r.ok) throw Error('Manifest unavailable.');
        return r.json();
    }).catch(error => { platformManifest = null; throw error; });
}

async function showCatalogArchive(grid, showRecords) {
    const [catalog, manifest] = await Promise.all([ArchiveCatalog.ready, loadPlatformManifest().catch(() => [])]);
    const id = new URLSearchParams(location.search).get('platform') || grid.dataset.page;
    const platform = catalog.platforms.find(p => p.id === id);
    const directory = grid.closest('.archive-directory');
    const tabs = document.querySelector('.htb-modes,.thm-switch');
    const heading = document.getElementById('room-directory-title');
    const emptyHeading = directory.querySelector('#noResults h3');
    const resetFilters = directory.querySelector('#reset-room-filters');
    const kicker = document.querySelector('.archive-header .sec-kicker');
    kicker.textContent = platform?.name || 'Unknown platform';
    const mainSearch = document.getElementById('ws-query');
    if (mainSearch) {
        const label = 'Search all ' + (platform?.name || 'platform') + ' writeups';
        mainSearch.setAttribute('aria-label',label);
        const narrow = window.matchMedia('(max-width: 380px)');
        const updateHint = () => {
            mainSearch.placeholder = narrow.matches || label.length > 40 ? 'Search all categories…' : label + '…';
        };
        updateHint();
        narrow.addEventListener('change', updateHint);
    }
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
    const back = document.querySelector('.htb-archive .page-back');
    directory.before(groups);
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
        if (back) {
            const list = grouped && c !== categories[0];
            const parent = section ? edition : edition ? c : list ? platform : null;
            const route = section ? editionRoute(c,edition) : edition ? routeId(c) : list ? routeId(categories[0]) : '';
            back.href = route ? '#' + route : 'writeups.html';
            back.textContent = 'Back to ' + (parent?.name || 'Write-Ups');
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
        emptyHeading.textContent = emptySection ? 'No writeups in this section yet.' :
            !edition && c?.name === 'Rooms' ? 'No matching rooms' : 'No matching writeups';
        resetFilters.hidden = emptySection;
        showRecords(cards, c, edition, id, section);
    }
    window.addEventListener('hashchange', render);
    render();
}
