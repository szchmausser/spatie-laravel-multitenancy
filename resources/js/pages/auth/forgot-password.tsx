import { Form, Head } from '@inertiajs/react';
import { Field } from '@/components/shared/field';
import { SubmitButton } from '@/components/shared/form';
import TextLink from '@/components/text-link';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { login } from '@/routes';
import { email } from '@/routes/password';

export default function ForgotPassword({ status }: { status?: string }) {
    return (
        <>
            <Head title="Forgot password" />

            {status && (
                <Alert variant="success" className="mb-4">
                    <AlertDescription className="text-center font-medium">
                        {status}
                    </AlertDescription>
                </Alert>
            )}

            <div className="space-y-6">
                <Form {...email.form()}>
                    {({ processing, errors }) => (
                        <>
                            <Field
                                label="Email address"
                                id="email"
                                error={errors.email}
                            >
                                <Input
                                    type="email"
                                    name="email"
                                    autoComplete="off"
                                    autoFocus
                                    placeholder="email@example.com"
                                />
                            </Field>

                            <div className="my-6 flex items-center justify-start">
                                <SubmitButton
                                    processing={processing}
                                    className="w-full"
                                    data-testid="email-password-reset-link-button"
                                >
                                    Email password reset link
                                </SubmitButton>
                            </div>
                        </>
                    )}
                </Form>

                <div className="space-x-1 text-center text-sm text-muted-foreground">
                    <span>Or, return to</span>
                    <TextLink href={login()}>log in</TextLink>
                </div>
            </div>
        </>
    );
}

ForgotPassword.layout = {
    title: 'Forgot password',
    description: 'Enter your email to receive a password reset link',
};
