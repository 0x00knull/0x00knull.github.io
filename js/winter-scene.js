/* Alpine night. All positions are in the original 1672 × 941 landscape. */
'use strict';
document.currentScript.startPanorama(({ctx,glow,layer,list,random,smooth})=>{
    const {sin,cos,PI,max,min,pow,sqrt}=Math;
    const tau=PI*2;
    const snowman=new Image();
    snowman.src=new URL('../Assets/christmas/alpine/snowman.svg',document.currentScript.src).href;
    const ready=snowman.decode();
    function oval(x,y,w,h,c,rot=0) {
        ctx.fillStyle=c;ctx.beginPath();
        ctx.ellipse(x,y,w,h,rot,0,tau);ctx.fill();
    }
    // Narrow columns of light share a color ramp. Height, density and the
    // position of the curtain's lower edge change at different speeds.
    function ray(colors) {
        const c=layer(4,192),p=c.getContext('2d');
        const g=p.createLinearGradient(0,0,0,192);
        for(const [stop,color] of colors)g.addColorStop(stop,color);
        p.fillStyle=g;p.fillRect(0,0,4,192);
        return c;
    }
    const green=ray([[0,'#5252df00'],[.31,'#5d6df821'],[.62,'#27dba657'],[.84,'#41f8abcc'],[.9,'#afffd3ec'],[.97,'#29efab37'],[1,'#2aaa9c00']]);
    const violet=ray([[0,'#682de200'],[.42,'#c642ec32'],[.7,'#8c65ff7e'],[.88,'#6866ffae'],[1,'#348bee00']]);
    const rays=list(775,i=>.62+.21*random()+.14*sin(i*.47)+.08*cos(i*.69));
    const veil=layer(775,177),v=veil.getContext('2d');
    function aurora(t) {
        v.clearRect(0,0,775,177);
        v.save();v.globalCompositeOperation='lighter';v.transform(1,0,-.29,1,34,0);
        for(let i=0;i<rays.length;i++){
            const x=i/775, phase=t*.19;
            const w=x*10.8-.29*sin(phase)+.4*sin(x*8+t*.24);
            const folds=.53+.24*cos(4*w+t*.33)+.14*sin(8*w+phase)+.09*cos(15*w-phase);
            const bottom=98+30*sin(w+.5+phase*.36)+16*cos(2*w-.7)+6*sin(4*w+t*.33);
            const height=119+48*folds+26*sin(2*w+phase);
            const strength=smooth(.08,.36,x)*smooth(1,.71,x)*(.68+.25*sin(phase+x*4))*(.38+folds);
            v.globalAlpha=min(1,strength*.48);
            v.drawImage(violet,i,bottom-164+21*cos(1.4*w+phase),1.35,158);
            v.globalAlpha=min(1,strength*rays[i]*.86);
            v.drawImage(green,i,bottom-height,1.18,height);
        }
        v.restore();
        ctx.save();ctx.globalCompositeOperation='screen';
        ctx.drawImage(veil,0,0,1550,354);
        ctx.globalAlpha=.25;ctx.drawImage(veil,0,-38,1550,400);
        ctx.restore();
    }
    const stars=list(97,()=>[190+random()*1270,random()*325,random()*tau,random()*1.9]);
    function starlight(t) {
        for(const [x,y,q,r] of stars) {
            const shine=pow(.5+.5*sin(q+t*.94),4);
            if(r>1.6)glow(x,y,10,10,'#84dbff',.55*shine);
            ctx.globalAlpha=.24+.72*shine;oval(x,y,r,r,'#effaff');
        }
        ctx.globalAlpha=1;
        for(const [period,delay,base,alt] of [[23,5,1220,32],[53,14,1060,68],[53,14.7,990,24]]) {
            const u=((t+period-delay)%period)/1.65;
            if(u>1)continue;
            const x=base-u*482,y=alt+201*u;
            ctx.globalAlpha=sin(u*PI);
            const tail=ctx.createLinearGradient(x,y,x+152,y-63);
            tail.addColorStop(0,'#fffce8');tail.addColorStop(1,'#a6ecff00');
            ctx.fillStyle=tail;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+152,y-63);ctx.lineTo(x+1,y+2.5);ctx.fill();
            glow(x,y,13,13,'#b2e0ff',.88);ctx.globalAlpha=1;
        }
    }

    // One static needle and snow layer behind the independently lit garlands.
    const fir=layer(480,784),p=fir.getContext('2d');
    const bulbs=[];
    function makeFir(){
        p.scale(2,2);p.translate(120,20);p.lineCap='round';
        p.fillStyle='#18212b';p.fillRect(-6,157,12,187);
        for(let i=0;i<154;i++){
            const u=1-i/154,dir=i%2?1:-1,l=(5+u*91)*(.53+.45*random()),y=u*288;
            const angle=.3+random()*.45;
            const rise=8+l*angle;
            const shade=random();
            const green=shade>.58?'#102735':shade>.26?'#091a27':'#06131c';
            p.beginPath();p.moveTo(0,y);p.quadraticCurveTo(dir*l*.42,y+rise,dir*l,y+rise*.94);
            p.strokeStyle=green;p.lineWidth=1+u*3;p.stroke();
            for(let j=0;j<l*.65+4;j++){
                const r=random(),x=dir*l*r,h=y+rise*(2*r-1.06*r*r);
                const s=2+15*(1-r*.7)*random();
                p.fillStyle=green;p.beginPath();p.moveTo(x,h-4);p.lineTo(x+dir*(s+2),h+s*1.37);
                p.lineTo(x-dir*5,h+3);p.fill();
                if(random()<.85){
                    p.fillStyle=['#a9c9de','#6893b2','#476984','#334f6c'][Math.floor(random()*4)];
                    p.beginPath();p.ellipse(x,h-1.7,2+random()*4,.7+random()*2.1,dir*angle*(1-r)*1.4,0,tau);p.fill();
                }
            }
        }
        for(let i=0;i<8;i++){
            const y=48+i*37,w=12+i*9.7;
            for(let j=0;j<7+2*i;j++) {
                const u=2*j/(6+i*2)-1;
                bulbs.push([u*w,y+(1-u*u)*13+u*5+random()*4,random()*tau,random()>.8?'#fa7548':'#ffbf5d']);
            }
        }
    }
    makeFir();
    function pine(t,on) {
        ctx.save();ctx.translate(454,320);
        oval(1,339,99,14,'#08182b85');
        ctx.drawImage(fir,-120,-20,240,392);
        if(on){
            for(const [x,y,q,c] of bulbs){
                const a=.66+.32*sin(t*1.87+q);
                glow(x,y,12,11,c,a);oval(x,y,1.3,1.4,'#fff8bd');
            }
            ctx.fillStyle='#ffdd91';ctx.beginPath();
            for(let i=0;i<=10;i++){
                const a=i*PI/5-PI/2,r=i%2?5:14;
                ctx.lineTo(cos(a)*r,5+sin(a)*r);
            }
            ctx.fill();glow(0,5,39,39,'#ffb45c',.98);
        }
        ctx.restore();
    }
    const windows=[[1194,613,86],[1426,610,83],[1245,475,73],[1366,463,69],[1270,600,39],[1048,450,55],[906,564,52],[713,567,42],[629,575,36]];
    const glitter=list(120,i=>{
        const [x,y]=[[520,748],[654,744],[710,752],[741,698],[913,842],[1015,866],[1191,905]][i%7];
        return [x+random()*28-14,y+random()*82-41,random()*tau,random()*14];
    });
    function village(t,lights) {
        // Distant fireplaces and the near chimney on the right roofline.
        for(const [x,y,k] of [[1448,275,1],[870,528,.42],[634,544,.28]]) {
            for(let j=0;j<22;j++){
                const u=(t*.104+j/22)%1,r=(15+u*45)*k;
                const px=x-k*(124*u*u+u*29*sin(5*u-t*.67));
                glow(px,y-u*185*k,r*1.4,r,'#a1c5de',.099*(1-u));
            }
        }
        for(const [x,y,q,w] of glitter){
            const a=.49+.48*sin(3*t+q+x);
            ctx.globalAlpha=a*a*.69;
            oval(x+4*sin(q+t),y+1.6*sin(t*2+q),w*a+.7,1.14,'#ffda8d');
        }
        ctx.globalAlpha=1;
        if(!lights)return;
        for(const [x,y,r] of windows)glow(x,y,r,r,'#ff8a2f',.26+.08*cos(t*2+x));
        for(let i=0;i<45;i++){
            const x=1086+i*10;
            const y=x<1226?494-(x-1086)*1.135:332+(x-1226)*.58;
            glow(x,y,10,12,'#ffb53b',.44+.38*cos(x*.13+t*2));
        }
    }

    function drawSleigh(ctx, t, x, y, scale) {
        const {sin, cos, PI} = Math;
        if (scale <= 0) return;
        const ink = '#101622', hoof = '#0b101a', gold = '#edb057', brass = '#b87538';
        const paths = drawSleigh.paths || (drawSleigh.paths = new Map());
        function paint(d, color, width) {
            let p = paths.get(d);
            if (!p) { p = new Path2D(d); paths.set(d, p); }
            if (width) { ctx.lineWidth = width; ctx.strokeStyle = color; ctx.stroke(p); }
            else { ctx.fillStyle = color; ctx.fill(p); }
        }
        function dot(cx, cy, r, color) {
            ctx.fillStyle = color; ctx.beginPath(); ctx.arc(cx,cy,r,0,2*PI); ctx.fill();
        }
        function glow(cx, cy, r, power) {
            const light = ctx.createRadialGradient(cx,cy,0,cx,cy,r);
            light.addColorStop(0,'#ffdc88');
            light.addColorStop(.18,'#ffa23a89');
            light.addColorStop(1,'#ff8c1700');
            ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= power;
            dot(cx,cy,r,light); ctx.restore();
        }
        ctx.save();
        ctx.translate(x,y); ctx.scale(scale,scale); ctx.lineCap = ctx.lineJoin = 'round';
        const beats = t*7.2;
        // Small sparks detach from the runners and cool as they drift.
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const alpha = ctx.globalAlpha;
        for(let i=0;i<34;i++) {
            const u=(t*(.62+.23*sin(i*3.71))+i*.618)%1;
            const sx=139+u*(44+29*sin(7.8*i)), sy=17-10*u+sin(i*2.2+u*6)*(2+u*13);
            ctx.globalAlpha = alpha*(1-u);
            dot(sx,sy,.5+.7*cos(i*4.61)**2,i%3 ? '#ffcd7d' : '#fff8d3');
        }
        ctx.restore();
        // Hip, hock and carpal angles have separate phases. The fetlocks
        // trail the stride while the far legs lead by a fraction of a beat.
        function leg(back, far, phase) {
            const a = phase + (far ? .91 : 0) + (back?3.03:0);
            const reach = sin(a), flex = (1+cos(a-.33))*.5;
            const color = far?hoof:ink;
            ctx.save();
            ctx.translate((back?13:-11)+(far?1.65:0),1);
            ctx.rotate((back ? .17 : -.16)+reach*.97);
            paint(back?'M-5 -1Q-5 6 -1 12L2 11Q5 5 4 -1Z':'M-4 -1L-1.5 12H1.4Q2 6 4 0Z',color);
            ctx.translate(0,10);
            ctx.rotate(back ? -.55-flex*.45 : .58+flex*.61);
            paint('M-1.65 0L-1 10H1L1.55 0Z',color);
            ctx.translate(0,9);
            ctx.rotate((back?1:-1)*(.14+1.25*flex));
            paint('M-1 0L-1.1 5L-2.4 7.3L.55 7.5L1 0Z',hoof);
            if(!far)paint('M1 1V5',brass,.65);
            ctx.restore();
        }
        function deer(cx, cy, phase, k, first) {
            ctx.save(); ctx.translate(cx,cy); ctx.scale(k,k);
            ctx.rotate(.02+.11*cos(phase));
            leg(true,true,phase); leg(false,true,phase);
            // Scapula, dipped back, high haunches and a white rump patch.
            paint('M-17 -5Q-15 -11 -6 -9Q3 -7 10 -9C17 -11 20 -5 18 2L14 5L9 3Q4 4 -2 7Q-12 10 -16 4Z',ink);
            paint('M-9 -9Q1 -7 10 -9Q15 -10 18 -6','#b7d6df',1);
            paint('M14 -8Q18 -6 17 1Q15 -3 12 -3Z','#ad926c');
            ctx.save(); ctx.translate(17,-6); ctx.rotate(.19*sin(phase));
            paint('M0 0Q5 -1 6 -4Q6 3 0 4Z',ink); ctx.restore();
            leg(true,false,phase); leg(false,false,phase);
            ctx.save(); ctx.translate(-11,-4); ctx.rotate(.095*sin(phase+.6));
            paint('M6 -4Q1 -5 -6 -17L-12 -13L-9 -7L-10 -5L-8 -6L-8 0L-6 -1L-5 6L1 7Z',ink);
            paint('M-10 -13Q-7 -7 -6 0L-5 -3L-2 2L-2 -6Z','#887360');
            paint('M-7 -15Q-2 -7 3 -6','#bad6db',.92);
            paint('M-12 -12L-2 -16L0 -13L-10 -8Z','#9c3224');
            paint('M-10 -8L-1 -13',gold,1.05);
            dot(-8,-7,1.4,gold); dot(-8,-7,.6,'#ffe0a3');
            ctx.save(); ctx.translate(-9,-15); ctx.rotate(-.07*cos(phase));
            // Crown antlers and the shorter brow tines.
            paint('M-1 -2Q-5 -9 -1 -14M-3 -8L-7 -11L-8 -14M-2 -11L2 -15',hoof,1.34);
            paint('M1 -2Q3 -7 10 -9C15 -10 18 -14 17 -18M5 -7L4 -13L6 -17M10 -9Q11 -12 10 -16M13 -10L14 -15M1 -4Q-6 -4 -9 -8',ink,1.56);
            paint('M3 -6Q8 -10 12 -10L17 -15M4 -12L6 -17','#d7b380',.62);
            paint('M1 -2Q7 -8 10 -4Q7 -1 3 0C1 6 -3 5 -9 6L-11 3L-8 1Q-5 -6 1 -2Z',ink);
            paint('M-9 1Q-5 -4 0 -3','#bce0ef',.88);
            dot(-3.7,.1,.72,gold);
            if(first) {glow(-10,3,6,.6); dot(-10,3,1.22,'#ffd393');}
            ctx.restore(); ctx.restore();
            paint('M-12 -9L-8 6M-10 -3Q-1 1 13 -2','#722a21',2.1);
            paint('M-12 -9L-8 6M-10 -3Q-1 1 13 -2',brass,.88);
            dot(-10,-3,1.62,gold);
            ctx.restore();
        }
        const mounts = [ .87,.91,.94 ].map((k,i) => {
            const a=beats-i*.52;
            return {x:-117+i*72,y:-4+i*4+2.1*cos(a-.5),k,a};
        });
        for (let i=0;i<3;i++) {
            const m=mounts[i], n=mounts[i+1];
            const endX=n?n.x-10:82,endY=n?n.y-5:-6+1.1*sin(t*2.6);
            for (const offset of [0,4]){
                ctx.beginPath();ctx.moveTo(m.x-10,m.y-3+offset);
                ctx.quadraticCurveTo((m.x+endX)/2,m.y+7+offset+sin(m.a),endX,endY+offset);
                ctx.lineWidth=1.25;ctx.strokeStyle='#402521';ctx.stroke();
                ctx.lineWidth=.53;ctx.strokeStyle=gold;ctx.stroke();
            }
        }
        for (const m of mounts) deer(m.x,m.y,m.a,m.k,m===mounts[0]);
        // Small scrolled sleigh, a velvet sack and a windblown cap.
        ctx.save(); ctx.translate(105,3+1.1*sin(t*2.6)); ctx.rotate(.024*sin(t*2.6));
        paint('M7 4Q-1 -12 11 -19L9 -24L20 -25L18 -20Q31 -19 31 7Z','#38232a');
        paint('M10 -18Q16 -21 20 -17M18 -19Q27 -18 31 -8',brass,1.2);
        paint('M-14 3Q-17 -13 -10 -20L-3 -20Q6 -15 7 4Z','#6a2521');
        paint('M-12 -14L-22 -9L-20 -5L-7 -9Z','#9e3927');
        paint('M-20 -10L-19 -6','#f9d3a4',2.4);
        dot(-23,-8,2.6,hoof);
        dot(-8,-21,6,'#9c7655');
        paint('M-13 -22L-16 -20L-13 -19Q-15 -11 -5 -11L1 -10Q-5 -14 -6 -20L-8 -17Z','#dfcaaa');
        paint('M-13 -24Q-10 -35 -1 -29L7 -25L0 -26L-2 -23Z','#8d281e');
        paint('M-13 -24Q-9 -26 -2 -23','#f7d6a8',2.36);
        dot(7,-25,1.88,'#f7d6a8');
        paint('M-25 11L-21 18M-15 11L-13 18M18 10L14 18M27 8L22 18',gold,1.9);
        paint('M-36 8Q-44 5 -44 11Q-44 18 -32 18H31Q39 18 41 14',hoof,3.6);
        paint('M-36 8Q-44 5 -44 11Q-44 18 -32 18H31Q39 18 41 14',gold,1.58);
        paint('M-39 -5Q-27 0 -3 -1Q21 -1 29 -9Q36 -16 40 -9Q31 -10 33 0Q32 11 14 12H-17Q-29 10 -39 -5Z','#391824');
        paint('M-38 -5Q-18 4 13 -1Q26 -2 34 -11L29 1Q29 8 11 8H-25Z','#822a1f');
        paint('M-33 1Q-44 -4 -39 -9Q-35 -11 -34 -7Q-39 -6 -32 -3C-22 1 20 4 30 -9Q37 -17 40 -9M-29 7Q5 13 22 7Q29 5 32 -1',gold,1.58);
        paint('M-13 4Q-7 2 0 6Q5 2 12 4M14 5Q23 5 24 0',brass,1.2);
        paint('M-31 0V-15L-34 -17L-37 -15',ink,1.85);
        paint('M-41 -13H-33L-35 -5H-39Z','#ffc360');
        paint('M-41 -13H-33M-40 -5H-34',hoof,1.32);
        glow(-37,-9,20,.9+.07*sin(7*t)); dot(-37,-9,2.1,'#fff1bc');
        ctx.restore();ctx.restore();
    }
    function parcel(x,y,k,color,angle=0) {
        ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(k,k);
        const paper=ctx.createLinearGradient(-10,-10,10,12);
        paper.addColorStop(0,color);paper.addColorStop(.65,color);paper.addColorStop(1,'#341e29');
        ctx.fillStyle=paper;ctx.fillRect(-13,-11,26,22);
        ctx.fillStyle='#190d27a6';ctx.fillRect(-13,-11,26,4);ctx.fillRect(-13,-9,6,20);
        ctx.fillStyle=color;ctx.fillRect(-14,-14,28,5);
        const ribbon=ctx.createLinearGradient(0,-14,0,11);
        ribbon.addColorStop(0,'#fff0ae');ribbon.addColorStop(.4,'#e9af59');ribbon.addColorStop(1,'#a06030');
        ctx.fillStyle=ribbon;ctx.fillRect(1,-14,3,25);ctx.fillRect(-14,-14,28,1);
        ctx.lineWidth=1.45;ctx.strokeStyle='#ffcf80';
        ctx.translate(2,0);
        for(const d of [-1,1]){
            ctx.beginPath();ctx.ellipse(5*d,-16,5.5,2.3,-d*.45,0,tau);ctx.stroke();
        }
        ctx.restore();
    }
    function bank(t,props,figure) {
        if (props) {
            oval(1175,737,80,9,'#0b102959');
            parcel(1163,722,1.34,'#6f2030',.045);parcel(1191,730,.94,'#194747',-.055);parcel(1132,729,1,'#922518',-.03);
            oval(899,759,63,8,'#04172b58');
            glow(909,758,113,26,'#ffbc70',.79);
            ctx.fillStyle='#1d2029';ctx.fillRect(890,711,29,44);
            ctx.fillRect(886,749,37,6);ctx.fillRect(885,707,39,6);
            ctx.beginPath();ctx.moveTo(883,708);ctx.lineTo(904,692);ctx.lineTo(925,708);ctx.fill();
            ctx.strokeStyle='#23222f';ctx.lineWidth=3;
            ctx.beginPath();ctx.arc(904,690,7,0,tau);ctx.stroke();
            ctx.fillStyle='#c76c2d';ctx.fillRect(894,716,20,29);
            oval(904,737,4,10,'#ffef93');
            ctx.fillStyle='#6c3619';ctx.fillRect(900,716,1.8,29);
            ctx.strokeStyle='#401e1b';ctx.lineWidth=1.35;
            ctx.beginPath();ctx.moveTo(894,716);ctx.lineTo(914,745);ctx.moveTo(914,716);ctx.lineTo(894,745);ctx.stroke();
            glow(904,731,64,66,'#ffa13b',.84+.13*cos(t*7));
        }
        if(figure && snowman.naturalWidth)ctx.drawImage(snowman,941,597,144,160);
    }

    // One close delivery and one smaller pass above the far chalets.
    const stops=[[1350,683,'#aa331e'],[1212,687,'#0f7256'],[1020,570,'#863242'],[811,541,'#217765'],[698,551,'#ae3830'],[601,539,'#e6a637']];
    const height=x=>158+sin(x*.005+1.45)*34+cos(x*.009)*8;
    function delivery(t){
        const cycle=(t+12)%82;
        if(cycle<36) {
            const x=1870-cycle*64,k=1.06;
            for(const [target,y,color] of stops) {
                const release=(1870+128*k-target-65)/64;
                const u=(cycle-release)/2.6;
                if(u<0 || u>1.38)continue;
                const f=min(1,u),start=height(target+65-128*k)+4*k;
                const x=target+65*pow(1-f,2),h=start+(y-start)*f*f;
                ctx.save();ctx.globalAlpha=smooth(1.38,1,u);
                glow(x,h,29,32,'#ffad41',.73);
                parcel(x,h,1-f*.58,color,sin(t*3)*.32*(1-f));
                if(u>1)glow(x,h,60,42,'#ffb135',sin((u-1)*7));
                ctx.restore();
            }
            drawSleigh(ctx,t,x,height(x),k);
        } else if(cycle>46 && cycle<81) {
            const x=(cycle-46)*57-112;
            ctx.save();ctx.translate(x,253+sin(t*.46)*19);ctx.scale(-1,1);
            drawSleigh(ctx,t,0,0,.47);
            ctx.restore();
        }
    }
    const flakes=list(378,()=>({
        x:random()*1672,y:random()*987,d:pow(random(),3),q:random()*tau
    }));
    function snowfall(t) {
        const gust=28*sin(t*.55)+11*sin(.97*t);
        for(const {x,y,d,q} of flakes) {
            const r=.6+d*2.8;
            const px=(x+1760+(12+23*d)*t+(14+16*d)*sin(q+t*.73)+gust)%1760-44;
            const py=(y+t*(28+d*83)+8*sin(t+q))%987-21;
            ctx.globalAlpha=(.37+.28*sin(q+t))*(1-d*.19);
            oval(px,py,r,r*1.18,'#ebf9ff',-.35);
            if(d>.89)glow(px,py,r*3,r*3,'#a7ccfc',.78);
        }
        ctx.globalAlpha=1;
    }
    const crystals=list(14,()=>[random()*1680,random()*1000,random()*tau,3+random()*7]);
    function frost(t) {
        for(const [x,y,q,r] of crystals) {
            ctx.save();
            ctx.translate(x+62*sin(t*.37+q),(y+18*t)%1000-22);
            ctx.rotate(t*.4+q);ctx.scale(1,.79+.2*sin(t+q));
            ctx.globalAlpha=.46+.3*sin(t*.5+q);
            ctx.strokeStyle='#dcf4ff';ctx.lineWidth=1.4;ctx.beginPath();
            for(let i=0;i<6;i++){
                ctx.rotate(PI/3);
                ctx.moveTo(0,0);ctx.lineTo(r,0);
                ctx.moveTo(r*.83,-r*.24);ctx.lineTo(r*.54,0);ctx.lineTo(r*.83,r*.24);
            }
            ctx.stroke();ctx.restore();
        }
    }
    function draw(t,f) {
        if(f.aurora)aurora(t);
        if(f.stars)starlight(t);
        if(f.village)village(t,f.festiveTree);
        if(f.delivery)delivery(t);
        if(f.tree || (f.festiveTree && !f.village))pine(t,f.festiveTree);
        bank(t,f.winterProps,f.snowman);
        if(f.snow)snowfall(t);
        if(f.flight)frost(t);
    }
    return {draw,ready,motion:['village','snow','aurora','flight','stars','delivery','winterProps','festiveTree']};
});
