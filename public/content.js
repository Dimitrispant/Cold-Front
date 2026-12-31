// Cold Front: the words. Countries are real; the leaders, papers and crises are invented.
const CONTENT=(()=>{
/* id, at (country), place (if not the country), years, stakes 1-3, pressure change, title, text. {foe}/{you} are the capitals. */
const CRISES=[
 {id:'road',at:'dd',place:'Berlin',y:[1949,1989],w:3,p:8,t:'The road to Berlin',x:'The road into West Berlin is closed for repairs. Nobody has seen any workmen.'},
 {id:'isle',at:'cu',y:[1959,1989],w:3,p:9,t:'Long crates for Cuba',x:'Ships are heading for Cuba with crates on deck. The crates are exactly as long as you’d fear.'},
 {id:'plane',at:'pole',place:'the Arctic',y:[1953,1989],w:2,p:7,t:'A plane is overdue',x:'A very high, very quiet plane hasn’t come home. The other side says it has the wreck and the pilot.'},
 {id:'strait',at:'tr',y:[1949,1989],w:2,p:6,t:'One strait, two fleets',x:'Two navies want the same Turkish strait on the same morning. Both have right of way, they say.'},
 {id:'canal',at:'eg',y:[1953,1973],w:2,p:6,t:'The canal',x:'Egypt has taken charge of its canal. Everyone who used to own it has rung you about it.'},
 {id:'oil',at:'ir',y:[1949,1984],w:2,p:5,t:'Walkout at the oil fields',x:'The oil workers in Iran have downed tools. Both embassies deny knowing any of them.'},
 {id:'dam',at:'in',y:[1953,1984],w:2,p:2,t:'India wants a dam',x:'India would like a dam and a steelworks. It’ll take the better offer and thank you both.'},
 {id:'march',at:'hu',y:[1953,1989],w:3,p:7,t:'Crowds in Budapest',x:'Students in Budapest are marching. The crowd is larger every hour, and so is the garrison.'},
 {id:'print',at:'cs',y:[1961,1989],w:3,p:7,t:'Prague starts printing',x:'Newspapers in Prague have begun printing things people used to whisper.'},
 {id:'yard',at:'pl',y:[1957,1989],w:3,p:6,t:'The shipyard gates',x:'Shipyards in Poland have stopped work and locked the gates from the inside.'},
 {id:'port',at:'gr',y:[1949,1984],w:1,p:2,t:'Two loans for one port',x:'A port in Greece has been offered two rebuilding loans, from two banks that don’t speak.'},
 {id:'guests',at:'fr',y:[1957,1984],w:2,p:3,t:'France shows you the door',x:'France will keep its friends, it says, but would like their soldiers to go home.'},
 {id:'tractor',at:'yu',y:[1949,1984],w:2,p:4,t:'Tractors for Yugoslavia',x:'Yugoslavia has quarrelled with Moscow again and is pricing tractors in the West.'},
 {id:'table',at:'fi',y:[1953,1989],w:1,p:-4,t:'Finland lays the table',x:'Finland is hosting a peace conference. It has put your chairs next to each other.'},
 {id:'kabul',at:'af',y:[1973,1989],w:2,p:6,t:'Advisers for Kabul',x:'The new government in Afghanistan has asked for advisers. It has asked twice, in two languages.'},
 {id:'line',at:'vn',y:[1953,1973],w:3,p:8,t:'The line in Vietnam',x:'Advisers are arriving on both sides of a line in Vietnam, drawn by people who have since gone home.'},
 {id:'boat',at:'kp',y:[1949,1989],w:2,p:6,t:'A patrol boat is missing',x:'A patrol boat has vanished off Korea. Each side says it’s in the other’s harbour.'},
 {id:'treaty',at:'jp',y:[1953,1973],w:2,p:3,t:'Tokyo in the rain',x:'Huge crowds in Tokyo oppose the new treaty. The signing is on Thursday.'},
 {id:'beep',at:'pole',place:'the race to space',y:[1957,1969],w:2,p:3,t:'Something is beeping',x:'A small metal ball crosses the sky every ninety minutes. Both capitals have stopped sleeping.'},
 {id:'wheat',at:'su',place:'the wheat deal',y:[1961,1984],w:1,p:-3,t:'The harvest has failed',x:'It’s been a terrible Soviet harvest. Somebody will have to ask somebody for wheat.'},
 {id:'final',at:'pole',place:'the ice hockey final',y:[1957,1989],w:1,p:1,t:'Only a game',x:'The ice hockey final is tonight. It’s only a game, say two governments that have cancelled all meetings.'},
 {id:'fall',at:'ca',place:'the fallen satellite',y:[1965,1989],w:1,p:5,t:'Hot metal in Canada',x:'A satellite with something warm inside has come down in northern Canada. It isn’t one of Canada’s.'},
 {id:'clerk',at:'gb',place:'the filing clerk',y:[1949,1989],w:2,p:5,t:'The filing clerk',x:'A quiet man from a British filing department is giving a press conference in the wrong capital.'},
 {id:'vote',at:'it',y:[1949,1984],w:2,p:4,t:'A close vote in Italy',x:'Italy’s election is too close to call. Two embassies have become extremely generous.'},
 {id:'regret',at:'ro',y:[1965,1989],w:1,p:3,t:'Romania sends its regrets',x:'Romania won’t be joining its allies’ exercises this year. It has a cold.'},
 {id:'wall',at:'dd',place:'the Berlin border',y:[1961,1989],w:3,p:6,t:'A crowd at the crossing',x:'Someone in East Berlin misread an announcement. There’s a crowd at the crossing, and it’s polite, and it’s growing.'},
 {id:'euro',at:'wg',y:[1978,1989],w:3,p:7,t:'New missiles in the forest',x:'New missiles are due in the West German forests. So are a quarter of a million protesters.'}];

/* false alarms: the text is invented, every "fact" is true */
const ALARMS=[
 {id:'moon',y:[1949,1989],n:[9,40],x:'The northern radar counts {n} objects rising over the horizon.',radar:'“Still rising. All together. Very slowly.”',sky:'“Is it round?” says the forecaster. “Because the moon’s due about now.”',was:'It was the moon, coming up.',fact:'In 1960 a new radar in Greenland took the rising moon for a missile attack.'},
 {id:'sun',y:[1957,1989],n:[5,5],x:'The new satellite reports {n} launches, one after another.',radar:'“Radar has nothing. Only the satellite sees them.”',sky:'“High cloud over their missile fields,” says the forecaster, “and the sun’s right behind it.”',was:'It was sunlight on high cloud.',fact:'In 1983 a Soviet satellite took sunlight on clouds for five missiles. The officer on duty, Stanislav Petrov, judged it a false alarm. He was right.'},
 {id:'aurora',y:[1957,1989],n:[1,1],x:'One rocket is climbing fast off the coast of Norway.',radar:'“Just the one. It’s going straight up.”',sky:'“Some scientists wrote about a rocket to look at the northern lights,” says the forecaster. “I filed the letter.”',was:'It was a research rocket, off to look at the northern lights.',fact:'In 1995 a Norwegian rocket studying the northern lights put Russia’s nuclear forces on alert. Norway had given notice, but word never reached the radar crew.'},
 {id:'chip',y:[1973,1989],n:[2,2],x:'The warning screen shows {n} missiles. Now it shows 200. Now it shows none.',radar:'“Clear. Nothing at all.”',sky:'“Clear skies all the way to the pole,” says the forecaster. “Try hitting the machine.”',was:'It was a faulty part in the warning computer.',fact:'In 1980 a failed chip worth 46 cents told American command posts that missiles were on the way.'},
 {id:'tape',y:[1973,1989],n:[200,300],x:'Every screen in the building shows {n} missiles at once.',radar:'“Radar’s empty. The screens are full. I don’t like it either.”',sky:'“No smoke, no trails, no anything,” says the forecaster. “Is someone running a drill?”',was:'It was a training exercise, showing on the wrong screens.',fact:'In 1979 a training exercise appeared on American warning screens as a real attack.'},
 {id:'bear',y:[1949,1989],n:[0,0],x:'The sabotage alarm is ringing at an air base, and pilots are running for their planes.',radar:'“Radar’s clear. It’s only the fence alarm.”',sky:'“Fog at the base,” says the forecaster. “The guard saw something big and furry.”',was:'It was a bear, climbing the fence.',fact:'In 1962, during the Cuban missile crisis, a guard in Duluth shot at someone climbing the fence. The alarm sent pilots at another base running for their jets. It was a bear.'}];
const REAL={x:'Radar and satellites both report {n} launches.',radar:'“{n}. Still {n}. They’re over the pole.”',sky:'“That isn’t weather,” says the forecaster.'};

const LEADERS={
 haskell:{side:'us',n:'Walter Haskell',r:'President',temper:'steady',d:'A former county judge. Slow to anger, keeps his word, hates surprises.',look:{hair:'side',c:'#c9c4b8',specs:1,jaw:1.06,tie:1}},
 castellane:{side:'us',n:'June Castellane',r:'President',temper:'sly',d:'Reads every report twice and trusts neither of them.',look:{hair:'bob',c:'#3a2a26',jaw:.94,pearls:1}},
 tolliver:{side:'us',n:'Buck Tolliver',r:'President',temper:'hot',d:'A former football coach. Loud, proud, and worse when he’s losing.',look:{hair:'flat',c:'#b86a35',jaw:1.16,brow:1,tie:1}},
 orlenko:{side:'su',n:'Matvei Orlenko',r:'General Secretary',temper:'steady',d:'A bridge engineer. Patient, dry, and exact about promises.',look:{hair:'back',c:'#8d8880',tache:1,jaw:1.02,medal:1}},
 kurakh:{side:'su',n:'Zinaida Kurakh',r:'General Secretary',temper:'sly',d:'Sets chess problems for a newspaper. Polite, and three moves ahead.',look:{hair:'bun',c:'#74706a',specs:1,jaw:.95,medal:1}},
 taranov:{side:'su',n:'Gleb Taranov',r:'General Secretary',temper:'hot',d:'A former tank commander. Soft on soldiers, touchy about respect.',look:{hair:'bald',c:'#4a3a32',brow:1,tache:1,jaw:1.18,medal:2}}};
const VOICE={steady:'calm, dry and brief',sly:'polite, precise and a little mocking',hot:'loud, emotional and proud'};

/* what the other leader says when no model answers */
const SAY={
 steady:{hello:['The line is clear tonight. I’m listening.','Good evening. Let’s keep this short and true.'],yes:['Agreed. I’ll give the order myself, and I’ll check that you gave yours.','Very well. We both do what we’ve said, and nobody makes a speech about it.'],no:['No. Ask me again when I have a reason to believe it.','I can’t agree to that tonight. I’d rather say so than pretend.'],talk:['I hear you. I’ll think about it properly, which takes longer.','That’s fair, as far as it goes. Let’s see what tomorrow looks like.'],hurt:['You’ll regret that tone before I do.','I’ve written down what you said. I’d rather not have.'],bow:['I don’t like it. But I won’t start a fire over it.']},
 sly:{hello:['How kind of you to ring. I had a feeling you might.','You’re up late. So is everyone who works for you, I notice.'],yes:['Agreed. I had the paperwork ready, as it happens.','Yes. It suits us both, which is the only sort of promise I trust.'],no:['What a charming offer. No.','I’d need to be much more worried than I am.'],talk:['Interesting. I wonder what you’re not saying.','Go on. I learn so much from these calls.'],hurt:['That was almost rude. Do try to sleep.','Threats are so expensive. Are you sure you can afford one?'],bow:['Very well. This square is yours. The board is large.']},
 hot:{hello:['Speak up! And say it like you mean it.','You rang me. So. What is it?'],yes:['Fine! Yes! But if you cheat me, everyone will hear about it.','You have my hand on it. Don’t make me sorry.'],no:['No! You’d never dare offer that to a friend.','Absolutely not. My own guards would laugh at me.'],talk:['Hm. That’s the first sensible thing I’ve heard all week.','Words, words. Show me something I can put on a table.'],hurt:['Nobody talks to me like that. Nobody!','Say that again and I’ll hang this telephone on the wall as a trophy.'],bow:['All right. All right! But I won’t forget it.']}};
/* and an ambassador */
const ALLY={high:['We’re with you. A thank-you now and then wouldn’t hurt.','All quiet here. People still wave at your flag.'],mid:['We’re loyal. We’d also like to be asked before things happen.','The opposition is asking what we get out of this. I’m asking too.'],low:['I’ll be honest. The cabinet talks about leaving, and it’s stopped lowering its voice.','We need help this month. Speeches don’t count.'],open:['We’re nobody’s side, thank you. But we do enjoy being invited to things.','Both of you have sent flowers. We’re waiting for the fertiliser.'],foe:['Officially I can’t talk to you. Unofficially, the coffee here is terrible.','We have a friend already. He visits often, usually in uniform.'],base:['The missiles make people nervous. They can see them from the school.']};

/* ringing the other capital in the middle of an alarm: [false alarm, real attack] */
const NIGHTCALL={steady:['“Nothing of ours is flying. Go back to bed.”','It’s picked up. “I am sorry,” says a voice, and that’s all.'],sly:['“If I’d sent something, would I be in my dressing gown?”','“Whatever makes you ask?”'],hot:['“Are you mad? I was asleep! Are those yours?”','It rings and rings and rings.']};
const PAPER={us:'The Atlantic Courier',su:'The Eastern Banner'};
/* headlines: [as seen by the Western paper, as seen by the Eastern paper]; W and L are winner and loser */
const HEAD={
 blink:{win:['Firm hand wins the day over {n}','They tested us over {n}. They won’t again'],lose:['Questions after retreat over {n}','Wise restraint shown over {n}']},
 retreat:{win:['Other side backs away from {n}','Our patience prevails over {n}'],lose:['Government ‘never wanted’ {n} anyway','Provocation over {n} is ignored']},
 pushed:{win:['Tough talks, good terms over {n}','Fair terms secured over {n}'],lose:['We offered a hand over {n}. They took the arm','Generous offer over {n} is abused']},
 standoff:['Nobody moves over {n}. Nobody sleeps, either','Foreign threats over {n} meet a wall of calm'],
 deal:['Deal over {n}: both sides claim the idea','Our peace plan for {n} is accepted'],
 calm:['Quiet settlement over {n}','Reason wins over {n}'],
 fizzle:['{n}: what was that about?','Situation in {n} normal, was always normal'],
 left:{us:['{n} leaves the alliance','{n} breaks free of Western pressure'],su:['{n} walks out of the Eastern bloc','{n} takes a short holiday from its friends']},
 none:['Quiet week. Weather to follow','Record week in all factories']};
const ENDS={
 fair:['Settled weather','The pressure is high, the phones work, and nobody can remember who was winning. That was the point.'],
 high:['A ridge of high pressure','More of the map leans your way than theirs. Historians will say it was inevitable. You know better.'],
 low:['A long depression','Their side of the map is bigger than yours. You’re still here to mind, which counts for something.'],
 front:['A stationary front','After all that, the line on the map has barely moved. Neither has anyone who had to live beside it.'],
 winter:['Winter','There’s one forecast now, and it’s the same everywhere.']};
return {CRISES,ALARMS,REAL,LEADERS,VOICE,SAY,ALLY,NIGHTCALL,PAPER,HEAD,ENDS};
})();
if(typeof module!=='undefined')module.exports=CONTENT;
