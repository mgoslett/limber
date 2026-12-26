// Every exercise in the app. Shared by app.js and sw.js, so change VERSION in sw.js when this changes.
// Each key is also the name of its drawing (clips/<key>.mp4) and its small picture (thumbs/<key>.jpg).
// v: how many times it's been drawn. A phone never downloads a name it already has, so a redrawn one is clips/<key>-2.mp4, then -3.
// n name, a area, k kind (s held stretch, m keeps moving), at (0 standing, 1 kneeling or hands and feet, 2 sitting or lying)
// sides 2 = the drawing is flipped for the other side, fam only one from a family per session, tag what it's good for
// easy: the gentler version, need: [check, answer] it takes to do the full one (0 tightest, 4 loosest), of: only ever used as a gentler version
// g: what you need nearby, warm: gentle enough to open a session, end: calm enough to close one
const SETTLE = 2.5; // a held stretch eases in for this long, then the drawing loops from here, breathing
const EX = {
 /* hips, held */
 "butterfly":{n:"Butterfly",a:"hips",k:"s",at:2,sides:1,fam:"groin",tag:["hips"],easy:"butterfly-easy",need:["fly",2],c:"Soles together. Sit tall and let your knees drop."},
 "butterfly-easy":{of:1,n:"Butterfly on a cushion",a:"hips",k:"s",at:2,sides:1,g:"cushion",c:"Sit up on a cushion, feet a little further away. Let your knees hang."},
 "frog":{n:"Frog",a:"hips",k:"s",at:1,sides:1,fam:"groin",tag:["hips"],easy:"butterfly",need:["fly",3],c:"Knees wide, shins straight back. Rest on your forearms and sink."},
 "pigeon":{v:2,n:"Pigeon",a:"hips",k:"s",at:2,sides:2,fam:"glute",tag:["hips","back"],easy:"lying-figure-four",need:["fly",3],c:"Front shin across, back leg long. Fold forward and let go."},
 "lying-figure-four":{n:"Lying figure four",a:"hips",k:"s",at:2,sides:2,fam:"glute",tag:["hips","back","desk"],c:"Ankle over the other knee. Draw both legs towards you."},
 "seated-figure-four":{n:"Seated figure four",a:"hips",k:"s",at:2,sides:2,fam:"glute",tag:["hips"],c:"Hands behind you, ankle over your knee. Bring your chest towards your shin."},
 "half-kneeling-hip-stretch":{v:2,n:"Half-kneeling hip stretch",a:"hips",k:"s",at:1,sides:2,fam:"lunge",tag:["hips","back","desk"],easy:"half-kneeling-easy",need:["squat",1],c:"Stay tall, tuck your tailbone under and ease your hips forward."},
 "half-kneeling-easy":{v:2,of:1,n:"Hip stretch with a chair",a:"hips",k:"s",at:1,sides:2,g:"chair",c:"Hands on a chair to take some weight. Ease your hips forward."},
 "lunge-arms-up":{v:2,n:"Low lunge, arms up",a:"hips",k:"s",at:1,sides:2,fam:"lunge",tag:["hips","desk"],easy:"half-kneeling-hip-stretch",need:["squat",2],c:"Sink your hips and reach up. Rest your arms when you need to."},
 "deep-squat":{n:"Deep squat",a:"hips",k:"s",at:0,sides:1,fam:"squat",tag:["hips","legs"],easy:"squat-easy",need:["squat",3],c:"Elbows inside your knees, chest up, heels heavy."},
 "squat-easy":{of:1,n:"Squat holding a chair",a:"hips",k:"s",at:0,sides:1,g:"chair",c:"Hold a chair and sit back only as low as feels good."},
 "side-lunge":{n:"Side lunge hold",a:"hips",k:"s",at:0,sides:2,fam:"side",tag:["hips","legs"],easy:"side-lunge-easy",need:["squat",2],c:"Sink into your bent leg and keep the other one long."},
 "side-lunge-easy":{of:1,n:"High side lunge",a:"hips",k:"s",at:0,sides:2,c:"Hands on your thighs. Shift across, no lower than feels good."},
 "ninety-ninety":{n:"90/90 sit",a:"hips",k:"s",at:2,sides:2,fam:"ninety",tag:["hips"],easy:"seated-figure-four",need:["fly",1],c:"Front shin across you, back leg out to the side. Lean over the front one."},
 /* legs, held */
 "couch-stretch":{n:"Couch stretch",a:"legs",k:"s",at:1,sides:2,fam:"quad",tag:["legs","hips","desk"],g:"wall",easy:"standing-quad-stretch",need:["squat",3],c:"Shin up the wall behind you. Come up tall, a little at a time."},
 "standing-quad-stretch":{n:"Standing quad stretch",a:"legs",k:"s",at:0,sides:2,fam:"quad",tag:["legs","desk"],g:"wall",c:"One hand on the wall. Heel towards your seat, knees together."},
 "seated-forward-fold":{n:"Seated forward fold",a:"legs",k:"s",at:2,sides:1,fam:"fold",tag:["legs","back"],easy:"forward-fold-easy",need:["toe",2],c:"Reach long first, then fold. Let your head follow."},
 "forward-fold-easy":{of:1,n:"Forward fold, knees bent",a:"legs",k:"s",at:2,sides:1,g:"cushion",c:"Sit on a cushion and bend your knees. Tip forward from your hips."},
 "standing-forward-bend":{n:"Standing forward bend",a:"legs",k:"s",at:0,sides:1,fam:"fold",tag:["legs","back"],easy:"forward-bend-easy",need:["toe",2],c:"Hang from your hips. Let your head and arms go heavy."},
 "forward-bend-easy":{of:1,n:"Forward bend to a chair",a:"legs",k:"s",at:0,sides:1,g:"chair",c:"Hands on a chair, knees soft. Send your hips back."},
 "half-split":{v:2,n:"Half split",a:"legs",k:"s",at:1,sides:2,fam:"ham",tag:["legs"],easy:"lying-hamstring-stretch",need:["toe",3],c:"Hips back, front leg long, toes up. Fold over it with a long back."},
 "lying-hamstring-stretch":{n:"Lying hamstring stretch",a:"legs",k:"s",at:2,sides:2,fam:"ham",tag:["legs","back","desk"],c:"Hold behind your thigh. Straighten the knee as far as it likes."},
 "downward-dog":{n:"Downward dog",a:"legs",k:"s",at:1,sides:1,fam:"dog",tag:["legs","shoulders","back"],easy:"wall-hinge",need:["toe",1],c:"Push the floor away and send your hips high. Bend your knees if you like."},
 "wall-hinge":{n:"Wall hinge",a:"shoulders",k:"s",at:0,sides:1,fam:"dog",tag:["shoulders","legs","back","desk"],g:"wall",c:"Hands on the wall, walk back and let your chest sink."},
 "straddle":{n:"Wide-legged fold",a:"legs",k:"s",at:2,sides:1,fam:"wide",tag:["legs","hips"],easy:"wall-straddle",need:["toe",3],c:"Legs wide, toes up. Walk your hands forward."},
 "wall-straddle":{n:"Wide legs up the wall",a:"legs",k:"s",at:2,sides:1,fam:"wide",end:1,tag:["legs","hips"],g:"wall",c:"Lie back, legs up the wall. Let them fall open by themselves."},
 "legs-up-the-wall":{n:"Legs up the wall",a:"legs",k:"s",at:2,sides:1,fam:"wide",end:1,tag:["legs","back"],g:"wall",c:"Seat close to the wall, legs up. Nothing else to do."},
 "calf-stretch":{n:"Calf stretch",a:"legs",k:"s",at:0,sides:2,fam:"calf",tag:["legs"],g:"wall",c:"Back leg straight, heel down. Lean into the wall."},
 "low-calf-stretch":{n:"Bent-knee calf stretch",a:"legs",k:"s",at:0,sides:2,fam:"calf",tag:["legs"],g:"wall",c:"Bend both knees and keep the back heel down. You’ll feel it lower."},
 "kneeling-shin-stretch":{v:2,n:"Kneeling shin stretch",a:"legs",k:"s",at:1,sides:1,fam:"feet",tag:["legs"],easy:"shin-stretch-easy",need:["squat",2],c:"Sit on your heels and lean back on your hands."},
 "shin-stretch-easy":{v:2,of:1,n:"Heel sit on a cushion",a:"legs",k:"s",at:1,sides:1,g:"cushion",c:"Put a cushion between your heels and your seat. Sit tall."},
 "toe-stretch":{n:"Toe stretch",a:"legs",k:"s",at:1,sides:1,fam:"feet",tag:["legs"],easy:"shin-stretch-easy",need:["squat",1],c:"Toes tucked under, sit back on your heels. Come up whenever you like."},
 /* back, held */
 "childs-pose":{v:2,n:"Child’s pose",a:"back",k:"s",at:1,sides:1,end:1,tag:["back","shoulders"],c:"Sink back, reach forward and let everything go."},
 "cobra":{v:2,n:"Cobra",a:"back",k:"s",at:2,sides:1,fam:"cobra",tag:["back","desk"],easy:"sphinx",need:["twist",1],c:"Lift your chest and keep your shoulders low. Hips stay down."},
 "sphinx":{v:2,n:"Sphinx",a:"back",k:"s",at:2,sides:1,fam:"cobra",tag:["back","desk"],c:"Prop up on your forearms and let your belly soften."},
 "lying-twist":{n:"Lying twist",a:"back",k:"s",at:2,sides:2,fam:"twist",end:1,tag:["back","hips"],c:"Knees to one side, look the other way. Keep both shoulders down."},
 "seated-twist":{n:"Seated twist",a:"back",k:"s",at:2,sides:2,fam:"twist",tag:["back","hips"],easy:"lying-twist",need:["twist",1],c:"Grow tall, then turn a little further with each breath out."},
 "knees-to-chest":{n:"Knees to chest",a:"back",k:"s",at:2,sides:1,end:1,tag:["back","hips"],c:"Hug your shins and let your lower back spread."},
 "straddle-side-bend":{n:"Wide-legged side bend",a:"back",k:"s",at:2,sides:2,fam:"bend",tag:["back","legs"],easy:"cross-legged-side-bend",need:["toe",2],c:"Reach up and over your long leg. Keep both hips down."},
 "cross-legged-side-bend":{n:"Cross-legged side bend",a:"back",k:"s",at:2,sides:2,fam:"bend",tag:["back","desk"],c:"One hand down, the other up and over. Breathe into your ribs."},
 "rest":{n:"Rest",a:"back",k:"s",at:2,sides:1,end:1,tag:["back"],c:"Lie down and do nothing at all."},
 /* neck and shoulders, held */
 "puppy-stretch":{v:2,n:"Puppy stretch",a:"shoulders",k:"s",at:1,sides:1,fam:"puppy",tag:["shoulders","back","desk"],easy:"childs-pose",need:["back",1],c:"Hips over knees. Walk your hands out and let your chest melt."},
 "kneeling-prayer-stretch":{v:2,n:"Prayer stretch",a:"shoulders",k:"s",at:1,sides:1,fam:"puppy",tag:["shoulders","back","desk"],g:"chair",c:"Elbows on a chair, palms together. Sink your chest."},
 "cross-body-stretch":{n:"Cross-body stretch",a:"shoulders",k:"s",at:2,sides:2,tag:["shoulders","desk"],c:"Draw your arm across. Keep that shoulder low."},
 "triceps-stretch":{n:"Triceps stretch",a:"shoulders",k:"s",at:2,sides:2,fam:"reach",tag:["shoulders"],c:"Elbow up, hand down your back. Ease it in with your other hand."},
 "neck-tilt":{n:"Ear to shoulder",a:"shoulders",k:"s",at:2,sides:2,tag:["shoulders","desk"],c:"Let the weight of your hand do the work. Don’t pull."},
 "hands-behind-back":{n:"Hands behind back",a:"shoulders",k:"s",at:2,sides:2,fam:"reach",tag:["shoulders"],easy:"behind-back-easy",need:["back",2],c:"One hand over, one hand under. Reach them together."},
 "behind-back-easy":{of:1,n:"Hands behind back, with a towel",a:"shoulders",k:"s",at:2,sides:2,g:"towel",c:"Hold a towel between your hands and walk them closer."},
 "self-hug":{n:"Self hug",a:"shoulders",k:"s",at:2,sides:1,tag:["shoulders","back","desk"],c:"Wrap your arms round and hold your shoulders. Breathe into your back."},
 "wall-chest-stretch":{n:"Wall chest stretch",a:"shoulders",k:"s",at:0,sides:2,tag:["shoulders","desk"],g:"wall",c:"Palm on the wall at shoulder height. Turn slowly away from it."},
 "thread-the-needle":{v:2,n:"Thread the needle",a:"shoulders",k:"s",at:1,sides:2,tag:["shoulders","back","desk"],c:"Slide one arm under you and rest your head down."},
 "forearm-stretch":{v:2,n:"Forearm stretch",a:"shoulders",k:"s",at:1,sides:2,tag:["shoulders","desk"],c:"Arm straight, fingers up. Gently draw them back."},
 /* moving */
 "cat-cow":{n:"Cat-cow",a:"back",k:"m",warm:1,at:1,sides:1,tag:["back","desk"],c:"Round your back up, then let it dip."},
 "open-book":{n:"Open book",a:"back",k:"m",warm:1,at:2,sides:2,fam:"roll",tag:["back","shoulders","desk"],c:"Lie on your side. Open your top arm wide and follow it with your eyes."},
 "standing-side-bend":{n:"Standing side bend",a:"back",k:"m",warm:1,at:0,sides:1,fam:"bend",tag:["back","desk"],c:"Reach up and over, one side then the other."},
 "child-to-cobra":{v:2,n:"Child’s pose to cobra",a:"back",k:"m",at:1,sides:1,fam:"flow",tag:["back","shoulders"],c:"Glide forward into cobra, then sink back."},
 "dog-to-cobra":{n:"Downward dog to cobra",a:"back",k:"m",at:1,sides:1,fam:"flow",tag:["back","legs","shoulders"],easy:"child-to-cobra",need:["toe",2],c:"Hips high, then roll forward and lift your chest."},
 "bird-dog":{v:2,n:"Bird dog",a:"back",k:"m",at:1,sides:2,tag:["back","hips"],c:"Opposite arm and leg, long and level. Take your time."},
 "ninety-ninety-switch":{n:"90/90 switches",a:"hips",k:"m",at:2,sides:1,fam:"ninety",tag:["hips"],c:"Sweep both knees over to one side, then the other."},
 "side-to-side-lunge":{v:2,n:"Side-to-side lunge",a:"hips",k:"m",at:0,sides:1,fam:"side",tag:["hips","legs"],easy:"side-lunge-gentle",need:["squat",2],c:"Sink into one hip, then glide across to the other."},
 "side-lunge-gentle":{v:2,of:1,n:"Side-to-side sway",a:"hips",k:"m",at:0,sides:1,c:"Hands on your thighs. Shift from side to side, staying high."},
 "squat-to-stand":{n:"Squat to stand",a:"legs",k:"m",at:0,sides:1,fam:"squat",tag:["legs","hips"],easy:"sit-to-stand",need:["squat",3],c:"Hold your toes. Sink into a squat, then straighten your legs."},
 "sit-to-stand":{of:1,n:"Sit to stand",a:"legs",k:"m",at:0,sides:1,g:"chair",c:"Lower slowly to a chair, touch, and rise."},
 "lunge-twist":{n:"Lunge with a twist",a:"hips",k:"m",at:1,sides:2,fam:"roll",tag:["hips","back","shoulders"],easy:"open-book",need:["squat",2],c:"One hand down, sweep the other to the ceiling. Follow it with your eyes."},
 "leg-swings":{v:2,n:"Leg swings",a:"hips",k:"m",at:0,sides:2,tag:["hips","legs"],c:"Loose and easy, front to back. Hold a wall if you wobble."},
 "knee-hugs":{n:"Standing knee hugs",a:"hips",k:"m",warm:1,at:0,sides:2,tag:["hips","desk"],c:"Draw your knee up, hold for a breath, let it down."},
 "inchworm":{n:"Inchworm",a:"legs",k:"m",at:0,sides:1,fam:"hinge",tag:["legs","shoulders","back"],easy:"hip-hinge",need:["toe",2],c:"Fold down, walk your hands out, then walk them home."},
 "hip-hinge":{n:"Hip hinge",a:"legs",k:"m",warm:1,at:0,sides:1,fam:"hinge",tag:["legs","back"],c:"Hands on hips, soft knees. Push your hips back, then stand tall."},
 "ankle-rocks":{v:2,n:"Ankle rocks",a:"legs",k:"m",at:1,sides:2,fam:"calf",tag:["legs"],c:"Rock your knee past your toes. Heel stays down."},
 "wall-angels":{n:"Arm slides",a:"shoulders",k:"m",at:0,sides:1,fam:"arms",tag:["shoulders","back","desk"],c:"Elbows bent, slide your hands up, then draw your elbows down."},
 "arm-sweeps":{n:"Arm sweeps",a:"shoulders",k:"m",warm:1,at:0,sides:1,fam:"arms",tag:["shoulders","back"],c:"Sweep both arms wide and high, then float them down."},
 "neck-turns":{n:"Neck turns",a:"shoulders",k:"m",warm:1,at:2,sides:1,tag:["shoulders","desk"],c:"Look over one shoulder, then the other. Go slowly."}
};
/* The flexibility check. k: the drawing to show, a: the area it counts towards, o: answers from tightest to loosest.
   both: done on each side. The drawing shows the left side and is flipped for the right, or the other way round where drawn says so; noflip shows both. */
const TEST = [
 {id:"toe",k:"standing-forward-bend",a:"legs",n:"Toe reach",q:"Legs straight, fold forward. How far do your fingers reach?",o:["Knees","Shins","Ankles","Toes","Palms flat"]},
 {id:"squat",k:"deep-squat",a:"hips",n:"Deep squat",q:"Feet a bit wider than your hips. How low can you sit and stay there?",o:["Above my knees","Level with my knees","Just below my knees","Right down, heels up","Right down, heels flat"]},
 {id:"fly",k:"butterfly",a:"hips",n:"Butterfly",q:"Soles together, sit tall. Where do your knees settle?",o:["Well above my hips","Just above my hips","Level with my hips","Just off the floor","On the floor"]},
 {id:"twist",k:"seated-twist",a:"back",both:1,drawn:"right",n:"Seated twist",q:s=>`Sit tall and turn to your ${s}. How far round can you see?`,o:["Not quite to the side","Straight to the side","Just past the side","Nearly behind me","Right behind me"]},
 {id:"neck",k:"neck-turns",a:"shoulders",both:1,noflip:1,n:"Head turn",q:s=>`Shoulders still, look to your ${s}. Where does your chin get to?`,o:["Less than halfway","Halfway to my shoulder","Most of the way","Almost over my shoulder","Right over my shoulder"]},
 {id:"back",k:"hands-behind-back",a:"shoulders",both:1,n:"Hands behind back",q:s=>`${s==="left"?"Left":"Right"} hand over, the other hand under. How close do they get?`,o:["More than a hand apart","About a hand apart","A few fingers apart","Fingertips touch","Fingers hook together"]}
];
const clip = k => EX[k].v ? k + "-" + EX[k].v : k;
