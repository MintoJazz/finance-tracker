import { DomainError } from "@/lib/domain-error";

export class MovementDomainError extends DomainError {
    constructor(
        message: string,
        public readonly code: string,
    ) {
        super(message);
    }
}
