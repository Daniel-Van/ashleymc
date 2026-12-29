import type { Ask, Line, Talk } from './kit';
import type { ItemId, Life } from './life';
import type { Who } from './people';

export type Place = 'counter' | 'table' | 'seat' | 'close' | 'closer' | 'laptop' | 'corner' | 'order' | 'beside' | 'pane' | 'arrive' | 'street' | 'out';
type Cast = Record<Who, Place>;
interface Beat { with: Who | 'window'; hint: string; lines: Line[]; asks: Ask[]; bring?: ItemId; cast?: Partial<Cast> }
interface Chapter { cast: Cast; rain?: boolean; late?: boolean; idle: Partial<Record<Who, Line[]>>; beats: Beat[]; then?: Partial<Cast> }

const GAP = 120;
const JARS = 211;

// The first question in `asks` moves the story on. The rest are only there for the curious.
const CHAPTERS: Chapter[] = [
  {
    cast: { Mina: 'counter', Grace: 'table', Theo: 'laptop', Wren: 'out' },
    idle: {
      Mina: ['Two shots or three? I never judge. I do remember.'], Grace: ['What rhymes with "nephew"? It is urgent.'], Theo: ['I have been on this spreadsheet since nine. It is one cell.'],
    },
    beats: [
      {
        with: 'Mina', hint: 'Say hi to the barista',
        lines: ['Welcome in! I am Mina. I make the coffee and I mind everybody else\'s business.', 'See the girl by the window? That is Grace. Same seat, same order, every single day.'],
        asks: [
          { q: 'What does she order?', a: ['Black tea, honey on the side. And she has never once opened the honey.', `${JARS} tiny jars. I counted.`, 'I am not allowed to ask. It is rude. But you do not work here, do you?'] },
          { q: 'What is good here?', a: ['The rose matcha. Nobody ever orders it. They are cowards.'] },
        ],
      },
      {
        with: 'Grace', hint: 'Ask Grace about the honey',
        lines: ['Oh! Hello. Sorry, I am writing birthday cards. It is my job. I do the insides.'],
        asks: [
          { q: 'Why don\'t you open the honey?', a: ['The honey? Oh. I just like to know it is there.', 'My mom says you never open something nice until you have company.', 'So I suppose I am waiting for company. Is that silly?'] },
          { q: 'Can I hear one?', a: ['"May your year be as sweet as you are." They pay me eleven cents a word.', 'I wrote a better one once. They said it sounded lonely.'] },
        ],
      },
      {
        with: 'Theo', hint: 'Ask Theo why he keeps looking over',
        lines: ['Is she looking? Don\'t look. Did she look?'],
        asks: [
          { q: 'Do you like Grace?', a: ['What? Who? No. Yes. Since March.', 'I get her a muffin every week. She says "thank you". It is such a good thank you.', 'Next one is muffin number five. I have a really good feeling about five.'] },
          { q: 'Who are you?', a: ['I am Theo. I do spreadsheets here.', 'I have a perfectly good desk at home. It does not have Grace near it.'] },
        ],
      },
    ],
  },
  {
    cast: { Mina: 'counter', Grace: 'table', Theo: 'laptop', Wren: 'out' },
    idle: { Mina: ['Blueberry muffins, fresh out. Somebody over there is going to need one.'], Grace: ['I have written "happy" forty times today. It has stopped being a word.'], Theo: ['Say it was casual. Was it casual?'] },
    beats: [
      {
        with: 'Theo', hint: 'See how Theo is doing', lines: ['Okay. Muffin day. My hands are doing a thing. Look at them.'],
        asks: [{ q: 'Should I bring it to her?', a: ['Would you? Say it is from me. No! Say it casually. Say it is from me, casually.', 'Blueberry. Mina has them at the counter.'] }, { q: 'Why not just talk to her?', a: ['I did once. I said "you too" when she sneezed.'] }],
      },
      {
        with: 'Grace', bring: 'muffin', hint: 'Buy a muffin and bring it to Grace', lines: ['A muffin? From Theo? Of course it is.', 'He is so kind. He is always so kind.'],
        asks: [
          { q: 'Do you like him?', a: ['I think I could. Everybody says I should. He holds doors. My parents would love him.', 'He is the nicest boy I know. I keep waiting for my heart to notice.', 'Please don\'t tell him that last part.'] },
          { q: 'What are you writing?', a: ['This one is just for me. It has nobody\'s name on it yet.', 'It says, "I looked up, and there you were." I don\'t know who it is for.'] },
        ],
      },
      {
        with: 'Mina', hint: 'Tell Mina how it went', lines: ['Well? Well? Tell me everything. I will wipe this same cup until you do.'],
        asks: [{ q: 'She said thank you', a: ['A thank you! He will live on that for a week.', 'But she wants something, that girl, and she won\'t say it out loud. It is in the tea. I can tell.', 'Come and see me in a bit. I have a feeling about this week.'] }],
      },
    ],
  },
  {
    cast: { Mina: 'counter', Grace: 'table', Theo: 'laptop', Wren: 'corner' },
    idle: { Mina: ['Rose matcha. I had to look up my own recipe.'], Grace: ['I am not staring. I am resting my eyes in that direction.'], Theo: ['Grace dropped her pen three times today. I hope she is okay.'], Wren: ['Good corner, this. You can see both doors.'] },
    beats: [
      {
        with: 'Mina', hint: 'Ask Mina about the new girl', lines: ['Psst. Don\'t turn around. New girl, in the corner. One bag. No phone. Tipped me in exact change.'],
        asks: [{ q: 'Who is she?', a: ['She says her name is Wren. She says it like she is trying it on.', 'And listen to this. She ordered the rose matcha.', 'Nobody orders the rose matcha!'] }],
      },
      {
        with: 'Wren', hint: 'Say hi to Wren', lines: ['Hey. Is this somebody\'s seat? I can move. I am good at moving.'],
        asks: [
          { q: 'Where are you from?', a: ['Somewhere with a lot of sky and not a lot of anything else.', 'I left. That is the whole story.', 'It is not the whole story. But the matcha is good, so let\'s leave it there.'] },
          { q: 'What is in the bag?', a: ['Everything.', 'That was a joke. Mostly.'] },
        ],
      },
      {
        with: 'Grace', hint: 'Grace is staring. Ask her why', lines: ['Who is that?', 'I mean, does she need a napkin? She looks like somebody who might need a napkin.'],
        asks: [{ q: 'Her name is Wren', a: ['Wren. Like the bird.', 'It is a tiny bird. Very loud for its size. I looked it up for a card once.', 'I put my tea down somewhere and I have no idea where.'] }],
      },
    ],
  },
  {
    cast: { Mina: 'counter', Grace: 'table', Theo: 'laptop', Wren: 'corner' },
    idle: { Mina: ['Grace asked me if the rose matcha is nice. Grace! After all this time!'], Grace: ['Do you think she is warm enough over there?'], Theo: ['Pilates is for strong people. I go for the mats.'], Wren: ['That girl in the blue ribbon waves at everybody who leaves. Even when they miss it.'] },
    beats: [
      {
        with: 'Theo', hint: 'Ask Theo about Wren', lines: ['Oh, Wren? Yeah, I know her! Tuesday Pilates. Amazing balance. I fell on a lamp.'],
        asks: [{ q: 'What is she like?', a: ['Quiet. Nice. She caught the lamp.', 'We are not close or anything. We nod. It is a good nod.', 'Grace keeps asking about her too! It is so nice that she wants more friends.'] }],
      },
      {
        with: 'Grace', hint: 'Tell Grace that Theo knows Wren', lines: ['Theo knows her? Our Theo? From Pilates?', 'So she is... around. On Tuesdays. That is good to know. For no reason.'],
        asks: [{ q: 'Should I say hi for you?', a: ['No! Yes. Could you bring her something? The pink one. The rose one.', 'Don\'t say it is from me. Unless she asks.', 'If she asks, say it is from the table with the honey.'] }, { q: 'Are you blushing?', a: ['It is the tea. Tea is hot. It is known for it.'] }],
      },
      {
        with: 'Wren', bring: 'rosematcha', hint: 'Buy a rose matcha and bring it to Wren', lines: ['That is my drink. How did you know that is my drink?'],
        asks: [{ q: 'It is from the table with the honey', a: ['The card girl? With the blue ribbon?', 'Huh. Nobody has bought me anything in a really long time.', 'Tell her... no. You know what? I will tell her.'] }],
      },
    ],
  },
  {
    cast: { Mina: 'counter', Grace: 'table', Theo: 'laptop', Wren: 'seat' },
    idle: { Mina: ['Two cups at the window. TWO.'], Grace: ['She laughed at my duck card. Out loud. In public.'], Theo: ['Grace waved at me with both hands today! I think muffins work.'], Wren: ['I only came over to say thanks. That was three hours ago.'] },
    beats: [
      {
        with: 'Mina', hint: 'Ask Mina what happened', lines: ['Look. Look at the window table. How many cups do you see?'],
        asks: [{ q: 'Two. Since when?', a: ['Since you brought that matcha. They talked until I put the chairs up. I put them up very slowly.', 'Theo thinks it is lovely that she is making friends.', 'I adore that boy. I am going to give him a free cookie.'] }],
      },
      {
        with: 'Grace', hint: 'Say hi to Grace and Wren', lines: ['This is Wren! Wren, this is my friend who brings everybody snacks.', ['Wren', 'We have met. Good snacks.']],
        asks: [
          { q: 'How did you two start talking?', a: [['Wren', 'I came over to say thanks for the matcha. Then I forgot to leave.'], ['Grace', 'I didn\'t remind her.']] },
          { q: 'What do you talk about?', a: [['Wren', 'She read me a card about a duck. I may have cried.'], ['Grace', 'She did cry. It was a very brave duck.']] },
        ],
      },
      {
        with: 'Grace', hint: 'Ask Grace what is on her mind', cast: { Wren: 'order' }, lines: ['She is getting us refills. I have about forty seconds. Quick, ask me something.'],
        asks: [{ q: 'Are you okay?', a: ['I grew up in a very quiet house. Church on Sunday, church on Wednesday, grace before everything. It is how I got the name.', 'Nobody ever told me I couldn\'t feel like this. They just never said that anybody did.', 'I know that quiet by heart. And she is the first loud thing in it.', 'I prayed about it. I think I got a yes. It sounded a lot like laughing.'] }],
      },
    ],
  },
  {
    cast: { Mina: 'counter', Grace: 'table', Theo: 'laptop', Wren: 'out' },
    idle: { Mina: ['Barista\'s oath. My lips are sealed. It is agony.'], Grace: ['Friday, seven. Friday, seven. Friday, seven.'], Theo: ['Do you think it is too much if I bring a candle?'] },
    beats: [
      {
        with: 'Mina', hint: 'Ask Mina about the cup', lines: ['Somebody left a cup on Grace\'s table this morning. With writing on it. On MY cup.'],
        asks: [{ q: 'What does it say?', a: ['"Dinner with me? Friday, seven, right here." And a heart. A very wobbly heart.', 'No name on it. Not one letter.', 'I know who it was. I can\'t say. But oh, somebody should have signed that cup.'] }],
      },
      {
        with: 'Grace', hint: 'Ask Grace about the cup', lines: ['She asked me. She ASKED me! On a cup!'],
        asks: [
          { q: 'What will you wear?', a: ['The blue dress. No, the green. I only own one nice dress. It is the blue one.', 'I told my sister. She screamed into a pillow. The good kind of screaming.', 'Friday! I might even open the honey.'] },
          { q: 'Are you sure it was Wren?', a: ['Who else would it be?', 'Look at the heart. Look how brave it is.'] },
        ],
      },
      {
        with: 'Theo', hint: 'Ask Theo why he is glowing', lines: ['She smiled at the cup. Did you see? She held it with both hands!'],
        asks: [{ q: 'Wait. That was you?', a: ['Of course it was me! I practised that heart nine times.', 'I forgot to put my name on it. But who else would it be, right?', 'Why are you making that face?'] }],
      },
    ],
  },
  {
    cast: { Mina: 'counter', Grace: 'out', Theo: 'seat', Wren: 'out' }, late: true, then: { Grace: 'out' },
    idle: { Mina: ['I should have said something. Oath or no oath.'], Theo: ['Does this shirt look like a dinner shirt?'] },
    beats: [
      {
        with: 'Theo', hint: 'It is Friday. Talk to Theo', lines: ['Table for two! I brought a candle. Mina said no candles. It is a very small candle.'],
        asks: [{ q: 'Theo, about the cup', a: ['Shh, shh, is that the door? She is here. She is HERE. How is my hair?'] }],
      },
      {
        with: 'Grace', hint: 'Grace is here. Go to her', cast: { Grace: 'beside' },
        lines: ['Theo? Hi! Is Wren here yet?', ['Theo', 'Wren from Pilates? No, just me! Surprise!'], ['Grace', 'It was you. On the cup.'], ['Theo', 'I know the heart came out a bit wobbly.']],
        asks: [{ q: 'Grace, are you okay?', a: ['Theo, I am so sorry. You are so kind. I thought it was from somebody else.', ['Theo', 'Oh.'], ['Grace', 'I have to go. I am sorry. I am really, really sorry.']] }],
      },
      {
        with: 'Theo', hint: 'Sit with Theo a minute', lines: ['I ordered two desserts.'],
        asks: [{ q: 'Do you want to talk about it?', a: ['She said "somebody else". Who is somebody else? There are only five people who even come here.', 'I practised that heart nine times.', 'Can we turn the lights down? I have something in both of my eyes.'] }, { q: 'Can I have the other dessert?', a: ['Yes. No. We can share it. This is a sharing kind of sadness.'] }],
      },
    ],
  },
  {
    cast: { Mina: 'counter', Grace: 'street', Theo: 'out', Wren: 'street' }, rain: true, late: true,
    idle: { Mina: ['I am not spying. I am cleaning this one bit of glass.'] },
    beats: [
      {
        with: 'Mina', hint: 'Ask Mina what she is looking at', lines: ['Shh. Come here. Look out the big window. That is Grace. And that is Wren.'],
        asks: [{ q: 'What are they saying?', a: ['I can\'t hear a thing from back here. I am stuck behind a coffee machine.', 'You, however, have legs. Go!'] }],
      },
      {
        with: 'window', hint: 'Listen at the big window',
        lines: [['Grace', 'It wasn\'t you.'], ['Wren', 'What wasn\'t me?'], ['Grace', 'The cup. The dinner. The wobbly heart.'], ['Wren', 'Whoa. No. That wasn\'t me.'], ['Grace', 'Right. Of course it wasn\'t. I am so silly. I am going to go and live in the sea.']],
        asks: [{ q: 'Keep listening', a: [['Wren', 'Grace. If I had asked you out, I would have signed it. In pen.'], ['Grace', 'If?'], ['Wren', 'I came here to not be anybody for a while. Then somebody sent me a pink drink.'], ['Grace', 'It was a very good drink.'], ['Wren', 'So. Dinner? This is me asking. Wren. In pen.'], ['Grace', 'Yes. Yes! I am not crying, it is raining. Yes!']] }],
      },
      {
        with: 'Mina', hint: 'Tell Mina', lines: ['What did they say? I can\'t read lips. I only pretend to.'],
        asks: [{ q: 'Grace said yes', a: ['YES? I am not crying. It is the steam. It is a very emotional machine.', 'Oh no. Oh, Theo. Somebody has to tell Theo.'] }],
      },
    ],
  },
  {
    cast: { Mina: 'counter', Grace: 'table', Theo: 'laptop', Wren: 'seat' },
    idle: { Mina: ['I have a muffin standing by. For emergencies.'], Grace: ['Do I look sorry? I want to look sorry and kind. Is it working?'], Theo: ['I deleted the spreadsheet. By accident. It felt right.'], Wren: ['Nine Tuesdays. I owe the guy the truth.'] },
    beats: [
      {
        with: 'Grace', hint: 'Talk to Grace and Wren', lines: ['We are going to tell him. Kindly. With a muffin.', ['Wren', 'I have nodded at that man for nine Tuesdays. I can do this.']],
        asks: [{ q: 'Should I go get him?', a: ['Would you? Please? My knees have stopped working.'] }],
      },
      {
        with: 'Theo', hint: 'Go get Theo', lines: ['Is she mad at me? I can say sorry. I made a list.'],
        asks: [{ q: 'Come and sit with them', a: ['With them? Sure! Okay. Be cool, Theo. Be so cool.'] }],
      },
      {
        with: 'Theo', hint: 'Stay with Theo for this', cast: { Theo: 'beside' },
        lines: ['Hey! What\'s up?', ['Grace', 'Theo, I am so sorry about Friday. I thought the cup was from Wren.'], ['Theo', 'From Wren? Why would Wren ask you to din...'], ['Wren', 'Hey, Theo.'], ['Theo', 'Oh.'], ['Theo', 'OH.']],
        asks: [{ q: 'Are you okay, Theo?', a: ['Me? Yeah! Great! I am so happy for you guys. You will love dinner. It is so good, dinner.', 'I am just going to go and look out of that window for a while.'] }],
      },
    ],
    then: { Theo: 'pane' },
  },
  {
    cast: { Mina: 'counter', Grace: 'close', Theo: 'pane', Wren: 'closer' }, rain: true,
    idle: { Mina: ['One jar of honey, opened. I am framing the lid.'], Grace: ['I finished my card. It has a name on it now.'], Theo: ['It is raining on the inside of this window.'], Wren: ['She holds my hand under the table like it is a secret. Everybody can see.'] },
    beats: [
      {
        with: 'Grace', hint: 'Look who is sitting together', lines: ['We opened the honey!', ['Wren', 'It is just honey.'], ['Grace', 'It is the best honey in the whole world.']],
        asks: [{ q: 'How was dinner?', a: [['Wren', 'She said grace over the bread. Then she looked at me and said it again.'], ['Grace', 'I called my mom. She was quiet for a very long time. Then she asked if Wren likes lasagna.'], ['Wren', 'I love lasagna. I have never been so scared of a lasagna.']] }],
      },
      {
        with: 'Theo', hint: 'Check on Theo', lines: ['I am fine. It is raining on the inside of the window, that is all.'],
        asks: [{ q: 'Do you want a hug?', a: ['Yes, please.', 'I am happy for them. I really am. It is just coming out of my eyes.', 'I should have gone with lemon.'] }, { q: 'You will find somebody', a: ['Do you think so? Do they like muffins?'] }],
      },
      {
        with: 'Wren', hint: 'Ask Wren one more thing', lines: ['Go on, then. You want to know what is in the bag.'],
        asks: [{ q: 'What did you leave behind?', a: ['You have been patient. More patient than most.', 'It starts with a boat, and somebody else\'s name.', 'But that is a whole other coffee.'] }],
      },
    ],
  },
];

export const newTale = () => ({ chapter: 0, beat: 0, wait: 0 });


export class Tale {
  constructor(private life: Life) {}

  private get s() { return this.life.s.tale; }
  private get now() { return this.life.s.day * 1440 + this.life.s.minute; }
  private get chapter() { return CHAPTERS[Math.min(this.s.chapter, CHAPTERS.length - 1)]; }
  get over() { return this.s.chapter >= CHAPTERS.length; }
  get beat(): Beat | undefined { return this.over ? undefined : this.chapter.beats[this.s.beat]; }
  get rain() { return Boolean(this.chapter.rain); }
  get late() { return Boolean(this.chapter.late); }
  get honey() { return this.s.chapter >= CHAPTERS.length - 1; }
  get cup() { return this.s.chapter === 5; }
  get crying() { return this.where('Theo') === 'pane' || (this.s.chapter === 6 && this.s.beat > 1); }
  get hint() { return this.over ? undefined : this.beat?.hint ?? 'Stay for a coffee'; }
  get news() { return Boolean(this.beat) && !this.s.wait && this.s.beat === 0; }

  where(who: Who): Place {
    const { cast, then } = this.chapter;
    return (this.beat ? this.beat.cast : then)?.[who] ?? cast[who];
  }

  // Only talking moves the story. Time just opens the next chapter so people have somewhere to be.
  tick() {
    if (!this.s.wait || this.now < this.s.wait) return false;
    Object.assign(this.s, { chapter: this.s.chapter + 1, beat: 0, wait: 0 });
    this.life.touch();
    return true;
  }

  wants(who: Beat['with']) { return this.beat?.with === who; }
  get missing() { const { bring } = this.beat ?? {}; return bring && !this.life.count(bring) ? bring : undefined; }

  talk(who: Beat['with'], given: (item: ItemId) => void, end: () => void): Talk {
    const { beat } = this;
    if (!beat || beat.with !== who || this.missing) return { who, lines: this.chapter.idle[who as Who] ?? ['Hm?'] };
    const [key, ...rest] = beat.asks;
    const done = () => {
      if (this.beat !== beat) return;
      if (beat.bring && this.life.take(beat.bring)) given(beat.bring);
      this.s.beat++;
      if (this.s.beat === this.chapter.beats.length) {
        if (this.s.chapter === CHAPTERS.length - 1) { this.s.chapter++; end(); } else this.s.wait = this.now + GAP;
      }
      this.life.touch();
    };
    return { who: who === 'window' ? 'Grace' : who, lines: beat.lines, asks: [...rest, { ...key, done }] };
  }
}
