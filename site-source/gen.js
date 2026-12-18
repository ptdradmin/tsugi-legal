#!/usr/bin/env node
// One-time authoring aid: generates the new index.html from structured content.
// Not part of the ongoing build pipeline (build.js still does the daily data injection).
import fs from 'fs';

const CATS = [
  { key: 'anime',   num: '01', hue: 'anime' },
  { key: 'manga',   num: '02', hue: 'manga' },
  { key: 'manhwa',  num: '03', hue: 'manhwa' },
  { key: 'manhua',  num: '04', hue: 'manhua' },
  { key: 'webtoon', num: '05', hue: 'webtoon' },
  { key: 'series',  num: '06', hue: 'series' },
  { key: 'drama',   num: '07', hue: 'drama' },
  { key: 'movie',   num: '08', hue: 'movie' },
  { key: 'game',    num: '09', hue: 'game' },
];
// keys above match build.js's `categories` map exactly so the dynamic injection (data-catkey)
// lands in the right strip. Comics (manga/manhwa/manhua/webtoon) have no release dates, so their
// strip shows trending ongoing titles under a "popular" pill instead of "upcoming".

// Same map as build.js / pages.js / app.js (CAT_SLUGS) — keep in sync.
const CAT_SLUGS = { anime: 'anime', manga: 'manga', manhwa: 'manhwa', manhua: 'manhua', webtoon: 'webtoon', series: 'series', drama: 'dramas', movie: 'films', game: 'jeux' };
const LANG_PREFIX = { fr: '', en: '/en', nl: '/nl' };
const catUrl = (key, lang) => `${LANG_PREFIX[lang]}/${CAT_SLUGS[key]}/`;
// Each home page (/, /en/, /nl/) shows one language: its sections get clean anchors (/en/#faq).
let CUR = 'fr';
const sid = (name, lang) => lang === CUR ? name : `${name}-${lang}`;

const T = {
  fr: {
    nav: ['Catégories', 'Fonctionnalités', 'FAQ', 'Confidentialité'],
    heroTitle: ['Toutes vos prochaines sorties,', 'dans une seule liste'],
    heroBody: "Anime, manga, manhwa, manhua, webtoons, séries, dramas, films et jeux. TSUGI montre ce qui sort et quand, et vous prévient le jour de la sortie.",
    heroNote: 'Gratuit sur Android · App Store bientôt',
    progTitle: 'Prochaines sorties', progNote: 'mis à jour chaque jour', cdPrefix: 'J-',
    ctaPlay: 'Voir sur Google Play', appStoreSoon: 'App Store — bientôt', ctaCats: 'Voir les catégories',
    catsKicker: 'Catégories', catsTitle: 'Neuf catégories, un seul calendrier',
    catsBody: "Chaque univers a ses sources et ses dates. TSUGI les rassemble et les suit avec les mêmes outils.",
    cats: {
      anime: ['Anime', 'Saisons, films et OAV, épisode par épisode'],
      manga: ['Manga', 'Chapitres lus, séries en cours ou terminées'],
      manhwa: ['Manhwa', 'Webtoons coréens, du one-shot à la série longue'],
      manhua: ['Manhua', 'Bande dessinée chinoise, cultivation et fantasy'],
      webtoon: ['Webtoon', 'Format vertical, au fil des sorties'],
      series: ['Séries', 'Renouvellements suivis, même quand une date change'],
      drama: ['Dramas', 'Séries et films coréens, japonais et chinois'],
      movie: ['Films', 'Au cinéma et en streaming, en Belgique et en France'],
      game: ['Jeux', "Dates confirmées, jusqu'à plusieurs années à l'avance"],
    },
    upcomingLabel: 'À venir', popularLabel: 'Populaire', seeMore: 'Voir plus', backCat: 'Toute la catégorie', synopsis: 'Synopsis', source: 'Voir la source', follow: 'Suivre dans l’app', notFound: 'Annonce introuvable.', world: 'Sorties dans le monde', worldNote: 'Date de première sortie dans chaque pays', continents: { eu: 'Europe', am: 'Amériques', as: 'Asie', oc: 'Océanie', af: 'Afrique & Moyen-Orient' }, kinds: { cinema: 'Au cinéma', streaming: 'En streaming', series: 'Séries', film: 'Films' }, filterAll: 'Tout', backHome: 'Accueil', prev: 'Précédent', next: 'Suivant', pageOf: 'Page {p} sur {n}', emptyCat: 'Aucune annonce pour le moment.',
    featKicker: "L'app", featTitle: 'Pour ne plus rater une sortie',
    feats: [
      ['Alertes de sortie', "Un nouvel épisode, chapitre ou une nouvelle saison sort ? TSUGI vous notifie directement, sans avoir à vérifier dix sites."],
      ['Bibliothèque personnelle', "Progression épisode par épisode ou chapitre par chapitre, statut de suivi et note sur 5 étoiles pour chaque titre."],
      ['Synchronisé partout', "Votre liste vous suit d'un appareil à l'autre, en continu, sans rien faire de plus."],
      ['Filtres avancés', "Genre, statut de diffusion, recherche par titre — sur chaque catégorie, pour retrouver exactement ce que vous cherchez."],
      ['Recherche et suggestions', "Cherchez en langage courant et recevez des suggestions parmi les sorties à venir, selon ce que vous suivez déjà."],
    ],
    faqKicker: 'Questions fréquentes', faqTitle: 'Ce qu’on nous demande le plus',
    faqs: [
      ['Est-ce que TSUGI est gratuit ?', "Oui. Toutes les fonctions essentielles (flux, calendrier, suivi, recherche, Top 100) sont gratuites. Un abonnement Premium facultatif est proposé pour soutenir le projet."],
      ['Ai-je besoin d’un compte ?', "Non, l'app fonctionne en mode invité. Un compte gratuit sert uniquement à synchroniser votre liste entre appareils et à voter au Top 100."],
      ['Comment marche la liste de suivi ?', "Touchez l'icône signet sur n'importe quelle fiche pour l'ajouter à votre bibliothèque. Vous la retrouvez dans l'onglet Bibliothèque, et elle se synchronise dans le cloud si vous êtes connecté."],
      ['Puis-je lire des mangas ou regarder des animes ici ?', "Non. TSUGI est un agrégateur d'informations et un calendrier de sorties. Chaque fiche vous oriente vers les plateformes officielles via la section « Où regarder »."],
      ['Que contient l’abonnement Premium ?', "Le Premium est un soutien optionnel au développement. Le paiement est traité de façon sécurisée par Google Play Billing et rattaché à votre compte ; aucune donnée bancaire ne transite par TSUGI."],
      ['Comment fonctionne le Top 100 ?', "C'est un classement communautaire : chaque utilisateur connecté peut voter une fois par titre. Les compteurs sont mis à jour en temps réel via Supabase."],
      ["L'application fonctionne-t-elle hors connexion ?", "Votre liste suivie et vos réglages restent accessibles hors ligne. La recherche, le calendrier et l'actualité nécessitent une connexion internet."],
      ['Mes données sont-elles en sécurité ?', "Oui : stockage local chiffré (AES-256), transferts en HTTPS, et isolation par utilisateur (RLS) côté serveur. Aucune publicité ni traqueur."],
      ["D'où viennent les données ?", "Les épisodes d'anime viennent d'AniList et de MyAnimeList (Jikan), les chapitres de manga/manhwa/manhua/webtoon de MangaDex, les films de TMDB, les séries de TMDB et TVMaze, et les jeux d'IGDB."],
      ['Comment supprimer mon compte ?', "Depuis Réglages › Compte › Supprimer le compte. Toutes vos données (liste, votes, abonnement) sont définitivement effacées de nos serveurs."],
      ['Comment activer les notifications ?', "Dans Réglages › Notifications, activez les alertes souhaitées et accordez la permission Android. TSUGI vérifie alors périodiquement les nouveautés de vos titres suivis."],
      ['Comment souscrire ou résilier le Premium ?', "Depuis Réglages › Premium (vous devez être connecté). La résiliation se fait à tout moment depuis Google Play › Abonnements ; l'abonnement reste actif jusqu'à la fin de la période payée."],
    ],
    joinTitle: 'Rejoignez TSUGI', joinBody: 'Une seule liste pour tout ce que vous attendez',
    ctaContact: 'Nous contacter',
    footLinks: ['FAQ', 'Politique de confidentialité', 'Conditions d’utilisation', 'Mentions légales', 'Cookies et vie privée'],
  },
  en: {
    nav: ['Categories', 'Features', 'FAQ', 'Privacy'],
    heroTitle: ["Every release you're waiting for,", 'in one list'],
    heroBody: "Anime, manga, manhwa, manhua, webtoons, series, dramas, movies and games. TSUGI shows what comes out and when, and tells you on release day.",
    heroNote: 'Free on Android · App Store coming soon',
    progTitle: 'Coming up', progNote: 'updated daily', cdPrefix: 'D-',
    ctaPlay: 'Get it on Google Play', appStoreSoon: 'App Store — coming soon', ctaCats: 'View categories',
    catsKicker: 'Categories', catsTitle: 'Nine categories, one calendar',
    catsBody: "Every fandom has its own sources and dates. TSUGI brings them together and tracks them with the same tools.",
    cats: {
      anime: ['Anime', 'Seasons, movies and OVAs, episode by episode'],
      manga: ['Manga', 'Chapters read, series ongoing or completed'],
      manhwa: ['Manhwa', 'Korean webtoons, from one-shots to long series'],
      manhua: ['Manhua', 'Chinese comics, cultivation and fantasy'],
      webtoon: ['Webtoon', 'Vertical format, as new episodes drop'],
      series: ['Series', 'Renewals tracked, even when a date changes'],
      drama: ['Dramas', 'Korean, Japanese and Chinese series and films'],
      movie: ['Movies', 'In cinemas and on streaming, in Belgium and France'],
      game: ['Games', 'Confirmed dates, even years ahead'],
    },
    upcomingLabel: 'Upcoming', popularLabel: 'Popular', seeMore: 'See more', backCat: 'Whole category', synopsis: 'Synopsis', source: 'View source', follow: 'Follow it in the app', notFound: 'Announcement not found.', world: 'Release around the world', worldNote: 'First release date in each country', continents: { eu: 'Europe', am: 'Americas', as: 'Asia', oc: 'Oceania', af: 'Africa & Middle East' }, kinds: { cinema: 'In cinemas', streaming: 'Streaming', series: 'Series', film: 'Films' }, filterAll: 'All', backHome: 'Home', prev: 'Previous', next: 'Next', pageOf: 'Page {p} of {n}', emptyCat: 'Nothing announced yet.',
    featKicker: 'The app', featTitle: 'So you never miss a release',
    feats: [
      ['Release alerts', 'A new episode, chapter, or season drops? TSUGI notifies you directly — no need to check ten different sites.'],
      ['Personal library', 'Episode-by-episode or chapter-by-chapter progress, tracking status, and a 5-star rating for every title.'],
      ['Synced everywhere', 'Your list follows you from one device to the next, automatically, with nothing extra to do.'],
      ['Advanced filters', "Genre, airing status, title search — on every category, so you find exactly what you're looking for."],
      ['Search and suggestions', 'Search in plain words and get suggestions among upcoming releases, based on what you already follow.'],
    ],
    faqKicker: 'Frequently asked', faqTitle: 'What people ask us the most',
    faqs: [
      ['Is TSUGI free?', 'Yes. All the essential features (feed, calendar, tracking, search, Top 100) are free. An optional Premium subscription is available to support the project.'],
      ['Do I need an account?', 'No, the app works in guest mode. A free account is only needed to sync your list across devices and to vote in the Top 100.'],
      ['How does the tracking list work?', "Tap the bookmark icon on any title to add it to your library. You'll find it under the Library tab, and it syncs to the cloud if you're signed in."],
      ['Can I read manga or watch anime here?', 'No. TSUGI is an information aggregator and release calendar. Every title page points you to official platforms via the "Where to watch" section.'],
      ["What's included in Premium?", 'Premium is an optional way to support development. Payment is processed securely by Google Play Billing and tied to your account; no payment data ever passes through TSUGI.'],
      ['How does the Top 100 work?', "It's a community ranking: every signed-in user can vote once per title. Counts update in real time via Supabase."],
      ['Does the app work offline?', 'Your tracked list and settings stay available offline. Search, calendar, and news require an internet connection.'],
      ['Is my data safe?', 'Yes: encrypted local storage (AES-256), HTTPS transfers, and per-user isolation (RLS) server-side. No ads, no trackers.'],
      ['Where does the data come from?', 'Anime episodes come from AniList and MyAnimeList (Jikan), manga/manhwa/manhua/webtoon chapters from MangaDex, movies from TMDB, series from TMDB and TVMaze, and games from IGDB.'],
      ['How do I delete my account?', 'From Settings › Account › Delete account. All your data (list, votes, subscription) is permanently erased from our servers.'],
      ['How do I enable notifications?', 'In Settings › Notifications, turn on the alerts you want and grant the Android permission. TSUGI then periodically checks for updates on your tracked titles.'],
      ['How do I subscribe or cancel Premium?', "From Settings › Premium (you need to be signed in). Cancel anytime from Google Play › Subscriptions; your subscription stays active until the end of the paid period."],
    ],
    joinTitle: 'Join TSUGI', joinBody: "One list for everything you're waiting for",
    ctaContact: 'Contact us',
    footLinks: ['FAQ', 'Privacy Policy', 'Terms of Use', 'Legal notices', 'Cookies and privacy'],
  },
  nl: {
    nav: ['Categorieën', 'Functies', 'FAQ', 'Privacy'],
    heroTitle: ['Al je komende releases,', 'in één lijst'],
    heroBody: 'Anime, manga, manhwa, manhua, webtoons, series, dramas, films en games. TSUGI toont wat er uitkomt en wanneer, en laat het je weten op de dag zelf.',
    heroNote: 'Gratis op Android · App Store binnenkort',
    progTitle: 'Binnenkort', progNote: 'dagelijks bijgewerkt', cdPrefix: 'D-',
    ctaPlay: 'Verkrijgbaar via Google Play', appStoreSoon: 'App Store — binnenkort', ctaCats: 'Bekijk categorieën',
    catsKicker: 'Categorieën', catsTitle: 'Negen categorieën, één kalender',
    catsBody: 'Elke fandom heeft eigen bronnen en data. TSUGI brengt ze samen en volgt ze met dezelfde tools.',
    cats: {
      anime: ['Anime', "Seizoenen, films en OVA's, episode per episode"],
      manga: ['Manga', 'Gelezen hoofdstukken, lopende of afgeronde series'],
      manhwa: ['Manhwa', 'Koreaanse webtoons, van oneshot tot lange serie'],
      manhua: ['Manhua', 'Chinese strips, cultivation en fantasy'],
      webtoon: ['Webtoon', 'Verticaal formaat, bij elke nieuwe release'],
      series: ['Series', 'Verlengingen gevolgd, ook als een datum verandert'],
      drama: ['Dramas', 'Koreaanse, Japanse en Chinese series en films'],
      movie: ['Films', 'In de bioscoop en op streaming, in België en Frankrijk'],
      game: ['Games', 'Bevestigde data, zelfs jaren vooruit'],
    },
    upcomingLabel: 'Binnenkort', popularLabel: 'Populair', seeMore: 'Meer zien', backCat: 'Hele categorie', synopsis: 'Synopsis', source: 'Bron bekijken', follow: 'Volg het in de app', notFound: 'Aankondiging niet gevonden.', world: 'Releases wereldwijd', worldNote: 'Eerste releasedatum per land', continents: { eu: 'Europa', am: 'Amerika', as: 'Azië', oc: 'Oceanië', af: 'Afrika & Midden-Oosten' }, kinds: { cinema: 'In de bioscoop', streaming: 'Streaming', series: 'Series', film: 'Films' }, filterAll: 'Alles', backHome: 'Home', prev: 'Vorige', next: 'Volgende', pageOf: 'Pagina {p} van {n}', emptyCat: 'Nog niets aangekondigd.',
    featKicker: 'De app', featTitle: 'Zodat je nooit meer een release mist',
    feats: [
      ['Releasemeldingen', 'Een nieuwe episode, hoofdstuk of seizoen verschijnt? TSUGI stuurt je direct een melding — geen tien sites meer checken.'],
      ['Persoonlijke bibliotheek', 'Voortgang per episode of hoofdstuk, volgstatus en een beoordeling van 5 sterren per titel.'],
      ['Overal gesynchroniseerd', 'Je lijst volgt je van het ene apparaat naar het andere, automatisch, zonder extra moeite.'],
      ['Geavanceerde filters', 'Genre, uitzendstatus, titel zoeken — bij elke categorie, zodat je precies vindt wat je zoekt.'],
      ['Zoeken en suggesties', 'Zoek in gewone taal en krijg suggesties uit de komende releases, op basis van wat je al volgt.'],
    ],
    faqKicker: 'Veelgestelde vragen', faqTitle: 'Wat we het meest gevraagd krijgen',
    faqs: [
      ['Is TSUGI gratis?', 'Ja. Alle essentiële functies (feed, kalender, volgen, zoeken, Top 100) zijn gratis. Een optioneel Premium-abonnement is beschikbaar om het project te steunen.'],
      ['Heb ik een account nodig?', 'Nee, de app werkt in gastmodus. Een gratis account is alleen nodig om je lijst tussen apparaten te synchroniseren en te stemmen in de Top 100.'],
      ['Hoe werkt de volglijst?', 'Tik op het bladwijzericoon op een titel om deze aan je bibliotheek toe te voegen. Je vindt hem terug onder het tabblad Bibliotheek, en hij synchroniseert naar de cloud als je bent ingelogd.'],
      ['Kan ik hier manga lezen of anime kijken?', 'Nee. TSUGI is een informatie-aggregator en releasekalender. Elke titelpagina verwijst je naar officiële platforms via de sectie "Waar te kijken".'],
      ['Wat zit er in het Premium-abonnement?', 'Premium is een optionele steun aan de ontwikkeling. Betaling wordt veilig verwerkt via Google Play Billing en gekoppeld aan je account; er gaan nooit betaalgegevens via TSUGI.'],
      ['Hoe werkt de Top 100?', 'Het is een community-ranking: elke ingelogde gebruiker kan één keer per titel stemmen. Tellers worden in realtime bijgewerkt via Supabase.'],
      ['Werkt de app offline?', 'Je volglijst en instellingen blijven offline beschikbaar. Zoeken, kalender en nieuws vereisen een internetverbinding.'],
      ['Zijn mijn gegevens veilig?', 'Ja: versleutelde lokale opslag (AES-256), HTTPS-overdracht, en isolatie per gebruiker (RLS) op de server. Geen advertenties, geen trackers.'],
      ['Waar komen de gegevens vandaan?', 'Anime-episodes komen van AniList en MyAnimeList (Jikan), manga/manhwa/manhua/webtoon-hoofdstukken van MangaDex, films van TMDB, series van TMDB en TVMaze, en games van IGDB.'],
      ['Hoe verwijder ik mijn account?', 'Via Instellingen › Account › Account verwijderen. Al je gegevens (lijst, stemmen, abonnement) worden definitief van onze servers gewist.'],
      ['Hoe activeer ik meldingen?', 'Zet in Instellingen › Meldingen de gewenste meldingen aan en geef de Android-toestemming. TSUGI controleert dan periodiek op nieuws over je gevolgde titels.'],
      ['Hoe neem of zeg ik Premium op?', 'Via Instellingen › Premium (je moet ingelogd zijn). Opzeggen kan op elk moment via Google Play › Abonnementen; het abonnement blijft actief tot het einde van de betaalde periode.'],
    ],
    joinTitle: 'Word deel van TSUGI', joinBody: 'Eén lijst voor alles waar je op wacht',
    ctaContact: 'Contacteer ons',
    footLinks: ['FAQ', 'Privacybeleid', 'Gebruiksvoorwaarden', 'Juridische vermeldingen', 'Cookies en privacy'],
  },
};

const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

function navHtml(lang) {
  const t = T[lang];
  return `
    <nav class="nav-links lang-panel lang-panel-${lang}">
      <a href="#${sid('categories', lang)}">${esc(t.nav[0])}</a>
      <a href="#${sid('features', lang)}">${esc(t.nav[1])}</a>
      <a href="#${sid('faq', lang)}">${esc(t.nav[2])}</a>
      <a href="/confidentialite/">${esc(t.nav[3])}</a>
    </nav>`;
}

function heroHtml(lang) {
  const t = T[lang];
  return `
  <section class="hero lang-panel lang-panel-${lang}">
    <div class="hero-copy">
      <h1>${esc(t.heroTitle[0])}<br><span class="second">${esc(t.heroTitle[1])}</span></h1>
      <p class="hero-body">${esc(t.heroBody)}</p>
      <div class="hero-cta">
        <a class="btn btn-primary" href="https://play.google.com/store/apps/details?id=app.tsugi.android">${esc(t.ctaPlay)}</a>
        <a class="btn btn-ghost" href="#${sid('categories', lang)}">${esc(t.ctaCats)}</a>
      </div>
      <p class="hero-note">${esc(t.heroNote)}</p>
    </div>
    <div class="programme" data-reveal>
      <div class="programme-head"><h2>${esc(t.progTitle)}</h2><span>${esc(t.progNote)}</span></div>
      <div class="prog-list" data-proglang="${lang}"></div>
    </div>
  </section>`;
}

function categoriesHtml(lang) {
  const t = T[lang];
  const tiles = CATS.map(c => {
    const [name, desc] = t.cats[c.key];
    return `
        <a class="cat-tile" href="${catUrl(c.key, lang)}">
          <span class="cat-num">${c.num}</span>
          <h3>${esc(name)}</h3>
          <p>${esc(desc)}</p>
          <span class="tile-foot"><span class="tile-count" data-tilekey="${c.key}"></span><span class="tile-more">${esc(t.seeMore)} →</span></span>
          <span class="tile-covers" data-tilekey="${c.key}" aria-hidden="true"></span>
        </a>`;
  }).join('');
  const COMICS = ['manga', 'manhwa', 'manhua', 'webtoon'];
  const strips = CATS.map(c => `
        <div class="cat-strip hue-${c.hue}" id="cat-${c.key}-${lang}">
          <div class="cat-strip-head"><span class="cat-num">${c.num}</span><h3>${esc(t.cats[c.key][0])}</h3><span class="pill">${esc(COMICS.includes(c.key) ? t.popularLabel : t.upcomingLabel)}</span><a class="see-more" href="${catUrl(c.key, lang)}">${esc(t.seeMore)} →</a></div>
          <div class="cat-grid" data-catkey="${c.key}"></div>
        </div>`).join('');
  return `
  <section id="${sid('categories', lang)}" class="lang-panel lang-panel-${lang}">
    <div class="section-head">
      <p class="kicker">${esc(t.catsKicker)}</p>
      <h2>${esc(t.catsTitle)}</h2>
      <p class="section-body">${esc(t.catsBody)}</p>
    </div>
    <div class="cat-bento">${tiles}
    </div>
    <div class="cat-strips">${strips}
    </div>
  </section>`;
}

function featuresHtml(lang) {
  const t = T[lang];
  const cards = t.feats.map((f, i) => `
        <div class="feat-card">
          <div class="num">${String(i + 1).padStart(2, '0')}</div>
          <h3>${esc(f[0])}</h3>
          <p>${esc(f[1])}</p>
        </div>`).join('');
  return `
  <section id="${sid('features', lang)}" class="lang-panel lang-panel-${lang}">
    <div class="section-head">
      <p class="kicker">${esc(t.featKicker)}</p>
      <h2>${esc(t.featTitle)}</h2>
    </div>
    <div class="feat-layout">
      <div class="feat-grid">${cards}
      </div>
      <div class="feat-shots" aria-hidden="true">
        <img src="/img/shot-feed.png" alt="" loading="lazy">
        <img src="/img/shot-calendrier.png" alt="" loading="lazy">
        <img src="/img/shot-maliste.png" alt="" loading="lazy">
      </div>
    </div>
  </section>`;
}

function faqHtml(lang) {
  const t = T[lang];
  const items = t.faqs.map(([q, a]) => `
        <details class="faq-item">
          <summary>${esc(q)}<span class="chev" aria-hidden="true"></span></summary>
          <p>${esc(a)}</p>
        </details>`).join('');
  return `
  <section id="${sid('faq', lang)}" class="lang-panel lang-panel-${lang}">
    <div class="section-head">
      <p class="kicker">${esc(t.faqKicker)}</p>
      <h2>${esc(t.faqTitle)}</h2>
    </div>
    <div class="faq-list">${items}
    </div>
  </section>`;
}

function joinHtml(lang) {
  const t = T[lang];
  return `
  <section class="join lang-panel lang-panel-${lang}">
    <div class="join-card">
      <div><h2>${esc(t.joinTitle)}</h2><p>${esc(t.joinBody)}</p></div>
      <div class="hero-cta">
        <a class="btn btn-primary" href="https://play.google.com/store/apps/details?id=app.tsugi.android">${esc(t.ctaPlay)}</a>
        <a class="btn btn-ghost" href="mailto:contact-tsugi@stud-in.be">${esc(t.ctaContact)}</a>
      </div>
    </div>
  </section>`;
}

function footerBrand(lang) {
  const t = T[lang];
  return `
    <div class="foot-brand lang-panel lang-panel-${lang}">
      <span class="glyph">次</span>
      <span>© <span class="year"></span> TSUGI — <a href="mailto:contact-tsugi@stud-in.be">contact-tsugi@stud-in.be</a></span>
      <nav class="foot-links">
        <a href="#${sid('faq', lang)}">${esc(t.footLinks[0])}</a>
        <a href="/confidentialite/">${esc(t.footLinks[1])}</a>
        <a href="/conditions/">${esc(t.footLinks[2])}</a>
        <a href="/mentions-legales/">${esc(t.footLinks[3])}</a>
        <a href="/cookies/">${esc(t.footLinks[4])}</a>
      </nav>
    </div>`;
}

const langs = ['fr', 'en', 'nl'];
const style = fs.readFileSync(new URL('./style.css', import.meta.url), 'utf-8');

function homeHtml(cur) {
CUR = cur;
return `<!DOCTYPE html><html lang="${cur}"><head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="referrer" content="no-referrer">
<title>TSUGI — Les prochaines sorties anime, manga, séries, films et jeux</title>
<link rel="icon" type="image/svg+xml" href="/img/favicon.svg">
<link rel="icon" type="image/png" sizes="32x32" href="/img/favicon-32.png">
<link rel="icon" type="image/png" sizes="192x192" href="/img/favicon-192.png">
<link rel="apple-touch-icon" href="/img/apple-touch-icon.png">
<meta name="description" content="TSUGI montre ce qui sort et quand : anime, manga, manhwa, manhua, webtoons, séries, dramas, films et jeux, avec une alerte le jour de la sortie.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600&family=Instrument+Serif&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>
${style}
</style>
</head>
<body>

${langs.map(l => `<input type="radio" name="lang" id="lang-${l}"${l === cur ? ' checked' : ''}>`).join('\n')}

<header class="site-nav">
  <a class="brand" href="#top"><span class="glyph">次</span><strong>TSUGI<span class="dot">.</span></strong></a>
${langs.map(navHtml).join('')}
  <div class="nav-right">
    <div class="lang-switch">
      ${langs.map(l => `<a href="${LANG_PREFIX[l]}/"${l === cur ? ' class="active"' : ''}>${l.toUpperCase()}</a>`).join('')}
    </div>
    <a class="btn btn-play" href="https://play.google.com/store/apps/details?id=app.tsugi.android">Google Play</a>
  </div>
</header>

<main id="top">
${langs.map(heroHtml).join('')}
${langs.map(categoriesHtml).join('')}
${langs.map(featuresHtml).join('')}
${langs.map(faqHtml).join('')}
${langs.map(joinHtml).join('')}
</main>

<footer>
${langs.map(footerBrand).join('')}
</footer>

<script>document.querySelectorAll('.year').forEach(function(e){e.textContent=new Date().getFullYear();});
// Old anchors (/#faq-en, /#feat-nl…) -> the language's own page with a clean anchor (/en/#faq).
var m = location.hash.match(/^#(categories|feat|faq)-(fr|en|nl)$/);
if (m) location.replace(${JSON.stringify(LANG_PREFIX)}[m[2]] + '/#' + ({ feat: 'features' }[m[1]] || m[1]));</script>
</body></html>
`;
}

// build.js injects the dynamic cards into all three.
const HOME_FILES = { fr: '../index.html', en: '../en/index.html', nl: '../nl/index.html' };
let html = '';
for (const l of langs) {
  html = homeHtml(l);
  fs.mkdirSync(new URL(HOME_FILES[l].replace('index.html', ''), import.meta.url), { recursive: true });
  fs.writeFileSync(new URL(HOME_FILES[l], import.meta.url), html);
}
CUR = 'fr';

// Only what the page needs, per language: category names + its UI strings.
const pageI18n = Object.fromEntries(langs.map(l => [l, {
  cats: Object.fromEntries(CATS.map(c => [c.key, T[l].cats[c.key][0]])),
  upcoming: T[l].upcomingLabel, popular: T[l].popularLabel, backHome: T[l].backHome,
  prev: T[l].prev, next: T[l].next, pageOf: T[l].pageOf, empty: T[l].emptyCat,
  backCat: T[l].backCat, synopsis: T[l].synopsis, source: T[l].source, follow: T[l].follow, notFound: T[l].notFound,
  world: T[l].world, worldNote: T[l].worldNote, continents: T[l].continents, kinds: T[l].kinds, filterAll: T[l].filterAll,
}]));
// Legal pages at clean URLs. privacy-policy.html / terms.html stay the hand-edited sources and keep
// serving the full page at their old address (the Play Store listing links privacy-policy.html).
for (const [src, dir] of [['privacy-policy.html', 'confidentialite'], ['terms.html', 'conditions'], ['legal-notices.html', 'mentions-legales'], ['cookies.html', 'cookies']]) {
  fs.mkdirSync(new URL(`../${dir}/`, import.meta.url), { recursive: true });
  fs.copyFileSync(new URL(`../${src}`, import.meta.url), new URL(`../${dir}/index.html`, import.meta.url));
}

// Custom 404 (Vercel and GitHub Pages both serve /404.html): an announcement that came out leaves the
// lists and its page disappears, so old links must land somewhere that leads back into the site.
fs.writeFileSync(new URL('../404.html', import.meta.url), `<!DOCTYPE html><html lang="fr"><head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="noindex">
<title>TSUGI — Page introuvable</title>
<link rel="icon" type="image/svg+xml" href="/img/favicon.svg">
<link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600&family=Instrument+Serif&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/site.css">
</head>
<body>
<header class="site-nav">
  <a class="brand" href="/"><span class="glyph">次</span><strong>TSUGI<span class="dot">.</span></strong></a>
  <div class="nav-right"><div class="lang-switch"><a href="/">FR</a><a href="/en/">EN</a><a href="/nl/">NL</a></div></div>
</header>
<main class="section notfound">
  <h1 id="nf-title">Cette page n’existe plus.</h1>
  <p id="nf-text">L’annonce est peut-être déjà sortie : TSUGI ne garde que ce qui arrive. Retrouvez les prochaines sorties par catégorie.</p>
  <div class="btns"><a class="btn btn-primary" id="nf-home" href="/">Accueil</a><a class="btn btn-ghost" id="nf-cats" href="/#categories">Voir les catégories</a></div>
</main>
<script>
var L = { en: ['This page no longer exists.', 'The announcement may already be out: TSUGI only keeps what is coming. Find the next releases by category.', 'Home', 'View categories'],
          nl: ['Deze pagina bestaat niet meer.', 'De aankondiging is misschien al uit: TSUGI bewaart alleen wat eraan komt. Bekijk de volgende releases per categorie.', 'Home', 'Bekijk categorieën'] };
var lang = location.pathname.split('/')[1];  // no regex: escapes do not survive this template literal
if (L[lang]) {
  var m = [0, lang], t = L[lang]; document.documentElement.lang = lang;
  document.getElementById('nf-title').textContent = t[0]; document.getElementById('nf-text').textContent = t[1];
  document.getElementById('nf-home').textContent = t[2]; document.getElementById('nf-home').href = '/' + m[1] + '/';
  document.getElementById('nf-cats').textContent = t[3]; document.getElementById('nf-cats').href = '/' + m[1] + '/#categories';
}
</script>
</body></html>
`);

// Shared assets for the clean-URL pages written by pages.js.
fs.mkdirSync(new URL('../assets/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../assets/site.css', import.meta.url), style);
fs.copyFileSync(new URL('./app.js', import.meta.url), new URL('../assets/app.js', import.meta.url));
fs.writeFileSync(new URL('../assets/i18n.json', import.meta.url), JSON.stringify(pageI18n));
fs.writeFileSync(new URL('../assets/i18n.js', import.meta.url), `window.TSUGI_I18N = ${JSON.stringify(pageI18n)};\n`);

// Old links (categorie.html?cat=…, fiche.html?cat=…&id=…) were already shared: they redirect to the clean URLs.
const redirectHead = `<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="robots" content="noindex"><title>TSUGI</title></head><body>`;
const redirectJs = `var S = ${JSON.stringify(CAT_SLUGS)}, P = ${JSON.stringify(LANG_PREFIX)}, K = { cinema: 'cinema', streaming: 'streaming', series: 'series', film: 'films' };
var q = new URLSearchParams(location.search), cat = S[q.get('cat')] ? q.get('cat') : 'anime', lp = P[q.get('lang')] !== undefined ? P[q.get('lang')] : '';
var base = lp + '/' + S[cat] + '/';`;
fs.writeFileSync(new URL('../categorie.html', import.meta.url), `${redirectHead}<script>${redirectJs}
var kind = K[q.get('kind')] ? K[q.get('kind')] + '/' : '', page = parseInt(q.get('page'), 10) > 1 ? parseInt(q.get('page'), 10) + '/' : '';
location.replace(base + kind + page);</script></body></html>
`);
fs.writeFileSync(new URL('../fiche.html', import.meta.url), `${redirectHead}<script>${redirectJs}
fetch('/data/' + cat + '.json').then(function (r) { return r.json(); }).catch(function () { return []; }).then(function (list) {
  var it = (list || []).filter(function (x) { return String(x.id) === q.get('id'); })[0];
  location.replace(it ? base + it.slug + '/' : base);
});</script></body></html>
`);
console.log('Generated', html.length, 'bytes + assets');
