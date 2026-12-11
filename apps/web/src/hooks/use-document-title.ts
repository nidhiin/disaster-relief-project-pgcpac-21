import { useEffect } from 'react';
import { APP_NAME } from '@/config/app';

/** Sets `<title>` for the current page (important for accessibility and history). */
export function useDocumentTitle(title: string): void {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME;
  }, [title]);
}
