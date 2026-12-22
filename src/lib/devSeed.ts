import {
  AutomationRule,
  BamActionCode,
  BamTicket,
  TicketIntent,
} from '../types';

export const DEFAULT_AUTOMATION_RULES: Omit<AutomationRule, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 1,
    name: 'Part Installation Auto-Approval',
    description:
      'Automatically approves part installation requests for valid trips when AI confidence meets or exceeds 92%.',
    intent: TicketIntent.PART_INSTALLATION,
    enabled: true,
    autoApprove: true,
    autoExecute: true,
    minimumConfidence: 0.92,
    actionCode: BamActionCode.INSTALL_PART,
    requireCompleteEntities: true,
    requireTripValidation: true,
    requirePartValidation: true,
    maxRetries: 3,
    priority: 10,
  },
  {
    id: 2,
    name: 'Part Removal Auto-Approval',
    description: 'Approves removal of damaged or replaced parts from fleet vehicles.',
    intent: TicketIntent.PART_REMOVAL,
    enabled: true,
    autoApprove: true,
    autoExecute: true,
    minimumConfidence: 0.9,
    actionCode: BamActionCode.REMOVE_PART,
    requireCompleteEntities: true,
    requireTripValidation: true,
    requirePartValidation: true,
    maxRetries: 3,
    priority: 8,
  },
  {
    id: 3,
    name: 'Trip Cancellation Human Gate',
    description: 'Requires 95% confidence and explicit operator approval before cancelling a trip.',
    intent: TicketIntent.TRIP_CANCELLATION,
    enabled: true,
    autoApprove: false,
    autoExecute: false,
    minimumConfidence: 0.95,
    actionCode: BamActionCode.CANCEL_TRIP,
    requireCompleteEntities: true,
    requireTripValidation: true,
    requirePartValidation: false,
    maxRetries: 1,
    priority: 5,
  },
];

// Clearly labeled development-only seed tickets. Loaded ONLY when an operator
// clicks "Load Dev Seed Data" in Settings or the empty Tickets state.
export function buildDevSeedTickets(): BamTicket[] {
  const now = Date.now();
  return [
    {
      id: 900101,
      title: '[DEV SEED] Install alternator ALT-8201 on trip 41082',
      description:
        'Development fixture: simulated charging system maintenance request referencing part ALT-8201 and trip 41082.',
      status: 'NEW',
      priority: 'High',
      source: 'DEV_SEED',
      createdAt: new Date(now - 15 * 60000).toISOString(),
      createdBy: 'dev_seed_fixture',
    },
    {
      id: 900102,
      title: '[DEV SEED] Replace brake actuator BRK-4011 on trip 41085',
      description:
        'Development fixture: simulated brake actuator replacement referencing part BRK-4011 and trip 41085.',
      status: 'NEW',
      priority: 'Critical',
      source: 'DEV_SEED',
      createdAt: new Date(now - 10 * 60000).toISOString(),
      createdBy: 'dev_seed_fixture',
    },
    {
      id: 900103,
      title: '[DEV SEED] Maintenance request for trip 41082 (no part specified)',
      description:
        'Development fixture: intentionally missing part identifier to verify Human Review routing.',
      status: 'NEW',
      priority: 'Medium',
      source: 'DEV_SEED',
      createdAt: new Date(now - 5 * 60000).toISOString(),
      createdBy: 'dev_seed_fixture',
    },
    {
      id: 900104,
      title: '[DEV SEED] Cancel trip 41090 due to weather closure',
      description:
        'Development fixture: simulated trip cancellation request to verify manual approval gate.',
      status: 'NEW',
      priority: 'Low',
      source: 'DEV_SEED',
      createdAt: new Date(now - 2 * 60000).toISOString(),
      createdBy: 'dev_seed_fixture',
    },
  ];
}
