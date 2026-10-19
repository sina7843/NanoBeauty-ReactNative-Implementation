import { themes } from '@nano/design-tokens';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { ThemeProvider } from '../theme/ThemeProvider';
import { ApprovalItem } from './Governance';

describe('ApprovalItem (N-DS-8)', () => {
  it('puts the change in the muted .nb-diff panel and swaps the badge for "Second approval" when risky', () => {
    render(
      <ThemeProvider scheme="light">
        <ApprovalItem kind="Treatment" name="12D HIFU" summary={'Price: From $350 → From $320\nDuration: 60 min → 75 min'} by="Maria" risk />
      </ThemeProvider>,
    );
    expect(screen.getByText('Second approval')).toBeTruthy();
    expect(screen.queryByText('In review')).toBeNull();
    expect(screen.getByLabelText('Price: Before From $350, After From $320')).toBeTruthy();
    expect(screen.getByLabelText('Duration: Before 60 min, After 75 min')).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByTestId('approval-diff').props.style)).toMatchObject({ backgroundColor: themes.light.surfaceMuted, padding: 12 });
    expect(StyleSheet.flatten(screen.getByText('From $320').props.style).fontFamily).toBe('Sora-SemiBold');
  });

  it('without risk the header shows the review state', () => {
    render(
      <ThemeProvider scheme="light">
        <ApprovalItem name="Autumn laser" summary="Content changes" by="Maria" />
      </ThemeProvider>,
    );
    expect(screen.getByText('In review')).toBeTruthy();
    expect(screen.getByText('Content changes')).toBeTruthy();
  });
});
