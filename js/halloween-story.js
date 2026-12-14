/* October. Follow the drive through the gates and up the manor steps. */
'use strict';
document.currentScript.startPanorama(({ctx,glow,layer,list,random,smooth})=>{
    const {sin,cos,PI,pow,abs,min,max}=Math;
    const tau=PI*2;
    const fade=(x,a,b,c,d)=>smooth(a,b,x)*smooth(d,c,x);
    function oval(x,y,rx,ry,color,r=0){
        ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,r,0,tau);ctx.fill();
    }
    // Irregular banks of mist move at different speeds in front of the trees.
    function makeFog() {
        const tile=layer(700,106),p=tile.getContext('2d');
        for(let j=0;j<129;j++){
            const x=random()*640+30,h=2+random()*21;
            const y=53+10*sin(x*.016)+random()*12-6;
            p.save();p.translate(x,y);p.scale(2+random()*4,1);
            const grad=p.createRadialGradient(0,0,0,0,0,h*1.65);
            grad.addColorStop(0,'#c2bbda24');grad.addColorStop(1,'#89829d00');
            p.fillStyle=grad;p.fillRect(-h*2,-h*2,h*4,h*4);p.restore();
        }
        // Feather all four edges before stretching the bank in the distance.
        p.globalCompositeOperation='destination-in';
        const mask=p.createLinearGradient(0,0,700,0);
        for(const [q,c] of [[0,'transparent'],[.24,'black'],[.76,'black'],[1,'transparent']])mask.addColorStop(q,c);
        p.fillStyle=mask;p.fillRect(0,0,700,106);
        return tile;
    }
    const cloud=makeFog();
    function fog(t,x,y,w,h,alpha) {
        ctx.save();ctx.globalCompositeOperation='screen';
        ctx.globalAlpha=alpha*(.75+.25*cos(.33*t));
        ctx.drawImage(cloud,x+sin(t*.13)*.09*w-w/2,y-h/2+6*sin(t*.31),w,h);
        ctx.restore();
    }
    const lamps=[[514,380,101],[1433,374,101],[756,546,51],[978,565,38],[1052,555,24],[1098,448,29],[1117,441,31],[1245,437,25],[1185,421,27]];
    const panes=[[1144,192],[1344,237],[1372,237],[1159,308],[1175,305],[1190,305],[1011,379],[1025,369],[1006,469],[1025,465],[1285,339],[1298,341]];
    const motes=list(74,i=>{
        const [x,y]=lamps[i%5];
        return {x,y,r:random()*2+.7,d:random(),phase:random()*tau};
    });
    function flicker(t,s,manor) {
        if(manor)illuminateManor(t,s);
        sparks(t);
    }
    function illuminateManor(t,s){
        for(const [x,y,r] of lamps){
            const power=.47+.09*sin(8*t+x)+.1*cos(13*t+y);
            glow(x,y,r,r*1.18,'#ff8727',power);
            glow(x,y,14,22,'#fff0af',power);
        }
        // A light crosses the upstairs windows, then briefly flares at the door.
        for(const [i,[x,y]] of panes.entries()){
            const u=(s-i*.76+24)%24;
            glow(x,y,39,56,'#ff9c36',.13+.09*sin(t+x)+.69*fade(u,0,.75,1.3,2.4));
        }
        for(const [x,y,k] of [[193,826,1],[334,839,.63],[1555,800,.75]]){
            const a=.56+.17*sin(7.1*t+x)+.12*cos(3.3*t+x);
            glow(x,y,k*84,k*79,'#ff6110',a);
            glow(x,y+53*k,159*k,23*k,'#ff6517',a*.5);
        }
    }
    function sparks(t){
        for(const m of motes) {
            const u=(m.d+t*.19)%1;
            const x=m.x+sin(u*6+m.phase)*31+u*28,y=m.y+28-u*126;
            ctx.globalAlpha=sin(u*PI)*(.6+.36*cos(m.phase+t*4));
            oval(x,y,m.r,m.r,'#ffcb74');
        }
        ctx.globalAlpha=1;
    }
    const leaves=list(48,()=>({
        start:random(),left:random()<.51,x:random()*495,r:.22+random()*.68,
        color:['#b15421','#cf6a1d','#8d351d','#dd7228','#85271e'][Math.floor(random()*5)],
        phase:random()*tau,duration:13+random()*22
    }));
    const oak=new Path2D('M-11 0Q-4 -4 -7 -7L-2 -5L0 -11L4 -6L9 -8L8 -3L15 0L8 3L10 8L4 5L1 10L-2 5L-6 7L-5 4Z');
    function autumn(t) {
        for (const leaf of leaves) {
            const u=(leaf.start+t/leaf.duration)%1,a=leaf.phase+u*23;
            const base=leaf.left?leaf.x:1690-leaf.x;
            const x=base+58*sin(a)+45*sin(t*.64)+u*(leaf.left?425:-327);
            const y=1012*u+18*sin(a*1.62)-35;
            ctx.save();ctx.translate(x,y);ctx.rotate(sin(a)*1.44+u*6);
            ctx.scale(leaf.r,leaf.r*cos(a*1.37));
            ctx.globalAlpha=fade(u,0,.09,.84,.96)*.91;
            ctx.fillStyle=leaf.color;ctx.fill(oak);
            ctx.strokeStyle='#ffac4f';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(-14,0);ctx.lineTo(8,0);ctx.stroke();
            ctx.restore();
        }
    }
    function bat(t,x,y,k,q,bank=0) {
        const beat=sin(t*(9.7+q*.22)+q);
        ctx.save();ctx.translate(x,y);ctx.rotate(bank);ctx.scale(k,k);
        const ink='#0a0710';
        for(const side of [-1,1]){
            const joint=-3+beat*8+side*bank*6,tip=beat*18-2+side*bank*9;
            ctx.save();ctx.scale(side,1);
            ctx.beginPath();ctx.moveTo(0,-1);ctx.quadraticCurveTo(4,joint-2,12,joint);
            ctx.quadraticCurveTo(19,tip-2,27,tip);
            ctx.quadraticCurveTo(20,tip+2,19,joint+7);
            ctx.quadraticCurveTo(14,joint+3,11,joint+10);
            ctx.quadraticCurveTo(7,joint+5,2,6);
            ctx.closePath();ctx.fillStyle=ink;ctx.fill();
            ctx.restore();
        }
        oval(0,1,3,6,ink);
        ctx.fillStyle=ink;ctx.beginPath();ctx.moveTo(-3,-7);ctx.lineTo(0,-3);ctx.lineTo(3,-7);ctx.lineTo(2,2);ctx.lineTo(-2,2);ctx.fill();
        ctx.restore();
    }
    const colony=list(15,()=>({q:random()*tau,r:random(),j:random(),drift:random()}));
    function flock(t) {
        for(const [i,b] of colony.entries()){
            const u=((t+8.9+i*.24)%32)/16;
            if(u>1)continue;
            const x=1218-993*u+68*sin(u*6+b.q),y=305-184*sin(u*3.36)+126*b.r+31*sin(t*1.9+b.q);
            ctx.globalAlpha=fade(u,0,.1,.82,1);
            bat(t,x,y,.28+b.j*.43,b.q,.23*cos(t+b.q));
        }
        ctx.globalAlpha=1;
    }
    function crossing(t) {
        const u=((t+7.45)%41)/21;
        if(u>1)return;
        const x=92+1700*u;
        const y=242+33*cos(5.6*u)+34*sin(t*.39)+31*sin(u*9);
        ctx.save();ctx.globalAlpha=fade(u,0,.09,.84,.98);
        ctx.translate(x,y);ctx.rotate(.072*cos(t*.61));
        drawWitch(ctx,t,0,0,.83+.31*sin(PI*u));
        ctx.restore();
    }

    // Fine rim lighting keeps each figure legible both in front of and away from the moon.
    function hollowPaint(ctx,x,y,scale) {
        ctx.save();
        ctx.translate(x,y);
        ctx.scale(scale,scale);
        ctx.lineCap=ctx.lineJoin='round';
        function fill(d,color) {
            ctx.fillStyle=color;
            ctx.fill(new Path2D(d));
        }
        function line(d,color,w=.7) {
            ctx.strokeStyle=color;ctx.lineWidth=w;
            ctx.stroke(new Path2D(d));
        }
        function grad(x1,y1,x2,y2,...colors) {
            const g=ctx.createLinearGradient(x1,y1,x2,y2);
            colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));
            return g;
        }
        function bloom(x,y,r,c,edge) {
            const g=ctx.createRadialGradient(x,y,0,x,y,r);
            g.addColorStop(0,c);g.addColorStop(1,edge);
            ctx.fillStyle=g;
            ctx.fillRect(x-r,y-r,r*2,r*2);
        }
        return {fill,line,grad,bloom};
    }

    function drawWitch(ctx,t,x,y,scale=1) {
        const {sin,cos}=Math;
        const {fill,line,grad}=hollowPaint(ctx,x,y,scale);
        const ink='#100e19',edge='#ffbc7fac',fold='#8650708a',wind=sin(4*t);
        // Birch twigs taper and flex behind their binding.
        ctx.save();
        ctx.translate(-40,18);
        ctx.rotate(-.23+.03*wind);
        fill('M4 1Q-7 5 -14 5L-10 4Q-20 7 -31 6Q-25 5 -23 2L-31 1L-19 0L-32 -6L-18 -4L-26 -8Q-14 -4 -9 -5L-12 -7L4 -2Z',ink);
        for(let i=0;i<11;i++) {
            const v=i-5,d=v*1.87+1.7*sin(4*t+i);
            line(`M2 ${v*.36}Q-16 ${v*1.52} ${-23-7*cos(i*7.14)} ${d}`,i%3?ink:'#9f635a',i%3?1.3:.55);
        }
        line('M-30 -8Q-22 -4 -9 -5L2 -2',edge);
        ctx.restore();
        fill('M-45 17Q-6 6 23 1Q48 -4 67 -12L69 -10Q51 -2 24 3Q-9 9 -44 20Z','#251822');
        line('M-37 15Q-7 7 23 1Q48 -4 68 -12',edge,1);
        line('M-41 15L-39 21M-38 14L-36 20','#c77a48',1.7);
        line('M-40 15L-38 21M-36 14L-34 19',ink,1.2);
        // The skirt folds over the shaft on the nearer side.
        fill('M1 2Q20 1 26 8L21 22Q18 30 29 28Q27 32 19 31L16 31L15 33L13 33L14 27L19 11L6 14Z','#1e1724');
        line('M12 4Q23 3 26 8L21 22Q18 30 29 28','#c98a687f');
        fill('M-10 4Q4 -3 15 5Q23 6 20 13L14 25Q9 33 19 33L22 32Q20 36 13 36L7 35L6 38L4 38L4 32L10 14Q-9 22 -10 4Z',ink);
        fill('M-5 1Q10 4 19 10Q17 19 14 20Q6 22 3 31L4 19Q-4 24 -11 27L-7 20Q-18 24 -23 24L-12 13Q-22 15 -26 13L-9 4Z',grad(6,6,1,25,ink,'#312036',ink));
        line('M20 14L13 28Q11 34 21 32M18 17Q7 20 3 31M16 14Q3 17 -8 24',fold);
        line('M5 28L11 30M7 25L13 27','#ad7a6188');
        // Riding posture. Her arm, face and hat all point into the wind.
        fill('M-11 5Q-5 -5 3 -10Q9 -14 18 -16L19 -22L24 -19L22 -14L15 -10Q19 -7 14 -5L8 -4L7 3L-3 10Z',ink);
        fill('M15 -13L27 -7L41 -6L44 -7L47 -5L44 -3L39 -4L27 -3L14 -9Z','#251826');
        line('M16 -13L27 -7L41 -6L44 -7L47 -5',edge,.8);
        fill('M13 -14L21 -5L32 -4L34 -5L39 -3L38 0L33 0L31 -1L18 0L6 -9Z',ink);
        line('M13 -14L21 -5L31 -4L34 -5L39 -3L38 0',edge,.9);
        line('M30 -4L30 -1M28 -4L28 -1','#b07857',1.1);
        fill('M16 -21Q17 -29 25 -26L26 -22L29 -19L27 -18L27 -17L26 -17L26 -15Q20 -14 17 -18Z',ink);
        line('M25 -24L26 -22L29 -19L27 -18L27 -17L26 -17L26 -15L22 -15',edge,.87);
        // The fabric travels in waves from the clasp out to the torn hem.
        const a=sin(3.1*t)*3,b=sin(3.1*t-1.7)*5,c=sin(3.1*t-3.5)*6;
        fill(`M14 -14C1 -17 -2 ${-8+a} -15 ${-10+a}S-38 ${-19+b} -59 ${-12+c}
            Q-48 ${-10+c} -43 ${-5+b}L-51 ${-6+c}Q-41 ${2+c} -29 ${1+b}
            Q-37 ${5+b} -46 ${4+c}Q-29 ${10+c} -15 ${5+a}Q-19 ${9+a} -27 ${9+b}
            Q-10 16 1 6L10 -6Z`,grad(-5,-15,-13,9,'#4b3042',ink,'#1a1425'));
        line(`M14 -14C1 -17 -2 ${-8+a} -15 ${-10+a}S-38 ${-19+b} -59 ${-12+c}`,edge,.9);
        line(`M9 -12Q-5 ${2+a} -23 ${-6+a}T-51 ${-10+c}M4 -8Q-8 9 -31 ${2+b}`,fold,.9);
        for(let i=0;i<7;i++) {
            const z=-23+i*1.1;
            line(`M19 ${z}C9 ${z+5} 1 ${z+2+b} -9 ${z+4+a}Q-16 ${z+6+a} ${-22-i*1.72} ${z+c+5*sin(i*.8)}`,i%3?ink:'#945b5a',i%3?1.7:.6);
        }
        fill('M-1 -22Q10 -24 13 -27L11 -36L4 -39L0 -36L3 -42L13 -41L23 -28Q29 -28 38 -32Q34 -26 25 -25Q10 -20 -1 -22Z',ink);
        line('M0 -36L3 -42L13 -41L23 -28Q30 -28 38 -32M-1 -22Q18 -22 38 -32',edge,.92);
        line('M13 -28L22 -30','#a5634c',1.6);
        line('M18 -28L17 -30L20 -31L21 -29Z','#ffcd81',.76);
        ctx.restore();
    }

    function drawWraith(ctx,t,x,y,scale=1) {
        const {sin,cos}=Math;
        const {fill,line,grad,bloom}=hollowPaint(ctx,x,y,scale);
        const a=sin(1.76*t)*3,b=sin(1.76*t-1.8)*5,c=sin(1.76*t-3.6)*8;
        const ice='#b0e8ec',rim='#d7fcf8cf';
        bloom(0,-60,63,'#77d9f94f','#78c4ff00');
        bloom(0,-16,33,'#a4e3f842','#83d0ff00');
        // Layers of gauze dissolve into separate wisps at the hem.
        fill(`M-9 -90Q-17 -72 -23 ${-46+a}Q-24 -30 ${-36+b} -16L-21 -27
            Q${-16+b} -15 ${-33+c} -4L-11 -8L12 -4L23 -9L${30+c} 0
            Q${18+b} -19 19 -31Q${24+b} -26 25 -21L15 -72L8 -92Z`,
            grad(0,-90,0,-2,'#9fc4df30','#abd3ef84','#a4e2ff08'));
        fill(`M-10 -81Q-15 -71 -10 -59C-7 -44 ${-20+a} -23 ${-27+c} -4
            Q${-18+c} 1 ${-13+b} -18L${-11+c} 0L${-7+b} -10L${5+c} 1
            L${9+b} -11L${23+c} -2Q${19+b} -12 ${16+a} -32L11 -63Q16 -80 7 -85Z`,
            grad(0,-80,0,0,'#597699aa','#d1f7f3a3','#aecfdef0','#a0e8ec00'));
        for(let i=-6;i<=6;i++) {
            const u=i/6,v=sin(t*2+i)*4;
            const tint=grad(0,-62,0,0,i%2?'#e2ffff82':'#4c6c887c','#97d9e713');
            fill(`M${u*10} -70Q${u*9+a} -46 ${u*17+v} -33T${u*24+c} ${1+v}
                Q${u*17+b} -22 ${u*16+v-3} -29L${u*7-1} -52Z`,tint);
        }
        // Sleeves and clasp.
        fill(`M-7 -84Q-16 -82 -17 -73L-21 -50L${-25+b} -33L-14 -46L-6 -71
            L-2 -62L4 -66L10 -73L12 -58L18 -42L17 -60L21 -63L18 -68L14 -79Z`,
            grad(-20,-74,16,-78,'#bddeebb4','#59708cba','#b9d7e7cf'));
        line('M-5 -74L-1 -69L4 -74M-12 -77L-19 -53M11 -77L17 -66L21 -68',rim,1);
        fill('M-19 -52L-17 -50L-18 -46L-21 -44L-21 -49Z',ice);
        // A translucent veil crosses an unlit, downward-facing face.
        fill('M-10 -87Q-11 -103 0 -103Q11 -101 10 -85L1 -76Z','#3c455dd9');
        fill(`M-11 -93Q-10 -106 -1 -106Q9 -106 11 -94C12 -82 18 -79 ${20+a} -69
            L11 -76L${15+a} -57L5 -71L-1 -62L-9 -73L${-14+a} -59L-12 -78L-20 -71Z`,
            grad(-12,-89,12,-91,'#c2faffab','#b5dee369','#6888aa25','#d6faf8ac'));
        fill('M-7 -93Q-4 -99 0 -99L6 -95L1 -94L-3 -86L-1 -79Z','#d0f3ef59');
        line('M-17 -77Q-11 -85 -10 -95Q-8 -106 -1 -106Q8 -106 11 -94L16 -81M-7 -81L-1 -72L6 -84',rim,.91);
        line('M9 -90L12 -82L17 -76M7 -76L14 -66','#fff5d9b8',.8);
        // A hanging hurricane lantern follows the wrist, lagging its motion.
        const wrist=sin(1.8*t);
        ctx.translate(21+1.25*wrist,-68+.9*cos(t));
        fill('M-5 0L-2 -1L0 -2L3 -1L2 2L-3 2Z','#fff0ce');
        ctx.rotate(.126*sin(1.8*t-.94));
        const flicker=.67+.06*sin(t*5)+.04*sin(t*11);
        bloom(0,13,21,'#ffa45086','#ffa04800');
        line('M-4 9Q0 -8 4 9','#473c38',1);
        fill('M-5 8H5L4 18H-4Z','#fff3c2');
        fill('M-6 9L-3 6L0 5L4 6L6 9ZM-5 17H5L6 19H-6Z','#3f3135');
        line('M-4 9L-3 17M4 9L3 17','#9d5b38',1.3);
        ctx.globalAlpha*=flicker;
        ctx.globalCompositeOperation='lighter';
        bloom(0,13,11,'#ffa959','#ff960b00');
        ctx.restore();
    }

    function drawVampire(ctx,t,x,y,scale=1) {
        const {sin}=Math;
        const {fill,line,grad}=hollowPaint(ctx,x,y,scale);
        const ink='#0d0b13',velvet='#883348',rim='#e79c789e';
        const a=sin(2*t)*2,b=sin(2*t-1.9)*3,c=sin(2*t-3.8)*5;
        fill(`M-14 -77C-21 -70 ${-18+a} -51 ${-21+b} -39Q-24 -22 ${-30+c} -7
             Q-20 -14 ${-13+c} -5Q-3 -12 10 -8L${23+c} -4Q${17+b} -26 17 -43L15 -76Z`,
            grad(-22,-44,20,-52,ink,'#351023','#9d2130','#481426','#210f20'));
        line(`M-15 -74Q${-18+a} -48 ${-20+b} -35T${-25+c} -10M11 -63Q${13+a} -24 ${17+c} -7`,velvet,1.2);
        fill('M-7 -43L-10 -5L-14 -2L-14 0L-5 0L-5 -4L0 -32L5 -6L5 -1L15 -1Q15 -3 9 -5L9 -43Z',ink);
        line('M8 -22L9 -5L14 -2M-8 -24L-10 -6L-14 -2',rim);
        // The exterior of the mantle folds back over its red silk lining.
        fill(`M-2 -80L-16 -75Q-20 -66 -19 -52C-19 -34 ${-20+b} -27 ${-29+c} -7
             Q${-15+b} -12 -11 -34L-8 -52L-11 -37L-11 -17L1 -37L9 -19L8 -46L12 -61
             C16 -39 ${11+b} -20 ${24+c} -4Q${20+b} -20 19 -49L17 -72Q15 -76 7 -78Z`,
            grad(-21,-67,21,-60,'#332234',ink,'#211625',ink,'#361c29'));
        line(`M${-29+c} -7Q${-19+b} -24 -19 -52L-16 -74L-8 -78M12 -77Q19 -75 18 -51Q${18+b} -17 ${24+c} -5`,rim,.94);
        fill('M-8 -82L-19 -88Q-17 -80 -11 -75L-1 -66L13 -77L19 -87L6 -83Z',grad(8,-89,5,-70,'#b33239','#3a1424',ink));
        line('M-8 -82L-19 -88L-15 -80M7 -82L19 -87L15 -80',rim,1);
        fill('M-7 -78L-1 -52L7 -78L1 -74Z','#372432');
        fill('M-4 -79L-1 -71L3 -79Z','#ceaba4');
        line('M-2 -64V-41M-11 -72L-3 -54M10 -73L2 -58','#86605a',.63);
        for(let i=0;i<4;i++)line(`M0 ${-60+4*i}h.3`,'#cb9b73',1.03);
        fill('M-2 -71L0 -74L2 -71L0 -68Z','#e8403c');
        fill('M-7 -94Q-6 -101 2 -99Q8 -97 5 -89L3 -83L5 -79L-2 -76L-4 -82L-7 -87Z',ink);
        fill('M0 -94Q4 -97 5 -94L5 -91L6 -90L5 -89L7 -87L5 -86L5 -85L4 -84L4 -82L1 -82L-3 -85L-4 -89L-3 -94Z','#956e72');
        fill('M-3 -89L2 -90L0 -87L3 -83L-1 -84Z','#3b2430');
        line('M0 -88.8L1 -89.2','#da8a7d',.63);
        line('M1 -99Q7 -98 5 -90L7 -87L5 -86L4 -82H0',rim,.82);
        line('M-8 -58L-11 -35M9 -57L10 -40','#651729',1.02);
        ctx.restore();
    }
    // The bends, step and doorway are surveyed in the same coordinate space
    // as the background so the figures keep their footing as the hero resizes.
    const lane=[[891,871,1.49],[938,762,1.18],[877,692,.96],[922,643,.79],
        [1074,606,.65],[1121,555,.59],[1157,509,.53],[1184,495,.48]];
    function road(u) {
        const d=min(.99999,max(0,u))*(lane.length-1),i=Math.floor(d),f=d-i;
        const a=lane[max(0,i-1)],b=lane[i],c=lane[i+1],e=lane[min(i+2,lane.length-1)];
        return b.map((p,j)=>p+.5*f*(c[j]-a[j]+f*((2*a[j]-5*p+4*c[j]-e[j])+f*(3*(p-c[j])+e[j]-a[j]))));
    }
    function spirit(t,s) {
        const a=fade(s,0,5,28,33);
        if(!a)return;
        const [x,y,k]=road(smooth(2,33,s)*.96);
        const px=x+k*19*sin(t*.94),py=y+k*(7*sin(t*1.67)-16);
        ctx.save();ctx.globalAlpha=a;
        glow(px,y,80*k,19*k,'#93ccf9',.35);
        glow(px,py-50*k,94*k,120*k,'#9bc3fb',.34);
        for(let i=0;i<7;i++)glow(px+24*k,y+i*5*k,17*k,3*k,'#ffb666',.32-i*.04);
        drawWraith(ctx,t,px,py,k);
        ctx.restore();
    }
    function crypt(t,s) {
        // Weathered mahogany just inside the ivy on the near gatepost.
        const open=fade(s,30,37,61,65);
        ctx.save();oval(388,772,62,12,'#07040bc9');ctx.translate(390,776);ctx.rotate(.145);
        const {fill,line,grad}=hollowPaint(ctx,0,0,1.19);
        const shape='M-17 0L-34 -104L-20 -139H17L32 -104L17 0Z';
        oval(1,1,55,8,'#05020cc4');
        fill('M17 0L30 -4L43 -105L26 -141L17 -139Z','#24141a');
        line('M30 -4L43 -105L26 -141','#775140',1.2);
        fill(shape,'#130911');line(shape,'#845138',2.8);
        glow(13,-78,54,111,'#ea4c23',open*(.98+.02*sin(t*4)));
        glow(20,-87,27,76,'#ffa04c',open*(.81+.15*sin(t*4)));
        ctx.translate(-7*open,0);ctx.rotate(-.153*open);
        fill(shape,grad(-25,0,24,0,'#341c20','#150d16','#3b211d'));
        ctx.save();ctx.clip(new Path2D(shape));
        for(let i=-32;i<32;i+=1.6){
            const a=i*1.89;
            line(`M${i} 0q${sin(a)*4} -48 0 -73t${cos(a)*2} -73`,i%3<1?'#c6875d48':'#060309a3',.3+abs(cos(a))*.85);
        }
        ctx.restore();
        line(shape,'#a06640',1.05);
        for (const j of [-111,-33]){
            ctx.save();ctx.translate(0,j);if(j===-33)ctx.scale(.7,1);
            fill('M-30 -3H30V3H-30Z','#10090a');line('M-30 -3H30','#9f734b',.72);
            ctx.restore();
        }
        line('M-13 -4L-29 -104L-17 -134H14L27 -104L12 -4Z','#895038',1.4);
        line('M0 -106V-49M-14 -88H14','#c58b54',3);
        line('M-1 -106V-49M-14 -89H14','#fddba5',.75);
        for(const h of [-110,-34])for(const d of [-1,1])oval((h===-110?24:15)*d,h,1.8,1.8,'#d5a56d');
        ctx.restore();ctx.restore();
    }
    function count(t,s,bats) {
        const a=fade(s,32,36,55,57.4);
        if(a){
            const u=smooth(33,54,s),[x,y,k]=road(1-.889*u);
            const stride=sin(t*5.1);
            ctx.save();ctx.globalAlpha=a;
            oval(x,y,36*k,6*k,'#100b168c');
            drawVampire(ctx,t,x+2*k*stride,y-k*abs(stride)*2,k*1.1);
            ctx.restore();
        }
        if(!bats || s<55 || s>66)return;
        // The cloak breaks into a flock that arcs back toward the moon.
        const [x,y]=road(.111);
        for(const b of colony) {
            const u=(s-55-b.j*.95)/9;
            if(u<0 || u>1)continue;
            ctx.globalAlpha=fade(u,0,.09,.76,1);
            bat(t,x-u*(455+b.r*370)+115*sin(u*5+b.q)*u,y-71-b.r*56-664*pow(u,.81)+sin(u*11+b.q)*u*160,
                (1-u)*.98+.16,b.q,.35*sin(b.q+t));
        }
        ctx.globalAlpha=1;
    }
    function draw(t,f) {
        const s=(t+7)%76;
        if(f.mist)fog(t,751,216,771,126,.21);
        if(f.lanterns)flicker(t,s,f.manor);
        if(f.bats)flock(t);
        if(f.witch)crossing(t);
        if(f.mist){
            fog(t,913,566,668,138,.39);
            fog(t+12,758,636,579,107,.44);
        }
        if(f.coffin)crypt(t,s);
        if(f.ghosts)spirit(t,s);
        if(f.vampire)count(t,f.ghosts?s:(t+50)%76,f.bats);
        if(f.mist){
            fog(t+26,1107,741,1054,152,.39);
            fog(t+39,509,824,1294,195,.3);
        }
        if(f.curios)autumn(t);
    }
    return {draw,motion:['mist','bats','witch','lanterns','ghosts','curios','vampire','coffin']};
});
