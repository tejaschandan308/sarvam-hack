// The callable street layer. No timers, audio, scoring or permission prompts.
// The clock (seconds) belongs to the host so pauses, replays and skips are safe.
export const cues = { arrival: 3.35, departure: 5 };
export async function loadArt() {
  const art = {};
  await Promise.all(['street','auto','manju'].map(async key => {
    const img = new Image();
    img.src = new URL(key + '.webp', import.meta.url).href;
    await img.decode();
    art[key] = img;
  }));
  return art;
}
const clamp = n => Math.min(1,Math.max(0,n));
const smooth = x => clamp(x)**2 * (3-2*clamp(x));
const frac = n => n - Math.floor(n);
const noise = i => frac(Math.sin(i*74.59+43)*2634.851);
const tau = 2*Math.PI;

function light(c,x,y,r,colour,strength=1) {
  c.save();
  c.globalAlpha *= strength;
  const g = c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,colour+'ee'); g.addColorStop(.26,colour+'70'); g.addColorStop(1,colour+'00');
  c.fillStyle=g; c.fillRect(x-r,y-r,r*2,r*2);
  c.restore();
}

function drizzle(c,t,near) {
  c.save();
  c.lineWidth=near?.87:.48;
  c.strokeStyle=near?'#e8f4ff56':'#c8e7fc59';
  c.beginPath();
  for(let i=near?0:33;i<(near?33:151);i++){
    const velocity=(near?1.4:.66)+noise(i)*.34;
    const y=frac(noise(i+41)+t*velocity)*850-25;
    const x=frac(noise(i+125)-t*velocity*.216)*440-25;
    const h=(near?14:6)*(noise(i+1)+.7);
    c.moveTo(x,y); c.lineTo(x-h*.112,y+h);
  }
  c.stroke();
  c.restore();
}

function puddles(c,t) {
  c.save();
  for(let i=0;i<48;i++) {
    const p=frac(t*1.6+noise(i));
    const x=64+noise(i+10)*348, y=414+noise(i+60)*390;
    const rad=(.5+p*10)*(y-360)/320;
    c.beginPath(); c.ellipse(x,y,rad,.15*rad,0,0,tau);
    c.strokeStyle='rgba(185,226,255,'+(.45*(1-p))+')'; c.lineWidth=.65; c.stroke();
  }
  c.restore();
}

// Ground contact is projected from a lane in depth. The change of angle occurs
// on a cut through Manju's close-up. The two views never morph into each other.
function vehicle(c,art,t,back,still) {
  const p=clamp((t-.06)/2.92);
  const d=back ? 1+2.75*t*t/(1+.45*t) : 1+8.4*(1-p)**1.95;
  const z=1/d, h=(back?390:372)*z, w=.75*h;
  const speed=back ? smooth(t/.6) : 1-smooth((p-.78)/.21);
  const x=208+(back?46:-46)*z+(back?-34:73)*z*z;
  const y=382+.56*h;
  const fade=back?1-smooth((t-3.5)/1.1):1;
  if(fade<=0)return;
  c.save(); c.globalAlpha=fade;
  c.save(); c.translate(x,y-.09*h); c.scale(1,.21);
  light(c,0,0,w*.86,'#00121a'); c.restore();
  const lamps=back?[.18,.825]:[.394,.854];
  const tint=back?'#ff3417':'#ffbf50';
  const lampY=y-(back?.365:.476)*h;
  for(const lx of lamps){
    const px=x+(lx-.5)*w;
    c.save();c.translate(px,y-.04*h);c.scale(.15,1);
    light(c,0,0,h*.78,tint,.72);c.restore();
    // Uneven glints on wet asphalt follow the lamp, changing with the rain.
    c.fillStyle=tint;
    for(let i=0;i<82;i++){
      const q=i/82;
      c.globalAlpha=fade*(1-q)*(.3+.58*noise(i+Math.floor(t*12)));
      const span=w*(.017+.10*noise(i+17))*(1+q);
      c.fillRect(px-span/2+w*.07*Math.sin(i*6.9+t*2),y+h*(q*.71-.055),span,.6+z*1.25);
    }
    c.globalAlpha=fade;
  }
  const bounce=still?0:z*((.34+1.5*speed)*Math.sin(31*t)+
    (back?0:3.2*Math.exp(-6*Math.abs(t-2.93))*Math.sin((t-2.93)*18)));
  c.save();c.translate(x,y+bounce);
  if(!still)c.rotate((back?-.007:.017)*speed*Math.sin(t*5.8));
  c.drawImage(art.auto,back?768:0,0,768,1024,-w/2,-h,w,h);
  c.restore();
  for (const lx of lamps){
    const px=x+(lx-.5)*w;
    light(c,px,lampY+bounce,w*.20,tint,back?.95:.55);
    light(c,px,lampY+bounce,w*.056,back?'#ffdf9d':'#fffadd',.95);
  }
  if(speed>.01) {
    c.fillStyle='#bcf6ff';
    for(let i=0;i<54;i++){
      const f=frac(noise(i)+t*3.7),side=i%2?1:-1;
      const sy=y-(back?.018:.12)*h;
      c.globalAlpha=fade*speed*(1-f)*.72;
      c.fillRect(x+side*w*(.36+f*.27*noise(i+23)),sy-w*.056*4*f*(1-f)*noise(i+12),z*1.7,z*1.2);
    }
  }
  c.restore();
}

// Draw into any portrait canvas. Use one of arrival, departure or empty.
// The street is a backdrop only. Put meaningful controls and captions in HTML.
export function drawStreet(c, art, phase, seconds, reduced=false) {
  const w=c.canvas.width,h=c.canvas.height;
  const t=reduced?0:Math.max(0,seconds);
  c.save(); c.setTransform(w/390,0,0,h/800,0,0);
  // Preserve the street's geometry and pin the vanishing point across aspect ratios.
  const aw=art.street.width, ah=art.street.height;
  const k=Math.max(w/aw,h/ah);
  const dw=aw*k*390/w,dh=ah*k*800/h;
  c.drawImage(art.street,207.5-dw*.532,382-dh*.4775,dw,dh);
  if(!reduced){puddles(c,t);drizzle(c,t,false)}
  if(phase!=='empty')vehicle(c,art,reduced?(phase==='arrival'?3:2):t,phase==='departure',reduced);
  if(!reduced)drizzle(c,t,true);
  c.restore();
}

export const poses = ['listen','quote','surprise','laugh','deadpan','deal'];
export function drawManju(c,art,pose,x,y,size){
  const i=Math.max(0,poses.indexOf(pose));
  c.drawImage(art.manju,(i%3)*512+3,Math.floor(i/3)*512+3,506,506,x,y,size,size);
}
