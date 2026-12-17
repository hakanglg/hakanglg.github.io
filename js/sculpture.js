// Parametric closed tubes. Each vertex is a pair of angles along and around the curve.
function sculpture(canvas) {
  const hero = !canvas.hasAttribute("data-form");
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true });
  if (!gl) return;
  const program = gl.createProgram();
  function shader(type, source) {
    const unit = gl.createShader(type);
    gl.shaderSource(unit, source);
    gl.compileShader(unit);
    if (!gl.getShaderParameter(unit, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(unit));
    gl.attachShader(program, unit);
  }
  shader(
    gl.VERTEX_SHADER,
    `
precision highp float;
attribute vec2 uv;
uniform float time,form;
uniform vec3 turn;
varying vec3 N,P;
varying float occlusion;
mat2 rotate(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
vec3 curve(float a){
 float r=0.49+0.235*cos(3.*a);
 vec3 p=vec3(r*cos(2.*a),r*sin(2.*a),.265*sin(3.*a));
 if(form>0.5)p=vec3(.62*cos(a),.39*sin(2.*a),.32*sin(a));
 if(form>1.5)p=vec3(.57*cos(a),.57*sin(a),.29*sin(4.*a));
 return p;
}
vec3 surface(float u,float v){
 vec3 c=curve(u);
 vec3 t=normalize(curve(u+.002)-curve(u-.002));
 vec3 b=normalize(cross(t,vec3(0.,0.,1.)));
 vec3 n=cross(t,b);
 float w=v+2.*u+time*.18;
 float radius=(form<.5?.188:.235)+.034*sin(5.*u+time*.41)+.017*cos(3.*w+sin(u*3.+time*.32))+.009*sin(5.*w-u);
 return c+radius*(cos(v)*b+sin(v)*n);
}
vec3 pose(vec3 p){
 p.yz=rotate(turn.x)*p.yz;
 p.xz=rotate(turn.y)*p.xz;
 p.xy=rotate(turn.z)*p.xy;
 return p;
}
void main(){
 float u=uv.x,v=uv.y;
 vec3 p=surface(u,v);
 vec3 du=surface(u+.001,v)-surface(u-.001,v);
 vec3 dv=surface(u,v+.001)-surface(u,v-.001);
 vec3 normal=normalize(cross(dv,du));
 float shadow=0.;
 for(int i=0;i<24;i++){
 vec3 d=curve(float(i)*.26179939)-p;
 shadow+=max(0.,dot(normal,normalize(d)))*.028/(dot(d,d)+.045);
 }
 occlusion=exp(-shadow*.92);
 N=pose(normal);
 P=pose(p);
 gl_Position=vec4(P.xy,-P.z,1.);
}`,
  );
  shader(
    gl.FRAGMENT_SHADER,
    `
precision highp float;
varying vec3 N,P;
varying float occlusion;
float panel(float x,float width,float blur){return 1.-smoothstep(width,width+blur,abs(x));}
void main(){
 vec3 n=normalize(N);
 vec3 eye=normalize(vec3(-P.xy*.24,1.));
 vec3 r=reflect(-eye,n);
 float rim=1.-abs(dot(n,eye));
 float h=r.y+.24*r.x+.13*sin(5.*r.x+3.*r.z+P.y*3.);
 vec3 col=vec3(.027,.029,.045);
 col+=vec3(.54,.56,.64)*smoothstep(-.18,.8,h);
 col+=vec3(.46,.48,.55)*panel(h-.51,.095,.26);
 col+=vec3(.94,.96,1.)*panel(h-.37,.018,.025);
 col+=vec3(.36,.37,.44)*panel(h+.38,.015,.21);
 col+=vec3(.8,.81,.84)*panel(h+.44,.024,.04)*smoothstep(-.6,.4,r.x);
 col+=vec3(.58,.62,.79)*panel(r.x+.73+.28*r.y,.025,.16);
 col+=vec3(.98,.97,1.)*panel(r.x+.76+.28*r.y,.018,.023);
 col+=vec3(.35,.27,.85)*panel(r.x-.69-.12*r.z,.04,.22);
 col+=vec3(.9,.92,1.)*panel(r.x-.68-.12*r.z,.01,.04);
 col+=vec3(.48,.41,.95)*panel(h+.77,.01,.13);
 col+=vec3(.5,.56,.63)*pow(rim,3.);
 col=pow(col,vec3(1.19))*occlusion*.87;
 col+=vec3(.86,.85,.98)*pow(rim,9.);
 gl_FragColor=vec4(col,1.);
}`,
  );
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const rows = 360,
    cols = 80,
    points = [],
    indices = [];
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols; j++) {
      points.push((i / rows) * 2 * Math.PI, (j / cols) * 2 * Math.PI);
      if (i < rows && j < cols) {
        const k = i * (cols + 1) + j,
          b = k + cols + 1;
        indices.push(k, k + 1, b, b, k + 1, b + 1);
      }
    }
  function buffer(target, data) {
    gl.bindBuffer(target, gl.createBuffer());
    gl.bufferData(target, data, gl.STATIC_DRAW);
  }
  buffer(gl.ARRAY_BUFFER, new Float32Array(points));
  buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices));
  const uv = gl.getAttribLocation(program, "uv");
  gl.enableVertexAttribArray(uv);
  gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.DEPTH_TEST);
  const uniform = (name) => gl.getUniformLocation(program, name);
  const time = uniform("time"),
    turn = uniform("turn"),
    form = uniform("form");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let x = 0,
    y = 0,
    tx = 0,
    ty = 0,
    last = 0,
    t = 0,
    index = Number(canvas.dataset.form || 0),
    active = true,
    frame;
  function draw(now) {
    frame = 0;
    if (!active) return;
    if (!reduced.matches && now - last < 32) {
      request();
      return;
    }
    if (!reduced.matches) t += Math.min(0.05, (now - last) / 1000);
    last = now;
    x += (tx - x) * 0.085;
    y += (ty - y) * 0.085;
    const scroll = reduced.matches
      ? 0
      : hero
        ? scrollY / innerHeight
        : 1 - canvas.getBoundingClientRect().top / innerHeight;
    gl.uniform1f(time, t);
    gl.uniform1f(form, index);
    gl.uniform3f(
      turn,
      0.22 + 0.17 * Math.sin(t * 0.34) + y,
      0.14 * Math.sin(t * 0.45) + x + scroll * 1.8,
      1.18 + t * 0.085 + scroll * 0.9,
    );
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    canvas.classList.add("ready");
    if (!reduced.matches) request();
  }
  function request() {
    if (!frame && active) frame = requestAnimationFrame(draw);
  }
  new ResizeObserver(() => {
    const size = Math.min(hero ? 1450 : 960, Math.round(canvas.clientWidth * devicePixelRatio));
    canvas.width = canvas.height = size;
    gl.viewport(0, 0, size, size);
    request();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting;
    request();
  }).observe(canvas);
  window.addEventListener("pointermove", (e) => {
    if (reduced.matches) return;
    tx = (e.clientX / innerWidth - 0.5) * 0.95;
    ty = (e.clientY / innerHeight - 0.5) * 0.95;
  });
  reduced.addEventListener("change", () => {
    tx = ty = 0;
    request();
  });
  const controls = hero && document.querySelector(".forms");
  canvas.addEventListener("webglcontextlost", () => {
    active = false;
    canvas.classList.remove("ready");
    if (controls) controls.hidden = true;
  });
  if (!hero) return;
  controls.hidden = false;
  controls.querySelectorAll("button").forEach(
    (button, i) =>
      (button.onclick = () => {
        index = (index + (i ? 1 : 2)) % 3;
        controls.querySelector("output").textContent = "0" + (index + 1);
        if (!reduced.matches)
          canvas.animate([{ transform: "scale(.78) rotate(-25deg)" }, { transform: "none" }], {
            duration: 580,
            easing: "cubic-bezier(.2,.8,.15,1)",
          });
        request();
      }),
  );
}
// Defer shader compilation until the artwork approaches the viewport.
const nearbyArt = new IntersectionObserver(
  (entries) => {
    for (const entry of entries)
      if (entry.isIntersecting) {
        nearbyArt.unobserve(entry.target);
        sculpture(entry.target);
      }
  },
  { rootMargin: "400px" },
);
document.querySelectorAll("canvas").forEach((canvas) => nearbyArt.observe(canvas));
