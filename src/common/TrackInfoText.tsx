import React, { HTMLProps, useCallback, useEffect, useRef, useState } from 'react';
import { useAppContext } from '../contexts/AppContextProvider';
import './TrackInfoText.scss';
import { getFormatIcon, getFormatResolution } from '../utils/track';
import classNames from 'classnames';
import Marquee from 'react-fast-marquee';
import { PlayerState } from '../contexts/player/PlayerStateProvider';
import { StylesBundleProps } from './StylesBundle';
import FormatIcon from './FormatIcon';

export interface TrackInfoTextProps extends StylesBundleProps {
  playerState: PlayerState;
  concatArtistAlbum?: boolean;
  trackInfoVisibility?: {
    title: boolean;
    artist: boolean;
    album: boolean;
    mediaInfo: boolean;
    // The format icon and the format resolution (sample rate, bit depth...) on their own
    formatIcon?: boolean;
    formatResolution?: boolean;
  };
  trackInfoOrder?: Array<TrackInfoElement>;
  // Style of the format icon shown on its own ('formatIcon' element)
  formatIconStyle?: 'original' | 'mono';
  // Show the format resolution on the same line as the format icon, to its right
  formatResolutionBesideIcon?: boolean;
  // In the format resolution, show the codec as its icon (e.g. FLAC) in place of its name
  formatCodecIcon?: boolean;
  marqueeTitle?: boolean;
  onClick?: HTMLProps<HTMLDivElement>['onClick'];
}

export type TrackInfoElement = 'title' | 'artist' | 'album' | 'mediaInfo' | 'formatIcon' | 'formatResolution';

const DEFAULT_TRACK_INFO_VISIBILITY: NonNullable<TrackInfoTextProps['trackInfoVisibility']> = {
  title: true,
  artist: true,
  album: true,
  mediaInfo: true
};

const DEFAULT_TRACK_INFO_ORDER: TrackInfoElement[] = [
  'title', 'artist', 'album', 'mediaInfo', 'formatIcon', 'formatResolution'
];

// `text` without the word `word` (any case), e.g. 'FLAC 44.1 kHz' without 'flac'
function removeWord(text: string, word: string) {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return text.replace(new RegExp(`(^|\\s)${escaped}(?=\\s|$)`, 'i'), ' ').replace(/\s+/g, ' ').trim();
}

function TrackInfoText(props: TrackInfoTextProps) {
  const { host } = useAppContext();
  const playerState = props.playerState;
  const title = playerState.title || '';
  const artist = playerState.artist || '';
  const album = playerState.album || '';
  const formatResolution = getFormatResolution(playerState);

  const codec = (playerState.trackType || '') === (playerState.codec || '') ? null : playerState.codec;
  let formatIcon = getFormatIcon(playerState.trackType, host);
  const formatText = formatIcon ? null : playerState.trackType;
  if (!formatIcon && codec) {
    formatIcon = getFormatIcon(codec, host);
  }

  // Codec as an icon in the format resolution, unless the format icon already is that icon
  let codecIcon = props.formatCodecIcon && codec ? getFormatIcon(codec, host) : null;
  if (codecIcon === formatIcon) {
    codecIcon = null;
  }
  const formatResolutionText = codecIcon && codec ? removeWord(formatResolution, codec) : formatResolution;

  const concatArtistAlbum = props.concatArtistAlbum !== undefined && props.concatArtistAlbum;
  const visibility = props.trackInfoVisibility || DEFAULT_TRACK_INFO_VISIBILITY;
  const resolutionBesideIcon = !!props.formatResolutionBesideIcon && !!visibility.formatIcon &&
    !!formatIcon && !!visibility.formatResolution && !!(formatResolutionText || codecIcon);
  const trackInfoOrder = props.trackInfoOrder || DEFAULT_TRACK_INFO_ORDER;

  const baseClassName = props.styles ? props.styles.baseClassName : null;
  const stylesBundle = baseClassName ? props.styles?.bundle : null;
  const extraClassNames = (props.styles ? props.styles.extraClassNames : null) || [];

  const marqueeTitle = props.marqueeTitle;
  const [ marqueeTitleRunning, setMarqueeTitleRunningState ] = useState(false);
  const [ marqueeTitleSpeed, setMarqueeTitleSpeed ] = useState(50);
  const [ marqueeTitleRefreshing, setMarqueeTitleRefreshing ] = useState(false);
  const titleEl = useRef<HTMLSpanElement | null>(null);
  const marqueeTitleWrapperEl = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const refreshMarqueeTitle = () => {
      setMarqueeTitleRefreshing(true);
    };

    window.addEventListener('resize', refreshMarqueeTitle);

    return () => {
      window.removeEventListener('resize', refreshMarqueeTitle);
    };
  }, []);

  useEffect(() => {
    if (marqueeTitle) {
      // When title changes, we would like the marquee (if set to running) to start from the beginning.
      // Because Marquee component uses animation CSS, we need to remove the Marquee component and add it
      // Back to the DOM. We do this by using a `refreshing` flag.
      setMarqueeTitleRefreshing(true);
    }
  }, [ title, marqueeTitle ]);

  useEffect(() => {
    if (marqueeTitle) {
      if (marqueeTitleRefreshing && titleEl.current && marqueeTitleWrapperEl.current) {
        // Set marquee running state based on whether the title is wider than its container.
        if (titleEl.current.offsetWidth > marqueeTitleWrapperEl.current.offsetWidth) {
          const speed = 40 / 800 * marqueeTitleWrapperEl.current.offsetWidth;
          setMarqueeTitleRunningState(true);
          setMarqueeTitleSpeed(speed);
        }
        else {
          setMarqueeTitleRunningState(false);
        }
        setMarqueeTitleRefreshing(false);
      }
    }
  }, [ title, marqueeTitle, marqueeTitleRefreshing ]);

  const mainClassName = (baseClassName && stylesBundle) ?
    classNames(
      stylesBundle[baseClassName] || 'TrackInfoText',
      [ ...extraClassNames ]
    )
    :
    classNames(
      'TrackInfoText',
      [ ...extraClassNames ]
    );

  const getElementClassName = useCallback((element: string) => {
    let className: string;
    if (baseClassName && stylesBundle) {
      className = stylesBundle[`${baseClassName}__${element}`] || `TrackInfoText__${element}`;
      if (element === 'title' && marqueeTitle) {
        const marqueeState = marqueeTitleRunning && !marqueeTitleRefreshing ? 'marqueeRunning' : 'marqueeStopped';
        className += ` ${stylesBundle[`${baseClassName}__${element}--${marqueeState}`] || `TrackInfoText__${element}--${marqueeState}`}`;
      }
    }
    else {
      className = `TrackInfoText__${element}`;
      if (element === 'title' && marqueeTitle) {
        const marqueeState = marqueeTitleRunning && !marqueeTitleRefreshing ? 'marqueeRunning' : 'marqueeStopped';
        className += ` TrackInfoText__${element}--${marqueeState}`;
      }
    }
    return className;
  }, [ baseClassName, stylesBundle, marqueeTitle, marqueeTitleRefreshing, marqueeTitleRunning ]);

  const getFormatResolutionElement = (key?: string) => (
    <span key={key} className={getElementClassName('formatResolutionOnly')}>
      {codecIcon ?
        <FormatIcon
          src={codecIcon}
          iconStyle={props.formatIconStyle}
          className={getElementClassName('formatCodecIcon')} />
        : null}
      {formatResolutionText ? <span className={getElementClassName('formatResolutionText')}>{formatResolutionText}</span> : null}
    </span>
  );

  const trackInfoContents = trackInfoOrder.map((key) => {
    switch (key) {
      case 'title':
        if (!visibility.title) {
          return null;
        }
        const _titleEl = <span ref={titleEl} key={key} className={getElementClassName('title')}>{title}</span>;
        if (marqueeTitle) {
          return (
            <div ref={marqueeTitleWrapperEl} className={getElementClassName('marqueeTitleWrapper')}>
              {marqueeTitleRunning && !marqueeTitleRefreshing ?
                <Marquee delay={2} pauseOnHover={true} speed={marqueeTitleSpeed}>{_titleEl}</Marquee> : _titleEl}
            </div>
          );
        }
        return _titleEl;

      case 'artist':
        if (concatArtistAlbum && (visibility.artist || visibility.album)) {
          let artistAlbum = visibility.artist ? artist : '';
          if (album && visibility.album) {
            artistAlbum += artistAlbum ? ' - ' : '';
            artistAlbum += album;
          }
          return <span key="artistAlbum" className={getElementClassName('artistAlbum')}>{artistAlbum}</span>;
        }

        if (!visibility.artist) {
          return null;
        }

        return <span key={key} className={getElementClassName('artist')}>{artist}</span>;

      case 'album':
        if (!visibility.album) {
          return null;
        }
        return concatArtistAlbum ? null : <span key={key} className={getElementClassName('album')}>{album}</span>;

      case 'mediaInfo':
        if (!visibility.mediaInfo) {
          return null;
        }
        return (
          <div key={key} className={getElementClassName('format')}>
            {formatIcon ? <img src={formatIcon} className={getElementClassName('formatIcon')} alt="" /> : null}
            {formatText && <span className={getElementClassName('formatText')}>{formatText}</span>}
            <span className={getElementClassName('formatResolution')}>{formatResolution}</span>
          </div>
        );

      case 'formatIcon':
        if (!visibility.formatIcon || !formatIcon) {
          return null;
        }
        return (
          <div key={key} className={getElementClassName('formatIconOnlyWrapper')}>
            <FormatIcon
              src={formatIcon}
              iconStyle={props.formatIconStyle}
              className={getElementClassName('formatIconOnly')} />
            {resolutionBesideIcon ? getFormatResolutionElement() : null}
          </div>
        );

      case 'formatResolution':
        if (!visibility.formatResolution || resolutionBesideIcon || !(formatResolutionText || codecIcon)) {
          return null;
        }
        return getFormatResolutionElement(key);

      default:
        return null;
    }
  });

  return (
    <div className={mainClassName} onClick={props.onClick}>
      {trackInfoContents}
    </div>
  );
}

export default TrackInfoText;
