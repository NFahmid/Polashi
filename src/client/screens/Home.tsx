import { useState } from "react";
import { Button, Card } from "../components/ui";
import { Rosette } from "../components/Seal";
import { unlockAudio } from "../media/sfx";
import { savedName } from "../session";
import { cleanName, NAME_MAX } from "../../shared/engine";
import { GAME_NAME, GAME_NAME_BN, TAGLINE } from "../../shared/theme";
import { CODE_PATTERN } from "../../shared/types";

interface Props {
  code: string | null;
  notice: string | null;
  onCreate: (name: string) => void;
  onJoin: (name: string, code: string) => void;
  onClearCode: () => void;
}

const input =
  "h-12 w-full rounded-xl border border-line bg-surface px-4 text-[17px] outline-none transition-colors placeholder:text-faint focus:border-ink";

export default function Home({ code, notice, onCreate, onJoin, onClearCode }: Props) {
  const [name, setName] = useState(savedName);
  const [typedCode, setTypedCode] = useState("");
  const clean = cleanName(name);
  const joinCode = code ?? typedCode;
  const codeOk = CODE_PATTERN.test(joinCode);

  return (
    <main onPointerDown={unlockAudio} className="relative mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-10">
      <header className="mb-10 text-center">
        <Rosette size={64} className="mx-auto mb-3 text-gold" />
        <p className="font-bangla text-[44px] leading-tight text-ink" lang="bn">{GAME_NAME_BN}</p>
        <h1 className="font-display mt-1 text-[26px] leading-none tracking-[0.18em] text-gold uppercase">{GAME_NAME}</h1>
        <p className="mx-auto mt-4 max-w-[17rem] text-[15px] text-muted">{TAGLINE}</p>
      </header>

      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!clean) return;
          if (code) onJoin(clean, code);
          else if (codeOk) onJoin(clean, typedCode);
          else onCreate(clean);
        }}
      >
        <label className="sr-only" htmlFor="name">
          Your name
        </label>
        <input
          id="name"
          className={input}
          placeholder="Your name"
          autoComplete="nickname"
          autoFocus={!name}
          maxLength={NAME_MAX}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        {code ? (
          <>
            <Button type="submit" disabled={!clean}>
              Join room {code}
            </Button>
            <Button type="button" variant="plain" className="mt-1" onClick={onClearCode}>
              Create or join a different room
            </Button>
          </>
        ) : (
          <>
            <Button type="button" disabled={!clean} onClick={() => clean && onCreate(clean)}>
              Create a room
            </Button>
            <div className="my-2 flex items-center gap-3 text-[13px] text-faint">
              <span className="h-px flex-1 bg-line" />
              or join one
              <span className="h-px flex-1 bg-line" />
            </div>
            <Card className="flex items-center gap-2 p-1.5 pl-4">
              <label className="sr-only" htmlFor="code">
                Room code
              </label>
              <input
                id="code"
                className="h-10 min-w-0 flex-1 bg-transparent text-[17px] font-semibold tracking-[0.3em] uppercase outline-none placeholder:font-normal placeholder:tracking-normal placeholder:normal-case placeholder:text-faint"
                placeholder="Room code"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={4}
                value={typedCode}
                onChange={(e) => setTypedCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ""))}
              />
              <Button type="submit" variant="secondary" className="h-10!" disabled={!clean || !codeOk}>
                Join
              </Button>
            </Card>
          </>
        )}
        {notice && <p className="text-center text-[14px] text-mutiny">{notice}</p>}
      </form>
    </main>
  );
}
