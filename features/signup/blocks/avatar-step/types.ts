/** A fatia que o bloco de avatar recebe do hook da view. */
export interface AvatarSlice {
    isSaving: boolean;
    onSave: (file: File) => Promise<void>;
    onSkip: () => void;
}
