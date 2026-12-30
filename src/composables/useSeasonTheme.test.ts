import { describe, expect, it } from 'vite-plus/test';
import { useSeasonTheme } from './useSeasonTheme';

describe('useSeasonTheme', () => {
  it('toggles neutral broadcast mode and preserves leader accent', () => {
    const theme = useSeasonTheme();
    theme.setLeaderAccent('#FF8000');
    expect(theme.leaderAccent.value).toBe('#FF8000');

    theme.setNeutralMode(true);
    expect(theme.isNeutralBroadcast.value).toBe(true);

    theme.setNeutralMode(false);
    expect(theme.isNeutralBroadcast.value).toBe(false);
    expect(theme.leaderAccent.value).toBe('#FF8000');
  });
});
