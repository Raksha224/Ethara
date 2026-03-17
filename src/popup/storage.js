const STORAGE_KEY = 'workSessionTimer:v1';

function hasChromeStorage() {
  return (
    typeof chrome !== 'undefined' &&
    chrome?.storage?.local &&
    typeof chrome.storage.local.get === 'function'
  );
}

export async function loadTimerState() {
  if (!hasChromeStorage()) {
    return null;
  }

  const result = await chrome.storage.local.get([STORAGE_KEY]);
  return result?.[STORAGE_KEY] ?? null;
}

export async function saveTimerState(state) {
  if (!hasChromeStorage()) {
    return;
  }

  await chrome.storage.local.set({
    [STORAGE_KEY]: state
  });
}

export async function clearTimerState() {
  if (!hasChromeStorage()) {
    return;
  }

  await chrome.storage.local.remove([STORAGE_KEY]);
}

