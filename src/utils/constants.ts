export const DEFAULT_PORT = 5000;
export const API_TIMEOUT = 3000;
export const AUTO_RETRY_INTERVAL = 5000;
export const DEFAULT_DEVICE_NAME = 'My Phone';

// Storage keys
export const STORAGE_KEY = '@discovered_pcs';
export const STORAGE_KEY_SAVED_APPS = '@saved_apps';
export const STORAGE_KEY_SHORTCUTS = '@saved_shortcuts';
export const STORAGE_KEY_DEVICE_NAME = 'pccontroller_device_name';
export const STORAGE_KEY_THEME_MODE = 'pccontroller_theme_mode';
export const STORAGE_KEY_ONBOARDING_WIRELESS_DEBUG_SHOWN = '@onboarding_wireless_debug_shown';
export const SECURE_KEY_DEVICE_UUID = 'pccontroller_device_uuid';

// Available Command Identifiers
export const COMMANDS = {
  // Power commands
  POWER_OFF: 'poweroff',
  RESTART: 'restart',
  HIBERNATE: 'hibernate',
  LOCK: 'lock',

  // Apps commands
  NOTEPAD: 'notepad',
  NOTEPAD_PP: 'notepadpp',
  CALCULATOR: 'calculator',

  // Volume commands
  VOLUME_UP: 'volumeup',
  VOLUME_DOWN: 'volumedown',
  MUTE: 'mute',

  // Media commands
  PLAY_PAUSE: 'playpause',
  NEXT: 'next',
  PREVIOUS: 'previous',

  // Server command
  STOP_SERVER: 'stopserver',

  // Navigation commands
  ARROW_UP: 'arrowup',
  ARROW_DOWN: 'arrowdown',
  ARROW_LEFT: 'arrowleft',
  ARROW_RIGHT: 'arrowright',
  ENTER: 'enter',
  ESCAPE: 'escape',
  SPACE: 'space',
  CTRL: 'ctrl',
} as const;

export type CommandType = typeof COMMANDS[keyof typeof COMMANDS];
