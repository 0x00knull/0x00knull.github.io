/**
 * Writeup Engine Client Interactions
 * - Table of Contents Scrollspy & Collapsible Sub-Categories
 * - Reading Progress Bar
 * - Code Block Copy-to-Clipboard
 * - Image Lightbox Modal
 */

// Also applies catalog edits to articles built before the catalog was introduced.
(() => {
    const base = new URL('../',document.currentScript.src);
    // Earlier releases have no link in their template.
    const info = document.querySelector('.writeup-hero .hero-info-col');
    let back = info?.querySelector('.page-back');
    function setParent(url, name) {
        if (!back) return;
        back.href = new URL(url,base).href;
        back.textContent = 'Back to ' + name;
    }
    if (info && !back) {
        back = document.createElement('a');
        back.className = 'page-back';
        setParent('writeups.html','Write-Ups');
        info.prepend(back);
    }

    // A browser referrer omits the fragment. Use the previous same-site URL
    // when available so a section or search can be restored on the way back.
    const previous = window.navigation?.entries?.()[window.navigation.currentEntry.index - 1]?.url || document.referrer;
    const from = previous && new URL(previous);
    const cameFrom = path => from && from.origin === base.origin && from.pathname === new URL(path,base).pathname;
    const search = from && from.searchParams.get('q') && ['writeups.html','htb.html','thm.html'].some(cameFrom);
    if (search) setParent(from,'search results');

    const script = document.createElement('script');
    script.src = new URL('js/catalog.js',base);
    script.onload = async () => {
        try {
            const [catalog, entries] = await Promise.all([ArchiveCatalog.ready,fetch(new URL('writeups/manifest.json',base),{cache:'no-cache'}).then(r=>r.json())]);
            const item = entries.find(e=>new URL(e.url,base).pathname===location.pathname);
            if (!item) return;
            const {tags,platform,category,edition} = ArchiveCatalog.scope(catalog,item);
            if (platform && !search) {
                const place = ArchiveCatalog.placement(item);
                const path = ArchiveCatalog.link(platform.id);
                const route = ArchiveCatalog.route(platform.id,place.category,place.edition);
                const section = cameFrom(path) && edition?.sections?.find(s => from.hash === '#' + route + '/' + s.id);
                const label = section?.name || edition?.name || (place.category === 'advent' && place.edition && 'Advent of Cyber ' + place.edition)
                    || category?.name || platform.name;
                setParent(path + (route ? '#' + route : '') + (section ? '/' + section.id : ''),label);
            }
            const badge = document.querySelector('.badge-platform');
            if (platform && badge) badge.textContent=platform.name;
            for (const chip of document.querySelectorAll('.hud-tags-list .hud-tag')) {
                const def=ArchiveCatalog.definition(tags,chip.textContent.trim().replace(/^#/,''));
                if (def) { chip.textContent='#'+def.name; ArchiveCatalog.tint(chip,def.color); }
            }
        } catch { /* The article is readable offline with its compiled metadata. */ }
    };
    document.head.append(script);
})();

document.addEventListener('DOMContentLoaded', () => {
    for (const flag of document.querySelectorAll('button.flag-chip[aria-expanded]')) {
        flag.addEventListener('click', () => {
            const revealed = flag.classList.toggle('revealed');
            flag.setAttribute('aria-expanded', String(revealed));
            flag.setAttribute('aria-label', revealed ? flag.textContent + '. Hide text' : 'Reveal hidden text');
        });
    }
    initReadingProgress();
    initCollapsibleTOC();
    initTOCScrollspy();
    initCodeCopy();
    initLightbox();
    initTOCActions();
});

/* 1. Reading Progress Bar */
function initReadingProgress() {
    const progressBar = document.getElementById('readingProgress');
    if (!progressBar) return;

    window.addEventListener('scroll', () => {
        const scrollTop = window.scrollY;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        if (docHeight > 0) {
            const progress = (scrollTop / docHeight) * 100;
            progressBar.style.width = Math.min(100, Math.max(0, progress)) + '%';
        }
    }, { passive: true });
}

/* 2. Collapsible Nested TOC Toggles & Smooth Anchor Navigation */
function initCollapsibleTOC() {
    // Individual section toggle buttons (chevrons at any depth)
    const toggleBtns = document.querySelectorAll('.toc-toggle-btn');
    toggleBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const parentItem = btn.closest('.toc-item');
            if (parentItem) {
                const isCollapsed = parentItem.classList.contains('collapsed');
                parentItem.classList.toggle('collapsed', !isCollapsed);
                parentItem.classList.toggle('expanded', isCollapsed);
            }
        });
    });

    // Global Collapse/Expand All Button
    const toggleAllBtn = document.getElementById('tocToggleAll');
    if (toggleAllBtn) {
        toggleAllBtn.addEventListener('click', (e) => {
            e.preventDefault();
            const allExpandable = document.querySelectorAll('.toc-item.has-children');
            const anyCollapsed = Array.from(allExpandable).some(el => el.classList.contains('collapsed'));

            allExpandable.forEach(item => {
                item.classList.toggle('collapsed', !anyCollapsed);
                item.classList.toggle('expanded', anyCollapsed);
            });
        });
    }

    // Smooth Anchor Navigation on TOC Link Clicks
    const allTocLinks = document.querySelectorAll('.toc-link');
    allTocLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            const targetId = link.getAttribute('href')?.replace('#', '');
            if (!targetId) return;
            const targetEl = document.getElementById(targetId);
            if (targetEl) {
                e.preventDefault();

                // Unfold all ancestor categories up the tree
                let currItem = link.closest('.toc-item');
                while (currItem) {
                    if (currItem.classList.contains('collapsed')) {
                        currItem.classList.remove('collapsed');
                        currItem.classList.add('expanded');
                    }
                    currItem = currItem.parentElement?.closest('.toc-item');
                }

                // Smooth scroll with navbar offset
                const navOffset = 90;
                const elementTop = targetEl.getBoundingClientRect().top + window.pageYOffset;
                window.scrollTo({
                    top: Math.max(0, elementTop - navOffset),
                    behavior: 'smooth'
                });

                // Update URL hash cleanly
                history.pushState(null, null, '#' + targetId);
            }
        });
    });
}

/* 3. Rock-Solid Multi-Depth TOC Scrollspy (Highlights Both Parents & Active Sub-Sections) */
function initTOCScrollspy() {
    const tocLinks = document.querySelectorAll('.toc-link');
    if (!tocLinks.length) return;

    // Build ordered list of heading DOM elements
    const headingEntries = [];
    tocLinks.forEach(link => {
        const targetId = link.getAttribute('href')?.replace('#', '');
        if (targetId) {
            const el = document.getElementById(targetId);
            const tocItem = link.closest('.toc-item');
            if (el && tocItem) {
                headingEntries.push({
                    id: targetId,
                    element: el,
                    link: link,
                    tocItem: tocItem,
                    depth: parseInt(tocItem.getAttribute('data-depth') || '2', 10)
                });
            }
        }
    });

    if (!headingEntries.length) return;

    let ticking = false;
    let lastActive = null;

    function updateActiveSection() {
        ticking = false;
        const scrollPosition = window.scrollY + 130; // 130px threshold below navbar
        const docHeight = document.documentElement.scrollHeight;
        const windowBottom = window.scrollY + window.innerHeight;

        // If at top before the first heading, clear active state
        const firstHeadingTop = headingEntries[0].element.getBoundingClientRect().top + window.pageYOffset;
        if (window.scrollY < firstHeadingTop - 160) {
            if (lastActive) {
                document.querySelectorAll('.toc-item.active-leaf, .toc-item.active-ancestor').forEach(item => {
                    item.classList.remove('active-leaf', 'active-ancestor');
                });
                lastActive = null;
            }
            return;
        }

        let activeEntry = null;

        // Check if at the very bottom of the page -> highlight last entry
        if (windowBottom >= docHeight - 30) {
            activeEntry = headingEntries[headingEntries.length - 1];
        } else {
            // Find the last heading above the current scroll line
            for (let i = 0; i < headingEntries.length; i++) {
                const entry = headingEntries[i];
                const top = entry.element.getBoundingClientRect().top + window.pageYOffset;
                if (top <= scrollPosition) {
                    activeEntry = entry;
                } else {
                    break;
                }
            }
        }

        if (!activeEntry && headingEntries.length > 0) {
            activeEntry = headingEntries[0];
        }

        if (activeEntry === lastActive) return;
        lastActive = activeEntry;
        if (activeEntry) {
            // Reset active classes across all TOC items
            document.querySelectorAll('.toc-item.active-leaf, .toc-item.active-ancestor').forEach(item => {
                item.classList.remove('active-leaf', 'active-ancestor');
            });

            // 1. Mark the leaf active item (the exact section in focus)
            activeEntry.tocItem.classList.add('active-leaf');

            // 2. Traverse up the tree to mark ALL ancestor categories and ensure they are unfolded
            let ancestor = activeEntry.tocItem.parentElement?.closest('.toc-item');
            while (ancestor) {
                ancestor.classList.add('active-ancestor');
                if (ancestor.classList.contains('collapsed')) {
                    ancestor.classList.remove('collapsed');
                    ancestor.classList.add('expanded');
                }
                ancestor = ancestor.parentElement?.closest('.toc-item');
            }

            // Keep active item in view inside the TOC container without jitter
            const list = document.querySelector('.toc-nav-list');
            const targetNode = activeEntry.link;
            if (list && targetNode) {
                const listRect = list.getBoundingClientRect();
                const nodeRect = targetNode.getBoundingClientRect();
                if (nodeRect.top < listRect.top + 8) {
                    list.scrollTop -= (listRect.top + 8 - nodeRect.top);
                } else if (nodeRect.bottom > listRect.bottom - 8) {
                    list.scrollTop += (nodeRect.bottom - listRect.bottom + 8);
                }
            }
        }

    }

    // Scroll listener with requestAnimationFrame throttle
    window.addEventListener('scroll', () => {
        if (!ticking) {
            window.requestAnimationFrame(updateActiveSection);
            ticking = true;
        }
    }, { passive: true });

    // Initial check on load
    updateActiveSection();
}

/* 4. Code Block Copy-to-Clipboard */
function initCodeCopy() {
    const copyBtns = document.querySelectorAll('.copy-code-btn');

    copyBtns.forEach(btn => {
        btn.addEventListener('click', async () => {
            const wrapper = btn.closest('.code-block-wrapper');
            if (!wrapper) return;

            const codeEl = wrapper.querySelector('pre code') || wrapper.querySelector('pre');
            if (!codeEl) return;

            const codeText = codeEl.innerText;

            try {
                await navigator.clipboard.writeText(codeText);
                const originalHtml = btn.innerHTML;
                btn.classList.add('copied');
                btn.innerHTML = '<i class="fa-solid fa-check"></i> COPIED';

                setTimeout(() => {
                    btn.classList.remove('copied');
                    btn.innerHTML = originalHtml;
                }, 2000);
            } catch (err) {
                console.error('Failed to copy code: ', err);
            }
        });
    });
}

/* 5. Click-to-Zoom Lightbox Modal */
function initLightbox() {
    let modal = document.getElementById('lightboxModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'lightboxModal';
        modal.innerHTML = `
            <button id="lightboxClose" aria-label="Close image zoom"><i class="fa-solid fa-xmark"></i></button>
            <img id="lightboxImg" src="" alt="Zoomed screenshot">
        `;
        document.body.appendChild(modal);
    }

    const lightboxImg = document.getElementById('lightboxImg');
    const lightboxClose = document.getElementById('lightboxClose');

    document.querySelectorAll('.writeup-article img:not(.article-illustration img)').forEach(img => {
        img.classList.add('writeup-img');
        img.addEventListener('click', () => {
            lightboxImg.src = img.src;
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        });
    });

    const closeModal = () => {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    };

    modal.addEventListener('click', (e) => {
        if (e.target !== lightboxImg) closeModal();
    });

    if (lightboxClose) {
        lightboxClose.addEventListener('click', closeModal);
    }

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('active')) {
            closeModal();
        }
    });
}

/* 6. Quick TOC Actions */
function initTOCActions() {
    const backToTopBtn = document.getElementById('tocBackToTop');
    if (backToTopBtn) {
        backToTopBtn.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    const copyLinkBtn = document.getElementById('tocCopyLink');
    if (copyLinkBtn) {
        copyLinkBtn.addEventListener('click', async () => {
            try {
                await navigator.clipboard.writeText(window.location.href);
                const originalHtml = copyLinkBtn.innerHTML;
                copyLinkBtn.innerHTML = '<i class="fa-solid fa-check"></i> COPIED';
                setTimeout(() => {
                    copyLinkBtn.innerHTML = originalHtml;
                }, 1800);
            } catch (err) {
                console.error('Could not copy link: ', err);
            }
        });
    }
}
