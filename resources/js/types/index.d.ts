export interface User {
    id: number;
    name: string;
    email: string;
    nim: string | null;
    email_verified_at?: string;
    role?: 'admin' | 'mahasiswa' | 'user' | string;
}

export type PageProps<
    T extends Record<string, unknown> = Record<string, unknown>,
> = T & {
    auth: {
        user: User;
    };
    flash?: {
        success?: string;
        error?: string;
    };
    errors?: Record<string, string>;
};
