import strawberrySeed from './strawberry/seed.webp';
import strawberryYoung from './strawberry/young.webp';
import strawberryMature from './strawberry/mature.webp';
import tomatoSeed from './tomato/seed.webp';
import tomatoYoung from './tomato/young.webp';
import tomatoMature from './tomato/mature.webp';
import sunflowerSeed from './sunflower/seed.webp';
import sunflowerYoung from './sunflower/young.webp';
import sunflowerMature from './sunflower/mature.webp';
import mintSeed from './mint/seed.webp';
import mintYoung from './mint/young.webp';
import mintMature from './mint/mature.webp';
import carrotSeed from './carrot/seed.webp';
import carrotYoung from './carrot/young.webp';
import carrotMature from './carrot/mature.webp';
import roseSeed from './rose/seed.webp';
import roseYoung from './rose/young.webp';
import roseMature from './rose/mature.webp';
import orangeSeed from './orange/seed.webp';
import orangeYoung from './orange/young.webp';
import orangeMature from './orange/mature.webp';
import grapeSeed from './grape/seed.webp';
import grapeYoung from './grape/young.webp';
import grapeMature from './grape/mature.webp';
import lavenderSeed from './lavender/seed.webp';
import lavenderYoung from './lavender/young.webp';
import lavenderMature from './lavender/mature.webp';
import basilSeed from './basil/seed.webp';
import basilYoung from './basil/young.webp';
import basilMature from './basil/mature.webp';
import pumpkinSeed from './pumpkin/seed.webp';
import pumpkinYoung from './pumpkin/young.webp';
import pumpkinMature from './pumpkin/mature.webp';
import aloeSeed from './aloe/seed.webp';
import aloeYoung from './aloe/young.webp';
import aloeMature from './aloe/mature.webp';
import appleSeed from './apple/seed.webp';
import appleYoung from './apple/young.webp';
import appleMature from './apple/mature.webp';
import cornSeed from './corn/seed.webp';
import cornYoung from './corn/young.webp';
import cornMature from './corn/mature.webp';
import bambooSeed from './bamboo/seed.webp';
import bambooYoung from './bamboo/young.webp';
import bambooMature from './bamboo/mature.webp';
import lotusSeed from './lotus/seed.webp';
import lotusYoung from './lotus/young.webp';
import lotusMature from './lotus/mature.webp';
import blueberrySeed from './blueberry/seed.webp';
import blueberryYoung from './blueberry/young.webp';
import blueberryMature from './blueberry/mature.webp';
import cherryBlossomSeed from './cherry-blossom/seed.webp';
import cherryBlossomYoung from './cherry-blossom/young.webp';
import cherryBlossomMature from './cherry-blossom/mature.webp';
import moonflowerSeed from './moonflower/seed.webp';
import moonflowerYoung from './moonflower/young.webp';
import moonflowerMature from './moonflower/mature.webp';
import crystalCactusSeed from './crystal-cactus/seed.webp';
import crystalCactusYoung from './crystal-cactus/young.webp';
import crystalCactusMature from './crystal-cactus/mature.webp';
import glowshroomSeed from './glowshroom/seed.webp';
import glowshroomYoung from './glowshroom/young.webp';
import glowshroomMature from './glowshroom/mature.webp';
import goldenLotusSeed from './golden-lotus/seed.webp';
import goldenLotusYoung from './golden-lotus/young.webp';
import goldenLotusMature from './golden-lotus/mature.webp';

export const GARDEN_STAGE_ARTWORK = {
  strawberry: { seed: strawberrySeed, young: strawberryYoung, mature: strawberryMature },
  tomato: { seed: tomatoSeed, young: tomatoYoung, mature: tomatoMature },
  sunflower: { seed: sunflowerSeed, young: sunflowerYoung, mature: sunflowerMature },
  mint: { seed: mintSeed, young: mintYoung, mature: mintMature },
  carrot: { seed: carrotSeed, young: carrotYoung, mature: carrotMature },
  rose: { seed: roseSeed, young: roseYoung, mature: roseMature },
  orange: { seed: orangeSeed, young: orangeYoung, mature: orangeMature },
  grape: { seed: grapeSeed, young: grapeYoung, mature: grapeMature },
  lavender: { seed: lavenderSeed, young: lavenderYoung, mature: lavenderMature },
  basil: { seed: basilSeed, young: basilYoung, mature: basilMature },
  pumpkin: { seed: pumpkinSeed, young: pumpkinYoung, mature: pumpkinMature },
  aloe: { seed: aloeSeed, young: aloeYoung, mature: aloeMature },
  apple: { seed: appleSeed, young: appleYoung, mature: appleMature },
  corn: { seed: cornSeed, young: cornYoung, mature: cornMature },
  bamboo: { seed: bambooSeed, young: bambooYoung, mature: bambooMature },
  lotus: { seed: lotusSeed, young: lotusYoung, mature: lotusMature },
  blueberry: { seed: blueberrySeed, young: blueberryYoung, mature: blueberryMature },
  'cherry-blossom': { seed: cherryBlossomSeed, young: cherryBlossomYoung, mature: cherryBlossomMature },
  moonflower: { seed: moonflowerSeed, young: moonflowerYoung, mature: moonflowerMature },
  'crystal-cactus': { seed: crystalCactusSeed, young: crystalCactusYoung, mature: crystalCactusMature },
  glowshroom: { seed: glowshroomSeed, young: glowshroomYoung, mature: glowshroomMature },
  'golden-lotus': { seed: goldenLotusSeed, young: goldenLotusYoung, mature: goldenLotusMature },
};

export function getGardenStageArtwork(seedId, stageIndex = 4) {
  const artwork = GARDEN_STAGE_ARTWORK[seedId];
  if (!artwork) return null;
  if (stageIndex <= 0) return artwork.seed;
  if (stageIndex <= 2) return artwork.young;
  return artwork.mature;
}
