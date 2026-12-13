/// <reference types="../../declaration.d.ts" />

import React from 'react';
import { useSettings } from '../../contexts/SettingsProvider';
import styles from './DockedFormatIcon.module.scss';
import { CommonSettingsCategory } from 'now-playing-common';
import { usePlayerState } from '../../contexts/PlayerProvider';
import { useAppContext } from '../../contexts/AppContextProvider';
import { getFormatIcon } from '../../utils/track';
import FormatIcon from '../../common/FormatIcon';

/*
 * The format icon on its own, docked. Same icon choice as the media info: the track type's icon,
 * or the codec's when the track type has none.
 */
function DockedFormatIcon() {
  const { settings: screenSettings } = useSettings(CommonSettingsCategory.NowPlayingScreen);
  const playerState = usePlayerState();
  const { host } = useAppContext();
  const settings = screenSettings.dockedFormatIcon;

  let src = getFormatIcon(playerState.trackType, host);
  const codec = (playerState.trackType || '') === (playerState.codec || '') ? null : playerState.codec;
  if (!src && codec) {
    src = getFormatIcon(codec, host);
  }

  const dockedStyles = {
    '--docked-margin': settings.margin,
    '--docked-icon-size': settings.iconSize || undefined,
    '--format-icon-mono-color': settings.iconMonoColor || undefined
  } as React.CSSProperties;

  return (
    <div className={styles.DockedFormatIcon} style={dockedStyles}>
      {src ? <FormatIcon src={src} iconStyle={settings.iconStyle} className={styles.DockedFormatIcon__icon} /> : null}
    </div>
  );
}

export default DockedFormatIcon;
