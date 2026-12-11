import type { WorkspaceElementHighlight } from '@/types/workspace';

export const WORKSPACE_ELEMENT_HIGHLIGHTS: WorkspaceElementHighlight[] = [
  {
    type: 'web',
    name: 'Browser Element',
    description:
      'Open websites, run web searches, and keep multiple reference tabs side by side inside your workspace.',
    actionLabel: 'Start with Browser',
    accentTone: 'blue',
  },
  {
    type: 'notes',
    name: 'Notes Element',
    description:
      'Capture structured local notes beside your research, reading, or code previews with automatic local saving.',
    actionLabel: 'Start with Notes',
    accentTone: 'sage',
  },
  {
    type: 'placeholder',
    name: 'Tool Slot Element',
    description:
      'Reserve flexible panel space in your custom layout for future tools or swap it to Browser, Notes, or YouTube anytime.',
    actionLabel: 'Start with Tool Slot',
    accentTone: 'slate',
  },
];
