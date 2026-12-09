import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ISpaceAccessProvider } from "@/modules/space/application/interfaces/space-access-provider.interface";
import { failure, success } from "@/types/result.types";
import { MOCK_INSTALLMENTS } from "../../infra/mock/installments.mock";
import type { IInstallmentQueries } from "../interfaces/installment-queries.interface";
import { GetInstallmentByIdUseCase } from "./get-installment-by-id.use-case";

const session = { contextId: 10, partyId: 1 };

function makeUseCase(opts: {
    canViewBalances?: boolean;
    accessFail?: boolean;
    item?: (typeof MOCK_INSTALLMENTS)[0] | null;
}) {
    const queries: IInstallmentQueries = {
        listInstallmentsByContextId: async () => [],
        findInstallmentById: async () => opts.item ?? null,
        listCardOptions: async () => [],
    };

    const accessProvider = {
        execute: async () =>
            opts.accessFail
                ? failure("Acesso negado")
                : success({
                      canViewBalances: opts.canViewBalances ?? true,
                      canManageBalances: true,
                  }),
    } as unknown as ISpaceAccessProvider;

    return new GetInstallmentByIdUseCase(queries, accessProvider);
}

describe("GetInstallmentByIdUseCase", () => {
    it("retorna o parcelamento quando encontrado e permitido", async () => {
        const useCase = makeUseCase({ item: MOCK_INSTALLMENTS[0] });
        const result = await useCase.execute({ session, balanceId: 301 });
        assert.equal(result.success, true);
        if (result.success) {
            assert.equal(result.data.id, 301);
        }
    });

    it("retorna falha quando parcelamento não existe", async () => {
        const useCase = makeUseCase({ item: null });
        const result = await useCase.execute({ session, balanceId: 999 });
        assert.equal(result.success, false);
        if (!result.success) assert.match(result.error, /não encontrado/i);
    });

    it("bloqueia quando canViewBalances é falso", async () => {
        const useCase = makeUseCase({
            canViewBalances: false,
            item: MOCK_INSTALLMENTS[0],
        });
        const result = await useCase.execute({ session, balanceId: 301 });
        assert.equal(result.success, false);
        if (!result.success) assert.match(result.error, /permissão/i);
    });
});
