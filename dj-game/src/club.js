// The room, seen from behind the decks. The lights take the colour of whichever
// deck is loud, so a blend shows up as the room changing colour.
const GLSL_V = '#version 300 es\nprecision highp float;\n';
const CELL_W = 128, CELL_H = 256, KINDS = 8, POSES = 4;

function drawPeople() {
  const W = CELL_W * KINDS, H = CELL_H * POSES, mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d', { willReadFrequently: true }); };
  const cloth = mk(), skin = mk(), hair = mk(), all = [cloth, skin, hair];
  // Kind: shoulder half-width, waist, sleeves (0 bare, 1 short, 2 long), hair style, cloth lightness.
  const K = [[19, 14, 0, 'long', 0.75], [24, 19, 1, 'crop', 0.35], [18, 14, 1, 'bun', 1], [25, 20, 2, 'crop', 0.2], [22, 17, 1, 'curl', 0.6], [20, 15, 0, 'bob', 0.3], [24, 20, 1, 'cap', 0.95], [21, 17, 2, 'long', 0.45]];
  const line = (g, w, ...pts) => { g.lineWidth = w; g.beginPath(); g.moveTo(...pts[0]); if (pts.length === 3) g.quadraticCurveTo(...pts[1], ...pts[2]); else g.lineTo(...pts[1]); g.stroke(); };
  for (let pose = 0; pose < POSES; pose++) for (let k = 0; k < KINDS; k++) {
    const [sh, wa, slv, hs, lum] = K[k], tilt = [-5, 3, 6, -2, 0, 5, -4, 2][k] * (pose ? 1.3 : 0.8), T = 98;
    for (const g of all) { g.save(); g.beginPath(); g.rect(k * CELL_W + 2, pose * CELL_H + 2, CELL_W - 4, CELL_H - 4); g.clip(); g.translate(k * CELL_W + 64, pose * CELL_H + 4); g.lineCap = g.lineJoin = 'round'; }
    const c = cloth, s = skin, h = hair, tone = v => { const x = Math.round(255 * v); return `rgb(${x},${x},${x})`; }; c.fillStyle = c.strokeStyle = tone(lum); s.fillStyle = s.strokeStyle = tone(0.8); h.fillStyle = h.strokeStyle = tone(0.2);
    // legs and torso
    c.strokeStyle = tone(0.16); line(c, 17, [-9, 172], [-12, 210], [-13, 252]); line(c, 17, [9, 172], [12, 210], [14, 252]); c.strokeStyle = tone(lum);
    c.beginPath(); c.moveTo(-9, T - 6); c.quadraticCurveTo(-sh + 2, T - 4, -sh, T + 12); c.quadraticCurveTo(-wa + 1, 134, -wa, 150); c.lineTo(-wa - 2, 184); c.lineTo(wa + 2, 184); c.lineTo(wa, 150); c.quadraticCurveTo(wa - 1, 134, sh, T + 12); c.quadraticCurveTo(sh - 2, T - 4, 9, T - 6); c.closePath(); c.fill();
    // neck, head, hair
    const hx = tilt, hy = T - 25; line(s, 10, [0, T], [hx * 0.6, T - 14]);
    if (hs === 'long') { h.beginPath(); h.moveTo(hx, hy - 19); h.bezierCurveTo(hx - 17, hy - 19, hx - 13, hy + 8, hx - 17 - tilt * 0.4, hy + 36); h.quadraticCurveTo(hx - tilt * 0.4, hy + 43, hx + 16 - tilt * 0.4, hy + 35); h.bezierCurveTo(hx + 13, hy + 8, hx + 17, hy - 19, hx, hy - 19); h.fill(); }
    if (hs === 'bob') { h.beginPath(); h.moveTo(hx, hy - 19); h.bezierCurveTo(hx - 19, hy - 19, hx - 14, hy + 6, hx - 15, hy + 15); h.lineTo(hx + 15, hy + 15); h.bezierCurveTo(hx + 14, hy + 6, hx + 19, hy - 19, hx, hy - 19); h.fill(); } if (hs === 'curl') { h.beginPath(); for (let i = 0; i < 9; i++) { const a = Math.PI * (0.88 + i / 8 * 1.24), r = 5 + (i * 7 % 3); h.moveTo(hx, hy); h.arc(hx + Math.cos(a) * 11, hy - 3 + Math.sin(a) * 12, r, 0, 7); } h.fill(); } if (hs === 'bun') { h.beginPath(); h.arc(hx + 3, hy - 20, 6, 0, 7); h.fill(); }
    const face = hs === 'long' || hs === 'bob' || hs === 'curl' ? hair : skin; face.fillStyle = tone(0.8); face.beginPath(); face.ellipse(hx, hy + 1, 10, 13.2, 0, 0, 7); face.fill(); face.fillStyle = tone(face === hair ? 0.12 : 0.8);
    h.beginPath(); const q = k % 2 ? 1 : -1; h.moveTo(hx - 11, hy + 3); h.bezierCurveTo(hx - 15, hy - 24, hx + 15, hy - 24, hx + 11, hy + 3); h.lineTo(hx + 8.6, hy - 4); h.quadraticCurveTo(hx + 5 + q * 3, hy - 8, hx + q * 4, hy - 10); h.quadraticCurveTo(hx - q * 3, hy - 5, hx - 8.6, hy - 4); h.closePath(); h.fill();
    if (hs === 'cap') { h.beginPath(); h.ellipse(hx, hy - 6, 14, 3.4, 0.05, 0, 7); h.fill(); }
    // arms: upper arm to the elbow, forearm to the hand, tapered
    const arm = (q, ex, ey, x, y, front) => { const a = [q * (sh - 3), T + 8], e = [q * ex, ey], w = [q * x, y], up = slv ? cloth : skin, lo = slv === 2 ? cloth : skin, top = front ? hair : null; for (const [g, wd, m, n] of [[top || up, 11, a, e], [top || lo, 8.2, e, w]]) { const was = g.strokeStyle; if (top) g.strokeStyle = tone(g === top && (m === a ? slv : slv === 2) ? lum : 0.8); line(g, wd, m, n); g.strokeStyle = was; } const g = top || skin, f = g.fillStyle; g.fillStyle = tone(0.85); g.beginPath(); g.ellipse(w[0], w[1] - 3, 4.6, 6, 0, 0, 7); g.fill(); g.fillStyle = f; };
    const j = i => ((k * 31 + pose * 17 + i * 13) % 11) - 5;
    if (pose === 0) { arm(-1, sh + 5, 134, sh - 3 + j(1) * 0.6, 164); arm(1, sh + 5, 134, sh - 2 + j(2) * 0.6, 162); }
    else if (pose === 1) { arm(-1, sh + 6, 134, sh - 8, 158); arm(1, sh + 10 + j(1) * 0.5, 82, sh + 4 + j(2), 40 + j(3)); }
    else if (pose === 2) { arm(-1, sh + 11, 84 + j(1) * 0.8, sh + 5 + j(2), 38 + j(3)); arm(1, sh + 10, 80 + j(4) * 0.8, sh + 7 + j(5), 34 + j(6)); }
    else if (k % 3 === 0) { arm(-1, sh + 5, 134, sh - 6, 160); arm(1, sh + 8, 90, 15, 46, true); h.fillStyle = tone(1); h.fillRect(8, 26, 15, 23); h.fillStyle = tone(0.2); }
    else { arm(-1, sh + 9, 112, 3, 66, true); arm(1, sh + 9, 112, 3, 64, true); }
    for (const g of all) g.restore();
  }
  const flat = mk(), rim = mk(); for (const g of all) flat.drawImage(g.canvas, 0, 0); rim.filter = 'blur(.7px)'; rim.drawImage(flat.canvas, 0, 0); rim.globalCompositeOperation = 'destination-out'; rim.drawImage(flat.canvas, -1, 2.6); rim.drawImage(flat.canvas, 1, 2.6);
  const o = flat.getImageData(0, 0, W, H), d = o.data, r = rim.getImageData(0, 0, W, H).data;
  // Red: lightness. Green: rim light. Blue: how much stage light reaches it.
  for (let i = 0; i < d.length; i += 4) { const y = ((i / 4 / W) | 0) % CELL_H, dark = d[i] < 70 && y < 100; d[i + 1] = d[i + 3] > 90 ? r[i + 3] * (dark ? 0.42 : 0.8) : 0; d[i + 2] = 255 * clamp(1.25 - y / 190); }
  return o;
}

class Club {
  constructor(canvas) {
    this.c = canvas; this.led = document.createElement('canvas'); this.led.width = 1024; this.led.height = 160; this.msg = ''; this.quality = 1; this.look = [0, 0]; this.lookT = [0, 0]; this.crowd = 0.4; this.colA = [1, 0.25, 0.12]; this.colB = [0.16, 0.55, 1]; this.burst = -99; this.t = 0; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const g = this.g = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); if (!g) return;
    this.build();
  }
  prog(v, f) { const g = this.g, p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const h = g.createShader(t); g.shaderSource(h, GLSL_V + s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(h)); g.attachShader(p, h); } g.linkProgram(p); const u = {}; for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i < n; i++) { const nm = g.getActiveUniform(p, i).name.replace('[0]', ''); u[nm] = g.getUniformLocation(p, nm); } return { p, u }; }
  build() {
    const g = this.g, COMMON = 'uniform mat4 vp;uniform vec3 eye;uniform float time,beat,hype,energy,kick;uniform vec3 light;uniform vec3 light2;uniform float front;vec3 washAt(float x){return mix(light,light2,smoothstep(front-6.,front+6.,x));}';
    this.room = this.prog('out vec2 q;void main(){q=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(q,1.,1.);}', COMMON + `
      uniform mat4 inv;uniform sampler2D led;in vec2 q;out vec4 o;
      float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
      void main(){vec4 a=inv*vec4(q,1.,1.);vec3 d=normalize(a.xyz/a.w-eye);
        float tf=d.y<0.?-eye.y/d.y:(7.6-eye.y)/d.y, tx=((d.x>0.?15.:-15.)-eye.x)/d.x, tz=(-36.-eye.z)/d.z;if(tz<0.)tz=1e5;
        float t=min(tf,min(tx,tz));vec3 p=eye+d*t;vec3 c=vec3(0.);float fog=exp(-t*.036);
        vec3 wash=washAt(p.x);
        if(t==tf&&d.y<0.){float spots=0.;for(int i=0;i<5;i++){vec2 s=vec2(sin(time*.31+float(i)*2.1)*9.,-9.-float(i)*5.);spots+=exp(-dot(p.xz-s,p.xz-s)*.09);}
          float plank=.8+.2*step(.04,fract(p.x*1.4));c=wash*(.08+spots*.6*(.55+.45*kick))*plank;}
        else if(t==tf){float beam=step(.93,fract(p.z*.22))+step(.96,fract(p.x*.2));c=wash*.035*(1.+3.*beam);}
        else if(t==tx){vec2 b=vec2(p.z*1.1+step(.5,fract(p.y*1.1))*.5,p.y*2.2);vec2 f=fract(b);float mortar=smoothstep(0.,.08,f.x)*smoothstep(0.,.12,f.y);
          float up=exp(-abs(fract(p.z/7.)-.5)*9.)*exp(-p.y*.32);c=wash*(.10+1.5*up*(.75+.25*kick))*(.5+.5*mortar)*(.75+.25*h2(floor(b)));}
        else{float back=exp(-p.y*.35);c=wash*(.08+.42*back);
          vec2 s=vec2((p.x+11.)/22.,1.-(p.y-3.75)/3.44);if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.){float m=texture(led,s).r;c=wash*.16+vec3(1.,.95,.87)*m*(2.6+.7*kick);}
          float bar=step(abs(p.y-1.5),.05)*step(abs(p.x-9.),3.5);c+=vec3(1.,.72,.4)*bar*1.2;}
        c=mix(wash*.16*(.6+.6*energy),c,fog);float hz=exp(-pow(d.y*3.-.22,2.)*2.);c+=washAt(eye.x+d.x*18.)*hz*(.10+.20*energy+.07*kick);c=c/(1.+.28*c);
        o=vec4(c+(h2(gl_FragCoord.xy+time)-.5)/200.,1.);}`);
    this.people = this.prog(COMMON + `layout(location=0) in vec4 a;layout(location=1) in vec4 b;out vec2 uv;out float dist,phone;out vec3 tint;out vec2 wx;
      void main(){int v=gl_VertexID;vec2 q=vec2(v&1,(v>>1)&1);float here=step(b.w,.06+hype*1.02);float liv=clamp(hype*1.15-.12+b.y*.35-.15,0.,1.);
        float ph=beat*(b.z>.82?.5:1.)+a.w*.1;float jump=pow(abs(sin(3.14159*ph)),1.5)*liv*(.05+.3*liv*energy);float sway=sin(3.14159*beat*.5+a.w*6.28)*(.05+.05*liv);
        float up=liv*(.35+.65*energy)+.12*sin(beat*.19+a.w*30.);float pose=up>.42+b.x*.5?(b.y>.55?2.:1.):(b.y<.09&&liv>.3?3.:(b.y>.93&&liv>.25?3.:0.));
        float kind=floor(fract(a.w*7.31+b.x*3.)*8.);float hgt=(1.68+.24*b.x)*1.24;vec3 p=vec3(a.x,0.,a.z);
        vec3 fwd=normalize(vec3(eye.x-p.x,0.,eye.z-p.z)),r=vec3(fwd.z,0.,-fwd.x);p+=r*((q.x-.5)*hgt*.5+sway*q.y*1.3);p.y+=q.y*hgt+jump-(1.-here)*9.;
        gl_Position=vp*vec4(p,1.);uv=vec2((kind+(fract(a.w*13.)>.5?q.x:1.-q.x))/8.,(pose+1.-q.y)/4.);dist=length(eye-vec3(a.x,1.,a.z));phone=(pose==3.&&mod(kind,3.)==0.)?1.:0.;tint=.55+.45*cos(vec3(0.,2.1,4.2)+a.w*50.);wx=vec2(a.x,a.z);}`,
      COMMON + `uniform sampler2D atlas;in vec2 uv;in float dist,phone;in vec3 tint;in vec2 wx;out vec4 o;
      void main(){vec4 s=texture(atlas,uv);if(s.a<.35)discard;vec3 wash=washAt(wx.x);float f=exp(-dist*.042),near=smoothstep(24.,3.,dist);
        vec3 c=wash*s.r*s.b*(.10+.42*near)*mix(vec3(1.),tint,.35)*(.75+.25*kick);c+=(mix(wash,vec3(1.),.22))*s.g*(.55+.5*kick)*(.3+.7*f);
        if(phone>.5&&s.r>.97&&s.g<.5)c=vec3(.95,.97,1.);
        o=vec4(mix(wash*.24*(.6+.6*energy),c,mix(f,1.,.3)),smoothstep(.35,.6,s.a));}`);
    this.beam = this.prog(COMMON + `uniform float laser;out vec2 q;out vec3 col;out float al;
      void main(){int i=gl_InstanceID,v=gl_VertexID;q=vec2(v&1,(v>>1)&1);float fi=float(i);vec3 A,B;float w0,w1;
        if(laser<.5){float side=mod(fi,2.)*2.-1.,row=floor(fi/2.);A=vec3(side*(2.2+mod(row,4.)*3.2),7.3,-9.-floor(row/4.)*11.);float s=time*.23+fi*1.7;
          vec3 d=normalize(vec3(sin(s)*.75-side*.25,-1.,.38+.42*cos(s*.8+fi)));B=A+d*9.5;w0=.08;w1=1.5;col=mix(light,light2,step(front,A.x));al=(.22+.34*energy+.2*kick)*(.55+.45*sin(beat*.785+fi*1.3));}
        else{float s=(fi-5.5)/5.5;float sw=sin(time*.5)*.35;A=vec3(s*.6,3.4,1.);B=A+normalize(vec3(s*.9+sw,.05+.12*sin(time*.7+fi),-1.))*42.;w0=.012;w1=.05;col=mix(light2,vec3(1.),.35);al=laser*.8;}
        vec3 p=mix(A,B,q.y),dir=normalize(B-A),r=normalize(cross(dir,eye-p));p+=r*(q.x-.5)*2.*mix(w0,w1,q.y);gl_Position=vp*vec4(p,1.);}`,
      `in vec2 q;in vec3 col;in float al;out vec4 o;void main(){float e=1.-abs(q.x*2.-1.);o=vec4(col*al*e*e*pow(1.-q.y,1.1),1.);}`);
    this.conf = this.prog(COMMON + `uniform float age;out vec3 col;void main(){float f=float(gl_VertexID);vec3 r=fract(sin(vec3(f*12.9,f*78.2,f*37.7))*43758.5);float t=age;vec3 v=vec3((r.x-.5)*13.,6.+r.y*5.,-7.-r.z*15.);float k=1.8;
        vec3 p=vec3((r.x-.5)*8.,1.2,-1.)+v*(1.-exp(-k*t))/k;p.y-=1.05*t+.2*sin(t*5.+f);p.x+=.35*sin(t*2.6+f*2.);gl_Position=vp*vec4(p,1.);gl_PointSize=clamp((26.+22.*r.z)/gl_Position.w*abs(sin(t*6.+f*3.)*.8+.2)*2.4,1.,15.)*step(.02,p.y);col=mix(mix(light,light2,step(.5,r.y)),vec3(1.,.95,.86),step(.62,r.z))*smoothstep(7.,4.5,t);}`,
      `in vec3 col;out vec4 o;void main(){o=vec4(col,1.);}`);
    let s = 5; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647), P = [];
    for (let row = 0; row < 30; row++) { const z = -0.7 - row * 0.92 - row * row * 0.007, half = Math.min(14.2, 6.5 + row * 0.8), n = Math.round(half * 2 / (0.8 + row * 0.012)); for (let i = 0; i < n; i++) { const x = -half + (i + 0.5 + (rnd() - 0.5) * 0.7) * 2 * half / n; P.push([x, 0, z + (rnd() - 0.5) * 0.6, rnd(), rnd(), rnd(), rnd(), clamp(0.12 + row / 30 * 0.66 + (rnd() - 0.5) * 0.4 + Math.abs(x) * 0.008, 0, 1)]); } }
    P.sort((a, b) => a[2] - b[2]); this.n = P.length; this.vao = g.createVertexArray(); g.bindVertexArray(this.vao); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array(P.flat()), g.STATIC_DRAW);
    for (const i of [0, 1]) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, 4, g.FLOAT, false, 32, i * 16); g.vertexAttribDivisor(i, 1); }
    this.none = g.createVertexArray();
    const tex = (unit, src, mip) => { const t = g.createTexture(); g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mip ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); if (mip) { g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAX_LEVEL, 3); g.generateMipmap(g.TEXTURE_2D); } return t; };
    tex(0, drawPeople(), true); this.say('SOUND CHECK'); tex(1, this.led, false); this.dirty = false;
  }
  say(text) { if (text === this.msg) return; this.msg = text; const c = this.led.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, 1024, 160); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; let s = 118; do { c.font = `800 ${s}px Archivo, Arial Narrow, sans-serif`; s -= 4; } while (c.measureText(text).width > 980 && s > 40); c.fillText(text, 512, 86); this.dirty = true; }
  confetti() { if (!this.calm) this.burst = this.t; }
  // v: { beat, hype 0-1, energy 0-1, mix 0-1 (deck 2 share), playing }
  frame(dt, v) {
    const g = this.g; if (!g || !this.room) return; this.t += dt; const dpr = Math.min(devicePixelRatio || 1, 1.5) * this.quality, w = Math.max(2, Math.round(this.c.clientWidth * dpr)), h = Math.max(2, Math.round(this.c.clientHeight * dpr)); if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; }
    this.crowd = lerp(this.crowd, v.hype, 1 - Math.exp(-dt * 0.8)); this.en = lerp(this.en || 0, v.playing ? v.energy : 0.08, 1 - Math.exp(-dt * 3)); this.mx = lerp(this.mx ?? 0, v.mix, 1 - Math.exp(-dt * 6)); for (const i of [0, 1]) this.look[i] = lerp(this.look[i], this.lookT[i], 1 - Math.exp(-dt * 5));
    const fr = mod(v.beat, 1), kick = v.playing ? Math.exp(-fr * 4.5) * (this.calm ? 0.25 : 1) : 0, dim = 0.5 + 0.5 * this.en;
    // The border between the two deck colours crosses the room as the mix does.
    const l1 = this.colA.map(x => x * dim), l2 = this.colB.map(x => x * dim), front = lerp(24, -24, this.mx);
    const asp = w / h, fov = clamp(0.95 / Math.sqrt(asp / 1.9), 0.72, 1.15), f = 1 / Math.tan(fov / 2), yaw = this.look[0] * 0.42, pitch = -0.115 + this.look[1] * 0.12, bob = this.calm ? 0 : Math.sin(Math.PI * v.beat) * 0.008 * this.en, eye = [this.look[0] * 0.5, 2.85 + bob, 2.2];
    const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch), F = [sy * cp, sp, -cy * cp], R = [cy, 0, sy], U = [-sy * sp, cp, cy * sp], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], zn = 0.1, zf = 90, A = (zf + zn) / (zn - zf), B = 2 * zf * zn / (zn - zf), sx = f / asp;
    const V = [R, U, F.map(x => -x)], T = V.map(r => -dot(r, eye)), vp = new Float32Array(16); for (let c = 0; c < 4; c++) { const e = c < 3 ? [V[0][c], V[1][c], V[2][c]] : T; vp[c * 4] = sx * e[0]; vp[c * 4 + 1] = f * e[1]; vp[c * 4 + 2] = A * e[2] + (c === 3 ? B : 0); vp[c * 4 + 3] = -e[2]; }
    // Rays only need the camera basis, so build the inverse directly.
    const inv = new Float32Array(16); for (let i = 0; i < 3; i++) { inv[i] = R[i] / sx; inv[4 + i] = U[i] / f; inv[8 + i] = 0; inv[12 + i] = F[i] + eye[i]; } inv[15] = 1;
    g.viewport(0, 0, w, h); g.disable(g.DEPTH_TEST); g.disable(g.BLEND);
    const use = P => { g.useProgram(P.p); const u = P.u; u.vp && g.uniformMatrix4fv(u.vp, false, vp); u.eye && g.uniform3fv(u.eye, eye); u.time && g.uniform1f(u.time, this.t * (this.calm ? 0.3 : 1)); u.beat && g.uniform1f(u.beat, this.calm ? v.beat * 0.5 : v.beat); u.hype && g.uniform1f(u.hype, this.crowd); u.energy && g.uniform1f(u.energy, this.en); u.kick && g.uniform1f(u.kick, kick); u.light && g.uniform3fv(u.light, l1); u.light2 && g.uniform3fv(u.light2, l2); u.front && g.uniform1f(u.front, front); return u; };
    g.activeTexture(g.TEXTURE1); if (this.dirty) { g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, this.led); this.dirty = false; }
    let u = use(this.room); g.uniformMatrix4fv(u.inv, false, inv); g.uniform1i(u.led, 1); g.bindVertexArray(this.none); g.drawArrays(g.TRIANGLES, 0, 3);
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); u = use(this.beam); g.uniform1f(u.laser, 0); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, 16);
    g.blendFuncSeparate(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA, g.ONE, g.ONE); u = use(this.people); g.uniform1i(u.atlas, 0); g.bindVertexArray(this.vao); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, this.n);
    g.blendFunc(g.ONE, g.ONE); g.bindVertexArray(this.none); const las = smooth(0.66, 0.85, this.crowd) * smooth(0.6, 0.9, this.en); if (las > 0.01) { u = use(this.beam); g.uniform1f(u.laser, las); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, 12); }
    const age = this.t - this.burst; if (age < 7) { g.blendFunc(g.ONE, g.ZERO); u = use(this.conf); g.uniform1f(u.age, age); g.drawArrays(g.POINTS, 0, 500); }
  }
}
