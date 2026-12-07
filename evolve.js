/* =====================================================================
   Move well: evolve.js
   Thea's Evolve library (from her screenshots, Nov–Dec 2026) and her own notes.
   Badged "Evolve" or "My notes" in the app. Barbells and plates are swapped
   for dumbbells, since she trains with dumbbells, a kettlebell and bands.
   ===================================================================== */

// New exercises (existing app exercises are reused where they match, so weight history carries over)
export const EVOLVE_EX = {
  // warm-up moves
  ev_inchworm:{n:'Inchworm',q:'inchworm exercise form'},
  ev_hptoetap:{n:'High plank toe taps',q:'high plank toe taps pike exercise'},
  ev_lowlatlunge:{n:'Low lateral lunge',q:'low lateral lunge warm up'},
  ev_altrlunge:{n:'Alternating reverse lunge',q:'alternating reverse lunge bodyweight'},
  ev_slkickback:{n:'Straight leg kick back',q:'standing straight leg kickback glute',side:1},
  ev_shoulder360b:{n:'Backwards shoulder 360s',q:'backward arm circles warm up'},
  ev_shoulder360f:{n:'Forward shoulder 360s',q:'forward arm circles warm up'},
  ev_kneehug:{n:'Walking knee hugs',q:'walking knee hugs warm up'},
  ev_groinside:{n:'Side to side groin stretch',q:'side to side lateral lunge groin stretch'},
  ev_hppushback:{n:'High plank push back',q:'high plank push back to child pose'},
  ev_bandmarch:{n:'Lying banded march',q:'lying banded march glute bridge band'},
  ev_groinreach:{n:'Groin stretch reach',q:'wide stance groin stretch reach'},
  ev_windmill:{n:'Windmill alternating stretch',q:'standing windmill toe touch stretch'},
  ev_4pttr:{n:'Four point thoracic rotation',q:'quadruped thoracic rotation',side:1},
  // workout moves
  ev_planktoetap:{n:'Plank toe taps',q:'plank toe taps exercise'},
  ev_revrow:{n:'Inverted (reverse-grip) bent over row',q:'dumbbell reverse grip bent over row',w:1},
  ev_svend:{n:'Bench Svend press',q:'dumbbell svend press lying bench',w:1},
  ev_frontlat:{n:'Front into lateral raise',q:'dumbbell front to lateral raise',w:1},
  ev_rearfly:{n:'Bent over fly',q:'dumbbell bent over reverse fly',w:1},
  ev_hacksquat:{n:'Dumbbell hack squat',q:'dumbbell hack squat heels together',w:1},
  ev_bandabd:{n:'Band standing leg abduction',q:'resistance band standing hip abduction chair',side:1},
  ev_thruster:{n:'Squat into shoulder press',q:'dumbbell squat to press thruster',w:1},
  ev_dbswing:{n:'Dumbbell swing',q:'dumbbell swing form',w:1},
  ev_chestskull:{n:'Chest press to skull crusher',q:'dumbbell chest press to skull crusher',w:1},
  ev_slthrust:{n:'Single leg hip thrust',q:'dumbbell single leg hip thrust bench',w:1,side:1},
  ev_latstepin:{n:'Lateral step ins',q:'dumbbell lateral step in squat',w:1,side:1},
  ev_bridgepulse:{n:'Dumbbell bridge pulse',q:'dumbbell glute bridge pulse',w:1},
  ev_plankrow:{n:'Single arm plank row',q:'dumbbell plank row renegade single arm',w:1,side:1},
  ev_pushsitback:{n:'Push up sit back',q:'push up to child pose sit back dumbbells'},
  ev_staticlunge:{n:'Static forward lunge',q:'dumbbell static lunge',w:1,side:1},
  ev_plankrock:{n:'Forearm plank rocks',q:'forearm plank rocks forward back'},
  ev_rlungepress:{n:'Single leg reverse lunge press',q:'dumbbell reverse lunge to shoulder press single arm',w:1,side:1},
  ev_squatobl:{n:'Squat into oblique crunch',q:'squat to standing oblique crunch dumbbell',w:1},
  ev_uprow:{n:'Upright row',q:'dumbbell upright row form',w:1},
  ev_pushpress:{n:'Push press',q:'dumbbell push press form',w:1},
  ev_arnold:{n:'Seated Arnold press',q:'seated dumbbell arnold press',w:1},
  ev_seatcurl:{n:'Seated bicep curls',q:'seated dumbbell bicep curl',w:1},
  // finishers
  ev_sideplankdip:{n:'Side plank dips',q:'side plank hip dips',side:1},
  ev_plankdrag:{n:'Plank with crossbody dumbbell drag',q:'plank dumbbell pull through drag'},
  ev_revcrunchdb:{n:'Lying dumbbell reverse crunch',q:'dumbbell reverse crunch lying'},
  ev_vup:{n:'V-ups',q:'v ups exercise form'},
  ev_dbcrunch:{n:'Dumbbell crunches',q:'dumbbell weighted crunch'},
  ev_oblcrunch:{n:'Oblique crunch (dumbbell)',q:'weighted side oblique crunch',side:1},
  ev_halocrunch:{n:'Halo crunches (dumbbell)',q:'halo crunch weighted'},
  ev_kneeelbow:{n:'Plank knee to opposite elbow',q:'plank knee to opposite elbow cross body'},
  ev_revclimber:{n:'Reverse mountain climbers',q:'reverse mountain climbers'},
  ev_boat:{n:'Modified boat hold',q:'modified boat pose hold core'},
  ev_tuckraise:{n:'Knee tuck to leg raise',q:'knee tuck to leg raise lying'},
  ev_ankletap:{n:'Ankle taps',q:'lying ankle heel taps core'},
  ev_pulsesquat:{n:'Banded pulse squat',q:'banded pulse squat booty band'},
  ev_popsquat:{n:'Pop squats',q:'pop squat jump',low:'squat'},
  // anytime upper
  ev_curlalt:{n:'Alternating dumbbell curls',q:'alternating dumbbell curl',w:1},
  ev_isoincline:{n:'Isometric incline dumbbell press',q:'isometric hold incline dumbbell press',w:1},
  ev_neutralpress:{n:'Neutral-grip one-arm press',q:'single arm neutral grip dumbbell shoulder press',w:1,side:1},
  ev_pullover:{n:'Dumbbell overhead lat pull (pullover)',q:'dumbbell pullover lats',w:1},
  // hip and knee mobility (My notes)
  ev_rollitb:{n:'ITB foam roll',q:'foam roll IT band',side:1},
  ev_rollglute:{n:'Glute foam roll',q:'foam roll glutes'},
  ev_sidehipraise:{n:'Side-lying hip raise (chiro)',q:'side lying hip raise exercise',side:1},
  ev_bandsquatlong:{n:'Squat with resistance band',q:'banded squat knee'},
  ev_slrdlband:{n:'Resisted single-leg deadlift',q:'band resisted single leg deadlift',side:1},
  ev_chairhop:{n:'Single-leg chair squat and hop',q:'single leg sit to stand chair hop',side:1},
  ev_toeext:{n:'Active toe extension (not the big toe)',q:'lesser toe extension exercise'},
  ev_bigtoe:{n:'Isolated big toe extension',q:'big toe extension isolation exercise'},
  ev_towelcurl:{n:'Towel toe curls',q:'towel toe curls exercise'}
};

export const EVOLVE_GEAR = {
  ev_svend:'Dumbbell + bench', ev_revrow:'Dumbbells', ev_frontlat:'Dumbbells', ev_rearfly:'Dumbbells', ev_hacksquat:'Dumbbells',
  ev_bandabd:'Booty band + chair', ev_thruster:'Dumbbells', ev_dbswing:'One dumbbell', ev_chestskull:'Dumbbells + mat', ev_slthrust:'Dumbbell + bench',
  ev_latstepin:'Dumbbells', ev_bridgepulse:'Dumbbell + mat', ev_plankrow:'Dumbbells + mat', ev_pushsitback:'Dumbbells + mat', ev_staticlunge:'Dumbbells',
  ev_plankrock:'Mat', ev_rlungepress:'One dumbbell', ev_squatobl:'Dumbbells', ev_uprow:'Dumbbells', ev_pushpress:'Dumbbells (instead of a barbell)',
  ev_arnold:'Dumbbells + bench', ev_seatcurl:'Dumbbells + bench', ev_plankdrag:'One dumbbell + mat', ev_revcrunchdb:'One dumbbell + mat', ev_dbcrunch:'One dumbbell + mat',
  ev_oblcrunch:'One dumbbell or kettlebell (instead of a plate)', ev_halocrunch:'One dumbbell or kettlebell (instead of a plate)', ev_pulsesquat:'Booty band',
  ev_bandmarch:'Booty band + mat', ev_curlalt:'Dumbbells', ev_isoincline:'Dumbbells + bench', ev_neutralpress:'One dumbbell', ev_pullover:'One dumbbell + bench',
  ev_rollitb:'Foam roller', ev_rollglute:'Foam roller', ev_bandsquatlong:'Long band', ev_slrdlband:'Long band', ev_chairhop:'Chair or bench', ev_towelcurl:'Towel',
  ev_sidehipraise:'Mat', ev_sideplankdip:'Mat', ev_vup:'Mat', ev_boat:'Mat', ev_tuckraise:'Mat', ev_ankletap:'Mat'
};

export const EVOLVE_WORKS = {
  ev_planktoetap:[['abs','shoulders'],['quads']], ev_revrow:[['lats','traps'],['biceps','reardelts']], ev_svend:[['chest'],['shoulders','triceps']],
  ev_frontlat:[['shoulders'],['traps']], ev_rearfly:[['reardelts','traps'],[]], ev_hacksquat:[['quads','glutes'],['adductors']], ev_bandabd:[['glutes'],[]],
  ev_thruster:[['quads','shoulders'],['glutes','triceps']], ev_dbswing:[['glutes','hamstrings'],['lowerback','shoulders']], ev_chestskull:[['chest','triceps'],['shoulders']],
  ev_slthrust:[['glutes'],['hamstrings']], ev_latstepin:[['glutes','quads'],['adductors']], ev_bridgepulse:[['glutes'],['hamstrings']],
  ev_plankrow:[['lats','abs'],['biceps','shoulders']], ev_pushsitback:[['chest','triceps'],['shoulders','abs']], ev_staticlunge:[['quads','glutes'],['hamstrings']],
  ev_plankrock:[['abs'],['shoulders']], ev_rlungepress:[['quads','glutes','shoulders'],['triceps','abs']], ev_squatobl:[['quads','obliques'],['glutes']],
  ev_uprow:[['traps','shoulders'],['biceps']], ev_pushpress:[['shoulders','triceps'],['quads']], ev_arnold:[['shoulders','triceps'],[]], ev_seatcurl:[['biceps'],['forearms']],
  ev_sideplankdip:[['obliques'],['abs']], ev_plankdrag:[['abs','obliques'],['shoulders']], ev_revcrunchdb:[['abs'],[]], ev_vup:[['abs'],['obliques']],
  ev_dbcrunch:[['abs'],[]], ev_oblcrunch:[['obliques'],['abs']], ev_halocrunch:[['abs'],['shoulders']], ev_kneeelbow:[['obliques','abs'],['shoulders']],
  ev_revclimber:[['abs'],['shoulders','quads']], ev_boat:[['abs'],['obliques']], ev_tuckraise:[['abs'],[]], ev_ankletap:[['obliques'],['abs']],
  ev_pulsesquat:[['quads','glutes'],[]], ev_popsquat:[['quads','glutes'],['calves']], ev_curlalt:[['biceps'],['forearms']], ev_isoincline:[['chest','triceps'],['shoulders']],
  ev_neutralpress:[['shoulders','triceps'],['abs']], ev_pullover:[['lats','chest'],['triceps']], ev_sidehipraise:[['glutes','obliques'],[]],
  ev_bandsquatlong:[['quads','glutes'],[]], ev_slrdlband:[['hamstrings','glutes'],[]], ev_chairhop:[['quads','glutes'],['calves']], ev_bandmarch:[['glutes','abs'],[]]
};

/* ---------- Warm-ups ----------
   Evolve does each warm-up as 2 rounds. Reps become a short timed slot, with the reps shown. */
const SECS = r => /each/.test(r) ? (/\d\s*s\b/.test(r) ? +r.match(/\d+/)[0] : 25) : /\d\s*s\b/.test(r) ? +r.match(/\d+/)[0] : +r.match(/\d+/)[0] <= 5 ? 40 : 30;
const warm2 = list => [1, 2].flatMap(round => list.map(([id, r]) => ({id, secs:SECS(r), sides:/each/.test(r), note:`Round ${round} of 2 · ${/\d\s*s\b/.test(r) ? r.replace(/\bs\b/, 'seconds') : r.replace(/^(\d+)/, '$1 reps')}`})));
const E = (id, sets, reps, rest = 60, label) => ({id, sets, reps, rest, ...(label ? {label} : {})});

// Weeks 1–2
const W12 = {
  A:{title:'Glutes & Abs', coolType:'lower', gear:'Mat, bench, dumbbells and a booty band',
    warmItems:warm2([['ev_lowlatlunge','10'],['ev_altrlunge','10'],['ev_hptoetap','10'],['ev_slkickback','10 each side']]),
    ex:[E('thrust',3,'12',75,'Dumbbell hip thrust'), E('rdl',3,'12',75,'Dumbbell RDL'), E('split',3,'10 each',75,'Dumbbell static split squat'),
        E('clam',3,'12 each',45,'Resistance band lying clams'), E('ev_planktoetap',2,'12',45), E('bicycle',2,'12',45,'Bicycles')]},
  B:{title:'All Areas Upper Body', coolType:'upper', gear:'Mat, dumbbells and bench',
    warmItems:warm2([['ev_inchworm','5'],['thread','10 s each side'],['cobra','10 s'],['m_catcow','10']]),
    ex:[E('ev_revrow',3,'12',75), E('ev_svend',3,'12',60), E('ev_frontlat',3,'12',60), E('ev_rearfly',2,'12',45), E('kpushup',2,'8',45,'Kneeling push up'), E('hammer',2,'10',45,'Dumbbell hammer curls')]},
  C:{title:'Legs & Core', coolType:'lower', gear:'Mat, dumbbells, bench and a booty band',
    warmItems:warm2([['m_catcow','10'],['m_wgs','10 each side'],['ev_altrlunge','10'],['ev_windmill','10']]),
    ex:[E('ev_hacksquat',3,'12',75), E('sumo',3,'12',75,'Dumbbell sumo squat'), E('stepup',3,'8 each',75,'Dumbbell bench step ups'),
        E('ev_bandabd',3,'10 each',45), E('plank',2,'40 s',45), E('deadbug',2,'12',45,'Dead bug')]},
  D:{title:'Full Body', optional:true, coolType:'full', gear:'Mat, dumbbells and a booty band',
    warmItems:warm2([['ev_inchworm','5'],['ev_hptoetap','10'],['legswingF','10 each side'],['ev_shoulder360b','10']]),
    ex:[E('ev_thruster',3,'10',75), E('ev_dbswing',3,'12',60), E('ev_chestskull',3,'10',60), E('rdl',3,'10',75,'Dumbbell RDL'), E('bandwalk',2,'20',45,'Resistance band crab walks')]}
};
// Weeks 3–4: "a different combination of exercises to keep your body progressing"
const W34 = {
  A:{title:'Glutes & Abs', coolType:'lower', gear:'Mat, bench and dumbbells',
    warmItems:warm2([['ev_kneehug','10'],['ev_groinside','10'],['legswingF','10 each side'],['ev_inchworm','5']]),
    ex:[E('ev_slthrust',3,'8 each',75), E('sumodl',3,'12',75,'Dumbbell sumo Romanian deadlift'), E('ev_latstepin',3,'6 each',60), E('ev_bridgepulse',3,'12',45),
        E('russian',2,'12',45,'Russian twists'), E('legraise',2,'12',45,'Lying leg raises')]},
  B:{title:'All Areas Upper Body', coolType:'upper', gear:'Mat and dumbbells',
    warmItems:warm2([['ev_inchworm','5'],['ev_hppushback','10'],['bearplank','10'],['m_catcow','10']]),
    ex:[E('ev_plankrow',3,'6 each',60), E('ev_revrow',3,'12',75), E('ev_pushsitback',3,'8',60), E('ev_frontlat',3,'10',60),
        E('kickback',2,'10',45,'Dumbbell tricep kick backs'), E('curl',2,'10',45,'Dumbbell bicep curl')]},
  C:{title:'Legs & Core', coolType:'lower', gear:'Booty band, mat and dumbbells',
    warmItems:warm2([['legswingF','10 each side'],['ev_bandmarch','10'],['ev_groinreach','10'],['ev_windmill','10']]),
    ex:[E('goblet',3,'12',75,'Goblet squat'), E('pulsesumo',3,'12',60,'Dumbbell pulse sumo squat'), E('ev_staticlunge',3,'8 each',75),
        E('bandwalk',3,'10',45,'Resistance band crab walks'), E('sideplank',2,'30 s each',45), E('ev_plankrock',2,'20 s',45)]},
  D:{title:'Full Body', optional:true, coolType:'full', gear:'Mat, dumbbells, a booty band and a chair',
    warmItems:warm2([['ev_inchworm','5'],['ev_hptoetap','10'],['ev_4pttr','4 each side'],['ev_shoulder360f','10']]),
    ex:[E('ev_rlungepress',3,'6 each',75), E('ev_uprow',3,'12',60), E('ev_squatobl',3,'10 each',60), E('rdl',3,'12',75,'Dumbbell RDL'), E('ev_bandabd',2,'12 each',45)]}
};

export const EVOLVE_PROGRAMS = [{
  id:'ev_stronghome', e:'🏡', name:'Strong Home', badge:'Evolve', src:'Evolve', weeks:4, level:'Intermediate', tag:'with Krissy · 3 + 1 optional', c:'lilac',
  blurb:'Krissy’s 4-week home program from Evolve: Glutes & Abs, All Areas Upper Body and Legs & Core each week, plus an optional Full Body. The exercises change at week 3 to keep you progressing. 45–60 minutes each.',
  optionalNote:'Listen to your body: if you’re really sore and tired, skip the optional Full Body.',
  restNote:'Enjoy your rest between exercises and sets. It’s there to help your muscles recover.',
  progression:{week_1:'Learn the moves and find your weights.', week_2:'Same workouts: go a little heavier where week 1 felt easy.',
    week_3:'New series: a different combination of exercises to keep your body progressing.', week_4:'Same as week 3: build on last week’s weights.',
    after_cycle:'Start again, or pick your next program.'},
  days:W12,
  weeksData:{1:{phase:'Learn', days:W12}, 2:{phase:'Build', days:W12}, 3:{phase:'New series', days:W34}, 4:{phase:'Progress', days:W34}}
}];

/* ---------- Finishers: rounds of reps (not timed intervals) ---------- */
const F = (id, reps, label) => ({id, reps, ...(label ? {label} : {})});
export const EVOLVE_FINISHERS = [
  {id:'ev_abs1', e:'🔥', name:'Evolve Abs 1', badge:'Evolve', rounds:3, rest:45, how:'3 rounds, back to back', items:[F('plank','40 s'), F('sideplank','30 s each')]},
  {id:'ev_abs2', e:'🔥', name:'Evolve Abs 2', badge:'Evolve', rounds:3, rest:60, how:'3 rounds · mat and a dumbbell',
    items:[F('ev_plankdrag','10'), F('ev_revcrunchdb','20'), F('russian','20','Dumbbell Russian twists'), F('climber','30','Mountain climbers'), F('ev_sideplankdip','30 s each'), F('ev_vup','14')]},
  {id:'ev_abs3', e:'🔥', name:'Evolve Abs 3', badge:'Evolve', rounds:3, rest:60, how:'3 rounds · a dumbbell instead of the plate',
    items:[F('ev_dbcrunch','20'), F('ev_oblcrunch','20 each'), F('ev_halocrunch','20'), F('ev_kneeelbow','12 each'), F('ev_revclimber','40 s'), F('hollow','30 s','Hollow hold')]},
  {id:'my_abs', e:'✨', name:'10-Min Abs, Zero Planks', badge:'My notes', rounds:4, rest:45, how:'4 rounds · 30 s each, rest 30–60 s between rounds',
    items:[F('ev_boat','30 s','Modified boat hold (feet lightly down if needed)'), F('ev_tuckraise','30 s'), F('bicycle','30 s','Bicycle crunch'), F('ev_ankletap','30 s')]},
  {id:'my_glutes', e:'🍑', name:'Mini Booty Boost', badge:'My notes', rounds:3, rest:45, how:'3 rounds · booty band', jumpy:1,
    items:[F('bandwalk','10 each','Banded crab walk'), F('ev_pulsesquat','20'), F('ev_popsquat','10')]}
];
// As a session the normal player can run: each round is a superset of every move
export function finisherSession(f){
  const n = f.items.length;
  return {title:f.name, warmItems:[], coolItems:[], ex:[{ss:f.items.map((it, k) => ({id:it.id, sets:f.rounds, reps:it.reps, rest: k === n - 1 ? f.rest : 0, ...(it.label ? {label:it.label} : {})}))}]};
}

/* ---------- Anytime workouts: for days you don't feel like what's planned ---------- */
export const ANYTIME = [
  {id:'ev_sac', e:'💪', name:'Shoulders, Arms + Core', badge:'Evolve', mins:35, how:'4 dumbbell moves, then Evolve Abs 1',
    session:{title:'Shoulders, Arms + Core', coolType:'upper', warmItems:warm2([['ev_shoulder360f','10'],['ev_inchworm','5'],['m_catcow','10']]),
      ex:[E('ev_pushpress',3,'8-10',75,'Dumbbell push press'), E('ev_uprow',3,'8-10',60,'Dumbbell upright row'), E('ev_arnold',3,'10-12',60), E('ev_seatcurl',3,'10-12',60),
          {ss:[E('plank',3,'40 s',0), E('sideplank',3,'30 s each',45)]}]}},
  {id:'my_upper', e:'🏋️‍♀️', name:'Dumbbell-only Upper Body', badge:'My notes', mins:45, how:'7 moves, 4 sets each',
    session:{title:'Dumbbell-only Upper Body', coolType:'upper', warmItems:warm2([['ev_shoulder360b','10'],['ev_inchworm','5'],['thread','10 s each side']]),
      ex:[E('lateral',4,'10',60,'Lateral raises'), E('ev_curlalt',4,'12',60), E('overhead',4,'10',60,'Overhead triceps extension'), E('ev_isoincline',4,'10',75),
          E('ev_neutralpress',4,'8 each',60), E('ev_pullover',4,'12',60), E('row1',4,'10 each',60,'One-arm row')]}}
];

/* ---------- Hip & knee mobility and strength (My notes) ---------- */
const M = (id, sets, reps, label) => ({id, sets, reps, rest:20, ...(label ? {label} : {})});
export const MOBILITY = [
  {id:'hk_full', e:'🦵', name:'Hip & Knee Mobility & Strength', badge:'My notes', mins:30, how:'The full routine · foam roller, booty band, long band, chair, towel',
    session:{title:'Hip & Knee Mobility & Strength', warmItems:[], coolItems:[], ex:[M('ev_rollitb',4,'30 s each'), M('ev_rollglute',3,'30 s'), M('ev_sidehipraise',3,'3 each'),
      M('squatjump',3,'5'), M('slbridge',3,'10','Single-leg glute bridges'), M('ev_bandsquatlong',3,'10'), M('bandwalk',3,'12 each','Resisted crab walks'),
      M('ev_slrdlband',3,'10 each'), M('ev_chairhop',3,'5 each'), M('sideabd',3,'10-20','Side-lying hip abduction'), M('ev_toeext',3,'12 each'), M('ev_bigtoe',3,'12'), M('ev_towelcurl',3,'10')]}},
  {id:'hk_roll', e:'🧽', name:'Roll & release', badge:'My notes', mins:3, how:'About 3 minutes',
    session:{title:'Roll & release', warmItems:[], coolItems:[], ex:[M('ev_rollitb',2,'30 s each'), M('ev_rollglute',2,'30 s')]}},
  {id:'hk_hips', e:'🍑', name:'Happy hips', badge:'My notes', mins:3, how:'About 3 minutes',
    session:{title:'Happy hips', warmItems:[], coolItems:[], ex:[M('ev_sidehipraise',1,'3 each'), M('sideabd',1,'12 each','Side-lying hip abduction'), M('slbridge',1,'10 each','Single-leg glute bridges')]}},
  {id:'hk_knees', e:'💪', name:'Strong knees', badge:'My notes', mins:3, how:'About 3 minutes',
    session:{title:'Strong knees', warmItems:[], coolItems:[], ex:[M('ev_bandsquatlong',1,'10'), M('bandwalk',1,'12 each','Resisted crab walks'), M('ev_slrdlband',1,'8 each')]}},
  {id:'hk_power', e:'⚡', name:'Knee power', badge:'My notes', mins:3, how:'About 3 minutes · twice through, 20 s rest', jumpy:1,
    session:{title:'Knee power', warmItems:[], coolItems:[], ex:[{ss:[{id:'squatjump', sets:2, reps:'5', rest:0}, {id:'ev_chairhop', sets:2, reps:'5 each', rest:20}]}]}},
  {id:'hk_feet', e:'🦶', name:'Feet & toes', badge:'My notes', mins:3, how:'About 3 minutes',
    session:{title:'Feet & toes', warmItems:[], coolItems:[], ex:[M('ev_toeext',1,'12 each'), M('ev_bigtoe',1,'12 each'), M('ev_towelcurl',1,'10 each')]}}
];
