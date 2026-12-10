import chocolateSvg from "../../assets/bg-chocolate.svg";
import coffeeSvg from "../../assets/bg-coffee.svg";
import gardenSvg from "../../assets/bg-garden.svg";
import musicSvg from "../../assets/bg-music.svg";
import paperSvg from "../../assets/bg-paper.svg";
import typescriptPaperSvg from "../../assets/bg-typescript-paper.svg";
import { UrlAsset } from "./asset.ts";

export const images = {
  music: new UrlAsset(musicSvg),
  handwriting: new UrlAsset(paperSvg),
  typewriter: new UrlAsset(typescriptPaperSvg),
  chocolate: new UrlAsset(chocolateSvg),
  coffee: new UrlAsset(coffeeSvg),
  garden: new UrlAsset(gardenSvg),
} as const;
