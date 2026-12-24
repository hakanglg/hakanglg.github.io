// One body of liquid chrome that can take many shapes.
// Every shape is a signed distance function, compiled on its own the first time it is needed.
// Between two shapes the body melts into a drop, so only one of them is ever evaluated at a time.
const SHAPES = (() => {
  const wheel = `
float wheel(vec3 p,float r,float w,float g){
 float a=atan(p.y,p.x),l=length(p.xy);
 float tyre=length(vec2(l-r*.72,max(abs(p.z)-w*.45,0.)))-r*.26-g*cos(a*14.);
 float hub=rcyl(p,r*.46,w*.42,.03);
 return min(tyre,hub);
}`;
  // turn: resting pose (x, y, z). size: radius on screen. step: safe share of the distance per march step.
  return {
    knot: {
      turn: [0.22, 0.1, 1.18],
      spin: 0.085,
      step: 0.85,
      code: `
float form(vec3 p){
 float a=atan(p.y,p.x),f=1.5*a,c=cos(f),s=sin(f);
 vec2 q=vec2(length(p.xy)-.49,p.z);
 q=vec2(q.x*c+q.y*s,q.y*c-q.x*s);
 float side=q.x<0.?-1.:1.,u=.5*a+(q.x<0.?PI:0.);
 vec2 l=vec2(q.x-side*.248,q.y);
 float g=atan(l.y,l.x)+f;
 return (length(l)-.19-.03*sin(5.*u+t*.41)-.015*cos(3.*(g+2.*u)+t*.5))*twist(p,1.5);
}`,
    },
    loop: {
      turn: [0.5, 0.25, 0.6],
      spin: 0.1,
      step: 0.7,
      code: `
float form(vec3 p){
 float a=atan(p.y,p.x),f=.5*a+t*.12,c=cos(f),s=sin(f);
 vec2 q=vec2(length(p.xy)-.55,p.z);
 q=vec2(q.x*c+q.y*s,q.y*c-q.x*s);
 q.x=abs(q.x)-.235;
 return length(q)-.165-.03*sin(3.*a+t*.5)*cos(q.y*6.);
}`,
    },
    braid: {
      turn: [0.3, 0.2, 0.3],
      spin: 0.1,
      step: 0.85,
      code: `
float form(vec3 p){
 float a=atan(p.y,p.x),f=2.5*a,c=cos(f),s=sin(f);
 vec2 q=vec2(length(p.xy)-.54,p.z);
 q=vec2(q.x*c+q.y*s,q.y*c-q.x*s);
 q.x=abs(q.x)-.21;
 return (length(q)-.155-.018*sin(5.*a+t*.5))*twist(p,2.5);
}`,
    },
    // Bozkır Alpleri: a round shield over two crossed blades
    shield: {
      turn: [0.14, -0.38, 0],
      code: `
float form(vec3 p){
 float a=atan(p.y,p.x),l=length(p.xy);
 float d=rbox2(vec2(l,p.z-.13+.36*l*l),vec2(.5,.035),.03)*.85;
 d=smin(d,length(vec2(l-.51,p.z-.035))-.065,.03);
 d=smin(d,length(vec2(l-.29,p.z-.11))-.024,.03);
 d=smin(d,ell(p-vec3(0,0,.13),vec3(.16,.16,.15)),.04);
 float k=PI/4.,b=mod(a+k*.5,k)-k*.5;
 d=min(d,length(vec3(l*cos(b)-.4,l*sin(b),p.z-.085))-.042);
 vec3 q=vec3(abs(p.x),p.y,p.z+.15);
 float s=p.x*p.y>0.?.035:-.035;
 q.z+=s;
 q.xy=mat2(.7071,.7071,-.7071,.7071)*q.xy;
 float w=.1*smoothstep(1.12,.86,q.y)+.002;
 float blade=max(abs(q.x)+abs(q.z)*2.4-w,abs(q.y-.3)-.82)*.4-.006;
 vec3 g=vec3(abs(p.x),-p.y,p.z+.15);
 g.xy=mat2(.7071,.7071,-.7071,.7071)*g.xy;
 float hilt=cap(g,vec3(0,.5,0),vec3(0,.9,0),.05+.007*sin(g.y*60.));
 hilt=min(hilt,cap(g,vec3(-.2,.62,0),vec3(.2,.62,0),.045));
 hilt=smin(hilt,length(g-vec3(0,.97,0))-.085,.03);
 return min(d,min(blade,hilt));
}
`,
    },
    // Consol Cafe: a gamepad
    gamepad: {
      turn: [0.42, -0.42, 0.16],
      code: `
float form(vec3 p){
 vec3 q=vec3(abs(p.x),p.y,p.z);
 float d=rbox(p-vec3(0,.12,0),vec3(.5,.21,.1),.12);
 d=smin(d,cone(q,vec3(.56,.12,0),vec3(.72,-.42,.0),.24,.15),.12);
 d=smin(d,cap(q,vec3(.42,.35,-.06),vec3(.62,.31,-.06),.07),.03);
 vec3 s=vec3(q.x-.235,p.y+.09,p.z-.12);
 d=smin(d,rcyl(s,.15,.03,.02),.02);
 float stick=min(rcyl(s-vec3(0,0,.08),.045,.07,.01),length(vec2(length(s.xy)-.075,s.z-.15))-.035);
 d=min(d,min(stick,ell(s-vec3(0,0,.135),vec3(.09,.09,.03))));
 vec3 b=p-vec3(.53,.2,.13);
 vec2 e=abs(b.xy);e=e.x>e.y?e:e.yx;
 float btn=length(vec3(e.x-.105,e.y,b.z*.8))-.052;
 vec3 c=p-vec3(-.53,.2,.13);
 float pad=min(rbox(c,vec3(.125,.04,.03),.018),rbox(c,vec3(.04,.125,.03),.018));
 return min(d,min(btn,pad));
}`,
    },
    // Early Access Empire: a crown
    crown: {
      turn: [0.42, 0.3, -0.12],
      step: 0.7,
      code: `
float form(vec3 p){
 p.y+=.12;
 float a=atan(p.x,p.z),l=length(p.xz),k=PI*2./6.,b=mod(a+k*.5,k)-k*.5;
 float r=.56+.13*(p.y+.4);
 float peak=1.-abs(b)/(k*.5);
 float top=.02+.4*pow(peak,1.25);
 float d=smax(abs(l-r)-.035,smax(p.y-top,-p.y-.4,.03),.05)*.72;
 d=smin(d,length(vec2(l-.55,p.y+.4))-.075,.03);
 d=smin(d,length(vec2(l-.575,p.y+.2))-.035,.03);
 vec3 q=vec3(l*sin(b),p.y,l*cos(b));
 d=smin(d,length(q-vec3(0,.49,.675))-.095,.03);
 d=min(d,ell(q-vec3(0,-.03,.62),vec3(.075,.1,.06)));
 float b2=mod(a,k)-k*.5;
 d=min(d,length(vec3(l*sin(b2),p.y+.3,l*cos(b2)-.585))-.05);
 return d;
}`,
    },
    // Lumira AI: a hand-held microphone
    mic: {
      turn: [0.12, 0.35, -0.62],
      step: 0.8,
      code: `
float form(vec3 p){
 vec3 q=p-vec3(0,.52,0);
 float a=atan(q.x,q.z);
 float grille=.012*sin(a*12.+q.y*24.)*sin(a*12.-q.y*24.)*smoothstep(.36,.2,abs(q.y));
 float d=ell(q,vec3(.36,.4,.36))-grille;
 d=smin(d,length(vec2(length(q.xz)-.355,q.y))-.055,.02);
 d=smin(d,cone(p,vec3(0,.2,0),vec3(0,-.86,0),.235,.135),.05);
 d=smin(d,length(vec2(length(p.xz)-.235,p.y-.12))-.035,.02);
 d=min(d,rbox(p-vec3(0,-.18,.2),vec3(.045,.1,.03),.025));
 d=smin(d,length(vec2(length(p.xz)-.14,p.y+.86))-.04,.02);
 return d;
}`,
    },
    // Gece Vardiyası: a telephone receiver with its cord
    receiver: {
      turn: [0.35, 0.5, -0.5],
      step: 0.7,
      code: `
float form(vec3 p){
 p.y-=.16;
 vec3 q=p;q.y+=.55*q.x*q.x-.3;
 float d=max(ell2(q.yz,vec2(.115,.15)),abs(q.x)-.62);
 vec3 e=vec3(abs(p.x)-.62,p.y+.1,p.z);
 e.xy=mat2(.92,-.39,.39,.92)*e.xy;
 d=smin(d,rcyl(e.xzy,.28,.13,.07),.1);
 d=smin(d,length(vec2(length(e.xz)-.205,e.y+.15))-.045,.03);
 vec3 c=p-vec3(.66,-.3,0);
 c.x+=.5*c.y*c.y+.1*c.y;
 float a=atan(c.z,c.x)/(2.*PI),h=.115,n=clamp(floor((c.y-a*h)/h+.5),-6.,-1.);
 float coil=length(vec2(length(c.xz)-.085,c.y-(n+a)*h))-.033;
 return min(d,coil*.72);
}`,
    },
    // PDF Maker: a paperclip
    clip: {
      turn: [0.18, -0.5, -0.42],
      code: `
float arc(vec3 p,vec2 c,float r,float up){
 vec2 q=p.xy-c;
 return q.y*up>0.?length(vec2(length(q)-r,p.z)):1e3;
}
float form(vec3 p){
 p.y+=.03;
 p.z+=.09*sin(p.y*2.2)-.05*smoothstep(.3,.1,abs(p.x));
 float d=seg(p,vec3(-.42,-.25,0),vec3(-.42,.48,0));
 d=min(d,arc(p,vec2(0,.48),.42,1.));
 d=min(d,seg(p,vec3(.42,.48,0),vec3(.42,-.55,0)));
 d=min(d,arc(p,vec2(.105,-.55),.315,-1.));
 d=min(d,seg(p,vec3(-.21,-.55,0),vec3(-.21,.4,0)));
 d=min(d,arc(p,vec2(0,.4),.21,1.));
 d=min(d,seg(p,vec3(.21,.4,0),vec3(.21,-.32,0)));
 return d-.078;
}`,
    },
    // Setwise: a dumbbell
    dumbbell: {
      turn: [0.2, -0.62, 0.42],
      code: `
float form(vec3 p){
 vec3 q=vec3(p.y,p.z,abs(p.x));
 float a=atan(q.y,q.x);
 float d=rcyl(q,.075+.006*sin(q.z*70.),.9,.02);
 d=smin(d,rcyl(q-vec3(0,0,.47),.47,.075,.05),.03);
 d=min(d,rcyl(q-vec3(0,0,.65),.37,.07,.05));
 d=min(d,rcyl(q-vec3(0,0,.8),.25,.05,.04));
 d=smin(d,length(vec2(length(q.xy)-.12,q.z-.36))-.05,.03);
 d=smax(d,-(length(vec2(length(q.xy)-.3,q.z-.375))-.035),.03);
 return d;
}`,
    },
    // Pixivo: a camera
    camera: {
      turn: [0.2, -0.5, 0.1],
      code: `
float form(vec3 p){
 float d=rbox(p-vec3(0,-.05,0),vec3(.8,.44,.2),.13);
 d=smin(d,rbox(p-vec3(-.02,.42,0),vec3(.27,.13,.16),.08),.08);
 d=smin(d,rcyl((p-vec3(.55,.42,0)).xzy,.11,.06,.03),.03);
 vec3 q=p-vec3(-.02,-.06,.28);
 float l=length(q.xy);
 float lens=rcyl(q,.37,.17,.03);
 lens=smin(lens,length(vec2(l-.37,q.z-.02))-.045,.02);
 lens=smax(lens,-rcyl(q-vec3(0,0,.17),.27,.09,.03),.03);
 lens=min(lens,ell(q-vec3(0,0,.03),vec3(.25,.25,.11)));
 d=smin(d,lens,.03);
 d=min(d,ell(p-vec3(-.58,.2,.2),vec3(.09,.09,.05)));
 return d;
}`,
    },
    // Düzenek: a pair of scissors
    scissors: {
      turn: [0.12, -0.42, -0.5],
      step: 0.75,
      code: `
float form(vec3 p){
 p.y-=.06;
 float s=p.x>0.?1.:-1.;
 vec3 q=vec3(abs(p.x),p.y,p.z);
 float h=clamp((q.y+.05)/1.0,0.,1.);
 vec3 b=q-vec3(.27*h,0,0);
 float w=mix(.105,.012,h*h);
 float blade=max(abs(b.x)*.95+abs(b.z)*1.35-w,max(-q.y-.06,q.y-.92))*.6-.012;
 float d=smin(blade,cone(q,vec3(.02,.0,0),vec3(.2,-.4,0),.085,.065),.05);
 vec2 e=q.xy-vec2(.33,-.64);
 e=mat2(.92,.39,-.39,.92)*e;
 float ring=length(vec2((length(e*vec2(1.18,.86))-.225)*.88,p.z))-.068;
 d=smin(d,ring,.07);
 d=min(d,rcyl(p-vec3(0,.0,.03),.085,.09,.03));
 return d;
}`,
    },
    // Çiftliğim: a tractor
    tractor: {
      turn: [0.24, 0.62, 0],
      step: 0.85,
      code: `${wheel}
float form(vec3 p){
 p.y-=.02;
 vec3 q=vec3(p.xy,abs(p.z));
 float d=rbox(p-vec3(.33,-.02,0),vec3(.4,.2,.19),.1);
 d=smin(d,rbox(p-vec3(-.28,-.08,0),vec3(.3,.2,.2),.08),.06);
 d=min(d,rbox(p-vec3(-.34,.66,0),vec3(.33,.05,.29),.045));
 d=min(d,cap(q,vec3(-.62,.05,.22),vec3(-.6,.64,.22),.035));
 d=min(d,cap(q,vec3(-.04,.08,.2),vec3(-.12,.64,.22),.035));
 d=smin(d,rbox(p-vec3(-.36,.18,0),vec3(.1,.1,.12),.05),.04);
 d=min(d,cap(p,vec3(.42,.15,.0),vec3(.42,.52,.0),.045));
 d=min(d,cap(p,vec3(.42,.5,.0),vec3(.36,.6,.0),.035));
 float r=length(vec2(length(p.xy-vec2(-.4,-.32))-.46,max(q.z-.36,0.)));
 d=min(d,wheel(q-vec3(-.4,-.32,.36),.42,.2,.012));
 d=min(d,wheel(q-vec3(.52,-.5,.3),.25,.15,.008));
 d=min(d,cap(p,vec3(.52,-.5,-.3),vec3(.52,-.5,.3),.05));
 return d;
}`,
    },
    // TatarAI: a flower head
    flower: {
      turn: [-0.34, 0.42, 0.1],
      step: 0.7,
      code: `
float petals(vec3 p,float o,float r,float z){
 float k=PI*2./11.,a=atan(p.y,p.x)+o,b=mod(a+k*.5,k)-k*.5,l=length(p.xy);
 vec3 q=vec3(l*cos(b)-r,l*sin(b),p.z-z-.28*(l-.3)*(l-.3)+1.1*l*b*l*b);
 return ell(q,vec3(.33,.145,.06));
}
float form(vec3 p){
 float d=petals(p,0.,.6,.02);
 d=min(d,petals(p,.2856,.57,-.09));
 float l=length(p.xy),a=atan(p.y,p.x);
 float seeds=.014*sin(l*52.-a*8.)*sin(l*52.+a*8.)*smoothstep(.34,.26,l);
 d=smin(d,ell(p-vec3(0,0,.07),vec3(.33,.33,.17))-seeds,.03);
 d=smin(d,length(vec2(l-.33,p.z-.09))-.035,.02);
 return d;
}`,
    },
    // Stack Hunter: a stack of coins
    coins: {
      turn: [0.42, 0.3, 0.06],
      step: 0.8,
      code: `
float coin(vec3 p,float r){
 float l=length(p.xz),a=atan(p.z,p.x);
 float d=rcyl(p.xzy,r+.007*cos(a*40.),.072,.028);
 return smax(d,-rcyl((vec3(p.x,abs(p.y)-.1,p.z)).xzy,r*.76,.045,.02),.02);
}
float form(vec3 p){
 float d=1e3;
 p.y+=.18;
 // only the two coins next to this height can be the nearest
 float n=clamp(floor((p.y+.55)/.158),0.,4.);
 for(int i=0;i<2;i++){
  float f=n+float(i);
  d=min(d,coin(p-vec3(.07*sin(f*2.3)-.12,-.55+.158*f,.06*cos(f*1.7)-.08),.47));
 }
 vec3 q=p-vec3(-.02,.62,.0);
 q.xy=mat2(.8,.6,-.6,.8)*q.xy;q.yz=mat2(.9,-.43,.43,.9)*q.yz;
 d=min(d,coin(q,.36));
 vec3 e=p-vec3(.56,-.24,.42);
 e.xy=mat2(.34,.94,-.94,.34)*e.xy;
 return min(d,coin(e,.4));
}`,
    },
    // MOBVEN years: an electric scooter
    scooter: {
      turn: [0.16, 0.5, 0],
      step: 0.8,
      code: `${wheel}
float form(vec3 p){
 vec3 q=p;q.z=abs(q.z);
 float d=rbox(p-vec3(-.12,-.6,0),vec3(.5,.05,.13),.045);
 d=smin(d,cone(p,vec3(.34,-.58,0),vec3(.56,-.36,0),.07,.06),.06);
 d=smin(d,cap(p,vec3(.6,-.42,0),vec3(.4,.74,0),.055),.04);
 d=min(d,cap(p,vec3(.4,.76,-.3),vec3(.4,.76,.3),.038));
 d=min(d,cap(q,vec3(.4,.76,.2),vec3(.4,.76,.34),.055));
 d=smin(d,ell(p-vec3(.46,.72,0),vec3(.09,.09,.08)),.03);
 d=min(d,wheel(p-vec3(.66,-.68,0),.21,.1,0.));
 d=min(d,wheel(p-vec3(-.68,-.68,0),.21,.1,0.));
 vec2 f=p.xy-vec2(-.68,-.68);
 float g=max(length(vec2(length(f)-.255,max(abs(p.z)-.05,0.)))-.022,-f.y+.02-f.x*.4);
 return min(d,g);
}`,
    },
    // Vizyoneks years: a delivery truck
    truck: {
      turn: [0.22, 0.6, 0],
      code: `${wheel}
float form(vec3 p){
 p.x+=.04;p.y-=.02;
 vec3 q=vec3(p.xy,abs(p.z));
 float d=rbox(p-vec3(-.26,.12,0),vec3(.58,.44,.34),.06);
 d=smax(d,-(abs(mod(p.x+.02,.2)-.1)-.012+max(0.,abs(p.y-.12)-.34)*2.),.02);
 float cab=rbox(p-vec3(.62,-.06,0),vec3(.24,.27,.31),.1);
 vec3 w=p-vec3(.82,.1,0);w.xy=mat2(.94,-.33,.33,.94)*w.xy;
 cab=smax(cab,-rbox(w,vec3(.05,.13,.24),.03),.03);
 d=min(d,cab);
 d=min(d,rbox(p-vec3(.06,-.38,0),vec3(.8,.05,.26),.03));
 d=min(d,wheel(q-vec3(.58,-.45,.3),.2,.12,0.));
 d=min(d,wheel(q-vec3(-.52,-.45,.3),.2,.12,0.));
 return d;
}`,
    },
    // Contact: an at sign
    at: {
      turn: [0.1, -0.35, 0.06],
      code: `
float form(vec3 p){
 p.z+=.06*sin(p.x*3.);
 float l=length(p.xy);
 float d=length(vec2(l-.27,p.z));
 d=min(d,seg(p,vec3(.29,.29,0),vec3(.29,-.12,0)));
 vec2 h=p.xy-vec2(.5,-.12);
 if(h.y<0.)d=min(d,length(vec2(length(h)-.21,p.z)));
 float a=atan(p.y,p.x);
 vec2 e=.72*vec2(cos(-.95),sin(-.95));
 float o=(a>-.17||a<-.95)?length(vec2(l-.72,p.z)):min(length(p-vec3(e,0)),length(p-vec3(.71,-.12,0)));
 return min(d,o)-.092;
}`,
    },
  };
})();

function Chrome(canvas) {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    powerPreference: "high-performance",
    failIfMajorPerformanceCaveat: true, // no graphics chip: the pictures are the smoother choice
  });
  if (!gl) return null;
  // Some browsers draw without a graphics chip and do not say so.
  const chip = gl.getExtension("WEBGL_debug_renderer_info");
  if (/swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(chip ? chip.UNMASKED_RENDERER_WEBGL : gl.RENDERER))) return null;
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const vertex = `#version 300 es
in vec2 a;out vec2 v;uniform float E,K;void main(){v=((a+1.)*K-1.)*E;gl_Position=vec4(a,0.,1.);}`;
  const head = `#version 300 es
precision highp float;
#define PI 3.14159265
in vec2 v;out vec4 o;
uniform mat3 R;uniform float t,melt,px,wob,lit,first;uniform vec3 tone,dim;uniform vec2 at0;uniform sampler2D scr,ahead;
float smin(float a,float b,float k){float h=max(k*1.6-abs(a-b),0.)/(k*1.6);return min(a,b)-h*h*k*.4;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float rbox(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float rbox2(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float rcyl(vec3 p,float r,float h,float k){return rbox2(vec2(length(p.xy),p.z),vec2(r,h),k);}
float twist(vec3 p,float n){float k=n*.24/max(length(p.xy),.05);return 1./sqrt(1.+k*k);}
float seg(vec3 p,vec3 a,vec3 b){p-=a;b-=a;return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.));}
float cap(vec3 p,vec3 a,vec3 b,float r){return seg(p,a,b)-r;}
float cone(vec3 p,vec3 a,vec3 b,float r,float s){p-=a;b-=a;float h=clamp(dot(p,b)/dot(b,b),0.,1.);return (length(p-b*h)-mix(r,s,h))*.96;}
float ell(vec3 p,vec3 r){float k=length(p/r),m=length(p/(r*r));return k*(k-1.)/max(m,1e-4);}
float ell2(vec2 p,vec2 r){float k=length(p/r),m=length(p/(r*r));return k*(k-1.)/max(m,1e-4);}
`;
  const tail = `
float map(vec3 p){
 p+=wob*sin(p.yzx*4.+t*vec3(.7,.9,.8));
 if(melt<=0.)return form(p);
 // the shape draws in while a drop grows out of its middle and swallows it
 float k=mix(1.,.38,melt);
 float drop=length(p)-mix(-.28,.52,melt)-melt*(.08*sin(3.4*p.x+t*2.1)*sin(3.9*p.y-t*1.7)+.045*sin(5.*p.z+t*2.6));
 if(melt>=1.)return drop;
 return smin(form(p/k)*k+.3*smoothstep(.88,1.,melt),drop,.02+.2*melt);
}
float panel(float x,float w,float b){return 1.-smoothstep(w,w+b,abs(x));}
void main(){
 vec3 ro=vec3(0.,0.,5.),rd=normalize(vec3(v,-5.));
 vec3 O=ro*R,D=rd*R; // the ray in the shape's own space
 float b=dot(O,D),d;
 // First pass: one thick ray for every 8 by 8 pixels finds how far all of them can go without meeting the metal.
 if(first>0.){
  float c=7.4*px,q=b*b-dot(O,O)+(BOUND+c)*(BOUND+c);
  o=vec4(1.);
  if(q<0.)return;
  q=sqrt(q);
  float s=-b-q,far=-b+q;
  for(int i=0;i<STEPS;i++){
   d=map(O+D*s)*STEP-c*s*.2;
   if(d<c*.3)break;
   s+=d;
   if(s>far)return;
  }
  float e=floor(clamp((s-3.6)/2.8,0.,.99)*65535.);
  o=vec4(floor(e/256.)/255.,mod(e,256.)/255.,0.,1.);
  return;
 }
 float q=b*b-dot(O,O)+BOUND*BOUND;
 if(q<0.){o=vec4(0.);return;}
 vec2 w=texelFetch(ahead,ivec2((gl_FragCoord.xy-at0)*.125),0).rg;
 if(w.x>.997&&w.y>.997){o=vec4(0.);return;}
 q=sqrt(q);
 float s=max(-b-q,3.6+2.8*(w.x*255.*256.+w.y*255.)/65535.),far=-b+q,near=1e3,at=s,fine=max(.0012,px*.5);
 bool hit=false;
 for(int i=0;i<STEPS;i++){
  d=map(O+D*s);
  if(d<near){near=d;at=s;}
  if(d<fine){hit=true;break;}
  s+=d*STEP;
  if(s>far)break;
 }
 // the rim fades over one pixel instead of ending in a jagged step
 float a=hit?1.:1.-smoothstep(0.,px*1.5,near);
 if(a<=0.){o=vec4(0.);return;}
 vec3 L=O+D*(hit?s:at);
 vec3 n=vec3(0.);
 for(int i=min(0,int(t));i<4;i++){
  vec3 e=.5773*(2.*vec3(float(((i+3)>>1)&1),float((i>>1)&1),float(i&1))-1.);
  n+=e*map(L+.0055*e);
 }
 n=normalize(n);
 // what the metal sees of itself
 vec3 m=reflect(D,n);
 float shade=0.,k=1.;
 for(int i=min(0,int(t));i<3;i++){float w=.08+.15*float(i);shade+=k*max(0.,w-map(L+m*w+n*.012));k*=.68;}
 float crease=clamp(1.-max(0.,.12-map(L+n*.12))*5.5,0.,1.);
 float occ=exp(-shade*2.5)*mix(.45,1.,crease);
 vec3 N=R*n,P=R*L;
 vec3 eye=normalize(vec3(-P.xy*.24,1.));
 vec3 r=normalize(reflect(-eye,N)+P*.16);
 float rim=1.-abs(dot(N,eye));
 float h=r.y+.24*r.x+.13*sin(5.*r.x+3.*r.z+P.y*3.);
 vec3 c=vec3(.027,.029,.045);
 c+=vec3(.54,.56,.64)*smoothstep(-.18,.8,h);
 c+=vec3(.46,.48,.55)*panel(h-.51,.095,.26);
 c+=vec3(.94,.96,1.)*panel(h-.37,.018,.025);
 c+=mix(vec3(.4),tone,.65)*.9*panel(h+.38,.015,.21);
 c+=vec3(.8,.81,.84)*panel(h+.44,.024,.04)*smoothstep(-.6,.4,r.x);
 c+=mix(vec3(.62,.65,.76),tone,.3)*panel(r.x+.73+.28*r.y,.025,.16);
 c+=vec3(.98,.97,1.)*panel(r.x+.76+.28*r.y,.018,.023);
 c+=tone*panel(r.x-.69-.12*r.z,.04,.24);
 c+=vec3(.9,.92,1.)*panel(r.x-.68-.12*r.z,.01,.04)*(1.-.6*lit);
 c+=tone*1.1*panel(h+.77,.01,.15);
 c+=vec3(.5,.56,.63)*pow(rim,3.);
 // the app's own screen, reflected on the side that faces the phone
 if(lit>0.){
  vec3 g=textureLod(scr,vec2(.5+r.z*.62,.5-r.y*.55),2.2).rgb;
  c=mix(c,c*.35+g*1.15,lit*smoothstep(.3,.62,r.x)*smoothstep(1.,.75,abs(r.y)));
 }
 c=pow(c,vec3(1.19))*occ*.87;
 c+=vec3(.86,.85,.98)*pow(rim,9.)*mix(.35,1.,occ);
 // dim: left, right and both ends, where letters cross the metal
 a*=1.-dim.x*smoothstep(-.15,-.95,v.x)-dim.y*smoothstep(.15,.95,v.x);
 a*=1.-dim.z*smoothstep(.3,1.,abs(v.y));
 o=vec4(min(c,1.)*a,a);
}`;
  const glow = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform vec2 size,c;uniform vec3 tone;uniform float k,base;
float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
void main(){
 vec2 p=gl_FragCoord.xy,q=(p-c)/size;
 float g=exp(-dot(q,q)*2.3);
 vec3 col=tone*g*k+vec3(.085,.08,.11)*base*exp(-dot(q,q)*3.2);
 col+=(hash(p)+hash(p+17.3)-1.)/255.;
 float a=max(col.r,max(col.g,col.b));
 o=vec4(max(col,0.),a);
}`;
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  function build(fragment) {
    const program = gl.createProgram();
    const parts = [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ].map(([type, source]) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      return shader;
    });
    gl.bindAttribLocation(program, 0, "a");
    gl.linkProgram(program);
    let uniforms;
    return {
      program,
      ready: () => uniforms || !parallel || gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR),
      get u() {
        if (uniforms) return uniforms;
        if (!gl.getProgramParameter(program, gl.LINK_STATUS))
          throw Error(gl.getProgramInfoLog(program) || parts.map((s) => gl.getShaderInfoLog(s)).join("\n"));
        uniforms = {};
        const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
        for (let i = 0; i < count; i++) {
          const { name } = gl.getActiveUniform(program, i);
          uniforms[name] = gl.getUniformLocation(program, name);
        }
        return uniforms;
      },
    };
  }
  const programs = {};
  function prepare(name) {
    const shape = SHAPES[name];
    return (programs[name] ||= build(
      head +
        `#define STEP ${(shape.step || 0.9).toFixed(2)}\n#define STEPS ${shape.spin ? 90 : 64}\n#define BOUND 1.16\n` +
        shape.code +
        tail,
    ));
  }
  const glowProgram = build(glow);

  // Where the first pass leaves its distances
  const COARSE = 512;
  const ahead = gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, ahead);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, COARSE, COARSE, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, side, gl.NEAREST);
  const target = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, target);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ahead, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.bindTexture(gl.TEXTURE_2D, null);
  gl.activeTexture(gl.TEXTURE0);

  const blank = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, blank);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
  // A tiny copy of the app's screen, made off the main thread, is all a reflection needs.
  const textures = new WeakMap();
  function screenTexture(image) {
    if (!image || !image.complete || !image.naturalWidth) return null;
    if (textures.has(image)) return textures.get(image);
    textures.set(image, null);
    const small = { resizeWidth: 64, resizeHeight: 128 };
    // From the file itself the copy is decoded in the background; from the picture it would hold up the page.
    if (window.createImageBitmap)
      fetch(image.currentSrc || image.src, { cache: "force-cache" })
        .then((file) => (file.ok ? file.blob() : Promise.reject()))
        .then((blob) => createImageBitmap(blob, small))
        .catch(() => createImageBitmap(image, small))
        .then((copy) => {
          const texture = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, copy);
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          textures.set(image, texture);
        })
        .catch(() => {}); // unreadable here: the metal keeps its studio lights
    return null;
  }

  function rotation(x, y, z) {
    const [cx, sx, cy, sy, cz, sz] = [x, y, z].flatMap((a) => [Math.cos(a), Math.sin(a)]);
    // z first, then y, then x; column-major
    return [
      cy * cz, cx * sz + sx * sy * cz, sx * sz - cx * sy * cz,
      -cy * sz, cx * cz - sx * sy * sz, sx * cz + cx * sy * sz,
      sy, -sx * cy, cx * cy,
    ];
  }

  return {
    gl,
    prepare,
    prepared: (name) => name in programs,
    ready: (name) => prepare(name).ready(),
    screen: screenTexture,
    // Milliseconds the graphics chip needs for one body; the canvas has to be cleared afterwards
    time(options, count = 5) {
      const pixel = new Uint8Array(4);
      const wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      this.body(options);
      wait();
      const start = performance.now();
      for (let i = 0; i < count; i++) this.body(options);
      wait();
      return (performance.now() - start) / count;
    },
    clear() {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    },
    // x, y: centre in canvas pixels from the top left
    glow({ x, y, w, h, tone, k, base = 0 }) {
      const { program, u } = glowProgram;
      gl.useProgram(program);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(u.K, 1);
      gl.uniform1f(u.E, 1);
      gl.uniform2f(u.c, x, canvas.height - y);
      gl.uniform2f(u.size, w, h);
      gl.uniform3fv(u.tone, tone);
      gl.uniform1f(u.k, k);
      gl.uniform1f(u.base, base);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    body({ form, x, y, r, time = 0, melt = 0, tone, screen, turn = [0, 0, 0], wobble = 0.006, dim = [0, 0, 0], pass }) {
      const { program, u } = prepare(form);
      const texture = screenTexture(screen);
      const pose = SHAPES[form].turn;
      const edge = 1.2;
      gl.useProgram(program);
      const size = Math.ceil(r * edge * 2);
      const left = Math.round(x - size / 2),
        bottom = Math.round(canvas.height - y - size / 2);
      gl.uniform1f(u.E, edge);
      gl.uniform1f(u.px, 1 / r);
      gl.uniform1f(u.t, time);
      gl.uniform1f(u.melt, melt);
      gl.uniform1f(u.wob, wobble);
      gl.uniform1f(u.lit, texture ? 1 : 0);
      gl.uniform3fv(u.tone, tone);
      gl.uniform3fv(u.dim, dim);
      gl.uniformMatrix3fv(
        u.R,
        false,
        rotation(pose[0] + turn[0], pose[1] + turn[1], pose[2] + turn[2] + time * (SHAPES[form].spin || 0)),
      );
      gl.uniform1i(u.ahead, 1);
      gl.uniform2f(u.at0, left, bottom);

      const tiles = Math.min(COARSE, Math.ceil(size / 8));
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.COLOR_ATTACHMENT0]);
      gl.disable(gl.BLEND);
      gl.viewport(0, 0, tiles, tiles);
      gl.uniform1f(u.K, (tiles * 8) / size);
      gl.uniform1f(u.first, 1);
      if (pass !== 2) gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindTexture(gl.TEXTURE_2D, ahead);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture || blank);
      gl.enable(gl.BLEND);
      gl.viewport(left, bottom, size, size);
      gl.uniform1f(u.K, 1);
      gl.uniform1f(u.first, 0);
      if (pass !== 1) gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
