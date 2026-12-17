import { auth } from "@/auth";
import { getTeam } from "@/lib/teamStore";
import { isSamePerson, hasContentEditorAccess } from "@/lib/team";
import { listCalendarEvents } from "@/lib/calendarStore";
import { listRecurringEvents, listRecurringExceptions } from "@/lib/recurringEvents";
import { withCoverage } from "@/lib/tickerCoverage";
import CalendarView from "@/components/calendar/CalendarView";

export const metadata = {
  title: "Calendar | Student Managed Investment Fund",
};

export default async function CalendarPage() {
  const session = await auth();
  const me = getTeam().find((m) => isSamePerson(session?.user?.name, m));

  if (!session) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-bold text-foreground">Calendar</h1>
        <p className="mt-4 text-sm text-muted">
          This page is only available to logged-in analysts.
        </p>
      </div>
    );
  }

  const isPortfolioManager = hasContentEditorAccess(me);
  const canAdd = isPortfolioManager || !!me?.role.includes("Sector Head");
  const canAddEarnings = !!me;

  const [events, recurringEvents, recurringExceptions] = await Promise.all([
    Promise.resolve(listCalendarEvents().map(withCoverage)),
    Promise.resolve(listRecurringEvents()),
    Promise.resolve(listRecurringExceptions()),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-foreground">Calendar</h1>

      <div className="mt-6">
        <CalendarView
          initialEvents={events}
          initialRecurring={recurringEvents}
          initialExceptions={recurringExceptions}
          canAdd={canAdd}
          canAddEarnings={canAddEarnings}
          myName={me?.name ?? null}
          isPortfolioManager={isPortfolioManager}
        />
      </div>
    </div>
  );
}
