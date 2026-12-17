import { useState } from "react";
import { ReviewButtons } from "../../components/review-buttons.tsx";
import { Alert } from "../../components/ui/alert.tsx";
import { Eye, Send } from "lucide-react";
import { Link } from "react-router";
import { PageHead } from "../../components/page.tsx";
import { Button, buttonVariants } from "../../components/ui/button.tsx";
import { cn } from "../../lib/utils.ts";
import { statusNotice, type Details } from "../../game/editor.ts";
import { MIN_ENTRIES } from "../../game/limits.ts";
import { api, errorText } from "../../manage-client.ts";

export function StatusBar({
  base,
  name,
  details,
  onDetails,
  onReviewed,
}: {
  base: string;
  name: string;
  details: Details;
  onDetails: (details: Details) => void;
  onReviewed: () => Promise<void>;
}) {
  const [flowError, setFlowError] = useState("");

  const flow = async (action: "submit" | "unpublish"): Promise<void> => {
    const out = await api<Details>("POST", `${base}/${action}`, {});
    if (out?.status === 200) {
      onDetails(out.data);
    }
    setFlowError(out?.status === 200 ? "" : errorText(out));
  };

  const notice = statusNotice(details);
  const canSubmit = details.status === "draft" || details.status === "rejected";

  const view = (
    <Link
      id="view-link"
      className={buttonVariants({ variant: "outline", size: "icon" })}
      aria-label="View game"
      title="View game"
      to={`/g/${encodeURIComponent(details.slug)}`}
    >
      <Eye aria-hidden="true" />
    </Link>
  );

  return (
    <div className="editor-bar">
      <PageHead
        titleId="edit-title"
        title={name}
        lede={
          notice && (
            <p
              id="status-notice"
              role="status"
              data-status={details.status}
              className={cn(
                "text-sm",
                details.status === "rejected" ? "text-error" : "text-warn",
              )}
            >
              {notice}
            </p>
          )
        }
        actions={
          <div className="editor-actions flex flex-wrap items-center gap-2">
            {canSubmit && (
              <Button
                id="submit-button"
                title="Submit for approval"
                disabled={
                  details.entryCount < MIN_ENTRIES ||
                  details.incompleteCount > 0
                }
                onClick={() => void flow("submit")}
              >
                <Send aria-hidden="true" />
                Submit
              </Button>
            )}
            {details.canApprove && (
              <ReviewButtons
                slug={details.slug}
                name={details.name}
                size="default"
                approveId="approve-button"
                rejectId="reject-button"
                onDone={async () => {
                  setFlowError("");
                  await onReviewed();
                }}
                onFail={setFlowError}
              />
            )}
            {details.status === "approved" && (
              <Button
                id="unpublish-button"
                variant="outline"
                className="text-error"
                onClick={() => void flow("unpublish")}
              >
                Unpublish
              </Button>
            )}
            {view}
          </div>
        }
      />
      {flowError && (
        <Alert id="flow-error" variant="error" role="alert" className="mb-4">
          {flowError}
        </Alert>
      )}
    </div>
  );
}
