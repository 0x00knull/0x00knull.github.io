/* Space • An observing run on a distant moon. Coordinates are in the
   1672 × 941 landscape. Positions are functions of one restartable clock. */
'use strict';
document.currentScript.startPanorama(({ctx,glow,layer,list,random,smooth})=>{
    const {PI,cos,sin,min,max,abs,pow}=Math;
    const tau=2*PI;
    const mod=(t,p)=>((t%p)+p)%p;
    const envelope=(u,a,b,c,d)=>smooth(a,b,u)*smooth(d,c,u);
    const asset=new URL('../Assets/space/expedition/',document.currentScript.src);
    const pictures={};
    async function load(key,file,w,h) {
        const image=new Image();
        image.src=new URL(file,asset).href;
        await image.decode();
        const tile=layer(w,h);
        const g=tile.getContext('2d');
        if(key==='giant') {
            // Keep the outer limb and the elliptical ring boundary optically sharp.
            g.beginPath();g.ellipse(830,472,370,385,-.15,0,tau);
            g.moveTo(1646,330);g.ellipse(835,472,829,122,-.177,0,tau);
            g.clip();
        }
        g.drawImage(image,0,0,w,h);
        pictures[key]=tile;
    }
    const ready=Promise.allSettled([
        load('giant','rings.webp',1672,941),load('moon','selene.webp',400,400),
        load('mirror','observatory.svg',624,492)
    ]).then(results=>results.forEach(r=>{
        if(r.status==='rejected')console.warn('Space artwork unavailable',r.reason);
    }));
    function line(x,y,a,b,color,width=1) {
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);
        ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
    }
    function oval(x,y,w,h,color,rot=0) {
        ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,w,h,rot,0,tau);ctx.fill();
    }
    function plate(x,y,w,h,color) {
        ctx.fillStyle=color;ctx.fillRect(x,y,w,h);
    }
    const stars=list(186,()=>[random()*1672,12+random()*619,random()*tau,random()**4]);
    function scintillate(t) {
        ctx.save();
        for(const [x,y,q,r] of stars){
            const bright=pow(.5+.5*cos(t*(.5+r)+q),3);
            ctx.globalAlpha=.21+.68*bright;
            oval(x,y,.6+r,.6+r,'#fffbe2');
            if(r<.51)continue;
            const s=r*bright;
            glow(x,y,19,19,'#6babfc',s);
            line(x-10*s,y,x+10*s,y,'#ceedff',.91);
            line(x,y-7*s,x,y+7*s,'#c0e9ff',.82);
        }
        ctx.restore();
    }
    const maps=[
        [[265,189],[346,126],[393,157],[463,104],[522,134]],
        [[1262,593],[1318,555],[1382,574],[1411,533],[1462,502],[1526,510],[1557,462],[1491,454],[1462,502]]
    ];
    function constellations(t){
        for(const [i,points] of maps.entries()) {
            const phase=mod(t+12+22*i,56);
            ctx.save();
            const light=envelope(phase,0,8,31,45);
            ctx.globalAlpha=.32+.52*light;
            for(const [j,[x,y]] of points.entries()){
                if(j){
                    const [a,b]=points[j-1];
                    const u=phase<9?smooth(j-1,j,phase):1;
                    line(a,b,a+(x-a)*u,b+(y-b)*u,'#8ec7ea91',1.3);
                }
                oval(x,y,2.4,2.4,'#feffff');
                glow(x,y,16,16,'#93caff',.84+.14*cos(t+j));
            }
            ctx.restore();
        }
    }
    const shower=list(19,()=>[520+random()*1280,5+random()*250,random()*6.1,random()*215+220,random()*1.6]);
    function meteors(t){
        for(const [xm,ym,at,d,r] of shower) {
            const u=(mod(t+1.4,31)-at)/1.5;
            if(u<=0||u>=1)continue;
            const x=xm-u*d,y=ym+.63*u*d;
            ctx.save();ctx.globalAlpha=sin(PI*u)*.92;
            const grad=ctx.createLinearGradient(x,y,x+172,y-108);
            grad.addColorStop(0,'#f9fcff');grad.addColorStop(.18,'#82d8fdab');grad.addColorStop(1,'#92dafa00');
            line(x,y,x+172,y-108,grad,.82+r);
            glow(x,y,12,12,'#b9f5ff',r);ctx.restore();
        }
    }

    // Moons pass behind the disk during the far half of their orbits.
    const satellites=[[485,190,40,2.20,132],[571,232,21,4.13,181],[408,144,25,.84,94]];
    function worlds(t,f){
        const x=1100+17*sin(t*.029),y=336+8*sin(t*.065);
        function moonPass(near){
            if(!f.moons||!pictures.moon)return;
            for(const [a,b,r,p,period] of satellites) {
                const theta=t*tau/period+p;
                if((sin(theta)>0)!==near)continue;
                const px=x+cos(theta)*a,py=y+b*sin(theta)-.174*cos(theta)*a;
                const s=r*(1+.15*sin(theta));
                ctx.drawImage(pictures.moon,px-s,py-s,s*2,s*2);
            }
        }
        moonPass(false);
        if(f.giant&&pictures.giant) {
            const w=948;
            glow(x-109,y-75,389,373,'#d89d57',.23);
            ctx.drawImage(pictures.giant,x-w/2,y-w*941/3344,w,w*941/1672);
            glow(x-186,y-104,68,63,'#ffe4a8',.38+.08*cos(.34*t));
        }
        moonPass(true);
    }
    function observatory(t){
        if(!pictures.mirror)return;
        const u=mod(t+51,166)/166;
        const x=-195+2070*u,y=431-326*u+61*sin(u*PI*2);
        const w=149+147*sin(u*PI);
        ctx.save();ctx.translate(x,y);ctx.rotate(-.38+.54*u+.068*sin(t*.12));
        ctx.drawImage(pictures.mirror,-w/2,-w*.394,w,w*.788);
        const flash=pow(max(0,cos(t*.49)),35);
        glow(-w*.11,-w*.206,42,41,'#ffc367',flash);
        glow(-w*.11,-w*.206,104,2.2,'#ffe5b0',flash);
        ctx.restore();
    }
    const panel=layer(200,68),cells=panel.getContext('2d');
    for(let i=0;i<12;i++)for(let j=0;j<4;j++) {
        const x=i*16,y=j*16;
        cells.fillStyle=['#183669','#152c60','#1d447c','#325c86'][Math.floor(4*random())];
        cells.fillRect(x,y,16,16);cells.strokeStyle='#9486a0';cells.strokeRect(x,y,16,16);
        cells.fillStyle='#759ed6';cells.fillRect(x+8,y,1,16);
        if(i%4===0){cells.fillStyle='#e9be79';cells.fillRect(x,y,3,65);}
    }
    function relay(t,x,y,k,rotation) {
        ctx.save();ctx.translate(x,y);ctx.scale(k,k);ctx.rotate(rotation);
        line(-90,0,90,0,'#cab894',4);
        const roll=.72+.22*cos(t*.435);
        for(const sign of [1,-1]){
            ctx.save();ctx.scale(sign,1);
            ctx.drawImage(panel,24,-16*roll,94,32*roll);
            line(24,-16*roll,117,-16*roll,'#d5efff',1.35);
            ctx.restore();
        }
        const foil=ctx.createLinearGradient(-13,-20,14,21);
        ['#fff3cb','#957359','#f0b55d','#b88029','#513522','#28303f'].forEach((c,i)=>foil.addColorStop(i/5,c));
        plate(-16,-20,32,42,foil);
        for(let j=0;j<6;j++)line(-15,-18+j*6,15,-16+j*6,'#382b2e99',1.5);
        plate(-18,9,36,7,'#c5cede');plate(-15,11,32,5,'#292d36');
        line(0,14,1,36,'#ad9d8b',3);oval(1,35,12,4,'#a6b2c2');oval(1,37,12,3,'#363043');
        line(-17,-16,-30,-41,'#f2c488',1.5);line(15,-11,31,-38,'#b6bfd4',1.5);
        const blink=pow(max(0,cos(4*t)),9);
        glow(-16,-18,10,10,'#ff7a45',blink);
        glow(-70,-12,32,29,'#d0eaff',pow(max(0,cos(t*.45)),22));
        ctx.restore();
    }
    function passes(t) {
        const u=mod(t+13,87)/87;
        relay(t,1840-2070*u,72+435*u,.38+.32*sin(u*PI),-.39+.32*sin(u*PI*2));
        const v=mod(t+135,157)/157;
        relay(t,-120+1970*v,287+269*v,.32,.15+.45*sin(v*PI));
    }
    // A six-wheel survey rover. Each axle follows the ground independently.
    // Distance rather than elapsed time drives wheel rotation, including stops.
    const metals=['#e1eaf1','#a3b2ba','#596272','#28323e','#101925'];
    function material(x,y,w,h,shades) {
        const grad=ctx.createLinearGradient(x,y,x+w,y+h);
        shades.forEach((c,i)=>grad.addColorStop(i/(shades.length-1),c));
        return grad;
    }
    function wheel(x,y,angle,r){
        ctx.save();ctx.translate(x,y);
        oval(0,1,r+1,r+1,'#070910');
        oval(-3,0,r,r,'#262934');
        ctx.strokeStyle='#bfc2c5';ctx.lineWidth=1.7;
        ctx.beginPath();ctx.arc(-3,0,r-1,3.32,5.11);ctx.stroke();
        ctx.rotate(angle);
        for(let i=0;i<24;i++){
            ctx.rotate(PI/12);
            line(r-3,-1,r+.5,.4,'#4b4f56',1.35);
            if(i%4===0)line(0,0,r-4,0,'#6a6b71',2.4);
        }
        ctx.restore();oval(x,y,5.5,5.5,'#b7bcc0');oval(x+1,y,4.1,4.1,'#28303b');oval(x+1,y,1.6,1.6,'#e8b35b');
    }
    function strut(x,y,a,b) {
        line(x,y,a,b,'#13131a',5.8);line(x-1,y-1,a-1,b-1,'#acafb7',3.1);
        line(x-1,y-2,a-1,b-2,'#fff4d0',.9);
        oval(x,y,3.8,3.8,'#141c25');oval(x-.6,y-.7,1.7,1.7,'#efdbb3');
    }
    function drawRover(t,x,y,k,distance,scan) {
        const angle=distance/16;
        ctx.save();ctx.translate(x,y);ctx.scale(k,k);
        const wobble=i=>.97*sin(angle*2+i)+.34*sin(angle*5+i*2.7);
        // Soft penumbra, with hard contact directly beneath each tread.
        oval(38,-1,119,10,'#14132164');oval(12,-3,84,7,'#080d1994');
        for(const x of [-57,1,61]){
            oval(x,0,19,3,'#13111c98');wheel(x-12,-25,angle,14);
        }
        ctx.save();ctx.translate(0,wobble(.3)*.5);ctx.rotate(.012*sin(angle*.82));
        const foil=material(-25,-67,12,22,['#fff2b9','#b78131','#eabe73','#77431e','#322419']);
        const hull=material(0,-68,3,31,metals);
        plate(-68,-59,127,20,'#101722');
        plate(-63,-69,119,24,hull);
        plate(-61,-66,47,17,foil);
        for(let i=0;i<10;i++)line(-60+4*i,-65,-54+4*i,-51,i%2?'#fbd58c':'#8b5b25',1.2);
        plate(-9,-63,61,15,'#293648');
        for(let i=0;i<4;i++)plate(-7+i*15,-61,13,11,i%2?'#ccd1cb':'#acb3b5');
        plate(-68,-72,128,5,'#e5dbba');plate(-70,-70,133,2,'#585963');
        // Thermal fins, rear radio dish and sample containers.
        for(let i=0;i<7;i++)plate(-84+i*3,-73,2,26,material(0,-73,4,26,metals));
        line(-77,-69,-77,-108,'#2a3444',1.8);oval(-77,-109,1.7,2,'#ffd392');
        plate(-44,-81,14,9,'#abb1bc');plate(-39,-103,4,23,'#cfc9af');
        ctx.save();ctx.translate(-37,-92);ctx.rotate(-.54+.38*cos(t*.43));
        ctx.beginPath();ctx.arc(0,-16,20,.44,PI-.44);ctx.fillStyle=material(0,-9,4,15,metals);ctx.fill();
        oval(0,-7,18,4,'#556270');oval(0,-8,16,1.8,'#afa891');
        line(-14,-6,0,-23,'#ebd9a8',1.5);line(14,-6,0,-23,'#e7ded3',1.7);
        oval(0,-23,3,2,'#8c5b29');ctx.restore();
        plate(-9,-81,24,10,foil);plate(-4,-85,15,4,'#929daa');
        // Mast and stereo cameras turn toward the sampling point.
        line(33,-72,33,-115,'#233040',9);line(30,-72,30,-116,'#eee1c7',4);
        line(19,-77,33,-85,'#dad6c3',3);line(29,-76,15,-69,'#292c41',2);
        for(let j=0;j<3;j++)plate(26,-89-j*9,13,3,'#485263');
        ctx.save();ctx.translate(33,-112);ctx.rotate(scan*.35+.046*sin(t*1.5));
        ctx.translate(2+scan*4,1);plate(-15,-11,32,19,material(-11,-14,11,25,metals));plate(-13,-7,28,12,'#141d2a');
        for(const a of [-7,8]){
            oval(a,-1,4.5,4.5,'#8e979f');oval(a,-1,3.4,3.4,'#071a27');oval(a-1,-2,1.7,1.3,'#82caff');
        }
        plate(-16,-13,34,2,'#fff5dc');ctx.restore();
        strut(58,-51,81,-48+12*scan);strut(81,-48+12*scan,75+17*scan,-27+19*scan);
        plate(69+17*scan,-31+19*scan,17,9,foil);
        glow(88+7*scan,-26+19*scan,13,10,'#a4f3ff',scan*.94);
        glow(56,-63,11,11,'#f58b37',pow(max(0,sin(5*t)),5));
        ctx.restore();
        const l=-16+wobble(2),m=-16+wobble(4),r=-16+wobble(6);
        strut(-57,l,-29,-35);strut(-29,-35,1,m);strut(-29,-35,13,-48);strut(13,-48,61,r);
        strut(13,-49,14,-64);
        wheel(-57,l,angle,16);wheel(1,m,angle,16);wheel(61,r,angle,16);
        ctx.restore();
    }
    const dust=list(34,()=>({phase:random(),height:random()*19,speed:random()*61}));
    function survey(t){
        // Pause at two outcrops, then turn the sample arm down to the ground.
        const s=mod(t+36,131);
        const travel=674*smooth(0,47,s)+377*smooth(58,86,s)+406*smooth(99,128,s);
        const x=65+travel, ground=a=>825+8*sin(a*.011)+6*cos(a*.023)+1.8*sin(a*.071);
        const y=ground(x);
        const k=1.11+.087*sin(x*.008);
        const scan=envelope(s,48,51,55,57)+envelope(s,87,91,95,98);
        const running=1-max(envelope(s,41,47,58,64),envelope(s,80,86,99,104));
        ctx.save();ctx.globalAlpha=envelope(s,0,15,112,124)*smooth(1460,1278,x);
        for(let j=1;j<39;j++) {
            const px=x-57-j*7+mod(travel,7),py=ground(px);
            line(px,py,px-3,py-2,'#35344575',1.6);
            line(px-9,py-9,px-13,py-10,'#22213055',1.5);
        }
        for(const b of dust) {
            const u=mod(t*.94+b.phase,1);
            glow(x-69-b.speed*u,y-3-b.height*4*u*(1-u),19,9,'#d0b79a',.12*running*(1-u));
        }
        drawRover(t,x,y,k,travel/1.1,scan);
        glow(x+97,y-1,24,5,'#d6f5ff',scan*.44);
        ctx.restore();
    }
    function draw(t,f) {
        if(f.starfield)scintillate(t);
        if(f.constellations)constellations(t);
        worlds(t,f);
        if(f.meteors)meteors(t);
        if(f.satellites)passes(t);
        if(f.observatory)observatory(t);
        if(f.rover)survey(t);
    }
    return {draw,ready,motion:['starfield','constellations','giant','moons','meteors','satellites','observatory','rover']};
});
