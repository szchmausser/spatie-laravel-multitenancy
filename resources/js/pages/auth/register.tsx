import { Form, Head } from '@inertiajs/react';
import PasswordInput from '@/components/password-input';
import { Field } from '@/components/shared/field';
import { SubmitButton } from '@/components/shared/form';
import TextLink from '@/components/text-link';
import { Input } from '@/components/ui/input';
import { login } from '@/routes';
import { store } from '@/routes/register';

type Props = {
    passwordRules: string;
};

export default function Register({ passwordRules }: Props) {
    return (
        <>
            <Head title="Register" />

            <Form
                {...store.form()}
                resetOnSuccess={['password', 'password_confirmation']}
                className="flex flex-col gap-6"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-6">
                            <Field label="Name" id="name" error={errors.name}>
                                <Input
                                    type="text"
                                    name="name"
                                    required
                                    autoFocus
                                    tabIndex={1}
                                    autoComplete="name"
                                    placeholder="Full name"
                                />
                            </Field>

                            <Field
                                label="Email address"
                                id="email"
                                error={errors.email}
                            >
                                <Input
                                    type="email"
                                    name="email"
                                    required
                                    tabIndex={2}
                                    autoComplete="email"
                                    placeholder="email@example.com"
                                />
                            </Field>

                            <Field
                                label="Password"
                                id="password"
                                error={errors.password}
                            >
                                <PasswordInput
                                    name="password"
                                    required
                                    tabIndex={3}
                                    autoComplete="new-password"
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
                                    required
                                    tabIndex={4}
                                    autoComplete="new-password"
                                    placeholder="Confirm password"
                                    passwordrules={passwordRules}
                                />
                            </Field>

                            <SubmitButton
                                processing={processing}
                                className="mt-4 w-full"
                                tabIndex={5}
                                data-testid="register-button"
                            >
                                Create account
                            </SubmitButton>
                        </div>

                        <div className="text-center text-sm text-muted-foreground">
                            Already have an account?{' '}
                            <TextLink href={login()}>Log in</TextLink>
                        </div>
                    </>
                )}
            </Form>
        </>
    );
}

Register.layout = {
    title: 'Create an account',
    description: 'Enter your details below to create your account',
};
