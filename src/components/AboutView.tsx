import type { BlogConfig } from '../types/blog';
import { PageBanner } from './PageBanner';

export function AboutView({ config }: { config: BlogConfig }) {
  const { site, about } = config;
  return (
    <div className="collection-view">
      <div className="collection-scroll">
        <div className="collection-inner about-page">
          <PageBanner site={site.name} art="about" section="关于" title={site.author}>
            <p>{site.description || site.tagline}</p>
          </PageBanner>
          {!about.articleTag && (
            <div className="about-sections page-content-enter">
              {about.sections.map((section, i) => (
                <section key={section.head}>
                  <h2>
                    <small>{String(i + 1).padStart(2, '0')}</small>
                    {section.head}
                  </h2>
                  <div className="about-copy" dangerouslySetInnerHTML={{ __html: section.text }} />
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
