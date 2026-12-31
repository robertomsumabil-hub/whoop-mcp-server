// The room, drawn live with WebGL. The lights take the colour of whichever deck
// is loud, so a blend shows up as one colour sweeping across the crowd.
const GLSL_V = '#version 300 es\nprecision highp float;\n';
const GL_COMMON = `uniform mat4 vp;uniform vec3 eye;uniform float time,beat,hype,energy,kick;uniform vec3 light;uniform vec3 light2;uniform float front;
  uniform int kind;uniform vec3 dim;uniform vec3 sun;uniform float air;
  vec3 washAt(float x){float s=max(2.,dim.x*.4);return mix(light,light2,smoothstep(front-s,front+s,x));}
  float h1(float x){return fract(sin(x*91.7)*47453.5);}
  float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
`;
const GL_ROOM = `
  uniform mat4 inv;uniform sampler2D led;uniform vec4 sign;in vec2 q;out vec4 o;
  float rect(vec2 p,vec2 c,vec2 h){vec2 d=abs(p-c)-h;return smoothstep(.012,-.012,max(d.x,d.y));}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
  vec3 signAt(vec2 p){vec2 s=vec2((p.x-sign.x+sign.z)/(2.*sign.z),1.-(p.y-sign.y+sign.w)/(2.*sign.w));if(s.x<0.||s.x>1.||s.y<0.||s.y>1.)return vec3(0.);return vec3(1.,.95,.87)*texture(led,s).r*(2.4+.7*kick);}
  float signGlow(vec2 p){vec2 d=max(abs(p-sign.xy)-sign.zw,0.);return exp(-length(d)*5./(.4+sign.w*2.));}
  // A string of bulbs across the room at depth z, hanging between two walls.
  vec3 bulbs(vec3 d,float z,float top,float sag,float gap,float big){float t=(z-eye.z)/d.z;if(t<0.)return vec3(0.);vec3 p=eye+d*t;float w=dim.x;if(abs(p.x)>w)return vec3(0.);
    float u=p.x/w,y=top-sag*(1.-u*u);float i=floor(p.x/gap);vec2 c=vec2((i+.5)*gap,0.);float cu=c.x/w;c.y=top-sag*(1.-cu*cu)-.03;float r=length(p.xy-c);
    return vec3(1.,.66,.32)*(exp(-r*r*900./big)*2.6+exp(-r*18./sqrt(big))*.34)*(.8+.2*sin(i*2.4+beat*3.14))+vec3(.05)*smoothstep(.012,.0,abs(p.y-y));}
  float brick(vec2 b){b*=vec2(1.1,2.2);b.x+=step(.5,fract(b.y*.5))*.5;vec2 f=fract(b);return (.5+.5*smoothstep(0.,.08,f.x)*smoothstep(0.,.12,f.y))*(.72+.28*h2(floor(b)));}
  float ball(vec3 p,vec3 c){vec3 k=normalize(p-c);vec2 a=vec2(atan(k.x,k.z)*7.+time*.55,asin(k.y)*8.);return smoothstep(.34,.12,length(fract(a)-.5))*step(.45,h2(floor(a)));}

  vec3 indoor(vec3 d,out float t){
    if(abs(d.x)<1e-5)d.x=1e-5;if(abs(d.y)<1e-5)d.y=1e-5;float W=dim.x,H=dim.y,Z=dim.z,tf=d.y<0.?-eye.y/d.y:(H-eye.y)/d.y,tx=((d.x>0.?W:-W)-eye.x)/d.x,tz=(Z-eye.z)/d.z;if(tz<0.)tz=1e5;t=min(tf,min(tx,tz));
    vec3 p=eye+d*t,w=washAt(p.x),c;bool fl=t==tf&&d.y<0.,ce=t==tf&&d.y>=0.,sd=t==tx;
    if(kind==0){ // bedroom: one lamp, posters, a window, records
      vec3 lamp=vec3(-2.15,1.15,-4.2),lit=vec3(1.,.55,.25)*(1.5*exp(-length(p-lamp)*.75))+w*(.32+.28*kick)*exp(-abs(p.z+1.)*.12)+vec3(.02,.02,.035);
      vec3 al=vec3(.5,.36,.36);
      if(fl){al=vec3(.42,.24,.15)*(.75+.25*step(.05,fract(p.x*5.)))*(.8+.2*h1(floor(p.x*5.)));float r=length((p.xz-vec2(0.,-2.9))/vec2(1.9,1.25));al=mix(al,mix(vec3(.6,.16,.2),vec3(.75,.6,.45),step(.5,fract(r*5.))),smoothstep(1.02,1.,r));}
      else if(ce)al=vec3(.4,.34,.33);
      else if(sd){if(p.x>0.){vec2 b=p.zy;float in1=rect(b,vec2(-3.05,1.55),vec2(.72,.62));vec3 night=mix(vec3(.10,.11,.24),vec3(.03,.04,.12),smoothstep(1.,2.1,p.y));
            vec2 g=vec2(p.z*16.,p.y*18.);float bld=step(p.y,1.15+.42*h1(floor(p.z*3.6)));night=mix(night,vec3(.02,.02,.05)+vec3(1.,.75,.4)*step(.68,h2(floor(g)))*step(.3,fract(g.x))*step(.35,fract(g.y))*.8,bld);
            float mul=max(rect(b,vec2(-3.05,1.55),vec2(.02,.62)),rect(b,vec2(-3.05,1.55),vec2(.72,.02)));c=al*lit;c=mix(c,vec3(.55,.45,.42)*lit,rect(b,vec2(-3.05,1.55),vec2(.79,.69)));c=mix(c,night,in1*(1.-mul));return c;}
        else{float a=rect(p.zy,vec2(-2.6,1.55),vec2(.38,.52));al=mix(al,mix(vec3(.9,.75,.5),vec3(.85,.25,.15),step(length(p.zy-vec2(-2.6,1.62)),.24)),a);}}
      else{ // back wall
        float a=rect(p.xy,vec2(-.95,1.55),vec2(.33,.47));al=mix(al,mix(vec3(.12,.2,.38),vec3(.95,.85,.6),step(.5,fract((p.x+p.y)*4.))),a);
        a=rect(p.xy,vec2(-.2,1.62),vec2(.27,.38));vec2 e=p.xy-vec2(-.2,1.66);al=mix(al,mix(vec3(.85,.8,.7),vec3(.1),step(abs(length(e)-.13),.05)),a);
        float sh=rect(p.xy,vec2(1.45,.62),vec2(.95,.6));if(sh>.5){float k=floor(p.x*34.);float row=step(.62,p.y);float top=.55+row*.62-.09*h1(k+row*7.);al=p.y<top&&fract(p.y/.62)>.05?mix(vec3(.75,.3,.2),vec3(.25,.45,.6),h1(k*1.7+row))*(.35+.9*h1(k*3.1+row)):vec3(.10,.06,.05);}
        c=al*lit;float gl=length(p.xy-lamp.xy);c+=vec3(1.,.62,.3)*(exp(-gl*7.)*2.2+rect(p.xy,vec2(-2.15,1.2),vec2(.17,.13))*1.6);
        c+=signAt(p.xy)*washAt(0.)*1.1+washAt(0.)*signGlow(p.xy)*.28;return c;}
      return al*lit;}
    if(kind==1){ // house party: mirror ball, kitchen door, fairy lights
      vec3 lit=w*(.36+.35*kick)+vec3(.05,.035,.04)+vec3(1.,.72,.42)*.9*exp(-length(p-vec3(-2.6,1.2,-8.))*.55);vec3 al=vec3(.5,.42,.44);
      if(fl)al=vec3(.36,.2,.13)*(.75+.25*step(.05,fract(p.x*4.)))*(.75+.25*h1(floor(p.x*4.)));else if(ce)al=vec3(.36);
      else if(sd){float k=floor(p.z*.62);vec2 g=vec2(fract(p.z*.62)-.5,p.y-1.65);float fr=rect(g,vec2(0.),vec2(.23,.18+.16*h1(k)));al=mix(al,vec3(.5+.5*h1(k),.35+.4*h1(k+3.),.4+.4*h1(k+9.)),fr*step(.35,h1(k+1.)));}
      else{float door=rect(p.xy,vec2(-2.6,1.),vec2(.62,1.06));vec3 kit=vec3(1.,.8,.5)*(.95-.25*p.y)*(.75+.25*step(.5,p.y))+vec3(.2,.2,.15)*step(1.2,p.y)*step(.5,fract(p.x*3.));c=al*lit;c=mix(c,kit,door);
        c+=signAt(p.xy)*washAt(p.x)*1.2+w*signGlow(p.xy)*.3;c+=mix(light,light2,.5)*ball(p,vec3(0.,2.35,-3.6))*(.5+.5*kick);return c;}
      return al*lit+mix(vec3(1.),w*1.4,.6)*ball(p,vec3(0.,2.35,-3.6))*(.32+.3*kick)*(fl?.5:1.);}
    if(kind==2){ // back bar: backlit bottles, sconces, checker floor
      vec3 am=vec3(1.,.6,.24),lit=w*(.26+.3*kick)+am*.10+am*.75*exp(-max(0.,p.z-Z)*.35),al=vec3(.34,.2,.14);
      if(fl)al=mix(vec3(.08),vec3(.42,.34,.3),mod(floor(p.x*1.3)+floor(p.z*1.3),2.));else if(ce)al=vec3(.14,.1,.09)*(.6+.4*step(.08,fract(p.z*.6)));
      else if(sd){al*=.75+.25*step(.06,fract(p.z*1.8));float k=(fract(p.z/2.6)-.5)*2.6;float s=length(vec2(k,p.y-2.05));c=al*lit+am*(exp(-s*4.2)*.9+smoothstep(.1,.06,s)*2.2);vec2 m=vec2((fract(p.z/2.6+.5)-.5)*2.6,p.y-1.75);float r=length(m*vec2(1.,.75));c=mix(c,w*.35+vec3(.03),smoothstep(.36,.35,r));c+=am*.5*smoothstep(.03,.0,abs(r-.38));return c;}
      else{c=al*lit*.6;vec2 b=vec2(p.x,p.y-1.);if(abs(p.x)<4.3&&b.y>0.&&b.y<1.5){float row=floor(b.y/.5),y=fract(b.y/.5)*.5,k=floor(p.x/.17),x=(fract(p.x/.17)-.5)*.17,hh=.24+.16*h1(k+row*31.),wd=y<hh*.62?.052:mix(.052,.016,smoothstep(.62,.75,y/hh));
          vec3 back=am*(.55+.5*exp(-y*4.))*(.85+.15*sin(p.x*2.));vec3 gl=mix(vec3(.2,.55,.25),mix(vec3(.9,.42,.12),vec3(.75,.85,.9),step(.6,h1(k*2.3+row))),step(.35,h1(k+row*5.)));c=back;if(abs(x)<wd&&y<hh&&h1(k*7.+row)>.1)c=back*gl*(.45+.9*smoothstep(.05,.0,abs(x+.02)));if(y>.475||y<.012)c=vec3(.05,.03,.02);}
        if(p.y<1.05)c=mix(c,vec3(.10,.055,.035)*(lit+.3),.85);c+=signAt(p.xy)*vec3(1.,.8,.7)+w*signGlow(p.xy)*.35;return c;}
      return al*lit;}
    if(kind==4){ // basement: brick on every side, pipes, one strip light
      float bri=sd?brick(p.zy):brick(p.xy);vec3 lit=w*(.16+.32*kick+.9*exp(-abs(fract(p.z/5.)-.5)*7.)*exp(-p.y*.5));
      if(fl){float spots=0.;for(int i=0;i<4;i++){vec2 s=vec2(sin(time*.4+float(i)*2.1)*W*.6,-4.-float(i)*4.5);spots+=exp(-dot(p.xz-s,p.xz-s)*.22);}return w*(.05+spots*.55*(.5+.5*kick));}
      if(ce){float pipe=smoothstep(.5,.42,abs(fract(p.x*.36)-.5)*2.4)*step(.42,abs(fract(p.x*.36)-.5));float ribs=step(.9,fract(p.z*.3));return w*(.05+.10*pipe+.07*ribs)*(1.+kick);}
      if(sd)return lit*bri;
      c=w*(.10+.3*exp(-p.y*.6))*bri+signAt(p.xy)+w*signGlow(p.xy)*.5;return c;}
    // warehouse
    if(fl){float spots=0.;for(int i=0;i<5;i++){vec2 s=vec2(sin(time*.31+float(i)*2.1)*9.,-9.-float(i)*5.);spots+=exp(-dot(p.xz-s,p.xz-s)*.09);}return w*(.08+spots*.6*(.55+.45*kick))*(.8+.2*step(.04,fract(p.x*1.4)));}
    if(ce){float b=step(.93,fract(p.z*.22))+step(.96,fract(p.x*.2));return w*.035*(1.+3.*b);}
    if(sd){float up=exp(-abs(fract(p.z/7.)-.5)*9.)*exp(-p.y*.32);return w*(.10+1.5*up*(.75+.25*kick))*brick(p.zy);}
    c=w*(.08+.42*exp(-p.y*.35));float s=step(abs(p.x-sign.x),sign.z)*step(abs(p.y-sign.y),sign.w);c=mix(c,w*.16,s)+signAt(p.xy);c+=vec3(1.,.72,.4)*1.2*step(abs(p.y-1.5),.05)*step(abs(p.x-9.),3.5);return c;}

  float palm(vec2 p,float lean){if(abs(p.x-lean*1.46)>5.||p.y<0.||p.y>13.)return 0.;p.x-=lean*p.y*p.y*.018;float s=smoothstep(.16,.08,abs(p.x)*(1.+p.y*.02))*step(0.,p.y)*step(p.y,9.);vec2 c=p-vec2(0.,9.);
    for(int i=0;i<9;i++){float a=float(i)*.72-.35+.05*sin(time*.8+float(i)),dir=cos(a),x=c.x*sign2(dir);float len=1.9+1.6*abs(dir);if(x>0.&&x<len){float y=(.9+.5*sin(a*2.))*x-x*x*.42*(.8+.4*h1(float(i)));s=max(s,smoothstep(.34*(1.-x/len)+.05,.0,abs(c.y-y+.12*abs(fract(x*5.)-.5))));}}return s;}

  vec3 outdoor(vec3 d,out float t){
    float az=atan(d.x,-d.z),el=asin(clamp(d.y,-1.,1.)),Z=dim.z;t=60.;vec3 c,w=washAt(eye.x+d.x*dim.x);
    vec3 hor,mid,top;float saz,sel,ss;
    if(kind==3){hor=vec3(1.25,.47,.2);mid=vec3(.6,.2,.4);top=vec3(.10,.08,.27);saz=-.34;sel=.075;ss=.045;}
    else if(kind==6){hor=vec3(1.3,.72,.42);mid=vec3(.85,.45,.5);top=vec3(.24,.34,.62);saz=.13;sel=.07;ss=.055;}
    else{hor=vec3(.10,.07,.19);mid=vec3(.035,.035,.11);top=vec3(.012,.015,.05);saz=9.;sel=0.;ss=.01;}
    float e=max(el,0.);vec3 sky=mix(mix(hor,mid,smoothstep(0.,.22,e)),top,smoothstep(.15,.75,e));
    float cl=noise(vec2(az*5.+time*.004,e*26.));sky+=(kind==7?vec3(.03):vec3(.32,.13,.08))*smoothstep(.55,.95,cl)*smoothstep(.55,.08,e);
    float sr=length(vec2(az-saz,el-sel));if(kind!=7)sky+=vec3(1.5,1.05,.6)*(smoothstep(ss,ss*.86,sr)*1.6+exp(-sr*7.)*.55);
    if(kind==7){vec2 g=vec2(az*90.,el*90.);sky+=step(.985,h2(floor(g)))*smoothstep(.5,.1,length(fract(g)-.5))*.6*smoothstep(.08,.3,e);sky+=w*(.55+.35*kick)*exp(-e*9.);}
    c=sky;
    if(kind==3){for(int L=0;L<2;L++){float k=L==0?13.:7.5,hgt=(L==0?.05:.03)+(L==0?.15:.12)*pow(h1(floor(az*k)+float(L)*17.),1.6);if(el<hgt){vec2 g=vec2(fract(az*k)*7.,(hgt-el)*95.);float win=step(.62,h2(floor(g)+floor(az*k)*13.))*step(.25,fract(g.x))*step(.35,fract(g.y));c=mix(L==0?vec3(.42,.17,.25):vec3(.12,.07,.14),vec3(1.3,.8,.4),win*(L==0?.4:.75));}}}
    if(kind==6){float hill=.018+.03*noise(vec2(az*3.+4.,1.))*smoothstep(.25,.7,abs(az));if(el<hill)c=mix(vec3(.5,.28,.33),hor,.35);}
    if(kind==7){float tr=.022+.014*noise(vec2(az*40.,2.))+.012*noise(vec2(az*9.,5.));if(el<tr)c=vec3(.008,.008,.02);
      vec2 f=vec2(az-.52,el-.17);float r=length(f),a=atan(f.y,f.x)+time*.05;float rim=smoothstep(.006,.0,abs(r-.135)),sp=smoothstep(.05,.0,abs(fract(a*16./6.2832)-.5)*r*3.)*step(r,.135);vec2 bp=vec2(cos(floor(a*24./6.2832+.5)*6.2832/24.),sin(floor(a*24./6.2832+.5)*6.2832/24.))*.135,rp=vec2(cos(a),sin(a))*r;
      c+=light2*rim*.5+vec3(.10)*sp+mix(light,light2,step(.5,fract(a*3./6.2832)))*exp(-length(rp-bp)*260.)*2.2;c=mix(c,vec3(.02),smoothstep(.004,.0,abs(abs(f.x)-(-f.y)*.45))*step(f.y,0.)*step(el,.17)*step(.02,el)*.8);}
    if(d.y<0.){float g=-eye.y/d.y;vec3 p=eye+d*g;
      if(kind==3){if(p.z>Z){t=g;c=(vec3(.30,.17,.13)+w*.28*(.5+.5*kick))*(.75+.25*step(.05,fract(p.x*2.2)))*(.85+.15*h1(floor(p.x*2.2)));c+=vec3(.55,.2,.08)*exp(-abs(p.x+p.z*.33+4.)*.3)*.35;}else{vec2 g2=vec2(az*160.,el*220.);c=vec3(.10,.05,.10)+vec3(1.,.6,.3)*step(.93,h2(floor(g2)))*.7;}}
      else if(kind==6){if(p.z>Z){t=g;float n=noise(p.xz*3.);c=vec3(.62,.4,.28)*(.5+.22*n)+w*.12*(.5+.5*kick);}else{float wv=noise(vec2(p.x*.35,p.z*1.2+time*.7))+.5*noise(vec2(p.x*1.2,p.z*3.-time));float gl=exp(-pow((az-saz)*9.,2.));c=mix(vec3(.30,.33,.45),hor*.75,.45+.3*smoothstep(-.12,0.,el));c+=vec3(1.5,.95,.5)*gl*smoothstep(.75,1.15,wv)*1.2;c=mix(c,vec3(1.1,.95,.85),smoothstep(1.4,.0,abs(p.z-Z+1.2*sin(p.x*.2+time*.3)))*.6);}}
      else{t=min(g,60.);vec2 k=p.xz*vec2(1.5,1.1);vec2 id=floor(k);float hd=smoothstep(.5,.15,length(fract(k+vec2(.5*mod(id.y,2.),0.))-.5));float far=smoothstep(170.,40.,g);float up=.5+.5*sin(beat*3.1416+h2(id)*4.);c=w*(.05+hd*(.16+.3*up*hype)*(.6+.6*kick))*far+vec3(.9,.95,1.)*step(.9965,h2(id+floor(time*.3)))*far;c=mix(sky*.6,c,far);}}
    // things standing on the ground
    float tz=(Z-eye.z)/d.z;if(tz>0.){vec3 p=eye+d*tz;
      if(kind==3&&abs(p.x)<60.){if(p.y>0.&&p.y<1.15){t=tz;c=vec3(.16,.09,.10)*(.6+.8*brick(p.xy))+w*.18;if(p.y>1.05)c=vec3(.5,.26,.18);}
        float post=step(abs(abs(p.x-sign.x)-sign.z*.86),.035)*step(p.y,sign.y)*step(1.,p.y);c=mix(c,vec3(.05),post);float s=step(abs(p.x-sign.x),sign.z)*step(abs(p.y-sign.y),sign.w);c=mix(c,vec3(.05,.03,.05),s*.75)+signAt(p.xy)*vec3(1.,.72,.6);}
      if(kind==6){float a=max(palm(p.xy-vec2(-17.,0.),1.),max(palm((p.xy-vec2(-23.5,0.))*1.25,-.8),max(palm(p.xy-vec2(18.5,0.),-1.1),palm((p.xy-vec2(25.,0.))*1.15,.9))));c=mix(c,vec3(.09,.05,.08),a);
        float post=step(abs(abs(p.x)-sign.z-.25),.12)*step(0.,p.y)*step(p.y,sign.y+sign.w+.6);c=mix(c,vec3(.09,.05,.07),post);float s=step(abs(p.x-sign.x),sign.z)*step(abs(p.y-sign.y),sign.w);c=mix(c,vec3(.16,.07,.12),s*.85)+signAt(p.xy)*vec3(1.,.93,.85);}
      if(kind==7){float s=step(abs(p.x),sign.z)*step(abs(p.y-sign.y),sign.w);c=mix(c,vec3(.012),s)+signAt(p.xy)*1.15;
        float x=abs(abs(p.x)-sign.z-1.6),tw=step(x,1.3)*step(0.,p.y)*step(p.y,sign.y+sign.w+2.);float tr=max(step(1.1,x),step(.86,abs(fract((p.y+x)*.42)*2.-1.)));c=mix(c,vec3(.05)+w*.3*(1.+kick),tw*tr);
        float bar=step(abs(p.y-sign.y-sign.w-1.),.5)*step(abs(p.x),sign.z+2.9);c=mix(c,vec3(.04)+w*.35*step(.5,fract(p.x*.6)),bar);}}
    if(kind==3){c+=bulbs(d,-3.2,4.5,.8,.62,1.)+bulbs(d,-7.5,4.7,.9,.62,2.)+bulbs(d,-12.,4.9,1.,.62,4.);}
    if(kind==6)c+=bulbs(d,-5.,5.6,1.5,1.1,3.)*.8;
    return c;}

  void main(){vec4 a=inv*vec4(q,1.,1.);vec3 d=normalize(a.xyz/a.w-eye);float t;vec3 c;bool out_=dim.y<=0.;
    c=out_?outdoor(d,t):indoor(d,t);vec3 w=washAt(eye.x+d.x*dim.x*1.2);
    if(!out_){vec3 fg=washAt((eye+d*t).x)*.16*(.6+.6*energy);c=mix(fg,c,exp(-t*air));}
    if(kind==1)c+=bulbs(d,-4.2,2.72,.3,.42,.55)+bulbs(d,-7.4,2.72,.28,.42,.9);
    if(kind==0)c+=bulbs(d,-4.55,2.42,.2,.36,.5);
    float hz=exp(-pow(d.y*3.-.22,2.)*2.);c+=w*hz*(.10+.20*energy+.07*kick)*(out_?(kind==7?.7:.16):kind<3?.45:1.);
    c=c/(1.+.28*c);o=vec4(c+(h2(gl_FragCoord.xy+time)-.5)/200.,1.);}`.replace(/sign2\(/g, 'sign3(').replace('float rect(', 'float sign3(float x){return x<0.?-1.:1.;}\n  float rect(');
const GL_PEOPLE_V = `uniform float size;layout(location=0) in vec4 a;layout(location=1) in vec4 b;out vec2 uv;flat out vec3 body,edge,haze,screen;
  void main(){int v=gl_VertexID;vec2 q=vec2(v&1,(v>>1)&1);float here=step(b.w,.06+hype*1.02);float liv=clamp(hype*1.15-.12+b.y*.35-.15,0.,1.);
    float ph=beat*(b.z>.82?.5:1.)+a.w*.1;float jump=pow(abs(sin(3.14159*ph)),1.5)*liv*(.05+.3*liv*energy);float sway=sin(3.14159*beat*.5+a.w*6.28)*(.05+.05*liv);
    float up=liv*(.35+.65*energy)+.12*sin(beat*.19+a.w*30.);float pose=up>.42+b.x*.5?(b.y>.55?2.:1.):(b.y<.09&&liv>.3?3.:(b.y>.93&&liv>.25?3.:0.));
    float kind_=floor(fract(a.w*7.31+b.x*3.)*8.);float hgt=(1.68+.24*b.x)*1.24*size;vec3 p=vec3(a.x,0.,a.z);
    vec3 fwd=normalize(vec3(eye.x-p.x,0.,eye.z-p.z)),r=vec3(fwd.z,0.,-fwd.x);p+=r*((q.x-.5)*hgt*.5+sway*q.y*1.3);p.y+=q.y*hgt+jump*size-(1.-here)*9.;
    gl_Position=vp*vec4(p,1.);uv=vec2((kind_+(fract(a.w*13.)>.5?q.x:1.-q.x))/8.,(pose+1.-q.y)/4.);float dist=length(eye-vec3(a.x,1.,a.z));vec3 one=vec3(1.),tint=.55+.45*cos(vec3(0.,2.1,4.2)+a.w*50.),wash=washAt(a.x);
    float f=exp(-dist*(dim.y>0.?max(air,.036):air*1.6)),near=smoothstep(24.,3.,dist),m=mix(f,1.,.3);
    body=(wash*(.10+.42*near)*mix(one,tint,.35)*(.75+.25*kick)+sun*.20*mix(one,tint,.5)+(kind<3?vec3(1.,.62,.36)*(kind==0?.22:.13)*mix(one,tint,.45):vec3(0.)))*m;
    edge=(mix(wash,one,.22)*(.55+.5*kick)*(.3+.7*f)+sun*1.15)*m;haze=(dim.y>0.?wash*.24*(.6+.6*energy):sun*.62+wash*(kind==7?.16:.05))*(1.-m);
    screen=(pose==3.&&mod(kind_,3.)==0.)?vec3(.95,.97,1.)*m:vec3(0.);}`;
// Everything but the drawing itself is the same across one dancer, so the vertex shader has already worked it out.
const GL_PEOPLE_F = `uniform sampler2D atlas;in vec2 uv;flat in vec3 body,edge,haze,screen;out vec4 o;
  void main(){vec4 s=texture(atlas,uv);if(s.a<.35)discard;o=vec4((screen.x>0.&&s.r>.97&&s.g<.5?screen:body*(s.r*s.b)+edge*s.g)+haze,smoothstep(.35,.6,s.a));}`;
const GL_BEAM_V = `uniform float laser;uniform vec4 rig;out vec2 q;out vec3 col;out float al;
  void main(){int i=gl_InstanceID,v=gl_VertexID;q=vec2(v&1,(v>>1)&1);float fi=float(i);vec3 A,B;float w0,w1,W=dim.x,Z=dim.z,k=rig.z/9.5;
    if(laser<.5){float side=mod(fi,2.)*2.-1.,row=floor(fi/2.),s=time*.23+fi*1.7;
      if(rig.y>0.){A=vec3(side*W*(.15+mod(row,4.)*.21),rig.y,Z*(.25+.31*floor(row/4.)));vec3 d=normalize(vec3(sin(s)*.75-side*.25,-1.,.38+.42*cos(s*.8+fi)));B=A+d*rig.z;}
      else{A=vec3(side*W*(.42+mod(row,6.)*.1),-rig.y,Z*(.55+.4*h1(fi)));vec3 d=normalize(vec3(sin(s)*.5-side*.3,1.,.18*cos(s*.7+fi)));B=A+d*rig.z;}
      w0=.08*k;w1=1.5*k;col=mix(light,light2,step(front,A.x));al=rig.w*(.22+.34*energy+.2*kick)*(.55+.45*sin(beat*.785+fi*1.3));}
    else if(laser<1.5){float s=(fi-5.5)/5.5;float sw=sin(time*.5)*.35;A=vec3(s*.6,eye.y+.55,1.);B=A+normalize(vec3(s*.9+sw,.05+.12*sin(time*.7+fi),-1.))*(-Z+6.);w0=.012;w1=.05*k;col=mix(light2,vec3(1.),.35);al=(laser)*.8;}
    else{float side=mod(fi,2.)*2.-1.,n=floor(fi/2.);float g=laser-2.;A=vec3(side*(5.5+n*3.4),.2,-5.-n*4.);B=A+vec3(.25*sin(time*9.+fi*4.),(3.6+1.4*h1(fi+floor(time*14.)))*sin(3.14159*min(g*1.15,1.)),0.);w0=.42;w1=.10;col=mix(vec3(1.,.42,.10),vec3(1.,.8,.4),h1(fi+floor(time*20.)));al=2.4*smoothstep(1.,.6,g);}
    vec3 p=mix(A,B,q.y),dir=normalize(B-A),r=normalize(cross(dir,eye-p));p+=r*(q.x-.5)*2.*mix(w0,w1,q.y);gl_Position=vp*vec4(p,1.);}`;
const GL_BEAM_F = 'in vec2 q;in vec3 col;in float al;out vec4 o;void main(){float e=1.-abs(q.x*2.-1.);o=vec4(col*al*e*e*pow(1.-q.y,1.1),1.);}';
const GL_CONF_V = `uniform float age;out vec3 col;void main(){float f=float(gl_VertexID);vec3 r=fract(sin(vec3(f*12.9,f*78.2,f*37.7))*43758.5);float t=age,sc=dim.y>0.&&dim.y<3.6?.42:1.;vec3 p;float sz;
  if(kind==7){float n=floor(f/84.),st=n*.42;t=max(0.,age-st);vec3 c=vec3((h1(n+2.)-.5)*52.,15.+11.*h1(n+5.),-52.-12.*h1(n));float th=r.x*6.2832,ph=acos(r.y*2.-1.);vec3 v=vec3(sin(ph)*cos(th),cos(ph),sin(ph)*sin(th))*(7.+3.*r.z);p=c+v*(1.-exp(-1.7*t))/1.2-vec3(0.,.8*t*t*.5,0.);if(age<st)p.y=-50.;sz=2.6;col=mix(mix(light,light2,step(.5,h1(n+9.))),vec3(1.,.85,.6),r.z*.5)*smoothstep(2.6,.6,t)*1.6;}
  else{vec3 v=vec3((r.x-.5)*13.,6.+r.y*5.,-7.-r.z*15.)*sc;float k=1.8;p=vec3((r.x-.5)*8.*sc,1.2,-1.)+v*(1.-exp(-k*t))/k;p.y-=(1.05*t)*sqrt(sc)+.2*sin(t*5.+f)*sc;p.x+=.35*sin(t*2.6+f*2.)*sc;if(dim.y>0.&&dim.y<3.6)p.y=min(p.y,dim.y-.05);sz=clamp((26.+22.*r.z)*sc/max(.4,(vp*vec4(p,1.)).w)*abs(sin(t*6.+f*3.)*.8+.2)*2.4,1.,15.)*step(.02,p.y);col=mix(mix(light,light2,step(.5,r.y)),vec3(1.,.95,.86),step(.62,r.z))*smoothstep(7.,4.5,t);}
  gl_Position=vp*vec4(p,1.);gl_PointSize=sz;}`;

class Club {
  constructor(canvas) {
    this.c = canvas; this.led = document.createElement('canvas'); this.led.width = 1024; this.led.height = 160; this.msg = ''; this.quality = 1; this.look = [0, 0]; this.lookT = [0, 0]; this.crowd = 0.4;
    this.colA = [1, 0.25, 0.12]; this.colB = [0.16, 0.55, 1]; this.burst = -99; this.flame = -99; this.t = 0; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; this.vaos = []; this.ri = 5; this.room = ROOMS[5];
    const g = this.g = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); if (!g) return;
    this.build(); this.setRoom(0);
  }
  prog(v, f) {
    const g = this.g, p = g.createProgram();
    for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const h = g.createShader(t); g.shaderSource(h, GLSL_V + s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(h)); g.attachShader(p, h); }
    g.linkProgram(p); const u = {}; for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i < n; i++) { const nm = g.getActiveUniform(p, i).name.replace('[0]', ''); u[nm] = g.getUniformLocation(p, nm); } return { p, u };
  }
  build() {
    const g = this.g;
    this.pRoom = this.prog('out vec2 q;void main(){q=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(q,1.,1.);}', GL_COMMON + GL_ROOM);
    this.pPeople = this.prog(GL_COMMON + GL_PEOPLE_V, GL_COMMON + GL_PEOPLE_F); this.pBeam = this.prog(GL_COMMON + GL_BEAM_V, GL_BEAM_F); this.pConf = this.prog(GL_COMMON + GL_CONF_V, 'in vec3 col;out vec4 o;void main(){o=vec4(col,1.);}');
    this.none = g.createVertexArray();
    const tex = (unit, src, mip) => { const t = g.createTexture(); g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mip ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); if (mip) { g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAX_LEVEL, 3); g.generateMipmap(g.TEXTURE_2D); } return t; };
    tex(0, drawPeople(), true); this.say('SOUND CHECK'); tex(1, this.led, false); this.dirty = false;
  }
  // Where everyone stands: x, z, two random numbers for looks, two for mood, and
  // how good the night must be before they turn up.
  fill(i) {
    if (this.vaos[i]) return this.vaos[i]; const g = this.g, R = ROOMS[i], P = []; let s = 5 + i * 77; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
    if (R.spots) for (const [x, z, r] of R.spots) P.push([x, 0, z, r, 0.3 + r * 0.4, 0.3 + r * 0.6, rnd(), 0]);
    else { const [rows, z0, gap, w0, w1, dens] = R.crowd; for (let row = 0; row < rows; row++) { const f = row / (rows - 1), z = z0 - row * gap - row * row * (rows > 25 ? 0.008 : 0), half = lerp(w0, w1, Math.min(1, f * 1.6)), n = Math.round(half * 2 * dens / (1 + row * 0.012)); for (let k = 0; k < n; k++) { const x = -half + (k + 0.5 + (rnd() - 0.5) * 0.7) * 2 * half / n; P.push([x, 0, z + (rnd() - 0.5) * 0.6, rnd(), rnd(), rnd(), rnd(), clamp(0.12 + f * 0.66 + (rnd() - 0.5) * 0.4 + Math.abs(x) / half * 0.1, 0, 1)]); } } }
    P.sort((a, b) => a[2] - b[2]); const vao = g.createVertexArray(); g.bindVertexArray(vao); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array(P.flat()), g.STATIC_DRAW);
    for (const k of [0, 1]) { g.enableVertexAttribArray(k); g.vertexAttribPointer(k, 4, g.FLOAT, false, 32, k * 16); g.vertexAttribDivisor(k, 1); }
    return (this.vaos[i] = { vao, n: P.length });
  }
  setRoom(i) { i = clamp(i, 0, ROOMS.length - 1); if (i === this.ri && this.people) return; this.ri = i; this.room = ROOMS[i]; if (this.g) this.people = this.fill(i); this.burst = this.flame = -99; }
  say(text) { if (text === this.msg) return; this.msg = text; const c = this.led.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, 1024, 160); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; let s = 118; do { c.font = `800 ${s}px Archivo, Arial Narrow, sans-serif`; s -= 4; } while (c.measureText(text).width > 980 && s > 40); c.fillText(text, 512, 86); this.dirty = true; }
  confetti() { if (!this.calm) this.burst = this.t; }
  fire() { if (!this.calm && (this.ri === 7 || this.ri === 5)) this.flame = this.t; }
  // v: { beat, hype 0-1, energy 0-1, mix 0-1 (deck 2 share), playing }
  frame(dt, v) {
    const g = this.g; if (!g || !this.pRoom) return; this.t += dt; const dpr = Math.min(devicePixelRatio || 1, 1.5) * this.quality, w = Math.max(2, Math.round(this.c.clientWidth * dpr)), h = Math.max(2, Math.round(this.c.clientHeight * dpr)); if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; }
    this.crowd = lerp(this.crowd, v.hype, 1 - Math.exp(-dt * 0.8)); this.en = lerp(this.en || 0, v.playing ? v.energy : 0.08, 1 - Math.exp(-dt * 3)); this.mx = lerp(this.mx ?? 0, v.mix, 1 - Math.exp(-dt * 6)); for (const i of [0, 1]) this.look[i] = lerp(this.look[i], this.lookT[i], 1 - Math.exp(-dt * 5));
    this.draw(w, h, v);
  }
  draw(w, h, v) {
    const g = this.g, R = this.room, W = R.dim[0], fr = mod(v.beat, 1), kick = v.playing ? Math.exp(-fr * 4.5) * (this.calm ? 0.25 : 1) : 0, dim = 0.5 + 0.5 * this.en;
    // The border between the two deck colours crosses the room as the mix does.
    const l1 = this.colA.map(x => x * dim), l2 = this.colB.map(x => x * dim), front = lerp(1.6, -1.6, this.mx) * Math.min(W, 16), mood = R.spots ? Math.max(this.crowd, 0.3) : this.crowd;
    const asp = w / h, fov = clamp(0.95 / Math.sqrt(asp / 1.9), 0.72, 1.15), f = 1 / Math.tan(fov / 2), yaw = this.look[0] * (W < 6 ? 0.3 : 0.42), pitch = R.eye[2] + this.look[1] * 0.12, bob = this.calm ? 0 : Math.sin(Math.PI * v.beat) * 0.008 * this.en, eye = [this.look[0] * Math.min(0.5, W * 0.1), R.eye[0] + bob, R.eye[1]];
    const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch), F = [sy * cp, sp, -cy * cp], X = [cy, 0, sy], U = [-sy * sp, cp, cy * sp], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], zn = 0.1, zf = 160, A = (zf + zn) / (zn - zf), B = 2 * zf * zn / (zn - zf), sx = f / asp;
    const V = [X, U, F.map(x => -x)], T = V.map(r => -dot(r, eye)), vp = new Float32Array(16); for (let c = 0; c < 4; c++) { const e = c < 3 ? [V[0][c], V[1][c], V[2][c]] : T; vp[c * 4] = sx * e[0]; vp[c * 4 + 1] = f * e[1]; vp[c * 4 + 2] = A * e[2] + (c === 3 ? B : 0); vp[c * 4 + 3] = -e[2]; }
    // Rays only need the camera basis, so build the inverse directly.
    const inv = new Float32Array(16); for (let i = 0; i < 3; i++) { inv[i] = X[i] / sx; inv[4 + i] = U[i] / f; inv[8 + i] = 0; inv[12 + i] = F[i] + eye[i]; } inv[15] = 1;
    g.viewport(0, 0, w, h); g.disable(g.DEPTH_TEST); g.disable(g.BLEND);
    const use = P => {
      g.useProgram(P.p); const u = P.u, f1 = (n, x) => u[n] && g.uniform1f(u[n], x), f3 = (n, x) => u[n] && g.uniform3fv(u[n], x), f4 = (n, x) => u[n] && g.uniform4fv(u[n], x); u.vp && g.uniformMatrix4fv(u.vp, false, vp); u.kind && g.uniform1i(u.kind, this.ri);
      f3('eye', eye); f3('dim', R.dim); f3('sun', R.sun || [0, 0, 0]); f1('air', R.air); f1('size', R.size); f4('sign', R.sign); f4('rig', R.rig); f1('time', this.t * (this.calm ? 0.3 : 1)); f1('beat', this.calm ? v.beat * 0.5 : v.beat); f1('hype', mood); f1('energy', this.en); f1('kick', kick); f3('light', l1); f3('light2', l2); f1('front', front); return u;
    };
    g.activeTexture(g.TEXTURE1); if (this.dirty) { g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, this.led); this.dirty = false; }
    let u = use(this.pRoom); g.uniformMatrix4fv(u.inv, false, inv); g.uniform1i(u.led, 1); g.bindVertexArray(this.none); g.drawArrays(g.TRIANGLES, 0, 3);
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); if (R.rig[0]) { u = use(this.pBeam); g.uniform1f(u.laser, 0); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, R.rig[0]); }
    g.blendFuncSeparate(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA, g.ONE, g.ONE); u = use(this.pPeople); g.uniform1i(u.atlas, 0); g.bindVertexArray(this.people.vao); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, this.people.n);
    g.blendFunc(g.ONE, g.ONE); g.bindVertexArray(this.none); const las = this.ri >= 4 && this.ri !== 6 ? smooth(0.66, 0.85, this.crowd) * smooth(0.6, 0.9, this.en) : 0; if (las > 0.01) { u = use(this.pBeam); g.uniform1f(u.laser, Math.max(0.5, las)); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, 12); }
    const burn = this.t - this.flame; if (burn < 1) { u = use(this.pBeam); g.uniform1f(u.laser, 2 + burn); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, 6); }
    const age = this.t - this.burst; if (age < 7) { g.blendFunc(g.ONE, this.ri === 7 ? g.ONE : g.ZERO); u = use(this.pConf); g.uniform1f(u.age, age); g.drawArrays(g.POINTS, 0, 504); }
  }
  // Small stills of every room for the home screen.
  stills(w, h) {
    if (!this.g || !this.pRoom) return []; const keep = [this.ri, this.crowd, this.en, this.mx, this.burst, this.msg, this.look], out = []; this.c.width = w; this.c.height = h; this.look = [0, 0]; this.say('');
    ROOMS.forEach((r, i) => { this.setRoom(i); this.crowd = 0.78; this.en = 0.85; this.mx = 0.45; this.draw(w, h, { beat: 3.05, playing: true }); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(this.c, 0, 0); out.push(c); });
    [, this.crowd, this.en, this.mx] = keep; this.setRoom(keep[0]); this.burst = keep[4]; this.say(keep[5]); this.look = keep[6]; return out;
  }
}
