'use client';

import { useRouter, usePathname, useSearchParams } from 'next/navigation';

interface UseQueryParamsOptions {
  /** Tela dona dos parâmetros, quando o endereço atual pode ser o de um modal ou drawer dela. */
  basePath?: string;
}

export function useQueryParams({ basePath }: UseQueryParamsOptions = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const getParam = (key: string) => searchParams.get(key) || '';

  const setParam = (key: string, val: any) => {
    const params = new URLSearchParams(searchParams.toString());
    
    if (val) params.set(key, val);
    else params.delete(key);
    
    router.replace(`${basePath ?? pathname}?${params.toString()}`);
  };

  return { getParam, setParam };
}