/* Shared interpretation of catalog IDs, legacy writeups and scoped tag aliases. */
const ArchiveCatalog = (() => {
    const base = new URL('../', document.currentScript.src);
    function previewCatalog() {
        if (!['localhost','127.0.0.1'].includes(location.hostname) || base.pathname !== '/preview/') return;
        const requested = new URLSearchParams(location.search).get('preview');
        if (requested && /^[\da-f-]{36}$/i.test(requested)) sessionStorage.setItem('catalog-preview', requested);
        const id = sessionStorage.getItem('catalog-preview');
        if (!id) return;
        const key = 'studio.catalog.' + id;
        window.addEventListener('storage', event => { if (event.key === key && event.newValue) location.reload(); });
        return JSON.parse(localStorage.getItem(key) || 'null');
    }
    const draft = previewCatalog();
    const ready = draft ? Promise.resolve(draft) : fetch(new URL('catalog.json', base), { cache: 'no-cache' }).then(response => {
        if (!response.ok) throw Error('Archive catalog unavailable.');
        return response.json();
    });
    const key = value => String(value || '').trim().toLowerCase();
    function placement(item) {
        const oldDay = item.platform === 'thm' && /^aoc-(20\d{2})-day-(\d{1,2})(?:-|$)/i.exec(item.slug);
        if (oldDay && Number(oldDay[2]) <= 24 && (!item.edition || item.category === 'advent')) return { category: 'advent', edition: String(item.edition || oldDay[1]), day: Number(oldDay[2]) };
        return { category: item.category || 'machine', edition: String(item.edition || ''), day: item.day };
    }
    function scope(catalog, item) {
        const place = placement(item);
        const platform = catalog.platforms.find(p => p.id === item.platform);
        const category = platform?.categories.find(c => c.id === place.category);
        const edition = category?.editions.find(e => e.id === place.edition);
        return { platform, category, edition, tags: [...(edition?.tags || []), ...(category?.tags || [])] };
    }
    function definition(tags, raw) {
        return tags.find(t => [t.name, ...(t.aliases || [])].some(name => key(name) === key(raw)));
    }
    function decorate(catalog, item) {
        const { tags, platform } = scope(catalog, item);
        return { ...item, ...placement(item), platformName: platform?.name,
            tags: [...new Set((item.tags || []).map(name => definition(tags, name)?.name || name))], tagDefinitions: tags };
    }
    function tint(element, color) {
        if (!/^#[0-9a-f]{6}$/i.test(color)) return;
        element.style.setProperty('color', color, 'important');
        element.style.setProperty('background-color', color + '19', 'important');
        element.style.setProperty('border-color', color + '65', 'important');
    }
    const defaultBadges = [
        {id:'htb', label:'HTB', color:'#a9df69'},
        {id:'thm', label:'THM', color:'#ff8d92'},
        {id:'thm-aoc', label:'THM AOC', color:'#90d9f1'}
    ];
    function recentPlatform(item, badges = defaultBadges) {
        const selected = badges.find(b => b.id === item.recentBadgeId);
        if (selected) return selected;
        const source = String(item.platform || '').toUpperCase();
        const automatic = source === 'THM' && placement(item).category === 'advent' ? 'THM AOC' :
            ['THM','HTB'].includes(source) ? source : item.platformName || source || 'Other';
        const label = (typeof item.recentPlatformLabel === 'string' && item.recentPlatformLabel.trim().slice(0, 40)) || automatic;
        const original = defaultBadges.find(b => b.label === label.toUpperCase());
        const badge = badges.find(b => b.id === original?.id) || badges.find(b => key(b.label) === key(label));
        const color = /^#[a-f0-9]{6}$/i.test(item.recentPlatformColor) && item.recentPlatformColor.toLowerCase();
        if (badge && (!color || color === original?.color || color === badge.color.toLowerCase())) return badge;
        return {label, color: color || original?.color || '#efb9bf'};
    }
    const tagPalette = [
        '#38bdf8', '#f87171', '#4ade80', '#c084fc', '#60a5fa', '#22d3ee', '#fb923c',
        '#2dd4bf', '#f59e0b', '#818cf8', '#f472b6', '#38bdf8', '#f87171', '#c084fc'
    ];
    function fallbackTagColor(name) {
        const clean = key(name).replace(/^[#\s]+|[#\s]+$/g, '');
        let hash = 0;
        for (let i = 0; i < clean.length; i++) hash = clean.charCodeAt(i) + ((hash << 5) - hash);
        return tagPalette[Math.abs(hash) % tagPalette.length];
    }
    function suggestedCardSlug(title,year,day) {
        const name=title.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,100);
        return year && day!=='' ? 'aoc-'+year+'-day-'+String(day).padStart(2,'0')+'-'+name : name;
    }
    const link = id => id === 'thm' ? 'thm.html' : id === 'htb' ? 'htb.html' : 'htb.html?platform=' + encodeURIComponent(id);
    function route(platform, category, edition) {
        if (!category) return '';
        if (platform === 'thm' && category === 'advent') return edition ? 'advent-' + edition : 'advent-of-cyber';
        const name = platform === 'thm' && category === 'machine' ? 'rooms' : category;
        return name + (edition ? '/' + edition : '');
    }
    return { base, ready, key, placement, scope, definition, decorate, tint, fallbackTagColor, link, route, suggestedCardSlug, recentPlatform, defaultBadges };
})();
