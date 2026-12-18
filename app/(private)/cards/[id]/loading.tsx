import { CardProfileSkeleton } from "@/features/card-profile/components/profile-skeleton";

export default function CardProfileLoading() {
  return (
    <div className="mx-auto w-full max-w-md p-4 md:p-8">
      <CardProfileSkeleton />
    </div>
  );
}
