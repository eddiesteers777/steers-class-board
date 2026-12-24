/* Mock-up only: where each picture is taken from, and the names on the one from above. [place, words, color, right, down] */
const BIG = "big amb";
export const SHOTS = {
    volleyball: [{ p: [1192, 250, -745], t: [1490, 40, -1290], fov: 62 }, []],
    tennis: [{ p: [1042, 312, 112], t: [868, 0, -262], fov: 68 }, []],
    baseball: [{ p: [-630, 330, 78], t: [-930, 0, -290], fov: 66 }, []],
    "baseball-mound": [{ p: [-668, 160, -372], t: [-905, 12, -190], fov: 62 }, []],
    track: [{ p: [-60, 330, -2500], t: [-620, 0, -2320], fov: 56 }, []],
    aerial: [{ p: [420, 4500, 1000], t: [40, 0, -740], fov: 47, haze: 20000 }, [
        [[-750, 0, -1485], "Soccer", BIG], [[550, 0, -2000], "Basketball", BIG, 130, -92], [[1500, 0, -1230], "Sand volleyball", BIG, 200, 0], [[930, 0, -300], "Tennis", BIG, 170, 40], [[-1230, 0, -420], "Baseball", BIG, -190, -30], [[-1230, 0, -2350], "Track", BIG, 118, -50],
        [[0, 300, -300], "Main Lobby", ""], [[-1040, 260, 420], "Arcade", ""], [[820, 260, 420], "Wardrobe", ""], [[0, 0, 1000], "Dock", "sky", 92, 0]]],
};
