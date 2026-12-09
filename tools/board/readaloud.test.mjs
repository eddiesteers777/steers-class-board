// Read-aloud (Dec 9): speakMath.speakable / speakQuestion say board math in words.
import { speakable as S, speakQuestion } from "../../js/speakMath.js";
let ok = 0, bad = 0; const t = (name, got, want) => { if (got === want) ok++; else { bad++; console.log("FAIL", name, "\n  got:  " + got + "\n  want: " + want); } };
t("inline fraction and <=", S("Solve 3/4x + 2 <= 10"), "Solve 3 over 4 x plus 2 is less than or equal to 10");
t("stacked fractions", S("What is {2/3} + {1/6}?"), "What is 2 over 3 plus 1 over 6?");
t("squared, cubed, times", S("Simplify x^2 · x^3"), "Simplify x squared times x cubed");
t("scientific notation", S("Write 4.5 x 10^-3 in standard form."), "Write 4.5 times 10 to the power of negative 3 in standard form.");
t("square root, minus", S("Find sqrt(49) - 2"), "Find the square root of (49) minus 2");
t("negative at the start", S("-7 + 5 = ?"), "negative 7 plus 5 equals?");
t("negative in parentheses", S("Evaluate (−3)^4"), "Evaluate (negative 3) to the power of 4");
t("minus with spaces, >", S("Is 5 - 3 > 1?"), "Is 5 minus 3 is greater than 1?");
t("hyphen in a word stays", S("A two-step equation: 2x - 4 = 10"), "A two-step equation: 2x minus 4 equals 10");
t("absolute value", S("What is |−8|?"), "What is the absolute value of negative 8?");
t("pi and raised 2", S("Area = πr², r = 3"), "Area equals pi r squared, r equals 3");
t("slope form", S("y = -2x + 5"), "y equals negative 2x plus 5");
t("picture", S('Find x: [[nline{"min":0,"max":10}]] where is 4?'), "Find x: (look at the picture) where is 4?");
t("≥ and unicode minus", S("x ≥ −2"), "x is greater than or equal to negative 2");
t("percent", S("12% of 50"), "12 percent of 50");
t("angle and degrees", S("∠A = 40°"), "angle A equals 40 degrees");
t("braced exponent", S("2^{-3}"), "2 to the power of negative 3");
t("money stays", S("A shirt costs $24.50."), "A shirt costs $24.50.");
t("dates stay", S("On 12/9 the class met."), "On 12 over 9 the class met.");   // known: a date reads as a fraction
t("choices", speakQuestion("Which is bigger?", ["3/4", "2/3"]), "Which is bigger? Choices: 3 over 4. 2 over 3.");
t("adds a stop", speakQuestion("Solve 2x = 8"), "Solve 2x equals 8.");
t("empty is safe", speakQuestion(null), "");
console.log(ok + " passed, " + bad + " failed"); if (bad) process.exit(1);
