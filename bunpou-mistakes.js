/* Pattern-specific "Common Mistakes" for the grammar detail screen (English edition).
   Each rule is matched against the ORIGINAL grammar title; the first rule that matches wins (max 2 tips).
   t: 'wrong' = typical error, 'tip' = something to watch for. */
window.BUNPOU_MISTAKES = [
  // ---------- Book I ----------
  { re: /ではありません|じゃありません|じゃ\/ではありません/, tips: [
    { t: 'wrong', en: 'Nouns and な-adjectives take じゃありません / ではありません — not ません on its own (ません belongs to verbs).' },
    { t: 'tip', en: 'じゃありません is casual-polite; ではありません sounds more formal. Both mean "is not".' } ] },
  { re: /^S は KB ですか/, tips: [
    { t: 'wrong', en: 'The word order does not change in a question: just add か at the end. Don\'t add a question mark in your head — か is the question mark.' } ] },
  { re: /KB1 の KB2/, tips: [
    { t: 'wrong', en: 'Order matters: the owner or modifier comes first (日本語の先生 = Japanese teacher). English and Indonesian put it the other way round.' },
    { t: 'tip', en: 'の can replace the second noun when it is obvious: これは私のです = "This is mine".' } ] },
  { re: /も KB です|S1 は KB です。S2 も/, tips: [
    { t: 'wrong', en: 'も replaces は — it is not added after it. Say 私も学生です, never 私はも学生です.' } ] },
  { re: /これ\/それ\/あれ/, tips: [
    { t: 'wrong', en: 'これ / それ / あれ stand alone and replace a noun. Don\'t put a noun right after them (これ本 ✗). Use この / その / あの + noun instead.' } ] },
  { re: /この\/その\/あの/, tips: [
    { t: 'wrong', en: 'この / その / あの must be followed by a noun (この本 ✓, この ✗ on its own).' } ] },
  { re: /どこですか|どれですか|いくらですか/, tips: [
    { t: 'wrong', en: 'どこ asks for a place, どれ picks one of three or more things, どちら picks one of two (or is a polite どこ). Don\'t mix them.' } ] },
  { re: /お KB です|ご KB です/, tips: [
    { t: 'wrong', en: 'お / ご make words polite or respectful toward others. Don\'t attach them to your own belongings or family (お私の名前 ✗).' } ] },
  { re: /から KB2 まで|KB1 から KB2/, tips: [
    { t: 'wrong', en: 'から = from, まで = until / up to. Don\'t use に for the start of a range (9時から5時まで ✓).' } ] },
  { re: /〜ね|〜よ/, tips: [
    { t: 'tip', en: 'ね asks for agreement or confirms shared information; よ adds something the listener may not know. Swapping them changes the nuance.' } ] },
  { re: /Kata tanya も KK ません/, tips: [
    { t: 'wrong', en: 'A question word + も must be followed by a NEGATIVE verb: 誰も来ません = "nobody comes". With a positive verb the meaning breaks.' } ] },
  { re: /行きます・来ます・帰ります/, tips: [
    { t: 'wrong', en: 'The destination of 行きます / 来ます / 帰ります takes へ (or に). で marks where an action happens, not where you are going.' } ] },
  { re: /Orang\/hewan と|と KK \(bersama\)/, tips: [
    { t: 'wrong', en: 'と = "together with" goes right after the companion (友達と行きます). It doesn\'t join two verbs.' } ] },
  { re: /で KK \(aktivitas\)|Alat で/, tips: [
    { t: 'wrong', en: 'で marks where an action takes place or the tool / means. Where something EXISTS uses に (あります / います), where an action happens uses で.' } ] },
  { re: /を KK transitif|KB を します/, tips: [
    { t: 'wrong', en: 'The object of a transitive verb takes を (ご飯を食べます). Don\'t use が or は for the thing being eaten, read or bought.' } ] },
  { re: /ませんか|ましょう/, tips: [
    { t: 'tip', en: 'Use ませんか to invite politely ("Would you like to…?") and ましょう to propose ("Let\'s…"). Accepting ませんか with ええ、ぜひ sounds natural.' } ] },
  { re: /あげます・貸します・教えます|もらいます・借ります・習います/, tips: [
    { t: 'wrong', en: 'Mind the direction: with あげます the RECEIVER takes に; with もらいます the GIVER takes に (or から). Swapping the roles is the most common mistake.' } ] },
  { re: /もう KK ました/, tips: [
    { t: 'tip', en: 'もう…ました = "already". To say "not yet" answer いいえ、まだです — don\'t use もう with a negative verb.' } ] },
  { re: /Kata Sifat い dan な/, tips: [
    { t: 'wrong', en: 'い-adjectives conjugate by changing い (高くないです); な-adjectives keep their form and change です (きれいじゃありません). Don\'t conjugate な-adjectives like い-adjectives.' } ] },
  { re: /KS い \+ KB|KS な \+ KB/, tips: [
    { t: 'wrong', en: 'Before a noun, な-adjectives need な (きれいな花) while い-adjectives stay as they are (高い本). Forgetting な is the classic error.' } ] },
  { re: /ますが|ですが/, tips: [
    { t: 'wrong', en: 'Here が means "but" and sits at the end of the first clause. It is not the subject particle が.' } ] },
  { re: /あまり|なかなか/, tips: [
    { t: 'wrong', en: 'あまり and なかなか must end in a negative (あまり高くないです). With a positive ending they don\'t work.' } ] },
  { re: /が あります・います・わかります|が 欲しい|KS な?い? が|KB が KS/, tips: [
    { t: 'wrong', en: 'With あります, わかります, できます, 好き and 欲しい the thing is marked by が, not を.' } ] },
  { re: /から、kalimat 2|Kalimat 1 から/, tips: [
    { t: 'wrong', en: 'から comes at the end of the REASON, and the result follows: 時間がありませんから、行きません. Don\'t start the sentence with から.' } ] },
  { re: /に KB が あります・います|KB は Tempat に/, tips: [
    { t: 'wrong', en: 'あります is for things, います is for people and animals. Place に N が あります introduces what exists; N は Place に あります tells where it is.' } ] },
  { re: /KB1 や KB2/, tips: [
    { t: 'wrong', en: 'や gives examples from a longer list; と lists everything. Use や only when the list is incomplete.' } ] },
  { re: /Bilangan|Keterangan Bilangan|回|だけ/, tips: [
    { t: 'tip', en: 'The counter changes with the kind of object (人, 個, 枚, 本, 台…). Number words go directly before the verb, without a particle.' } ] },
  { re: /より|どちらが|いちばん|中で/, tips: [
    { t: 'wrong', en: 'In "A は B より Adj", the thing you compare AGAINST takes より. Don\'t put より after the main subject.' } ] },
  { re: /欲しいです|たいです/, tips: [
    { t: 'wrong', en: 'たい attaches to the ます-stem (食べたい); 欲しい is for things and takes が. Both describe the speaker\'s wish — for someone else use たがっています.' } ] },
  { re: /ます に 行きます・来ます・帰ります/, tips: [
    { t: 'wrong', en: 'Purpose of going: use the ます-stem before に (買いに行きます). Not the dictionary form or the て-form.' } ] },
  { re: /Kata tanya \+ か/, tips: [
    { t: 'tip', en: 'A question word + か is indefinite: 何か = something, 誰か = someone. The answer is はい / いいえ, not a specific item.' } ] },
  { re: /Golongan Kata Kerja/, tips: [
    { t: 'tip', en: 'Identify the verb group first — every conjugation rule depends on it. Some verbs ending in る look like Group II but are Group I (帰る, 切る, 入る…).' } ] },
  { re: /Perubahan Bentuk て — Golongan I$/, tips: [
    { t: 'wrong', en: 'Group I て-form follows the ending: う・つ・る → って, ぬ・ぶ・む → んで, く → いて, ぐ → いで, す → して. Exception: 行く → 行って (not 行いて).' } ] },
  { re: /Perubahan Bentuk て — Golongan II/, tips: [
    { t: 'wrong', en: 'Group II: drop る and add て (食べて). Group III: する → して, 来る → 来て. Don\'t apply the Group I endings to them.' } ] },
  { re: /ない で ください/, tips: [
    { t: 'wrong', en: 'The negative request is ないでください ("please don\'t…"). Don\'t say ないください.' } ] },
  { re: /て ください/, tips: [
    { t: 'tip', en: 'てください is a polite but direct request. For someone senior, soften it with ていただけませんか.' } ] },
  { re: /て います \(3 makna\)/, tips: [
    { t: 'wrong', en: 'ています has three uses: an action in progress (食べています), a resulting state (結婚しています) and a habit (毎日走っています). A resulting state is NOT "is doing".' } ] },
  { re: /ます しょうか|ましょうか/, tips: [
    { t: 'tip', en: 'ましょうか offers help ("Shall I…?"). Answer with お願いします or けっこうです. It is not an invitation — that is ませんか.' } ] },
  { re: /て も いいですか/, tips: [
    { t: 'wrong', en: 'Don\'t refuse with a bare いいえ、いいです (ambiguous). Say すみません、ちょっと… or いいえ、いけません.' } ] },
  { re: /て は いけません/, tips: [
    { t: 'wrong', en: 'Both parts are needed: てはいけません. It is a strong rule-style prohibition — avoid it with people you should be polite to.' } ] },
  { re: /Tempat に KK \(入ります/, tips: [
    { t: 'wrong', en: 'Verbs of arrival and entry take に for the place: 部屋に入ります, バスに乗ります — not を.' } ] },
  { re: /て、KK て|て から/, tips: [
    { t: 'wrong', en: 'In a chain of actions only the LAST verb shows the tense; earlier verbs stay in て-form. For "after finishing…" use てから (食べてから), not たから.' } ] },
  { re: /を KK \(出ます/, tips: [
    { t: 'wrong', en: '出ます / 降ります / 終わります take を for the place or thing left (家を出ます). Don\'t use から or に here.' } ] },
  { re: /ない ければ なりません|ない くても いいです/, tips: [
    { t: 'wrong', en: 'なければなりません = must. なくてもいいです = don\'t have to. Neither means "must not" — that is てはいけません.' } ] },
  { re: /までに/, tips: [
    { t: 'wrong', en: 'までに = "by" (a deadline for one action); まで = "until" (a continuing state). 5時までに来てください vs 5時まで待ちます.' } ] },
  { re: /Bentuk Kamus — Gol/, tips: [
    { t: 'tip', en: 'Group II: ます → る. Group III: します → する, 来ます → 来る. Group I: change the ます-stem ending to the う-column (書きます → 書く).' } ] },
  { re: /こと が できます/, tips: [
    { t: 'wrong', en: 'Ability uses the DICTIONARY form + ことができます (泳ぐことができます). Nouns take できます directly (日本語ができます).' } ] },
  { re: /まえに/, tips: [
    { t: 'wrong', en: 'The verb before まえに stays in dictionary form even when the sentence is past (食べる前に、手を洗いました). Nouns need の (食事の前に).' } ] },
  { re: /た こと が あります/, tips: [
    { t: 'wrong', en: 'Experience = た-form + ことがあります (日本へ行ったことがあります). The dictionary form + ことがある means "sometimes happens" — a different meaning.' } ] },
  { re: /た り、KK2 た り/, tips: [
    { t: 'wrong', en: 'Put たり after EACH action, including the last one, then します: 見たり聞いたりします. Forgetting the final たり is a common slip.' } ] },
  { re: /なります \(menjadi\)|KS い → く|に \+ なります/, tips: [
    { t: 'wrong', en: 'Before なります: い-adjective → く, な-adjective / noun → に (寒くなります, 静かになります, 先生になります).' } ] },
  { re: /Bentuk Biasa/, tips: [
    { t: 'tip', en: 'The plain form is for casual speech and for clauses inside longer sentences. Don\'t mix polite (です / ます) and plain forms inside one sentence.' } ] },
  { re: /と思います|と言いました/, tips: [
    { t: 'wrong', en: 'The clause before と is in plain form (行くと思います), not です / ます.' },
    { t: 'tip', en: 'For "I don\'t think…", negate the inner clause: 来ないと思います is more natural than 来ると思いません.' } ] },
  { re: /でしょう/, tips: [
    { t: 'tip', en: 'でしょう with rising intonation means "right?" (asking agreement); with falling intonation it means "probably". Don\'t use it for things you are sure about.' } ] },
  { re: /KB でも KK/, tips: [
    { t: 'tip', en: 'でも after a noun gives an example ("…or something"): お茶でも飲みませんか. It is not the sentence-opening でも ("but").' } ] },
  { re: /ないと|Bentuk ないと/, tips: [
    { t: 'tip', en: 'ないと on its own is casual "must / have to" — the ならない / いけません part is dropped only in casual speech.' } ] },
  { re: /Anak Kalimat|Contoh Anak Kalimat|3 Cara Menerangkan/, tips: [
    { t: 'wrong', en: 'Inside a modifying clause the subject takes が (not は) and the verb is plain form: 私が作った料理. Don\'t use polite forms inside.' } ] },
  { re: /とき、〜|とき vs/, tips: [
    { t: 'wrong', en: 'The tense before とき shows order: 行くとき = before going, 行ったとき = after arriving. な-adjectives and nouns need な / の before とき.' } ] },
  { re: /kalau — pengandaian mutlak/, tips: [
    { t: 'wrong', en: 'と expresses a natural or automatic result. The main clause can\'t be a request, invitation or the speaker\'s will (use たら for those).' } ] },
  { re: /berpindah/, tips: [
    { t: 'wrong', en: 'Verbs of movement through a space take を (公園を歩きます, 橋を渡ります). Don\'t use で.' } ] },
  { re: /くれます — Perbedaan|あげます・もらいます・くれます|て \+ あげます・もらいます・くれます/, tips: [
    { t: 'wrong', en: 'くれます = someone gives something to ME (or my side). Don\'t use あげます when the receiver is the speaker.' } ] },
  { re: /た\+ら|かったら/, tips: [
    { t: 'tip', en: 'たら works for a future or hypothetical event and lets the main clause contain a request or wish. For natural laws use と instead.' } ] },
  { re: /で \+ も、〜|くて \/ KS な で/, tips: [
    { t: 'wrong', en: 'ても = "even if": て-form + も. い-adjectives use くても; な-adjectives and nouns use でも.' } ] },
  // ---------- Book II ----------
  { re: /んです|んですが/, tips: [
    { t: 'wrong', en: 'んです explains or asks for an explanation — don\'t use it for plain statements of fact. な-adjectives and nouns need な (きれいなんです).' } ] },
  { re: /いただけませんか|くださいませんか/, tips: [
    { t: 'tip', en: 'These are very polite requests for someone senior. Don\'t add です or mix with the direct ください.' } ] },
  { re: /たら いいですか/, tips: [
    { t: 'wrong', en: 'To ask for advice use the た-form: どうしたらいいですか. The dictionary form doesn\'t work here.' } ] },
  { re: /もし/, tips: [
    { t: 'tip', en: 'もし only strengthens a conditional (たら, ば, と). It doesn\'t change the verb form.' } ] },
  { re: /Potensial/, tips: [
    { t: 'wrong', en: 'Potential: Group I い → え + る (書く → 書ける), Group II る → られる, する → できる, 来る → 来られる. The object usually takes が (日本語が話せます).' } ] },
  { re: /見えます・聞こえます/, tips: [
    { t: 'tip', en: '見えます / 聞こえます = can be seen / heard on their own. When you make an effort, use 見られます / 聞けます.' } ] },
  { re: /しか \+ KK Negatif/, tips: [
    { t: 'wrong', en: 'しか must be followed by a NEGATIVE verb (一つしかありません). It carries a "not enough" nuance, unlike だけ.' } ] },
  { re: /Partikel は sebagai/, tips: [
    { t: 'tip', en: 'は shows contrast ("A, but not B"). It can replace が / を and attach after other particles (では, には).' } ] },
  { re: /ながら/, tips: [
    { t: 'wrong', en: 'Both actions need the same subject, and the verb before ながら is in ます-stem (歩きながら). The main action is the second verb.' } ] },
  { re: /rutinitas/, tips: [
    { t: 'wrong', en: 'The negative of 知っています is 知りません — not 知っていません.' } ] },
  { re: /し、Kalimat し/, tips: [
    { t: 'wrong', en: 'Each reason before し is in plain form. Don\'t use て-form to list reasons.' } ] },
  { re: /それで/, tips: [
    { t: 'tip', en: 'それで links a cause to its result. For your own opinion or request after a reason, use だから instead.' } ] },
  { re: /Intransitif|自動詞/, tips: [
    { t: 'wrong', en: 'Transitive verbs take を (ドアを開けます); intransitive verbs take が (ドアが開きます). Don\'t mix them (ドアを開きます ✗).' } ] },
  { re: /しまいます/, tips: [
    { t: 'tip', en: 'てしまう = finished completely, or regret. The casual contraction is ちゃう. Don\'t use it for neutral actions.' } ] },
  { re: /て \+ あります/, tips: [
    { t: 'wrong', en: 'てあります describes the RESULT of a deliberate action, with a transitive verb and が: 窓が開けてあります. Intransitive verbs use ています.' } ] },
  { re: /おきます/, tips: [
    { t: 'tip', en: 'ておきます = do in advance, or leave as is. The nuance is preparation — don\'t use it for simply doing something.' } ] },
  { re: /まだ \+ kalimat positif/, tips: [
    { t: 'tip', en: 'まだ + positive = "still". With a negative it means "not yet" (まだ食べていません).' } ] },
  { re: /Partikel \(が\/を\/に/, tips: [
    { t: 'wrong', en: 'も replaces は / が / を but is ADDED after other particles (日本にも, 友達とも). Don\'t say もを or もが.' } ] },
  { re: /意向形/, tips: [
    { t: 'wrong', en: 'Volitional: Group I う-column → お-column + う (飲む → 飲もう), Group II る → よう. と思っています is for your own plan — not someone else\'s.' } ] },
  { re: /つもり|予定/, tips: [
    { t: 'wrong', en: 'The negative of つもり is ないつもりです (not つもりじゃない). つもり is a personal intention; 予定 is a schedule, which can also be someone else\'s.' } ] },
  { re: /まだ \+ KKていません/, tips: [
    { t: 'tip', en: 'Answer もう〜ましたか with いいえ、まだです. After まだ the verb is in ていません form.' } ] },
  { re: /ほうがいいです/, tips: [
    { t: 'wrong', en: 'Affirmative advice uses the た-form (行ったほうがいい); negative advice uses the ない-form (行かないほうがいい). Don\'t mix them.' } ] },
  { re: /かもしれません/, tips: [
    { t: 'wrong', en: 'Plain form before かもしれません; な-adjectives and nouns drop だ (きれいかもしれません, not きれいだかもしれません).' } ] },
  { re: /何か|誰か|どこか/, tips: [
    { t: 'tip', en: '何か / 誰か / どこか mean "something / someone / somewhere". In negative answers use 何も / 誰も / どこも.' } ] },
  { re: /命令形|禁止形/, tips: [
    { t: 'wrong', en: 'The command form is blunt (signs, sports, casual male speech). Avoid it with anyone you should be polite to.' } ] },
  { re: /と書いてあります|と読みます|という意味/, tips: [
    { t: 'tip', en: 'と marks what is written or read: 〜と書いてあります, 〜と読みます. Meaning: N1 は N2 という意味です.' } ] },
  { re: /と言っていました|と伝えて/, tips: [
    { t: 'tip', en: 'Plain form before と when reporting what someone said. To ask someone to pass on a message politely use と伝えていただけませんか.' } ] },
  { re: /とおりに|あとで/, tips: [
    { t: 'wrong', en: 'After あとで / とおりに use the た-form for verbs (食べたあとで) but の for nouns (食事のあとで).' } ] },
  { re: /Syarat|〜ば/, tips: [
    { t: 'wrong', en: 'ば-form: Group I う → え + ば (書けば), Group II る → れば. The main clause shouldn\'t be a request or the speaker\'s will.' } ] },
  { re: /Nなら|KBなら/, tips: [
    { t: 'tip', en: 'なら picks up a topic the listener just raised ("if it\'s about N…"). For natural results use と or たら.' } ] },
  { re: /ように/, tips: [
    { t: 'wrong', en: 'ように shows a goal with non-volitional verbs (potential / ない). ようになりました describes a change in ability or habit over time, not a single event.' } ] },
  { re: /ひらかれます|おこなわれます|たてられます/, tips: [
    { t: 'tip', en: 'These passives describe events with no agent — no に is needed (パーティーが開かれます).' } ] },
  { re: /Pasif|受身/, tips: [
    { t: 'wrong', en: 'Passive: Group I あ-column + れる (書かれる), Group II る → られる. The doer is marked with に (先生にほめられました).' } ] },
  { re: /のは|のが|のを|の に|のに \+ Bilangan/, tips: [
    { t: 'wrong', en: 'の turns a clause into a noun: put the verb in plain form before の. After のを the verb is a verb of knowing / forgetting (知っていますか, 忘れました).' } ] },
  { re: /Peristiwa \+ で/, tips: [
    { t: 'tip', en: 'で after an event gives its cause (事故で電車が止まりました). Don\'t use を here.' } ] },
  { re: /ので/, tips: [
    { t: 'wrong', en: 'Plain form + ので; な-adjectives and nouns need な (静かなので), not だので. ので is softer than から.' } ] },
  { re: /かどうか|疑問詞 \+ KK/, tips: [
    { t: 'wrong', en: 'In an indirect question use plain form + か / かどうか. Don\'t add です before か.' } ] },
  { re: /みます \/ みてください/, tips: [
    { t: 'tip', en: 'てみます = try doing. It implies "give it a try", not an obligation.' } ] },
  { re: /いただきました|くださいました|やりました/, tips: [
    { t: 'wrong', en: 'いただく (humble: I receive), くださる (honorific: someone gives me), やる (to animals / plants). Don\'t swap them.' } ] },
  { re: /ために/, tips: [
    { t: 'wrong', en: 'ために = purpose (dictionary form of a volitional verb) or benefit (noun + の). With non-volitional verbs use ように.' } ] },
  { re: /kelihatannya - visual/, tips: [
    { t: 'wrong', en: 'そうです (looks like) attaches to the い- / な-adjective stem (高そう) and the ます-stem. Irregular: いい → よさそう, ない → なさそう.' } ] },
  { re: /\(〜てきます\)/, tips: [
    { t: 'tip', en: '〜てきます = "go and come back" or "come to be". The direction matters: 買ってきます vs 買っていきます.' } ] },
  { re: /すぎます/, tips: [
    { t: 'tip', en: 'すぎる attaches to the ます-stem (食べすぎ) or adjective stems (高すぎ, 静かすぎ). It usually has a negative meaning.' } ] },
  { re: /やすいです|にくいです/, tips: [
    { t: 'wrong', en: 'やすい / にくい attach to the ます-stem (書きやすい). The thing described is the subject (このペンは書きやすいです).' } ] },
  { re: /場合は/, tips: [
    { t: 'tip', en: '場合は = "in case". Plain form before it; な-adjectives and nouns need な / の. It is not a specific moment — that is とき.' } ] },
  { re: /ところです|ばかり/, tips: [
    { t: 'wrong', en: 'ところです shows timing: dictionary form = about to, ている = in the middle of, た = just did. Keep the three forms apart.' } ] },
  { re: /はずです/, tips: [
    { t: 'wrong', en: 'はずです expresses a strong expectation based on reasons. Don\'t use it for your own plans — use つもり.' } ] },
  { re: /katanya|ようです/, tips: [
    { t: 'wrong', en: 'Reported そうです (I hear that) takes the plain form (行くそうです). Don\'t confuse it with "looks like" そうです (ます-stem / adjective stem). ようです is your own judgement from what you observe.' } ] },
  { re: /使役|Kausatif/, tips: [
    { t: 'wrong', en: 'Causative: Group I あ-column + せる (書かせる), Group II る → させる. The person made or allowed to act takes を with intransitive verbs and に with transitive verbs.' } ] },
  { re: /Sonkeigo|Kenjougo|謙譲語/, tips: [
    { t: 'wrong', en: 'Honorific (sonkeigo) raises the OTHER person\'s actions; humble (kenjougo) lowers YOUR OWN. Never use honorific forms for your own actions.' } ] },
  { re: /お \+ KKI&IIます|ご \+ KB/, tips: [
    { t: 'wrong', en: 'お / ご + ます-stem is for the other person\'s actions (honorific) with になります, or your own with します (humble). Don\'t mix the two endings.' } ] },
  // ---------- remaining patterns ----------
  { re: /^S は KB です$/, tips: [
    { t: 'wrong', en: 'は marks the topic and is pronounced "wa" (not "ha"). です doesn\'t change for I / you / he — it stays the same.' } ] },
  { re: /何歳|おいくつ/, tips: [
    { t: 'tip', en: 'Use おいくつですか for adults and 何歳ですか for children or close friends. Asking an older or respected person 何歳? sounds blunt.' } ] },
  { re: /KB1 ですか、KB2 ですか/, tips: [
    { t: 'wrong', en: 'A choice question is not answered with はい / いいえ — repeat the noun you choose (これは本です).' } ] },
  { re: /何ですか \/ 誰の/, tips: [
    { t: 'tip', en: 'Answer 何ですか with the noun itself (本です). 誰の asks for the owner: 田中さんのです.' } ] },
  { re: /Ket.Tempat \/ Kata Tunjuk Tempat/, tips: [
    { t: 'tip', en: 'N は Place です answers "where" with ここ / そこ / あそこ. For existence use あります / います (Lesson 10).' } ] },
  { re: /^KK ます・ました・ません・ませんでした$/, tips: [
    { t: 'wrong', en: 'ません is the negative for present / future; ませんでした is the negative for the past. Don\'t use ませんでした to deny a present action.' } ] },
  { re: /Ket.Waktu に KK/, tips: [
    { t: 'wrong', en: 'Add に after specific times (7時に, 月曜日に) but NOT after relative words like 今日, 毎朝, 先週 or 今. Also no に after いつ.' } ] },
  { re: /KB1 と KB2 です/, tips: [
    { t: 'wrong', en: 'と joins NOUNS only ("and"). To join verbs or sentences use the て-form or そして.' } ] },
  { re: /いつ\.\.\.ですか/, tips: [
    { t: 'wrong', en: 'いつ takes no に: いつ行きますか (not いつに行きますか).' } ] },
  { re: /Kata Tanya 何/, tips: [
    { t: 'tip', en: '何 is read なん before です / の / で and なに before を / が (何ですか, 何を食べますか).' } ] },
  { re: /Negara語/, tips: [
    { t: 'tip', en: 'To ask "How do you say X in Japanese?": X は 日本語で 何ですか — で marks the language / means.' } ] },
  { re: /どうですか|どんな/, tips: [
    { t: 'wrong', en: 'どうですか asks for an impression ("How is it?"); どんな asks for a type ("What kind of…?"). Don\'t swap them.' } ] },
  { re: /どうして/, tips: [
    { t: 'tip', en: 'どうして asks why. Answer with …からです / …から. Don\'t answer with ので alone.' } ] },
  { re: /Keterangan tingkat|Keterangan kuantitas/, tips: [
    { t: 'wrong', en: 'Degree and quantity words go before the verb with no particle (少しわかります, たくさんあります). Use よく (not とても) with わかります.' } ] },
  { re: /letak\/posisi/, tips: [
    { t: 'wrong', en: 'Position words (上, 下, 中, 前, 後ろ, 隣…) need の before them: 机の上に猫がいます. Don\'t drop の.' } ] },
  { re: /Kata Tanya Kuantitas/, tips: [
    { t: 'tip', en: 'The counter follows 何 (何人, 何個, 何枚). The answer repeats the same counter.' } ] },
  { re: /Tabel Perubahan Kalimat/, tips: [
    { t: 'wrong', en: 'Keep the tables apart: い-adjectives, な-adjectives and nouns each have their own endings. Don\'t conjugate な-adjectives like い-adjectives.' } ] },
  { re: /pembuka percakapan/, tips: [
    { t: 'tip', en: 'が at the end of an opening sentence (すみませんが、…) softens what follows. It is not the subject particle.' } ] },
  { re: /Kata Tanya Cara/, tips: [
    { t: 'tip', en: 'どうやって asks about method; どのくらい / どのぐらい asks about amount, time or distance.' } ] },
  { re: /Perubahan Bentuk ない/, tips: [
    { t: 'wrong', en: 'Group I: change the last syllable to the あ-column + ない (書く → 書かない), but う → わ (買う → 買わない, not 買あない). Group II: drop る + ない. する → しない, 来る → 来ない.' } ] },
  { re: /趣味 は/, tips: [
    { t: 'wrong', en: 'After こと the verb is in DICTIONARY form: 趣味は本を読むことです. Not the て-form or ます-form.' } ] },
  { re: /Perubahan Bentuk た/, tips: [
    { t: 'wrong', en: 'The た-form mirrors the て-form: って → った, んで → んだ, いて → いた, いで → いだ, して → した. Exception: 行く → 行った.' } ] },
  { re: /時間・約束・用事/, tips: [
    { t: 'wrong', en: 'Before 時間 / 約束 / 用事 the verb is in dictionary form (食べる時間, 友達に会う約束), not ます-form.' } ] },
  { re: /KB は 人が KK/, tips: [
    { t: 'tip', en: 'Inside the modifying clause the doer takes が (友達が作った料理), even though the whole sentence has its own は.' } ] },
  { re: /KB が できます・できました/, tips: [
    { t: 'tip', en: 'できます takes が for the thing you can do (日本語ができます). With a verb, use ことができます.' } ] },
  { re: /KB が \+ ありました/, tips: [
    { t: 'wrong', en: 'ありました = past existence of THINGS or events; people and animals use いました.' } ] },
  { re: /とか。。。/, tips: [
    { t: 'tip', en: 'とか lists examples loosely (本とか雑誌とか). It is casual — use や in more formal writing.' } ] },
  { re: /KKます \(ます → KB\)/, tips: [
    { t: 'tip', en: 'The ます-stem can work as a noun (休み, 話し, 読み) but not for every verb. When in doubt, use こと or の.' } ] },
  { re: /Bentukて \+ KS|KS karena KK/, tips: [
    { t: 'wrong', en: 'て-form + feeling word shows the CAUSE of the feeling (聞いて安心しました). The main clause can\'t be an action of will or a request.' } ] },
  { re: /くします|にします|KSいく \+ します/, tips: [
    { t: 'wrong', en: 'い-adjective → く, な-adjective / noun → に + します (make it …). Don\'t confuse it with なります (become).' } ] },
  { re: /のに、〜|padahal/, tips: [
    { t: 'wrong', en: 'のに = "even though": the second clause expresses surprise or complaint and can\'t be a request or command. な-adjectives and nouns need な.' } ] },
  { re: /kausatif \(/, tips: [
    { t: 'wrong', en: 'Causative: intransitive verb → person を (子どもを泣かせる); transitive verb → person に + object を (子どもに野菜を食べさせる). Don\'t use を twice.' } ] },
];

// first matching rule wins; returns [{type,text}] (max 2)
window.bunpouMistakesFor = function (rawTitle) {
  var t = String(rawTitle || '');
  var rules = window.BUNPOU_MISTAKES || [];
  for (var i = 0; i < rules.length; i++) {
    if (rules[i].re.test(t)) return rules[i].tips.slice(0, 2).map(function (x) { return { type: x.t, text: x.en }; });
  }
  return [];
};
