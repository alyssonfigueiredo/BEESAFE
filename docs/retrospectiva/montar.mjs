// node docs/retrospectiva/montar.mjs dados.json → docs/retrospectiva/story/01.png
import { readFileSync, writeFileSync } from "node:fs";
const S = ".claude/skills/irisa-posts/";
const d = JSON.parse(readFileSync(process.argv[2] ?? "docs/retrospectiva/dados.json", "utf8"));
const h = readFileSync("docs/retrospectiva/molde.html", "utf8")
  .replace("BASE_CSS", readFileSync(S + "base.css", "utf8"))
  .replace("RADAR", readFileSync(S + "radar.svgfrag", "utf8"))
  .replace("DADOS", JSON.stringify(d));
writeFileSync("docs/retrospectiva/story.html", h);
