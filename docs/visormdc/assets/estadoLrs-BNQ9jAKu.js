let e=null;const n=new Set;function s(t){e=t;for(const r of[...n])r(e)}function o(t){return n.add(t),()=>{n.delete(t)}}function u(){return e}export{s as e,u as o,o as s};
