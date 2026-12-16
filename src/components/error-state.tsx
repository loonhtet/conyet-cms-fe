import { Empty, EmptyHeader, EmptyTitle, EmptyDescription } from "@/components/ui/empty";

export function ErrorState({ message }: { message: string }) {
  return (
    <Empty role="alert">
      <EmptyHeader>
        <EmptyTitle>Could not load data</EmptyTitle>
        <EmptyDescription>{message}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}
