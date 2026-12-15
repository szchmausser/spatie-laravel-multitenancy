import { Form, Head } from '@inertiajs/react';
import PasswordInput from '@/components/password-input';
import { Field } from '@/components/shared/field';
import { SubmitButton } from '@/components/shared/form';
import TextLink from '@/components/text-link';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { store } from '@/routes/login';
import { request } from '@/routes/password';
import { store as registerStore } from '@/routes/register';

type Props = {
    status?: string;
    canResetPassword: boolean;
    canRegister: boolean;
};

export default function Login({
    status,
    canResetPassword,
    canRegister,
}: Props) {
    return (
        <>
            <Head title="Log in" />

            <Form
                action={store.url()}
                method="post"
                resetOnSuccess={['password']}
                className="flex flex-col gap-6"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-6">
                            <Field
                                label="Email address"
                                id="email"
                                error={errors.email}
                            >
                                <Input
                                    type="email"
                                    name="email"
                                    required
                                    autoFocus
                                    tabIndex={1}
                                    autoComplete="email"
                                    placeholder="email@example.com"
                                />
                            </Field>

                            <div className="grid gap-1.5">
                                <Field
                                    label="Password"
                                    id="password"
                                    error={errors.password}
                                >
                                    <PasswordInput
                                        name="password"
                                        required
                                        tabIndex={2}
                                        autoComplete="current-password"
                                        placeholder="Password"
                                    />
                                </Field>
                                {canResetPassword && (
                                    <TextLink
                                        href={request()}
                                        className="justify-self-end text-sm"
                                        tabIndex={5}
                                    >
                                        Forgot your password?
                                    </TextLink>
                                )}
                            </div>

                            <div className="flex items-center space-x-3">
                                <Checkbox
                                    id="remember"
                                    name="remember"
                                    tabIndex={3}
                                />
                                <Label htmlFor="remember">Remember me</Label>
                            </div>

                            <SubmitButton
                                processing={processing}
                                className="mt-4 w-full"
                                tabIndex={4}
                                data-testid="login-button"
                            >
                                Log in
                            </SubmitButton>
                        </div>

                        <div className="text-center text-sm text-muted-foreground">
                            {canRegister ? (
                                <>
                                    Don&apos;t have an account?{' '}
                                    <TextLink href={registerStore.url()}>
                                        Register
                                    </TextLink>
                                </>
                            ) : (
                                <>
                                    Don&apos;t have an account?{' '}
                                    <span className="text-muted-foreground">
                                        Contact the administrator.
                                    </span>
                                </>
                            )}
                        </div>
                    </>
                )}
            </Form>

            {status && (
                <Alert variant="success" className="mb-4">
                    <AlertDescription className="text-center font-medium">
                        {status}
                    </AlertDescription>
                </Alert>
            )}
        </>
    );
}

Login.layout = {
    title: 'Log in to your account',
    description: 'Enter your email and password below to log in',
};
