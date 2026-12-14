function matchAdventDay(slug) {
    const match = /^aoc-(20\d{2})-day-(\d{1,2})(?:-[\w-]+)?$/i.exec(slug);
    return match && Number(match[2]) <= 24 ? match : null;
}

function archiveOSLogo(os) {
    const key = os.trim().toLowerCase();
    if (key !== 'windows' && key !== 'linux') return null;
    const logo = document.createElement('img');
    logo.alt = '';
    logo.className = 'archive-os-logo';
    logo.src = key === 'windows' ? 'Assets/windows.png' : 'Assets/linux svg icon.svg';
    return logo;
}

function fillArchiveDifficulty(target, difficulty) {
    const meter = document.getElementById('archive-meter').content.cloneNode(true);
    meter.querySelector('span').textContent = difficulty;
    target.replaceChildren(meter);
}

function archiveWithWriteups(defaults, published) {
    const rooms = new Map(defaults.map(room => [room.slug, room]));
    for (const item of published) {
        if (!item.slug) continue;
        const key = item.slug.toLowerCase();
        if (item.status === 'Hidden') { rooms.delete(key); continue; }
        const room = rooms.get(key);
        rooms.set(key, {
            ...room, ...item,
            image: item.image || room?.image,
            url: item.unpublished || ['Unpublished','Under editing'].includes(item.status) ? null : item.url || 'writeups/' + encodeURIComponent(item.slug) + '.html'
        });
    }
    return [...rooms.values()];
}

function renderRoomRecords(grid, entries, recentBadges) {
    const template = document.getElementById('room-record-template');
    const initialCapital = value => value.charAt(0).toUpperCase() + value.slice(1);
    const labels = { tags: new Set(), os: new Set(), diff: new Set() };
    const records = entries.map(item => {
        const record = template.content.firstElementChild.cloneNode(true);
        const title = item.title || item.slug;
        const platform = initialCapital(item.os?.trim() || 'Unspecified');
        const difficulty = initialCapital(item.difficulty?.trim() || 'Unrated');
        const tags = (item.tags || []).map(tag => tag.trim().replace(/^#+/, '').trim()).filter(Boolean);
        const key = value => value.toLowerCase().replace(/\s+/g, '-');
        record.dataset.name = [title,item.slug,item.displayName,Number.isInteger(item.day) ? 'Day '+String(item.day).padStart(2,'0') : ''].filter(Boolean).join(' ');
        record.dataset.os = key(platform);
        record.dataset.diff = key(difficulty);
        record.dataset.tags = tags.map(key).join(',');
        labels.os.add(platform);
        labels.diff.add(difficulty);
        record.querySelector('h3').textContent = item.displayName || title;
        if (Number.isInteger(item.day)) {
            const day = document.createElement('small');
            day.textContent = 'Day ' + String(item.day).padStart(2, '0');
            record.prepend(day);
        }
        if (item.edition && item.summary) {
            const summary = document.createElement('p');
            summary.className = 'edition-summary';
            summary.textContent = item.summary;
            record.querySelector('.room-identity').after(summary);
        }
        const badge = record.querySelector('.recent-platform');
        if (badge) {
            const {label, color} = ArchiveCatalog.recentPlatform(item, recentBadges);
            badge.textContent = label;
            ArchiveCatalog.tint(badge, color);
        }
        const list = record.querySelector('.room-tags');
        for (const tag of tags) {
            const li = document.createElement('li');
            const chip = document.createElement('span');
            chip.dataset.tag = tag.toLowerCase().replace(/\s+/g, '');
            chip.textContent = '#' + tag;
            if (item.tagDefinitions) ArchiveCatalog.tint(chip, ArchiveCatalog.definition(item.tagDefinitions, tag)?.color);
            li.append(chip);
            list.append(li);
            labels.tags.add(tag);
        }
        const art = record.querySelector('.room-art');
        if (grid.dataset.page === 'thm') art.dataset.style = item.slug.toLowerCase();
        if (item.image) {
            const image = document.createElement('img');
            image.alt = '';
            image.addEventListener('error', () => image.remove(), { once: true });
            image.src = item.image;
            art.append(image);
        }
        const logo = archiveOSLogo(platform);
        const fallback = record.querySelector('.room-platform svg');
        if (logo) fallback.replaceWith(logo);
        else fallback.querySelector('use').setAttribute('href', record.dataset.os === 'network' ? '#room-os-network' : '#room-os-other');
        record.querySelector('.room-platform span').textContent = platform;
        fillArchiveDifficulty(record.querySelector('.room-difficulty'), difficulty);
        if ((item.platform || grid.dataset.page) === 'htb' && item.category === 'challenge') record.querySelector('.room-platform')?.parentElement.remove();
        const action = record.querySelector('.room-action');
        if (item.url) {
            action.href = item.url;
            action.setAttribute('aria-label', 'Read writeup for ' + title);
        } else {
            const pending = document.createElement('button');
            pending.type = 'button';
            pending.disabled = true;
            pending.className = action.className;
            const label = ['Upcoming','Under editing'].includes(item.status) ? item.status : 'Unpublished';
            if (['Unpublished','Under editing'].includes(item.status)) {
                pending.textContent = label;
            } else {
                action.querySelector('.room-arrow').replaceWith(Object.assign(document.createElement('small'), {textContent:label}));
                pending.append(...action.childNodes);
            }
            pending.setAttribute('aria-label', title + ', ' + label);
            action.replaceWith(pending);
        }
        return record;
    });
    grid.replaceChildren(...records);
    window.applyDynamicTagStyles?.(grid);
    return {
        tags: [...labels.tags].sort(),
        os: [...labels.os].sort(),
        diff: [...labels.diff]
    };
}
