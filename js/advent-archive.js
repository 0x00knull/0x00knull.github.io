function initAdventArchive() {
    const editions = document.getElementById('aoc-editions');
    const yearView = document.getElementById('aoc-year');
    const rooms = document.getElementById('thm-rooms');
    const collectionSwitch = document.querySelector('.thm-switch');
    const switchLinks = collectionSwitch.querySelectorAll('a');
    const heading = document.getElementById('aoc-heading');
    const source = yearView.querySelector('.aoc-source');
    const form = yearView.querySelector('form');
    const pickers = form.querySelectorAll('details[data-filter]');
    const tagPicker = form.querySelector('[data-filter="tag"]');
    const tagSearch = form.querySelector('#aoc-tag-search');
    const tagOptions = tagPicker.querySelector('.aoc-tag-options');
    const grid = yearView.querySelector('.aoc-days');
    const result = yearView.querySelector('.aoc-results');
    const series = {
        2026: {
            story: '127.0.0.1 Alone',
            intro: 'Wareville has gone on holiday. McSkidy is on call for a December of daily investigations.',
            days: [{
                day: 1, title: "Who's Home?",
                summary: "McSkidy isn't alone in Wareville. Can she find out who's home by assessing user accounts?",
                image: 'Assets/AOC/2026/day1.png', os: 'Windows', tags: ['User accounts'], difficulty: 'Easy'
            }]
        }
    };
    const notes = new Map();
    let activeYear;
    let entries = [];

    function element(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text) node.textContent = text;
        return node;
    }

    function renderEditions() {
        editions.replaceChildren();
        const years = new Set([...Object.keys(series).map(Number), ...notes.keys()]);
        for (const year of [...years].sort((a, b) => b - a)) {
            const info = series[year];
            const card = element('article', 'aoc-edition');
            const cover = element('div', 'aoc-cover');
            const title = element('h2', 'aoc-cover-title', 'Advent of Cyber ' + year);
            if (year === 2026) {
                const banner = element('img', 'aoc-banner');
                banner.src = 'Assets/advent-2026.png';
                banner.alt = '';
                title.classList.add('aoc-sr-only');
                cover.append(banner);
            } else {
                title.replaceChildren('Advent of Cyber ', element('span', '', String(year)));
            }
            cover.append(title);
            const body = element('div', 'aoc-edition-body');
            const copy = element('div');
            copy.append(element('p', 'aoc-date', 'December ' + year),
                element('h3', '', info?.story || 'Challenge writeups'));
            if (info) copy.append(element('p', 'aoc-intro', info.intro));
            const link = element('a', 'aoc-view', 'View writeups');
            link.href = '#advent-' + year;
            link.setAttribute('aria-label', 'View writeups for Advent of Cyber ' + year);
            const arrow = element('span', '', '→');
            arrow.setAttribute('aria-hidden', 'true');
            link.append(arrow);
            body.append(copy, link);
            card.append(cover, body);
            editions.append(card);
        }
    }

    function filterTagChoices() {
        const term = tagSearch.value.trim().toLowerCase();
        for (const option of tagOptions.children) option.hidden = !option.textContent.toLowerCase().includes(term);
        tagPicker.querySelector('.aoc-tag-empty').hidden = !term || !!tagOptions.querySelector('label:not([hidden])');
    }

    function tagChip(tag) {
        return element('span', 'tag-' + tag.toLowerCase().replace(/\s+/g, ''), '#' + tag);
    }

    function updateCaption(picker) {
        const selected = [...picker.querySelectorAll('input:checked')].map(input => input.value);
        const caption = picker.querySelector('summary span');
        const colored = picker === tagPicker && selected.length > 0;
        caption.classList.toggle('tags-row', colored);
        caption.replaceChildren(colored ? tagChip(selected[0]) : selected[0] || picker.dataset.all);
        if (selected.length > 1) caption.append(' +' + (selected.length - 1));
        if (colored) window.applyDynamicTagStyles?.(caption);
    }

    function fillChoices() {
        const previous = new FormData(form);
        for (const picker of pickers) {
            const key = picker.dataset.filter;
            const values = entries.flatMap(item => key === 'tag' ? item.tags : item[key] || []);
            const options = picker.querySelector('.aoc-tag-options');
            options.replaceChildren(...[...new Set(values)].sort().map(value => {
                const label = element('label', key === 'tag' ? 'tags-row' : '');
                const input = element('input');
                input.type = 'checkbox';
                input.name = key;
                input.value = value;
                input.checked = previous.getAll(key).includes(value);
                label.append(input, key === 'tag' ? tagChip(value) : value);
                return label;
            }));
            updateCaption(picker);
        }
        window.applyDynamicTagStyles?.(tagOptions);
        filterTagChoices();
    }

    function renderDays() {
        const values = new FormData(form);
        const tags = values.getAll('tag'), difficulties = values.getAll('difficulty'), systems = values.getAll('os');
        const term = form.elements.query.value.trim().toLowerCase();
        const matches = entries.filter(item => {
            const keywords = [item.title, item.os, 'Day ' + item.day, 'Day ' + String(item.day).padStart(2, '0'), ...item.tags];
            return keywords.join(' ').toLowerCase().includes(term)
                && (!tags.length || item.tags.some(tag => tags.includes(tag)))
                && (!difficulties.length || difficulties.includes(item.difficulty))
                && (!systems.length || systems.includes(item.os));
        });
        grid.replaceChildren();
        for (const item of matches) {
            const card = element('article', 'aoc-note');
            const top = element('div', 'aoc-note-top');
            top.append(element('span', 'aoc-date', 'Day ' + String(item.day).padStart(2, '0')));
            if (item.difficulty !== 'Unrated') {
                const meter = element('span', 'aoc-difficulty room-difficulty');
                card.dataset.diff = item.difficulty.toLowerCase();
                fillArchiveDifficulty(meter, item.difficulty);
                top.append(meter);
            }
            card.append(top);
            if (item.image) {
                const art = element('img', 'aoc-note-art');
                art.alt = '';
                art.src = item.image;
                card.append(art);
            }
            card.append(element('h3', '', item.title));
            if (item.summary) card.append(element('p', 'aoc-summary', item.summary));
            if (item.os) {
                const platform = element('p', 'aoc-os');
                const logo = archiveOSLogo(item.os);
                if (logo) platform.append(logo);
                platform.append(item.os);
                card.append(platform);
            }
            const extraTags = item.tags.filter(t => t.toLowerCase() !== item.title.toLowerCase());
            if (extraTags.length) {
                const chips = element('div', 'aoc-tags tags-row');
                for (const tag of extraTags) chips.append(tagChip(tag));
                card.append(chips);
            }
            if (['Unpublished','Under editing'].includes(item.status)) {
                const unavailable = element('button', 'aoc-pending', item.status);
                unavailable.disabled = true;
                card.append(unavailable);
            } else if (item.slug) {
                const link = element('a', 'aoc-read', 'Read writeup →');
                link.href = 'writeups/' + encodeURIComponent(item.slug) + '.html';
                card.append(link);
            } else {
                card.append(element('p', 'aoc-pending', 'Writeup pending'));
            }
            grid.append(card);
        }
        window.applyDynamicTagStyles?.(grid);
        document.getElementById('aoc-showing').textContent = matches.length;
        result.hidden = matches.length > 0;
        if (!matches.length) result.textContent = entries.length
            ? 'No entries match these filters.' : 'No writeups published for this edition yet.';
    }

    function loadYear() {
        const info = series[activeYear];
        source.hidden = !info?.source;
        if (info?.source) {
            source.href = info.source;
            source.textContent = 'Official lineup ↗';
        } else {
            source.removeAttribute('href');
            source.textContent = '';
        }
        heading.textContent = 'Advent of Cyber ' + activeYear;
        const published = notes.get(activeYear) || [];
        const daysWithNotes = new Set(published.map(note => note.day));
        const days = info?.days || [];
        entries = published.map(note => {
            const scheduled = days.find(day => day.day === note.day);
            return { ...scheduled, ...note, image: note.image || scheduled?.image };
        });
        entries.push(...days.filter(day => !daysWithNotes.has(day.day)));
        info?.topics?.forEach((topic, index) => {
            if (!daysWithNotes.has(index + 1)) entries.push({
                day: index + 1, title: topic, tags: [topic], difficulty: 'Unrated'
            });
        });
        entries.sort((a, b) => a.day - b.day);
        document.getElementById('aoc-total').textContent = entries.length;
        fillChoices();
        renderDays();
    }

    function route(focus = false) {
        const match = /^#advent-(20\d{2})$/.exec(location.hash);
        const advent = !!match || location.hash === '#advent-of-cyber';
        const year = match ? Number(match[1]) : null;
        if (activeYear !== year) {
            form.reset();
            for (const picker of pickers) picker.open = false;
        }
        activeYear = year;
        const back = document.querySelector('.htb-archive .page-back');
        if (back) {
            back.href = year ? '#advent-of-cyber' : advent ? '#rooms' : 'writeups.html';
            back.textContent = 'Back to ' + (year ? 'Advent of Cyber' : advent ? 'TryHackMe' : 'Write-Ups');
        }
        collectionSwitch.hidden = year === 2026;
        rooms.hidden = advent;
        editions.hidden = !advent || !!year;
        yearView.hidden = !year;
        switchLinks.forEach((link, index) => {
            if (index === Number(advent)) link.setAttribute('aria-current', 'page');
            else link.removeAttribute('aria-current');
        });
        if (year) loadYear();
        if (focus) (year ? heading : switchLinks[Number(advent)]).focus();
    }
    tagPicker.addEventListener('toggle', () => {
        if (tagPicker.open) {
            tagSearch.value = '';
            filterTagChoices();
            tagSearch.focus();
        }
    });
    for (const picker of pickers) {
        picker.addEventListener('keydown', event => {
            if (event.key === 'Escape' && picker.open) {
                event.preventDefault();
                picker.open = false;
                picker.querySelector('summary').focus();
            }
        });
        picker.addEventListener('focusout', event => {
            if (event.relatedTarget && !picker.contains(event.relatedTarget)) picker.open = false;
        });
    }
    document.addEventListener('click', event => {
        for (const picker of pickers) if (picker.open && !picker.contains(event.target)) picker.open = false;
    });
    form.addEventListener('input', event => {
        if (event.target === tagSearch) filterTagChoices();
        else {
            if (event.target.type === 'checkbox') updateCaption(event.target.closest('details'));
            renderDays();
        }
    });
    form.addEventListener('submit', event => event.preventDefault());
    window.addEventListener('hashchange', () => route(true));
    renderEditions();
    route();

    // The normal compiler emits writeups/aoc-YYYY-day-NN[-title].html.
    return function collectDailyWriteups(items) {
        const ordinary = [];
        notes.clear();
        for (const item of items) {
            const match = matchAdventDay(item.slug);
            if (!match) {
                ordinary.push(item);
                continue;
            }
            const year = Number(match[1]);
            if (!notes.has(year)) notes.set(year, []);
            const difficulty = item.difficulty?.trim() || 'Unrated';
            notes.get(year).push({
                ...item, day: Number(match[2]), title: item.title || item.slug,
                tags: (item.tags || []).map(tag => tag.replace(/^#/, '').trim()).filter(Boolean),
                difficulty: difficulty[0].toUpperCase() + difficulty.slice(1).toLowerCase()
            });
        }
        renderEditions();
        if (activeYear) loadYear();
        return ordinary;
    };
}
