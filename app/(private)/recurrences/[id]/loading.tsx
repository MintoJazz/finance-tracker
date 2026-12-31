import { RecurrenceProfileSkeleton } from "@/features/recurrence-profile/components/profile-skeleton";

export default function Loading() {
    return (
        <div className="mx-auto w-full max-w-md p-4 md:max-w-[816px] md:px-6">
            <RecurrenceProfileSkeleton />
        </div>
    );
}
