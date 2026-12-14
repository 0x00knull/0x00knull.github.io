/* Appearance settings for the writeup reader. */
(() => {
    const key = 'knull-writeup-appearance';
    const legacyKey = 'knull-writeup-christmas';
    const root = document.documentElement;
    const themeScript = new URL(document.currentScript.src);
    const themes = {winter:'Winter', halloween:'Halloween', starwars:'Star Wars',
        sakura:'Sakura', abyss:'Abyss', space:'Space', none:'No theme'};
    const effectLabels = {none:{}, winter:{
        village: 'Alpine village', aurora: 'Northern lights', winterProps: 'Gifts and lantern',
        snow: 'Falling snow',
        ice: 'Ice on Contents',
        flight: 'Drifting crystals',
        tree: 'Frosted pine',
        snowman: 'Snowman',
        stars: 'Shooting stars',
        delivery: 'Santa’s gift run',
        festiveTree: 'Christmas lights', articleDetails: 'Writeup illustrations'
    }, halloween:{
        mist:'Drifting mist', manor:'Moonlit manor', bats:'Passing bats', witch:'Witch’s flight',
        ghosts:'Lantern spirit', lanterns:'Flickering candlelight', curios:'Autumn leaves', vampire:'Vampire', coffin:'Coffin',
        articleDetails:'Writeup illustrations'
    }, starwars:{
        expedition:'Planetary defense', airTraffic:'Traffic and patrols', watch:'Distant figures',
        asteroids:'Drifting asteroids', weather:'Galaxy and nebulae',
        starfield:'Distant stars', constellations:'Constellations', aurora:'Aurora', planets:'Planet and moons',
        articleDetails:'Writeup illustrations'
    }, space:{
        terrain:'Lunar landscape', giant:'Ringed planet', moons:'Orbiting moons',
        observatory:'Space telescope', satellites:'Passing satellites', rover:'Exploration rover',
        meteors:'Meteor shower', starfield:'Starlight', constellations:'Constellations',
        articleDetails:'Writeup illustrations'
    }, sakura:{
        fuji:'Mount Fuji and sunset', lake:'Lake reflections', shrine:'Pagoda and bridge', blossoms:'Flowering branches',
        petals:'Drifting petals', lanterns:'Paper lanterns', koi:'Swimming koi', cranes:'Passing cranes', boat:'Lantern boat',
        articleDetails:'Writeup illustrations'
    }, abyss:{
        dive:'Research submarines', squid:'Giant squid', whale:'Sperm whale', angler:'Anglerfish', shoal:'Lanternfish',
        jellyfish:'Bioluminescent jellies', bubbles:'Marine snow', reef:'Trench walls', sunlight:'Light shafts',
        articleDetails:'Writeup illustrations'
    }};
    const effectIds = new Set(Object.values(effectLabels).flatMap(labels => Object.keys(labels)));

    function readAppearance() {
        let saved, legacyWinter, winterOn = true;
        try {
            legacyWinter = localStorage.getItem(legacyKey);
            winterOn = legacyWinter !== 'off';
            saved = JSON.parse(localStorage.getItem(key));
        } catch (_) { /* Use defaults if storage is unavailable or damaged. */ }
        // The fleet used to be called Space. Move its preferences only once.
        if (saved?.profiles && !saved.profiles.starwars && saved.profiles.space) {
            saved.profiles.starwars = saved.profiles.space;
            delete saved.profiles.space;
            if (saved.theme === 'space') saved.theme = 'starwars';
        }
        const profiles = {};
        for (const theme of Object.keys(themes)) {
            // Earlier versions stored the Winter mode and switches at the top level.
            const profile = saved?.profiles?.[theme] ?? (theme === 'winter' ? saved : null);
            const switches = {...profile?.effects};
            if (theme === 'halloween' && typeof switches.story === 'boolean' && typeof switches.mist !== 'boolean') {
                switches.mist = switches.story;
            }
            // Earlier Halloween profiles used one switch for both decorations.
            if (theme === 'halloween' && typeof switches.vampire === 'boolean' && typeof switches.coffin !== 'boolean') {
                switches.coffin = switches.vampire;
            }
            const previous = Object.values(switches);
            const defaultOn = (theme !== 'winter' || winterOn) && !(previous.length && previous.every(value => value === false));
            profiles[theme] = {
                mode: profile?.mode === 'light' ? 'light' : 'dark',
                effects: Object.fromEntries(Object.keys(effectLabels[theme]).map(id =>
                    [id, typeof switches[id] === 'boolean' ? switches[id] : defaultOn]))
            };
        }
        const initialTheme = saved || legacyWinter != null ? 'winter' : 'halloween';
        return {theme:typeof saved?.theme === 'string' && Object.hasOwn(themes,saved.theme) ? saved.theme : initialTheme, profiles};
    }

    let appearance = readAppearance();
    const query = new URLSearchParams(location.search);
    const previewTheme = query.get('theme') === 'space' && query.get('scene') === 'traffic'
        ? 'starwars' : query.get('theme');
    if (Object.hasOwn(themes, previewTheme)) appearance.theme = previewTheme;
    const activeProfile = () => appearance.profiles[appearance.theme];
    function applyAppearance() {
        root.dataset.writeupTheme = appearance.theme;
        const themed = appearance.theme !== 'none';
        root.classList.toggle('seasonal-reader', themed);
        if (themed) {
            const sheetName = appearance.theme === 'halloween' ? 'halloween.css' : appearance.theme + '-scene.css';
            for (const file of ['reader-atmosphere.css', sheetName]) {
                if (document.querySelector('link[data-reader-sheet="' + file + '"]')) continue;
                const sheet = document.createElement('link');
                sheet.rel = 'stylesheet';
                sheet.dataset.readerSheet = file;
                sheet.href = new URL('../css/' + file + themeScript.search, themeScript).href;
                document.head.append(sheet);
            }
        }
        const {mode, effects} = activeProfile();
        root.classList.toggle('season-light', mode === 'light');
        const hasScenery = Object.entries(effects).some(([id,on]) => on && !['ice','articleDetails'].includes(id));
        root.classList.toggle('reader-has-scenery', hasScenery);
        for (const id of effectIds) root.classList.toggle('fx-' + id, Boolean(effects[id]));
    }
    applyAppearance();

    // The panoramic scenes use the same clock, controls and image coordinate space.
    // A scene attaches to its own script tag to keep the reader usable on file://.
    function startPanorama(scene, setup) {
        const theme = scene.dataset.scene;
        const view = document.createElement('div');
        view.className = 'season-panorama';
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        scene.append(view);
        if (!ctx) return;
        view.append(canvas);
        const control = document.createElement('div');
        control.className = 'panorama-controls';
        control.setAttribute('role','group');
        control.setAttribute('aria-label', themes[theme] + ' animation');
        // Controls must live outside the inert artwork.
        scene.parentElement.append(control);
        function button(label, graphic) {
            const el = document.createElement('button');
            el.type = 'button';
            el.setAttribute('aria-label',label);
            el.title = label;
            el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + graphic + '</svg>';
            control.append(el);
            return el;
        }
        const play = button('Pause animation','<path class="pause" d="M8 5v14m8-14v14"/><path class="resume" d="M7 4l13 8-13 8Z"/>');
        const replay = button('Restart animation','<path d="M4 4v6h6M4 10a8 8 0 1 1 1.2 7"/>');
        const reduced = matchMedia('(prefers-reduced-motion: reduce)');
        const layer = (w,h) => {
            const c = document.createElement('canvas');
            c.width=w; c.height=h;
            return c;
        };
        // Reuse soft light sprites instead of constructing gradients per particle.
        const halos = new Map();
        function glow(x,y,rx,ry,color,strength) {
            if (strength<=0 || rx<=0 || ry<=0) return;
            if (!halos.has(color)) {
                const tile=layer(96,96), pen=tile.getContext('2d');
                const wash=pen.createRadialGradient(48,48,0,48,48,48);
                for (const [r,a] of [[0,'ff'],[.1,'ba'],[.3,'53'],[.64,'13'],[1,'00']]) wash.addColorStop(r,color+a);
                pen.fillStyle=wash; pen.fillRect(0,0,96,96);
                halos.set(color,tile);
            }
            ctx.save();
            ctx.globalAlpha *= Math.min(1,strength);
            ctx.globalCompositeOperation='lighter';
            ctx.drawImage(halos.get(color),x-rx,y-ry,rx*2,ry*2);
            ctx.restore();
        }
        let seed=theme==='winter'?12456:17129;
        const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
        const list=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
        const smooth=(a,b,v)=>{
            const f=Math.min(1,Math.max(0,(v-a)/(b-a)));
            return f*f*(3-2*f);
        };
        const {draw,ready,motion} = setup({ctx,glow,layer,list,random,smooth});
        let paused=reduced.matches, elapsed=0, frame=0, last=0;
        function paint() {
            ctx.setTransform(canvas.width/1672,0,0,canvas.height/941,0,0);
            ctx.clearRect(0,0,1672,941);
            ctx.lineJoin='round'; ctx.lineCap='round';
            draw(elapsed, appearance.profiles[theme].effects);
        }
        function animate(now) {
            if (!last) last=now;
            if (now-last>=1000/40) {
                elapsed+=(now-last)/1000;
                last=now;
                paint();
            }
            frame=requestAnimationFrame(animate);
        }
        function sync() {
            const active=appearance.theme===theme && root.classList.contains('reader-has-scenery');
            const visible=active && !document.hidden && !scene.parentElement.classList.contains('scenery-offscreen');
            const moving=active && motion.some(id=>appearance.profiles[theme].effects[id]);
            control.hidden=!moving;
            control.classList.toggle('is-paused',paused);
            play.title=paused?'Play animation':'Pause animation';
            play.setAttribute('aria-label',play.title);
            if (visible && view.clientWidth) {
                const ratio=Math.min(2,window.devicePixelRatio || 1,2160/view.clientWidth);
                const w=Math.round(view.clientWidth*ratio), h=Math.round(view.clientHeight*ratio);
                if (w!==canvas.width || h!==canvas.height) {canvas.width=w;canvas.height=h;}
                paint();
            }
            if (!visible || !moving || paused) {
                cancelAnimationFrame(frame);
                frame=last=0;
            } else if (!frame) frame=requestAnimationFrame(animate);
        }
        play.addEventListener('click',()=>{ paused=!paused; sync(); });
        replay.addEventListener('click',()=>{ elapsed=last=0; paused=false; sync(); });
        new ResizeObserver(sync).observe(view);
        const changes=new MutationObserver(sync);
        changes.observe(root,{attributes:true,attributeFilter:['class','data-writeup-theme']});
        changes.observe(scene.parentElement,{attributes:true,attributeFilter:['class']});
        document.addEventListener('visibilitychange',sync);
        reduced.addEventListener('change',()=>{paused=reduced.matches;sync();});
        sync();
        Promise.resolve(ready).catch(err=>console.warn('Season artwork unavailable',err))
            .then(()=>{scene.dataset.loaded='true';sync();});
    }

    document.addEventListener('DOMContentLoaded', () => {
        const dock = document.createElement('div');
        dock.className = 'christmas-dock';
        dock.innerHTML = `
            <button class="christmas-toggle" type="button" aria-label="Winter appearance settings" aria-expanded="false" aria-controls="season-panel">
                <span class="season-icon" aria-hidden="true"></span>
                <span class="season-name">Winter</span><span class="season-chevron" aria-hidden="true"></span>
            </button>
            <section id="season-panel" aria-labelledby="season-title" hidden>
                <header class="season-panel-header">
                    <h2 id="season-title">Appearance</h2>
                    <button type="button" class="season-close" aria-label="Close appearance settings">×</button>
                </header>
                <fieldset class="season-themes">
                    <legend>Theme</legend>
                    ${Object.entries(themes).map(([id,label]) => `<label class="season-choice">
                        <input type="radio" name="writeup-theme" value="${id}">
                        <span class="season-swatch swatch-${id}" aria-hidden="true"></span>
                        <span>${label}</span>
                    </label>`).join('')}
                </fieldset>
                <fieldset class="season-modes">
                    <legend>Color mode</legend>
                    ${['dark', 'light'].map(mode => `<label class="season-mode">
                        <input type="radio" name="writeup-season-mode" value="${mode}">
                        <span class="season-icon ${mode === 'light' ? 'season-day' : ''}" aria-hidden="true"></span>
                        <span>${mode === 'dark' ? 'Dark mode' : 'Light mode'}</span>
                    </label>`).join('')}
                </fieldset>
                <div class="season-effects">
                    <div class="season-effects-header">
                        <button type="button" id="season-effects-title" aria-expanded="true" aria-controls="season-effect-list">
                            Effects <span class="season-chevron" aria-hidden="true"></span>
                        </button>
                        <button type="button" class="season-master"></button>
                    </div>
                    <div id="season-effect-list" role="group" aria-labelledby="season-effects-title"></div>
                </div>
            </section>`;
        const row = document.querySelector('.writeup-hero .hero-header-row');
        const article = document.querySelector('.writeup-article');
        const pools = {
            starwars: ['falcon','destroyer','corvette','wing','tie','warden','invader','convoy'],
            space: ['rings','ocean','ember','eclipse','ice','giant','garden','binary'],
            sakura: ['bough','pagoda','carp','bridge','torii','herons','chimes'],
            abyss: ['squid','whale','jellies','angler','vent','ray'],
            halloween: ['manor','pumpkins','raven','lantern','graveyard','cat'],
            winter: ['cabin','stag','aurora','sleigh','summit','pines']
        };
        const placements = new Map();
        // Keep the section breaks stable while switching themes. Never interrupt
        // a heading, a caption or the introductory line of a code sample.
        function sectionBreaks() {
            if (!article) return [];
            const blocks = Array.from(article.children);
            const limit = Math.min(8, Math.ceil(blocks.length / 12));
            const chosen = [];
            function add(selector, spacing) {
                const candidates = [];
                for (let i = 3; i < blocks.length - 1; i++) {
                    if (!blocks[i].matches(selector) || blocks[i-1].matches('h1,h2,h3,h4')) continue;
                    if (selector === 'p' && (!blocks[i-1].matches('p,ul,ol,blockquote') ||
                        /[:：]$/.test(blocks[i-1].textContent.trim()))) continue;
                    candidates.push(i);
                }
                // Pick the first section, then fill the largest unillustrated gaps.
                while (chosen.length < limit) {
                    let best, score = -1;
                    for (const index of candidates) {
                        const distance = Math.min(blocks.length - index + spacing, ...chosen.map(n => Math.abs(n-index)));
                        if (distance < spacing) continue;
                        const value = chosen.length ? distance + Math.random() : blocks.length - index;
                        if (value > score) { best = index; score = value; }
                    }
                    if (best === undefined) break;
                    chosen.push(best);
                }
            }
            add('h2', 5);
            add('h3', 6);
            if (chosen.length < 2) add('p', 10);
            return chosen.sort((a,b) => a-b).map(index => blocks[index]);
        }
        const breaks = sectionBreaks();
        function makePlacements(theme) {
            const objects = [...pools[theme]];
            const folder = theme === 'winter' ? 'christmas' : theme;
            const suffix = theme === 'space' || theme === 'starwars' ? '.webp' : '.svg';
            const count = Math.min(objects.length, breaks.length);
            return Array.from({length:count}, (_,i) => {
                const anchor = breaks[Math.round(i*(breaks.length-1)/Math.max(1,count-1))];
                const object = objects.splice(Math.floor(Math.random()*objects.length),1)[0];
                const mark = document.createElement('div');
                mark.className = 'article-illustration';
                mark.dataset.art = 'folio/' + object;
                mark.setAttribute('aria-hidden','true');
                mark.inert = true;
                const url = new URL('../Assets/' + folder + '/folio/' + object + suffix, themeScript);
                const plate = document.createElement('span');
                const art = new Image(520,160);
                art.alt = '';
                art.loading = 'lazy';
                art.decoding = 'async';
                art.src = url.href;
                plate.append(art);
                const balance = (i%3 === 0 ? 1 : i%3 === 1 ? .48 : 1.52) + (Math.random()-.5)*.28;
                mark.style.setProperty('--folio-balance',balance.toFixed(2));
                mark.style.setProperty('--folio-phase',(-Math.random()*9).toFixed(2)+'s');
                mark.append(plate);
                return {anchor,mark};
            });
        }
        function mountIllustrations(theme) {
            if (!article) return;
            article.querySelectorAll(':scope > .article-illustration').forEach(mark => mark.remove());
            if (!pools[theme]) return;
            if (!placements.has(theme)) placements.set(theme, makePlacements(theme));
            // All marks occupy their own line between two complete blocks, including on small screens.
            for (const {anchor,mark} of placements.get(theme)) anchor.before(mark);
        }
        function mountScene(theme) {
            if (!row || theme === 'none' || row.querySelector('[data-scene="' + theme + '"]')) return;
            const scene = document.createElement('div');
            scene.className = 'reader-scenery';
            scene.dataset.scene = theme;
            scene.inert = true;
            scene.setAttribute('aria-hidden', 'true');
            row.prepend(scene);
            const script = document.createElement('script');
            if (theme === 'winter' || theme === 'halloween' || theme === 'space') {
                script.startPanorama = setup => startPanorama(scene,setup);
            }
            const file = theme === 'halloween' ? 'halloween-story.js' : theme + '-scene.js';
            script.src = new URL(file + themeScript.search, themeScript).href;
            script.addEventListener('error', () => { scene.remove(); script.remove(); });
            document.head.append(script);
        }
        document.body.append(dock);
        const launcher = dock.querySelector('.christmas-toggle');
        const panel = dock.querySelector('#season-panel');
        const master = dock.querySelector('.season-master');
        const disclosure = dock.querySelector('#season-effects-title');
        const list = dock.querySelector('#season-effect-list');
        const effectsSection = dock.querySelector('.season-effects');
        let renderedTheme;
        const anyEnabled = () => Object.values(activeProfile().effects).some(Boolean);
        function syncControls() {
            const theme = appearance.theme;
            if (theme !== renderedTheme) {
                mountScene(theme);
                mountIllustrations(theme);
                list.innerHTML = Object.entries(effectLabels[theme]).map(([id,label]) => `
                    <label class="season-effect"><span>${label}</span><input type="checkbox" role="switch" data-effect="${id}"></label>`).join('');
                renderedTheme = theme;
            }
            effectsSection.hidden = theme === 'none';
            launcher.querySelector('.season-name').textContent = themes[theme];
            launcher.setAttribute('aria-label', themes[theme] + ' · appearance settings');
            for (const radio of panel.querySelectorAll('[name=writeup-theme]')) radio.checked = radio.value === theme;
            for (const radio of panel.querySelectorAll('[name=writeup-season-mode]')) radio.checked = radio.value === activeProfile().mode;
            for (const input of list.querySelectorAll('input')) input.checked = activeProfile().effects[input.dataset.effect];
            master.textContent = anyEnabled() ? 'Turn all off' : 'Turn all on';
        }
        function save() {
            applyAppearance();
            syncControls();
            try { localStorage.setItem(key, JSON.stringify(appearance)); } catch (_) { /* Keep session settings. */ }
        }
        function setPanel(open, returnFocus = false) {
            panel.hidden = !open;
            launcher.setAttribute('aria-expanded', String(open));
            if (open) panel.querySelector('input[type=radio]:checked').focus();
            else if (returnFocus) launcher.focus();
        }
        launcher.addEventListener('click', () => setPanel(panel.hidden));
        dock.querySelector('.season-close').addEventListener('click', () => setPanel(false, true));
        document.addEventListener('keydown', event => {
            if (!panel.hidden && event.key === 'Escape') {
                event.preventDefault();
                setPanel(false, true);
            }
        });
        document.addEventListener('pointerdown', event => {
            if (!panel.hidden && !dock.contains(event.target)) setPanel(false);
        });
        dock.addEventListener('focusout', event => {
            if (!panel.hidden && event.relatedTarget && !dock.contains(event.relatedTarget)) setPanel(false);
        });
        panel.addEventListener('change', event => {
            const input = event.target;
            if (input.name === 'writeup-theme') {
                appearance.theme = input.value;
                if (previewTheme && (location.protocol === 'http:' || location.protocol === 'https:')) {
                    const url = new URL(location.href);
                    url.searchParams.delete('theme');
                    history.replaceState(history.state, '', url);
                }
                input.focus({preventScroll:true});
            }
            else if (input.name === 'writeup-season-mode') activeProfile().mode = input.value;
            else if (input.dataset.effect) activeProfile().effects[input.dataset.effect] = input.checked;
            else return;
            save();
        });
        master.addEventListener('click', () => {
            const next = !anyEnabled();
            for (const id of Object.keys(activeProfile().effects)) activeProfile().effects[id] = next;
            save();
        });
        disclosure.addEventListener('click', () => {
            list.hidden = !list.hidden;
            disclosure.setAttribute('aria-expanded',String(!list.hidden));
        });
        window.addEventListener('storage', event => {
            if (event.key === key || event.key === legacyKey || event.key === null) {
                appearance = readAppearance();
                applyAppearance();
                syncControls();
            }
        });
        const syncMotion = () => root.classList.toggle('christmas-paused', document.hidden);
        document.addEventListener('visibilitychange', syncMotion);
        // Keep the landing and the ground effects in sync while the reader scrolls.
        if (row && 'IntersectionObserver' in window) {
            const observer = new IntersectionObserver(([entry]) => {
                row.classList.toggle('scenery-offscreen', !entry.isIntersecting);
            });
            observer.observe(row);
        }
        syncMotion();
        syncControls();
    });
})();
