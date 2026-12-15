import * as T from 'three';

type Smile='gentle'|'wide'|'open';

function drawFace(ctx:CanvasRenderingContext2D, open:number, smile:Smile){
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
    ctx.fill(new Path2D('M41 -35 Q66 -49 100 -31 Q71 -42 43 -31 Z'));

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
      iris.addColorStop(1,'#cb7940');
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
    if(open && smile==='gentle') ctx.fill(new Path2D(`M81 ${top-2} Q98 ${top+3} 107 ${top-6} Q104 ${top+8} 96 ${top+11} Z`));
    ctx.restore();
  }
  oval(0,45,5,2.5,'#ecab90');
  ctx.strokeStyle='#aa5049';
  ctx.lineWidth=4;
  if(smile==='open'){
    ctx.fillStyle='#9a473f';
    ctx.fill(new Path2D('M-24 70 Q0 78 24 70 Q0 111 -24 70'));
  }else{
    ctx.stroke(new Path2D(smile==='wide' ? 'M-28 69 Q0 99 28 69' : 'M-20 76 Q0 90 20 76'));
  }
}

export function portrait(smile:Smile='gentle'){
  // Prepaint the blink in one atlas. Only the UV offset changes during play.
  const canvas=document.createElement('canvas');
  canvas.width=512;
  canvas.height=768;
  const ctx=canvas.getContext('2d')!;
  ctx.scale(.5,.5);
  ctx.translate(512,256);
  for(const open of [1,.5,0]){
    drawFace(ctx,open,smile);
    ctx.translate(0,512);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.repeat.y=1/3;
  map.offset.y=2/3;
  // Centre the illustration on +Z and keep the seam behind the hair.
  const segments=smile==='gentle' ? 40 : 24;
  const geometry=new T.SphereGeometry(1,segments,segments===40 ? 28 : 16,-Math.PI/2);
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({map}));
  mesh.scale.set(.172,.19,.159);
  mesh.position.set(0,-.012,.058);
  mesh.castShadow=true;
  return {mesh,blink(open:number){map.offset.y=Math.round(open*2)/3}};
}
