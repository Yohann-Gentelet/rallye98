'use strict';
// CRT output stage. The sky, scene and HUD canvases are composited into one
// 1280 × 180 "video signal", then drawn through a model of a late-90s
// aperture-grille television: limited horizontal bandwidth, a Gaussian beam
// whose spot grows with brightness, RGB phosphor stripes, halation in the
// glass, curved faceplate and vignette. Light is handled in linear space and
// the beam and mask conserve energy, so the picture keeps its overall level.
function createCRT(target, layers) {
  const g = target.getContext('webgl', { antialias: false, alpha: false, depth: false });
  if (!g) return null;
  const SW = 1280,
    LINES = 180,
    GW = 320,
    GH = 90;
  const vertex = `
    attribute vec2 p;
    varying vec2 uv;
    void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
  function program(fragment, names) {
    const prog = g.createProgram();
    for (const [type, src] of [
      [g.VERTEX_SHADER, vertex],
      [g.FRAGMENT_SHADER, 'precision highp float;varying vec2 uv;' + fragment],
    ]) {
      const s = g.createShader(type);
      g.shaderSource(s, src);
      g.compileShader(s);
      if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(s));
      g.attachShader(prog, s);
    }
    g.bindAttribLocation(prog, 0, 'p');
    g.linkProgram(prog);
    if (!g.getProgramParameter(prog, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(prog));
    const loc = {};
    for (const n of names) loc[n] = g.getUniformLocation(prog, n);
    return { prog, loc };
  }
  // Layers arrive premultiplied. Finer layers are averaged over a scanline's height.
  const mix = program(
    `
    uniform sampler2D sky,scene,hud;
    void main(){
      vec4 s=texture2D(sky,uv);
      vec3 c=s.rgb+vec3(.027,.055,.106)*(1.-s.a);
      // The 360-row grid mode folds two rows into each scanline.
      s=.5*(texture2D(scene,uv+vec2(0.,.25/${LINES}.))+texture2D(scene,uv-vec2(0.,.25/${LINES}.)));
      c=s.rgb+c*(1.-s.a);
      // The HUD is drawn in the same 640 x 360 mode: two rows per scanline.
      s=.5*(texture2D(hud,uv+vec2(0.,.25/${LINES}.))+texture2D(hud,uv-vec2(0.,.25/${LINES}.)));
      gl_FragColor=vec4(s.rgb+c*(1.-s.a),1.);
    }`,
    ['sky', 'scene', 'hud'],
  );
  const blur = program(
    `
    uniform sampler2D src;
    uniform vec2 step;
    void main(){
      vec3 c=texture2D(src,uv).rgb*.2;
      c+=(texture2D(src,uv+step*1.45).rgb+texture2D(src,uv-step*1.45).rgb)*.27;
      c+=(texture2D(src,uv+step*3.4).rgb+texture2D(src,uv-step*3.4).rgb)*.13;
      gl_FragColor=vec4(c,1.);
    }`,
    ['src', 'step'],
  );
  const tube = program(
    `
    uniform sampler2D signal,glow;
    uniform vec2 size;
    uniform float time;
    vec3 lin(vec2 p){vec3 c=texture2D(signal,p).rgb;return c*c*sqrt(c);}
    // One scanline's signal after the video amplifier's low-pass.
    vec3 line(float x,float n){
      vec2 p=vec2(x,(n+.5)/${LINES}.);
      const vec2 a=vec2(1.4/${SW}.,0.),b=vec2(3.1/${SW}.,0.);
      return lin(p)*.4+(lin(p+a)+lin(p-a))*.24+(lin(p+b)+lin(p-b))*.06;
    }
    // Beam profile across the scanline. Its area is constant, so a wider
    // bright spot fills the gap to its neighbours without gaining energy.
    vec3 beam(vec3 c,float d){
      vec3 w=mix(vec3(.21),vec3(.4),sqrt(clamp(c,0.,1.)));
      return c*exp(-d*d/(2.*w*w))/(w*2.5066);
    }
    float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){
      // Faceplate curvature: the corners pull in, the edge centres stay put.
      vec2 p=uv*2.-1.,q=p*p;
      p*=1.+vec2(q.y*.026,q.x*.036);
      vec2 t=p*.5+.5;
      float y=t.y*${LINES}.,n=floor(y),d=y-n-.5;
      vec3 c=beam(line(t.x,n-1.),d+1.)+beam(line(t.x,n),d)+beam(line(t.x,n+1.),d-1.);
      // Too few output pixels per scanline would alias: fade to a plain picture.
      float fine=smoothstep(2.,3.2,size.y/${LINES}.);
      c=mix(line(t.x,y-.5),c,fine);
      // Light scattered inside the glass.
      vec3 h=texture2D(glow,t).rgb;
      c+=h*h*sqrt(h)*.13;
      // Aperture grille: vertical phosphor stripes, one triad per three pixels.
      float m=mod(floor(gl_FragCoord.x),3.);
      vec3 stripe=vec3(m<.5,m>.5&&m<1.5,m>1.5);
      c*=mix(vec3(1.),.76+.72*stripe,.35+.65*fine);
      c*=1.-.16*dot(p,p)*dot(p,p)-.05*dot(p,p);
      vec2 e=max(abs(p)-(1.-vec2(.036,.064)),0.)/vec2(.036,.064);
      float inside=1.-smoothstep(.9,1.,length(e));
      c=pow(clamp(c,0.,1.),vec3(1./2.2));
      c+=(hash(gl_FragCoord.xy+fract(time)*61.)-.5)*.014;
      gl_FragColor=vec4(mix(vec3(.012,.013,.016),c,inside),1.);
    }`,
    ['signal', 'glow', 'size', 'time'],
  );
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  g.enableVertexAttribArray(0);
  g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true);
  g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  function texture(filter, w, h) {
    const tex = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, tex);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, filter);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, filter);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    if (w) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null);
    return tex;
  }
  function buffer(w, h) {
    const tex = texture(g.LINEAR, w, h),
      fb = g.createFramebuffer();
    g.bindFramebuffer(g.FRAMEBUFFER, fb);
    g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, tex, 0);
    return { tex, fb, w, h };
  }
  const inputs = [texture(g.NEAREST), texture(g.NEAREST), texture(g.NEAREST)],
    signal = buffer(SW, LINES),
    glowA = buffer(GW, GH),
    glowB = buffer(GW, GH);
  function pass(p, out, textures) {
    g.bindFramebuffer(g.FRAMEBUFFER, out ? out.fb : null);
    g.viewport(0, 0, out ? out.w : target.width, out ? out.h : target.height);
    g.useProgram(p.prog);
    textures.forEach(([name, tex], i) => {
      g.activeTexture(g.TEXTURE0 + i);
      g.bindTexture(g.TEXTURE_2D, tex);
      g.uniform1i(p.loc[name], i);
    });
  }
  const draw = () => g.drawArrays(g.TRIANGLES, 0, 3);
  // Call straight after the layers are painted, within the same frame.
  return function present(now) {
    const ratio = window.devicePixelRatio || 1,
      w = Math.max(1, Math.round(target.clientWidth * ratio)),
      h = Math.max(1, Math.round(target.clientHeight * ratio));
    if (target.width !== w || target.height !== h) {
      target.width = w;
      target.height = h;
    }
    g.activeTexture(g.TEXTURE0);
    layers.forEach((layer, i) => {
      g.bindTexture(g.TEXTURE_2D, inputs[i]);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, layer);
    });
    pass(mix, signal, [
      ['sky', inputs[0]],
      ['scene', inputs[1]],
      ['hud', inputs[2]],
    ]);
    draw();
    pass(blur, glowA, [['src', signal.tex]]);
    g.uniform2f(blur.loc.step, 1 / GW, 0);
    draw();
    pass(blur, glowB, [['src', glowA.tex]]);
    g.uniform2f(blur.loc.step, 0, 1 / GH);
    draw();
    pass(tube, null, [
      ['signal', signal.tex],
      ['glow', glowB.tex],
    ]);
    g.uniform2f(tube.loc.size, w, h);
    g.uniform1f(tube.loc.time, now / 1000);
    draw();
  };
}
