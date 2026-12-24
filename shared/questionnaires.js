// Self-check questionnaires and their scoring. Shared by the browser (instant feedback)
// and the server (which re-scores before anything is sent to the coordinators).
//
// GAD-7 and PHQ-9: Spitzer, Kroenke, Williams et al., developed with a grant from Pfizer.
// Cut-offs 5/10/15 (GAD-7) and 5/10/15/20 (PHQ-9).
// WEMWBS: © University of Warwick, 2006, all rights reserved. Free for non-commercial
// organisations after registration; the official score bands come with that licence,
// so `bands` stays null until Tavan adds them.
// The Bosnian wording is an unofficial translation and should be replaced with a
// validated version before the site is used with the public.

import { validationError } from './errors.js';

const FREQUENCY_OPTIONS = [
  { value: 0, bs: 'Nimalo', en: 'Not at all' },
  { value: 1, bs: 'Nekoliko dana', en: 'Several days' },
  { value: 2, bs: 'Više od polovine dana', en: 'More than half the days' },
  { value: 3, bs: 'Skoro svaki dan', en: 'Nearly every day' },
];

const FREQUENCY_PROMPT = {
  bs: 'Koliko često su vas u protekle dvije sedmice mučili sljedeći problemi?',
  en: 'Over the last 2 weeks, how often have you been bothered by the following problems?',
};

export const QUESTIONNAIRES = {
  gad7: {
    id: 'gad7',
    name: 'GAD-7',
    topic: { bs: 'Anksioznost', en: 'Anxiety' },
    prompt: FREQUENCY_PROMPT,
    options: FREQUENCY_OPTIONS,
    items: [
      { bs: 'Osjećaj nervoze, anksioznosti ili napetosti', en: 'Feeling nervous, anxious, or on edge' },
      { bs: 'Nemogućnost da zaustavite ili kontrolišete brigu', en: 'Not being able to stop or control worrying' },
      { bs: 'Pretjerana briga o različitim stvarima', en: 'Worrying too much about different things' },
      { bs: 'Teškoće s opuštanjem', en: 'Trouble relaxing' },
      { bs: 'Toliki nemir da je teško mirno sjediti', en: 'Being so restless that it is hard to sit still' },
      { bs: 'Lako se iznervirate ili postajete razdražljivi', en: 'Becoming easily annoyed or irritable' },
      { bs: 'Strah, kao da bi se moglo desiti nešto strašno', en: 'Feeling afraid, as if something awful might happen' },
    ],
    bands: [
      { upTo: 4, key: 'minimal' },
      { upTo: 9, key: 'mild' },
      { upTo: 14, key: 'moderate' },
      { upTo: 21, key: 'severe' },
    ],
  },
  phq9: {
    id: 'phq9',
    name: 'PHQ-9',
    topic: { bs: 'Raspoloženje', en: 'Mood' },
    prompt: FREQUENCY_PROMPT,
    options: FREQUENCY_OPTIONS,
    items: [
      { bs: 'Malo interesa ili zadovoljstva u obavljanju stvari', en: 'Little interest or pleasure in doing things' },
      { bs: 'Osjećaj potištenosti, depresivnosti ili beznađa', en: 'Feeling down, depressed, or hopeless' },
      { bs: 'Teškoće sa uspavljivanjem ili snom, ili previše spavanja', en: 'Trouble falling or staying asleep, or sleeping too much' },
      { bs: 'Osjećaj umora ili nedostatka energije', en: 'Feeling tired or having little energy' },
      { bs: 'Slab apetit ili prejedanje', en: 'Poor appetite or overeating' },
      {
        bs: 'Loše mišljenje o sebi – osjećaj da ste neuspješni ili da ste iznevjerili sebe ili porodicu',
        en: 'Feeling bad about yourself – or that you are a failure or have let yourself or your family down',
      },
      {
        bs: 'Teškoće s koncentracijom, npr. pri čitanju novina ili gledanju televizije',
        en: 'Trouble concentrating on things, such as reading the newspaper or watching television',
      },
      {
        bs: 'Kretanje ili govor toliko usporeni da su drugi to mogli primijetiti – ili suprotno, toliki nemir da se krećete mnogo više nego obično',
        en: 'Moving or speaking so slowly that other people could have noticed – or the opposite, being so fidgety or restless that you have been moving around a lot more than usual',
      },
      {
        bs: 'Misli da bi vam bilo bolje da ste mrtvi ili da se na neki način povrijedite',
        en: 'Thoughts that you would be better off dead, or of hurting yourself in some way',
      },
    ],
    bands: [
      { upTo: 4, key: 'minimal' },
      { upTo: 9, key: 'mild' },
      { upTo: 14, key: 'moderate' },
      { upTo: 19, key: 'moderately_severe' },
      { upTo: 27, key: 'severe' },
    ],
    // Index of the item about self-harm; any answer above zero is flagged.
    selfHarmItem: 8,
  },
  wemwbs: {
    id: 'wemwbs',
    name: 'WEMWBS',
    topic: { bs: 'Mentalno blagostanje', en: 'Mental wellbeing' },
    prompt: {
      bs: 'Ispod su izjave o osjećajima i mislima. Označite odgovor koji najbolje opisuje vaše iskustvo u protekle dvije sedmice.',
      en: 'Below are some statements about feelings and thoughts. Choose the answer that best describes your experience of each over the last 2 weeks.',
    },
    options: [
      { value: 1, bs: 'Nikad', en: 'None of the time' },
      { value: 2, bs: 'Rijetko', en: 'Rarely' },
      { value: 3, bs: 'Ponekad', en: 'Some of the time' },
      { value: 4, bs: 'Često', en: 'Often' },
      { value: 5, bs: 'Stalno', en: 'All of the time' },
    ],
    items: [
      { bs: 'Osjećao/la sam se optimistično u vezi s budućnošću', en: "I've been feeling optimistic about the future" },
      { bs: 'Osjećao/la sam se korisno', en: "I've been feeling useful" },
      { bs: 'Osjećao/la sam se opušteno', en: "I've been feeling relaxed" },
      { bs: 'Zanimali su me drugi ljudi', en: "I've been feeling interested in other people" },
      { bs: 'Imao/la sam viška energije', en: "I've had energy to spare" },
      { bs: 'Dobro sam se nosio/la s problemima', en: "I've been dealing with problems well" },
      { bs: 'Razmišljao/la sam jasno', en: "I've been thinking clearly" },
      { bs: 'Osjećao/la sam se dobro u vezi sa sobom', en: "I've been feeling good about myself" },
      { bs: 'Osjećao/la sam se bliskim/om drugim ljudima', en: "I've been feeling close to other people" },
      { bs: 'Osjećao/la sam se samopouzdano', en: "I've been feeling confident" },
      { bs: 'Mogao/la sam sam/a donositi odluke o stvarima', en: "I've been able to make up my own mind about things" },
      { bs: 'Osjećao/la sam se voljeno', en: "I've been feeling loved" },
      { bs: 'Zanimale su me nove stvari', en: "I've been interested in new things" },
      { bs: 'Bio/la sam raspoložen/a', en: "I've been feeling cheerful" },
    ],
    bands: null,
    attribution: '© University of Warwick, 2006, all rights reserved.',
  },
};

function bandFor(bands, total) {
  if (!bands) return null;
  return bands.find((band) => total <= band.upTo).key;
}

/**
 * Validates the answers and returns the total, the range and the band key.
 * Throws a validation AppError for anything that is not a complete, in-range answer list.
 */
export function scoreQuestionnaire(id, answers) {
  const questionnaire = Object.hasOwn(QUESTIONNAIRES, id) ? QUESTIONNAIRES[id] : null;
  if (!questionnaire) throw validationError(`Unknown questionnaire: ${id}`, 'unknown_questionnaire');

  const values = questionnaire.options.map((o) => o.value);
  const [lowest, highest] = [Math.min(...values), Math.max(...values)];
  const valid =
    Array.isArray(answers) &&
    answers.length === questionnaire.items.length &&
    answers.every((a) => Number.isInteger(a) && a >= lowest && a <= highest);
  if (!valid) throw validationError(`${questionnaire.name}: every item needs one answer`, 'invalid_answers');

  const total = answers.reduce((sum, a) => sum + a, 0);
  const selfHarm = questionnaire.selfHarmItem !== undefined && answers[questionnaire.selfHarmItem] > 0;
  return {
    id,
    total,
    min: lowest * answers.length,
    max: highest * answers.length,
    band: bandFor(questionnaire.bands, total),
    flags: { selfHarm },
  };
}
