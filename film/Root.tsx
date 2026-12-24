import { Composition, continueRender, delayRender, staticFile } from "remotion";
import { useAssetsFrom } from "../src/shared/asset";
import { loadInk, loadWords } from "../src/shared/ink";
import "../src/shared/theme.css";
import "./film.css";
import { Film } from "./Film";
import { DURATION, FPS } from "./timing";

useAssetsFrom((path) => staticFile(path));

const hold = delayRender("fonts and ink");
Promise.all([
  loadInk(),
  loadWords(),
  ...(
    [
      ["Besley", "besley", "400 900", "normal"],
      ["Schibsted", "schibsted", "400 900", "normal"],
      ["Spline Mono", "spline-mono", "300 700", "normal"],
    ] as const
  ).map(async ([family, file, weight, style]) => {
    const face = new FontFace(family, `url(${staticFile(`fonts/${file}.woff2`)}) format("woff2")`, { weight, style });
    document.fonts.add(await face.load());
  }),
]).then(() => continueRender(hold));

export const Root = () => <Composition id="Film" component={Film} durationInFrames={Math.round(DURATION * FPS)} fps={FPS} width={1920} height={1080} />;
