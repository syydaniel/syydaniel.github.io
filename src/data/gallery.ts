// The twelve photographs in the 3D room (/gallery/).
import { shot, placeOf, type Shot } from './trips';
const ids = [
  'faroe-islands-dsc_1307-pano', 'spain-dsc_8694', 'cape-verde-dji_20260718153648_0263_d', 'south-africa-dsc_4241', 'faroe-islands-dsc_1857', 'south-africa-dsc_6096',
  'netherlands-dji_0141-pano-2', 'faroe-islands-dji_20260825161709_0407_d', 'south-africa-dsc_0330', 'france-dsc_5547', 'netherlands-dji_0116', 'faroe-islands-dji_20260822122453_0019_d'
];
export const galleryPhotos: (Shot & { captionZh: string; placeZh: string })[] = ids.map((id) => { const p = shot(id); return { ...p, caption: p.alt.en, captionZh: p.alt.zh, placeZh: placeOf(p, 'zh') }; });
