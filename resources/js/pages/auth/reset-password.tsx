import { Form, Head } from '@inertiajs/react';
import PasswordInput from '@/components/password-input';
import { Field } from '@/components/shared/field';
import { SubmitButton } from '@/components/shared/form';
import { Input } from '@/components/ui/input';
import { update } from '@/routes/password';

type Props = {
    token: string;
    email: string;
    passwordRules: string;
};

export default function ResetPassword({ token, email, passwordRules }: Props) {
    return (
        <>
            <Head title="Reset password" />

            <Form
                {...update.form()}
                transform={(data) => ({ ...data, token, email })}
                resetOnSuccess={['password', 'password_confirmation']}
            >
                {({ processing, errors }) => (
                    <div className="grid gap-6">
                        <Field label="Email" id="email" error={errors.email}>
                            <Input
                                type="email"
                                name="email"
                                autoComplete="email"
                                value={email}
                                readOnly
                            />
                        </Field>

                        <Field
                            label="Password"
                            id="password"
                            error={errors.password}
                        >
                            <PasswordInput
                                name="password"
                                autoComplete="new-password"
                                autoFocus
                                placeholder="Password"
                                passwordrules={passwordRules}
                            />
                        </Field>

                        <Field
                            label="Confirm password"
                            id="password_confirmation"
                            error={errors.password_confirmation}
                        >
                            <PasswordInput
                                name="password_confirmation"
                                autoComplete="new-password"
                                placeholder="Confirm password"
                                passwordrules={passwordRules}
                            />
                        </Field>

                        <SubmitButton
                            processing={processing}
                            className="mt-4 w-full"
                            data-testid="reset-password-button"
                        >
                            Reset password
                        </SubmitButton>
                    </div>
                )}
            </Form>
        </>
    );
}

ResetPassword.layout = {
    title: 'Reset password',
    description: 'Please enter your new password below',
};
