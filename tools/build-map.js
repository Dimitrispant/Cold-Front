// Redraws public/map.js from Natural Earth data (public domain). The game does not need this to run.
//   cd tools && npm i d3-geo@3 topojson-client@3 topojson-server@3 topojson-simplify@3 world-atlas@2 polygon-clipping
//   node build-map.js && mv map.js ../public/map.js
const d3={...require('d3-geo')},tc=require('topojson-client'),ts=require('topojson-server'),sm=require('topojson-simplify'),pc=require('polygon-clipping'),fs=require('fs');
const src=JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-50m.json'));
const G=src.objects.countries.geometries,by=n=>G.filter(g=>n.includes(+g.id)||n.includes(g.properties.name));
const merge=n=>{const g=by(n);if(g.length<n.length)console.error('missing',n.filter(x=>!g.some(y=>+y.id===x||y.properties.name===x)));return tc.merge(src,g)};
const SETS={us:[840],su:[643,804,112,498,440,428,233,268,51,31,398,860,795,417,762],ca:[124],gb:[826],fr:[250],it:[380],gr:[300],tr:[792],jp:[392],pl:[616],cs:[203,703],hu:[348],ro:[642],bg:[100],cu:[192],kp:[408],yu:[688,191,70,705,499,807,'Kosovo'],fi:[246],eg:[818],ir:[364],af:[4],in:[356],vn:[704],
 xw:[578,208,352,56,528,442,620,410,304],xe:[496]};
// inner German border, simplified by hand
const EAST=[[[10.93,54.4],[10.9,53.96],[10.78,53.75],[10.62,53.38],[11.1,53.2],[11.6,53.04],[11.25,52.87],[10.8,52.84],[10.95,52.55],[11.05,52.2],[10.6,51.95],[10.68,51.62],[10.2,51.5],[9.95,51.33],[10.2,51.1],[10.0,50.8],[10.12,50.53],[10.55,50.35],[11.2,50.3],[11.4,50.5],[11.9,50.4],[12.1,50.32],[12.3,50.1],[15.6,50.4],[15.6,55],[11.6,55],[10.93,54.4]]];
const de=tc.feature(src,by([276])[0]).geometry,mp=g=>g.type==='Polygon'?[g.coordinates]:g.coordinates;
const f={};for(const k in SETS)f[k]=merge(SETS[k]);
f.dd={type:'MultiPolygon',coordinates:pc.intersection(mp(de),EAST)};f.wg={type:'MultiPolygon',coordinates:pc.difference(mp(de),EAST)};
const used=new Set(Object.values(SETS).flat().concat(276).map(String));
const rest=G.filter(g=>!used.has(String(+g.id))&&!used.has(g.properties.name)&&g.properties.name!=='Antarctica');
f.zz=tc.merge(src,rest);
const lines=tc.mesh(src,{type:'GeometryCollection',geometries:rest},(a,b)=>a!==b);
// d3 wants clockwise outer rings; polygon-clipping returns the opposite
const area=r=>{let a=0;for(let i=0;i<r.length-1;i++)a+=r[i][0]*r[i+1][1]-r[i+1][0]*r[i][1];return a};
for(const k of['dd','wg'])f[k].coordinates=f[k].coordinates.map(p=>p.map((r,i)=>(area(r)>0)===(i===0)?r.slice().reverse():r));
let topo=ts.topology(Object.fromEntries(Object.entries(f).map(([k,g])=>[k,{type:'Feature',properties:{},geometry:g}])),2e5);
topo=sm.presimplify(topo,sm.sphericalTriangleArea);topo=sm.simplify(topo,+process.argv[2]||1.6e-6);topo=sm.filter(topo,sm.filterWeight(topo,3e-5,sm.sphericalRingArea));
const S=1000,R=478,lon0=2,base=d3.geoStereographic().rotate([-lon0,-90]).clipAngle(79.5).translate([S/2,S/2]).precision(.2);
base.scale(R/(2*Math.tan(79.5/2*Math.PI/180))*2/1);
{const p=base([lon0,10.5]);const r=Math.hypot(p[0]-500,p[1]-500);base.scale(base.scale()*R/r)}
// a gentle lens over Europe so that its small countries can be read
const F=base([15,49]),D=300,A=+process.argv[3]||.85;
const lens=(x,y)=>{const dx=x-F[0],dy=y-F[1],d=Math.hypot(dx,dy);if(d>=D||!d)return[x,y];const q=d/D,k=(1+A)*q/(A*q+1)/q;return[F[0]+dx*k,F[1]+dy*k]};
const fish=d3.geoTransform({point(x,y){const p=lens(x,y);this.stream.point(p[0],p[1])}}),proj={stream:s=>base.stream(fish.stream(s))};
const P=d3.geoPath(proj).digits(1),pt=(a,b)=>lens(...base([a,b])).map(v=>+v.toFixed(1));
const out={size:S,r:R,land:{},grid:'',mesh:'',at:{},curtain:[]};
for(const k in topo.objects)out.land[k]=P(tc.feature(topo,topo.objects[k]));
out.mesh=P(lines);
out.grid=P(d3.geoGraticule().extentMajor([[-180,0],[180,90]]).extentMinor([[-180,10],[180,80]]).step([30,20])());
const AT={us:[-99,39.5],su:[72,59],ca:[-103,57],gb:[-1.8,52.9],fr:[2.4,46.7],wg:[8.7,50],it:[12.6,42.8],gr:[22.2,39.3],tr:[34.5,39],jp:[138,36.4],dd:[12.9,52.3],pl:[19.6,52],cs:[17.2,49.2],hu:[19.4,47],ro:[25,45.9],bg:[25.2,42.6],cu:[-78.8,21.9],kp:[127,40.2],yu:[18.4,44.1],fi:[26.6,63],eg:[29.6,27],ir:[54.5,32.8],af:[66,34],in:[78.5,23],vn:[106.6,16],berlin:[13.4,52.5],wash:[-77,38.9],mosc:[37.6,55.75],pole:[0,90]};
for(const k in AT)out.at[k]=pt(...AT[k]);
out.curtain=[[18,70.3],[29.2,69.6],[29.8,67.7],[30.6,64.2],[29.9,62.7],[27.8,60.5],[24.5,59.9],[19.5,57],[14.5,55],[10.9,54.2],[10.75,53.4],[11.4,53.05],[10.95,52.4],[10.4,51.6],[10.05,50.9],[11.1,50.35],[12.15,50.25],[12.7,49.4],[13.8,48.75],[16,48.8],[17.05,48],[16.4,46.9],[18.8,45.9],[20.8,45.7],[21.6,44.7],[22.7,43.6],[22.8,42],[24.3,41.55],[26.3,41.85],[28,42]].map(c=>pt(...c));
const js='// Made by build-map.js from Natural Earth data (public domain), with borders as they stood in the Cold War.\nconst MAP='+JSON.stringify(out)+";\nif(typeof module!=='undefined')module.exports=MAP;\n";
fs.writeFileSync('map.js',js);console.log('map.js',(js.length/1024).toFixed(0)+' KB',Object.entries(out.land).map(([k,v])=>k+':'+(v?(v.length/1024).toFixed(1):'NONE')).join(' '),'mesh',out.mesh.length,'grid',out.grid.length);
