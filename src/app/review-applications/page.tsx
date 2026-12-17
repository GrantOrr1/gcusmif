import { getApplicationReviewer } from "@/lib/applicationAccess";
import { listApplications } from "@/lib/applicationStore";
import ApplicationsReview from "@/components/applications/ApplicationsReview";

export const metadata = {
  title: "Review Applications | Student Managed Investment Fund",
};

export default async function ReviewApplicationsPage() {
  const reviewer = await getApplicationReviewer();

  if (!reviewer) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-bold text-foreground">Review Applications</h1>
        <p className="mt-4 text-sm text-muted">This page is only available to Sector Heads and the Portfolio Managers.</p>
      </div>
    );
  }

  // Strip server-only file paths before handing rows to the client.
  const applications = listApplications().map(({ resumeFile, ...rest }) => ({
    ...rest,
    hasResume: !!resumeFile,
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <ApplicationsReview initialApplications={applications} />
    </div>
  );
}
