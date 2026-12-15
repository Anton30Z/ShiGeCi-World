import * as T from 'three';
import {places} from './places';
import {venues,gameAt} from './city';

type Language=0|1;
const gameNames={
  tetris:'翡翠方块','rain-drop':'词雨',builder:'汉字工坊','stroke-blitz':'水墨竞速',
  'audio-shooter':'笛声回响','tone-coaster':'声调波浪','odd-radical':'多余的部首',
  'word-chain':'词语接龙','memory-pairs':'汉字配对','quick-dialogue':'熊猫茶馆'
};

export function buildingName(id:number){
  if(id<5)return places[id];
  if(id>=15)return venues[id-15];
  const game=gameAt(id);
  return {hanzi:gameNames[game.id],name:game.title};
}

const hold=6000,turn=800;
export function signPhase(elapsed:number,reduced:boolean){
  const period=hold+(reduced?0:turn);
  const page=Math.floor(elapsed/period)%2;
  const progress=Math.max(0,(elapsed%period-hold)/turn);
  return {page,angle:Math.PI*progress*progress*(3-2*progress)};
}

// Measure the actual glyphs. Try a break at each space, keeping the biggest
// readable font that leaves room for the gilt border and the hinge.
export function fitName(text:string,width:number,height:number,measure:(line:string)=>number){
  const words=text.split(' ');
  const options=[[text],...words.slice(1).map((_,i)=>[words.slice(0,i+1).join(' '),words.slice(i+1).join(' ')])];
  return options.map(lines=>{
    const widest=Math.max(...lines.map(measure));
    const size=Math.floor(Math.min(height*(lines.length===1 ? .71 : .35),width*.91*100/widest));
    return {lines,size};
  }).sort((a,b)=>b.size-a.size)[0];
}

function atlas(w:number,h:number){
  const canvas=document.createElement('canvas');
  canvas.width=512;
  canvas.height=2*Math.round(512*h/w);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

// Both fixed halves and the hinged leaf share one draw call and one atlas.
// At the halfway point the reverse shows the lower half of the new page.
export class FlipSign extends T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>{
  private language:Language|undefined;
  private lastPage=-1;
  private lastAngle=-1;
  constructor(private readonly building:number,private readonly w:number,private readonly h:number,
              y:number,z:number,private readonly paint:string){
    const geo=new T.BufferGeometry();
    for(const [key,n] of [['position',3],['uv',2],['color',3]] as const){
      geo.setAttribute(key,new T.BufferAttribute(new Float32Array(12*n),n).setUsage(T.DynamicDrawUsage));
    }
    geo.setIndex([0,1,2,2,1,3,4,5,6,6,5,7,8,9,10,10,9,11]);
    geo.boundingSphere=new T.Sphere(new T.Vector3(),Math.hypot(w,h)/2+.02);
    super(geo,new T.MeshBasicMaterial({map:atlas(w,h),side:T.DoubleSide,vertexColors:true}));
    this.position.set(0,y,z);
    this.show(0,0,0);
  }

  private draw(page:number,text:string){
    const map=this.material.map!;
    const canvas=map.image as HTMLCanvasElement;
    const ctx=canvas.getContext('2d')!;
    const width=canvas.width,height=canvas.height/2,top=height*page;
    ctx.fillStyle=this.paint;ctx.fillRect(0,top,width,height);
    ctx.fillStyle='rgba(10,17,28,.24)';ctx.fillRect(0,top,width,height);
    ctx.strokeStyle='#ffdfa0';ctx.lineWidth=4;ctx.strokeRect(8,top+8,width-16,height-16);
    const family=page?'Arial, sans-serif':'"Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.font='bold 100px '+family;
    const {lines,size}=fitName(text,width,height,line=>ctx.measureText(line).width);
    ctx.font='bold '+size+'px '+family;
    ctx.fillStyle='#fff6d8';ctx.textAlign='center';ctx.textBaseline='middle';
    lines.forEach((line,i)=>{
      const metrics=ctx.measureText(line);
      const center=top+height*(i+.5)/lines.length;
      const offset=(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2;
      ctx.fillText(line,width/2,center+(offset||0),width*.91);
    });
    ctx.fillStyle='rgba(15,13,18,.17)';ctx.fillRect(0,top+height/2-1,width,2);
    map.needsUpdate=true;
  }

  show(language:Language,page:number,angle:number){
    if(this.language!==language){
      const title=buildingName(this.building);
      if(this.language===undefined)this.draw(0,title.hanzi);
      this.draw(1,title.name[language]);
      this.language=language;
    }
    if(this.lastPage===page&&this.lastAngle===angle)return;
    this.lastPage=page;
    this.lastAngle=angle;
    const {position,uv,color}=this.geometry.attributes;
    const half=this.h/2,next=1-page;
    const panel=(start:number,face:number,upper:boolean,y:number,z:number,shade:number)=>{
      const middle=.75-face*.5;
      for(let i=0;i<4;i++){
        const outer=i>=2;
        position.setXYZ(start+i,(i%2-.5)*this.w,outer?y:0,(outer?z:0)+(start===8 ? .006 : 0));
        uv.setXY(start+i,i%2,middle+(outer?(upper ? .25 : -.25):0));
        color.setXYZ(start+i,shade,shade,shade);
      }
    };
    const back=angle>Math.PI/2;
    panel(0,angle?next:page,true,half,0,1);
    panel(4,page,false,-half,0,1-.26*Math.sin(angle));
    if(angle)panel(8,back?next:page,!back,half*Math.cos(angle),half*Math.sin(angle),1-.55*Math.sin(angle));
    this.geometry.setDrawRange(0,angle?18:12);
    position.needsUpdate=uv.needsUpdate=color.needsUpdate=true;
  }
}
