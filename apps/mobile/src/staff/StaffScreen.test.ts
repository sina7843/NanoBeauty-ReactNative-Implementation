import { asideLayout } from './StaffScreen';

describe('R4-DS-1 aside layout', () => {
  it('splits only when the form column keeps 420', () => {
    expect(asideLayout(600).twoColumns).toBe(false);
    expect(asideLayout(768).twoColumns).toBe(false);
    expect(asideLayout(834)).toEqual({ twoColumns: true, aside: 300, main: 446 });
    expect(asideLayout(1024)).toMatchObject({ twoColumns: true, aside: 360 });
    expect(asideLayout(1194).aside).toBe(360);
  });
});
