export const companions = [
  {
    id: "popcorn-guru",
    pl: { name: "Popcornowy Guru", bio: "Spokojnie znosi każdy zwrot akcji. Chyba że popcorn skończy się przed zwiastunami.", line: "Popcorn gotowy. Pora na ten film!" },
    en: { name: "Popcorn Guru", bio: "Unfazed by any plot twist. Unless the popcorn runs out before the trailers.", line: "Popcorn’s ready. Let’s watch this!" }
  },
  {
    id: "couch-critic",
    pl: { name: "Kanapowy Krytyk", bio: "Wystawia filmom surowe oceny. Za to własnej kanapie konsekwentnie daje 10/10.", line: "Z kanapy wygląda obiecująco." },
    en: { name: "Couch Critic", bio: "A tough grader. Somehow the couch has scored a perfect ten every time.", line: "Looks promising from the couch." }
  },
  {
    id: "night-owl",
    pl: { name: "Nocny Marek", bio: "Po północy mówi «jeszcze jeden odcinek». Nad ranem zdarza mu się dodać «drugiego sezonu».", line: "I tak jeszcze nie śpisz. Włączamy?" },
    en: { name: "Night Owl", bio: "At midnight it’s ‘one more episode’. By sunrise the second season is over.", line: "You’re still up anyway. Shall we?" }
  },
  {
    id: "projector",
    pl: { name: "Pan Projektor", bio: "Ma jedno oko, ale wypatrzy każdy błąd w kadrze. O swoim kablu potyka się codziennie.", line: "Światła w dół. Puszczam film!" },
    en: { name: "Mr. Projector", bio: "Spots every continuity error with one eye. Still trips over his own cable daily.", line: "Lights down. Roll the film!" }
  },
  {
    id: "cat-3d",
    pl: { name: "Kot 3D", bio: "W 3D interesuje go głównie pudło po okularach. Ogląda z niego i syczy na reklamy.", line: "Okulary mam. A Ty masz przekąski?" },
    en: { name: "3D Cat", bio: "The best part of 3D is the box the glasses came in. That’s where he sits and hisses at the ads.", line: "I’ve got my glasses. Got snacks?" }
  },
  {
    id: "ticket",
    pl: { name: "Bilecik", bio: "Załatwi Ci najlepsze miejsce na kanapie. Nawet jeśli mieszkasz sam, twierdzi, że to po znajomości.", line: "Dla Ciebie najlepsze miejsce na sali." },
    en: { name: "Stubby", bio: "Gets you the best seat on the couch. Even if you live alone, he swears he pulled strings.", line: "Best seat in the house, just for you." }
  },
  {
    id: "sleepy-bear",
    pl: { name: "Miś Drzemka", bio: "Zasypia przy logo wytwórni. Rano ocenia głośność filmu i wygodę poduszki.", line: "Obudź mnie przed napisami." },
    en: { name: "Dozy Bear", bio: "Nods off during the studio logo. Reviews the volume and pillow comfort in the morning.", line: "Wake me before the credits." }
  },
  {
    id: "remote",
    pl: { name: "Pilot Pirat", bio: "Szuka skarbów między poduszkami. Jak dotąd zdobył trzy chipsy i złotówkę.", line: "Znalazłem skarb! Jest na Twojej liście." },
    en: { name: "Remote Raider", bio: "Hunts for treasure between the cushions. Current bounty: three chips and a loose coin.", line: "Found treasure! It’s on your list." }
  },
  {
    id: "ghost",
    pl: { name: "Duszek Kina", bio: "W horrorach kibicuje duchom. Lubi potem tłumaczyć, że to jego kuzyn i na co dzień jest miły.", line: "Buu! To tylko początek seansu." },
    en: { name: "Cinema Ghost", bio: "Roots for the ghosts in horror films. Insists that’s his cousin and he’s actually quite nice.", line: "Boo! That’s just the opening scene." }
  },
  {
    id: "director",
    pl: { name: "Reżyser Rolka", bio: "Kręci artystyczne filmy o otwieraniu lodówki. Nie wyszedł jeszcze poza wersję reżyserską.", line: "I… akcja! Ten tytuł biorę na dziś." },
    en: { name: "Director Reel", bio: "Makes arthouse films about opening the fridge. So far everything is still a director’s cut.", line: "And… action! This is tonight’s pick." }
  }
];

export const balconyCompanion = {
  id: "balcony-raccoon",
  pl: { name: "Szop z Loży", bio: "Udaje, że ma rezerwację. Wchodzi bocznymi drzwiami i wynosi popcorn w cylindrze.", line: "Loża gotowa. Popcornu oficjalnie nie widziałem." },
  en: { name: "Balcony Raccoon", bio: "Claims he has a reservation. Slips in through the side door and smuggles popcorn out in his top hat.", line: "Balcony's ready. Officially, I never saw the popcorn." }
};

export const companionLevelLines = {
  "popcorn-guru": { pl: "Awans! Przysięgam, że punkty nie są z popcornu. Sprawdzałem.", en: "A promotion! Those points aren’t made of popcorn. I checked." },
  "couch-critic": { pl: "Awans. Nadal uważam, że książka była lepsza.", en: "You levelled up. I still think the book was better." },
  "night-owl": { pl: "Awans! Świętujemy krótkim seansem. Cztery odcinki, góra pięć.", en: "A promotion! Let’s celebrate with four episodes. Five, tops." },
  projector: { pl: "Awans! Gdybym miał dwoje oczu, poleciałyby dwie łzy.", en: "A promotion! If I had two eyes, I’d shed two tears." },
  "cat-3d": { pl: "Gratulacje. Karton po nagrodzie oczywiście jest mój.", en: "Congratulations. I’ll have the box the prize came in." },
  ticket: { pl: "Awans. Przełożyłem Cię bliżej ekranu. Tak, w Twoim salonie.", en: "You moved up. I got you closer to the screen. In your own living room, yes." },
  "sleepy-bear": { pl: "Awans? Wiedziałem. Tylko zamknąłem oczy na czas przemowy.", en: "You levelled up? I knew. I just shut my eyes for the speech." },
  remote: { pl: "Nowy poziom! Nagroda czeka pod lewą poduszką. Uważaj na chipsy.", en: "New level! Your prize is under the left cushion. Watch out for chips." },
  ghost: { pl: "Awans! Aż mi ciarki przeszły po czymś, czego nie mam.", en: "A promotion! I felt a chill down the spine I don’t have." },
  director: { pl: "Scena awansu wyszła idealnie. Dla pewności zrobimy jeszcze czternaście dubli.", en: "The promotion scene was perfect. Let’s do fourteen more takes to be safe." },
  "balcony-raccoon": { pl: "Witaj w loży. Hasło brzmi „nic nie szeleści”. Nigdy go nie przestrzegam.", en: "Welcome to the balcony. The password is ‘no rustling’. I never follow it." }
};

export function findCompanion(id) {
  return id === balconyCompanion.id ? balconyCompanion : companions.find((companion) => companion.id === id) ?? null;
}
