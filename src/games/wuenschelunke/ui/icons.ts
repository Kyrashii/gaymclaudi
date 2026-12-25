/** Order of the frames in art/icons.png. */
export const ICONS = ['herz', 'herz-leer', 'funke', 'groschen', 'wunsch', 'pfeffer', 'herzblatt', 'krone', 'slot', 'hook', 'wall', 'quak', 'flat', 'stone', 'bubble', 'glow', 'brille', 'stoepsel', 'kueken', 'schraube', 'docht', 'muck', 'flitz', 'schlacks', 'echo', 'polli', 'schnueffel', 'kuller', 'zack', 'nimmersatt', 'igel'] as const;
export type Icon = (typeof ICONS)[number];
