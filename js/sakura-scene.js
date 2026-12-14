/* Evening on Lake Kawaguchi. All motion uses seconds in a 1280 × 720 view. */
(() => {
    'use strict';
    const scene=document.querySelector('[data-scene="sakura"]');
    if (!scene || scene.firstElementChild) return;
    const root=document.documentElement;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const assets=new URL('../Assets/sakura/evening/',document.currentScript.src);
    const {cos,sin,PI,min,max,round,sqrt,abs}=Math;
    const tau=2*PI,mod=(x,d)=>((x%d)+d)%d;
    const enabled=id=>root.classList.contains('fx-'+id);
    scene.innerHTML='<div class="hanami-view"><canvas></canvas></div>';
    const view=scene.firstElementChild,canvas=view.firstElementChild,ctx=canvas.getContext('2d');
    if(!ctx)return;

    // Render the detailed SVGs once, so the individual flowers and roof tiles
    // don't need to be repainted at every frame or during a window resize.
    const art={};
    async function prepare(name,w,h) {
        const img=new Image();
        img.src=new URL(name+'.svg',assets).href;
        await img.decode();
        const c=document.createElement('canvas');
        c.width=w; c.height=h;
        c.getContext('2d').drawImage(img,0,0,w,h);
        art[name]=c;
    }
    const pieces=Promise.allSettled([
        prepare('shrine',1240,840),prepare('canopy',1920,1080),prepare('paper',192,192)
    ]);
    let seed=51428;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
    const ink='#211621';
    function path(d,c,width=0) {
        const p=new Path2D(d);
        if (width) {ctx.lineWidth=width;ctx.strokeStyle=c;ctx.stroke(p);}
        else {ctx.fillStyle=c;ctx.fill(p);}
    }
    function oval(x,y,w,h,c,rot=0) {
        ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,w,h,rot,0,tau);ctx.fill();
    }
    function halo(x,y,r,power) {
        const glow=ctx.createRadialGradient(x,y,0,x,y,r);
        glow.addColorStop(0,'#fff4ae');glow.addColorStop(.12,'#ffb960ae');glow.addColorStop(1,'#ff601400');
        ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha*=power;
        oval(x,y,r,r,glow);ctx.restore();
    }
    function ripple(x,y,r,opacity){
        if(opacity<=0)return;
        ctx.save();ctx.globalAlpha*=opacity;
        ctx.strokeStyle='#ffcfb7';ctx.lineWidth=.9;
        ctx.beginPath();ctx.ellipse(x,y,r,.19*r,0,-.3,2.78);
        ctx.moveTo(x-.81*r,y);ctx.ellipse(x,y,r*.81,.14*r,0,PI,5.95);ctx.stroke();
        ctx.restore();
    }
    const sparks=list(162,(_,i)=>({
        x:i<88?743+(rand()-.5)*144:rand()*1280, y:446+rand()*241,
        w:rand()*18+1, phase:rand()*tau,rate:.7+rand()*2.9
    }));
    function water(t) {
        ctx.save();ctx.globalCompositeOperation='lighter';
        for(const s of sparks) {
            const a=.5+.5*cos(s.phase+t*s.rate);
            ctx.globalAlpha=a*a*.65;
            oval(s.x+sin(t+s.phase)*9,s.y+cos(t*.76+s.phase)*1.6,s.w*(.07+.39*a),.78,'#ffb15e');
        }
        ctx.restore();
    }
    function reflectLight(x,y,length,t,power=1) {
        ctx.save();ctx.globalCompositeOperation='lighter';
        for(let i=0;i<18;i++){
            const a=i/18,r=t*2+i*4.8+x;
            ctx.globalAlpha=power*(1-a)*(.34+.22*sin(r));
            oval(x+(2+a*6)*cos(r*.6),y+length*a+.8*sin(r),1.4+4*(1+sin(r)),.95,'#ff9b59');
        }
        ctx.restore();
    }
    function island(t,lake){
        if(!art.shrine)return;
        const dock=486;
        if(lake) {
            ctx.save();
            ctx.translate(0,dock);ctx.scale(1,-1);
            // Break up the reflected shoreline into irregular bands of water.
            for(let i=0;i<55;i++){
                const u=i/55,y=u*(60+u*116),dy=1.15+4.25*u;
                const shift=(2+u*13)*(sin(i*3.7+t*1.57)+sin(i*7.8+t*.59));
                ctx.globalAlpha=.61*(1-u);
                ctx.drawImage(art.shrine,0,780-(y+dy)*3,1240,dy*3,724+shift,y,558,dy+.25);
            }
            ctx.restore();
            for(const [x,len] of [[831,46],[880,63],[936,36],[1005,45],[1055,107],[1135,53],[1219,48]]) {
                reflectLight(x,dock+1,len,t,.68);
            }
        }
        ctx.drawImage(art.shrine,724,135,558,378);
        for(let i=0;i<5;i++)halo(1056,456-i*38,22-i*2,.19+sin(t*2+i)*.046);
        halo(880,426,13,.35+.07*sin(3*t));
    }
    function procession(t) {
        // The leader alternates a few downstrokes with a gliding phase.
        for(let i=0;i<7;i++) {
            const phase=t*.56+i*.71;
            const x=1400-mod(870+27*t-(i+1)*48,1810);
            const y=165+sin(phase)*6+sin(1.8+x*.004)*24+(i%2?1:-1)*i*8;
            const beat=sin(t*4.3+i*.61)*min(1,max(0,1+1.6*sin(phase*.6)));
            ctx.save();ctx.translate(x,y);ctx.scale(.61-i*.038,.61-i*.038);
            ctx.globalAlpha=.9;
            path('M-30 -3L-22 -5Q-11 -4 -6 -2L7 -3L17 0L31 2L14 2Q-1 6 -9 0L-21 -2Z',ink);
            for(const s of [-1,1]){
                const a=beat*10+s*4,b=25*beat+s*9-3;
                path(`M-6 1Q-2 ${a} 6 ${a}L22 ${b}L19 ${b+4}L11 ${a+3}L2 ${a+5}L6 2Z`,s===1?ink:'#46323d');
            }
            ctx.restore();
        }
    }
    function skiff(t,lake){
        // One pass in the foreground, a smaller return passage at the far bank.
        const p=mod(t+47,170),near=p<85;
        const x=near?1430-18*p:(p-85)*18-100;
        const y=(near?562:464)+7*sin(t*.093)+1.3*sin(t*1.86);
        const k=near?.9:.43,dir=near?1:-1;
        ctx.save();ctx.translate(x,y);ctx.scale(k*dir,k);
        if(lake) {
            for(let i=0;i<7;i++){
                const u=mod(t*.21+i/7,1);
                ripple(72+u*107,1+u*4,5+u*62,.46*(1-u));
            }
            oval(0,3,86,4.7,'#2f163459');
            for(let i=0;i<12;i++){
                ctx.globalAlpha=.63-i*.05;
                oval(sin(t*2+i*2)*6,3+i*2.4,72-i*4,.96,ink);
            }
            ctx.globalAlpha=1;
            reflectLight(-50,2,70,t,1);
        }
        ctx.rotate(.012*sin(t*1.86));
        // A sculling oar pivots at the gunwale. The shoulders follow the handle.
        const stroke=sin(t*1.9),hand=-20*stroke;
        ctx.save();ctx.translate(38,-10);ctx.rotate(.15*stroke);
        path('M-8 0L-7 -12L-2 -25L4 -26L10 -10L15 -3Z',ink);
        oval(1,-29,5,7,ink);
        path('M-13 -31L0 -40L15 -32L5 -30Z','#371f29');
        path('M-12 -31L0 -40L11 -33','#d77b55',1);
        ctx.restore();
        path(`M32 -31L${26+hand*.3} -21L${42+hand*.24} -24`,ink,5);
        path(`M${42+hand*.24} -24L${101-hand} 9`,ink,2.3);
        path(`M${89-hand*.72} 1L${107-hand} 10`,'#34202a',4);
        if(lake)ripple(101-hand,9,13+6*sin(t*1.9),.43);
        path('M-88 -21Q-24 -7 83 -16L67 0Q-11 3 -64 -1Z',ink);
        path('M-88 -21Q-24 -7 83 -16','#ffb477',1.35);
        path('M-70 -12Q-10 -6 64 -10','#894936',1.1);
        path('M-51 -12V-48L-45 -51',ink,2);
        oval(-47,-36,5.4,8.4,'#ffb242');halo(-47,-36,34,.91+.08*sin(t*4));
        path('M-54 -44H-40M-53 -28H-41',ink,2);
        ctx.restore();
    }
    function shoal(t,lake){
        // Body curvature travels from the shoulders to the caudal fin.
        for(let i=0;i<5;i++) {
            const u=t*(.105+i*.004)+i*1.37;
            const x=576+225*cos(u)+i*19,y=622+38*sin(u)+i*7;
            const swim=t*(3+i*.13)+i*2;
            const tip=sin(swim-2)*11,hip=sin(swim-1)*3;
            ctx.save();ctx.translate(x,y);
            ctx.scale(.8-.042*i,.5-.025*i);
            ctx.rotate(Math.atan2(60*cos(u),-225*sin(u)));
            ctx.globalAlpha=.42+.13*cos(u);
            const shade=i%2?'#ed8b59':'#ffd9b3';
            path(`M-18 ${hip}Q-36 ${tip-1} -45 ${tip-9}Q-43 ${tip+1} -31 ${tip+1}L-47 ${tip+10}Q-30 ${tip+7} -18 ${hip+3}Z`,shade);
            path(`M-26 ${hip}Q-8 -8 1 -8Q24 -11 26 0C24 11 8 12 -5 8Z`,shade);
            path('M10 0Q7 -14 -4 -16L-1 -5M7 2Q4 17 -6 17L-2 6',shade);
            oval(13,-1,7,6,'#b63721');oval(-5,-3,5,3.4,'#bf3022');oval(0,6,4,3,'#bf3022');
            ctx.restore();
            if (lake)ripple(x,y+2,10+6*sin(u*4),max(0,cos(u*4))*.31);
        }
    }
    function lamp(x,drop,k,t) {
        if(!art.paper)return;
        ctx.save();ctx.translate(x,-5);
        const theta=.052*sin(t*1.24+x)+.012*cos(2*t);
        ctx.rotate(theta);
        path('M0 0V'+drop,'#321e2a',2);
        ctx.translate(0,drop);ctx.scale(k,k);
        ctx.drawImage(art.paper,-96,-96);
        halo(0,-4,63,.25+.08*sin(t*2.5+x));
        ctx.restore();
    }
    const blossoms=list(76,()=>({
        x:rand()*1380-30,y:440+rand()*258,k:.24+rand()**2*.91,
        period:13+rand()*22,phase:rand(),spin:rand()*16,
        shade:['#ffe1cf','#f895a1','#d35170','#ffb8ba'][Math.floor(rand()*4)]
    }));
    function drift(t,lake) {
        for (const b of blossoms){
            const u=mod(t/b.period+b.phase,1),a=b.spin+min(u,.87)*18;
            const fall=min(u/.87,1),wet=fall===1;
            const windTime=t-max(0,u-.87)*b.period;
            const x=b.x-192*fall+39*sin(a)+sin(windTime*.83)*11-(t-windTime)*2;
            const y=(b.y+42)*fall-42+(wet?0:7*sin(a*2));
            if(x>1288||x<-8||y<-10)continue;
            if(wet && lake && x<1010) {
                const f=(u-.87)/.13;
                ripple(x,y,2+f*22,(1-f)*.5);
            }
            ctx.save();ctx.translate(x,y);
            ctx.globalAlpha=min(.94,(1-u)*6)*(.52+.4*b.k);
            ctx.rotate(wet?.09:sin(a)*1.19+.43*sin(t*2+b.spin));
            ctx.scale(b.k,b.k*(wet?.25:cos(1.67*a)));
            path('M-7 0Q-3 -6 6 -4L5 -1L8 -1Q5 5 -7 0Z',b.shade);
            ctx.restore();
        }
    }

    // The motion controls sit outside the inert scenery. A single clock also
    // lets us suspend the entire animation while reading below the header.
    const controls=document.createElement('div');
    controls.className='hanami-controls';
    controls.setAttribute('role','group');controls.setAttribute('aria-label','Sakura animation');
    function button(label,icon) {
        const el=document.createElement('button');
        el.type='button';el.title=label;el.setAttribute('aria-label',label);
        el.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+icon+'</svg>';
        controls.append(el);return el;
    }
    const play=button('Pause animation','<path class="hanami-pause" d="M8 5v14m8-14v14"/><path class="hanami-resume" d="M7 4l13 8-13 8Z"/>');
    const replay=button('Restart animation','<path d="M4 4v6h6M4 10a8 8 0 1 1 1.2 7"/>');
    scene.parentElement.append(controls);
    let clock=0;
    let frame=0,last=0,scale=1,offsetY=0;
    let paused=reduced.matches,ready=false;
    function size() {
        const w=view.clientWidth,h=view.clientHeight;
        if(!w||!h)return;
        const dpr=min(window.devicePixelRatio||1,2,2220/w);
        if(canvas.width!==round(w*dpr)||canvas.height!==round(h*dpr)) {
            canvas.width=round(w*dpr);canvas.height=round(h*dpr);
        }
        scale=canvas.width/1280;
        offsetY=(canvas.height-720*scale)/2;
    }
    function paint(t) {
        ctx.setTransform(1,0,0,1,0,0);
        ctx.clearRect(0,0,canvas.width,canvas.height);
        ctx.setTransform(scale,0,0,scale,0,offsetY);
        ctx.lineCap='round';ctx.lineJoin='round';
        const lake=enabled('lake'),boat=enabled('boat'),far=mod(t+47,170)>=85;
        if(lake)water(t);
        if(enabled('cranes'))procession(t);
        if(boat && far)skiff(t,lake);
        if(enabled('shrine'))island(t,lake);
        if(boat && !far)skiff(t,lake);
        if(enabled('koi'))shoal(t,lake);
        if(enabled('lanterns')){
            lamp(303,225,.84,t);
            lamp(216,302,1.14,t);
            lamp(1194,314,.91,t);
        }
        if(enabled('blossoms') && art.canopy){
            ctx.drawImage(art.canopy,0,-42,1280,762);
        }
        if(enabled('petals'))drift(t,lake);
    }
    function loop(now) {
        if(last)clock+=(now-last)/1000;
        last=now;
        paint(clock);
        frame=requestAnimationFrame(loop);
    }
    function sync() {
        const active=root.dataset.writeupTheme==='sakura'&&root.classList.contains('reader-has-scenery');
        const running=active&&!document.hidden&&!scene.parentElement.classList.contains('scenery-offscreen');
        const motion=['lake','petals','lanterns','koi','cranes','boat','shrine'].some(enabled);
        controls.hidden=!motion;
        controls.classList.toggle('is-paused',paused);
        play.title=paused?'Play animation':'Pause animation';play.setAttribute('aria-label',play.title);
        if(ready&&running) {size();paint(clock);}
        if(ready&&running&&motion&&!paused) {
            if(!frame)frame=requestAnimationFrame(loop);
        } else {
            cancelAnimationFrame(frame);frame=last=0;
        }
    }
    play.addEventListener('click',()=>{paused=!paused;sync();});
    replay.addEventListener('click',()=>{clock=last=0;paused=false;sync();});
    const resize=new ResizeObserver(sync);resize.observe(view);
    const changes=new MutationObserver(sync);
    changes.observe(root,{attributes:true,attributeFilter:['class','data-writeup-theme']});
    changes.observe(scene.parentElement,{attributes:true,attributeFilter:['class']});
    document.addEventListener('visibilitychange',sync);
    reduced.addEventListener('change',()=>{paused=reduced.matches;sync();});
    sync();
    pieces.then(states=>{
        states.forEach(r=>{if(r.status==='rejected')console.warn('Sakura artwork unavailable',r.reason);});
        ready=true;scene.dataset.loaded='true';sync();
    });
})();
