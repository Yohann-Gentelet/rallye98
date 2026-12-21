'use strict';
const W = 320,
  H = 180;
function canvas(w, h) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  return el.getContext('2d');
}
function rgb(c) {
  return [(c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
}
class Mesh {
  constructor() {
    this.data = [];
  }
  tri(a, b, c, color, tex = 0, uv = [0, 1, 1, 1, 1, 0]) {
    // Plain pushes: a stage is several hundred thousand of these.
    const r = (color >> 16) / 255,
      g = ((color >> 8) & 255) / 255,
      bl = (color & 255) / 255,
      d = this.data;
    d.push(a[0], a[1], a[2], r, g, bl, uv[0], uv[1], tex);
    d.push(b[0], b[1], b[2], r, g, bl, uv[2], uv[3], tex);
    d.push(c[0], c[1], c[2], r, g, bl, uv[4], uv[5], tex);
  }
  quad(a, b, c, d, col, tex = 0, u = 1, v = 1, x = 0, y = 0) {
    this.tri(a, b, c, col, tex, [x, y + v, x + u, y + v, x + u, y]);
    this.tri(a, c, d, col, tex, [x, y + v, x + u, y, x, y]);
  }
  box(x, y, z, w, h, d, c, side = c, top = c) {
    const p = Array.from({ length: 8 }, (_, i) => [
      x + (i & 1 ? w : -w) / 2,
      y + (i & 2 ? h : -h) / 2,
      z + (i & 4 ? d : -d) / 2,
    ]);
    for (const [a, b, e, f, t] of [
      [0, 1, 3, 2, c],
      [5, 4, 6, 7, c],
      [1, 5, 7, 3, side],
      [4, 0, 2, 6, side],
      [2, 3, 7, 6, top],
      [0, 1, 5, 4, side],
    ])
      this.quad(p[a], p[b], p[e], p[f], t);
  }
}
function createRenderer(scene, atlas) {
  const g = scene.getContext('webgl', { antialias: false, alpha: true });
  if (!g) throw Error('WebGL is unavailable. Try Chrome with graphics acceleration enabled.');
  const program = g.createProgram();
  // Face normals for the headlamps come from screen-space derivatives.
  const slopes = !!g.getExtension('OES_standard_derivatives');
  function shader(type, src) {
    const s = g.createShader(type);
    g.shaderSource(s, src);
    g.compileShader(s);
    if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(s));
    g.attachShader(program, s);
  }
  shader(
    g.VERTEX_SHADER,
    `
    attribute vec3 position,tint,material;
    uniform mat3 view,model;
    uniform vec3 eye,origin;
    uniform float lens;
    uniform vec4 wear,tyreFlex;
    uniform vec3 leftSide,rightSide;
    uniform float dirt,damaged;
    varying vec3 color,uv,spot;
    varying float tile,depth,grime,nose,flankSide;
    void main(){
      // Cosmetic damage: crumple the nose, tail or flanks of a car mesh.
      vec3 q=position;
      float shade=1.;
      // Spin first so the footprint stays on the ground. Only the rubber
      // outside the bead moves relative to the hub.
      if(tyreFlex.x!=0. || tyreFlex.y>0.){
        float s=sin(tyreFlex.x), c=cos(tyreFlex.x);
        q.yz=mat2(c,s,-s,c)*q.yz;
        float tread=smoothstep(.26,.326,length(q.yz))*smoothstep(.18,.31,-q.y);
        q.xz+=tread*(tyreFlex.zw+vec2(sign(q.x)*tyreFlex.y*.42,0.));
        q.y=max(q.y,tyreFlex.y-.326);
      }
      if(damaged>.5){
        // Sample the undamaged shell so trim, lamps and body share folds.
        vec2 ends=mix(wear.xy,wear.zw,smoothstep(-.65,.65,q.x));
        float end=q.z>0.?ends.x:ends.y;
        float reach=smoothstep(.78,2.04,abs(q.z));
        float crush=end*reach;
        vec3 side=q.x<0.?leftSide:rightSide;
        float flank=mix(side.y,q.z<0.?side.x:side.z,smoothstep(0.,1.35,abs(q.z)));
        flank*=smoothstep(.38,.85,abs(q.x))*(1.-smoothstep(.8,1.34,q.y));
        float fold=sin(q.z*13.+q.x*3.+q.y*5.);
        float crease=sin(q.y*19.+q.z*3.+q.x*2.);
        // Compress the bumper, buckle the deck behind it and fold the
        // lower panels inward. Leave the roof and wheel hubs in place.
        float buckle=end*4.*reach*(1.-reach)*smoothstep(.38,.76,q.y);
        q.z-=sign(q.z)*crush*(.39+.045*crease);
        q.y+=buckle*(.14+.065*fold)-crush*crush*.105+flank*.045*fold;
        q.x-=sign(q.x)*(flank*(.19+.045*crease)+crush*.055);
        shade-=min(.48,(crush+flank)*(.26-.16*crease)+buckle*(.12-.1*fold));
      }
      // Dirt builds up from the sills.
      grime=dirt*(1.-smoothstep(.12,1.2,position.y))*(.75+.25*sin(position.z*9.+position.y*23.));
      vec3 world=model*q+origin;
      spot=world;
      // The front of a car mesh, where its headlamp lenses are.
      nose=smoothstep(1.45,1.6,position.z);
      flankSide=position.x;
      vec3 p=view*(world-eye);
      float w=p.z;
      vec2 proj=p.xy*lens;
      if(w>0.15)proj=mix(proj,floor(proj/w+.5)*w,.72);
      gl_Position=vec4(proj/vec2(160.,90.),1.001*w-.22,w);
      depth=w;
      color=tint*shade;tile=material.z;
      // Half-affine texturing for the period wobble. Tree billboards (tiles
      // 3 to 6) are tall quads met at close range, where that shears each
      // triangle's copy of the tree apart, so they stay perspective-correct.
      bool tree=(material.z>2.5&&material.z<6.5)||(material.z>119.5&&material.z<121.5);
      float k=mix(1.,max(.01,w),material.z==1.?0.04:tree?0.:.46);
      uv=vec3(material.xy*k,k);
    }`,
  );
  shader(
    g.FRAGMENT_SHADER,
    `
    ${slopes ? '#extension GL_OES_standard_derivatives : enable' : ''}
    precision highp float;
    uniform sampler2D atlas;
    uniform vec3 fog,light,mud,eye,head;
    uniform vec2 range;
    uniform vec4 lamp;
    uniform float ghost,emit,beam,spill,lenses,keep;
    varying vec3 color,uv,spot;
    varying float tile,depth,grime,nose,flankSide;
    // Light from the car's headlamps reaching this point. \`head\` is the
    // middle of the lamps, \`lamp.zw\` the way the car faces.
    float headlamps(){
      vec3 d=spot-head;
      float along=dot(d.xz,lamp.zw),across=abs(d.x*lamp.w-d.z*lamp.z);
      if(along<-.3)return 0.;
      float a=max(along,.4),dist=length(d);
      // Dipped flood: wide and short, with a hard top so it stays on the road.
      float flood=(1.-smoothstep(.42,.8,across/a))*(1.-smoothstep(.04,.16,d.y/a))
        *(.3+.7*smoothstep(1.,12.,along))*.85/(1.+along*along/420.);
      // Driving lamps: a long pencil down the middle, aimed just under level.
      float pencil=(1.-smoothstep(.05,.2,across/a))*(1.-smoothstep(.02,.07,d.y/a))
        *smoothstep(4.,16.,along)*1.05/(1.+dist*dist/3600.);
      float l=flood+pencil;
      ${
        slopes
          ? `// Faces turned to the lamps catch more of them. The ground takes
      // the beam at a graze, so it is left out of this.
      vec3 n=normalize(cross(dFdx(spot),dFdy(spot)));
      if(dot(n,eye-spot)<0.)n=-n;
      if(n.y<.7)l*=.3+1.5*max(0.,dot(n,-d/max(dist,.01)));`
          : ''
      }
      return l;
    }
    void main(){
      float t=floor(tile+.5);
      vec2 grid=vec2(mod(t,16.),floor(t/16.));
      vec2 tc=fract(uv.xy/uv.z);
      vec4 tex=texture2D(atlas,(grid+(.5+tc*255.)/256.)/vec2(16.,16.));
      if(tex.a<.5)discard;
      // One side of the car only: the lamps that still work.
      if(keep*flankSide<0.)discard;
      // Lit headlamps: only the pale warm lenses on a car's nose pass.
      if(lenses>.5&&(nose<.5||tex.r<.97||tex.g<.78||tex.r-tex.b<.04))discard;
      vec3 c=tex.rgb*color;
      vec2 q=mod(floor(gl_FragCoord.xy),2.);
      float d=(2.*q.x+q.y*3.-4.*q.x*q.y)*.25;
      c=mix(c,mud,clamp(grime*(.5+.5*d),0.,.85));
      // A ghost car is a pale checkerboard mesh, as on the original hardware.
      if(ghost>.5){
        if(mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<.5)discard;
        c=mix(c,vec3(.5,.84,1.),.55);
      }
      // Time of day tints everything but lit lamps. Weather sets the fog.
      float glow=beam>0.?beam*headlamps():0.;
      // A little light around the car on the start line, from the floodlights there.
      glow+=spill*(1.-smoothstep(2.,6.,length(spot.xz-head.xz)));
      c*=mix(light+glow*vec3(1.,.92,.74),vec3(1.),emit);
      c=mix(c,fog,smoothstep(range.x,range.y,depth)*.98);
      gl_FragColor=vec4(floor(c*31.+d)/31.,1.);
    }`,
  );
  g.linkProgram(program);
  if (!g.getProgramParameter(program, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(program));
  g.useProgram(program);
  const texture = g.createTexture();
  g.bindTexture(g.TEXTURE_2D, texture);
  g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, atlas);
  for (const param of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER])
    g.texParameteri(g.TEXTURE_2D, param, g.NEAREST);
  g.enable(g.DEPTH_TEST);
  g.depthFunc(g.LEQUAL);
  const loc = {};
  let lampsOn = false;
  for (const n of [
    'model',
    'origin',
    'eye',
    'view',
    'lens',
    'fog',
    'ghost',
    'light',
    'mud',
    'range',
    'emit',
    'beam',
    'wear',
    'tyreFlex',
    'leftSide',
    'rightSide',
    'dirt',
    'damaged',
    'lamp',
    'head',
    'spill',
    'lenses',
    'keep',
  ])
    loc[n] = g.getUniformLocation(program, n);
  g.uniform3f(loc.fog, 0.69, 0.815, 0.86);
  g.uniform3f(loc.light, 1, 1, 1);
  g.uniform3f(loc.mud, 0.8, 0.65, 0.48);
  g.uniform2f(loc.range, 27, 198);
  const attrs = ['position', 'tint', 'material'].map((n) => g.getAttribLocation(program, n));
  for (const a of attrs) g.enableVertexAttribArray(a);
  function upload(mesh) {
    const b = g.createBuffer();
    g.bindBuffer(g.ARRAY_BUFFER, b);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array(mesh.data), g.STATIC_DRAW);
    return { b, n: mesh.data.length / 9 };
  }
  function stream(buffer, mesh) {
    g.bindBuffer(g.ARRAY_BUFFER, buffer.b);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array(mesh.data), g.STREAM_DRAW);
    buffer.n = mesh.data.length / 9;
  }
  function begin(eye, yaw, pitch, lens, grid = false) {
    // The pre-stage inspection uses the higher resolution menu mode.
    const scale = grid ? 2 : 1;
    if (scene.width !== W * scale) {
      scene.width = W * scale;
      scene.height = H * scale;
      g.viewport(0, 0, scene.width, scene.height);
    }
    g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    const a = cos(yaw),
      b = sin(yaw),
      c = cos(pitch),
      d = sin(pitch);
    g.uniform3fv(loc.eye, eye);
    g.uniform1f(loc.lens, lens);
    g.uniformMatrix3fv(loc.view, false, [a, b * d, b * c, 0, c, -d, -b, a * d, a * c]);
  }
  function draw(mesh, x = 0, y = 0, z = 0, yaw = 0, pitch = 0, roll = 0) {
    const a = cos(yaw),
      b = sin(yaw),
      c = cos(pitch),
      d = sin(pitch),
      e = cos(roll),
      f = sin(roll);
    g.uniform3f(loc.origin, x, y, z);
    g.uniformMatrix3fv(loc.model, false, [
      a * e - b * d * f,
      c * f,
      -b * e - a * d * f,
      -a * f - b * d * e,
      c * e,
      b * f - a * d * e,
      b * c,
      d,
      a * c,
    ]);
    g.bindBuffer(g.ARRAY_BUFFER, mesh.b);
    attrs.forEach((v, i) => g.vertexAttribPointer(v, 3, g.FLOAT, false, 36, i * 12));
    g.drawArrays(g.TRIANGLES, 0, mesh.n);
  }
  return {
    begin,
    upload,
    stream,
    draw,
    release: (mesh) => g.deleteBuffer(mesh.b),
    fog: (color) => g.uniform3fv(loc.fog, color),
    light: (color) => g.uniform3fv(loc.light, color),
    range: (near, far) => g.uniform2f(loc.range, near, far),
    mud: (color) => g.uniform3fv(loc.mud, color),
    emit: (amount) => g.uniform1f(loc.emit, amount),
    tyreFlex: (spin = 0, squash = 0, side = 0, along = 0) =>
      g.uniform4f(loc.tyreFlex, spin % TAU, squash, side, along),
    wear: (state) => {
      const d = state?.dent;
      g.uniform1f(loc.dirt, state?.dirt ?? 0);
      g.uniform1f(loc.damaged, d?.some(Boolean) ? 1 : 0);
      if (!d) return;
      g.uniform4f(loc.wear, d[0], d[1], d[2], d[3]);
      g.uniform3f(loc.leftSide, d[4], d[5], d[6]);
      g.uniform3f(loc.rightSide, d[7], d[8], d[9]);
    },
    // Headlamps at (x, y, z) pointing along (dx, dz). \`spill\` lights the car itself.
    lamp: (x, y, z, dx, dz, on, spill = 0) => {
      lampsOn = !!on;
      g.uniform3f(loc.head, x, y, z);
      g.uniform4f(loc.lamp, x, z, dx, dz);
      g.uniform1f(loc.beam, on);
      g.uniform1f(loc.spill, spill);
    },
    lampsOn: () => lampsOn,
    lenses: (on) => g.uniform1f(loc.lenses, on ? 1 : 0),
    // Draw only the left (-1) or right (1) half of a mesh, or all of it (0).
    half: (side) => g.uniform1f(loc.keep, side),
    // Replace one 256 px tile of the atlas, for liveries.
    patch: (tile, image) =>
      g.texSubImage2D(g.TEXTURE_2D, 0, (tile % 16) * 256, floor(tile / 16) * 256, g.RGBA, g.UNSIGNED_BYTE, image),
    ghost: (on) => g.uniform1f(loc.ghost, on ? 1 : 0),
    atlas: (image) => g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, image),
  };
}
