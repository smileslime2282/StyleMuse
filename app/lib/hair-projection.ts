// A small WebGL renderer for a *front-texture* curved mesh. It does not reconstruct unseen hair.
// Coordinates are normalized to the source face and the current tracked face.
export type HairAnchor={x:number;y:number;width:number;height:number;roll:number;yaw:number;pitch:number};
export function createHairProjection(canvas:HTMLCanvasElement,portrait:HTMLCanvasElement,base:HairAnchor){
 const gl=canvas.getContext("webgl",{alpha:true,antialias:true,premultipliedAlpha:false});
 if(!gl)return null;
 const vertex=`attribute vec3 aPosition;
 attribute vec2 aUV;
 uniform vec2 uCenter,uScale,uSize;
 uniform vec3 uPose;
 varying vec2 vUV;
 void main(){
   vec3 p=aPosition;
   float cy=cos(uPose.x),sy=sin(uPose.x),cp=cos(uPose.y),sp=sin(uPose.y);
   p=vec3(cy*p.x+sy*p.z,p.y,-sy*p.x+cy*p.z);
   p=vec3(p.x,cp*p.y-sp*p.z,sp*p.y+cp*p.z);
   float perspective=1.0/max(.76,1.0-p.z*.13);
   vec2 xy=p.xy*perspective*uScale;
   float cr=cos(uPose.z),sr=sin(uPose.z);
   xy=vec2(cr*xy.x-sr*xy.y,sr*xy.x+cr*xy.y)+uCenter;
   gl_Position=vec4(2.0*xy.x/uSize.x-1.0,1.0-2.0*xy.y/uSize.y,0.0,1.0);
   vUV=aUV;
 }`;
 const fragment=`precision mediump float;
 varying vec2 vUV;
 uniform sampler2D uHair;
 void main(){gl_FragColor=texture2D(uHair,vUV);}`;
 const shader=(type:number,source:string)=>{const s=gl.createShader(type);if(!s)return null;gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);return null;}return s;};
 const vs=shader(gl.VERTEX_SHADER,vertex),fs=shader(gl.FRAGMENT_SHADER,fragment);
 if(!vs||!fs){if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs);return null;}
 const program=gl.createProgram();if(!program){gl.deleteShader(vs);gl.deleteShader(fs);return null;}
 gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
 gl.deleteShader(vs);gl.deleteShader(fs);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);return null;}
 const buffer=gl.createBuffer(),texture=gl.createTexture();
 if(!buffer||!texture){if(buffer)gl.deleteBuffer(buffer);if(texture)gl.deleteTexture(texture);gl.deleteProgram(program);return null;}
 // Curved front sheet: only the observed image supplies texture. No invented rear strands.
 const grid=24,vertices:number[]=[];
 const c=Math.cos(-base.roll),s=Math.sin(-base.roll);
 function point(i:number,j:number){
  const u=i/grid,v=j/grid,px=u*portrait.width-base.x,py=v*portrait.height-base.y;
  const x=(px*c-py*s)/base.width,y=(px*s+py*c)/base.height;
  const z=.32*Math.max(0,1-(x/1.1)**2-((y+.22)/1.35)**2);
  return [x,y,z,u,v];
 }
 for(let j=0;j<grid;j++)for(let i=0;i<grid;i++){
  const a=point(i,j),b=point(i+1,j),c=point(i,j+1),d=point(i+1,j+1);
  vertices.push(...a,...b,...c,...b,...d,...c);
 }
 gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
 const position=gl.getAttribLocation(program,"aPosition"),uv=gl.getAttribLocation(program,"aUV");
 gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,3,gl.FLOAT,false,20,0);
 gl.enableVertexAttribArray(uv);gl.vertexAttribPointer(uv,2,gl.FLOAT,false,20,12);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,0);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,portrait);
 gl.uniform1i(gl.getUniformLocation(program,"uHair"),0);gl.clearColor(0,0,0,0);
 // Straight-alpha texture on transparent canvas; no double multiplication of the hairline.
 gl.disable(gl.BLEND);
 const center=gl.getUniformLocation(program,"uCenter"),scale=gl.getUniformLocation(program,"uScale"),size=gl.getUniformLocation(program,"uSize"),pose=gl.getUniformLocation(program,"uPose");
 let closed=false;
 function clear(){if(!closed){gl!.viewport(0,0,canvas.width,canvas.height);gl!.clear(gl!.COLOR_BUFFER_BIT);}}
 return {
  clear,
  draw(a:HairAnchor,w:number,h:number){
   if(closed||gl.isContextLost())return;
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
   clear();
   const yaw=Math.max(-.55,Math.min(.55,(a.yaw-base.yaw)*1.25)),pitch=Math.max(-.28,Math.min(.28,(a.pitch-base.pitch)*.8));
   gl.useProgram(program);gl.uniform2f(center,a.x,a.y);gl.uniform2f(scale,a.width/Math.max(.86,Math.cos(yaw)),a.height);gl.uniform2f(size,w,h);gl.uniform3f(pose,yaw,pitch,a.roll);
   gl.drawArrays(gl.TRIANGLES,0,vertices.length/5);
  },
  close(){if(closed)return;clear();closed=true;gl.deleteTexture(texture);gl.deleteBuffer(buffer);gl.deleteProgram(program);}
 };
}
