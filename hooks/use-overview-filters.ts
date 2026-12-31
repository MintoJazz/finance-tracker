"use client";

import { useDebounce } from "@/hooks/use-debounce";
import { useQueryParams } from "@/hooks/use-query-params";
import { useEffect, useEffectEvent, useRef, useState } from "react";

interface UseOverviewFiltersOptions {
    /** Tela dona da busca, quando o endereço atual pode ser o de um modal ou drawer dela. */
    basePath?: string;
    /** Roda antes de gravar a busca (ex.: perguntar se descarta um formulário aberto). */
    guard?: (proceed: () => void) => void;
}

const runNow = (proceed: () => void) => proceed();

export function useOverviewFilters({ basePath, guard = runNow }: UseOverviewFiltersOptions = {}) {
    const { getParam, setParam } = useQueryParams({ basePath });

    const [search, setSearch] = useState(getParam("search"));
    const debouncedSearch = useDebounce(search);

    const searchProps = {
        value: search,
        onValueChange: setSearch,
    };

    // Só o que o usuário digita vai para a URL: abrir uma rota sem a busca (ex.: uma operação) não a regrava.
    const appliedRef = useRef(debouncedSearch);
    const applySearch = useEffectEvent((value: string) => {
        if (value === appliedRef.current) return;
        guard(() => {
            appliedRef.current = value;
            setParam("search", value);
        });
    });

    useEffect(() => applySearch(debouncedSearch), [debouncedSearch]);

    return {
        debouncedSearch,
        filterContext: {
            searchProps,
        },
    };
}
