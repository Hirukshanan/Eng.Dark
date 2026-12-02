import { useEffect } from 'react';

const siteDescription = 'Explore Logachandran Hirukshanan’s engineering projects, technical skills and internship availability.';

export function usePageMetadata(title, description = siteDescription) {
  useEffect(() => {
    document.title = title ? title + ' | Eng.Dark' : 'Eng.Dark | Engineering Portfolio';
    document.querySelector('meta[name="description"]')?.setAttribute('content', description);
  }, [title, description]);
}
