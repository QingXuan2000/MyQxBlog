import { BannerArt, type Illustration } from './BannerArt';
import { PostRelief } from './PostRelief';
import { BannerSky } from './BannerSky';
import type { ReactNode } from 'react';
import { BrandMark } from './BrandMark';

type PageBannerProps = {
  site: string;
  section: string;
  title: string;
  children: ReactNode;
} & ({ art: Illustration; postId?: never } | { art: 'post'; postId: string });

export function PageBanner({ site, section, title, children, art, postId }: PageBannerProps) {
  return (
    <header className={art === 'post' ? 'page-banner article-header' : 'page-banner'}>
      <BannerSky />
      <div className="banner-copy">
        <div className="banner-label">
          <BrandMark size={22} /> {site} /{' '}
          <span key={section} className="page-content-enter">
            {section}
          </span>
        </div>
        <h1 key={title} className="page-content-enter">
          {title}
        </h1>
        {children}
      </div>
      {art === 'post' ? (
        <PostRelief key={postId} id={postId} className="banner-art page-content-enter" />
      ) : (
        <BannerArt key={art} kind={art} />
      )}
    </header>
  );
}
