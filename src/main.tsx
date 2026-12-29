import { StrictMode } from 'react';
import { MotionConfig } from 'motion/react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import '@fontsource-variable/hanken-grotesk/wght.css';
import '@fontsource-variable/newsreader/standard.css';
import '@fontsource-variable/newsreader/standard-italic.css';
import '@fontsource-variable/jetbrains-mono/wght.css';
import 'katex/dist/katex.min.css';
import './styles/tokens.css';
import './styles/app.css';
import './styles/motion.css';
import './styles/feedback.css';
import './styles/settings.css';
import './styles/g2-corners.css';
import './styles/blog.css';
import { installG2Fallback } from './lib/g2/g2-fallback';
import { App } from './App';
import { G2ShadowFilters } from './components/G2ShadowFilters';
import { FeedbackProvider } from './components/FeedbackProvider';
import type { BlogPayload } from './types/blog';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('QxBlog root element was not found.');
const rootEl: HTMLElement = rootElement;

async function bootstrap() {
  const script = document.getElementById('qxblog-data');
  let payload: BlogPayload | undefined;
  if (script?.textContent) {
    try {
      payload = JSON.parse(script.textContent) as BlogPayload;
    } catch {
      payload = undefined;
    }
  }
  if (!payload) {
    const base = document.querySelector('meta[name="qx-base"]')?.getAttribute('content') || '/';
    const response = await fetch(base.replace(/\/$/, '') + '/assets/blog-data.json');
    payload = (await response.json()) as BlogPayload;
  }
  installG2Fallback();
  const tree = (
    <StrictMode>
      <MotionConfig reducedMotion="user">
        <G2ShadowFilters />
        <FeedbackProvider>
          <App payload={payload} initialPathname={window.location.pathname} />
        </FeedbackProvider>
      </MotionConfig>
    </StrictMode>
  );
  if (rootEl.hasChildNodes()) hydrateRoot(rootEl, tree);
  else createRoot(rootEl).render(tree);
}
void bootstrap();
