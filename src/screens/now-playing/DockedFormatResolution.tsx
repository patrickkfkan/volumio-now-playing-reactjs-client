/// <reference types="../../declaration.d.ts" />

import React, { useEffect, useState } from 'react';
import { useSettings } from '../../contexts/SettingsProvider';
import styles from './DockedFormatResolution.module.scss';
import { CommonSettingsCategory } from 'now-playing-common';
import { usePlayerState } from '../../contexts/PlayerProvider';
import { useFonts } from '../../contexts/FontProvider';
import { getFormatResolution } from '../../utils/track';

const FONT_FAMILY = 'DockedFormatResolution';

// The format resolution (sample rate, bit depth...) on its own, docked.
function DockedFormatResolution() {
  const { settings: screenSettings } = useSettings(CommonSettingsCategory.NowPlayingScreen);
  const playerState = usePlayerState();
  const { loadFont, getLoadedFonts } = useFonts();
  const [ fontLoaded, setFontLoaded ] = useState(false);
  const settings = screenSettings.dockedFormatResolution;
  const custom = settings.fontSettings === 'custom';
  const fontStyle = custom ? settings.fontStyle || '' : '';

  useEffect(() => {
    loadFont(FONT_FAMILY, fontStyle)
      .then(() => {
        setFontLoaded(!!getLoadedFonts().find((f) => f.family === FONT_FAMILY));
      })
      .catch((error: unknown) => {
        console.error(error);
      });
  }, [ loadFont, getLoadedFonts, fontStyle ]);

  const dockedStyles = {
    '--docked-margin': settings.margin
  } as React.CSSProperties;

  if (custom) {
    Object.assign(dockedStyles, {
      '--docked-font-size': settings.fontSize || undefined,
      '--docked-font-color': settings.fontColor || undefined,
      '--docked-font-style': fontLoaded ? FONT_FAMILY : undefined
    });
  }

  const resolution = getFormatResolution(playerState);

  return (
    <div className={styles.DockedFormatResolution} style={dockedStyles}>
      {resolution ? <span className={styles.DockedFormatResolution__text}>{resolution}</span> : null}
    </div>
  );
}

export default DockedFormatResolution;
