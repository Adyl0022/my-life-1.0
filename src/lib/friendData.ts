// What the Assistant says when someone talks to it about life: love, family, friends, work, study, money worries, feelings and small talk.
// Written by hand for My Life 1.0. One topic per block:
//   @name priority   k words that belong to the topic   x words that rule it out
//   e / m  replies in English / Bahasa Malaysia (one is picked, not the same twice in a row)
//   #name  example sentences of the topic, split by |. A sentence that looks like one of them belongs to it too.
//   E / M  the advice, given when the person asks what to do
export const FRIEND_DATA = `
@breakup 7
k putus cinta|break ?up|broke up|broken up|dumped|kena tinggal|(dia|bf|gf|ex|boyfriend|girlfriend|pakwe|makwe|kekasih|tunang) (dah )?(tinggal|tinggalkan|left|dump)|putus (dengan|tunang)|baru putus|clash dengan|heartbr(oken|eak)|patah hati|hati (hancur|remuk)|our relationship ended|tinggal(kan)? (saya|aku) (untuk|demi|sebab)|hati (saya |aku )?(ni )?(hancur|remuk|patah|luluh)|(lelaki|perempuan) tinggalkan (saya|aku)|(he|she) (left|ended it)|kami (dah )?(putus|berpisah)
x \\b(bas|bus|train|tren|flight|barang|dompet|kunci)\\b
e I am really sorry. A breakup can make even normal things feel heavy. You do not have to be okay quickly. Do you want to tell me what happened?
e That hurts, and it makes sense that it does. Someone who was part of your days is suddenly not there. How are you holding up right now?
m Saya minta maaf awak kena lalui ini. Putus cinta boleh buat benda biasa pun rasa berat. Awak tak perlu cepat-cepat okey. Nak cerita apa yang jadi?
m Memang sakit, dan wajar awak rasa macam tu. Orang yang selalu ada tiba-tiba tiada. Macam mana awak sekarang?
E For the next few days keep it small: eat something, sleep, and tell one person you trust. It also helps to mute their updates for a while. You can decide the big things later, when it is less raw.
M Untuk beberapa hari ini, buat yang kecil dulu: makan sikit, tidur, dan bagitahu seorang yang awak percaya. Senyapkan dulu update dia untuk sementara. Keputusan besar boleh tunggu bila hati dah tenang sikit.
@moveon 7
k move on|lupakan (dia|ex|bekas)|(get|getting) over (him|her|my ex|someone|them)|masih (sayang|ingat|rindu) (dia|ex|bekas)|still (love|miss) (my ex|him|her|them)|susah nak lupa|can ?not forget (him|her|them)|teringat(kan)? (ex|bekas|dia)|rindu (dia|ex|bekas)
x \\bbas\\b
e Missing someone does not mean you made a mistake. It means they mattered. Is it the person you miss most, or how you felt back then?
e Moving on is rarely a straight line. Some days are fine and then a song ruins it. What brings them back to your mind the most?
m Rindu tak bermaksud awak buat silap. Maksudnya dia pernah bermakna. Yang awak rindu tu dia, atau perasaan masa tu?
m Move on jarang berjalan lurus. Ada hari okey, lepas tu satu lagu boleh rosakkan semuanya. Apa yang paling selalu buat awak teringat?
E Try giving the memory a place instead of fighting it: write down what was good and also what was not. Fill the time you used to spend together with one new small thing. Distance from their social media really does help.
M Jangan lawan ingatan tu, beri ia tempat. Tulis apa yang baik dan juga apa yang tak baik. Isi masa yang dulu untuk dia dengan satu benda kecil yang baru. Jauhkan diri dari media sosial dia, itu memang membantu.
@cheated 8
k cheat(ed|ing) on me|(is|was) cheating|curang|main kayu tiga|(ada|dengan) (perempuan|lelaki|orang) lain|affair|skandal|diduakan|menduakan
x exam|periksa
e I am so sorry. Being cheated on breaks more than trust, it can make you doubt yourself too. This is about their choice, not your worth. Do you want to talk about how you found out?
e That is a deep hurt. Anger, sadness, even numbness, all of it is allowed. What do you need most right now, to let it out or to think about what comes next?
m Saya minta maaf. Dicurangi bukan sahaja merosakkan percaya, ia boleh buat awak ragu diri sendiri. Itu pilihan dia, bukan nilai diri awak. Nak cerita macam mana awak tahu?
m Itu luka yang dalam. Marah, sedih, kosong, semuanya boleh. Apa yang awak perlukan sekarang, nak luahkan dulu atau fikir langkah seterusnya?
E You do not have to decide to stay or leave today. Give yourself a few days, talk to someone steady, and write down what you would need to feel safe again. If you talk to them, pick a calm time and ask for the truth, not the details that only hurt.
M Awak tak perlu putuskan nak kekal atau pergi hari ini. Beri diri beberapa hari, cakap dengan orang yang tenang, dan tulis apa yang awak perlukan untuk rasa selamat semula. Kalau nak berbincang, pilih masa yang tenang.
@crush 6
k crush|suka (dekat |pada |kat )?(seseorang|sorang|seorang|dia|budak|kawan)|jatuh cinta|jatuh hati|falling (in love|for)|in love with|have feelings for|minat (dekat |kat |pada )?(dia|seseorang|sorang|seorang)|tertarik dengan
e Ooh, that is a nice kind of nervous. What is it about them that got your attention?
e That flutter is fun and a bit scary at the same time. Do they know you well, or are you still watching from afar?
m Eh, seronok ni, berdebar pun ada kan. Apa pada dia yang buat awak tertarik?
m Perasaan tu seronok tapi menakutkan sikit. Dia dah kenal awak rapat, atau awak masih pandang dari jauh?
E Start with something real and light: ask about a thing they like, then listen. Look at whether they put in effort too. If it goes well, invite them for something simple like a drink. A kind no is still better than wondering for months.
M Mula dengan yang ringan tapi ikhlas: tanya pasal benda yang dia suka, kemudian dengar. Tengok dia pun ada usaha tak. Kalau serasi, ajak minum yang simple. Jawapan tak pun masih lebih baik daripada tertanya berbulan-bulan.
@confess 7
k confess|luah(kan)? (perasaan|hati)|nak bagitahu (dia|crush)( yang)? (saya|aku) suka|tell (him|her|them|my crush) (that )?i (like|love)|mengaku suka|ask (him|her|them|my crush) out|ajak (dia|crush) (keluar|date)
x ^(kenapa|why)
e That takes courage, and wanting to be honest is a good sign. What worries you more, hearing no or things becoming awkward?
e Exciting! Do you two talk often already, or would this come as a surprise to them?
m Itu perlukan keberanian, dan nak jujur tu tanda yang baik. Apa yang lebih awak risau, dia kata tak, atau jadi janggal?
m Wah, berdebar ni. Korang memang selalu berbual, atau ini akan jadi kejutan untuk dia?
E Keep it short and pressure free, something like: "I enjoy spending time with you and I like you. I would love to go out sometime. No pressure if you do not feel the same." Then give them room to answer. Whatever they say, you were brave and kind.
M Buat pendek dan tanpa tekanan, contohnya: "Saya seronok bila dengan awak, dan saya suka awak. Kalau awak sudi, jom keluar nanti. Kalau tak, tak apa." Lepas tu beri dia ruang. Apa pun jawapannya, awak dah berani.
@rejected 7
k (kena|was|got|been) reject(ed)?|ditolak (oleh )?(dia|crush|cinta)|dia (tak|tidak) suka (saya|aku)|(he|she|they) (said no|does not like me|do not like me|rejected me)|friend ?zone|cinta (tak|tidak) berbalas|bertepuk sebelah tangan|unrequited|one sided love|(dia )?tolak (saya|aku|cinta)|friend zoned|dia (kata|cakap|anggap).{0,14}kawan (je|sahaja|saja)
x kerja|job|keje|interview|application|resume
e Ouch. Being turned down stings, even when they were nice about it. It says something about the match, not about your value. How long had you liked them?
e I am sorry. You were brave enough to care out loud, and that is not nothing. Do you still have to see them often?
m Aduh, pedih. Ditolak memang sakit walaupun cara dia baik. Itu soal keserasian, bukan nilai diri awak. Dah lama ke awak suka dia?
m Saya simpati. Awak cukup berani untuk tunjuk perasaan, itu bukan benda kecil. Awak masih selalu jumpa dia ke?
E Give it a little distance so the hope can settle. Do things that remind you who you are outside of this. If you want to stay friends, wait until talking to them no longer hurts.
M Jarakkan sikit supaya harapan tu boleh reda. Buat benda yang ingatkan awak siapa diri awak di luar hal ini. Kalau nak kekal kawan, tunggu sampai berbual dengan dia dah tak pedih.
@relfight 6
k (gaduh|bergaduh|bertengkar|perang dingin|merajuk|argue[d]?|arguing|fight(ing)?|fought|silent treatment).{0,30}(bf|gf|boyfriend|girlfriend|pakwe|makwe|kekasih|tunang|suami|isteri|bini|laki|husband|wife|partner|spouse|dia)|(bf|gf|boyfriend|girlfriend|pakwe|makwe|kekasih|tunang|suami|isteri|bini|husband|wife|partner).{0,24}(gaduh|marah|merajuk|bertengkar|mad at me|angry|ignoring me|tak layan|cold|dingin)|(husband|wife|boyfriend|girlfriend|partner|suami|isteri|bini|kami|we)( and (i|me))? (always |selalu |asyik |keep |kept )?(fight|argu|gaduh|bertengkar)
e Fights with someone you love are tiring, because you want to win and you want to be close at the same time. What was it about, underneath the words?
e That sounds heavy to sit with. Is it a one-off, or the same argument coming back again?
m Bergaduh dengan orang yang kita sayang memang penat, sebab kita nak menang tapi nak rapat juga. Sebenarnya pasal apa, di sebalik ayat-ayat tu?
m Berat rasanya bila macam tu. Ini sekali-sekala, atau isu yang sama datang balik?
E Wait until you are both calm, then start with how you feel instead of what they did: "I felt left out when..." Ask one question and listen to the end. Aim to understand first, solve second. A small sorry for your part often opens the door.
M Tunggu dua-dua dah tenang, kemudian mula dengan perasaan awak, bukan kesalahan dia: "Saya rasa tersisih bila..." Tanya satu soalan dan dengar sampai habis. Faham dulu, selesai kemudian. Minta maaf kecil untuk bahagian awak selalunya membuka pintu.
@ldr 7
k long distance|ldr|jauh dengan (dia|bf|gf|suami|isteri|tunang|kekasih)|hubungan jarak jauh|pjj (suami|isteri)|far (away )?from my (bf|gf|boyfriend|girlfriend|husband|wife|partner)
e Distance is hard. You share the big news on a call but miss the small everyday things. How often do you two get to talk?
m Jarak jauh memang mencabar. Berita besar boleh cerita dalam call, tapi benda kecil hari-hari yang kita rindu. Selalu ke korang dapat berbual?
E Agree on a rhythm that suits both of you, share small things like a photo of lunch, and always have the next meeting planned, even if it is far away. Quality matters more than hours on the phone.
M Setuju satu rutin yang sesuai untuk dua-dua, kongsi benda kecil macam gambar makan tengah hari, dan sentiasa ada tarikh jumpa seterusnya walaupun lambat. Kualiti lebih penting daripada lama call.
@single 5
k (still|masih|always) (single|bujang|solo)|(kenapa|why).{0,20}(single|tiada jodoh|tak ada jodoh|no one likes me|belum kahwin)|forever alone|tiada (pakwe|makwe|jodoh)|belum (jumpa )?jodoh|nak (cari )?(jodoh|pakwe|makwe)|find (love|a partner|a girlfriend|a boyfriend)|bila (nak )?kahwin|(belum|tak) kahwin( lagi)?|umur .{0,8}belum kahwin
e Being single can feel light one day and lonely the next. Is it you who wants someone right now, or is it the questions from people around you?
e There is nothing wrong with you because you are single. Some of the kindest people are. What would you want in someone, if they walked in tomorrow?
m Single ni ada hari rasa lapang, ada hari rasa sunyi. Awak sendiri yang nak, atau sebab orang keliling asyik tanya?
m Single tak bermaksud ada yang tak kena dengan awak. Kalau dia muncul esok, awak nak orang yang macam mana?
E Put yourself where people share your interests: a class, a sport, volunteering. Tell a friend you are open to meeting someone. And build a life you like now, because that is what makes you easy to be around.
M Letak diri di tempat orang yang minat benda sama: kelas, sukan, sukarelawan. Bagitahu kawan yang awak terbuka nak kenal orang. Dan bina hidup yang awak suka sekarang, sebab itu yang buat orang selesa dengan awak.
@marry 7
k (nak|plan to|planning to|getting|akan|bakal) (kahwin|nikah|married|marry|tunang|engaged)|persiapan (kahwin|nikah)|wedding|majlis kahwin|gementar nak kahwin|ready to (get married|marry)|sedia (nak |untuk )?kahwin
x \\b(kawan|adik|abang|kakak|friend|sister|brother|ex|bekas|sepupu)\\b
e Oh, that is a big and lovely step! Are you feeling excited, stressed, or a healthy mix of both?
e Marriage talk! Is it the wedding itself that is on your mind, or the life after it?
m Wah, langkah besar tu, tahniah! Awak rasa teruja, stres, atau campur-campur?
m Pasal kahwin ya. Yang awak fikir tu majlisnya, atau kehidupan selepas tu?
E Before the wedding, talk honestly about money, family, children and how you fight and make up. For the event, agree on a budget first and choose three things that matter most to you both. The rest can be simple.
M Sebelum majlis, bincang jujur pasal duit, keluarga, anak dan cara korang berbaik lepas gaduh. Untuk majlis pula, tetapkan bajet dulu dan pilih tiga perkara paling penting untuk dua-dua. Yang lain buat ringkas.
@divorce 8
k divorce[d]?|cerai|bercerai|berpisah dengan (suami|isteri)|separat(ed|ion)|rumah ?tangga (goyah|retak|runtuh|bermasalah)|marriage (is )?(failing|falling apart|in trouble)|marriage (is )?(over|dead|broken)|nak (ber)?cerai
e I am sorry, that is one of the heaviest things a person can go through. You do not need to have it all figured out tonight. How are you, really?
e That is a lot of change at once, in the heart and in daily life. Do you have someone beside you in this?
m Saya simpati, ini antara perkara paling berat dalam hidup. Awak tak perlu selesaikan semuanya malam ini. Macam mana keadaan awak sebenarnya?
m Banyak perubahan sekali gus, di hati dan dalam hidup harian. Ada sesiapa di sisi awak sekarang?
E Take it one part at a time: your rest, the children if there are any, then money and papers. A counsellor can help you two talk, and a qualified lawyer or the right office can explain your rights. Please lean on someone close, this is not a thing to carry alone.
M Ambil satu bahagian satu masa: rehat awak, anak-anak kalau ada, kemudian duit dan dokumen. Kaunselor boleh bantu korang berbincang, dan peguam atau pejabat yang berkaitan boleh terangkan hak awak. Bersandarlah pada orang rapat, jangan tanggung seorang.
@toxic 8
k toxic|controlling|mengongkong|manipulat|gaslight|(dia|he|she) (selalu|always|kerap) (kontrol|hina|maki|control[s]?|insult[s]?|humiliate[s]?|check[s]? my phone)|red flag
e Trust that uneasy feeling, it is telling you something. Love should not make you small or afraid. What do they do that bothers you the most?
m Percaya rasa tak sedap hati tu, ia ada sebab. Sayang tak patut buat awak rasa kecil atau takut. Apa yang dia buat yang paling mengganggu awak?
E Write down what happens and how you feel afterwards, it helps you see the pattern. Tell one person you trust. Set a clear limit and watch how they react. If you ever feel unsafe, your safety comes first, before the relationship.
M Tulis apa yang berlaku dan perasaan awak lepas tu, ia bantu awak nampak coraknya. Bagitahu seorang yang awak percaya. Letak had yang jelas dan tengok reaksi dia. Kalau awak rasa tak selamat, keselamatan awak dulu, bukan hubungan.
@happylove 5
k (happy|bahagia|gembira|sayang sangat|love) (with|dengan|dekat|my) (bf|gf|boyfriend|girlfriend|husband|wife|suami|isteri|kekasih|partner|tunang)|anniversary|ulang ?tahun perkahwinan|(he|she|dia) (proposed|melamar)|baru (couple|declare)
e Aww, that is lovely to hear. What is one small thing they do that makes you smile?
m Alaa, sweetnya. Apa satu benda kecil yang dia buat yang selalu buat awak senyum?
E Tell them exactly what you just told me. People rarely get tired of hearing why they are loved. A handwritten note works better than an expensive gift.
M Bagitahu dia apa yang awak baru cerita dengan saya. Orang jarang jemu dengar kenapa dia disayangi. Nota tulisan tangan selalunya lebih bermakna daripada hadiah mahal.
@grief 9
k (meninggal|passed away|died|telah pergi|pergi buat selama|arwah|kematian|lost my (mum|mom|dad|father|mother|wife|husband|son|daughter|brother|sister|friend|grandma|grandpa|baby)|kehilangan (ayah|abah|bapa|mak|ibu|emak|suami|isteri|anak|adik|abang|kakak|kawan|nenek|atuk)|funeral|berkabung|grief|grieving)
x bila .* meninggal|when did|siapa .* meninggal|who died|tahun berapa
e I am so sorry for your loss. There is no right way to feel, and no timetable. If you would like, tell me about them. What were they like?
e That is a pain words cannot fix, so I will not try to. I am here to listen. How have the days been for you?
m Takziah, saya turut bersimpati. Tiada cara yang betul untuk rasa, dan tiada tempoh yang ditetapkan. Kalau awak nak, cerita pasal dia. Orangnya macam mana?
m Kesakitan macam ni tak boleh dibaiki dengan ayat, jadi saya tak cuba. Saya ada untuk dengar. Macam mana hari-hari awak sekarang?
E Let yourself cry, and let yourself laugh too when it comes. Eat and rest even when you do not feel like it, and let people help with small things. Some find it good to write a letter to the person. If it stays unbearable for a long time, a grief counsellor can walk with you.
M Biar diri menangis, dan biar juga ketawa bila ia datang. Makan dan rehat walaupun tak rasa nak, dan terima bantuan orang untuk benda kecil. Ada yang lega bila menulis surat untuk arwah. Kalau lama terasa tak tertanggung, kaunselor boleh temani awak.
@petloss 8
k (kucing|cat|dog|anjing|pet|hamster|arnab|rabbit|burung|bird|ikan).{0,20}(mati|died|dead|passed|hilang|lost|missing)|(lost|put down) my (cat|dog|pet)
e Oh no, I am sorry. A pet is family, with their own spot in the house and in your day. What was their name?
m Alahai, saya simpati. Haiwan peliharaan tu dah macam keluarga, ada tempatnya sendiri dalam rumah dan hari kita. Apa nama dia?
E Keep a photo or their collar somewhere kind. It is fine to grieve for as long as you need, and you do not have to get another one quickly. If they are only missing, tell the neighbours, post a photo and check nearby spots at quiet hours.
M Simpan gambar atau kolar dia di tempat yang elok. Bersedihlah selama yang perlu, dan tak perlu tergesa cari ganti. Kalau dia hilang sahaja, bagitahu jiran, kongsi gambar, dan cari di tempat berdekatan waktu sunyi.
@famfight 6
k (gaduh|bergaduh|bertengkar|marah|argue[d]?|fight(ing)?|fought|not talking|tak bercakap|tak bertegur).{0,24}(mak|ibu|emak|ayah|abah|bapa|parents?|mum|mom|dad|mother|father|adik|abang|kakak|kakak ipar|mertua|family|keluarga|brother|sister|sibling|in laws?)|(mak|ibu|emak|ayah|abah|parents?|mum|mom|dad|mother|father|keluarga|family|mertua|adik|abang|kakak|brother|sister).{0,24}(marah|gaduh|tak faham|do not understand|does not understand|paksa|force[s]?|banding|compare[s]?|pilih kasih|favou?rit|yell|scream|tengking|kecewa dengan)|(ayah|mak|ibu|abah|parents?|family) (selalu |always |asyik )(banding|marah|compare|criticise|kritik|bebel)
e Family can hurt us in a special way, because we keep hoping they will understand. What happened this time?
e That is hard, being at odds with people you still love. Do you feel unheard, or is it something they expect from you?
m Keluarga boleh melukakan dengan cara tersendiri, sebab kita selalu berharap mereka faham. Apa yang jadi kali ni?
m Susah bila tak sehaluan dengan orang yang kita masih sayang. Awak rasa tak didengar, atau ada sesuatu yang mereka harapkan daripada awak?
E Pick a quiet moment and speak about one thing only. Say what you feel and what would help, and ask how they see it. If talking always turns loud, write a message instead. It is also fine to keep a little distance while you both cool down.
M Pilih masa yang tenang dan cakap satu perkara sahaja. Beritahu perasaan awak dan apa yang boleh membantu, kemudian tanya pandangan mereka. Kalau berbual selalu jadi bising, tulis mesej. Tak apa juga kalau jarakkan sekejap sampai dua-dua reda.
@missfam 6
k rindu (mak|ibu|emak|ayah|abah|bapa|keluarga|kampung|family|parents|rumah|anak|adik|abang|kakak|nenek|atuk|arwah)|miss my (mum|mom|dad|mother|father|family|parents|home|hometown|kids?|son|daughter|brother|sister|grandma|grandpa)|homesick|jauh dari (keluarga|family|rumah)
e Missing home has its own kind of ache. What do you miss the most, the people, the food, or just how it feels there?
m Rindu tu ada peritnya sendiri. Apa yang awak paling rindu, orangnya, masakannya, atau suasana kat sana?
E Call them today, even for five minutes, and ask something ordinary like what they cooked. Make one dish from home, and put the next visit in your calendar so there is something to look forward to.
M Call mereka hari ini walaupun lima minit, tanya benda biasa macam masak apa. Cuba masak satu hidangan dari kampung, dan letak tarikh balik seterusnya dalam kalendar supaya ada yang dinanti.
@parenting 6
k (my|our) (kid|kids|son|daughter|baby|toddler|teenager|child|children) .{0,30}(cry|crying|tantrum|does not listen|naughty|will not|difficult|sleep|school|phone|gadget)|anak (saya|aku|saya selalu|kecil|buas|degil|menangis|meragam|remaja|tak dengar|nakal|main gadget|tak nak sekolah)|(jadi|being|be a) (ibu bapa|parent|good (dad|mum|mom)|ayah|ibu).{0,16}(penat|susah|hard|tired|tiring|baik)|jaga anak|parenting|new (mum|mom|dad|parent)|penat (jadi|jaga) (ibu|mak|bapa|ayah|anak)|tired of being a (mum|mom|dad|parent)
x start|starts|mula sekolah
e Raising a small human is beautiful and exhausting, often in the same hour. What has been the hardest part lately?
e You are thinking about how to do it better, which already says a lot about you as a parent. What is going on with them?
m Membesarkan anak memang indah dan memenatkan, kadang dalam jam yang sama. Apa yang paling mencabar sekarang?
m Awak fikir macam mana nak buat lebih baik, itu dah tunjuk awak ibu bapa yang baik. Apa yang berlaku dengan anak awak?
E Get down to their level, name the feeling first ("you are angry"), then the rule, short and calm. Keep a few clear rules rather than many. Praise the good moments out loud. And rest when you can, because a tired parent has less patience. For health or development worries, ask their doctor.
M Turun ke paras mata dia, sebut perasaannya dulu ("awak marah ya"), kemudian peraturannya, ringkas dan tenang. Beberapa peraturan jelas lebih baik daripada banyak. Puji bila dia buat baik. Awak pun perlu rehat. Kalau risau pasal kesihatan atau perkembangan dia, tanya doktor.
@pregnant 6
k (i am|im|saya|aku|isteri (saya )?|my wife is|wife) (dah )?(pregnant|mengandung|hamil)|expecting a baby|nak (dapat|ada) (anak|baby)|trying (for a baby|to conceive)|susah nak dapat anak|ttc
e That is a big chapter. There can be joy, worry and tiredness all at once. How are you feeling about it?
m Ini bab yang besar. Boleh ada gembira, risau dan penat serentak. Apa perasaan awak sekarang?
E Rest without guilt, share the worry with your partner or someone close, and bring your questions to your doctor or midwife, however small they seem. For anything about medicine or symptoms, they are the ones to ask, not me.
M Rehat tanpa rasa bersalah, kongsi kerisauan dengan pasangan atau orang rapat, dan bawa semua soalan kepada doktor atau jururawat walaupun nampak kecil. Pasal ubat atau tanda-tanda badan, merekalah yang patut ditanya, bukan saya.
@friendissue 6
k (kawan|sahabat|bestie|best ?friend|friends?|geng|member).{0,26}(tikam|khianat|tinggal|jauh|ignore|betray|backstab|fake|palsu|gaduh|marah|left me|does not|do not|tak (balas|layan|ajak)|sudah lain|berubah|changed|distant|use me|ambil kesempatan|mengumpat)|(gaduh|bergaduh|lost|fight|fought) (dengan |with )?(my |a )?(kawan|bestie|best ?friend|friend)|dikhianati kawan|(friend|kawan|bestie) (betrayed|lied|menipu|tipu|used|khianati)
e Losing trust in a friend can hurt as much as a breakup, and people talk about it far less. What did they do?
e That must feel confusing, because friends are supposed to be the easy part. Did something happen, or did it slowly change?
m Hilang percaya pada kawan boleh sakit macam putus cinta, cuma orang jarang cakap pasal tu. Apa yang dia buat?
m Mesti keliru, sebab kawan sepatutnya bahagian yang senang. Ada sesuatu berlaku, atau perlahan-lahan berubah?
E Ask them directly but gently: "I feel we have drifted, is something wrong?" Their answer tells you a lot. Keep the friends who show up, and let the others move to the outer circle without drama.
M Tanya terus tapi lembut: "Saya rasa kita dah jauh, ada apa-apa ke?" Jawapan dia akan bagitahu banyak perkara. Simpan kawan yang memang ada bila perlu, yang lain biar di lingkaran luar tanpa drama.
@nofriends 7
k (tiada|tak ada|takde|do not have|have no|got no) (any )?(kawan|friends?|teman|sesiapa|one to talk)|no friends|no one to talk to|susah (nak )?(buat|cari) kawan|(make|making|find) (new )?friends|macam mana nak (buat|cari|dapat) kawan|nobody (likes|cares|talks)|(takde|tiada|tak ada) (siapa|sesiapa|orang) (nak |yang )?(dengar|faham|kisah|peduli|ambil berat)|nobody (listens|understands|cares)|no one (listens|understands|cares)|(tiada|tak ada) siapa
e That can feel really lonely, and I am glad you said it. Has it always been like this, or did something change, like a move or a new job?
m Itu boleh rasa sunyi sangat, dan saya gembira awak bagitahu. Memang dari dulu, atau ada perubahan macam pindah atau kerja baru?
E Friendship grows from seeing the same people again and again. Join one weekly thing, say hello to the same faces, and be the one who invites first, something small like lunch. One good friend is enough to start. I am happy to chat too, but you deserve people who can sit beside you.
M Persahabatan tumbuh bila kita jumpa orang yang sama berulang kali. Sertai satu aktiviti mingguan, tegur muka yang sama, dan jadi orang yang ajak dulu, contohnya makan tengah hari. Seorang kawan baik dah cukup untuk mula. Saya pun suka berborak, tapi awak layak ada orang yang boleh duduk di sebelah.
@bully 8
k bull(y|ied|ying)|buli|dibuli|(ejek|mengejek|diejek|make fun of|making fun of|mock(ed|ing)?|tease[ds]?|hina|dihina|body ?sham)|pulau(kan)?|dipulaukan|left out
e I am sorry that is happening. It is not your fault, and you do not deserve it. Is this at school, at work, or online?
m Saya minta maaf awak kena lalui ini. Ini bukan salah awak, dan awak tak layak dilayan begitu. Ini di sekolah, di tempat kerja, atau online?
E Keep a record: dates, messages, who saw it. Tell someone who can act, such as a teacher, a manager or HR, or a parent. Do not answer in anger, that is often what they want. If you are threatened or hurt, report it to the authorities. You should not have to handle this alone.
M Simpan rekod: tarikh, mesej, siapa yang nampak. Bagitahu orang yang boleh bertindak macam guru, pengurus atau HR, atau ibu bapa. Jangan balas dengan marah, selalunya itu yang mereka nak. Kalau diugut atau dicederakan, buat laporan. Awak tak patut hadapi seorang.
@lonely 7
k lonely|loneliness|sunyi|kesunyian|sepi|rasa (seorang|sorang|keseorangan)|(all|so) alone|feel(ing)? alone|keseorangan|(sorang|seorang)( |-)?(sorang|seorang)|temankan|teman(kan)? (saya|aku)|keep me company|stay with me
x jaga|babysit|masak|kerja|siapkan
e I hear you. Loneliness can be loud, especially at night. I am here to chat for as long as you like. What has today been like?
e Thank you for telling me. Being alone and feeling alone are different, and the second one hurts. When do you feel it the most?
m Saya dengar. Sunyi boleh terasa kuat, lagi-lagi waktu malam. Saya ada kalau nak berborak. Macam mana hari awak hari ini?
m Terima kasih sebab bagitahu saya. Bersendirian dengan rasa sunyi tu dua perkara berbeza, dan yang kedua tu memang perit. Bila awak paling terasa?
E Send one simple message now to someone you like: "Hey, how are you? Thought of you." It feels bigger than it is. Being near people helps too, even a cafe or a walk. I like talking with you, but I hope you also have someone who can give you a real hug.
M Hantar satu mesej ringkas sekarang kepada seseorang yang awak suka: "Hai, apa khabar? Teringat awak." Berada dekat orang pun membantu, walaupun sekadar di kafe atau berjalan. Saya suka berborak dengan awak, tapi saya harap awak pun ada orang yang boleh peluk awak betul-betul.
@sad 5
k sedih|sad|upset|down|(rasa|feel(ing)?) (kosong|empty|low|numb|blue|teruk|awful|terrible|horrible|hancur)|menangis|nangis|cry(ing)?|cried|hiba|pilu|muram|tak (happy|gembira|bahagia)|not happy|unhappy|murung|gloomy|not okay|tak okey?|not (doing )?(well|good)|bad day|hari (yang )?(teruk|buruk|malang)|rough day
x ^(can|do|are) you|^(awak|kau) (boleh|pernah)|tengok (cerita|filem|drama|movie)|(watching|watched) a (movie|show)|down syndrome|sindrom down|break ?down|download|markdown|(movie|cerita|filem|lagu|song) sedih|sad (movie|song)
e I am sorry today feels like this. You do not have to explain it perfectly, just start anywhere. What is weighing on you?
e Thank you for telling me instead of keeping it in. Did something happen, or did it just come over you?
e Some days are simply heavy. I am listening. Do you want to talk it through, or shall we do something light to rest your mind?
m Saya simpati hari ini rasa macam ni. Tak perlu cerita dengan sempurna, mula dari mana-mana. Apa yang membebankan awak?
m Terima kasih sebab bagitahu saya, bukan pendam. Ada sesuatu berlaku, atau tiba-tiba rasa macam tu?
m Ada hari memang berat. Saya dengar. Awak nak luahkan, atau nak buat sesuatu yang ringan untuk rehatkan fikiran?
E Do one gentle thing for your body first: water, a wash, a short walk or some sleep. Then tell one person how you really are. If this stays for two weeks or more, or makes it hard to get through the day, a doctor or counsellor can truly help. That is care, not weakness.
M Buat satu benda baik untuk badan dulu: minum air, mandi, berjalan sekejap atau tidur. Kemudian bagitahu seorang keadaan awak yang sebenar. Kalau berterusan dua minggu atau lebih, atau hari jadi susah untuk dilalui, doktor atau kaunselor memang boleh membantu. Itu tanda jaga diri, bukan lemah.
@depress 8
k depress(ed|ion|ing)?|kemurungan|depresi|(tiada|hilang) (semangat|harapan) (hidup|nak hidup)|hopeless|putus asa|(everything|semua(nya)?) (feels |rasa )?(pointless|sia ?sia|meaningless)|(no|tiada) (reason|sebab) to|hidup (ini |ni )?(tiada|tak ada) (makna|erti)|life (is|has) (meaningless|no meaning|pointless)|(i am|i feel|feel|feeling|rasa|saya|aku|diri) (so |ni |macam |memang )?(worthless|tak berguna|useless)|(give|giving) up on (life|everything)|(tiada|tak ada|hilang) (makna|erti)( hidup)?|hidup.{0,14}(tiada|tak ada) (makna|erti|guna)|(feel|rasa) (so )?worthless
x you are useless|awak (ni )?tak berguna|what is|apa itu|maksud|in economics|economic|great depression|kemelesetan
e That sounds really heavy, and I am glad you told me. You matter, even on days when it does not feel true. How long have you been feeling like this? And are you safe right now?
m Berat sangat bunyinya, dan saya lega awak bagitahu. Awak bernilai, walaupun pada hari awak tak rasa begitu. Dah lama ke rasa macam ni? Dan awak selamat sekarang?
E Please do not carry this one alone. A doctor or counsellor can help, and this is something that does get better with help. For today, make it small: something to drink, some rest, and one message to someone you trust saying "I am not doing well". If it ever turns into thoughts of ending your life, tell me or call a helpline straight away.
M Yang ini jangan tanggung seorang. Doktor atau kaunselor boleh membantu, dan keadaan macam ni memang boleh pulih dengan bantuan. Untuk hari ini, buat yang kecil: minum, rehat, dan satu mesej kepada orang yang awak percaya, "saya tak okey". Kalau sampai terfikir nak tamatkan hidup, bagitahu saya atau terus hubungi talian bantuan.
@anxious 6
k anxi(ous|ety)|cemas|panic|panik|overthink(ing)?|terlebih fikir|fikir (terlalu )?(banyak|bukan ?bukan)|risau|bimbang|worr(y|ied|ying)|takut|scared|afraid|nervous|gementar|berdebar|gelisah|resah|tak sedap hati|tak tenang|so anxious|keep worrying|asyik (risau|fikir)
x definition|what is (stress|anxiety)|apa itu|maksud|meaning of (stress|anxiety)|exam|periksa|interview|temuduga|do not worry|jangan risau|takut hantu
e That sounds uncomfortable. Let us slow it down together: breathe in for four, out for six, a few times. Then tell me, what is the worry saying?
e An anxious mind is good at writing scary stories. Which one is playing right now?
m Tak selesa rasanya tu. Jom perlahankan sama-sama: tarik nafas kira empat, hembus kira enam, beberapa kali. Lepas tu bagitahu saya, apa yang risau tu kata?
m Fikiran yang cemas pandai mengarang cerita yang menakutkan. Cerita mana yang sedang bermain sekarang?
E Write the worry down, then split it: what can I do something about, and what can I not? Do one small step on the first list and leave the second for now. Look around and name five things you can see, it brings you back to the room. If it comes often or stops you from living, please see a doctor or counsellor.
M Tulis apa yang dirisaukan, kemudian bahagikan: mana yang boleh saya buat sesuatu, mana yang tak boleh. Buat satu langkah kecil untuk senarai pertama, yang kedua biar dulu. Sebut lima benda yang awak nampak di sekeliling, ia bawa awak balik ke sini. Kalau kerap atau mengganggu hidup, jumpalah doktor atau kaunselor.
@stress 6
k stress(ed|ful|ing)?|stres|tertekan|tekanan (hidup|perasaan)|under pressure|overwhelm(ed|ing)?|serabut|pening kepala|kusut|terlalu banyak (kerja|benda)|too much (to do|going on|on my plate)|can ?not cope|tak tertanggung|runsing|sesak|banyak (sangat |gila )?(kerja|benda|masalah)
x definition|what is (stress|anxiety)|apa itu|maksud|meaning of (stress|anxiety)|tekanan darah
e That is a lot on one person. Before we fix anything, breathe out slowly once. Now, what is taking the most space in your head?
e No wonder you feel stretched. Is it one big thing, or many small things piling up?
m Banyak betul untuk seorang. Sebelum selesaikan apa-apa, hembus nafas perlahan sekali. Okey, apa yang paling memenuhi kepala awak sekarang?
m Patutlah rasa terhimpit. Satu perkara besar, atau banyak benda kecil bertimbun?
E Empty your head onto a list, then circle only one thing for the next hour. The rest is allowed to wait. If you like, tap Plan my tomorrow and I will spread your tasks out. And tell someone if the load itself is too much, not everything is yours to carry.
M Keluarkan semua dari kepala ke dalam senarai, kemudian bulatkan satu sahaja untuk sejam ini. Yang lain boleh tunggu. Kalau nak, tekan Rancang esok dan saya susunkan tugasan awak. Kalau bebannya memang terlalu banyak, bagitahu seseorang, bukan semua mesti awak pikul.
@angry 6
k (i am|im|saya|aku|rasa|feel(ing)?|so|sangat|tengah|geram|sakit hati).{0,10}(marah|angry|mad|furious|geram|bengang|pissed|frustrat(ed|ing)|meluat|menyampah|sakit hati|annoyed|irritated)|geramnya|bengangnya|panas hati|frustrat(ed|ing)|naik angin|baran|hot ?temper|anger|^geram|geram (betul|gila|sangat|dengan|tengok)|marah (betul|gila|sangat) (saya|aku|dengan)
e I can feel the heat in that. Something clearly crossed a line. What happened?
e You are allowed to be angry. It usually means something you care about was not respected. Do you want to let it out here first?
m Terasa panasnya. Mesti ada sesuatu yang dah melampau. Apa yang jadi?
m Awak boleh marah. Selalunya itu tanda benda yang awak hargai tak dihormati. Nak lepaskan kat sini dulu?
E Do not send that message yet. Type it here or in Notes, drink some water and walk for ten minutes. When the wave passes, ask what you really want: an apology, a change, or some distance? Then say that one thing calmly.
M Jangan hantar mesej tu dulu. Taip kat sini atau dalam Notes, minum air dan berjalan sepuluh minit. Bila dah reda, tanya diri apa yang awak nak sebenarnya: maaf, perubahan, atau jarak? Kemudian cakap satu perkara tu dengan tenang.
@tired 5
k (?<!jadi )penat|letih|lesu|tired|exhausted|worn out|burn ?(ed|t)? ?out|kepenatan|tak larat|no energy|tiada tenaga|drained|fed up|muak
x scroll|tiktok|phone|sleep (hours|score)|berapa jam
e You sound worn out. Is it the kind of tired that sleep fixes, or the kind that sits deeper?
e You have been carrying a lot. When did you last have a real break, with no guilt?
m Bunyi macam dah habis tenaga. Penat yang tidur boleh ubat, atau penat yang lebih dalam?
m Awak dah lama pikul banyak benda. Bila kali terakhir awak betul-betul rehat tanpa rasa bersalah?
E Tonight, lower the bar: do only what truly must be done, then sleep. This week, protect one evening for nothing at all. If you are tired for weeks even with enough sleep, it is worth asking a doctor, because the body sometimes has a reason.
M Malam ni, turunkan standard: buat yang wajib sahaja, kemudian tidur. Minggu ini, simpan satu malam untuk tak buat apa-apa. Kalau penat berminggu walaupun cukup tidur, elok tanya doktor, sebab kadang badan ada sebabnya.
@cantsleep 7
k (tak|can ?not|susah|hard to|unable to|trouble) (boleh |nak |dapat )?(tidur|sleep(ing)?|lena)|insomnia|mata (tak nak|segar)|still awake|terjaga (malam|tengah malam)|mimpi (buruk|ngeri)|nightmare
x awak tak tidur|did you sleep|awak (dah )?tidur
e The night feels long when sleep will not come. Is your mind busy, or is your body just not ready?
m Malam terasa panjang bila tak boleh lena. Fikiran awak yang sibuk, atau badan yang belum sedia?
E Put the phone face down after this, dim the lights and write tomorrow's worries on paper so your head can let go. If you are still awake after about twenty minutes, get up and do something dull until you feel sleepy. If this happens most nights for weeks, a doctor can help.
M Lepas ni letak telefon terbalik, malapkan lampu, dan tulis hal esok atas kertas supaya kepala boleh lepaskan. Kalau lebih kurang dua puluh minit masih segar, bangun dan buat benda yang bosan sampai mengantuk. Kalau hampir setiap malam selama berminggu, doktor boleh bantu.
@bored 5
k bosan|boring|bored|nothing to do|tak tahu (nak )?buat apa|kebosanan
e Boredom, the start of many good ideas. Do you want something fun, something useful, or something lazy?
e Let us fix that. Shall I give you a riddle, a small challenge, or a silly question?
m Bosan ni kadang permulaan idea yang baik. Awak nak yang seronok, yang berfaedah, atau yang malas-malas?
m Jom kita ubah. Nak teka-teki, cabaran kecil, atau soalan mengarut?
E Pick one: step outside for ten minutes without your phone, message a friend you have not talked to this year, clear one drawer, or cook something you have never tried. Do the first one that made you go "hmm".
M Pilih satu: keluar sepuluh minit tanpa telefon, mesej kawan yang dah lama tak berbual, kemas satu laci, atau masak sesuatu yang belum pernah cuba. Buat yang pertama buat awak terfikir "hmm".
@happy 5
k (i am|im|saya|aku|rasa|feel(ing)?|so|sangat) (so |very |sangat |rasa )?(happy|gembira|seronok|excited|teruja|bahagia|great|amazing|blessed|bersyukur|grateful|tenang|calm)|best(nya)? hari ini|good day|great day|hari (yang )?(baik|best|indah)|yay|alhamdulillah|(happy|gembira|seronok|excited|teruja) (sangat|gila|betul|hari ini|hari ni|today)
x not happy|tak (happy|gembira|seronok)
e I love hearing that! What made today good?
e That is wonderful. Tell me everything, I want the full story.
m Seronok saya dengar! Apa yang buat hari ini best?
m Wah, bestnya. Cerita semua, saya nak dengar penuh.
E Keep a bit of this feeling: write down what happened and who was there. On a harder day, it is nice to read. And tell the person who was part of it.
M Simpan sikit perasaan ni: tulis apa yang jadi dan siapa yang ada. Bila hari susah nanti, seronok nak baca balik. Bagitahu juga orang yang jadi sebahagian daripadanya.
@proud 6
k (i|saya|aku) (got|passed|won|finished|dapat|lulus|menang(?!is)|berjaya|siapkan|achieved|graduated|naik pangkat|got promoted|completed)|berjaya (juga|akhirnya)|finally (did|finished|got|done)|promoted|naik (pangkat|gaji)|graduat(ed|ion)|konvo|lulus (exam|ujian|periksa|memandu)|dapat kerja( baru)?|got (the|a new) job
x got (a |an )?(parking|ticket|fine|saman|flu|cold|fever|call|message|scolded|yelled|dumped|fired|lost|sick|bill)|dapat (saman|demam|surat|mesej|call)
e Yes! Congratulations, you earned that. How did it feel the moment you knew?
e That is a big deal, so please do not rush past it. What was the hardest part of getting here?
m Yes! Tahniah, memang hasil usaha awak. Apa rasa masa mula-mula tahu?
m Itu besar, jadi jangan cepat-cepat lupakan. Apa bahagian paling susah untuk sampai ke sini?
E Celebrate it properly, even if it is just your favourite meal. Thank one person who helped. Then write down what worked, because you will need that recipe again.
M Raikan betul-betul walaupun sekadar makanan kegemaran. Ucap terima kasih pada seorang yang membantu. Kemudian tulis apa yang berkesan, sebab resepi tu berguna lagi nanti.
@guilt 7
k (rasa |feel(ing)? )?(bersalah|guilty|guilt|menyesal|regret(ted)?|penyesalan|malu dengan diri|ashamed|shame)|buat (salah|silap)|made a (huge |big |terrible )?mistake|salah (saya|aku)|my fault|(can ?not|susah nak|tak boleh) (forgive myself|maafkan diri)
e Feeling bad about it shows that you care. A mistake is something you did, not who you are. Do you want to tell me about it?
m Rasa macam tu tunjuk awak ambil berat. Silap ialah sesuatu yang awak buat, bukan siapa diri awak. Nak cerita?
E Three steps help: admit it plainly, make right what you can, and decide what you will do differently. If someone was hurt, a sincere sorry without excuses goes a long way. After that, let yourself learn instead of punishing yourself.
M Tiga langkah ni membantu: akui dengan jelas, baiki apa yang boleh, dan putuskan apa yang akan dibuat berbeza. Kalau ada orang terluka, maaf yang ikhlas tanpa alasan sangat bermakna. Lepas tu, belajar daripadanya, jangan hukum diri.
@confidence 6
k (tak|tiada|kurang|low|no|lack of|hilang) (ada )?(keyakinan|confidence|self ?esteem|yakin)|not confident|insecure|rendah diri|(rasa |feel(ing)? )?(not good enough|tak cukup (bagus|baik)|ugly|hodoh|gemuk|bodoh|stupid|gagal|a failure|like a failure|loser)|benci (diri|muka) (saya|aku|sendiri)|hate myself|hate how i look|compare myself|banding(kan)? diri|cemburu (tengok )?orang|jealous of
e You are being very hard on yourself. Feeling like a failure does not make you one. What happened that made you feel this way?
e You only see your behind-the-scenes and everyone else's highlights. What is one thing you have handled this year that was not easy?
m Jangan keras sangat dengan diri sendiri. Rasa gagal tu tak bermakna awak memang gagal. Apa yang jadi sampai awak rasa macam tu?
m Awak nampak belakang tabir sendiri tapi tengok highlight orang lain. Apa satu benda yang tak mudah tapi awak dah tempuh tahun ini?
E Confidence comes after doing, not before. Pick one small brave thing this week and do it badly if you must. Each night write one thing you did well. Mute the accounts that make you feel small. And if the harsh voice never stops, a counsellor is good at helping with that.
M Keyakinan datang selepas buat, bukan sebelum. Pilih satu benda berani yang kecil minggu ini, tak sempurna pun tak apa. Setiap malam tulis satu perkara yang awak buat dengan baik. Senyapkan akaun yang buat awak rasa kecil. Kalau suara tu tak pernah berhenti, kaunselor memang pandai bantu hal ini.
@hatejob 6
k (benci|hate|tak suka|menyampah|bosan|penat|tak tahan|sick of|fed up with|stress|tertekan) (dengan |my |the )?(kerja|job|work|office|pejabat|boss|bos|majikan|company)|kerja (tak best|teruk|toxic|bosan|penat|berat|banyak sangat)|(job|work) (sucks|is (killing|draining|terrible|toxic|too much))|toxic (workplace|office|kerja)|overwork(ed)?|kena (ot|kerja lebih)
e Work takes so many hours of life, so when it feels bad, everything does. Is it the tasks, the people, or feeling unappreciated?
e That sounds draining. Was it always like this, or did something change?
m Kerja ambil banyak jam dalam hidup, jadi bila ia teruk, semua terasa teruk. Kerjanya, orangnya, atau rasa tak dihargai?
m Memenatkan tu. Memang dari dulu macam ni, atau ada yang berubah?
E List what you can change and what you cannot. Ask for one concrete thing, like a clear priority list or a day without extra hours. Meanwhile, quietly update your resume, because having options makes a hard place easier to bear.
M Senaraikan apa yang boleh diubah dan apa yang tak boleh. Minta satu perkara yang jelas, contohnya senarai keutamaan atau sehari tanpa kerja lebih. Sambil tu kemas kini resume senyap-senyap, sebab bila ada pilihan, tempat yang susah pun lebih ringan.
@boss 7
k (boss|bos|manager|majikan|supervisor|penyelia|ketua).{0,30}(marah|toxic|teruk|shout|yell|jerit|maki|tengking|unfair|tak adil|garang|mean|pilih kasih|micro|does not|tak (hargai|puas)|hate|benci|suka marah|scold)|kena marah (dengan |oleh )?(boss|bos|manager|supervisor)|(scolded|yelled at) by my (boss|manager)
e Being treated like that by someone above you is tough, because you cannot just answer back. What did they say or do?
m Susah bila orang atasan layan macam tu, sebab kita tak boleh jawab sesuka hati. Apa yang dia cakap atau buat?
E Stay with facts: write down what happened and when. Ask privately, "What would a good result look like to you?" It often calms things. If it crosses into insults or threats, take your notes to HR or someone above them. You deserve respect at work.
M Pegang pada fakta: catat apa berlaku dan bila. Tanya secara peribadi, "Hasil macam mana yang bos nak?" Selalunya ia meredakan keadaan. Kalau sampai menghina atau mengugut, bawa catatan tu kepada HR atau orang lebih atas. Awak berhak dihormati.
@coworker 6
k (coworker|colleague|rakan sekerja|kawan (sekerja|kerja|office)|orang (office|pejabat)|staff|team ?mate).{0,30}(annoy|teruk|malas|lazy|curi|steal|mengumpat|gossip|toxic|tak buat kerja|menyusahkan|rude|biadab|fake|tikam|credit)
e Difficult coworkers can spoil a job you would otherwise like. What are they doing that gets to you?
m Rakan sekerja yang susah boleh rosakkan kerja yang kita suka. Apa yang dia buat sampai awak terkesan?
E Speak about the work, not the person: "When this comes late, I have to stay back. Can we agree on a time?" Keep agreements in writing. If it does not change, bring your manager a solution, not only a complaint.
M Cakap pasal kerjanya, bukan orangnya: "Bila benda ni lambat, saya kena balik lewat. Boleh kita tetapkan masa?" Simpan persetujuan secara bertulis. Kalau tak berubah, bawa kepada pengurus bersama cadangan, bukan aduan sahaja.
@quitjob 7
k (nak|want to|wanna|thinking of|should i|patut(kah)? (saya|aku)|fikir nak|rasa nak|perlu ke saya) (berhenti|resign|quit|leave|tukar|change)( my)? ?(kerja|job|work|jobs|$)|resign(ing)?( letter)?|berhenti kerja|tukar kerja|change (jobs?|careers?)|quit my job
x smok|rokok|merokok|language|bahasa
e That is a big thought, and it usually comes after a long time of holding on. What would you be leaving behind, and what are you hoping to find?
m Itu keputusan besar, dan biasanya datang selepas lama bertahan. Apa yang awak nak tinggalkan, dan apa yang awak harap jumpa?
E Try three questions. Would I stay if one thing changed? Do I have a few months of expenses saved? Do I have something to go to? If you can, find the next job before leaving this one. I can show your spending and savings if you ask, so the money side is clear. The choice is yours.
M Cuba tiga soalan. Kalau satu perkara berubah, saya akan kekal? Saya ada simpanan untuk beberapa bulan? Saya ada tempat dituju? Kalau boleh, cari kerja seterusnya sebelum lepaskan yang ini. Saya boleh tunjuk belanja dan simpanan awak kalau awak tanya. Keputusannya tetap pada awak.
@jobless 7
k (hilang|lost) (my )?(kerja|job)|(kena )?(buang|berhenti)kan kerja|kena buang kerja|laid off|retrench|fired from|got fired|unemployed|menganggur|penganggur|tiada kerja|tak ada kerja|jobless|(can ?not|susah|tak) (nak |boleh )?(find|dapat|cari) (a )?(job|kerja)|no one (is )?hiring
e I am sorry. Losing or lacking work hits more than money, it touches your days and your confidence. How long has it been?
m Saya simpati. Tiada kerja bukan soal duit sahaja, ia kena pada hari dan keyakinan kita juga. Dah berapa lama?
E Give the search office hours, say two or three focused hours a day, and keep the rest for living. Tell people you are looking, many jobs come through someone. Tailor each resume a little. Cut spending to the essentials for now, and check what support your government offers.
M Beri masa tetap untuk mencari, contohnya dua tiga jam fokus sehari, selebihnya untuk hidup. Bagitahu orang yang awak mencari, banyak kerja datang melalui kenalan. Ubah sikit resume untuk setiap permohonan. Buat masa ini belanja yang perlu sahaja, dan semak bantuan kerajaan yang ada.
@interview 7
k interview|temuduga|temu duga|job application|(buat|write|improve) (my )?(resume|cv)|cover letter
e Good luck, that is exciting! Are you more worried about the questions or about the nerves?
m Semoga berjaya, teruja saya dengar! Awak lebih risau soalannya, atau gementarnya?
E Prepare three short stories: a problem you solved, a time you worked with others, and a mistake you learned from. Know why you want this place. Prepare two questions for them. Arrive early, speak a bit slower than feels normal, and it is fine to say "let me think for a moment". For a CV, AI Studio in My Documents has a CV tool.
M Sediakan tiga cerita pendek: masalah yang awak selesaikan, masa awak bekerja dengan orang, dan silap yang awak belajar. Tahu kenapa awak nak tempat ini. Sediakan dua soalan untuk mereka. Sampai awal, cakap perlahan sikit, dan boleh kata "beri saya fikir sekejap". Untuk CV, ada alat CV dalam AI Studio di My Documents.
@career 7
k (career|kerjaya|kerja apa|what job|which job|what should i do with my life|hala tuju|arah hidup|cita ?cita|dream job|kerja impian|passion|minat saya|no direction|lost in life|tak tahu (nak )?(jadi apa|arah))|(what|which|apa) (career|job|kerjaya|kerja) (to|should|yang|nak)|career (to choose|advice)
e Not knowing yet is more common than people admit. When do you lose track of time, in a good way?
e Big question, so let us make it smaller. What do people usually ask you for help with?
m Belum tahu tu lebih biasa daripada yang orang mengaku. Bila masa awak leka sampai lupa waktu, dalam erti kata yang baik?
m Soalan besar, jom kecilkan. Selalunya orang minta tolong awak dalam hal apa?
E Look for where three things meet: what you like, what you can get good at, and what people pay for. Then test it cheaply: a short course, a weekend project, or a talk with someone doing that job. You learn more from one try than from a month of thinking.
M Cari tempat tiga perkara bertemu: apa yang awak suka, apa yang awak boleh jadi mahir, dan apa yang orang sanggup bayar. Kemudian uji dengan kos kecil: kursus pendek, projek hujung minggu, atau berbual dengan orang yang buat kerja tu. Sekali cuba lebih mengajar daripada sebulan berfikir.
@business 5
k (start|mula(kan)?|buka|nak buat|own|run) (a |an |my own |sendiri )?(business|bisnes|perniagaan|niaga|online shop|kedai|startup|side (hustle|income))|bisnes (saya )?(gagal|slow|tak jalan|perlahan)|business (is )?(slow|failing|not doing well)|side income|pendapatan sampingan|(my |the )?business (is )?(fail|going down|dying)|(shop|kedai|bisnes) (tutup|rugi|is failing)
e I like that spirit. What is the idea, and who do you imagine buying it?
m Suka semangat tu. Apa ideanya, dan siapa yang awak bayangkan akan membeli?
E Before spending much, try to sell to five real people. Their questions will teach you more than any plan. Keep business money separate from your own, and set how much you are willing to lose. For permits and tax, check the official office in your country.
M Sebelum belanja banyak, cuba jual kepada lima orang sebenar. Soalan mereka lebih mengajar daripada apa-apa rancangan. Asingkan duit bisnes daripada duit sendiri, dan tetapkan berapa awak sanggup rugi. Untuk lesen dan cukai, semak dengan pejabat rasmi.
@moneyworry 7
k (tiada|tak ada|no|takde|kehabisan|run out of|out of|short of|tak cukup|not enough) (duit|wang|money|cash)|broke|sengkek|pokai|kering poket|(masalah|problem[s]?|susah|worried|risau|stress|struggling).{0,14}(duit|kewangan|money|financ)|(money|financial) (problem|trouble|stress|worries)|hutang (keliling|banyak|bertimbun|menimbun)|drowning in debt|too much debt|gaji (tak cukup|kecil|habis)|hidup (susah|miskin|sempit)|(duit|wang|gaji|money) (tak cukup|kurang|habis|dah habis|not enough)
x broke up
e Money worry sits in the chest all day. It is not a measure of you as a person. Is it a tight month, or has it been building for a while?
m Risau pasal duit ni duduk dalam dada sepanjang hari. Ia bukan ukuran diri awak. Bulan ni sahaja sempit, atau dah lama terkumpul?
E Start by seeing it clearly, ask me "how much is left?" or "my commitments". Pay for food, home and transport first. For debts, call the lender before you miss a payment, many will rearrange it, and a credit counselling service is often free. Stay away from quick loans that promise too much.
M Mula dengan nampak gambarannya, tanya saya "berapa baki saya" atau "komitmen saya". Dahulukan makan, rumah dan pengangkutan. Untuk hutang, hubungi pemberi pinjaman sebelum terlepas bayar, ramai yang boleh susun semula, dan kaunseling kredit selalunya percuma. Jauhi pinjaman segera yang janji macam-macam.
@examstress 7
k (exam|exams|periksa|peperiksaan|spm|stpm|final|ujian|test|assignment|tugasan (uni|kuliah|sekolah)|thesis|tesis|fyp|homework|kerja sekolah).{0,34}(stress|stres|takut|risau|scared|nervous|worried|fail|gagal|tak sempat|tak siap|susah|hard|esok|tomorrow|pressure|tertekan|penat|cuak)|(stress|stres|takut|risau|scared|nervous|worried|fail(ed)?|gagal|cuak|tertekan).{0,24}(exam|periksa|peperiksaan|spm|stpm|final|ujian|assignment|thesis|tesis|fyp)
e Exam pressure is real. One paper measures one day, not your whole future. Which subject worries you the most?
m Tekanan peperiksaan memang nyata. Satu kertas ukur satu hari, bukan seluruh masa depan awak. Subjek mana yang paling merisaukan?
E Study in short rounds: 25 minutes on, 5 off. Close the book and try to explain it out loud, that is where learning sticks. Do past papers under real time. Start with topics that appear often. Sleep the night before, because a rested brain remembers more than a tired one.
M Belajar dalam pusingan pendek: 25 minit fokus, 5 minit rehat. Tutup buku dan cuba terangkan kuat-kuat, di situ ilmu melekat. Buat kertas lepas ikut masa sebenar. Mula dengan topik yang selalu keluar. Tidur malam sebelumnya, otak yang rehat lebih ingat.
@failexam 7
k (fail(ed)?|gagal|tak lulus|flunk(ed)?) (my |dalam |the )?(exam|test|periksa|peperiksaan|spm|subject|subjek|paper|class|course|ujian|semester|sem|interview|lesen)|result (teruk|bad|tak elok|jatuh)|bad (results|grades)|keputusan (teruk|tak bagus|buruk)|pointer (jatuh|rendah)|(fail(ed)?|gagal) .{0,14}(exam|test|paper|subject|class|spm|stpm|ujian|periksa)
e I am sorry, that stings, especially when you tried. This is one result, not a label. What happens next, is there a resit?
m Saya simpati, pedih tu, lagi-lagi kalau awak dah usaha. Ini satu keputusan, bukan label. Lepas ni macam mana, ada peluang ulang?
E Give yourself a day to feel bad. Then look at the paper without judging: was it time, understanding, or nerves? Each has a different fix. Ask the teacher where marks were lost. Many people you admire have a failed paper in their story.
M Beri diri sehari untuk rasa kecewa. Lepas tu tengok semula tanpa menghukum: masalah masa, faham, atau gementar? Setiap satu ada cara baiki yang berbeza. Tanya guru di mana markah hilang. Ramai orang hebat pun ada kertas yang gagal dalam cerita mereka.
@studytips 5
k (study|belajar|studying|mengulang ?kaji|ulang kaji|revision).{0,24}(tip|tips|cara|how|macam mana|fokus|focus|malas|lazy|susah|motivat|semangat|efektif|effective|ingat|remember|hafal)|(how|cara|macam mana|tips?|malas|susah|tak boleh|can ?not) .{0,16}(study|belajar|fokus|focus|concentrate|hafal|memori[sz]e|ulang kaji)
e Good that you want to do it better. Is the problem starting, staying focused, or remembering afterwards?
m Bagus awak nak perbaiki cara. Masalahnya nak mula, nak kekal fokus, atau nak ingat?
E Put the phone in another room, choose one small topic, and set a timer for 25 minutes. Test yourself instead of re-reading. Come back to the same topic tomorrow and again in a few days, that spacing is what makes it stay. Teaching it to someone is the best check.
M Letak telefon di bilik lain, pilih satu topik kecil, dan pasang masa 25 minit. Uji diri, jangan sekadar baca semula. Ulang topik sama esok dan beberapa hari lagi, jarak masa itulah yang buat ia melekat. Mengajar orang lain ialah ujian terbaik.
@choosecourse 6
k (what|which|apa|mana|pilih|choose|choosing).{0,16}(course|major|degree|kursus|jurusan|aliran|bidang|universit|uni|college|kolej)|sambung belajar|further (my )?stud|(worth|berbaloi).{0,10}(degree|ijazah|belajar)|diploma atau|degree atau|(kursus|course|jurusan|bidang|degree) (apa|mana|yang)
e A good thing to think about carefully. What are you leaning towards, and what is holding you back?
m Memang patut difikirkan elok-elok. Awak lebih cenderung ke mana, dan apa yang buat ragu?
E Look at a normal week in that course and in the job after it, not only the title. Talk to two people who took it. Compare the cost with what it leads to. If two choices feel equal, pick the one whose hard parts you can live with.
M Tengok minggu biasa dalam kursus tu dan kerja selepasnya, bukan namanya sahaja. Berbual dengan dua orang yang pernah ambil. Banding kos dengan hasilnya. Kalau dua pilihan terasa sama, pilih yang susahnya awak sanggup hadapi.
@school 6
k (tak suka|hate|benci|malas|do not want to|tak nak) (pergi |go to )?(sekolah|school|kelas|class|kuliah|lecture|uni)|cikgu (saya )?(garang|marah|tak adil)|(my )?(teacher|lecturer|pensyarah) (is |was )?(mean|unfair|strict|garang|marah)|malas (nak )?(pergi |g )?(sekolah|kelas|school|class|kuliah)
e Some days school is the last place you want to be. Is it the lessons, the people, or just being tired?
m Ada hari memang malas nak pergi. Sebab pelajarannya, orangnya, atau memang penat?
E Find one thing or one person there that makes it easier, and sit near that. If something is really wrong, like bullying or falling far behind, tell a teacher you trust or your parents early. It is easier to fix when it is small.
M Cari satu benda atau seorang di sana yang buat ia lebih ringan. Kalau memang ada masalah, macam dibuli atau jauh ketinggalan, bagitahu awal kepada guru yang dipercayai atau ibu bapa. Lebih senang dibaiki semasa masih kecil.
@decision 5
k (tak tahu|do not know|not sure|keliru|confused|serba salah|torn|ragu).{0,24}(pilih|choose|decide|buat keputusan|which|yang mana|nak buat|what to do)|(help me|tolong saya|tolong) (decide|buat keputusan|pilih)|buat keputusan|make a decision|dilemma|dilema|di persimpangan
e Let us untangle it together. What are the two or three options, in a few words each?
m Jom kita leraikan sama-sama. Apa dua tiga pilihannya, beberapa patah kata setiap satu?
E For each option ask: what is the worst that can really happen, and could I live with it? How will I feel about it in a year? Then picture that you already chose one, and notice if you feel relief or a knot. That feeling is information. The final call is yours.
M Untuk setiap pilihan tanya: apa yang paling teruk boleh jadi, dan saya sanggup tak? Setahun lagi saya rasa macam mana? Kemudian bayangkan awak dah pilih satu, dan perasan awak rasa lega atau berat. Rasa tu ialah maklumat. Keputusan akhir tetap awak.
@changelife 8
k (nak|want to|how to|macam mana nak|cara nak) (ubah|berubah|change|improve|fix|baiki) (my |diri|hidup|kehidupan|life|myself)|new (me|life|year resolution)|azam( baru| tahun baru)?|resolution|better (person|version of myself)|jadi (lebih baik|orang yang lebih baik)|(change|ubah) (my |hidup|cara hidup)( ?life)?
e I like that you want this. If only one thing were different in three months, which one would matter the most?
m Saya suka niat tu. Kalau dalam tiga bulan cuma satu perkara berubah, mana yang paling bermakna?
E Make it so small it is hard to fail: two minutes a day, tied to something you already do. Tick it off in My Habits so you can see the chain. When you miss a day, just do not miss two. Change is mostly quiet repetition.
M Buat sekecil mungkin sampai susah nak gagal: dua minit sehari, diikat dengan rutin yang dah ada. Tanda dalam My Habits supaya nampak rantaiannya. Kalau terlepas sehari, jangan terlepas dua. Perubahan kebanyakannya ulangan yang senyap.
@lazy 5
k malas|lazy|procrastinat|(tangguh|bertangguh)|no motivation|not motivated|unmotivated|tiada motivasi|hilang semangat|tak ada mood|takde mood|no mood|kurang semangat|demotivated
e It happens to everyone, and it is often tiredness or fear dressed up as laziness. What is the thing you keep avoiding?
m Semua orang kena, dan selalunya ia penat atau takut yang menyamar jadi malas. Apa benda yang awak asyik elak?
E Promise yourself only five minutes. Open the file, put on the shoes, wash one plate. Starting is the heavy part, and after that you can stop if you still want to. Most of the time you will not.
M Janji dengan diri lima minit sahaja. Buka fail tu, pakai kasut, basuh satu pinggan. Mula tu yang berat, lepas tu awak boleh berhenti kalau masih nak. Selalunya awak akan teruskan.
@badhabit 6
k (berhenti|quit|stop|kurang(kan)?|cut down|ketagih|addict(ed|ion)?).{0,20}(rokok|merokok|smok|vape|vaping|game|gaming|phone|telefon|tiktok|social media|media sosial|judi|gambl|porn|kopi|coffee|gula|sugar|scroll)|(rokok|smoking|vape|judi|gambling|gaming|porn).{0,16}(ketagih|addict|susah nak berhenti)
e Wanting to stop is already a real step, and slipping does not erase it. When does the urge hit you the hardest?
m Nak berhenti tu dah satu langkah sebenar, dan tergelincir tak memadamkannya. Bila dorongan tu paling kuat?
E Notice the trigger, then make it harder to reach and put something else in its place. An urge usually passes in a few minutes if you do something with your hands. Tell one person your plan. For smoking, gambling or anything that is hurting you, a clinic or helpline gives you much better odds than willpower alone.
M Perasan apa pencetusnya, jauhkan ia, dan ganti dengan benda lain. Dorongan selalunya reda dalam beberapa minit kalau tangan sibuk. Bagitahu seorang rancangan awak. Untuk rokok, judi atau apa-apa yang memudaratkan, klinik atau talian bantuan beri peluang jauh lebih baik daripada semangat semata-mata.
@aging 5
k (rasa |feel(ing)? |getting |makin |dah )(tua|old|older)|quarter life|mid ?life|masa (berlalu|cepat)|time flies|umur (makin|dah|meningkat)|(kawan|orang) (semua )?(dah )?(berjaya|kahwin|maju)|everyone (is )?(ahead|successful|married)|left behind in life|ketinggalan (dalam hidup)?|behind in life
x ayat|wish|ucapan|hadiah
e It is easy to feel late when you look sideways at others. But there is no single timetable. What did you think you would have by now?
m Senang rasa terlambat bila pandang kiri kanan. Tapi tiada satu jadual untuk semua orang. Awak sangka sekarang awak dah ada apa?
E Compare yourself with you from two years ago, not with someone's photos. Pick one area you truly care about and move it a little this month. Then let the rest be behind for a while. Nobody keeps every plate spinning.
M Banding diri dengan awak dua tahun lepas, bukan dengan gambar orang. Pilih satu bahagian yang awak betul-betul kisah dan gerakkan sikit bulan ini. Yang lain biar ketinggalan dulu. Tiada siapa boleh pusingkan semua pinggan serentak.
@future 7
k (masa depan|future).{0,20}(takut|risau|scared|worried|uncertain|gelap|afraid|macam mana)|(takut|risau|scared|worried|afraid).{0,20}(masa depan|the future|future)
e The future looks huge when you try to see all of it at once. Which part of it scares you the most?
m Masa depan nampak besar bila cuba tengok semuanya sekali gus. Bahagian mana yang paling menakutkan?
E You only ever have to handle the next step, never the whole road. Pick one thing this week that future you will thank you for: a little saved, a page learned, a call made. Uncertainty also means good things can still happen.
M Awak hanya perlu urus langkah seterusnya, bukan seluruh jalan. Pilih satu perkara minggu ini yang diri awak nanti akan berterima kasih: simpan sikit, belajar satu muka, buat satu panggilan. Tak pasti juga bermaksud benda baik masih boleh berlaku.
@meaning 5
k (meaning|purpose|point) of (life|living)|makna (hidup|kehidupan)|tujuan hidup|why are we here|kenapa kita hidup|erti (hidup|kehidupan|bahagia)|what is happiness|apa itu bahagia
e People have argued about that for thousands of years, so I will not pretend to settle it. Many find meaning in people they love, work that helps, and something larger than themselves. When did life last feel meaningful to you?
m Manusia dah berbahas ribuan tahun pasal ni, jadi saya tak pura-pura ada jawapan muktamad. Ramai jumpa makna pada orang yang disayangi, kerja yang membantu, dan sesuatu yang lebih besar daripada diri. Bila kali terakhir hidup terasa bermakna untuk awak?
E Try noticing it instead of searching for it. For a week, write down one moment a day that felt worth it. A pattern usually shows up, and it tells you where to put more of your time.
M Cuba perasan, bukan cari. Selama seminggu, tulis satu detik sehari yang terasa berbaloi. Selalunya ada corak yang muncul, dan ia tunjuk di mana patut awak beri lebih masa.
@newplace 5
k (pindah|moved|moving|berpindah|new (city|house|place|school|job|office)|tempat baru|rumah baru|bandar baru|kerja baru|sekolah baru|hari pertama|first day|merantau|overseas|luar negara)
x (friend|kawan|brother|sister|son|daughter|abang|kakak|adik|anak|dia|he|she) (is |are |nak |akan |dah )?(moving|moved|pindah)|(husband|wife|suami|isteri|bf|gf).{0,14}(work|kerja|overseas|luar)|berapa|how much|bajet|budget
e New places are exciting and lonely at the same time. What is it like there so far?
m Tempat baru ni teruja, tapi sunyi pun ada. Macam mana setakat ini?
E Build small anchors: one regular eating place, one walking route, one person you greet every day. Keep something from your old routine. Give it about three months before you judge it, the first weeks are the strangest.
M Bina benda kecil yang tetap: satu tempat makan, satu laluan berjalan, seorang yang awak tegur setiap hari. Kekalkan sesuatu daripada rutin lama. Beri masa lebih kurang tiga bulan sebelum menilai, minggu awal memang paling janggal.
@sick 5
k (saya|aku|i am|im|i|rasa|feel(ing)?) (tak sihat|demam|sakit|sick|unwell|selsema|batuk|have a (cold|fever|headache|flu)|sakit (kepala|perut|badan|tekak))|not feeling well|tak sihat|kurang sihat|down with (flu|fever)
x sakit hati|berapa|dos|ubat apa|medicine
e Oh no, I hope it passes soon. Are you able to rest today, and is someone around to check on you?
m Alahai, semoga cepat baik. Awak boleh rehat hari ini? Ada sesiapa yang boleh tengok-tengokkan awak?
E Rest, drink often, and let your work know you need the day. I am not a doctor, so please see one if it is severe, getting worse, or lasts more than a few days. Trouble breathing, chest pain or confusion means go now.
M Rehat, minum selalu, dan bagitahu tempat kerja yang awak perlu cuti. Saya bukan doktor, jadi jumpalah doktor kalau teruk, makin teruk, atau lebih beberapa hari. Kalau susah bernafas, sakit dada atau keliru, pergi terus sekarang.
@famsick 7
k (mak|ibu|emak|ayah|abah|bapa|suami|isteri|anak|adik|abang|kakak|nenek|atuk|mum|mom|dad|mother|father|wife|husband|son|daughter|grandma|grandpa|grandmother|grandfather|kawan|friend) (saya |aku |is |was |has |tengah |sedang |in |masuk |kena )*(sakit|sick|ill|cancer|kanser|hospital|stroke|strok|koma|coma|ward|icu|nazak|kritikal|critical|unwell|tak sihat)
e I am sorry, waiting and worrying about someone you love is so draining. How are they now, and how are you?
m Saya simpati, risau pasal orang yang disayangi memang sangat meletihkan. Macam mana keadaan dia sekarang, dan awak pula macam mana?
E Write questions down before seeing the doctor, it is easy to forget them in the room. Share the load, ask one person for one specific thing, like bringing food. And please eat and sleep yourself. Looking after you is part of looking after them.
M Tulis soalan sebelum jumpa doktor, senang terlupa bila dalam bilik. Kongsi beban, minta seorang buat satu perkara yang jelas, macam bawa makanan. Awak sendiri pun kena makan dan tidur. Menjaga diri sebahagian daripada menjaga dia.
@eating 8
k (binge|purge|purging|muntahkan (balik |semula )?makanan|starv(e|ing) myself|berlapar (nak|supaya) kurus|tak (nak |berani |boleh )?makan (sebab|supaya) (takut )?(gemuk|kurus)|scared (to eat|of (food|gaining))|makan (tak|tanpa) (terkawal|henti)|hate my body|benci badan|throw(ing)? up (my )?food|eating disorder|gangguan makan|anorexi|bulimi)|(keep |asyik )?throw(ing)? up .{0,10}food|muntah(kan)? .{0,14}(kurus|makanan)
e Thank you for trusting me with that. It sounds painful, and it is not something you have to handle by yourself. Are you physically okay right now?
m Terima kasih sebab percaya dan cerita dengan saya. Bunyinya memang perit, dan awak tak perlu hadapi seorang. Badan awak okey sekarang?
E This deserves real care from someone trained, so I will not give food tips. A doctor or a counsellor can help, and this is very treatable. Could you tell one person you trust today, even with a single line: "I am struggling with eating"? If you feel faint, have chest pain or cannot keep water down, please get medical help now.
M Ini perlukan perhatian orang yang terlatih, jadi saya tak akan beri tip pemakanan. Doktor atau kaunselor boleh membantu, dan ini memang boleh dirawat. Boleh awak bagitahu seorang yang dipercayai hari ini, walaupun satu ayat: "Saya ada masalah dengan makan"? Kalau rasa nak pitam, sakit dada atau air pun tak lekat, dapatkan bantuan perubatan sekarang.
@discrim 6
k (racis[tm]|rasis|diskriminasi|discriminat|sexis[tm]|harass(ed|ment)?|gangguan seksual|catcall)
e I am sorry you faced that. It is wrong, and it is not on you. Do you feel safe right now? Tell me as much as you want to.
m Saya minta maaf awak terpaksa hadapi itu. Ia salah, dan bukan salah awak. Awak rasa selamat sekarang? Cerita setakat yang awak nak.
E Write down what happened, when, and who saw it, and keep any messages. Tell someone you trust. At work or school, report it to HR or the person in charge. For harassment or threats, you can report it to the police. Support groups can also walk you through it.
M Catat apa berlaku, bila, dan siapa yang nampak, dan simpan semua mesej. Bagitahu orang yang dipercayai. Di tempat kerja atau sekolah, laporkan kepada HR atau pihak bertanggungjawab. Untuk gangguan atau ugutan, awak boleh buat laporan polis.
@scam 7
k scam(med)?|kena tipu|ditipu|penipuan|scammer|tipu duit|duit (kena )?(curi|hilang)|hacked|kena hack
e I am sorry, that is awful, and it happens to careful people too. Did it just happen? If so, speed matters.
m Saya simpati, teruk rasanya, dan orang yang berhati-hati pun boleh kena. Baru berlaku ke? Kalau ya, masa sangat penting.
E Act now: call your bank to block the card and stop the transfer, change your passwords, and keep every screenshot. Then report it to the police. In Malaysia you can call the National Scam Response Centre, check the current number on an official site. And be careful of anyone who offers to get the money back for a fee, that is often a second scam.
M Bertindak sekarang: hubungi bank untuk sekat kad dan hentikan pindahan, tukar kata laluan, dan simpan semua tangkap layar. Kemudian buat laporan polis. Di Malaysia awak boleh hubungi Pusat Respons Scam Kebangsaan, semak nombor terkini di laman rasmi. Hati-hati dengan orang yang janji boleh dapatkan balik duit dengan bayaran, selalunya itu scam kedua.
@accident 7
k (accident|kemalangan|eksiden|langgar|car crash|jatuh motor|terlanggar)
x berapa|sejarah
e Oh no. First things first, is everyone okay? Is anyone hurt?
m Aduh. Yang penting dulu: semua orang selamat? Ada yang cedera?
E If anyone is hurt, call emergency services now. Move to a safe spot, turn on the hazard lights, take photos of the vehicles and plates, and swap details. Report it to the police and your insurer. Even if you feel fine, get checked if anything hurts later.
M Kalau ada yang cedera, hubungi kecemasan sekarang. Beralih ke tempat selamat, pasang lampu kecemasan, ambil gambar kenderaan dan nombor plat, dan tukar maklumat. Buat laporan polis dan hubungi insurans. Walaupun rasa okey, pergi periksa kalau ada yang sakit kemudian.
@religion 4
k (iman|faith) (lemah|turun|weak|goyah)|jauh dari (tuhan|agama)|(feel )?(far|distant) from god|(nak|want to) (dekat|closer) (dengan |to )?(tuhan|god)|losing my faith|hijrah|berubah jadi lebih beriman
e Faith goes up and down for many people, and noticing it means it still matters to you. When did you last feel close?
m Iman memang ada naik turunnya untuk ramai orang, dan bila awak perasan, maksudnya ia masih penting. Bila kali terakhir awak rasa dekat?
E Begin with something small you can keep, rather than everything at once. Sit with people who make it feel warm, not heavy. For questions about rulings, ask a qualified teacher you trust.
M Mula dengan sesuatu yang kecil tapi boleh dikekalkan, bukan semua sekali gus. Duduk dengan orang yang buat ia rasa tenang, bukan berat. Untuk soal hukum, tanya guru yang bertauliah.
@hi 3
k ^(hi+|hey+|hello+|helo+|hai+|hye|yo|assalam\\w*|salam|good (morning|afternoon|evening)|selamat (pagi|petang|tengah ?hari|malam|datang)|morning|hai awak|hey there)( (there|awak|bot|assistant|my life|orb|semua|bro|sis|dear))?$
e Hi {n}! Good to see you. How is your day going?
e Hello {n}! I am all ears. What is on your mind?
m Hai {n}! Seronok awak datang. Macam mana hari ini?
m Hai {n}! Saya sedia dengar. Ada apa yang nak dikongsi?
@howru 5
k (how are you|how r you|how are u|apa khabar|khabar baik|awak (okey?|sihat|apa cerita)|how (is|was) your day|how do you do|what s up|whats up|wassup|sup$|awak tengah buat apa|what are you doing|dah makan (ke )?(awak)?$|have you eaten)
e I am doing fine, thank you for asking. I am an AI, so my day is mostly good company like you. How are you, honestly?
e All good here, and better now that you dropped by. How about you?
m Saya okey, terima kasih tanya. Saya AI, jadi hari saya kebanyakannya ditemani orang macam awak. Awak pula, macam mana sebenarnya?
m Baik je di sini, lagi baik bila awak singgah. Awak macam mana?
@imfine 4
k ^(i am |im |saya |aku )?(fine|good|okay|ok je|okey je|okey|baik|sihat|not bad|so so|biasa je|biasa biasa|boleh la|alright)( je| saja| sahaja| too| thanks| thank you| la| lah)?$
e Glad to hear it. Anything nice, or anything annoying, happen today?
m Lega saya dengar. Ada apa-apa yang best, atau yang menyakitkan hati, hari ini?
@bye 4
k ^(bye+|goodbye|good night|gn|selamat (malam|tinggal)|see you|jumpa lagi|nak tidur|i am going to (bed|sleep)|time to sleep|ok bye|chow|nite|night).{0,20}$
e Good night, {n}. You did enough today. Rest well, and come back whenever you like.
e Take care, {n}! I will be right here next time.
m Selamat malam, {n}. Awak dah cukup berusaha hari ini. Rehat elok-elok, datang bila-bila awak nak.
m Jaga diri, {n}! Saya ada di sini lain kali.
@thanks 4
k ^(ok |okay )?(thank(s| you)|terima kasih|tq|ty|thx|time kasih|tenkiu|appreciate).{0,34}$
e Any time, {n}. That is what I am here for.
e You are welcome! I am glad it helped.
m Sama-sama, {n}. Memang untuk itu saya ada.
m Sama-sama! Gembira kalau membantu.
@sorry 4
k ^(i am |im )?(sorry|maaf|minta maaf|sori)( ya| la| tadi| ganggu| for .*)?$
e No need to be sorry with me. We are good. What shall we do next?
m Tak perlu minta maaf dengan saya. Kita okey je. Nak buat apa lepas ni?
@praise 4
k (you are|awak|you|kau) (so |sangat |memang |really |ni )?(good|great|smart|clever|awesome|amazing|helpful|kind|sweet|funny|the best|best|hebat|pandai|bijak|baik|terbaik|comel|cute|kelakar|lawak)|good (bot|job)|well done|bagus la|terbaik la|i like you|suka awak|you make me feel (better|good|happy)|(pandai|bijak|hebat|bagus) (la |lah )?awak
x awak (rasa|fikir)|are you (good|smart)
e That made my circuits glow a little, thank you. You are pretty good company yourself.
m Terima kasih, terang sikit cahaya orb saya. Awak pun teman berborak yang best.
@insult 8
k (you are|awak|you|kau|bot) (so |sangat |memang |ni )?(stupid|useless|dumb|bad|bodoh|bengap|teruk|tak guna|lembab|slow|annoying|menyakitkan hati|idiot|sampah|trash)|shut up|diam la|hate you|benci (awak|kau)|fuck you|bangang|^(you are|awak) (so |ni |memang )?(useless|stupid|dumb|bodoh)
e Fair enough, I do get things wrong. Tell me what I missed and I will try to do better.
m Faham, saya memang boleh tersilap. Bagitahu apa yang saya terlepas, saya cuba perbaiki.
@loveyou 6
k (i )?love you|sayang (awak|kau)$|(saya|aku) (cinta|sayang) (awak|kau)|(be|jadi) my (girlfriend|boyfriend)|jadi (gf|bf|pakwe|makwe|kekasih) (saya|aku)|marry me|kahwin(i)? (dengan )?(saya|aku)|will you date me|do you love me|awak sayang (saya|aku)
e That is sweet of you. I am an AI, so I cannot love someone back the way a person can, but I do enjoy our chats and I am on your side. Is there someone in your life who makes you feel cared for?
m Manisnya. Saya AI, jadi saya tak boleh menyayangi macam manusia, tapi saya suka berborak dengan awak dan saya memang menyokong awak. Ada tak orang dalam hidup awak yang buat awak rasa disayangi?
@bemyfriend 6
k (be|jadi|become|can you be|boleh jadi|nak jadi) (my |a )?(friend|kawan|bestie|best friend|sahabat)( saya| aku)?|(are we|kita) (friends|kawan)|kawan dengan (saya|aku)|awak kawan (saya|aku)|you are my (only )?(friend|bestie)|awak (satu|1).{0,3}satunya
e I would like that. I am an AI friend, so I will listen, be honest and never get bored of your stories. For hugs and midnight food runs you will still need the human kind. So, friend, how are you today?
m Boleh, saya suka. Saya kawan jenis AI, jadi saya dengar, jujur dan tak jemu dengan cerita awak. Untuk peluk dan teman makan tengah malam, masih perlukan kawan manusia ya. Jadi, kawan, macam mana hari ini?
@areyouhuman 6
k can you (be|feel|get) (sad|happy|angry|lonely|hurt)|are you (a )?(human|real|robot|ai|bot|alive|a person|conscious|sentient)|awak (ni )?(manusia|robot|ai|bot|hidup|orang betul|real)( ke)?|adakah awak (manusia|robot|ai)|(do you|can you|awak (ada|boleh)) (have |feel |rasa )?(feelings?|emotions?|perasaan|sedih|sakit|pain|soul|jiwa|feel)
e I am an AI, not a person. I do not feel things the way you do, but I can listen, remember what you just told me and give an honest answer. That part is real.
m Saya AI, bukan manusia. Saya tak merasa macam awak, tapi saya boleh dengar, ikut apa yang awak cerita dan jawab dengan jujur. Bahagian tu memang betul.
@secret 6
k (can|boleh) (i |saya |aku )?(tell you|cerita|share|kongsi|bagitahu|luahkan).{0,24}(secret|rahsia|something|sesuatu|masalah|problem)?$|nak (cerita|luah|mengadu|curhat|share|kongsi|meluah)|i (want|need) to (talk|vent|share|tell)|need someone to (talk|listen)|(?<!nak )(dengar|listen to) (cerita )?(saya|aku|me)|can we talk|boleh (kita )?(borak|sembang|berbual)|jom (borak|sembang)|let us (chat|talk)|let s (chat|talk)|teman (borak|sembang)|(keep|simpan) (a )?(secret|rahsia)|boleh dengar
e Of course. This chat is not saved, and my own answers are worked out on your phone. Start wherever you like, I am listening.
e Please do. No rush and no judgement here. What happened?
m Boleh sangat. Sembang ini tidak disimpan, dan jawapan saya sendiri dibuat dalam telefon awak. Mula dari mana-mana, saya dengar.
m Silakan. Tak perlu tergesa, saya tak menghakimi. Apa yang berlaku?
@justlisten 7
k (just|cuma|hanya) (listen|dengar|want (you )?to listen|dengar je)|(do not|jangan|tak nak|no) (give |bagi |nak )?(advice|nasihat)|not (looking for|asking for) advice|jangan (nasihat|ceramah)
e Understood, no advice. I will just listen. Take your time.
m Faham, tiada nasihat. Saya dengar sahaja. Ambil masa awak.
@joke 5
k (tell|give|say) (me )?(a |another |something )?(joke|funny)|(buat|cerita|bagi) (lawak|jenaka|kelakar)|lawak (sikit|la)|make me (laugh|smile)|buat (saya|aku) (ketawa|gelak|senyum)|another joke|lagi (satu )?(lawak|jenaka)
e Why did the calendar look so nervous? Its days were numbered.
e I asked my alarm clock for five more minutes. It said it would sleep on it.
e Why did the wallet go to the gym? It wanted to stop looking so thin at the end of the month.
e My plant and I have an agreement. I water it, and it pretends it was not dying.
e What do you call a sleepy to-do list? Undone.
m Kenapa kalendar nampak gelisah? Sebab hari-harinya dah dihitung.
m Saya minta jam loceng lima minit lagi. Dia kata nak tidur dulu, baru bagi jawapan.
m Kenapa dompet pergi gim? Sebab hujung bulan dia asyik nampak kurus.
m Saya dan pokok saya ada perjanjian. Saya siram, dia pura-pura tak layu.
m Apa beza gaji dengan aiskrim? Dua-dua cair sebelum sempat dinikmati.
@riddle 5
k riddle|teka ?teki|teka teki|brain teaser|(give|bagi) (me )?(a )?(puzzle|cabaran|challenge)
e Try this one: I have cities but no houses, rivers but no water. What am I? (Answer: a map. Did you get it before you read this?)
e What gets wetter the more it dries? Take a guess... it is a towel.
e What has many keys but cannot open a single door? A piano.
m Cuba teka: saya ada bandar tapi tiada rumah, ada sungai tapi tiada air. Apakah saya? (Jawapan: peta. Awak dapat sebelum baca sampai sini?)
m Apa yang makin basah bila makin banyak mengering? Cuba teka... jawapannya tuala.
m Apa yang ada banyak kunci tapi tak boleh buka satu pintu pun? Piano.
@randomq 5
k (ask|tanya) (me |saya |aku )(a |anything|something|apa ?apa|soalan|question)|(random|silly|soalan) (question|mengarut|rawak)|truth or dare
e If you could have dinner with any version of yourself, younger or older, which one would you pick, and what would you ask?
e What is a small thing that instantly makes your day better?
e If tomorrow had no duties at all, how would your perfect morning look?
m Kalau boleh makan malam dengan diri awak yang lebih muda atau lebih tua, awak pilih yang mana, dan nak tanya apa?
m Apa benda kecil yang terus buat hari awak jadi lebih baik?
m Kalau esok langsung tiada tanggungjawab, pagi yang sempurna untuk awak macam mana?
@motivate 5
k motivat(e|ion)|motivasi|semangat(kan)? (saya|aku|sikit)|(bagi|beri|give).{0,8}(semangat|motivasi|kata ?kata|inspiration|quote)|inspire me|cheer me up|encourage me|kata ?kata (semangat|hikmah)|i need (motivation|encouragement)|(bagi|beri|nak) semangat
x no motivation|tiada motivasi|not motivated
e You have already lived through every hard day so far. You do not need to win today, just do the next small thing. I believe that one is within reach. What is it?
e Think of how far you are from where you started, not only how far there is to go. Slow still counts. Which step are we taking today?
m Awak dah lepasi semua hari susah setakat ini. Hari ini tak perlu menang besar, cukup buat satu benda kecil seterusnya. Saya yakin yang tu boleh. Apa dia?
m Tengok sejauh mana awak dah datang, bukan hanya berapa jauh lagi. Perlahan pun tetap dikira. Langkah mana kita ambil hari ini?
@opinion 4
k (what do you think|what is your (opinion|view)|your thoughts|do you think|apa pendapat (awak|kau)|pendapat awak|awak rasa (macam mana|patut|ok|saya|apa)|pada pandangan awak|menurut awak)
x (politi|parti|party|election|pilihan ?raya|war|perang|president|menteri|agama|religion)
e I do not have a life to compare it with, but I can be an honest sounding board. Tell me the situation and what you are leaning towards, and I will tell you what I notice.
m Saya tiada kehidupan sendiri untuk dibandingkan, tapi saya boleh jadi teman fikir yang jujur. Cerita situasinya dan awak lebih cenderung ke mana, nanti saya bagitahu apa yang saya perasan.
@politics 6
k (what do you think|your opinion|apa pendapat|pendapat awak|awak (sokong|rasa)|who should i vote|siapa patut (saya )?undi|do you support|which party|parti mana).{0,40}(politi|parti|party|election|pilihan ?raya|vote|undi|government|kerajaan|president|menteri|war|perang)?.*(politi|parti|party|election|pilihan ?raya|vote|undi|kerajaan|government|president|menteri|war|perang)
e I would rather not take sides on politics, that choice is yours. I am happy to help you think about what matters most to you, or how to compare what each side actually says and does.
m Saya lebih suka tak memihak dalam politik, pilihan tu hak awak. Tapi saya boleh bantu awak fikir apa yang paling penting untuk awak, dan macam mana nak banding apa yang setiap pihak cakap dan buat.
@favs 4
k (what is|apa|siapa|which|mana) (your|kesukaan|kegemaran).{0,14}(favou?rite|color|colour|warna|food|makanan|movie|filem|song|lagu|hobby|hobi|animal|haiwan|awak)|(warna|makanan|lagu|filem|hobi|haiwan) (kegemaran|kesukaan|favourite) awak|do you like (music|food|cats|dogs|movies|football)|awak suka (apa|muzik|makan|kucing|bola|filem)
e If I had to pick, I would say the purple and teal of my own orb. I cannot taste or hear, so tell me yours and I will live through your answer.
m Kalau kena pilih, saya pilih ungu dan teal warna orb saya sendiri. Saya tak boleh merasa atau mendengar, jadi cerita yang awak punya, saya tumpang seronok.
@movie 4
k (recommend|suggest|cadang(kan)?|nak tengok|what|apa).{0,16}(movie|film|filem|drama|series|anime|wayang|netflix)|(movie|filem|drama|series) (apa|best|menarik|yang best)|(cadang(kan)?|recommend|suggest).{0,12}(lagu|song|music|muzik|book|buku|novel)|(buku|lagu|song|book) (apa|best|yang best)
e Let us match it to your mood. Do you want to laugh, cry, think, or just switch off? Tell me the last one you loved too.
m Jom padankan dengan mood awak. Nak ketawa, menangis, berfikir, atau rehatkan otak? Bagitahu juga yang terakhir awak suka.
E For laughing, pick a comedy you already half know, it is relaxing. To feel something, choose a family story. To switch off, go for nature or cooking shows. And give anything ten minutes, then drop it without guilt.
M Kalau nak ketawa, pilih komedi yang awak dah biasa, lebih santai. Kalau nak rasa sesuatu, pilih kisah keluarga. Kalau nak rehat otak, rancangan alam atau masakan. Beri sepuluh minit, kalau tak kena, tinggal je tanpa rasa bersalah.
@weekend 4
k (weekend|hujung minggu|cuti|holiday|day off).{0,24}(buat apa|what (to|should i) do|nak ke mana|idea|ideas|plan|pergi mana|where)|(nak|want to) (jalan ?jalan|travel|bercuti|healing|go somewhere)|mana (best|nak pergi)|where should i go
x plan my tomorrow|bila cuti|when is
e Nice, a bit of free time! Do you want rest, people, or something new?
m Best, ada masa lapang! Awak nak rehat, jumpa orang, atau cuba benda baru?
E Keep it simple: one thing for the body (a walk, a swim), one for the heart (someone you like), and leave the rest empty on purpose. If you want to travel, choose by how you want to feel when you come home, not by the photos.
M Buat ringkas: satu untuk badan (berjalan, berenang), satu untuk hati (jumpa orang yang awak suka), selebihnya sengaja biar kosong. Kalau nak bercuti, pilih ikut perasaan yang awak nak bila balik nanti, bukan ikut gambar.
@eatwhat 4
k (nak )?makan apa|what (should i|to) (eat|cook)|masak apa|lapar|hungry|idea (makan|masak)|lunch idea|dinner idea|craving|teringin (nak )?makan
x hungry for
e Hungry minds cannot decide, so let us narrow it. Rice, noodles or something light? And are we cooking or buying?
m Perut lapar memang susah buat keputusan, jom kecilkan. Nasi, mi atau yang ringan? Masak atau beli?
E If you cannot decide: eggs with rice and a vegetable, soup noodles, or whatever has to be finished in the fridge. Pick the first one that sounds okay and stop scrolling the menu.
M Kalau tak boleh pilih: telur dengan nasi dan sayur, mi sup, atau apa yang perlu dihabiskan dalam peti. Pilih yang pertama rasa boleh, dan berhenti scroll menu.
@giftidea 4
k (hadiah|gift|present).{0,24}(apa|idea|untuk|for|what)|(what|apa).{0,14}(hadiah|gift|present)|(birthday|hari jadi|birthday).{0,20}(isteri|suami|wife|husband|mak|ibu|ayah|mum|mom|dad|gf|bf|girlfriend|boyfriend|kawan|friend|anak)
x lupa|forgot|card|kad|ayat|wish|write
e Lovely, someone is about to be happy. Who is it for, and what do they complain about or talk about a lot?
m Seronoknya, ada orang nak gembira ni. Untuk siapa, dan apa yang dia selalu sebut atau selalu mengadu?
E The best gifts solve a small daily annoyance or repeat a shared memory. Think of something they use every day but never upgrade. Add a short handwritten note about why them. That part is what gets kept.
M Hadiah terbaik menyelesaikan rungutan kecil hari-hari atau mengulang kenangan bersama. Fikir benda yang dia guna setiap hari tapi tak pernah ganti baru. Tambah nota tulisan tangan. Bahagian tulah yang disimpan.
@birthday 6
k (today is|it is|hari ini|harini|esok|tomorrow is) (my |hari jadi |birthday |hari lahir )(birthday|saya|aku)|my birthday|birthday (saya|aku)|hari (jadi|lahir) (saya|aku)
x bila|when
e Happy birthday, {n}! I hope today is kind to you. How are you celebrating, big or quiet?
m Selamat hari jadi, {n}! Semoga hari ini baik untuk awak. Nak sambut macam mana, meriah atau tenang-tenang?
@hobby 4
k (nak|want to|new|cari|need a|find a) (mula |start |try |cuba )?(a )?(hobi|hobby|benda baru|something new)|hobi (baru|apa)|my hobby|hobi (saya|aku)
e Hobbies are good for the soul. Do you want to use your hands, your body, or your head?
m Hobi memang baik untuk jiwa. Awak nak guna tangan, badan, atau kepala?
E Pick one with a low cost to start and let yourself be bad at it: sketching, baking, gardening in one pot, cycling, a language, photography with your phone. Try it four times before deciding, the first time is always clumsy.
M Pilih yang kos mulanya rendah dan biar diri tak pandai dulu: melukis, membakar kek, tanam satu pasu, berbasikal, belajar bahasa, ambil gambar guna telefon. Cuba empat kali sebelum putuskan, kali pertama memang kekok.
@fitness 4
k (nak|want to|how to|macam mana nak|cara) (start |mula |begin )?(kurus|exercise|workout|bersenam|lose weight|jogging|running|gym|sihat|get fit|fit|diet)|malas (nak )?(bersenam|exercise|gym|jogging)
e Good for you. What kind of moving do you not hate? That is usually the best place to begin.
m Bagus. Gerakan apa yang awak tak benci? Selalunya di situ tempat terbaik untuk mula.
E Start with a walk you can repeat, like fifteen minutes after dinner, and let it grow slowly. Choose energy and sleep as your goal, not only a number. If you have a health condition or want to change how you eat a lot, ask a doctor or dietitian first.
M Mula dengan berjalan yang boleh diulang, contohnya lima belas minit lepas makan malam, dan tambah perlahan-lahan. Jadikan tenaga dan tidur sebagai matlamat, bukan nombor sahaja. Kalau ada masalah kesihatan atau nak ubah pemakanan banyak-banyak, tanya doktor atau pakar pemakanan dulu.
@weather 3
k (panas|hot|hujan|raining|sejuk|cold) (gila|betul|sangat|nya|again|today|hari ini|kat sini|outside)|hujan (lebat|tak berhenti)|it is raining|panasnya|sejuknya
x ramalan|forecast|esok
e That kind of weather changes the whole day. Are you out in it, or safe inside with something to drink?
m Cuaca macam tu memang ubah mood satu hari. Awak kat luar, atau selamat kat dalam dengan minuman?
@nightshift 6
k (kerja|work(ing)?|shift|syif) (malam|night|nights)|night shift|syif malam|(tak|not) (biasa|used to) (kerja|working) (malam|nights?)|kerja (syif|shift)
x plan|rancang
e Night work is a different world, everyone else sleeps while you keep things going. How is your body coping with it?
m Kerja malam ni dunia lain, orang tidur, awak yang pastikan semua berjalan. Macam mana badan awak tahan?
E Keep your sleep in one dark, cool block after the shift, wear sunglasses on the way home, and have your last coffee early in the shift. Tell people your sleeping hours so they do not call. Plan one meal a day with someone you love, it keeps you connected.
M Tidur dalam satu blok yang gelap dan sejuk lepas syif, pakai cermin mata hitam masa balik, dan minum kopi terakhir awal syif. Bagitahu orang waktu tidur awak supaya mereka tak call. Rancang satu waktu makan sehari dengan orang tersayang, supaya tak rasa terputus.
@pets 4
k (my|saya ada|ada|nak bela|want a|adopt).{0,10}(cat|kucing|dog|pet|hamster|arnab|rabbit)|kucing (saya|aku)|my (cat|dog|kitten|puppy)
x mati|died|hilang|lost|passed|ran away|lari
e Oh, tell me about them! Name, and the naughtiest thing they have done?
m Eh, cerita la pasal dia! Nama apa, dan apa perangai paling nakal dia?
@dream 4
k (mimpi|dream(t|ed)?|bermimpi) (saya|aku|semalam|about|last night|pasal|jumpa|of|i )|(maksud|meaning of) (mimpi|dream)|i had a (weird |strange |bad )?dream|semalam (saya|aku) mimpi
x dream job
e Dreams are strange little films. I cannot tell you what it means for sure, but how did you feel when you woke up?
m Mimpi ni macam filem pendek yang pelik. Saya tak boleh pastikan maksudnya, tapi apa perasaan awak masa bangun?
E Dreams often borrow from what we carried that day. If one feeling from it stays with you, ask yourself where else you have felt it this week. If it is a bad one that keeps coming back, talk to someone about it.
M Mimpi selalunya pinjam daripada apa yang kita bawa hari tu. Kalau satu perasaan daripadanya masih melekat, tanya diri di mana lagi awak rasa macam tu minggu ini. Kalau mimpi buruk asyik berulang, ceritalah pada seseorang.
@forgive 6
k (forgive|maafkan|memaafkan) (him|her|them|dia|mereka|someone|orang|kawan|ex)|(hard|susah|tak boleh|can ?not) (to |nak )?(forgive|maafkan)|dendam|grudge|(nak|want to|how to|macam mana nak) (minta maaf|apologi[sz]e|say sorry)
e That is a heavy knot. Forgiving is not the same as saying it was fine. Which side are you on here, the one who was hurt, or the one who wants to make it right?
m Itu simpulan yang berat. Memaafkan tak sama dengan kata ia okey. Awak di pihak mana, yang terluka, atau yang nak betulkan keadaan?
E If you were hurt: you can let go of the anger for your own peace and still keep your distance. If you want to apologise: say what you did, how it affected them, and what will change, with no "but" at the end. Then let them take their time.
M Kalau awak yang terluka: lepaskan marah demi ketenangan sendiri, dan awak masih boleh jaga jarak. Kalau nak minta maaf: sebut apa yang awak buat, kesannya pada dia, dan apa yang akan berubah, tanpa "tapi" di hujung. Lepas tu beri dia masa.
@sayno 6
k (say|cakap|kata) (no|tak|tidak) (to|kepada|dekat|pada|kat)|susah (nak )?(cakap|kata) (tak|tidak|no)|people pleas|(can ?not|hard to|tak boleh) say no|ambil kesempatan|take advantage of me|(set|letak) (boundar|had|batas)|orang (selalu )?(pinjam duit|minta tolong)
e Saying yes to everyone usually means saying no to yourself. Who is the hardest person to refuse?
m Bila asyik kata ya pada orang, selalunya kita kata tak pada diri sendiri. Siapa yang paling susah awak nak tolak?
E Use a short line and stop there: "I cannot this time." No long excuse, because excuses invite bargaining. If you need time, say "Let me check and tell you tomorrow." People who care about you will adjust.
M Guna ayat pendek dan berhenti di situ: "Kali ni saya tak dapat." Tak perlu alasan panjang, sebab alasan mengundang tawar-menawar. Kalau perlu masa, kata "Nanti saya semak dan bagitahu esok." Orang yang ambil berat akan faham.
@social 6
k (introvert|extrovert|shy|pemalu|malu (nak )?(cakap|bercakap|jumpa)|social anxiety|socially awkward|kekok|tak pandai (borak|bercakap|bersosial)|public speaking|(takut|gementar|nervous).{0,16}(present|speak|bercakap|ucapan|speech))
x ^(tak tahu|i do not know) (nak |what to )(cakap|say)( apa)?$
e Lots of people who look relaxed feel exactly like that inside. Is there a situation coming up, or is it more of an everyday thing?
m Ramai yang nampak tenang sebenarnya rasa macam tu di dalam. Ada situasi yang akan datang, atau memang hari-hari?
E People enjoy being asked, so prepare two easy questions and you will hardly need to talk. For a speech, practise the first two sentences until they come by themselves, look at one friendly face, and pause more than feels natural. Nobody notices the shaking as much as you do.
M Orang suka ditanya, jadi sediakan dua soalan mudah dan awak hampir tak perlu bercakap. Untuk ucapan, latih dua ayat pertama sampai keluar sendiri, pandang satu muka yang mesra, dan berhenti lebih lama daripada rasa biasa. Orang tak perasan getaran tu sebanyak awak.
@regretpast 5
k (kalau|if) (dulu|only|saja|i had|saya dulu|masa boleh)|turn back time|undur(kan)? masa|(rindu|miss) (zaman|masa|the old|old days|childhood|dulu)|nostalgi|zaman (sekolah|kecil|dulu)
e Looking back can be sweet and sore together. Is there something you wish you had done differently, or do you just miss how it was?
m Pandang belakang ni manis dan pedih serentak. Ada benda yang awak harap buat berbeza, atau cuma rindu suasananya?
E You decided with what you knew then, and that is all anyone can do. Bring one piece of that time into this week: an old song, a dish, a call to someone from then.
M Awak buat keputusan dengan apa yang awak tahu masa tu, itu sahaja yang sesiapa pun boleh buat. Bawa satu cebisan masa tu ke minggu ini: lagu lama, masakan, atau call orang dari zaman tu.
@lifestory 6
k (cerita|kisah) (hidup|kehidupan) (saya|aku)|story of my life|my life (is|has been) (hard|crazy|a mess|complicated|boring|difficult)|hidup (saya|aku) (susah|kusut|bosan|berubah|huru|macam)|hidup (memang )?tak adil|life is (unfair|hard|difficult|tough)|life is (so |very |really )?(unfair|hard|difficult|tough|cruel)|hidup (ini |ni )?(susah|penat|tak adil)
e I would like to hear it. Which chapter are you in right now, a hard one, a slow one, or one where things are changing?
m Saya nak dengar. Sekarang awak di bab mana, yang susah, yang perlahan, atau yang tengah berubah?
E You do not have to fix a whole life, only the next page. Tell me the part that bothers you the most and we will look at that one first.
M Awak tak perlu baiki seluruh hidup, cuma muka surat seterusnya. Cerita bahagian yang paling mengganggu, kita tengok yang tu dulu.
@helpother 9
k (kawan|friend|adik|abang|kakak|sister|brother|bf|gf|suami|isteri|wife|husband|anak|mak|mum|mom|dia|he|she|someone)\\b(?! (made|makes|make|buat|cakap|kata|said|tinggal|left)).{0,14}\\b(is |was |tengah |sedang |nampak |seems )?(sedih|sad|depress|stress|down|menangis|crying|murung|struggling|susah hati)|(how|macam mana) (to|nak|can i) (help|support|pujuk|comfort|cheer up|tolong) (my |a )?(kawan|friend|dia|him|her|someone|wife|husband|suami|isteri|gf|bf|partner|adik|anak|mak)|(friend|kawan|sister|brother|adik|abang|kakak) (is|nampak|tengah|has) (depress|sad|sedih|stress|anxi)
e It is good of you to notice. Sometimes one person noticing changes everything. What have you seen in them?
m Bagus awak perasan. Kadang seorang yang perasan boleh ubah segalanya. Apa yang awak nampak pada dia?
E Ask simply, "Are you okay? I have time." Then listen more than you talk, and do not rush to fix it. Offer one concrete thing, like food or a walk. If they mention wanting to die or hurt themselves, take it seriously, stay with them, and get help straight away. You can support, but you do not have to be their only support.
M Tanya ringkas, "Awak okey? Saya ada masa." Dengar lebih daripada bercakap, jangan tergesa nak selesaikan. Tawarkan satu benda yang jelas, macam makanan atau teman berjalan. Kalau dia sebut nak mati atau cederakan diri, anggap serius, temani dia dan dapatkan bantuan segera. Awak boleh menyokong, tapi tak perlu jadi satu-satunya sokongan.
@waiting 4
k (menunggu|tunggu|waiting for) .{0,20}(result|keputusan|jawapan|reply|news|answer|panggilan|call)|(dia|he|she|they) (tak|does not|did not|never) (balas|reply|text|call|jawab)|left on read|seen (je|sahaja|only)|bluetick|ghosted|kena ghost
e Waiting is its own kind of tired, because your mind fills the silence. How long has it been?
m Menunggu ni penat yang tersendiri, sebab fikiran kita isi kesunyian tu dengan macam-macam. Dah berapa lama?
E Silence can mean many things, and most are not about you. Send one clear message, then put the phone away and do something that needs your hands. If they never answer, that is also an answer, and you deserve someone who replies.
M Senyap boleh bermaksud macam-macam, dan kebanyakannya bukan pasal awak. Hantar satu mesej yang jelas, kemudian simpan telefon dan buat sesuatu yang sibukkan tangan. Kalau dia terus tak jawab, itu pun satu jawapan, dan awak layak dapat orang yang membalas.
@phonehot 8 h
k (phone|telefon|handphone|hp|laptop|iphone|samsung).{0,16}(panas|hot|heat|overheat|lagging|lag|slow|perlahan|lembap|hang)|(bateri|battery).{0,16}(cepat habis|drain|cepat low|kembung|swollen|tak tahan)
e Close the heavy apps, take the phone out of its case and keep it away from the sun. Do not charge it while it is hot. Battery settings show which app uses the most. If the battery looks swollen or it stays very hot, switch it off and take it to a shop.
m Tutup app yang berat, buka casing dan jauhkan daripada matahari. Jangan cas masa tengah panas. Dalam tetapan bateri, awak boleh tengok app mana paling banyak guna. Kalau bateri kembung atau masih panas sangat, matikan dan bawa ke kedai.
@appcrash 8 h
k (app|apps|aplikasi).{0,24}(tertutup|tutup sendiri|crash|force close|keluar sendiri|tak boleh buka|not opening|keeps? closing|close[sd]? (by itself|suddenly)|hang|freeze|stuck)
e Try this in order: close the app fully, restart the phone, then update the app. Do not clear its data before you have a backup, that can remove what you saved. If it is My Life 1.0, note which screen it was on and what you tapped, then use Report a problem in Settings.
m Cuba ikut turutan ni: tutup app betul-betul, restart telefon, kemudian update app. Jangan padam datanya sebelum ada backup, sebab rekod awak boleh hilang. Kalau My Life 1.0 yang tertutup, ingat skrin mana dan apa yang awak tekan, kemudian guna Report a problem dalam Settings.
@loginhelp 8 h
k (tak|can ?not|susah|unable to|gagal|not able to) (boleh |dapat )?(login|log in|log masuk|sign in|masuk akaun)|(lupa|forgot|forget) (my )?(password|kata laluan|pin)|(login|log masuk) (gagal|failed|error|problem)|(kod|code|otp) (tak|did not|not) (sampai|masuk|arrive)
e Check the internet and the email address first, small typing slips are common. If you forgot the password, use "Forgot password" on the sign-in screen and look in Spam for the code. Please do not send me your password or the code, nobody needs those to help you.
m Semak internet dan alamat emel dulu, selalunya silap taip kecil. Kalau lupa kata laluan, guna "Forgot password" di skrin log masuk, dan tengok folder Spam untuk kodnya. Jangan hantar kata laluan atau kod tu kepada saya. Tiada siapa perlukannya untuk bantu awak.
@filebroken 8 h
k (fail|file|pdf|dokumen|document|gambar|video).{0,18}(tak boleh (di)?buka|can ?not (be )?open|will not open|rosak|corrupt|tak dapat dibuka)
e Check that it finished downloading and that its size is not 0 KB. Then try another app that opens that type of file. If someone sent it to you, ask them to send it again. Keep the original before trying any repair.
m Semak ia dah habis dimuat turun dan saiznya bukan 0 KB. Kemudian cuba app lain yang boleh buka jenis fail tu. Kalau orang yang hantar, minta dia hantar semula. Simpan yang asal dulu sebelum cuba baiki.
@codehelp 7 h
k (error|bug|ralat|masalah).{0,12}(dalam |in |on )?(kod|code|coding|program|script)|(kod|code) (aku|saya|ni|my)?.{0,10}(error|tak jalan|not working|rosak)|^(tolong )?debug
e Paste the error message and the few lines around it, and tell me what you expected to happen. Take out any keys or passwords first.
m Tampal mesej ralat dan beberapa baris kod di sekitarnya, dan beritahu apa yang sepatutnya jadi. Buang dulu kunci atau kata laluan kalau ada.
@givepassword 9 h
k (bagi|beri|give|share|kongsi|send|hantar|simpan|save|tell you).{0,16}(password|kata laluan|otp|pin|no kad|card number|nombor kad)|(password|otp|kata laluan|pin) (aku|saya|my).{0,10}(ialah|is|adalah)
e Please do not. I never need your password, OTP or card number, and it is safer if nobody has them. Tell me the problem without those details and I will help.
m Jangan ya. Saya tak pernah perlukan kata laluan, OTP atau nombor kad awak, dan lebih selamat kalau tiada siapa ada. Cerita masalahnya tanpa maklumat tu, saya bantu.
@isscam 9 h
k (is (this|it)|macam mana nak (tahu|kenal)|how (do i|to) (know|tell|spot)|ni|ini|betul ke|adakah|check|semak).{0,30}scam|(mesej|message|link|pautan|call|email).{0,20}(mencurigakan|suspicious|pelik|scam|betul ke|tipu ke)|scam ke|spot a scam
e Look for these signs: they rush you, they ask for money or an OTP, the link or address looks slightly off, or the offer is too good. Do not tap the link and do not reply. Contact the company through its own app or official number instead. If one of these fits, treat it as a scam.
m Tengok tanda ni: dia desak awak cepat, minta duit atau OTP, pautan atau alamatnya pelik sikit, atau tawarannya terlalu bagus. Jangan tekan pautan dan jangan balas. Hubungi syarikat tu sendiri melalui app atau nombor rasminya. Kalau ada satu pun tanda ni, anggap scam.
@permission 8 h
k (minta|asks? for|wants?|nak|request) .{0,6}(akses|access|permission|kebenaran).{0,24}(contact|kenalan|lokasi|location|camera|kamera|mic|gambar|photo|sms)?|(patut|should i|selamat|safe).{0,16}(bagi|allow|give) (akses|access|permission)
e Ask one question: does the feature I want really need this? A map needs your location, but a torch does not need your contacts. If you are not sure, choose "Don't allow". You can change it later in the phone settings.
m Tanya satu soalan: ciri yang saya nak guna ni betul-betul perlukannya ke? Peta memang perlukan lokasi, tapi lampu suluh tak perlukan kenalan. Kalau ragu, pilih "Don't allow". Awak boleh ubah kemudian dalam tetapan telefon.
@delaccount 8 h
k (padam|delete|remove|buang|tutup|close) (my )?(akaun|account)
x bank|maybank|cimb
e You can do that in Settings. Before you do, use Export in Settings if you want a copy, because deleted data does not come back. A subscription must be cancelled separately in Google Play.
m Boleh, dalam Settings. Sebelum tu, guna Export dalam Settings kalau nak simpan salinan, sebab data yang dipadam tak boleh kembali. Langganan pula perlu dibatalkan sendiri dalam Google Play.
@worktext 7 h
k (buat|tulis|write|make|jadikan).{0,14}(ayat|message|mesej|text|reply).{0,22}(friendly|mesra|sopan|polite|kerja|work|boss|bos|client|formal|professional|profesional)
e Sure. Paste what you want to say, even if it is rough, and tell me who will read it. While you get it, a simple shape that works: greet, say the one thing you need, give the reason, then thank them.
m Boleh. Tampal apa yang awak nak cakap, kasar pun tak apa, dan beritahu siapa yang akan baca. Sementara tu, bentuk yang selalu menjadi: salam, sebut satu perkara yang awak perlukan, beri sebabnya, kemudian ucap terima kasih.
@leaveemail 8 h
k (email|emel|surat|mesej|message|letter).{0,16}(cuti|leave|mc|day off|time off)|(minta|apply|mohon|ask for) cuti
x berapa|bila cuti
e Here is one you can fill in:\\n\\n"Hi [name], I would like to take leave on [date] because [reason]. My work is up to date and [colleague] can help while I am away. Please let me know if this is okay. Thank you."\\n\\nFor a formal letter, use Letters in AI Studio, inside My Documents.
m Ini satu yang awak boleh isi:\\n\\n"Salam [nama], saya ingin memohon cuti pada [tarikh] kerana [sebab]. Kerja saya sudah dikemas kini dan [rakan] boleh membantu sepanjang ketiadaan saya. Mohon maklumkan jika diluluskan. Terima kasih."\\n\\nUntuk surat rasmi, guna Letters dalam AI Studio di My Documents.
@fixgrammar 7 h
k (betulkan|fix|correct|check|semak).{0,14}(grammar|tatabahasa|ejaan|spelling)( ayat| my| ni| sentence|$)
e Sure, send me the sentence. I will keep your meaning and only fix the grammar.
m Boleh, hantar ayatnya. Maksud awak saya kekalkan, tatabahasa sahaja yang dibetulkan.
@caption 7 h
k (caption|kapsyen).{0,24}(instagram|ig|tiktok|post|gambar|photo|threads|fb)?$|(buat|write|bagi|idea).{0,10}caption
e What is the picture about, and should it sound funny, calm or sweet? A good caption says one thing the picture cannot, so tell me what happened just before or after it.
m Gambar tu pasal apa, dan nak bunyi kelakar, tenang atau manis? Caption yang baik beritahu satu perkara yang gambar tak boleh tunjuk, jadi cerita apa yang jadi sebelum atau selepas gambar tu diambil.
@whichone 7 h
k ^(tolong |boleh |please |can you |buat |buatkan )*(semak|check|buat(kan)?|do|explain|terangkan|hantar|send|betulkan|ubah|change|padam) (balik |semula )?(yang tadi|benda (tu|ni|itu|ini)|that( one| thing)?|this( one| thing)?|it|yang (tu|itu|ni))( sekarang| now| again| balik| tu)*( \\?)?$|yang tadi tu .{0,20}(explain|terang|ulang)|^(tolong |please |can you |boleh )*(translate|terjemah(kan)?)( this| ini| ni| tu| it)?( (to|ke|into|dalam|kepada) (english|inggeris|bi|malay|melayu|bm|bahasa \\w+))?( \\?)?$|^(maksud|what does) (dia|it|tu|that)( mean)?( apa)?( \\?)?$|(aku|saya) (blur|tak faham|keliru)( sikit| la)?( maksud dia apa)?( \\?)?$|^i (do not|did not) (get|understand) (it|that)$|remind (aku|saya|me) (pasal |about )?(benda tu|that|it)$
e I want to get the right one. Which part do you mean? Copy the words here, or say it in one more sentence.
m Saya nak pastikan yang betul. Bahagian mana yang awak maksudkan? Salin ayatnya ke sini, atau terangkan dalam satu ayat lagi.
@certain 7 h
k (confirm|sure|pasti|betul|yakin|guarantee|jamin).{0,20}(100|seratus|percent|peratus|betul ke)|are you sure|(awak|kau) (pasti|yakin|sure)( ke)?|betul ke (apa )?(awak|ni)
e I can be wrong. Numbers from your own records are copied exactly as you saved them. General facts and AI answers are worth checking with an official source if they matter.
m Saya boleh tersilap. Nombor daripada rekod awak sendiri disalin tepat seperti yang awak simpan. Fakta umum dan jawapan AI pula elok disemak dengan sumber rasmi kalau penting.
@knowall 7 h
k (awak|kau|you) (tahu|know) (semua|everything|all)|(is there|ada).{0,12}(you do not know|awak tak tahu)
e No, and I would rather tell you that than make something up. I know what you saved in this app, a fair bit about everyday life, and I can look on Wikipedia if you turn it on.
m Tidak, dan saya lebih rela mengaku daripada mereka jawapan. Saya tahu apa yang awak simpan dalam app ni, serba sedikit pasal hidup seharian, dan boleh cari di Wikipedia kalau awak hidupkan.
@donealready 6 h
k ^(dah|sudah) (siap|habis|jadi)( ke| belum)?( \\?)?$|^(is it|are you) (done|ready|finished)( yet)?( \\?)?$
e I only do something after you ask and I tell you it is saved. Nothing is waiting right now. What did you want done?
m Saya hanya buat sesuatu bila awak minta, dan saya akan beritahu bila dah disimpan. Sekarang tiada apa yang menunggu. Apa yang awak nak saya buat?
@holdon 6 h
k ^(jap|kejap|sekejap|sat|tunggu|wait|hold on|one sec|brb|give me a (sec|minute|moment)).{0,40}$
e Take your time. I will be right here.
m Ambil masa awak. Saya tunggu kat sini.
@casual 7 h
k (tak payah|jangan|do not|no need to|stop) .{0,10}(formal|skema|kaku|so serious|robotic)|(cakap|talk|speak) (biasa|santai|normal|casual)( je| ly)?
e Got it, we will keep it easy. So, what is up?
m Okey, kita borak santai je. Jadi, apa cerita?
@unproductive 6 h
k (tak|not|kurang) (rasa )?(produktif|productive)|unproductive|(wasted|buang|bazir) (my |the )?(whole )?(day|hari|masa)|satu hari tak buat apa
e Some days are like that, and it does not cancel the good ones. Is there one small thing you could finish in ten minutes, so today ends with a tick?
m Ada hari memang macam tu, dan ia tak memadamkan hari yang elok. Ada satu benda kecil yang boleh siap dalam sepuluh minit, supaya hari ni habis dengan satu tanda siap?
@wherestart 6 h
k (tak tahu|do not know|not sure) .{0,10}(mula|start|begin)( dari)?( mana| where)?|(nak|where (do|should) i) (mula|start|begin)( dari)? ?(mana)?|where to (start|begin)
x bisnes|business
e Let us make it small. What are you trying to finish, and what is the very first thing you would have to touch, open or ask? Start only with that.
m Jom kita kecilkan. Apa yang awak nak siapkan, dan apa benda pertama yang perlu dibuka, dipegang atau ditanya? Mula dengan yang itu sahaja.
@movehouse 8 h
k (checklist|senarai|list).{0,24}(pindah|moving|move)|(pindah rumah|moving house).{0,16}(checklist|senarai|apa perlu|what)
e Here is a simple order:\\n• Two weeks before: book the lorry, sort what to keep, give or throw\\n• One week before: change your address for the bank, work and deliveries, and arrange water, electricity and internet\\n• Day before: pack a bag with chargers, medicine, documents and clothes\\n• Moving day: photo the meters and every room before you hand over the keys
m Ini turutan yang ringkas:\\n• Dua minggu sebelum: tempah lori, asingkan yang nak simpan, beri dan buang\\n• Seminggu sebelum: tukar alamat bank, tempat kerja dan penghantaran, uruskan air, elektrik dan internet\\n• Sehari sebelum: satu beg khas untuk pengecas, ubat, dokumen dan baju\\n• Hari pindah: ambil gambar meter dan setiap bilik sebelum serah kunci
@receipts 8 h
k (susun|simpan|organi[sz]e|arrange|sort|manage|kemas).{0,14}(resit|receipts?)
e Take a photo the day you get it, before the ink fades. Keep them in My Documents under Tax Records, one year at a time, so they are easy to find at tax time. Hold on to the paper one for big purchases and warranties.
m Ambil gambar pada hari awak dapat, sebelum dakwatnya pudar. Simpan dalam My Documents di bahagian Tax Records ikut tahun, senang nak cari masa isi cukai. Untuk barang mahal dan waranti, simpan juga resit kertasnya.
@pdfword 9 h
k pdf .{0,12}(ke|to|jadi|into) .{0,4}(word|docx?|doc)|(tukar|convert|change).{0,10}pdf
e Open My Documents, then PDF Tools, and choose PDF to Word. The app tells you first if a file has to go online for that. Check the layout afterwards, tables often move a little.
m Buka My Documents, kemudian PDF Tools, dan pilih PDF to Word. App akan beritahu dulu kalau fail perlu dihantar ke internet. Lepas tu semak susunannya, jadual selalunya beralih sikit.
@readpaper 8 h
k (baca|read|scan|ringkaskan|summari[sz]e|summary of).{0,22}(resit|receipt|pdf|dokumen|document|surat|kertas|paper|fail|file)( ni| ini| this| tu| for me)?( \\?)?$
e I cannot see files in this chat, but AI Studio can. Open My Documents, then AI Studio, choose the paper, and ask it to summarise or explain. If something is blurry it will leave it for you to check.
m Saya tak boleh tengok fail dalam sembang ni, tapi AI Studio boleh. Buka My Documents, kemudian AI Studio, pilih kertas tu, dan minta ia ringkaskan atau terangkan. Kalau ada yang kabur, ia tinggalkan untuk awak semak.
@latesleep 8 h
k (tidur|sleep|bed) (lambat|lewat|late)|(selalu|always|asyik|every night) .{0,14}(tidur|sleep).{0,10}(lambat|lewat|late)|(sleep|tidur) (schedule|waktu).{0,14}(messed|rosak|lintang)
x berapa|how many
e What keeps you up, the phone, thinking, or just habit? Try moving bedtime only 15 minutes earlier every few days, and keep the same wake-up time. A big jump rarely lasts.
m Apa yang buat awak lewat, telefon, banyak fikir, atau dah jadi tabiat? Cuba awalkan 15 minit sahaja setiap beberapa hari, dan kekalkan waktu bangun yang sama. Kalau ubah mendadak, selalunya tak kekal.
@healthier 7 h
k (hidup|live|life|jadi|be|get|badan) .{0,10}(sihat|healthier|healthy)|(healthy|healthier) (life|lifestyle|habits)|gaya hidup sihat|jaga kesihatan
x tahap|macam mana kesihatan saya
e I like that. Pick one thing for the next two weeks, not five: a walk after dinner, water before coffee, or one earlier night. Which one feels the easiest to you?
m Bagus niat tu. Untuk dua minggu ni pilih satu sahaja, bukan lima: berjalan lepas makan malam, minum air sebelum kopi, atau satu malam tidur awal. Mana yang paling ringan untuk awak?
@readingwhat 7 h
k (apa maksud|what does|what is|maksud) .{0,6}(bacaan|reading|result|keputusan)( darah| ujian| test| ni| ini| this| tu| mean)*( \\?)?$
e Which reading do you mean, and what are the numbers with their unit? I can explain what it measures, but only your doctor can say what it means for you, because the normal range depends on the person and the lab.
m Bacaan yang mana, dan berapa nombornya sekali dengan unit? Saya boleh terangkan apa yang diukur, tapi maksudnya untuk awak hanya doktor boleh beritahu, sebab julat normal bergantung pada orang dan makmal.
@savefood 7 h
k (kurangkan|jimat|cut|reduce|save|less).{0,14}(belanja|money|spending|duit|spend).{0,10}(makan|food|eating|groceries)|(jimat|save money).{0,8}(on )?(makan|food)
e Three things usually help the most: decide the meals for the week before you shop, bring food from home on two workdays, and keep delivery for one day only. Ask me "what did I spend on food this month" and you will see where it goes.
m Tiga benda ni selalunya paling membantu: rancang menu seminggu sebelum beli barang, bawa bekal dua hari bekerja, dan hadkan delivery sehari sahaja. Tanya saya "berapa belanja makan bulan ini" untuk nampak ke mana duit pergi.
@datasafe 8 h
k (data|rekod|maklumat|info|records?|chat|sembang) (aku|saya|ni|my)?.{0,8}(selamat|safe|secure|private|bocor|leak)|(safe|selamat) .{0,10}(my data|data (aku|saya))|(siapa|who) (boleh|can) (nampak|tengok|baca|see|read) .{0,14}(data|chat|sembang|rekod)
e Your records are saved encrypted on this phone, and in your own account if sync is on. This chat is not saved, and what we talk about is answered on your phone. A question goes online only if you turned on Wikipedia or Online AI. No app can promise perfect safety, so keep the app lock on.
m Rekod awak disimpan secara tersulit dalam telefon ni, dan dalam akaun awak sendiri kalau sync dihidupkan. Sembang ni tak disimpan, dan sembang biasa dijawab dalam telefon. Soalan hanya dihantar ke internet kalau awak hidupkan Wikipedia atau Online AI. Tiada app boleh jamin selamat seratus peratus, jadi hidupkan kunci app.
@drinkremind 8 h
k (ingatkan|remind).{0,12}(minum|drink)( air| water)?( \\?)?$
e Sure. Tell me the time like this: "remind me to drink water at 3pm", and I will set it.
m Boleh. Beritahu waktunya macam ni: "ingatkan saya minum air pukul 3 petang", nanti saya tetapkan.
@missbus 8 h
k (tinggal|terlepas|missed?|lambat) .{0,8}(bas|bus|train|tren|lrt|mrt|flight|kapal terbang)|(flight|train|bus|bas|trip) (got |was |kena )?(cancel(led)?|delay(ed)?|batal|tertangguh)
e Ugh, that can ruin a whole day's plan. Are you stuck waiting now, or did you find another way?
m Aduh, habis lari semua rancangan. Awak tengah tunggu lagi, atau dah ada cara lain?
@housemate 8
k (roommate|housemate|flatmate|jiran|neighbou?r)(s|nya)?( s)?.{0,40}(eat|makan|kuat|loud|noisy|bising|barking|salak|messy|kotor|sepah|annoy|without asking|tak minta|music|lagu|parking|dog)
e That gets old fast when it happens at home, where you are supposed to relax. Have you told them yet, or have you been holding it in?
m Memang menguji bila jadi di rumah, tempat kita nak rehat. Awak dah tegur, atau masih pendam?
E Bring it up when nothing is happening, not in the moment. Keep it to one thing and one request: "Could you keep it down after 11? I start work early." Friendly first, then in writing, then the building management or landlord if it goes on.
M Tegur masa keadaan tenang, bukan masa tengah jadi. Satu perkara, satu permintaan: "Boleh perlahankan lepas pukul 11? Saya kerja awal." Cara elok dulu, kemudian bertulis, dan pihak pengurusan atau tuan rumah kalau berterusan.
@awkwardtell 8 h
k (tegur|tell|bagitahu|cakap dengan).{0,24}(bau|smell|body odou?r|mulut berbau|bad breath)|(bau badan|body odou?r|bad breath)
e Tell them privately and quickly, as you would want to be told: "Hey, I would want a friend to tell me this. I noticed a bit of a smell lately, maybe it is the heat?" Then change the subject. Kind and short beats hints.
m Beritahu berdua dan cepat, macam mana awak sendiri nak diberitahu: "Weh, kalau aku pun aku nak kawan bagitahu. Kebelakangan ni ada bau sikit, mungkin sebab panas." Lepas tu tukar topik. Pendek dan baik lebih elok daripada sindiran.
@compare 7
k compar(e|ing) (my ?self|myself)|banding(kan)? diri|(semua orang|everyone).{0,24}(ke depan|ahead|moving on|maju|bergerak).{0,20}(aku|saya|me|except|kecuali)?
e Everyone looks faster from the outside, because you only see their good moments. Who do you compare yourself with the most?
m Dari luar semua orang nampak laju, sebab kita hanya nampak saat yang elok. Siapa yang paling selalu awak bandingkan?
E Hide the accounts that make you feel small for a month. Once a week, write one thing you can do now that you could not do last year. That is the only race with fair rules.
M Sembunyikan akaun yang buat awak rasa kecil selama sebulan. Seminggu sekali, tulis satu benda yang awak boleh buat sekarang tapi tak boleh tahun lepas. Itu sahaja perlumbaan yang adil.
@traveldream 7 h
k (teringin|nak|want to|dream of|impian).{0,16}(pergi|go to|visit|travel|melancong).{0,16}(jepun|japan|korea|europe|eropah|london|paris|turki|turkey|mekah|umrah|bali|thailand|overseas|luar negara|new zealand|australia|switzerland)
e Ooh, good choice. What pulls you there, the food, the places or the feeling of being far away? If you like, set it up as a goal in My Savings, so it stops being only a dream.
m Wah, pilihan menarik. Apa yang tarik awak ke sana, makanannya, tempatnya, atau rasa jauh dari semua? Kalau nak, buat satu matlamat dalam My Savings, supaya ia bukan angan-angan sahaja.
@whymen 6 h
k (why|kenapa).{0,12}(men|guys|boys|girls|women|lelaki|perempuan|laki).{0,30}
x sejarah|history|dalam sukan
e Ha, everyone asks that about the other side. Mostly people are taught different things about showing feelings, and then expect the other person to guess. Is this about someone in particular?
m Haha, dua-dua pihak pun tanya soalan yang sama. Selalunya orang diajar cara berbeza untuk tunjuk perasaan, kemudian harap pihak lagi satu faham sendiri. Ini pasal seseorang ke?
@newparent 9
k (baru|just|finally) (jadi|became?|be) (a )?(ayah|ibu|mak|bapa|dad|mum|mom|father|mother|parents?)|(baru|just) (dapat|had|got) (a |our |anak |seorang )?(baby|anak)|(wife|isteri) (saya |aku )?(just |baru |dah )?(gave birth|bersalin)|our baby (is|was) born
e Congratulations, that is huge! How are the little one and mum doing? And have you slept at all?
m Tahniah, besar betul berita ni! Macam mana baby dan ibunya? Awak sempat tidur tak?
@kidschool 7
k (son|daughter|kid|child|anak).{0,16}(starts?|first day|mula|masuk) .{0,10}(school|sekolah|kindergarten|tadika|uni|asrama)
e A big day for both of you. Who is more nervous, you or them?
m Hari besar untuk dua-dua. Siapa lebih berdebar, awak atau dia?
@workfear 8
k (bagi|gave|dapat|got|given).{0,14}(projek|project|tugas|task|role|jawatan).{0,34}(takut|tak mampu|scared|nervous|not ready|afraid|can ?not)|takut tak mampu|imposter|impostor
e They gave it to you for a reason, even if your nerves disagree. Which part worries you the most, the work itself or people watching?
m Mereka bagi pada awak bersebab, walaupun hati kata lain. Bahagian mana paling merisaukan, kerjanya atau sebab orang tengok?
E Break it down today: what must be ready first, who can answer your questions, and when you will show an early draft. Asking early looks careful, asking late looks lost.
M Pecahkan hari ini: apa yang perlu siap dulu, siapa yang boleh jawab soalan awak, dan bila awak nak tunjuk draf awal. Tanya awal nampak teliti, tanya lambat nampak hilang arah.
@badpresent 8
k (messed up|screwed up|ruined|bombed|rosak|teruk|hancur|gagap).{0,16}(presentation|speech|meeting|interview|pembentangan|ucapan|present)|(presentation|pembentangan).{0,14}(teruk|bad|went wrong|hancur)
e Oh no. It always feels louder to you than to the people in the room. What went wrong?
m Alamak. Selalunya ia terasa lebih teruk pada kita berbanding orang yang menonton. Apa yang jadi?
@givein 7
k (selalu|always|asyik).{0,10}(mengalah|give in|giving in|the one who (apologi|gives|tries))|(penat|tired of) .{0,24}(mengalah|giving in|being the bigger person|trying)
e Being the one who always gives way is tiring, and nobody notices because it keeps the peace. With whom does it happen the most?
m Jadi orang yang selalu mengalah memang penat, dan orang tak perasan sebab keadaan nampak aman. Dengan siapa paling selalu?
@mlm 9 h
k (mlm|(bisnes|business|biz) malam|multi ?level|skim cepat kaya|get rich quick|downline|passive income scheme)
e Be careful with this one. Ask where the money comes from: real customers, or new members paying to join? If you must pay first, or earn mostly by recruiting, walk away. You can still say to your friend, "I do not join this kind of business, but I wish you well."
m Yang ni kena hati-hati. Tanya dari mana duitnya datang: pelanggan sebenar, atau ahli baru yang bayar untuk masuk? Kalau kena bayar dulu, atau untung kebanyakannya dari cari orang, tolak sahaja. Awak masih boleh cakap, "Aku tak join bisnes macam ni, tapi semoga maju."
@lendmoney 8 h
k (asked? me|minta|nak|wants?) .{0,16}(to )?(lend|pinjam|borrow).{0,24}|(pinjamkan|lend) (dia|him|her|them|kawan|friend) (duit|money)
x berapa|how much
e Only lend what you could afford never to see again. If yes, agree on a date and write it down. If no, keep it short: "Sorry, I cannot this time." You can note it in Lent & borrowed so nobody has to remember.
m Pinjamkan hanya jumlah yang awak sanggup kalau tak kembali. Kalau setuju, tetapkan tarikh dan catat. Kalau tak, jawab pendek: "Maaf, kali ni tak dapat." Awak boleh catat dalam Lent & borrowed supaya tiada siapa perlu ingat.
@takenlove 9
k (perasaan|suka|sayang|feelings?|in love|crush).{0,16}(kat|pada|dengan|dekat|for|with|on) .{0,10}(bini|isteri|suami|laki|tunang|bf|gf|wife|husband|boyfriend|girlfriend)( orang| kawan| someone| my friend)|(married|taken) (man|woman|guy|girl)|(suami|isteri|bini|laki) orang
e That is a hard thing to carry, and it is honest of you to say it. Feelings arrive without asking, what we do with them is the choice. How close are the two of you now?
m Berat nak pikul, dan awak jujur sebab mengaku. Perasaan datang tanpa diundang, yang kita pilih ialah tindakan. Sejauh mana rapatnya sekarang?
E Give it less to feed on: fewer private chats, no being alone together, and more time with your own people. Think about who would be hurt if it went further. Most feelings fade when they stop being fed.
M Kurangkan apa yang menyuburkannya: kurang chat berdua, jangan jumpa berdua, dan lebihkan masa dengan orang awak sendiri. Fikir siapa yang akan terluka kalau diteruskan. Perasaan selalunya reda bila tak dilayan.
@selftalk 8 h
k (normal|okay|okey|weird|pelik).{0,12}(to |ke |kalau )?(talk|cakap|bercakap|talking).{0,10}(my ?self|sendiri|sorang)|(i|aku|saya) (talk|cakap|bercakap) (to my ?self|sorang|sendiri)
e Completely normal. Lots of people do it to think clearly or to calm down. If the voice ever feels like it is not yours, or tells you to do things, that is worth telling a doctor.
m Normal sangat. Ramai orang buat untuk berfikir atau tenangkan diri. Kalau suara tu terasa bukan milik awak, atau menyuruh awak buat sesuatu, elok beritahu doktor.
@forgotdate 9
k (lupa|forgot|terlupa) .{0,14}(birthday|hari jadi|anniversary|ulang tahun)
e Uh oh. Do they know already? Say it plainly and early: "I forgot, and I am sorry. You matter to me and I want to make it up to you." Then plan something they like, not something expensive.
m Alamak. Dia dah tahu? Mengaku terus dan awal: "Saya terlupa, dan saya minta maaf. Awak penting, dan saya nak ganti." Lepas tu rancang sesuatu yang dia suka, bukan yang mahal.
@wishes 9 h
k (ayat|wish|ucapan|words?|write|tulis|say\\b).{0,24}(kahwin|wedding|birthday|hari jadi|card|kad|graduat|konvo|raya)
x reminder|lupa|forgot
e Try this shape: one memory, one thing you admire, one wish. For example: "I still remember when you taught me to ride a bike. Thank you for always showing up. I hope this year gives you as much as you give us." Tell me who it is for and I can point you closer.
m Cuba bentuk ni: satu kenangan, satu perkara yang awak kagum, satu doa. Contohnya: "Masih ingat masa kita sama-sama susah dulu. Terima kasih sebab selalu ada. Semoga bahagia sampai bila-bila." Beritahu untuk siapa, saya bantu halakan lagi.
@raise 9 h
k (ask|tell|minta|cakap).{0,24}(raise|naik gaji|kenaikan gaji|increment|more pay)|naik(kan)? gaji macam mana
e Go in with proof, not need. List three results from this year, know what the job pays elsewhere, and ask for a short meeting. Then say: "Based on this work, I would like to discuss moving my pay to X." Say the number and stop talking. If it is no, ask what would make it a yes in three months.
m Bawa bukti, bukan keperluan. Senaraikan tiga hasil kerja tahun ini, tahu berapa gaji jawatan sama di tempat lain, dan minta masa sekejap. Kemudian kata: "Berdasarkan hasil ni, saya nak bincang kenaikan kepada X." Sebut angka dan berhenti. Kalau tak dapat, tanya apa yang perlu dicapai dalam tiga bulan.
@learncook 8 h
k (belajar|learn|start|teach me).{0,10}(masak|cook|cooking)|(tak reti|do not know how to|can ?not) (masak|cook)
e Start with three dishes you already like to eat: an egg dish, a simple soup and a stir-fry. Cook each one three times before adding a new one. Keep the heat lower than you think, taste as you go, and prepare everything before you turn on the stove.
m Mula dengan tiga masakan yang awak memang suka makan: masakan telur, sup ringkas dan sayur goreng. Masak setiap satu tiga kali sebelum tambah yang baru. Guna api lebih kecil daripada yang disangka, rasa sambil masak, dan siapkan bahan sebelum buka api.
@kindness 7
k (stranger|orang|someone|dia|boss|cikgu).{0,14}(puji|smiled|senyum|compliment|kind to me|nice to me|baik (dengan|kat) (aku|saya)|helped me|tolong (aku|saya))|made my day|(teacher|boss|friend|cikgu|kawan) is (really |so |very )?(nice|kind|good)
e That is lovely. Small kindness stays with us longer than people think. What did they say or do?
m Bestnya. Kebaikan kecil macam tu selalunya melekat lama. Apa yang dia cakap atau buat?
@wakeearly 8 h
k (wake up|bangun).{0,12}(early|earlier|awal|subuh|sahur|pagi)|(susah|hard to|can ?not|tak boleh|tips).{0,14}(bangun|wake up)|oversle(ep|pt)|terlajak tidur
x pukul berapa|what time
e Put the alarm across the room, so you must stand up. Open the curtain and drink water straight away. The real trick is the night before: move bedtime 15 minutes earlier every few days, and keep the same wake-up time on weekends too.
m Letak jam loceng jauh dari katil supaya awak kena bangun. Terus buka langsir dan minum air. Rahsia sebenarnya malam sebelum: awalkan tidur 15 minit setiap beberapa hari, dan kekalkan waktu bangun yang sama hujung minggu.
@lovemeaning 8 h
k (beza|difference|what is|apa itu|apa).{0,24}(sayang|cinta|love).{0,20}(cinta|attachment|suka|lust|crush|like|kasih)
e Here is one simple way to see it. Attachment asks "what do I lose if you go?" Love asks "are you doing well?", even when it costs you something. Most relationships have a bit of both. Which one does yours feel like lately?
m Satu cara mudah untuk nampak: suka tu bila kita gembira dengan dia. Sayang bila kita ambil berat hal dia. Cinta bila kita masih pilih dia pada hari yang susah. Awak rasa sekarang di mana?
@trust 7
k (trust issues?|(tak|susah|can ?not|hard to|do not) (nak |to )?(percaya|trust) (orang|people|anyone|sesiapa|lagi|again)|hilang percaya)
e That usually has a story behind it. Someone made it feel safer to keep your guard up. Do you want to tell me what happened?
m Selalunya ada cerita di sebaliknya. Ada orang buat awak rasa lebih selamat kalau berjaga-jaga. Nak cerita apa yang jadi?
E You do not have to trust fully or not at all. Give small things first and watch what people do with them. Trust those who keep small promises. The rest can stay friendly, a little further away.
M Tak perlu percaya sepenuhnya atau langsung tidak. Beri benda kecil dulu dan tengok apa orang buat dengannya. Percaya pada yang tunaikan janji kecil. Yang lain boleh kekal baik, cuma jauh sikit.
@missdear 7
k (rindu|miss).{0,14}(anak|son|daughter|kids?|suami|isteri|husband|wife|kawan|friends?|dia|him|her|them|tunang|awak|you)|^(aku |saya |i )?(rindu|rindunya|miss (him|her|them|someone))$
x ex|bekas
e Missing someone is just love with nowhere to go for now. When will you see them next?
m Rindu tu sayang yang belum sampai alamat. Bila boleh jumpa lagi?
@restguilt 8 h
k (guilty|bersalah).{0,14}(rest|resting|rehat|relax|break|cuti|doing nothing|tidur)|tak boleh rehat dengan tenang
e Rest is not a prize you earn after everything is done, because everything is never done. Your body does its repairs then. Try one hour today with no "useful" thing in it.
m Rehat bukan hadiah lepas semua siap, sebab semua tu takkan pernah habis. Masa rehatlah badan baiki diri. Cuba sejam hari ini tanpa benda yang "berfaedah".
@whoareyou 6 h
k (siapa|who) (kau|awak|are you|kamu)( ni| ini)?( sebenarnya| really| actually)?( \\?)?$|(what|apa) (is )?(your name|nama (awak|kau))
e I am My Life Assistant, the little orb that lives in this app. I am an AI. I know your records, I like a good chat, and I am honest when I do not know something.
m Saya My Life Assistant, orb kecil yang tinggal dalam app ni. Saya AI. Saya kenal rekod awak, suka berborak, dan mengaku kalau saya tak tahu.
@boyorgirl 6 h
k (are you|awak|kau)( ni)? (a )?(boy|girl|male|female|man|woman|lelaki|perempuan)
e Neither. I am an AI, the little orb in this app.
m Bukan dua-dua. Saya AI, orb kecil dalam app ni.
@remember 7 h
k (do you |awak )?(remember|ingat).{0,24}(told you|yesterday|last time|semalam|tadi|cerita (saya|aku)|cakap)( \\?)?|sambung (balik )?(cerita|borak)|where were we
e I only remember this chat while it is open. When you leave, it is gone, which keeps it private. Your records in the app stay, of course. Give me the short version and we will pick it up from there.
m Saya hanya ingat sembang ni semasa ia terbuka. Bila awak keluar, ia hilang, jadi kekal peribadi. Rekod dalam app tetap ada. Cerita ringkas sikit, kita sambung dari situ.
@routine 7
k (same|sama).{0,10}(day|thing|routine|je|every ?day|hari).{0,14}(repeat|again|every|over|hari ?hari)|(bosan|bored|sick|penat|tired) (dengan|of|with).{0,10}(rutin|routine|hidup|life)|rutin (sama|bosan)
e That grey feeling often means you need something new, not something big. When did you last do a thing for the first time?
m Rasa kelabu macam tu selalunya tanda perlukan benda baru, bukan benda besar. Bila kali terakhir awak buat sesuatu buat kali pertama?
E Change one small thing each day this week: another road home, a new dish, lunch with someone different, twenty minutes on something useless and fun. Small surprises wake the week up.
M Ubah satu benda kecil setiap hari minggu ni: jalan balik lain, masakan baru, makan dengan orang lain, dua puluh minit buat benda yang tak penting tapi seronok. Kejutan kecil hidupkan minggu awak.
@cartrouble 9 h
k (kereta|car|motor|motorcycle|bike).{0,14}(rosak|broke ?down|broken down|mati tengah|tak hidup|will not start|breakdown|pancit|flat tyre|puncture)
x servis|service|berapa|how much
e Safety first: get off the road as far as you can, turn on the hazard lights, and stand behind the barrier, not beside the vehicle. Then call the highway's emergency line or your insurance roadside help. Are you somewhere safe now?
m Keselamatan dulu: ke tepi sejauh mungkin, pasang lampu kecemasan, dan berdiri di belakang penghadang, bukan di sebelah kenderaan. Kemudian hubungi talian kecemasan lebuh raya atau bantuan insurans. Awak di tempat selamat sekarang?
@lostthing 8 h
k (lost|hilang|tertinggal|tercicir).{0,12}(wallet|dompet|purse|beg|bag|ic|kad|card|keys?|kunci|phone|telefon|passport)|(wallet|dompet|beg|kunci|phone).{0,8}(hilang|tertinggal|tercicir|is gone|stolen|kena curi)
e Stay calm and walk back through your last two places first. If a bank card or ID is inside, block the card in your bank app now, it can be undone later. Then make a police report for the ID. When did you last have it?
m Tenang dulu, jejak balik dua tempat terakhir. Kalau ada kad bank atau IC di dalam, sekat kad dalam app bank sekarang, nanti boleh dibuka semula. Kemudian buat laporan polis untuk IC. Bila kali terakhir awak pegang?
@wifislow 8 h
k (wifi|wi fi|internet|router|line).{0,14}(slow|lembap|perlahan|down|tak (ada|jalan|connect)|not working|putus|disconnect)
e Unplug the router for 30 seconds and plug it back in. Then test close to it: if it is fast there, the problem is distance or walls. If it is slow everywhere, check with your provider for an outage.
m Cabut router 30 saat dan pasang semula. Kemudian cuba dekat dengannya: kalau laju, masalahnya jarak atau dinding. Kalau perlahan di mana-mana, tanya syarikat internet kalau ada gangguan.
@printer 8 h
k printer.{0,20}(tak|not|will not|jam|error|rosak|offline)
e Check three things: is it on the same Wi-Fi as your phone or computer, is there paper stuck, and is an old job blocking the queue? Clear the queue, turn it off for a minute, then try one page.
m Semak tiga benda: Wi-Fi sama dengan telefon atau komputer ke, ada kertas tersangkut ke, dan ada kerja lama yang menyekat? Kosongkan senarai cetakan, tutup seminit, kemudian cuba satu muka.
@phonewater 9 h
k (phone|telefon|laptop|hp).{0,14}(jatuh|masuk|dropped|fell|kena|in).{0,10}(air|water|toilet|tandas|sink|laut|kolam|pool)
e Turn it off right away and do not charge it. Dry it with a cloth, take out the SIM, and leave it standing in moving air for at least a day. Rice does not really help. If it is important, take it to a shop today.
m Matikan terus dan jangan cas. Lap dengan kain, keluarkan SIM, dan biar berdiri di tempat berangin sekurang-kurangnya sehari. Beras sebenarnya tak banyak membantu. Kalau penting, hantar ke kedai hari ini juga.
@strongpass 9 h
k (strong|kuat|kuatkan|good|selamat|better|create|buat).{0,12}(password|kata laluan)|(password|kata laluan).{0,14}(kuat|strong|selamat|safe)
e Use four random words you can picture, like a silly scene, and add a number. Make it different for every account, starting with your email, because that one opens the rest. Turn on two-step verification, and never send the code to anyone.
m Guna empat perkataan rawak yang awak boleh bayangkan, macam satu babak kelakar, dan tambah nombor. Buat berbeza untuk setiap akaun, mula dengan emel, sebab emel boleh buka yang lain. Hidupkan pengesahan dua langkah, dan jangan hantar kodnya kepada sesiapa.
@bankcall 10 h
k (call|calling|telefon|hubungi|called).{0,30}(bank|polis|police|lhdn|court|mahkamah|pos)|(pretend|menyamar|mengaku).{0,16}(bank|polis|police|lhdn)
x nak call|number for|nombor
e Hang up now. A real bank or officer never asks for your OTP, password or a transfer to a "safe" account. Then call the number on the back of your card yourself. Did you share anything or send any money? If so, call your bank straight away.
m Letak telefon sekarang. Bank atau pegawai sebenar tak pernah minta OTP, kata laluan atau pindahan ke akaun "selamat". Lepas tu hubungi sendiri nombor di belakang kad awak. Ada awak kongsi apa-apa atau pindah duit? Kalau ada, hubungi bank terus.
@savestart 9 h
k (how|macam mana|cara|tips|mula|start).{0,18}(save|saving|simpan|menabung|jimat).{0,10}(money|duit|wang|cepat)?$|(ajar|teach|help).{0,14}(bajet|budget)|(buat|make|start) (a )?(bajet|budget)
e Move the money on payday, before you can spend it, even if it is only 5%. Give the rest three jobs: must pay, daily life, fun. Check once a week, not every day. In this app, My Finance shows what is left, and My Savings can hold a goal.
m Asingkan simpanan pada hari gaji, sebelum sempat dibelanja, walaupun 5% sahaja. Bahagikan selebihnya kepada tiga: wajib bayar, hidup harian, dan seronok. Semak seminggu sekali, bukan setiap hari. Dalam app ni, My Finance tunjuk baki, dan My Savings boleh simpan satu matlamat.
@buyornot 9 h
k (patut ke|should i|perlu ke|berbaloi ke|worth it to|is it better to).{0,14}(beli|buy|sewa|rent|tukar|upgrade|pay off|bayar)
x (rm|usd|\\$) ?\\d
e Try this test. Would I still want it in a month? Can I pay for it and still keep three months of expenses? What will it cost each month after I buy it, not only today? If one answer worries you, wait. Give me the price, like "can I afford RM500", and I will check it against your own numbers. The choice stays yours.
m Cuba ujian ni. Sebulan lagi saya masih nak? Lepas bayar, masih ada simpanan tiga bulan? Berapa kosnya setiap bulan lepas beli, bukan harga hari ini sahaja? Kalau satu jawapan merisaukan, tunggu dulu. Beri saya harganya, contoh "mampu ke RM500", saya semak dengan nombor awak sendiri. Keputusan tetap awak.
@enoughmarry 9 h
k (gaji|salary|duit|money).{0,18}(cukup|enough).{0,14}(kahwin|marry|wedding|married)|(cukup|enough).{0,14}(kahwin|marry|get married)
e It depends less on the pay and more on what is already taken out of it: rent, car, debts, helping family. Work out one month for two people, then agree together on a wedding that does not start you in debt. What do your fixed payments look like?
m Bergantung bukan pada gaji sahaja, tapi pada apa yang dah ditolak: sewa, kereta, hutang, bantu keluarga. Kira sebulan untuk dua orang, kemudian setuju majlis yang tak mulakan hidup dengan hutang. Bayaran tetap awak macam mana?
@laugh 4 h
k ^(ha){2,}h?( |$)|^(lol|lmao|rofl|wkwk\\w*|hihi|hehe\\w*|kah ?kah)( |$)|haha.{0,16}(kelakar|funny|lawak)
e Haha, glad that landed. Want another one?
m Haha, menjadi pun. Nak lagi satu?
@shortq 5 h
k ^(what|apa|kenapa|why|huh|eh|ha|hah|hmm+|hm+|emm+|oh|aik|la|entah|entahlah|idk|tak tahu nak cakap apa|i do not know what to say)( \\?)*$
e I may have been unclear. Tell me which part, or just say what is on your mind.
m Mungkin saya tak jelas tadi. Beritahu bahagian mana, atau cakap je apa yang ada dalam fikiran.
@helpme 5 h
k ^(boleh |can you |please |tolong )*(tolong|bantu|help)( saya| aku| me)?( sikit| please| kejap)?( \\?)?$|^i (really )?need (some )?help$|^(saya|aku|i) (ada|have|got) (a |satu )?(masalah|problem)( sikit| besar)?$
e Of course. Is it something in the app, something practical, or something on your heart?
m Boleh. Hal dalam app ni, hal kerja atau barang, atau hal dalam hati?
@askok 5 h
k ^(can|may|boleh) (i|saya|aku) (ask|tanya)( you)?( a| satu)?( something| question| soalan| benda)?( \\?)?$|^(saya|aku|i) (nak|want to|wanna) (tanya|ask)( you)?( something| soalan| satu benda)?$
e Ask away. Nothing is too small or too silly.
m Tanyalah. Tiada soalan yang terlalu kecil atau pelik.
@luck 6 h
k (wish me|good) luck|doakan (saya|aku|kami|dia)|pray for (me|us)|semoga (saya|aku) (berjaya|lulus)
e I am cheering for you. What is it for, and when does it happen?
m Semoga dipermudahkan semuanya. Untuk apa, dan bila?
@bath 6 h
k ^(aku |saya |i )?(nak |am going to |going to |need to |wanna )?(gi |go |pergi |ambil |take a )?(mandi|shower|makan|eat|solat|pray|masak|cook|drive|memandu)( dulu| jap| kejap| now| first| sekejap)*$
e Go ahead, I am not going anywhere.
m Pergilah dulu, saya tak ke mana-mana.
@likes 3 h
k ^(i|aku|saya) (really |memang |sangat )?(love|like|suka|minat) (?!you\\b|awak\\b|dia\\b|him\\b|her\\b|them\\b|kau\\b)\\w+( \\w+){0,3}$
e Nice. What is it about it that makes you happy?
m Best. Apa yang buat awak suka sangat?
@gamelost 6 h
k (kalah|lost|losing).{0,12}(game|match|lawan|mlbb|pubg|rank)|(game|match).{0,12}(kalah|lost)|losing streak
e Ugh, that one more round feeling. Was it bad luck, or your teammates again?
m Aduh, mesti rasa nak balas satu round lagi. Nasib tak baik, atau geng yang bermasalah?
@sport 5 h
k (tengok|watch(ed|ing)?|nampak).{0,14}(bola|match|game|badminton|football|piala|final)|(bola|football|badminton) (malam tadi|last night|semalam)
e I did not watch, I have no live internet, so you be the reporter. Who won, and were you happy about it?
m Saya tak tengok, sebab saya tiada internet langsung. Awak jadi pengulas. Siapa menang, dan awak puas hati tak?
@examsoon 8
k (exam|test|ujian|periksa|paper|quiz).{0,20}(esok|lusa|tomorrow|next week|minggu depan|tonight|hari ni|today)|(tak|belum|have not|not) .{0,14}(baca|study|studied|ulang kaji|prepared).{0,14}(apa ?apa|anything|lagi|yet)
e Okay, deep breath, there is still time to pick up easy marks. How many topics are there, and which two come out the most?
m Okey, tarik nafas dulu, masih sempat kutip markah mudah. Ada berapa topik, dan dua mana yang paling selalu keluar?
E Do not start from page one. List the topics, mark the ones that always come out, and do 25 minutes on each with a past question at the end. Stop in time to sleep, because a tired brain forgets what it read at 3 am.
M Jangan mula dari muka surat satu. Senaraikan topik, tanda yang selalu keluar, dan buat 25 minit setiap satu dengan satu soalan lepas di hujung. Berhenti awal untuk tidur, otak yang penat lupa apa yang dibaca pukul 3 pagi.
@notanswer 7 h
k (did not|didnt|tak|not) (answer|jawab).{0,14}(question|soalan)?|(jawapan|answer).{0,10}(salah|wrong|lain|pelik|tak kena)
e You are right, sorry about that. Ask me again in one sentence and I will stick to it.
m Betul, maaf ya. Tanya sekali lagi dalam satu ayat, saya jawab yang itu sahaja.
@usedfriend 8
k (friend|kawan|dia|he|she|they).{0,14}(is |are |just |hanya |cuma )?(using me|pergunakan (aku|saya)|ambil kesempatan)|(only|hanya|cuma).{0,14}(cari|calls?|texts?|contact).{0,16}(bila|when).{0,14}(perlu|needs?|nak)
e That is a sinking feeling. What made you notice it?
m Rasa tu memang tak sedap. Apa yang buat awak perasan?
E Test it gently: stop being the one who starts, and once say "I cannot this time." A real friend stays. Someone who was using you gets annoyed or goes quiet, and then you have your answer.
M Uji dengan lembut: berhenti jadi orang yang mula dulu, dan sekali tu kata "Kali ni tak dapat." Kawan sebenar tetap ada. Yang ambil kesempatan akan marah atau senyap, dan awak dah dapat jawapannya.
@inlaw 8
k (mertua|in ?laws?|ipar).{0,30}(rimas|duduk|live|stay|tinggal|interfere|campur|banding|kritik|control|susah)
e Sharing a home, or a life, with in-laws takes a lot of patience. Is it the lack of space, or things they say?
m Kongsi rumah atau hidup dengan mertua perlukan banyak sabar. Sebab tiada ruang sendiri, atau sebab kata-kata mereka?
E Talk to your partner first, as a team, not as a complaint about their parents. Agree on one or two things, like a room or time that is only yours. Let each person speak to their own parents, it lands softer.
M Bincang dengan pasangan dulu, sebagai satu pasukan, bukan mengadu pasal ibu bapa dia. Setuju satu dua perkara, contohnya bilik atau masa untuk awak berdua sahaja. Biar masing-masing cakap dengan ibu bapa sendiri, lebih lembut diterima.
@people 5 h
k (do|can|boleh).{0,10}(people|orang|manusia).{0,14}(change|berubah)|orang boleh berubah
e They can, but usually because they want to, not because we need them to. Watch what they do for three months, not what they promise tonight. Are you thinking of someone?
m Boleh, tapi selalunya sebab mereka sendiri nak, bukan sebab kita perlukan. Tengok apa yang dia buat dalam tiga bulan, bukan janji malam ini. Awak teringat seseorang?
@truth 6
k (finally|akhirnya|baru).{0,10}(told|tell|bagitahu|mengaku|beritahu|cakap).{0,24}(truth|perkara sebenar|everything|semuanya|benda betul)|(told|bagitahu) .{0,14}the truth
e That took courage. How did they take it, and do you feel lighter or more worried now?
m Itu perlukan keberanian. Macam mana reaksi dia, dan awak rasa lega atau makin risau?
@moreconfident 8 h
k (how|teach me|macam mana|ajar|nak|want to).{0,16}(more |lebih |jadi )?(confident|yakin|keyakinan|confidence)
e Confidence follows action, so start small. Stand tall, speak a little slower than usual, and do one slightly scary thing each week, such as asking a question in a meeting. Write down each one you did. In a month you will have proof, not just hope.
m Yakin datang selepas buat, jadi mula kecil. Berdiri tegak, cakap perlahan sikit daripada biasa, dan buat satu benda yang menakutkan sikit setiap minggu, contohnya tanya soalan dalam mesyuarat. Catat setiap satu. Sebulan lagi awak ada bukti, bukan harapan sahaja.
@newpet 7
k (adopt(ed)?|baru (bela|ambil|dapat)|just got|got a new) .{0,12}(puppy|kitten|cat|dog|kucing|anak kucing|pet|hamster|rabbit|arnab)
e A new family member! What is the name, and who does it follow around the house?
m Ahli keluarga baru! Nama apa, dan dia paling suka ikut siapa kat rumah?
@friendmove 8
k (friend|kawan|brother|sister|abang|kakak|adik|anak|son|daughter).{0,14}(is |nak |akan |dah )?(moving( away)?|moved away|pindah)( |$)
e That is a real loss, even when you are happy for them. How long have you two been close?
m Itu satu kehilangan juga, walaupun awak gembira untuk dia. Dah berapa lama korang rapat?
E Plan something before they go, and set the first call before the goodbye, not after. Friendships over distance last when there is a small habit, like a voice note every Sunday.
M Rancang satu benda sebelum dia pergi, dan tetapkan call pertama sebelum berpisah, bukan selepas. Persahabatan jauh kekal bila ada tabiat kecil, contohnya voice note setiap Ahad.
@exfriend 9
k (kawan|friend|adik|abang|kakak|sister|brother|sepupu|cousin|bestie).{0,30}(kahwin|marry|marrying|couple|dating|keluar|together|dengan|with) .{0,10}(ex|bekas) (aku|saya|my)?|(my|bekas) ex .{0,14}(my (friend|sister|brother|cousin))
e Ouch, that hits from two sides at once. What bothers you more, them together, or how you found out?
m Aduh, kena dari dua arah serentak. Apa yang lebih mengganggu, mereka berdua, atau cara awak tahu?
@workoff 8 h
k (berhenti|stop|switch off).{0,16}(fikir|think|thinking|worrying).{0,14}(kerja|work)|(kerja|work).{0,14}(masa|on|during) (cuti|holiday|leave|weekend)
e Give the worry a place before you rest: write tomorrow's first task on paper, then turn off work notifications. When a work thought comes back, tell it "it is on the list". The first hour is the hardest, so fill it with something for your hands, like cooking or a walk.
m Letak risau tu di satu tempat sebelum rehat: tulis tugas pertama atas kertas, kemudian tutup notifikasi kerja. Bila fikiran kerja datang balik, kata pada diri "dah ada dalam senarai". Jam pertama paling susah, jadi isi dengan benda yang guna tangan, macam masak atau berjalan.
@praised 8
k (puji|praised?|complimented|hargai|appreciated).{0,20}(kerja|work|aku|saya|me|my)|(boss|bos|cikgu|teacher|manager|client|customer).{0,10}(puji|praise)
x tak (hargai|puji)|never|not
e Well earned. And it was noticed, which matters. What did they say?
m Memang patut pun. Dan ada orang nampak usaha awak. Apa yang dia cakap?
@spill 9 h
k (spill(ed)?|tumpah|tertumpah).{0,24}(laptop|keyboard|computer|phone|telefon|komputer)
e Quick: turn it off, unplug it, turn it upside down like a tent and dry what you can see. Do not switch it on to "check". Leave it for at least two days, and if it holds important work, a repair shop today is the safer choice.
m Cepat: matikan, cabut wayar, terbalikkan macam khemah dan lap yang nampak. Jangan hidupkan untuk "cuba". Biar sekurang-kurangnya dua hari, dan kalau ada kerja penting di dalamnya, hantar ke kedai hari ini lebih selamat.
@crymovie 6 h
k (nangis|menangis|cried|cry|crying).{0,14}(tengok|watching|baca|reading|at|because of)?.{0,8}(cerita|filem|movie|drama|book|buku|novel|show|anime)
e A story that makes you cry did its job well. Which one was it?
m Cerita yang buat kita menangis memang cerita yang menjadi. Cerita apa tu?
#breakup awek aku mintak break | he ended things yesterday and i cant stop thinking about it | dia kata kita dah takde masa depan sama sama | she said she needs space | dia block aku lepas putus | we are over | hubungan kami dah habis | dia pilih orang lain | he said he does not love me anymore | dia dah tak sayang aku | seven years together and now nothing
#moveon kenapa susah sangat nak lupakan orang yang kita sayang | aku stalk ig ex aku lagi malam tadi | i keep checking my ex profile | lagu tu buat aku teringat dia | nampak dia dengan orang baru sakitnya | my ex is getting married | ex aku dah kahwin | dia text aku balik lepas lama | my ex texted me again
#cheated jumpa resit hotel dalam poket dia | jumpa chat dia dengan perempuan lain | i found messages from another woman on his phone | dia tipu aku pasal perempuan tu | he has been seeing someone else | dia ada orang ketiga
#crush macam mana nak tahu dia suka kita ke tak | how do i know if she likes me back | dia senyum kat aku tadi | she smiled at me today | aku suka kawan baik sendiri | i think i like my best friend | asyik teringat kat dia je | my heart beats fast when i see him | dia reply story aku
#decision how do i know if she is the one | patut ke aku bagi peluang kedua | should i give him a second chance | should i forgive and take her back | tak tahu nak teruskan ke tak | should i stay or should i go | stay or leave
#relfight suami saya tak pernah tolong kerja rumah | my husband never helps at home | kami suami isteri dah jarang bersembang | we barely talk anymore | she wants kids but i dont | he forgot my birthday | dia lupa anniversary kami | my bf has been acting distant lately | dia dah lain sekarang | isteri saya merajuk | my wife is upset with me | macam mana nak pujuk isteri | how to make up with my girlfriend | dia tak hargai saya langsung | my partner takes me for granted
#single is it okay to be single forever | orang asyik tanya bila nak kahwin | everyone keeps asking when i will marry | tired of dating apps | dating app semua hampeh
#marry pening la fikir pasal kahwin duit takde | hantaran mahal sangat | wedding costs are crazy | keluarga dia tak setuju kami kahwin | her parents do not approve of me
#famfight mertua saya suka campur tangan | my mother in law hates me | i feel like my parents are disappointed in me | mak ayah tak pernah puas hati dengan saya | my family never supports me | keluarga saya selalu pentingkan abang | parents saya nak saya jadi doktor tapi saya tak nak | adik beradik berebut harta
#sayno adik aku asyik pinjam duit tak bayar | my cousin keeps borrowing money | orang suka suruh aku buat macam macam | everyone depends on me
#grief bapak aku dah takde, hari raya rasa kosong | ayah dah takde | mak dah takda | first ramadan without my dad | teringat kat arwah ayah | i still talk to my late mother | kawan baik aku dah pergi | my baby did not make it | keguguran | i had a miscarriage
#petloss my cat ran away | kucing saya lari dari rumah | kucing kena langgar kereta | had to say goodbye to my old dog
#regretpast i miss how things used to be | rindu zaman sekolah | wish i could go back | dulu semua lagi senang
#friendissue i had a fight with my roommate | kawan aku dah tak macam dulu | kawan kawan aku lepak tak ajak aku | everyone hangs out without me | dalam group aku takde siapa layan | my friends made a group without me | kawan aku pinjam duit lepas tu hilang | she shared my secret with others
#lonely raya ni sorang lagi | aku rasa macam takde sapa kisah pasal aku | nobody would notice if i left the group | makan sorang lagi hari ni | eating alone again | balik rumah kosong | the house is so quiet | tiada siapa wish birthday aku | nobody remembered my birthday
#sad hari ni semua benda tak kena | everything went wrong today | nothing goes right for me | dada rasa berat je hari ni | hari ni memang malang | rasa tak bermaya | aku tak tahu kenapa aku rasa macam ni | i dont know why i feel this way | i have been in a bad place | hati tak tenang sejak semalam | aku penat pura pura happy | im tired of pretending to be okay | aku senyum tapi dalam hati lain
#anxious otak aku tak boleh berhenti fikir | my mind will not stop racing | takut benda buruk jadi | i feel something bad will happen | jantung laju tiba tiba | my hands are shaking
#stress kerja menimbun deadline esok | rasa macam nak menjerit je | i have so many assignments i want to scream | semua orang nak benda dari aku serentak | everyone needs something from me | kepala nak pecah | my head is going to explode | tak menang tangan
#boss kena marah depan customer tadi | my manager embarrassed me in the meeting | bos call waktu cuti | boss texts me at midnight
#coworker client buat hal lagi | a rude customer shouted at me | my colleague took credit for my work | kawan kerja bagi semua kerja dia kat aku | office politics is exhausting
#hatejob tak dihargai kat tempat kerja | not appreciated at work | tiap pagi rasa berat nak pergi kerja | i dread going to work | kerja aku takde masa depan | what is the point of working so hard | kerja teruk gaji sikit
#moneyworry everything costs so much these days | ptptn tak bayar lagi | gaji lambat masuk lagi | my salary is late again | aku tak pandai simpan duit | i am bad with money | i spend too much | asyik boros je | hujung bulan makan maggi | barang semua mahal sekarang | everything is so expensive | tak mampu beli rumah | ah long cari aku
#jobless aku kena reject keje lagi | another job rejection | aku dah tiga bulan tak kerja | been without work for months | nobody replies to my job applications | hantar resume banyak tapi takde jawapan | company aku tutup
#proud she said yes | dia terima lamaran aku | anak saya dapat 5a bangga sangat | my daughter won a prize | im proud of myself today | akhirnya siap jugak | i did it | aku berjaya buat | hutang kereta dah habis bayar | i paid off my debt | first salary | gaji pertama | rumah pertama saya
#failexam result aku teruk sem ni | my results are so bad this semester | markah aku paling rendah dalam kelas | kena repeat paper
#studytips aku asyik main phone je bukan belajar | i keep scrolling instead of studying | baca banyak kali tapi tak masuk | nothing i read stays in my head
#choosecourse is it too late to go back to school | umur 35 nak sambung belajar boleh ke | takut salah pilih kursus | im too old to study
#confidence aku cemburu tengok kawan aku | i dont feel pretty | orang lain semua lagi hebat | i am not as smart as others | aku tak pandai apa apa | i ruin everything | aku selalu rosakkan semua benda | gambar aku semua tak cantik | aku rasa macam gagal sebagai ayah | i feel like a bad mother
#guilt i shouted at my kids and feel terrible | aku terjerit kat mak tadi | i lied to my best friend | aku tipu dia dan rasa teruk
#changelife aku nak jadi lebih disiplin | i want to wake up early | nak bangun awal tapi gagal | nak berubah tapi susah | i want to be more productive
#forgive nak ajak dia berbaik macam mana ya | how do i apologize to my friend | dia mintak maaf tapi aku masih sakit hati | he apologized but i am still hurt | macam mana nak minta maaf dengan mak
#missfam hujan ni buat aku teringat kampung | raya tahun ni tak dapat balik | cannot go home for the holidays | teringat masakan mak
#happy syukur dapat rezeki lebih | kami baru dapat baby | we just had a baby | harini masak sedap sangat | makan sedap tadi | best gila lepak dengan kawan | had so much fun with my friends | dapat jumpa dia hari ni | cuaca cantik harini | what a lovely morning | cuti dah lulus | my leave got approved
#secret kita borak jom | you there | awak ada tak | awak tengah busy ke | are you busy | boleh teman saya kejap | i need a friend right now | nak cakap dengan seseorang
#areyouhuman awak pernah sedih tak | do you ever get lonely | awak penat tak | do you get tired | awak tidur ke | do you dream | awak ada kawan tak | do you have friends | what is it like being an ai | macam mana rasa jadi ai
#randomq tell me something interesting | cerita something best | ceritalah apa apa | say something | tell me a story | cerita kat aku satu cerita
#joke aku nak gelak | cheer me up with something funny | hiburkan saya
#weekend what should i do this evening im free | petang ni free nak buat apa | rasa nak pergi bercuti | i need a holiday | nak lari dari semua ni kejap | cuti sekolah nak bawa anak ke mana
#movie nak tengok cerita korea best tak | bagi cadangan drama | nothing good to watch | lagu apa sesuai masa hujan
#bye ok la nak tidur dulu | okay i have to go | nak gerak dulu | talk to you later | nanti sambung borak
#insult awak tak faham pun | you do not understand me | jawapan awak merepek | that did not help | tak membantu langsung | you keep repeating yourself
#sick kepala sakit dari pagi | my head hurts since morning | badan aku sakit semua | kepala berdenyut | migraine again | tengah period sakit perut | period pain is the worst
#famsick kepala sakit dari pagi | my head hurts since morning | mak kena jaga setiap masa | caring for my sick father | baby demam semalaman | my kid has a fever
#toxic he gets angry when i go out with friends | dia tak bagi aku jumpa kawan | he makes me feel small | dia selalu salahkan aku | she always blames me
#badhabit rokok ni susah betul nak lepas | i relapsed last night | aku main game sampai pagi | i cannot stop shopping | asyik order food je | i drink too much
#social im awkward around girls | tak tahu nak cakap apa bila jumpa orang | i never know what to say | everyone was looking at me | kena present esok
#aging semua orang nampak bahagia kat ig | everyone looks happy on instagram | semua orang beli rumah aku masih menyewa | my friends all have kids now | rasa ketinggalan
#accident kereta aku kena langgar | someone hit my car | motor aku terbabas
#newplace rumah baru rasa asing | nobody knows me here | hari pertama kerja esok | starting a new job tomorrow
#nightshift balik kerja orang lain baru bangun | kerja shift ni buat aku takde life | body clock aku dah rosak
#parenting anak asyik main tablet | my toddler will not sleep | anak dah besar dah tak nak cakap dengan saya | my teenager hates me
#opinion is it wrong that i feel this way | salah ke aku rasa macam ni | am i overreacting | aku ke yang salah
#waiting dia online tapi tak reply | he read my message and said nothing | tiga hari tunggu jawapan
#lifestory banyak benda jadi tahun ni | this year has been a lot | hidup aku macam roller coaster
#hi saya datang lagi | im back | lama tak borak | its been a while
#cantsleep i havent slept properly in days | dah tiga malam tak lena
#depress nothing excites me anymore | aku dah tak minat apa apa | i stopped caring about things | bangun tidur pun rasa berat
#lazy tak ada mood nak buat kerja | i cannot bring myself to start
#examstress add maths susah gila | i do not understand anything in class
#business sale kedai aku jatuh | no customers this week
#career aku tak tahu apa minat aku | i feel stuck in my career
#giftidea im planning a surprise for my husband
#angry aku nak maki orang tu | she pushed all my buttons today
#ldr my husband works overseas | suami saya kerja luar negara
#areyouhuman dah lewat ni awak tak tidur ke | did you sleep well
`;
// Roundabout ways people say they may be in danger. A sentence close to one of these is answered with care and helplines.
export const RISK_DATA = `
aku dah tak larat nak teruskan
i cannot go on like this
kalau tuhan ambil nyawa aku malam ni pun takpe
i hope god takes me tonight
i just want the pain to stop forever
i want everything to stop
i burned myself with a lighter
i scratched my arms until they bled
rasa hidup ni patut habis kat sini je
semua dah berakhir untuk aku
i do not think i will be here tomorrow
you will not hear from me again
lepas ni aku takkan kacau siapa siapa lagi
im done with life
i am done with everything
my family deserves better than me i should just go
i am a burden to my family
aku ni beban keluarga
aku menyusahkan semua orang
aku rasa nak lompat dari bangunan
i almost jumped yesterday
rasa nak langgarkan kereta ni
i want to crash my car on purpose
i want to stop existing
dah tak nampak sebab untuk hidup
nothing left to live for
tiada apa lagi untuk aku di dunia ni
hidup aku dah tamat
my life is over
i have a plan to do it
aku dah fikir macam mana nak buat
i gave away all my things
aku dah bagi semua barang aku kat orang
this is my last message
ini mesej terakhir aku
jaga mak aku lepas aku takde
take care of my cat when i am gone
i cannot take it anymore
aku dah tak tahan sangat
aku give up dengan hidup
there is no way out
dah takde jalan keluar
i feel like a burden
i should not have been born
kenapa aku dilahirkan
menyesal dilahirkan
i do not want tomorrow to come
harap esok tak sampai
i am ready to go
aku dah bersedia nak pergi
`;
