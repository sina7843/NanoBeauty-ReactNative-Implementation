/** The staff section on screen, for the STF-14 title when the server says no ("Campaigns", N-STF-15). */
let current: string | null = null;
export const staffSection = () => current;
export const setStaffSection = (title: string) => void (current = title);
