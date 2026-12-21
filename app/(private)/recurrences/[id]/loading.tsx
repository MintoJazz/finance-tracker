import { RecurrenceProfileSkeleton } from "@/features/recurrence-profile/components/profile-skeleton";

export default function Loading() {
    return (
        <div className="mx-auto w-full max-w-sm p-4">
            <RecurrenceProfileSkeleton />
        </div>
    );
}
