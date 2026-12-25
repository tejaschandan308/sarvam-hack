// Design study for the Swalpa team. All geometry uses a 390 x 812 artboard.
const words=[
 ['Swalpa','A little','ಸ್ವಲ್ಪ',1,'auto'],['Kadime','Less','ಕಡಿಮೆ',1,'auto'],
 ['Maadi','Do / make politely','ಮಾಡಿ',1,'auto'],['Sakkare','Sugar','ಸಕ್ಕರೆ',0,'coffee'],
 ['Haaki','Put / add','ಹಾಕಿ',0,'coffee'],['Eshtu','How much?','ಎಷ್ಟು',2,'auto'],['Haakli','Shall I add?','ಹಾಕ್ಲಿ',0,'coffee']
];
const levels=['Heard','Practised','Recalled','Mastered'];
const lines=[
 {title:'Auto ride',image:'auto',roman:'Swalpa kadime maadi.',en:'Bring it down a little.',ids:[0,1,2]},
 {title:'Coffee stall',image:'coffee',roman:'Sakkare swalpa kadime haaki.',en:'A little less sugar, please.',ids:[3,0,1,4],sound:'example'},
 {title:'Coffee seller',image:'coffee',roman:'Sakkare eshtu haakli?',en:'How much sugar shall I add?',ids:[3,5,6],sound:'seller'}
];
const seed=()=>({screen:'book',word:1,all:false,scene:0,sel:1,mistake:false,choice:-1,hint:false,reveal:false,active:'',status:words.map(w=>w[3]),picked:false,remembered:false,reused:false,script:false,back:'book'});
const ink='#402511',muted='#71533f',rust='#9a3b14',leaf='#176347',cream='#fff7e7',white='#fffefa',mint='#d8eed7',tan='#edded0',honey='#ffe1a4';
let hit=[],S=seed();
const p=(x,y,w,h,r,col)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=col;c.fill()};
const disc=(x,y,r,col)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill()};
function tx(t,x,y,size=18,col=ink,align='center',max=352,weight=700){
 c.font=weight+' '+size+'px Nunito, sans-serif';c.textAlign=align;c.fillStyle=col;c.fillText(t,x,y,max)
}
function wash(a,b,y=0,h=812){let g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g}
function pad(x,y,w,h,r=22,col=white,depth=3){
 c.save();c.shadowColor='#69320319';c.shadowBlur=16;c.shadowOffsetY=7;p(x,y+depth,w,h,r,'#e5ca9e');c.restore();p(x,y,w,h,r,col)
}
function pic(key,x,y,w,h=w){c.drawImage(art[key],x,y,w,h)}
function glyph(name,x,y,size,col=ink){
 const forms={close:'M6 6l12 12M18 6 6 18',right:'M9 5l7 7-7 7',left:'M15 5l-7 7 7 7',play:'M4 9h4l5-5v16l-5-5H4z M16 8q4 4 0 8 M19 5q7 7 0 14',tick:'M4 12l5 5 11-11',arrow:'M4 12h16M13 5l7 7-7 7',up:'M5 16l7-7 7 7',bar:'M3 10v4 M8 6v12 M13 3v18 M18 7v10 M23 10v4',help:'M8 8a4 4 0 1 1 6 3q-2 1-2 4M12 19v.1'};
 c.save();c.translate(x-size/2,y-size/2);c.scale(size/24,size/24);c.lineCap=c.lineJoin='round';c.strokeStyle=col;c.lineWidth=2.4;c.stroke(new Path2D(forms[name]));c.restore()
}
function zone(label,x,y,w,h,id){hit.push({label,x,y,w,h,id})}
function button(name,y,id,green=false,x=22,w=346){
 p(x,y+4,w,57,26,green?'#114c38':'#9b3209');p(x,y,w,57,26,wash(green?'#30815e':'#e65d19',green?'#1b684a':'#c03e08',y,57));
 tx(name,x+w/2,y+36,19,'#fff', 'center',w-20);zone(name,x,y,w,61,id)
}
function link(s,x,y,w,id){tx(s,x,y+6,16,rust,'center',w-5);zone(s,x-w/2,y-23,w,46,id)}
function top(title,exit='book'){
 pad(19,26,45,45,23);glyph('left',41,48,21);zone('Back',17,24,50,50,exit);tx(title,195,55,19)
}
function sound(x,y,id,label='Hear the sentence'){
 disc(x,y,21,'#ffe5b9');glyph(S.active===id?'bar':'play',x,y,21,rust);zone(label,x-23,y-23,46,46,'audio-'+id)
}
function nav(which){
 p(0,718,390,94,0,'#fffcf5');p(0,718,390,1,0,'#ebd8b8');
 ;[['Explore','auto','explore'],['My Kannada','journal','book'],['Practise','recall','q1']].forEach(([label,img,id],i)=>{
 const x=70+125*i;if(which===id)p(x-43,725,86,46,22,'#f9e6c7');pic(img,x-22,726,44);tx(label,x,790,14,which===id?rust:muted);
 zone(label,x-58,722,116,86,id)})
}
function level(i,x,y){
 const n=S.status[i];p(x,y,85,26,13,['#eeeadf','#ffebbc','#d9eedc','#def0fa'][n]);
 tx(levels[n],x+42.5,y+18,13,[muted,'#834308',leaf,'#245379'][n])
}
function notebook(){
 p(0,0,390,191,0,wash('#bee6d5','#e8f4d3',0,198));
 tx('DAY 1   /   BENGALURU',23,48,13,leaf,'left');tx('My Kannada',21,93,33,ink,'left',235);tx(S.all?'7 words collected':'5 words today',23,124,18,leaf,'left');
 pic('pack',248,11,133);
 p(0,151,390,583,31,cream);
 p(21,170,348,48,24,'#f0e3c9');pad(S.all?195:24,173,171,41,21,white,2);
 tx('Today',110,200,16,S.all?muted:ink);tx('All words',280,200,16,S.all?ink:muted);zone('Today',21,170,174,48,'today');zone('All words',195,170,174,48,'all');
 let n=S.all?7:5, step=S.all?53:73;
 pad(18,235,354,n*step,22);
 for(let i=0;i<n;i++){
  const y=235+step*i,m=y+step/2; if(i)p(38,y,312,1,0,'#f1e5cc');
  tx(words[i][0],37,m-3,20,ink,'left');tx(words[i][1],37,m+18,15,muted,'left',163,400);
  level(i,236,m-13);glyph('right',345,m,16,muted);zone(words[i][0]+', '+words[i][1]+', '+levels[S.status[i]],19,y,350,step,'word-'+i);
 }
 button('Practise for a minute',632,'q1');nav('book')
}
function example(i,y){
 const line=lines[i];pad(18,y,354,121,21);pic(line.image,29,y+11,40);tx(line.title,78,y+37,16,muted,'left');
 if(line.sound)sound(337,y+32,line.sound);
 tx(line.roman,36,y+76,19,ink,'left',321);tx(line.en,36,y+101,16,muted,'left',316,400)
 zone('Break down '+line.title,18,y,284,121,'ex-'+i)
}
function detail(){
 const i=S.word; top('My Kannada','book');
 tx(words[i][0],195,137,40);tx(words[i][1],195,169,21,muted);
 level(i,152,190);link(S.script?words[i][2]+'   ·   Hide':'Show Kannada script',195,250,244,'script');
 const scenes=[[0,1],[0,1],[0],[1,2],[1],[2],[2]][i];
 tx('IN CONVERSATION',23,305,13,leaf,'left');scenes.forEach((n,j)=>example(n,322+j*137));
 let notes=[['Swalpa softens both requests.','You only want a small change.'],['A lower fare. Less sugar.','Kadime means less in both.'],['Maadi is a polite way to say “do”.','Kadime maadi asks for a reduction.'],['Listen for sakkare in the question.','It tells you the topic is sugar.'],['Haaki means “put” or “add” here.','Meter haaki means “turn on the meter”.'],['You can ask “Eshtu?” about a fare.','Here it asks about an amount of sugar.'],['Listen for the ending in haakli.','The seller is asking what to add.']][i];
 tx(notes[0],195,620,16,leaf);tx(notes[1],195,643,16,leaf);
 button(i===2?'Try it with Manju':'Try it at the coffee stall',695,i===2?'manju':'q3',true)
}
function explore(){
 pic('street',-33,0,456,812);pic('meet',49,310,285,257);
 pad(18,26,210,46,23);tx('Day 1  ·  Koramangala',123,55,17);
 pad(231,171,139,46,23);pic('coffee',240,176,34);tx('Darshini',317,200,16);zone('Visit the coffee stall',221,160,160,72,'seller')
 pad(14,574,362,122,26);tx('Ask for a lower fare',195,610,23);button('Talk to Manju',622,'manju');
 zone('Meet the driver',36,331,301,234,'manju');nav('explore')
}
function speech(seller){
 pic(seller?'coffeeScene':'quote',-62,0,515);
 pad(17,26,130,45,23);glyph('left',37,48,18);tx(seller?'Darshini':'Manju',93,55,18);zone('Back to Explore',15,24,135,49,'explore');
 pad(322,26,49,46,23);pic('journal',329,31,36);zone('My Kannada',322,26,49,46,'book');
 p(0,438,390,404,34,cream);tx('YOUR TURN',195,485,14,leaf);
 const ln=lines[seller?1:0];tx(seller?'Sakkare swalpa':'Swalpa kadime',195,534,32);tx(seller?'kadime haaki.':'maadi.',195,570,32);
 tx(ln.en,195,609,18,muted);
 link('What do the words mean?',195,655,262,'break');
 if(seller)sound(332,552,'example');
 button(seller?'Try without the hint':'Try it at the coffee stall',713,'q3')
}
function breakdown(){
 const a=lines[S.scene];top('Word by word','return');pic(a.image,148,79,94);
 tx(a.roman,195,207,23,ink,'center',353);tx(a.en,195,236,17,muted);
 let rows=a.ids;rows.forEach((i,j)=>{
  const y=273+69*j;
  pad(20,y,350,58,18,S.sel===i?mint:white,2);
  tx(words[i][0],37,y+36,20,ink,'left');tx(words[i][1],179,y+35,16,ink,'left',154);glyph('right',348,y+29,15);zone(words[i][0]+' means '+words[i][1],20,y,350,58,'select-'+i)
 });
 const tips=[
  ['Swalpa means a little.','It makes the change smaller.'],['Swalpa kadime means a little less.','Try it for a fare or for sugar.'],['Maadi is a polite request.','Kadime maadi means “reduce it”.'],['Sakkare means sugar.','Say it first to name what you want.'],['Haaki means “add” here.','You’re asking someone to add less.'],['Eshtu asks “how much?”','It works for prices and quantities.'],['Haakli asks “Shall I add?”','Haaki asks someone else to add it.']
 ][S.sel];const yt=rows.length>3?580:535;
 tx(tips[0],195,yt,18,leaf);tx(tips[1],195,yt+26,16,muted);link('Open '+words[S.sel][0]+' in My Kannada',195,yt+71,334,'word-'+S.sel);
 button('Back to the conversation',710,S.scene===0?'manju':'seller',true)
}
function track(n){
 pad(18,26,46,46,23);glyph('close',41,49,18);zone('Leave practice',16,24,50,50,'book');
 for(let i=0;i<3;i++)p(91+i*76,45,68,9,5,i<n?leaf:'#e8d8b9');
 tx(n+' / 3',346,55,16,muted)
}
function one(){
 track(1);pic('recall',97,89,196);
 tx('PICK THE MEANING',195,330,14,leaf);tx('Kadime',195,385,40);
 const answers=['Too much','Less','How much?'];
 answers.forEach((a,i)=>{
 const y=425+i*74,yes=S.choice===1&&i===1,no=S.choice===i&&i!==1;
 pad(26,y,338,59,20,yes?mint:no?'#ffe1d7':white);
 tx(a,195,y+37,19);if(yes)glyph('tick',326,y+29,23,leaf);if(no)glyph('close',326,y+29,19,rust);zone(a,26,y,338,59,'pick-'+i)
 });
 if(S.choice===1){tx('Yes. Kadime means less.',195,689,17,leaf);button('Next',710,'q2',true)}
 else if(S.choice>=0)tx('Think of lowering the fare. Try again.',195,689,17,rust)
}
function two(){
 track(2);pic('auto',103,100,184);
 tx('SAY IT FROM MEMORY',195,332,14,leaf);tx('How do you say',195,388,29);tx('“a little less”?',195,427,33);
 if(!S.reveal){tx('Say it aloud, then check.',195,481,18,muted);tx('No recording needed.',195,509,16,muted);button('Show the answer',690,'show')}
 else{pad(26,481,338,83,24,mint);tx('Swalpa kadime',195,533,27,leaf);tx('How did that go?',195,621,18);button('I remembered',647,'remember',true);link('I needed the answer',195,750,266,'again')}
}
function three(){
 pic('coffeeScene',-32,0,454);p(0,390,390,455,32,cream);
 pad(18,26,46,46,23);glyph('close',41,49,18);zone('Leave practice',16,24,50,50,'book');
 pad(283,26,89,46,23);tx('3 / 3',327,55,17);
 pad(31,287,328,74,24);tx('How much sugar',54,318,18,ink,'left');tx('shall I add?',54,341,18,ink,'left');sound(319,324,'seller','Replay the seller');
 tx('AT THE COFFEE STALL',195,437,14,leaf);tx('Ask for less sugar',195,487,29);
 if(!S.reveal){
  if(!S.hint){tx('Say it aloud in Kannada.',195,538,18,muted);link('Give me a hint',195,615,238,'hint')}
  else{pad(28,523,334,106,20,honey);tx('Sugar is sakkare.',195,561,19);tx('Reuse “a little less” from the auto.',195,596,16)}
  button('Check my answer',689,'show');tx('Self-check  ·  No recording',195,789,14,muted);
 }else{
  pad(22,514,346,100,20);tx('Sakkare swalpa',44,554,22,ink,'left');tx('kadime haaki.',44,582,22,ink,'left');sound(322,565,'example');
  tx('Did you use “swalpa kadime”?',195,652,17,muted);
  button(S.hint?'Yes, with a hint':'Yes, from memory',675,'used',true);link('Still practising',195,772,230,'learning')
 }
}
function end(){
 p(0,0,390,812,0,wash('#d8f1d7',cream,0,485));pic('joy',84,59,222);
 tx('PRACTICE COMPLETE',195,323,14,leaf);tx(S.reused?'One phrase, two uses':'A little more practice',195,373,29);
 tx('Swalpa kadime',195,417,22,leaf);tx('A little less',195,446,17,muted);
 pad(19,479,352,139,23);[0,1].forEach((i)=>{pic(lines[i].image,35,491+i*62,45);tx(i?'Less sugar':'A lower fare',97,519+i*62,18,ink,'left');glyph('right',343,514+i*62,16);zone('View '+lines[i].title,19,483+i*64,352,64,'ex-'+i)});
 tx(S.reused&&!S.hint?'You remembered it on your own.':'Keep practising this phrase.',195,663,16,muted);
 button('See my words',689,'book',true);link('Practise again',195,783,230,'q1')
}
const views={book:notebook,detail,explore,manju:()=>speech(false),seller:()=>speech(true),split:breakdown,q1:one,q2:two,q3:three,done:end};
function draw(){hit=[];c.save();c.setTransform(2,0,0,2,0,0);p(0,0,390,812,0,cream);views[S.screen]();c.restore();return hit}
function route(id){
 if(id.startsWith('audio-'))return id.slice(6);
 S.active='';
 if(id==='all'||id==='today')S.all=id==='all';
 else if(id.startsWith('word-')){S.word=+id.slice(5);S.script=false;S.screen='detail'}
 else if(id==='script')S.script=!S.script;
 else if(id==='break'||id.startsWith('ex-')){S.back=S.screen;S.scene=id==='break'?+(S.screen==='seller'):+id.slice(3);S.sel=S.scene===2?5:1;S.screen='split'}
 else if(id==='return')S.screen=S.back;
 else if(id.startsWith('select-'))S.sel=+id.slice(7);
 else if(id==='q1'){Object.assign(S,{choice:-1,reveal:false,hint:false,remembered:false,reused:false,screen:id})}
 else if(id.startsWith('pick-')){S.choice=+id.slice(5);if(S.choice===1)S.picked=true}
 else if(id==='show'){S.reveal=true;if(S.screen==='q3')return 'example'}
 else if(id==='hint')S.hint=true;
 else if(id==='remember'||id==='again'||id==='q3'){
  S.remembered=id==='remember';S.reveal=false;S.hint=false;S.screen='q3';
  if(S.remembered)for(let i of [0,1])S.status[i]=Math.max(2,S.status[i]);
  return 'seller'
 }else if(id==='used'||id==='learning'){
  S.reused=id==='used';S.screen='done';
  if(S.reused)for(let i of [0,1])S.status[i]=Math.max(S.status[i],S.hint?1:2)
 }else if(views[id])S.screen=id;
}
