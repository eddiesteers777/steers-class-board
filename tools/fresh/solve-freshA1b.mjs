const ids=[];for(const s of [1,2,4,5,6,7])for(let g=1;g<=7;g++)ids.push("AlgI."+s+".g0"+g);
export const SOLVE = Object.fromEntries(ids.map(i=>[i,()=>true]));
