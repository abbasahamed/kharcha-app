/** Browsers can't set a reminder for later on their own, so Home shows what's due instead. */
export const canRemind = false;
export const turnOnReminders = async () => false;
export const startReminders = () => () => {};
