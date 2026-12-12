import { themes } from '@nano/design-tokens';
import { isValidElement } from 'react';
import { StackBack } from './HeaderBack';
import { returnPathParam, stackHeader } from './headerOptions';

describe('stackHeader (NG-DS-2)', () => {
  it('uses the brand faces for the title and the back label', () => {
    const header = stackHeader(themes.light);
    expect(header.headerTitleStyle).toMatchObject({ fontFamily: 'Sora-SemiBold', fontSize: 18, color: themes.light.ink });
    expect(header.headerBackTitleStyle.fontFamily).toBe('Sora-Regular');
  });

  it('F10 (D-QA-58): a pushed screen draws the TopBar back (StackBack) with the native label; a stack root draws none', () => {
    const header = stackHeader(themes.light);
    const back = header.headerLeft({ canGoBack: true, label: 'Methods' });
    expect(isValidElement(back) && back.type).toBe(StackBack);
    expect(isValidElement(back) && (back.props as { label?: string }).label).toBe('Methods');
    expect(header.headerLeft({ canGoBack: false })).toBeNull();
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
