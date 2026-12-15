import { Mail, Plus, Save, User } from 'lucide-react';
import { Field } from '@/components/shared/field';
import { SubmitButton } from '@/components/shared/form';
import { PageHeader } from '@/components/shared/page-shell';
import { SectionCard } from '@/components/shared/section-card';
import { Input } from '@/components/ui/input';

type UserFormProps = {
    mode: 'create' | 'edit';
    processing: boolean;
    errors: Record<string, string>;
    onCancel: React.ReactNode;
    defaults?: {
        name?: string;
        email?: string;
    };
};

export function UserForm({
    mode,
    processing,
    errors,
    onCancel,
    defaults,
}: UserFormProps) {
    return (
        <div className="flex flex-col gap-6">
            <PageHeader
                title={mode === 'create' ? 'Create User' : 'Edit User'}
                actions={
                    <>
                        {onCancel}
                        <SubmitButton
                            processing={processing}
                            processingLabel={
                                mode === 'create' ? 'Creating...' : 'Saving...'
                            }
                            data-testid={
                                mode === 'create'
                                    ? 'submit-user-btn'
                                    : 'edit-user-submit-btn'
                            }
                        >
                            {mode === 'create' ? (
                                <Plus className="h-4 w-4" aria-hidden="true" />
                            ) : (
                                <Save className="h-4 w-4" aria-hidden="true" />
                            )}
                            {mode === 'create' ? 'Create User' : 'Save'}
                        </SubmitButton>
                    </>
                }
            />
            <SectionCard
                title="User details"
                description={
                    mode === 'create'
                        ? 'Create a new user in this tenant. They will receive no role by default.'
                        : 'Update the user information. Leave password blank to keep the current password.'
                }
                contentClassName="space-y-4"
            >
                <Field
                    label="Name"
                    id="name"
                    error={errors.name}
                    icon={<User className="h-4 w-4" aria-hidden="true" />}
                >
                    <Input
                        name="name"
                        data-testid={
                            mode === 'create' ? 'input-name' : 'edit-input-name'
                        }
                        defaultValue={defaults?.name}
                        placeholder={mode === 'create' ? 'John Doe' : undefined}
                    />
                </Field>
                <Field
                    label="Email"
                    id="email"
                    error={errors.email}
                    icon={<Mail className="h-4 w-4" aria-hidden="true" />}
                >
                    <Input
                        type="email"
                        name="email"
                        data-testid={
                            mode === 'create'
                                ? 'input-email'
                                : 'edit-input-email'
                        }
                        defaultValue={defaults?.email}
                        placeholder={
                            mode === 'create' ? 'john@example.com' : undefined
                        }
                    />
                </Field>
                <Field
                    label={
                        <>
                            Password
                            {mode === 'edit' && (
                                <span className="text-xs font-normal text-muted-foreground">
                                    (leave blank to keep current)
                                </span>
                            )}
                        </>
                    }
                    id="password"
                    error={errors.password}
                >
                    <Input
                        type="password"
                        name="password"
                        data-testid={
                            mode === 'create'
                                ? 'input-password'
                                : 'edit-input-password'
                        }
                        placeholder={
                            mode === 'create' ? 'Min. 8 characters' : undefined
                        }
                    />
                </Field>
                <Field
                    label="Confirm Password"
                    id="password_confirmation"
                    error={errors.password_confirmation}
                >
                    <Input
                        type="password"
                        name="password_confirmation"
                        data-testid={
                            mode === 'create'
                                ? 'input-password-confirmation'
                                : 'edit-input-password-confirmation'
                        }
                    />
                </Field>
            </SectionCard>
        </div>
    );
}
