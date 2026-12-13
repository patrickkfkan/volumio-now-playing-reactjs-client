import React, { useEffect, useState } from 'react';
import classNames from 'classnames';
import { useAppContext } from '../contexts/AppContextProvider';
import './FormatIcon.scss';

export interface FormatIconProps {
  // Icon URL as given by `getFormatIcon()` (served by Volumio)
  src: string;
  // 'mono': draw the icon in one colour (CSS var `--format-icon-mono-color` on an ancestor or on `className`)
  iconStyle?: 'original' | 'mono';
  className?: string;
}

/**
 * Icons are drawn with different amounts of empty space around them, so two icons of the same
 * height show drawings of different heights. The icon is therefore cut to its drawing: the SVG
 * is loaded, measured in the page (getBBox), and its viewBox set to what is drawn. Cached per URL.
 * Resolves to a data URL, or null when the icon cannot be measured (then the icon is shown as is).
 */
const trimmedIcons = new Map<string, Promise<string | null>>();

async function loadTrimmedIcon(url: string): Promise<string | null> {
  const response = await fetch(url);
  if (!response.ok) {
    return null;
  }
  const svg = new DOMParser().parseFromString(await response.text(), 'image/svg+xml').documentElement;
  if (svg.nodeName.toLowerCase() !== 'svg') {
    return null;
  }
  const holder = document.createElement('div');
  holder.style.cssText = 'position:absolute;left:-10000px;top:0;width:0;height:0;overflow:hidden;visibility:hidden';
  const live = document.importNode(svg, true) as unknown as SVGSVGElement;
  holder.appendChild(live);
  document.body.appendChild(holder);
  try {
    const box = live.getBBox();
    if (!box.width || !box.height) {
      return null;
    }
    live.setAttribute('viewBox', `${box.x} ${box.y} ${box.width} ${box.height}`);
    live.setAttribute('width', String(box.width));
    live.setAttribute('height', String(box.height));
    live.removeAttribute('x');
    live.removeAttribute('y');
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(live))}`;
  }
  finally {
    holder.remove();
  }
}

function getTrimmedIcon(url: string) {
  let icon = trimmedIcons.get(url);
  if (!icon) {
    icon = loadTrimmedIcon(url).catch(() => null);
    trimmedIcons.set(url, icon);
  }
  return icon;
}

/**
 * The format icon on its own, cut to its drawing (see above).
 *
 * 'original' is a plain <img>. 'mono' uses the icon as a CSS mask over a coloured box. A mask image
 * must be same-origin or CORS-enabled, and Volumio serves the icons without CORS headers, so the
 * icon is fetched through the plugin's own `/format-icon/:file` route. The <img> stays inside the
 * 'mono' box, invisible, so the box takes the icon's own width for any height.
 */
function FormatIcon(props: FormatIconProps) {
  const { pluginInfo } = useAppContext();
  const { src, iconStyle = 'original', className } = props;
  const file = src.split('/').pop();
  const appUrl = pluginInfo?.appUrl;
  const proxyUrl = appUrl && file ? `${appUrl}/format-icon/${encodeURIComponent(file)}` : null;
  const [ trimmed, setTrimmed ] = useState<{ url: string; icon: string | null } | null>(null);

  useEffect(() => {
    if (!proxyUrl) {
      return;
    }
    let current = true;
    getTrimmedIcon(proxyUrl)
      .then((icon) => {
        if (current) {
          setTrimmed({ url: proxyUrl, icon });
        }
      })
      .catch(() => null);
    return () => {
      current = false;
    };
  }, [ proxyUrl ]);

  const trimmedIcon = trimmed && trimmed.url === proxyUrl ? trimmed.icon : null;
  const shown = trimmedIcon || src;

  if (iconStyle === 'mono' && proxyUrl) {
    const maskUrl = `url("${trimmedIcon || proxyUrl}")`;
    return (
      <span
        className={classNames('FormatIcon', 'FormatIcon--mono', className)}
        style={{ WebkitMaskImage: maskUrl, maskImage: maskUrl }}>
        <img src={shown} alt="" />
      </span>
    );
  }

  return <img src={shown} className={classNames('FormatIcon', className)} alt="" />;
}

export default FormatIcon;
