/** D-QA-11: "$1,250", "$95"; cents only when the amount has some: "$49.50". Integer cents in, text out. */
export const money = (cents: number) =>
  new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })
    .format(cents / 100)
    .replace('CA$', '$');
