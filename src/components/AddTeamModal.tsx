import { useState, useMemo } from 'react';
import { parsePokepaste } from '../utils';
import PokemonCard from './PokemonCard';
import { AlertIcon, CheckIcon, ClipboardIcon, CloseIcon, PlusIcon } from './icons';

interface AddTeamModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (name: string, paste: string, rentalCode: string) => Promise<string | null>;
}

const AddTeamModal = ({ isOpen, onClose, onSave }: AddTeamModalProps) => {
  const [newTeamName, setNewTeamName] = useState('');
  const [newRentalCode, setNewRentalCode] = useState('');
  const [pasteInput, setPasteInput] = useState('');
  const [pasteError, setPasteError] = useState('');
  const [isSavingTeam, setIsSavingTeam] = useState(false);

  const parsedPasteTeam = useMemo(() => parsePokepaste(pasteInput), [pasteInput]);

  if (!isOpen) return null;

  const handleSave = async () => {
    if (isSavingTeam) return;
    const name = newTeamName.trim();
    if (!name) {
      setPasteError('Informe um nome para identificar o time.');
      return;
    }
    if (parsedPasteTeam.length !== 6) {
      setPasteError(`Cole um Pokepaste com 6 Pokémon. Encontrei ${parsedPasteTeam.length}.`);
      return;
    }

    setIsSavingTeam(true);
    setPasteError('');
    try {
      const errorMsg = await onSave(name, pasteInput, newRentalCode);
      if (errorMsg) {
        setPasteError(errorMsg);
      } else {
        setNewTeamName('');
        setNewRentalCode('');
        setPasteInput('');
        onClose();
      }
    } catch (err) {
      setPasteError(err instanceof Error ? err.message : 'Erro desconhecido ao salvar.');
    } finally {
      setIsSavingTeam(false);
    }
  };

  const isComplete = parsedPasteTeam.length === 6;
  const countTone = isComplete
    ? 'border-ok/40 bg-ok/10 text-ok'
    : parsedPasteTeam.length > 0
      ? 'border-warn/40 bg-warn/10 text-warn'
      : 'border-ink-700 bg-ink-900 text-muted';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4">
      <div className="absolute inset-0 bg-black/75" onClick={onClose}></div>

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-team-title"
        className="relative flex max-h-[calc(100dvh-1rem)] w-full max-w-6xl flex-col overflow-hidden rounded-xl border border-ink-700 bg-ink-900 sm:max-h-[92dvh]"
      >
        <div className="shrink-0 border-b border-ink-700/70 p-3 sm:p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <PlusIcon className="h-4 w-4 shrink-0 text-accent" />
              <h2 id="add-team-title" className="truncate text-base font-semibold text-paper">
                Importar ou criar time
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="icon-btn h-9 w-9"
              title="Fechar"
              aria-label="Fechar"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-ink-700 bg-ink-950 px-2.5 py-2 sm:gap-3">
            <div className="flex min-w-[180px] flex-1 items-center gap-2">
              <label htmlFor="add-team-name" className="shrink-0 text-[11px] font-medium text-paper-dim">
                Nome
              </label>
              <input
                id="add-team-name"
                type="text"
                value={newTeamName}
                onChange={e => {
                  setNewTeamName(e.target.value);
                  if (pasteError) setPasteError('');
                }}
                placeholder="Ex: Wolfe Glick"
                className="h-10 min-w-0 flex-1 rounded-md border border-ink-700 bg-ink-900 px-2.5 text-base text-paper outline-none transition-colors placeholder:text-faint focus:border-accent sm:text-xs"
              />
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="add-team-rental" className="shrink-0 text-[11px] font-medium text-paper-dim">
                Rental
              </label>
              <input
                id="add-team-rental"
                type="text"
                value={newRentalCode}
                onChange={e => setNewRentalCode(e.target.value.toUpperCase())}
                placeholder="Ex: H7HM18T977"
                className="h-10 w-28 rounded-md border border-ink-700 bg-ink-900 px-2.5 font-mono text-base text-link outline-none transition-colors placeholder:text-faint focus:border-accent sm:w-32 sm:text-xs"
              />
            </div>

            <div className="shrink-0">
              <span
                className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2 text-[11px] font-medium ${countTone}`}
              >
                {isComplete ? (
                  <CheckIcon className="h-3.5 w-3.5" />
                ) : (
                  <AlertIcon className="h-3.5 w-3.5" />
                )}
                <span className="font-mono tabular-nums">{parsedPasteTeam.length}/6 Pokémon</span>
              </span>
            </div>
          </div>
        </div>

        <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="flex min-w-0 flex-col gap-2">
              <span className="text-[11px] font-semibold text-paper-dim">Preview dos Pokémon</span>

              {parsedPasteTeam.length === 0 ? (
                <div className="flex min-h-[160px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-ink-700 bg-ink-950/40 p-6 text-center sm:min-h-[280px]">
                  <ClipboardIcon className="h-6 w-6 text-faint" />
                  <p className="text-xs leading-relaxed text-muted">
                    Cole o texto do Pokepaste ao lado para ver o preview da equipe.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
                  {parsedPasteTeam.map((p, idx) => (
                    <PokemonCard key={p.name + '-' + idx} poke={p} />
                  ))}
                </div>
              )}
            </div>

            <div className="flex min-w-0 flex-col gap-1.5">
              <label htmlFor="add-team-pokepaste" className="text-[11px] font-semibold text-paper-dim">
                Pokepaste
              </label>
              {pasteError && (
                <p role="alert" className="text-[11px] font-medium leading-relaxed text-danger">
                  {pasteError}
                </p>
              )}
              <textarea
                id="add-team-pokepaste"
                value={pasteInput}
                onChange={e => {
                  setPasteInput(e.target.value);
                  if (pasteError) setPasteError('');
                }}
                placeholder={
                  'Aerodactyl @ Aerodactylite\nAbility: Unnerve\nLevel: 50\nEVs: 12 HP / 12 Atk / 9 Def / 1 SpD / 32 Spe\nJolly Nature\n- Rock Slide\n- Dual Wingbeat\n- Tailwind\n- Protect'
                }
                className="custom-scrollbar min-h-[220px] w-full flex-1 resize-none rounded-lg border border-ink-700 bg-ink-950 p-3 font-mono text-base leading-relaxed text-paper outline-none transition-colors placeholder:text-faint focus:border-accent sm:text-[11px] lg:min-h-[320px]"
              />
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-ink-700/70 p-3 sm:px-4">
          <button
            type="button"
            onClick={onClose}
            className="h-10 cursor-pointer rounded-md border border-ink-600 px-3.5 text-xs font-semibold text-paper-dim transition-colors hover:bg-ink-800 hover:text-paper sm:h-9"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSavingTeam || parsedPasteTeam.length !== 6 || !newTeamName.trim()}
            className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-accent px-4 text-xs font-semibold text-on-accent transition-colors hover:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-45 sm:h-9"
          >
            {isSavingTeam ? 'Salvando…' : 'Importar time'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AddTeamModal;
