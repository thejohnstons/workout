import { IMPORTED_EX, IMPORTED_GEAR, IMPORTED_PROGRAMS } from './imported.js';
import { EVOLVE_EX, EVOLVE_GEAR, EVOLVE_PROGRAMS } from './evolve.js';
import { KB_EX, KB_GEAR, KB_PROGRAMS, KB_CHALLENGES } from './kettlebell.js';
import { HYROX_EX, HYROX_GEAR, HYROX_PROGRAMS, HYROX_WARM, HYROX_COOL, GYM_EX, GYM_GEAR, gymSession, DIVISIONS } from './hyrox.js';
export { DIVISIONS };
/* =====================================================================
   Move well: plan.js
   Programs, exercises, stretches, finishers, the 10 km running plan,
   challenges and the weekly schedule. Shared with the family dashboard
   (it imports todayPlan so today's workout shows in the To do list).
   All programs are original, written for Thea.
   ===================================================================== */

/* ---------- Exercise library ----------
   n: name, v: the trainer clip line, q: YouTube search, w: uses weights,
   side: done each side, low: low-impact swap (used on gentle days) */
export const EX = {
  /* ---- calisthenics ladders ---- */
  c_wallpu:{n:'Wall push-ups',q:'wall push up proper form'}, c_inclinepu:{n:'Incline push-ups (hands on bench)',q:'incline push up bench form'},
  c_diamond:{n:'Diamond push-ups',q:'diamond push up form beginner'}, c_archer:{n:'Archer push-ups',q:'archer push up progression',side:1},
  c_ppp:{n:'Pseudo-planche push-ups',q:'pseudo planche push up tutorial'}, c_oapu:{n:'One-arm push-ups (hands raised)',q:'incline one arm push up progression',side:1},
  c_pikepu:{n:'Pike push-ups',q:'pike push up form'}, c_elpike:{n:'Elevated pike push-ups (feet on bench)',q:'elevated pike push up feet on box'},
  c_pikehold:{n:'Elevated pike hold',q:'elevated pike hold shoulders handstand prep'}, c_wallwalk:{n:'Wall walks',q:'wall walk exercise handstand beginner'},
  c_hspuneg:{n:'Wall handstand push-up negatives',q:'wall handstand push up negatives'}, c_hspu:{n:'Wall handstand push-ups',q:'wall handstand push up tutorial'},
  c_dhspu:{n:'Deficit wall handstand push-ups',q:'deficit handstand push up parallettes'},
  c_seatlift:{n:'Seated leg lifts (compression)',q:'seated pike leg lifts compression l sit'}, c_fslsit:{n:'Foot-supported L-sit',q:'foot supported l sit progression'},
  c_1fslsit:{n:'One-foot-supported L-sit',q:'one leg supported l sit progression'}, c_tucklsit:{n:'Tuck L-sit',q:'tuck l sit tutorial'},
  c_advtuck:{n:'Advanced tuck L-sit',q:'advanced tuck l sit'}, c_1lsit:{n:'One-leg L-sit',q:'one leg l sit progression',side:1}, c_lsit:{n:'L-sit',q:'l sit tutorial full'},
  c_wallplank:{n:'Wall plank (feet up the wall)',q:'wall plank handstand progression beginner'}, c_ctw:{n:'Chest-to-wall handstand',q:'chest to wall handstand hold tutorial'},
  c_ctwtap:{n:'Chest-to-wall shoulder taps',q:'chest to wall handstand shoulder taps'}, c_kickup:{n:'Handstand kick-ups',q:'handstand kick up tutorial beginner'},
  c_heelpull:{n:'Heel pulls off the wall',q:'handstand heel pulls wall'}, c_freehs:{n:'Freestanding handstand',q:'freestanding handstand balance tutorial'},
  c_frog:{n:'Frog stand',q:'frog stand calisthenics beginner'}, c_crow:{n:'Crow pose (bent arms)',q:'crow pose tutorial beginner'},
  c_crane:{n:'Crane (straight arms)',q:'crane pose straight arm tutorial'}, c_tuckpl:{n:'Tuck planche hold',q:'tuck planche progression parallettes'},
  c_shrimpa:{n:'Assisted shrimp squats',q:'assisted shrimp squat progression',side:1}, c_shrimp:{n:'Shrimp squats',q:'shrimp squat tutorial',side:1},
  c_boxpistol:{n:'Box pistol squats (sit to the bench)',q:'box pistol squat progression',side:1}, c_apistol:{n:'Assisted pistol squats',q:'assisted pistol squat door frame',side:1},
  c_pistol:{n:'Pistol squats',q:'pistol squat tutorial',side:1},
  c_hang:{n:'Dead hang',q:'dead hang pull up bar beginner'}, c_scap:{n:'Scapula pull-ups',q:'scapular pull ups tutorial'}, c_pneg:{n:'Pull-up negatives',q:'pull up negatives beginner'},
  c_pullup:{n:'Pull-ups',q:'pull up proper form'}, c_lpullup:{n:'L-sit pull-ups',q:'l sit pull ups'},
  /* ---- mobility and strong knees ---- */
  m_hipcars:{n:'Hip circles (controlled)',q:'hip CARs controlled articular rotations',side:1}, m_shcars:{n:'Shoulder circles (controlled)',q:'shoulder CARs controlled articular rotations',side:1},
  m_9090:{n:'90/90 hip switches',q:'90 90 hip switch mobility'}, m_deepsq:{n:'Deep squat hold',q:'deep squat hold mobility'},
  m_kneewall:{n:'Knee-to-wall ankle mobility',q:'knee to wall ankle dorsiflexion mobility',side:1}, m_openbook:{n:'Open book rotations',q:'open book thoracic rotation',side:1},
  m_wallslide:{n:'Wall slides',q:'wall slides shoulder mobility'}, m_jeff:{n:'Jefferson curl (very light)',q:'jefferson curl beginner light',w:1},
  m_spanish:{n:'Spanish squat (band behind knees)',q:'spanish squat resistance band knee'}, m_revnordic:{n:'Reverse Nordic (partial range)',q:'reverse nordic beginner partial range'},
  m_poliquin:{n:'Heel-raised step-downs (knee strength)',q:'poliquin step up knee strength',side:1}, m_atg:{n:'Deep split squat (knee over toes)',q:'atg split squat beginner',side:1},
  m_backwalk:{n:'Backward walking',q:'backward walking knee strength'}, m_slreach:{n:'Single-leg balance reach',q:'single leg balance reach star excursion',side:1},
  m_wgs:{n:'World’s greatest stretch',q:'worlds greatest stretch',side:1}, m_catcow:{n:'Cat-cow',q:'cat cow spine mobility'},

  squat:{n:'Squats',v:'Squats.',q:'bodyweight squat proper form'},
  goblet:{n:'Goblet squats',v:'Goblet squats.',q:'dumbbell goblet squat form',w:1},
  sumo:{n:'Sumo squats',v:'Sumo squats.',q:'dumbbell sumo squat form',w:1},
  pulsesumo:{n:'Pulse sumo squats',v:'Pulse sumo squats.',q:'pulse sumo squat dumbbell',w:1},
  split:{n:'Split squats',v:'Split squats.',q:'dumbbell split squat form',w:1,side:1},
  bulgarian:{n:'Bulgarian split squats',v:'Bulgarian split squats.',q:'dumbbell bulgarian split squat form',w:1,side:1,low:'split'},
  rlunge:{alt:1,n:'Reverse lunges',v:'Reverse lunges.',q:'dumbbell reverse lunge form',w:1},
  wlunge:{alt:1,n:'Walking lunges',v:'Walking lunges.',q:'dumbbell walking lunges form',w:1},
  curtsy:{n:'Curtsy lunges',v:'Curtsy lunges.',q:'curtsy lunge form',w:1},
  rdl:{n:'Romanian deadlifts',v:'Romanian deadlifts.',q:'dumbbell romanian deadlift form',w:1},
  sumodl:{n:'Sumo deadlifts',v:'Sumo deadlifts.',q:'dumbbell sumo deadlift form',w:1},
  sldl:{n:'Single-leg deadlifts',v:'Single-leg deadlifts.',q:'dumbbell single leg deadlift form',w:1,side:1},
  thrust:{n:'Hip thrusts',v:'Hip thrusts.',q:'dumbbell hip thrust form',w:1},
  bridge:{n:'Glute bridges',v:'Glute bridges.',q:'glute bridge proper form'},
  slbridge:{n:'Single-leg glute bridges',v:'Single-leg glute bridges.',q:'single leg glute bridge form',side:1},
  stepup:{n:'Step-ups',v:'Step-ups.',q:'dumbbell step up form',w:1,side:1},
  calf:{n:'Calf raises',v:'Calf raises.',q:'dumbbell calf raises form',w:1},
  bandwalk:{n:'Band side steps',v:'Band side steps.',q:'resistance band side steps glutes'},
  clam:{n:'Clamshells',v:'Clamshells.',q:'clamshell exercise band form',side:1},
  donkey:{n:'Donkey kicks',v:'Donkey kicks.',q:'donkey kicks glutes form',side:1},
  hydrant:{n:'Fire hydrants',v:'Fire hydrants.',q:'fire hydrant exercise form',side:1},
  press:{n:'Shoulder press',v:'Shoulder press.',q:'dumbbell shoulder press form',w:1},
  lateral:{n:'Lateral raises',v:'Lateral raises.',q:'dumbbell lateral raise form',w:1},
  front:{n:'Front raises',v:'Front raises.',q:'dumbbell front raise form',w:1},
  row1:{n:'Single-arm rows',v:'Single-arm rows.',q:'single arm dumbbell row form',w:1,side:1},
  row:{n:'Bent-over rows',v:'Bent-over rows.',q:'dumbbell bent over row form',w:1},
  renegade:{n:'Renegade rows',v:'Renegade rows.',q:'dumbbell renegade row form',w:1,low:'row1'},
  chest:{n:'Chest press',v:'Chest press.',q:'dumbbell chest press floor form',w:1},
  fly:{n:'Chest flys',v:'Chest flys.',q:'dumbbell chest fly form',w:1},
  pushup:{n:'Push-ups',v:'Push-ups.',q:'push up proper form',low:'kpushup'},
  kpushup:{n:'Kneeling push-ups',v:'Kneeling push-ups.',q:'kneeling push up form'},
  curl:{n:'Bicep curls',v:'Bicep curls.',q:'dumbbell bicep curl form',w:1},
  hammer:{n:'Hammer curls',v:'Hammer curls.',q:'dumbbell hammer curl form',w:1},
  kickback:{n:'Tricep kickbacks',v:'Tricep kickbacks.',q:'dumbbell tricep kickback form',w:1},
  dips:{n:'Tricep dips',v:'Tricep dips.',q:'bench tricep dips form'},
  overhead:{n:'Overhead tricep extension',v:'Overhead tricep extension.',q:'dumbbell overhead tricep extension form',w:1},
  pullapart:{n:'Band pull-aparts',v:'Band pull-aparts.',q:'band pull apart form'},
  plank:{n:'Plank',v:'Plank.',q:'forearm plank proper form'},
  sideplank:{n:'Side plank',v:'Side plank.',q:'side plank form',side:1},
  deadbug:{alt:1,n:'Dead bugs',v:'Dead bugs.',q:'dead bug exercise form'},
  birddog:{alt:1,n:'Bird dogs',v:'Bird dogs.',q:'bird dog exercise form'},
  bicycle:{alt:1,n:'Bicycle crunches',v:'Bicycle crunches.',q:'bicycle crunches form'},
  russian:{alt:1,n:'Russian twists',v:'Russian twists.',q:'russian twist form'},
  legraise:{n:'Leg raises',v:'Leg raises.',q:'lying leg raises form'},
  climber:{alt:1,n:'Mountain climbers',v:'Mountain climbers.',q:'mountain climbers form',low:'deadbug'},
  flutter:{alt:1,n:'Flutter kicks',v:'Flutter kicks.',q:'flutter kicks abs form'},
  heeltap:{alt:1,n:'Heel taps',v:'Heel taps.',q:'heel taps abs exercise'},
  jacks:{n:'Jumping jacks',v:'Jumping jacks.',q:'jumping jacks',low:'squat'},
  knees:{alt:1,n:'High knees',v:'High knees.',q:'high knees exercise',low:'calf'},
  squatjump:{n:'Squat jumps',v:'Squat jumps.',q:'squat jumps form',low:'squat'},
  burpee:{n:'Burpees',v:'Burpees.',q:'burpee proper form',low:'climber'},
  modburpee:{n:'Modified burpees',v:'Modified burpees.',q:'low impact modified burpee',low:'squat'},
  skater:{alt:1,n:'Skaters',v:'Skaters.',q:'skater jumps exercise',low:'curtsy'},
  kbswing:{n:'Kettlebell swings',q:'kettlebell swing proper form',w:1,low:'kbdeadlift'},
  kbdeadlift:{n:'Kettlebell deadlifts',q:'kettlebell deadlift form',w:1},
  kbgoblet:{n:'Kettlebell goblet squats',v:'Goblet squats.',q:'kettlebell goblet squat form',w:1},
  halo:{n:'Kettlebell halos',q:'kettlebell halo exercise',w:1},
  kbrow:{n:'Kettlebell single-arm rows',v:'Single-arm rows.',q:'kettlebell single arm row',w:1,side:1},
  kbpress:{n:'Kettlebell single-arm press',v:'Shoulder press.',q:'kettlebell single arm overhead press',w:1,side:1},
  skip:{n:'Skipping',q:'jump rope basics',low:'knees'},
  /* Skipping rope variations (no rope? do the same footwork without it) */
  rope_alt:{n:'Skipping: running step',v:'Running step skips.',q:'jump rope alternate foot step',low:'knees'},
  rope_side:{n:'Skipping: side to side',v:'Side to side skips.',q:'jump rope side to side',low:'jacks'},
  rope_boxer:{n:'Skipping: boxer skip',v:'Boxer skips.',q:'jump rope boxer skip',low:'calf'},
  rope_knees:{n:'Skipping: high knees',v:'High knee skips.',q:'jump rope high knees',low:'knees'},
  rope_fb:{n:'Skipping: forward and back',v:'Forward and back skips.',q:'jump rope forward backward',low:'calf'},
  rope_slow:{n:'Skipping: easy bounce',v:'Easy skipping.',q:'jump rope basic bounce beginner',low:'calf'},
  bandrow:{n:'Band rows',q:'resistance band row',},
  bandkick:{n:'Banded kickbacks',v:'Donkey kicks.',q:'banded glute kickback',side:1},
  bandsquat:{n:'Banded squats',v:'Squats.',q:'banded squat booty band'},
  /* Less common moves, for variety (several are great for runners) */
  copenhagen:{n:'Copenhagen plank (knee on bench)',q:'short lever copenhagen plank bench',side:1,low:'sideplank'},
  slcalf:{n:'Single-leg calf raises',q:'single leg calf raise dumbbell',w:1,side:1},
  tibraise:{n:'Tibialis raises',q:'tibialis raise against wall for runners'},
  latlunge:{n:'Lateral lunges',q:'goblet lateral lunge form',w:1,side:1},
  cossack:{n:'Cossack squats',q:'cossack squat beginner',side:1,low:'latlunge'},
  stepdown:{n:'Slow step-downs',q:'eccentric step down off bench knee',side:1},
  airplane:{n:'Hip airplanes',q:'hip airplane exercise holding support',side:1},
  suitcase:{n:'Suitcase carry',q:'suitcase carry one dumbbell',w:1,side:1},
  pallof:{n:'Pallof press',q:'pallof press resistance band',side:1},
  bearplank:{alt:1,n:'Bear plank shoulder taps',q:'bear plank shoulder taps'},
  hollow:{n:'Hollow body hold',q:'hollow body hold beginner',low:'deadbug'},
  getup:{n:'Turkish get-up',q:'kettlebell turkish get up step by step',w:1,side:1,low:'halo'},
  windmill:{n:'Kettlebell windmill',q:'kettlebell windmill form',w:1,side:1},
  zpress:{n:'Seated Z-press',q:'dumbbell z press seated floor',w:1},
  cuban:{n:'Cuban press',q:'dumbbell cuban press shoulder',w:1},
  frogpump:{n:'Frog pumps',q:'frog pumps glute exercise'},
  sideabd:{n:'Side-lying leg raises',q:'side lying hip abduction band',side:1},
  bridgemarch:{alt:1,n:'Glute bridge marches',q:'glute bridge march'}
};
/* What you need for each exercise. Anything not listed: "Dumbbells" if it uses weights, else "Bodyweight". */
export const GEAR = {
  c_inclinepu:'Bench', c_elpike:'Bench', c_pikehold:'Bench', c_wallwalk:'Wall', c_hspuneg:'Wall', c_hspu:'Wall', c_dhspu:'Wall + parallettes (or sturdy books)',
  c_fslsit:'Floor, two sturdy chairs, or parallettes', c_1fslsit:'Floor, two chairs, or parallettes', c_tucklsit:'Parallettes or two sturdy chairs', c_advtuck:'Parallettes or two sturdy chairs', c_1lsit:'Parallettes or two sturdy chairs', c_lsit:'Parallettes or two sturdy chairs',
  c_wallplank:'Wall', c_ctw:'Wall', c_ctwtap:'Wall', c_heelpull:'Wall', c_tuckpl:'Parallettes (or floor)', c_boxpistol:'Bench', c_apistol:'Door frame or bench to hold',
  c_hang:'Pull-up bar', c_scap:'Pull-up bar', c_pneg:'Pull-up bar', c_pullup:'Pull-up bar', c_lpullup:'Pull-up bar',
  m_jeff:'One light dumbbell (on the bench)', m_spanish:'Long resistance band', m_wallslide:'Wall', m_kneewall:'Wall', m_poliquin:'A step or the bench edge',

  goblet:'One dumbbell', sumo:'One dumbbell', pulsesumo:'One dumbbell', split:'Dumbbells', bulgarian:'Dumbbells + bench',
  rlunge:'Dumbbells', wlunge:'Dumbbells', curtsy:'Dumbbells (or bodyweight)', rdl:'Dumbbells', sumodl:'Dumbbells', sldl:'One or two dumbbells',
  thrust:'Dumbbell + bench', bridge:'Bodyweight', slbridge:'Bodyweight', stepup:'Dumbbells + bench', calf:'Dumbbells',
  bandwalk:'Booty band', clam:'Booty band', donkey:'Bodyweight (booty band to make it harder)', hydrant:'Bodyweight (booty band to make it harder)',
  press:'Dumbbells (seated on the bench or standing)', lateral:'Dumbbells', front:'Dumbbells', row1:'Dumbbell + bench', row:'Dumbbells', renegade:'Dumbbells',
  chest:'Dumbbells + bench (or the floor)', fly:'Dumbbells + bench (or the floor)', pushup:'Bodyweight', kpushup:'Bodyweight', curl:'Dumbbells', hammer:'Dumbbells',
  kickback:'Dumbbells', dips:'Bench', overhead:'One dumbbell', pullapart:'Long band',
  kbswing:'8 kg kettlebell', kbdeadlift:'8 kg kettlebell', kbgoblet:'8 kg kettlebell', halo:'8 kg kettlebell', kbrow:'8 kg kettlebell + bench', kbpress:'8 kg kettlebell',
  skip:'Skipping rope', rope_alt:'Skipping rope', rope_side:'Skipping rope', rope_boxer:'Skipping rope', rope_knees:'Skipping rope', rope_fb:'Skipping rope', rope_slow:'Skipping rope', bandrow:'Long band', bandkick:'Booty band', bandsquat:'Booty band',
  copenhagen:'Bench', slcalf:'One dumbbell (hold the wall or bench)', tibraise:'Bodyweight (a wall)', latlunge:'One dumbbell', cossack:'Bodyweight (a dumbbell to make it harder)',
  stepdown:'Bench', airplane:'Bodyweight (hold the bench)', suitcase:'One heavy dumbbell', pallof:'Long band (anchored)', bearplank:'Bodyweight', hollow:'Bodyweight',
  getup:'8 kg kettlebell', windmill:'8 kg kettlebell', zpress:'Dumbbells', cuban:'Light dumbbells', frogpump:'Bodyweight (a dumbbell to make it harder)', sideabd:'Booty band', bridgemarch:'Bodyweight'
};
/* How the reps read on screen: "10 per side", "16 total, alternating (8 per side)", "30 s each side". */
export function repsLabel(id, reps){
  const r = String(reps), ex = EX[id] || {}, m = r.match(/(\d+)(?:\s*-\s*(\d+))?/), num = m ? (m[2] ? `${m[1]}–${m[2]}` : m[1]) : r;
  if(/\d\s*(km|m)\b/.test(r)) return r;   // a distance: "1 km", "40 m"
  if(/\d\s*s\b/.test(r)) return /each/.test(r) ? `${num} s each side` : `${num} s`;
  if(/each/.test(r)) return `${num} per side${ex.alt ? ', alternating' : ''}`;
  if(ex.alt){ const half = m && !m[2] ? ` (${Math.round(+m[1]/2)} per side)` : ''; return `${num} total, alternating${half}`; }
  if(ex.side) return `${num} per side`;
  return `${num} reps`;
}
Object.assign(GEAR, IMPORTED_GEAR, EVOLVE_GEAR, HYROX_GEAR, GYM_GEAR, KB_GEAR);
export const gear = id => GEAR[id] || (EX[id] && EX[id].w ? 'Dumbbells' : 'Bodyweight');
Object.assign(EX, IMPORTED_EX, EVOLVE_EX, HYROX_EX, GYM_EX, KB_EX);
export const yt = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);

/* ---------- Building blocks ---------- */
const E = (id, sets, reps, rest=60) => ({id, sets, reps, rest});         // one exercise
const SS = (...items) => ({ss:items});                                    // superset, back to back
const WARM = {
  lower:[['squat','30 s'],['bridge','30 s'],['hydrant','20 s each'],['bandwalk','30 s']],
  upper:[['pullapart','30 s'],['kpushup','30 s'],['birddog','30 s'],['deadbug','30 s']],
  full:[['jacks','30 s'],['squat','30 s'],['birddog','30 s'],['deadbug','30 s']],
  core:[['birddog','30 s'],['deadbug','30 s'],['bridge','30 s'],['plank','20 s']]
};

/* ---------- Programs ----------
   Each program has three weekly sessions, matched to her schedule slots A, B and C.
   kind is the area for the calendar event title (Upper Body, Lower Body, Full Body…). */
export const PROGRAMS = [
 {id:'foundations', e:'💪', name:'Strong Foundations', weeks:8, level:'All levels', tag:'Upper, lower and full body',
  blurb:'Your main program. Balanced strength with dumbbells and a band, building a little each week.', c:'pink',
  days:{
   A:{title:'Lower Body', warm:'lower', ex:[ E('goblet',3,'8-10',75), SS(E('split',3,'8-10 each'),E('rlunge',3,'16')), E('rdl',3,'10',75), SS(E('thrust',3,'8'),E('bridge',3,'10')), E('calf',2,'15',45) ]},
   B:{title:'Upper Body', warm:'upper', ex:[ E('row1',3,'8-10 each',60), E('press',3,'10',60), SS(E('curl',3,'10'),E('hammer',3,'10')), SS(E('chest',3,'10'),E('kickback',3,'12')), E('lateral',2,'12',45) ]},
   C:{title:'Full Body & Core', warm:'full', ex:[ SS(E('goblet',3,'10'),E('press',3,'10')), E('renegade',3,'12-15',60), E('sumodl',3,'10-12',60), SS(E('deadbug',3,'10 each'),E('plank',3,'30 s')), E('russian',2,'20',45) ]}
  }},
 {id:'cali', e:'🤸‍♀️', name:'Calisthenics Foundations', weeks:6, level:'All levels', tag:'Bodyweight skills, step by step', isNew:true,
  blurb:'Handstands, L-sits, push-ups, pistol squats and arm balances, each at your level. When you hit a target, step up the ladder in Progress → Skills. Mobility built in, for a body that moves well for life.', c:'sky',
  days:{
   A:{title:'Push & Balance', warm:'upper', ex:[ E('cali:handstand',3,'auto',60), E('cali:hspu',3,'auto',90), E('cali:push',3,'auto',90), E('cali:balance',3,'auto',60), E('m_wallslide',2,'10',30) ]},
   B:{title:'Legs & Core', warm:'lower', ex:[ E('cali:legs',3,'auto',90), E('m_spanish',3,'30 s',45), E('cali:lsit',3,'auto',60), E('hollow',3,'20 s',45), E('m_deepsq',2,'45 s',30) ]},
   C:{title:'Pull & Full Body', warm:'full', ex:[ E('cali:pull',3,'auto',90), E('cali:push',3,'auto',90), E('cali:legs',3,'auto',90), E('cali:lsit',2,'auto',60), E('m_9090',2,'8',30) ]}
  }},
 {id:'skill_hs', e:'🙃', name:'Handstand & Push Focus', weeks:3, level:'All levels', tag:'A 3-week skill push', isNew:true,
  blurb:'Three weeks of extra handstand, handstand push-up and push-up work at your level, then go back to your usual program with the 5-minute skill block.', c:'lilac',
  days:{
   A:{title:'Handstand Strength', warm:'upper', ex:[ E('cali:handstand',4,'auto',60), E('cali:hspu',4,'auto',90), E('m_wallslide',2,'10',30), E('plank',3,'40 s',45) ]},
   B:{title:'Push Power', warm:'upper', ex:[ E('cali:push',4,'auto',90), E('cali:hspu',3,'auto',90), E('cali:balance',3,'auto',60), E('m_shcars',2,'5 each',20) ]},
   C:{title:'Balance & Control', warm:'full', ex:[ E('cali:handstand',4,'auto',60), E('cali:balance',4,'auto',60), E('cali:push',3,'auto',90), E('hollow',3,'20 s',45) ]}
  }},
 {id:'skill_core', e:'🪑', name:'L-sit & Core Focus', weeks:3, level:'All levels', tag:'A 3-week skill push', isNew:true,
  blurb:'Compression strength, hip flexors and a strong midline, for the L-sit and beyond.', c:'peach',
  days:{
   A:{title:'Compression', warm:'core', ex:[ E('cali:lsit',4,'auto',60), E('c_seatlift',3,'10',45), E('hollow',3,'25 s',45), E('m_9090',2,'8',30) ]},
   B:{title:'Midline Strength', warm:'core', ex:[ E('cali:lsit',4,'auto',60), E('flutter',3,'30 s',45), E('copenhagen',3,'15 s each',45), E('m_catcow',2,'8',20) ]},
   C:{title:'Hold Everything', warm:'full', ex:[ E('cali:lsit',3,'auto',60), E('cali:handstand',3,'auto',60), E('hollow',3,'30 s',45), E('m_deepsq',2,'45 s',30) ]}
  }},
 {id:'skill_legs', e:'🦵', name:'Pistol & Strong Knees', weeks:4, level:'All levels', tag:'A 4-week strength and knee push', isNew:true,
  blurb:'Single-leg strength, knee-friendly loading and ankle mobility, building towards pistol squats and knees that cope with life.', c:'lime',
  days:{
   A:{title:'Single-leg Strength', warm:'lower', ex:[ E('cali:legs',4,'auto',90), E('m_poliquin',3,'10 each',45), E('m_kneewall',2,'10 each',20), E('tibraise',3,'15',30) ]},
   B:{title:'Knee Armour', warm:'lower', ex:[ E('m_spanish',4,'30 s',45), E('m_atg',3,'8 each',60), E('m_revnordic',3,'6',60), E('m_backwalk',2,'40 s',30) ]},
   C:{title:'Balance & Control', warm:'lower', ex:[ E('cali:legs',3,'auto',90), E('m_slreach',3,'6 each',30), E('airplane',3,'5 each',45), E('m_deepsq',2,'45 s',30) ]}
  }},
 {id:'mobility', e:'🌀', name:'Mobility Reset', weeks:2, level:'All levels', tag:'A 2-week mobility push', isNew:true,
  blurb:'Two weeks of joint-by-joint mobility and strength through range: hips, knees, ankles, spine and shoulders. Gentle but active.', c:'lilac',
  days:{
   A:{title:'Hips & Knees', warm:'lower', ex:[ E('m_hipcars',2,'5 each',20), E('m_9090',3,'8',30), E('m_deepsq',3,'45 s',30), E('m_kneewall',2,'10 each',20), E('m_spanish',3,'30 s',45), E('m_poliquin',3,'8 each',45) ]},
   B:{title:'Spine & Shoulders', warm:'upper', ex:[ E('m_shcars',2,'5 each',20), E('m_catcow',2,'10',20), E('m_openbook',2,'8 each',20), E('m_wallslide',3,'10',30), E('m_jeff',3,'6',45), E('pullapart',3,'15',30) ]},
   C:{title:'Full-body Flow', warm:'full', ex:[ E('m_wgs',2,'4 each',20), E('cossack',3,'6 each',45), E('m_atg',3,'6 each',45), E('airplane',2,'5 each',30), E('m_slreach',2,'6 each',30), E('m_backwalk',2,'45 s',30) ]}
  }},
 {id:'hybrid', e:'⚡', name:'Hybrid Strong', weeks:6, level:'Intermediate', tag:'Strength + conditioning', isNew:true,
  blurb:'Inspired by hybrid training coaches like Kelly Matthews: heavy strength work first, then a short, sharp conditioning finish. Pair it with your steady runs for the cardio side.', c:'peach',
  days:{
   A:{title:'Lower Strength + Engine', warm:'lower', ex:[ E('goblet',4,'5-6',120), E('rdl',4,'6-8',120), E('bulgarian',3,'6-8 each',90), SS(E('kbswing',4,'15',0), E('skip',4,'40 s',60)) ]},
   B:{title:'Upper Strength + Core', warm:'upper', ex:[ E('press',4,'5-6',120), E('row',4,'6-8',120), E('chest',3,'6-8',90), SS(E('pushup',3,'max',0), E('renegade',3,'8 each',60)), SS(E('plank',3,'40 s',0), E('russian',3,'20',45)) ]},
   C:{title:'Full Body Power + Intervals', warm:'full', ex:[ E('sumodl',4,'6',120), E('stepup',3,'8 each',90), SS(E('squatjump',4,'10',0), E('climber',4,'30 s',0), E('kbswing',4,'12',60)), E('suitcase',3,'30 s each',45) ]}
  }},
 {id:'kbcond', e:'🔔', name:'Kettlebell Conditioning', weeks:4, level:'All levels', tag:'Strength circuits with your kettlebell', isNew:true,
  blurb:'Kettlebell and dumbbell circuits that build strength and fitness together, in the hybrid style. Great for busy mornings.', c:'lime',
  days:{
   A:{title:'Lower Circuit', warm:'lower', ex:[ SS(E('kbgoblet',4,'12',0), E('kbswing',4,'15',0), E('halo',4,'8',75)), E('rlunge',3,'10 each',60), E('sldl',3,'10 each',60) ]},
   B:{title:'Upper Circuit', warm:'upper', ex:[ SS(E('kbpress',4,'8 each',0), E('kbrow',4,'10 each',0), E('pushup',4,'10',75)), SS(E('getup',3,'2 each',0), E('windmill',3,'6 each',60)) ]},
   C:{title:'Full Body Engine', warm:'full', ex:[ SS(E('kbswing',5,'20',0), E('skip',5,'45 s',0), E('bearplank',5,'16',75)), E('kbdeadlift',3,'12',60), E('pallof',3,'10 each',45) ]}
  }},
 {id:'heavy', e:'🏋️‍♀️', name:'Lift Heavy', weeks:6, level:'Intermediate', tag:'Heavier weights, fewer reps',
  blurb:'Fewer reps with heavier dumbbells and longer rests. Strength over sweat.', c:'lilac',
  days:{
   A:{title:'Lower Body', warm:'lower', ex:[ E('goblet',4,'6-8',120), E('rdl',4,'6-8',120), E('bulgarian',3,'6-8 each',90), E('thrust',3,'8',90), E('calf',3,'12',60) ]},
   B:{title:'Upper Body', warm:'upper', ex:[ E('row',4,'6-8',120), E('press',4,'6-8',120), E('chest',3,'8',90), E('row1',3,'8 each',90), SS(E('curl',3,'8'),E('overhead',3,'10')) ]},
   C:{title:'Full Body', warm:'full', ex:[ E('sumodl',4,'6-8',120), E('split',3,'8 each',90), E('chest',3,'8',90), E('row',3,'8',90), E('plank',3,'40 s',45) ]}
  }},
 {id:'core', e:'🔥', name:'Core Intensive', weeks:5, level:'All levels', tag:'Core and Pilates-style',
  blurb:'Strength sessions with extra core work and slow, controlled Pilates-style moves.', c:'sky',
  days:{
   A:{title:'Lower Body & Core', warm:'core', ex:[ E('goblet',3,'10',60), E('rdl',3,'10',60), SS(E('bridge',3,'12'),E('deadbug',3,'10 each')), SS(E('legraise',3,'12'),E('heeltap',3,'20')), E('sideplank',2,'25 s each',30) ]},
   B:{title:'Upper Body & Core', warm:'core', ex:[ E('row1',3,'10 each',60), E('press',3,'10',60), SS(E('kpushup',3,'10'),E('birddog',3,'10 each')), SS(E('russian',3,'20'),E('flutter',3,'30 s')), E('plank',3,'40 s',30) ]},
   C:{title:'Full Body & Core', warm:'core', ex:[ SS(E('sumo',3,'12'),E('lateral',3,'12')), E('renegade',3,'10',60), SS(E('bicycle',3,'20'),E('legraise',3,'12')), SS(E('deadbug',3,'10 each'),E('sideplank',3,'20 s each')), E('plank',2,'45 s',30) ]}
  }},
 {id:'runstrong', e:'🦵', name:'Run Strong', weeks:4, level:'All levels', tag:'Knee-friendly strength',
  blurb:'Glutes, hips and quads to support your knees on the way to 10 km. Pairs well with the running plan.', c:'lime',
  days:{
   A:{title:'Lower Body', warm:'lower', ex:[ E('stepup',3,'10 each',60), E('split',3,'10 each',60), SS(E('slbridge',3,'10 each'),E('clam',3,'15 each')), E('sldl',3,'8 each',60), E('calf',3,'15',45) ]},
   B:{title:'Upper Body & Core', warm:'upper', ex:[ E('row1',3,'10 each',60), E('press',3,'10',60), SS(E('chest',3,'10'),E('pullapart',3,'15')), SS(E('deadbug',3,'10 each'),E('sideplank',3,'25 s each')), E('birddog',2,'10 each',30) ]},
   C:{title:'Lower Body & Core', warm:'lower', ex:[ E('goblet',3,'10',60), SS(E('bandwalk',3,'12 each'),E('hydrant',3,'12 each')), E('rdl',3,'10',60), SS(E('slbridge',3,'10 each'),E('plank',3,'30 s')), E('calf',2,'20',45) ]}
  }},
 {id:'sculpt', e:'🌸', name:'Low Impact Sculpt', weeks:6, level:'All levels', tag:'No jumping',
  blurb:'Kind to joints and tired mornings, still building strength and tone.', c:'mint',
  days:{
   A:{title:'Lower Body', warm:'lower', ex:[ SS(E('sumo',3,'12'),E('pulsesumo',3,'15')), E('rlunge',3,'12 each',45), SS(E('bridge',3,'15'),E('clam',3,'15 each')), E('donkey',3,'12 each',30), E('calf',2,'20',30) ]},
   B:{title:'Upper Body', warm:'upper', ex:[ SS(E('curl',3,'12'),E('kickback',3,'12')), SS(E('lateral',3,'12'),E('front',3,'10')), E('row1',3,'12 each',45), E('kpushup',3,'10',45), E('pullapart',2,'15',30) ]},
   C:{title:'Full Body', warm:'full', ex:[ SS(E('goblet',3,'12'),E('press',3,'10')), SS(E('curtsy',3,'10 each'),E('lateral',3,'12')), E('sumodl',3,'12',45), SS(E('birddog',3,'10 each'),E('deadbug',3,'10 each')), E('sideplank',2,'20 s each',30) ]}
  }},
 {id:'express', e:'⏱️', name:'Express 20', weeks:4, level:'All levels', tag:'20-minute sessions',
  blurb:'For busy or sick-kid weeks. Short supersets, little rest, done in about 20 minutes.', c:'peach',
  days:{
   A:{title:'Lower Body', warm:'lower', ex:[ SS(E('goblet',3,'12'),E('rlunge',3,'12')), SS(E('rdl',3,'12'),E('bridge',3,'15')), E('calf',2,'20',30) ]},
   B:{title:'Upper Body', warm:'upper', ex:[ SS(E('row1',3,'10 each'),E('press',3,'10')), SS(E('curl',3,'12'),E('kickback',3,'12')), E('kpushup',2,'10',30) ]},
   C:{title:'Full Body', warm:'full', ex:[ SS(E('sumo',3,'12'),E('lateral',3,'12')), SS(E('renegade',3,'10'),E('deadbug',3,'10 each')), E('plank',2,'40 s',30) ]}
  }},
 {id:'glutes', e:'🍑', name:'Glute Focus', weeks:6, level:'Intermediate', tag:'Glute-focused strength', isNew:1,
  blurb:'Two lower days built around hip thrusts, RDLs and split squats, plus one upper day.', c:'pink',
  days:{
   A:{title:'Glutes & Hamstrings', warm:'lower', ex:[ E('thrust',4,'8-10',90), E('rdl',3,'10',75), SS(E('bulgarian',3,'8 each'),E('bandwalk',3,'12 each')), E('sldl',3,'8 each',60), SS(E('slbridge',2,'12 each'),E('clam',2,'15 each')) ]},
   B:{title:'Upper Body', warm:'upper', ex:[ E('row',3,'10',60), E('press',3,'10',60), SS(E('row1',3,'10 each'),E('chest',3,'10')), SS(E('lateral',3,'12'),E('curl',3,'12')), E('plank',2,'40 s',30) ]},
   C:{title:'Glutes & Quads', warm:'lower', ex:[ E('goblet',4,'8-10',90), E('stepup',3,'10 each',60), SS(E('sumo',3,'12'),E('pulsesumo',3,'15')), SS(E('thrust',3,'12'),E('donkey',3,'12 each')), E('hydrant',2,'15 each',30) ]}
  }},
 {id:'pilates', e:'🧘‍♀️', name:'Pilates Strength', weeks:6, level:'All levels', tag:'Mat Pilates with light weights', isNew:1,
  blurb:'Slow, controlled mat work for a strong core and good posture, with light dumbbells.', c:'lilac',
  days:{
   A:{title:'Pilates Lower', warm:'core', ex:[ SS(E('bridge',3,'15'),E('slbridge',3,'10 each')), SS(E('clam',3,'15 each'),E('hydrant',3,'12 each')), SS(E('donkey',3,'12 each'),E('birddog',3,'10 each')), E('sideplank',2,'25 s each',30) ]},
   B:{title:'Pilates Upper & Core', warm:'core', ex:[ SS(E('lateral',3,'12'),E('front',3,'12')), SS(E('pullapart',3,'15'),E('kpushup',3,'10')), SS(E('deadbug',3,'10 each'),E('heeltap',3,'20')), E('plank',3,'40 s',30) ]},
   C:{title:'Pilates Full Body', warm:'core', ex:[ SS(E('curtsy',3,'10 each'),E('curl',3,'12')), SS(E('legraise',3,'12'),E('flutter',3,'30 s')), SS(E('russian',3,'20'),E('bicycle',3,'20')), SS(E('birddog',2,'10 each'),E('sideplank',2,'20 s each')) ]}
  }},
 {id:'barre', e:'🩰', name:'Barre Sculpt', weeks:4, level:'All levels', tag:'Small pulses, big burn', isNew:1,
  blurb:'Barre-inspired: higher reps, small pulses and holds. Use a chair or bench for balance.', c:'sky',
  days:{
   A:{title:'Barre Lower', warm:'lower', ex:[ SS(E('pulsesumo',3,'20'),E('calf',3,'20')), SS(E('curtsy',3,'12 each'),E('donkey',3,'15 each')), SS(E('hydrant',3,'15 each'),E('bridge',3,'20')), E('clam',2,'20 each',20) ]},
   B:{title:'Barre Upper', warm:'upper', ex:[ SS(E('lateral',3,'15'),E('front',3,'15')), SS(E('curl',3,'15'),E('kickback',3,'15')), SS(E('pullapart',3,'20'),E('overhead',3,'15')), E('kpushup',2,'12',30) ]},
   C:{title:'Barre Full Body', warm:'full', ex:[ SS(E('sumo',3,'15'),E('press',3,'12')), SS(E('rlunge',3,'12 each'),E('lateral',3,'15')), SS(E('slbridge',3,'12 each'),E('heeltap',3,'20')), E('plank',2,'45 s',30) ]}
  }},
 {id:'functional', e:'⚡', name:'Functional Fit', weeks:4, level:'Intermediate', tag:'Strength plus conditioning', isNew:1,
  blurb:'Compound lifts mixed with short bursts of cardio for fitness and power.', c:'lime',
  days:{
   A:{title:'Lower Body & Conditioning', warm:'full', ex:[ E('goblet',3,'10',60), SS(E('wlunge',3,'12 each'),E('squatjump',3,'10')), E('rdl',3,'10',60), SS(E('skater',3,'30 s'),E('climber',3,'30 s')) ]},
   B:{title:'Upper Body & Conditioning', warm:'upper', ex:[ SS(E('renegade',3,'10'),E('pushup',3,'10')), SS(E('press',3,'10'),E('row',3,'10')), SS(E('modburpee',3,'10'),E('knees',3,'30 s')), E('plank',2,'45 s',30) ]},
   C:{title:'Full Body', warm:'full', ex:[ SS(E('sumodl',3,'12'),E('press',3,'10')), SS(E('stepup',3,'10 each'),E('jacks',3,'30 s')), SS(E('row1',3,'10 each'),E('bicycle',3,'20')), SS(E('burpee',2,'8'),E('climber',2,'30 s')) ]}
  }},
 {id:'reset', e:'🌿', name:'One-Week Reset', weeks:1, level:'All levels', tag:'A short fresh start', isNew:1,
  blurb:'One gentle week to get back into a rhythm after a break, holiday or busy season.', c:'mint',
  days:{
   A:{title:'Lower Body', warm:'lower', ex:[ E('squat',3,'12',45), E('rlunge',2,'10 each',45), E('bridge',3,'15',30), E('clam',2,'12 each',30) ]},
   B:{title:'Upper Body', warm:'upper', ex:[ E('row1',3,'10 each',45), E('press',2,'10',45), E('kpushup',2,'8',45), E('pullapart',2,'15',30) ]},
   C:{title:'Full Body & Core', warm:'core', ex:[ E('goblet',3,'10',45), E('lateral',2,'12',45), E('deadbug',2,'10 each',30), E('plank',2,'30 s',30) ]}
  }}
];
PROGRAMS.push(...IMPORTED_PROGRAMS, ...EVOLVE_PROGRAMS, ...HYROX_PROGRAMS, ...KB_PROGRAMS);
export const program = id => PROGRAMS.find(p=>p.id===id) || PROGRAMS[0];
/* Imported programs set out every week themselves (no automatic swaps): weeks 1–4, then
   the cycle repeats with the program's own advice for the next round. */
export function explicitSession(p, slot, week){
  // Cycles through however many weeks the program sets out (4 for most, 12 for HYROX Race Prep), then repeats as round 2, 3…
  const n = Object.keys(p.weeksData).length, w = ((week-1) % n) + 1, round = Math.floor((week-1) / n) + 1, wd = p.weeksData[String(w)] || p.weeksData[w], d = wd.days[slot];
  const prog = p.progression || {}, bump = p.roundBump && round > 1;
  const conv = it => { const r = resolveItem(it); return bump && it.id !== 'hx_run' ? {...r, sets: Math.min(5, r.sets + 1)} : r; };
  const ex = d.ex.map(b => b.ss ? {...b, ss: b.ss.map(conv)} : conv(b));   // keeps EMOM blocks and part headings
  const note = [prog['week_'+w] || '', d.note || '', round > 1 && prog.after_cycle ? `Round ${round}: ${prog.after_cycle}` : ''].filter(Boolean).join(' ');
  return {...d, ex, warm: d.coolType || 'custom', week, round, style: wd.phase + ' week', styleNote: note, tempo:false, noSkill: !!(p.noSkill || d.noSkill)};
}

/* ---------- Variety ----------
   Each program rotates through 4 different weeks, then repeats with a step up (round 2,
   round 3…). Exercises swap for others that train the same muscles, so no two weeks in a
   cycle are copies, while key lifts come back often enough to see progress. */
export const ALT = {
  goblet:['goblet','kbgoblet','latlunge','sumo','cossack','bandsquat'], sumo:['sumo','pulsesumo','cossack','kbgoblet','latlunge','goblet'], pulsesumo:['pulsesumo','sumo','bandsquat','goblet'],
  squat:['squat','bandsquat','latlunge','kbgoblet','cossack','sumo'], split:['split','rlunge','stepdown','bulgarian','latlunge','stepup'], bulgarian:['bulgarian','split','stepdown','stepup','cossack','wlunge'],
  rlunge:['rlunge','curtsy','stepdown','split','cossack','wlunge'], wlunge:['wlunge','rlunge','latlunge','curtsy','stepup'], curtsy:['curtsy','rlunge','latlunge','skater','cossack','split'], stepup:['stepup','bulgarian','stepdown','split','latlunge','rlunge'],
  rdl:['rdl','kbdeadlift','airplane','sldl','sumodl'], sldl:['sldl','rdl','airplane','kbdeadlift','sumodl'], sumodl:['sumodl','kbdeadlift','rdl','kbswing'], kbswing:['kbswing','sumodl','kbdeadlift','rdl'],
  thrust:['thrust','slbridge','frogpump','bridge','bridgemarch','bandkick'], bridge:['bridge','slbridge','frogpump','thrust','bridgemarch','bandkick'], slbridge:['slbridge','bridge','bridgemarch','bandkick','frogpump','thrust'],
  calf:['calf','skip','slcalf','calf','tibraise','knees'], bandwalk:['bandwalk','clam','sideabd','hydrant','airplane','bandkick'], clam:['clam','bandwalk','sideabd','hydrant','airplane','bandkick'],
  donkey:['donkey','bandkick','sideabd','hydrant','clam'], hydrant:['hydrant','donkey','sideabd','clam','bandwalk'],
  press:['press','kbpress','zpress','front','getup','lateral'], lateral:['lateral','front','cuban','halo','zpress','press'], front:['front','lateral','zpress','halo','cuban','press'],
  row1:['row1','kbrow','row','bandrow'], row:['row','row1','bandrow','kbrow'], renegade:['renegade','row1','kbrow','row'], bandrow:['bandrow','row','row1','pullapart'],
  chest:['chest','pushup','fly','kpushup'], fly:['fly','chest','kpushup','pushup'], pushup:['pushup','kpushup','chest','fly'], kpushup:['kpushup','pushup','chest','fly'],
  curl:['curl','hammer','curl','hammer'], hammer:['hammer','curl','hammer','curl'], kickback:['kickback','overhead','dips','kickback'], overhead:['overhead','kickback','dips','overhead'], dips:['dips','kickback','overhead','dips'],
  pullapart:['pullapart','bandrow','cuban','halo','pullapart'],
  plank:['plank','sideplank','copenhagen','climber','bearplank','deadbug','hollow'], sideplank:['sideplank','plank','copenhagen','russian','pallof','heeltap','suitcase'], deadbug:['deadbug','birddog','hollow','legraise','pallof','heeltap','bearplank'], birddog:['birddog','deadbug','bearplank','plank','pallof','bridge'],
  bicycle:['bicycle','russian','pallof','heeltap','hollow','flutter'], russian:['russian','bicycle','pallof','halo','windmill','heeltap','suitcase'], legraise:['legraise','flutter','hollow','deadbug','heeltap'], flutter:['flutter','legraise','bicycle','climber'], heeltap:['heeltap','bicycle','hollow','russian','deadbug'],
  climber:['climber','skip','knees','jacks'], jacks:['jacks','skip','knees','climber'], knees:['knees','skip','jacks','climber'], squatjump:['squatjump','kbswing','skater','jacks'],
  burpee:['burpee','modburpee','kbswing','climber'], modburpee:['modburpee','squatjump','kbswing','climber'], skater:['skater','curtsy','squatjump','skip']
};
const shift = (r, dLow, dHigh, dOne, dSecs, floor=5) => {
  r = String(r);
  if(/\d\s*s\b/.test(r)) return r.replace(/(\d+)\s*s/, (m,a) => `${Math.max(15, +a + dSecs)} s`);
  if(/\d+\s*-\s*\d+/.test(r)) return r.replace(/(\d+)\s*-\s*(\d+)/, (m,a,b) => `${Math.max(floor,+a+dLow)}-${Math.max(floor+1,+b+dHigh)}`);
  return r.replace(/^(\d+)/, (m,a) => String(Math.max(floor+1, +a + dOne)));
};
export const WEEK_STYLES = [
  {name:'Foundation week', note:'Steady reps with control.', sets:0, reps:r => r},
  {name:'Strength week', note:'A little heavier, fewer reps, longer rests.', sets:1, reps:r => shift(r,-2,-2,-2,0), rest:1.3},
  {name:'Tempo week', note:'Lower slowly for 3 seconds on every rep.', sets:0, reps:r => r, tempo:true},
  {name:'Pump week', note:'Lighter weights, more reps, shorter rests.', sets:0, reps:r => shift(r,2,3,3,10), rest:0.7}
];
const CARDIO = new Set(['skip','knees','jacks','climber']);
const TIMED_OK = new Set(['plank','sideplank','climber','skip','knees','jacks','skater','flutter','copenhagen','hollow','suitcase']);
const TIMED_ONLY = {copenhagen:'20 s each', hollow:'25 s', suitcase:'30 s each', m_deepsq:'30 s'};
// Make the reps suit the exercise that was swapped in.
export function fitReps(id, reps, w){
  const ex = EX[id] || {}; let r = String(reps); const timed = /\d\s*s\b/.test(r);
  if(CARDIO.has(id)) return timed ? r.replace(/\s*each.*$/,'') : (w === 3 ? '40 s' : '30 s');
  if(TIMED_ONLY[id] && !timed) return TIMED_ONLY[id];
  if(TIMED_ONLY[id] && timed && /each/.test(TIMED_ONLY[id]) && !/each/.test(r)) return r + ' each';
  if(timed && !TIMED_OK.has(id)) return ex.side && !ex.alt ? '12 each' : ex.alt ? '16' : '12';
  // a hold that takes the place of a rep exercise gets a time, never a rep count (no more "13 reps" of plank)
  if(!timed && TIMED_OK.has(id)){ const num = +(r.match(/\d+/)||[0])[0], longer = num >= 15; return id==='plank' ? (longer ? '40 s' : '30 s') : id==='sideplank' ? (longer ? '30 s each' : '25 s each') : (longer ? '40 s' : '30 s'); }
  if(timed){ r = r.replace(/\s*each.*$/,''); if(id==='sideplank') r += ' each'; if(id==='plank') r = r.replace(/(\d+)/, (m,a)=>String(Math.max(30,+a))); return r; }
  if(/each/.test(r) && !ex.side && !ex.alt) return r.replace(/\s*each.*$/,'');
  return r;
}
function pick(id, w, used, round=1){
  const alts = ALT[id] || [id], start = w + (round-1)*3;
  for(let k=0; k<alts.length; k++){ const c = alts[(start + k) % alts.length]; if(!used.has(c)){ used.add(c); return c; } }
  used.add(id); return id;
}
/* The session for a given program week: week 1 is the program as written; weeks 2–4 swap
   in alternatives and change the style; from week 5 the cycle repeats with an extra set. */
// Rests match the trainer's recordings (15, 30, 45, 60 or 90 seconds), or 2 minutes for the heaviest lifts.
export const snapRest = secs => [15, 30, 45, 60, 90, 120].reduce((best, v) => Math.abs(v - secs) < Math.abs(best - secs) ? v : best, 60);
export function alternativesFor(id, works, max=8){
  const out = [...new Set((ALT[id] || []).filter(x => x !== id && EX[x]))];
  const main = works && works[id] ? works[id][0] : [];
  if(main.length) Object.keys(EX).forEach(k => { if(k!==id && !out.includes(k) && works[k] && works[k][0][0]===main[0]) out.push(k); });
  const cardio = new Set(['skip','knees','jacks','climber','squatjump','burpee','modburpee','skater']);   // only swap cardio for cardio
  return out.filter(k => cardio.has(id) === cardio.has(k)).slice(0, max);
}
/* =====================================================================
   CALISTHENICS LADDERS: each skill goes from Foundations to Advanced.
   Your level is saved per person; "cali:<skill>" in a program uses your level.
   ===================================================================== */
const L = (id, reps, tier) => ({id, reps, tier});
export const CALI = {
  push:{name:'Push-up', e:'💪', goal:'One-arm push-up progressions', levels:[L('c_wallpu','12','Foundations'),L('c_inclinepu','10','Foundations'),L('kpushup','10','Beginner'),L('pushup','8','Beginner'),L('c_diamond','8','Intermediate'),L('c_archer','6 each','Intermediate'),L('c_ppp','8','Advanced'),L('c_oapu','5 each','Advanced')]},
  hspu:{name:'Handstand push-up', e:'🙃', goal:'Wall handstand push-ups', levels:[L('c_pikepu','8','Foundations'),L('c_pikehold','30 s','Foundations'),L('c_elpike','8','Beginner'),L('c_wallwalk','3','Beginner'),L('c_hspuneg','4','Intermediate'),L('c_hspu','3','Intermediate'),L('c_hspu','6','Advanced'),L('c_dhspu','4','Advanced')]},
  lsit:{name:'L-sit', e:'🪑', goal:'A full L-sit', levels:[L('c_seatlift','10','Foundations'),L('c_fslsit','20 s','Foundations'),L('c_1fslsit','15 s each','Beginner'),L('c_tucklsit','15 s','Beginner'),L('c_advtuck','15 s','Intermediate'),L('c_1lsit','10 s each','Intermediate'),L('c_lsit','10 s','Advanced'),L('c_lsit','20 s','Advanced')]},
  handstand:{name:'Handstand', e:'🤸‍♀️', goal:'A freestanding handstand', levels:[L('c_wallplank','30 s','Foundations'),L('c_ctw','20 s','Foundations'),L('c_ctw','45 s','Beginner'),L('c_ctwtap','10','Beginner'),L('c_kickup','8','Intermediate'),L('c_heelpull','6','Intermediate'),L('c_freehs','10 s','Advanced'),L('c_freehs','30 s','Advanced')]},
  balance:{name:'Arm balance', e:'🐦', goal:'Crane, then a tuck planche', levels:[L('c_frog','15 s','Foundations'),L('c_frog','30 s','Beginner'),L('c_crow','15 s','Beginner'),L('c_crow','30 s','Intermediate'),L('c_crane','10 s','Intermediate'),L('c_tuckpl','10 s','Advanced')]},
  legs:{name:'Pistol squat', e:'🦵', goal:'Pistol squats', levels:[L('squat','15','Foundations'),L('bulgarian','10 each','Foundations'),L('c_shrimpa','6 each','Beginner'),L('c_boxpistol','6 each','Beginner'),L('c_shrimp','6 each','Intermediate'),L('c_apistol','6 each','Intermediate'),L('c_pistol','3 each','Advanced'),L('c_pistol','6 each','Advanced')]},
  pull:{name:'Pull-up', e:'🧗‍♀️', goal:'Pull-ups', bar:true, levels:[L('c_hang','30 s','Foundations'),L('c_scap','8','Foundations'),L('c_pneg','4','Beginner'),L('c_pullup','1','Beginner'),L('c_pullup','5','Intermediate'),L('c_pullup','8','Intermediate'),L('c_lpullup','5','Advanced')]}
};
let CALI_STATE = {levels:{}, bar:false};
export function setCaliState(levels, equip){ CALI_STATE = {levels: levels || {}, bar: !!(equip && equip.bar)}; }
export function caliLevel(skill){ const c = CALI[skill]; if(!c) return null; const i = Math.max(0, Math.min(c.levels.length - 1, +(CALI_STATE.levels[skill] || 0))); return {...c.levels[i], index:i, count:c.levels.length}; }
// For lists (e.g. the program sheet): a "cali:<skill>" item shown as the exercise at your level
export const resolveItem = it => String(it.id).startsWith('cali:') ? (resolveCali(it) || it) : it;
function resolveCali(it){
  const skill = it.id.slice(5), lv = caliLevel(skill);
  if(!lv) return null;
  if(CALI[skill].bar && !CALI_STATE.bar) return {...it, id:'row1', reps:'10 each', cali:skill, note:'No pull-up bar yet, so single-arm rows build the same pulling muscles.'};
  return {...it, id:lv.id, reps:lv.reps, cali:skill, note:`${CALI[skill].name} ladder · ${lv.tier} (step ${lv.index + 1} of ${lv.count})`};
}
export function sessionFor(base, week){
  const w = ((week-1) % 4 + 4) % 4, round = Math.floor((week-1) / 4) + 1, style = WEEK_STYLES[w], used = new Set();
  const conv = it => { if(String(it.id).startsWith('cali:')){ const r = resolveCali(it); return r ? {...r, sets: Math.min(5, it.sets + (round > 1 ? 1 : 0)), rest: snapRest(it.rest || 90)} : it; }
    const id = w === 0 && round === 1 ? it.id : pick(it.id, w === 0 ? 3 : w, used, round); if(w === 0 && round === 1) used.add(it.id);
    const sets = Math.min(5, it.sets + style.sets + (round > 1 ? 1 : 0));
    const reps = id === it.id ? style.reps(String(it.reps)) : fitReps(id, style.reps(String(it.reps)), w);   // only re-fit the reps when the exercise was swapped
    return {...it, id, sets, reps, rest: snapRest((it.rest||60) * (style.rest||1))}; };
  const ex = base.ex.map(b => b.ss ? {ss: b.ss.map(conv)} : conv(b));
  return {...base, ex, week, round, style: style.name, styleNote: style.note + (round > 1 ? ` Round ${round}: one extra set to step it up.` : ''), tempo: !!style.tempo};
}

// A gentler period-week session, used when she chooses "Pause this week"
export const PERIOD_SESSION = {title:'Gentle Movement', warm:'core', gentle:true, ex:[
  E('bridge',2,'12',30), E('birddog',2,'8 each',30), E('clam',2,'12 each',30), E('deadbug',2,'8 each',30), E('sideplank',2,'15 s each',30) ]};

/* ---------- Finishers: timed intervals ---------- */
export const FINISHERS = [
  {id:'abs', e:'🔥', name:'Abs Burner', mins:[10,15], on:40, off:20, moves:['bicycle','legraise','plank','russian','heeltap','flutter','deadbug'], c:'pink'},
  {id:'glutes', e:'🍑', name:'Glute Finisher', mins:[10], on:40, off:20, moves:['donkey','hydrant','bridge','clam','bandwalk','slbridge'], c:'lilac'},
  {id:'arms', e:'💪', name:'Arms & Shoulders', mins:[10], on:40, off:20, moves:['curl','lateral','kickback','press','halo','hammer','front','bandrow'], c:'sky'},
  {id:'hiit', e:'⚡', name:'Quick HIIT', mins:[5,10], on:30, off:15, moves:['skip','kbswing','jacks','squatjump','climber','knees','skater','modburpee'], c:'lime', jumpy:1},
  {id:'mobility', e:'🧘‍♀️', name:'Core & Mobility', mins:[10], on:45, off:15, moves:['birddog','deadbug','sideplank','bridge','plank'], c:'mint'},
  {id:'rope', e:'🪢', name:'Rope Burner', mins:[5,10], on:40, off:20, moves:['rope_slow','rope_alt','rope_side','rope_boxer','rope_knees','rope_fb'], c:'peach', jumpy:1, gear:'Skipping rope'},
  {id:'ropetabata', e:'⏱️', name:'Rope Tabata', mins:[4,8], on:20, off:10, moves:['skip','rope_alt','rope_knees','rope_boxer'], c:'sky', jumpy:1, gear:'Skipping rope'},
  {id:'ropemix', e:'🪢', name:'Rope + Strength', mins:[10,15], on:40, off:20, moves:['skip','squat','rope_alt','pushup','rope_side','rlunge','rope_boxer','plank'], c:'lime', jumpy:1, gear:'Skipping rope and a mat'}
];
export const FINISHER_CLIP = {abs:"Let's do your abs burner.", rope:"Let's do your rope burner.", ropetabata:"Let's do your rope tabata.", ropemix:"Let's do your rope and strength finisher.", glutes:"Let's do your glute finisher.", arms:"Let's do your arms and shoulders finisher.", hiit:"Let's do a quick HIIT finisher.", mobility:"Let's do your core and mobility finisher."};
// Builds the timed list for a finisher of a given length (each side counts as one interval)
export function finisherIntervals(f, mins){
  const out = []; let t = 0, i = 0; const total = mins*60;
  while(t + f.on <= total){ out.push({id:f.moves[i % f.moves.length], secs:f.on, rest:f.off}); t += f.on + f.off; i++; }
  return out;
}

/* ---------- Stretches ---------- */
export const STRETCH = {
  child:{n:'Child’s pose',q:'childs pose stretch'}, catcow:{n:'Cat-cow',q:'cat cow stretch'}, fig4:{n:'Figure-four stretch',q:'lying figure four stretch',side:1},
  ham:{n:'Lying hamstring stretch',q:'lying hamstring stretch strap',side:1}, twist:{n:'Lying spinal twist',q:'supine spinal twist stretch',side:1},
  wall:{n:'Legs up the wall',q:'legs up the wall pose'}, lowlunge:{n:'Low lunge (hip flexor)',q:'low lunge hip flexor stretch',side:1},
  pigeon:{n:'Pigeon pose',q:'pigeon pose beginner',side:1}, butterfly:{n:'Butterfly stretch',q:'butterfly stretch',},
  fold:{n:'Forward fold',q:'standing forward fold stretch'}, quad:{n:'Standing quad stretch',q:'standing quad stretch',side:1},
  calfs:{n:'Calf stretch',q:'calf stretch wall',side:1}, thread:{n:'Thread the needle',q:'thread the needle stretch',side:1},
  chestst:{n:'Doorway chest stretch',q:'doorway chest stretch'}, neck:{n:'Gentle neck stretch',q:'gentle neck stretch',side:1},
  dog:{n:'Downward dog',q:'downward dog beginner'},
  rollquad:{n:'Foam roll: quads',q:'foam roll quads'}, rollglute:{n:'Foam roll: glutes',q:'foam roll glutes',side:1}, rollback:{n:'Foam roll: upper back',q:'foam roll upper back'},
  rollcalf:{n:'Foam roll: calves',q:'foam roll calves',side:1}, rollit:{n:'Foam roll: outer thighs',q:'foam roll IT band gently',side:1}, neckcloud:{n:'Neck cloud rest',q:'neck cloud cervical traction pillow how to use'}, happy:{n:'Happy baby',q:'happy baby pose'}, sidebend:{n:'Seated side bend',q:'seated side bend stretch',side:1},
  frog:{n:'Frog stretch',q:'frog stretch hips'}, sphinx:{n:'Sphinx pose',q:'sphinx pose stretch'},
  /* more variety: yoga poses by their everyday names, Pilates stretches, and general flexibility */
  lizard:{n:'Lizard lunge',q:'lizard lunge stretch beginner',side:1}, halfsplit:{n:'Half split (hamstrings)',q:'half split stretch hamstring',side:1},
  straddle:{n:'Seated wide-leg stretch',q:'seated straddle stretch beginner'}, wideFold:{n:'Wide-leg forward fold',q:'wide legged forward fold stretch'},
  hip9090:{n:'90/90 hip stretch',q:'90 90 hip stretch',side:1}, couch:{n:'Couch stretch (on the bench)',q:'couch stretch hip flexor bench',side:1},
  puppy:{n:'Puppy stretch (shoulders)',q:'puppy pose stretch shoulders'}, cobra:{n:'Cobra stretch',q:'cobra stretch beginner'},
  saw:{n:'Pilates saw',q:'pilates saw stretch',side:1}, spineFwd:{n:'Pilates spine stretch forward',q:'pilates spine stretch forward'},
  mermaid:{n:'Pilates mermaid side stretch',q:'pilates mermaid stretch',side:1}, rollDown:{n:'Pilates roll-down',q:'pilates roll down exercise'},
  bandHam:{n:'Band hamstring stretch',q:'resistance band hamstring stretch lying',side:1}, bandShoulder:{n:'Band shoulder pass-throughs',q:'band shoulder dislocates mobility'},
  tSpine:{n:'Foam roller chest opener',q:'foam roller thoracic extension chest opener'}, sideQuad:{n:'Side-lying quad stretch',q:'side lying quad stretch',side:1},
  kneeChest:{n:'Knees to chest',q:'knees to chest stretch lower back'}, ankle:{n:'Kneeling ankle and shin stretch',q:'kneeling shin stretch ankle'},
  crossArm:{n:'Cross-body shoulder stretch',q:'cross body shoulder stretch',side:1}, tricepSt:{n:'Overhead triceps stretch',q:'overhead tricep stretch',side:1},
  wrist:{n:'Wrist and forearm stretch',q:'wrist forearm stretch'}, seatedTwist:{n:'Seated spinal twist',q:'seated spinal twist stretch',side:1},
  starfish:{n:'Lying full-body stretch',q:'lying full body stretch reach'}, standSide:{n:'Standing side stretch',q:'standing side bend stretch',side:1},
  /* dynamic pre-run moves: keep moving, don't hold */
  ankcirc:{n:'Ankle circles',q:'ankle circles warm up running',side:1}, legswingF:{n:'Leg swings, front to back',q:'leg swings front to back running warm up',side:1},
  legswingS:{n:'Leg swings, side to side',q:'lateral leg swings running warm up',side:1}, hipgate:{n:'Open and close the gate (hip circles)',q:'open the gate close the gate hip warm up'},
  lungetwist:{n:'Walking lunges with a twist',q:'walking lunge with twist warm up'}, highknees:{n:'High knees (gentle)',q:'high knees running drill'},
  buttkicks:{n:'Butt kicks',q:'butt kicks running drill'}, askips:{n:'A-skips',q:'a skips running drill beginner'}, pogo:{n:'Ankle hops (pogos)',q:'pogo hops runners'}
};
/* Deep stretch, different every time: a mix from each area (about 25 minutes), seeded by the date. */
const DEEP_AREAS = {
  warm:['catcow','rollDown','standSide','dog','puppy'],
  hips:['lowlunge','lizard','pigeon','hip9090','couch','butterfly','frog','fig4'],
  legs:['halfsplit','ham','bandHam','straddle','wideFold','fold','quad','sideQuad','calfs','ankle'],
  back:['sphinx','cobra','twist','seatedTwist','saw','spineFwd','mermaid','kneeChest','thread','child'],
  upper:['chestst','tSpine','crossArm','tricepSt','bandShoulder','neck','wrist'],
  finish:['wall','happy','starfish','child']
};
function seededShuffle(arr, seed){
  let x = (seed * 2654435761) >>> 0; const rnd = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
  const a = arr.slice(); for(let i=a.length-1;i>0;i--){ const j = Math.floor(rnd()*(i+1)); [a[i],a[j]] = [a[j],a[i]]; } return a;
}
export function deepFor(seed){
  const pick = (area, n, k) => seededShuffle(DEEP_AREAS[area], seed*7 + k).slice(0, n);
  const ids = [...pick('warm',2,1), ...pick('hips',4,2), ...pick('legs',3,3), ...pick('back',3,4), ...pick('upper',2,5)];
  const uniq = [...new Set(ids)].filter(id => STRETCH[id]); const fin = pick('finish',1,6)[0];
  if(!uniq.includes(fin)) uniq.push(fin);
  return uniq.map(id => [id, id==='wall' ? 90 : STRETCH[id].side ? 50 : 60]);
}
/* Short targeted stretches (like finishers, but for flexibility) */
export const QUICK_STRETCH = {
  hips:{name:'Hip opener', e:'🦋', mins:8, list:[['lowlunge',45],['lizard',45],['hip9090',45],['pigeon',60],['butterfly',60]]},
  hams:{name:'Hamstrings and calves', e:'🦵', mins:7, list:[['fold',45],['halfsplit',45],['bandHam',45],['calfs',40],['wideFold',60]]},
  back:{name:'Lower back relief', e:'🌙', mins:7, list:[['catcow',45],['kneeChest',45],['child',60],['twist',45],['sphinx',45]]},
  upper:{name:'Shoulders and neck', e:'🤍', mins:6, list:[['puppy',45],['thread',40],['crossArm',30],['tricepSt',30],['neck',30],['tSpine',60]]},
  splits:{name:'Splits prep', e:'🤸‍♀️', mins:10, list:[['lowlunge',60],['couch',45],['halfsplit',60],['lizard',45],['straddle',60],['frog',60]]}
};
export const ROUTINES = {
  night:{name:'10-minute wind-down', e:'🌙', mins:10, list:[['child',60],['catcow',45],['fig4',40],['ham',40],['twist',40],['happy',40],['neckcloud',120]]},
  roll:{name:'Foam roller reset', e:'🧽', mins:7, list:[['rollquad',60],['rollglute',45],['rollit',30],['rollcalf',40],['rollback',60]]},
  deep:{name:'Deep full-body stretch', e:'🌿', mins:25, list:[['catcow',60],['child',60],['thread',45],['dog',60],['lowlunge',60],['pigeon',75],['quad',40],['calfs',40],['fold',60],['butterfly',60],['frog',60],['sphinx',60],['ham',50],['fig4',50],['twist',50],['chestst',45],['neck',30],['sidebend',40],['wall',90]]},
  post:{name:'5-minute post-run', e:'🏃‍♀️', mins:5, list:[['quad',40],['calfs',40],['lowlunge',40],['ham',35],['fig4',35]]},
  prerun:{name:'5-minute pre-run warm-up', e:'⚡', mins:5, dynamic:true, list:[['ankcirc',15],['legswingF',20],['legswingS',20],['hipgate',30],['lungetwist',35],['highknees',25],['buttkicks',25],['askips',25],['pogo',20]]}
};
/* Warm-ups and cool-downs change every workout: each is picked from a pool using the
   date and session, so the same mix rarely comes round twice in a row. */
export const WARM_POOL = {
  lower:['squat','bridge','hydrant','bandwalk','clam','donkey','birddog','bandsquat','m_hipcars','m_kneewall','m_9090','m_deepsq'],
  upper:['pullapart','kpushup','birddog','deadbug','bandrow','plank','halo','climber','m_shcars','m_openbook','m_wallslide','m_catcow'],
  full:['jacks','squat','birddog','deadbug','skip','knees','bridge','climber','m_wgs','m_hipcars','m_9090','m_catcow'],
  core:['birddog','deadbug','bridge','plank','heeltap','sideplank','flutter'],
  hyrox:HYROX_WARM
};
export const COOL_POOL = {
  lower:['quad','ham','fig4','lowlunge','pigeon','butterfly','frog','calfs','fold','twist'],
  upper:['chestst','thread','neck','catcow','sidebend','sphinx','dog','twist','child'],
  full:['ham','quad','chestst','fig4','thread','lowlunge','fold','catcow','dog','sidebend'],
  core:['sphinx','twist','catcow','sidebend','butterfly','dog','frog'],
  hyrox:HYROX_COOL
};
const COOL_FINAL = ['child','happy','butterfly','twist','child','sphinx'];
const COOL_SECS = {neck:30, child:45, happy:40, sphinx:40};
// A repeatable shuffle: the same seed always gives the same order, a new seed a new order.
function shuffled(pool, seed){
  let x = (seed * 2654435761) >>> 0; const rnd = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
  const a = pool.slice(); for(let i=a.length-1; i>0; i--){ const j = Math.floor(rnd()*(i+1)); [a[i], a[j]] = [a[j], a[i]]; } return a;
}
// Pick n from the pool, preferring ones not used last time.
function rotatePick(pool, n, seed, prevSeed){
  const last = prevSeed === undefined ? [] : shuffled(pool, prevSeed).slice(0, n);
  const order = shuffled(pool, seed), fresh = order.filter(id => !last.includes(id)), old = order.filter(id => last.includes(id));
  return [...fresh, ...old].slice(0, n);
}
export const daySeed = (date, slot) => Math.floor(parse(date).getTime()/864e5) * 3 + ({A:0,B:1,C:2,D:1}[slot] || 0);
export function warmFor(type, seed){ return rotatePick(WARM_POOL[type] || WARM_POOL.full, 4, seed + 101, seed - 3 + 101).map(id => [id, 30]); }
export function coolFor(type, seed){
  const main = rotatePick(COOL_POOL[type] || COOL_POOL.full, 4, seed + 7, seed - 3 + 7);
  let fin = shuffled(COOL_FINAL, seed + 13)[0]; if(main.includes(fin)) fin = COOL_FINAL.find(f => !main.includes(f)) || 'child';
  return [...main, fin].map(id => [id, COOL_SECS[id] || (STRETCH[id] && STRETCH[id].side ? 35 : 40)]);
}
export function routineSecs(r){ return r.list.reduce((a,[id,s])=>a + s*(STRETCH[id].side ? 2 : 1), 0); }

/* ---------- 10 km running plan: one key run a week, plus an optional easy run ---------- */
export const RUN_PLAN = [4.0,4.5,5.0,4.5,5.5,6.0,6.5,5.5,7.0,7.5,8.0,7.0,9.0,10.0];
export const RUN_NOTES = {3:'Step-back week: a little shorter so your body can catch up.',7:'Step-back week.',11:'Step-back week.',13:'Race week! Your 10 km. 🎉'};
/* Running plans (more added 19 Dec 2026). One key run a week; notes are by week index (0 = week 1).
   The knee check still decides whether the next run grows. */
export const RUN_PROGRAMS = [
  {id:'10k', name:'Road to 10 km', e:'🏃‍♀️', blurb:'14 weeks from about 4 km to 10 km, with step-back weeks.', km:RUN_PLAN, notes:RUN_NOTES},
  {id:'back5', name:'Back to 5 km', e:'🌱', blurb:'8 gentle weeks from 2 km to 5 km. Great after a break, an injury or a baby. Run/walk is welcome.', km:[2,2.5,3,2.5,3.5,4,4.5,5],
    notes:{0:'Run/walk is perfect: try 2 minutes running, 1 minute walking.',1:'Still fine to run/walk. Stretch the running bits a little.',3:'Step-back week.',7:'Your 5 km! 🎉'}},
  {id:'steady5', name:'Comfy 5 km', e:'☀️', blurb:'6 weeks to make 5 km feel easy, with a few gentle pick-ups and a time trial at the end.', km:[4,5,5,4,5,5],
    notes:{0:'Easy and chatty.',1:'Near the end, add 4 pick-ups: 20 seconds a little quicker, then easy again.',2:'Same as last week: 4 short pick-ups near the end.',3:'Step-back week: nice and easy.',4:'6 pick-ups this time.',5:'Time trial: run 5 km at a steady, strong effort and see your time. 🎉'}},
  {id:'keep10', name:'Keep my 10 km', e:'🔁', blurb:'8 weeks to keep 10 km in your legs without always running it.', km:[6,7,8,6,8,9,10,7],
    notes:{3:'Step-back week.',6:'The full 10 km. 🎉',7:'Easy week. Repeat the plan whenever you like.'}},
  {id:'half', name:'Road to a half marathon', e:'🏅', blurb:'16 weeks from 8 km to 21.1 km. Start once 10 km feels comfy. If your knee complains, stay at the same distance.', km:[8,9,10,8,11,12,13,10,14,15,16,12,17,19,14,21.1],
    notes:{3:'Step-back week.',7:'Step-back week.',11:'Step-back week.',14:'Taper week: shorter, so you’re fresh.',15:'Race week! Your half marathon. 🎉'}}
];
export const runProgram = state => RUN_PROGRAMS.find(r => r.id === (state && state.runProg)) || RUN_PROGRAMS[0];
export const runPlan = state => runProgram(state).km;
export const runNotes = state => runProgram(state).notes;

/* ---------- Challenges ---------- */
export const CHALLENGES = [
  {id:'plank30', e:'🧱', name:'30-day plank', days:30, target:d=>`${Math.min(20+d*4,140)} seconds`, blurb:'A plank a day, a little longer each day.'},
  {id:'squat7', e:'🍑', name:'7-day squat challenge', days:7, target:d=>`${50+d*8} squats (spread through the day)`, blurb:'Squats across the day, building to 100.'},
  {id:'stretch14', e:'🌿', name:'14-day stretch streak', days:14, target:()=>'Your 10-minute wind-down', blurb:'Stretch every night for two weeks.'},
  {id:'move30', e:'✨', name:'Move every day for 30 days', days:30, target:()=>'Any movement: workout, walk, stretch', blurb:'Small and consistent beats big and rare.'},
  {id:'run50', e:'🏃‍♀️', name:'50 km this month', days:0, km:50, target:()=>'Log your runs and walks', blurb:'Add up your runs over the month.'},
  {id:'toes30', e:'🦵', name:'30-day touch your toes', days:30, target:()=>'The “Hamstrings and calves” quick stretch (7 min)', blurb:'Daily hamstring work: most people notice a difference within a few weeks.', flex:1},
  {id:'hips21', e:'🦋', name:'21-day open hips', days:21, target:()=>'The “Hip opener” quick stretch (8 min)', blurb:'Looser hips for running, squats and sitting on the floor with the kids.', flex:1},
  {id:'splits30', e:'🤸‍♀️', name:'30-day splits progress', days:30, target:d=>d%7===6 ? 'Rest day: gentle stretch only' : 'The “Splits prep” quick stretch (10 min)', blurb:'Work towards your splits, never into pain. Full splits usually take months, so this is about progress.', flex:1},
  {id:'back14', e:'🌙', name:'14-day happy back', days:14, target:()=>'The “Lower back relief” quick stretch (7 min)', blurb:'A few minutes a day for a looser back.', flex:1},
  {id:'rope7', e:'🪢', name:'7-day skipping starter', days:7, target:d=>`${3+d} × 1 minute of skipping, 30 s rest between`, blurb:'New to the rope (or coming back)? Short bursts, a little more each day.', rope:1},
  {id:'rope30', e:'🪢', name:'30-day skipping challenge', days:30, target:d=>d%7===6 ? 'Rest day: calf stretch only' : `${Math.min(2+Math.floor(d/3),10)} minutes of skipping in total (break it up as you need)`, blurb:'From 2 minutes to 10 over a month, with a rest day each week.', rope:1},
  {id:'rope1000', e:'🔢', name:'1,000 skips a day for 7 days', days:7, target:()=>'1,000 skips, in as many sets as you like', blurb:'A fun one once you’re comfortable on the rope: about 10 minutes a day.', rope:1}
];
CHALLENGES.push(...KB_CHALLENGES);

/* ---------- Dates (weeks run Monday to Sunday) ---------- */
const pad = n => String(n).padStart(2,'0');
export const iso = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
export const parse = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate()+n); return iso(d); };
export const monday = s => { const d = parse(s); const k = (d.getDay()+6)%7; d.setDate(d.getDate()-k); return iso(d); };
export const dow = s => (parse(s).getDay()+6)%7; // 0 = Monday
export const DAY_NAMES = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];

/* ---------- Default schedule ---------- */
export const DEFAULT_SCHEDULE = {A:0, B:2, C:4, D:3, run:5, runOpt:1, deep:[3,6]}; // Mon lower, Wed upper, Fri full, Sat key run, Tue optional run, deep stretch Thu + Sun

/* Weeks she chose not to count ("carry on next week from where I left off") are held:
   the week after a held week repeats the same program week instead of moving on. */
const heldBefore = (state, from, date) => ((state && state.holdWeeks) || []).filter(w => w >= monday(from) && w < monday(date)).length;
export const isHeld = (state, date) => ((state && state.holdWeeks) || []).includes(monday(date));
export function programWeek(state, date){
  if(!state || !state.programStart) return 1;
  return Math.floor((parse(monday(date)) - parse(monday(state.programStart))) / 6048e5) + 1 - heldBefore(state, state.programStart, date);
}
export function runWeek(state, date){
  if(!state || !state.runStart) return 1;
  return Math.max(1, Math.floor((parse(monday(date)) - parse(monday(state.runStart))) / 6048e5) + 1 - heldBefore(state, state.runStart, date));
}

/* What's planned on a date: a list of {key, kind, title, session?} */
/* Moves for one week only: state.moves[monday] = {"key@fromDate": "toDate"}.
   Your default days stay the plan; a move only changes that week. */
export function planFor(state, date, opts={}){
  const gym = state && state.gymDays && state.gymDays[date];
  const out = planForRaw(state, date, opts);
  return gym ? out.map(x => x.kind === 'strength' && String(x.program || '').startsWith('hyrox') && x.session && !x.period ? {...x, session: gymSession(x.session, x.program, x.week, state.hyroxDivision), gym:true} : x) : out;
}
function planForRaw(state, date, opts={}){
  const moves = (state.moves || {})[monday(date)] || {};
  const out = planForDefault(state, date, opts).filter(x => !moves[x.key + '@' + date]);
  for(const [k, to] of Object.entries(moves)){
    if(to !== date) continue;
    const at = k.lastIndexOf('@'), key = k.slice(0, at), from = k.slice(at + 1);
    const it = planForDefault(state, from, opts).find(x => x.key === key);
    if(it) out.push({...it, movedFrom: from});
  }
  // A rest-and-recovery week also clears anything moved onto its rest days
  const pw = opts.periodWeek && opts.periodWeek.week === monday(date) ? opts.periodWeek : null;
  if(pw && pw.mode==='rest' && date >= pw.from) return out.filter(x => x.kind==='stretch' || x.extra);
  return out;
}
function planForDefault(state, date, opts={}){
  const s = {...DEFAULT_SCHEDULE, ...((state && state.schedule) || {})};
  const d = dow(date), out = [], p = program(state && state.program);
  const wk = programWeek(state, date), inProgram = state && state.program && wk >= 1 && wk <= p.weeks;
  const pw = opts.periodWeek && opts.periodWeek.week === monday(date) ? opts.periodWeek : null;
  const resting = !!(pw && pw.mode==='rest' && date >= pw.from);   // "extra rest and recovery": no workouts or runs, stretches only
  ['A','B','C'].forEach(slot => {
    if(s[slot] !== d || !inProgram || resting) return;
    const pausedFrom = pw && pw.mode==='pause' && date >= pw.from;
    if(pausedFrom) out.push({key:'str-'+slot, kind:'strength', slot, title:PERIOD_SESSION.title, session:PERIOD_SESSION, period:true});
    else out.push({key:'str-'+slot, kind:'strength', slot, title:p.days[slot].title, session: p.weeksData ? explicitSession(p, slot, wk) : sessionFor(p.days[slot], wk), gentle: !!(pw && pw.mode==='gentle' && date >= pw.from), program:p.id, week:wk});
  });
  // An optional 4th workout (e.g. Evolve's Full Body), on its own day; skipped in a paused week
  if(p.days.D && inProgram && s.D === d && !resting && !(pw && pw.mode==='pause' && date >= pw.from))
    out.push({key:'str-D', kind:'strength', slot:'D', optional:!p.fourDays, title:p.days.D.title, session: p.weeksData ? explicitSession(p, 'D', wk) : sessionFor(p.days.D, wk), gentle: !!(pw && pw.mode==='gentle' && date >= pw.from), program:p.id, week:wk});
  addonItems(state, date, d, s, out, p, wk, inProgram, resting, pw);
  // Extra easy runs she added for one week ("Add an easy run this week")
  (((state && state.extraRuns) || {})[monday(date)] || []).filter(r => r.date === date).forEach(r =>
    out.push({key:'xrun-'+r.id, kind:'run', extra:true, title: r.mins ? `Easy run · ${r.mins} min` : 'Easy run · by feel', mins:r.mins||0}));
  if(state && state.runStart && s.run === d && !resting){ const rw = runWeek(state, date), rp = runPlan(state); if(rw <= rp.length) out.push({key:'run', kind:'run', title:'Run', km:rp[rw-1], week:rw}); }
  if(state && state.runStart && s.runOpt === d && !resting) out.push({key:'runopt', kind:'run', optional:true, title:'Easy run (optional)', km:3});
  if((s.deep||[]).includes(d)) out.push({key:'deep', kind:'stretch', routine:'deep', title:'Deep Stretch'});
  out.push({key:'night', kind:'stretch', routine:'night', title:'Stretch', night:true});
  return out;
}


/* ---------- A second program alongside the main one (asked 25 Dec 2026) ----------
   state.addon = {id, start, mode:'after'|'days', days:{A:dow, B:dow, ...}}
   'after': a short version (3 exercises, up to 3 sets) is added to the end of each main workout.
   'days':  the second program's own workouts on the days chosen for them.
   It keeps its own weeks, counted from its own start. */
export function addonSlots(ap){ return ['A','B','C','D'].filter(k => ap.days[k] && (k !== 'D' || ap.fourDays)); }
export function addonWeek(state, date){ const ad = state && state.addon; return ad && ad.start ? programWeek({...state, programStart:ad.start}, date) : 0; }
export function addonShort(sess, ap){
  const blocks = (sess.ex || []).filter(b => !b.emom && !b.total).slice(0, 3)
    .map(b => b.ss ? {...b, ss:b.ss.map(i => ({...i, sets:Math.min(3, i.sets)}))} : {...b, sets:Math.min(3, b.sets)});
  if(blocks.length) blocks[0] = {...blocks[0], head:`➕ ${ap.name}: ${sess.title}`};
  return blocks;
}
const addonSession = (ap, slot, w) => ap.weeksData ? explicitSession(ap, slot, w) : sessionFor(ap.days[slot], w);
function addonItems(state, date, d, s, out, p, wk, inProgram, resting, pw){
  const ad = state && state.addon; if(!ad || !ad.id || !ad.start || resting) return;
  const ap = PROGRAMS.find(q => q.id === ad.id); if(!ap || ap.id === p.id) return;
  const aw = addonWeek(state, date); if(aw < 1 || aw > ap.weeks) return;
  if(pw && pw.mode === 'pause' && date >= pw.from) return;
  const slots = addonSlots(ap); if(!slots.length) return;
  const gentle = !!(pw && pw.mode === 'gentle' && date >= pw.from);
  if(ad.mode === 'days'){
    slots.forEach(slot => { const day = (ad.days || {})[slot]; if(day !== d) return;
      out.push({key:'add-'+slot, kind:'strength', slot, title:ap.days[slot].title, session:addonSession(ap, slot, aw), gentle, program:ap.id, week:aw, addon:true}); });
    return;
  }
  // 'after': add the short version to each main workout today
  if(!inProgram) return;
  const mainSlots = ['A','B','C','D'].filter(k => p.days[k]);
  out.forEach((x, n) => { if(x.kind !== 'strength' || x.period || x.program !== p.id) return;
    const slot = slots[Math.max(0, mainSlots.indexOf(x.slot)) % slots.length], extra = addonSession(ap, slot, aw);
    out[n] = {...x, session:{...x.session, ex:[...x.session.ex, ...addonShort(extra, ap)]}, addon:{id:ap.id, name:ap.name, e:ap.e, title:extra.title, week:aw}}; });
}

/* For the dashboard: the main thing planned today and whether it's done */
export function todayPlan(state, logs, date){
  const items = planFor(state, date).filter(x=>!x.optional && !x.night);
  return items.map(x => ({...x, done: (logs||[]).some(l => l.date===date && l.planKey===x.key)}));
}

/* ---------- Progressive overload ---------- */
export function topReps(reps){ const m = String(reps).match(/(\d+)\s*(?:-\s*(\d+))?/); return m ? +(m[2]||m[1]) : 10; }
export function nextStep(last, reps, gentle){
  // last: [{w, r}] from the most recent session of this exercise
  if(!last || !last.length) return null;
  const w = Math.max(...last.map(s=>+s.w||0)), top = topReps(reps);
  if(gentle) return {w, msg:'Keep the weight the same today. Listen to your body.', clip:'Keep the weight the same today. Focus on good form.'};
  if(String(reps).includes('s')) return null; // timed holds
  const all = last.length && last.every(s => (+s.r||0) >= top);
  if(all && w > 0){ const inc = w < 6 ? 1 : 2; return {w:w+inc, msg:`You hit ${top} on every set last time. Try ${w+inc} kg today 💪`, clip:'Try going up a little in weight today.', up:1}; }
  return {w, msg: w ? `Same weight (${w} kg), try for one more rep.` : 'Try for one more rep than last time.', clip:'Same weight, see if you can get one more rep.'};
}

/* ---------- Calendar event title, in her style ---------- */
export function eventTitle(log){
  if(log.kind==='run') return `Run - ${Math.round(log.mins||0)} min${log.km ? ` (${(+log.km).toString()} km)` : ''}`;
  return log.title;
}

/* ---------- Reading her old calendar events ---------- */
export function classify(summary){
  const s = String(summary||'').toLowerCase();
  const run = s.match(/run[^\d]*(\d+)\s*min(?:[^\d]*([\d.]+)\s*k)?/);
  if(/\brun/.test(s)) return {type:'run', mins: run ? +run[1] : null, km: run && run[2] ? +run[2] : null};
  if(/stretch|yoga|mobility/.test(s)) return {type:'stretch'};
  if(/upper/.test(s)) return {type:'upper'};
  if(/lower|leg|glute/.test(s)) return {type:'lower'};
  if(/full/.test(s)) return {type:'full'};
  if(/core|abs|pilates|barre/.test(s)) return {type:'core'};
  if(/walk|hike/.test(s)) return {type:'walk'};
  if(/hiit|cardio|boxing|spin/.test(s)) return {type:'cardio'};
  return {type:'other'};
}

/* ---------- Cycle ---------- */
export const FLO_HISTORY = [
  {start:'2026-06-13', days:7}, {start:'2026-07-13', days:5}, {start:'2026-08-13', days:5},
  {start:'2026-09-12', days:5}, {start:'2026-10-09', days:5}, {start:'2026-11-07', days:5}
];
export function cycleStats(periods){
  const ps = periods.slice().sort((a,b)=>a.start<b.start?-1:1);
  const gaps = []; for(let i=1;i<ps.length;i++) gaps.push(Math.round((parse(ps[i].start)-parse(ps[i-1].start))/864e5));
  const recent = gaps.slice(-6), avg = recent.length ? Math.round(recent.reduce((a,b)=>a+b,0)/recent.length) : 28;
  const lens = ps.slice(-6).map(p=>p.days||5), plen = Math.round(lens.reduce((a,b)=>a+b,0)/(lens.length||1)) || 5;
  const last = ps[ps.length-1];
  return {avg, plen, last, next: last ? addDays(last.start, avg) : null, gaps};
}
export function cycleDay(stats, date){ if(!stats.last) return null; return Math.round((parse(date)-parse(stats.last.start))/864e5)+1; }
export function phase(stats, day){
  if(!day) return null; const ov = stats.avg - 14;
  if(day <= stats.plen) return {k:'period', n:'Period', note:'Rest when you need it. Gentle movement can ease cramps and backache.'};
  if(day < ov-1) return {k:'follicular', n:'Follicular', note:'Energy often rises now. A good time to lift a little heavier.'};
  if(day <= ov+1) return {k:'ovulation', n:'Ovulation (estimate)', note:'Often a high-energy few days. Warm up well.'};
  if(day >= stats.avg-4) return {k:'late', n:'Late luteal', note:'You’ve often felt tired and had headaches in these last few days. Go easier if you need to.'};
  return {k:'luteal', n:'Luteal', note:'Energy can dip as the cycle goes on. Steady efforts and good sleep help.'};
}
