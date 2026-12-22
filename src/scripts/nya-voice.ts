// Nya read aloud by whatever voice the visitor's machine has. Indonesian reads it best
// (ny, w, y and open vowels are all at home there), then Spanish or Italian. A word is
// one utterance, so that deeds can be said higher and qualities lower, as the grammar asks.
import type { NyaWord } from './nyalang';
export const canSay = () => 'speechSynthesis' in window && typeof SpeechSynthesisUtterance === 'function';
if (canSay()) speechSynthesis.getVoices(); // some browsers only load the list when asked
export function say(words: NyaWord[]) {
  const all = speechSynthesis.getVoices(); const voice = ['id', 'ms', 'es', 'it', 'pt'].map((l) => all.find((v) => v.lang.toLowerCase().startsWith(l) && v.localService) ?? all.find((v) => v.lang.toLowerCase().startsWith(l))).find(Boolean);
  speechSynthesis.cancel();
  for (const w of words) {
    if (w.kind === 'punct') continue;
    const u = new SpeechSynthesisUtterance(w.text.normalize('NFD').replace(/[\u0300-\u036f'-]/g, '').toLowerCase());
    if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = 'id-ID';
    u.pitch = w.pos === 'v' ? 1.7 : w.pos === 'q' ? 1 : 1.35; u.rate = .92; speechSynthesis.speak(u);
  }
}
