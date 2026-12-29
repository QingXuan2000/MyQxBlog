import { ArrowUpRight } from 'lucide-react';
import type { BlogConfig } from '../types/blog';
import { PageBanner } from './PageBanner';
import { useEffect, useRef, useState } from 'react';

function FriendLogo({ url, name }: { url: string; name: string }) {
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const image = useRef<HTMLImageElement>(null);
  const site = URL.canParse(url) ? new URL(url) : null;
  const src =
    site && /^https?:$/.test(site.protocol)
      ? [
          site.origin + '/favicon.ico',
          site.origin + '/favicon.svg',
          site.origin + '/favicon.png',
          site.origin + '/apple-touch-icon.png',
        ][index]
      : undefined;

  useEffect(() => {
    const icon = image.current;
    if (!icon || loaded) return;
    // The browser may have finished loading the static HTML before hydration.
    if (icon.complete) {
      if (icon.naturalWidth) setLoaded(true);
      else setIndex(index + 1);
      return;
    }
    const timer = window.setTimeout(() => setIndex(index + 1), 4000);
    return () => window.clearTimeout(timer);
  }, [index, loaded]);

  return (
    <span className="friend-mark" aria-hidden="true">
      {src && (
        <img
          key={src}
          ref={image}
          src={src}
          alt=""
          width={26}
          height={26}
          style={{ opacity: loaded ? 1 : 0 }}
          onLoad={() => setLoaded(true)}
          referrerPolicy="no-referrer"
          onError={() => setIndex(index + 1)}
        />
      )}
      {!loaded && Array.from(name)[0]}
    </span>
  );
}

export function FriendsView({ config }: { config: BlogConfig }) {
  const { site, about } = config;
  return (
    <div className="collection-view">
      <div className="collection-scroll">
        <div className="collection-inner">
          <PageBanner site={site.name} art="friends" section="朋友" title="朋友">
            <p>共 {about.friendLinks.length} 个站点</p>
          </PageBanner>
          <div className="friend-list page-content-enter">
            {about.friendLinks.length ? (
              about.friendLinks.map((friend) => (
                <a key={friend.url} href={friend.url} target="_blank" rel="noopener noreferrer">
                  <FriendLogo url={friend.url} name={friend.name} />
                  <span>
                    {friend.name}
                    <small>
                      {URL.canParse(friend.url) ? new URL(friend.url).hostname : friend.url}
                    </small>
                  </span>
                  <ArrowUpRight size={17} />
                </a>
              ))
            ) : (
              <p>暂无友情链接。</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
