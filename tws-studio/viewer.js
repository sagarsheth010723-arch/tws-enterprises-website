const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
// Use the same indexed 3D models offline and in browsers without GPU acceleration.
const viewer = get('#viewer');
const surface = viewer.querySelector('canvas');
const screenContext = surface.getContext('2d');
const message = viewer.querySelector('[role=status]');
const spin = viewer.querySelector('.spin');
const palette = [
  [8,142,85], [7,66,52], [60,197,123], [125,227,178],
  [232,163,56], [255,202,105], [235,253,235]
];

async function loadModel(key) {
  if (!window.twsMeshes?.[key]) {
    await new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'tws-studio/' + key + '.mesh.js';
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
  }
  const bytes = Uint8Array.from(atob(window.twsMeshes[key]), letter => letter.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  const data = await new Response(stream).arrayBuffer();
  const count = new DataView(data).getUint32(0,true);
  // Each vertex stores three signed 16-bit coordinates, three normal bytes and one material ID.
  const positions = new Int16Array(data,4,count*5);
  const normals = new Int8Array(data,4,count*10);
  const faces = new Uint16Array(data,4+count*10);
  return {positions, normals, faces, count, projected:new Float32Array(count*6)};
}

function project(model, angle, tilt, width, height) {
  const {positions, normals, projected, count} = model;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const up = Math.cos(tilt), down = Math.sin(tilt);
  const scale = width/7.5;
  for (let i=0; i<count; i++) {
    const p = i*5, n = i*10+6, v = i*6;
    const x = positions[p]/4000, y = positions[p+1]/4000, z = positions[p+2]/4000-1.36;
    const depth = y*cos + x*sin;
    projected[v] = width/2 + scale*(x*cos - y*sin);
    projected[v+1] = height/2 - scale*(depth*down + z*up);
    projected[v+2] = z*down - depth*up;

    // Rotate normals into the virtual studio. Broad lights and narrow highlights
    // make the metal edges readable as the model turns.
    const nx = (normals[n]*cos - normals[n+1]*sin)/127;
    const ny = (normals[n+1]*cos + normals[n]*sin)/127;
    const nz = normals[n+2]/127;
    const facing = nz*down - ny*up;
    const light = .57 + .48*Math.max(0,.76*nz-.48*nx-.43*ny) + .14*Math.max(0,nx);
    const highlight = 128*Math.pow(Math.max(0,.74*nz-.4*nx-.54*ny),30)
                    + 100*Math.pow(Math.max(0,.58*nz+.8*nx-.15*ny),20)
                    + 42*Math.pow(1-Math.abs(facing),4);
    const base = palette[normals[n+3]];
    for (let c=0; c<3; c++) projected[v+3+c] = light*base[c] + highlight;
  }
}

// Rasterize only camera-facing triangles. The depth buffer handles intersecting parts.
function paint(model, angle, tilt, frame, depth) {
  const {width,height,data} = frame;
  const {faces,projected:v} = model;
  depth.fill(-Infinity);
  data.fill(0);
  project(model,angle,tilt,width,height);
  for (let i=0; i<faces.length; i+=3) {
    const a=faces[i]*6, b=faces[i+1]*6, c=faces[i+2]*6;
    const ax=v[a], ay=v[a+1];
    const bx=v[b]-ax, by=v[b+1]-ay, cx=v[c]-ax, cy=v[c+1]-ay;
    const det=bx*cy-by*cx;
    if (det>=-.001) continue;
    const left=Math.max(0,Math.ceil(Math.min(ax,v[b],v[c])));
    const right=Math.min(width-1,Math.floor(Math.max(ax,v[b],v[c])));
    const top=Math.max(0,Math.ceil(Math.min(ay,v[b+1],v[c+1])));
    const bottom=Math.min(height-1,Math.floor(Math.max(ay,v[b+1],v[c+1])));
    for (let y=top; y<=bottom; y++) {
      for (let x=left; x<=right; x++) {
        const s=((x-ax)*cy-(y-ay)*cx)/det;
        const t=(bx*(y-ay)-by*(x-ax))/det;
        const r=1-s-t;
        if (s<0 || t<0 || r<0) continue;
        const k=y*width+x;
        const z=r*v[a+2]+s*v[b+2]+t*v[c+2];
        if (z<=depth[k]) continue;
        depth[k]=z;
        for (let j=0; j<3; j++) data[4*k+j]=r*v[a+3+j]+s*v[b+3+j]+t*v[c+3+j];
        data[4*k+3]=255;
      }
    }
  }
  screenContext.putImageData(frame,0,0);
}

let model, pixels, zBuffer, angle, tilt, pointer, spinning, rotationFrame, generation=0;
function renderModel() {
  if (model) paint(model,angle,tilt,pixels,zBuffer);
}
function setSpin(value) {
  spinning = value;
  spin.textContent = value ? 'Pause rotation' : 'Auto rotate';
  cancelAnimationFrame(rotationFrame);
  let previous = performance.now();
  function rotate(now) {
    if (!viewer.open || !spinning) return;
    if (now-previous >= 40) {
      angle += Math.min(now-previous,80)*.00043;
      previous = now;
      renderModel();
    }
    rotationFrame = requestAnimationFrame(rotate);
  }
  if (value) rotationFrame=requestAnimationFrame(rotate);
}
function turn(horizontal, vertical=0) {
  setSpin(false);
  angle+=horizontal;
  tilt=Math.max(-.38,Math.min(1.34,tilt+vertical));
  renderModel();
}
get('.view').onclick = async () => {
  const id=++generation;
  const key=get('#request').dataset.key;
  get('#model-title').textContent = services[key].name;
  message.textContent='Loading model…';
  get('.turn').hidden=true;
  viewer.showModal();
  surface.width=innerWidth<700 ? 570 : 850;
  surface.height=Math.round(surface.width*.82);
  pixels=screenContext.createImageData(surface.width,surface.height);
  zBuffer=new Float32Array(surface.width*surface.height);
  angle=0;
  tilt=.53;
  try {
    const selected=await loadModel(key);
    if (generation!==id || !viewer.open) return;
    model=selected;
    renderModel();
    setSpin(!reduceMotion.matches);
    get('.turn').hidden=false;
    message.textContent='Drag to rotate or use the arrow keys.';
    surface.focus({preventScroll:true});
  } catch {
    if (generation===id) message.textContent='The 3D view could not load. Close and retry in an updated browser.';
  }
};
viewer.querySelector('.close').onclick=()=>viewer.close();
viewer.addEventListener('close',()=>{
  generation++;
  setSpin(false);
  pointer=model=pixels=zBuffer=null;
});
spin.onclick=()=>setSpin(!spinning);
get('.turn button:first-child').onclick=()=>turn(-.35);
get('.turn button:last-child').onclick=()=>turn(.35);
surface.onpointerdown=event=>{
  if (!model) return;
  surface.setPointerCapture(event.pointerId);
  setSpin(false);
  pointer=event;
};
surface.onpointermove=event=>{
  if (pointer?.pointerId!==event.pointerId) return;
  turn((event.clientX-pointer.clientX)*.012,(event.clientY-pointer.clientY)*.009);
  pointer=event;
};
surface.onlostpointercapture=()=>pointer=null;
surface.onkeydown=event=>{
  const steps={ArrowLeft:[-.17,0],ArrowRight:[.17,0],ArrowUp:[0,.12],ArrowDown:[0,-.12]};
  if (steps[event.key]) {
    event.preventDefault();
    turn(...steps[event.key]);
  }
};
