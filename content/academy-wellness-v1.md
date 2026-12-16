# SHIFTUP Academy and Wellness: flow and content v1

## Decisions (16 Dec 2026)

Ishwar's answers, applied throughout this file:

1. **Pass and unlock.** The pass mark is 70 out of 100. A lesson passes when Theory is done, Practical is done and the Analysis score is at least 70. Retries are unlimited. Levels lock until the previous level is complete: Foundation, then Club, then Performance. All lessons inside an unlocked level are open.
2. **Fielding.** Analysis gets three new types: Throw, Catch and Ground fielding. Fielding lessons use them in the Practical film step.
3. **Adult bowling workload.** Adults use the ECB 18-19 band, clearly labelled as guidance only and not an ECB adult rule.
4. **Under-13s.** A parent or guardian must say yes before an U11-U13 player films. Clips stay private to the player and their linked coach.
5. **Bowling actions.** Side-on, front-on and semi-open actions are all accepted. The Academy coaches consistency and does not force one action. The wording "shoulders closed" stays wherever the action is described.

Still open: which junior pitch lengths and ball weights to use (former question 4). Law wording, length bands, fitness and recovery advice, and the junior pitch and ball figures stay marked UNVERIFIED.

## 1. Decisions already made by Ishwar

- Academy serves juniors and adults, split by age band: U11-U13, U14-U17, Adult. Age band changes wording, drill sizes, distances and load, not the structure. Each lesson is written once with short per-band notes.
- Structure: Levels (Foundation, Club, Performance) > Tracks (Batting, Bowling pace and spin, Fielding with keeping basics at Club, Game sense) > Lessons.
- Every lesson has two parts: THEORY (understand the game) and PRACTICAL (do it and film it). A lesson is passed when both parts are done and the filmed drill gets a pass score in Analysis. There is no quiz; the theory ends with 2-3 match scenarios instead.
- Illustrations are realistic (real players, never stick figures or cartoons). Nothing is generated here: each lesson has illustration briefs.
- Use correct cricket terms: shoulders closed, head over front knee, high front arm, braced front leg, soft hands, playing late, under the eyes.
- Wellness has exactly: Overview, Mental Skills, My Routine, Recovery and workload, Fitness, Support. No Sharing section, no More tools list. Support appears once in the list, plus one cream Need to talk to someone? card on Overview.
- Under 18: Fitness is bodyweight only. Nothing asks for health details beyond the 1-5 check-in.

## 2. Flows (screen > tap > screen)

### 2.1 Academy

Lesson flow with the Theory and Practical split:

```
Lesson overview
  > Theory (about 4 min): How it works > When to use it > The Law > What the best do > Illustration > 2-3 match scenarios > Theory done
  > Practical (about 15 min): 3 coaching points > Fault and fix > Illustration > Drill > Film this in Analysis > Score back
  > Both done + Analysis score 70/100 or more = Lesson passed > Next lesson
```

**First time**: Tap Academy > Ask age in years > Pick age band: U11-U13, U14-U17 or Adult (suggested from age) > Academy home  
_Asked once; changeable in Profile. Age in years is required for the ECB bowling limits. Club and Performance are locked until the previous level is complete._

**Find a lesson**: Academy home: 3 level cards with progress (locked levels show a lock and what to finish first) > Level: 4 track cards > Track: 5 lessons in order > Lesson overview: Theory, then Practical

**Theory (about 4 minutes)**: How it works > When to use it > The Law (if one applies) > What the best do > Illustration > 2-3 match scenarios > Theory done

**Practical (about 15 minutes)**: 3 coaching points > Common fault and fix > Illustration > Drill: set-up, reps, progression > Film this in Analysis > Score comes back to the lesson

**Lesson complete**: Theory done > Practical done > Analysis score at least 70 > Lesson passed: next lesson  
_All three must be true. Score below 70: the lesson stays open, shows the top fault and the same drill. Retries are unlimited._

**Filming, U11-U13**: Film this in Analysis > Parent or guardian consent screen (first time only) > Camera

**Level finished**: Last lesson of a level passed > Level complete > Next level unlocks (Club after Foundation, Performance after Club)

**From Analysis**: Analysis result: Fix card shows top fault > Tap Recommended lesson > Lesson overview

Screens and states:

| Screen | What it shows |
|---|---|
| A0 Age and age band picker | Age in years (required), then U11-U13, U14-U17, Adult. First time only. |
| A0b Guardian consent (U11-U13) | Before the first film: a parent or guardian says yes. Clips stay private to the player and their linked coach. |
| A1 Academy home | 3 level cards with progress rings and one Continue button. Locked levels show a lock. |
| A2 Level | 4 track cards with progress. |
| A3 Track | 5 lessons in order. Each shows two small marks: Theory and Practical. |
| A4 Lesson overview | Goal, why it matters, and the two parts. |
| A5 Theory | Swipe through cards. Ends with 2-3 scenarios. |
| A6 Scenario result | Right and wrong answers explained. Retry allowed. |
| A7 Practical | Points, fault and fix, drill, band note. |
| A8 Film step | Opens the camera with the angle guide. Links to the matching Analysis type: batting shot, bowling, or Throw, Catch, Ground fielding. U11-U13 players see the consent screen first. |
| A9 Lesson complete | Quiet animated tick, score out of 100, next lesson, link to the Fix card. When the last lesson of a level passes, the next level unlocks. |

States:

- **Empty: new player, nothing passed**: Rings at 0. One clear button: Start Foundation Batting 1. Foundation is open; Club and Performance are locked.
- **Locked level tapped (Club or Performance)**: Calm lock message: Finish Foundation to unlock Club (or Finish Club to unlock Performance). Shows progress towards it.
- **Theory done, Practical not started**: Theory tick shown. Button reads Start practical.
- **U11-U13, first film**: Before the camera opens, a parent or guardian consent screen: A grown-up needs to say yes before you film. Buttons: Ask a grown-up, Not now. Not now: the lesson waits, Theory and Practical text stay readable. Clips stay private to the player and their linked coach.
- **U11-U13, consent given**: Consent is stored once. Later films go straight to the camera.
- **No clip yet at the film step**: No clip yet. Film your drill, then come back. Opens the camera with the camera-angle guide.
- **Analysis still processing**: Reading your clip. You can leave; the lesson updates when it is ready.
- **Score below 70**: Not yet. Your top fix is [fault]. Try the drill again. Both parts stay done; only a new clip is needed. Retries are unlimited.
- **Level complete**: Quiet finish screen: level name, lessons passed, Next level unlocked. Next level is highlighted on Academy home.
- **Offline**: Theory and drill text still open. Film step says it needs a connection to analyse.

### 2.2 Wellness

**First time**: Tap Wellness > One calm intro: short check-ins, you choose what to do > Wellness home: 6 sections  
_Age in years comes from the Academy first-time step. If it is missing, ask here._

**Overview**: Today's check-in: 4 taps (1-5) > Trend chart + one tip > Cream card: Need to talk to someone? > Support

**Mental Skills**: List of 6 skills > Skill: what it is, how (under a minute), when > Try it: 60-second guide

**My Routine**: Choose Pre-match or Pre-net > Tap blocks to add, drag to order > Save > Match day: checklist on Home and Wellness

**Recovery and workload**: Sleep, hydration, cool-down > Bowler workload (only if you bowl; by age in years, adults get the 18-19 figures labelled guidance only) > Red flags: tell your coach or physio

**Fitness**: 4 sessions > Session: warm-up, exercises, cool-down > Mark done

**Support**: Support list (5 rows) > Tap to call or text

States:

- **Overview, check-in not done**: 4 rows of five dots. Skip is allowed.
- **First check-in ever**: Trend chart says: Your trend starts after 3 check-ins. Tip still shows.
- **Low scores several days**: Three days running at 2 or below on Mood or Stress: the cream card moves to the top, and the tip says talking helps. No diagnosis.
- **My Routine, nothing saved**: Two starter routines to take as they are or edit.
- **Match day, routine saved**: Checklist card at the top of Home and Wellness. Ticks save for the day.
- **Recovery, player does not bowl**: Workload card hidden. Can be switched on in Recovery.
- **Recovery, adult bowler**: Tables show the 18-19 figures with the label Guidance only. Not an ECB rule for adults.
- **Age in years missing**: Ask for it once before showing the workload tables.
- **Support, no welfare officer added**: Your club has not added a welfare officer yet. Ask your coach or club.

## 3. Academy

### 3.1 Age bands

- **U11-U13**: soft or light ball, shorter distances, fewer reps, simple words, bodyweight only. A parent or guardian must say yes before filming. Clips stay private to the player and their linked coach.
- **U14-U17**: hard or tennis ball, mid distances, bodyweight only.
- **Adult**: full distances and normal reps. Optional light load only in Wellness Fitness, and only for adults. Bowling workload uses the 18-19 band as guidance only.

### 3.2 Lesson layout

**Theory**: why it works (simple biomechanics and physics), when to use it (situation, field, pitch, bowler type), the Law if one applies (with MCC link), what top players do (general terms), illustration brief (for example a field diagram on a realistic ground), 2-3 match scenarios.

**Practical**: 3 coaching points, 1 common fault and its fix, illustration brief, 1 drill (set-up in metres, reps, one progression), per-band notes, then the Analysis film step. A lesson passes when Theory is done, Practical is done and the score is 70 or more. Retries are unlimited.

### 3.3 Curriculum map (all 3 levels)

#### Foundation (fully written in 3.4)

**Batting**

- academy.foundation.batting.L1 **Grip, stance and balance**: Stand still and balanced with both hands working as a pair.
- academy.foundation.batting.L2 **Backlift and still head**: Lift the bat straight and keep your head still.
- academy.foundation.batting.L3 **Forward defence**: Block a full ball with a straight bat and soft hands.
- academy.foundation.batting.L4 **The straight drive**: Drive a full ball straight along the ground.
- academy.foundation.batting.L5 **Leaving well**: Leave balls outside off calmly and know which you must play.

**Bowling**

- academy.foundation.bowling.L1 **Holding the ball**: Learn the seam grip and the spinner's grip.
- academy.foundation.bowling.L2 **Run-up rhythm and the jump**: Run in smoothly, jump and land balanced behind the crease.
- academy.foundation.bowling.L3 **High front arm and braced front leg**: Build a strong base and a tall action.
- academy.foundation.bowling.L4 **Hit a line and length**: Land the ball on a target on a good length.
- academy.foundation.bowling.L5 **Spin basics: release and flight**: Release with the fingers and give the ball some air.

**Fielding**

- academy.foundation.fielding.L1 **Ready position and watching the ball**: Be on your toes and moving as the bat hits the ball.
- academy.foundation.fielding.L2 **Ground fielding: the long barrier**: Stop the ball with a solid body line.
- academy.foundation.fielding.L3 **Catching with soft hands**: Catch high and low balls with cupped, giving hands.
- academy.foundation.fielding.L4 **Overarm throwing**: Throw flat and accurate to the stumps.
- academy.foundation.fielding.L5 **Backing up**: Back up every throw so a miss never costs runs.

**Game sense**

- academy.foundation.gamesense.L1 **How the game works**: Know how runs and wickets happen and why every ball matters.
- academy.foundation.gamesense.L2 **Reading the field**: See the gaps and choose where to hit.
- academy.foundation.gamesense.L3 **Calling and running between wickets**: Call clearly and run safe singles.
- academy.foundation.gamesense.L4 **Extras and the umpire's signals**: Know no-ball, wide, bye and leg bye.
- academy.foundation.gamesense.L5 **Simple plans for match situations**: Pick a sensible plan from score, overs and wickets.

#### Club (titles and goals only for now)

**Batting**

- academy.club.batting.L1 **Front-foot drives: cover and on-drive**: Hit full balls into the gaps on both sides.
- academy.club.batting.L2 **Back-foot defence and punch**: Play the shorter ball late and under the eyes.
- academy.club.batting.L3 **Pull and hook**: Play the short ball in front of the body, with control.
- academy.club.batting.L4 **The cut**: Cut a short, wide ball square of the wicket.
- academy.club.batting.L5 **Sweep and playing spin**: Use your feet and the sweep to take spin on.

**Bowling**

- academy.club.bowling.L1 **Seam position and swing**: Hold the seam upright and make it swing.
- academy.club.bowling.L2 **A repeatable action when tired**: Keep the same jump and landing late in a spell.
- academy.club.bowling.L3 **Stock ball and a slower ball**: Add one change of pace without changing your action.
- academy.club.bowling.L4 **Spin: turn, drift and flight**: Make the ball dip, drift and turn on purpose.
- academy.club.bowling.L5 **Control under pressure**: Hit your target when the batter attacks.

**Fielding**

- academy.club.fielding.L1 **Close catching: slip and short leg**: Stay low, watch the edge and take sharp chances.
- academy.club.fielding.L2 **Boundary fielding**: Slide, stop and throw from the deep.
- academy.club.fielding.L3 **Direct hits**: Hit the stumps from 15 m.
- academy.club.fielding.L4 **Keeping basics: stance and taking the ball**: Stand up and stay down, hands soft, head still.
- academy.club.fielding.L5 **Keeping: footwork and stumpings**: Move your feet first and take the ball by the stumps.

**Game sense**

- academy.club.gamesense.L1 **Setting a field as a captain**: Set attacking and defensive fields for a plan.
- academy.club.gamesense.L2 **Playing the pitch**: Read pace and bounce in the first few balls.
- academy.club.gamesense.L3 **Rotating the strike**: Keep the score moving with singles and twos.
- academy.club.gamesense.L4 **Bowling plans for different batters**: Make a plan for a driver, a cutter or a puller.
- academy.club.gamesense.L5 **Laws in play: LBW, run out, stumped**: Know when you are out, and when you are not.

#### Performance (titles and goals only for now)

**Batting**

- academy.performance.batting.L1 **Scoring areas and shot plans**: Know your scoring zones and your plan for each ball.
- academy.performance.batting.L2 **Playing pace: bounce, swing and seam**: Handle high pace and the new ball.
- academy.performance.batting.L3 **Lofted drives and sweeps against spin**: Hit over the infield with control.
- academy.performance.batting.L4 **Building an innings in phases**: Choose a plan for the start, middle and end.
- academy.performance.batting.L5 **Finishing: yorkers and the death overs**: Score from the last few overs against full balls and yorkers.

**Bowling**

- academy.performance.bowling.L1 **The yorker**: Land the ball at the batter's toes by plan.
- academy.performance.bowling.L2 **Slower balls and variations**: Hide a change of pace until you want it.
- academy.performance.bowling.L3 **Wrist spin: leg-break and googly**: Learn the basics of wrist-spin variations.
- academy.performance.bowling.L4 **Bowling in the powerplay and at the death**: Plan an over for a field.
- academy.performance.bowling.L5 **Bowling under pressure**: Stay on your routine when the match is tight.

**Fielding**

- academy.performance.fielding.L1 **Keeping to pace and spin**: Take clean, quick balls standing up and back.
- academy.performance.fielding.L2 **High catches in the outfield**: Judge a ball in the air under pressure.
- academy.performance.fielding.L3 **Relay throws**: Get the ball in from the deep fast.
- academy.performance.fielding.L4 **Inner-ring fielding in the powerplay**: Pick up and throw in one move.
- academy.performance.fielding.L5 **Run-out mastery**: Take the throw and break the stumps cleanly.

**Game sense**

- academy.performance.gamesense.L1 **Field settings: powerplay, middle, death**: Set the field to the plan and the rules.
- academy.performance.gamesense.L2 **Captaincy: bowling changes**: Pick the right bowler for the right moment.
- academy.performance.gamesense.L3 **Matchups and the opposition**: Plan for a batter or bowler you have studied.
- academy.performance.gamesense.L4 **Decisions under pressure**: Decide quickly when the match is on the line.
- academy.performance.gamesense.L5 **Formats: T20, one-day and longer games**: Change your plan for the format and the Laws in play.

Game sense has extra theory depth at every level: reading the field, match situations and the Laws in play (extra Deeper notes in each Game sense lesson).

### 3.4 Foundation lessons (fully written)

#### Foundation: Batting

##### academy.foundation.batting.L1: Grip, stance and balance

**Goal:** Stand still and balanced with both hands working as a pair.  
**Why it matters:** Every shot starts here. A steady base keeps your eyes still and your body ready to move either way.

**THEORY**

- **How it works:** Your hands make a V with the thumb and first finger. Line both Vs up between the splice and the outside edge of the bat, so the hands work as a pair and the bat face stays straight. Feet about shoulder-width apart, knees a little bent and weight on the balls of your feet keeps your centre of mass low and inside your base, so you can move forward or back fast. A still head gives your eyes a steady picture, so you judge line and length better.
- **When to use it:** Every ball. Against pace, stand a little taller and stiller. Against spin, some players stand more relaxed. Pick one routine and keep it. Take guard so you know where your stumps are and which balls to leave.
- **The Law:** No Law applies. No Law covers your stance. The umpire gives you your guard so you know where the stumps are.
- **What the best do:** Look at any good batter as the bowler lets go: still, level-eyed, relaxed in the hands. Different stances, same calm base.
- **Theory illustration brief:** Real batter on a real pitch. Camera 1: front-on from the bowler's end at eye height. Camera 2: side-on from cover. Moment: bowler's release. Highlight: level eyes, front shoulder pointing at the bowler (shoulders closed), both Vs of the grip.
- **Match scenarios:**
  1. The bowler starts to run in. Where should your head be?  
     _Answer:_ Still, eyes level, both eyes looking down the pitch, over the line of the ball.
  2. Your weight is on your heels when the ball is bowled. What happens?  
     _Answer:_ You are slow to move forward, may fall away and play across the line.
  3. Why take guard?  
     _Answer:_ So you know where your stumps are and can judge which balls are heading for them.

**PRACTICAL**

1. Grip: both Vs between the splice and the outside edge. Firm, not tight, like holding a small bird.
2. Feet shoulder-width apart, knees soft, weight on the balls of your feet.
3. Shoulders closed, head still, both eyes level looking down the pitch.

- **Common fault:** Gripping tight with the hands apart, and the chest facing the bowler.
- **Fix:** Relax to about half grip pressure. Point your front shoulder at the bowler so your shoulders are closed. Check in a mirror.
- **Practical illustration brief:** Same two cameras as the theory. Moment: stance, before the bowler moves. Highlight: V of the hands, front shoulder, head position.
- **Drill:** Set-up: Stand side-on to a mirror, or a phone 6 m away. Tap the bat twice, settle, freeze in your stance for 3 seconds. Reps: 3 sets of 10 stance resets, 30 seconds rest. Progression: A partner feeds underarm from 8 m. Stay still in your stance until the ball is released.
- **By age band:** U11-U13: Light bat, soft ball, partner feeds from 5 m. U14-U17: Partner feeds from 8 m. Adult: Partner or machine feeds from 10 m.
- **Film this in Analysis:** Analysis > Batting > Defence. Film side-on from cover. Score looks at stance and head.
- **Passed when:** Theory done, Practical done, and the filmed drill is 70 or more.

##### academy.foundation.batting.L2: Backlift and still head

**Goal:** Lift the bat straight back and keep your head still.  
**Why it matters:** A straight backlift gives a straight swing. A still head lets you see the ball properly.

**THEORY**

- **How it works:** The bat swings like a pendulum. If it goes back straight it comes down on the same line, so the face meets the ball square. If it goes back towards gully it comes down across the ball and you hit across the line. Your eyes work like a camera: when your head moves, the picture shakes and you judge the line later.
- **When to use it:** Every ball. Against pace many players lift higher for power and time. Against spin or on a slow pitch, lift lower and play later. Slower and lower pitch means play later.
- **The Law:** No Law applies. No Law covers backlift.
- **What the best do:** Good batters have the bat at the top of the backlift as the ball is released, then wait. They do not rush.
- **Theory illustration brief:** Real batter, front-on and side-on from the bowler's release. Moment: top of the backlift. Highlight: bat pointing towards the stumps or first slip, still head, hands close to the body.
- **Match scenarios:**
  1. Your bat goes back towards gully. What might happen?  
     _Answer:_ It comes down across the line. You hit across the ball and risk an edge or an LBW.
  2. The pitch is slow and holds the ball up. What changes?  
     _Answer:_ Play a little later and lower. Wait for the ball.

**PRACTICAL**

1. Take the bat back straight, towards the stumps or first slip. Hands close to the body.
2. Keep your head still as the bat goes back. Chin level.
3. Reach the top just as the ball is released, and wait.

- **Common fault:** The bat goes back towards gully and the head falls to the off side.
- **Fix:** Take the bat up over the stumps. Say up, still. Practise in front of a mirror.
- **Practical illustration brief:** Side-on camera. Moment: top of the backlift. Highlight: the line of the bat and a vertical line through the head.
- **Drill:** Set-up: Put a cone behind you on the line of off stump, 1 m behind the crease. The bat goes up straight and does not touch it. Reps: 3 sets of 10 slow backlifts, then 10 with a partner feed. Progression: Feed from 8 m and add the forward defence from the next lesson.
- **By age band:** U11-U13: Cone at 0.7 m. Soft ball feeds from 5 m. U14-U17: Cone at 1 m. Feeds from 8 m. Adult: Cone at 1 m. Feeds from 10 m.
- **Film this in Analysis:** Analysis > Batting > Defence. Side-on from cover. Score looks at bat path and head.
- **Passed when:** Theory done, Practical done, and the filmed drill is 70 or more.

##### academy.foundation.batting.L3: Forward defence

**Goal:** Block a full ball with a straight bat, head over front knee, soft hands.  
**Why it matters:** It keeps you in. A good forward defence is the base of every front-foot shot.

**THEORY**

- **How it works:** A straight bat covers the line of the stumps. Head over the front knee puts your eyes over the line of the ball and keeps your balance forward. Soft hands let the ball's energy go into the bat and then drop dead: a longer contact time means a softer push-back. Keeping the bat close to the pad leaves no gap.
- **When to use it:** Balls that are full or on a good length and heading for the stumps. The new ball. A tough spell. A seaming or turning pitch. Close fielders in front of the bat mean you want to keep it on the ground.
- **The Law:** [Law 36 Leg before wicket](https://www.lords.org/mcc/the-laws/leg-before-wicket) (S7). Put your pad out without a bat and the ball would have hit the stumps, and you can be out LBW. The ball must not have pitched outside leg stump, and the impact must be in line with the stumps (if you play a shot, impact outside off stump is not out). Bat first, pad next to it.
- **What the best do:** The best players do not lunge. They step to the pitch of the ball, head over the knee, bat in front of the pad, hands soft.
- **Theory illustration brief:** Real batter on a grass pitch, side-on from cover and front-on from the bowler's end. Moment: contact. Highlight: head over front knee, bat in front of pad, ball dropping at the feet. Second image: field diagram on a real ground with close fielders and the batter's gaps marked.
- **Match scenarios:**
  1. A full ball on the stumps. You push your pad out and miss. What can happen?  
     _Answer:_ You can be out LBW if it would have hit the stumps and pitched in line or on the off side. Bat first, pad close behind.
  2. A seamer is hitting the seam on a green pitch. Two slips and a gully. What is the plan?  
     _Answer:_ Defend the ball on the stumps, leave outside off, keep hands soft and wait for the loose ball.

**PRACTICAL**

1. Front foot to the pitch of the ball, toe pointing down the pitch or a little towards cover. Head over front knee.
2. Bat comes down in front of the front pad, bat first and pad behind. No gap.
3. Soft hands: top hand guides, bottom hand loose. The ball drops near your front foot.

- **Common fault:** The head falls away to the off side and the bat pushes at the ball with hard hands.
- **Fix:** Look at the ball, put your nose over your front toe, and hold the finish for two seconds with the bat in front of the pad.
- **Practical illustration brief:** Side-on. Moment: contact. Highlight: nose over toe, bat beside the pad, relaxed top hand.
- **Drill:** Set-up: Partner feeds underarm from 8 m. A cone on off-stump line 1 m in front of the crease; front foot and bat finish next to it. A ring or hoop 2 m in front as the landing zone. Reps: 3 sets of 8 balls. Keep the ball inside the ring. Progression: Feeder uses a bounce, then adds a fielder in the ring.
- **By age band:** U11-U13: Soft ball, feeds from 5 m, ring 1.5 m. U14-U17: Hard or tennis ball, feeds from 8 m. Adult: Hard ball, feeds from 10 m or a machine.
- **Film this in Analysis:** Analysis > Batting > Defence. Side-on from cover. Score uses head position, bat path and finish.
- **Passed when:** Theory done, Practical done, and the filmed drill is 70 or more.

##### academy.foundation.batting.L4: The straight drive

**Goal:** Drive a full ball straight along the ground.  
**Why it matters:** The most reliable scoring shot against a full ball, and one of the safest because the ball stays on the ground.

**THEORY**

- **How it works:** The bat swings like a pendulum. Meet the ball when the bat is moving straight and the face is square, and the ball goes straight. Hit it at the bottom of the swing and it stays down; hit it too early and it goes up. A braced front leg and head over the knee keep your body balanced as the bat comes through.
- **When to use it:** Full balls on the stumps or just outside off. Against pace on a good pitch, or full spin you can reach. If mid-off and mid-on are up, drive along the ground between them. If a fielder is deep, take a single.
- **The Law:** [Law 19 Boundaries](https://www.lords.org/mcc/the-laws/boundaries) (S7). A shot along the ground that reaches the boundary scores 4. A shot over the boundary without touching the ground scores 6. A ball in the air can be caught (Law 33), so keep it down until you are set.
- **What the best do:** The best drivers lead with the front shoulder, hit the ball under their eyes and finish balanced, bat high over the front shoulder.
- **Theory illustration brief:** Real batter, front-on and side-on. Moment: contact, then the finish. Highlight: head over front knee, hands leading, straight bat line, balance. Second image: field diagram on a real ground showing the straight-drive zone between mid-off and mid-on, two fielders up and two back.
- **Match scenarios:**
  1. Third over, mid-off and mid-on both up. The bowler pitches full on off stump. What is your option?  
     _Answer:_ Drive along the ground between them. A ball on the ground cannot be caught.
  2. A full ball is well outside off and swinging away. Do you drive?  
     _Answer:_ No, or only with care. Driving away from your body risks an edge. Leave it, or wait for one closer.
  3. You drive and the ball bounces once before the rope. How many?  
     _Answer:_ 4. It reached the boundary along the ground (Law 19).

**PRACTICAL**

1. Head over front knee, front foot to the pitch of the ball, shoulders closed.
2. High backlift, high elbow. Hands lead the bat through a straight line.
3. Finish with the bat high over the front shoulder, head still, balanced.

- **Common fault:** The front foot goes across and the bat swings across the line (hitting to mid-wicket).
- **Fix:** Step straight towards the bowler. Swing down the line of the ball. Finish pointing to where the ball is going.
- **Practical illustration brief:** Front-on and side-on. Moment: contact and finish. Highlight: front foot direction, bat path, finish position.
- **Drill:** Set-up: Feeder underarm from 10 m. Two cones 3 m apart, 12 m straight behind the feeder, as a goal. Reps: 3 sets of 8 balls. A point for each ball through the goal along the ground. Progression: Feeder bounces the ball, then adds a fielder at mid-off.
- **By age band:** U11-U13: Soft ball, feeds from 6 m, goal 3 m wide at 8 m. U14-U17: Feeds from 10 m, goal at 12 m. Adult: Feeds from 12 m, goal 2.5 m wide at 15 m.
- **Film this in Analysis:** Analysis > Batting > Drive. Film side-on and front-on. Score looks at head, front foot, bat path and finish.
- **Passed when:** Theory done, Practical done, and the filmed drill is 70 or more.

##### academy.foundation.batting.L5: Leaving well

**Goal:** Leave balls outside off calmly, and know the ones you must play.  
**Why it matters:** Good batters leave a lot. Every ball you leave well is a ball that cannot get you out.

**THEORY**

- **How it works:** A ball outside off stump that swings or seams away can only get you out if you chase it. Lifting the bat up and away and keeping your head still takes the bat out of its path. Your eyes follow the ball until it is in the keeper's gloves, so you spot the one that comes back.
- **When to use it:** Balls well outside off stump, especially with the new ball or on a seaming pitch. Watch the fifth-stump line: a ball outside it is usually a leave. If the ball is on the stumps or could swing back in, play it.
- **The Law:** [Law 36 Leg before wicket](https://www.lords.org/mcc/the-laws/leg-before-wicket) (S7). You can be out LBW even if you offer no shot: if the ball pitches in line or on the off side, hits you in line with the stumps and would hit them, you are out. A ball left far outside off can be called wide (Law 22). You can still be bowled (Law 32) if a left ball comes back in.
- **What the best do:** Top players leave without fuss. The bat goes up and away, the head stays still and they watch the ball all the way.
- **Theory illustration brief:** Real batter: front-on from the bowler's end, and slow-motion side-on from the keeper. Moment: ball passing outside off, bat raised. Highlight: bat above the line of the ball, head still, eyes on the ball. Second image: field diagram showing the fifth-stump channel on a real pitch.
- **Match scenarios:**
  1. A ball pitches well outside off and you leave it. Any danger?  
     _Answer:_ Not from that ball. It may be called wide if very far out. Judge off stump carefully.
  2. You leave a ball that pitched in line and hits your pad in line with the stumps. Can you be out?  
     _Answer:_ Yes. LBW, even without a shot (Law 36).
  3. New ball, fifth-stump line, swinging in the air. What do you do?  
     _Answer:_ Leave it if it is outside off. Keep your eyes on it. Watch for the one that comes back.

**PRACTICAL**

1. Decide early with your eyes: where is off stump, and is the ball outside it?
2. Lift the bat up and over the ball, hands close to your body. Head still, eyes on the ball into the keeper's gloves.
3. Stay balanced, shoulders closed. Do not poke at it.

- **Common fault:** A half-shot: the bat dangles and meets the ball with hard hands.
- **Fix:** Commit to a full leave or a full shot. Say leave out loud as the ball passes.
- **Practical illustration brief:** Front-on from the bowler's end. Moment: ball passing outside off, bat raised. Highlight: bat position against the ball's line, still head.
- **Drill:** Set-up: Two cones: one at off stump, one 40 cm outside it. Feeder throws from 12 m: 6 balls outside the second cone, 6 on the stumps. Reps: 3 sets of 12 balls. Say leave, or play defence. Progression: Feeder mixes in balls that swing back. Add a keeper to take the leaves.
- **By age band:** U11-U13: Soft ball, feeds from 6 m, cone at 30 cm. U14-U17: Feeds from 10 m, cone at 35 cm. Adult: Feeds from 12 m, cone at 40 cm.
- **Film this in Analysis:** Analysis > Batting > Leave. Film front-on and from behind the stumps. Score looks at bat position, head and balance.
- **Passed when:** Theory done, Practical done, and the filmed drill is 70 or more.

#### Foundation: Bowling

##### academy.foundation.bowling.L1: Holding the ball

**Goal:** Learn the seam grip and the spinner's grip.  
**Why it matters:** The grip decides how the ball leaves your hand. A good hold gives control and a ball that does something.

**THEORY**

- **How it works:** For pace, the first two fingers sit on top of the seam and the thumb underneath. A ball released with the seam upright spins backwards and stays steady in flight, and the seam bites the pitch. For spin, the first finger lies along the seam and the fingers snap over the top. The spin moves air differently on each side of the ball, so it can dip and curve, and the pitch grips it and turns it.
- **When to use it:** Seam up with the new ball and on pitches that help seam. Spin on a dry or dusty pitch or an old ball. On a flat pitch, seam alone does little, so be ready to change plans.
- **The Law:** No Law applies. No Law covers the grip.
- **What the best do:** Bowlers hold the ball in the fingers, not the palm, with a relaxed wrist, and check the seam in the hand before the run-up.
- **Theory illustration brief:** Close-up real photo of a hand holding a red ball in the seam grip, then the spin grip. Camera: macro from the side, then from above. Moment: before release. Highlight: finger positions along the seam, the gap between ball and palm.
- **Match scenarios:**
  1. You want to swing the ball. What does the seam need to do?  
     _Answer:_ Stay upright and angled the way you want it to swing, with steady backspin.
  2. The pitch is dry and crumbling. Which grip may help?  
     _Answer:_ The spinner's grip, to turn the ball off the dry surface.

**PRACTICAL**

1. Hold the ball in the fingers, with a small gap between ball and palm.
2. Pace: first two fingers on top of the seam, thumb under. Spin: first finger along the seam, fingers over the top.
3. Keep your wrist relaxed. A tight grip slows the ball and hurts the action.

- **Common fault:** Holding the ball deep in the palm, so there is no snap.
- **Fix:** Hold the ball out in your fingers and look for daylight between ball and palm.
- **Practical illustration brief:** Same macro shots. Moment: the hold and the release. Highlight: the gap and the seam angle.
- **Drill:** Set-up: Pass the ball hand to hand in the grip. Then underarm toss to a partner 5 m away, seam upright. Reps: 3 sets of 10 tosses. Partner calls upright or wobble. Progression: Bowl from a standing release with a 3-step run towards a cone 10 m away.
- **By age band:** U11-U13: Soft or light ball, toss from 4 m. U14-U17: Toss from 5 m, bowl from 8 m. Adult: Toss from 5 m, bowl from 10 m.
- **Film this in Analysis:** Analysis > Bowling (pace) or Bowling (spin). Film side-on at the umpire's end. Score looks at wrist and hand at release.
- **Passed when:** Theory done, Practical done, and the filmed drill is 70 or more.

##### academy.foundation.bowling.L2: Run-up rhythm and the jump

**Goal:** Run in smoothly, jump and land balanced behind the crease.  
**Why it matters:** A smooth run-up and a balanced jump give you speed and accuracy, and a legal landing.

**THEORY**

- **How it works:** You build speed in the run-up and the jump carries that speed into the delivery. The jump goes up and a little forward, not out, so you land in balance with the back foot parallel to the crease and shoulders closed. Bowlers land shoulders closed, front-on or semi-open: all three are fine if you repeat the same action every ball. Land off balance and the body twists, so the ball is released early or late.
- **When to use it:** Every ball. In a long spell a smooth run-up saves energy. On a slow pitch you may need more effort. On a wet or slippery run-up, shorten the run and stay in balance.
- **The Law:** [Law 21 No ball](https://www.lords.org/mcc/the-laws/no-ball) (S7). It is a no-ball if your front foot lands beyond the popping crease, or if your back foot touches or goes outside the return crease at landing. The batting side gets a run, and the ball is bowled again. A batter cannot be bowled, LBW, caught or stumped off a no-ball. A free hit after a no-ball is a playing condition, not a Law.
- **What the best do:** Great bowlers repeat the same run-up and the same jump every ball. Their feet land on the same marks.
- **Theory illustration brief:** Real bowler on grass. Camera: side-on from the umpire's position at waist height, and from behind. Moment: the jump and back-foot landing. Highlight: back foot inside the return crease, head level, shoulders closed (a front-on or semi-open bowler is shown from behind as well, to show their own action repeated).
- **Match scenarios:**
  1. Your front foot lands over the popping crease. What is the call?  
     _Answer:_ No-ball (Law 21). The batting side gets a run and the ball is bowled again.
  2. The run-up is wet and slippery. What do you do?  
     _Answer:_ Shorten the run, keep the rhythm, land balanced and stay behind the crease.

**PRACTICAL**

1. Run in smoothly and tall. Same steps every time. Count them.
2. Jump up and slightly forward. Land with the back foot parallel to the crease, shoulders closed. If your natural action is front-on or semi-open, keep that action; what matters is that you repeat it every ball.
3. Head level, eyes on the target at landing.

- **Common fault:** Running too fast and landing off balance, so the front foot goes over the crease.
- **Fix:** Take two steps off the run-up. Mark your start and landing spot with cones.
- **Practical illustration brief:** Side-on and from behind. Moment: jump and landing. Highlight: back foot in the return crease, hip and shoulder line.
- **Drill:** Set-up: Mark your run-up with two cones. Place a cone just behind the popping crease for the front foot. Bowl at a target stump from the full pitch. Reps: 3 sets of 6 balls. A point for each ball with the front foot behind the cone. Progression: Bowl 12 balls without a no-ball.
- **By age band:** U11-U13: Shorter run (5 to 8 steps). Pitch length per league (S8, UNVERIFIED as current). U14-U17: 8 to 12 steps. Full pitch. Adult: Your normal run-up. Full pitch.
- **Film this in Analysis:** Analysis > Bowling (pace). Film from behind and side-on at the umpire's position. Score looks at jump, landing and balance. Side-on, front-on and semi-open actions are all accepted; the score rewards consistency, not one action.
- **Passed when:** Theory done, Practical done, and the filmed drill is 70 or more.

##### academy.foundation.bowling.L3: High front arm and braced front leg

**Goal:** Build a strong base and a tall action.  
**Why it matters:** A braced front leg and a high front arm turn run-up speed into ball speed, and they protect your back.

**THEORY**

- **How it works:** The front leg lands firm like a post. Your body moves over it and rotates, so run-up speed passes to the hips, then chest, then arm, then the ball: a chain, like a whip. A high front arm pulls the chest round and keeps the head up. The ECB says fast bowling puts about three times your body weight through the lower back on every ball (S2), so a sound action matters.
- **When to use it:** Every ball for pace bowlers. In junior hard-ball matches the ECB limits overs per spell and per day. Ages 12 and 13 can bowl 5 overs a spell and 10 a day, for example (S1). Know your limit before you plan a spell.
- **The Law:** [Law 21 No ball](https://www.lords.org/mcc/the-laws/no-ball) (S7). The front foot must land behind the popping crease. A braced front leg that lands too far forward gives a no-ball (Law 21).
- **What the best do:** Top fast bowlers land tall on a firm front leg, finish with the chest facing the batter and the head still, then run off the side of the pitch.
- **Theory illustration brief:** Real fast bowler. Camera: side-on and from behind. Moment: front foot landing and release. Highlight: braced front leg, high front arm, head level. Second image: a real ground diagram with spell limits by age band in a small table.
- **Match scenarios:**
  1. The front knee collapses at landing. What do you lose?  
     _Answer:_ Energy. Speed leaks away and your back takes more load.
  2. You are 13 in a junior hard-ball match. How many overs in one spell?  
     _Answer:_ 5 overs per spell, 10 in the day (ECB, S1).

**PRACTICAL**

1. Land on a firm front leg, knee braced: not locked, not collapsing.
2. High front arm: reach tall, then pull down and round.
3. Finish with the head still and chest facing the batter, then run off the side of the pitch.

- **Common fault:** The front arm drops early and the front leg collapses.
- **Fix:** Reach up with your front hand and say tall. Practise standing, with a short run.
- **Practical illustration brief:** Side-on. Moment: front foot landing. Highlight: front arm height and leg angle.
- **Drill:** Set-up: Stand side-on, back foot behind a cone. Mark the front foot spot with a cone 1 m ahead. Bowl from a standing position, no run-up, at a stump 10 m away. Reps: 3 sets of 6 balls. Progression: Add a 3-step run, then half your run-up.
- **By age band:** U11-U13: Soft ball, target 8 m. Stop if tired. U14-U17: Target 12 m. Adult: Target 15 m. Warm up first.
- **Film this in Analysis:** Analysis > Bowling (pace). Side-on and from behind. Score looks at front arm, front leg and head.
- **Passed when:** Theory done, Practical done, and the filmed drill is 70 or more.

##### academy.foundation.bowling.L4: Hit a line and length

**Goal:** Land the ball on a target on a good length.  
**Why it matters:** A bowler who hits the same spot over after over gives the batter nothing easy. Control comes before pace.

**THEORY**

- **How it works:** Where the ball lands decides how it bounces. A full ball arrives low and early, so the batter can drive. A short ball sits up and goes over the stumps or is hit hard. A good length leaves the batter unsure whether to go forward or back. Line decides what the batter can hit: straight lines threaten the stumps and LBW; wide lines tempt edges. Coach's guide for adult pace, measured from the batter's stumps: yorker up to 2 m, full 2 to 6 m, good 6 to 8 m, short over 8 m (UNVERIFIED, shorter for juniors).
- **When to use it:** On a pitch with bounce, bowl fuller. On a slow pitch, bowl a touch shorter. With a strong off-side field, bowl on or just outside off stump. With a leg-side field, bowl straighter.
- **The Law:** [Law 22 Wide ball](https://www.lords.org/mcc/the-laws/wide-ball) (S7). A ball that passes out of the batter's reach is a wide (Law 22). A full toss above waist height is a no-ball (Law 21). A straight ball can bowl the batter (Law 32) or win an LBW (Law 36).
- **What the best do:** The best bowlers pick a spot on the pitch and hit it again and again. They change it only by plan.
- **Theory illustration brief:** Real pitch seen from behind the bowler: markers for yorker, full, good and short length, with the line channel marked. Moment: ball landing. Highlight: the target spot with a cone.
- **Match scenarios:**
  1. The pitch is slow and the ball is not bouncing. What do you do?  
     _Answer:_ Bowl a touch shorter to make the batter play back and mistime.
  2. The captain sets 3 slips and a gully. Where do you bowl?  
     _Answer:_ On or just outside off stump on a good length, to draw the edge.
  3. The ball passes far outside the batter's reach. What is the call?  
     _Answer:_ A wide (Law 22). The batting team gets a run and the over gets an extra ball.

**PRACTICAL**

1. Pick a target spot before you run in. Focus on the spot, not the batter.
2. Same run-up, same landing, same release height every ball.
3. Check where each ball lands. Adjust by small amounts.

- **Common fault:** The ball sprays wide because the front arm and head pull away.
- **Fix:** Point the front arm at the target. Finish with the chest facing the batter. Keep your head still.
- **Practical illustration brief:** From behind the bowler. Moment: release. Highlight: front arm pointing at the target spot.
- **Drill:** Set-up: Place a cone on a good length (6 to 8 m from the stumps for adults, closer for juniors) on off-stump line. Bowl at a single stump. Reps: 4 overs of 6 balls. A point for each ball landing in a 1 m box round the cone. Progression: Move the target to middle stump, then change line every 3 balls.
- **By age band:** U11-U13: Target 3 to 4 m from the stumps. Box 1.5 m. U14-U17: Target 4 to 6 m. Box 1.2 m. Adult: Target 6 to 8 m. Box 1 m.
- **Film this in Analysis:** Analysis > Bowling (pace). Film from behind and side-on. Score uses action and release; the landing spot is your own tally.
- **Passed when:** Theory done, Practical done, and the filmed drill is 70 or more.

##### academy.foundation.bowling.L5: Spin basics: release and flight

**Goal:** Release with the fingers and give the ball some air.  
**Why it matters:** Spin needs control before it needs turn. A good release makes the ball dip and drift, and then turn.

**THEORY**

- **How it works:** Your fingers rip across the seam and the ball spins quickly. In the air, the spin moves the air differently on each side, so the ball can curve and dip. When it lands, the spin grips the pitch and turns it. More spin and a good landing spot give more effect. A slower ball spends longer in the air, so there is more time to dip and drift.
- **When to use it:** On a dry or dusty pitch, or an old ball. Against a batter who plays on the front foot. With close fielders, try to beat the bat. With a deep field, aim for tight lines.
- **The Law:** [Law 36 Leg before wicket](https://www.lords.org/mcc/the-laws/leg-before-wicket) (S7). A ball that pitches outside leg stump cannot get a batter out LBW. A spinner aiming at leg stump must pitch in line or on the off side (Law 36). A batter who steps out can be stumped (Law 39).
- **What the best do:** Good spinners repeat their action, vary the speed and give the ball air. They bowl at the stumps and change the line only by plan.
- **Theory illustration brief:** Real spinner. Camera: from behind and side-on. Moment: the release. Highlight: the finger flick, wrist angle and the ball leaving the fingers.
- **Match scenarios:**
  1. A spinner pitches outside leg stump. The ball hits the pad in front of the stumps. Is it LBW?  
     _Answer:_ No. Pitching outside leg stump rules out LBW (Law 36).
  2. The batter dances down the pitch and misses. The keeper whips the bails off. Out?  
     _Answer:_ Yes, stumped (Law 39), if the batter is out of their ground.

**PRACTICAL**

1. Fingers rip across the seam at release. Wrist relaxed.
2. Give the ball air. Do not push it flat. Let it loop.
3. Land the ball on your target spot again and again before you chase turn.

- **Common fault:** Pushing the ball flat with the palm, so there is no spin or flight.
- **Fix:** Feel the seam under your fingers and flick. Let the ball loop higher.
- **Practical illustration brief:** Side-on and from above. Moment: release. Highlight: finger movement and ball angle.
- **Drill:** Set-up: Bowl from a standing position at a 1 m x 1 m target square 8 m away, with a cone behind it. Reps: 3 sets of 8 balls. Progression: Add a 3-step run-up, then bowl at a single stump.
- **By age band:** U11-U13: Target 6 m. Soft ball. U14-U17: Target 8 m. Adult: Target 10 m.
- **Film this in Analysis:** Analysis > Bowling (spin). Side-on and from behind. Score looks at release and body position.
- **Passed when:** Theory done, Practical done, and the filmed drill is 70 or more.

#### Foundation: Fielding

##### academy.foundation.fielding.L1: Ready position and watching the ball

**Goal:** Be on your toes and moving as the bat hits the ball.  
**Why it matters:** A ready fielder gets to the ball a step earlier. That is a single saved, or a catch taken.

**THEORY**

- **How it works:** Feet apart, knees bent and weight on the balls of your feet lets you push off in any direction. A small hop as the bowler releases (a split step) loads your legs, so your first step is faster. Watching the batter's bat, not the bowler, shows you the shot early.
- **When to use it:** Every ball. Close to the bat, stay low and wait for the shot. In the deep, walk in as the bowler runs up. In white-ball powerplays fewer fielders may be out on the boundary, so the ring needs sharp fielders (the exact rule is a playing condition, UNVERIFIED for your league).
- **The Law:** [Law 28 The fielder](https://www.lords.org/mcc/the-laws/the-fielder) (S7). Fielders may stop the ball only with their body. If a fielder uses a cap or other kit to stop or catch the ball, the batting side gets 5 penalty runs (Law 28).
- **What the best do:** Top fielders move a little before the ball is hit. They never stand still when the bowler runs in.
- **Theory illustration brief:** Real fielder at cover. Camera: front-on from the batter's end and side-on. Moment: split step as the bowler releases. Highlight: balanced feet, hands ready, eyes on the bat. Second image: field diagram on a real ground with the basic positions named.
- **Match scenarios:**
  1. You are at cover. When do you move?  
     _Answer:_ As the bowler releases, with a small hop, so you are already moving when the ball is hit.
  2. You stop a ball with your cap. What happens?  
     _Answer:_ The batting side gets 5 penalty runs (Law 28).

**PRACTICAL**

1. Feet shoulder-width apart, knees bent, weight on the balls of your feet.
2. Hands in front, relaxed, eyes on the bat.
3. Small hop as the bowler lets go, then go with the ball.

- **Common fault:** Standing flat-footed with hands on knees.
- **Fix:** Stand tall, do the hop, hold your hands in front. Count a hop on every ball.
- **Practical illustration brief:** Side-on. Moment: the split step. Highlight: weight forward, hands in front.
- **Drill:** Set-up: Partner stands 10 m away and rolls or hits the ball left or right. Two cones 5 m apart behind you as the goal to run to. Reps: 3 sets of 8 balls, one hop each time. Progression: Partner hits with a bat and calls left or right late.
- **By age band:** U11-U13: Soft ball, 6 m, cones 4 m apart. U14-U17: 8 m. Adult: 10 m.
- **Film this in Analysis:** Analysis > Fielding > Ground fielding. Film the ready position and first step.
- **Passed when:** Theory done, Practical done, and the filmed drill is 70 or more.

##### academy.foundation.fielding.L2: Ground fielding: the long barrier

**Goal:** Stop the ball with a solid body line.  
**Why it matters:** The long barrier stops the ball when you cannot afford to miss it, such as on a quick outfield. It saves boundaries.

**THEORY**

- **How it works:** Drop one knee to the ground beside your other heel. That makes a wall of your leg and body behind the ball. Even if your hands miss, your leg stops it. Staying behind the ball means a miss still has a second chance.
- **When to use it:** When the ball is hit hard along the ground, on a fast outfield or an uncertain bounce, or near the boundary to stop a four. On a slow outfield, use the quicker pick-up when you need a fast throw.
- **The Law:** [Law 19 Boundaries](https://www.lords.org/mcc/the-laws/boundaries) (S7). If the ball touches the boundary rope, or a fielder touches it while grounded over or past the rope, it is a boundary: 4 runs (Law 19).
- **What the best do:** Top fielders get to the line of the ball, get low and stay behind it, eyes on the ball until it is in the hands.
- **Theory illustration brief:** Real fielder, side-on and from behind. Moment: knee down, hands in front. Highlight: leg behind the line of the ball, head over the ball, relaxed hands.
- **Match scenarios:**
  1. A hard ball is coming fast and the outfield is wet. Which method?  
     _Answer:_ The long barrier. It stops the ball even if the hands miss.
  2. You slide and touch the ball while your body is over the rope. Result?  
     _Answer:_ A boundary, 4 runs (Law 19).

**PRACTICAL**

1. Get behind the line of the ball, head over it.
2. Drop the back knee next to the front heel to make a barrier.
3. Hands relaxed, take the ball in front of the body.

- **Common fault:** Reaching sideways with the knee off the ground.
- **Fix:** Run to the line first. Get your feet there, then your knee.
- **Practical illustration brief:** Side-on and from behind. Moment: ball arrives at the hands, knee down. Highlight: the barrier line.
- **Drill:** Set-up: Feeder rolls balls from 8 m. A cone 3 m each side as targets. A cone 2 m behind you marks the barrier. Reps: 3 sets of 8 balls. Progression: Feeder hits the ball with a bat; pick up and throw to a cone 15 m away.
- **By age band:** U11-U13: Soft ball, feeder 6 m. U14-U17: Feeder 8 m. Adult: Feeder 10 m.
- **Film this in Analysis:** Analysis > Fielding > Ground fielding. Film the long barrier: approach, knee down, stop.
- **Passed when:** Theory done, Practical done, and the filmed drill is 70 or more.

##### academy.foundation.fielding.L3: Catching with soft hands

**Goal:** Catch high and low balls with cupped, giving hands.  
**Why it matters:** Catches win matches. Soft hands are the difference between holding the ball and juggling it.

**THEORY**

- **How it works:** A fast ball carries a lot of momentum. If your hands stay hard and stop dead, the force comes back as a sting and the ball can bounce out. If your hands give back with the ball, it takes longer to stop, the force is smaller and the ball stays. High catches: fingers up, thumbs together. Low catches: fingers down, little fingers together.
- **When to use it:** Any chance that comes to hand. Close catchers stay low. In the deep, judge the ball in the air and get under it. On a high ball, call mine, loud and clear.
- **The Law:** [Law 33 Caught](https://www.lords.org/mcc/the-laws/caught) (S7). A batter is out caught if the ball hits the bat, or the hand holding it, and a fielder catches it before it touches the ground (Law 33). The fielder must have the ball under control.
- **What the best do:** Top catchers watch the ball into the hands, give with it, and keep the head still.
- **Theory illustration brief:** Real fielder at slip and in the outfield. Camera: side-on and from behind. Moment: ball arriving in the hands. Highlight: cupped hands, giving arms, eyes on the ball.
- **Match scenarios:**
  1. The ball is hit hard and straight at your waist. How do you take it?  
     _Answer:_ Fingers down, little fingers together, hands give back with the ball.
  2. The ball touches the ground just before you catch it. Out?  
     _Answer:_ No. The catch must be taken before the ball touches the ground (Law 33).

**PRACTICAL**

1. Eyes on the ball. Hands cupped in front, fingers soft.
2. Give with the ball: draw the hands towards your body at the catch.
3. Head still. Call mine on high balls.

- **Common fault:** Hands stiff, so the ball bounces out.
- **Fix:** Pull the hands in towards your chest as the ball arrives. Think catch and hug.
- **Practical illustration brief:** Side-on, then from behind. Moment: ball into hands. Highlight: hand shape and arm give.
- **Drill:** Set-up: Partner underarm throws from 6 m. Mix high, waist and low throws. Reps: 3 sets of 10 catches. Progression: Partner throws harder and from further, then hits with a bat.
- **By age band:** U11-U13: Soft or tennis ball, 4 m. U14-U17: Hard ball, 6 m. Adult: Hard ball, 8 m.
- **Film this in Analysis:** Analysis > Fielding > Catch. Film catching: high, waist and low balls.
- **Passed when:** Theory done, Practical done, and the filmed drill is 70 or more.

##### academy.foundation.fielding.L4: Overarm throwing

**Goal:** Throw flat and accurate to the stumps.  
**Why it matters:** A good throw saves runs and can win a run out. Accuracy comes before power.

**THEORY**

- **How it works:** A good throw builds up from the ground: back leg pushes, hips turn, chest turns, then the arm whips through and releases. This chain passes momentum from the big muscles to the ball. A flat throw gets there faster and is easier to take. A higher throw goes further. Lead with the front elbow and point your front shoulder at the target.
- **When to use it:** A flat, fast throw over the top of the stumps for a run out. A higher throw from the deep, with a relay. Throw to the end where the batters are about to arrive.
- **The Law:** [Law 38 Run out](https://www.lords.org/mcc/the-laws/run-out) (S7). A batter is run out if the fielding side breaks the wicket while the batter is out of their ground (Law 38). Misfields and wild throws lead to overthrows (Laws 18 and 19).
- **What the best do:** Top fielders throw from a strong base. They step towards the target and follow through.
- **Theory illustration brief:** Real fielder, front-on and side-on. Moment: release. Highlight: front shoulder pointing at the target, elbow high, follow-through. Second image: field diagram of a throw line to the stumps and where to back up.
- **Match scenarios:**
  1. The ball is hit to mid-wicket and two batters are running. Where do you aim?  
     _Answer:_ At the end where the batter is furthest from the crease, hitting the stumps if you can.
  2. You are on the boundary and need to throw far. Flat or high?  
     _Answer:_ Higher, or a relay, so the ball goes further.

**PRACTICAL**

1. Grip across the seam with the first two fingers. Back foot pushes, hips turn first.
2. Front shoulder points at the target. Front elbow leads. Arm whips through.
3. Step towards the target and follow through.

- **Common fault:** Throwing with the arm only, and the feet stay still.
- **Fix:** Step towards the target and let the back foot push. Whole body first, arm last.
- **Practical illustration brief:** Side-on. Moment: release and follow-through. Highlight: shoulder line and step.
- **Drill:** Set-up: A single stump 15 m away. A partner behind it, with a cone as a target. Reps: 3 sets of 8 throws. Progression: Run in and throw after picking up a rolled ball.
- **By age band:** U11-U13: Soft ball, 10 m. U14-U17: 12 m. Adult: 15 to 20 m.
- **Film this in Analysis:** Analysis > Fielding > Throw. Film the overarm throw and follow-through.
- **Passed when:** Theory done, Practical done, and the filmed drill is 70 or more.

##### academy.foundation.fielding.L5: Backing up

**Goal:** Back up every throw so a miss never costs runs.  
**Why it matters:** Overthrows give away easy runs. A fielder who backs up saves them.

**THEORY**

- **How it works:** A throw that misses the stumps carries on along the same line. If you stand behind the stumps on that line, you are there to stop it. Move when the throw is made, not after the miss. Keep your eyes on the ball and your body behind the line.
- **When to use it:** Every throw at the stumps. The bowler, the keeper and the nearest fielder back up. If the ball may reach the boundary, a deeper fielder runs to cut it off. Strong back-up is worth runs in tight finishes.
- **The Law:** [Law 19 Boundaries](https://www.lords.org/mcc/the-laws/boundaries) (S7). If an overthrow reaches the boundary, the batting side scores the runs already run plus 4 (Laws 18 and 19). Backing up saves them.
- **What the best do:** Top fielding sides always have somebody behind every throw, even in the nets.
- **Theory illustration brief:** Real match scene from behind the stumps. Moment: a throw coming in with a back-up fielder on the line. Highlight: the back-up's position on the line of the throw. Second image: field diagram showing back-up positions from cover, mid-wicket and the bowler.
- **Match scenarios:**
  1. A fielder throws from cover to the bowler's end. Where does the bowler stand?  
     _Answer:_ Behind the stumps on the line of the throw. A miss will carry on to him.
  2. The back-up misses and the ball runs to the rope. How many extra?  
     _Answer:_ The runs already completed plus 4 (Laws 18 and 19).

**PRACTICAL**

1. Move as the throw is made. Get on the line behind the stumps.
2. Stay a few steps back from the stumps (about 5 m).
3. Eyes on the ball. Stay low and ready.

- **Common fault:** Waiting to see if the throw misses.
- **Fix:** Run to the back-up spot the moment the ball is picked up. Make it a habit.
- **Practical illustration brief:** From behind the stumps. Moment: the throw. Highlight: the back-up on the line.
- **Drill:** Set-up: Fielder throws at a stump from 15 m. A back-up stands 5 m behind the stump on the line of the throw. Reps: 3 sets of 8 throws. Back-up scores a point for each stop. Progression: Add a second back-up for angled throws.
- **By age band:** U11-U13: Throw from 10 m, back-up 4 m back. U14-U17: 12 m, 5 m. Adult: 15 m, 6 m.
- **Film this in Analysis:** Analysis > Fielding > Ground fielding. Film the back-up position and the stop.
- **Passed when:** Theory done, Practical done, and the filmed drill is 70 or more.

#### Foundation: Game sense

##### academy.foundation.gamesense.L1: How the game works

**Goal:** Know how runs and wickets happen, and why every ball matters.  
**Why it matters:** If you know how the game is won, every ball makes more sense, and you stop giving your wicket away.

**THEORY**

- **How it works:** A team scores runs by running between the wickets or hitting the ball to the boundary. A team loses a wicket when a batter is out. A side bats until it has lost 10 wickets or its overs run out. The side with more runs wins. A wicket is worth more than a run, because it ends a batter's chance to score.
- **When to use it:** Always. Early on, protect your wicket. Late in an innings, with wickets in hand, take more risk. If you are bowling, wickets slow the scoring more than anything else.
- **The Law:** [Law 32 Bowled](https://www.lords.org/mcc/the-laws/bowled) (S7). Ways to get out in a junior game, in simple form: bowled (Law 32), caught (Law 33), LBW (Law 36), run out (Law 38) and stumped (Law 39). Runs are scored by running (Law 18) or by hitting the boundary: 4 along the ground and 6 in the air (Law 19). Other ways out (hit wicket, handling the ball, obstructing, timed out) come later.
- **What the best do:** Top teams know the score, the overs left and the wickets in hand at all times. They make a plan before every over.
- **Theory illustration brief:** A real match scene with a scoreboard visible: runs, wickets, overs. Camera: wide shot from the stands. Highlight: the three numbers on the board. Second image: a real ground labelled with the stumps, boundary and the pitch.
- **Deeper: Five ways out you meet first.** Bowled: the ball hits your stumps. Caught: a fielder catches it before it bounces. LBW: your leg stops a ball that would have hit the stumps. Run out: the fielders break the stumps while you are short of the crease. Stumped: the keeper breaks the stumps while you are out of the crease and the ball has been bowled.
- **Deeper: What is a good score?.** It depends on the pitch and the format. Ask: how many runs per over do I need, and how many wickets do I have? Use these two numbers for every decision.
- **Match scenarios:**
  1. You hit the ball along the ground and it reaches the rope. How many runs?  
     _Answer:_ 4 (Law 19).
  2. The ball hits your pad in front of the stumps, but pitched outside leg. Out?  
     _Answer:_ Not out LBW, because the ball pitched outside leg stump (Law 36).
  3. Eight overs left, seven wickets in hand, need 60. What is your approach?  
     _Answer:_ Keep wickets in hand, take singles and boundaries. You have time. Increase risk only as the overs run down.

**PRACTICAL**

1. Know the three numbers: runs, wickets and overs.
2. Make a plan for each over: defend, rotate or attack.
3. Respect a good ball. Punish a bad ball.

- **Common fault:** Playing the same way whatever the score.
- **Fix:** Before each over, say your plan in one line: defend, rotate or attack.
- **Practical illustration brief:** Real batter in a net with a scoreboard on a phone or whiteboard beside. Highlight: the target card.
- **Drill:** Set-up: Six-ball game. A feeder bowls 6 balls from 10 m. The batter scores 1 for each ball hit on the ground to a gap between two cones, loses 3 for each miss on the stumps. A wall target with cones 4 m apart on each side. Reps: 4 overs. Record the score. Progression: Add a fielder and a wicket count: 3 wickets to lose.
- **By age band:** U11-U13: Soft ball, feeder 6 m. U14-U17: Feeder 10 m. Adult: Feeder 12 m.
- **Film this in Analysis:** Analysis > Batting > Defence or Drive (the shot you play most). Film the best 6 balls. The score is on technique; the game result is your own tally.
- **Passed when:** Theory done, Practical done, and the filmed drill is 70 or more.

##### academy.foundation.gamesense.L2: Reading the field

**Goal:** See the gaps and choose where to hit.  
**Why it matters:** The field tells you where the bowler wants you to hit, and where the safe runs are.

**THEORY**

- **How it works:** Fielders are placed to stop runs or take catches. Between every pair of fielders is a gap. A ball hit along the ground through a gap runs to the boundary. Fielders close to the bat (slips, short leg) take catches. Fielders on the ring (cover, mid-wicket) save singles. Fielders on the boundary save fours and sixes. The field shows the bowler's plan: three slips and a gully say the bowler wants an edge.
- **When to use it:** Before every ball, look round and count fielders on each side. Which side has fewer? Where is the gap? A gap in the ring, a single. A gap near the boundary, a four. Look again after every change.
- **The Law:** No Law applies. The Laws leave the field to the captain, within limits set by the playing conditions of your league or format (for example, how many fielders can be outside a circle in the powerplay: UNVERIFIED for your league). Check with the umpires before the match.
- **What the best do:** Top batters know every fielder's position without looking twice. They hit the ball into the space and not at the fielder.
- **Theory illustration brief:** Real ground photographed from above with fielders marked. Show a standard attacking field and a defensive field. Highlight the gaps in a contrasting line. A second image shows how the field moves when the bowler changes plan.
- **Deeper: The 8 names to know.** Slip (next to the keeper, off side), gully (wider than slip), point (square on the off side), cover (between point and mid-off), mid-off, mid-on, mid-wicket (leg side, square-ish) and square leg (square on the leg side). Fine leg is behind square on the leg side. Third man is behind square on the off side.
- **Deeper: Attacking and defensive fields.** An attacking field has close fielders and fewer on the boundary. A defensive field has most fielders on the boundary. A change from attacking to defensive after a boundary tells you the bowler is worried.
- **Deeper: Where to hit.** Your best shot is one you can play well into a gap. Do not choose the shot first and the gap after.
- **Match scenarios:**
  1. It is the 18th over of a 20-over game. Fine leg is up. The bowler goes full and straight. What is your option?  
     _Answer:_ Fine leg is up, so there is space behind square on the leg side. Play a flick or a scoop to the gap if you have the skill, or drive straight if mid-on is back. Choose the shot you can play well.
  2. Two slips and a gully, no fielders on the leg side boundary. A ball is short and wide. What do you do?  
     _Answer:_ Cut it into the open space on the off side behind point, or leave it. Do not hit up in the air to the slips.
  3. The field spreads after you hit a four. What does it tell you?  
     _Answer:_ The captain wants to stop boundaries and you can take singles into the gaps.

**PRACTICAL**

1. Look round before every ball. Count the gaps.
2. Choose the shot you play well that goes to a gap.
3. After a change in the field, look again.

- **Common fault:** Hitting the ball straight at a fielder.
- **Fix:** Point to the gap in your head before the ball is bowled.
- **Practical illustration brief:** Camera behind the batter looking down the pitch at the field. Highlight: the gap. Moment: batter turns head to look.
- **Drill:** Set-up: Place 5 cones as fielders on a half circle. Feeder rolls underarm from 10 m. The batter hits to the biggest gap. A call of gap left or gap right by a coach tests it. Reps: 3 sets of 8 balls. Progression: Move a cone after each ball. Batter calls the gap before the feed.
- **By age band:** U11-U13: Soft ball, 6 m, cones at 12 m. U14-U17: 10 m, cones at 18 m. Adult: 12 m, cones at 25 m.
- **Film this in Analysis:** Analysis > Batting > Drive. Film your shots to a gap. Score looks at technique; the gap hit is your own tally.
- **Passed when:** Theory done, Practical done, and the filmed drill is 70 or more.

##### academy.foundation.gamesense.L3: Calling and running between wickets

**Goal:** Call clearly and run safe singles.  
**Why it matters:** Running between the wickets is a team job. A bad call gives a wicket away, and a good call adds runs.

**THEORY**

- **How it works:** The batter who can see the ball better makes the call. The striker calls for shots in front of the wicket. The non-striker calls for balls behind the wicket (a ball hit behind square). Calls are loud and clear: Yes, No or Wait. The partner repeats it. Running quickly and turning low, with the bat out in front, saves time.
- **When to use it:** Singles to a fielder who is deep or a long way from the stumps. Never for a ball played straight to a close fielder. Double-check with the speed of the fielder, the arm of the thrower, and the state of the match.
- **The Law:** [Law 18 Scoring runs](https://www.lords.org/mcc/the-laws/scoring-runs) (S7). A run counts only if both batters make good their ground at the opposite ends (Law 18). If a batter does not reach the crease, it is a short run and does not count. A batter who is out of the ground when the wicket is broken is run out (Law 38).
- **What the best do:** Top pairs call early, run hard, and trust the call. They never hesitate halfway.
- **Theory illustration brief:** Real match scene from the side: two batters running, one turning, bat extended. Camera: from the side, at wicket height. Highlight: the bat grounded in the crease at the turn. A field diagram shows who calls in each part of the field.
- **Deeper: Who calls?.** In front of the wicket, the striker calls. Behind the wicket, the non-striker calls. A ball played to the keeper or right back at the bowler is a No. A call of Wait means hold your ground, see where the fielder is, then call Yes or No.
- **Deeper: The turn.** Slide or stretch the bat in as you arrive. Turn on the inside foot so you can start the second run quickly. Push the bat in past the line, not just over it.
- **Match scenarios:**
  1. The ball is hit to point and there is a fielder 5 m away. Do you run?  
     _Answer:_ No. A close fielder will get to the stumps quickly. Keep your ground.
  2. The ball goes behind square on the leg side. Who calls?  
     _Answer:_ The non-striker, because they can see the ball better.
  3. You run two but the second batter's bat did not reach the crease on the first run. How many runs?  
     _Answer:_ One run fewer. It is a short run (Law 18), so the umpire does not count it.

**PRACTICAL**

1. Call loud and early: Yes, No or Wait.
2. Run with the bat out in front, turn low.
3. Back your partner. Never stop halfway.

- **Common fault:** A quiet call and both batters at the same end.
- **Fix:** Make a call of at least two words: Yes, one. Practise with your partner in the nets.
- **Practical illustration brief:** Side-on at wicket height. Moment: the turn and bat grounded. Highlight: bat in the crease.
- **Drill:** Set-up: Two stumps 20 m apart. Partner and you run singles on a coach's call. Cones mark the crease at each end. Reps: 6 runs per set, 3 sets. Switch ends. Progression: Coach throws a ball to a fielder who tries to hit the stumps.
- **By age band:** U11-U13: Pitch length per league (17 to 19 yards, S8, UNVERIFIED as current). U14-U17: 22 yards, 20.1 m. Adult: 22 yards, 20.1 m.
- **Film this in Analysis:** Analysis > Batting > Drive or Defence. Film the shot that starts the run. Score looks at technique; the call and run are your own tally.
- **Passed when:** Theory done, Practical done, and the filmed drill is 70 or more.

##### academy.foundation.gamesense.L4: Extras and the umpire's signals

**Goal:** Know no-ball, wide, bye and leg bye.  
**Why it matters:** Extras change the score and the plan. A batter who knows them can score free runs, and a bowler who knows them avoids giving them.

**THEORY**

- **How it works:** An extra is a run that does not come from the bat. No-balls and wides are the bowler's fault and add one run and a new ball. Byes and leg byes are runs taken when the ball misses the bat. A no-ball can come from the front foot over the line, or a high full toss. A wide is a ball too far from the batter to play.
- **When to use it:** Bowlers: aim to avoid no-balls and wides; they give free runs. Batters: on a no-ball, you can hit out as you cannot be bowled, caught, LBW or stumped. In many white-ball games there is a free hit after a no-ball (a playing condition: check yours). On a wide, leave it and run if you can.
- **The Law:** [Law 21 No ball](https://www.lords.org/mcc/the-laws/no-ball) (S7). No ball (Law 21): front foot over the line, back foot touching the return crease, or a high full toss. Wide ball (Law 22): a ball that passes out of the batter's normal reach. Byes and leg byes (Law 23): runs from balls that miss the bat, with leg byes off the body. A dead ball (Law 20) stops play when the umpire says so.
- **What the best do:** Top bowlers rarely give extras. Their captain checks the front foot and the line after every over.
- **Theory illustration brief:** Real umpire giving each signal: no-ball (arm out), wide (both arms), bye (arm up), leg bye (touching the knee), four and six. Camera: front-on at the umpire, then a wide shot. Highlight: the arm positions.
- **Deeper: Signals.** No-ball: one arm out to the side. Wide: both arms out. Bye: open hand raised above the head. Leg bye: touch the raised knee. Four: wave an arm across the body. Six: both arms raised above the head.
- **Deeper: Free hits and the powerplay.** The free hit is a playing condition, and many junior leagues do not use it. Ask the umpires before the match.
- **Match scenarios:**
  1. A bowler oversteps, and the batter is clean bowled. Out?  
     _Answer:_ No. It is a no-ball (Law 21) so the batter cannot be bowled.
  2. The ball goes between bat and pad and the batter runs 2. Which extra is it?  
     _Answer:_ If it hit the pad (and the batter was trying to play it), leg byes. If it missed everything, byes.
  3. The ball is bowled well down the leg side and the batter does not play at it. Call?  
     _Answer:_ Wide (Law 22), as it is out of the batter's reach.

**PRACTICAL**

1. Bowlers: front foot behind the line, ball below waist height, aim at the stumps.
2. Batters: watch the umpire's signal before you run.
3. Everyone: know the six signals.

- **Common fault:** Starting to run before the umpire calls a wide or a dead ball.
- **Fix:** Look at the umpire as the ball passes. Run only when it is live.
- **Practical illustration brief:** Real umpire at the bowler's end. Moment: signal. Highlight: arm position.
- **Drill:** Set-up: One player is the umpire and makes a signal after each ball. The batter plays 12 balls, and the others call the signal. Reps: 12 balls, 2 sets. Progression: The umpire adds a no-ball with a high full toss from the feeder.
- **By age band:** U11-U13: Soft ball, feeder 6 m. U14-U17: Feeder 10 m. Adult: Feeder 12 m.
- **Film this in Analysis:** Analysis > Batting > Defence or Leave. Film the shot or leave on the extra ball. Score looks at technique.
- **Passed when:** Theory done, Practical done, and the filmed drill is 70 or more.

##### academy.foundation.gamesense.L5: Simple plans for match situations

**Goal:** Pick a sensible plan from score, overs and wickets.  
**Why it matters:** Good cricketers do not play the same way every ball. They choose a plan from the match, then play it.

**THEORY**

- **How it works:** Three numbers decide the plan: runs needed, balls left and wickets in hand. Divide the runs needed by the overs left to get the required rate. Compare it with the current rate. Many wickets in hand lets you take more risk. Few wickets in hand means you protect your wicket. For the bowling side, the plan is the reverse: if the other side needs a lot, bowl at the stumps and use dot balls to build pressure.
- **When to use it:** Chasing a score: calculate the rate every over. Setting a score: use the first 6 overs to set up, the middle overs to build, and the last overs to attack. Bowling first: a tight start and wickets in the middle. Bowling second: keep the required rate high and wickets in hand.
- **The Law:** [Law 18 Scoring runs](https://www.lords.org/mcc/the-laws/scoring-runs) (S7). Law 18 covers how runs are scored. The result is decided under Law 16 (not covered in detail here). In shorter formats the overs per bowler and the field restrictions are playing conditions: check the rules of your match before the toss.
- **What the best do:** Top teams talk through the situation between overs. They agree a plan in one sentence.
- **Theory illustration brief:** Real captain and batters in a huddle between overs, with a scorecard visible. Camera: side-on from behind the group. A second image: a simple chart on a real scoreboard showing runs needed and balls left.
- **Deeper: The sums.** Runs needed divided by overs left is the required rate. Example: need 48 from 6 overs is 8 an over. If you score 6 in the first over, you now need 42 from 5, which is 8.4 an over.
- **Deeper: Pressure and dot balls.** A bowler who bowls three dot balls in a row raises the pressure. The batter should take a single early to break the chain, then look to the big shot when set.
- **Match scenarios:**
  1. You need 48 from 6 overs with 7 wickets in hand. What is your plan?  
     _Answer:_ 8 an over. Take singles and a boundary each over. Keep wickets for the last two overs.
  2. You are bowling the 18th over. They need 12 from 6 balls with 2 wickets left. Plan?  
     _Answer:_ Bowl yorkers at the stumps, set a field to stop singles and boundaries, and use the wickets in hand on your side.
  3. Three dot balls in a row. What do you do?  
     _Answer:_ Take a single to reset, then look to hit a loose ball. Do not risk your wicket on a good ball.

**PRACTICAL**

1. Before each over, say the plan in one line.
2. Rotate the strike when you cannot hit a boundary.
3. Take risks when the need is clear, not before.

- **Common fault:** Attacking every ball, or defending every ball.
- **Fix:** Use the plan line: need 8 an over, singles and one boundary.
- **Practical illustration brief:** Real batter in a net with a target card in view. Highlight: the required rate on the card.
- **Drill:** Set-up: Target game: score 30 off 3 overs (18 balls) against a feeder from 10 m. Two cones mark the boundary at 20 m. A coach tracks runs and wickets. Reps: 3 attempts. Progression: Raise the target to 36, or reduce to 2 wickets.
- **By age band:** U11-U13: Target 18 from 3 overs. Feeder 6 m. U14-U17: Target 24. Feeder 10 m. Adult: Target 30. Feeder 12 m.
- **Film this in Analysis:** Analysis > Batting > Drive or Defence. Film the first 6 balls. Score looks at technique; the target is your own tally.
- **Passed when:** Theory done, Practical done, and the filmed drill is 70 or more.

## 4. Wellness

Six sections. Every screen is short, calm and works with one thumb. Nothing here asks about health beyond the 1-5 check-in.

### Wellness home (`wellness.home`)

- **Overview**: Today's check-in and your trend
- **Mental Skills**: Six one-minute skills
- **My Routine**: Your pre-match and pre-net checklist
- **Recovery**: Rest, workload and red flags
- **Fitness**: Four cricket sessions
- **Support**: People you can talk to

### Overview (`wellness.overview`)

How are you today? Four taps. 5 is always the good end of the scale.

Check-in (tap 1-5 for each):

- **Sleep**: 1 Poor night ... 5 Slept well
- **Mood**: 1 Low ... 5 Great
- **Soreness**: 1 Very sore ... 5 Fresh
- **Stress**: 1 Very stressed ... 5 Calm

The tip follows the lowest score. Ties: Sleep, then Soreness, then Stress, then Mood. If every score is 4 or 5, show the good-day tip.

Seven-day chart, one line per item. Under 3 check-ins: Your trend starts after 3 check-ins.

One tip, chosen by the lowest score:

- **Lowest: Sleep:** A short night happens. Tonight, put the phone down a little earlier and keep the same bedtime. Today, drink water and eat a proper breakfast.
- **Lowest: Soreness:** Your body is telling you something. Warm up well and keep today's work easy. If a sore spot is not getting better, tell your coach or physio.
- **Lowest: Stress:** Busy head? Try the breathing reset: in for 4, out for 6, five times. Then pick one small thing to do next.
- **Lowest: Mood:** Low days are normal. Do one thing you enjoy and say hello to a team-mate. If it keeps going, talking to someone helps. Support is one tap away.
- **All 4 or 5:** Good day. Keep your routine going and enjoy your cricket.

Under 13 copy: shorter words, and tell a grown-up you trust in place of tell your coach or physio.

**Cream card (once):** *Need to talk to someone?* You do not have to wait until things are bad. Pick a person or a service and talk. Button: See Support.

### Mental Skills

#### wellness.mental.1: Pre-ball routine

**What it is:** The same short steps before every ball, so your head is clear.

**How (under a minute):**

1. Step away from the crease, or turn at the top of your mark.
2. One slow breath out.
3. Say your cue word in your head: watch.
4. Pick your spot: the bowler's hand, or the target.
5. Be still, then go.

**When to use it:** Every ball, in matches and in the nets. Practise until it takes about 10 seconds.

**Under 13:** Three steps: breathe, say watch, go.

#### wellness.mental.2: Breathing reset

**What it is:** Slow breathing tells your body to settle after a rush.

**How (under a minute):**

1. Stand or sit tall.
2. Breathe in through your nose for a count of 4.
3. Breathe out through your mouth for a count of 6.
4. Do 5 breaths. That is about a minute.
5. Notice your shoulders drop.

**When to use it:** Before you bat or bowl, at drinks, after a wicket or a dropped catch.

**Under 13:** Smell the flower, blow out the candle.

#### wellness.mental.3: Self-talk

**What it is:** The words you say to yourself change how you play. Choose helpful ones.

**How (under a minute):**

1. Notice an unhelpful line, like: Don't get out.
2. Turn it into an instruction: Watch the ball.
3. Pick one short cue word per job: smooth, full, watch.
4. Say it quietly before the ball.
5. Use a kind voice, like a good coach.

**When to use it:** When you feel nervous, after a mistake, or walking out to bat.

**Under 13:** Talk to yourself like you would to a friend having a go.

#### wellness.mental.4: Focus between balls

**What it is:** You cannot concentrate for hours. Switch on for the ball and off between balls.

**How (under a minute):**

1. After the ball, let it go: look at the ground or your gloves.
2. Take one breath.
3. Look around, relax your face and hands.
4. When the bowler turns at the top of the mark, switch on.
5. Repeat every ball.

**When to use it:** Long innings, long spells, and long spells in the field.

**Under 13:** On when the bowler runs. Off when the ball is dead.

#### wellness.mental.5: Pressure moments

**What it is:** Last over, tight match, big crowd. Pressure is normal. It means the game matters to you.

**How (under a minute):**

1. Name it: This is a big moment.
2. Make it small: just this ball.
3. Choose what you control: your routine and your plan.
4. Breathe out slowly once.
5. Play the ball, not the scoreboard.

**When to use it:** Close finishes, your first ball, new batters, big games.

**Under 13:** One ball at a time. That is all you ever have to do.

#### wellness.mental.6: Bouncing back after getting out

**What it is:** Everyone gets out. What you do next shapes the next game.

**How (under a minute):**

1. Walk off and give yourself 10 seconds to be annoyed.
2. Breathe out once.
3. Ask: what is one thing I learned?
4. Pick your next job: cheer the team, put kit away, drink water.
5. Let it go for this game.

**When to use it:** After a dismissal, a dropped catch or an expensive over.

**Under 13:** Be cross for ten seconds, then find one thing to do for the team.

### My Routine (`wellness.routine`)

Build the same simple routine for every match and net. Fewer than 8 blocks.

Blocks:

- **Kit check**: Bat, pads, gloves, helmet, box or guard, shoes, whites, water.
- **Eat and drink**: Eat something light. Take a bottle.
- **Warm-up**: 5 to 10 minutes: jog, arm swings, high knees, side steps.
- **Mobility**: Hips, shoulders and back, from the Fitness mobility session.
- **Visualise**: Two minutes: see yourself take guard and play your first ball well.
- **Breathing reset**: Five slow breaths: in 4, out 6.
- **Set one goal**: One thing to work on this session.
- **Arrive on time**: Be there early and calm.

Starter routines:

- **Pre-match starter**: Arrive on time, Kit check, Eat and drink, Warm-up, Mobility, Visualise, Breathing reset
- **Pre-net starter**: Kit check, Warm-up, Set one goal, Breathing reset

How it works:

1. Choose Pre-match or Pre-net.
2. Tap blocks to add. Drag to reorder. Swipe to remove.
3. Optional: set how many minutes before the start each block happens.
4. Save. It shows as a checklist on match days (a match on your Schedule) or net days.
5. Ticks save for the day and reset the next day.

Empty state: Nothing saved yet. Start from a ready-made routine or build your own.

Under 13: plain words, and a parent or coach can help set it up.

### Recovery and workload (`wellness.recovery`)

**Sleep.** Aim for the same bedtime and wake-up time most days. Put screens away a little before bed. After a late night, keep the next day's training light. If you are often very tired, tell someone you trust.

**Hydration.** Sip water through the day, not just at the match. Take a bottle to every game and net. Drink at every break and at the end of a spell.

**Cool-down.** After bowling or batting, walk or jog gently for 5 to 10 minutes. Then do light stretches for legs, hips, back and shoulders. Drink and eat something soon after.

#### Bowler workload

Only for bowlers who bowl at pace. The ECB counts a fast bowler as anyone who bowls at high intensity: seam, swing or medium pace. Once you bowl one ball at high intensity you count (S1).

Fast bowling puts a big load on the lower back. The ECB says too many overs in a week, too few over a month and too little rest all raise the risk (S2). That is why these limits exist.

**Match limits (ECB, ages 19 and below, hard ball) (S1)**

| Age | Overs per spell | Overs per day |
|---|---|---|
| 11 and below | 4 | 8 |
| 12 and 13 | 5 | 10 |
| 14 and 15 | 5 | 12 |
| 16 and 17 | 6 | 15 |
| 18 and 19 | 7 | 18 |

- Age means your age on the day of the match (S1).
- After a spell you cannot bowl again until the same number of overs as your spell has been bowled from the same end (S1). In matches of 20 overs or fewer a side, a bowler who stays within the spell limit does not need this rest (S1).
- If play stops for more than 40 minutes, you can start a new spell (S1).
- You cannot go over your overs per day, even if you then bowl spin (S1).
- Count training balls bowled at match or near-match intensity too (S2).

**Target overs per week (S2)**

| Age | Target overs per week |
|---|---|
| 11 and below | 12-16 |
| 12 and 13 | 16-20 |
| 14 and 15 | 20-24 |
| 16 and 17 | 22-26 |
| 18 and 19 | 24-28 |

**Rest days after a bowling day (S2)**

| Age | 0 days' rest | 1 day's rest | 2 days' rest |
|---|---|---|---|
| 11 and below | under 2 overs | 2-7 overs | over 7 overs |
| 12 and 13 | under 2 overs | 2-8 overs | over 8 overs |
| 14 and 15 | under 2 overs | 2-10 overs | over 10 overs |
| 16 and 17 | under 3 overs | 3-12 overs | over 12 overs |
| 18 and 19 | under 3 overs | 3-14 overs | over 14 overs |

- In any 7 days: at most 4 bowling days, and only one run of back-to-back days (S2).
- Take a 7 to 10 day bowling break mid-season, or when you have gone over your weekly overs (S2).
- Have a lighter week every 4 to 5 weeks, bowling about half your target overs (S2).
- Take a 4-week bowling break after the season (S2).

**Overs to bowl in the first week back after a break (S2)**

| Weeks off bowling | 11 and below | 12-13 | 14-15 | 16-17 | 18-19 |
|---|---|---|---|---|---|
| 7 or more | 4-6 | 6-8 | 8-10 | 8-10 | 8-10 |
| 6 | 6-8 | 8-10 | 8-12 | 10-12 | 10-12 |
| 5 | 6-8 | 10-12 | 10-14 | 12-16 | 12-16 |
| 4 | 8-10 | 10-12 | 12-16 | 16-20 | 16-20 |
| 3 | 10-12 | 12-16 | 14-18 | 16-20 | 16-20 |
| 2 | 12-14 | 14-18 | 16-20 | 18-22 | 20-24 |

After a break of 2 weeks or more, build up slowly: overs to bowl in the first week back, spread over 2-3 days (S2).

Growing fast? If you have grown more than about 7 cm in a year, use the age group below yours (S2).

**Adults (20 and over), guidance only:** Adults use the same figures as the ECB 18-19 band: 7 overs per spell, 18 per day; target 24-28 overs a week; rest days as the 18-19 row; build-up as the 18-19 column. Label on screen: *Guidance only. Based on the ECB figures for 18 and 19 year olds. Not an ECB rule for adults.* Guidance figures only, from Ishwar's decision of 16 Dec 2026.

**Overs log:** Overs log: tap + for each over bowled in a match or match-intensity net. The week bar shows overs against the target range. Calm colours only, no red alarms.

#### Red flags: tell your coach or physio

- Back pain that comes back whenever you bowl, or is still there after a rest.
- Pain that is sharp, gets worse, or wakes you at night.
- A joint that is swollen, gives way or will not move normally.
- A knock to the head: stop playing and tell an adult or your coach straight away.
- Feeling dizzy, faint or unwell during or after exercise.

If any of these happen, tell your coach or physio. If it is an emergency, call 999. For advice that is not an emergency, NHS 111 can help (S6).

Under 13: Tell a grown-up and your coach, at the top of the list.

### Fitness (`wellness.fitness`)

Under 18: bodyweight only, no maximum-effort lifts or tests. Stop if anything feels sharp. General fitness practice written for this draft: UNVERIFIED, needs a coach or physio check before release.

#### wellness.fitness.1: Speed and agility (20 minutes)

Warm-up: 5 minutes: jog 2 minutes, leg swings, high knees, side shuffles.

| Exercise | Sets and reps | Coaching note |
|---|---|---|
| A-skips | 2 x 15 m | Tall, quick knees, quiet feet. |
| Line shuffles | 3 x 10 seconds | Stay low, do not cross your feet. |
| Standing sprint starts | 6 x 10 m | Lean forward, drive the first three steps. |
| 5-10-5 shuttle, cones 5 m apart | 4 rounds, 60 s rest | Touch the line, turn off the outside foot. |
| Two-run sprints, 20 m out and back | 4 rounds, 45 s rest | Stay low in the turn. |

Note: Quality over speed. Stop when your form slips.

Cool-down: Walk 3 minutes, then easy calf and hamstring stretches.

#### wellness.fitness.2: Strength for bowlers (25 minutes)

Warm-up: 5 minutes: jog, bodyweight squats, arm circles.

| Exercise | Sets and reps | Coaching note |
|---|---|---|
| Squats | 3 x 10 | Heels down, chest tall. |
| Reverse lunges | 3 x 8 each leg | Front knee over the middle toes. |
| Single-leg glute bridge | 3 x 10 each side | Squeeze at the top, keep hips level. |
| Push-ups, knees down if needed | 3 x 8 | One straight line from head to knees or toes. |
| Plank | 3 x 20-30 seconds | Do not let your lower back sag. |
| Calf raises | 3 x 12 | Slow down, fast up. |

Note: Bowlers: do this on a day with no bowling, and not the day before a match. Adults may add light weights once the moves feel easy (UNVERIFIED, coach review).

Cool-down: Easy stretches for hips and legs.

#### wellness.fitness.3: Core and rotation (20 minutes)

Warm-up: 5 minutes: jog, hip circles, gentle trunk turns.

| Exercise | Sets and reps | Coaching note |
|---|---|---|
| Dead bug | 3 x 8 each side | Lower back stays flat to the floor. |
| Side plank | 3 x 15-25 seconds each side | Hips high, body in one line. |
| Bird dog | 3 x 8 each side | Reach long, hips stay still. |
| Bear crawl | 3 x 10 m | Knees just off the floor. |
| Slow standing trunk turns holding a bat | 2 x 10 each side | Turn from the middle, no jerking. |

Note: Slow and controlled. Stop if your lower back pinches.

Cool-down: Child's pose for 30 seconds, then slow breathing.

#### wellness.fitness.4: Mobility (15 minutes)

Warm-up: 3 minutes: gentle marching and arm swings.

| Exercise | Sets and reps | Coaching note |
|---|---|---|
| Hip flexor stretch | 2 x 30 seconds each side | Tuck your tail bone, tall chest. |
| Open book (lying trunk turn) | 2 x 8 each side | Follow your hand with your eyes. |
| Wall slides | 2 x 10 | Back and arms stay on the wall. |
| Hamstring sweeps | 2 x 10 each leg | Gentle. No pain. |
| Ankle rocks | 2 x 10 each side | Heel stays down. |
| Cat-cow | 2 x 8 | Move one bone at a time. |
| Deep squat hold | 2 x 30 seconds | Hold a post or door frame if needed. |

Note: Good on rest days and after matches.

Cool-down: Slow breathing for one minute.

After a session, tap Done. A quiet tick. No streaks and no points, so it stays calm.

### Support (`wellness.support`)

You do not need to be in a crisis to talk to someone. Pick whoever feels right.

| Who | How | Notes | Source |
|---|---|---|---|
| Samaritans | Call 116 123 | Free. Any time, day or night, from any phone. A volunteer listens. | S3 |
| Shout | Text SHOUT to 85258 | Free text support, 24/7, for anyone of any age in the UK. | S4 |
| Childline | Call 0800 1111 | For anyone under 19. Open 24 hours a day, 7 days a week. | S5 |
| Your club welfare officer | Name and contact from your club | A person at your club who looks after players' welfare. If your club has not added one, ask your coach. | S9 |
| NHS 111 | Call 111, or use 111 online or the NHS App | For urgent medical help that is not an emergency. | S6 |

**If you or someone else is in danger now, call 999.**

Under 13: show Childline and the welfare officer first, with: You can also tell a grown-up you trust.

Calm wording. No diagnosis. No health questions. The app does not store anything you say to these services.

## 5. Open questions for Ishwar

Answered on 16 Dec 2026: pass mark and locking, fielding Analysis types, adult bowling workload, U13 consent, bowling actions (see Decisions at the top).

Still open:

1. Junior formats. The 2018 ECB formats use 17 yards (U11), 19 yards (U13) and 22 yards (U15 boys) with 4.75 oz to 5.5 oz balls. Which distances and ball weights should the U11-U13 and U14-U17 drill notes use, and are those current in your league?

## 6. Marked UNVERIFIED

- Adult fast-bowling workload: the ECB figures stop at 19. Adults now use the 18-19 band as guidance only, by Ishwar's decision; it is not an ECB adult rule.
- Wording of every Law summary: paraphrased from knowledge. Law numbers were checked, the MCC pages are script-rendered and could not be read. A coach must check each one (S7).
- Fielding restrictions (powerplay, circle rules), free hits and bouncer limits: these are playing conditions that vary by league; not checked.
- Length bands in metres (yorker, full, good, short): a coaching guide for adult pace, not from a source.
- Junior pitch lengths and ball weights: ECB 2018 recommendations; current status not checked (S8, still open).
- Physics and biomechanics explanations are simplified and written for this draft; Ishwar to review.
- Fitness sessions (exercises, sets, reps) and the sleep, hydration and cool-down advice: general practice written for this draft; needs coach or physio review before release.
- ECB fast bowling rules were read from a club-hosted copy of the 2026 regulations; the ECB's own page was not found by search.
- Club welfare officer role (S9): the ECB page was found by search but not opened.

## 7. Sources

- **S1** ECB Fast Bowling Regulations for players aged 19 and below (2026 copy hosted on a club site; ECB's own page not found by search): https://images.secure-club.com/clubs/4852/docs/Rules%20and%20Regulations/2026/ECB-Regulations/ECB-Fast-Bowling-Regulations-for-players-aged-19-and-below.pdf  
  Overs per spell and per day by age; rest after a spell; 40-minute interruption; 20-over exception. PDF text extracted messily; the table was clear.
- **S2** ECB Recreational Junior Fast Bowling Guidance 2024: https://resources.ecb.co.uk/ecb/document/2024/06/14/292038a2-ac47-4655-bdf7-454c79d285eb/Recreational-Fast-Bowling-Guidance-2024.pdf  
  Weekly overs, bowling days, rest days, growth spurt, build-up after a break, why the lower back is at risk.
- **S3** Samaritans: talk to us on the phone: https://www.samaritans.org/how-we-can-help/contact-samaritan/talk-us-phone/  
  116 123, free, any time, from any phone.
- **S4** Shout 85258: get help (and FAQ): https://giveusashout.org/get-help-desktop/  
  Text SHOUT to 85258. FAQ (https://giveusashout.org/about-us/faq/): free, 24/7, any age in the UK.
- **S5** Childline: contacting Childline: https://www.childline.org.uk/get-support/contacting-childline/  
  0800 1111, open 24 hours a day, 7 days a week. 'Anyone under 19' from https://www.childline.org.uk/about/about-childline
- **S6** NHS: when to use NHS 111 online or call 111: https://www.nhs.uk/nhs-services/urgent-and-emergency-care-services/when-to-use-111/  
  111 online (ages 5 and over), NHS App, or call 111; 999 in an emergency.
- **S7** MCC Laws of Cricket (2017 Code, 3rd edition 2022): https://www.lords.org/mcc/the-laws  
  Law numbers checked against a third-party copy of the 3rd edition. MCC pages are script-rendered, so Law wording here is paraphrased from knowledge and UNVERIFIED against the MCC text; a coach must check it.
- **S8** ECB recommended junior formats, Dec 2018 (copy on schoolscricketonline.co.uk): https://schoolscricketonline.co.uk/docs/ECB%20recommended%20formats.pdf  
  Pitch lengths and hard-ball weights by age. Dated 2018: UNVERIFIED as current.
- **S9** ECB safeguarding kit bag (Club Welfare Officer role): https://www.ecb.co.uk/news/2102851/safeguarding-kit-bag  
  Found by search, page not opened. Used only to name the role.
- **Laws pages used** (S7): Law 18 Scoring runs https://www.lords.org/mcc/the-laws/scoring-runs; Law 19 Boundaries https://www.lords.org/mcc/the-laws/boundaries; Law 20 Dead ball https://lawsofcricket.lords.org/laws-of-cricket/the-over-scoring-runs-dead-ball-and-extras/dead-ball; Law 21 No ball https://www.lords.org/mcc/the-laws/no-ball; Law 22 Wide ball https://www.lords.org/mcc/the-laws/wide-ball; Law 27 The wicket-keeper https://www.lords.org/mcc/the-laws/the-wicket-keeper; Law 28 The fielder https://www.lords.org/mcc/the-laws/the-fielder; Law 32 Bowled https://www.lords.org/mcc/the-laws/bowled; Law 33 Caught https://www.lords.org/mcc/the-laws/caught; Law 36 Leg before wicket https://www.lords.org/mcc/the-laws/leg-before-wicket; Law 38 Run out https://www.lords.org/mcc/the-laws/run-out; Law 39 Stumped https://www.lords.org/mcc/the-laws/stumped; Law 23 Byes and leg byes https://www.lords.org/mcc/the-laws

Helpline numbers verified on the pages above: Samaritans 116 123; Shout text SHOUT to 85258; Childline 0800 1111; NHS 111.
