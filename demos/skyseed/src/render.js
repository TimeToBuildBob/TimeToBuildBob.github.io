import * as T from "../vendor/three.module.min.js";
import { occludes } from "./camera.js";
import { random } from "./world.js";
import { DT, DUSK, RADIUS, GATE } from "./sim.js";

const tau = Math.PI * 2;
const rock = new T.DodecahedronGeometry(1);
const cone = new T.ConeGeometry(1, 1, 7);
const ball = new T.IcosahedronGeometry(1);
function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
function mesh(parent, geometry, color, x, y, z, w = 1, h = w, d = w) {
  const m = new T.Mesh(
    geometry,
    color.isMaterial
      ? color
      : new T.MeshStandardMaterial({
          color,
          flatShading: true,
          side: T.DoubleSide,
        })
  );
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  parent.add(m);
  return m;
}
const light = (color, opacity = 1) =>
  new T.MeshBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
    depthWrite: opacity === 1,
    side: T.DoubleSide,
  });
function batch(parent, geometry, count, make) {
  const m = new T.InstancedMesh(
    geometry,
    new T.MeshLambertMaterial({ flatShading: true }),
    count
  );
  const obj = new T.Object3D();
  for (let n = 0; n < count; n++) {
    const [x, y, z, w, h, d, c, angle = 0] = make(n);
    obj.position.set(x, y, z);
    obj.rotation.y = angle;
    obj.scale.set(w, h, d);
    obj.updateMatrix();
    m.setMatrixAt(n, obj.matrix);
    m.setColorAt(n, new T.Color(c));
  }
  parent.add(m);
  return m;
}
function glider(scene) {
  const plane = group(scene);
  // Swept fabric panels with a raised spar and upturned tips.
  for (const side of [-1, 1]) {
    const point = (u, v) => [
      side * u * 5.2,
      0.22 + u * u * 0.62 - Math.abs(v - 0.34) * 0.48,
      -2.4 + u * 5 + v * (5 - 4.1 * u),
    ];
    const cuts = [0, 0.18, 0.61, 0.69, 0.79, 0.84, 1];
    for (let j = 1; j < cuts.length; j++) {
      const a = cuts[j - 1],
        b = cuts[j],
        vertices = [];
      for (const [v, w] of [
        [0, 0.34],
        [0.34, 1],
      ]) {
        vertices.push(
          ...point(a, v),
          ...point(b, v),
          ...point(b, w),
          ...point(a, v),
          ...point(b, w),
          ...point(a, w)
        );
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
      geo.computeVertexNormals();
      mesh(
        plane,
        geo,
        [0, 0xff4626, 0xfff0cc, 0xf43e21, 0xffc338, 0xfff4db, 0xf43e21][j],
        0,
        0,
        0
      );
    }
    mesh(
      plane,
      rock,
      0x243650,
      side * 0.54,
      -0.48,
      0.65,
      0.085,
      0.085,
      1.8
    ).rotation.z = side * 0.4;
  }
  mesh(plane, rock, 0x552f42, 0, -0.24, 0.32, 0.49, 0.5, 2.95);
  mesh(plane, ball, 0x163754, 0, 0.24, 0.05, 0.46, 0.54, 0.88);
  mesh(
    plane,
    rock,
    0xff5221,
    0,
    0.12,
    2.12,
    0.105,
    0.84,
    0.86
  ).rotation.x = 0.42;
  return plane;
}
function island(scene, i, r) {
  const base = group(scene, i.tree.x, i.y - 21, -i.tree.z);
  const top = mesh(
    base,
    new T.CylinderGeometry(33, 31, 4, 12),
    0xc48459,
    0,
    -2,
    0
  );
  mesh(base, new T.CylinderGeometry(31, 19, 15, 12), 0x935266, 0, -11, 0);
  mesh(base, cone, 0x484063, 0, -31, 0, 22, 32, 22).rotation.x = Math.PI;
  batch(base, rock, 42, (n) => {
    const a = n * 2.4,
      b = 24 + r() * 5,
      w = 4 + r() * 6;
    return [
      Math.sin(a) * b,
      -9 - r() * 9,
      Math.cos(a) * b,
      w,
      5 + r() * 14,
      w,
      [0x744767, 0xad6162, 0x534068][n % 3],
      a,
    ];
  });
  const grove = group(base);
  batch(grove, cone, 54, (n) => {
    const a = n * 2.4,
      b = 11 + r() * 18,
      w = 1.6 + r() * 3;
    return [
      Math.cos(a) * b,
      3,
      Math.sin(a) * b,
      w,
      6 + r() * 9,
      w,
      [0x176858, 0x239273, 0x87be45][n % 3],
      a,
    ];
  });
  mesh(grove, new T.CylinderGeometry(1.3, 3, 17, 7), 0x743c39, 0, 8, 0);
  batch(grove, ball, 15, (n) => [
    Math.sin(n * 2.4) * 6,
    15 + r() * 8,
    Math.cos(n * 2.4) * 6,
    6,
    6,
    6,
    [0xff9f22, 0xffcd39, 0xff7629][n % 3],
  ]);
  const seed = mesh(grove, ball, light(0xfffbc1), 0, 26, 0, 2, 3, 2);
  const gate = group(scene, i.x, i.y, -i.z);
  gate.rotation.y = -i.angle;
  for (const [width, alpha] of [
    [2.6, 0.12],
    [1.45, 0.32],
    [0.74, 1],
  ]) {
    mesh(
      gate,
      new T.TorusGeometry(GATE, width, 8, 56),
      light(alpha === 1 ? 0xffed63 : 0xff8a0d, alpha),
      0,
      0,
      0
    );
  }
  for (let n = 0; n < 8; n++) {
    const a = (n * tau) / 8;
    mesh(
      gate,
      new T.OctahedronGeometry(),
      light(0xffcd45),
      Math.cos(a) * 17,
      Math.sin(a) * 17,
      0,
      1.05,
      1.05,
      1.05
    );
  }
  const air = group(scene, i.thermal.x, 0, -i.thermal.z);
  mesh(
    air,
    new T.CylinderGeometry(RADIUS, RADIUS, 128, 24, 1, true),
    light(0x29fcd7, 0.095),
    0,
    64,
    0
  );
  const spiral = group(air);
  const streak = light(0x56ffde, 0.82);
  for (let n = 0; n < 36; n++) {
    const a = n * 2.4;
    const m = mesh(
      spiral,
      rock,
      streak,
      Math.sin(a) * 19,
      128 * r(),
      Math.cos(a) * 19,
      0.27,
      0.65 + r() * 2,
      0.27
    );
    m.rotation.order = "YXZ";
    m.rotation.y = a;
    m.rotation.z = -0.42;
  }
  for (let n = 0; n < 5; n++) {
    const arc = mesh(
      spiral,
      new T.TorusGeometry(19, 0.16, 4, 42, 4.7),
      streak,
      0,
      0,
      0
    );
    arc.rotation.order = "YXZ";
    arc.rotation.set(1.36, n * 2, 0);
    arc.userData.offset = n * 25;
  }
  const dry = new T.Color(0xc48459),
    green = new T.Color(0x77ca51);
  const solids = [];
  base.traverse((obj) => {
    if (obj.isMesh) solids.push(obj);
  });
  const bounds = new T.Box3();
  return (state, t, camera, glider) => {
    top.material.color.lerpColors(dry, green, state.growth);
    grove.scale.setScalar(state.growth);
    grove.visible = state.alive;
    seed.position.y = 27 + Math.sin(3 * t);
    // Gate and thermal are separate from the solid island and stay visible.
    grove.updateWorldMatrix(true, false);
    for (const solid of solids)
      solid.visible = !occludes(camera, glider, bounds.setFromObject(solid));
    gate.visible = !state.alive;
    air.visible = state.alive;
    spiral.rotation.y = t * 0.68;
    for (const m of spiral.children)
      if (m.userData.offset !== undefined)
        m.position.y = (m.userData.offset + t * 6) % 125;
  };
}
export function renderer(canvas, initial) {
  const engine = new T.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(60, 1, 0.2, 3300);
  const r = random(127);
  const sky = mesh(
    scene,
    new T.SphereGeometry(2500, 32, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { dusk: { value: 0 } },
      vertexShader:
        "varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 dir;uniform float dusk;
 void main(){
 vec3 n=normalize(dir);
 vec3 top=mix(vec3(.09,.49,.86),vec3(.22,.15,.46),dusk);
 vec3 low=mix(vec3(1.,.91,.73),vec3(1.,.47,.38),dusk);
 vec3 col=mix(low,top,pow(clamp(n.y*1.65,0.,1.),.56));
 float d=distance(n,normalize(vec3(.57,.27-.2*dusk,-1.)));
 col+=vec3(.42,.29,.12)*exp(-d*6.);
 gl_FragColor=vec4(mix(col,vec3(1.,1.,.88),1.-smoothstep(.055,.058,d)),1.);
 }`,
    }),
    0,
    0,
    0
  );
  scene.fog = new T.FogExp2(0xe3e6ee, 0.0013);
  scene.add(new T.HemisphereLight(0xfffaff, 0xffc4c6, 1.65));
  const sun = new T.DirectionalLight(0xffecd0, 2.05);
  sun.position.set(45, 76, -24);
  scene.add(sun);
  const backdrop = group(scene);
  mesh(
    backdrop,
    new T.PlaneGeometry(4600, 4600),
    light(0x9fcee3),
    0,
    -5,
    0
  ).rotation.x = -Math.PI / 2;
  batch(backdrop, cone, 85, (n) => {
    const a = n * 2.4,
      h = 130 + r() * 340;
    return [
      900 * Math.sin(a),
      -60,
      900 * Math.cos(a),
      160,
      h,
      155,
      0x465888,
      a,
    ];
  });
  const clouds = batch(backdrop, rock, 670, (n) => {
    const a = n * 2.4,
      b = 80 + r() * 720;
    return [
      Math.sin(a) * b,
      -13,
      Math.cos(a) * b,
      32 + r() * 64,
      10 + r() * 21,
      25 + r() * 38,
      0xb9d7ed,
      a,
    ];
  });
  batch(backdrop, ball, 125, (n) => {
    const a = Math.floor(n / 5) * 2.4;
    return [
      Math.sin(a) * 580 + r() * 95,
      118 + r() * 64,
      Math.cos(a) * 580,
      35 + r() * 60,
      10 + r() * 24,
      41,
      0xfffaf0,
    ];
  });
  const islands = initial.islands.map((i) => island(scene, i, r));
  const plane = glider(scene);
  function resize() {
    engine.setPixelRatio(Math.min(1.5, devicePixelRatio));
    engine.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener("resize", resize);
  return (s, p, t) => {
    const { x, y, z, heading: h } = s;
    plane.position.set(x, y, -z);
    plane.rotation.order = "YXZ";
    plane.rotation.set(s.pitch * 0.34, -h, -s.bank * 0.83);
    const back = Math.max(16, 13 / camera.aspect);
    camera.position.set(
      x - back * Math.sin(h),
      y + 0.32 * back,
      -z + back * Math.cos(h)
    );
    camera.rotation.order = "YXZ";
    camera.rotation.set(-0.136 + s.pitch * 0.1, -h, s.bank * -0.062);
    sky.position.copy(camera.position);
    sky.material.uniforms.dusk.value = Math.max(
      0,
      ((s.ticks * DT) / DUSK) * 1.65 - 0.65
    );
    backdrop.position.set(x, 0, -z);
    // Drift the cloud deck against the flight path.
    clouds.position.set(-80 * Math.sin(x / 110), 0, 80 * Math.sin(z / 110));
    islands.forEach((draw, n) =>
      draw(s.islands[n], t, camera.position, plane.position)
    );
    engine.render(scene, camera);
    if (!p) return;
    const v = new T.Vector3(p.x, p.y, -p.z).project(camera);
    return { x: v.x, y: v.y, behind: v.z > 1 };
  };
}
