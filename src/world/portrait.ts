import * as T from 'three';

const features={
  tea:{iris:'#35897a',eye:.91,lashes:true,smile:'soft'},
  market:{iris:'#976439',eye:.65,lashes:false,smile:'wide'},
  station:{iris:'#517497',eye:.82,lashes:false,smile:'soft'},
  home:{iris:'#ae5862',eye:1.06,lashes:true,smile:'wide'},
  gentle:{iris:'#cb7940',eye:1,lashes:true,smile:'soft'},
  dimple:{iris:'#a9513b',eye:1.06,lashes:true,smile:'open'},
  calm:{iris:'#4a8794',eye:.67,lashes:false,smile:'soft'},
  sunny:{iris:'#bc7243',eye:.86,lashes:true,smile:'wide'},
  round:{iris:'#967058',eye:.81,lashes:false,smile:'open'},
  almond:{iris:'#398274',eye:.78,lashes:true,smile:'soft'}
};
type Profile=keyof typeof features;

function drawFace(ctx:CanvasRenderingContext2D, open:number, profile:Profile, mouth=0){
  const {iris:color,eye:height,lashes,smile}=features[profile];
  const skin=ctx.createLinearGradient(0,-95,0,155);
  skin.addColorStop(0,'#edaf92');
  skin.addColorStop(.42,'#ffdbc0');
  skin.addColorStop(.68,'#ffdfc7');
  skin.addColorStop(1,'#f4b498');
  ctx.fillStyle=skin;
  ctx.fillRect(-512,-256,1024,512);
  ctx.lineCap='round';

  function oval(x:number,y:number,w:number,h:number,color:string|CanvasGradient){
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.ellipse(x,y,w,h,0,0,2*Math.PI);
    ctx.fill();
  }
  for(const side of [-1,1]){
    ctx.save();
    ctx.scale(side,1);
    const blush=ctx.createRadialGradient(92,45,0,92,45,44);
    blush.addColorStop(0,'rgba(250,104,98,.36)');
    blush.addColorStop(1,'rgba(250,104,98,0)');
    ctx.fillStyle=blush;
    ctx.fillRect(48,1,88,88);
    ctx.fillStyle='#644039';
    if(!lashes)ctx.fill(new Path2D('M36 -38 L96 -42 L101 -36 L40 -30 Z'));
    else ctx.fill(new Path2D('M41 -35 Q66 -49 100 -31 Q71 -42 43 -31 Z'));

    if(profile==='sunny'||profile==='home')for(const [x,y] of [[71,42],[87,48],[105,39]])oval(x,y,2.6,2.6,'#b9735b');
    ctx.save();
    ctx.scale(1,height);
    // Clip the iris under the moving upper lid.
    const top=12-32*open;
    const lash=new Path2D(`M41 10 Q55 ${top-10} 80 ${top} Q94 ${top+1} 99 6`);
    if(open){
      ctx.save();
      const eye=new Path2D(lash);
      eye.quadraticCurveTo(80,40,41,12);
      ctx.fillStyle='#fffaf1';
      ctx.fill(eye);
      ctx.clip(eye);
      const iris=ctx.createLinearGradient(0,-8,0,24);
      iris.addColorStop(0,'#34222a');
      iris.addColorStop(1,color);
      oval(68,1,21,24,iris);
      oval(68,0,12,16,'#281e29');
      oval(68-side*9,-7,6,6,'#fffefa');
      oval(68+side*10,12,3,3,'#ffe29e');
      ctx.restore();
    }
    ctx.strokeStyle='#37212a';
    ctx.lineWidth=5;
    ctx.stroke(open ? lash : new Path2D('M42 8 Q73 23 101 5'));
    ctx.fillStyle=ctx.strokeStyle;
    if(open && lashes) ctx.fill(new Path2D(`M81 ${top-2} Q98 ${top+3} 107 ${top-6} Q104 ${top+8} 96 ${top+11} Z`));
    ctx.restore();
    if(profile==='round'){
      ctx.strokeStyle='#433443';
      ctx.lineWidth=5;
      ctx.beginPath();
      ctx.arc(70,4,42,0,Math.PI*2);
      ctx.stroke();
      ctx.stroke(new Path2D('M0 2 L28 2 M112 0 L157 -9'));
    }
    ctx.restore();
  }
  oval(0,45,5,2.5,'#ecab90');
  ctx.strokeStyle='#aa5049';
  ctx.lineWidth=4;
  if(profile==='market'){
    ctx.fillStyle='#594039';
    for(const side of [-1,1]){
      ctx.save();
      ctx.scale(side,1);
      ctx.fill(new Path2D('M0 56 Q12 45 30 55 Q45 64 55 59 Q42 79 0 62'));
      ctx.restore();
    }
    ctx.translate(0,6);
  }
  if(mouth){
    ctx.fillStyle='#883e40';
    if(mouth===3){
      ctx.fill(new Path2D('M-35 68 Q0 77 35 68 Q0 118 -35 68'));
      ctx.fillStyle='#fff3df';
      ctx.fill(new Path2D('M-31 70 Q0 78 31 70 Q0 90 -31 70'));
    }else{
      oval(0,80,mouth===1 ? 14 : 20,mouth===1 ? 6 : 14,'#883e40');
      if(mouth===2)oval(0,87,11,5,'#ee9390');
    }
  }else if(smile==='open'){
    ctx.fillStyle='#9a473f';
    ctx.fill(new Path2D('M-24 70 Q0 78 24 70 Q0 111 -24 70'));
  }else{
    ctx.stroke(new Path2D(smile==='wide' ? 'M-28 69 Q0 99 28 69' : 'M-20 76 Q0 90 20 76'));
  }
}

// A column per mouth shape and a row per blink. Only one host is visible at a time.
function faceAtlas(columns:number,segments:number){
  const canvas=document.createElement('canvas');
  canvas.width=512*columns;
  canvas.height=768;
  const ctx=canvas.getContext('2d')!;
  const map=new T.CanvasTexture(canvas);
  function paint(profile:Profile){
    for(let column=0;column<columns;column++){
      for(let row=0;row<3;row++){
        ctx.setTransform(.5,0,0,.5,512*column+256,256*row+128);
        drawFace(ctx,1-row*.5,profile,column);
      }
    }
    map.needsUpdate=true;
  }
  map.colorSpace=T.SRGBColorSpace;
  map.repeat.set(1/columns,1/3);
  map.offset.y=2/3;
  // Centre the illustration on +Z and keep the seam behind the hair.
  const geometry=new T.SphereGeometry(1,segments,segments===40 ? 28 : 16,-Math.PI/2);
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({map}));
  function pose(open:number,column=0){
    map.offset.set(column/columns,Math.round(open*2)/3);
  }
  return {mesh,paint,pose};
}

export function portrait(profile:Profile='gentle'){
  const {mesh,paint,pose}=faceAtlas(1,profile==='gentle' ? 40 : 24);
  paint(profile);
  mesh.scale.set(.172,.19,.159);
  mesh.position.set(0,-.012,.058);
  mesh.castShadow=true;
  return {mesh,blink:pose};
}

export function hostPortrait(){
  const {mesh,paint,pose}=faceAtlas(4,40);
  mesh.scale.set(.268,.291,.252);
  mesh.position.set(0,-.023,.067);
  let current:Profile|undefined;
  function animate(key:string,t:number,talking:boolean,happy:boolean){
    const profile=key==='market'||key==='station'||key==='home' ? key : 'tea';
    if(current!==profile){
      paint(profile);
      current=profile;
    }
    const blink=Math.min(1,Math.abs(t%3.4-1.41)*11);
    const speech=Math.round(1+Math.sin(t*17));
    pose(blink,talking ? speech : happy ? 3 : 0);
  }
  return {mesh,animate};
}
