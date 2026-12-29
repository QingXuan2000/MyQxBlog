export interface TocItem {
  id: string;
  text: string;
  depth: number;
}

export interface Post {
  id: string;
  title: string;
  author: string;
  date: string;
  updated: string;
  labels: string[];
  labelSlugs: string[];
  category: string;
  categorySlug: string;
  categoryDescription?: string;
  excerpt: string;
  html: string;
  text: string;
  toc: TocItem[];
  readingMinutes: number;
  discussionUrl?: string;
  sourceDiscussionNumber?: number;
  comment?: boolean;
}

export interface NavigationItem {
  page: 'home' | 'articles' | 'categories' | 'tags' | 'archive' | 'friends' | 'about';
  label: string;
}

export interface BlogConfig {
  basePath: string;
  site: {
    name: string;
    title: string;
    author: string;
    description?: string;
    tagline?: string;
    url: string;
  };
  about: {
    sections: Array<{ head: string; text: string }>;
    friendLinks: Array<{ name: string; url: string }>;
    articleTag?: string;
  };
  navigation: NavigationItem[];
  footerContent: Array<string | { label: string; href: string }>;
  comment: {
    enable: boolean;
    giscus: Record<string, unknown> & {
      repo?: string;
      repoId?: string;
      category?: string;
      categoryId?: string;
      theme?: string | { light?: string; dark?: string };
    };
  };
  build: {
    maxArticlesPerPage: number;
    timezoneOffset: string;
  };
}

export interface BlogPayload {
  config: BlogConfig;
  posts: Post[];
}

export type Route =
  | { kind: 'home' }
  | { kind: 'articles'; page: number }
  | { kind: 'categories' }
  | { kind: 'category'; slug: string; page: number }
  | { kind: 'tags' }
  | { kind: 'tag'; slug: string; page: number }
  | { kind: 'archive' }
  | { kind: 'friends' }
  | { kind: 'about' }
  | { kind: 'post'; id: string }
  | { kind: 'notFound' };

export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';
