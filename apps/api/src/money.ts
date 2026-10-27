/** D-QA-11: "$1,250", "$95"; cents only when the amount has some: "$49.50". Integer cents in, text out. */
export const money = (cents: number) =>
  new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })
    .format(cents / 100)
    .replace('CA$', '$');

/** Receipts always show cents: "$50.00", "$1,200.00" (D-N13-12, NTF-05 board). */
export const moneyExact = (cents: number) =>
  new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(cents / 100).replace('CA$', '$');
