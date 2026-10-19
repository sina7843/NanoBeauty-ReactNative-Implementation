import { themes } from '@nano/design-tokens';
import { stackHeader } from './headerOptions';

describe('stackHeader (NG-DS-2)', () => {
  it('uses the brand faces for the title and the back label', () => {
    const header = stackHeader(themes.light);
    expect(header.headerTitleStyle).toMatchObject({ fontFamily: 'Sora-SemiBold', fontSize: 18, color: themes.light.ink });
    expect(header.headerBackTitleStyle.fontFamily).toBe('Sora-Regular');
  });
});
