import { PageHeader } from "./PageHeader";

type Props = {
  title: string;
  subtitle?: string;
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  right?: React.ReactNode;
};

export function TopBar(props: Props) {
  return <PageHeader {...props} variant="bar" />;
}
