import { Link } from "react-router-dom";
import { useState } from "react";

// A silent source: the rings are there, the sound is not.
const NotFound = () => {
  const [kazakh] = useState(() => {
    try { return localStorage.getItem("locale") === "kk"; }
    catch { return false; }
  });

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-4 text-center">
      <div
        className="sv-rings grid size-56 place-items-center rounded-full"
        style={{ ["--sv-rings-gap" as string]: "28px" }}
        aria-hidden="true"
      >
        <span className="grid size-24 place-items-center rounded-full bg-secondary font-['Unbounded_Variable'] text-3xl font-bold text-muted-foreground">
          404
        </span>
      </div>
      <h1 className="font-['Unbounded_Variable'] text-3xl font-bold text-foreground">
        {kazakh ? "Бет табылмады" : "Страница не найдена"}
      </h1>
      <p className="max-w-sm text-lg text-muted-foreground">
        {kazakh ? "Сілтеме ескірген болуы мүмкін." : "Возможно, ссылка устарела."}
      </p>
      <Link
        to="/"
        className="inline-flex min-h-[52px] items-center rounded-full bg-accent px-7 font-['Unbounded_Variable'] font-semibold text-accent-foreground shadow-[0_4px_0_#e9a400]"
      >
        {kazakh ? "Басты бетке оралу" : "Вернуться на главную"}
      </Link>
    </main>
  );
};

export default NotFound;
