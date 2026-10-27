/**
 * Blank drafts for "New" (R4-SEL-4): what an unsaved editor starts from, also when `/staff/<plural>/new` is opened
 * directly (a deep link, a reload) without pressing New first.
 */
export const NEW_PACKAGE = { name: '', serviceId: null, sessions: 3, priceCents: 10000, regularCents: null, validityMonths: 12, terms: [], visibility: 'live', photo: null };
export const NEW_ARTICLE = { title: '', body: [], onHub: true };
export const NEW_PROFESSIONAL = { name: '', title: null, bio: null, photo: null, consent: false, visible: true, services: [] };
