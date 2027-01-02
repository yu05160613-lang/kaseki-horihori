// 小さな3D描画エンジン(WebGL、外部ライブラリなし)
export const M = {
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3]; return o; },
  persp(fov, as, n, f) { const t = 1/Math.tan(fov/2), o = new Float32Array(16); o[0]=t/as; o[5]=t; o[10]=(f+n)/(n-f); o[11]=-1; o[14]=2*f*n/(n-f); return o; },
  look(e, t) {
    const n = v => { const l = Math.hypot(...v) || 1; return v.map(x => x/l); }, x3 = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]], d = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
    const z = n([e[0]-t[0], e[1]-t[1], e[2]-t[2]]), x = n(x3([0,1,0], z)), y = x3(z, x);
    return new Float32Array([x[0],y[0],z[0],0, x[1],y[1],z[1],0, x[2],y[2],z[2],0, -d(x,e),-d(y,e),-d(z,e),1]);
  },
  trs(x, y, z, yaw, s, pitch = 0) {
    const c = Math.cos(yaw), k = Math.sin(yaw), p = Math.cos(pitch), q = Math.sin(pitch);
    return new Float32Array([c*s,0,-k*s,0, k*q*s,p*s,c*q*s,0, k*p*s,-q*s,c*p*s,0, x,y,z,1]);
  },
};
export const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i+2), 16)/255);

const VS = `
attribute vec3 a_p; attribute vec3 a_n; attribute vec2 a_d;
uniform mat4 u_vp, u_m; uniform vec4 u_an; uniform float u_ol, u_sh, u_gr, u_tex; uniform vec2 u_fo; uniform vec3 u_pal[16];
#define BR(q) sin((q)-.35*sin(q))
varying vec3 v_a, v_b, v_c, v_n, v_o, v_w; varying vec2 v_d;
void main(){
  vec3 p = a_p; float t = u_an.x, w = u_an.y, hip = u_an.z;
  if (u_gr < .5) {
    if (u_an.w > 4.5) { // 新しいミミ: 部品番号(a_d.xの整数部)ごとに動かす。0胴 1左腕 2右腕 3頭 4しっぽ髪 5左脚 6右脚 8顔
      float id = floor(a_d.x), k = t*1.9, sw = t*.95, y = p.y, b = BR(k-.35), sg = sign(p.x), lift = .0075*BR(k-.6);
      bool arm = id > .5 && id < 2.5, hd = (id > 2.5 && id < 4.5) || id > 7.5, lg = id > 4.5 && id < 6.5;
      if (lg) { float ph = t*9.+(p.x>0.?3.1416:0.), leg = 1.-smoothstep(hip*.4,hip,y); p.z += sin(ph)*w*.09*leg; p.y += max(0.,cos(ph))*w*.045*leg; } // 主人公と同じ歩きの式
      else if (arm) { float dn = clamp((.585-y)/.28,0.,1.); p.y += lift; p.x += sg*(.0022*b + .004*dn*BR(k-1.1)); p.z += dn*(.007*BR(k-1.2) - sin(t*9.+(p.x>0.?3.1416:0.))*w*.10); }
      else if (hd) { p.y += lift + .0032*BR(k-1.); float r = .026*sin(sw-.7) + .010*BR(k-1.); vec2 q = p.xy-vec2(0.,.605); p.xy += vec2(q.y*r,-q.x*r);
        if (id > 3.5 && id < 4.5) { float f = smoothstep(.06,.19,abs(q.x)); p.y += .012*BR(k-1.8)*f; p.x += .007*sin(sw-1.5)*f; p.z += .006*sin(sw-1.8)*f; } }
      else { float ch = smoothstep(.44,.52,y)*(1.-smoothstep(.57,.60,y)); p.x += p.x*ch*.026*b; p.z += p.z*(ch*.05*b + smoothstep(.40,.46,y)*(1.-smoothstep(.48,.54,y))*.03*BR(k)); p.y += lift*smoothstep(.47,.58,y); }
      p.x += .012*sin(sw)*smoothstep(.02,.42,y) - .005*sin(sw)*smoothstep(.50,.72,y); p.y += abs(sin(t*9.))*w*.012;
    } else if (u_an.w > 3.5) { // ミミの立ち姿: お腹→胸→肩→頭→手・髪の順に少しずつ遅れる呼吸(吸うのはゆっくり)+左右の重心移動
      float k = t*1.9, sw = t*.95, ax = abs(p.x), sg = sign(p.x), y = p.y;
      float ar = smoothstep(.075,.10,ax)*(1.-smoothstep(.56,.60,y)), head = smoothstep(.555,.595,y), tail = smoothstep(.12,.23,ax)*head;
      float ch = smoothstep(.36,.46,y)*(1.-smoothstep(.52,.58,y))*(1.-ar), b = BR(k-.35);
      p.x += p.x*ch*.030*b + sg*ar*.0022*b; p.z += p.z*(ch*.07*b + smoothstep(.30,.38,y)*(1.-smoothstep(.40,.47,y))*(1.-ar)*.05*BR(k));
      p.y += .0085*BR(k-.6)*max(smoothstep(.38,.55,y), ar) + .0035*BR(k-1.)*head;
      p.z += .008*BR(k-1.2)*ar*(1.-smoothstep(.36,.50,y));
      float r = (.032*sin(sw-.7) + .012*BR(k-1.))*head; vec2 q = p.xy-vec2(0.,.575); p.xy += vec2(q.y*r, -q.x*r);
      p.y += .012*BR(k-1.8)*tail; p.x += .007*sin(sw-1.5)*tail;
      p.x += .013*sin(sw)*smoothstep(.02,.36,y) - .005*sin(sw)*smoothstep(.45,.70,y);
    } else if (hip > 0.) {
      p.x += sin(t*2.1 + p.z*5.)*.045*smoothstep(-.08,-.5,p.z);
      p.y += sin(t*2.2)*.007*smoothstep(hip*.5,hip*1.2,p.y) + sin(t*1.7)*.010*smoothstep(.2,.5,p.z);
      if (u_an.w > 2.5) { float ar = smoothstep(.0,.004,abs(p.x)-mix(.1085,.086,smoothstep(.34,.42,p.y)))*clamp((.49-p.y)/.20,0.,1.)*step(.24,p.y); p.z -= sin(t*9.+(p.x>0.?3.1416:0.))*w*.10*ar; }
      else if (u_an.w > 1.5) { float ar = smoothstep(.084,.106,abs(p.x))*smoothstep(.56,.34,p.y)*step(p.y,.58); p.z -= sin(t*9.+(p.x>0.?3.1416:0.))*w*.10*ar; }
      float leg = (1.-smoothstep(hip*.4,hip,p.y))*smoothstep(.02,.055,abs(p.x));
      float ph = t*9. + (p.x>0.?3.1416:0.) + (p.z>.1&&u_an.w<1.5?3.1416*u_an.w:0.);
      p.z += sin(ph)*w*.09*leg; p.y += max(0.,cos(ph))*w*.045*leg + abs(sin(t*9.))*w*.012;
    } else if (hip < 0.) { // 飛ぶ・泳ぐ体型
      p.y += sin(t*3.2)*abs(p.x)*.35*smoothstep(.05,.5,abs(p.x)) + .012*sin(t*3.2+1.5);
      p.x += sin(t*2.1+p.z*5.)*.03*smoothstep(-.1,-.5,p.z);
    }
  }
  p += a_n*u_ol;
  vec4 wp = u_m*vec4(p,1.);
  if (u_sh > .5) { wp.x -= wp.y*.45; wp.z -= wp.y*.3; wp.y = .006; }
  gl_Position = u_vp*wp; v_w = wp.xyz; v_o = a_p; v_n = mat3(u_m)*a_n; v_d = a_d; if (u_tex > 2.5) { v_d.x = fract(a_d.x); if (a_d.x > 7.5) v_d += u_fo; } else if (u_tex > 1.5 && a_d.y > 0.72949) v_d += u_fo; // 表情: 顔の絵だけを差しかえる
 
  int k = int(a_d.x+.5);
  if (k==0) { v_a=u_pal[0]; v_b=u_pal[1]; v_c=u_pal[2]; }
  else if (k==3) { v_a=u_pal[3]; v_b=u_pal[4]; v_c=u_pal[5]; }
  else { v_a = u_pal[k]; v_b = v_a; v_c = v_a; }
}`;
const FS = `
precision highp float;
uniform float u_ol, u_sh, u_gr, u_mark, u_alpha, u_flash; uniform vec3 u_eye, u_fog, u_glow; uniform vec2 u_fr; uniform vec4 u_ping, u_an, u_face; uniform vec3 u_iris; uniform float u_tex; uniform sampler2D u_tx;
varying vec3 v_a, v_b, v_c, v_n, v_o, v_w; varying vec2 v_d;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float no(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){
  float dist = length(v_w-u_eye), fog = smoothstep(u_fr.x,u_fr.y,dist);
  if (u_sh>.5) { gl_FragColor = vec4(.05,.03,.08,.34*(1.-fog)*u_alpha); return; }
  if (u_ol>0.) { gl_FragColor = vec4(mix(mix(v_b*.18, vec3(.05,.04,.09), .6),u_fog,fog),u_alpha); return; }
  vec3 n = normalize(v_n), v = normalize(u_eye-v_w), l = normalize(vec3(.45,.8,.45)); if (dot(n,v)<0.) n=-n;
  vec3 c = v_b; float k = v_d.x, t = v_d.y;
  if (u_gr>.5) {
    float a = no(v_w.xz*.9)*.6+no(v_w.xz*4.)*.3+no(v_w.xz*17.)*.1;
    c = mix(v_a, v_a*.72+vec3(.03), smoothstep(.35,.62,a)); c *= .93+.12*no(v_w.xz*42.);
    float r = length(v_w.xz-u_ping.xy); c += vec3(1.,.8,.35)*u_ping.w*smoothstep(.35,0.,abs(r-u_ping.z));
    gl_FragColor = vec4(mix(c,u_fog,fog),1.); return;
  }
  if (k<.5) {
    float nz = no(v_o.zy*26.)*.10;
    c = mix(v_a,v_b,smoothstep(.27,.31,t+nz-.05));
    float s = sin(v_o.z*34.+sin(v_o.y*20.)*.8+u_mark*7.), top = smoothstep(.60,.64,t+nz-.05);
    if (u_mark<.5) c = mix(c,v_c,top);
    else if (u_mark<1.5) c = mix(c,v_c,max(smoothstep(.45,.6,s)*smoothstep(.42,.5,t),smoothstep(.86,.9,t)));
    else if (u_mark<2.5) c = mix(c,v_c,smoothstep(.62,.68,no(v_o.zy*17.+v_o.x*9.))*smoothstep(.40,.46,t));
    else c = mix(c,v_c,smoothstep(.15,.3,s)*top);
  } else if (k<3.5) { // 帆・背びれ: 地層のしま模様
    float w = t + sin(atan(v_o.z+.02,v_o.y-.30)*9.)*.025;
    c = mix(v_a,v_b,smoothstep(.40,.42,w)); c = mix(c,v_c,smoothstep(.70,.72,w)); c = mix(c,v_a*.8,smoothstep(.90,.92,w));
    c *= .82+.18*smoothstep(.0,.12,abs(sin(atan(v_o.z+.02,v_o.y-.30)*8.)));
  } else if (k>7.5&&k<8.5) { c = t<.36?vec3(.06,.04,.08):(t<.72?v_b:vec3(1.,.98,.92)); }
  float d = dot(n,l); float sh = .62+.22*smoothstep(-.12,-.04,d)+.20*smoothstep(.36,.46,d);
  c *= sh*mix(vec3(.86,.86,1.06),vec3(1.04,1.02,.96),smoothstep(0.,.5,d));
  float sp = pow(max(dot(reflect(-l,n),v),0.),24.); c += smoothstep(.5,.6,sp)*.10;
  c += u_glow*pow(1.-max(dot(n,v),0.),2.2)*(.75+.25*sin(u_an.x*3.));
  if (k>12.5&&k<13.5) c = v_b*(.95+.25*sin(u_an.x*3.+v_o.y*20.))+pow(1.-abs(dot(n,v)),2.)*.35;
  if (u_face.x>0. && k>8.5 && k<9.5) { // 人の肌と顔
    c = v_b*mix(vec3(.90,.76,.78),vec3(1.03),smoothstep(-.10,.10,d));
    if (u_face.w>1.5 && abs(v_o.x)<.041 && v_o.y/u_face.x<.590 && v_o.y/u_face.x>.540 && v_o.z<.069) c *= mix(vec3(.74,.60,.62),vec3(1.),smoothstep(.047,.069,v_o.z));
    vec2 q = vec2(v_o.x/.098,(v_o.y/u_face.x-.695)/.105);
    if (v_o.z>.02 && abs(q.y)<.95) {
      c = mix(c,v_b*1.02,.75); float ax = abs(q.x), sx = sign(q.x), op = 1.-.93*smoothstep(.975,.985,sin(u_an.x*1.3+u_face.x*9.+u_iris.r*23.+u_iris.b*11.));
      vec3 ink = vec3(.17,.09,.11); vec2 e = vec2(ax-.41,q.y+.10); float mm = step(1.5,u_face.w); e.y += mm*(.085-.30*e.x); e /= vec2(1.+.20*mm,1.+.02*mm); vec2 g = vec2(q.x,q.y+mm*.045);
      float bl = length((vec2(ax-.66,q.y+.44))/vec2(.17,.10)); c = mix(c,vec3(.98,.52,.45),.42*smoothstep(1.,.2,bl));
      float dd = length(vec2(e.x/.205,e.y/(.275*op))), aa = .028;
      float lash = smoothstep(1.24+aa,1.24-aa,length(vec2((e.x-.012)/.205,(e.y-.018)/(.275*op+.012))))*smoothstep(-.02,.06,e.y+.05*(1.-op)); c = mix(c,ink,lash);
      float wh = smoothstep(1.+aa,1.-aa,dd)*op; c = mix(c,vec3(1.,.99,.97)*(1.-.22*smoothstep(.10,.24,e.y)),wh);
      if (mm>.5) { vec2 w = vec2(ax-.62,q.y-.095); c = mix(c,ink,smoothstep(.030,.014,abs(w.y-w.x*.75))*smoothstep(-.07,-.04,w.x)*smoothstep(.075,.045,w.x)*op); }
      vec2 f = vec2((q.x-sx*.395)/.145,(g.y+.105+.025*mm)/.225)/(1.+.30*mm); float id = length(f);
      vec3 ir = mix(u_iris*1.55+.10,u_iris*.55,smoothstep(-.8,.7,f.y)); ir = mix(ir,u_iris*.25,smoothstep(.78,.95,id)); ir = mix(ir,ink*.5,smoothstep(.50,.42,id)); c = mix(c,ir,smoothstep(1.03,.95,id)*wh);
      c = mix(c,vec3(1.),smoothstep(1.1,.85,length((g-vec2(sx*.395-.055,-.005))/vec2(.052,.070)))*wh); c = mix(c,vec3(1.),.75*smoothstep(1.1,.8,length((g-vec2(sx*.395+.055,-.21))/vec2(.030,.036)))*wh);
      float by = .315+u_face.y*(ax-.41)-.5*(ax-.41)*(ax-.41); c = mix(c,ink*1.5,smoothstep(.040,.022,abs(g.y-by)*(1.+1.2*max(0.,ax-.45)))*smoothstep(.205,.185,abs(ax-.41)));
      float my = -.615+u_face.z*q.x*q.x*3.; float open = u_face.w; c = mix(c,vec3(.55,.18,.20),smoothstep(.034,.018,abs(q.y-my))*smoothstep(.185,.160,ax)*step(open,.5));
      if (open>.5) { float K = u_face.w>1.5?1.85:1.; float m = length(vec2(q.x/(.155*K),(q.y+.60)/(.115*K*(K>1.?1.22:1.)))); float cut = smoothstep(-.575,-.595,q.y); c = mix(c,vec3(.62,.17,.20),smoothstep(1.04,.96,m)*cut); c = mix(c,vec3(.95,.50,.48),smoothstep(1.,.9,length(vec2(q.x/.10,(q.y+.60+.10*K)/.045)))*smoothstep(1.,.95,m)*cut);
        if (K>1.) { c = mix(c,vec3(1.,.99,.96),smoothstep(1.,.95,m)*cut*smoothstep(-.655,-.640,q.y)); float fk = min(min(length(vec2(ax-.60,q.y+.40)),length(vec2(ax-.70,q.y+.37))),length(vec2(ax-.66,q.y+.47))); c = mix(c,vec3(.80,.36,.22),.8*smoothstep(.026,.016,fk)); } }
      c = mix(c,v_b*vec3(.86,.68,.66),smoothstep(1.,.5,length((q-vec2(.012,-.375))/vec2(.030,.022))));
    }
  } else if (u_face.x>0. && k>9.5 && k<10.5) { float g = v_o.y/u_face.x-.745+.012*sin(atan(v_o.x,v_o.z)*9.); c += v_b*.45*smoothstep(.012,.004,abs(g))*smoothstep(.1,.5,d)*step(abs(v_o.x),.124); }
  if (u_tex>3.5) c = texture2D(u_tx,v_d).rgb; // 陰影なし(確認用)
  else if (u_tex>2.5) c = texture2D(u_tx,v_d).rgb*mix(vec3(.90,.84,.88),vec3(1.),smoothstep(-.40,-.24,d));
  else if (u_tex>1.5) c = texture2D(u_tx,v_d).rgb*mix(vec3(.84,.76,.80),vec3(1.01),smoothstep(-.42,-.22,d)); // ミミ
  else if (u_tex>.5) { c = texture2D(u_tx,v_d).rgb; c *= mix(mix(vec3(.80,.74,.82),vec3(.95,.92,.93),smoothstep(.560,.580,v_o.y)),vec3(1.02),smoothstep(-.16,.02,d)); if (v_o.y>.566 && v_o.z>.022) { c = texture2D(u_tx,v_d).rgb*1.01;
      if (v_d.y>.60 && fract(u_an.x*.27)>.965) { vec2 q = vec2(v_d.x*2048./.82+111.,(v_d.y*2048.-1260.)/.82+4.); float s = q.x<510.?448.:569.; vec2 e = (q-vec2(s,322.))/vec2(43.,39.); bool hair = c.r>.33 && c.r<.76 && c.g<c.r*.60; // 目を閉じる
        if (dot(e,e)<1. && !hair) { c = vec3(1.,.80,.63); float y = 331.-10.*e.x*e.x; if (abs(q.y-y)<3.6 && abs(e.x)<.86) c = vec3(.13,.07,.09); } } } } // 作者の絵を貼ったモデル
  c = mix(c,vec3(1.),u_flash);
  gl_FragColor = vec4(mix(c,u_fog,fog),u_alpha);
}`;

// 骨で動く恐竜用。絵を貼り、2〜3段のやわらかい影を付ける
const VS2 = `
attribute vec3 a_p; attribute vec2 a_t; attribute vec3 a_n; attribute vec4 a_b, a_w; attribute float a_e;
uniform mat4 u_vp, u_m; uniform vec4 u_b[66]; uniform float u_ol, u_sh, u_fo;
varying vec3 v_n, v_w; varying vec2 v_t;
void main(){
  ivec4 k = ivec4(a_b+.5)*3; vec4 w = a_w/(a_w.x+a_w.y+a_w.z+a_w.w); float e = step(.5,a_e);
  vec4 r0 = u_b[k.x]*w.x+u_b[k.y]*w.y+u_b[k.z]*w.z+u_b[k.w]*w.w, r1 = u_b[k.x+1]*w.x+u_b[k.y+1]*w.y+u_b[k.z+1]*w.z+u_b[k.w+1]*w.w, r2 = u_b[k.x+2]*w.x+u_b[k.y+2]*w.y+u_b[k.z+2]*w.z+u_b[k.w+2]*w.w;
  vec4 q = vec4(a_p*2.-1.,1.); vec3 p = vec3(dot(r0,q),dot(r1,q),dot(r2,q)), n = normalize(vec3(dot(r0.xyz,a_n),dot(r1.xyz,a_n),dot(r2.xyz,a_n)));
  p += n*u_ol; vec4 wp = u_m*vec4(p,1.); if (u_sh>.5) { wp.x -= wp.y*.45; wp.z -= wp.y*.3; wp.y = .006; }
  gl_Position = u_vp*wp; v_w = wp.xyz; v_n = mat3(u_m)*n; v_t = a_t+vec2(e*u_fo,0.);
}`, FS2 = `
precision highp float; uniform float u_ol, u_sh, u_alpha, u_flash, u_lit, u_nt; uniform vec3 u_eye, u_fog, u_glow, u_tone; uniform vec2 u_fr; uniform sampler2D u_tx; varying vec3 v_n, v_w; varying vec2 v_t;
void main(){
  float fog = smoothstep(u_fr.x,u_fr.y,length(v_w-u_eye)); if (u_sh>.5) { gl_FragColor = vec4(.05,.03,.08,.34*(1.-fog)*u_alpha); return; }
  vec3 c = texture2D(u_tx,v_t).rgb; if (u_tone.x>0.) { vec3 c0 = c; float hi = max(c.r,max(c.g,c.b)), sr = (hi-min(c.r,min(c.g,c.b)))/(hi+.001), sat = u_tone.y > 2. ? smoothstep(.08,.24,sr)*step(c.r,c.b) : smoothstep(.25,.50,sr); float a = u_tone.x*3.1416, s = sin(a), k = cos(a); vec3 g = vec3(.57735); c = clamp(c*k+cross(g,c)*s+g*dot(g,c)*(1.-k),0.,1.); float l = dot(c,vec3(.3,.59,.11)); c = mix(c0,clamp(mix(vec3(l),c,u_tone.y)*u_tone.z,0.,1.),sat); }
  if (u_ol>0.) { gl_FragColor = vec4(mix(c*.16+vec3(.015,.012,.04),u_fog,fog),u_alpha); return; }
  if (u_nt>.5) c = vec3(.80,.79,.82);
  vec3 n = normalize(v_n), v = normalize(u_eye-v_w); if (dot(n,v)<0.) n = -n; float d = dot(n,normalize(vec3(.45,.8,.45)));
  c *= mix(vec3(1.), mix(vec3(.74,.70,.84),vec3(1.),smoothstep(-.34,-.18,d))*mix(.95,1.03,smoothstep(.34,.52,d)), u_lit); // 絵にもともと影があるので、足す影はうすく
  c += u_glow*pow(1.-max(dot(n,v),0.),2.2)*.8; c = mix(c,vec3(1.),u_flash); gl_FragColor = vec4(mix(c,u_fog,fog),u_alpha);
}`;

export class Renderer {
  constructor(cv) {
    this.cv = cv; const gl = this.gl = cv.getContext('webgl', { antialias: true, alpha: true, stencil: true, premultipliedAlpha: false });
    if (!gl) throw new Error('この端末では3D表示(WebGL)が使えません');
    this.init();
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    cv.addEventListener('webglcontextrestored', () => { this.init(); this.gen++; this.lost = false; });
    this.gen = 1;
  }
  init() {
    const gl = this.gl, sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS));
    ['a_p', 'a_n', 'a_d'].forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); this.p = p;
    const p2 = this.p2 = gl.createProgram(); gl.attachShader(p2, sh(gl.VERTEX_SHADER, VS2)); gl.attachShader(p2, sh(gl.FRAGMENT_SHADER, FS2)); ['a_p', 'a_t', 'a_n', 'a_b', 'a_w', 'a_e'].forEach((a, i) => gl.bindAttribLocation(p2, i, a)); gl.linkProgram(p2); this.u2 = {}; for (const n of ['vp','m','b','ol','sh','fo','alpha','flash','lit','nt','eye','fog','glow','tone','fr','tx']) this.u2[n] = gl.getUniformLocation(p2, 'u_'+n);
    gl.useProgram(p);
    this.u = {}; for (const n of ['vp','m','an','ol','sh','gr','pal','mark','alpha','flash','eye','fog','glow','fr','ping','face','iris','tex','tx','fo']) this.u[n] = gl.getUniformLocation(p, 'u_'+n);
    gl.enable(gl.DEPTH_TEST); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    [0, 1, 2].forEach(i => gl.enableVertexAttribArray(i));
  }
  resize() {
    const d = Math.min(devicePixelRatio || 1, 2.5), w = Math.round(innerWidth*d), h = Math.round(innerHeight*d);
    if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; }
  }
  bind(mesh) { // mesh.data: [x,y,z, nx,ny,nz, 部位, 濃淡] の並び
    const gl = this.gl;
    if (mesh.gen !== this.gen) { mesh.buf = gl.createBuffer(); mesh.gen = this.gen; gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buf); gl.bufferData(gl.ARRAY_BUFFER, mesh.data, gl.STATIC_DRAW); }
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buf);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24);
  }
  bindTex(t) { // t: {img, gen, id} ふちどりのちらつきを防ぐため縮小版も作る
    const gl = this.gl; gl.activeTexture(gl.TEXTURE0);
    if (t.gen !== this.gen) { t.id = gl.createTexture(); t.gen = this.gen; gl.bindTexture(gl.TEXTURE_2D, t.id); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, t.img); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
    else gl.bindTexture(gl.TEXTURE_2D, t.id);
  }
  skin(it, F) { // 骨つきモデルの準備
    const gl = this.gl, u = this.u2, s = it.skin; if (this.cur !== 2) { gl.useProgram(this.p2); this.cur = 2; [3, 4, 5].forEach(i => gl.enableVertexAttribArray(i)); }
    if (F.two !== this) { F.two = this; gl.uniformMatrix4fv(u.vp, false, F.vp); gl.uniform3fv(u.eye, F.eye); gl.uniform3fv(u.fog, F.fog); gl.uniform2fv(u.fr, F.range); gl.uniform1i(u.tx, 0); }
    s.used = performance.now(); (this.skins ||= new Set()).add(s); s.g ||= new Map(); let b = s.g.get(this); if (!b || b.gen !== this.gen) { b = { gen: this.gen, v: gl.createBuffer(), i: gl.createBuffer(), tex: { img: s.tex.img } }; s.g.set(this, b); gl.bindBuffer(gl.ARRAY_BUFFER, b.v); gl.bufferData(gl.ARRAY_BUFFER, s.vb, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, s.ib, gl.STATIC_DRAW); }
    gl.bindBuffer(gl.ARRAY_BUFFER, b.v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.i); gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, true, 24, 0); gl.vertexAttribPointer(1, 2, gl.UNSIGNED_SHORT, true, 24, 6); gl.vertexAttribPointer(2, 3, gl.BYTE, true, 24, 10); gl.vertexAttribPointer(5, 1, gl.UNSIGNED_BYTE, true, 24, 13); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, false, 24, 14); gl.vertexAttribPointer(4, 4, gl.UNSIGNED_BYTE, true, 24, 18);
    this.bindTex(b.tex); gl.uniformMatrix4fv(u.m, false, it.m); gl.uniform4fv(u.b, it.bones); gl.uniform1f(u.fo, it.blink ? s.fo : 0); gl.uniform1f(u.alpha, it.alpha ?? 1); gl.uniform1f(u.flash, it.flash || 0); gl.uniform1f(u.lit, it.lit ?? 1); gl.uniform1f(u.nt, it.notex ? 1 : 0); gl.uniform3fv(u.glow, it.glow || [0, 0, 0]); gl.uniform3fv(u.tone, it.tone || [0, 1, 1]); gl.uniform1f(u.sh, 0); gl.uniform1f(u.ol, 0);
  }
  wire(it) { const gl = this.gl, s = it.skin, b = s.g.get(this); if (!b.w) { const L = new Uint16Array(s.n*2); for (let i = 0; i < s.n; i += 3) { const [p, q, r] = [s.ib[i], s.ib[i+1], s.ib[i+2]]; L.set([p, q, q, r, r, p], i*2); } b.w = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.w); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, L, gl.STATIC_DRAW); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.w); gl.drawElements(gl.LINES, s.n*2, gl.UNSIGNED_SHORT, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.i); }
  tidy() { // しばらく描いていない恐竜を、描画用のメモリから下ろす(端末のメモリ切れを防ぐ)
    const now = performance.now(), L = this.skins ||= new Set(); if (L.size < 15 || now-(this.tidyAt || 0) < 2000) return; this.tidyAt = now;
    [...L].filter(s => now-s.used > 4000).sort((a, b) => a.used-b.used).slice(0, L.size-12).forEach(s => { const b = s.g?.get(this), gl = this.gl; if (b && b.gen === this.gen) { gl.deleteBuffer(b.v); gl.deleteBuffer(b.i); if (b.w) gl.deleteBuffer(b.w); if (b.tex.id) gl.deleteTexture(b.tex.id); } s.g?.delete(this); L.delete(s); });
  }
  free(mesh) { if (mesh.gen === this.gen) this.gl.deleteBuffer(mesh.buf); mesh.gen = 0; }
  // items: {mesh, pal, m, time, walk, mark, glow, alpha, flash, outline, shadow, ground}
  draw(items, cam, env) {
    if (this.lost) return; this.resize(); items = items.filter(Boolean); this.tidy(); if (items.some(q => q.sub)) items = items.flatMap(q => q.sub ? [q, ...q.sub.map(e => { const b = q.bones, i = e.bone*12; return { ...e, alpha: q.alpha, flash: q.flash, glow: q.glow, m: M.mul(q.m, new Float32Array([b[i], b[i+4], b[i+8], 0, b[i+1], b[i+5], b[i+9], 0, b[i+2], b[i+6], b[i+10], 0, b[i+3], b[i+7], b[i+11], 1])) }; })] : [q]);
    const gl = this.gl, u = this.u, W = this.cv.width, H = this.cv.height, as = W/H;
    gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.clearColor(...env.fog, 0); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT|gl.STENCIL_BUFFER_BIT);
    if (this.cur === 2) [3, 4, 5].forEach(i => gl.disableVertexAttribArray(i)); this.cur = 1; gl.useProgram(this.p); const F = { vp: M.mul(M.persp(cam.fov || .8, as, .05, 90), M.look(cam.eye, cam.at)), eye: cam.eye, fog: env.fog, range: env.range || [900, 999] }; gl.uniformMatrix4fv(u.vp, false, M.mul(M.persp(cam.fov || .8, as, .05, 90), M.look(cam.eye, cam.at)));
    gl.uniform3fv(u.eye, cam.eye); gl.uniform3fv(u.fog, env.fog); gl.uniform2fv(u.fr, env.range || [900, 999]); gl.uniform4fv(u.ping, env.ping || [0, 0, 0, 0]);
    const set = it => {
      if (it.skin) return this.skin(it, F); if (this.cur !== 1) { gl.useProgram(this.p); this.cur = 1; [3, 4, 5].forEach(i => gl.disableVertexAttribArray(i)); }
      this.bind(it.mesh); gl.uniformMatrix4fv(u.m, false, it.m); gl.uniform3fv(u.pal, it.pal);
      gl.uniform4f(u.an, it.time || 0, it.walk || 0, it.mesh.hip || 0, it.mesh.quad || 0);
      gl.uniform1f(u.mark, it.mark || 0); gl.uniform1f(u.alpha, it.alpha ?? 1); gl.uniform1f(u.flash, it.flash || 0); gl.uniform3fv(u.glow, it.glow || [0, 0, 0]);
      gl.uniform1f(u.tex, it.tex ? it.tex.kind || 1 : 0); gl.uniform2fv(u.fo, it.fo || [0, 0]); if (it.tex) { this.bindTex(it.tex); gl.uniform1i(u.tx, 0); } gl.uniform4fv(u.face, it.face || [0, 0, 0, 0]); gl.uniform3fv(u.iris, it.iris || [0, 0, 0]); gl.uniform1f(u.gr, it.ground ? 1 : 0); gl.uniform1f(u.sh, 0); gl.uniform1f(u.ol, 0);
    };
    for (const it of items) {
      set(it); const fade = (it.alpha ?? 1) < 1; fade ? gl.enable(gl.BLEND) : gl.disable(gl.BLEND);
      const U = it.skin ? this.u2 : u, tri = () => it.skin ? (it.wire ? this.wire(it) : gl.drawElements(gl.TRIANGLES, it.skin.n, gl.UNSIGNED_SHORT, 0)) : gl.drawArrays(gl.TRIANGLES, 0, it.mesh.n); gl.disable(gl.CULL_FACE); tri();
      if (it.outline && !fade) { gl.uniform1f(U.ol, it.outline); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); tri(); gl.disable(gl.CULL_FACE); }
    }
    gl.enable(gl.BLEND); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.depthMask(false);
    for (const it of items) if (it.shadow) { set(it); if (it.skin) { gl.uniform1f(this.u2.sh, 1); gl.drawElements(gl.TRIANGLES, it.skin.n, gl.UNSIGNED_SHORT, 0); } else { gl.uniform1f(u.sh, 1); gl.drawArrays(gl.TRIANGLES, 0, it.mesh.n); } }
    gl.depthMask(true); gl.disable(gl.STENCIL_TEST); gl.disable(gl.BLEND);
  }
}
