import { ref } from 'vue';

const ACCENT_STORAGE_KEY = 'f1net:accent';

function readSavedAccent(): string {
  if (typeof localStorage === 'undefined') return '#27F4D2';
  try {
    return localStorage.getItem(ACCENT_STORAGE_KEY) || '#27F4D2';
  } catch {
    return '#27F4D2';
  }
}

const leaderAccent = ref(readSavedAccent());
const isNeutralBroadcast = ref(false);

function applyThemeToRoot() {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.setProperty('--color-accent', leaderAccent.value);
  root.dataset.themeMode = isNeutralBroadcast.value ? 'neutral' : 'championship';
}

export function useSeasonTheme() {
  function setLeaderAccent(color: string) {
    leaderAccent.value = color || '#27F4D2';
    applyThemeToRoot();
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(ACCENT_STORAGE_KEY, leaderAccent.value);
      } catch {
        // Ignore storage quota errors
      }
    }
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
