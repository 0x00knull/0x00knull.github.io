/* Search published articles and, on a platform, the cards in its public catalog. */
(function () {
    'use strict';
    const fold = value => String(value ?? '').normalize('NFKC').toLowerCase().replace(/[\s\u2010-\u2015_-]+/g, ' ').trim();
    const termsFor = query => [...new Set(Array.from(String(query).slice(0,160).matchAll(/"([^"]+)"|([^\s"]+)/g),
        match => fold((match[1] || match[2]).replace(/^#(?=\w)/, ''))).filter(Boolean))];
    const visible = item => item && typeof item.slug === 'string' && /^[\w-]+$/.test(item.slug)
        && item.url === 'writeups/' + item.slug + '.html' && !item.hidden && !item.unpublished
        && /^(?:public|published|live)?$/i.test(String(item.status || '').trim());
    const timestamp = item => Number(item.publishedAt ?? item.timestamp) || Date.parse(item.date) || 0;

    const literalPattern = w => w.replace(/[.*+?^${()|[\]\\]/g,'\\$&').replaceAll(' ','[\\s_\\u2010-\\u2015-]+');
    function excerpt(content, terms) {
        const text = String(content || '').replace(/\s+/g,' ').trim();
        if (text.length <= 188) return text;
        // Center a short passage around the best matching cluster of terms.
        let first = 0, best = -1;
        for (const term of terms) {
            const at = text.search(new RegExp(literalPattern(term),'i'));
            if (at < 0) continue;
            const area = fold(text.slice(Math.max(0,at-55), at+127));
            const score = terms.filter(t => area.includes(t)).length;
            if (score > best) { first = at; best = score; }
        }
        let start = Math.max(0,Math.min(first-55,text.length-188));
        if (start > 0) {
            const edge = text.indexOf(' ',start);
            if (edge > 0 && edge < start + 28) start = edge + 1;
        }
        let end = start+188;
        if (end < text.length) {
            const edge = text.lastIndexOf(' ',end);
            if (edge > end-28) end = edge;
        }
        return (start ? '…' : '') + text.slice(start,end) + (end < text.length ? '…' : '');
    }

    // A catalog card may be visible before an article exists. A manifest entry
    // always supersedes it, including when an author has withdrawn the article.
    function catalogCards(manifest, platform) {
        const slugs = new Set(manifest.map(item => item?.slug).filter(Boolean));
        const dayKey = (category, edition, day) => JSON.stringify([category, String(edition), day]);
        const days = new Set(manifest.filter(item => item?.platform === platform.id && Number.isInteger(item.day))
            .map(item => dayKey(item.category,item.edition,item.day)));
        const cards = [];
        for (const category of platform.categories) {
            const groups = category.layout === 'editions' ? category.editions : [category];
            for (const group of groups || []) {
                const edition = group === category ? '' : group.id;
                for (const item of group.items || []) {
                    if (item.hidden || item.unpublished || item.url || (item.status && item.status !== 'Upcoming')) continue;
                    if (item.slug && slugs.has(item.slug)) continue;
                    if (Number.isInteger(item.day) && days.has(dayKey(category.id,edition,item.day))) continue;
                    if (!item.title && !item.slug) continue;
                    cards.push({...item, platform:platform.id, category:category.id, edition, url:null});
                }
            }
        }
        return cards;
    }

    function createSearch(manifest, index, catalog, platformId) {
        const documents = new Map((index?.version === 1 ? index.documents || [] : []).map(row => [row.slug,row.sections]));
        const seen = new Set();
        const entries = [];
        const articles = new Map(manifest.filter(visible).map(item=>[item.slug,item]));
        const sources = [];
        const linkedNames = new Map();
        for (const platform of catalog?.platforms || []) {
            if (platformId && platform.id!==platformId) continue;
            for (const category of platform.categories || []) for (const group of [category,...(category.editions || [])]) {
                for (const card of group.items || []) {
                    const target=articles.get(card.linkedSlug);
                    if (!target) continue;
                    const names=linkedNames.get(target.slug) || [];
                    names.push(card.title,card.slug,category.name,group.name,...(card.tags || []));
                    linkedNames.set(target.slug,names);
                    if (platformId) sources.push({...target,...card,slug:target.slug,url:target.url,title:card.title || target.title,
                        displayName:target.title,platform:platform.id,category:category.id,edition:group===category?'':group.id,
                        day:card.day,status:target.status});
                }
            }
        }
        sources.push(...[...articles.values()].filter(source=>!platformId || source.platform===platformId));
        const selected = platformId && catalog?.platforms?.find(p => p.id === platformId);
        if (selected) sources.push(...catalogCards(manifest,selected).filter(card=>!articles.has(card.linkedSlug)));
        for (const source of sources) {
            if (source.slug && seen.has(source.slug)) continue;
            if (source.slug) seen.add(source.slug);
            const platform = catalog?.platforms?.find(p => p.id === source.platform);
            const category = platform?.categories?.find(c => c.id === source.category);
            const edition = category?.editions?.find(e => String(e.id) === String(source.edition));
            const platformName = platform?.name || source.platformName || ({thm:'TryHackMe',htb:'Hack The Box'})[source.platform] || source.platform;
            const tags = Array.isArray(source.tags) ? source.tags : [];
            const definitions = [...(edition?.tags || []), ...(category?.tags || [])];
            const aliases = tags.flatMap(t => {
                const def = definitions.find(d => [d.name,...(d.aliases || [])].some(label => fold(label) === fold(t)));
                return def ? [def.name,...(def.aliases || [])] : [];
            });
            const dayLabel = Number.isInteger(source.day) ? 'Day ' + String(source.day).padStart(2,'0') : '';
            const collection = edition?.name || category?.name || source.category;
            const item = { ...source, platformName, tags, title:source.title || source.slug, collection, dayLabel };
            const title = fold(item.title);
            const labels = fold([source.slug, source.platform, platformName, category?.name, source.category,
                edition?.name, source.edition, dayLabel, source.displayName, source.os, source.difficulty, source.date, source.ip,
                source.recentPlatformLabel, ...tags, ...aliases, ...(linkedNames.get(source.slug) || [])].filter(Boolean).join(' '));
            const summary = source.url ? fold(item.summary) : '';
            const sections = (source.url ? documents.get(item.slug) || [] : []).map(section =>
                ({ section, heading:fold(section.heading), body:fold(section.text) }));
            entries.push({ item, title, labels, summary, sections });
        }

        return query => {
            const terms = termsFor(query);
            const results = [];
            for (const { item, title, labels, summary, sections } of entries) {
                let score = terms.length && title === terms.join(' ') ? 200 : 0;
                let matched = true;
                const articleTerms = [];
                for (const term of terms) {
                    if (title.includes(term)) score += 36;
                    else if (labels.includes(term)) score += 18;
                    else if (summary.includes(term)) score += 12;
                    else if (sections.some(s => s.heading.includes(term) || s.body.includes(term))) {
                        score += 5;
                        articleTerms.push(term);
                    } else { matched = false; break; }
                }
                if (!matched) continue;
                const matches = [];
                for (const s of sections) {
                    let weight = 0;
                    for (const term of terms) {
                        const hit = s.heading.includes(term) ? 4 : s.body.includes(term) ? 1 : 0;
                        if (hit) weight += hit + (articleTerms.includes(term) ? 10 : 0);
                    }
                    if (weight) matches.push({ section:s.section, weight });
                }
                matches.sort((a,b) => b.weight-a.weight);
                const titleMatch = terms.every(t => title.includes(t));
                const section = !titleMatch && matches.length ? matches[0].section : null;
                if (section) score += Math.min(5,matches[0].weight);
                const snippet = item.url ? excerpt(section?.text || item.summary || sections[0]?.section.text, terms) : '';
                results.push({ item, score, section, snippet, matches:matches.map(m => m.section) });
            }
            return results.sort((a,b) => b.score-a.score || Number(!a.item.url)-Number(!b.item.url) || timestamp(b.item)-timestamp(a.item));
        };
    }

    if (typeof module === 'object' && module.exports) {
        module.exports = { createSearch };
        return;
    }

    const base = new URL('../', document.currentScript.src);
    const hub = document.getElementById('ws-query')?.closest('.writeups-hub, .htb-archive');
    const grid = hub?.querySelector('.platforms-grid, .ws-collections');
    const directory = hub?.querySelector('#writeupGrid');
    const platformId = directory && (new URLSearchParams(location.search).get('platform') || directory.dataset.page);
    const navLinks = document.querySelector('.navbar .nav-links');
    const element = (tag, cls, label) => {
        const el = document.createElement(tag);
        if (cls) el.className = cls;
        if (label) el.textContent = label;
        return el;
    };
    const glass = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/></svg>';
    const dialog = hub ? null : element('dialog','ws-dialog');
    const scope = hub || dialog;
    if (dialog) {
        dialog.setAttribute('aria-label','Search published writeups');
        dialog.innerHTML = '<div class="ws-field" role="search">' + glass +
            '<input type="search" id="ws-query" aria-label="Search all writeups" placeholder="Search all writeups…" autocomplete="off" spellcheck="false" maxlength="160" enterkeyhint="search">' +
            '<button type="button" class="ws-clear" hidden>Clear</button><button type="button" class="ws-close" aria-label="Close search"><span>Esc</span><span>Close</span></button></div>' +
            '<section class="ws-results" aria-label="Writeup search results"></section>' +
            '<div class="ws-footer"><span>↑ ↓ Navigate &nbsp; ↵ Open</span><a class="ws-browse">Browse all writeups ↗</a></div>';
        document.body.append(dialog);
        dialog.querySelector('.ws-close').onclick = () => dialog.close();
        dialog.onclick = event => {
            const box = dialog.getBoundingClientRect();
            if (event.target === dialog && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)) dialog.close();
        };
    }
    const input = scope.querySelector('#ws-query');
    input.setAttribute('aria-keyshortcuts','/ Control+k Meta+k');
    const results = scope.querySelector('.ws-results');
    const clear = scope.querySelector('.ws-clear');
    const parent = hub?.querySelector('.page-back');
    const exitSearch = element('a','page-back',platformId ? 'Back to platform' : 'Back to all platforms');
    exitSearch.hidden = true;
    parent?.after(exitSearch);
    exitSearch.onclick = event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        clear.click();
    };
    const status = element('p','ws-count');
    status.setAttribute('role','status');
    const list = element('div','ws-list');
    results.append(status,list);
    const urlFor = path => new URL(path,base);
    const read = async path => {
        const response = await fetch(urlFor(path),{cache:'no-cache'});
        if (!response.ok) throw Error('Unavailable');
        return response.json();
    };
    let loading, partial, generation = 0, timer, openFirst;
    // Never fetch articles or search data on a normal page view.
    function load() {
        if (loading) return loading;
        const catalog = typeof ArchiveCatalog === 'undefined' ? read('catalog.json') : ArchiveCatalog.ready;
        loading = Promise.all([
            platformId && typeof loadPlatformManifest === 'function' ? loadPlatformManifest() : read('writeups/manifest.json'),
            read('writeups/search-index.json').catch(() => null),
            catalog.catch(() => null)
        ]).then(([manifest,index,archive]) => {
            if (!Array.isArray(manifest)) throw Error('Invalid manifest');
            partial = index?.version !== 1 || !Array.isArray(index.documents);
            const records = platformId ? manifest.map(item => ({...item,...ArchiveCatalog.placement(item)})) : manifest;
            return createSearch(records,partial ? null : index,archive,platformId);
        }).catch(error => { loading = null; throw error; });
        return loading;
    }
    function marked(el, text, words) {
        if (!words.length) { el.textContent = text; return; }
        // Match literal input. Build nodes instead of interpolating article text as HTML.
        const regex = new RegExp(words.map(literalPattern).join('|'),'gi');
        let last = 0;
        for (const match of String(text).matchAll(regex)) {
            el.append(text.slice(last,match.index),element('mark','',match[0]));
            last = match.index+match[0].length;
        }
        el.append(text.slice(last));
    }
    function resultRow(row, words) {
        const {item, section, snippet, matches} = row;
        const card = element('div','ws-row');
        const link = element(item.url ? 'a' : 'div','ws-result');
        if (item.url) {
            const url = urlFor(item.url);
            if (section?.id) url.hash = section.id;
            link.href = url.href;
        } else link.tabIndex = -1;
        const art = element('span','ws-art',item.title.slice(0,1).toUpperCase());
        if (item.image) {
            const image = urlFor(item.image);
            if (image.origin === base.origin && image.pathname.startsWith(base.pathname) && /\.(?:png|jpe?g|webp|svg|avif|gif)$/i.test(image.pathname)) {
                const img = element('img');
                img.loading='lazy'; img.alt=''; img.src=image.href;
                img.onerror = () => { art.textContent = item.title.slice(0,1).toUpperCase(); };
                art.replaceChildren(img);
            }
        }
        const info = element('div','ws-info');
        const meta = element('div','ws-meta');
        meta.append(element('span','ws-platform',(platformId && item.collection) || item.platformName || 'Writeup'));
        for (const value of [item.dayLabel,item.difficulty,item.os]) {
            if (value && String(value).toLowerCase() !== 'none') meta.append(element('span','',String(value)));
        }
        const heading = element('h3');
        marked(heading,item.title,words);
        info.append(meta,heading);
        if (section?.heading && fold(section.heading) !== fold(item.title)) {
            const sub = element('div','ws-section');
            marked(sub,section.heading,words);
            info.append(sub);
        }
        if (snippet) {
            const body = element('p');
            marked(body,snippet,words);
            info.append(body);
        }
        if (!item.url) meta.append(element('span','ws-pending',item.status === 'Upcoming' ? 'Upcoming' : 'Unpublished'));
        const tags = item.tags.filter(tag => !item.url || words.some(w => fold(tag).includes(w)));
        if (tags.length) {
            const labels = element('div','ws-labels');
            for (const tag of tags.slice(0,3)) labels.append(element('span','','#'+tag));
            info.append(labels);
        }
        link.append(art,info);
        if (item.url) {
            const arrow = element('span','ws-arrow','↗');
            arrow.setAttribute('aria-hidden','true');
            link.append(arrow);
        }
        card.append(link);
        const extra = matches.filter(s => s.id && s.id !== section?.id && s.heading && fold(s.heading) !== fold(item.title));
        if (extra.length) {
            const details = element('details','ws-matches');
            const label = extra.length === 1 ? '1 more matching section' : extra.length+' more matching sections';
            details.append(element('summary','',label));
            for (const hit of extra) {
                const anchor = element('a');
                const target = urlFor(item.url);
                target.hash = hit.id;
                anchor.href=target.href;
                marked(anchor,hit.heading,words);
                details.append(anchor);
            }
            card.append(details);
        }
        return card;
    }

    function syncHub(query) {
        if (hub) {
            const current = new URL(location.href);
            if (query) current.searchParams.set('q',query);
            else current.searchParams.delete('q');
            if (current.href !== location.href) history.replaceState(history.state,'',current);
            grid.hidden = Boolean(query);
            results.hidden = !query;
            if (parent) {
                parent.hidden = Boolean(query);
                exitSearch.hidden = !query;
                current.searchParams.delete('q');
                exitSearch.href = current.href;
            }
        } else {
            const target = urlFor('writeups.html');
            if (query) target.searchParams.set('q',query);
            const browse = dialog.querySelector('.ws-browse');
            browse.href = target.href;
            browse.textContent = query ? 'View results on Write-Ups ↗' : 'Browse all writeups ↗';
        }
        clear.hidden = !input.value;
    }
    function update(now = false) {
        clearTimeout(timer);
        const request = ++generation;
        const query = input.value.trim();
        syncHub(query);
        list.replaceChildren();
        results.scrollTop = 0;
        if (hub && !query) return;
        status.textContent = 'Searching writeups…';
        timer = setTimeout(async () => {
            try {
                const find = await load();
                if (request !== generation || (dialog && !dialog.open)) return;
                const rows = find(query);
                const words = termsFor(query).sort((a,b) => b.length-a.length);
                const countLabel = rows.length === 1 ? '1 result' : rows.length.toLocaleString() + ' results';
                status.textContent = platformId ? countLabel + ' across all categories' :
                    !query ? 'Recent writeups' : rows.length === 1 ? '1 matching writeup' : rows.length.toLocaleString() + ' matching writeups';
                if (partial) status.append(' · Full text unavailable. Showing metadata matches.');
                if (!rows.length) {
                    const empty = element('div','ws-empty');
                    empty.append(element('h3','',query ? 'No writeups found' : 'No published writeups yet'),
                        element('p','',platformId ? 'Try a category name, a tag, or fewer words.' :
                            query ? 'Try fewer words, a platform name, or a tag.' : 'New writeups will appear here.'));
                    if (platformId) {
                        const other = element('a','ws-other','Search all platforms →');
                        const target = urlFor('writeups.html');
                        target.searchParams.set('q',query);
                        other.href = target.href;
                        empty.append(other);
                    }
                    list.append(empty);
                    return;
                }
                let count = 0;
                const more = element('button','ws-more','Show more results');
                more.type='button';
                const append = () => {
                    more.remove();
                    const batch = rows.slice(count,count+10);
                    count += batch.length;
                    for (const row of batch) list.append(resultRow(row,words));
                    if (count < rows.length && query) list.append(more);
                };
                more.onclick = () => {
                    const next = count;
                    append();
                    list.querySelectorAll('.ws-result')[next]?.focus();
                };
                append();
                if (openFirst === request && document.activeElement === input) list.querySelector('a.ws-result')?.click();
            } catch {
                if (request !== generation) return;
                status.textContent = 'Search could not load. Check your connection and retry.';
                const retry = element('button','ws-more','Try again');
                retry.type = 'button';
                retry.onclick = () => { loading = null; update(true); };
                list.replaceChildren(retry);
            }
        },now ? 0 : 105);
    }
    function open() {
        navLinks?.classList.remove('active');
        if (dialog && !dialog.open) {
            dialog.showModal();
            update(true);
        }
        input.focus({preventScroll:true});
        if (hub) input.scrollIntoView({block:'center'});
        input.select();
    }
    input.oninput = () => update();
    clear.onclick = () => { input.value = ''; update(true); input.focus(); };
    if (dialog) {
        dialog.onclose = () => {
            generation++;
            clearTimeout(timer);
            if (partial) loading = null;
        };
        list.addEventListener('click', event => {
            const link = event.target.closest('a');
            if (link && !event.metaKey && !event.ctrlKey && !event.shiftKey) dialog.close();
        });
    }
    scope.addEventListener('keydown', event => {
        if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.key === 'Escape' && dialog) {
            event.preventDefault();
            dialog.close();
            return;
        }
        if (event.target === input && event.key === 'Escape' && hub) {
            event.preventDefault();
            clear.click();
            return;
        }
        if (event.target !== input && !list.contains(event.target)) return;
        const links = [...list.querySelectorAll('a:not(.ws-other)')].filter(a => a.getClientRects().length);
        if (event.target === input && event.key === 'Enter') {
            event.preventDefault();
            if (links.length) links[0].click();
            else openFirst = generation;
        } else if (links.length && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
            event.preventDefault();
            const current = links.indexOf(event.target);
            const next = event.key === 'ArrowDown' ? current+1 : current-1;
            (links[next] || input).focus();
        }
    });
    document.addEventListener('keydown', event => {
        if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey) return;
        const short = event.key === '/' && !event.metaKey && !event.ctrlKey;
        const command = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k';
        if (!short && !command) return;
        if (dialog?.open && command) { event.preventDefault(); input.select(); return; }
        if (event.target.isContentEditable || event.target.closest('input,select,textarea,[role="textbox"]') ||
            document.querySelector('dialog[open],.lightbox-modal.active')) return;
        event.preventDefault();
        open();
    });
    if (hub) {
        input.value = (new URL(location.href).searchParams.get('q') || '').slice(0,160);
        if (input.value) update(true);
    }
})();
