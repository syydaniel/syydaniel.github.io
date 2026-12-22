// Reading English: words -> parts of speech -> a tree of clauses. This file knows
// nothing about Nya's grammar; nyalang.ts turns the tree round. It is a small
// hand-weighted tagger and a recursive parser, good for ordinary sentences, and
// when it meets something it cannot parse it still hands every word on.

export type Pos = 'n' | 'v' | 'q';
/** What the dictionary says about an English word: a stem for each way it can be used. */
export interface Entry { n?: string; v?: string; q?: string; a?: string }
export type Lookup = (word: string) => Entry | undefined;

export interface Lex { stem?: string; loan?: string; w: string; body?: boolean }
export interface Mod { kind: 'q' | 'n' | 'name' | 'num' | 'part'; lex?: Lex; num?: number; very?: boolean; too?: boolean; deg?: 'more' | 'most' | 'how'; clause?: Clause }
export interface NP {
  lex?: Lex; pro?: string; wh?: 'who' | 'what' | 'which'; num?: number; plural?: boolean; count?: number; ord?: boolean;
  dem?: string; poss?: NP; mods: Mod[]; gen: { np: NP; c: string }[]; rel?: { clause: Clause };
  some?: boolean; dim?: boolean; hon?: boolean; box?: Clause; quote?: boolean; and?: { np: NP; or: boolean }[]; src: string; raw?: string; time?: boolean; through?: boolean;
}
export interface Obl { np?: NP; c: string; word?: string; clause?: Clause; ago?: boolean }
export interface Clause {
  subj?: NP; obj?: NP; obl: Obl[]; verb?: Lex; q?: Mod; pred?: NP; than?: NP; ends: string[]; adv: { stem: string; w: string; more?: boolean; most?: boolean }[]; loose: NP[];
  neg?: boolean; passive?: boolean; topic?: boolean; accident?: boolean; imp?: boolean; soft?: boolean; ev?: 'o' | 'e' | 'i'; blink?: boolean;
  join?: 'and' | 'but' | 'or' | 'so'; next?: Clause; interj?: string[]; wh?: boolean; place?: boolean; box?: boolean; gap?: 'obj';
}
export interface Sentence { clauses: Clause[]; end: string; raw?: string }

const set = (s: string) => new Set(s.split(' '));
const dict = (s: string) => Object.fromEntries(s.split('|').map((e) => { const i = e.indexOf(':'); return [e.slice(0, i), e.slice(i + 1)]; }));

// ---------- irregular forms ----------
const VERB3 = 'go went gone|see saw seen|be was been|have had had|do did done|say said said|make made made|get got got|know knew known|think thought thought|take took taken|come came come|give gave given|find found found|tell told told|feel felt felt|leave left left|keep kept kept|begin began begun|show showed shown|hear heard heard|run ran run|write wrote written|sit sat sat|stand stood stood|lose lost lost|pay paid paid|meet met met|set set set|learn learnt learnt|lead led led|understand understood understood|speak spoke spoken|read read read|spend spent spent|grow grew grown|win won won|buy bought bought|send sent sent|build built built|fall fell fallen|cut cut cut|sell sold sold|teach taught taught|eat ate eaten|drink drank drunk|sleep slept slept|fly flew flown|swim swam swum|sing sang sung|draw drew drawn|break broke broken|forget forgot forgotten|choose chose chosen|fight fought fought|dream dreamt dreamt|wake woke woken|hold held held|bring brought brought|catch caught caught|throw threw thrown|hide hid hidden|bite bit bitten|shake shook shaken|shine shone shone|steal stole stolen|wear wore worn|tear tore torn|drive drove driven|ride rode ridden|rise rose risen|freeze froze frozen|blow blew blown|hang hung hung|hit hit hit|hurt hurt hurt|put put put|let let let|shut shut shut|spread spread spread|stick stuck stuck|strike struck struck|swear swore sworn|sweep swept swept|swing swung swung|bend bent bent|bind bound bound|bleed bled bled|breed bred bred|burn burnt burnt|cast cast cast|cost cost cost|creep crept crept|deal dealt dealt|dig dug dug|feed fed fed|flee fled fled|forgive forgave forgiven|grind ground ground|lay laid laid|lend lent lent|lie lay lain|light lit lit|mean meant meant|ring rang rung|seek sought sought|shoot shot shot|shrink shrank shrunk|sink sank sunk|slide slid slid|smell smelt smelt|spin spun spun|split split split|spring sprang sprung|weep wept wept|wind wound wound|become became become|undergo underwent undergone|beat beat beaten|bear bore born';
const PAST: Record<string, string> = {}, PART: Record<string, string> = {};
export const PAST_OF: Record<string, [string, string]> = {};
for (const row of VERB3.split('|')) { const [b, p, pp] = row.split(' '); PAST_OF[b] = [p, pp]; PAST[p] ??= b; PART[pp] ??= b; }
const PLURALS = dict('children:child|people:person|men:man|women:woman|feet:foot|mice:mouse|leaves:leaf|wolves:wolf|knives:knife|lives:life|wives:wife|shelves:shelf|halves:half|loaves:loaf|theses:thesis|geese:goose|nebulae:nebula|teeth:tooth|phenomena:phenomenon|bacteria:bacterium|media:medium|criteria:criterion|analyses:analysis|hypotheses:hypothesis');
const HELP = 'wer';
const DEGREE = dict('better:good more|best:good most|worse:bad more|worst:bad most|more:many more|most:many most|less:few more|least:few most|further:far more|farther:far more|furthest:far most|farthest:far most|elder:old more|eldest:old most');

// ---------- the small words ----------
export const CASES: Record<string, string> = dict('in:yun|inside:yun|within:yun|into:yun ron|on:yan|upon:yan|onto:yan ron|over:yan|above:yan|atop:yan|under:mon|below:mon|beneath:mon|underneath:mon|behind:mon|at:pon|to:ron|toward:ron|towards:ron|from:ran|off:ran|since:ran pen|until:ron pen|till:ron pen|after:ran pen|before:nin pen|during:pen|with:wen|without:nin|except:nin|by:men|via:ren|through:ren|throughout:ren|along:ren|across:ren|past:ren|near:yon|beside:yon|besides:yon|around:yon|round:yon|between:yin|among:yin|amongst:yin|amid:yin|for:nen|about:nan|regarding:nan|concerning:nan|against:run|opposite:run|facing:run|like:yen|unlike:nin yen|as:rin|than:win|of:non|per:yun|out:ran|versus:run|vs:run|plus:wen|beyond:ran|despite:run|towards:ron|aboard:yan|up:yan|down:mon');
const PHRASES: Record<string, string> = dict('out of:from|because of:owing|next to:near|in front of:facing|on top of:on|instead of:without|according to:according|as well as:plus|such as:like|in order to:to|due to:owing|thanks to:owing|close to:near|far from:from|a lot of:many|lots of:many|plenty of:many|a couple of:few|a few:few|a little:abit|a bit:abit|a lot:alot|kind of:abit|sort of:abit|no longer:nolonger|not yet:notyet|by accident:accidentally|by mistake:accidentally|by chance:accidentally|on purpose:deliberately|each other:eachother|one another:eachother|at last:finally|at first:firstly|of course:certainly|for example:forexample|as if:asif|even though:although|as soon as:when|so that:sothat|over there:yonder|out there:yonder|at least:atleast|a hundred:hundred|a thousand:thousand|a million:million|look for:look-for|looks for:look-for|looking for:look-for:G|looked for:look-for:D|wake up:wake|woke up:woke|get up:wake|got up:woke|right now:now|the other day:recently|used to:usedto|going to:goingto|have to:haveto|has to:hasto|had to:hadto|able to:ableto|about to:aboutto|good morning:hello|good night:goodbye|thank you:thanks|excuse me:sorry|come back:return|came back:returned|comes back:returns|coming back:returning|go back:return|went back:returned|turn into:become|turned into:became|turns into:becomes|pick up:lift|picked up:lifted|figure out:solve|find out:discover|found out:discovered|carry on:continue|give up:quit|gave up:quit|turn off:close|turn on:open|look after:look-after|looks after:look-after|full of:fullof|made of:madeof|made from:madeof|as for:asfor|when it comes to:asfor|all over:throughout|northern lights:northern-lights|milky way:milky-way|as well:also|at all:atall|in fact:actually|long ago:formerly');
const PRO = dict('i:mi|youandi:wemi|me:mi|you:pami|he:rami|him:rami|she:rami|her:rami|it:it|we:mimun|us:mimun|they:ramimun|them:ramimun');
const POSS = dict('my:mi|your:pami|his:rami|her:rami|its:it|our:mimun|their:ramimun|mine:mi|yours:pami|hers:rami|ours:mimun|theirs:ramimun');
const SELF = set('myself yourself himself herself itself ourselves yourselves themselves oneself');
const SUBJ = set('i he she we they'), OBJ = set('me him us them');
const DEM = dict('this:mri|these:mri|that:mre|those:mre|such:mro|yonder:mra');
const MODAL = dict('will:yar|shall:yar|would:yar|can:nor|could:nor|must:wor|should:wor|ought:wor|may:?|might:?|haveto:wor|hasto:wor|hadto:wor|usedto:mur');
const BE = dict('be:|is:|are:|am:|was:mor|were:mor|been:|being:|isnt:|');
const HAVE = dict('have:|has:|had:mor|having:'), DO = dict('do:|does:|did:mor');
const NUMS = dict('zero:0|two:2|three:3|four:4|five:5|six:6|seven:7|eight:8|nine:9|ten:10|eleven:11|twelve:12|thirteen:13|fourteen:14|fifteen:15|sixteen:16|seventeen:17|eighteen:18|nineteen:19|twenty:20|thirty:30|forty:40|fifty:50|sixty:60|seventy:70|eighty:80|ninety:90|hundred:100|thousand:1000|million:1000000|billion:1000000000|hundreds:100|thousands:1000|millions:1000000|dozen:12|dozens:12');
const ORDS = dict('first:1|third:3|fourth:4|fifth:5|sixth:6|seventh:7|eighth:8|ninth:9|tenth:10|eleventh:11|twelfth:12|thirteenth:13|twentieth:20|second:2');
const MONTHS = 'january february march april may june july august september october november december'.split(' ');
const DAYS = 'monday tuesday wednesday thursday friday saturday sunday'.split(' ');
export const SUBS: Record<string, string> = dict('because:ran|since:ran|as:pen|when:pen|whenever:pen|while:pen|once:ran pen|after:ran pen|before:nin pen|until:ron pen|till:ron pen|if:yir|unless:yir!|whether:yur|although:run|though:run|sothat:nen|where:pon|wherever:pon|asif:yen|whereas:run|now:ran');
const WH = dict('what:mru|who:mrumau|whom:mrumau|which:mru|whose:mrumau|where:mrupon|when:mrupen|why:mrunen|how:mrumen');
const INTJ = dict('hello:hello|hi:hello|hey:hello|yes:yes|yeah:yes|yep:yes|no:no|nope:no|please:please|thanks:thanks|bye:bye|goodbye:bye|oh:oh|ah:oh|wow:oh|ouch:oh|ok:ok|okay:ok|welcome:hello');
// Adverbs that become an ending on the verb, a sense at the end of the sentence, or a pointing word.
const ENDADV = dict('always:mur|often:mur|usually:mur|regularly:mur|frequently:mur|constantly:mur|sometimes:mur|already:yor|just:just|abit:pir|still:por|overmuch:war|almost:wur|nearly:wur|nolonger:rar|anymore:rar|deliberately:mer');
const EVADV = dict('maybe:i|perhaps:i|possibly:i|probably:i|likely:i|presumably:e|apparently:e|evidently:e|seemingly:e|obviously:e|reportedly:o|supposedly:o|allegedly:o');
const HEREADV = dict('here:mripon|there:mrepon|yonder:mrapon|now:mripen|then:mropen|therefore:mroran|thus:mroran|hence:mroran|somewhere:mrupon wun|nowhere:mrupon pim|everywhere:womu pon|anywhere:mrupon wun|recently:mripen|so:mroran');
const DROPADV = set('atall even quite rather ever else yet however moreover furthermore indeed forexample atleast firstly though either etc morethan lessthan yet simply basically literally anyway');
const VERY = set('very so really extremely incredibly truly absolutely super pretty highly particularly especially deeply awfully terribly');
const CONTROL = dict('want:ner|wish:ner|need:wor|try:wir|attempt:wir|start:per|begin:per|stop:rar|quit:rar|keep:por|continue:por|finish:pur|fail:wur|learn:nor|manage:nor');
const CAUSE = set('make let help have get cause');
const SAY = set('say tell state announce report write ask answer reply explain promise shout whisper mention');
const DITRANS = set('give send show tell teach ask buy bring write offer hand lend sell pay read cook promise');
const MINDV = set('think guess feel suppose believe suspect');
const LINKV = set('seem look sound smell taste appear'), BECOME = set('become get turn grow go');
const PERCEIVE = set('see hear watch feel notice find');
const CLAUSAL = set('know think say tell believe hope hear see feel find mean wish guess suppose show realise realize notice remember forget suspect imagine dream learn discover decide promise claim suggest assume estimate explain understand seem look sound appear reveal prove fear worry swear bet pretend');
const COMPL = set('like love hate prefer decide plan hope expect promise agree refuse learn forget remember need want intend choose ask wish enjoy know dare pretend');
const MOTION = set('go come return walk run arrive travel fly drive hurry head get sail move');
const WEATHER = set('rain snow thunder');
const TITLES = set('mr mrs ms dr prof professor sir madam king queen president');
const TODAY = set('today tomorrow yesterday tonight');
const FOOD = set('fish water milk food tea coffee rice meat bread soup'), MASS = set('water work fish milk food love sleep life time music snow rain money people sheep deer art science coffee tea bread light air ice sand');
const BEFORE_VERB = set('go come help let dare get try'), FLOCK = set('fish sheep deer people cattle police');
const LOOSE_TIME = set('today tomorrow yesterday tonight morning evening afternoon night noon midnight day week month year summer winter spring autumn season minute hour second moment century weekend while time');

// ---------- tokens ----------
type Tag = 'D' | 'P' | 'O' | 'N' | 'V' | 'B' | 'G' | 'E' | 'Q' | 'A' | 'R' | 'X' | 'T' | 'C' | 'S' | 'W' | 'M' | 'Z' | 'I' | ',' | 'K';
interface Cand { t: Tag; s: number; stem?: string; base?: string; past?: boolean; third?: boolean; pl?: boolean; deg?: 'more' | 'most'; dim?: boolean; loan?: string; num?: number; ord?: boolean; name?: boolean; time?: boolean }
interface Tok { w: string; raw: string; c: Cand[]; t: Tag; x: Cand }

const NORMAL: [RegExp, string][] = [
  [/[\u2018\u2019\u02bc]/g, "'"], [/[\u201c\u201d\u00ab\u00bb]/g, '"'], [/"([^"]{2,120}?)[,.]?" (said|says|asked|wrote|shouted|whispered|answered|replied) ((?:the |my |a )?\w+)/gi, '$3 $2 that $1'], [/\bsaid to ((?:the |my |your |his |her |a )?\w+),? ?"(?!(?:i|you|he|she|it|we|they|the|a|an|my|your|his|her|our|their|this|that|these|those|there|what|who|where|when|why|how|is|are|do|did|yes|no|don't)\b)([^"]{2,120}?)[.!,]?"/gi, 'told $1 to $2.'], [/\bsaid to ((?:the |my |your |his |her |a )?\w+),? ?"(?:don't|do not) ([^"]{2,120}?)[.!,]?"/gi, 'told $1 not to $2.'], [/\bsaid to ((?:the |my |your |his |her |a )?\w+),? ?"([^"]{2,120}?)[.!,]?"/gi, 'told $1 that $2.'], [/\b(said|says?|asked|wrote|shouted|whispered|answered|replied),? ?"([^"]{2,120}?)([.!])?"/gi, '$1 that $2$3'], [/\bgo (out|away)\b(?! of)/gi, 'leave'], [/\bgoes (out|away)\b(?! of)/gi, 'leaves'], [/\bgoing (out|away)\b(?! of)/gi, 'leaving'], [/\b(went|gone) (out|away)\b(?! of)/gi, 'left'], [/\bcan't\b/gi, 'can not'], [/\basleep\b/gi, 'sleeping'], [/\b(?:you and (?:I|me)|me and you)\b/gi, 'youandi'], [/\bwon't\b/gi, 'will not'], [/\bcannot\b/gi, 'can not'], [/\bain't\b/gi, 'is not'],
  [/n't\b/gi, ' not'], [/\b(i)'m\b/gi, '$1 am'], [/'re\b/gi, ' are'], [/'ve\b/gi, ' have'], [/'ll\b/gi, ' will'], [/'d\b/gi, ' would'], [/\blet's\b/gi, 'letus'], [/\blet us\b/gi, 'letus'],
  [/\b(it|that|what|where|who|there|here|he|she|how|when|this)'s\b/gi, '$1 is'], [/s'(?=\s|$)/g, "s 's"], [/'s\b/g, " 's"], [/\b(dr|mr|mrs|ms|prof|mt|st|no|vs|etc|e\.g|i\.e)\.(?=\s)/gi, '$1'],
  [/\s[-\u2013\u2014]+\s|\u2014/g, ' , ']
];
// Turns of phrase that mean something other than their words.
const NTH = (_: string, n: string) => `the ${NUMS[n.toLowerCase()] ?? n}th hour`;
const IDIOM: [RegExp, string | ((...m: string[]) => string)][] = [
  [/\bneither ([^.,;!?]+?) nor\b/gi, 'neither $1 and'], [/\bno one\b/gi, 'nobody'], [/\bvery much\b/gi, 'alot'], [/\bso much(?=\s*(?:[.,!?]|$))/gi, 'alot'],
  [/\b([a-z]+|\d+) o'clock\b/gi, NTH], [/(^|[.!?]\s+)see you(?: soon| later| around)?(?=\s*(?:[.!?]|$))/gi, '$1goodbye'], [/(^|[.!?]\s+)see you (?=[a-z])/gi, '$1I will see you '],
  [/\b(do|does|did) not (?:have|need) to\b/gi, '$1 not need to'], [/\bwould rather\b/gi, 'want to'], [/\bwould (you|he|she|they|we|i) like\b/gi, 'do $1 want'], [/\b(i|you|he|she|we|they) would like\b/gi, '$1 want'],
  [/\bas (?!soon|well|long|far|much|many|few|if|though)([a-z]+) as\b/gi, '$1 as'], [/\bas long as\b/gi, 'if'],
  [/\b(am|is|are|was|were|be|been) ((?:[\w-]+ )?[\w-]+ (?:years?|months?|weeks?|days?)) old\b/gi, '$1 $2'],
  [/\bthe (\w+er|more|less) ((?:you|we|they|i|he|she|it) [^,.;!?]+), the (\w+er|more|less) ((?:you|we|they|i|he|she|it) [^,.;!?]+)/gi, 'if $2 $1, $4 $3'],
  [/\btoo much(?=\s*(?:[.,!?]|$))/gi, 'overmuch'], [/\bboth ((?:the|my|your|a|his|her|our|their) [\w ]+? and )/gi, '$1'], [/\b(is|are|was|were) ((?:[\w-]+ )?[\w-]+ (?:kilometres|kilometers|metres|meters|miles|centimetres)) (long|high|tall|deep|wide)\b/gi, '$1 $3 via $2'],
  [/\bget(s?) (?=there\b|here\b|home\b|to the\b)/gi, 'arrive$1 '], [/\bgot (?=there\b|here\b|home\b|to the\b)/gi, 'arrived '],
  [/\b(?!(?:this|that|it|he|she|who|which|here|there|what)\b)([a-z]+) (is|was) the one (?=with|that|who|which|in|on|from|by|under)/gi, '$1 $2 the $1 '],
  [/(?<!\bthe |\bmy |\bour )\blast (?=(?:night|week|month|year|summer|winter|spring|autumn|weekend|century)\b)/gi, 'previous '],
  [/(^|[.!?]\s+)sleep (?=(?:is|was)\b)/gi, '$1sleeping '], [/\b(needs?|needed|wants?|wanted|some|more|enough|much|little) sleep(?=\s*(?:[.,!?]|$|(?:and|or|but|at|in|every|today|tonight)\b))/gi, '$1 rest'],
  [/\bto be or not to be\b/gi, 'to be or to not be'],
  [/\b(?:much|far|even|a lot) (?=(?:\w+er than|more|better|worse|bigger|smaller|older|younger)\b)/gi, ''],
  [/\bleft ((?:the|my|your|his|her|our|their) \w+) open\b/gi, 'did not close $1'], [/\bleave ((?:the|my|your|his|her|our|their) \w+) open\b/gi, 'do not close $1'],
  [/\bhow often\b/gi, 'how many times'], [/\bwhat (?:kind|sort|type) of\b/gi, 'which'], [/\bnot (?:all|every) (?=[a-z])/gi, 'neither some '], [/\bnot to (?=[a-z])/gi, 'to not '],
  [/, (?:do|does|did|is|are|was|were|can|could|will|would|have|has|had)(?: not)? (?:you|he|she|it|they|we|i|there)\s*(?=\?)/gi, ''],
  [/\bit (?:is|was) ((?:the|my|your|his|her|our|their|a) [\w ]+?) who\b/gi, '$1'], [/\bnamed after\b/gi, 'named from'], [/\b(hundred|thousand|million)s of\b/gi, '$1'],
  [/\b(?:inside|indoors)(?=\s*(?:[.,!?]|$|(?:when|because|and|but|if|until|while|all|today|tonight|tomorrow|now|again|with|for)\b))/gi, 'indoors'], [/\b(?:outside|outdoors)(?=\s*(?:[.,!?]|$|(?:when|because|and|but|if|until|while|all|today|tonight|tomorrow|now|again|with|for)\b))/gi, 'outdoors']
];
const TOKEN = /[A-Za-z][A-Za-z]*\d[A-Za-z\d]*|[A-Za-z\u00c0-\u024f]+(?:-[A-Za-z\u00c0-\u024f]+)*|'s\b|\d[\d,]*(?:\.\d+)?(?:st|nd|rd|th|s|%)?|[.!?\u2026]+(?=\s|$|["')])|[,;:()"/&+]|[\u3000-\u9fff\uff00-\uffef]+/g;

// How well one part of speech follows another. Anything not listed is unlikely.
const FOLLOW: Record<string, string> = {
  '^': 'D1 P1.5 N.5 Q.3 A.5 R.5 W1 S1 M.5 G.4 E0 B.5 X.3 I1 T0 C.5 Z-.5 V-2 O-1 ,0',
  D: 'N2 Q1.7 M1 G.2 E.9 A.1 D-.5 I-6 K-4 ,-1',
  P: 'V2 X2 A.8 Z0 C.2 $.6 ,.3 R.4 N-1.5 E-.5 S.2 W0 Q-1 T0 O-.5 G-1 D-1.5',
  O: 'R.6 C.3 $.6 A.5 B.8 T.6 N.1 D.5 S.3 Q.3 ,.4 W.2 G.4 M.1 V-.6 X-.4 P-1 E.2',
  N: 'V1.1 X1.3 R1.3 C.8 $1 ,.8 N.6 S.4 W.5 T.3 A.3 G.1 E.3 P-.3 Q-1.4 D-1.4 M-.6 Z-1 K2.5 I-3 B-1.2 O-3',
  V: 'D1.3 O1.4 N.8 Q.6 R1 A.8 T.9 P.2 S.6 W.4 $.8 C.6 M.6 E-.2 G.5 ,.5 X-2.5 V-4 B-1.5 Z-1 I-2',
  Q: 'N1.9 C.6 $.8 Q.5 R.5 T.6 ,.6 S.3 A-.4 G-.2 V-1.6 X-.6 M.1 E-.8 D-1 P-1 W-.4 B-3 K-2',
  A: 'V.9 Q1.1 A.3 B.5 E.7 G.5 P.6 D.4 R.4 $.6 ,.5 C.4 N-.1 X.3 S.3 M.4 T.3 O0 W.2 Z.2 I-1',
  R: 'D1.6 N1.1 O1.6 Q.8 G.8 M.9 W.5 A.1 E-.3 $-.4 R0 S-.5 P-2 V-5 X-4 C-1 ,-.8 B-5 T-3',
  X: 'Z1.4 B1.6 G1.6 E1.6 D.9 Q1.2 N.3 A.8 P1 R.8 X.9 T.3 W.3 $.1 O0 M.5 S.2 C-.5 ,-.3 V-3',
  T: 'B2.6 X1.9 A-.5',
  C: 'V.6 N.5 D.6 P.7 Q.5 G.4 E.3 B.5 R.4 A.5 X.2 S.4 M.4 O.1 W.3 Z.2 T.3 I.2 ,-.5',
  S: 'P1.4 D1.1 N.8 A.4 G.4 E.2 X0 Q.4 M.4 V-.6 S.1 O-.5 R.2 W.1 T0',
  W: 'X1.1 V.9 P.9 D.6 N.6 Q.4 A.3 T.6 M0 $.1 ,0 R.1 C-.3 O-1 S-.6',
  M: 'N2 Q1 R.4 $.6 M.7 C.4 ,.6 G-.3 V-.3 X.1 A.1 E-.2 D-1 S.1 K-1 T-.3',
  Z: 'B1.6 G1.1 E1.1 Q1.1 D.8 A.7 N.2 R.5 O.2 T.4 P.6 $.1 M.4 S.2 V-.8 X-.4 W.1 C0 ,0',
  I: ',1.3 $1.2 I.5 P.6 D.5 N.4 V.1 B.8 X.3 W.4 A.4 Q.2 O.8 R.3',
  ',': 'D.6 P.7 N.6 Q.5 A.6 R.5 C1 S.7 W.6 M.5 G.6 E.3 B.5 V.1 X0 I.5 T.4 O0 Z.2 $.3 ,0',
  K: 'N2 Q1.5 M.6 E.2 G.4 A0 $.3 R0 V-2 X-1'
};
const MOVE: Record<string, Record<string, number>> = {};
for (const k in FOLLOW) { MOVE[k] = {}; for (const e of FOLLOW[k].split(' ')) MOVE[k][e[0]] = Number(e.slice(1)); }
MOVE.B = MOVE.V; MOVE.G = { ...MOVE.V, N: .9, $: .9 }; MOVE.E = { ...MOVE.V, R: 1.3, N: .6, D: .3, O: .1, $: 1, ',': .7 };
const move = (a: string, b: string) => MOVE[a]?.[b] ?? -4;

export class Reader {
  private cache = new Map<string, Cand[]>();
  private look: Lookup;
  private derive: (w: string) => { stem: string; pos: Pos | 'a' } | null;
  constructor(look: Lookup, derive: (w: string) => { stem: string; pos: Pos | 'a' } | null) { this.look = look; this.derive = derive; }
  clear() { this.cache.clear(); }

  /** Everything a word could be, before looking at its neighbours. */
  private cands(w: string, raw: string, first: boolean): Cand[] {
    const cap = /^[A-Z\u00c0-\u00de]/.test(raw);
    const key = (cap ? (first ? '^' : '!') : '') + (raw === raw.toUpperCase() && raw.length > 1 ? '*' : '') + w;
    const hit = this.cache.get(key); if (hit) return hit;
    const c: Cand[] = [], add = (t: Tag, s = 0, x: Partial<Cand> = {}) => c.push({ t, s, ...x });
    const done = () => { this.cache.set(key, c); return c; };
    if (w === 'letus') { add('I', 2); return done(); }
    if (w === 'indoors' || w === 'outdoors') { add('A', 1); return done(); }
    if (w === "'s") { add('K', 1); add('X', -1, { base: 'be' }); return done(); }
    if (/^\d/.test(w)) {
      const n = Number(w.replace(/[^\d.]/g, ''));
      add('M', 1, { num: n, ord: /(st|nd|rd|th)$/.test(w), time: /^(1[5-9]|20)\d\d$/.test(w) }); return done();
    }
    // names of months and days, unless they are the ordinary words "may" and "march"
    const mon = MONTHS.indexOf(w), day = DAYS.indexOf(w);
    if ((mon >= 0 && cap && (w !== 'may' || !first)) || day >= 0) { add('N', 1, { stem: mon >= 0 ? 'moripe' : 'ripe', num: mon >= 0 ? mon + 1 : day + 1, ord: true }); if (w !== 'march' && w !== 'may') return done(); }
    if (w in INTJ) add('I', first ? .4 : w === 'please' ? .3 : -.6);
    if (w in PRO) add(w === 'you' || w === 'it' ? 'P' : SUBJ.has(w) ? 'P' : 'O', .5);
    if (w === 'you' || w === 'it') add('O', .4);
    if (w in POSS) add(/^(mine|yours|hers|ours|theirs)$/.test(w) ? 'N' : 'D', .4);
    if (SELF.has(w) || w === 'eachother') add('O', 1);
    if (/^(a|an|the|every|each|both|some|any|no|another)$/.test(w)) add('D', .6);
    if (w === 'all') { add('D', .5); add('N', -.6, { stem: 'womu' }); }
    if (/^(some|any|every|no)(one|body|thing)$/.test(w)) add('P', .5), add('O', .5);
    if (w === 'one') { add('M', .3, { num: 1 }); add('P', -1); }
    if (w in DEM) { add('D', .4); add('P', w === 'that' ? 0 : .1); add('O', .1); }
    if (w === 'that') { add('S', .7); add('W', .3); }
    if (w === 'there') { add('P', .1); }
    if (w in WH) add('W', .5);
    if (w === 'goingto' || w === 'aboutto' || w === 'ableto') add('X', 1);
    if (w in MODAL) add('X', .8);
    if (w in BE && w) add('X', 1, { base: 'be', past: BE[w] === 'mor' });
    if (w in HAVE) add('X', .3, { base: 'have', past: w === 'had' }), add(w === 'having' ? 'G' : 'V', .1, { stem: 'no', base: 'have', past: w === 'had', third: w === 'has' }), w === 'have' && add('B', .1, { stem: 'no', base: 'have' });
    if (w in DO) add('X', .4, { base: 'do', past: w === 'did' }), add('V', 0, { stem: 'me', base: 'do', past: w === 'did', third: w === 'does' }), w === 'do' && add('B', .1, { stem: 'me', base: 'do' });
    if (w === 'not' || w === 'never' || w === 'notyet') { add('Z', 1); return done(); }
    if (w === 'to') { add('T', .5); add('R', .5); return done(); }
    if (/^(and|or|but|nor|&|\+)$/.test(w)) { add('C', 1); return done(); }
    if (w in SUBS) add('S', w === 'now' ? -2 : w === 'as' || w === 'since' || w === 'after' || w === 'before' || w === 'until' || w === 'till' ? 0 : .3);
    if (w in CASES) add('R', w === 'like' ? -.2 : w === 'past' || w === 'round' || w === 'plus' ? -.6 : /^(up|down|out|off)$/.test(w) ? -.9 : .3);
    if (w === 'owing' || w === 'according' || w === 'asfor' || w === 'fullof' || w === 'madeof') { add('R', 1); return done(); }
    if (w in NUMS) add('M', .8, { num: Number(NUMS[w]) });
    if (w in ORDS && w !== 'second') add('Q', .5, { num: Number(ORDS[w]), ord: true });
    if (w === 'second') add('Q', .2, { num: 2, ord: true });
    if (w in ENDADV || w in EVADV || w in HEREADV || DROPADV.has(w) || VERY.has(w) || w === 'too' || w === 'neither' || w === 'accidentally' || w === 'alot' || w === 'once' || w === 'twice' || w === 'ago') add('A', w === 'pretty' ? -.4 : .4);
    if (w in DEGREE) { const [b, d] = DEGREE[w].split(' '); const e = this.look(b); add('Q', .5, { stem: e?.q, base: b, deg: d as 'more' | 'most' }); add('A', .1, { stem: e?.q, base: b, deg: d as 'more' | 'most' }); }
    if (w === 'kitten' || w === 'kittens' || w === 'puppy' || w === 'puppies') add('N', 1, { stem: w[0] === 'k' ? 'mau' : 'wopamau', dim: true, pl: w.endsWith('s') });
    if (c.length && c.every((x) => 'DPRSWXCTI'.includes(x.t)) && !this.open.has(w)) return done();
    const known = this.content(w, add);
    if (!known && !c.length) {
      const d = this.derive(w);
      if (cap && !(first && d)) add('N', .6, { loan: raw, name: true });
      else if (d) { add(d.pos === 'n' ? 'N' : d.pos === 'q' ? 'Q' : d.pos === 'a' ? 'A' : 'V', 0, { stem: d.stem, base: w }); if (d.pos === 'v') add('B', 0, { stem: d.stem, base: w }); if (d.pos === 'q') add('N', -1.2, { stem: d.stem }); }
      else {
        // An unknown word keeps its sound. Its ending still says how it is used.
        const pl = /[^s]s$/.test(w);
        if (/ly$/.test(w)) add('A', 0, { loan: raw });
        if (/(ed|en)$/.test(w)) add('E', 0, { loan: raw, base: w }), add('V', -.4, { loan: raw, base: w, past: true });
        if (/ing$/.test(w)) add('G', 0, { loan: raw, base: w });
        if (/(ous|ive|ic|al|ful|less|ish|able|ible)$/.test(w)) add('Q', 0, { loan: raw });
        if (!cap && !/(ed|en|ing|ly)$/.test(w)) add('B', -.5, { loan: raw, base: w });
        add('N', -.1, { loan: raw, pl });
      }
    } else if (cap && !first && known && !c.some((x) => x.name) && raw.length > 1) for (const x of c) if (x.t === 'N') x.s += .3;
    return done();
  }
  // small words that are also ordinary nouns, verbs or qualities
  private open = set('like past round plus well back still close right no welcome mine second one up down off out inside all near opposite facing near will can may might march present');

  private content(w: string, add: (t: Tag, s?: number, x?: Partial<Cand>) => void): boolean {
    let ok = false; const L = this.look;
    const verb = (b: string, t: Tag, s: number, x: Partial<Cand>) => { const e = L(b); if (!e?.v) return false; add(t, s, { stem: e.v, base: b, ...x }); return (ok = true); };
    const e = L(w);
    if (e) {
      ok = true;
      if (e.n) add('N', .1, { stem: e.n, base: w });
      if (e.q) add('Q', .05, { stem: e.q, base: w });
      if (e.a) add('A', .3, { stem: e.a, base: w });
      if (e.v) { add('B', 0, { stem: e.v, base: w }); add('V', -.2, { stem: e.v, base: w }); if (PAST[w] === w) add('V', -.4, { stem: e.v, base: w, past: true }); if (PART[w] === w) add('E', -.2, { stem: e.v, base: w }); }
    }
    if (w in PLURALS) { const p = L(PLURALS[w]); if (p?.n) { add('N', .2, { stem: p.n, base: PLURALS[w], pl: true }); ok = true; } }
    if (PAST[w] && PAST[w] !== w) verb(PAST[w], 'V', .1, { past: true });
    if (PART[w] && PART[w] !== w) verb(PART[w], 'E', .1, {});
    const stems = (x: string) => { const r = [x, x + 'e']; if (/(.)\1$/.test(x)) r.push(x.slice(0, -1)); if (x.endsWith('i')) r.push(x.slice(0, -1) + 'y'); if (x.endsWith('ck')) r.push(x.slice(0, -1)); return r; };
    if (/[^s]s$/.test(w) && !(e?.n && w.length < 4)) {
      const b = [w.slice(0, -1), ...(w.endsWith('es') ? [w.slice(0, -2)] : []), ...(w.endsWith('ies') ? [w.slice(0, -3) + 'y'] : [])];
      for (const x of b) { const p = L(x); if (p?.n && !e?.n) { add('N', .1, { stem: p.n, base: x, pl: true }); ok = true; } if (p?.v) { verb(x, 'V', 0, { third: true }); } if (p?.n || p?.v) break; if (!e) { const d = this.derive(x); if (d?.pos === 'n') { add('N', 0, { stem: d.stem, base: x, pl: true }); ok = true; break; } if (d?.pos === 'v') { add('V', 0, { stem: d.stem, base: x, third: true }); ok = true; break; } } }
    }
    const reg = (re: RegExp, f: (b: string, v: string) => void) => { const m = w.match(re); if (!m) return; for (const x of stems(m[1])) { const v = L(x)?.v ?? (x.length > 3 ? (() => { const d = this.derive(x); return d?.pos === 'v' ? d.stem : undefined; })() : undefined); if (v) { f(x, v); ok = true; return; } } };
    if (!(w in PAST)) reg(/^(.{2,})ed$/, (b, v) => { add('V', e?.q ? -.4 : 0, { stem: v, base: b, past: true }); add('E', e?.q ? -.4 : 0, { stem: v, base: b }); });
    reg(/^(.{2,})ing$/, (b, v) => { add('G', e?.n ? .1 : .3, { stem: v, base: b }); });
    if (!e || !e.q) for (const [re, d] of [[/^(.{2,})er$/, 'more'], [/^(.{2,})est$/, 'most']] as const) { const m = w.match(re); if (m) for (const x of stems(m[1])) { const q = L(x)?.q; if (q) { add('Q', e?.n ? -.5 : .3, { stem: q, base: x, deg: d }); add('A', -.8, { stem: q, base: x, deg: d }); ok = true; break; } } }
    return ok;
  }

  private tag(ws: string[], asks = false, closed = false, shout = false): Tok[] {
    const toks: Tok[] = [], busy: boolean[] = []; let b0 = false;
    ws.forEach((raw, i) => {
      const w = raw.toLowerCase();
      let c: Cand[] = /^[,;:()"/]$/.test(raw) ? [{ t: ',' as Tag, s: 0 }] : /^[\u3000-\uffef]/.test(raw) ? [{ t: 'N' as Tag, s: 0, name: true }] : this.cands(w, raw, i === 0 || /^[,;:("]$/.test(ws[i - 1] ?? ''));
      if (asks && w in DO && i < 5 && (!i || toks[0].w in WH) && i < ws.length - (i ? 2 : 1) && !toks.some((k) => k.w in DO)) c = c.filter((x) => x.t === 'X'); // How much water does ...
      if (/^(late|early)$/.test(w) && i > 1 && toks[i - 1].c.some((x) => x.t === 'A') && !(ws[i + 1] && /^[a-z]/i.test(ws[i + 1])) && toks.some((k) => k.c.some((x) => x.t === 'V')) && c.some((x) => x.t === 'A')) c = c.filter((x) => x.t === 'A'); // came home late
      const v0 = toks[i > 1 && OBJ.has(toks[i - 1].w) ? i - 2 : i - 1]; if (w === 'that' && v0 && CLAUSAL.has(v0.c.find((x) => 'BV'.includes(x.t))?.base ?? v0.w) && (/[^s]s$/.test(ws[i + 1] ?? '') || (MASS.has((ws[i + 1] ?? '').toLowerCase()) && i + 2 < ws.length)) && !((ws[i + 1] ?? '').toLowerCase() in BE)) c = c.filter((x) => x.t === 'S'); // believe that cats
      if (w === 'to' && (ws[i + 1] ?? '').toLowerCase() === 'not' && c.some((x) => x.t === 'T')) c = c.filter((x) => x.t === 'T'); // to not sleep
      if (w === 'all' && LOOSE_TIME.has((ws[i + 1] ?? '').toLowerCase())) c = c.filter((x) => x.t === 'D'); // all night
      if (asks && i > 1 && toks[i - 1].w === 'there' && toks[i - 2].w in BE && c.some((x) => x.t === 'N')) c = c.filter((x) => !'VB'.includes(x.t)); // is there water
      if (asks && w === 'there' && i && toks[i - 1].w in BE) c = [{ t: 'P', s: 2 }]; // Is there any fish?
      toks.push({ w, raw, c, t: c[0].t, x: c[0] });
      // since the last break, has there been a word that can only be a verb?
      if (c.some((x) => ',CSWP'.includes(x.t))) b0 = false; busy.push(b0); if (c.every((x) => 'VBE'.includes(x.t)) || (toks.length > 1 && toks[toks.length - 2].c[0].t === 'P' && c.some((x) => x.t === 'V'))) b0 = true;
    });
    // "Cats like water": when nothing else in the sentence can be its verb, "like" is
    const like = toks.findIndex((k) => k.w === 'like'); if (like > 0 && closed && !toks.some((k, i) => i !== like && k.c.some((x) => 'VX'.includes(x.t) && !(x.t === 'V' && k.c.some((q) => 'NQ'.includes(q.t)))))) toks[like].c = toks[like].c.filter((x) => x.t !== 'R');
    toks.forEach((k, i) => { if (k.w === 'still' && toks[i + 1] && toks[i + 1].c[0].t !== ',' && toks[i - 1]?.c[0].t !== 'D') k.c = k.c.filter((x) => x.t !== 'Q'); });
    // "Wait for me!", "Look at the moon.": a first word that could be an order is one, if there is no other verb
    const z = toks[0]?.w === 'please' ? 1 : 0, b = toks[z]?.c.find((x) => x.t === 'B'), w1 = toks[z + 1]?.w ?? '', b0w = toks[z]?.w ?? '';
    if (b && closed && !asks && !WEATHER.has(toks[z].w) && !(toks[z].w in INTJ) && ((/^(at|for|to|after|out|into|up|down)$/.test(w1) && !(w1 === 'for' && FOOD.has(b0w))) || (w1 === 'with' && OBJ.has(toks[z + 2]?.w ?? '')) || OBJ.has(w1) || w1 in POSS || w1 in DEM || /^(it|you|the|a|an)$/.test(w1)) && !toks.slice(z + 1).some((k) => k.c.some((x) => 'VX'.includes(x.t) && !k.c.some((q) => 'NQAR'.includes(q.t))))) toks[z].c = [{ ...b, s: 2 }];
    if (toks.length === 1 && shout && b && !FOOD.has(b0w)) toks[0].c = [{ ...b, s: 2 }]; // Stop!
    // "Did the cat eat or drink?": after a helper with one verb, the word after "or" is a verb too
    const n = toks.length, help = toks.findIndex((k) => k.c.some((x) => x.t === 'X') && (k.w in DO || k.w in MODAL)), verbish = (k: Tok) => k.c.some((x) => x.t === 'B');
    if (n > 3 && help >= 0 && help < n - 3 && /^(or|and)$/.test(toks[n - 2].w) && verbish(toks[n - 1]) && verbish(toks[n - 3]) && !toks.slice(help + 1, n - 3).some(verbish)) for (const k of [toks[n - 3], toks[n - 1]]) k.c = k.c.filter((x) => x.t === 'B');
    const placed = (i: number) => { if (LOOSE_TIME.has(toks[i]?.w ?? '')) return true; const prep = (k: Tok) => k.c.some((q) => q.t === 'R') && !k.c.some((q) => 'VB'.includes(q.t)); while (i >= 0 && !prep(toks[i]) && toks[i].c.some((q) => 'DQNM'.includes(q.t))) i--; return i >= 0 && prep(toks[i]); };
    const both = (i: number) => { let j = i - 1; while (j > 0 && toks[j].c.some((q) => 'DQ'.includes(q.t))) j--; return j > 0 && toks[j].w === 'and' && toks[j - 1].c.some((q) => 'NO'.includes(q.t)); }; // the cat and the dog play // at the moon and howls
    const timely = (i: number) => /^(every|each|all|this|that|last|next|previous|the)$/.test(toks[i].w) && [1, 2].some((d) => LOOSE_TIME.has(toks[i + d]?.w ?? '')) && (toks[i].w !== 'the' || /^(next|last|whole|other)$/.test(toks[i + 1]?.w ?? ''));
    // Viterbi: the best run of tags for the whole sentence
    let prev = [{ s: 0, t: '^', from: -1, x: {} as Cand }]; const back: { s: number; t: string; from: number; x: Cand }[][] = [prev];
    for (let i = 0; i < toks.length; i++) {
      const row = toks[i].c.map((x) => {
        let best = -1e9, from = 0;
        for (let k = 0; k < prev.length; k++) {
          const p = prev[k]; let s = p.s + move(p.t, x.t);
          const w0 = toks[i - 1]?.w ?? '', before = i > 1 ? back[i - 1][p.from]?.t : '', verb = (t?: string) => t === 'V' || t === 'B';
          if (verb(p.t) && x.t === 'B' && !BEFORE_VERB.has(p.x.base ?? w0)) s -= 2.5; // drink water: no second verb straight after a verb
          if (p.t === 'O' && x.t === 'B') s -= 1.8; // give me water; let me and see me get their points back below
          if (p.t === 'N' && 'DQ'.includes(x.t) && timely(i)) s += 2.2; // water every day
          if (!asks && p.t === 'P' && x.t === 'V' && !x.third && !x.past && /^(he|she|it|this|that)$/.test(w0)) s -= 2; // turns that water brown
          if (p.t === 'W' && w0 === 'that' && verb(before)) s -= 3;
          if (p.t === 'W' && w0 === 'that' && before === 'N' && x.t === 'V' && !!x.third !== (!!back[i - 1][p.from].x.pl || FLOCK.has(toks[i - 2].w)) && !x.past) s += 1.3; // the dog that barks, plants that need light
          if (asks && p.t === 'X' && x.t === 'B' && i < 3 && toks[i].c.some((q) => q.t === 'N') && toks.slice(i + 1).some((k) => k.c.some((q) => q.t === 'B'))) s -= 4; // do fish sleep
          if (p.t === 'C' && ((before === x.t && x.t !== 'E' && !(x.t === 'N' && placed(i - 2))) || (verb(before) && verb(x.t)))) s += .7; // milk and water, eat and sleep
          if (p.t === 'N' && x.t === 'V' && x.third && i === toks.length - 1 && i > 1 && toks[toks[i - 2].c.some((q) => q.t === 'D') ? i - 3 : i - 2]?.c.every((q) => q.t === 'R')) s -= 3; // with computer models
          if (p.t === 'N' && !p.x.pl && x.t === 'N' && x.pl && toks[i].c.some((q) => q.t === 'V' && q.third)) s -= .5; // the cat watches
          if (p.t === 'N' && (FLOCK.has(w0) || (!p.x.pl && !x.third && both(i - 1))) && x.t === 'V' && !x.past) s += x.third ? .3 : .2;
          else if (p.t === 'N' && (x.t === 'V') && !x.past) s += x.third ? (p.x.pl ? -1.2 : .3) : p.x.pl ? .2 : -1.1;
          if (p.t === 'N' && x.t === 'V' && busy[i] && toks[i].c.some((q) => q.t === 'N')) s -= 1.8;
          if (p.t === 'C' && x.t === 'V' && x.third && toks.slice(0, i - 1).some((q, n) => n > 0 && q.c.some((y) => y.t === 'V' && y.third))) s += .9; // sleeps by day and hunts at night
          if (p.t === 'P' && x.t === 'V' && !x.past && x.third) s -= /^(i|you|we|they)$/.test(toks[i - 1].w) ? 2 : 0;
          if (p.t === 'X') {
            const a = toks[i - 1].w, modal = a in MODAL || p.x.base === 'do' || /to$/.test(a);
            if (x.t === 'B') s += modal ? .8 : -4; else if (x.t === 'G') s += p.x.base === 'be' ? .6 : -2; else if (x.t === 'E') s += p.x.base === 'be' || p.x.base === 'have' ? .4 : -2; else if (modal && 'QDNR'.includes(x.t)) s -= 1.4; else if (x.t === 'R' && p.x.base === 'be') s += .3;
          }
          if (s > best) { best = s; from = k; }
        }
        if (!(toks[i - 1]?.w in DEM && toks[i].c.some((q) => q.t === 'N')) && (x.t === 'B' || (asks && 'QGE'.includes(x.t))) && prev.some((p) => 'NO'.includes(p.t))) for (let j = i - 2; j >= Math.max(0, i - 6); j--) {
          const b = toks[j].c.find((q) => (q.base || (q.t === 'X' && toks[j].w in MODAL)) && (CAUSE.has(q.base ?? '') || PERCEIVE.has(q.base ?? '') || (asks && j < 5 && q.t === 'X')));
          if (b && (x.t === 'B' ? b.base !== 'be' : b.base !== 'do')) { best += b.t === 'X' && x.t === 'B' && toks.slice(j + 2, i).some((k, n) => k.c.some((q) => q.t === 'B') && !toks[j + 1 + n].c.some((q) => q.t === 'D')) ? .5 : 3; break; } // do plants need water: only one of them is the verb
        }
        if (asks && x.t === 'X' && i < 3 && !toks.slice(0, i).some((q) => 'VXPN'.includes(q.c[0].t))) best += 1.5;
        return { s: best + x.s, t: x.t as string, from, x };
      });
      back.push(row); prev = row;
    }
    let k = 0, best = -1e9; prev.forEach((p, i) => { const s = p.s + move(p.t, '$'); if (s > best) { best = s; k = i; } });
    for (let i = toks.length; i > 0; i--) { const r = back[i][k]; toks[i - 1].t = r.t as Tag; toks[i - 1].x = r.x; k = r.from; }
    // no verb anywhere, but "that works", "my plants grow": the word that could be one is it
    if (closed && toks.length > 1 && !toks.some((k) => 'VXBE'.includes(k.t))) for (let i = 1; i < toks.length; i++) {
      const v = toks[i].c.find((x) => x.t === 'V' && x.third); const dem = toks[i - 1].w === 'this' || toks[i - 1].w === 'that';
      if (v && (dem || (toks[i - 1].t === 'N' && !toks[i - 1].x.pl && !toks[i + 1]))) { toks[i].t = 'V'; toks[i].x = v; if (dem) { const q = toks[i - 1].c.find((x) => x.t === 'P'); toks[i - 1].t = 'P'; if (q) toks[i - 1].x = q; } break; }
    }
    return toks;
  }

  read(text: string): Sentence[] {
    let s = String(text); for (const [re, to] of NORMAL) s = s.replace(re, to); for (const [re, to] of IDIOM) s = s.replace(re, to as string);
    const out: Sentence[] = []; let ws: string[] = [];
    const flush = (end: string) => {
      ws = this.phrases(ws); let not = false;
      if (end.includes('?')) { // Why don't you, isn't the cat: the "not" belongs to the verb, further on
        const a = ws.findIndex((w) => /^not$/i.test(w)), x = (ws[a - 1] ?? '').toLowerCase();
        if ((a === 1 || (a === 2 && /^(why|where|when|how)$/i.test(ws[0]))) && (x in BE || x in DO || x in HAVE || x in MODAL)) { ws.splice(a, 1); not = true; }
      }
      if (ws.some((w) => /[^,;:()"/]/.test(w))) out.push({ clauses: new Parser(this.tag(ws, end.includes('?'), !!end, end.includes('!')), end, not).sentence(), end, raw: ws.join(' ') }); else if (end && out.length && !out[out.length - 1].end) out[out.length - 1].end = end;
      ws = [];
    };
    for (const line of s.split(/\n+/)) {
      for (const t of line.match(TOKEN) ?? []) {
        if (/^[.!?\u2026]+$/.test(t)) flush(t);
        else if (/^[;:]$/.test(t)) flush(t);
        else if (t.includes('-') && !this.look(t.toLowerCase())) ws.push(...t.split('-'));
        else ws.push(t);
      }
      flush('');
    }
    return out;
  }
  private phrases(ws: string[]): string[] {
    const out: string[] = [];
    for (let i = 0; i < ws.length; i++) {
      let hit = false;
      if (/^(more|less|fewer)$/i.test(ws[i]) && ws[i + 1] === 'than' && (/^\d/.test(ws[i + 2] ?? '') || (ws[i + 2] ?? '').toLowerCase() in NUMS)) { i++; continue; }
      for (const n of [4, 3, 2]) {
        if (i + n > ws.length) continue;
        const p = PHRASES[ws.slice(i, i + n).join(' ').toLowerCase()];
        if (p !== undefined) { const [w, f] = p.split(':'); out.push(f === 'G' ? 'searching' : f === 'D' ? 'searched' : w === 'look-for' ? 'search' : w === 'look-after' ? 'guard' : w); i += n - 1; hit = true; break; }
      }
      if (!hit) out.push(ws[i]);
    }
    return out;
  }
}

// ---------- the parser ----------
const FIN = 'VX';
const blank = (): Clause => ({ obl: [], ends: [], adv: [], loose: [] });
const isTime = (np?: NP) => !!np && !np.wh && (!!np.time || (!!np.lex?.stem && /(pe|mo)$/.test(np.lex.stem) && np.lex.stem !== 'mape' && np.lex.stem !== 'pomo' && np.lex.stem !== 'nemape' && np.lex.stem !== 'yimape' && np.lex.stem !== 'namape' && np.lex.stem !== 'rope' && np.lex.stem !== 'wipape' && np.lex.stem !== 'wupe' && np.lex.stem !== 'wowupe' && np.lex.stem !== 'rawipe' && np.lex.stem !== 'wipe' && np.lex.stem !== 'pope'));

class Parser {
  i = 0;
  private gapped = false;
  private aux = false; // "What is the cat doing?": the -ing word belongs to "is"
  /** The subject of a question, which stands behind its helper verb. */
  private asked(): NP { const x = this.k[this.i]; this.aux = x.x.base === 'be' || x.x.base === 'have'; this.k.splice(this.i, 1); const np = this.np(true); this.k.splice(this.i, 0, x); this.aux = false; return np; }
  private inf() { return this.t === 'T' && (this.at(1) === 'B' || this.ww(1) === 'be' || (this.at(1) === 'Z' && (this.at(2) === 'B' || this.ww(2) === 'be'))); }
  private front = false; // "For my thesis I ...": the I starts the sentence
  private told = false; // after "told the man", that belongs to the verb
  private k: Tok[];
  private end: string;
  private not: boolean; // a "not" that came before the subject
  constructor(k: Tok[], end: string, not = false) { this.k = k; this.end = end; this.not = not; }
  /** The same question, asked again after the parser has moved on. */
  private is(tag: string) { return this.t === tag; }
  private get t(): string { return this.k[this.i]?.t ?? '$'; }
  private get w() { return this.k[this.i]?.w ?? ''; }
  private at(n: number): string { return this.k[this.i + n]?.t ?? '$'; }
  private ww(n: number) { return this.k[this.i + n]?.w ?? ''; }
  private lex(k: Tok): Lex { return k.x.loan ? { loan: k.x.loan, w: k.raw } : { stem: k.x.stem, w: k.x.base ?? k.w }; }

  sentence(): Clause[] {
    const out: Clause[] = []; let guard = 0;
    while (this.i < this.k.length && guard++ < 400) {
      const at = this.i;
      if (this.t === ',') { this.i++; continue; }
      const c = this.clause(out.length === 0, out[out.length - 1]);
      if (c.blink && !c.verb && !c.q && !c.pred && !c.subj && out.length) { const p = out[out.length - 1]; p.blink = true; if (p.imp) p.soft = true; if (this.i === at) this.i++; continue; }
      if (c.verb || c.q || c.pred || c.subj || c.obj || c.obl.length || c.loose.length || c.interj || c.adv.length || c.ev || c.blink) out.push(c);
      if (this.i === at) this.i++;
    }
    return out;
  }

  /** Is there a noun phrase here with a finite verb straight after it? Then a new clause begins. */
  private clauseAhead(): boolean {
    let j = this.i, seen = false; if (this.gapped && TODAY.has(this.w)) return false;
    for (; j < this.k.length; j++) {
      const t = this.k[j].t;
      if (t === 'P') { seen = true; continue; }
      if ('DNQMKA'.includes(t) || (t === 'O' && !seen)) { if (t !== 'A' && t !== 'D') seen = true; continue; }
      if (t === 'E' || t === 'G') { if (!seen) continue; break; }
      if (t === 'R' && seen && this.k[j].w === 'of') { seen = false; continue; }
      break;
    }
    return seen && j < this.k.length && FIN.includes(this.k[j].t);
  }

  clause(first: boolean, before?: Clause, gap?: 'subj' | 'obj' | 'any'): Clause {
    const c = blank();
    if (this.t === 'C') { c.join = this.w === 'but' ? 'but' : this.w === 'or' || this.w === 'nor' ? 'or' : 'and'; this.i++; }
    // ---- before the subject
    for (let g = 0; g < 60; g++) {
      if (this.t === 'I') {
        if (this.w === 'letus') { c.subj = { pro: 'wemi', mods: [], gen: [], src: "let's" }; c.soft = true; this.i++; break; }
        if (this.w === 'please') { c.blink = true; } else (c.interj ??= []).push(INTJ[this.w] ?? 'oh');
        this.i++; if (this.is(',')) this.i++; continue;
      }
      if (this.t === ',') { this.i++; continue; }
      if (this.t === 'S' && !gap) { const w = this.w; this.i++; if (w === 'that') continue; this.sub(c, w); continue; }
      if (this.t === 'R' && !gap) { this.front = true; this.pp(c); this.front = false; continue; }
      if (this.t === 'A') { if (VERY.has(this.w) && 'QA'.includes(this.at(1)) && this.w !== 'so') break; this.adverb(c); continue; }
      if (this.t === 'W' && !gap) { this.question(c); break; }
      break;
    }
    // "It" with nothing behind it
    const save = this.i;
    if (!c.subj && gap !== 'subj') {
      if (this.t === 'T' || (this.t === 'G' && !this.lone())) {
        // To V / V-ing at the front: a purpose, something done alongside, or the subject itself
        const to = this.t === 'T'; if (to) this.i++;
        const v = blank(); this.verb(v, true); this.after(v, true);
        if (to && this.k[this.i - 1].w === 'be' && (this.is(',') || this.is('C') || this.i >= this.k.length)) return Object.assign(c, v, { obl: v.obl, adv: v.adv, ends: v.ends, place: undefined, verb: { stem: 'po', w: 'be' }, box: true }); // to be or not to be
        if (this.is(',')) { this.i++; c.obl.push({ c: to ? 'nen' : 'pen', clause: v }); if ('PDNQM'.includes(this.t)) c.subj = this.np(true); }
        else if (FIN.includes(this.t)) c.subj = { box: v, mods: [], gen: [], src: 'that' };
        else { return Object.assign(c, v, { obl: [...c.obl, ...v.obl], adv: [...c.adv, ...v.adv], ends: v.ends, box: true }); }
      } else if (FIN.includes(this.t) && !c.wh && 'POD'.includes(this.at(1)) && this.t === 'X' && this.end.includes('?')) {
        // Is the cat asleep? Did you see it?
        c.subj = this.asked();
      } else if (this.t === 'X' && this.end.includes('?') && 'NQM'.includes(this.at(1))) {
        c.subj = this.asked();
      } else if ('PODNQMEG'.includes(this.t) && this.t !== '$') {
        const np = this.np(true);
        while (isTime(np) && !np.and && 'PD'.includes(this.t) && !FIN.includes(this.t)) { c.obl.push({ np: { ...np }, c: 'pen' }); np.mods = []; np.gen = []; const n2 = this.np(true); Object.assign(np, { lex: undefined, pro: undefined, box: undefined, time: undefined, count: undefined, dem: undefined, poss: undefined, rel: undefined, and: undefined, num: undefined, plural: undefined, some: undefined, wh: undefined }, n2); if (!isTime(np)) break; }
        c.subj = np;
        if (this.t === ',' && first && !np.and) { // "Winter, ..." or a short list: only keep the comma if a verb follows
          let j = 1; while (this.k[this.i + j] && this.k[this.i + j].t !== ',') j++;
          if (this.k[this.i + j]?.t === ',' && FIN.includes(this.k[this.i + j + 1]?.t ?? '$')) { this.i++; c.loose.push(this.np(false)); if (this.t === ',') this.i++; }
        }
      } else if (this.t === 'W' && gap) this.i++;
    }
    while (this.t === 'A') this.adverb(c);
    // ---- the verb
    const had = this.i;
    if ('VXBZGE'.includes(this.t)) {
      const imp = !c.subj && !gap && !c.join && !c.wh && (this.t === 'B' || this.w === 'be' || (this.w === 'never' && 'BV'.includes(this.at(1))) || (this.w === 'do' && this.ww(1) === 'not') || (this.t === 'V' && !this.k[this.i].x.past && !this.k[this.i].x.third)) || (!c.subj && !gap && !!c.join && !!before?.imp && 'BV'.includes(this.t));
      this.verb(c, false); if (imp) c.imp = true;
      this.after(c, !!gap);
    } else if (this.i === save && !c.subj) {
      // nothing we can use: pass the word on
      if (this.t !== '$' && !'CS'.includes(this.t)) { const k = this.k[this.i++]; if (k.x.stem || k.x.loan) c.loose.push({ lex: this.lex(k), mods: [], gen: [], src: k.raw }); }
    } else this.after(c, !!gap, true);
    void had;
    if (gap === 'any' && c.subj && c.verb && !c.obj && !c.passive) c.gap = 'obj';
    this.settle(c, before);
    return c;
  }
  private lone() { return 'N'.includes(this.at(1)) && !FIN.includes(this.at(2)) && this.at(2) !== 'D' && this.at(1) !== 'D'; }

  private sub(c: Clause, w: string) {
    const kind = SUBS[w] ?? 'pen';
    const s = this.clause(false); if (this.t === ',') this.i++;
    if (w === 'if' || w === 'unless') { if (w === 'unless') s.neg = !s.neg; c.obl.push({ c: 'yir', clause: s }); }
    else c.obl.push({ c: kind.replace('!', ''), clause: s });
  }

  /** A question inside a sentence: "asked where the bird was" */
  private embedded(): Clause {
    const v = blank(); this.question(v);
    if (!v.subj && 'PODNQM'.includes(this.t) && this.t !== '$') v.subj = this.np(true);
    while (this.t === 'A') this.adverb(v);
    if ('VXBZGE'.includes(this.t)) this.verb(v, false);
    this.after(v, true); this.settle(v); return v;
  }
  private question(c: Clause) {
    const w = this.w; this.i++; c.wh = true; if (this.w === 'else') this.i++;
    if (w === 'how' && this.t === 'Q') { // how big, how many cats
      const q = this.k[this.i];
      if (q.x.base === 'many' || q.w === 'many' || q.w === 'much') { this.i++; const np = this.is('N') || this.t === 'Q' ? this.np(false) : { mods: [], gen: [], src: '' } as NP; np.wh = 'which'; np.plural = false; (np as NP & { howmany?: boolean }).howmany = true; if (!np.lex) np.wh = 'what'; this.wh(c, np); return; }
      this.i++; c.q = { kind: 'q', lex: this.lex(q), deg: 'how' };
      if (this.is('X')) { this.auxQ(c); } return;
    }
    if (w === 'how' || w === 'why' || w === 'when' || w === 'where') {
      if (this.t === 'T') { this.i++; const v = blank(); this.verb(v, true); this.after(v, false); Object.assign(c, v); c.wh = true; }
      c.obl.push({ c: '', word: WH[w] });
      if (this.t === 'X') this.auxQ(c);
      return;
    }
    let np: NP = { wh: w.startsWith('who') ? 'who' : 'what', mods: [], gen: [], src: w };
    if (w === 'whose' && 'NQ'.includes(this.t)) { const h = this.np(false); h.poss = np; np = h; }
    else if ((w === 'what' || w === 'which') && 'NQ'.includes(this.t)) { const h = this.np(false); h.wh = 'which'; np = h; }
    this.wh(c, np);
  }
  /** "the longest", with no noun behind it: that is a quality */
  private most(n: number) { if (this.at(n) !== 'D' || this.ww(n) !== 'the') return false; let j = n + 1, deg = false; while ('QA'.includes(this.at(j)) && this.at(j) !== '$') { deg ||= this.k[this.i + j].x.deg === 'most'; j++; } return deg && !'NMGE'.includes(this.at(j)); }
  private wh(c: Clause, np: NP) {
    if (this.t === 'V' || (this.t === 'X' && this.most(1)) || (this.t === 'X' && !'POD'.includes(this.at(1)) && !(this.at(1) === 'N' && this.k[this.i].x.base === 'do'))) { c.subj = np; return; }
    if (this.t === 'X') { // What did the cat eat? What is this?
      const be = this.k[this.i].x.base === 'be'; c.subj = this.asked();
      if (be && !'BGEV'.includes(this.at(1))) c.pred = np; else if (isTime({ ...np, wh: undefined })) c.obl.push({ np, c: 'pen' }); else c.obj = np; return;
    }
    c.obj = np; if ('PDNQ'.includes(this.t)) c.subj = this.np(true);
  }
  private auxQ(c: Clause) {
    if ('PODNQM'.includes(this.at(1))) c.subj = this.asked();
  }

  // ---- the verb and its helpers
  private verb(c: Clause, bare: boolean) {
    let be = false, have = false, last = '', past = false; if (this.not) { c.neg = !c.neg; this.not = false; }
    for (let g = 0; g < 30; g++) {
      const k = this.k[this.i]; if (!k) break;
      if (k.t === 'Z') { if (k.w === 'never') c.ends.push('mur'); if (k.w === 'notyet') c.ends.push('por'); c.neg = !c.neg; this.i++; continue; }
      if (k.t === 'A') { if ((be && VERY.has(k.w)) || (be && k.w === 'too' && 'QA'.includes(this.at(1)))) break; this.adverb(c); continue; }
      if (k.t !== 'X') break;
      if (k.x.base === 'be' && last && this.k[this.i - 1].x.base === 'do') break; // the thing I did was ...
      const w = k.w; this.i++; last = w;
      if (w === 'goingto' || w === 'aboutto') { c.ends.push('yar'); be = false; continue; }
      if (w === 'ableto') { c.ends.push('nor'); be = false; continue; }
      if (w in MODAL) { const m = MODAL[w]; if (m === '?') { if (this.end.includes('?')) c.ends.push('nor'); else c.ev = 'i'; } else { c.ends.push(m); if (w === 'usedto' || w === 'hadto') c.ends.push('mor'); if (w === 'could') past = false; } be = have = false; continue; }
      if (k.x.base === 'be') { be = true; if (k.x.past) past = true; if (w === 'been' && have) { /* have been */ } continue; }
      if (k.x.base === 'have') { have = true; if (k.x.past) past = true; if (c.ends.includes('wor')) c.ev = 'e', c.ends.splice(c.ends.indexOf('wor'), 1); continue; }
      if (k.x.base === 'do') { if (k.x.past) past = true; continue; }
    }
    const k = this.k[this.i];
    if (have && !be && !(k && 'EV'.includes(k.t))) { // plain "have": to hold
      c.verb = { stem: 'no', w: 'have' }; if (past) c.ends.push('mor'); return;
    }
    if (last && !be && !have && this.k[this.i - 1]?.x.base === 'do' && !(k && 'BVGE'.includes(k.t))) { c.verb = { stem: 'me', w: 'do' }; if (past) c.ends.push('mor'); return; }
    if (be && !have && k?.t === 'E') { // "is closed", "was broken": how it is, unless somebody is said to do it
      const q = k.c.find((x) => x.t === 'Q'); let j = 1; while (this.at(j) !== '$' && this.at(j) !== ',' && this.ww(j) !== 'by') j++;
      if (q && this.ww(j) !== 'by') { k.t = 'Q'; k.x = q; }
    }
    if (k && 'VBGE'.includes(k.t) && !(be && k.t === 'B') && !(be && k.t === 'V' && !k.x.past)) {
      if (be && k.t === 'G' && c.subj?.box) { this.i++; const v = blank(); v.verb = this.lex(k); this.after(v, true); c.pred = { box: v, mods: [], gen: [], src: 'to' }; return; }
      this.i++; c.verb = this.lex(k);
      if (k.t === 'G') { if (be) c.ends.push('ror'); if (past) c.ends.push('mor'); }
      else if (be && !have && k.t === 'E' && k.x.base === 'go') c.ends.push(past ? 'mor' : 'yor'); // is gone: has left
      else if (be && (k.t === 'E' || k.t === 'V')) { c.passive = true; c.ends.push(have ? (past ? 'mor' : 'yor') : past ? 'mor' : ''); }
      else if (have) c.ends.push(past ? 'mor' : 'yor');
      else if (k.x.past || past) c.ends.push('mor');
      c.ends = c.ends.filter(Boolean);
      this.control(c, k); return;
    }
    if (be || last) { c.place = true; if (have) c.ends.push('yor'); else if (past) c.ends.push('mor'); this.copula(c); }
    void bare;
  }
  /** want to sleep, stop eating, make her laugh: one verb with an ending in Nya */
  private control(c: Clause, k: Tok) {
    const b = k.x.base ?? k.w;
    if (/^(stay|remain)$/.test(b) && !c.ends.includes('por')) c.ends = ['por', ...c.ends]; // to go on being there
    if (b === 'feed') c.ends = ['mar', ...c.ends]; // to make someone eat
    if (b === 'help' && !c.passive && (this.t === 'B' || (this.t === 'T' && this.at(1) === 'B'))) { if (this.t === 'T') this.i++; const v = this.k[this.i++]; c.ends = [HELP, ...c.ends]; c.verb = this.lex(v); return; }
    if (b in CONTROL && !c.passive && !(b === 'need' && c.neg)) { // "need not" is no order to stay away
      const e = CONTROL[b];
      const inf = this.t === 'T' && this.at(1) === 'B', ing = this.t === 'G' && /^(start|begin|stop|quit|keep|continue|finish|try)$/.test(b);
      if (inf || ing) {
        if (b === 'stop' && inf) return;
        if (inf) this.i++; const v = this.k[this.i++];
        c.ends = [e, ...c.ends]; c.verb = this.lex(v); this.control(c, v); return;
      }
    }
    if (LINKV.has(b) && this.inf() && this.at(1) !== 'Z') { this.i++; const v = this.k[this.i++]; if (b === 'seem' || b === 'appear') { c.ev = 'e'; if (v.w === 'be') { c.verb = undefined; if (this.is('G')) { c.verb = this.lex(this.k[this.i++]); c.ends.push('ror'); } else { c.place = true; this.copula(c); } } else { c.verb = this.lex(v); this.control(c, v); } } else this.i -= 2; }
    if (b === 'happen' && this.t === 'T' && this.at(1) === 'B') { this.i++; const v = this.k[this.i++]; c.accident = true; c.verb = this.lex(v); }
  }

  private copula(c: Clause) {
    while (this.t === 'Z' || (this.t === 'A' && !(VERY.has(this.w) || this.w === 'too') )) { if (this.t === 'Z') { c.neg = !c.neg; this.i++; } else this.adverb(c); }
    if (c.pred || c.q) return;
    if (this.most(0)) this.i++;
    if (this.quality()) { c.q = this.mod(); c.place = false; if (this.w === 'enough') { this.i++; c.adv.push({ stem: 'yumu', w: 'enough' }); } this.than(c); while (this.t === 'C' && this.at(1) === 'Q' && this.at(2) !== 'N') { (c.q as Mod & { or?: boolean }).or = this.w === 'or'; this.i++; const m = this.mod(); c.next = undefined; (c.q as Mod & { also?: Mod[] }).also = [...((c.q as Mod & { also?: Mod[] }).also ?? []), m]; } return; }
    if (this.t === 'R' || this.t === '$' || this.t === ',') return; // where it is: "to stay"
    if (this.t === 'A' && !'QM'.includes(this.at(1))) return;
    if (this.t === 'T') { this.i++; const v = blank(); this.verb(v, true); this.after(v, false); c.pred = { box: v, mods: [], gen: [], src: 'to' }; c.place = false; return; }
    if (this.t === 'S' || this.t === 'W') { const w = this.w; if (w === 'that') { this.i++; c.pred = { box: this.clause(false), mods: [], gen: [], src: 'that' }; c.place = false; return; } if (this.w in WH) { c.pred = { box: this.embedded(), mods: [], gen: [], src: 'what' }; c.place = false; } return; }
    if ('DNPOMEGQA'.includes(this.t)) {
      const ex = c.subj && c.subj.src === 'there';
      const np = this.np(false); if (ex) { c.subj = np; if (this.is('G')) { const g = this.k[this.i++]; c.verb = this.lex(g); c.ends.push('ror'); c.place = false; this.control(c, g); } return; }
      c.pred = np; c.place = false;
    }
  }
  private quality() { let j = 0; while (this.at(j) === 'A' && j < 3) j++; if (this.at(j) !== 'Q') return false; let q = j + 1; while ('QCA'.includes(this.at(q)) && q < 6) q++; return TODAY.has(this.ww(q)) || (this.at(q) !== 'N' && this.at(q) !== 'M'); }
  private mod(): Mod {
    let very = false, too = false, deg: Mod['deg'];
    while (this.t === 'A') { if (this.w === 'too') too = true; else if (this.k[this.i].x.deg) deg = this.k[this.i].x.deg; else very = true; this.i++; }
    const k = this.k[this.i++];
    if (this.t === 'Q' && k.x.deg && (k.w === 'more' || k.w === 'most' || k.w === 'less' || k.w === 'least')) { const n = this.mod(); n.deg = k.x.deg; return n; }
    return k.x.ord && k.x.num ? { kind: 'num', num: k.x.num } : { kind: 'q', lex: this.lex(k), very, too, deg: k.x.deg ?? deg };
  }
  private than(c: Clause) { if (this.t === 'R' && this.w === 'than') { this.i++; c.than = this.clauseAhead() ? { box: this.clause(false), mods: [], gen: [], src: 'that' } : this.np(false); } else if (this.t === 'R' && this.w === 'as' && c.q) { this.i++; c.obl.push({ np: this.np(false), c: 'yen' }); } }

  // ---- everything after the verb
  private after(c: Clause, inner: boolean, noVerb = false) {
    const b = c.verb?.w ?? ''; if (this.w === 'neither') this.adverb(c);
    if (!noVerb && c.verb && !c.passive) {
      if (LINKV.has(b) && this.quality()) { c.ev ??= 'e'; c.verb = undefined; c.q = this.mod(); this.than(c); }
      else if (BECOME.has(b) && this.quality()) { c.verb = undefined; c.q = this.mod(); c.ends.unshift('per'); this.than(c); }
      else if ((b === 'feel' || b === 'stay' || b === 'remain') && this.quality()) { const m = this.mod(); c.adv.push({ stem: m.lex?.stem ?? '', w: m.lex?.w ?? '' }); }
      else if ((this.t === 'S' && /^(that|if|whether)$/.test(this.w)) || ('PDNQM'.includes(this.t) && CLAUSAL.has(b) && this.clauseAhead())) {
        const open = /^(if|whether)$/.test(this.w); if (this.t === 'S') this.i++;
        const s = this.clause(false);
        // "I think", "I heard", "they say", "it seems": Nya puts these in the last word
        const who = c.subj?.pro;
        if (who === 'mi' && MINDV.has(b) && !c.neg && !c.ends.includes('mor')) { this.hoist(c, s, 'i'); return; }
        if ((who === 'mi' && b === 'hear') || ((who === 'ramimun' || c.subj?.lex?.stem === 'pumau') && b === 'say')) { this.hoist(c, s, 'o'); return; }
        if (LINKV.has(b) && c.subj?.pro === 'it') { this.hoist(c, s, 'e'); return; }
        c.obj = { box: s, quote: SAY.has(b) && !open, mods: [], gen: [], src: 'that' };
      } else if (this.t === 'W' || (this.t === 'S' && /^(where|when|how|why)$/.test(this.w) && (CLAUSAL.has(b) || b === 'ask' || b === 'wonder'))) {
        c.obj = { box: this.embedded(), mods: [], gen: [], src: 'what' };
      } else if (this.inf() && COMPL.has(b)) {
        this.i++; const v = blank(); this.verb(v, true); this.after(v, true); c.obj = { box: v, mods: [], gen: [], src: 'to' };
      } else if (this.t === 'G' && !this.lone() && !/^(go|come|sit|stand)$/.test(b)) {
        const v = blank(); this.verb(v, true); this.after(v, true); c.obj = { box: v, mods: [], gen: [], src: 'to' };
      } else if (this.most(0) && this.at(1) === 'Q') {
        this.i++; const k = this.k[this.i++]; if (k.x.stem) c.adv.push({ stem: k.x.stem, w: k.x.base ?? k.w, more: true, most: true });
      } else if (this.t === 'Q' && this.k[this.i].x.deg && !'NQ'.includes(this.at(1))) {
        const k = this.k[this.i++]; if (k.x.stem) c.adv.push({ stem: k.x.stem, w: k.x.base ?? k.w, more: true });
      } else if ('ODNQMPEGA'.includes(this.t) && !(this.t === 'A')) {
        this.told = /^(tell|show|teach|ask|promise)$/.test(b); const np = this.np(false); this.told = false;
        if (np.lex?.stem === 'nepo' && MOTION.has(b)) c.obl.push({ np, c: 'ron' });
        else if (isTime(np) && !/^(spend|waste|take|need|have|like|love|enjoy|hate|want|remember|forget|miss|lose|save|see|watch)$/.test(b)) c.obl.push({ np, c: 'pen' });
        else if (CAUSE.has(b) && this.t === 'B') { const v = this.k[this.i++]; c.obj = np; c.verb = this.lex(v); c.ends.unshift('mar'); const agent = c.subj; const inner2 = blank(); inner2.verb = c.verb; this.after(inner2, true); if (inner2.obj) { c.obl.push({ np, c: 'nen' }); c.obj = inner2.obj; } c.obl.push(...inner2.obl); c.subj = agent; }
        else if (/^(make|turn|paint)$/.test(b) && this.quality()) { c.obj = np; c.verb = undefined; c.q = this.mod(); c.ends.unshift('mar'); }
        else if (/^(tell|ask|order|remind)$/.test(b) && this.inf()) { this.i++; const v = blank(); this.verb(v, true); this.after(v, true); v.imp = true; v.soft = b === 'ask'; c.obl.push({ np, c: 'nen' }); c.obj = { box: v, quote: true, mods: [], gen: [], src: 'to' }; }
        else if ((this.inf() && /^(want|allow|expect|need|like|teach|help|invite|let)$/.test(b))) { this.i++; const v = blank(); this.verb(v, true); this.after(v, true); v.subj = np; c.obj = { box: v, mods: [], gen: [], src: 'to' }; }
        else if (PERCEIVE.has(b) && 'BG'.includes(this.t)) { const v = blank(); this.verb(v, true); this.after(v, true); v.subj = np; c.obj = { box: v, mods: [], gen: [], src: 'that' }; }
        else if (DITRANS.has(b) && (('ODNQMP'.includes(this.t) && this.t !== '$') || ((this.t === 'S' || this.t === 'A') && (this.w === 'that' || this.w in WH)) || this.t === 'W') && !(/^(when|where|why|how|while)$/.test(this.w) && !/^(tell|ask|show|teach)$/.test(b))) {
          c.obl.push({ np, c: 'nen' });
          if ((this.t === 'S' || this.t === 'W') && this.w !== 'that') { c.obj = { box: this.embedded(), quote: true, mods: [], gen: [], src: 'what' }; } else if (this.t === 'S') { this.i++; c.obj = { box: this.clause(false), quote: true, mods: [], gen: [], src: 'that' }; } else { const o = this.np(false); if (isTime(o) && !(o.lex?.stem === 'pe' && !o.mods.length)) { c.obl.pop(); c.obj = np; c.obl.push({ np: o, c: 'pen' }); } else c.obj = o; }
        } else if (/^(tell|ask|answer)$/.test(b) && (np.pro ? np.pro !== 'it' : /mau$/.test(np.lex?.stem ?? '')) && '$,CRAS'.includes(this.t)) { c.obl.push({ np, c: 'nen' });
        } else { c.obj = np; if (/^(turn|make|call|name|label|consider|paint)$/.test(b) && 'DN'.includes(this.t) && !this.clauseAhead()) { const o = this.np(false); c.obl.push({ np: o, c: isTime(o) ? 'pen' : 'rin' }); } }
      }
    } else if (c.passive) { if ('DNQM'.includes(this.t) && this.t !== '$' && !this.clauseAhead()) { const np = this.np(false); if (isTime(np)) c.obl.push({ np, c: 'pen' }); else c.obl.push({ np, c: 'rin' }); } }
    // adverbs, phrases, more clauses
    for (let g = 0; g < 80; g++) {
      const t = this.t;
      if (t === 'A') { this.adverb(c); continue; }
      if (t === 'Q' && c.verb && this.w === 'more' && this.ww(1) === 'than') { const k = this.k[this.i++]; if (k.x.stem) c.adv.push({ stem: k.x.stem, w: k.x.base ?? k.w, more: true }); continue; }
      if (t === 'R') { this.pp(c); continue; }
      if (t === 'I' && this.w === 'please') { c.blink = true; this.i++; continue; }
      if (t === 'M' && isNaN(NaN) && 'N$,'.includes(this.at(1))) { const np = this.np(false); if (isTime(np)) { c.obl.push({ np, c: 'pen' }); continue; } c.loose.push(np); continue; }
      if (t === 'T' && this.at(1) === 'B') { this.i++; const v = blank(); this.verb(v, true); this.after(v, true); if (c.q && !c.q.too && c.subj?.pro === 'it' && !c.verb) { c.subj = { box: v, mods: [], gen: [], src: 'to' }; } else c.obl.push({ c: 'nen', clause: v }); continue; }
      if (t === 'S' && !(this.w === 'that')) { const w = this.w; this.i++; this.sub(c, w); continue; }
      if (t === 'S' && this.w === 'that' && c.q) { this.i++; const s = this.clause(false); if (c.subj?.pro === 'it') c.subj = { box: s, mods: [], gen: [], src: 'that' }; else c.obl.push({ c: 'ran', clause: s }); continue; }
      if (('ND'.includes(t) && (!this.clauseAhead() || TODAY.has(this.w))) || (t === 'Q' && /^(previous|next)$/.test(this.w) && LOOSE_TIME.has(this.ww(1)))) { const at = this.i; const np = this.np(false); if (isTime(np)) { c.obl.push({ np, c: 'pen' }); continue; } this.i = at; break; }
      if (t === ',' && this.at(1) === 'T' && this.at(2) === 'B' && !inner) { this.i++; continue; }
      if (inner && t === ',') break;
      if (t === ',' && this.at(1) === 'G') { this.i++; const v = blank(); this.verb(v, true); this.after(v, true); c.obl.push({ c: 'pen', clause: v }); continue; }
      if (t === ',' && 'RA'.includes(this.at(1)) && !this.k.slice(this.i + 1).some((k) => FIN.includes(k.t))) { this.i++; continue; }
      break;
    }
    // ... and did something else as well
    if (this.t === 'C' && (c.verb || c.q || c.pred) && this.w !== 'but') {
      let j = 1; while (this.at(j) === 'A') j++;
      const n = this.at(j);
      if ('VBGE'.includes(n) || (n === 'X')) {
        const or = this.w === 'or'; this.i++; const v = blank(); v.join = or ? 'or' : 'and'; while (this.is('A')) this.adverb(v); this.verb(v, true);
        if (!v.ends.length && 'BGE'.includes(n)) v.ends = c.ends.filter((e) => /^(ror|mor|yor|yar|nor|wor|ner|mur)$/.test(e)); if (n === 'E' && c.passive) v.passive = true;
        this.after(v, inner); c.next = v;
      }
    }
  }
  private hoist(c: Clause, s: Clause, ev: 'o' | 'e' | 'i') { const o = c.obl, a = c.adv, i = c.interj, j = c.join; Object.assign(c, { subj: undefined, obj: undefined, verb: undefined, ends: [], neg: undefined }, s); c.ev = s.ev ?? ev; c.obl = [...o, ...s.obl]; c.adv = [...a, ...s.adv]; c.interj = i ?? s.interj; c.join = j; }

  private pp(c: Clause) {
    const w = this.w; this.i++;
    if (w in SUBS && w !== 'now' && this.clauseAhead()) { this.sub(c, w); return; }
    if (w === 'asfor') { const np = this.np(true); c.loose.push(np); c.topic = true; if (this.t === ',') this.i++; return; }
    if (w === 'by' && SELF.has(this.w)) { this.i++; c.adv.push({ stem: 'niwemi', w: 'alone' }); return; }
    const kind = w === 'owing' ? 'ran' : w === 'according' ? 'ran' : w === 'fullof' ? 'wen' : w === 'madeof' ? 'man' : w === 'of' && c.q ? 'ran' : CASES[w] ?? 'pon';
    if (w === 'fullof' && c.place) { c.q = { kind: 'q', lex: { stem: 'woyu', w: 'full' } }; c.place = false; }
    if (w === 'according') c.ev = 'o';
    if (this.t === 'G' && !this.lone()) { const v = blank(); this.verb(v, true); this.after(v, true); c.obl.push({ c: kind === 'yun' ? 'pen' : kind, clause: v }); if (this.is(',')) this.i++; return; }
    if (this.t === 'W') { const q = this.w; this.i++; let np: NP = { wh: /^who/.test(q) ? 'who' : 'what', mods: [], gen: [], src: q }; if ('NQ'.includes(this.t)) { np = this.np(false); np.wh = 'which'; } c.obl.push({ np, c: kind }); c.wh = true; return; }
    if (!'DNOQMPEAGR'.includes(this.t) || this.t === '$') { // a preposition with nothing after it: "the cat I looked at", "come in"
      const e = kind.split(' ')[0]; if (/^(up|down|out|off|in|over|through|around|on|by)$/.test(w) && !(c.wh && !/^(up|down|out|off)$/.test(w)) && !this.gapped) c.adv.push({ stem: ({ up: 'ya', down: 'niya', out: 'ra', off: 'ra', in: 'yu', over: 'ya', through: 're', around: 'peme', on: 'rero', by: 'yopo' } as Record<string, string>)[w], w }); void e; return;
    }
    if (this.t === 'R') { this.pp(c); return; }
    if (w === 'up' || w === 'down') { c.adv.push({ stem: w === 'up' ? 'ya' : 'niya', w }); c.obl.push({ np: this.np(false), c: 'ren' }); return; }
    const np = this.np(false);
    const time = isTime(np) && /^(in|on|at|for|over|by|within|during|of)$/.test(w);
    if (c.passive && w === 'by' && !time && !np.lex?.stem?.endsWith('ma')) { c.obl.push({ np, c: 'by' }); return; }
    c.obl.push({ np, c: time ? 'pen' : kind });
  }

  private adverb(c: Clause) {
    const k = this.k[this.i], w = k.w; this.i++;
    if (w === 'accidentally') { c.accident = true; return; }
    if (w === 'neither') { c.neg = !c.neg; return; }
    if (w === 'indoors' || w === 'outdoors') { const go = MOTION.has(c.verb?.w ?? ''), box = w === 'indoors'; c.obl.push({ np: { lex: { stem: box ? 'yu' : 'ra', w: box ? 'box' : 'outside' }, mods: [], gen: [], src: w }, c: box ? (go ? 'yun ron' : 'yun') : go ? 'ron' : 'pon' }); return; }
    if (w === 'home' && c.verb && MOTION.has(c.verb.w)) { c.obl.push({ np: { lex: { stem: 'nepo', w }, mods: [], gen: [], src: w }, c: 'ron' }); return; }
    if (w in EVADV) { c.ev = EVADV[w] as 'i'; return; }
    if (w in ENDADV) { if (w === 'just' && this.k[this.i - 2]?.x.base === 'have') return; if (w === 'just' && 'NMDR'.includes(this.t)) { c.adv.push({ stem: 'mi', w: 'only' }); return; } c.ends.push(ENDADV[w]); return; }
    if (w in HEREADV) { if (w === 'so' && this.i > 1 && this.t !== 'P' && this.t !== 'D') return; if (w === 'then' && this.k[this.i - 2]?.t === 'C') return; c.obl.push({ c: '', word: HEREADV[w] }); return; }
    if (w === 'ago') { const o = c.obl[c.obl.length - 1]; if (o?.np && isTime(o.np)) o.ago = true; else c.adv.push({ stem: 'rape', w }); return; }
    if (w === 'too') { c.adv.push({ stem: 'we', w: 'also' }); return; }
    if (w === 'alot') { c.adv.push({ stem: 'mu', w: 'much' }); return; }
    if (w === 'once' || w === 'twice') { c.obl.push({ np: { lex: { stem: 'pe', w: 'time' }, count: w === 'once' ? 1 : 2, mods: [], gen: [], src: w, time: true }, c: 'pen' }); return; }
    if (DROPADV.has(w)) return;
    if (VERY.has(w)) { if (this.t === 'A' && this.k[this.i].x.stem) { const n = this.k[this.i++]; c.adv.push({ stem: n.x.stem!, w: n.w }); } return; }
    if (k.x.stem) { c.adv.push({ stem: k.x.stem, w: k.x.base ?? w, more: k.x.deg === 'more' }); return; }
    if (k.x.loan) c.loose.push({ lex: { loan: k.x.loan, w: k.raw }, mods: [], gen: [], src: k.raw });
  }

  // ---- noun phrases. `wide`: phrases after the noun belong to it (subjects, headings)
  np(wide: boolean): NP {
    const np: NP = { mods: [], gen: [], src: '' }; const k0 = this.k[this.i];
    if (k0 && (k0.t === 'P' || k0.t === 'O')) {
      this.i++; const w = k0.w; np.src = k0.raw;
      if (SELF.has(w)) np.pro = 'self'; else if (w === 'eachother') np.pro = 'each';
      else if (w === 'there') np.src = 'there';
      else if (/^(some|any|every|no)(one|body|thing)$/.test(w)) { np.wh = undefined; np.pro = (/thing$/.test(w) ? 'mru' : 'mrumau') + (/^every/.test(w) ? '*' : /^no/.test(w) ? 'pim' : 'wun'); }
      else if (w === 'one') np.pro = 'mrumauwun';
      else if (w in DEM) np.pro = DEM[w] + (w === 'these' || w === 'those' ? 'mun' : '');
      else np.pro = PRO[w];
      if (this.t === 'W' && !wide && false) return np;
      this.post(np, wide); return this.more(np, wide);
    }
    let any = false, very = false, too = false;
    for (let g = 0; g < 40; g++) {
      const k = this.k[this.i]; if (!k) break;
      if (k.t === 'D') {
        if (any && np.lex) break; this.i++;
        const w = k.w;
        if (w in POSS) np.poss = { pro: POSS[w], mods: [], gen: [], src: k.raw };
        else if (w in DEM) np.dem = DEM[w];
        else if (w === 'some' || w === 'any') np.some = true; else if (w === 'no') np.count = 0;
        else if (w === 'every' || w === 'each' || w === 'all' || w === 'both') { np.mods.push({ kind: 'q', lex: { stem: 'womu', w: 'all' } }); if (w === 'both') np.count = 2; }
        else if (w === 'another') np.mods.push({ kind: 'q', lex: { stem: 'niwe', w: 'other' } });
        if (w === 'all' && this.t === 'R' && this.w === 'of') this.i++;
        continue;
      }
      if (k.t === 'M') {
        this.i++; let n = k.x.num ?? 0;
        while (this.t === 'M' && (/^(hundred|thousand|million|billion|dozen)s?$/.test(this.w) || (n >= 20 && n % 10 === 0 && (this.k[this.i].x.num ?? 0) < 10) || (n >= 100 && (this.k[this.i].x.num ?? 0) < n))) { const m = this.k[this.i++].x.num ?? 0; n = m >= 100 && m > n || m === 12 ? n * m : n + m; }
        if (this.t === 'C' && this.w === 'and' && this.at(1) === 'M' && n >= 100) { this.i++; n += this.k[this.i++].x.num ?? 0; }
        if (k.x.ord) { np.mods.push({ kind: 'num', num: n }); any = true; continue; }
        if (n === 1 && k.w === 'one' && this.t === 'R' && this.w === 'of') { this.i++; const of = this.np(wide); of.count = 1; of.plural = false; return of; }
        np.num = n; any = true; if (k.x.time && !'NQ'.includes(this.t)) { np.time = true; np.src = k.raw; break; } continue;
      }
      if (k.t === 'A' && !np.lex && ('QAE'.includes(this.at(1)) || this.at(1) === 'M')) { if (k.w === 'too') too = true; else if (k.x.deg) { this.i++; const m = this.mod(); m.deg = k.x.deg; np.mods.push(m); any = true; continue; } else if (VERY.has(k.w)) very = true; this.i++; continue; }
      if ('QN'.includes(k.t) && np.lex?.stem && np.num !== undefined && !np.plural && /(pe|muwire)$/.test(np.lex.stem) && (k.t === 'N' || this.at(1) === 'N')) {
        np.gen.push({ np: { ...np, mods: np.mods, gen: [] }, c: '' }); np.lex = undefined; np.num = undefined; np.mods = [];
      }
      if (k.t === 'Q') { if (np.lex) break; const m = this.mod(); m.very ||= very; m.too ||= too; very = too = false; np.mods.push(m); any = true; if (this.t === 'C' && this.at(1) === 'Q') this.i++; else if (this.t === ',' && this.at(1) === 'Q' && 'NQ,C'.includes(this.at(2))) this.i++; continue; }
      if ((k.t === 'E' || k.t === 'G') && !np.lex && ('NQEG'.includes(this.at(1)) || (any === false && k.t === 'G' && !np.lex))) {
        if ('NQEG'.includes(this.at(1))) { this.i++; np.mods.push({ kind: 'part', clause: { ...blank(), verb: this.lex(k), ends: k.t === 'E' ? ['yor'] : [], passive: k.t === 'E' } }); any = true; continue; }
      }
      if ((k.t === 'E' || k.t === 'G') && !np.lex) { this.i++; const s = k.x.stem; np.lex = s ? { stem: s, w: k.x.base ?? k.w } : this.lex(k); np.src = k.raw; any = true; break; }
      if (k.t === 'N') {
        if (np.lex && TODAY.has(k.w)) break; // the cats yesterday
        this.i++; any = true;
        const nth = np.num ?? (np.mods[np.mods.length - 1]?.kind === 'num' ? np.mods[np.mods.length - 1].num : undefined);
        if (!np.lex && k.x.ord && k.x.stem === 'moripe' && nth && nth < 32 && Number.isInteger(nth)) { // 5 December 1999: year, month, day, from the big thing to the small one
          if (this.t === 'M' && (this.k[this.i].x.num ?? 0) > 31) np.gen.push({ np: { num: this.k[this.i].x.num, mods: [], gen: [], src: this.k[this.i++].raw, time: true }, c: '' });
          np.gen.push({ np: { lex: { stem: 'moripe', w: 'month' }, mods: [{ kind: 'num', num: k.x.num }], gen: [], src: k.raw }, c: '' }); np.num = undefined; np.mods = [{ kind: 'num', num: nth }]; np.lex = { stem: 'ripe', w: 'day' }; np.src = k.raw; break;
        }
        if (np.lex) np.mods.push(np.lex.loan ? { kind: 'name', lex: np.lex } : (np as NP & { onum?: number }).onum ? { kind: 'num', num: (np as NP & { onum?: number }).onum } : { kind: 'n', lex: np.lex });
        if (k.w in POSS) { np.pro = undefined; np.poss = { pro: POSS[k.w], mods: [], gen: [], src: k.raw }; np.src = k.raw; break; }
        if (k.x.loan && np.lex?.loan) { const m = np.mods.pop()!; np.lex = { loan: m.lex!.loan + ' ' + k.x.loan, w: m.lex!.w + ' ' + k.raw }; }
        else if (/^[\u3000-\uffef]/.test(k.raw)) { np.raw = k.raw; np.lex = undefined; np.src = k.raw; break; }
        else np.lex = this.lex(k);
        np.src = k.raw; np.plural = !!k.x.pl; np.dim = !!k.x.dim;
        if (k.x.ord && k.x.num) { np.mods.push({ kind: 'num', num: k.x.num }); if (this.t === 'M' && !this.k[this.i].x.ord && (this.k[this.i].x.num ?? 0) > 31) { np.gen.push({ np: { num: this.k[this.i].x.num, mods: [], gen: [], src: this.k[this.i].raw, time: true }, c: '' }); this.i++; } else if (this.t === 'M' && !this.k[this.i].x.time) { const d = this.k[this.i++]; np.lex = { stem: 'ripe', w: 'day' }; np.mods = [...np.mods.map((m): Mod => m)]; np.gen.push({ np: { lex: { stem: 'moripe', w: 'month' }, mods: np.mods, gen: [], src: k.raw }, c: '' }); np.mods = [{ kind: 'num', num: d.x.num }]; } }
        if (k.x.loan === undefined && TITLES.has(k.w) && this.t === 'N' && this.k[this.i].x.loan) { const t = np.lex; const n = this.k[this.i++]; let nm = n.x.loan!; while (this.t === 'N' && this.k[this.i].x.loan) nm += ' ' + this.k[this.i++].x.loan; np.lex = { loan: nm, w: nm }; np.hon = true; np.mods.push({ kind: 'n', lex: t }); }
        if (this.t === 'K') { this.i++; const owner: NP = { ...np, mods: np.mods, gen: np.gen }; const r = this.np(wide); if (r.poss) { let o = r.poss; while (o.poss) o = o.poss; o.poss = owner; } else r.poss = owner; return r; }
        continue;
      }
      break;
    }
    if (!any && !np.lex && this.k[this.i] === k0) { if (k0) { this.i++; if (k0.x.stem || k0.x.loan) np.lex = this.lex(k0); np.src = k0.raw; } return np; }
    if (np.num !== undefined && np.lex && np.num >= 1 && np.num <= 3 && Number.isInteger(np.num)) { np.count = np.num; np.num = undefined; }
    if (!np.plural && isTime(np)) { const all = np.mods.findIndex((m) => m.lex?.w === 'all'); if (all >= 0 && this.k[this.i - 2]?.w === 'all') { np.mods.splice(all, 1); np.through = true; } }
    this.post(np, wide);
    return this.more(np, wide);
  }
  private post(np: NP, wide: boolean) {
    for (let g = 0; g < 20; g++) {
      if (this.t === 'R' && this.w === 'of') { this.i++; const of = this.np(false); np.gen.push({ np: of, c: '' }); continue; }
      if (this.t === 'R' && wide && this.w !== 'than' && np.src !== 'there' && 'DNOQMP'.includes(this.at(1)) && (this.at(1) as string) !== '$' && !(np.pro) && !isTime(np)) {
        // "the cat on the roof sleeps": only when a verb, or nothing, comes later
        const w = this.w; this.i++; const x = this.np(false); np.gen.push({ np: x, c: w === 'madeof' ? 'man' : isTime(x) && /^(in|on|at|for|of)$/.test(w) ? 'pen' : CASES[w] ?? 'pon' }); continue;
      }
      if (np.lex && this.t === 'P' && this.w === 'that' && 'VXA'.includes(this.at(1)) && !this.told) { this.i++; np.rel = { clause: this.rel() }; continue; }
      if (np.lex && this.w === 'whose') { this.i++; const v = blank(); v.subj = this.np(false); if ('VXBZA'.includes(this.t)) { while (this.is('A')) this.adverb(v); this.verb(v, false); this.after(v, true); } np.rel = { clause: v }; continue; }
      if ((this.t === 'W' || (this.t === 'S' && this.w === 'that' && !this.told && !!np.lex)) && (/^(who|which|that|whom|where|when)$/.test(this.w)) && !(np.pro && np.pro.length < 5)) { const w = this.w; this.i++; np.rel = { clause: this.rel() }; if (/^whe/.test(w)) np.rel.clause.gap = undefined; continue; }
      if (this.t === ',' && this.at(1) === 'W' && /^(who|which|where)$/.test(this.ww(1))) { const w = this.ww(1); this.i += 2; np.rel = { clause: this.rel() }; if (/^whe/.test(w)) np.rel.clause.gap = undefined; if (this.t === ',') this.i++; continue; }
      if (np.lex && !this.front && this.t === 'P' && this.k[this.i].w !== 'there' && 'VX'.includes(this.at(1)) && !isTime(np)) { const g1 = this.gapped; this.gapped = true; np.rel = { clause: this.clause(false, undefined, 'any') }; this.gapped = g1; continue; }
      if (np.lex && !this.aux && 'EG'.includes(this.t) && 'RAT$,DN'.includes(this.at(1)) && (wide || this.t === 'E' || this.at(1) !== 'R') && !np.rel) { const v = blank(); const g0 = this.t; this.verb(v, true); if (g0 === 'E') { v.passive = true; } this.after(v, true); if (g0 === 'E' && !v.ends.length) v.ends = ['yor']; np.rel = { clause: v }; continue; }
      break;
    }
  }
  private rel(): Clause { const g = this.gapped; this.gapped = true; const c = this.rel0(); this.gapped = g; return c; }
  private rel0(): Clause {
    if ('SW'.includes(this.t) && /^(that|who|which)$/.test(this.w)) this.i++;
    let j = 0; while (this.at(j) === 'A') j++;
    if (FIN.includes(this.at(j)) || this.at(j) === 'Z') { const c = blank(); while (this.t === 'A') this.adverb(c); this.verb(c, false); this.after(c, true); return c; }
    return this.clause(false, undefined, 'any');
  }
  private more(np: NP, wide: boolean): NP {
    // cats, dogs and birds
    for (let g = 0; g < 40; g++) {
      const comma = this.t === ',', and = this.t === 'C' && /^(and|or|&|\+)$/.test(this.w);
      if (!comma && !and) break;
      const j = comma && this.at(1) === 'C' && /^(and|or|&)$/.test(this.ww(1)) ? 2 : 1;
      if (!'DNQMPO'.includes(this.at(j)) || (this.at(j) as string) === '$') break;
      if (comma && j === 1) { // a comma only joins if the list ends in and/or
        let m = this.i + 1, ok = false; for (; m < this.k.length; m++) { const t = this.k[m].t; if (t === 'C') { ok = this.k[m].w !== 'but' && 'DNQMPO'.includes(this.k[m + 1]?.t ?? '-'); break; } if (!'DNQM,KOER'.includes(t)) break; }
        if (!ok) break;
      }
      const at = this.i; const or = this.ww(j - 1) === 'or'; this.i += j;
      if (this.clauseAhead() && !(wide && (and || !this.is('P')))) { this.i = at; break; }
      const n = this.np1(wide); (np.and ??= []).push({ np: n, or });
    }
    return np;
  }
  private inList = false;
  private np1(wide: boolean) { const more = this.more; this.more = (n: NP) => n; const n = this.np(wide); this.more = more; return n; }

  private settle(c: Clause, before?: Clause) {
    if (c.ends.includes('just')) { const past = c.ends.some((e) => e === 'mor' || e === 'yor'); c.ends = c.ends.filter((e) => e !== 'just' && !(past && (e === 'mor' || e === 'yor'))); c.ends.push(past ? 'yor' : 'pir'); }
    const at = c.obl.findIndex((o) => o.np?.pro === 'self'); // looked at itself; for himself
    if (at >= 0) { if (c.obl[at].c === 'pon') { c.obl.splice(at, 1); c.ends.unshift('mir'); } else if (c.subj?.pro !== 'mi') Object.assign(c.obl[at].np!, { pro: undefined, lex: { stem: 'rami', w: 'self' }, mods: [{ kind: 'q', lex: { stem: 'mi', w: 'own' } }] }); }
    if (c.obj?.pro === 'self') { c.obj = undefined; c.ends.unshift('mir'); }
    if (c.obj?.pro === 'each') { c.obj = undefined; c.ends.unshift('wer'); }
    if (c.subj?.pro === 'it' && c.verb && WEATHER.has(c.verb.w) && !c.obj) c.subj = undefined;
    if (c.subj?.src === 'there' && !c.subj.lex) c.subj = c.pred ?? undefined;
    if (c.verb?.w === 'go') for (const o of c.obl) if (o.word === 'mrupon') o.word = 'mruron';
    if (c.blink && c.imp) c.soft = true;
    void before;
  }
}
