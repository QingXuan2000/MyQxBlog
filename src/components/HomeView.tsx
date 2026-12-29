import { BannerArt } from './BannerArt';
import { BannerSky } from './BannerSky';
import { useMemo, useState, type MouseEvent } from 'react';
import { ArrowUpRight, ArrowRight } from 'lucide-react';
import type { BlogConfig, Post, Route } from '../types/blog';
import { PostRows, TaxonomyTabs } from './CollectionView';
import { routeHref, taxonomies } from '../lib/routes';

interface HomeViewProps {
  config: BlogConfig;
  posts: Post[];
  onSelectPost: (id: string) => void;
  onNavigate: (route: Route) => void;
}

export function HomeView({ config, posts, onSelectPost, onNavigate }: HomeViewProps) {
  const tz = config.build?.timezoneOffset || '+08:00';
  const categories = useMemo(() => taxonomies(posts, 'categories'), [posts]);
  const [activeCat, setActiveCat] = useState<string>();
  const selected = categories.find((cat) => cat.slug === activeCat);
  const visible = (selected?.posts ?? posts).slice(0, 8);
  const destination: Route = selected
    ? { kind: 'category', slug: selected.slug, page: 1 }
    : { kind: 'articles', page: 1 };

  function follow(event: MouseEvent<HTMLAnchorElement>, route: Route) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (route.kind === 'post') onSelectPost(route.id);
    else onNavigate(route);
  }

  return (
    <div className="collection-view index-home">
      <div className="index-scroll">
        <div className="index-inner">
          <header className="page-banner index-intro page-content-enter">
            <BannerSky />
            <div>
              <a
                href={routeHref({ kind: 'about' }, config.basePath)}
                onClick={(e) => follow(e, { kind: 'about' })}
              >
                {config.site.author} <ArrowUpRight size={14} />
              </a>
              <h1>{config.site.tagline || '保持专注，保持思考。'}</h1>
              <p>{config.site.description || '关于代码、生活与沿途的思考。'}</p>
            </div>
            <BannerArt kind="home" />
          </header>
          <section aria-label="近期文章">
            <div className="index-toolbar">
              <h2>近期文章</h2>
              <a
                href={routeHref(destination, config.basePath)}
                onClick={(e) => follow(e, destination)}
              >
                查看全部 <ArrowRight size={15} />
              </a>
            </div>
            <TaxonomyTabs
              groups={categories}
              selectedSlug={selected?.slug}
              onChange={setActiveCat}
            />
            <div className="collection-panel">
              <PostRows
                posts={visible}
                tz={tz}
                onSelect={onSelectPost}
                linkProps={(route) => ({
                  href: routeHref(route, config.basePath),
                  onClick: (event) => {
                    event.stopPropagation();
                    follow(event, route);
                  },
                })}
              />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
