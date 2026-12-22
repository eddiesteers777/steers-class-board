// The map as JSON, for ground.py. node map.mjs > /tmp/wick/map.json
import * as M from "../../js/wickMap.js"; console.log(JSON.stringify({ W: M.W, H: M.H, CAMP: M.CAMP, ZONES: M.ZONES, PATHS: M.PATHS, POND: M.POND, BEACON: M.BEACON, SHOP: M.SHOP, STONES: M.STONES, PROPS: M.PROPS, SY: M.SY }));
