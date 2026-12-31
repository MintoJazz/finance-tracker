import { ProfileSkeleton } from "@/features/wallet-profile/components/profile-skeleton";

export default function WalletProfileLoading() {
    return (
        <div className="mx-auto w-full max-w-md p-4 md:max-w-[816px] md:px-6">
            <ProfileSkeleton />
        </div>
    );
}
