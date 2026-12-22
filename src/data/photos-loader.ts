// The list scripts/build-photo-manifest.mjs writes before every build.
import generated from './photos.generated.json';
export interface Photo {
  id: string;
  src: string; // 1600 px
  mid: string; // 960 px
  thumb: string; // 420 px
  width: number;
  height: number;
  tone: string; // the picture's average colour
  takenAt: string;
  location: { name: string; country: string; coords: [number, number] };
  caption?: string;
  camera?: string;
  exposure?: string;
  tags?: string[];
}
export const photos = generated as unknown as Photo[];
