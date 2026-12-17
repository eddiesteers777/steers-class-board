/* Board look data: colour schemes, backgrounds, photos, photo of the day and one-tap presets.
   Pure data and pure helpers, no imports and no DOM, so a light page can use it without panels.js.
   panels.js imports and re-exports every name here; edit the lists here. */
/* ---------- Board look: colour scheme and background, shared like everything else ---------- */
export const LOOK_THEMES = [
    ["navy", "Navy", ["#173F86", "#0B2559", "#081B45"]], ["midnight", "Midnight", ["#1C2448", "#0D132E", "#05081A"]],
    ["ocean", "Ocean", ["#11607C", "#0A3D5A", "#06243A"]], ["forest", "Forest", ["#1F5C47", "#123B2E", "#0A251C"]],
    ["plum", "Plum", ["#4B2E75", "#2D1B4B", "#1A0F2E"]], ["slate", "Slate", ["#3B4659", "#242C3B", "#141A24"]],
    ["crimson", "Crimson", ["#6E2533", "#42161F", "#260B12"]],
    // Christmas
    ["evergreen", "Evergreen", ["#1E6B43", "#0F4229", "#072617"]], ["cranberry", "Cranberry", ["#9A1F33", "#5E0F1E", "#320710"]],
    ["winter", "Winter night", ["#2C4A8C", "#182A57", "#0A1433"]],
    // Board Builder, Nov 21
    ["royal", "Royal", ["#2E3AA8", "#1C2470", "#0F1440"]], ["teal", "Teal", ["#0F6B6B", "#0A4747", "#052A2A"]],
    ["chalk", "Chalkboard", ["#33503F", "#243A2D", "#16261D"]], ["sunset", "Sunset", ["#8A3B2E", "#5A2233", "#2B1028"]],
    ["harvest", "Harvest", ["#7A4A1E", "#4E2E14", "#2A180A"]], ["berry", "Berry", ["#7A2257", "#4B1438", "#2A0A1F"]],
];
export const LOOK_BGS = [["anchor", "Big logo"], ["plain", "Plain"], ["rings", "Rings"], ["grid", "Graph paper"], ["dots", "Dots"], ["glow", "Glow"],
    ["snow", "Snowfall"], ["lights", "Christmas lights"], ["trees", "Snowy pines"], ["candy", "Candy cane"],
    // Board Builder, Nov 21
    ["axes", "Coordinate plane"], ["paper", "Notebook"], ["chalk", "Chalk dust"], ["shapes", "Shapes"], ["hex", "Honeycomb"],
    ["waves", "Waves"], ["hills", "Hills"], ["space", "Space"], ["sunset", "Sunset glow"], ["bokeh", "Soft lights"], ["leaves", "Fall leaves"], ["confetti", "Confetti"]];
/* Real photos (photos/*.webp, 2560 wide; the small tiles are photos/sm/*.webp). From Unsplash (and Soccer from Pexels), whose licences
   let anyone use them free, commercially too, with no credit required; the photographer is still named on each tile and in photos/CREDITS.md.
   Premier League grounds come from Wikimedia Commons (CC0, CC BY or CC BY-SA, all fine for commercial use): those need the credit, so the
   6th field is the licence, shown under the photographer on the tile and listed with a link in photos/CREDITS.md.
   A veil in the board's colours (css/look.css) keeps the lesson readable on top. [id, name, group key, photographer, source (Unsplash if none), licence (only when credit is required)]
   Ids never change once saved (boards and saved looks keep them); a photo can move to another group freely. */
export const PHOTO_SECTIONS = [
    ["Places", [["mtn", "Mountains"], ["bch", "Beaches"], ["wtr", "Forests & water"], ["dsr", "Deserts & canyons"], ["cty", "Cities"], ["sky", "Night sky & space"]]],
    ["Living things", [["ani", "Animals"], ["sea", "Ocean life"]]],
    ["Seasons", [["fal", "Fall"], ["win", "Winter"], ["spr", "Spring"]]],
    ["For class", [["mth", "Math in nature"], ["spt", "Sports"], ["scr", "Soccer"]]],
];
export const LOOK_PHOTOS = [
    ["ph-mtn-lake", "Mountain lake", "mtn", "Tobias Keller"], ["ph-mtn-peak", "Alpine peak", "mtn", "Pietro De Grandi"], ["ph-mtn-ridge", "Wildflower ridge", "mtn", "Daniela Kokina"],
    ["ph-mtn-dusk", "Ridges at dusk", "mtn", "Sven Pieren"], ["ph-mtn-snow", "Snowy valley", "mtn", "Kalen Emsley"], ["ph-mtn-mist", "Misty summit", "mtn", "v2osk"],
    ["ph-bch-gold", "Golden shore", "bch", "Sean Oulashin"], ["ph-bch-palms", "Palm beach", "bch", "Matthew Brodeur"], ["ph-bch-sunset", "Beach sunset", "bch", "Cristofer Maximilian"],
    ["ph-bch-waves", "Waves", "bch", "Mink Mingle"], ["ph-bch-cove", "Hidden cove", "bch", "Derek Thomson"],
    ["ph-lnd-valley", "Valley river", "wtr", "Bailey Zindel"], ["ph-lnd-mist", "Misty forest", "wtr", "pine watt"], ["ph-lnd-cabin", "Lake cabin", "wtr", "Luca Bravo"],
    ["ph-lnd-tree", "Lone tree", "wtr", "Ken Cheung"], ["ph-wtr-bridge", "Bridge falls", "wtr", "Blake Verdoorn"], ["ph-wtr-pool", "Falls pool", "wtr", "Jeffrey Workman"],
    ["ph-wtr-basalt", "Hidden falls", "wtr", "MJ Tangonan"], ["ph-wtr-forest", "Forest falls", "wtr", "John Rodenn Castillo"], ["ph-wtr-cave", "Behind the falls", "wtr", "v2osk"],
    ["ph-dsr-canyon", "Canyon country", "dsr", "K. Mitch Hodge"], ["ph-dsr-rocks", "Red rocks", "dsr", "Thomas Ten"], ["ph-dsr-wave", "Sandstone wave", "dsr", "Tyler Franta"],
    ["ph-dsr-swirl", "Painted desert", "dsr", "John Fowler"], ["ph-dsr-river", "Canyon river", "dsr", "Megan Clark"], ["ph-dsr-slot", "Slot canyon", "dsr", "Nick Kelly"],
    ["ph-cty-dawn", "Skyline at dawn", "cty", "Jonathan Roger"], ["ph-cty-bridge", "Bridge at night", "cty", "Luca Bravo"], ["ph-cty-lake", "Lakefront skyline", "cty", "Jeff Brown"],
    ["ph-cty-pink", "Pink sky harbor", "cty", "Muzammil Soorma"], ["ph-cty-sunset", "Sunset towers", "cty", "Shea Rouda"], ["ph-cty-night", "Night reflections", "cty", "Pang Yuhao"],
    ["ph-sky-aurora", "Northern lights", "sky", "Johny Goerend"], ["ph-sky-lagoon", "Aurora lagoon", "sky", "v2osk"], ["ph-sky-pines", "Aurora forest", "sky", "Vincent Guth"],
    ["ph-sky-milky", "Milky Way", "sky", "Dns Dgn"], ["ph-sky-peaks", "Starry peaks", "sky", "Benjamin Voros"], ["ph-sky-orion", "Orion Nebula", "sky", "Bryan Goff"],
    ["ph-sky-galaxy", "Galaxy", "sky", "Jeremy Thomas"], ["ph-sky-earth", "Planet Earth", "sky", "NASA"], ["ph-sky-lights", "Earth at night", "sky", "NASA"],
    ["ph-sky-orbit", "From orbit", "sky", "NASA"],
    ["ph-ani-fox", "Fox", "ani", "Ray Hennessy"], ["ph-ani-lion", "Lion and cub", "ani", "Zdeněk Macháček"], ["ph-ani-bear", "Polar bear", "ani", "Hans-Jurgen Mager"],
    ["ph-ani-zebra", "Zebras", "ani", "sutirta budiman"], ["ph-ani-flamingo", "Flamingo", "ani", "Alejandro Contreras"], ["ph-ani-penguin", "Penguin", "ani", "Cornelius Ventures"],
    ["ph-ani-king", "King penguin", "ani", "Ian Parker"], ["ph-ani-owl", "Little owl", "ani", "Zdeněk Macháček"], ["ph-ani-eagleowl", "Eagle owl", "ani", "Dirk van Wolferen"],
    ["ph-ani-barnowl", "Barn owl", "ani", "Ronan Furuta"], ["ph-ani-elephants", "Elephants at dusk", "ani", "Mylon Ollila"], ["ph-ani-herd", "Elephant herd", "ani", "Matthew Spiteri"],
    ["ph-ani-wolf", "Gray wolf", "ani", "Marc-Olivier Jodoin"],
    ["ph-ani-turtle", "Sea turtle", "sea", "Wexor Tmg"], ["ph-sea-coral", "Coral garden", "sea", "qui nguyen"], ["ph-sea-sunlit", "Sunlit reef", "sea", "Hiroko Yoshii"],
    ["ph-sea-reef", "Reef fish", "sea", "Shifaz Abdul Hakkim"], ["ph-sea-orange", "Orange fish", "sea", "Francesco Ungaro"], ["ph-sea-breach", "Whale breach", "sea", "Todd Cravens"],
    ["ph-sea-humpback", "Humpback", "sea", "Gabriel Dizzi"], ["ph-sea-shark", "Whale shark", "sea", "Sebastian Pena Lambarri"], ["ph-sea-dolphin", "Dolphin", "sea", "Pagie Page"],
    ["ph-lnd-autumn", "Autumn forest", "fal", "Johannes Plenio"], ["ph-fal-lake", "Autumn lake", "fal", "Ryan Liu"], ["ph-fal-larch", "Golden larches", "fal", "Federica Galli"],
    ["ph-fal-path", "Golden path", "fal", "Lukasz Szmigiel"], ["ph-fal-aspen", "Aspen valley", "fal", "Thomas Morse"], ["ph-fal-stream", "Yellow woods", "fal", "Isakov Eldiiar"],
    ["ph-win-cabin", "Snowy cabin", "win", "Ian Keefe"], ["ph-win-lake", "Frozen lake", "win", "Tim Stief"], ["ph-win-pines", "Snowy pines", "win", "Annie Spratt"],
    ["ph-win-village", "Winter sunset", "win", "Michael Niessl"], ["ph-win-river", "Snowy creek", "win", "Pietro Donà"], ["ph-win-valley", "Winter valley", "win", "jms"],
    ["ph-win-falls", "Icy falls", "win", "Alessio Zappatore"],
    ["ph-lnd-flowers", "Lakeside flowers", "spr", "Mark Harpur"], ["ph-spr-water", "Cherry lake", "spr", "Mark Tegethoff"], ["ph-spr-mirror", "Blossom mirror", "spr", "Redd Francisco"],
    ["ph-spr-path", "Blossom path", "spr", "Maud Bocquillod"], ["ph-spr-branch", "Cherry branches", "spr", "Nagy Arnold"],
    ["ph-mth-hex", "Hexagon honeycomb", "mth", "Jonas Hensel"], ["ph-mth-honey", "Honey hexagons", "mth", "Cristina Marin"], ["ph-mth-nautilus", "Nautilus spiral", "mth", "Manila Kumari"],
    ["ph-mth-sunflower", "Sunflower spirals", "mth", "Lisa Siefert"], ["ph-mth-fern", "Fern spiral", "mth", "FELIXFELIX FELIX"], ["ph-mth-stairs", "Spiral staircase", "mth", "Otto Freijser"],
    ["ph-mth-succ", "Succulent spiral", "mth", "Christian Lambert"], ["ph-mth-ammonite", "Ammonite spiral", "mth", "David Clode"],
    ["ph-spt-field", "Field at sunset", "spt", "Amina"], ["ph-spt-stadium", "Stadium", "spt", "Eliézer Fernandes"], ["ph-spt-ball", "Game ball", "spt", "Connor Coyne"],
    ["ph-spt-goals", "Practice field", "spt", "Jonathan Adams"],
    // Soccer, Dec 4: from Pexels (free to use, including commercially, no credit required); 5th field names the source
    ["ph-scr-forest", "Field in the forest", "scr", "Sveta K", "Pexels"], ["ph-scr-aerial", "Field from above", "scr", "Chris Flaten", "Pexels"],
    ["ph-scr-twin", "Twin fields", "scr", "Mario Ortiz", "Pexels"], ["ph-scr-night", "Stadium at night", "scr", "Jose David Cortes", "Pexels"],
    ["ph-scr-sunrise", "Ball at sunrise", "scr", "Markus Spiske", "Pexels"], ["ph-scr-ball", "Down the line", "scr", "BOOM Photography", "Pexels"],
    ["ph-scr-lines", "Pitch lines", "scr", "Jan van der Wolf", "Pexels"], ["ph-scr-snow", "Snowy goal", "scr", "Henrikas Mackevicius", "Pexels"],
    ["ph-scr-bridge", "Stamford Bridge pitch", "scr", "Umberto Andrini"], ["ph-scr-seats", "Chelsea seats", "scr", "Virginia Marinova"],
    ["ph-scr-crest", "Chelsea FC", "scr", "Pritam Laskar"], ["ph-scr-sign", "Stamford Bridge sign", "scr", "Call Me Fred"],
    // Premier League grounds, 2026-27 clubs (Chelsea above). Wikimedia Commons; the licence shows under the photographer.
    ["ph-scr-arsenal", "Arsenal, Emirates", "scr", "Arne Müseler", "Wikimedia Commons", "CC BY-SA 3.0 DE"], ["ph-scr-villa", "Aston Villa, Villa Park", "scr", "Arne Müseler", "Wikimedia Commons", "CC BY-SA 3.0 DE"],
    ["ph-scr-bournemouth", "Bournemouth, Vitality", "scr", "Mr Ignavy", "Wikimedia Commons", "CC BY-SA 2.0"], ["ph-scr-brentford", "Brentford, Gtech", "scr", "AndyScott", "Wikimedia Commons", "CC BY-SA 4.0"],
    ["ph-scr-brighton", "Brighton, Amex", "scr", "Dominic Alves", "Wikimedia Commons", "CC BY 2.0"], ["ph-scr-coventry", "Coventry, CBS Arena", "scr", "Asj1977", "Wikimedia Commons", "CC0"],
    ["ph-scr-palace", "Crystal Palace, Selhurst Park", "scr", "Arne Müseler", "Wikimedia Commons", "CC BY-SA 3.0 DE"], ["ph-scr-everton", "Everton, Hill Dickinson", "scr", "Dgp4004", "Wikimedia Commons", "CC0"],
    ["ph-scr-fulham", "Fulham, Craven Cottage", "scr", "Arne Müseler", "Wikimedia Commons", "CC BY-SA 3.0 DE"], ["ph-scr-hull", "Hull City, MKM Stadium", "scr", "Mr Ignavy", "Wikimedia Commons", "CC BY-SA 2.0"],
    ["ph-scr-ipswich", "Ipswich, Portman Road", "scr", "John Fielding", "Wikimedia Commons", "CC BY 2.0"], ["ph-scr-leeds", "Leeds, Elland Road", "scr", "Arne Müseler", "Wikimedia Commons", "CC BY-SA 3.0 DE"],
    ["ph-scr-liverpool", "Liverpool, Anfield", "scr", "Arne Müseler", "Wikimedia Commons", "CC BY-SA 3.0 DE"], ["ph-scr-mancity", "Man City, Etihad", "scr", "Arne Müseler", "Wikimedia Commons", "CC BY-SA 3.0 DE"],
    ["ph-scr-manutd", "Man United, Old Trafford", "scr", "Arne Müseler", "Wikimedia Commons", "CC BY-SA 3.0 DE"], ["ph-scr-newcastle", "Newcastle, St James' Park", "scr", "Arne Müseler", "Wikimedia Commons", "CC BY-SA 3.0 DE"],
    ["ph-scr-nffc", "Forest, City Ground", "scr", "Arne Müseler", "Wikimedia Commons", "CC BY-SA 3.0 DE"], ["ph-scr-sunderland", "Sunderland, Stadium of Light", "scr", "Arne Müseler", "Wikimedia Commons", "CC BY-SA 3.0 DE"],
    ["ph-scr-spurs", "Spurs, Tottenham Hotspur Stadium", "scr", "Arne Müseler", "Wikimedia Commons", "CC BY-SA 3.0 DE"],
];
/* A new photo every day: pd-all from every group, pd-<group> from one group. The same photo all day on every screen. */
export const DAILY_PHOTOS = [["pd-all", "Photo of the day", ""]].concat(PHOTO_SECTIONS.flatMap((s) => s[1].map(([k, n]) => ["pd-" + k, n + ", a new one each day", k])));
/** The photo a daily background shows on a given day (a fixed shuffle, so neighbouring days differ). */
export function dailyPhoto(bg, when) {
    const g = bg === "pd-all" ? "" : bg.slice(3), list = LOOK_PHOTOS.filter((x) => !g || x[2] === g);
    if (!list.length) return "";
    const order = list.map((x, i) => [x[0], ((i + 1) * 2654435761) % 4294967296]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
    const d = when || new Date(), day = Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
    return order[((day % order.length) + order.length) % order.length];
}
/* One tap for a whole look: [id, name, colours, background, logo, effect, group]. */
export const LOOK_PRESETS = [
    ["math", "Math class", "navy", "axes", "pi", "math", "Every day"], ["chalkboard", "Chalkboard", "chalk", "chalk", "anchor", "none", "Every day"],
    ["calm", "Test day calm", "slate", "plain", "anchor", "none", "Every day"], ["game", "Game day", "royal", "confetti", "star", "confetti", "Every day"],
    ["space", "Outer space", "midnight", "space", "star", "sparkles", "Every day"], ["ocean", "Under the sea", "ocean", "waves", "rings", "bubbles", "Every day"],
    ["fall", "Fall leaves", "sunset", "leaves", "anchor", "leaves", "Fall"], ["thanks", "Thanksgiving", "harvest", "leaves", "anchor", "turkeys", "Fall"],
    ["xmas-lights", "Christmas lights", "evergreen", "lights", "ornament", "none", "Winter"], ["xmas-snow", "Snowy night", "winter", "snow", "snowflake", "snow", "Winter"],
    ["xmas-pines", "Winter forest", "evergreen", "trees", "tree", "none", "Winter"], ["xmas-candy", "Candy cane", "cranberry", "candy", "star", "none", "Winter"],
    ["snowmen", "Snow day", "winter", "hills", "snowflake", "snowmen", "Winter"], ["valentine", "Valentine's", "berry", "bokeh", "anchor", "hearts", "Spring"],
    ["clover", "Lucky day", "forest", "hills", "anchor", "clovers", "Spring"], ["spring", "Spring", "teal", "hills", "anchor", "flowers", "Spring"],
    ["p-day", "Photo of the day", "navy", "pd-all", "anchor", "none", "Photos"], ["p-winter", "Winter cabin", "winter", "ph-win-cabin", "snowflake", "snow", "Photos"],
    ["p-aurora", "Northern lights", "midnight", "ph-sky-aurora", "star", "sparkles", "Photos"],
    ["p-lake", "Mountain lake", "navy", "ph-mtn-lake", "anchor", "none", "Photos"], ["p-beach", "Beach sunset", "sunset", "ph-bch-sunset", "anchor", "none", "Photos"],
    ["p-forest", "Misty forest", "forest", "ph-lnd-mist", "anchor", "none", "Photos"], ["p-city", "City at night", "midnight", "ph-cty-bridge", "star", "none", "Photos"],
    ["p-fox", "Fox in the snow", "ocean", "ph-ani-fox", "anchor", "snow", "Photos"],
];
export const themeCols = (id) => (LOOK_THEMES.find((x) => x[0] === id) || LOOK_THEMES[0])[2];
export const gradOf = (id) => { const t = LOOK_THEMES.find((x) => x[0] === id) || LOOK_THEMES[0]; return "linear-gradient(135deg," + t[2][0] + " 0%," + t[2][1] + " 55%," + t[2][2] + " 100%)"; };
