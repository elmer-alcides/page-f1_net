import { ref } from 'vue';

const leaderAccent = ref('#27F4D2');
const isNeutralBroadcast = ref(false);

function applyThemeToRoot() {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.setProperty('--color-accent', leaderAccent.value);
  root.dataset.themeMode = isNeutralBroadcast.value ? 'neutral' : 'championship';
}

export function useSeasonTheme() {
  function setLeaderAccent(color: string) {
    leaderAccent.value = color || '#e0ff00';
    applyThemeToRoot();
  }

  function setNeutralMode(neutral: boolean) {
    isNeutralBroadcast.value = neutral;
    applyThemeToRoot();
  }

  return {
    leaderAccent,
    isNeutralBroadcast,
    setLeaderAccent,
    setNeutralMode,
  };
}
