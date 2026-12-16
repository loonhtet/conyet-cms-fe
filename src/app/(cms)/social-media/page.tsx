import { SocialMediaForm } from "./_components/social-media-form";

export default function SocialMediaPage() {
  return (
    <div className="flex flex-1 flex-col gap-8">
      <div className="w-full max-w-4xl">
        <h1 className="font-heading text-3xl font-bold tracking-tight">
          Social Media
        </h1>
        <p className="mt-2 text-muted-foreground">
          Manage the social media links shown on the Conyet storefront.
        </p>
      </div>
      <SocialMediaForm />
    </div>
  );
}
