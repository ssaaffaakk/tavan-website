// Starting content for an empty database.
// Facts come from "Organizacijski profil Udruženje Tavan" (2026); English is a translation.
// The three texts are examples written for the demo. Dates on news items and the
// volunteer entries are placeholders until Tavan sends real material.

export const teamMembers = [
  {
    slug: 'jasmina-buljic',
    name: 'Jasmina Buljić',
    team: 'coordinator',
    bookable: 1,
    role_bs: 'Koordinatorica, suosnivačica',
    role_en: 'Coordinator, co-founder',
    bio_bs:
      'Jedna od osnivačica Udruženja Tavan, gdje je trenutno zaposlena. Završila je dodiplomski i master studij psihologije, kao i edukaciju za savjetnicu i terapeutkinju u oblasti sistemske porodične terapije. Radila je sa žrtvama nasilja u Sigurnoj kući u Sarajevu, te sa porodicama i parovima u Institutu Mentis. Posebno je zanima borba za prava žena.',
    bio_en:
      'One of the founders of Tavan, where she now works. She holds a bachelor’s and a master’s degree in psychology and trained as a counsellor and therapist in systemic family therapy. She has worked with survivors of violence at the Safe House in Sarajevo and with families and couples at the Mentis Institute. She has a particular interest in women’s rights.',
  },
  {
    slug: 'mediha-kovacevic-jovanovic',
    name: 'Mediha Kovačević-Jovanović',
    team: 'coordinator',
    bookable: 1,
    role_bs: 'Koordinatorica, suosnivačica',
    role_en: 'Coordinator, co-founder',
    bio_bs:
      'Jedna od osnivačica Udruženja Tavan, gdje je trenutno zaposlena. Psihologinja i kognitivno-bihevioralna psihoterapeutkinja pod supervizijom, sa deset godina iskustva u psihosocijalnoj podršci, koordinaciji projekata i edukacijama. Pohađala je treninge iz peer podrške, Hearing Voices pristupa i Otvorenog dijaloga. Vodi individualna savjetovanja i facilitira jednu od grupa podrške.',
    bio_en:
      'One of the founders of Tavan, where she now works. A psychologist and cognitive behavioural psychotherapist under supervision, with ten years of experience in psychosocial support, project coordination and training. She has trained in peer support, the Hearing Voices approach and Open Dialogue. She offers individual counselling and facilitates one of the support groups.',
  },
  {
    slug: 'zlatan-jovanovic',
    name: 'Zlatan Jovanović',
    team: 'coordinator',
    bookable: 1,
    role_bs: 'Koordinator, suosnivač',
    role_en: 'Coordinator, co-founder',
    bio_bs:
      'Jedan od osnivača Udruženja Tavan, gdje volontira i pruža psihosocijalnu podršku. Diplomirani psiholog, politolog i integrativni psihoterapeut, sa dugogodišnjim iskustvom istraživača; trenutno radi kao saradnik za učenje i razvoj. Autor je književnih, novinarskih i naučnih radova i urednik nekoliko publikacija.',
    bio_en:
      'One of the founders of Tavan, where he volunteers and provides psychosocial support. He is a psychologist, political scientist and integrative psychotherapist with long experience as a researcher, and currently works in learning and development. He has written literary, journalistic and academic work and edited several publications.',
  },
  {
    slug: 'volonter-1',
    name: 'Ime Prezime',
    team: 'volunteer',
    bookable: 0,
    role_bs: 'Volonter/ka',
    role_en: 'Volunteer',
    bio_bs: 'Kratka biografija slijedi.',
    bio_en: 'Short biography to follow.',
  },
  {
    slug: 'volonter-2',
    name: 'Ime Prezime',
    team: 'volunteer',
    bookable: 0,
    role_bs: 'Volonter/ka',
    role_en: 'Volunteer',
    bio_bs: 'Kratka biografija slijedi.',
    bio_en: 'Short biography to follow.',
  },
];

export const supportGroups = [
  {
    slug: 'grupe-samopodrske',
    // Demo image: the quote card „Pomažući drugima pomažemo sebi“, from Tavan's Instagram (2026); confirm with Tavan (#12).
    image_url: '/images/demo/instagram-pomazuci-drugima.jpg',
    open: 0,
    name_bs: 'Grupe samopodrške',
    name_en: 'Self-help groups',
    description_bs:
      'Tri grupe samopodrške za ljude sa psihosocijalnim poteškoćama, koje se redovno održavaju već devet godina. Zatvorene grupe; o pridruživanju razgovaramo na upoznavanju.',
    description_en:
      'Three self-help groups for people with psychosocial difficulties, meeting regularly for nine years. Closed groups; we talk about joining at an introductory meeting.',
  },
  {
    slug: 'grupa-za-porodice',
    // Demo image: the graphic „Brinete o drugima, ali ko brine o vama?“, from Tavan's Instagram (2026); confirm with Tavan (#12).
    image_url: '/images/demo/instagram-brinete-o-drugima.jpg',
    open: 1,
    name_bs: 'Grupa za članove porodice',
    name_en: 'Family members group',
    description_bs: 'Grupa podrške za članove porodica ljudi sa psihosocijalnim poteškoćama.',
    description_en: 'A support group for family members of people with psychosocial difficulties.',
  },
  {
    slug: 'knjizevna-grupa',
    // Demo image: donated books, from Tavan's Instagram (2026); confirm with Tavan (#12).
    image_url: '/images/demo/instagram-knjige.jpg',
    open: 1,
    name_bs: 'Književna grupa',
    name_en: 'Literary group',
    description_bs: 'Čitamo, pišemo i razgovaramo o tekstovima. Radovi članova objavljuju se u rubrici Tekstovi.',
    description_en: 'We read, write and talk about texts. Members’ work is published in the Texts section.',
  },
  {
    slug: 'kaligrafija',
    // Demo image: calligraphy sheets, from Tavan's Facebook page (2026); confirm with Tavan (#12).
    image_url: '/images/demo/facebook-pisma.jpg',
    open: 1,
    name_bs: 'Kaligrafija',
    name_en: 'Calligraphy',
    description_bs: 'Sedmična radionica kaligrafije. Prethodno iskustvo nije potrebno.',
    description_en: 'A weekly calligraphy workshop. No previous experience needed.',
  },
  {
    slug: 'tai-chi',
    // Demo image: a hand in a movement exercise, cropped without faces, from Tavan's post with Balkanska Hearing Voices Mreža on Instagram (2026); confirm with Tavan (#12).
    image_url: '/images/demo/instagram-tai-chi.jpg',
    open: 1,
    name_bs: 'Tai chi',
    name_en: 'Tai chi',
    description_bs: 'Sedmični susreti uz vježbe tai chija.',
    description_en: 'Weekly sessions of tai chi practice.',
  },
];

export const projects = [
  {
    slug: 'balkan-recovery-college',
    // Demo image: „Jedinstvena manifestacija“ by Nairobi Makaš Imamović, from Tavan's catalogue „Naši identiteti“ (2024); confirm with Tavan (#12).
    image_url: '/images/demo/nasi-identiteti-jedinstvena-manifestacija.jpg',
    status: 'ongoing',
    funder: 'EU, Erasmus+',
    years: '2025–',
    title_bs: 'Balkan Recovery College',
    title_en: 'Balkan Recovery College',
    summary_bs:
      'Uvodimo model Recovery koledža u četiri balkanske zemlje: prostor za učenje o mentalnom zdravlju koji zajedno oblikuju korisnici usluga, stručnjaci, porodice i zajednica.',
    summary_en:
      'We are bringing the Recovery College model to four Balkan countries: a place to learn about mental health, shaped together by people who use services, professionals, families and the wider community.',
    body_bs:
      'Projekat se realizuje sa partnerima iz Balkanske mreže Hearing Voices – Prostor (Srbija), Dom za odrasle osobe Turnić (Hrvatska), Slišanje glasov (Slovenija) i partnerom iz UK-a, Camden and Islington NHS Foundation Trust. Počeo je u januaru 2025. godine.\n\nU modelu Recovery koledža, osobe koje koriste usluge mentalnog zdravlja pomažu u oblikovanju obrazovnog sadržaja, zajedno sa stručnjacima, porodicama i širom zajednicom. To ravnopravno partnerstvo zove se koprodukcija. Ono podržava lični oporavak, ali i promjenu sistema.\n\nRecovery koledži su vođeni principom oporavka, zasnovani na obrazovnom pristupu i otvoreni za sve, uz individualnu podršku. U mnogim zemljama već su dio sistemskih promjena. Naš cilj je donijeti tu promjenu u Bosnu i Hercegovinu.',
    body_en:
      'The project runs with partners from the Balkan Hearing Voices Network – Prostor (Serbia), the Turnić Home for Adults (Croatia), Slišanje glasov (Slovenia) – and a UK partner, Camden and Islington NHS Foundation Trust. It started in January 2025.\n\nIn a Recovery College, people who use mental health services help shape what is taught, together with professionals, families and the wider community. This equal partnership is called co-production. It supports personal recovery and also changes systems.\n\nRecovery Colleges are guided by recovery, built on education and open to everyone, with individual support. In many countries they are already part of system change. Our aim is to bring that change to Bosnia and Herzegovina.',
  },
  {
    slug: 'community-mental-health-practices',
    // Demo image: Mentalfest posters in Rijeka, from Tavan's Facebook page (2026); confirm with Tavan (#12).
    image_url: '/images/demo/facebook-mentalfest.jpg',
    status: 'completed',
    funder: 'EU, Erasmus+',
    years: null,
    title_bs: 'Community mental health practices in ex-Yugoslavia',
    title_en: 'Community mental health practices in ex-Yugoslavia',
    summary_bs:
      'Dvogodišnji projekat mentalnog zdravlja i obrazovanja odraslih sa pet partnerskih zemalja, koji je rezultirao knjigom „Naša praksa“.',
    summary_en:
      'A two-year mental health and adult education project with five partner countries that resulted in the book “Naša praksa” (Our Practice).',
    body_bs:
      'Dvogodišnji projekat iz oblasti mentalnog zdravlja i obrazovanja odraslih sa pet partnerskih zemalja. Rezultat je knjiga „Naša praksa“, koja kroz primjere i lične priče pokazuje naš pristup i principe rada.',
    body_en:
      'A two-year project in mental health and adult education with five partner countries. It produced the book “Naša praksa” (Our Practice), which shows our approach and principles through examples and personal stories.',
  },
  {
    slug: 'razvoj-suradnickog-servisa',
    // Demo image: a slide, „Značaj podrške u oporavku“, from Tavan's Facebook page (2026); confirm with Tavan (#12).
    image_url: '/images/demo/facebook-podrska-u-oporavku.jpg',
    status: 'completed',
    funder: 'IPD – Institut za populaciju i razvoj, Ambasada Švicarske',
    years: null,
    title_bs: 'Razvoj suradničkog servisa podrške u zajednici',
    title_en: 'Developing a collaborative community support service',
    summary_bs: 'Jednogodišnji projekat razvoja kapaciteta Udruženja i povezivanja sa lokalnom zajednicom.',
    summary_en: 'A one-year project to build the association’s capacity and its links with the local community.',
    body_bs: 'Jednogodišnji projekat razvoja kapaciteta Udruženja i povezivanja sa lokalnom zajednicom.',
    body_en: 'A one-year project to build the association’s capacity and its links with the local community.',
  },
  {
    slug: 'izadji-iz-svoje-kutije',
    // Demo image: „Vremenski tok“ by Discovery, from Tavan's catalogue „Naši identiteti“ (2024); confirm with Tavan (#12).
    image_url: '/images/demo/nasi-identiteti-vremenski-tok.jpg',
    status: 'completed',
    funder: 'ReLOaD2 – EU, UNDP, Općina Centar',
    years: null,
    title_bs: 'Izađi iz svoje kutije',
    title_en: 'Step out of your box',
    summary_bs:
      'Projekat o identitetu u kontekstu mentalnog zdravlja; serijal radionica završio je izložbom u Historijskom muzeju BiH.',
    summary_en:
      'A project on identity and mental health; a year of workshops ended with an exhibition at the History Museum of Bosnia and Herzegovina.',
    body_bs:
      'Projekat koji istražuje temu identiteta u kontekstu mentalnog zdravlja. Jednogodišnji serijal radionica rezultirao je izložbom radova učesnika u Historijskom muzeju Bosne i Hercegovine i kolekcijom „Naši identiteti“ od 25 djela u kombinovanoj tehnici, uz printani i online katalog.',
    body_en:
      'A project exploring identity in the context of mental health. A year-long series of workshops led to an exhibition of participants’ work at the History Museum of Bosnia and Herzegovina, and to “Naši identiteti” (Our Identities), a collection of 25 mixed-media works with a printed and online catalogue.',
  },
  {
    slug: 'art-of-voices',
    // Demo image: calligraphy sheets in Glagolitic, Bosančica and Chinese, from Tavan's Facebook page (2026); confirm with Tavan (#12).
    image_url: '/images/demo/facebook-pisma.jpg',
    status: 'completed',
    funder: 'EU, Erasmus+',
    years: null,
    title_bs: 'The Art of Voices',
    title_en: 'The Art of Voices',
    summary_bs:
      'Umjetnost kao medij podrške za ljude koji čuju glasove i korisnike psihijatrijskih usluga: online kurs i treninzi u pet gradova.',
    summary_en:
      'Art as a medium of support for voice hearers and psychiatric service users: an online course and training in five cities.',
    body_bs:
      'Dvogodišnji projekat na polju mentalnog zdravlja i obrazovanja odraslih sa pet partnerskih zemalja. Rezultat je besplatni online kurs o korištenju umjetnosti u radu sa ljudima, te treninzi uživo u Sarajevu, Banjoj Luci, Rijeci, Londonu i Parizu sa više od 100 učesnika.',
    body_en:
      'A two-year mental health and adult education project with five partner countries. It produced a free online course on using art in work with people, and in-person training in Sarajevo, Banja Luka, Rijeka, London and Paris with more than 100 participants.',
  },
  {
    slug: 'mad-balkans',
    status: 'completed',
    // Demo photos from Općina Centar's report on Tavan's Mad Balkans workshop (March 2025);
    // replace them with Tavan's own before the site goes live (#12).
    image_url: '/images/demo/mad-balkans-figures.jpg',
    funder: 'EU, Creative Europe',
    years: null,
    title_bs: 'Mad Balkans – Transforming psychiatry through art',
    title_en: 'Mad Balkans – Transforming psychiatry through art',
    summary_bs:
      'Socijalna inkluzija korisnika psihijatrijskih usluga kroz zajedničko umjetničko stvaralaštvo, sa članovima BHVN-a i Univerzitetom OsloMet.',
    summary_en:
      'Social inclusion of psychiatric service users through shared artistic work, with members of the Balkan Hearing Voices Network and OsloMet University.',
    body_bs:
      'Dvogodišnji projekat realizovan sa ostalim članovima Balkanske mreže za čujenje glasova, Univerzitetom OsloMet (Norveška) i 10 pridruženih partnerskih institucija. Cilj je bio socijalna inkluzija i bolji kvalitet života korisnika psihijatrijskih usluga kroz umjetničko stvaralaštvo, dijalog i zajedničku produkciju sa profesionalnim umjetnicima. Tavan je radio na kolekciji ličnih priča koja uskoro izlazi.',
    body_en:
      'A two-year project with the other members of the Balkan Hearing Voices Network, OsloMet University (Norway) and 10 associated partner institutions. The aim was social inclusion and a better quality of life for psychiatric service users through making art, dialogue and joint production with professional artists. Tavan worked on a collection of personal stories, to be published soon.',
  },
];

export const posts = [
  {
    kind: 'text',
    slug: 'stepenice-na-tavan',
    category: 'poetry',
    image_url: '/images/demo/mad-balkans-collage.jpg',
    author: 'A. H.',
    featured: 1,
    published_at: '2026-12-10',
    title_bs: 'Stepenice na tavan',
    title_en: 'The stairs to the attic',
    excerpt_bs: 'Pjesma iz književne grupe. Primjer teksta.',
    excerpt_en: 'A poem from the literary group. Example text.',
    body_bs:
      'Svaka stepenica\nima svoj zvuk.\nPrva škripi,\ndruga šuti,\ntreća pita gdje ideš.\n\nGore je prašina\ni prozor okrenut nebu.\nNiko ne pita\nšta si čuo noćas.\n\nSjednemo.\nNeko donese čaj.\nGlasovi su tu,\nali i mi smo.',
    body_en:
      'Every step\nhas its own sound.\nThe first one creaks,\nthe second keeps quiet,\nthe third asks where you are going.\n\nUpstairs there is dust\nand a window facing the sky.\nNobody asks\nwhat you heard last night.\n\nWe sit down.\nSomeone brings tea.\nThe voices are here,\nbut so are we.',
  },
  {
    kind: 'text',
    slug: 'utorak-cetiri-sata',
    // Demo image: „Pokret“ by Alem Đapo, from Tavan's catalogue „Naši identiteti“ (2024); confirm with Tavan (#12).
    image_url: '/images/demo/nasi-identiteti-pokret.jpg',
    category: 'prose',
    author: 'M. K.',
    featured: 1,
    published_at: '2026-11-26',
    title_bs: 'Utorak, četiri sata',
    title_en: 'Tuesday, four o’clock',
    excerpt_bs: 'Kratka proza o dolasku na prvu grupu. Primjer teksta.',
    excerpt_en: 'Short prose about coming to a first group meeting. Example text.',
    body_bs:
      'Došla sam dvadeset minuta ranije i obišla blok dva puta. Na vratima je pisalo samo ime ulice i broj, ništa o tome šta se unutra dešava. To mi se svidjelo.\n\nGore je bilo osam stolica u krugu i jedna viška. Niko nije tražio da se predstavim. Žena pored mene pričala je o paradajzu koji joj ove godine nije uspio, i svi su slušali kao da je to važno. Bilo je važno.\n\nKad je došao red na mene, rekla sam da danas samo slušam. Neko je klimnuo. To je bilo sve. Sljedećeg utorka došla sam pet minuta ranije.',
    body_en:
      'I arrived twenty minutes early and walked around the block twice. The door showed only the street name and the number, nothing about what happens inside. I liked that.\n\nUpstairs there were eight chairs in a circle and one spare. Nobody asked me to introduce myself. The woman next to me talked about her tomatoes, which had not done well this year, and everyone listened as if it mattered. It did.\n\nWhen it was my turn, I said that today I would only listen. Someone nodded. That was all. The next Tuesday I arrived five minutes early.',
  },
  {
    kind: 'text',
    slug: 'glasovi-nisu-neprijatelji',
    // Demo image: an untitled work by Nejla Đikić, from Tavan's catalogue „Naši identiteti“ (2024); confirm with Tavan (#12).
    image_url: '/images/demo/nasi-identiteti-dikic.jpg',
    category: 'essay',
    author: 'Z. J.',
    featured: 1,
    published_at: '2026-11-12',
    title_bs: 'Glasovi nisu neprijatelji',
    title_en: 'Voices are not the enemy',
    excerpt_bs: 'Esej o pristupu Hearing Voices i zašto o glasovima pričamo otvoreno. Primjer teksta.',
    excerpt_en: 'An essay on the Hearing Voices approach and why we talk about voices openly. Example text.',
    body_bs:
      'Mnogi ljudi čuju glasove koje drugi ne čuju. Za neke su ti glasovi tihi i rijetki, za druge glasni i stalni. Dugo je jedini odgovor bio da ih treba utišati.\n\nPristup Hearing Voices polazi od drugačijeg pitanja: šta glasovi govore, kada se javljaju i šta bi osobi pomoglo da s njima živi. Odgovore ne daje stručnjak sam, nego zajedno s osobom koja glasove čuje.\n\nU Tavanu o glasovima pričamo otvoreno, bez straha od etikete. Neko ih je čuo trideset godina, neko tek prošle zime. Iskustvo jednih postaje znanje drugih. To je ono što zovemo stručnošću po iskustvu.',
    body_en:
      'Many people hear voices that others do not hear. For some the voices are quiet and rare, for others loud and constant. For a long time the only answer was to silence them.\n\nThe Hearing Voices approach starts from a different question: what do the voices say, when do they come, and what would help the person live with them. The answers are not given by a professional alone, but worked out with the person who hears the voices.\n\nAt Tavan we talk about voices openly, without fear of a label. Some of us have heard them for thirty years, some only since last winter. One person’s experience becomes another’s knowledge. This is what we call expertise by experience.',
  },
  {
    kind: 'news',
    slug: 'balkan-recovery-college-prva-godina',
    // Demo image: „Život nije dječija igra“ by an anonymous member, from Tavan's catalogue „Naši identiteti“ (2024); confirm with Tavan (#12).
    image_url: '/images/demo/nasi-identiteti-zivot-nije-djecija-igra.jpg',
    category: 'news',
    author: null,
    featured: 1,
    published_at: '2026-12-15',
    title_bs: 'Balkan Recovery College: završena prva godina',
    title_en: 'Balkan Recovery College: first year completed',
    excerpt_bs: 'Projekat koji je počeo u januaru 2025. ulazi u drugu godinu.',
    excerpt_en: 'The project that started in January 2025 enters its second year.',
    body_bs:
      'Projekat Balkan Recovery College, koji vodimo sa partnerima iz Srbije, Hrvatske, Slovenije i Velike Britanije, ulazi u drugu godinu. Više o projektu pročitajte na stranici projekta.',
    body_en:
      'Balkan Recovery College, which we run with partners from Serbia, Croatia, Slovenia and the United Kingdom, is entering its second year. Read more on the project page.',
  },
  {
    kind: 'news',
    slug: 'vise-od-150-grupnih-susreta',
    // Demo image: „Moj svijet“ by E. H., from Tavan's catalogue „Naši identiteti“ (2024); confirm with Tavan (#12).
    image_url: '/images/demo/nasi-identiteti-moj-svijet.jpg',
    category: 'news',
    author: null,
    featured: 1,
    published_at: '2026-01-20',
    title_bs: 'Više od 150 grupnih susreta u 2025.',
    title_en: 'More than 150 group meetings in 2025',
    excerpt_bs: 'Tavan zajednica ima više od 50 članova i njihovih porodica.',
    excerpt_en: 'The Tavan community has more than 50 members and their families.',
    body_bs:
      'U 2025. godini održali smo više od 150 grupnih susreta. Tavan zajednica ima više od 50 članova i njihovih porodica, a nove ljude primamo stalno.',
    body_en:
      'In 2025 we held more than 150 group meetings. The Tavan community has more than 50 members and their families, and new people join all the time.',
  },
  {
    kind: 'news',
    slug: 'nova-grupa-za-porodice',
    // Demo image: the graphic „Podrška u Tavanu je besplatna za sve!“, from Tavan's Facebook page (2026); confirm with Tavan (#12).
    image_url: '/images/demo/facebook-podrska-besplatna.jpg',
    category: 'news',
    author: null,
    featured: 0,
    published_at: '2025-10-01',
    title_bs: 'Nova grupa za članove porodice',
    title_en: 'A new group for family members',
    excerpt_bs: 'Uz tri grupe samopodrške, sada se sastaje i grupa za porodice.',
    excerpt_en: 'Alongside the three self-help groups, a group for families now meets too.',
    body_bs:
      'Uz tri grupe samopodrške koje se održavaju već devet godina, pokrenuli smo grupu za članove porodice. Za informacije o terminima zakažite upoznavanje.',
    body_en:
      'Alongside the three self-help groups that have met for nine years, we started a group for family members. Book an introductory meeting for the schedule.',
  },
  {
    kind: 'news',
    slug: 'art-of-voices-online-kurs',
    // Demo image: crochet work from a workshop, from Tavan's Facebook page (2026); confirm with Tavan (#12).
    image_url: '/images/demo/facebook-heklanje.jpg',
    category: 'news',
    author: null,
    featured: 0,
    published_at: '2025-06-10',
    title_bs: 'Kurs „Art of Voices“ dostupan je besplatno',
    title_en: 'The “Art of Voices” course is free to take',
    excerpt_bs: 'Online kurs o korištenju umjetnosti u radu sa ljudima.',
    excerpt_en: 'An online course on using art in work with people.',
    body_bs:
      'Online kurs „Art of Voices“ o korištenju umjetnosti u radu sa ljudima dostupan je besplatno svima koje zanima.',
    body_en: 'The online course “Art of Voices”, on using art in work with people, is free for anyone interested.',
  },
  {
    kind: 'news',
    slug: 'katalog-nasi-identiteti',
    // Demo image: the catalogue cover, from Tavan's catalogue „Naši identiteti“ (2024); confirm with Tavan (#12).
    image_url: '/images/demo/nasi-identiteti-cover.jpg',
    category: 'event',
    author: null,
    featured: 0,
    published_at: '2025-03-05',
    title_bs: 'Katalog „Naši identiteti“ online',
    title_en: '“Our Identities” catalogue online',
    excerpt_bs: '25 djela u kombinovanoj tehnici sa izložbe u Historijskom muzeju BiH.',
    excerpt_en: '25 mixed-media works from the exhibition at the History Museum of BiH.',
    body_bs:
      'Kolekcija „Naši identiteti“ od 25 djela u kombinovanoj tehnici, izložena u Historijskom muzeju Bosne i Hercegovine, dostupna je i u online katalogu.',
    body_en:
      'The “Our Identities” collection of 25 mixed-media works, shown at the History Museum of Bosnia and Herzegovina, is also available as an online catalogue.',
  },
];
