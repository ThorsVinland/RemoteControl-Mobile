export const Icons = {
  poweroff: {
    dark: require('../../assets/icons/poweroff_dark.png'),
    light: require('../../assets/icons/poweroff_light.png'),
  },
  restart: {
    dark: require('../../assets/icons/restart_dark.png'),
    light: require('../../assets/icons/restart_light.png'),
  },
  hibernate: {
    dark: require('../../assets/icons/hibernate_dark.png'),
    light: require('../../assets/icons/hibernate_light.png'),
  },
  lock: {
    dark: require('../../assets/icons/lock_dark.png'),
    light: require('../../assets/icons/lock_light.png'),
  },
  volumeup: {
    dark: require('../../assets/icons/volumeup_dark.png'),
    light: require('../../assets/icons/volumeup_light.png'),
  },
  'volume-down': {
    dark: require('../../assets/icons/volume-down_dark.png'),
    light: require('../../assets/icons/volume-down_light.png'),
  },
  mute: {
    dark: require('../../assets/icons/mute_dark.png'),
    light: require('../../assets/icons/mute _light.png'), // Note the space in filename as per prompt
  },
  'prev-button': {
    dark: require('../../assets/icons/prev-button_dark.png'),
    light: require('../../assets/icons/prev-button_light.png'),
  },
  'play-buttton': {
    dark: require('../../assets/icons/play-buttton_dark.png'),
    light: require('../../assets/icons/play-buttton_light.png'), // Note the 3 t's as per prompt
  },
  'next-button': {
    dark: require('../../assets/icons/next-button_dark.png'),
    light: require('../../assets/icons/next-button_light.png'),
  },
  enter: {
    dark: require('../../assets/icons/enter_dark.png'),
    light: require('../../assets/icons/enter_light.png'),
  },
  default: {
    dark: require('../../assets/icons/default.png'),
    light: require('../../assets/icons/default.png'),
  },
} as const;

export type IconName = keyof typeof Icons;
