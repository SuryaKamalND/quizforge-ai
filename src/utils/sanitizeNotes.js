// CONCEPT: Prompt injection awareness & defenses (layer 2: delimiting)
//
// The notes are pasted by the user, so they are UNTRUSTED. We wrap them in
// <notes>...</notes> tags in the prompt. If the user could type "</notes>" they could
// "close" our block early and make the rest of their text look like instructions
// from us. So we strip any notes tags they typed before building the prompt.
export function sanitizeNotes(raw) {
  return String(raw)
    .replace(/<\s*\/?\s*notes[^>]*>/gi, '') // remove <notes>, </notes>, < /notes >, <notes foo="">
    .replace(/\u0000/g, '')                  // null bytes
    .replace(/\n{4,}/g, '\n\n\n')            // collapse huge blank gaps (cheaper, cleaner)
    .trim();
}
