import { lazy, Suspense } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { pages, PublicPage } from './PublicPages';
import { LandingPage } from './LandingPage';
import './styles.css';
import './seasonal-themes.css';
import {PageLoader} from './PageLoader';
import { SiteThemeProvider } from './theme/SiteThemeContext';
import { SeasonalEffectsOverlay } from './components/theme/SeasonalEffects';
const loadApp=()=>import('./App');
const App = lazy(loadApp);
const root = document.getElementById('root')!;
const page = pages.find(item => item.path === window.location.pathname);
if (page) {
  const guide = <PublicPage page={page} />;
  if (root.hasChildNodes()) hydrateRoot(root, guide);
  else {
    document.title = page.title + ' | Hacklike43';
    createRoot(root).render(guide);
  }
} else if (window.location.pathname === '/') {
  // Warm the private app bundle only when the visitor intends to open auth.
  const warmAuth=(event:Event)=>{const target=event.target;if(!(target instanceof Element))return;const href=target.closest('a')?.getAttribute('href');if(href==='/login'||href==='/register')void loadApp().catch(()=>{});};
  root.addEventListener('pointerover',warmAuth,{passive:true});
  root.addEventListener('focusin',warmAuth);
  const landingTree = (
    <SiteThemeProvider>
      <LandingPage />
      <SeasonalEffectsOverlay />
    </SiteThemeProvider>
  );
  if (root.hasChildNodes()) hydrateRoot(root, landingTree);
  else createRoot(root).render(landingTree);
} else {
  document.querySelector('meta[name="robots"]')?.setAttribute('content','noindex, nofollow');
  document.querySelector('link[rel="canonical"]')?.remove();
  createRoot(root).render(
    <SiteThemeProvider>
      <BrowserRouter>
        <Suspense fallback={<PageLoader/>}>
          <App />
        </Suspense>
      </BrowserRouter>
    </SiteThemeProvider>,
  );
}
