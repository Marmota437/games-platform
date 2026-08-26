interface RoleCardProps {
  role: "player" | "impostor" | null;
  word: string | null;
  hint: string | null;
}

export default function RoleCard({
  role,
  word,
  hint,
}: RoleCardProps) {
  if (role === null) {
    return (
      <p>
        Oczekiwanie na rolę...
      </p>
    );
  }

  if (role === "player") {
    return (
      <section>
        <h2>Twoje hasło</h2>

        <h1>{word}</h1>
      </section>
    );
  }

  return (
    <section>
      <h2>
        Jesteś impostorem
      </h2>

      <p>
        Twoja podpowiedź:
      </p>

      <h1>{hint}</h1>
    </section>
  );
}