import { AccountDetailsPage } from "@/features/accounts/components/account-details-page";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function AccountDetailsRoute({ params }: Props) {
  const { id } = await params;
  return <AccountDetailsPage id={id} />;
}
