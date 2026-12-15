import { Form, Head, usePage } from '@inertiajs/react';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import AvatarUpload from '@/components/avatar-upload';
import DeleteUser from '@/components/delete-user';
import Heading from '@/components/heading';
import { Field } from '@/components/shared/field';
import { SubmitButton } from '@/components/shared/form';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { edit } from '@/routes/profile';
import type { Auth } from '@/types';

type PageProps = {
    auth: Auth;
};

export default function Profile() {
    const { auth } = usePage<PageProps>().props;

    return (
        <>
            <Head title="Profile settings" />

            <h1 className="sr-only">Profile settings</h1>

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="Profile"
                    description="Update your name and email address"
                />

                <AvatarUpload
                    currentUrl={auth.user.avatar ?? null}
                    userName={auth.user.name}
                />

                <Separator />

                <Form
                    {...ProfileController.update.form()}
                    options={{
                        preserveScroll: true,
                    }}
                    className="space-y-6"
                >
                    {({ processing, errors }) => (
                        <>
                            <Field label="Name" id="name" error={errors.name}>
                                <Input
                                    name="name"
                                    defaultValue={auth.user.name}
                                    required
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
                                    defaultValue={auth.user.email}
                                    required
                                    autoComplete="username"
                                    placeholder="Email address"
                                />
                            </Field>

                            <div className="flex items-center gap-4">
                                <SubmitButton
                                    processing={processing}
                                    data-testid="update-profile-button"
                                >
                                    Save
                                </SubmitButton>
                            </div>
                        </>
                    )}
                </Form>
            </div>

            <DeleteUser />
        </>
    );
}

Profile.layout = {
    breadcrumbs: [
        {
            title: 'Profile settings',
            href: edit(),
        },
    ],
};
