import { useForm } from '@inertiajs/react';
import { useRef } from 'react';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import Heading from '@/components/heading';
import PasswordInput from '@/components/password-input';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { Field } from '@/components/shared/field';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

export default function DeleteUser() {
    const passwordInput = useRef<HTMLInputElement>(null);
    const form = useForm({ password: '' });

    return (
        <div className="space-y-6">
            <Heading
                variant="small"
                title="Delete account"
                description="Delete your account and all of its resources"
            />
            <div className="space-y-4">
                <Alert variant="destructive">
                    <AlertTitle>Warning</AlertTitle>
                    <AlertDescription>
                        Please proceed with caution, this cannot be undone.
                    </AlertDescription>
                </Alert>

                <ConfirmDialog
                    trigger={
                        <Button
                            variant="destructive"
                            data-testid="delete-user-button"
                        >
                            Delete account
                        </Button>
                    }
                    title="Are you sure you want to delete your account?"
                    description="Once your account is deleted, all of its resources and data will also be permanently deleted. Please enter your password to confirm you would like to permanently delete your account."
                    confirmLabel="Delete account"
                    confirmingLabel="Deleting..."
                    cancelLabel="Cancel"
                    confirmTestId="confirm-delete-user-button"
                    processing={form.processing}
                    onOpenChange={(open) => {
                        if (!open) {
                            form.reset();
                            form.clearErrors();
                        }
                    }}
                    onConfirm={(close) => {
                        form.post(ProfileController.destroy.form().action, {
                            preserveScroll: true,
                            onSuccess: () => {
                                close();
                                form.reset();
                            },
                            onError: () => passwordInput.current?.focus(),
                        });
                    }}
                >
                    <Field
                        label="Password"
                        id="password"
                        error={form.errors.password}
                    >
                        <PasswordInput
                            name="password"
                            ref={passwordInput}
                            placeholder="Password"
                            autoComplete="current-password"
                            value={form.data.password}
                            onChange={(event) =>
                                form.setData('password', event.target.value)
                            }
                        />
                    </Field>
                </ConfirmDialog>
            </div>
        </div>
    );
}
