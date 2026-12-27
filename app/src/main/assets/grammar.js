'use strict'
// Keep built-in IDs stable across edits and releases. Only personal changes go in the library.
const grammarLessons=[
 {"id":"g1","group":"Present","title":"Present simple","form":"I / you / we / they + verb · he / she / it + verb with -s or -es","usage":"Use the present simple for habits, facts and timetables. In questions and negatives, do or does carries the tense, so the main verb stays in its base form. The verb be uses am, is or are on its own.","examples":["I take the train to work.","My sister works from home.","The shop closes at six.","Water freezes at zero degrees Celsius.","We don't eat meat.","He doesn't drive at night.","Does this bus stop at the museum?","How often do you call home?","The keys are on the shelf.","Is the café open on Sundays?"]},
 {"id":"g2","group":"Present","title":"Present continuous","form":"am / is / are + verb-ing","usage":"Use this form for activity in progress, temporary situations and changes. It can also describe a future arrangement when the time is clear. State verbs such as know and own usually take the simple form.","examples":["I'm looking for my glasses.","The children are building a fort.","We're staying with friends this week.","Your English is improving.","It isn't raining anymore.","Are you listening to me?","What are they cooking?","I'm seeing the dentist on Friday.","She's always borrowing my charger!","More people are cycling to work."]},
 {"id":"g3","group":"Present","title":"Present perfect simple","form":"have / has + past participle","usage":"Connect a past event to the present through its result, experience or duration. Use for with a period and since with a starting point. With a finished time such as yesterday, use the past simple.","examples":["I've lost my keys.","She's just left the office.","We've known each other for years.","He has lived here since May.","Have you ever ridden a horse?","I've never tried oysters.","They haven't replied yet.","Has the train arrived?","We've sold ten tickets so far.","This is the best meal I've ever had."]},
 {"id":"g4","group":"Present","title":"Present perfect continuous","form":"have / has + been + verb-ing","usage":"Emphasize how long an activity has been happening or the present evidence of recent activity. It may still be happening or may have just stopped. Use the present perfect simple for a count of completed results.","examples":["I've been waiting for an hour.","She's been studying since breakfast.","How long have you been learning English?","It's been snowing all night.","We've been looking for you.","He hasn't been sleeping well.","Have you been running?","My hands are dirty because I've been gardening.","They've been trying to reach you all day.","I've been reading your book on the train."]},
 {"id":"g5","group":"Past","title":"Past simple","form":"subject + past verb · did + base verb","usage":"Use the past simple for finished events, past routines and sequences. Regular past forms end in -ed. Irregular verbs have their own forms. Use was and were for the past of be.","examples":["We moved in last April.","I saw your brother yesterday.","She opened the box and laughed.","He took the long way home.","We didn't hear the alarm.","Did you enjoy the concert?","Where did you put my bag?","I walked to school every day as a child.","The streets were empty.","Was the film any good?"]},
 {"id":"g6","group":"Past","title":"Past continuous","form":"was / were + verb-ing","usage":"Describe activity already in progress at a past moment. The past continuous often sets the scene while the past simple introduces an event that happened during it.","examples":["I was making coffee when you called.","They were waiting outside at nine.","The wind was blowing hard.","While I was reading, he was cooking.","We weren't expecting visitors.","Were you sleeping?","What was she wearing?","I was just thinking about you.","Everyone was talking at once.","He was driving home when it started to snow."]},
 {"id":"g7","group":"Past","title":"Past perfect simple","form":"had + past participle","usage":"Use the past perfect to look back from one past moment to an earlier one. It is especially helpful when you tell events out of order or explain a past result.","examples":["The train had already left when we arrived.","I couldn't pay because I'd forgotten my wallet.","Had you met her before the wedding?","They hadn't finished by noon.","She recognized a song she'd heard as a child.","By then we'd sold the car.","I realized I'd made a mistake.","Nobody had told him about the change.","It was the first time I'd seen snow.","After he'd eaten, he went for a walk."]},
 {"id":"g8","group":"Past","title":"Past perfect continuous","form":"had + been + verb-ing","usage":"Use this form for an activity leading up to a past point. It gives the duration or the cause of something you noticed then. The activity could have ended just before that moment.","examples":["We'd been hiking for hours when we saw the lake.","She was tired because she'd been working late.","How long had you been waiting?","It had been raining, so the path was muddy.","They hadn't been getting along.","He'd been living abroad for a year when we met.","I could tell she'd been crying.","Had they been arguing again?","We'd been hoping for better weather.","The dog had been digging in the garden."]},
 {"id":"g9","group":"Past","title":"Used to and would","form":"used to + base verb · would + base verb","usage":"Used to describes past states or habits that have changed. Would describes repeated actions once the past setting is clear. In questions and negatives with did, write use to.","examples":["I used to live above a bakery.","She used to have long hair.","Did you use to play tennis?","We didn't use to go out much.","There used to be a cinema here.","Every summer we'd camp by the river.","My dad would read to us at bedtime.","On Sundays she'd make pancakes.","I used to be afraid of dogs.","As kids, we would race home from school."]},
 {"id":"g10","group":"Future","title":"Will","form":"will + base verb","usage":"Use will for predictions, offers, promises and decisions made as you speak. The short form is ’ll. The negative is will not or won’t.","examples":["I think you'll like this one.","I'll get the door.","We'll call when we arrive.","It won't take long.","Will you be home for dinner?","I'll have the soup, please.","She'll probably say yes.","I promise I won't tell anyone.","Who will look after the dog?","Don't worry, I'll help you."]},
 {"id":"g11","group":"Future","title":"Be going to","form":"am / is / are + going to + base verb","usage":"Use going to for a plan you have already made or a prediction based on evidence you can see now. Change the form of be to match the subject.","examples":["I'm going to learn to drive.","We're going to paint the kitchen.","Look at those clouds. It's going to rain.","She's going to apply for the job.","Are you going to invite Sam?","What are you going to wear?","I'm not going to argue.","They're going to love this.","Watch out! That glass is going to fall.","He isn't going to stay long."]},
 {"id":"g12","group":"Future","title":"Future continuous","form":"will + be + verb-ing","usage":"Picture an activity in progress at a particular future time. A question with this form can also sound like a neutral inquiry about an existing plan.","examples":["At noon I'll be flying over Paris.","We'll be staying near the station.","Will you be using the car tonight?","She'll be working when we arrive.","I won't be checking my email.","They'll be waiting at the gate.","What will you be doing this time tomorrow?","He'll be joining us later.","I'll be passing your house anyway.","We won't be serving lunch today."]},
 {"id":"g13","group":"Future","title":"Future perfect simple","form":"will + have + past participle","usage":"Describe a result that will be complete by a future point. By means at or before that point. In a time clause that starts with by the time, use a present form for the future event.","examples":["I'll have finished by Friday.","By then we'll have moved house.","She'll have left by the time you get here.","Will they have heard the news by Friday?","I won't have saved enough by June.","By midnight we'll have driven 500 miles.","He'll have read it before the meeting starts.","Will you have eaten by eight?","The snow will have melted by morning.","By next summer they'll have graduated."]},
 {"id":"g14","group":"Future","title":"Future perfect continuous","form":"will + have + been + verb-ing","usage":"Look ahead and measure how long an activity will have continued up to that future point. A duration with for often appears alongside a deadline with by.","examples":["In May I'll have been teaching for ten years.","By six we'll have been driving for hours.","She'll have been training for a year by June.","How long will you have been living here by then?","By lunch they'll have been working for five hours.","When we land, we'll have been travelling all day.","By Friday he'll have been waiting for a month.","Soon I'll have been studying here for two years."]},
 {"id":"g15","group":"Future","title":"Future time clauses","form":"when / until / as soon as + present form","usage":"After a time conjunction, a present form can refer to the future. Use the present perfect to emphasize completion before the next event. The main clause can contain will or an instruction.","examples":["I'll call you when I land.","Wait here until I get back.","We'll leave as soon as she's ready.","Text me before you go.","Once you've signed, I'll send a copy.","I'll do the dishes after we eat.","Don't start until everyone's arrived.","By the time you wake up, I'll be home."]},
 {"id":"g16","group":"Modals","title":"Can and could","form":"can / could + base verb","usage":"Can expresses present ability or permission. Could describes general ability in the past and makes requests sound less direct. For a single difficult achievement in the past, managed to is often clearer.","examples":["I can read music.","Can I sit here?","She can't swim yet.","Could you open the window?","We could see the sea from our room.","I could ride a bike at five.","Could I borrow your charger?","I managed to fix the lock before dark.","You can leave early today.","I can't hear you very well."]},
 {"id":"g17","group":"Modals","title":"Must and have to","form":"must + base verb · have to + base verb","usage":"Both forms express necessity. Mustn’t means something is forbidden. Don’t have to means it is optional. For a past obligation, use had to.","examples":["Visitors must wear a badge.","I have to pick up my son.","We mustn't block the exit.","You don't have to stay.","Does he have to work tomorrow?","I had to take a taxi.","You'll have to book ahead.","We didn't have to pay.","You must keep this door closed.","She has to wear glasses to drive."]},
 {"id":"g18","group":"Modals","title":"Should and ought to","form":"should + base verb · ought to + base verb","usage":"Use these forms for advice or an expectation. Should is more common in questions and negatives. Should have followed by a past participle often expresses regret about a past decision.","examples":["You should try the soup.","I ought to call my aunt.","Should we take an umbrella?","They shouldn't have to wait outside.","The package should arrive today.","We ought to leave soon.","You shouldn't skip breakfast.","I should have written it down.","What should I say?","That ought to be enough."]},
 {"id":"g19","group":"Modals","title":"May, might and could","form":"may / might / could + base verb","usage":"Use these modals when you see something as possible but uncertain. May and might form negatives with not. Could also introduces one of several possible options.","examples":["I might take Friday off.","It may rain later.","That could be our bus.","She might not know the address.","We could meet at the station.","The shop may be closed.","He might be taking a nap.","There could be a delay.","They may not agree.","I might try a different route."]},
 {"id":"g20","group":"Modals","title":"Deductions about the past","form":"must / might / can’t + have + past participle","usage":"Choose the modal to express confidence about a past event. Must have signals a strong conclusion. Might have and could have signal possibilities. Can’t have rules something out in the speaker’s view.","examples":["You must have been exhausted.","She might have missed the train.","He can't have walked here that fast.","I may have left it upstairs.","The dog must have heard a noise.","They could have taken the wrong exit.","It can't have been easy.","We might have met before.","Someone must have moved my bag.","She may not have seen your message."]},
 {"id":"g21","group":"Conditions","title":"Zero conditional","form":"if + present simple, present simple","usage":"Use this pattern for general truths and regular results. When is also natural for a predictable result. If the condition comes second, a comma is usually unnecessary.","examples":["If you heat ice enough, it melts.","I get a headache if I skip lunch.","If the battery dies, the screen goes black.","When the sun sets, the lights come on.","Plants die if they get no water.","If I drink coffee late, I sleep badly.","The dog barks if anyone rings the bell.","If you mix blue and yellow paint, you get green."]},
 {"id":"g22","group":"Conditions","title":"First conditional","form":"if + present simple, will + base verb","usage":"Use this pattern for a real possibility in the future and its likely result. A modal or an instruction can replace will in the result. Unless often means if something does not happen.","examples":["If it rains, we'll eat inside.","I'll call if I need help.","If you leave now, you might catch the bus.","If she comes, tell her I'm upstairs.","We won't start unless you're ready.","What will you do if they say no?","If I finish early, I can join you.","You'll miss the view if you fall asleep.","If he's free, we'll invite him.","Let me know if anything changes."]},
 {"id":"g23","group":"Conditions","title":"Second conditional","form":"if + past simple, would + base verb","usage":"Imagine an unlikely or unreal situation in the present or future. The past form marks distance from reality. Were works with all subjects in formal hypothetical clauses and in the phrase if I were you.","examples":["If I had a garden, I'd grow tomatoes.","I'd walk if it were closer.","If I were you, I'd ask first.","What would you do if you won?","If she knew, she'd tell us.","We could travel more if we had time.","If he lived here, we'd see him often.","I wouldn't buy it if I were you.","Would you move if you got the job?","If it weren't so cold, we could sit outside."]},
 {"id":"g24","group":"Conditions","title":"Third conditional","form":"if + past perfect, would have + past participle","usage":"Imagine a different past and its possible past result. Could have emphasizes an opportunity or ability. Might have leaves the result less certain.","examples":["If I'd known, I would have called.","We'd have won if we'd scored once more.","If she'd left earlier, she could have caught the train.","I wouldn't have gone if you'd warned me.","Would you have helped if I'd asked?","If it hadn't rained, we'd have walked.","They might have stayed if we'd offered dinner.","If I'd saved the receipt, I could have returned it."]},
 {"id":"g25","group":"Conditions","title":"Mixed conditionals","form":"if + past perfect, would + base verb","usage":"Link an unreal past event to a present result. For the reverse relationship, use if with the past simple for an enduring trait and would have for a past result. Time words make the contrast clear.","examples":["If I'd slept better, I'd feel fine now.","We'd be home by now if we'd taken the train.","If she had accepted, she'd be our manager today.","I could speak Italian now if I'd kept studying.","If he weren't so shy, he'd have introduced himself.","If I liked jazz, I'd have gone last night.","We'd have walked if we lived closer.","If you had remembered the key, we wouldn't be stuck outside."]},
 {"id":"g26","group":"Conditions","title":"Wish and if only","form":"wish + past form · wish + had + past participle","usage":"Use a past form for a present situation you want to change and the past perfect for regret. Wish followed by would can express frustration about a habit or a situation you want to change. If only adds emphasis.","examples":["I wish I lived closer.","If only we had more time.","She wishes she could drive.","I wish I'd listened.","If only I hadn't sent that message.","I wish the neighbors would turn the music down.","He wishes he were taller.","I wish it would stop raining."]},
 {"id":"g27","group":"Sentences","title":"Yes or no questions","form":"auxiliary + subject + main verb?","usage":"Move the first auxiliary before the subject. If there is no auxiliary in the present or past simple, add do, does or did and use the base verb. Be moves before the subject on its own.","examples":["Are you ready?","Do they live nearby?","Does she know him?","Did you lock the door?","Is it working?","Have you finished yet?","Were they expecting us?","Can I come in?","Will you be there?","Has anyone seen my phone?"]},
 {"id":"g28","group":"Sentences","title":"Wh- questions","form":"question word + auxiliary + subject + verb?","usage":"Use a question word to ask for a particular detail. When who or what is the subject, keep the usual statement order and omit do. In “Who called you?” the unknown person is the subject. In “Who did you call?” that person is the object.","examples":["Where do you work?","When did she leave?","Why are you laughing?","How much does it cost?","Who called you?","Who did you call?","What happened next?","Which bus goes downtown?","How long have you lived here?","Whose coat is this?"]},
 {"id":"g29","group":"Sentences","title":"Indirect questions","form":"introductory phrase + question word + subject + verb","usage":"An embedded question uses statement order after the question word. Use if or whether for a yes or no question. The complete sentence takes a question mark if the introductory phrase itself asks a question.","examples":["Could you tell me where the station is?","I wonder what she wants.","Do you know when the shop opens?","I can't remember where I parked.","Can you tell me if this seat is free?","I wonder whether they'll come.","Do you remember how much it cost?","I'd like to know why he left."]},
 {"id":"g30","group":"Sentences","title":"Question tags","form":"statement + auxiliary + pronoun?","usage":"A positive statement usually takes a negative tag, and a negative statement takes a positive tag. Match the tense and subject. Rising intonation asks for confirmation, while falling intonation often invites agreement.","examples":["It's cold, isn't it?","You work here, don't you?","She hasn't left, has she?","We should go, shouldn't we?","They didn't call, did they?","You'll wait, won't you?","I'm next, aren't I?","Let's go, shall we?","Nobody told you, did they?","He can drive, can't he?"]},
 {"id":"g31","group":"Sentences","title":"The passive voice","form":"subject + be + past participle","usage":"Use the passive to focus on what receives an action. Put the tense on be. Add by when the person or thing responsible matters. A modal is followed by be and the past participle.","examples":["The rooms are cleaned daily.","My bike was stolen.","Dinner is being served.","The road was being repaired.","Your order has been shipped.","The tickets had already been sold.","The results will be announced tomorrow.","This form can be completed online.","Was this picture painted by your sister?","The door wasn't locked."]},
 {"id":"g32","group":"Sentences","title":"Reported statements","form":"said (that) … · told someone (that) …","usage":"Report what somebody said using say or tell. Tell usually needs a listener. After a past reporting verb, tenses often move back and time references may change. A fact that is still true can stay in the present.","examples":["She said she was tired.","He told me he had lost his keys.","They said they would call later.","I told her I couldn't come.","She said she had been waiting for hours.","He told us the shop was closed that day.","The teacher said water boils at 100°C at sea level.","They told me they were moving the following week."]},
 {"id":"g33","group":"Sentences","title":"Defining relative clauses","form":"noun + who / which / that + clause","usage":"Identify the person or thing you mean. Use who for people and which for things. That works with either in a defining clause. You can leave out the object pronoun. Keep it when it is the subject.","examples":["I know the woman who lives next door.","This is the key that opens the gate.","The book you lent me was brilliant.","Where's the bag I bought yesterday?","The man who called left a number.","I need a phone that takes good photos.","The café where we met has closed.","She's the artist whose work I love."]},
 {"id":"g34","group":"Sentences","title":"Non-defining relative clauses","form":"noun, who / which / whose … , …","usage":"Add extra information about an already identified person or thing. Separate it with commas. Keep the relative pronoun and use who, which or whose. Which can also refer to the whole preceding idea.","examples":["Maya, who lives upstairs, plays the violin.","My bike, which is ten years old, still works.","Leo, whose dad is a chef, loves cooking.","We missed the bus, which was annoying.","My aunt, who is visiting us, speaks four languages.","Paris, where we first met, feels like home.","His new book, which I read in a day, is excellent.","She offered to help, which surprised me."]},
 {"id":"g35","group":"Sentences","title":"Reported questions and requests","form":"asked + if / wh- word · asked someone + to + verb","usage":"When reporting a question, use statement order after the question word. Use if or whether for a yes or no question. Report a request with an object and a to-infinitive. Put not before to for a negative request.","examples":["He asked where I was going.","Mia asked if I wanted tea.","I asked her whether the seat was free.","They asked how long we had been waiting.","She asked me to turn the music down.","He asked us not to tell anyone.","I asked what time the store closed.","They asked who had sent the letter."]},
 {"id":"g36","group":"Sentences","title":"Linking ideas with although and despite","form":"although + clause · despite + noun or verb-ing","usage":"Introduce a fact that makes the rest of the sentence surprising. Although and even though introduce clauses with a subject and verb. Despite and in spite of take a noun or an -ing form. Even though adds emphasis.","examples":["Although it was cold, we ate outside.","Despite the cold, we ate outside.","He went to work although he felt ill.","He went to work despite feeling ill.","Even though we left early, we missed the bus.","In spite of the rain, the game continued.","She enjoyed the party despite knowing nobody.","Although I'd read the book, the ending surprised me."]},
 {"id":"g37","group":"Nouns","title":"A, an and the","form":"a / an + singular noun · the + identified noun","usage":"Use a or an to introduce one countable thing. Choose an before a vowel sound, even when the spelling starts with a consonant. Use the once the listener can identify the thing you mean. Plural and uncountable nouns often take no article for general ideas.","examples":["I saw a fox. The fox ran away.","She waited for an hour.","He's a university student.","I need an umbrella.","Please close the door.","The sun is setting.","Dogs need exercise.","I love coffee.","The coffee you made was delicious.","He's an engineer."]},
 {"id":"g38","group":"Nouns","title":"Countable and uncountable nouns","form":"a chair / two chairs · some furniture","usage":"Countable nouns have individual units and can take numbers. With uncountable nouns, use a measure or a phrase like a piece of to count individual amounts. Some nouns change meaning depending on how they are counted.","examples":["We bought two chairs.","We bought some furniture.","I need a piece of advice.","How much luggage do you have?","How many bags did you bring?","That's useful information.","She ordered two coffees.","There's coffee on my shirt.","Could I have a glass of water?","The news is good."]},
 {"id":"g39","group":"Nouns","title":"Some, any and no","form":"some / any / no + noun","usage":"Some is common in affirmative sentences and offers. Any is common in questions and negatives, and can mean whichever one in an affirmative sentence. No directly before a noun already gives the clause a negative meaning.","examples":["I've got some change.","Do you have any cash?","We don't have any milk.","Would you like some tea?","Could I have some water?","There's no room left.","You can pick any seat.","I couldn't find any tickets.","Some people prefer to walk.","There were no messages."]},
 {"id":"g40","group":"Nouns","title":"Much, many, few and little","form":"many / few + plural · much / little + uncountable","usage":"Use many and few with countable items. Use much and little with amounts. A few and a little emphasize that some is available. Few and little on their own suggest there is less than you want.","examples":["How many eggs do we need?","How much time is left?","We have a few minutes.","Few people understood the joke.","I speak a little French.","There's little hope of finding it.","She doesn't have much space.","There aren't many shops nearby.","I only need a little help.","We have a lot of books."]},
 {"id":"g41","group":"Nouns","title":"Possessives","form":"owner + ’s · plural ending in s + ’","usage":"Use an apostrophe and s to show possession with singular nouns and irregular plurals. Add just an apostrophe after a regular plural ending in s. Possessive pronouns such as mine and yours stand alone.","examples":["That's my sister's bike.","The students' books are on the desk.","The children's toys are everywhere.","Is this coat yours?","Their house is bigger than ours.","It's a friend of mine.","The dog wagged its tail.","My parents' car is outside.","We met at Sam's.","That's Mia and Ben's apartment."]},
 {"id":"g42","group":"Modifiers","title":"Adjectives and adverbs","form":"adjective + noun · verb + adverb","usage":"Adjectives describe nouns and follow linking verbs such as look, feel and seem. Adverbs can describe how an action happens. Many end in -ly, but words like fast and hard can be adverbs without a change of form.","examples":["She's a careful driver.","She drives carefully.","The soup smells wonderful.","He spoke quietly.","You look tired.","They work hard.","That train goes fast.","He plays the piano well.","I'm really pleased.","The baby fell asleep quickly."]},
 {"id":"g43","group":"Modifiers","title":"Comparatives","form":"adjective-er / more + adjective + than","usage":"Compare two things with -er for most short adjectives and more for most long ones. Better and worse are irregular. Add much or a little to show the size of the difference. Use as … as for an equal degree.","examples":["This route is shorter than that one.","The new chair is more comfortable.","She's taller than I am.","It's much colder today.","This is a little cheaper.","Your idea is better than mine.","The traffic is worse on Fridays.","It's as light as a feather.","My bag isn't as heavy as yours.","The sooner we leave, the better."]},
 {"id":"g44","group":"Modifiers","title":"Superlatives","form":"the + adjective-est / most + adjective","usage":"Use a superlative to pick out an extreme in a group. Use in for a place or organization and of for a stated set. After one of the, use a plural countable noun.","examples":["It's the tallest building in town.","That's the most interesting part.","She's the youngest of the three.","This is the best day of my life.","It was the worst storm in years.","He's one of the fastest runners on the team.","This is the least expensive option.","What's the easiest way to get there?"]},
 {"id":"g45","group":"Modifiers","title":"Too and enough","form":"too + adjective · adjective + enough · enough + noun","usage":"Too means a limit has been exceeded. Enough means a requirement has been met. Add an infinitive to explain what the limit or requirement affects.","examples":["It's too hot to drink.","Is the room big enough for ten people?","We have enough time to walk.","I'm too tired to cook.","The water isn't warm enough.","There are too many chairs.","There's too much noise.","She speaks slowly enough for me to follow."]},
 {"id":"g46","group":"Prepositions","title":"Time with at, on and in","form":"at a time · on a day · in a period","usage":"Use at for a clock time, on for a day or date, and in for a longer period or part of the day. Learn common combinations such as at night. Expressions beginning with next, last or this usually stand alone.","examples":["Meet me at seven.","I work best at night.","We leave on Monday.","Her birthday is on June 4.","I'll see you on Friday morning.","It gets cold in December.","They moved here in 2020.","I exercise in the morning.","We're leaving next week.","I saw him last night."]},
 {"id":"g47","group":"Prepositions","title":"Place with at, on and in","form":"at a point · on a surface · in an area","usage":"Use at when you think of a place as a point or meeting spot, on for a surface, and in for an enclosed space or area. With transport, on is common for buses and trains, while in is common for cars.","examples":["I'll wait at the entrance.","She's at work.","I left my keys on the table.","There's a photo on the wall.","They live in a small village.","My wallet is in my bag.","We met on the train.","He left his coat in the car.","I'm at the bus stop.","There's a crack in the glass."]},
 {"id":"g48","group":"Verb patterns","title":"Gerunds after verbs and prepositions","form":"verb / preposition + verb-ing","usage":"Some verbs, including enjoy, avoid and suggest, take an -ing form when another verb follows. Prepositions also take -ing forms. The to in look forward to is a preposition.","examples":["I enjoy cooking for friends.","She avoids driving at night.","He suggested taking a break.","Do you mind waiting here?","I'm interested in learning more.","Thanks for helping me.","We left without saying goodbye.","I look forward to meeting you.","He's good at fixing things.","They kept talking."]},
 {"id":"g49","group":"Verb patterns","title":"Infinitives with to","form":"verb + to + base verb · verb + object + to + base verb","usage":"Verbs like decide, plan and hope take a to-infinitive. Verbs such as ask and remind can include a person before the infinitive. An infinitive can also express purpose.","examples":["We've decided to stay.","I hope to see you soon.","She plans to study abroad.","He promised to call.","I asked him to wait.","Please remind me to pay the bill.","They told us to sit down.","I went out to buy bread.","She offered to help.","We agreed to meet at six."]},
 {"id":"g50","group":"Verb patterns","title":"Stop, remember and try","form":"verb + verb-ing / to + base verb","usage":"Stop doing ends an activity. Stop to do interrupts something else for a purpose. Remember doing recalls a memory, while remember to do concerns a task. Try doing tests a solution. Try to do describes an effort.","examples":["I stopped drinking coffee.","We stopped to get coffee.","I remember locking the door.","Remember to lock the door.","Try restarting the phone.","I tried to lift the box, but it was too heavy.","She stopped talking when he arrived.","He stopped to talk to a friend.","I'll always remember meeting her.","I remembered to bring the tickets."]},
 {"id":"g51","group":"Verb patterns","title":"Be used to and get used to","form":"be / get used to + noun or verb-ing","usage":"Be used to describes something familiar. Get used to describes the process of becoming familiar with it. Both take a noun or an -ing form after to. Used to with a base verb describes a past habit.","examples":["I'm used to the noise.","She's getting used to driving on the left.","Are you used to working nights?","We never got used to the heat.","You'll soon get used to it.","I'm not used to being alone.","He was used to early mornings.","It took me a month to get used to commuting."]},
 {"id":"g52","group":"Verb patterns","title":"Separable phrasal verbs","form":"verb + object + particle · verb + particle + noun","usage":"With a separable phrasal verb, a noun object can often go before or after the particle. A short object pronoun such as it or them goes between the verb and particle. Learn separability with each new verb.","examples":["Please turn off the light.","Please turn the light off.","Please turn it off.","Can you pick me up at six?","I'll write your number down.","Let's put the meeting off.","She tried on a jacket.","She tried it on.","He looked the word up.","We need to sort this out."]},
 {"id":"g53","group":"Verb patterns","title":"Inseparable phrasal verbs","form":"verb + particle or preposition + object","usage":"Some multi-word verbs keep all their parts together before the object, even when the object is a pronoun. Learn the whole expression with its meaning. Look after means take care of, and run into can mean meet unexpectedly.","examples":["Can you look after my dog?","I'll look after him.","We ran into an old friend.","I ran into her yesterday.","We're looking for the keys.","Have you looked for them upstairs?","She takes after her father.","I can't put up with the noise.","We've run out of milk.","You can count on me."]},
 {"id":"g54","group":"Verb patterns","title":"Have or get something done","form":"have / get + object + past participle","usage":"Use this structure for work that someone else does for you. Get often sounds more conversational. With an unwelcome event, have can also describe something that happened to you without your choosing it.","examples":["I had my hair cut yesterday.","We're getting the kitchen painted.","Have you had your eyes tested?","I'll get the screen fixed.","She has her car serviced every year.","We need to have the locks changed.","Where did you get your photos printed?","He had his wallet stolen on the train.","They're having a new floor installed.","I finally got my bike repaired."]}
]
const originalLessons=grammarLessons.map(({id,group,title,form,usage,examples})=>({
 id,group,title,form,lang:'en',
 blocks:[{type:'text',text:usage},...examples.map(text=>({type:'example',text}))]
}))
const grammarFind=s=>norm(s).replace(/[‘’]/g,"'").replace(/\s+/g,' ')
let grammarView

function lessonCatalog(){
 const saved=state.grammar||[],edits=new Map(saved.map(l=>[l.id,l]))
 const topics=new Map()
 for(const l of [...saved.filter(l=>l.id.startsWith('u')), ...originalLessons.map(l=>edits.get(l.id)||l)]){
  if(!topics.has(l.group))topics.set(l.group,[])
  topics.get(l.group).push(l)
 }
 const lessons=Array.from(topics.values()).flat()
 const search=lessons.map(l=>grammarFind([l.group,l.title,l.form,...l.blocks.map(b=>b.text)].join(' ')))
 return {lessons,search,topics:[...topics.keys()],personalIds:new Set(edits.keys())}
}
function matchingLessons(){
 const {lessons,search,query,group,personal,personalIds}=grammarView,q=grammarFind(query)
 return lessons.map((l,i)=>i).filter(i=>(!group||lessons[i].group===group)&&
  (!personal||personalIds.has(lessons[i].id))&&search[i].includes(q))
}
function grammarHome(resume=false){
 if(!resume)grammarView={query:'',group:'',top:0}
 Object.assign(grammarView,lessonCatalog())
 const {query,group,top,topics,personal,personalIds}=grammarView
 show(header('Grammar',home,button(icon('plus',18)+' New lesson',()=>editLesson(),'link'))+
 '<div class="grammarSearch"><input type="search" aria-label="Search lessons and examples" placeholder="Search lessons and examples" id="grammarQuery" value="'+esc(query)+'" data-input="showLessons">'+
 '<select id="grammarGroup" aria-label="Grammar topic" data-change="showLessons">'+options({'':'All topics',...Object.fromEntries(topics.map(g=>[g,g]))},group)+'</select></div>'+
 (personalIds.size?'<label class="choiceRow"><input type="checkbox" id="grammarPersonal" data-change="showLessons" '+(personal?'checked':'')+'>Only lessons I created or edited</label>':'')+
 '<p class="sub" id="lessonCount" role="status"></p><div id="lessonList"></div>','home')
 showLessons()
 root.scrollTo(0,top)
}
function showLessons(){
 const query=val('grammarQuery'),group=val('grammarGroup'),q=grammarFind(query)
 Object.assign(grammarView,{query,group,personal:!!$('grammarPersonal')?.checked,top:0})
 const {lessons}=grammarView,results=matchingLessons()
 grammarView.results=results
 const count=results.reduce((n,i)=>n+lessons[i].blocks.filter(b=>b.type==='example').length,0)
 $('lessonCount').textContent=results.length+' lesson'+(results.length===1?'':'s')+' · '+count+' example'+(count===1?'':'s')
 let last=''
 $('lessonList').innerHTML=results.map((i,n)=>{
  const l=lessons[i],h=l.group!==last?heading(esc(l.group)):''
  last=l.group
  const match=q&&l.blocks.find(b=>grammarFind(b.text).includes(q))
  return h+button('<span class="grow">'+esc(l.title)+'<small>'+esc(match?.text||l.form||l.blocks[0].text)+'</small></span>'+icon('right',17),()=>openLesson(n),'lessonRow')
 }).join('')||empty('No lessons match. Try a different topic or phrase.')
}
function lessonContent(l){
 let html='',number=0
 l.blocks.forEach(({type,text},i)=>{
  if(type==='text'){
   html+='<p class="lessonText">'+esc(text)+'</p>'
   return
  }
  if(l.blocks[i-1]?.type!=='example')html+=heading(l.blocks[i+1]?.type==='example'?'Examples':'Example')+'<ol start="'+(number+1)+'">'
  html+='<li><span class="grow">'+esc(text)+'</span>'+circle('sound',()=>speak(text,l.lang),'Play example '+(++number))+'</li>'
  if(l.blocks[i+1]?.type!=='example')html+='</ol>'
 })
 return html
}
function openLesson(n){
 if($('lessonList'))grammarView.top=root.scrollTop
 const {results,lessons}=grammarView,l=lessons[results[n]]
 const back=()=>grammarHome(true)
 show(header(l.group,back,'<small>'+(n+1)+' / '+results.length+'</small>'+circle('edit',()=>editLesson(n),'Edit lesson'))+
 '<article class="lesson"><h1>'+esc(l.title)+'</h1>'+
 (l.form?'<div class="lessonForm">'+esc(l.form).replaceAll(' · ','<br>')+'</div>':'')+lessonContent(l)+'</article>'+
 '<div'+(n?' class="grid"':'')+'>'+(n?button('Previous',()=>openLesson(n-1),'outline'):'')+
 (n+1<results.length?button('Next lesson',()=>openLesson(n+1),n?'primary':'primary full'):button('All lessons',()=>grammarHome(),n?'primary':'primary full'))+'</div>','home',back)
}

// Keep edits in the fields until Save. Moving a row preserves the other fields and their undo history.
function editLesson(n){
 const {lessons,results,topics,group,query}=grammarView
 const current=lessons[results[n]],id=current?.id||'u'+uid()
 const custom=id.startsWith('u'),saved=grammarView.personalIds.has(id)
 const top=root.scrollTop
 if(!current)grammarView.top=top
 const removeLabel=custom?'Delete lesson':'Restore original'
 show(header(current?'Edit lesson':'New lesson',leave)+
 field('Lesson title','lessonTitle',current?.title,'placeholder="e.g. Talking about habits"')+
 field('Topic','lessonTopic',current?.group||group||'My lessons','list="lessonTopics"')+
 '<datalist id="lessonTopics">'+topics.map(g=>'<option value="'+esc(g)+'"></option>').join('')+'</datalist>'+
 field('Form (optional)','lessonForm',current?.form,'placeholder="e.g. used to + verb"')+
 '<div id="lessonBlocks"></div><div class="grid lessonAdd">'+
 button(icon('plus',17)+' Add text',()=>insert('text'),'soft','id="addLessonText"')+
 button(icon('plus',17)+' Add example',()=>insert('example'),'soft')+'</div>'+
 (saved?button(removeLabel,removeLesson,'danger full pad'):'')+
 '<div id="lessonFooter" class="actionFooter">'+button('Cancel',leave,'outline')+
 button('Save lesson',submit,'primary grow','id="saveLesson"')+'</div>','',leave)
 mountFooter('lessonFooter')
 const list=$('lessonBlocks')
 for(const block of current?.blocks||[{type:'text',text:''}])list.append(makeBlock(block.type,block.text))
 labelBlocks()
 const original=JSON.stringify(read())
 function read(){
  const blocks=Array.from(list.children,row=>({type:row.dataset.type,text:row.querySelector('textarea').value.trim()})).filter(b=>b.text)
  return {id,title:val('lessonTitle'),group:val('lessonTopic')||'My lessons',form:val('lessonForm'),lang:current?.lang||mainLang(),blocks}
 }
 async function leave(){
  if(root.inert)return
  if(JSON.stringify(read())!==original){
   const action=await chooseAction('Unsaved lesson','Keep your changes before leaving?',[
    ['keep','Keep editing'],['save','Save changes','primary'],['discard','Discard','danger']])
   if(action==='save')return submit()
   if(action!=='discard')return
  }
  if(current){openLesson(n);root.scrollTo(0,top)}
  else grammarHome(true)
 }
 function makeBlock(type,text){
  const row=document.createElement('div')
  row.className='lessonBlock'
  row.dataset.type=type
  row.innerHTML='<div class="blockTools"><label class="grow"></label>'+
   button(icon('go',18),()=>move(row,-1),'moveUp')+button(icon('go',18),()=>move(row,1),'moveDown')+
   button(icon('plus',19),()=>insertAfter(row),'insertAfter')+button(icon('trash',18),()=>removeBlock(row),'removeBlock')+'</div>'+
   (type==='text'?'<textarea rows="4" placeholder="Explain the rule in your own words"></textarea>':
    '<textarea rows="2" placeholder="Write an example sentence"></textarea>')
  row.querySelector('textarea').value=text
  return row
 }
 function labelBlocks(){
  let texts=0,examples=0
  Array.from(list.children).forEach((row,i)=>{
   const name=row.dataset.type==='text'?'Text '+(++texts):'Example '+(++examples)
   const label=row.querySelector('label')
   label.textContent=name
   label.htmlFor=row.querySelector('textarea').id='lessonBlock'+i
   const [up,down,add,remove]=row.querySelectorAll('button')
   up.hidden=!i;down.hidden=add.hidden=i===list.children.length-1
   up.setAttribute('aria-label','Move '+name+' up')
   down.setAttribute('aria-label','Move '+name+' down')
   add.setAttribute('aria-label','Insert after '+name)
   remove.setAttribute('aria-label','Remove '+name)
  })
 }
 function insert(type,after){
  const row=makeBlock(type,'')
  list.insertBefore(row,after?.nextElementSibling||null)
  labelBlocks()
  row.querySelector('textarea').focus()
  row.scrollIntoView({block:'nearest'})
 }
 async function insertAfter(row){
  const type=await chooseAction('Insert after this section','',[
   ['text','Add text','soft'],['example','Add example','soft'],['cancel','Cancel']])
  if(type==='text'||type==='example')insert(type,row)
 }
 function move(row,delta){
  if(delta<0)row.previousElementSibling.before(row)
  else row.nextElementSibling.after(row)
  labelBlocks()
  const control=row.querySelector(delta<0?'.moveUp':'.moveDown')
  const target=control.hidden?row.querySelector(delta<0?'.moveDown':'.moveUp'):control
  target.focus()
  row.scrollIntoView({block:'nearest'})
 }
 async function removeBlock(row){
  if(row.querySelector('textarea').value.trim()&&await chooseAction('Remove this section?','Its contents will be removed from this lesson.',[
   ['cancel','Cancel'],['remove','Remove','danger']])!=='remove')return
  const next=row.nextElementSibling||row.previousElementSibling
  row.remove();labelBlocks()
  const target=next?.querySelector('textarea')||$('addLessonText')
  target.focus()
 }
 function submit(){
  const lesson=read()
  if(current&&JSON.stringify(lesson)===original)return leave()
  if(!lesson.title){$('lessonTitle').focus();return toast('Enter a lesson title')}
  if(!lesson.blocks.length){
   if(!list.children.length)insert('text')
   list.querySelector('textarea').focus()
   return toast('Add some text or an example')
  }
  return persist(lesson)
 }
 async function removeLesson(){
  if(await chooseAction(removeLabel+'?',custom?'This deletes the lesson and all its examples.':'This replaces your changes with the built-in lesson.',[
   ['cancel','Cancel'],['remove',removeLabel,'danger']])==='remove')await persist(null)
 }
 async function persist(lesson){
  const footer=$('lessonFooter')
  if(footer.inert)return
  const grammar=(state.grammar||[]).slice()
  const indexToEdit=grammar.findIndex(l=>l.id===id)
  if(!lesson)grammar.splice(indexToEdit,1)
  else if(saved)grammar[indexToEdit]=lesson
  else grammar.unshift(lesson)
  const before=state
  root.inert=footer.inert=true
  state={...state,grammar}
  let ok=false
  try{ok=await save()}finally{
   root.inert=footer.inert=false
   if(!ok)state=before
  }
  if(!ok)return
  Object.assign(grammarView,lessonCatalog())
  const view=grammarView,index=view.lessons.findIndex(l=>l.id===id)
  if(index<0){
   if(!view.topics.includes(view.group))view.group=''
   grammarHome(true)
  }else{
   // A renamed or moved lesson can fall outside the current search.
   if(!lesson)view.personal=false
   if(view.group)view.group=view.lessons[index].group
   if(!view.search[index].includes(grammarFind(view.query)))view.query=''
   if(!current||view.query!==query||view.group!==group)view.top=0
   view.results=matchingLessons()
   openLesson(view.results.indexOf(index))
  }
  toast(lesson?'Lesson saved':custom?'Lesson deleted':'Original lesson restored')
 }
}
