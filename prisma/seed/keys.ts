import type { seedAnaScenario } from "./scenarios/ana.scenario";
import type { seedOtherUsersScenario } from "./scenarios/others.scenario";
import type { seedSharedSpacesScenario } from "./scenarios/shared-spaces.scenario";
import type { SeedKey } from "./types";

const key = <T>(name: string) => name as SeedKey<T>;

export const ANA = key<Awaited<ReturnType<typeof seedAnaScenario>>>("ana");
export const OTHERS = key<Awaited<ReturnType<typeof seedOtherUsersScenario>>>("users");
export const SPACES = key<Awaited<ReturnType<typeof seedSharedSpacesScenario>>>("spaces");
