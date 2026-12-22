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
  takenAt: string; // local time, see below
  location: { name: string; country: string; coords: [number, number] };
  caption?: string;
  camera?: string;
  exposure?: string;
  tags?: string[];
}
// The camera's times are kept in UTC. What a reader wants is the date where the picture was
// taken, so they are turned into that place's own clock here (and still written with a Z).
const clocks: Record<string, string> = {
  Netherlands: 'Europe/Amsterdam', Norway: 'Arctic/Longyearbyen', Sweden: 'Europe/Stockholm', Spain: 'Europe/Madrid', France: 'Europe/Paris',
  'Faroe Islands': 'Atlantic/Faroe', 'Cape Verde': 'Atlantic/Cape_Verde', 'South Africa': 'Africa/Johannesburg'
};
const local = (at: string, country: string) =>
  at && clocks[country] ? new Date(at).toLocaleString('sv-SE', { timeZone: clocks[country] }).replace(' ', 'T') + 'Z' : at;
export const photos = (generated as unknown as Photo[]).map((p) => ({ ...p, takenAt: local(p.takenAt, p.location.country) }));
