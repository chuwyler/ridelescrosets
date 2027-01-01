// OSM footprints. Local +Z faces the forecourt, +X follows the eaves.
export const hotels=[
  {id:554743400,x:2416.6,z:3115.63,a:-2.119788,y:1672.2},
  {id:157395577,x:2208.57,z:3067.56,a:Math.PI-2.4974185,y:1685.8}
];
export const cars=[[-12,21,0x30455a],[-9,21,0xd7dadd],[-3,21,0x702127],[3,21,0x222738],[6,21,0x9babad],[12,21,0xefece5],[15,21,0xe3a428]];
export const piers=[[-10,4],[0,4],[12,8]];
export function villageObstacles(height){
  const result=[];
  function add({x,z,a},u,v,w,d,y){
    const c=Math.cos(a),s=Math.sin(a);
    x+=u*c+v*s;z+=v*c-u*s;
    y??=height(x,z)+1.6;
    const rings=[[[-w,-d],[w,-d],[w,d],[-w,d]].map(([i,j])=>[x+(i*c+j*s)/2,z+(j*c-i*s)/2,y])];
    result.push({x,z,a,c,s,w,d,y,rings});
  }
  for(const [u,v] of cars)add(hotels[0],u,v,1.85,4.4);
  add(hotels[0],2,13.6,34,2.8,1675.5);
  for(const [u,w] of piers)add(hotels[1],u,38,w,9,1686);
  add(hotels[1],2,33.5,28,1,1686);
  for(const [u,v] of parked)add(depot,u,v,1.85,4.4);
  add(depot,-19,2,16,6,1683);
  add(depot,-32,1,10,5,1679.3);
  add(depot,6,1.5,34,3,1679.3);
  add(depot,18,14.8,2.6,4.2,1676);
  add(depot,22,13,4,4,1676);
  add(depot,22,24,.25,17,1673.6);
  for(const u of [24,36])add(depot,u,4,1,5,1679.3);
  add(depot,30,1,12,2,1679.3);
  return result;
}

// The parking deck follows the edge of the lift plateau. +Z points down the approach.
export const depot={id:1312931388,x:2350,z:3117,a:2.582,y:1672.6};
export const parked=[[-34,14,0x355379],[-31,14,0xe5e4df],[-28,14,0x262f3b],[-25,14,0xb9bfc5],
  [5,10,0x272935],[8,10,0xe1e5ea],[11,10,0x345478],[17,10,0x9a2432],[19,19,0xf3f4ed],[19,25,0x495565]];
