/* ==========================================
   Anchor Board — Math sims: the list and the state (no DOM here, so tests can load it).
   Free interactive math sims from PhET Interactive Simulations (University of Colorado Boulder), run from
   PhET's own copy in a frame, the way PhET's own "embed" button gives them. Nothing is hosted here.

   Licence (checked Dec 9, 2026 on PhET's licensing page): CC BY-NC 4.0. Free for a teacher's own classroom;
   a product that is sold needs a commercial licence from PhET first. The attribution line below is PhET's
   required wording, word for word, and the PhET logo inside each sim must stay visible (never crop the frame).

   State: S.tools.sim = { id } (js/boardTools.js). The sim shows on the board while the Math sims panel is on
   and an id is picked; the panel is where it is picked and closed (one place for the job).
========================================== */

/** Hand-picked for grades 6 to 8. Each line is our own short description, not PhET's. */
export const SIMS = [
    { id: "equality-explorer", n: "Equality Explorer", g: "eq", d: "Solve equations and inequalities on a balance" },
    { id: "expression-exchange", n: "Expression Exchange", g: "eq", d: "Build and simplify expressions, combine like terms" },
    { id: "area-model-algebra", n: "Area Model Algebra", g: "eq", d: "Multiply and factor with area models" },
    { id: "proportion-playground", n: "Proportion Playground", g: "rp", d: "Equivalent ratios you can see" },
    { id: "unit-rates", n: "Unit Rates", g: "rp", d: "Unit rates, unit prices and speed" },
    { id: "number-line-integers", n: "Number Line: Integers", g: "ns", d: "Integers, opposites and absolute value" },
    { id: "graphing-slope-intercept", n: "Graphing Slope-Intercept", g: "fn", d: "Slope and y-intercept of a line" },
    { id: "function-builder", n: "Function Builder", g: "fn", d: "Put functions together and find the rule" },
    { id: "plinko-probability", n: "Plinko Probability", g: "sp", d: "Drop balls, watch the outcomes pile up" },
    { id: "center-and-variability", n: "Center and Variability", g: "sp", d: "Mean, median and spread of a data set" },
    { id: "least-squares-regression", n: "Least-Squares Regression", g: "sp", d: "Line of best fit and correlation" }
];
export const SIM_GROUPS = [["eq", "Equations and expressions"], ["rp", "Ratios and rates"], ["ns", "Numbers"], ["fn", "Lines and functions"], ["sp", "Data and chance"]];

/** PhET's own embed address for a sim (the one its "embed" button gives). */
export const simUrl = (id) => "https://phet.colorado.edu/sims/html/" + id + "/latest/" + id + "_en.html";
export const simOf = (id) => SIMS.find((s) => s.id === id) || null;
/** PhET's required attribution, word for word (translations allowed, other changes not). */
export const SIM_CREDIT = "Simulation by PhET Interactive Simulations, University of Colorado Boulder, licensed under CC BY-NC 4.0 (https://phet.colorado.edu).";
export const SIM_HOME = "https://phet.colorado.edu";
export const SIM_LICENCE = "https://creativecommons.org/licenses/by-nc/4.0/";

/** Saved state is kept to a known sim id, so a bad value can never point the frame anywhere else. */
export function cleanSim(o) { return { id: o && typeof o === "object" && simOf(o.id) ? o.id : "" }; }
/** The sim on the board right now, or null: the panel has to be on, and a sim picked. */
export function simShown(T) { return T && T.on && T.on.sim && T.sim ? simOf(T.sim.id) : null; }
