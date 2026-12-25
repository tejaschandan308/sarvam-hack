// 14-second art direction reel. Game code should use street.mjs directly.
import {drawStreet,drawManju} from './street.mjs';
const paper='#fff4d9', gold='#ffcb12',ink='#042126';
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>1-(1-clamp(x))**3;
function label(c,s,x,y,sz,colour=paper,weight='bold',face='Arial, sans-serif',align='center'){
  c.fillStyle=colour; c.font=weight+' '+sz+'px '+face; c.textAlign=align;
  c.fillText(s,x,y,358);
}
function shade(c,y1,y2,strength) {
  const g=c.createLinearGradient(0,y1,0,y2);
  g.addColorStop(0,'rgba(0,14,19,0)');g.addColorStop(1,'rgba(0,14,19,'+strength+')');
  c.fillStyle=g;c.fillRect(0,0,390,800);
}
function topper(c){
  label(c,'B E N G A L U R U    /    0 1',195,47,11,gold);
  c.save(); c.translate(195,136); c.rotate(-.065);
  label(c,'Swalpa',0,0,92,paper,'italic bold','Georgia, serif');
  c.strokeStyle=gold;c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(-87,17);
  c.quadraticCurveTo(-7,8,97,13);c.stroke();c.restore();
}
function ticket(c,t){
  c.save();
  const appear=ease((t-2.42)/.52);
  c.translate(195,642+315*(1-appear)); c.rotate(-.055);
  c.shadowColor='#00141fbb';c.shadowBlur=16;c.shadowOffsetY=9;
  c.fillStyle=paper;c.beginPath();
  for(let i=0;i<=72;i++)c.lineTo(-144+4*i,-106+i%2*4);
  for(let i=72;i>=0;i--)c.lineTo(-144+4*i,106-i%2*4);
  c.fill(); c.shadowBlur=c.shadowOffsetY=0;c.shadowColor='transparent';
  label(c,'K O R A M A N G A L A',0,-69,15,ink);
  c.strokeStyle='#426460';c.setLineDash([3,3]);c.beginPath();c.moveTo(-121,-52);c.lineTo(121,-52);c.stroke();c.setLineDash([]);
  for (const [i,pair] of [['Opening fare','₹250'],['Bluffs','2'],['Distance','0 km']].entries()){
    label(c,pair[0],-119,-25+i*26,16,ink,'normal','Arial, sans-serif','left');
    label(c,pair[1],119,-25+i*26,16,ink,'bold','Arial, sans-serif','right');
  }
  if(t>3.13){
    const k=1+.85*(1-ease((t-3.13)/.16));c.translate(20,62);c.scale(k,k);c.rotate(-.07);
    c.strokeStyle='#c13d22';c.lineWidth=2.8;c.strokeRect(-97,-20,194,41);
    label(c,'WALKING',0,12,33,'#c13d22','bold','Arial, sans-serif');
  }
  c.restore();
}
export function frame(c,art,t) {
  const scale=c.canvas.width/390;
  c.save();c.setTransform(scale,0,0,c.canvas.height/800,0,0);
  c.fillStyle=ink;c.fillRect(0,0,390,800);
  if(t<3.45){
    drawStreet(c,art,'arrival',t);
    shade(c,320,0,.67);shade(c,540,787,.98);
    topper(c);
    label(c,'He wants ₹250.',195,687,36);
    label(c,'Aim for ₹120.',195,729,36,gold);
  }else if(t<9){
    const pose=t<4.48?'quote':t<5.7?'listen':t<6.05?'surprise':t<7.03?'quote':t<8.2?'listen':'deadpan';
    const price=Math.round(250-30*ease((t-6.05)/.38));
    const player=pose==='listen'||pose==='surprise';
    drawManju(c,art,pose,-62,127,514);
    shade(c,280,127,1); shade(c,447,623,1);
    label(c,'K O R A M A N G A L A',195,49,13,gold);
    c.fillStyle='#071315'; c.strokeStyle='#c69c61';c.lineWidth=2;
    c.beginPath();c.roundRect(108,77,174,79,9);c.fill();c.stroke();
    label(c,'₹'+price,195,135,51,paper,'bold','Arial, sans-serif');
    const a=t<4.48?['Innoora aivattu.','₹250.']:t<6.05?['Beda bidi, bere auto nodteeni.', 'I’ll find another auto.']:t<7.03?['Sari bidi, innoora ippattu.', 'Alright, ₹220.']:t<8.2?['Beda bidi, bere auto nodteeni.', 'I’ll find another auto.']:['…',''];
    label(c,player?'Y O U':'M A N J U',195,647,13,gold);
    label(c,a[0],195,695,a[0]==='…'?42:24);
    label(c,a[1],195,734,21,'#bdd4cb','normal');
  }else{
    const dt=t-9;
    drawStreet(c,art,'departure',dt);
    shade(c,332,5,.83);shade(c,527,800,.65);
    c.save(); c.globalAlpha=ease((dt-1.4)/.41);
    label(c,'He called',195,118,53);
    label(c,'your bluff.',195,171,53,gold);
    c.restore();
    if(dt>2.42) ticket(c,dt);
  }
  c.restore();
}
