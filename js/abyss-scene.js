/* Abyss. The ocean is a fixed photographic plate. All creatures and illumination
   are drawn in a separate 1280 × 720 water column, in seconds of dive time. */
(() => {
    'use strict';
    const scene=document.querySelector('[data-scene="abyss"]');
    if(!scene || scene.firstElementChild)return;
    const root=document.documentElement;
    const art=new URL('../Assets/abyss/trench/',document.currentScript.src);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const {sin,cos,min,max,round,abs,pow,sqrt,hypot,exp,PI,atan2}=Math;
    const tau=PI*2,period=112;
    const clamp=x=>max(0,min(1,x));
    const mix=(a,b,f)=>a+(b-a)*f;
    const smooth=(a,b,x)=>{const v=clamp((x-a)/(b-a));return v*v*(3-2*v);};
    const gate=(v,a,b,c,d)=>smooth(a,b,v)*smooth(d,c,v);
    const mod=(x,d)=>((x%d)+d)%d;
    const enabled=k=>root.classList.contains('fx-'+k);
    let seed=341519;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const list=(n,make)=>Array.from({length:n},(_,i)=>make(i));
    const layer=(w,h)=>{
        const c=document.createElement('canvas'); c.width=w;c.height=h;return c;
    };
    scene.innerHTML='<div class="hadal-view"><div class="hadal-floor"></div><canvas></canvas></div>';
    const view=scene.firstElementChild;
    const canvas=view.lastElementChild,ctx=canvas.getContext('2d');
    if(!ctx)return;
    const boats={};
    async function loadBoat(name,w,h) {
        const img=new Image();
        img.src=new URL(name+'.svg',art).href;
        await img.decode();
        const full=layer(w,h);
        const pen=full.getContext('2d');
        pen.drawImage(img,0,0,w,h);
        pen.globalCompositeOperation='source-atop';
        const wash=pen.createLinearGradient(0,0,0,h);
        wash.addColorStop(0,'#7af1ff26');wash.addColorStop(.48,'#002a4024');wash.addColorStop(1,'#0014238e');
        pen.fillStyle=wash;pen.fillRect(0,0,w,h);
        const levels=[full];
        let c=full;
        while(c.width>100) {
            const small=layer(round(c.width/2),round(c.height/2));
            small.getContext('2d').drawImage(c,0,0,small.width,small.height);
            levels.push(small);c=small;
        }
        boats[name]=levels;
    }
    const readyBoats=Promise.allSettled([loadBoat('surveyor',960,408),loadBoat('pelagos',700,180)]);
    const halos=new Map();
    function glow(x,y,rx,ry,color,power) {
        if(power<.002||rx<=0||ry<=0)return;
        if(!halos.has(color)){
            const dot=layer(96,96),p=dot.getContext('2d');
            const gradient=p.createRadialGradient(48,48,0,48,48,48);
            for(const [r,o] of [[0,'ff'],[.08,'cc'],[.21,'6c'],[.49,'22'],[1,'00']])gradient.addColorStop(r,color+o);
            p.fillStyle=gradient;p.fillRect(0,0,96,96);halos.set(color,dot);
        }
        ctx.save(); ctx.globalCompositeOperation='lighter';
        ctx.globalAlpha*=clamp(power);
        ctx.drawImage(halos.get(color),x-rx,y-ry,2*rx,2*ry);
        ctx.restore();
    }
    function stroke(ink,width) {ctx.strokeStyle=ink;ctx.lineWidth=width;ctx.stroke();}
    function fill(ink){ctx.fillStyle=ink;ctx.fill();}
    function ellipse(x,y,rx,ry,ink,a=0) {
        ctx.beginPath();ctx.ellipse(x,y,rx,ry,a,0,tau);fill(ink);
    }

    // A progressively softer edge and attenuated core give each searchlight
    // volume. Construct its scattering field once, without per-frame filters.
    function makeBeam() {
        const c=layer(512,240),p=c.getContext('2d'),buf=p.createImageData(512,240);
        for(let j=0,k=0;j<240;j++)for(let i=0;i<512;i++,k+=4) {
            const u=i/512,h=(j-120)/120;
            const r=abs(h)/(.027+.715*u);
            const scatter=exp(-r*r*1.9),core=exp(-r*r*r*r*3.6);
            const a=(scatter*.62+core*.38)*exp(-2.45*u)*smooth(1,.55,u);
            buf.data[k]=104+114*exp(-u*5);
            buf.data[k+1]=203+44*(1-u);
            buf.data[k+2]=255;
            buf.data[k+3]=round(236*a*(.986+.014*sin(r*37)));
        }
        p.putImageData(buf,0,0);return c;
    }
    const beam=makeBeam();
    const lightBlue='#88e1ff',ice='#efffff',aqua='#50eceb',amber='#ffab54';
    function cone(x,y,angle,length,spread,strength) {
        ctx.save();ctx.translate(x,y);ctx.rotate(angle);
        ctx.globalCompositeOperation='lighter';ctx.globalAlpha*=strength;
        const half=length*spread;
        ctx.drawImage(beam,0,-half,length,2*half);ctx.restore();
    }
    function shaft(t) {
        ctx.save();ctx.globalCompositeOperation='lighter';
        for(let i=0;i<8;i++) {
            const x=107+i*59+29*sin(i*3.4+t*.057);
            const slope=138+i*13+24*cos(t*.07+i);
            const width=22+28*sin(4.9*i)**2;
            const band=ctx.createLinearGradient(0,0,0,394+66*cos(i+1.3));
            band.addColorStop(0,'#71ced7');band.addColorStop(1,'#59b6dd00');
            ctx.globalAlpha=.025+.018*sin(.16*t+3*i);
            ctx.beginPath();ctx.moveTo(x,-1);ctx.lineTo(x+width,-1);
            ctx.lineTo(x+slope+width*2.2,485);ctx.lineTo(x+slope-54,485);fill(band);
        }
        ctx.restore();
    }
    // Positions, pitch and lamp angle share the same continuous spline clock.
    function course(path,t) {
        let i=0;
        while(i<path.length-2&&path[i+1][0]<t)i++;
        const a=path[i],b=path[i+1],prev=path[i-1]||a,next=path[i+2]||b;
        const dt=b[0]-a[0],u=clamp((t-a[0])/dt),v=1-u;
        return a.slice(1).map((x,k)=>{
            const j=k+1,d1=dt*(b[j]-prev[j])/(b[0]-prev[0]),d2=dt*(next[j]-a[j])/(next[0]-a[0]);
            return mix(x,b[j],u*u*(3-2*u))+u*v*(v*d1-u*d2);
        });
    }
    // Time, center x and y, apparent length, hull pitch, forward lamp pitch.
    const survey=[
        [-14,228,478,274,-.14,-.15],[0,417,413,339,.032,.09],
        [10,492,422,332,.045,-.19],[18,530,443,325,-.056,-.4],
        [28,558,478,302,.078,-.28],[39,650,479,299,.14,.26],
        [51,797,478,312,.028,.41],[59,928,410,351,-.25,.29],
        [72,1488,249,400,-.135,.03],[77,1700,225,398,-.11,.02]
    ];
    const returnPath=[
        [72,-474,562,136,-.06,-.17],[83,-135,556,176,-.055,-.23],
        [98,228,478,274,-.14,-.15],[112,417,413,339,.032,.09],[122,492,422,332,.045,-.19]
    ];
    const scout=[
        [-24,1800,206,109,.06,.19],[-12,1310,253,128,.04,.19],[0,1010,241,137,.014,.26],
        [14,745,223,127,-.083,.31],[25,415,243,110,.088,.27],
        [42,-154,201,91,-.21,.13],[48,-302,164,84,-.19,.15]
    ];
    const crossing=[
        [38,1573,294,157,.06,.12],[55,1128,247,181,-.076,.47],
        [66,876,298,214,.185,.46],[74,723,336,248,.073,.47],[78,645,364,263,.034,.19],
        [87,432,303,224,-.28,.04],[101,-174,194,154,-.135,.1]
    ];
    function voyage(t) {
        if(!enabled('dive'))return [];
        const u=t%period;
        const vessels=[];
        function place(name,path,at,facing,haze) {
            const [x,y,w,pitch,look]=course(path,at);
            if(x<-w*.6-535||x>1280+w*.6+535)return;
            const main=name==='surveyor';
            const angle=pitch+.014*sin(t*.59+facing);
            const oy=y+3*cos(.47*t+facing);
            const beamAngle=look+.057*sin(.41*t);
            const W=main?640:700,H=main?272:180;
            const point=(i,j)=>{
                const a=(i/W-.5)*w,b=(j-H*.5)*w/W;
                return [x+facing*(a*cos(angle)-b*sin(angle)),oy+a*sin(angle)+b*cos(angle)];
            };
            const [lx,ly]=main?point(621,142):point(682,101);
            const heading=facing<0?PI-beamAngle:beamAngle;
            const length=w*(main?1.95:2.4);
            vessels.push({name,x,y:oy,w,h:w*H/W,angle,facing,lx,ly,length,haze,
                heading,dx:cos(heading),dy:sin(heading),point,main});
        }
        if(u<42||u>90)place('pelagos',scout,u>90?u-period:u,-1,.65);
        if(u>38&&u<101)place('pelagos',crossing,u,-1,.77);
        if(u<73)place('surveyor',survey,u,1,.98);
        else if(u>78)place('surveyor',returnPath,u,1,.98);
        return vessels;
    }
    function litAt(x,y,lights) {
        let lit=0;
        for(const l of lights) {
            const a=x-l.lx,b=y-l.ly;
            const d=a*l.dx+b*l.dy;
            if(d<0||d>l.length)continue;
            const cross=(a*l.dy-b*l.dx)/(18+.236*d);
            lit+=l.haze*exp(-cross*cross*1.36)*smooth(1,0,d/l.length);
        }
        return clamp(lit);
    }
    function lamps(v,t) {
        const {main,lx,ly,length,heading,haze,point,facing,angle}=v;
        cone(lx,ly,heading,length,.305,.88*haze);
        if(main) {
            const [x,y]=point(592,202);
            cone(x,y,angle+.42+.05*sin(.64*t),length*.59,.37,.41*haze);
        }
        // Diffuse return from the near wall of the trench.
        if(enabled('reef')&&facing>0) {
            const distance=(1158-lx)/v.dx;
            if(distance>0&&distance<length) {
                const y=ly+distance*v.dy;
                glow(1158,y,143,132,'#59bfda',.36*smooth(1,0,distance/length));
            }
        }
    }
    function boat(v,t) {
        const {name,x,y,w,h,angle,facing,lx,ly,point,main,haze}=v;
        const sizes=boats[name];
        if(!sizes||x+w<0||x-w>1280)return;
        let i=0;
        while(i<sizes.length-1&&sizes[i+1].width>=w*scale)i++;
        ctx.save();ctx.globalAlpha=haze;
        ctx.translate(x,y);ctx.scale(facing,1);ctx.rotate(angle);
        ctx.drawImage(sizes[i],-w/2,-h/2,w,h);
        ctx.restore();
        const [bx,by]=main?point(381,12):point(373,23);
        const [ax,ay]=main?point(22,137):point(20,97);
        const blink=.14+.85*pow(max(0,cos(t*2.3+(main?0:2.2))),23);
        glow(bx,by,w*.069,w*.061,amber,blink*haze);
        glow(bx,by,w*.014,w*.011,'#ffe89b',blink);
        glow(ax,ay,w*.024,w*.02,'#fa5b3b',.62*haze);
        glow(lx,ly,w*.23,w*.22,lightBlue,.63*haze);
        glow(lx,ly,w*.067,w*.063,ice,haze);
        glow(lx,ly,w*.025,w*.025,ice,haze);
        glow(lx,ly,w*.19,1.32,lightBlue,.48*haze);
        if(main){
            const [sx,sy]=point(592,202);
            glow(sx,sy,w*.084,w*.078,lightBlue,.83);
            glow(sx,sy,6,5,ice,.91);
        }
    }

    // Paint the wrinkles and pale mottling into a narrow strip once. Its
    // upper edge follows the ridge of the head and back, then fades to the tail.
    function whaleSkin() {
        const sheet=layer(840,218),p=sheet.getContext('2d');
        const pixels=p.createImageData(sheet.width,sheet.height);
        const noise=list(16384,()=>rand()-.5);
        function n(x,y) {
            const i=Math.floor(x),j=Math.floor(y);
            const a=(j&127)*128,b=((j+1)&127)*128;
            const r=i&127,s=(i+1)&127;
            return mix(mix(noise[a+r],noise[a+s],x-i),mix(noise[b+r],noise[b+s],x-i),y-j);
        }
        for(let i=0;i<840;i++) {
            const x=i*.5;
            const ridge=-55+21*smooth(78,316,x)+15*exp(-x/12);
            const side=smooth(118,258,x);
            for(let j=0;j<218;j++) {
                const y=j*.5-60,z=max(0,y-ridge);
                const k=(j*840+i)*4;
                const coarse=n(x*.08,y*.1);
                const fine=n(x*.48,y*.53);
                const fold=n((x-.14*y+7*sin(y*.051)+coarse*4)*.23,.058*y);
                const mottling=coarse*.43+fine*.59+side*fold*.94+(rand()-.5)*.3;
                const reflect=exp(-z/24)*(1.07+mottling)*(.68+.27*cos(x*.029))+.23*exp(-z/6);
                const pigment=reflect*(.57+.43*smooth(0,46,x));
                pixels.data[k]=4+38*pigment;
                pixels.data[k+1]=19+65*pigment;
                pixels.data[k+2]=32+72*pigment;
                pixels.data[k+3]=255*smooth(411,287,x)*smooth(46,-5,y);
            }
        }
        p.putImageData(pixels,0,0);
        p.scale(2,2);
        for(let i=0;i<93;i++){
            const x=rand()*330+6,y=rand()*65+14,r=rand()*6+1;
            p.beginPath();p.moveTo(x,y);p.quadraticCurveTo(x+r*.6,y-.31*r,x+r,y-.22*r);
            p.strokeStyle='rgba(125,176,191,'+(.04+rand()*.21)+')';p.lineWidth=rand()*.68+.2;p.stroke();
        }
        return sheet;
    }
    const skinMap=whaleSkin();
    function sound(t) {
        const phase=mod(t+38,period)-38;
        if(phase>60)return;
        const x=373-21.8*phase,y=145+18*sin(.072*phase);
        const beat=tau*t/9.2,tail=48*sin(beat),tip=tail+12*sin(beat-.94);
        const flipper=7*cos(beat+.69);
        ctx.save();ctx.translate(x,y);ctx.rotate(.047*sin(.3*t)-.086);ctx.scale(1.035,1.035);
        ctx.globalAlpha=.81*gate(phase,-35,-10,31,53);
        const shade=ctx.createLinearGradient(50,-45,50,57);
        shade.addColorStop(0,'#11384a');shade.addColorStop(.6,'#041625');
        shade.addColorStop(.92,'#041320');shade.addColorStop(1,'#173041');
        // One silhouette from the brow through both lobes of the moving fluke.
        ctx.beginPath();ctx.moveTo(12,14);
        ctx.bezierCurveTo(1,11,-2,-17,5,-34);
        ctx.bezierCurveTo(13,-52,17,-53,37,-53);
        ctx.bezierCurveTo(133,-62,160,-39,243,-36);
        ctx.bezierCurveTo(303,-34,319,-30,353,-34);
        ctx.bezierCurveTo(373,-43,371,-31,383,-27);
        ctx.quadraticCurveTo(389,-30,395,-23);
        ctx.quadraticCurveTo(401,-26,409,-19);
        ctx.quadraticCurveTo(415,-21,423,-15);
        ctx.bezierCurveTo(464,-7+tail*.23,494,tail-12,520,tail-7);
        ctx.bezierCurveTo(549,tail-4,550,tip-39,589,tip-45);
        ctx.quadraticCurveTo(577,tip-34,572,tip-15);
        ctx.quadraticCurveTo(568,tip-5,557,tip+2);
        ctx.quadraticCurveTo(570,tip+14,578,tip+28);
        ctx.quadraticCurveTo(594,tip+45,601,tip+45);
        ctx.bezierCurveTo(563,tip+57,553,tail+8,521,tail+7);
        ctx.bezierCurveTo(470,tail*.6+9,439,21,388,33);
        ctx.quadraticCurveTo(272,64,205,56);
        ctx.bezierCurveTo(156,51,144,41,101,36);
        ctx.quadraticCurveTo(32,32,27,22);
        ctx.quadraticCurveTo(58,28,85,26);
        ctx.quadraticCurveTo(26,21,12,14);
        ctx.closePath();fill(shade);
        ctx.save();ctx.clip();ctx.drawImage(skinMap,0,-60,420,109);
        ctx.beginPath();ctx.moveTo(348,-30);ctx.bezierCurveTo(436,-20,508,tail,541,tail+1);
        ctx.quadraticCurveTo(521,tail+7,446,3);fill('#2d546635');
        ctx.beginPath();ctx.moveTo(517,tail+3);ctx.quadraticCurveTo(546,tail-1,579,tip-35);
        stroke('#49697955',2);ctx.restore();
        ctx.beginPath();ctx.moveTo(25,23);ctx.quadraticCurveTo(58,31,120,29);
        ctx.quadraticCurveTo(87,35,43,29);fill('#51748770');
        ctx.beginPath();ctx.moveTo(176,24);
        ctx.bezierCurveTo(183,53,219,76+flipper,245,70+flipper);
        ctx.bezierCurveTo(256,66+flipper,231,49,217,33);
        ctx.quadraticCurveTo(196,17,176,24);fill('#04131f');
        ctx.beginPath();ctx.moveTo(179,34);
        ctx.quadraticCurveTo(196,65+flipper,236,71+flipper);stroke('#53798970',.97);
        ellipse(149,19,6,2.2,'#31536569',-.12);ellipse(150,19,2.97,1.9,'#020910');
        ellipse(149,18.7,.83,.41,'#85a6af');
        ctx.restore();
    }
    // Delicate radial canals, a hanging stomach and a translucent scalloped
    // bell. Keep the fine structures in a reusable high-resolution surface.
    function bellPlate(warm) {
        const image=layer(336,264),p=image.getContext('2d');
        p.scale(2.6,2.6);p.translate(64,69);
        const tint=warm?'#ffb477':'#88fff5',blue=warm?'#e77553':'#50c7ea';
        const grad=p.createRadialGradient(-9,2,3,-7,1,62);
        for(const [i,v] of [[0,'#02203511'],[.42,blue+'34'],[.63,blue+'44'],[.84,tint+'77'],[1,tint+'c9']])grad.addColorStop(i,v);
        p.beginPath();p.moveTo(-52,4);
        p.bezierCurveTo(-51,-29,-35,-48,-12,-50);
        p.bezierCurveTo(26,-54,50,-37,53,4);
        for(let j=0;j<15;j++) {
            const x=53-7*j;
            const y=4+8*sin(PI*(j+1)/15);
            p.quadraticCurveTo(x-4,y+5,x-7,y);
        }
        p.closePath();p.fillStyle=grad;p.fill();
        p.strokeStyle=tint+'b2';p.lineWidth=1.1;p.stroke();
        p.save();p.clip();
        for(let i=0;i<23;i++) {
            const a=(i-11)/11;
            p.beginPath();p.moveTo(-4+a*11,-50);
            p.bezierCurveTo(a*36,-43,a*49,-22,a*54,16);
            p.lineWidth=.38+.34*abs(a);p.strokeStyle=tint+(i%2?'9c':'47');p.stroke();
        }
        for(let i=0;i<315;i++){
            p.fillStyle=i%4?tint+'5c':'#f3ffffbd';
            const d=.27+rand()*.79;
            p.fillRect(rand()*102-51,rand()*64-52,d,d);
        }
        const center=p.createRadialGradient(0,-12,1,0,-12,31);
        center.addColorStop(0,'#ffd591bd');center.addColorStop(.46,'#ee764168');center.addColorStop(1,'#ca412100');
        p.fillStyle=center;p.fillRect(-32,-43,65,62);
        p.restore();
        for(let i=0;i<8;i++){
            p.beginPath();p.ellipse(13*cos(i*.785),-9+7*sin(i*.785),4.9,13,i*.785,0,tau);
            p.strokeStyle='#e5a26e86';p.lineWidth=1.3;p.stroke();
        }
        p.beginPath();p.ellipse(0,5,52,9,0,0,tau);
        p.strokeStyle=tint+'a4';p.lineWidth=.93;p.stroke();
        for(let i=0;i<45;i++) {
            const a=i*tau/45;
            p.beginPath();p.arc(51*cos(a),5+9*sin(a),i%3?.81:1.29,0,tau);
            p.fillStyle=i%4?tint:'#eefffe';p.fill();
        }
        return image;
    }
    const bells=[bellPlate(false),bellPlate(true)];
    function jelly(t,x,y,s,index,haze,lights,warm=false) {
        if(x<-90||x>1380||y>830||y<-230)return;
        const beat=t*1.49+index*3.8;
        const contract=pow(.5+.5*sin(beat),3);
        const spread=1-.17*contract;
        const lit=litAt(x,y,lights);
        const pulse=.5+.5*cos(t*1.18+index);
        const ink=warm?'#ffae70':aqua;
        ctx.save();
        ctx.globalAlpha*=haze;
        ctx.translate(x,y-7*sin(beat-.7)*s);
        ctx.rotate(.19*sin(beat*.24)-.14);ctx.scale(s,s);
        glow(0,-10,152,132,ink,.16+.14*pulse+lit*.33);
        const alpha=ctx.globalAlpha;
        for(let k=0;k<(s>.52?22:12);k++) {
            const a=k*2.4;
            const dx=cos(a)*(k<5?12:47);
            const len=(k===1?214:k<5?114:58)+cos(a*3)*40;
            const rootY=6+7*sin(a);
            ctx.beginPath();ctx.moveTo(dx*spread,rootY);
            for(let j=1;j<=13;j++) {
                const u=j/13,phase=u*5.7-t*1.12+index;
                const ribbon=sin(phase*1.6+a)*u*10;
                const sway=(9*u+13*u*u)*sin(.71*phase)+ribbon;
                ctx.lineTo(dx*mix(spread,.68,u)+sway,rootY+u*len+4*sin(phase)*u);
            }
            ctx.globalAlpha=alpha*(.22+.38*abs(sin(a+1)));
            stroke(k<5?'#b5d7d3':ink,k<5?1.7:.69);
        }
        ctx.globalAlpha=alpha;
        ctx.scale(spread,.95+.15*contract);
        ctx.drawImage(bells[+warm],-64,-69,336/2.6,264/2.6);
        glow(0,5,71,14,ink,.22+.34*pulse+.25*lit);
        glow(0,-13,32,34,amber,.22+.25*contract);
        ctx.restore();
    }
    const drifters=[
        // starting x, height, scale, speed, visibility, color
        [895,464,1.02,12.26,1,0],[973,393,.48,9.25,.74,0],[813,529,.37,6.7,.81,1],
        [596,802,.69,7.9,.81,1],[283,954,.43,6.5,.54,0],[1064,756,.63,5.7,.71,0],
        [264,665,.43,5.32,.52,0],[805,1250,1.07,6.85,.93,0],[572,1290,.39,7.6,.72,1]
    ];
    function medusae(t,lights) {
        for(let i=drifters.length-1;i>=0;i--){
            const [x,y,s,k,a,warm]=drifters[i];
            const cy=mod(y-t*k+254,1550)-254;
            const cx=x+37*sin(t*.087+3*i)+17*sin(.127*t+i)+(i===0?104*gate(mod(t,1550/k),4,19,34,46):0);
            jelly(t,cx,cy,s,i,a*gate(cy,-166,99,640,805),lights,!!warm);
        }
    }

    // A tail-first glide. The lamp reveals pigment that fades into blue in open water.
    function drawSquid(ctx, time, illumination) {
        const {sin, cos, PI, sqrt, exp, min, max, round} = Math;
        const lit = max(0, min(1, illumination));
        const beat = time * 1.49;
        const pulse = .76 * sin(beat) - .24 * sin(2 * beat);
        const wave = time * 1.11;
        const tint = (a, b, alpha = 1) => {
            const channel = shift => round((1 - lit) * ((a >> shift) & 255) + lit * ((b >> shift) & 255));
            return 'rgba(' + channel(16) + ',' + channel(8) + ',' + channel(0) + ',' + alpha + ')';
        };
        const night = tint(0x020a12, 0x110f19);
        const shade = tint(0x04121c, 0x261b24);
        const skin = tint(0x0b202d, 0x65332d);
        const lightSkin = tint(0x133441, 0x995240);
        const edge = tint(0x37677a, 0xadd7d9);
        const reflected = tint(0x214456, 0xe6a675);
        const pale = tint(0x578c9c, 0xffdfa7);
        const glint = tint(0x6ba4af, 0xc5f5ff);
        const opacity = ctx.globalAlpha;
        const fill = color => {
            ctx.fillStyle = color;
            ctx.fill();
        };
        const stroke = (color, width) => {
            ctx.strokeStyle = color;
            ctx.lineWidth = width;
            ctx.stroke();
        };
        const oval = (x, y, rx, ry, color, angle = 0) => {
            ctx.beginPath();
            ctx.ellipse(x, y, rx, ry, angle, 0, 2 * PI);
            fill(color);
        };
        const gradient = (x, y, u, v, stops) => {
            const g = ctx.createLinearGradient(x, y, u, v);
            for (const [offset, color] of stops) g.addColorStop(offset, color);
            return g;
        };
    
        ctx.save();
        ctx.lineJoin = ctx.lineCap = 'round';
    
        // The fins have a traveling ripple along their free edges, with the far
        // side foreshortened. Each membrane stays anchored to the mantle.
        const fin = side => {
            ctx.save();
            ctx.scale(1, side);
            const front = side > 0;
            const tip = (front ? 52 : 60) + 8 * sin(wave + side * .58);
            const fold = 6 * sin(wave - 1.25 + side * .58);
            ctx.globalAlpha = opacity * (front ? .92 : .8);
            ctx.beginPath();
            ctx.moveTo(-299, 0);
            ctx.bezierCurveTo(-285, 12 + fold, -272, tip - 3, -241, tip);
            ctx.bezierCurveTo(-221, tip + 2, -217, 35 - fold, -185, 23);
            ctx.quadraticCurveTo(-257, -5, -299, 0);
            fill(gradient(-240, 5, -240, tip, [
                [0, night], [.44, shade], [.83, skin], [1, front ? lightSkin : edge]
            ]));
            ctx.clip();
            ctx.globalAlpha = opacity * .27;
            for (let i = 0; i < 22; i++) {
                const u = i / 21;
                const x = -289 + 81 * u;
                ctx.beginPath();
                ctx.moveTo(x, 9 + 16 * u);
                ctx.quadraticCurveTo(x + 9 + fold, 34, x + 15 * (u - .3), tip + 4);
                stroke(i % 3 ? shade : edge, .64 + .39 * sin(i * 7));
            }
            ctx.restore();
        };
        fin(-1);
        fin(1);
    
        // Two joined Béziers define each resting curve. Advect a shared wave
        // down the arms and offset both edges along the instantaneous normal.
        const points = new Float32Array(4 * 33);
        const arm = (index, root, r, x1,y1, x2,y2, x3,y3, x4,y4, x5,y5) => {
            const long = index < 2;
            const n = long ? 32 : 22;
            const xm = (x2 + x3) * .5, ym = (y2 + y3) * .5;
            for (let j = 0; j <= n; j++) {
                const u = j / n, far = u > .5, a = 2 * u - (far ? 1 : 0), b = 1 - a;
                const p = b*b*b, q = 3*b*b*a, s = 3*b*a*a, h = a*a*a;
                let x = far ? p*xm + q*x3 + s*x4 + h*x5 : -78*p + q*x1 + s*x2 + h*xm;
                let y = far ? p*ym + q*y3 + s*y4 + h*y5 : root*p + q*y1 + s*y2 + h*ym;
                const phase = (x + 78) * .024 - wave;
                x += u * (3.7 * cos(phase + .8 * index) + 2 * sin(beat - u * 5));
                y += u * (11 * sin(phase + .38 * index) + 5.1 * sin(phase * 1.83 + index * 2.3));
                points[j*4] = x;
                points[j*4+1] = y;
            }
            for (let j = 0; j <= n; j++) {
                const u = j/n, i = j*4, a = max(0, i-4), b = min(4*n, i+4);
                const dx = points[b] - points[a], dy = points[b+1] - points[a+1];
                // The two longer feeding tentacles widen into distinct distal clubs.
                const club = (u - .907) * 19;
                const radius = long
                    ? (1.38 + 2.25 * exp(-9*u) + 2.62 * exp(-club*club)) * min(1, (1-u)*13)
                    : .15 + r * (1-u) * (1 - .23*u);
                const f = radius / max(.01, sqrt(dx*dx + dy*dy));
                points[i+2] = -dy * f;
                points[i+3] = dx * f;
            }
            const band = (top, bottom, color) => {
                ctx.beginPath();
                for (let j = 0; j <= n*4; j += 4)
                    ctx.lineTo(points[j] + top*points[j+2], points[j+1] + top*points[j+3]);
                for (let j = n*4; j >= 0; j -= 4)
                    ctx.lineTo(points[j] + bottom*points[j+2], points[j+1] + bottom*points[j+3]);
                fill(color);
            };
            const back = index < 5;
            ctx.globalAlpha = opacity * (back ? .86 : 1);
            band(-1, 1, gradient(-70, 0, x5, 0, [
                [0, back ? shade : skin], [.31, back ? night : shade],
                [.82, back ? shade : skin], [1, shade]
            ]));
            ctx.globalAlpha = opacity * (back ? .28 : .56);
            band(-1, -.61, index % 3 ? edge : reflected);
            if (!back) {
                ctx.globalAlpha = opacity * .43;
                band(.28, .87, lightSkin);
            }
            if (long || index === 7 || index === 9) {
                ctx.globalAlpha = opacity * .49;
                for (let j = long ? n-5 : 4; j < n-1; j++) {
                    const i = 4*j;
                    const radius = long ? .69 : 1.08*(1-j/n);
                    oval(points[i]+.73*points[i+2], points[i+1]+.73*points[i+3],
                        radius * 1.61, radius, pale);
                }
            }
        };
        arm(0,-7,4, -5,-28, 47,-8, 123,-47, 230,-88, 291,-44);
        arm(1, 9,4, -9, 24, 40,21, 125, 43, 231, 76, 297, 26);
        arm(2,-9,6, -3,-58, 19,-23, 66,-28, 111,-28, 129,-56);
        arm(3, 8,6,-40, 51, 23, 14, 52, 28,  70, 35, 109, 48);
        arm(4,-4,6,-24,-13, -2,-28, 32, -6,  59, 15, 104, -1);
        arm(5,13,7,-22, 35, 13, 36, 55, 56,  73, 68,  97, 50);
        arm(6,-9,6,-19,-41, -7,-48, 33,-48,  72,-48,  82,-69);
        arm(7, 4,8,-34, -3,  2, 34, 46, 14,  80, -2, 130, 14);
        arm(8,-7,7,-20,-15, 12,  2, 42,-12,  82,-30, 129,-24);
        arm(9, 7,6,-38, 24, -8, 11, 23, 29,  44, 41,  71, 31);
        ctx.globalAlpha = opacity;
    
        // Head, nuchal constriction and funnel, partly concealed by the collar.
        ctx.beginPath();
        ctx.moveTo(-145, -19);
        ctx.bezierCurveTo(-111,-8, -107,-22, -86,-21);
        ctx.bezierCurveTo(-71,-21, -63,-14, -47,-15);
        ctx.quadraticCurveTo(-64,-8, -50,-2);
        ctx.quadraticCurveTo(-64, 7, -50,15);
        ctx.bezierCurveTo(-69,13, -77,23, -91,20);
        ctx.bezierCurveTo(-110,16, -120,12, -141,18);
        fill(gradient(-90,-21,-90,21, [
            [0, edge], [.09, skin], [.43, night], [.72, shade], [.94, lightSkin], [1, reflected]
        ]));
        ctx.beginPath();
        ctx.moveTo(-137, 13);
        ctx.bezierCurveTo(-117,14,-108,11,-99,20);
        ctx.lineTo(-102,26);
        ctx.quadraticCurveTo(-114,20,-137,25);
        fill(gradient(-115,13,-116,25, [[0,shade],[.61,skin],[1,reflected]]));
        oval(-100.6,23,1.8,3.5,night,.41);
    
        // A narrow ridge of reflected light and a broad, softly shaded mantle.
        ctx.save();
        ctx.scale(1, 1 + pulse * .067);
        ctx.beginPath();
        ctx.moveTo(-300,0);
        ctx.bezierCurveTo(-274,-14,-209,-38,-160,-31);
        ctx.quadraticCurveTo(-138,-28,-113,-29);
        ctx.bezierCurveTo(-125,-9,-122,11,-114,26);
        ctx.bezierCurveTo(-165,32,-220,36,-300,0);
        fill(gradient(-195,-33,-197,32, [
            [0, edge], [.055, lightSkin], [.21, skin], [.55, shade],
            [.78, skin], [.94, lightSkin], [1, reflected]
        ]));
        ctx.clip();
        const flank = ctx.createRadialGradient(-212,21,0,-212,21,90);
        flank.addColorStop(0, tint(0x276074,0xff9956,.09+.28*lit));
        flank.addColorStop(1, 'rgba(4,22,32,0)');
        ctx.fillStyle = flank;
        ctx.fillRect(-300,-36,200,72);
        // Tiny fixed chromatophores hold their positions as the animal breathes.
        let seed = 7701;
        const random = () => ((seed = (Math.imul(1664525,seed)+1013904223) >>> 0) / 4294967296);
        for (let i = 0; i < 137; i++) {
            const x = -291 + random()*179, y = -31 + random()*62;
            const size = .18 + random()**3 * 1.48;
            ctx.globalAlpha = opacity * (.08 + random()*.27);
            oval(x, y, size*1.72, size, i%5 ? night : pale, -.18);
        }
        ctx.globalAlpha = opacity * .62;
        ctx.beginPath();
        ctx.moveTo(-294,-2);
        ctx.bezierCurveTo(-241,-22,-208,-34,-172,-31);
        ctx.quadraticCurveTo(-137,-26,-114,-28);
        stroke(glint, 1.47);
        ctx.beginPath();
        ctx.moveTo(-122,-26);
        ctx.quadraticCurveTo(-136,3,-120,25);
        stroke(shade, 4);
        ctx.beginPath();
        ctx.moveTo(-115,-28);
        ctx.quadraticCurveTo(-129,0,-115,25);
        stroke(reflected, 1.54);
        ctx.restore();
    
        const iris = ctx.createRadialGradient(-89,-4,2,-87,-2,11);
        iris.addColorStop(0, shade);
        iris.addColorStop(.69, edge);
        iris.addColorStop(.85, reflected);
        iris.addColorStop(1, shade);
        oval(-87,-2,12.6,11,night,-.12);
        oval(-87,-2,10.7,9.7,iris,-.12);
        oval(-87,-2,8.5,8.3,'#01080e');
        ctx.beginPath();
        ctx.moveTo(-95,-4);
        ctx.quadraticCurveTo(-92,-11,-84,-9);
        stroke(glint,1.22);
        oval(-91,-6,1.41,.85,'#c9f8ff',-.63);
        ctx.restore();
    }

    // In the darker part of the dive, the lure appears before the animal.
    const skinDots=list(290,()=>[rand()*107-44,rand()*94-44,rand()]);
    function angler(t,lights) {
        const u=t%period;
        if(u<54||u>105)return;
        const [x,y,s,pitch]=course([
            [54,231,575,.44,-.11],[63,356,506,.73,-.2],[70,420,449,.95,-.04],
            [75,446,461,1.05,-.12],[81,566,519,1.11,.084],[91,937,552,.87,.03],[105,1380,444,.43,-.18]
        ],u);
        const lit=litAt(x+39*s,y-27*s,lights);
        const beat=t*2.7,tail=sin(beat)*6;
        const visibility=gate(u,57,68,90,102);
        const strength=clamp(visibility*.73+.52*lit);
        const outline='#64838d',ink='#020910';
        ctx.save();
        ctx.translate(x,y+5*sin(t*.67));ctx.rotate(pitch+.033*sin(.84*t));ctx.scale(s,s);
        ctx.globalAlpha=strength;
        // Unpaired dorsal and anal fins fold toward the narrow caudal stem.
        for(const d of [-1,1]) {
            ctx.beginPath();ctx.moveTo(-14,23*d);
            ctx.quadraticCurveTo(-50,33*d,-59,21*d);
            ctx.quadraticCurveTo(-47,11*d,-46,4*d);
            fill('#0f2937');stroke('#46697790',.58);
            ctx.beginPath();
            for(let j=0;j<6;j++) {
                ctx.moveTo(-22-4*j,10*d);ctx.quadraticCurveTo(-33-3*j,23*d,-31-5*j,25*d);
            }
            stroke('#748e965b',.6);
        }
        ctx.beginPath();ctx.moveTo(-44,-6);
        ctx.bezierCurveTo(-69,-1,-79,-26+tail,-96,-17+tail);
        ctx.quadraticCurveTo(-89,tail,-94,17+tail);
        ctx.bezierCurveTo(-82,22+tail,-69,5,-46,7);fill('#061827');stroke('#375365a1',1);
        ctx.beginPath();
        for(let i=-5;i<=5;i++){
            ctx.moveTo(-53,i*.7);ctx.quadraticCurveTo(-72,i*1.91,-93,i*3.36+tail);
        }
        stroke('#5175876a',.73);
        const skin=ctx.createRadialGradient(32,-53,1,19,-29,75);
        skin.addColorStop(0,'#85a3a6');skin.addColorStop(.21,'#31505f');
        skin.addColorStop(.49,'#102633');skin.addColorStop(.81,ink);skin.addColorStop(1,'#132732');
        ctx.beginPath();ctx.moveTo(-63,-4);
        ctx.bezierCurveTo(-27,-8,-31,-30,5,-40);
        ctx.quadraticCurveTo(29,-48,42,-39);
        ctx.lineTo(48,-39);ctx.lineTo(53,-33);
        ctx.quadraticCurveTo(61,-33,68,-22);
        ctx.quadraticCurveTo(61,-5,47,11);
        ctx.quadraticCurveTo(58,9,70,6);ctx.lineTo(69,16);
        ctx.quadraticCurveTo(57,36,33,44);
        ctx.bezierCurveTo(-24,54,-25,12,-58,6);
        ctx.closePath();fill(skin);
        ctx.save();ctx.clip();
        for(const [dx,dy,r] of skinDots){
            ctx.fillStyle=r>.72?'#7391976b':'#02050b77';
            ctx.fillRect(dx,dy,.52+r*1.16,.49+r);
        }
        glow(49,-35,62,28,'#8ebdd3',lit*.57);
        ctx.restore();
        // Lower jaw flexes slightly as the gills move.
        const low=13+2.6*sin(beat*.74);
        ctx.beginPath();ctx.moveTo(68,-22);
        ctx.bezierCurveTo(65,-11,43,17,26,20);
        ctx.quadraticCurveTo(53,20,70,low-8);ctx.lineTo(69,low+2);ctx.quadraticCurveTo(64,low-6,47,15);
        ctx.quadraticCurveTo(62,1,68,-22);ctx.closePath();fill('#01060a');
        ctx.beginPath();ctx.moveTo(22,19);ctx.quadraticCurveTo(41,21,68,-22);
        ctx.moveTo(26,24);ctx.quadraticCurveTo(52,21,70,low-7);stroke(outline,1.4);
        ctx.beginPath();
        for(let i=0;i<12;i++) {
            const h=(i+.23*sin(4*i))/12,xx=66-31*h,yy=-20+37*h**.78;
            const d=9.6+4.8*sin(i*2.125);
            ctx.moveTo(xx,yy);ctx.quadraticCurveTo(xx+2,yy+5,xx-1,yy+d);
            const m=69-i*2.72,k=low-6+13*h;
            ctx.moveTo(m,k);ctx.quadraticCurveTo(m-1,k-6,m-4,k-4-d*.64);
        }
        stroke('#abc0b8d4',.83);
        ctx.beginPath();ctx.moveTo(-4,-10);ctx.quadraticCurveTo(-12,4,8,16);stroke(ink,2.9);
        ctx.beginPath();ctx.moveTo(2,1);ctx.quadraticCurveTo(-18,-5,-31,11+3*sin(beat));
        ctx.quadraticCurveTo(-16,16,5,7);fill('#0c1a25');stroke('#294451',.85);
        ellipse(35,-25,4.3,3.75,'#715f4f');ellipse(35,-25,3.69,3.19,'#010508');
        ellipse(36,-26,.84,.64,'#9ce9ef');
        const ax=83+6*sin(t*1.27),ay=-51+5*cos(t*.91);
        ctx.beginPath();ctx.moveTo(35,-40);
        ctx.bezierCurveTo(48,-85,ax+12,ay-32,ax,ay);stroke('#4d777b',1.33);
        ctx.globalAlpha=gate(u,54,63,92,104);
        const pulse=.84+.14*sin(beat*.63);
        glow(ax,ay,64,61,'#00ccea',.47*pulse);
        glow(ax,ay,24,22,aqua,.86*pulse);
        glow(ax,ay,10,10,ice,pulse);
        ellipse(ax,ay,3.5,4.1,'#d5fff6');
        ctx.restore();
    }
    function leviathan(t,lights) {
        const u=t%period;
        if(u<5||u>55)return;
        const [x,y,w,a]=course([
            [5,1620,264,461,.061],[14,1170,312,529,-.046],
            [21,909,350,560,.015],[28,691,241,600,.236],
            [36,363,202,519,.057],[55,-324,176,306,-.21]
        ],u);
        const lit=litAt(x-w*.15,y,lights)*.89+.11*litAt(x,y,lights);
        ctx.save();
        ctx.globalAlpha=gate(u,5,15,32,49)*(.73+.27*lit);
        ctx.translate(x,y+4*sin(1.49*t));ctx.rotate(a-.014*sin(1.49*t));ctx.scale(w/600,w/600);
        drawSquid(ctx,t,.04+lit*.96);
        ctx.restore();
    }
    const fish=list(56,()=>[rand(),rand(),rand()*tau,rand()]);
    function school(t,lights,n,period,offset,dir,track,z) {
        const u=mod(t+offset,period)/period;
        const cx=dir===1?mix(-336,1670,u):mix(1670,-336,u);
        const cy=track+41*sin(6*u+offset)+18*cos(11*u);
        const main=lights.find(v=>v.main);
        for(let i=0;i<n;i++) {
            const [a,b,seed,r]=fish[(i+offset)%fish.length];
            const x=cx+(a-.5)*413+14*cos(seed+t*.59);
            if(x<0||x>1320)continue;
            const y0=cy+(b-.5)*97*(1-abs(a-.5))+17*cos(7*a+t*.45)+10*sin(seed+1.3*t);
            const separation=main?smooth(276,41,hypot(x-main.x,(y0-main.y)*1.5)):0;
            const y=y0+(b>.5?1:-1)*separation*(68+17*r);
            const lit=litAt(x,y,lights);
            const f=t*(3.1+r)+seed,swish=2.7*sin(2*f);
            const s=z*(.46+.73*r);
            ctx.save();ctx.translate(x,y);ctx.scale(dir*s,s);ctx.rotate(.11*sin(f)-.24*cos(7*a+t*.45));
            ctx.globalAlpha=min(1,.32+.33*z+.43*lit);
            ctx.beginPath();ctx.moveTo(12,0);
            ctx.bezierCurveTo(8,-5,3,-5,-8,-.56);
            ctx.lineTo(-13,swish-3.1);ctx.lineTo(-12,swish);ctx.lineTo(-13,swish+3.1);ctx.lineTo(-8,.69);
            ctx.bezierCurveTo(0,4,7,4,12,0);fill('#02101b');
            ctx.beginPath();ctx.moveTo(-7,-1);ctx.quadraticCurveTo(5,-5,11,-1);stroke('#6f99a4',.91);
            ctx.globalAlpha*=.45+.45*sin(f*.38)**2+lit*.18;
            ctx.fillStyle=lit>.33?'#fff7bd':'#8aeeee';
            ctx.fillRect(7,-1,1.42,1.35);
            for(let j=0;j<4;j++)ctx.fillRect(4-j*2.84,1.17-.18*j,1.39,.94);
            ctx.restore();
            if(lit>.07)glow(x,y,15*s,7*s,lightBlue,lit*.88);
        }
    }
    const dust=list(740,()=>[rand()*1360,rand()*780,rand(),rand()*tau]);
    function sediment(t,lights) {
        ctx.fillStyle='#cdf3fa';
        for(const [a,b,z,k] of dust){
            const speed=.25+z*z;
            const x=mod(a+speed*(5.5*t+14*sin(k+t*.11)),1360)-40;
            const y=mod(b+speed*(4.38*t+11*cos(k+.18*t)),780)-30;
            const lit=litAt(x,y,lights);
            const size=.52+z**4*1.6+lit*.57;
            ctx.globalAlpha=(.096+.22*z+.68*lit)*(.83+.17*cos(k+1.3*t));
            if(z>.97) {
                ctx.globalAlpha*=.49;
                glow(x,y,4*size,3*size,ice,1);
            }else ctx.fillRect(x,y,size,size*1.24);
        }
        ctx.globalAlpha=1;
    }

    // The motion controls sit outside the inert scenery. A single clock also
    // lets us suspend the entire dive while reading below the header.
    const controls=document.createElement('div');
    controls.className='dive-controls';
    controls.setAttribute('role','group');controls.setAttribute('aria-label','Abyss animation');
    function button(label,icon) {
        const el=document.createElement('button');
        el.type='button';el.title=label;el.setAttribute('aria-label',label);
        el.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+icon+'</svg>';
        controls.append(el);return el;
    }
    const play=button('Pause dive','<path class="dive-pause" d="M8 5v14m8-14v14"/><path class="dive-resume" d="M7 4l13 8-13 8Z"/>');
    const replay=button('Restart dive','<path d="M4 4v6h6M4 10a8 8 0 1 1 1.2 7"/>');
    scene.parentElement.append(controls);
    const query=new URLSearchParams(location.search);
    const entry=query.get('theme')==='abyss'?query.get('scene'):null;
    let clock=entry==='squid'?17.5:entry==='angler'?69:0;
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
        const lights=voyage(t);
        if(enabled('sunlight'))shaft(t);
        if(enabled('whale'))sound(t);
        if(enabled('shoal'))school(t,lights,27,56,34,1,268,.74);
        for(const light of lights)lamps(light,t);
        for(const v of lights)if(!v.main)boat(v,t);
        if(enabled('squid'))leviathan(t,lights);
        if(enabled('angler'))angler(t,lights);
        if(enabled('shoal'))school(t,lights,29,43,14,-1,546,1.09);
        for(const v of lights)if(v.main)boat(v,t);
        if(enabled('jellyfish'))medusae(t,lights);
        if(enabled('bubbles'))sediment(t,lights);
    }
    function loop(now) {
        if(last)clock+=(now-last)/1000;
        last=now;
        paint(clock);
        frame=requestAnimationFrame(loop);
    }
    function sync() {
        const active=root.dataset.writeupTheme==='abyss'&&root.classList.contains('reader-has-scenery');
        const running=active&&!document.hidden&&!scene.parentElement.classList.contains('scenery-offscreen');
        const motion=['sunlight','whale','squid','angler','jellyfish','shoal','bubbles','dive'].some(enabled);
        controls.hidden=!motion;
        controls.classList.toggle('is-paused',paused);
        play.title=paused?'Play dive':'Pause dive';play.setAttribute('aria-label',play.title);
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
    readyBoats.then(states=>{
        states.forEach(r=>{if(r.status==='rejected')console.warn('Submersible artwork unavailable',r.reason);});
        ready=true;scene.dataset.loaded='true';sync();
    });
})();
