/* Star Wars reader • distances in a 1200 x 720 composition, time in seconds. */
(() => {
    'use strict';
    const scene=document.querySelector('[data-scene=starwars]');
    if (!scene || scene.firstElementChild) return;
    const root=document.documentElement;
    const art=new URL('../Assets/space/',document.currentScript.src);
    const fleet=new URL('armada/',art);
    const galaxy=new URL('../starwars/',art);
    const moon=new URL('expedition/selene.webp',art);
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    const { PI, sin, cos, atan2, hypot, round, max, min, abs }=Math;
    const storyDuration=96;
    const clamp=t=>max(0,min(1,t));
    const mix=(a,b,t)=>a+(b-a)*t;
    function ramp(t,a,b) {
        const u=clamp((t-a)/(b-a));
        return u*u*(3-2*u);
    }
    const gate=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d));
    const on=name=>root.classList.contains('fx-'+name);
    let seed=210220;
    function random(){return ((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);}
    const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
    const px=n=>round(n*10)/10;
    const planet={x:253,y:640,r:252};
    // Keep the static sky separate from the animated fleet and its running lights.
    const stars=repeat(7,band=>{
        const ink=['#9cc4ff','#ecdefd','#d9e6ff','#eff3ff','#ffdfbf','#d7f5ff','#e7fbff'][band];
        const points=repeat(1430-band*203,()=>`M${px(random()*2200-775)} ${px(random()*1140-220)}h.48`);
        return `<path d="${points}" fill="none" stroke="${ink}" stroke-linecap="round" stroke-width="${.57+band*.156}" opacity="${.52+band*.074}"/>`;
    });
    function chart(points) {
        return `<polyline points="${points.join(' ')}" stroke="#b5defd" stroke-width=".76" opacity=".46" fill="none"/>
        ${points.map(([x,y])=>`<use href="#atlas-star" x="${x}" y="${y}"/>`).join('')}`;
    }
    const gems=repeat(112,i=>{
        const x=round(random()*1820-516),y=round(random()*815-37);
        return `<use href="#atlas-star" transform="translate(${x} ${y}) scale(${px(.36+random()**4*1.2)})"/>`;
    });
    scene.innerHTML=`<svg class="orbit-film" focusable="false" viewBox="0 0 1200 720">
      <defs>
        <radialGradient id="atlas-halo">
            <stop stop-color="#fff"/><stop offset=".11" stop-color="#99daff" stop-opacity=".78"/>
            <stop offset=".3" stop-color="#7ac2fb" stop-opacity=".25"/><stop offset="1" stop-color="#367fff" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="atlas-air">
            <stop offset=".815" stop-color="#388ae5" stop-opacity=".1"/>
            <stop offset=".845" stop-color="#80deff" stop-opacity=".78"/>
            <stop offset=".868" stop-color="#43a0fb" stop-opacity=".32"/>
            <stop offset="1" stop-color="#147aeb" stop-opacity="0"/>
        </radialGradient>
        <clipPath id="haven-limb"><circle cx="253" cy="640" r="252"/></clipPath>
        <linearGradient id="galaxy-latitude" x2="0" y2="1">
            <stop stop-color="white" stop-opacity="0"/>
            <stop offset=".16" stop-color="white"/>
            <stop offset=".88" stop-color="white"/>
            <stop offset="1" stop-color="white" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="galaxy-longitude">
            <stop stop-color="white" stop-opacity="0"/>
            <stop offset=".12" stop-color="white"/>
            <stop offset=".96" stop-color="white"/>
            <stop offset="1" stop-color="white" stop-opacity="0"/>
        </linearGradient>
        <mask id="galaxy-v"><rect x="-393" y="-138" width="1632" height="918" fill="url(#galaxy-latitude)"/></mask>
        <mask id="galaxy-h"><rect x="-393" y="-138" width="1632" height="918" fill="url(#galaxy-longitude)"/></mask>
        <linearGradient id="atlas-curtain" gradientUnits="userSpaceOnUse" x1="90" x2="422">
            <stop stop-color="#32edad" stop-opacity="0"/><stop offset=".42" stop-color="#32ffce"/>
            <stop offset=".72" stop-color="#4cbdfb"/><stop offset="1" stop-color="#4ca5ff" stop-opacity="0"/>
        </linearGradient>
        <g id="atlas-star">
            <circle r="11" fill="url(#atlas-halo)"/><circle r="1.38" fill="#fffbef"/>
            <path d="M-9 0H9M0-8V8" fill="none" stroke="#ceefff" stroke-width=".56" opacity=".77"/>
        </g>
      </defs>
      <g class="orbit-weather" mask="url(#galaxy-v)">
          <image href="${galaxy}galaxy.webp" x="-393" y="-138" width="1632" height="918"
              preserveAspectRatio="xMidYMid slice" mask="url(#galaxy-h)"/>
      </g>
      <g class="orbit-stars" opacity=".55">${stars}${gems}</g>
      <g class="orbit-chart" opacity=".56">
          ${chart([[79,187],[116,169],[131,141],[175,130],[182,89],[236,68]])}
          ${chart([[908,402],[970,374],[996,354],[1029,377],[1060,342],[1094,351]])}
      </g>
      <g class="orbit-worlds">
          <g transform="translate(383 97)">
            <image href="${moon}" x="-49" y="-49" width="98" height="98" transform="rotate(116)"/>
            <image href="${moon}" x="-86" y="14" width="28" height="28" transform="rotate(95 -72 28)"/>
          </g>
          <circle cx="253" cy="640" r="297" fill="url(#atlas-air)"/>
          <image href="${galaxy}haven.webp" x="-23" y="361" width="555" height="555" clip-path="url(#haven-limb)"/>
          <circle cx="253" cy="640" r="251.6" stroke="#70bbff" stroke-width="1.4" opacity=".53" fill="none"/>
          <image href="${moon}" x="573" y="527" width="67" height="67" transform="rotate(39 606 560)"/>
          <g class="orbit-aurora" fill="none" stroke="url(#atlas-curtain)" transform="rotate(-10 253 640)">
            ${repeat(27,i=>`<path d="M90 ${501-i*.6}Q150 ${492-i} 190 ${527-i*.71}T310 ${523-i*.77} 408 ${478-i*.18}"
                stroke-width="1.2" opacity="${.13*(1-i/27)**2}"/>`)}
          </g>
      </g>
    </svg><canvas class="orbital-flight"></canvas>`;
    const sky=scene.firstElementChild;
    const canvas=scene.lastElementChild;
    const ctx=canvas.getContext('2d');
    if (!ctx) return;
    const frost='#54dafa',ember='#ff8250',gold='#ffce91',white='#eefaff';
    const sprites={},levels={};
    // Resolve reusable SVG details once at the maximum size they will be seen.
    // No canvas readback is needed, including in a local file preview.
    async function loadAsset(name,width,ratio,source=fleet) {
        const image=new Image();
        image.src=new URL(name+(name==='plasma'?'.webp':'.svg'),source).href;
        await image.decode();
        const panel=document.createElement('canvas');
        panel.width=width;panel.height=round(width*ratio);
        const pen=panel.getContext('2d');
        if(name==='tie') {
            // Keep the thin panel edges legible over the unlit side of the sky.
            pen.shadowColor='#a8cffc';
            pen.shadowOffsetY=-2;
            pen.shadowBlur=1.5;
            pen.filter='brightness(1.39)';
        }
        pen.drawImage(image,0,0,panel.width,panel.height);
        if(source===earlier&&name!=='tie') {
            // Temper the flat colors of the supplied vectors in the planet's reflected light.
            pen.globalCompositeOperation='source-atop';
            const shade=pen.createLinearGradient(0,0,0,panel.height);
            shade.addColorStop(0,'#b3cfff27');
            shade.addColorStop(.38,'#2134663c');
            shade.addColorStop(.84,'#070b20a4');
            shade.addColorStop(1,'#5267b34a');
            pen.fillStyle=shade;
            pen.fillRect(0,0,panel.width,panel.height);
        }
        sprites[name]=panel;
        if(name==='plasma')return;
        // Cache progressively smaller copies once. Downsampling the large SVGs
        // every animation frame is costly on software-rendered canvases.
        const sizes=levels[name]=[panel];
        let src=panel;
        while(src.width>32) {
            const next=document.createElement('canvas');
            next.width=round(src.width/2);
            next.height=round(next.width*ratio);
            next.getContext('2d').drawImage(src,0,0,next.width,next.height);
            sizes.push(next);
            src=next;
        }
    }
    const earlier=new URL('city/',art);
    const assets=[
        ['warden',630,.375],['invader',742,.375],['watch',414,126/260],
        ['plasma',960,1],['lift',240,.44],['lance',170,.55],['raptor',170,.55],
        ['wing',188,.721,earlier],['tie',112,1.14,earlier],['falcon',182,1.27,earlier],
        ['corvette',436,.494,earlier],['destroyer',503,.714,earlier],['skiff',224,190/520,art],
        ['liner',300,.25,art],['freighter',340,160/460,art],['courier',166,110/300,art]
    ];
    function prepareAsset(args) {
        return loadAsset(...args).catch(()=>{
            console.warn('Star Wars illustration unavailable:',args[0]);
        });
    }
    const readyArtwork=Promise.all(assets.map(prepareAsset));
    // Point lights use pre-painted, additive falloff rather than per-frame filters.
    const lights=new Map();
    function light(x,y,rx,ry,ink,power=1) {
        if(power<=.002||rx<=0||ry<=0)return;
        if(!lights.has(ink)) {
            const sprite=document.createElement('canvas');
            sprite.width=sprite.height=128;
            const c=sprite.getContext('2d');
            const grad=c.createRadialGradient(64,64,0,64,64,64);
            for(const [stop,a] of [[0,'ff'],[.08,'c0'],[.24,'55'],[.53,'19'],[1,'00']])grad.addColorStop(stop,ink+a);
            c.fillStyle=grad;c.fillRect(0,0,128,128);
            lights.set(ink,sprite);
        }
        ctx.save();
        ctx.globalCompositeOperation='lighter';
        ctx.globalAlpha*=clamp(power);
        ctx.drawImage(lights.get(ink),x-rx,y-ry,rx*2,ry*2);
        ctx.restore();
    }
    function drawAsset(key,width,apparentWidth=width) {
        const sizes=levels[key];
        if(!sizes)return;
        const pixels=apparentWidth*scale;
        let n=0;
        while(n+1<sizes.length&&sizes[n+1].width>=pixels*.95)n++;
        const height=width*sprites[key].height/sprites[key].width;
        ctx.drawImage(sizes[n],-width/2,-height/2,width,height);
    }
    function line(x1,y1,x2,y2,color,width,alpha) {
        if(alpha<.002)return;
        const a=ctx.globalAlpha;
        ctx.globalAlpha*=clamp(alpha);
        ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);
        ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
        ctx.globalAlpha=a;
    }
    const glints=Array.from({length:47},()=>[round(random()*1510-270),round(random()*730),random()*PI*2]);
    const rocks=Array.from({length:37},(_,i)=>{
        const count=7+i%4;
        const mesh=Array.from({length:count},(_,j)=>{
            const a=2*PI*j/count,r=.58+.46*random();
            return [cos(a)*r,sin(a)*r*.74];
        });
        return {mesh,z:random(),x:random()*1510,y:random()*195,tilt:random()*3};
    });
    function debris(t) {
        for(const {mesh,z,x,y,tilt} of rocks) {
            const px=(x+t*(2.3+z*6))%1510-210;
            const py=498+y-.091*px+36*sin(x+t*.023);
            const radius=1.2+z**5*10;
            ctx.save();ctx.translate(px,py);ctx.scale(radius,radius);
            ctx.rotate(tilt+t*(.04+.19*z));
            ctx.globalAlpha=.51+.4*z;
            ctx.beginPath();
            for(const v of mesh)ctx.lineTo(...v);
            ctx.closePath();ctx.fillStyle='#080d18';ctx.fill();
            for(let i=0;i<mesh.length;i++) {
                const [x1,y1]=mesh[i],[x2,y2]=mesh[(i+1)%mesh.length];
                const a=atan2(y2-y1,x2-x1)+tilt+t*(.04+.19*z);
                const rim=cos(a+.5);
                if(rim<.12)continue;
                ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.lineTo(-.1,.2);ctx.closePath();
                ctx.globalAlpha=.58*rim*rim;
                ctx.fillStyle=i%2?'#4c5461':'#84828a';ctx.fill();
                line(x1,y1,x2,y2,'#d0e2fa',.11,1);
            }
            ctx.restore();
        }
    }
    function skyLights(t) {
        if(on('starfield')) {
            for(const [x,y,offset] of glints) {
                const k=.5+.5*sin(t*(.75+offset*.08)+offset);
                light(x,y,4,4,'#bfdaff',k*.83);
                if(offset>5.6)light(x,y,18,1.1,white,.62*k);
            }
            for(let i=0;i<2;i++) {
                const p=((t+i*7.32)%(16+i*3))*.82;
                if(p>=1)continue;
                const x=910-354*i-360*p,y=12+54*i+170*p,b=gate(p,0,.26,.48,1);
                for(let j=0;j<9;j++)line(x+j*10,y-j*4.72,x+j*10+10,y-j*4.72-4.72,white,1,b*(1-j/9)*.73);
                light(x,y,9,9,white,b);
            }
        }
        if(on('planets')) {
            const x=370,y=418,glow=.85+.15*cos(t*.48);
            light(x,y,92,92,'#7ec8ff',glow*.95);
            light(x,y,19,15,'#fff2d7',glow);
            light(x,y,185,1.85,frost,glow*.76);
            light(x-47,y+28,55,12,'#57c7ff',.15);
            if(on('aurora'))light(216,534,111,22,'#00ffc5',.12+.09*cos(.58*t));
        }
    }
    function sentries(t) {
        ctx.save();
        ctx.translate(1070+14*sin(t*.046),495+9*cos(t*.078));
        ctx.rotate(-.068+.045*sin(t*.063));
        const w=151+4*sin(t*.043);
        drawAsset('watch',w);
        ctx.scale(w/260,w/260);
        const u=(t+10.4)%16.7;
        const clash=gate(u,0,.28,.67,1.21)+gate(u,1.45,1.67,1.87,2.48);
        for(const side of [1,-1]) {
            const ink=side===1?'#33bdff':'#ff422e';
            const x=1-13*side, y=side===1?-35:-34;
            const a=.43+.14*sin(t*1.4+side)+clash*.64;
            const dx=side*22*sin(a),dy=-22*cos(a);
            light(x,y,19,18,ink,.37+.09*sin(3*t));
            line(x,y,x+dx,y+dy,ink,7,.22);
            line(x,y,x+dx,y+dy,ink,3.3,1);
            line(x,y,x+dx,y+dy,white,1.48,1);
        }
        light(1,-42,15,13,white,clash**8);
        ctx.restore();
    }
    // The two distant flagships hold station. Only the bay and engine lights
    // change over time. The route endpoints are transformed from hull space.
    function flagship(defender) {
        const side=defender?1:-1;
        const [x,y,pitch,scale]=defender?[229,203,-.095,201/800]:[1004,128,-.127,232/800];
        const point=(u,v)=>[x+scale*(side*u*cos(pitch)-v*sin(pitch)),y+scale*(side*u*sin(pitch)+v*cos(pitch))];
        return {x,y,pitch,scale,side,defender,ink:defender?frost:ember,bay:point(55,55)};
    }
    const warden=flagship(true),invader=flagship(false);
    function drawFlagship(t,hull,activity) {
        const {x,y,pitch,scale,side,defender,ink}=hull;
        const pulse=.65+.035*cos(3*t)+.04*sin(4*t);
        ctx.save();
        ctx.globalAlpha=.91;
        ctx.translate(x,y);ctx.rotate(pitch);ctx.scale(scale*side,scale);
        const ports=defender?[[36,157],[63,199],[38,116],[101,231]]:[[39,157],[64,203],[38,116],[99,232]];
        for (const [u,v] of ports) {
            const cx=u-400,cy=v-150;
            light(cx-18,cy,64,13,ink,.41*pulse);
            light(cx-8,cy,48,5.4,ink,.56*pulse);
        }
        drawAsset(defender?'warden':'invader',800,800*scale);
        for(const [u,v] of ports) {
            light(u-400,v-150,45,34,ink,pulse*.85);
            light(u-401,v-150,20,18,white,pulse*.52);
        }
        light(55,55,87,34,ink,.28+.72*activity);
        if(activity>.01) {
            for(const dir of [-1,1]) {
                const d=dir*(15+20*activity);
                line(55+d,46,55+d,64,white,3,activity*.88);
            }
        }
        light(55,55,116,2.5,ink,.15+.85*activity);
        light(55,55,33,7,white,activity*.72);
        ctx.restore();
    }
    // The ship art is already pitched in the supplied SVGs. Coordinates below
    // are measured in projected hull widths after correcting for that pitch.
    const shapes={
        lance:[0,1],raptor:[0,1],skiff:[0,1],lift:[0,1],
        liner:[0,1],freighter:[0,1],courier:[0,1],wing:[.39,-1],tie:[0,1],
        corvette:[.22,-1],destroyer:[.35,-1],falcon:[PI/2,1]
    };
    const levelHulls=new Set(['destroyer','corvette','skiff','freighter','liner','courier','lift']);
    function heightRatio(key,heading,roll) {
        const sign=levelHulls.has(key)&&cos(heading)<0?-1:1;
        return sign*max(.32,1-abs(roll)*.58);
    }
    function onHull(v,[u,r]) {
        const x=u*v.w,y=r*v.w*heightRatio(v.ship.kind,v.heading,v.bank);
        return {x:v.x+x*cos(v.heading)-y*sin(v.heading),y:v.y+x*sin(v.heading)+y*cos(v.heading)};
    }
    function hullArt(key,w,heading,roll) {
        const [tilt,sign]=shapes[key];
        ctx.scale(sign,heightRatio(key,heading,roll));
        ctx.rotate(tilt);
        drawAsset(key,w);
    }
    const drives={
        corvette:{ink:'#ff8954',ports:[[-.409,-.113],[-.449,-.057],[-.476,-.005],[-.455,.056],[-.419,.118]],size:.059},
        destroyer:{ink:'#7ac6ff',ports:[[-.34,-.069],[-.399,-.009],[-.468,.052]],size:.072},
        wing:{ink:'#ff5474',ports:[[-.235,-.19],[-.316,-.09],[-.4,.05],[-.438,.083]],size:.126}
    };
    function driveLights(key,ink,power) {
        const drive=drives[key];
        if(drive) {
            const {ports,size}=drive;
            for(const [x,y] of ports) {
                light(x-.032,y,size*2.5,size*.63,drive.ink,power*.77);
                light(x,y,size,size,drive.ink,power);
                light(x,y,size*.5,size*.37,white,power);
            }
            if(key==='destroyer'){
                // Bridge windows and lights along the recessed edge.
                for(let j=0;j<28;j+=2){
                    const x=.48-.031*j;
                    if(j%7<2)continue;
                    light(x,.093+x*.068,.014,.007,j%3?'#ffd09b':'#b0daff',power);
                }
                light(-.256,-.19,.062,.012,'#82d7ff',.82);
            }
        }else if(key==='falcon'){
            // The Falcon has a single curved strip across its stern.
            light(-.56,0,.28,.33,'#21acff',power*.85);
            ctx.save();
            ctx.beginPath();ctx.moveTo(-.514,-.18);
            ctx.quadraticCurveTo(-.56,0,-.514,.18);
            ctx.globalAlpha*=power;
            ctx.lineWidth=.078;ctx.strokeStyle='#52dfff99';ctx.stroke();
            ctx.lineWidth=.033;ctx.strokeStyle='#f5ffff';ctx.stroke();
            ctx.restore();
            light(-.677,0,.39,.195,'#38ceff',power*.63);
        }else if(key==='tie'){
            for(const side of [-1,1])light(-.08,.086*side,.16,.089,'#fe3a31',power);
            light(.04,.09,.19,.076,'#ccdeff',.52);
        }else{
            light(-.455,0,.255,.213,ink,power);
            light(-.455,0,.14,.101,white,power*.97);
        }
    }
    function craft(key,x,y,w,heading,roll,ink,thrust=1) {
        ctx.save();ctx.translate(x,y);ctx.rotate(heading);
        if(!drives[key]&&key!=='tie'&&key!=='falcon') {
            light(-.645*w,0,w*.82,w*.095,ink,thrust*.58);
            light(-.535*w,0,w*.6,w*.045,ink,thrust*.83);
        }
        ctx.save();
        hullArt(key,w,heading,roll);
        ctx.restore();
        ctx.scale(w,w*heightRatio(key,heading,roll));
        driveLights(key,ink,thrust);
        ctx.restore();
    }
    // Civilian shipping stays below the planet-side action, moving on long,
    // independent courses. No ship in this list can be targeted by a sortie.
    const traffic=[
        // silhouette, crossing time, interval, offset, width, altitude, rise, side
        ['liner',49,57,21,101,623,-38,1],
        ['freighter',56,75,19,78,578,49,-1],
        ['courier',25,31,16,40,657,-30,1],
        ['skiff',32,47,26,54,598,48,-1],
        ['liner',65,82,67,57,566,26,1]
    ];
    function flybys(t) {
        for(const [name,duration,period,offset,width,height,climb,dir] of traffic) {
            const u=(t+offset)%period/duration;
            if(u>=1)continue;
            const x=573+(u-.5)*dir*1660;
            const y=height+(u-.5)*climb;
            const w=width*(.74+.3*u);
            ctx.globalAlpha=gate(u,.02,.11,.89,.98)*.91;
            craft(name,x,y,w,atan2(climb,dir*1660),.06,'#b2d8d9',.53);
            light(x+w*dir*.26,y-3,6.8,3.1,'#ffd5a2',.5+.45*sin(t*2.5+offset));
        }
        ctx.globalAlpha=1;
    }

    // A route is a time sequence of [seconds,x,y,apparent hull width]. Cubic
    // tangents are shared at a waypoint, even when the next leg has a different
    // duration. Start and end points follow the hangar on every frame.
    function waypoint(path,t) {
        let j=0;
        while(j<path.length-2 && t>path[j+1][0])j++;
        const a=path[j],b=path[j+1],before=path[j-1]||a,after=path[j+2]||b;
        const dt=b[0]-a[0],u=clamp((t-a[0])/dt),v=1-u;
        function axis(i) {
            const from=dt*(b[i]-before[i])/(b[0]-before[0]);
            const to=dt*(after[i]-a[i])/(after[0]-a[0]);
            return mix(a[i],b[i],u*u*(3-2*u))+v*u*(v*from-u*to);
        }
        return {x:axis(1),y:axis(2),w:axis(3)};
    }
    const maneuvers={
        escort:[
            [4.2,479,369,30],[7.6,654,374,44],[10.5,805,298,39],[13,971,290,24],
            [14.7,995,337,22],[17,794,459,49],[19.6,541,498,57],[21.6,431,424,39]
        ],
        raid:[
            [4.1,769,275,28],[7.6,611,327,41],[10.5,484,397,36],[12.3,464,449,33],
            [14.8,611,518,45],[17.3,832,458,53],[19.4,1021,372,34],[21.7,1026,262,26]
        ],
        sweep:[
            [3.9,467,385,33],[6.3,533,476,42],[8.7,702,491,52],[12,905,389,35],
            [14,944,373,27],[16.3,783,389,26],[19.4,590,323,44],[22,473,383,31]
        ],
        dive:[
            [4.3,894,326,39],[7.7,768,424,43],[10.1,602,487,50],[12.4,483,429,30],
            [14.2,504,354,31],[16.1,628,276,27],[19,801,275,24],[21.8,877,343,36]
        ],
        patrol:[
            [4.7,478,390,27],[8.2,592,419,31],[12.6,718,522,36],[16.2,564,564,27],
            [20.5,438,430,26]
        ],
        scout:[
            [5.1,813,285,27],[9.3,680,283,34],[14,643,196,27],[17.4,725,165,18],
            [21,800,253,22]
        ]
    };
    const flights=[],bursts=[],shieldHits=[],waves=[];
    function sortie(start,blue,route,lane=0,kind=blue?'lance':'raptor') {
        const pattern=maneuvers[route];
        const ship={start,blue,lane,kind,duration:25.7,points:pattern.map(([t,x,y,w],i)=>
            [t,x+lane*(i%2?22:12),y+lane*31,w*(1-abs(lane)*.205)])};
        flights.push(ship);
        return ship;
    }
    function transport(start,lane) {
        const angle=-1.12+lane*.27;
        const x=planet.x+planet.r*cos(angle),y=planet.y+planet.r*sin(angle);
        flights.push({start,blue:true,lane,kind:'lift',duration:13,descent:true,
            points:[[4,473+lane*30,337+lane*23,46],[7.2,558+lane*38,391+lane*27,44],
                [9.6,x+97,y-15,30],[11.85,x,y,14],[13,x-28,y+35,1]]});
    }
    // Passing patrols give way to a launch, a transport descent, a second
    // encounter over the atmosphere, then recovery of the remaining squadrons.
    const vanguard=sortie(-10,true,'patrol',1,'wing');
    const sentry=sortie(-12,false,'scout',1,'tie');
    function wave(start,second,lanes) {
        for(let j=0;j<lanes.length;j++) {
            const lane=lanes[j];
            const red=sortie(start+j*1.19,false,second?'dive':'raid',lane);
            const blue=sortie(start+.83+j*1.25,true,second?'sweep':'escort',lane);
            for(const [a,b,at] of [[red,blue,5.48],[blue,red,6.42],[red,blue,8.2],[blue,red,10.34],
                                    [blue,red,15.87],[red,blue,17.84],[blue,red,19.1]]) {
                if(j&&((j+round(at*3))%2))continue;
                bursts.push({a,b,time:start+j*1.2+at});
            }
            if(!j) {
                waves.push({red,blue});
                shieldHits.push({time:start+10.8,source:red,angle:second ? -.58 : -.87});
            }
        }
    }
    wave(-.18,false,[0,1,-1]);
    wave(18.9,true,[0,-1]);
    wave(39.4,false,[0,1]);
    wave(62.6,true,[0,1,-1]);
    for(const [time,lane] of [[13.6,-1],[16.3,0],[30,1],[48.3,-1],[52.2,0],[70.6,1]])transport(time,lane);
    sortie(28.7,true,'escort',-1,'wing');
    const scout=sortie(44.3,false,'scout',1,'tie');
    const outrider=sortie(67.1,true,'patrol',1,'wing');


    // Reinforcements enter from beyond the frame. These paths are in scene
    // space. Unlike a launched fighter, they never originate at a hangar.
    function passage(kind,blue,keys) {
        const first=keys[0][0];
        const ship={kind,blue,start:first,edge:true,lane:0,duration:keys[keys.length-1][0]-first,
            points:keys.map(([time,x,y,w])=>[time-first,x,y,w])};
        flights.push(ship);
        return ship;
    }
    function escorts(kind,blue,keys,delay=1) {
        const dir=blue?1:-1;
        return [-1,1].map((side,j)=>passage(kind,blue,keys.map(([time,x,y,w])=>[
            time+j*delay,x-dir*j*32,y+side*15,w*(1-.12*j)])));
    }
    // These two paths start on a moving hull. Sample it again as each
    // silhouette clears the underside so the smaller ships inherit its drift.
    function emerge(parent,start,keys) {
        const pair=[-1,1].map((side,j)=>{
            const t=start+j*1.12;
            function aboard(dt,x,y,w) {
                const p=onHull(pose(parent,t+dt,invader),[x,y]);
                return [t+dt,p.x,p.y,w];
            }
            return passage('tie',false,[
                aboard(0,.055,.08,4),aboard(.5,.066,.145,8.5),aboard(1.12,.13,.254,13),
                ...keys.map(([time,x,y,w])=>[time+j*.92,x+32*j,y+side*16,w*(1-j*.12)])
            ]);
        });
        parent.launches=pair;
        return pair;
    }
    const relief=passage('corvette',true,[[-8,-167,356,102],[0,218,315,138],[9,513,256,141],
        [18,798,66,104],[26,1265,-112,62]]);
    const wedge=passage('destroyer',false,[[-6,1407,216,116],[0,1092,241,166],[9,881,210,170],
        [17,721,225,162],[25,540,225,140]]);
    const escort=escorts('wing',true,[[-4,-177,392,29],[2,355,362,39],[5.8,567,245,33],[8.45,702,345,42],[12,958,385,53],[17,1320,392,26]]);
    const rivals=emerge(wedge,1.1,[[4.8,885,356,23],[8,743,384,37],[14,355,323,23],[19,-132,336,10]]);
    const runner=passage('falcon',true,[[6,-140,426,34],[13,407,402,61],[15,553,360,73],
        [17,729,408,68],[21,1131,255,48],[24,1322,138,25]]);
    const second=passage('corvette',true,[[18,-195,374,105],[24,233,338,147],[31,493,287,158],
        [38,670,284,165],[44,811,266,142]]);
    const hunter=passage('destroyer',false,[[15,1392,170,65],[22,998,222,102],[29,775,230,110],
        [38,454,129,75],[49,-110,53,49]]);
    const interceptors=emerge(hunter,20.45,[[25,957,302,21],[29,839,364,24],[32.15,755,388,27],[35,601,238,19],[38,363,179,23],[41,-122,172,28]]);
    const runnerTwo=passage('falcon',true,[[30,-118,290,60],[37,495,214,82],[40,715,264,58],[45,1331,325,33]]);
    const mid=passage('corvette',true,[[41,-186,316,81],[48,249,281,102],[55,493,218,147],
        [61,834,161,141],[68,1343,95,92]]);
    const third=passage('destroyer',false,[[40,1348,305,108],[49,945,262,156],[58,667,238,154],[65,410,273,123]]);
    const talons=escorts('wing',true,[[43,-159,300,13],[48,407,282,25],[53,854,360,42],[59,1341,456,28]]);
    emerge(third,45,[[49.25,849,409,24],[53,655,463,30],[57,428,354,37],[64,-138,309,17]]);
    const runnerThree=passage('falcon',true,[[58,-129,379,47],[64,398,332,62],[70,893,210,71],[77,1350,123,32]]);
    const rearguard=passage('destroyer',false,[[60,1411,476,128],[69,1031,335,204],[79,796,293,208],[87,547,292,186]]);
    const reserve=emerge(rearguard,67.9,[[72,805,468,24],[76,566,424,25],[82,212,323,17],[86,-165,277,13]]);
    const veteran=passage('corvette',true,[[63,-215,289,83],[71,324,242,141],[78,567,224,154],[85,943,199,101],[92,1370,165,60]]);
    const defenders=escorts('wing',true,[[69,-104,497,25],[76,643,421,49],[81,1013,385,38],[88,1346,331,14]]);
    const screenPair=escorts('tie',false,[[65,1348,156,19],[73,805,203,24],[80,381,332,34],[85,-144,318,13]]);

    for(const [a,b,time] of [
        [relief,sentry,1.18],[wedge,escort[0],3.94],[relief,wedge,5.34],[rivals[1],vanguard,6.12],
        [wedge,relief,8.74],[relief,wedge,8.86],[runner,rivals[1],10.25],[wedge,vanguard,11.66],[relief,wedge,12.28],
        [runner,wedge,13.93],[hunter,relief,20.1],[hunter,second,25.87],[interceptors[0],waves[1].blue,27.54],
        [hunter,second,30.78],[second,hunter,31.02],[runnerTwo,hunter,33.3],[runnerTwo,waves[1].red,39],
        [mid,waves[2].red,46.5],[third,talons[0],48],[talons[0],third,49.8],[third,mid,51.6],
        [mid,third,52.9],[third,mid,54.41],[runnerThree,scout,64],[rearguard,runnerThree,67.9],
        [screenPair[0],runnerThree,68.8],[reserve[0],defenders[0],71.94],[veteran,screenPair[1],73.1],
        [rearguard,veteran,74.1],[veteran,rearguard,74.26],[rearguard,veteran,76.12],[veteran,rearguard,76.28]
    ])bursts.push({a,b,time});

    // Breaks are scheduled on the same clock as each hull's position. The
    // final luminous streak reaches its destination at the instant of breakup.
    const losses=[];
    function loss(target,source,time) {
        target.lost=time;
        losses.push({target,source,time,large:target.kind==='corvette'||target.kind==='destroyer'});
    }
    loss(rivals[0],escort[0],7.92);
    loss(wedge,runner,15.68);
    loss(waves[1].blue,interceptors[1],29.6);
    loss(second,interceptors[1],34.86);
    loss(talons[1],third,51.42);
    loss(third,mid,56.3);
    loss(waves[3].red,outrider,71.93);
    loss(rearguard,veteran,79.2);

    function routeFor(ship,hull) {
        if(ship.edge)return ship.points;
        const [x,y]=hull.bay,s=hull.side;
        const path=[[0,x,y,3.5],[.69,x+6*s,y+8,8.2],[1.85,x+55*s,y+46,17],...ship.points];
        if(!ship.descent)path.push([23.8,x+s*61,y+67,20],[25,x+s*12,y+18,11],[25.7,x,y,3.5]);
        return path;
    }
    function pose(ship,t,hull) {
        const local=t-ship.start;
        if(local<0 || local>ship.duration||t>=ship.lost)return null;
        const path=routeFor(ship,hull);
        const vehicle=waypoint(path,local);
        const prev=waypoint(path,local-.09),next=waypoint(path,local+.09);
        const h=atan2(next.y-prev.y,next.x-prev.x);
        const before=waypoint(path,local-.62),after=waypoint(path,local+.62);
        const turn=atan2(after.y-vehicle.y,after.x-vehicle.x)-atan2(vehicle.y-before.y,vehicle.x-before.x);
        const projected=ship.edge ? 1 : ship.descent ? 1.53 : .95+.18*ramp(local,1.1,4)*ramp(local,24.9,21);
        vehicle.w*=projected;
        vehicle.heading=h;
        const bank=sin(turn),float=.09*sin(1.19*local+ship.lane);
        if(ship.kind==='destroyer') {
            vehicle.w=1.08*vehicle.w+12;
            vehicle.bank=.042*sin(.23*local);
        }else if(ship.kind==='corvette') {
            vehicle.w*=.72;
            vehicle.bank=.38*bank+.06*sin(.55*local);
        }else if(ship.kind==='falcon')vehicle.bank=2.2*bank+.2*sin(1.08*local);
        else if(ship.kind==='tie') {
            vehicle.w*=1.13;
            vehicle.bank=.84*bank+.21*sin(local*1.58);
        }
        else if(ship.kind==='wing')vehicle.bank=1.36*bank+.16*sin(local*.92);
        else vehicle.bank=.71*bank+float;
        vehicle.bank=max(-.91,min(.91,vehicle.bank));
        vehicle.alpha=gate(local,0,.34,ship.duration-(ship.descent?1.24:.38),ship.duration);
        vehicle.ship=ship;
        vehicle.elapsed=local;
        vehicle.path=path;
        vehicle.hull=hull;
        return vehicle;
    }
    function contrail(vehicle) {
        const {elapsed:t,path:h,ship,alpha}=vehicle;
        const {kind}=ship;
        if(kind==='corvette'||kind==='destroyer'||kind==='tie')return;
        const duration=kind==='falcon' ? .44:kind==='wing' ? .28:ship.descent?1.73:.97;
        const ink=kind==='wing'?'#ff576b':ship.blue?frost:ember;
        let last=vehicle;
        for(let j=1;j<=10;j++) {
            const p=waypoint(h,t-duration*j/10),k=1-j/11;
            line(last.x,last.y,p.x,p.y,ink,1.25+vehicle.w*.069*k,k*k*.58*alpha);
            line(last.x,last.y,p.x,p.y,white,.9,k*k*.78*alpha);
            last=p;
        }
    }
    function sortieLight(v) {
        if(v.ship.edge)return 0;
        const t=v.elapsed,dt=v.ship.duration-t;
        return Math.exp(-t*1.8)+(v.ship.descent?0:Math.exp(-dt*1.6));
    }
    function hullLights(v,t) {
        if(!v.ship.launches)return;
        const p=onHull(v,[.055,.106]);
        for(const launch of v.ship.launches){
            const pulse=gate(t-launch.start,-.48,-.04,.42,1);
            light(p.x,p.y,v.w*.095,v.w*.053,'#6ba8ff',pulse);
            light(p.x,p.y,v.w*.083,1.86,white,pulse);
        }
    }
    function squadrons(t,blue,red,patrol) {
        const current=[];
        if(patrol) {
            // After recovery, the upper lane reopens to passing ships as well.
            const visit=t%82;
            if(visit<31) {
                craft('corvette',-128+visit*49,343-visit*2,78+1.08*visit,-.041,.07,frost,.85);
            }else if(visit<56) {
                craft('falcon',1340-(visit-31)*61,256+(visit-31)*4,69,PI-.066,.17,frost,.55);
            }else{
                craft('destroyer',1360-(visit-56)*59,253+(visit-56)*3.6,191,PI-.061,.04,ember,.74);
            }
            const period=34;
            for(const [blueSide,delay,lane] of [[true,0,0],[true,1.5,1],[false,6,0],[false,7.3,-1]]){
                const ship={start:delay,blue:blueSide,lane,duration:25.7,
                    kind:blueSide?(lane?'wing':'lance'):(lane?'tie':'raptor'),
                    points:maneuvers[blueSide?'patrol':'scout'].map(([dt,x,y,w])=>[dt,x,y+20*lane,w])};
                const craftTime=t<delay?t:((t-delay)%period)+delay;
                const v=pose(ship,craftTime,blueSide?blue:red);
                if(v)current.push(v);
            }
        }else {
            for(const ship of flights) {
                const v=pose(ship,t,ship.blue?blue:red);
                if(v)current.push(v);
            }
        }
        // Project by depth, accounting for the much larger escort hulls.
        const depth=v=>v.w/(v.ship.kind==='destroyer'?9:v.ship.kind==='corvette'?4.2:v.ship.descent?1.7:1);
        current.sort((a,b)=>depth(a)-depth(b));
        const bay=side=>current.reduce((p,v)=>v.ship.blue===side?max(p,sortieLight(v)):p,0);
        drawFlagship(patrol?t+storyDuration:t,blue,bay(true));
        drawFlagship(patrol?t+storyDuration:t,red,bay(false));
        current.forEach(contrail);
        for(const v of current) {
            ctx.globalAlpha=v.alpha;
            const fading=v.ship.lost===undefined?0:ramp(t,v.ship.lost-1.8,v.ship.lost);
            const intensity=(v.ship.kind==='destroyer' ? .84:.95)*(1-fading*(.85+.14*sin(27*t)));
            craft(v.ship.kind,v.x,v.y,v.w,v.heading,v.bank,v.hull.ink,intensity);
            hullLights(v,t);
            if(v.ship.descent) {
                const reentry=gate(v.elapsed,9.35,11.5,12.1,13);
                light(v.x,v.y,37,29,gold,reentry);
                light(v.x,v.y,68,1.4,white,reentry);
            }
            ctx.globalAlpha=1;
        }
        if(!patrol) {
            encounter(t,red);
            for(const event of losses)breakup(event,t);
        }
    }
    // Screen choreography. Each beat is [delay, horizontal offset, vertical
    // offset] on the banked drawing, not on its rectangular image bounds.
    const scarlet='#ff293d',green='#36ff65';
    const signatures={
        destroyer:{ink:green,tail:50,weight:2.87,
            beats:[[0,-.12,-.023],[.102,.02,-.042],[.32,-.25,.019],[.43,.23,.034],[.67,-.16,.006]]},
        corvette:{ink:scarlet,tail:34,weight:2.28,
            beats:[[0,.21,-.012],[.066,.19,.045],[.33,-.09,.04],[.4,-.08,.078]]},
        falcon:{ink:'#ff3848',tail:21,weight:1.84,
            beats:[[0,-.083,-.038],[.062,-.083,.031],[.179,-.083,-.038],[.24,-.083,.031]]},
        wing:{ink:scarlet,tail:24,weight:1.82,
            beats:[[0,.33,-.39],[.088,.02,.38],[.175,.36,-.19],[.263,-.083,.14]]},
        tie:{ink:green,tail:19,weight:1.76,
            beats:[[0,.09,-.066],[0,.09,.066],[.19,.09,-.066],[.19,.09,.066]]},
        lance:{ink:frost,tail:21,weight:1.7,beats:[[0,.21,.12],[.16,.21,-.12]]},
        raptor:{ink:ember,tail:29,weight:1.75,beats:[[0,.37,0],[.23,.37,0]]}
    };
    function streak(a,b,p,ink,tail=31,weight=2) {
        if(p<0||p>1)return;
        const len=tail/max(tail*1.9,hypot(b.x-a.x,b.y-a.y));
        const end=clamp(p*(1+len)),start=clamp(p*(1+len)-len);
        const x=mix(a.x,b.x,end),y=mix(a.y,b.y,end),u=mix(a.x,b.x,start),v=mix(a.y,b.y,start);
        line(u,v,x,y,ink,weight*3.3,.19);
        line(u,v,x,y,ink,weight*1.65,.6);
        line(u,v,x,y,ink,weight,1);
        line(u,v,x,y,white,weight*.54,.97);
        light(x,y,weight*5,weight*4,ink,.82);
    }
    const flashes=[];
    const sample=(ship,t)=>pose(ship,t,ship.blue?warden:invader);
    function animatePass(a,b,at,final=false) {
        const style=signatures[a.kind];
        const endBeat=style.beats[style.beats.length-1][0];
        const start=final?at-endBeat-.41:at;
        const from=sample(a,start),to=sample(b,start);
        if(!from||!to)return;
        const dx=to.x-from.x,dy=to.y-from.y,dist=hypot(dx,dy);
        const wide=['destroyer','corvette','falcon'].includes(a.kind);
        if(!final&&(dist<81||(!wide&&cos(from.heading)*dx+sin(from.heading)*dy<.5*dist)))return;
        const span=final ? .41 : min(.61,max(.21,dist/770));
        const broad=b.kind==='destroyer'||b.kind==='corvette';
        style.beats.forEach(([beat,u,r],j)=>{
            const begin=start+beat,finish=begin+span;
            const src=sample(a,begin),dst=sample(b,finish-.0001);
            if(!src||!dst)return;
            const origin=onHull(src,[u,r]);
            const last=j===style.beats.length-1;
            const mark=broad?[.22*cos(j*1.9+at),.035*sin(j*2.8)]:[0,0];
            const end=onHull(dst,mark);
            if(a.kind==='tie'){
                // Keep the twin flashes separate in the small reader viewport.
                const lift=(j%2?1:-1)*2.4;
                origin.y+=lift*.52;
                end.y+=lift;
            }else if(!last&&!broad) {
                end.x+=sin(j+at)*9;
                end.y+=j%2?12:-12;
            }
            flashes.push({begin,finish,origin,end,style,a,b,offset:[u,r],mark,
                glint:(!final&&last)||(broad&&j===1)});
        });
    }
    for(const {a,b,time} of bursts)animatePass(a,b,time);
    for(const {source,target,time} of losses)animatePass(source,target,time,true);
    // Animate departure on the moving hull, travel in world space, and the
    // reflection at the other end back in hull space. Seeking is deterministic.
    function playPasses(t) {
        for(const {begin,finish,origin,end,style,a,b,offset,mark,glint} of flashes) {
            if(t<begin||t>finish+.62)continue;
            const {ink,tail,weight}=style;
            if(t<begin+.116) {
                const v=sample(a,t);
                if(v) {
                    const p=onHull(v,offset),pulse=1-ramp(t,begin,begin+.116);
                    light(p.x,p.y,10*weight,7*weight,ink,pulse);
                    light(p.x,p.y,3*weight,3*weight,white,pulse);
                }
            }
            if(t<finish)streak(origin,end,(t-begin)/(finish-begin),ink,tail,weight);
            else if(glint) {
                const v=sample(b,t);
                if(!v)continue;
                const p=onHull(v,mark);
                spark(p.x,p.y,t-finish,.49+v.w*.0017,ink);
            }
        }
    }
    function spark(x,y,dt,scale,ink) {
        if(dt<0||dt>.68)return;
        const alpha=1-ramp(dt,0,.62);
        light(x,y,57*scale,45*scale,ink,alpha);
        light(x,y,99*scale,2.3,white,alpha);
        light(x,y,24*scale,24*scale,white,alpha);
        for(let j=1;j<=12;j++) {
            const a=j*2.39996;
            const d=(1-Math.exp(-dt*4))*scale*(11+39*abs(sin(j)));
            const dx=d*cos(a),dy=d*sin(a);
            line(x+dx*.83,y+dy*.83,x+dx,y+dy,gold,1.4,alpha);
        }
    }
    // Fragments are clipped from the hull that was on screen. Inherit the
    // velocity and bank at contact, then tumble around independent centers.
    function fragments(v,age,large) {
        const n=large?9:5;
        const f=age/(large?4.8:1.95);
        const w=v.w;
        ctx.save();
        ctx.rotate(v.heading);
        ctx.globalAlpha*=1-ramp(f,.035,1);
        const cut=(i,edge)=>w*((i+.23*sin(2.1*i+edge*4.25)+.19*sin(i*5.41)+.12*edge*cos(i*3))/n-.5);
        for(let i=0;i<n;i++) {
            const pivot=w*((i+.5)/n-.5);
            const dx=pivot*(.27+.33*abs(cos(4*i)));
            const dy=(11+19*abs(sin(7*i)))*cos(i*3.62);
            ctx.save();
            ctx.translate(pivot+dx*age,dy*age);
            ctx.rotate(age*(.35+.88*abs(cos(i*2.77)))*sin(5*i+1.7));
            ctx.translate(-pivot,0);
            ctx.beginPath();
            for(let j=-6;j<=6;j++)ctx.lineTo(cut(i,j),w*j*.082);
            for(let j=6;j>=-6;j--)ctx.lineTo(cut(i+1,j),w*j*.082);
            ctx.closePath();
            ctx.clip();
            hullArt(v.ship.kind,w,v.heading,v.bank);
            ctx.restore();
        }
        ctx.restore();
    }
    function plume(x,y,radius,u,angle,power=1) {
        if(!sprites.plasma||u<0||u>=1)return;
        const frame=min(35,Math.floor(36*u));
        ctx.save();ctx.translate(x,y);ctx.rotate(angle);
        ctx.globalAlpha*=power;
        ctx.globalCompositeOperation='lighter';
        ctx.drawImage(sprites.plasma,frame%6*160,Math.floor(frame/6)*160,160,160,
            -radius,-radius,2*radius,2*radius);
        ctx.restore();
    }
    function breakup({target,time,large},t) {
        const age=t-time;
        const duration=large?4.8:1.95;
        if(age>duration||age<(large?-2.28:0))return;
        if(age<0) {
            // A large silhouette stays in flight as separate sections go dark.
            const v=sample(target,t);
            for(let j=0;j<3;j++) {
                const u=age+2.28-j*.78;
                if(u<0)continue;
                const p=onHull(v,[.21-.23*j,.028*cos(3*j)]);
                const radius=v.w*(.132+.024*j);
                light(p.x,p.y,radius,radius*.77,'#ff762c',.58+.27*sin(u*19));
                plume(p.x,p.y,radius,u*.77,10*j+time,.94);
            }
            return;
        }
        const v=sample(target,time-.001);
        const prev=waypoint(v.path,v.elapsed-.1);
        const x=v.x+age*10*(v.x-prev.x),y=v.y+age*10*(v.y-prev.y);
        const k=large ? v.w/166 : .43;
        const u=age/(large?1.74:.84);
        ctx.save();ctx.translate(x,y);
        fragments(v,age,large);
        if(u<1.65) {
            const hot=1-ramp(u,0,.69);
            light(0,0,202*k,110*k,'#ff762e',hot*.97);
            const count=large?57:21;
            for(let i=1;i<=count;i++) {
                const a=i*2.39996+time;
                const speed=(.6+.4*sin(i*51.32))*k;
                const d=speed*(13+210*u);
                const dx=cos(a),dy=sin(a)*.8;
                const alpha=1-ramp(u,.06,.41+1.14*abs(sin(i*4.32)));
                const tail=k*10*(1-ramp(u,0,1));
                line((d-tail)*dx,(d-tail)*dy,d*dx,d*dy,i%3?gold:ember,1.25,alpha);
                if(i%4===0)light(d*dx,d*dy,k*12,k*10,ember,alpha*.73);
            }
            plume(0,0,109*k,u,time,.93);
            if(large) {
                for(let i=1;i<=4;i++) {
                    const a=v.heading+i*PI+.59*cos(i*5+time);
                    const d=(.14+.18*u)*v.w*(1+sin(2*i)*.37);
                    plume(d*cos(a),d*sin(a),k*(47+16*sin(i+time)),(u-.119*i)*1.62,i*3.7,.65);
                }
            }
            const flash=1-ramp(u,0,.22);
            light(0,0,67*k,44*k,'#fff2c4',flash);
            light(0,0,199*k,2.8,white,flash);
        }
        ctx.restore();
    }
    function encounter(t,red) {
        playPasses(t);
        if(!on('planets'))return;
        for(const {time,source,angle} of shieldHits) {
            if(t>=source.lost)continue;
            const dt=t-time;
            if(dt<0||dt>2.75)continue;
            const r=planet.r+37;
            const point={x:planet.x+r*cos(angle),y:planet.y+r*sin(angle)};
            const from=waypoint(routeFor(source,red),time-source.start);
            streak(from,point,dt/.66,ember);
            const age=dt-.66;
            if(age<0)continue;
            spark(point.x,point.y,age,1.45,gold);
            const size=.12+.65*ramp(age,0,1.43);
            ctx.save();ctx.translate(planet.x,planet.y);
            for(let j=-17;j<=17;j++){
                const a=angle+j*size/17;
                const alpha=(1-abs(j)/18)*gate(age,0,.12,.32,1.94);
                const radius=r-1.8*sin(age*7+j*.31);
                line(radius*cos(a),radius*sin(a),radius*cos(a+.06*size),radius*sin(a+.06*size),frost,4,alpha*.31);
                line(radius*cos(a),radius*sin(a),radius*cos(a+.06*size),radius*sin(a+.06*size),white,1.08,alpha);
            }
            ctx.restore();
        }
    }
    let scale=1,ox=0,oy=0;
    function resize() {
        const w=scene.clientWidth,h=scene.clientHeight;
        if(!w||!h)return;
        const vertical=matchMedia('(max-width:760px)').matches;
        const unit=min(w/(vertical?1220:2110),h/715);
        const left=600-w*(vertical ? .5 : .717)/unit,top=360-h/(2*unit);
        sky.setAttribute('viewBox',[left,top,w/unit,h/unit].join(' '));
        // Cap the backing surface on large high-DPI monitors.
        const dpr=min(2,window.devicePixelRatio||1,2860/w);
        if(canvas.width!==round(w*dpr)||canvas.height!==round(h*dpr)){
            canvas.width=round(w*dpr);canvas.height=round(h*dpr);
            ctx.imageSmoothingQuality='low';
        }
        scale=unit*dpr;ox=-left*scale;oy=-top*scale;
    }
    let ready=false;
    // Playback belongs to the reader, outside the inert, decorative SVG.
    const controls=document.createElement('div');
    controls.className='orbit-controls';
    controls.setAttribute('role','group');
    controls.setAttribute('aria-label','Star Wars animation');
    function control(name,label,icon) {
        const button=document.createElement('button');
        button.type='button';
        button.className='orbit-'+name;
        button.setAttribute('aria-label',label);
        button.title=label;
        button.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg>`;
        controls.append(button);
        return button;
    }
    const play=control('play','Pause animation','<path class="port-pause" d="M8 5v14m8-14v14"/><path class="port-play" d="M7 4l13 8-13 8Z"/>');
    const skip=control('skip','Skip to patrols','<path d="M5 5l10 7-10 7Zm14 0v14"/>');
    const replay=control('replay','Restart Star Wars story','<path d="M4 4v6h6M4 10a8 8 0 1 1 1.2 7"/>');
    scene.parentNode.append(controls);
    const query=new URLSearchParams(location.search);
    const startAtPort=query.get('scene')==='traffic';
    let expedition=root.classList.contains('fx-expedition');
    let paused=reduce.matches;
    let playhead=startAtPort && expedition ? storyDuration+2 : initialTime();
    let frame=0,last=0;
    function initialTime() {
        return paused ? (expedition ? 24.48 : 2) : 0;
    }
    function paint(time) {
        const t=expedition ? time : storyDuration+time;
        const phase=t>=storyDuration?'traffic':'story';
        if(scene.dataset.phase!==phase) {
            scene.dataset.phase=phase;
            if (phase==='traffic' && document.activeElement===skip)replay.focus({preventScroll:true});
            skip.hidden=phase==='traffic';
        }
        if(!ready)return;
        ctx.setTransform(1,0,0,1,0,0);
        ctx.clearRect(0,0,canvas.width,canvas.height);
        ctx.setTransform(scale,0,0,scale,ox,oy);
        ctx.lineCap='round';
        skyLights(t);
        if(on('airTraffic'))flybys(t);
        if(on('asteroids'))debris(t);
        const patrol=phase==='traffic';
        if(!patrol||on('airTraffic')){
            squadrons(patrol?t-storyDuration:t,warden,invader,patrol);
        }
        if(on('watch'))sentries(t);
    }
    const observer=new ResizeObserver(()=>{
        if(scene.clientWidth) {
            resize();
            paint(playhead);
        }
    });
    observer.observe(scene);
    function loop(now) {
        if(last)playhead+=(now-last)/1000;
        last=now;
        paint(playhead);
        frame=requestAnimationFrame(loop);
    }
    function sync() {
        const active=root.dataset.writeupTheme==='starwars' && root.classList.contains('reader-has-scenery');
        const hidden=document.hidden||scene.parentNode.classList.contains('scenery-offscreen');
        if (active) {
            if(expedition!==root.classList.contains('fx-expedition')){
                expedition=!expedition;
                playhead=initialTime();
                last=0;
            }
            controls.classList.toggle('is-paused',paused);
            play.title=paused?'Play animation':'Pause animation';
            play.setAttribute('aria-label',play.title);
            replay.hidden=!expedition;
            resize();
            paint(playhead);
        }
        if(ready&&active&&!hidden&&!paused&&(expedition||['starfield','planets','airTraffic','asteroids','watch'].some(on))) {
            if(!frame)frame=requestAnimationFrame(loop);
        } else {
            cancelAnimationFrame(frame);
            frame=last=0;
        }
    }
    play.addEventListener('click',()=>{
        paused=!paused;
        sync();
    });
    skip.addEventListener('click',()=>{
        playhead=storyDuration+2;
        last=0;
        sync();
    });
    replay.addEventListener('click',()=>{
        playhead=last=0;
        paused=false;
        sync();
    });
    const watch=new MutationObserver(sync);
    watch.observe(root,{attributes:true,attributeFilter:['class','data-writeup-theme']});
    watch.observe(scene.parentNode,{attributes:true,attributeFilter:['class']});
    document.addEventListener('visibilitychange',sync);
    reduce.addEventListener('change',()=>{
        paused=reduce.matches;
        sync();
    });
    sync();
    readyArtwork.then(()=>{
        ready=true;
        scene.dataset.loaded='true';
        sync();
    });
})();
