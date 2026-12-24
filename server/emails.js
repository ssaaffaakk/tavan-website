// Texts of the emails the site sends. Plain text, so they read the same in every mail app.
import { formatDay } from '../shared/dates.js';
import { TIME_ZONE } from './lib/slots.js';

/** "utorak, 5. januar, 9:00–10:00" from a slot ("YYYY-MM-DDTHH:00"). */
export function meetingTime(startsAt, lang) {
  const [date, time] = startsAt.split('T');
  const hour = Number(time.slice(0, 2));
  return `${formatDay(date, lang)}, ${hour}:00–${hour + 1}:00`;
}

const sarajevoClock = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: TIME_ZONE,
});

/**
 * To the visitor, right after booking: the link that confirms the held hour. Anyone can
 * type any address into the form, so nothing they typed (such as the name) is repeated here.
 */
export function confirmationEmail({ lang, startsAt, coordinator, reference, link, holdUntil }) {
  const until = sarajevoClock.format(new Date(holdUntil));
  if (lang === 'en') {
    return {
      subject: 'Confirm your meeting at Tavan',
      text: [
        'Hello,',
        '',
        'thank you for booking a meeting at Tavan.',
        '',
        `Time: ${meetingTime(startsAt, 'en')}`,
        `With: ${coordinator}`,
        `Reference: ${reference}`,
        '',
        `We hold this time for two hours, until ${until}. Confirm it here:`,
        link,
        '',
        'If you did not book this meeting, ignore this email; the time will be released by itself.',
        '',
        'Udruženje Tavan, Sarajevo',
      ].join('\n'),
    };
  }
  return {
    subject: 'Potvrdite termin u Tavanu',
    text: [
      'Dobar dan,',
      '',
      'hvala što ste zakazali razgovor u Tavanu.',
      '',
      `Termin: ${meetingTime(startsAt, 'bs')}`,
      `S kim: ${coordinator}`,
      `Broj rezervacije: ${reference}`,
      '',
      `Termin čuvamo dva sata, do ${until}. Potvrdite ga ovdje:`,
      link,
      '',
      'Ako niste vi zakazali ovaj termin, zanemarite ovu poruku; termin će se sam osloboditi.',
      '',
      'Udruženje Tavan, Sarajevo',
    ].join('\n'),
  };
}

/** To the coordinators, once the visitor has confirmed. Always in Bosnian. */
export function coordinatorEmail({ startsAt, coordinator, reference, name, email, lang, groups, message }) {
  const when = meetingTime(startsAt, 'bs');
  return {
    subject: `Novi razgovor: ${when} (${coordinator})`,
    text: [
      'Posjetilac je potvrdio razgovor.',
      '',
      `Termin: ${when}`,
      `S kim: ${coordinator}`,
      `Broj rezervacije: ${reference}`,
      '',
      `Ime i prezime: ${name}`,
      `Email: ${email}`,
      `Jezik: ${lang === 'en' ? 'engleski' : 'bosanski'}`,
      `Grupe: ${groups.length > 0 ? groups.join(', ') : '—'}`,
      `Poruka: ${message ?? '—'}`,
    ].join('\n'),
  };
}

/** To the coordinators when the site-wide daily limit pauses online booking. */
export function bookingsPausedEmail({ limit }) {
  return {
    subject: 'Online zakazivanje je pauzirano',
    text: [
      `U posljednja 24 sata stranica ima ${limit} rezervacija, pa je online zakazivanje pauzirano.`,
      '',
      'Posjetioci za to vrijeme vide poruku da vam pišu na email.',
      'Zakazivanje se samo nastavlja kad broj rezervacija u posljednja 24 sata padne ispod granice.',
      '',
      'Ako ovo niste očekivali, pogledajte nove rezervacije: neko je možda pokušao popuniti kalendar.',
    ].join('\n'),
  };
}

const BAND_NAMES = {
  minimal: 'minimalni',
  mild: 'blagi',
  moderate: 'umjereni',
  moderately_severe: 'umjereno teški',
  severe: 'teški',
};

/**
 * To the coordinators, when a visitor shares questionnaire scores before their meeting.
 * Only the meeting time identifies it: no name, address or booking reference.
 */
export function reportEmail({ startsAt, coordinator, results }) {
  const when = meetingTime(startsAt, 'bs');
  const lines = results.map((result) => {
    const band = result.band ? `, ${BAND_NAMES[result.band]} raspon` : ' (bez raspona; viši rezultat znači bolje blagostanje)';
    return `${result.name}: ${result.total} od ${result.max}${band}`;
  });
  const selfHarm = results.some((result) => result.selfHarm)
    ? ['', 'PHQ-9, pitanje 9 (misli o samopovređivanju): odgovor veći od nule. Molimo da ovo pitate na razgovoru.']
    : [];
  return {
    subject: `Upitnici prije razgovora: ${when}`,
    text: [
      `Posjetilac s terminom ${when} (${coordinator}) podijelio je rezultate upitnika.`,
      '',
      ...lines,
      ...selfHarm,
      '',
      'Rezultati upitnika nisu dijagnoza; služe kao polazna tačka za razgovor.',
    ].join('\n'),
  };
}

const SIGNATURE = 'Udruženje Tavan, Sarajevo';

export function newsletterConfirmEmail({ lang, link }) {
  if (lang === 'en') {
    return {
      subject: 'Confirm your subscription to the Tavan newsletter',
      text: [
        'Hello,',
        '',
        'to receive news and new texts from Tavan, confirm your subscription here:',
        link,
        '',
        'The link works for two days. If you did not sign up, ignore this email and nothing will happen.',
        '',
        SIGNATURE,
      ].join('\n'),
    };
  }
  return {
    subject: 'Potvrdite prijavu na Tavanov newsletter',
    text: [
      'Dobar dan,',
      '',
      'da biste primali novosti i nove tekstove Tavana, potvrdite prijavu ovdje:',
      link,
      '',
      'Link vrijedi dva dana. Ako se niste vi prijavili, zanemarite ovu poruku i ništa se neće desiti.',
      '',
      SIGNATURE,
    ].join('\n'),
  };
}

/** Sent instead of a confirmation when the address is already subscribed; only its owner reads it. */
export function newsletterAlreadyEmail({ lang, unsubscribeLink }) {
  if (lang === 'en') {
    return {
      subject: 'You are already subscribed to the Tavan newsletter',
      text: [
        'Hello,',
        '',
        'someone, probably you, tried to sign this address up for the Tavan newsletter. You are already subscribed, so nothing has changed.',
        '',
        'To unsubscribe, use this link:',
        unsubscribeLink,
        '',
        SIGNATURE,
      ].join('\n'),
    };
  }
  return {
    subject: 'Već ste prijavljeni na Tavanov newsletter',
    text: [
      'Dobar dan,',
      '',
      'neko, vjerovatno vi, pokušao je prijaviti ovu adresu na Tavanov newsletter. Već ste prijavljeni, pa se ništa nije promijenilo.',
      '',
      'Ako se želite odjaviti, koristite ovaj link:',
      unsubscribeLink,
      '',
      SIGNATURE,
    ].join('\n'),
  };
}

export function newsletterPostEmail({ lang, title, excerpt, link, unsubscribeLink }) {
  const [readMore, unsubscribe] =
    lang === 'en'
      ? ['Read it on our website:', 'You receive this email because you subscribed to the Tavan newsletter. Unsubscribe:']
      : ['Pročitajte na našoj stranici:', 'Ovu poruku primate jer ste prijavljeni na Tavanov newsletter. Odjava:'];
  return {
    subject: title,
    text: [title, '', excerpt, '', readMore, link, '', '—', unsubscribe, unsubscribeLink, '', SIGNATURE].join('\n'),
  };
}
