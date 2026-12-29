import { renderToString } from 'react-dom/server';
import { MotionConfig } from 'motion/react';
import { App } from '../src/App';
import { G2ShadowFilters } from '../src/components/G2ShadowFilters';
import { FeedbackProvider } from '../src/components/FeedbackProvider';
import type { BlogPayload } from '../src/types/blog';

export function renderAppHtml(payload: BlogPayload, pathname: string): string {
  return renderToString(
    <MotionConfig reducedMotion="user">
      <G2ShadowFilters />
      <FeedbackProvider>
        <App payload={payload} initialPathname={pathname} />
      </FeedbackProvider>
    </MotionConfig>,
  );
}
