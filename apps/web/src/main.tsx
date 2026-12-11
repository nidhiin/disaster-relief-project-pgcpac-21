import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/styles/index.css';
import { envResult } from '@/config/env';

const container = document.getElementById('root');
if (!container) throw new Error('Missing #root element in index.html');
const root = createRoot(container);

if (!envResult.ok) {
  // Fail loudly and helpfully instead of rendering a broken app.
  root.render(
    <main style={{ fontFamily: 'system-ui', padding: '2rem', maxWidth: 640 }}>
      <h1>Configuration error</h1>
      <p>
        The web app environment is invalid. Copy <code>apps/web/.env.example</code> to{' '}
        <code>apps/web/.env</code> (or run <code>npm run setup</code>) and restart the dev server.
      </p>
      <ul>
        {envResult.issues.map((issue) => (
          <li key={issue}>
            <code>{issue}</code>
          </li>
        ))}
      </ul>
    </main>,
  );
} else {
  // Imported lazily so invalid env never initialises the API client.
  void import('./App').then(({ App }) => {
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  });
}
