import { useState, useRef, useEffect } from "react";
import type { CSSProperties, KeyboardEvent } from "react";
import { createGame, startRound } from "@/lib/game/gameLogic";
import type { GameState } from "@/lib/types";
import { Arrow, Stepper } from "@/components/controls";
import QuestionTimer from "@/components/QuestionTimer";

const MIN_PLAYERS = 2;
const MAX_PLAYERS = 10;
const MIN_SPIES = 1;

// Ritardo dell'animazione di entrata, in passi da 90ms
const stagger = (i: number) => ({ "--i": i }) as CSSProperties;
const pad = (n: number) => String(n).padStart(2, "0");

function LogoTile({ className = "" }: { className?: string }) {
  return (
    <span className={`logo-tile ${className}`}>
      <img src="/spyfallout.png" alt="Spyfallout" width={1024} height={1024} />
    </span>
  );
}

export default function WelcomeGame() {
  const [playerCount, setPlayerCount] = useState(3);
  const [spyCount, setSpyCount] = useState(1);
  const [playerNames, setPlayerNames] = useState<string[]>(Array(3).fill(""));
  const [game, setGame] = useState<GameState | null>(null);
  const [gameStarted, setGameStarted] = useState(false);
  // I giocatori sono identificati per indice: due giocatori possono avere lo stesso nome
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [revealedPlayers, setRevealedPlayers] = useState<Set<number>>(new Set());
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // Durata del timer per le domande: resta uguale da un round all'altro
  const [questionMinutes, setQuestionMinutes] = useState(5);
  const [timeUp, setTimeUp] = useState(false);
  // Giro di presentazione: ognuno dice una frase sul proprio ruolo prima delle domande
  const [introDone, setIntroDone] = useState(false);
  const [invalidFields, setInvalidFields] = useState<Set<number>>(new Set());
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const focusOnAdd = useRef(false);
  const revealButtonRef = useRef<HTMLButtonElement>(null);

  const selectedPlayer = selectedIndex !== null ? game?.players[selectedIndex] : undefined;
  const filledNames = playerNames.filter((n) => n.trim()).length;
  const round = game?.round ?? 0;
  const seenCount = revealedPlayers.size;
  const totalPlayers = game?.players.length ?? 0;
  const allSeen = round > 0 && seenCount === totalPlayers;

  // Dopo "+" il nuovo campo prende il focus, così si scrive subito il nome
  useEffect(() => {
    if (focusOnAdd.current) {
      focusOnAdd.current = false;
      inputRefs.current[playerNames.length - 1]?.focus();
    }
  }, [playerNames.length]);

  useEffect(() => {
    if (selectedIndex !== null) revealButtonRef.current?.focus();
  }, [selectedIndex, flipped]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [gameStarted]);

  const handlePlayerCountChange = (value: number) => {
    const count = Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, Math.trunc(value) || MIN_PLAYERS));
    focusOnAdd.current = count > playerCount;
    setPlayerCount(count);
    // Mantieni i nomi già inseriti
    setPlayerNames((prev) => Array.from({ length: count }, (_, i) => prev[i] ?? ""));
    // Limita il numero di spie al numero di giocatori - 1
    setSpyCount((prev) => Math.min(prev, count - 1));
    setInvalidFields((prev) => new Set([...prev].filter((i) => i < count)));
  };

  const handleNameChange = (index: number, value: string) => {
    const newNames = [...playerNames];
    newNames[index] = value;
    setPlayerNames(newNames);
    if (invalidFields.has(index)) {
      const next = new Set(invalidFields);
      next.delete(index);
      setInvalidFields(next);
      if (next.size === 0) setErrorMessage(null);
    }
  };

  // Invio passa al campo successivo; sull'ultimo invia il modulo
  const handleNameKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && index < playerNames.length - 1) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleStartGame = (e: React.FormEvent) => {
    e.preventDefault();

    const empty = playerNames.map((n, i) => (n.trim() ? -1 : i)).filter((i) => i >= 0);
    if (empty.length) {
      setInvalidFields(new Set(empty));
      setErrorMessage(empty.length === 1 ? "Manca un nome." : `Mancano ${empty.length} nomi.`);
      inputRefs.current[empty[0]]?.focus();
      return;
    }

    const normalizedNames = playerNames.map((n) => n.trim().toLowerCase());
    const duplicates = normalizedNames
      .map((n, i) => (normalizedNames.indexOf(n) !== normalizedNames.lastIndexOf(n) ? i : -1))
      .filter((i) => i >= 0);
    if (duplicates.length) {
      setInvalidFields(new Set(duplicates));
      setErrorMessage("Due giocatori hanno lo stesso nome: aggiungi un'iniziale.");
      inputRefs.current[duplicates[0]]?.focus();
      return;
    }

    if (spyCount >= playerNames.length) {
      setErrorMessage("Le spie devono essere meno dei giocatori.");
      return;
    }

    setErrorMessage(null);
    setInvalidFields(new Set());
    setGame(createGame(playerNames.map((n) => n.trim())));
    setRevealedPlayers(new Set());
    setGameStarted(true);
  };

  const handleStartRound = () => {
    if (!game) return;
    setGame(startRound(game, spyCount));
    setRevealedPlayers(new Set());
    setIntroDone(false);
    setTimeUp(false);
  };

  const backToSetup = () => {
    if (round > 0 && !window.confirm("Tornare ai giocatori? Il round in corso finisce qui.")) return;
    setGame(null);
    setGameStarted(false);
    setRevealedPlayers(new Set());
  };

  const openReveal = (index: number) => {
    setFlipped(false);
    setSelectedIndex(index);
  };

  // Il ruolo conta come visto solo se la carta è stata girata
  const closeReveal = () => {
    if (selectedIndex !== null && flipped) {
      setRevealedPlayers((prev) => new Set(prev).add(selectedIndex));
    }
    setSelectedIndex(null);
    setFlipped(false);
  };

  useEffect(() => {
    if (selectedIndex === null) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") closeReveal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  /* ---------------- SETUP ---------------- */

  if (!gameStarted || !game) {
    return (
      <div className="mx-auto grid min-h-dvh max-w-[1180px] content-center gap-x-20 gap-y-6 px-4 py-6 sm:gap-y-10 sm:py-10 sm:px-8 lg:grid-cols-[1fr_460px] lg:py-16">
        <header className="flex items-center gap-5 sm:block lg:self-end">
          <LogoTile className="enter size-20 shrink-0 sm:size-32 lg:size-44" />
          <h1 className="display enter text-[44px] sm:mt-7 sm:text-[84px] lg:text-[112px]" style={stagger(1)}>
            Chi è <br className="hidden sm:inline" />
            la <span className="text-accent">spia</span>?
          </h1>
          <p className="enter mt-5 hidden max-w-[30ch] text-lg text-muted sm:block sm:text-xl" style={stagger(2)}>
            Il party game da giocare con un solo telefono. Tutti conoscono il luogo segreto, tranne la spia.
          </p>
        </header>

        <form
          onSubmit={handleStartGame}
          noValidate
          className="panel enter p-5 sm:p-7 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center"
          style={stagger(2)}
          aria-labelledby="setup-title"
        >
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="setup-title" className="text-2xl font-semibold tracking-tight">
              Nuova partita
            </h2>
            <span className="label text-muted">
              {filledNames}/{playerCount} nomi
            </span>
          </div>

          <div className="mt-6 grid gap-5 border-y border-line py-5">
            <Stepper
              id="player-count"
              label="Giocatori"
              hint={`Da ${MIN_PLAYERS} a ${MAX_PLAYERS}`}
              value={playerCount}
              min={MIN_PLAYERS}
              max={MAX_PLAYERS}
              onChange={handlePlayerCountChange}
            />
            <Stepper
              id="spy-count"
              label="Spie"
              hint="Sempre meno dei giocatori"
              value={spyCount}
              min={MIN_SPIES}
              max={playerCount - 1}
              onChange={setSpyCount}
            />
          </div>

          <fieldset className="mt-5">
            <legend className="label mb-3 text-muted">Nomi, in senso orario</legend>
            <ol className="grid gap-2">
              {playerNames.map((name, i) => (
                <li key={i} className="relative">
                  <label htmlFor={`player-${i}`} className="sr-only">
                    Giocatore {i + 1}
                  </label>
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 font-mono text-sm tabular-nums ${
                      name.trim() ? "text-accent" : "text-[#5c5c5c]"
                    }`}
                  >
                    {pad(i + 1)}
                  </span>
                  <input
                    id={`player-${i}`}
                    ref={(el) => {
                      inputRefs.current[i] = el;
                    }}
                    type="text"
                    className="field"
                    placeholder={`Giocatore ${i + 1}`}
                    value={name}
                    maxLength={24}
                    autoComplete="off"
                    autoCapitalize="words"
                    enterKeyHint={i < playerNames.length - 1 ? "next" : "go"}
                    aria-invalid={invalidFields.has(i)}
                    aria-describedby={invalidFields.has(i) ? "setup-error" : undefined}
                    onChange={(e) => handleNameChange(i, e.target.value)}
                    onKeyDown={(e) => handleNameKeyDown(i, e)}
                  />
                </li>
              ))}
            </ol>
          </fieldset>

          <p id="setup-error" role="alert" className="min-h-6 pt-3 text-[15px] font-medium text-danger">
            {errorMessage}
          </p>

          <button type="submit" className="btn btn-primary btn-lg mt-2 w-full">
            Inizia partita
            <Arrow />
          </button>
        </form>

        <ol className="enter grid gap-4 sm:grid-cols-3 lg:grid-cols-1 lg:self-start" style={stagger(3)}>
          {[
            ["Scrivete i nomi", "Da 2 a 10 giocatori, sullo stesso telefono."],
            ["Passate il telefono", "Ognuno gira la sua carta: luogo e ruolo, o la spia."],
            ["Fate domande", "A turno. Chi è vago è sospetto, chi è preciso aiuta la spia."],
          ].map(([title, text], i) => (
            <li key={title} className="flex gap-4 border-t border-line pt-4 lg:max-w-[440px]">
              <span className="font-mono text-sm text-accent tabular-nums">{pad(i + 1)}</span>
              <div>
                <p className="font-semibold">{title}</p>
                <p className="text-[15px] text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  /* ---------------- PARTITA ---------------- */

  // Fasi del round: carte → presentazione → domande (timer) → voto a voce
  const introPhase = allSeen && !introDone;
  const votePhase = allSeen && introDone && timeUp;
  // Chi apre la presentazione cambia a ogni round, seguendo l'ordine dei posti
  const firstSpeaker = round > 0 && totalPlayers ? (round - 1) % totalPlayers : -1;
  const statusTitle =
    round === 0
      ? "Tutti seduti?"
      : votePhase
        ? "Votate!"
        : introPhase
          ? "Presentatevi"
          : allSeen
            ? "Fate domande"
            : "Passa il telefono";
  const statusText =
    round === 0
      ? "Scegli quante spie giocano e avvia il primo round: il luogo viene estratto a sorte."
      : votePhase
        ? "Tempo scaduto. Al tre, ognuno indica chi pensa sia la spia. Decidete a voce, poi avviate un nuovo round."
        : introPhase
          ? "A turno, ognuno dice una frase sul proprio ruolo senza nominare il luogo: abbastanza per farsi riconoscere, troppo poco per aiutare la spia."
          : allSeen
            ? "Avvia il timer e, a turno, fate una domanda a un altro giocatore."
            : "Ognuno tocca il proprio nome, gira la carta e poi passa il telefono al vicino.";

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-16 sm:px-8">
      <header className="flex items-center justify-between gap-4 py-4">
        <div className="flex items-center gap-3">
          <LogoTile className="size-11" />
          <span className="display text-2xl">Spyfallout</span>
        </div>
        <button
          type="button"
          onClick={backToSetup}
          className="btn btn-secondary min-h-11 px-4 text-[15px] whitespace-nowrap"
          aria-label="Modifica giocatori"
        >
          <span className="sm:hidden">Modifica</span>
          <span className="hidden sm:inline">Modifica giocatori</span>
        </button>
      </header>

      {/* Telefono: stato, nomi, comandi (prima del round 1 e al voto i comandi salgono sopra i nomi).
          Desktop: stato e comandi a sinistra, nomi a destra. */}
      <div className="mt-2 grid gap-4 lg:mt-10 lg:grid-cols-[400px_1fr] lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:gap-y-4">
        <section
          className="panel enter order-1 p-6 sm:p-7 lg:col-start-1 lg:row-start-1"
          aria-labelledby="status-title"
          key={`status-${round}`}
        >
          <p className="label text-accent">{round === 0 ? "Partita pronta" : `Round ${round}`}</p>
          <h1 id="status-title" className="display mt-3 text-[40px] sm:text-[52px]">
            {statusTitle}
          </h1>
          <p className="mt-4 text-muted">{statusText}</p>

          {round > 0 && !allSeen && (
            <div className="mt-6">
              <div className="flex justify-between text-sm">
                <span className="text-muted">Carte viste</span>
                <span className="font-mono tabular-nums">
                  {seenCount}/{totalPlayers}
                </span>
              </div>
              <div
                className="mt-2 h-1.5 overflow-hidden rounded-full bg-raised"
                role="progressbar"
                aria-label="Carte viste"
                aria-valuemin={0}
                aria-valuemax={totalPlayers}
                aria-valuenow={seenCount}
              >
                <div
                  className="h-full origin-left rounded-full bg-accent transition-transform duration-500 ease-(--ease-out)"
                  style={{
                    transform: `scaleX(${totalPlayers ? seenCount / totalPlayers : 0})`,
                  }}
                />
              </div>
            </div>
          )}

          {introPhase && (
            <div className="mt-6 border-t border-line pt-6">
              <span className="label text-muted">Inizia</span>
              <p className="mt-2 text-[32px] leading-tight font-semibold tracking-tight break-words">
                {game.players[firstSpeaker]?.name}
              </p>
              <p className="mt-1 text-muted">poi in senso orario, fino all'ultimo giocatore.</p>
              <button type="button" onClick={() => setIntroDone(true)} className="btn btn-primary btn-lg mt-6 w-full">
                Tutti hanno parlato
                <Arrow />
              </button>
            </div>
          )}

          {allSeen && introDone && (
            <QuestionTimer minutes={questionMinutes} onMinutesChange={setQuestionMinutes} onTimeUpChange={setTimeUp} />
          )}
        </section>

        <section
          className={`panel self-start p-6 sm:p-7 lg:col-start-1 lg:row-start-2 ${round === 0 || votePhase ? "order-2" : "order-3"}`}
          aria-label="Comandi del round"
        >
          <Stepper
            id="next-spy-count"
            label={round === 0 ? "Spie" : "Spie al prossimo round"}
            value={spyCount}
            min={MIN_SPIES}
            max={totalPlayers - 1}
            onChange={setSpyCount}
          />

          <button
            type="button"
            onClick={handleStartRound}
            className={`btn btn-lg mt-6 w-full ${round === 0 || votePhase ? "btn-primary" : "btn-secondary"}`}
          >
            {round === 0 ? "Avvia il round 1" : "Nuovo round"}
            <Arrow />
          </button>
        </section>

        <section
          aria-labelledby="players-title"
          className={`mt-2 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 ${round === 0 || votePhase ? "order-3" : "order-2"}`}
        >
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="players-title" className="label text-muted">
              Giocatori · {totalPlayers}
            </h2>
            {round > 0 && !allSeen && <p className="text-sm text-muted">Tocca il tuo nome</p>}
          </div>

          <ul className="mt-3 grid grid-cols-2 gap-3 xl:grid-cols-3">
            {game.players.map((p, i) => {
              const seen = revealedPlayers.has(i);
              const ready = round > 0 && !seen;
              return (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => ready && openReveal(i)}
                    disabled={!ready}
                    aria-label={ready ? `${p.name}: vedi il tuo ruolo` : seen ? `${p.name}: carta già vista` : p.name}
                    className={`player-card flex h-full min-h-[104px] w-full flex-col justify-between rounded-2xl border p-4 text-left sm:min-h-[116px] sm:p-5 ${
                      ready
                        ? "cursor-pointer border-line bg-surface"
                        : seen
                          ? "cursor-default border-dashed border-line bg-transparent"
                          : "cursor-default border-line bg-surface/50"
                    }`}
                  >
                    <span className="flex items-center justify-between gap-3">
                      <span className="font-mono text-sm text-muted tabular-nums">{pad(i + 1)}</span>
                      {ready && (
                        <span className="label flex items-center gap-2 text-accent">
                          <span className="size-2 rounded-full bg-accent" aria-hidden="true" />
                          Gira
                        </span>
                      )}
                      {seen && introPhase && i === firstSpeaker ? (
                        <span className="label text-accent">Inizia</span>
                      ) : (
                        seen && <span className="label text-muted">Vista ✓</span>
                      )}
                    </span>
                    <span
                      className={`mt-3 line-clamp-2 block text-[22px] leading-tight font-semibold tracking-tight break-words sm:mt-4 sm:text-[26px] ${
                        seen ? "text-muted" : "text-ink"
                      }`}
                    >
                      {p.name}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {/* CARTA DEL RUOLO */}
      {selectedPlayer && selectedIndex !== null && (
        <div
          className="overlay-in fixed inset-0 z-50 overflow-y-auto bg-black/85 backdrop-blur-sm"
          onClick={closeReveal}
        >
          <div className="flex min-h-full items-center justify-center p-4">
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="reveal-name"
              className="sheet-in w-full max-w-[420px]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className={`flip ${flipped ? "is-flipped" : ""}`}>
                <div className="flip-inner">
                  {/* Retro: solo il nome, per controllare che sia la persona giusta */}
                  <div
                    className="flex min-h-[440px] flex-col justify-between rounded-[28px] bg-accent p-7 text-accent-ink"
                    aria-hidden={flipped}
                  >
                    <div className="flex items-center justify-between">
                      <span className="label stamp">Riservato</span>
                      <span className="font-mono text-sm tabular-nums">
                        N. {pad(selectedIndex + 1)} · R{round}
                      </span>
                    </div>
                    <div>
                      <p className="label opacity-70">Carta di</p>
                      <h2 id="reveal-name" className="display mt-2 text-[52px] break-words">
                        {selectedPlayer.name}
                      </h2>
                    </div>
                    <p className="text-[15px] font-medium">
                      Sei tu? Controlla che nessuno guardi lo schermo, poi gira la carta.
                    </p>
                  </div>

                  {/* Fronte: spia e non-spia hanno lo stesso aspetto, così chi sbircia non capisce */}
                  <div
                    className="flip-front flex min-h-[440px] flex-col rounded-[28px] bg-paper p-7 text-paper-ink"
                    aria-hidden={!flipped}
                    aria-live="polite"
                  >
                    <div className="flex items-center justify-between">
                      <span className="label text-paper-muted">Luogo</span>
                      <span className="font-mono text-sm text-paper-muted tabular-nums">{selectedPlayer.name}</span>
                    </div>
                    <p className="display mt-3 text-[44px] break-words">
                      {selectedPlayer.isSpy ? "???" : game.location?.name}
                    </p>
                    <hr className="my-7 border-t-2 border-dashed border-black/15" />
                    <span className="label text-paper-muted">Il tuo ruolo</span>
                    <p className="mt-2 text-[28px] leading-tight font-semibold tracking-tight">
                      {selectedPlayer.isSpy ? "Sei la spia" : selectedPlayer.role}
                    </p>
                    <p className="mt-auto pt-8 text-[15px] text-paper-muted">
                      {selectedPlayer.isSpy
                        ? "Ascolta le domande e indovina il luogo prima che ti scoprano."
                        : "Rispondi senza nominare il luogo: la spia sta ascoltando."}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid gap-2">
                {flipped ? (
                  <button
                    ref={revealButtonRef}
                    type="button"
                    onClick={closeReveal}
                    className="btn btn-primary btn-lg w-full"
                  >
                    Fatto, passa il telefono
                    <Arrow />
                  </button>
                ) : (
                  <>
                    <button
                      ref={revealButtonRef}
                      type="button"
                      onClick={() => setFlipped(true)}
                      className="btn btn-primary btn-lg w-full"
                    >
                      Gira la carta
                    </button>
                    <button type="button" onClick={closeReveal} className="btn btn-secondary w-full">
                      Non sono io
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
