import { useEffect } from 'react';
import { BRAND_INFO } from '@/lib/brand';

export function useDocumentTitle(pageTitle: string): void {
  useEffect(() => {
    document.title = pageTitle
      ? `${pageTitle} | ${BRAND_INFO.productName}`
      : BRAND_INFO.productName;
  }, [pageTitle]);
}
