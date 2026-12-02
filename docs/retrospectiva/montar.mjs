// node docs/retrospectiva/montar.mjs [dados.json] → story.html e opcoes.html
import { readFileSync, writeFileSync } from "node:fs";
const S = ".claude/skills/irisa-posts/", R = "docs/retrospectiva/";
const d = JSON.parse(readFileSync(process.argv[2] ?? R + "dados.json", "utf8"));
for (const [m, o] of [["molde.html", "story.html"], ["opcoes-molde.html", "opcoes.html"]])
  writeFileSync(R + o, readFileSync(R + m, "utf8").replace("BASE_CSS", readFileSync(S + "base.css", "utf8"))
    .replace("RADAR", readFileSync(S + "radar.svgfrag", "utf8")).replace("DADOS", JSON.stringify(d)));
