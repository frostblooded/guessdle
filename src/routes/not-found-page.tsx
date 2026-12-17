import { Link } from "react-router";
import { PageHead } from "../components/page.tsx";
import { buttonVariants } from "../components/ui/button.tsx";
import { useTitle } from "../lib/use-title.ts";

export function NotFoundPage() {
  useTitle("Not found - Guessdle");
  return (
    <PageHead
      centered
      title="404: page not found"
      lede="There is nothing at this address."
      actions={
        <Link className={buttonVariants({ className: "no-underline" })} to="/">
          Back to Guessdle
        </Link>
      }
    />
  );
}
