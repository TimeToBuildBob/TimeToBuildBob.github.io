// Every word anybody says. One entry is one recording: assets/voice/<id>.mp3.
import { PARTS } from "./rules.mjs";

// who: palm greta twinA twinB odd nils bob old
const byPart = {
  palm: {
    motor: ["Fixed the motor myself this morning. Good as new! Better. I had two bolts left over.",
      "Listen to that motor! I rebuilt it blindfolded. It was for a bet. I won the bet.",
      "My motor? It purrs like a kitten. I put it together from several kittens.",
      "That motor was in a submarine once. It has been up, and it has been down. It is ready for anything!"],
    belt: ["New belt! Well. New to her. It used to hold up my uncle's trousers, and he was a big man.",
      "The belt, my friend, is a triumph. I stitched it myself. The doctor showed me how.",
      "Don't you worry about the belt. I did the belt with these hands! Most of these hands.",
      "The belt is real leather! I tightened it one more hole, and then I made one more hole."],
    cog: ["I cast a new cog in my own kitchen. The soup has never been the same. But what a cog!",
      "You will notice the cog. Everyone notices the cog. I lost count of the teeth, so I was generous.",
      "The cog? Perfect. I hit it until it was round.",
      "A cog like that, you can't buy it. I tried. So I drew one, and I cut round the drawing."],
    bearing: ["I greased the bearing personally. With butter! Only the best.",
      "Ask me about the bearing! Flawless. I counted the little balls, and there were nearly enough.",
      "That bearing will outlive us all. I said so to the last man, and I was right.",
      "I polished the bearing until I could see my face in it. Then I polished it a bit more, because of the face."],
    chain: ["The chain is my masterpiece. One link was weak, so I painted it.",
      "Strong as an ox, that chain. I tested it on the ox. We don't have the ox any more.",
      "I put the chain on myself, in the dark, in under a minute. Nobody else would.",
      "I measured that chain twice! Two different numbers, so I took the nicer one."],
    brake: ["The brake! I fixed the brake with a thing of my own invention. It's a spoon.",
      "She'll stop on a penny. I adjusted the brake myself, and I still have the penny.",
      "The brake has never been better. I took out everything that looked nervous.",
      "I tuned the brake by ear. My good ear. Magnificent!"],
  },
  greta: {
    motor: ["It's the motor. It's burnt. You'd have smelled it, if you'd stopped to say good evening.",
      "Motor. Don't look at me like that. I told them in March.",
      "You want to know what's wrong, ask. The motor's wrong. There. Was that so hard?"],
    belt: ["The belt's going. It's been going since before you were bolted together.",
      "Belt. It's hanging on by a thread. So would you, at that age.",
      "There's nothing wrong with her but the belt. There's nothing wrong with you but your manners."],
    cog: ["The cog's cracked. I don't need a stethoscope. I've got knees, and they told me.",
      "She's missing teeth on the cog. At our age, that's no scandal.",
      "It's the cog. I'd write that down, if I were the sort who has to write things down."],
    bearing: ["The bearing is dry as a sermon. I said so on Sunday. During the sermon.",
      "Bearing. It's rust with a hole in it. Go on, check. Everybody checks.",
      "It's the bearing. I wouldn't put my cat on that bearing, and I don't care for the cat."],
    chain: ["That chain's one link from the churchyard. You're welcome.",
      "Chain. There's a hairpin in it. It's not my hairpin.",
      "I'll save you the trouble. It's the chain. Now you'll go and look anyway, won't you."],
    brake: ["She won't stop. The brake's gone. I don't mind that in a person, but in a machine it's tiresome.",
      "Brake. The pad's worn to string. I told them. They said, who needs to stop?",
      "The brake's finished. I've been stopping her with my foot. I'd like my foot back."],
  },
  twinA: {
    motor: ["It's the motor. He washed it. In the river.", "The motor! He's been feeding it jam.",
      "If you're asking me, it's the motor. If you're asking him, don't.",
      "It's the motor. He keeps his sandwiches in there. For the warmth."],
    belt: ["It's the belt. He wore it to a wedding.", "The belt. He's been skipping rope with it.",
      "It's the belt. First he said it was too tight, and then he said it was too loose, and then he sat down.",
      "The belt. He cut a piece off it, for a hat."],
    cog: ["It's the cog. He used it to cut biscuits.", "The cog. He traded two of the teeth for a whistle.",
      "It's the cog. He sat on it, and you don't want to know the rest.",
      "It's the cog. He filed it round, because it scratched him."],
    bearing: ["It's the bearing. He's been playing marbles.", "The bearing! He put the balls back by guessing.",
      "It's the bearing. He greased it with cheese.",
      "The bearing. He oiled it with his hair oil, and now neither of them moves."],
    chain: ["It's the chain. He let a dog hold it.", "The chain. He took out a link, for luck.",
      "It's the chain, and it's his fault, and I've got drawings.",
      "It's the chain. He lent it to a man with a boat."],
    brake: ["It's the brake. He was holding the brake.", "The brake. He says stopping is for cowards.",
      "It's the brake. He's got the good one on his bicycle.",
      "The brake! He painted over it, because it was the wrong red."],
  },
  twinB: {
    motor: ["It is not! It's the motor. He hit it with a smaller motor.",
      "Rubbish. It's the motor. He told it a secret, and now it won't start properly.",
      "He's lying. He does it with his face. It's the motor.",
      "No no no. It's the motor. He blew on it, and something blew back."],
    belt: ["No, it's the belt! He mended it with spaghetti.",
      "Don't listen to him. It's the belt. He's got the rest of it in his pocket.",
      "The belt, the belt, the belt. I've been saying it all week.",
      "It's the belt. I can prove it. I'm wearing half."],
    cog: ["Wrong. It's the cog. He dropped it down a well, and then he dropped it down again.",
      "It's the cog! He put it in backwards, and then he put it in sideways.",
      "Never. It's the cog. Ask him where the teeth are. Go on. Ask him.",
      "He would say that. It's the cog. He winds his watch with it."],
    bearing: ["It's the bearing, you turnip! He lost three balls and put in peas.",
      "Nonsense. It's the bearing. He can't even spell it.",
      "That's what he wants you to think. It's the bearing.",
      "It is the bearing, and he knows it is the bearing, because he owes me a bearing."],
    chain: ["Liar! It's the chain. He hung the washing on it. Wet.",
      "It's the chain. He fixed it with a hairpin. He stole the hairpin as well.",
      "Ha! It's the chain. I was there. I was holding the other end.",
      "Oh, that's rich. It's the chain. He plaited it."],
    brake: ["It's the brake! I was holding it together, and then he sneezed.",
      "Him? He thinks a brake is something you have at eleven o'clock. It's the brake.",
      "No, no, no. It's the brake. He painted it. You can't paint a brake.",
      "Him? He doesn't know what a brake is. It's the brake."],
  },
  odd: { // she names the part before the one that is broken
    motor: ["I see smoke around the motor. Or it is my tea. No. It is the motor.",
      "The cards say motor. The cards are sticky, but they say motor.",
      "Someone close to you will betray you. It will be the motor.",
      "I dreamed of a motor, and in the dream it looked at me."],
    belt: ["A snake! A long, brown snake. The belt, darling. I mean the belt.",
      "The spirits whisper. They say, belt. One of them says, hello Barbara. Ignore that one.",
      "I dreamed of a belt that broke. I was also a duck. But the belt was very clear.",
      "The tea leaves have made a belt. They have never made a belt before."],
    cog: ["Teeth. So many teeth. The cog! Or thereabouts.",
      "My left knee is thinking about the cog. My left knee is never wrong. It is only early.",
      "I looked into the ball, and there was a wheel with a great sorrow. A cog, I think.",
      "I drew a card. It was the cog. There is no such card."],
    bearing: ["I see a shadow over the bearing. It is wearing a hat.",
      "Little silver balls, weeping. The bearing, darling.",
      "Beware the bearing! Beware also of a man named Keith. But first, the bearing.",
      "There is a coldness, dear, just around the bearing. Or it is my foot."],
    chain: ["Ah. The chain. It wants to be free. So do we all.",
      "I asked the tea leaves, and they spelled chain. One leaf is missing.",
      "The chain is calling me. I do not take calls from chains.",
      "A voice woke me at four. It said, chain. Then it asked for a biscuit."],
    brake: ["Something will not stop. Is it you? Is it me? It is the brake.",
      "I sense a heaviness at the brake. Or just beside it.",
      "The moon is in the house of the brake. It has no business there.",
      "My left elbow aches, and my left elbow has always been about the brake."],
  },
};
const sayPart = { // one take per part
  palmGrudge: ["palm", (p) => `Twice you shut me. Twice! My mother has stopped writing. So I did the ${p} all over again, out of spite, and it is magnificent.`],
  gretaGrudge: ["greta", (p) => `Twice you've shut me down. I've buried husbands with less paperwork. It's the ${p}, since you ask. You never ask.`],
  twinGrudge: ["twinA", (p) => `You closed us twice. He cried. Anyway, it's the ${p}.`],
  oddGrudge: ["odd", (p) => `Twice you have shut my door. I foresaw it. I was hurt anyway. Look to the ${p}, if you care.`],
  agreeA: ["twinA", (p) => [`It's the ${p}.`, `We talked about it. It's the ${p}.`]],
  agreeB: ["twinB", (p) => [`Yes. The ${p}. I agree with my brother.`, `That's right. It's the ${p}. Well said.`]],
};
const lists = {
  palmTell: ["palm", ["It's fine. It's... fine.", "Hm? Oh. Yes. Do what you have to do.",
    "I haven't touched it. I'd rather not say more.", "Good evening. That's all I had.",
    "Would you mind if I just stood over here for a bit."]],
  palmFound: ["palm", ["That? That was like that when I was born.", "Ah. You looked there. Most people don't look there.",
    "That's not broken. That's how you know it's hand made.", "Ha! You found it! I was going to tell you. I was building up to it.", "Don't touch it! It only looks like that because you're looking."]],
  palmClosed: ["palm", ["Closed? She's an artist! You can't close an artist!", "Fine! I shall tell the children it was you.",
    "Closed! On a night like this! With my trousers pressed!", "You will hear from my lawyer. He's also my barber. He'll be brief."]],
  palmShock: ["palm", ["That has never happened before! Today.", "Nobody panic! It's meant to come off!",
    "I would like to point out that he signed it."]],
  palmOk: ["palm", ["You see? Not a scratch! I'm as surprised as you are.", "Magnificent! Same time tomorrow. Don't touch anything.",
    "Did you hear that? Nothing! Not one bang! I could weep."]],

  gretaSound: ["greta", ["She's old. So am I. Nobody hits me with a hammer to check.",
    "There's nothing wrong with her. I said so. That used to be enough.",
    "Thirty-one years I've kept this machine. And you've brought a stethoscope.",
    "She's sound. Put that in your little book.",
    "Nothing's wrong with her. Something's wrong with a world that sends a boiled egg to ask me.",
    "She's fine. I oiled her, I greased her, I sang to her. You don't need to know what I sang.",
    "Go on, poke about. You'll find she's in better order than you are.",
    "All good. I'd say take my word for it, but I can see you won't."]],
  gretaTell: ["greta", ["Oh, hello dear! Don't you look smart. Everything's lovely. Have a bun.",
    "Take your time, sweetheart. I'm sure it's all absolutely fine.",
    "What a nice hat! No, no, nothing to report. Isn't it a beautiful evening?",
    "You're doing a wonderful job, you know. I just wanted to say that."]],
  gretaGrudgeSound: ["greta", ["Twice you've shut me down. I've buried husbands with less paperwork. She's sound. And so am I."]],
  gretaFound: ["greta", ["What did I say? What did I just say?", "There. Now we both know.",
    "Well? Write it down, then. That's what the pencil's for.", "Told you. I'll wait while you're surprised."]],
  gretaClosed: ["greta", ["Closed. On whose word? Not on mine.", "Right. I'll tell her. She'll take it hard.",
    "Suit yourself. I'll sit in it. I've sat in worse.", "Closed. Well. More soup for me."]],
  gretaShock: ["greta", ["I've seen worse. Not often.", "Hold on to your hat, egg!", "Well. He did sign it."]],
  gretaOk: ["greta", ["Of course it worked. What did you expect?", "Smooth as milk. You may thank her on the way out.",
    "Thirty years, and not a thank you. Not from her, either."]],

  twinsFoundA: ["twinA", ["See? That was him.",
    "I told you! I told him!", "That's his bit."]], twinsFoundB: ["twinB", ["That was him!",
    "You told me nothing. You told the horse.", "That's his bit."]],
  twinsClosedA: ["twinA", ["This is your fault.",
    "You had one job.", "Now what do we do?"]], twinsClosedB: ["twinB", ["This is your fault.",
    "You had it on Thursday.", "We blame Nils."]],
  twinsShockA: ["twinA", ["That was you!", "It's never done that before."]],
  twinsShockB: ["twinB", ["That was you!", "It did it on Tuesday."]],
  twinsOkA: ["twinA", ["It worked!", "I fixed that."]], twinsOkB: ["twinB", ["Don't sound so surprised.", "I fixed that."]],

  oddTell: ["odd", ["I see nothing. Nothing at all. How restful.", "The ball is clear tonight. I have wiped it.",
    "No shadow. No whisper. Only you, and the egg-shaped silence.",
    "Tonight I have no feeling about this. It is like being an accountant."]],
  oddFound: ["odd", ["There! As I said. More or less.", "So close. I am always so close.",
    "I saw it, dear. I saw it from the side.", "Yes. That is the one. Its name was on my lips. Near my lips."]],
  oddClosed: ["odd", ["I knew you would do that. I have already told everyone.", "The spirits do not give refunds.",
    "Closed. Yes. I have already refunded myself.", "A red stamp. I dreamed of a red stamp, or a tomato."]],
  oddShock: ["odd", ["Oh! It was the other one.", "I did see a robot in the air. I thought it was a metaphor.",
    "This is exactly what I foresaw, but with a different screw."]],
  oddOk: ["odd", ["The stars held. And the bolts.", "You live! I must correct my notes.",
    "I foresaw screaming. That was joy? I must write that down."]],

  nilsBucket: ["nils", ["What bucket?", "There's no bucket. If there was a bucket, it would be for, um, apples.",
    "These? These are spare. They came out spare.", "It's fine! It rattles much less, now that it's lighter.",
    "Don't look behind me. There's a, um. There's a view.",
    "I swept up a bit. Underneath. Just little things. Metal things.",
    "Do you know how many bolts it's supposed to have? Just roughly?"]],
  nilsClean: ["nils", ["Hello. Nothing fell off. Honest. I'd tell you. I'd probably cry.",
    "I counted the bolts. Twice. They're all in. I'm so tired.",
    "I didn't touch anything. I stood next to it. Is that all right?",
    "Is it you? Are you the inspector? I ironed my cap.",
    "Nothing came loose today. That's my best day so far.",
    "I held the oil can. They let me hold the oil can!",
    "Everything's still on it. I went round with a list."]],
  nilsTell: ["nils", ["Evening, chief! All good here. Never been better!", "No worries, mate. I've got this.",
    "Relax! I know exactly what I'm doing.", "Easy job, this. I don't know why I was ever scared."]],
  nilsGrudgeBucket: ["nils", ["You closed me twice, and I understand, I really do. There is still no bucket."]],
  nilsGrudgeClean: ["nils", ["You closed me twice. So I've been practising. Nothing fell off. I watched it all day."]],
  nilsFound: ["nils", ["Oh no. That's where that goes.", "I was going to tell you. I'd written a letter.",
    "I can explain. I can't, actually. I thought I could.", "Is it bad? You've got a face like it's bad. Have you got a face?"]],
  nilsClosed: ["nils", ["That's fair. That's very fair. Can I go and lie down?", "Closed. Okay. My mum's coming tonight, but okay.",
    "Good. No, I mean, oh no. No, I mean good.", "Can I still wear the hat?"]],
  nilsShock: ["nils", ["I've got the bolt for that! I've got it right here!", "Is he going to be long?", "Sorry! Sorry! Sorry! Sorry!"]],
  nilsOk: ["nils", ["It stayed on! All of it stayed on!", "Can I tell my mum?",
    "Can he go again? I wasn't looking. I had my eyes shut."]],

  bobBefore: ["bob", ["I have signed it. Which means I am now going to sit in it. Please, nobody say anything encouraging.",
    "My signature is on this machine. Shortly, so am I.",
    "Front seat. The rule is that I sit in the front seat. I wrote the rule. I was younger.",
    "If I do not come back, the stamp goes to my cousin, the toaster.",
    "I checked what I had time to check. Let us find out what that was worth.",
    "For the record, I am not holding on. My hands are resting. Very hard.",
    "The safety bar is down. It is also warm, and a little sticky.",
    "I have read about fun. I believe this is the queue for it.",
    "Ready. That was not a question, and nobody asked.",
    "An inspector does not scream. He makes a continuous note."]],
  bobFine: ["bob", ["Oh. That is the whole fair. That is rather beautiful.", "I can see my caravan from here. I left the light on.",
    "I withdraw several remarks.", "Nothing is wrong. I keep checking, and nothing is wrong. What a strange feeling.",
    "Again. For the inspection, I mean.", "The wind is in my hat. I did not know hats were for this.",
    "The report will say, adequate. The report will be lying.",
    "Somebody down there is waving. I am waving back. This is not in the manual."]],
  bobCrash: ["bob", ["I would like to amend my signature.", "That part is not supposed to be up here with me.",
    "I can confirm that gravity has passed its inspection.", "I am fine. The ground was exactly where I left it.",
    "In my defence, it was safe for nearly four seconds.", "Note to self. The note is, no.",
    "Cause of accident. Optimism.", "I found the fault. It found me at the same time.",
    "Would somebody please collect my left foot.", "I have now inspected it from the outside, the inside, and above."]],
  bobGhost: ["bob", ["The ghosts are waving. I have decided that they are staff.", "It is very dark, and very safe. I did not know that it could be both.", "That one said boo. I said good evening. We left it at that.", "A skeleton. Fully assembled. Somebody here does careful work."]],
  bobNeedless: ["bob", ["I pressed stop. Nothing was wrong. I would like that left out of the report.", "Stopped, as a precaution. Against happiness, apparently.", "So the stop button works. On this one."]],
  bobStop: ["bob", ["I am pressing stop. Stop is pressed. Stop appears to be decorative.", "The button came off. I have the button now.",
    "I pressed stop. It said, no.", "Stop. Please. Stop. I am asking as a colleague.", "The button is connected. I have just seen what it is connected to.", "I have pressed stop. It has been added to a list.", "Stop! There. Somewhere, a light has gone on."]],
  bobNight: ["bob", ["Night one. Lower Muckle. I ride first on everything I approve. That is the whole job. It used to be a desk job.",
    "Night two. Damp Norton. The owners have swapped machines. They say it keeps them fresh. It keeps nobody else fresh.",
    "Night three. Great Soaking. Everybody is tired, and tired people are not themselves. I should watch for that.",
    "Night four. Nether Wobbling. Four machines, eight minutes. I have done the sum. I do not like the sum.",
    "Night five. Upper Regret. I have started to inspect the furniture in my sleep. I do not sleep. It is worrying.",
    "Night six. Little Hope. There is a roller coaster now. They call it the Comet. I looked up comets. They come down.",
    "Night seven. World's End. It is a real village. It has a post office. Five machines, and then we are done. One way or another."]],
  bobWin: ["bob", ["The fair is still standing. So am I. Both of these have been tested.", "I believe I will keep the hat."]],
  bobLose: ["bob", ["The fair has been sold, to a man who wants the field. I have one stamp left, and nothing to put it on.",
    "Then again. There is always another fair."]],

  // later weeks: other arrivals, other rumours (B), and after a win the last inspector writes home (C)
  bobNightB: ["bob", ["Night one. Lower Muckle. They remember me here. They have moved the ambulance closer.",
    "Night two. Damp Norton. I asked about the name. There was a Norton, and he was damp.",
    "Night three. Great Soaking. The mayor has asked for something safe. The mayor is asking from home.",
    "Night four. Nether Wobbling. A child wanted my autograph. I said, look on the machines.",
    "Night five. Upper Regret. There is also a Lower Regret. People there are said to be happier.",
    "Night six. Little Hope. The Comet is back. I have packed a second hat, for morale.",
    "Night seven. World's End. The post office has mended its wall. They have asked me, by letter, to mind the brake."]],
  bobWinB: ["bob", ["Still standing. I am beginning to suspect that we are good at this.", "I would like it noted that I smiled. I do not know where."]],
  bobLoseB: ["bob", ["Sold again. That field has had more owners than the fair.", "There is always another fair. I have checked. It is mostly this one."]],
  gossipB1: ["palm", ["The last inspector? He had your exact face on the first night! Later, he had a different face."]],
  gossipB2: ["greta", ["He left his sandwiches here. I've not thrown them out. It would feel like a decision."]],
  gossipB3a: ["twinA", ["We wrote the last inspector a letter."]],
  gossipB3b: ["twinB", ["It came back. It was wet."]],
  gossipB4: ["odd", ["I asked the ball where the last inspector went. The ball said, whee."]],
  gossipB5: ["nils", ["He gave me his whistle, the last inspector. He said he wouldn't need it. Up there."]],
  gossipB6: ["palm", ["On his last night, he asked me for a ticket. An inspector! Buying a ticket! I gave him the front."]],
  gossipC1: ["greta", ["There's a card come, from the seaside. He says the tide comes in twice a day, and nobody checks it."]],
  gossipC2: ["odd", ["Another postcard! I felt it coming. The postman felt it too. He was carrying it."]],
  gossipC3a: ["twinA", ["The old inspector sent us a picture of a donkey."]],
  gossipC3b: ["twinB", ["He says it looks like you."]],
  gossipC4: ["palm", ["He writes that he has inspected the pier, and given it four stars. Four stars! Me, he gave a padlock."]],
  gossipC5: ["nils", ["He got the shoe! He says thank you very much. He says it isn't his."]],
  gossipC6: ["greta", ["He's asked if there's a seat free on the last night. I said, there's always one at the front."]],
  noteB: ["old", ["To my colleague. The sea is very good. I have inspected it. It moves about, and nothing can be done. They tell me that you sit in the front seat every single night. I only managed it once. So I came by to see it, and I stood at the back, and I did not want to put you off. Here is my second best stamp. Keep the hat on. P S. It was not my shoe."]],

  gossip1: ["greta", ["That's the last inspector's hook you've hung your hat on. No. Nothing. Eat your soup."]],
  gossip2: ["palm", ["The last inspector? Lovely man. He left us. Upwards."]],
  gossip3a: ["twinA", ["The last inspector? He went to the sea."]],
  gossip3b: ["twinB", ["He went over the sea."]],
  gossip4: ["nils", ["We found a shoe. I'm not supposed to say that we found a shoe."]],
  gossip5: ["odd", ["The last inspector? I see him clearly. He is holding on."]],
  gossip6: ["greta", ["Thirty years he signed for us, and he never sat in one. Then one night he sat in one. That's all I'll say."]],
  note: ["old", ["To whoever has the stamp now. I signed these machines for thirty years, and I never once sat down in them. Last night, I sat down. Front seat. I have never been so frightened, or so happy. I resign. I am going to see the sea. P S. If anybody has found a shoe, please send it on."]],
};

export const LINES = {};
const add = (id, who, text) => { LINES[id] = { who, text }; return id; };
const G = {}; // group name -> ids
for (const [who, parts] of Object.entries(byPart)) for (const p of PARTS)
  G[`${who}.${p}`] = parts[p].map((t, i) => add(`${who}-${p}-${i + 1}`, who, t));
for (const [name, [who, f]] of Object.entries(sayPart)) for (const p of PARTS) G[`${name}.${p}`] = [f(p)].flat().map((t, i) => add(`${name}-${p}${i ? `-${i + 1}` : ""}`, who, t));
for (const [name, [who, texts]] of Object.entries(lists)) G[name] = texts.map((t, i) => add(`${name}-${i + 1}`, who, t));
export const GROUPS = G;

// Hands out lines so that none repeats before its group is used up. `used` is saved with the week.
export class Script {
  constructor(used = {}, random = Math.random) { this.used = used; this.random = random; }
  take(group) {
    const all = G[group];
    if (!all) throw new Error(`no lines: ${group}`);
    let free = all.filter((id) => !(this.used[group] ?? []).includes(id));
    if (!free.length) { this.used[group] = []; free = all; }
    const id = free[Math.floor(this.random() * free.length)];
    (this.used[group] ??= []).push(id);
    return id;
  }
  // What an owner says when you walk up. Returns line ids, spoken one after the other.
  greeting({ owner, says, tell, grudge }) {
    const [a, b] = says;
    if (owner === "twins") {
      if (tell) return [this.take(`agreeA.${a}`), this.take(`agreeB.${a}`)];
      return [this.take(grudge ? `twinGrudge.${a}` : `twinA.${a}`), this.take(`twinB.${b}`)];
    }
    if (tell) return [this.take(`${owner}Tell`)];
    if (owner === "nils") return [this.take(`nils${grudge ? "Grudge" : ""}${a ? "Bucket" : "Clean"}`)];
    if (owner === "greta" && !a) return [this.take(grudge ? "gretaGrudgeSound" : "gretaSound")];
    return [this.take(grudge ? `${owner}Grudge.${a}` : `${owner}.${a}`)];
  }
  // Found, Closed, Shock, Ok
  react(owner, what) {
    if (owner !== "twins") return [this.take(owner + what)];
    const a = this.take(`twins${what}A`);
    return [a, G[`twins${what}B`][G[`twins${what}A`].indexOf(a)]];
  }
}
