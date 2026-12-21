"use client";

import { ConfirmDialogMobile } from "@/components/confirm-dialog/mobile";
import { Card } from "@/components/ui/card";
import { RecurrenceMobileList } from "@/domain/recurrences/ui/blocks/recurrence-mobile-list";
import { RESTORE_RECURRENCE_DIALOG } from "@/domain/recurrences/ui/messages";
import { ARCHIVED_RECURRENCE_COMMANDS } from "@/features/archived-recurrences/commands/list";
import { EmptyArchivedRecurrences } from "@/features/archived-recurrences/components/empty-archived-recurrences";
import type { ArchivedRecurrencesViewProps } from "../types";

export default function ArchivedRecurrencesViewMobile({ list, restoreContext }: ArchivedRecurrencesViewProps) {
    return (
        <>
            <RecurrenceMobileList
                {...list}
                actions={ARCHIVED_RECURRENCE_COMMANDS}
                empty={<EmptyArchivedRecurrences />}
                wrap={(rows) => <Card className="overflow-hidden p-0">{rows}</Card>}
            />
            <ConfirmDialogMobile copy={RESTORE_RECURRENCE_DIALOG} {...restoreContext} />
        </>
    );
}
