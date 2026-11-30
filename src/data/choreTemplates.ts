import { Job } from '../types';
import { generateId } from '../utils/storage';

export type ChoreTemplateCategory = 'all' | 'kitchen' | 'cleaning' | 'outdoor';

export interface ChoreTemplate {
  id: string;
  category: Exclude<ChoreTemplateCategory, 'all'>;
  title: string;
  payoutNok: number;
  deadline: string;
  isWeeklyRecurring: boolean;
  checklistLabels: string[];
}

export const CHORE_TEMPLATE_CATEGORIES: {
  id: ChoreTemplateCategory;
  label: string;
}[] = [
  { id: 'all', label: 'Alle (12)' },
  { id: 'kitchen', label: 'Kjøkken & mat' },
  { id: 'cleaning', label: 'Renhold & rydding' },
  { id: 'outdoor', label: 'Bil, hage & søppel' },
];

export const CHORE_TEMPLATES: ChoreTemplate[] = [
  {
    id: 'tpl-middag',
    category: 'kitchen',
    title: 'Lage middag til familien',
    payoutNok: 150,
    deadline: 'Innen torsdag kl. 17:30',
    isWeeklyRecurring: true,
    checklistLabels: [
      'Planlegge og lage maten',
      'Dekke på bordet',
      'Rydde av bordet',
      'Sette inn i oppvaskmaskinen',
      'Tørke over benker',
    ],
  },
  {
    id: 'tpl-oppvask',
    category: 'kitchen',
    title: 'Tømme og rydde kjøkkenet',
    payoutNok: 60,
    deadline: 'Innen i kveld kl. 20:00',
    isWeeklyRecurring: true,
    checklistLabels: [
      'Ta ut ren oppvask og sette på plass',
      'Sette inn skitten oppvask',
      'Tørke over kjøkkenbenk og komfyr',
      'Kaste matavfall og skylle vasken',
    ],
  },
  {
    id: 'tpl-ukeshandling',
    category: 'kitchen',
    title: 'Ukeshandling og rydding',
    payoutNok: 100,
    deadline: 'Innen fredag kl. 19:00',
    isWeeklyRecurring: true,
    checklistLabels: [
      'Handle etter handleliste',
      'Bære inn poser',
      'Sette alle varer på riktig plass',
      'Sortere emballasje og pant',
    ],
  },
  {
    id: 'tpl-kjoleskap',
    category: 'kitchen',
    title: 'Vaske kjøleskap og mikro',
    payoutNok: 120,
    deadline: 'Innen søndag kl. 18:00',
    isWeeklyRecurring: false,
    checklistLabels: [
      'Ta ut gamle eller utgåtte varer',
      'Tørke av alle hyller og skuffer',
      'Rengjøre mikrobølgeovn innvendig',
      'Sette alt ryddig tilbake',
    ],
  },
  {
    id: 'tpl-helgevask',
    category: 'cleaning',
    title: 'Full helgevask',
    payoutNok: 250,
    deadline: 'Innen lørdag kl. 15:00',
    isWeeklyRecurring: true,
    checklistLabels: [
      'Støvsuge alle fellesrom og under sofa',
      'Vaske gulv',
      'Vaske servant, speil og toalett på badet',
      'Tømme søppel i alle rom',
    ],
  },
  {
    id: 'tpl-stovsuge',
    category: 'cleaning',
    title: 'Støvsuge stue, gang og trapper',
    payoutNok: 100,
    deadline: 'Innen lørdag kl. 14:00',
    isWeeklyRecurring: true,
    checklistLabels: [
      'Støvsuge stue og under sofaen',
      'Støvsuge gang og riste dørmatten',
      'Støvsuge alle trappetrinn',
      'Rette opp puter og tepper',
    ],
  },
  {
    id: 'tpl-bad',
    category: 'cleaning',
    title: 'Vaske badet',
    payoutNok: 130,
    deadline: 'Innen søndag kl. 17:00',
    isWeeklyRecurring: true,
    checklistLabels: [
      'Vaske servant og blandebatteri',
      'Pusse speil uten skjolder',
      'Vaske toalett og dusj/badekar',
      'Tømme søppelbøtte og bytte håndklær',
    ],
  },
  {
    id: 'tpl-klesvask',
    category: 'cleaning',
    title: 'Ta hånd om klesvasken',
    payoutNok: 100,
    deadline: 'Innen søndag kl. 18:00',
    isWeeklyRecurring: true,
    checklistLabels: [
      'Sortere og vaske 2 maskiner',
      'Henge opp til tørk',
      'Brette sammen tørt tøy',
      'Legge rent tøy på plass',
    ],
  },
  {
    id: 'tpl-rom-sengetoy',
    category: 'cleaning',
    title: 'Rydde rom og skifte sengetøy',
    payoutNok: 90,
    deadline: 'Innen søndag kl. 16:00',
    isWeeklyRecurring: true,
    checklistLabels: [
      'Ta av brukt sengetøy og legge til vask',
      'Legge på rent sengetøy',
      'Støvsuge gulvet på rommet',
      'Rydde skrivebord og klær på plass',
    ],
  },
  {
    id: 'tpl-bilvask',
    category: 'outdoor',
    title: 'Vaske bilen innvendig og utvendig',
    payoutNok: 200,
    deadline: 'Innen søndag kl. 17:00',
    isWeeklyRecurring: false,
    checklistLabels: [
      'Ta ut matter og alt søppel',
      'Støvsuge seter, gulv og bagasjerom',
      'Vaske bilen utvendig med såpe og svamp',
      'Tørke vinduer og dørkarmer',
    ],
  },
  {
    id: 'tpl-plen-sno',
    category: 'outdoor',
    title: 'Klippe plen eller måke snø',
    payoutNok: 180,
    deadline: 'Innen helgen',
    isWeeklyRecurring: true,
    checklistLabels: [
      'Klippe plenen eller måke innkjørsel/trapp',
      'Rydde kanter og inngangsparti',
      'Koste opp eller tømme oppsamler',
      'Sette utstyr pent på plass',
    ],
  },
  {
    id: 'tpl-soppel',
    category: 'outdoor',
    title: 'Sortere søppel og gå ut med avfall',
    payoutNok: 60,
    deadline: 'Innen tømmedag kl. 20:00',
    isWeeklyRecurring: true,
    checklistLabels: [
      'Sortere plast, papir, glass og restavfall',
      'Bære ut alle poser til dunkene ute',
      'Sette i nye poser i alle bøtter inne',
      'Samle sammen pant i egen pose',
    ],
  },
];

export function createJobFromTemplate(
  template: ChoreTemplate,
  payoutOverride?: number
): Job {
  const payout =
    typeof payoutOverride === 'number' && Number.isFinite(payoutOverride)
      ? Math.max(10, Math.min(10000, Math.round(payoutOverride)))
      : template.payoutNok;

  return {
    id: generateId('job'),
    title: template.title,
    payoutNok: payout,
    deadline: template.deadline,
    isWeeklyRecurring: template.isWeeklyRecurring,
    status: 'available',
    checklist: template.checklistLabels.map((label) => ({
      id: generateId('chk'),
      label,
      checked: false,
    })),
  };
}
