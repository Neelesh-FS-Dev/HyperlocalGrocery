import { SlotName } from '../types';

export interface SlotDefinition {
  slot: SlotName;
  label: string;
  startTime: string; // 24h "HH:mm"
  endTime: string;
  displayTime: string;
  defaultMaxOrders: number;
}

/**
 * Canonical delivery slot definitions. Stores create concrete per-date `slots`
 * documents from these templates.
 */
export const SLOT_DEFINITIONS: SlotDefinition[] = [
  {
    slot: 'morning',
    label: 'Morning',
    startTime: '07:00',
    endTime: '11:00',
    displayTime: '7:00 AM - 11:00 AM',
    defaultMaxOrders: 20,
  },
  {
    slot: 'afternoon',
    label: 'Afternoon',
    startTime: '12:00',
    endTime: '16:00',
    displayTime: '12:00 PM - 4:00 PM',
    defaultMaxOrders: 20,
  },
  {
    slot: 'evening',
    label: 'Evening',
    startTime: '17:00',
    endTime: '21:00',
    displayTime: '5:00 PM - 9:00 PM',
    defaultMaxOrders: 20,
  },
];

export const getSlotDefinition = (slot: SlotName): SlotDefinition =>
  SLOT_DEFINITIONS.find(s => s.slot === slot) ?? SLOT_DEFINITIONS[0];

/** Build the deterministic slot document id for a date + slot. */
export const buildSlotId = (date: string, slot: SlotName): string =>
  `${date}_${slot}`;
