import * as T from 'three';
import {Model} from './mesh';

export function ink(m:Model){
  const raw=m.finish();
  raw.material.dispose();
  const geo=raw.geometry;
  geo.computeVertexNormals();
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float light=dot(reflectedLight.directDiffuse,vec3(0.3333))/max(.001,dot(diffuseColor.rgb,vec3(.3333)));
      outgoingLight=diffuseColor.rgb*mix(vec3(.52,.61,.65),vec3(1.02,1.0,.94),smoothstep(.09,.13,light));
      #include <opaque_fragment>
    `);
  };
  const mesh=new T.Mesh(geo,mat);
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}

// A depth discontinuity draws a fine ink silhouette, while a weaker colour
// threshold catches window frames and seams without outlining every triangle.
export function comic(renderer:T.WebGLRenderer){
  const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),colorSpace:T.SRGBColorSpace});
  const pass=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,2);
  const texel=new T.Vector2();
  const material=new T.ShaderMaterial({uniforms:{image:{value:target.texture},depth:{value:target.depthTexture},px:{value:texel},clock:{value:0},pan:{value:0}},
    vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 v;
    uniform sampler2D image,depth;
    uniform vec2 px;
    uniform float clock,pan;
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      vec4 k=fract(sin(dot(i,vec2(17.,61.))+vec4(0.,17.,61.,78.))*4321.);
      return mix(mix(k.x,k.y,f.x),mix(k.z,k.w,f.x),f.y);
    }
    void main(){
      float d=texture2D(depth,v).r;
      vec3 c=texture2D(image,v).rgb;
      vec2 x=vec2(px.x,0.),y=vec2(0.,px.y);
      float edge=0.;
      for(int i=0;i<4;i++){
        vec2 u=v+(i==0?x:i==1?-x:i==2?y:-y);
        float diff=d-texture2D(depth,u).r;
        edge=max(edge,smoothstep(.018,.08,diff/max(1.-d,.0002)));
        edge=max(edge,.62*smoothstep(.22,.55,length(c-texture2D(image,u).rgb)));
      }
      if(d>=.99999){
        vec2 p=vec2(v.x*px.y/px.x+pan+clock*.009,v.y)*vec2(3.,11.);
        p.y+=sin(p.x*1.9)*.4;
        float n=noise(p)+.31*noise(p*2.3)+.09*noise(p*6.)+.025*noise(p*22.);
        float a=smoothstep(.825,.833,n);
        c=mix(vec3(.133,.53,.516),vec3(.338,.806,.685),a);
        c+=.06*(1.-v.y);
        edge=max(edge,.58*(1.-smoothstep(.001,.009,abs(n-.829))));
      }
      gl_FragColor=vec4(mix(c,vec3(.018,.029,.046),edge*.91),1.);
      #include <colorspace_fragment>
    }`});
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),material);pass.add(quad);
  return {
    resize(w:number,h:number){
      target.setSize(w,h);texel.set(1/w,1/h);
    },
    draw(scene:T.Scene,cam:T.Camera,time:number,pan:number){
      material.uniforms.clock.value=time;material.uniforms.pan.value=pan;
      renderer.setRenderTarget(target);renderer.render(scene,cam);
      renderer.setRenderTarget(null);renderer.render(pass,camera);
    },
    dispose(){quad.geometry.dispose();material.dispose();target.dispose();}
  };
}
