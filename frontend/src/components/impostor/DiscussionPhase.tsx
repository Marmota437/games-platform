interface DiscussionPhaseProps {
  discussionSeconds: number;

  votingRequests: number;
  votingRequired: number;

  hasRequestedVoting: boolean;
  requestingVoting: boolean;

  onRequestVoting: () => void;
}


export default function DiscussionPhase({
  discussionSeconds,
  votingRequests,
  votingRequired,
  hasRequestedVoting,
  requestingVoting,
  onRequestVoting,
}: DiscussionPhaseProps) {
  return (
    <section>
      <hr />

      <h2>Dyskusja</h2>

      <p>
        Porozmawiajcie o tym,
        kto może być impostorem.
      </p>

      <h1>
        {discussionSeconds}
      </h1>

      <p>
        Chce głosować:{" "}
        <strong>
          {votingRequests}
          {" / "}
          {votingRequired}
        </strong>
      </p>

      <button
        onClick={onRequestVoting}
        disabled={
          hasRequestedVoting ||
          requestingVoting
        }
      >
        {hasRequestedVoting
          ? "Zgłoszono"
          : requestingVoting
            ? "Wysyłanie..."
            : "Chcę głosować"}
      </button>
    </section>
  );
}