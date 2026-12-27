// Жидкий металл: капли хрома сливаются и тянутся за курсором (raymarching, WebGL)
(() => {
const FRAG = `precision highp float;
uniform vec2 res, center, mouse; uniform float t, zoom;
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float map(vec3 p){
  float d=length(p)-.95+.08*sin(3.*p.x+t)*sin(3.*p.y+t*1.3)*sin(3.*p.z+t*.7);
  for(int i=0;i<5;i++){float f=float(i);
    vec3 c=vec3(sin(t*.41+f*2.4)*1.55,cos(t*.53+f*1.7)*1.05,sin(t*.37+f*3.1)*.5);
    d=smin(d,length(p-c)-(.36+.12*sin(f*5.)),.95);}
  return smin(d,length(p-vec3(mouse,.6))-.28,.7);
}
vec3 env(vec3 r){
  float y=r.y+.07*sin(r.x*3.+t*.25), az=atan(r.x,r.z);
  float sky=mix(1.,.3,smoothstep(.02,.45,y))+smoothstep(.55,.62,y)*.75;
  float ground=mix(.015,.46,smoothstep(.05,.45,-y))*mix(1.,.3,smoothstep(.6,.95,-y))+.8*(1.-smoothstep(.035,.09,abs(y+.52-.08*sin(az*2.))));
  float v=mix(ground,sky,smoothstep(-.012,.012,y));
  v+=1.1*(1.-smoothstep(.09,.13,abs(az-1.25)))*step(abs(y),.75);
  v+=.7*(1.-smoothstep(.04,.07,abs(az+1.9)))*step(abs(y),.6);
  v*=1.-.8*(1.-smoothstep(.1,.3,abs(az+.75)))*step(-.3,y);
  return vec3(v)*vec3(.975,.985,1.);
}
void main(){
  vec2 uv=(gl_FragCoord.xy-center*res)/min(res.x,res.y)*zoom;
  vec3 ro=vec3(0,0,5), rd=normalize(vec3(uv,-1.5));
  float b=dot(ro,rd); if(b*b-dot(ro,ro)+9.<0.) discard;
  float s=2.; 
  for(int i=0;i<56;i++){
    vec3 p=ro+rd*s; float d=map(p);
    if(d<.004){
      vec2 e=vec2(1,-1)*.004;
      vec3 n=normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));
      vec3 q=reflect(rd,n), col=env(q);
      float k=.06; bool hit=false;
      for(int j=0;j<20;j++){float h=map(p+q*k); if(h<.003){hit=true;break;} k+=max(h,.03); if(k>3.) break;}
      if(hit){vec3 o=p+q*k;
        vec3 m=normalize(e.xyy*map(o+e.xyy)+e.yyx*map(o+e.yyx)+e.yxy*map(o+e.yxy)+e.xxx*map(o+e.xxx));
        col=env(reflect(q,m))*.8;}
      col=mix(col,vec3(1.),pow(1.-max(dot(-rd,n),0.),5.)*.6);
      gl_FragColor=vec4(smoothstep(-.05,1.08,col),1.); return;
    }
    s+=d*.8; if(s>8.) break;
  }
  discard;
}`;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pointer = { x: -1, y: -1 };
addEventListener('pointermove', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });

document.querySelectorAll('.liq').forEach((canvas) => {
  const gl = canvas.getContext('webgl', { antialias: false });
  if (!gl) return;
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}'));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.error(gl.getShaderInfoLog(gl.getAttachedShaders(program)[1])); return; }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = (n) => gl.getUniformLocation(program, n);
  const [res, center, mouse, time, zoom] = ['res', 'center', 'mouse', 't', 'zoom'].map(u);
  let visible = false, mx = 0, my = 0, frame = 0;

  const draw = (now) => {
    frame = 0;
    const box = canvas.getBoundingClientRect();
    const scale = box.width > 700 ? 0.85 : 1;
    const w = Math.round(box.width * scale), h = Math.round(box.height * scale);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    const narrow = box.width < 1000 && canvas.dataset.x !== '.5';
    const inside = pointer.y > box.top && pointer.y < box.bottom;
    mx += ((inside ? (pointer.x / box.width - 0.5) * 4 : 0) - mx) * 0.05;
    my += ((inside ? (0.5 - (pointer.y - box.top) / box.height) * 3 : 0) - my) * 0.05;
    gl.uniform2f(res, w, h);
    gl.uniform2f(center, narrow ? 0.5 : +canvas.dataset.x, narrow ? 0.2 : +canvas.dataset.y);
    gl.uniform2f(mouse, mx, my);
    gl.uniform1f(time, calm ? 4 : now * 0.001);
    gl.uniform1f(zoom, box.width < 700 ? 1.55 : 1.25);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (visible && !calm) frame = requestAnimationFrame(draw);
  };
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !frame) frame = requestAnimationFrame(draw);
  }).observe(canvas);
});
})();
