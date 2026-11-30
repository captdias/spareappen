import { AppState } from '../types';

export const DEFAULT_PARENT_PIN = '1234';

export const TARGET_PHONE_IMAGE_URL =
  '/src/assets/images/target_iphone_showcase_1796050968446.jpg';

export function createDefaultState(): AppState {
  const now = Date.now();
  const twoDaysAgo = new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString();

  return {
    parentPin: DEFAULT_PARENT_PIN,
    goal: {
      phoneModel: 'Nesten ny iPhone 13 / 14',
      targetNok: 5000,
      earnedSelfNok: 200,
    },
    jobs: [
      {
        id: 'job-middag',
        title: 'Lage middag til familien',
        payoutNok: 150,
        deadline: 'Innen torsdag kl. 17:30',
        isWeeklyRecurring: true,
        status: 'available',
        checklist: [
          { id: 'c-middag-1', label: 'Planlegge og lage maten', checked: false },
          { id: 'c-middag-2', label: 'Dekke på bordet', checked: false },
          { id: 'c-middag-3', label: 'Rydde av bordet', checked: false },
          { id: 'c-middag-4', label: 'Sette inn i oppvaskmaskinen', checked: false },
          { id: 'c-middag-5', label: 'Tørke over benker', checked: false },
        ],
      },
      {
        id: 'job-helgevask',
        title: 'Full helgevask',
        payoutNok: 250,
        deadline: 'Innen lørdag kl. 15:00',
        isWeeklyRecurring: true,
        status: 'available',
        checklist: [
          {
            id: 'c-vask-1',
            label: 'Støvsuge alle fellesrom og under sofa',
            checked: false,
          },
          { id: 'c-vask-2', label: 'Vaske gulv', checked: false },
          {
            id: 'c-vask-3',
            label: 'Vaske servant, speil og toalett på badet',
            checked: false,
          },
        ],
      },
      {
        id: 'job-klesvask',
        title: 'Ta hånd om klesvasken',
        payoutNok: 100,
        deadline: 'Innen søndag kl. 18:00',
        isWeeklyRecurring: true,
        status: 'available',
        checklist: [
          { id: 'c-kles-1', label: 'Sortere og vaske 2 maskiner', checked: false },
          { id: 'c-kles-2', label: 'Henge opp til tørk', checked: false },
          { id: 'c-kles-3', label: 'Brette sammen tørt tøy', checked: false },
        ],
      },
      {
        id: 'job-ukeshandling',
        title: 'Ukeshandling og rydding',
        payoutNok: 100,
        deadline: 'Innen fredag kl. 19:00',
        isWeeklyRecurring: true,
        status: 'available',
        checklist: [
          { id: 'c-handl-1', label: 'Handle etter liste', checked: false },
          { id: 'c-handl-2', label: 'Bære inn poser', checked: false },
          {
            id: 'c-handl-3',
            label: 'Sette alle varer på riktig plass',
            checked: false,
          },
        ],
      },
    ],
    history: [
      {
        id: 'hist-initial-1',
        jobTitle: 'Vaske og støvsuge bilen innvendig',
        earnedNok: 200,
        approvedAt: twoDaysAgo,
      },
    ],
    notifications: [
      {
        id: 'notif-initial-1',
        kind: 'approved',
        title: 'Oppgave er godkjent og penger lagt til i potten',
        message: 'Vaske og støvsuge bilen innvendig: +200 kr lagt til i sparepotten.',
        createdAt: twoDaysAgo,
        read: false,
      },
    ],
  };
}
