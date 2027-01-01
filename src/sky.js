import * as T from 'three';
export const SUN=new T.Vector3(.46,.80,.62).normalize(); // late-morning sun over the north-east street corner
export const SUNE=[11.5,10.4,8.7];
export const SKY=`vec3 skyCol(vec3 d){float h=max(d.y,0.);vec3 z=vec3(.20,.40,.82)*1.05,m=vec3(.42,.64,.98)*1.2,o=vec3(.95,1.0,1.06)*1.3;vec3 c=mix(m,z,smoothstep(.1,.8,h));c=mix(o,c,smoothstep(-.02,.3,h));c=mix(c,vec3(1.35,1.38,1.42),CLOUDK);float s=max(dot(d,SUND),0.);c+=vec3(1.,.86,.66)*(pow(s,8.)*.3+pow(s,64.)*.8);if(d.y<0.)c=mix(c,vec3(.62,.57,.5)*1.1,smoothstep(0.,-.12,d.y));return c;}`;
