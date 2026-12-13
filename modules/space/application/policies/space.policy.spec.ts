import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ContextMemberType } from "@/modules/space/models/context-member.schema";
import { SpacePolicy } from "./space.policy";

const member = (role: ContextMemberType["role"], status: ContextMemberType["status"]) =>
    ({ role, status }) as ContextMemberType;

describe("SpacePolicy", () => {
    it("libera ver e gerenciar conforme o papel do membro ativo", () => {
        assert.equal(SpacePolicy.canManageBalances(member("OWNER", "ACTIVE")), true);
        assert.equal(SpacePolicy.canViewBalances(member("MEMBER", "ACTIVE")), true);
        assert.equal(SpacePolicy.canManageBalances(member("MEMBER", "ACTIVE")), false);
        assert.equal(SpacePolicy.canViewBalances(member("DEPENDENT", "ACTIVE")), false);
    });

    for (const status of ["PENDING", "REMOVED"] as const) {
        it(`nega tudo a membro ${status}, mesmo com papel de dono`, () => {
            assert.equal(SpacePolicy.canViewBalances(member("OWNER", status)), false);
            assert.equal(SpacePolicy.canManageBalances(member("OWNER", status)), false);
        });
    }
});
