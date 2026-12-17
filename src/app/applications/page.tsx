import ApplicationsCountdown from "@/components/applications/ApplicationsCountdown";

export const metadata = {
  title: "Applications | Student Managed Investment Fund",
};

export default async function ApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  // Locally, /applications?preview=1 shows the form before the Jan 6 open date.
  const { preview } = await searchParams;
  const showPreview = process.env.NODE_ENV !== "production" && preview !== undefined;

  return <ApplicationsCountdown preview={showPreview} />;
}
