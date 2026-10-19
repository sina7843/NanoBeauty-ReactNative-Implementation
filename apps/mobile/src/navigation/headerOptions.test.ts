import { themes } from '@nano/design-tokens';
import { returnPathParam, stackHeader } from './headerOptions';

describe('stackHeader (NG-DS-2)', () => {
  it('uses the brand faces for the title and the back label', () => {
    const header = stackHeader(themes.light);
    expect(header.headerTitleStyle).toMatchObject({ fontFamily: 'Sora-SemiBold', fontSize: 18, color: themes.light.ink });
    expect(header.headerBackTitleStyle.fontFamily).toBe('Sora-Regular');
  });
});

describe('returnPathParam (NG-BV-12)', () => {
  it('accepts in-app paths only', () => {
    expect(returnPathParam('/visits/a1/late-change')).toBe('/visits/a1/late-change');
    expect(returnPathParam('/support/contact?reference=NB-20418&topic=this%20visit')).toBe('/support/contact?reference=NB-20418&topic=this%20visit');
    expect(returnPathParam('https://evil.example')).toBeUndefined();
    expect(returnPathParam('//evil.example')).toBeUndefined();
    expect(returnPathParam('/a b')).toBeUndefined();
    expect(returnPathParam(['/visits'])).toBeUndefined();
    expect(returnPathParam(undefined)).toBeUndefined();
  });
});
