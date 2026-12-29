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
uniform mat4 u_vp, u_m; uniform vec4 u_an; uniform float u_ol, u_sh, u_gr; uniform vec3 u_pal[16];
varying vec3 v_a, v_b, v_c, v_n, v_o, v_w; varying vec2 v_d;
void main(){
  vec3 p = a_p; float t = u_an.x, w = u_an.y, hip = u_an.z;
  if (u_gr < .5) {
    if (hip > 0.) {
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
  gl_Position = u_vp*wp; v_w = wp.xyz; v_o = a_p; v_n = mat3(u_m)*a_n; v_d = a_d;
  int k = int(a_d.x+.5);
  if (k==0) { v_a=u_pal[0]; v_b=u_pal[1]; v_c=u_pal[2]; }
  else if (k==3) { v_a=u_pal[3]; v_b=u_pal[4]; v_c=u_pal[5]; }
  else { v_a = u_pal[k]; v_b = v_a; v_c = v_a; }
}`;
const FS = `
#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform vec4 u_ea, u_eb; // 表情
uniform float u_ol, u_sh, u_gr, u_mark, u_alpha, u_flash; uniform vec3 u_eye, u_fog, u_glow; uniform vec2 u_fr; uniform vec4 u_ping, u_an, u_face; uniform vec3 u_iris; uniform float u_tex; uniform sampler2D u_tx;
varying vec3 v_a, v_b, v_c, v_n, v_o, v_w; varying vec2 v_d;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float no(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
// ===== ミミ専用の描画(イラスト基準のセル画調) =====
#ifdef GL_OES_standard_derivatives
#define AA(x) clamp(fwidth(x)*.9,.004,.05)
#else
#define AA(x) .014
#endif
float cov(float x){ float a = AA(x); return smoothstep(-a,a,x); }
float tri(float x){ return abs(fract(x)-.5)*4.-1.; }
vec3 mimiFace(vec3 b, float ty){
  // 顔の丸みにそった座標。ななめから見ても目や口がのびにくい
  float ang = atan(v_o.x,v_o.z+.035); vec2 q = vec2(mix(v_o.x,ang*.1285,.55)/.098,(ty-.695)/.105);
  vec3 c = b*1.015, ink = vec3(.20,.09,.10); float ax = abs(q.x), sx = q.x<0.?-1.:1.;
  c = mix(c,b*vec3(.94,.80,.78),cov(q.y-(.40+.05*tri(q.x*1.3+.2)))*.8);              // 前髪が落とす影
  c = mix(c,vec3(1.,.60,.50),.26*smoothstep(1.,.1,length((vec2(ax-.62,q.y+.46))/vec2(.21,.12)))); // ほお
  float fk = min(min(length(vec2(ax-.55,q.y+.45)),length(vec2(ax-.66,q.y+.41))),length(vec2(ax-.62,q.y+.53))); c = mix(c,vec3(.83,.38,.22),.85*cov(.020-fk));
  // 目: 上まぶたと下まぶたを別々の曲線で作る(楕円にしない)
  float blink = smoothstep(.980,.990,sin(u_an.x*1.15+1.)), o = u_ea.x*(1.-blink), t = (ax-.445)/.262, yb = .050*t-.135;
  float tu = t<-.10 ? (t+.10)/.90 : (t+.10)/1.10, tl = t<.14 ? (t-.14)/1.14 : (t-.14)/.86;
  float cu = pow(max(0.,1.-tu*tu),.56), cl = pow(max(0.,1.-tl*tl),.72), shut = yb-.075*(1.-t*t);
  float U = mix(shut,yb+.228*cu,o), L = mix(shut,yb-(.222-.17*u_ea.w)*cl,min(o,1.)), ey = q.y, inx = cov((1.-abs(t))*.26);
  float eye = cov(U-ey)*cov(ey-L)*inx*step(.03,o);
  vec3 w = mix(vec3(1.,.995,.985),vec3(.80,.77,.84),cov(ey-(U-.052)));
  float is = u_eb.w; vec2 f = vec2((q.x-sx*.428)/(.152*is),(ey+.122)/(.236*is)); float id = length(f);
  vec3 ir = mix(vec3(.50,.93,.76),u_iris*1.02,smoothstep(-.95,-.05,f.y)); ir = mix(ir,u_iris*.36,smoothstep(-.05,.85,f.y));
  ir = mix(ir,vec3(.03,.20,.20),cov(id-.86)); ir = mix(ir,vec3(.02,.10,.12),cov(1.-length((f-vec2(0.,.06))/vec2(.33,.47))));
  ir = mix(ir,vec3(.72,1.,.86),.55*cov(.30-abs(length((f+vec2(0.,-.02))/vec2(.80,.82))-.72)*3.)*smoothstep(-.35,-.62,f.y));
  w = mix(w,ir,cov((1.-id)*.14));
  w = mix(w,vec3(1.),cov((1.-length((f-vec2(-.30,.46))/vec2(.33,.29)))*.04)); w = mix(w,vec3(1.),.92*cov((1.-length((f-vec2(.36,-.40))/vec2(.16,.13)))*.02));
  c = mix(c,w,eye);
  // 上まぶた(太く、目じりへ向かって太る)・まつげ・二重・下まぶた(細く)
  float te = smoothstep(-1.02,.55,t), th = mix(.026,.088,te)*smoothstep(1.36,.90,t), lift = t>.86 ? (t-.86)*.30 : 0.;
  float Ue = t>.86 ? mix(U,yb+.050+.02*o,smoothstep(.86,1.05,t)) : U; float top = Ue+lift+th, bot = Ue+lift-.016*te-.006;
  float line = cov(top-ey)*cov(ey-bot)*smoothstep(-1.04,-.96,t)*step(t,1.34); c = mix(c,ink,line);
  for (int i = 0; i < 3; i++) { float fi = float(i), x0 = .42+fi*.27, len = .088-fi*.010; vec2 p = vec2(t-x0,ey-(U+.052-fi*.012)); float s = p.y/len; c = mix(c,ink,cov(.060*(1.-s)-abs(p.x-s*(.13+fi*.07)))*step(0.,s)*step(s,1.)*step(.25,o)); }
  c = mix(c,b*vec3(.80,.52,.46),.75*cov(.0065-abs(ey-(U+.128-.03*t*t)))*smoothstep(-.62,-.40,t)*smoothstep(.62,.40,t)*step(.25,o));
  c = mix(c,mix(b*.55,ink,.6),cov(.0090-abs(ey-L+.005))*smoothstep(-.45,.25,t)*smoothstep(1.02,.90,t)*step(.25,o));
  // まゆ: 内側は太く、外へ細く
  float bt = (ax-.20)/.50, by = .292+u_ea.z+u_ea.y*(ax-.44)-.42*(ax-.46)*(ax-.46); c = mix(c,vec3(.44,.15,.09),cov(mix(.042,.009,clamp(bt,0.,1.))-abs(q.y-by))*cov(bt*.4)*cov((1.-bt)*.4));
  // 鼻: 影だけで示す
  c = mix(c,b*vec3(.80,.55,.48),.9*cov(1.-length((q-vec2(.020+.010*(q.y+.36),-.36))/vec2(.013,.034))));
  // 口: 上くちびるの曲線から下へ開く
  float mw = u_eb.z, mt = q.x/mw, md = max(0.,1.-mt*mt), my = -.615+q.x*.05, T = my+u_eb.x*.13*mt*mt, dep = u_eb.y*.285*pow(md,.62), B = T-dep, ins = cov((1.-abs(mt))*mw);
  float mo = cov(T-q.y)*cov(q.y-B)*ins*step(.02,u_eb.y); vec3 m = vec3(.50,.10,.13); m = mix(m,vec3(.96,.50,.47),cov(1.-length((q-vec2(.01,my-.265*u_eb.y))/vec2(mw*.68,.135*u_eb.y+.01)))); m = mix(m,vec3(1.,.99,.97),cov(q.y-(T-.062*min(1.,u_eb.y*1.6)*pow(md,.30)))); c = mix(c,m,mo);
  float lw = .0125*pow(md,.35)+.004; float ln = cov(lw-abs(q.y-T))+cov(lw*.85-abs(q.y-B))*step(.02,u_eb.y); c = mix(c,ink,min(1.,ln)*cov((1.02-abs(mt))*mw));
  return c;
}
vec3 mimiCol(float k, float d){
  vec3 b = v_b; float ty = v_o.y/u_face.x;
  if (k>8.5 && k<9.5) { // 肌: 影はうすく、やわらかく
    vec3 c = b*mix(vec3(.93,.80,.78),vec3(1.015),smoothstep(-.10,.04,d));
    if (ty>.583 && v_o.z>.018) c = mix(c,mimiFace(b,ty),mix(1.,.72,smoothstep(.0,-.35,d)));
    if (abs(v_o.x)<.041 && ty<.592 && ty>.540 && v_o.z<.060) c = b*vec3(.86,.68,.64); return c;
  }
  if (k>9.5 && k<10.5) { // 髪: 2段の影と、ギザギザの光のすじ。つやは付けない
    vec3 c = b*mix(vec3(.80,.60,.57),vec3(1.02),cov((d-.06)*.5)); c = mix(c,b*vec3(.62,.44,.45),cov((-.52-d)*.5));
    float az = atan(v_o.x,v_o.z), r = length(v_o.xz); vec3 hl = vec3(1.,.76,.58);
    if (r<.150 && ty>.70) { float s = az*2.3+.2, y0 = .787+.0085*tri(s*1.35), wd = .0072*smoothstep(.10,.75,abs(sin(az*1.9+.35)))*smoothstep(1.5,.9,abs(az))*(1.-smoothstep(.12,.02,abs(az-.56)))-.0006; c = mix(c,hl,.88*cov((wd-abs(ty-y0))*6.)*smoothstep(-.05,.15,d)); }
    else if (abs(v_o.x)>.128) { float x = abs(v_o.x), y0 = .806-(x-.165)*.55+.006*tri(x*62.); c = mix(c,hl,.85*cov((.0062*smoothstep(.236,.19,x)*smoothstep(.130,.150,x)-abs(ty-y0))*6.)*smoothstep(-.05,.15,d)); }
    return c;
  }
  if (k>12.5 && k<13.5) return b;
  return b*mix(vec3(.70,.72,.80),vec3(1.02),cov((d+.02)*.5)); // 服・革
}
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
  if (u_face.w>1.5) c = mimiCol(k,d);
  if (u_tex>.5) { c = texture2D(u_tx,v_d).rgb; c *= mix(mix(vec3(.80,.74,.82),vec3(.95,.92,.93),smoothstep(.560,.580,v_o.y)),vec3(1.02),smoothstep(-.16,.02,d)); if (v_o.y>.566 && v_o.z>.022) { c = texture2D(u_tx,v_d).rgb*1.01;
      if (v_d.y>.60 && fract(u_an.x*.27)>.965) { vec2 q = vec2(v_d.x*2048./.82+111.,(v_d.y*2048.-1260.)/.82+4.); float s = q.x<510.?448.:569.; vec2 e = (q-vec2(s,322.))/vec2(43.,39.); bool hair = c.r>.33 && c.r<.76 && c.g<c.r*.60; // 目を閉じる
        if (dot(e,e)<1. && !hair) { c = vec3(1.,.80,.63); float y = 331.-10.*e.x*e.x; if (abs(q.y-y)<3.6 && abs(e.x)<.86) c = vec3(.13,.07,.09); } } } } // 作者の絵を貼ったモデル
  c = mix(c,vec3(1.),u_flash);
  gl_FragColor = vec4(mix(c,u_fog,fog),u_alpha);
}`;

const EX0 = [1, .1, 0, 0, .3, .25, .2, 1];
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
    this.gl.getExtension('OES_standard_derivatives');
    const gl = this.gl, sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS));
    ['a_p', 'a_n', 'a_d'].forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); gl.useProgram(p);
    this.u = {}; for (const n of ['vp','m','an','ol','sh','gr','pal','mark','alpha','flash','eye','fog','glow','fr','ping','face','iris','tex','tx','ea','eb']) this.u[n] = gl.getUniformLocation(p, 'u_'+n);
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
  free(mesh) { if (mesh.gen === this.gen) this.gl.deleteBuffer(mesh.buf); mesh.gen = 0; }
  // items: {mesh, pal, m, time, walk, mark, glow, alpha, flash, outline, shadow, ground}
  draw(items, cam, env) {
    if (this.lost) return; this.resize();
    const gl = this.gl, u = this.u, W = this.cv.width, H = this.cv.height, as = W/H;
    gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.clearColor(...env.fog, 0); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT|gl.STENCIL_BUFFER_BIT);
    gl.uniformMatrix4fv(u.vp, false, M.mul(M.persp(cam.fov || .8, as, .05, 90), M.look(cam.eye, cam.at)));
    gl.uniform3fv(u.eye, cam.eye); gl.uniform3fv(u.fog, env.fog); gl.uniform2fv(u.fr, env.range || [900, 999]); gl.uniform4fv(u.ping, env.ping || [0, 0, 0, 0]);
    const set = it => {
      this.bind(it.mesh); gl.uniformMatrix4fv(u.m, false, it.m); gl.uniform3fv(u.pal, it.pal);
      gl.uniform4f(u.an, it.time || 0, it.walk || 0, it.mesh.hip || 0, it.mesh.quad || 0);
      gl.uniform1f(u.mark, it.mark || 0); gl.uniform1f(u.alpha, it.alpha ?? 1); gl.uniform1f(u.flash, it.flash || 0); gl.uniform3fv(u.glow, it.glow || [0, 0, 0]);
      const ex = it.ex || EX0; gl.uniform4f(u.ea, ex[0], ex[1], ex[2], ex[3]); gl.uniform4f(u.eb, ex[4], ex[5], ex[6], ex[7]); gl.uniform1f(u.tex, it.tex ? 1 : 0); if (it.tex) { this.bindTex(it.tex); gl.uniform1i(u.tx, 0); } gl.uniform4fv(u.face, it.face || [0, 0, 0, 0]); gl.uniform3fv(u.iris, it.iris || [0, 0, 0]); gl.uniform1f(u.gr, it.ground ? 1 : 0); gl.uniform1f(u.sh, 0); gl.uniform1f(u.ol, 0);
    };
    for (const it of items) {
      set(it); const fade = (it.alpha ?? 1) < 1; fade ? gl.enable(gl.BLEND) : gl.disable(gl.BLEND);
      gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLES, 0, it.mesh.n);
      if (it.outline && !fade) { gl.uniform1f(u.ol, it.outline); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.drawArrays(gl.TRIANGLES, 0, it.mesh.n); gl.disable(gl.CULL_FACE); }
    }
    gl.enable(gl.BLEND); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.depthMask(false);
    for (const it of items) if (it.shadow) { set(it); gl.uniform1f(u.sh, 1); gl.drawArrays(gl.TRIANGLES, 0, it.mesh.n); }
    gl.depthMask(true); gl.disable(gl.STENCIL_TEST); gl.disable(gl.BLEND);
  }
}
